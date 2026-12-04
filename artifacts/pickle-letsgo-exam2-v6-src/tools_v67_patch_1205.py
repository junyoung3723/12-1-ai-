#!/usr/bin/env python3
"""v67 (2026-12-05, pickle-letsgo) — v67.2: 홈 시험 흐름·바로가기·제목 표기(이슈 #61)·상단 바 다음 교시.
 main v70(FOLIO 2026 스킨·104회차) 위에 다시 적용. 학습 도구 50(#/study-tools) 메뉴 포함.
원래: 시험 이틀 전 다듬기 + 새 기능 10가지 hook 패치 (v66 위에 적용).

src/v6.js · src/v60.js · src/head.html 을 제자리에서 고친다(한 번만 적용, 다시 돌리면 건너뜀).
새 기능 10가지는 src/v67.js · src/v67.css 에 따로 있고 build_v6.py 가 합친다.
(v66에서 이미 고친 것 — data-read 클릭 버그, D-day 자동 계산, OX 오타 — 은 다시 건드리지 않는다.)
사용: python3 tools_v67_patch_1205.py && python3 build_v6.py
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
    # 2) 메뉴: 새 화면 3개(오늘·복습·진도), 기능 수 자동, 모바일 탭바 재구성
    ("""      ['#/', '홈', '홈'], ['#/d3', examInfo().label, examInfo().label], ['#/courses', '강의', '강의'], ['#/mock', '실전', '실전'],
      ['#/hub', '기능 30', '기능'],""",
     """      ['#/', '홈', '홈'], ['#/today', '오늘', '오늘'], ['#/d3', examInfo().label, examInfo().label], ['#/courses', '강의', '강의'], ['#/mock', '실전', '실전'],
      ['#/review', '복습', '복습'], ['#/progress', '진도', '진도'],
      ['#/hub', '기능 ' + FEATURES.length, '기능'], ['#/study-tools', '학습 도구', '학습도구'],"""),
    ("""    const MOB = new Set(['#/', '#/d3', '#/courses', '#/mock', '#/hub', '#/tools', '#/comments', '#/data']);""",
     """    const MOB = new Set(['#/', '#/today', '#/d3', '#/courses', '#/mock', '#/review', '#/progress', '#/hub', '#/study-tools', '#/tools']);"""),
    # 3) 머리글: 집중 모드 버튼 + 모든 테마에서 라이트·다크 전환(차콜 테마에서는 전환 버튼이 없어 라이트로 못 가던 문제)
    ("""        ${state.skin === 'hix' ? '' : `<button class="icon-btn" data-act="theme" title="라이트/다크 전환" aria-label="라이트·다크 전환">${ic(state.theme === 'dark' ? 'sun' : 'moon')}</button>`}""",
     """        <button class="icon-btn" data-v67="zen" title="집중 모드 (F)" aria-label="집중 모드 켜기·끄기" aria-pressed="${document.documentElement.hasAttribute('data-zen')}">${ic('target')}</button>
        <button class="icon-btn" data-act="theme" title="라이트/다크 전환" aria-label="${state.theme === 'dark' ? '라이트 모드로' : '다크 모드로'} 전환">${ic(state.theme === 'dark' ? 'sun' : 'moon')}</button>"""),
    # 4) 홈: 새 화면 바로가기, 도구 설명의 고정 숫자('35문항') 대신 TOOLS 설명 사용
    ("""          <a class="btn btn-sm" href="#/mock">실전 ${MOCK_ALL.length}문항</a>
          <a class="btn btn-sm" href="#/hub">기능 ${FEATURES.length}가지</a>""",
     """          <a class="btn btn-sm" href="#/today">오늘 자동 배정·교시 타이머</a>
          <a class="btn btn-sm" href="#/review">오답 간격 반복</a>
          <a class="btn btn-sm" href="#/progress">준비도 대시보드</a>
          <a class="btn btn-sm" href="#/mock">실전 ${MOCK_ALL.length}문항</a>
          <a class="btn btn-sm" href="#/hub">기능 ${FEATURES.length}가지</a>"""),
    ("""['quiz', 'quiz', '랜덤 퀴즈', '35문항에서 무작위'],""",
     """['quiz', 'quiz', '랜덤 퀴즈', TOOLS.quiz[2]], ['scope', 'checklist', '남은 범위 체크', '단원별 남음·1회독·완벽'], ['sleep', 'moon', '수면·컨디션', '권장 취침·카페인 컷'],"""),
    # 5) 진도 도구 → 대시보드로 잇기
    ("""      <h4 style="margin:8px 0">과목별 진도</h4>""",
     """      <h4 style="margin:8px 0">과목별 진도 <a href="#/progress" class="small" style="margin-left:6px">준비도 대시보드 →</a></h4>"""),
    # 6) 데이터 탭 업데이트 기록
    ("""        <div class="pl-card" style="margin-top:16px"><h4>v66 · 2026-12-05 (딥 차콜 디자인 · 클릭 버그 수정)</h4>""",
     """        <div class="pl-card" style="margin-top:16px"><h4>v67 · 2026-12-05 (새 기능 10가지 · 접근성·모바일 다듬기)</h4><div class="focus-list">
          <div class="fi"><b>새 화면</b> — <a href="#/today">오늘</a>(교시 타이머·자동 배정 포모도로·수면/컨디션·가채점), <a href="#/review">복습</a>(오답 간격 반복), <a href="#/progress">진도</a>(준비도·남은 범위), <a href="#/study-tools">학습 도구</a>(jellykit 무료 도구 50개 · 과목별 추천·즐겨찾기).</div>
          <div class="fi"><b>새 도구</b> — 남은 범위 체크 · 수면·컨디션 · 가채점·회고 · 기록 내보내기/가져오기 · 오프라인 저장 · 집중 모드(F).</div>
          <div class="fi"><b>다듬기</b> — 모든 테마 라이트·다크 전환, 6개 테마 글자 대비 4.5:1 이상, 모바일 터치 영역 44px, 280px 화면 넘침 0, 검색 하이라이트·지연 입력, 저장 실패 시 메모리 보관, 시트 초점 이동.</div>
        </div></div>
        <div class="pl-card" style="margin-top:16px"><h4>v66 · 2026-12-05 (딥 차콜 디자인 · 클릭 버그 수정)</h4>"""),
    # 7) 렌더 hook — 새 화면 3개 + 렌더 후 처리(theme-color·집중 모드 표시)
    ("""    else if (h === '#/data') app.innerHTML = dataView();""",
     """    else if (h === '#/data') app.innerHTML = dataView();
    else if ((m = v67View(h))) app.innerHTML = m;"""),
    ("""    if (!keepY) window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }""",
     """    if (!keepY) window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    try { v67After(h); } catch (e) { }
  }"""),
    # 8) 도구 시트 hook + 시트 초점
    ("""    else if (k === 'prefs') body = toolPrefs();""",
     """    else if (k === 'prefs') body = toolPrefs();
    else if (V67_TOOLS[k]) body = V67_TOOLS[k](opt);"""),
    ("""    state.sheet = node;""",
     """    state.sheet = node;
    try { v67AfterSheet(); } catch (e) { }
    { const fb = node.querySelector('[data-close]'); if (fb && fb.focus) { try { fb.focus({ preventScroll: true }); } catch (e) { } } }"""),
    # 9) 테마: 다크 전용(차콜·딥블랙)·라이트 전용(웜) 테마에서 전환하면 짝 테마로 옮겨 화면이 섞이지 않게
    ("""    if (closest('[data-act="theme"]')) {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', state.theme);
  document.documentElement.setAttribute('data-skin', state.skin);""",
     """    if (closest('[data-act="theme"]')) {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      if (!SKIN_BOTH.has(state.skin)) { state.skin = SKIN_PAIR[state.skin] || (state.theme === 'dark' ? 'hix' : 'studio'); store.set('skin3', state.skin); }
      document.documentElement.setAttribute('data-theme', state.theme);
      document.documentElement.setAttribute('data-skin', state.skin);"""),
    # 10) 검색: 입력 지연(150ms) + 일치 부분 <mark> + 원문 일치 문장 미리보기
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
    ("""<span class="pt">${esc(h.t.slice(0, 90))}</span><span class="pd">${esc(h.s)}</span></button>`).join('') : '<div class="empty">결과가 없습니다. 다른 단어로 찾아보세요.</div>';
  });""",
     """<span class="pt">${markQ(h.t.slice(0, 90), q)}${h.sn ? `<small class="v67-snip">${markQ(h.sn, q)}</small>` : ''}</span><span class="pd">${esc(h.s)}</span></button>`).join('') : '<div class="empty">결과가 없습니다. 다른 단어로 찾아보세요.</div>';
  }"""),
    # 12) v67.2 홈: 맨 위 '시험 흐름'(내일·오늘 과목 먼저 · 교시별 체크 · 시험 직후 다음 과목) + 바로가기
    ("""    return `${chrome('#/')}
    <main class="wrap">
      <section class="brief">""",
     """    return `${chrome('#/')}
    <main class="wrap">
      ${v67HomeTop()}
      <section class="brief">"""),
    # 13) 이슈 #61 6번: 제목 '태인 2-2' 표기 → '태인고등학교 2학년 2학기' · 다음 시험은 고정 문구 대신 계산
    ("""            <h1>태인고 2-2 · 2차고사</h1>""",
     """            <h1>태인고등학교 2학년 2학기 · 2차고사</h1>"""),
    ("""              <span>12/07 (월) 1교시 독서와작문</span>""",
     """              <span>${esc(v67NextText())}</span>"""),
    # 11) v67 블록 삽입 위치 + 첫 화면 테마 정리
    ("""  /* V60_INSERT */
  /* FOLIO_INSERT */
  document.documentElement.setAttribute('data-theme', state.theme);""",
     """  /* V60_INSERT */
  /* V67_INSERT */
  /* FOLIO_INSERT */
  const SKIN_BOTH = new Set(['studio', 'crisp']);   // 라이트·다크 둘 다 있는 테마
  const SKIN_PAIR = { folio: 'folio-ivory', 'folio-ivory': 'folio' };   // v70 FOLIO 2026: 다크 오닉스 ↔ 라이트 아이보리
  if (!SKIN_BOTH.has(state.skin)) state.theme = (SKINS[state.skin] && SKINS[state.skin].def) || 'dark';
  document.documentElement.setAttribute('data-theme', state.theme);"""),
]

V60 = [
    # 허브: 버튼형 기능(집중 모드) + NEW 표시
    ("""        const attrs = f.go ? `href="${esc(f.go)}"` : `data-tool="${esc(f.tool)}"`;""",
     """        const attrs = f.go ? `href="${esc(f.go)}"` : f.act ? `data-feature-act="${esc(f.act)}"` : `data-tool="${esc(f.tool)}"`;"""),
    ("""              <b>${esc(f.t)}</b><span class="d">${esc(f.d)}</span>""",
     """              <b>${esc(f.t)}${f.nw ? ' <span class="badge v67-new">NEW</span>' : ''}</b><span class="d">${esc(f.d)}</span>"""),
    # 상단 D-day 바: 집중 타이머·취침 알림 알약
    ("""      <a href="#/d3">${esc(I.label)} 집중 모드 ${ic('arrowR')}</a>
    </div></div>`;""",
     """      ${d3BarExtra()}
      <a href="#/d3" class="v67-d3go" aria-label="${esc(I.label)} 집중 모드"><span class="v67-d3l">${esc(I.label)} 집중 모드</span> ${ic('arrowR')}</a>
    </div></div>`;"""),
    # v67.2 상단 바 '다음 시험': 끝난 교시(종료 시각·'시험 끝')를 건너뛰고 다음 교시를 보여 준다
    ("""      <span>다음 시험 <b>${esc(nextExamText())}</b></span>""",
     """      <span class="v67-nx"><span class="v67-nxl">다음 시험 </span><b>${esc(v67NextText())}</b></span>"""),
]

HEAD = [
    ("""<title>태인고등학교 2학년 2학기 · 2차고사 공부앱</title>""",
     """<title>태인고등학교 2학년 2학기 · 2차고사 공부앱</title>
<meta name="theme-color" content="#0d0f12">"""),
]
# 설명 문구: 강의·앱·코멘트 개수는 main에서 계속 바뀌므로 숫자는 그대로 두고 앞뒤만 고친다.
import re
HEAD_RE = [
    (r'실전 OMR (\d+)문항, (.*?), 30가지 학습 기능\.">',
     r'교시 타이머·자동 배정 포모도로·오답 간격 반복·진도 대시보드, 실전 OMR \1문항, \2, 40가지 학습 기능. 오프라인 저장 지원.">'),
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
        for o, n in HEAD_RE:
            s, k = re.subn(o, n, s)
            assert k == 1, o[:60]
        open(p, 'w', encoding='utf-8').write(s); print('head.html patched')
