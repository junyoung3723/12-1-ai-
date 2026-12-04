from playwright.sync_api import sync_playwright
import sys
url = sys.argv[1] if len(sys.argv) > 1 else 'file:///workspace/work-12-1-ai/artifacts/exam2-full-1019-1201-app.html'
tag = sys.argv[2] if len(sys.argv) > 2 else 'local'
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox'])
    for w, h in ((390, 844), (360, 780), (1280, 900)):
        p = b.new_page(viewport={'width': w, 'height': h})
        p.goto(url, wait_until='load'); p.evaluate("localStorage.clear()")
        p.goto(url, wait_until='load'); p.wait_for_timeout(1200)
        p.click('.skindd > summary'); p.wait_for_timeout(300)
        r = p.evaluate("""() => {
          const m=document.querySelector('.skinmenu'); const r=m.getBoundingClientRect();
          const opts=[...m.querySelectorAll('[data-set-skin]')].map(o=>{const b=o.getBoundingClientRect();return {k:o.getAttribute('data-set-skin'),l:Math.round(b.left),r:Math.round(b.right)};});
          return {rect:{t:Math.round(r.top),b:Math.round(r.bottom),l:Math.round(r.left),r:Math.round(r.right)}, vh:innerHeight, vw:innerWidth, opts};
        }""")
        print(w, tag, r)
        if w == 390:
            p.screenshot(path='/workspace/downloads/_pr73/menu_fixed_%s.png' % tag)
        p.close()
    b.close()
