#!/usr/bin/env python3
"""클릭 이동·읽음 표시·탭 전환 검증 (단일본/라이브 공용). 사용: python3 tools_click_verify.py [url|file]"""
import json, os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.abspath(__file__))
T = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '..', 'exam2-full-1019-1201-app.html')
T = T if T.startswith('http') else 'file://' + os.path.abspath(T)
OUT = json.dumps
res = {}


def run(pw, w, h, tag):
    b = pw.chromium.launch(args=['--no-sandbox'])
    c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, locale='ko-KR')
    p = c.new_page()
    errs, perrs = [], []
    p.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    p.on('pageerror', lambda e: perrs.append(str(e)))
    r = {'view': tag}
    p.goto(T, wait_until='load'); p.wait_for_timeout(900)
    r['overflow'] = p.evaluate('document.documentElement.scrollWidth - window.innerWidth')
    r['root_attrs'] = p.evaluate("""() => ({read: document.documentElement.getAttribute('data-read'), pref: document.documentElement.getAttribute('data-read-pref')})""")

    # 1) 홈 D-2 CTA → #/d3
    p.click('.brief-actions a[href="#/d3"], .brief .btn-pri')
    p.wait_for_timeout(500)
    r['d3_hash'] = p.evaluate('location.hash')
    r['d3_plan_days'] = p.eval_on_selector_all('.d3cols .d3day', 'n=>n.length')

    # 2) 플랜 체크박스
    cb = p.query_selector('.d3cols .d3task input[type=checkbox]')
    if cb:
        before = p.evaluate("() => !!JSON.parse(localStorage.getItem('v6.d3plan')||'{}') && Object.keys(JSON.parse(localStorage.getItem('v6.d3plan')||'{}')).length")
        cb.click(); p.wait_for_timeout(300)
        after = p.evaluate("() => Object.keys(JSON.parse(localStorage.getItem('v6.d3plan')||'{}')).length")
        r['plan_saved'] = (before, after)
        cb.click(); p.wait_for_timeout(200)

    # 3) D-2 플랜 '열기' 링크(있으면) → 강의/코멘트 이동
    p.goto(T, wait_until='load'); p.wait_for_timeout(600)
    # 4) 네비 탭 이동
    if w >= 860:
        p.click('.nav a[href="#/courses"]')
    else:
        p.click('.tabbar a[href="#/courses"]')
    p.wait_for_timeout(500)
    r['nav_hash'] = p.evaluate('location.hash')
    r['courses_cards'] = p.eval_on_selector_all('.subj-card', 'n=>n.length')
    r['courses_lectures'] = p.eval_on_selector_all('.lecture', 'n=>n.length')
    r['courses_chapters'] = p.eval_on_selector_all('.chapter', 'n=>n.length')

    # 5) 홈의 과목 카드 클릭 → 강의실
    p.goto(T, wait_until='load'); p.wait_for_timeout(600)
    p.click('.subj-card'); p.wait_for_timeout(500)
    r['subj_hash'] = p.evaluate('location.hash')
    r['lectures'] = p.eval_on_selector_all('.lecture', 'n=>n.length')

    # 6) 강의 카드 클릭 → 플레이어
    p.click('.lecture'); p.wait_for_timeout(600)
    r['player_open'] = bool(p.query_selector('.sheet-in'))
    r['player_hash'] = p.evaluate('location.hash')
    r['read_pref_attr'] = p.evaluate("() => document.documentElement.getAttribute('data-read-pref')")

    # 7) 탭 이동 (AI 해설)
    p.click('.tab[data-tab="ai"]'); p.wait_for_timeout(500)
    r['tab_on'] = p.eval_on_selector('.tab.on', 'n=>n.textContent.trim()')
    r['ai_body'] = bool(p.query_selector('.ai-body, .pl-card'))

    # 8) 읽음 표시 버튼
    btn = p.query_selector('button[data-read]')
    r['read_btn_before'] = btn.inner_text().strip() if btn else None
    if btn:
        btn.click(); p.wait_for_timeout(400)
        r['read_btn_after'] = p.eval_on_selector('button[data-read]', 'n=>n.textContent.trim()')
        r['read_saved'] = p.evaluate("() => (JSON.parse(localStorage.getItem('v6.read')||'[]')).length")
        p.eval_on_selector('button[data-read]', 'n=>n.click()'); p.wait_for_timeout(200)

    # 9) 닫기 → 이전 화면
    p.click('[data-close]'); p.wait_for_timeout(500)
    r['closed'] = not p.query_selector('.sheet-in')

    # 10) 홈 버튼(브랜드)
    p.click('.brand'); p.wait_for_timeout(500)
    r['home_hash'] = p.evaluate('location.hash')
    r['overflow_end'] = p.evaluate('document.documentElement.scrollWidth - window.innerWidth')
    r['console_errors'] = errs
    r['page_errors'] = perrs
    c.close(); b.close()
    return r


with sync_playwright() as pw:
    out = [run(pw, 1280, 900, 'desktop'), run(pw, 390, 844, 'mobile')]
print(json.dumps(out, ensure_ascii=False, indent=1))
