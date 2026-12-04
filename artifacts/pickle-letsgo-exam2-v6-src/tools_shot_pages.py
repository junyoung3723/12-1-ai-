import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.abspath(__file__))
T = 'file://' + os.path.join(ROOT, '..', 'exam2-full-1019-1201-app.html')
OUT = '/workspace/downloads/_now'
os.makedirs(OUT, exist_ok=True)
PAGES = [('', 'home'), ('#/d3', 'd3'), ('#/lecture/h20261019kor', 'lec'), ('#/hub', 'hub'), ('#/tools', 'tools'), ('#/mock', 'mock'), ('#/comments', 'cm'), ('#/course/물리학Ⅰ', 'course')]
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox'])
    for theme in ('dark', 'light'):
        for w, h, tag, dpr in [(1280, 900, 'd', 1), (390, 844, 'm', 2)]:
            ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dpr, locale='ko-KR')
            p = ctx.new_page()
            p.goto(T, wait_until='load')
            p.evaluate("t=>{localStorage.setItem('v6.theme',JSON.stringify(t));}", theme)
            for frag, name in PAGES:
                p.goto(T + frag, wait_until='load'); p.wait_for_timeout(700)
                p.screenshot(path=f'{OUT}/{theme}_{name}_{tag}.png')
            ctx.close()
    b.close()
print('done')
