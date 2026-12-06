  /* ══════════════════════════════════════════════════════════════════════
     V95 — 2026-12-06 (pickle-hanbyeol)
       ① 첫 화면 시험범위 보드 + 표 3종
       ② 총 요약 그래프 3종(인터랙티브 SVG)
       ③ 움직이는 배경(#v95-bg · 캔버스 · 상단에서 켜고 끔)
       ④ 스크롤 3D(6과목 큐브 · window.scrollY 연동)
       ⑤ 글씨체 5종(html[data-font] · localStorage · 기본 '둥근')
       ⑥ 상단 바 비고정(기본 = 문서와 함께 올라감)
     · 이 블록은 v6.js의 IIFE 안(WALLPAPER 뒤)에 그대로 삽입된다.
     · 기존 상태(state·store·EXAM_*·ALL_LEC)는 읽기만 하고, 새 상태는 'v95.' 키로만 저장한다.
     ══════════════════════════════════════════════════════════════════════ */

  /* ---------------------------------- ⑤ 글씨체 · 글씨 크기 ---------------------------------- */
  /* v98(2026-12-06) — 글씨체 15종(기본 5 + 추가 10) · 앱 전체 글씨 크기 5단계.
     · 기본 5종은 앱 안(둥근체)이나 기기 글꼴이라 내려받지 않는다.
     · 추가 10종은 **고를 때만** 그 글꼴의 CSS를 붙인다(Google Fonts css2 — 한글은 유니코드 구간별
       woff2라 실제로 쓰는 글자만 내려온다 · 프리텐다드는 jsDelivr 동적 서브셋).
       메뉴를 열 때는 '가나다Aa'만 담은 아주 작은 조각을 한 번에 받아 이름을 제 글꼴로 미리 보여 준다.
     · 글씨 크기는 html[data-fsize] → --fscale → --t1..--t4 + 각 레이어의 px 글자(v98.css·fsize.gen.css). */
  const V95_FONTS = [
    { k: 'round', short: '둥근', g: '기본', label: '둥근 · 나눔스퀘어라운드', desc: '모서리가 둥근 기본 글씨체 — 앱 전체에 적용' },
    { k: 'sans', short: '고딕', g: '기본', label: '고딕 · 산세리프', desc: '각진 고딕 — 본문·표가 또렷하게' },
    { k: 'batang', short: '바탕', g: '기본', label: '고운바탕 · 세리프', desc: '부드러운 바탕체 — 긴 해설 읽기' },
    { k: 'myeongjo', short: '명조', g: '기본', label: '명조 · 에디토리얼', desc: '책·신문 같은 명조 제목' },
    { k: 'mono', short: '모노', g: '기본', label: '고정폭 · 모노', desc: '숫자·시간표 줄 맞춤' },
    { k: 'pretendard', short: '프리텐다드', g: '추가 10종', fam: 'Pretendard Variable', css: 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css', label: '프리텐다드 · Pretendard', desc: '요즘 웹의 기본에 가까운 또렷한 산세리프' },
    { k: 'dohyeon', short: '도현', g: '추가 10종', fam: 'Do Hyeon', gf: 'Do Hyeon', label: '도현 · 제목용 굵은 고딕', desc: '굵고 각진 제목 — 시험 범위 제목에' },
    { k: 'blackhansans', short: '블랙한산스', g: '추가 10종', fam: 'Black Han Sans', gf: 'Black Han Sans', label: '블랙한산스 · 아주 굵은 제목', desc: '포스터 같은 굵은 제목 — 큰 글씨에' },
    { k: 'jua', short: '주아', g: '추가 10종', fam: 'Jua', gf: 'Jua', label: '주아 · 둥글둥글 손맛', desc: '동글동글한 제목 — 딱딱한 표를 부드럽게' },
    { k: 'gaegu', short: '개구', g: '추가 10종', fam: 'Gaegu', gf: 'Gaegu:wght@300;400;700', label: '개구 · 가벼운 손글씨', desc: '연필로 쓴 듯 가벼운 손글씨' },
    { k: 'nanumpen', short: '나눔펜', g: '추가 10종', fam: 'Nanum Pen Script', gf: 'Nanum Pen Script', label: '나눔펜 · 손글씨 펜', desc: '펜으로 또박또박 쓴 손글씨' },
    { k: 'nanumbrush', short: '나눔붓', g: '추가 10종', fam: 'Nanum Brush Script', gf: 'Nanum Brush Script', label: '나눔붓 · 붓글씨', desc: '붓으로 쓴 듯 힘 있는 손글씨' },
    { k: 'songmyung', short: '송명', g: '추가 10종', fam: 'Song Myung', gf: 'Song Myung', label: '송명 · 단정한 명조', desc: '단정한 명조 — 긴 지문·해설 읽기' },
    { k: 'yeonsung', short: '연성', g: '추가 10종', fam: 'Yeon Sung', gf: 'Yeon Sung', label: '연성 · 부드러운 세리프', desc: '붓끝이 부드러운 세리프 — 감상용' },
    { k: 'sunflower', short: '해바라기', g: '추가 10종', fam: 'Sunflower', gf: 'Sunflower:wght@300;500;700', label: '해바라기 · 동글동글 산세리프', desc: '동글동글 읽기 편한 산세리프' },
  ];
  const v95FontOf = () => {
    const k = store.get('font', 'round');
    return V95_FONTS.some(f => f.k === k) ? k : 'round';
  };
  const v95FontShort = () => (V95_FONTS.find(f => f.k === v95FontOf()) || V95_FONTS[0]).short;

  /* 추가 10종 글꼴 내려받기 — 처음 고를 때 한 번만 <link>를 붙인다. */
  function v97FontUrl(f) {
    if (!f) return '';
    if (f.css) return f.css;
    if (f.gf) return 'https://fonts.googleapis.com/css2?family=' + f.gf.replace(/ /g, '+') + '&display=swap';
    return '';
  }
  function v97FontLoad(k) {
    const f = V95_FONTS.find(x => x.k === k);
    const url = v97FontUrl(f);
    if (!url) return;
    if (!document.getElementById('v97f-' + f.k)) {
      const l = document.createElement('link');
      l.id = 'v97f-' + f.k; l.rel = 'stylesheet'; l.href = url;
      document.head.appendChild(l);
    }
    try { if (document.fonts && document.fonts.load) document.fonts.load('16px "' + f.fam + '"', '가나다'); } catch (e) { }
  }
  let v97PrevDone = false;
  function v97FontPreview() {
    /* 메뉴를 처음 열 때 — '가나다Aa'만 담은 조각(수 KB)으로 10종 이름을 제 글꼴로 보여 준다. */
    if (v97PrevDone) return; v97PrevDone = true;
    const fams = V95_FONTS.filter(f => f.gf).map(f => 'family=' + f.gf.replace(/ /g, '+'));
    if (!fams.length) return;
    try {
      const l = document.createElement('link');
      l.id = 'v97f-preview'; l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?' + fams.join('&') + '&text=' + encodeURIComponent('가나다Aa') + '&display=swap';
      document.head.appendChild(l);
    } catch (e) { }
    v97FontLoad('pretendard');
  }
  function v97FontPreviewStyle(k) {
    const f = V95_FONTS.find(x => x.k === k);
    if (!f || !f.fam) return '';
    return ' style="font-family:\'' + f.fam + '\',var(--round)"';
  }
  function v95FontApply(k, save) {
    const f = V95_FONTS.find(x => x.k === k) || V95_FONTS[0];
    document.documentElement.setAttribute('data-font', f.k);
    if (save) { store.set('font', f.k); }
    v97FontLoad(f.k);
    const cur = $('.v95view .v95-cur'); if (cur) cur.textContent = f.short;
    $$('[data-v95-font]').forEach(b => {
      const on = b.getAttribute('data-v95-font') === f.k;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* 글씨 크기 5단계 — html[data-fsize] + localStorage('fsize') */
  const V95_SIZES = [
    { k: 's', pct: 88, short: '작게' },
    { k: 'm', pct: 100, short: '보통' },
    { k: 'l', pct: 110, short: '크게' },
    { k: 'xl', pct: 120, short: '아주 크게' },
    { k: 'xxl', pct: 132, short: '최대' },
  ];
  const v95SizeOf = () => {
    const k = store.get('fsize', 'm');
    return V95_SIZES.some(s => s.k === k) ? k : 'm';
  };
  const v95SizePct = () => (V95_SIZES.find(s => s.k === v95SizeOf()) || V95_SIZES[1]).pct;
  function v95SizeApply(k, save) {
    const s = V95_SIZES.find(x => x.k === k) || V95_SIZES[1];
    document.documentElement.setAttribute('data-fsize', s.k);
    if (save) { store.set('fsize', s.k); }
    const note = $('.v97-fs-note'); if (note) note.textContent = '앱 전체 글씨가 함께 커지고 작아집니다 · 지금 ' + s.pct + '%';
    $$('[data-v95-size]').forEach(b => {
      const on = b.getAttribute('data-v95-size') === s.k;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* ---------------------------------- ⑥ 상단 바 ---------------------------------- */
  const v95HdrOn = () => store.get('hdr', 'flow') === 'sticky';
  function v95HdrApply(mode, save) {
    const m = mode === 'sticky' ? 'sticky' : 'flow';
    document.documentElement.setAttribute('data-hdr', m);
    if (save) store.set('hdr', m);
    v95SyncControls();
  }

  /* ---------------------------------- ③ 움직이는 배경 ---------------------------------- */
  const V95B = { bg: null, ctx: null, raf: 0, last: 0, drawn: 0, t: 0, dpr: 1, dots: [], col: null, key: '' };
  let v95Reduced = false;
  try { v95Reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { }
  const v95MotionOn = () => { const v = store.get('motion', null); return v === null ? !v95Reduced : v === true; };
  function v95Rgb(h) {
    const s = String(h || '').trim();
    let m = s.match(/^#([0-9a-f]{3})$/i);
    if (m) return [parseInt(m[1][0] + m[1][0], 16), parseInt(m[1][1] + m[1][1], 16), parseInt(m[1][2] + m[1][2], 16)];
    m = s.match(/^#([0-9a-f]{6})/i);
    if (m) return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)];
    m = s.match(/rgba?\(([^)]+)\)/);
    if (m) { const p = m[1].split(',').map(x => parseFloat(x)); return [p[0] | 0, p[1] | 0, p[2] | 0]; }
    return [148, 113, 246];
  }
  function v95Palette() {
    const cs = getComputedStyle(document.documentElement);
    return {
      a: v95Rgb(cs.getPropertyValue('--acc')),
      b: v95Rgb(cs.getPropertyValue('--ok')),
      dark: document.documentElement.getAttribute('data-theme') !== 'light',
    };
  }
  function v95BgResize() {
    const cv = V95B.bg; if (!cv) return;
    V95B.dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const w = window.innerWidth, h = window.innerHeight;
    cv.width = Math.round(w * V95B.dpr); cv.height = Math.round(h * V95B.dpr);
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
  }
  function v95BgDraw(now) {
    const cv = V95B.bg, ctx = V95B.ctx;
    if (!cv || !ctx) { V95B.raf = 0; return; }
    const dt = Math.min(64, now - (V95B.last || now)); V95B.last = now;
    V95B.t += dt / 1000;
    if (now - V95B.drawn < 32) { V95B.raf = requestAnimationFrame(v95BgDraw); return; }   // 30fps 상한
    V95B.drawn = now;
    const dpr = V95B.dpr, w = window.innerWidth, h = window.innerHeight, t = V95B.t;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const P = V95B.col || (V95B.col = v95Palette());
    const al = P.dark ? .13 : .075;
    // 유기적 빛망울 3개 — 테마 색(--acc·--ok)으로만 그린다
    const blobs = [
      { x: .16, y: .20, r: .46, c: P.a, s: .085, ph: 0 },
      { x: .84, y: .12, r: .40, c: P.b, s: .060, ph: 2.1 },
      { x: .60, y: .94, r: .50, c: P.a, s: .048, ph: 4.2 },
    ];
    blobs.forEach((B, i) => {
      const cx = w * (B.x + Math.sin(t * .00021 * (i + 1) + B.ph) * B.s);
      const cy = h * (B.y + Math.cos(t * .00017 * (i + 1) + B.ph) * B.s * 1.2);
      const r = Math.min(w, h) * B.r * (1 + Math.sin(t * .00028 + i) * .07);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, 'rgba(' + B.c[0] + ',' + B.c[1] + ',' + B.c[2] + ',' + al + ')');
      g.addColorStop(.55, 'rgba(' + B.c[0] + ',' + B.c[1] + ',' + B.c[2] + ',' + (al * .34).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(' + B.c[0] + ',' + B.c[1] + ',' + B.c[2] + ',0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.2832); ctx.fill();
    });
    // 아주 작은 입자 — 위로 천천히 흐르며 감싸 돈다
    const ink = P.dark ? '255,255,255' : '22,32,58';
    V95B.dots.forEach(d => {
      const y = ((d.y - t * .0045 * d.s) % 1 + 1) % 1;
      const x = d.x + Math.sin(t * .00035 * d.s + d.ph) * .012;
      const a = (P.dark ? .16 : .10) * (.55 + .45 * Math.sin(t * .0011 * d.s + d.ph));
      ctx.fillStyle = 'rgba(' + ink + ',' + Math.max(0, a).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(x * w, y * h, d.r, 0, 6.2832); ctx.fill();
    });
    V95B.raf = requestAnimationFrame(v95BgDraw);
  }
  function v95BgStart() {
    if (V95B.bg) return;
    if (v95Reduced) return;             // 움직임 줄이기 설정이면 캔버스를 만들지 않는다(CSS도 숨김)
    const cv = document.createElement('canvas');
    cv.id = 'v95-bg'; cv.setAttribute('aria-hidden', 'true');
    const wp = document.getElementById('wp');
    document.body.insertBefore(cv, wp ? wp.nextSibling : document.body.firstChild);
    V95B.bg = cv; V95B.ctx = cv.getContext('2d');
    V95B.col = v95Palette();
    V95B.dots = Array.from({ length: 26 }, () => ({ x: Math.random(), y: Math.random(), r: .5 + Math.random() * 1.3, s: .12 + Math.random() * .5, ph: Math.random() * 6.28 }));
    v95BgResize(); V95B.last = 0; V95B.drawn = 0;
    V95B.raf = requestAnimationFrame(v95BgDraw);
  }
  function v95BgStop() {
    if (V95B.raf) cancelAnimationFrame(V95B.raf); V95B.raf = 0;
    if (V95B.bg) { V95B.bg.remove(); V95B.bg = null; V95B.ctx = null; }
  }
  function v95MotionApply(on, save) {
    document.documentElement.setAttribute('data-motion', on ? 'on' : 'off');
    if (save) store.set('motion', !!on);
    if (on) v95BgStart(); else v95BgStop();
    v95SyncControls();
  }

  /* ---------------------------------- ④ 스크롤 3D ---------------------------------- */
  let v95Q = false;
  let v95RT = 0;
  function v95Progress() {
    const y = window.scrollY || 0;
    const stage = $('[data-v95="stage"]');
    const cube = stage && stage.querySelector('[data-v95="cube"]');
    const p = Math.max(0, Math.min(1, y / 760));
    document.documentElement.style.setProperty('--v95p', p.toFixed(4));
    if (!cube) return;
    const rx = -16 + p * 26;
    const ry = -26 + y * .11 + p * 120;
    const sc = 1 - p * .16;
    cube.style.transform = 'translateZ(' + (-p * 26).toFixed(1) + 'px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
    stage.style.setProperty('--ex', (p * 56).toFixed(1) + 'px');
    stage.setAttribute('data-p', p.toFixed(3));
  }
  window.addEventListener('scroll', () => {
    if (v95Q) return; v95Q = true;
    requestAnimationFrame(() => { v95Q = false; v95Progress(); });
  }, { passive: true });
  window.addEventListener('resize', () => {
    v95BgResize(); V95B.col = v95Palette(); v95Progress();
    clearTimeout(v95RT);
    v95RT = setTimeout(() => {
      const c1 = $('#v95c1'); if (c1) c1.innerHTML = v95Chart1(v95Metric);
      const c2 = $('#v95c2'); if (c2) c2.innerHTML = v95Chart2();
    }, 180);
  }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (V95B.raf) cancelAnimationFrame(V95B.raf); V95B.raf = 0; }
    else if (V95B.bg && !V95B.raf) { V95B.last = 0; V95B.raf = requestAnimationFrame(v95BgDraw); }
  });
  // 테마가 바뀌면 배경색·색상표도 따라간다(캔버스는 그대로 두고 색만 갱신).
  try {
    new MutationObserver(() => {
      const key = document.documentElement.getAttribute('data-skin') + '|' + document.documentElement.getAttribute('data-theme');
      if (key === V95B.key) return;
      V95B.key = key; V95B.col = v95Palette();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-skin', 'data-theme'] });
  } catch (e) { }

  /* ---------------------------------- 데이터 ---------------------------------- */
  const V95_METRIC = {
    chars: { label: '원문 글자', unit: '자', get: r => r.chars },
    n: { label: '수업 회차', unit: '회차', get: r => r.n },
    cards: { label: '8단 카드', unit: '장', get: r => r.cards },
  };
  let v95Metric = 'chars';
  const v95Narrow = () => (window.innerWidth || 1024) < 640;

  function v95SubjRows() {
    return ORDER.map(subj => {
      const L = LEC_BY_SUBJ[subj] || [];
      const chars = L.reduce((n, l) => n + (+l.chars || 0), 0);
      const read = L.filter(l => state.read.has(l.id)).length;
      const rounds = L.reduce((n, l) => n + roundsOf(l.id), 0);
      const mockN = (typeof MOCK_BY !== 'undefined' && MOCK_BY[subj]) ? MOCK_BY[subj].length : 0;
      const cards = L.reduce((n, l) => n + ((IF8[l.id] || []).length), 0);
      const cm = CM.comments.filter(c => c.subj === subj).length;
      const ai = L.filter(l => aiNote(l.id)).length;
      let ex = null; try { ex = (typeof subjExamOf === 'function') ? subjExamOf(subj) : null; } catch (e) { }
      const meta = S[subj] || {};
      const unreadChars = L.filter(l => !state.read.has(l.id)).reduce((n, l) => n + (+l.chars || 0), 0);
      return { subj, n: L.length, chars, avg: Math.round(chars / Math.max(1, L.length)), read, rounds, mockN, cards, cm, ai, ex, scope: meta.scope || '', exam: meta.exam || '', unreadChars, unread: L.length - read };
    });
  }
  function v95Series() {
    const by = {};
    ALL_LEC.forEach(l => { (by[l.date] = by[l.date] || []).push(l); });
    const dates = Object.keys(by).sort();
    let cum = 0;
    return dates.map(d => {
      const arr = by[d];
      cum += arr.length;
      return { d, n: arr.length, chars: arr.reduce((n, l) => n + (+l.chars || 0), 0), cum };
    });
  }
  const v95ExamDT = (r) => {
    if (!r || !r.ex || !r.ex.day) return null;
    const t = String(r.ex.slot.time || '09:10').split('–')[0].split('-')[0];
    const dt = new Date(r.ex.day.d + 'T' + (t.length === 4 ? '0' + t : t) + ':00');
    return isNaN(dt.getTime()) ? null : dt;
  };
  const v95MockAnswered = () => {
    let n = 0;
    ORDER.forEach(s => { try { const a = mockAcc(s); if (a) n += a.n; } catch (e) { } });
    return n;
  };

  /* ---------------------------------- ① 시험범위 보드 ---------------------------------- */
  function v95ScopeRows() {
    const out = [];
    (EXAM_SCOPE.days || []).forEach(day => {
      (day.slots || []).forEach(slot => {
        (slot.subjects || []).forEach((s, si) => {
          out.push({
            date: day.label, dayNote: day.dayNote, period: slot.period, time: slot.time, slotLabel: slot.label,
            name: s.name, scope: s.scope || '', pages: s.pages || '', exam: !!s.exam, note: s.note || '',
            first: si === 0, n: (slot.subjects || []).length,
          });
        });
      });
    });
    return out;
  }
  const v95IsRef = (name) => NON_EXAM.some(x => String(name).replace(/\s/g, '').indexOf(x.replace(/\s/g, '')) === 0);
  function v95Badge(r) {
    if (r.exam) return '<span class="v95-bd on">응시</span>';
    return '<span class="v95-bd ref">' + (v95IsRef(r.name) ? '참고' : '미응시') + '</span>';
  }

  function v95Stage() {
    const faces = ORDER.slice(0, 6);
    return `<div class="v95-stage" data-v95="stage" aria-hidden="true">
      <div class="v95-cube" data-v95="cube" style="transform:rotateX(-16deg) rotateY(-26deg)">
        ${faces.map((s, i) => `<div class="v95-face f${i + 1}" style="--g:${G[s]}"><span class="v95-fc">${SHORT[s]}</span><span class="v95-fl">${esc(s)}</span></div>`).join('')}
      </div>
      <div class="v95-stage-cap"><b>스크롤 3D</b> — 6과목 큐브</div>
    </div>`;
  }

  function v95ScopeBoard() {
    const I = examInfo();
    const rows = v95ScopeRows();
    const slots = (EXAM_SCOPE.days || []).reduce((n, d) => n + (d.slots || []).length, 0);
    const days = (EXAM_SCOPE.days || []).map(day => {
      const list = rows.filter(r => r.date === day.label);
      const d0 = new Date(day.date + 'T00:00:00');
      const left = Math.round((d0 - I.today) / 86400000);
      const leftLab = left > 0 ? 'D-' + left : left === 0 ? 'D-DAY' : 'D+' + (-left);
      return `<div class="v95-day">
        <div class="v95-day-hd"><b>${esc(day.label)}</b><span>${esc(day.dayNote || '')}</span><span class="v95-day-left">${leftLab}</span></div>
        ${list.map(r => `<div class="v95-slot${r.exam ? '' : ' ref'}">
          <div class="v95-sl-hd"><b>${r.period}교시</b><span class="v95-sl-t">${esc(r.time)}</span></div>
          <div><a class="v95-sl-subj" href="#/scope">${esc(r.name)}</a>${v95Badge(r)}</div>
          <p class="v95-sl-scope">${esc(r.scope)}${r.note ? ' · ' + esc(r.note) : ''}</p>
          <span class="v95-sl-pg">${esc(r.pages)}</span>
        </div>`).join('')}
      </div>`;
    }).join('');
    return `<section class="v95-scope" id="v95scope" aria-label="시험범위 한눈에">
      <div class="v95-sc-hd">
        <span class="eyebrow">시험범위 · 12/07–12/09</span>
        <span class="v95-dbadge" aria-label="${esc(I.label)}">${esc(I.label)}</span>
        <span class="v95-sc-meta">응시 <b>${EXAM_SUBJECTS.length}과목</b> + 참고 ${NON_EXAM.length}과목(${esc(NON_EXAM.join('·'))}) · ${slots}개 슬롯 · 공지 ${esc(EXAM_SCOPE.rangeNoticeDate)}</span>
        <a class="btn btn-sm" href="#/scope">공식 시험범위 원문</a>
      </div>
      <div class="v95-sc-body">
        <div class="v95-sc-days">${days}</div>
        <aside class="v95-sc-side">
          ${v95Stage()}
          <p class="v95-side-note">국어 5단원 문학 <b>「카메라와 워커」</b>는 이번 시험범위·모의고사에서 <em>제외</em>합니다.<br>시간표 원문 표기(물리학/지구과학 · 정치/법과사회)는 그대로 두고, 응시 여부만 구분했습니다.<br>${esc(NON_EXAM.join(' · '))}는 공부 자료로만 남긴 참고 과목입니다.</p>
        </aside>
      </div>
    </section>`;
  }

  /* ---------------------------------- ② 그래프 3종 ---------------------------------- */
  function v95Chart1(metric) {
    const M = V95_METRIC[metric] || V95_METRIC.chars;
    const rows = v95SubjRows();
    const vals = rows.map(M.get);
    const max = Math.max(1, ...vals);
    const total = vals.reduce((n, v) => n + v, 0) || 1;
    const nar = v95Narrow();
    const W = nar ? 360 : 560, rowH = nar ? 31 : 27, top = 6, left = nar ? 62 : 84, right = nar ? 66 : 96;
    const track = W - left - right;
    const H = top + rows.length * rowH + 6;
    return `<svg class="v95-svg${nar ? ' narrow' : ''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="과목별 ${esc(M.label)} 분포">
      <line class="axis" x1="${left}" y1="${top}" x2="${left}" y2="${H - 6}"/>
      ${rows.map((r, i) => {
      const v = vals[i], len = Math.max(1, track * v / max), y = top + i * rowH;
      const share = Math.round(v / total * 1000) / 10;
      const tip = esc(r.subj + ' · ' + nf(v) + M.unit + ' · 전체의 ' + share + '% · ' + r.n + '회차');
      const lab = nar ? (r.subj.length > 5 ? SHORT[r.subj] + ' ' : '') + r.subj.replace('독서와작문', '독서').replace('생명과학', '생명').replace('물리학Ⅰ', '물리').replace('미적분Ⅰ', '미적분').replace('법과사회', '법과').replace('영어Ⅱ', '영어').replace('정치', '정치') : r.subj;
      return `<g class="v95-c1-row">
        <text class="lb" x="${left - 8}" y="${y + (rowH - 10) / 2 + 10}" text-anchor="end">${esc(lab)}</text>
        <rect class="hit" x="0" y="${y}" width="${W}" height="${rowH}" data-tip="${tip}"></rect>
        <rect x="${left}" y="${y + 9}" width="${track}" height="9" fill="var(--line)"></rect>
        <rect class="bar" x="${left}" y="${y + 9}" width="${len.toFixed(1)}" height="9" fill="${C[r.subj]}" fill-opacity=".92"></rect>
        <text class="vl" x="${left + track + 7}" y="${y + 17}">${nf(v)}${M.unit}${nar ? '' : ' ' + share + '%'}</text>
      </g>`;
    }).join('')}
    </svg>`;
  }

  function v95Chart2() {
    const S2 = v95Series();
    if (!S2.length) return '<p class="v95-ch-note">수업 기록이 없습니다.</p>';
    const nar = v95Narrow();
    const W = nar ? 360 : 560, H = nar ? 184 : 196;
    const padL = nar ? 24 : 32, padR = 4, bandW = nar ? 66 : 92;
    const plotR = W - padR - bandW;
    const axisY = nar ? 128 : 140, topY = axisY - (nar ? 108 : 122);
    const d0 = new Date(S2[0].d + 'T00:00:00');
    const dEnd = new Date(S2[S2.length - 1].d + 'T00:00:00');
    const span = Math.max(1, Math.round((dEnd - d0) / 86400000));
    const x = (dstr) => padL + (Math.round((new Date(dstr + 'T00:00:00') - d0) / 86400000) / span) * (plotR - padL);
    const cumMax = Math.max(1, S2[S2.length - 1].cum);
    const yC = (cum) => axisY - (cum / cumMax) * (axisY - topY);
    const charMax = Math.max(1, ...S2.map(s => s.chars));
    const barTop = axisY + 6, barH = nar ? 14 : 16;
    const line = S2.map((s, i) => (i ? 'L' : 'M') + x(s.d).toFixed(1) + ' ' + yC(s.cum).toFixed(1)).join(' ');
    const area = line + ' L' + x(S2[S2.length - 1].d).toFixed(1) + ' ' + axisY + ' L' + padL + ' ' + axisY + ' Z';
    const ticks = [];
    for (let i = 0; i < S2.length; i += (nar ? 10 : 7)) ticks.push(S2[i]);
    const bandX = plotR + 5;
    const bandCols = EXAM_DAYS.map((day, i) => {
      const bx = bandX + i * ((bandW - 4) / 3);
      const subs = day.slots.map(s => s.subjs.join('·')).join(' / ');
      return `<g data-tip="${esc(day.lab + ' · ' + subs)}">
        <line class="axis" x1="${bx.toFixed(1)}" y1="${topY}" x2="${bx.toFixed(1)}" y2="${axisY}" stroke-dasharray="2 3"></line>
        <circle cx="${bx.toFixed(1)}" cy="${yC(cumMax).toFixed(1)}" r="2.6" fill="var(--warn)"></circle>
        <text x="${bx.toFixed(1)}" y="${axisY + barH + (nar ? 14 : 15)}" text-anchor="middle" class="vl">${day.lab.slice(0, 5)}</text>
        <text x="${bx.toFixed(1)}" y="${axisY + barH + (nar ? 27 : 28)}" text-anchor="middle">${esc(day.dayNote || '')}</text>
      </g>`;
    }).join('');
    return `<svg class="v95-svg${nar ? ' narrow' : ''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="수업·자료 누적 추이와 시험 일정">
      ${[0, .5, 1].map(f => `<line class="grid" x1="${padL}" y1="${(axisY - f * (axisY - topY)).toFixed(1)}" x2="${plotR}" y2="${(axisY - f * (axisY - topY)).toFixed(1)}"></line>
        <text x="${padL - 5}" y="${(axisY - f * (axisY - topY) + 3).toFixed(1)}" text-anchor="end">${Math.round(cumMax * f)}</text>`).join('')}
      <path d="${area}" fill="var(--acc)" fill-opacity=".09"></path>
      <path d="${line}" fill="none" stroke="var(--acc)" stroke-width="1.8" stroke-linejoin="round"></path>
      <line class="axis" x1="${plotR}" y1="${axisY}" x2="${bandX}" y2="${axisY}" stroke-dasharray="2 3"></line>
      <line class="axis" x1="${plotR}" y1="${yC(cumMax).toFixed(1)}" x2="${bandX}" y2="${yC(cumMax).toFixed(1)}" stroke-dasharray="2 3"></line>
      ${S2.map(s => `<rect x="${(x(s.d) - 1.3).toFixed(1)}" y="${(barTop + barH - (s.chars / charMax) * barH).toFixed(1)}" width="2.6" height="${((s.chars / charMax) * barH).toFixed(1)}" fill="var(--ink3)" fill-opacity=".55"></rect>
        <rect class="hit" x="${(x(s.d) - 4).toFixed(1)}" y="${topY - 4}" width="8" height="${axisY - topY + barH + 6}" data-tip="${esc(s.d + ' · ' + s.n + '회차 · ' + nf(s.chars) + '자 · 누적 ' + s.cum + '회차')}"></rect>`).join('')}
      ${bandCols}
      ${ticks.map(s => `<text x="${x(s.d).toFixed(1)}" y="${axisY + barH + (nar ? 14 : 15)}" text-anchor="middle">${esc(s.d.slice(5).replace('-', '/'))}</text>`).join('')}
    </svg>`;
  }

  function v95Chart3() {
    const IF8N = Object.keys(IF8).reduce((n, k) => n + (IF8[k] || []).length, 0);
    const items = [
      { k: '전사본', n: ALL_LEC.length, t: ALL_LEC.length, c: '#8E97B8' },
      { k: 'AI 해설', n: ALL_LEC.filter(l => aiNote(l.id)).length, t: ALL_LEC.length, c: '#9471F6' },
      { k: '8단 인포', n: IF8N, t: 840, c: '#22D3EE' },
      { k: '모의 문항', n: MOCK_ALL.length, t: 160, c: '#FBBF24' },
    ];
    const total = items.reduce((n, x) => n + x.n, 0) || 1;
    const R = 58, Cc = 2 * Math.PI * R;
    let acc = 0;
    const arcs = items.map(x => {
      const share = x.n / total, len = Cc * share, off = -Cc * acc;
      acc += share;
      return `<circle cx="76" cy="76" r="${R}" fill="none" stroke="${x.c}" stroke-width="13" stroke-opacity=".92"
        stroke-dasharray="${(len - 2).toFixed(1)} ${(Cc - len + 2).toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"
        transform="rotate(-90 76 76)" data-tip="${esc(x.k + ' ' + nf(x.n) + ' / ' + nf(x.t) + ' · ' + Math.round(x.n / total * 100) + '%')}"></circle>`;
    }).join('');
    const done = items.filter(x => x.n >= x.t).length;
    const read = ALL_LEC.filter(l => state.read.has(l.id)).length;
    const readPct = pct(read, ALL_LEC.length);
    const gaugeR = 34, gc = Math.PI * gaugeR;   // 반원
    const gLen = gc * readPct / 100;
    return `<div class="v95-c3-grid">
      <svg class="v95-svg" viewBox="0 0 152 152" role="img" aria-label="자료 완성도 도넛">
        <circle cx="76" cy="76" r="${R}" fill="none" stroke="var(--line)" stroke-width="13"></circle>
        ${arcs}
        <text x="76" y="72" text-anchor="middle" style="font-family:var(--serif);font-size:23px;fill:var(--ink)">${Math.round(total / (items.reduce((n, x) => n + x.t, 0) || 1) * 100)}%</text>
        <text x="76" y="88" text-anchor="middle">자료 ${nf(total)}항목</text>
        <text x="76" y="101" text-anchor="middle">완비 ${done}/${items.length}</text>
      </svg>
      <div class="v95-c3-list">
        ${items.map(x => `<div class="v95-c3-item" data-tip="${esc(x.k + ' ' + nf(x.n) + ' / ' + nf(x.t))}">
          <span class="sw" style="background:${x.c}"></span><span class="lb">${esc(x.k)}</span>
          <span class="tr"><i style="width:${pct(x.n, x.t)}%;background:${x.c}"></i></span>
          <span class="vv">${nf(x.n)}/${nf(x.t)}</span></div>`).join('')}
        <div class="v95-c3-item">
          <span class="sw" style="background:var(--acc)"></span><span class="lb">내 읽음</span>
          <span class="tr"><i style="width:${readPct}%;background:var(--acc)"></i></span>
          <span class="vv">${read}/${ALL_LEC.length}</span></div>
        <div class="v95-c3-item">
          <span class="sw" style="background:var(--ink3)"></span><span class="lb">내 회독</span>
          <span class="tr"><i style="width:${Math.min(100, pct(roundTotal(), ALL_LEC.length))}%;background:var(--ink3)"></i></span>
          <span class="vv">${roundTotal()}회</span></div>
        <div class="v95-c3-item">
          <span class="sw" style="background:var(--ok)"></span><span class="lb">모의 응답</span>
          <span class="tr"><i style="width:${pct(v95MockAnswered(), MOCK_ALL.length)}%;background:var(--ok)"></i></span>
          <span class="vv">${v95MockAnswered()}/${MOCK_ALL.length}</span></div>
      </div>
      <div class="v95-c3-gauge">
        <svg class="v95-svg" viewBox="0 0 96 56" role="img" aria-label="읽음 진척 게이지 ${readPct}%">
          <path d="M14 48 A34 34 0 0 1 82 48" fill="none" stroke="var(--line)" stroke-width="7"></path>
          <path d="M14 48 A34 34 0 0 1 82 48" fill="none" stroke="var(--acc)" stroke-width="7" stroke-linecap="round"
            stroke-dasharray="${gLen.toFixed(1)} ${(gc).toFixed(1)}"></path>
          <text x="48" y="44" text-anchor="middle" style="font-family:var(--serif);font-size:19px;fill:var(--ink)">${readPct}%</text>
        </svg>
        <div class="v95-gauge-l">읽음 ${read}/${ALL_LEC.length}회차</div>
      </div>
    </div>`;
  }

  function v95Graphs() {
    const rows = v95SubjRows();
    const charsAll = rows.reduce((n, r) => n + r.chars, 0);
    const S2 = v95Series();
    const range = S2.length ? S2[0].d.slice(5).replace('-', '/') + '–' + S2[S2.length - 1].d.slice(5).replace('-', '/') : '';
    return `<section class="v95-graphs" id="v95charts" aria-label="총 요약 그래프 3종">
      <figure class="v95-chart">
        <div class="v95-ch-hd">
          <h3>① 과목별 학습량</h3><span class="v95-ch-n">${nf(charsAll)}자 · ${ALL_LEC.length}회차</span>
          <div class="v95-ch-seg" role="group" aria-label="지표 고르기">
            ${Object.keys(V95_METRIC).map(k => `<button data-v95-metric="${k}" class="${v95Metric === k ? 'on' : ''}" aria-pressed="${v95Metric === k}">${V95_METRIC[k].label}</button>`).join('')}
          </div>
        </div>
        <div id="v95c1">${v95Chart1(v95Metric)}</div>
        <p class="v95-ch-note">막대에 마우스를 올리면 과목별 값과 비중이 나옵니다 · 모바일은 눌러서 확인</p>
      </figure>
      <figure class="v95-chart">
        <div class="v95-ch-hd"><h3>② 수업·자료 누적 추이</h3><span class="v95-ch-n">${esc(range)} · 시험 12/07–12/09</span></div>
        <div id="v95c2">${v95Chart2()}</div>
        <p class="v95-ch-note">점선 구간은 수업 기록이 없는 날 · 오른쪽 세 줄 = 시험일(12/07 독서와작문·물리학 / 12/08 정치·영어Ⅱ / 12/09 생명과학·미적분)</p>
      </figure>
      <figure class="v95-chart">
        <div class="v95-ch-hd"><h3>③ 자료 완성도 · 내 진척</h3><span class="v95-ch-n">전사본 ${ALL_LEC.length} · AI ${ALL_LEC.filter(l => aiNote(l.id)).length} · 인포 ${Object.keys(IF8).reduce((n, k) => n + (IF8[k] || []).length, 0)} · 모의 ${MOCK_ALL.length}</span></div>
        ${v95Chart3()}
        <p class="v95-ch-note">바깥 도넛 = 자료 완성도 · 오른쪽 게이지 = 이 기기에서 읽은 회차</p>
      </figure>
    </section>`;
  }

  /* ---------------------------------- ① 표 3종 ---------------------------------- */
  function v95Table1() {
    const rows = v95ScopeRows();
    return `<div class="v95-tblock">
      <div class="v95-tb-hd"><h3>표 1 · 시험 시간표·범위 총괄</h3><p>12/07–12/09 · ${rows.length}개 과목 슬롯 · 학교 공지 ${esc(EXAM_SCOPE.rangeNoticeDate)}</p></div>
      <div class="v95-tw"><table class="v95-t">
        <thead><tr><th>날짜</th><th>교시 · 시각</th><th>과목</th><th>범위</th><th>쪽</th><th>구분</th></tr></thead>
        <tbody>
        ${rows.map(r => `<tr>
          <td data-l="날짜"><span class="${r.first ? '' : 'muted2'}">${esc(r.date)}</span><br><span class="v95-mini">${esc(r.dayNote || '')}</span></td>
          <td data-l="교시"><span class="v95-mini">${r.period}교시<br>${esc(r.time)}</span></td>
          <td data-l="과목"><span class="subj"><i style="background:${r.exam ? 'var(--acc)' : 'var(--ink4)'}"></i>${esc(r.name)}</span></td>
          <td data-l="범위" class="scope">${esc(r.scope)}${r.note ? '<br><span class="v95-mini">' + esc(r.note) + '</span>' : ''}</td>
          <td data-l="쪽"><span class="v95-mini">${esc(r.pages)}</span></td>
          <td data-l="구분">${v95Badge(r)}</td>
        </tr>`).join('')}
        </tbody>
      </table></div>
      <p class="v95-tcap">응시 <b>${EXAM_SUBJECTS.length}과목</b> + 참고 <b>${NON_EXAM.length}과목(${esc(NON_EXAM.join('·'))})</b> · 지구과학은 미응시(옆반 기록) · 국어 5단원 「카메라와 워커」는 <em>제외</em> · 원문과 다르면 학교 공지를 우선합니다. <a href="#/scope">공식 시험범위 화면 →</a></p>
    </div>`;
  }
  function v95Table2() {
    const rows = v95SubjRows();
    const t = k => rows.reduce((n, r) => n + r[k], 0);
    return `<div class="v95-tblock">
      <div class="v95-tb-hd"><h3>표 2 · 과목별 학습 자료 현황</h3><p>앱에 들어 있는 것과 남은 것 — 읽음·회독은 이 기기 기준</p></div>
      <div class="v95-tw"><table class="v95-t">
        <thead><tr><th>과목</th><th>회차</th><th>원문 글자</th><th>모의 문항</th><th>8단 카드</th><th>코멘트</th><th>AI 해설</th><th>읽음 · 회독</th></tr></thead>
        <tbody>
        ${rows.map(r => `<tr>
          <td data-l="과목"><span class="subj"><i style="background:${r.exam ? 'var(--acc)' : 'var(--ink4)'}"></i>${esc(r.subj)}</span></td>
          <td data-l="회차" class="num">${r.n}</td>
          <td data-l="원문 글자" class="num">${nf(r.chars)}<br><span class="v95-mini">평균 ${nf(r.avg)}</span></td>
          <td data-l="모의 문항" class="num">${r.mockN || '—'}</td>
          <td data-l="8단 카드" class="num">${r.cards}</td>
          <td data-l="코멘트" class="num">${r.cm}</td>
          <td data-l="AI 해설" class="num">${r.ai}</td>
          <td data-l="읽음" class="num">${r.read}/${r.n} · ${r.rounds}회</td>
        </tr>`).join('')}
        </tbody>
        <tfoot><tr>
          <td data-l="합계">합계 ${ORDER.length}과목</td>
          <td data-l="회차" class="num">${t('n')}</td>
          <td data-l="원문 글자" class="num">${nf(t('chars'))}</td>
          <td data-l="모의 문항" class="num">${MOCK_ALL.length}</td>
          <td data-l="8단 카드" class="num">${t('cards')}</td>
          <td data-l="코멘트" class="num">${t('cm')}</td>
          <td data-l="AI 해설" class="num">${t('ai')}</td>
          <td data-l="읽음" class="num">${t('read')}/${t('n')}</td>
        </tr></tfoot>
      </table></div>
      <p class="v95-tcap">전사본 ${ALL_LEC.length}회차 · AI 해설 ${ALL_LEC.filter(l => aiNote(l.id)).length}개 · 8단 인포 ${Object.keys(IF8).reduce((n, k) => n + (IF8[k] || []).length, 0)}장 · 모의고사 ${MOCK_ALL.length}문항 · 선생님 코멘트 ${CM.comments.length}건. 글자 수는 전사 원문 기준입니다.</p>
    </div>`;
  }
  function v95Table3() {
    const rows = v95SubjRows().filter(r => r.ex).map(r => Object.assign({}, r, { dt: v95ExamDT(r) }))
      .sort((a, b) => (a.dt - b.dt) || (b.unreadChars - a.unreadChars));
    const I = examInfo();
    return `<div class="v95-tblock">
      <div class="v95-tb-hd"><h3>표 3 · ${esc(I.label)} 회독 우선순위</h3><p>시험이 이른 순 → 남은 분량이 많은 순 · 지금 ${esc(I.nextDay ? I.nextDay.lab : '')} ${esc(I.next ? I.next.p + '교시' : '')}</p></div>
      <div class="v95-tw"><table class="v95-t">
        <thead><tr><th>순위</th><th>과목</th><th>시험</th><th>남은 회차</th><th>남은 원문</th><th>회독</th><th>바로가기</th></tr></thead>
        <tbody>
        ${rows.map((r, i) => `<tr>
          <td data-l="순위"><span class="v95-rank">${i + 1}</span></td>
          <td data-l="과목"><span class="subj"><i style="background:${G[r.subj]}"></i>${esc(r.subj)}</span><br><span class="v95-mini">${esc(r.scope).slice(0, 34)}${esc(r.scope).length > 34 ? '…' : ''}</span></td>
          <td data-l="시험"><span class="v95-mini">${esc(r.ex.day.lab)}<br>${r.ex.slot.p}교시 ${esc(String(r.ex.slot.time || '').split('–')[0])}</span></td>
          <td data-l="남은 회차" class="num">${r.unread}/${r.n}</td>
          <td data-l="남은 원문" class="num">${nf(r.unreadChars)}자</td>
          <td data-l="회독" class="num">${r.rounds}회</td>
          <td data-l="바로가기"><span class="v95-lnk"><a href="#/course/${encodeURIComponent(r.subj)}">강의</a><a href="#/cheat">치트</a><a href="#/comments">코멘트</a><a href="#/mock">실전</a></span></td>
        </tr>`).join('')}
        </tbody>
      </table></div>
      <p class="v95-tcap">남은 회차·글자는 이 기기에서 아직 읽지 않은 것 기준입니다. ${esc(NON_EXAM.join('·'))}는 참고 과목이라 순위에서 뺐습니다. <a href="#/progress">준비도 대시보드 →</a></p>
    </div>`;
  }
  function v95Tables() {
    return `<section class="v95-tables" id="v95tables" aria-label="표로 보는 시험 준비">
      ${v95Table1()}${v95Table2()}${v95Table3()}
    </section>`;
  }

  /* ---------------------------------- 상단 '보기' 메뉴 ---------------------------------- */
  function v95ViewMenu() {
    const cur = v95FontOf(), mo = v95MotionOn(), st = v95HdrOn(), sz = v95SizeOf(), pct = v95SizePct();
    return `<details class="skindd v95view"><summary aria-label="보기 설정 — 글씨 크기·글씨체·배경 움직임·상단 바"><span class="v95-aa" aria-hidden="true">가</span><span class="v95-cur">${esc(v95FontShort())}</span></summary>
      <div class="skinmenu v95vmenu" role="group" aria-label="보기 설정">
        <div class="v95-vm-h">글씨 크기</div>
        <div class="v97-fs" role="group" aria-label="글씨 크기 5단계">
          ${V95_SIZES.map(s => `<button data-v95-size="${s.k}" class="${sz === s.k ? 'on' : ''}" aria-pressed="${sz === s.k}" title="${s.short} · ${s.pct}%"><span class="v97-fs-a" style="font-size:${Math.round(10.5 * s.pct / 100)}px" aria-hidden="true">가</span><span class="v97-fs-p">${s.pct}%</span></button>`).join('')}
        </div>
        <p class="v97-fs-note">앱 전체 글씨가 함께 커지고 작아집니다 · 지금 ${pct}%</p>
        <div class="skinmenu-sep" aria-hidden="true"></div>
        <div class="v95-vm-h">글씨체 · 15종</div>
        <div class="v97-fs-h">기본</div>
        ${V95_FONTS.filter(f => f.g === '기본').map(f => `<button data-v95-font="${f.k}" class="${cur === f.k ? 'on' : ''}" aria-pressed="${cur === f.k}"><span class="v95-aa" aria-hidden="true">가</span><span>${esc(f.label)}<small>${esc(f.desc)}</small></span></button>`).join('')}
        <div class="v97-fs-h">추가 10종 <i>고를 때만 내려받습니다</i></div>
        ${V95_FONTS.filter(f => f.g !== '기본').map(f => `<button data-v95-font="${f.k}" class="${cur === f.k ? 'on' : ''}" aria-pressed="${cur === f.k}"><span class="v95-aa v97-pv"${v97FontPreviewStyle(f.k)} aria-hidden="true">가</span><span>${esc(f.label)}<small>${esc(f.desc)}</small></span></button>`).join('')}
        <div class="skinmenu-sep" aria-hidden="true"></div>
        <button data-v95-motion-toggle aria-pressed="${mo}"><span class="sw v95-sw-m"></span><span>움직이는 배경<small>지금: ${mo ? '켜짐 — 은은한 빛망울·입자' : '꺼짐 — 정지 배경'}</small></span></button>
        <button data-v95-hdr-toggle aria-pressed="${st}"><span class="sw v95-sw-h"></span><span>상단 바 고정<small>지금: ${st ? '위에 고정' : '문서와 함께 올라감'}</small></span></button>
      </div>
    </details>`;
  }
  function v95SyncControls() {
    const cur = v95FontOf(), mo = v95MotionOn(), st = v95HdrOn(), sz = v95SizeOf();
    $$('[data-v95-font]').forEach(b => {
      const on = b.getAttribute('data-v95-font') === cur;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $$('[data-v95-size]').forEach(b => {
      const on = b.getAttribute('data-v95-size') === sz;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const fsNote = $('.v97-fs-note');
    if (fsNote) fsNote.textContent = '앱 전체 글씨가 함께 커지고 작아집니다 · 지금 ' + v95SizePct() + '%';
    const cs = $('.v95view .v95-cur'); if (cs) cs.textContent = v95FontShort();
    const mb = $('[data-v95-motion-toggle]');
    if (mb) {
      mb.setAttribute('aria-pressed', mo ? 'true' : 'false');
      const s = mb.querySelector('small'); if (s) s.textContent = '지금: ' + (mo ? '켜짐 — 은은한 빛망울·입자' : '꺼짐 — 정지 배경');
    }
    const hb = $('[data-v95-hdr-toggle]');
    if (hb) {
      hb.setAttribute('aria-pressed', st ? 'true' : 'false');
      const s = hb.querySelector('small'); if (s) s.textContent = '지금: ' + (st ? '위에 고정' : '문서와 함께 올라감');
    }
  }

  /* ---------------------------------- 인터랙션 ---------------------------------- */
  let v95Tip = null;
  function v95TipNode() {
    if (!v95Tip) { v95Tip = document.createElement('div'); v95Tip.id = 'v95Tip'; v95Tip.setAttribute('role', 'status'); document.body.appendChild(v95Tip); }
    return v95Tip;
  }
  function v95Note(text) {
    const n = $('#v95c1') ? $('#v95c1').closest('figure').querySelector('.v95-ch-note') : null;
    if (n) n.textContent = text;
  }
  document.addEventListener('mousemove', (e) => {
    const el = e.target && e.target.closest ? e.target.closest('[data-tip]') : null;
    const tip = v95TipNode();
    if (!el) { tip.classList.remove('on'); return; }
    tip.textContent = el.getAttribute('data-tip');
    tip.style.left = e.clientX + 'px';
    tip.style.top = Math.max(30, e.clientY) + 'px';
    tip.classList.add('on');
  }, { passive: true });
  document.addEventListener('mouseleave', () => { if (v95Tip) v95Tip.classList.remove('on'); }, { passive: true });
  document.addEventListener('click', (e) => {
    const t = e.target; if (!t || !t.closest) return;
    const sb = t.closest('[data-v95-size]');
    if (sb) { e.preventDefault(); v95SizeApply(sb.getAttribute('data-v95-size'), true); return; }
    const fb = t.closest('[data-v95-font]');
    if (fb) { e.preventDefault(); v95FontApply(fb.getAttribute('data-v95-font'), true); return; }
    const vw = t.closest('.v95view > summary');
    if (vw) { setTimeout(v97FontPreview, 60); return; }
    const mb = t.closest('[data-v95-motion-toggle]');
    if (mb) { e.preventDefault(); v95MotionApply(!v95MotionOn(), true); return; }
    const hb = t.closest('[data-v95-hdr-toggle]');
    if (hb) { e.preventDefault(); v95HdrApply(v95HdrOn() ? 'flow' : 'sticky', true); return; }
    const gm = t.closest('[data-v95-metric]');
    if (gm) {
      e.preventDefault();
      v95Metric = gm.getAttribute('data-v95-metric');
      const host = $('#v95c1');
      if (host) host.innerHTML = v95Chart1(v95Metric);
      $$('[data-v95-metric]').forEach(b => {
        const on = b.getAttribute('data-v95-metric') === v95Metric;
        b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      return;
    }
    // 터치·클릭은 그래프 설명 줄로 (모바일에서 호버가 없으므로)
    const tp = t.closest('[data-tip]');
    if (tp) {
      const fig = tp.closest('figure');
      const note = fig && fig.querySelector('.v95-ch-note');
      if (note) note.textContent = tp.getAttribute('data-tip');
    }
  });

  /* ---------------------------------- 라우트 뒤 처리 ---------------------------------- */
  function v95After(h) {
    try {
      v95Progress();
      v95SyncControls();
      const onHome = !h || h === '#' || h === '#/';
      if (onHome) { if (v95Tip) v95Tip.classList.remove('on'); }
      else if (V95B.bg) { V95B.col = v95Palette(); }
    } catch (e) { }
  }

  /* ---------------------------------- 시작 ---------------------------------- */
  document.addEventListener('toggle', (e) => {
    const d = e.target;
    if (d && d.classList && d.classList.contains('v95view') && d.open) v97FontPreview();
  }, true);
  v95SizeApply(v95SizeOf(), false);
  v95FontApply(v95FontOf(), false);
  v95HdrApply(store.get('hdr', 'flow'), false);
  v95MotionApply(v95MotionOn(), false);
  v95SyncControls();
  requestAnimationFrame(() => { try { v95Progress(); } catch (e) { } });
  /* V95_END */
