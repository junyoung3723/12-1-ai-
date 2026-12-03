# -*- coding: utf-8 -*-
""" [pickle-hanbyeol] 2026-12-04 · v7 모의고사 UI 회귀 검사(로컬 파일, 390×844·1280×800)
- 7과목 카드 · 담당 3과목 20문항 OMR · 법과사회 40문항 OMR · 치트시트 7탭 · 콘솔/예외/가로 넘침
"""
from playwright.sync_api import sync_playwright

T = '/workspace/work/12-1-ai-/artifacts/exam2-full-1019-1201-app.html'
url = 'file://' + T
out = {}
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox'])
    for w, h, tag in [(390, 844, 'mobile'), (1280, 800, 'desktop')]:
        ctx = b.new_context(viewport={'width': w, 'height': h}, locale='ko-KR',
                            device_scale_factor=2 if w < 500 else 1)
        p = ctx.new_page()
        errs, perrs = [], []
        p.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        p.on('pageerror', lambda e: perrs.append(str(e)))
        p.goto(url + '#/mock', wait_until='load'); p.wait_for_timeout(800)
        r = {'cards': p.eval_on_selector_all('.mock-card', 'n=>n.length'),
             'overflow_mock': p.evaluate('()=>document.documentElement.scrollWidth-window.innerWidth')}
        for subj, want in [('독서와작문', 20), ('물리학Ⅰ', 20), ('생명과학', 20), ('법과사회', 40)]:
            p.goto(url + '#/mock', wait_until='load'); p.wait_for_timeout(300)
            p.click('[data-mock-start="%s"]' % subj); p.wait_for_timeout(500)
            r[subj] = {'omr': p.eval_on_selector_all('.omr-b', 'n=>n.length'),
                       'opts': p.eval_on_selector_all('.mock-q .opt', 'n=>n.length'),
                       'title': (p.text_content('#mockTitle') or '')[:40]}
            # 정답 하나 골라 채점까지
            p.click('.mock-q .opt[data-mock-opt="0"]'); p.wait_for_timeout(60)
            if p.query_selector('[data-mock-submit]'):
                p.click('[data-mock-submit]'); p.wait_for_timeout(400)
            r[subj]['result'] = bool(p.query_selector('.mock-result, [data-mock-retry-wrong]'))
            assert r[subj]['omr'] == want, (subj, r[subj])
        p.goto(url + '#/cheat', wait_until='load'); p.wait_for_timeout(500)
        r['cheat_tabs'] = p.eval_on_selector_all('[data-cheat-subj]', 'n=>n.length')
        tabs = {}
        for subj in ['독서와작문', '물리학Ⅰ', '생명과학']:
            p.click('[data-cheat-subj="%s"]' % subj); p.wait_for_timeout(300)
            tabs[subj] = p.eval_on_selector_all('.pl-card', 'n=>n.length')
        r['cheat_cards'] = tabs
        r['overflow_cheat'] = p.evaluate('()=>document.documentElement.scrollWidth-window.innerWidth')
        r['console'] = [e for e in errs if 'githack' not in e][:3]
        r['pageerrors'] = perrs[:3]
        p.goto(url + '#/', wait_until='load'); p.wait_for_timeout(400)
        p.screenshot(path='/workspace/exports/v7-hanbyeol-%s-home.png' % tag)
        p.goto(url + '#/mock', wait_until='load'); p.wait_for_timeout(400)
        p.screenshot(path='/workspace/exports/v7-hanbyeol-%s-mock.png' % tag)
        out[tag] = r
        ctx.close()
    b.close()
print(out)
