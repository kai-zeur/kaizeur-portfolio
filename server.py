#!/usr/bin/env python3
"""Local HTTP server for the Kaizeur portfolio with 3-4 day auto-refreshing viral cyber vlog feed."""

from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import html
import json
import os
import re
import threading
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

PORT = 8888
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
FEED_PATH = os.path.join(BASE_DIR, "data", "cyber-feed.json")
REFRESH_INTERVAL_SECONDS = int(3.5 * 86400)  # Auto-refresh every 3.5 days (between 3 and 4 days)

RSS_SOURCES = [
    ("The Hacker News", "https://feeds.feedburner.com/TheHackersNews"),
    ("BleepingComputer", "https://www.bleepingcomputer.com/feed/"),
]

_refresh_lock = threading.Lock()


def _clean_html(raw_text: str) -> str:
    text = re.sub(r"<[^>]+>", " ", raw_text or "")
    text = html.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def _translate_to_fr(text: str) -> str:
    if not text:
        return text
    try:
        q = urllib.parse.quote(text[:450])
        url = f"https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=fr&dt=t&q={q}"
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=3) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        translated = "".join(part[0] for part in data[0] if part and part[0])
        return translated.strip() or text
    except Exception:
        return text


def _classify_item(title: str, desc: str):
    blob = f"{title} {desc}".lower()
    tags = []
    if any(k in blob for k in ("ransomware", "extortion", "lockbit")):
        cat_fr, cat_en = "Ransomware & Menaces", "Ransomware & Threats"
        tags.append("Ransomware")
    elif any(k in blob for k in ("zero-day", "rce", "exploit", "cve", "flaw", "vulnerability", "critical")):
        cat_fr, cat_en = "Vulnérabilités & Exploits", "Vulnerabilities & Exploits"
        tags.append("Zero-Day / CVE")
    elif any(k in blob for k in ("ai", "openai", "llm", "cloud", "aws", "azure")):
        cat_fr, cat_en = "Cloud & Sécurité IA", "Cloud & AI Security"
        tags.append("Cloud / AI")
    elif any(k in blob for k in ("credential", "phishing", "password", "identity", "auth")):
        cat_fr, cat_en = "Identité & Accès", "Identity & Access"
        tags.append("IAM / Phishing")
    elif any(k in blob for k in ("malware", "trojan", "botnet", "backdoor", "spyware")):
        cat_fr, cat_en = "Malware & Forensics", "Malware & Forensics"
        tags.append("Malware")
    else:
        cat_fr, cat_en = "Actualité Cyber", "Cyber Intel"
        tags.append("Threat Intel")

    for kw, label in [
        ("rce", "RCE"),
        ("linux", "Linux"),
        ("windows", "Windows"),
        ("network", "Réseau"),
        ("credential", "Credentials"),
        ("drupal", "Web Sec"),
        ("api", "API"),
        ("python", "Python"),
    ]:
        if kw in blob and label not in tags and len(tags) < 4:
            tags.append(label)

    if len(tags) < 2:
        tags.append("Blue Team")
    return cat_fr, cat_en, tags


def _extract_image(item: ET.Element) -> str:
    enclosure = item.find("enclosure")
    if enclosure is not None and enclosure.attrib.get("url"):
        return enclosure.attrib["url"]
    for child in item:
        tag = child.tag.lower()
        if ("thumbnail" in tag or "content" in tag) and child.attrib.get("url"):
            return child.attrib["url"]
    return ""


def fetch_viral_cyber_feed():
    """Fetch top 6 trending cybersecurity stories and cache them locally."""
    collected = []
    for source_name, feed_url in RSS_SOURCES:
        if len(collected) >= 6:
            break
        try:
            req = urllib.request.Request(feed_url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=8) as resp:
                xml_bytes = resp.read()
            root = ET.fromstring(xml_bytes)
            for item in root.findall("./channel/item"):
                if len(collected) >= 6:
                    break
                title_en = _clean_html(item.findtext("title") or "")
                link = (item.findtext("link") or "").strip()
                desc_en = _clean_html(item.findtext("description") or "")
                if len(desc_en) > 195:
                    desc_en = desc_en[:192].rsplit(" ", 1)[0] + "..."
                pub_raw = (item.findtext("pubDate") or "").strip()
                try:
                    dt = parsedate_to_datetime(pub_raw)
                    pub_iso = dt.strftime("%Y-%m-%d")
                except Exception:
                    pub_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d")

                if not title_en or not link:
                    continue

                cat_fr, cat_en, tags = _classify_item(title_en, desc_en)
                title_fr = _translate_to_fr(title_en)
                desc_fr = _translate_to_fr(desc_en)

                collected.append({
                    "id": f"trend{len(collected) + 1}",
                    "ep": f"TREND #{len(collected) + 1:02d}",
                    "source": source_name,
                    "published": pub_iso,
                    "url": link,
                    "image": _extract_image(item),
                    "cat_fr": cat_fr,
                    "cat_en": cat_en,
                    "title_fr": title_fr,
                    "title_en": title_en,
                    "desc_fr": desc_fr,
                    "desc_en": desc_en,
                    "tags": tags,
                })
        except Exception:
            continue

    if not collected:
        return None

    payload = {
        "updatedAt": int(time.time()),
        "updatedDate": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "refreshDays": 3.5,
        "items": collected[:6],
    }
    os.makedirs(os.path.dirname(FEED_PATH), exist_ok=True)
    with open(FEED_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    return payload


def get_feed_if_fresh():
    """Return cached feed, refreshing asynchronously if older than 3.5 days."""
    data = None
    if os.path.exists(FEED_PATH):
        try:
            with open(FEED_PATH, "r", encoding="utf-8") as f:
                data = json.load(f)
        except Exception:
            data = None

    now = time.time()
    is_stale = not data or not data.get("items") or (now - data.get("updatedAt", 0) >= REFRESH_INTERVAL_SECONDS)

    if is_stale:
        if not data:
            return fetch_viral_cyber_feed()
        # Refresh in background so response remains instant
        if _refresh_lock.acquire(blocking=False):
            def _bg():
                try:
                    fetch_viral_cyber_feed()
                finally:
                    _refresh_lock.release()
            threading.Thread(target=_bg, daemon=True).start()
    return data


class KaizeurHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def do_GET(self):
        if self.path.split("?")[0] == "/api/vlog":
            payload = get_feed_if_fresh() or {"items": []}
            body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()


if __name__ == "__main__":
    # Warm or refresh the 3.5-day viral cyber feed on startup
    threading.Thread(target=get_feed_if_fresh, daemon=True).start()
    server = ThreadingHTTPServer(("0.0.0.0", PORT), KaizeurHandler)
    print(f"Portfolio Kaizeur lancé sur http://localhost:{PORT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServeur arrêté.")
        server.server_close()
