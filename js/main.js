/* ============================================================
   KAIZEUR PORTFOLIO — Main Interactive Engine
   - Hash Decryption Preloader & Text Reveal
   - Full FR / EN i18n Switching across all pages
   - Theme Switcher
   - 3D Orbital Project Carousel (Image 2 style)
   - Modals & Contact Redirects
   ============================================================ */

const CIPHER_CHARS = '0123456789abcdefABCDEF#$%&*+/<>[]{}';

function getCurrentLang() {
  return localStorage.getItem('kaizeur:lang') || 'fr';
}

function getI18nValue(obj, path) {
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

document.addEventListener('DOMContentLoaded', () => {
  initThemeAndLang();
  initPreloader();
  initDecryptReveals();
  initCursorGlow();
  initFloatingParticles();
  initMatrixRain();
  initScrollReveals();
  initStatsCounters();
  initOrbitCarousel();
  initProjectFilters();
  initViralVlog();
  initJourneyWave();
  initJourneyPortal();
  initModalSystem();
  initContactForm();
  initInternalNavTracking();
});

/* ── 1. Theme & Language ── */
function initThemeAndLang() {
  const savedTheme = localStorage.getItem('kaizeur:theme') || 'light';
  if (savedTheme === 'dark') {
    document.documentElement.classList.add('dark');
  }

  const themeBtn = document.getElementById('themeToggle');
  if (themeBtn) {
    updateThemeIcon(themeBtn);
    themeBtn.addEventListener('click', () => {
      document.documentElement.classList.toggle('dark');
      const isDark = document.documentElement.classList.contains('dark');
      localStorage.setItem('kaizeur:theme', isDark ? 'dark' : 'light');
      updateThemeIcon(themeBtn);
    });
  }

  applyLang(getCurrentLang());

  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const lang = btn.dataset.lang;
      localStorage.setItem('kaizeur:lang', lang);
      applyLang(lang);
    });
  });
}

function updateThemeIcon(btn) {
  const isDark = document.documentElement.classList.contains('dark');
  btn.innerHTML = isDark
    ? '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>'
    : '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
}

function applyLang(lang) {
  const dict = (window.KAIZEUR_I18N && window.KAIZEUR_I18N[lang]) || null;
  document.documentElement.lang = lang;

  document.querySelectorAll('.lang-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.lang === lang);
  });

  if (!dict) return;

  // Cancel any in-flight hash scramble so it cannot overwrite the newly chosen language
  document.querySelectorAll('[data-decrypt]').forEach(el => {
    if (el.dataset.decrypted === 'done') el.dataset.decryptCancel = '1';
  });

  // Update <title>
  const pageKey = document.body.dataset.pageTitle;
  if (pageKey && dict.titles[pageKey]) {
    document.title = dict.titles[pageKey];
  }

  // Update plain text nodes
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const val = getI18nValue(dict, el.dataset.i18n);
    if (val !== undefined) el.textContent = val;
  });

  // Update HTML nodes
  document.querySelectorAll('[data-i18n-html]').forEach(el => {
    const val = getI18nValue(dict, el.dataset.i18nHtml);
    if (val !== undefined) el.innerHTML = val;
  });

  // Update placeholders
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const val = getI18nValue(dict, el.dataset.i18nPlaceholder);
    if (val !== undefined) el.setAttribute('placeholder', val);
  });

  // Legacy data-fr / data-en fallback
  document.querySelectorAll('[data-fr][data-en]').forEach(el => {
    const val = el.dataset[lang];
    if (val) el.textContent = val;
  });

  // Clear form status message on language switch
  const formStatus = document.getElementById('formStatus');
  if (formStatus) formStatus.textContent = '';
}

/* ── 2. Hash Decryption Preloader ── */
function initPreloader() {
  const preloader = document.querySelector('.preloader');
  if (!preloader) return;

  const isInternalNav = sessionStorage.getItem('kaizeur:internalNav') === '1';
  sessionStorage.removeItem('kaizeur:internalNav');

  if (isInternalNav) {
    preloader.classList.add('hidden');
    document.body.style.overflow = '';
    triggerHeroDecrypt();
    return;
  }

  document.body.style.overflow = 'hidden';
  const canvasHost = document.querySelector('.preloader-particles');
  if (canvasHost) createPreloaderParticles(canvasHost);

  const lang = getCurrentLang();
  const preDict = (window.KAIZEUR_I18N && window.KAIZEUR_I18N[lang]?.preloader) || {
    sub: 'SÉCURITÉ · RÉSEAUX · CODE',
    decrypting: 'SHA-256 // DECRYPTING CIPHER...',
    verifying: 'KEY EXCHANGE // VERIFYING SIGNATURE...',
    granted: 'ACCESS GRANTED // KAIZEUR'
  };

  const titleEl = document.getElementById('preloaderTitle');
  const subEl = document.getElementById('preloaderSubtitle');
  const fillEl = document.getElementById('preloaderProgressFill');
  const pctEl = document.getElementById('preloaderPct');
  const hashLabel = document.getElementById('preloaderHashStatus');

  const targetTitle = 'KAIZEUR';
  const targetSub = preDict.sub;
  const duration = 2200;
  const start = performance.now();

  function frame(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const pct = Math.floor(progress * 100);

    if (fillEl) fillEl.style.width = `${pct}%`;
    if (pctEl) pctEl.textContent = `${String(pct).padStart(3, '0')}%`;

    if (hashLabel) {
      if (progress < 0.35) hashLabel.textContent = preDict.decrypting;
      else if (progress < 0.85) hashLabel.textContent = preDict.verifying;
      else hashLabel.textContent = preDict.granted;
    }

    if (titleEl) {
      const lockedCount = Math.floor(progress * targetTitle.length);
      let html = '';
      for (let i = 0; i < targetTitle.length; i++) {
        if (i < lockedCount || progress >= 1) {
          html += `<span class="locked">${targetTitle[i]}</span>`;
        } else {
          const rnd = CIPHER_CHARS[Math.floor(Math.random() * CIPHER_CHARS.length)];
          html += `<span class="cipher">${rnd}</span>`;
        }
      }
      titleEl.innerHTML = html;
    }

    if (subEl) {
      const subProg = Math.max(0, (progress - 0.25) / 0.75);
      const subLocked = Math.floor(subProg * targetSub.length);
      let s = '';
      for (let i = 0; i < targetSub.length; i++) {
        if (targetSub[i] === ' ' || targetSub[i] === '·') {
          s += targetSub[i];
        } else if (i < subLocked || progress >= 1) {
          s += targetSub[i];
        } else {
          s += CIPHER_CHARS[Math.floor(Math.random() * 16)];
        }
      }
      subEl.textContent = s;
    }

    if (progress < 1) {
      requestAnimationFrame(frame);
    } else {
      setTimeout(() => {
        preloader.classList.add('hidden');
        document.body.style.overflow = '';
        triggerHeroDecrypt();
      }, 320);
    }
  }

  requestAnimationFrame(frame);
}

/* ── 3. Hash Decryption Text Reveal Engine ── */
function decryptElement(el, duration = 900) {
  if (!el || el.dataset.decrypted === 'done') return;
  el.dataset.decrypted = 'done';

  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
  const nodes = [];
  let node;
  while ((node = walker.nextNode())) {
    if (node.textContent.trim().length > 0) {
      nodes.push({ node, original: node.textContent });
    }
  }
  if (!nodes.length) return;

  const totalChars = nodes.reduce((sum, n) => sum + n.original.length, 0);
  const start = performance.now();

  function tick(now) {
    // Abort scramble cleanly if language was switched mid-animation
    if (el.dataset.decryptCancel === '1') {
      el.dataset.decryptCancel = '';
      return;
    }

    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 2.2);
    const globalLocked = Math.floor(eased * totalChars);

    let offset = 0;
    nodes.forEach(({ node, original }) => {
      let out = '';
      for (let i = 0; i < original.length; i++) {
        const ch = original[i];
        if (ch === ' ' || ch === '\n' || ch === '\t') {
          out += ch;
        } else if (offset + i < globalLocked || progress >= 1) {
          out += ch;
        } else {
          out += CIPHER_CHARS[Math.floor(Math.random() * 20)];
        }
      }
      node.textContent = out;
      offset += original.length;
    });

    if (progress < 1) {
      requestAnimationFrame(tick);
    }
  }

  requestAnimationFrame(tick);
}

function triggerHeroDecrypt() {
  document.querySelectorAll('.hero [data-decrypt], .page-hero [data-decrypt]').forEach((el, idx) => {
    setTimeout(() => decryptElement(el, idx === 0 ? 1000 : 800), idx * 160);
  });
}

function initDecryptReveals() {
  const preloader = document.querySelector('.preloader');
  if (!preloader) {
    triggerHeroDecrypt();
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        decryptElement(entry.target, 800);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.2 });

  document.querySelectorAll('[data-decrypt]').forEach(el => {
    if (!el.closest('.hero') && !el.closest('.page-hero')) {
      observer.observe(el);
    }
  });
}

/* ── 4. Internal Link Preloader Bypass + Active Dock ── */
function initInternalNavTracking() {
  document.querySelectorAll('a[href]').forEach(link => {
    const href = link.getAttribute('href') || '';
    if (href.endsWith('.html') || href.includes('.html#')) {
      link.addEventListener('click', () => {
        sessionStorage.setItem('kaizeur:internalNav', '1');
      });
    }
  });

  const sections = document.querySelectorAll('section[id]');
  const navItems = document.querySelectorAll('.side-nav-item');
  if (!sections.length || !navItems.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute('id');
        navItems.forEach(item => {
          const href = item.getAttribute('href') || '';
          if (href.includes(`#${id}`)) {
            navItems.forEach(n => n.classList.remove('active'));
            item.classList.add('active');
          }
        });
      }
    });
  }, { rootMargin: '-32% 0px -32% 0px', threshold: 0 });

  sections.forEach(s => observer.observe(s));
}

/* ── 5. Scroll Reveals & Stats ── */
function initScrollReveals() {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        entry.target.querySelectorAll('.stagger-child').forEach((child, i) => {
          setTimeout(() => child.classList.add('visible'), i * 110);
        });
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('section.reveal-section, .timeline-item').forEach(el => {
    revealObserver.observe(el);
  });
}

function initStatsCounters() {
  const statNumbers = document.querySelectorAll('.about-stat-number');
  if (!statNumbers.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const target = entry.target;
        const end = parseInt(target.dataset.value, 10);
        const suffix = target.dataset.suffix || '';
        let startTime = null;
        function step(ts) {
          if (!startTime) startTime = ts;
          const p = Math.min((ts - startTime) / 1700, 1);
          const eased = 1 - Math.pow(1 - p, 3);
          target.textContent = Math.floor(end * eased) + suffix;
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
        observer.unobserve(target);
      }
    });
  }, { threshold: 0.5 });

  statNumbers.forEach(n => observer.observe(n));
}

/* ── 6. 3D Orbital Carousel (Image 2 Style) ── */
function initOrbitCarousel() {
  const ring = document.getElementById('orbitRing');
  if (!ring) return;

  const cards = Array.from(ring.querySelectorAll('.orbit-card'));
  const total = cards.length;
  if (!total) return;

  let angleOffset = 0;
  let velocity = 0.18;
  let isPaused = false;
  let isDragging = false;
  let dragStartX = 0;

  function renderOrbit() {
    const width = window.innerWidth;
    const radiusX = width < 640 ? 190 : width < 1024 ? 320 : 420;
    const radiusZ = width < 640 ? 160 : 250;

    cards.forEach((card, i) => {
      const deg = (i * (360 / total)) + angleOffset;
      const rad = (deg * Math.PI) / 180;

      const x = Math.sin(rad) * radiusX;
      const z = Math.cos(rad) * radiusZ;
      const y = Math.sin(rad * 2) * 18;

      const depthNorm = (z + radiusZ) / (2 * radiusZ);
      const scale = 0.72 + depthNorm * 0.34;
      const opacity = 0.35 + depthNorm * 0.65;
      const rotateY = Math.sin(rad) * 34;

      card.style.transform = `translate3d(${x}px, ${y}px, ${z}px) rotateY(${rotateY}deg) scale(${scale})`;
      card.style.opacity = opacity;
      card.style.zIndex = Math.round(depthNorm * 50);
    });
  }

  function animate() {
    if (!isPaused && !isDragging) {
      angleOffset += velocity;
    }
    renderOrbit();
    requestAnimationFrame(animate);
  }

  ring.addEventListener('mouseenter', () => { isPaused = true; });
  ring.addEventListener('mouseleave', () => { isPaused = false; });

  const prevBtn = document.getElementById('orbitPrev');
  const nextBtn = document.getElementById('orbitNext');
  if (prevBtn) prevBtn.addEventListener('click', () => { angleOffset -= 360 / total; });
  if (nextBtn) nextBtn.addEventListener('click', () => { angleOffset += 360 / total; });

  const arena = ring.closest('.orbit-arena');
  if (arena) {
    arena.addEventListener('pointerdown', (e) => {
      isDragging = true;
      dragStartX = e.clientX;
    });
    window.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - dragStartX;
      dragStartX = e.clientX;
      angleOffset += dx * 0.35;
    });
    window.addEventListener('pointerup', () => { isDragging = false; });
  }

  window.addEventListener('resize', renderOrbit);
  animate();
}

/* ── 7. Project Category Filters ── */
function initProjectFilters() {
  const buttons = document.querySelectorAll('.filter-btn');
  const cards = document.querySelectorAll('.projects-grid .project-card');
  if (!buttons.length || !cards.length) return;

  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      buttons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const cat = btn.dataset.filter;
      cards.forEach(card => {
        const match = cat === 'all' || card.dataset.category === cat;
        card.style.display = match ? 'block' : 'none';
      });
    });
  });
}

/* ── 7A. Dynamic 6-Story Viral Cybersecurity Vlog (3-4 day refresh) ── */
function initViralVlog() {
  const grid = document.getElementById('vlogGrid');
  if (!grid) return;

  const metaBadge = document.getElementById('vlogMetaBadge');
  let feedData = null;

  function renderVlog() {
    if (!feedData || !Array.isArray(feedData.items)) return;
    const lang = getCurrentLang();
    const dict = window.KAIZEUR_I18N?.[lang]?.home || {};
    const readLabel = dict.vlogReadMore || (lang === 'en' ? 'Read summary' : 'Lire le résumé');

    if (metaBadge && dict.vlogAutoBadge && feedData.updatedDate) {
      metaBadge.textContent = `${dict.vlogAutoBadge} · ${feedData.updatedDate}`;
    }

    grid.innerHTML = feedData.items.slice(0, 6).map((item, idx) => {
      const cat = lang === 'en' ? item.cat_en : item.cat_fr;
      const title = lang === 'en' ? item.title_en : item.title_fr;
      const desc = lang === 'en' ? item.desc_en : item.desc_fr;
      const imgHtml = item.image
        ? `<img src="${item.image}" alt="" class="vlog-thumb-img" loading="lazy" onerror="this.style.display='none'">`
        : '';
      return `
        <article class="vlog-card stagger-child visible" data-trend-index="${idx}">
          <div class="vlog-thumb">
            ${imgHtml}
            <div class="vlog-thumb-grid"></div>
            <span class="vlog-ep">${item.ep || `TREND #0${idx + 1}`}</span>
            <div class="vlog-play-btn" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            </div>
            <span class="vlog-duration">${item.source || 'Intel'} · ${item.published || ''}</span>
          </div>
          <div class="vlog-body">
            <span class="vlog-cat">${cat}</span>
            <h3 class="vlog-title">${title}</h3>
            <p class="vlog-excerpt">${desc}</p>
            <div class="vlog-footer">
              <span>${readLabel}</span>
              <span>→</span>
            </div>
          </div>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('.vlog-card').forEach(card => {
      card.addEventListener('click', () => {
        const idx = parseInt(card.dataset.trendIndex, 10);
        const item = feedData.items[idx];
        const modal = document.getElementById('kaizeurModal');
        if (!item || !modal) return;
        const l = getCurrentLang();
        const catEl = modal.querySelector('#modalCat');
        const titleEl = modal.querySelector('#modalTitle');
        const bodyEl = modal.querySelector('#modalBody');
        const tagsEl = modal.querySelector('#modalTags');
        const linkEl = modal.querySelector('#modalLink');

        catEl.textContent = `${l === 'en' ? item.cat_en : item.cat_fr} · ${item.source} · ${item.published}`;
        titleEl.textContent = l === 'en' ? item.title_en : item.title_fr;
        bodyEl.textContent = l === 'en' ? item.desc_en : item.desc_fr;
        tagsEl.innerHTML = (item.tags || []).map(t => `<span class="project-card-tag">${t}</span>`).join('');
        if (linkEl) {
          if (item.url) {
            linkEl.href = item.url;
            linkEl.style.display = 'inline-flex';
          } else {
            linkEl.style.display = 'none';
          }
        }
        modal.classList.add('open');
      });
    });
  }

  async function loadFeed() {
    try {
      const res = await fetch('/api/vlog');
      if (res.ok) {
        const json = await res.json();
        if (json?.items?.length) {
          feedData = json;
          renderVlog();
          return;
        }
      }
    } catch (_) {}
    try {
      const res2 = await fetch('data/cyber-feed.json');
      if (res2.ok) {
        feedData = await res2.json();
        renderVlog();
      }
    } catch (_) {}
  }

  loadFeed();
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => setTimeout(renderVlog, 0));
  });
}

/* ── 7B. Full-Width Horizontal Sinusoidal Journey Wire ── */
function initJourneyWave() {
  const stage = document.getElementById('journeyStage');
  const canvas = document.getElementById('journeyWaveCanvas');
  if (!stage || !canvas) return;

  const ctx = canvas.getContext('2d');
  const circles = Array.from(stage.querySelectorAll('.journey-node-circle'));
  if (circles.length < 2) return;

  let phase = 0;

  function resize() {
    const rect = stage.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw() {
    const stageRect = stage.getBoundingClientRect();
    const w = stageRect.width;
    const h = stageRect.height;
    const isDark = document.documentElement.classList.contains('dark');
    ctx.clearRect(0, 0, w, h);

    // Anchor points: full-width left edge -> all circle centers -> full-width right edge
    const nodePts = circles.map(c => {
      const r = c.getBoundingClientRect();
      return {
        x: r.left - stageRect.left + r.width / 2,
        y: r.top - stageRect.top + r.height / 2,
        isEdge: false
      };
    });

    const pts = [
      { x: 0, y: h / 2, isEdge: true },
      ...nodePts,
      { x: w, y: h / 2, isEdge: true }
    ];

    const drawWave = (strokeColor, lineWidth, ampScale, phaseShift, glow) => {
      ctx.save();
      if (glow) {
        ctx.shadowBlur = isDark ? 14 : 6;
        ctx.shadowColor = isDark ? 'rgba(212, 175, 55, 0.55)' : 'rgba(201, 169, 110, 0.35)';
      }
      ctx.beginPath();
      for (let seg = 0; seg < pts.length - 1; seg++) {
        const p0 = pts[seg];
        const p1 = pts[seg + 1];
        const steps = 56;
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const x = p0.x + (p1.x - p0.x) * t;
          const baseY = p0.y + (p1.y - p0.y) * (0.5 - 0.5 * Math.cos(t * Math.PI));
          // Zero pinch at real circle centers; free wave on outer viewport edges
          let env = 1;
          if (!p0.isEdge && !p1.isEdge) env = Math.sin(t * Math.PI);
          else if (p0.isEdge) env = Math.sin((1 - t * 0.5) * Math.PI);
          else if (p1.isEdge) env = Math.sin((0.5 + t * 0.5) * Math.PI);

          const rawSin = Math.sin(t * Math.PI * 2.4 + phase + phaseShift + seg * 1.25);
          // Asymmetric top vs bottom amplitude
          const asymAmp = rawSin >= 0 ? 24 * ampScale : 11 * ampScale;
          const y = baseY - rawSin * asymAmp * env;
          if (seg === 0 && s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
      }
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    };

    drawWave(isDark ? 'rgba(212, 175, 55, 0.26)' : 'rgba(166, 134, 76, 0.24)', 3.4, 1.18, 0.9, false);
    drawWave(isDark ? 'rgba(223, 195, 141, 0.92)' : 'rgba(201, 169, 110, 0.90)', 1.9, 1.0, 0, true);

    phase += 0.032;
    requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener('resize', resize);
  draw();
}

/* ── 7C. Fullscreen Expanding & Reverse-Collapsing Circle Portal ── */
function initJourneyPortal() {
  const portal = document.getElementById('journeyPortal');
  const stage = document.getElementById('journeyStage');
  if (!portal || !stage) return;

  const yearEl = document.getElementById('journeyPortalYear');
  const entriesEl = document.getElementById('journeyEntries');
  const closeBtn = document.getElementById('journeyPortalClose');

  let activeCircle = null;
  let activeYear = null;
  let closeTimer = null;

  function renderYearEntries(year) {
    const lang = getCurrentLang();
    const dict = window.KAIZEUR_I18N?.[lang];
    const items = dict?.journeyYears?.[year] || [];
    const statuses = dict?.profil?.statuses || { received: 'Reçu', finished: 'Fini', ongoing: 'En cours' };
    if (yearEl) yearEl.textContent = year;

    entriesEl.innerHTML = items.map(item => `
      <article class="journey-entry">
        <div class="journey-entry-media">
          <img src="${item.img}" alt="${item.title}">
        </div>
        <div>
          <div class="journey-entry-meta">
            <span class="journey-status-badge ${item.status}">${statuses[item.status] || item.status}</span>
            <span class="journey-entry-date">${item.date}</span>
          </div>
          <h3 class="journey-entry-title">${item.title}</h3>
          <div class="journey-entry-org">${item.org}</div>
          <p class="journey-entry-desc">${item.desc}</p>
        </div>
      </article>
    `).join('');
  }

  function getCircleMetrics(circle) {
    const rect = circle.getBoundingClientRect();
    return {
      cx: rect.left + rect.width / 2,
      cy: rect.top + rect.height / 2,
      r: rect.width / 2
    };
  }

  stage.querySelectorAll('.journey-node').forEach(node => {
    node.addEventListener('click', () => {
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
      const year = node.dataset.year;
      const circle = node.querySelector('.journey-node-circle') || node;
      activeCircle = circle;
      activeYear = year;
      const origin = getCircleMetrics(circle);

      renderYearEntries(year);

      portal.style.transition = 'none';
      portal.style.clipPath = `circle(${origin.r}px at ${origin.cx}px ${origin.cy}px)`;
      portal.classList.add('is-animating');
      portal.classList.add('open');
      portal.scrollTop = 0;
      document.body.style.overflow = 'hidden';

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          portal.style.transition = '';
          portal.style.clipPath = `circle(155vmax at ${origin.cx}px ${origin.cy}px)`;
        });
      });
    });
  });

  function closePortal() {
    if (!portal.classList.contains('open')) return;
    const origin = activeCircle
      ? getCircleMetrics(activeCircle)
      : { cx: window.innerWidth / 2, cy: window.innerHeight / 2, r: 24 };

    // Remove .open so inner content fades out first while portal stays visible and shrinks back to the circle
    portal.classList.remove('open');
    portal.classList.add('is-animating');

    requestAnimationFrame(() => {
      portal.style.clipPath = `circle(0px at ${origin.cx}px ${origin.cy}px)`;
    });

    closeTimer = setTimeout(() => {
      portal.classList.remove('is-animating');
      document.body.style.overflow = '';
      activeYear = null;
      activeCircle = null;
    }, 740);
  }

  if (closeBtn) closeBtn.addEventListener('click', closePortal);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePortal();
  });

  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (activeYear && portal.classList.contains('open')) {
        setTimeout(() => renderYearEntries(activeYear), 0);
      }
    });
  });
}

/* ── 8. Interactive Modal System (Localized Vlog & Projects) ── */
function initModalSystem() {
  const modal = document.getElementById('kaizeurModal');
  if (!modal) return;

  const titleEl = modal.querySelector('#modalTitle');
  const catEl = modal.querySelector('#modalCat');
  const bodyEl = modal.querySelector('#modalBody');
  const tagsEl = modal.querySelector('#modalTags');
  const closeBtn = modal.querySelector('.modal-close');

  document.querySelectorAll('[data-modal-id]').forEach(trigger => {
    trigger.addEventListener('click', () => {
      const lang = getCurrentLang();
      const id = trigger.dataset.modalId;
      const item = window.KAIZEUR_I18N?.[lang]?.modals?.[id];
      if (!item) return;

      catEl.textContent = item.cat;
      titleEl.textContent = item.title;
      bodyEl.textContent = item.desc;
      tagsEl.innerHTML = item.tags.map(t => `<span class="project-card-tag">${t}</span>`).join('');
      const linkEl = modal.querySelector('#modalLink');
      if (linkEl) linkEl.style.display = 'none';
      modal.classList.add('open');
    });
  });

  const close = () => modal.classList.remove('open');
  if (closeBtn) closeBtn.addEventListener('click', close);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });
}

/* ── 9. Contact Form (WhatsApp & Email Redirect) ── */
function initContactForm() {
  const form = document.getElementById('contactForm');
  if (!form) return;
  const status = document.getElementById('formStatus');
  const emailBtn = document.getElementById('sendEmailBtn');

  function getFields() {
    const select = form.querySelector('#cService');
    const selectedText = select ? select.options[select.selectedIndex]?.text || select.value : '';
    return {
      name: (form.querySelector('#cName')?.value || '').trim(),
      email: (form.querySelector('#cEmail')?.value || '').trim(),
      service: selectedText.trim(),
      msg: (form.querySelector('#cMsg')?.value || '').trim()
    };
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const lang = getCurrentLang();
    const cDict = window.KAIZEUR_I18N?.[lang]?.contact || {};
    const { name, email, service, msg } = getFields();
    const greet = cDict.waGreet || 'Bonjour Kaizeur,';
    const text = `${greet}\n\n${cDict.nameLabel || 'Nom'} : ${name}\nEmail : ${email}\n${cDict.subjectLabel || 'Objet'} : ${service}\n\nMessage :\n${msg}`;
    const waUrl = `https://wa.me/22999789133?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank', 'noopener');
    if (status) {
      status.textContent = `${cDict.waRedirect || '// Redirection WhatsApp pour'} ${name || 'Kaizeur'}.`;
    }
  });

  if (emailBtn) {
    emailBtn.addEventListener('click', () => {
      if (!form.reportValidity()) return;
      const lang = getCurrentLang();
      const cDict = window.KAIZEUR_I18N?.[lang]?.contact || {};
      const { name, email, service, msg } = getFields();
      const subject = `[Portfolio Kaizeur] ${service} — ${name}`;
      const body = `${cDict.nameLabel || 'Nom'} : ${name}\nEmail : ${email}\n${cDict.subjectLabel || 'Objet'} : ${service}\n\n${msg}`;
      window.location.href = `mailto:kaizeur00@gmail.com?cc=onisulp@gmail.com&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      if (status) {
        status.textContent = cDict.emailRedirect || '// Client mail ouvert vers kaizeur00@gmail.com (CC: onisulp@gmail.com).';
      }
    });
  }
}

/* ── 10. Ambient Visuals ── */
function initCursorGlow() {
  const cursorGlow = document.querySelector('.cursor-glow');
  if (!cursorGlow || window.innerWidth <= 820) return;
  document.addEventListener('mousemove', (e) => {
    cursorGlow.style.left = e.clientX + 'px';
    cursorGlow.style.top = e.clientY + 'px';
  });
}

function initFloatingParticles() {
  const container = document.querySelector('.particles-container');
  if (!container) return;
  for (let i = 0; i < 26; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const size = 1.5 + Math.random() * 2;
    p.style.width = `${size}px`;
    p.style.height = `${size}px`;
    p.style.left = `${Math.random() * 100}%`;
    p.style.animationDuration = `${9 + Math.random() * 14}s`;
    p.style.animationDelay = `${Math.random() * 8}s`;
    container.appendChild(p);
  }
}

function createPreloaderParticles(container) {
  const canvas = document.createElement('canvas');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  container.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const pts = Array.from({ length: 55 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    vx: (Math.random() - 0.5) * 0.55,
    vy: (Math.random() - 0.5) * 0.55,
    r: Math.random() * 2 + 0.6,
    a: 0.2 + Math.random() * 0.4
  }));

  function loop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pts.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
      if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(201, 169, 110, ${p.a})`;
      ctx.fill();
    });
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
        if (d < 145) {
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[j].x, pts[j].y);
          ctx.strokeStyle = `rgba(201, 169, 110, ${0.15 * (1 - d / 145)})`;
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }
      }
    }
    if (!document.querySelector('.preloader.hidden')) {
      requestAnimationFrame(loop);
    }
  }
  loop();
}

function initMatrixRain() {
  const container = document.querySelector('.matrix-rain');
  if (!container) return;
  const chars = '01abcdefKAIZEUR#$%&'.split('');
  for (let i = 0; i < 18; i++) {
    const col = document.createElement('div');
    col.className = 'matrix-column';
    col.style.left = `${Math.random() * 100}%`;
    col.style.animationDuration = `${9 + Math.random() * 11}s`;
    col.style.animationDelay = `${Math.random() * 6}s`;
    col.style.fontSize = `${0.55 + Math.random() * 0.35}rem`;
    col.textContent = Array.from({ length: 28 }, () => chars[Math.floor(Math.random() * chars.length)]).join('\n');
    container.appendChild(col);
  }
}
