#!/usr/bin/env python3
"""[구버전 — 2026-12-03부로 쓰지 않음] 세션 링크 · AI 해설 검증 (미러 주소 시절)
2026-12-03 이후 웹 링크는 deed.page 딥링크로 바뀌었습니다. tools_verify_deed_links_1203.py 를 쓰세요.

세션 링크 · AI 해설 검증 — Playwright Chromium (390×844 · 1280×800)

확인:
 - 통합 앱: 콘솔/페이지 오류 0, 가로 넘침 0, AI 해설 탭 74개 회차, 웹 링크 탭, #/links 74행
 - 세션별 HTML: AI 해설 섹션·웹 주소 섹션 표시, 오류 0, 넘침 0
 - 세션 링크 HTTP 200 (raw.githack 미러)
 - 스크린샷: downloads/exam2_links_ai_{mobile,desktop}{,_ai,_links}.png 등
사용: python3 verify_links_ai.py
"""
import json, os, sys, datetime, urllib.request, urllib.parse
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
WS = os.path.abspath(os.path.join(REPO, '..', '..'))
APP = os.path.join(REPO, 'artifacts', 'exam2-full-1019-1201-app.html')
SESS = os.path.join(REPO, 'artifacts', 'exam2-sessions')
OUT = os.path.join(WS, 'downloads')
MIRROR = 'https://raw.githack.com/junyoung3723/12-1-ai-/main/artifacts/exam2-sessions/'
REPORT = os.path.join(ROOT, 'verify-links-ai.json')


def shot(name):
    os.makedirs(OUT, exist_ok=True)
    return os.path.join(OUT, name)


def overflow(page):
    return page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")


def run(pw, w, h, tag):
    browser = pw.chromium.launch(args=['--no-sandbox'])
    ctx = browser.new_context(viewport={'width': w, 'height': h},
                              device_scale_factor=2 if w < 500 else 1, locale='ko-KR')
    page = ctx.new_page()
    errs, pageerrs = [], []
    page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: pageerrs.append(str(e)))
    url = 'file://' + os.path.abspath(APP)
    r = {'tag': tag}

    # 홈
    page.goto(url, wait_until='load'); page.wait_for_timeout(700)
    r['home_overflow'] = overflow(page)
    r['home_ai_badge'] = page.eval_on_selector_all('.badge.ai', 'n => n.length')
    page.screenshot(path=shot(f'exam2_links_ai_{tag}_home.png'))

    # 강의 플레이어 — AI 해설 탭
    page.goto(url + '#/course/' + '%EB%AC%BC%EB%A6%AC%ED%95%99%E2%85%A0', wait_until='load')
    page.wait_for_timeout(500)
    page.eval_on_selector('.lecture', 'n => n.click()')
    page.wait_for_timeout(500)
    r['tabs'] = page.eval_on_selector_all('.tab', 'n => n.map(x => x.textContent.trim())')
    r['player_overflow'] = page.evaluate("() => {const b=document.querySelector('.sheet-bd');return b? Math.max(0,b.scrollWidth-b.clientWidth):0}")
    page.click('.tab:has-text("AI 해설")'); page.wait_for_timeout(400)
    r['ai_text_len'] = page.eval_on_selector('#plBody', 'n => n.innerText.length')
    r['ai_has_lead'] = page.eval_on_selector_all('.ai-lead', 'n => n.length')
    r['ai_has_points'] = page.eval_on_selector_all('#plBody .focus-list', 'n => n.length')
    r['ai_overflow'] = page.evaluate("() => {const b=document.querySelector('.sheet-bd');return b? Math.max(0,b.scrollWidth-b.clientWidth):0}")
    page.screenshot(path=shot(f'exam2_links_ai_{tag}_ai.png'))

    # 웹 링크 탭
    page.click('.tab:has-text("웹 링크")'); page.wait_for_timeout(400)
    r['web_urlboxes'] = page.eval_on_selector_all('.urlbox', 'n => n.length')
    r['web_url'] = page.eval_on_selector('.urlbox code', 'n => n.textContent') if page.query_selector('.urlbox code') else None
    r['web_copy_btn'] = page.eval_on_selector_all('[data-copyurl]', 'n => n.length')
    r['web_overflow'] = page.evaluate("() => {const b=document.querySelector('.sheet-bd');return b? Math.max(0,b.scrollWidth-b.clientWidth):0}")
    page.screenshot(path=shot(f'exam2_links_ai_{tag}_web.png'))
    page.eval_on_selector('.sheet [data-close]', 'n => n.click()')
    page.wait_for_timeout(300)

    # 세션 링크 페이지
    page.goto(url + '#/links', wait_until='load'); page.wait_for_timeout(600)
    r['links_rows'] = page.eval_on_selector_all('.lrow2', 'n => n.length')
    r['links_overflow'] = overflow(page)
    r['links_copy_all'] = page.eval_on_selector_all('#copyAllLinks', 'n => n.length')
    page.screenshot(path=shot(f'exam2_links_ai_{tag}_links.png'))

    # 다크 모드
    page.eval_on_selector('[data-act="theme"]', 'n => n.click()'); page.wait_for_timeout(400)
    r['dark_overflow'] = overflow(page)
    page.screenshot(path=shot(f'exam2_links_ai_{tag}_links_dark.png'))
    page.eval_on_selector('[data-act="theme"]', 'n => n.click()'); page.wait_for_timeout(200);

    # 세션별 HTML 페이지
    sp = 'file://' + os.path.join(SESS, 'h20261117p4kor.html')
    page.goto(sp, wait_until='load'); page.wait_for_timeout(500)
    r['sess_ai_section'] = page.eval_on_selector_all('#ai', 'n => n.length')
    r['sess_ai_len'] = page.eval_on_selector('#ai', 'n => n.innerText.length')
    r['sess_web_section'] = page.eval_on_selector_all('#web', 'n => n.length')
    r['sess_web_code'] = page.eval_on_selector('#web code', 'n => n.textContent') if page.query_selector('#web code') else None
    r['sess_overflow'] = overflow(page)
    r['sess_sections'] = page.eval_on_selector_all('section.card > h2', 'n => n.map(x => x.innerText.replace(/\\s+/g," ").trim())')
    page.screenshot(path=shot(f'exam2_links_ai_{tag}_session.png'), full_page=False)
    page.eval_on_selector('#ai', 'n => n.scrollIntoView()'); page.wait_for_timeout(300)
    page.screenshot(path=shot(f'exam2_links_ai_{tag}_session_ai.png'))

    # 세션 목록 페이지
    page.goto('file://' + os.path.join(SESS, 'index.html'), wait_until='load'); page.wait_for_timeout(400)
    r['index_rows'] = page.eval_on_selector_all('a.row', 'n => n.length')
    r['index_ai_marks'] = page.eval_on_selector_all('em.ai', 'n => n.length')
    r['index_overflow'] = overflow(page)

    r['consoleErrors'] = len(errs)
    r['pageErrors'] = len(pageerrs)
    r['consoleSample'] = errs[:5]
    r['pageErrorSample'] = pageerrs[:5]
    browser.close()
    return r


def sweep(pw, ids, tag):
    """세션 HTML 74개 전수 — 콘솔 오류·가로 넘침·AI 섹션 유무."""
    browser = pw.chromium.launch(args=['--no-sandbox'])
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR')
    page = ctx.new_page()
    errs = []
    page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    fails = []
    for i in ids:
        before = len(errs)
        page.goto('file://' + os.path.join(SESS, i + '.html'), wait_until='load')
        page.wait_for_timeout(60)
        ov = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
        ai = page.eval_on_selector_all('#ai', 'n => n.length')
        web = page.eval_on_selector_all('#web', 'n => n.length')
        if ov > 0 or ai != 1 or web != 1 or len(errs) > before:
            fails.append({'id': i, 'overflow': ov, 'ai': ai, 'web': web, 'err': errs[before:before + 1]})
    browser.close()
    return len(ids), fails


def http_check(ids):
    ok, bad = 0, []
    for i in ids:
        u = MIRROR + urllib.parse.quote(i) + '.html'
        try:
            req = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=30) as f:
                ct = f.headers.get('content-type', '')
                body = f.read(400)
                if f.status == 200 and 'text/html' in ct and b'<!DOCTYPE html' in body:
                    ok += 1
                else:
                    bad.append((i, f.status, ct))
        except Exception as e:
            bad.append((i, 'ERR', str(e)[:80]))
    return ok, bad


def main():
    ids = sorted(f[:-5] for f in os.listdir(SESS) if f.endswith('.html') and f != 'index.html')
    with sync_playwright() as pw:
        m = run(pw, 390, 844, 'mobile')
        d = run(pw, 1280, 800, 'desktop')
        swept, sweep_fails = sweep(pw, ids, 'mobile')
    ok, bad = http_check(ids)
    rep = {
        'at': datetime.datetime.now().isoformat(timespec='seconds'),
        'sessions': len(ids), 'httpOk': ok, 'httpBad': bad[:10],
        'mobile': m, 'desktop': d,
        'consoleErrors': m['consoleErrors'] + d['consoleErrors'],
        'pageErrors': m['pageErrors'] + d['pageErrors'],
        'overflow390': max(m['home_overflow'], m['links_overflow'], m['sess_overflow']),
        'overflow1280': max(d['home_overflow'], d['links_overflow'], d['sess_overflow']),
        'aiTabs': m['ai_text_len'] > 500 and d['ai_text_len'] > 500,
        'links74': m['links_rows'] == len(ids) and d['links_rows'] == len(ids),
        'httpAll': ok == len(ids),
        'sweep': {'pages': swept, 'fails': sweep_fails[:5], 'failCount': len(sweep_fails)},
    }
    rep['pass'] = (rep['consoleErrors'] == 0 and rep['pageErrors'] == 0 and rep['overflow390'] <= 0
                   and rep['overflow1280'] <= 0 and rep['aiTabs'] and rep['links74'] and rep['httpAll']
                   and not sweep_fails)
    json.dump(rep, open(REPORT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(json.dumps({k: rep[k] for k in ('at', 'sessions', 'httpOk', 'consoleErrors', 'pageErrors',
                                          'overflow390', 'overflow1280', 'aiTabs', 'links74', 'httpAll',
                                          'sweep', 'pass')},
                     ensure_ascii=False))
    print('mobile:', json.dumps({k: m[k] for k in ('tabs', 'ai_text_len', 'web_url', 'links_rows', 'sess_sections')}, ensure_ascii=False))
    print('desktop:', json.dumps({k: d[k] for k in ('tabs', 'ai_text_len', 'web_url', 'links_rows')}, ensure_ascii=False))


if __name__ == '__main__':
    import urllib.parse  # noqa: F401  (http_check uses it)
    main()
