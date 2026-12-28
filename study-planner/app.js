/* =========================================================
   1개월 스터디 플래너 — MONTHLY & DAILY STUDY PLANNER
   오늘의 계획 · 월간계획 · 시간표/EBS · 시험 계획/성적 · 수행평가/문제집 CHECK
   Liquid Glass + Glow UI · Web Audio 터치음 · 리플·콘페티·스파클
   기록은 기존 플래너와 같은 localStorage 키(sp_*)에 그대로 저장
   ========================================================= */
(function () {
  'use strict';

  const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
  const SCHOOL_DAYS = ['월', '화', '수', '목', '금', '토'];
  const TIME_SLOTS = ['04:00', '06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00', '24:00', '02:00'];
  const TAB_ORDER = ['daily', 'monthly', 'schedule', 'exam', 'perf'];
  const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------------- Storage helpers ---------------- */
  function lsGet(k, def = '') {
    try { const v = localStorage.getItem(k); return v !== null ? v : def; } catch (e) { return def; }
  }
  function lsSet(k, v) {
    try { localStorage.setItem(k, v); } catch (e) { /* ignore */ }
  }
  function lsDel(k) {
    try { localStorage.removeItem(k); } catch (e) { /* ignore */ }
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function fmtKey(d) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }
  function todayKey() { return fmtKey(new Date()); }
  function shiftKey(dk, delta) {
    const d = new Date(dk + 'T12:00:00');
    d.setDate(d.getDate() + delta);
    return fmtKey(d);
  }

  /* ---------------- State ---------------- */
  let activeTab = 'daily';
  let activeMonth = Number(lsGet('sp_active_month', String(new Date().getMonth() + 1)));
  if (!(activeMonth >= 1 && activeMonth <= 12)) activeMonth = new Date().getMonth() + 1;
  let activeDate = todayKey();
  let soundOn = lsGet('sp_sound', '1') !== '0';
  let theme = lsGet('sp_theme', 'dark') === 'light' ? 'light' : 'dark';

  /* =========================================================
     기본 일정 — 실제 학사·겨울방학 일정 (개인정보 0건)
     2026-12-28(월) 기준 · 처음 방문 시 1회 자동 시드(sp_seed_v1)
     기존에 입력·수정한 기록이 있으면 덮어쓰지 않음
     "📥 기본 일정 채우기"(예시 일정 불러오기) 버튼으로 언제든 다시 채움
     ========================================================= */
  const SEED_FLAG = 'sp_seed_v1';
  const SEED_DATE = '2026-12-28';
  const SEED_BTN_LABEL = '📥 기본 일정 채우기';
  const SEED_MEMO = '오늘 3교시 정읍시 자살예방교육 (교실) · AI 온이음 마감 12/31(목) 23:59 (D-3) · 내일 12/29(화) 겨울방학식';
  const SEED_TODOS = [
    '도전 골든벨 참여 (기출 100문항 최종 훑기)',
    '3교시 정읍시 자살예방교육 (교실) · 1·4·5교시 학급활동 마무리',
    '기숙사 짐 정리 (내일 방학식 대비)',
    'AI 온이음 DREAM 챌린지 제출 준비 점검 (12/31 마감)'
  ];
  // slot: 04:00부터 2시간 간격 12줄 번호 (0=04:00, 1=06:00, … 9=22:00, 11=02:00)
  // blocks: 20분 시간 블록 칸 수 (총 12칸 = 4시간, 목표 학습시간과 일치)
  const SEED_PLANS = [
    { slot: 1, subject: '골든벨', content: '헷갈리는 O/X·상식 20문항', blocks: 2 },
    { slot: 2, subject: '국어/독작', content: '비문학 독서 지문 2개', blocks: 2 },
    { slot: 3, subject: '수업', content: '3교시 정읍시 자살예방교육 (교실)', blocks: 0 },
    { slot: 4, subject: '영어Ⅱ', content: '어휘 30개·독해 2지문', blocks: 2 },
    { slot: 6, subject: '수학/미적분Ⅰ', content: '개념 복습·오답 정리', blocks: 2 },
    { slot: 7, subject: '생명과학Ⅰ', content: '핵심 개념 노트 정리', blocks: 2 },
    { slot: 8, subject: '물리학Ⅰ', content: '파동·입자 파트 복습', blocks: 1 },
    { slot: 9, subject: '진로/프로젝트', content: 'AI 온이음 기획안·동의서 체크', blocks: 1 }
  ];
  const SEED_MONTHS = {
    12: {
      note: '2학기 마무리 · 방학 준비 · AI 온이음 제출',
      days: {
        28: '도전 골든벨·학급활동\n3교시 정읍시 자살예방교육 (교실)',
        29: '겨울방학식',
        31: 'AI 온이음 마감(23:59)'
      }
    },
    1: {
      note: '겨울방학 기초 다지기 · 공동교육과정 2강좌 수료 · 고3 루틴 정착',
      days: {
        3: '중고등부 환영식',
        10: '중고등부 볼링',
        11: '온이음 서류 발표',
        12: '드론 공동교육과정(1일차)',
        14: '드론 공동교육과정(2일차)',
        15: '드론 공동교육과정(3일차)',
        19: 'AI 콘텐츠 기획(1일차)',
        20: 'AI 콘텐츠 기획(2일차)',
        21: 'AI 콘텐츠 기획(3일차)',
        22: '자체수련회(1일차)',
        23: '자체수련회(2일차)',
        24: '플로깅',
        28: '고려대 탐방(1일차)',
        29: '고려대 탐방(2일차)',
        31: '월말 월례회'
      }
    },
    2: {
      note: '2학년 마무리 · 3월 개학 대비 · 핵심 과목 복습',
      days: {
        1: '등교 주간 시작',
        4: '종업식·온이음 본선(예정)',
        5: '졸업식',
        14: '해외 선교 출발',
        20: '해외 선교 귀국',
        26: '전교생 등교일'
      }
    }
  };
  // [교시, 요일(0=월 … 4=금), 과목] — 교사명 없이 과목명만
  const SEED_TIMETABLE = [
    [1, 0, '물리학Ⅰ'], [2, 0, '물리학Ⅰ'], [3, 0, '정치'], [4, 0, '물리학Ⅰ'], [5, 0, '영어Ⅱ'], [6, 0, '스포츠과학'], [7, 0, '독서와 작문'],
    [1, 1, '미적분Ⅰ'], [2, 1, '정치'], [3, 1, '독서와 작문'], [4, 1, '영어Ⅱ'], [5, 1, '인간과 심리'], [6, 1, '생명과학Ⅰ'], [7, 1, '미적분Ⅰ'],
    [1, 2, '미적분Ⅰ'], [2, 2, '생명과학Ⅰ'], [3, 2, '영어Ⅱ'], [4, 2, '인간과 심리'],
    [1, 3, '정치'], [2, 3, '음악 감상'], [3, 3, '음악 감상'], [4, 3, '독서와 작문'], [5, 3, '인간과 심리'], [6, 3, '생명과학Ⅰ'], [7, 3, '미적분Ⅰ'],
    [1, 4, '스포츠과학'], [2, 4, '음악 감상'], [3, 4, '독서와 작문'], [4, 4, '영어Ⅱ'], [5, 4, '독서와 작문']
  ];
  // 방학 자기주도 루틴용 가벼운 EBS 예시 (월~금 1줄)
  const SEED_EBS = [
    [0, 0, 'EBS 수능특강 예고'], [0, 1, 'EBS 수능특강 예고'], [0, 2, 'EBS 수능특강 예고'], [0, 3, 'EBS 수능특강 예고'], [0, 4, 'EBS 수능특강 예고']
  ];
  const SEED_EXAM_RANGE = [
    ['미적분Ⅰ', '고3 대비 겨울방학 핵심 과목'],
    ['생명과학Ⅰ', '고3 대비 겨울방학 핵심 과목'],
    ['물리학Ⅰ', '고3 대비 겨울방학 핵심 과목'],
    ['영어Ⅱ', '고3 대비 겨울방학 핵심 과목'],
    ['독서와 작문', '고3 대비 겨울방학 핵심 과목']
  ];
  const SEED_PERF = [
    ['AI 온이음', '참가신청서·최종 제출', '12/31'],
    ['세특', '과목별 제출 여부 최종 확인', '12/29'],
    ['공동교육과정', '드론 강좌 3일 출석', '1/12·14·15'],
    ['공동교육과정', 'AI 콘텐츠 기획 3일 출석', '1/19~21'],
    ['겨울방학', '고3 설계 워크북 정리', '1/31']
  ];
  const SEED_WORKBOOKS = ['미적분Ⅰ 기출', '독서와 작문 지문', '영어Ⅱ 어휘/독해', '생명과학Ⅰ 개념', '물리학Ⅰ 개념'];

  function buildSeedPairs() {
    const dk = SEED_DATE;
    const D = {};
    /* 오늘의 계획 (2026-12-28) */
    D[`sp_d_label_${dk}`] = '12 / 28';
    D[`sp_d_day_${dk}`] = '월';
    D[`sp_d_dday_${dk}`] = '1';
    D[`sp_d_goal_${dk}`] = '4시간';
    D[`sp_d_actual_${dk}`] = '';
    D[`sp_d_rate_${dk}`] = '';
    D[`sp_d_memo_${dk}`] = SEED_MEMO;
    for (let i = 0; i < 4; i++) {
      D[`sp_d_td_tx_${dk}_${i}`] = SEED_TODOS[i] || '';
      D[`sp_d_td_ok_${dk}_${i}`] = '';
    }
    for (let i = 0; i < 12; i++) {
      D[`sp_d_pl_s_${dk}_${i}`] = '';
      D[`sp_d_pl_c_${dk}_${i}`] = '';
      D[`sp_d_pl_ok_${dk}_${i}`] = '';
      for (let b = 0; b < 6; b++) D[`sp_d_tb_${dk}_${i}_${b}`] = '';
    }
    SEED_PLANS.forEach(p => {
      D[`sp_d_pl_s_${dk}_${p.slot}`] = p.subject;
      D[`sp_d_pl_c_${dk}_${p.slot}`] = p.content;
      for (let b = 0; b < p.blocks; b++) D[`sp_d_tb_${dk}_${p.slot}_${b}`] = '1';
    });
    /* 월간계획 (12월 · 1월 · 2월) */
    Object.keys(SEED_MONTHS).forEach(m => {
      const mon = SEED_MONTHS[m];
      for (let d = 1; d <= 31; d++) D[`sp_m_${m}_${d}`] = '';
      D[`sp_m_note_${m}`] = mon.note;
      Object.keys(mon.days).forEach(d => { D[`sp_m_${m}_${d}`] = mon.days[d]; });
    });
    /* 시간표 · EBS */
    for (let p = 0; p < 11; p++) for (let d = 0; d < 6; d++) D[`sp_tt_${p}_${d}`] = '';
    SEED_TIMETABLE.forEach(([p, d, v]) => { D[`sp_tt_${p}_${d}`] = v; });
    for (let r = 0; r < 4; r++) for (let d = 0; d < 5; d++) D[`sp_ebs_${r}_${d}`] = '';
    SEED_EBS.forEach(([r, d, v]) => { D[`sp_ebs_${r}_${d}`] = v; });
    /* 시험 범위 (5과목) — 시험 시간표·성적은 빈칸 유지 */
    for (let i = 0; i < 8; i++) { D[`sp_er_s_${i}`] = ''; D[`sp_er_r_${i}`] = ''; }
    SEED_EXAM_RANGE.forEach(([s, r], i) => { D[`sp_er_s_${i}`] = s; D[`sp_er_r_${i}`] = r; });
    /* 수행평가 · 제출 체크 (5줄) */
    for (let i = 0; i < 10; i++) {
      D[`sp_pf_s_${i}`] = ''; D[`sp_pf_c_${i}`] = ''; D[`sp_pf_d_${i}`] = ''; D[`sp_pf_ok_${i}`] = '';
    }
    SEED_PERF.forEach(([s, c, d], i) => { D[`sp_pf_s_${i}`] = s; D[`sp_pf_c_${i}`] = c; D[`sp_pf_d_${i}`] = d; });
    /* 문제집 CHECK 5권 — 날짜·페이지·체크 칸은 사용자가 직접 채우도록 비워 둠 */
    for (let w = 0; w < 5; w++) {
      D[`sp_wb_t_${w}`] = SEED_WORKBOOKS[w] || '';
      for (let s = 0; s < 8; s++) {
        D[`sp_wb_d_${w}_${s}`] = ''; D[`sp_wb_p_${w}_${s}`] = ''; D[`sp_wb_ok_${w}_${s}`] = '';
      }
    }
    return D;
  }

  function applySeedData() {
    const pairs = buildSeedPairs();
    Object.keys(pairs).forEach(k => {
      if (pairs[k] === '') lsDel(k); else lsSet(k, pairs[k]);
    });
    lsSet(SEED_FLAG, '1');
  }

  function hasPlannerData() {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || '';
        if (k.indexOf('sp_') !== 0) continue;
        if (k === 'sp_sound' || k === 'sp_theme' || k === 'sp_active_month' || k === SEED_FLAG || k === MIG_CLASS_V1 || k === MIG_KOREA_V1) continue;
        if (lsGet(k, '') !== '') return true;
      }
    } catch (e) { /* ignore */ }
    return false;
  }

  // 1회 마이그레이션: 이미 저장된 기본 일정의 자살예방교육 옛 표기를 '(교실)'로 바로잡음
  const MIG_CLASS_V1 = 'sp_mig_class_v1';
  const OLD_EVENT_TXT = '자살예방교육 (\u005Aoom)';
  const NEW_EVENT_TXT = '자살예방교육 (교실)';
  function migrateOldEventLabel() {
    if (lsGet(MIG_CLASS_V1, '') === '1') return 0;
    let changed = 0;
    try {
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || '';
        if (k.indexOf('sp_') === 0) keys.push(k);
      }
      keys.forEach(k => {
        const v = localStorage.getItem(k);
        if (typeof v === 'string' && v.indexOf(OLD_EVENT_TXT) !== -1) {
          localStorage.setItem(k, v.split(OLD_EVENT_TXT).join(NEW_EVENT_TXT));
          changed++;
        }
      });
    } catch (e) { /* ignore */ }
    lsSet(MIG_CLASS_V1, '1');
    return changed;
  }

  // 1회 추가 마이그레이션: 이미 시드된 기록의 1월 28·29일이 비어 있으면 고려대 탐방 일정을 채움
  const MIG_KOREA_V1 = 'sp_mig_korea_v1';
  function migrateKoreaTrip() {
    if (lsGet(MIG_KOREA_V1, '') === '1') return 0;
    let changed = 0;
    try {
      if (lsGet(SEED_FLAG, '') === '1') {
        [['28', '고려대 탐방(1일차)'], ['29', '고려대 탐방(2일차)']].forEach(([d, v]) => {
          const k = `sp_m_1_${d}`;
          if (lsGet(k, '') === '') { lsSet(k, v); changed++; }
        });
      }
    } catch (e) { /* ignore */ }
    lsSet(MIG_KOREA_V1, '1');
    return changed;
  }

  // 처음 방문(또는 기록이 전혀 없을 때) 1회만 자동 시드. 기존 기록은 건드리지 않음.
  function autoSeedIfNeeded() {
    if (lsGet(SEED_FLAG, '') === '1') return false;
    if (hasPlannerData()) { lsSet(SEED_FLAG, '1'); return false; }
    applySeedData();
    return true;
  }

  /* ---------------- Auto-grow textareas ---------------- */
  function autoGrow(ta) {
    if (!ta) return;
    ta.style.height = 'auto';
    const min = parseFloat(getComputedStyle(ta).minHeight) || 0;
    ta.style.height = Math.max(ta.scrollHeight + 2, min) + 'px';
  }
  function autoGrowAll(root) {
    if (!root) return;
    root.querySelectorAll('textarea.auto').forEach(autoGrow);
  }

  /* =========================================================
     Sound — Web Audio API 합성음 (외부 파일 0)
     ========================================================= */
  const Sound = {
    ctx: null,
    ensure() {
      if (!soundOn) return null;
      try {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          this.ctx = new AC();
        }
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return this.ctx;
      } catch (e) { return null; }
    },
    blip(freq, dur, type, vol, when, slideTo) {
      const c = this.ensure();
      if (!c) return;
      try {
        const t = c.currentTime + (when || 0);
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = type || 'sine';
        o.frequency.setValueAtTime(freq, t);
        if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol || 0.06, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(c.destination);
        o.start(t); o.stop(t + dur + 0.03);
      } catch (e) { /* ignore */ }
    },
    tap() { this.blip(720, 0.045, 'triangle', 0.04); },
    pop() { this.blip(420, 0.085, 'sine', 0.05, 0, 880); },
    check() {
      // 맑은 딩동 + 상승음
      this.blip(783.99, 0.11, 'sine', 0.06);
      this.blip(1046.5, 0.2, 'sine', 0.055, 0.075);
      this.blip(1567.98, 0.24, 'triangle', 0.024, 0.13);
    },
    star() {
      this.blip(1174.66, 0.1, 'sine', 0.045);
      this.blip(1567.98, 0.12, 'sine', 0.04, 0.055);
      this.blip(2093, 0.18, 'triangle', 0.028, 0.11);
    },
    caution() {
      this.blip(246.94, 0.15, 'triangle', 0.07, 0, 185);
      this.blip(185, 0.22, 'sine', 0.06, 0.1, 138.59);
    },
    complete() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.blip(f, 0.34, 'sine', 0.06, i * 0.085));
    }
  };

  /* =========================================================
     FX — Canvas 콘페티 · 스파클 파티클
     ========================================================= */
  const FX = {
    c: null, x: null, parts: [], raf: 0, dpr: 1,
    init() {
      this.c = document.getElementById('fx');
      if (!this.c) return;
      this.x = this.c.getContext('2d');
      this.resize();
      window.addEventListener('resize', () => this.resize());
    },
    resize() {
      if (!this.c) return;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth, h = window.innerHeight;
      this.c.width = Math.round(w * this.dpr);
      this.c.height = Math.round(h * this.dpr);
      this.c.style.width = w + 'px';
      this.c.style.height = h + 'px';
      this.x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    },
    push(p) { this.parts.push(p); if (!this.raf) this.loop(); },
    burst(x, y, opts) {
      if (REDUCED || !this.x) return;
      const o = opts || {};
      const n = o.n || 30;
      const colors = o.colors || ['#ffd257', '#ffb300', '#7df0d0', '#7cc4ff', '#ff8fb3', '#c6a6ff', '#ffffff'];
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = (2.8 + Math.random() * 5.8) * (o.power || 1);
        this.push({
          x: x, y: y,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2.2,
          g: 0.19 + Math.random() * 0.12,
          life: 1, decay: 0.012 + Math.random() * 0.012,
          size: 3 + Math.random() * 5,
          color: colors[(Math.random() * colors.length) | 0],
          rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.32,
          shape: Math.random() < 0.32 ? 'circle' : 'rect'
        });
      }
    },
    sparkle(x, y) {
      if (REDUCED || !this.x) return;
      const colors = ['#ffe38a', '#ffd257', '#fff7d6', '#ffb21a', '#ffffff'];
      for (let i = 0; i < 16; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 1.4 + Math.random() * 3.4;
        this.push({
          x: x, y: y,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.9,
          g: 0.045 + Math.random() * 0.03,
          life: 1, decay: 0.02 + Math.random() * 0.018,
          size: 4 + Math.random() * 6,
          color: colors[(Math.random() * colors.length) | 0],
          rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.26,
          shape: 'spark'
        });
      }
    },
    loop() {
      this.raf = requestAnimationFrame(() => this.loop());
      const x = this.x;
      const w = window.innerWidth, h = window.innerHeight;
      x.clearRect(0, 0, w, h);
      for (let i = this.parts.length - 1; i >= 0; i--) {
        const p = this.parts[i];
        p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= 0.99;
        p.life -= p.decay; p.rot += p.vr;
        if (p.life <= 0 || p.y > h + 40) { this.parts.splice(i, 1); continue; }
        x.save();
        x.globalAlpha = Math.max(0, Math.min(1, p.life));
        x.fillStyle = p.color;
        x.translate(p.x, p.y); x.rotate(p.rot);
        const s = p.size;
        if (p.shape === 'circle') { x.beginPath(); x.arc(0, 0, s / 2, 0, 6.2832); x.fill(); }
        else if (p.shape === 'spark') {
          x.beginPath();
          x.moveTo(0, -s); x.lineTo(s * 0.26, 0); x.lineTo(0, s); x.lineTo(-s * 0.26, 0); x.closePath(); x.fill();
          x.beginPath();
          x.moveTo(-s, 0); x.lineTo(0, s * 0.26); x.lineTo(s, 0); x.lineTo(0, -s * 0.26); x.closePath(); x.fill();
        } else x.fillRect(-s / 2, -s / 2, s, s * 0.62);
        x.restore();
      }
      if (!this.parts.length) { cancelAnimationFrame(this.raf); this.raf = 0; x.clearRect(0, 0, w, h); }
    }
  };

  /* ---------------- Small UI helpers ---------------- */
  let toastTimer = 0;
  function toast(msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 1900);
  }
  function pulse(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    let off = false;
    const done = () => { if (off) return; off = true; el.classList.remove(cls); };
    el.addEventListener('animationend', done, { once: true });
    setTimeout(done, 1000);
  }
  function centerOf(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  let sumTimer = 0;
  function scheduleSummary() {
    clearTimeout(sumTimer);
    sumTimer = setTimeout(updateSummary, 90);
  }
  // 가로 스크롤 컨테이너 안에서만 요소를 가운데로 (페이지 세로 스크롤은 건드리지 않음)
  function centerInScroller(scroller, el) {
    if (!scroller || !el) return;
    try {
      const sr = scroller.getBoundingClientRect();
      const er = el.getBoundingClientRect();
      const left = scroller.scrollLeft + (er.left - sr.left) - (sr.width - er.width) / 2;
      scroller.scrollTo({ left: Math.max(0, left), behavior: REDUCED ? 'auto' : 'smooth' });
    } catch (e) { /* ignore */ }
  }

  /* =========================================================
     Summary (진행률 요약 바)
     ========================================================= */
  function updateSummary() {
    const lbl = document.getElementById('sumLabel');
    const val = document.getElementById('sumVal');
    const bar = document.getElementById('sumBar');
    if (!lbl || !val || !bar) return;
    let label = '', text = '', pct = 0;
    const dk = activeDate;

    if (activeTab === 'daily') {
      let td = 0, pl = 0, bl = 0;
      for (let i = 0; i < 4; i++) if (lsGet(`sp_d_td_ok_${dk}_${i}`) === '1') td++;
      for (let i = 0; i < 12; i++) {
        if (lsGet(`sp_d_pl_ok_${dk}_${i}`) === '1') pl++;
        for (let b = 0; b < 6; b++) if (lsGet(`sp_d_tb_${dk}_${i}_${b}`) === '1') bl++;
      }
      const mins = bl * 20, h = Math.floor(mins / 60), m = mins % 60;
      const tstr = mins ? (h ? `${h}시간${m ? ' ' + m + '분' : ''}` : `${m}분`) : '0분';
      label = dk === todayKey() ? '오늘 진행률' : `${dk} 진행률`;
      text = `할 일 ${td}/4 · 계획 ${pl}/12 · 집중 ${tstr}`;
      pct = Math.round((td + pl) / 16 * 100);
      const tc = document.getElementById('todoCount');
      if (tc) tc.textContent = `${td}/4`;
    } else if (activeTab === 'monthly') {
      const year = new Date().getFullYear();
      const days = new Date(year, activeMonth, 0).getDate();
      let filled = 0;
      for (let d = 1; d <= days; d++) if (lsGet(`sp_m_${activeMonth}_${d}`).trim()) filled++;
      label = `${activeMonth}월 계획 메모`;
      text = `기록한 날 ${filled}/${days}일`;
      pct = Math.round(filled / days * 100);
    } else if (activeTab === 'schedule') {
      let tt = 0, ebs = 0;
      for (let p = 0; p < 11; p++) for (let d = 0; d < 6; d++) if (lsGet(`sp_tt_${p}_${d}`).trim()) tt++;
      for (let r = 0; r < 4; r++) for (let d = 0; d < 5; d++) if (lsGet(`sp_ebs_${r}_${d}`).trim()) ebs++;
      label = '시간표 · EBS 채움';
      text = `시간표 ${tt}/66 · EBS ${ebs}/20`;
      pct = Math.round((tt + ebs) / 86 * 100);
    } else if (activeTab === 'exam') {
      let a = 0, b = 0, c = 0;
      for (let p = 1; p <= 5; p++) for (const k of ['d', 's', 't']) if (lsGet(`sp_ex_${k}_${p}`).trim()) a++;
      for (let i = 0; i < 8; i++) for (const k of ['s', 'r']) if (lsGet(`sp_er_${k}_${i}`).trim()) b++;
      for (let i = 0; i < 8; i++) {
        for (const k of ['s', 'g', 'p', 'e']) if (lsGet(`sp_es_${k}_${i}`).trim()) c++;
        if (lsGet(`sp_es_ok_${i}`) === '1') c++;
      }
      label = '시험 준비 입력';
      text = `시간표 ${a}/15 · 범위 ${b}/16 · 성적 ${c}/40`;
      pct = Math.round((a + b + c) / 71 * 100);
    } else {
      let pf = 0, wb = 0;
      for (let i = 0; i < 10; i++) if (lsGet(`sp_pf_ok_${i}`) === '1') pf++;
      for (let w = 0; w < 5; w++) for (let s = 0; s < 8; s++) if (lsGet(`sp_wb_ok_${w}_${s}`) === '1') wb++;
      label = '수행평가 · 문제집 체크';
      text = `수행평가 ${pf}/10 · 문제집 ${wb}/40`;
      pct = Math.round((pf + wb) / 50 * 100);
    }
    lbl.textContent = label;
    val.textContent = text;
    bar.style.width = pct + '%';
    bar.parentElement.setAttribute('aria-valuenow', String(pct));
  }

  /* =========================================================
     Daily — 오늘의 계획
     ========================================================= */
  function countTodos(dk) {
    let n = 0;
    for (let i = 0; i < 4; i++) if (lsGet(`sp_d_td_ok_${dk}_${i}`) === '1') n++;
    return n;
  }

  function renderDaily() {
    const dk = activeDate;
    const dateLabel = lsGet(`sp_d_label_${dk}`, `${Number(dk.slice(5, 7))} / ${Number(dk.slice(8, 10))}`);
    const dayPick = lsGet(`sp_d_day_${dk}`, DAYS[new Date(dk + 'T12:00:00').getDay()]);
    const dday = lsGet(`sp_d_dday_${dk}`, '');
    const goal = lsGet(`sp_d_goal_${dk}`, '');
    const actual = lsGet(`sp_d_actual_${dk}`, '');
    const memo = lsGet(`sp_d_memo_${dk}`, '');
    const rating = Number(lsGet(`sp_d_rate_${dk}`, '0')) || 0;
    const todoDone = countTodos(dk);

    const todosHtml = [0, 1, 2, 3].map(i => {
      const done = lsGet(`sp_d_td_ok_${dk}_${i}`, '') === '1';
      const txt = lsGet(`sp_d_td_tx_${dk}_${i}`, '');
      return `<div class="todo-row">
        <button type="button" class="chk no-tap ${done ? 'on' : ''}" data-td-ok="${i}" aria-label="할 일 ${i + 1} 완료" aria-pressed="${done}">${done ? '✓' : ''}</button>
        <textarea rows="1" class="auto ${done ? 'done-text' : ''}" data-td-tx="${i}" placeholder="할 일 ${i + 1}" aria-label="할 일 ${i + 1}">${esc(txt)}</textarea>
      </div>`;
    }).join('');

    const planHtml = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => {
      const subj = lsGet(`sp_d_pl_s_${dk}_${i}`, '');
      const cont = lsGet(`sp_d_pl_c_${dk}_${i}`, '');
      const ok = lsGet(`sp_d_pl_ok_${dk}_${i}`, '') === '1';
      const tLabel = TIME_SLOTS[i];
      const blocks = [0, 1, 2, 3, 4, 5].map(b => {
        const on = lsGet(`sp_d_tb_${dk}_${i}_${b}`, '') === '1';
        return `<button type="button" class="t-blk ${on ? 'on' : ''}" data-tb="${i}_${b}" aria-label="${tLabel} 블록 ${b + 1} (20분)" aria-pressed="${on}"></button>`;
      }).join('');
      return `<div class="plan-row" data-row="${i}">
        <div class="plan-l1">
          <textarea rows="1" class="pl-subj auto" data-pl-s="${i}" placeholder="과목" aria-label="${tLabel} 과목">${esc(subj)}</textarea>
          <textarea rows="1" class="pl-cont auto ${ok ? 'done-text' : ''}" data-pl-c="${i}" placeholder="계획 내용" aria-label="${tLabel} 계획 내용">${esc(cont)}</textarea>
          <button type="button" class="chk no-tap ${ok ? 'on' : ''}" data-pl-ok="${i}" aria-label="${tLabel} 계획 완료" aria-pressed="${ok}">${ok ? '✓' : ''}</button>
        </div>
        <div class="plan-l2">
          <span class="time-tag">${tLabel}</span>
          <div class="time-blocks">${blocks}</div>
        </div>
      </div>`;
    }).join('');

    return `<section class="sheet glass spec" data-sheet="daily">
      <div class="sheet-head">
        <h2 class="sheet-title"><span class="s-ic" aria-hidden="true">🗓️</span>오늘의 계획</h2>
        <div class="daynav">
          <button type="button" class="navbtn rip" id="prevDayBtn" aria-label="이전 날">◀</button>
          <span class="dk-label" id="dkLabel">${dk}</span>
          <button type="button" class="navbtn rip" id="nextDayBtn" aria-label="다음 날">▶</button>
          <button type="button" class="btn small glass rip" id="todayBtn">오늘</button>
        </div>
      </div>

      <div class="daily-top">
        <div class="date-card glass-in">
          <div class="mini-label">날짜</div>
          <input type="text" id="dLabelInput" class="date-big" value="${esc(dateLabel)}" aria-label="날짜">
          <div class="day-pills">
            ${DAYS.map(d => `<button type="button" class="day-pill ${dayPick === d ? 'on' : ''}" data-dp="${d}" aria-pressed="${dayPick === d}">${d}</button>`).join('')}
          </div>
          <div class="dday-row">
            <span class="dday-tag">D-</span>
            <input type="text" id="ddayInput" inputmode="numeric" placeholder="0" value="${esc(dday)}" aria-label="디데이">
          </div>
        </div>
        <div class="todo-box glass-in">
          <div class="todo-label"><span>오늘의 할 일</span><b id="todoCount">${todoDone}/4</b></div>
          ${todosHtml}
        </div>
      </div>

      <div class="sec-label"><span>과목별 계획</span><small>시간 블록 · 칸당 20분</small></div>
      <div class="plan-list">${planHtml}</div>

      <div class="daily-foot">
        <div class="field-box glass-in">
          <div class="mini-label">목표 학습시간</div>
          <input type="text" id="goalInput" placeholder="예: 5시간" value="${esc(goal)}" aria-label="목표 학습시간">
        </div>
        <div class="field-box glass-in">
          <div class="mini-label">실제 학습시간</div>
          <input type="text" id="actualInput" placeholder="예: 4시간 20분" value="${esc(actual)}" aria-label="실제 학습시간">
        </div>
      </div>

      <div class="field-box glass-in star-box">
        <div class="mini-label">학습만족도</div>
        <div class="stars-row" id="starsRow">
          ${[1, 2, 3, 4, 5].map(s => `<button type="button" class="star-btn no-tap ${s <= rating ? 'on' : ''}" data-star="${s}" aria-label="만족도 ${s}점">★</button>`).join('')}
          <span class="star-val" id="starVal">${rating ? rating + ' / 5' : '–'}</span>
        </div>
      </div>

      <div class="field-box glass-in memo-box">
        <div class="mini-label">오늘의 메모 / 회고</div>
        <textarea id="memoInput" class="auto" rows="3" placeholder="오늘의 메모 / 회고" aria-label="오늘의 메모">${esc(memo)}</textarea>
      </div>

      <div class="sheet-foot">
        <button type="button" class="btn small glass rip" id="seedBtn" title="예시 일정 불러오기 — 기본 일정 채우기" aria-label="예시 일정 불러오기 — 기본 일정 채우기">${SEED_BTN_LABEL}</button>
        <button type="button" class="btn small danger rip no-tap" id="clearDayBtn">🧹 이 날 기록 비우기</button>
      </div>
    </section>`;
  }

  function clearDay(dk) {
    lsDel(`sp_d_label_${dk}`); lsDel(`sp_d_day_${dk}`); lsDel(`sp_d_dday_${dk}`);
    lsDel(`sp_d_goal_${dk}`); lsDel(`sp_d_actual_${dk}`); lsDel(`sp_d_memo_${dk}`); lsDel(`sp_d_rate_${dk}`);
    for (let i = 0; i < 4; i++) { lsDel(`sp_d_td_ok_${dk}_${i}`); lsDel(`sp_d_td_tx_${dk}_${i}`); }
    for (let i = 0; i < 12; i++) {
      lsDel(`sp_d_pl_s_${dk}_${i}`); lsDel(`sp_d_pl_c_${dk}_${i}`); lsDel(`sp_d_pl_ok_${dk}_${i}`);
      for (let b = 0; b < 6; b++) lsDel(`sp_d_tb_${dk}_${i}_${b}`);
    }
  }

  function bindDaily(view) {
    const dk = activeDate;
    const q = sel => view.querySelector(sel);

    q('#prevDayBtn').addEventListener('click', () => { activeDate = shiftKey(activeDate, -1); render('back'); });
    q('#nextDayBtn').addEventListener('click', () => { activeDate = shiftKey(activeDate, 1); render('fwd'); });
    q('#todayBtn').addEventListener('click', () => {
      const t = todayKey();
      if (t === activeDate) { toast('이미 오늘이에요'); return; }
      activeDate = t; render('fwd'); toast('오늘로 이동했어요 📅');
    });

    q('#dLabelInput').addEventListener('input', e => lsSet(`sp_d_label_${dk}`, e.target.value));
    q('#ddayInput').addEventListener('input', e => lsSet(`sp_d_dday_${dk}`, e.target.value));
    q('#goalInput').addEventListener('input', e => { lsSet(`sp_d_goal_${dk}`, e.target.value); scheduleSummary(); });
    q('#actualInput').addEventListener('input', e => { lsSet(`sp_d_actual_${dk}`, e.target.value); scheduleSummary(); });
    q('#memoInput').addEventListener('input', e => lsSet(`sp_d_memo_${dk}`, e.target.value));

    view.querySelectorAll('[data-dp]').forEach(b => {
      b.addEventListener('click', () => {
        lsSet(`sp_d_day_${dk}`, b.dataset.dp);
        view.querySelectorAll('[data-dp]').forEach(x => {
          const on = x.dataset.dp === b.dataset.dp;
          x.classList.toggle('on', on);
          x.setAttribute('aria-pressed', String(on));
        });
      });
    });

    // 할 일 체크
    view.querySelectorAll('[data-td-ok]').forEach(b => {
      b.addEventListener('click', () => {
        const i = b.dataset.tdOk;
        const key = `sp_d_td_ok_${dk}_${i}`;
        const on = lsGet(key) !== '1';
        lsSet(key, on ? '1' : '');
        b.classList.toggle('on', on);
        b.textContent = on ? '✓' : '';
        b.setAttribute('aria-pressed', String(on));
        const inp = view.querySelector(`[data-td-tx="${i}"]`);
        if (inp) inp.classList.toggle('done-text', on);
        if (on) {
          Sound.check();
          pulse(b, 'glow-ok');
          const c = centerOf(b);
          FX.burst(c.x, c.y, { n: 15, power: 0.8 });
          if (countTodos(dk) === 4) {
            Sound.complete();
            toast('🎉 오늘 할 일을 모두 끝냈어요!');
            FX.burst(window.innerWidth / 2, Math.max(120, c.y - 80), { n: 48, power: 1.15 });
          }
        } else Sound.tap();
        updateSummary();
      });
    });
    view.querySelectorAll('[data-td-tx]').forEach(inp => {
      inp.addEventListener('input', () => lsSet(`sp_d_td_tx_${dk}_${inp.dataset.tdTx}`, inp.value));
    });

    // 과목별 계획
    view.querySelectorAll('[data-pl-s]').forEach(inp => {
      inp.addEventListener('input', () => { lsSet(`sp_d_pl_s_${dk}_${inp.dataset.plS}`, inp.value); scheduleSummary(); });
    });
    view.querySelectorAll('[data-pl-c]').forEach(inp => {
      inp.addEventListener('input', () => { lsSet(`sp_d_pl_c_${dk}_${inp.dataset.plC}`, inp.value); scheduleSummary(); });
    });
    view.querySelectorAll('[data-pl-ok]').forEach(b => {
      b.addEventListener('click', () => {
        const i = b.dataset.plOk;
        const key = `sp_d_pl_ok_${dk}_${i}`;
        const on = lsGet(key) !== '1';
        lsSet(key, on ? '1' : '');
        b.classList.toggle('on', on);
        b.textContent = on ? '✓' : '';
        b.setAttribute('aria-pressed', String(on));
        const inp = view.querySelector(`[data-pl-c="${i}"]`);
        if (inp) inp.classList.toggle('done-text', on);
        if (on) {
          Sound.check();
          pulse(b, 'glow-ok');
          const c = centerOf(b);
          FX.burst(c.x, c.y, { n: 13, power: 0.72 });
        } else Sound.tap();
        updateSummary();
      });
    });

    // 시간 블록
    view.querySelectorAll('[data-tb]').forEach(b => {
      b.addEventListener('click', () => {
        const key = `sp_d_tb_${dk}_${b.dataset.tb}`;
        const on = lsGet(key) !== '1';
        lsSet(key, on ? '1' : '');
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', String(on));
        if (on) { Sound.tap(); const c = centerOf(b); FX.burst(c.x, c.y, { n: 4, power: 0.4 }); }
        updateSummary();
      });
    });

    // 만족도 별
    view.querySelectorAll('[data-star]').forEach(b => {
      b.addEventListener('click', () => {
        const s = Number(b.dataset.star);
        lsSet(`sp_d_rate_${dk}`, String(s));
        view.querySelectorAll('[data-star]').forEach(x => x.classList.toggle('on', Number(x.dataset.star) <= s));
        const sv = q('#starVal');
        if (sv) sv.textContent = `${s} / 5`;
        Sound.star();
        pulse(q('#starsRow'), 'sparkle');
        const c = centerOf(b);
        FX.sparkle(c.x, c.y);
      });
    });

    // 기본 일정 채우기 = 예시 일정 불러오기 (두 번 눌러 확인)
    let seedArmed = 0, seedDisarm = 0;
    const sbtn = q('#seedBtn');
    if (sbtn) sbtn.addEventListener('click', () => {
      if (seedArmed && performance.now() - seedArmed < 3200) {
        clearTimeout(seedDisarm); seedArmed = 0;
        applySeedData();
        activeDate = SEED_DATE;
        activeMonth = 12;
        lsSet('sp_active_month', '12');
        render('fwd');
        Sound.check();
        toast('📥 예시 일정을 불러왔어요');
        return;
      }
      seedArmed = performance.now();
      sbtn.textContent = '한 번 더 누르면 기본 일정으로 채워져요';
      Sound.caution();
      seedDisarm = setTimeout(() => { seedArmed = 0; if (sbtn.isConnected) sbtn.textContent = SEED_BTN_LABEL; }, 3200);
    });

    // 이 날 기록 비우기 (두 번 눌러 확인)
    let armed = 0, disarm = 0;
    const cbtn = q('#clearDayBtn');
    cbtn.addEventListener('click', () => {
      if (armed && performance.now() - armed < 2800) {
        clearTimeout(disarm); armed = 0;
        clearDay(dk);
        render('back');
        toast('🧹 이 날 기록을 비웠어요');
        Sound.caution();
        return;
      }
      armed = performance.now();
      cbtn.textContent = '한 번 더 누르면 비워져요';
      Sound.caution();
      disarm = setTimeout(() => { armed = 0; cbtn.textContent = '🧹 이 날 기록 비우기'; }, 2800);
    });
  }

  /* =========================================================
     Monthly — 월간계획
     ========================================================= */
  // 지금이 12월이면 1·2월은 내년(2027)처럼, 아직 오지 않은 달은 다음 해로 보여 준다.
  function monthYear(m) {
    const now = new Date();
    const cy = now.getFullYear(), cm = now.getMonth() + 1;
    return m < cm ? cy + 1 : cy;
  }

  function renderMonthly() {
    const year = monthYear(activeMonth);
    const firstDay = new Date(year, activeMonth - 1, 1).getDay();
    const lastDate = new Date(year, activeMonth, 0).getDate();
    const tKey = todayKey();
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push('<div class="cal-cell empty" aria-hidden="true"></div>');
    for (let d = 1; d <= lastDate; d++) {
      const val = lsGet(`sp_m_${activeMonth}_${d}`, '');
      const isToday = `${year}-${pad2(activeMonth)}-${pad2(d)}` === tKey;
      cells.push(`<div class="cal-cell ${isToday ? 'today' : ''} ${val.trim() ? 'has-note' : ''}">
        <div class="cal-day">${d}</div>
        <textarea rows="1" class="auto" data-mday="${d}" aria-label="${activeMonth}월 ${d}일 계획" placeholder=""></textarea>
      </div>`);
    }
    const rem = (7 - (cells.length % 7)) % 7;
    for (let i = 0; i < rem; i++) cells.push('<div class="cal-cell empty" aria-hidden="true"></div>');
    const note = lsGet(`sp_m_note_${activeMonth}`, '');

    return `<section class="sheet glass spec" data-sheet="monthly">
      <div class="sheet-head">
        <h2 class="sheet-title"><span class="s-ic" aria-hidden="true">📆</span>월간계획 <small style="font-size:11px;color:var(--ink3);font-weight:700">${year}</small></h2>
        <span class="badge">${activeMonth}월</span>
      </div>
      <div class="month-nums" role="group" aria-label="월 선택">
        ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(m => `<button type="button" class="m-num ${m === activeMonth ? 'on' : ''}" data-m="${m}" aria-pressed="${m === activeMonth}">${m}</button>`).join('')}
      </div>
      <div class="cal-grid">
        ${DAYS.map((d, i) => `<div class="cal-head ${i === 0 ? 'sun' : ''}">${d}</div>`).join('')}
        ${cells.join('')}
      </div>
      <div class="field-box glass-in" style="margin-top:10px">
        <div class="mini-label">${activeMonth}월 핵심 목표 / 메모</div>
        <textarea id="mNote" class="auto" rows="2" placeholder="${activeMonth}월 핵심 목표 / 메모" aria-label="${activeMonth}월 핵심 목표">${esc(note)}</textarea>
      </div>
      <div class="sheet-foot">
        <button type="button" class="btn small danger rip no-tap" id="clearMonthBtn">🧹 이 달 메모 비우기</button>
      </div>
    </section>`;
  }

  function clearMonth(m) {
    for (let d = 1; d <= 31; d++) lsDel(`sp_m_${m}_${d}`);
    lsDel(`sp_m_note_${m}`);
  }

  function bindMonthly(view) {
    // 값 채우기 (textarea 안의 값은 HTML 인젝션 방지를 위해 DOM 값으로)
    view.querySelectorAll('[data-mday]').forEach(ta => {
      ta.value = lsGet(`sp_m_${activeMonth}_${ta.dataset.mday}`, '');
      ta.addEventListener('input', () => {
        lsSet(`sp_m_${activeMonth}_${ta.dataset.mday}`, ta.value);
        const c = ta.closest('.cal-cell');
        if (c) c.classList.toggle('has-note', ta.value.trim().length > 0);
        scheduleSummary();
      });
    });
    view.querySelectorAll('[data-m]').forEach(b => {
      b.addEventListener('click', () => {
        const m = Number(b.dataset.m);
        if (m === activeMonth) return;
        activeMonth = m;
        lsSet('sp_active_month', String(activeMonth));
        render('fwd');
      });
    });
    const note = view.querySelector('#mNote');
    if (note) note.addEventListener('input', () => { lsSet(`sp_m_note_${activeMonth}`, note.value); scheduleSummary(); });

    let armed = 0, disarm = 0;
    const cb = view.querySelector('#clearMonthBtn');
    if (cb) cb.addEventListener('click', () => {
      if (armed && performance.now() - armed < 2800) {
        clearTimeout(disarm); armed = 0;
        clearMonth(activeMonth);
        render('back');
        toast(`🧹 ${activeMonth}월 메모를 비웠어요`);
        Sound.caution();
        return;
      }
      armed = performance.now();
      cb.textContent = '한 번 더 누르면 비워져요';
      Sound.caution();
      disarm = setTimeout(() => { armed = 0; cb.textContent = '🧹 이 달 메모 비우기'; }, 2800);
    });
  }

  /* =========================================================
     Schedule — 시간표 · EBS/학원강의
     ========================================================= */
  function renderSchedule() {
    const ttRows = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(p => `
      <tr>
        <td class="p-num">${p}</td>
        ${SCHOOL_DAYS.map((_, d) => `<td><textarea rows="1" class="auto" data-tt="${p}_${d}" aria-label="${SCHOOL_DAYS[d]}요일 ${p}교시">${esc(lsGet(`sp_tt_${p}_${d}`, ''))}</textarea></td>`).join('')}
      </tr>`).join('');

    const ebsRows = [0, 1, 2, 3].map(r => `
      <tr>
        <td class="p-num">${r + 1}</td>
        ${SCHOOL_DAYS.slice(0, 5).map((_, d) => `<td><textarea rows="1" class="auto" data-ebs="${r}_${d}" placeholder="시간/강의" aria-label="${SCHOOL_DAYS[d]}요일 강의 ${r + 1}">${esc(lsGet(`sp_ebs_${r}_${d}`, ''))}</textarea></td>`).join('')}
      </tr>`).join('');

    return `<div class="exam-stack">
      <section class="sheet glass spec" data-sheet="schedule">
        <div class="sheet-head">
          <h2 class="sheet-title"><span class="s-ic" aria-hidden="true">🕒</span>시간표</h2>
          <span class="badge">월~토 · 0~10교시</span>
        </div>
        <table class="tt-table sched-table">
          <thead><tr><th></th>${SCHOOL_DAYS.map(d => `<th>${d}</th>`).join('')}</tr></thead>
          <tbody>${ttRows}</tbody>
        </table>
      </section>
      <section class="sheet glass spec" data-sheet="ebs">
        <div class="sheet-head">
          <h2 class="sheet-title"><span class="s-ic" aria-hidden="true">📺</span>EBS / 학원강의 스케줄</h2>
          <span class="badge">월~금 · 4줄</span>
        </div>
        <table class="tt-table ebs-table">
          <thead><tr><th></th>${SCHOOL_DAYS.slice(0, 5).map(d => `<th>${d}</th>`).join('')}</tr></thead>
          <tbody>${ebsRows}</tbody>
        </table>
      </section>
    </div>`;
  }

  function bindSchedule(view) {
    view.querySelectorAll('[data-tt]').forEach(inp => {
      inp.addEventListener('input', () => { lsSet(`sp_tt_${inp.dataset.tt}`, inp.value); scheduleSummary(); });
    });
    view.querySelectorAll('[data-ebs]').forEach(inp => {
      inp.addEventListener('input', () => { lsSet(`sp_ebs_${inp.dataset.ebs}`, inp.value); scheduleSummary(); });
    });
  }

  /* =========================================================
     Exam — 시험 시간표 · 범위 · 성적
     ========================================================= */
  function bindCheck(b, key) {
    b.addEventListener('click', () => {
      const on = lsGet(key) !== '1';
      lsSet(key, on ? '1' : '');
      b.classList.toggle('on', on);
      b.textContent = on ? '✓' : '';
      b.setAttribute('aria-pressed', String(on));
      if (on) {
        Sound.check();
        pulse(b, 'glow-ok');
        const c = centerOf(b);
        FX.burst(c.x, c.y, { n: 13, power: 0.72 });
      } else Sound.tap();
      scheduleSummary();
    });
  }

  function renderExam() {
    const schedRows = [1, 2, 3, 4, 5].map(p => `
      <tr>
        <td class="p-num">${p}</td>
        <td><input type="text" data-ex-d="${p}" placeholder="월/일" value="${esc(lsGet(`sp_ex_d_${p}`, ''))}" aria-label="${p}교시 날짜" autocomplete="off"></td>
        <td><input type="text" class="l" data-ex-s="${p}" placeholder="과목" value="${esc(lsGet(`sp_ex_s_${p}`, ''))}" aria-label="${p}교시 과목" autocomplete="off"></td>
        <td><input type="text" data-ex-t="${p}" placeholder="시간" value="${esc(lsGet(`sp_ex_t_${p}`, ''))}" aria-label="${p}교시 시험 시간" autocomplete="off"></td>
      </tr>`).join('');

    const rangeRows = [0, 1, 2, 3, 4, 5, 6, 7].map(i => `
      <tr>
        <td><input type="text" class="l" data-er-s="${i}" placeholder="과목" value="${esc(lsGet(`sp_er_s_${i}`, ''))}" aria-label="범위 과목 ${i + 1}" autocomplete="off"></td>
        <td><input type="text" class="l" data-er-r="${i}" placeholder="시험 범위" value="${esc(lsGet(`sp_er_r_${i}`, ''))}" aria-label="범위 내용 ${i + 1}" autocomplete="off"></td>
      </tr>`).join('');

    const scoreRows = [0, 1, 2, 3, 4, 5, 6, 7].map(i => {
      const done = lsGet(`sp_es_ok_${i}`, '') === '1';
      return `<tr>
        <td><input type="text" class="l" data-es-s="${i}" placeholder="과목" value="${esc(lsGet(`sp_es_s_${i}`, ''))}" aria-label="성적 과목 ${i + 1}" autocomplete="off"></td>
        <td><input type="text" data-es-g="${i}" placeholder="목표" value="${esc(lsGet(`sp_es_g_${i}`, ''))}" aria-label="목표점수" autocomplete="off"></td>
        <td><input type="text" data-es-p="${i}" placeholder="이전" value="${esc(lsGet(`sp_es_p_${i}`, ''))}" aria-label="이전점수" autocomplete="off"></td>
        <td><input type="text" data-es-e="${i}" placeholder="예상" value="${esc(lsGet(`sp_es_e_${i}`, ''))}" aria-label="예상점수" autocomplete="off"></td>
        <td class="cell-chk"><button type="button" class="chk no-tap ${done ? 'on' : ''}" data-es-ok="${i}" aria-label="성적 ${i + 1}행 달성" aria-pressed="${done}">${done ? '✓' : ''}</button></td>
      </tr>`;
    }).join('');

    return `<div class="exam-stack">
      <section class="sheet glass spec" data-sheet="exam-sched">
        <div class="sheet-head">
          <h2 class="sheet-title"><span class="s-ic" aria-hidden="true">📝</span>시험 시간표</h2>
          <span class="badge">1~5교시</span>
        </div>
        <table class="tt-table exam-sched-table">
          <thead><tr><th>교시</th><th>날짜</th><th class="l">과목</th><th>시험 시간</th></tr></thead>
          <tbody>${schedRows}</tbody>
        </table>
      </section>
      <section class="sheet glass spec" data-sheet="exam-range">
        <div class="sheet-head">
          <h2 class="sheet-title"><span class="s-ic" aria-hidden="true">📚</span>시험 범위</h2>
          <span class="badge">8과목</span>
        </div>
        <table class="tt-table range-table">
          <thead><tr><th>과목</th><th>시험 범위</th></tr></thead>
          <tbody>${rangeRows}</tbody>
        </table>
      </section>
      <section class="sheet glass spec" data-sheet="exam-score">
        <div class="sheet-head">
          <h2 class="sheet-title"><span class="s-ic" aria-hidden="true">🎯</span>시험 성적</h2>
          <span class="badge">목표 달성 체크</span>
        </div>
        <table class="tt-table score-table">
          <thead><tr><th>과목</th><th class="c">목표</th><th class="c">이전</th><th class="c">예상</th><th class="d">달성</th></tr></thead>
          <tbody>${scoreRows}</tbody>
        </table>
      </section>
    </div>`;
  }

  function bindExam(view) {
    const bindIn = (attr, keyFn) => {
      view.querySelectorAll(`[${attr}]`).forEach(inp => {
        inp.addEventListener('input', () => { lsSet(keyFn(inp), inp.value); scheduleSummary(); });
      });
    };
    bindIn('data-ex-d', i => `sp_ex_d_${i.dataset.exD}`);
    bindIn('data-ex-s', i => `sp_ex_s_${i.dataset.exS}`);
    bindIn('data-ex-t', i => `sp_ex_t_${i.dataset.exT}`);
    bindIn('data-er-s', i => `sp_er_s_${i.dataset.erS}`);
    bindIn('data-er-r', i => `sp_er_r_${i.dataset.erR}`);
    bindIn('data-es-s', i => `sp_es_s_${i.dataset.esS}`);
    bindIn('data-es-g', i => `sp_es_g_${i.dataset.esG}`);
    bindIn('data-es-p', i => `sp_es_p_${i.dataset.esP}`);
    bindIn('data-es-e', i => `sp_es_e_${i.dataset.esE}`);
    view.querySelectorAll('[data-es-ok]').forEach(b => bindCheck(b, `sp_es_ok_${b.dataset.esOk}`));
  }

  /* =========================================================
     Perf — 수행평가 · 문제집 CHECK
     ========================================================= */
  function renderPerf() {
    const perfRows = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => {
      const done = lsGet(`sp_pf_ok_${i}`, '') === '1';
      return `<tr>
        <td><textarea rows="1" class="auto" data-pf-s="${i}" placeholder="과목" aria-label="수행평가 과목 ${i + 1}">${esc(lsGet(`sp_pf_s_${i}`, ''))}</textarea></td>
        <td><textarea rows="1" class="auto l ${done ? 'done-text' : ''}" data-pf-c="${i}" placeholder="수행평가 내용" aria-label="수행평가 내용 ${i + 1}">${esc(lsGet(`sp_pf_c_${i}`, ''))}</textarea></td>
        <td><textarea rows="1" class="auto" data-pf-d="${i}" placeholder="마감일" aria-label="마감일 ${i + 1}">${esc(lsGet(`sp_pf_d_${i}`, ''))}</textarea></td>
        <td class="cell-chk"><button type="button" class="chk no-tap ${done ? 'on' : ''}" data-pf-ok="${i}" aria-label="수행평가 ${i + 1} 완료" aria-pressed="${done}">${done ? '✓' : ''}</button></td>
      </tr>`;
    }).join('');

    const wbHtml = [0, 1, 2, 3, 4].map(w => {
      const title = lsGet(`sp_wb_t_${w}`, '');
      const slots = [0, 1, 2, 3, 4, 5, 6, 7].map(s => {
        const done = lsGet(`sp_wb_ok_${w}_${s}`, '') === '1';
        const dt = lsGet(`sp_wb_d_${w}_${s}`, '');
        const pg = lsGet(`sp_wb_p_${w}_${s}`, '');
        return `<div class="wb-slot ${done ? 'done' : ''}">
          <div class="wb-slot-top">
            <input type="text" class="wb-d" data-wb-d="${w}_${s}" placeholder="날짜" value="${esc(dt)}" aria-label="문제집 ${w + 1} ${s + 1}회 날짜" autocomplete="off">
            <button type="button" class="chk no-tap ${done ? 'on' : ''}" data-wb-ok="${w}_${s}" aria-label="문제집 ${w + 1} ${s + 1}회 완료" aria-pressed="${done}">${done ? '✓' : ''}</button>
          </div>
          <input type="text" class="wb-p" data-wb-p="${w}_${s}" placeholder="p. - " value="${esc(pg)}" aria-label="문제집 ${w + 1} ${s + 1}회 페이지" autocomplete="off">
        </div>`;
      }).join('');
      return `<div class="wb-card">
        <input type="text" class="wb-title" data-wb-t="${w}" placeholder="문제집 제목 ${w + 1}" value="${esc(title)}" aria-label="문제집 ${w + 1} 제목" autocomplete="off">
        <div class="wb-checks">${slots}</div>
      </div>`;
    }).join('');

    return `<div class="exam-stack">
      <section class="sheet glass spec" data-sheet="perf">
        <div class="sheet-head">
          <h2 class="sheet-title"><span class="s-ic" aria-hidden="true">✅</span>수행평가</h2>
          <span class="badge">10줄</span>
        </div>
        <table class="tt-table perf-table">
          <thead><tr><th>과목</th><th>내용</th><th>마감일</th><th>완료</th></tr></thead>
          <tbody>${perfRows}</tbody>
        </table>
      </section>
      <section class="sheet glass spec" data-sheet="workbook">
        <div class="sheet-head">
          <h2 class="sheet-title"><span class="s-ic" aria-hidden="true">📖</span>문제집 CHECK</h2>
          <span class="badge">5권 × 8회</span>
        </div>
        ${wbHtml}
      </section>
    </div>`;
  }

  function bindPerf(view) {
    view.querySelectorAll('[data-pf-s]').forEach(i => i.addEventListener('input', () => { lsSet(`sp_pf_s_${i.dataset.pfS}`, i.value); scheduleSummary(); }));
    view.querySelectorAll('[data-pf-c]').forEach(i => i.addEventListener('input', () => { lsSet(`sp_pf_c_${i.dataset.pfC}`, i.value); scheduleSummary(); }));
    view.querySelectorAll('[data-pf-d]').forEach(i => i.addEventListener('input', () => { lsSet(`sp_pf_d_${i.dataset.pfD}`, i.value); scheduleSummary(); }));
    view.querySelectorAll('[data-pf-ok]').forEach(b => {
      const idx = b.dataset.pfOk;
      const key = `sp_pf_ok_${idx}`;
      b.addEventListener('click', () => {
        const on = lsGet(key) !== '1';
        lsSet(key, on ? '1' : '');
        b.classList.toggle('on', on);
        b.textContent = on ? '✓' : '';
        b.setAttribute('aria-pressed', String(on));
        const cont = view.querySelector(`[data-pf-c="${idx}"]`);
        if (cont) cont.classList.toggle('done-text', on);
        if (on) {
          Sound.check();
          pulse(b, 'glow-ok');
          const c = centerOf(b);
          FX.burst(c.x, c.y, { n: 13, power: 0.72 });
        } else Sound.tap();
        updateSummary();
      });
    });

    view.querySelectorAll('[data-wb-t]').forEach(i => i.addEventListener('input', () => lsSet(`sp_wb_t_${i.dataset.wbT}`, i.value)));
    view.querySelectorAll('[data-wb-d]').forEach(i => i.addEventListener('input', () => lsSet(`sp_wb_d_${i.dataset.wbD}`, i.value)));
    view.querySelectorAll('[data-wb-p]').forEach(i => i.addEventListener('input', () => lsSet(`sp_wb_p_${i.dataset.wbP}`, i.value)));
    view.querySelectorAll('[data-wb-ok]').forEach(b => {
      const key = `sp_wb_ok_${b.dataset.wbOk}`;
      b.addEventListener('click', () => {
        const on = lsGet(key) !== '1';
        lsSet(key, on ? '1' : '');
        b.classList.toggle('on', on);
        b.textContent = on ? '✓' : '';
        b.setAttribute('aria-pressed', String(on));
        const slot = b.closest('.wb-slot');
        if (slot) slot.classList.toggle('done', on);
        if (on) {
          Sound.check();
          pulse(b, 'glow-ok');
          const c = centerOf(b);
          FX.burst(c.x, c.y, { n: 11, power: 0.66 });
        } else Sound.tap();
        updateSummary();
      });
    });
  }

  /* =========================================================
     Render
     ========================================================= */
  function render(anim) {
    document.querySelectorAll('.tab-btn').forEach(b => {
      const on = b.dataset.tab === activeTab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
      if (on && anim) centerInScroller(document.getElementById('tabBar'), b);
    });
    const view = document.getElementById('view');
    view.dataset.tab = activeTab;
    if (activeTab === 'daily') { view.innerHTML = renderDaily(); bindDaily(view); }
    else if (activeTab === 'monthly') { view.innerHTML = renderMonthly(); bindMonthly(view); }
    else if (activeTab === 'schedule') { view.innerHTML = renderSchedule(); bindSchedule(view); }
    else if (activeTab === 'exam') { view.innerHTML = renderExam(); bindExam(view); }
    else { view.innerHTML = renderPerf(); bindPerf(view); }

    view.classList.remove('anim-fwd', 'anim-back');
    if (anim) {
      void view.offsetWidth;
      view.classList.add(anim === 'back' ? 'anim-back' : 'anim-fwd');
    }
    autoGrowAll(view);
    updateSummary();

    if (activeTab === 'monthly') {
      requestAnimationFrame(() => {
        const on = view.querySelector('.m-num.on');
        if (on) centerInScroller(view.querySelector('.month-nums'), on);
      });
    }
  }

  /* =========================================================
     Top icons · Theme
     ========================================================= */
  function updateTopIcons() {
    const sb = document.getElementById('soundBtn');
    if (sb) {
      sb.textContent = soundOn ? '🔊' : '🔇';
      sb.setAttribute('aria-pressed', String(soundOn));
      sb.title = soundOn ? '터치음 켜짐 (탭하여 끄기)' : '터치음 꺼짐 (탭하여 켜기)';
    }
    const tb = document.getElementById('themeBtn');
    if (tb) tb.textContent = theme === 'dark' ? '☀️' : '🌙';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === 'dark' ? '#070b16' : '#eef2ff';
  }
  function applyTheme() {
    document.documentElement.dataset.theme = theme;
    updateTopIcons();
  }

  /* =========================================================
     Global events
     ========================================================= */
  function bindGlobal() {
    const $ = id => document.getElementById(id);

    // ripple on any .rip element
    document.addEventListener('pointerdown', e => {
      const el = e.target.closest && e.target.closest('.rip');
      if (!el) return;
      const r = el.getBoundingClientRect();
      const size = Math.max(r.width, r.height) * 1.15;
      const sp = document.createElement('span');
      sp.className = 'ripple';
      sp.style.width = sp.style.height = size + 'px';
      sp.style.left = (e.clientX - r.left - size / 2) + 'px';
      sp.style.top = (e.clientY - r.top - size / 2) + 'px';
      el.appendChild(sp);
      setTimeout(() => { if (sp.parentNode) sp.parentNode.removeChild(sp); }, 620);
    }, { passive: true });

    // generic button tap sound (capture so it fires before re-render)
    document.addEventListener('click', e => {
      const btn = e.target.closest && e.target.closest('button');
      if (!btn) return;
      if (btn.classList.contains('no-tap')) return;
      if (btn.classList.contains('tab-btn')) { Sound.pop(); return; }
      Sound.tap();
    }, true);

    // tabs
    $('tabBar').addEventListener('click', e => {
      const b = e.target.closest('.tab-btn');
      if (!b) return;
      const next = b.dataset.tab;
      if (next === activeTab) return;
      const dir = TAB_ORDER.indexOf(next) > TAB_ORDER.indexOf(activeTab) ? 'fwd' : 'back';
      activeTab = next;
      render(dir);
      try { window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' }); } catch (err) { window.scrollTo(0, 0); }
    });

    // sound toggle
    $('soundBtn').addEventListener('click', () => {
      soundOn = !soundOn;
      lsSet('sp_sound', soundOn ? '1' : '0');
      updateTopIcons();
      if (soundOn) Sound.tap();
      toast(soundOn ? '🔊 터치음 켜짐' : '🔇 터치음 꺼짐');
    });

    // theme toggle
    $('themeBtn').addEventListener('click', () => {
      theme = theme === 'dark' ? 'light' : 'dark';
      lsSet('sp_theme', theme);
      applyTheme();
      toast(theme === 'dark' ? '🌙 다크 모드' : '☀️ 라이트 모드');
    });

    // auto-grow textareas (할 일·과목별 계획·시간표·수행평가·월간 메모)
    $('view').addEventListener('input', e => {
      const t = e.target;
      if (t && t.tagName === 'TEXTAREA' && t.classList.contains('auto')) autoGrow(t);
    });
    window.addEventListener('resize', () => autoGrowAll(document.getElementById('view')));

    // compact topbar on scroll
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const top = document.getElementById('topbar');
        if (top) top.classList.toggle('compact', window.scrollY > 36);
        ticking = false;
      });
    }, { passive: true });
  }

  /* ---------------- Boot ---------------- */
  FX.init();
  applyTheme();
  bindGlobal();
  migrateOldEventLabel();
  migrateKoreaTrip();
  const seededNow = autoSeedIfNeeded();
  render();
  if (seededNow) {
    setTimeout(() => toast('📥 실제 학사·겨울방학 일정을 채워 두었어요'), 350);
  }
})();
