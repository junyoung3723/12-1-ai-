/* =========================================================================
   홈 — 10가지 기능 + 진도 대시보드 + 오늘 할 일
   ========================================================================= */
const FEATURES = [
  { id: 'timer', no: 1, ic: '⏱', g: 'g-kor', n: '30분 집중 타이머 + 플래시카드', s: '과목별 30·15·5분 · 진행 링 · 세션 중 카드 ' + STATS.cards + '장', run: () => openTimer() },
  { id: 'recall', no: 2, ic: '🙈', g: 'g-eng', n: '암기 가림막 + 랜덤 퀴즈', s: '블러 인출 · O/X·단답·4지선다 ' + STATS.quiz + '문항', run: () => openRecall() },
  { id: 'search', no: 3, ic: '🔍', g: 'g-eng', n: '전역 통합 검색 + 딥링크', s: '기록·카드·퀴즈·원문·학습앱 한 번에', run: () => switchView('search') },
  { id: 'progress', no: 4, ic: '✅', g: 'g-bio', n: '교시·과목 완료 체크 + 진도 게이지', s: '실시간 진도율 · 남은 카드·교시', run: () => openProgress() },
  { id: 'bookmark', no: 5, ic: '🚩', g: 'g-calc', n: '헷갈림·오답 북마크 모아보기', s: '틀린 문항 자동 저장 · 취약 단원 순위', run: () => openBookmarks() },
  { id: 'compare', no: 6, ic: '⚖️', g: 'g-accent', n: '두 과목 헷갈리는 개념 1:1 비교', s: `${CMP.length}쌍 · 판별 문장·함정 포함`, run: () => openCompare() },
  { id: 'cheat', no: 7, ic: '📄', g: 'g-accent', n: '과목별 1장 치트시트', s: '공식·숫자·키워드 · 인쇄 최적화', run: () => openCheat() },
  { id: 'planner', no: 8, ic: '📅', g: 'g-accent', n: '날짜별 학습 플래너', s: '두 과목 학습 블록 · 일일 체크·이월', run: () => openPlanner() },
  { id: 'essay', no: 9, ic: '✍️', g: 'g-accent', n: '서술형 핵심 키워드 자가채점', s: `${ESSAY.length}문항 · 누락 키워드·모범 답안`, run: () => { ES.id = null; openEssay(); } },
  { id: 'memo', no: 10, ic: '📝', g: 'g-accent', n: '한 줄 메모 + JSON 백업/복원 + 원문', s: '과목 메모 · 상태 내보내기 · 전사본·학습앱', run: () => openMemo() }
];

function featGridHTML() {
  return `<div class="feat-grid">${FEATURES.map(f => `
    <button class="feat" type="button" data-feat="${f.id}" aria-label="${esc(f.n)} — ${esc(f.s)}">
      <span class="ic ${f.g}" aria-hidden="true">${f.ic}</span>
      <b>${esc(f.n)}</b><small>${esc(f.s)}</small><span class="go">열기 →</span>
    </button>`).join('')}</div>`;
}

function todayPlanHTML() {
  const t = todayKey();
  const day = PLAN.days.find(d => d.d === t);
  if (!day) return `<div class="card card-pad" style="margin-bottom:12px"><h2 class="h2">📅 오늘(${fmtD(t)}) 할 일</h2><p class="sub">오늘 날짜의 예정 학습 블록이 없습니다. 전체 일정에서 독서와 작문·영어Ⅱ의 공식 시험 시각과 학습 블록을 확인하세요.</p><button class="btn btn-sm" type="button" data-feat="planner">전체 일정 보기 →</button></div>`;
  const done = store.get('plan', {});
  const rows = day.tasks.map((k, i) => {
    const key = day.d + '|' + k.s + '|' + i;
    const on = !!done[key];
    return `<button class="task ${on ? 'on' : ''}" type="button" data-plan="${key}" aria-pressed="${on}">
      <span class="bx" aria-hidden="true">✓</span>
      <span><span class="tt">${esc(k.t)}</span><span class="mm">${esc(k.s)} · ${k.min}분</span></span></button>`;
  }).join('');
  return `<div class="card card-pad" style="margin-bottom:12px">
    <h2 class="h2">📅 오늘(${day.lab}) 할 일 <span class="pill">${esc(day.focus)}</span></h2>
    <p class="sub">체크는 이 브라우저에 저장됩니다. 날짜별 전체 일정은 학습 플래너에서 확인하세요.</p>
    <div class="plan-day" style="margin:0">${rows}</div>
    <div class="row" style="margin-top:8px"><button class="btn btn-sm" type="button" data-feat="planner">전체 일정 →</button></div>
  </div>`;
}

function renderHome() {
  const status = examStatus();
  const ex = BASE.exam.map(x => {
    const rows = x.rows.filter(r => r[2] !== '시험 없음');
    return `<div><b>${x.day}</b><span>${rows.map(r => short(r[2]) + ' ' + r[2]).join(' → ')}</span></div>`;
  }).join('');
  $('#v-home').innerHTML = `
  <section class="hero" aria-label="시험 요약">
    <div class="k">2026 2학기 2차고사 · ${status}</div>
    <h2>지금 30분, 시험에 나올 것만.</h2>
    <p>독서와 작문·영어Ⅱ 공식 범위만 담았습니다: <b>${STATS.cards}장 카드</b>·<b>${STATS.quiz}문항</b>·<b>수업 원문 ${TRS.length}교시</b>·<b>학습앱 ${APPS.length}개</b>. 찾고, 끊어 외우고, 체크하세요.</p>
    <div class="hero-btns">
      <button class="btn btn-white" type="button" data-feat="timer">⏱ 30분 집중 시작</button>
      <button class="btn btn-on-dark" type="button" data-feat="recall">🙈 가림막 인출</button>
      <button class="btn btn-on-dark" type="button" data-feat="search">🔍 통합 검색</button>
    </div>
    <div class="examline">${ex}</div>
  </section>

  ${featGridHTML()}

  <section class="card card-pad" style="margin-bottom:12px">
    <h2 class="h2">📊 학습 진도 <span class="pill">카드 + 교시 완료</span></h2>
    <p class="sub">카드에 “알아요”를 남기거나, 교시 시트에서 완료를 체크하면 바로 올라갑니다.</p>
    <div id="progDash"></div>
  </section>

  ${todayPlanHTML()}

  <section class="card card-pad" style="margin-bottom:12px">
    <h2 class="h2">📚 원문·학습앱 수록 현황</h2>
    <div class="hint" style="line-height:1.75">
      수업 전사본 <b>${TRS.length}교시 · ${(RAW.coverage.chars / 1000).toFixed(0)}천 자</b> (${RAW.coverage.first} ~ ${RAW.coverage.last})<br>
      기존 학습앱 <b>${APPS.length}개</b> (두 과목에 한정, 범위 밖 자료는 제외)<br>
      개인정보: ${RAW.masking.rules.join('·')} 마스킹 후 수록 — 실명·연락처·이메일·학번 없음
    </div>
    <div class="row" style="margin-top:9px">
      <button class="btn btn-sm" type="button" data-feat="memo">📝 메모·백업</button>
      <button class="btn btn-sm" type="button" data-act="goto-subject">과목별 원문 목록 →</button>
    </div>
  </section>

  <section class="card card-pad">
    <h2 class="h2">이번 시험, 이 순서로</h2>
    <ul class="sub" style="margin:0;padding-left:17px;color:var(--tx2);font-size:12.5px;line-height:1.8">
      <li><b>12/07(월)</b> 독서와 작문 · 1교시 · 09:10–10:00</li>
      <li><b>12/08(화)</b> 영어Ⅱ · 3교시 · 11:50–12:40</li>
    </ul>
  </section>`;
  bindFeatures($('#v-home'));
  refreshProgress();
}

function bindFeatures(root) {
  $$('[data-feat]', root).forEach(b => b.addEventListener('click', () => {
    const f = FEATURES.find(x => x.id === b.dataset.feat); if (f) f.run();
  }));
  $$('[data-plan]', root).forEach(b => b.addEventListener('click', () => {
    const o = store.get('plan', {}); const k = b.dataset.plan;
    if (o[k]) delete o[k]; else o[k] = 1;
    store.set('plan', o);
    b.classList.toggle('on', !!o[k]); b.setAttribute('aria-pressed', String(!!o[k]));
  }));
  $$('[data-act="goto-subject"]', root).forEach(b => b.addEventListener('click', () => switchView('subject')));
}
