  /* ══════════════════════════════════════════════════════════════════════
     V103 — 2026-12-06 (pickle-letsgo)
       D-1 실전 센터 — 시험 D-1 위주 기능 10종 (#/d1)
       · 기존 D-3 집중 모드(#/d3·v60)와 겹치지 않게 새 화면으로 얹는다.
         v60·v67·v95·v99의 데이터와 함수는 읽기만 한다.
       · 01 15분 압축팩(내일 1·2교시)        02 실시간 카운트다운·우선순위
         03 과목별 함정·오답 포인트          04 암기 소거 토글(외움/아직)
         05 10·25분 스프린트 + 회독 카운터    06 30초 초고속 훑기 모드
         07 실전 실수 방지 체크리스트         08 O/X · 1줄 스피드 퀴즈
         09 3일 시간표·준비물·컨디션 보드      10 오늘 밤 vs 내일 아침 분배기
       · 모든 상태는 이 기기에 저장(v6.d1*) — 오프라인 단일본에서도 그대로 동작한다.
     ══════════════════════════════════════════════════════════════════════ */

  const D1X = {
    tick: null,                 // 카운트다운 인터벌
    subj: '독서와작문',          // 03·04 탭에서 보고 있는 과목
    traps: null,                // 과목별 함정 캐시
    q: null,                    // 08 퀴즈 상태
    sp: { min: 0, left: 0, on: false, iv: null },   // 05 타이머
    sw: { i: 0, list: null, iv: null, left: 30 },   // 06 훑기 오버레이
    memoFilter: 'todo',         // 04 필터
  };

  /* ---------------------------------- 시간 계산 ---------------------------------- */
  /* v131 — 하드코딩된 '내일' 대신 실제 날짜로 상대 표기를 계산한다. */
  function d1RelDay(dstr) {
    try {
      const t = new Date(); t.setHours(0, 0, 0, 0);
      const d = new Date(String(dstr) + 'T00:00:00');
      const diff = Math.round((d.getTime() - t.getTime()) / 86400000);
      if (diff === 0) return '오늘';
      if (diff === 1) return '내일';
      if (diff === 2) return '모레';
      return String(dstr).slice(5).replace('-', '/');
    } catch (e) { return '시험'; }
  }
  /* 압축팩·손필기 대상 = 다음 시험일(시험이 끝났으면 1일차) */
  function d1PackDay() {
    try {
      const n = d1Next();
      if (n && n.slot && n.slot.day) return n.slot.day;
    } catch (e) { }
    return EXAM_DAYS[0];
  }
  const d1Pad = (n) => String(n).padStart(2, '0');
  const d1Key = (d) => d.getFullYear() + '-' + d1Pad(d.getMonth() + 1) + '-' + d1Pad(d.getDate());
  const d1HM = (t) => d1Pad(t.getHours()) + ':' + d1Pad(t.getMinutes());
  const d1R = (n) => Math.round(n * 10) / 10;

  function d1Slots() {
    const out = [];
    EXAM_DAYS.forEach((day) => {
      (day.slots || []).forEach((sl) => {
        const parts = String(sl.time).split(/[–~-]/);
        const a = (parts[0] || '09:10').trim(), b = (parts[1] || '10:00').trim();
        const st = new Date(day.d + 'T' + a + ':00');
        const en = new Date(day.d + 'T' + b + ':00');
        out.push({ day: day, d: day.d, lab: day.lab, note: day.note, p: sl.p, time: sl.time, st: st, en: en, subjs: sl.subjs, label: sl.label, alt: sl.alt });
      });
    });
    out.sort((x, y) => x.st - y.st);
    return out;
  }
  function d1Next(now) {
    const ns = now ? now.getTime() : Date.now();
    const all = d1Slots();
    for (let i = 0; i < all.length; i++) {
      const s = all[i];
      if (ns < s.st.getTime()) return { slot: s, state: 'before', ms: s.st.getTime() - ns };
      if (ns >= s.st.getTime() && ns < s.en.getTime()) return { slot: s, state: 'now', ms: s.en.getTime() - ns };
    }
    return { slot: null, state: 'done', ms: 0 };
  }
  function d1Span(ms) {
    if (ms <= 0) return '0분';
    const m = Math.floor(ms / 60000), h = Math.floor(m / 60), d = Math.floor(h / 24);
    if (d > 0) return d + '일 ' + (h % 24) + '시간';
    if (h > 0) return h + '시간 ' + (m % 60) + '분';
    const s = Math.floor((ms % 60000) / 1000);
    return m + '분 ' + d1Pad(s) + '초';
  }
  function d1Clock(ms) {
    const t = Math.max(0, Math.floor(ms / 1000));
    return d1Pad(Math.floor(t / 3600)) + ':' + d1Pad(Math.floor((t % 3600) / 60)) + ':' + d1Pad(t % 60);
  }
  function d1TomorrowSubjects() {
    const n = d1Next();
    if (!n.slot) return (EXAM_DAYS[0] && EXAM_DAYS[0].slots[0] ? EXAM_DAYS[0].slots[0].subjs : []).slice();
    return (n.slot.subjs || []).slice();
  }
  // 첫 시험일(12/07) 1·2교시 — 압축팩은 이 두 과목을 기준으로 한다.
  function d1FirstDaySubjects() {
    const d0 = EXAM_DAYS[0] || { slots: [] };
    const out = [];
    (d0.slots || []).slice(0, 2).forEach((s) => (s.subjs || []).forEach((x) => out.push(x)));
    return out.length ? out : ['독서와작문', '물리학Ⅰ'];
  }

  /* ---------------------------------- 데이터: 함정 ---------------------------------- */
  function d1TrapBank() {
    if (D1X.traps) return D1X.traps;
    const bank = {};
    ORDER.forEach((s) => { bank[s] = []; });
    Object.keys(AINOTE || {}).forEach((id) => {
      const t = T[id]; if (!t || !bank[t.subject]) return;
      const tr = (AINOTE[id] || {}).traps || [];
      tr.forEach((x, i) => bank[t.subject].push({ x: x, lec: t.title || '', date: t.date || '', p: t.period || '', id: id, i: i }));
    });
    ORDER.forEach((s) => {
      const c = (V7CHEAT.items || {})[s] || {};
      (c.traps || []).forEach((x, i) => bank[s].push({ x: x, lec: '치트시트 · ' + s, date: '', p: '', id: 'cheat-' + s, i: i }));
    });
    D1X.traps = bank;
    return bank;
  }

  /* ---------------------------------- 데이터: O/X 은행 ---------------------------------- */
  const d1Claim = (t) => {
    let s = String(t || '').replace(/^확인\s*[:·]\s*/, '');
    s = s.split(' — ')[0].split('…')[0].trim();
    s = s.replace(/(쓰기|계산|넘겨짚기|외우기|생각하기|고르기|답하기|적기|보기)$/, (m) => ({
      '쓰기': '쓴다', '계산': '계산한다', '넘겨짚기': '넘겨짚는다', '외우기': '외운다',
      '생각하기': '생각한다', '고르기': '고른다', '답하기': '답한다', '적기': '적는다', '보기': '본다',
    })[m] || m);
    return s.replace(/[.。]$/, '');
  };
  const d1Fix = (t) => {
    const parts = String(t || '').split(' — ');
    return parts.length > 1 ? parts.slice(1).join(' — ').trim() : '';
  };
  let D1_QBANK = null;
  function d1QuizBank() {
    if (D1_QBANK) return D1_QBANK;
    const bank = {};
    ORDER.forEach((s) => { bank[s] = []; });
    Object.keys(INFO8.cards).forEach((id) => {
      const t = T[id]; if (!t || !bank[t.subject]) return;
      const cards = INFO8.cards[id] || [];
      const c8 = cards.find((c) => c.card_no === 8);
      if (!c8 || !c8.items) return;
      c8.items.forEach((it, i) => {
        const raw = String(it.t || '').trim();
        if (!raw || raw.length > 96) return;
        if (/\(좁\/넓\)|\(쉽게\/어렵게\)|\/아니면\//.test(raw)) return;   // 빈칸 템플릿은 문제로 쓰지 않는다
        const src = it.src || '';
        if (src === '암기' || src === '포인트') {
          const q = raw.replace(/^확인\s*[:·]\s*/, '').replace(/…+$/, '').trim();
          if (q.length < 8) return;
          bank[t.subject].push({ q: q, ans: true, why: 'AI 해설·최종점검 암기 항목 — 그대로 맞습니다.', unit: t.title || '', id: id, i: i });
        } else if (src === '함정') {
          const q = d1Claim(raw);
          if (q.length < 8) return;
          const fix = d1Fix(raw);
          // v130 — 보정 문장(‘ — ’ 뒤)이 없는 함정 항목은 실제로는 올바른 암기·조언 문장이라
          //   X로 내면 오채점이 된다(독서 16·물리 15건). 보정이 없는 항목은 문제로 쓰지 않는다.
          if (!fix) return;
          bank[t.subject].push({ q: q, ans: false, why: fix, unit: t.title || '', id: id, i: i });
        }
      });
    });
    D1_QBANK = bank;
    return bank;
  }
  function d1QuizSet(subj, salt) {
    const bank = (d1QuizBank()[subj] || []);
    const T1 = bank.filter((x) => x.ans), F1 = bank.filter((x) => !x.ans);
    const seed = (Number(d1Key(new Date()).replace(/-/g, '')) + (salt || 0) * 17) % 97;
    const pick = (arr, n) => {
      const out = [], step = Math.max(1, Math.floor(arr.length / Math.max(1, n)));
      for (let k = 0; k < n && arr.length; k++) out.push(arr[(seed * 7 + k * step) % arr.length]);
      return out;
    };
    const list = pick(T1, 5).concat(pick(F1, 5));
    for (let i = list.length - 1; i > 0; i--) {                       // 섞기(고정 시드)
      const j = (seed * 13 + i * 31) % (i + 1);
      const t = list[i]; list[i] = list[j]; list[j] = t;
    }
    return list;
  }

  /* ---------------------------------- 데이터: 30초 훑기 ---------------------------------- */
  function d1SwiftItems() {
    const subs = d1TomorrowSubjects();
    const out = [];
    ORDER.forEach((s) => {
      if (subs.indexOf(s) < 0) return;
      const c = (V7CHEAT.items || {})[s] || {};
      (c.numbers || []).slice(0, 4).forEach((n) => out.push({ s: s, t: n, k: '공식·수치' }));
    });
    Object.keys(INFO8.cards).forEach((id) => {
      const t = T[id]; if (!t || subs.indexOf(t.subject) < 0) return;
      const cards = INFO8.cards[id] || [];
      const c8 = cards.find((c) => c.card_no === 8);
      if (c8 && c8.items) {
        c8.items.forEach((it) => {
          const src = it.src || '', raw = String(it.t || '').trim();
          if (!raw || raw.length > 110) return;
          if (src === '함정') {
            const fix = d1Fix(raw);
            if (fix && fix.length > 10) out.push({ s: t.subject, t: fix, k: '함정 → 정답' });
          } else if (src === '암기' || src === '포인트' || src === '선생님') {
            out.push({ s: t.subject, t: raw.replace(/^확인\s*[:·]\s*/, ''), k: src === '선생님' ? '선생님 코멘트' : '암기' });
          }
        });
      }
    });
    // 과목이 번갈아 나오게 정렬하고 24개로 자른다 — 3초에 하나씩 30초 동안.
    const by = {};
    out.forEach((x) => { (by[x.s] = by[x.s] || []).push(x); });
    const keys = Object.keys(by), mixed = [];
    let go = true, n = 0;
    while (go && mixed.length < 40) scanRound(by, keys, mixed);
    function scanRound(map, ks, dst) {
      let added = false;
      ks.forEach((k) => { if (map[k][n]) { dst.push(map[k][n]); added = true; } });
      n++;
      if (!added) go = false;
    }
    return mixed.slice(0, 24);
  }

  /* ---------------------------------- 공용 조각 ---------------------------------- */
  function d1Card(no, title, sub, body, cls) {
    return `<section class="d1x-card ${cls || ''}" id="d1f${no}" aria-labelledby="d1h${no}">
      <header class="d1x-hd"><span class="d1x-no" aria-hidden="true">${d1Pad(no)}</span>
        <div class="d1x-tt"><h2 id="d1h${no}">${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div></header>
      <div class="d1x-bd">${body}</div></section>`;
  }
  function d1SubjChips(cur, act) {
    return `<div class="d1x-chips" role="group" aria-label="과목 선택">${EXAM_SUBJECTS.map((s) =>
      `<button class="chip ${s === cur ? 'on' : ''}" data-d1-subj="${esc(s)}" aria-pressed="${s === cur}">${esc(s)}</button>`).join('')}</div>`;
  }

  /* ============================ 01 · 15분 압축팩 ============================ */
  /* v131 — 안내문도 날짜에서 만든다(고정 '내일 09:10부터 3일간 6과목' 금지) */
  function d1Lede() {
    try {
      const d0 = d1PackDay();
      const rest = EXAM_DAYS.filter((d) => d.d >= d0.d);
      const first = (d0.slots || [])[0];
      const start = first ? String(first.time).split(/[–~-]/)[0].trim() : '09:10';
      const days = rest.length || 1;
      const subjN = rest.reduce((a, d) => a + (d.slots || []).reduce((b, s) => b + (s.subjs || []).length, 0), 0);
      const tail = days > 1 ? `${days}일간 ${subjN}과목` : `${subjN}과목`;
      return `${d1RelDay(d0.d)} ${start}부터 ${tail}. 지금 필요한 것만 열 가지로 모았습니다 — 위에서부터 쓰면 됩니다.`;
    } catch (e) { return '지금 필요한 것만 열 가지로 모았습니다 — 위에서부터 쓰면 됩니다.'; }
  }
  function d1F1() {
    const d0 = d1PackDay() || EXAM_DAYS[0] || { lab: '12/07 (월)' };
    const subs = ((d0.slots || []).slice(0, 2).reduce((a, s) => a.concat(s.subjs || []), [])).filter(Boolean);
    if (!subs.length) subs.push(...d1FirstDaySubjects());
    const cols = subs.map((s) => {
      const c = (V7CHEAT.items || {})[s] || {};
      const rows = (c.secs || []).slice(0, 3).map((sec) => `<div class="d1x-mini">
        <b>${esc(sec.t || '')}</b>
        <ul>${(sec.rows || []).slice(0, 3).map((r) => `<li><span>${esc(r[0])}</span>${esc(r[1])}</li>`).join('')}</ul></div>`).join('');
      const nums = (c.numbers || []).slice(0, 4).map((n) => `<li>${esc(n)}</li>`).join('');
      const traps = (c.traps || []).slice(0, 2).map((n) => `<li>${esc(n)}</li>`).join('');
      return `<article class="d1x-pack">
        <div class="d1x-pack-hd"><b>${esc(s)}</b><span>${esc(c.exam || '')} · ${esc(c.scope || '')}</span></div>
        ${rows}
        ${nums ? `<div class="d1x-keys"><h4>공식·수치</h4><ul>${nums}</ul></div>` : ''}
        ${traps ? `<div class="d1x-traps"><h4>함정</h4><ul>${traps}</ul></div>` : ''}
      </article>`;
    }).join('');
    return d1Card(1, `${d1RelDay(d0.d)} ${esc((d0.slots || []).map((s) => s.p).join('·'))}교시 <em>15분 압축팩</em>`,
      `<b>${esc(d0.lab)}</b> ${esc((d0.slots || []).map((s) => s.p + '교시 ' + (s.subjs || []).join('·')).join(' / '))} — 시험 직전 15분에 볼 것만 모았습니다.`,
      `<div class="d1x-packbar">
        <button class="btn btn-pri btn-sm" data-d1-timer="15">15분 압축 시작</button>
        <a class="btn btn-sm" href="#/cheat">치트시트 전체</a>
        <span class="d1x-hint">버튼을 누르면 아래 05 타이머가 15분으로 켜집니다.</span>
      </div>
      <div class="d1x-packs">${cols}</div>`);
  }

  /* ============================ 02 · 카운트다운 ============================ */
  function d1F2() {
    if (typeof v107CountdownHTML === 'function') return d1Card(2, '실시간 카운트다운 · <em>우선순위</em>', '일·시·분·초와 시험 전/진행 중/쉬는 시간을 1초마다 갱신합니다.', v107CountdownHTML());
    const n = d1Next();
    const all = d1Slots();
    const rows = all.map((s) => {
      const on = n.slot && s.st.getTime() === n.slot.st.getTime();
      const past = s.en.getTime() <= Date.now();
      return `<tr class="${on ? 'on' : ''}${past ? ' past' : ''}">
        <td class="d1x-td-day">${esc(s.lab).replace(' (', '<br>(')}</td>
        <td class="d1x-td-p">${s.p}교시</td>
        <td class="d1x-td-s"><b>${esc(s.subjs.join(' · '))}</b><small>${esc(s.time)}</small></td>
        <td class="d1x-td-l" data-d1-left="${s.d}T${String(s.time).split(/[–~-]/)[0].trim()}">${past ? '지남' : (on ? '진행 중' : d1Span(s.st.getTime() - Date.now()))}</td>
      </tr>`;
    }).join('');
    const big = n.state === 'done'
      ? '<b class="d1x-cd-num">종료</b><span class="d1x-cd-lab">2차고사가 끝났습니다</span>'
      : n.state === 'now'
        ? `<b class="d1x-cd-num" id="d1xCd">${d1Clock(n.ms)}</b><span class="d1x-cd-lab">${esc(n.slot.subjs.join(' · '))} 시험 <b>진행 중</b> · 종료까지</span>`
        : `<b class="d1x-cd-num" id="d1xCd">${d1Clock(n.ms)}</b><span class="d1x-cd-lab">${esc(n.slot.lab)} ${n.slot.p}교시 <b>${esc(n.slot.subjs.join(' · '))}</b> 시작까지</span>`;
    return d1Card(2, '실시간 카운트다운 · <em>우선순위</em>',
      '지금 시각 기준 가장 가까운 시험이 맨 위에 옵니다. 화면은 1초마다 갱신됩니다.',
      `<div class="d1x-cd">${big}<span class="d1x-cd-pri">우선순위 1순위 · ${esc((n.slot ? n.slot.subjs : d1FirstDaySubjects()).join(' · '))}</span></div>
      <div class="d1x-tblwrap"><table class="d1x-tbl">
        <caption class="d1x-cap">3일 6교시 전체 — 지난 교시는 흐리게</caption>
        <thead><tr><th>날짜</th><th>교시</th><th>과목</th><th>남은 시간</th></tr></thead>
        <tbody>${rows}</tbody></table></div>`);
  }

  /* ============================ 03 · 함정 모아보기 ============================ */
  function d1F3() {
    const bank = d1TrapBank();
    const s = EXAM_SUBJECTS.indexOf(D1X.subj) >= 0 ? D1X.subj : EXAM_SUBJECTS[0];
    const list = bank[s] || [];
    const items = list.slice(0, 24).map((x) => `<li>
      <span class="d1x-tr">${x.x}</span>
      <span class="d1x-trsrc">${esc(x.lec)}${x.date ? ' · ' + esc(x.date) : ''}${x.p ? ' · ' + esc(x.p) + '교시' : ''}</span></li>`).join('');
    return d1Card(3, '과목별 <em>함정 · 오답 포인트</em>',
      ALL_LEC.length + '회차 AI 해설의 함정(traps)과 치트시트 함정을 과목별로 모았습니다.',
      `${d1SubjChips(s)}
      <p class="d1x-count">${esc(s)} · 함정 <b>${list.length}</b>개 중 ${Math.min(24, list.length)}개 표시</p>
      <ul class="d1x-traplist">${items || '<li class="d1x-empty">이 과목에 정리된 함정이 없습니다.</li>'}</ul>`);
  }

  /* ============================ 04 · 암기 소거 토글 ============================ */
  function d1MemoItems(s) {
    const c = (V7CHEAT.items || {})[s] || {};
    const items = [];
    (c.numbers || []).forEach((n, i) => items.push({ id: s + '|n' + i, t: n, k: '공식·수치', html: false }));
    (d1TrapBank()[s] || []).slice(0, 16).forEach((x, i) => items.push({ id: s + '|t' + i, t: x.x, k: '함정', html: true }));
    return items;
  }
  function d1F4() {
    const s = EXAM_SUBJECTS.indexOf(D1X.subj) >= 0 ? D1X.subj : EXAM_SUBJECTS[0];
    const memo = store.get('d1memo', {}) || {};
    const items = d1MemoItems(s);
    const done = items.filter((x) => memo[x.id]).length;
    const f = D1X.memoFilter;
    const shown = items.filter((x) => f === 'all' ? true : f === 'done' ? !!memo[x.id] : !memo[x.id]);
    const rows = shown.map((x) => {
      const on = !!memo[x.id];
      return `<li class="d1x-memo${on ? ' on' : ''}">
        <button class="d1x-tick" data-d1-memo="${esc(x.id)}" aria-pressed="${on}" aria-label="${on ? '아직' : '외움'}으로 바꾸기">${on ? ic('check') : ''}</button>
        <span class="d1x-mtext">${x.html ? x.t : esc(x.t)}</span>
        <span class="d1x-mk">${esc(x.k)}</span></li>`;
    }).join('');
    return d1Card(4, '암기 <em>소거 토글</em>',
      '외운 항목은 접어 두고, 아직인 것만 모아 회독합니다. 선택은 이 기기에 저장됩니다.',
      `${d1SubjChips(s)}
      <div class="d1x-memobar">
        <div class="d1x-filters" role="group" aria-label="암기 필터">
          <button class="chip ${f === 'todo' ? 'on' : ''}" data-d1-mfilter="todo" aria-pressed="${f === 'todo'}">아직 ${items.length - done}</button>
          <button class="chip ${f === 'done' ? 'on' : ''}" data-d1-mfilter="done" aria-pressed="${f === 'done'}">외움 ${done}</button>
          <button class="chip ${f === 'all' ? 'on' : ''}" data-d1-mfilter="all" aria-pressed="${f === 'all'}">전체 ${items.length}</button>
        </div>
        <button class="btn btn-sm" data-d1-mreset>이 과목 초기화</button>
      </div>
      <ul class="d1x-memolist">${rows || '<li class="d1x-empty">표시할 항목이 없습니다 — <button class="d1x-link" data-d1-mfilter="all">전체 보기</button></li>'}</ul>`);
  }

  /* ============================ 05 · 스프린트 타이머 ============================ */
  function d1SpToday() {
    const st = store.get('d1sprint', null) || {};
    const k = d1Key(new Date());
    if (st.d !== k) return { d: k, n: 0, min: 0 };
    return { d: k, n: st.n || 0, min: st.min || 0 };
  }
  function d1F5() {
    const st = d1SpToday();
    const left = D1X.sp.left;
    const leftSlots = d1Slots().filter((x) => x.en.getTime() > Date.now()).length;
    return d1Card(5, '스프린트 타이머 · <em>오늘 회독</em>',
      '쉬는 시간·야자 직전처럼 짧게 몰아칠 때 씁니다. 끝나면 오늘 회독이 1 올라갑니다.',
      `<div class="d1x-timer">
        <div class="d1x-clock" id="d1xClock">${d1Clock(left * 60000)}</div>
        <div class="d1x-tbtns" role="group" aria-label="타이머">
          <button class="btn btn-sm" data-d1-timer="10">10분</button>
          <button class="btn btn-pri btn-sm" data-d1-timer="25">25분</button>
          <button class="btn btn-sm" data-d1-timer="15">15분</button>
          <button class="btn btn-sm" data-d1-tstart="${D1X.sp.on ? '0' : '1'}">${D1X.sp.on ? '멈춤' : '시작'}</button>
          <button class="btn btn-sm" data-d1-treset>리셋</button>
        </div>
        <div class="d1x-counters">
          <div><b>${st.n}</b><span>오늘 회독</span></div>
          <div><b>${st.min}</b><span>오늘 집중(분)</span></div>
          <div><b>${leftSlots}</b><span>남은 교시</span></div>
        </div>
      </div>`);
  }

  /* ============================ 06 · 30초 훑기 ============================ */
  function d1F6() {
    const list = d1SwiftItems();
    return d1Card(6, '30초 <em>초고속 훑기</em>',
      '최종점검·공식·키워드만 큰 글씨로 넘깁니다. 3초에 하나씩, 30초면 한 바퀴.',
      `<div class="d1x-swatch">
        <div class="d1x-swprev" aria-hidden="true">${list.slice(0, 3).map((x) => `<span>${esc(String(x.t).replace(/<[^>]+>/g, ''))}</span>`).join('')}</div>
        <button class="btn btn-pri" data-d1-swift="1">30초 훑기 시작 (${list.length}장)</button>
        <p class="d1x-hint">${esc(d1TomorrowSubjects().join(' · '))} 기준 · 좌우로 넘기거나 화면을 눌러 다음 장으로.</p>
      </div>`);
  }

  /* ============================ 07 · 실수 방지 체크 ============================ */
  const D1_CHECK = [
    { t: 'OMR 마킹은 문항 번호를 소리 없이 짚고 한 칸씩 — 밀림이 가장 흔한 감점', g: '공통' },
    { t: '답안지 옮겨 적기: 마지막 5분은 새 문제 대신 옮긴 답 검산', g: '공통' },
    { t: '모르는 문항은 표시만 하고 넘기기 — 1문항에 3분 이상 쓰지 않기', g: '공통' },
    { t: 'v = fλ 는 f·λ가 반비례 — 파장이 길면 진동수가 작다', g: '물리학Ⅰ' },
    { t: '진폭은 2A로 쓰는 자리가 있다 — A(최댓값)와 진폭을 바꿔 쓰지 않기', g: '물리학Ⅰ' },
    { t: 'E = hc/λ — 파장이 길수록 에너지는 작다(방향·부호 확인)', g: '물리학Ⅰ' },
    { t: 'C = εS/d — d는 분모, 간격이 커지면 C는 작아진다', g: '물리학Ⅰ' },
    { t: '정적분 넓이는 절댓값 — 교점을 먼저 찾아 구간을 나눈다', g: '미적분Ⅰ' },
    { t: '기함수 대칭이면 ∫₋ₐᵃ f = 0 — 우함수는 2∫₀ᵃ로 바꿔 계산', g: '미적분Ⅰ' },
    { t: '적분 계산은 마지막에 부호·계수를 한 번 더 확인', g: '미적분Ⅰ' },
    { t: '독서: 선택지가 본문에 없는 정보를 붙이면 오답 — 근거 문단을 손으로 짚기', g: '독서와작문' },
    { t: '제목·주제는 “글 전체를 덮는가” 하나로 판정', g: '독서와작문' },
    { t: '생명과학: 표현형 비를 먼저 판정하고 인자형을 확정', g: '생명과학' },
    { t: '영어Ⅱ: 어법은 주어·동사 수 일치부터 — 빈칸은 문장 구조 먼저', g: '영어Ⅱ' },
    { t: '정치: 정족수·임기 같은 숫자는 표로 정리해 두고 본다', g: '정치' },
    { t: '시험 15분 전 도착 · 물·화장실은 시작 전에 끝내기', g: '공통' },
  ];
  function d1F7() {
    const done = store.get('d1chk', {}) || {};
    const n = D1_CHECK.filter((x, i) => done['c' + i]).length;
    const rows = D1_CHECK.map((x, i) => {
      const on = !!done['c' + i];
      return `<li class="d1x-chk${on ? ' on' : ''}">
        <button class="d1x-tick" data-d1-chk="c${i}" aria-pressed="${on}" aria-label="${esc(x.t)}">${on ? ic('check') : ''}</button>
        <span class="d1x-ctext">${esc(x.t)}</span><span class="d1x-ctag">${esc(x.g)}</span></li>`;
    }).join('');
    return d1Card(7, '실전 <em>실수 방지</em> 체크리스트',
      '시험 시작 전 1분, 이 목록만 훑어도 아까운 감점이 줄어듭니다.',
      `<p class="d1x-count">${n} / ${D1_CHECK.length} 확인</p>
      <ul class="d1x-chklist">${rows}</ul>`);
  }

  /* ============================ 08 · O/X 스피드 퀴즈 ============================ */
  function d1QuizStart(subj, salt) {
    const list = d1QuizSet(subj, salt);
    D1X.q = { subj: subj, list: list, i: 0, score: 0, picked: null, wrong: [], salt: salt || 0 };
  }
  function d1F8() {
    if (!D1X.q || D1X.q.subj !== D1X.subj) d1QuizStart(D1X.subj);
    const q = D1X.q, list = q.list;
    if (!list.length) {
      return d1Card(8, 'O/X · <em>1줄 스피드 퀴즈</em>', '10문항 · 즉시 채점·해설',
        `${d1SubjChips(q.subj)}<p class="d1x-empty">이 과목의 문제 데이터를 찾지 못했습니다.</p>`);
    }
    const done = q.i >= list.length;
    let body = '';
    if (done) {
      const pct = Math.round(q.score / list.length * 100);
      body = `<div class="d1x-score"><b>${q.score}<span>/${list.length}</span></b>
        <p>${pct >= 80 ? '아주 좋습니다 — 이대로 갑니다.' : pct >= 50 ? '절반 넘겼습니다. 틀린 것만 04번 소거 토글로.' : '틀린 문항을 해설로 다시 보고 한 번 더.'}</p>
        <div class="d1x-sbtns"><button class="btn btn-pri btn-sm" data-d1-qretry="1">새 10문항</button></div></div>
        ${q.wrong.length ? `<ul class="d1x-wrong">${q.wrong.map((w) => `<li><b>${w.ans ? 'O' : 'X'}</b><span>${esc(w.q)}</span><em>${esc(w.why)}</em></li>`).join('')}</ul>` : ''}`;
    } else {
      const it = list[q.i];
      const picked = q.picked;
      body = `<div class="d1x-qhead"><span class="d1x-qn">${q.i + 1}<i>/${list.length}</i></span>
        <span class="d1x-qunit">${esc(it.unit)}</span><span class="d1x-qscore">맞음 ${q.score}</span></div>
        <p class="d1x-qtext">${esc(it.q)}</p>
        <div class="d1x-ox" role="group" aria-label="O 또는 X">
          <button class="d1x-oxbtn ${picked === true ? (it.ans ? 'right' : 'wrong') : ''}" data-d1-ans="1" ${picked !== null ? 'disabled' : ''}>O</button>
          <button class="d1x-oxbtn ${picked === false ? (!it.ans ? 'right' : 'wrong') : ''}" data-d1-ans="0" ${picked !== null ? 'disabled' : ''}>X</button>
        </div>
        ${picked !== null ? `<div class="d1x-fb ${picked === it.ans ? 'ok' : 'no'}">
          <b>${picked === it.ans ? '정답' : '오답'} · 정답은 ${it.ans ? 'O' : 'X'}</b>
          <p>${esc(it.why)}</p>
          <button class="btn btn-pri btn-sm" data-d1-qnext="1">${q.i + 1 === list.length ? '결과 보기' : '다음 문항'}</button></div>` : '<p class="d1x-hint">맞으면 O, 틀리면 X. 고르면 바로 해설이 나옵니다.</p>'}`;
    }
    return d1Card(8, 'O/X · <em>1줄 스피드 퀴즈</em>', '10문항 · 즉시 채점·해설 — 08번 최종점검·함정 데이터에서 뽑았습니다.', d1SubjChips(q.subj) + body);
  }

  /* ============================ 09 · 3일 보드 ============================ */
  function d1F9() {
    const done = store.get('d1chk', {}) || {};
    const prep = [
      ['학생증·수험 표시', 'p0'], ['필기도구(검정·빨강)', 'p1'], ['지우개·수정테이프', 'p2'],
      ['손목시계', 'p3'], ['물·간식', 'p4'], ['교과서·정리 노트', 'p5'],
    ];
    const prepRows = prep.map(([t, k]) => {
      const on = !!done[k];
      return `<li class="d1x-chk${on ? ' on' : ''}"><button class="d1x-tick" data-d1-chk="${k}" aria-pressed="${on}" aria-label="${esc(t)}">${on ? ic('check') : ''}</button><span class="d1x-ctext">${esc(t)}</span></li>`;
    }).join('');
    const routine = [
      ['오늘 밤', '01:00 전 취침 — 04번 소거 토글로 아직인 것만 마무리'],
      ['기상', '07:00 기상 · 세수 → 아침 식사(가볍게)'],
      ['출발', '08:20 ~ 08:30 등교 · 시험 15분 전 착석'],
      ['1교시 전', '15분 압축팩(01번) 소리 없이 훑기'],
      ['교시 사이', '10분 쉬는 시간 — 다음 과목 치트 1장만'],
      ['끝난 뒤', '바로 복기하지 않기 — 다음 날 과목으로 전환'],
    ];
    const days = EXAM_DAYS.map((day) => `<div class="d1x-daycard">
      <h3>${esc(day.lab)}<span>${esc(day.note)}</span></h3>
      ${day.slots.map((s) => `<div class="d1x-dslot"><span class="p">${s.p}교시</span>
        <b>${esc(s.subjs.join(' · '))}</b><small>${esc(s.time)}</small></div>`).join('')}
    </div>`).join('');
    return d1Card(9, '3일 시간표 · <em>준비물 · 컨디션</em>',
      '월(독서와작문·물리학Ⅰ) / 화(정치·영어Ⅱ) / 수(생명과학·미적분Ⅰ) — 교시 시각 그대로.',
      `<div class="d1x-days">${days}</div>
      <div class="d1x-board">
        <div><h4>준비물</h4><ul class="d1x-chklist tight">${prepRows}</ul></div>
        <div><h4>컨디션 루틴</h4><ul class="d1x-routine">${routine.map(([k, v]) => `<li><b>${esc(k)}</b><span>${esc(v)}</span></li>`).join('')}</ul></div>
      </div>`);
  }

  /* ============================ 10 · 밤/아침 분배기 ============================ */
  function d1SplitPlan() {
    const now = new Date();
    const nightEnd = new Date(now.getTime());
    nightEnd.setHours(1, 0, 0, 0);
    if (nightEnd <= now) nightEnd.setDate(nightEnd.getDate() + 1);
    const nightMin = Math.max(0, Math.round((nightEnd - now) / 60000));
    const morning = Math.max(0, Math.round((nightMin - 10)));
    const subs = d1TomorrowSubjects();
    const s1 = subs[0] || '1교시 과목', s2 = subs[1] || subs[0] || '2교시 과목';
    const n1 = Math.round(morning * 0.55), n2 = Math.max(0, morning - n1 - 10);
    return {
      now: now,
      nightMin: nightMin,
      rows: [
        { w: d1HM(now) + ' ~ 01:00', min: nightMin, what: s1 + ' 함정·소거 토글 → ' + s2 + ' 공식 정리', how: '03·04번으로 아직인 항목만, 25분 스프린트 2회' },
        { w: '01:00 ~ 07:00', min: 360, what: '취침', how: '수면이 마지막 회독보다 낫습니다 — 6시간은 확보' },
        { w: '07:00 ~ 08:00', min: 60, what: '아침 식사 · 1교시 압축팩 훑기(01번)', how: '새로 외우지 않기 — 눈으로만 15분' },
        { w: '08:00 ~ 08:40', min: 40, what: '08번 최종점검 · 07번 실수 체크', how: '큰 글씨 훑기(06번) 1~2바퀴' },
      ],
    };
  }
  function d1F10() {
    const p = d1SplitPlan();
    const rows = p.rows.map((r) => `<tr><td class="d1x-td-w">${esc(r.w)}</td><td class="d1x-td-m">${r.min}분</td>
      <td><b>${esc(r.what)}</b><small>${esc(r.how)}</small></td></tr>`).join('');
    return d1Card(10, `${d1RelDay(d1PackDay().d)} 시험 전 밤 vs <em>아침</em>`,
      '남은 시간을 실제 시각으로 계산해 나눠 줍니다. 새로고침하면 지금 시각으로 다시 잡습니다.',
      `<p class="d1x-count">지금 <b>${esc(d1HM(p.now))}</b> · 취침까지 <b>${p.nightMin}분</b> — 그중 공부는 25분 스프린트로 끊어서.</p>
      <div class="d1x-tblwrap"><table class="d1x-tbl"><thead><tr><th>시간대</th><th>분</th><th>무엇을</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="d1x-packbar"><button class="btn btn-sm" data-d1-rerun="1">지금 기준 다시 계산</button>
      <span class="d1x-hint">잠은 줄이지 말고, 남은 시간은 25분 단위로 끊는 편이 기억이 오래 갑니다.</span></div>`);
  }

  /* ============================ 화면 ============================ */
  function v103View() {
    const n = d1Next();
    const lab = n.state === 'done' ? '시험 종료' : (n.state === 'now' ? '시험 진행 중' : d1RelDay(n.slot.d));
    const head = `${n.slot ? esc(n.slot.lab + ' ' + n.slot.p + '교시 ' + n.slot.subjs.join(' · ')) : '2차고사 3일'}`;
    const nav = [
      [1, '압축팩'], [2, '카운트다운'], [3, '함정'], [4, '소거'], [5, '스프린트'],
      [6, '30초 훑기'], [7, '실수 체크'], [8, 'O/X 퀴즈'], [9, '3일 보드'], [10, '밤·아침'],
    ].map(([i, t]) => `<button class="d1x-navb" data-d1-jump="d1f${i}">${d1Pad(i)} <span>${t}</span></button>`).join('');
    return `${chrome('#/d1')}
    <main class="wrap d1x" id="d1x">
      <section class="d1x-hero">
        <div class="d1x-hero-l">
          <span class="d1x-kicker">D-1 실전 센터 · 10가지</span>
          <h1 class="d1x-h1">${lab}<em>${head}</em></h1>
          <p class="d1x-lede">${esc(d1Lede())}</p>
        </div>
        <div class="d1x-hero-r">
          <div class="d1x-big"><b id="d1xHeroCd">${n.state === 'done' ? '—' : d1Clock(n.ms)}</b><span>${n.state === 'now' ? '시험 종료까지' : '다음 시험까지'}</span></div>
          <a class="btn btn-pri btn-sm" href="#/d3">${esc(examInfo().label)} 집중 모드</a>
        </div>
      </section>
      <nav class="d1x-nav" aria-label="D-1 기능 10종 바로가기">${nav}</nav>
      ${typeof v110D1Card === 'function' ? v110D1Card() : ''}
      ${d1F1()}${d1F2()}${d1F3()}${d1F4()}${d1F5()}${d1F6()}${d1F7()}${d1F8()}${d1F9()}${d1F10()}
      ${footer()}
    </main>`;
  }

  /* ============================ 상호작용 ============================ */
  function d1Rerender() {
    const app = document.getElementById('d1x');
    if (!app) return;
    const y = window.scrollY;
    const box = app.closest('#app') || app.parentElement;
    if (box) box.innerHTML = v103View();
    window.scrollTo({ top: y, left: 0, behavior: 'auto' });
    d1Ticker();
  }
  function d1Ticker() {
    if (D1X.tick) { clearInterval(D1X.tick); D1X.tick = null; }
    if (!document.getElementById('d1x')) return;
    const step = () => {
      const cd = document.getElementById('d1xCd');
      const hero = document.getElementById('d1xHeroCd');
      const n = d1Next();
      if (cd) cd.textContent = n.state === 'done' ? '종료' : d1Clock(n.ms);
      if (hero) hero.textContent = n.state === 'done' ? '—' : d1Clock(n.ms);
      $$('[data-d1-left]').forEach((el) => {
        const t = el.getAttribute('data-d1-left');
        const st = new Date(t.replace(' ', 'T') + ':00');
        const left = st.getTime() - Date.now();
        el.textContent = left > 0 ? d1Span(left) : '진행/지남';
      });
    };
    step();
    D1X.tick = setInterval(step, 1000);
  }
  function d1TimerPaint() {
    const c = document.getElementById('d1xClock');
    if (c) c.textContent = d1Clock(D1X.sp.left * 60000);
    const b = document.querySelector('[data-d1-tstart]');
    if (b) { b.setAttribute('data-d1-tstart', D1X.sp.on ? '0' : '1'); b.textContent = D1X.sp.on ? '멈춤' : '시작'; }
  }
  function d1TimerRun(on) {
    if (D1X.sp.iv) { clearInterval(D1X.sp.iv); D1X.sp.iv = null; }
    D1X.sp.on = false;
    if (!on) { d1TimerPaint(); return; }
    if (D1X.sp.left <= 0) { try { toast('먼저 10·15·25분 중 하나를 고르세요'); } catch (e) { } return; }
    D1X.sp.on = true;
    D1X.sp.iv = setInterval(() => {
      D1X.sp.left = Math.max(0, D1X.sp.left - 1 / 60);
      d1TimerPaint();
      if (D1X.sp.left <= 0) {
        clearInterval(D1X.sp.iv); D1X.sp.iv = null; D1X.sp.on = false;
        const st = d1SpToday();
        store.set('d1sprint', { d: st.d, n: st.n + 1, min: Math.round(st.min + (D1X.sp.min || 1)) });
        D1X.sp.left = 0;
        try { toast('스프린트 완료 · 오늘 회독 ' + (st.n + 1) + '회'); } catch (e) { }
        d1Rerender();
      }
    }, 1000);
    d1TimerPaint();
  }
  function d1StartTimer(min) {
    D1X.sp.min = min; D1X.sp.left = min;
    d1TimerPaint();
    d1TimerRun(true);
    const el = document.getElementById('d1f5');
    if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
    try { toast(min + '분 스프린트 시작'); } catch (e) { }
  }

  /* ---------- 06 오버레이 ---------- */
  function d1SwiftClose() {
    if (D1X.sw.iv) { clearInterval(D1X.sw.iv); D1X.sw.iv = null; }
    const el = document.getElementById('d1xSwift');
    if (el) el.remove();
    document.documentElement.removeAttribute('data-d1-swift');
  }
  function d1SwiftPaint() {
    const el = document.getElementById('d1xSwift');
    if (!el) return;
    const list = D1X.sw.list, i = D1X.sw.i;
    const it = list[i];
    if (!it) { d1SwiftClose(); return; }
    el.querySelector('.d1x-sw-k').textContent = it.k + ' · ' + it.s;
    el.querySelector('.d1x-sw-t').innerHTML = String(it.t).replace(/<[^>]+>/g, '');
    el.querySelector('.d1x-sw-n').textContent = (i + 1) + ' / ' + list.length;
    el.querySelector('.d1x-sw-bar i').style.width = Math.round((i + 1) / list.length * 100) + '%';
  }
  function d1SwiftOpen() {
    const list = d1SwiftItems();
    if (!list.length) { try { toast('훑을 카드가 없습니다'); } catch (e) { } return; }
    D1X.sw.list = list; D1X.sw.i = 0;
    const el = document.createElement('div');
    el.id = 'd1xSwift';
    el.className = 'd1x-swift';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', '30초 초고속 훑기');
    el.innerHTML = `<div class="d1x-sw-in">
      <div class="d1x-sw-top"><span class="d1x-sw-k"></span><span class="d1x-sw-n"></span>
        <button class="icon-btn" data-d1-swclose="1" aria-label="닫기">${ic('close')}</button></div>
      <div class="d1x-sw-body"><p class="d1x-sw-t"></p></div>
      <div class="d1x-sw-bar"><i></i></div>
      <div class="d1x-sw-foot"><button class="btn btn-sm" data-d1-swstep="-1">이전</button>
        <button class="btn btn-pri btn-sm" data-d1-swstep="1">다음</button>
        <span class="d1x-sw-tip">누르면 다음 장 · ESC 닫기</span></div>
    </div>`;
    document.body.appendChild(el);
    document.documentElement.setAttribute('data-d1-swift', '1');
    d1SwiftPaint();
    D1X.sw.iv = setInterval(() => {
      if (D1X.sw.i + 1 >= D1X.sw.list.length) { d1SwiftClose(); return; }
      D1X.sw.i++; d1SwiftPaint();
    }, 3000);
  }

  /* ---------- 라우트 ---------- */
  function v103After(h) {
    const on = (h || '').indexOf('#/d1') === 0;
    if (!on) {
      if (D1X.tick) { clearInterval(D1X.tick); D1X.tick = null; }
      d1SwiftClose();
      try { d1HomeCard(h); } catch (e) { }
      return;
    }
    d1Ticker();
    // 홈·D-3에서 들어온 경우엔 위에서부터
    if (!(h || '').startsWith('#/d1#')) window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }

  /* 홈·집중 모드에 D-1 실전 센터 입구를 붙인다 */
  function d1HomeCard(h) {
    const main = document.querySelector('#app > main');
    if (!main || main.querySelector('.d1x-cta')) return;
    if (!(h === '#/' || h === '' || (h || '').indexOf('#/d3') === 0)) return;
    const n = d1Next();
    const lab = n.state === 'done' ? '2차고사 종료' : (n.slot ? n.slot.lab + ' ' + n.slot.p + '교시 ' + n.slot.subjs.join(' · ') : '');
    const left = n.state === 'done' ? '' : d1Span(n.ms) + ' 남음';
    const el = document.createElement('a');
    el.className = 'd1x-cta';
    el.href = '#/d1';
    el.innerHTML = `<span class="d1x-cta-k">D-1 실전 센터 · 10가지</span>
      <b>${esc(lab)}</b>
      <span class="d1x-cta-m">압축팩 · 카운트다운 · 함정 · 소거 토글 · 스프린트 · O/X 퀴즈 · 밤/아침 분배${left ? ' — ' + esc(left) : ''}</span>
      <span class="d1x-cta-go">열기 →</span>`;
    main.insertBefore(el, main.firstChild);
  }

  /* ---------- 이벤트(문서 위임) ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target; if (!t || !t.closest) return;
    const hit = (sel) => t.closest(sel);

    const jump = hit('[data-d1-jump]');
    if (jump) {
      e.preventDefault();
      const el = document.getElementById(jump.getAttribute('data-d1-jump'));
      if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
      return;
    }
    if (hit('[data-d1-subj]')) {
      e.preventDefault();
      const s = hit('[data-d1-subj]').getAttribute('data-d1-subj');
      D1X.subj = s;
      if (!D1X.q || D1X.q.subj !== s) d1QuizStart(s);
      if (document.getElementById('d1x')) d1Rerender();
      return;
    }
    const mf = hit('[data-d1-mfilter]');
    if (mf) { e.preventDefault(); D1X.memoFilter = mf.getAttribute('data-d1-mfilter'); d1Rerender(); return; }
    const mt = hit('[data-d1-memo]');
    if (mt) {
      e.preventDefault();
      const key = mt.getAttribute('data-d1-memo');
      const memo = store.get('d1memo', {}) || {};
      if (memo[key]) delete memo[key]; else memo[key] = 1;
      store.set('d1memo', memo);
      d1Rerender(); return;
    }
    if (hit('[data-d1-mreset]')) {
      e.preventDefault();
      const memo = store.get('d1memo', {}) || {};
      Object.keys(memo).forEach((k) => { if (k.indexOf(D1X.subj + '|') === 0) delete memo[k]; });
      store.set('d1memo', memo); d1Rerender(); return;
    }
    const tt = hit('[data-d1-timer]');
    if (tt) { e.preventDefault(); d1StartTimer(Number(tt.getAttribute('data-d1-timer')) || 10); return; }
    const ts = hit('[data-d1-tstart]');
    if (ts) { e.preventDefault(); d1TimerRun(ts.getAttribute('data-d1-tstart') !== '0'); return; }
    if (hit('[data-d1-treset]')) { e.preventDefault(); d1TimerRun(false); D1X.sp.left = D1X.sp.min || 0; d1TimerPaint(); return; }
    const chk = hit('[data-d1-chk]');
    if (chk) {
      e.preventDefault();
      const k = chk.getAttribute('data-d1-chk');
      const done = store.get('d1chk', {}) || {};
      if (done[k]) delete done[k]; else done[k] = 1;
      store.set('d1chk', done); d1Rerender(); return;
    }
    const ans = hit('[data-d1-ans]');
    if (ans && D1X.q) {
      e.preventDefault();
      if (D1X.q.picked !== null) return;
      const v = ans.getAttribute('data-d1-ans') === '1';
      const it = D1X.q.list[D1X.q.i];
      D1X.q.picked = v;
      if (v === it.ans) D1X.q.score++;
      else D1X.q.wrong.push({ q: it.q, ans: it.ans, why: it.why });
      d1Rerender(); return;
    }
    if (hit('[data-d1-qnext]')) {
      e.preventDefault();
      if (!D1X.q) return;
      D1X.q.i++; D1X.q.picked = null; d1Rerender(); return;
    }
    if (hit('[data-d1-qretry]')) { e.preventDefault(); d1QuizStart(D1X.subj, (D1X.q ? D1X.q.salt : 0) + 1); d1Rerender(); return; }
    if (hit('[data-d1-swift]')) { e.preventDefault(); d1SwiftOpen(); return; }
    if (hit('[data-d1-swclose]')) { e.preventDefault(); d1SwiftClose(); return; }
    const sw = hit('[data-d1-swstep]');
    if (sw) {
      e.preventDefault();
      const d = Number(sw.getAttribute('data-d1-swstep')) || 1;
      D1X.sw.i = Math.max(0, Math.min(D1X.sw.list.length - 1, D1X.sw.i + d));
      d1SwiftPaint();
      if (D1X.sw.iv) { clearInterval(D1X.sw.iv); D1X.sw.iv = null; }
      return;
    }
    if (hit('[data-d1-rerun]')) { e.preventDefault(); d1Rerender(); try { toast('지금 시각으로 다시 계산했습니다'); } catch (e) { } return; }
  }, true);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.getElementById('d1xSwift')) { d1SwiftClose(); }
    if (!document.getElementById('d1xSwift')) return;
    if (e.key === 'ArrowRight' || e.key === ' ') {
      const b = document.querySelector('[data-d1-swstep="1"]');
      if (b) { e.preventDefault(); b.click(); }
    } else if (e.key === 'ArrowLeft') {
      const b = document.querySelector('[data-d1-swstep="-1"]');
      if (b) { e.preventDefault(); b.click(); }
    }
  });
  /* V103_END */
