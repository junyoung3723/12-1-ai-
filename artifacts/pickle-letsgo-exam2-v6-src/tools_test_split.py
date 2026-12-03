from playwright.sync_api import sync_playwright
T = 'file:///workspace/deploy/exam2_full/site/index.html'
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR')
    p = ctx.new_page(); errs = []; perrs = []
    p.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    p.on('pageerror', lambda e: perrs.append(str(e)))
    p.goto(T, wait_until='load'); p.wait_for_timeout(800)
    print('title', p.title())
    print('home lectures text', p.inner_text('h1')[:40].replace('\n', ' '))
    p.goto(T + '#/mock', wait_until='load'); p.wait_for_timeout(600)
    print('mock cards', p.eval_on_selector_all('.mock-card', 'n=>n.length'), 'overflow', p.evaluate('()=>document.documentElement.scrollWidth-window.innerWidth'))
    p.click('[data-mock-start="법과사회"]'); p.wait_for_timeout(400)
    print('law omr', p.eval_on_selector_all('.omr-b', 'n=>n.length'))
    p.goto(T + '#/cheat', wait_until='load'); p.wait_for_timeout(400)
    print('cheat tabs', p.eval_on_selector_all('.cheat-tabs .chip', 'n=>n.length'))
    p.goto(T + '#/course/' + '%EB%B2%95%EA%B3%BC%EC%82%AC%ED%9A%8C', wait_until='load'); p.wait_for_timeout(500)
    print('law lectures', p.eval_on_selector_all('.lecture', 'n=>n.length'))
    print('console', errs[:3], 'pageerrors', perrs[:3])
    ctx.close(); b.close()
