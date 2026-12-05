/* ═══════════════════════════════════════════════════════════════════════════
   FOLIO 2026 — 스킨 레이어 JS (pickle-hanbyeol · 2026-12-05, v71 재정리)
   · 기능·상태관리 불변. 화면에 붙는 장식(플레이트 밴드·섹션 번호·진행바)만 담당한다.
   · 스킨 두 버전: `folio` = 다크 오닉스, `folio-ivory` = 라이트 아이보리 — 테마 7종의 마지막 두 칸.
     기본 테마는 힉스필드(맨 앞)이고, 나머지 테마의 색·재질은 themes.css가 맡는다.
   ═══════════════════════════════════════════════════════════════════════════ */
{
  /* ---------- 1. 스킨 정의 — 기본(힉스필드)을 맨 앞, FOLIO 두 버전은 맨 뒤 ---------- */
  const FOLIO_DARK = {
    label: 'FOLIO 2026 · 다크 오닉스', short: '오닉스', desc: '오닉스 블랙 · 샴페인 헤어라인 · 세리프',
    sw: 'linear-gradient(135deg,#0a0a0c 52%,#c8a96a 53%)', def: 'dark',
  };
  const FOLIO_IVORY = {
    label: 'FOLIO 2026 · 라이트 아이보리', short: '아이보리', desc: '아이보리 페이퍼 · 잉크 세리프 · 헤어라인',
    sw: 'linear-gradient(135deg,#f6f2ea 52%,#c2410c 53%)', def: 'light',
  };
  const _all = Object.assign({}, SKINS, { folio: FOLIO_DARK, 'folio-ivory': FOLIO_IVORY });
  Object.keys(SKINS).forEach(k => { delete SKINS[k]; });
  ['editorial', 'hix', 'studio', 'sepia', 'crisp', 'midnight', 'folio', 'folio-ivory']
    .forEach(k => { if (_all[k]) SKINS[k] = _all[k]; });

  /* ---------- 2. 장식 ---------- */
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const FOLIO_INK = {
    '독서와작문': '#B4674A', '물리학Ⅰ': '#4B6A8A', '정치': '#97764F', '영어Ⅱ': '#4E7268',
    '생명과학': '#6B7A4E', '미적분Ⅰ': '#8E3B2E', '법과사회': '#7A6A3A',
  };
  const isFolio = () => String(document.documentElement.getAttribute('data-skin') || '').indexOf('folio') === 0;

  function slotOf(subj) {
    if (typeof EXAM_DAYS === 'undefined') return '';
    for (const day of EXAM_DAYS) {
      for (const sl of day.slots) {
        if (sl.subjs.indexOf(subj) >= 0) return day.lab + ' ' + sl.p + '교시';
      }
    }
    return '';
  }

  function stageHTML() {
    const plates = ORDER.map(s => ({
      s, c: FOLIO_INK[s] || '#8A6A31',
      n: (LEC_BY_SUBJ[s] || []).length, slot: slotOf(s),
    }));
    const total = ALL_LEC.length;
    const cards = plates.map((p, i) => `<div class="pcard" style="--i:${i};--c:${p.c}">
        <span class="pc-n">${pad(i + 1)} / ${pad(plates.length)}</span>
        <span class="pc-name">${esc(p.s)}</span>
        <span class="pc-meta">${esc(p.slot)}<br>${p.n} SESSIONS</span>
      </div>`).join('');
    return `<div class="folio-stage" aria-hidden="true">
      <div class="stage-cap">FIG. 01 — SEVEN PLATES, ONE ARCHIVE</div>
      <div class="stage-ring"></div>
      <div class="prism">${cards}</div>
      <div class="stage-num"><b>${total}</b><span>SESSIONS<br>SEVEN SUBJECTS</span></div>
    </div>`;
  }

  /* .brief 히어로(v66 이후)용 컴팩트 플레이트 밴드 — 세로 여백을 쓰지 않는
     7장 플레이트 스트립. 좁은 화면에서는 가로 스크롤. */
  function bandHTML() {
    const plates = ORDER.map(s => ({
      s, c: FOLIO_INK[s] || '#8A6A31',
      n: (LEC_BY_SUBJ[s] || []).length, slot: slotOf(s),
    }));
    const cards = plates.map((p, i) => `<div class="bcard" style="--i:${i};--c:${p.c}">
        <span class="bc-n">${pad(i + 1)} / ${pad(plates.length)}</span>
        <span class="bc-name">${esc(p.s)}</span>
        <span class="bc-meta">${esc(p.slot || '보조 기록')}</span>
        <span class="bc-meta">${p.n} SESSIONS</span>
      </div>`).join('');
    return `<div class="folio-stage folio-band" aria-hidden="true">
      <div class="stage-cap">FIG. 01 — SEVEN PLATES, ONE ARCHIVE</div>
      <div class="band-track">${cards}</div>
    </div>`;
  }

  function injectStage() {
    const hero = document.querySelector('#app .sec.hero, #app .hero');
    if (hero) {
      if (hero.querySelector('.folio-stage')) return;
      const side = hero.querySelector('.hero-side');
      if (!side) return;
      const t0 = document.createElement('div');
      t0.innerHTML = stageHTML();
      side.insertBefore(t0.firstElementChild, side.firstChild);
      return;
    }
    const brief = document.querySelector('#app .brief');
    if (!brief || brief.querySelector('.folio-band')) return;
    const t = document.createElement('div');
    t.innerHTML = bandHTML();
    const hd = brief.querySelector('.brief-hd');
    if (hd && hd.nextSibling) brief.insertBefore(t.firstElementChild, hd.nextSibling);
    else brief.insertBefore(t.firstElementChild, brief.firstChild);
  }

  function injectMeta() {
    /* v66 이후 홈은 .hero 대신 .brief(컴팩트 요약) 구조다 — 둘 다 받는다. */
    const hero = document.querySelector('#app .hero') || document.querySelector('#app .brief');
    if (!hero || hero.querySelector('.folio-meta')) return;
    const cta = hero.querySelector('.hero-cta') || hero.querySelector('.brief-actions');
    if (!cta || !cta.parentNode) return;
    const firstDay = (typeof EXAM_DAYS !== 'undefined' && EXAM_DAYS[0]) ? EXAM_DAYS[0] : null;
    const firstLab = firstDay ? String(firstDay.lab).replace(/\s*\(([^)]*)\)/, ' $1') : '';
    const dl = document.createElement('dl');
    dl.className = 'folio-meta';
    dl.innerHTML = `<div><dt>Subjects</dt><dd>${pad(ORDER.length)}</dd></div>
      <div><dt>Sessions</dt><dd>${ALL_LEC.length}</dd></div>
      <div><dt>AI notes</dt><dd>${Object.keys(typeof AINOTE !== 'undefined' && AINOTE ? AINOTE : {}).length}</dd></div>
      <div><dt>First paper</dt><dd>${esc(firstLab)}<em>${firstDay && firstDay.slots && firstDay.slots[0] ? firstDay.slots[0].p + '교시' : ''}</em></dd></div>`;
    cta.parentNode.insertBefore(dl, cta.nextSibling);
  }

  function labelSections() {
    document.querySelectorAll('#app .sec').forEach((sec, i) => {
      const r = ROMAN[i] || '';
      if (r && sec.getAttribute('data-roman') !== r) sec.setAttribute('data-roman', r);
    });
    document.querySelectorAll('#app .sec-hd').forEach((hd, i) => {
      const h = hd.querySelector('h2');
      if (!h) return;
      const label = 'SEC. ' + pad(i + 1);
      if (h.getAttribute('data-sec') !== label) h.setAttribute('data-sec', label);
    });
    /* 도구함 카드: 장식 이모지 대신 모노 인덱스 번호 */
    document.querySelectorAll('#app [data-tool] .ti').forEach((ti, i) => {
      const n = pad(i + 1);
      if (!ti.classList.contains('num')) ti.classList.add('num');
      if (ti.getAttribute('data-n') !== n) ti.setAttribute('data-n', n);
    });
    /* 학습앱 카드: 과목 약자 배지(ㄷ·ㅁ 등)는 작은 사각 인장으로 */
    document.querySelectorAll('#app [data-lect-app] .ti').forEach(ti => {
      if (!ti.classList.contains('ch')) ti.classList.add('ch');
    });
  }

  let io = null;
  function reveal() {
    const nodes = Array.prototype.slice.call(document.querySelectorAll('#app .sec-hd, #app .subj-card, #app .fcard, #app .d3day, #app .tool, #app .fh-card, #app .mock-card, #app .cm-tile'))
      .filter(n => !n.classList.contains('folio-rev'));
    if (!nodes.length) return;
    nodes.forEach(n => n.classList.add('folio-rev'));
    const show = (n) => n.classList.add('in');
    if (!('IntersectionObserver' in window)) { nodes.forEach(show); return; }
    if (!io) {
      io = new IntersectionObserver((ents) => {
        ents.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    }
    nodes.forEach(n => {
      const r = n.getBoundingClientRect();
      if (r.top < window.innerHeight * 1.05 && r.bottom > -40) { show(n); }
      else io.observe(n);
    });
    // 안전망 — 어떤 이유로 관찰이 안 걸려도 3초 뒤에는 전부 보이게
    window.setTimeout(() => nodes.forEach(show), 3000);
  }

  function addProgress() {
    const hdr = document.querySelector('#app .hdr');
    if (!hdr || hdr.querySelector('.folio-prog')) return;
    const d = document.createElement('div');
    d.className = 'folio-prog';
    d.innerHTML = '<i></i>';
    hdr.insertBefore(d, hdr.firstChild);
  }

  function tickProgress() {
    const bar = document.querySelector('#app .folio-prog > i');
    if (!bar) return;
    const h = document.documentElement;
    const max = (h.scrollHeight - h.clientHeight) || 1;
    const pct = Math.min(100, Math.max(0, (window.scrollY || 0) / max * 100));
    bar.style.width = pct.toFixed(2) + '%';
  }

  /* ---------- 3. 장식 실행 ---------- */
  let q = false, rq = false;
  function decorate() {
    if (!isFolio()) return;
    if (!document.querySelector('#app')) return;
    addProgress();
    injectStage();
    injectMeta();
    labelSections();
    tickProgress();
  }
  function scheduleDecorate() {
    if (q) return;
    q = true;
    (window.requestAnimationFrame || window.setTimeout)(() => { q = false; decorate(); });
  }

  /* ---------- 4. 이벤트 ---------- */
  document.addEventListener('pointermove', (e) => {
    if (!isFolio()) return;
    const stage = document.querySelector('#app .folio-stage');
    const prism = stage && stage.querySelector('.prism');
    if (!prism) return;
    const r = stage.getBoundingClientRect();
    const dx = Math.max(-.5, Math.min(.5, (e.clientX - (r.left + r.width / 2)) / (r.width || 1)));
    const dy = Math.max(-.5, Math.min(.5, (e.clientY - (r.top + r.height / 2)) / (r.height || 1)));
    prism.style.setProperty('--ry', (-17 + dx * 30).toFixed(1) + 'deg');
    prism.style.setProperty('--rx', (-8 - dy * 20).toFixed(1) + 'deg');
  }, { passive: true });

  window.addEventListener('scroll', () => {
    if (rq) return;
    rq = true;
    (window.requestAnimationFrame || window.setTimeout)(() => { rq = false; tickProgress(); });
  }, { passive: true });

  /* 스킨·테마가 바뀌면 장식을 다시 계산한다(스킨 선택은 route()가 화면을 다시 그린다). */
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t && t.closest && (t.closest('[data-set-skin]') || t.closest('[data-act="theme"]'))) {
      window.setTimeout(scheduleDecorate, 60);
    }
  }, true);

  const mo = new MutationObserver(scheduleDecorate);
  const start = () => {
    mo.observe(document.body, { childList: true, subtree: true });
    scheduleDecorate();
    window.setTimeout(scheduleDecorate, 300);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
}
