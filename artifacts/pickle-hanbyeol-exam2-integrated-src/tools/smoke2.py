import asyncio, os
from playwright.async_api import async_playwright
HTML='/workspace/work/12-1-ai-/artifacts/pickle-hanbyeol-exam2-integrated-pro.html'
SH='/workspace/work/12-1-ai-/exports/integrated-shots/extra'
async def main():
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await (await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2)).new_page()
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file://'+HTML); await pg.wait_for_timeout(700)
        # info tab
        await pg.click('.tab[data-v="info"]'); await pg.wait_for_timeout(400)
        print('verify panel:', (await pg.inner_text('#verifyBox'))[:220].replace('\n',' '))
        await pg.evaluate("document.getElementById('toast').classList.remove('on')")
        await pg.screenshot(path=os.path.join(SH,'08-info-390.png'))
        # point jump
        await pg.click('.tab[data-v="search"]')
        await pg.fill('#searchInput','정족수'); await pg.wait_for_timeout(450)
        pts = pg.locator('#searchRes .res[data-ty="포인트"]')
        print('point results', await pts.count())
        if await pts.count():
            await pts.first.click(); await pg.wait_for_timeout(500)
            print('subject view on', await pg.evaluate("document.querySelector('.view.on').id"),
                  'details open', await pg.evaluate("!!document.querySelector('#subj-정치 details.foc[open]')"))
        # card deep link
        await pg.goto('file://'+HTML+'#/f/kor-01'); await pg.wait_for_timeout(700)
        print('card deeplink', await pg.evaluate("document.getElementById('overlay').classList.contains('on')"),
              (await pg.inner_text('#ovTitle'))[:20])
        # compare deeplink via search result
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        await pg.evaluate("location.hash=''")
        # app tab flow: cell sheet raw button
        await pg.click('.tab[data-v="matrix"]'); await pg.wait_for_timeout(300)
        await pg.evaluate("openCell('2026-11-16',1)"); await pg.wait_for_timeout(300)
        print('sheet raw btn', await pg.locator('#shb [data-raw]').count(), 'app btn', await pg.locator('#shb [data-app]').count(), 'tick', await pg.locator('#cellDone').count())
        await pg.click('#shb [data-raw]'); await pg.wait_for_timeout(500)
        print('raw via sheet', await pg.evaluate("(document.querySelector('.rawview')||{textContent:''}).textContent.length"))
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        # print css check quick: media print exists
        print('media print rules', await pg.evaluate("[...document.styleSheets].map(s=>{try{return [...s.cssRules].filter(r=>r.type===4).length}catch(e){return 0}}).reduce((a,b)=>a+b,0)"))
        # theme toggle persists
        await pg.click('#themeBtn'); await pg.wait_for_timeout(300)
        t=await pg.evaluate("document.documentElement.dataset.theme")
        await pg.reload(); await pg.wait_for_timeout(600)
        print('theme persisted', t, await pg.evaluate("document.documentElement.dataset.theme"))
        print('errors', errs)
        await b.close()
asyncio.run(main())
