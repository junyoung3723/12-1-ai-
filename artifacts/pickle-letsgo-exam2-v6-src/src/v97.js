  /* ══════════════════════════════════════════════════════════════════════
     V97 — 2026-12-06 (pickle-letsgo) · v103 다시 씀
       고해상도 3D 다크 배경 (저화질 120프레임 사진 시퀀스 → 실시간 렌더)
       · v97(v100)의 책상 스탠드 사진 120프레임은 25MB 배포 한도에 맞추느라
         강하게 압축돼 흐렸고 다크 글래스 UI와도 어울리지 않았다.
         이제 사진 대신 기기에서 직접 그린다 — 해상도가 깨질 일이 없다.
       · <canvas id="scroll-bg-canvas"> 고정 배경. DPR(최대 2배, 면적 상한)에 맞춰
         픽셀을 잡고, 딥 다크(#07080d~#0c0f1a) 위에 인디고·바이올렛·시안 오로라,
         원근 그리드, 별밭을 스크롤 진행도(0~1)에 따라 움직인다.
       · 글래스 카드·본문 대비를 해치지 않도록 빛은 낮은 알파로만 얹고
         위에 얇은 베일·비네트를 덮는다.
       · 「가」 메뉴에서 배경 3모드: 다크 3D 오로라(기본) / 입자 캔버스 / 끄기.
         저장 키 v6.bgMode — 예전 값 'video'는 'aurora'로 옮긴다.
       · 감속 모션(prefers-reduced-motion)이면 한 장면만 그리고 스크롤에만 반응한다.
     · 이 블록은 v6.js의 IIFE 안(V95 뒤)에 그대로 삽입된다. v95 함수는 읽기만 한다.
     ══════════════════════════════════════════════════════════════════════ */

  const V97_MODES = [
    { k: 'aurora', label: '다크 3D 오로라', desc: '고해상도 실시간 — 스크롤에 따라 빛이 흐릅니다', sw: 'conic-gradient(from 200deg,#0E7490,#2DD4BF 48%,#E3B25B)' },
    { k: 'particles', label: '입자 캔버스', desc: '은은한 빛망울·입자만', sw: 'radial-gradient(circle at 30% 30%,#9471F6 0 22%,transparent 23%),radial-gradient(circle at 70% 65%,#22D3EE 0 18%,transparent 19%),#0B0C10' },
    { k: 'off', label: '끄기', desc: '정지 배경(테마 색만)', sw: 'linear-gradient(180deg,#3a3f52,#0B0C10)' },
  ];
  const V97_S = {
    cv: null, ctx: null, raf: 0, mode: 'aurora', started: false,
    dpr: 1, w: 0, h: 0, p: 0, pT: 0, last: 0, t0: 0, badge: null,
    stars: [], reduced: false, hero: null,
  };
  try { V97_S.reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { }

  /* 오로라 덩어리 — 색·자리·크기·흔들림. scroll 진행도 p에 따라 위로 흐른다. */
  const V97_BLOBS = [
    { c: [13, 148, 136], x: 0.18, y: 0.14, r: 0.64, a: 0.44, sx: 0.075, sy: 0.055, sp: 0.9, ph: 0.0 },
    { c: [45, 212, 191], x: 0.78, y: 0.26, r: 0.50, a: 0.30, sx: 0.060, sy: 0.070, sp: 1.3, ph: 1.7 },
    { c: [30, 64, 120], x: 0.52, y: 0.72, r: 0.66, a: 0.46, sx: 0.085, sy: 0.045, sp: 0.7, ph: 3.1 },
    { c: [52, 211, 153], x: 0.10, y: 0.86, r: 0.54, a: 0.26, sx: 0.050, sy: 0.040, sp: 0.5, ph: 4.4 },
    { c: [227, 178, 91], x: 0.90, y: 0.90, r: 0.40, a: 0.16, sx: 0.045, sy: 0.060, sp: 1.1, ph: 2.2 },
  ];

  const v97ModeOf = () => {
    const m = store.get('bgMode', 'aurora');
    const k = m === 'video' ? 'aurora' : m;          // v100까지의 'video' → 'aurora'
    return V97_MODES.some(x => x.k === k) ? k : 'aurora';
  };

  /* ---------------------------------- 스크롤 → 진행도 ---------------------------------- */
  function v97MaxScroll() {
    const d = document.documentElement;
    const h = Math.max(d.scrollHeight, document.body ? document.body.scrollHeight : 0);
    return Math.max(1, h - (window.innerHeight || d.clientHeight || 1));
  }
  function v97P() {
    const y = window.scrollY != null ? window.scrollY : (window.pageYOffset || 0);
    return Math.max(0, Math.min(1, y / v97MaxScroll()));
  }

  /* ---------------------------------- 캔버스 준비 ---------------------------------- */
  function v97MakeStars(w, h) {
    const n = Math.max(54, Math.min(190, Math.round(w * h / 10500)));
    const out = [];
    for (let i = 0; i < n; i++) {
      out.push({
        x: Math.random(), y: Math.random(),
        r: 0.45 + Math.random() * 1.15,
        ph: Math.random() * Math.PI * 2,
        sp: 0.35 + Math.random() * 1.1,
        big: Math.random() < 0.08,
      });
    }
    return out;
  }
  function v97Resize() {
    const cv = V97_S.cv; if (!cv) return;
    const w = window.innerWidth || 1280, h = window.innerHeight || 720;
    // DPR 정합 — CSS 픽셀당 2배까지(면적 상한 5.2M 픽셀)로 잡아 확대해도 뭉개지지 않게.
    let dpr = Math.min(2, window.devicePixelRatio || 1);
    if (dpr < 1) dpr = 1;
    while (w * dpr * h * dpr > 5.2e6 && dpr > 1) dpr = Math.round(dpr * 0.9 * 100) / 100;
    V97_S.dpr = dpr; V97_S.w = w; V97_S.h = h;
    cv.width = Math.max(1, Math.round(w * dpr));
    cv.height = Math.max(1, Math.round(h * dpr));
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    if (V97_S.ctx) V97_S.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    V97_S.stars = v97MakeStars(w, h);
    V97_S.hero = h * 0.66;                            // 지평선
  }

  /* ---------------------------------- 그리기 ---------------------------------- */
  function v97Glow(ctx, cx, cy, r, rgb, a) {
    // 원 바깥은 투명으로 떨어지는 방사형 — 큰 원일수록 부드러운 빛덩어리.
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
    g.addColorStop(0.42, 'rgba(' + rgb + ',' + (a * 0.52).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  }

  function v97Grid(ctx, w, h, p, t) {
    // 지평선 아래로 퍼지는 원근 그리드 — 스크롤하면 바닥이 다가오는 느낌(깊이감).
    const hy = V97_S.hero || h * 0.66;
    const span = Math.max(1, h - hy + 24);
    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(110,220,210,0.26)';
    const drift = (p * 300 + t * 0.0045) % 1;
    for (let i = 1; i <= 22; i++) {
      const k = (i + drift);
      const y = hy + Math.pow(k, 2.05) * (span / 520);
      if (y > h + 2) break;
      const fade = 1 - (y - hy) / span;
      ctx.globalAlpha = Math.max(0, fade) * 0.52;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    // 소실점으로 모이는 세로선
    const vx = w * 0.5;
    ctx.strokeStyle = 'rgba(45,190,180,0.22)';
    for (let i = -9; i <= 9; i++) {
      const xb = vx + i * (w / 7.2);
      ctx.globalAlpha = 0.30 * (1 - Math.min(0.6, Math.abs(i) / 12));
      ctx.beginPath(); ctx.moveTo(xb, h + 30); ctx.lineTo(vx + i * (w / 26), hy + 4); ctx.stroke();
    }
    ctx.restore();
  }

  function v97Stars(ctx, w, h, p, t) {
    const arr = V97_S.stars;
    for (let i = 0; i < arr.length; i++) {
      const s = arr[i];
      const tw = 0.5 + 0.5 * Math.sin(t * 0.0009 * s.sp + s.ph);
      const a = 0.10 + 0.34 * tw;
      let y = s.y - p * 0.18;                        // 스크롤하면 별이 천천히 떠오른다
      y = ((y % 1) + 1) % 1;
      ctx.beginPath();
      ctx.arc(s.x * w, y * h, s.r * (s.big ? 1.55 : 1), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(214,236,244,' + (s.big ? a : a * 0.8).toFixed(3) + ')';
      ctx.fill();
    }
  }

  function v97Draw(t) {
    const cv = V97_S.cv, ctx = V97_S.ctx;
    if (!cv || !ctx) return;
    const w = V97_S.w || window.innerWidth || 1280;
    const h = V97_S.h || window.innerHeight || 720;
    const now = t || 0;
    const pT = v97P();
    // 스크롤은 즉시, 빛은 살짝 늦게 — 손가락을 따라오는 잔상 같은 부드러움
    V97_S.p += (pT - V97_S.p) * (V97_S.reduced ? 1 : 0.16);
    const p = V97_S.p;

    ctx.setTransform(V97_S.dpr, 0, 0, V97_S.dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    // 1) 딥 다크 베이스 — 위는 더 어둡고 아래로 갈수록 남색이 짙어진다.
    const base = ctx.createLinearGradient(0, 0, 0, h);
    base.addColorStop(0, '#05080F');
    base.addColorStop(0.42, '#070C15');
    base.addColorStop(0.78, '#08111C');
    base.addColorStop(1, '#06090F');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    // 2) 별 — 빛덩어리 아래 깔아 깊이를 만든다
    v97Stars(ctx, w, h, p, now);

    // 3) 오로라 — 더하기 합성으로 겹치면 가운데가 밝아진다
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

    // 4) 원근 그리드 — 글래스 카드 뒤에서만 은은하게
    v97Grid(ctx, w, h, p, now);

    // 5) 위·아래 어둡게 — 헤더·탭바 글자가 배경에 묻히지 않게
    const top = ctx.createLinearGradient(0, 0, 0, Math.min(240, h * 0.34));
    top.addColorStop(0, 'rgba(5,6,10,0.86)');
    top.addColorStop(1, 'rgba(5,6,10,0)');
    ctx.fillStyle = top; ctx.fillRect(0, 0, w, Math.min(240, h * 0.34));
    const bot = ctx.createLinearGradient(0, h * 0.78, 0, h);
    bot.addColorStop(0, 'rgba(5,6,10,0)');
    bot.addColorStop(1, 'rgba(5,6,10,0.9)');
    ctx.fillStyle = bot; ctx.fillRect(0, h * 0.78, w, h * 0.22);

    // 6) 비네트 — 가장자리를 눌러 화면 가운데로 시선을 모은다
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.46, Math.min(w, h) * 0.34, w * 0.5, h * 0.46, Math.max(w, h) * 0.90);
    vig.addColorStop(0, 'rgba(4,5,9,0)');
    vig.addColorStop(1, 'rgba(4,5,9,0.66)');
    ctx.fillStyle = vig; ctx.fillRect(0, 0, w, h);

    // 7) 본문 보호 베일 — 빛을 낮추고 글자 대비를 지킨다
    ctx.fillStyle = 'rgba(7,8,13,0.16)';
    ctx.fillRect(0, 0, w, h);

    const pct = Math.round(p * 100);
    if (V97_S.badge && pct !== V97_S.pct) { V97_S.pct = pct; v97BadgeNum(pct); }
  }

  function v97Kick() {
    if (!V97_S.cv || V97_S.raf) return;
    V97_S.raf = requestAnimationFrame((now) => v97Loop(now));
  }
  function v97Loop(now) {
    V97_S.raf = 0;
    if (!V97_S.cv) return;
    if (document.hidden) return;
    // 30fps 상한 — 방사형 그라데이션을 60번 그릴 필요는 없다(발열·배터리).
    if (!V97_S.reduced && now - V97_S.last < 32) { V97_S.raf = requestAnimationFrame(v97Loop); return; }
    V97_S.last = now;
    try { v97Draw(now); } catch (e) { }
    if (!V97_S.reduced && V97_S.mode === 'aurora') V97_S.raf = requestAnimationFrame(v97Loop);
  }

  /* ---------------------------------- 시작·정지 ---------------------------------- */
  function v97Start() {
    if (V97_S.started) return;
    let cv = document.getElementById('scroll-bg-canvas');
    if (!cv) {
      cv = document.createElement('canvas');
      cv.id = 'scroll-bg-canvas';
      cv.setAttribute('aria-hidden', 'true');
      document.body.insertBefore(cv, document.body.firstChild);
    }
    V97_S.cv = cv;
    V97_S.ctx = cv.getContext('2d', { alpha: false });
    if (!V97_S.ctx) V97_S.ctx = cv.getContext('2d');
    V97_S.started = true;
    V97_S.p = v97P();
    v97Resize();
    v97Kick();
  }
  function v97Stop() {
    if (V97_S.raf) { cancelAnimationFrame(V97_S.raf); V97_S.raf = 0; }
    if (V97_S.cv && V97_S.cv.parentNode) V97_S.cv.parentNode.removeChild(V97_S.cv);
    V97_S.cv = null; V97_S.ctx = null; V97_S.started = false;
  }

  /* ---------------------------------- 모드 ---------------------------------- */
  function v97Apply(mode, save) {
    const m = V97_MODES.some(x => x.k === mode) ? mode : 'aurora';
    V97_S.mode = m;
    document.documentElement.setAttribute('data-bg', m);
    if (save) store.set('bgMode', m);
    if (m === 'aurora') {
      try { v95MotionApply(false, false); } catch (e) { }     // 입자 캔버스는 쉰다
      v97Start();
      v97Kick();
    } else {
      v97Stop();
      try { v95MotionApply(m === 'particles', false); } catch (e) { }
    }
    v97BadgeSync();
    v97SyncControls();
  }

  /* ---------------------------------- 배지 (깊이 %) ---------------------------------- */
  function v97BadgeSync() {
    if (!V97_S.badge || !document.body.contains(V97_S.badge)) {
      let d = document.getElementById('v97-badge');
      if (!d) {
        d = document.createElement('div');
        d.id = 'v97-badge';
        d.setAttribute('aria-live', 'off');
        d.innerHTML = '<span class="v97-bnum"><b id="v97-bidx">000</b><i>%</i></span>' +
          '<a class="v97-blink" id="v97-blink" href="#/d1" title="D-1 실전 센터 열기">D-1</a>';
        document.body.appendChild(d);
      }
      V97_S.badge = d;
    }
    V97_S.badge.setAttribute('data-on', V97_S.mode === 'aurora' ? '1' : '0');
    v97BadgeNum(Math.round(V97_S.p * 100));
  }
  function v97BadgeNum(pct) {
    const b = V97_S.badge && V97_S.badge.querySelector('#v97-bidx');
    if (b) b.textContent = String(pct == null ? 0 : pct).padStart(2, '0');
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
      if (V97_S.mode === 'aurora') {
        if (!V97_S.cv) v97Start(); else { v97Resize(); v97Kick(); }
      }
    } catch (e) { }
  }

  /* ---------------------------------- 이벤트 ---------------------------------- */
  let v97ScrollQ = false;
  window.addEventListener('scroll', () => {
    if (v97ScrollQ) return;
    v97ScrollQ = true;
    requestAnimationFrame(() => { v97ScrollQ = false; if (V97_S.mode === 'aurora') v97Kick(); });
  }, { passive: true });
  let v97RT = 0;
  window.addEventListener('resize', () => {
    clearTimeout(v97RT);
    v97RT = setTimeout(() => { if (!V97_S.cv) return; v97Resize(); v97Kick(); }, 140);
  }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && V97_S.cv) { V97_S.last = 0; v97Kick(); }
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
  requestAnimationFrame(() => { try { v97Draw(0); v97MenuInject(); } catch (e) { } });
  /* V97_END */
