/* ═══════════════════════════════════════════════════════════════════════════
   V99 — 2026-12-06 (pickle-hanbyeol)
   ① 홈 배너 10개 + 카루셀/그리드   ② 신규 기능 10종(#/plus10)
   ③ 그라데이션 UI(html[data-grad]) ④ 터치 UX(리플·탄성·햅틱·스냅)
   · 기존 함수는 읽기만 한다. 새 DOM은 .v99- 접두사만 쓴다.
   · 저장 키는 모두 v6.* (store 헬퍼) — grad·haptic·mask·flash·prep·score·vol·timerSubj·printSubj
   ═══════════════════════════════════════════════════════════════════════════ */

/* ───────────────────────────── 상태 ───────────────────────────── */
const V99_GRADS = { on: '켜짐 · 세 겹', soft: '은은하게', off: '꺼짐 · 단색' };
const V99_GRAD_SEQ = ['on', 'soft', 'off'];
function v99GradOf() { const v = store.get('grad', 'on'); return V99_GRAD_SEQ.includes(v) ? v : 'on'; }
function v99HapticOn() { return store.get('haptic', true) !== false; }
function v99MaskOn() { return store.get('mask', false) === true; }
function v99ApplyChrome() {
  const g = v99GradOf();
  document.documentElement.setAttribute('data-grad', g);
  if (v99MaskOn()) document.documentElement.setAttribute('data-mask', 'on');
  else document.documentElement.removeAttribute('data-mask');
}

const V99_FC = { subj: '전체', i: 0, flip: false };
let V99_TIMER = { subj: store.get('timerSubj', EXAM_SUBJECTS[0]), total: 300, left: 300, running: false, endAt: 0, timer: null, chimed: false };
const V99_NOISE = { ctx: null, nodes: {}, on: false, vol: store.get('vol', { white: 35, brown: 20, rain: 0 }) };
const V99_PAD = { color: '#1f2937', eraser: false };
const V99_SCORE = { v: store.get('score', {}) };
const V99_PRINT = { subj: store.get('printSubj', ORDER[0]) };
const V99_TIMERS = { tl: null };

/* ───────────────────────────── 공통 ───────────────────────────── */
function v99Num(n) { return Number(n || 0).toLocaleString('ko-KR'); }
function v99MinText(ms) {
  const m = Math.max(0, Math.round(ms / 60000));
  if (m <= 0) return '곧';
  const h = Math.floor(m / 60), r = m % 60;
  return h ? `${h}시간 ${r}분` : `${r}분`;
}
function v99Dday() { try { return examInfo().label; } catch (e) { return 'D-1'; } }
/* v131 — 배지도 실제 다음 교시로 만든다('내일 09:10 첫 교시' 고정 금지) */
function v99D1Badge() {
  try {
    const n = (typeof d1Next === 'function') ? d1Next() : null;
    if (!n || !n.slot) return v99Dday() + ' · 시험 종료';
    const t = String(n.slot.time).split(/[–~-]/)[0].trim();
    return v99Dday() + ' · ' + d1RelDay(n.slot.d) + ' ' + t + ' ' + n.slot.p + '교시';
  } catch (e) { return 'D-1 · 실전 센터'; }
}

/* ───────────────────────────── ① 배너 10개 ───────────────────────────── */
function v99BannerData() {
  const d1 = EXAM_DAYS[0];
  const first = d1.slots[0];
  const themes = Object.keys(SKINS).length;
  return [
    {
      id: 'd1', badge: `최종 점검 · ${v99Dday()}`, b: ['#0B3B46', '#0E7490', '#2DD4BF'],
      title: `${v99Dday()} 1교시 ${first.subjs[0]}`,
      desc: `${d1.lab} ${first.time} · ${esc((S[first.subjs[0]] || {}).scope || '시험범위 보드에서 범위·쪽수를 확인하세요.')}`,
      go: '시험범위 보드 →', href: '#/scope', i: '01'
    },
    {
      id: 'phy', badge: '2교시 · 물리학Ⅰ', b: ['#0C2A4A', '#155E75', '#7DD3FC'],
      title: '축전기 · 특수상대성 치트시트',
      desc: `${V7CHEAT.subjects.includes('물리학Ⅰ') ? 'C=Q/V · U=½CV² · 시간 팽창·길이 수축까지 한 페이지' : '치트시트에서 핵심 공식만 모아 봅니다.'}`,
      go: '10분 치트시트 →', href: '#/cheat', i: '02'
    },
    {
      id: 'day2', badge: '2일차 · 12/08 (화)', b: ['#12283A', '#155E75', '#34D399'],
      title: '정치 · 영어Ⅱ 2일차 전략',
      desc: '10:30 정치(법과사회 대체) → 11:50 영어Ⅱ. 두 과목 사이 30분으로 정치 키워드를 마지막 점검.',
      go: '3일 플랜 →', href: '#/d3', i: '03'
    },
    {
      id: 'day3', badge: '3일차 · 12/09 (수)', b: ['#0F3A34', '#0E7490', '#E3B25B'],
      title: '생명과학 · 미적분Ⅰ 마무리',
      desc: '09:10 생명과학 → 10:30 미적분Ⅰ. 남은 회차와 준비도를 보고 마지막 순서를 정합니다.',
      go: '준비도 대시보드 →', href: '#/progress', i: '04'
    },
    {
      id: 'mock', badge: '실전 · OMR 자동 채점', b: ['#1F2A44', '#334155', '#E3B25B'],
      title: `실전 모의고사 ${MOCK_ALL.length}문항 타임어택`,
      desc: `6과목 × 20문항 + 법과사회 40문항. OMR로 풀고 제출하면 문항별 해설과 오답이 남습니다.`,
      go: '모의고사 시작 →', href: '#/practice', i: '05'
    },
    {
      id: 'info8', badge: '시각 복습 · 3D 그림 2장/카드', b: ['#0B2E44', '#0E7490', '#38BDF8'],
      title: `8단 인포그래픽 ${v99Num(IF8_CARDS)}장`,
      desc: `${IF8_LECS}회차 × 8유형(개념·메커니즘·출제 4분면·함정·비교·키워드·풀이·점검). 카드마다 3D 그림이 붙습니다.`,
      go: '8단 인포그래픽 →', href: '#/info8', i: '06'
    },
    {
      id: 'cm', badge: '출제 힌트 · 전사본 전수', b: ['#2A2416', '#4A3A1A', '#E3B25B'],
      title: `선생님 코멘트 ${CM.comments.length}건`,
      desc: '“이거 시험에 낸다”·“안 낸다”·밑줄·별표·감점 신호만 골라 정제문과 원문을 함께 담았습니다.',
      go: '시험 신호 보기 →', href: '#/comments', i: '07'
    },
    {
      id: 'd1x', badge: v99D1Badge(), b: ['#0A3A3F', '#0E7490', '#34D399'],
      title: 'D-1 실전 센터 — 10가지',
      desc: '15분 압축팩 · 실시간 카운트다운 · 함정 모아보기 · 암기 소거 토글 · 스프린트 타이머 · 30초 훑기 · O/X 퀴즈 · 밤/아침 분배.',
      go: '실전 센터 열기 →', href: '#/d1', i: '08'
    },
    {
      id: 'hub', badge: 'NEW · 기능 10종', b: ['#12203A', '#1E3A8A', '#22D3EE'],
      title: '신규 기능 10종 허브',
      desc: '플래시카드 · 5분 타이머 · 백색소음 · 가림막 · 점수 계산기 · 준비물 · 스크래치패드 · 타임라인 · 오답 큐 · 인쇄.',
      go: '허브 열기 →', href: '#/plus10', i: '09'
    },
    {
      id: 'backup', badge: '내 기기에 저장', b: ['#0E1726', '#2B3A4A', '#94A3B8'],
      title: `백업 · 오프라인 · 테마 ${themes}종`,
      desc: '진도·체크·모의 답안은 이 브라우저에 남습니다. 「가」 메뉴에서 글씨·배경·테마를 바꾸고 백업으로 옮기세요.',
      go: '데이터 · 백업 →', href: '#/data', i: '10'
    },
  ];
}
function v99BannerHTML(x, cls) {
  const style = `--b1:${x.b[0]};--b2:${x.b[1]};--b3:${x.b[2]}`;
  return `<a class="v99-bn${cls ? ' ' + cls : ''}" href="${esc(x.href)}"${x.ext ? ' target="_blank" rel="noopener"' : ''} style="${style}" data-v99-bn-id="${x.id}" aria-label="${esc(x.badge)} — ${esc(x.title)}">
      <span>
        <span class="v99-bn-badge">${esc(x.badge)}</span>
        <h3>${x.title}</h3>
        <p>${x.desc}</p>
      </span>
      <span class="v99-bn-go">${esc(x.go)} <i aria-hidden="true">→</i></span>
    </a>`;
}
function v99Banners() {
  const list = v99BannerData();
  return `<section class="v99-banners" aria-label="오늘의 배너 10개">
    <div class="v99-bn-hd">
      <div>
        <span class="v99-kick"><b>${esc(v99Dday())}</b> · 실데이터 연동 배너 10</span>
        <h2>지금 챙길 것만 열 장</h2>
        <p>배너를 옆으로 넘기거나 화살표로 봅니다 · 누르면 그 화면으로 바로 갑니다</p>
      </div>
      <div class="v99-bn-tools">
        <button class="v99-nav" data-v99-bn="prev" aria-label="이전 배너">‹</button>
        <button class="v99-nav" data-v99-bn="next" aria-label="다음 배너">›</button>
        <button class="v99-gridbtn" data-v99-bn="grid" aria-pressed="false" aria-controls="v99BnGrid">전체 10개</button>
      </div>
    </div>
    <div class="v99-bn-strip" id="v99BnStrip" tabindex="0" aria-label="배너 가로 목록 — 좌우로 넘기세요">
      ${list.map(x => v99BannerHTML(x)).join('')}
    </div>
    <div class="v99-bn-grid" id="v99BnGrid" hidden>${list.map(x => v99BannerHTML(x, 'g')).join('')}</div>
    <div class="v99-dots" role="group" aria-label="배너 위치">${list.map((x, i) => `<button class="v99-dot${i === 0 ? ' on' : ''}" data-v99-dot="${i}" aria-label="${i + 1}번째 배너" aria-current="${i === 0 ? 'true' : 'false'}"></button>`).join('')}</div>
  </section>`;
}
function v99BannerScroll(dir) {
  const st = document.getElementById('v99BnStrip');
  if (!st) return;
  const card = st.querySelector('.v99-bn');
  const step = card ? card.getBoundingClientRect().width + 14 : st.clientWidth * .8;
  st.scrollBy({ left: dir * step, behavior: 'smooth' });
}
function v99BannerDots() {
  const st = document.getElementById('v99BnStrip');
  if (!st || st.dataset.v99Bound) return;
  st.dataset.v99Bound = '1';
  const dots = () => Array.from(document.querySelectorAll('[data-v99-dot]'));
  let raf = 0;
  const sync = () => {
    raf = 0;
    const card = st.querySelector('.v99-bn');
    if (!card) return;
    const step = card.getBoundingClientRect().width + 14;
    const i = Math.max(0, Math.min(dots().length - 1, Math.round(st.scrollLeft / step)));
    dots().forEach((d, n) => {
      d.classList.toggle('on', n === i);
      d.setAttribute('aria-current', n === i ? 'true' : 'false');
    });
  };
  st.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(sync); }, { passive: true });
  st.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); v99BannerScroll(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); v99BannerScroll(-1); }
  });
  sync();
}

/* ───────────────────────────── ② 기능 허브 ───────────────────────────── */
function v99Deck() {
  const out = [];
  ORDER.forEach(s => {
    const c = CONCEPT(s);
    if (!c || !Array.isArray(c.concepts)) return;
    c.concepts.forEach((x, i) => out.push({
      id: 'c:' + s + ':' + i, subj: s, kind: '개념',
      front: x.title || (s + ' 핵심 개념'), back: x.summary || (x.paragraphs || [])[0] || '',
    }));
  });
  CM.comments.forEach(c => out.push({
    id: 'k:' + c.id, subj: c.subj, kind: '코멘트',
    front: c.topic || (c.subj + ' 수업 신호'), back: c.clean || c.quote || '',
  }));
  return out;
}
function v99FlashState() {
  const s = store.get('flash', {});
  return { known: Array.isArray(s.known) ? s.known : [], again: Array.isArray(s.again) ? s.again : [] };
}
function v99FlashList() {
  const all = v99Deck();
  return V99_FC.subj === '전체' ? all : all.filter(x => x.subj === V99_FC.subj);
}
function v99FlashCardHTML() {
  const list = v99FlashList();
  if (!list.length) return '<p class="v99-muted">카드가 없습니다.</p>';
  if (V99_FC.i >= list.length) V99_FC.i = 0;
  if (V99_FC.i < 0) V99_FC.i = list.length - 1;
  const c = list[V99_FC.i];
  const st = v99FlashState();
  const known = st.known.includes(c.id);
  return `<div class="v99-fc-wrap">
    <div>
      <button class="v99-fc${V99_FC.flip ? ' on' : ''}" data-v99-flash-nav="flip" aria-label="카드 뒤집기 — 앞면 ${esc(c.front)}">
        <span class="v99-fc-in">
          <span class="v99-face f"><span><span class="q">${esc(c.subj)} · ${esc(c.kind)} · ${V99_FC.i + 1}/${list.length}</span><span class="t">${esc(c.front)}</span></span>
            <span class="f"><span>${known ? '✓ 외운 카드' : '탭해서 답 보기'}</span><span>FRONT</span></span></span>
          <span class="v99-face b"><span><span class="q">정답 · ${esc(c.subj)}</span><span class="t" style="font-size:calc(16px*var(--fscale,1))">${esc(c.front)}</span></span>
            <span class="a">${esc(c.back)}</span>
            <span class="f"><span>${known ? '✓ 외움' : '아직 표시 전'}</span><span>BACK</span></span></span>
        </span>
      </button>
      <div class="v99-row" style="margin-top:12px">
        <button class="v99-btn sm" data-v99-flash-nav="prev">← 이전</button>
        <button class="v99-btn sm" data-v99-flash-nav="flip">뒤집기</button>
        <button class="v99-btn sm" data-v99-flash-mark="again">다시 보기</button>
        <button class="v99-btn sm pri" data-v99-flash-mark="known">외움 ✓</button>
        <button class="v99-btn sm" data-v99-flash-nav="next">다음 →</button>
      </div>
    </div>
    <div class="v99-fc-side">
      <div class="v99-kv"><div><b>${st.known.length}</b><span>외운 카드</span></div><div><b>${list.length}</b><span>현재 묶음</span></div></div>
      <div class="v99-bar"><i style="width:${list.length ? Math.round(st.known.filter(id => list.some(x => x.id === id)).length / list.length * 100) : 0}%"></i></div>
      <div class="v99-fc-state">${['전체', ...ORDER].map(s => `<button class="v99-chip${V99_FC.subj === s ? ' on' : ''}" data-v99-flash-subj="${esc(s)}">${esc(s === '전체' ? s : (SHORT[s] + ' ' + s))}</button>`).join('')}</div>
      <p class="v99-muted">7과목 개념 28장 + 선생님 코멘트 ${CM.comments.length}장. 외움/다시 보기는 이 기기에 저장됩니다.</p>
      <button class="v99-btn sm" data-v99-flash-reset>외움 표시 지우기</button>
    </div>
  </div>`;
}
function v99FlashRender() {
  const host = document.getElementById('v99FcHost');
  if (host) host.innerHTML = v99FlashCardHTML();
}

function v99ClockText(sec) {
  const s = Math.max(0, Math.round(sec));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}
function v99TimerHTML() {
  const t = V99_TIMER;
  const left = t.running ? Math.max(0, (t.endAt - Date.now()) / 1000) : t.left;
  return `<div class="v99-timer">
    <div class="v99-clock${t.running && left <= 30 ? ' warn' : ''}${!t.running && t.left === 0 ? ' done' : ''}" id="v99Clock">${v99ClockText(left)}</div>
    <div style="flex:1 1 240px;min-width:0">
      <div class="v99-row">
        <select class="v99-sel" data-v99-timer-subj aria-label="과목">${ORDER.filter(s => EXAM_SUBJECTS.includes(s)).map(s => `<option value="${esc(s)}"${t.subj === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>
        ${[5, 10, 25].map(m => `<button class="v99-btn sm${t.total === m * 60 ? ' on' : ''}" data-v99-timer-set="${m}">${m}분</button>`).join('')}
      </div>
      <div class="v99-row" style="margin-top:9px">
        <button class="v99-btn pri" data-v99-timer="start" id="v99TimerBtn">${t.running ? '일시정지' : '시작'}</button>
        <button class="v99-btn" data-v99-timer="reset">처음으로</button>
        <span class="v99-muted" id="v99TimerNote">${t.running ? '남은 시간이 끝나면 차임벨이 울립니다' : '시작을 누르면 카운트다운 · 완료 시 Web Audio 차임벨'}</span>
      </div>
    </div>
  </div>`;
}
function v99TimerRender() { const host = document.getElementById('v99TimerHost'); if (host) host.innerHTML = v99TimerHTML(); }
function v99AudioCtx() {
  try {
    if (!V99_NOISE.ctx) V99_NOISE.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (V99_NOISE.ctx.state === 'suspended') V99_NOISE.ctx.resume();
    return V99_NOISE.ctx;
  } catch (e) { return null; }
}
function v99Chime() {
  const c = v99AudioCtx(); if (!c) return;
  [0, .24].forEach((d, i) => {
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = i ? 1318.5 : 880;
    const t0 = c.currentTime + d;
    g.gain.setValueAtTime(.0001, t0);
    g.gain.exponentialRampToValueAtTime(.24, t0 + .02);
    g.gain.exponentialRampToValueAtTime(.0001, t0 + .55);
    o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + .6);
  });
}
function v99TimerStart() {
  const t = V99_TIMER;
  if (t.running) { t.left = Math.max(0, (t.endAt - Date.now()) / 1000); t.running = false; clearInterval(t.timer); t.timer = null; v99TimerRender(); return; }
  if (t.left <= 0 || t.left > t.total) t.left = t.total;
  t.endAt = Date.now() + t.left * 1000;
  t.running = true; t.chimed = false;
  clearInterval(t.timer);
  t.timer = setInterval(() => {
    const left = Math.max(0, (t.endAt - Date.now()) / 1000);
    const clock = document.getElementById('v99Clock');
    if (clock) {
      clock.textContent = v99ClockText(left);
      clock.classList.toggle('warn', left <= 30 && left > 0);
      clock.classList.toggle('done', left <= 0);
    }
    if (left <= 0 && !t.chimed) {
      t.chimed = true; t.running = false; t.left = 0;
      clearInterval(t.timer); t.timer = null;
      v99Chime();
      const btn = document.getElementById('v99TimerBtn'); if (btn) btn.textContent = '시작';
      const note = document.getElementById('v99TimerNote');
      if (note) note.textContent = t.subj + ' ' + (t.total / 60) + '분 완료 — 차임벨이 울렸습니다. 다음 과목을 골라 시작하세요.';
      try { if (navigator.vibrate) navigator.vibrate([30, 60, 30]); } catch (e) { }
    }
  }, 250);
  v99TimerRender();
}

function v99NoiseChannelNodes(c) {
  const len = Math.floor(c.sampleRate * 4);
  const white = c.createBuffer(1, len, c.sampleRate);
  const wd = white.getChannelData(0);
  for (let i = 0; i < len; i++) wd[i] = Math.random() * 2 - 1;
  const brown = c.createBuffer(1, len, c.sampleRate);
  const bd = brown.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + .02 * w) / 1.02; bd[i] = last * 3.2; }
  return { white, brown };
}
function v99NoiseStart() {
  const c = v99AudioCtx(); if (!c) return false;
  if (V99_NOISE.on) return true;
  const bufs = v99NoiseChannelNodes(c);
  const master = c.createGain(); master.gain.value = .9; master.connect(c.destination);
  V99_NOISE.nodes = { master, ch: {} };
  const mk = (kind) => {
    const src = c.createBufferSource();
    src.buffer = kind === 'brown' ? bufs.brown : bufs.white;
    src.loop = true;
    let node = src;
    if (kind === 'rain') {
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900; hp.Q.value = .6;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7200;
      src.connect(hp); hp.connect(lp); node = lp;
    }
    if (kind === 'brown') {
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1200;
      src.connect(lp); node = lp;
    }
    const g = c.createGain();
    g.gain.value = (Number(V99_NOISE.vol[kind]) || 0) / 100;
    node.connect(g); g.connect(master);
    src.start();
    return { src, gain: g };
  };
  ['white', 'brown', 'rain'].forEach(k => { V99_NOISE.nodes.ch[k] = mk(k); });
  V99_NOISE.on = true;
  return true;
}
function v99NoiseStop() {
  if (!V99_NOISE.on) return;
  Object.values(V99_NOISE.nodes.ch || {}).forEach(n => { try { n.src.stop(); } catch (e) { } });
  try { V99_NOISE.nodes.master.disconnect(); } catch (e) { }
  V99_NOISE.nodes = {}; V99_NOISE.on = false;
}
function v99NoiseRender() {
  const host = document.getElementById('v99NoiseHost');
  if (!host) return;
  const btn = document.getElementById('v99NoiseBtn');
  const st = document.getElementById('v99NoiseState');
  host.querySelectorAll('[data-v99-vol]').forEach(inp => {
    const k = inp.getAttribute('data-v99-vol');
    const v = Number(V99_NOISE.vol[k]) || 0;
    inp.value = v;
    const lab = host.querySelector('[data-v99-vol-l="' + k + '"]');
    if (lab) lab.textContent = v + '%';
    const bar = host.querySelector('[data-v99-vol-b="' + k + '"] i');
    if (bar) bar.style.width = v + '%';
    const node = V99_NOISE.nodes.ch && V99_NOISE.nodes.ch[k];
    if (node) node.gain.gain.value = v / 100;
  });
  if (btn) btn.textContent = V99_NOISE.on ? '■ 멈춤' : '▶ 재생';
  if (st) st.textContent = V99_NOISE.on ? '재생 중 · 기기 볼륨을 함께 조절하세요' : '정지 · 재생을 누르면 Web Audio로 합성합니다';
}
function v99NoisePanel() {
  const rows = [['white', '화이트노이즈', '모든 주파수를 고르게 — 집중·차폐'], ['brown', '브라운노이즈', '낮은 주파수 위주 — 깊은 집중·수면'], ['rain', '빗소리', '고역을 다듬은 노이즈 — 창밖의 비']];
  return `<div class="v99-noise" id="v99NoiseHost">
    ${rows.map(([k, t, d]) => `<div class="v99-nch"><h4>${t}</h4>
      <div class="v99-bar"><i data-v99-vol-b="${k}" style="width:${Number(V99_NOISE.vol[k]) || 0}%"></i></div>
      <input type="range" min="0" max="100" step="1" value="${Number(V99_NOISE.vol[k]) || 0}" data-v99-vol="${k}" aria-label="${t} 볼륨">
      <span class="v99-muted"><span>${d}</span><b data-v99-vol-l="${k}">${Number(V99_NOISE.vol[k]) || 0}%</b></span></div>`).join('')}
  </div>
  <div class="v99-row" style="margin-top:12px">
    <button class="v99-btn pri" data-v99-noise="toggle" id="v99NoiseBtn">${V99_NOISE.on ? '■ 멈춤' : '▶ 재생'}</button>
    <span class="v99-muted" id="v99NoiseState">${V99_NOISE.on ? '재생 중 · 기기 볼륨을 함께 조절하세요' : '정지 · 재생을 누르면 Web Audio로 합성합니다'}</span>
  </div>`;
}

function v99MaskPanel() {
  const demo = [];
  ORDER.forEach(s => {
    const it = (V7CHEAT.items || {})[s];
    if (!it) return;
    (it.numbers || []).slice(0, 2).forEach(n => demo.push([s, n]));
  });
  const cms = CM.comments.filter(c => c.type === 'trap' || c.type === 'exam').slice(0, 8);
  return `<div class="v99-row" style="margin-bottom:12px">
      <button class="v99-btn ${v99MaskOn() ? 'pri' : ''}" data-v99-mask-toggle aria-pressed="${v99MaskOn()}">${v99MaskOn() ? '가림막 켜짐' : '가림막 꺼짐'}</button>
      <span class="v99-muted">켜면 아래 정답과 <b>치트시트·코멘트 화면</b>의 핵심 문장이 흐려집니다. 한 번 누르면 살짝, 다시 누르면 또렷하게.</span>
    </div>
    <div class="v99-maskdemo">
      ${demo.slice(0, 10).map(([s, t]) => `<div class="v99-qr"><b>${esc(s)}</b><span class="v99-blur">${esc(t)}</span></div>`).join('')}
    </div>
    <div class="v99-maskdemo" style="margin-top:14px">
      ${cms.map(c => `<div class="v99-qr"><b>${esc(SHORT[c.subj] || c.subj)} ${esc(c.topic || '')}</b><span class="v99-blur">${esc(c.clean || '')}</span></div>`).join('')}
    </div>`;
}

function v99GradeOf(v) {
  const cuts = [90, 80, 70, 60, 50, 40, 30, 20, 10];
  for (let i = 0; i < cuts.length; i++) if (v >= cuts[i]) return i + 1;
  return 9;
}
function v99ScoreRows() {
  if (typeof v107ScoreHTML === 'function') return v107ScoreHTML();
  const subs = ORDER.filter(s => EXAM_SUBJECTS.includes(s));
  const vals = subs.map(s => Number(V99_SCORE.v[s]));
  const valid = vals.filter(v => !Number.isNaN(v));
  const total = valid.reduce((a, b) => a + b, 0);
  const avg = valid.length ? total / valid.length : 0;
  return `<div class="v99-srows">${subs.map((s, i) => {
    const v = V99_SCORE.v[s];
    const num = Number(v);
    return `<div class="v99-srow"><b>${esc(s)}</b>
      <input class="v99-in" type="number" min="0" max="100" step="0.1" inputmode="decimal" value="${v == null || v === '' ? '' : esc(v)}" data-v99-score="${esc(s)}" placeholder="0~100" aria-label="${esc(s)} 목표 점수">
      <span>${Number.isNaN(num) || v === '' || v == null ? '—' : (v99GradeOf(num) + '등급')}</span></div>`;
  }).join('')}</div>
  <div class="v99-sres">
    <div class="v99-kv">
      <div><b>${valid.length ? total.toFixed(1) : '—'}</b><span>총점 / ${subs.length * 100}</span></div>
      <div><b>${valid.length ? avg.toFixed(1) : '—'}</b><span>평균</span></div>
      <div><b>${valid.length ? (avg * 5).toFixed(0) : '—'}</b><span>평균 ×5 (500점 환산)</span></div>
    </div>
    <div class="v99-row"><span class="v99-grade">${valid.length ? v99GradeOf(avg) : '–'}</span><span class="v99-muted">평균 기준<br>예상 등급</span></div>
    <p class="v99-muted">등급 컷은 학교의 성적 산출식이 공개되지 않아 <b>10점 간격(90·80·70…)</b>으로 가정한 시뮬레이션입니다. 실제 등급과 다를 수 있습니다.</p>
  </div>`;
}
function v99ScoreHost() {
  const host = document.getElementById('v99ScoreHost');
  if (host) host.innerHTML = v99ScoreRows();
}

const V99_PREP_ITEMS = [
  ['수험표', 'must'], ['신분증(학생증)', 'must'], ['컴퓨터용 사인펜', 'must'], ['연필·샤프', 'must'],
  ['지우개', 'must'], ['투명 필통', 'must'], ['아날로그 시계', 'must'], ['물(투명 병)', 'must'],
  ['휴대전화', 'ban'], ['스마트워치', 'ban'], ['무선이어폰', 'ban'], ['전자사전·MP3', 'ban'],
];
function v99PrepState() { const v = store.get('prep', {}); return v && typeof v === 'object' ? v : {}; }
function v99PrepPanel() {
  const st = v99PrepState();
  const must = V99_PREP_ITEMS.filter(x => x[1] === 'must');
  const ban = V99_PREP_ITEMS.filter(x => x[1] === 'ban');
  const done = V99_PREP_ITEMS.filter(x => st[x[0]]).length;
  const chk = (k, label) => `<label class="v99-chk${st[k] ? ' done' : ''}"><input type="checkbox" data-v99-prep="${esc(k)}"${st[k] ? ' checked' : ''}><span>${esc(label)}</span></label>`;
  return `<div class="v99-row" style="margin-bottom:10px">
      <div class="v99-bar" style="flex:1 1 220px"><i style="width:${Math.round(done / V99_PREP_ITEMS.length * 100)}%"></i></div>
      <b class="v99-muted" id="v99PrepCount">${done} / ${V99_PREP_ITEMS.length} 확인</b>
    </div>
    <div class="v99-prep">
      <div class="v99-prepbox"><h4>챙길 것</h4>${must.map(([k]) => chk(k, k)).join('')}</div>
      <div class="v99-prepbox bad"><h4>두고 갈 것 · 가지면 안 되는 것</h4>${ban.map(([k]) => chk(k, k)).join('')}<p class="v99-muted" style="margin:6px 0 0">체크는 “가지고 있지 않음”을 확인한 표시입니다.</p></div>
    </div>`;
}

function v99PadPanel() {
  return `<div class="v99-pad" id="v99PadWrap"><canvas id="v99Pad" aria-label="손글씨 연습장 — 터치나 마우스로 씁니다"></canvas></div>
    <div class="v99-pad-tools">
      ${[['#1f2937', '검정'], ['#1d4ed8', '파랑'], ['#be123c', '빨강']].map(([c, l]) => `<button class="v99-sw${V99_PAD.color === c && !V99_PAD.eraser ? ' on' : ''}" data-v99-pen="${c}" style="background:${c}" aria-label="${l} 펜"></button>`).join('')}
      <button class="v99-btn sm${V99_PAD.eraser ? ' on' : ''}" data-v99-pad="eraser">지우개</button>
      <button class="v99-btn sm" data-v99-pad="clear">전체 지우기</button>
      <span class="v99-muted">답을 가리고 직접 써 보세요 · 저장되지는 않습니다</span>
    </div>`;
}
function v99PadInit() {
  const cv = document.getElementById('v99Pad');
  if (!cv || cv.dataset.v99Init) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = cv.clientWidth || 600, h = 280;
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  cv.dataset.v99Init = '1';
  let drawing = false, lx = 0, ly = 0;
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault(); drawing = true;
    try { cv.setPointerCapture(e.pointerId); } catch (err) { }
    [lx, ly] = pos(e);
    ctx.globalCompositeOperation = V99_PAD.eraser ? 'destination-out' : 'source-over';
    ctx.strokeStyle = V99_PAD.color; ctx.lineWidth = V99_PAD.eraser ? 20 : 3;
    ctx.beginPath(); ctx.arc(lx, ly, ctx.lineWidth / 2, 0, Math.PI * 2); ctx.fillStyle = V99_PAD.color;
    ctx.globalCompositeOperation = V99_PAD.eraser ? 'destination-out' : 'source-over';
    ctx.fill();
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    const [x, y] = pos(e);
    ctx.globalCompositeOperation = V99_PAD.eraser ? 'destination-out' : 'source-over';
    ctx.strokeStyle = V99_PAD.color; ctx.lineWidth = V99_PAD.eraser ? 20 : 3;
    ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(x, y); ctx.stroke();
    lx = x; ly = y;
  });
  const stop = () => { drawing = false; };
  cv.addEventListener('pointerup', stop); cv.addEventListener('pointercancel', stop); cv.addEventListener('pointerleave', stop);
  cv.v99Ctx = ctx;
}

function v99TlRows() {
  const now = Date.now();
  let next = null;
  const days = EXAM_DAYS.map(day => {
    const rows = day.slots.map(sl => {
      const [a, b] = String(sl.time).split(/[–~-]/).map(t => t.trim());
      const start = new Date(day.d + 'T' + a + ':00').getTime();
      const end = new Date(day.d + 'T' + b + ':00').getTime();
      const state = now > end ? 'past' : (now >= start ? 'now' : 'next');
      if (!next && now < start) next = { start, subj: sl.subjs[0], day: day.lab };
      const stText = now > end ? '지남' : now >= start ? '진행 중' : v99MinText(start - now) + ' 후';
      return `<div class="v99-tl-row ${state}" data-v99-slot data-start="${start}" data-end="${end}">
        <span class="p">${sl.p}교시</span><span class="tm">${esc(sl.time)}</span>
        <span class="sb"><b>${esc(sl.subjs.join(' · '))}</b>${sl.alt ? ` <span class="v99-muted">(${esc(sl.alt)} 대체)</span>` : ''}</span>
        <span class="st">${stText}</span></div>`;
    }).join('');
    return `<div class="v99-tl-day"><h4><span>${esc(day.lab)} · ${esc(day.note)}</span><span>${esc(day.slots.map(s => s.subjs[0]).join(' · '))}</span></h4>${rows}</div>`;
  }).join('');
  return { html: days, next };
}
function v99TlPanel() {
  const { html } = v99TlRows();
  return `<div class="v99-tl-now"><div><b id="v99TlHead">시험 3일 타임라인</b><div class="v99-muted" id="v99TlSub">각 교시 시작·종료는 학교 시간표 원문 기준입니다. 입실은 시작 20분 전을 가정합니다.</div></div>
    <div class="cd" id="v99TlCd">—</div></div>
    <div class="v99-tl">${html}</div>`;
}
function v99TlTick() {
  const cd = document.getElementById('v99TlCd');
  const head = document.getElementById('v99TlHead');
  if (!cd || !head) return;
  const now = Date.now();
  let next = null, live = null;
  document.querySelectorAll('[data-v99-slot]').forEach(row => {
    const s = +row.dataset.start, e = +row.dataset.end;
    const st = row.querySelector('.st');
    if (now > e) { row.classList.add('past'); row.classList.remove('now'); if (st) st.textContent = '지남'; }
    else if (now >= s) { row.classList.add('now'); row.classList.remove('past'); if (st) st.textContent = '진행 중'; live = { s, e }; }
    else { row.classList.remove('now', 'past'); if (st) st.textContent = v99MinText(s - now) + ' 후'; if (!next) next = { s }; }
  });
  const d = new Date();
  if (live) { head.textContent = '지금 시험 중'; cd.textContent = '종료까지 ' + v99ClockText((live.e - now) / 1000); }
  else if (next) {
    head.textContent = '다음 교시까지';
    const ms = next.s - now;
    cd.textContent = (ms > 86400000 ? 'D-' + Math.ceil(ms / 86400000) + ' · ' : '') + v99MinText(ms);
  } else { head.textContent = '시험이 끝났습니다'; cd.textContent = '수고했어요'; }
  const m = document.getElementById('v99TlSub');
  if (m && !m.dataset.fixed) { m.dataset.fixed = '1'; }
}

function v99QueueData() {
  const out = [];
  Object.keys(MOCK_BY).forEach(subj => {
    const saved = mockSaved(subj);
    if (!saved) return;
    const items = MOCK_BY[subj] || [];
    const ans = saved.answers || {};
    Object.keys(ans).forEach(k => {
      const q = items[Number(k)];
      if (q && ans[k] !== q.a) out.push({ subj, i: Number(k), q, reason: '오답' });
    });
    if (Array.isArray(saved.flags)) saved.flags.forEach(k => {
      const q = items[Number(k)];
      if (q && !out.some(x => x.subj === subj && x.i === Number(k))) out.push({ subj, i: Number(k), q, reason: '별표' });
    });
  });
  return out;
}
function v99QueuePanel() {
  const qs = v99QueueData();
  const groups = Object.keys(MOCK_BY).map(subj => {
    const saved = mockSaved(subj);
    if (!saved) return '';
    const items = MOCK_BY[subj] || [];
    const ans = saved.answers || {};
    let wrong = 0, star = 0;
    Object.keys(ans).forEach(k => { const q = items[Number(k)]; if (q && ans[k] !== q.a) wrong++; });
    star = (saved.flags || []).length;
    return `<span class="v99-chip">${esc(subj)} <b>${wrong}오답${star ? ' · ' + star + '별표' : ''}</b></span>`;
  }).join('');
  if (!qs.length) {
    return `<div class="v99-qsum" style="margin-bottom:10px">${groups || '<span class="v99-muted">아직 저장된 모의고사 답안이 없습니다.</span>'}</div>
      <p class="v99-muted">모의고사를 풀면 틀린 문항과 별표 문항이 기기에 저장되고, 여기에 자동으로 모입니다.</p>
      <a class="v99-btn pri sm" href="#/practice">실전 ${MOCK_ALL.length}문항 풀러 가기</a>`;
  }
  const keys = ['①', '②', '③', '④', '⑤'];
  return `<div class="v99-qsum" style="margin-bottom:10px">${groups}</div>
    <div class="v99-queue">${qs.slice(0, 60).map((x, n) => `<details class="v99-qitem"><summary><span class="no">${n + 1}</span>
      <span><b>${esc(x.subj)} ${x.i + 1}번</b> · ${esc(String(x.q.q || x.q.question || '').slice(0, 70))}${String(x.q.q || x.q.question || '').length > 70 ? '…' : ''}
      <span class="${x.reason === '별표' ? 'v99-star' : ''}">${x.reason === '별표' ? '★ 별표' : '✗ 오답'}</span></span></summary>
      <div class="bd"><p style="margin:0 0 6px">${esc(x.q.q || x.q.question || '')}</p>
      <ol class="opts">${(x.q.opts || x.q.options || []).map((o, oi) => `<li class="${oi === Number(x.q.a) ? 'a' : ''}">${keys[oi] || ''} ${esc(o)}</li>`).join('')}</ol>
      <p style="margin:6px 0 0">정답 <span class="ok">${keys[Number(x.q.a)] || esc(x.q.a)}</span>${x.q.why ? ' · ' + esc(x.q.why) : (x.q.ex ? ' · ' + esc(x.q.ex) : '')}</p></div></details>`).join('')}</div>
    ${qs.length > 60 ? `<p class="v99-muted">60문항까지 표시 — 전체 ${qs.length}문항</p>` : ''}`;
}

function v99PrintSheet(subj) {
  const it = (V7CHEAT.items || {})[subj] || { secs: [], numbers: [], traps: [] };
  const cms = CM.comments.filter(c => c.subj === subj).slice(0, 8);
  return `<div class="v99-print-sheet">
    <h1>${esc(subj)} 1페이지 압축</h1>
    <p class="sub">태인고 2학년 2학기 2차고사 · ${esc(v99Dday())} · 치트시트 + 선생님 코멘트 · ${new Date().toLocaleDateString('ko-KR')}</p>
    <p class="sub">시험범위: ${esc(it.scope || (S[subj] || {}).scope || '시험범위 데이터 없음')}</p>
    ${(it.secs || []).map(sec => `<h2>${esc(sec.t)}</h2><table>${(sec.rows || []).map(r => `<tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td></tr>`).join('')}</table>`).join('')}
    ${(it.numbers || []).length ? `<h2>숫자·공식</h2><ul>${it.numbers.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${(it.traps || []).length ? `<h2>함정 포인트</h2><ul>${it.traps.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${cms.length ? `<h2>선생님 코멘트</h2><ul>${cms.map(c => `<li>${esc(c.clean || c.quote || '')}</li>`).join('')}</ul>` : ''}
    <p class="foot">학생이 만든 학습 도구 · 학교 공식 발행물 아님 · ${esc(v99Dday())} 저장</p>
  </div>`;
}
function v99PrintHost() {
  const host = document.getElementById('v99PrintHost');
  if (host) host.innerHTML = v99PrintSheet(V99_PRINT.subj);
}

function v99View(h) { if (h && h.indexOf('#/plus10') === 0 && typeof v108Hub === 'function') return v108Hub(); return (h && h.indexOf('#/plus10') === 0) ? v99HubView(h) : ''; }

function v99HubView(h) {
  const deck = v99Deck();
  const st = v99FlashState();
  const prep = Object.keys(v99PrepState()).length;
  const qn = v99QueueData().length;
  const feats = [
    ['flash', '암기 플래시카드', '7과목 핵심 개념 28장 + 선생님 코멘트 200장을 앞/뒤로 넘깁니다. 외움·다시 보기 표시는 기기에 저장.', () => `<div id="v99FcHost">${v99FlashCardHTML()}</div>`],
    ['timer', '과목별 5분 벼락치기 타이머', '과목을 고르고 5·10·25분을 카운트다운. 끝나면 Web Audio 차임벨과 짧은 진동으로 알립니다.', () => `<div id="v99TimerHost">${v99TimerHTML()}</div>`],
    ['noise', '집중 백색소음 믹서', '외부 음원 없이 Web Audio로 화이트·브라운·빗소리를 실시간 합성하고 채널별 볼륨을 섞습니다.', v99NoisePanel],
    ['mask', '암기 가림막(블러) 모드', '치트시트 숫자·코멘트 정답을 흐리게 두고 탭해서 확인합니다. 앱의 치트시트·코멘트 화면에도 적용됩니다.', () => `<div id="v99MaskToggleHost">${v99MaskPanel()}</div>`],
    ['score', '목표 점수·등급 계산기', '응시 6과목 목표 점수를 넣으면 총점·평균·과목별 등급을 계산합니다. 등급 컷은 가정값임을 표시합니다.', () => `<div class="v99-score" id="v99ScoreHost">${v99ScoreRows()}</div>`],
    ['prep', '시험장 준비물 체크리스트', '수험표·신분증·사인펜·아날로그 시계와 반입금지 전자기기를 한 화면에서 확인합니다.', v99PrepPanel],
    ['pad', '손글씨 암기 스크래치패드', '터치·마우스로 직접 써 보는 연습장. 펜 3색·지우개·전체 지우기를 지원합니다.', v99PadPanel],
    ['tl', '시험 3일 타임라인 카운트다운', '12/07·08·09 각 교시의 시작·종료를 실시간으로 계산해 다음 교시까지 남은 시간을 보여 줍니다.', v99TlPanel],
    ['queue', '원클릭 오답·별표 복습 큐', '모의고사에서 틀렸거나 별표한 문항만 모아 연속 복습합니다. 저장된 답안에서 자동으로 만듭니다.', v99QueuePanel],
    ['print', '1페이지 압축 인쇄 · PDF', '지금 과목의 치트시트·코멘트를 인쇄용 한 페이지로 정리합니다. 인쇄 대화상자에서 PDF로 저장할 수 있습니다.', () => `<div class="v99-print-actions">
        <select class="v99-sel" data-v99-print-subj aria-label="인쇄 과목">${ORDER.map(s => `<option value="${esc(s)}"${V99_PRINT.subj === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>
        <button class="v99-btn pri sm" data-v99-print>인쇄 · PDF 저장</button>
        <span class="v99-muted">A4 세로 기준 · 화면의 머리글·탭바는 인쇄에서 빠집니다</span>
      </div><div id="v99PrintHost">${v99PrintSheet(V99_PRINT.subj)}</div>`],
  ];
  return `${chrome('#/plus10')}
    <main class="wrap">
      <section class="v99-vhead">
        <span class="eyebrow">v99 · 새 기능 10종</span>
        <h1>시험 전에 <em>바로 쓰는</em> 도구 열 가지</h1>
        <p>배너에서 넘어온 화면입니다. 왼쪽 목록에서 기능을 고르면 그 자리로 이동합니다. 모든 값은 이 브라우저(localStorage)에 저장되고, 외부 음원·서버 없이 동작합니다.</p>
        <div class="v99-vstats">
          <span class="v99-vstat"><b>10</b> 기능</span>
          <span class="v99-vstat"><b>${v99Num(deck.length)}</b> 플래시카드</span>
          <span class="v99-vstat"><b>${st.known.length}</b> 외움</span>
          <span class="v99-vstat"><b>${prep}</b> 준비물 확인</span>
          <span class="v99-vstat"><b>${qn}</b> 오답·별표</span>
          <span class="v99-vstat"><b>${esc(v99Dday())}</b></span>
        </div>
      </section>
      <nav class="v99-fnav" aria-label="기능 바로가기">${feats.map((f, i) => `<a href="#/plus10/${f[0]}"><b>${String(i + 1).padStart(2, '0')}</b>${esc(f[1])}</a>`).join('')}</nav>
      <div class="v99-feats">
        ${feats.map((f, i) => `<article class="v99-feat" id="v99-f-${f[0]}">
          <div class="v99-feat-hd"><div class="v99-num">${String(i + 1).padStart(2, '0')}</div>
            <div class="v99-fh"><h2>${esc(f[1])}</h2><p>${esc(f[2])}</p></div>
            <span class="v99-tagline">저장됨 · localStorage</span></div>
          ${f[3]()}
        </article>`).join('')}
      </div>
    </main>${footer()}`;
}

/* ───────────────────────────── 「가」 메뉴 추가 ───────────────────────────── */
function v99MenuExtra() {
  return `<div class="skinmenu-sep" aria-hidden="true"></div>
    <div class="v95-vm-h">그라데이션 · 터치</div>
    <button data-v99-grad aria-pressed="${v99GradOf() !== 'off'}"><span class="sw v99-sw-g"></span><span>그라데이션 UI<small data-v99-grad-l>지금: ${V99_GRADS[v99GradOf()]}</small></span></button>
    <button data-v99-haptic aria-pressed="${v99HapticOn()}"><span class="sw v99-sw-h"></span><span>촉각 진동<small data-v99-haptic-l>지금: ${v99HapticOn() ? '켜짐 — 누를 때 8ms' : '꺼짐'}</small></span></button>
    <button data-v99-mask-toggle aria-pressed="${v99MaskOn()}"><span class="sw v99-sw-k"></span><span>암기 가림막<small data-v99-mask-l>지금: ${v99MaskOn() ? '켜짐 — 정답 흐림' : '꺼짐'}</small></span></button>`;
}
function v99MenuSync() {
  const menu = document.querySelector('.v95vmenu');
  if (!menu) return;
  if (!menu.querySelector('[data-v99-grad]')) menu.insertAdjacentHTML('beforeend', v99MenuExtra());
  const g = menu.querySelector('[data-v99-grad]'), gl = menu.querySelector('[data-v99-grad-l]');
  if (g) { g.setAttribute('aria-pressed', v99GradOf() !== 'off'); if (gl) gl.textContent = '지금: ' + V99_GRADS[v99GradOf()]; }
  const h = menu.querySelector('[data-v99-haptic]'), hl = menu.querySelector('[data-v99-haptic-l]');
  if (h) { h.setAttribute('aria-pressed', v99HapticOn()); if (hl) hl.textContent = '지금: ' + (v99HapticOn() ? '켜짐 — 누를 때 8ms' : '꺼짐'); }
  const m = menu.querySelector('[data-v99-mask-toggle]'), ml = menu.querySelector('[data-v99-mask-l]');
  if (m) { m.setAttribute('aria-pressed', v99MaskOn()); if (ml) ml.textContent = '지금: ' + (v99MaskOn() ? '켜짐 — 정답 흐림' : '꺼짐'); }
}

/* ───────────────────────────── ④ 리플·햅틱 ───────────────────────────── */
document.addEventListener('pointerdown', (e) => {
  const t = e.target;
  if (!t || !t.closest) return;
  const el = t.closest('button,a,.tool,.chip,.subj-card,.v99-bn,.v99-fc,.v99-tool,.cm-card,.v99-sw,.v99-nav,.v99-dot');
  if (!el || el.disabled) return;
  if (v99HapticOn() && navigator.vibrate) { try { navigator.vibrate(8); } catch (err) { } }
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = el.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const d = Math.round(Math.max(r.width, r.height) * 2.1);
  const sp = document.createElement('span');
  sp.className = 'v99-ripple';
  sp.setAttribute('aria-hidden', 'true');
  sp.style.width = sp.style.height = d + 'px';
  sp.style.left = (e.clientX - r.left) + 'px';
  sp.style.top = (e.clientY - r.top) + 'px';
  el.classList.add('v99-rip');
  el.appendChild(sp);
  setTimeout(() => { if (sp.parentNode) sp.parentNode.removeChild(sp); }, 660);
}, { passive: true });

/* ───────────────────────────── 클릭 위임 ───────────────────────────── */
document.addEventListener('click', (e) => {
  const t = e.target;
  if (!t || !t.closest) return;
  const click = (sel) => t.closest(sel);

  const bn = click('[data-v99-bn]');
  if (bn) {
    e.preventDefault();
    const v = bn.getAttribute('data-v99-bn');
    if (v === 'prev' || v === 'next') v99BannerScroll(v === 'next' ? 1 : -1);
    if (v === 'grid') {
      const g = document.getElementById('v99BnGrid'), st = document.getElementById('v99BnStrip');
      const on = bn.getAttribute('aria-pressed') !== 'true';
      bn.setAttribute('aria-pressed', on);
      bn.textContent = on ? '접어 두기' : '전체 10개';
      if (g) g.hidden = !on;
      if (st) st.hidden = on;
      if (on && g) g.scrollIntoView({ block: 'nearest' });
    }
    return;
  }
  const dot = click('[data-v99-dot]');
  if (dot) {
    e.preventDefault();
    const st = document.getElementById('v99BnStrip');
    if (st) {
      const card = st.querySelector('.v99-bn');
      const step = card ? card.getBoundingClientRect().width + 14 : st.clientWidth * .8;
      st.scrollTo({ left: step * Number(dot.getAttribute('data-v99-dot')), behavior: 'smooth' });
    }
    return;
  }

  const grad = click('[data-v99-grad]');
  if (grad) {
    e.preventDefault();
    const cur = v99GradOf();
    const next = V99_GRAD_SEQ[(V99_GRAD_SEQ.indexOf(cur) + 1) % V99_GRAD_SEQ.length];
    store.set('grad', next);
    v99ApplyChrome(); v99MenuSync();
    return;
  }
  const hap = click('[data-v99-haptic]');
  if (hap) {
    e.preventDefault();
    const v = !v99HapticOn();
    store.set('haptic', v);
    v99MenuSync();
    if (v && navigator.vibrate) { try { navigator.vibrate(8); } catch (err) { } }
    return;
  }
  if (click('[data-v99-mask-toggle]')) {
    e.preventDefault();
    store.set('mask', !v99MaskOn());
    v99ApplyChrome(); v99MenuSync();
    const host = document.getElementById('v99MaskToggleHost');
    if (host) host.innerHTML = v99MaskPanel();
    return;
  }
  const blur = click('.v99-blur');
  if (blur && v99MaskOn()) { blur.classList.toggle('peek'); return; }

  /* 플래시카드 */
  const fsub = click('[data-v99-flash-subj]');
  if (fsub) {
    V99_FC.subj = fsub.getAttribute('data-v99-flash-subj'); V99_FC.i = 0; V99_FC.flip = false;
    v99FlashRender(); return;
  }
  const fnav = click('[data-v99-flash-nav]');
  if (fnav) {
    const v = fnav.getAttribute('data-v99-flash-nav');
    const list = v99FlashList();
    if (v === 'flip') V99_FC.flip = !V99_FC.flip;
    if (v === 'prev') { V99_FC.i = (V99_FC.i - 1 + list.length) % list.length; V99_FC.flip = false; }
    if (v === 'next') { V99_FC.i = (V99_FC.i + 1) % list.length; V99_FC.flip = false; }
    v99FlashRender(); return;
  }
  const fmark = click('[data-v99-flash-mark]');
  if (fmark) {
    const list = v99FlashList(); const c = list[V99_FC.i]; if (!c) return;
    const st = v99FlashState();
    const known = st.known.filter(x => x !== c.id);
    if (fmark.getAttribute('data-v99-flash-mark') === 'known') known.push(c.id);
    store.set('flash', { known, again: st.again.filter(x => x !== c.id) });
    V99_FC.i = (V99_FC.i + 1) % Math.max(1, list.length); V99_FC.flip = false;
    v99FlashRender(); return;
  }
  if (click('[data-v99-flash-reset]')) {
    store.set('flash', { known: [], again: [] }); V99_FC.flip = false; v99FlashRender(); return;
  }

  /* 타이머 */
  const tset = click('[data-v99-timer-set]');
  if (tset) {
    const m = Number(tset.getAttribute('data-v99-timer-set'));
    clearInterval(V99_TIMER.timer); V99_TIMER.timer = null;
    V99_TIMER.total = V99_TIMER.left = m * 60; V99_TIMER.running = false;
    v99TimerRender(); return;
  }
  const tbtn = click('[data-v99-timer]');
  if (tbtn) {
    if (tbtn.getAttribute('data-v99-timer') === 'start') v99TimerStart();
    else { clearInterval(V99_TIMER.timer); V99_TIMER.timer = null; V99_TIMER.running = false; V99_TIMER.left = V99_TIMER.total; v99TimerRender(); }
    return;
  }
  const tsub = click('[data-v99-timer-subj]');
  if (tsub) { /* select change handled below */ }

  /* 백색소음 */
  if (click('[data-v99-noise="toggle"]')) {
    if (V99_NOISE.on) v99NoiseStop();
    else if (!v99NoiseStart()) { const s = document.getElementById('v99NoiseState'); if (s) s.textContent = '이 브라우저는 Web Audio를 지원하지 않습니다.'; }
    v99NoiseRender(); return;
  }

  /* 점수 · 준비물 · 패드 */
  const pen = click('[data-v99-pen]');
  if (pen) { V99_PAD.color = pen.getAttribute('data-v99-pen'); V99_PAD.eraser = false;
    document.querySelectorAll('[data-v99-pen]').forEach(b => b.classList.toggle('on', b === pen));
    const er = document.querySelector('[data-v99-pad="eraser"]'); if (er) er.classList.remove('on');
    return; }
  const padb = click('[data-v99-pad]');
  if (padb) {
    const v = padb.getAttribute('data-v99-pad');
    if (v === 'eraser') { V99_PAD.eraser = !V99_PAD.eraser; padb.classList.toggle('on', V99_PAD.eraser); document.querySelectorAll('[data-v99-pen]').forEach(b => b.classList.toggle('on', !V99_PAD.eraser && b.getAttribute('data-v99-pen') === V99_PAD.color)); }
    if (v === 'clear') { const cv = document.getElementById('v99Pad'); if (cv && cv.v99Ctx) { const c = cv.v99Ctx; const dpr = Math.min(2, window.devicePixelRatio || 1); c.clearRect(0, 0, cv.width / dpr, cv.height / dpr); } }
    return;
  }

  /* 인쇄 */
  const pr = click('[data-v99-print]');
  if (pr) {
    const root = document.documentElement;
    root.classList.add('v99-printing');
    const done = () => { root.classList.remove('v99-printing'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    try { v99PrintHost(); window.print(); } catch (err) { }
    setTimeout(done, 1500);
    return;
  }
  const psub = click('[data-v99-print-subj]');
  if (psub) { /* select change handled below */ }
});

/* select·range·input 변경 */
document.addEventListener('change', (e) => {
  const t = e.target; if (!t || !t.getAttribute) return;
  const tsub = t.getAttribute('data-v99-timer-subj');
  if (tsub) {
    V99_TIMER.subj = t.value; store.set('timerSubj', t.value); v99TimerRender();
    return;
  }
  const ps = t.getAttribute('data-v99-print-subj');
  if (ps) { V99_PRINT.subj = t.value; store.set('printSubj', t.value); v99PrintHost(); return; }
  const vol = t.getAttribute('data-v99-vol');
  if (vol) {
    V99_NOISE.vol[vol] = Number(t.value);
    store.set('vol', V99_NOISE.vol);
    v99NoiseRender();
    return;
  }
  const pad = t.getAttribute('data-v99-prep');
  if (pad) {
    const st = v99PrepState();
    if (t.checked) st[pad] = 1; else delete st[pad];
    store.set('prep', st);
    t.closest('.v99-chk').classList.toggle('done', t.checked);
    const c = document.getElementById('v99PrepCount');
    if (c) c.textContent = Object.keys(st).length + ' / ' + V99_PREP_ITEMS.length + ' 확인';
    const bar = document.querySelector('#v99-f-prep .v99-bar i');
    if (bar) bar.style.width = Math.round(Object.keys(st).length / V99_PREP_ITEMS.length * 100) + '%';
  }
});
document.addEventListener('input', (e) => {
  const t = e.target; if (!t || !t.getAttribute) return;
  const vol = t.getAttribute('data-v99-vol');
  if (vol) {
    V99_NOISE.vol[vol] = Number(t.value); store.set('vol', V99_NOISE.vol);
    const lab = document.querySelector('[data-v99-vol-l="' + vol + '"]');
    if (lab) lab.textContent = t.value + '%';
    const bar = document.querySelector('[data-v99-vol-b="' + vol + '"] i');
    if (bar) bar.style.width = t.value + '%';
    const node = V99_NOISE.nodes.ch && V99_NOISE.nodes.ch[vol];
    if (node) node.gain.gain.value = Number(t.value) / 100;
    return;
  }
  const sc = t.getAttribute('data-v99-score');
  if (sc) {
    V99_SCORE.v[sc] = t.value;
    store.set('score', V99_SCORE.v);
    const host = document.getElementById('v99ScoreHost');
    if (host && document.activeElement === t) {
      // 입력 중 커서가 튀지 않도록 결과 영역만 갱신
      const res = host.querySelector('.v99-sres');
      if (res) {
        const tmp = document.createElement('div'); tmp.innerHTML = v99ScoreRows();
        const nr = tmp.querySelector('.v99-sres'); if (nr) res.innerHTML = nr.innerHTML;
      }
    }
  }
});

/* 가림막 — 댓글 카드는 탭하면 상세 시트가 열리므로 캡처 단계에서 먼저 받아 peek만 한다 */
document.addEventListener('click', (e) => {
  if (!v99MaskOn()) return;
  const t = e.target; if (!t || !t.closest) return;
  const el = t.closest('.v99-maskable .cm-tile .cm-clean');
  if (el) { e.stopPropagation(); e.preventDefault(); el.classList.toggle('peek'); }
}, true);
/* 가림막: 치트시트·코멘트 화면에서 문장 탭 → 살짝 보기 */
document.addEventListener('click', (e) => {
  if (!v99MaskOn()) return;
  const t = e.target; if (!t || !t.closest) return;
  const el = t.closest('.v99-maskable .focus-list .fi, .v99-maskable .cm-tile .cm-clean');
  if (el) { e.stopPropagation(); e.preventDefault(); el.classList.toggle('peek'); }
});

/* ───────────────────────────── 라우트 후처리 ───────────────────────────── */
function v99After(h) {
  v99ApplyChrome();
  v99MenuSync();
  const onPlus = h && h.indexOf('#/plus10') === 0;
  const main = document.querySelector('#app > main');
  if (main) {
    const maskable = h === '#/cheat' || h === '#/comments';
    main.classList.toggle('v99-maskable', maskable && v99MaskOn());
  }
  if (document.getElementById('v99BnStrip')) v99BannerDots();
  if (onPlus) {
    if (document.getElementById('v99FcHost')) v99FlashRender();
    if (document.getElementById('v99TimerHost')) v99TimerRender();
    if (document.getElementById('v99NoiseHost')) v99NoiseRender();
    if (document.getElementById('v99Pad')) v99PadInit();
    if (document.getElementById('v99TlCd')) {
      v99TlTick();
      clearInterval(V99_TIMERS.tl);
      V99_TIMERS.tl = setInterval(v99TlTick, 1000);
    }
    const m = h.match(/^#\/plus10\/([a-z0-9]+)$/i);
    if (m) {
      const el = document.getElementById('v99-f-' + m[1]);
      if (el) setTimeout(() => el.scrollIntoView({ block: 'start', behavior: 'smooth' }), 40);
    }
    // 타이머가 돌고 있으면 시계 갱신
    if (document.getElementById('v99Clock') && V99_TIMER.running) {
      const left = Math.max(0, (V99_TIMER.endAt - Date.now()) / 1000);
      document.getElementById('v99Clock').textContent = v99ClockText(left);
    }
  } else {
    clearInterval(V99_TIMERS.tl); V99_TIMERS.tl = null;
  }
}
v99ApplyChrome();
