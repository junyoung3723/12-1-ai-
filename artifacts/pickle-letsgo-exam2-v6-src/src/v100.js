/* ═══════════════════════════════════════════════════════════════════════════
   V100 — 2026-12-06 (pickle-hanbyeol)
   ① 푸터 원장형 카드(빠른 이동 6 + 맨 위로)  ② 플로팅 배지 접기·자동 축소
   ③ 통일 토스트(저장·복사·설정)  ④ ESC 닫기·포커스  ⑤ 빈 상태 다음 행동
   ⑥ 활성 탭/메뉴 하이라이트 정리  ⑦ hidden 배너 버그 방어
   · 기존 함수는 읽기만 하고, v99After 뒤에 v100After를 덧붙인다.
   · 새 DOM은 .v100- 접두사, 저장 키는 v6.* (store 헬퍼)만 쓴다.
   ═══════════════════════════════════════════════════════════════════════════ */

const V100 = { io: null, lastHash: '', ready: false };

/* ───────────────────────── 푸터 카드 ───────────────────────── */
const V100_CHIPS = [
  ['#/', '홈', '01'],
  ['#/scope', '시험범위', '02'],
  ['#/plus10', '기능10', '03'],
  ['#/mock', '모의고사', '04'],
  ['#/info8', '인포8단', '05'],
  ['#/cheat', '치트', '06'],
];
/* 화면마다 하나의 대표 메뉴로 모은다 — 활성 하이라이트가 두 곳에 걸리지 않게. */
const V100_ALIAS = {
  '#/practice': '#/mock',
  '#/plus10': '#/hub',
  '#/scope': '#/d3',
  '#/school': '#/today',
  '#/info4': '#/info8',
};
function v100Hash() {
  const h = (location.hash || '#/').split('?')[0];
  if (h.indexOf('#/lecture/') === 0) return (state && state.base) || '#/';
  return h || '#/';
}
function v100Canon(h) {
  const x = h || '#/';
  if (V100_ALIAS[x]) return V100_ALIAS[x];
  if (x.indexOf('#/d3') === 0) return '#/d3';
  if (x.indexOf('#/day/') === 0) return '#/archive';
  return x;
}
function v100Footer() {
  const cur = v100Canon(v100Hash());
  const chips = V100_CHIPS.map(([href, label, i]) => {
    const on = v100Canon(href) === cur;
    return `<a class="v100-chip${on ? ' on' : ''}" href="${href}" data-v100-chip="${href}"${on ? ' aria-current="page"' : ''}>`
      + `<b aria-hidden="true">${i}</b><span>${label}</span></a>`;
  }).join('');
  return `<div class="v100-fx" id="v100Fx">
      <div class="v100-fx-hd">
        <span class="v100-fx-k">빠른 이동 · QUICK NAV</span>
        <button type="button" class="v100-top" data-v100="top" aria-label="페이지 맨 위로 이동">맨 위로 <i aria-hidden="true">↑</i></button>
      </div>
      <nav class="v100-chips" aria-label="빠른 이동">${chips}</nav>
    </div>`;
}

/* ───────────────────────── 플로팅 배지 ───────────────────────── */
function v100BadgeOn() {
  const v = store.get('v100badge', null);
  // 첫 방문: 작은 원형으로 시작 — 본문·버튼을 가리지 않는다. 누르면 숫자·12초 영상이 펼쳐진다.
  if (v === null || typeof v === 'undefined') return true;
  return v === true;
}
function v100BadgeApply() {
  const min = v100BadgeOn();
  document.documentElement.setAttribute('data-v100-bmin', min ? '1' : '0');
  const b = document.querySelector('#v97-badge [data-v100="bmin"]');
  if (b) {
    // 접힌 상태: 어느 기기에서나 보이는 재생 삼각형(inline SVG). 펼친 상태: 접기 표시.
    b.innerHTML = min
      ? '<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13L19 12z" fill="currentColor"/></svg>'
      : '−';
    b.setAttribute('aria-pressed', min ? 'true' : 'false');
    b.setAttribute('aria-label', min ? '배경 프레임·12초 영상 배지 펼치기' : '배경 배지 접기');
    b.title = min ? '배경 프레임·12초 영상 배지 펼치기' : '배지 접기';
  }
}
function v100BadgeInit() {
  const badge = document.getElementById('v97-badge');
  if (!badge) return;
  if (!badge.querySelector('[data-v100="bmin"]')) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'v100-bmin';
    btn.setAttribute('data-v100', 'bmin');
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const next = !v100BadgeOn();
      store.set('v100badge', next);
      v100BadgeApply();
      if (typeof toast === 'function') toast(next ? '배경 배지를 접었습니다 · 다시 누르면 펼쳐집니다' : '배경 배지를 펼쳤습니다');
    });
    badge.appendChild(btn);
  }
  v100BadgeApply();
}

/* 푸터 카드·문구와 실제로 겹치면 배지를 비켜 세운다(사라지듯 숨김) — 글자·버튼을 절대 가리지 않게 */
function v100BadgeDock() {
  const bd = document.getElementById('v97-badge');
  const ft = document.querySelector('#app .footer');
  if (!bd || !ft) return;
  const root = document.documentElement;
  const a = bd.getBoundingClientRect();
  if (!a.width || !a.height || getComputedStyle(bd).display === 'none') { root.removeAttribute('data-v100-ft'); return; }
  const hits = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    // 푸터 요소에 8px만 접근해도 비켜선다 — 반쯤 걸친 상태가 남지 않게.
    return a.left < r.right + 8 && a.right > r.left - 8 && a.top < r.bottom + 8 && a.bottom > r.top - 8;
  };
  const fx = document.getElementById('v100Fx');
  const row = ft.querySelector('.row');
  const clash = hits(fx) || hits(row);
  if (clash) root.setAttribute('data-v100-ft', '1'); else root.removeAttribute('data-v100-ft');
}
function v100WatchFooter() {
  if (!V100.io) {
    V100.io = { raf: 0 };
    const onScroll = () => {
      if (V100.io.raf) return;
      V100.io.raf = requestAnimationFrame(() => { V100.io.raf = 0; try { v100BadgeDock(); } catch (e) { } });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
  }
  v100BadgeDock();
}

/* ───────────────────────── 활성 탭/메뉴 ───────────────────────── */
function v100NavSync(h) {
  const cur = v100Canon(h || v100Hash());
  const links = document.querySelectorAll('.nav a, .tabbar a');
  let tabOn = null;
  links.forEach((a) => {
    const href = a.getAttribute('href') || '';
    let on = false;
    if (href === '#/') on = cur === '#/';
    else if (cur === href) on = true;
    else if (cur.indexOf(href + '/') === 0) on = true;
    a.classList.toggle('on', on);
    if (on) {
      a.setAttribute('aria-current', 'page');
      if (a.closest('.tabbar')) tabOn = a;
    } else a.removeAttribute('aria-current');
  });
  const bar = document.querySelector('.tabbar');
  if (bar && tabOn && typeof mobTabSync === 'function') {
    try { mobTabSync(); } catch (e) { }
  }
  document.querySelectorAll('.v100-chip').forEach((a) => {
    const on = v100Canon(a.getAttribute('href')) === cur;
    a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

/* ───────────────────────── 빈 상태 다음 행동 ───────────────────────── */
function v100EmptyActs(h) {
  const cur = v100Canon(h || v100Hash());
  if (cur === '#/mock' || cur === '#/review') return [['#/practice', '모의고사 풀기'], ['#/scope', '시험범위 보기']];
  if (cur === '#/today' || cur === '#/tasks') return [['#/today', '오늘 할 일'], ['#/scope', '시험범위 보기']];
  if (cur === '#/courses' || cur === '#/archive') return [['#/courses', '강의 목록'], ['#/', '홈으로']];
  if (cur === '#/comments') return [['#/scope', '시험범위 보기'], ['#/', '홈으로']];
  if (cur === '#/apps') return [['#/info8', '인포 8단 보기'], ['#/', '홈으로']];
  return [['#/', '홈으로'], ['#/scope', '시험범위 보기']];
}
function v100EmptyStates(h) {
  const main = document.querySelector('#app > main');
  if (!main) return;
  const acts = v100EmptyActs(h);
  main.querySelectorAll('.empty').forEach((el) => {
    if (el.getAttribute('data-v100') === '1') return;
    if (el.querySelector('a, button')) return;
    if (!el.textContent.trim()) return;
    el.setAttribute('data-v100', '1');
    const box = document.createElement('div');
    box.className = 'v100-empty-act';
    box.innerHTML = acts.map(([href, label]) => `<a class="btn btn-sm" href="${href}">${label}</a>`).join('');
    el.appendChild(box);
  });
}

/* ───────────────────────── 라우트 후처리 ───────────────────────── */
function v100ApplyChrome() {
  document.documentElement.setAttribute('data-v100', '1');
  if (!document.documentElement.hasAttribute('data-v100-bmin')) {
    document.documentElement.setAttribute('data-v100-bmin', v100BadgeOn() ? '1' : '0');
  }
}
function v100After(h) {
  v100ApplyChrome();
  try { v100BadgeInit(); } catch (e) { }
  try { v100WatchFooter(); } catch (e) { }
  try { v100NavSync(h); } catch (e) { }
  try { v100EmptyStates(h); } catch (e) { }
  try { v100WatchEmpty(); } catch (e) { }
  // v99 배너: 그리드를 열면 스트립을 실제로 숨긴다(속성 + 스타일 이중 방어).
  try {
    const grid = document.getElementById('v99BnGrid');
    const strip = document.getElementById('v99BnStrip');
    if (grid && strip && !grid.hidden && !strip.hidden) strip.hidden = true;
  } catch (e) { }
  V100.lastHash = h || '';
}

/* 검색·필터로 나중에 생기는 빈 상태에도 다음 행동 버튼을 붙인다 */
function v100WatchEmpty() {
  if (!('MutationObserver' in window)) return;
  const main = document.querySelector('#app > main');
  if (!main) return;
  if (V100.mo && V100.moMain === main) return;
  if (V100.mo) V100.mo.disconnect();
  V100.moMain = main;
  let t = 0;
  V100.mo = new MutationObserver(() => {
    if (t) return;
    t = setTimeout(() => { t = 0; try { v100EmptyStates(v100Hash()); } catch (e) { } }, 160);
  });
  V100.mo.observe(main, { childList: true, subtree: true });
}

/* v99After 뒤에 덧붙인다 — v6.js의 route()는 v99After 하나만 부른다. */
if (typeof v99After === 'function') {
  const _v100prev = v99After;
  v99After = function (h) {
    _v100prev(h);
    try { v100After(h); } catch (e) { }
  };
}
v100ApplyChrome();

/* ───────────────────────── 맨 위로 / 라우트 스크롤 ───────────────────────── */
/* html{scroll-behavior:smooth}는 긴 페이지에서 너무 느리다(2만 px에서 10초+).
   거리와 무관하게 420ms로 끝나는 감속 애니메이션을 직접 돌린다. */
function v100ScrollTo(top, ms) {
  const start = window.scrollY || window.pageYOffset || 0;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || Math.abs(start - top) < 3) { window.scrollTo(0, top); return; }
  if (V100.raf) cancelAnimationFrame(V100.raf);
  const root = document.documentElement;
  const prev = root.style.scrollBehavior;
  root.style.scrollBehavior = 'auto';
  const t0 = performance.now();
  const dur = ms || 420;
  const step = (t) => {
    const k = Math.min(1, (t - t0) / dur);
    const e = 1 - Math.pow(1 - k, 3);
    window.scrollTo(0, Math.round(start + (top - start) * e));
    if (k < 1) V100.raf = requestAnimationFrame(step);
    else { window.scrollTo(0, top); root.style.scrollBehavior = prev; V100.raf = 0; }
  };
  V100.raf = requestAnimationFrame(step);
}
function v100RouteScroll() { v100ScrollTo(0, 380); }
function v100Top() {
  v100ScrollTo(0, 420);
  const hd = document.querySelector('.hdr .brand');
  if (hd) { try { hd.focus({ preventScroll: true }); } catch (e) { } }
}

/* ───────────────────────── 클릭 → 통일 토스트 ───────────────────────── */
function v100T(msg) { if (typeof toast === 'function') toast(msg); }
function v100Txt(el, n) { return (el && (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, n || 24)) || ''; }

document.addEventListener('click', (e) => {
  const t = e.target;
  if (!t || !t.closest) return;
  const hit = (s) => t.closest(s);

  /* 푸터: 맨 위로 */
  if (hit('[data-v100="top"]')) { e.preventDefault(); v100Top(); return; }

  /* 설정 변경 */
  const sk = hit('[data-set-skin]');
  if (sk) {
    const k = sk.getAttribute('data-set-skin');
    const label = (typeof SKINS !== 'undefined' && SKINS[k] && SKINS[k].label) || k;
    v100T(`테마 · ${label} 적용`);
    return;
  }
  if (hit('[data-act="theme"]')) {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    v100T(`밝기 · ${dark ? '다크' : '라이트'} 모드`);
    return;
  }
  const sz = hit('[data-v95-size]');
  if (sz) {
    const ttl = (sz.getAttribute('title') || '').split('·').pop().trim();
    v100T(`글씨 크기 · ${ttl || '저장했습니다'}`);
    return;
  }
  if (hit('[data-v95-font]')) { v100T('글씨체를 바꿨습니다 · 저장됨'); return; }
  if (hit('[data-v95-motion-toggle]')) {
    v100T(`움직이는 배경 · ${document.documentElement.getAttribute('data-motion') === 'off' ? '꺼짐' : '켜짐'}`);
    return;
  }
  if (hit('[data-v95-hdr-toggle]')) {
    v100T(`상단 바 · ${document.documentElement.getAttribute('data-hdr') === 'static' ? '문서와 함께' : '위에 고정'}`);
    return;
  }
  const gr = hit('[data-v99-grad]');
  if (gr) {
    const k = gr.getAttribute('data-v99-grad');
    const label = (typeof V99_GRADS !== 'undefined' && V99_GRADS[k]) || k;
    v100T(`그라데이션 UI · ${label}`);
    return;
  }
  if (hit('[data-v99-haptic]')) {
    const on = store.get('haptic', true) !== false;
    v100T(`촉각 진동 · ${on ? '켜짐' : '꺼짐'}`);
    return;
  }
  if (hit('[data-v99-mask-toggle]')) {
    const on = store.get('mask', false) === true;
    v100T(`암기 가림막 · ${on ? '켜짐 · 문장을 탭하면 살짝 보입니다' : '꺼짐'}`);
    return;
  }

  /* 체크·저장 */
  if (hit('[data-v99-prep]')) { v100T('준비물 체크 · 저장했습니다'); return; }
  if (hit('[data-v99-flash-mark]')) { v100T('외움 표시 · 저장했습니다'); return; }
  if (hit('[data-v67-pt]') || hit('[data-v67-scope]')) { v100T('체크 · 저장했습니다'); return; }
  if (hit('[data-v67-jkfav]')) { v100T('즐겨찾기 · 저장했습니다'); return; }
  if (hit('[data-v67-mood]') || hit('[data-v67-sleep]')) { v100T('컨디션 기록 · 저장했습니다'); return; }

  /* 복사 — 실제 복사 상자가 뜨면 안내를 바꾼다 */
  if (hit('[data-copy], [data-copytext], [data-copyurl], #copyAllLinks')) {
    setTimeout(() => {
      if (document.getElementById('copyBox')) v100T('복사 상자를 열었습니다 · 길게 눌러 전체 선택');
      else v100T('클립보드에 복사했습니다');
    }, 220);
    return;
  }
});

/* ───────────────────────── ESC — 열린 메뉴·모달 닫기 ───────────────────────── */
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || e.defaultPrevented) return;
  const opened = Array.from(document.querySelectorAll('details[open]'));
  if (opened.length) {
    opened.forEach((d) => { d.open = false; });
    const s = opened[0].querySelector('summary');
    if (s) { try { s.focus({ preventScroll: true }); } catch (er) { } }
    return;
  }
  const sheet = document.querySelector('.sheet-wrap, .sheet-bd, [role="dialog"]');
  if (sheet) {
    // v6의 ESC 처리(closeLecture)가 이미 닫았다면 여기서는 포커스만 되돌린다.
    const back = document.querySelector('.brand, #app > main h1');
    if (back) { try { back.focus({ preventScroll: true }); } catch (er) { } }
  }
});

/* 키보드로 푸터까지 내려왔을 때 배지가 가리지 않게 — 포커스가 배지 안이면 펼침 */
document.addEventListener('focusin', (e) => {
  const t = e.target;
  if (t && t.closest && t.closest('#v97-badge')) document.documentElement.removeAttribute('data-v100-ft');
});
