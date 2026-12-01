/* =========================================================================
   기능 ③~⑩ — 검색 · 진도 · 북마크 · 비교표 · 치트시트 · 플래너 · 서술형 · 메모/백업/원문
   ========================================================================= */

/* ---------- ③ 전역 통합 검색 ---------- */
let SEARCH_IDX = null;
function buildIndex() {
  if (SEARCH_IDX) return SEARCH_IDX;
  const idx = [];
  BASE.records.forEach(r => idx.push({
    ty: '기록', s: r.s, label: r.t, sub: (r.p ? shortD(r.d) + ' ' + r.p + '교시' : shortD(r.d) + ' 교시밖'),
    text: r.t + ' ' + r.k.map(stripTags).join(' ') + ' ' + (r.src || ''), d: r.d, p: r.p || 0
  }));
  ALLCARDS.forEach(c => idx.push({
    ty: '카드', s: c.subj, label: c.q, sub: c.unit,
    text: [c.q, c.a, c.f, c.ex, c.cmp, c.trap, (c.keys || []).join(' '), c.unit].join(' '), id: c.id
  }));
  ALLQUIZ.forEach(q => idx.push({
    ty: '퀴즈', s: q.subj, label: q.q, sub: q.unit,
    text: [q.q, q.why, q.trap, (q.keys || []).join(' '), q.unit, (q.opts || []).join(' ')].join(' '), id: q.id
  }));
  ORDER.forEach(s => (SUBJ[s].focus || []).forEach((f, i) => idx.push({
    ty: '포인트', s: s, label: stripTags(f), sub: SUBJ[s].exam, text: stripTags(f), fi: i
  })));
  TRS.forEach(t => idx.push({
    ty: '원문', s: t.subject, label: t.title,
    sub: shortD(t.date) + ' ' + t.period + '교시 · ' + (t.chars / 1000).toFixed(1) + '천 자', text: t.body, id: t.id
  }));
  APPS.forEach(a => idx.push({
    ty: '학습앱', s: a.subject, label: appName(a.id), sub: a.scope === 'out' ? '범위 밖 참고' : '수업 학습앱',
    text: appName(a.id) + ' ' + a.id, id: a.id
  }));
  CMP.forEach(c => idx.push({
    ty: '비교', s: c.s, label: c.t, sub: '1:1 비교표',
    text: [c.t, c.v, c.trap].concat(c.l.r.map(r => r.join(' ')), c.r.r.map(r => r.join(' '))).join(' '), id: c.id
  }));
  CHEAT.forEach(ch => ch.secs.forEach((sec, si) => idx.push({
    ty: '치트', s: ch.s, label: sec.t, sub: ch.s + ' 치트시트',
    text: [sec.t].concat(sec.rows.map(r => r.join(' '))).join(' '), cs: ch.s, ci: si
  })));
  ESSAY.forEach(e => idx.push({
    ty: '서술형', s: e.s, label: e.q, sub: e.unit, text: [e.q, e.model, e.keys.join(' ')].join(' '), id: e.id
  }));
  SEARCH_IDX = idx;
  return idx;
}
const TY_ORDER = { '기록': 0, '카드': 1, '퀴즈': 2, '포인트': 3, '비교': 4, '치트': 5, '서술형': 6, '원문': 7, '학습앱': 8 };
let SQ = { q: '', ty: '전체' };
function doSearch() {
  const q = ($('#searchInput').value || '').trim();
  SQ.q = q;
  const host = $('#searchRes'), meta = $('#searchMeta');
  if (!q) { host.innerHTML = ''; meta.textContent = '검색어를 입력하면 즉시 결과가 나옵니다.'; return; }
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const idx = buildIndex();
  const out = [];
  for (const it of idx) {
    const label = (it.label || '').toLowerCase();
    const text = (it.text || '').toLowerCase();
    const sub = (it.sub || '').toLowerCase() + ' ' + (it.s || '').toLowerCase();
    let ok = true, sc = 0;
    for (const t of terms) {
      if (label.indexOf(t) >= 0) sc += 6;
      else if (text.indexOf(t) >= 0) sc += 2;
      else if (sub.indexOf(t) >= 0) sc += 1;
      else { ok = false; break; }
    }
    if (!ok) continue;
    if (SQ.ty !== '전체' && it.ty !== SQ.ty) continue;
    out.push({ it, sc });
  }
  out.sort((a, b) => b.sc - a.sc || (TY_ORDER[a.it.ty] - TY_ORDER[b.it.ty]));
  const top = out.slice(0, 80);
  const cnt = {};
  out.forEach(o => cnt[o.it.ty] = (cnt[o.it.ty] || 0) + 1);
  meta.innerHTML = `“<b>${esc(q)}</b>” 결과 <b>${out.length}</b>건 ` +
    Object.keys(cnt).map(k => `${k} ${cnt[k]}`).join(' · ') + (out.length > 80 ? ' · 상위 80건 표시' : '');
  host.innerHTML = top.length ? top.map((o, i) => resultHTML(o.it, q, i)).join('') :
    `<div class="emptybox">결과가 없습니다. 띄어쓰기를 바꾸거나 짧은 낱말(예: 정족수, 넓이, 분류)로 다시 검색해 보세요.</div>`;
  $$('#searchRes .res').forEach(b => b.addEventListener('click', () => jumpResult(b.dataset)));
  const rec = store.get('recent', []);
  if (rec[0] !== q) { rec.unshift(q); store.set('recent', rec.slice(0, 8)); }
}
function resultHTML(it, q, i) {
  const attrs = ['data-ty="' + it.ty + '"', 'data-s="' + esc(it.s || '') + '"'];
  if (it.d) { attrs.push('data-d="' + it.d + '"', 'data-p="' + it.p + '"'); }
  if (it.id) attrs.push('data-id="' + esc(it.id) + '"');
  if (it.fi != null) attrs.push('data-fi="' + it.fi + '"');
  if (it.cs) { attrs.push('data-cs="' + esc(it.cs) + '"', 'data-ci="' + it.ci + '"'); }
  return `<button class="res" type="button" ${attrs.join(' ')} data-q="${esc(q)}">
    <span class="top"><span class="ty">${it.ty}</span><span class="subj-dot" style="--c:${(SUBJ[it.s] || {}).color || '#888'}"></span><span class="ty">${esc(it.s || '')}</span><span class="hint">${esc(it.sub || '')}</span></span>
    <span class="tt">${hl(String(it.label).slice(0, 120), q)}</span>
    <span class="sn">${snippet(snipSource(it), q)}</span>
  </button>`;
}
function snipSource(it) {
  const t = String(it.text || '');
  if (it.ty === '카드' || it.ty === '퀴즈' || it.ty === '서술형') {
    const l = String(it.label || '');
    const i = t.indexOf(l);
    if (i >= 0) return t.slice(0, i) + ' ' + t.slice(i + l.length);
  }
  return t;
}
function jumpResult(ds) {
  const ty = ds.ty;
  if (ty === '기록') { switchView('matrix'); setTimeout(() => openCell(ds.d, +ds.p), 80); }
  else if (ty === '카드') openFlash(BYID[ds.id].subj, ds.id);
  else if (ty === '퀴즈') openQuiz({ subject: BYID[ds.id].subj, startId: ds.id });
  else if (ty === '포인트') {
    switchView('subject');
    const el = $('#subj-' + ds.s);
    if (el) {
      const det = el.querySelector('details.foc'); if (det) det.open = true;
      setTimeout(() => el.scrollIntoView({ block: 'start' }), 90);
    }
  }
  else if (ty === '원문') openRaw(ds.id, ds.q);
  else if (ty === '학습앱') openApp(ds.id);
  else if (ty === '비교') openCompare({ id: ds.id });
  else if (ty === '치트') openCheat({ s: ds.cs, force: true });
  else if (ty === '서술형') openEssay({ id: ds.id });
}
function bindSearch() {
  const inp = $('#searchInput');
  let t = null;
  inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(doSearch, 130); });
  $('#searchGo').addEventListener('click', doSearch);
  $('#searchBtn').addEventListener('click', () => switchView('search'));
  const types = ['전체', '기록', '카드', '퀴즈', '포인트', '비교', '치트', '서술형', '원문', '학습앱'];
  $('#searchChips').innerHTML = types.map(x => `<button type="button" class="${x === '전체' ? 'on' : ''}" data-ty="${x}">${x}</button>`).join('');
  $$('#searchChips button').forEach(b => b.addEventListener('click', () => {
    SQ.ty = b.dataset.ty;
    $$('#searchChips button').forEach(x => x.classList.toggle('on', x === b));
    doSearch();
  }));
}

/* ---------- ④ 진도 대시보드 ---------- */
function openProgress() {
  const st = stats();
  const rows = ORDER.map(s => {
    const v = st.bySub[s];
    return `<div class="card card-pad" style="margin-bottom:8px">
      <div class="row" style="justify-content:space-between"><b style="font-size:12.5px">${s}</b><span class="pill">${v.pct}%</span></div>
      <div class="bar" style="--g:${GVAR[s]};margin:7px 0 5px"><i style="width:${v.pct}%"></i></div>
      <div class="mini-note">카드 ${v.known}/${v.cards} · 교시 ${v.cellsDone}/${v.cells} 완료</div>
      <div class="row" style="margin-top:6px">
        <button class="btn btn-sm" type="button" data-p-subj="${s}">남은 카드 보기</button>
        <button class="btn btn-sm" type="button" data-p-raw="${s}">원문</button>
      </div></div>`;
  }).join('');
  const body = `<div class="card card-pad" style="margin-bottom:10px">${progDashHTML(st)}</div>${rows}
    <div class="card card-pad"><h3 class="h2" style="font-size:13px">남은 것부터</h3>
    <p class="sub">진도는 <b>카드 알아요</b>와 <b>교시 완료 체크</b>를 합쳐 계산합니다.</p>
    <div class="row"><button class="btn btn-sm btn-grad" type="button" data-p-run="timer">30분 집중</button>
      <button class="btn btn-sm" type="button" data-p-run="quiz">랜덤 퀴즈</button></div></div>`;
  openOverlay({ title: '✅ 학습 진도 대시보드', sub: '카드 + 교시 완료 · 실시간 반영', body, foot: '<button class="btn" type="button" data-ov-close>닫기</button>' });
  $$('#ovBody [data-p-subj]').forEach(b => b.addEventListener('click', () => { closeOverlay(); switchView('subject'); const el = $('#subj-' + b.dataset.p-subj); if (el) el.scrollIntoView({ block: 'start' }); }));
  $$('#ovBody [data-p-raw]').forEach(b => b.addEventListener('click', () => { const t = TRS.find(x => x.subject === b.dataset.pRaw); if (t) openRaw(t.id); else toast('이 과목은 전사본이 없습니다'); }));
  $$('#ovBody [data-p-run]').forEach(b => b.addEventListener('click', () => b.dataset.pRun === 'timer' ? openTimer() : openQuiz()));
}

/* ---------- ⑤ 북마크·오답 모아보기 ---------- */
let BM = { tab: 'card', subj: '전체' };
function openBookmarks() {
  const book = store.get('book', {}), wrong = store.get('wrong', {});
  const cardIds = Object.keys(book.cards || {});
  const quizIds = Object.keys(book.quiz || {});
  const body = `<div class="seg" id="bmSeg">
      <button type="button" class="${BM.tab === 'card' ? 'on' : ''}" data-bm="card">🚩 헷갈린 카드 ${cardIds.length}</button>
      <button type="button" class="${BM.tab === 'quiz' ? 'on' : ''}" data-bm="quiz">🎯 오답 ${quizIds.length}</button>
    </div>
    <div class="chips" id="bmChips">${['전체'].concat(ORDER).map(s => `<button class="chip ${BM.subj === s ? 'on' : ''}" type="button" data-bs="${s}" style="${s === '전체' ? '' : '--g:' + GVAR[s] + ';'}">${s === '전체' ? '전체' : '<i class="dot"></i>' + s}</button>`).join('')}</div>
    <div id="bmList"></div>
    <div class="card card-pad" style="margin-top:10px"><h3 class="h2" style="font-size:13px">🎯 취약 단원 순위</h3>
      <ol style="margin:6px 0 0;padding-left:18px;font-size:12px;line-height:1.8;color:var(--tx2)">
      ${weakness().slice(0, 5).map(([k, v]) => `<li><b>${esc(v.unit)}</b> — ${v.subj} · 오답 ${v.n}회 <button class="btn btn-sm" type="button" data-weak="${esc(v.subj)}" data-unit="${esc(v.unit)}">다시</button></li>`).join('') || '<li>아직 오답 기록이 없습니다.</li>'}
      </ol></div>`;
  openOverlay({ title: '🚩 헷갈림·오답 모아보기', sub: '틀린 문항은 자동 저장 — 여기서만 다시 풀기', body, foot: '<button class="btn" type="button" data-ov-close>닫기</button>' });
  paintBookmarks();
  $$('#ovBody [data-bm]').forEach(b => b.addEventListener('click', () => { BM.tab = b.dataset.bm; openBookmarks(); }));
  $$('#ovBody [data-bs]').forEach(b => b.addEventListener('click', () => { BM.subj = b.dataset.bs; paintBookmarks(); $$('#bmChips .chip').forEach(x => x.classList.toggle('on', x.dataset.bs === BM.subj)); }));
  $$('#ovBody [data-weak]').forEach(b => b.addEventListener('click', () => openQuiz({ subject: b.dataset.weak, unit: b.dataset.unit })));
}
function paintBookmarks() {
  const host = $('#bmList'); if (!host) return;
  const book = store.get('book', {}), wrong = store.get('wrong', {});
  const ids = BM.tab === 'card' ? Object.keys(book.cards || {}) : Object.keys(book.quiz || {});
  const list = ids.map(id => BYID[id]).filter(x => x && (BM.subj === '전체' || x.subj === BM.subj));
  if (!list.length) { host.innerHTML = '<div class="emptybox">표시된 항목이 없습니다. 카드에서 🚩를 누르면 여기에 쌓입니다.</div>'; return; }
  host.innerHTML = list.map(x => {
    const isQ = BM.tab === 'quiz';
    return `<div class="res" style="cursor:default">
      <div class="top"><span class="ty">${isQ ? '퀴즈' : '카드'}</span><span class="subj-dot" style="--c:${(SUBJ[x.subj] || {}).color || '#888'}"></span><span class="ty">${x.subj}</span>
        ${isQ && wrong[x.id] ? `<span class="ty">오답 ${wrong[x.id].n}회</span>` : ''}</div>
      <div class="tt">${esc(x.q)}</div>
      <div class="sn">${esc(isQ ? x.unit : (x.a || '').slice(0, 70) + '…')}</div>
      <div class="row" style="margin-top:6px">
        <button class="btn btn-sm" type="button" data-open="${x.id}" data-kind="${isQ ? 'q' : 'c'}">${isQ ? '다시 풀기' : '카드 열기'}</button>
        <button class="btn btn-sm" type="button" data-unbook="${x.id}" data-kind="${isQ ? 'q' : 'c'}">표시 지우기</button>
      </div></div>`;
  }).join('');
  $$('#bmList [data-open]').forEach(b => b.addEventListener('click', () => {
    const x = BYID[b.dataset.open];
    if (b.dataset.kind === 'q') openQuiz({ subject: x.subj, startId: x.id }); else openFlash(x.subj, x.id);
  }));
  $$('#bmList [data-unbook]').forEach(b => b.addEventListener('click', () => {
    const o = store.get('book', {}), k = b.dataset.kind === 'q' ? 'quiz' : 'cards';
    o[k] = o[k] || {}; delete o[k][b.dataset.unbook]; store.set('book', o);
    paintBookmarks(); toast('표시를 지웠습니다');
  }));
}

/* ---------- ⑥ 1:1 비교표 ---------- */
let CMPS = '전체';
function openCompare(o) {
  const opt = o || {};
  if (opt.id) { const c = CMP.find(x => x.id === opt.id); if (c) CMPS = c.s; }
  const list = CMP.filter(c => CMPS === '전체' || c.s === CMPS);
  const body = `<div class="chips" id="cmpChips">${['전체'].concat(ORDER).map(s => `<button class="chip ${CMPS === s ? 'on' : ''}" type="button" data-cs="${s}" style="${s === '전체' ? '' : '--g:' + GVAR[s] + ';'}">${s === '전체' ? '전체' : '<i class="dot"></i>' + s}</button>`).join('')}</div>
    ${list.map(c => `<div class="cmp" id="cmp-${c.id}">
      <div class="cmp-h"><span class="subj-dot" style="--c:${(SUBJ[c.s] || {}).color || '#888'}"></span>${esc(c.s)} · ${esc(c.t)}</div>
      <div class="cmp-g">
        <div class="cmp-c"><h4 style="--g:${GVAR[c.s]}">${esc(c.l.n)}</h4>${c.l.r.map(r => `<div class="cmp-row"><span>${esc(r[0])}</span><span>${esc(r[1])}</span></div>`).join('')}</div>
        <div class="cmp-c"><h4 style="--g:var(--g-accent)">${esc(c.r.n)}</h4>${c.r.r.map(r => `<div class="cmp-row"><span>${esc(r[0])}</span><span>${esc(r[1])}</span></div>`).join('')}</div>
      </div>
      <div class="cmp-v"><b>판별</b> · ${esc(c.v)}</div>
      <div class="cmp-t"><b>함정</b> · ${esc(c.trap)}</div>
    </div>`).join('')}`;
  openOverlay({ title: '⚖️ 6과목 헷갈리는 개념 1:1 비교', sub: `${CMP.length}쌍 · 판별 문장·함정 포함`, body, foot: '<button class="btn" type="button" data-ov-close>닫기</button>' });
  $$('#ovBody [data-cs]').forEach(b => b.addEventListener('click', () => { CMPS = b.dataset.cs; openCompare(); }));
  if (opt.id) setTimeout(() => { const el = $('#cmp-' + opt.id); if (el) el.scrollIntoView({ block: 'start' }); }, 60);
}

/* ---------- ⑦ 치트시트 ---------- */
let CHEATS = ORDER[0];
function openCheat(o) {
  const opt = o || {};
  if (opt.s) CHEATS = opt.s;
  const ch = CHEAT.find(x => x.s === CHEATS) || CHEAT[0];
  const body = `<div class="seg" id="cheatSeg">${CHEAT.map(c => `<button type="button" class="${c.s === ch.s ? 'on' : ''}" data-ch="${c.s}">${short(c.s)} ${c.s}</button>`).join('')}</div>
    <div class="card card-pad" style="margin-bottom:9px">
      <div class="row" style="justify-content:space-between"><b style="font-size:13px">${ch.s} 1장 치트시트</b><span class="pill">${ch.exam}</span></div>
      <div class="mini-note" style="margin-top:4px">${esc(ch.scope)}</div>
    </div>
    ${ch.secs.map(sec => `<div class="cheat-sec"><h4>${esc(sec.t)}</h4>${sec.rows.map(r => `<div class="r"><span>${esc(r[0])}</span><span>${esc(r[1])}</span></div>`).join('')}</div>`).join('')}
    <div class="card card-pad"><h3 class="h2" style="font-size:13px">시험 직전 30초</h3><ul style="margin:6px 0 0;padding-left:17px;font-size:12px;line-height:1.75;color:var(--tx2)">${ch.must.map(m => '<li>' + esc(m) + '</li>').join('')}</ul></div>`;
  openOverlay({
    title: '📄 과목별 1장 치트시트', sub: '공식·숫자·키워드만 · 인쇄하면 A4 1장',
    body, foot: '<button class="btn" type="button" id="cheatPrint">🖨 인쇄</button><button class="btn" type="button" data-ov-close>닫기</button>'
  });
  $$('#ovBody [data-ch]').forEach(b => b.addEventListener('click', () => { CHEATS = b.dataset.ch; openCheat({ s: b.dataset.ch }); }));
  $('#cheatPrint').addEventListener('click', () => window.print());
}

/* ---------- ⑧ D-6 역산 플래너 ---------- */
function openPlanner() {
  const done = store.get('plan', {});
  const today = todayKey();
  let carried = [];
  const body = PLAN.days.map(day => {
    const rows = day.tasks.map((k, i) => {
      const key = day.d + '|' + i;
      const on = !!done[key];
      return `<button class="task ${on ? 'on' : ''}" type="button" data-plan="${key}" aria-pressed="${on}">
        <span class="bx" aria-hidden="true">✓</span>
        <span><span class="tt">${esc(k.t)}</span><span class="mm">${esc(k.s)} · ${k.min}분${carried.includes(day.d + '|' + i) ? ' · 이월' : ''}</span></span></button>`;
    }).join('');
    const isPast = day.d < today;
    const allDone = day.tasks.every((k, i) => done[day.d + '|' + i]);
    if (isPast && !allDone) day.tasks.forEach((k, i) => { if (!done[day.d + '|' + i]) carried.push(day.d + '|' + i); });
    return `<div class="plan-day ${isPast ? 'past' : ''}">
      <div class="plan-h"><span>${day.lab}</span><span class="pill">${allDone ? '완료' : (isPast ? '미완료 있음' : esc(day.focus))}</span>
        <span class="mini-note" style="margin-left:auto">${day.tasks.reduce((a, k) => a + k.min, 0)}분</span></div>
      ${rows}</div>`;
  }).join('');
  const total = PLAN.days.reduce((a, d) => a + d.tasks.length, 0);
  const doneN = Object.keys(done).length;
  openOverlay({
    title: '📅 D-6 일별 역산 스케줄러', sub: `12/01~12/09 · 체크 ${doneN}/${total}`,
    body: `<div class="card card-pad" style="margin-bottom:9px"><div class="mini-note">
      시험 순서(12/07 독서·물리 → 12/08 정치·영어 → 12/09 생명·미적분)에 맞춰 역산했습니다.
      지난 날 미완료 항목은 <b>이월</b>로 표시되니 오늘 것으로 합쳐 하세요.</div></div>${body}
      <div class="mini-note">체크는 이 브라우저에 저장됩니다. 인쇄해서 책상에 붙여도 됩니다.</div>`,
    foot: '<button class="btn" type="button" id="planPrint">🖨 인쇄</button><button class="btn" type="button" data-ov-close>닫기</button>'
  });
  $$('#ovBody [data-plan]').forEach(b => b.addEventListener('click', () => {
    const o = store.get('plan', {}), k = b.dataset.plan;
    if (o[k]) delete o[k]; else o[k] = 1;
    store.set('plan', o);
    b.classList.toggle('on', !!o[k]); b.setAttribute('aria-pressed', String(!!o[k]));
  }));
  $('#planPrint').addEventListener('click', () => window.print());
}

/* ---------- ⑨ 서술형 자가채점 ---------- */
let ES = { subj: '전체', id: null };
function openEssay(o) {
  const opt = o || {};
  if (opt.id) { ES.id = opt.id; const e = ESSAY.find(x => x.id === opt.id); if (e) ES.subj = e.s; }
  const list = ESSAY.filter(e => ES.subj === '전체' || e.s === ES.subj);
  const cur = ES.id ? ESSAY.find(e => e.id === ES.id) : null;
  const saved = store.get('essay', {});
  const body = `<div class="chips" id="esChips">${['전체'].concat(ORDER).map(s => `<button class="chip ${ES.subj === s ? 'on' : ''}" type="button" data-es="${s}" style="${s === '전체' ? '' : '--g:' + GVAR[s] + ';'}">${s === '전체' ? '전체' : '<i class="dot"></i>' + s}</button>`).join('')}</div>
    ${cur ? essayCardHTML(cur, saved[cur.id]) : list.map(e => `<button class="res" type="button" data-es-open="${e.id}">
        <span class="top"><span class="ty">${e.s}</span><span class="ty">${e.pts}점</span>${saved[e.id] ? `<span class="ty">채점 ${saved[e.id].score}/${e.keys.length}</span>` : ''}</span>
        <span class="tt">${esc(e.q)}</span><span class="sn">${esc(e.unit)}</span></button>`).join('')}`;
  openOverlay({
    title: '✍️ 서술형 핵심 키워드 자가채점', sub: `${ESSAY.length}문항 · 키워드 포함 여부로 스스로 채점`,
    body, foot: cur ? '<button class="btn" type="button" data-es-back>← 목록</button><button class="btn" type="button" data-ov-close>닫기</button>' : '<button class="btn" type="button" data-ov-close>닫기</button>'
  });
  $$('#ovBody [data-es]').forEach(b => b.addEventListener('click', () => { ES.subj = b.dataset.es; ES.id = null; openEssay(); }));
  $$('#ovBody [data-es-open]').forEach(b => b.addEventListener('click', () => openEssay({ id: b.dataset.esOpen })));
  const back = $('#ovFoot [data-es-back]'); if (back) back.addEventListener('click', () => { ES.id = null; openEssay(); });
  if (cur) bindEssay(cur);
}
function essayCardHTML(e, prev) {
  return `<div class="card card-pad" style="margin-bottom:9px">
    <div class="row" style="justify-content:space-between"><b style="font-size:12.5px">${e.s} · ${esc(e.unit)}</b><span class="pill">${e.pts}점</span></div>
    <p style="font-size:13px;font-weight:900;line-height:1.6;margin:7px 0">${esc(e.q)}</p>
    <textarea class="ans" id="esAns" placeholder="답안을 써 보세요. 채점은 키워드 포함 여부로 합니다.">${prev ? esc(prev.answer) : ''}</textarea>
    <div class="row" style="margin-top:8px"><button class="btn btn-sm btn-grad" type="button" id="esGrade">자가채점</button>
      <button class="btn btn-sm" type="button" id="esModel">모범 답안 보기</button></div>
    <div id="esResult">${prev ? essayResultHTML(e, prev) : ''}</div>
  </div>`;
}
function essayResultHTML(e, r) {
  return `<div class="card card-pad" style="margin-top:9px;background:var(--panel)">
    <b style="font-size:12.5px">키워드 ${r.score} / ${e.keys.length} 포함</b>
    <div class="kw">${e.keys.map(k => `<span class="${r.hit.includes(k) ? 'hit' : 'miss'}">${r.hit.includes(k) ? '✓' : '✕'} ${esc(k)}</span>`).join('')}</div>
    <div class="mini-note" style="margin-top:6px">${r.hit.length === e.keys.length ? '모든 핵심 키워드를 넣었습니다. 문장 연결만 점검하세요.' : '누락 키워드를 넣어 다시 써 보세요.'}</div>
    <div id="esModelBox" style="display:none;margin-top:8px;border-top:1px dashed var(--line);padding-top:8px">
      <b style="font-size:11px;color:var(--tx3)">모범 답안</b>
      <p style="font-size:12.5px;line-height:1.75;color:var(--tx2);margin:3px 0 0">${esc(e.model)}</p>
    </div></div>`;
}
function bindEssay(e) {
  const run = () => {
    const ans = $('#esAns').value || '';
    const hit = e.keys.filter(k => norm(ans).includes(norm(k)));
    const r = { answer: ans, hit, score: hit.length, at: todayKey() };
    const all = store.get('essay', {}); all[e.id] = r; store.set('essay', all);
    $('#esResult').innerHTML = essayResultHTML(e, r);
    $('#esModelBox').style.display = 'block';
  };
  $('#esGrade').addEventListener('click', run);
  $('#esModel').addEventListener('click', () => { const b = $('#esModelBox'); if (b) b.style.display = b.style.display === 'none' ? 'block' : 'none'; });
  if (store.get('essay', {})[e.id]) setTimeout(() => { const b = $('#esModelBox'); if (b) b.style.display = 'block'; }, 10);
}

/* ---------- ⑩ 메모 · 백업/복원 · 원문 ---------- */
function exportState() {
  const keys = ['cards', 'recall', 'done', 'quiz', 'book', 'wrong', 'memo', 'plan', 'essay', 'timer'];
  const data = { app: 'exam2-integrated-pro', version: 2, at: new Date().toISOString() };
  keys.forEach(k => data[k] = store.get(k, null));
  const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'exam2-progress-' + todayKey() + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('학습 상태 JSON을 내려받았습니다');
}
function importState(file) {
  const fr = new FileReader();
  fr.onload = () => {
    let d;
    try { d = JSON.parse(fr.result); } catch (e) { toast('JSON을 읽을 수 없습니다'); return; }
    const keys = ['cards', 'recall', 'done', 'quiz', 'book', 'wrong', 'memo', 'plan', 'essay', 'timer'];
    const found = keys.filter(k => d[k] != null);
    if (!found.length) { toast('이 앱의 백업 파일이 아닙니다'); return; }
    const summary = found.map(k => `${k} ${typeof d[k] === 'object' ? Object.keys(d[k] || {}).length + '개' : d[k]}`).join(' · ');
    openOverlay({
      title: '📥 백업 가져오기', sub: '덮어쓰기 또는 병합 선택',
      body: `<div class="card card-pad"><b style="font-size:12.5px">파일 내용</b><div class="mini-note" style="margin-top:5px">${esc(summary)}</div>
        <div class="mini-note" style="margin-top:8px">덮어쓰기 = 지금 상태를 백업 파일로 교체 · 병합 = 백업에 있는 항목만 현재 상태에 합칩니다.</div></div>`,
      foot: '<button class="btn" type="button" data-ov-close>취소</button><button class="btn" type="button" id="impMerge">병합</button><button class="btn btn-grad" type="button" id="impOver">덮어쓰기</button>'
    });
    const apply = mode => {
      keys.forEach(k => {
        if (d[k] == null) return;
        if (mode === 'over') store.set(k, d[k]);
        else if (typeof d[k] === 'object') store.set(k, Object.assign({}, store.get(k, {}), d[k]));
        else store.set(k, d[k]);
      });
      closeOverlay(); renderAll(); refreshProgress(); toast(mode === 'over' ? '백업으로 덮어썼습니다' : '백업을 병합했습니다');
    };
    $('#impOver').addEventListener('click', () => apply('over'));
    $('#impMerge').addEventListener('click', () => apply('merge'));
  };
  fr.readAsText(file);
}
function openMemo() {
  const memos = store.get('memo', {});
  const st = stats();
  const body = `<div class="card card-pad" style="margin-bottom:9px">
      <h3 class="h2" style="font-size:13px">📝 과목별 한 줄 메모</h3>
      ${ORDER.map(s => `<div style="margin-bottom:9px"><div class="row" style="justify-content:space-between"><b style="font-size:12px">${s}</b><span class="mini-note">${st.bySub[s].known}/${st.bySub[s].cards} 카드</span></div>
        <textarea class="memo" data-memo2="${s}" aria-label="${s} 한 줄 메모">${esc(memos[s] || '')}</textarea></div>`).join('')}
      <div class="mini-note">입력하면 자동 저장됩니다. 과목별 범위 화면의 메모와 같은 저장소입니다.</div>
    </div>
    <div class="card card-pad" style="margin-bottom:9px">
      <h3 class="h2" style="font-size:13px">💾 학습 상태 백업/복원 (JSON)</h3>
      <div class="mini-note">카드·가림막·교시 완료·퀴즈·북마크·메모·플래너·서술형·타이머 기록을 한 파일로.</div>
      <div class="row" style="margin-top:8px"><button class="btn btn-sm btn-grad" type="button" id="expBtn">내려받기</button>
        <button class="btn btn-sm" type="button" id="impBtn">가져오기</button></div>
    </div>
    <div class="card card-pad">
      <h3 class="h2" style="font-size:13px">📄 원문·학습앱 바로 열기</h3>
      <div class="mini-note">수업 전사본 ${TRS.length}교시 · 학습앱 ${APPS.length}개 (개인정보 마스킹 완료)</div>
      <div class="chips" style="margin-top:8px">${ORDER.map(s => `<button class="chip" type="button" data-raw-list="${s}" style="--g:${GVAR[s]}"><i class="dot"></i>${s}</button>`).join('')}</div>
      <div id="rawListBox"></div>
    </div>`;
  openOverlay({ title: '📝 메모 · 백업 · 원문', sub: '내 말로 한 줄 남기고, 기기를 바꿔도 이어서', body, foot: '<button class="btn" type="button" data-ov-close>닫기</button>' });
  let t = null;
  $$('#ovBody [data-memo2]').forEach(ta => ta.addEventListener('input', () => {
    clearTimeout(t); t = setTimeout(() => { const m = store.get('memo', {}); m[ta.dataset.memo2] = ta.value; store.set('memo', m); toast('메모 저장'); }, 500);
  }));
  $('#expBtn').addEventListener('click', exportState);
  $('#impBtn').addEventListener('click', () => $('#importFile').click());
  $$('#ovBody [data-raw-list]').forEach(b => b.addEventListener('click', () => {
    const s = b.dataset.rawList;
    const box = $('#rawListBox');
    const list = TRS.filter(x => x.subject === s);
    box.innerHTML = `<div class="row" style="margin-top:8px">${list.map(x => `<button class="btn btn-sm" type="button" data-raw2="${x.id}">${shortD(x.date)} ${x.period}교시 · ${(x.chars / 1000).toFixed(1)}천 자</button>`).join('') || '<span class="mini-note">전사본 없음</span>'}</div>`;
    $$('#rawListBox [data-raw2]').forEach(x => x.addEventListener('click', () => openRaw(x.dataset.raw2)));
  }));
}

/* ---------- 원문 뷰어 ---------- */
function openPerplexitySource(date, period, kind) {
  const item = (RAW.perplexitySources || []).find(x => x.date === date && x.period === period);
  if (!item || !['question', 'answer'].includes(kind)) { toast('원문을 찾을 수 없습니다'); return; }
  const isQuestion = kind === 'question';
  const label = isQuestion ? 'Perplexity 질문 원문' : 'Perplexity 답변 원문';
  const text = isQuestion ? item.question : item.answer;
  const provenance = isQuestion ? item.questionProvenance : item.answerProvenance;
  openOverlay({ title: label, sub: `${esc(item.lessonLabel)} · ${esc(item.subject)}`,
    body: `<div class="card card-pad"><div class="mini-note">${esc(provenance)}</div><div class="mini-note" style="margin-top:5px">출처: <a href="${esc(item.sessionUrl)}" target="_blank" rel="noopener noreferrer">Perplexity 세션 원문</a></div></div><div class="card card-pad"><pre class="rawview" style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(text)}</pre></div>`,
    foot: '<button class="btn" type="button" data-ov-close>닫기</button>' });
}

function openRaw(tid, q) {
  const t = TR[tid]; if (!t) { toast('원문을 찾을 수 없습니다'); return; }
  const apps = appsAt(t.date, t.period);
  const body = `<div class="card card-pad" style="margin-bottom:9px">
      <div class="row" style="justify-content:space-between"><b style="font-size:12.5px">${esc(t.title)}</b><span class="pill">${esc(t.subject)}</span></div>
      <div class="mini-note" style="margin-top:5px">${shortD(t.date)} ${t.period}교시 · ${(t.chars / 1000).toFixed(1)}천 자 · 출처 ${esc(t.source)}</div>
      <div class="mini-note" style="margin-top:4px">개인정보(학생 이름·연락처·이메일·출석번호)는 <b>○○</b>로 마스킹했습니다.</div>
      ${apps.length ? `<div class="row" style="margin-top:7px">${apps.map(a => `<button class="btn btn-sm" type="button" data-app2="${a.id}">🧩 ${esc(appName(a.id))}</button>`).join('')}</div>` : ''}
    </div>
    <div class="card card-pad"><div class="rawview">${q ? hl(t.body, q) : esc(t.body)}</div></div>`;
  openOverlay({
    title: '📄 수업 전사본 원문', sub: `${t.subject} · ${shortD(t.date)} ${t.period}교시`,
    body, foot: '<button class="btn" type="button" data-ov-close>닫기</button>'
  });
  $$('#ovBody [data-app2]').forEach(b => b.addEventListener('click', () => openApp(b.dataset.app2, { back: () => openRaw(tid, q) })));
}

/* ---------- 기존 학습앱 뷰어 ---------- */
function openApp(id, o) {
  const a = AP[id]; if (!a) { toast('학습앱을 찾을 수 없습니다'); return; }
  const body = `<div class="card card-pad" style="margin-bottom:9px">
      <div class="row" style="justify-content:space-between"><b style="font-size:12.5px">🧩 ${esc(appName(a.id))}</b>
        <span class="pill">${esc(a.subject)}${a.scope === 'out' ? ' · 범위 밖 참고' : ''}</span></div>
      <div class="mini-note" style="margin-top:5px">${a.date ? shortD(a.date) + ' ' + a.period + '교시 수업' : '수업 기록에 직접 연결되지 않은 학습앱'} · ${a.kb}KB · 원본 HTML을 그대로 띄웁니다.</div>
      <div class="row" style="margin-top:7px"><button class="btn btn-sm" type="button" id="appNew">새 탭에서 크게 열기</button></div>
    </div>
    <iframe class="appframe" id="appFrame" title="${esc(appName(a.id))}" sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups"></iframe>`;
  openOverlay({ title: '기존 학습앱', sub: appName(a.id), body, foot: '<button class="btn" type="button" data-ov-close>닫기</button>', back: o && o.back });
  const fr = $('#appFrame');
  fr.srcdoc = a.html;
  $('#appNew').addEventListener('click', () => {
    const b = new Blob([a.html], { type: 'text/html' });
    const u = URL.createObjectURL(b);
    window.open(u, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(u), 60000);
  });
}
