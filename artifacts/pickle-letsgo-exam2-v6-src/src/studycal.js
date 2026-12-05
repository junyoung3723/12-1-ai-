  /* ══════════════════════════════════════════════════════════════════════
     studycal · 2026-12-05 (pickle-letsgo)
     베이즈 올인원 캘린더(allinone-calendar.baze.cloud) 전수 추출본에서
     태인고 2학년 2학기 '공부 데이터'만 추린 학사일정·수행 기록 화면.

     · 데이터: data/study_calendar.json → build_v6.py 가 const STUDYCAL 로 넣는다
     · 새 화면: #/school (학사일정). 홈 맨 아래에 요약 카드 하나를 덧붙인다.
     · 기존 화면·기능은 건드리지 않는다: route() 를 감싸서 그린 뒤에 덧붙이기만 한다.
     ══════════════════════════════════════════════════════════════════════ */

  const SCAL = (typeof STUDYCAL !== 'undefined' && STUDYCAL) ? STUDYCAL : { items: [], kinds: {}, meta: {} };
  const SCAL_KIND_COLOR = {
    exam: 'var(--g-calc)', task: 'var(--g-phy)', read: 'var(--g-kor)', class: 'var(--g-pol)', school: 'var(--g-iris)',
  };
  const SCAL_WD = ['일', '월', '화', '수', '목', '금', '토'];

  function scalWd(iso) {
    const d = new Date(iso + 'T00:00:00');
    return isNaN(d) ? '' : SCAL_WD[d.getDay()];
  }
  function scalMonth(iso) { return iso.slice(0, 7); }
  function scalMonthLabel(ym) {
    const [y, m] = ym.split('-');
    return `${y}년 ${Number(m)}월`;
  }
  function scalKind(k) { return (SCAL.kinds || {})[k] || k; }

  function scalItem(it) {
    const color = SCAL_KIND_COLOR[it.kind] || 'var(--g-iris)';
    const ex = it.status === 'existing'
      ? `<a class="scal-ex" href="${esc(it.existingHash || '#/')}">이미 앱에 있음 · ${esc(it.existingRef || '앱 기록')}</a>`
      : '';
    return `<li class="scal-item" style="--c:${color}">
      <span class="scal-date">${esc(it.date.slice(5).replace('-', '/'))}<small>${esc(scalWd(it.date))}</small></span>
      <div class="scal-body">
        <div class="scal-hd"><span class="scal-kind">${esc(scalKind(it.kind))}</span><b class="scal-title">${esc(it.title)}</b></div>
        ${it.note ? `<p class="scal-note">${esc(it.note)}</p>` : ''}
        ${ex}
      </div>
    </li>`;
  }

  function scalMonthBlock(ym, items) {
    return `<section class="scal-month" aria-label="${esc(scalMonthLabel(ym))}">
      <header class="scal-month-hd"><h2>${esc(scalMonthLabel(ym))}</h2><span class="scal-count">${items.length}건</span></header>
      <ul class="scal-list">${items.map(scalItem).join('')}</ul>
    </section>`;
  }

  function scalView() {
    const items = (SCAL.items || []).slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    const months = {};
    items.forEach(it => { (months[scalMonth(it.date)] = months[scalMonth(it.date)] || []).push(it); });
    const c = (SCAL.meta && SCAL.meta.counts) || {};
    const byKind = {};
    items.forEach(it => { byKind[it.kind] = (byKind[it.kind] || 0) + 1; });
    return `${chrome('#/school')}
    <main class="wrap scal-page">
      <section class="course-head">
        <span class="eyebrow">올인원 캘린더 전수 추출 · 2026-08-13 ~ 12-29</span>
        <h1 class="course-title">2학기 <em>학사일정 · 수행 기록</em></h1>
        <p class="lead muted" style="margin-top:10px;font-size:14px">
          베이즈 올인원 캘린더(${esc((SCAL.meta || {}).source || 'allinone-calendar.baze.cloud')})에 쌓인 ${c.eventsScanned || 0}건을 전부 읽어
          <b>태인고 2학년 2학기 공부 데이터만</b> 골라낸 기록입니다. 교회·가족·일상·AI 작업 일지는 빼고,
          앱에 이미 있는 회차는 <span class="scal-ex-inline">이미 앱에 있음</span>으로 표시했습니다.
        </p>
        <div class="cal-stats">
          <span><b>${c.new || 0}</b> 새 기록</span>
          <span><b>${c.alreadyInApp || 0}</b> 앱에 이미 있음</span>
          <span><b>${Object.keys(months).length}</b> 개월</span>
          <span><b>${esc((SCAL.meta || {}).extractedAt || '')}</b> 추출</span>
        </div>
      </section>
      <section class="scal-kinds" aria-label="종류별 개수">
        ${Object.keys(byKind).map(k => `<span class="scal-chip" style="--c:${SCAL_KIND_COLOR[k] || 'var(--g-iris)'}">${esc(scalKind(k))} <b>${byKind[k]}</b></span>`).join('')}
      </section>
      ${Object.keys(months).sort().map(ym => scalMonthBlock(ym, months[ym])).join('')}
      <p class="scal-src small muted">
        출처 · ${esc((SCAL.meta || {}).apiEndpoint || 'allinone-calendar.baze.cloud/api/data')} · 2학기 범위 ${esc((SCAL.meta || {}).scope || '')}<br>
        캘린더 원본에는 개인 일기가 함께 있어 저장소에는 공부 데이터만 담았습니다. 학교 공지와 다를 경우 학교 공지를 우선하세요.
      </p>
    </main>${footer()}`;
  }

  /* 홈 맨 아래에 붙는 요약 카드 — 기존 홈 화면은 그대로 두고 뒤에 덧붙인다. */
  function scalHomeCard() {
    const items = (SCAL.items || []).filter(it => it.status !== 'existing').slice().sort((a, b) => (a.date < b.date ? -1 : 1));
    if (!items.length) return '';
    const today = isoTodayScal();
    const next = items.find(it => it.date >= today) || items[items.length - 1];
    const last = items[items.length - 1];
    return `<section class="wrap scal-home" id="scalHome" aria-label="2학기 학사일정">
      <div class="scal-home-card">
        <div class="scal-home-hd">
          <span class="eyebrow">2학기 학사일정 · 수행 기록</span>
          <a class="scal-home-more" href="#/school">전체 ${items.length}건 보기 →</a>
        </div>
        <div class="scal-home-body">
          <div class="scal-home-next">
            <small>다음 일정</small>
            <b>${esc(next.title)}</b>
            <span>${esc(next.date.slice(5).replace('-', '/'))} (${esc(scalWd(next.date))}) · ${esc(scalKind(next.kind))}</span>
          </div>
          <div class="scal-home-last">
            <small>마지막 기록</small>
            <b>${esc(last.title)}</b>
            <span>${esc(last.date.slice(5).replace('-', '/'))} (${esc(scalWd(last.date))}) · ${esc(scalKind(last.kind))}</span>
          </div>
        </div>
      </div>
    </section>`;
  }

  function isoTodayScal() {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function scalAfterRoute() {
    const app = document.getElementById('app');
    if (!app) return;
    const h = location.hash || '#/';
    if (h === '#/school') { app.innerHTML = scalView(); return; }
    if (h === '#/' && !document.getElementById('scalHome')) {
      const card = scalHomeCard();
      if (!card) return;
      // 푸터 앞(본문 맨 끝)에 붙인다 — 푸터 뒤로 밀리지 않게.
      const foot = app.querySelector('footer.footer');
      if (foot) foot.insertAdjacentHTML('beforebegin', card);
      else app.insertAdjacentHTML('beforeend', card);
    }
  }

  /* route() 는 함수 선언(같은 스코프)이라 호출 시점에 이 대입을 본다. */
  const scalRoute0 = route;
  route = function () {
    scalRoute0.apply(null, arguments);
    try { scalAfterRoute(); } catch (e) { }
  };
