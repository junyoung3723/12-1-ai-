#!/usr/bin/env python3
"""v66 패스 적용 — 3) 아이콘 · 4) 문구 · 6) 레이아웃 · 클릭 버그 수정.
소스(v6.js/v60.js/v60.css)를 직접 고친다. 실패한 치환은 알려 준다."""
import io, os, re, sys
ROOT = os.path.dirname(os.path.abspath(__file__))
def rd(p):
    return io.open(os.path.join(ROOT, p), encoding='utf-8').read()
def wr(p, s):
    io.open(os.path.join(ROOT, p), 'w', encoding='utf-8').write(s)
fails = []
def rep(s, old, new, n=1, label=''):
    c = s.count(old)
    if c != n:
        fails.append(f'{label}: expected {n}, found {c} — {old[:70]!r}')
        return s
    return s.replace(old, new)

ICONS = r'''
  /* ---------- 아이콘 (패스 3) — 장식 기호 대신 1.5px 선 SVG ---------- */
  const IPATH = {
    book: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H10a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H14a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    play: '<path d="M8 5.5v13L18 12z"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    star: '<path d="M12 4.5l2.35 4.9 5.15.7-3.75 3.65.9 5.2L12 16.5l-4.65 2.45.9-5.2L4.5 10.1l5.15-.7z"/>',
    highlight: '<path d="M4 20h16"/><path d="M7.5 16.5l7.5-7.5 3 3-7.5 7.5H7.5z"/><path d="M13.5 6.5l4 4"/>',
    timer: '<circle cx="12" cy="13" r="7"/><path d="M12 9.5V13l2.4 1.4M9.5 3h5"/>',
    clock: '<circle cx="12" cy="12" r="7.5"/><path d="M12 8v4.2l2.8 1.6"/>',
    cards: '<rect x="3.5" y="6" width="12" height="14" rx="1.5"/><path d="M7.5 3H20v13"/>',
    quiz: '<circle cx="12" cy="12" r="8"/><path d="M9.8 9.6a2.2 2.2 0 1 1 3.5 1.9c-.8.6-1.3 1.1-1.3 2.1"/><path d="M12 16.8h.01"/>',
    compare: '<path d="M4 9h12l-3-3M20 15H8l3 3"/>',
    pen: '<path d="M4 20h4L18 10l-4-4L4 16z"/><path d="M13.5 5.5l4 4"/>',
    planner: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
    alert: '<path d="M12 4.5l8.5 15h-17z"/><path d="M12 10v4M12 17h.01"/>',
    progress: '<path d="M4 12a8 8 0 1 1 8 8"/><path d="M12 12V4M4 12h8"/>',
    mask: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16"/>',
    wrong: '<circle cx="12" cy="12" r="8"/><path d="M9 9l6 6M15 9l-6 6"/>',
    target: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3.5"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/>',
    plan: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M7.5 12l2.5 2.5 6-6"/>',
    rounds: '<path d="M4 12a8 8 0 0 1 13.7-5.6M20 12a8 8 0 0 1-13.7 5.6"/><path d="M17.7 3v3.4h-3.4M6.3 21v-3.4h3.4"/>',
    ox: '<path d="M5 8a4 4 0 1 1 8 0c0 2.2-4 3.3-4 5.5"/><path d="M9 17h.01"/><path d="M15 15l4 4M19 15l-4 4"/>',
    kw: '<path d="M5 12.5l4 4L19 6.5"/>',
    forecast: '<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>',
    checklist: '<path d="M4 7h10M4 12h10M4 17h10"/><path d="M17.5 6.5l1.5 1.5 3-3"/>',
    prefs: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    quote: '<path d="M10 6H6a2 2 0 0 0-2 2v3h5V8"/><path d="M10 11c0 3-1.5 5-4 6"/><path d="M20 6h-4a2 2 0 0 0-2 2v3h5V8"/><path d="M20 11c0 3-1.5 5-4 6"/>',
    archive: '<rect x="3.5" y="4.5" width="17" height="4.5" rx="1.2"/><path d="M5 9v10a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V9M10 13h4"/>',
    expand: '<path d="M4 9V4h5M20 15v5h-5M15 4h5v5M9 20H4v-5"/>',
    flag: '<path d="M6 21V4h11l-2.2 4L17 12H6"/>',
    arrowL: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    upRight: '<path d="M7 17L17 7M9 7h8v8"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
  };
  const ic = (n, cls) => `<svg class="ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IPATH[n] || ''}</svg>`;
'''

# ---------------------------------------------------------------- v6.js
s = rd('src/v6.js')
s = rep(s, "  const pad = (n) => String(n).padStart(2, '0');\n",
        "  const pad = (n) => String(n).padStart(2, '0');\n" + ICONS, label='v6 icon helper')

# 클릭 버그: 버튼으로 한정 (html[data-read-pref] 와 분리)
s = rep(s, "    const rd = closest('[data-read]');", "    const rd = closest('button[data-read]');", label='v6 click read')
s = rep(s, "      rd.textContent = state.read.has(id) ? '✓ 읽음' : '읽음 표시';",
        "      rd.innerHTML = ic('check') + (state.read.has(id) ? '읽음' : '읽음 표시');", label='v6 click read2')
s = rep(s, "b.textContent = state.hlmode ? '▮ 형광펜 켜짐' : '▮ 형광펜';",
        "b.innerHTML = ic('highlight') + (state.hlmode ? '형광펜 켜짐' : '형광펜');", label='v6 hl handler')
s = rep(s, "bk.textContent = state.mark.has(id) ? '★ 저장됨' : '☆ 북마크';",
        "bk.innerHTML = ic('star', state.mark.has(id) ? 'fill' : '') + (state.mark.has(id) ? '저장됨' : '북마크');", label='v6 bookmark handler')

# 브랜드 마크 · 테마 토글
s = rep(s, '<span class="brand-mark"></span>', '<span class="brand-mark" aria-hidden="true">${ic(\'book\')}</span>', label='brand mark')
s = rep(s, "${state.theme === 'dark' ? '☀' : '☾'}", "${ic(state.theme === 'dark' ? 'sun' : 'moon')}", label='theme icon')

# 테마 이름·설명 (패스 4 · 새 팔레트)
s = rep(s, """    studio: { label: '스튜디오', short: '스튜디오', desc: '기본 라이트·다크 · 모던 학습 UI', sw: 'linear-gradient(135deg,#fcfcfe,#6366f1)', def: 'light' },
    folio: { label: 'FOLIO 2026 에디토리얼', short: 'FOLIO', desc: '아이보리 페이퍼 / 오닉스 · 세리프', sw: 'linear-gradient(135deg,#f6f2ea 45%,#0a0a0c 46%)', def: 'light' },
    hix: { label: '힉스필드 다크 글래스', short: '힉스필드', desc: '딥 옵시디언 · 퍼플/시안 글로우', sw: 'linear-gradient(135deg,#07090e,#8b5cf6)', def: 'dark' },
    sepia: { label: '새벽 집중 웜페이퍼', short: '새벽', desc: '눈부심 줄인 미색 · 새벽 회독', sw: 'linear-gradient(135deg,#f4ecdc,#a35a1f)', def: 'light' },
    crisp: { label: '고대비 시험직전', short: '고대비', desc: '순백·순흑 · 장식 최소', sw: 'linear-gradient(135deg,#fff 45%,#000 46%)', def: 'light' },
    midnight: { label: '미드나잇 오렌지', short: '미드나잇', desc: '미드나잇 네이비 · 코랄 포인트', sw: 'linear-gradient(135deg,#0b1020,#ff7a45)', def: 'dark' },""",
"""    studio: { label: '라이트', short: '라이트', desc: '화이트 배경 · 잉크 블루', sw: 'linear-gradient(135deg,#f7f8fa,#3b82f6)', def: 'light' },
    folio: { label: 'FOLIO 세리프', short: 'FOLIO', desc: '같은 팔레트 · 세리프 제목', sw: 'linear-gradient(135deg,#f6f2ea 45%,#14171c 46%)', def: 'light' },
    hix: { label: '딥 차콜', short: '차콜', desc: '딥 차콜 다크 · 잉크 블루', sw: 'linear-gradient(135deg,#0d0f12,#3b82f6)', def: 'dark' },
    sepia: { label: '웜 페이퍼', short: '웜', desc: '눈부심 줄인 미색 · 같은 강조색', sw: 'linear-gradient(135deg,#f4ecdc,#3b82f6)', def: 'light' },
    crisp: { label: '고대비', short: '고대비', desc: '순백·순흑 · 장식 최소', sw: 'linear-gradient(135deg,#fff 45%,#000 46%)', def: 'light' },
    midnight: { label: '딥 블랙', short: '딥블랙', desc: '더 어두운 차콜 · 잉크 블루', sw: 'linear-gradient(135deg,#08090b,#3b82f6)', def: 'dark' },""", label='skins')

# 홈 히어로 → 컴팩트 브리핑
old_hero = re.search(r'      <section class="hero">.*?\n      </section>\n', s, re.S)
if not old_hero:
    fails.append('home hero block not found')
else:
    NEW = '''      <section class="brief">
        <div class="brief-hd">
          <div class="brief-title">
            <h1>태인고 2-2 · 2차고사</h1>
            <div class="brief-meta">
              <span class="dtag">${esc(examInfo().label)}</span>
              <span>12/07 (월) 1교시 독서와작문</span>
              <span>응시 ${EXAM_SUBJECTS.length}과목 · ${total}회차</span>
              <span>원본 연동 ${linked}/${total}</span>
              <span>회독 ${roundTotal()}회</span>
            </div>
          </div>
          <a class="btn btn-pri" href="#/d3">${esc(examInfo().label)} 집중 모드</a>
        </div>
        <div class="exam-strip" aria-label="시험 시간표 요약">
          ${EXAM_DAYS.map(day => `<div class="day"><b>${esc(day.lab)} · ${esc(day.note)}</b>${day.slots.map(sl => `<div class="slot"><span>${sl.p}교시</span>${sl.subjs.map(sj => `<a href="#/course/${encodeURIComponent(sj)}">${esc(sj)}</a>`).join('')}</div>`).join('')}</div>`).join('')}
        </div>
        <div class="subj-progress" aria-label="과목별 진도">
          ${ORDER.map(subj => {
        const lec = LEC_BY_SUBJ[subj] || [];
        const rn = lec.filter(l => state.read.has(l.id)).length;
        const rt = lec.reduce((n, l) => n + roundsOf(l.id), 0);
        return `<div class="sp-item"><div class="sp-hd"><b>${esc(subj)}</b><span>${rn}/${lec.length}읽음 · 회독 ${rt}</span></div><div class="sp-bar"><i style="width:${pct(rn, lec.length)}%"></i></div></div>`;
      }).join('')}
        </div>
        <div class="brief-actions">
          <a class="btn btn-sm" href="#/mock">실전 ${MOCK_ALL.length}문항</a>
          <a class="btn btn-sm" href="#/hub">기능 ${FEATURES.length}가지</a>
          <a class="btn btn-sm" href="#/cheat">10분 치트시트</a>
          <a class="btn btn-sm" href="#/comments">선생님 코멘트 ${CM.comments.length}건</a>
          <a class="btn btn-sm" href="#/apps">학습앱 ${SAPPS.length}개</a>
          <a class="btn btn-sm" href="#/courses">강의실</a>
          <a class="btn btn-sm" href="#/calendar">주별 캘린더</a>
          <a class="btn btn-sm" href="#/archive">날짜별 아카이브</a>
          <a class="btn btn-sm" href="#/links">세션 링크</a>
        </div>
      </section>
'''
    s = s[:old_hero.start()] + NEW + s[old_hero.end():]

# 홈의 '시험 시간표' 별도 섹션 제거 (상단 스트립으로 대체)
old_tt = re.search(r'      <section class="sec" style="border-top:0;padding-top:26px">.*?\n      </section>\n\n', s, re.S)
if not old_tt or '시험 시간표' not in old_tt.group(0):
    fails.append('home timetable section not found')
else:
    s = s[:old_tt.start()] + s[old_tt.end():]

# 플랜 섹션 문구·여백
s = rep(s, '<section class="sec" style="border-top:0;padding-top:8px">', '<section class="sec" style="border-top:0;padding-top:16px">', label='plan pad')
s = rep(s, "<div><h2>${esc(planTitle())}</h2><p>오늘 ${esc(examInfo().label)} — ${examInfo().phase === 'before' ? '토요일은 1일차 과목(독서·물리), 일요일은 2·3일차 과목(정치·영어·생명·미적분)을 몰아 봅니다.' : '당일 과목의 10분 요약만 봅니다.'}</p></div>",
        "<div><h2>${esc(planTitle())}</h2><p>${examInfo().phase === 'before' ? '토요일 1일차 과목, 일요일 2·3일차 과목. 체크는 이 브라우저에 저장됩니다.' : '당일 과목의 10분 요약만 봅니다.'}</p></div>", label='plan copy')

# 아카이브·도구·최근강의 문구
s = rep(s, "<p>가장 최근 수업부터. 클릭하면 요약·원문·원본 링크가 한 번에 열립니다.</p>",
        "<p>최근 수업 6건. 누르면 요약·AI 해설·원문·원본 링크가 열립니다.</p>", label='recent copy')
s = rep(s, "<p>타이머·플래시카드·퀴즈·플래너까지, 새 디자인으로 다시 만들었습니다.</p>",
        "<p>타이머·플래시카드·퀴즈·플래너. 진도와 북마크는 이 브라우저에 저장됩니다.</p>", label='tools copy')
s = rep(s, '<section class="sec" style="border-top:0;padding-top:26px">', '', 0, 'noop')

# 도구 카드 아이콘
old_tools = re.search(r"          \$\{\[\['timer', '⏱'.*?\n        \.map\(\(\[k, i, t, s\]\) => `<button class=\"tool\" data-tool=\"\$\{k\}\"><span class=\"ti\">\$\{i\}</span>", s)
if not old_tools:
    fails.append('home tools array not found')
else:
    blk = old_tools.group(0)
    newblk = blk
    for a, b in [("'⏱'", "'timer'"), ("'▤'", "'cards'"), ("'◉'", "'quiz'"), ("'☑'", "'plan'"), ("'◔'", "'rounds'"), ("'O/X'", "'ox'")]:
        newblk = newblk.replace(a, b)
    newblk = newblk.replace('▤', 'cards').replace('◉', 'quiz').replace('☑', 'plan').replace('◔', 'rounds')
    newblk = newblk.replace('<span class="ti">${i}</span>', '<span class="ti">${ic(i)}</span>')
    s = s.replace(blk, newblk)

# TOOLS 표 → 아이콘 이름
old_tools_def = re.search(r"  const TOOLS = \{.*?\n  \};\n", s, re.S)
if not old_tools_def:
    fails.append('TOOLS def not found')
else:
    d = old_tools_def.group(0)
    m = {"timer": "'timer'", "flash": "'cards'", "quiz": "'quiz'", "compare": "'compare'", "cheat": "'archive'",
         "essay": "'pen'", "planner": "'planner'", "search": "'search'", "guard": "'alert'", "progress": "'progress'",
         "mask": "'mask'", "wrong": "'wrong'", "focus": "'target'", "plan3": "'plan'", "rounds": "'rounds'",
         "ox": "'ox'", "kw": "'kw'", "forecast": "'forecast'", "checklist": "'checklist'", "prefs": "'prefs'"}
    for k, v in m.items():
        d = re.sub(r"(\n    %s: )\[[^,]+, " % k, lambda mm, v=v: mm.group(1) + '[' + v + ', ', d)
    s = s.replace(old_tools_def.group(0), d)

# toolsView 렌더
s = rep(s, '<span class="ti">${i}</span><b>${t}</b>', '<span class="ti">${ic(i)}</span><b>${esc(t)}</b>', label='toolsView icon')
s = rep(s, '<span class="ti">▣</span>', "<span class=\"ti\">${ic('layers')}</span>", label='apps tool icon')
s = rep(s, '<span class="ti">✎</span><b>수행·과제 기록', "<span class=\"ti\">${ic('pen')}</span><b>수행·과제 기록", label='tasks tool icon')
s = rep(s, '<span class="eyebrow">학습 도구</span><h1 class="course-title">필요한 것만 골라 쓰는 도구함</h1>',
        '<span class="eyebrow">학습 도구</span><h1 class="course-title">도구함</h1>', label='tools title')
s = rep(s, '<p class="lead muted" style="margin-top:10px;font-size:14px">모두 새 디자인으로 다시 만들었습니다. 진도와 북마크는 이 브라우저에 저장됩니다.</p>',
        '<p class="lead muted" style="margin-top:8px;font-size:12px">타이머·카드·퀴즈·플래너. 체크와 진도는 이 브라우저에 저장됩니다.</p>', label='tools lead')

# 강의 행 재생 아이콘
s = rep(s, "<span class=\"play\">${inChapter && idx != null ? pad(idx + 1) : '▶'}</span>",
        "<span class=\"play\">${inChapter && idx != null ? pad(idx + 1) : ic('play')}</span>", label='play icon')
s = rep(s, '<span class="go">열기 ↗</span>', "<span class=\"go\">열기 ${ic('upRight')}</span>", label='link go')

# 닫기 버튼 전부
c = s.count('>✕</button>')
s = s.replace('>✕</button>', ">${ic('close')}</button>")
print('close buttons replaced:', c)

# 플레이어 액션 바
s = rep(s, """<button class="btn btn-sm ${state.read.has(l.id) ? 'btn-pri' : ''}" data-read="${l.id}">${state.read.has(l.id) ? '✓ 읽음' : '읽음 표시'}</button>
        <button class="btn btn-sm" data-bookmark="${l.id}">${state.mark.has(l.id) ? '★ 저장됨' : '☆ 북마크'}</button>
        <button class="btn btn-sm ${state.hlmode ? 'hlbtn on' : ''}" data-hl-mode>${state.hlmode ? '▮ 형광펜 켜짐' : '▮ 형광펜'}</button>""",
"""<button class="btn btn-sm ${state.read.has(l.id) ? 'btn-pri' : ''}" data-read="${l.id}" aria-pressed="${state.read.has(l.id)}">${ic('check')}${state.read.has(l.id) ? '읽음' : '읽음 표시'}</button>
        <button class="btn btn-sm" data-bookmark="${l.id}" aria-pressed="${state.mark.has(l.id)}">${ic('star', state.mark.has(l.id) ? 'fill' : '')}${state.mark.has(l.id) ? '저장됨' : '북마크'}</button>
        <button class="btn btn-sm ${state.hlmode ? 'hlbtn on' : ''}" data-hl-mode>${ic('highlight')}${state.hlmode ? '형광펜 켜짐' : '형광펜'}</button>""", label='player actions')

# 이전/다음
s = rep(s, '<button class="btn btn-sm" data-lect="${p.id}">← 이전</button>',
        "<button class=\"btn btn-sm\" data-lect=\"${p.id}\">${ic('arrowL')}이전</button>", label='prev')
s = rep(s, '<button class="btn btn-sm" data-lect="${n.id}">다음 →</button>',
        "<button class=\"btn btn-sm\" data-lect=\"${n.id}\">다음${ic('arrowR')}</button>", label='next')
s = rep(s, '<a class="btn btn-sm" href="#/archive">← 아카이브</a>',
        "<a class=\"btn btn-sm\" href=\"#/archive\">${ic('arrowL')}아카이브</a>", label='archive back')

# 전체 화면 · 지금 열기
s = rep(s, '<button class="btn btn-sm" data-app-full>⛶ 전체 화면</button>',
        "<button class=\"btn btn-sm\" data-app-full>${ic('expand')}전체 화면</button>", label='fullscreen')

# 모의고사
s = rep(s, '<button class="btn btn-sm" data-mock-hint>◈ 시각 힌트</button>',
        "<button class=\"btn btn-sm\" data-mock-hint>${ic('target')}시각 힌트</button>", label='hint btn')
s = rep(s, """<button class="btn btn-sm ${flagged ? 'hlbtn on' : ''}" data-mock-flag>${flagged ? '⚑ 표시함' : '⚐ 나중에 볼 문항'}</button>""",
        """<button class="btn btn-sm ${flagged ? 'hlbtn on' : ''}" data-mock-flag aria-pressed="${flagged}">${ic('flag', flagged ? 'fill' : '')}${flagged ? '표시함' : '나중에 볼 문항'}</button>""", label='flag btn')
s = rep(s, """<button class="btn btn-sm" data-mock-nav="prev" ${mock.i === 0 ? 'disabled' : ''}>← 이전</button>""",
        """<button class="btn btn-sm" data-mock-nav="prev" ${mock.i === 0 ? 'disabled' : ''}>${ic('arrowL')}이전</button>""", label='mock prev')
s = rep(s, """${mock.i === last ? '마지막 문항 · 채점하기' : '다음 →'}""",
        """${mock.i === last ? '마지막 문항 · 채점하기' : '다음' + ic('arrowR')}""", label='mock next')
s = rep(s, """<b>${ok ? '○' : '×'}</b>""", """<b class="mk ${ok ? 'ok' : 'no'}">${ok ? ic('check') : ic('close')}</b>""", label='mock mark')

# 선택지 번호 ①~⑤ 제거 → 숫자
c1 = s.count("${'①②③④⑤'[oi] || oi + 1}")
s = s.replace("${'①②③④⑤'[oi] || oi + 1}", '${oi + 1}')
c2 = s.count("${'①②③④'[oi]}")
s = s.replace("${'①②③④'[oi]}", '${oi + 1}')
print('option numbers:', c1, c2)

# 플래시카드/가림막 이전·다음
s = rep(s, '<button class="btn btn-sm" data-fc="-1">←</button>', "<button class=\"btn btn-sm\" data-fc=\"-1\">${ic('arrowL')}</button>", label='fc prev')
s = rep(s, '<button class="btn btn-sm" data-fc="1">→</button>', "<button class=\"btn btn-sm\" data-fc=\"1\">${ic('arrowR')}</button>", label='fc next')
s = rep(s, '<button class="btn btn-sm" data-mask="prev">←</button>', "<button class=\"btn btn-sm\" data-mask=\"prev\">${ic('arrowL')}</button>", label='mask prev')
s = rep(s, '<button class="btn btn-sm" data-mask="next">→</button>', "<button class=\"btn btn-sm\" data-mask=\"next\">${ic('arrowR')}</button>", label='mask next')

# 학습앱/링크 열기 화살표 (버튼형)
c3 = s.count('열기 ↗</a>')
s = s.replace('열기 ↗</a>', "열기 ${ic('upRight')}</a>")
s = s.replace('요약부터 열기 ↗</a>', "요약부터 열기 ${ic('upRight')}</a>")
s = s.replace('퍼플렉시티에서 열기 ↗</a>', "퍼플렉시티에서 열기 ${ic('upRight')}</a>")
s = s.replace('BAZE 원문 ↗</a>', "BAZE 원문 ${ic('upRight')}</a>")
print('open arrows:', c3)

wr('src/v6.js', s)

# ---------------------------------------------------------------- v60.js
v = rd('src/v60.js')
v = rep(v, "document.documentElement.setAttribute('data-read', PREF.cols > 1 ? 'cols' : '1');",
        "document.documentElement.setAttribute('data-read-pref', PREF.cols > 1 ? 'cols' : '1');", label='v60 data-read-pref')
# 30기능 아이콘 이름
m2 = {'◷': 'clock', '▤': 'cards', '☑': 'plan', '▦': 'planner', '▶': 'play', '▣': 'layers', '❝': 'quote',
      '◎': 'target', '▥': 'archive', '◔': 'progress', '★': 'star', '▮': 'highlight', '◐': 'mask',
      '⇄': 'compare', '⚠': 'alert', '◉': 'quiz', '✎': 'pen', '✓': 'kw', '◍': 'ox', '◈': 'target', '✗': 'wrong'}
def featurerep(mm):
    return "i: '%s'" % m2.get(mm.group(1), mm.group(1))
v = re.sub(r"i: '([^']+)'", featurerep, v)
v = rep(v, '<span class="ic">${esc(f.i)}</span>', '<span class="ic">${ic(f.i)}</span>', label='feature icon render')
# 허브 문구
v = rep(v, '<h1 class="course-title">공부에 쓰는 <em>${n}가지 기능</em>을 한 화면에</h1>',
        '<h1 class="course-title">공부 기능 ${n}가지</h1>', label='hub title')
v = rep(v, '<p class="lead muted" style="margin-top:10px;font-size:14px">읽기·암기·실전·집중을 나눠 놓았습니다. 카드를 누르면 바로 열리고, 체크·진도·형광펜은 이 브라우저에 저장됩니다.</p>',
        '<p class="lead muted" style="margin-top:8px;font-size:12px">읽기·암기·실전·집중. 카드를 누르면 열리고, 체크·진도·형광펜은 브라우저에 저장됩니다.</p>', label='hub lead')
v = rep(v, "${f.go ? '열기 →' : '도구 열기 →'}", "${f.go ? '열기' : '도구'} ${ic('arrowR')}", label='hub go')
# D-2 바: 진행 요약 유지, 화살표 아이콘
v = rep(v, '<a href="#/d3">${esc(I.label)} 집중 모드 →</a>', '<a href="#/d3">${esc(I.label)} 집중 모드 ${ic(\'arrowR\')}</a>', label='d3bar link')
wr('src/v60.js', v)

# ---------------------------------------------------------------- v60.css data-read-pref
c = rd('src/v60.css')
c = c.replace('html[data-read="1"]', 'html[data-read-pref="1"]').replace('html[data-read="cols"]', 'html[data-read-pref="cols"]')
wr('src/v60.css', c)

print('FAILS:', len(fails))
for f in fails:
    print(' -', f)
