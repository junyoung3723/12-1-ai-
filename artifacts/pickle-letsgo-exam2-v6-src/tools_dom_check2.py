from playwright.sync_api import sync_playwright
T='/workspace/work/12-1-ai-/artifacts/exam2-full-1019-1201-app.html'
url='file://'+T
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844},locale='ko-KR')
    p=ctx.new_page()
    p.goto(url+'#/mock',wait_until='load'); p.wait_for_timeout(300)
    p.click('[data-mock-start="정치"]'); p.wait_for_timeout(300)
    print('after start scrollY', p.evaluate('()=>window.scrollY'), 'host', p.evaluate("()=>{const h=document.querySelector('#mockHost');const r=h.getBoundingClientRect();return [r.top, r.height]}"))
    for i in range(20):
        if not p.query_selector('.mock-q'): break
        p.click('.mock-q .opt[data-mock-opt="1"]'); p.wait_for_timeout(5)
        if p.query_selector('[data-mock-nav="next"]'): p.click('[data-mock-nav="next"]'); p.wait_for_timeout(5)
    print('before submit scrollY', p.evaluate('()=>window.scrollY'))
    if p.query_selector('[data-mock-submit]'): p.click('[data-mock-submit]')
    p.wait_for_timeout(50)
    print('after submit scrollY', p.evaluate('()=>window.scrollY'), 'host top', p.evaluate("()=>document.querySelector('#mockHost').getBoundingClientRect().top"))
    p.wait_for_timeout(600)
    print('later scrollY', p.evaluate('()=>window.scrollY'), 'score top', p.evaluate("()=>document.querySelector('.mr-score').getBoundingClientRect().top"))
    ctx.close(); b.close()
