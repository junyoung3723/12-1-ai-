/* ============================================================
   WINTER 27 — app.js
   데이터 → 타임라인 · 캘린더 · 출석 계산 · 이동 계산 · 저장
   ============================================================ */
(function () {
  'use strict';

  /* ---------- data ---------- */
  const BUS_MIN = 64;                 // 정읍 → 전주 시외버스 평균 소요(분)
  const BUS_FARE = 5500;
  const BUS_DEP = ['06:50','07:20','07:30','07:50','08:10','08:40','09:00','09:40','10:10','10:30',
                   '10:40','11:00','11:20','11:50','12:10','12:30','12:50','13:20','13:30','13:40',
                   '14:00','14:40','14:50','15:10','15:30','16:00','16:50','17:20','17:50','18:30',
                   '18:50','19:00','19:20','19:50','20:00','20:20','20:30','21:00','21:10','21:40'];

  const CAMPUSES = {
    jeonju: { key:'jeonju', name:'전주대학교', short:'전주대', addr:'전북특별자치도 전주시 완산구 천잠로 303', walk:20,
              map:'https://map.kakao.com/link/search/%EC%A0%84%EC%A3%BC%EB%8C%80%ED%95%99%EA%B5%90',
              tip:'전주터미널에서 효자동 방면 시내버스로 15~20분. 택시는 10분 안팎.' },
    kijeon: { key:'kijeon', name:'전주기전대학', short:'전주기전대', addr:'전북특별자치도 전주시 완산구 전주천서로 267', walk:15,
              map:'https://map.kakao.com/link/search/%EC%A0%84%EC%A3%BC%EA%B8%B0%EC%A0%84%EB%8C%80%ED%95%99',
              tip:'전주터미널에서 중화산동 방면으로 10~15분. 걸어서 갈 수 있는 거리는 아니다.' }
  };

  const COURSES = [
    {
      key:'drone', org:'전주대학교', title:'드론의 이해 및 체험',
      region:'전주', form:'창체형', target:'1·2학년 전체', term:'2026 겨울학기 1회차',
      capacity:20, applied:13, period:'2027. 01. 12 — 01. 15',
      campus:'jeonju', total:16, pass:11, credit:1,
      glyph:'01',
      sessions:[
        { date:'2027-01-12', dow:'화', start:'10:00', end:'13:50', hours:4 },
        { date:'2027-01-14', dow:'목', start:'10:00', end:'16:50', hours:6 },
        { date:'2027-01-15', dow:'금', start:'10:00', end:'16:50', hours:6 }
      ]
    },
    {
      key:'ai', org:'전주기전대학', title:'승부수는 기획 인공지능 활용 콘텐츠 기획',
      region:'전주', form:'창체형', target:'1·2학년 전체', term:'2026 겨울학기 3회차',
      capacity:20, applied:17, period:'2027. 01. 19 — 01. 21',
      campus:'kijeon', total:16, pass:11, credit:1,
      glyph:'02',
      sessions:[
        { date:'2027-01-19', dow:'화', start:'10:00', end:'16:50', hours:6 },
        { date:'2027-01-20', dow:'수', start:'10:00', end:'16:50', hours:6 },
        { date:'2027-01-21', dow:'목', start:'09:00', end:'12:50', hours:4 }
      ]
    }
  ];

  const EVENTS = [
    { date:'2026-12-16', type:'notice', title:'수강신청 마감 · 두 강좌 모집 합격',
      sub:'드론 13/20 · AI 콘텐츠 기획 17/20' },
    { date:'2026-12-21', type:'notice', title:'대상 학생 확정 공문 발송 예정',
      sub:'학교 → 교육청 · 공문 도착 확인' },
    { date:'2027-01-12', type:'class', course:'drone', session:0 },
    { date:'2027-01-14', type:'class', course:'drone', session:1 },
    { date:'2027-01-15', type:'class', course:'drone', session:2 },
    { date:'2027-01-19', type:'class', course:'ai', session:0 },
    { date:'2027-01-20', type:'class', course:'ai', session:1 },
    { date:'2027-01-21', type:'class', course:'ai', session:2 },
    { date:'2027-01-22', type:'church', title:'교회 자체 수련회 1일차', sub:'1박 2일 · 금요일 저녁 출발' },
    { date:'2027-01-23', type:'church', title:'교회 자체 수련회 2일차', sub:'토요일 해산' }
  ];

  const TIMELINE = [
    { date:'2026-12-16', dow:'수', title:'수강신청 마감, 두 강좌 확정',
      meta:['모집 합격','드론 13/20','AI 17/20'],
      desc:'전주대 드론과 전주기전대 AI 콘텐츠 기획에 신청이 들어갔다. 둘 다 정원 안쪽이라 대기 없이 확정.' },
    { date:'2026-12-21', dow:'월', title:'대상 학생 확정 공문 발송 예정',
      meta:['학교 통보','공문 확인'],
      desc:'교육청에서 학교로 확정 명단이 내려온다. 공문이 오면 담임 선생님께 출석·공결 처리도 같이 여쭤 둘 것.' },
    { date:'2027-01-12', dow:'화', title:'드론 1일차 — 10:00~13:50',
      meta:['4시간','전주대','첫 등원'],
      desc:'첫날은 오전만. 정읍 07:50~08:10 버스를 타면 여유 있게 도착한다. 드론 조작 전 안전 교육이 먼저일 가능성이 크다.' },
    { date:'2027-01-14', dow:'목', title:'드론 2일차 — 10:00~16:50',
      meta:['6시간','점심 포함'],
      desc:'하루 여섯 시간. 이 회차를 빠지면 12시간이 아니라 10시간이 되어 이수 기준 아래로 내려간다.' },
    { date:'2027-01-15', dow:'금', title:'드론 3일차 — 10:00~16:50',
      meta:['6시간','16시간 완료'],
      desc:'드론 과정 마지막 날. 여기까지 나오면 16시간 전부 인정, 1학점 확보.' },
    { date:'2027-01-19', dow:'화', title:'AI 콘텐츠 기획 1일차 — 10:00~16:50',
      meta:['6시간','전주기전대','전주천서로'],
      desc:'캠퍼스가 바뀐다. 전주터미널에서 중화산동 방면으로 이동. 노트북을 쓸 수 있으면 챙기는 게 좋다.' },
    { date:'2027-01-20', dow:'수', title:'AI 콘텐츠 기획 2일차 — 10:00~16:50',
      meta:['6시간','기획 실습'],
      desc:'이틀째는 기획안을 실제로 만들어 보는 시간이 많다. 아이디어 메모를 미리 해 두면 편하다.' },
    { date:'2027-01-21', dow:'목', title:'AI 콘텐츠 기획 3일차 — 09:00~12:50',
      meta:['4시간','09:00 시작','16시간 완료'],
      desc:'유일하게 9시 시작. 정읍 07:20 차를 타야 늦지 않는다. 이 날로 두 강좌 16시간이 모두 채워진다.' },
    { date:'2027-01-22', dow:'금', title:'교회 자체 수련회 1일차',
      meta:['1박 2일','금~토'],
      desc:'강좌가 끝난 다음 날 바로 수련회. 짐은 21일에 미리 싸 두는 게 낫다.' },
    { date:'2027-01-23', dow:'토', title:'교회 자체 수련회 2일차',
      meta:['해산'],
      desc:'수련회 마지막 날. 여기까지가 이번 겨울의 공식 일정이고, 이후 생기부 창체 기재는 학기 말에 정리된다.' }
  ];

  const PREP = [
    { group:'공통', items:['학생증 또는 신분증','수강 확정 화면 캡처','필기도구와 노트','보조배터리','물병','점심값 또는 도시락'] },
    { group:'드론의 날', items:['움직이기 편한 복장','운동화','모자(야외 실습 대비)','여분 마스크'] },
    { group:'AI의 날', items:['노트북 또는 태블릿','충전기','USB 메모리','아이디어 메모'] },
    { group:'겨울 준비', items:['핫팩','장갑','우산','출발 전 버스 시간 확인'] }
  ];

  /* ---------- helpers ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const pad = n => String(n).padStart(2, '0');
  const WD = ['일','월','화','수','목','금','토'];
  const MON = ['1월','2월','3월','4월','5월','6월','7월','8월','9월','10월','11월','12월'];
  const EN_MON = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];

  const parseDate = s => {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  const dateKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const fromMin = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const store = {
    get(k, fb) { try { const v = localStorage.getItem(k); return v == null ? fb : JSON.parse(v); } catch (e) { return fb; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  let toastT;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove('show'), 2200);
  }

  /* ---------- theme ---------- */
  const themeMeta = $('meta[name="theme-color"]');
  function setTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    themeMeta.setAttribute('content', t === 'light' ? '#f4efe4' : '#070b11');
    store.set('w27.theme', t);
  }
  (function initTheme() {
    const saved = store.get('w27.theme', null);
    if (saved) setTheme(saved);
    else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) setTheme('light');
  })();
  const toggleTheme = () => setTheme(document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light');
  ['#themeBtn', '#dockTheme', '#themeTool'].forEach(sel => {
    const el = $(sel); if (el) el.addEventListener('click', toggleTheme);
  });

  /* ---------- clock + d-day ---------- */
  const now = () => new Date();
  function diffParts(target) {
    const diff = target - now();
    const past = diff < 0;
    const abs = Math.abs(diff);
    const d = Math.floor(abs / 86400000);
    const h = Math.floor((abs % 86400000) / 3600000);
    const m = Math.floor((abs % 3600000) / 60000);
    const s = Math.floor((abs % 60000) / 1000);
    return { past, d, h, m, s };
  }
  function midnight(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
  function dayGap(target) {
    return Math.round((midnight(target) - midnight(new Date())) / 86400000);
  }
  function ddayLabel(target) {
    const gap = dayGap(target);
    if (gap === 0) return 'D-DAY';
    return gap > 0 ? `D-${gap}` : `D+${Math.abs(gap)}`;
  }
  function tickClock() {
    const n = now();
    const el = $('#nowClock');
    if (el) el.textContent = `${pad(n.getHours())}:${pad(n.getMinutes())}:${pad(n.getSeconds())}`;
    $$('[data-dday]').forEach(el => {
      const raw = el.getAttribute('data-dday');
      const target = raw.length === 10 ? parseDate(raw) : new Date(raw + ':00');
      el.innerHTML = ddayLabel(target) + '<small>' + (raw.length === 10 ? 'DAY' : 'HOUR') + '</small>';
    });
    $$('[data-dclock]').forEach(el => {
      const raw = el.getAttribute('data-dclock');
      const target = raw.length === 10 ? parseDate(raw) : new Date(raw + ':00');
      const t = diffParts(target);
      el.textContent = t.past
        ? `지난 일정 · ${t.d}일 전`
        : `${t.d}일 ${pad(t.h)}시간 ${pad(t.m)}분 ${pad(t.s)}초 ${t.past ? '전' : '남음'}`;
    });
  }
  tickClock(); setInterval(tickClock, 1000);

  /* ---------- ribbon ---------- */
  (function renderRibbon() {
    const track = $('#ribbonTrack');
    if (!track) return;
    const items = [
      ...COURSES.flatMap(c => c.sessions.map((s, i) => {
        const d = parseDate(s.date);
        return { d: `${pad(d.getMonth() + 1)}.${pad(d.getDate())}`, t: `${CAMPUSES[c.campus].short} ${c.key === 'drone' ? '드론' : 'AI'} ${i + 1}일차 · ${s.start}` };
      })),
      { d: '01.22', t: '교회 수련회 1박 2일' },
      { d: '12.21', t: '확정 공문 발송 예정' }
    ];
    const html = items.map(x => `<span class="ribbon-item"><i></i>${x.d}<b>${x.t}</b></span>`).join('');
    track.innerHTML = html + html;
  })();

  /* ---------- timeline ---------- */
  (function renderTimeline() {
    const root = $('#tlItems');
    const today = new Date(); today.setHours(0, 0, 0, 0);
    let nextIdx = TIMELINE.findIndex(t => parseDate(t.date) >= today);
    if (nextIdx < 0) nextIdx = TIMELINE.length - 1;
    root.innerHTML = TIMELINE.map((t, i) => {
      const d = parseDate(t.date);
      const isNext = i === nextIdx;
      const isPast = i < nextIdx;
      return `
      <article class="tl-item rv ${isNext ? 'live' : ''} ${isPast ? 'past' : ''}" data-reveal>
        <div class="tl-when">
          <div class="day">${d.getMonth() + 1}.${pad(d.getDate())}</div>
          <span class="wd">${d.getFullYear()} ${WD[d.getDay()]}요일</span>
        </div>
        <div class="tl-body">
          <span class="tl-dot"></span>
          <h3 class="tl-title">${t.title}</h3>
          <div class="tl-meta">${t.meta.map(m => `<span class="tag">${m}</span>`).join('')}</div>
          <p class="tl-desc">${t.desc}</p>
        </div>
      </article>`;
    }).join('');
  })();

  /* ---------- calendar ---------- */
  const eventMap = {};
  EVENTS.forEach(e => { (eventMap[e.date] = eventMap[e.date] || []).push(e); });

  function courseOf(key) { return COURSES.find(c => c.key === key); }
  function sessionOf(key, idx) { return courseOf(key).sessions[idx]; }

  function planFor(startStr, campusKey, buffer) {
    const start = toMin(startStr);
    const c = CAMPUSES[campusKey];
    const campusTarget = start - buffer;
    const terminalTarget = campusTarget - c.walk;
    let pick = null, fallback = null;
    BUS_DEP.forEach(dep => {
      const arr = toMin(dep) + BUS_MIN;
      if (arr <= terminalTarget) pick = dep;
      if (!fallback) fallback = dep;
    });
    if (!pick) pick = fallback;
    const dep = pick;
    const arr = toMin(dep) + BUS_MIN;
    return { dep, arr, campusTarget, terminalTarget, start, campus: c, buffer,
             slack: campusTarget - (arr + c.walk) };
  }

  function legHtml(p) {
    const c = p.campus;
    return `
      <div class="plan-leg key">
        <div class="time">${p.dep}<small>정읍 출발</small></div>
        <div class="what">정읍터미널 → 전주터미널 · 시외버스<small>일반 ${BUS_FARE.toLocaleString()}원 · 약 ${BUS_MIN}분 · ${fromMin(p.arr)} 도착 예상</small></div>
      </div>
      <div class="plan-leg">
        <div class="time">${fromMin(p.arr)}<small>터미널</small></div>
        <div class="what">${c.name}까지 이동<small>${c.tip} 약 ${c.walk}분</small></div>
      </div>
      <div class="plan-leg">
        <div class="time">${fromMin(p.arr + c.walk)}<small>캠퍼스</small></div>
        <div class="what">여유 ${p.buffer}분 뒤 수업 시작<small>${fromMin(p.start)} 시작 · ${p.slack}분 정도 남는다</small></div>
      </div>`;
  }

  function dayDetail(dateStr) {
    const evs = eventMap[dateStr] || [];
    if (!evs.length) return null;
    const out = [];
    evs.forEach(e => {
      if (e.type === 'class') {
        const c = courseOf(e.course);
        const s = sessionOf(e.course, e.session);
        const p = planFor(s.start, c.campus, 30);
        const cumulative = c.sessions.slice(0, e.session + 1).reduce((a, x) => a + x.hours, 0);
        out.push({
          title: c.title,
          sub: `${c.org} · ${e.session + 1}일차`,
          rows: [
            ['시간', `${s.start} — ${s.end} <span class="dim">(인정 ${s.hours}시간)</span>`],
            ['장소', `${c.org} · ${CAMPUSES[c.campus].addr}`],
            ['누적', `이 날까지 ${cumulative} / ${c.total}시간 <span class="dim">· 이수 기준 ${c.pass}시간</span>`],
            ['출발', `정읍 ${p.dep} → 전주 ${fromMin(p.arr)} → 캠퍼스 ${fromMin(p.arr + CAMPUSES[c.campus].walk)}`]
          ],
          note: s.hours === 6
            ? '<b>주의</b> 이 회차는 6시간짜리다. 하루를 빠지면 누적이 10시간이 되어 이수 기준 아래로 내려간다.'
            : '<b>참고</b> 4시간짜리 회차라 다른 날을 채우면 만회가 된다. 다만 세 날 모두 나가는 게 원칙.',
          map: CAMPUSES[c.campus].map
        });
      } else if (e.type === 'church') {
        out.push({
          title: e.title, sub: e.sub || '',
          rows: [['기간', '2027. 01. 22 (금) — 01. 23 (토) · 1박 2일'], ['비고', '강좌 종료 다음 날 바로 시작 · 짐은 21일에 미리']]
        });
      } else {
        out.push({
          title: e.title, sub: e.sub || '',
          rows: [['날짜', parseDate(dateStr).getFullYear() + '. ' + pad(parseDate(dateStr).getMonth() + 1) + '. ' + pad(parseDate(dateStr).getDate()) + ` (${WD[parseDate(dateStr).getDay()]})`]],
          note: e.date === '2026-12-21' ? '<b>확인</b> 공문이 오면 담임 선생님께 출결·공결 처리 방식을 같이 여쭤 두면 학기 말이 편하다.' : ''
        });
      }
    });
    return out;
  }

  const calState = { y: 2027, m: 0, sel: null };
  const todayKey = dateKey(new Date());

  function keyOf(y, m, d) { return `${y}-${pad(m + 1)}-${pad(d)}`; }

  function renderCalendar() {
    const { y, m } = calState;
    $('#calMonth').innerHTML = `${y}. ${pad(m + 1)} <span>${EN_MON[m]}</span>`;
    const first = new Date(y, m, 1);
    const startDow = first.getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const prevDays = new Date(y, m, 0).getDate();
    const cells = [];

    for (let i = startDow - 1; i >= 0; i--) {
      cells.push({ d: prevDays - i, mute: true, y: m === 0 ? y - 1 : y, m: m === 0 ? 11 : m - 1 });
    }
    for (let d = 1; d <= daysInMonth; d++) cells.push({ d, y, m });
    let tail = 1;
    while (cells.length % 7 !== 0) cells.push({ d: tail++, mute: true, y: m === 11 ? y + 1 : y, m: m === 11 ? 0 : m + 1 });

    const grid = $('#calGrid');
    grid.innerHTML = cells.map(c => {
      const k = keyOf(c.y, c.m, c.d);
      const evs = eventMap[k] || [];
      const dow = new Date(c.y, c.m, c.d).getDay();
      const cls = ['cal-day'];
      if (c.mute) cls.push('mute');
      if (dow === 0) cls.push('sun');
      if (dow === 6) cls.push('sat');
      if (k === todayKey) cls.push('today');
      if (evs.length) cls.push('has');
      if (calState.sel === k) cls.push('sel');
      const dots = evs.map(e => `<span class="${e.type === 'notice' ? 'notice' : e.type === 'church' ? 'church' : ''}"></span>`).join('');
      const first = evs[0];
      const shortName = first.type === 'class'
        ? (first.course === 'drone' ? '드론' : 'AI 기획')
        : (first.type === 'church' ? '수련회' : (first.date === '2026-12-21' ? '공문' : '신청'));
      const label = `<span class="lbl">${shortName}</span>`;
      if (!evs.length) return `<div class="${cls.join(' ')}"><span class="n">${c.d}</span></div>`;
      return `<button type="button" class="${cls.join(' ')}" data-day="${k}" aria-label="${c.y}년 ${c.m + 1}월 ${c.d}일 · ${shortName} 일정 보기">
        <span class="n">${c.d}</span>${label}<span class="dots">${dots}</span></button>`;
    }).join('');

    $$('.cal-day.has', grid).forEach(btn => {
      btn.addEventListener('click', () => selectDay(btn.getAttribute('data-day')));
    });
  }

  function selectDay(k) {
    calState.sel = k;
    $$('.cal-day').forEach(el => el.classList.toggle('sel', el.getAttribute('data-day') === k));
    const d = parseDate(k);
    const details = dayDetail(k);
    const panel = $('#dayPanel');
    const head = `<div class="dp-k">${WD[d.getDay()]}요일 · ${d.getFullYear()}</div>
      <div class="dp-date">${d.getMonth() + 1}월 ${d.getDate()}일</div>`;
    if (!details) {
      panel.innerHTML = head + `<p class="dp-empty">이 날은 비어 있다.</p>`;
      return;
    }
    panel.innerHTML = head + details.map(ev => `
      <div class="dp-ev">
        <div class="t">${ev.title}${ev.sub ? `<small>${ev.sub}</small>` : ''}</div>
        <dl class="dp-rows">${ev.rows.map(r => `<div class="dp-row"><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('')}</dl>
        ${ev.note ? `<div class="dp-note">${ev.note}</div>` : ''}
        ${ev.map ? `<a class="dp-link" href="${ev.map}" target="_blank" rel="noopener">지도에서 보기 →</a>` : ''}
      </div>`).join('');
  }

  $('#calPrev').addEventListener('click', () => { calState.m--; if (calState.m < 0) { calState.m = 11; calState.y--; } renderCalendar(); });
  $('#calNext').addEventListener('click', () => { calState.m++; if (calState.m > 11) { calState.m = 0; calState.y++; } renderCalendar(); });
  $('#calToday').addEventListener('click', () => { const n = new Date(); calState.y = n.getFullYear(); calState.m = n.getMonth(); renderCalendar(); });
  renderCalendar();
  selectDay('2027-01-12');

  /* ---------- tilt toggle ---------- */
  const calCard = $('#calCard');
  const tiltBtn = $('#tiltBtn');
  let tiltOn = store.get('w27.tilt', true);
  function applyTilt() {
    calCard.classList.toggle('flat', !tiltOn);
    if (!tiltOn) calCard.style.removeProperty('--tilt');
    tiltBtn.textContent = tiltOn ? '3D 뷰 끄기' : '3D 뷰 켜기';
    tiltBtn.setAttribute('aria-pressed', String(tiltOn));
    store.set('w27.tilt', tiltOn);
  }
  tiltBtn.addEventListener('click', () => { tiltOn = !tiltOn; applyTilt(); });
  applyTilt();

  /* ---------- courses ---------- */
  const todayMid = midnight(new Date()).getTime();
  function sessStatus(dateStr) {
    const t = parseDate(dateStr).getTime();
    if (t < todayMid) return ['past', '지남'];
    if (t === todayMid) return ['now', '오늘'];
    return ['soon', '예정'];
  }
  $('#courseGrid').innerHTML = COURSES.map((c, i) => `
    <article class="course rv d${i + 1}">
      <div class="course-art ${i === 1 ? 'b' : ''}">
        <div class="idx">COURSE ${c.glyph} · ${c.region} · ${c.form}</div>
        <h3>${c.title}</h3>
        <div class="org">${c.org} · ${c.term}</div>
        <span class="glyph" aria-hidden="true">${c.glyph}</span>
      </div>
      <div class="course-body">
        <div class="course-facts">
          <div class="fact"><div class="k">기간</div><div class="v">${c.period}</div></div>
          <div class="fact"><div class="k">대상</div><div class="v">${c.target}</div></div>
          <div class="fact"><div class="k">인정 시간</div><div class="v">${c.total}시간 <small>/ 이수 ${c.pass}시간</small></div></div>
          <div class="fact"><div class="k">학점</div><div class="v">${c.credit}학점 <small>/ 16차시</small></div></div>
        </div>
        <div class="cap">
          <div class="cap-top"><span>신청 인원 / 정원</span><span><b>${c.applied}</b> / ${c.capacity}</span></div>
          <div class="cap-bar"><i style="width:${Math.round(c.applied / c.capacity * 100)}%"></i></div>
        </div>
        <div class="sess-list">
          ${c.sessions.map((s, si) => {
            const d = parseDate(s.date);
            const st = sessStatus(s.date);
            return `<div class="sess ${st[0]}">
              <span class="dt">${d.getMonth() + 1}/${pad(d.getDate())} ${s.dow}</span>
              <span class="tm">${s.start} — ${s.end}<span class="dim"> · ${si + 1}일차</span></span>
              <span class="hr">${s.hours}h</span>
              <span class="st ${st[0]}">${st[1]}</span>
            </div>`;
          }).join('')}
        </div>
        <a class="btn tiny ghost" href="${CAMPUSES[c.campus].map}" target="_blank" rel="noopener" style="align-self:flex-start">${CAMPUSES[c.campus].name} 위치 ↗</a>
      </div>
    </article>`).join('');

  /* ---------- simulator ---------- */
  const simState = store.get('w27.attendance', {});
  function renderSim() {
    const root = $('#simRoot');
    root.innerHTML = COURSES.map(c => {
      const st = simState[c.key] || [];
      const hours = c.sessions.reduce((a, s, i) => a + (st[i] ? s.hours : 0), 0);
      const pct = Math.round(hours / c.total * 100);
      const ok = hours >= c.pass;
      return `
      <div class="sim-course">
        <h3>${c.title}</h3>
        <div class="sub">${c.org} · 총 ${c.total}시간 중 ${hours}시간 출석</div>
        <div class="sess-toggles" data-course="${c.key}">
          ${c.sessions.map((s, i) => {
            const d = parseDate(s.date);
            return `<button class="tgl ${st[i] ? 'on' : ''}" data-i="${i}" aria-pressed="${!!st[i]}">
              <span class="box"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" stroke-width="3.4" stroke-linecap="round"><path d="M4 12.5l5 5L20 6.5"/></svg></span>
              <span class="lbl">${d.getMonth() + 1}/${pad(d.getDate())} (${s.dow}) ${s.start} — ${s.end}<small>${i + 1}일차 · ${s.hours}시간 인정</small></span>
              <span class="h">${s.hours}h</span>
            </button>`;
          }).join('')}
        </div>
        <div class="gauge">
          <div class="gauge-top"><span>누적 출석</span><span><b>${hours}<small>h</small></b> / ${c.total}h</span></div>
          <div class="gauge-track">
            <span class="gauge-fill ${ok ? 'ok' : hours > 0 ? 'warn' : ''}" style="width:${pct}%"></span>
            <span class="gauge-mark" title="이수 기준 ${c.pass}시간"></span>
          </div>
          <div class="gauge-legend"><span>0h</span><span>이수 기준 ${c.pass}h</span><span>${c.total}h</span></div>
        </div>
        <div class="verdict ${hours === 0 ? '' : ok ? 'pass' : 'fail'}">
          ${hours === 0
            ? '아직 기록이 없다. 나간 날을 눌러 채우면 이수 여부가 바로 계산된다.'
            : ok
              ? `<b>이수 인정</b> · ${hours}시간 출석. 남은 ${c.total - hours}시간은 창체 기록의 여유분.`
              : `<b>미달</b> · ${c.pass - hours}시간이 부족하다. 6시간 회차를 하나 더 채워야 한다.`}
        </div>
        ${skipNote(c)}
      </div>`;
    }).join('') + renderSimSummary();

    $$('.tgl', root).forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.closest('.sess-toggles').getAttribute('data-course');
        const i = Number(btn.getAttribute('data-i'));
        const arr = simState[key] || [false, false, false];
        arr[i] = !arr[i];
        simState[key] = arr;
        store.set('w27.attendance', simState);
        renderSim();
      });
    });
  }
  function skipNote(c) {
    const can = c.sessions.filter(s => c.total - s.hours >= c.pass);
    if (can.length) {
      const names = can.map(s => { const d = parseDate(s.date); return `${d.getMonth() + 1}/${d.getDate()}(${s.dow}·${s.hours}h)`; }).join(', ');
      return `<div class="skip-note"><b>빠져도 되는 날</b> ${names} — 이 회차만 빼면 ${c.pass}시간을 넘긴다. 나머지 회차는 하나만 빠져도 미달.</div>`;
    }
    return `<div class="skip-note"><b>모든 회차 필수</b> — 어느 하루를 빼도 ${c.pass}시간에 못 미친다.</div>`;
  }
  function renderSimSummary() {
    const total = COURSES.reduce((a, c) => {
      const st = simState[c.key] || [];
      return a + c.sessions.reduce((x, s, i) => x + (st[i] ? s.hours : 0), 0);
    }, 0);
    const passed = COURSES.filter(c => {
      const st = simState[c.key] || [];
      const h = c.sessions.reduce((a, s, i) => a + (st[i] ? s.hours : 0), 0);
      return h >= c.pass;
    }).length;
    return `<div class="sim-summary">
      <div class="item"><div class="k">출석 합계</div><div class="v">${total}<small>시간</small></div></div>
      <div class="item"><div class="k">이수 강좌</div><div class="v">${passed}<small>/ 2</small></div></div>
      <div class="item"><div class="k">예상 학점</div><div class="v">${passed}<small>학점</small></div></div>
      <div class="item" style="grid-column:1/-1">
        <div class="k" style="margin-bottom:8px">학점 한도</div>
        <div style="font-size:.84rem;color:var(--text-dim);line-height:1.8">한 학기 최대 4학점 · 3년간 최대 8학점. 이번 겨울 두 강좌가 모두 이수되면 2학점이 채워지고, 남은 학기 한도는 2학점.</div>
      </div>
    </div>`;
  }
  renderSim();
  $('#simReset').addEventListener('click', () => {
    simState.drone = [false, false, false];
    simState.ai = [false, false, false];
    store.set('w27.attendance', simState);
    renderSim();
    toast('출석 기록을 지웠어');
  });

  /* ---------- planner ---------- */
  let campusKey = store.get('w27.campus', 'jeonju');
  function syncCampus() {
    $$('#campusSeg button').forEach(b => b.classList.toggle('on', b.getAttribute('data-campus') === campusKey));
    $('#mapLink').setAttribute('href', CAMPUSES[campusKey].map);
    store.set('w27.campus', campusKey);
  }
  function renderPlan() {
    const start = $('#startTime').value;
    const buffer = Number($('#buffer').value);
    const p = planFor(start, campusKey, buffer);
    $('#planLegs').innerHTML = legHtml(p);
    const grid = $('#busGrid');
    grid.innerHTML = BUS_DEP.map(d => `<span class="${d === p.dep ? 'pick' : ''}">${d}</span>`).join('');
  }
  $$('#campusSeg button').forEach(b => b.addEventListener('click', () => { campusKey = b.getAttribute('data-campus'); syncCampus(); renderPlan(); }));
  $('#startTime').addEventListener('change', renderPlan);
  $('#buffer').addEventListener('change', renderPlan);
  syncCampus(); renderPlan();

  /* ---------- checklist + memo ---------- */
  const chkState = store.get('w27.checks', {});
  function renderChecklist() {
    const root = $('#chkRoot');
    root.innerHTML = PREP.map(g => `
      <div class="chk-group">
        <div class="gt">${g.group}</div>
        ${g.items.map(item => {
          const id = `${g.group}::${item}`;
          return `<button class="chk ${chkState[id] ? 'on' : ''}" data-id="${id}" aria-pressed="${!!chkState[id]}">
            <span class="box"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" stroke-width="3.6" stroke-linecap="round"><path d="M4 12.5l5 5L20 6.5"/></svg></span>
            <span class="txt">${item}</span>
          </button>`;
        }).join('')}
      </div>`).join('');
    $$('.chk', root).forEach(btn => btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      chkState[id] = !chkState[id];
      store.set('w27.checks', chkState);
      renderChecklist();
    }));
    const total = PREP.reduce((a, g) => a + g.items.length, 0);
    const done = Object.values(chkState).filter(Boolean).length;
    const pct = total ? Math.round(done / total * 100) : 0;
    $('#chkCount').textContent = `${done} / ${total}`;
    const doneEl = $('#ringDone');
    if (doneEl) doneEl.textContent = `${done} / ${total}`;
    const arc = $('#ringArc');
    if (arc) {
      const C = 2 * Math.PI * 38;
      arc.style.strokeDashoffset = String(C * (1 - pct / 100));
      arc.style.stroke = pct >= 100 ? 'var(--ok)' : 'var(--frost)';
      arc.style.opacity = pct === 0 ? '0' : '1';
    }
    $('#ringPct').textContent = `${pct}%`;
  }
  renderChecklist();

  function bindMemo(el, stat, key) {
    if (!el) return;
    el.value = store.get(key, '');
    let t;
    el.addEventListener('input', () => {
      clearTimeout(t);
      t = setTimeout(() => {
        store.set(key, el.value);
        if (stat) { stat.classList.add('show'); setTimeout(() => stat.classList.remove('show'), 1200); }
      }, 450);
    });
  }
  bindMemo($('#memoLunch'), $('#memoLunchStat'), 'w27.meal');
  bindMemo($('#memoNote'), $('#memoNoteStat'), 'w27.note');

  /* ---------- tools: ics / copy / link ---------- */
  const stamp = (date, time) => `${date.replace(/-/g, '')}T${time.replace(':', '')}00`;

  function buildICS() {
    const L = [];
    L.push('BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//WINTER27//2027 Winter School Outside//KO',
           'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:2027 겨울 학교 밖 교육',
           'X-WR-TIMEZONE:Asia/Seoul',
           'BEGIN:VTIMEZONE', 'TZID:Asia/Seoul',
           'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:+0900', 'TZOFFSETTO:+0900',
           'TZNAME:KST', 'END:STANDARD', 'END:VTIMEZONE');
    const ev = (uid, d1, d2, title, desc, loc) => {
      L.push('BEGIN:VEVENT', `UID:${uid}@winter27`, `DTSTAMP:${stamp('2026-12-16', '09:00')}Z`,
             `DTSTART;TZID=Asia/Seoul:${d1}`, `DTEND;TZID=Asia/Seoul:${d2}`,
             `SUMMARY:${title}`, `DESCRIPTION:${desc}`, loc ? `LOCATION:${loc}` : '', 'END:VEVENT');
    };
    COURSES.forEach(c => {
      c.sessions.forEach((s, i) => {
        ev(`w27-${c.key}-${i + 1}`, stamp(s.date, s.start), stamp(s.date, s.end),
           `[${c.org}] ${c.title} ${i + 1}일차`,
           `인정 ${s.hours}시간 · 이수 기준 ${c.pass}시간 / 총 ${c.total}시간`,
           CAMPUSES[c.campus].addr);
      });
    });
    L.push('BEGIN:VEVENT', 'UID:w27-retreat@winter27', `DTSTAMP:${stamp('2026-12-16', '09:00')}Z`,
           'DTSTART;VALUE=DATE:20270122', 'DTEND;VALUE=DATE:20270124',
           'SUMMARY:교회 자체 수련회 (1박 2일)', 'DESCRIPTION:2027-01-22 ~ 01-23', 'END:VEVENT');
    ev('w27-notice', stamp('2026-12-21', '09:00'), stamp('2026-12-21', '09:30'),
       '대상 학생 확정 공문 발송 예정', '학교 밖 교육 확정 명단 공문 확인', '');
    L.push('END:VCALENDAR');
    return L.filter(Boolean).join('\r\n');
  }

  $('#icsBtn').addEventListener('click', () => {
    const blob = new Blob([buildICS()], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'winter-2027-school-outside.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast('캘린더 파일을 내려받았어');
  });

  function summaryText() {
    const lines = ['2027 겨울방학 학교 밖 교육 일정', ''];
    COURSES.forEach(c => {
      lines.push(`· ${c.org} 「${c.title}」 (${c.period} · ${c.total}시간 / 이수 ${c.pass}시간)`);
      c.sessions.forEach((s, i) => {
        const d = parseDate(s.date);
        lines.push(`  ${i + 1}일차 ${d.getMonth() + 1}/${d.getDate()}(${s.dow}) ${s.start}~${s.end} (${s.hours}h)`);
      });
      lines.push('');
    });
    lines.push('· 교회 자체 수련회 1/22(금)~1/23(토) 1박 2일');
    lines.push('· 12/21 대상 학생 확정 공문 발송 예정');
    lines.push('');
    lines.push('이동: 정읍터미널 → 전주터미널 시외버스 약 1시간 4분 · 일반 5,500원');
    return lines.join('\n');
  }

  async function copyText(text, msg) {
    try {
      await navigator.clipboard.writeText(text);
      toast(msg);
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); toast(msg); } catch (e2) { toast('복사가 막혔어'); }
      ta.remove();
    }
  }
  $('#copyBtn').addEventListener('click', () => copyText(summaryText(), '일정 요약을 복사했어'));
  $('#linkBtn').addEventListener('click', () => copyText(location.href, '링크를 복사했어'));

  /* ---------- motion ---------- */
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const progress = $('#progressFill');
  const topbar = $('#topbar');
  const dock = $('#dock');
  const chip = $('#ddayChip');
  const tlFill = $('#tlFill');
  const tlRoot = $('#timelineRoot');
  const parallaxEls = $$('[data-par]');

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      const h = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = `${h > 0 ? clamp(y / h * 100, 0, 100) : 0}%`;
      topbar.classList.toggle('solid', y > 40);

      if (!reduce) {
        parallaxEls.forEach(el => {
          const f = parseFloat(el.getAttribute('data-par')) || 0.1;
          el.style.transform = `translate3d(0, ${(y * f).toFixed(1)}px, 0)`;
        });
        if (tlRoot && window.innerWidth > 620) {
          const r = tlRoot.getBoundingClientRect();
          const total = r.height;
          const seen = clamp((window.innerHeight * 0.55 - r.top) / total, 0, 1);
          tlFill.style.height = `${seen * 100}%`;
        } else if (tlFill) {
          const r = tlRoot.getBoundingClientRect();
          const seen = clamp((window.innerHeight * 0.6 - r.top) / r.height, 0, 1);
          tlFill.style.height = `${seen * 100}%`;
        }
        if (calCard && tiltOn) {
          const r = calCard.getBoundingClientRect();
          const p = clamp((window.innerHeight - r.top) / (window.innerHeight * 0.9), 0, 1);
          const tilt = (1 - p) * 9;
          calCard.style.setProperty('--tilt', `${tilt.toFixed(2)}deg`);
        }
      }

      dock.classList.toggle('show', y > window.innerHeight * 0.6);
      chip.classList.toggle('show', y > window.innerHeight * 0.75);
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  $('#dockTop').addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));

  /* reveal */
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -8% 0px' });
  $$('.rv').forEach(el => io.observe(el));

  /* nav active */
  const navLinks = $$('#navPills a');
  const sections = navLinks.map(a => $(a.getAttribute('href'))).filter(Boolean);
  const navIO = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      navLinks.forEach(a => a.classList.toggle('on', a.getAttribute('href') === `#${en.target.id}`));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach(s => navIO.observe(s));

  /* count-up */
  const countIO = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target;
      const target = Number(el.getAttribute('data-count')) || 0;
      const small = el.querySelector('small');
      const label = small ? small.outerHTML : '';
      const dur = 900;
      const t0 = performance.now();
      function step(t) {
        const p = clamp((t - t0) / dur, 0, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.innerHTML = `${Math.round(target * eased)}${label}`;
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
      countIO.unobserve(el);
    });
  }, { threshold: 0.5 });
  $$('[data-count]').forEach(el => countIO.observe(el));

  /* next-event chip */
  function nextEvent() {
    const n = new Date(); n.setHours(0, 0, 0, 0);
    const all = [
      { d: '2026-12-21', t: '확정 공문' },
      ...COURSES.flatMap(c => c.sessions.map((s, i) => ({ d: s.date, t: `${CAMPUSES[c.campus].short} ${s.start}` }))),
      { d: '2027-01-22', t: '수련회' }
    ].filter(x => parseDate(x.d) >= n).sort((a, b) => parseDate(a.d) - parseDate(b.d));
    return all[0] || null;
  }
  const nx = nextEvent();
  if (nx) {
    const dd = parseDate(nx.d);
    $('#chipD').textContent = ddayLabel(dd);
    $('#chipN').textContent = `${dd.getMonth() + 1}/${dd.getDate()} ${WD[dd.getDay()]} · ${nx.t}`;
  }

  /* snow */
  (function snow() {
    if (reduce) return;
    const cv = $('#snow');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    let w = 0, h = 0, dpr = 1, flakes = [], raf = null, running = true;
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = Math.floor(w * dpr); cv.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(64, Math.round(w / 22));
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: Math.random() * 1.7 + 0.5,
        vy: Math.random() * 0.32 + 0.08,
        vx: (Math.random() - 0.5) * 0.22,
        a: Math.random() * 0.45 + 0.12
      }));
    }
    let last = performance.now();
    function draw(t) {
      const dt = Math.min(48, t - last); last = t;
      ctx.clearRect(0, 0, w, h);
      const light = document.documentElement.getAttribute('data-theme') === 'light';
      flakes.forEach(f => {
        f.y += f.vy * dt * 0.06;
        f.x += f.vx * dt * 0.06;
        if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
        if (f.x > w + 4) f.x = -4; if (f.x < -4) f.x = w + 4;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = light ? `rgba(47,109,146,${f.a * 0.55})` : `rgba(207,230,244,${f.a})`;
        ctx.fill();
      });
      if (running) raf = requestAnimationFrame(draw);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', () => {
      running = !document.hidden;
      if (running) { last = performance.now(); raf = requestAnimationFrame(draw); }
      else if (raf) cancelAnimationFrame(raf);
    });
    raf = requestAnimationFrame(draw);
  })();

  /* esc closes nothing critical, but keeps focus sane */
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      $$('.cal-day.sel').forEach(el => el.classList.remove('sel'));
    }
  });

  /* smooth anchor offset for older browsers */
  $$('a[href^="#"]').forEach(a => {
    a.addEventListener('click', ev => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const t = $(id);
      if (!t) return;
      ev.preventDefault();
      const top = t.getBoundingClientRect().top + window.scrollY - 70;
      window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
      history.replaceState(null, '', id);
    });
  });
})();
