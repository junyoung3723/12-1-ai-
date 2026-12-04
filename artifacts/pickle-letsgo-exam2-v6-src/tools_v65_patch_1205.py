#!/usr/bin/env python3
"""v65 (2026-12-05, pickle-letsgo) — 시험 이틀 전 다듬기 패치.

src/v6.js · src/v60.js · src/head.html 을 제자리에서 고친다(한 번만 적용, 다시 돌리면 건너뜀).
새 기능 10가지는 src/v65.js · src/v65.css 에 따로 있고 build_v6.py 가 합친다.
사용: python3 tools_v65_patch_1205.py && python3 build_v6.py
"""
import os, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')


def patch(name, pairs):
    p = os.path.join(SRC, name)
    s = open(p, encoding='utf-8').read()
    done = 0
    for old, new in pairs:
        if new in s:
            continue                      # 이미 적용됨 (새 문장이 옛 문장을 품는 경우도 다시 넣지 않는다)
        n = s.count(old)
        if n != 1:
            sys.exit(f'{name}: 패턴 {n}회 — {old[:70]!r}')
        s = s.replace(old, new); done += 1
    open(p, 'w', encoding='utf-8').write(s)
    print(name, 'patched', done, 'of', len(pairs))

V6 = [
    # 0) 치명적 오류: <html data-read="1">(읽기 설정)이 '읽음 표시' 버튼 선택자 [data-read]에 걸려,
    #    버튼이 아닌 곳(제목·문단 등)을 누르면 html 전체가 '✓ 읽음' 글자로 바뀌고 화면이 사라졌다.
    ("""    const rd = closest('[data-read]');
    if (rd) {""",
     """    const rd = closest('[data-read]');
    if (rd && rd !== document.documentElement) {"""),
    # 1) 저장: localStorage가 막혀도(사파리 개인 정보 보호 모드·용량 초과) 이번 세션 동안은 메모리에 남긴다.
    ("""  const store = {
    get(k, d) { try { const v = localStorage.getItem(LS + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) { } },
  };""",
     """  const STORE_MEM = {};               // localStorage 대신 쓰는 메모리 사본(이번 세션 한정)
  const STORE_FAIL = { on: false };
  const store = {
    get(k, d) {
      if (Object.prototype.hasOwnProperty.call(STORE_MEM, LS + k)) { try { return JSON.parse(STORE_MEM[LS + k]); } catch (e) { return d; } }
      try { const v = localStorage.getItem(LS + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
    },
    set(k, v) {
      const s = JSON.stringify(v);
      try { localStorage.setItem(LS + k, s); delete STORE_MEM[LS + k]; } catch (e) { STORE_MEM[LS + k] = s; STORE_FAIL.on = true; }
    },
  };"""),
    # 2) 메뉴: D-day 라벨을 기기 날짜로, 새 화면 3개(오늘·복습·진도), 모바일 탭바 재구성, 집중 모드 버튼, 모든 테마에서 라이트·다크 전환
    ("""      ['#/', '홈', '홈'], ['#/d3', 'D-3', 'D-3'], ['#/courses', '강의', '강의'], ['#/mock', '실전', '실전'],
      ['#/hub', '기능 30', '기능'],""",
     """      ['#/', '홈', '홈'], ['#/today', '오늘', '오늘'], ['#/d3', examInfo().label, examInfo().label], ['#/courses', '강의', '강의'], ['#/mock', '실전', '실전'],
      ['#/review', '복습', '복습'], ['#/progress', '진도', '진도'],
      ['#/hub', '기능 ' + FEATURES.length, '기능'],"""),
    ("""    const MOB = new Set(['#/', '#/d3', '#/courses', '#/mock', '#/hub', '#/tools', '#/comments', '#/data']);""",
     """    const MOB = new Set(['#/', '#/today', '#/d3', '#/courses', '#/mock', '#/review', '#/progress', '#/hub', '#/tools']);"""),
    ("""        ${state.skin === 'hix' ? '' : `<button class="icon-btn" data-act="theme" title="라이트/다크 전환" aria-label="라이트·다크 전환">${state.theme === 'dark' ? '☀' : '☾'}</button>`}""",
     """        <button class="icon-btn" data-v65="zen" title="집중 모드 (F)" aria-label="집중 모드 켜기·끄기" aria-pressed="${document.documentElement.hasAttribute('data-zen')}">◎</button>
        <button class="icon-btn" data-act="theme" title="라이트/다크 전환" aria-label="${state.theme === 'dark' ? '라이트 모드로' : '다크 모드로'} 전환">${state.theme === 'dark' ? '☀' : '☾'}</button>"""),
    # 3) 홈: D-day 문구 고정값 제거, CTA 중복 정리, 오늘 플랜 강조, 도구 설명 오타·고정 숫자 수정
    ("""              <a class="btn btn-pri" href="#/d3">D-3 집중 모드 →</a>
              <a class="btn" href="#/mock">실전 모의고사 ${MOCK_ALL.length}문항</a>
              <a class="btn" href="#/hub">기능 30가지</a>""",
     """              <a class="btn btn-pri" href="#/today">오늘 할 공부 자동 배정 →</a>
              <a class="btn" href="#/mock">실전 모의고사 ${MOCK_ALL.length}문항</a>
              <a class="btn" href="#/review">오답 간격 반복</a>
              <a class="btn" href="#/hub">기능 ${FEATURES.length}가지</a>"""),
    ("""              <a class="btn btn-pri btn-sm" href="#/d3">D-3 집중 모드 열기 →</a>""",
     """              <a class="btn btn-pri btn-sm" href="#/d3">${esc(examInfo().label)} 집중 모드 열기 →</a>"""),
    ("""교시를 누르면 그 과목 강의실로 가고, ‘D-3 모드’에는 당일 규정 리마인더가 있습니다.</p></div>""",
     """교시를 누르면 그 과목 강의실로 가고, ‘${esc(examInfo().label)} 모드’에는 당일 규정 리마인더가, ‘오늘’ 화면에는 교시 카운트다운이 있습니다.</p></div>"""),
    ("""          <div><h2>D-3 3일 집중 플랜</h2><p>오늘 12/04부터 시험 전날까지. 첫 시험 과목부터 순서대로 놓았습니다.</p></div>
          <a class="btn btn-sm" href="#/d3">D-3 모드 열기</a>""",
     """          <div><h2>시험 전 3일 집중 플랜</h2><p>12/04(금)~12/06(일), 첫 시험 과목부터 순서대로 놓았습니다. 오늘 날짜 칸에 ‘오늘’ 표시가 붙습니다.</p></div>
          <a class="btn btn-sm" href="#/d3">${esc(examInfo().label)} 모드 열기</a>"""),
    ("""      return `<div class="d3day">
              <div class="d3day-hd"><b>${esc(d.lab)}</b><span class="tag">${esc(d.focus)}</span></div>""",
     """      const isNow = d.key === planTodayKey();
      return `<div class="d3day ${isNow ? 'now' : ''}">
              <div class="d3day-hd"><b>${esc(d.lab)}</b><span class="tag">${isNow ? '오늘 · ' : ''}${esc(d.focus)}</span></div>"""),
    ("""${d.tasks.length > 3 ? `<div class="small muted">+ ${d.tasks.length - 3}개 더 — D-3 모드에서 전체 보기</div>` : ''}""",
     """${d.tasks.length > 3 ? `<div class="small muted">+ ${d.tasks.length - 3}개 더 — 집중 모드 화면에서 전체 보기</div>` : ''}"""),
    ("""          ${[['timer', '⏱', '포모도로 타이머', '25분 집중 · 5분 휴식'], ['flash', '▤', '플래시카드', '과목별 카드 뒤집기'], ['quiz', '◉', '랜덤 퀴즈', '35문항에서 무작위'], ['plan3', '☑', 'D-3 3일 플랜', '12/04~12/06 체크'], ['rounds', '◔', '회독 카운터', '강의별 읽은 횟수'], ['ox', 'O/X', 'OX 퀵즈', '함정 문장 20문항'], ['cheat', '▤', '10분 치트시트', '시험 직전 ' + ORDER.length + '과목']]
        .map(([k, i, t, s]) => `<button class="tool" data-tool="${k}"><span class="ti">${i}</span><b>${t}</b><span>${s}</span></button>`).join('')}""",
     """          ${['scope', 'sleep', 'timer', 'flash', 'quiz', 'ox', 'cheat', 'backup', 'offline'].filter(k => TOOLS[k])
        .map(k => `<button class="tool" data-tool="${k}"><span class="ti">${TOOLS[k][0]}</span><b>${esc(TOOLS[k][1])}</b><span>${esc(TOOLS[k][2])}</span></button>`).join('')}"""),
    ("""    plan3: ['☑', 'D-3 3일 플랜', '12/04~12/06 체크리스트'],""",
     """    plan3: ['☑', '시험 전 3일 플랜', '12/04~12/06 체크리스트'],"""),
    # 4) 진도 도구 → 대시보드로 잇기(같은 수치를 두 곳에서 따로 계산하지 않게 링크만)
    ("""      <h4 style="font-size:14px;margin:10px 0 8px">과목별 진도</h4>""",
     """      <h4 style="font-size:14px;margin:10px 0 8px">과목별 진도 <a href="#/progress" class="small" style="margin-left:6px">준비도 대시보드 →</a></h4>"""),
    # 5) 데이터 탭 업데이트 기록
    ("""        <div class="pl-card" style="margin-top:16px"><h4>v60 · 2026-12-04 (D-3 전면 업데이트)</h4>""",
     """        <div class="pl-card" style="margin-top:16px"><h4>v65 · 2026-12-05 (시험 이틀 전 다듬기 + 새 기능 10가지)</h4><div class="focus-list">
          <div class="fi"><b>새 화면</b> — <a href="#/today">오늘</a>(교시 타이머·자동 배정 포모도로·수면/컨디션·가채점), <a href="#/review">복습</a>(오답 간격 반복), <a href="#/progress">진도</a>(준비도·남은 범위).</div>
          <div class="fi"><b>새 도구</b> — 남은 범위 체크 · 수면·컨디션 · 가채점·회고 · 기록 내보내기/가져오기 · 오프라인 저장 · 집중 모드(F).</div>
          <div class="fi"><b>다듬기</b> — D-day·제목을 기기 날짜로 계산, 오늘 플랜 강조 오류 수정, 모든 테마 라이트·다크 전환, 6개 테마 글자 대비 4.5:1 이상, 모바일 터치 영역 44px, 검색 하이라이트·지연 입력, 저장 실패 시 메모리 보관.</div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>v60 · 2026-12-04 (D-3 전면 업데이트)</h4>"""),
    # 6) 렌더 hook — 새 화면 3개 + 렌더 후 처리(제목·theme-color·집중 모드 표시)
    ("""    else if (h === '#/data') app.innerHTML = dataView();
    else app.innerHTML = homeView();""",
     """    else if (h === '#/data') app.innerHTML = dataView();
    else if ((m = v65View(h))) app.innerHTML = m;
    else app.innerHTML = homeView();
    try { v65After(h); } catch (e) { }"""),
    # 7) 도구 시트 hook
    ("""    else if (k === 'prefs') body = toolPrefs();
    return `<div class="sheet" data-sheet>""",
     """    else if (k === 'prefs') body = toolPrefs();
    else if (V65_TOOLS[k]) body = V65_TOOLS[k](opt);
    return `<div class="sheet" data-sheet>"""),
    ("""    state.sheet = node;
    timerPaint();
  }""",
     """    state.sheet = node;
    timerPaint();
    try { v65AfterSheet(); } catch (e) { }
    // 시트를 열면 첫 버튼으로 초점을 옮긴다(키보드·스크린리더)
    const fb = node.querySelector('[data-close]'); if (fb && fb.focus) { try { fb.focus({ preventScroll: true }); } catch (e) { } }
  }"""),
    # 8) 테마: 다크 전용(힉스필드·미드나잇)·라이트 전용(새벽) 테마에서 전환하면 짝 테마로 옮겨 화면이 섞이지 않게 한다.
    ("""    if (closest('[data-act="theme"]')) {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', state.theme);
  document.documentElement.setAttribute('data-skin', state.skin);
      store.set('theme', state.theme);
      route(); return;
    }""",
     """    if (closest('[data-act="theme"]')) {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      if (!SKIN_BOTH.has(state.skin)) { state.skin = state.theme === 'dark' ? 'hix' : 'studio'; store.set('skin2', state.skin); }
      document.documentElement.setAttribute('data-theme', state.theme);
      document.documentElement.setAttribute('data-skin', state.skin);
      store.set('theme', state.theme);
      route(); return;
    }"""),
    # 9) 검색: 입력 지연(150ms) + 일치 부분 <mark> + 원문 일치 문장 미리보기
    ("""  document.addEventListener('input', (e) => {
    if (e.target.id !== 'sq') return;
    const q = e.target.value.trim(); const host = $('#sres'); if (!host) return;""",
     """  let sqT = 0;
  const markQ = (text, q) => { const s = String(text || ''); const i = s.toLowerCase().indexOf(q.toLowerCase()); return i < 0 ? esc(s) : esc(s.slice(0, i)) + '<mark>' + esc(s.slice(i, i + q.length)) + '</mark>' + esc(s.slice(i + q.length)); };
  const snipQ = (body, q) => { const s = String(body || '').replace(/\\s+/g, ' '); const i = s.toLowerCase().indexOf(q.toLowerCase()); if (i < 0) return ''; const a = Math.max(0, i - 28); return (a ? '…' : '') + s.slice(a, i + q.length + 40) + '…'; };
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'sq') return;
    clearTimeout(sqT); const tgt = e.target; sqT = setTimeout(() => runSearch(tgt), 150);
  });
  function runSearch(tgt) {
    const q = tgt.value.trim(); const host = $('#sres'); if (!host) return;"""),
    ("""    ALL_LEC.forEach(l => { if ((l.title + l.body).toLowerCase().includes(q.toLowerCase())) hits.push({ t: l.title, s: l.subject + ' · 강의 원문', go: 'lec', v: l.id }); });""",
     """    ALL_LEC.forEach(l => { if ((l.title + l.body).toLowerCase().includes(q.toLowerCase())) hits.push({ t: l.title, s: l.subject + ' · 강의 원문', go: 'lec', v: l.id, sn: snipQ(l.body, q) }); });"""),
    ("""    host.innerHTML = hits.length ? hits.slice(0, 40).map(h => `<button class="post" data-search-go="${h.go}" data-search-v="${esc(h.v)}"><span class="pi">⌕</span><span class="pt">${esc(h.t.slice(0, 90))}</span><span class="pd">${esc(h.s)}</span></button>`).join('') : '<div class="empty">결과가 없습니다. 다른 단어로 찾아보세요.</div>';
  });""",
     """    host.innerHTML = (hits.length ? `<div class="small muted" role="status" style="margin:0 0 8px">${hits.length > 40 ? '40+' : hits.length}건</div>` : '') + (hits.length ? hits.slice(0, 40).map(h => `<button class="post" data-search-go="${h.go}" data-search-v="${esc(h.v)}"><span class="pi">⌕</span><span class="pt">${markQ(h.t.slice(0, 90), q)}${h.sn ? `<small class="v65-snip">${markQ(h.sn, q)}</small>` : ''}</span><span class="pd">${esc(h.s)}</span></button>`).join('') : '<div class="empty">결과가 없습니다. 다른 단어로 찾아보세요.</div>');
  }"""),
    # 10) v65 블록 삽입 위치 + 첫 화면 테마 정리
    ("""  /* V60_INSERT */
  document.documentElement.setAttribute('data-theme', state.theme);""",
     """  /* V60_INSERT */
  /* V65_INSERT */
  const SKIN_BOTH = new Set(['studio', 'folio', 'crisp']);   // 라이트·다크 둘 다 있는 테마
  if (!SKIN_BOTH.has(state.skin)) state.theme = (SKINS[state.skin] && SKINS[state.skin].def) || 'dark';
  document.documentElement.setAttribute('data-theme', state.theme);"""),
]

V60 = [
    ("""      key: 'd3', lab: 'D-3 · 12/04 (금)',""", """      key: 'd3', date: '2026-12-04', lab: 'D-3 · 12/04 (금)',"""),
    ("""      key: 'd2', lab: 'D-2 · 12/05 (토)',""", """      key: 'd2', date: '2026-12-05', lab: 'D-2 · 12/05 (토)',"""),
    ("""      key: 'd1', lab: 'D-1 · 12/06 (일)',""", """      key: 'd1', date: '2026-12-06', lab: 'D-1 · 12/06 (일)',"""),
    ("""        const attrs = f.go ? `href="${esc(f.go)}"` : `data-tool="${esc(f.tool)}"`;
        const tag = f.go ? 'a' : 'button';""",
     """        const attrs = f.go ? `href="${esc(f.go)}"` : f.act ? `data-feature-act="${esc(f.act)}"` : `data-tool="${esc(f.tool)}"`;
        const tag = f.go ? 'a' : 'button';"""),
    ("""              <b>${esc(f.t)}</b><span class="d">${esc(f.d)}</span>""",
     """              <b>${esc(f.t)}${f.nw ? ' <span class="badge v65-new">NEW</span>' : ''}</b><span class="d">${esc(f.d)}</span>"""),
    ("""  const planOn = (k) => !!(store.get('d3plan', {})[k]);""",
     """  const planOn = (k) => !!(store.get('d3plan', {})[k]);
  // 오늘 날짜에 맞는 플랜 칸(예전에는 시험일 인덱스를 써서 12/05에도 12/04 칸을 보여 주던 오류가 있었다)
  function planTodayKey() {
    const t = DAY0(new Date()); const iso = `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
    const hit = D3_PLAN.find(d => d.date === iso); if (hit) return hit.key;
    return iso < D3_PLAN[0].date ? D3_PLAN[0].key : '';
  }"""),
    ("""    { g: '시간·계획', i: '◷', t: 'D-3 집중 모드',""", """    { g: '시간·계획', i: '◷', t: '시험 집중 모드',"""),
    ("""      <a href="#/d3">D-3 집중 모드 →</a>
    </div></div>`;""",
     """      ${d3BarExtra()}
      <a href="#/d3">${esc(I.label)} 집중 모드 →</a>
    </div></div>`;"""),
    ("""    const todayKey = I.todayIdx >= 0 ? ['d3', 'd2', 'd1'][I.todayIdx] : (I.phase === 'before' ? 'd3' : 'd1');""",
     """    const todayKey = planTodayKey() || (I.phase === 'before' ? 'd1' : '');"""),
    ("""        <div class="sec-hd"><div><h2>D-3 ~ D-1 3일 집중 플랜</h2>""",
     """        <div class="sec-hd"><div><h2>시험 전 3일 집중 플랜 (12/04~12/06)</h2>"""),
    ("""완료 · 체크하면 앱 전체 상단 D-3 바에 반영됩니다.</div>""", """완료 · 체크하면 앱 전체 상단 D-day 바에 반영됩니다.</div>"""),
]

HEAD = [
    ("""<title>태인고등학교 2학년 2학기 · 2차고사 공부앱 (D-3)</title>""",
     """<title>태인고등학교 2학년 2학기 · 2차고사 공부앱</title>
<meta name="theme-color" content="#07090e">"""),
    ("""D-3 집중 모드·시험 시간표, 실전 OMR 160문항, 7과목 강의 101개·내장 학습앱 101개·선생님 코멘트 180건, 30가지 학습 기능.">""",
     """시험 집중 모드·교시 타이머·자동 배정 포모도로·오답 간격 반복·진도 대시보드, 실전 OMR 160문항, 7과목 강의 101개·내장 학습앱 101개·선생님 코멘트 180건, 40가지 학습 기능. 오프라인 저장 지원.">"""),
]

if __name__ == '__main__':
    patch('v6.js', V6)
    patch('v60.js', V60)
    p = os.path.join(SRC, 'head.html'); s = open(p, encoding='utf-8').read()
    if 'theme-color' in s:
        print('head.html already patched')
    else:
        for o, n in HEAD:
            assert s.count(o) == 1, o[:60]
            s = s.replace(o, n)
        open(p, 'w', encoding='utf-8').write(s); print('head.html patched')
