/* V113_INSERT — 2026-12-06 (pickle-letsgo)
   #/lectures 강의 모아보기 — 앱에 실제로 있는 강의 자산 전수(영상 7편 + 회차 105개)를 한 화면에.
   · 검색·과목 필터 / 카드: 제목·회차(날짜·교시)·길이(영상)·회차 링크
   · 「전체 요약」: 앱에 이미 있는 AI 노트·선생님 코멘트에서만 뽑는다(없으면 '요약 데이터 없음') */
function v113LecRows() {
  const out = [];
  const vids = (typeof V108_LEC !== 'undefined' ? V108_LEC : []);
  vids.forEach(([name, subj, file, base, desc], i) => out.push({
    kind: 'video', id: 'vid' + (i + 1), title: name, subj: subj, date: '', period: 0,
    len: '1분 30초~3분', desc: desc || '', href: '', video: base + file, poster: base + 'lec' + (i + 1) + '.jpg'
  }));
  (typeof ALL_LEC !== 'undefined' ? ALL_LEC : []).forEach(l => {
    out.push({ kind: 'lec', id: l.id, title: l.title, subj: l.subject, date: l.date, period: l.period,
      len: '', desc: '', href: '#/lecture/' + encodeURIComponent(l.id), chars: l.chars });
  });
  return out;
}
function v113SummaryOf(id) {
  const n = (typeof AINOTE !== 'undefined' && AINOTE[id]) ? AINOTE[id] : null;
  const cms = (typeof CM !== 'undefined' ? CM.comments : []).filter(c => c.lec === id);
  const pick = cms.filter(c => c.type === 'exam' || c.type === 'key' || c.type === 'trap').slice(0, 3);
  if (!n && !pick.length) return null;
  let body = n ? String(n.concept || '').split(/\n+/).filter(Boolean).slice(0, 2).join(' ') : '';
  if (body.length > 260) body = body.slice(0, 258) + '…';
  return { line: n ? n.line || '' : '', body: body, cms: pick };
}
function v113SummaryCount() {
  return (typeof ALL_LEC !== 'undefined' ? ALL_LEC : []).filter(l => v113SummaryOf(l.id)).length;
}
function v113SummaryHTML() {
  const rows = v113LecRows().filter(r => r.kind === 'lec');
  const subs = [...new Set(rows.map(r => r.subj))];
  const have = rows.filter(r => v113SummaryOf(r.id)).length;
  return `<div class="v113-sum" data-v113-sum>
    <div class="v113-sum-hd"><b>전체 요약</b><span class="cnt">${have} / ${rows.length}개 강의</span>
      <button class="icon-btn" data-v113-close aria-label="닫기">${ic('close')}</button></div>
    <div class="v113-sum-q"><input type="search" id="v113sq" placeholder="요약 검색 — 과목·개념·함정" aria-label="요약 검색">
      <button class="btn btn-sm on" data-v113-f="*">전체</button>${subs.map(s => `<button class="btn btn-sm" data-v113-f="${esc(s)}">${esc(s)}</button>`).join('')}</div>
    <div class="v113-sum-bd">${subs.map(s => {
      const list = rows.filter(r => r.subj === s);
      return `<section class="v113-g" data-subj="${esc(s)}"><h3>${esc(s)} <span>${list.length}강의</span></h3>
      ${list.map(r => { const sm = v113SummaryOf(r.id); return `<details class="v113-item" data-t="${esc((r.title + ' ' + (sm ? sm.line + ' ' + sm.body : '')).toLowerCase())}">
        <summary><b>${esc(r.title)}</b><span>${esc(r.date)} ${r.period ? r.period + '교시' : ''}</span>${sm ? '' : '<i class="no">요약 데이터 없음</i>'}</summary>
        ${sm ? `<div class="v113-bd">${sm.line ? `<p class="ln">${esc(sm.line)}</p>` : ''}${sm.body ? `<p>${esc(sm.body)}</p>` : ''}
          ${sm.cms.length ? `<ul>${sm.cms.map(c => `<li class="${c.type}">${esc(c.clean)}</li>`).join('')}</ul>` : ''}
          <a class="v113-go" href="#/lecture/${encodeURIComponent(r.id)}">이 회차 열기 →</a></div>` : `<div class="v113-bd"><p class="no">이 회차는 AI 노트·코멘트가 없어 요약을 만들지 않았습니다.</p><a class="v113-go" href="#/lecture/${encodeURIComponent(r.id)}">전사본 원문 보기 →</a></div>`}`;
      }).join('')}</section>`;
    }).join('')}</div></div>`;
}
function v113Lectures() {
  const rows = v113LecRows();
  const subjList = [...new Set(rows.map(r => r.subj))];
  const haveSum = v113SummaryCount();
  return `${chrome('#/lectures')}
  <main class="wrap v113-wrap">
    <section class="course-head">
      <span class="eyebrow">강의 모아보기 · ${rows.length}개</span>
      <h1 class="course-title">강의를 <em>한 화면</em>에</h1>
      <p class="lead muted">영상 ${rows.filter(r => r.kind === 'video').length}편과 회차 강의 ${rows.filter(r => r.kind === 'lec').length}개를 한 목록에 모았습니다. 카드를 누르면 그 회차가 바로 열리고, <b>전체 요약</b>을 누르면 이미 정리된 AI 노트·선생님 코멘트만 모아 보여 줍니다.</p>
      <div class="v113-bar"><input type="search" id="v113q" placeholder="강의 검색 — 과목·날짜·제목" aria-label="강의 검색">
        <button class="btn btn-pri btn-sm" data-v113-open-sum>전체 요약 <b>${haveSum}</b></button></div>
      <div class="v113-chips"><button class="btn btn-sm on" data-v113-f="*">전체 ${rows.length}</button>${subjList.map(s => `<button class="btn btn-sm" data-v113-f="${esc(s)}">${esc(s)} ${rows.filter(r => r.subj === s).length}</button>`).join('')}</div>
    </section>
    <div class="v113-grid">${rows.map(r => `<article class="v113-card" data-subj="${esc(r.subj)}" data-t="${esc((r.title + ' ' + r.subj + ' ' + r.date).toLowerCase())}">
      ${r.kind === 'video'
        ? `<video controls preload="none" playsinline poster="${esc(r.poster)}" src="${esc(r.video)}"></video>`
        : `<a class="v113-th" href="${esc(r.href)}"><span class="k">${esc(r.subj)}</span><span class="d">${esc(r.date)} ${r.period ? r.period + '교시' : ''}</span><span class="n">${nf(r.chars || 0)}자 전사</span></a>`}
      <div class="v113-meta"><b>${esc(r.title)}</b><span>${esc(r.subj)}${r.date ? ' · ' + esc(r.date) + (r.period ? ' ' + r.period + '교시' : '') : ''}${r.len ? ' · ' + esc(r.len) : ''}</span></div>
      <div class="v113-acts">${r.kind === 'lec' ? `<a class="btn btn-sm" href="${esc(r.href)}">요약 열기</a><a class="btn btn-sm" href="${esc(r.href)}/ai">AI 해설</a><a class="btn btn-sm" href="${esc(r.href)}/raw">전사본</a>` : `<span class="small muted">내레이션 강의 영상</span>`}</div>
    </article>`).join('')}</div>
    <p class="small muted" style="margin-top:18px">※ 영상 길이는 제작 당시 안내(1분 30초~3분) 기준입니다. 회차 강의는 전사본 원문과 AI 해설·선생님 코멘트로 구성되어 있습니다.</p>
  </main>${footer()}`;
}
function v113After(h) {
  try { if (h === '#/lectures') { const app = $('#app'); if (app) app.innerHTML = v113Lectures(); } } catch (e) { }
}
document.addEventListener('click', (e) => {
  const t = e.target;
  if (t.closest('[data-v113-open-sum]')) { e.preventDefault(); openSheet(v113SummaryHTML()); return; }
  if (t.closest('[data-v113-close]')) { e.preventDefault(); const s = document.querySelector('.v113-sum'); if (s) { const host = s.closest('.sheet'); (host || s).remove(); document.body.classList.remove('lock'); } return; }
  const f = t.closest('[data-v113-f]');
  if (f) {
    e.preventDefault();
    const k = f.getAttribute('data-v113-f');
    const scope = f.closest('.v113-sum') || document;
    scope.querySelectorAll('[data-v113-f]').forEach(b => b.classList.toggle('on', b === f));
    scope.querySelectorAll(k === '*' ? '.v113-item,.v113-card' : '[data-subj]').forEach(el => {
      const ok = k === '*' || el.getAttribute('data-subj') === k;
      if (el.classList.contains('v113-g')) el.hidden = !(k === '*' || el.getAttribute('data-subj') === k);
      if (el.classList.contains('v113-card') || el.classList.contains('v113-item')) el.hidden = !ok;
    });
  }
});
document.addEventListener('input', (e) => {
  const t = e.target; if (!t) return;
  if (t.id === 'v113q') {
    const k = t.value.trim().toLowerCase();
    document.querySelectorAll('.v113-card').forEach(c => { c.hidden = k && c.getAttribute('data-t').indexOf(k) < 0; });
  }
  if (t.id === 'v113sq') {
    const k = t.value.trim().toLowerCase();
    document.querySelectorAll('.v113-item').forEach(c => { c.hidden = k && (c.getAttribute('data-t') || '').indexOf(k) < 0; });
  }
});
/* V113_END */
