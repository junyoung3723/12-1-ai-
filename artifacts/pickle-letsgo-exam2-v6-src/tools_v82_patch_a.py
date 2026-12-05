#!/usr/bin/env python3
"""v82 — PR #77 10기능 이식 + 캘린더 P1 + 에디토리얼 2026 디자인 훅을 v6.js에 적용한다.

각 치환은 정확히 1회만 일치해야 한다(아니면 중단). 원본은 그대로 두고 필요한 줄만 바꾼다.
사용: python3 tools_v82_patch_a.py [--check]
"""
import os, sys

P = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src', 'v6.js')
s = open(P, encoding='utf-8').read()
orig_len = len(s)
pairs = []


def rep(old, new, tag):
    pairs.append((old, new, tag))


# ── 1. store: localStorage가 막혀도 기록이 남도록 메모리 사본을 둔다 (백업·복원의 전제) ──
rep("""  /* ---------------------------------- state ---------------------------------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem(LS + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) { } },
  };""",
"""  /* ---------------------------------- state ---------------------------------- */
  const STORE_MEM = {};               // localStorage 대신 쓰는 메모리 사본(이번 세션 한정)
  const STORE_FAIL = { on: false };
  const store = {
    get(k, d) {
      if (Object.prototype.hasOwnProperty.call(STORE_MEM, LS + k)) { try { return JSON.parse(STORE_MEM[LS + k]); } catch (e) { return d; } }
      try { const v = localStorage.getItem(LS + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
    },
    set(k, v) {
      const str = JSON.stringify(v);
      try { localStorage.setItem(LS + k, str); delete STORE_MEM[LS + k]; } catch (e) { STORE_MEM[LS + k] = str; STORE_FAIL.on = true; }
    },
  };""", 'store')

# ── 2. 스킨: 2026 에디토리얼 3D를 기본으로 (skin4 키로 한 번 갈아끼운다) ──
rep("""  const SKINS = {
    hix: {""",
"""  const SKINS = {
    editorial: { label: '2026 에디토리얼 3D', short: '에디토리얼', desc: '옵시디언 세리프 · 스크롤 3D 씬', sw: 'linear-gradient(135deg,#07090E 46%,#C9A882 47%,#1B2A4A 100%)', def: 'dark' },
    hix: {""", 'skins')

rep("""  const DEFAULT_SKIN = 'hix';
  const _skin0 = SKINS[store.get('skin3', DEFAULT_SKIN)] ? store.get('skin3', DEFAULT_SKIN) : DEFAULT_SKIN;""",
"""  // v82(2026-12-05, pickle-letsgo): 기본 테마 = 2026 에디토리얼 3D.
  //   저장 키를 skin4로 올려, 예전에 'hix'가 저장돼 있어도 새 기본값이 한 번 적용되게 한다(이후엔 사용자 선택 유지).
  const DEFAULT_SKIN = 'editorial';
  const _skin4 = store.get('skin4', null);
  const _skin0 = SKINS[_skin4 || store.get('skin3', DEFAULT_SKIN)] ? (_skin4 || store.get('skin3', DEFAULT_SKIN)) : DEFAULT_SKIN;""", 'default-skin')

rep("""        store.set('skin3', k);""",
"""        store.set('skin4', k); store.set('skin3', k);""", 'skin-save')

# ── 3. chrome: 새 화면 4개 내비 + 집중 모드 버튼 ──
rep("""    const nav = [
      ['#/', '홈', '홈'], ['#/d3', examInfo().label, examInfo().label], ['#/courses', '강의', '강의'], ['#/mock', '실전', '실전'],
      ['#/hub', '기능 30', '기능'], ['#/tools', '도구', '도구'], ['#/calendar', '캘린더', '일정'], ['#/archive', '아카이브', '기록'],
      ['#/apps', '학습앱', '앱'], ['#/info4', '인포 4단', '인포'], ['#/cheat', '치트', '치트'], ['#/comments', '코멘트', '코멘트'], ['#/tasks', '과제', '과제'], ['#/pplx', '질문', '질문'], ['#/links', '링크', '링크'], ['#/data', '데이터', '데이터'],
    ];""",
"""    const nav = [
      ['#/', '홈', '홈'], ['#/today', '오늘', '오늘'], ['#/d3', examInfo().label, examInfo().label], ['#/courses', '강의', '강의'], ['#/mock', '실전', '실전'],
      ['#/review', '복습', '복습'], ['#/progress', '진도', '진도'],
      ['#/hub', '기능 ' + FEATURES.length, '기능'], ['#/study-tools', '학습 도구', '도구50'], ['#/tools', '도구', '도구'], ['#/calendar', '캘린더', '일정'], ['#/archive', '아카이브', '기록'],
      ['#/apps', '학습앱', '앱'], ['#/info4', '인포 4단', '인포'], ['#/cheat', '치트', '치트'], ['#/comments', '코멘트', '코멘트'], ['#/tasks', '과제', '과제'], ['#/pplx', '질문', '질문'], ['#/links', '링크', '링크'], ['#/data', '데이터', '데이터'],
    ];""", 'nav')

rep("""    const MOB_LIST = ['#/', '#/courses', '#/d3', '#/apps', '#/calendar', '#/tasks', '#/cheat', '#/info4', '#/mock', '#/hub', '#/tools', '#/archive', '#/comments', '#/pplx', '#/links', '#/data'];""",
"""    const MOB_LIST = ['#/', '#/today', '#/courses', '#/d3', '#/review', '#/progress', '#/apps', '#/calendar', '#/tasks', '#/cheat', '#/info4', '#/mock', '#/hub', '#/study-tools', '#/tools', '#/archive', '#/comments', '#/pplx', '#/links', '#/data'];""", 'mob')

rep("""        ${SKIN_THEME_TOGGLE[state.skin] ? `<button class="icon-btn" data-act="theme" title="라이트/다크 전환" aria-label="라이트·다크 전환">${ic(state.theme === 'dark' ? 'sun' : 'moon')}</button>` : ''}
      </div>""",
"""        <button class="icon-btn" data-v67="zen" title="집중 모드 (F)" aria-label="집중 모드 켜기·끄기" aria-pressed="${document.documentElement.hasAttribute('data-zen')}">${ic('target')}</button>
        ${SKIN_THEME_TOGGLE[state.skin] ? `<button class="icon-btn" data-act="theme" title="라이트/다크 전환" aria-label="라이트·다크 전환">${ic(state.theme === 'dark' ? 'sun' : 'moon')}</button>` : ''}
      </div>""", 'zen-btn')

# ── 4. footer: v82 표기 ──
rep("""${esc(examInfo().label)} 기준 자동 표시 (v77 · 2026-12-05)""",
"""${esc(examInfo().label)} 기준 자동 표시 (v82 · 2026-12-05)""", 'footer-v')

# ── 5. 홈: 에디토리얼 히어로 + v67 시험 흐름/바로가기 ──
rep("""    return `${chrome('#/')}
    <main class="wrap">
      <section class="brief">
        <div class="brief-hd">
          <div class="brief-title">
            <h1>태인고 2-2 · 2차고사</h1>""",
"""    return `${chrome('#/')}
    <main class="wrap">
      ${editorialHero()}
      ${v67HomeTop()}
      <section class="brief">
        <div class="brief-hd">
          <div class="brief-title">
            <h1>태인고등학교 2학년 2학기 · 2차고사</h1>""", 'home-hero')

rep("""              <span>12/07 (월) 1교시 독서와작문</span>""",
"""              <span>${esc(v67NextText())}</span>""", 'home-next')

rep("""        <div class="brief-actions">
          <a class="btn btn-sm" href="#/mock">실전 ${MOCK_ALL.length}문항</a>""",
"""        <div class="brief-actions">
          <a class="btn btn-sm" href="#/today">오늘 자동 배정·교시 타이머</a>
          <a class="btn btn-sm" href="#/review">오답 간격 반복</a>
          <a class="btn btn-sm" href="#/progress">준비도 대시보드</a>
          <a class="btn btn-sm" href="#/mock">실전 ${MOCK_ALL.length}문항</a>""", 'home-actions')

rep("""          ${[['timer', 'timer', '포모도로 타이머', '25분 집중 · 5분 휴식'], ['flash', 'cards', '플래시카드', '과목별 카드 뒤집기'], ['quiz', 'quiz', '랜덤 퀴즈', '35문항에서 무작위'], ['plan3', 'plan', planTitle(), planDays().map(p => p.lab.split(' · ')[0]).join('·') + ' 체크'], ['rounds', 'rounds', '회독 카운터', '강의별 읽은 횟수'], ['ox', 'ox', 'OX 퀴즈', '함정 문장 20문항'], ['cheat', 'cards', '10분 치트시트', '시험 직전 ' + APP_STUDY_SUBJECTS.length + '과목']]""",
"""          ${[['timer', 'timer', '포모도로 타이머', '25분 집중 · 5분 휴식'], ['flash', 'cards', '플래시카드', '과목별 카드 뒤집기'], ['quiz', 'quiz', '랜덤 퀴즈', TOOLS.quiz[2]], ['scope', 'checklist', '남은 범위 체크', '단원별 남음·1회독·완벽'], ['sleep', 'moon', '수면·컨디션', '권장 취침·카페인 컷'], ['plan3', 'plan', planTitle(), planDays().map(p => p.lab.split(' · ')[0]).join('·') + ' 체크'], ['rounds', 'rounds', '회독 카운터', '강의별 읽은 횟수'], ['ox', 'ox', 'OX 퀴즈', '함정 문장 20문항'], ['cheat', 'cards', '10분 치트시트', '시험 직전 ' + APP_STUDY_SUBJECTS.length + '과목']]""", 'home-tools')

# ── 6. 도구 시트: v67 도구 본문 ──
rep("""    else if (k === 'prefs') body = toolPrefs();
    return `<div class="sheet" data-sheet>""",
"""    else if (k === 'prefs') body = toolPrefs();
    else if (typeof V67_TOOLS !== 'undefined' && V67_TOOLS[k]) body = V67_TOOLS[k](opt);
    return `<div class="sheet" data-sheet>""", 'tool-v67')

# ── 7. 시트 열기: v67 시트 후처리 + 닫기 버튼 초점 ──
rep("""    state.sheet = node;
    timerPaint();""",
"""    state.sheet = node;
    try { v67AfterSheet(); } catch (e) { }
    { const fb = node.querySelector('[data-close]'); if (fb && fb.focus) { try { fb.focus({ preventScroll: true }); } catch (e) { } } }
    timerPaint();""", 'sheet-focus')

# ── 8. 라우터: 새 화면 + 화면 후처리 ──
rep("""    else if (h === '#/data') app.innerHTML = dataView();
    else app.innerHTML = homeView();
    if (!keepY) window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });""",
"""    else if (h === '#/data') app.innerHTML = dataView();
    else if ((m = v67View(h))) app.innerHTML = m;
    else app.innerHTML = homeView();
    if (!keepY) window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    try { v67After(h); } catch (e) { }
    try { editorialAfter(h); } catch (e) { }""", 'route-v67')

# ── 10. 부팅 마커 ──
rep("""  /* V60_INSERT */
  /* FOLIO_INSERT */
  /* JELLY_INSERT */""",
"""  /* V60_INSERT */
  /* FOLIO_INSERT */
  /* JELLY_INSERT */
  /* V67_INSERT */
  /* EDITORIAL_INSERT */""", 'insert-markers')

# ── 11. 캘린더: CAL_END 확장 ──
rep("""  const CAL_START = '2026-10-19', CAL_END = '2026-12-02';""",
"""  // v82: 12/03 1교시 정치(bz1203pol)까지 캘린더에 들어오도록 끝을 12/03으로 늘린다.
  //     10/08 6교시 생명과학처럼 창 밖(이전) 기록과 교시 미상(period=0) 13건은
  //     아래 '교시 미상·기타 일정' 카드에서 따로 모두 보여 준다.
  const CAL_START = '2026-10-19', CAL_END = '2026-12-03';
  const CAL_TODAY = '2026-12-05';                   // 앱 기준 오늘(데이터 마감 12/03)""", 'cal-end')

# ── 12. 캘린더 셀: 겹친 칸(+N)은 선택 시트로 ──
rep("""  function calCell(dateIso, period) {
    const list = (CELL[dateIso + '|' + period] || []);
    if (!list.length) return `<div class="cal-cell empty" aria-hidden="true"></div>`;
    const lec = list.find(x => x.type === 'lec');
    if (lec) {
      const l = lec.d, [bt, bk] = calBadge(l);
      const extra = list.length > 1 ? `<span class="cc-x">+${list.length - 1}</span>` : '';
      return `<button class="cal-cell has" data-lect="${l.id}" style="--c:${C[l.subject] || '#6366f1'}" title="${esc(l.subject + ' · ' + l.title)}">
        <span class="cc-sub">${esc(SHORT[l.subject] || '')}<i>·</i>${esc(l.subject)}</span>
        <span class="cc-t">${esc(shortT(l.title))}</span>
        <span class="cc-b ${bk}">${bt}</span>${extra}</button>`;
    }""",
"""  // 같은 날·같은 교시에 회차가 겹친 칸(+N)은 첫 회차만 열지 않고 목록 시트를 띄운다.
  function calListSheet(dateIso, period) {
    const list = (CELL[dateIso + '|' + period] || []);
    const d = dLabel(dateIso);
    const rows = list.map((x, i) => {
      if (x.type === 'lec') {
        const l = x.d, [bt] = calBadge(l);
        return `<button class="post cal-pick" data-lect="${l.id}" data-cal-pick="1"><span class="pi">${String(i + 1).padStart(2, '0')}</span><span class="pt">${esc(l.subject)} · ${esc(l.title)}</span><span class="pd">${esc(pl(l.period))} · ${bt} · ${l.body ? Math.round(l.body.length / 100) / 10 + 'k자' : '요약'}</span></button>`;
      }
      const a = x.d;
      return `<button class="post cal-pick" data-art="${a.key}" data-cal-pick="1"><span class="pi">${String(i + 1).padStart(2, '0')}</span><span class="pt">${esc(a.s)} · ${esc(a.t)}</span><span class="pd">기록</span></button>`;
    }).join('');
    return `<div class="sheet" data-sheet><div class="sheet-in" role="dialog" aria-modal="true" aria-label="${esc(d.mm + '/' + d.dd + ' ' + pl(period) + ' 겹친 기록')}">
      <div class="sheet-hd"><div class="grab"></div><div class="sheet-title"><div class="kicker">${esc(d.mm + '/' + d.dd + ' (' + d.wd + ') · ' + pl(period))}</div><h2>겹친 기록 ${list.length}건</h2></div>
      <button class="icon-btn" data-close aria-label="닫기">${ic('close')}</button></div>
      <div class="sheet-body"><p class="small muted" style="margin:0 0 10px">같은 칸에 ${list.length}건이 있어 첫 회차만 열리지 않도록 목록으로 보여 줍니다. 열고 싶은 기록을 고르세요.</p>
      <div class="stack">${rows}</div></div></div></div>`;
  }
  // 창(10/19~12/03) 밖 기록과 교시 미상(period=0) 기록 — 105회차가 캘린더에서도 빠짐없이 열리게.
  function calLoose() {
    const out = [];
    ALL_LEC.forEach(l => {
      const p = String(l.period);
      if (p === '0' || l.date < CAL_START || l.date > CAL_END) out.push({ type: 'lec', d: l });
    });
    ARTICLES.forEach(a => {
      if (a.kind !== 'record') return;
      if (String(a.p || 0) === '0' || a.d < CAL_START || a.d > CAL_END) out.push({ type: 'art', d: a });
    });
    return out.sort((x, y) => (x.d.date || x.d.d) < (y.d.date || y.d.d) ? 1 : -1);
  }
  function calLooseHTML() {
    const L = calLoose();
    if (!L.length) return '';
    return `<div class="cal-loose" id="calLoose">
      <div class="cal-cap"><b>교시 미상 · 기타 일정</b><span>${L.length}건</span><em>창 밖 기록 포함</em></div>
      <div class="stack cal-loose-list">${L.map(x => {
      if (x.type === 'lec') {
        const l = x.d, [bt, bk] = calBadge(l);
        const why = String(l.period) === '0' ? '교시 미상' : l.date < CAL_START ? '창 이전' : '창 이후';
        return `<button class="post cal-loose-i" data-lect="${l.id}"><span class="pi">${esc(String(l.date).slice(5).replace('-', '/'))}</span><span class="pt">${esc(l.subject)} · ${esc(l.title)}</span><span class="pd"><span class="anno">${esc(why)}</span> · ${esc(pl(l.period))} · <span class="cc-b ${bk}">${bt}</span> · ${esc(SHORT[l.subject] || '')}${l.period}</span></button>`;
        }
        const a = x.d;
        return `<button class="post cal-loose-i" data-art="${a.key}"><span class="pi">${esc(String(a.d).slice(5).replace('-', '/'))}</span><span class="pt">${esc(a.s)} · ${esc(a.t)}</span><span class="pd"><span class="anno">${String(a.p || 0) === '0' ? '교시 미상' : '창 밖'}</span> · 기록</span></button>`;
      }).join('')}</div></div>`;
  }
  function calCell(dateIso, period) {
    const list = (CELL[dateIso + '|' + period] || []);
    if (!list.length) return `<div class="cal-cell empty" aria-hidden="true"></div>`;
    // 겹침: 2건 이상이면 어떤 종류든 선택 시트로.
    if (list.length > 1) {
      const lec = list.find(x => x.type === 'lec');
      const subj = lec ? lec.d.subject : list[0].d.s;
      const title = lec ? lec.d.title : list[0].d.t;
      const [bt, bk] = lec ? calBadge(lec.d) : ['기록', 'none'];
      return `<button class="cal-cell has multi" data-cal-list="${dateIso}|${period}" style="--c:${C[subj] || '#6366f1'}" title="${esc(subj + ' · ' + title + ' 외 ' + (list.length - 1) + '건')}">
        <span class="cc-sub">${esc(SHORT[subj] || '')}<i>·</i>${esc(subj)}</span>
        <span class="cc-t">${esc(shortT(title))}</span>
        <span class="cc-b ${bk}">${bt}</span><span class="cc-x">+${list.length - 1}</span></button>`;
    }
    const lec = list.find(x => x.type === 'lec');
    if (lec) {
      const l = lec.d, [bt, bk] = calBadge(l);
      return `<button class="cal-cell has" data-lect="${l.id}" style="--c:${C[l.subject] || '#6366f1'}" title="${esc(l.subject + ' · ' + l.title)}">
        <span class="cc-sub">${esc(SHORT[l.subject] || '')}<i>·</i>${esc(l.subject)}</span>
        <span class="cc-t">${esc(shortT(l.title))}</span>
        <span class="cc-b ${bk}">${bt}</span></button>`;
    }""", 'cal-cell')

# ── 13. 캘린더 화면: 통계·인포그래픽·교시 미상 카드·12/05 오늘 표시 ──
rep("""        <span class="eyebrow">캘린더 · 10/19 ~ 12/02 · 7주</span>
        <h1 class="course-title">주별 × 날짜 × 교시 격자</h1>
        <p class="lead muted" style="margin-top:8px">주 단위 카드 안에 가로는 요일, 세로는 1~7교시입니다. 색이 있는 칸을 누르면 그 수업이 열립니다.</p>""",
"""        <span class="eyebrow">캘린더 · 10/19 ~ 12/03 · 7주</span>
        <h1 class="course-title">주별 × 날짜 × <em>교시</em></h1>
        <p class="lead muted" style="margin-top:8px">가로는 요일, 세로는 1~7교시입니다. 색이 있는 칸을 누르면 그 수업이 열리고, <b>+N</b>이 붙은 칸은 겹친 회차 목록에서 골라 엽니다.</p>
        ${typeof edCalendarStrip === 'function' ? edCalendarStrip() : ''}""", 'cal-head')

rep("""            ${w.days.map(d => `<div class="cal-day${d.iso === '2026-12-02' ? ' today' : ''}"><span>${d.wd}</span><b>${d.mm}/${d.dd}</b></div>`).join('')}""",
"""            ${w.days.map(d => `<div class="cal-day${d.iso === CAL_TODAY ? ' today' : ''}"><span>${d.wd}</span><b>${d.mm}/${d.dd}</b></div>`).join('')}""", 'cal-today')

rep("""        <p class="small muted" style="margin-top:16px;line-height:1.7">※ 이 캘린더는 앱에 기록된 수업만 표시합니다. 학교 공식 시험 시간표·범위는 <a href="#/scope">날짜별 시험범위</a>에서 확인하세요. 원본 링크 ${linked}/${ALL_LEC.length}강의.</p>""",
"""        ${calLooseHTML()}
        <p class="small muted" style="margin-top:16px;line-height:1.7">※ 이 캘린더는 앱에 기록된 수업만 표시합니다. 교시가 확인되지 않은 기록과 10/19 이전·12/03 이후 기록은 위 <b>교시 미상 · 기타 일정</b>에서 모두 열 수 있습니다(강의 ${ALL_LEC.length}회차 전부). 학교 공식 시험 시간표·범위는 <a href="#/scope">날짜별 시험범위</a>에서 확인하세요. 원본 링크 ${linked}/${ALL_LEC.length}강의.</p>""", 'cal-loose')

# ── 14. 캘린더 겹침 클릭 처리 (기존 강의 클릭 처리보다 먼저) ──
rep("""  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-search-go]'); if (!b) return;""",
"""  document.addEventListener('click', (e) => {
    const cl = e.target.closest('[data-cal-list]');
    if (cl) { e.preventDefault(); e.stopPropagation(); const [dd, pp] = cl.getAttribute('data-cal-list').split('|'); openSheet(calListSheet(dd, +pp)); return; }
    const b = e.target.closest('[data-search-go]'); if (!b) return;""", 'cal-click')

# 적용
bad = []
for old, new, tag in pairs:
    n = s.count(old)
    if n != 1:
        bad.append((tag, n))
        continue
    s = s.replace(old, new, 1)
if bad:
    for tag, n in bad:
        print('FAIL', tag, 'matches=', n)
    sys.exit(2)
open(P, 'w', encoding='utf-8').write(s)
print('patched v6.js: %d edits, %d -> %d chars' % (len(pairs), orig_len, len(s)))
