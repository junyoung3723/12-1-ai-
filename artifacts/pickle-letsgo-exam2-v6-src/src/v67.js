  /* ══════════════════════════════════════════════════════════════════════
     v67 · 2026-12-05 (pickle-letsgo)
     시험 이틀 전 업데이트 — 새 기능 10가지
       1 시험 당일 교시 타이머·알림     2 과목 자동 배정 포모도로
       3 오답 간격 반복 재출제          4 진도율 대시보드
       5 과목별 남은 범위 체크          6 오프라인 저장(서비스 워커)
       7 학습 기록 내보내기·가져오기     8 집중 모드
       9 수면·컨디션 체크·취침 알림     10 시험 끝난 과목 가채점·회고
     모든 기록은 store(v6.v67.*)에 저장된다. localStorage가 막히면 메모리로 대신한다.
     외부 요청·추적 코드는 없다(서비스 워커는 같은 사이트 파일만 캐시).
     이 블록은 v6.js 의 IIFE 안 V67_INSERT 위치에 들어간다.
     ══════════════════════════════════════════════════════════════════════ */

  const V67 = { tick: null, alarms: [], wake: null };
  const isoOf = (dt) => `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
  const todayIso = () => isoOf(new Date());
  const hm = (dt) => `${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
  const mmss = (sec) => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return (h ? h + ':' + pad(m) : m) + ':' + pad(s); };
  const durTxt = (sec) => { sec = Math.max(0, Math.round(sec)); const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60); return d ? `${d}일 ${h}시간 ${m}분` : h ? `${h}시간 ${m}분` : `${m}분 ${pad(sec % 60)}초`; };
  const atTime = (iso, t) => new Date(iso + 'T' + (t || '00:00') + ':00');
  const subjExamOf = (subj) => { for (const d of EXAM_DAYS) for (const s of d.slots) if (s.subjs.includes(subj)) return { day: d, slot: s }; return null; };

  /* ---------- 공통: 알림 토스트 ---------- */
  function toast(msg, opt) {
    let host = document.getElementById('v67toast');
    if (!host) { host = document.createElement('div'); host.id = 'v67toast'; host.className = 'v67-toast'; host.setAttribute('role', 'status'); host.setAttribute('aria-live', 'polite'); document.body.appendChild(host); }
    const n = document.createElement('div'); n.className = 'v67-toast-i'; n.textContent = msg; host.appendChild(n);
    window.setTimeout(() => n.remove(), (opt && opt.ms) || 4200);
    if (opt && opt.notify) notify(msg);
    if (opt && opt.buzz && navigator.vibrate) { try { navigator.vibrate([180, 80, 180]); } catch (e) { } }
  }
  function notify(msg) {
    try { if ('Notification' in window && Notification.permission === 'granted' && store.get('v67.notify', false)) new Notification('2차고사 공부앱', { body: msg, tag: 'exam2-v67', silent: false }); } catch (e) { }
  }
  async function askNotify() {
    if (!('Notification' in window)) { toast('이 브라우저는 알림을 지원하지 않습니다. 앱을 열어 두면 화면 안에서 알려 줍니다.'); return false; }
    let p = Notification.permission;
    if (p === 'default') { try { p = await Notification.requestPermission(); } catch (e) { } }
    const ok = p === 'granted'; store.set('v67.notify', ok);
    toast(ok ? '알림을 켰습니다. 이 탭이 열려 있는 동안 울립니다.' : '알림 권한이 없어 화면 안 알림만 씁니다.');
    return ok;
  }

  /* ========== 1) 시험 당일 교시 타이머 · 알림 ========== */
  // 교시 시작 시각은 학교 공지로 확인되지 않았다(미확인). 기본값을 두고 학생이 고칠 수 있게 한다.
  const PT_DEF = { 1: '09:00', 2: '10:00', 3: '11:00', dur: 50 };
  const ptimes = () => Object.assign({}, PT_DEF, store.get('v67.ptimes', {}) || {});
  function examSlots() {
    const P = ptimes(); const out = [];
    EXAM_DAYS.forEach(day => day.slots.forEach(sl => {
      const st = atTime(day.d, P[sl.p] || PT_DEF[sl.p] || '09:00');
      out.push({ day, slot: sl, start: st, end: new Date(st.getTime() + (+P.dur || 50) * 60000) });
    }));
    return out.sort((a, b) => a.start - b.start);
  }
  function examNow() {
    const now = new Date(); const L = examSlots();
    const cur = L.find(x => now >= x.start && now < x.end) || null;
    const next = L.find(x => x.start > now) || null;
    return { now, cur, next, all: L };
  }
  function examLiveHTML() {
    const E = examNow(); const P = ptimes();
    let main;
    if (E.cur) main = `<div class="v67-live on"><span class="k">지금 시험 중</span><b>${esc(E.cur.day.lab)} ${E.cur.slot.p}교시 · ${esc(E.cur.slot.subjs.join(' · '))}</b>
        <div class="v67-big" data-v67-cd="${E.cur.end.getTime()}">${mmss((E.cur.end - E.now) / 1000)}</div><span class="small muted">종료까지 · ${hm(E.cur.start)}~${hm(E.cur.end)}</span></div>`;
    else if (E.next) main = `<div class="v67-live"><span class="k">다음 시험</span><b>${esc(E.next.day.lab)} ${E.next.slot.p}교시 · ${esc(E.next.slot.subjs.join(' · '))}</b>
        <div class="v67-big" data-v67-cd="${E.next.start.getTime()}" data-v67-long="1">${durTxt((E.next.start - E.now) / 1000)}</div><span class="small muted">시작까지 · ${hm(E.next.start)} 시작(설정값)</span></div>`;
    else main = `<div class="v67-live"><span class="k">시험 종료</span><b>2차고사 일정이 모두 끝났습니다.</b><span class="small muted">수고했어요. 가채점·회고를 남겨 두면 다음 시험 준비가 쉬워집니다.</span></div>`;
    const rows = E.all.map(x => {
      const st = E.now >= x.end ? 'done' : (E.cur === x ? 'on' : '');
      return `<div class="v67-slot ${st}"><span class="d">${esc(x.day.lab)}</span><span class="p">${x.slot.p}교시</span><span class="t">${hm(x.start)}~${hm(x.end)}</span><span class="s">${x.slot.subjs.map(s => `<a href="#/course/${encodeURIComponent(s)}" style="--g:${G[s]}">${esc(s)}</a>`).join('')}</span><span class="st">${st === 'done' ? '끝' : st === 'on' ? '진행 중' : ''}</span></div>`;
    }).join('');
    return `${main}
      <div class="v67-slots">${rows}</div>
      <details class="v67-set"><summary>교시 시각 바꾸기 <span class="badge mk">미확인 기본값</span></summary>
        <div class="v67-form">
          ${[1, 2, 3].map(p => `<label>${p}교시 시작<input type="time" data-v67-pt="${p}" value="${esc(P[p])}"></label>`).join('')}
          <label>시험 시간(분)<input type="number" min="20" max="120" step="5" data-v67-pt="dur" value="${esc(P.dur)}"></label>
        </div>
        <p class="small muted">학교 공지의 실제 시각으로 고치면 카운트다운·알림이 그 시각을 따릅니다. 이 기기에만 저장됩니다.</p>
      </details>
      <div class="row v67-row"><button class="btn btn-sm" data-v67="notify">${store.get('v67.notify', false) ? '알림 켜짐 ✓' : '교시 알림 켜기'}</button>
        <span class="small muted">시작 10분 전·시작·종료 5분 전에 알립니다(이 탭이 열려 있을 때).</span></div>`;
  }
  function scheduleAlarms() {
    V67.alarms.forEach(clearTimeout); V67.alarms = [];
    const now = Date.now(); const MAXD = 2147000000;
    const add = (at, msg) => { const d = at - now; if (d > 0 && d < MAXD) V67.alarms.push(setTimeout(() => toast(msg, { notify: true, buzz: true, ms: 9000 }), d)); };
    examSlots().forEach(x => {
      const nm = `${x.slot.p}교시 ${x.slot.subjs.join('·')}`;
      add(x.start.getTime() - 10 * 60000, `10분 뒤 ${nm} 시작 — 휴대전화 끄고 사인펜 확인`);
      add(x.start.getTime(), `${nm} 시작 (설정 시각 기준)`);
      add(x.end.getTime() - 5 * 60000, `${nm} 종료 5분 전 — 마킹 누락 확인`);
    });
    // 취침 알림
    const S = sleepCfg(); const bed = bedtimeToday(S);
    add(bed.getTime() - 30 * 60000, `취침 30분 전(${hm(bed)}) — 오늘 플랜 정리하고 화면 끄기`);
    // 집중 타이머 종료
    const F = focusCur(); if (F) add(F.endsAt, `${F.subj} ${F.min}분 집중 끝! 5분 쉬어요.`);
  }

  /* ========== 9) 수면 · 컨디션 ========== */
  const sleepCfg = () => Object.assign({ wake: '06:30', hours: 7.5 }, store.get('v67.sleep', {}) || {});
  function bedtimeToday(S) {
    const w = atTime(todayIso(), S.wake); w.setDate(w.getDate() + 1);
    return new Date(w.getTime() - (+S.hours || 7.5) * 3600000);
  }
  const condToday = () => (store.get('v67.cond', {})[todayIso()] || {});
  function sleepHTML() {
    const S = sleepCfg(); const bed = bedtimeToday(S); const c = condToday();
    const caf = new Date(bed.getTime() - 8 * 3600000);
    const left = (bed - new Date()) / 1000;
    const tips = c.mood && c.mood <= 2 ? '컨디션이 낮아요 — 오늘은 새 범위보다 오답·치트시트 위주로, 블록은 25분으로 짧게 잡습니다.' :
      c.slept && c.slept < 6 ? '어젯밤 잠이 부족했어요 — 20분 이내 낮잠은 괜찮지만 오후 늦게는 피하세요.' : '규칙적인 취침이 암기 정착에 가장 효과적입니다. 시험 전날 밤샘은 피하세요.';
    return `<div class="v67-sleep">
      <div class="v67-kv"><span>권장 취침</span><b>${hm(bed)}</b><em>${left > 0 ? durTxt(left) + ' 남음' : '지났어요 — 지금 자는 게 이득'}</em></div>
      <div class="v67-kv"><span>카페인 마지막</span><b>${hm(caf)}</b><em>취침 8시간 전</em></div>
      <div class="v67-form">
        <label>기상 시각<input type="time" data-v67-sleep="wake" value="${esc(S.wake)}"></label>
        <label>목표 수면(시간)<input type="number" min="5" max="10" step="0.5" data-v67-sleep="hours" value="${esc(S.hours)}"></label>
        <label>어젯밤 잔 시간<input type="number" min="0" max="14" step="0.5" data-v67-cond="slept" value="${esc(c.slept || '')}" placeholder="예: 6.5"></label>
      </div>
      <div class="v67-mood" role="group" aria-label="오늘 컨디션">${[1, 2, 3, 4, 5].map(n => `<button class="${c.mood === n ? 'on' : ''}" data-v67-mood="${n}" aria-pressed="${c.mood === n}" aria-label="컨디션 ${n}점">${['😫', '😕', '😐', '🙂', '😄'][n - 1]}<small>${n}</small></button>`).join('')}</div>
      <p class="small muted">${esc(tips)}</p></div>`;
  }

  /* ========== 5) 과목별 남은 범위 체크 ========== */
  const scopeAll = () => store.get('v67.scope', {}) || {};
  const SCOPE_LAB = ['남음', '1회독', '완벽'];
  function scopeStat(subj) {
    const chs = ((COURSE.find(c => c.subj === subj) || {}).chapters || []).filter(ch => ch.lectures.length);
    const sc = scopeAll(); let done = 0, perfect = 0, leftLec = 0;
    chs.forEach(ch => { const v = +sc[ch.id] || 0; if (v >= 1) done++; if (v >= 2) perfect++; if (!v) leftLec += ch.lectures.length; });
    return { chs, n: chs.length, done, perfect, leftLec };
  }
  function scopeHTML(only) {
    const sc = scopeAll();
    return ORDER.filter(s => !only || s === only).map(subj => {
      const S = scopeStat(subj); const ex = subjExamOf(subj);
      return `<div class="v67-scope" style="--g:${G[subj]}">
        <div class="v67-scope-hd"><b>${esc(subj)}</b><span class="small muted">${ex ? esc(ex.day.lab + ' ' + ex.slot.p + '교시') : ''} · 남은 단원 ${S.n - S.done}/${S.n}${S.leftLec ? ' · 강의 ' + S.leftLec + '개' : ''}</span>
          <span class="v67-meter"><i style="width:${pct(S.done, S.n)}%"></i></span></div>
        ${S.chs.map(ch => { const v = +sc[ch.id] || 0; return `<button class="v67-ch s${v}" data-v67-scope="${esc(ch.id)}" aria-label="${esc((ch.unit || '') + ' ' + ch.title)} — ${SCOPE_LAB[v]} (눌러서 바꾸기)"><span class="u">${esc(ch.unit || '')}</span><span class="t">${esc(ch.title)}</span><span class="v">${SCOPE_LAB[v]}</span></button>`; }).join('')}
      </div>`;
    }).join('');
  }

  /* ========== 10) 가채점 · 회고 ========== */
  const postAll = () => store.get('v67.post', {}) || {};
  const examDone = (subj) => { const ex = subjExamOf(subj); if (!ex) return false; const P = ptimes(); const end = new Date(atTime(ex.day.d, P[ex.slot.p]).getTime() + (+P.dur || 50) * 60000); return new Date() >= end || !!(postAll()[subj] || {}).done; };
  function postHTML() {
    const A = postAll();
    return `<p class="small muted" style="margin:0 0 10px">시험이 끝난 과목을 기록하면 자동 배정·복습에서 빠집니다. 점수는 스스로 매긴 예상치이며 이 기기에만 저장됩니다.</p>` +
      ORDER.map(subj => {
        const r = A[subj] || {}; const ex = subjExamOf(subj); const d = examDone(subj);
        return `<div class="v67-post ${d ? 'done' : ''}" style="--g:${G[subj]}">
          <div class="v67-post-hd"><b>${esc(subj)}</b><span class="small muted">${ex ? esc(ex.day.lab + ' ' + ex.slot.p + '교시') : ''}</span>
            <label class="v67-chk"><input type="checkbox" data-v67-post="${esc(subj)}" data-f="done" ${r.done || d ? 'checked' : ''}> 끝남</label></div>
          <div class="v67-form">
            <label>예상 점수<input type="number" min="0" max="100" inputmode="numeric" data-v67-post="${esc(subj)}" data-f="score" value="${esc(r.score == null ? '' : r.score)}" placeholder="0~100"></label>
            <label class="w">헷갈린 단원·문항<input type="text" maxlength="120" data-v67-post="${esc(subj)}" data-f="hard" value="${esc(r.hard || '')}" placeholder="예: 축전기 직렬 연결"></label>
            <label class="w">다음 시험에서 바꿀 점<input type="text" maxlength="120" data-v67-post="${esc(subj)}" data-f="next" value="${esc(r.next || '')}" placeholder="예: 서술형 시간 10분 남기기"></label>
          </div></div>`;
      }).join('');
  }

  /* ========== 3) 오답 간격 반복 재출제 ========== */
  // 상자(box) 0~5: 맞히면 한 칸 올라가고 틀리면 1로. 간격은 시험까지 이틀에 맞춰 짧게 잡았다.
  const SRS_GAP = [0, 10 * 60000, 60 * 60000, 5 * 3600000, 20 * 3600000, 44 * 3600000];
  const srsAll = () => store.get('v67.srs', {}) || {};
  const MOCK_ID = {};
  MOCK_ALL.forEach(q => { const L = MOCK_BY[q.subj] || []; const i = L.findIndex(x => x.q === q.q); MOCK_ID['m|' + q.subj + '|' + i] = q; });
  function srsItem(id) {
    const [k, subj, x] = id.split('|');
    if (k === 'm') { const q = (MOCK_BY[subj] || [])[+x]; return q ? { kind: 'mc', subj, q: q.q, opts: q.opts, a: q.a, why: q.why, trap: q.trap, unit: q.unit } : null; }
    if (k === 'c') { const c = ((PRO_SUB[subj] || {}).cards || []).find(c => String(c.id) === x); return c ? { kind: 'card', subj, q: c.q, a: c.a, unit: c.unit } : null; }
    return null;
  }
  function srsSyncWrong() {
    // 모의고사 오답(v7wrong)을 자동으로 간격 반복에 넣는다(중복 없이).
    const S = srsAll(); let add = 0;
    (store.get('v7wrong', []) || []).forEach(w => {
      const L = MOCK_BY[w.subj] || []; const i = L.findIndex(x => x.q === w.q); if (i < 0) return;
      const id = 'm|' + w.subj + '|' + i; if (!S[id]) { S[id] = { box: 1, due: Date.now(), ok: 0, ng: 1, src: 'wrong' }; add++; }
    });
    if (add) store.set('v67.srs', S);
    return add;
  }
  function srsGrade(id, ok) {
    const S = srsAll(); const r = S[id] || { box: 0, ok: 0, ng: 0 };
    r.box = ok ? Math.min(5, (r.box || 0) + 1) : 1; r[ok ? 'ok' : 'ng'] = (r[ok ? 'ok' : 'ng'] || 0) + 1;
    r.due = Date.now() + SRS_GAP[r.box]; r.last = Date.now(); S[id] = r; store.set('v67.srs', S);
    logMin(srsItem(id) ? srsItem(id).subj : '', 0.5);
  }
  function srsAdd(subj, n) {
    const S = srsAll(); const pool = [];
    const subs = (subj ? [subj] : ORDER).filter(s => !examDone(s)).sort((a, b) => (subjExamOf(a) ? subjExamOf(a).day.d : 'z') < (subjExamOf(b) ? subjExamOf(b).day.d : 'z') ? -1 : 1);
    subs.forEach(s => (MOCK_BY[s] || []).forEach((q, i) => { const id = 'm|' + s + '|' + i; if (!S[id]) pool.push(id); }));
    subs.forEach(s => ((PRO_SUB[s] || {}).cards || []).forEach(c => { const id = 'c|' + s + '|' + c.id; if (!S[id]) pool.push(id); }));
    const pick = pool.slice(0, n || 10);
    pick.forEach(id => { S[id] = { box: 0, due: Date.now(), ok: 0, ng: 0, src: 'new' }; });
    store.set('v67.srs', S); return pick.length;
  }
  const srsUI = { subj: '', reveal: false, pick: null, cur: null };
  function srsQueue() {
    const S = srsAll(); const now = Date.now();
    return Object.keys(S).filter(id => S[id].due <= now && srsItem(id) && (!srsUI.subj || id.split('|')[1] === srsUI.subj)).sort((a, b) => S[a].due - S[b].due);
  }
  // keep: 방금 채점한 문항 — 대기열에서 빠졌어도 결과(정답·해설)를 보여 준다.
  function srsCardHTML(keep) {
    const Q = srsQueue(); const S = srsAll();
    if (keep && S[keep] && !Q.includes(keep)) Q.unshift(keep);
    const ids = Object.keys(S).filter(id => srsItem(id));
    const mastered = ids.filter(id => S[id].box >= 4).length;
    const nextDue = ids.filter(id => S[id].due > Date.now()).sort((a, b) => S[a].due - S[b].due)[0];
    const head = `<div class="v67-srs-stat"><span>지금 복습 <b>${Q.length}</b></span><span>등록 <b>${ids.length}</b></span><span>정착 <b>${mastered}</b></span>${nextDue ? `<span>다음 차례 <b>${hm(new Date(S[nextDue].due))}</b></span>` : ''}</div>`;
    if (!Q.length) return head + `<div class="empty">지금 복습할 문항이 없습니다.${ids.length ? ' 다음 차례가 오면 여기에 나타납니다.' : ' 모의고사 오답이 생기면 자동으로 들어오고, 아래 버튼으로 새 문항을 넣을 수도 있어요.'}</div>`;
    const id = srsUI.cur && Q.includes(srsUI.cur) ? srsUI.cur : Q[0]; srsUI.cur = id;
    const it = srsItem(id); const r = S[id];
    let body;
    if (it.kind === 'mc') {
      const done = srsUI.pick != null;
      body = `<div class="qq">${esc(it.q)}</div><div class="v67-opts">${it.opts.map((o, i) => `<button class="opt ${done ? (i === it.a ? 'right' : (i === srsUI.pick ? 'wrong' : '')) : ''}" data-v67-srs-pick="${i}" ${done ? 'disabled' : ''}>${'①②③④⑤'[i] || i + 1} ${esc(o)}</button>`).join('')}</div>
        ${done ? `<div class="why"><b>${srsUI.pick === it.a ? '정답 — 간격을 늘립니다' : '오답 — 10분 뒤 다시'}</b>${it.why ? '<br>' + esc(it.why) : ''}${it.trap ? `<br><span class="muted">함정: ${esc(it.trap)}</span>` : ''}</div>
        <div class="row v67-row"><button class="btn btn-pri btn-sm" data-v67="srs-next">다음 문항 →</button></div>` : ''}`;
    } else {
      body = `<div class="qq">${it.q}</div>${srsUI.reveal ? `<div class="why">${it.a}</div><div class="row v67-row"><button class="btn btn-sm" data-v67-srs-self="0">몰랐다</button><button class="btn btn-pri btn-sm" data-v67-srs-self="1">알았다</button></div>` : `<div class="row v67-row"><button class="btn btn-pri btn-sm" data-v67="srs-reveal">답 보기</button></div>`}`;
    }
    return head + `<div class="qcard v67-srs-card" data-srs-id="${esc(id)}"><div class="qtag"><span class="chip" style="--g:${G[it.subj]}">${esc(it.subj)}</span><span class="badge">${it.kind === 'mc' ? '실전 문항' : '카드'}</span><span class="badge">상자 ${r.box}</span>${it.unit ? `<span class="small muted">${esc(it.unit)}</span>` : ''}</div>${body}</div>`;
  }
  function reviewView() {
    const added = srsSyncWrong();
    return `${chrome('#/review')}
    <main class="wrap">
      <section class="course-head"><span class="eyebrow">기능 · 오답 간격 반복</span>
        <h1 class="course-title">틀린 문제를 <em>잊을 때쯤</em> 다시</h1>
        <p class="lead muted" style="margin-top:8px;font-size:14px">맞히면 10분 → 1시간 → 5시간 → 하루 → 이틀로 간격이 늘고, 틀리면 10분 뒤로 돌아옵니다. 모의고사 오답은 자동으로 들어옵니다${added ? ` (방금 ${added}문항 추가)` : ''}.</p></section>
      <div class="v67-chips" role="group" aria-label="과목 거르기"><button class="chip ${!srsUI.subj ? 'on' : ''}" data-v67-srs-subj="">전체</button>${ORDER.map(s => `<button class="chip ${srsUI.subj === s ? 'on' : ''}" data-v67-srs-subj="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      <section class="sec" style="border-top:0;padding-top:10px"><div id="v67srs">${srsCardHTML()}</div>
        <div class="row v67-row" style="margin-top:14px"><button class="btn btn-sm" data-v67="srs-add">${srsUI.subj ? esc(srsUI.subj) + ' ' : '시험 가까운 과목 '}새 문항 10개 넣기</button>
          <button class="btn btn-sm btn-ghost" data-v67="srs-reset">복습 기록 비우기</button></div>
      </section>
    </main>${footer()}`;
  }

  /* ========== 기록: 과목별 공부 시간 ========== */
  function logMin(subj, min) {
    if (!subj) return; const L = store.get('v67.log', {}) || {}; const d = todayIso();
    L[d] = L[d] || {}; L[d][subj] = Math.round(((L[d][subj] || 0) + min) * 10) / 10; store.set('v67.log', L);
  }
  const minToday = (subj) => ((store.get('v67.log', {}) || {})[todayIso()] || {})[subj] || 0;
  const minAll = (subj) => Object.values(store.get('v67.log', {}) || {}).reduce((n, d) => n + (d[subj] || 0), 0);

  /* ========== 4) 진도율 대시보드 ========== */
  function mockAcc(subj) {
    const L = MOCK_BY[subj] || []; const sv = mockSaved(subj);
    if (!sv || !sv.answers || !L.length) return null;
    const keys = Object.keys(sv.answers); if (!keys.length) return null;
    const right = keys.filter(k => L[+k] && sv.answers[k] === L[+k].a).length;
    return { right, n: keys.length, total: L.length, pct: pct(right, keys.length), done: !!sv.done };
  }
  function readiness(subj) {
    const lec = LEC_BY_SUBJ[subj] || []; const read = lec.filter(l => state.read.has(l.id)).length;
    const sc = scopeStat(subj); const ma = mockAcc(subj);
    const S = srsAll(); const mine = Object.keys(S).filter(id => id.split('|')[1] === subj);
    const srsP = mine.length ? pct(mine.filter(id => S[id].box >= 3).length, mine.length) : null;
    const parts = [[pct(read, lec.length), 0.25], [sc.n ? pct(sc.done + sc.perfect, sc.n * 2) : 0, 0.35], [ma ? ma.pct : 0, 0.25], [srsP == null ? 0 : srsP, 0.15]];
    const score = Math.round(parts.reduce((n, [v, w]) => n + v * w, 0));
    return { lec: lec.length, read, sc, ma, srsN: mine.length, srsP, score, min: minAll(subj) };
  }
  function progressView() {
    const rows = ORDER.map(s => Object.assign({ subj: s, ex: subjExamOf(s), done: examDone(s) }, readiness(s)));
    const live = rows.filter(r => !r.done);
    const weak = live.slice().sort((a, b) => a.score - b.score)[0];
    const avg = live.length ? Math.round(live.reduce((n, r) => n + r.score, 0) / live.length) : 100;
    return `${chrome('#/progress')}
    <main class="wrap">
      <section class="course-head"><span class="eyebrow">기능 · 진도율 대시보드</span>
        <h1 class="course-title">과목별 준비도 <em>${avg}%</em></h1>
        <p class="lead muted" style="margin-top:8px;font-size:14px">준비도 = 범위 체크 35% + 강의 읽음 25% + 실전 정답률 25% + 복습 정착 15%. 숫자는 이 기기의 기록으로만 계산합니다.</p>
        ${weak ? `<div class="note" style="margin-top:12px">지금 가장 손이 덜 간 과목은 <b>${esc(weak.subj)}</b>(${weak.score}%)입니다. <a href="#/today">자동 배정</a>에서 이 과목 비중을 높여 줍니다.</div>` : ''}
      </section>
      <div class="v67-table-wrap"><table class="v67-table">
        <caption class="sr-only">과목별 진도</caption>
        <thead><tr><th scope="col">과목</th><th scope="col">시험</th><th scope="col">준비도</th><th scope="col">범위</th><th scope="col">강의</th><th scope="col">실전</th><th scope="col">복습</th><th scope="col">공부</th></tr></thead>
        <tbody>${rows.map(r => `<tr class="${r.done ? 'done' : ''}" style="--g:${G[r.subj]}">
          <th scope="row"><a href="#/course/${encodeURIComponent(r.subj)}">${esc(r.subj)}</a></th>
          <td>${r.ex ? esc(r.ex.day.lab.replace(/ \(.\)/, '') + ' ' + r.ex.slot.p + '교시') : '-'}${r.done ? ' <span class="badge">끝</span>' : ''}</td>
          <td><span class="v67-meter"><i style="width:${r.score}%"></i></span><b>${r.score}%</b></td>
          <td>${r.sc.done}/${r.sc.n}</td><td>${r.read}/${r.lec}</td>
          <td>${r.ma ? `${r.ma.right}/${r.ma.n} (${r.ma.pct}%)` : '<span class="muted">안 풂</span>'}</td>
          <td>${r.srsN ? `${r.srsP}% / ${r.srsN}` : '<span class="muted">-</span>'}</td>
          <td>${r.min ? Math.round(r.min) + '분' : '<span class="muted">-</span>'}</td></tr>`).join('')}</tbody></table></div>
      <section class="sec"><div class="sec-hd"><div><h2>과목별 남은 범위</h2><p>단원을 누를 때마다 남음 → 1회독 → 완벽 순으로 바뀝니다.</p></div></div>
        <div class="v67-scope-grid">${scopeHTML()}</div></section>
    </main>${footer()}`;
  }

  /* ========== 2) 과목 자동 배정 포모도로 ========== */
  const focusCur = () => { const f = store.get('v67.focus', null); return f && f.endsAt > Date.now() ? f : null; };
  const autoCfg = () => Object.assign({ until: '', len: 25 }, store.get('v67.auto', {}) || {});
  function autoPlan() {
    const C = autoCfg(); const cond = condToday(); const now = new Date();
    let len = +C.len || 25; if (cond.mood && cond.mood <= 2) len = 25;
    const brk = len >= 50 ? 10 : 5;
    const bed = bedtimeToday(sleepCfg());
    let until = C.until ? atTime(todayIso(), C.until) : new Date(bed.getTime() - 30 * 60000);
    if (until <= now) until = new Date(now.getTime() + 3 * 3600000);
    const live = ORDER.filter(s => !examDone(s) && subjExamOf(s));
    if (!live.length) return { blocks: [], len, brk, until, why: {} };
    const today0 = DAY0(now);
    const w = {}, why = {};
    live.forEach(s => {
      const ex = subjExamOf(s); const days = Math.max(0, Math.round((parseD(ex.day.d) - today0) / 86400000));
      const r = readiness(s); const urgency = 1 / (days + 0.6); const need = 1 - r.score / 100;
      w[s] = urgency * (0.35 + need); why[s] = { days, score: r.score };
    });
    const slots = Math.max(1, Math.floor((until - now) / ((len + brk) * 60000)));
    const n = Math.min(slots, 16);
    const tot = live.reduce((a, s) => a + w[s], 0);
    // 비례 배분(최대 잉여법) 후, 시험이 가까운 과목부터 번갈아 놓는다.
    const quota = {}; let used = 0;
    live.forEach(s => { quota[s] = Math.floor(n * w[s] / tot); used += quota[s]; });
    live.slice().sort((a, b) => (n * w[b] / tot % 1) - (n * w[a] / tot % 1)).forEach(s => { if (used < n) { quota[s]++; used++; } });
    // 매 칸마다 남은 몫이 가장 큰 과목(같으면 가중치 큰 과목)을 고르고, 바로 앞 칸과 같은 과목은 가능하면 피한다.
    const blocks = []; let t = new Date(now.getTime() + 60000);
    for (let k = 0; k < n; k++) {
      const prev = blocks.length ? blocks[blocks.length - 1].subj : '';
      const cand = live.filter(s => quota[s] > 0).sort((a, b) => (quota[b] - quota[a]) || (w[b] - w[a]));
      if (!cand.length) break;
      const s = (cand[0] === prev && cand[1]) ? cand[1] : cand[0];
      quota[s]--; blocks.push({ subj: s, start: new Date(t), min: len });
      t = new Date(t.getTime() + (len + brk) * 60000);
    }
    return { blocks, len, brk, until, why };
  }
  function nextTaskFor(subj) {
    const sc = scopeAll(); const ch = ((COURSE.find(c => c.subj === subj) || {}).chapters || []).find(ch => ch.lectures.length && !(+sc[ch.id]));
    if (ch) return { t: `${ch.unit || ''} ${ch.title}`.trim(), go: '#/course/' + encodeURIComponent(subj) };
    const ma = mockAcc(subj); if (!ma || !ma.done) return { t: '실전 20문항 풀기', go: '#/mock' };
    return { t: '오답 복습 · 치트시트', go: '#/review' };
  }
  function focusHTML() {
    const F = focusCur();
    if (!F) return '';
    return `<div class="v67-focus-run"><span class="k">집중 중</span><b>${esc(F.subj)}</b><span class="v67-big sm" data-v67-cd="${F.endsAt}">${mmss((F.endsAt - Date.now()) / 1000)}</span>
      <span class="small muted">${esc(F.task || '')}</span><button class="btn btn-sm" data-v67="focus-stop">그만하기</button></div>`;
  }
  function autoHTML() {
    const P = autoPlan(); const C = autoCfg();
    if (!P.blocks.length) return `<div class="empty">남은 시험 과목이 없습니다.</div>`;
    return `${focusHTML()}
      <div class="v67-form">
        <label>공부 끝낼 시각<input type="time" data-v67-auto="until" value="${esc(C.until || hm(P.until))}"></label>
        <label>블록 길이<select data-v67-auto="len"><option value="25" ${P.len === 25 ? 'selected' : ''}>25분 + 5분</option><option value="50" ${P.len === 50 ? 'selected' : ''}>50분 + 10분</option></select></label>
      </div>
      <ol class="v67-blocks">${P.blocks.map((b, i) => { const nt = nextTaskFor(b.subj); return `<li style="--g:${G[b.subj]}"><span class="t">${hm(b.start)}</span><span class="s"><b>${esc(b.subj)}</b><em>${esc(nt.t)}</em></span>
        <button class="btn btn-sm ${i === 0 ? 'btn-pri' : ''}" data-v67-start="${esc(b.subj)}" data-min="${b.min}" data-task="${esc(nt.t)}" aria-label="${esc(b.subj)} ${b.min}분 시작">시작</button></li>`; }).join('')}</ol>
      <p class="small muted">배정 기준: 시험이 가까울수록, 준비도가 낮을수록 블록을 더 줍니다 (${Object.entries(P.why).map(([s, v]) => `${SHORT[s] || s} D-${v.days}·${v.score}%`).join(' / ')}). 컨디션이 낮으면 25분 블록으로 줄입니다.</p>`;
  }
  function startFocus(subj, min, task) {
    const f = { subj, min: +min || 25, task: task || '', start: Date.now(), endsAt: Date.now() + (+min || 25) * 60000 };
    store.set('v67.focus', f); scheduleAlarms(); setFocusMode(true);
    toast(`${subj} ${f.min}분 집중 시작`); wakeOn();
  }
  function stopFocus(done) {
    const f = store.get('v67.focus', null);
    if (f) { const m = Math.min(f.min, (Math.min(Date.now(), f.endsAt) - f.start) / 60000); if (m >= 1) logMin(f.subj, m); }
    store.set('v67.focus', null); wakeOff(); scheduleAlarms();
    if (done) toast(`${f ? f.subj : ''} 집중 완료! 5분 쉬고 다음 블록으로.`, { notify: true, buzz: true });
  }
  async function wakeOn() { try { if ('wakeLock' in navigator && !V67.wake) { V67.wake = await navigator.wakeLock.request('screen'); V67.wake.addEventListener('release', () => { V67.wake = null; }); } } catch (e) { } }
  function wakeOff() { try { if (V67.wake) V67.wake.release(); } catch (e) { } V67.wake = null; }

  /* ========== 오늘 화면 (#/today) — 1·2·9·10을 한곳에 ========== */
  function todayView() {
    const I = examInfo();
    return `${chrome('#/today')}
    <main class="wrap">
      <section class="course-head"><span class="eyebrow">오늘 · ${esc(todayIso().slice(5).replace('-', '/'))} (${WD[new Date().getDay()]}) · ${esc(I.label)}</span>
        <h1 class="course-title">${I.phase === 'exam' ? '시험 당일 — <em>교시 타이머</em>' : I.phase === 'after' ? '시험이 끝났어요' : '오늘 할 공부를 <em>자동으로</em> 배정'}</h1></section>
      <div class="v67-grid">
        <section class="pl-card v67-card"><h2 class="v67-h">시험 교시 타이머</h2><div id="v67live">${examLiveHTML()}</div></section>
        <section class="pl-card v67-card"><h2 class="v67-h">자동 배정 포모도로</h2><div id="v67auto">${autoHTML()}</div></section>
        <section class="pl-card v67-card"><h2 class="v67-h">수면 · 컨디션</h2><div id="v67sleep">${sleepHTML()}</div></section>
        <section class="pl-card v67-card"><h2 class="v67-h">가채점 · 회고</h2><div id="v67post">${postHTML()}</div></section>
      </div>
    </main>${footer()}`;
  }

  /* ========== 7) 내보내기 · 가져오기 ========== */
  function backupData() {
    const keys = {};
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf(LS) === 0) keys[k] = localStorage.getItem(k); } } catch (e) { }
    Object.keys(STORE_MEM).forEach(k => { if (!(k in keys)) keys[k] = STORE_MEM[k]; });
    return { app: 'taein-exam2-study', v: 65, at: new Date().toISOString(), keys };
  }
  function backupHTML() {
    const d = backupData(); const n = Object.keys(d.keys).length; const kb = Math.round(JSON.stringify(d).length / 1024);
    return `<p class="small muted" style="margin-top:0">읽음·북마크·회독·형광펜·플랜·모의고사 답·오답·복습·범위·가채점 기록을 파일 하나로 옮깁니다. 폰 ↔ 폴드 ↔ PC 사이에 옮길 때 쓰세요. 서버로 보내지 않습니다.</p>
      <div class="v67-kv"><span>저장된 항목</span><b>${n}개</b><em>${kb}KB${STORE_FAIL.on ? ' · 이 브라우저는 저장이 막혀 있어 지금 내보내기를 권장' : ''}</em></div>
      <div class="row v67-row"><button class="btn btn-pri btn-sm" data-v67="export">JSON 내보내기</button>
        <label class="btn btn-sm v67-file">파일 가져오기<input type="file" accept="application/json,.json" data-v67-import hidden></label></div>
      <label class="v67-lab" for="v67paste">또는 JSON 붙여넣기</label>
      <textarea id="v67paste" class="srch v67-ta" rows="3" placeholder='{"app":"taein-exam2-study", ...}'></textarea>
      <div class="row v67-row"><button class="btn btn-sm" data-v67="import-paste">붙여넣은 기록 합치기</button><label class="v67-chk"><input type="checkbox" id="v67replace"> 기존 기록 지우고 덮어쓰기</label></div>
      <div id="v67bmsg" class="small" role="status" aria-live="polite"></div>`;
  }
  function doImport(text) {
    const msg = $('#v67bmsg');
    let d; try { d = JSON.parse(text); } catch (e) { if (msg) msg.textContent = 'JSON 형식이 아닙니다.'; return; }
    if (!d || d.app !== 'taein-exam2-study' || !d.keys || typeof d.keys !== 'object') { if (msg) msg.textContent = '이 앱의 백업 파일이 아닙니다.'; return; }
    const repl = $('#v67replace') && $('#v67replace').checked;
    const ks = Object.keys(d.keys).filter(k => k.indexOf(LS) === 0 && typeof d.keys[k] === 'string' && d.keys[k].length < 2000000);
    if (repl) { try { const del = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf(LS) === 0) del.push(k); } del.forEach(k => localStorage.removeItem(k)); } catch (e) { } Object.keys(STORE_MEM).forEach(k => delete STORE_MEM[k]); }
    let n = 0;
    ks.forEach(k => {
      let val = d.keys[k];
      if (!repl) {
        // 합치기: 객체는 키 단위로 합치고, 배열은 중복 없이 이어 붙인다.
        try {
          const cur = JSON.parse(localStorage.getItem(k) || STORE_MEM[k] || 'null'); const inc = JSON.parse(val);
          if (Array.isArray(cur) && Array.isArray(inc)) val = JSON.stringify(Array.from(new Set(cur.map(x => JSON.stringify(x)).concat(inc.map(x => JSON.stringify(x))))).map(x => JSON.parse(x)));
          else if (cur && inc && typeof cur === 'object' && typeof inc === 'object' && !Array.isArray(cur)) val = JSON.stringify(Object.assign({}, cur, inc));
        } catch (e) { }
      }
      STORE_MEM[k] = val; try { localStorage.setItem(k, val); } catch (e) { STORE_FAIL.on = true; }
      n++;
    });
    if (msg) msg.textContent = `${n}개 항목을 ${repl ? '덮어썼' : '합쳤'}습니다. 화면을 새로 고칩니다…`;
    window.setTimeout(() => location.reload(), 700);
  }

  /* ========== 6) 오프라인 저장 ========== */
  const SW_OK = () => 'serviceWorker' in navigator && /^https?:$/.test(location.protocol);
  async function swRegister(manual) {
    if (!SW_OK()) { if (manual) toast('이 환경(파일로 열기 등)에서는 오프라인 저장을 쓸 수 없습니다.'); return null; }
    try {
      const reg = await navigator.serviceWorker.register('sw.js', { scope: './' });
      if (manual) { store.set('v67.offline', true); toast('오프라인 저장 중… 다 받으면 인터넷 없이도 열립니다.'); }
      return reg;
    } catch (e) { if (manual) toast('오프라인 파일(sw.js)이 아직 배포되지 않았습니다. 다음 배포 후 다시 눌러 주세요.'); return null; }
  }
  async function offlineStatus() {
    const host = $('#v67off'); if (!host) return;
    let reg = null, n = 0, bytes = 0;
    try { if (SW_OK()) reg = await navigator.serviceWorker.getRegistration('./'); } catch (e) { }
    try { if (window.caches) { const ks = await caches.keys(); for (const k of ks.filter(k => k.indexOf('exam2-') === 0)) { const c = await caches.open(k); const rq = await c.keys(); n += rq.length; } } } catch (e) { }
    try { if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); bytes = e.usage || 0; } } catch (e) { }
    host.innerHTML = `<div class="v67-kv"><span>상태</span><b>${!SW_OK() ? '지원 안 됨' : reg && n ? '오프라인 준비됨 ✓' : reg ? '저장 중' : '꺼짐'}</b><em>${navigator.onLine ? '지금 온라인' : '지금 오프라인'}</em></div>
      <div class="v67-kv"><span>저장된 파일</span><b>${n}개</b><em>${bytes ? Math.round(bytes / 1048576 * 10) / 10 + 'MB 사용' : ''}</em></div>`;
  }
  function offlineHTML() {
    return `<p class="small muted" style="margin-top:0">앱 파일(약 7MB)을 이 기기에 저장해 기숙사·버스처럼 데이터가 없을 때도 열리게 합니다. 같은 사이트 파일만 저장하며 다른 곳으로 아무것도 보내지 않습니다.</p>
      <div id="v67off"><div class="small muted">확인 중…</div></div>
      <div class="row v67-row"><button class="btn btn-pri btn-sm" data-v67="offline-on">오프라인 저장 / 업데이트</button><button class="btn btn-sm btn-ghost" data-v67="offline-clear">저장 파일 지우기</button></div>`;
  }

  /* ========== 8) 집중 모드 ========== */
  function setFocusMode(on) {
    store.set('v67.zen', !!on);
    document.documentElement.toggleAttribute('data-zen', !!on);
    paintZen();
  }
  function paintZen() {
    let el = document.getElementById('v67zen');
    const on = document.documentElement.hasAttribute('data-zen');
    if (!on) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'v67zen'; el.className = 'v67-zen'; document.body.appendChild(el); }
    const F = focusCur();
    el.innerHTML = `<span>집중 모드${F ? ` · ${esc(SHORT[F.subj] || F.subj)} <b data-v67-cd="${F.endsAt}">${mmss((F.endsAt - Date.now()) / 1000)}</b>` : ''}</span><button class="btn btn-sm" data-v67="zen-off">끄기</button>`;
  }

  /* ---------- 공통 갱신(1초) ---------- */
  function tick() {
    const now = Date.now();
    $$('[data-v67-cd]').forEach(el => { const t = +el.getAttribute('data-v67-cd'); const s = (t - now) / 1000; el.textContent = el.hasAttribute('data-v67-long') ? durTxt(s) : mmss(s); });
    const F = store.get('v67.focus', null);
    if (F && F.endsAt <= now && !F.fin) { F.fin = 1; store.set('v67.focus', F); stopFocus(true); if ((location.hash || '') === '#/today') { const a = $('#v67auto'); if (a) a.innerHTML = autoHTML(); } paintZen(); }
    // 교시가 바뀌면 오늘 화면 갱신
    const E = examNow(); const key = (E.cur ? 'c' + E.cur.start.getTime() : '') + (E.next ? 'n' + E.next.start.getTime() : '');
    if (V67.lastKey && V67.lastKey !== key) { const l = $('#v67live'); if (l) l.innerHTML = examLiveHTML(); }
    V67.lastKey = key;
  }

  /* ---------- 새 도구 · 기능 등록 ---------- */
  Object.assign(TOOLS, {
    scope: ['checklist', '남은 범위 체크', '단원별 남음·1회독·완벽'],
    sleep: ['moon', '수면·컨디션', '취침 시각·카페인·컨디션'],
    post: ['pen', '가채점·회고', '끝난 과목 예상 점수·고칠 점'],
    backup: ['archive', '기록 내보내기·가져오기', '학습 기록 JSON 백업'],
    offline: ['layers', '오프라인 저장', '인터넷 없이 열기'],
  });
  const V67_TOOLS = { scope: () => `<div class="v67-scope-grid one">${scopeHTML()}</div>`, sleep: sleepHTML, post: postHTML, backup: backupHTML, offline: offlineHTML };
  FH_GROUPS.push('관리');
  FEATURES.push(
    { g: '시간·계획', i: 'clock', t: '시험 당일 교시 타이머', d: '지금·다음 교시 카운트다운 + 10분 전 알림', go: '#/today', nw: 1 },
    { g: '집중', i: 'timer', t: '과목 자동 배정 포모도로', d: '시험 가깝고 덜 본 과목부터 블록 배정', go: '#/today', nw: 1 },
    { g: '암기', i: 'rounds', t: '오답 간격 반복', d: '틀린 문항을 10분·1시간·하루 뒤 재출제', go: '#/review', nw: 1 },
    { g: '시간·계획', i: 'progress', t: '진도율 대시보드', d: '과목별 준비도·범위·정답률·공부 시간', go: '#/progress', nw: 1 },
    { g: '시간·계획', i: 'checklist', t: '남은 범위 체크', d: '단원별 남음 → 1회독 → 완벽', tool: 'scope', nw: 1 },
    { g: '관리', i: 'layers', t: '오프라인 저장', d: '데이터 없어도 앱 열기(서비스 워커)', tool: 'offline', nw: 1 },
    { g: '관리', i: 'archive', t: '기록 내보내기·가져오기', d: '학습 기록 JSON으로 기기 간 이동', tool: 'backup', nw: 1 },
    { g: '집중', i: 'target', t: '집중 모드', d: '메뉴·배너를 숨기고 타이머만 (단축키 F)', act: 'zen', nw: 1 },
    { g: '집중', i: 'moon', t: '수면·컨디션 체크', d: '권장 취침·카페인 컷·취침 30분 전 알림', tool: 'sleep', nw: 1 },
    { g: '실전', i: 'pen', t: '가채점·회고', d: '끝난 과목 예상 점수·고칠 점 기록', tool: 'post', nw: 1 },
  );

  /* ---------- 화면 hook ---------- */
  function v67View(h) {
    if (h === '#/today') return todayView();
    if (h === '#/review') return reviewView();
    if (h === '#/progress') return progressView();
    return '';
  }
  function v67After(h) {
    const I = examInfo();
    document.title = '태인고등학교 2학년 2학기 · 2차고사 공부앱 (' + I.label + ')';
    let mc = document.querySelector('meta[name="theme-color"]');
    if (!mc) { mc = document.createElement('meta'); mc.name = 'theme-color'; document.head.appendChild(mc); }
    try { mc.content = getComputedStyle(document.body).backgroundColor || '#07090e'; } catch (e) { }
    paintZen();
    if ($('#v67off')) offlineStatus();
  }
  function v67AfterSheet() { if ($('#v67off')) offlineStatus(); }
  function d3BarExtra() {
    const F = focusCur(); const bed = bedtimeToday(sleepCfg()); const now = new Date();
    let s = '';
    if (F) s += `<a class="v67-pill" href="#/today">⚡ ${esc(SHORT[F.subj] || F.subj)} <b data-v67-cd="${F.endsAt}">${mmss((F.endsAt - now) / 1000)}</b></a>`;
    const toBed = (bed - now) / 60000;
    if (toBed <= 30 && toBed > -240) s += `<a class="v67-pill warn" href="#/today">☾ ${toBed > 0 ? '취침 ' + Math.ceil(toBed) + '분 전' : '취침 시각 지남'}</a>`;
    return s;
  }

  /* ---------- 이벤트 ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target; const c = (s) => t.closest(s);
    const b = c('[data-v67]');
    if (b) {
      const k = b.getAttribute('data-v67');
      if (k === 'notify') { askNotify().then(() => { const l = $('#v67live'); if (l) l.innerHTML = examLiveHTML(); scheduleAlarms(); }); return; }
      if (k === 'zen') { setFocusMode(!document.documentElement.hasAttribute('data-zen')); return; }
      if (k === 'zen-off') { setFocusMode(false); return; }
      if (k === 'focus-stop') { stopFocus(false); setFocusMode(false); const a = $('#v67auto'); if (a) a.innerHTML = autoHTML(); return; }
      if (k === 'srs-next') { srsUI.pick = null; srsUI.reveal = false; srsUI.cur = null; $('#v67srs').innerHTML = srsCardHTML(); return; }
      if (k === 'srs-reveal') { srsUI.reveal = true; $('#v67srs').innerHTML = srsCardHTML(); return; }
      if (k === 'srs-add') { const n = srsAdd(srsUI.subj, 10); toast(n ? `새 문항 ${n}개를 넣었습니다.` : '넣을 새 문항이 없습니다.'); route(); return; }
      if (k === 'srs-reset') { if (window.confirm('간격 반복 기록을 모두 지울까요? (모의고사 오답 노트는 그대로)')) { store.set('v67.srs', {}); route(); } return; }
      if (k === 'export') {
        const blob = new Blob([JSON.stringify(backupData(), null, 1)], { type: 'application/json' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `exam2-study-backup-${todayIso()}.json`;
        document.body.appendChild(a); a.click(); window.setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
        const m = $('#v67bmsg'); if (m) m.textContent = '내보냈습니다. 다른 기기에서 ‘파일 가져오기’로 여세요.'; return;
      }
      if (k === 'import-paste') { const ta = $('#v67paste'); if (ta && ta.value.trim()) doImport(ta.value.trim()); return; }
      if (k === 'offline-on') { swRegister(true).then(() => window.setTimeout(offlineStatus, 1500)); return; }
      if (k === 'offline-clear') {
        (async () => { try { const ks = await caches.keys(); await Promise.all(ks.filter(k => k.indexOf('exam2-') === 0).map(k => caches.delete(k))); const r = SW_OK() && await navigator.serviceWorker.getRegistration('./'); if (r) await r.unregister(); } catch (e) { } store.set('v67.offline', false); toast('오프라인 저장 파일을 지웠습니다.'); offlineStatus(); })();
        return;
      }
    }
    const fz = c('[data-feature-act="zen"]'); if (fz) { setFocusMode(true); return; }
    const st = c('[data-v67-start]'); if (st) { startFocus(st.getAttribute('data-v67-start'), st.getAttribute('data-min'), st.getAttribute('data-task')); const a = $('#v67auto'); if (a) a.innerHTML = autoHTML(); return; }
    const sp = c('[data-v67-srs-pick]');
    if (sp && srsUI.cur) { const it = srsItem(srsUI.cur); const i = +sp.getAttribute('data-v67-srs-pick'); srsUI.pick = i; srsGrade(srsUI.cur, i === it.a); $('#v67srs').innerHTML = srsCardHTML(srsUI.cur); return; }
    const ss = c('[data-v67-srs-self]'); if (ss && srsUI.cur) { srsGrade(srsUI.cur, ss.getAttribute('data-v67-srs-self') === '1'); srsUI.reveal = false; srsUI.cur = null; $('#v67srs').innerHTML = srsCardHTML(); return; }
    const sj = c('[data-v67-srs-subj]'); if (sj) { srsUI.subj = sj.getAttribute('data-v67-srs-subj'); srsUI.cur = null; srsUI.pick = null; route(); return; }
    const sc = c('[data-v67-scope]');
    if (sc) { const id = sc.getAttribute('data-v67-scope'); const all = scopeAll(); all[id] = ((+all[id] || 0) + 1) % 3; if (!all[id]) delete all[id]; store.set('v67.scope', all); const v = all[id] || 0; sc.className = 'v67-ch s' + v; sc.querySelector('.v').textContent = SCOPE_LAB[v]; const hd = sc.parentElement.querySelector('.v67-scope-hd'); if (hd) { const subj = sc.parentElement.querySelector('b').textContent; const S = scopeStat(subj); const m = hd.querySelector('.v67-meter i'); if (m) m.style.width = pct(S.done, S.n) + '%'; } return; }
    const md = c('[data-v67-mood]'); if (md) { const all = store.get('v67.cond', {}) || {}; const d = todayIso(); all[d] = Object.assign({}, all[d], { mood: +md.getAttribute('data-v67-mood') }); store.set('v67.cond', all); const h = $('#v67sleep') || $('#toolBody'); if (h) h.innerHTML = sleepHTML(); const a = $('#v67auto'); if (a) a.innerHTML = autoHTML(); return; }
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.matches('[data-v67-pt]')) { const all = store.get('v67.ptimes', {}) || {}; const k = t.getAttribute('data-v67-pt'); if (t.value) all[k] = k === 'dur' ? Math.max(20, Math.min(120, +t.value || 50)) : t.value; store.set('v67.ptimes', all); scheduleAlarms(); const l = $('#v67live'); if (l) { const open = l.querySelector('details') && l.querySelector('details').open; l.innerHTML = examLiveHTML(); if (open) l.querySelector('details').open = true; } return; }
    if (t.matches('[data-v67-sleep]')) { const all = sleepCfg(); all[t.getAttribute('data-v67-sleep')] = t.type === 'number' ? +t.value : t.value; store.set('v67.sleep', all); scheduleAlarms(); const h = $('#v67sleep') || $('#toolBody'); if (h) h.innerHTML = sleepHTML(); return; }
    if (t.matches('[data-v67-cond]')) { const all = store.get('v67.cond', {}) || {}; const d = todayIso(); all[d] = Object.assign({}, all[d], { [t.getAttribute('data-v67-cond')]: +t.value || 0 }); store.set('v67.cond', all); const h = $('#v67sleep') || $('#toolBody'); if (h) h.innerHTML = sleepHTML(); return; }
    if (t.matches('[data-v67-auto]')) { const all = autoCfg(); all[t.getAttribute('data-v67-auto')] = t.value; store.set('v67.auto', all); const a = $('#v67auto'); if (a) a.innerHTML = autoHTML(); return; }
    if (t.matches('[data-v67-post]')) { const all = postAll(); const s = t.getAttribute('data-v67-post'); const f = t.getAttribute('data-f'); all[s] = Object.assign({}, all[s], { [f]: t.type === 'checkbox' ? t.checked : (f === 'score' ? (t.value === '' ? null : Math.max(0, Math.min(100, +t.value))) : t.value) }); store.set('v67.post', all); if (t.type === 'checkbox') t.closest('.v67-post').classList.toggle('done', t.checked); return; }
    if (t.matches('[data-v67-import]') && t.files && t.files[0]) { const fr = new FileReader(); fr.onload = () => doImport(String(fr.result || '')); fr.readAsText(t.files[0]); return; }
  });
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    const tg = e.target; if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName))) return;
    if (e.key === 'f' || e.key === 'F') { setFocusMode(!document.documentElement.hasAttribute('data-zen')); }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); if (focusCur()) wakeOn(); } });
  if (store.get('v67.zen', false)) document.documentElement.setAttribute('data-zen', '');
  V67.tick = setInterval(tick, 1000);
  scheduleAlarms();
  if (store.get('v67.offline', false)) swRegister(false);
  /* V67_END */
