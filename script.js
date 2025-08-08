// Helpers
const qs = (s, r = document) => r.querySelector(s);
const qsa = (s, r = document) => Array.from(r.querySelectorAll(s));


// YEAR
(() => { const el = qs('#year'); if (el) el.textContent = String(new Date().getFullYear()); })();

// Grid overlay removed per request

// Scroll-spy for nav
(() => {
  const links = Array.from(document.querySelectorAll('.site-nav a[href^="#"]'));
  if (links.length === 0) return;
  const map = new Map();
  links.forEach((a) => {
    const id = a.getAttribute('href');
    const section = id ? document.querySelector(id) : null;
    if (section) map.set(section, a);
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const link = map.get(entry.target);
      if (!link) return;
      if (entry.isIntersecting) {
        links.forEach(l => l.classList.remove('is-active'));
        link.classList.add('is-active');
      }
    });
  }, { rootMargin: '-40% 0px -55% 0px', threshold: [0, 1] });
  map.forEach((_, section) => io.observe(section));
})();

// Grid overlay toggle removed per request

// Mobile menu toggle (single nav)
(() => {
  const toggle = qs('[data-action="menu-toggle"]');
  const closeLinks = qsa('[data-action="menu-close"]');
  if (!toggle) return;

  function openMenu() {
    document.body.classList.add('menu-open');
  }
  function closeMenu() {
    document.body.classList.remove('menu-open');
  }
  toggle.addEventListener('click', () => {
    const isOpen = document.body.classList.contains('menu-open');
    if (isOpen) closeMenu(); else openMenu();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('menu-open')) closeMenu();
  });
  closeLinks.forEach((lnk) => lnk.addEventListener('click', closeMenu));
})();

// About: animate inner red frame once on enter
(() => {
  const inner = qs('.portrait .inner-red');
  if (!inner) return;
  let played = false;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting && !played) {
        played = true;
        inner.animate([
          { opacity: 0, transform: 'scale(0.98)' },
          { opacity: 1, transform: 'scale(1.00)' }
        ], { duration: prefersReduced ? 300 : 600, easing: 'ease-out', fill: 'forwards' });
      }
    });
  }, { threshold: 0.4 });
  io.observe(qs('#about'));
})();

// Software filter tabs
(() => {
  const tabs = qsa('.tool-tabs .tab');
  const cards = qsa('.tool-card');
  if (tabs.length === 0) return;
  function applyFilter(filter) {
    cards.forEach((c) => {
      const ok = filter === 'all' || c.dataset.discipline === filter;
      c.style.display = ok ? '' : 'none';
    });
  }
  tabs.forEach((t) => {
    t.addEventListener('click', () => {
      tabs.forEach(x => x.classList.remove('is-active'));
      t.classList.add('is-active');
      applyFilter(t.dataset.filter);
    });
  });
})();

// Mobile: show more projects
(() => {
  const btn = qs('[data-action="see-more-projects"]');
  const grid = qs('.work-grid');
  if (!btn || !grid) return;
  btn.addEventListener('click', () => {
    grid.classList.remove('collapsed');
    btn.closest('.work-more')?.remove();
  });
})();

// Skill beans (Profiles): toggle panels
(() => {
  const beans = qsa('.skill-beans .bean');
  const panels = qsa('.skill-beans .bean-panel');
  if (beans.length === 0) return;
  function show(skill) {
    beans.forEach(b => b.classList.toggle('is-active', b.dataset.skill === skill));
    panels.forEach(p => p.classList.toggle('is-active', p.dataset.skill === skill));
  }
  beans.forEach(b => b.addEventListener('click', () => show(b.dataset.skill)));
})();

// Drawer removed per spec

// Polar rose canvas animation
(() => {
  const canvas = qs('#rose');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));

  function resizeForDPR() {
    const sizeCss = canvas.clientWidth; // square
    dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    canvas.width = Math.floor(sizeCss * dpr);
    canvas.height = Math.floor(sizeCss * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeForDPR();
  window.addEventListener('resize', resizeForDPR);

  let rotation = 0;
  let lastTime = performance.now();
  let elapsedSeconds = 0;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Animation configuration (slow and smooth)
  const PERIOD_K = prefersReduced ? 60 : 30; // seconds for one full k morph cycle
  const PERIOD_BREATH = prefersReduced ? 20 : 12; // seconds for scale breathing
  const ROTATION_SPEED = prefersReduced ? 0.02 : 0.04; // radians per second
  const BREATH_AMPLITUDE = prefersReduced ? 0.015 : 0.03; // +/- scale
  const K_CENTER = 2.75;
  const K_AMPLITUDE = 0.75; // results in [2.0, 3.5]
  const STEPS = 1080; // path resolution

  function drawRose() {
    // Fully clear using device pixels to avoid ghosting
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();

    const w = canvas.clientWidth;
    const h = canvas.clientHeight;

    const cx = w / 2;
    const cy = h / 2;
    // Breathing scale
    const breath = 1 + BREATH_AMPLITUDE * Math.sin((Math.PI * 2 * elapsedSeconds) / PERIOD_BREATH);
    const radius = Math.min(w, h) * 0.42 * breath;

    // Morphing parameter k
    const currentK = K_CENTER + K_AMPLITUDE * Math.sin((Math.PI * 2 * elapsedSeconds) / PERIOD_K);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotation);

    // Black main stroke (only one path)
    ctx.beginPath();
    for (let i = 0; i <= STEPS; i++) { // 0..2π with fine steps
      const theta = (i / STEPS) * Math.PI * 2;
      const r = Math.cos(currentK * theta) * radius;
      const x = r * Math.cos(theta);
      const y = r * Math.sin(theta);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 1 / dpr;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
    ctx.stroke();

    // Red offset stroke (only one path)
    ctx.beginPath();
    const redPhase = 0.12; // fixed phase offset for a single clean red stroke
    for (let i = 0; i <= STEPS; i++) {
      const theta = (i / STEPS) * Math.PI * 2;
      const r = Math.sin(currentK * theta + redPhase) * (radius * 0.985);
      const x = r * Math.cos(theta);
      const y = r * Math.sin(theta);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1 / dpr;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
    ctx.stroke();

    ctx.restore();
  }

  function tick(now) {
    const dtMs = Math.min(64, now - lastTime);
    lastTime = now;
    const dt = dtMs / 1000; // seconds

    elapsedSeconds += dt;
    rotation += ROTATION_SPEED * dt;

    // Pause when not visible (basic heuristic)
    const rect = canvas.getBoundingClientRect();
    const isVisible = rect.bottom > 0 && rect.top < window.innerHeight;
    if (isVisible) drawRose();

    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();

// Lissajous (Product Design) – dual line, slow morph
(() => {
  const canvas = qs('#lissajous-product');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    const w = canvas.clientWidth || 144;
    const h = canvas.clientHeight || 96;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  let t = 0;
  let last = performance.now();
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PERIOD = prefersReduced ? 10 : 6; // a lot faster
  const ROT = prefersReduced ? 0.08 : 0.16; // a lot faster

  function draw() {
    // Clear precisely
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();

    const w = (canvas.clientWidth || 144);
    const h = (canvas.clientHeight || 96);
    const cx = w / 2;
    const cy = h / 2;
    const scale = Math.min(w, h) * 0.42;

    const a = 3, b = 2; // ratio 3:2
    const delta = Math.sin((2 * Math.PI * t) / PERIOD) * Math.PI / 6; // drift ±30°

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ROT * t);

    // Black path
    ctx.beginPath();
    const steps = 1200;
    for (let i = 0; i <= steps; i++) {
      const u = (i / steps) * Math.PI * 2;
      const x = scale * Math.sin(a * u + delta);
      const y = scale * Math.sin(b * u);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 1 / Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    ctx.stroke();

    // Red path (slight phase offset)
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const u = (i / steps) * Math.PI * 2;
      const x = scale * Math.sin(a * u + delta + 0.2);
      const y = scale * Math.sin(b * u + 0.02);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1 / Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    ctx.stroke();

    ctx.restore();
  }

  let animId = null;
  function tick(now) {
    const dt = (now - last) / 1000; last = now; t += dt;
    const rect = canvas.getBoundingClientRect();
    const visible = rect.bottom > 0 && rect.top < window.innerHeight;
    if (visible) draw();
    animId = requestAnimationFrame(tick);
  }
  // Start/stop on hover
  const host = canvas.closest('.discipline-card');
  function start() { if (!animId) { last = performance.now(); animId = requestAnimationFrame(tick); } }
  function stop() { if (animId) { cancelAnimationFrame(animId); animId = null; } }
  stop();
  host?.addEventListener('mouseenter', start);
  host?.addEventListener('mouseleave', stop);
  // Render one static frame initially
  const redraw = () => { try { resize(); } catch(_) {} draw(); };
  draw();
  window.addEventListener('load', redraw);
  window.addEventListener('orientationchange', redraw);
})();

// Hypotrochoid/Epitrochoid pair (User Research) – gear synergy
(() => {
  const canvas = qs('#trochoid-research');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    const w = canvas.clientWidth || 144;
    const h = canvas.clientHeight || 96;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  let t = 0;
  let last = performance.now();
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PERIOD = prefersReduced ? 11 : 7; // a lot faster
  const ROT = prefersReduced ? 0.04 : 0.12; // a lot faster

  function draw() {
    // Clear
    ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore();

    const w = (canvas.clientWidth || 144);
    const h = (canvas.clientHeight || 96);
    const cx = w / 2;
    const cy = h / 2;
    const scale = Math.min(w, h) * 0.42;

    // Ratio R/r near integer (e.g., ~5)
    const baseRatio = 5; // target integer
    const drift = 0.15 * Math.sin((2 * Math.PI * t) / PERIOD); // ±0.15
    const ratio = baseRatio + drift;
    const r = scale / ratio; // small gear radius scaled
    const R = r * ratio; // big gear radius
    const d = r * 0.9; // pen offset

    // Helper to sample
    function path(deltaR = 0, deltaD = 0) {
      ctx.beginPath();
      const steps = 1400;
      for (let i = 0; i <= steps; i++) {
        const th = (i / steps) * Math.PI * 2 * ratio; // cover lcm cycles
        const rr = r + deltaR;
        const dd = d + deltaD;
        const x = (R - rr) * Math.cos(th) + dd * Math.cos(((R - rr) / rr) * th);
        const y = (R - rr) * Math.sin(th) - dd * Math.sin(((R - rr) / rr) * th);
        const X = x * 0.5; // fit within scale bounds
        const Y = y * 0.5;
        if (i === 0) ctx.moveTo(cx + X, cy + Y); else ctx.lineTo(cx + X, cy + Y);
      }
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ROT * t);
    ctx.translate(-cx, -cy);

    // Black path
    path(0, 0);
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 1 / Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    ctx.stroke();

    // Red path with tiny deltas
    path(r * 0.02, d * -0.03);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1 / Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    ctx.stroke();

    ctx.restore();
  }

  let animId = null;
  function tick(now) {
    const dt = (now - last) / 1000; last = now; t += dt;
    const rect = canvas.getBoundingClientRect();
    const visible = rect.bottom > 0 && rect.top < window.innerHeight;
    if (visible) draw();
    animId = requestAnimationFrame(tick);
  }
  const host = canvas.closest('.discipline-card');
  function start() { if (!animId) { last = performance.now(); animId = requestAnimationFrame(tick); } }
  function stop() { if (animId) { cancelAnimationFrame(animId); animId = null; } }
  stop();
  host?.addEventListener('mouseenter', start);
  host?.addEventListener('mouseleave', stop);
  const redraw2 = () => { try { resize(); } catch(_) {} draw(); };
  draw();
  window.addEventListener('load', redraw2);
  window.addEventListener('orientationchange', redraw2);
})();

// Superellipse (SEO)
(() => {
  const canvas = qs('#superellipse-seo');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    const w = canvas.clientWidth || 144;
    const h = canvas.clientHeight || 96;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  let t = 0; let last = performance.now();
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PERIOD = prefersReduced ? 7 : 5;
  function r(th, n){ const a=1,b=1; return Math.pow(Math.pow(Math.abs(Math.cos(th)/a), n)+Math.pow(Math.abs(Math.sin(th)/b), n), -1/n); }
  function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const w=canvas.clientWidth||144,h=canvas.clientHeight||96,cx=w/2,cy=h/2,s=Math.min(w,h)*0.42; const n = 2 + 2*Math.sin((2*Math.PI*t)/PERIOD); const steps=900; ctx.beginPath(); for(let i=0;i<=steps;i++){ const th=(i/steps)*Math.PI*2; const rr=r(th,n)*s; const x=cx+rr*Math.cos(th), y=cy+rr*Math.sin(th); if(i===0)ctx.moveTo(x,y); else ctx.lineTo(x,y);} ctx.strokeStyle='#111'; ctx.lineWidth=1/Math.max(1,Math.min(3,devicePixelRatio||1)); ctx.stroke(); ctx.beginPath(); for(let i=0;i<=steps;i++){ const th=(i/steps)*Math.PI*2+0.08; const rr=r(th,n*0.98)*s*0.98; const x=cx+rr*Math.cos(th), y=cy+rr*Math.sin(th); if(i===0)ctx.moveTo(x,y); else ctx.lineTo(x,y);} ctx.strokeStyle='#ef4444'; ctx.stroke(); }
  let animId=null; function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; const rect=canvas.getBoundingClientRect(); const visible=rect.bottom>0 && rect.top<window.innerHeight; if(visible) draw(); animId=requestAnimationFrame(tick);} const host=canvas.closest('.discipline-card'); function start(){ if(!animId){ last=performance.now(); animId=requestAnimationFrame(tick);} } function stop(){ if(animId){ cancelAnimationFrame(animId); animId=null; }} stop(); host?.addEventListener('mouseenter', start); host?.addEventListener('mouseleave', stop); const redraw3 = () => { try { resize(); } catch(_) {} draw(); }; draw(); window.addEventListener('load', redraw3); window.addEventListener('orientationchange', redraw3);
})();

// Lemniscate pair (Design Systems) – order vs. flux
(() => {
  const canvas = qs('#lemniscate-systems');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    const w = canvas.clientWidth || 288;
    const h = canvas.clientHeight || 192;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  let t = 0;
  let last = performance.now();
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PERIOD = prefersReduced ? 16 : 9; // faster easing cycle of a
  const ROT = prefersReduced ? 0.04 : 0.12; // faster rotation
  const PHASE_PERIOD = prefersReduced ? 20 : 11; // dynamic phase oscillation
  const BREATH_PERIOD = prefersReduced ? 18 : 10; // subtle scale breath

  function draw() {
    ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore();
    const w = (canvas.clientWidth || 288);
    const h = (canvas.clientHeight || 192);
    const cx = w / 2;
    const cy = h / 2;
    const base0 = Math.min(w, h) * 0.40; // slightly larger canvas use
    const breath = 1 + 0.05 * Math.sin((2 * Math.PI * t) / BREATH_PERIOD);
    const base = base0 * breath;

    // Morph 0..1 between lemniscate and circle
    const morph = 0.5 + 0.5 * Math.sin((2 * Math.PI * t) / PERIOD);
    const a = base * 0.82;
    const circleR = base * 0.72;
    const steps = 1200;

    function samplePoint(theta, m, radiusScale = 1, phase = 0) {
      const th = theta + phase;
      const c = Math.cos(2 * th);
      const rL = c > 0 ? Math.sqrt(a * a * c) : 0; // lemniscate radius (0 where undefined)
      const rC = circleR;
      const r = ((1 - m) * rL + m * rC) * radiusScale;
      const x = r * Math.cos(th);
      const y = r * Math.sin(th);
      return [x, y];
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ROT * t);

    // Black path (primary)
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const theta = (i / steps) * Math.PI * 2;
      const [x, y] = samplePoint(theta, morph, 1.0, 0);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 1 / Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    ctx.stroke();

    // Red path (slight phase + scale offset)
    ctx.beginPath();
    const phase = 0.10 + 0.10 * Math.sin((2 * Math.PI * t) / PHASE_PERIOD);
    for (let i = 0; i <= steps; i++) {
      const theta = (i / steps) * Math.PI * 2;
      const [x, y] = samplePoint(theta, morph, 0.985, phase);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1 / Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    ctx.stroke();

    ctx.restore();
  }

  function tick(now) {
    const dt = (now - last) / 1000; last = now; t += dt;
    const rect = canvas.getBoundingClientRect();
    const visible = rect.bottom > 0 && rect.top < window.innerHeight;
    if (visible) draw();
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  window.addEventListener('load', draw);
})();

// Superformula (Graphic Design)
(() => {
  const canvas = qs('#superformula-graphic');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    const w = canvas.clientWidth || 144;
    const h = canvas.clientHeight || 96;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  let t = 0, last = performance.now();
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PERIOD = prefersReduced ? 8 : 5;

  function R(theta, m) {
    const a = 1, b = 1; const n1 = 0.3, n2 = 1.7, n3 = 1.7;
    const term = Math.pow(Math.abs(Math.cos(m * theta / 4) / a), n2) + Math.pow(Math.abs(Math.sin(m * theta / 4) / b), n3);
    return Math.pow(term, -1 / n1);
  }

  function draw() {
    ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore();
    const w = canvas.clientWidth || 144; const h = canvas.clientHeight || 96; const cx = w/2, cy = h/2; const s = Math.min(w,h)*0.38;
    const m = 5 + 2 * Math.sin((2*Math.PI*t)/PERIOD);
    const steps = 1000;

    ctx.beginPath();
    for (let i=0;i<=steps;i++){ const th = (i/steps)*Math.PI*2; const rr = R(th,m)*s; const x = cx + rr*Math.cos(th); const y = cy + rr*Math.sin(th); if(i===0)ctx.moveTo(x,y); else ctx.lineTo(x,y);} 
    ctx.strokeStyle = '#111'; ctx.lineWidth = 1/Math.max(1, Math.min(3, devicePixelRatio||1)); ctx.stroke();

    ctx.beginPath();
    for (let i=0;i<=steps;i++){ const th = (i/steps)*Math.PI*2 + 0.08; const rr = R(th,m*0.98)*s*0.98; const x = cx + rr*Math.cos(th); const y = cy + rr*Math.sin(th); if(i===0)ctx.moveTo(x,y); else ctx.lineTo(x,y);} 
    ctx.strokeStyle = '#ef4444'; ctx.stroke();
  }

  let animId = null;
  function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; const rect=canvas.getBoundingClientRect(); const visible=rect.bottom>0 && rect.top<window.innerHeight; if(visible) draw(); animId=requestAnimationFrame(tick); }
  const host = canvas.closest('.discipline-card');
  function start(){ if(!animId){ last=performance.now(); animId=requestAnimationFrame(tick);} }
  function stop(){ if(animId){ cancelAnimationFrame(animId); animId=null; }}
  stop(); host?.addEventListener('mouseenter', start); host?.addEventListener('mouseleave', stop); const redraw4 = () => { try { resize(); } catch(_) {} draw(); }; draw(); window.addEventListener('load', redraw4); window.addEventListener('orientationchange', redraw4);
})();

// Cassini ovals (Copywriting) – tension balance
(() => {
  const canvas = qs('#cassini-copy');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    const w = canvas.clientWidth || 288;
    const h = canvas.clientHeight || 192;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  let t = 0;
  let last = performance.now();
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PERIOD = prefersReduced ? 10 : 6; // a lot faster

  function draw() {
    ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore();
    const w = (canvas.clientWidth || 288);
    const h = (canvas.clientHeight || 192);
    const cx = w / 2;
    const cy = h / 2;
    const scale = Math.min(w, h) * 0.35;

    const c = scale * 0.6; // focal distance parameter
    const a = c * (0.95 + 0.15 * (0.5 + 0.5 * Math.sin((2 * Math.PI * t) / PERIOD))); // toggles around c
    const a2 = a * 0.98; // second line

    function plot(A, color) {
      ctx.beginPath();
      const steps = 1400;
      for (let i = 0; i <= steps; i++) {
        const theta = (i / steps) * Math.PI * 2;
        const ct = Math.cos(theta), st = Math.sin(theta);
        // Polar form for Cassini via substitution: r^2 computed from equation
        // (r^2 + c^2)^2 - 4c^2 r^2 cos^2(theta) = A^4
        // Let u = r^2. Solve quadratic: u^2 + 2c^2 u + c^4 - 4c^2 u cos^2 - A^4 = 0
        // => u^2 + 2c^2(1-2cos^2)u + (c^4 - A^4) = 0
        const B = 2 * c * c * (1 - 2 * ct * ct);
        const C0 = c * c * c * c - A * A * A * A;
        const disc = B * B - 4 * C0;
        if (disc < 0) continue;
        const u = (-B + Math.sqrt(disc)) / 2; // principal branch
        if (u <= 0) continue;
        const r = Math.sqrt(u);
        const x = r * ct;
        const y = r * st;
        const X = cx + x;
        const Y = cy + y;
        if (i === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = 1 / Math.max(1, Math.min(3, window.devicePixelRatio || 1));
      ctx.stroke();
    }

    plot(a, '#111');
    plot(a2, '#ef4444');
  }

  let animId = null;
  function tick(now) {
    const dt = (now - last) / 1000; last = now; t += dt;
    const rect = canvas.getBoundingClientRect();
    const visible = rect.bottom > 0 && rect.top < window.innerHeight;
    if (visible) draw();
    animId = requestAnimationFrame(tick);
  }
  const host = canvas.closest('.discipline-card');
  function start() { if (!animId) { last = performance.now(); animId = requestAnimationFrame(tick); } }
  function stop() { if (animId) { cancelAnimationFrame(animId); animId = null; } }
  stop();
  host?.addEventListener('mouseenter', start);
  host?.addEventListener('mouseleave', stop);
  const redraw5 = () => { try { resize(); } catch(_) {} draw(); };
  draw();
  window.addEventListener('load', redraw5);
  window.addEventListener('orientationchange', redraw5);
})();

// Studies: helper to DPR-scale
function setupCanvas(canvas) {
  const ctx = canvas.getContext('2d');
  const resize = () => {
    const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    const w = canvas.clientWidth || 144;
    const h = canvas.clientHeight || 96;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);
  return { ctx };
}

// New Study 1: Butterfly Curve (animated rotation + dual stroke)
(() => {
  const canvas = qs('#study-butterfly'); if (!canvas) return;
  const { ctx } = setupCanvas(canvas);
  let t = 0, last = performance.now();
  const ROT = 0.15; // rad/s
  function r(th){ return Math.exp(Math.sin(th)) - 2*Math.cos(4*th) + Math.pow(Math.sin((2*th - Math.PI)/24), 5); }
  function draw(){
    // clear
    ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore();
    const w=canvas.clientWidth||144, h=canvas.clientHeight||96;
    const cx=w/2, cy=h/2, s=Math.min(w,h)*0.12;
    const steps=2000;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ROT * t);
    // Black path
    ctx.beginPath();
    for(let i=0;i<=steps;i++){
      const th = (i/steps)*Math.PI*24;
      const rr = r(th)*s;
      const x = rr*Math.cos(th);
      const y = rr*Math.sin(th);
      if(i===0)ctx.moveTo(x,y); else ctx.lineTo(x,y);
    }
    ctx.strokeStyle='#111'; ctx.lineWidth=1/Math.max(1,Math.min(3,devicePixelRatio||1)); ctx.stroke();
    // Red path (slight phase/scale offset)
    ctx.beginPath();
    for(let i=0;i<=steps;i++){
      const th = (i/steps)*Math.PI*24 + 0.06;
      const rr = r(th)*s*0.985;
      const x = rr*Math.cos(th);
      const y = rr*Math.sin(th);
      if(i===0)ctx.moveTo(x,y); else ctx.lineTo(x,y);
    }
    ctx.strokeStyle='#ef4444'; ctx.stroke();
    ctx.restore();
  }
  function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);
})();

// New Study 2: Deltoid (Hypocycloid with R=3r) – animated pen offset
(() => {
  const canvas = qs('#study-deltoid'); if (!canvas) return;
  const { ctx } = setupCanvas(canvas);
  let t = 0, last = performance.now(); const PERIOD=8;
  function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const w=canvas.clientWidth||144, h=canvas.clientHeight||96, cx=w/2, cy=h/2, s=Math.min(w,h)*0.4; const R=3, r=1, d = r*(0.8+0.15*Math.sin((2*Math.PI*t)/PERIOD)); const steps=1000; ctx.save(); ctx.translate(cx,cy); ctx.beginPath(); for(let i=0;i<=steps;i++){ const th=(i/steps)*Math.PI*2; const x=(R-r)*Math.cos(th)+d*Math.cos(((R-r)/r)*th); const y=(R-r)*Math.sin(th)-d*Math.sin(((R-r)/r)*th); const X=x*s*0.2, Y=y*s*0.2; if(i===0)ctx.moveTo(X,Y); else ctx.lineTo(X,Y);} ctx.strokeStyle='#111'; ctx.lineWidth=1/Math.max(1,Math.min(3,devicePixelRatio||1)); ctx.stroke(); // Red offset path
    ctx.beginPath(); for(let i=0;i<=steps;i++){ const th=(i/steps)*Math.PI*2+0.05; const x=(R-r)*Math.cos(th)+(d*0.98)*Math.cos(((R-r)/r)*th); const y=(R-r)*Math.sin(th)-(d*0.98)*Math.sin(((R-r)/r)*th); const X=x*s*0.2, Y=y*s*0.2; if(i===0)ctx.moveTo(X,Y); else ctx.lineTo(X,Y);} ctx.strokeStyle='#ef4444'; ctx.stroke(); ctx.restore(); }
  function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);
})();

// New Study 3: Folium of Descartes – animated parameter
(() => {
  const canvas = qs('#study-folium'); if (!canvas) return;
  const { ctx } = setupCanvas(canvas);
  let t = 0, last = performance.now();
  function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const w=canvas.clientWidth||144, h=canvas.clientHeight||96, cx=w/2, cy=h/2, s=Math.min(w,h)*12; const a = 1 + 0.25*Math.sin(t*0.8); const steps=1400; ctx.save(); ctx.translate(cx,cy); ctx.beginPath(); for(let i=0;i<=steps;i++){ const u = (i/steps)*4 - 2; const x = (3*a*u)/(1+u*u*u); const y = (3*a*u*u)/(1+u*u*u); const X = x*s*0.04, Y = y*s*0.04; if(i===0)ctx.moveTo(X,Y); else ctx.lineTo(X,Y);} ctx.strokeStyle='#111'; ctx.lineWidth=1/Math.max(1,Math.min(3,devicePixelRatio||1)); ctx.stroke(); // red offset slight scale
    ctx.beginPath(); for(let i=0;i<=steps;i++){ const u = (i/steps)*4 - 2; const x = (3*(a*0.985)*u)/(1+u*u*u); const y = (3*(a*0.985)*u*u)/(1+u*u*u); const X = x*s*0.04, Y = y*s*0.04; if(i===0)ctx.moveTo(X,Y); else ctx.lineTo(X,Y);} ctx.strokeStyle='#ef4444'; ctx.stroke(); ctx.restore(); }
  function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);
})();

// Study 4: Cardioid (r = a(1 - cos theta))
(() => {
  const canvas = qs('#study-cardioid'); if (!canvas) return; const { ctx } = setupCanvas(canvas);
  let t=0,last=performance.now();
  function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const w=canvas.clientWidth||144,h=canvas.clientHeight||96,cx=w/2,cy=h/2,s=Math.min(w,h)*0.42; const a= s*(0.8+0.1*Math.sin(t*0.8)); const steps=1000; ctx.beginPath(); for(let i=0;i<=steps;i++){ const th=(i/steps)*Math.PI*2; const r=a*(1-Math.cos(th)); const x=cx + r*Math.cos(th); const y=cy + r*Math.sin(th); if(i===0)ctx.moveTo(x,y); else ctx.lineTo(x,y);} ctx.strokeStyle='#111'; ctx.lineWidth=1/Math.max(1,Math.min(3,devicePixelRatio||1)); ctx.stroke(); ctx.beginPath(); for(let i=0;i<=steps;i++){ const th=(i/steps)*Math.PI*2+0.06; const r=(a*0.985)*(1-Math.cos(th)); const x=cx + r*Math.cos(th); const y=cy + r*Math.sin(th); if(i===0)ctx.moveTo(x,y); else ctx.lineTo(x,y);} ctx.strokeStyle='#ef4444'; ctx.stroke(); }
  function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);
})();

// Study 5: Nephroid (epicycloid k=2)
(() => {
  const canvas = qs('#study-nephroid'); if(!canvas) return; const { ctx } = setupCanvas(canvas);
  let t=0,last=performance.now(); const PERIOD=7;
  function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const w=canvas.clientWidth||144,h=canvas.clientHeight||96,cx=w/2,cy=h/2,s=Math.min(w,h)*0.36; const R=s*0.7, r=R/2, d=r*(0.9+0.08*Math.sin((2*Math.PI*t)/PERIOD)); const steps=1000; ctx.beginPath(); for(let i=0;i<=steps;i++){ const th=(i/steps)*Math.PI*4; const x=(R - r)*Math.cos(th) + d*Math.cos(((R - r)/r)*th); const y=(R - r)*Math.sin(th) - d*Math.sin(((R - r)/r)*th); const X=cx + x*0.3, Y=cy + y*0.3; if(i===0)ctx.moveTo(X,Y); else ctx.lineTo(X,Y);} ctx.strokeStyle='#111'; ctx.lineWidth=1/Math.max(1,Math.min(3,devicePixelRatio||1)); ctx.stroke(); ctx.beginPath(); for(let i=0;i<=steps;i++){ const th=(i/steps)*Math.PI*4+0.05; const x=(R - r)*Math.cos(th) + (d*0.98)*Math.cos(((R - r)/r)*th); const y=(R - r)*Math.sin(th) - (d*0.98)*Math.sin(((R - r)/r)*th); const X=cx + x*0.3, Y=cy + y*0.3; if(i===0)ctx.moveTo(X,Y); else ctx.lineTo(X,Y);} ctx.strokeStyle='#ef4444'; ctx.stroke(); }
  function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);
})();

// Study 6: Involute of a Circle
(() => {
  const canvas = qs('#study-involute'); if(!canvas) return; const { ctx } = setupCanvas(canvas);
  let t=0,last=performance.now();
  function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const w=canvas.clientWidth||144,h=canvas.clientHeight||96,cx=w/2,cy=h/2; const R=Math.min(w,h)*0.18; const span = Math.PI*3; const steps=1400; ctx.beginPath(); for(let i=0;i<=steps;i++){ const th = (i/steps)*span + 0.1*Math.sin(t*0.6); const x = cx + (R*(Math.cos(th) + th*Math.sin(th))); const y = cy + (R*(Math.sin(th) - th*Math.cos(th))); if(i===0)ctx.moveTo(x,y); else ctx.lineTo(x,y);} ctx.strokeStyle='#111'; ctx.lineWidth=1/Math.max(1,Math.min(3,devicePixelRatio||1)); ctx.stroke(); ctx.beginPath(); for(let i=0;i<=steps;i++){ const th = (i/steps)*span + 0.1*Math.sin(t*0.6)+0.04; const x = cx + (R*(Math.cos(th) + th*Math.sin(th)))*0.985; const y = cy + (R*(Math.sin(th) - th*Math.cos(th)))*0.985; if(i===0)ctx.moveTo(x,y); else ctx.lineTo(x,y);} ctx.strokeStyle='#ef4444'; ctx.stroke(); }
  function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);
})();

// Study 7: Conchoid of Nicomedes
(() => {
  const canvas = qs('#study-conchoid'); if(!canvas) return; const { ctx } = setupCanvas(canvas);
  let t=0,last=performance.now();
  function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const w=canvas.clientWidth||144,h=canvas.clientHeight||96,cx=w/2,cy=h/2,s=Math.min(w,h)*0.25; const a=s*0.8, b=s*(0.6+0.1*Math.sin(t*0.6)); const steps=1000; ctx.beginPath(); for(let i=0;i<=steps;i++){ const th=(i/steps)*Math.PI*2; const r = a + b/Math.cos(th); const x = cx + r*Math.cos(th); const y = cy + r*Math.sin(th); if(i===0)ctx.moveTo(x,y); else ctx.lineTo(x,y);} ctx.strokeStyle='#111'; ctx.lineWidth=1/Math.max(1,Math.min(3,devicePixelRatio||1)); ctx.stroke(); ctx.beginPath(); for(let i=0;i<=steps;i++){ const th=(i/steps)*Math.PI*2+0.06; const r = (a*0.985) + (b*0.985)/Math.cos(th); const x = cx + r*Math.cos(th); const y = cy + r*Math.sin(th); if(i===0)ctx.moveTo(x,y); else ctx.lineTo(x,y);} ctx.strokeStyle='#ef4444'; ctx.stroke(); }
  function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);
})();

// Study 8: Witch of Agnesi
(() => {
  const canvas = qs('#study-agnesi'); if(!canvas) return; const { ctx } = setupCanvas(canvas);
  let t=0,last=performance.now();
  function yOf(x,a){ return (a*a*a)/(x*x + a*a); }
  function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const w=canvas.clientWidth||144,h=canvas.clientHeight||96,cx=w/2,cy=h*0.7; const a = Math.min(w,h)*0.18*(1+0.1*Math.sin(t*0.7)); const span = Math.min(w, h)*0.8; const steps=900; ctx.beginPath(); for(let i=0;i<=steps;i++){ const x = (i/steps - 0.5)*span; const y = -yOf(x,a); if(i===0)ctx.moveTo(cx+x, cy+y); else ctx.lineTo(cx+x, cy+y);} ctx.strokeStyle='#111'; ctx.lineWidth=1/Math.max(1,Math.min(3,devicePixelRatio||1)); ctx.stroke(); ctx.beginPath(); for(let i=0;i<=steps;i++){ const x = (i/steps - 0.5)*span; const y = -yOf(x,a*0.985); if(i===0)ctx.moveTo(cx+x, cy+y); else ctx.lineTo(cx+x, cy+y);} ctx.strokeStyle='#ef4444'; ctx.stroke(); }
  function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);
})();

// Client logos rotation removed per request; showing first five statically



// Study 9: Trefoil Knot (3D param projection with rotation)
(() => {
  const canvas = qs('#study-trefoil'); if(!canvas) return; const { ctx } = setupCanvas(canvas);
  let t=0,last=performance.now();
  function P(u){ const x = Math.sin(u)+2*Math.sin(2*u); const y = Math.cos(u)-2*Math.cos(2*u); const z = -Math.sin(3*u); return [x,y,z]; }
  function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const w=canvas.clientWidth||144,h=canvas.clientHeight||96,cx=w/2,cy=h/2,s=Math.min(w,h)*10; const steps=800; const ax = 0.6+0.2*Math.sin(t*0.7), ay=0.6+0.2*Math.cos(t*0.6); ctx.beginPath(); for(let i=0;i<=steps;i++){ const u=i/steps*Math.PI*2; let [x,y,z]=P(u); // rotate
    const ry = ay; const rx = ax; // simple rotations
    // rotate around x
    let y1 = y*Math.cos(rx)-z*Math.sin(rx); let z1 = y*Math.sin(rx)+z*Math.cos(rx); let x1=x;
    // rotate around y
    let z2 = z1*Math.cos(ry)+x1*Math.sin(ry); let x2 = -z1*Math.sin(ry)+x1*Math.cos(ry); let y2=y1;
    const X=cx + x2*s*0.05, Y=cy + y2*s*0.05; if(i===0) ctx.moveTo(X,Y); else ctx.lineTo(X,Y);} ctx.strokeStyle='#111'; ctx.lineWidth=1/Math.max(1,Math.min(3,devicePixelRatio||1)); ctx.stroke(); ctx.beginPath(); for(let i=0;i<=steps;i++){ const u=i/steps*Math.PI*2+0.05; let [x,y,z]=P(u); let y1 = y*Math.cos(ax)-z*Math.sin(ax); let z1 = y*Math.sin(ax)+z*Math.cos(ax); let x1=x; let z2 = z1*Math.cos(ay)+x1*Math.sin(ay); let x2 = -z1*Math.sin(ay)+x1*Math.cos(ay); let y2=y1; const X=cx + x2*s*0.049, Y=cy + y2*s*0.049; if(i===0) ctx.moveTo(X,Y); else ctx.lineTo(X,Y);} ctx.strokeStyle='#ef4444'; ctx.stroke(); }
  function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);
})();

// Study 13: Halftone Pulse (Dots)
(() => { const canvas=qs('#study-halftone'); if(!canvas) return; const { ctx }=setupCanvas(canvas); let t=0,last=performance.now(); function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const W=canvas.clientWidth||144,H=canvas.clientHeight||96; const cols=18, rows=12; const gx=W/(cols+1), gy=H/(rows+1); for(let y=1;y<=rows;y++){ for(let x=1;x<=cols;x++){ const cx=x*gx, cy=y*gy; const d=Math.hypot((cx-W/2),(cy-H/2)); const r=1 + 2.2*Math.sin(0.02*d + t*2.2); ctx.fillStyle = ((x+y)%2===0)? '#111':'#ef4444'; ctx.beginPath(); ctx.arc(cx, cy, Math.max(0.5, Math.abs(r)), 0, Math.PI*2); ctx.fill(); } } } function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);} )();

// Study 14: Constellations (Dots with flicker)
(() => { const canvas=qs('#study-constellations'); if(!canvas) return; const { ctx }=setupCanvas(canvas); const W=()=>canvas.clientWidth||144,H=()=>canvas.clientHeight||96; let stars=Array.from({length:60},()=>({x:Math.random()*W(), y:Math.random()*H(), tw:Math.random()*2})); function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); for(const s of stars){ const r=0.6+0.8*Math.abs(Math.sin(performance.now()/400 + s.tw)); ctx.fillStyle = Math.random()<0.05? '#ef4444':'#111'; ctx.fillRect(s.x, s.y, r, r); } } function tick(){ draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);} )();

// Study 15: Flow Field (Dots advecting)
(() => { const canvas=qs('#study-flowdots'); if(!canvas) return; const { ctx }=setupCanvas(canvas); const W=()=>canvas.clientWidth||144,H=()=>canvas.clientHeight||96; let t=0,last=performance.now(); let pts=Array.from({length:220},()=>({x:Math.random()*W(), y:Math.random()*H()})); function field(x,y,t){ const a=Math.sin(y*0.04 + t*0.8) + Math.cos(x*0.05 - t*0.7); return a*0.6; } function step(dt){ for(const p of pts){ const a=field(p.x,p.y,t); p.x+=Math.cos(a)*20*dt; p.y+=Math.sin(a)*20*dt; if(p.x<0) p.x+=W(); if(p.x>W()) p.x-=W(); if(p.y<0) p.y+=H(); if(p.y>H()) p.y-=H(); } } function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.fillStyle='rgba(255,255,255,0.2)'; ctx.fillRect(0,0,canvas.width,canvas.height); const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1)); ctx.setTransform(dpr,0,0,dpr,0,0); for(const p of pts){ ctx.fillStyle='#111'; ctx.fillRect(p.x, p.y, 1, 1); ctx.fillStyle='#ef4444'; ctx.fillRect(p.x+0.6, p.y+0.6, 1, 1); } } function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; step(dt); draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);} )();

// Study 16: Moiré Grid (Dots interference)
(() => { const canvas=qs('#study-moiregrid'); if(!canvas) return; const { ctx }=setupCanvas(canvas); let t=0,last=performance.now(); function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const W=canvas.clientWidth||144,H=canvas.clientHeight||96; const step=8; for(let y=step/2;y<H;y+=step){ for(let x=step/2;x<W;x+=step){ const v = (Math.sin((x+t*12)/12)+Math.sin((y-t*10)/12)); const r = 0.6 + 1.2*((v+2)/4); ctx.fillStyle = (x+y)%2===0? '#111':'#ef4444'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2); ctx.fill(); } } } function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);} )();

// Study 17: Pulse Rings (Dots radiating outward)
(() => { const canvas=qs('#study-pulserings'); if(!canvas) return; const { ctx }=setupCanvas(canvas); let t=0,last=performance.now(); function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const W=canvas.clientWidth||144,H=canvas.clientHeight||96,cx=W/2,cy=H/2; const rings=8; for(let k=0;k<rings;k++){ const R = (k + (t*1.5)%1) * (Math.min(W,H)/rings/2); const n = 18 + k*2; for(let i=0;i<n;i++){ const th=i/n*Math.PI*2; const x=cx + R*Math.cos(th), y=cy + R*Math.sin(th); const pulse = 0.6+0.9*Math.abs(Math.sin(t*2 + k*0.6 + i*0.2)); ctx.fillStyle = (i%2===0)? '#111':'#ef4444'; ctx.beginPath(); ctx.arc(x,y, pulse, 0, Math.PI*2); ctx.fill(); } } } function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);} )();

// Study 18: Brownian Field (random walkers dots)
(() => { const canvas=qs('#study-brownian'); if(!canvas) return; const { ctx }=setupCanvas(canvas); const W=()=>canvas.clientWidth||144,H=()=>canvas.clientHeight||96; let walkers=Array.from({length:120},()=>({x:Math.random()*W(), y:Math.random()*H()})); function step(){ for(const w of walkers){ w.x += (Math.random()-0.5)*2; w.y += (Math.random()-0.5)*2; if(w.x<0) w.x+=W(); if(w.x>W()) w.x-=W(); if(w.y<0) w.y+=H(); if(w.y>H()) w.y-=H(); } } function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.fillStyle='rgba(255,255,255,0.25)'; ctx.fillRect(0,0,canvas.width,canvas.height); for(const w of walkers){ ctx.fillStyle = '#111'; ctx.fillRect(w.x, w.y, 1, 1); ctx.fillStyle = '#ef4444'; ctx.fillRect(w.x+0.4, w.y+0.4, 1, 1);} ctx.restore(); } function tick(){ step(); draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);} )();

// Study 19: Phyllotaxis Spiral (dots)
(() => { const canvas=qs('#study-spiraldots'); if(!canvas) return; const { ctx }=setupCanvas(canvas); let t=0,last=performance.now(); function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const W=canvas.clientWidth||144,H=canvas.clientHeight||96,cx=W/2,cy=H/2; const N=400; const golden = Math.PI*(3-Math.sqrt(5)); for(let i=0;i<N;i++){ const a=i*golden + t*0.8; const r=0.8*Math.sqrt(i); const x=cx + r*Math.cos(a), y=cy + r*Math.sin(a); ctx.fillStyle = i%3===0? '#ef4444':'#111'; ctx.fillRect(x, y, 1, 1);} } function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);} )();

// Study 20: Ripple Grid (Dots)
(() => { const canvas=qs('#study-ripplegrid'); if(!canvas) return; const { ctx }=setupCanvas(canvas); let t=0,last=performance.now(); function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const W=canvas.clientWidth||144,H=canvas.clientHeight||96; const step=10; for(let y=step/2;y<H;y+=step){ for(let x=step/2;x<W;x+=step){ const d=Math.hypot(x-W/2,y-H/2); const r=0.6 + 1.4*Math.sin(d*0.15 - t*3); ctx.fillStyle = (x/step + y/step)%2===0? '#111':'#ef4444'; ctx.beginPath(); ctx.arc(x,y,Math.max(0.3,Math.abs(r)),0,Math.PI*2); ctx.fill(); } } } function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);} )();

// Study 21: Orbital Rings (Dots)
(() => { const canvas=qs('#study-orbitsdots'); if(!canvas) return; const { ctx }=setupCanvas(canvas); let t=0,last=performance.now(); function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const W=canvas.clientWidth||144,H=canvas.clientHeight||96,cx=W/2,cy=H/2; const rings=[10,18,26,34]; rings.forEach((R,idx)=>{ const n= Math.floor(R/2); for(let i=0;i<n;i++){ const th = i/n*Math.PI*2 + t*(0.4 + idx*0.1); const x=cx + R*Math.cos(th), y=cy + R*Math.sin(th); ctx.fillStyle = i%3===0? '#ef4444':'#111'; ctx.fillRect(x,y,1,1);} }); } function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);} )();

// Study 22: Diagonal Pulse (Dots)
(() => { const canvas=qs('#study-diagpulse'); if(!canvas) return; const { ctx }=setupCanvas(canvas); let t=0,last=performance.now(); function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const W=canvas.clientWidth||144,H=canvas.clientHeight||96; const step=9; for(let y=step/2;y<H;y+=step){ for(let x=step/2;x<W;x+=step){ const v = Math.sin((x+y)*0.12 - t*3); const r = 0.6 + 1.1*(v*0.5+0.5); ctx.fillStyle = (x+y)%4<2? '#111':'#ef4444'; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill(); } } } function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);} )();

// Study 23: Rose Curve (Dots)
(() => { const canvas=qs('#study-rosedots'); if(!canvas) return; const { ctx }=setupCanvas(canvas); let t=0,last=performance.now(); function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const W=canvas.clientWidth||144,H=canvas.clientHeight||96,cx=W/2,cy=H/2; const s=Math.min(W,H)*0.42; const k = 2.5 + 1.0*Math.sin(t*0.4); const steps=1400; for(let i=0;i<=steps;i++){ const th=(i/steps)*Math.PI*2; const r = Math.cos(k*th)*s; const x=cx + r*Math.cos(th), y=cy + r*Math.sin(th); const col = i%7===0? '#ef4444':'#111'; ctx.fillStyle=col; ctx.fillRect(x,y,1,1);} } function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);} )();

// Study 24: Perimeter Orbit (Dots)
(() => { const canvas=qs('#study-perimeter'); if(!canvas) return; const { ctx }=setupCanvas(canvas); let t=0,last=performance.now(); function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const W=canvas.clientWidth||144,H=canvas.clientHeight||96; const N=120; for(let i=0;i<N;i++){ const u=i/N; const px = (u<0.25)? (u*4*W) : (u<0.5? W : (u<0.75? W - (u-0.5)*4*W : 0)); const py = (u<0.25)? 0 : (u<0.5? (u-0.25)*4*H : (u<0.75? H : H - (u-0.75)*4*H)); const phase = t*2 + i*0.1; const ox = Math.sin(phase)*1.2, oy = Math.cos(phase)*1.2; ctx.fillStyle = i%5===0? '#ef4444':'#111'; ctx.fillRect(px+ox, py+oy, 1, 1);} } function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);} )();

// Study 25: Sine Weave (Lines, padded)
(() => { const canvas=qs('#study-sineweave'); if(!canvas) return; const { ctx }=setupCanvas(canvas); let t=0,last=performance.now(); function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const W=canvas.clientWidth||144,H=canvas.clientHeight||96; const pad=8; const A=(H-2*pad)/4; const rows=6; ctx.lineWidth=1/Math.max(1,Math.min(3,devicePixelRatio||1)); for(let r=0;r<rows;r++){ const y= pad + (r+0.5)*(H-2*pad)/rows; ctx.beginPath(); for(let x=pad;x<=W-pad;x++){ const yy = y + A*Math.sin((x*0.15)+t*2 + r*0.6); if(x===pad) ctx.moveTo(x,yy); else ctx.lineTo(x,yy);} ctx.strokeStyle = r%2===0? '#111':'#ef4444'; ctx.stroke(); } } function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);} )();

// Study 26: Polygon Morph (Lines, padded)
(() => { const canvas=qs('#study-polymorph'); if(!canvas) return; const { ctx }=setupCanvas(canvas); let t=0,last=performance.now(); function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const W=canvas.clientWidth||144,H=canvas.clientHeight||96,cx=W/2,cy=H/2; const pad=10; const R=Math.min(W,H)/2 - pad; const sides = 3 + Math.floor((Math.sin(t*0.8)+1)*2.5); ctx.beginPath(); for(let i=0;i<=sides;i++){ const th=i/sides*Math.PI*2 + t*0.5; const x=cx + R*0.7*Math.cos(th), y=cy + R*0.7*Math.sin(th); if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);} ctx.strokeStyle='#111'; ctx.lineWidth=1/Math.max(1,Math.min(3,devicePixelRatio||1)); ctx.stroke(); ctx.beginPath(); for(let i=0;i<=sides;i++){ const th=i/sides*Math.PI*2 + t*0.5 + 0.2; const x=cx + R*0.68*Math.cos(th), y=cy + R*0.68*Math.sin(th); if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);} ctx.strokeStyle='#ef4444'; ctx.stroke(); } function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);} )();

// Study 27: Bezier Loop (Lines, padded)
(() => { const canvas=qs('#study-bezierloop'); if(!canvas) return; const { ctx }=setupCanvas(canvas); let t=0,last=performance.now(); function C(k){ const W=canvas.clientWidth||144,H=canvas.clientHeight||96,cx=W/2,cy=H/2,R=Math.min(W,H)/2 - 10; const a=k*Math.PI*2; return [cx+R*0.6*Math.cos(a), cy+R*0.4*Math.sin(a)]; } function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); ctx.lineWidth=1/Math.max(1,Math.min(3,devicePixelRatio||1)); const p0=C((t*0.1)%1), p1=C((t*0.1+0.25)%1), p2=C((t*0.1+0.5)%1), p3=C((t*0.1+0.75)%1); ctx.beginPath(); ctx.moveTo(...p0); ctx.bezierCurveTo(...p1, ...p2, ...p3); ctx.strokeStyle='#111'; ctx.stroke(); ctx.beginPath(); const q0=C(((t*0.1)+0.05)%1), q1=C(((t*0.1+0.25)+0.05)%1), q2=C(((t*0.1+0.5)+0.05)%1), q3=C(((t*0.1+0.75)+0.05)%1); ctx.moveTo(...q0); ctx.bezierCurveTo(...q1, ...q2, ...q3); ctx.strokeStyle='#ef4444'; ctx.stroke(); } function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);} )();

// Study 28: Lissajous Net (Lines, padded)
(() => { const canvas=qs('#study-lissajnet'); if(!canvas) return; const { ctx }=setupCanvas(canvas); let t=0,last=performance.now(); function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const W=canvas.clientWidth||144,H=canvas.clientHeight||96,cx=W/2,cy=H/2; const pad=10; const s=Math.min(W,H)/2 - pad; const a=3,b=4, delta = 0.6 + 0.4*Math.sin(t*0.7); ctx.beginPath(); for(let i=0;i<=800;i++){ const u=i/800*Math.PI*2; const x=cx + s*0.8*Math.sin(a*u + delta); const y=cy + s*0.6*Math.sin(b*u); if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);} ctx.strokeStyle='#111'; ctx.lineWidth=1/Math.max(1,Math.min(3,devicePixelRatio||1)); ctx.stroke(); ctx.beginPath(); for(let i=0;i<=800;i++){ const u=i/800*Math.PI*2; const x=cx + s*0.78*Math.sin(a*u + delta + 0.3); const y=cy + s*0.58*Math.sin(b*u + 0.04); if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);} ctx.strokeStyle='#ef4444'; ctx.stroke(); } function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);} )();

// Study 29: Ray Burst (Lines, padded center-to-ring)
(() => { const canvas=qs('#study-rayburst'); if(!canvas) return; const { ctx }=setupCanvas(canvas); let t=0,last=performance.now(); function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const W=canvas.clientWidth||144,H=canvas.clientHeight||96,cx=W/2,cy=H/2; const pad=10; const R=Math.min(W,H)/2 - pad; const rays=48; ctx.lineWidth=1/Math.max(1,Math.min(3,devicePixelRatio||1)); for(let i=0;i<rays;i++){ const ang = i/rays*Math.PI*2 + t*0.4; const r1 = R*0.2 + (Math.sin(t*2 + i*0.3)+1)*0.5*R*0.6; const x1 = cx + r1*Math.cos(ang), y1=cy + r1*Math.sin(ang); const x0 = cx + (R*0.1)*Math.cos(ang+0.2), y0=cy + (R*0.1)*Math.sin(ang+0.2); ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1); ctx.strokeStyle = i%3===0? '#ef4444':'#111'; ctx.stroke(); } } function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);} )();

// Study 30: Grid Warp (Lines, padded rectangular grid)
(() => { const canvas=qs('#study-gridwarp'); if(!canvas) return; const { ctx }=setupCanvas(canvas); let t=0,last=performance.now(); function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const W=canvas.clientWidth||144,H=canvas.clientHeight||96; const pad=8; const cols=10, rows=6; ctx.lineWidth=1/Math.max(1,Math.min(3,devicePixelRatio||1)); for(let r=0;r<=rows;r++){ ctx.beginPath(); for(let c=0;c<=cols;c++){ const x= pad + c*(W-2*pad)/cols; const y= pad + r*(H-2*pad)/rows + Math.sin((c*0.8)+t*1.5+r*0.4)*2; if(c===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);} ctx.strokeStyle = r%2===0? '#111':'#ef4444'; ctx.stroke(); } for(let c=0;c<=cols;c++){ ctx.beginPath(); for(let r=0;r<=rows;r++){ const x= pad + c*(W-2*pad)/cols + Math.cos((r*0.8)-t*1.4+c*0.3)*2; const y= pad + r*(H-2*pad)/rows; if(r===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);} ctx.strokeStyle = c%2===0? '#111':'#ef4444'; ctx.stroke(); } } function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);} )();

// Study 31: Stair Wave (Lines, step-like)
(() => { const canvas=qs('#study-stairwave'); if(!canvas) return; const { ctx }=setupCanvas(canvas); let t=0,last=performance.now(); function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const W=canvas.clientWidth||144,H=canvas.clientHeight||96; const pad=8; const steps=7; ctx.lineWidth=1/Math.max(1,Math.min(3,devicePixelRatio||1)); ctx.beginPath(); for(let i=0;i<=W-2*pad;i++){ const x=pad+i; const y= pad + (H-2*pad)*((Math.floor((i+t*20)%steps))/steps); if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);} ctx.strokeStyle='#111'; ctx.stroke(); ctx.beginPath(); for(let i=0;i<=W-2*pad;i++){ const x=pad+i; const y= pad + (H-2*pad)*((Math.floor((i+t*20+steps/2)%steps))/steps); if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);} ctx.strokeStyle='#ef4444'; ctx.stroke(); } function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);} )();

// Study 10: Sierpinski Triangle via Chaos Game (point plotting)
(() => { const canvas=qs('#study-sierpinski'); if(!canvas) return; const { ctx } = setupCanvas(canvas); const w=()=>canvas.clientWidth||144, h=()=>canvas.clientHeight||96; let pts=[[w()/2, 8], [8, h()-8], [w()-8, h()-8]]; let p=[w()/2, h()/2]; function step(){ const target=pts[Math.floor(Math.random()*3)]; p=[(p[0]+target[0])/2, (p[1]+target[1])/2]; ctx.fillStyle = Math.random()<0.5? '#111':'#ef4444'; ctx.fillRect(p[0], p[1], 1, 1);} function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); for(let i=0;i<4000;i++){ step(); } } draw(); })();

// Study 11: Cissoid of Diocles (param form), animated scale
(() => { const canvas=qs('#study-cissoid'); if(!canvas) return; const { ctx }=setupCanvas(canvas); let t=0,last=performance.now(); function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const W=canvas.clientWidth||144,H=canvas.clientHeight||96,cx=W/2,cy=H/2,s=Math.min(W,H)*0.08*(1+0.1*Math.sin(t*0.8)); const steps=1500; ctx.beginPath(); for(let i=-steps;i<=steps;i++){ const th=(i/steps)*Math.PI/2+0.0001; const r = (2*Math.pow(Math.sin(th),2))/Math.cos(th); const x = cx + r*Math.cos(th)*s; const y = cy + r*Math.sin(th)*s; if(i===-steps) ctx.moveTo(x,y); else ctx.lineTo(x,y);} ctx.strokeStyle='#111'; ctx.lineWidth=1/Math.max(1,Math.min(3,devicePixelRatio||1)); ctx.stroke(); ctx.beginPath(); for(let i=-steps;i<=steps;i++){ const th=(i/steps)*Math.PI/2+0.06; const r = (2*Math.pow(Math.sin(th),2))/Math.cos(th); const x = cx + r*Math.cos(th)*s*0.985; const y = cy + r*Math.sin(th)*s*0.985; if(i===-steps) ctx.moveTo(x,y); else ctx.lineTo(x,y);} ctx.strokeStyle='#ef4444'; ctx.stroke(); } function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);} )();

// Study 12: Limaçon of Pascal (r = a + b cos theta), animated b
(() => { const canvas=qs('#study-limacon'); if(!canvas) return; const { ctx }=setupCanvas(canvas); let t=0,last=performance.now(); function draw(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); const W=canvas.clientWidth||144,H=canvas.clientHeight||96,cx=W/2,cy=H/2,S=Math.min(W,H)*0.32; const a=S*0.6, b=S*(0.4+0.15*Math.sin(t*0.9)); const steps=1200; ctx.beginPath(); for(let i=0;i<=steps;i++){ const th=(i/steps)*Math.PI*2; const r=a + b*Math.cos(th); const x=cx + r*Math.cos(th); const y=cy + r*Math.sin(th); if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);} ctx.strokeStyle='#111'; ctx.lineWidth=1/Math.max(1,Math.min(3,devicePixelRatio||1)); ctx.stroke(); ctx.beginPath(); for(let i=0;i<=steps;i++){ const th=(i/steps)*Math.PI*2+0.06; const r=(a*0.985) + (b*0.985)*Math.cos(th); const x=cx + r*Math.cos(th); const y=cy + r*Math.sin(th); if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);} ctx.strokeStyle='#ef4444'; ctx.stroke(); } function tick(now){ const dt=(now-last)/1000; last=now; t+=dt; draw(); requestAnimationFrame(tick);} draw(); requestAnimationFrame(tick);} )();