import asyncio, json
from playwright.async_api import async_playwright

URL='https://exam2-1019-1201.deed.page/'
OUT='/workspace/downloads'

async def run(pg, tag, shot):
    errs=[]; pe=[]
    pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.on('pageerror', lambda e: pe.append(str(e)))
    await pg.goto(URL, wait_until='load'); await pg.wait_for_timeout(1200)
    ver = await pg.evaluate("()=>document.querySelector('meta[name=version]')?.content||''")
    ow = await pg.evaluate("()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]")
    # menu -> wallpaper panel
    await pg.click('.skindd > summary'); await pg.wait_for_timeout(200)
    await pg.click('.skinmenu [data-act="wp"]'); await pg.wait_for_timeout(600)
    tiles = await pg.eval_on_selector_all('.wp-tile','e=>e.length')
    await pg.screenshot(path=f'{OUT}/exam2_wallpapers_10_{tag}.png')
    res=[]
    for k in ['obsidian','indigo','ocean','starfield','charcoal','grid','forest','rose','dots','amber','none']:
        await pg.click(f'[data-set-wp="{k}"]'); await pg.wait_for_timeout(140)
        st=await pg.evaluate("()=>[document.documentElement.getAttribute('data-wp'),localStorage.getItem('v6.wp')]")
        res.append(st)
    await pg.click('[data-set-wp="starfield"]'); await pg.wait_for_timeout(200)
    await pg.click('.sheet [data-close]'); await pg.wait_for_timeout(200)
    await pg.reload(wait_until='load'); await pg.wait_for_timeout(1000)
    persist=await pg.evaluate("()=>[document.documentElement.getAttribute('data-wp'),!!document.querySelector('#wp canvas')]")
    await pg.screenshot(path=f'{OUT}/exam2_wallpapers_live_{tag}.png')
    # deep cards
    await pg.goto(URL+'#/lecture/h20261103bio/info4', wait_until='load'); await pg.wait_for_timeout(900)
    deep = await pg.eval_on_selector_all('.if4x .if4-card','e=>e.length')
    await pg.screenshot(path=f'{OUT}/exam2_bio_deep_{tag}.png')
    # OMR
    await pg.goto(URL+'#/mock', wait_until='load'); await pg.wait_for_timeout(600)
    await pg.click('[data-mock-start="정치"]'); await pg.wait_for_timeout(600)
    omr=await pg.eval_on_selector_all('.omr-b','e=>e.length')
    box=await pg.eval_on_selector('.omr-b','e=>{const r=e.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]}')
    await pg.click('.opt[data-mock-opt="1"]'); await pg.wait_for_timeout(250)
    focus=await pg.evaluate("()=>document.activeElement?.getAttribute('data-mock-opt')")
    live=await pg.evaluate("()=>document.getElementById('mockAnnounce')?.textContent||''")
    label=await pg.evaluate("()=>document.querySelector('.omr-b[data-mock-goto=\"0\"]')?.getAttribute('aria-label')||''")
    ovf=await pg.evaluate("()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]")
    return dict(tag=tag,overflow=ow,openOverflow=ovf,tiles=tiles,res=res,persist=persist,deep=deep,omr=omr,omrbox=box,focus=focus,live=live,label=label,errs=errs,pe=pe)

async def main():
    out=[]
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for w,h,tag in [(1280,900,'desktop'),(390,844,'mobile')]:
            ctx=await b.new_context(viewport={'width':w,'height':h})
            pg=await ctx.new_page()
            out.append(await run(pg,tag,tag))
            await ctx.close()
        await b.close()
    for o in out:
        print(json.dumps(o,ensure_ascii=False)[:700])
    print('TOTAL console', sum(len(o['errs']) for o in out), 'pageerr', sum(len(o['pe']) for o in out))

asyncio.run(main())
