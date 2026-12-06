  /* ══════════════════════════════════════════════════════════════════════
     V97 — 2026-12-06 (pickle-hanbyeol)
       스크롤 연동 120프레임 배경 (공부용 12컷 영상 · 12초/10fps)
       · v96(둥근 글씨체·그림 3사이트) 위에 얹는 레이어. v95·v96 코드는 읽기만 한다.
       · <canvas id="scroll-bg-canvas"> 고정 배경. window.scrollY/maxScroll(0~1)에 따라
         frame_001 ~ frame_120 을 이어 그린다(프레임 사이는 반투명 보간).
       · 프리로더 — 앞 12장 → 10장 간격 → 나머지 순서로 6장씩 백그라운드 캐싱.
       · 어두운 반투명 베일(rgba(11,12,16,.72))을 위에 덮어 글이 읽히게 한다.
       · 「가」 메뉴에서 배경 모드 3종: 스크롤 영상(기본) / 입자 캔버스 / 끄기(localStorage v6.bgMode).
       · 우하단 배지 🎬 001 / 120 + 12초 영상 바로 열기 버튼.
     · 이 블록은 v6.js의 IIFE 안(V95 뒤)에 그대로 삽입된다. v95 함수는 읽기만 한다.
     ══════════════════════════════════════════════════════════════════════ */

  const V97_N = 120;
  const V97_XF = 0.25;                     // 12컷 크로스디졸브(초) — 영상과 같은 값
  const V97_FALLBACK_BASE = 'https://junyoung3723.github.io/jarvis-field-notes/exam2/bg_frames/';
  const V97_FALLBACK_VIDEO = 'https://junyoung3723.github.io/jarvis-field-notes/exam2/study-scroll-video-12cuts.mp4';
  const V97_S = {
    cv: null, ctx: null, raf: 0, mode: 'video', frames: [], loaded: 0, err: 0,
    idx: 0, dpr: 1, w: 0, h: 0, badge: null, started: false, fallback: false,
  };
  const V97_MODES = [
    { k: 'video', label: '스크롤 영상 (120프레임)', desc: '스크롤에 따라 12컷이 흐릅니다', sw: 'conic-gradient(from 200deg,#9471F6,#22D3EE 55%,#E3B25B)' },
    { k: 'particles', label: '입자 캔버스', desc: '은은한 빛망울·입자만', sw: 'radial-gradient(circle at 30% 30%,#9471F6 0 22%,transparent 23%),radial-gradient(circle at 70% 65%,#22D3EE 0 18%,transparent 19%),#0B0C10' },
    { k: 'off', label: '끄기', desc: '정지 배경(테마 색만)', sw: 'linear-gradient(180deg,#3a3f52,#0B0C10)' },
  ];
  const v97Base = () => {
    const b = (typeof window.BG_FRAME_BASE === 'string') ? window.BG_FRAME_BASE : V97_FALLBACK_BASE;
    if (!b) return '';
    return b.endsWith('/') ? b : b + '/';
  };
  const v97VideoUrl = () => (typeof window.BG_VIDEO_URL === 'string' && window.BG_VIDEO_URL) ? window.BG_VIDEO_URL : V97_FALLBACK_VIDEO;
  const v97FrameUrl = (i) => v97Base() + 'frame_' + String(i).padStart(3, '0') + '.jpg';
  const v97ModeOf = () => {
    const m = store.get('bgMode', 'video');
    return V97_MODES.some(x => x.k === m) ? m : 'video';
  };
  const v97Pad = (n) => String(n).padStart(3, '0');

  /* ---------------------------------- 스크롤 → 프레임 ---------------------------------- */
  function v97MaxScroll() {
    const d = document.documentElement;
    const h = Math.max(d.scrollHeight, document.body ? document.body.scrollHeight : 0);
    return Math.max(1, h - (window.innerHeight || d.clientHeight || 1));
  }
  function v97P() {
    const y = window.scrollY != null ? window.scrollY : (window.pageYOffset || 0);
    return Math.max(0, Math.min(1, y / v97MaxScroll()));
  }
  // p=0 → 001, p=0.5 → 060, p=1 → 120 (ceil 매핑이라 120칸이 정확히 나뉜다)
  const v97IndexAt = (p) => Math.max(1, Math.min(V97_N, Math.ceil((p || 0) * V97_N)));

  /* ---------------------------------- 캔버스 ---------------------------------- */
  function v97Resize() {
    const cv = V97_S.cv; if (!cv) return;
    const w = window.innerWidth || 1280, h = window.innerHeight || 720;
    V97_S.dpr = Math.min(1.6, window.devicePixelRatio || 1);
    V97_S.w = w; V97_S.h = h;
    cv.width = Math.round(w * V97_S.dpr);
    cv.height = Math.round(h * V97_S.dpr);
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
  }
  function v97Pick(i) {
    const k = i - 1;
    if (V97_S.frames[k]) return V97_S.frames[k];
    for (let d = 1; d < V97_N; d++) {
      if (k - d >= 0 && V97_S.frames[k - d]) return V97_S.frames[k - d];
      if (k + d < V97_N && V97_S.frames[k + d]) return V97_S.frames[k + d];
    }
    return null;
  }
  function v97Cover(ctx, img, alpha, w, h) {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    const s = Math.max(w / iw, h / ih);
    const dw = iw * s, dh = ih * s;
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    ctx.globalAlpha = 1;
  }
  function v97Draw() {
    const cv = V97_S.cv, ctx = V97_S.ctx;
    if (!cv || !ctx) return;
    if (document.hidden) return;
    const w = V97_S.w || window.innerWidth, h = V97_S.h || window.innerHeight;
    const p = v97P();
    const f = p * V97_N;                                     // 0 ~ 120
    const i0 = Math.max(0, Math.min(V97_N - 1, Math.floor(f)));
    const frac = Math.max(0, Math.min(1, f - i0));
    ctx.setTransform(V97_S.dpr, 0, 0, V97_S.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0B0C10';
    ctx.fillRect(0, 0, w, h);
    const a = v97Pick(i0 + 1);
    if (a) v97Cover(ctx, a, 1, w, h);
    if (frac > 0.02) {
      const b = V97_S.frames[Math.min(V97_N - 1, i0 + 1)];
      if (b && b !== a) v97Cover(ctx, b, frac, w, h);
    }
    // 글 읽히게 — 어두운 반투명 베일
    ctx.fillStyle = 'rgba(11,12,16,0.72)';
    ctx.fillRect(0, 0, w, h);
    const idx = v97IndexAt(p);
    if (idx !== V97_S.idx) { V97_S.idx = idx; v97BadgeNum(); }
  }
  function v97Kick() {
    if (!V97_S.cv) return;
    if (V97_S.raf) return;
    V97_S.raf = requestAnimationFrame(() => { V97_S.raf = 0; try { v97Draw(); } catch (e) { } });
  }

  /* ---------------------------------- 프리로드 ---------------------------------- */
  const V97Q = { q: [], busy: 0, max: 6 };
  function v97LoadOrder() {
    const seen = new Set(), out = [];
    const push = (i) => { if (i >= 1 && i <= V97_N && !seen.has(i)) { seen.add(i); out.push(i); } };
    for (let i = 1; i <= 12; i++) push(i);                       // 첫 화면 — 1컷
    for (let i = 1; i <= V97_N; i += 10) push(i);                // 10장 간격
    for (let i = 1; i <= V97_N; i++) push(i);                    // 나머지
    return out;
  }
  function v97Load(i) {
    return new Promise((res) => {
      const im = new Image();
      im.decoding = 'async';
      im.onload = () => { V97_S.frames[i - 1] = im; V97_S.loaded++; res(true); };
      im.onerror = () => { V97_S.err++; res(false); };
      im.src = v97FrameUrl(i);
    });
  }
  function v97Pump() {
    while (V97Q.busy < V97Q.max && V97Q.q.length) {
      const i = V97Q.q.shift();
      if (V97_S.frames[i - 1]) continue;
      V97Q.busy++;
      v97Load(i).then((ok) => {
        V97Q.busy--;
        if (ok) v97Kick();
        // 네트워크가 막힌 화면(피클 앱 내부 등) — 3장 실패 & 0장 성공이면 입자 배경으로 물러난다
        if (!V97_S.fallback && V97_S.err >= 3 && V97_S.loaded === 0) {
          V97_S.fallback = true;
          if (V97_S.mode === 'video') {
            v97Apply('particles', false);
            document.documentElement.setAttribute('data-bg-fallback', 'particles');
          }
        }
        v97Pump();
      });
    }
  }
  function v97Start() {
    if (V97_S.started) return;
    const cv = document.createElement('canvas');
    cv.id = 'scroll-bg-canvas';
    cv.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(cv, document.body.firstChild);
    V97_S.cv = cv;
    V97_S.ctx = cv.getContext('2d');
    v97Resize();
    V97_S.started = true;
    v97Kick();
    V97Q.q = v97LoadOrder();
    v97Pump();
  }
  function v97Stop() {
    if (V97_S.raf) { cancelAnimationFrame(V97_S.raf); V97_S.raf = 0; }
    if (V97_S.cv) { V97_S.cv.remove(); V97_S.cv = null; V97_S.ctx = null; }
    V97_S.started = false;
    V97Q.q = [];
  }

  /* ---------------------------------- 모드 ---------------------------------- */
  function v97Apply(mode, save) {
    const m = V97_MODES.some(x => x.k === mode) ? mode : 'video';
    V97_S.mode = m;
    document.documentElement.setAttribute('data-bg', m);
    if (save) store.set('bgMode', m);
    if (m === 'video') {
      try { v95MotionApply(false, false); } catch (e) { }     // 입자 캔버스는 쉰다
      v97Start();
    } else {
      v97Stop();
      try { v95MotionApply(m === 'particles', false); } catch (e) { }
    }
    v97BadgeSync();
    v97SyncControls();
  }

  /* ---------------------------------- 배지 ---------------------------------- */
  function v97BadgeSync() {
    if (!V97_S.badge) {
      const d = document.createElement('div');
      d.id = 'v97-badge';
      d.setAttribute('aria-live', 'off');
      d.innerHTML = '<span class="v97-bnum" aria-hidden="true">🎬 <b id="v97-bidx">001</b><i>/ 120</i></span>' +
        '<a class="v97-blink" id="v97-blink" target="_blank" rel="noopener">12초 영상</a>';
      document.body.appendChild(d);
      V97_S.badge = d;
    }
    const a = V97_S.badge.querySelector('#v97-blink');
    if (a) a.setAttribute('href', v97VideoUrl());
    V97_S.badge.setAttribute('data-on', V97_S.mode === 'video' ? '1' : '0');
    v97BadgeNum();
  }
  function v97BadgeNum() {
    const b = V97_S.badge && V97_S.badge.querySelector('#v97-bidx');
    if (b) b.textContent = v97Pad(v97IndexAt(v97P()));
  }

  /* ---------------------------------- 「가」 메뉴 3모드 ---------------------------------- */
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

  /* ---------------------------------- 라우트 뒤 처리 ---------------------------------- */
  function v97After(h) {
    try {
      v97MenuInject();
      v97BadgeSync();
      if (V97_S.cv) { v97Resize(); v97Kick(); }
      else if (V97_S.mode === 'video') v97Start();
    } catch (e) { }
  }

  /* ---------------------------------- 이벤트 ---------------------------------- */
  let v97ScrollQ = false;
  window.addEventListener('scroll', () => {
    if (v97ScrollQ) return;
    v97ScrollQ = true;
    requestAnimationFrame(() => { v97ScrollQ = false; v97Kick(); });
  }, { passive: true });
  let v97RT = 0;
  window.addEventListener('resize', () => {
    clearTimeout(v97RT);
    v97RT = setTimeout(() => { v97Resize(); v97Kick(); }, 120);
  }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && V97_S.cv) v97Kick();
  });
  document.addEventListener('click', (e) => {
    const t = e.target; if (!t || !t.closest) return;
    const mb = t.closest('[data-v97mode]');
    if (mb) { e.preventDefault(); v97Apply(mb.getAttribute('data-v97mode'), true); return; }
  });

  /* ---------------------------------- 시작 ---------------------------------- */
  v97Apply(v97ModeOf(), false);
  v97MenuInject();
  v97BadgeSync();
  requestAnimationFrame(() => { try { v97Draw(); v97MenuInject(); } catch (e) { } });
  /* V97_END */
