import asyncio, os
from playwright.async_api import async_playwright
HTML='/workspace/work/12-1-ai-/artifacts/pickle-hanbyeol-exam2-integrated-pro.html'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await (await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2)).new_page()
        await pg.goto('file://'+HTML); await pg.wait_for_timeout(600)
        await pg.screenshot(path='/workspace/work/12-1-ai-/exports/integrated-shots/extra/07-header-390.png', clip={'x':0,'y':0,'width':390,'height':120})
        print(await pg.evaluate("getComputedStyle(document.querySelector('.logo')).fontSize"), await pg.evaluate("document.querySelector('h1').textContent"))
        await b.close()
asyncio.run(main())
