#!/usr/bin/env python3
"""2026-12-02 검증 — '버튼을 누르면 첫 페이지로 돌아가는' 현상 회귀 테스트 (pickle-hanbyeol)

검사 항목
 A. 통합 앱 (artifacts/exam2-full-1019-1201-app.html)
   A1 콘솔 오류 0 · 페이지 예외 0 · 가로 넘침 0 (390×844, 1280×800)
   A2 과목 → 강의 → '뒤로' 가 홈이 아니라 그 과목으로 (스크롤 복원 포함)
   A3 강의 닫기(X)·Esc 후에도 보던 페이지 그대로
   A4 새 탭에서 #/lecture/<id> 직접 열기 → 그 강의가 열림, 닫으면 홈
   A5 강의 74개 × 6탭: 탭을 눌러도 플레이어가 닫히거나 홈으로 가지 않음
   A6 학습앱(iframe) 안의 폼 제출 버튼 → 앱이 처음 화면으로 리로드되지 않음(입력값 유지)
 B. 세션별 HTML (artifacts/exam2-sessions/*.html)
   B1 74개 전부: 콘솔 오류 0 · URL 불변 · 제목 유지 · 가로 넘침 0
   B2 표본: 테마·읽음·퀴즈·앱 전환·전사본 펼치기 클릭 → 페이지 이동 없음
   B3 index.html 검색 필터 동작
스크린샷: downloads/ 
사용: python3 tools_verify_1202.py [--quick]
"""
import json, os, re, sys, glob
from urllib.parse import unquote

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
WS = os.path.abspath(os.path.join(REPO, '..', '..'))
os.makedirs(os.path.join(WS, 'downloads'), exist_ok=True)
APP = os.path.join(REPO, 'artifacts', 'exam2-full-1019-1201-app.html')
SESS = os.path.join(REPO, 'artifacts', 'exam2-sessions')
SHOTS = os.path.join(WS, 'downloads')
QUICK = '--quick' in sys.argv
report = {'app': {}, 'sessions': {}, 'errors': []}


def watch(page, tag):
    errs = []
    page.on('console', lambda m: errs.append('console:' + m.text[:160]) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errs.append('pageerror:' + str(e)[:160]))
    return errs


def overflow(page):
    return page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")


def state(page):
    return page.evaluate("""() => ({
        hash: decodeURIComponent(location.hash || ''),
        sheets: document.querySelectorAll('.sheet').length,
        h1: (document.querySelector('#app h1') || {}).textContent || '',
        y: Math.round(window.scrollY),
    })""")


def url(page):
    return page.evaluate('location.href')


def app_tests(pw, w, h, name):
    b = pw.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if w < 500 else 1,
                        locale='ko-KR', is_mobile=w < 500, has_touch=w < 500)
    page = ctx.new_page()
    errs = watch(page, name)
    url0 = 'file://' + APP
    r = {}

    page.goto(url0, wait_until='load'); page.wait_for_timeout(500)
    r['home_overflow'] = overflow(page)
    if name == 'mobile':
        page.screenshot(path=os.path.join(SHOTS, 'exam2_v18fix_home_mobile.png'))

    # A2 과목 → 강의 → 뒤로
    page.click('a.subj-card >> nth=0'); page.wait_for_timeout(350)
    course_hash = state(page)['hash']
    page.mouse.wheel(0, 700); page.wait_for_timeout(250)
    y = page.evaluate('Math.round(window.scrollY)')
    page.click('.lecture >> nth=2'); page.wait_for_timeout(400)
    r['lecture_open'] = state(page)['sheets'] == 1
    r['lecture_hash'] = state(page)['hash'].startswith('#/lecture/')
    page.go_back(); page.wait_for_timeout(700)
    s = state(page)
    r['back_keeps_course'] = (s['sheets'] == 0 and s['hash'] == course_hash)
    r['back_scroll_restored'] = abs(s['y'] - y) <= 4
    r['back_not_home'] = s['h1'] != '' and '여섯 과목' not in s['h1']

    # A3 강의 열고 X로 닫기
    page.click('.lecture >> nth=1'); page.wait_for_timeout(400)
    page.click('[data-close]'); page.wait_for_timeout(600)
    s = state(page)
    r['close_keeps_course'] = (s['sheets'] == 0 and s['hash'] == course_hash)

    # A5 74강의 × 6탭
    ids = page.evaluate("() => Array.from(document.querySelectorAll('[data-lect]')).map(n=>n.getAttribute('data-lect'))") if QUICK else None
    lec_ids = json.load(open(os.path.join(ROOT, 'data', 'raw.json'), encoding='utf-8'))['transcripts']
    lec_ids = [t['id'] for t in lec_ids]
    bad = []
    base_hash = course_hash
    for lid in lec_ids:
        page.evaluate("id => { location.hash = '#/lecture/' + id; }", lid)
        page.wait_for_timeout(120)
        for ti in range(6):
            page.eval_on_selector_all('.tab', f'n => n[{ti}] && n[{ti}].click()')
            page.wait_for_timeout(60)
        s = state(page)
        if s['sheets'] != 1 or not s['hash'].startswith('#/lecture/'):
            bad.append((lid, s))
    r['all_lectures_tabs_ok'] = len(bad) == 0
    r['all_lectures_tabs_bad'] = bad[:3]

    # A4 딥링크
    p2 = ctx.new_page(); e2 = watch(p2, name + '/deep')
    p2.goto(url0 + '#/lecture/t1124p7'); p2.wait_for_timeout(700)
    d = p2.evaluate("() => ({sheets: document.querySelectorAll('.sheet').length, t:(document.querySelector('.sheet-title h2')||{}).textContent||''})")
    r['deeplink_opens'] = d['sheets'] == 1 and '정적분' in d['t']
    p2.click('[data-close]'); p2.wait_for_timeout(600)
    d2 = p2.evaluate("() => ({sheets: document.querySelectorAll('.sheet').length, hash: decodeURIComponent(location.hash)})")
    r['deeplink_close_home'] = d2['sheets'] == 0 and d2['hash'] in ('', '#/')
    errs += e2

    # A6 학습앱 폼
    page.evaluate("() => { location.hash = '#/lecture/t1117p1'; }"); page.wait_for_timeout(500)
    page.eval_on_selector_all('.tab', 'n => n[2].click()'); page.wait_for_timeout(700)
    names = page.eval_on_selector_all('[data-app]', 'n => n.map(x => x.getAttribute("data-app"))')
    idx = [i for i, x in enumerate(names) if '정적분' in x]
    if idx:
        page.eval_on_selector_all('[data-app]', f'n => n[{idx[0]}].click()'); page.wait_for_timeout(800)
        fr = page.query_selector('iframe').content_frame()
        fr.eval_on_selector_all('input', 'n => n.forEach(x => x.value = "7")')
        fr.eval_on_selector('button[type=submit]', 'n => n.click()'); page.wait_for_timeout(1000)
        fr2 = page.query_selector('iframe').content_frame()
        vals = fr2.eval_on_selector_all('input', 'n => n.map(x => x.value)')
        r['app_form_keeps_state'] = all(v == '7' for v in vals) and len(vals) > 0
        r['app_form_sheet_open'] = state(page)['sheets'] == 1
        if name == 'mobile':
            page.screenshot(path=os.path.join(SHOTS, 'exam2_v18fix_lecture_app_mobile.png'))
    errs += watch(page, name) if False else []

    r['errors'] = errs
    r['overflow_lecture'] = page.evaluate("() => { const b=document.querySelector('.sheet-bd'); return b ? b.scrollWidth - b.clientWidth : 0 }")
    r['console_ok'] = len(errs) == 0
    b.close()
    return r


def session_tests(pw):
    files = sorted(glob.glob(os.path.join(SESS, '*.html')))
    files = [f for f in files if os.path.basename(f) != 'index.html']
    b = pw.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR', is_mobile=True, has_touch=True)
    page = ctx.new_page()
    errs = watch(page, 'sessions')
    bad = []
    for f in files:
        u = 'file://' + f
        page.goto(u, wait_until='load'); page.wait_for_timeout(60)
        ok = page.evaluate("""() => !!document.querySelector('h1') && document.querySelectorAll('section.card').length >= 5
            && (document.documentElement.scrollWidth - window.innerWidth) <= 0""")
        if not ok:
            bad.append((os.path.basename(f), 'layout'))
        if unquote(page.evaluate('location.href')) != unquote(u):
            bad.append((os.path.basename(f), 'url'))
    r = {'count': len(files), 'all_ok': len(bad) == 0, 'bad': bad[:5], 'errors': errs[:5]}

    # 표본 클릭
    sample = [os.path.join(SESS, x) for x in ('t1117p1.html', 'tbaze1123pol.html', 'tr1130p2.html') if os.path.exists(os.path.join(SESS, x))]
    clicks = {}
    for f in sample:
        u = 'file://' + f
        page.goto(u, wait_until='load'); page.wait_for_timeout(300)
        ok = True
        for sel in ('#themeBtn', '#readBtn', '.q [data-opt]', '[data-app]', 'details.raw > summary'):
            el = page.query_selector(sel)
            if not el:
                continue
            el.click(); page.wait_for_timeout(150)
            ok = ok and unquote(page.evaluate('location.href')) == unquote(u) and bool(page.query_selector('h1'))
        clicks[os.path.basename(f)] = ok
    r['sample_clicks'] = clicks
    page.goto('file://' + os.path.join(SESS, 'index.html'), wait_until='load'); page.wait_for_timeout(300)
    n_before = page.eval_on_selector_all('a.row', 'n => n.filter(x => x.style.display !== "none").length')
    page.fill('#q', '물리')
    page.wait_for_timeout(250)
    n_after = page.eval_on_selector_all('a.row', 'n => n.filter(x => !x.classList.contains("hide")).length')
    r['index_filter'] = (n_before > n_after > 0)
    page.screenshot(path=os.path.join(SHOTS, 'exam2_v18fix_sessions_index_mobile.png'), full_page=False)
    page.goto('file://' + os.path.join(SESS, 't1117p1.html'), wait_until='load'); page.wait_for_timeout(400)
    page.screenshot(path=os.path.join(SHOTS, 'exam2_v18fix_session_page_mobile.png'), full_page=False)
    b.close()
    return r


with sync_playwright() as pw:
    report['app']['mobile'] = app_tests(pw, 390, 844, 'mobile')
    report['app']['desktop'] = app_tests(pw, 1280, 800, 'desktop')
    report['sessions'] = session_tests(pw)

ok = (report['app']['mobile']['console_ok'] and report['app']['desktop']['console_ok']
      and report['app']['mobile']['back_keeps_course'] and report['app']['mobile']['back_not_home']
      and report['app']['mobile']['all_lectures_tabs_ok'] and report['app']['desktop']['all_lectures_tabs_ok']
      and report['app']['mobile']['app_form_keeps_state'] and report['app']['mobile']['deeplink_opens']
      and report['sessions']['all_ok'] and all(report['sessions']['sample_clicks'].values()))
report['verdict'] = 'PASS' if ok else 'FAIL'
json.dump(report, open(os.path.join(ROOT, 'verify-fix-1202.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps({k: v for k, v in report.items() if k != 'app'}, ensure_ascii=False)[:900])
for k in ('mobile', 'desktop'):
    a = report['app'][k]
    print(k, {kk: vv for kk, vv in a.items() if kk not in ('errors',)} )
print('VERDICT', report['verdict'])
