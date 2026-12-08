/* =========================================================================
   v6 — 메가스터디형 강의 뷰 · 블로그형 날짜 블록 · 퍼플렉시티/베이즈 원본 연동
   (pickle-letsgo · 2026-12-02)  데이터: BASE / PRO / RAW / EXTRA / COURSES / SESS / VERIFY
   ========================================================================= */
(function () {
  'use strict';

  const ORDER = ['독서와작문', '물리학', '정치', '영어Ⅱ', '생명과학', '미적분Ⅰ', '법과사회'];
  const SHORT = { '독서와작문': '독', '물리학': '물', '정치': '정', '영어Ⅱ': '영', '생명과학': '생', '미적분Ⅰ': '미', '법과사회': '법' };
  const G = { '독서와작문': 'var(--g-kor)', '물리학': 'var(--g-phy)', '정치': 'var(--g-pol)', '영어Ⅱ': 'var(--g-eng)', '생명과학': 'var(--g-bio)', '미적분Ⅰ': 'var(--g-calc)', '법과사회': 'var(--g-law)' };
  const WD = ['일', '월', '화', '수', '목', '금', '토'];
  const C = { '독서와작문': '#A85A2A', '물리학': '#3E5FA8', '정치': '#6E4FA0', '영어Ⅱ': '#2C7A85', '생명과학': '#39733F', '미적분Ⅰ': '#A0454E', '법과사회': '#8A6A2A' };
  const LS = 'v6.';
  // 세션별 웹 주소 — 회차 하나 = 이 앱의 플레이어 딥링크 하나.
  // 배포본(deed.page)은 경고·광고 화면 없이 바로 열린다. 예전의 공개 미러·프록시 주소는 더 쓰지 않는다.
  const SITE = {
    home: 'https://exam2-1019-1201.deed.page/',
  };
  const sessUrl = (id) => SITE.home + '#/lecture/' + encodeURIComponent(id);
  const TABS = ['sum', 'ai', 'info8', 'info4', 'point', 'app', 'quiz', 'raw', 'src', 'web'];
  // 딥링크가 어느 탭으로 열릴지 정한다: #/lecture/<id>/<탭> → ?tab=<탭> → AI 해설(없으면 핵심 요약)
  function tabFor(id, seg) {
    if (seg && TABS.includes(seg)) return seg;
    try {
      const t = new URLSearchParams(location.search || '').get('tab');
      if (t && TABS.includes(t)) return t;
    } catch (e) { }
    return aiNote(id) ? 'ai' : 'sum';
  }
  const pl = (p) => (String(p) === '0' ? '교시 미상' : p + '교시');
  const aiNote = (id) => (typeof AINOTE !== 'undefined' && AINOTE[id]) || null;
  const CONCEPT = (subj) => (typeof CONCEPTS !== 'undefined' && CONCEPTS.subjects && CONCEPTS.subjects[subj]) || null;
  // 선생님 코멘트 모음 · 출제 유추 (data/comments.json → const TEACH)
  const CM = (typeof TEACH !== 'undefined' && TEACH && TEACH.comments) ? TEACH : { meta: {}, types: {}, comments: [], forecast: {} };
  const CM_BY_LEC = {};
  CM.comments.forEach(c => { (CM_BY_LEC[c.lec] = CM_BY_LEC[c.lec] || []).push(c); });
  const CM_TYPES = CM.types || {};
  // 회차별 내장 학습앱 104개 (data/apps97.json → const SAPP)
  const SAPPS = (typeof SAPP !== 'undefined' && Array.isArray(SAPP)) ? SAPP : [];
  const SAPP_BY_LEC = {};
  SAPPS.forEach(a => { if (a && a.lectid) SAPP_BY_LEC[a.lectid] = a; });
  // 회차별 4단 인포그래픽 106회차 × 4장 = 424장 (data/infographics4.json → const INFO4)
  const IF4 = (typeof INFO4 !== 'undefined' && INFO4 && INFO4.cards) ? INFO4.cards : {};
  const if4 = (id) => IF4[id] || null;
  const IF4_LECS = Object.keys(IF4).length;
  const IF4_CARDS = Object.keys(IF4).reduce((n, k) => n + (IF4[k] ? IF4[k].length : 0), 0);
  const IF4_ICON = { '독서와작문': 'book', '물리학': 'atom', '정치': 'gov', '영어Ⅱ': 'chat', '생명과학': 'dna', '미적분Ⅰ': 'curve', '법과사회': 'scale' };
  const IF4_Q = [['Q1', '기초 · 정의 확인'], ['Q2', '적용 · 사례 판별'], ['Q3', '함정 · 오답 유형'], ['Q4', '서술 · 비교']];
  // 8단 인포그래픽 106회차 × 8장 = 848장 (data/infographics8.json → const INFO8)
  const IF8 = (typeof INFO8 !== 'undefined' && INFO8 && INFO8.cards) ? INFO8.cards : {};
  const if8 = (id) => IF8[id] || null;
  const IF8_LECS = Object.keys(IF8).length;
  const IF8_CARDS = Object.keys(IF8).reduce((n, k) => n + (IF8[k] ? IF8[k].length : 0), 0);
  const IF8_T = [
    ['concept', 'CONCEPT', '개념·심볼', '#5b6ee1'],
    ['process', 'MECHANISM', '메커니즘', '#0e7490'],
    ['matrix', 'MATRIX', '출제 4분면', '#6d28d9'],
    ['trap_check', 'TRAPS', '함정', '#be123c'],
    ['compare', 'COMPARE', '비교·대비', '#b45309'],
    ['keywords', 'KEYWORDS', '키워드', '#0f766e'],
    ['solve_flow', 'SOLVE FLOW', '풀이 순서', '#2563eb'],
    ['checklist', 'CHECKLIST', '최종 점검', '#7c3aed'],
  ];
  const IF8_SHORT = IF8_T.reduce((o, t) => (o[t[0]] = t[2], o), {});
  // 한별 피클 수확물(채팅 7건 + BAZE 3건) — `#/tasks`
  const HARV = (typeof HARVEST !== 'undefined' && HARVEST) ? HARVEST : { chat: [], baze: [] };
  // 퍼플렉시티 학습 질문·답변 — 전수 재조사에서 새로 찾은 공부 세션(data/pplx_study.json → const PPLXQ)
  const PPLX = (typeof PPLXQ !== 'undefined' && PPLXQ) ? PPLXQ : { meta: {}, sessions: [] };
  // 퍼플렉시티에 올린 질문 원문(한별 피클 55세션 수확, PR #58)
  const QP = (typeof QUESTIONS !== 'undefined' && QUESTIONS && QUESTIONS.prompts) ? QUESTIONS.prompts : {};

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = (n) => Number(n || 0).toLocaleString('ko-KR');
  const pad = (n) => String(n).padStart(2, '0');

  /* ---------- 클립보드 (v75) — 미니앱 WebView에는 navigator.clipboard가 없거나 막힌다 ----------
     writeText 실패 → document.execCommand('copy') → 그것도 실패하면 전문을 선택 상자에 띄워 길게 눌러 복사. */
  function legacyCopy(txt) {
    try {
      const ta = document.createElement('textarea');
      ta.value = txt; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.appendChild(ta);
      ta.select(); ta.setSelectionRange(0, txt.length);
      const ok = document.execCommand && document.execCommand('copy');
      ta.remove();
      return !!ok;
    } catch (e) { return false; }
  }
  function copySelectBox(txt, label) {
    openSheet(`<div class="sheet" role="dialog" aria-modal="true" aria-label="복사할 내용">
      <div class="sheet-hd"><b>${esc(label || '복사할 내용')}</b><button class="icon-btn" data-close aria-label="닫기">${ic('close')}</button></div>
      <div class="sheet-bd">
        <p class="small muted" style="margin:0 0 8px">${nf(String(txt).length)}자 · 아래 상자를 길게 눌러 전체 선택 → 복사하세요.</p>
        <textarea class="copy-box" id="copyBox" readonly="readonly" rows="10" aria-label="복사할 텍스트">${esc(txt)}</textarea>
      </div>
    </div>`);
    const box = $('#copyBox');
    if (box) setTimeout(() => { try { box.focus(); box.select(); box.setSelectionRange(0, box.value.length); } catch (e) { } }, 30);
  }
  function copyToClipboard(txt, ok, fail) {
    const value = String(txt == null ? '' : txt);
    const legacy = () => {
      if (legacyCopy(value)) { if (ok) ok(); }
      else if (fail) fail();
      else copySelectBox(value, '복사할 내용');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try { navigator.clipboard.writeText(value).then(() => { if (ok) ok(); }).catch(legacy); }
      catch (e) { legacy(); }
    } else legacy();
  }

  /* ---------- 아이콘 (패스 3) — 장식 기호 대신 1.5px 선 SVG ---------- */
  const IPATH = {
    book: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H10a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H14a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    play: '<path d="M8 5.5v13L18 12z"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    star: '<path d="M12 4.5l2.35 4.9 5.15.7-3.75 3.65.9 5.2L12 16.5l-4.65 2.45.9-5.2L4.5 10.1l5.15-.7z"/>',
    highlight: '<path d="M4 20h16"/><path d="M7.5 16.5l7.5-7.5 3 3-7.5 7.5H7.5z"/><path d="M13.5 6.5l4 4"/>',
    timer: '<circle cx="12" cy="13" r="7"/><path d="M12 9.5V13l2.4 1.4M9.5 3h5"/>',
    clock: '<circle cx="12" cy="12" r="7.5"/><path d="M12 8v4.2l2.8 1.6"/>',
    cards: '<rect x="3.5" y="6" width="12" height="14" rx="1.5"/><path d="M7.5 3H20v13"/>',
    quiz: '<circle cx="12" cy="12" r="8"/><path d="M9.8 9.6a2.2 2.2 0 1 1 3.5 1.9c-.8.6-1.3 1.1-1.3 2.1"/><path d="M12 16.8h.01"/>',
    compare: '<path d="M4 9h12l-3-3M20 15H8l3 3"/>',
    pen: '<path d="M4 20h4L18 10l-4-4L4 16z"/><path d="M13.5 5.5l4 4"/>',
    planner: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
    alert: '<path d="M12 4.5l8.5 15h-17z"/><path d="M12 10v4M12 17h.01"/>',
    progress: '<path d="M4 12a8 8 0 1 1 8 8"/><path d="M12 12V4M4 12h8"/>',
    mask: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16"/>',
    wrong: '<circle cx="12" cy="12" r="8"/><path d="M9 9l6 6M15 9l-6 6"/>',
    target: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3.5"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/>',
    plan: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M7.5 12l2.5 2.5 6-6"/>',
    rounds: '<path d="M4 12a8 8 0 0 1 13.7-5.6M20 12a8 8 0 0 1-13.7 5.6"/><path d="M17.7 3v3.4h-3.4M6.3 21v-3.4h3.4"/>',
    ox: '<path d="M5 8a4 4 0 1 1 8 0c0 2.2-4 3.3-4 5.5"/><path d="M9 17h.01"/><path d="M15 15l4 4M19 15l-4 4"/>',
    kw: '<path d="M5 12.5l4 4L19 6.5"/>',
    forecast: '<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>',
    checklist: '<path d="M4 7h10M4 12h10M4 17h10"/><path d="M17.5 6.5l1.5 1.5 3-3"/>',
    prefs: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    quote: '<path d="M10 6H6a2 2 0 0 0-2 2v3h5V8"/><path d="M10 11c0 3-1.5 5-4 6"/><path d="M20 6h-4a2 2 0 0 0-2 2v3h5V8"/><path d="M20 11c0 3-1.5 5-4 6"/>',
    archive: '<rect x="3.5" y="4.5" width="17" height="4.5" rx="1.2"/><path d="M5 9v10a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V9M10 13h4"/>',
    expand: '<path d="M4 9V4h5M20 15v5h-5M15 4h5v5M9 20H4v-5"/>',
    flag: '<path d="M6 21V4h11l-2.2 4L17 12H6"/>',
    arrowL: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    upRight: '<path d="M7 17L17 7M9 7h8v8"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
    atom: '<circle cx="12" cy="12" r="2.2"/><ellipse cx="12" cy="12" rx="9" ry="4"/><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(120 12 12)"/>',
    gov: '<path d="M3.5 9.5L12 4l8.5 5.5"/><path d="M5.5 9.5v8M9.5 9.5v8M14.5 9.5v8M18.5 9.5v8"/><path d="M3.5 20.5h17"/>',
    chat: '<path d="M4.5 6.5A2.5 2.5 0 0 1 7 4h10a2.5 2.5 0 0 1 2.5 2.5v6A2.5 2.5 0 0 1 17 15h-4l-4.5 4v-4H7a2.5 2.5 0 0 1-2.5-2.5z"/><path d="M8.5 8.5h7M8.5 11.5h4"/>',
    dna: '<path d="M8 3c0 5 8 5 8 10s-8 5-8 8"/><path d="M16 3c0 5-8 5-8 10s8 5 8 8"/><path d="M9 6.5h6M9 17.5h6M10.5 12h3"/>',
    curve: '<path d="M4 20V4M4 20h16"/><path d="M6 17c4 0 4-11 8-11 3 0 4 5 6 6"/>',
    scale: '<path d="M12 4v16M7 20h10"/><path d="M4 8h16"/><path d="M4 8l-2 4h4zM20 8l-2 4h4z"/>',
    bulb: '<path d="M9.5 18h5M10.2 21h3.6"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.5.4.8 1 .9 1.6l.1.6h5.2l.1-.6c.1-.6.4-1.2.9-1.6A6 6 0 0 0 12 3z"/>',
    wall: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 15.2l4.6-4.6 4 4 2.6-2.6 5.8 5.8"/><circle cx="8.6" cy="9.2" r="1.4"/>',
  };
  const ic = (n, cls) => `<svg class="ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IPATH[n] || ''}</svg>`;

  /* ---------------------------------- state ---------------------------------- */
  const STORE_MEM = {};               // localStorage 대신 쓰는 메모리 사본(이번 세션 한정)
  const STORE_FAIL = { on: false };
  const store = {
    get(k, d) {
      if (Object.prototype.hasOwnProperty.call(STORE_MEM, LS + k)) { try { return JSON.parse(STORE_MEM[LS + k]); } catch (e) { return d; } }
      try { const v = localStorage.getItem(LS + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
    },
    set(k, v) {
      const str = JSON.stringify(v);
      try { localStorage.setItem(LS + k, str); delete STORE_MEM[LS + k]; } catch (e) { STORE_MEM[LS + k] = str; STORE_FAIL.on = true; }
    },
  };
  // ── 테마 7종 ── 기본 테마(힉스필드)를 맨 앞에 두고, FOLIO 2026 두 버전은 맨 뒤에 둔다.
  //    각 테마의 색·재질은 themes.css(기본 5종) · folio.css(FOLIO 2종)가 테마별로 따로 정의한다.
  const SKINS = {
    editorial: { label: '2026 에디토리얼 3D', short: '에디토리얼', desc: '옵시디언 세리프 · 스크롤 3D 씬', sw: 'linear-gradient(135deg,#07090E 46%,#C9A882 47%,#1B2A4A 100%)', def: 'dark' },
    hix: { label: '힉스필드 원장', short: '힉스필드', desc: '딥 차콜 · 실선 원장 · 인디고 1색', sw: 'linear-gradient(135deg,#0B0C10 52%,#7C6AF6 53%)', def: 'dark' },
    studio: { label: '스튜디오', short: '스튜디오', desc: '화이트·차콜 · 잉크 블루 모던', sw: 'linear-gradient(135deg,#f7f8fa,#2563eb)', def: 'light' },
    sepia: { label: '새벽 집중 웜페이퍼', short: '새벽', desc: '눈부심 줄인 미색 · 새벽 회독', sw: 'linear-gradient(135deg,#f4ecdc,#a35a1f)', def: 'light' },
    crisp: { label: '고대비 시험직전', short: '고대비', desc: '순백·순흑 · 장식 최소', sw: 'linear-gradient(135deg,#fff 45%,#000 46%)', def: 'light' },
    midnight: { label: '미드나잇 오렌지', short: '미드나잇', desc: '미드나잇 네이비 · 코랄 포인트', sw: 'linear-gradient(135deg,#0b1020,#ff7a45)', def: 'dark' },
    // v70(PR #73): FOLIO 2026 두 버전 — folio.js가 같은 정의로 다시 등록한다(초기 상태 판정용으로 여기에도 둔다).
    folio: { label: 'FOLIO 2026 · 다크 오닉스', short: '오닉스', desc: '오닉스 블랙 · 샴페인 헤어라인 · 세리프', sw: 'linear-gradient(135deg,#0a0a0c 52%,#c8a96a 53%)', def: 'dark' },
    'folio-ivory': { label: 'FOLIO 2026 · 라이트 아이보리', short: '아이보리', desc: '아이보리 페이퍼 · 잉크 세리프 · 헤어라인', sw: 'linear-gradient(135deg,#f6f2ea 52%,#c2410c 53%)', def: 'light' },
  };
  // 라이트/다크 두 판이 모두 있는 테마만 ☀/☾ 전환 버튼을 보여 준다(테마 정체성 고정).
  const SKIN_THEME_TOGGLE = { studio: true, crisp: true };
  // v82(2026-12-05, pickle-letsgo): 기본 테마 = 2026 에디토리얼 3D.
  //   저장 키를 skin4로 올려, 예전에 'hix'가 저장돼 있어도 새 기본값이 한 번 적용되게 한다(이후엔 사용자 선택 유지).
  const DEFAULT_SKIN = 'hix';
  const _skin5 = store.get('skin5', null);
  const _skin0 = SKINS[_skin5 || store.get('skin4', store.get('skin3', DEFAULT_SKIN))] ? (_skin5 || store.get('skin4', store.get('skin3', DEFAULT_SKIN))) : DEFAULT_SKIN;
  const state = {
    read: new Set(store.get('read', [])),
    mark: new Set(store.get('mark', [])),
    // 저장된 theme가 없으면 지금 테마의 고유 밝기로 시작한다(힉스필드 → 다크, 스튜디오 → 라이트).
    theme: store.get('theme', (SKINS[_skin0] && SKINS[_skin0].def) || 'dark'),
    // v60: 기본 테마를 힉스필드(딥 옵시디언 글래스)로 바꾼다. 키를 skin2로 올려
    //      예전에 'studio'가 저장돼 있어도 새 기본값이 한 번 적용되게 한다(이후엔 사용자 선택 유지).
    // v70(2026-12-05, PR #73 통합): FOLIO 2026 스킨 두 버전을 선택기에 추가하며 키를 skin3로 올린다.
    // v71(2026-12-05, pickle-hanbyeol): 기본 테마는 힉스필드. 저장값이 없거나 모르는 값이면 힉스필드로.
    skin: _skin0,
    tab: 'sum',
    sheet: null,
    base: '',          // 강의 플레이어 뒤에 깔린 기본 화면 해시 (홈·과목·아카이브…)
    baseY: 0,          // 플레이어를 열 때의 스크롤 위치 (닫으면 그 자리로)
    restore: null,     // 뒤로가기로 돌아올 때 복원할 {hash, y}
    pushed: false,     // 플레이어 해시를 history에 직접 쌓았는지
    downSheet: false,  // 배경(백드롭)에서 시작된 탭인지 — 실수 탭으로 닫히지 않게
    hlmode: false,     // 형광펜 모드
  };
  const saveRead = () => store.set('read', Array.from(state.read));
  const saveMark = () => store.set('mark', Array.from(state.mark));
  // 밝기가 한 가지인 테마(힉스필드·새벽·미드나잇·FOLIO 두 버전)는 저장된 theme 값과 무관하게
  // 테마 고유 밝기로 고정한다 — 테마 정체성이 다른 테마의 밝기로 새지 않게.
  if (!SKIN_THEME_TOGGLE[state.skin]) {
    const d = (SKINS[state.skin] && SKINS[state.skin].def) || 'light';
    if (state.theme !== d) { state.theme = d; store.set('theme', d); }
  }

  /* ---------------------------------- data ---------------------------------- */
  const T = {};                       // transcriptId -> transcript
  RAW.transcripts.forEach(t => { T[t.id] = t; });

  // 중복 회차 통합으로 사라진 ID의 옛 딥링크·북마크를 살아남은 회차로 잇는다.
  const ID_ALIAS = { t1126p5: 'h20261126p5bio', t1117p4: 'h20261117p4kor' };
  Object.keys(ID_ALIAS).forEach(old => { if (!T[old] && T[ID_ALIAS[old]]) T[old] = T[ID_ALIAS[old]]; });
  const PRO_SUB = {};                 // subject -> {cards, quiz}
  PRO.subjects.forEach(s => { PRO_SUB[s.subj] = s; });

  const CHAPTER_OF = {};              // lectureId -> chapter
  const COURSE = [];                  // [{subj, chapters:[{id,unit,title,lectures:[lecture]}]}]
  (COURSES.courses || []).forEach(c => {
    const chs = (c.chapters || []).map(ch => ({
      id: ch.id, unit: ch.unit, title: ch.title,
      lectures: (ch.lectures || []).filter(id => T[id]).map(id => T[id]),
    }));
    COURSE.push({ subj: c.subj, chapters: chs });
    chs.forEach(ch => ch.lectures.forEach(l => { CHAPTER_OF[l.id] = ch; }));
  });
  // courses에 없는(한별 피클이 추가한) 회차도 '추가 회차'로 자동 편성
  const used = new Set(Object.keys(CHAPTER_OF));
  const extraBySubj = {};
  RAW.transcripts.forEach(t => {
    if (used.has(t.id)) return;
    const subj = ORDER.includes(t.subject) ? t.subject : null;
    if (!subj) return;
    (extraBySubj[subj] = extraBySubj[subj] || []).push(t);
  });
  ORDER.forEach(subj => {
    const c = COURSE.find(x => x.subj === subj);
    const list = extraBySubj[subj];
    if (c && list && list.length) {
      const ch = { id: 'extra-' + subj, unit: '추가 회차', title: '새로 들어온 수업 · 전사본', lectures: list.sort((a, b) => (a.date + a.period) < (b.date + b.period) ? -1 : 1) };
      c.chapters.push(ch);
      ch.lectures.forEach(l => { CHAPTER_OF[l.id] = ch; });
    }
  });

  const ALL_LEC = RAW.transcripts.filter(t => ORDER.includes(t.subject) && CHAPTER_OF[t.id]);
  const LEC_BY_SUBJ = {};
  ORDER.forEach(s => { LEC_BY_SUBJ[s] = ALL_LEC.filter(l => l.subject === s).sort((a, b) => (a.date + pad(a.period)) < (b.date + pad(b.period)) ? -1 : 1); });

  /* ---------- 회차 표지 이미지 105장 (v78) ----------
     `const COVERS` — 단일본은 data:image/jpeg;base64, 분할본은 covers/<id>.jpg 상대경로.
     강의 목록·아카이브·홈 카드·플레이어 히어로에 같은 이미지를 쓴다. */
  const COV = (typeof COVERS !== 'undefined' && COVERS) ? COVERS : {};
  const coverOf = (id) => (id && COV[id]) || '';
  const LEC_SLOT = {};
  ALL_LEC.forEach(l => { LEC_SLOT[l.date + '|' + l.period + '|' + l.subject] = l.id; });
  function artCover(a) {
    if (a.tid && coverOf(a.tid)) return coverOf(a.tid);
    const k = (a.d || '') + '|' + (a.p || 0) + '|' + a.s;
    if (LEC_SLOT[k] && coverOf(LEC_SLOT[k])) return coverOf(LEC_SLOT[k]);
    const same = ALL_LEC.find(l => l.date === a.d && l.subject === a.s && coverOf(l.id));
    if (same) return coverOf(same.id);
    const day = ALL_LEC.find(l => l.date === a.d && coverOf(l.id));
    return day ? coverOf(day.id) : '';
  }
  function dayCover(list) {
    for (const a of (list || [])) { const c = artCover(a); if (c) return c; }
    return '';
  }
  const covAlt = (l) => esc(l.subject + ' ' + (Number(String(l.date).slice(5, 7)) + '월 ' + String(l.date).slice(8, 10) + '일') + ' 수업 표지');

  const SESSIONS = (SESS && SESS.sessions) || {};
  const sessOf = (id) => SESSIONS[id] || { status: 'missing', perplexity: [], baze: [] };
  const sessCount = (id) => { const s = sessOf(id); return (s.perplexity || []).length + (s.baze || []).length; };

  const APP_BY = {};                  // "date|period" -> apps
  RAW.apps.forEach(a => { const k = a.date + '|' + a.period; (APP_BY[k] = APP_BY[k] || []).push(a); });
  const appsFor = (lec) => {
    const out = [];
    const own = SAPP_BY_LEC[lec.id];                 // 1순위: 그 회차 전용 학습앱(1:1)
    if (own) out.push({ id: own.id, name: own.name, kb: own.kb, html: own.html, own: true });
    const exact = (APP_BY[lec.date + '|' + lec.period] || []);
    const same = exact.filter(a => a.subject === lec.subject);   // 같은 과목 우선(다른 반 앱이 섞이지 않게)
    (same.length ? same : exact).forEach(a => out.push(a));
    if (!out.length) RAW.apps.filter(a => a.subject === lec.subject && a.date === lec.date).forEach(a => out.push(a));
    return out;
  };

  const S = BASE.subjects || {};
  const FOCUS = (subj) => (S[subj] && S[subj].focus) || [];
  const DEEP = (subj) => ((S[subj] && S[subj].deep) || { points: [], traps: [] });

  /* ---------- archive: records + transcripts by date ---------- */
  const ARTICLES = [];
  (BASE.records || []).forEach((r, i) => {
    if (!ORDER.includes(r.s)) return;
    ARTICLES.push({ key: 'r' + i, d: r.d, p: r.p, s: r.s, t: r.t, k: r.k || [], tag: r.tag, src: r.src, kind: 'record' });
  });
  const recKey = (r) => r.d + '|' + r.p + '|' + r.s;
  const recIndex = {};
  ARTICLES.forEach(a => { recIndex[recKey(a)] = a.key; });
  // 전사본이 있는데 기록에 없는 회차는 원문 글으로 추가
  ALL_LEC.forEach(l => {
    const k = l.date + '|' + l.period + '|' + l.subject;
    if (!recIndex[k]) {
      ARTICLES.push({ key: 't-' + l.id, d: l.date, p: l.period, s: l.subject, t: l.title, k: [], src: l.source, kind: 'transcript', tid: l.id });
    }
  });
  const byDate = {};
  ARTICLES.forEach(a => { (byDate[a.d] = byDate[a.d] || []).push(a); });
  Object.values(byDate).forEach(list => list.sort((a, b) => (a.p || 0) - (b.p || 0)));
  const EVENT = BASE.events || {};

  /* ---------------------------------- helpers ---------------------------------- */
  function dLabel(d) { const x = new Date(d + 'T00:00:00'); return { dd: pad(x.getDate()), mm: x.getMonth() + 1 + '월', wd: WD[x.getDay()], full: `${x.getMonth() + 1}월 ${x.getDate()}일 (${WD[x.getDay()]})` }; }
  function lecStatus(l) {
    const s = sessOf(l.id);
    const p = (s.perplexity || []).length, b = (s.baze || []).length;
    if (!p && !b) return 'none';
    return (p && b) ? 'ok' : 'part';
  }
  function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }
  function dayKey(d) { return d; }
  function outline(body) {
    const lines = String(body || '').split(/\r?\n/);
    const out = [];
    for (const ln of lines) {
      const s = ln.trim();
      if (!s) continue;
      if (/^#{1,4}\s+/.test(s) || /^[■●•◆]\s*/.test(s) || /^\d{1,2}[.)]\s+/.test(s)) {
        out.push(s.replace(/^#{1,4}\s+/, '').replace(/^[■●•◆]\s*/, '').slice(0, 80));
      }
      if (out.length >= 7) break;
    }
    return out;
  }
  function excerpt(body, n) {
    const s = String(body || '').replace(/\r/g, '').replace(/^#.*$/gm, '').replace(/\n{2,}/g, '\n').trim();
    return s.slice(0, n || 900);
  }
  function relatedTranscripts(a) {
    if (a.kind === 'transcript') return [T[a.tid]].filter(Boolean);
    return ALL_LEC.filter(l => l.date === a.d && (l.period === a.p || l.subject === a.s))
      .sort((x, y) => (x.period === a.p ? -1 : 0) - (y.period === a.p ? -1 : 0));
  }
  const dday = () => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const ex = new Date(2026, 11, 7);
    return Math.round((ex - today) / 86400000);
  };

  /* ---------------------------------- shell ---------------------------------- */
  function chrome(route) {
    const nav = [
      ['#/', '홈', '홈'], ['#/today', '오늘', '오늘'], ['#/handwrite', '손필기', '손필기'], ['#/d3', examInfo().label, examInfo().label], ['#/courses', '강의', '강의'], ['#/mock', '실전', '실전'],
      ['#/review', '복습', '복습'], ['#/progress', '진도', '진도'],
      ['#/hub', '기능 ' + FEATURES.length, '기능'], ['#/study-tools', '학습 도구', '도구50'], ['#/tools', '도구', '도구'], ['#/calendar', '캘린더', '일정'], ['#/archive', '아카이브', '기록'],
      ['#/apps', '학습앱', '앱'], ['#/lectures', '강의 영상', '영상'], ['#/textbooks', '교과서', '교과서'], ['#/info8', '인포 8단', '인포'], ['#/cheat', '치트', '치트'], ['#/comments', '코멘트', '코멘트'], ['#/tasks', '과제', '과제'], ['#/pplx', '질문', '질문'], ['#/links', '링크', '링크'], ['#/data', '데이터', '데이터'],
    ];
    // 모바일 하단바 순서 — 자주 쓰는 것(홈·강의·시험·학습앱·캘린더·과제·치트·인포)을 앞에 두고 나머지는 좌우 스크롤.
    const MOB_LIST = ['#/', '#/today', '#/handwrite', '#/courses', '#/d3', '#/lectures', '#/textbooks', '#/review', '#/progress', '#/apps', '#/calendar', '#/tasks', '#/cheat', '#/info8', '#/mock', '#/hub', '#/study-tools', '#/tools', '#/archive', '#/comments', '#/pplx', '#/links', '#/data'];
    const MOB = new Set(MOB_LIST);
    const on = (h) => (h === '#/' ? route === '#/' || route === '' : route.startsWith(h)) ? ' class="on"' : '';
    return `
    <header class="hdr"><div class="wrap hdr-in">
      <a class="brand" href="#/" aria-label="홈">
        <span class="brand-mark" aria-hidden="true">${ic('book')}</span>
        <span class="brand-txt"><span class="brand-kicker">2026 2학기</span><span class="brand-name">2차고사</span></span>
      </a>
      <nav class="nav" aria-label="주요 메뉴">
        ${nav.map(([h, t]) => `<a href="${h}"${on(h)}>${t}</a>`).join('')}
      </nav>
      <div class="hdr-act">
        <button class="btn btn-sm v111-viewbtn" data-v111-view aria-pressed="false" title="폰용·웹용 보기 전환"><span class="vv-t">폰용</span> 보기</button>
        <button class="btn btn-sm v111-allbtn" data-v111-all aria-haspopup="dialog" title="앱의 모든 메뉴 (전체 보기)">☰ 전체 메뉴</button>
        <details class="skindd"><summary aria-label="테마 선택"><i></i>${esc(SKINS[state.skin].short)}</summary>
          <div class="skinmenu" role="group" aria-label="테마 8종과 배경화면">${Object.entries(SKINS).map(([k, s]) => `<button data-set-skin="${k}" class="${state.skin === k ? 'on' : ''}" aria-pressed="${state.skin === k}"><span class="sw" style="background:${s.sw}"></span><span>${esc(s.label)}<small>${esc(s.desc)}</small></span>${k === DEFAULT_SKIN ? '<span class="sp-tag">기본</span>' : ''}</button>`).join('')}
            <div class="skinmenu-sep" aria-hidden="true"></div>
            <button data-act="wp" aria-haspopup="dialog" aria-label="배경화면 10종 고르기"><span class="sw wp-sw"></span><span>배경화면 10종<small>테마와 별도 · 지금: ${document.documentElement.hasAttribute('data-wp') ? '적용 중' : '없음'}</small></span></button></div>
        </details>
        <button class="icon-btn" data-v67="zen" title="집중 모드 (F)" aria-label="집중 모드 켜기·끄기" aria-pressed="${document.documentElement.hasAttribute('data-zen')}">${ic('target')}</button>
        ${SKIN_THEME_TOGGLE[state.skin] ? `<button class="icon-btn" data-act="theme" title="라이트/다크 전환" aria-label="라이트·다크 전환">${ic(state.theme === 'dark' ? 'sun' : 'moon')}</button>` : ''}
        ${v95ViewMenu()}
      </div>
    </div></header>
    ${d3Bar()}
    <nav class="tabbar" aria-label="모바일 메뉴"><a href="#/" class="v111-all" data-v111-all aria-haspopup="dialog">전체</a>${MOB_LIST.map(h => nav.find(x => x[0] === h)).filter(Boolean).map(([h, t, sh]) => `<a href="${h}"${on(h)}>${sh || t}</a>`).join('')}</nav>`;
  }
  function footer() {
    const linked = ALL_LEC.filter(l => sessCount(l.id)).length;
    return `<footer class="footer"><div class="wrap">${v100Footer()}<div class="row">
      <div><b>태인고등학교 2학년 2학기 · 2차고사 공부앱</b> · ${esc(examInfo().label)} 기준 자동 표시 (v132 · 2026-12-08 · 실제 교과서 대조 — 출판사·저자·단원·쪽수 정정, 과목명 물리학·생명과학 통일)<br>
      응시 ${EXAM_SUBJECTS.length}과목 + 참고 ${NON_EXAM.length}과목(법과사회) · 학교 공지 범위 ${OFFICIAL_SCOPE_SUBJECTS.length}과목 · 강의 ${ALL_LEC.length}개 · 내장 학습앱 ${SAPPS.length}개(1:1) · 원본 링크 ${linked}개 연결 · AI 해설 ${ALL_LEC.filter(l => aiNote(l.id)).length}개 · 실전 모의고사 ${MOCK_ALL.length}문항 · 치트시트 ${Object.keys(V7CHEAT.items || {}).length}과목 · 선생님 코멘트 ${CM.comments.length}건 · 인포그래픽 ${nf(IF8_CARDS)}장</div>
      <div>퍼플렉시티 · 베이즈 AI 원본은 로그인 계정에서 열립니다.<br><a href="https://baze136.deed.page/" target="_blank" rel="noopener noreferrer">베이즈 136건 지메일 DB 아카이브 (baze136.deed.page)</a><br>개인정보(급우 이름 등)는 AGENTS.md 3조에 따라 ○○ 처리했습니다.<br>학생이 만든 학습 도구입니다 · 학교 공식 발행물 아님.</div>
    </div></div></footer>`;
  }

  /* ---------------------------------- home ---------------------------------- */
  function homeView() {
    const total = ALL_LEC.length;
    const readN = ALL_LEC.filter(l => state.read.has(l.id)).length;
    const linked = ALL_LEC.filter(l => sessCount(l.id)).length;
    const plain = total - linked;
    const days = Object.keys(byDate).length;
    return `${chrome('#/')}
    <main class="wrap">
      ${editorialHero()}
      ${v110HomeHandwrite()}
      ${v67HomeTop()}
      ${v99Banners()}
      ${v95ScopeBoard()}
      <section class="brief">
        <div class="brief-hd">
          <div class="brief-title">
            <h1>태인고등학교 2학년 2학기 · 2차고사</h1>
            <div class="brief-meta">
              <span class="dtag">${esc(examInfo().label)}</span>
              <span>${esc(v67NextText())}</span>
              <span>응시 ${EXAM_SUBJECTS.length}과목 · ${total}회차</span>
              <span>원본 연동 ${linked}/${total}</span>
              <span>회독 ${roundTotal()}회</span>
            </div>
          </div>
          <a class="btn btn-pri" href="#/d3">${esc(examInfo().label)} 집중 모드</a>
        </div>
        <div class="exam-strip" aria-label="시험 시간표 요약">
          ${EXAM_DAYS.map(day => `<div class="day"><b>${esc(day.lab)} · ${esc(day.note)}</b>${day.slots.map(sl => `<div class="slot"><span>${sl.p}교시</span><a href="#/scope">${esc(sl.subjs.join(' · '))}</a><small class="scope-time" title="${esc(sl.label)}">${esc(sl.time)}</small></div>`).join('')}</div>`).join('')}
        </div>
        <p class="small muted" style="margin:10px 2px 0">응시 ${EXAM_SUBJECTS.length}과목 · 지구과학·법과사회는 응시하지 않습니다. 시간표 원문 표기(물리학/지구과학·정치/법과사회)와 과목별 범위는 <a href="#/scope">공식 시험범위</a>에 있습니다.</p>
        <div class="subj-progress" aria-label="과목별 진도">
          ${ORDER.map(subj => {
        const lec = LEC_BY_SUBJ[subj] || [];
        const rn = lec.filter(l => state.read.has(l.id)).length;
        const rt = lec.reduce((n, l) => n + roundsOf(l.id), 0);
        return `<div class="sp-item"><div class="sp-hd"><b>${esc(subj)}</b><span>${rn}/${lec.length} 읽음 · 회독 ${rt}</span></div><div class="sp-bar"><i style="width:${pct(rn, lec.length)}%"></i></div></div>`;
      }).join('')}
        </div>
        <div class="brief-actions">
          <a class="btn btn-sm" href="#/today">오늘 자동 배정·교시 타이머</a>
          <a class="btn btn-sm" href="#/review">오답 간격 반복</a>
          <a class="btn btn-sm" href="#/progress">준비도 대시보드</a>
          <a class="btn btn-sm" href="#/mock">실전 ${MOCK_ALL.length}문항</a>
          <a class="btn btn-sm" href="#/hub">기능 ${FEATURES.length}가지</a>
          <a class="btn btn-sm" href="#/plus10">신규 기능 10종</a>
          <a class="btn btn-sm" href="#/cheat">10분 치트시트</a>
          <a class="btn btn-sm" href="#/comments">선생님 코멘트 ${CM.comments.length}건</a>
          <a class="btn btn-sm" href="#/apps">학습앱 ${SAPPS.length}개</a>
          <a class="btn btn-sm" href="#/courses">강의실</a>
          <a class="btn btn-sm" href="#/calendar">주별 캘린더</a>
          <a class="btn btn-sm" href="#/scope">공식 시험범위</a>
          <a class="btn btn-sm" href="#/archive">날짜별 아카이브</a>
          <a class="btn btn-sm" href="#/links">세션 링크</a>
        </div>
      </section>

      ${v95Graphs()}
      ${v95Tables()}

      <section class="sec" style="border-top:0;padding-top:16px">
        <div class="sec-hd">
          <div><h2>${esc(planTitle())}</h2><p>${examInfo().phase === 'before' ? '토요일 1일차 과목, 일요일 2·3일차 과목. 체크는 이 브라우저에 저장됩니다.' : '당일 과목의 10분 요약만 봅니다.'}</p></div>
          <a class="btn btn-sm" href="#/d3">${esc(examInfo().label)} 모드 열기</a>
        </div>
        <div class="d3cols">
          ${planDays().map(d => {
      const dn = d.tasks.filter(t => planOn(d.key + '|' + t.s)).length;
      return `<div class="d3day ${d.d.getTime() === examInfo().today.getTime() ? 'now' : ''}">
              <div class="d3day-hd"><b>${esc(d.lab)}</b><span class="tag">${esc(d.focus)}</span></div>
              <div class="small muted">${dn}/${d.tasks.length} 완료</div>
              ${d.tasks.slice(0, 3).map(t => { const k = d.key + '|' + t.s; const on = planOn(k); return `<label class="d3task ${on ? 'done' : ''}"><input type="checkbox" data-plan="${esc(k)}" ${on ? 'checked' : ''}><span><b>${esc(t.s)}</b><em>${t.min}분</em></span></label>`; }).join('')}
              ${d.tasks.length > 3 ? `<div class="small muted">+ ${d.tasks.length - 3}개 더 — ${esc(examInfo().label)} 모드에서 전체 보기</div>` : ''}
            </div>`;
    }).join('')}
        </div>
      </section>

      <section class="sec">
        <div class="sec-hd">
          <div><h2>과목별 강의실</h2><p>단원을 열면 강의가 나옵니다. 강의를 누르면 플레이어가 열립니다.</p></div>
          <a class="btn btn-sm" href="#/courses">전체 커리큘럼</a>
        </div>
        <div class="grid g-subj">
          ${ORDER.map(subj => {
      const lec = LEC_BY_SUBJ[subj] || [];
      const chs = (COURSE.find(c => c.subj === subj) || { chapters: [] }).chapters.length;
      const rn = lec.filter(l => state.read.has(l.id)).length;
      const meta = S[subj] || {};
      return `<a class="subj-card" href="#/course/${encodeURIComponent(subj)}" style="--g:${G[subj]}">
              <span class="bar"></span>
              <div class="subj-top">
                <div><div class="subj-name">${esc(subj)}</div><div class="small muted" style="margin-top:4px">${esc(meta.exam || '')}</div></div>
                <span class="dot-g" style="background:${G[subj]}">${SHORT[subj]}</span>
              </div>
              <div class="subj-scope">${esc(meta.scope || '')}</div>
              <div class="subj-foot">
                <span class="chip">${chs}단원 · ${lec.length}강의</span>
                <span class="mini"><span class="track"><i style="width:${pct(rn, lec.length)}%;background:${G[subj]}"></i></span><span>${pct(rn, lec.length)}%</span></span>
              </div>
            </a>`;
    }).join('')}
        </div>
      </section>

      <section class="sec">
        <div class="sec-hd"><div><h2>최근 강의</h2><p>최근 수업 6건. 누르면 요약·AI 해설·원문·원본 링크가 열립니다.</p></div></div>
        <div class="grid g-2">
          ${ALL_LEC.slice().sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 6).map(l => lecRow(l)).join('')}
        </div>
      </section>

      <section class="sec">
        <div class="sec-hd">
          <div><h2>날짜 블록 아카이브</h2><p>${(() => { const ds = ALL_LEC.map(l => l.date).filter(Boolean).sort(); const f = d => d.slice(5, 7).replace(/^0/, '') + '/' + d.slice(8, 10); return ds.length ? f(ds[0]) + ' ~ ' + f(ds[ds.length - 1]) : '10/19 ~ 12/02'; })()} · ${days}일의 기록. 날짜 블록을 누르면 그날의 글이 펼쳐집니다.</p></div>
          <a class="btn btn-sm" href="#/archive">전체 보기</a>
        </div>
        <div class="grid g-3">
          ${Object.keys(byDate).sort().reverse().slice(0, 6).map(d => {
      const L = dLabel(d); const list = byDate[d];
      const dc = dayCover(list);
      return `<a class="fcard${dc ? ' has-cv' : ''}" href="#/day/${d}">
              ${dc ? `<div class="cv-banner"><img src="${dc}" alt="${esc(L.mm + ' ' + L.dd + ' 수업 표지')}" loading="lazy" decoding="async"></div>` : ''}
              <div class="fmeta"><span class="chip">${L.mm} ${L.dd} · ${L.wd}</span><span class="badge">${list.length}건</span></div>
              <h3>${esc(list[0].t)}</h3>
              <p>${list.slice(1, 3).map(x => esc(x.t)).join(' · ') || esc(list[0].src || '')}</p>
            </a>`;
    }).join('')}
        </div>
      </section>

      <section class="sec">
        <div class="sec-hd"><div><h2>오늘의 도구</h2><p>타이머·플래시카드·퀴즈·플래너. 진도와 북마크는 이 브라우저에 저장됩니다.</p></div><a class="btn btn-sm" href="#/tools">도구 전체</a></div>
        <div class="grid g-3">
          ${[['timer', 'timer', '포모도로 타이머', '25분 집중 · 5분 휴식'], ['flash', 'cards', '플래시카드', '과목별 카드 뒤집기'], ['quiz', 'quiz', '랜덤 퀴즈', TOOLS.quiz[2]], ['scope', 'checklist', '남은 범위 체크', '단원별 남음·1회독·완벽'], ['sleep', 'moon', '수면·컨디션', '권장 취침·카페인 컷'], ['plan3', 'plan', planTitle(), planDays().map(p => p.lab.split(' · ')[0]).join('·') + ' 체크'], ['rounds', 'rounds', '회독 카운터', '강의별 읽은 횟수'], ['ox', 'ox', 'OX 퀴즈', '함정 문장 20문항'], ['cheat', 'cards', '10분 치트시트', '시험 직전 ' + APP_STUDY_SUBJECTS.length + '과목']]
        .map(([k, i, t, s]) => `<button class="tool" data-tool="${k}"><span class="ti">${ic(i)}</span><b>${t}</b><span>${s}</span></button>`).join('')}
        </div>
      </section>
    </main>${footer()}`;
  }

  function lecRow(l, inChapter, idx) {
    const ch = CHAPTER_OF[l.id] || {};
    const st = lecStatus(l);
    const L = dLabel(l.date);
    const cv = coverOf(l.id);
    const tags = `<span class="tags">
        <span class="badge ${st === 'ok' ? 'ok' : st === 'part' ? 'part' : 'miss'}">${st === 'ok' ? '원본 연동' : st === 'part' ? '일부 연동' : '원문만'}</span>
        ${aiNote(l.id) ? '<span class="badge ai">AI 해설</span>' : ''}
        ${state.read.has(l.id) ? '<span class="badge ok">읽음</span>' : ''}
      </span>`;
    const meta = `<span>${L.mm} ${L.dd}(${L.wd}) · ${l.period}교시 · ${nf(l.chars)}자</span>`;
    if (inChapter) {
      return `<button class="lecture flat" data-lect="${l.id}" style="--g:${G[l.subject]}">
      <span class="cv-th${cv ? '' : ' no-cv'}">${cv ? `<img src="${cv}" alt="${covAlt(l)}" loading="lazy" decoding="async">` : ''}${idx != null ? `<span class="cv-no">${pad(idx + 1)}</span>` : ''}<span class="cv-play">${ic('play')}</span></span>
      <span class="lt"><b>${esc(l.title)}</b>${meta}</span>
      ${tags}
    </button>`;
    }
    return `<button class="lecture card" data-lect="${l.id}" style="--g:${G[l.subject]};border-radius:12px">
      <span class="cv-top${cv ? '' : ' no-cv'}">${cv ? `<img src="${cv}" alt="${covAlt(l)}" loading="lazy" decoding="async">` : `<span class="cv-fb">${ic('book')}</span>`}<span class="cv-play">${ic('play')}</span></span>
      <span class="cv-body">
        <span class="lt"><b>${esc(l.title)}</b>${meta}</span>
        ${tags}
      </span>
    </button>`;
  }

  /* ---------------------------------- courses ---------------------------------- */
  function coursesView(subj) {
    const active = subj || ORDER[0];
    const c = COURSE.find(x => x.subj === active) || { chapters: [] };
    const lecAll = LEC_BY_SUBJ[active] || [];
    const rn = lecAll.filter(l => state.read.has(l.id)).length;
    const meta = S[active] || {};
    return `${chrome('#/courses')}
    <main class="wrap">
      <section class="course-head">
        <span class="eyebrow">강의실 · ${esc(meta.exam || '')}</span>
        <h1 class="course-title">${esc(active)} <span class="muted" style="font-weight:500;font-size:.55em">${lecAll.length}강의 · ${c.chapters.length}단원</span></h1>
        <p class="lead muted" style="margin-top:8px">${esc(meta.scope || '')}</p>
      </section>
      <div class="course-layout">
        <aside class="rail" aria-label="과목 선택">
          ${ORDER.map(s => `<a href="#/course/${encodeURIComponent(s)}" class="${s === active ? 'on' : ''}"><span class="sw" style="background:${G[s]}"></span>${esc(s)}</a>`).join('')}
        </aside>
        <div>
          <div style="display:flex;gap:12px;align-items:center;margin-bottom:16px;flex-wrap:wrap">
            <span class="chip dot">${rn}/${lecAll.length} 읽음</span>
            <span class="chip">${lecAll.filter(l => sessCount(l.id)).length}강의 원본 연동</span>
            <span class="chip">${nf(lecAll.reduce((n, l) => n + l.chars, 0))}자</span>
            <button class="btn btn-sm" data-tool="focus" data-subj="${esc(active)}">출제 포인트만 보기</button>
          </div>
          ${conceptGuide(active)}
          <div class="overview" style="--ov:${C[active] || '#6366f1'}">
            <div>
              <h4>시험 범위</h4>
              <div class="ov-focus">${FOCUS(active).slice(0, 3).map(f => `<div class="fi">${f}</div>`).join('')}</div>
            </div>
            <div class="ov-side">
              <h4>한눈에</h4>
              <div style="display:flex;gap:8px;flex-wrap:wrap"><span class="chip">${esc(meta.exam || '')}</span><span class="chip">${esc(meta.scope || '')}</span></div>
              <div class="small muted" style="margin-top:4px">${esc((DEEP(active).points || []).length)}개 보강 포인트 · ${esc((DEEP(active).traps || []).length)}개 함정</div>
            </div>
          </div>
          ${c.chapters.length ? c.chapters.map((ch, i) => `
            <section class="chapter card">
              <div class="chapter-hd">
                <div><div class="chapter-unit">${esc(ch.unit || '')}</div><h3>${esc(ch.title || '')}</h3></div>
                ${c.chapters.length > 1 ? `<span class="num">${pad(i + 1)} / ${pad(c.chapters.length)}</span>` : ''}
              </div>
              ${ch.lectures.map((l, li) => lecRow(l, true, li)).join('')}
            </section>`).join('') : `<div class="empty">이 과목의 강의가 아직 없습니다.</div>`}
        </div>
      </div>
    </main>${footer()}`;
  }

  function conceptGuide(subj) {
    const g = CONCEPT(subj);
    if (!g || !g.concepts || !g.concepts.length) return '';
    return `<section class="card cguide" style="--g:${G[subj]}">
      <div class="chapter-hd">
        <div><div class="chapter-unit">개념 가이드</div><h3>${esc(subj)} 시험 범위 개념 ${g.concepts.length}개</h3></div>
        <span class="num">공개 자료 기준</span>
      </div>
      <div class="cg-wrap">
        ${g.concepts.map((c, i) => `<details class="cg">
          <summary><span class="cg-n">${pad(i + 1)}</span><span class="cg-t"><b>${esc(c.title)}</b><span>${esc(c.summary || '')}</span></span></summary>
          <div class="cg-body">
            ${(c.paragraphs || []).map(p => `<p>${esc(p)}</p>`).join('')}
            ${c.diagram && c.diagram.nodes && c.diagram.nodes.length ? `<div class="cg-diag"><b>${esc(c.diagram.title || '한눈에 보기')}</b>
              <div class="focus-list">${c.diagram.nodes.map(n => `<div class="fi"><b>${esc(n.label || '')}</b> — ${esc(n.detail || '')}</div>`).join('')}</div></div>` : ''}
            ${c.check && c.check.length ? `<div class="cg-check"><b>스스로 점검</b><div class="focus-list">${c.check.map(q => `<div class="fi">${esc(q)}</div>`).join('')}</div></div>` : ''}
            ${c.caution ? `<div class="note">${esc(c.caution)}</div>` : ''}
            ${c.sources && c.sources.length ? `<div class="cg-src">${c.sources.map(s => s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title || s.url)}</a>` : `<span>${esc(s.title || '')}</span>`).join('')}</div>` : ''}
          </div></details>`).join('')}
      </div>
      ${g.caution ? `<div class="note" style="margin:0 18px 16px">${esc(g.caution)}</div>` : ''}
    </section>`;
  }

  /* ---------------------------------- archive ---------------------------------- */
  /* ------------------------------- calendar ------------------------------- */
  // v82: 12/03 1교시 정치(bz1203pol)까지 캘린더에 들어오도록 끝을 12/03으로 늘린다.
  //     10/08 6교시 생명과학처럼 창 밖(이전) 기록과 교시 미상(period=0) 13건은
  //     아래 '교시 미상·기타 일정' 카드에서 따로 모두 보여 준다.
  const CAL_START = '2026-10-19', CAL_END = '2026-12-03';
  const CAL_TODAY = (() => { const _d = new Date(); return _d.getFullYear() + '-' + pad(_d.getMonth() + 1) + '-' + pad(_d.getDate()); })();   // v131 — 실제 오늘
  const CELL = {};                                  // "date|period" -> [{type,data}]
  ALL_LEC.forEach(l => {
    const k = l.date + '|' + l.period;
    (CELL[k] = CELL[k] || []).unshift({ type: 'lec', d: l });
  });
  ARTICLES.forEach(a => {
    if (a.kind !== 'record') return;
    const k = a.d + '|' + (a.p || 0);
    (CELL[k] = CELL[k] || []).push({ type: 'art', d: a });
  });
  function calWeeks() {
    const out = [];
    let cur = null;
    const end = new Date(CAL_END + 'T00:00:00');
    for (let d = new Date(CAL_START + 'T00:00:00'); d <= end; d.setDate(d.getDate() + 1)) {
      const dow = d.getDay();
      if (dow === 0 || dow === 6) continue;             // 주말 제외
      const iso = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      if (!cur || dow === 1) { cur = { no: out.length + 1, days: [] }; out.push(cur); }
      cur.days.push({ iso, dow, dd: pad(d.getDate()), mm: d.getMonth() + 1, wd: WD[dow] });
    }
    out.forEach(w => {
      w.from = w.days[0]; w.to = w.days[w.days.length - 1];
      w.label = `${w.from.mm}/${w.from.dd} – ${w.to.mm}/${w.to.dd}`;
    });
    return out;
  }
  function shortT(t) {
    const parts = String(t || '').split('—');
    let x = parts.length > 1 ? parts.slice(1).join('—').trim() : String(t || '');
    x = x.replace(/^\d{1,2}\/\d{1,2}\s*/, '').replace(/^\(?[^)]{0,12}\)?\s*/, m => /옆반|방과후/.test(m) ? '' : m).trim();
    return x.replace(/\s*\(앱 본문 전재\)|\s*\(세션 정리\)|\s*\(기록\)/g, '');
  }
  function calBadge(l) {
    const s = sessOf(l.id), p = (s.perplexity || []).length, b = (s.baze || []).length;
    if (p && b) return ['원본', 'ok'];
    if (p || b) return ['일부', 'part'];
    return ['요약', 'none'];
  }
  // 같은 날·같은 교시에 회차가 겹친 칸(+N)은 첫 회차만 열지 않고 목록 시트를 띄운다.
  function calListSheet(dateIso, period) {
    const list = (CELL[dateIso + '|' + period] || []);
    const d = dLabel(dateIso);
    const ds = `${+dateIso.slice(5, 7)}/${dateIso.slice(8, 10)}`;   // '10월/21' 대신 '10/21'
    const rows = list.map((x, i) => {
      if (x.type === 'lec') {
        const l = x.d, [bt] = calBadge(l);
        return `<button class="post cal-pick" data-lect="${l.id}" data-cal-pick="1"><span class="pi">${String(i + 1).padStart(2, '0')}</span><span class="pt">${esc(l.subject)} · ${esc(l.title)}</span><span class="pd">${esc(pl(l.period))} · ${bt} · ${l.body ? Math.round(l.body.length / 100) / 10 + 'k자' : '요약'}</span></button>`;
      }
      const a = x.d;
      return `<button class="post cal-pick" data-art="${a.key}" data-cal-pick="1"><span class="pi">${String(i + 1).padStart(2, '0')}</span><span class="pt">${esc(a.s)} · ${esc(a.t)}</span><span class="pd">기록</span></button>`;
    }).join('');
    return `<div class="sheet" data-sheet><div class="sheet-in" role="dialog" aria-modal="true" aria-label="${esc(ds + ' ' + pl(period) + ' 겹친 기록')}">
      <div class="sheet-hd"><div class="grab"></div><div class="sheet-title"><div class="kicker">${esc(ds + ' (' + d.wd + ') · ' + pl(period))}</div><h2>겹친 기록 ${list.length}건</h2></div>
      <button class="icon-btn" data-close aria-label="닫기">${ic('close')}</button></div>
      <div class="sheet-body"><p class="small muted" style="margin:0 0 10px">같은 날·같은 교시에 회차가 겹쳐 첫 회차만 열리지 않도록 목록으로 보여 줍니다. 열고 싶은 회차를 고르세요.</p>
      <div class="stack">${rows}</div></div></div></div>`;
  }
  // 창(10/19~12/03) 밖 기록과 교시 미상(period=0) 기록 — 105회차가 캘린더에서도 빠짐없이 열리게.
  function calLoose() {
    const out = [];
    ALL_LEC.forEach(l => {
      const p = String(l.period);
      if (p === '0' || l.date < CAL_START || l.date > CAL_END) out.push({ type: 'lec', d: l });
    });
    ARTICLES.forEach(a => {
      if (a.kind !== 'record') return;
      if (String(a.p || 0) === '0' || a.d < CAL_START || a.d > CAL_END) out.push({ type: 'art', d: a });
    });
    return out.sort((x, y) => (x.d.date || x.d.d) < (y.d.date || y.d.d) ? 1 : -1);
  }
  function calLooseHTML() {
    const L = calLoose();
    if (!L.length) return '';
    return `<div class="cal-loose" id="calLoose">
      <div class="cal-cap"><b>교시 미상 · 기타 일정</b><span>${L.length}건</span><em>창 밖 기록 포함</em></div>
      <div class="stack cal-loose-list">${L.map(x => {
      if (x.type === 'lec') {
        const l = x.d, [bt, bk] = calBadge(l);
        const why = String(l.period) === '0' ? '교시 미상' : l.date < CAL_START ? '창 이전' : '창 이후';
        return `<button class="post cal-loose-i" data-lect="${l.id}"><span class="pi">${esc(String(l.date).slice(5).replace('-', '/'))}</span><span class="pt">${esc(l.subject)} · ${esc(l.title)}</span><span class="pd"><span class="anno">${esc(why)}</span>${why === '교시 미상' ? '' : ' · ' + esc(pl(l.period))} · <span class="cc-b ${bk}">${bt}</span> · ${l.body ? Math.round(l.body.length / 100) / 10 + 'k자' : '요약'}</span></button>`;
        }
        const a = x.d;
        return `<button class="post cal-loose-i" data-art="${a.key}"><span class="pi">${esc(String(a.d).slice(5).replace('-', '/'))}</span><span class="pt">${esc(a.s)} · ${esc(a.t)}</span><span class="pd"><span class="anno">${String(a.p || 0) === '0' ? '교시 미상' : '창 밖'}</span> · 기록</span></button>`;
      }).join('')}</div></div>`;
  }
  function calCell(dateIso, period) {
    const list = (CELL[dateIso + '|' + period] || []);
    if (!list.length) return `<div class="cal-cell empty" aria-hidden="true"></div>`;
    // 겹침: 회차가 2건 이상이면 선택 시트로. 회차 1 + 기록 N 은 회차를 바로 열고 +N만 표시.
    const nLec = list.filter(x => x.type === 'lec').length;
    if (nLec > 1 || (!nLec && list.length > 1)) {
      const lec = list.find(x => x.type === 'lec');
      const subj = lec ? lec.d.subject : list[0].d.s;
      const title = lec ? lec.d.title : list[0].d.t;
      const [bt, bk] = lec ? calBadge(lec.d) : ['기록', 'none'];
      return `<button class="cal-cell has multi" data-cal-list="${dateIso}|${period}" style="--c:${C[subj] || '#6366f1'}" title="${esc(subj + ' · ' + title + ' 외 ' + (list.length - 1) + '건')}">
        <span class="cc-sub">${esc(SHORT[subj] || '')}<i>·</i>${esc(subj)}</span>
        <span class="cc-t">${esc(shortT(title))}</span>
        <span class="cc-b ${bk}">${bt}</span><span class="cc-x">+${list.length - 1}</span></button>`;
    }
    const lec = list.find(x => x.type === 'lec');
    if (lec) {
      const l = lec.d, [bt, bk] = calBadge(l);
      const extra = list.length > 1 ? `<span class="cc-x">+${list.length - 1}</span>` : '';
      return `<button class="cal-cell has" data-lect="${l.id}" style="--c:${C[l.subject] || '#6366f1'}" title="${esc(l.subject + ' · ' + l.title + (list.length > 1 ? ' 외 기록 ' + (list.length - 1) + '건' : ''))}">
        <span class="cc-sub">${esc(SHORT[l.subject] || '')}<i>·</i>${esc(l.subject)}</span>
        <span class="cc-t">${esc(shortT(l.title))}</span>
        <span class="cc-b ${bk}">${bt}</span>${extra}</button>`;
    }
    const a = list[0].d;
    return `<button class="cal-cell rec" data-art="${a.key}" style="--c:${C[a.s] || '#6366f1'}" title="${esc(a.s + ' · ' + a.t)}">
      <span class="cc-sub">${esc(SHORT[a.s] || '')}<i>·</i>${esc(a.s)}</span>
      <span class="cc-t">${esc(shortT(a.t))}</span>
      <span class="cc-b none">기록</span></button>`;
  }
  function calendarView() {
    const ws = calWeeks();
    let nCell = 0, nLec = 0, nLink = 0;
    ws.forEach(w => w.days.forEach(d => {
      for (let p = 1; p <= 7; p++) {
        const list = CELL[d.iso + '|' + p] || [];
        if (!list.length) continue;
        nCell++;
        const lec = list.find(x => x.type === 'lec');
        if (lec) { nLec++; if (sessCount(lec.d.id)) nLink++; }
      }
    }));
    const evs = Object.keys(EVENT).filter(d => d >= CAL_START && d <= CAL_END && EVENT[d].kind !== 'today');
    const linked = ALL_LEC.filter(l => sessCount(l.id)).length;
    return `${chrome('#/calendar')}
    <main class="wrap">
      <section class="course-head">
        <span class="eyebrow">캘린더 · 10/19 ~ 12/03 · 7주</span>
        <h1 class="course-title">주별 × 날짜 × <em>교시</em></h1>
        <p class="lead muted" style="margin-top:8px">가로는 요일, 세로는 1~7교시입니다. 색이 있는 칸을 누르면 그 수업이 열리고, <b>+N</b>이 붙은 칸은 겹친 회차 목록에서 골라 엽니다.</p>
        ${typeof edCalendarStrip === 'function' ? edCalendarStrip() : ''}
        <div class="cal-stats">
          <span><b>${nCell}</b> 기록된 칸</span><span><b>${nLec}</b> 강의</span><span><b>${nLink}</b> 원본 링크</span><span><b>${ws.length}</b> 주</span>
        </div>
      </section>
      <section class="sec" style="padding-top:8px">
        <div class="cal-hint">옆으로 넘기면 금요일까지 보입니다 →</div>
        <div class="cal-legend">
          ${ORDER.map(s => `<span class="lg"><i style="background:${C[s]}"></i>${esc(s)}</span>`).join('')}
          <span class="lg sep"></span>
          <span class="lg"><em class="cc-b ok">원본</em>퍼플렉시티+베이즈</span>
          <span class="lg"><em class="cc-b part">일부</em>한쪽만</span>
          <span class="lg"><em class="cc-b none">요약</em>기록 요약</span>
        </div>
        ${ws.map(w => {
      const wev = w.days.map(d => EVENT[d.iso]).filter(Boolean);
      const wl = w.days.reduce((n, d) => n + [1, 2, 3, 4, 5, 6, 7].filter(p => (CELL[d.iso + '|' + p] || []).some(x => x.type === 'lec')).length, 0);
      return `<div class="cal-week">
          <div class="cal-cap"><b>${w.no}주차</b><span>${w.label}</span><em>강의 ${wl}칸</em></div>
          <div class="cal-scroll"><div class="cal-grid" style="--cols:${w.days.length}">
            <div class="cal-corner">교시</div>
            ${w.days.map(d => `<div class="cal-day${d.iso === CAL_TODAY ? ' today' : ''}"><span>${d.wd}</span><b>${d.mm}/${d.dd}</b></div>`).join('')}
            ${[1, 2, 3, 4, 5, 6, 7].map(p => `<div class="cal-p">${p}</div>${w.days.map(d => calCell(d.iso, p)).join('')}`).join('')}
          </div></div>
          ${wev.length ? `<div class="cal-ev">${wev.map(e => `<span>${esc(e.label)}</span>`).join('')}</div>` : ''}
        </div>`;
    }).join('')}
        ${calLooseHTML()}
        <p class="small muted" style="margin-top:16px;line-height:1.7">※ 이 캘린더는 앱에 기록된 수업만 표시합니다. 교시가 확인되지 않은 기록과 10/19 이전·12/03 이후 기록은 위 <b>교시 미상 · 기타 일정</b>에서 모두 열 수 있습니다(강의 ${ALL_LEC.length}회차 전부). 학교 공식 시험 시간표·범위는 <a href="#/scope">날짜별 시험범위</a>에서 확인하세요. 원본 링크 ${linked}/${ALL_LEC.length}강의.</p>
      </section>
    </main>${footer()}`;
  }

  function scopeView() {
    const slotCount = EXAM_SCOPE.days.reduce((n, day) => n + day.slots.length, 0);
    return `${chrome('#/scope')}
    <main class="wrap scope-page">
      <section class="course-head">
        <span class="eyebrow">학교 공식 공지 · ${esc(EXAM_SCOPE.rangeNoticeDate)} 게시</span>
        <h1 class="course-title">${esc(EXAM_SCOPE.title)}</h1>
        <p class="lead muted" style="margin-top:10px;font-size:14px">${esc(EXAM_SCOPE.grade)} · 12/07 ~ 12/09 · 시간표 ${slotCount}개 슬롯 · 범위 ${OFFICIAL_SCOPE_SUBJECTS.length}과목 중 <b>응시 ${EXAM_SUBJECTS.length}과목</b></p>
        <div class="scope-links">${Object.values(EXAM_SCOPE.sources).map(source => `<a class="btn btn-sm" href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.label)}</a>`).join('')}</div>
      </section>
      <section class="scope-notice" role="note" aria-label="시간표 표기 안내">
        <b>시간표의 슬래시 표기 · 응시 구분</b><p>${esc(EXAM_SCOPE.slotNote)}</p><p style="margin-top:8px">※ 응시 ${EXAM_SUBJECTS.length}과목은 2026-12-01 본인 확정입니다. 지구과학 · 법과 사회는 응시하지 않습니다.</p>
      </section>
      <section class="scope-days" aria-label="날짜와 교시별 시험범위">
        ${EXAM_SCOPE.days.map(day => `<article class="scope-day">
          <header class="scope-day-head"><div><span class="eyebrow">${esc(day.dayNote)}</span><h2>${esc(day.label)}</h2></div><span class="tag">${day.slots.length}개 슬롯</span></header>
          <div class="scope-slots">${day.slots.map(slot => `<section class="scope-slot">
            <div class="scope-slot-head"><h3>${slot.period}교시 <span>${esc(slot.time)}</span></h3><b class="scope-slot-label">${esc(slot.label)}</b></div>
            <div class="scope-subjects">${slot.subjects.map(subject => `<article class="scope-subject${subject.exam ? ' is-exam' : ' is-ref'}">
              <h4>${esc(subject.name)} <span class="scope-badge ${subject.exam ? 'on' : 'ref'}">${subject.exam ? '응시' : '미응시'}</span></h4><p>${esc(subject.scope)}</p>${subject.pages ? `<small>${esc(subject.pages)}</small>` : ''}${subject.note ? `<small class="scope-refnote">${esc(subject.note)}</small>` : ''}
            </article>`).join('')}</div>
          </section>`).join('')}</div>
        </article>`).join('')}
      </section>
      <p class="scope-disclaimer small muted">이 화면은 학교 공식 시험범위 공지와 시간표를 요약합니다. 원문과 다를 경우 학교 공지를 우선하세요. 응시 여부는 2026-12-01 본인 확정(응시 ${EXAM_SUBJECTS.length}과목 · 지구과학·법과사회 미응시)을 따랐습니다.</p>
    </main>${footer()}`;
  }

  function archiveView() {
    const dates = Object.keys(byDate).sort().reverse();
    const evDates = Object.keys(EVENT).filter(d => !byDate[d] && EVENT[d].kind !== 'today').sort().reverse();
    return `${chrome('#/archive')}
    <main class="wrap">
      <section class="course-head">
        <span class="eyebrow">아카이브 · 10/19 ~ 12/02</span>
        <h1 class="course-title">날짜 블록으로 읽는 2차고사</h1>
        <p class="lead muted" style="margin-top:8px">블로그 피드처럼 하루씩 쌓였습니다. 날짜를 누르면 그날의 글이 열리고, 글은 아티클처럼 읽힙니다.</p>
      </section>
      <section class="sec" style="padding-top:16px">
        <div class="feed">
          ${dates.map(d => {
      const L = dLabel(d); const list = byDate[d];
      const subs = Array.from(new Set(list.map(x => x.s)));
      const dc = dayCover(list);
      return `<div class="fday has">
              <div class="db"><a href="#/day/${d}"><div class="dd">${L.dd}</div><div class="mm">${L.mm}</div><div class="wd">${L.wd}</div></a></div>
              <div class="fp">
                <div class="fcard${dc ? ' has-cv' : ''}">
                  ${dc ? `<div class="cv-banner"><img src="${dc}" alt="${esc(L.mm + ' ' + L.dd + ' 수업 표지')}" loading="lazy" decoding="async"></div>` : ''}
                  <div class="fmeta">${subs.map(s => `<span class="chip" style="background:${C[s] || '#3E5FA8'};border-color:transparent;color:#fff">${esc(s)}</span>`).join('')}<span class="badge">${list.length}건</span></div>
                  <div class="posts">
                    ${list.map(a => { const pc = artCover(a); return `<button class="post" data-art="${a.key}">
                      <span class="pi">${a.p || '·'}</span>
                      ${pc ? `<span class="cv-min"><img src="${pc}" alt="" loading="lazy" decoding="async"></span>` : ''}
                      <span class="pt">${esc(a.t)}</span>
                      <span class="pd">${a.kind === 'transcript' ? '원문' : (a.tag || '기록')}</span>
                    </button>`; }).join('')}
                  </div>
                </div>
              </div>
            </div>`;
    }).join('')}
          ${evDates.map(d => {
      const L = dLabel(d); const e = EVENT[d];
      return `<div class="fday">
              <div class="db"><div class="dd">${L.dd}</div><div class="mm">${L.mm}</div><div class="wd">${L.wd}</div></div>
              <div class="fp"><div class="fcard" style="background:var(--surface2);box-shadow:none">
                <div class="fmeta"><span class="badge">${e.kind === 'exam' ? '시험' : e.kind === 'weekend' ? '주말' : '안내'}</span></div>
                <h3>${esc(e.label)}</h3>
              </div></div>
            </div>`;
    }).join('')}
        </div>
      </section>
    </main>${footer()}`;
  }

  function dayView(d) {
    const list = byDate[d] || [];
    const L = dLabel(d);
    return `${chrome('#/archive')}
    <main class="wrap">
      <section class="course-head">
        <a class="btn btn-sm" href="#/archive">${ic('arrowL')}아카이브</a>
        <h1 class="course-title" style="margin-top:16px">${L.full}</h1>
        <p class="lead muted" style="margin-top:8px">${list.length}건의 수업·기록</p>
      </section>
      <section class="sec" style="padding-top:12px">
        <div class="posts" style="gap:12px">
          ${list.map(a => { const pc = artCover(a); return `<button class="post" data-art="${a.key}" style="padding:16px;border-radius:12px">
            ${pc ? `<span class="cv-min lg"><img src="${pc}" alt="" loading="lazy" decoding="async"></span>` : `<span class="pi">${a.p || '·'}</span>`}
            <span class="pt" style="white-space:normal"><b style="display:block;font-size:14.5px">${esc(a.t)}</b>
              <span class="small muted">${esc(a.s)} · ${esc(a.kind === 'transcript' ? a.src : (a.src || ''))}</span></span>
            <span class="pd">${sessCount(a.tid || '') ? '원본' : ''}</span>
          </button>`; }).join('')}
        </div>
      </section>
    </main>${footer()}`;
  }


  /* [pickle-hanbyeol] 날짜 글 → 아티클형 전사 원문 읽기 (블로그 리더) */
  function readArticle(t) {
    const full = String(t.body || '');
    const head = full.slice(0, 5200);
    const rest = full.slice(5200);
    return `<div class="readfull" id="rf-${t.id}">${parasHTML(head)}</div>
      ${rest ? `<div class="readfull" id="rfr-${t.id}" hidden></div>
      <button class="btn btn-sm" data-expand="${t.id}" style="margin:12px 0 18px">전문 더 보기 +${nf(rest.length)}자</button>` : ''}
      <div class="readmeta"><span class="chip">${esc(t.subject)}</span><span class="chip">${t.period ? t.period + '교시' : '교시 미확정'}</span><span class="muted small">${esc(t.date)} · ${nf(t.chars)}자</span></div>`;
  }
  /* 전사 원문을 문장 단위 문단으로 나눠 읽기 좋게 (원문 글자는 유지) */
  function parasHTML(txt) {
    // BAZE/마크다운 내보내기의 표기(굵게·머리표·인용)는 글 읽기용으로만 벗긴다
    const clean = String(txt || '').replace(/\r/g, '')
      .replace(/^\s*#{1,6}\s*/gm, '')
      .replace(/^\s*[-*]\s+/gm, '')
      .replace(/^\s*>\s?/gm, '')
      .replace(/\*\*([^*\n]+)\*\*/g, '$1');
    const blocks = clean.split(/\n+/).filter(x => x.trim());
    const out = [];
    for (const b of blocks) {
      const sents = b.trim().split(/(?<=[.!?。])\s+/);
      let buf = '';
      for (const s of sents) {
        if (!s) continue;
        if (buf && (buf.length + s.length) > 430) { out.push(buf); buf = s; }
        else buf = buf ? buf + ' ' + s : s;
      }
      if (buf) out.push(buf);
    }
    return out.map(x => `<p>${esc(x)}</p>`).join('');
  }

  function articleSheet(a) {
    const L = dLabel(a.d);
    const rel = relatedTranscripts(a);
    return `<div class="sheet" data-sheet><div class="sheet-in" role="dialog" aria-modal="true">
      <div class="sheet-hd"><div class="grab"></div>
        <div class="sheet-title">
          <div class="kicker">${L.mm} ${L.dd} · ${L.wd} · ${a.p ? a.p + '교시' : '기록'}</div>
          <h2>${esc(a.t)}</h2>
          <div class="sub"><span class="chip" style="background:${G[a.s]};border-color:transparent;color:#fff">${esc(a.s)}</span>${a.tag ? `<span class="badge">${esc(a.tag)}</span>` : ''}<span class="muted">${esc(a.src || '')}</span></div>
        </div>
        <button class="icon-btn" data-close aria-label="닫기">${ic('close')}</button>
      </div>
      <div class="sheet-bd"><article class="read">
        ${a.k && a.k.length ? `<p class="lede">${esc(a.k[0])}</p>
          <div class="klist">${a.k.slice(1).map(k => `<div class="kitem">${esc(k)}</div>`).join('')}</div>` :
        `<p class="lede">${a.kind === 'transcript' ? (T[a.tid] ? `${esc(T[a.tid].source || '')} · ${nf(T[a.tid].chars)}자 · 아래는 전사 원문입니다.` : '이 회차는 전사본 원문으로만 남아 있습니다.') : '이 날의 기록입니다.'}</p>`}
        ${a.kind === 'transcript' && T[a.tid] ? readArticle(T[a.tid]) : ''}
        ${rel.length && a.kind !== 'transcript' ? `<h3>이 날의 수업 원문</h3>
          <div class="posts" style="margin-top:12px">${rel.map(l => `<button class="post" data-lect="${l.id}">
            <span class="pi">${l.period}</span><span class="pt">${esc(l.title)}</span>
            <span class="pd">${sessCount(l.id) ? '원본 연동' : '원문만'}</span></button>`).join('')}</div>` : ''}
        ${(() => { const s = rel[0] ? sessOf(rel[0].id) : null; return s && (s.perplexity.length || s.baze.length) ? `<h3>원본 링크</h3>${linkList(s)}` : ''; })()}
      </article></div>
      <div class="sheet-ft"><button class="btn btn-ghost btn-sm" data-close>닫기</button>
        ${rel[0] ? `<button class="btn btn-pri btn-sm" data-lect="${rel[0].id}" style="margin-left:auto">전사본 전문 읽기 →</button>` : ''}</div>
    </div></div>`;
  }

  function linkList(s) {
    const rows = [];
    (s.perplexity || []).forEach(l => rows.push(['P', '퍼플렉시티', l]));
    (s.baze || []).forEach(l => rows.push(['B', '베이즈 AI', l]));
    return `<div class="links" style="margin-top:12px">${rows.map(([i, k, l]) => `
      <a class="linkrow" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">
        <span class="li" style="background:${i === 'P' ? 'color-mix(in srgb,#0ea5e9 16%,transparent)' : 'color-mix(in srgb,#10b981 16%,transparent)'}">${i}</span>
        <span class="lx"><b>${esc(l.label || k)}</b><span>${esc(l.title || '')}</span></span>
        <span class="go">열기 ${ic('upRight')}</span>
      </a>`).join('')}</div>
    ${s.note ? `<div class="note" style="margin-top:12px">${esc(s.note)}</div>` : ''}`;
  }

  /* ---------------------------------- player ---------------------------------- */
  let PL = null;
  const tabScroll = {};               // "강의ID|탭" -> 스크롤 위치 (탭을 오가도 처음으로 돌아가지 않게)
  function playerSheet(id) {
    const l = T[id]; if (!l) return '';
    PL = l;
    state.tab = state.tab || 'sum';
    const st = lecStatus(l);
    const ch = CHAPTER_OF[l.id] || {};
    const cv = coverOf(l.id);
    const titleBlock = `<div class="kicker">${esc(l.subject)} · ${dLabel(l.date).full} ${pl(l.period)}</div>
          <h2>${esc(l.title)}</h2>
          <div class="sub">
            <span class="chip" style="background:${G[l.subject]};border-color:transparent;color:#fff">${SHORT[l.subject]}</span>
            <span class="badge ${st === 'ok' ? 'ok' : st === 'part' ? 'part' : 'miss'}">${st === 'ok' ? '원본 연동' : st === 'part' ? '일부 연동' : '원문만'}</span>
            <span class="muted">${nf(l.chars)}자 · ${esc(ch.unit || '')}</span>
          </div>`;
    const hero = cv
      ? `<div class="pl-hero" style="--g:${G[l.subject]}"><img class="pl-hero-img" src="${cv}" alt="${covAlt(l)}" decoding="async"><span class="pl-hero-sh"></span>
          <div class="sheet-title pl-hero-txt">${titleBlock}</div></div>`
      : `<div class="sheet-title pl-hero-none">${titleBlock}</div>`;
    return `<div class="sheet pl-sheet" data-sheet><div class="sheet-in" role="dialog" aria-modal="true">
      <div class="sheet-hd${cv ? ' has-hero' : ''}"><div class="grab"></div>
        ${hero}
        <button class="icon-btn${cv ? ' pl-x' : ''}" data-close aria-label="닫기">${ic('close')}</button>
      </div>
      <div class="tabs" role="tablist">
        ${[['sum', '핵심 요약'], ['ai', 'AI 해설'], ['info8', '인포 8단 (' + nf(IF8_CARDS) + '장)'], ['point', '출제 포인트'], ['app', '학습앱'], ['quiz', '퀴즈'], ['raw', '전사본 원문'], ['src', '원본 링크'], ['web', '웹 링크']]
        .map(([k, t]) => `<button class="tab ${state.tab === k ? 'on' : ''}" data-tab="${k}">${t}</button>`).join('')}
      </div>
      <nav class="pl-toc" aria-label="이 회차 목차">${[['sum', '요약'], ['ai', '해설'], ['info8', '인포8'], ['point', '포인트'], ['app', '학습앱'], ['quiz', '퀴즈'], ['raw', '전사본'], ['src', '원문'], ['web', '웹']]
        .map(([k, t]) => `<button type="button" data-tab="${k}" class="pl-toc-a${state.tab === k ? ' on' : ''}">${t}</button>`).join('')}<button type="button" class="pl-toc-top" data-v111-top>↑ 위로</button></nav>
      <div class="sheet-bd" id="plBody">${playerBody(l, state.tab)}<button class="btn btn-sm v111-top-end" data-v111-top>↑ 맨 위로</button></div>
      <div class="sheet-ft">
        <button class="btn btn-sm ${state.read.has(l.id) ? 'btn-pri' : ''}" data-read="${l.id}" aria-pressed="${state.read.has(l.id)}">${ic('check')}${state.read.has(l.id) ? '읽음' : '읽음 표시'}</button>
        <button class="btn btn-sm" data-bookmark="${l.id}" aria-pressed="${state.mark.has(l.id)}">${ic('star', state.mark.has(l.id) ? 'fill' : '')}${state.mark.has(l.id) ? '저장됨' : '북마크'}</button>
        <button class="btn btn-sm ${state.hlmode ? 'hlbtn on' : ''}" data-hl-mode>${ic('highlight')}${state.hlmode ? '형광펜 켜짐' : '형광펜'}</button>
        <span class="round-ctl" style="margin-left:4px"><button data-round-player="${l.id}" data-d="-1" aria-label="회독 줄이기">−</button><b id="plRound">${roundsOf(l.id)}</b>회독<button data-round-player="${l.id}" data-d="1" aria-label="회독 늘리기">+</button></span>
        <button class="btn btn-ghost btn-sm" data-close>닫기</button>
        <span class="small muted" style="margin-left:auto">${navPrevNext(l)}</span>
      </div>
    </div></div>`;
  }
  function navPrevNext(l) {
    const list = LEC_BY_SUBJ[l.subject]; const i = list.findIndex(x => x.id === l.id);
    const p = list[i - 1], n = list[i + 1];
    return `<span style="display:inline-flex;gap:8px">
      ${p ? `<button class="btn btn-sm" data-lect="${p.id}">${ic('arrowL')}이전</button>` : ''}
      ${n ? `<button class="btn btn-sm" data-lect="${n.id}">다음${ic('arrowR')}</button>` : ''}</span>`;
  }

  /* ---------------- 4단 인포그래픽 (105회차 × 4장 = 420장) ---------------- */
  function info4Body(l) {
    const cs = if4(l.id);
    if (!cs) return `<div class="empty">이 회차의 4단 인포그래픽은 준비 중입니다. AI 해설·전사본으로 복습하세요.</div>`;
    const subj = l.subject, L = dLabel(l.date);
    const c1 = cs[0], c2 = cs[1], c3 = cs[2], c4 = cs[3];
    return `<div class="if4" style="--g:${G[subj]}">
      <div class="if4-hd">
        <span class="if4-mark">${ic(IF4_ICON[subj] || 'layers')}</span>
        <div class="if4-hd-t"><b>4단 인포그래픽</b>
          <span>${esc(subj)} · ${L.mm}/${L.dd} ${esc(pl(l.period))} · 카드 4장 — 개념 → 메커니즘 → 출제 4분면 → 함정</span></div>
        <span class="if4-count">${IF4_LECS}회차 × 4장 · 총 ${nf(IF4_CARDS)}장</span>
      </div>
      <article class="if4-card if4-c1">
        <div class="if4-cap"><span class="if4-no">01</span><span class="if4-k">CONCEPT</span><b>${esc(c1.title)}</b></div>
        <div class="if4-sym"><span class="if4-glyph">${ic(IF4_ICON[subj] || 'layers')}</span><p>${esc(c1.symbol || '')}</p></div>
        <p class="if4-txt">${esc(c1.content)}</p>
      </article>
      <article class="if4-card if4-c2">
        <div class="if4-cap"><span class="if4-no">02</span><span class="if4-k">MECHANISM</span><b>${esc(c2.title)}</b></div>
        <ol class="if4-steps">${(c2.steps || []).map((s, i) => `<li><span class="if4-sn">${i + 1}</span><p>${esc(s)}</p></li>`).join('')}</ol>
      </article>
      <article class="if4-card if4-c3">
        <div class="if4-cap"><span class="if4-no">03</span><span class="if4-k">MATRIX</span><b>${esc(c3.title)}</b></div>
        <div class="if4-mx">${IF4_Q.map(([q, lab]) => `<div class="if4-q if4-${q.toLowerCase()}"><span class="if4-ql"><b>${q}</b> ${lab}</span><p>${esc((c3.quadrants || {})[q] || '')}</p></div>`).join('')}</div>
      </article>
      <article class="if4-card if4-c4">
        <div class="if4-cap"><span class="if4-no">04</span><span class="if4-k">TRAP CHECK</span><b>${esc(c4.title)}</b></div>
        <ul class="if4-tr">${(c4.traps || []).map(t => {
      const trap = t.indexOf('⚠️') === 0, tip = t.indexOf('💡') === 0;
      const body = t.replace(/^⚠️\s*/, '').replace(/^💡\s*/, '');
      return `<li class="${trap ? 'is-trap' : tip ? 'is-tip' : ''}"><span class="if4-ti">${trap ? ic('alert') : tip ? ic('bulb') : ''}</span><p>${esc(body)}</p></li>`;
    }).join('')}</ul>
      </article>
      <div class="note">전사본·AI 해설을 재료로 다시 쓴 시험 직전용 4장입니다. 카드 3의 4분면은 <b>기초 확인 → 사례 적용 → 오답 함정 → 서술</b> 순서로 보고, 카드 4는 시험 전날 한 번 더 읽으세요.</div>
    </div>${bioxBody(l)}`;
  }

  /* ------------- 생명과학 파이널 심화 카드 (PR #96 · manus-q · 13개 앱 × 4장) -------------
     기존 105회차 4단 인포그래픽은 그대로 두고, 해당 회차에만 아래에 덧붙인다. */
  const BIOX_CARDS = (typeof BIOX !== 'undefined' && BIOX && BIOX.cards) ? BIOX.cards : {};
  const BIOX_META = (typeof BIOX !== 'undefined' && BIOX && BIOX.meta) ? BIOX.meta : {};
  const BIOX_N = Object.keys(BIOX_CARDS).length;
  function bioxBody(l) {
    const b = BIOX_CARDS[l.id];
    if (!b) return '';
    const cs = b.cards, c1 = cs[0], c2 = cs[1], c3 = cs[2], c4 = cs[3];
    return `<section class="if4 if4x" style="--g:${G[l.subject]}" aria-label="생명과학 파이널 심화 카드">
      <div class="if4-hd">
        <span class="if4-mark">${ic('dna')}</span>
        <div class="if4-hd-t"><b>생명과학 파이널 심화 카드</b>
          <span>manus-q PR #96 · ${esc(b.app_title || '')} · 카드 4장</span></div>
        <span class="if4-count">${BIOX_N}개 앱 × 4장 · 52장</span>
      </div>
      <article class="if4-card if4-c1">
        <div class="if4-cap"><span class="if4-no">01</span><span class="if4-k">CONCEPT</span><b>${esc(c1.title)}</b></div>
        <p class="if4-txt">${esc(c1.content || '')}</p>
      </article>
      <article class="if4-card if4-c2">
        <div class="if4-cap"><span class="if4-no">02</span><span class="if4-k">MECHANISM</span><b>${esc(c2.title)}</b></div>
        <ol class="if4-steps">${(c2.steps || []).map((t, i) => `<li><span class="if4-sn">${i + 1}</span><p>${esc(t).replace(/^Step\s*\d+:\s*/i, '')}</p></li>`).join('')}</ol>
      </article>
      <article class="if4-card if4-c3">
        <div class="if4-cap"><span class="if4-no">03</span><span class="if4-k">MATRIX</span><b>${esc(c3.title)}</b></div>
        <div class="if4-mx">${IF4_Q.map(([q, lab]) => `<div class="if4-q if4-${q.toLowerCase()}"><span class="if4-ql"><b>${q}</b> ${lab}</span><p>${esc((c3.quadrants || {})[q] || '')}</p></div>`).join('')}</div>
      </article>
      <article class="if4-card if4-c4">
        <div class="if4-cap"><span class="if4-no">04</span><span class="if4-k">TRAP CHECK</span><b>${esc(c4.title)}</b></div>
        <ul class="if4-tr">${(c4.traps || []).map(t => {
      const trap = t.indexOf('⚠️') === 0, tip = t.indexOf('💡') === 0;
      const body = t.replace(/^⚠️\s*/, '').replace(/^💡\s*/, '');
      return `<li class="${trap ? 'is-trap' : tip ? 'is-tip' : ''}"><span class="if4-ti">${trap ? ic('alert') : tip ? ic('bulb') : ''}</span><p>${esc(body)}</p></li>`;
    }).join('')}</ul>
      </article>
      <div class="note">${esc(BIOX_META.note || '')} 공식 범위: ${esc(BIOX_META.scope || '')}</div>
    </section>`;
  }

  function info4IndexView() {
    const bySubj = {};
    ALL_LEC.forEach(l => { if (if4(l.id)) (bySubj[l.subject] = bySubj[l.subject] || []).push(l); });
    return `${chrome('#/info4')}
    <main class="wrap">
      <section class="course-head"><span class="eyebrow">4단 인포그래픽</span>
        <h1 class="course-title">회차마다 <em>4장</em> — ${nf(IF4_CARDS)}장</h1>
        <p class="lead muted" style="margin-top:8px">개념 정의 및 핵심 심볼 · 3단계 인과 메커니즘 · 시험 출제 4분면 매트릭스 · 함정 방지 체크리스트. 수업 전사본과 선생님 코멘트를 재료로 회차마다 다르게 썼습니다.</p></section>
      ${BIOX_N ? `<section class="sec"><a class="tool if4-banner" href="#/lecture/h20261103bio/info4" style="text-decoration:none"><span class="ti" style="background:${G['생명과학']};color:#fff">${ic('dna')}</span><b>생명과학 파이널 심화 카드 52장</b><span>${BIOX_N}개 앱 × 4장 (PR #96 · manus-q) — 해당 회차의 4단 인포그래픽 아래에 함께 표시</span></a></section>` : ''}
      ${ORDER.filter(s => bySubj[s]).map(s => `<section class="sec">
        <div class="sec-hd"><div><h2>${esc(s)}</h2><p>${bySubj[s].length}회차 · ${bySubj[s].length * 4}장</p></div></div>
        <div class="grid g-3">${bySubj[s].map(l => {
      const L = dLabel(l.date);
      return `<a class="tool if4-tile" href="#/lecture/${encodeURIComponent(l.id)}/info4" style="text-decoration:none"><span class="ti" style="background:${G[s]};color:#fff">${SHORT[s]}</span><b>${esc(l.title.slice(0, 34))}</b><span>${L.mm}/${L.dd} ${l.period ? l.period + '교시' : '교시 미상'} · 4장</span></a>`;
    }).join('')}</div>
      </section>`).join('')}
    </main>${footer()}`;
  }

  /* ================= 8단 인포그래픽 (105회차 × 8장 = 840장) =================
     1~4장은 기존 4단 카드 문구 그대로, 5~8장(비교·키워드·풀이·점검)은 새로 썼다.
     v94 — 카드마다 3D 구체화 그림 2장(fig1·fig2)과 한국어 캡션 한 줄을 함께 보여 준다.
     그림 경로: 정적 호스팅(deed.page·GitHub Pages)은 상대경로 info8_img/…,
     단일 HTML·미니앱은 window.INFO8_IMG_BASE(호스팅 주소)를 앞에 붙인다.
     v96 — 그림 1,680장(약 53MB)은 deed.page 3개 사이트에 35회차씩 나눠 담는다.
       window.INFO8_IMG_SPLIT = {회차 id: 1|2|3} (build_v6.py가 data/info8_img에서 만든다).
       맵에 있는 회차는 해당 사이트에서, 없는 회차·로컬 배포본은 INFO8_IMG_BASE 상대경로로 받는다.
       (`tools_patch_info8_split.py`로 배포 뒤에 덧대던 v95 방식을 소스·빌드에 정식 반영한 것) */
  const IF8_IMG_HOSTS = ['https://exam2-img-1.deed.page/', 'https://exam2-img-2.deed.page/', 'https://exam2-img-3.deed.page/'];
  const IF8_IMG_BASE = () => (typeof window !== 'undefined' && window.INFO8_IMG_BASE) || '';
  const IF8_IMG_SPLIT = () => (typeof window !== 'undefined' && window.INFO8_IMG_SPLIT) || null;
  /* v101 — deed.page 그림 사이트 3곳에 아직 없는 회차는 크롬 웹(jarvis-field-notes) 주소에서 받는다.
     build_v6.py가 window.INFO8_IMG_OVERRIDE = {회차 id: 'https://…/exam2/info8_img/'}로 내보낸다.
     분할 배포본(tools_split_jarvis.py)은 값을 빈 문자열로 바꿔 같은 폴더의 상대경로를 쓴다. */
  const IF8_IMG_OVERRIDE = () => (typeof window !== 'undefined' && window.INFO8_IMG_OVERRIDE) || null;
  function if8ImgUrl(p) {
    const s = String(p || '');
    const m = /^info8_img\/([^/]+)\.jpg$/.exec(s);
    const ov = IF8_IMG_OVERRIDE();
    if (m && ov) {
      const lec = m[1].replace(/_\d+_\d+$/, '');
      if (lec in ov) return (ov[lec] || '') + s;
    }
    const sp = IF8_IMG_SPLIT();
    if (m && sp) {
      const lec = m[1].replace(/_\d+_\d+$/, '');
      const gi = sp[lec];
      if (gi >= 1 && gi <= IF8_IMG_HOSTS.length) return IF8_IMG_HOSTS[gi - 1] + s;
    }
    return IF8_IMG_BASE() + s;
  }
  const IF8_WEB = () => (typeof window !== 'undefined' && window.INFO8_WEB) || '';
  function if8Cap(c) {
    const t = IF8_T.find(x => x[0] === c.type) || IF8_T[0];
    return `<div class="if8-cap"><span class="if8-no" style="background:${t[3]}">${pad(c.card_no)}</span>
      <span class="if8-k">${t[1]}</span><b>${esc(c.title)}</b><span class="if8-cn">${c.card_no} / 8</span></div>`;
  }
  function if8Fig(c, n) {
    const p = c['fig' + n];
    if (!p) return '';
    return `<figure class="if8-fig"><div class="if8-figim"><img src="${esc(if8ImgUrl(p))}" alt="3D 그림 ${n} — ${esc(c.title)}" width="480" height="360" loading="lazy" decoding="async"><span class="if8-figalt" aria-hidden="true">3D 그림을 불러오지 못했습니다 — 크롬 웹에서 보기</span></div><figcaption><b>그림 ${n}</b>${esc(c['fig' + n + '_caption'] || '')}</figcaption></figure>`;
  }
  /* v110 — 나노바나나 프로 실사 인포그래픽. c['nb']가 있으면 그 한 장을 먼저 보여 주고,
     로드에 실패하면(호스팅 없음·오프라인) 예전 3D 그림 2장으로 조용히 돌아간다.
     그림이 아직 없는 슬롯은 c['nb']가 없어 아래 figs 경로 그대로다. */
  const NB_IMG_BASE = () => (typeof window !== 'undefined' && window.NB_IMG_BASE) || '';
  function nbImgUrl(p) {
    const s = String(p || '');
    if (!s) return '';
    if (/^https?:/.test(s) || s.indexOf('data:') === 0) return s;
    return NB_IMG_BASE() + s;
  }
  function if8Nb(c) {
    if (!c || !c.nb) return '';
    const alt = '나노바나나 프로 인포그래픽 — ' + String(c.title || '');
    return `<figure class="if8-fig if8-nb"><div class="if8-figim"><img src="${esc(nbImgUrl(c.nb))}" alt="${esc(alt)}" width="1376" height="768" loading="lazy" decoding="async" onerror="var w=this.closest('.if8-nbwrap'),g=this.closest('.if8-nb');if(w){var f=w.querySelector('.if8-fb');if(f)f.hidden=false;}if(g)g.remove();"><span class="if8-figalt" aria-hidden="true">실사 인포그래픽을 불러오지 못했습니다 — 3D 그림으로 보기</span></div>
      <figcaption><b>실사 인포그래픽</b>나노바나나 프로가 이 카드의 개념을 한 장으로 그렸습니다 · ${esc(c.title || '')}</figcaption></figure>`;
  }
  function if8Visual(c) {
    const figs = if8Fig(c, 1) + if8Fig(c, 2);
    const nb = if8Nb(c);
    if (!figs && !nb) return '';
    if (!nb) return `<div class="if8-figs">${figs}</div>`;
    return `<div class="if8-figs if8-nbwrap">${nb}${figs ? `<div class="if8-fb" hidden>${figs}</div>` : ''}</div>`;
  }
  function if8Tag(c) {
    if (c.type === 'compare') return `${c.a} vs ${c.b}`;
    if (c.type === 'keywords') return (c.keywords || []).slice(0, 3).map(k => k.k).join(' · ');
    if (c.type === 'solve_flow') return (c.steps || []).map(x => x.k).join(' → ');
    if (c.type === 'checklist') return ((c.items || [])[0] || {}).t || c.title;
    if (c.type === 'process') return String((c.steps || [])[0] || '').replace(/^Step\s*\d+:\s*/, '');
    if (c.type === 'matrix') return (c.quadrants || {}).Q1 || c.title;
    return c.symbol || c.content || c.title;
  }
  function if8BodyOf(c) {
    if (c.type === 'concept') {
      return `${if8Visual(c)}
        <div class="if8-sym"><span class="if8-sym-t">심볼</span><p>${esc(c.symbol || '')}</p></div>
        <p class="if8-txt">${esc(c.content)}</p>`;
    }
    if (c.type === 'process') {
      return `${if8Visual(c)}<ol class="if8-steps">${(c.steps || []).map((s, i) => `<li><span>${i + 1}</span><p>${esc(String(s).replace(/^Step\s*\d+:\s*/, ''))}</p></li>`).join('')}</ol>`;
    }
    if (c.type === 'matrix') {
      return `${if8Visual(c)}<div class="if8-mx">${IF4_Q.map(([q, lab]) => `<div class="if8-q if8-${q.toLowerCase()}"><b>${q}</b><i>${lab}</i><p>${esc((c.quadrants || {})[q] || '')}</p></div>`).join('')}</div>`;
    }
    if (c.type === 'trap_check') {
      return `${if8Visual(c)}<ul class="if8-tr">${(c.traps || []).map(t => {
        const trap = t.indexOf('⚠') === 0, tip = t.indexOf('💡') === 0;
        const body = t.replace(/^[⚠️💡]\s*/, '').replace(/^(오답 함정|판별 꿀팁)\s*:\s*/, '');
        return `<li class="${trap ? 'is-trap' : tip ? 'is-tip' : ''}"><span>${trap ? ic('alert') : tip ? ic('bulb') : ''}</span><p>${esc(body)}</p></li>`;
      }).join('')}</ul>`;
    }
    if (c.type === 'compare') {
      return `${if8Visual(c)}<div class="if8-tbwrap"><table class="if8-tb">
        <thead><tr><th>기준</th><th>${esc(c.a)}</th><th>${esc(c.b)}</th></tr></thead>
        <tbody>${(c.rows || []).map(r => `<tr><th>${esc(r.k)}</th><td>${esc(r.a)}</td><td>${esc(r.b)}</td></tr>`).join('')}</tbody>
      </table></div>
      <div class="if8-exam"><b>시험에서는</b><span>${esc(c.exam || '')}</span></div>
      <p class="if8-verdict">${esc(c.verdict || '')}</p>
      <p class="if8-txt">${esc(c.content || '')}</p>`;
    }
    if (c.type === 'keywords') {
      return `${if8Visual(c)}<div class="if8-kws">${(c.keywords || []).map((k, i) => `<div class="if8-kw"><b>${esc(k.k)}${k.src === 'subj' ? '<span class="if8-kwtag">단원</span>' : ''}</b><span>${esc(k.d)}</span></div>`).join('')}</div>
        <p class="if8-chain">${esc(c.chain || '')}</p>`;
    }
    if (c.type === 'solve_flow') {
      return `${if8Visual(c)}<ol class="if8-flow">${(c.steps || []).map(s => `<li><i>${esc(s.k)}</i><span>${esc(s.t)}</span></li>`).join('')}</ol>
        <p class="if8-dec"><b>${esc((c.decision || {}).q || '')}</b> — ${esc((c.decision || {}).yes || '')} / ${esc((c.decision || {}).no || '')}</p>`;
    }
    return `${if8Visual(c)}<ul class="if8-chk">${(c.items || []).map(it => `<li><span class="if8-box" aria-hidden="true"></span><p>${esc(it.t)}</p><i>${esc(it.src || '')}</i></li>`).join('')}</ul>
      <p class="if8-txt">${esc(c.content || '')}</p><p class="if8-note">${esc(c.note || '')}</p>`;
  }
  function info8Body(l) {
    const cs = if8(l.id);
    if (!cs) return `<div class="empty">이 회차의 8단 인포그래픽은 준비 중입니다. AI 해설·전사본으로 복습하세요.</div>`;
    const subj = l.subject, L = dLabel(l.date);
    return `<div class="if8" style="--g:${G[subj]}">
      <div class="if8-hd">
        <span class="if8-mark">${ic(IF4_ICON[subj] || 'layers')}</span>
        <div class="if8-hd-t"><b>인포 8단 — 한 회차를 여덟 장으로</b>
          <span>${esc(subj)} · ${L.mm}/${L.dd} ${esc(pl(l.period))} · 카드 8장 — 개념 → 메커니즘 → 4분면 → 함정 → 비교 → 키워드 → 풀이 → 점검</span></div>
        <span class="if8-count">${IF8_LECS}회차 × 8장 · 총 ${nf(IF8_CARDS)}장</span>
      </div>
      <div class="if8-jump" role="navigation" aria-label="카드 바로 가기">
        ${cs.map(c => `<button class="if8-jb" data-if8jump="${c.card_no}" style="--tc:${(IF8_T[c.card_no - 1] || [])[3] || 'var(--g)'}">${pad(c.card_no)} <i>${esc(IF8_SHORT[c.type] || '')}</i></button>`).join('')}
      </div>
      ${cs.map(c => `<article class="if8-card" id="if8c-${c.card_no}">${if8Cap(c)}${if8BodyOf(c)}</article>`).join('')}
      ${typeof if8Blog === 'function' ? if8Blog(l) : ''}
      <div class="note">전사본·AI 해설·선생님 코멘트를 재료로 회차마다 다시 쓴 8장입니다. 5~8장은 <b>비교 → 키워드 → 풀이 → 점검</b> 순서로 보고, 시험 전날에는 8장만 넘기세요.</div>
    </div>`;
  }
  function info8Dock(l) {
    const cs = if8(l.id);
    if (!cs) return '';
    return `<details class="if8-dock">
      <summary>${ic('layers')}이 회차 8단 인포그래픽 — 앱 안에서 바로 넘겨보기</summary>
      <div class="if8-dock-b">
        ${cs.map(c => `<details class="if8-dk"><summary><span class="if8-no" style="background:${(IF8_T[c.card_no - 1] || [])[3]}">${pad(c.card_no)}</span>${esc(IF8_SHORT[c.type] || c.type)} <i>${esc(String(if8Tag(c)).slice(0, 46))}</i></summary><div class="if8-dk-b">${if8BodyOf(c)}</div></details>`).join('')}
        <a class="btn btn-sm" href="#/lecture/${encodeURIComponent(l.id)}/info8">전체 화면으로 8장 보기</a>
      </div>
    </details>`;
  }
  function info8IndexView() {
    const bySubj = {};
    ALL_LEC.forEach(l => { if (if8(l.id)) (bySubj[l.subject] = bySubj[l.subject] || []).push(l); });
    const nLec = Object.keys(bySubj).reduce((n, s) => n + bySubj[s].length, 0);
    return `${chrome('#/info8')}
    <main class="wrap">
      <section class="course-head"><span class="eyebrow">8단 인포그래픽</span>
        <h1 class="course-title">회차마다 <em>8장</em> — ${nf(IF8_CARDS)}장</h1>
        <p class="lead muted" style="margin-top:8px">개념 정의·3단 메커니즘·출제 4분면·함정에 이어 <b>비교·키워드 네트워크·1분 풀이 순서도·30초 자가점검</b>까지. 카드마다 <b>3D 구체화 그림 2장</b>과 그림을 읽는 한국어 설명 한 줄을 붙였습니다.</p>
        <div class="if8-badges"><span>총 <b>${nf(IF8_CARDS)}</b>장</span><span><b>${IF8_LECS}</b>회차 × 8장</span><span>유형 <b>8</b>종</span><span>3D 그림 <b>${nf(IF8_CARDS * 2)}</b>장</span>${(typeof NBMETA !== 'undefined' && NBMETA.cards) ? `<span>실사 인포그래픽 <b>${nf(NBMETA.cards)}</b>장</span>` : ''}</div>
        ${IF8_WEB() ? `<p class="if8-webnote">이 화면(피클 앱)에서는 3D 그림이 보이지 않을 수 있습니다. <a href="${esc(IF8_WEB())}">크롬 웹에서 1,680장 크게 보기</a></p>` : ''}
      </section>
      ${BIOX_N ? `<section class="sec"><a class="tool if4-banner" href="#/lecture/h20261103bio/info8" style="text-decoration:none"><span class="ti" style="background:${G['생명과학']};color:#fff">${ic('dna')}</span><b>생명과학 파이널 심화 카드 52장</b><span>${BIOX_N}개 앱 × 4장 (PR #96 · manus-q) — 해당 회차의 8단 인포그래픽 아래에 함께 표시</span></a></section>` : ''}
      <section class="sec if8-filters">
        <div class="if8-fr"><span class="if8-fl">과목</span><div class="row" id="if8Subs">
          <button class="btn btn-sm btn-pri" data-if8sub="">전체 ${nLec}</button>
          ${ORDER.filter(s => bySubj[s]).map(s => `<button class="btn btn-sm" data-if8sub="${esc(s)}">${esc(s)} ${bySubj[s].length}</button>`).join('')}
        </div></div>
        <div class="if8-fr"><span class="if8-fl">유형</span><div class="row" id="if8Types">
          <button class="btn btn-sm btn-pri" data-if8type="">8장 전체</button>
          ${IF8_T.map(t => `<button class="btn btn-sm" data-if8type="${t[0]}"><span class="if8-dot" style="background:${t[3]}"></span>${esc(t[2])} ${nf(nLec)}</button>`).join('')}
        </div></div>
        <div class="if8-fr"><span class="if8-fl">찾기</span><input id="if8q" class="input" type="search" placeholder="회차 제목으로 찾기 (예: 중첩, 사법부, 분사구문)" autocomplete="off"></div>
        <p class="small muted" id="if8Count">${nLec}회차 · ${nf(nLec * 8)}장 표시 중</p>
      </section>
      ${ORDER.filter(s => bySubj[s]).map(s => `<section class="sec if8-sec" data-sec="${esc(s)}">
        <div class="sec-hd"><div><h2>${esc(s)}</h2><p>${bySubj[s].length}회차 · ${bySubj[s].length * 8}장 · 3D 그림 ${bySubj[s].length * 16}장</p></div></div>
        <div class="grid g-3">${bySubj[s].map(l => {
          const L = dLabel(l.date);
          return `<a class="tool if8-tile" href="#/lecture/${encodeURIComponent(l.id)}/info8" data-sub="${esc(s)}" data-title="${esc(l.title)}" style="text-decoration:none">
            <span class="ti" style="background:${G[s]};color:#fff">${SHORT[s]}</span>
            <b>${esc(l.title.slice(0, 38))}</b>
            <span class="if8-tmeta">${L.mm}/${L.dd} ${l.period ? l.period + '교시' : '교시 미상'} · 8장</span>
            <span class="if8-dots">${IF8_T.map(t => `<i class="if8-dot" style="background:${t[3]}" title="${esc(t[2])}"></i>`).join('')}</span>
          </a>`;
        }).join('')}</div>
      </section>`).join('')}
    </main>${footer()}`;
  }
  function bindIf8() {
    const q = $('#if8q');
    if (!q) return;
    let sub = '', type = '', text = '';
    const apply = () => {
      let n = 0;
      $$('.if8-tile').forEach(a => {
        const ok = (!sub || a.dataset.sub === sub) && (!text || (a.dataset.title || '').indexOf(text) >= 0);
        a.hidden = !ok;
        if (ok) n++;
      });
      $$('.if8-sec').forEach(sec => {
        const shown = Array.from(sec.querySelectorAll('.if8-tile')).some(a => !a.hidden);
        sec.hidden = !shown;
      });
      $$('.if8-tile .if8-dot').forEach(d => { d.style.opacity = ''; });
      if (type) {
        const idx = IF8_T.findIndex(t => t[0] === type);
        $$('.if8-tile .if8-dots').forEach(row => {
          Array.from(row.children).forEach((d, i) => { d.style.opacity = i === idx ? '1' : '.18'; d.style.transform = i === idx ? 'scale(1.35)' : ''; });
        });
      }
      const c = $('#if8Count');
      if (c) c.textContent = type ? `${n}회차 · ${n * 8}장 중 ${IF8_SHORT[type]} ${n}장 표시 중` : `${n}회차 · ${n * 8}장 표시 중`;
    };
    q.addEventListener('input', () => { text = q.value.trim(); apply(); });
    $$('[data-if8sub]').forEach(b => b.addEventListener('click', () => {
      sub = b.dataset.if8sub || '';
      $$('[data-if8sub]').forEach(x => x.classList.toggle('btn-pri', x === b));
      apply();
    }));
    $$('[data-if8type]').forEach(b => b.addEventListener('click', () => {
      type = b.dataset.if8type || '';
      $$('[data-if8type]').forEach(x => x.classList.toggle('btn-pri', x === b));
      apply();
    }));
    apply();
  }

  function playerBody(l, tab) {
    const subj = l.subject, meta = S[subj] || {}, deep = DEEP(subj);
    if (tab === 'sum') {
      const ol = outline(l.body);
      const cs = CM_BY_LEC[l.id] || [];
      return `<div class="pl-meta">
          <span class="chip">${esc(meta.exam || '')}</span><span class="chip">${esc(meta.scope || '')}</span>
        </div>
        ${cs.length ? `<div class="pl-card cm-in" style="--g:${G[subj]}"><h4>이 수업의 선생님 코멘트 ${cs.length}건</h4>
          <div class="focus-list">${cs.map(c => `<div class="fi"><b style="color:${(CM_TYPES[c.type] || {}).color || '#6d28d9'}">${esc((CM_TYPES[c.type] || {}).label || c.type)}</b> — ${esc(c.note)}<br><span class="small muted">「${esc(c.quote)}」</span></div>`).join('')}</div>
          <div class="row" style="margin-top:8px"><a class="btn btn-sm" href="#/comments">코멘트 모음 전체 →</a></div></div>` : ''}
        ${ol.length ? `<div class="pl-card" style="--g:${G[subj]}"><h4>이 수업의 목차</h4>
          <div class="focus-list">${ol.map(o => `<div class="fi">${esc(o)}</div>`).join('')}</div></div>` : ''}
        <div class="pl-card" style="--g:${G[subj]}"><h4>첫 단락</h4>
          <p class="hlp ${hlHas(l.id, 'sum:0') ? 'hl' : ''}" data-hl="sum:0" style="font-size:var(--read-size,14px);line-height:var(--read-lh,1.78);font-family:var(--read-font,inherit);color:var(--ink2);white-space:pre-wrap">${esc(excerpt(l.body, 1100))}${l.body.length > 1100 ? '…' : ''}</p></div>
        <div class="pl-card" style="--g:${G[subj]}"><h4>이 과목 시험 범위</h4>
          <div class="focus-list">${FOCUS(subj).slice(0, 3).map(f => `<div class="fi">${f}</div>`).join('')}</div></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
          <button class="btn btn-sm" data-tab="raw">전사본 전문 읽기</button>
          <button class="btn btn-sm" data-tab="src">원본 링크 보기</button>
        </div>`;
    }
    if (tab === 'ai') {
      const n = aiNote(l.id);
      if (!n) return `<div class="empty">이 회차의 AI 해설은 아직 준비 중입니다. 핵심 요약·전사본 원문으로 복습하세요.</div>`;
      return `<div class="ai-lead"><span class="ai-tag">AI 선생님</span><b>${esc(n.line)}</b></div>
        <div class="pl-card" style="--g:${G[subj]}"><h4>개념을 풀어서</h4>
          <div class="ai-body">${String(n.concept || '').split('\n\n').filter(Boolean).map((p, pi) => `<p class="hlp ${hlHas(l.id, 'ai:' + pi) ? 'hl' : ''}" data-hl="ai:${pi}">${esc(p).replace(/&lt;(\/?)b&gt;/g, '<$1b>')}</p>`).join('')}</div></div>
        <div class="pl-card" style="--g:${G[subj]}"><h4>출제 포인트</h4>
          <div class="focus-list">${(n.points || []).map(x => `<div class="fi">${x}</div>`).join('')}</div></div>
        <div class="pl-card trap" style="--g:${G[subj]}"><h4>함정 · 오답 주의</h4>
          <div class="focus-list">${(n.traps || []).map(x => `<div class="fi">${x}</div>`).join('')}</div></div>
        <div class="pl-card" style="--g:${G[subj]}"><h4>한눈에 외우는 요약 · 연결 팁</h4>
          <div class="focus-list">${(n.memo || []).map(x => `<div class="fi">${x}</div>`).join('')}</div></div>
        <div class="note">AI 해설은 수업 전사·범위표를 바탕으로 정리한 학습용 요약입니다. 판서·교재와 함께 확인하고, 원문은 <b>전사본 원문</b> 탭에 있습니다.</div>`;
    }
    if (tab === 'info8' || tab === 'info4') return info8Body(l);
    if (tab === 'point') {
      return `<div class="pl-card" style="--g:${G[subj]}"><h4>출제 포인트</h4>
          <div class="focus-list">${FOCUS(subj).map(f => `<div class="fi">${f}</div>`).join('')}</div></div>
        ${deep.points && deep.points.length ? `<div class="pl-card" style="--g:${G[subj]}"><h4>보강 포인트</h4>
          <div class="focus-list">${deep.points.map(f => `<div class="fi">${f}</div>`).join('')}</div></div>` : ''}
        ${deep.traps && deep.traps.length ? `<div class="pl-card" style="--g:${G[subj]}"><h4>함정 · 오답 주의</h4>
          <div class="focus-list">${deep.traps.map(f => `<div class="fi">${f}</div>`).join('')}</div></div>` : ''}
        <div class="note">${esc(deep.src || '범위표·수업 기록 기준')}</div>`;
    }
    if (tab === 'app') {
      const apps = appsFor(l);
      if (!apps.length) return `<div class="empty">이 회차에 연결된 학습앱이 없습니다. 전사본·퀴즈로 공부할 수 있습니다.</div>`;
      const own = apps.find(a => a.own);
      return `<div class="app-bar">
          <div class="app-bar-t">${own ? `<b>이 회차 전용 학습앱</b><span class="small muted">전사본 ${nf(l.chars)}자 + AI 해설로 만든 1:1 앱</span>` : '<b>연결된 학습앱</b>'}</div>
          <div class="row"><button class="btn btn-sm" data-tab="info8">${ic('layers')}8단 인포그래픽</button><button class="btn btn-sm" data-app-full>${ic('expand')}전체 화면</button><a class="btn btn-sm" href="#/apps">학습앱 ${SAPPS.length}개</a></div>
        </div>
        ${info8Dock(l)}
        <div class="app-row">${apps.map((a, i) => `<button class="btn btn-sm ${i === 0 ? 'btn-pri' : ''}" data-app="${a.id}" data-lectid="${l.id}">${esc(a.name)} · ${a.kb}KB</button>`).join('')}</div>
        <div class="app-frame" id="appHost">${apps[0] ? appFrame(apps[0].html, apps[0].name) : ''}</div>
        <div class="note" style="margin-top:12px">카드 뒤집기·빈칸 입력·원문 대조·문장 재조립·시험 신호를 한 화면에서 합니다. <b>전체 화면</b>을 누르면 앱만 크게 볼 수 있습니다.</div>`;
    }
    if (tab === 'quiz') {
      const qs = (PRO_SUB[subj] || {}).quiz || [];
      return `<div class="small muted" style="margin-bottom:12px">${esc(subj)} ${qs.length}문항 · 정답을 누르면 해설이 열립니다.</div>
        <div id="quizHost">${qs.map((q, i) => quizHTML(q, i)).join('')}</div>`;
    }
    if (tab === 'raw') {
      return `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
          <button class="btn btn-sm" data-copy="rawBody">전문 복사</button>
          <span class="chip">${nf(l.chars)}자 · ${esc(l.source)}</span>
        </div>
        <pre class="raw" id="rawBody">${esc(l.body)}</pre>`;
    }
    if (tab === 'web') {
      const now = sessUrl(l.id);
      return `<div class="pl-card" style="--g:${G[subj]}"><h4>이 수업의 웹 주소</h4>
          <p class="ai-body" style="display:block;font-size:13.5px">아래 주소를 누르면 <b>영어 경고·광고 화면 없이</b> 이 회차가 바로 열립니다. 열리는 화면은 지금 보는 앱과 같습니다(핵심 요약 · AI 해설 · 학습앱 · 퀴즈 · 전사본 · 원본 링크). 탭을 지정하지 않으면 AI 해설(해설이 없으면 핵심 요약)로 열리고, <b>요약부터 열기</b>로도 열 수 있습니다. 앱 안에서는 이 플레이어로 끝까지 읽을 수 있어 밖으로 나갈 필요가 없습니다.</p>
          <div class="urlbox"><div class="ub-t"><b>지금 바로 열리는 주소</b><span class="chip">경고창 없이 바로 열림</span></div>
            <code>${esc(now)}</code>
            <div class="row" style="margin-top:12px"><a class="btn btn-pri btn-sm" href="${esc(now)}" target="_blank" rel="noopener noreferrer">지금 열기 ${ic('upRight')}</a>
            <a class="btn btn-sm" href="${esc(now)}/sum" target="_blank" rel="noopener noreferrer">요약부터 열기 ${ic('upRight')}</a>
            <button class="btn btn-sm" data-copyurl="${esc(now)}">주소 복사</button></div></div>
          <div class="note">주소 형식: <code>${esc(SITE.home)}#/lecture/&lt;회차ID&gt;</code> — 탭을 바꾸려면 뒤에 <code>/ai</code>·<code>/sum</code>·<code>/raw</code>를 붙입니다. ${ALL_LEC.length}개 회차 주소 전체는 <a href="#/links">세션 링크</a>에서 한 번에 복사할 수 있습니다.</div></div>`;
    }
    if (tab === 'src') {
      const s = sessOf(l.id);
      const qp = QP[l.id];
      const q0 = String(l.body || '').trim();
      const qs = q0.slice(0, 600) + (q0.length > 600 ? '…' : '');
      return `<div class="pl-card" style="--g:${G[subj]}"><h4>퍼플렉시티에 올린 질문 원문</h4>
          ${qp ? `<p class="ai-body" style="display:block">이 수업을 정리할 때 퍼플렉시티에 올린 첫 질문입니다(질문 ${nf(qp.query_chars || 0)}자 · 답변 ${nf(qp.answer_chars || 0)}자 · ${qp.turns || 1}턴). 아래는 그 원문 앞부분이고, 전문은 ‘질문 전문 보기’로 확인합니다.</p>
          <blockquote class="cm-q" style="max-height:230px;overflow:auto">${esc(qp.prompt)}</blockquote>
          <div class="row" style="margin-top:8px">
            <button class="btn btn-sm" data-copytext="${esc(qp.prompt)}">질문 원문 복사</button>
            ${qp.url ? `<a class="btn btn-sm" href="${esc(qp.url)}" target="_blank" rel="noopener noreferrer">퍼플렉시티에서 열기 ${ic('upRight')}</a>` : ''}
            <button class="btn btn-sm" data-tab="raw">전사본 전문</button>
          </div>
          ${(qp.followups || []).length ? `<details class="cm-raw" style="margin-top:12px"><summary>이어서 물어본 질문 ${qp.followups.length}개</summary>${qp.followups.map(x => `<blockquote>「${esc(x)}」</blockquote>`).join('')}</details>` : ''}`
        : `<p class="ai-body" style="display:block">${/퍼플릭시티|perplexity/i.test(l.source || '') ? '이 수업은 전사본 전문을 퍼플렉시티에 올려 정리한 경우입니다. 아래가 그때 올린 질문(녹음 전사)의 첫부분입니다.' : '이 회차의 원본 자료 소스: <b>' + esc(l.source) + '</b>. 아래는 전사본 첫부분(질문에 해당하는 내용)입니다.'}</p>
          <blockquote class="cm-q" style="max-height:230px;overflow:auto">${esc(qs)}</blockquote>
          <div class="row" style="margin-top:8px"><button class="btn btn-sm" data-tab="raw">전문 보기</button><button class="btn btn-sm" data-copytext="${esc(q0.slice(0, 4000))}">질문 원문 복사</button></div>`}</div>
        <div class="pl-card" style="--g:${G[subj]}"><h4>퍼플렉시티 · 베이즈 AI 원본</h4>
        ${(s.perplexity && s.perplexity.length) || (s.baze && s.baze.length) ? linkList(s) :
        `<div class="empty" style="padding:24px">이 회차는 원본 세션 링크가 확보되지 않았습니다.<br><span class="small">전사본 원문은 <b>전사본 원문</b> 탭에서 전문으로 읽을 수 있습니다.</span></div>`}
        ${s.evidence ? `<div class="small muted" style="margin-top:12px">근거: ${s.evidence.map(esc).join(' · ')}</div>` : ''}
      </div>
      <div class="pl-card"><h4>원본을 여는 방법</h4>
        <div class="focus-list"><div class="fi">링크는 <b>구글 계정</b>으로 로그인해야 열립니다.</div>
        <div class="fi">퍼플렉시티는 세션 단위, 베이즈는 프로젝트 &gt; 워크스페이스 &gt; 세션 단위 주소입니다.</div>
        <div class="fi">세션이 만료되면 서비스에서 다시 로그인하면 같은 주소로 열립니다.</div></div></div>`;
    }
    return '';
  }

  function quizHTML(q, i) {
    if (q.type === 'mcq') {
      return `<div class="qcard" data-q="${q.id}">
        <div class="qtag"><span class="badge">${i + 1}</span><span class="chip">${esc(q.unit || '')}</span></div>
        <div class="qq">${esc(q.q)}</div>
        <div class="opts">${q.opts.map((o, oi) => `<button class="opt" data-opt="${oi}" data-qi="${q.id}" data-a="${q.a}"><span class="oi">${'①②③④'[oi] || oi + 1}</span><span>${esc(o)}</span></button>`).join('')}</div>
        <div class="why" hidden>${esc(q.why || '')}${q.trap ? `<br><b>함정</b> ${esc(q.trap)}` : ''}</div>
      </div>`;
    }
    if (q.type === 'ox') {
      return `<div class="qcard" data-q="${q.id}">
        <div class="qtag"><span class="badge">${i + 1}</span><span class="chip">OX</span></div>
        <div class="qq">${esc(q.q)}</div>
        <div class="oxrow"><button class="opt" data-ox="1" data-qi="${q.id}" data-a="${q.a ? 1 : 0}" style="flex:1;justify-content:center"><span class="oi">O</span></button>
        <button class="opt" data-ox="0" data-qi="${q.id}" data-a="${q.a ? 1 : 0}" style="flex:1;justify-content:center"><span class="oi">X</span></button></div>
        <div class="why" hidden>${esc(q.why || '')}</div></div>`;
    }
    return `<div class="qcard" data-q="${q.id}">
      <div class="qtag"><span class="badge">${i + 1}</span><span class="chip">단답</span></div>
      <div class="qq">${esc(q.q)}</div>
      <div style="display:flex;gap:8px;margin-top:12px"><input class="srch" style="flex:1;padding:12px" data-short="${q.id}" placeholder="답을 입력">
      <button class="btn btn-sm" data-short-check="${q.id}">확인</button></div>
      <div class="why" hidden>${esc(Array.isArray(q.a) ? q.a.join(' / ') : (q.a || q.why || ''))}</div></div>`;
  }

  /* ---------------------------------- tools ---------------------------------- */
  const TOOLS = {
    timer: ['timer', '포모도로 타이머', '25분 집중 · 5분 휴식'],
    flash: ['cards', '플래시카드', '과목별 카드 뒤집기'],
    quiz: ['quiz', '랜덤 퀴즈', '전 과목 무작위 10문항'],
    compare: ['compare', '비교표', '헷갈리는 개념 22쌍'],
    cheat: ['archive', '치트시트', '시험 직전 ' + ORDER.length + '과목 요약'],
    essay: ['pen', '서술형 연습', '12문항 · 모범답안'],
    planner: ['planner', '시험 플래너', '12/01~12/09 할 일'],
    search: ['search', '통합 검색', '기록·카드·강의'],
    guard: ['alert', '오개념 방어', '자주 틀리는 함정'],
    progress: ['progress', '내 진도', '읽음·북마크'],
    mask: ['mask', '암기 가림막', '답을 가리고 떠올리기'],
    wrong: ['wrong', '오답 노트', '틀린 문항만 다시'],
    focus: ['target', '출제 포인트', '과목별 핵심만'],
    plan3: ['plan', '집중 플랜 체크', '오늘부터 시험 전날까지 체크리스트'],
    rounds: ['rounds', '회독 카운터', '강의별 회독 횟수'],
    ox: ['ox', 'OX 퀴즈', '함정 문장 20문항'],
    kw: ['kw', '서술형 키워드 체크', '내 답의 키워드 점검'],
    forecast: ['forecast', '출제 유추 랭킹', '확률순 예상 포인트'],
    checklist: ['checklist', '시험 직전 체크', '준비물·당일 규정'],
    prefs: ['prefs', '읽기 설정 · 형광펜', '글꼴·크기·행간·단'],
  };
  TOOLS.cheat[2] = '시험 직전 ' + ORDER.length + '과목 요약';
  /* ------------------------- 선생님 코멘트 · 출제 유추 (v53) ------------------------- */
  const CM_ORDER = ['exam', 'scope', 'key', 'trap', 'task'];
  const CM_FONT = {
    sans: { label: '고딕', css: '-apple-system,BlinkMacSystemFont,\'Apple SD Gothic Neo\',Pretendard,system-ui,sans-serif' },
    serif: { label: '명조', css: 'Georgia,\'Nanum Myeongjo\',\'AppleMyungjo\',Batang,serif' },
    mono: { label: '모노', css: 'ui-monospace,SFMono-Regular,Consolas,\'D2Coding\',monospace' },
    round: { label: '둥근', css: '"NanumSquareRound","Apple SD Gothic Neo",ui-rounded,system-ui,sans-serif' },
  };
  const cmUI = {
    q: '', subj: '전체', type: '전체', lec: '',
    cols: [1, 2, 3, 4].includes(+store.get('cm.cols', 3)) ? +store.get('cm.cols', 3) : 3,
    font: CM_FONT[store.get('cm.font', 'round')] ? store.get('cm.font', 'round') : 'round',
    size: [13, 15, 17].includes(+store.get('cm.size', 15)) ? +store.get('cm.size', 15) : 15,
  };
  const cmSave = () => { store.set('cm.cols', cmUI.cols); store.set('cm.font', cmUI.font); store.set('cm.size', cmUI.size); };
  const cmHay = (c) => [c.topic, c.clean, c.quote, c.note, c.subj, c.date, String(c.p), (c.lec.length && (T[c.lec] || {}).title) || '', ((CM_TYPES[c.type] || {}).label || '')]
    .join(' ').toLowerCase();
  function cmFiltered() {
    const words = cmUI.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return CM.comments
      .filter(c => cmUI.subj === '전체' || c.subj === cmUI.subj)
      .filter(c => cmUI.type === '전체' || c.type === cmUI.type)
      .filter(c => !cmUI.lec || c.lec === cmUI.lec)
      .filter(c => !words.length || words.every(w => cmHay(c).includes(w)))
      .slice()
      .sort((a, b) => {
        const t = CM_ORDER.indexOf(a.type) - CM_ORDER.indexOf(b.type);
        if (t) return t;
        return (a.date + pad(a.p)) < (b.date + pad(b.p)) ? 1 : -1;
      });
  }
  // 검색어를 굵게 표시
  function cmHi(text) {
    const s = esc(text);
    const words = cmUI.q.trim().split(/\s+/).filter(w => w.length > 1).slice(0, 3).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (!words.length) return s;
    try { return s.replace(new RegExp('(' + words.join('|') + ')', 'gi'), '<mark>$1</mark>'); } catch (e) { return s; }
  }
  function cmTile(c) {
    const ty = CM_TYPES[c.type] || { label: c.type, color: '#6d28d9' };
    const l = T[c.lec];
    const L = dLabel(c.date);
    return `<article class="cm-tile" role="button" tabindex="0" data-cm-card="${esc(c.id)}" style="--c:${C[c.subj] || '#6366f1'};--t:${ty.color}">
      <div class="cm-tile-top"><span class="cm-type">${esc(ty.label)}</span><span class="cm-subj">${esc(SHORT[c.subj] || c.subj)}</span>
        <span class="cm-when">${L.mm}/${L.dd} ${c.p ? c.p + '교시' : ''}</span></div>
      <div class="cm-topic">${cmHi(c.topic)}</div>
      <p class="cm-clean">${cmHi(c.clean)}</p>
      <div class="cm-tile-foot"><span>${esc(l ? (l.title || '').slice(0, 26) : c.lec)}</span><span class="cm-more">자세히 →</span></div>
    </article>`;
  }
  function cmDetail(c) {
    const ty = CM_TYPES[c.type] || { label: c.type, color: '#6d28d9' };
    const l = T[c.lec];
    const L = dLabel(c.date);
    return `<div class="sheet" data-sheet><div class="sheet-in" role="dialog" aria-modal="true" style="--c:${C[c.subj] || '#6366f1'};--t:${ty.color}">
      <div class="sheet-hd"><div class="grab"></div><div class="sheet-title">
        <div class="kicker">${esc(c.subj)} · ${L.full} ${c.p ? c.p + '교시' : ''}</div>
        <h2>${esc(c.topic)}</h2>
        <div class="sub"><span class="cm-type">${esc(ty.label)}</span>${l ? `<span class="muted">${esc(l.title)}</span>` : ''}</div>
      </div><button class="icon-btn" data-close aria-label="닫기">${ic('close')}</button></div>
      <div class="sheet-bd">
        ${typeof sigFig === 'function' ? sigFig(c) : ''}
        <div class="cm-d-clean">${esc(c.clean)}</div>
        <div class="pl-card" style="margin-top:16px"><h4>왜 중요한가</h4><p style="margin:0;font-size:15px;line-height:1.72;color:var(--ink2)">${esc(c.note)}</p></div>
        <details class="cm-raw"><summary>수업 전사 원문 보기</summary><blockquote>「${esc(c.quote)}」</blockquote></details>
        <div class="row" style="margin-top:16px">
          ${l ? `<button class="btn btn-pri btn-sm" data-lect="${esc(c.lec)}">이 수업 열기 →</button>` : ''}
          <button class="btn btn-sm" data-copytext="${esc(c.clean)}">정제문 복사</button>
        </div>
      </div>
      <div class="sheet-ft"><button class="btn btn-ghost btn-sm" data-close>닫기</button><span class="small muted" style="margin-left:auto">${esc(c.id)}</span></div>
    </div></div>`;
  }
  function cmListHTML() {
    const list = cmFiltered();
    if (!list.length) return '<div class="empty">이 조건에 맞는 코멘트가 없습니다. 검색어나 필터를 지워 보세요.</div>';
    return list.map(cmTile).join('');
  }
  function commentsView() {
    const total = CM.comments.length;
    const byType = {}; CM.comments.forEach(c => { byType[c.type] = (byType[c.type] || 0) + 1; });
    const bySubj = {}; CM.comments.forEach(c => { bySubj[c.subj] = (bySubj[c.subj] || 0) + 1; });
    const fc = CM.forecast || {};
    const subjChip = (s, label) => `<button class="cm-chip${cmUI.subj === s ? ' on' : ''}" data-cm-subj="${esc(s)}">${esc(label)}${s === '전체' ? '' : ` <b>${bySubj[s] || 0}</b>`}</button>`;
    const typeChip = (s, label) => `<button class="cm-chip t${cmUI.type === s ? ' on' : ''}" style="${s === '전체' ? '' : `--t:${(CM_TYPES[s] || {}).color || '#6d28d9'}`}" data-cm-type="${esc(s)}">${esc(label)}${s === '전체' ? '' : ` <b>${byType[s] || 0}</b>`}</button>`;
    const lecOpts = [...new Set(CM.comments.map(c => c.lec))].map(id => T[id] ? `<option value="${esc(id)}"${cmUI.lec === id ? ' selected' : ''}>${esc(T[id].subject)} ${dLabel(T[id].date).mm}/${dLabel(T[id].date).dd} — ${esc((T[id].title || '').slice(0, 34))}</option>` : '').join('');
    const f = CM_FONT[cmUI.font];
    return `${chrome('#/comments')}
    <main class="wrap cm-wrap">
      <section class="course-head">
        <span class="eyebrow">선생님 코멘트 · 출제 유추</span>
        <h1 class="course-title">선생님이 직접 말한 <em>시험 신호</em> ${total}건</h1>
        <p class="lead muted" style="margin-top:8px">${total ? `전 회차 전사본 ${ALL_LEC.length}개(${Math.round((RAW.coverage&&RAW.coverage.chars||0)/10000)}만 자+)를 과목별로 끝까지 훑어, “이거 시험에 낸다”·“안 낸다”·“밑줄·별표”·“감점·실수”·“과제”라고 말한 부분을 골랐습니다. 음성인식 오류와 말더듬은 문맥에 맞게 다듬어 <b>정제문</b>으로 앞세우고, 원문은 카드를 눌러 확인할 수 있습니다.` : '코멘트 데이터가 없습니다.'}</p>
        <div class="cal-stats">
          ${CM_ORDER.map(t => `<span><b>${byType[t] || 0}</b> ${esc((CM_TYPES[t] || {}).label || t)}</span>`).join('')}
          <span><b>${ORDER.filter(s => bySubj[s]).length}</b> 과목</span>
        </div>
      </section>
      <section class="sec" style="padding-top:8px">
        <div class="cm-toolbar">
          <div class="cm-search"><span class="cm-ico">${ic('search')}</span>
            <input id="cmQ" type="search" value="${esc(cmUI.q)}" placeholder="검색 — 주제·문장·과목·날짜 (예: 별표, 127쪽, 히스타민)" aria-label="코멘트 검색">
            <button class="cm-x" id="cmClear" aria-label="검색 지우기">${ic('close')}</button></div>
          <div class="cm-f-row">${subjChip('전체', '전체 과목')}${ORDER.map(s => subjChip(s, SHORT[s] + ' ' + s)).join('')}</div>
          <div class="cm-f-row">${typeChip('전체', '전체 유형')}${CM_ORDER.map(t => typeChip(t, (CM_TYPES[t] || {}).label || t)).join('')}</div>
          <div class="cm-f-row cm-f-last">
            <select id="cmLec" aria-label="회차로 바로 가기"><option value="">회차 전체 (${new Set(CM.comments.map(c => c.lec)).size}개 수업)</option>${lecOpts}</select>
            <div class="cm-seg" role="group" aria-label="열 수">${[1, 2, 3, 4].map(n => `<button data-cm-cols="${n}" class="${cmUI.cols === n ? 'on' : ''}">${n}열</button>`).join('')}</div>
            <div class="cm-seg" role="group" aria-label="글꼴">${Object.entries(CM_FONT).map(([k, v]) => `<button data-cm-font="${k}" class="${cmUI.font === k ? 'on' : ''}" style="font-family:${v.css}">${v.label}</button>`).join('')}</div>
            <div class="cm-seg" role="group" aria-label="글자 크기">${[[13, '작게'], [15, '보통'], [17, '크게']].map(([n, l]) => `<button data-cm-size="${n}" class="${cmUI.size === n ? 'on' : ''}">${l}</button>`).join('')}</div>
          </div>
          <div class="cm-count"><b id="cmCount">${cmFiltered().length}</b> / ${total}건 · 열 ${cmUI.cols} · ${f.label} ${cmUI.size}px<span class="cm-hint">카드를 누르면 원문과 해설이 열립니다</span></div>
        </div>
        <div class="cm-grid" id="cmGrid" style="--cols:${cmUI.cols};--fs:${cmUI.size}px;font-family:${f.css}">${cmListHTML()}</div>
      </section>
      ${Object.keys(fc).length ? `<section class="sec">
        <div class="sec-hd"><div><h2>이번 2차고사 AI 출제 유추</h2><p>위 코멘트와 회차별 AI 해설을 종합해 정리한 예상 포인트입니다. 확률은 코멘트의 직접성(출제 예고 &gt; 개념 강조)을 기준으로 매겼습니다.</p></div></div>
        <div class="grid g-2">
          ${ORDER.filter(s => fc[s]).map(s => {
      const f2 = fc[s];
      return `<article class="cm-fc" style="--c:${C[s]}">
            <div class="cm-fc-hd"><span class="dot-g" style="background:${G[s]}">${SHORT[s]}</span><div><b>${esc(s)}</b><span class="small muted">${esc((S[s] || {}).exam || '')}</span></div></div>
            <p class="cm-sum">${esc(f2.summary)}</p>
            <div class="cm-kws">${(f2.keywords || []).map(k => `<span class="chip">${esc(k)}</span>`).join('')}</div>
            <div class="cm-qs">${(f2.questions || []).map(q => `<div class="cm-q-row"><span class="cm-p" style="--p:${Math.round((q.p || 0) * 100)}">${Math.round((q.p || 0) * 100)}%</span><div><b>${esc(q.q)}</b><span class="small muted">${esc(q.why)}</span></div></div>`).join('')}</div>
            <div class="cm-foot"><a class="btn btn-sm" href="#/course/${encodeURIComponent(s)}">${esc(s)} 강의실 →</a><a class="btn btn-sm" href="#/mock">모의고사</a></div>
          </article>`;
    }).join('')}
        </div>
      </section>` : ''}
    </main>${footer()}`;
  }
  function cmRepaint() {
    const g = $('#cmGrid'); if (!g) return;
    const f = CM_FONT[cmUI.font];
    g.style.setProperty('--cols', cmUI.cols);
    g.style.setProperty('--fs', cmUI.size + 'px');
    g.style.fontFamily = f.css;
    g.innerHTML = cmListHTML();
    const n = $('#cmCount'); if (n) n.textContent = cmFiltered().length;
    $$('[data-cm-subj]').forEach(b => b.classList.toggle('on', b.getAttribute('data-cm-subj') === cmUI.subj));
    $$('[data-cm-type]').forEach(b => b.classList.toggle('on', b.getAttribute('data-cm-type') === cmUI.type));
    $$('[data-cm-cols]').forEach(b => b.classList.toggle('on', +b.getAttribute('data-cm-cols') === cmUI.cols));
    $$('[data-cm-font]').forEach(b => b.classList.toggle('on', b.getAttribute('data-cm-font') === cmUI.font));
    $$('[data-cm-size]').forEach(b => b.classList.toggle('on', +b.getAttribute('data-cm-size') === cmUI.size));
    const cnt = $('.cm-count');
    if (cnt) cnt.innerHTML = `<b id="cmCount">${cmFiltered().length}</b> / ${CM.comments.length}건 · 열 ${cmUI.cols} · ${f.label} ${cmUI.size}px<span class="cm-hint">카드를 누르면 원문과 해설이 열립니다</span>`;
  }
  function bindCm() {
    const q = $('#cmQ');
    if (q) {
      q.value = cmUI.q;
      q.addEventListener('input', () => { cmUI.q = q.value; cmRepaint(); });
    }
    const cl = $('#cmClear');
    if (cl) cl.onclick = () => { cmUI.q = ''; if (q) q.value = ''; cmRepaint(); q && q.focus(); };
    const sel = $('#cmLec');
    if (sel) sel.onchange = () => { cmUI.lec = sel.value; cmRepaint(); };
  }

  /* ---------------------- 한별 피클 수확물 · 수행·과제 기록 ---------------------- */
  function tasksView() {
    const chat = HARV.chat || [], baze = HARV.baze || [];
    const typeOf = (r) => (r.type || '').split('·')[0];
    const bySubj = {}; chat.forEach(r => { bySubj[r.subject] = (bySubj[r.subject] || 0) + 1; });
    // 영문 키는 화면에 그대로 내보내지 않는다(v75) — 수확 데이터의 키를 한국어 라벨로 옮긴다.
    const KEYLBL = {
      why: '출제 이유', trap: '함정 포인트', traps: '함정 포인트', tasks: '과제·요건', status_notes: '진행 상태',
      setup: '준비물', calculation: '계산', structure: '구조', concept_link: '교과 연결', speaker: '발표자',
      wireless_charging: '무선충전 원리', energy_chain: '에너지 변환', one_line: '한 줄 정리', format: '형식',
      lessons: '배운 점', deduction_points: '감점 포인트', checked: '확인한 것', repeat_before_test: '시험 전 복습',
      items: '항목', grouping: '묶음', correction: '첨삭', marking: '채점', conditions: '조건', article_ref: '참고 기사',
      exam_question: '문항', options: '보기', selected: '고른 답', answer: '정답',
    };
    const lbl = (k) => KEYLBL[k] || '내용';
    const flat = (x) => (Array.isArray(x) ? x.join(' · ') : (x && typeof x === 'object' ? Object.values(x).map(flat).join(' · ') : x));
    const card = (r, ci) => {
      const c = r.content || {};
      const lines = [];
      const push = (k, v) => {
        if (!v) return;
        if (Array.isArray(v)) v.forEach(x => lines.push(`<li>${esc(flat(x))}</li>`));
        else if (typeof v === 'object') lines.push(`<li>${esc(flat(v))}</li>`);
        else lines.push(`<li><b>${esc(lbl(k))}</b> ${esc(v)}</li>`);
      };
      Object.entries(c).forEach(([k, v]) => push(k, v));
      const more = lines.length > 8;
      const bid = 'tasklines-' + ci;
      return `<article class="cm-fc" style="--c:${C[r.subject] || '#6366f1'}">
        <div class="cm-fc-hd"><span class="dot-g" style="background:${G[r.subject] || '#6d28d9'}">${SHORT[r.subject] || '기'}</span><div><b>${esc(r.topic || r.id)}</b><span class="small muted">${esc(r.subject)} · ${esc(r.date)} ${esc(r.time_kst || '')} · ${esc(r.type || '')}</span></div></div>
        <p class="cm-sum">${esc(r.summary || '')}</p>
        ${lines.length ? `<div class="task-lines" id="${bid}" data-open="${more ? '0' : '1'}" data-lines="${lines.length}"><ul class="li" style="font-size:12.8px;line-height:1.65">${lines.join('')}</ul>${more ? '<span class="task-fade" aria-hidden="true"></span>' : ''}</div>` : ''}
        ${more ? `<button class="btn btn-sm task-more" type="button" data-taskmore="${bid}" aria-expanded="false" aria-controls="${bid}">전체 보기 ${lines.length}줄</button>` : ''}
        ${(r.verbatim || []).length ? `<details class="cm-raw" style="margin-top:8px"><summary>대화 원문</summary><blockquote>「${esc(r.verbatim[0])}」</blockquote></details>` : ''}
      </article>`;
    };
    return `${chrome('#/tasks')}
    <main class="wrap">
      <section class="course-head"><span class="eyebrow">수행평가 · 과제 · 기록</span>
        <h1 class="course-title">앱에 없던 <em>공부 기록</em> ${chat.length + baze.length}건</h1>
        <p class="lead muted" style="margin-top:8px">한별 피클이 채팅 기록과 BAZE 회의록을 전수 검사해 찾아낸 2차고사 자료입니다. 앱의 전사본·해설·모의고사와 문구를 대조해 <b>겹치지 않는 것만</b> 담았습니다. 급우·교사 실명은 ○○ 처리.</p>
        <div class="cal-stats"><span><b>${chat.length}</b> 채팅 수확</span><span><b>${baze.length}</b> BAZE 신규</span><span><b>${Object.keys(bySubj).length}</b> 과목</span></div></section>
      <section class="sec" style="padding-top:8px">
        <div class="sec-hd"><div><h2>채팅에서 나온 공부 기록</h2><p>수행평가 과제 조건·실험 계산·오답노트·구술 피드백 — 대화에서만 만들어져 앱에 없던 것.</p></div></div>
        <div class="grid g-2">${chat.map((r, i) => card(r, i)).join('')}</div>
      </section>
      <section class="sec">
        <div class="sec-hd"><div><h2>BAZE 회의록에서 새로 찾은 수업</h2><p>전사본은 <a href="#/archive">아카이브</a>와 각 과목 강의실에 ‘추가 회차’로 들어가 있습니다.</p></div></div>
        <div class="grid g-2">${baze.map(b => `<article class="cm-fc" style="--c:${C[b.subject] || '#6366f1'}">
          <div class="cm-fc-hd"><span class="dot-g" style="background:${G[b.subject] || '#6d28d9'}">${SHORT[b.subject] || '기'}</span><div><b>${esc(b.title)}</b><span class="small muted">${esc(b.subject)} · ${esc(b.date)} · ${nf(b.chars)}자</span></div></div>
          <p class="cm-sum">${esc(b.summary)}</p>
          <div class="cm-foot"><button class="btn btn-sm" data-lect="${esc(b.id)}">이 수업 열기 →</button>${b.url ? `<a class="btn btn-sm" href="${esc(b.url)}" target="_blank" rel="noopener noreferrer">BAZE 원문 ${ic('upRight')}</a>` : ''}</div>
        </article>`).join('')}</div>
      </section>
    </main>${footer()}`;
  }

  /* ---------------------- 퍼플렉시티 학습 질문·답변 (전수 재조사) ---------------------- */
  function pplxView() {
    const S = PPLX.sessions || [];
    const meta = PPLX.meta || {};
    const c0 = meta.counts || {};
    const subs = ORDER.filter(s => S.some(x => x.subject === s));
    const card = (s) => {
      const qa = s.qa || [];
      return `<article class="cm-fc px-card" style="--c:${C[s.subject] || '#6366f1'}" data-subj="${esc(s.subject)}" data-txt="${esc((s.title + ' ' + qa.map(x => x.q + ' ' + x.a).join(' ')).toLowerCase())}">
        <div class="cm-fc-hd"><span class="dot-g" style="background:${G[s.subject] || '#6d28d9'}">${SHORT[s.subject] || '기'}</span><div><b>${esc(s.title)}</b><span class="small muted">${esc(s.date)} ${s.period ? s.period + '교시' : '교시 미상'} · ${esc(s.kind || '')} · ${s.turns || qa.length}턴 · 질문 ${nf(s.q_chars)}자 / 답변 ${nf(s.a_chars)}자</span></div></div>
        ${s.note ? `<p class="cm-sum">${esc(s.note)}</p>` : ''}
        ${s.prompt_excerpt && s.lesson ? `<details class="cm-raw" style="margin-top:6px"><summary>첫 질문(수업 전사본) 앞부분</summary><blockquote class="cm-q">${esc(s.prompt_excerpt)}</blockquote></details>` : ''}
        <div class="row" style="margin-top:8px">
          ${s.lesson ? `<button class="btn btn-sm" data-lect="${esc(s.lesson)}">이 수업 열기 →</button>` : ''}
          ${s.url ? `<a class="btn btn-sm" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">퍼플렉시티 원본 ${ic('upRight')}</a>` : ''}
        </div>
        ${qa.map((x, j) => `<details class="cm-raw" style="margin-top:8px"><summary>질문 ${j + 1}. ${esc(String(x.q).slice(0, 54))}${String(x.q).length > 54 ? '…' : ''}</summary>
          <blockquote class="cm-q" style="white-space:pre-wrap">${esc(x.q)}</blockquote>
          <div class="ai-body" style="display:block;white-space:pre-wrap;font-size:13px;line-height:1.7">${esc(x.a)}</div>
        </details>`).join('')}
      </article>`;
    };
    return `${chrome('#/pplx')}
    <main class="wrap">
      <section class="course-head"><span class="eyebrow">퍼플렉시티 학습 질문·답변</span>
        <h1 class="course-title">새로 찾은 공부 세션 <em>${S.length}건</em> — 질문과 AI 답변 전문</h1>
        <p class="lead muted" style="margin-top:8px">10/19~12/05 퍼플렉시티를 전수(기간 ${nf(c0.period_sessions || 0)}세션 + 라이브 12/03~05) 훑어, 앱에 없던 7과목 공부 세션만 담았습니다. 첫 질문이 수업 전사본인 경우 전문은 그 회차의 <b>전사본</b> 탭에 있고, 여기에는 이어서 물어본 질문과 답변을 실었습니다. 급우·교사 실명은 ○○ 처리.</p>
        <div class="cal-stats"><span><b>${S.length}</b> 새 세션</span><span><b>${nf(c0.new_q_chars || 0)}</b>자 질문</span><span><b>${nf(c0.new_a_chars || 0)}</b>자 답변</span><span><b>${subs.length}</b> 과목</span></div></section>
      <section class="sec" style="padding-top:8px">
        <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:12px;align-items:center">
          <input id="pxQ" class="srch" placeholder="질문·답변 검색" style="max-width:260px">
          <button class="btn btn-sm btn-pri" data-psub="">전체 ${S.length}</button>
          ${subs.map(sb => `<button class="btn btn-sm" data-psub="${esc(sb)}">${esc(sb)} ${S.filter(x => x.subject === sb).length}</button>`).join('')}
        </div>
        <div class="grid g-2" id="pxList">${S.map(card).join('')}</div>
        <div class="empty" id="pxEmpty" style="padding:28px" hidden>조건에 맞는 세션이 없습니다.</div>
      </section>
    </main>${footer()}`;
  }
  function bindPplx() {
    const q = $('#pxQ'), empty = $('#pxEmpty');
    let sub = '';
    const apply = () => {
      const t = (q && q.value || '').trim().toLowerCase();
      let n = 0;
      $$('.px-card').forEach(el => {
        const ok = (!sub || el.dataset.subj === sub) && (!t || (el.dataset.txt || '').includes(t));
        el.hidden = !ok; if (ok) n++;
      });
      if (empty) empty.hidden = n > 0;
    };
    if (q) q.addEventListener('input', apply);
    $$('[data-psub]').forEach(b => b.addEventListener('click', () => {
      sub = b.dataset.psub || '';
      $$('[data-psub]').forEach(x => x.classList.toggle('btn-pri', x === b));
      apply();
    }));
  }

  /* ---------------------- 회차별 학습앱 106개 --------------------------- */
  function appsIndexView() {
    const bySubj = {}; SAPPS.forEach(a => { (bySubj[a.subject] = bySubj[a.subject] || []).push(a); });
    return `${chrome('#/apps')}
    <main class="wrap">
      <section class="course-head"><span class="eyebrow">회차별 내장 학습앱</span>
        <h1 class="course-title">수업 ${SAPPS.length}개 = 학습앱 <em>${SAPPS.length}개</em></h1>
        <p class="lead muted" style="margin-top:8px">회차 하나에 앱 하나(1:1)입니다. 앱은 그 수업의 전사본과 AI 해설만으로 만듭니다 — 핵심 카드 회전, 빈칸 입력, 원문 대조(O/X), 문장 재조립, 그리고 그 회차의 선생님 코멘트.</p></section>
      <section class="sec" style="padding-top:14px"><a class="tool if4-banner" href="#/info8" style="text-decoration:none"><span class="ti" style="background:var(--g-iris);color:#fff">${ic('layers')}</span><b>8단 인포그래픽 ${nf(IF8_CARDS)}장</b><span>${IF8_LECS}회차 × 8장 — 개념 · 메커니즘 · 4분면 · 함정 · 비교 · 키워드 · 풀이 · 점검</span></a></section>
      ${ORDER.filter(s => bySubj[s]).map(s => `<section class="sec">
        <div class="sec-hd"><div><h2>${esc(s)}</h2><p>${bySubj[s].length}개 회차 · 앱 ${bySubj[s].length}개</p></div></div>
        <div class="grid g-3">${bySubj[s].map(a => {
      const l = T[a.lectid] || {};
      const L = dLabel(a.date);
      return `<button class="tool" data-lect-app="${esc(a.lectid)}"><span class="ti" style="background:${G[s]};color:#fff">${SHORT[s]}</span><b>${esc((l.title || a.name).slice(0, 34))}</b><span>${L.mm}/${L.dd} ${a.period ? a.period + '교시' : '교시 미상'} · ${a.kb}KB${if8(a.lectid) ? ' · 인포 8장' : ''}</span></button>`;
    }).join('')}</div>
      </section>`).join('')}
    </main>${footer()}`;
  }

  function toolsView() {
    return `${chrome('#/tools')}
    <main class="wrap">
      <section class="course-head"><span class="eyebrow">학습 도구</span><h1 class="course-title">도구함</h1>
        <p class="lead muted" style="margin-top:8px;font-size:12px">타이머·카드·퀴즈·플래너. 체크와 진도는 이 브라우저에 저장됩니다.</p></section>
      <section class="sec" style="padding-top:16px"><div class="grid g-3">
        ${Object.entries(TOOLS).filter(([k]) => k !== 'focus').map(([k, [i, t, s]]) => k === 'plan3' ? `<button class="tool" data-tool="${k}"><span class="ti">${ic(i)}</span><b>${esc(planTitle())}</b><span>${esc(planDays().map(p => p.lab.split(' · ')[0]).join('·'))} 체크</span></button>` : `<button class="tool" data-tool="${k}"><span class="ti">${ic(i)}</span><b>${esc(t)}</b><span>${s}</span></button>`).join('')}
      </div></section>
      <section class="sec"><div class="grid g-2">
        <a class="tool" href="#/apps" style="text-decoration:none"><span class="ti">${ic('layers')}</span><b>회차별 내장 학습앱 ${SAPPS.length}개</b><span>수업 1개 = 앱 1개 · 카드·빈칸·대조·재조립</span></a>
        <a class="tool" href="#/tasks" style="text-decoration:none"><span class="ti">${ic('pen')}</span><b>수행·과제 기록 ${(HARV.chat || []).length + (HARV.baze || []).length}건</b><span>채팅·BAZE에서 찾은 과제 조건과 실험 계산</span></a>
      </div></section>
    </main>${footer()}`;
  }

  function toolSheet(k, opt) {
    const title = k === 'plan3' ? planTitle() : (TOOLS[k] ? TOOLS[k][1] : '');
    // JELLYKIT 레이어가 추가한 도구(서술형 Diff·계산기·단위 변환·데이터 관리)는 여기서 본문을 받는다.
    let body = (typeof jkToolSheetBody === 'function') ? jkToolSheetBody(k, opt) : '';
    if (k === 'timer') body = toolTimer();
    else if (k === 'flash') body = toolFlash(opt && opt.subj);
    else if (k === 'quiz') body = toolQuiz();
    else if (k === 'compare') body = toolCompare();
    else if (k === 'cheat') body = toolCheat();
    else if (k === 'essay') body = toolEssay();
    else if (k === 'planner') body = toolPlanner();
    else if (k === 'search') body = toolSearch();
    else if (k === 'guard') body = toolGuard();
    else if (k === 'progress') body = toolProgress();
    else if (k === 'mask') body = toolMask(opt && opt.subj);
    else if (k === 'wrong') body = toolWrong();
    else if (k === 'focus') body = toolFocus(opt && opt.subj);
    else if (k === 'plan3') body = toolD3Plan();
    else if (k === 'rounds') body = toolRounds(opt && opt.subj);
    else if (k === 'ox') body = toolOX(opt && opt.subj);
    else if (k === 'kw') body = toolKW(opt && opt.subj);
    else if (k === 'forecast') body = toolForecast(opt && opt.subj);
    else if (k === 'checklist') body = toolChecklist();
    else if (k === 'prefs') body = toolPrefs();
    else if (typeof V67_TOOLS !== 'undefined' && V67_TOOLS[k]) body = V67_TOOLS[k](opt);
    return `<div class="sheet" data-sheet><div class="sheet-in" role="dialog" aria-modal="true">
      <div class="sheet-hd"><div class="grab"></div><div class="sheet-title"><div class="kicker">도구</div><h2>${esc(title)}</h2></div>
      <button class="icon-btn" data-close aria-label="닫기">${ic('close')}</button></div>
      <div class="sheet-bd" id="toolBody">${body}</div>
      <div class="sheet-ft"><button class="btn btn-ghost btn-sm" data-close>닫기</button></div>
    </div></div>`;
  }

  function toolTimer() {
    return `<div class="timer">
      <div class="dial"><svg width="220" height="220" viewBox="0 0 220 220">
        <circle cx="110" cy="110" r="96" fill="none" stroke="var(--surface2)" stroke-width="12"/>
        <circle id="tRing" cx="110" cy="110" r="96" fill="none" stroke="url(#tg)" stroke-width="12" stroke-linecap="round"
          stroke-dasharray="603" stroke-dashoffset="0"/>
        <defs><linearGradient id="tg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6366f1"/><stop offset="1" stop-color="#06b6d4"/></linearGradient></defs>
      </svg><div class="tval"><span id="tText">25:00</span><small id="tMode">집중</small></div></div>
      <div style="display:flex;gap:8px"><button class="btn btn-pri" id="tStart">시작</button><button class="btn" id="tReset">초기화</button>
      <button class="btn" id="tModeBtn">휴식 5분</button></div>
      <div class="small muted">한 세션을 마치면 자동으로 집중/휴식이 바뀝니다.</div>
    </div>`;
  }
  const timer = { left: 1500, on: false, focus: true, id: null };
  function timerPaint() {
    const t = $('#tText'), m = $('#tMode'), r = $('#tRing');
    if (!t) return;
    t.textContent = `${pad(Math.floor(timer.left / 60))}:${pad(timer.left % 60)}`;
    m.textContent = timer.focus ? '집중' : '휴식';
    const total = timer.focus ? 1500 : 300;
    if (r) r.setAttribute('stroke-dashoffset', String(603 - 603 * (timer.left / total)));
  }
  function toolFlash(subj) {
    const s = subj && PRO_SUB[subj] ? subj : ORDER[0];
    const cards = (PRO_SUB[s] || {}).cards || [];
    return `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px">${ORDER.map(x => `<button class="chip ${x === s ? 'dot' : ''}" data-flash-subj="${x}" style="${x === s ? 'background:' + G[x] + ';color:#fff;border-color:transparent' : ''}">${esc(x)}</button>`).join('')}</div>
      <div class="fc" id="fc" data-i="0"><div class="fc-in" id="fcIn">
        <div class="fc-face" id="fcFront"><span class="chip">${esc(s)} · 1/${cards.length}</span><div class="q">${cards[0] ? cards[0].q : '카드가 없습니다'}</div><div class="small muted" style="margin-top:auto">눌러서 답 보기</div></div>
        <div class="fc-face back" id="fcBack"><span class="chip">답</span><div class="a">${cards[0] ? cards[0].a : ''}</div>${cards[0] && cards[0].f ? `<div class="note" style="margin-top:auto">${esc(cards[0].f)}</div>` : ''}</div>
      </div></div>
      <div style="display:flex;gap:8px;justify-content:center;margin-top:16px"><button class="btn btn-sm" data-fc="-1">${ic('arrowL')}</button>
      <button class="btn btn-sm" data-fc="flip">뒤집기</button><button class="btn btn-sm" data-fc="1">${ic('arrowR')}</button></div>`;
  }
  const flashState = { subj: ORDER[0], i: 0 };
  function flashPaint() {
    const cards = (PRO_SUB[flashState.subj] || {}).cards || [];
    const c = cards[flashState.i]; if (!c) return;
    $('#fcFront').innerHTML = `<span class="chip">${esc(flashState.subj)} · ${flashState.i + 1}/${cards.length}</span><div class="q">${esc(c.q)}</div><div class="small muted" style="margin-top:auto">눌러서 답 보기</div>`;
    $('#fcBack').innerHTML = `<span class="chip">답</span><div class="a">${esc(c.a)}</div>${c.f ? `<div class="note" style="margin-top:auto">${esc(c.f)}</div>` : ''}`;
    $('#fc').classList.remove('flip');
  }
  function toolQuiz() {
    const all = [];
    ORDER.forEach(s => ((PRO_SUB[s] || {}).quiz || []).forEach(q => all.push(Object.assign({ subj: s }, q))));
    const pick = all.slice().sort(() => Math.random() - .5).slice(0, 10);
    return `<div class="small muted" style="margin-bottom:12px">${pick.length}문항 · 과목 무작위</div>
      ${pick.map((q, i) => `<div class="qcard" data-q="${q.id}"><div class="qtag"><span class="badge">${i + 1}</span><span class="chip">${esc(q.subj)}</span></div>${quizBody(q)}</div>`).join('')}`;
  }
  function quizBody(q) {
    if (q.type === 'mcq') return `<div class="qq">${esc(q.q)}</div><div class="opts">${q.opts.map((o, oi) => `<button class="opt" data-opt="${oi}" data-qi="${q.id}" data-a="${q.a}"><span class="oi">${oi + 1}</span><span>${esc(o)}</span></button>`).join('')}</div><div class="why" hidden>${esc(q.why || '')}</div>`;
    if (q.type === 'ox') { const a = q.a ? 1 : 0; return `<div class="qq">${esc(q.q)}</div><div class="oxrow"><button class="opt" data-ox="1" data-qi="${q.id}" data-a="${a}" style="flex:1;justify-content:center">O</button><button class="opt" data-ox="0" data-qi="${q.id}" data-a="${a}" style="flex:1;justify-content:center">X</button></div><div class="why" hidden>${esc(q.why || '')}</div>`; }
    return `<div class="qq">${esc(q.q)}</div><div style="display:flex;gap:8px;margin-top:12px"><input class="srch" style="flex:1" data-short="${q.id}" placeholder="답 입력"><button class="btn btn-sm" data-short-check="${q.id}">확인</button></div><div class="why" hidden>${esc(Array.isArray(q.a) ? q.a.join(' / ') : (q.a || ''))}</div>`;
  }
  function toolCompare() {
    return EXTRA.compare.map(c => `<div style="margin-bottom:16px"><h4>${esc(c.s)} · ${esc(c.t)}</h4>
      <div class="cmp"><div><h4>${esc(c.l.n)}</h4>${c.l.r.map(r => `<div class="r"><b>${esc(r[0])}</b><span>${r[1]}</span></div>`).join('')}</div>
      <div><h4>${esc(c.r.n)}</h4>${c.r.r.map(r => `<div class="r"><b>${esc(r[0])}</b><span>${r[1]}</span></div>`).join('')}</div></div></div>`).join('');
  }
  function toolCheat() {
    return EXTRA.cheat.map(c => `<div class="pl-card"><h4>${esc(c.s)} · ${esc(c.exam)}</h4><div class="small muted" style="margin-bottom:8px">${esc(c.scope)}</div>
      ${c.secs.map(sec => `<div style="margin-top:12px"><b>${esc(sec.t)}</b>
        <table class="tbl">${sec.rows.map(r => `<tr><th style="width:96px">${r[0]}</th><td>${r[1]}</td></tr>`).join('')}</table></div>`).join('')}</div>`).join('');
  }
  function toolEssay() {
    return EXTRA.essay.map(e => `<div class="qcard"><div class="qtag"><span class="badge">${esc(e.id)}</span><span class="chip">${esc(e.s)}</span><span class="chip">${e.pts}점</span></div>
      <div class="qq">${esc(e.q)}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">${(e.keys || []).map(k => `<span class="chip">${esc(k)}</span>`).join('')}</div>
      <button class="btn btn-sm" data-essay="${e.id}" style="margin-top:12px">모범답안 보기</button>
      <div class="why" id="es-${e.id}" hidden>${esc(e.model)}</div></div>`).join('');
  }
  function toolPlanner() {
    return EXTRA.planner.days.map(d => `<div class="plan-day"><h4>${esc(d.lab)} <span class="chip">${esc(d.focus)}</span></h4>
      ${d.tasks.map((t, i) => { const k = d.d + '|' + i; const on = store.get('plan', {})[k]; return `<label class="plan-task ${on ? 'done' : ''}"><input type="checkbox" data-plan="${k}" ${on ? 'checked' : ''}><span>${esc(t.s)} — ${esc(t.t)}</span><span class="m">${t.min}분</span></label>`; }).join('')}</div>`).join('');
  }
  function toolSearch() {
    return `<div class="srch"><span class="muted">${ic('search')}</span><input id="sq" placeholder="과목·개념·키워드 (예: 정족수, 전세포, 넓이)" autocomplete="off"></div>
      <div class="res" id="sres"><div class="empty">검색어를 입력하세요. 기록 53건 · 카드 52장 · 강의 ${ALL_LEC.length}개를 한 번에 찾습니다.</div></div>`;
  }
  function toolGuard() {
    return (EXTRA.guard.mis || []).map(m => `<div class="qcard"><div class="qtag"><span class="chip">${esc(m.s)}</span></div>
      <div class="qq">${esc(m.t)}</div><div class="why">${esc(m.why)}</div></div>`).join('');
  }
  function toolProgress() {
    return `<div class="stat" style="margin-bottom:16px">
      <div><b>${state.read.size}</b><span>읽은 강의</span></div>
      <div><b>${state.mark.size}</b><span>북마크</span></div>
      <div><b>${ALL_LEC.filter(l => sessCount(l.id)).length}</b><span>원본 연동</span></div>
      <div><b>${Object.keys(byDate).length}</b><span>기록한 날</span></div></div>
      <h4 style="margin:8px 0">과목별 진도</h4>
      ${ORDER.map(s => { const L = LEC_BY_SUBJ[s] || []; const r = L.filter(l => state.read.has(l.id)).length; return `<div style="display:flex;align-items:center;gap:12px;margin:8px 0"><span style="width:84px">${esc(s)}</span><div class="meter" style="flex:1"><i style="width:${pct(r, L.length)}%;background:${G[s]}"></i></div><span class="small muted">${r}/${L.length}</span></div>`; }).join('')}
      <h4 style="margin:16px 0 8px">북마크한 강의</h4>
      ${state.mark.size ? ALL_LEC.filter(l => state.mark.has(l.id)).map(l => `<button class="post" data-lect="${l.id}"><span class="pi">${l.period}</span><span class="pt">${esc(l.title)}</span></button>`).join('') : '<div class="empty">아직 없습니다. 플레이어에서 북마크할 수 있습니다.</div>'}`;
  }

  /* [pickle-hanbyeol] 암기 가림막 · 오답 노트 */
  const maskState = { subj: ORDER[0], i: 0 };
  function toolMask(subj) {
    if (typeof v107MaskBody === 'function') {
      const s0 = subj && PRO_SUB[subj] ? subj : (maskState.subj || ORDER[0]);
      maskState.subj = s0; maskState.i = 0;
      try { V107.maskMode = store.get('maskMode', 'blur') || 'blur'; } catch (e) { }
      return `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">${ORDER.map(x => `<button class="chip" data-mask-subj="${x}" style="${x === s0 ? 'background:' + G[x] + ';color:#fff;border-color:transparent' : ''}">${esc(x)}</button>`).join('')}</div>` + v107MaskBody();
    }
    const s = subj && PRO_SUB[subj] ? subj : ORDER[0];
    maskState.subj = s; maskState.i = 0;
    const cards = (PRO_SUB[s] || {}).cards || [];
    const c = cards[0];
    return `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px">${ORDER.map(x => `<button class="chip" data-mask-subj="${x}" style="${x === s ? 'background:' + G[x] + ';color:#fff;border-color:transparent' : ''}">${esc(x)}</button>`).join('')}</div>
      <div class="mask-card" id="maskCard" role="button" tabindex="0" aria-label="눌러서 답 확인">
        <span class="chip">${esc(s)} · <b id="maskPos">1</b>/${cards.length}</span>
        <div class="mq" id="maskQ">${c ? esc(c.q) : '카드가 없습니다'}</div>
        <div class="ans" id="maskA">${c ? esc(c.a) : ''}</div>
        <div class="small muted" id="maskTip">답이 흐려져 있습니다. 먼저 떠올린 뒤 눌러 확인하세요.</div>
      </div>
      <div style="display:flex;gap:8px;justify-content:center;margin-top:16px">
        <button class="btn btn-sm" data-mask="prev">${ic('arrowL')}</button>
        <button class="btn btn-sm btn-pri" data-mask="flip">답 보기</button>
        <button class="btn btn-sm" data-mask="next">${ic('arrowR')}</button></div>`;
  }
  function maskPaint() {
    const cards = (PRO_SUB[maskState.subj] || {}).cards || [];
    const c = cards[maskState.i]; if (!c) return;
    const q = $('#maskQ'), a = $('#maskA'), pos = $('#maskPos'), card = $('#maskCard');
    if (q) q.textContent = c.q;
    if (a) a.textContent = c.a + (c.f ? ' · ' + c.f : '');
    if (pos) pos.textContent = String(maskState.i + 1);
    if (card) card.classList.remove('on');
  }
  function toolWrong() {
    const arr = store.get('wrong', []);
    if (!arr.length) return '<div class="empty">아직 틀린 문항이 없습니다. 랜덤 퀴즈를 먼저 풀어 보세요.</div><div style="margin-top:12px"><button class="btn btn-sm" data-tool="quiz">퀴즈 풀기</button></div>';
    return `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><span class="small muted">${arr.length}문항 저장됨</span>
      <button class="btn btn-sm" data-wrong-clear="1">모두 지우기</button></div>` +
      arr.map((w, i) => `<div class="qcard"><div class="qtag"><span class="chip">${esc(w.subj || '')}</span><span class="badge">${esc(w.at || '')}</span></div>
        <div class="qq">${esc(w.q)}</div>
        <div class="small" style="margin-top:8px"><b>내 답</b> ${esc(Array.isArray(w.opts) && w.opts.length ? (w.opts[w.pick] || '') : w.pick)}</div>
        <div class="small" style="margin-top:4px"><b>정답</b> ${esc(Array.isArray(w.opts) && w.opts.length ? (w.opts[w.a] || '') : w.a)}</div>
        <div class="why" style="margin-top:8px">${esc(w.why || '')}</div>
        <button class="btn btn-sm" data-wrong-del="${i}" style="margin-top:12px">이 문항 지우기</button></div>`).join('');
  }
  function pushWrong(id, pick) {
    let q = null, subj = '';
    for (const s of ORDER) { const x = ((PRO_SUB[s] || {}).quiz || []).find(y => y.id === id); if (x) { q = x; subj = s; break; } }
    if (!q) return;
    const arr = store.get('wrong', []);
    if (arr.some(w => w.id === id)) return;
    arr.unshift({ id, subj, q: q.q, opts: q.opts || [], a: q.a, pick, why: q.why || '', at: new Date().toISOString().slice(0, 10) });
    store.set('wrong', arr.slice(0, 60));
  }

  function toolFocus(subj) {
    const s = subj && S[subj] ? subj : ORDER[0];
    return `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px">${ORDER.map(x => `<button class="chip ${x === s ? 'dot' : ''}" data-focus-subj="${x}" style="${x === s ? 'background:' + G[x] + ';color:#fff;border-color:transparent' : ''}">${esc(x)}</button>`).join('')}</div>
      <div class="pl-card" style="--g:${G[s]}"><h4>출제 포인트</h4><div class="focus-list">${FOCUS(s).map(f => `<div class="fi">${f}</div>`).join('')}</div></div>
      ${DEEP(s).points && DEEP(s).points.length ? `<div class="pl-card"><h4>보강</h4><div class="focus-list">${DEEP(s).points.map(f => `<div class="fi">${f}</div>`).join('')}</div></div>` : ''}
      ${DEEP(s).traps && DEEP(s).traps.length ? `<div class="pl-card"><h4>함정</h4><div class="focus-list">${DEEP(s).traps.map(f => `<div class="fi">${f}</div>`).join('')}</div></div>` : ''}`;
  }

  /* ---------------------------------- data view ---------------------------------- */
  function linksView() {
    const total = ALL_LEC.length;
    return `${chrome('#/links')}
    <main class="wrap">
      <section class="course-head">
        <span class="eyebrow">세션 링크 · ${total}개 회차</span>
        <h1 class="course-title">교시마다 <em>하나의 웹 주소</em></h1>
        <p class="lead muted" style="margin-top:8px">회차마다 웹 주소가 하나씩 있고, 누르면 <b>경고·광고 화면 없이</b> 그 회차의 플레이어가 바로 열립니다. 앱 안에서는 각 행의 <b>앱에서 열기</b>를 누르면 화면 이동 없이 현재 앱에서 열립니다.</p>
        <div class="row" style="margin-top:16px;gap:8px">
          <button class="btn btn-pri btn-sm" id="copyAllLinks">전체 주소 복사</button>
          <a class="btn btn-sm" href="${SITE.home}" target="_blank" rel="noopener noreferrer">웹에서 앱 열기 ${ic('upRight')}</a>
          <a class="btn btn-sm" href="https://exam2-nb-gallery.deed.page/" target="_blank" rel="noopener noreferrer">나노바나나 갤러리 824장 ${ic('upRight')}</a>
          <span class="chip">${total}개 · AI 해설 ${ALL_LEC.filter(l => aiNote(l.id)).length}개</span>
        </div>
      </section>
      <section class="pl-card" style="margin-top:16px"><h4>베이즈 136건 지메일 DB 아카이브</h4><div class="focus-list">
        <div class="fi"><b>baze136.deed.page</b> — 베이즈 A계정 지메일에 1건=1메일로 쌓인 <b>136통</b> 기록(수업 전사·정밀분석·학습앱·위치·교회·생활)을 넘겨 보는 외부 아카이브입니다. 이 앱은 그중 <b>2차고사 6과목 시험범위</b>에 해당하는 내용만 골라 담았습니다.</div>
        <div class="fi">2026-12-06 대조 결과 — 후보 21건 중 중복 5건을 빼고 <b>11/18 1교시 미적분(삼차함수·속도와 가속도·정적분)</b> 1회차를 새로 넣고, 11/23 물리학은 기존 회차 해설에 보강했습니다.</div>
        <div class="row" style="margin-top:8px"><a class="btn btn-pri btn-sm" href="https://baze136.deed.page/" target="_blank" rel="noopener noreferrer">baze136.deed.page 열기 ${ic('upRight')}</a></div>
      </div></section>
      <section class="pl-card" style="margin-top:16px"><h4>나노바나나 프로 · 시험정리 갤러리 824장</h4><div class="focus-list">
        <div class="fi"><b>exam2-nb-gallery.deed.page</b> — 2차고사 대비 인포그래픽 <b>824장</b>(회차 103개 × 8종 카드)을 모아 보는 전용 갤러리입니다. 아직 생성 전인 슬롯은 <b>생성 대기</b>로 표시되고, 완성된 카드는 크게 보기·저장이 됩니다.</div>
        <div class="fi">과목 탭(생명과학·영어Ⅱ·독서와작문·물리학·정치·미적분Ⅰ·법과사회)과 키워드 검색, 회차별 그룹, 라이트박스(←/→ 이동·확대·수업 포인트)를 제공합니다.</div>
        <div class="row" style="margin-top:8px"><a class="btn btn-pri btn-sm" href="https://exam2-nb-gallery.deed.page/" target="_blank" rel="noopener noreferrer">나노바나나 갤러리 열기 ${ic('upRight')}</a></div>
      </div></section>
      ${ORDER.map(s => {
      const list = LEC_BY_SUBJ[s] || []; if (!list.length) return '';
      return `<section class="chapter card" style="--g:${G[s]}">
          <div class="chapter-hd"><div><div class="chapter-unit">${esc(s)}</div><h3>${list.length}개 회차 · 웹 주소</h3></div><span class="num">${SHORT[s]}</span></div>
          ${list.map(l => {
        const L = dLabel(l.date);
        return `<div class="lrow2">
              <span class="lr-d">${L.mm} ${L.dd} · ${pl(l.period)}</span>
              <a class="lr-t" href="${esc(sessUrl(l.id))}" target="_blank" rel="noopener noreferrer">${esc(l.title)}<span>${esc(sessUrl(l.id))}</span></a>
              <span class="lr-a"><button class="btn btn-sm" data-copyurl="${esc(sessUrl(l.id))}">복사</button>
              <button class="btn btn-sm" data-lect="${l.id}">앱에서 열기</button></span>
            </div>`; }).join('')}
        </section>`; }).join('')}
      <div class="note">주소는 모두 배포본 <code>${esc(SITE.home)}</code>의 회차 플레이어로 바로 연결됩니다(<code>#/lecture/&lt;회차ID&gt;</code>). 복사해 둔 주소는 시험 전에 폰 브라우저에서 그대로 열립니다.</div>
    </main>${footer()}`;
  }

  function dataView() {
    const V = VERIFY || {};
    const sessStats = { ok: 0, part: 0, none: 0 };
    ALL_LEC.forEach(l => { const s = lecStatus(l); sessStats[s === 'ok' ? 'ok' : s === 'part' ? 'part' : 'none']++; });
    return `${chrome('#/data')}
    <main class="wrap">
      <section class="course-head"><span class="eyebrow">데이터 · 검증</span><h1 class="course-title">이 앱이 무엇으로 만들어졌는지</h1>
        <p class="lead muted" style="margin-top:8px">앱은 단일 HTML이고 외부 CDN·폰트를 쓰지 않습니다. 모든 수치는 앱 안의 데이터에서 계산됩니다.</p></section>
      <section class="sec" style="padding-top:16px">
        <div class="stat">
          <div><b>${ALL_LEC.length}</b><span>강의(전사본)</span></div>
          <div><b>${nf(ALL_LEC.reduce((n, l) => n + l.chars, 0))}</b><span>전사 원문 글자</span></div>
          <div><b>${sessStats.ok + sessStats.part}</b><span>원본 링크 연결</span></div>
          <div><b>${SAPPS.length}</b><span>내장 학습앱</span></div>
        </div>
        <div class="grid g-2" style="margin-top:16px">
          <div class="pl-card"><h4>원본 연동</h4><div class="focus-list">
            <div class="fi">퍼플렉시티·베이즈 모두 연결 <b>${sessStats.ok}</b>강의</div>
            <div class="fi">한쪽만 연결 <b>${sessStats.part}</b>강의</div>
            <div class="fi">세션 링크 미확보(원문만) <b>${sessStats.none}</b>강의</div>
            <div class="fi">링크는 구글 계정 로그인에서만 열립니다.</div>
          </div></div>
          <div class="pl-card"><h4>검증</h4><div class="focus-list">
            <div class="fi">콘솔 오류 <b>${V.consoleErrors != null ? V.consoleErrors : '측정 전'}</b></div>
            <div class="fi">390px 가로 넘침 <b>${V.overflow390 != null ? V.overflow390 : '측정 전'}</b></div>
            <div class="fi">1280px 가로 넘침 <b>${V.overflow1280 != null ? V.overflow1280 : '측정 전'}</b></div>
            <div class="fi">검증 시각 ${V.at ? esc(V.at) : '—'}</div>
          </div></div>
        </div>
        <div class="pl-card" style="margin-top:16px"><h4>v132 · 2026-12-08 (실제 교과서 전수 대조 — 출판사·단원·쪽수 정정)</h4><div class="focus-list"><div class="fi"><b>출판사·저자</b><span>앱이 「교과서 7개」 표에 적어 두었던 출판사가 실제 채택본과 달라 바로잡았습니다. <b>물리학</b> 비상교육 → <b>천재교과서(최혁준 외)</b>, <b>생명과학</b> 비상교육 → <b>미래엔(오현선 외)</b>, <b>미적분Ⅰ</b> 비상교육 → <b>미래엔(황선욱 외)</b>, <b>영어Ⅱ</b> 능률교육 → <b>NE능률(오선영 외)</b>, <b>독서와 작문</b> 천재교육 → <b>천재교과서(천경록 외)</b>.</span></div><div class="fi"><b>과목명</b><span>2022 개정 교과서명에 맞춰 표기를 <b>물리학·생명과학</b>으로 통일했습니다(기존 물리학Ⅰ·생명과학Ⅰ은 2015 개정 이름). 학교 시간표·공식 범위의 표기와 같아집니다.</span></div><div class="fi"><b>생명과학 쪽수</b><span>미래엔 실제 차례로 정정 — 병원체와 방어 작용 121~127 · 항원항체반응과 혈액형 128~131 · 백신 132~137 · 염색체, DNA, 유전자 149~153 · 생식세포 형성 154~161 · 진화 165~171 · 분류체계 172~177 · 식물 178~183 · 동물 184~190 · 대단원 마무리 196. 기존 136~150·151~164·173~180은 2015 개정(비상) 쪽수였습니다.</span></div><div class="fi"><b>미적분Ⅰ 쪽수·단원</b><span>미래엔 차례로 정정 — 증가·감소·극대·극소 87~93 · 함수의 그래프 94~98 · 방정식·부등식 99~101 · 속도와 가속도 102~104 · 부정적분 118~124 · 정적분 125~134 · 넓이 140~144 · 속도와 거리 145~149. 치트시트에 빠져 있던 「도함수의 활용」 절을 새로 넣었습니다.</span></div><div class="fi"><b>독서와 작문·물리학·영어Ⅱ</b><span>독서 「로봇, 마음 그리고 우리」를 4단원에서 <b>5단원</b>으로, 6-(1) 세 번째 지문 「우리는 기술에 희망을 걸 수 있다」를 보강. 물리학은 Ⅱ-1-3 축전기의 활용 ~ Ⅲ-2-3 시간 팽창·길이 수축(98~194쪽)으로 단원 번호를 교과서 표기(Ⅰ·Ⅱ·Ⅲ)에 맞췄고, 영어Ⅱ Lesson 3 표기를 <b>Life Is a Sum of Choices</b>로 바로잡았습니다.</span></div><div class="fi"><b>정치·법과사회</b><span>사진에 없는 두 과목은 출판사를 단정하지 않고 <b>학교 채택본 확인 필요</b>로 표시했습니다(기존 법과사회 비상교육 표기는 근거 없음). 정치 Ⅲ단원 94~129쪽만 보내 주신 교과서 사진으로 확인했습니다.</span></div></div></div>
        <div class="pl-card" style="margin-top:16px"><h4>v131 · 2026-12-07 (날짜 문구 자동화 · 오류 수정)</h4><div class="focus-list"><div class="fi"><b>D-1 실전 센터</b><span>'내일 09:10부터 3일간 6과목'처럼 날짜를 손으로 박아 두던 안내문을 시험 시간표에서 계산하도록 바꿨습니다. 시험 당일·지난 뒤에도 '내일'이 남지 않습니다.</span></div><div class="fi"><b>배지·손필기</b><span>홈 카드 배지('D-1 · 내일 09:10 첫 교시')와 손필기 머리말('2026-12-06 밤 · 내일 1·2교시')도 실제 다음 교시·날짜로 표시합니다.</span></div><div class="fi"><b>실전 모의고사</b><span>과목 카드 버튼에 과목명을 붙여(예: '물리학 기본 20문항 · 40분') 위치만으로 구분하던 혼동을 없앴습니다.</span></div><div class="fi"><b>캘린더·전사 데이터</b><span>캘린더 '오늘' 표시를 실제 오늘로 계산하고, 수업 전사 원문에 섞여 있던 깨진 문자 3곳을 정리했습니다.</span></div></div></div>
        <div class="pl-card" style="margin-top:16px"><h4>v130 · 2026-12-07 (6과목 검수 반영 — O/X 오채점 수정)</h4><div class="focus-list"><div class="fi"><b>O/X·스피드 퀴즈</b><span>‘함정’ 문장을 기계적으로 전부 X로 채점하던 오류 수정 — 보정 문장이 없는 항목은 문제에서 제외, AI 해설 함정 문장은 올바른 지적이면 O로 채점.</span></div><div class="fi"><b>정치</b><span>탄핵 소추 정족수에 대통령 예외(재적 과반 발의·2/3 찬성) 추가 · 재의결 101명 · 실질적 법치주의(인권주의) 서술 · 위헌법률심판 제청 주체(법원) · 교과서 탭을 2022 개정 「정치」로(NGO 삭제).</span></div><div class="fi"><b>생명과학</b><span>감염·면역(121~135쪽)·세포분열(159쪽)을 범위 안으로 — ‘범위 밖’ 표시 철회, 과목 카드 6줄·교과서 탭(분류 173~180쪽) 정정 · 트로코포라(절지 제외)·중추신경계·병원체 4종.</span></div><div class="fi"><b>독서와작문·물리학</b><span>독서 5번 발문 ‘만’ 삭제·전건 부정 · 물리 교과서 탭에서 광전효과(195~210)를 범위 밖으로 옮기고 특수 상대성 추가 · 작품명 「로봇, 마음 그리고 우리」·「안테나를 안으로도 향하게 하라」.</span></div><div class="fi"><b>미적분Ⅰ·영어Ⅱ</b><span>교과서 탭 단원 기호·쪽수(Ⅲ 적분, 87~159쪽)·부피·삼각함수 극한 삭제 · whichever 복합관계형용사 설명 · 재의결·STV 서술 정정.</span></div></div></div>
        <div class="pl-card" style="margin-top:16px"><h4>v129 · 2026-12-07 (신규 7회차 · 11/04 생명과학 보완 — 119회차 · 상단 겹침 수정)</h4><div class="focus-list">
          <div class="fi"><b>상단 겹침 수정</b> — 1280px 크롬 웹에서 메뉴 줄이 D-DAY 띠 위로 살짝 겹쳐 보이던 문제를 고쳤습니다. 메뉴가 둘째 줄로 내려가면 상단 바가 그만큼 늘어나 겹치지 않고, 폰에서는 상단을 한 줄로 유지합니다(폰용 보기·전체 메뉴는 하단 탭 「전체」가 대신합니다).</div>
          <div class="fi"><b>새 회차 7개</b> — 영어Ⅱ 2(백일해 백신·Despite/farther·further / 콜로케이션 urgent·run·launch) · 생명과학 2(물질대사·6대 영양소·ATP / 기관계 통합·흡수·배설) · 정치 2(학급·풀뿌리 민주주의 / 선거구제·사표·게리맨더링) · 물리학 1(핵심 12문장 심화 정리). 날짜를 특정할 수 없는 자료는 제목에 ‘날짜 미상’으로 표시했습니다.</div>
          <div class="fi"><b>11/04 2교시 생명과학 보완</b> — 기존 회차는 그대로 두고, 빠져 있던 보조 T·세포독성 T·형질세포·기억세포와 1·2차 면역 반응·히스타민 설명을 본문·AI 해설·인포그래픽에 병합했습니다.</div>
          <div class="fi"><b>세는 값</b> — 강의 <b>${ALL_LEC.length}</b>회차 · 표지 <b>${Object.keys(COVERS).length}</b>장 · 4/8단 <b>${nf(IF4_CARDS)}</b>/${nf(IF8_CARDS)}장 · 3D 그림 <b>${nf(IF8_CARDS * 2)}</b>장. 새 회차 그림 112장은 크롬 웹에서 불러옵니다.</div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>v98 · 2026-12-06 (글씨 크기 5단계 · 글씨체 15종)</h4><div class="focus-list">
          <div class="fi"><b>글씨 크기 5단계</b> — 오른쪽 위 <b>「가」 메뉴 → 글씨 크기</b>에서 <b>88 · 100(기본) · 110 · 120 · 132%</b> 중에 고릅니다. 본문·제목·카드·표·8단 인포그래픽·해설까지 앱 전체 글자가 함께 커지고 작아지며, 고른 값은 이 기기에 저장됩니다(<code>localStorage v6.fsize</code>).</div>
          <div class="fi"><b>글씨체 15종</b> — 기본 5종(둥근·고딕·바탕·명조·고정폭)에 <b>프리텐다드 · 도현 · 블랙한산스 · 주아 · 개구 · 나눔펜 · 나눔붓 · 송명 · 연성 · 해바라기</b> 10종을 더했습니다. 추가 10종은 <b>고를 때만</b> 그 글꼴만 내려받고(Google Fonts·프리텐다드 CDN), 메뉴를 열면 '가나다Aa' 조각으로 이름을 미리 보여 줍니다. 오프라인이면 둥근체로 떨어집니다.</div>
          <div class="fi"><b>함께 쓰기</b> — v97의 <b>배경 3모드</b>(다크 3D 오로라·입자 캔버스·끄기)와 나란히 있습니다. 320px 화면에서도 글자를 키운 상태로 가로 넘침 0px입니다.</div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>v104 · 2026-12-06 (미드나잇 슬레이트 리프레시 — 전체 비주얼)</h4><div class="focus-list">
          <div class="fi"><b>색을 바꿨습니다</b> — 기본 스킨의 '검정 + 보라'를 <b>미드나잇 슬레이트 · 딥 네이비</b>로 내리고, 포인트를 <b>시안 · 에메랄드 · 웜골드</b>로 옮겼습니다. 배경 3D 오로라와 홈 배너 10장도 같은 색으로 다시 칠했습니다.</div>
          <div class="fi"><b>판을 다시 잡았습니다</b> — 모서리를 크게(20px)·섹션 간격을 넓히고, 카드는 <b>선명한 헤어라인 글래스</b>(안쪽 1px 하이라이트 + 시안 호버)로. 상단 바·탭바는 블러 유리, 상단 경계에는 시안→골드 머리선을 넣었습니다.</div>
          <div class="fi"><b>그대로 둔 것</b> — 다른 테마 7종(에디토리얼·스튜디오·새벽·고대비·미드나잇·FOLIO 2종)의 색, 글씨체 15종, 글씨 크기 5단계, 100회차 데이터·8단 인포그래픽 800장·3사이트 그림 로드·<code>baze136</code> 링크·D-1 센터 10가지 기능입니다.</div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>v103 · 2026-12-06 (고화질 3D 다크 배경 · D-1 실전 센터 10가지)</h4><div class="focus-list">
          <div class="fi"><b>배경을 사진에서 실시간 렌더로</b> — 저화질 사진 120장(4.6MB)과 12초 영상을 걷어내고, 기기에서 직접 그리는 <b>고해상도 3D 다크 배경</b>으로 바꿨습니다. 딥 다크(<code>#07080d~#0c0f1a</code>) 위에 인디고·바이올렛·시안 오로라, 원근 그리드, 별밭이 스크롤에 따라 흐릅니다. DPR에 맞춰 픽셀을 잡으므로 확대·고밀도 화면에서도 흐려지지 않고, 배포 용량도 가벼워졌습니다.</div>
          <div class="fi"><b>D-1 실전 센터</b> — <a href="#/d1">#/d1</a>에 시험 하루 전용 기능 <b>10가지</b>를 넣었습니다. ① 내일 1·2교시 15분 압축팩 ② 실시간 카운트다운·우선순위 ③ 과목별 함정 ④ 암기 소거 토글 ⑤ 10·25분 스프린트·회독 ⑥ 30초 초고속 훑기 ⑦ 실수 방지 체크 ⑧ O/X 스피드 퀴즈 ⑨ 3일 시간표·준비물·컨디션 ⑩ 밤/아침 분배기.</div>
          <div class="fi"><b>그대로인 것</b> — 테마 8종·배경화면 10종 선택, 글씨 크기·글씨체, 8단 인포그래픽 800장, <code>baze136</code> 링크, 시험범위 회차 데이터는 손대지 않았습니다.</div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>v102 · 2026-12-06 (베이즈 136건 대조 — 11/18 미적분 1회차 추가 · 아카이브 링크)</h4><div class="focus-list">
          <div class="fi"><b>베이즈 136건 시험범위 대조</b> — baze136.deed.page 의 136통을 6과목 시험범위 기준으로 훑어 후보 21건을 골랐고, 6-gram 대조로 중복 5건(11/18 2교시 생명과학·11/23 1교시 물리 전사·11/20 5교시 국어 3건)을 뺐습니다.</div>
          <div class="fi"><b>새 회차 — 11/18 1교시 미적분Ⅰ</b> — 삼차함수 개형(증감표·극대 (−1,7)·극소 (2,−20)·실근 3개), 위치·속도·가속도(v(t)=3t²−8t, a(t)=6t−8), 정적분 2문항과 기함수 대칭 조건. 전사본 ${nf(RAW.transcripts.find(t => t.id === 'zb1118calc') ? RAW.transcripts.find(t => t.id === 'zb1118calc').chars : 0)}자 · AI 해설 · 선생님 코멘트 5건 · 4단 4장 · 8단 8장 · 내장 학습앱 1개.</div>
          <div class="fi"><b>11/23 물리학 보강</b> — 베이즈 DB 113·114의 시험 대비 요약(v=fλ·T×f=1·진폭 2A 함정·우주 소리 '매질'·18문항 축소)을 기존 회차 AI 해설에 넣었습니다.</div>
          <div class="fi"><b>아카이브 링크</b> — 이 화면 위 카드와 모든 화면 푸터에서 <a href="https://baze136.deed.page/" target="_blank" rel="noopener noreferrer">baze136.deed.page</a>를 바로 열 수 있습니다. 앱 용량은 늘지 않습니다.</div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>v101 · 2026-12-06 (10/13 4교시 생명과학 추가 — 106회차)</h4><div class="focus-list">
          <div class="fi"><b>새 회차 ${ALL_LEC.length === 106 ? '106번째' : ''} — 10/13 4교시 생명과학</b> — 자율신경계 복습(절전·절후 섬유 길이, 신경절 아세틸콜린, 말단 노르에피네프린·아세틸콜린, 길항작용, 연합뉴런 없음·간뇌), 항이뇨호르몬(ADH)의 삼투압·재흡수·오줌량, 뇌하수체 후엽의 옥시토신, 신경계와 호르몬 비교까지 한 회차로 정리했습니다. 전사본 ${nf(RAW.transcripts.find(t => t.id === 'h20261013p4bio') ? RAW.transcripts.find(t => t.id === 'h20261013p4bio').chars : 0)}자 · AI 해설 · 선생님 코멘트 10건 · 4단 카드 4장 · 8단 카드 8장.</div>
          <div class="fi"><b>세는 값이 바뀌었습니다</b> — 강의 <b>${ALL_LEC.length}</b>회차 · 내장 학습앱 <b>${SAPPS.length}</b>개 · AI 해설 <b>${ALL_LEC.filter(l => aiNote(l.id)).length}</b>개 · 표지 <b>${Object.keys(COVERS).length}</b>장 · 4/8단 인포그래픽 <b>${nf(IF4_CARDS)}</b>/${nf(IF8_CARDS)}장 · 3D 그림 <b>${nf(IF8_CARDS * 2)}</b>장.</div>
          <div class="fi"><b>3D 그림 로드</b> — 새 회차 그림 16장은 크롬 웹(<code>jarvis-field-notes/exam2/info8_img/</code>)에서 불러옵니다. 나머지 회차는 기존처럼 deed.page 그림 사이트 3곳에 나눠 담긴 주소를 씁니다.</div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>v100 · 2026-12-06 (전체 UX 다듬기 · 푸터·배지·토스트·접근성)</h4><div class="focus-list">
          <div class="fi"><b>푸터 원장형 카드</b> — 모든 화면 맨 아래에 <b>빠른 이동 6</b>(홈·시험범위·기능10·모의고사·인포8단·치트)과 <b>맨 위로 ↑</b>를 한 장의 원장형 카드로 두었습니다. 지금 화면의 칩은 윗선으로 표시되고, 이동할 때는 위로 부드럽게 올라갑니다.</div>
          <div class="fi"><b>플로팅 배지</b> — 오른쪽 아래 <code>깊이 %</code> 배지는 기본이 작은 원형이고, 누르면 스크롤 깊이 숫자와 <b>D-1</b> 바로가기가 펼쳐집니다. 푸터·탭바·버튼과 겹칠 자리에서는 스스로 비켜섭니다.</div>
          <div class="fi"><b>통일 토스트</b> — 테마·글씨 크기·글씨체·그라데이션·가림막·체크·복사·즐겨찾기를 바꾸면 화면 아래 같은 모양의 알림으로 확인해 줍니다(탭바 위 안전 위치).</div>
          <div class="fi"><b>빈 상태·ESC·포커스</b> — 오답·검색 결과가 없을 때 다음 행동 버튼을 붙이고, <kbd>Esc</kbd>로 열린 메뉴·모달을 닫으며, 키보드 포커스에는 2px 링을 보여 줍니다. 배너 「전체 10개」를 열면 스트립이 확실히 숨습니다(중복 20장 없음).</div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>v99 · 2026-12-06 (배너 10 · 신규 기능 10 · 그라데이션 · 터치 UX)</h4><div class="focus-list">
          <div class="fi"><b>홈 배너 10개</b> — 첫 화면에 ${v99Dday()} 기준 실데이터 배너 10장을 카루셀로 넣었습니다. 옆으로 넘기거나 화살표·인디케이터로 보고, <b>전체 10개</b>로 한눈에 펼칠 수 있습니다. 각 배너는 해당 화면(시험범위·치트시트·3일 플랜·모의고사·인포그래픽·코멘트·기능 허브·데이터)으로 바로 갑니다.</div>
          <div class="fi"><b>신규 기능 10종</b> — <a href="#/plus10">#/plus10</a> 허브에 ① 플래시카드 ② 5·10·25분 타이머 ③ 백색소음 믹서 ④ 가림막 블러 ⑤ 목표 점수·등급 계산기 ⑥ 준비물 체크 ⑦ 손글씨 스크래치패드 ⑧ 3일 타임라인 ⑨ 오답·별표 복습 큐 ⑩ 1페이지 인쇄를 넣었습니다. 값은 모두 <code>localStorage</code>에 저장되고 외부 음원·서버 없이 동작합니다.</div>
          <div class="fi"><b>그라데이션·터치</b> — 「가」 메뉴에서 <b>그라데이션 UI</b>(켜짐·은은·끔)와 <b>촉각 진동</b>, <b>암기 가림막</b>을 바꿉니다. 버튼·카드·배너에는 누를 때 0.965배 탄성과 리플 물결이 붙고, 배너는 가로 스크롤 스냅으로 넘립니다.</div>
          <div class="fi"><b>기존 기능 보존</b> — v97 배경 3모드(다크 3D 오로라·입자 캔버스·끄기), v96 둥근 글씨체, v95 시험범위 보드·표·그래프·스크롤 3D, v94 8단 3D 그림 1,792장은 그대로입니다.</div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>v97 · 2026-12-06 (스크롤 연동 배경 · v103에서 고해상도 3D 렌더로 교체)</h4><div class="focus-list">
          <div class="fi"><b>스크롤하면 빛이 흐릅니다</b> — 페이지를 내리는 만큼 오로라 덩어리·원근 그리드·별밭이 위로 흐릅니다(진행도 0~100%). 사진을 쓰지 않고 매 프레임 직접 그리므로 어떤 화면 배율에서도 뭉개지지 않습니다.</div>
          <div class="fi"><b>배경 3모드</b> — 오른쪽 위 <b>「가」 메뉴 → 배경</b>에서 <b>다크 3D 오로라(기본)</b> · <b>입자 캔버스</b> · <b>끄기</b>를 고를 수 있습니다(이 기기에 저장). 글읽기를 위해 빛은 낮은 알파로만 얹고 위에 얇은 베일·비네트를 덮었습니다.</div>
          <div class="fi"><b>깊이 배지</b> — 화면 오른쪽 아래 <code>00%</code>로 지금 스크롤 깊이를 보여 주고, 옆의 <b>D-1</b> 버튼으로 실전 센터를 바로 엽니다.</div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>v94 · 2026-12-06 (8단 인포그래픽 3D 그림 1,680장)</h4><div class="focus-list">
          <div class="fi"><b>카드마다 3D 그림 2장</b> — ${nf(IF8_CARDS)}장 카드 전부에 480×360 3D 구체화 그림을 2장씩, 모두 <b>${nf(IF8_CARDS * 2)}장</b>. 그림 바로 아래에 그림을 읽는 한국어 설명 한 줄(35~70자)을 붙였습니다.</div>
          <div class="fi"><b>SVG 도식 → 3D 그림</b> — v90의 선 도식 ${nf(IF8_CARDS)}개를 걷어내고 같은 자리에 그림을 놓았습니다. 8단 데이터는 3.3MB에서 0.9MB로 가벼워지고, 그림은 정적 파일(<code>info8_img/</code>)로 따로 내려받습니다.</div>
          <div class="fi"><b>보는 곳</b> — 회차 플레이어의 <b>인포 8단</b> 탭이나 인덱스 <a href="#/info8">#/info8</a>. 크롬 웹·deed.page는 그림을 상대경로로, 단일 HTML·미니앱은 호스팅 주소(<code>INFO8_IMG_BASE</code>)로 불러옵니다.</div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>v90 · 2026-12-06 (8단 인포그래픽 840장 + SVG 840개)</h4><div class="focus-list">
          <div class="fi"><b>8단 인포그래픽 ${nf(IF8_CARDS)}장</b> — 105회차마다 ① 개념·심볼 ② 3단 메커니즘 ③ 출제 4분면 ④ 함정에 ⑤ 비교·대비 ⑥ 키워드 네트워크 ⑦ 1분 풀이 순서도 ⑧ 30초 자가점검을 더했습니다. 1~4장은 기존 4단 카드 문구를 그대로 두고, 5~8장은 그 회차 전사본·AI 해설·선생님 코멘트에서 뽑은 문장으로 새로 썼습니다.</div>
          <div class="fi"><b>카드마다 다른 SVG 도식</b> — 개념 방사형, 3단 화살표, 2×2 매트릭스, 오답↔정답 대비, A/B 비교표, 키워드 노드망, 판단 순서도, 점검 게이지까지 8종. 회차·카드마다 배치와 라벨이 달라 <b>${nf(IF8_CARDS)}개</b> 모두 다릅니다.</div>
          <div class="fi"><b>들어가는 길</b> — 플레이어 <b>인포 8단 (${nf(IF8_CARDS)}장)</b> 탭, 인덱스 <a href="#/info8">#/info8</a>(기존 <a href="#/info4">#/info4</a> 주소도 같은 화면), 학습앱 화면의 <b>8단 인포그래픽</b> 도크에서 앱을 보면서 카드를 펼쳐 넘길 수 있습니다.</div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>v89 · 2026-12-05 (배경화면 10종 · PR #96 심화 카드 · PR #66 접근성)</h4><div class="focus-list">
          <div class="fi"><b>배경화면 10종</b> — 테마 8종은 그대로 두고 배경만 바꿉니다. 캔버스 3종(다면체·웨이브·스타필드)은 기기에서 직접 그리고, 선택은 <code>localStorage</code>에 저장됩니다.</div>
          <div class="fi"><b>생명과학 파이널 심화 카드 52장</b> — PR #96(manus-q)의 13개 앱 카드 4장씩을 해당 회차 <a href="#/info4">4단 인포그래픽</a> 아래에 덧붙였습니다(기존 420장 유지).</div>
          <div class="fi"><b>실전 OMR 접근성</b> — PR #66의 키보드 포커스 복구·44×44px·<code>aria-pressed</code>·<code>aria-current</code>·라이브 공지를 반영했습니다.</div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>화면 · 배경화면 10종</h4><div class="focus-list">
          <div class="fi">테마 8종과 별도로 배경만 바꿉니다 — 옵시디언 3D 다면체 · 미드나잇 인디고 메시 · 딥 오션 웨이브 · 에디토리얼 스타필드 · 웜 차콜 텍스처 · 시안 모노 그리드 · 포레스트 앰비언트 · 더스트 로즈 글로우 · 도트 매트릭스 노이즈 · 앰버 호라이즌.</div>
          <div class="fi">지금 상태: <b>${document.documentElement.hasAttribute('data-wp') ? esc(document.documentElement.getAttribute('data-wp')) : '없음'}</b> · 선택은 이 기기에 저장됩니다.</div>
          <div class="row" style="margin-top:8px"><button class="btn btn-sm" data-act="wp">${ic('wall')}배경화면 10종 고르기</button></div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>세션별 단일 HTML · 웹 링크</h4><div class="focus-list">
          <div class="fi">회차 하나 = 웹 주소 하나 <b>${ALL_LEC.length}개</b> — <code>${esc(SITE.home)}#/lecture/&lt;회차ID&gt;</code>.</div>
          <div class="fi">주소를 누르면 경고·광고 화면 없이 해당 회차 플레이어가 바로 열립니다. 기본은 <b>AI 해설</b> 탭(해설이 없으면 핵심 요약)입니다.</div>
          <div class="fi"><a href="#/links">세션 링크</a>에서 ${ALL_LEC.length}개 주소를 한 번에 복사할 수 있습니다.</div>
          <div class="fi">같은 내용을 회차별 HTML로도 남겨 두었습니다(<code>artifacts/exam2-sessions/</code>, 피클 앱의 ‘세션 76회차’ 미니앱).</div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>AI 선생님 해설</h4><div class="focus-list">
          <div class="fi">${ALL_LEC.length}개 회차 전부에 개념 풀이 · 출제 포인트 · 함정 · 암기 팁을 넣었습니다(합계 <b>${nf(ALL_LEC.filter(l => aiNote(l.id)).length)}</b>개 회차).</div>
          <div class="fi">플레이어의 <b>AI 해설</b> 탭과 세션 HTML의 02번 섹션에 같은 내용이 들어갑니다.</div>
          <div class="fi">원문이 짧은 요약 회차도 시험 범위·단원 맥락에 맞춰 보강했습니다.</div>
        </div></div>

        <div class="pl-card" style="margin-top:16px"><h4>v77 · 2026-12-05 (PR #89 · 4단 인포그래픽 420장)</h4><div class="focus-list">
          <div class="fi"><b>4단 인포그래픽 ${nf(IF4_CARDS)}장</b> — 105회차마다 개념 정의·핵심 심볼, 3단계 인과 메커니즘, 시험 출제 4분면 매트릭스, 함정 체크리스트 4장을 새로 썼습니다. 플레이어의 <a href="#/info4">4단 인포그래픽</a> 탭과 <a href="#/apps">학습앱</a> 화면에서 회차별로 열립니다.</div>
          <div class="fi"><b>모바일 하단바 복구</b> — 캘린더·아카이브·학습앱·치트·과제·링크가 폰 하단바에 다시 나오고, 좌우로 밀어 나머지 탭도 열립니다.</div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>v76 · 2026-12-05 (응시 6과목 + 참고 1과목 표기 복구)</h4><div class="focus-list">
          <div class="fi"><b>응시 구분 복구</b> — 응시 <b>6과목</b>(독서와 작문·물리학·정치·영어Ⅱ·생명과학·미적분Ⅰ) + 참고 <b>1과목</b>(법과 사회) 표기로 되돌렸습니다. <a href="#/scope">공식 시험범위</a> 과목 카드의 배지도 응시 6 · 미응시 2(지구과학·법과 사회)로 맞췄습니다.</div>
          <div class="fi"><b>법과사회 자료는 그대로</b> — 전사 5회차 · 모의고사 40문항 · 치트시트 항목을 참고 과목으로 유지합니다(총 모의고사 160문항·치트시트 7과목).</div>
          <div class="fi"><b>시간표 단서 유지</b> — 인쇄된 2-2 시간표의 12/08 2교시 칸이 ‘법과 사회’로 적혀 있어, 당일 감독 선생님께 한 번 확인한다는 문구를 그대로 두었습니다.</div>
          <div class="fi"><b>불변</b> — 전사 105회차 · 내장 학습앱 105개 · AI 해설 105 · 코멘트 200건 · 테마 7종(기본 힉스필드).</div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>v75 · 2026-12-05 (PR #86 · 날짜·교시별 공식 시험범위)</h4><div class="focus-list">
          <div class="fi"><b>공식 시험범위 화면</b> — 12/07~12/09 3일·6슬롯의 학교 공식 시험범위(8과목)를 날짜·교시 카드로 정리하고 홈·캘린더·D-3 화면에서 <a href="#/scope">#/scope</a>로 연결했습니다. 공식 공지·PDF·시간표 원문 링크를 함께 두었습니다.</div>
          <div class="fi"><b>응시 구분</b> — 2026-12-01 확정대로 응시 ${EXAM_SUBJECTS.length}과목(독서와 작문·물리학·정치·영어Ⅱ·생명과학·미적분Ⅰ)에 ‘응시’ 표시를 달았습니다. 지구과학·법과 사회는 ‘미응시’로 표시하고, 시간표 원문 표기(‘물리학/지구과학’·‘정치/법과사회’)는 그대로 보존했습니다.</div>
          <div class="fi"><b>시간 정정</b> — 영어Ⅱ 3교시를 공식 시간표대로 <b>11:50–12:40</b>으로 고정했습니다(초안 11:30 표기 오류).</div>
          <div class="fi"><b>불변</b> — 전사·코멘트·모의고사·치트시트·스킨 7종·D-2 카운터는 그대로입니다.</div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>v75 · 2026-12-05 (PR #86 통합 · UI 보완)</h4><div class="focus-list">
          <div class="fi"><b>날짜·교시별 공식 시험범위</b> — 학교 공지 PDF·시간표 원문을 <a href="#/scope">공식 시험범위</a> 화면으로 넣었습니다. 3일 · 6슬롯 · 과목별 범위, 홈·캘린더·D-Day 바에서 바로 열립니다.</div>
          <div class="fi"><b>과제 기록 카드</b> — <a href="#/tasks">수행·과제</a> 카드가 8줄에서 잘리던 제한을 없애고 전체 펼치기/접기를 넣었습니다. 영문 키(why·traps)는 <b>출제 이유·함정 포인트</b> 같은 한국어 라벨로 바꿨습니다.</div>
          <div class="fi"><b>미니앱 대응</b> — WebView에서 무반응이던 <code>window.confirm()</code>을 앱 안 확인 창(되돌아가 실행)으로 바꾸고, 클립보드 복사가 막히면 자동 복사 → 복사 상자 순서로 넘어가게 했습니다.</div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>v74 · 2026-12-05 (PR #84·#85·#87 통합)</h4><div class="focus-list">
          <div class="fi"><b>테마 7종 정체성 고정</b> — 첫 진입 기본 테마는 <b>힉스필드</b>(딥 옵시디언 글래스). 스튜디오·새벽·고대비·미드나잇·FOLIO 오닉스·FOLIO 아이보리는 각자의 색·재질을 그대로 유지합니다.</div>
          <div class="fi"><b>퍼플렉시티 10/19~12/05 전수 재조사</b> — 11/17 4교시 영어Ⅱ 회차(<code>h20261117p4eng</code>)를 새로 세워 <b>105회차·105개 학습앱</b>이 됐고, 앱에 없던 질문·AI 답변 5세션은 <a href="#/pplx">질문</a> 탭에 전문을 실었습니다.</div>
          <div class="fi"><b>jellykit 6묶음</b> — <b>⌘K 통합 검색</b>(강의·앱·도구·용어), 이어보기+핀, 도구함 인덱스 번호, 전사본 읽기 시간(분당 500자), 데이터 관리, 서술형 Diff·공학용 계산기·단위 변환기.</div>
          <div class="fi"><b>데이터 검증</b> — 코멘트 200건 · 모의고사 160문항(7과목) · 치트시트 7과목 유지, 「카메라와 워커」는 시험범위·문항에서 제외.</div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>v70 · 2026-12-05 (FOLIO 2026 스킨 추가)</h4><div class="focus-list">
          <div class="fi"><b>스킨 선택에 FOLIO 2026 두 가지 추가</b> — <code>FOLIO 2026 · 다크 오닉스</code>와 <code>FOLIO 2026 · 라이트 아이보리</code>. 상단 테마 선택에서 고르면 같은 데이터·기능 그대로 에디토리얼 레이아웃(세리프 제목·모노 라벨·1px 헤어라인)으로 바뀝니다.</div>
          <div class="fi"><b>기본 화면</b> — 이 버전에서는 딥 차콜 다크(#0D0F12 + #3B82F6)였고, v71(PR #87)에서 기본을 <b>힉스필드</b>(딥 옵시디언 글래스)로 복구했습니다. FOLIO는 선택 옵션이며 기본값을 덮지 않습니다.</div>
          <div class="fi"><b>데이터·기능 불변</b> — 회차 수·AI 해설·모의고사·코멘트 수는 그대로이고, 읽음·형광펜·회독 설정도 스킨과 무관하게 유지됩니다.</div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>v66 · 2026-12-05 (딥 차콜 디자인 · 클릭 버그 수정)</h4><div class="focus-list">
          <div class="fi"><b>클릭 버그 수정</b> — 문서 루트의 data-read 속성이 모든 클릭을 ‘읽음’ 토글로 가로채던 문제를 고쳤습니다. 읽기 설정 속성은 <code>data-read-pref</code>로 분리하고, 읽음 버튼(<code>button[data-read]</code>)만 반응합니다.</div>
          <div class="fi"><b>딥 차콜 · 잉크 블루</b> — 배경 #0D0F12 · 카드 #14171C · 본문 #EAECEF · 강조 #3B82F6 하나. 퍼플·시안 그라데이션과 네온 글로우, 과한 블러를 걷어냈습니다.</div>
          <div class="fi"><b>첫 화면</b> — 큰 히어로를 줄이고 맨 위에 D-2 시험 시간표 스트립과 7과목 회독 진도를 두었습니다.</div>
          <div class="fi"><b>타이포·아이콘</b> — Pretendard · JetBrains Mono, 12/15/20/28px · 400/600. 장식 기호는 1.5px 선 SVG로 통일했습니다.</div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>v65 · 2026-12-05 (D-2 전환 · 데이터 정정)</h4><div class="focus-list">
          <div class="fi"><b>${esc(examInfo().label)} 자동 계산</b> — 하드코딩된 D-3을 없애고 12/07 첫 시험 기준으로 오늘 날짜에 따라 <b>D-2 / D-1 / D-DAY</b>와 토·일 플랜이 바뀝니다(오늘은 ${esc(examInfo().label)}).</div>
          <div class="fi"><b>주말 플랜</b> — 토요일은 1일차 과목(독서·물리), 일요일은 2·3일차 과목(정치·영어·생명·미적분)으로 묶었습니다. 3일 플랜을 2일×주말 기준으로 다시 계산합니다.</div>
          <div class="fi"><b>시험 시간표 정정</b> — 법과사회는 응시 과목이 아니어서 12/08 2교시를 정치만 남기고, 법과사회·지구과학은 옆반 참고 자료로 표시했습니다.</div>
          <div class="fi"><b>데이터 정정</b> — 전사 없는 유령 세션 키 2개 제거, 물리로 잘못 묶인 환경 독서 기록을 독서와작문으로 정정, 과잉 마스킹(지명·드브로이) 복원.</div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>v60 · 2026-12-04 (D-3 전면 업데이트)</h4><div class="focus-list">
          <div class="fi"><b>D-3 집중 모드</b> — 2026-12-04에 넣은 3일 플랜·상단 D-3 바·시험 시간표·당일 규정 리마인더. v65부터는 오늘 날짜에 맞춰 D-2·D-1로 자동 표시됩니다.</div>
          <div class="fi"><b>기능 30가지</b> — 회독 카운터·형광펜·읽기 설정·OX·서술형 키워드 체크·출제 유추 랭킹·시험 직전 체크리스트·D-3 플랜·왼쪽 OMR 응답표·문항 시각 힌트를 새로 넣었습니다. <a href="#/hub">기능 허브</a>에서 한눈에 보입니다.</div>
          <div class="fi"><b>기본 UI</b> — v60에서는 힉스필드(퍼플·시안 글로우)였고, v66에서 딥 차콜·잉크 블루 단일 팔레트로 교체했습니다. 테마는 상단 테마 선택에서 그대로 씁니다(v70부터 7종).</div>
          <div class="fi"><b>실전</b> — 과목별 기본 20문항·40분 / 심화 20문항·30분(순서 섞기), 왼쪽 OMR에 응답·현재·표시·채점 상태.</div>
          <div class="fi"><b>출처 발췌</b> — 대화 원문 발췌·출처 아카이브를 저장소 <code>artifacts/manus-q-conversation-study-sources-2026-12-04/</code>에 보존했습니다(대화 보고값은 확정 자료로 쓰지 않음).</div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>v28에 새로 들어온 자료 (2026-12-02)</h4><div class="focus-list">
          <div class="fi"><b>퍼플렉시티 데이터 내보내기</b> — 10/19~12/02 대화 241건 중 6과목 수업 전사 8건을 반영(전문 교체 6 · 신규 2). 전사본 ${ALL_LEC.length}회차 · ${nf(ALL_LEC.reduce((n, l) => n + l.chars, 0))}자.</div>
          <div class="fi"><b>통합 아카이브(21:25 메일)</b> — 카드 206건 검토 후 공개 자료 기반 <b>개념 가이드 ${typeof CONCEPTS !== 'undefined' ? Object.values(CONCEPTS.subjects || {}).reduce((n, g) => n + g.concepts.length, 0) : 0}개념</b>을 과목 화면에 추가.</div>
          <div class="fi">지구과학·인간과심리·보건은 넣지 않았습니다(응시 ${EXAM_SUBJECTS.length}과목). 공식 시험범위 8과목과 날짜별 시간표는 별도 ‘공식 시험범위’ 화면에서 확인할 수 있습니다.</div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>원칙</h4><div class="focus-list">
          <div class="fi">응시 ${EXAM_SUBJECTS.length}과목 — 지구과학은 비응시(옆반 기록은 지우지 않고 제외). 법과사회는 2026-12-04 사용자 지시로 학습 자료에 추가(응시는 아님).</div>
          <div class="fi">학교 공식 2차고사 범위·시간표 원문(12/07~12/09): <a href="#/scope">날짜별 시험범위</a>.</div>
          <div class="fi">전사 원문 무손실. 급우 이름·연락처는 AGENTS.md 3조에 따라 ○○ 마스킹.</div>
          <div class="fi">데이터 스키마: raw.json(transcripts·apps) / courses(단원&gt;강의) / sessions(원본 링크) — 한별 피클 회차 추가 호환.</div>
        </div></div>
      </section>
    </main>${footer()}`;
  }

  /* ---------------------------------- sheet control ---------------------------------- */
  // 내장 학습앱: 폼 submit·상위 프레임 이동으로 앱이 처음 화면으로 되돌아가는 것을 막고,
  // 앱 안의 `#앵커` 클릭이 상위 해시 라우터를 건드리지 않게 앱 안에서만 스크롤시킨다(한별 요청 1).
  // 내장 학습앱의 window.confirm() — 미니앱(WebView)에서는 대화상자가 뜨지 않아 버튼이 무반응이 된다(v75).
  // 앱 안에 확인 UI를 직접 띄우고, '확인'을 누르면 방금 누른 버튼을 한 번 더 눌러 원래 동작을 이어 간다.
  const APP_CONFIRM = '<script>(function(){try{'
    + 'var lastT=null,bypass=false;'
    + 'document.addEventListener("click",function(e){var t=e.target;lastT=(t&&t.closest)?(t.closest("button,a,input,[role=button]")||t):t;},true);'
    + 'function ui(msg,cb){'
    + 'var old=document.getElementById("__cfWrap");if(old&&old.parentNode)old.parentNode.removeChild(old);'
    + 'var d=document.createElement("div");d.id="__cfWrap";d.setAttribute("role","dialog");d.setAttribute("aria-modal","true");'
    + 'd.style.cssText="position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:rgba(6,8,12,.62);padding:18px;font-family:system-ui,-apple-system,sans-serif";'
    + 'var c=document.createElement("div");c.style.cssText="max-width:320px;width:100%;background:#14171c;color:#eaecef;border:1px solid #2a2f38;border-radius:14px;padding:16px 16px 14px;box-shadow:0 18px 48px rgba(0,0,0,.55)";'
    + 'var p=document.createElement("div");p.textContent=String(msg||"계속할까요?");p.style.cssText="white-space:pre-wrap;font-size:13.5px;line-height:1.6";'
    + 'var r=document.createElement("div");r.style.cssText="display:flex;gap:8px;margin-top:14px";'
    + 'var no=document.createElement("button");no.type="button";no.textContent="취소";no.style.cssText="flex:1;padding:10px;border-radius:9px;border:1px solid #2a2f38;background:#1b1f26;color:#c9ced6;font:inherit;font-weight:600";'
    + 'var ok=document.createElement("button");ok.type="button";ok.textContent="확인";ok.style.cssText="flex:1;padding:10px;border-radius:9px;border:1px solid #b4232a;background:#b4232a;color:#fff;font:inherit;font-weight:700";'
    + 'function close(){if(d.parentNode)d.parentNode.removeChild(d);document.removeEventListener("keydown",key,true);}'
    + 'function key(e){if(e.key==="Escape"){e.preventDefault();close();cb(false);}}'
    + 'no.onclick=function(){close();cb(false);};'
    + 'ok.onclick=function(){close();cb(true);};'
    + 'document.addEventListener("keydown",key,true);'
    + 'r.appendChild(no);r.appendChild(ok);c.appendChild(p);c.appendChild(r);d.appendChild(c);document.body.appendChild(d);'
    + 'setTimeout(function(){try{ok.focus();}catch(err){}},20);'
    + '}'
    + 'window.confirm=function(msg){'
    + 'if(bypass){bypass=false;return true;}'
    + 'var t=lastT;'
    + 'ui(msg,function(yes){if(!yes)return;if(!t||!t.click)return;bypass=true;try{t.click();}catch(err){}bypass=false;});'
    + 'return false;};'
    + '}catch(err){}})();<\/script>';
  const APP_GUARD = '<script>(function(){try{'
    + 'document.addEventListener("submit",function(e){if(e.cancelable!==false){e.preventDefault();}},true);'
    + 'document.addEventListener("click",function(e){'
    + 'var a=e.target&&e.target.closest?e.target.closest("a[href^=\'#\']"):null;if(!a)return;'
    + 'e.preventDefault();e.stopPropagation();'
    + 'var id=(a.getAttribute("href")||"").slice(1);if(!id)return;'
    + 'var el=document.getElementById(id)||document.getElementsByName(id)[0];'
    + 'if(el&&el.scrollIntoView)el.scrollIntoView({behavior:"smooth",block:"start"});'
    + '},true);'
    + '}catch(err){}})();<\/script>';
  function appFrame(html, title) {
    let h = String(html || '');
    if (/<head[^>]*>/i.test(h)) h = h.replace(/<head[^>]*>/i, m => m + APP_CONFIRM + APP_GUARD);
    else h = APP_CONFIRM + APP_GUARD + h;
    return `<iframe title="${esc(title || '학습앱')}" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals" srcdoc="${esc(h)}"></iframe>`;
  }
  // 학습앱 전체 화면(한별 요청 3) — iframe만 화면에 채운다. 브라우저 전체화면이 막히면 CSS로 대체한다.
  function appFullscreen() {
    const host = $('#appHost');
    const f = host && host.querySelector('iframe');
    if (!host || !f) return;
    if (document.fullscreenElement) { document.exitFullscreen(); return; }
    const fallback = () => { host.classList.toggle('app-fx'); document.body.classList.toggle('lock', host.classList.contains('app-fx') || !!state.sheet); };
    try {
      const p = f.requestFullscreen ? f.requestFullscreen() : null;
      if (p && p.catch) p.catch(fallback); else if (!p) fallback();
    } catch (e) { fallback(); }
  }
  document.addEventListener('fullscreenchange', () => {
    const host = $('#appHost'); if (!host) return;
    host.classList.toggle('app-fx', !!document.fullscreenElement);
  });
  function openSheet(html) {
    closeSheet();
    const host = document.createElement('div');
    host.innerHTML = html;
    const node = host.firstElementChild;
    document.body.appendChild(node);
    document.body.classList.add('lock');
    state.sheet = node;
    try { v67AfterSheet(); } catch (e) { }
    { const fb = node.querySelector('[data-close]'); if (fb && fb.focus) { try { fb.focus({ preventScroll: true }); } catch (e) { } } }
    timerPaint();
  }
  function closeSheet() {
    if (state.sheet) { state.sheet.remove(); state.sheet = null; }
    const extra = $$('.sheet'); extra.forEach(n => n.remove());
    document.body.classList.remove('lock');
    if (timer.on) { clearInterval(timer.id); timer.on = false; }
  }

  /* ==================== v7 · 실전 모의고사 OMR & 10분 치트시트 ==================== */
  const V7MOCK = (typeof V7 !== 'undefined' && V7.mock) || { subjects: [], items: {}, prep: {} };
  const V7CHEAT = (typeof V7 !== 'undefined' && V7.cheat) || { subjects: [], items: {} };
  const MOCK_BY = {};
  (V7MOCK.subjects || []).forEach(s => { MOCK_BY[s.subj] = (V7MOCK.items || {})[s.subj] || []; });
  const MOCK_READY = (V7MOCK.subjects || []).filter(s => s.ready);
  const MOCK_ALL = MOCK_READY.reduce((a, s) => a.concat(MOCK_BY[s.subj].map(q => Object.assign({ subj: s.subj }, q))), []);
  const MK = 'v7.mock.';
  const mock = { key: '', title: '', items: [], i: 0, answers: {}, endsAt: 0, timer: null, done: false, retry: false, mode: 'basic', flags: new Set() };
  const cheat = { subj: ORDER[0], timer: null, left: 600 };

  const mockSaved = (key) => { const v = store.get(MK + key, null); return v && typeof v === 'object' ? v : null; };
  function mockPersist() {
    if (!mock.key || mock.retry) return;
    store.set(MK + mock.key, { answers: mock.answers, done: mock.done, endsAt: mock.endsAt, flags: Array.from(mock.flags || []) });
  }
  const mockAnswered = () => Object.keys(mock.answers).length;
  const mockCorrect = (k) => { const q = mock.items[k]; return q && mock.answers[k] === q.a; };

  function mockCard(s) {
    const found = MOCK_BY[s.subj] || [];
    const saved = s.ready ? mockSaved(s.subj) : null;
    const doneN = saved && saved.done ? Object.keys(saved.answers).filter(k => found[Number(k)] && saved.answers[k] === found[Number(k)].a).length : null;
    return `<div class="mock-card ${s.ready ? '' : 'pending'}">
      <div class="mc-top"><span class="chip" style="background:${G[s.subj]};border-color:transparent;color:#fff">${esc(s.subj)}</span>
        <span class="small muted">${esc(s.exam)}</span></div>
      <b>${s.ready ? s.count + '문항 · 기본 40분' : '실전 20문항 준비 중'}</b>
      <span class="small muted">${esc(s.ready ? '5지선다 · 왼쪽 OMR · 자동 채점 · 문항별 해설' : (s.prep ? '예비 개념 확인 ' + s.prep + '문항으로 연습' : '합류 대기'))}</span>
      ${s.ready
        ? `<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-sm" data-mock-start="${esc(s.subj)}">${esc(s.subj)} ${saved && saved.done ? '결과 보기' : (saved && Object.keys(saved.answers).length ? '이어서 풀기' : '기본 ' + s.count + '문항 · 40분')}</button>
           <button class="btn btn-sm" data-mock-start="${esc(s.subj)}" data-mock-mode="hard">${esc(s.subj)} 심화 ${s.count}문항 · 30분</button></div>
           ${doneN !== null ? `<span class="small" style="color:var(--ok)">최근 ${doneN}/${s.count} 정답</span>` : ''}`
        : `<button class="btn btn-sm" data-mock-prep="${esc(s.subj)}">예비 개념 확인</button>`}
    </div>`;
  }

  function mockView() {
    const wrong = store.get('v7wrong', []);
    return `${chrome('#/mock')}
    <main class="wrap">
      <section class="course-head"><span class="eyebrow">v7 · 파이널 실전 · 기본 / 심화</span>
        <h1 class="course-title">실전 모의고사 <em>OMR</em> · ${MOCK_ALL.length}문항</h1>
        <p class="lead muted" style="margin-top:12px">실제 시험처럼 5지선다로 풀고 한 번에 채점합니다. 왼쪽 OMR에 전체 문항 번호와 응답·표시·채점 상태가 한눈에 보이고, 문항마다 <b>시각 힌트</b>(답을 글로 주지 않는 개념 구조 도식)와 <b>나중에 볼 표시</b>가 있습니다. 기본은 과목당 20문항·40분, 심화는 같은 문항을 30분으로 압축하고 순서를 섞습니다.</p>
        <div class="hero-cta" style="margin-top:16px">
          <button class="btn btn-pri" data-mock-start="ALL">전체 ${MOCK_ALL.length}문항 실전 (90분)</button>
          <a class="btn" href="#/cheat">10분 치트시트 →</a>
          <button class="btn" data-tool="checklist">시험 직전 체크</button>
        </div>
      </section>
      <section class="sec" style="padding-top:8px">
        <div class="sec-hd"><div><h2>과목별 실전</h2><p>${MOCK_READY.map(x => x.subj).join('·')}까지 ${MOCK_READY.reduce((n, x) => n + x.count, 0)}문항 완성(법과사회는 참고 40문항). 준비 중인 과목은 없습니다.</p></div></div>
        <div class="grid g-3 mock-cards">${(V7MOCK.subjects || []).map(mockCard).join('')}</div>
      </section>
      ${wrong.length ? `<section class="sec" style="padding-top:0">
        <div class="sec-hd"><div><h2>내 오답 노트</h2><p>모의고사에서 틀린 문항 ${wrong.length}개</p></div>
          <div style="display:flex;gap:8px"><button class="btn btn-sm" data-mock-retry-wrong>틀린 문항 다시 풀기</button><button class="btn btn-sm" data-mock-clear-wrong>비우기</button></div></div>
        <div class="grid g-2">${wrong.slice(0, 8).map(w => `<div class="qcard"><div class="qtag"><span class="chip">${esc(w.subj || '')}</span><span class="badge">${esc(w.unit || '')}</span></div>
          <div class="qq">${esc(w.q)}</div>
          <div class="small" style="margin-top:8px"><b>정답</b> ${esc((w.opts || [])[w.a] || '')}</div>
          <div class="why" style="margin-top:8px">${esc(w.why || '')}</div></div>`).join('')}</div>
      </section>` : ''}
      <div id="mockHost"></div>
    </main>${footer()}`;
  }

  function mockQHTML() {
    const q = mock.items[mock.i]; if (!q) return '';
    const pick = mock.answers[mock.i];
    const last = mock.items.length - 1;
    const flagged = mock.flags && mock.flags.has(mock.i);
    return `<div class="qcard mock-q">
      <div class="qtag"><span class="badge">${mock.i + 1}</span><span class="chip">${esc(q.subj || '')} · ${esc(q.unit || '')}</span>
        <span class="small muted">${mock.items.length}문항 중 ${mock.i + 1}번${mock.mode === 'hard' ? ' · 심화' : ''}</span></div>
      <div class="qq" id="mockQuestionText" role="heading" aria-level="2" tabindex="-1">${esc(q.q)}</div>
      <div class="hint-bar">
        <button class="btn btn-sm" data-mock-hint>${ic('target')}시각 힌트</button>
        <button class="btn btn-sm ${flagged ? 'hlbtn on' : ''}" data-mock-flag aria-pressed="${flagged ? 'true' : 'false'}">${ic('flag', flagged ? 'fill' : '')}${flagged ? '표시함' : '나중에 볼 문항'}</button>
      </div>
      <div class="opts" role="group" aria-label="답 선택지">${(q.opts || []).map((o, oi) => `<button class="opt ${pick === oi ? 'sel' : ''}" data-mock-opt="${oi}" aria-pressed="${pick === oi ? 'true' : 'false'}"><span class="oi">${oi + 1}</span><span>${esc(o)}</span></button>`).join('')}</div>
      <div class="mock-nav">
        <button class="btn btn-sm" data-mock-nav="prev" ${mock.i === 0 ? 'disabled' : ''}>${ic('arrowL')}이전</button>
        <span class="small muted">답을 고르면 자동 저장됩니다</span>
        <button class="btn btn-sm btn-pri" data-mock-nav="next" ${mock.i === last ? 'data-mock-last="1"' : ''}>${mock.i === last ? '마지막 문항 · 채점하기' : '다음' + ic('arrowR')}</button>
      </div></div>`;
  }

  function mockOMR() {
    return mock.items.map((q, i) => {
      const picked = mock.answers[i];
      const on = picked !== undefined;
      const current = i === mock.i;
      const flagged = mock.flags && mock.flags.has(i);
      const cls = ['omr-b'];
      if (mock.done) cls.push(picked === q.a ? 'ok' : 'no');
      else if (on) cls.push('on');
      if (flagged) cls.push('flag');
      if (current) cls.push('cur');
      // 스크린리더가 번호만 읽지 않도록 응답·표시·채점 상태를 버튼 이름에 담는다(PR #66).
      const states = [on ? `선택지 ${'①②③④⑤'[picked] || picked + 1}` : '미응답'];
      if (flagged) states.push('표시함');
      if (mock.done) states.push(on && picked === q.a ? '정답' : '오답');
      const label = `${i + 1}번, ${states.join(', ')}`;
      return `<button class="${cls.join(' ')}" data-mock-goto="${i}" ${current ? 'aria-current="step"' : ''} aria-label="${esc(label)}">${i + 1}</button>`;
    }).join('');
  }

  function mockClockText() {
    if (mock.done) return '채점 완료';
    const left = Math.max(0, Math.round((mock.endsAt - Date.now()) / 1000));
    return (left > 0 ? '⏱ ' : '⏱ 초과 ') + pad(Math.floor(left / 60)) + ':' + pad(left % 60);
  }

  function mockTick() {
    const el = $('#mockClock');
    if (el) el.textContent = mockClockText();
    if (mock.done || !mock.endsAt) return;
    if (Date.now() >= mock.endsAt) { mockSubmit(); }
  }

  function mockStart(key, mode) {
    let items, title, minutes;
    const m = mode === 'hard' ? 'hard' : 'basic';
    if (key === 'ALL') { items = MOCK_ALL.slice(); title = '전체 실전 모의고사 ' + MOCK_ALL.length + '문항'; minutes = 90; }
    else { const s = V7MOCK.subjects.find(x => x.subj === key); items = MOCK_BY[key].map(q => Object.assign({ subj: key }, q)); title = key + ' 실전 모의고사 ' + items.length + '문항'; minutes = (s && s.minutes) || 40; }
    if (!items.length) return;
    // 기본 = 20문항·40분(과목별), 심화 = 같은 문항을 30분으로 압축하고 순서를 섞는다.
    if (m === 'hard') { minutes = 30; items = items.slice().sort(() => Math.random() - .5); }
    else if (key !== 'ALL') { minutes = 40; }
    mock.mode = m;
    mock.key = key + (m === 'hard' ? ':hard' : '');
    mock.title = title + (m === 'hard' ? ' · 심화 30분' : '');
    mock.items = items; mock.i = 0; mock.retry = false;
    mock.flags = new Set();
    const saved = mockSaved(mock.key);
    mock.answers = (saved && saved.answers) || {};
    mock.done = !!(saved && saved.done);
    if (saved && saved.flags) mock.flags = new Set(saved.flags);
    mock.endsAt = (saved && !saved.done && saved.endsAt > Date.now()) ? saved.endsAt : Date.now() + minutes * 60000;
    if (mock.done) { mockResult(); return; }
    mockRender();
    if (mock.timer) clearInterval(mock.timer);
    mock.timer = setInterval(mockTick, 1000);
    mockTick();
    mockScrollTo($('#mockHost'));
  }

  function mockRender() {
    const host = $('#mockHost'); if (!host) return;
    host.innerHTML = `<div class="mock-shell">
      <div class="mock-top">
        <div class="mt-l"><b>${esc(mock.title)}</b> <span class="chip" id="mockProg">${mockAnswered()}/${mock.items.length}</span></div>
        <div class="mt-r"><span class="mock-clock" id="mockClock">${mockClockText()}</span>
          <button class="btn btn-sm" data-mock-exit>나가기</button>
          <button class="btn btn-sm btn-pri" data-mock-submit>채점하기</button></div>
      </div>
      <div class="omr-live" id="mockAnnounce" role="status" aria-live="polite" aria-atomic="true"></div>
      <div class="mock-body">
        <div id="mockSideWrap">${mockOMRSide()}</div>
        <div id="mockQHost">${mockQHTML()}</div>
      </div></div>`;
    mockAnnounceStatus('모의고사 시작');
  }

  function mockAnnounceStatus(prefix = '') {
    const live = $('#mockAnnounce'); if (!live) return;
    const total = mock.items.length;
    const answered = mockAnswered();
    const flags = mock.flags ? mock.flags.size : 0;
    const picked = mock.answers[mock.i];
    const current = picked === undefined ? '미응답' : `선택지 ${'①②③④⑤'[picked] || picked + 1} 선택`;
    live.textContent = `${prefix ? prefix + '. ' : ''}문항 ${mock.i + 1}번, ${current}. ${total}문항 중 ${answered}개 응답, ${Math.max(0, total - answered)}개 미응답, 표시 ${flags}개.`;
  }

  function mockPaintQuestion(focusTarget = '') {
    const qh = $('#mockQHost'); if (qh) qh.innerHTML = mockQHTML();
    const wrap = $('#mockSideWrap'); if (wrap) wrap.innerHTML = mockOMRSide();
    const pr = $('#mockProg'); if (pr) pr.textContent = mockAnswered() + '/' + mock.items.length;
    mockAnnounceStatus();
    // 다시 그리면 포커스가 사라진다 — 누른 자리를 이어받게 되돌린다(PR #66).
    if (focusTarget) requestAnimationFrame(() => {
      let target = null;
      if (focusTarget === 'choice') {
        const picked = mock.answers[mock.i];
        if (picked !== undefined) target = document.querySelector(`#mockQHost [data-mock-opt="${picked}"]`);
      } else if (focusTarget === 'flag') target = document.querySelector('#mockQHost [data-mock-flag]');
      else if (focusTarget === 'question') target = document.querySelector('#mockQuestionText');
      if (target && typeof target.focus === 'function') target.focus({ preventScroll: true });
    });
  }

  function mockSubmit() {
    if (mock.done) { mockResult(); return; }
    mock.done = true;
    if (mock.timer) { clearInterval(mock.timer); mock.timer = null; }
    mockPersist();
    const wrongNew = [];
    mock.items.forEach((q, i) => {
      if (mock.answers[i] !== q.a) {
        wrongNew.push({ id: 'v7-' + (q.subj || '') + '-' + (q.n || i), subj: q.subj || '', unit: q.unit || '', q: q.q, opts: q.opts, a: q.a, pick: mock.answers[i], why: q.why || '', trap: q.trap || '', at: new Date().toISOString().slice(0, 10) });
      }
    });
    if (wrongNew.length) {
      const arr = store.get('v7wrong', []);
      const ids = new Set(arr.map(w => w.id));
      const add = wrongNew.filter(w => !ids.has(w.id));
      store.set('v7wrong', add.concat(arr).slice(0, 80));
    }
    mock.retry = mock.key === 'retry';
    mockResult();
  }

  function mockResult() {
    const host = $('#mockHost'); if (!host) return;
    const total = mock.items.length;
    const right = mock.items.reduce((a, q, i) => a + (mock.answers[i] === q.a ? 1 : 0), 0);
    const pct = Math.round(right / total * 100);
    const units = {};
    mock.items.forEach((q, i) => { const u = q.subj + ' · ' + (q.unit || '기타'); const o = units[u] = units[u] || { r: 0, t: 0 }; o.t++; if (mock.answers[i] === q.a) o.r++; });
    const rows = mock.items.map((q, i) => {
      const ok = mock.answers[i] === q.a;
      const mine = mock.answers[i] === undefined ? '미응답' : ((q.opts || [])[mock.answers[i]] || '');
      return `<div class="mr-row ${ok ? 'ok' : 'no'}">
        <div class="mr-h"><span class="badge">${i + 1}</span><span class="chip">${esc(q.subj || '')} · ${esc(q.unit || '')}</span><b class="mk ${ok ? 'ok' : 'no'}">${ok ? ic('check') : ic('close')}</b></div>
        <div class="qq">${esc(q.q)}</div>
        ${ok ? '' : `<div class="small" style="margin-top:8px"><b>내 답</b> ${esc(mine)}</div>`}
        <div class="small" style="margin-top:4px"><b>정답</b> ${esc((q.opts || [])[q.a] || '')}</div>
        <div class="why" style="margin-top:8px">${esc(q.why || '')}${q.trap ? `<br><b>함정</b> ${esc(q.trap)}` : ''}</div></div>`;
    }).join('');
    host.innerHTML = `<div class="mock-shell">
      <div class="mock-result-head">
        <div class="mr-score"><b>${right}</b><span>/ ${total}</span><em>${pct}점</em></div>
        <div class="mr-meta"><b>${esc(mock.title)}</b><span class="small muted">틀린 ${total - right}문항 · ${new Date().toLocaleString('ko-KR')}</span></div>
        <div class="mr-actions">
          ${total - right ? `<button class="btn btn-sm btn-pri" data-mock-retry-wrong>틀린 ${total - right}문항 다시 풀기</button>` : ''}
          <button class="btn btn-sm" data-mock-start="${esc(mock.retry ? 'ALL' : mock.key)}">다시 응시</button>
          <button class="btn btn-sm" data-mock-exit>목록으로</button>
        </div>
      </div>
      <div class="mr-units">${Object.entries(units).map(([u, o]) => `<div class="mr-unit"><span>${esc(u)}</span><div class="meter"><i style="width:${Math.round(o.r / o.t * 100)}%"></i></div><b>${o.r}/${o.t}</b></div>`).join('')}</div>
      <h4 style="margin:16px 0 8px">문항별 결과와 해설</h4>
      ${rows}
    </div>`;
    requestAnimationFrame(() => requestAnimationFrame(() => mockScrollTo(host)));
  }

  function mockScrollTo(el) {
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - 78;
    window.scrollTo({ top: Math.max(0, y), left: 0, behavior: 'auto' });
  }

  function mockRetryWrong() {
    const arr = store.get('v7wrong', []);
    if (!arr.length) return;
    mock.key = 'retry'; mock.retry = true; mock.title = '오답 재시험 ' + arr.length + '문항';
    mock.items = arr.map((w, i) => ({ subj: w.subj, unit: w.unit, n: i + 1, q: w.q, opts: w.opts, a: w.a, why: w.why, trap: w.trap }));
    mock.answers = {}; mock.done = false; mock.i = 0;
    mock.endsAt = Date.now() + Math.max(5, Math.ceil(arr.length * 1.2)) * 60000;
    mockRender();
    if (mock.timer) clearInterval(mock.timer);
    mock.timer = setInterval(mockTick, 1000);
  }

  function mockPrepSheet(subj) {
    const list = (V7MOCK.prep || {})[subj] || [];
    const body = list.map((q, i) => {
      const opts = q.type === 'mcq' && q.opts && q.opts.length
        ? `<div class="opts">${q.opts.map((o, oi) => `<div class="opt ${oi === q.a ? 'right' : ''}"><span class="oi">${oi + 1}</span><span>${esc(o)}</span></div>`).join('')}</div>`
        : q.type === 'ox' ? `<div class="small" style="margin-top:8px"><b>정답</b> ${q.a ? 'O' : 'X'}</div>` : `<div class="small" style="margin-top:8px"><b>정답</b> ${esc(Array.isArray(q.a) ? q.a.join(' / ') : (q.a || ''))}</div>`;
      return `<div class="qcard"><div class="qtag"><span class="badge">${i + 1}</span><span class="chip">${esc(q.unit || '')}</span></div>
        <div class="qq">${esc(q.q)}</div>${opts}
        <div class="why" style="margin-top:12px">${esc(q.why || '')}${q.trap ? `<br><b>함정</b> ${esc(q.trap)}` : ''}</div></div>`;
    }).join('');
    openSheet(`<div class="sheet" data-sheet><div class="sheet-in" role="dialog" aria-modal="true">
      <div class="sheet-hd"><div class="grab"></div>
        <div class="sheet-title"><div class="kicker">v7 · 합류 대기</div><h2>${esc(subj)} 예비 개념 확인</h2>
        <div class="sub"><span class="chip">${list.length}문항</span><span class="muted">정답·해설이 함께 표시됩니다</span></div></div>
        <button class="icon-btn" data-close aria-label="닫기">${ic('close')}</button></div>
      <div class="sheet-bd">${body || '<div class="empty">예비 문항이 없습니다.</div>'}
        <div class="note">이 과목의 실전 60문항은 pickle-hanbyeol·manus-q가 합류하면 같은 OMR 화면으로 열립니다.</div></div>
    </div></div>`);
  }

  /* ---- 10분 치트시트 ---- */
  function cheatClockText() {
    const l = Math.max(0, cheat.left);
    return '⏱ ' + pad(Math.floor(l / 60)) + ':' + pad(l % 60);
  }
  function cheatTick() {
    const el = $('#cheatClock'); if (el) el.textContent = cheatClockText();
    if (cheat.left <= 0 && cheat.timer) { clearInterval(cheat.timer); cheat.timer = null; }
  }
  function cheatStart() {
    if (cheat.timer) { clearInterval(cheat.timer); cheat.timer = null; }
    cheat.left = 600; cheatTick();
    cheat.timer = setInterval(() => { cheat.left -= 1; cheatTick(); }, 1000);
  }
  function cheatView() {
    if (typeof v107CheatView === 'function') return v107CheatView();
    const items = V7CHEAT.items || {};
    const s = cheat.subj in items ? cheat.subj : (V7CHEAT.subjects || ORDER)[0];
    const c = items[s] || { secs: [], numbers: [], traps: [] };
    return `${chrome('#/cheat')}
    <main class="wrap">
      <section class="course-head"><span class="eyebrow">v7 · 시험 직전 10분</span>
        <h1 class="course-title">초압축 벼락치기 <em>치트시트</em></h1>
        <p class="lead muted" style="margin-top:12px">${ORDER.length}과목 핵심 공식·빈출 키워드·함정 포인트를 한 페이지로 압축했습니다. 타이머를 켜고 10분 동안 한 과목씩 훑은 뒤, 바로 모의고사로 확인하세요.</p>
        <div class="hero-cta" style="margin-top:16px">
          <span class="mock-clock" id="cheatClock">${cheatClockText()}</span>
          <button class="btn btn-pri btn-sm" data-cheat-timer="start">10분 시작</button>
          <button class="btn btn-sm" data-cheat-timer="stop">멈춤</button>
          <a class="btn btn-sm" href="#/mock">모의고사로 →</a>
        </div>
      </section>
      <div class="cheat-tabs">${(V7CHEAT.subjects || ORDER).map(x => `<button class="chip ${x === s ? 'on' : ''}" data-cheat-subj="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      <section class="sec" style="padding-top:8px">
        <div class="sec-hd"><div><h2>${esc(s)}</h2><p>${esc(c.scope || '')} · ${esc(c.exam || '')}</p></div></div>
        <div class="grid g-2">${(c.secs || []).map(sec => `<div class="pl-card"><h4>${esc(sec.t)}</h4>
          <table class="tbl">${sec.rows.map(r => `<tr><th style="width:104px">${esc(r[0])}</th><td>${esc(r[1])}</td></tr>`).join('')}</table></div>`).join('')}</div>
        <div class="grid g-2" style="margin-top:16px">
          ${(c.numbers || []).length ? `<div class="pl-card"><h4>숫자·공식 암기</h4><div class="focus-list">${c.numbers.map(x => `<div class="fi">${esc(x)}</div>`).join('')}</div></div>` : ''}
          ${(c.traps || []).length ? `<div class="pl-card trap"><h4>함정 포인트</h4><div class="focus-list">${c.traps.map(x => `<div class="fi">${esc(x)}</div>`).join('')}</div></div>` : ''}
        </div>
      </section>
    </main>${footer()}`;
  }

  /* ---------------------------------- render ---------------------------------- */
  function renderBase(h, keepY) {
    const app = $('#app');
    if (!h.startsWith('#/mock') && mock.timer) { clearInterval(mock.timer); mock.timer = null; }
    if (!h.startsWith('#/cheat') && cheat.timer) { clearInterval(cheat.timer); cheat.timer = null; }
    let m;
    if (h.startsWith('#/course/')) app.innerHTML = coursesView(decodeURIComponent(h.slice(9)));
    else if (h === '#/courses') app.innerHTML = coursesView(null);
    else if (h === '#/scope') app.innerHTML = scopeView();
    else if (h === '#/calendar') app.innerHTML = calendarView();
    else if (h === '#/archive') app.innerHTML = archiveView();
    else if ((m = h.match(/^#\/day\/(\d{4}-\d{2}-\d{2})$/))) app.innerHTML = dayView(m[1]);
    else if (h === '#/mock' || h === '#/practice') app.innerHTML = mockView();
    else if (h === '#/d1' || h.startsWith('#/d1#')) app.innerHTML = v103View();
    else if (h === '#/d3' || h.startsWith('#/d3#')) app.innerHTML = d3View();
    else if (h === '#/hub') app.innerHTML = hubView();
    else if (h === '#/cheat') app.innerHTML = cheatView();
    else if (h === '#/comments') { app.innerHTML = commentsView(); bindCm(); }
    else if (h === '#/tasks') app.innerHTML = tasksView();
    else if (h === '#/pplx') { app.innerHTML = pplxView(); bindPplx(); }
    else if (h === '#/apps') app.innerHTML = appsIndexView();
    else if (h === '#/info4' || h === '#/info8') { app.innerHTML = info8IndexView(); bindIf8(); }
    else if ((m = v110View(h))) app.innerHTML = m;   // v110 — 손필기 6장(#/handwrite)
    else if ((m = c20View(h))) app.innerHTML = m;   // v112 — 개념 손노트 20장(#/concept)
    else if (h === '#/links') app.innerHTML = linksView();
    else if (h === '#/tools') app.innerHTML = toolsView();
    else if (h === '#/data') app.innerHTML = dataView();
    else if ((m = v99View(h))) app.innerHTML = m;
    else if ((m = v67View(h))) app.innerHTML = m;
    else app.innerHTML = homeView();
    // v100 — 라우트 이동은 위로 부드럽게. 긴 페이지에서도 빠르도록 직접 감속 애니메이션(v100RouteScroll)을 쓴다.
    //   스크롤 복원·#rules 앵커·모션 최소화 환경은 위치가 흔들리지 않게 즉시 이동한다.
    if (!keepY) {
      if (!/#rules$/.test(h) && typeof v100RouteScroll === 'function') v100RouteScroll();
      else window.scrollTo({ top: 0, behavior: 'auto' });
    }
    try { v67After(h); } catch (e) { }
    try { editorialAfter(h); } catch (e) { }
    try { v95After(h); } catch (e) { }
    try { v97After(h); } catch (e) { }
    try { v106After(h); } catch (e) { }
    try { v108After(h); } catch (e) { }
    try { v110After(h); } catch (e) { }
    try { v113After(h); } catch (e) { }
    try { v99After(h); } catch (e) { }
    try { v103After(h); } catch (e) { }
  }

  function mobTabSync() {
    const bar = $('.tabbar'), on = bar && bar.querySelector('a.on');
    if (!bar || !on || bar.scrollWidth <= bar.clientWidth) return;
    const r = on.getBoundingClientRect(), b = bar.getBoundingClientRect();
    if (r.left < b.left + 10 || r.right > b.right - 10) {
      bar.scrollLeft += (r.left - b.left) - (b.width - r.width) / 2;
    }
  }

  function route() {
    const h = location.hash || '#/';
    const lm = h.match(/^#\/lecture\/([^\/?#]+)(?:\/([a-z0-9]+))?$/);   // info4 탭은 숫자를 포함한다
    if (lm) {
      // 강의 플레이어 해시 — 새로고침·뒤로·앞으로·딥링크에서도 홈으로 튕기지 않고 그 강의를 연다.
      // #/lecture/<id>/<탭>·?tab=<탭>을 지원하고, 탭이 없으면 AI 해설(해설이 없으면 핵심 요약)로 연다.
      const id = decodeURIComponent(lm[1]);
      const want = lm[2] || null;
      state.pushed = !!(history.state && history.state.lec);
      if (!state.base) state.base = '#/';
      renderBase(state.base, true);
      if (T[id]) { state.tab = tabFor(id, want); openSheet(playerSheet(id)); }
      mobTabSync();
      return;
    }
    closeSheet();
    state.base = h;
    const rs = state.restore && state.restore.hash === h ? state.restore : null;
    renderBase(h, !!rs);
    mobTabSync();
    // 스크롤 복원은 즉시(instant)로 — smooth 애니메이션이 다음 렌더의 맨 위 이동과 겹쳐 위치가 흔들리지 않게.
    const toY = (y) => window.scrollTo({ top: y, left: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    if (rs) { toY(rs.y || 0); window.setTimeout(() => toY(rs.y || 0), 60); }
    if (/#rules$/.test(h)) { const el = $('#rules'); if (el) el.scrollIntoView({ block: 'start' }); }
    state.restore = null;
  }

  // 강의 열기/닫기 — history에 한 칸을 쌓아 '뒤로'가 목록으로 돌아가고, 닫으면 원래 스크롤로 복귀한다.
  function openLecture(id, tab) {
    if (!T[id]) return;
    const h = location.hash || '';
    if (!h.startsWith('#/lecture/')) { state.base = h || '#/'; state.baseY = window.scrollY; }
    state.restore = { hash: state.base || '#/', y: state.baseY || 0 };
    state.tab = tab || 'sum';
    openSheet(playerSheet(id));
    try { history.pushState({ lec: id }, '', '#/lecture/' + id + (tab && tab !== 'sum' ? '/' + tab : '')); state.pushed = true; } catch (e) { }
    requestAnimationFrame(() => { const on = $('.tab.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center' }); });
  }

  function closeLecture() {
    if ((location.hash || '').startsWith('#/lecture/')) {
      state.restore = { hash: state.base || '#/', y: state.baseY || 0 };
      closeSheet();
      if (state.pushed) { try { history.back(); return; } catch (e) { } }
      try { history.replaceState(null, '', state.base || '#/'); } catch (e) { }
      route();
      return;
    }
    closeSheet();
  }

  /* ---------------------------------- events ---------------------------------- */
  document.addEventListener('click', (e) => {
    const t = e.target;
    const closest = (sel) => t.closest(sel);

    const skSum = closest('.skindd > summary');
    if (skSum) { e.preventDefault(); const d = skSum.parentElement; d.open = !d.open; return; }
    const sk = closest('[data-set-skin]');
    if (sk) {
      const k = sk.getAttribute('data-set-skin');
      if (SKINS[k]) {
        state.skin = k;
        store.set('skin4', k); store.set('skin3', k);
        // 테마별 기본 밝기로 맞춘다(힉스필드·미드나잇은 다크, 나머지는 라이트).
        state.theme = (SKINS[k] && SKINS[k].def) || 'light';
        store.set('theme', state.theme);
        document.documentElement.setAttribute('data-skin', k);
        document.documentElement.setAttribute('data-theme', state.theme);
        const d = sk.closest('details'); if (d) d.open = false;
        route();
      }
      return;
    }
    if (closest('[data-act="theme"]')) {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', state.theme);
  document.documentElement.setAttribute('data-skin', state.skin);
      store.set('theme', state.theme);
      route(); return;
    }
    if (closest('[data-close]')) { closeLecture(); return; }
    const mStart = closest('[data-mock-start]');
    if (mStart) { mockStart(mStart.getAttribute('data-mock-start'), mStart.getAttribute('data-mock-mode')); return; }
    if (closest('[data-mock-hint]')) { mockHintSheet(); return; }
    const mFlag = closest('[data-mock-flag]');
    if (mFlag && mock.items.length) {
      if (mock.flags.has(mock.i)) mock.flags.delete(mock.i); else mock.flags.add(mock.i);
      mockPersist(); mockPaintQuestion('flag'); return;
    }
    // v60 — 3일 플랜 체크
    const planBox = closest('input[data-plan]');
    if (planBox) {
      const k = planBox.getAttribute('data-plan');
      const all = store.get('d3plan', {});
      if (planBox.checked) all[k] = 1; else delete all[k];
      store.set('d3plan', all);
      const task = planBox.closest('.d3task'); if (task) task.classList.toggle('done', planBox.checked);
      const bar = $('.d3bar'); if (bar) bar.outerHTML = d3Bar();
      return;
    }
    const checkBox = closest('input[data-check]');
    if (checkBox) {
      const k = checkBox.getAttribute('data-check');
      const all = store.get('check', {});
      if (checkBox.checked) all[k] = 1; else delete all[k];
      store.set('check', all);
      return;
    }
    // 회독 카운터
    const rBtn = closest('[data-round]');
    if (rBtn) {
      roundAdd(rBtn.getAttribute('data-round'), Number(rBtn.getAttribute('data-d')) || 1);
      const body = $('#toolBody'); if (body) body.innerHTML = toolRounds(roundSubj);
      const bar = $('.d3bar'); if (bar) bar.outerHTML = d3Bar();
      return;
    }
    const rSub = closest('[data-rounds-subj]');
    if (rSub) { const body = $('#toolBody'); if (body) body.innerHTML = toolRounds(rSub.getAttribute('data-rounds-subj')); return; }
    // OX
    const oxPick = closest('[data-ox-pick]');
    if (oxPick) {
      const i = Number(oxPick.getAttribute('data-ox-pick'));
      oxState.picked[i] = oxPick.getAttribute('data-v') === '1';
      const body = $('#toolBody'); if (body) body.innerHTML = toolOX(oxState.filter);
      return;
    }
    const oxSub = closest('[data-ox-subj]');
    if (oxSub) { oxNew(oxSub.getAttribute('data-ox-subj')); const body = $('#toolBody'); if (body) body.innerHTML = toolOX(oxState.filter); return; }
    if (closest('[data-ox-new]')) { oxNew(oxState.filter); const body = $('#toolBody'); if (body) body.innerHTML = toolOX(oxState.filter); return; }
    // 서술형 키워드
    const kwB = closest('[data-kw]');
    if (kwB) {
      const id = kwB.getAttribute('data-kw'), i = Number(kwB.getAttribute('data-i'));
      const all = store.get('kw', {}); const k = 'kw:' + id;
      const arr = all[k] || [];
      const p = arr.indexOf(i); if (p >= 0) arr.splice(p, 1); else arr.push(i);
      if (arr.length) all[k] = arr; else delete all[k];
      store.set('kw', all);
      const body = $('#toolBody'); if (body) body.innerHTML = toolKW(kwState.subj);
      return;
    }
    const kwSub = closest('[data-kw-subj]');
    if (kwSub) { kwState.subj = kwSub.getAttribute('data-kw-subj'); const body = $('#toolBody'); if (body) body.innerHTML = toolKW(kwState.subj); return; }
    const fcSub = closest('[data-fc-subj]');
    if (fcSub) { fcState = fcSub.getAttribute('data-fc-subj'); const body = $('#toolBody'); if (body) body.innerHTML = toolForecast(fcState || null); return; }
    // 읽기 설정
    const pf = closest('[data-pref-font]');
    if (pf) { PREF.font = pf.getAttribute('data-pref-font'); store.set('pref', PREF); applyPref(); const body = $('#toolBody'); if (body) body.innerHTML = toolPrefs(); return; }
    const ps = closest('[data-pref-size]');
    if (ps) { PREF.size = Number(ps.getAttribute('data-pref-size')); store.set('pref', PREF); applyPref(); const body = $('#toolBody'); if (body) body.innerHTML = toolPrefs(); return; }
    const pl2 = closest('[data-pref-lh]');
    if (pl2) { PREF.lh = Number(pl2.getAttribute('data-pref-lh')); store.set('pref', PREF); applyPref(); const body = $('#toolBody'); if (body) body.innerHTML = toolPrefs(); return; }
    const pc = closest('[data-pref-cols]');
    if (pc) { PREF.cols = Number(pc.getAttribute('data-pref-cols')); store.set('pref', PREF); applyPref(); const body = $('#toolBody'); if (body) body.innerHTML = toolPrefs(); return; }
    if (closest('[data-hl-clear]')) { store.set('hl', {}); const body = $('#toolBody'); if (body) body.innerHTML = toolPrefs(); return; }
    // 형광펜 모드 · 문단 토글
    if (closest('[data-hl-mode]')) {
      state.hlmode = !state.hlmode;
      document.body.classList.toggle('hlmode', state.hlmode);
      const b = $('[data-hl-mode]'); if (b) { b.classList.toggle('on', state.hlmode); b.innerHTML = ic('highlight') + (state.hlmode ? '형광펜 켜짐' : '형광펜'); }
      return;
    }
    const hlp = closest('[data-hl]');
    if (hlp && state.hlmode && PL) {
      const seg = hlp.getAttribute('data-hl');
      hlToggle(PL.id, seg);
      hlp.classList.toggle('hl', hlHas(PL.id, seg));
      return;
    }
    // 회독 스텝(플레이어)
    const rp = closest('[data-round-player]');
    if (rp) {
      roundAdd(rp.getAttribute('data-round-player'), Number(rp.getAttribute('data-d')) || 1);
      const n = $('#plRound'); if (n) n.textContent = roundsOf(rp.getAttribute('data-round-player'));
      return;
    }
    if (closest('[data-mock-prep]')) { mockPrepSheet(closest('[data-mock-prep]').getAttribute('data-mock-prep')); return; }
    const mOpt = closest('[data-mock-opt]');
    if (mOpt) {
      mock.answers[mock.i] = Number(mOpt.getAttribute('data-mock-opt'));
      mockPersist(); mockPaintQuestion('choice'); return;
    }
    const mGo = closest('[data-mock-goto]');
    if (mGo) { mock.i = Number(mGo.getAttribute('data-mock-goto')); mockPaintQuestion('question'); const qh = $('#mockQuestionText'); if (qh) qh.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    const mNav = closest('[data-mock-nav]');
    if (mNav) {
      const d = mNav.getAttribute('data-mock-nav');
      if (d === 'prev' && mock.i > 0) mock.i -= 1;
      else if (d === 'next') { if (mock.i < mock.items.length - 1) mock.i += 1; else { mockSubmit(); return; } }
      mockPaintQuestion('question'); return;
    }
    if (closest('[data-mock-submit]')) { mockSubmit(); return; }
    if (closest('[data-mock-exit]')) { mock.done = false; if (mock.timer) { clearInterval(mock.timer); mock.timer = null; } route(); return; }
    if (closest('[data-mock-retry-wrong]')) { mockRetryWrong(); return; }
    if (closest('[data-mock-clear-wrong]')) { store.set('v7wrong', []); route(); return; }
    const cSub = closest('[data-cheat-subj]');
    if (cSub) { cheat.subj = cSub.getAttribute('data-cheat-subj'); route(); return; }
    const cmSub = closest('[data-cm-subj]');
    if (cmSub) { cmUI.subj = cmSub.getAttribute('data-cm-subj'); cmUI.lec = ''; const s = $('#cmLec'); if (s) s.value = ''; cmRepaint(); return; }
    const cmTy = closest('[data-cm-type]');
    if (cmTy) { cmUI.type = cmTy.getAttribute('data-cm-type'); cmRepaint(); return; }
    const cmCols = closest('[data-cm-cols]');
    if (cmCols) { cmUI.cols = +cmCols.getAttribute('data-cm-cols'); cmSave(); cmRepaint(); return; }
    const cmFont = closest('[data-cm-font]');
    if (cmFont) { cmUI.font = cmFont.getAttribute('data-cm-font'); cmSave(); cmRepaint(); return; }
    const cmSize = closest('[data-cm-size]');
    if (cmSize) { cmUI.size = +cmSize.getAttribute('data-cm-size'); cmSave(); cmRepaint(); return; }
    const cmCard = closest('[data-cm-card]');
    if (cmCard) {
      const c = CM.comments.find(x => x.id === cmCard.getAttribute('data-cm-card'));
      if (c) openSheet(cmDetail(c));
      return;
    }
    const if8j = closest('[data-if8jump]');
    if (if8j) {
      const el = document.getElementById('if8c-' + if8j.getAttribute('data-if8jump'));
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const appFull = closest('[data-app-full]');
    if (appFull) { appFullscreen(); return; }
    const lectApp = closest('[data-lect-app]');
    if (lectApp) { openLecture(lectApp.getAttribute('data-lect-app'), 'app'); return; }
    const cTim = closest('[data-cheat-timer]');
    if (cTim) {
      if (cTim.getAttribute('data-cheat-timer') === 'start') cheatStart();
      else if (cheat.timer) { clearInterval(cheat.timer); cheat.timer = null; }
      return;
    }
    if (t.classList.contains('sheet')) { if (state.downSheet) closeLecture(); return; }

    const lec = closest('[data-lect]');
    if (lec) { openLecture(lec.getAttribute('data-lect')); return; }
    const art = closest('[data-art]');
    if (art) {
      const a = ARTICLES.find(x => x.key === art.getAttribute('data-art'));
      if (a) openSheet(articleSheet(a));
      return;
    }
    const tab = closest('[data-tab]');
    if (tab && PL) {
      const bd = $('#plBody'); if (bd) tabScroll[PL.id + '|' + state.tab] = bd.scrollTop;
      state.tab = tab.getAttribute('data-tab');
      $$('.tab').forEach(x => x.classList.toggle('on', x === tab));
      $('#plBody').innerHTML = playerBody(PL, state.tab);
      $('#plBody').scrollTop = tabScroll[PL.id + '|' + state.tab] || 0;
      timerPaint(); return;
    }
    const tool = closest('[data-tool]');
    if (tool) {
      const k = tool.getAttribute('data-tool');
      openSheet(toolSheet(k, { subj: tool.getAttribute('data-subj') }));
      if (k === 'timer') timerPaint();
      return;
    }
    const rd = closest('button[data-read]');
    if (rd) {
      const id = rd.getAttribute('data-read');
      if (state.read.has(id)) state.read.delete(id); else state.read.add(id);
      saveRead();
      rd.classList.toggle('btn-pri', state.read.has(id));
      rd.innerHTML = ic('check') + (state.read.has(id) ? '읽음' : '읽음 표시');
      return;
    }
    const bk = closest('[data-bookmark]');
    if (bk) { const id = bk.getAttribute('data-bookmark'); if (state.mark.has(id)) state.mark.delete(id); else state.mark.add(id); saveMark(); bk.innerHTML = ic('star', state.mark.has(id) ? 'fill' : '') + (state.mark.has(id) ? '저장됨' : '북마크'); return; }

    // quiz options
    const opt = closest('[data-opt]');
    if (opt) {
      const card = opt.closest('.qcard'); const qi = opt.getAttribute('data-qi');
      const a = Number(opt.getAttribute('data-a'));
      const pick = Number(opt.getAttribute('data-opt'));
      if (card.dataset.done) return;
      card.dataset.done = '1';
      $$('.opt', card).forEach((b, i) => {
        if (Number(b.getAttribute('data-opt')) === a) b.classList.add('right');
        else if (b === opt) b.classList.add('wrong');
      });
      if (pick !== a) pushWrong(qi, pick);
      const why = $('.why', card); if (why) why.hidden = false;
      return;
    }
    const ox = closest('[data-ox]');
    if (ox) {
      const card = ox.closest('.qcard'); if (card.dataset.done) return; card.dataset.done = '1';
      const a = String(ox.getAttribute('data-a')); const pick = ox.getAttribute('data-ox');
      $$('[data-ox]', card).forEach(b => { if (b.getAttribute('data-ox') === a) b.classList.add('right'); else if (b === ox) b.classList.add('wrong'); });
      if (pick !== a) pushWrong(ox.getAttribute('data-qi'), pick === '1' ? 'O' : 'X');
      const why = $('.why', card); if (why) why.hidden = false; return;
    }
    const sc = closest('[data-short-check]');
    if (sc) {
      const id = sc.getAttribute('data-short-check'); const card = sc.closest('.qcard');
      const inp = $('[data-short="' + id + '"]', card); const why = $('.why', card);
      if (!inp) return;
      const q = findQuiz(id);
      const ans = q ? (Array.isArray(q.a) ? q.a : String(q.a || '').split(/[,·]/)) : [];
      const v = inp.value.replace(/\s/g, '').toLowerCase();
      const ok = ans.some(x => { const y = String(x).replace(/\s/g, '').toLowerCase(); return y && (v === y || v.includes(y)); });
      inp.style.borderColor = ok ? 'var(--ok)' : 'var(--line)';
      if (!ok) pushWrong(id, inp.value.trim());
      if (why) why.hidden = false;
      return;
    }
    const appBtn = closest('[data-app]');
    if (appBtn) {
      const aid = appBtn.getAttribute('data-app');
      const a = RAW.apps.find(x => x.id === aid); const host = $('#appHost');
      if (a && host) host.innerHTML = appFrame(a.html, a.name);
      $$('[data-app]').forEach(b => b.classList.toggle('btn-pri', b === appBtn));
      return;
    }
    const copyText = closest('[data-copytext]');
    if (copyText) {
      const txt = copyText.getAttribute('data-copytext') || '';
      const done = () => { const t = copyText.textContent; copyText.textContent = '복사됨'; setTimeout(() => { copyText.textContent = t; }, 1400); };
      copyToClipboard(txt, done, () => copySelectBox(txt, '복사할 내용'));
      return;
    }
    if (closest('[data-copyurl]')) {
      const b = closest('[data-copyurl]'); const url = b.getAttribute('data-copyurl');
      const done = () => { const t = b.textContent; b.textContent = '복사됨'; setTimeout(() => { b.textContent = t; }, 1400); };
      // 앱 화면(미니앱)에는 클립보드가 없어 복사가 막힌다. 그럴 때는 주소를 선택해 길게 눌러 복사하게 한다.
      const sel = () => {
        try { const box = b.closest('.urlbox'); const code = box ? box.querySelector('code') : null; if (code) { const r = document.createRange(); r.selectNodeContents(code); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } } catch (e) { }
        const t = b.textContent; b.textContent = '주소를 길게 눌러 복사'; setTimeout(() => { b.textContent = t; }, 1800);
      };
      copyToClipboard(url, done, sel);
      return;
    }
    if (closest('#copyAllLinks')) {
      const b = closest('#copyAllLinks');
      const lines = ORDER.flatMap(s => (LEC_BY_SUBJ[s] || []).map(l => {
        const L = dLabel(l.date);
        return `${L.mm} ${L.dd}(${L.wd}) ${l.period}교시 ${s} — ${l.title}\n${sessUrl(l.id)}`;
      }));
      const txt = lines.join('\n');
      const done = () => { b.textContent = '복사됨 (' + ALL_LEC.length + '개)'; setTimeout(() => { b.textContent = '전체 주소 복사'; }, 1800); };
      copyToClipboard(txt, done, () => copySelectBox(txt, '강의 주소 ' + ALL_LEC.length + '개'));
      return;
    }
    const copy = closest('[data-copy]');
    if (copy) {
      const el = $('#' + copy.getAttribute('data-copy'));
      const sel = () => {
        if (!el) return;
        try { const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } catch (e) { }
        copy.textContent = '원문을 길게 눌러 복사'; setTimeout(() => copy.textContent = '전문 복사', 1800);
      };
      copyToClipboard(el ? el.textContent : '', () => { copy.textContent = '복사됨'; setTimeout(() => copy.textContent = '전문 복사', 1500); }, sel);
      return;
    }
    const tm = closest('[data-taskmore]');
    if (tm) {
      const box = document.getElementById(tm.getAttribute('data-taskmore'));
      if (box) {
        const open = box.getAttribute('data-open') === '1';
        box.setAttribute('data-open', open ? '0' : '1');
        tm.setAttribute('aria-expanded', open ? 'false' : 'true');
        tm.textContent = open ? ('전체 보기 ' + box.getAttribute('data-lines') + '줄') : '접기';
      }
      return;
    }
    const ex = closest('[data-expand]');
    if (ex) {
      const id = ex.getAttribute('data-expand'); const t = T[id]; if (!t) return;
      const host = $('#rfr-' + id);
      if (host) { host.innerHTML = parasHTML(String(t.body || '').slice(5200)); host.hidden = false; }
      ex.remove(); return;
    }
    const es = closest('[data-essay]');
    if (es) { const n = $('#es-' + es.getAttribute('data-essay')); if (n) n.hidden = !n.hidden; return; }

    // flashcard
    const fc = closest('[data-fc]');
    if (fc) {
      const a = fc.getAttribute('data-fc');
      const cards = (PRO_SUB[flashState.subj] || {}).cards || [];
      if (a === 'flip') $('#fc').classList.toggle('flip');
      else { flashState.i = (flashState.i + Number(a) + cards.length) % cards.length; flashPaint(); }
      return;
    }
    const fs = closest('[data-flash-subj]');
    if (fs) { flashState.subj = fs.getAttribute('data-flash-subj'); flashState.i = 0; openSheet(toolSheet('flash', { subj: flashState.subj })); return; }
    const mc = closest('[data-mask]');
    if (mc) {
      const a = mc.getAttribute('data-mask');
      const cards = (PRO_SUB[maskState.subj] || {}).cards || [];
      if (a === 'flip') $('#maskCard').classList.toggle('on');
      else { maskState.i = (maskState.i + (a === 'next' ? 1 : -1) + cards.length) % cards.length; maskPaint(); }
      return;
    }
    if (closest('#maskCard')) { $('#maskCard').classList.toggle('on'); return; }
    const ms = closest('[data-mask-subj]');
    if (ms) { maskState.subj = ms.getAttribute('data-mask-subj'); maskState.i = 0; openSheet(toolSheet('mask', { subj: maskState.subj })); return; }
    const wd = closest('[data-wrong-del]');
    if (wd) { const arr = store.get('wrong', []); arr.splice(Number(wd.getAttribute('data-wrong-del')), 1); store.set('wrong', arr); $('#toolBody').innerHTML = toolWrong(); return; }
    if (closest('[data-wrong-clear]')) { store.set('wrong', []); $('#toolBody').innerHTML = toolWrong(); return; }
    const fcs = closest('[data-focus-subj]');
    if (fcs) { const s = fcs.getAttribute('data-focus-subj'); $('#toolBody').innerHTML = toolFocus(s); return; }
    // timer buttons
    if (closest('#tStart')) {
      timer.on = !timer.on;
      $('#tStart').textContent = timer.on ? '일시정지' : '시작';
      if (timer.on) {
        timer.id = setInterval(() => {
          timer.left--;
          if (timer.left <= 0) { timer.focus = !timer.focus; timer.left = timer.focus ? 1500 : 300; }
          timerPaint();
        }, 1000);
      } else clearInterval(timer.id);
      return;
    }
    if (closest('#tReset')) { clearInterval(timer.id); timer.on = false; timer.left = timer.focus ? 1500 : 300; const b = $('#tStart'); if (b) b.textContent = '시작'; timerPaint(); return; }
    if (closest('#tModeBtn')) { clearInterval(timer.id); timer.on = false; timer.focus = !timer.focus; timer.left = timer.focus ? 1500 : 300; const b = $('#tStart'); if (b) b.textContent = '시작'; timerPaint(); return; }
    // tablet flip via card click
    if (closest('#fc')) { $('#fc').classList.toggle('flip'); return; }
    // planner
    const pl = closest('[data-plan]');
    if (pl) {
      const k = pl.getAttribute('data-plan'); const all = store.get('plan', {});
      all[k] = pl.checked; store.set('plan', all);
      pl.closest('.plan-task').classList.toggle('done', pl.checked);
      return;
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target.id !== 'sq') return;
    const q = e.target.value.trim(); const host = $('#sres'); if (!host) return;
    if (q.length < 1) { host.innerHTML = '<div class="empty">검색어를 입력하세요.</div>'; return; }
    const hits = [];
    ARTICLES.forEach(a => { const hay = (a.t + ' ' + (a.k || []).join(' ') + ' ' + a.s + ' ' + (a.d)).toLowerCase(); if (hay.includes(q.toLowerCase())) hits.push({ t: a.t, s: a.s + ' · ' + a.d, go: 'art', v: a.key }); });
    ORDER.forEach(s => ((PRO_SUB[s] || {}).cards || []).forEach(c => { if ((c.q + c.a + c.unit).toLowerCase().includes(q.toLowerCase())) hits.push({ t: c.q, s: s + ' · 카드', go: 'card', v: s + '|' + c.id }); }));
    ALL_LEC.forEach(l => { if ((l.title + l.body).toLowerCase().includes(q.toLowerCase())) hits.push({ t: l.title, s: l.subject + ' · 강의 원문', go: 'lec', v: l.id }); });
    host.innerHTML = hits.length ? hits.slice(0, 40).map(h => `<button class="post" data-search-go="${h.go}" data-search-v="${esc(h.v)}"><span class="pi">${ic('search')}</span><span class="pt">${esc(h.t.slice(0, 90))}</span><span class="pd">${esc(h.s)}</span></button>`).join('') : '<div class="empty">결과가 없습니다. 다른 단어로 찾아보세요.</div>';
  });

  document.addEventListener('click', (e) => {
    const cl = e.target.closest('[data-cal-list]');
    if (cl) { e.preventDefault(); e.stopPropagation(); const [dd, pp] = cl.getAttribute('data-cal-list').split('|'); openSheet(calListSheet(dd, +pp)); return; }
    const b = e.target.closest('[data-search-go]'); if (!b) return;
    const go = b.getAttribute('data-search-go'), v = b.getAttribute('data-search-v');
    if (go === 'art') { const a = ARTICLES.find(x => x.key === v); if (a) openSheet(articleSheet(a)); }
    else if (go === 'lec') { openLecture(v); }
    else if (go === 'card') { const s = v.split('|')[0]; flashState.subj = s; openSheet(toolSheet('flash', { subj: s })); }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLecture();
  });
  // '#/lecture/<id>' 를 닫으면 popstate와 hashchange가 함께 오는데, route()가 두 번 돌면
  // 두 번째 호출이 스크롤을 맨 위로 되돌려 복원이 어긋난다. 한 프레임에 한 번만 실행한다.
  let routeQueued = false;
  function scheduleRoute() {
    if (routeQueued) return;
    routeQueued = true;
    (window.requestAnimationFrame || window.setTimeout)(() => { routeQueued = false; route(); });
  }
  window.addEventListener('hashchange', scheduleRoute);
  window.addEventListener('popstate', scheduleRoute);
  // 배경(백드롭) 탭으로 닫기: 백드롭에서 '시작된' 탭만 닫는다(버튼을 누르려다 스친 탭으로 닫히지 않게)
  document.addEventListener('pointerdown', (e) => {
    state.downSheet = !!(e.target && e.target.classList && e.target.classList.contains('sheet'));
  }, true);

  // v94 — 3D 그림이 로드되지 않으면(오프라인·경로 없음) 그림 자리에 안내를 띄운다.
  document.addEventListener('error', (e) => {
    const t = e.target;
    if (!t || t.tagName !== 'IMG') return;
    const fig = t.closest && t.closest('.if8-fig');
    if (fig) fig.classList.add('is-miss');
  }, true);

  function findQuiz(id) {
    for (const s of ORDER) { const q = ((PRO_SUB[s] || {}).quiz || []).find(x => x.id === id); if (q) return q; }
    return null;
  }

  /* ---------------------------------- boot ---------------------------------- */
  /* V60_INSERT */
  /* FOLIO_INSERT */
  /* JELLY_INSERT */
  /* V67_INSERT */
  /* EDITORIAL_INSERT */
  /* WALLPAPER_INSERT */
  /* V95_INSERT */
  /* V97_INSERT */
  /* V99_INSERT */
  /* V100_INSERT */
  /* V103_INSERT */
  /* V106_INSERT */
  /* V107_INSERT */
  /* V108_INSERT */
  /* V110_INSERT */
  /* V111_INSERT */
  /* V112_INSERT */
  /* V113_INSERT */
  document.documentElement.setAttribute('data-theme', state.theme);
  document.documentElement.setAttribute('data-skin', state.skin);
  try { document.title = '태인고등학교 2학년 2학기 · 2차고사 공부앱 (' + examInfo().label + ')'; } catch (e) { }
  try { applyPref(); } catch (e) { }
  document.addEventListener('DOMContentLoaded', () => {
    // #/lecture/<id> 직접 진입도 route()가 그 강의를 연다.
    route();
  });
  // deed.page 무료 배지(우하단 고정)가 있으면 하단 탭·시트 버튼을 비켜 준다.
  // 로컬 단일본처럼 배지가 없는 환경에서는 여백을 늘리지 않는다.
  (function badgeWatch() {
    let n = 0;
    const t = setInterval(() => {
      if (document.querySelector('[data-deed-badge]')) { document.body.classList.add('has-deed-badge'); clearInterval(t); }
      else if (++n > 20) clearInterval(t);
    }, 100);
  })();
})();
