"""최종 산출물 경량 점검 — 콘솔/넘침/대비 (verify-report.json은 건드리지 않음)."""
import asyncio, sys
from playwright.async_api import async_playwright
import importlib.util, os
spec = importlib.util.spec_from_file_location('v', os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'verify_integrated.py'))
v = importlib.util.module_from_spec(spec); spec.loader.exec_module(v)
async def main():
    errs, ce = [], []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w, h in [(390, 844), (1280, 800)]:
            pg = await (await b.new_context(viewport={'width': w, 'height': h})).new_page()
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.on('console', lambda m: ce.append(m.text) if m.type == 'error' else None)
            await pg.goto('file://' + v.HTML); await pg.wait_for_timeout(700)
            o = await pg.evaluate(v.OVERFLOW_JS); c = await pg.evaluate(v.CONTRAST_JS)
            await pg.click('.tab[data-v="info"]'); await pg.wait_for_timeout(300)
            o2 = await pg.evaluate(v.OVERFLOW_JS); c2 = await pg.evaluate(v.CONTRAST_JS)
            print(w, 'overflow', o['doc'] - o['vw'], o2['doc'] - o2['vw'], 'min', round(c['min'], 2), round(c2['min'], 2),
                  'fails', len(c['fail']), len(c2['fail']))
        await b.close()
    print('console errors', len(ce), 'pageerrors', len(errs))
    print('FINAL', 'PASS' if not ce and not errs else 'FAIL')
asyncio.run(main())
