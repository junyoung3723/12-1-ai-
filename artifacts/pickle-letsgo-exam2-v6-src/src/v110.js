  /* ══════════════════════════════════════════════════════════════════════
     V110 — 2026-12-06 (pickle-letsgo) · 손필기 8장 + 나노바나나 프로 실사 인포그래픽
       · #/handwrite — 내일(12/07) 1교시 독서와작문 4장 · 2교시 물리학Ⅰ 4장을 크게 본다
       · 홈 D-1 영역·D-1 실전 센터에 손필기 띠(8장 썸네일)를 놓는다
       · 확대 보기(＋/－/맞춤/끌기/방향키/더블클릭 2배/ESC) — 순수 DOM, 라이브러리 없음
       · 8단 인포그래픽의 실사 그림은 v6.js if8Nb()가 그린다(이 파일은 손필기만 맡는다)
     ══════════════════════════════════════════════════════════════════════ */

  const HW_SUBJ_ORDER = ['독서와작문', '물리학Ⅰ'];
  const HW_EXAM = { '독서와작문': '12/07 1교시 · 09:10–10:00', '물리학Ⅰ': '12/07 2교시 · 10:30–11:20' };
  const HW_ICON = { '독서와작문': 'book', '물리학Ⅰ': 'target' };

  function hwItems() {
    try { return (typeof HW !== 'undefined' && HW && HW.items) ? HW.items : []; } catch (e) { return []; }
  }
  function hwById(id) { return hwItems().find(x => x.id === id) || null; }
  function hwBySubj(subj) { return hwItems().filter(x => x.subj === subj); }
  function hwSrc(it) { return (it && (it.src || it.file)) || ''; }

  /* v131 — 손필기 대상(12/07 1·2교시)을 실제 날짜 기준으로 표기 */
  function hwDayWord() {
    try {
      const d0 = EXAM_DAYS[0];
      if (!d0) return '시험 1일차';
      const t = new Date(); t.setHours(0, 0, 0, 0);
      const diff = Math.round((new Date(d0.d + 'T00:00:00').getTime() - t.getTime()) / 86400000);
      if (diff === 0) return '오늘';
      if (diff === 1) return '내일';
      if (diff === 2) return '모레';
      return '지난';
    } catch (e) { return '시험 1일차'; }
  }
  function hwDayLabel() {
    try {
      const d0 = EXAM_DAYS[0];
      return (d0 ? d0.lab : '12/07') + (hwDayWord() === '오늘' ? ' · 오늘' : '');
    } catch (e) { return '12/07'; }
  }

  /* ---------------- 홈 D-1 띠 ---------------- */
  function v110HomeHandwrite() {
    const items = hwItems();
    if (!items.length) return '';
    const thumb = items.map((it, i) => `<a class="hw-th" href="#/handwrite" data-hw-open="${esc(it.id)}" aria-label="${esc(it.title)} 크게 보기">
        <img src="${esc(hwSrc(it))}" alt="${esc(it.subj)} 손필기 ${it.n}" width="${it.w || 1451}" height="${it.h || 1084}" loading="lazy" decoding="async">
        <span class="hw-th-n">${it.n}</span><span class="hw-th-t">${esc(it.subj)}</span></a>`).join('');
    return `<section class="sec hw-home" id="hwHome" aria-label="${esc(hwDayWord())} 시험 손필기 ${items.length}장">
      <div class="hw-home-hd">
        <div><span class="hw-kicker">${esc(hwDayLabel())} · 1·2교시</span>
          <h2>손필기 <em>${items.length}장</em> — 독서와작문 ${hwBySubj('독서와작문').length} · 물리학Ⅰ ${hwBySubj('물리학Ⅰ').length}</h2>
          <p class="small muted">나노바나나 프로가 인쇄체로 다시 쓴 핵심 필기입니다. 눌러서 크게 보고, 시험 전 마지막 10분에 훑으세요.</p></div>
        <a class="btn btn-pri btn-sm" href="#/handwrite">손필기 ${items.length}장 크게 보기</a>
      </div>
      <div class="hw-strip">${thumb}</div>
    </section>`;
  }

  /* ---------------- D-1 실전 센터 카드 ---------------- */
  function v110D1Card() {
    const items = hwItems();
    if (!items.length) return '';
    return `<section class="d1x-hw" id="d1xHw">
      <div class="d1x-hw-hd"><span class="hw-kicker">${esc(hwDayWord())} 1·2교시</span><b>손필기 ${items.length}장</b>
        <span class="small muted">독서와작문 ${hwBySubj('독서와작문').length}장 · 물리학Ⅰ ${hwBySubj('물리학Ⅰ').length}장</span>
        <a class="btn btn-sm btn-pri" href="#/handwrite">전체 크게 보기</a></div>
      <div class="hw-strip d1x-hw-strip">${items.map(it => `<a class="hw-th" href="#/handwrite" data-hw-open="${esc(it.id)}">
        <img src="${esc(hwSrc(it))}" alt="${esc(it.subj)} 손필기 ${it.n}" width="${it.w || 1451}" height="${it.h || 1084}" loading="lazy" decoding="async">
        <span class="hw-th-n">${it.n}</span><span class="hw-th-t">${esc(it.subj)}</span></a>`).join('')}</div>
    </section>`;
  }

  /* ---------------- #/handwrite ---------------- */
  function hwCard(it) {
    return `<figure class="hw-card" id="hw-${esc(it.id)}">
      <button class="hw-zoom" data-hw-open="${esc(it.id)}" aria-label="${esc(it.title)} 확대 보기">
        <img src="${esc(hwSrc(it))}" alt="${esc(it.subj)} 손필기 ${it.n} — ${esc(it.title)}" width="${it.w || 1451}" height="${it.h || 1084}" loading="lazy" decoding="async">
        <span class="hw-zoom-b">${ic('search') || ''}크게 보기</span>
      </button>
      <figcaption>
        <span class="hw-no">${it.n}</span>
        <div><b>${esc(it.title)}</b><span>${esc(it.sub)}</span></div>
      </figcaption>
    </figure>`;
  }

  function v110View(h) {
    if (h !== '#/handwrite') return '';
    const items = hwItems();
    if (!items.length) {
      return `${chrome('#/handwrite')}<main class="wrap"><div class="empty">손필기 그림을 불러오지 못했습니다.</div></main>${footer()}`;
    }
    const groups = HW_SUBJ_ORDER.filter(s => hwBySubj(s).length).map(s => `
      <section class="sec hw-sec" data-subj="${esc(s)}">
        <div class="sec-hd"><div>
          <h2><span class="hw-dot" style="background:${(typeof G !== 'undefined' && G[s]) || 'var(--acc)'}"></span>${esc(s)} <em>${hwBySubj(s).length}장</em></h2>
          <p>${esc(HW_EXAM[s] || '')} · 핵심 손필기를 인쇄체로 다시 쓴 것</p></div>
          <button class="btn btn-sm" data-hw-print>인쇄·PDF</button>
        </div>
        <div class="hw-grid">${hwBySubj(s).map(hwCard).join('')}</div>
      </section>`).join('');
    return `${chrome('#/handwrite')}
    <main class="wrap hw" id="hwMain">
      <section class="hw-hero">
        <div class="hw-hero-l">
          <span class="hw-kicker">${esc(hwDayWord())} 1·2교시 · 손필기</span>
          <h1 class="hw-h1">손필기 <em>${items.length}장</em>으로 마무리</h1>
          <p class="hw-lede">12/07 1교시 <b>독서와작문</b> ${hwBySubj('독서와작문').length}장, 2교시 <b>물리학Ⅰ</b> ${hwBySubj('물리학Ⅰ').length}장. 수업에 적어 둔 핵심 필기를 나노바나나 프로가 인쇄체로 다시 써서, 손글씨보다 또렷하게 읽힙니다.</p>
          <div class="hw-chips"><span>${items.length}장</span><span>독서와작문 ${hwBySubj('독서와작문').length}</span><span>물리학Ⅰ ${hwBySubj('물리학Ⅰ').length}</span><span>확대·끌기 지원</span><span>인쇄·PDF</span></div>
        </div>
        <div class="hw-hero-r">
          <div class="hw-hero-stack">${items.slice(0, 4).map(it => `<img src="${esc(hwSrc(it))}" alt="" width="240" height="180" loading="lazy" decoding="async">`).join('')}</div>
          <button class="btn btn-pri" data-hw-open="${esc(items[0].id)}">첫 장부터 크게 보기</button>
        </div>
      </section>
      <div class="hw-howto">
        <b>보는 법</b>
        <span>그림을 누르면 확대 화면이 열립니다. <kbd>＋</kbd><kbd>－</kbd>로 확대·축소, 끌어서 이동, <kbd>←</kbd><kbd>→</kbd>로 다음 장, 더블클릭은 2배, <kbd>ESC</kbd>로 닫기.</span>
      </div>
      ${groups}
      <p class="hw-note">손필기 내용은 수업 필기·교과서를 바탕으로 다시 쓴 정리입니다. 학교 공식 자료가 아닙니다.</p>
    </main>${footer()}`;
  }

  /* ---------------- 확대 보기(라이트박스) ---------------- */
  const HWV = { i: 0, scale: 1, x: 0, y: 0, drag: null, el: null };

  function hwOpen(id) {
    const items = hwItems();
    if (!items.length) return;
    const i = Math.max(0, items.findIndex(x => x.id === id));
    HWV.i = i; HWV.scale = 1; HWV.x = 0; HWV.y = 0;
    if (!HWV.el) {
      HWV.el = document.createElement('div');
      HWV.el.className = 'hw-lb';
      HWV.el.setAttribute('role', 'dialog');
      HWV.el.setAttribute('aria-modal', 'true');
      HWV.el.setAttribute('aria-label', '손필기 확대 보기');
      HWV.el.innerHTML = `<div class="hw-lb-top">
          <span class="hw-lb-k" data-hw-k></span>
          <span class="hw-lb-c"><button class="hw-lb-b" data-hw-z="out" aria-label="축소">－</button>
            <b data-hw-s>100%</b><button class="hw-lb-b" data-hw-z="in" aria-label="확대">＋</button>
            <button class="hw-lb-b" data-hw-z="fit" aria-label="화면 맞춤">맞춤</button>
            <button class="hw-lb-b hw-lb-x" data-hw-close aria-label="닫기">닫기</button></span>
        </div>
        <div class="hw-lb-stage" data-hw-stage><img alt="" data-hw-img draggable="false"></div>
        <div class="hw-lb-bot"><button class="hw-lb-b" data-hw-nav="-1" aria-label="이전 장">← 이전</button>
          <span data-hw-idx></span>
          <button class="hw-lb-b" data-hw-nav="1" aria-label="다음 장">다음 →</button></div>`;
      document.body.appendChild(HWV.el);
      document.documentElement.classList.add('hw-lb-on');
      v110Bind();          // 방금 만든 확대 화면에 바로 이벤트를 건다(첫 클릭에서도 닫기·확대가 먹게)
    }
    HWV.el.hidden = false;
    hwPaint();
    const btn = HWV.el.querySelector('[data-hw-close]');
    if (btn) btn.focus({ preventScroll: true });
  }
  function hwPaint() {
    const el = HWV.el; if (!el) return;
    const items = hwItems(); const it = items[HWV.i];
    if (!it) return;
    const img = el.querySelector('[data-hw-img]');
    if (img.getAttribute('src') !== hwSrc(it)) img.setAttribute('src', hwSrc(it));
    img.alt = it.subj + ' 손필기 ' + it.n + ' — ' + it.title;
    img.style.transform = `translate(${HWV.x}px, ${HWV.y}px) scale(${HWV.scale})`;
    el.querySelector('[data-hw-s]').textContent = Math.round(HWV.scale * 100) + '%';
    el.querySelector('[data-hw-k]').innerHTML = `<b>${esc(it.subj)}</b> · ${esc(it.title)}`;
    el.querySelector('[data-hw-idx]').textContent = (HWV.i + 1) + ' / ' + items.length;
  }
  function hwScale(d) {
    HWV.scale = Math.min(6, Math.max(0.5, Math.round((HWV.scale + d) * 100) / 100));
    if (HWV.scale <= 1) { HWV.x = 0; HWV.y = 0; }
    hwPaint();
  }
  function hwNav(d) {
    const items = hwItems(); if (!items.length) return;
    HWV.i = (HWV.i + d + items.length) % items.length;
    HWV.scale = 1; HWV.x = 0; HWV.y = 0;
    hwPaint();
  }
  function hwClose() {
    if (!HWV.el) return;
    HWV.el.hidden = true;
    document.documentElement.classList.remove('hw-lb-on');
  }

  function v110Bind() {
    const root = document.getElementById('app');
    if (root && !root.dataset.hwBound) {
      root.dataset.hwBound = '1';
      root.addEventListener('click', (e) => {
        const print = e.target.closest('[data-hw-print]');
        if (print) { e.preventDefault(); try { window.print(); } catch (err) { } return; }
        const open = e.target.closest('[data-hw-open]');
        if (open) { e.preventDefault(); hwOpen(open.getAttribute('data-hw-open')); return; }
      });
    }
    if (!HWV.el) return;
    if (!HWV.el.dataset.bound) {
      HWV.el.dataset.bound = '1';
      HWV.el.addEventListener('click', (e) => {
        if (e.target.closest('[data-hw-close]') || e.target.classList.contains('hw-lb-stage')) { hwClose(); return; }
        const z = e.target.closest('[data-hw-z]');
        if (z) {
          const k = z.getAttribute('data-hw-z');
          if (k === 'in') hwScale(0.5);
          else if (k === 'out') hwScale(-0.5);
          else { HWV.scale = 1; HWV.x = 0; HWV.y = 0; hwPaint(); }
          return;
        }
        const nv = e.target.closest('[data-hw-nav]');
        if (nv) hwNav(Number(nv.getAttribute('data-hw-nav')));
      });
      const stage = HWV.el.querySelector('[data-hw-stage]');
      stage.addEventListener('dblclick', () => { HWV.scale = HWV.scale >= 2 ? 1 : 2; HWV.x = 0; HWV.y = 0; hwPaint(); });
      stage.addEventListener('wheel', (e) => {
        if (!e.ctrlKey && Math.abs(e.deltaY) < 8) return;
        e.preventDefault(); hwScale(e.deltaY < 0 ? 0.25 : -0.25);
      }, { passive: false });
      stage.addEventListener('pointerdown', (e) => {
        if (HWV.scale <= 1) return;
        HWV.drag = { x: e.clientX - HWV.x, y: e.clientY - HWV.y };
        try { stage.setPointerCapture(e.pointerId); } catch (err) { }
      });
      stage.addEventListener('pointermove', (e) => {
        if (!HWV.drag) return;
        HWV.x = e.clientX - HWV.drag.x; HWV.y = e.clientY - HWV.drag.y; hwPaint();
      });
      stage.addEventListener('pointerup', () => { HWV.drag = null; });
      stage.addEventListener('pointercancel', () => { HWV.drag = null; });
      document.addEventListener('keydown', (e) => {
        if (!HWV.el || HWV.el.hidden) return;
        if (e.key === 'Escape') { hwClose(); }
        else if (e.key === 'ArrowRight') hwNav(1);
        else if (e.key === 'ArrowLeft') hwNav(-1);
        else if (e.key === '+' || e.key === '=') hwScale(0.5);
        else if (e.key === '-') hwScale(-0.5);
        else return;
        e.preventDefault();
      });
    }
  }

  function v110After(h) {
    try {
      const hh = String(h || '');
      if (hh === '#/handwrite') {
        document.documentElement.classList.add('hw-view');
        document.documentElement.classList.add('scrollhdr');
      } else {
        document.documentElement.classList.remove('hw-view');
      }
      v110Bind();
    } catch (e) { }
  }

  /* V110_END */
