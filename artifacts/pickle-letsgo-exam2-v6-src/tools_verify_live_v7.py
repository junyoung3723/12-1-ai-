from playwright.sync_api import sync_playwright
BASE = 'https://exam2-1019-1201.deed.page/'
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox'])
    for w, h, tag in [(390, 844, 'mobile'), (1280, 800, 'desktop')]:
        ctx = b.new_context(viewport={'width': w, 'height': h}, locale='ko-KR',
                            device_scale_factor=2 if w < 500 else 1)
        p = ctx.new_page(); errs = []; perrs = []
        p.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        p.on('pageerror', lambda e: perrs.append(str(e)))
        p.goto(BASE, wait_until='load'); p.wait_for_timeout(1200)
        print(tag, 'title', p.title())
        print(tag, 'overflow home', p.evaluate('()=>document.documentElement.scrollWidth-window.innerWidth'))
        p.goto(BASE + '#/mock', wait_until='load'); p.wait_for_timeout(900)
        print(tag, 'cards', p.eval_on_selector_all('.mock-card', 'n=>n.length'), 'overflow', p.evaluate('()=>document.documentElement.scrollWidth-window.innerWidth'))
        p.click('[data-mock-start="법과사회"]'); p.wait_for_timeout(700)
        print(tag, 'law omr', p.eval_on_selector_all('.omr-b', 'n=>n.length'), 'opt', p.eval_on_selector_all('.mock-q .opt', 'n=>n.length'))
        p.screenshot(path='/workspace/downloads/exam2_v7_live_%s_mock.png' % tag)
        p.goto(BASE + '#/cheat', wait_until='load'); p.wait_for_timeout(700)
        p.click('[data-cheat-subj="법과사회"]'); p.wait_for_timeout(500)
        print(tag, 'cheat law', p.text_content('.sec-hd h2'), 'cards', p.eval_on_selector_all('.pl-card', 'n=>n.length'))
        p.screenshot(path='/workspace/downloads/exam2_v7_live_%s_cheat.png' % tag)
        p.goto(BASE + '#/', wait_until='load'); p.wait_for_timeout(600)
        p.screenshot(path='/workspace/downloads/exam2_v7_live_%s_home.png' % tag)
        print(tag, 'console', errs[:3], 'pageerrors', perrs[:3])
        ctx.close()
    b.close()
