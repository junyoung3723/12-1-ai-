from playwright.sync_api import sync_playwright
T = '/workspace/work/12-1-ai-/artifacts/exam2-full-1019-1201-app.html'
url = 'file://' + T
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR', device_scale_factor=2)
    p = ctx.new_page(); errs = []; perrs = []
    p.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    p.on('pageerror', lambda e: perrs.append(str(e)))
    p.goto(url + '#/mock', wait_until='load'); p.wait_for_timeout(500)
    p.click('[data-mock-start="ALL"]'); p.wait_for_timeout(600)
    print('ALL omr', p.eval_on_selector_all('.omr-b', 'n=>n.length'))
    for i in range(60):
        if not p.query_selector('.mock-q'):
            break
        p.click('.mock-q .opt[data-mock-opt="0"]'); p.wait_for_timeout(8)
        if p.query_selector('[data-mock-nav="next"]'):
            p.click('[data-mock-nav="next"]'); p.wait_for_timeout(8)
    if p.query_selector('[data-mock-submit]'):
        p.click('[data-mock-submit]'); p.wait_for_timeout(600)
    print('result', p.text_content('.mr-score').replace('\n', ' ') if p.query_selector('.mr-score') else 'NO RESULT')
    print('wrong rows', p.eval_on_selector_all('.mr-row.no', 'n=>n.length'))
    p.screenshot(path='/workspace/downloads/exam2_v7_mobile_result.png', full_page=False)
    if p.query_selector('[data-mock-retry-wrong]'):
        p.click('[data-mock-retry-wrong]'); p.wait_for_timeout(500)
        print('retry title', p.text_content('.mt-l b'))
    p.goto(url + '#/mock', wait_until='load'); p.wait_for_timeout(300)
    p.click('[data-act="theme"]'); p.wait_for_timeout(400)
    p.click('[data-mock-start="미적분Ⅰ"]'); p.wait_for_timeout(400)
    print('dark overflow', p.evaluate('()=>document.documentElement.scrollWidth-window.innerWidth'))
    p.screenshot(path='/workspace/downloads/exam2_v7_mobile_dark.png', full_page=False)
    print('console', errs, 'pageerrors', perrs)
    ctx.close(); b.close()
