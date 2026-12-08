  /* ══════════════════════════════════════════════════════════════════════
     v60 · 2026-12-04 (pickle-letsgo)
     D-3 전면 업데이트 · 30기능 허브 · OMR 왼쪽 응답표 · 시각 힌트 ·
     회독 카운터 · 형광펜 · OX · 서술형 키워드 체크 · 읽기 설정
     이 블록은 v6.js 의 IIFE 안에 그대로 삽입된다(함수 선언은 위쪽에서도 보인다).
     ══════════════════════════════════════════════════════════════════════ */

  /* ---------- 시험 일정 (공식 시간표 12/07~12/09 · 응시 6과목) ---------- */
  // 응시 6과목: 독서와작문 · 물리학 · 정치 · 영어Ⅱ · 생명과학 · 미적분Ⅰ (2026-12-01 본인 확정)
  // 비응시(옆반 기록·앱 학습자료로만 수록): 지구과학 · 법과사회 — 시간표에는 공식 표기를 alt 로만 병기한다.
  // 교시 기호는 학교 공식 시간표(2026-11-17 공지) 그대로: 1교시 09:10–10:00 · 2교시 10:30–11:20 · 3교시 11:50–12:40
  const EXAM_DAYS = [
    { d: '2026-12-07', wd: '월', lab: '12/07 (월)', note: '1일차', slots: [
      { p: 1, time: '09:10–10:00', subjs: ['독서와작문'], alt: '', label: '독서와작문' },
      { p: 2, time: '10:30–11:20', subjs: ['물리학'], alt: '지구과학', label: '물리학/지구과학' }] },
    { d: '2026-12-08', wd: '화', lab: '12/08 (화)', note: '2일차', slots: [
      { p: 2, time: '10:30–11:20', subjs: ['정치'], alt: '법과사회', label: '정치/법과사회' },
      { p: 3, time: '11:50–12:40', subjs: ['영어Ⅱ'], alt: '', label: '영어Ⅱ' }] },
    { d: '2026-12-09', wd: '수', lab: '12/09 (수)', note: '3일차', slots: [
      { p: 1, time: '09:10–10:00', subjs: ['생명과학'], alt: '', label: '생명과학' },
      { p: 2, time: '10:30–11:20', subjs: ['미적분Ⅰ'], alt: '', label: '미적분Ⅰ' }] },
  ];
  const EXAM_SUBJECTS = EXAM_DAYS.reduce((a, x) => a.concat(x.slots.reduce((b, s) => b.concat(s.subjs), [])), []);
  const NON_EXAM = ['법과사회'];   // 앱에 학습 자료가 있지만 이번 시험 응시 과목은 아님 (지구과학은 앱 자료 자체가 없음)
  // 집중플랜·치트시트는 앱에 이미 있는 6과목 학습자료를 기준으로 유지한다.
  const APP_STUDY_SUBJECTS = EXAM_SUBJECTS.slice();
  const OFFICIAL_SCOPE_SUBJECTS = Array.from(new Set(
    EXAM_SCOPE.days.flatMap(day => day.slots.flatMap(slot => slot.subjects.map(subject => subject.name)))
  ));
  const DAY0 = (dt) => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
  const parseD = (s) => new Date(s + 'T00:00:00');
  function examInfo() {
    const today = DAY0(new Date());
    const first = parseD(EXAM_DAYS[0].d), last = parseD(EXAM_DAYS[EXAM_DAYS.length - 1].d);
    const days = Math.round((first - today) / 86400000);
    let label, phase;
    if (days > 0) { label = 'D-' + days; phase = 'before'; }
    else if (today >= first && today <= last) { label = 'D-DAY'; phase = 'exam'; }
    else { label = 'D+' + Math.round((today - last) / 86400000); phase = 'after'; }
    const todayIdx = EXAM_DAYS.findIndex(x => x.d === `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`);
    // 다음(또는 오늘) 시험 과목 — 날짜만 보지 않고 교시 시각까지 본다.
    // 12/08 저녁처럼 오늘 시험이 이미 끝난 경우, 지난 시험을 '다음 시험'으로 남기지 않는다.
    const PT = { 1: '09:10', 2: '10:30', 3: '11:50' }, DUR = 50;
    const nowT = new Date();
    let next = null, nextDay = null;
    for (const day of EXAM_DAYS) {
      for (const s of day.slots) {
        const hm = (PT[s.p] || '09:00').split(':').map(Number);
        const st = parseD(day.d); st.setHours(hm[0], hm[1], 0, 0);
        if (st.getTime() + DUR * 60000 > nowT.getTime()) { next = s; nextDay = day; break; }
      }
      if (next) break;
    }
    if (!next) { next = EXAM_DAYS[EXAM_DAYS.length - 1].slots[EXAM_DAYS[EXAM_DAYS.length - 1].slots.length - 1]; nextDay = EXAM_DAYS[EXAM_DAYS.length - 1]; }
    return { today, first, last, days, label, phase, todayIdx, next, nextDay };
  }
  function nextExamText() {
    const I = examInfo();
    return `${I.nextDay.lab} ${I.next.p}교시 ${I.next.subjs.join(' · ')}`;
  }

  /* ---------- 날짜 기준 집중 플랜 (오늘 접속 날짜로 D-2·D-1·D-Day가 자동 계산) ----------
     체크는 이 브라우저에 저장(localStorage 키 d3plan 유지 — 예전 체크와 호환). */
  const PLAN_SRC = [
    {
      key: 'd2', date: '2026-12-05', tag: '토 · 1일차 과목 먼저', focus: '독서와작문 · 물리학',
      tasks: [
        { s: '독서와작문 4·5·6단원(134~221쪽) + 학습지 5단원', t: '강의 21개 · AI 해설로 단원 구조 잡기', min: 80, go: '#/course/독서와작문' },
        { s: '독서와작문 선생님 코멘트 · 출제 유추', t: '시험 신호 12건 + 유추 랭킹 확인', min: 25, go: '#/comments' },
        { s: '물리학 2-1-3 축전기 ~ 3-2-3 시간 팽창', t: '16강의 · 공식·그래프 위주', min: 90, go: '#/course/물리학' },
        { s: '독서와작문 실전 20문항 · 40분', t: 'OMR로 풀고 오답 노트까지', min: 50, go: '#/mock' },
        { s: '물리학 실전 20문항 · 40분', t: '틀린 문항은 시각 힌트로 복기', min: 50, go: '#/mock' },
        { s: '내일 과목 30분 예고편 — 정치 Ⅰ~Ⅲ 훑기', t: '단원 제목과 코멘트만 눈에 익히기', min: 30, go: '#/course/정치' },
      ],
    },
    {
      key: 'd1', date: '2026-12-06', tag: '일 · 2·3일차 과목 몰아보기', focus: '정치 · 영어Ⅱ · 생명과학 · 미적분Ⅰ',
      tasks: [
        { s: '정치 Ⅰ~Ⅲ (NGO 단원 제외)', t: '16강의 · 코멘트 30건', min: 70, go: '#/course/정치' },
        { s: '영어Ⅱ Lesson 3·4 + 10월 모의고사', t: '19강의 · 지문 구조 표시', min: 80, go: '#/course/영어Ⅱ' },
        { s: '생명과학 120~199쪽', t: '13강의 · 그림·표 중심', min: 70, go: '#/course/생명과학' },
        { s: '미적분Ⅰ Ⅱ-03 ~ Ⅲ 적분(87~159쪽)', t: '13강의 · 계산 실수 점검', min: 70, go: '#/course/미적분Ⅰ' },
        { s: '정치·영어Ⅱ·생명과학·미적분Ⅰ 실전 각 20문항', t: '80문항 · 과목별 40분', min: 160, go: '#/mock' },
        { s: '오답 노트 전체 다시 풀기', t: '모의고사 오답만 모아 재시험', min: 40, go: '#/mock' },
        { s: '치트시트 6과목 10분씩', t: '10분 타이머로 한 과목씩', min: 60, go: '#/cheat' },
        { s: '시험 직전 체크리스트 · 1일차 준비물', t: '준비물·당일 규정 확인', min: 10, tool: 'checklist' },
      ],
    },
    {
      key: 'x07', date: '2026-12-07', tag: '시험 1일차', focus: '독서와작문 · 물리학',
      tasks: [
        { s: '독서와작문 치트시트 10분', t: '시험 직전 마지막 요약', min: 10, go: '#/cheat' },
        { s: '물리학 공식·그래프 한 장', t: '축전기~상대성 공식만', min: 10, go: '#/cheat' },
      ],
    },
    {
      key: 'x08', date: '2026-12-08', tag: '시험 2일차', focus: '정치 · 영어Ⅱ',
      tasks: [
        { s: '정치 헌법·정부형태·국회 3권한', t: '코멘트에서 짚은 함정만', min: 10, go: '#/cheat' },
        { s: '영어Ⅱ 어법·빈칸 핵심', t: 'Lesson 3·4 요약', min: 10, go: '#/cheat' },
      ],
    },
    {
      key: 'x09', date: '2026-12-09', tag: '시험 3일차', focus: '생명과학 · 미적분Ⅰ',
      tasks: [
        { s: '생명과학 유전·분류·발생', t: '그림·표 중심 10분', min: 10, go: '#/cheat' },
        { s: '미적분Ⅰ 정적분·넓이 공식', t: '계산 실수 점검', min: 10, go: '#/cheat' },
      ],
    },
  ];
  function planDayOf(dateStr) {
    const x = parseD(dateStr);
    const I = examInfo();
    const dd = Math.round((I.first - x) / 86400000);
    const tag = dd > 0 ? 'D-' + dd : dd === 0 ? 'D-DAY' : 'D+' + (-dd);
    return { dd, lab: `${tag} · ${x.getMonth() + 1}/${pad(x.getDate())} (${WD[x.getDay()]})` };
  }
  function planDays() {
    const I = examInfo();
    const all = PLAN_SRC.map(p => Object.assign({}, p, planDayOf(p.date), { d: parseD(p.date) }));
    if (I.phase === 'before') return all.filter(p => p.dd > 0 && p.d >= I.today);
    if (I.phase === 'exam') return all.filter(p => p.d.getTime() === I.today.getTime());
    return [];
  }
  function planTitle() {
    const I = examInfo();
    if (I.phase === 'before') return I.days >= 2 ? 'D-' + I.days + ' 주말 집중 플랜' : 'D-1 마지막 정리 플랜';
    if (I.phase === 'exam') return '시험 기간 당일 플랜';
    return '시험 종료 — 오답 복기';
  }
  function planCounts() {
    const days = planDays();
    return { done: days.reduce((n, d) => n + d.tasks.filter(t => planOn(d.key + '|' + t.s)).length, 0), all: days.reduce((n, d) => n + d.tasks.length, 0) };
  }
  const planOn = (k) => !!(store.get('d3plan', {})[k]);

  /* ---------- 30기능 목록 ---------- */
  const FEATURES = [
    { g: '시간·계획', i: 'clock', t: examInfo().label + ' 집중 모드', d: '오늘부터 시험 전날까지 날짜별 플랜·다음 시험', go: '#/d3' },
    { g: '시간·계획', i: 'cards', t: '시험 시간표 · 당일 규정', d: '12/07~12/09 교시별 과목과 리마인더', go: '#/d3' },
    { g: '시간·계획', i: 'plan', t: planTitle() + ' 체크', d: planDays().map(p => p.lab.split(' · ')[0]).join(' · ') + ' 할 일 진행률', tool: 'plan3' },
    { g: '시간·계획', i: 'planner', t: '주별 캘린더 그리드', d: '10/19~12/03 수업·기록을 시간표로', go: '#/calendar' },
    { g: '읽기', i: 'play', t: '강의 플레이어 8탭', d: '요약·AI 해설·포인트·앱·퀴즈·원문·링크', go: '#/courses' },
    { g: '읽기', i: 'layers', t: '내장 학습앱 ' + SAPPS.length + '개', d: '수업 1개 = 앱 1개(카드·빈칸·대조·재조립)', go: '#/apps' },
    { g: '읽기', i: 'quote', t: '선생님 코멘트 ' + CM.comments.length + '건', d: '시험 신호만 골라 정제문·원문으로', go: '#/comments' },
    { g: '읽기', i: 'target', t: '출제 유추 랭킹', d: '코멘트·해설을 종합한 예상 포인트 확률순', tool: 'forecast' },
    { g: '읽기', i: 'archive', t: '날짜 블록 아카이브', d: '수업이 있던 날을 날짜별로', go: '#/archive' },
    { g: '읽기', i: 'search', t: '통합 검색', d: '기록·카드·강의·코멘트를 한 번에', tool: 'search' },
    { g: '읽기', i: 'progress', t: '회독 카운터', d: '강의별 읽은 횟수를 세어 과목별 회독', tool: 'rounds' },
    { g: '읽기', i: 'star', t: '북마크', d: '다시 볼 강의를 모아 두기', tool: 'progress' },
    { g: '읽기', i: 'highlight', t: '형광펜', d: 'AI 해설·요약 문단에 밑줄 저장 — 플레이어에서 켜기', go: '#/courses' },
    { g: '읽기', i: 'prefs', t: '읽기 설정', d: '글꼴·글자 크기·행간·단 수 조절', tool: 'prefs' },
    { g: '암기', i: 'mask', t: '암기 가림막', d: '답을 가리고 먼저 떠올리기', tool: 'mask' },
    { g: '암기', i: 'cards', t: '플래시카드', d: '과목별 카드 뒤집기', tool: 'flash' },
    { g: '암기', i: 'compare', t: '비교표', d: '헷갈리는 개념 22쌍 나란히', tool: 'compare' },
    { g: '암기', i: 'alert', t: '오개념 방어', d: '자주 틀리는 함정 문장', tool: 'guard' },
    { g: '암기', i: 'quiz', t: '랜덤 퀴즈', d: '전 과목 무작위 10문항', tool: 'quiz' },
    { g: '실전', i: 'ox', t: 'OX 퀴즈', d: '함정 문장으로 만든 O/X 20문항', tool: 'ox' },
    { g: '실전', i: 'pen', t: '서술형 연습', d: '12문항 · 모범답안 공개', tool: 'essay' },
    { g: '실전', i: 'kw', t: '서술형 키워드 체크', d: '내 답에 들어간 키워드와 빠진 키워드', tool: 'kw' },
    { g: '실전', i: 'ox', t: '실전 OMR ' + MOCK_ALL.length + '문항', d: '5지선다 · 자동 채점 · 문항별 해설', go: '#/mock' },
    { g: '실전', i: 'cards', t: '왼쪽 OMR 응답표', d: '전체 문항 번호·응답·표시·채점 상태', go: '#/mock' },
    { g: '실전', i: 'timer', t: '시험 타이머 40분', d: '과목별 40분 · 초과 표시', go: '#/mock' },
    { g: '실전', i: 'target', t: '문항 시각 힌트', d: '답을 글로 주지 않는 개념 구조 도식', go: '#/mock' },
    { g: '실전', i: 'wrong', t: '오답 노트', d: '틀린 문항만 모아 재시험', go: '#/mock' },
    { g: '집중', i: 'timer', t: '포모도로 타이머', d: '25분 집중 · 5분 휴식', tool: 'timer' },
    { g: '집중', i: 'cards', t: '10분 치트시트', d: '7과목 초압축 요약 + 타이머', go: '#/cheat' },
    { g: '집중', i: 'plan', t: '시험 직전 체크리스트', d: '준비물·당일 규정·마지막 확인', tool: 'checklist' },
  ];
  const FH_GROUPS = ['시간·계획', '읽기', '암기', '실전', '집중'];

  /* ---------- 체크리스트(시험 직전) ---------- */
  const CHECK_ITEMS = [
    { k: 'c1', t: '수험표·학생증 챙기기', d: '학교에서 요구하는 신분 확인물 — 공지 확인' },
    { k: 'c2', t: '컴퓨터용 사인펜 · 흑색 연필 · 지우개', d: 'OMR 마킹 도구. 사인펜이 마르기 전에 접지 않기' },
    { k: 'c3', t: '휴대전화·스마트워치 전원 끄고 가방에', d: '시험 중 소지 시 부정행위로 처리될 수 있음' },
    { k: 'c4', t: '답안지 수험번호·성명 기재 확인', d: '첫 장과 OMR 모두. 오기재는 0점 처리 위험' },
    { k: 'c5', t: '시험 시작 10분 전 입실', d: '입실 시각은 학교 공지 확인 — 여기 값은 일반적 안내' },
    { k: 'c6', t: '과목별 범위·교시 다시 확인', d: '12/07 독서와작문·물리학 / 12/08 정치·법과사회·영어Ⅱ / 12/09 생명과학·미적분Ⅰ' },
    { k: 'c7', t: '오답 노트 10문항만 훑기', d: '새 문제보다 이미 틀린 것' },
    { k: 'c8', t: '치트시트 10분 · 물 마시기', d: '시험 직전 과목 하나만' },
    { k: 'c9', t: '시험 중 질문은 손 들고 감독관에게', d: '옆 사람에게 묻지 않기' },
    { k: 'c10', t: '종료 후 답안지 넘김·마킹 누락 확인', d: '마킹 누락·이중 마킹 점검' },
  ];
  const isD3 = (k) => !!(store.get('check', {})[k]);

  /* ---------- 읽기 설정 ---------- */
  /* v96 — 읽기 설정의 기본 글꼴도 둥근체(NanumSquareRound). 고딕·명조·모노는 선택지로 남긴다. */
  const PREF = Object.assign({ font: 'round', size: 15, lh: 1.8, cols: 1 }, store.get('pref', {}) || {});
  const PREF_FONT = {
    round: '"NanumSquareRound","Apple SD Gothic Neo","Malgun Gothic",Pretendard,sans-serif',
    sans: '-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",Pretendard,sans-serif',
    serif: 'Georgia,"Nanum Myeongjo","AppleMyungjo",Batang,serif',
    mono: 'ui-monospace,SFMono-Regular,Consolas,"D2Coding",monospace',
  };
  function applyPref() {
    const r = document.documentElement.style;
    document.documentElement.setAttribute('data-read-pref', PREF.cols > 1 ? 'cols' : '1');
    r.setProperty('--read-font', PREF_FONT[PREF.font] || PREF_FONT.round);
    r.setProperty('--read-size', PREF.size + 'px');
    r.setProperty('--read-lh', String(PREF.lh));
    r.setProperty('--read-cols', String(PREF.cols));
  }
  /* ---------- 형광펜 ---------- */
  const hlGet = (id) => (store.get('hl', {})[id] || []);
  const hlHas = (id, k) => hlGet(id).includes(k);
  function hlToggle(id, k) {
    const all = store.get('hl', {});
    const arr = all[id] || [];
    const i = arr.indexOf(k);
    if (i >= 0) arr.splice(i, 1); else arr.push(k);
    if (arr.length) all[id] = arr; else delete all[id];
    store.set('hl', all);
  }
  const hlCount = () => Object.values(store.get('hl', {})).reduce((n, a) => n + a.length, 0);
  /* ---------- 회독 ---------- */
  const roundsOf = (id) => +(store.get('rounds', {})[id] || 0);
  function roundAdd(id, d) {
    const all = store.get('rounds', {});
    all[id] = Math.max(0, Math.min(20, (+all[id] || 0) + d));
    if (!all[id]) delete all[id];
    store.set('rounds', all);
  }
  const roundTotal = () => Object.values(store.get('rounds', {})).reduce((n, v) => n + v, 0);

  /* ---------- D-2 바 (모든 화면 상단 · 라벨은 오늘 날짜로 자동 계산) ---------- */
  function d3Bar() {
    const I = examInfo();
    const pc = planCounts();
    return `<div class="d3bar"><div class="wrap d3bar-in">
      <span class="dd"><i></i>${esc(I.label)}</span>
      <span>다음 시험 <b>${esc(nextExamText())}</b></span>
      <span class="sp"></span>
      <span class="m-hide">${esc(planTitle())} <b>${pc.done}/${pc.all}</b></span>
      <span class="sp"></span>
      <span class="m-hide">회독 <b>${roundTotal()}</b>회 · 형광펜 <b>${hlCount()}</b></span>
      ${typeof d3BarExtra === 'function' ? d3BarExtra() : ''}<a href="#/d3">${esc(I.label)} 집중 모드 ${ic('arrowR')}</a>
    </div></div>`;
  }

  /* ---------- D-2 집중 모드 화면 ---------- */
  function d3View() {
    const I = examInfo();
    const days = planDays();
    const pc = planCounts();
    const readN = ALL_LEC.filter(l => state.read.has(l.id)).length;
    const mockP = MOCK_ALL.length;
    const todayPlan = days.find(d => d.d.getTime() === I.today.getTime());
    const firstPlan = todayPlan || days[0] || PLAN_SRC[0];
    return `${chrome('#/d3')}
    <main class="wrap">
      <section class="d3hero">
        <div class="d3hero-grid">
          <div class="d3-count">
            <span class="eyebrow">2026 2학기 2차고사 · 태인고등학교 2학년 2학기</span>
            <div class="dnum">${esc(I.label)}<em>${I.phase === 'before' ? '첫 시험까지' : I.phase === 'exam' ? '시험 기간' : '시험 종료'}</em></div>
            <div class="dnext">${I.phase === 'before' ? '다음' : I.phase === 'exam' ? '오늘' : '마지막'} 시험 <b>${esc(nextExamText())}</b></div>
            <div class="dclock">
              <span>강의 <b>${readN}/${ALL_LEC.length}</b> 읽음</span>
              <span>실전 <b>${mockP}</b>문항</span>
              <span>플랜 <b>${pc.done}/${pc.all}</b></span>
              <span>회독 <b>${roundTotal()}</b>회</span>
            </div>
            <div class="dbar"><i style="width:${pct(pc.done, pc.all)}%"></i></div>
            <div class="small">${I.phase === 'before' ? '오늘 먼저' : '오늘 시험'}: <b>${esc(firstPlan.focus)}</b> — ${I.phase === 'before' ? '첫 시험 과목부터. 토·일 핵심 과목만 남겼습니다.' : '시험 직전 10분 요약만 확인하세요.'}</div>
            <div class="row" style="margin-top:4px">
              <a class="btn btn-pri btn-sm" href="#/mock">실전 20문항 · 40분</a>
              <a class="btn btn-sm" href="#/cheat">10분 치트시트</a>
              <button class="btn btn-sm" data-tool="plan3">${esc(planTitle())} 체크</button>
            </div>
            <div class="d3-today">
              <b>${todayPlan ? '오늘 먼저 할 3가지' : '다음 날 먼저 할 3가지'}</b>
              ${firstPlan.tasks.slice(0, 3).map((t, i) => `<div class="d3-t"><span class="no">${i + 1}</span><span>${esc(t.s)}<em>${t.min}분</em></span>${t.go ? `<a href="${esc(t.go)}">열기 →</a>` : `<button data-tool="${esc(t.tool || 'checklist')}">열기 →</button>`}</div>`).join('')}
            </div>
          </div>
          ${examTableHTML(I)}
        </div>
      </section>

      ${typeof edD3Strip === 'function' ? edD3Strip() : ''}<section class="sec">
        <div class="sec-hd"><div><h2>${esc(planTitle())}</h2>
          <p>${I.phase === 'before' ? '토요일은 1일차 과목(독서·물리), 일요일은 2·3일차 과목(정치·영어·생명·미적분)을 몰아 봅니다. 체크는 이 브라우저에 저장되고, 시간은 권장치입니다.' : '시험 당일에는 그날 과목의 10분 요약만 봅니다.'}</p></div>
          <span class="chip">${pc.done}/${pc.all} 완료</span></div>
        ${days.length ? `<div class="d3cols">
          ${days.map(d => {
      const dn = d.tasks.filter(t => planOn(d.key + '|' + t.s)).length;
      const isToday = d.d.getTime() === I.today.getTime();
      return `<div class="d3day ${isToday ? 'now' : ''}">
              <div class="d3day-hd"><b>${esc(d.lab)}</b><span class="tag">${isToday ? '오늘' : d.tag}</span></div>
              <div class="small muted">${esc(d.focus)} · ${dn}/${d.tasks.length} 완료</div>
              ${d.tasks.map(t => {
        const k = d.key + '|' + t.s;
        const on = planOn(k);
        return `<label class="d3task ${on ? 'done' : ''}">
                  <input type="checkbox" data-plan="${esc(k)}" ${on ? 'checked' : ''}>
                  <span><b>${esc(t.s)}</b><em>${esc(t.t)} · ${t.min}분</em></span>
                </label>`;
      }).join('')}
            </div>`;
    }).join('')}
        </div>` : `<div class="note">시험이 끝났습니다. 오답 노트와 AI 해설로 복기하세요. <a href="#/mock">오답 노트 열기 →</a></div>`}
      </section>

      <section class="sec" id="rules">
        <div class="sec-hd"><div><h2>시험 당일 규정 · 리마인더</h2>
          <p>일반적인 고사 안내를 정리한 것입니다. 입실 시각 등 학교별 값은 <b>공지 확인</b>이 필요해 ‘미확인’으로 표시했습니다.</p></div>
          <button class="btn btn-sm" data-tool="checklist">체크리스트 열기</button></div>
        <div class="grid g-2">
          <div class="pl-card"><h4>준비물</h4><div class="focus-list">
            <div class="fi">수험표·학생증 <span class="badge mk">미확인</span> — 학교 공지 확인</div>
            <div class="fi">컴퓨터용 사인펜 · 흑색 연필 · 지우개</div>
            <div class="fi">휴대전화·스마트워치 전원 끄고 가방에</div>
            <div class="fi">물·간식은 감독관 안내에 따라</div>
          </div></div>
          <div class="pl-card"><h4>당일 흐름</h4><div class="focus-list">
            <div class="fi">입실 <b>시험 시작 10분 전</b> <span class="badge mk">미확인</span> — 학교 공지 확인</div>
            <div class="fi">답안지 수험번호·성명 먼저 기재</div>
            <div class="fi">OMR 마킹 누락·이중 마킹 점검</div>
            <div class="fi">시험 중 질문은 손 들고 감독관에게</div>
          </div></div>
        </div>
        <div class="note" style="margin-top:16px">
          <b>앱 제작 샘플 · 학교 공식 발행 아님.</b> 시험 날짜·교시·시간·범위는 학교 공지를 기준으로 정리했습니다. 응시 6과목(물리학·정치)이고 지구과학·법과사회는 응시하지 않습니다 — 시간표 원문 표기는 <a href="#/scope">공식 시험범위</a>에 그대로 두었습니다. 입실·준비물은 학교 공지·담임 안내를 우선하세요.
        </div>
      </section>
    </main>${footer()}`;
  }

  function examTableHTML(I) {
    return `<div class="tt">
      <div class="tt-hd"><b>2차고사 시간표</b><span class="chip">12/07 ~ 12/09 · 응시 ${EXAM_SUBJECTS.length}과목</span></div>
      ${EXAM_DAYS.map(day => {
      const isToday = I.todayIdx >= 0 && EXAM_DAYS[I.todayIdx] === day;
      return `<div class="tt-day">
          <div class="tt-d"><b>${esc(day.lab)}</b><span>${esc(day.note)}</span>${isToday ? '<span class="today">오늘</span>' : ''}</div>
          ${day.slots.map(sl => `<div class="tt-row"><span class="p">${sl.p}교시</span>
            <span class="tt-sub">${sl.subjs.map(sj => `<a href="#/course/${encodeURIComponent(sj)}" style="--g:${G[sj] || 'var(--acc)'}"><i></i>${esc(sj)}</a>`).join('')}<small class="scope-time">${esc(sl.time)}${sl.alt ? ' · 원문 표기 ' + esc(sl.label) + '(' + esc(sl.alt) + ' 미응시)' : ''}</small></span></div>`).join('')}
        </div>`;
    }).join('')}
      <div class="small muted">교시·시간은 학교 공식 시간표, 범위는 공식 시험범위 PDF 기준입니다. 응시 6과목은 2026-12-01 확정(지구과학·법과사회 미응시)이고, 시간표 원문의 ‘물리학/지구과학’·‘정치/법과사회’ 표기는 <a href="#/scope">날짜별 범위와 공식 출처</a>에 그대로 두었습니다.</div>
    </div>`;
  }
  function toolD3Plan() {
    const days = planDays();
    const pc = planCounts();
    if (!days.length) return '<div class="empty">시험이 끝났습니다. 오답 노트로 복기하세요.</div>';
    return `<div class="small muted" style="margin-bottom:12px">${esc(planTitle())} ${pc.done}/${pc.all} 완료 · 체크하면 앱 전체 상단 ${esc(examInfo().label)} 바에 반영됩니다.</div>
      ${days.map(d => `<div class="d3day" style="margin-bottom:12px">
        <div class="d3day-hd"><b>${esc(d.lab)}</b><span class="tag">${esc(d.focus)}</span></div>
        ${d.tasks.map(t => { const k = d.key + '|' + t.s; const on = planOn(k); return `<label class="d3task ${on ? 'done' : ''}"><input type="checkbox" data-plan="${esc(k)}" ${on ? 'checked' : ''}><span><b>${esc(t.s)}</b><em>${esc(t.t)} · ${t.min}분</em></span></label>`; }).join('')}
      </div>`).join('')}`;
  }

  /* ---------- 30기능 허브 ---------- */
  function hubView() {
    const n = FEATURES.length;
    const stats = [
      [ALL_LEC.length, '강의(전사본)'],
      [SAPPS.length, '내장 학습앱'],
      [CM.comments.length, '선생님 코멘트'],
      [MOCK_ALL.length, '실전 문항'],
    ];
    return `${chrome('#/hub')}
    <main class="wrap">
      <section class="course-head">
        <span class="eyebrow">기능 허브 · ${n}가지</span>
        <h1 class="course-title">공부 기능 ${n}가지</h1>
        <p class="lead muted" style="margin-top:8px;font-size:12px">읽기·암기·실전·집중. 카드를 누르면 열리고, 체크·진도·형광펜은 브라우저에 저장됩니다.</p>
        <div class="fh-stat">${stats.map(([v, l]) => `<div><b>${nf(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>
      </section>
      ${FH_GROUPS.map(g => {
      const list = FEATURES.filter(f => f.g === g);
      return `<div class="fh-group"><h2>${esc(g)}</h2><span>${list.length}가지</span></div>
        <div class="fh-grid">
          ${list.map(f => {
        const idx = FEATURES.indexOf(f) + 1;
        const attrs = f.go ? `href="${esc(f.go)}"` : `data-tool="${esc(f.tool)}"`;
        const tag = f.go ? 'a' : 'button';
        return `<${tag} class="fh-card" ${attrs}>
              <span class="n">${pad(idx)}</span><span class="ic">${ic(f.i)}</span>
              <b>${esc(f.t)}</b><span class="d">${esc(f.d)}</span>
              <span class="go">${f.go ? '열기' : '도구'} ${ic('arrowR')}</span>
            </${tag}>`;
      }).join('')}
        </div>`;
    }).join('')}
      <div class="note" style="margin-top:24px">이 앱은 학생이 공부하려고 만든 도구입니다. 학교 공식 발행물이 아니며, 시험 일정은 저장소에서 확인된 값만 사용합니다.</div>
    </main>${footer()}`;
  }

  /* ---------- 도구: 회독 카운터 ---------- */
  let roundSubj = ORDER[0];
  function toolRounds(subj) {
    const s = subj && LEC_BY_SUBJ[subj] ? subj : roundSubj;
    roundSubj = s;
    const list = LEC_BY_SUBJ[s] || [];
    const tot = list.reduce((n, l) => n + roundsOf(l.id), 0);
    const chs = (COURSE.find(c => c.subj === s) || { chapters: [] }).chapters;
    return `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">${ORDER.map(x => `<button class="chip" data-rounds-subj="${esc(x)}" style="${x === s ? 'background:' + G[x] + ';color:#fff;border-color:transparent' : ''}">${esc(x)}</button>`).join('')}</div>
      <div class="small muted" style="margin-bottom:12px">${esc(s)} · ${chs.length}단원 · ${list.length}강의 · 총 <b>${tot}</b>회독</div>
      ${chs.map(ch => {
      const chTot = ch.lectures.reduce((n, l) => n + roundsOf(l.id), 0);
      return `<div class="round-ch"><div class="round-ch-hd"><b>${esc(ch.unit || ch.title)}</b><span>${ch.lectures.filter(l => roundsOf(l.id) > 0).length}/${ch.lectures.length}강의 · ${chTot}회독</span></div>
        ${ch.lectures.map(l => {
        const n = roundsOf(l.id);
        return `<div class="round-row">
            <div class="t"><b>${esc(l.title)}</b><span>${dLabel(l.date).mm}/${dLabel(l.date).dd} · ${l.period}교시</span></div>
            <div class="round-ctl">
              <button data-round="${esc(l.id)}" data-d="-1" aria-label="회독 줄이기">−</button>
              <b>${n}</b>
              <button data-round="${esc(l.id)}" data-d="1" aria-label="회독 늘리기">+</button>
            </div>
            <button class="btn btn-sm" data-lect="${esc(l.id)}">열기</button>
          </div>`;
      }).join('')}
      </div>`;
    }).join('')}`;
  }

  /* ---------- 도구: OX 퀴즈 ---------- */
  function oxBank() {
    const out = [];
    ORDER.forEach(s => {
      ((PRO_SUB[s] || {}).quiz || []).forEach(q => {
        if (q.type === 'ox') out.push({ subj: s, q: q.q, a: !!q.a, why: q.why || '기존 OX 문항' });
      });
    });
    // v130 — AI 해설의 ‘함정’ 문장은 대부분 “이렇게 하면 틀린다”는 올바른 조언이라 a:false로 내면
    //   맞는 문장을 X로 채점한다. 틀린 행동을 지적하는 어미가 분명한 문장만 O로 내고,
    //   판정 근거가 없는 문장은 문제로 쓰지 않는다.
    const TRAP_CUE = /안 된다|말 것|틀린다|아니다|오답|감점|위반|넣기|착각|뒤집|혼동|헷갈|확대 해석|단정하면|주의/;
    ORDER.forEach(s => {
      const notes = Object.entries(AINOTE || {}).filter(([id]) => (T[id] || {}).subject === s);
      notes.forEach(([id, n]) => (n.traps || []).forEach(tr => {
        if (!TRAP_CUE.test(tr)) return;
        out.push({ subj: s, q: tr, a: true, why: 'AI 해설 ‘함정’ 안내 — 문장 자체는 맞는 지적입니다. ' + (n.line || '') });
      }));
    });
    ORDER.forEach(s => ((EXTRA.guard || {}).mis || []).forEach(m => { if (m.s === s) out.push({ subj: s, q: m.t, a: false, why: m.why }); }));
    return out;
  }
  const OX_BANK = oxBank();
  const oxState = { list: [], i: 0, picked: [], filter: '전체' };
  function oxNew(subj) {
    const pool = OX_BANK.filter(o => subj === '전체' || o.subj === subj);
    oxState.list = pool.slice().sort(() => Math.random() - .5).slice(0, 20);
    oxState.picked = [];
    oxState.filter = subj;
  }
  function toolOX(subj) {
    const s = subj || oxState.filter || '전체';
    if (!oxState.list.length || oxState.filter !== s) oxNew(s);
    const right = oxState.list.reduce((n, o, i) => n + (oxState.picked[i] === o.a ? 1 : 0), 0);
    const done = oxState.picked.filter(x => x !== undefined).length;
    return `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
        ${['전체', ...ORDER].map(x => `<button class="chip" data-ox-subj="${esc(x)}" style="${x === s ? 'background:var(--acc);color:#fff;border-color:transparent' : ''}">${esc(x)}</button>`).join('')}
      </div>
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px"><span class="small muted">${oxState.list.length}문항 · O/X로 답하고 바로 해설</span>
        <span class="kw-score">정답 <b>${right}</b> / ${done || 0}</span>
        <button class="btn btn-sm" data-ox-new="1" style="margin-left:auto">새 20문항</button></div>
      <div class="ox-q">
      ${oxState.list.map((o, i) => {
      const pick = oxState.picked[i];
      const answered = pick !== undefined;
      const ok = answered && pick === o.a;
      return `<div class="ox-card ${answered ? 'done' : ''}" data-ox-card="${i}">
          <div class="qtag"><span class="badge">${i + 1}</span><span class="chip">${esc(o.subj)}</span>${answered ? `<span class="badge ${ok ? 'ok' : 'miss'}">${ok ? '정답' : '오답'}</span>` : ''}</div>
          <div class="q">${esc(o.q)}</div>
          <div class="row"><button class="opt ${answered && o.a === true ? 'right' : (answered && pick === true ? 'wrong' : '')}" data-ox-pick="${i}" data-v="1">O</button>
            <button class="opt ${answered && o.a === false ? 'right' : (answered && pick === false ? 'wrong' : '')}" data-ox-pick="${i}" data-v="0">X</button></div>
          <div class="exp"><b>${o.a ? 'O' : 'X'}</b> — ${esc(o.why || '')}</div>
        </div>`;
    }).join('')}
      </div>`;
  }

  /* ---------- 도구: 서술형 키워드 체크 ---------- */
  const kwState = { subj: '전체' };
  function toolKW(subj) {
    const s = subj || kwState.subj || '전체';
    kwState.subj = s;
    const list = (EXTRA.essay || []).filter(e => s === '전체' || e.s === s);
    return `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
        ${['전체', ...ORDER].map(x => `<button class="chip" data-kw-subj="${esc(x)}" style="${x === s ? 'background:var(--acc);color:#fff;border-color:transparent' : ''}">${esc(x)}</button>`).join('')}
      </div>
      <div class="small muted" style="margin-bottom:12px">답을 쓴 뒤 <b>내 답에 들어간 키워드</b>를 눌러 보세요. 빠진 키워드가 채점에서 감점되는 자리입니다.</div>
      ${list.length ? list.map(e => {
      const k = 'kw:' + e.id;
      const on = store.get('kw', {})[k] || [];
      const pctv = e.keys && e.keys.length ? Math.round(on.length / e.keys.length * 100) : 0;
      return `<div class="kw-item" data-kw-item="${esc(e.id)}">
          <div class="qtag"><span class="badge">${esc(e.id)}</span><span class="chip">${esc(e.s)}</span><span class="chip">${e.pts}점</span>
            <span class="kw-score">키워드 <b>${on.length}</b>/${(e.keys || []).length} · ${pctv}%</span></div>
          <div class="q">${esc(e.q)}</div>
          <div class="kw-chips">${(e.keys || []).map((kw, i) => `<button class="kw-chip ${on.includes(i) ? 'on' : ''}" data-kw="${esc(e.id)}" data-i="${i}">${esc(kw)}</button>`).join('')}</div>
          <div class="kw-miss">${(e.keys || []).filter((_, i) => !on.includes(i)).length ? '빠진 키워드: ' + (e.keys || []).filter((_, i) => !on.includes(i)).map(esc).join(', ') : '모든 키워드를 넣었습니다.'}</div>
        </div>`;
    }).join('') : '<div class="empty">해당 과목 서술형 문항이 없습니다.</div>'}`;
  }

  /* ---------- 도구: 출제 유추 랭킹 ---------- */
  let fcState = null;
  function toolForecast(subj) {
    const s = subj && CM.forecast && CM.forecast[subj] ? subj : null;
    const rows = [];
    ORDER.forEach(x => {
      const f = (CM.forecast || {})[x]; if (!f) return;
      if (s && x !== s) return;
      (f.questions || []).forEach(q => rows.push({ subj: x, p: q.p || 0, q: q.q, why: q.why }));
    });
    rows.sort((a, b) => b.p - a.p);
    return `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
        <button class="chip" data-fc-subj="" style="${!s ? 'background:var(--acc);color:#fff;border-color:transparent' : ''}">전체</button>
        ${ORDER.filter(x => (CM.forecast || {})[x]).map(x => `<button class="chip" data-fc-subj="${esc(x)}" style="${s === x ? 'background:var(--acc);color:#fff;border-color:transparent' : ''}">${esc(x)}</button>`).join('')}
      </div>
      <div class="small muted" style="margin-bottom:12px">코멘트의 직접성(출제 예고 &gt; 개념 강조)으로 매긴 확률입니다. 확률은 예측이며 확정이 아닙니다.</div>
      ${rows.map((r, i) => `<div class="cm-q-row" style="--c:${C[r.subj] || '#6366f1'}">
        <span class="cm-p">${Math.round(r.p * 100)}%</span>
        <div><b>${esc(r.q)}</b><span class="small muted">${esc(r.subj)} — ${esc(r.why || '')}</span></div>
      </div>`).join('') || '<div class="empty">데이터가 없습니다.</div>'}`;
  }

  /* ---------- 도구: 시험 직전 체크리스트 ---------- */
  function toolChecklist() {
    const done = CHECK_ITEMS.filter(c => isD3(c.k)).length;
    return `<div class="small muted" style="margin-bottom:12px">${done}/${CHECK_ITEMS.length} 확인 · 체크는 이 브라우저에 저장됩니다.</div>
      <div class="chk-list">
      ${CHECK_ITEMS.map(c => `<label class="chk-item"><input type="checkbox" data-check="${esc(c.k)}" ${isD3(c.k) ? 'checked' : ''}><div><b>${esc(c.t)}</b><span>${esc(c.d)}</span></div></label>`).join('')}
      </div>
      <div class="note" style="margin-top:12px">입실 시각·수험표처럼 학교별로 다른 값은 ‘미확인’입니다. 학교 공지·담임 안내를 우선하세요.</div>`;
  }

  /* ---------- 도구: 읽기 설정 ---------- */
  function toolPrefs() {
    const fonts = [['round', '둥근'], ['sans', '고딕'], ['serif', '명조'], ['mono', '모노']];
    const sizes = [14, 15, 17, 19];
    const lhs = [[1.6, '좁게'], [1.8, '보통'], [2.0, '넓게']];
    return `<div class="pref-grid">
      <div class="pref-row"><b>글꼴</b><div class="seg">${fonts.map(([k, l]) => `<button data-pref-font="${k}" class="${PREF.font === k ? 'on' : ''}" style="font-family:${PREF_FONT[k]}">${l}</button>`).join('')}</div></div>
      <div class="pref-row"><b>글자 크기</b><div class="seg">${sizes.map(s => `<button data-pref-size="${s}" class="${PREF.size === s ? 'on' : ''}">${s}px</button>`).join('')}</div></div>
      <div class="pref-row"><b>행간</b><div class="seg">${lhs.map(([n, l]) => `<button data-pref-lh="${n}" class="${PREF.lh === n ? 'on' : ''}">${l}</button>`).join('')}</div></div>
      <div class="pref-row"><b>단 수</b><div class="seg">${[1, 2, 3].map(c => `<button data-pref-cols="${c}" class="${PREF.cols === c ? 'on' : ''}">${c}단</button>`).join('')}</div></div>
    </div>
    <div class="pl-card" style="margin-top:16px"><h4>이 설정이 적용되는 곳</h4>
      <div class="readable" style="font-size:var(--read-size,15px);line-height:var(--read-lh,1.8);font-family:var(--read-font,sans-serif)">
        <p>강의 플레이어의 AI 해설과 요약 문단, 날짜 글의 본문에 바로 적용됩니다. 지금 이 문단도 같은 설정으로 보입니다.</p>
        <p>시험 직전에는 글자를 조금 크게, 새벽 회독에는 행간을 넓게 두는 식으로 바꿔 쓰세요.</p>
      </div></div>
    <div class="pl-card" style="margin-top:12px"><h4>형광펜</h4>
      <div class="focus-list"><div class="fi">플레이어에서 <b>형광펜</b> 버튼을 켜면 AI 해설·요약 문단을 눌러 밑줄을 남길 수 있습니다.</div>
      <div class="fi">저장된 형광펜 <b>${hlCount()}</b>개 · 회독 <b>${roundTotal()}</b>회</div></div>
      <button class="btn btn-sm" data-hl-clear="1" style="margin-top:12px">형광펜 모두 지우기</button></div>`;
  }

  /* ---------- 문항 시각 힌트 (글자로 답을 주지 않는 개념 구조 도식) ---------- */
  function tokensOf(s) {
    return String(s || '').replace(/[^\uAC00-\uD7A3A-Za-z0-9]+/g, ' ').split(' ').filter(w => w.length >= 2);
  }
  function hintConcepts(q) {
    const g = CONCEPT(q.subj);
    const cs = (g && g.concepts) || [];
    const hay = tokensOf((q.unit || '') + ' ' + (q.q || ''));
    const scored = cs.map(c => {
      const t = tokensOf(c.title + ' ' + (c.summary || '').slice(0, 120));
      let s = 0; hay.forEach(w => { if (t.includes(w)) s += 2; if (c.title.includes(w)) s += 2; });
      return { c, s };
    });
    scored.sort((a, b) => b.s - a.s);
    return scored.slice(0, 5).map(x => x.c);
  }
  function hintSVG(q) {
    const cs = hintConcepts(q);
    const col = C[q.subj] || '#8b5cf6';
    const W = 540, H = 320, cx = 270, cy = 150;
    const pos = [[96, 62], [440, 66], [88, 236], [446, 238], [270, 286]];
    const label = (t, n) => esc(String(t || '').slice(0, n));
    const axes = /함수|그래프|미분|적분|극대|극소|기울기|속도|가속|전기|회로|전류/.test(q.q || '');
    const nodes = cs.map((c, i) => {
      const [x, y] = pos[i];
      return `<g><line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="${col}" stroke-opacity=".45" stroke-width="1.4" stroke-dasharray="4 5"/>
        <circle cx="${x}" cy="${y}" r="${i === 0 ? 13 : 9}" fill="${i === 0 ? col : 'none'}" fill-opacity="${i === 0 ? .35 : 0}" stroke="${col}" stroke-opacity="${i === 0 ? .95 : .5}" stroke-width="1.6"/>
        ${i === 0 ? `<circle cx="${x}" cy="${y}" r="24" fill="none" stroke="${col}" stroke-opacity=".22" stroke-width="1"/>` : ''}
        <text x="${x}" y="${y + 30}" text-anchor="middle" font-size="11" fill="currentColor" fill-opacity=".82">${label(c.title, 12)}</text></g>`;
    }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="문항 개념 구조 도식">
      <defs><pattern id="hg${q.n}" width="26" height="26" patternUnits="userSpaceOnUse">
        <path d="M26 0H0V26" fill="none" stroke="currentColor" stroke-opacity=".07"/></pattern></defs>
      <rect width="${W}" height="${H}" fill="url(#hg${q.n})" opacity=".9"/>
      <circle cx="${cx}" cy="${cy}" r="58" fill="${col}" fill-opacity=".12"/>
      <circle cx="${cx}" cy="${cy}" r="58" fill="none" stroke="${col}" stroke-opacity=".3"/>
      <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="12.5" font-weight="700" fill="currentColor">${label(q.unit || q.subj, 14)}</text>
      <text x="${cx}" y="${cy + 14}" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".55">개념 구조</text>
      ${nodes}
      ${axes ? `<g opacity=".55"><line x1="380" y1="272" x2="510" y2="272" stroke="currentColor" stroke-width="1.2"/><line x1="392" y1="284" x2="392" y2="228" stroke="currentColor" stroke-width="1.2"/>
        <path d="M392 262 C420 262 430 236 466 240 S492 254 500 246" fill="none" stroke="${col}" stroke-width="1.8"/></g>` : ''}
    </svg>`;
  }
  function mockHintHTML() {
    const q = mock.items[mock.i]; if (!q) return '';
    return `<div class="hint-vis">${hintSVG(q)}</div>
      <div class="hint-cap">답은 적지 않습니다 — 이 문항이 속한 단원과 이어지는 개념만 보여 줍니다.</div>`;
  }
  function mockHintSheet() {
    const q = mock.items[mock.i]; if (!q) return;
    openSheet(`<div class="sheet" data-sheet><div class="sheet-in" role="dialog" aria-modal="true">
      <div class="sheet-hd"><div class="grab"></div><div class="sheet-title">
        <div class="kicker">시각 힌트 · ${esc(q.subj || '')} ${mock.i + 1}번</div><h2>${esc(q.unit || '개념 구조')}</h2>
        <div class="sub"><span class="chip">글자 없는 단서</span><span class="muted">답을 알려 주지 않습니다</span></div></div>
        <button class="icon-btn" data-close aria-label="닫기">${ic('close')}</button></div>
      <div class="sheet-bd">${mockHintHTML()}</div>
      <div class="sheet-ft"><button class="btn btn-ghost btn-sm" data-close>닫기</button></div>
    </div></div>`);
  }

  /* ---------- OMR 왼쪽 응답표 ---------- */
  function mockOMRSide() {
    const n = mock.items.length;
    const answered = mock.items.filter((_, i) => mock.answers[i] !== undefined).length;
    const flags = mock.flags ? mock.flags.size : 0;
    return `<aside class="omr-side" aria-label="OMR 응답표">
      <h4>OMR 응답표</h4>
      <div class="omr-count">응답 <b>${answered}</b> / ${n}<br>미응답 <b>${n - answered}</b> · 표시 <b>${flags}</b></div>
      <div class="omr-grid" id="mockOMR">${mockOMR()}</div>
      <div class="omr-legend">
        <span><i style="background:rgba(139,92,246,.5)"></i>응답</span>
        <span><i style="background:rgba(34,211,238,.55)"></i>현재</span>
        <span><i style="background:rgba(251,191,36,.7)"></i>표시</span>
        ${mock.done ? '<span><i style="background:rgba(45,212,191,.6)"></i>정답</span><span><i style="background:rgba(251,113,133,.6)"></i>오답</span>' : ''}
      </div>
    </aside>`;
  }
