#!/usr/bin/env python3
"""v4 검수 — 390×844 실측 + 360/320/1280, 콘솔 오류·가로 넘침, 데이터 정합성."""
import json, pathlib, sys
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
REPO = HERE
while not (REPO / "AGENTS.md").exists():
    REPO = REPO.parent
APP = REPO / "artifacts/exam2-full-1019-1201-app.html"
URL = "file://" + str(APP)
MOBILE_SHOT = pathlib.Path("/workspace/downloads/exam2_1019_1201_v4_mobile.png")

out = {}
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h, tag in [(390, 844, "390"), (360, 740, "360"), (320, 640, "320"), (1280, 900, "1280")]:
        page = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=2 if w < 500 else 1)
        errs, warns = [], []
        page.on("console", lambda m: (errs if m.type == "error" else warns).append(m.text))
        page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
        page.goto(URL)
        page.wait_for_timeout(600)
        m = page.evaluate("""() => {
            const de = document.documentElement;
            return {sw: de.scrollWidth, iw: window.innerWidth,
                    overflow: de.scrollWidth - window.innerWidth,
                    weeks: document.querySelectorAll('.week').length,
                    cells: document.querySelectorAll('.cell').length,
                    colored: document.querySelectorAll('.cell.d').length,
                    cnt: document.getElementById('cnt').textContent,
                    cellBox: (()=>{const c=document.querySelector('.cell.d');const r=c.getBoundingClientRect();return [Math.round(r.width*10)/10, Math.round(r.height*10)/10]})(),
                    chipH: Math.round(document.querySelector('.chip').getBoundingClientRect().height),
                    tabH: Math.round(document.querySelector('.tab').getBoundingClientRect().height),
                    firstWeek: (()=>{const c=document.querySelector('.week');const r=c.getBoundingClientRect();return [Math.round(r.top),Math.round(r.bottom)]})()};
        }""")
        m["consoleErrors"] = errs[:5]
        m["consoleWarnCount"] = len(warns)
        m["tag"] = tag
        out[tag] = m
        page.screenshot(path=str(HERE / f"v4-matrix-{tag}.png"), full_page=(w == 390))
        if w == 390:
            page.screenshot(path=str(MOBILE_SHOT), full_page=True)
            # 시트: 11/26 7교시 미적분
            page.evaluate("() => document.querySelector('.cell[data-d=\"2026-11-26\"][data-p=\"7\"]').click()")
            page.wait_for_timeout(400)
            out["sheet1126p7"] = page.evaluate("""() => ({on: document.getElementById('sh').classList.contains('on'),
                title: document.getElementById('shdt').textContent,
                sub: document.getElementById('shst').textContent,
                bul: [...document.querySelectorAll('#shb .rc li')].map(x=>x.textContent.slice(0,70))})""")
            page.screenshot(path=str(HERE / "v4-sheet-1126p7.png"))
            page.evaluate("() => document.getElementById('sh').classList.remove('on')")
            # 시트: 11/24 2교시 정치
            page.evaluate("() => document.querySelector('.cell[data-d=\"2026-11-24\"][data-p=\"2\"]').click()")
            page.wait_for_timeout(300)
            out["sheet1124p2"] = page.evaluate("""() => ({title: document.getElementById('shdt').textContent,
                bul: [...document.querySelectorAll('#shb .rc li')].map(x=>x.textContent.slice(0,90))})""")
            page.screenshot(path=str(HERE / "v4-sheet-1124p2.png"))
            page.evaluate("() => document.getElementById('sh').classList.remove('on')")
            # 과목 탭
            page.evaluate("() => document.querySelector('.tab[data-v=\"subject\"]').click()")
            page.wait_for_timeout(400)
            out["subject"] = page.evaluate("""() => ({cards: document.querySelectorAll('.scard').length,
                concepts: document.querySelectorAll('.concept li').length,
                names: [...document.querySelectorAll('.scard h2, .scard .sname')].map(x=>x.textContent.trim()).slice(0,8),
                offShown: document.body.innerText.includes('지구과학'), offLaw: document.body.innerText.includes('법과사회'),
                conceptTxt: [...document.querySelectorAll('.concept li b')].map(x=>x.textContent)})""")
            page.screenshot(path=str(HERE / "v4-subject.png"), full_page=True)
            # 데이터 안내 탭
            page.evaluate("() => document.querySelector('.tab[data-v=\"info\"]').click()")
            page.wait_for_timeout(400)
            out["info"] = page.evaluate("""() => ({enrRows: document.querySelectorAll('.enr table tr').length,
                skipped: [...document.querySelectorAll('.info li')].map(x=>x.textContent.replace(/\\s+/g,' ').slice(0,90))})""")
            page.screenshot(path=str(HERE / "v4-info.png"), full_page=True)
            # 시험 탭
            page.evaluate("() => document.querySelector('.tab[data-v=\"exam\"]').click()")
            page.wait_for_timeout(300)
            out["exam"] = page.evaluate("""() => ({overflow: document.documentElement.scrollWidth - window.innerWidth,
                txt: document.body.innerText.match(/12\\/0[789][^\\n]*/g)?.slice(0,6)})""")
        page.close()
    b.close()

print(json.dumps(out, ensure_ascii=False, indent=1))
