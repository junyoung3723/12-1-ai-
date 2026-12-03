  /* ==================== v7 · 실전 모의고사 OMR & 10분 치트시트 ==================== */
  const V7MOCK = (typeof V7 !== 'undefined' && V7.mock) || { subjects: [], items: {}, prep: {} };
  const V7CHEAT = (typeof V7 !== 'undefined' && V7.cheat) || { subjects: [], items: {} };
  const MOCK_BY = {};
  (V7MOCK.subjects || []).forEach(s => { MOCK_BY[s.subj] = (V7MOCK.items || {})[s.subj] || []; });
  const MOCK_READY = (V7MOCK.subjects || []).filter(s => s.ready);
  const MOCK_ALL = MOCK_READY.reduce((a, s) => a.concat(MOCK_BY[s.subj].map(q => Object.assign({ subj: s.subj }, q))), []);
  const MK = 'v7.mock.';
  const mock = { key: '', title: '', items: [], i: 0, answers: {}, endsAt: 0, timer: null, done: false, retry: false };
  const cheat = { subj: ORDER[0], timer: null, left: 600 };

  const mockSaved = (key) => { const v = store.get(MK + key, null); return v && typeof v === 'object' ? v : null; };
  function mockPersist() {
    if (!mock.key || mock.retry) return;
    store.set(MK + mock.key, { answers: mock.answers, done: mock.done, endsAt: mock.endsAt });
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
      <b>${s.ready ? s.count + '문항 · ' + s.minutes + '분' : '60문항 준비 중'}</b>
      <span class="small muted">${esc(s.ready ? '5지선다 · 자동 채점 · 문항별 해설' : (s.prep ? '예비 개념 확인 ' + s.prep + '문항으로 연습' : '합류 대기'))}</span>
      ${s.ready
        ? `<button class="btn btn-sm btn-pri" data-mock-start="${esc(s.subj)}">${saved && saved.done ? '결과 보기' : (saved && Object.keys(saved.answers).length ? '이어서 풀기' : '실전 시작')}</button>
           ${doneN !== null ? `<span class="small" style="color:var(--ok)">최근 ${doneN}/${s.count} 정답</span>` : ''}`
        : `<button class="btn btn-sm" data-mock-prep="${esc(s.subj)}">예비 개념 확인</button>`}
    </div>`;
  }

  function mockView() {
    const wrong = store.get('v7wrong', []);
    return `${chrome('#/mock')}
    <main class="wrap">
      <section class="course-head"><span class="eyebrow">v7 · 파이널 실전</span>
        <h1 class="course-title">실전 모의고사 <em>OMR</em> · 60문항</h1>
        <p class="lead muted" style="margin-top:10px">실제 시험처럼 5지선다로 풀고 한 번에 채점합니다. 문항마다 정답·상세 해설·함정 포인트가 붙고, 틀린 문항은 오답 노트로 모아 다시 풀 수 있습니다. 응시 과목 3과목(정치·영어Ⅱ·미적분Ⅰ) 60문항이 준비되어 있고, 나머지 3과목은 기존 퀴즈 기반 예비 문항으로 연습합니다.</p>
        <div class="hero-cta" style="margin-top:16px">
          <button class="btn btn-pri" data-mock-start="ALL">전체 60문항 실전 (70분)</button>
          <a class="btn" href="#/cheat">10분 치트시트 →</a>
        </div>
      </section>
      <section class="sec" style="padding-top:8px">
        <div class="sec-hd"><div><h2>과목별 실전</h2><p>정치·영어Ⅱ·미적분Ⅰ은 20문항씩 완성. 나머지 3과목은 합류 대기 중입니다.</p></div></div>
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
    return `<div class="qcard mock-q">
      <div class="qtag"><span class="badge">${mock.i + 1}</span><span class="chip">${esc(q.subj || '')} · ${esc(q.unit || '')}</span>
        <span class="small muted">${mock.items.length}문항 중 ${mock.i + 1}번</span></div>
      <div class="qq">${esc(q.q)}</div>
      <div class="opts">${(q.opts || []).map((o, oi) => `<button class="opt ${pick === oi ? 'sel' : ''}" data-mock-opt="${oi}"><span class="oi">${'①②③④⑤'[oi] || oi + 1}</span><span>${esc(o)}</span></button>`).join('')}</div>
      <div class="mock-nav">
        <button class="btn btn-sm" data-mock-nav="prev" ${mock.i === 0 ? 'disabled' : ''}>← 이전</button>
        <span class="small muted">답을 고르면 자동 저장됩니다</span>
        <button class="btn btn-sm btn-pri" data-mock-nav="next" ${mock.i === last ? 'data-mock-last="1"' : ''}>${mock.i === last ? '마지막 문항 · 채점하기' : '다음 →'}</button>
      </div></div>`;
  }

  function mockOMR() {
    return mock.items.map((q, i) => {
      const on = mock.answers[i] !== undefined;
      return `<button class="omr-b ${on ? 'on' : ''} ${i === mock.i ? 'cur' : ''}" data-mock-goto="${i}" aria-label="${i + 1}번 ${on ? '답함' : '안 함'}">${i + 1}</button>`;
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

  function mockStart(key) {
    let items, title, minutes;
    if (key === 'ALL') { items = MOCK_ALL; title = '전체 실전 모의고사 60문항'; minutes = 70; }
    else { const s = V7MOCK.subjects.find(x => x.subj === key); items = MOCK_BY[key].map(q => Object.assign({ subj: key }, q)); title = key + ' 실전 모의고사 ' + items.length + '문항'; minutes = (s && s.minutes) || 20; }
    if (!items.length) return;
    mock.key = key; mock.title = title; mock.items = items; mock.i = 0; mock.retry = false;
    const saved = mockSaved(key);
    mock.answers = (saved && saved.answers) || {};
    mock.done = !!(saved && saved.done);
    mock.endsAt = (saved && !saved.done && saved.endsAt > Date.now()) ? saved.endsAt : Date.now() + minutes * 60000;
    if (mock.done) { mockResult(); return; }
    mockRender();
    if (mock.timer) clearInterval(mock.timer);
    mock.timer = setInterval(mockTick, 1000);
    mockTick();
    const host = $('#mockHost'); if (host) host.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
      <div class="omr" id="mockOMR">${mockOMR()}</div>
      <div id="mockQHost">${mockQHTML()}</div></div>`;
  }

  function mockPaintQuestion() {
    const qh = $('#mockQHost'); if (qh) qh.innerHTML = mockQHTML();
    const om = $('#mockOMR'); if (om) om.innerHTML = mockOMR();
    const pr = $('#mockProg'); if (pr) pr.textContent = mockAnswered() + '/' + mock.items.length;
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
        <div class="mr-h"><span class="badge">${i + 1}</span><span class="chip">${esc(q.subj || '')} · ${esc(q.unit || '')}</span><b>${ok ? '○' : '×'}</b></div>
        <div class="qq">${esc(q.q)}</div>
        ${ok ? '' : `<div class="small" style="margin-top:6px"><b>내 답</b> ${esc(mine)}</div>`}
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
      <h4 style="font-size:14px;margin:18px 0 10px">문항별 결과와 해설</h4>
      ${rows}
    </div>`;
    host.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
        ? `<div class="opts">${q.opts.map((o, oi) => `<div class="opt ${oi === q.a ? 'right' : ''}"><span class="oi">${'①②③④⑤'[oi] || oi + 1}</span><span>${esc(o)}</span></div>`).join('')}</div>`
        : q.type === 'ox' ? `<div class="small" style="margin-top:8px"><b>정답</b> ${q.a ? 'O' : 'X'}</div>` : `<div class="small" style="margin-top:8px"><b>정답</b> ${esc(Array.isArray(q.a) ? q.a.join(' / ') : (q.a || ''))}</div>`;
      return `<div class="qcard"><div class="qtag"><span class="badge">${i + 1}</span><span class="chip">${esc(q.unit || '')}</span></div>
        <div class="qq">${esc(q.q)}</div>${opts}
        <div class="why" style="margin-top:10px">${esc(q.why || '')}${q.trap ? `<br><b>함정</b> ${esc(q.trap)}` : ''}</div></div>`;
    }).join('');
    openSheet(`<div class="sheet" data-sheet><div class="sheet-in" role="dialog" aria-modal="true">
      <div class="sheet-hd"><div class="grab"></div>
        <div class="sheet-title"><div class="kicker">v7 · 합류 대기</div><h2>${esc(subj)} 예비 개념 확인</h2>
        <div class="sub"><span class="chip">${list.length}문항</span><span class="muted">정답·해설이 함께 표시됩니다</span></div></div>
        <button class="icon-btn" data-close aria-label="닫기">✕</button></div>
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
    const items = V7CHEAT.items || {};
    const s = cheat.subj in items ? cheat.subj : (V7CHEAT.subjects || ORDER)[0];
    const c = items[s] || { secs: [], numbers: [], traps: [] };
    return `${chrome('#/cheat')}
    <main class="wrap">
      <section class="course-head"><span class="eyebrow">v7 · 시험 직전 10분</span>
        <h1 class="course-title">초압축 벼락치기 <em>치트시트</em></h1>
        <p class="lead muted" style="margin-top:10px">6과목 핵심 공식·빈출 키워드·함정 포인트를 한 페이지로 압축했습니다. 타이머를 켜고 10분 동안 한 과목씩 훑은 뒤, 바로 모의고사로 확인하세요.</p>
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

