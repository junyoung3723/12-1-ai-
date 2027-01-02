/* ==========================================================================
   청진기 × {2035} TIME — 정준영 진로발견 포트폴리오 · app.js (vanilla JS)
   ========================================================================== */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, fb) { try { const v = localStorage.getItem(k); return v === null ? fb : JSON.parse(v); } catch (e) { return fb; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* noop */ } }
  };

  /* ======================================================================
     DATA — 손글씨 워크북에서 옮긴 내용
     ====================================================================== */
  const WISHES = [
    { no: 1, text: '20대에 10억 벌기', age: 29 },
    { no: 2, text: '세계 일주 해보기', age: 30 },
    { no: 3, text: '에베레스트 정상 올라가기', age: 25 },
    { no: 4, text: '가족 모두 미국 여행 다녀오기', age: 22 },
    { no: 5, text: '자녀 4명 가족 꾸리기', age: 50 },
    { no: 6, text: '박사 학위 취득하기', age: 35 },
    { no: 7, text: '나만의 AI 개발하기', age: 22 },
    { no: 8, text: '오로라 직접보기', age: 27 },
    { no: 9, text: '책 출판하기', age: 40 },
    { no: 10, text: '20대에 결혼하기', age: 29 }
  ];

  const TYPES = {
    R: { name: '현실형', tags: '신체활동 · 기계적성', keys: '실험 · 설명 · 운동 · 손재주 · 만들기', tip: '튼튼', score: 8 },
    I: { name: '탐구형', tags: '사고력 · 논리성', keys: '한가지 관찰 · 논리 · 추상 · 연구', tip: '다기능', score: 5 },
    A: { name: '예술형', tags: '독창성 · 심미성', keys: '상상력 · 감수성', tip: '예쁜', score: 1 },
    S: { name: '사회형', tags: '사회성 · 친화성', keys: '사람과 이야기 · 협동 · 상호 · 희생', tip: '유행하는', score: 2 },
    E: { name: '진취형', tags: '외향성 · 설득력', keys: '리더십 · 경쟁력 · 명예', tip: '있어 보이는', score: 0 },
    C: { name: '관습형', tags: '성실성 · 구체성', keys: '규칙 · 계획', tip: '모나미', score: 0 }
  };
  const TYPE_ORDER = ['R', 'I', 'A', 'S', 'E', 'C'];
  const TOTALS = { R: 8, I: 5, A: 1, S: 2, E: 0, C: 0 };
  const MAX_SCORE = 8;

  const MATRIX = [
    { name: '서비스직', R: 1, I: 1, A: 'x' },
    { name: '비즈니스직', R: 1, A: 1 },
    { name: '행정직', R: 1, I: 1 },
    { name: '기술직', R: 1, S: 1 },
    { name: '활동직', R: 1, I: 1 },
    { name: '과학직', R: 1, S: 1 },
    { name: '문화직', R: 1, I: 1 },
    { name: '예능직', R: 1, I: 1 }
  ];

  const JOBS = [
    { no: 1, name: '항공 공학 기술자', type: 'IC', dept: '기계공학과, 항공학과', mark: '△' },
    { no: 2, name: '환경공학 기술자', type: 'RI', dept: '기계공학과, 에너지계열 공학과', mark: '△' },
    { no: 3, name: '기계 공학 기술자', type: 'RC', dept: '기계, 자동화, 에너지계열, 화학공학과' },
    { no: 4, name: '재료 공학 기술자', type: 'RI', dept: '금속, 신소재, 반도체, 금속공학과', mark: '△' },
    { no: 5, name: '생명 정보학자', type: 'CI', dept: '생명공학과' },
    { no: 6, name: '운동선수', type: 'RE', dept: '운동학과' },
    { no: 7, name: '유전공학 연구원', type: 'IA', dept: '유전공학과' },
    { no: 8, name: '생명공학 기술자', type: 'IR', dept: '생명공학과' },
    { no: 9, name: '건축사', type: 'RA', dept: '건축학과, 건축공학과' },
    { no: 10, name: '경호원', type: 'RE', dept: '경호학과, 체육학과' },
    { no: 11, name: '고객관리 시스템(CRM) 전문가', type: 'SE', dept: '경영학과, 경영정보학과' },
    { no: 12, name: '기상 연구원', type: 'IC', dept: '대기과학과, 환경공학과', mark: '△' },
    { no: 13, name: '데이터 베이스 관리자', type: 'CR', dept: '컴퓨터공학과, 데이터 사이언스학과', mark: '△' },
    { no: 14, name: '반도체 공학 기술자', type: 'IR', dept: '반도체공학과, 전자공학과', mark: '△' },
    { no: 15, name: '비디오 저널리스트', type: 'SR', dept: '미디어커뮤니케이션학과, 방송영상학과', mark: '△' },
    { no: 16, name: '사진작가', type: 'AE', dept: '사진학과, 영상학과' },
    { no: 17, name: '사회 복지사', type: 'SC', dept: '사회복지학과' },
    { no: 18, name: '산업 공학 기술자', type: 'IE', dept: '산업공학과' },
    { no: 19, name: '토목공학 기술자', type: 'SR', dept: '토목공학과, 환경건설공학과' },
    { no: 20, name: '폐기물 처리 기술자', type: 'RC', dept: '환경공학과, 화학공학과' },
    { no: 21, name: '편집 기사', type: 'CA', dept: '영상방송학과, 미디어학과' },
    { no: 22, name: '항공 교통 관제사', type: 'CR', dept: '항공운항학과, 항공교통물류학과' },
    { no: 23, name: '해양 기술자', type: 'IR', dept: '해양공학과' },
    { no: 24, name: '환경공학 기술자', type: 'RI', dept: '환경공학과, 환경시스템공학과', mark: '△', final: true },
    { no: 25, name: '전기 및 전자 설비 전문가', type: 'RI', dept: '전기공학과, 전자공학과', final: true },
    { no: 26, name: '정보 보호 전문가', type: 'IC', dept: '정보보호학과, 사이버보안학과' },
    { no: 27, name: '직업군인', type: 'RE', dept: '군사학과', hand: true },
    { no: 28, name: '제품 디자이너', type: 'AE', dept: '산업디자인학과', hand: true },
    { no: 29, name: '촬영감독', type: 'EA', dept: '영상학과', hand: true }
  ];

  const CHECK = [
    { q: '이 일을 하면 할수록 뿌듯한 성취감을 느낄 것이다.', m: [1, 0, 1] },
    { q: '지금, 가장 먼저 하고 싶은 일이다.', m: [1, 0, 0] },
    { q: '힘은 들더라도 포기하고 싶은 생각이 들지 않을 것이다.', m: [1, 1, 1] },
    { q: '다른 무엇보다도 이 일만큼은 간절히 하고 싶다.', m: [1, 0, 0] },
    { q: '같은 노력이라면 이 일을 쉽게 해낼 것이다.', m: [1, 0, 1] },
    { q: '경제적인 안정 및 자립을 지속할 수 있을 것이다.', m: [0, 1, 1] },
    { q: '이 일을 하기 위해 현재 준비하고 있다. (시간, 노력 등)', m: [1, 0, 0] }
  ];
  const CHECK_RANK = [1, 3, 2];
  const SCORES = [
    { rank: 1, name: '환경공학 기술자', sub: '최종 희망직업 · RI형', score: 6, top: true },
    { rank: 2, name: '직업군인', sub: '손글씨로 더한 후보 · RE형', score: 4 },
    { rank: 3, name: '전기 및 전자 설비 전문가', sub: 'RI형', score: 2 }
  ];

  const W5H = [
    { k: 'WHEN 언제', v: '매일 아침 7시' },
    { k: 'WHERE 어디서', v: '내가 자는 곳 어디에서나 (기숙사, 집)' },
    { k: 'WHO 누구와', v: '나 자신과' },
    { k: 'WHAT 무엇을', v: '아침에 일찍 기상하는 것을' },
    { k: 'HOW 어떻게', v: '하루도 빠짐없이 일찍 일어난다' },
    { k: 'WHY 왜', v: '하루의 시작은 빠를수록 남들보다 얻는 이익이 많기 때문에' }
  ];

  const TIMELINE = [
    { y: '2028', v: '환경공학과 입학' },
    { y: '2032', v: '대학졸업' },
    { y: '2033', v: '저비용 AI 환경시스템 구축' },
    { y: '2034', v: '사진·기록집 출간' },
    { y: '2035', v: '환경공학기술자' }
  ];

  const QA = [
    { q: 'TIME 올해의 인물로 선정된 이유는?', a: '기후·환경문제를 개선하고 AI로 분석하는 시스템을 만들어 지역의 대기·수질 문제를 줄이고, 그 기술을 모두에게 공개할 수 있도록 했기 때문이다.' },
    { q: '이 일을 하면서 가장 어려웠던 점은?', a: '처음엔 자신이 없었고 측정과 회로, 소프트웨어 등이 잘 안 될 때 버티는 시간이 힘들었다.' },
    { q: '그러나 이를 극복할 수 있었던 이유는?', a: '잘 안 될 때 포기하지 않고 실패한 과정을 그대로 적어두었고, 곁에서 다시 해보라고 말해주는 좋은 사람들과 가족들이 있었기 때문이다.' },
    { q: '지금까지 이 일을 해오면서 제게 준 선물은?', a: 'AI에게 끌려가는 사람이 아니라 AI를 도구로 써서 내 아이디어를 현실로 만드는 엔지니어의 감각과 자신감이다.' },
    { q: '그리고 가족(소중한 사람)에게 준 선물은?', a: '직접 만든 환경·생활 기술로 가족이 일상을 편하게 지내드렸고, 온 가족 모두 해외여행을 다녀왔습니다.' },
    { q: '이 사회에 도움을 준 일은?', a: '비싼 설비가 없는 작은 지역과 학교에서도 쓸 수 있는 저비용 AI 환경 관측 시스템을 오픈소스로 나눔. 청소년들에게 공학과 AI를 잘 다루는 법을 나누었습니다.' }
  ];

  const GALLERY = {
    timesheet: { src: 'img/05-time-sheet.jpg', title: 'TIME {2035} — 손그림 원본', cap: '2026.12.24 워크북 TIME 면 · 연필과 볼펜으로 그린 표지와 여섯 문답' },
    anime: { src: 'img/time-anime.jpg', title: 'TIME {2035} — 애니화 일러스트', cap: '손그림 TIME 표지를 컬러 애니 화풍으로 다시 그린 판' },
    pencil4: { src: 'img/time-pencil-4cut.jpg', title: '연필 포트폴리오 — 4컷', cap: '플레이트 01 · 2028 입학 / 2035 현장 AI 엔지니어 / 버킷리스트 달성 / 나눔 ‘올해의 인물’' },
    pencilcross: { src: 'img/time-pencil-cross.jpg', title: '연필 포트폴리오 — 좌우교차', cap: '플레이트 02 · 같은 네 컷을 이야기와 함께 좌우로 번갈아 배치한 판' },
    cover: { src: 'img/01-cover.jpg', title: '표지 — 청진기', cap: '「청소년들이여! 진로발견으로 기운차게」 (FindMine) · 태인고등학교 2학년 2반 정준영(2208)' },
    sp12: { src: 'img/02-spread-01-02.jpg', title: '① 버킷리스트 10 · ② 직업 26선', cap: '소원 10개와 달성 나이, 직업 26선 + 손글씨 3개, 최종 진로 흥미 유형 RI' },
    sp34: { src: 'img/03-spread-03-04.jpg', title: '③ 진로흥미 RI · ④ 직업 선택과 윤리', cap: 'R 8 · I 5 · A 1 · S 2 · E 0 · C 0 · 육각형 모나미 메모 · 후보 점수 6 · 2 · 4' },
    sp56: { src: 'img/04-spread-05-06.jpg', title: '⑤ 희망진로 결정 · ⑥ 5W1H', cap: '산업 E · M · 전남대 환경에너지공학과 vs 서울시립대 환경공학부 · 매일 아침 7시 서약' }
  };
  const GALLERY_ORDER = ['timesheet', 'anime', 'pencil4', 'pencilcross', 'cover', 'sp12', 'sp34', 'sp56'];

  /* ======================================================================
     01 · BUCKET LIST
     ====================================================================== */
  const WISH_KEY = 'career2035.wishes.v1';
  const birth = new Date(2009, 4, 15);
  const now = new Date();
  const ageNow = now.getFullYear() - birth.getFullYear() - (now < new Date(now.getFullYear(), birth.getMonth(), birth.getDate()) ? 1 : 0);

  let wishChecked = new Set((store.get(WISH_KEY, []) || []).filter((n) => typeof n === 'number'));
  let wishSort = 'orig';
  const wishList = $('#wishList');

  function renderWishes() {
    const items = WISHES.slice().sort((a, b) => wishSort === 'age' ? (a.age - b.age || a.no - b.no) : (a.no - b.no));
    wishList.innerHTML = items.map((w) => {
      const on = wishChecked.has(w.no);
      return `<li class="wish${on ? ' done' : ''}" data-no="${w.no}">
        <button type="button" class="chkbtn" role="checkbox" aria-checked="${on}" aria-label="${w.no}번 소원 ${esc(w.text)}, ${w.age}세 — 달성 체크">✓</button>
        <span class="wmain"><span class="wno">${String(w.no).padStart(2, '0')}</span><span class="wtext">${esc(w.text)}</span></span>
        <span class="wage"><b>${w.age}세</b><span>${w.age - ageNow}년 뒤</span></span>
      </li>`;
    }).join('');
  }

  function wishFacts() {
    const ages = WISHES.map((w) => w.age);
    const min = Math.min.apply(null, ages), max = Math.max.apply(null, ages);
    const first = WISHES.filter((w) => w.age === min).map((w) => w.text).join(', ');
    const last = WISHES.filter((w) => w.age === max).map((w) => w.text).join(', ');
    const counts = {};
    ages.forEach((a) => { counts[a] = (counts[a] || 0) + 1; });
    const dup = Object.keys(counts).filter((a) => counts[a] > 1).map((a) => a + '세 ' + counts[a] + '개').join(', ');
    return `<li><b>가장 이른 소원 · ${min}세</b><br>${esc(first)}</li>
            <li><b>가장 늦은 소원 · ${max}세</b><br>${esc(last)}</li>
            <li><b>겹치는 나이</b><br>${esc(dup)}</li>`;
  }

  function updateWishPanel() {
    const n = wishChecked.size;
    $('#wishCount').textContent = String(n);
    $('#wishBar').style.width = (n / WISHES.length * 100) + '%';
    $('#wishReset').disabled = n === 0;
    $('#wishFacts').innerHTML = wishFacts();
  }

  if (wishList) {
    renderWishes();
    updateWishPanel();
    wishList.addEventListener('click', (e) => {
      const btn = e.target.closest('.chkbtn');
      if (!btn) return;
      const li = btn.closest('.wish');
      const no = Number(li.getAttribute('data-no'));
      if (wishChecked.has(no)) wishChecked.delete(no); else wishChecked.add(no);
      const on = wishChecked.has(no);
      li.classList.toggle('done', on);
      btn.setAttribute('aria-checked', String(on));
      store.set(WISH_KEY, Array.from(wishChecked));
      updateWishPanel();
    });
    $$('.sbtn').forEach((b) => {
      b.addEventListener('click', () => {
        wishSort = b.getAttribute('data-sort');
        $$('.sbtn').forEach((x) => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
        renderWishes();
      });
    });
    $('#wishReset').addEventListener('click', () => {
      wishChecked = new Set();
      store.set(WISH_KEY, []);
      renderWishes();
      updateWishPanel();
    });
  }

  /* ======================================================================
     02 · RI RADAR CHART
     ====================================================================== */
  const radar = $('#radar');
  const typeDetail = $('#typeDetail');
  let currentType = 'R';

  function typeDetailHTML(t) {
    const d = TYPES[t], sc = TOTALS[t];
    const key = (t === 'R' || t === 'I');
    return `<div class="td-letter">${t}</div>
      <div>
        <div class="td-name">${esc(d.name)} ${t}</div>
        <div class="td-tags">${esc(d.tags)} · 모나미 ‘${esc(d.tip)}’</div>
      </div>
      <p class="td-key">${esc(d.keys)}</p>
      <div class="td-meter">
        <div class="td-track"><i class="${key ? 'key' : ''}" style="width:${sc / MAX_SCORE * 100}%"></i></div>
        <span class="td-val">${sc} / ${MAX_SCORE}점</span>
      </div>`;
  }

  function selectType(t) {
    currentType = t;
    $$('.rnode', radar).forEach((n) => {
      const on = n.getAttribute('data-type') === t;
      n.classList.toggle('is-on', on);
      n.setAttribute('aria-pressed', String(on));
    });
    typeDetail.innerHTML = typeDetailHTML(t);
  }

  function buildRadar() {
    if (!radar) return;
    const cx = 210, cy = 210, R = 132;
    const pt = (i, r) => {
      const a = (-90 + i * 60) * Math.PI / 180;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    };
    let h = '';
    [0.25, 0.5, 0.75, 1].forEach((k) => {
      const pts = TYPE_ORDER.map((_, i) => pt(i, R * k).map((v) => v.toFixed(1)).join(',')).join(' ');
      h += `<polygon class="ring${k === 1 ? ' outer' : ''}" points="${pts}"/>`;
    });
    TYPE_ORDER.forEach((_, i) => {
      const p = pt(i, R);
      h += `<line class="axis" x1="${cx}" y1="${cy}" x2="${p[0].toFixed(1)}" y2="${p[1].toFixed(1)}"/>`;
    });
    const dpts = TYPE_ORDER.map((t, i) => pt(i, R * TOTALS[t] / MAX_SCORE).map((v) => v.toFixed(1)).join(',')).join(' ');
    h += `<polygon class="data" points="${dpts}"/>`;
    TYPE_ORDER.forEach((t, i) => {
      const sc = TOTALS[t];
      const p = pt(i, R * sc / MAX_SCORE);
      const cls = sc === 0 ? 'vdot zero' : ((t === 'R' || t === 'I') ? 'vdot key' : 'vdot');
      h += `<circle class="${cls}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${sc === 0 ? 3.5 : 5}"/>`;
    });
    TYPE_ORDER.forEach((t, i) => {
      const lab = pt(i, 160), sco = pt(i, 187), hit = pt(i, 148);
      h += `<g class="rnode" data-type="${t}" tabindex="0" role="button" aria-pressed="false" aria-label="${t} ${esc(TYPES[t].name)} ${TOTALS[t]}점">
        <circle class="hit" cx="${hit[0].toFixed(1)}" cy="${hit[1].toFixed(1)}" r="30"/>
        <circle class="ringmark" cx="${hit[0].toFixed(1)}" cy="${hit[1].toFixed(1)}" r="23"/>
        <text class="hlab" x="${lab[0].toFixed(1)}" y="${(lab[1] + 7).toFixed(1)}">${t}</text>
        <text class="hscore" x="${sco[0].toFixed(1)}" y="${(sco[1] + 4).toFixed(1)}">${TOTALS[t]}점</text>
      </g>`;
    });
    radar.innerHTML = h;

    $$('.rnode', radar).forEach((node) => {
      node.addEventListener('click', () => selectType(node.getAttribute('data-type')));
      node.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectType(node.getAttribute('data-type')); }
      });
    });
    selectType(currentType);
  }

  function buildMonami() {
    const ul = $('#monamiList');
    if (!ul) return;
    ul.innerHTML = TYPE_ORDER.map((t) => `<li class="${t === 'C' ? 'c' : ''}"><b>${t}</b><span>${esc(TYPES[t].tip)}</span></li>`).join('');
  }

  function buildMatrix() {
    const tb = $('#matrixBody');
    if (!tb) return;
    let h = '';
    MATRIX.forEach((row) => {
      h += `<tr><td>${esc(row.name)}</td>`;
      TYPE_ORDER.forEach((t) => {
        const v = row[t];
        if (v === 'x') h += '<td><span class="mx" aria-label="표시 없음">✕</span></td>';
        else if (v === 1) h += '<td><span class="mdot" aria-label="점"></span></td>';
        else h += '<td><span class="mempty" aria-hidden="true">·</span></td>';
      });
      h += '</tr>';
    });
    h += `<tr class="mrow-total"><td>합계</td>${TYPE_ORDER.map((t) => `<td>${TOTALS[t]}</td>`).join('')}</tr>`;
    tb.innerHTML = h;
  }

  buildRadar();
  buildMonami();
  buildMatrix();

  /* ======================================================================
     02 · JOB EXPLORER
     ====================================================================== */
  const FILTERS = [
    { id: 'all', label: '전체', test: () => true },
    { id: 'ri', label: 'RI형', test: (j) => j.type === 'RI' },
    { id: 'final', label: '○ 최종 후보', test: (j) => !!j.final },
    { id: 'interest', label: '△ 관심', test: (j) => j.mark === '△' },
    { id: 'hand', label: '손글씨 추가', test: (j) => !!j.hand }
  ];
  let jobFilter = 'all';
  let jobQuery = '';
  const jobList = $('#jobList');
  const jobChips = $('#jobChips');
  const jobCount = $('#jobCount');
  const jobSearch = $('#jobSearch');

  function renderJobChips() {
    if (!jobChips) return;
    jobChips.innerHTML = FILTERS.map((f) => {
      const cnt = JOBS.filter(f.test).length;
      return `<button type="button" class="jchip${f.id === jobFilter ? ' on' : ''}" data-f="${f.id}" aria-pressed="${f.id === jobFilter}">${esc(f.label)} <b>${cnt}</b></button>`;
    }).join('');
  }

  function renderJobs() {
    if (!jobList) return;
    const f = FILTERS.find((x) => x.id === jobFilter) || FILTERS[0];
    const q = jobQuery.trim().toLowerCase();
    const list = JOBS.filter(f.test).filter((j) => {
      if (!q) return true;
      return (j.name + ' ' + j.type + ' ' + j.dept + ' ' + (j.hand ? '손글씨' : '')).toLowerCase().indexOf(q) !== -1;
    });
    jobCount.textContent = list.length + '개 표시 중 / 전체 ' + JOBS.length + '개 · 직업목록표 213개 중 고른 26개 + 손글씨 3개';
    if (!list.length) {
      jobList.innerHTML = '<li class="jobempty">검색 결과가 없다. 다른 낱말이나 유형(예: RI, 환경)으로 찾아보자.</li>';
      return;
    }
    jobList.innerHTML = list.map((j) => {
      let badges = '';
      if (j.final) badges += '<span class="badge ri">RI 최종후보</span>';
      if (j.mark === '△') badges += `<span class="badge int">${j.final ? '△' : '관심 △'}</span>`;
      if (j.hand) badges += '<span class="badge hand">손글씨</span>';
      return `<li class="job${j.final ? ' isfinal' : ''}">
        <span class="jno">${String(j.no).padStart(2, '0')}</span>
        <span class="jname">${esc(j.name)}<span class="jtype">${esc(j.type)}</span></span>
        <span class="jdept">${esc(j.dept)}</span>
        <span class="jbadges">${badges}</span>
      </li>`;
    }).join('');
  }

  if (jobChips) {
    renderJobChips();
    renderJobs();
    jobChips.addEventListener('click', (e) => {
      const b = e.target.closest('.jchip');
      if (!b) return;
      jobFilter = b.getAttribute('data-f');
      renderJobChips();
      renderJobs();
    });
    jobSearch.addEventListener('input', () => { jobQuery = jobSearch.value; renderJobs(); });
  }

  /* ======================================================================
     03 · CHOICE — score bars + checklist table
     ====================================================================== */
  function buildScores() {
    const box = $('#scoreBars');
    if (!box) return;
    box.innerHTML = SCORES.map((s) => `<div class="sbar${s.top ? ' top' : ''}" style="--w:${(s.score / CHECK.length * 100).toFixed(1)}%">
      <span class="srank" aria-label="${s.rank}순위">${s.rank}</span>
      <div class="sname">${esc(s.name)}<small>${esc(s.sub)}</small></div>
      <div class="strack" role="img" aria-label="${esc(s.name)} ${s.score}점 (7점 만점)"><i></i></div>
      <div class="sscore">${s.score}<span>/7점</span></div>
    </div>`).join('');
  }

  function buildCheckTable() {
    const tb = $('#checkBody');
    if (!tb) return;
    let h = '';
    CHECK.forEach((row, i) => {
      h += `<tr><td class="ctq"><i>${String(i + 1).padStart(2, '0')}</i>${esc(row.q)}</td>`;
      row.m.forEach((v) => {
        h += `<td><span class="ctmark${v ? ' on' : ''}" aria-label="${v ? '체크' : '비어 있음'}"></span></td>`;
      });
      h += '</tr>';
    });
    const totals = [0, 0, 0];
    CHECK.forEach((r) => r.m.forEach((v, i) => { totals[i] += v; }));
    tb.innerHTML = h + `<tr class="ctsum"><td>합계점수</td>${totals.map((t) => `<td>${t}</td>`).join('')}</tr>`
      + `<tr class="ctrank"><td>최종순위</td>${CHECK_RANK.map((r) => `<td>${r}</td>`).join('')}</tr>`;
  }

  buildScores();
  buildCheckTable();

  /* ======================================================================
     05 · 5W1H + STAMP
     ====================================================================== */
  function buildW5H() {
    const ul = $('#w5h');
    if (!ul) return;
    ul.innerHTML = W5H.map((w) => `<li><span class="k">${esc(w.k)}</span><p class="v">${esc(w.v)}</p></li>`).join('');
  }
  buildW5H();

  const STAMP_KEY = 'career2035.stamps.v1';
  const stampBtn = $('#stampBtn');
  const stampLog = $('#stampLog');
  let stamps = store.get(STAMP_KEY, []);
  if (!Array.isArray(stamps)) stamps = [];

  function todayStr() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function renderStamps() {
    if (!stampLog) return;
    if (!stamps.length) { stampLog.innerHTML = ''; return; }
    stampLog.innerHTML = stamps.slice(-12).map((s) => `<span class="stamp">${esc(s.slice(5).replace('-', '.'))}</span>`).join('')
      + `<span class="mininote" style="margin:0 0 0 4px">도장 ${stamps.length}개</span>`;
  }
  if (stampBtn) {
    renderStamps();
    stampBtn.addEventListener('click', () => {
      const t = todayStr();
      if (stamps.indexOf(t) === -1) {
        stamps.push(t);
        store.set(STAMP_KEY, stamps);
      }
      renderStamps();
      const ico = $('.stamp-ico', stampBtn);
      if (ico) { ico.animate([{ transform: 'rotate(-6deg) scale(1)' }, { transform: 'rotate(-6deg) scale(1.28)' }, { transform: 'rotate(-6deg) scale(1)' }], { duration: 380, easing: 'ease-out' }); }
    });
  }

  /* ======================================================================
     06 · TIME — timeline, Q&A, tabs
     ====================================================================== */
  function buildTimeline() {
    const ol = $('#timeline');
    if (!ol) return;
    ol.innerHTML = TIMELINE.map((t) => `<li><span class="ty">${esc(t.y)}</span><p class="tv">${esc(t.v)}</p></li>`).join('');
  }
  function buildQA() {
    const ol = $('#qalist');
    if (!ol) return;
    ol.innerHTML = QA.map((x, i) => `<li class="qa">
      <span class="qn">QUESTION ${String(i + 1).padStart(2, '0')}</span>
      <p class="qq">${esc(x.q)}</p>
      <p class="qa2"><span class="ql">A.</span>${esc(x.a)}</p>
    </li>`).join('');
  }
  buildTimeline();
  buildQA();

  const tabs = $$('.tab');
  const video = $('#timeVideo');
  function activateTab(name) {
    tabs.forEach((t) => {
      const on = t.getAttribute('data-tab') === name;
      t.classList.toggle('on', on);
      t.setAttribute('aria-selected', String(on));
      t.setAttribute('tabindex', on ? '0' : '-1');
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) { panel.hidden = !on; panel.classList.toggle('on', on); }
    });
    if (name !== 'video' && video && !video.paused) video.pause();
  }
  if (tabs.length) {
    tabs.forEach((t, idx) => {
      t.addEventListener('click', () => activateTab(t.getAttribute('data-tab')));
      t.addEventListener('keydown', (e) => {
        let next = null;
        if (e.key === 'ArrowRight') next = tabs[(idx + 1) % tabs.length];
        else if (e.key === 'ArrowLeft') next = tabs[(idx - 1 + tabs.length) % tabs.length];
        else if (e.key === 'Home') next = tabs[0];
        else if (e.key === 'End') next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); next.focus(); activateTab(next.getAttribute('data-tab')); }
      });
    });
  }

  /* ======================================================================
     LIGHTBOX
     ====================================================================== */
  const lb = $('#lightbox');
  const lbImg = $('#lbImg');
  const lbTitle = $('#lbTitle');
  const lbCount = $('#lbCount');
  const lbCap = $('#lbCap');
  let lbIndex = 0;
  let lbLastFocus = null;

  function lbShow(key) {
    lbIndex = GALLERY_ORDER.indexOf(key);
    if (lbIndex < 0) lbIndex = 0;
    lbPaint();
    if (lb.hidden) {
      lbLastFocus = document.activeElement;
      lb.hidden = false;
      document.body.classList.add('lb-open');
      $('#lbClose').focus();
    }
  }
  function lbPaint() {
    const key = GALLERY_ORDER[lbIndex];
    const item = GALLERY[key];
    lbImg.src = item.src;
    lbImg.alt = item.title + ' — ' + item.cap;
    lbTitle.textContent = item.title;
    lbCap.textContent = item.cap;
    lbCount.textContent = (lbIndex + 1) + ' / ' + GALLERY_ORDER.length;
  }
  function lbStep(d) {
    lbIndex = (lbIndex + d + GALLERY_ORDER.length) % GALLERY_ORDER.length;
    lbPaint();
  }
  function lbClose() {
    if (lb.hidden) return;
    lb.hidden = true;
    document.body.classList.remove('lb-open');
    lbImg.removeAttribute('src');
    if (lbLastFocus && typeof lbLastFocus.focus === 'function') lbLastFocus.focus();
  }

  $$('[data-lb]').forEach((el) => {
    el.addEventListener('click', () => lbShow(el.getAttribute('data-lb')));
    el.addEventListener('keydown', (e) => {
      if (el.tagName !== 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        lbShow(el.getAttribute('data-lb'));
      }
    });
  });
  if (lb) {
    $('#lbClose').addEventListener('click', lbClose);
    $('#lbPrev').addEventListener('click', () => lbStep(-1));
    $('#lbNext').addEventListener('click', () => lbStep(1));
    lb.addEventListener('click', (e) => { if (e.target === lb) lbClose(); });
    document.addEventListener('keydown', (e) => {
      if (lb.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); lbClose(); }
      else if (e.key === 'ArrowLeft') lbStep(-1);
      else if (e.key === 'ArrowRight') lbStep(1);
      else if (e.key === 'Tab') {
        const f = $$('button', lb).filter((b) => b.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ======================================================================
     REVEAL · PROGRESS · SCROLLSPY
     ====================================================================== */
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('in'));
  }

  const progressBar = $('#progressBar');
  const navLinks = $$('#navchips a');
  const sections = navLinks.map((a) => document.getElementById(a.getAttribute('data-nav'))).filter(Boolean);
  let ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const y = window.scrollY || doc.scrollTop;
      if (progressBar) progressBar.style.width = (max > 0 ? Math.min(100, y / max * 100) : 0) + '%';
      const probe = y + window.innerHeight * 0.38;
      let cur = null;
      sections.forEach((s) => { if (s.offsetTop <= probe) cur = s.id; });
      navLinks.forEach((a) => a.classList.toggle('on', a.getAttribute('data-nav') === cur));
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
})();
