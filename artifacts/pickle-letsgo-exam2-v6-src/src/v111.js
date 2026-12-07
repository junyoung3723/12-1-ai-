/* V111_INSERT — 2026-12-06 (pickle-letsgo)
   ② 전체 메뉴 패널: 앱의 모든 라우트·기능을 한 화면에서 검색·이동.
   기존 라우트·기능 데이터(nav 목록·FEATURES)를 그대로 읽어 쓰고, 새 화면이 생기면 배열만 늘리면 된다. */
function v111Registry() {
  const routes = [
    ['시험·시간', [
      ['#/d3', '시험 D-1 대시보드', '남은 시간·과목별 범위·체크'],
      ['#/d1', 'D-1 실전 센터', '직전 10가지 훈련'],
      ['#/scope', '날짜별 시험 범위', '12/07~12/09 교시·쪽수'],
      ['#/today', '오늘', '오늘 할 일과 다음 시험'],
      ['#/calendar', '캘린더', '10/19~12/05 수업 기록 격자'],
      ['#/tasks', '과제', '수행평가·제출 목록'],
      ['#/cheat', '10분 치트시트', '과목별 압축 요약'],
      ['#/mock', '실전 모의고사', 'OMR·자동 채점·해설'],
      ['#/practice', '서술형 연습', '문항·모범답안']
    ]],
    ['강의·자료', [
      ['#/courses', '강의 (단원별)', '회차별 요약·해설·원문'],
      ['#/lectures', '강의 영상', '내장 강의 영상 모아보기'],
      ['#/apps', '학습앱', '회차별 내장 학습앱'],
      ['#/handwrite', '손필기 8장', '1일차 1·2교시 손필기'],
      ['#/concept', '개념노트 20장', '독서와작문·물리학Ⅰ 손노트'],
      ['#/textbooks', '교과서 7탭', '교과서 단원 정리'],
      ['#/info4', '인포 4단', '회차별 4단 인포그래픽'],
      ['#/info8', '인포 8단', '회차별 8단 실사 인포그래픽'],
      ['#/comments', '선생님 코멘트', '시험 신호 전수'],
      ['#/pplx', '퍼플렉시티 질문', '수업 원문 질문 링크'],
      ['#/links', '원본 링크', 'deed 딥링크 전수'],
      ['#/archive', '날짜 아카이브', '날짜별 수업 묶음']
    ]],
    ['복습·도구', [
      ['#/review', '복습', '읽음·북마크·오답'],
      ['#/progress', '진도·회독', '과목별 진행률'],
      ['#/hub', '기능 허브', (typeof FEATURES !== 'undefined' ? FEATURES.length + '가지 기능' : '기능 모음')],
      ['#/study-tools', '학습 도구 50', '암기·계산·타이머'],
      ['#/tools', '도구함', '도구 한곳에'],
      ['#/data', '데이터·설정', '글꼴·크기·테마·백업']
    ]],
    ['홈', [['#/', '홈', 'D-1 카드와 최근 강의']]]
  ];
  const feats = (typeof FEATURES !== 'undefined' ? FEATURES : [])
    .filter(f => f && f.tool)
    .map(f => ({ g: f.g || '도구', t: f.t, d: f.d || '', tool: f.tool }));
  return { routes, feats };
}
function v111MenuHTML() {
  const { routes, feats } = v111Registry();
  const byG = {};
  feats.forEach(f => { (byG[f.g] = byG[f.g] || []).push(f); });
  const routeCount = routes.reduce((a, g) => a + g[1].length, 0);
  const total = routeCount + feats.length;
  const groups = routes.map(([g, list]) => [g, list.map(x => ({ href: x[0], t: x[1], d: x[2] }))])
    .concat(Object.keys(byG).map(g => [g + ' 도구', byG[g].map(f => ({ tool: f.tool, t: f.t, d: f.d }))]));
  return `<div class="v111-sheet" role="dialog" aria-modal="true" aria-label="전체 메뉴">
    <div class="v111-in">
      <div class="v111-hd"><h2>전체 메뉴</h2><span class="cnt">${total}개</span>
        <button class="icon-btn" data-v111-close aria-label="닫기">${ic('close')}</button></div>
      <div class="v111-q"><input type="search" id="v111q" placeholder="메뉴 검색 — 예: 손필기, 인포, 모의고사" autocomplete="off" aria-label="메뉴 검색"></div>
      <div class="v111-bd" id="v111bd">${groups.map(([g, list]) => `<section class="v111-g" data-g="${esc(g)}"><h3>${esc(g)} <span class="muted">${list.length}</span></h3>
        <div class="v111-list">${list.map(it => it.href
          ? `<a class="v111-mi" href="${esc(it.href)}" data-v111-go><b>${esc(it.t)}</b><span>${esc(it.d || '')}</span></a>`
          : `<button class="v111-mi" data-tool="${esc(it.tool)}" data-v111-go><b>${esc(it.t)}</b><span>${esc(it.d || '')}</span></button>`).join('')}</div></section>`).join('')}
        <div class="v111-empty" id="v111none" hidden>검색 결과가 없습니다.</div>
      </div>
    </div></div>`;
}
function v111OpenMenu() {
  openSheet(v111MenuHTML());
  const sheet = document.querySelector('.v111-sheet');
  if (!sheet) return;
  const q = sheet.querySelector('#v111q');
  if (q) { try { q.focus({ preventScroll: true }); } catch (e) { } }
}
function v111CloseMenu() { const s = document.querySelector('.v111-sheet'); if (s) s.remove(); document.body.classList.remove('lock'); }
document.addEventListener('click', (e) => {
  const t = e.target;
  if (t.closest('[data-v111-all]')) { e.preventDefault(); v111OpenMenu(); return; }
  if (t.closest('[data-v111-close]')) { e.preventDefault(); v111CloseMenu(); return; }
  if (t.classList && t.classList.contains('v111-sheet')) { v111CloseMenu(); return; }
  const go = t.closest('[data-v111-go]');
  if (go) { setTimeout(v111CloseMenu, 30); }
  const top = t.closest('[data-v111-top]');
  if (top) { const bd = top.closest('.sheet') && top.closest('.sheet').querySelector('.sheet-in'); if (bd) bd.scrollTo({ top: 0, behavior: 'smooth' }); }
});
document.addEventListener('input', (e) => {
  if (!e.target || e.target.id !== 'v111q') return;
  const sheet = e.target.closest('.v111-sheet'); if (!sheet) return;
  const k = e.target.value.trim().toLowerCase();
  let hit = 0;
  sheet.querySelectorAll('.v111-g').forEach(sec => {
    let n = 0;
    sec.querySelectorAll('.v111-mi').forEach(it => {
      const ok = !k || it.textContent.toLowerCase().indexOf(k) >= 0;
      it.hidden = !ok; if (ok) n++;
    });
    sec.hidden = n === 0; hit += n;
  });
  const none = sheet.querySelector('#v111none'); if (none) none.hidden = hit !== 0;
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') v111CloseMenu(); });

/* ⑤ 폰용 보기 ↔ 웹용 보기 (2026-12-06 사용자 요청: 폰에서 작아서 안 보임) */
const V111V = {
  key: 'v111.view',
  get() { try { return localStorage.getItem(this.key) || ''; } catch (e) { return ''; } },
  set(v) { try { localStorage.setItem(this.key, v); } catch (e) { } },
  auto() { return (window.matchMedia && window.matchMedia('(max-width: 760px)').matches) ? 'phone' : 'web'; },
  apply(v) {
    const mode = v || this.get() || this.auto();
    document.documentElement.setAttribute('data-view', mode);
    document.querySelectorAll('[data-v111-view]').forEach(b => {
      b.setAttribute('aria-pressed', mode === 'phone');
      const t = b.querySelector('.vv-t'); if (t) t.textContent = mode === 'phone' ? '폰용' : '웹용';
    });
    return mode;
  },
  toggle() { const n = (document.documentElement.getAttribute('data-view') === 'phone') ? 'web' : 'phone'; this.set(n); this.apply(n); return n; }
};
V111V.apply();
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-v111-view]');
  if (!b) return;
  e.preventDefault();
  const n = V111V.toggle();
  try { toast ? toast(n === 'phone' ? '폰용 보기 — 글자·버튼을 크게' : '웹용 보기 — 넓은 다단') : 0; } catch (err) { }
});

/* V111_END */
