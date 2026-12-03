from playwright.sync_api import sync_playwright
T='/workspace/work/12-1-ai-/artifacts/exam2-full-1019-1201-app.html'
url='file://'+T
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844},locale='ko-KR',device_scale_factor=1)
    p=ctx.new_page()
    p.goto(url+'#/mock',wait_until='load'); p.wait_for_timeout(300)
    p.click('[data-mock-start="정치"]'); p.wait_for_timeout(300)
    for i in range(20):
        if not p.query_selector('.mock-q'): break
        p.click('.mock-q .opt[data-mock-opt="1"]'); p.wait_for_timeout(5)
        if p.query_selector('[data-mock-nav="next"]'): p.click('[data-mock-nav="next"]'); p.wait_for_timeout(5)
    if p.query_selector('[data-mock-submit]'): p.click('[data-mock-submit]')
    p.wait_for_timeout(900)
    el=p.query_selector('.mock-result-head')
    el.screenshot(path='/workspace/downloads/_head.png')
    p.evaluate("()=>{const h=document.querySelector('.mock-result-head'); window.scrollTo(0, h.getBoundingClientRect().top+window.scrollY-70)}")
    p.wait_for_timeout(400)
    p.screenshot(path='/workspace/downloads/_viewport.png')
    print(p.evaluate("()=>{const n=document.querySelector('.mr-score');const r=n.getBoundingClientRect();return [r.top,r.left,r.width,r.height, getComputedStyle(n).fontSize, n.innerText]}"))
    ctx.close(); b.close()
