import asyncio, os, sys
from playwright.async_api import async_playwright
HTML = '/workspace/work/12-1-ai-/artifacts/pickle-hanbyeol-exam2-integrated-pro.html'


async def run():
    errs = []; logs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await (await b.new_context(viewport={'width': 390, 'height': 844})).new_page()
        pg.on('console', lambda m: logs.append(m.type + ': ' + m.text))
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file://' + HTML); await pg.wait_for_timeout(900)
        print('pageerrors', errs)
        print('console', logs[:20])
        print('feats', await pg.locator('#v-home .feat').count())
        print('gauge', await pg.evaluate("document.getElementById('progMini').textContent"))
        await pg.click('.tab[data-v="search"]')
        await pg.fill('#searchInput', '정족수'); await pg.wait_for_timeout(500)
        print('results', await pg.locator('#searchRes .res').count())
        print('meta', await pg.inner_text('#searchMeta'))
        await pg.locator('#searchRes .res').first.click(); await pg.wait_for_timeout(600)
        print('after click overlay', await pg.evaluate("document.getElementById('overlay').classList.contains('on')"),
              'sheet', await pg.evaluate("document.getElementById('sheet').classList.contains('on')"))
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        await pg.evaluate("openRaw('t1116p1')"); await pg.wait_for_timeout(400)
        print('raw len', await pg.evaluate("document.querySelector('.rawview').textContent.length"))
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        await pg.evaluate("openApp('a1116_p3_정치_국회권력분립')"); await pg.wait_for_timeout(900)
        print('iframe srcdoc', await pg.evaluate("document.getElementById('appFrame').srcdoc.length"))
        print('iframe doc title', await pg.evaluate("(()=>{const d=document.getElementById('appFrame').contentDocument; return d? d.title : 'none'})()"))
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        for f in ['openProgress', 'openCompare', 'openCheat', 'openPlanner', 'openEssay', 'openMemo', 'openBookmarks']:
            await pg.evaluate(f + '()'); await pg.wait_for_timeout(250)
            print(f, 'ok', len(await pg.inner_text('#ovBody')))
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(120)
        print('pageerrors2', errs)
        print('console2', [l for l in logs if l.startswith('error')])
        await b.close()

asyncio.run(run())
