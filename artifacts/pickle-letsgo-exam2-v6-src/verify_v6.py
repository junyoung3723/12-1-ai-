#!/usr/bin/env python3
"""v6 검증 — Playwright Chromium (390×844 · 1280×800)
 - 콘솔 오류 0 / 페이지 예외 0
 - 가로 넘침 0 (documentElement.scrollWidth <= innerWidth)
 - 핵심 동선: 홈 → 과목 → 강의 플레이어(6탭) → 아카이브 → 글 → 도구(퀴즈)
 - 스크린샷: downloads/exam2_1019_1201_v6_mobile.png · _desktop.png
 - 결과를 verify-report.json 으로 저장 (빌드에 다시 들어감)
사용: python3 verify_v6.py [html경로]
"""
import json, os, sys, datetime
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
WS = os.path.abspath(os.path.join(ROOT, '..', '..', '..', '..'))
TARGET = sys.argv[1] if len(sys.argv) > 1 else os.path.join(REPO, 'artifacts', 'exam2-full-1019-1201-app.html')
SHOTS = {
    'mobile': os.path.join(WS, 'downloads', 'exam2_1019_1201_v6_mobile.png'),
    'desktop': os.path.join(WS, 'downloads', 'exam2_1019_1201_v6_desktop.png'),
}


def jclick(page, sel):
    page.eval_on_selector(sel, "n=>n.click()")


def overflow(page):
    return page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")


def run_view(pw, w, h, name, shot):
    browser = pw.chromium.launch(args=['--no-sandbox'])
    ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if w < 500 else 1,
                              locale='ko-KR')
    page = ctx.new_page()
    errs, pageerrs = [], []
    page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: pageerrs.append(str(e)))
    url = 'file://' + os.path.abspath(TARGET)
    page.goto(url, wait_until='load')
    page.wait_for_timeout(600)

    checks = {}
    checks['home_overflow'] = overflow(page)
    checks['home_title'] = page.title()
    page.screenshot(path=shot, full_page=False)

    # 홈 → 과목
    page.goto(url + '#/course/' + '%EB%AC%BC%EB%A6%AC%ED%95%99%E2%85%A0'); page.wait_for_timeout(400)
    page.wait_for_timeout(300)
    checks['course_overflow'] = overflow(page)
    checks['course_has_chapters'] = page.eval_on_selector_all('.chapter', 'n=>n.length')

    # 강의 플레이어
    jclick(page,'.lecture')
    page.wait_for_timeout(400)
    checks['player_open'] = page.eval_on_selector_all('.sheet', 'n=>n.length')
    checks['player_title'] = page.text_content('.sheet-title h2') if page.query_selector('.sheet-title h2') else None
    checks['player_overflow'] = page.evaluate("() => {const b=document.querySelector('.sheet-bd');return b? b.scrollWidth-b.clientWidth:0}")
    tabs = page.eval_on_selector_all('.tab', 'n=>n.map(x=>x.textContent.trim())')
    checks['tabs'] = tabs
    for label in ['출제 포인트', '학습앱', '퀴즈', '전사본 원문', '원본 링크']:
        try:
            jclick(page,f'.tab:has-text("{label}")')
            page.wait_for_timeout(220)
        except Exception as e:
            checks.setdefault('tab_fail', []).append(label)
    jclick(page,'.tab:has-text("전사본 원문")')
    page.wait_for_timeout(200)
    checks['raw_len'] = page.eval_on_selector('#rawBody', 'n=>n.textContent.length') if page.query_selector('#rawBody') else 0
    jclick(page,'.tab:has-text("원본 링크")')
    page.wait_for_timeout(200)
    checks['src_links'] = page.eval_on_selector_all('.links a', 'n=>n.length')
    jclick(page,'.sheet [data-close]')
    page.wait_for_timeout(250)

    # 캘린더 그리드 (주별 × 날짜 × 교시)
    page.goto(url + '#/calendar', wait_until='load')
    page.wait_for_timeout(400)
    checks['cal_overflow'] = overflow(page)
    checks['cal_weeks'] = page.eval_on_selector_all('.cal-week', 'n=>n.length')
    checks['cal_cells'] = page.eval_on_selector_all('.cal-cell.has', 'n=>n.length')
    checks['cal_empty'] = page.eval_on_selector_all('.cal-cell.empty', 'n=>n.length')
    checks['cal_stats'] = page.text_content('.cal-stats') if page.query_selector('.cal-stats') else ''
    try:
        jclick(page, '.cal-cell.has')
        page.wait_for_timeout(350)
        checks['cal_player_open'] = page.eval_on_selector_all('.sheet', 'n=>n.length')
        jclick(page, '.sheet [data-close]')
        page.wait_for_timeout(200)
    except Exception:
        checks['cal_player_open'] = 0
    page.goto(url + '#/calendar', wait_until='load')
    page.wait_for_timeout(300)
    page.screenshot(path=shot.replace('.png', '_cal.png'), full_page=False)

    # 아카이브
    page.goto(url + '#/archive', wait_until='load')
    page.wait_for_timeout(400)
    checks['archive_overflow'] = overflow(page)
    checks['feed_days'] = page.eval_on_selector_all('.fday', 'n=>n.length')
    jclick(page,'.post')
    page.wait_for_timeout(350)
    checks['article_open'] = page.eval_on_selector_all('.read', 'n=>n.length')
    jclick(page,'.sheet [data-close]')
    page.wait_for_timeout(200)

    # 도구
    page.goto(url + '#/tools', wait_until='load')
    page.wait_for_timeout(300)
    jclick(page,'[data-tool="quiz"]')
    page.wait_for_timeout(350)
    checks['quiz_cards'] = page.eval_on_selector_all('#toolBody .qcard', 'n=>n.length')
    # 첫 문제 정답 클릭
    try:
        jclick(page,'#toolBody .opt')
        page.wait_for_timeout(150)
        checks['quiz_why_visible'] = page.eval_on_selector_all('#toolBody .why:not([hidden])', 'n=>n.length')
    except Exception:
        checks['quiz_why_visible'] = 0
    jclick(page,'.sheet [data-close]')
    page.wait_for_timeout(200)

    # 다크 모드
    jclick(page,'[data-act="theme"]')
    page.wait_for_timeout(300)
    checks['dark_overflow'] = overflow(page)
    page.screenshot(path=shot.replace('.png', '_dark.png'), full_page=False)
    jclick(page,'[data-act="theme"]')
    page.wait_for_timeout(200)

    checks['console_errors'] = errs
    checks['page_errors'] = pageerrs
    ctx.close()
    browser.close()
    return checks


def main():
    os.makedirs(os.path.dirname(SHOTS['mobile']), exist_ok=True)
    with sync_playwright() as pw:
        m = run_view(pw, 390, 844, 'mobile', SHOTS['mobile'])
        d = run_view(pw, 1280, 800, 'desktop', SHOTS['desktop'])
    rep = {
        'at': datetime.datetime.now().astimezone().strftime('%Y-%m-%d %H:%M %Z'),
        'target': os.path.relpath(TARGET, REPO),
        'consoleErrors': len(m['console_errors']) + len(d['console_errors']),
        'pageErrors': len(m['page_errors']) + len(d['page_errors']),
        'overflow390': m['home_overflow'], 'overflow1280': d['home_overflow'],
        'views': {'mobile': m, 'desktop': d},
        'shots': {k: os.path.relpath(v, WS) for k, v in SHOTS.items()},
    }
    rep['pass'] = (rep['consoleErrors'] == 0 and rep['pageErrors'] == 0
                   and m['home_overflow'] <= 0 and d['home_overflow'] <= 0
                   and m['course_overflow'] <= 0 and d['course_overflow'] <= 0
                   and m['archive_overflow'] <= 0 and d['archive_overflow'] <= 0
                   and m['cal_overflow'] <= 0 and d['cal_overflow'] <= 0
                   and m['cal_weeks'] >= 7 and m['cal_cells'] > 40)
    with open(os.path.join(ROOT, 'verify-report.json'), 'w', encoding='utf-8') as f:
        json.dump(rep, f, ensure_ascii=False, indent=1)
    print(json.dumps({k: rep[k] for k in ('at', 'consoleErrors', 'pageErrors', 'overflow390', 'overflow1280', 'pass')}, ensure_ascii=False))
    for side in ('mobile', 'desktop'):
        v = rep['views'][side]
        print(side, {k: v[k] for k in v if k not in ('console_errors', 'page_errors')})
        if v['console_errors']:
            print('  console:', v['console_errors'][:5])
        if v['page_errors']:
            print('  pageerror:', v['page_errors'][:5])


if __name__ == '__main__':
    main()
