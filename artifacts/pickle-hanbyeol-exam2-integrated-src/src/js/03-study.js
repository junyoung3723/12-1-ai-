/* =========================================================================
   학습 — ① 30분 타이머 + 플래시카드  ② 암기 가림막 + 랜덤 퀴즈
   ========================================================================= */
let T = store.get('timer', null);
if (!T) T = { subject: ORDER[0], total: 1800, remain: 1800, running: false, endAt: 0, idx: 0, flip: false, log: { date: todayKey(), minutes: 0, sessions: 0, cards: 0 } };
if (!T.log || T.log.date !== todayKey()) T.log = { date: todayKey(), minutes: 0, sessions: 0, cards: 0 };
if (T.running && T.endAt) {
  T.remain = Math.max(0, Math.round((T.endAt - Date.now()) / 1000));
  if (T.remain <= 0) { T.running = false; T.endAt = 0; T.remain = 0; }
}
const saveT = () => store.set('timer', T);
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
const deckOf = s => DECKS[s] || ALLCARDS;
const fmtTime = sec => pad2(Math.floor(sec / 60)) + ':' + pad2(sec % 60);
function ringSVG(subj, frac) {
  const c = GCOL[subj] || ['#4338ca', '#2563eb'];
  const R = 88, C = 2 * Math.PI * R;
  return `<svg viewBox="0 0 200 200" aria-hidden="true">
    <defs><linearGradient id="tmGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs>
    <circle cx="100" cy="100" r="${R}" fill="none" stroke="rgba(255,255,255,.13)" stroke-width="11"/>
    <circle id="tmArc" cx="100" cy="100" r="${R}" fill="none" stroke="url(#tmGrad)" stroke-width="11"
      stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - frac)).toFixed(1)}"
      style="transition:stroke-dashoffset .3s linear"/></svg>`;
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

/* ---- 타이머 ---- */
function openTimer() {
  if (ovTick) { clearInterval(ovTick); ovTick = null; }
  if (!T.idx || T.idx >= deckOf(T.subject).length) T.idx = 0;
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
    <p class="sub" style="margin:2px 2px 0">카드를 넘기며 “알고 있음”을 누르면 진도에 반영됩니다. 시간이 끝나면 알림음과 함께 세션이 저장됩니다.</p>`;
  const foot = `
    <div class="row" style="gap:6px">
      <button class="btn btn-sm" type="button" id="tmPrev" aria-label="이전 카드">←</button>
      <button class="btn btn-sm" type="button" id="tmFlip">카드 뒤집기</button>
      <button class="btn btn-sm" type="button" id="tmNext">다음 →</button>
      <button class="btn btn-sm btn-grad" type="button" id="tmKnow" style="flex:1">알고 있음 ✓</button>
    </div>`;
  openOverlay({ title: '⏱ 직전 30분 집중 타이머', sub: '과목을 고르고 시작 — 카드가 세션 내내 붙어 나옵니다', body, foot, onMount: bindTimer });
  paintTimerCard(); paintTimer(); startTick();
}
function bindTimer() {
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
    if (T.remain === 0) T.remain = T.total;
    if (T.running) { T.remain = Math.max(0, Math.round((T.endAt - Date.now()) / 1000)); T.running = false; T.endAt = 0; }
    else { T.running = true; T.endAt = Date.now() + T.remain * 1000; }
    saveT(); paintTimer(); startTick();
  });
  $('#tmReset').addEventListener('click', () => { T.running = false; T.endAt = 0; T.remain = T.total; saveT(); paintTimer(); });
  $('#tmPlus').addEventListener('click', () => { T.total += 300; T.remain += 300; if (T.running) T.endAt += 300000; saveT(); paintTimer(); });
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
    if (cards[card.id] !== 'know') T.log.cards++;
    cards[card.id] = 'know'; store.set('cards', cards);
    T.idx = (T.idx + 1) % deckOf(T.subject).length; T.flip = false; saveT();
    paintTimerCard(); paintTimer(); refreshProgress();
    toast('“알고 있음” 저장 · 진도 반영');
  });
}
function paintTimer() {
  const t = $('#tmTime'); if (!t) return;
  t.textContent = fmtTime(T.remain);
  const ph = $('#tmPhase');
  if (ph) ph.textContent = T.running ? '진행 중' : (T.remain === T.total ? '준비' : (T.remain === 0 ? '완료' : '일시정지'));
  const arc = $('#tmArc');
  if (arc) { const C = 2 * Math.PI * 88; arc.setAttribute('stroke-dashoffset', String(C * (1 - (T.total ? T.remain / T.total : 0)))); }
  const lab = $('#tmSubjLab'); if (lab) lab.textContent = T.subject + ' · ' + (T.idx + 1) + '/' + deckOf(T.subject).length + ' 카드';
  const st = $('#tmStart'); if (st) { st.textContent = T.running ? '⏸ 일시정지' : '▶ 시작'; st.classList.toggle('btn-grad', !T.running); }
  const m = $('#tmMin'), s = $('#tmSes'), c = $('#tmCards');
  if (m) m.textContent = T.log.minutes; if (s) s.textContent = T.log.sessions; if (c) c.textContent = T.log.cards;
}
function paintTimerCard() {
  const el = $('#tmCard'); if (!el) return;
  const deck = deckOf(T.subject); const card = deck[T.idx]; if (!card) return;
  el.classList.toggle('show', !!T.flip);
  el.innerHTML = `<div class="u">${esc(card.unit)}</div>
    <div class="q">${esc(card.q)}</div>
    <div class="a">${cardFieldsHTML(card)}</div>
    <div class="fc-hint" style="${T.flip ? 'display:none' : ''}">“카드 뒤집기”로 답 확인</div>`;
}
function startTick() {
  if (ovTick) clearInterval(ovTick);
  ovTick = setInterval(() => {
    if (!T.running) return;
    T.remain = Math.max(0, Math.round((T.endAt - Date.now()) / 1000));
    paintTimer();
    if (T.remain <= 0) {
      T.running = false; T.endAt = 0;
      T.log.minutes += Math.round(T.total / 60); T.log.sessions++; T.log.date = todayKey();
      saveT(); paintTimer(); beep();
      const ov = $('#ovBody');
      if (ov) ov.insertAdjacentHTML('afterbegin', `<div class="card card-pad" style="border-color:rgba(52,211,153,.6);margin-bottom:10px">
        <b style="color:var(--ok)">세션 완료 — ${Math.round(T.total / 60)}분</b>
        <div class="sub" style="margin:4px 0 0">오늘 누적 ${T.log.minutes}분 · 완료 ${T.log.sessions}회 · 카드 ${T.log.cards}장. 저장했습니다.</div></div>`);
      toast('⏱ ' + Math.round(T.total / 60) + '분 세션 완료');
      clearInterval(ovTick); ovTick = null;
    }
  }, 250);
}

/* ---- 플래시카드 ---- */
let F = { subject: ORDER[0], idx: 0, flip: false };
function openFlash(subj, cardId) {
  F.subject = subj || F.subject;
  const deck = deckOf(F.subject);
  F.idx = cardId ? Math.max(0, deck.findIndex(c => c.id === cardId)) : 0;
  F.flip = !!cardId;
  openOverlay({ title: '🗂 과목별 상세 플래시카드', sub: '정의 · 공식 · 사례 · 비교 · 함정까지 한 장에', body: '', foot: '', onMount: paintFlash });
}
function paintFlash() {
  const deck = deckOf(F.subject); const card = deck[F.idx];
  const marks = store.get('cards', {}); const book = store.get('book', {}).cards || {};
  const known = deck.filter(c => marks[c.id] === 'know').length;
  const body = `
    <div class="chips" id="fcSubj">${ORDER.map(s => `<button class="chip ${s === F.subject ? 'on' : ''}" type="button" data-subj="${s}" style="--g:${GVAR[s]}"><i class="dot" aria-hidden="true"></i>${s}</button>`).join('')}</div>
    <div class="fc-top"><span>${F.idx + 1} / ${deck.length} · 알아요 ${known}</span><span>${esc(card.unit)}</span></div>
    <div class="fc-bar" aria-hidden="true"><i style="width:${((F.idx + 1) / deck.length * 100).toFixed(1)}%;--g:${GVAR[F.subject]}"></i></div>
    <button class="fc-card ${F.flip ? 'flip' : ''}" type="button" id="fcCard" aria-label="카드 뒤집기">
      <div class="fc-q">${esc(card.q)}</div>
      <div class="fc-a">${cardFieldsHTML(card)}<div class="fc-field" style="color:var(--tx3);font-size:11px">출처 · ${esc(card.src)}</div>
        <div class="fc-field" style="color:var(--tx3);font-size:11px">${cardBookLabel(card)}</div></div>
      <div class="fc-hint">탭하면 답·공식·함정이 열립니다</div>
    </button>
    <p class="sub" style="margin:10px 2px 0">키보드 ← → 이동, Space 뒤집기, 1 다시 · 2 알아요. 🚩는 헷갈림 북마크.</p>`;
  const foot = `<div class="row" style="gap:6px">
      <button class="btn btn-sm" type="button" data-fc="prev">← 이전</button>
      <button class="btn btn-sm" type="button" data-fc="flip">뒤집기</button>
      <button class="btn btn-sm" type="button" data-fc="again">다시</button>
      <button class="btn btn-sm" type="button" data-fc="know">알아요</button>
      <button class="btn btn-sm ${book[card.id] ? 'btn-grad' : ''}" type="button" data-fc="book" aria-pressed="${!!book[card.id]}">🚩</button>
      <button class="btn btn-sm" type="button" data-fc="next">다음 →</button>
    </div>`;
  ovSet(body, foot);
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
function cardBookLabel(card) {
  const b = (store.get('book', {}).cards || {})[card.id];
  return b ? '🚩 헷갈림 표시됨 — 모아보기에서 다시 볼 수 있습니다' : '🚩 버튼으로 헷갈림을 표시해 두세요';
}
function flashAct(a) {
  const deck = deckOf(F.subject); const card = deck[F.idx];
  if (a === 'flip') { F.flip = !F.flip; const c = $('#fcCard'); if (c) c.classList.toggle('flip', F.flip); return; }
  if (a === 'prev') { F.idx = (F.idx - 1 + deck.length) % deck.length; F.flip = false; return paintFlash(); }
  if (a === 'next') { F.idx = (F.idx + 1) % deck.length; F.flip = false; return paintFlash(); }
  if (a === 'book') {
    const o = store.get('book', {}); o.cards = o.cards || {};
    if (o.cards[card.id]) delete o.cards[card.id]; else o.cards[card.id] = 1;
    store.set('book', o); toast(o.cards[card.id] ? '🚩 헷갈림으로 표시' : '표시를 지웠습니다'); return paintFlash();
  }
  if (a === 'know' || a === 'again') {
    const marks = store.get('cards', {}); marks[card.id] = a === 'know' ? 'know' : 'again'; store.set('cards', marks);
    toast(a === 'know' ? '알아요 저장' : '다시 보기 저장');
    F.idx = (F.idx + 1) % deck.length; F.flip = false; paintFlash(); refreshProgress();
  }
}

/* ---- 암기 가림막 ---- */
const RECALL_BLOCKS = [['a', '답 · 정의'], ['f', '공식'], ['ex', '사례'], ['cmp', '비교·구분'], ['trap', '함정']];
let R = { subject: ORDER[0], idx: 0, reveal: {} };
function openRecall(subj) {
  R.subject = subj || R.subject; R.idx = 0; R.reveal = {};
  openOverlay({ title: '🙈 암기 가림막 — 인출 훈련', sub: '답을 먼저 말해 보고, 탭해서 확인', body: '', foot: '', onMount: paintRecall });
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
    const key = card.id + ':' + b[0]; const on = !!R.reveal[key];
    return `<button class="blk ${on ? 'reveal' : 'mask'}" type="button" data-blk="${b[0]}" aria-label="${on ? b[1] + ' 확인됨' : '가려진 ' + b[1] + ' — 눌러서 확인'}">
          <span class="lb">${b[1]}</span><span class="tx">${esc(card[b[0]])}</span></button>`;
  }).join('')}
    </div>
    <div class="row" style="margin-top:4px">
      <button class="btn btn-sm" type="button" id="rcAll">전체 보기</button>
      <button class="btn btn-sm" type="button" id="rcHide">다시 가리기</button>
      <button class="btn btn-sm" type="button" id="rcQuiz">🎲 이 과목 퀴즈</button>
    </div>
    <p class="sub" style="margin:10px 2px 0">가린 채로 소리 내어 답한 뒤 하나씩 확인하세요. “몰랐음”은 다음 라운드에 다시 나옵니다.</p>`;
  const foot = `<div class="row" style="gap:6px">
      <button class="btn btn-sm" type="button" data-rc="prev">←</button>
      <button class="btn btn-sm" type="button" data-rc="again">몰랐음</button>
      <button class="btn btn-sm" type="button" data-rc="know">알았음</button>
      <button class="btn btn-sm" type="button" data-rc="next">다음 →</button></div>`;
  ovSet(body, foot);
  $$('#ovBody [data-subj]').forEach(b => b.addEventListener('click', () => { R.subject = b.dataset.subj; R.idx = 0; R.reveal = {}; paintRecall(); }));
  $$('#ovBody [data-blk]').forEach(b => b.addEventListener('click', () => { const key = card.id + ':' + b.dataset.blk; R.reveal[key] = !R.reveal[key]; paintRecall(); }));
  const all = $('#rcAll'), hide = $('#rcHide'), qz = $('#rcQuiz');
  if (all) all.addEventListener('click', () => { blocks.forEach(b => R.reveal[card.id + ':' + b[0]] = true); paintRecall(); });
  if (hide) hide.addEventListener('click', () => { blocks.forEach(b => R.reveal[card.id + ':' + b[0]] = false); paintRecall(); });
  if (qz) qz.addEventListener('click', () => openQuiz({ subject: R.subject }));
  $$('#ovFoot [data-rc]').forEach(b => b.addEventListener('click', () => recallAct(b.dataset.rc)));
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

/* ---- 랜덤 퀴즈 ---- */
let Q = { scope: '전체', list: [], i: 0, score: 0, answered: false, picked: null, wrong: [], done: false };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function addWrong(id) {
  const w = store.get('wrong', {}); w[id] = { n: (w[id] ? w[id].n : 0) + 1, last: todayKey() }; store.set('wrong', w);
  const b = store.get('book', {}); b.quiz = b.quiz || {}; b.quiz[id] = 1; store.set('book', b);
}
function openQuiz(opts) {
  const o = opts || {};
  Q.scope = o.subject || '전체';
  let pool = Q.scope === '전체' ? ALLQUIZ.slice() : ALLQUIZ.filter(q => q.subj === Q.scope);
  if (o.onlyWrong) { const w = store.get('wrong', {}); pool = pool.filter(q => w[q.id]); }
  if (o.unit) pool = pool.filter(q => q.unit === o.unit);
  if (!pool.length) { toast('해당 조건의 문항이 없습니다'); return; }
  if (o.startId) { const k = pool.findIndex(q => q.id === o.startId); if (k > 0) pool = [pool[k]].concat(pool.slice(0, k), pool.slice(k + 1)); }
  else pool = shuffle(pool);
  Q.list = pool; Q.i = 0; Q.score = 0; Q.answered = false; Q.picked = null; Q.wrong = []; Q.done = false;
  openOverlay({ title: '🎲 실전 랜덤 퀴즈', sub: 'O/X · 단답 · 4지선다 — 오답은 자동으로 북마크', body: '', foot: '', onMount: paintQuiz });
}
function quizScopeChips() {
  const only = store.get('wrong', {});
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
  ovSet(body, foot);
  $$('#ovBody [data-scope]').forEach(b => b.addEventListener('click', () => openQuiz({ subject: b.dataset.scope })));
  $$('#ovBody [data-opt]').forEach(b => b.addEventListener('click', () => answerQuiz(+b.dataset.opt)));
  $$('#ovBody [data-ox]').forEach(b => b.addEventListener('click', () => answerQuiz(b.dataset.ox === 'true')));
  const chk = $('#qzCheck'); if (chk) chk.addEventListener('click', () => answerQuiz($('#qzInput').value));
  const inp = $('#qzInput'); if (inp) { inp.addEventListener('keydown', e => { if (e.key === 'Enter') answerQuiz(inp.value); }); inp.focus({ preventScroll: true }); }
  $$('#ovFoot [data-qz]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.qz === 'next') { if (Q.i + 1 >= Q.list.length) { Q.done = true; paintQuizResult(); } else { Q.i++; Q.answered = false; Q.picked = null; paintQuiz(); } }
    else { Q.i++; Q.answered = false; Q.picked = null; if (Q.i >= Q.list.length) { Q.done = true; paintQuizResult(); } else paintQuiz(); }
  }));
}
const norm = s => String(s == null ? '' : s).toLowerCase().replace(/[\s·.,'"’“”()\[\]{}<>\/\\:;!?~\-–—]/g, '');
function answerQuiz(val) {
  if (Q.answered) return;
  const q = Q.list[Q.i];
  let ok = false;
  if (q.type === 'mcq') { ok = val === q.a; Q.picked = val; }
  else if (q.type === 'ox') { ok = val === q.a; Q.picked = val; }
  else { const cands = Array.isArray(q.a) ? q.a : [q.a]; ok = cands.some(c => norm(c) === norm(val)); Q.picked = String(val || ''); }
  Q.answered = true; if (ok) Q.score++; else { Q.wrong.push(q); addWrong(q.id); }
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
    <p style="margin:8px 0 0;color:var(--tx3);font-size:11px">관련 단원 · ${esc(q.unit)}${isOK ? '' : ' · 🚩 오답 북마크에 저장됨'}</p>
  </div>`;
}
function weakness() {
  const w = store.get('wrong', {});
  const byUnit = {};
  Object.keys(w).forEach(id => {
    const q = BYID[id]; if (!q) return;
    const k = q.subj + ' · ' + q.unit;
    byUnit[k] = byUnit[k] || { n: 0, subj: q.subj, unit: q.unit };
    byUnit[k].n += w[id].n;
  });
  return Object.entries(byUnit).sort((a, b) => b[1].n - a[1].n);
}
function paintQuizResult() {
  const total = Q.list.length; const pct = total ? Math.round(Q.score / total * 100) : 0;
  const bySub = {};
  Q.list.forEach(q => { bySub[q.subj] = bySub[q.subj] || { n: 0, ok: 0 }; bySub[q.subj].n++; });
  Q.wrong.forEach(q => { bySub[q.subj].ok++; });
  const rows = Object.keys(bySub).map(s => `<div><span>${s}</span><b>${bySub[s].ok}/${bySub[s].n}</b></div>`).join('');
  const prev = store.get('quiz', null);
  const best = !prev || pct > prev.pct ? pct : prev.pct;
  store.set('quiz', { date: todayKey(), score: Q.score, total, pct, scope: Q.scope, best });
  const weak = weakness().slice(0, 3);
  const body = `<div class="qz-result">
      <div class="big">${pct}%</div>
      <div class="txt">${Q.score} / ${total} 정답 · ${Q.scope}</div>
      <div class="qz-bd">${rows}</div>
      ${weak.length ? `<div class="card card-pad" style="text-align:left;margin:8px 0">
        <h3 class="h2" style="font-size:13px">🎯 취약 단원 우선순위</h3>
        <ol style="margin:6px 0 0;padding-left:18px;font-size:12px;line-height:1.75;color:var(--tx2)">
          ${weak.map(([k, v]) => `<li><b>${esc(v.unit)}</b> — ${v.subj} · 누적 오답 ${v.n}회</li>`).join('')}
        </ol>
        <div class="row" style="margin-top:7px"><button class="btn btn-sm" type="button" data-res="weak">오답 북마크 열기</button></div>
      </div>` : ''}
      <p class="sub" style="margin:0">틀린 문제는 자동으로 🚩 북마크에 쌓입니다.</p>
    </div>
    ${Q.wrong.length ? `<div class="card card-pad" style="margin-top:10px">
      <h3 class="h2" style="font-size:13px">이번 세션 오답 ${Q.wrong.length}개</h3>
      <ul style="margin:6px 0 0;padding-left:17px;font-size:12px;line-height:1.7;color:var(--tx2)">
      ${Q.wrong.map(q => `<li><b>${esc(q.subj)}</b> ${esc(q.q)}</li>`).join('')}</ul></div>` : ''}`;
  const foot = `<div class="row" style="gap:6px">
      ${Q.wrong.length ? '<button class="btn" type="button" data-res="retry" style="flex:1">오답만 다시</button>' : ''}
      <button class="btn btn-grad" type="button" data-res="again" style="flex:1">새로 풀기</button>
      <button class="btn" type="button" data-ov-close>닫기</button></div>`;
  ovSet(body, foot);
  $$('#ovFoot [data-res]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.res === 'retry') { Q.list = shuffle(Q.wrong.slice()); Q.i = 0; Q.score = 0; Q.wrong = []; Q.done = false; Q.answered = false; Q.picked = null; paintQuiz(); }
    else if (b.dataset.res === 'weak') openBookmarks();
    else openQuiz({ subject: Q.scope });
  }));
  $$('#ovBody [data-res="weak"]').forEach(b => b.addEventListener('click', () => openBookmarks()));
  refreshProgress();
}
