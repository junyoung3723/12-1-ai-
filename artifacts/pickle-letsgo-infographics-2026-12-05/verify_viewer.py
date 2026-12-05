import json, sys, os
from playwright.sync_api import sync_playwright
P = sys.argv[1]; AXE = open(os.environ.get('AXE_JS', 'axe.min.js')).read()
out = {}
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, vp in [('mobile', {'width':390,'height':844}), ('desktop', {'width':1280,'height':900})]:
        pg = b.new_page(viewport=vp)
        logs = []
        pg.on('console', lambda m: logs.append((m.type, m.text)) if m.type in ('error','warning') else None)
        pg.on('pageerror', lambda e: logs.append(('pageerror', str(e))))
        pg.goto('file://' + P); pg.wait_for_timeout(300)
        res = {'subjects': []}
        tabs = pg.query_selector_all('#tabs button')
        for i in range(len(tabs)):
            pg.query_selector_all('#tabs button')[i].click(); pg.wait_for_timeout(150)
            ov = pg.evaluate("""() => { const W = document.documentElement.clientWidth; let n=0; const bad=[];
              document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.right > W + 1 && r.width>0) { n++; if (bad.length<5) bad.push(e.className||e.tagName);} });
              return {scrollW: document.documentElement.scrollWidth, W, n, bad}; }""")
            pg.add_script_tag(content=AXE)
            ax = pg.evaluate("async () => { const r = await axe.run(document, {runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}); return r.violations.map(v => ({id:v.id, n:v.nodes.length, t:v.nodes[0].target})); }")
            sec = pg.eval_on_selector_all('section.app', 'e => e.length')
            cards = pg.eval_on_selector_all('section.app article.card', 'e => e.length')
            res['subjects'].append({'tab': tabs[i].inner_text(), 'apps': sec, 'cards': cards, 'overflow': ov, 'axe': ax})
        pg.query_selector_all('#tabs button')[1].click(); pg.fill('#q', '광전효과'); pg.wait_for_timeout(100)
        res['search_hits'] = pg.eval_on_selector_all('section.app', 'e => e.length')
        pg.screenshot(path=f'shot_{name}.png')
        res['console'] = logs
        out[name] = res
    b.close()
print(json.dumps(out, ensure_ascii=False, indent=1))
