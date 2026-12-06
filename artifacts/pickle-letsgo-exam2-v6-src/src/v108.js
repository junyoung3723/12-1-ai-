  /* ══════════════════════════════════════════════════════════════════════
     V108 — 2026-12-06 (pickle-letsgo) · 추가 기능 20가지 · 교과서 7개 · 강의 영상 7편
       · #/plus10 허브를 20가지로 확장(01~10은 v99 기능 그대로, 11~20 신규)
       · #/textbooks — 7개 교과서 단원·쪽수별 핵심 정리(원문 스캔 아님을 명시)
       · #/lectures — 과목별 강의 영상 7편(1분 30초~3분, TTS 내레이션)
       · 5단원 「카메라와 워커」 흔적은 빌드에서 제거된다.
     ══════════════════════════════════════════════════════════════════════ */

  const V108_LEC = [
    ['독서와작문', '독서와작문', 'lec1.mp4', 'https://exam2-lec-vid-1.deed.page/', '제목·주제 판정법, 악의 평범성, 로봇의 도덕적 지위, 주제 통합 6단계'],
    ['물리학Ⅰ', '물리학Ⅰ', 'lec2.mp4', 'https://exam2-lec-vid-1.deed.page/', '전기용량·정전기·자기장·광전효과·파동의 경로차'],
    ['정치', '정치', 'lec3.mp4', 'https://exam2-lec-vid-1.deed.page/', '입헌주의, 정부 형태 비교, 국회의 권한, 헌법재판소'],
    ['영어Ⅱ', '영어Ⅱ', 'lec4.mp4', 'https://exam2-lec-vid-1.deed.page/', '어법 밑줄형, 간접 의문문, 가정법, 빈칸 추론'],
    ['생명과학', '생명과학', 'lec5.mp4', 'https://exam2-lec-vid-2.deed.page/', '항상성, 세포 분열·감수분열, 유전자 빈도, 분류 8단계'],
    ['미적분Ⅰ', '미적분Ⅰ', 'lec6.mp4', 'https://exam2-lec-vid-2.deed.page/', '극한·연속, 미분, 정적분의 성질, 넓이와 부피'],
    ['전체 총정리', '전체', 'lec7.mp4', 'https://exam2-lec-vid-2.deed.page/', '3일 6교시 시간표와 과목별 마지막 점검'],
  ];

  /* ─────────────── 20가지 기능 ─────────────── */
  const F20_ROUTINE_ITEMS = ['수험표·학생증 확인', '컴퓨터용 사인펜 2자루', '아날로그 시계', '물·간식', '화장실 다녀오기', '휴대전화 전원 끄기', '시험범위 마지막 훑기', '오답 카드 3장 보기', '호흡 4초·6초 5회', '“아는 것부터 푼다” 다짐'];
  const F20_COND = 'f20cond', F20_WORD = 'f20word', F20_ALLOC = 'f20alloc', F20_ROUTE = 'f20route', F20_ROUTINE = 'f20routine';

  function f20SubjectSel(attr, cur) {
    return `<select class="f20-sel" data-${attr} aria-label="과목 선택">${(EXAM_SUBJECTS || ORDER).map(s => `<option value="${esc(s)}"${s === cur ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>`;
  }
  function f20Drill(subj) {
    const s = subj && ORDER.includes(subj) ? subj : ORDER[0];
    const list = ((V7CHEAT.items || {})[s] || {}).numbers || [];
    const st = store.get('f20drill', {}) || {};
    const i = list.length ? (Number(st[s] || 0) % list.length) : 0;
    const item = list[i] || '이 과목에 정리된 공식·수치가 없습니다.';
    const open = !!st['open_' + s];
    return `<div class="f20-row">${f20SubjectSel('f20-drill-subj', s)}<span class="f20-muted">${list.length}개 중 ${list.length ? i + 1 : 0}번째</span></div>
      <div class="f20-drill ${open ? 'open' : ''}" data-f20-drill-card><div class="d-q">${esc(item)}</div><div class="d-mask">눌러서 정답 확인</div></div>
      <div class="f20-row"><button class="f20-btn" data-f20-drill="next">다음</button><button class="f20-btn" data-f20-drill="open">정답 보기</button>
        <span class="f20-muted">외운 개수 ${Object.keys(st).filter(k => k.indexOf('open_') < 0).length}</span></div>`;
  }
  function f20Template(subj) {
    const s = subj && ORDER.includes(subj) ? subj : ORDER[0];
    const it = (V7CHEAT.items || {})[s] || { secs: [] };
    const secs = (it.secs || []).slice(0, 3);
    const body = [`[${s} 서술형 답안 4단]`,
      '1) 질문이 요구한 개념어를 첫 문장에 그대로 쓴다.',
      '2) 정의 → 근거 → 사례 순서로 두 문장.',
      secs.length ? '3) 핵심: ' + secs.map(x => x.t).join(' / ') : '3) 수업에서 밑줄 친 개념을 넣는다.',
      '4) 마지막 문장은 결론 한 줄로 맺고, 분량의 80%를 채운다.'].join('\n');
    return `<div class="f20-row">${f20SubjectSel('f20-tpl-subj', s)}<button class="f20-btn" data-f20-copy="${esc(body)}">복사</button></div>
      <pre class="f20-pre">${esc(body)}</pre>
      <p class="f20-muted">빈칸이 있으면 감점입니다. 모르는 문항도 4단 중 1·2단은 반드시 씁니다.</p>`;
  }
  function f20Alloc() {
    const a = store.get(F20_ALLOC, { n: 20, min: 40, score: 100 }) || {};
    const per = a.n ? (a.min * 60 / a.n) : 0;
    return `<div class="f20-grid3">
      <label>문항 수<input class="f20-in" type="number" min="1" max="100" value="${esc(a.n)}" data-f20-alloc="n"></label>
      <label>시험 시간(분)<input class="f20-in" type="number" min="5" max="120" value="${esc(a.min)}" data-f20-alloc="min"></label>
      <label>배점 합<input class="f20-in" type="number" min="10" max="200" value="${esc(a.score)}" data-f20-alloc="score"></label>
    </div>
    <div class="f20-kpis"><div><b>${per.toFixed(0)}초</b><span>문항당</span></div>
      <div><b>${(per / 60).toFixed(1)}분</b><span>문항당(분)</span></div>
      <div><b>${a.n ? (a.min / a.n * 3).toFixed(1) : '–'}분</b><span>3문항 묶음</span></div>
      <div><b>${a.n ? (a.score / a.n).toFixed(1) : '–'}점</b><span>문항당 배점</span></div></div>
    <p class="f20-muted">1지문·1문항에 ${per.toFixed(0)}초. 막히면 표시하고 넘어가 마지막 5분을 검토에 남기세요.</p>`;
  }
  function f20Retry() {
    const arr = store.get('wrong', []) || [];
    if (!arr.length) return '<div class="f20-empty">아직 저장된 오답이 없습니다. 모의고사를 풀면 자동으로 모입니다.</div>';
    const st = store.get('f20retry', { i: 0, show: false }) || { i: 0, show: false };
    const i = Math.min(st.i || 0, arr.length - 1);
    const w = arr[i];
    const keys = ['①', '②', '③', '④', '⑤'];
    return `<p class="f20-muted">${i + 1} / ${arr.length} · ${esc(w.subj || '')} ${esc(w.at || '')}</p>
      <div class="f20-q">${esc(w.q)}</div>
      <ol class="f20-opts">${(w.opts || []).map((o, k) => `<li class="${st.show && k === Number(w.a) ? 'a' : ''}">${keys[k] || ''} ${esc(o)}</li>`).join('')}</ol>
      ${st.show ? `<p class="f20-ans">정답 ${keys[Number(w.a)] || esc(w.a)} · ${esc(w.why || '')}</p>` : ''}
      <div class="f20-row"><button class="f20-btn" data-f20-retry="show">정답 보기</button><button class="f20-btn" data-f20-retry="next">다음</button>
        <button class="f20-btn" data-f20-retry="del">이 문항 지우기</button></div>`;
  }
  function f20Words() {
    const arr = store.get(F20_WORD, []) || [];
    const st = store.get('f20wordq', { i: 0, show: false }) || {};
    const q = arr[st.i % Math.max(1, arr.length)];
    return `<div class="f20-row"><input class="f20-in" id="f20wWord" placeholder="단어·개념" aria-label="단어"><input class="f20-in" id="f20wMean" placeholder="뜻·설명" aria-label="뜻">
      <button class="f20-btn pri" data-f20-word="add">추가</button></div>
      ${arr.length ? `<div class="f20-wordq"><b>${esc(q.w)}</b><span>${st.show ? esc(q.m) : '뜻 보기 →'}</span></div>
      <div class="f20-row"><button class="f20-btn" data-f20-word="show">뜻 보기</button><button class="f20-btn" data-f20-word="next">다음</button></div>
      <ul class="f20-list">${arr.map((x, i) => `<li><b>${esc(x.w)}</b> — ${esc(x.m)} <button class="f20-x" data-f20-word="del" data-i="${i}" aria-label="삭제">×</button></li>`).join('')}</ul>`
      : '<div class="f20-empty">단어를 추가하면 뜻을 가린 퀴즈가 시작됩니다.</div>'}`;
  }
  function f20Cond() {
    const arr = store.get(F20_COND, []) || [];
    const last = arr[0];
    return `<div class="f20-grid3">
      <label>어젯밤 취침<input class="f20-in" type="time" id="f20Bed" value="${last ? esc(last.bed) : '01:00'}"></label>
      <label>오늘 기상<input class="f20-in" type="time" id="f20Wake" value="${last ? esc(last.wake) : '07:00'}"></label>
      <label>컨디션<select class="f20-sel" id="f20Feel">${[5, 4, 3, 2, 1].map(n => `<option value="${n}"${last && +last.feel === n ? ' selected' : ''}>${n} / 5</option>`).join('')}</select></label>
    </div>
    <div class="f20-row"><button class="f20-btn pri" data-f20-cond="save">오늘 기록</button><span class="f20-muted">${arr.length}일 기록</span></div>
    ${arr.length ? `<ul class="f20-list">${arr.slice(0, 7).map(x => `<li><b>${esc(x.date)}</b> ${esc(x.bed)}→${esc(x.wake)} · ${x.h}시간 · 컨디션 ${x.feel}/5</li>`).join('')}</ul>` : ''}
    <p class="f20-muted">시험 전날은 7시간 이상, 카페인은 취침 8시간 전까지. 컨디션이 3 미만이면 오늘은 암기보다 문제 풀이로 전환하세요.</p>`;
  }
  function f20Focus() {
    const on = store.get('f20focus', null);
    return `<p class="f20-muted">25분 집중 · 5분 휴식. 전체 화면 타이머로 다른 화면을 가립니다.</p>
      <div class="f20-row"><button class="f20-btn pri" data-f20-focus="25">25분 집중</button><button class="f20-btn" data-f20-focus="10">10분</button><button class="f20-btn" data-f20-focus="50">50분</button></div>
      <p class="f20-muted">${on ? '진행 중: ' + esc(on) : '오늘 누적 집중 ' + ((store.get('f20focusn', 0) || 0)) + '회'}</p>`;
  }
  function f20Route() {
    const r = store.get(F20_ROUTE, { dep: '08:20', min: 15, buf: 10 }) || {};
    const dep = r.dep.split(':').map(Number), total = dep[0] * 60 + dep[1] + Number(r.min);
    const arr = String(Math.floor(total / 60) % 24).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0');
    const start = String(Math.floor((total + Number(r.buf)) / 60) % 24).padStart(2, '0') + ':' + String((total + Number(r.buf)) % 60).padStart(2, '0');
    return `<div class="f20-grid3">
      <label>집 출발<input class="f20-in" type="time" value="${esc(r.dep)}" data-f20-route="dep"></label>
      <label>이동(분)<input class="f20-in" type="number" min="1" max="120" value="${esc(r.min)}" data-f20-route="min"></label>
      <label>도착 여유(분)<input class="f20-in" type="number" min="0" max="60" value="${esc(r.buf)}" data-f20-route="buf"></label></div>
      <div class="f20-kpis"><div><b>${arr}</b><span>도착</span></div><div><b>${start}</b><span>교실 입실</span></div><div><b>${esc(r.dep)}</b><span>출발</span></div></div>
      <p class="f20-muted">1교시 09:10 시작 기준. 도착 후 10분은 화장실·준비물 점검에 씁니다.</p>`;
  }
  function f20Routine() {
    const st = store.get(F20_ROUTINE, {}) || {};
    const done = F20_ROUTINE_ITEMS.filter((_, i) => st[i]).length;
    return `<p class="f20-muted">${done} / ${F20_ROUTINE_ITEMS.length} 완료 · 시험장에서 순서대로 확인하세요.</p>
      <ul class="f20-check">${F20_ROUTINE_ITEMS.map((t, i) => `<li><button class="f20-tick ${st[i] ? 'on' : ''}" data-f20-routine="${i}" aria-pressed="${!!st[i]}">${st[i] ? '✓' : ''}</button>${esc(t)}</li>`).join('')}</ul>`;
  }
  function f20Emergency() {
    const n = typeof d1Next === 'function' ? d1Next() : null;
    const s = n && n.slot && n.slot.subjs && n.slot.subjs[0] ? n.slot.subjs[0] : EXAM_SUBJECTS[0];
    const cms = CM.comments.filter(c => c.subj === s && c.importance === 'high').slice(0, 3);
    const nums = (((V7CHEAT.items || {})[s] || {}).numbers || []).slice(0, 3);
    return `<p class="f20-muted">다음 시험 <b>${esc(s)}</b> — 시험 5분 전에 이 세 줄만 보세요.</p>
      <ol class="f20-emg">${cms.map(c => `<li>${esc(c.clean)}</li>`).join('')}</ol>
      <ul class="f20-nums">${nums.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      <p class="f20-muted">모르면 넘기고, 아는 것부터. 빈칸은 감점입니다.</p>`;
  }
  function v108Hub() {
    const safe = (fn, fb) => { try { return fn(); } catch (e) { return fb || '<div class="f20-empty">불러오지 못했습니다.</div>'; } };
    const feats = [
      ['암기 플래시카드', '개념 28장 + 코멘트 카드', () => safe(() => v99FlashCardHTML())],
      ['과목별 5분 벼락치기 타이머', '5·10·25분 카운트다운', () => safe(() => v99TimerHTML())],
      ['집중 백색소음 믹서', '화이트·브라운·빗소리', () => safe(() => v99NoisePanel())],
      ['암기 가림막(7모드)', '블러·셀로판·마스킹·초성·빈칸·커튼·전체', () => safe(() => v99MaskPanel())],
      ['목표 점수·2028 5등급 계산기', '5등급 주력 + 9등급 환산', () => safe(() => `<div class="v99-score" id="v99ScoreHost">${v99ScoreRows()}</div>`)],
      ['시험장 준비물 체크리스트', '반입 금지 전자기기까지', () => safe(() => v99PrepPanel())],
      ['손글씨 암기 스크래치패드', '펜 3색·지우개', () => safe(() => v99PadPanel())],
      ['시험 3일 타임라인', '다음 교시까지 남은 시간', () => safe(() => v99TlPanel())],
      ['오답·별표 복습 큐', '저장된 답안에서 자동', () => safe(() => v99QueuePanel())],
      ['1페이지 압축 인쇄', 'A4 두 단 · PDF 저장', () => `<div class="f20-row"><a class="f20-btn pri" href="#/cheat">한 페이지 압축 열기</a><span class="f20-muted">6가지 보기 · 인쇄 버튼</span></div>`],
      ['공식 암기 드릴', '공식·수치를 가리고 떠올리기', () => f20Drill(store.get('f20drillSubj', null))],
      ['서술형 답안 4단 템플릿', '개념어→정의→근거→결론', () => f20Template(store.get('f20tplSubj', null))],
      ['시험 시간 배분 계산기', '문항당 초·배점 계산', () => f20Alloc()],
      ['오답 재시험', '틀린 문항만 다시 풀 기', () => f20Retry()],
      ['단어장', '단어·뜻 저장 + 가림 퀴즈', () => f20Words()],
      ['컨디션·수면 로그', '취침·기상·컨디션 7일', () => f20Cond()],
      ['집중 방해 차단 타이머', '전체 화면 25·10·50분', () => f20Focus()],
      ['시험장 동선 계산', '출발→도착→입실', () => f20Route()],
      ['시험장 루틴 10체크', '순서대로 확인', () => f20Routine()],
      ['시험 5분 전 긴급 카드', '다음 과목 3줄 요약', () => f20Emergency()],
    ];
    return `${chrome('#/plus10')}
    <main class="wrap f20-wrap">
      <section class="course-head">
        <span class="eyebrow">추가 기능 · 20가지</span>
        <h1 class="course-title">시험 준비 <em>20가지</em> 도구</h1>
        <p class="lead muted" style="margin-top:8px">모두 이 기기에서 바로 동작하고, 값은 <code>localStorage</code>에 저장됩니다. 카드를 누르면 펼쳐집니다.</p>
      </section>
      <div class="f20-grid">${feats.map(([t, d, fn], i) => `<details class="f20" ${i < 2 ? 'open' : ''}>
        <summary><span class="no">${String(i + 1).padStart(2, '0')}</span><b>${esc(t)}</b><small>${esc(d)}</small></summary>
        <div class="bd">${fn()}</div></details>`).join('')}</div>
    </main>${footer()}`;
  }

  /* ─────────────── 교과서 7개 ─────────────── */
  const V108_TB = {
    '독서와작문': { book: '독서와 작문 (천재교육, 천경록) · 단원 번호는 2022 개정 목차 기준', units: [['4단원', '다양한 관점으로 읽기와 쓰기 — 아이히만과 악의 평범성', '쪽수 확인 중', ['4-(1) 아이히만과 악의 평범성', '사유의 무능력·말하기의 무능력', '주장·근거·예상 반론']], ['4단원', '다양한 관점으로 읽기와 쓰기 — 타자에 대한 상상력', '쪽수 확인 중', ['4-(2) 타자에 대한 상상력', '경계 존중·맥락 읽기', '모름의 인정']], ['5단원', '깨달음을 얻는 읽기와 쓰기 — 로봇, 마음 그리고 우리', '쪽수 확인 중', ['5-(1) 로봇, 마음 그리고 우리 (신상규)', '실재론적 관점(속성) vs 관계론적 관점(관계)', '도덕적 지위의 조건']], ['5단원', '깨달음을 얻는 읽기와 쓰기 — 안테나를 안으로도 향하게 하라', '쪽수 확인 중', ['5-(2) 최인아 수필', '수필 vs 일기(해석 vs 기록)', '태도의 전환']], ['6단원', '미래를 여는 독서와 작문', '쪽수 확인 중', ['6-(1) 인류의 미래에 관한 두 가지 관점', '한국 비무장 지대의 교훈', '6-(2) 뉴스레터로 보는 기후 위기']]] },
    '물리학Ⅰ': { book: '물리학Ⅰ (비상교육) · 공식 범위는 98~194쪽(2-1-3 축전기의 활용 ~ 3-2-3 시간 팽창과 길이 수축)', units: [['2단원', '전기와 자기 — 축전기의 활용', '98쪽부터', ['전기용량 C=Q/V', '평행판 C=εS/d', '충전·방전']], ['2단원', '자성체 · 전류의 자기장', '98~166쪽 안', ['강자성·상자성·반자성', '직선·원형 전류의 자기장', '전자기 유도(패러데이·렌츠)']], ['3단원', '파동과 빛 — 굴절·간섭', '167~194쪽', ['굴절·전반사', '경로차와 간섭', '빛의 이중성']], ['3단원', '물질의 이중성 · 에너지띠와 반도체', '98~194쪽 안', ['드브로이 파장 λ=h/mv', '에너지띠·pn 접합', '문턱 진동수']], ['3단원', '특수 상대성 이론(범위의 끝)', '3-2-3 시간 팽창·길이 수축까지(~194쪽)', ['동시성의 상대성', '시간 팽창 Δt=γΔt₀', '길이 수축 L=L₀/γ']], ['참고', '광전효과(교과서 195~210쪽)', '공식 범위 밖 · 수업·모의고사에는 포함', ['E=hc/λ', '일함수 W', '세기는 광자 수']]] },
    '정치': { book: '정치 (2022 개정) · 공식 범위 Ⅰ~Ⅲ, 시민단체(NGO) 단원은 제외', units: [['Ⅰ', '시민 생활과 정치', '쪽수 확인 중', ['정치의 의미·기능', '민주주의의 이념과 모델', '국가·헌법의 기본 원리', '기본권의 내용과 제한']], ['Ⅱ', '정치 과정과 참여', '쪽수 확인 중', ['정치 과정과 시민 참여', '정당·이익집단(NGO는 제외)', '선거와 선거 제도', '미디어와 여론']], ['Ⅲ', '민주 국가의 정부 형태', '쪽수 확인 중', ['대통령제·의원내각제·2원집정부제', '국회·대통령·법원', '헌법재판소', '지방 자치']]] },
    '영어Ⅱ': { book: '영어Ⅱ (능률교육)', units: [['Lesson 3', 'Life is Sum of Choices', '교과서 해당 단원', ['선택과 결과', '가정법', '간접 의문문']], ['Lesson 4', 'Create a Greener Tomorrow', '교과서 해당 단원', ['e-waste', '환경 문제', '어법 밑줄형']], ['10월', '고2 전국 모의고사', '모의고사 지문', ['빈칸 추론', '순서 배열', '어휘·어법']]] },
    '생명과학': { book: '생명과학Ⅰ (비상교육) · 공식 범위 120~199쪽', units: [['Ⅱ', '항상성과 몸의 조절 — 병원체와 방어작용', '120~127쪽', ['병원체 4종(세균·바이러스·원생생물·곰팡이)', '1·2·3차 방어', '염증·식세포·인터페론']], ['Ⅱ', '항원항체반응과 백신', '~128~135쪽', ['항원-항체 특이성', 'ABO 응집 판정', '능동(백신)·수동(항체 주입)']], ['Ⅲ', '염색체와 유전자', '~136~150쪽', ['DNA와 유전자', '대립유전자', '염색체 구조']], ['Ⅲ', '생식세포의 형성과 유전적 다양성', '~151~164쪽(159쪽 핵심)', ['체세포분열 vs 감수분열', '교차·독립적 분리', '비분리']], ['Ⅲ', '생물의 진화', '165~172쪽', ['다윈 자연선택설 4단계', '유전자풀·4요인', '병목·창시자 효과']], ['Ⅲ', '생물의 분류체계', '173~180쪽', ['계통수 읽기', '분류 8단계', '3역 6계·이명법']], ['Ⅲ', '식물과 동물의 분류', '181~199쪽', ['식물 4단계', '동물 9문', '발생·선구/후구']]] },
    '미적분Ⅰ': { book: '미적분Ⅰ (비상교육) · 공식 범위는 87~159쪽(Ⅱ-03 함수의 증가와 감소·극대와 극소 ~ Ⅲ. 적분)', units: [['Ⅰ', '함수의 극한과 연속', '범위 밖(참고)', ['함수의 극한', '연속의 정의']], ['Ⅱ', '미분 — 미분계수와 도함수', '87쪽부터', ['평균변화율·미분계수', '도함수']], ['Ⅱ', '도함수의 활용(1)', '87~95쪽', ['증가·감소', '극대·극소', '그래프 개형']], ['Ⅱ', '도함수의 활용(2)', '96~107쪽', ['최대·최소', '방정식·부등식', '속도와 가속도']], ['Ⅲ', '적분 — 부정적분과 정적분', '108~134쪽', ['부정적분 +C', '정적분의 성질(134쪽)', '기함수·대칭']], ['Ⅲ', '정적분의 활용', '135~159쪽', ['넓이(곡선과 x축·두 곡선)', '속도와 거리']]] },
    '법과사회': { book: '법과 사회 (비상교육)', units: [['Ⅰ', '법의 이념과 원리', '10~48쪽', ['정의·평등·자유', '죄형법정주의', '소급효 금지']], ['Ⅱ', '개인 생활과 법', '50~92쪽', ['민법·계약', '불법행위', '가족법']], ['Ⅲ', '사회 생활과 법', '94~136쪽', ['근로기준법', '법정 근로시간', '임금 지급 원칙']]] },
  };
  function v108Textbooks() {
    const subs = Object.keys(V108_TB);
    const cur = store.get('tbSubj', subs[0]);
    const s = subs.includes(cur) ? cur : subs[0];
    const tb = V108_TB[s];
    return `${chrome('#/textbooks')}
    <main class="wrap tb-wrap">
      <section class="course-head">
        <span class="eyebrow">교과서 7개 · 단원·쪽수 정리</span>
        <h1 class="course-title">교과서 <em>단원 순서</em>로 정리</h1>
        <p class="lead muted" style="margin-top:8px">공식 시험범위의 단원·쪽수 순서에 맞춰 핵심 개념·공식·학습 포인트를 정리했습니다. <b>교과서 원문 스캔 이미지가 아니라 정리본</b>이므로, 지문 원문은 교과서로 확인하세요.</p>
      </section>
      <div class="tb-tabs">${subs.map(x => `<button class="tb-tab ${x === s ? 'on' : ''}" data-tb-subj="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      <div class="tb-book"><b>${esc(tb.book)}</b><span>${esc(s)} · ${tb.units.length}개 단원</span></div>
      <div class="tb-units">${tb.units.map(([no, title, pages, points]) => `<article class="tb-unit">
        <div class="tb-uh"><span class="tb-no">${esc(no)}</span><b>${esc(title)}</b><span class="tb-pages">${esc(pages)}</span></div>
        <ul>${points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
        <div class="tb-links"><a href="#/comments">이 단원 시험 신호 →</a><a href="#/cheat">한 페이지 압축 →</a></div>
      </article>`).join('')}</div>
      <p class="tb-note">※ 본 화면은 수업 전사·공식 시험범위·교과서 목차를 바탕으로 한 <b>요약 정리</b>입니다. 교과서 본문 사진이나 스캔을 대체하지 않습니다.</p>
    </main>${footer()}`;
  }

  /* ─────────────── 강의 영상 7편 ─────────────── */
  function v108Lectures() {
    return `${chrome('#/lectures')}
    <main class="wrap lv-wrap">
      <section class="course-head">
        <span class="eyebrow">강의 영상 · 7편</span>
        <h1 class="course-title">영상 하나로 <em>시험 정리</em></h1>
        <p class="lead muted" style="margin-top:8px">과목별 핵심을 한국어 내레이션과 슬라이드로 엮은 1분 30초~3분 강의입니다. 재생하면 그 과목의 시험 정리가 한 번에 됩니다. 데이터가 없는 부분은 만들지 않았습니다.</p>
      </section>
      <div class="lv-grid">${V108_LEC.map(([name, subj, file, base, desc], i) => `<article class="lv-card">
        <video controls preload="metadata" playsinline poster="${esc(base)}lec${i + 1}.jpg" src="${esc(base + file)}"></video>
        <div class="lv-meta"><span class="lv-no">${String(i + 1).padStart(2, '0')}</span><b>${esc(name)}</b><span class="lv-sub">${esc(subj)}</span></div>
        <p>${esc(desc)}</p>
      </article>`).join('')}</div>
    </main>${footer()}`;
  }

  /* ─────────────── 이벤트 ─────────────── */
  document.addEventListener('click', (e) => {
    const t = e.target; if (!t || !t.closest) return;
    const tb = t.closest('[data-tb-subj]');
    if (tb) { e.preventDefault(); store.set('tbSubj', tb.getAttribute('data-tb-subj')); route(); return; }
    const d = t.closest('[data-f20-drill]');
    if (d) {
      const st = store.get('f20drill', {}) || {};
      const s = store.get('f20drillSubj', ORDER[0]);
      const list = ((V7CHEAT.items || {})[s] || {}).numbers || [];
      if (d.getAttribute('data-f20-drill') === 'next') st[s] = (Number(st[s] || 0) + 1) % Math.max(1, list.length);
      else st['open_' + s] = st['open_' + s] ? 0 : 1;
      store.set('f20drill', st); route(); return;
    }
    const cp = t.closest('[data-f20-copy]');
    if (cp) {
      const txt = cp.getAttribute('data-f20-copy');
      try { navigator.clipboard.writeText(txt); } catch (err) { }
      cp.textContent = '복사됨'; return;
    }
    const rt = t.closest('[data-f20-retry]');
    if (rt) {
      const arr = store.get('wrong', []) || []; const st = store.get('f20retry', { i: 0, show: false }) || { i: 0, show: false };
      const a = rt.getAttribute('data-f20-retry');
      if (a === 'show') st.show = true;
      if (a === 'next') { st.i = (st.i + 1) % Math.max(1, arr.length); st.show = false; }
      if (a === 'del') { arr.splice(st.i, 1); store.set('wrong', arr); st.i = 0; st.show = false; }
      store.set('f20retry', st); route(); return;
    }
    const wd = t.closest('[data-f20-word]');
    if (wd) {
      const a = wd.getAttribute('data-f20-word'); const arr = store.get(F20_WORD, []) || []; const st = store.get('f20wordq', { i: 0, show: false }) || {};
      if (a === 'add') { const w = ($('#f20wWord') || {}).value, m = ($('#f20wMean') || {}).value; if (w && m) { arr.unshift({ w, m }); store.set(F20_WORD, arr.slice(0, 200)); } }
      if (a === 'show') st.show = true;
      if (a === 'next') { st.i = (st.i + 1) % Math.max(1, arr.length); st.show = false; }
      if (a === 'del') { arr.splice(Number(wd.getAttribute('data-i')), 1); store.set(F20_WORD, arr); }
      store.set('f20wordq', st); route(); return;
    }
    const cd = t.closest('[data-f20-cond]');
    if (cd) {
      const bed = ($('#f20Bed') || {}).value || '01:00', wake = ($('#f20Wake') || {}).value || '07:00', feel = ($('#f20Feel') || {}).value || '3';
      const [bh, bm] = bed.split(':').map(Number), [wh, wm] = wake.split(':').map(Number);
      let h = (wh * 60 + wm) - (bh * 60 + bm); if (h < 0) h += 1440;
      const arr = store.get(F20_COND, []) || [];
      arr.unshift({ date: new Date().toISOString().slice(5, 10), bed, wake, feel, h: (h / 60).toFixed(1) });
      store.set(F20_COND, arr.slice(0, 30)); route(); return;
    }
    const fo = t.closest('[data-f20-focus]');
    if (fo) {
      const min = Number(fo.getAttribute('data-f20-focus'));
      v108FocusRun(min); return;
    }
    const rr = t.closest('[data-f20-routine]');
    if (rr) { const st = store.get(F20_ROUTINE, {}) || {}; const i = rr.getAttribute('data-f20-routine'); st[i] = st[i] ? 0 : 1; store.set(F20_ROUTINE, st); route(); return; }
  });
  document.addEventListener('change', (e) => {
    const t = e.target; if (!t || !t.getAttribute) return;
    const a = t.getAttribute('data-f20-alloc');
    if (a) { const s = store.get(F20_ALLOC, { n: 20, min: 40, score: 100 }) || {}; s[a] = Number(t.value) || 0; store.set(F20_ALLOC, s); route(); return; }
    const r = t.getAttribute('data-f20-route');
    if (r) { const s = store.get(F20_ROUTE, { dep: '08:20', min: 15, buf: 10 }) || {}; s[r] = t.value; store.set(F20_ROUTE, s); route(); return; }
    const ds = t.getAttribute('data-f20-drill-subj');
    if (ds) { store.set('f20drillSubj', t.value); route(); return; }
    const ts = t.getAttribute('data-f20-tpl-subj');
    if (ts) { store.set('f20tplSubj', t.value); route(); return; }
  });
  function v108FocusRun(min) {
    let ov = document.getElementById('f20FocusOv');
    if (ov) ov.remove();
    ov = document.createElement('div');
    ov.id = 'f20FocusOv';
    ov.innerHTML = `<div class="fo-in"><span>집중</span><b id="foT">${min}:00</b><button class="fo-x" aria-label="끝내기">그만</button></div>`;
    document.body.appendChild(ov);
    let left = min * 60;
    const tk = setInterval(() => {
      left--;
      const b = document.getElementById('foT'); if (b) b.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
      if (left <= 0) { clearInterval(tk); ov.remove(); store.set('f20focusn', (store.get('f20focusn', 0) || 0) + 1); route(); }
    }, 1000);
    ov.querySelector('.fo-x').onclick = () => { clearInterval(tk); ov.remove(); };
  }


  /* ─────────────── 인포그래픽 아래 시험 해설 블로그 ─────────────── */
  function if8Blog(l) {
    const note = (typeof AINOTE !== 'undefined' && AINOTE[l.id]) || null;
    const cms = CM.comments.filter(c => c.lec === l.id);
    const hi = cms.filter(c => c.importance === 'high').slice(0, 4);
    const traps = (typeof D1_TRAP === 'function') ? [] : [];
    if (!note && !cms.length) return '';
    const line = note && note.line ? note.line : (cms[0] ? cms[0].clean : '');
    return `<section class="if8-blog">
      <div class="if8-b-k">이 회차 시험 해설 · 블로그</div>
      <h3>${esc(l.title || l.subject)}</h3>
      <p class="if8-b-lead">${line ? `<span class="cm-neon">${esc(line)}</span>` : ''}</p>
      ${note && note.concept ? `<div class="if8-b-sec"><b>개념 정리</b><p>${esc(String(note.concept).slice(0, 520))}</p></div>` : ''}
      ${note && note.points && note.points.length ? `<div class="if8-b-sec"><b>출제 포인트</b><ul>${note.points.slice(0, 5).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      ${note && note.traps && note.traps.length ? `<div class="if8-b-sec trap"><b>함정</b><ul>${note.traps.slice(0, 4).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      ${hi.length ? `<div class="if8-b-sec"><b>선생님 시험 신호</b><ul class="if8-b-q">${hi.map(c => `<li data-op-sig="${esc(c.id)}"><span>${esc(c.clean)}</span><small>${esc(c.topic)} · ${esc(c.date.slice(5))}</small></li>`).join('')}</ul></div>` : ''}
    </section>`;
  }

  /* ─────────────── 비시험범위 보관함(묵음) ─────────────── */
  function v108Muted() {
    const list = (typeof MUTED !== 'undefined' && MUTED) ? MUTED : [];
    const bySubj = {};
    list.forEach(m => { (bySubj[m.subj] = bySubj[m.subj] || []).push(m); });
    return `${chrome('#/muted')}
    <main class="wrap mu-wrap">
      <section class="course-head">
        <span class="eyebrow">비시험범위 보관함 · 묵음 중</span>
        <h1 class="course-title">공부 화면에서 <em>빠진 기록</em></h1>
        <p class="lead muted" style="margin-top:8px">시험범위가 아닌 회차는 <b>삭제하지 않고</b> 기본 화면에서만 묵음 처리했습니다. 필요할 때만 여기서 펼쳐 보세요. 평소 홈·강의·코멘트·치트시트·D-1에는 나오지 않습니다.</p>
      </section>
      ${Object.keys(bySubj).map(s => `<section class="mu-sec"><h3>${esc(s)} <span>${bySubj[s].length}개</span></h3>
        ${bySubj[s].map(m => `<details class="mu-item"><summary><b>${esc(m.title)}</b><span>${esc(m.date)} ${m.p ? m.p + '교시' : ''} · 신호 ${m.comments}건</span><i>${esc(m.reason)}</i></summary>
          <div class="mu-bd"><p>이 회차는 <b>${esc(m.reason)}</b>로 분류되어 기본 학습 화면에서 묵음 처리되었습니다. 데이터는 보관 중이며, 시험 공부에는 쓰지 않습니다.</p>
          <p class="mu-id">회차 ID <code>${esc(m.id)}</code> · 코멘트 ${m.comments}건</p></div></details>`).join('')}
      </section>`).join('') || '<div class="empty">묵음 처리된 회차가 없습니다.</div>'}
      <p class="mu-note">※ 묵음 기준: 비응시 참고 과목(법과사회), 5단원 문학, 1분 발표·PPT·환경독서 에세이·책 읽기 등 수행평가 안내 회차.</p>
    </main>${footer()}`;
  }

  function v108After(h) {
    try {
      const app = $('#app');
      if (!app) return;
      const hh = String(h || '');
      document.documentElement.classList.toggle('scrollhdr', hh === '#/info8' || hh === '#/lectures' || hh === '#/textbooks' || hh === '#/muted' || hh.indexOf('#/lecture/') === 0);
      if (h === '#/textbooks') app.innerHTML = v108Textbooks();
      else if (h === '#/lectures') app.innerHTML = v108Lectures();
      else if (h === '#/muted') app.innerHTML = v108Muted();
      else if (h === '#/data' || h === '#/archive') {
        const main = app.querySelector('main.wrap');
        if (main && !main.querySelector('.mu-link')) {
          main.insertAdjacentHTML('beforeend', `<section class="sec mu-link"><a class="mu-card" href="#/muted"><b>비시험범위 보관함 · 묵음 중</b><span>${(typeof MUTED !== 'undefined' ? MUTED.length : 0)}개 회차 — 법과사회 참고, 5단원 문학, 수행평가 안내. 기본 화면에서는 숨김.</span></a></section>`);
        }
      }
    } catch (e) { }
  }

  /* V108_END */
