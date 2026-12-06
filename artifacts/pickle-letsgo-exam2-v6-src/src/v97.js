  /* ══════════════════════════════════════════════════════════════════════
     V97 — 2026-12-06 (pickle-letsgo) · v105 영상 배경
       스크롤 연동 시네마틱 영상 4편 크로스페이드 배경
       · 4편(서재·프리즘·성운·비 오는 밤)은 exam2-bg-video.deed.page에서 받는다.
       · 페이지 스크롤 진행률 0~100%를 네 구간으로 나눠, 이웃 영상이 겹치는
         구간(각 25% 폭의 삼각 가중치)에서 opacity가 1↔0으로 부드럽게 교차한다.
       · 영상은 muted·loop·playsinline으로 자동 재생하고, 화면에 보이는 편만 재생한다.
       · 글자 보호: 영상 위 딥 다크 베일 + 상·하 스크림 + 카드 유리. (v97.css)
       · 네트워크가 없거나 영상이 뜨지 않으면 기존 3D 오로라 캔버스로 자연스럽게 후퇴한다.
       · 「가」 메뉴 배경 3모드: 영상(자동 전환, 기본) / 입자 캔버스 / 끄기. 저장 키 v6.bgMode.
       · 감속 모션(prefers-reduced-motion)이면 영상을 멈추고 첫 프레임만 보여 준다.
     · 이 블록은 v6.js의 IIFE 안(V95 뒤)에 그대로 삽입된다. v95 함수는 읽기만 한다.
     ══════════════════════════════════════════════════════════════════════ */

  const V97_SCENES = [
    { k: 'study', name: '서재 · 새벽', short: '서재', file: 'scene1.mp4', poster: 'scene1.webp' },
    { k: 'prism', name: '유리 프리즘', short: '프리즘', file: 'scene2.mp4', poster: 'scene2.webp' },
    { k: 'nebula', name: '성운 · 심연', short: '성운', file: 'scene3.mp4', poster: 'scene3.webp' },
    { k: 'rain', name: '비 오는 밤', short: '빗창', file: 'scene4.mp4', poster: 'scene4.webp' },
  ];
  const V97_MODES = [
    { k: 'video', label: '영상 (자동 전환)', desc: '스크롤하면 4편의 시네마틱 영상이 은은하게 바뀝니다', sw: 'linear-gradient(135deg,#0b2430,#164e63 45%,#b45309)' },
    { k: 'particles', label: '입자 캔버스', desc: '은은한 빛망울·입자만', sw: 'radial-gradient(circle at 30% 30%,#2DD4BF 0 22%,transparent 23%),radial-gradient(circle at 70% 65%,#E3B25B 0 18%,transparent 19%),#0B0C10' },
    { k: 'off', label: '끄기', desc: '정지 배경(테마 색만)', sw: 'linear-gradient(180deg,#3a3f52,#0B0C10)' },
  ];
  const V97_BASE = (function () {
    try { return (window.BG_VIDEO_BASE != null ? String(window.BG_VIDEO_BASE) : 'https://exam2-bg-video.deed.page/'); }
    catch (e) { return ''; }
  })();
  const V97_S = {
    cv: null, ctx: null, raf: 0, mode: 'video', started: false,
    dpr: 1, w: 0, h: 0, p: 0, pT: 0, last: 0, t0: 0, badge: null,
    stars: [], reduced: false, hero: null, pct: -1,
    vids: null, wrap: null, idx: -1, ready: {}, failed: 0, fallback: false, played: 0,
  };
  try { V97_S.reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { }

  /* ---------- 오로라(폴백·예전 모드) — v103 렌더 그대로 ---------- */
  const V97_BLOBS = [
    { c: [13, 148, 136], x: 0.18, y: 0.14, r: 0.64, a: 0.44, sx: 0.075, sy: 0.055, sp: 0.9, ph: 0.0 },
    { c: [45, 212, 191], x: 0.78, y: 0.26, r: 0.50, a: 0.30, sx: 0.060, sy: 0.070, sp: 1.3, ph: 1.7 },
    { c: [30, 64, 120], x: 0.52, y: 0.72, r: 0.66, a: 0.46, sx: 0.085, sy: 0.045, sp: 0.7, ph: 3.1 },
    { c: [52, 211, 153], x: 0.10, y: 0.86, r: 0.54, a: 0.26, sx: 0.050, sy: 0.040, sp: 0.5, ph: 4.4 },
    { c: [227, 178, 91], x: 0.90, y: 0.90, r: 0.40, a: 0.16, sx: 0.045, sy: 0.060, sp: 1.1, ph: 2.2 },
  ];
  const v97ModeOf = () => {
    const m = store.get('bgMode', 'video');
    const k = (m === 'aurora' || m === 'video' || !m) ? 'video' : m;
    return V97_MODES.some(x => x.k === k) ? k : 'video';
  };

  function v97MaxScroll() {
    const d = document.documentElement;
    const h = Math.max(d.scrollHeight, document.body ? document.body.scrollHeight : 0);
    return Math.max(1, h - (window.innerHeight || d.clientHeight || 1));
  }
  function v97P() {
    const y = window.scrollY != null ? window.scrollY : (window.pageYOffset || 0);
    return Math.max(0, Math.min(1, y / v97MaxScroll()));
  }

  /* ---------- 영상 레이어 ---------- */
  function v97Ensure(i) {
    const list = V97_S.vids; if (!list || !list[i]) return null;
    const v = list[i];
    if (!V97_BASE) return null;
    if (!v.getAttribute('data-src')) {
      v.setAttribute('data-src', '1');
      v.src = V97_BASE + V97_SCENES[i].file;
      try { v.load(); } catch (e) { }
    }
    return v;
  }
  function v97Play(i) {
    const v = v97Ensure(i); if (!v || V97_S.reduced) return;
    if (v.paused) { try { const p = v.play(); if (p && p.catch) p.catch(() => { }); } catch (e) { } }
  }
  function v97PauseAll(except) {
    (V97_S.vids || []).forEach((v, i) => { if (i !== except && !v.paused) { try { v.pause(); } catch (e) { } } });
  }
  function v97BuildVids() {
    if (V97_S.wrap) return;
    if (!V97_BASE) { v97Fallback('no-base'); return; }
    const wrap = document.createElement('div');
    wrap.id = 'v97-vids'; wrap.setAttribute('aria-hidden', 'true');
    const list = [];
    V97_SCENES.forEach((s, i) => {
      const v = document.createElement('video');
      v.className = 'v97-vid'; v.muted = true; v.loop = true; v.playsInline = true;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
      v.setAttribute('preload', i === 0 ? 'auto' : 'none');
      v.setAttribute('tabindex', '-1');
      v.poster = V97_BASE + s.poster;
      v.dataset.scene = s.k;
      v.addEventListener('canplay', () => { V97_S.ready[i] = true; });
      v.addEventListener('playing', () => { V97_S.played++; });
      v.addEventListener('error', () => {
        V97_S.failed++;
        if (i === 0 || V97_S.failed >= 2) v97Fallback('video-error');
      });
      wrap.appendChild(v);
      list.push(v);
    });
    document.body.insertBefore(wrap, document.body.firstChild);
    V97_S.wrap = wrap; V97_S.vids = list;
    v97Ensure(0);
    // 두 번째 영상은 첫 영상이 뜬 뒤에 미리 받는다(모바일 데이터 절약)
    const warm = () => v97Ensure(1);
    if (list[0].addEventListener) list[0].addEventListener('canplay', warm, { once: true });
    setTimeout(warm, 2600);
    setTimeout(() => {
      if (!V97_S.fallback && !V97_S.ready[0] && !V97_S.played) v97Fallback('timeout');
    }, 7000);
  }

  function v97Fallback(why) {
    if (V97_S.fallback) return;
    V97_S.fallback = true;
    document.documentElement.setAttribute('data-bgfb', '1');
    try { if (V97_S.wrap) V97_S.wrap.style.display = 'none'; } catch (e) { }
    v97PauseAll(-1);
    if (V97_S.mode === 'video') { v97AuroraStart(); v97Kick(); }
    V97_S.fbWhy = why;
  }

  /* ---------- 스크롤 → 영상 불투명도 ---------- */
  function v97VidFrame() {
    const list = V97_S.vids; if (!list) return;
    const p = V97_S.p;
    const n = V97_SCENES.length;
    let best = -1, bestW = -1;
    for (let i = 0; i < n; i++) {
      const c = (i + 0.5) / n;
      const w = Math.max(0, 1 - Math.abs(p - c) * n);      // 이웃과 합이 1인 삼각 가중치
      const v = list[i];
      if (v) {
        v.style.opacity = w > 0.002 ? w.toFixed(3) : '0';
        v.style.visibility = w > 0.002 ? 'visible' : 'hidden';
      }
      if (w > bestW) { bestW = w; best = i; }
    }
    if (V97_S.reduced) { v97PauseAll(-1); if (best >= 0) { const v = v97Ensure(best); if (v) { try { v.pause(); } catch (e) { } } } return; }
    if (best !== V97_S.idx) {
      V97_S.idx = best;
      v97Ensure(best); v97Ensure(Math.min(n - 1, best + 1)); v97Ensure(Math.max(0, best - 1));
      v97Play(best); v97PauseAll(best);
      v97BadgeScene(best);
    } else if (best >= 0 && list[best] && list[best].paused) {
      v97Play(best);
    }
  }

  /* ---------- 오로라 캔버스(폴백) ---------- */
  function v97MakeStars(w, h) {
    const n = Math.max(54, Math.min(190, Math.round(w * h / 10500)));
    const out = [];
    for (let i = 0; i < n; i++) {
      out.push({ x: Math.random(), y: Math.random(), r: 0.45 + Math.random() * 1.15, ph: Math.random() * Math.PI * 2, sp: 0.35 + Math.random() * 1.1, big: Math.random() < 0.08 });
    }
    return out;
  }
  function v97AuroraResize() {
    const cv = V97_S.cv; if (!cv) return;
    const w = window.innerWidth || 1280, h = window.innerHeight || 720;
    let dpr = Math.min(2, window.devicePixelRatio || 1);
    if (dpr < 1) dpr = 1;
    while (w * dpr * h * dpr > 5.2e6 && dpr > 1) dpr = Math.round(dpr * 0.9 * 100) / 100;
    V97_S.dpr = dpr; V97_S.w = w; V97_S.h = h;
    cv.width = Math.max(1, Math.round(w * dpr));
    cv.height = Math.max(1, Math.round(h * dpr));
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    if (V97_S.ctx) V97_S.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    V97_S.stars = v97MakeStars(w, h);
    V97_S.hero = h * 0.66;
  }
  function v97Glow(ctx, cx, cy, r, rgb, a) {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
    g.addColorStop(0.42, 'rgba(' + rgb + ',' + (a * 0.52).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  }
  function v97AuroraDraw(t) {
    const cv = V97_S.cv, ctx = V97_S.ctx;
    if (!cv || !ctx) return;
    const w = V97_S.w || window.innerWidth || 1280;
    const h = V97_S.h || window.innerHeight || 720;
    const now = t || 0;
    V97_S.p += (v97P() - V97_S.p) * (V97_S.reduced ? 1 : 0.16);
    const p = V97_S.p;
    ctx.setTransform(V97_S.dpr, 0, 0, V97_S.dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    const base = ctx.createLinearGradient(0, 0, 0, h);
    base.addColorStop(0, '#05080F'); base.addColorStop(0.42, '#070C15');
    base.addColorStop(0.78, '#08111C'); base.addColorStop(1, '#06090F');
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    const arr = V97_S.stars;
    for (let i = 0; i < arr.length; i++) {
      const s = arr[i];
      const tw = 0.5 + 0.5 * Math.sin(now * 0.0009 * s.sp + s.ph);
      const a = 0.10 + 0.34 * tw;
      let y = ((s.y - p * 0.18) % 1 + 1) % 1;
      ctx.beginPath(); ctx.arc(s.x * w, y * h, s.r * (s.big ? 1.55 : 1), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(214,236,244,' + (s.big ? a : a * 0.8).toFixed(3) + ')'; ctx.fill();
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < V97_BLOBS.length; i++) {
      const b = V97_BLOBS[i];
      const tt = now * 0.00006 * b.sp + b.ph;
      const x = (b.x + Math.sin(tt) * b.sx) * w;
      const y = (b.y + Math.cos(tt * 0.83) * b.sy - p * 0.20) * h;
      const r = b.r * Math.max(w, h) * (0.92 + 0.08 * Math.sin(tt * 1.4));
      v97Glow(ctx, x, y, r, b.c.join(','), b.a);
    }
    ctx.globalCompositeOperation = 'source-over';
    const top = ctx.createLinearGradient(0, 0, 0, Math.min(240, h * 0.34));
    top.addColorStop(0, 'rgba(5,6,10,0.86)'); top.addColorStop(1, 'rgba(5,6,10,0)');
    ctx.fillStyle = top; ctx.fillRect(0, 0, w, Math.min(240, h * 0.34));
    const bot = ctx.createLinearGradient(0, h * 0.78, 0, h);
    bot.addColorStop(0, 'rgba(5,6,10,0)'); bot.addColorStop(1, 'rgba(5,6,10,0.9)');
    ctx.fillStyle = bot; ctx.fillRect(0, h * 0.78, w, h * 0.22);
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.46, Math.min(w, h) * 0.34, w * 0.5, h * 0.46, Math.max(w, h) * 0.90);
    vig.addColorStop(0, 'rgba(4,5,9,0)'); vig.addColorStop(1, 'rgba(4,5,9,0.66)');
    ctx.fillStyle = vig; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(7,8,13,0.16)'; ctx.fillRect(0, 0, w, h);
  }
  function v97AuroraStart() {
    let cv = document.getElementById('scroll-bg-canvas');
    if (!cv) {
      cv = document.createElement('canvas');
      cv.id = 'scroll-bg-canvas'; cv.setAttribute('aria-hidden', 'true');
      document.body.insertBefore(cv, document.body.firstChild);
    }
    V97_S.cv = cv;
    V97_S.ctx = cv.getContext('2d', { alpha: false }) || cv.getContext('2d');
    V97_S.started = true;
    v97AuroraResize(); v97AuroraDraw(0);
  }
  function v97AuroraStop() {
    if (V97_S.raf) { cancelAnimationFrame(V97_S.raf); V97_S.raf = 0; }
    if (V97_S.cv && V97_S.cv.parentNode) V97_S.cv.parentNode.removeChild(V97_S.cv);
    V97_S.cv = null; V97_S.ctx = null; V97_S.started = false;
  }

  /* ---------- 진행 루프 ---------- */
  function v97Kick() {
    if (V97_S.raf) return;
    V97_S.raf = requestAnimationFrame((now) => v97Loop(now));
  }
  function v97Loop(now) {
    V97_S.raf = 0;
    if (document.hidden) return;
    const videoMode = V97_S.mode === 'video';
    if (videoMode && !V97_S.reduced && now - V97_S.last < 32) { V97_S.raf = requestAnimationFrame(v97Loop); return; }
    V97_S.last = now;
    const target = v97P();
    V97_S.p += (target - V97_S.p) * (V97_S.reduced ? 1 : 0.18);
    if (Math.abs(target - V97_S.p) < 0.0004) V97_S.p = target;
    if (videoMode) {
      if (V97_S.fallback) { try { v97AuroraDraw(now); } catch (e) { } }
      else { try { v97VidFrame(); } catch (e) { } }
    }
    const pct = Math.round(V97_S.p * 100);
    if (V97_S.badge && pct !== V97_S.pct) { V97_S.pct = pct; v97BadgeNum(pct); }
    if (videoMode && !V97_S.reduced) V97_S.raf = requestAnimationFrame(v97Loop);
  }

  /* ---------- 모드 ---------- */
  function v97Apply(mode, save) {
    const m = V97_MODES.some(x => x.k === mode) ? mode : 'video';
    V97_S.mode = m;
    document.documentElement.setAttribute('data-bg', m);
    if (save) store.set('bgMode', m);
    if (m === 'video') {
      try { v95MotionApply(false, false); } catch (e) { }
      if (!V97_S.fallback) { v97BuildVids(); v97VidFrame(); }
      if (V97_S.fallback) { v97AuroraStart(); }
      v97Kick();
    } else {
      v97PauseAll(-1);
      v97AuroraStop();
      try { v95MotionApply(m === 'particles', false); } catch (e) { }
    }
    v97BadgeSync(); v97SyncControls();
  }

  /* ---------- 배지 ---------- */
  function v97BadgeSync() {
    if (!V97_S.badge || !document.body.contains(V97_S.badge)) {
      let d = document.getElementById('v97-badge');
      if (!d) {
        d = document.createElement('div');
        d.id = 'v97-badge'; d.setAttribute('aria-live', 'off');
        d.innerHTML = '<span class="v97-bnum"><b id="v97-bidx">01</b><i>/04</i></span>' +
          '<span class="v97-bname" id="v97-bname">서재</span>' +
          '<a class="v97-blink" id="v97-blink" href="#/d1" title="D-1 실전 센터 열기">D-1</a>';
        document.body.appendChild(d);
      }
      V97_S.badge = d;
    }
    V97_S.badge.setAttribute('data-on', V97_S.mode === 'video' ? '1' : '0');
    v97BadgeNum(Math.round(V97_S.p * 100));
    v97BadgeScene(V97_S.idx >= 0 ? V97_S.idx : 0);
  }
  function v97BadgeNum(pct) {
    const b = V97_S.badge && V97_S.badge.querySelector('#v97-bidx');
    if (b) b.textContent = String(pct == null ? 1 : pct).padStart(2, '0');
  }
  function v97BadgeScene(i) {
    if (!V97_S.badge) return;
    const a = V97_S.badge.querySelector('#v97-bidx');
    const b = V97_S.badge.querySelector('#v97-bname');
    const s = V97_SCENES[i] || V97_SCENES[0];
    if (a) a.textContent = String((i || 0) + 1).padStart(2, '0');
    if (b) b.textContent = s.short;
  }

  /* ---------- 「가」 메뉴 ---------- */
  function v97MenuInject() {
    const menu = $('.v95vmenu');
    if (!menu) return;
    if (!menu.querySelector('[data-v97mode]')) {
      const mt = menu.querySelector('[data-v95-motion-toggle]');
      const hd = document.createElement('div');
      hd.className = 'v95-vm-h'; hd.textContent = '배경';
      const sep = document.createElement('div');
      sep.className = 'skinmenu-sep'; sep.setAttribute('aria-hidden', 'true');
      const grp = document.createElement('div');
      grp.className = 'v97-modes'; grp.setAttribute('role', 'group'); grp.setAttribute('aria-label', '배경 모드');
      grp.innerHTML = V97_MODES.map(m => `<button data-v97mode="${m.k}" aria-pressed="false" aria-label="배경 — ${esc(m.label)}">` +
        `<span class="sw v97-sw" style="background:${m.sw}"></span>` +
        `<span>${esc(m.label)}<small>${esc(m.desc)}</small></span></button>`).join('');
      menu.insertBefore(sep, mt || null);
      menu.insertBefore(hd, sep);
      menu.insertBefore(grp, sep);
    }
    v97SyncControls();
  }
  function v97SyncControls() {
    $$('[data-v97mode]').forEach(b => {
      const on = b.getAttribute('data-v97mode') === V97_S.mode;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      const s = b.querySelector('small');
      if (s) {
        const m = V97_MODES.find(x => x.k === b.getAttribute('data-v97mode'));
        s.textContent = (on ? '지금 · ' : '') + (m ? m.desc : '');
      }
    });
  }

  /* ---------- 라우트 뒤 처리 ---------- */
  function v97After(h) {
    try {
      v97MenuInject(); v97BadgeSync();
      if (V97_S.mode === 'video') {
        if (!V97_S.fallback) { v97BuildVids(); v97VidFrame(); }
        v97Kick();
      }
    } catch (e) { }
  }

  /* ---------- 이벤트 ---------- */
  let v97ScrollQ = false;
  window.addEventListener('scroll', () => {
    if (v97ScrollQ) return;
    v97ScrollQ = true;
    requestAnimationFrame(() => { v97ScrollQ = false; v97Kick(); });
  }, { passive: true });
  let v97RT = 0;
  window.addEventListener('resize', () => {
    clearTimeout(v97RT);
    v97RT = setTimeout(() => { if (V97_S.fallback) { v97AuroraResize(); } v97Kick(); }, 140);
  }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { v97PauseAll(-1); }
    else { V97_S.last = 0; if (V97_S.mode === 'video' && !V97_S.fallback) { v97VidFrame(); } v97Kick(); }
  });
  window.addEventListener('online', () => { if (V97_S.fallback) { V97_S.fallback = false; document.documentElement.removeAttribute('data-bgfb'); v97Apply('video', false); } });
  document.addEventListener('click', (e) => {
    const t = e.target; if (!t || !t.closest) return;
    const mb = t.closest('[data-v97mode]');
    if (mb) { e.preventDefault(); v97Apply(mb.getAttribute('data-v97mode'), true); return; }
  });

  /* ---------- 시작 ---------- */
  v97Apply(v97ModeOf(), false);
  v97MenuInject(); v97BadgeSync();
  requestAnimationFrame(() => { try { v97VidFrame(); v97MenuInject(); } catch (e) { } });
  /* V97_END */
