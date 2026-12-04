#!/usr/bin/env python3
"""2026-12-05 전수 검증 — D-2 전환·30기능 허브·160문항 OMR·학습앱 101·코멘트 180·테마 6종·플레이어 8탭.
로컬(파일)과 라이브 URL을 같은 코드로 검사한다.
사용: python3 tools_verify_d2_1205.py [url|경로]
"""
import json, os, sys, datetime
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
WS = os.path.abspath(os.path.join(ROOT, '..', '..', '..'))
TARGET = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '..', 'exam2-full-1019-1201-app.html')
TARGET = TARGET if TARGET.startswith('http') else 'file://' + os.path.abspath(TARGET)
SHOT_HOME = os.path.join(WS, 'downloads', '공부앱_오류데이터수정_홈.png')
SHOT_DETAIL = os.path.join(WS, 'downloads', '공부앱_기능검증_상세.png')


def jclick(page, sel):
    page.eval_on_selector(sel, 'n=>n.click()')


def overflow(page):
    return page.evaluate('() => document.documentElement.scrollWidth - window.innerWidth')


def run(pw, w, h, label, save_shots=False):
    browser = pw.chromium.launch(args=['--no-sandbox'])
    ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if w < 500 else 1, locale='ko-KR')
    page = ctx.new_page()
    errs, perrs = [], []
    page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: perrs.append(str(e)))
    c = {'viewport': f'{w}x{h}'}
    page.goto(TARGET, wait_until='load')
    page.wait_for_timeout(900)
    c['title'] = page.title()
    c['overflow_home'] = overflow(page)
    c['d3bar'] = page.text_content('.d3bar') if page.query_selector('.d3bar') else None
    c['hero_dnum'] = page.text_content('.hero .dnum') if page.query_selector('.hero .dnum') else None
    c['home_plan_days'] = page.eval_on_selector_all('.d3cols .d3day', 'n=>n.length')
    c['home_plan_labels'] = page.eval_on_selector_all('.d3cols .d3day .d3day-hd b', 'n=>n.map(x=>x.textContent.trim())')
    if save_shots:
        page.screenshot(path=SHOT_HOME, full_page=False)

    # D-2 집중 모드
    page.goto(TARGET + '#/d3', wait_until='load'); page.wait_for_timeout(600)
    c['d3_overflow'] = overflow(page)
    c['d3_title'] = page.text_content('.course-title, .dnum') if page.query_selector('.dnum') else None
    c['d3_plan_days'] = page.eval_on_selector_all('.d3cols .d3day', 'n=>n.length')
    c['d3_plan_labels'] = page.eval_on_selector_all('.d3cols .d3day .d3day-hd b', 'n=>n.map(x=>x.textContent.trim())')
    c['d3_tasks'] = page.eval_on_selector_all('.d3cols .d3task', 'n=>n.length')
    c['exam_rows'] = page.eval_on_selector_all('.tt-row .tt-sub', 'n=>n.map(x=>x.textContent.trim())')
    c['exam_has_law'] = bool(page.query_selector('.tt-sub a[href*="법과사회"]'))
    # 체크 동작
    try:
        cb = page.query_selector('.d3cols .d3task input[type=checkbox]')
        cb.click(); page.wait_for_timeout(300)
        c['plan_checked'] = page.eval_on_selector('.d3bar', 'n=>n.textContent.replace(/\\s+/g," ").trim()')
        cb.click(); page.wait_for_timeout(200)
    except Exception as e:
        c['plan_check_fail'] = str(e)
    if save_shots:
        page.evaluate('() => window.scrollTo(0,0)'); page.wait_for_timeout(250)
        page.screenshot(path=SHOT_DETAIL, full_page=False)

    # 기능 허브 30
    page.goto(TARGET + '#/hub', wait_until='load'); page.wait_for_timeout(500)
    c['hub_overflow'] = overflow(page)
    c['hub_cards'] = page.eval_on_selector_all('.fh-card', 'n=>n.length')
    c['hub_title'] = page.text_content('.course-title') if page.query_selector('.course-title') else None

    # 실전 모의고사 160 + OMR
    page.goto(TARGET + '#/mock', wait_until='load'); page.wait_for_timeout(500)
    c['mock_overflow'] = overflow(page)
    c['mock_cards'] = page.eval_on_selector_all('.mock-card', 'n=>n.length')
    c['mock_total'] = (page.text_content('.course-title') or '').strip() if page.query_selector('.course-title') else None
    try:
        jclick(page, '[data-mock-start="정치"]'); page.wait_for_timeout(700)
    except Exception as e:
        c['mock_start_fail'] = str(e)
        c['mock_html'] = page.eval_on_selector('main', 'n=>n.innerHTML.slice(0,600)')
    c['mock_omr'] = page.eval_on_selector_all('.omr-b', 'n=>n.length')
    c['mock_opts'] = page.eval_on_selector_all('.mock-q .opt', 'n=>n.length')
    jclick(page, '.mock-q .opt[data-mock-opt="2"]'); page.wait_for_timeout(200)
    c['mock_prog'] = page.text_content('#mockProg') if page.query_selector('#mockProg') else None
    c['mock_overflow2'] = overflow(page)
    # 전체 160문항 모드 OMR
    page.goto(TARGET + '#/mock', wait_until='load'); page.wait_for_timeout(400)
    try:
        page.eval_on_selector('[data-mock-start="ALL"]', 'n=>n.click()'); page.wait_for_timeout(900)
        c['mock_all_omr'] = page.eval_on_selector_all('.omr-b', 'n=>n.length')
        c['mock_all_prog'] = page.text_content('#mockProg') if page.query_selector('#mockProg') else None
        c['mock_all_overflow'] = overflow(page)
    except Exception as e:
        c['mock_all_fail'] = str(e)

    # 학습앱 101
    page.goto(TARGET + '#/apps', wait_until='load'); page.wait_for_timeout(600)
    c['apps_overflow'] = overflow(page)
    c['apps_count'] = page.eval_on_selector_all('[data-lect-app]', 'n=>n.length')
    c['apps_head'] = page.text_content('.course-title') if page.query_selector('.course-title') else None

    # 선생님 코멘트 180 · 1~4열 · 글꼴/크기
    page.goto(TARGET + '#/comments', wait_until='load'); page.wait_for_timeout(600)
    c['cm_overflow'] = overflow(page)
    c['cm_count'] = page.text_content('#cmCount') if page.query_selector('#cmCount') else None
    c['cm_tiles'] = page.eval_on_selector_all('.cm-tile', 'n=>n.length')
    for n in (1, 2, 3, 4):
        try:
            jclick(page, f'[data-cm-cols="{n}"]'); page.wait_for_timeout(250)
            c[f'cm_cols_{n}'] = page.eval_on_selector('#cmGrid', 'n=>getComputedStyle(n).gridTemplateColumns.split(" ").length')
            c[f'cm_overflow_{n}'] = overflow(page)
        except Exception as e:
            c[f'cm_cols_{n}'] = 'fail:' + str(e)
    try:
        jclick(page, '[data-cm-font="serif"]'); page.wait_for_timeout(150)
        jclick(page, '[data-cm-size="17"]'); page.wait_for_timeout(150)
        c['cm_font_size'] = page.eval_on_selector('#cmGrid', 'n=>getComputedStyle(n).fontSize + " / " + getComputedStyle(n).fontFamily.slice(0,20)')
    except Exception as e:
        c['cm_font_size'] = 'fail:' + str(e)
    # 코멘트 카드 열기
    try:
        jclick(page, '.cm-tile'); page.wait_for_timeout(350)
        c['cm_sheet'] = page.eval_on_selector_all('.sheet', 'n=>n.length')
        jclick(page, '.sheet [data-close]'); page.wait_for_timeout(200)
    except Exception as e:
        c['cm_sheet'] = 'fail:' + str(e)

    # 과목/커리큘럼 + 플레이어 8탭
    page.goto(TARGET + '#/courses', wait_until='load'); page.wait_for_timeout(500)
    c['courses_overflow'] = overflow(page)
    c['subj_cards'] = page.eval_on_selector_all('.rail a', 'n=>n.length')
    page.goto(TARGET + '#/course/' + '%EB%AC%BC%EB%A6%AC%ED%95%99%E2%85%A0', wait_until='load'); page.wait_for_timeout(500)
    c['course_chapters'] = page.eval_on_selector_all('.chapter, .ch', 'n=>n.length')
    try:
        jclick(page, '.lecture, .lec-row, [data-lect]'); page.wait_for_timeout(500)
        c['player_open'] = page.eval_on_selector_all('.sheet', 'n=>n.length')
        tabs = page.eval_on_selector_all('.tab', 'n=>n.map(x=>x.textContent.trim())')
        c['tabs'] = tabs
        c['player_overflow'] = page.evaluate("() => {const b=document.querySelector('.sheet-bd');return b?b.scrollWidth-b.clientWidth:0}")
        for t in ['AI 해설', '출제 포인트', '학습앱', '퀴즈', '전사본 원문', '원본 링크']:
            try:
                jclick(page, f'.tab:has-text("{t}")'); page.wait_for_timeout(220)
            except Exception:
                c.setdefault('tab_fail', []).append(t)
        jclick(page, '.sheet [data-close]'); page.wait_for_timeout(200)
    except Exception as e:
        c['player_fail'] = str(e)

    # 테마 6종
    skins = page.eval_on_selector_all('[data-set-skin]', 'n=>n.map(x=>x.getAttribute("data-set-skin"))')
    c['skin_buttons'] = skins
    c['skin_results'] = {}
    for s in skins:
        try:
            jclick(page, f'[data-set-skin="{s}"]') if page.query_selector(f'[data-set-skin="{s}"]') else None
            page.wait_for_timeout(200)
            c['skin_results'][s] = {'skin': page.eval_on_selector('html', 'n=>n.getAttribute("data-skin")'), 'overflow': overflow(page)}
        except Exception as e:
            c['skin_results'][s] = 'fail:' + str(e)

    # 캘린더 · 아카이브
    page.goto(TARGET + '#/calendar', wait_until='load'); page.wait_for_timeout(500)
    c['cal_overflow'] = overflow(page)
    c['cal_cells'] = page.eval_on_selector_all('.cal-cell.has', 'n=>n.length')
    page.goto(TARGET + '#/archive', wait_until='load'); page.wait_for_timeout(500)
    c['archive_overflow'] = overflow(page)
    c['feed_days'] = page.eval_on_selector_all('.fday', 'n=>n.length')
    try:
        jclick(page, '.post'); page.wait_for_timeout(350)
        c['article_open'] = page.eval_on_selector_all('.read', 'n=>n.length')
        jclick(page, '.sheet [data-close]'); page.wait_for_timeout(150)
    except Exception as e:
        c['article_open'] = 'fail:' + str(e)

    # 날짜별 표시 계산 — 다른 날짜로 열면 D-1·D-DAY로 바뀌는지
    c['date_modes'] = {}
    for label_, iso in (('12-06', '2026-12-06T10:00:00+09:00'), ('12-07', '2026-12-07T10:00:00+09:00'), ('12-10', '2026-12-10T10:00:00+09:00')):
        try:
            p2 = ctx.new_page()
            p2.clock.install(time=iso)
            p2.goto(TARGET + '#/d3', wait_until='load'); p2.wait_for_timeout(500)
            c['date_modes'][label_] = {'label': p2.text_content('.dnum').strip(), 'days': p2.eval_on_selector_all('.d3cols .d3day', 'n=>n.length')}
            p2.close()
        except Exception as e:
            c['date_modes'][label_] = 'fail:' + str(e)

    # 새로고침 후 저장 유지(테마/플랜)
    c['console_errors'] = errs
    c['page_errors'] = perrs
    ctx.close(); browser.close()
    c['_label'] = label
    return c


def main():
    os.makedirs(os.path.dirname(SHOT_HOME), exist_ok=True)
    with sync_playwright() as pw:
        m = run(pw, 390, 844, 'mobile')
        d = run(pw, 1280, 800, 'desktop', save_shots=True)
        l = run(pw, 1280, 800, 'live', save_shots=True) if TARGET.startswith('http') else None
    rep = {'at': datetime.datetime.now().astimezone().strftime('%Y-%m-%d %H:%M %Z'), 'target': TARGET,
           'mobile': m, 'desktop': d}
    if l:
        rep['live'] = l
    if not TARGET.startswith('http'):
        rep['shots'] = {'home': SHOT_HOME, 'detail': SHOT_DETAIL}
    json.dump(rep, open(os.path.join(ROOT, 'verify-d2-1205%s.json' % ('-live' if TARGET.startswith('http') else '')), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)
    ok = True
    for k in ('mobile', 'desktop'):
        v = rep[k]
        bad = []
        if v['console_errors']:
            bad.append('console:' + str(v['console_errors'][:3]))
        if v['page_errors']:
            bad.append('pageerr:' + str(v['page_errors'][:3]))
        for f in ('overflow_home', 'd3_overflow', 'hub_overflow', 'mock_overflow', 'mock_overflow2', 'apps_overflow', 'cm_overflow', 'courses_overflow', 'cal_overflow', 'archive_overflow'):
            if v.get(f, 0) > 0:
                bad.append(f'{f}={v[f]}')
        if v.get('d3_plan_days') != 2 or v.get('home_plan_days') != 2:
            bad.append('d3_plan_days=' + str(v.get('d3_plan_days')))
        if v.get('hub_cards') != 30:
            bad.append('hub_cards=' + str(v.get('hub_cards')))
        if len(v.get('tabs') or []) != 8:
            bad.append('tabs=' + str(v.get('tabs')))
        if v.get('mock_all_omr') != 160:
            bad.append('mock_all_omr=' + str(v.get('mock_all_omr')))
        dm = v.get('date_modes') or {}
        if not str((dm.get('12-06') or {}).get('label', '')).startswith('D-1'):
            bad.append('12/06 label=' + str(dm.get('12-06')))
        if not str((dm.get('12-07') or {}).get('label', '')).startswith('D-DAY'):
            bad.append('12/07 label=' + str(dm.get('12-07')))
        if (dm.get('12-10') or {}).get('days') != 0:
            bad.append('12/10 days=' + str(dm.get('12-10')))
        if v.get('exam_has_law'):
            bad.append('exam shows 법과사회')
        if 'D-2' not in (v.get('title') or ''):
            bad.append('title not D-2: ' + str(v.get('title')))
        if bad:
            ok = False
            print('FAIL', k, bad)
        else:
            print('PASS', k, '| d3', v.get('d3_plan_labels'), '| hub', v.get('hub_cards'), '| omr', v.get('mock_omr'),
                  '| apps', v.get('apps_count'), '| cm', v.get('cm_count'), '| cols', [v.get(f'cm_cols_{i}') for i in (1, 2, 3, 4)])
    print('ALL', 'PASS' if ok else 'FAIL')


if __name__ == '__main__':
    main()
