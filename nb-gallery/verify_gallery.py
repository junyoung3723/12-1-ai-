#!/usr/bin/env python3
"""배포된 갤러리를 실제 브라우저로 검증하고 스크린샷을 남긴다.

사용: python3 verify_gallery.py [URL] [--out downloads]
LD_LIBRARY_PATH 에 playwright용 lib 디렉터리가 필요할 수 있다(이 환경).
"""
import asyncio
import json
import sys
from pathlib import Path

from playwright.async_api import async_playwright

URL = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1].startswith("http") else "https://exam2-nb-gallery.deed.page/"
OUT = Path(sys.argv[sys.argv.index("--out") + 1]) if "--out" in sys.argv else Path("downloads")
OUT.mkdir(parents=True, exist_ok=True)


async def audit(pg, label):
    errs, fails = [], []
    pg.on("console", lambda m: errs.append(f"{m.type}: {m.text}") if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append(f"pageerror: {e}"))
    pg.on("requestfailed", lambda r: fails.append(f"{r.url} {r.failure}"))
    await pg.goto(URL, wait_until="networkidle")
    await pg.wait_for_timeout(800)
    # 이미지 지연 로딩 유도: 끝까지 스크롤
    await pg.evaluate("async()=>{for(let y=0;y<document.body.scrollHeight;y+=700){window.scrollTo(0,y);await new Promise(r=>setTimeout(r,60));}window.scrollTo(0,0);}")
    await pg.wait_for_timeout(600)
    stats = await pg.evaluate("""() => {
      const imgs=[...document.images];
      return {w:innerWidth,h:innerHeight,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        cards: document.querySelectorAll('.card').length,
        done: document.querySelectorAll('.card:not(.pending)').length,
        groups: document.querySelectorAll('.group').length,
        imgs: imgs.length, loaded: imgs.filter(i=>i.complete&&i.naturalWidth>0).length,
        jsErr: (window.__nbErr||[]).slice(0,5)};
    }""")
    print(json.dumps({label: stats, "consoleErrors": errs[:5], "failedRequests": fails[:5]}, ensure_ascii=False))
    return stats, errs, fails


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()

        # 데스크톱
        d = await b.new_page(viewport={"width": 1280, "height": 820}, device_scale_factor=2)
        await audit(d, "desktop1280")
        await d.screenshot(path=str(OUT / "nb_gallery_desktop.png"))

        # 라이트박스 (완성 카드)
        await d.click(".card:not(.pending)")
        await d.wait_for_timeout(500)
        lb = await d.evaluate("""() => ({
            on: document.querySelector('#lb').classList.contains('on'),
            idx: document.querySelector('#lb-idx').textContent,
            title: document.querySelector('#lb-title').textContent,
            pts: document.querySelectorAll('#lb-pts li').length,
            img: (document.querySelector('#lb-img')||{}).naturalWidth||0,
            cap: document.querySelector('#lb-cap').textContent,
            dl: (document.querySelector('#lb-actions a')||{}).href||''})""")
        await d.screenshot(path=str(OUT / "nb_gallery_lightbox.png"))
        # 다음/이전
        await d.keyboard.press("ArrowRight")
        await d.wait_for_timeout(300)
        idx2 = await d.inner_text("#lb-idx")
        await d.keyboard.press("Escape")
        await d.wait_for_timeout(300)
        closed = await d.evaluate("() => !document.querySelector('#lb').classList.contains('on')")
        print(json.dumps({"lightbox": lb, "afterArrow": idx2, "escClosed": closed}, ensure_ascii=False))

        # 검색·탭
        await d.fill("#q", "함정")
        await d.wait_for_timeout(400)
        n_search = await d.evaluate("() => document.querySelectorAll('.card').length")
        await d.fill("#q", "")
        await d.click("button[data-sub='물리학Ⅰ']")
        await d.wait_for_timeout(400)
        n_sub = await d.evaluate("() => document.querySelectorAll('.card').length")
        await d.click("button[data-view='done']")
        await d.wait_for_timeout(400)
        n_done = await d.evaluate("() => document.querySelectorAll('.card').length")
        print(json.dumps({"search함정": n_search, "tab물리학Ⅰ": n_sub, "완성만": n_done}, ensure_ascii=False))

        # 모바일
        m = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        await audit(m, "mobile390")
        await m.screenshot(path=str(OUT / "nb_gallery_mobile.png"))
        await m.click(".card:not(.pending)")
        await m.wait_for_timeout(500)
        await m.screenshot(path=str(OUT / "nb_gallery_mobile_lightbox.png"))
        mstats = await m.evaluate("() => ({overflow: document.documentElement.scrollWidth-document.documentElement.clientWidth, lb: document.querySelector('#lb').classList.contains('on')})")
        print(json.dumps({"mobileLightbox": mstats}, ensure_ascii=False))

        await b.close()


asyncio.run(main())
