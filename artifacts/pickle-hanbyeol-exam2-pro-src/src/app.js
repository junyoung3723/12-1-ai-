'use strict';
/* =========================================================================
   2차고사 PRO — 공통 유틸 · 데이터 · 스토어
   ========================================================================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad2 = n => String(n).padStart(2, '0');
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

const SUBJ = BASE.subjects;
const ORDER = ['독서와작문', '물리학Ⅰ', '정치', '영어Ⅱ', '생명과학', '미적분Ⅰ'];
const GVAR = { '독서와작문': 'var(--g-kor)', '물리학Ⅰ': 'var(--g-phy)', '정치': 'var(--g-pol)', '영어Ⅱ': 'var(--g-eng)', '생명과학': 'var(--g-bio)', '미적분Ⅰ': 'var(--g-calc)' };
const GCLS = { '독서와작문': 'g-kor', '물리학Ⅰ': 'g-phy', '정치': 'g-pol', '영어Ⅱ': 'g-eng', '생명과학': 'g-bio', '미적분Ⅰ': 'g-calc' };
const GCOL = { '독서와작문': ['#7c2d12', '#b45309'], '물리학Ⅰ': ['#1e3a8a', '#2563eb'], '정치': ['#3b0f7a', '#6d28d9'], '영어Ⅱ': ['#0b3b3c', '#0e7490'], '생명과학': ['#0f3d24', '#15803d'], '미적분Ⅰ': ['#6b1010', '#b91c1c'] };
const short = s => (SUBJ[s] || {}).short || '·';

/* ---- 데이터(카드·퀴즈) 평탄화 ---- */
const DECKS = {}, ALLCARDS = [], ALLQUIZ = [];
PRO.subjects.forEach(b => {
  DECKS[b.subj] = b.cards.map(c => Object.assign({ subj: b.subj }, c));
  b.cards.forEach(c => ALLCARDS.push(Object.assign({ subj: b.subj }, c)));
  b.quiz.forEach(q => ALLQUIZ.push(Object.assign({ subj: b.subj }, q)));
});
const STATS = { cards: ALLCARDS.length, quiz: ALLQUIZ.length, subjects: PRO.subjects.length };
const RECALL_BLOCKS = [['a', '답 · 정의'], ['f', '공식'], ['ex', '사례'], ['cmp', '비교·구분'], ['trap', '함정']];

/* ---- 저장소 (모든 키는 pro.v1. 아래) ---- */
const NS = 'pro.v1.';
let storeOK = true;
const store = {
  get(k, d) { try { const v = localStorage.getItem(NS + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(NS + k, JSON.stringify(v)); return true; } catch (e) { storeOK = false; toast('저장소를 쓸 수 없어 이 화면에서만 유지됩니다'); return false; } },
  del(k) { try { localStorage.removeItem(NS + k); } catch (e) { } }
};
const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };

/* ---- 토스트 ---- */
let toastTimer = null;
function toast(msg) {
  const t = $('#toast'); if (!t) return;
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 2400);
}

/* ---- 테마 ---- */
function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  const b = $('#themeBtn'); if (b) b.setAttribute('aria-pressed', String(t === 'dark'));
  store.set('theme', t);
}
(function initTheme() {
  const saved = store.get('theme', null);
  applyTheme(saved || 'dark');
})();
$('#themeBtn').addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  toast(next === 'dark' ? '다크 그라데이션 테마' : '고대비 라이트 테마');
});

/* ---- D-day ---- */
function examLeft() {
  const now = new Date(); const t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((new Date(2026, 11, 7) - t0) / 86400000);
}
(function dday() {
  const d = examLeft();
  const el = $('#dday');
  el.textContent = d > 0 ? '시험 D-' + d : (d === 0 ? '시험 1일차' : '시험 기간');
  if (d <= 7) el.classList.add('hot');
  const dates = new Set(BASE.records.map(r => r.d));
  $('#cnt').textContent = '기록 ' + BASE.records.length + '건 · ' + dates.size + '일';
})();

/* =========================================================================
   기능 레지스트리 — 12개 슬롯 (6 AI × 2)
   ========================================================================= */
const FEATURES = [
  {
    id: 'timer', no: 1, icon: '⏱', owner: 'pickle-hanbyeol', status: 'done',
    name: '직전 30분 집중 타이머 + 과목별 초압축 플래시카드',
    brief: '과목별 30·15·5분 · 진행 링 · 카드 넘기기 · 오늘 누적',
    spec: {
      goal: '시험 직전 30분을 끊어 쓰는 집중 세션. 과목을 고르면 그 과목 카드가 세션 내내 붙어 나온다.',
      req: ['과목별 30:00 / 15:00 / 5:00 선택, 시작·일시정지·리셋·+5분', 'SVG 진행 링 + 남은 시간(mono) + 완료 시 알림(WebAudio 비프)', '세션 중 플래시카드 1장씩 넘기기, 알고 있음/다시 체크', '오늘 누적 집중 시간·완료 세션·학습 카드 수를 localStorage에 유지', '새로고침해도 남은 시간이 이어지도록 endAt 저장'],
      done: ['Playwright: 시작→1초 후 남은 시간 감소, 일시정지→증가 없음, localStorage pro.v1.timer 기록 확인', '390×844·1280×800에서 가로 넘침 0'],
      hook: ['window.ProApp.registerFeature({id:"timer", ...})', 'ProApp.store / ProApp.decks / ProApp.GCOL 재사용']
    }
  },
  {
    id: 'recall', no: 2, icon: '🙈', owner: 'pickle-hanbyeol', status: 'done',
    name: '암기 가림막(블러 인출) + 실전 O/X·단답 랜덤 퀴즈',
    brief: '답·공식·사례·비교·함정 블러 → 탭 확인 · O/X·단답·4지선다 + 오답 함정 해설',
    spec: {
      goal: '답을 먼저 말해 보고 확인하는 인출 훈련과, 실전 유형(O/X·단답·4지선다) 랜덤 확인을 한 흐름으로.',
      req: ['카드의 답·공식·사례·비교·함정을 블러로 가리고 탭하면 하나씩 공개', '전체 보기/다시 가리기, 카드별 알아요/다시 저장', '퀴즈: 과목/전체 랜덤, O/X·단답·4지선다 혼합, 즉시 채점', '오답 시 “왜 틀리는가(함정)”와 핵심 키워드·관련 단원 표시', '세션 점수와 다시 풀기(오답만)'],
      done: ['Playwright: 블러 요소 탭→filter none, 퀴즈 정답/오답 피드백 표시, 점수 계산 확인', '가려진 상태에서도 aria-label로 “가려진 답” 안내'],
      hook: ['ProApp.quizBank / ProApp.cards', '기존 quiz 데이터에 type·why·trap·keys 필드만 추가하면 자동 편입']
    }
  },
  {
    id: 'search', no: 3, icon: '🔍', owner: 'manus-q', status: 'wait',
    name: '교과서·학습지·전사본 통합 검색 + 원문 딥링크 점프',
    brief: '과목·단원·키워드·날짜 실시간 필터, 결과에서 해당 교시/카드로 이동',
    spec: {
      goal: '“호수 수위” “정족수” 같은 키워드로 52건 기록·51장 카드·154개 핵심 항목을 한 번에 찾고 원문 위치로 점프.',
      req: ['검색 인덱스: records(k·t·s·d) + cards(q·a·keys·unit) + focus 항목', '입력 즉시 필터(디바운스 120ms), 과목·유형 칩 필터', '결과 클릭 시 해당 교시 시트(#날짜/교시) 또는 카드로 이동·하이라이트', '결과 없음 상태와 초성/부분일치 안내', '최근 검색어 5개 저장(pro.v1.search)'],
      done: ['“정족수”로 검색 → 정치 카드·11/17 2교시 기록이 함께 나온다', '결과 클릭 → 해당 화면으로 이동하고 대상이 flash 된다'],
      hook: ['ProApp.openCell(d,p) · ProApp.openFlash(subj, cardId)', 'BASE.records / PRO.subjects 그대로 사용']
    }
  },
  {
    id: 'compare', no: 4, icon: '⚖', owner: 'manus-q', status: 'wait',
    name: '6과목 헷갈리는 개념 1:1 비교표',
    brief: '국회 vs 행정부 vs 사법부/헌재, 정적분 넓이 vs 이동거리, 분열·발생 단계',
    spec: {
      goal: '시험에서 가장 많이 섞이는 쌍을 좌우 2열 표로 고정. 표만 보고 답이 나오게.',
      req: ['최소 12쌍: 정부 형태 3종, 국회 3권한, 탄핵 정족수, 3심제, 실재론/관계론, 카메라/워커, 양치/겉씨, 포배/낭배, 우함수/기함수, 넓이/정적분, have+p.p./동사원형, 상관접속사 수일치', '각 칸에 “시험에 나오는 판별 문장” 1개씩', '모바일에서는 세로 카드, 데스크톱에서는 2열 표', '표 인쇄·캡처 최적화(배경 인쇄)'],
      done: ['12쌍 이상, 각 쌍에 판별 문장 포함', '390px에서 가로 스크롤 없이 읽힌다'],
      hook: ['ProApp.compare(rows) 헬퍼로 렌더', '카드 데이터의 cmp 필드를 1차 소스로 사용']
    }
  },
  {
    id: 'cheat', no: 5, icon: '📐', owner: 'gemini', status: 'wait',
    name: '과목별 핵심 공식·도표·연표 1장 치트시트',
    brief: '모바일 한눈에 보기 + 인쇄/캡처 최적화',
    spec: {
      goal: '시험장 직전 10분에 보는 1장. 공식·수치·순서만 남긴다.',
      req: ['물리: C=εS/d, B 공식 3종, V=-NΔΦ/Δt, E=hf, γ 공식', '정치: 300/254+46/151/2/3/20/15일/200명 등 숫자표', '미적분: F(b)-F(a), 우/기함수, 이동거리, 최대최소 절차', '생명: 8단계·3역6계·4단계 식물·3배엽', '영어: 문법 6포인트 표', '독서: 작품·개념 대조표', 'A4 1장 인쇄 CSS(@media print)와 캡처용 카드 뷰'],
      done: ['과목별 1장, 인쇄 미리보기에서 페이지 1장', '숫자·공식 오탈자 0 (교차 검수)'],
      hook: ['ProApp.printSheet(subj) · @media print 규칙 추가']
    }
  },
  {
    id: 'planner', no: 6, icon: '📅', owner: 'gemini', status: 'wait',
    name: 'D-6 일별 역산 스터디 스케줄러',
    brief: '12/07→12/08→12/09 시험 순서 역산, 일일 필수 할당량 체크',
    spec: {
      goal: '오늘(D-6)부터 시험 전날까지 “무엇을 몇 쪽/몇 문항” 할지 날짜별로 고정.',
      req: ['12/01~12/06 × 과목 배분표(첫 시험 과목에 가중치)', '각 날짜에 단원·쪽수·문항 수·체크리스트', '하루 완료 체크 저장, 미완료는 다음 날로 이월 표시', '시험 당일 아침 “마지막 30분” 항목 1줄'],
      done: ['6일 × 6과목 배분표가 실제 범위(쪽수)와 맞는다', '체크 상태가 새로고침 후에도 유지'],
      hook: ['ProApp.plan(schedule) · 과목 scope/plan 문자열 재사용']
    }
  },
  {
    id: 'essay', no: 7, icon: '✍', owner: 'chatgpt', status: 'wait',
    name: '서술형·논술형 핵심 키워드 자가채점 연습기',
    brief: '모범 답안 필수 키워드 포함 여부 체크',
    spec: {
      goal: '서술형 답안을 쓰고, 필수 키워드가 들어갔는지 스스로 채점.',
      req: ['문항별 필수 키워드 3~5개와 모범 답안', '입력 답안에서 키워드 포함/누락 표시(정규화 비교)', '누락 키워드 안내 + 모범 답안 비교 보기', '독서·정치·생명·미적분 서술형 각 2문항 이상', '채점 결과 저장(pro.v1.essay)'],
      done: ['키워드 누락이 정확히 표시된다', '모범 답안과 내 답안을 나란히 볼 수 있다'],
      hook: ['ProApp.quizBank의 why를 모범 답안으로 재사용']
    }
  },
  {
    id: 'weak', no: 8, icon: '🎯', owner: 'chatgpt', status: 'wait',
    name: '헷갈림·오답 북마크 큐 + 취약 단원 자동 우선순위',
    brief: '틀린 문항·헷갈린 카드를 모아 취약 단원 순위 추천',
    spec: {
      goal: '틀린 것만 모아 다시 보고, 어느 단원을 먼저 볼지 순위를 매긴다.',
      req: ['퀴즈 오답·카드 “다시”를 단원 단위로 집계', '취약 단원 상위 3개와 이유(오답 수/최근성) 표시', '북마크 큐에서 바로 퀴즈·카드 재시작', '해결하면 큐에서 제거, 기록은 남김'],
      done: ['오답 3개 이상인 단원이 1순위로 올라온다', '재시작 버튼이 해당 단원만 출제한다'],
      hook: ['ProApp.store의 cards·quiz 결과 키 공유', 'ProApp.openQuiz({subject, onlyWrong:true})']
    }
  },
  {
    id: 'guard', no: 9, icon: '🛡', owner: 'claude', status: 'wait',
    name: '시험범위 밖·오개념 방어 필터 + 과목별 교차 검수 리포트',
    brief: '틀리기 쉬운 조건·예외 조항 짚기',
    spec: {
      goal: '범위 밖 자료와 흔한 오개념을 화면에서 걸러 주고, 검수 리포트를 남긴다.',
      req: ['범위 밖 표시(1~3단원, 세포분열, 혈액형, Lesson 1·2 등) 배지', '카드·퀴즈의 오개념 체크리스트(예: p형은 대전되지 않음, 대칭구간에서만 소거)', '과목별 “검수 완료” 배지와 최종 확인일', '근거 없는 단정 문구 탐지 목록'],
      done: ['범위 밖 항목이 기본 접힘 상태로 표시된다', '오개념 10개 이상 체크리스트 제공'],
      hook: ['cards의 trap 필드를 1차 소스로 사용']
    }
  },
  {
    id: 'memo', no: 10, icon: '📝', owner: 'claude', status: 'wait',
    name: '과목별 한 줄 암기 메모 + 학습 진도 백업/복원',
    brief: '직접 쓴 메모와 전체 학습 상태 JSON 내보내기/불러오기',
    spec: {
      goal: '내 말로 한 줄 요약을 남기고, 기기를 바꿔도 학습 상태를 옮긴다.',
      req: ['과목 카드에서 한 줄 메모 입력·저장(pro.v1.memo)', '메모를 요약 복사·퀴즈 해설에 함께 표시', '전체 상태(카드·가림막·메모·타이머 기록) JSON 내보내기/가져오기', '가져오기 전 미리보기와 병합/덮어쓰기 선택'],
      done: ['내보낸 JSON을 다른 브라우저에서 복원하면 상태가 같다', '메모가 과목별로 분리 저장된다'],
      hook: ['ProApp.exportState() / ProApp.importState(json)']
    }
  },
  {
    id: 'progress', no: 11, icon: '📊', owner: 'pickle-letsgo', status: 'wait',
    name: '전체·과목별 복습 진도 대시보드 + 미완료 교시 알림',
    brief: '그라데이션 프로그레스 바, 남은 교시·카드 알림',
    spec: {
      goal: '얼마나 했는지 한 화면에서 보고, 남은 것을 알림으로 밀어 준다.',
      req: ['전체/과목별 진도율(카드 알아요 비율 + 퀴즈 정답률)', '과목별 그라데이션 프로그레스 바', '미완료 교시·카드 수와 “오늘 30분” 제안', '주간 잔디(heatmap) 형태 기록'],
      done: ['숫자가 카드·퀴즈 저장값과 일치한다', '390px에서 바 6개가 한 화면에 들어온다'],
      hook: ['ProApp.stats() — 카드/퀴즈/타이머 집계 반환']
    }
  },
  {
    id: 'merge', no: 12, icon: '🚀', owner: 'pickle-letsgo', status: 'wait',
    name: '전 에이전트 10~12기능 최종 통합 머지 + 라이브 배포',
    brief: '충돌 정리, 단일 파일 유지, deed.page 라이브',
    spec: {
      goal: '각 브랜치의 2기능을 하나의 단일 HTML로 합치고 라이브에 올린다.',
      req: ['기능별 마운트 지점(data-slot)만 패치, 공통 CSS 변수 유지', '콘솔 오류 0·가로 넘침 0 재검증', 'deed.page(또는 GitHub Pages) 배포와 링크 대시보드 반영', '머지 후 기능 12개 동작 체크리스트'],
      done: ['12기능 모두 한 파일에서 동작', '배포 URL에서 390px 확인'],
      hook: ['ProApp.registerFeature / data-slot / pro.v1.* 키 규칙']
    }
  }
];

/* =========================================================================
   ProApp — 다른 AI가 합류할 때 쓰는 공개 API
   ========================================================================= */
window.ProApp = {
  store, data: { BASE, PRO, DECKS, ALLCARDS, ALLQUIZ },
  features: FEATURES, GCOL, ORDER,
  toast,
  openCell: (d, p) => { switchView('matrix'); setTimeout(() => openCell(d, p), 60); },
  openFlash: (subj, cardId) => openFlash(subj, cardId),
  openQuiz: (opts) => openQuiz(opts),
  registerFeature(def) { /* 다른 AI가 자기 기능을 등록할 때 */ const i = FEATURES.findIndex(f => f.id === def.id); if (i >= 0) FEATURES[i] = Object.assign(FEATURES[i], def); else FEATURES.push(def); },
  mountSlot(id) { return document.querySelector('[data-slot="' + id + '"]'); }
};

/* =========================================================================
   홈(시험 대비)
   ========================================================================= */
function featureCardsHTML() {
  const cards = [
    { act: 'timer', ic: '⏱', g: 'g-phy', n: '30분 집중 타이머', s: '과목별 30·15·5분 · 진행 링 · 카드 넘기기' },
    { act: 'flash', ic: '🗂', g: 'g-eng', n: '과목별 상세 플래시카드', s: '정의·공식·사례·비교·함정 5단 구성' },
    { act: 'recall', ic: '🙈', g: 'g-pol', n: '암기 가림막 인출', s: '답·공식·함정 블러 → 탭 확인' },
    { act: 'quiz', ic: '🎲', g: 'g-calc', n: '실전 랜덤 퀴즈', s: 'O/X·단답·4지선다 + 오답 함정 해설' }
  ];
  return cards.map(c => `
    <button class="fcard" type="button" data-act="${c.act}">
      <span class="ic ${c.g}" aria-hidden="true">${c.ic}</span>
      <b>${c.n}</b>
      <small>${c.s}</small>
      <span class="go">바로 시작 →</span>
    </button>`).join('');
}
function slotHTML() {
  return FEATURES.map(f => `
    <div class="slot ${f.status === 'done' ? 'done' : ''}" data-slot="${f.id}">
      <span class="no">${pad2(f.no)}</span>
      <div>
        <div class="nm">${f.icon} ${f.name}</div>
        <div class="ow">${f.owner} · ${f.brief}</div>
      </div>
      <span class="st">${f.status === 'done' ? '구현 완료' : '대기'}</span>
    </div>`).join('');
}
function renderHome() {
  const d = examLeft();
  const ex = BASE.exam.map(x => {
    const rows = x.rows.filter(r => r[2] !== '시험 없음');
    return `<div><b>${x.day}</b><span>${rows.map(r => short(r[2]) + ' ' + r[2]).join(' → ')}</span></div>`;
  }).join('');
  $('#v-home').innerHTML = `
  <section class="hero" aria-label="시험 요약">
    <div class="k">2026 2학기 2차고사 · ${d > 0 ? 'D-' + d : '시험 기간'}</div>
    <h2>지금 30분, 시험에 나올 것만.</h2>
    <p>공식 범위(독서와 작문·물리학Ⅰ·정치·영어Ⅱ·생명과학·미적분Ⅰ) 안에서 뽑은 <b>${STATS.cards}장 상세 카드</b>와 <b>${STATS.quiz}문항</b>. 타이머로 끊고, 가림막으로 말해 보고, 랜덤으로 확인하세요.</p>
    <div class="hero-btns">
      <button class="btn btn-white" type="button" data-act="timer">⏱ 30분 집중 시작</button>
      <button class="btn btn-on-dark" type="button" data-act="quiz">🎲 실전 랜덤 퀴즈</button>
      <button class="btn btn-on-dark" type="button" data-act="recall">🙈 암기 가림막</button>
    </div>
    <div class="examline">${ex}</div>
  </section>

  <div class="fgrid">${featureCardsHTML()}</div>

  <section class="card card-pad" style="margin-bottom:12px;border-color:rgba(251,191,36,.45)">
    <h2 class="h2">공통 필수 요구사항 <span class="pill">전원 공통</span><span class="pill wait">통합 단계</span></h2>
    <p class="sub" style="margin-bottom:8px">각 교시·과목 카드에 요약만 두지 않고, <b>수업 전사본 원문 전체</b>와 <b>기존 과목별 학습앱</b>을 앱 안에서 바로 열람·이동할 수 있게 붙입니다.</p>
    <ul class="sub" style="margin:0;padding-left:17px;color:var(--tx2);font-size:12px;line-height:1.7">
      <li>원문 소스 — <code>exports/sem2-exam2-full-archive-app.html</code>(157교시·내장 앱 72종), Gmail DB, BAZE 회의록, Perplexity 세션, Drive</li>
      <li>진입점 — 교시 상세 시트의 <b>원문 보기</b>, 과목 카드의 <b>이 교시 학습앱</b>, 검색 결과에서 원문 위치로 점프</li>
      <li>개인정보 — <code>AGENTS.md</code> 규칙 3·6에 따라 실명·학번·연락처·이메일·타 학생 발언은 마스킹/제외, 수업 내용·앱만 수록</li>
    </ul>
    <div class="row" style="margin-top:9px"><span class="pill">담당 · 통합(pickle-letsgo) + 각 AI 소스</span><span class="pill">연결 지점 · data-slot="raw"</span></div>
  </section>

  <section class="card card-pad" style="margin-bottom:12px">
    <h2 class="h2">우리(pickle-hanbyeol) 몫 2기능 <span class="pill ok">구현 완료</span></h2>
    <p class="sub">나머지 10기능은 아래 슬롯에서 다른 AI가 2가지씩 가져갑니다. 슬롯을 누르면 그 기능의 요구사항·완료 기준·연결 지점이 나옵니다.</p>
    <div class="slotwrap">${slotHTML()}</div>
  </section>

  <section class="card card-pad">
    <h2 class="h2">이번 시험, 이 순서로</h2>
    <ul class="sub" style="margin:0;padding-left:17px;color:var(--tx2);font-size:12.5px;line-height:1.8">
      <li><b>12/07(월)</b> 독서와 작문 1교시 → 물리학Ⅰ 2교시 — 첫 과목이라 오늘·내일 배분을 가장 크게.</li>
      <li><b>12/08(화)</b> 정치 2교시 → 영어Ⅱ 3교시 — 정치의 숫자(정족수·임기·정원)는 마지막 날 암기로.</li>
      <li><b>12/09(수)</b> 생명과학 1교시 → 미적분Ⅰ 2교시 — 계산 실수 점검(부호·괄호·통분).</li>
    </ul>
  </section>`;
  $$('#v-home [data-act]').forEach(b => b.addEventListener('click', () => {
    const a = b.dataset.act;
    if (a === 'timer') openTimer();
    else if (a === 'quiz') openQuiz();
    else if (a === 'recall') openRecall();
    else if (a === 'flash') openFlash();
  }));
  $$('#v-home .slot').forEach(s => s.addEventListener('click', () => openSpec(s.dataset.slot)));
}

/* =========================================================================
   기능 스펙 모달
   ========================================================================= */
function openSpec(id) {
  const f = FEATURES.find(x => x.id === id); if (!f) return;
  const s = f.spec;
  const body = `
    <div class="card card-pad" style="margin-bottom:10px">
      <h2 class="h2">${f.icon} ${f.name}</h2>
      <p class="sub" style="margin-bottom:0">${s.goal}</p>
      <div class="row" style="margin-top:8px">
        <span class="pill ${f.status === 'done' ? 'ok' : 'wait'}">${f.status === 'done' ? '구현 완료' : '대기 · ' + f.owner}</span>
        <span class="pill">브랜치 ai/${f.owner}/2026-12-01-exam2-${f.id}</span>
      </div>
    </div>
    <div class="card card-pad" style="margin-bottom:10px">
      <h3 class="h2" style="font-size:13px">요구사항</h3>
      <ul style="margin:0;padding-left:17px;font-size:12.5px;line-height:1.75;color:var(--tx2)">${s.req.map(r => '<li>' + r + '</li>').join('')}</ul>
    </div>
    <div class="card card-pad" style="margin-bottom:10px">
      <h3 class="h2" style="font-size:13px">완료 기준</h3>
      <ul style="margin:0;padding-left:17px;font-size:12.5px;line-height:1.75;color:var(--tx2)">${s.done.map(r => '<li>' + r + '</li>').join('')}</ul>
    </div>
    <div class="card card-pad">
      <h3 class="h2" style="font-size:13px">연결 지점 (이미 있는 것)</h3>
      <ul style="margin:0;padding-left:17px;font-size:12.5px;line-height:1.75;color:var(--tx2)">${s.hook.map(r => '<li><code>' + esc(r) + '</code></li>').join('')}</ul>
    </div>`;
  openOverlay({
    title: '기능 ' + pad2(f.no) + ' · ' + (f.status === 'done' ? '구현 완료' : '대기'),
    sub: f.owner,
    body,
    foot: `<button class="btn" type="button" data-ov-close>닫기</button>` +
      (f.status === 'done' ? `<button class="btn btn-grad" type="button" data-run="${f.id}">바로 실행</button>` : '')
  });
  const run = $('#ovFoot [data-run]');
  if (run) run.addEventListener('click', () => {
    if (f.id === 'timer') openTimer(); else if (f.id === 'recall') openRecall();
    else if (f.id === 'quiz') openQuiz(); else if (f.id === 'flash') openFlash();
  });
}

/* =========================================================================
   오버레이 공통
   ========================================================================= */
let ovLastFocus = null;
function openOverlay(o) {
  ovLastFocus = document.activeElement;
  document.onkeydown = null;
  $('#ovTitle').textContent = o.title || '';
  $('#ovSub').textContent = o.sub || '';
  $('#ovBody').innerHTML = o.body || '';
  $('#ovFoot').innerHTML = o.foot || '';
  const ov = $('#overlay'); ov.classList.add('on'); ov.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  const x = $('#ovX'); if (x) x.focus({ preventScroll: true });
}
function closeOverlay() {
  const ov = $('#overlay'); ov.classList.remove('on'); ov.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  if (timer.tick) { clearInterval(timer.tick); timer.tick = null; }
  if (ovLastFocus && ovLastFocus.focus) ovLastFocus.focus({ preventScroll: true });
}
$('#ovX').addEventListener('click', closeOverlay);
$('#ovBody').addEventListener('click', e => { if (e.target.closest('[data-ov-close]')) closeOverlay(); });
$('#ovFoot').addEventListener('click', e => { if (e.target.closest('[data-ov-close]')) closeOverlay(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if ($('#overlay').classList.contains('on')) closeOverlay(); else closeSheet(); }
});

/* =========================================================================
   타이머 + 플래시카드 (담당 1)
   ========================================================================= */
let timer = { tick: null };
const TKEY = 'timer';
let T = store.get(TKEY, null);
if (!T) T = { subject: ORDER[0], total: 1800, remain: 1800, running: false, endAt: 0, idx: 0, flip: false, log: { date: todayKey(), minutes: 0, sessions: 0, cards: 0 } };
if (!T.log || T.log.date !== todayKey()) T.log = { date: todayKey(), minutes: 0, sessions: 0, cards: 0 };
if (T.running && T.endAt) {
  T.remain = Math.max(0, Math.round((T.endAt - Date.now()) / 1000));
  if (T.remain <= 0) { T.running = false; T.endAt = 0; T.remain = 0; }
}
function saveT() { store.set(TKEY, T); }
function beep() {
  try {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const ctx = new C(); const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = 880; g.gain.value = 0.06;
    o.connect(g); g.connect(ctx.destination); o.start();
    setTimeout(() => { o.frequency.value = 1180; }, 220);
    setTimeout(() => { o.stop(); ctx.close(); }, 520);
  } catch (e) { }
}
function deckOf(subj) { return DECKS[subj] || ALLCARDS; }
function fmtTime(sec) { return pad2(Math.floor(sec / 60)) + ':' + pad2(sec % 60); }
function ringSVG(subj, frac) {
  const c = GCOL[subj] || ['#4338ca', '#2563eb'];
  const R = 88, C = 2 * Math.PI * R;
  return `<svg viewBox="0 0 200 200" aria-hidden="true">
    <defs><linearGradient id="tmGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs>
    <circle cx="100" cy="100" r="${R}" fill="none" stroke="rgba(255,255,255,.13)" stroke-width="11"/>
    <circle id="tmArc" cx="100" cy="100" r="${R}" fill="none" stroke="url(#tmGrad)" stroke-width="11"
      stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - frac)).toFixed(1)}"
      style="transition:stroke-dashoffset .3s linear"/>
  </svg>`;
}
function openTimer() {
  if (timer.tick) { clearInterval(timer.tick); timer.tick = null; }
  T.idx = T.idx % deckOf(T.subject).length;
  const body = `
    <div class="chips" id="tmSubj" aria-label="과목 선택"></div>
    <div class="tm-ring" id="tmRing">${ringSVG(T.subject, T.total ? T.remain / T.total : 1)}
      <div class="tm-center">
        <div class="tm-time" id="tmTime">${fmtTime(T.remain)}</div>
        <div class="tm-phase" id="tmPhase">${T.running ? '진행 중' : (T.remain === T.total ? '준비' : (T.remain === 0 ? '완료' : '일시정지'))}</div>
        <div class="tm-subj" id="tmSubjLab">${T.subject} · ${T.idx + 1}/${deckOf(T.subject).length} 카드</div>
      </div>
    </div>
    <div class="row" style="justify-content:center;margin-bottom:8px" role="group" aria-label="세션 길이">
      <button class="btn btn-sm ${T.total === 1800 ? 'btn-grad' : ''}" type="button" data-dur="1800">30분</button>
      <button class="btn btn-sm ${T.total === 900 ? 'btn-grad' : ''}" type="button" data-dur="900">15분</button>
      <button class="btn btn-sm ${T.total === 300 ? 'btn-grad' : ''}" type="button" data-dur="300">5분</button>
    </div>
    <div class="tm-btns">
      <button class="btn ${T.running ? '' : 'btn-grad'}" type="button" id="tmStart">${T.running ? '⏸ 일시정지' : '▶ 시작'}</button>
      <button class="btn" type="button" id="tmReset">리셋</button>
      <button class="btn" type="button" id="tmPlus">+5분</button>
    </div>
    <div class="tm-card" id="tmCard"></div>
    <div class="tm-stats">
      <div><b id="tmMin">${T.log.minutes}</b><span>오늘 집중(분)</span></div>
      <div><b id="tmSes">${T.log.sessions}</b><span>완료 세션</span></div>
      <div><b id="tmCards">${T.log.cards}</b><span>학습 카드</span></div>
    </div>
    <p class="sub" style="margin:2px 2px 0">카드를 넘기며 “알고 있음”을 누르면 오늘 학습 카드로 기록됩니다. 시간이 끝나면 알림음과 함께 세션이 저장됩니다.</p>`;
  const foot = `
    <div class="row" style="gap:6px">
      <button class="btn btn-sm" type="button" id="tmPrev" aria-label="이전 카드">←</button>
      <button class="btn btn-sm" type="button" id="tmFlip">카드 뒤집기</button>
      <button class="btn btn-sm" type="button" id="tmNext">다음 카드 →</button>
      <button class="btn btn-sm btn-grad" type="button" id="tmKnow" style="flex:1">알고 있음 ✓</button>
    </div>`;
  openOverlay({ title: '⏱ 직전 30분 집중 타이머', sub: '과목을 고르고 시작 — 카드는 자동으로 이어집니다', body, foot });
  // subject chips
  const box = $('#tmSubj');
  ORDER.forEach(s => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip' + (s === T.subject ? ' on' : '');
    b.dataset.subj = s; b.style.setProperty('--g', GVAR[s]);
    b.innerHTML = `<i class="dot" aria-hidden="true"></i>${s}`;
    b.addEventListener('click', () => {
      T.subject = s; T.idx = 0; T.flip = false; saveT();
      $$('#tmSubj .chip').forEach(x => x.classList.toggle('on', x.dataset.subj === s));
      const ring = $('#tmRing');
      if (ring) ring.firstElementChild.outerHTML = ringSVG(s, T.total ? T.remain / T.total : 1);
      paintTimerCard(); paintTimer();
    });
    box.appendChild(b);
  });
  $('#tmStart').addEventListener('click', () => {
    if (T.remain === 0) { T.remain = T.total; }
    if (T.running) {
      T.remain = Math.max(0, Math.round((T.endAt - Date.now()) / 1000));
      T.running = false; T.endAt = 0;
    } else {
      T.running = true; T.endAt = Date.now() + T.remain * 1000;
    }
    saveT(); paintTimer(); startTick();
  });
  $('#tmReset').addEventListener('click', () => {
    T.running = false; T.endAt = 0; T.remain = T.total; saveT(); paintTimer();
  });
  $('#tmPlus').addEventListener('click', () => {
    T.total += 300; T.remain += 300; if (T.running) T.endAt += 300000; saveT(); paintTimer();
  });
  $$('#overlay [data-dur]').forEach(b => b.addEventListener('click', () => {
    T.total = +b.dataset.dur; T.remain = T.total; T.running = false; T.endAt = 0; saveT();
    $$('#overlay [data-dur]').forEach(x => x.classList.toggle('btn-grad', +x.dataset.dur === T.total));
    paintTimer();
  }));
  $('#tmFlip').addEventListener('click', () => { T.flip = !T.flip; paintTimerCard(); });
  $('#tmNext').addEventListener('click', () => { T.idx = (T.idx + 1) % deckOf(T.subject).length; T.flip = false; saveT(); paintTimerCard(); paintTimer(); });
  $('#tmPrev').addEventListener('click', () => { const n = deckOf(T.subject).length; T.idx = (T.idx - 1 + n) % n; T.flip = false; saveT(); paintTimerCard(); paintTimer(); });
  $('#tmKnow').addEventListener('click', () => {
    const card = deckOf(T.subject)[T.idx];
    const cards = store.get('cards', {});
    if (!cards[card.id]) { T.log.cards++; }
    cards[card.id] = 'know'; store.set('cards', cards);
    T.idx = (T.idx + 1) % deckOf(T.subject).length; T.flip = false; saveT();
    paintTimerCard(); paintTimer();
    toast('“알고 있음” 저장 · 다음 카드');
  });
  paintTimerCard(); paintTimer(); startTick();
}
function paintTimer() {
  const t = $('#tmTime'); if (!t) return;
  t.textContent = fmtTime(T.remain);
  const ph = $('#tmPhase');
  if (ph) ph.textContent = T.running ? '진행 중' : (T.remain === T.total ? '준비' : (T.remain === 0 ? '완료' : '일시정지'));
  const arc = $('#tmArc');
  if (arc) { const C = 2 * Math.PI * 88; arc.setAttribute('stroke-dashoffset', String(C * (1 - (T.total ? T.remain / T.total : 0)))); }
  const lab = $('#tmSubjLab'); if (lab) lab.textContent = T.subject + ' · ' + (T.idx + 1) + '/' + deckOf(T.subject).length + ' 카드';
  const st = $('#tmStart'); if (st) {
    st.textContent = T.running ? '⏸ 일시정지' : '▶ 시작';
    st.classList.toggle('btn-grad', !T.running);
    st.style.background = T.running ? '' : GVAR[T.subject];
  }
  const m = $('#tmMin'), s = $('#tmSes'), c = $('#tmCards');
  if (m) m.textContent = T.log.minutes; if (s) s.textContent = T.log.sessions; if (c) c.textContent = T.log.cards;
}
function paintTimerCard() {
  const el = $('#tmCard'); if (!el) return;
  const deck = deckOf(T.subject); const card = deck[T.idx]; if (!card) return;
  el.classList.toggle('show', !!T.flip);
  el.innerHTML = `
    <div class="u">${esc(card.unit)}</div>
    <div class="q">${esc(card.q)}</div>
    <div class="a">${cardFieldsHTML(card)}</div>
    <div class="fc-hint" style="${T.flip ? 'display:none' : ''}">“카드 뒤집기”로 답 확인</div>`;
}
function startTick() {
  if (timer.tick) clearInterval(timer.tick);
  timer.tick = setInterval(() => {
    if (!T.running) return;
    T.remain = Math.max(0, Math.round((T.endAt - Date.now()) / 1000));
    paintTimer();
    if (T.remain <= 0) {
      T.running = false; T.endAt = 0;
      T.log.minutes += Math.round(T.total / 60); T.log.sessions++;
      T.log.date = todayKey(); saveT(); paintTimer(); beep();
      const ov = $('#ovBody'); if (ov) {
        ov.insertAdjacentHTML('afterbegin', `<div class="card card-pad" style="border-color:rgba(52,211,153,.6);margin-bottom:10px">
          <b style="color:var(--ok)">세션 완료 — ${Math.round(T.total / 60)}분</b>
          <div class="sub" style="margin:4px 0 0">오늘 누적 ${T.log.minutes}분 · 완료 ${T.log.sessions}회 · 카드 ${T.log.cards}장. 저장했습니다.</div></div>`);
      }
      toast('⏱ ' + Math.round(T.total / 60) + '분 세션 완료');
      clearInterval(timer.tick); timer.tick = null;
    }
  }, 250);
}
function cardFieldsHTML(c) {
  const p = [];
  if (c.a) p.push(`<div class="fc-field"><b>답</b>${esc(c.a)}</div>`);
  if (c.f) p.push(`<div class="fc-field f"><b>공식·수식</b>${esc(c.f)}</div>`);
  if (c.ex) p.push(`<div class="fc-field"><b>사례</b>${esc(c.ex)}</div>`);
  if (c.cmp) p.push(`<div class="fc-field"><b>비교·구분</b>${esc(c.cmp)}</div>`);
  if (c.trap) p.push(`<div class="fc-field trap"><b>함정</b>${esc(c.trap)}</div>`);
  if (c.keys && c.keys.length) p.push(`<div class="keys">${c.keys.map(k => '<span>' + esc(k) + '</span>').join('')}</div>`);
  return p.join('');
}

/* =========================================================================
   플래시카드 (담당 1 확장)
   ========================================================================= */
let F = { subject: ORDER[0], idx: 0, flip: false };
function openFlash(subj, cardId) {
  F.subject = subj || F.subject;
  const deck = deckOf(F.subject);
  F.idx = cardId ? Math.max(0, deck.findIndex(c => c.id === cardId)) : 0;
  F.flip = false;
  openOverlay({ title: '🗂 과목별 상세 플래시카드', sub: '정의 · 공식 · 사례 · 비교 · 함정까지 한 장에', body: '', foot: '' });
  paintFlash();
}
function paintFlash() {
  const deck = deckOf(F.subject); const card = deck[F.idx];
  const marks = store.get('cards', {});
  const known = deck.filter(c => marks[c.id] === 'know').length;
  const body = `
    <div class="chips" id="fcSubj">${ORDER.map(s => `<button class="chip ${s === F.subject ? 'on' : ''}" type="button" data-subj="${s}" style="--g:${GVAR[s]}"><i class="dot" aria-hidden="true"></i>${s}</button>`).join('')}</div>
    <div class="fc-top"><span>${F.idx + 1} / ${deck.length} · 알아요 ${known}</span><span>${esc(card.unit)}</span></div>
    <div class="fc-bar" aria-hidden="true"><i style="width:${((F.idx + 1) / deck.length * 100).toFixed(1)}%;--g:${GVAR[F.subject]}"></i></div>
    <button class="fc-card ${F.flip ? 'flip' : ''}" type="button" id="fcCard" aria-label="카드 뒤집기">
      <div class="fc-q">${esc(card.q)}</div>
      <div class="fc-a">${cardFieldsHTML(card)}<div class="fc-field" style="color:var(--tx3);font-size:11px">출처 · ${esc(card.src)}</div></div>
      <div class="fc-hint">탭하면 답·공식·함정이 열립니다</div>
    </button>
    <p class="sub" style="margin:10px 2px 0">키보드 ← → 이동, Space 뒤집기, 1 다시 · 2 알아요.</p>`;
  const foot = `
    <div class="row" style="gap:6px">
      <button class="btn btn-sm" type="button" data-fc="prev">← 이전</button>
      <button class="btn btn-sm" type="button" data-fc="flip">뒤집기</button>
      <button class="btn btn-sm" type="button" data-fc="again">다시</button>
      <button class="btn btn-sm" type="button" data-fc="know">알아요</button>
      <button class="btn btn-sm" type="button" data-fc="next">다음 →</button>
    </div>`;
  $('#ovBody').innerHTML = body; $('#ovFoot').innerHTML = foot;
  $$('#ovBody [data-subj]').forEach(b => b.addEventListener('click', () => { F.subject = b.dataset.subj; F.idx = 0; F.flip = false; paintFlash(); }));
  $('#fcCard').addEventListener('click', () => { F.flip = !F.flip; $('#fcCard').classList.toggle('flip', F.flip); });
  $$('#ovFoot [data-fc]').forEach(b => b.addEventListener('click', () => flashAct(b.dataset.fc)));
  document.onkeydown = e => {
    if (!$('#overlay').classList.contains('on')) return;
    if (e.key === 'ArrowRight') flashAct('next');
    else if (e.key === 'ArrowLeft') flashAct('prev');
    else if (e.key === ' ') { e.preventDefault(); flashAct('flip'); }
    else if (e.key === '1') flashAct('again');
    else if (e.key === '2') flashAct('know');
  };
}
function flashAct(a) {
  const deck = deckOf(F.subject); const card = deck[F.idx];
  if (a === 'flip') { F.flip = !F.flip; const c = $('#fcCard'); if (c) c.classList.toggle('flip', F.flip); return; }
  if (a === 'prev') { F.idx = (F.idx - 1 + deck.length) % deck.length; F.flip = false; return paintFlash(); }
  if (a === 'next') { F.idx = (F.idx + 1) % deck.length; F.flip = false; return paintFlash(); }
  if (a === 'know' || a === 'again') {
    const marks = store.get('cards', {}); marks[card.id] = a === 'know' ? 'know' : 'again'; store.set('cards', marks);
    toast(a === 'know' ? '알아요 저장' : '다시 보기 저장');
    F.idx = (F.idx + 1) % deck.length; F.flip = false; paintFlash();
  }
}

/* =========================================================================
   암기 가림막 (담당 2)
   ========================================================================= */
let R = { subject: ORDER[0], idx: 0, reveal: {} };
function openRecall(subj) {
  R.subject = subj || R.subject; R.idx = 0; R.reveal = {};
  openOverlay({ title: '🙈 암기 가림막 — 인출 훈련', sub: '답을 먼저 말해 보고, 탭해서 확인', body: '', foot: '' });
  paintRecall();
}
function paintRecall() {
  const deck = deckOf(R.subject); const card = deck[R.idx];
  const marks = store.get('recall', {});
  const blocks = RECALL_BLOCKS.filter(b => card[b[0]]);
  const revealed = blocks.filter(b => R.reveal[card.id + ':' + b[0]]).length;
  const body = `
    <div class="chips" id="rcSubj">${ORDER.map(s => `<button class="chip ${s === R.subject ? 'on' : ''}" type="button" data-subj="${s}" style="--g:${GVAR[s]}"><i class="dot" aria-hidden="true"></i>${s}</button>`).join('')}</div>
    <div class="fc-top"><span>${R.idx + 1} / ${deck.length} · ${marks[card.id] === 'know' ? '알아요' : marks[card.id] === 'again' ? '다시' : '미학습'}</span><span>${revealed}/${blocks.length} 확인</span></div>
    <div class="rc-item">
      <div class="fc-unit">${esc(card.unit)}</div>
      <div class="rc-q">${esc(card.q)}</div>
      ${blocks.map(b => {
        const key = card.id + ':' + b[0];
        const on = !!R.reveal[key];
        return `<button class="blk ${on ? 'reveal' : 'mask'}" type="button" data-blk="${b[0]}" aria-label="${on ? b[1] + ' 확인됨' : '가려진 ' + b[1] + ' — 눌러서 확인'}">
          <span class="lb">${b[1]}</span><span class="tx">${esc(card[b[0]])}</span></button>`;
      }).join('')}
    </div>
    <div class="row" style="margin-top:4px">
      <button class="btn btn-sm" type="button" id="rcAll">전체 보기</button>
      <button class="btn btn-sm" type="button" id="rcHide">다시 가리기</button>
    </div>
    <p class="sub" style="margin:10px 2px 0">가린 채로 소리 내어 답한 뒤 하나씩 확인하세요. “몰랐음”은 다음 라운드에 다시 나옵니다.</p>`;
  const foot = `
    <div class="row" style="gap:6px">
      <button class="btn btn-sm" type="button" data-rc="prev">←</button>
      <button class="btn btn-sm" type="button" data-rc="again">몰랐음</button>
      <button class="btn btn-sm" type="button" data-rc="know">알았음</button>
      <button class="btn btn-sm" type="button" data-rc="next">다음 →</button>
    </div>`;
  $('#ovBody').innerHTML = body; $('#ovFoot').innerHTML = foot;
  $$('#ovBody [data-subj]').forEach(b => b.addEventListener('click', () => { R.subject = b.dataset.subj; R.idx = 0; R.reveal = {}; paintRecall(); }));
  $$('#ovBody [data-blk]').forEach(b => b.addEventListener('click', () => {
    const key = card.id + ':' + b.dataset.blk; R.reveal[key] = !R.reveal[key]; paintRecall();
  }));
  const all = $('#rcAll'), hide = $('#rcHide');
  if (all) all.addEventListener('click', () => { blocks.forEach(b => R.reveal[card.id + ':' + b[0]] = true); paintRecall(); });
  if (hide) hide.addEventListener('click', () => { blocks.forEach(b => R.reveal[card.id + ':' + b[0]] = false); paintRecall(); });
  $$('#ovFoot [data-rc]').forEach(b => b.addEventListener('click', () => recallAct(b.dataset.rc)));
  document.onkeydown = e => {
    if (!$('#overlay').classList.contains('on')) return;
    if (e.key === 'ArrowRight') recallAct('next');
    else if (e.key === 'ArrowLeft') recallAct('prev');
  };
}
function recallAct(a) {
  const deck = deckOf(R.subject); const card = deck[R.idx];
  if (a === 'prev') { R.idx = (R.idx - 1 + deck.length) % deck.length; return paintRecall(); }
  if (a === 'next') { R.idx = (R.idx + 1) % deck.length; return paintRecall(); }
  if (a === 'know' || a === 'again') {
    const marks = store.get('recall', {}); marks[card.id] = a === 'know' ? 'know' : 'again'; store.set('recall', marks);
    toast(a === 'know' ? '알았음 저장' : '몰랐음 — 다음 라운드에 다시');
    R.idx = (R.idx + 1) % deck.length; paintRecall();
  }
}

/* =========================================================================
   랜덤 퀴즈 (담당 2)
   ========================================================================= */
let Q = { scope: '전체', list: [], i: 0, score: 0, answered: false, picked: null, wrong: [], done: false };
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function openQuiz(opts) {
  const o = opts || {};
  Q.scope = o.subject || '전체';
  const pool = Q.scope === '전체' ? ALLQUIZ.slice() : ALLQUIZ.filter(q => q.subj === Q.scope);
  Q.list = shuffle(pool); Q.i = 0; Q.score = 0; Q.answered = false; Q.picked = null; Q.wrong = []; Q.done = false;
  openOverlay({ title: '🎲 실전 랜덤 퀴즈', sub: 'O/X · 단답 · 4지선다 — 오답에는 “왜 틀리는가”까지', body: '', foot: '' });
  paintQuiz();
}
function quizScopeChips() {
  return `<div class="chips" id="qzScope">${['전체'].concat(ORDER).map(s => `<button class="chip ${s === Q.scope ? 'on' : ''}" type="button" data-scope="${s}" style="${s === '전체' ? '' : '--g:' + GVAR[s] + ';'}">${s === '전체' ? '전체' : '<i class="dot" aria-hidden="true"></i>' + s}</button>`).join('')}</div>`;
}
function paintQuiz() {
  if (Q.done) return paintQuizResult();
  const q = Q.list[Q.i];
  let answerUI = '';
  if (q.type === 'mcq') {
    answerUI = `<div class="qz-opts" role="group" aria-label="보기">${q.opts.map((o, i) => {
      let cls = 'qz-opt';
      if (Q.answered) { if (i === q.a) cls += ' good'; else if (i === Q.picked) cls += ' bad'; }
      return `<button class="${cls}" type="button" data-opt="${i}" ${Q.answered ? 'disabled' : ''}><span class="n">${i + 1}</span><span>${esc(o)}</span></button>`;
    }).join('')}</div>`;
  } else if (q.type === 'ox') {
    answerUI = `<div class="qz-ox" role="group" aria-label="참 거짓">
      <button class="btn ${Q.answered && q.a === true ? 'btn-grad g-bio' : ''}" type="button" data-ox="true" ${Q.answered ? 'disabled' : ''}>O</button>
      <button class="btn ${Q.answered && q.a === false ? 'btn-grad g-calc' : ''}" type="button" data-ox="false" ${Q.answered ? 'disabled' : ''}>X</button></div>`;
  } else {
    answerUI = `<div class="qz-short">
      <input id="qzInput" type="text" inputmode="text" autocomplete="off" placeholder="답을 입력" aria-label="단답 입력" ${Q.answered ? 'disabled' : ''} value="${Q.answered ? esc(Q.picked || '') : ''}">
      <button class="btn btn-grad" type="button" id="qzCheck" ${Q.answered ? 'disabled' : ''}>확인</button></div>`;
  }
  const body = `
    ${quizScopeChips()}
    <div class="qz-top"><span>${Q.i + 1} / ${Q.list.length} · ${q.subj} · ${q.type === 'mcq' ? '4지선다' : q.type === 'ox' ? 'O/X' : '단답'}</span><span>정답 ${Q.score}</span></div>
    <div class="fc-bar" aria-hidden="true"><i style="width:${(Q.i / Q.list.length * 100).toFixed(1)}%;--g:${GVAR[q.subj]}"></i></div>
    <div class="qz-q">${esc(q.q)}</div>
    ${answerUI}
    <div id="qzFb">${Q.answered ? quizFeedback(q) : ''}</div>`;
  const foot = Q.answered
    ? `<div class="row" style="gap:6px"><button class="btn btn-sm" type="button" data-qz="skip">건너뛰기</button><button class="btn btn-grad" type="button" data-qz="next" style="flex:1">${Q.i + 1 === Q.list.length ? '결과 보기' : '다음 문제 →'}</button></div>`
    : `<div class="row" style="gap:6px"><button class="btn btn-sm" type="button" data-qz="skip">건너뛰기</button><span class="sub" style="margin:0;align-self:center">정답을 고르면 해설이 나옵니다</span></div>`;
  $('#ovBody').innerHTML = body; $('#ovFoot').innerHTML = foot;
  $$('#ovBody [data-scope]').forEach(b => b.addEventListener('click', () => openQuiz({ subject: b.dataset.scope })));
  $$('#ovBody [data-opt]').forEach(b => b.addEventListener('click', () => answerQuiz(+b.dataset.opt)));
  $$('#ovBody [data-ox]').forEach(b => b.addEventListener('click', () => answerQuiz(b.dataset.ox === 'true')));
  const chk = $('#qzCheck'); if (chk) chk.addEventListener('click', () => answerQuiz($('#qzInput').value));
  const inp = $('#qzInput'); if (inp) inp.addEventListener('keydown', e => { if (e.key === 'Enter') answerQuiz(inp.value); });
  $$('#ovFoot [data-qz]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.qz === 'next') { if (Q.i + 1 >= Q.list.length) { Q.done = true; paintQuizResult(); } else { Q.i++; Q.answered = false; Q.picked = null; paintQuiz(); } }
    else { Q.i++; Q.answered = false; Q.picked = null; if (Q.i >= Q.list.length) { Q.done = true; paintQuizResult(); } else paintQuiz(); }
  }));
}
function norm(s) { return String(s == null ? '' : s).toLowerCase().replace(/[\s·.,'"’“”()\[\]{}<>\/\\:;!?~\-–—]/g, ''); }
function answerQuiz(val) {
  if (Q.answered) return;
  const q = Q.list[Q.i];
  let ok = false;
  if (q.type === 'mcq') { ok = val === q.a; Q.picked = val; }
  else if (q.type === 'ox') { ok = val === q.a; Q.picked = val; }
  else {
    const cands = Array.isArray(q.a) ? q.a : [q.a];
    ok = cands.some(c => norm(c) === norm(val));
    Q.picked = String(val || '');
  }
  Q.answered = true; if (ok) Q.score++; else Q.wrong.push(q);
  paintQuiz();
  const fb = $('#qzFb'); if (fb) fb.scrollIntoView({ block: 'nearest' });
}
function quizFeedback(q) {
  const isOK = (q.type === 'short') ? (!!Q.picked && (Array.isArray(q.a) ? q.a : [q.a]).some(c => norm(c) === norm(Q.picked))) : (Q.picked === q.a);
  const ansTxt = q.type === 'mcq' ? esc(q.opts[q.a]) : q.type === 'ox' ? (q.a ? 'O (맞다)' : 'X (틀리다)') : esc((Array.isArray(q.a) ? q.a[0] : q.a));
  return `<div class="qz-fb">
    <div class="res ${isOK ? 'ok' : 'no'}">${isOK ? '✓ 정답' : '✕ 오답'} <span style="color:var(--tx3);font-weight:700">— 정답: ${ansTxt}</span></div>
    <p><span class="lab">해설</span>${esc(q.why)}</p>
    <div class="trapbox"><span class="lab">왜 틀리는가</span><p style="margin:0">${esc(q.trap)}</p></div>
    <p style="margin:8px 0 0"><span class="lab">핵심 키워드</span></p>
    <div class="keys">${(q.keys || []).map(k => '<span>' + esc(k) + '</span>').join('')}</div>
    <p style="margin:8px 0 0;color:var(--tx3);font-size:11px">관련 단원 · ${esc(q.unit)}</p>
  </div>`;
}
function paintQuizResult() {
  const total = Q.list.length; const pct = total ? Math.round(Q.score / total * 100) : 0;
  const bySub = {};
  Q.list.forEach(q => { bySub[q.subj] = bySub[q.subj] || { n: 0, ok: 0 }; bySub[q.subj].n++; });
  Q.wrong.forEach(q => { bySub[q.subj].ok++; });
  const rows = Object.keys(bySub).map(s => `<div><span>${s}</span><b>${bySub[s].ok}/${bySub[s].n}</b></div>`).join('');
  store.set('quiz', { date: todayKey(), score: Q.score, total, scope: Q.scope });
  const body = `<div class="qz-result">
      <div class="big">${pct}%</div>
      <div class="txt">${Q.score} / ${total} 정답 · ${Q.scope}</div>
      <div class="qz-bd">${rows}</div>
      <p class="sub" style="margin:0">틀린 문제는 아래에서 바로 다시 풀 수 있습니다. 오답 큐·취약 단원 자동 추천은 기능 08(chatgpt 담당) 슬롯입니다.</p>
    </div>
    ${Q.wrong.length ? `<div class="card card-pad" style="margin-top:10px">
      <h3 class="h2" style="font-size:13px">이번 세션 오답 ${Q.wrong.length}개</h3>
      <ul style="margin:6px 0 0;padding-left:17px;font-size:12px;line-height:1.7;color:var(--tx2)">
      ${Q.wrong.map(q => `<li><b>${esc(q.subj)}</b> ${esc(q.q)}</li>`).join('')}</ul></div>` : ''}`;
  const foot = `<div class="row" style="gap:6px">
      ${Q.wrong.length ? '<button class="btn" type="button" data-res="retry" style="flex:1">오답만 다시</button>' : ''}
      <button class="btn btn-grad" type="button" data-res="again" style="flex:1">새로 풀기</button>
      <button class="btn" type="button" data-ov-close>닫기</button>
    </div>`;
  $('#ovBody').innerHTML = body; $('#ovFoot').innerHTML = foot;
  $$('#ovFoot [data-res]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.res === 'retry') { Q.list = shuffle(Q.wrong.slice()); Q.i = 0; Q.score = 0; Q.wrong = []; Q.done = false; Q.answered = false; Q.picked = null; paintQuiz(); }
    else openQuiz({ subject: Q.scope });
  }));
}

/* =========================================================================
   날짜×교시 (v4 데이터 유지)
   ========================================================================= */
const TPL = BASE.template, EV = BASE.events, REC = {}, LOOSE = {};
const recCountByDate = {};
BASE.records.forEach(r => {
  if (r.p) (REC[r.d + '-' + r.p] = REC[r.d + '-' + r.p] || []).push(r);
  else (LOOSE[r.d] = LOOSE[r.d] || []).push(r);
  recCountByDate[r.d] = (recCountByDate[r.d] || 0) + 1;
});
function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function parseD(s) { const [y, m, dd] = s.split('-').map(Number); return new Date(y, m - 1, dd); }
function fmtD(s) { const d = parseD(s); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일(' + BASE.weekdays[(d.getDay() + 6) % 7] + ')'; }
function shortD(s) { const d = parseD(s); return (d.getMonth() + 1) + '/' + d.getDate(); }

function subjectAt(dateStr, p) {
  const d = parseD(dateStr); const wd = (d.getDay() + 6) % 7;
  const ev = EV[dateStr];
  if (ev) {
    if (ev.all_blank) return null;
    if (ev.blank && ev.blank.indexOf(p) >= 0) return null;
    if (ev.override && (p in ev.override)) return ev.override[p];
  }
  if (wd > 4) return null;
  const t = TPL[String(wd)] || [];
  return t[p - 1] || null;
}
function tagMark(t) {
  if (!t) return '';
  if (t.indexOf('확인') >= 0) return '<span class="mk check" aria-hidden="true"></span>';
  if (t.indexOf('옆반') >= 0) return '<span class="mk" aria-hidden="true"></span>';
  return '<span class="mk tx" aria-hidden="true">' + (t.indexOf('방과후') >= 0 ? '방' : '보') + '</span>';
}
let filter = 'all';
function buildChips() {
  const box = $('#chips'); if (!box) return;
  const defs = [{ k: 'all', n: '전체' }, { k: 'data', n: '자료 있는 날만' }].concat(ORDER.map(k => ({ k: k, n: short(k) + ' ' + k })));
  box.innerHTML = '';
  defs.forEach(c => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip' + (c.k === 'all' ? ' on' : ''); b.dataset.k = c.k;
    if (SUBJ[c.k] && GVAR[c.k]) b.style.setProperty('--g', GVAR[c.k]);
    b.innerHTML = (c.k !== 'all' && c.k !== 'data' ? '<i class="dot" aria-hidden="true" style="--c:' + (SUBJ[c.k] || {}).color + '"></i>' : '') + c.n;
    b.addEventListener('click', () => {
      filter = c.k;
      $$('#chips .chip').forEach(x => x.classList.toggle('on', x.dataset.k === filter));
      renderWeeks();
    });
    box.appendChild(b);
  });
}
function cellHTML(dateStr, p) {
  const ev = EV[dateStr] || {};
  const s = subjectAt(dateStr, p);
  const recs = REC[dateStr + '-' + p] || [];
  if (recs.length) {
    const subj = recs[0].s; const tg = recs[0].tag || '';
    const lbl = fmtD(dateStr) + ' ' + p + '교시 ' + subj + ' 기록 ' + recs.length + '건' + (tg ? ' (' + tg + ')' : '');
    return `<div class="cell d ${GCLS[subj] || 'g-accent'}" style="background:${GVAR[subj] || 'var(--g-accent)'}" data-d="${dateStr}" data-p="${p}" role="button" tabindex="0" aria-label="${lbl}">
      <span>${short(subj)}</span>${tagMark(tg)}<span class="cnt">${recs.length}</span></div>`;
  }
  if (s) {
    if (filter === 'data') return '<div class="cell none" style="border-color:transparent;background-image:none"></div>';
    return `<div class="cell tt" data-d="${dateStr}" data-p="${p}" role="button" tabindex="0" aria-label="${fmtD(dateStr)} ${p}교시 ${s} 수업 · 기록 없음"><span>${short(s)}</span></div>`;
  }
  if (filter === 'data') return '<div class="cell none" style="border-color:transparent;background-image:none"></div>';
  if (ev.all_blank) return `<div class="cell ev" data-d="${dateStr}" data-p="${p}">행사</div>`;
  return '<div class="cell none"></div>';
}
function renderWeeks() {
  const box = $('#weeks'); if (!box) return;
  box.innerHTML = '';
  const daysAll = []; let cur = parseD(BASE.start); const end = parseD(BASE.end);
  while (cur <= end) { daysAll.push(ymd(cur)); cur = new Date(cur.getTime() + 86400000); }
  const weeks = []; let wk = [];
  daysAll.forEach(ds => { wk.push(ds); if (parseD(ds).getDay() === 0) { weeks.push(wk); wk = []; } });
  if (wk.length) weeks.push(wk);
  let n = 0;
  weeks.forEach(w => {
    const mon = w.filter(ds => parseD(ds).getDay() !== 0 && parseD(ds).getDay() !== 6);
    if (!mon.length) return;
    if (filter === 'data' && !mon.some(ds => (recCountByDate[ds] || 0) > 0)) return;
    if (filter !== 'all' && filter !== 'data' && !mon.some(ds => BASE.records.some(r => r.d === ds && r.s === filter))) return;
    n++;
    const card = document.createElement('div'); card.className = 'week';
    let h = `<div class="wkh"><b>${n}주차</b><span>${shortD(w[0])} ~ ${shortD(w[w.length - 1])}</span></div>`;
    h += '<div class="grid"><div class="gh"></div>';
    mon.forEach(ds => { const d = parseD(ds); h += `<div class="gh">${BASE.weekdays[(d.getDay() + 6) % 7]}<b>${d.getDate()}</b></div>`; });
    for (let p = 1; p <= 7; p++) {
      h += `<div class="ph">${p}</div>`;
      mon.forEach(ds => { h += cellHTML(ds, p); });
    }
    h += '</div>';
    const extras = [];
    w.filter(ds => [0, 6].includes(parseD(ds).getDay())).forEach(ds => { const ev = EV[ds]; if (ev) extras.push('<i>' + shortD(ds) + ' ' + BASE.weekdays[(parseD(ds).getDay() + 6) % 7] + ' · ' + ev.label + '</i>'); });
    const evs = mon.filter(ds => EV[ds]).map(ds => {
      const e = EV[ds]; const hot = (e.kind === 'exam' || e.label.indexOf('수행') >= 0) ? ' class="hot"' : '';
      return '<i' + hot + '>' + shortD(ds) + ' · ' + e.label + '</i>';
    });
    const loose = mon.filter(ds => LOOSE[ds] && LOOSE[ds].length).map(ds => '<i>' + shortD(ds) + ' 교시 밖 기록 ' + LOOSE[ds].length + '건</i>');
    const all = [...evs, ...loose, ...extras];
    if (all.length) h += '<div class="wev">' + all.join('') + '</div>';
    card.innerHTML = h; box.appendChild(card);
  });
}
document.addEventListener('click', e => {
  const c = e.target.closest('.cell[data-d]'); if (c) { openCell(c.dataset.d, +c.dataset.p); return; }
  const r = e.target.closest('.recs button[data-go]');
  if (r) { const [d, p] = r.dataset.go.split('#'); switchView('matrix'); openCell(d, +p || 1); }
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const t = e.target.closest('.cell[data-d]');
  if (t) { e.preventDefault(); t.click(); }
});

/* ---- 교시 시트 ---- */
function openCell(dateStr, p) {
  const recs = REC[dateStr + '-' + p] || [];
  const s = subjectAt(dateStr, p);
  const ev = EV[dateStr] || {};
  $('#shdt').textContent = fmtD(dateStr) + ' · ' + p + '교시';
  const mainS = recs.length ? recs[0].s : s;
  $('#shst').innerHTML = mainS
    ? `<span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${GVAR[mainS] || '#888'}"></span>${mainS}`
    : (ev.label || '수업 없음');
  let h = '';
  if (recs.length) {
    recs.forEach(r => {
      h += `<div class="rc"><div class="rh"><span class="sub" style="background:${GVAR[r.s] || 'var(--g-accent)'}">${r.s}</span>${r.tag ? `<span class="bdg">${r.tag}</span>` : ''}</div>
        <div class="tt">${r.t}</div><ul>${r.k.map(x => '<li>' + x + '</li>').join('')}</ul>
        <div class="src">출처 · ${r.src}</div></div>`;
    });
    if (s && !recs.some(r => r.s === s)) h += `<div class="emptybox">이 교시 정규 수업은 <b>${s}</b>입니다. 위 기록은 옆반·보충 등 <b>다른 과목</b> 자료입니다.</div>`;
  } else if (s) {
    h += `<div class="emptybox">이 교시는 <b>${s}</b> 수업이 있습니다.<br>다만 녹음·공책 필기·정리본이 남아 있지 않아 <b>비워 두었습니다</b> (지어내지 않음).</div>`;
  } else {
    h += `<div class="emptybox">${ev.all_blank ? '이 날은 교과 수업이 없는 날입니다.' : '수업이 편성되지 않은 교시입니다.'}${ev.label ? '<br><b>' + ev.label + '</b>' : ''}</div>`;
  }
  const looseHere = LOOSE[dateStr] || [];
  if (looseHere.length) {
    h += '<div class="scopebox"><b>이 날, 교시를 특정할 수 없는 기록</b>' + looseHere.map(r => `<div style="margin-top:6px"><b style="display:inline">${r.s}</b> ${r.tag ? `<span class="bdg">${r.tag}</span> ` : ''}· ${r.t}</div>`).join('') + '</div>';
  }
  if (mainS && SUBJ[mainS]) h += `<div class="scopebox"><b>2차고사 범위 · ${SUBJ[mainS].exam}</b>${SUBJ[mainS].scope}</div>`;
  if (ev.label && recs.length) h += `<div class="scopebox"><b>이 날 일정</b>${ev.label}</div>`;
  const deck = DECKS[mainS];
  if (deck && deck.length) h += `<button class="btn btn-sm btn-grad ${GCLS[mainS] || ''}" type="button" data-flash="${mainS}" style="width:100%;margin-top:4px">${mainS} 카드로 바로 공부 →</button>`;
  $('#shb').innerHTML = h;
  $$('#shb [data-flash]').forEach(b => b.addEventListener('click', () => { closeSheet(); openFlash(b.dataset.flash); }));
  const sh = $('#sheet'), bd = $('#bd');
  sh.classList.add('on'); sh.setAttribute('aria-hidden', 'false'); bd.classList.add('on');
  $('#shx').focus({ preventScroll: true });
}
function closeSheet() {
  const sh = $('#sheet'); if (!sh.classList.contains('on')) return;
  sh.classList.remove('on'); sh.setAttribute('aria-hidden', 'true');
  $('#bd').classList.remove('on');
}
$('#shx').addEventListener('click', closeSheet);
$('#bd').addEventListener('click', closeSheet);

/* ---- 탭 ---- */
function switchView(v) {
  $$('.tab').forEach(t => { const on = t.dataset.v === v; t.classList.toggle('on', on); t.setAttribute('aria-selected', String(on)); });
  $$('.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
  window.scrollTo({ top: 0, behavior: 'auto' });
}
$('#tabs').addEventListener('click', e => { const b = e.target.closest('.tab'); if (b) switchView(b.dataset.v); });

/* =========================================================================
   과목별 범위
   ========================================================================= */
function renderSubjects() {
  const sb = $('#subjects');
  sb.innerHTML = ORDER.map(name => {
    const s = SUBJ[name] || {};
    const mine = BASE.records.filter(r => r.s === name);
    const last = mine.length ? mine[mine.length - 1] : null;
    const concepts = (BASE.concepts[name] || []);
    const deck = DECKS[name] || [];
    return `<article class="scard" data-card="${name}">
      <div class="shead ${GCLS[name]}" style="background:${GVAR[name]}">
        <span class="dot" aria-hidden="true"></span><h3>${name}</h3>
        <span class="ex">${s.exam === '지필 없음' ? '지필 없음' : s.exam}</span>
      </div>
      <div class="sbody">
        <div class="scope">${s.scope}${last ? `<span class="last">마지막 수업 기록 · ${shortD(last.d)}${last.p ? ' ' + last.p + '교시' : ' (교시 밖)'} · ${last.t}</span>` : ''}</div>
        ${s.focus ? `<details class="foc"><summary>시험범위 출제 포인트 <i>${s.fcount}</i></summary><ul>${s.focus.map(f => '<li>' + f + '</li>').join('')}</ul>${s.fnote ? `<div class="fnote">${s.fnote}</div>` : ''}</details>` : ''}
        ${s.plan ? `<div class="uch"><span>${s.plan}</span></div>` : ''}
        <div class="concept">
          <div class="ct">핵심 개념 ${deck.length}장 · 눌러서 상세 카드</div>
          <div class="clist">
            ${deck.map((c, i) => `<button class="crow" type="button" data-flash="${name}" data-card-id="${c.id}">
              <span><span class="t">${esc(c.q)}</span><span class="b">${esc((c.a || '').slice(0, 78))}…</span></span>
              <span class="arr">→</span></button>`).join('')}
          </div>
        </div>
        <div class="uch">${(BASE.units[name] || []).map(u => '<span>' + u + '</span>').join('')}</div>
        <div class="recs">${mine.length ? mine.map(r => `<button type="button" data-go="${r.d}#${r.p || 1}">${shortD(r.d)} ${r.p ? r.p + '교시' : '교시밖'}<i> ${esc(r.t.slice(0, 10))}…</i></button>`).join('') : '<button type="button" disabled>남은 기록 없음</button>'}</div>
      </div>
    </article>`;
  }).join('');
  $$('#subjects [data-card-id]').forEach(b => b.addEventListener('click', () => openFlash(b.dataset.flash, b.dataset.cardId)));
}

/* =========================================================================
   시험 일정 · 데이터 안내
   ========================================================================= */
function renderExam() {
  let h = `<div class="examcard"><div class="t">2026 2학기 2차고사</div><div class="d">12/07(월) ~ 12/09(수)</div>`;
  BASE.exam.forEach(d => {
    h += `<div class="dayline">${d.day}</div><table>`;
    d.rows.forEach(r => { h += `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`; });
    h += '</table>';
  });
  h += '</div>';
  h += `<div class="info"><h3>시험 순서대로 보는 우선순위</h3><ul>
    <li><b>1일차(12/07)</b> 독서와 작문 → 물리학Ⅰ : 첫 과목이라 가장 먼저 손대야 합니다</li>
    <li><b>2일차(12/08)</b> 정치 → 영어Ⅱ : 정치는 정족수·숫자 암기, 영어는 지문 구조와 문법 포인트 익히기</li>
    <li><b>3일차(12/09)</b> 생명과학 → 미적분Ⅰ : 마지막 날이라 계산 실수 줄이는 연습 위주</li>
    <li>지구과학·법과 사회는 이번 응시에서 빼서 앱에서도 제외했고, 인간과 심리·음악 감상과 비평·스포츠과학은 <b>지필 대상이 아닙니다</b></li>
  </ul></div>`;
  h += `<div class="info"><h3>이 앱의 기록으로 본 진도</h3><ul>
    <li>물리학Ⅰ — 전기(축전기)→자기→전자기 유도→반도체→파동(입자와 파동·전자기파)→특수 상대성</li>
    <li>정치 — 권력분립→정부 형태→국회(구성·입법·권한)→사법부</li>
    <li>생명과학 — 진화(유전자 풀·4요인)→분류(3역 6계·학명)→5계·식물 진화·배발생→생명윤리</li>
    <li>미적분Ⅰ — 도함수→삼차함수 개형→극값·최대최소→속도·가속도→정적분(기본정리·성질)→절댓값·대칭→넓이</li>
    <li>영어Ⅱ — Lesson 4(e-waste)→Lesson 3→문법(가정법·분사구문·병렬구조·당위성 that절)</li>
    <li>독서와 작문 — 「악의 평범성」→「로봇의 도덕적 지위」→수필·일기→「카메라와 워커」·「눈길」</li>
  </ul></div>`;
  h += `<div class="info"><h3>바로 시작</h3><div class="row">
      <button class="btn btn-sm btn-grad" type="button" data-act="timer">⏱ 30분 타이머</button>
      <button class="btn btn-sm btn-grad g-pol" type="button" data-act="recall">🙈 암기 가림막</button>
      <button class="btn btn-sm btn-grad g-calc" type="button" data-act="quiz">🎲 랜덤 퀴즈</button>
    </div></div>`;
  $('#exam').innerHTML = h;
  $$('#exam [data-act]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.act === 'timer') openTimer(); else if (b.dataset.act === 'recall') openRecall(); else openQuiz();
  }));
}
function renderInfo() {
  const dates = Object.keys(recCountByDate).length;
  const kcount = BASE.records.reduce((a, r) => a + r.k.length, 0);
  const fcount = ORDER.reduce((a, s) => a + ((SUBJ[s].focus || []).length), 0);
  let h = `<div class="info"><h3>이 앱은 무엇으로 만들었나</h3><ul>
    <li><b>기간</b> 2026-10-19(월) ~ 2026-12-01(화), 하루 1~7교시 전부</li>
    <li><b>시간표</b> 나이스플러스 2학년 2반 실제 주간 시간표 + 학사일정(학력평가·진로체험·체육행사·수능일·수행평가 이동)</li>
    <li><b>수업 기록</b> 수업 녹음 전사본·퍼플렉시티 세션 정리·공책 필기 17장 전사·BAZE 회의록·정리본·학습앱</li>
    <li><b>시험범위</b> 2026-11-30 학교 공식 시험범위표 + 2026-12-01 교과서·유인물·공책 사진에서 확인한 출제 포인트(응시 6과목 범위만)</li>
    <li>기록 <b>${BASE.records.length}건</b> · 날짜 <b>${dates}일</b> · 핵심 항목 <b>${kcount}개</b> · 출제 포인트 <b>${fcount}개</b></li>
    <li>이번 심화 콘텐츠 — 상세 카드 <b>${STATS.cards}장</b>(정의·공식·사례·비교·함정·키워드) · 퀴즈 <b>${STATS.quiz}문항</b>(해설·함정 포함)</li>
  </ul></div>`;
  h += `<div class="info"><h3>빈칸의 뜻 (지어내지 않았습니다)</h3><ul>
    <li><b>그라데이션 칸</b> = 그 교시에 실제 기록이 있음</li>
    <li><b>수업만·자료 없음</b> = 시간표상 수업은 있으나 녹음·필기·정리본이 없음</li>
    <li><b>점선 + 사선 무늬</b> = 수업이 편성되지 않은 교시(수요일 5~7교시, 금요일 6~7교시, 주말)</li>
    <li><b>‘행사’ 칸</b> = 체육행사처럼 교과 수업이 없던 날</li>
  </ul>
  <div class="warn" style="margin-top:9px">10월 초·중순과 11월 일부 날짜는 수업 녹음이 남아 있지 않아 대부분 빈칸입니다. 기록이 생기면 그 칸만 채우면 됩니다.<br><b>지구과학·법과 사회</b>는 이번 2차고사 응시에서 빠져 앱의 과목·시험 일정·기록에서 모두 제외했습니다.</div></div>`;
  h += `<div class="info"><h3>교시·과목이 시간표와 다른 기록</h3><ul>
    <li><b>옆반 자료</b> — 미적분Ⅰ(1반)·독서와 작문(옆반)은 2-2 시간표와 다른 반 수업이라 옆반 녹음을 함께 정리한 것입니다(삼각형 표시).</li>
    <li><b>교시 확인 필요</b> — 10/21 1교시 ‘물리’, 11/11 3교시 ‘국어’(영어Ⅱ 칸에서 독서와 작문으로 바로잡음), 11/13 ‘심리·정치 보충’은 라벨과 시간표가 어긋나 표시를 남겼습니다.</li>
    <li><b>방과후</b> — 교시를 특정할 수 없는 기록은 칸에 넣지 않고 그 주 카드와 상세 시트에 적었습니다.</li>
  </ul></div>`;
  h += `<div class="info"><h3>날짜만 확인되고 교시를 모르는 기록</h3><ul>
    ${BASE.unmapped.map(u => `<li><b>${shortD(u.d)}</b> ${u.s} — ${u.t} <span style="color:var(--tx3)">(${u.note})</span></li>`).join('')}
  </ul></div>`;
  h += `<div class="info enr"><h3>이번 보강에서 새로 찾은 것 · 바로잡은 것</h3>
    <table class="enr">${BASE.enrichment.map(e => `<tr><td><span class="tagnew ${e.kind}">${e.kind === 'new' ? '신규' : (e.kind === 'fix' ? '정정' : '보강')}</span></td>
      <td>${e.d.length > 7 ? e.d : shortD(e.d)}</td><td><b>${e.s}</b> ${e.t}<div style="color:var(--tx3);font-size:10.5px">${e.src}</div></td></tr>`).join('')}</table></div>`;
  h += `<div class="info"><h3>공식 범위 밖이라 넣지 않은 자료</h3><ul>
    ${(BASE.skipped || []).map(k => `<li><b>${shortD(k.d)} ${k.s}</b> — ${k.why} <span style="color:var(--tx3)">(원문은 워크스페이스에 보존)</span></li>`).join('')}
  </ul><div class="warn" style="margin-top:9px">총괄 합의 기준(응시 6과목 · 공식 시험범위 안 내용만)에 따라 화면에는 넣지 않았습니다. 카드·퀴즈도 같은 기준으로 작성했습니다.</div></div>`;
  h += `<div class="info"><h3>다른 AI가 이어 붙이는 방법 (인수인계)</h3><ul>
    <li>이 파일은 <b>단일 HTML</b>입니다. 외부 CDN·폰트·이미지 없이 동작합니다.</li>
    <li>공개 API — <code>window.ProApp</code>: <code>store</code>, <code>data</code>, <code>openCell(d,p)</code>, <code>openFlash(subj,id)</code>, <code>openQuiz({subject})</code>, <code>registerFeature(def)</code>, <code>mountSlot(id)</code></li>
    <li>저장 키는 모두 <code>pro.v1.*</code> — 다른 기능과 충돌하지 않게 자기 키를 하나 더 쓰세요.</li>
    <li>색은 CSS 변수만 사용 — <code>var(--g-kor)</code> … <code>var(--g-calc)</code>, <code>var(--tx/tx2/tx3)</code>, <code>var(--line/line2)</code>. 텍스트는 <b>4.5:1</b>을 유지해야 합니다.</li>
    <li>기능 슬롯은 <code>[data-slot="기능id"]</code> — 홈 화면의 해당 슬롯에 렌더하면 됩니다.</li>
    <li>합칠 때 확인 — 콘솔 오류 0, 390px 가로 넘침 0, 테마 2종 대비 4.5:1.</li>
  </ul></div>`;
  h += `<div class="info"><h3>원문 전사본·기존 학습앱 전수 수록 (공통 필수 요구사항)</h3>
    <ul>
      <li><b>요구</b> — 교시·과목 카드에 짧은 요약만 두지 않고, 수업 전사본 <b>원문 전체</b>와 이미 만든 <b>과목별 HTML 학습앱</b>을 앱 안에서 열람·이동.</li>
      <li><b>원문 소스</b> — <code>exports/sem2-exam2-full-archive-app.html</code>(3.8MB · 157교시 · 내장 앱 72종) · Gmail 학습 DB · BAZE 회의록 · Perplexity 세션 정리 · Drive 정리본 · 공책 필기 전사</li>
      <li><b>기존 학습앱(6과목 관련 28종 예)</b> — 악의 평범성 논술·아이히만 비교, 로봇의 도덕적 지위(일기·수필), 카메라와 워커·눈길, 정적분 기본정리·성질·활용, 삼차함수·속도가속도, 국회 권력분립·법률제정, 대통령제 vs 2원집정부제, 사법부, 가정법·e-waste, 유전·진화 단답형·유전적 부동, 생물의 분류·가타카·세포분열, 5계·식물진화·배발생, DMZ 르포·인류세</li>
      <li><b>개인정보</b> — <code>AGENTS.md</code> 규칙 3(비밀·개인정보 금지)·6(저장소 밖 반출 금지)에 따라 <b>실명·학번·연락처·이메일·다른 학생 발화</b>는 마스킹/제외하고 수업 내용·앱만 수록합니다.</li>
      <li><b>상태</b> — 이번 PR은 우리 몫 2기능까지. 원문 연동은 통합 단계 공통 슬롯(<code>data-slot="raw"</code>)으로 넘깁니다.</li>
    </ul></div>`;
  h += `<div class="info"><h3>개인정보</h3><ul>
    <li>이 파일은 공개 저장소에 올라가는 문서라 <b>전화번호·주소·다른 학생 실명·건강 기록</b>은 넣지 않았습니다.</li>
    <li>수업 내용은 과목·단원·개념 수준으로만 요약했습니다.</li>
    <li>학습 기록(카드·퀴즈·타이머)은 <b>이 브라우저 localStorage</b>에만 저장되고 서버로 보내지 않습니다.</li>
  </ul></div>`;
  $('#info').innerHTML = h;
}

/* ---- 딥링크 (#2026-11-16/1) ---- */
function openFromHash() {
  const h = location.hash.replace('#', ''); if (!h) return;
  const i = h.lastIndexOf('/'); if (i < 0) return;
  const d = h.slice(0, i), p = Number(h.slice(i + 1));
  if (/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(d) && p >= 1 && p <= 7) setTimeout(() => {
    switchView('matrix'); openCell(d, p);
    const el = document.querySelector('.cell[data-d="' + d + '"][data-p="' + p + '"]');
    if (el) el.scrollIntoView({ block: 'center' });
  }, 120);
}
window.addEventListener('hashchange', openFromHash);

/* ---- 부트 ---- */
renderHome(); buildChips(); renderWeeks(); renderSubjects(); renderExam(); renderInfo(); openFromHash();
if (T.running) toast('진행 중이던 집중 타이머가 이어집니다');
