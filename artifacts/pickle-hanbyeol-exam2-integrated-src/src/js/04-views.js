/* =========================================================================
   화면 — 날짜×교시(원문·완료 체크) · 과목별 · 시험 일정 · 데이터/검증
   ========================================================================= */
const TPL = BASE.template, EV = BASE.events;
function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function parseD(s) { const [y, m, dd] = s.split('-').map(Number); return new Date(y, m - 1, dd); }
function fmtD(s) { const d = parseD(s); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일(' + BASE.weekdays[(d.getDay() + 6) % 7] + ')'; }
function shortD(s) { const d = parseD(s); return (d.getMonth() + 1) + '/' + d.getDate(); }
function subjectAt(dateStr, p) {
  const d = parseD(dateStr); const wd = (d.getDay() + 6) % 7;
  const ev = EV[dateStr];
  if (ev) {
    if (ev.all_blank) return null;
    if (ev.blank && ev.blank.indexOf(p) >= 0) return null;
    if (ev.override && (p in ev.override)) return ev.override[p];
  }
  if (wd > 4) return null;
  const t = TPL[String(wd)] || [];
  return t[p - 1] || null;
}
function tagMark(t) {
  if (!t) return '';
  if (t.indexOf('확인') >= 0) return '<span class="mk check" aria-hidden="true"></span>';
  if (t.indexOf('옆반') >= 0) return '<span class="mk" aria-hidden="true"></span>';
  return '<span class="mk tx" aria-hidden="true">' + (t.indexOf('방과후') >= 0 ? '방' : '보') + '</span>';
}
function transcriptAt(d, p) { return TRS.find(t => t.date === d && t.period === p); }
function appsAt(d, p) { return APPS.filter(a => a.date === d && a.period === p); }

let filter = 'all';
function buildChips() {
  const box = $('#chips'); if (!box) return;
  const defs = [{ k: 'all', n: '전체' }, { k: 'data', n: '자료 있는 날만' }, { k: 'done', n: '✓ 완료한 날만' }].concat(ORDER.map(k => ({ k, n: short(k) + ' ' + k })));
  box.innerHTML = '';
  defs.forEach(c => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip' + (c.k === 'all' ? ' on' : ''); b.dataset.k = c.k;
    if (SUBJ[c.k] && GVAR[c.k]) b.style.setProperty('--g', GVAR[c.k]);
    b.innerHTML = (SUBJ[c.k] ? '<i class="dot" aria-hidden="true" style="--c:' + (SUBJ[c.k] || {}).color + '"></i>' : '') + c.n;
    b.addEventListener('click', () => {
      filter = c.k;
      $$('#chips .chip').forEach(x => x.classList.toggle('on', x.dataset.k === filter));
      renderWeeks();
    });
    box.appendChild(b);
  });
}
function cellHTML(dateStr, p) {
  const ev = EV[dateStr] || {};
  const s = subjectAt(dateStr, p);
  const recs = REC[dateStr + '-' + p] || [];
  const done = isCellDone(dateStr, p);
  const doneMark = done ? '<span class="mk done" aria-hidden="true">✓</span>' : '';
  if (recs.length) {
    const subj = recs[0].s; const tg = recs[0].tag || '';
    const hasRaw = !!transcriptAt(dateStr, p);
    const lbl = fmtD(dateStr) + ' ' + p + '교시 ' + subj + ' 기록 ' + recs.length + '건' + (tg ? ' (' + tg + ')' : '') + (done ? ' · 완료' : '') + (hasRaw ? ' · 원문 있음' : '');
    return `<div class="cell d ${GCLS[subj] || 'g-accent'}" style="background:${GVAR[subj] || 'var(--g-accent)'}${done ? ';box-shadow:0 0 0 2px #34d399 inset' : ''}" data-d="${dateStr}" data-p="${p}" role="button" tabindex="0" aria-label="${lbl}">
      <span>${short(subj)}</span>${tagMark(tg)}${doneMark}<span class="cnt">${recs.length}</span></div>`;
  }
  if (s) {
    if (filter === 'data' || filter === 'done') return '<div class="cell none" style="border-color:transparent;background-image:none"></div>';
    return `<div class="cell tt" data-d="${dateStr}" data-p="${p}" role="button" tabindex="0" aria-label="${fmtD(dateStr)} ${p}교시 ${s} 수업 · 기록 없음"><span>${short(s)}</span>${doneMark}</div>`;
  }
  if (filter === 'data' || filter === 'done') return '<div class="cell none" style="border-color:transparent;background-image:none"></div>';
  if (ev.all_blank) return `<div class="cell ev" data-d="${dateStr}" data-p="${p}">행사</div>`;
  return '<div class="cell none"></div>';
}
function renderWeeks() {
  const box = $('#weeks'); if (!box) return;
  box.innerHTML = '';
  const daysAll = []; let cur = parseD(BASE.start); const end = parseD(BASE.end);
  while (cur <= end) { daysAll.push(ymd(cur)); cur = new Date(cur.getTime() + 86400000); }
  const weeks = []; let wk = [];
  daysAll.forEach(ds => { wk.push(ds); if (parseD(ds).getDay() === 0) { weeks.push(wk); wk = []; } });
  if (wk.length) weeks.push(wk);
  let n = 0;
  weeks.forEach(w => {
    const mon = w.filter(ds => parseD(ds).getDay() !== 0 && parseD(ds).getDay() !== 6);
    if (!mon.length) return;
    if (filter === 'data' && !mon.some(ds => (REC_COUNT[ds] || 0) > 0)) return;
    if (filter === 'done' && !mon.some(ds => CELLS.some(c => c.d === ds && isCellDone(c.d, c.p)))) return;
    if (SUBJ[filter] && !mon.some(ds => BASE.records.some(r => r.d === ds && r.s === filter))) return;
    n++;
    const card = document.createElement('div'); card.className = 'week';
    let h = `<div class="wkh"><b>${n}주차</b><span>${shortD(w[0])} ~ ${shortD(w[w.length - 1])}</span></div>`;
    h += '<div class="grid"><div class="gh"></div>';
    mon.forEach(ds => { const d = parseD(ds); h += `<div class="gh">${BASE.weekdays[(d.getDay() + 6) % 7]}<b>${d.getDate()}</b></div>`; });
    for (let p = 1; p <= 7; p++) {
      h += `<div class="ph">${p}</div>`;
      mon.forEach(ds => { h += cellHTML(ds, p); });
    }
    h += '</div>';
    const extras = [];
    w.filter(ds => [0, 6].includes(parseD(ds).getDay())).forEach(ds => { const ev = EV[ds]; if (ev) extras.push('<i>' + shortD(ds) + ' ' + BASE.weekdays[(parseD(ds).getDay() + 6) % 7] + ' · ' + ev.label + '</i>'); });
    const evs = mon.filter(ds => EV[ds]).map(ds => {
      const e = EV[ds]; const hot = (e.kind === 'exam' || e.label.indexOf('수행') >= 0) ? ' class="hot"' : '';
      return '<i' + hot + '>' + shortD(ds) + ' · ' + e.label + '</i>';
    });
    const loose = mon.filter(ds => LOOSE[ds] && LOOSE[ds].length).map(ds => '<i>' + shortD(ds) + ' 교시 밖 기록 ' + LOOSE[ds].length + '건</i>');
    const all = [...evs, ...loose, ...extras];
    if (all.length) h += '<div class="wev">' + all.join('') + '</div>';
    card.innerHTML = h; box.appendChild(card);
  });
}
document.addEventListener('click', e => {
  const c = e.target.closest('.cell[data-d]'); if (c) { openCell(c.dataset.d, +c.dataset.p); return; }
  const r = e.target.closest('.recs button[data-go]');
  if (r) { const [d, p] = r.dataset.go.split('#'); switchView('matrix'); openCell(d, +p || 1); }
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const t = e.target.closest('.cell[data-d]');
  if (t) { e.preventDefault(); t.click(); }
});

/* ---- 교시 시트 ---- */
function openCell(dateStr, p) {
  const recs = REC[dateStr + '-' + p] || [];
  const s = subjectAt(dateStr, p);
  const ev = EV[dateStr] || {};
  const mainS = recs.length ? recs[0].s : s;
  const done = isCellDone(dateStr, p);
  const tr = transcriptAt(dateStr, p);
  const apps = appsAt(dateStr, p);
  $('#shdt').textContent = fmtD(dateStr) + ' · ' + p + '교시';
  $('#shst').innerHTML = mainS
    ? `<span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${GVAR[mainS] || '#888'}"></span>${mainS}`
    : (ev.label || '수업 없음');
  let h = '';
  if (recs.length) {
    recs.forEach(r => {
      h += `<div class="rc"><div class="rh"><span class="sub" style="background:${GVAR[r.s] || 'var(--g-accent)'}">${r.s}</span>${r.tag ? `<span class="bdg">${r.tag}</span>` : ''}</div>
        <div class="tt">${esc(r.t)}</div><ul>${r.k.map(x => '<li>' + x + '</li>').join('')}</ul>
        <div class="src">출처 · ${esc(r.src)}</div></div>`;
    });
    if (s && !recs.some(r => r.s === s)) h += `<div class="emptybox">이 교시 정규 수업은 <b>${s}</b>입니다. 위 기록은 옆반·보충 등 <b>다른 과목</b> 자료입니다.</div>`;
  } else if (s) {
    h += `<div class="emptybox">이 교시는 <b>${s}</b> 수업이 있습니다.<br>다만 녹음·공책 필기·정리본이 남아 있지 않아 <b>비워 두었습니다</b> (지어내지 않음).</div>`;
  } else {
    h += `<div class="emptybox">${ev.all_blank ? '이 날은 교과 수업이 없는 날입니다.' : '수업이 편성되지 않은 교시입니다.'}${ev.label ? '<br><b>' + ev.label + '</b>' : ''}</div>`;
  }
  const looseHere = LOOSE[dateStr] || [];
  if (looseHere.length) {
    h += '<div class="scopebox"><b>이 날, 교시를 특정할 수 없는 기록</b>' + looseHere.map(r => `<div style="margin-top:6px"><b style="display:inline">${r.s}</b> ${r.tag ? `<span class="bdg">${r.tag}</span> ` : ''}· ${r.t}</div>`).join('') + '</div>';
  }
  if (mainS && SUBJ[mainS]) h += `<div class="scopebox"><b>2차고사 범위 · ${SUBJ[mainS].exam}</b>${SUBJ[mainS].scope}</div>`;
  if (ev.label && recs.length) h += `<div class="scopebox"><b>이 날 일정</b>${ev.label}</div>`;

  h += `<div class="donebar">
    <button class="tick ${done ? 'on' : ''}" type="button" id="cellDone" aria-pressed="${done}" aria-label="이 교시 학습 완료 체크" style="background:${done ? '' : 'transparent'}">✓</button>
    <span class="mini-note">${done ? '이 교시 학습 완료로 체크됨' : '이 교시 학습을 마쳤으면 체크하세요 (진도 반영)'}</span>
  </div>`;

  const rowBtns = [];
  if (tr) rowBtns.push(`<button class="btn btn-sm btn-grad" type="button" data-raw="${tr.id}">📄 수업 원문 보기 (${(tr.chars / 1000).toFixed(1)}천 자)</button>`);
  if (mainS && DECKS[mainS]) rowBtns.push(`<button class="btn btn-sm" type="button" data-flash="${mainS}">${mainS} 카드 →</button>`);
  if (rowBtns.length) h += `<div class="row" style="margin-top:8px">${rowBtns.join('')}</div>`;
  if (apps.length) h += `<div class="scopebox"><b>이 교시 기존 학습앱</b><div class="row" style="margin-top:5px">${apps.map(a => `<button class="btn btn-sm" type="button" data-app="${a.id}">${esc(appName(a.id))}</button>`).join('')}</div></div>`;

  $('#shb').innerHTML = h;
  $('#cellDone').addEventListener('click', () => {
    const on = toggleCellDone(dateStr, p);
    $('#cellDone').classList.toggle('on', on);
    $('#cellDone').setAttribute('aria-pressed', String(on));
    $('#cellDone').style.background = on ? '' : 'transparent';
    toast(on ? '✓ 완료 체크 · 진도 반영' : '완료 체크를 해제했습니다');
    renderWeeks();
  });
  $$('#shb [data-raw]').forEach(b => b.addEventListener('click', () => { closeSheet(); openRaw(b.dataset.raw); }));
  $$('#shb [data-flash]').forEach(b => b.addEventListener('click', () => { closeSheet(); openFlash(b.dataset.flash); }));
  $$('#shb [data-app]').forEach(b => b.addEventListener('click', () => { closeSheet(); openApp(b.dataset.app); }));
  const sh = $('#sheet'), bd = $('#bd');
  sh.classList.add('on'); sh.setAttribute('aria-hidden', 'false'); bd.classList.add('on');
  $('#shx').focus({ preventScroll: true });
}

/* ---- 학습앱 이름 표시 ---- */
function appName(id) {
  const map = {
    a1110_p6_생명과학_혈액형유전: '혈액형 유전', a1112_p6_생명과학_유전적부동: '유전적 부동',
    a1112_p6_생명과학_유전진화단답형: '유전·진화 단답형', a1113_p3_독서_아이히만비교영상: '아이히만 비교 영상',
    a1113_p3_독서와작문_악의평범성논술: '악의 평범성 논술', a1113_p3_독서와작문_하루대시보드: '하루 대시보드',
    a1113_p4_영어II_소리에서철자로: '소리에서 철자로', a1116_p1_물리학_7칸정리: '물리 7칸 정리',
    a1116_p2_물리학_시간팽창: '시간 팽창', a1116_p3_정치_국회권력분립: '국회·권력분립',
    a1116_p4_물리학_상대성7칸: '상대성 7칸', a1116_p5_영어II_굿즈활동: '굿즈 활동',
    a1117_p1_미적분_정적분기본정리: '정적분 기본정리', a1117_p2_정치_국회법률제정: '국회 법률 제정',
    a1117_p3_국어_로봇도덕적지위_일기: '로봇의 도덕적 지위(일기)', a1117_p4_국어_로봇도덕적지위_수필: '로봇의 도덕적 지위(수필)',
    a1117_p4_영어_가정법should생략: '가정법 should 생략', a1117_p6_생명과학_세포분열유전자빈도: '세포분열·유전자 빈도',
    a1117_p7_미적분_정적분성질계산: '정적분 성질 계산', a1118_p1_미적분_정적분활용: '정적분 활용',
    a1118_p2_생명과학_생물의분류: '생물의 분류', a1118_p3_영어II_ewaste: 'e-waste',
    a1120_p5_국어_공문작성요약: '공문 작성 요약', a1120_p5_국어_기자시점글쓰기: '기자 시점 글쓰기',
    a1120_p5_국어_수행평가피드백: '수행평가 피드백', app1124mat: '11/24 미적분', app1125eng: '11/25 영어',
    app1126bio: '11/26 생명', app1126kor: '11/26 독서', app1126pol: '11/26 정치',
    aunk_정치_대통령제2원집정부제: '대통령제·2원집정부제', aunk_독서와작문_아홉켤레구두: '아홉 켤레 구두',
    a1111_국어_타자에대한상상력: '타인에 대한 상상력', a1118_p1_국어_카메라와워커눈길: '카메라와 워커·눈길',
    a1118_p1_수학_삼차함수속도가속도: '삼차함수·속도가속도', a1117_p3_수학_삼차함수정적분: '삼차함수·정적분',
    a1116_p5_수학_정적분심화예습: '정적분 심화예습', a1117_p5_생명과학_가타카세포분열: '가타카·세포분열'
  };
  return map[id] || id.replace(/^a?\d+_?/, '').replace(/_/g, ' ');
}

/* ---- 과목별 ---- */
function renderSubjects() {
  const sb = $('#subjects');
  sb.innerHTML = ORDER.map(name => {
    const s = SUBJ[name] || {};
    const mine = BASE.records.filter(r => r.s === name);
    const last = mine.length ? mine[mine.length - 1] : null;
    const deck = DECKS[name] || [];
    const trs = TRS.filter(t => t.subject === name);
    const apps = APPS.filter(a => a.subject === name);
    const memo = (store.get('memo', {})[name]) || '';
    const st = stats().bySub[name];
    return `<article class="scard" id="subj-${name}">
      <div class="shead ${GCLS[name]}" style="background:${GVAR[name]}">
        <span class="dot" aria-hidden="true"></span><h3>${name}</h3>
        <span class="ex">${s.exam === '지필 없음' ? '지필 없음' : s.exam}</span>
      </div>
      <div class="sbody">
        <div class="bar-row" style="margin-bottom:8px"><span>진도</span>
          <span class="bar" style="--g:${GVAR[name]}"><i data-bar="${name}" style="width:${st ? st.pct : 0}%"></i></span>
          <b data-pct="${name}">${st ? st.pct : 0}%</b></div>
        <div class="scope">${s.scope}${s.scopeSource ? `<span class="mini-note" style="display:block;margin-top:4px">${esc(s.scopeSource)}</span>` : ''}${last ? `<span class="last">마지막 수업 기록 · ${shortD(last.d)}${last.p ? ' ' + last.p + '교시' : ' (교시 밖)'} · ${esc(last.t)}</span>` : ''}</div>
        ${s.focus ? `<details class="foc"><summary>시험범위 출제 포인트 <i>${s.fcount}</i></summary><ul>${s.focus.map(f => '<li>' + f + '</li>').join('')}</ul>${s.fnote ? `<div class="fnote">${fnoteClean(s.fnote)}</div>` : ''}</details>` : ''}
        ${s.deep ? `<details class="foc deep"><summary>이슈 #13 확정 데이터 보강 <i>${s.deep.points.length + (s.deep.traps || []).length}</i></summary><ul>${s.deep.points.map(p => '<li>' + p + '</li>').join('')}</ul>${(s.deep.traps || []).length ? `<div class="fnote"><b>함정 포인트</b><ul>${s.deep.traps.map(t => '<li>' + t + '</li>').join('')}</ul></div>` : ''}${s.deep.src ? `<div class="fnote">${fnoteClean(s.deep.src)}</div>` : ''}</details>` : ''}
        ${s.plan ? `<div class="uch"><span>${s.plan}</span></div>` : ''}
        <div class="concept">
          <div class="ct">핵심 개념 ${deck.length}장 · 눌러서 상세 카드</div>
          <div class="clist">
            ${deck.map(c => `<button class="crow" type="button" data-flash="${name}" data-card-id="${c.id}">
              <span><span class="t">${esc(c.q)}</span><span class="b">${esc((c.a || '').slice(0, 76))}…</span></span>
              <span class="arr">→</span></button>`).join('')}
          </div>
        </div>
        <div class="scopebox" style="margin-top:10px">
          <b>📄 수업 원문 ${trs.length}교시</b>
          ${trs.length ? `<div class="row" style="margin-top:5px">${trs.map(t => `<button class="btn btn-sm" type="button" data-raw="${t.id}">${shortD(t.date)} ${t.period}교시</button>`).join('')}</div>` : '<div class="mini-note">전사본이 없습니다.</div>'}
        </div>
        <div class="scopebox">
          <b>🧩 기존 학습앱 ${apps.length}개</b>
          <div class="row" style="margin-top:5px">${apps.map(a => `<button class="btn btn-sm" type="button" data-app="${a.id}">${esc(appName(a.id))}${a.scope === 'out' ? ' ⚠' : ''}</button>`).join('')}</div>
          <div class="mini-note" style="margin-top:5px">⚠ 표시는 공식 시험범위 밖 참고 앱입니다.</div>
        </div>
        <div class="scopebox">
          <b>📝 내 한 줄 메모</b>
          <textarea class="memo" data-memo="${name}" aria-label="${name} 메모">${esc(memo)}</textarea>
          <div class="mini-note">입력하면 자동 저장됩니다. JSON 백업은 기능 10.</div>
        </div>
        <div class="uch">${(BASE.units[name] || []).map(u => '<span>' + u + '</span>').join('')}</div>
        <div class="recs">${mine.length ? mine.map(r => `<button type="button" data-go="${r.d}#${r.p || 1}">${shortD(r.d)} ${r.p ? r.p + '교시' : '교시밖'}<i> ${esc(r.t.slice(0, 10))}…</i></button>`).join('') : '<button type="button" disabled>남은 기록 없음</button>'}</div>
      </div>
    </article>`;
  }).join('');
  $$('#subjects [data-card-id]').forEach(b => b.addEventListener('click', () => openFlash(b.dataset.flash, b.dataset.cardId)));
  $$('#subjects [data-raw]').forEach(b => b.addEventListener('click', () => openRaw(b.dataset.raw)));
  $$('#subjects [data-app]').forEach(b => b.addEventListener('click', () => openApp(b.dataset.app)));
  let memoTO = null;
  $$('#subjects [data-memo]').forEach(t => t.addEventListener('input', () => {
    clearTimeout(memoTO);
    memoTO = setTimeout(() => { const m = store.get('memo', {}); m[t.dataset.memo] = t.value; store.set('memo', m); toast('메모 저장'); }, 500);
  }));
}
function fnoteClean(s) { return String(s).replace(/<[^>]+>/g, ''); }

/* ---- 시험 일정 ---- */
function renderExam() {
  let h = `<div class="examcard"><div class="t">2026 2학기 2차고사 · 두 과목</div><div class="d">독서와 작문 12/07 · 영어Ⅱ 12/08</div>`;
  BASE.exam.forEach(d => {
    h += `<div class="dayline">${d.day}</div><table>`;
    d.rows.forEach(r => { h += `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`; });
    h += '</table>';
  });
  h += '</div>';
  h += `<div class="info"><h3>공식 시험 범위</h3><ul>
    ${ORDER.map(s => `<li><b>${s}</b> — ${SUBJ[s].scope}</li>`).join('')}
  </ul><p class="mini-note">${esc(SUBJ['독서와작문'].scopeSource || '')}</p><p class="mini-note">영어Ⅱ 고2 10월 모의고사 원문·문항·해설은 현재 자료에서 확인되지 않았습니다. 해당 문항이나 지문은 임의로 만들지 않았습니다.</p></div>`;
  h += `<div class="info"><h3>바로 시작</h3><div class="row">
      <button class="btn btn-sm btn-grad" type="button" data-run="timer">⏱ 30분 타이머</button>
      <button class="btn btn-sm btn-grad g-eng" type="button" data-run="recall">🙈 암기 가림막</button>
      <button class="btn btn-sm btn-grad g-kor" type="button" data-run="quiz">🎲 랜덤 퀴즈</button>
      <button class="btn btn-sm" type="button" data-run="planner">📅 학습 플래너</button>
    </div></div>`;
  $('#exam').innerHTML = h;
  $$('#exam [data-run]').forEach(b => b.addEventListener('click', () => {
    const a = b.dataset.run;
    if (a === 'timer') openTimer(); else if (a === 'recall') openRecall(); else if (a === 'quiz') openQuiz(); else openPlanner();
  }));
}

/* ---- 데이터·검증 ---- */
function renderInfo() {
  const dates = Object.keys(REC_COUNT).length;
  const kcount = BASE.records.reduce((a, r) => a + r.k.length, 0);
  const fcount = ORDER.reduce((a, s) => a + ((SUBJ[s].focus || []).length), 0);
  const chars = BASE.records.filter(r => r.s && ORDER.includes(r.s)).length;
  let h = `<div class="info"><h3>이 앱은 무엇으로 만들었나</h3><ul>
    <li><b>기간</b> 2026-10-19(월) ~ 2026-12-01(화), 하루 1~7교시</li>
    <li><b>시간표</b> 나이스플러스 2학년 2반 주간 시간표 + 학사일정</li>
    <li><b>수업 기록</b> 수업 녹음 전사본·퍼플렉시티 세션 정리·공책 필기·BAZE 회의록·정리본·학습앱</li>
    <li><b>시험 범위</b> 독서와 작문: ${SUBJ['독서와작문'].scope} / 영어Ⅱ: Lesson 3·Lesson 4·고2 10월 모의고사</li>
    <li><b>독서와 작문 쪽수 근거</b> ${esc(SUBJ['독서와작문'].scopeSource || '')}</li>
    <li>기록 <b>${BASE.records.length}건</b> · 날짜 <b>${dates}일</b> · 핵심 항목 <b>${kcount}개</b> · 출제 포인트 <b>${fcount}개</b> · 두 과목 기록 <b>${chars}건</b></li>
    <li>통합 콘텐츠 — 카드 <b>${STATS.cards}장</b> · 퀴즈 <b>${STATS.quiz}문항</b> · 비교표 <b>${CMP.length}쌍</b> · 치트시트 <b>${CHEAT.length}과목</b> · 서술형 <b>${ESSAY.length}문항</b></li>
    <li>원문·앱 — 전사본 <b>${TRS.length}교시(${(RAW.coverage.chars / 1000).toFixed(0)}천 자)</b> · 학습앱 <b>${APPS.length}개</b></li>
  </ul></div>`;
  h += `<div class="info"><h3>기능 검증 결과</h3><div id="verifyBox" class="mini-note">검증 스크립트 결과를 불러오는 중…</div></div>`;
  h += `<div class="info"><h3>개인정보 처리</h3><ul>
    <li>수업 전사본은 원문을 그대로 두되 <b>${RAW.masking.rules.join('·')}</b>를 마스킹했습니다.</li>
    <li>마스킹 기준 — 학생 이름 <b>${RAW.masking.names}개 목록</b>, 이메일, 전화번호, 출석번호. 마스킹된 자리는 <b>○○</b>로 표시됩니다.</li>
    <li>이 파일은 공개 저장소에 올라가므로 전화번호·주소·건강 기록은 넣지 않았습니다.</li>
    <li>학습 기록(카드·교시 체크·퀴즈·메모)은 <b>이 브라우저 localStorage</b>에만 저장되고 서버로 보내지 않습니다.</li>
  </ul></div>`;
  h += `<div class="info"><h3>🚫 범위 밖·오개념 방어 (${GUARD.mis.length}개)</h3>
    <table class="enr">${GUARD.mis.map(g => `<tr><td style="width:66px"><b>${short(g.s)}</b></td><td><b>${esc(g.t)}</b><div style="color:var(--tx3);font-size:10.5px">${esc(g.why)}</div></td></tr>`).join('')}</table></div>`;
  h += `<div class="info"><h3>공식 범위 밖 자료</h3><ul>${GUARD.out.map(g => `<li><b>${short(g.s)}</b> ${esc(g.t)} — ${esc(g.why)}</li>`).join('')}</ul></div>`;
  h += `<div class="info"><h3>빈칸의 뜻 (지어내지 않았습니다)</h3><ul>
    <li><b>그라데이션 칸</b> = 그 교시에 실제 기록이 있음</li>
    <li><b>수업만·자료 없음</b> = 시간표상 수업은 있으나 녹음·필기·정리본이 없음</li>
    <li><b>점선 + 사선 무늬</b> = 수업이 편성되지 않은 교시</li>
    <li><b>‘행사’ 칸</b> = 체육행사처럼 교과 수업이 없던 날</li>
  </ul></div>`;
  h += `<div class="info"><h3>다른 AI가 이어 붙이는 방법 (인수인계)</h3><ul>
    <li>이 파일은 <b>단일 HTML</b>입니다. 외부 CDN·폰트·이미지 없이 동작합니다.</li>
    <li>공개 API — <code>window.IntApp</code>: <code>store</code>, <code>data</code>, <code>openCell(d,p)</code>, <code>openFlash(subj,id)</code>, <code>openQuiz({subject})</code>, <code>openRaw(tid)</code>, <code>openApp(id)</code>, <code>stats()</code></li>
    <li>저장 키는 모두 <code>pro.v2.*</code> — 다른 기능과 충돌하지 않게 자기 키를 하나 더 쓰세요.</li>
    <li>과목 색은 CSS 변수로 지정 — <code>var(--g-kor)</code> · <code>var(--g-eng)</code>, 텍스트 대비는 <b>4.5:1</b> 기준으로 검증합니다.</li>
  </ul></div>`;
  $('#info').innerHTML = h;
  loadVerify();
}
function loadVerify() {
  const box = $('#verifyBox'); if (!box) return;
  if (typeof VERIFY === 'undefined' || !VERIFY) { box.innerHTML = '검증 결과 파일(verify-report.json)이 없습니다.'; return; }
  const v = VERIFY;
  const m = {};
  (v.features || []).forEach(f => { m[f.name] = (m[f.name] === false || f.ok === false) ? false : true; });
  const names = Object.keys(m);
  const okN = names.filter(n => m[n]).length;
  box.innerHTML = `<table class="enr">
    <tr><td>콘솔 오류</td><td><b>${v.consoleErrors}</b>건 (390×844 · 1280×800)</td></tr>
    <tr><td>가로 넘침</td><td><b>${v.overflow}</b>px</td></tr>
    <tr><td>최저 대비</td><td>다크 <b>${v.contrastDark}:1</b> · 라이트 <b>${v.contrastLight}:1</b> (기준 4.5:1)</td></tr>
    <tr><td>기능 확인</td><td><b>${okN}/${names.length}</b> 통과 — ${names.map(n => '· ' + n + ' ' + (m[n] ? '<b>OK</b>' : '<b style="color:var(--bad)">실패</b>')).join(' ')}</td></tr>
    <tr><td>검증 시각</td><td>${esc(v.at)}</td></tr>
  </table>`;
}
