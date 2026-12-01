#!/usr/bin/env python3
"""Verify the enriched app: 390x844 (+360/320/1280), console clean, no horizontal overflow,
matrix/sheet/subject/exam/info render, filters, deep link, e3 bar."""
import json, pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent
while not (ROOT / "AGENTS.md").exists():
    ROOT = ROOT.parent
APP = ROOT / "artifacts/pickle-hanbyeol-exam2-6subjects-enriched.html"
SHOTS = pathlib.Path(__file__).resolve().parent
SHOTS.mkdir(parents=True, exist_ok=True)
URL = "file://" + str(APP)

res = {}
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h, tag in [(390, 844, "390"), (360, 740, "360"), (320, 640, "320"), (1280, 900, "1280")]:
        page = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=2 if w < 500 else 1)
        errs, warns = [], []
        page.on("console", lambda m: (errs if m.type == "error" else warns).append(m.text))
        page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
        page.goto(URL)
        page.wait_for_timeout(500)
        m = page.evaluate("""() => {
            const de=document.documentElement;
            const grid=document.querySelector('.week .grid');
            return {sw: de.scrollWidth, iw: window.innerWidth,
                    gridOver: grid ? grid.scrollWidth - grid.clientWidth : null,
                    weeks: document.querySelectorAll('.week').length,
                    cells: document.querySelectorAll('.cell').length,
                    colored: document.querySelectorAll('.cell.d').length,
                    offCells: document.querySelectorAll('.cell.off').length,
                    chips: document.querySelectorAll('.chip').length,
                    tabs: document.querySelectorAll('.tab').length,
                    cnt: document.getElementById('cnt').textContent,
                    cellBox: (()=>{const c=document.querySelector('.cell.d');const r=c.getBoundingClientRect();return [Math.round(r.width*10)/10, Math.round(r.height*10)/10]})(),
                    chipH: (()=>{const c=document.querySelector('.chip');return Math.round(c.getBoundingClientRect().height)})(),
                    tabH: (()=>{const c=document.querySelector('.tab');return Math.round(c.getBoundingClientRect().height)})(),
                    firstWeek: (()=>{const c=document.querySelector('.week');const r=c.getBoundingClientRect();return [Math.round(r.top),Math.round(r.bottom)]})(),
                    subjects: document.querySelectorAll('.scard').length,
                    concepts: document.querySelectorAll('.concept li').length,
                    e3: document.getElementById('e3toggle') ? document.getElementById('e3toggle').textContent.trim().slice(0,80) : null
            };
        }""")
        m["consoleErrors"] = errs[:5]
        m["consoleWarnCount"] = len(warns)
        m["overflow"] = m["sw"] - m["iw"]
        m["tag"] = tag
        res[tag] = m
        page.screenshot(path=str(SHOTS / f"01-matrix-{tag}.png"), full_page=(w == 390))
        if w == 390:
            # sheet on 11/16 1교시
            page.evaluate("() => document.querySelector('.cell[data-d=\"2026-11-16\"][data-p=\"1\"]').click()")
            page.wait_for_timeout(400)
            res["sheet"] = page.evaluate("""() => ({on: document.getElementById('sh').classList.contains('on'),
                title: document.getElementById('shdt').textContent,
                sub: document.getElementById('shst').textContent,
                cards: document.querySelectorAll('#shb .rc').length,
                bul: document.querySelectorAll('#shb .rc li').length,
                hasScope: !!document.querySelector('#shb .scopebox')})""")
            page.screenshot(path=str(SHOTS / "02-sheet-1116p1.png"))
            page.evaluate("() => document.getElementById('shx').click()")
            # new record sheet 11/26 7교시 미적분
            page.evaluate("() => document.querySelector('.cell[data-d=\"2026-11-26\"][data-p=\"7\"]').click()")
            page.wait_for_timeout(300)
            res["sheet_new"] = page.evaluate("""() => ({title: document.getElementById('shdt').textContent,
                sub: document.getElementById('shst').textContent, cards: document.querySelectorAll('#shb .rc').length,
                txt: document.querySelector('#shb .rc').innerText.slice(0,300)})""")
            page.screenshot(path=str(SHOTS / "03-sheet-1126p7.png"))
            page.evaluate("() => document.getElementById('shx').click()")
            # off-subject cell 10/19 2교시 지구과학
            page.evaluate("() => document.querySelector('.cell[data-d=\"2026-10-19\"][data-p=\"2\"]').click()")
            page.wait_for_timeout(300)
            res["sheet_off"] = page.evaluate("""() => ({sub: document.getElementById('shst').textContent,
                txt: document.querySelector('#shb').innerText.slice(0,240)})""")
            page.evaluate("() => document.getElementById('shx').click()")
            # filter: data only, subject
            page.evaluate("() => document.querySelector('.chip[data-k=\"data\"]').click()")
            page.wait_for_timeout(200)
            res["filter_data"] = page.evaluate("""() => ({weeks: document.querySelectorAll('.week').length,
                overflow: document.documentElement.scrollWidth - window.innerWidth})""")
            page.screenshot(path=str(SHOTS / "04-filter-data.png"))
            page.evaluate("() => document.querySelector('.chip[data-k=\"물리학Ⅰ\"]').click()")
            page.wait_for_timeout(200)
            res["filter_phys"] = page.evaluate("""() => ({weeks: document.querySelectorAll('.week').length,
                overflow: document.documentElement.scrollWidth - window.innerWidth})""")
            page.evaluate("() => document.querySelector('.chip[data-k=\"all\"]').click()")
            # subject tab
            page.evaluate("() => document.querySelector('.tab[data-v=\"subject\"]').click()")
            page.wait_for_timeout(300)
            res["subject_tab"] = page.evaluate("""() => ({cards: document.querySelectorAll('.scard').length,
                concepts: document.querySelectorAll('.concept li').length,
                overflow: document.documentElement.scrollWidth - window.innerWidth,
                firstCard: document.querySelector('.scard').innerText.slice(0,200)})""")
            page.screenshot(path=str(SHOTS / "05-subject-tab.png"), full_page=True)
            # exam tab
            page.evaluate("() => document.querySelector('.tab[data-v=\"exam\"]').click()")
            page.wait_for_timeout(250)
            res["exam_tab"] = page.evaluate("""() => ({txt: document.querySelector('#exam').innerText.slice(0,420),
                overflow: document.documentElement.scrollWidth - window.innerWidth})""")
            page.screenshot(path=str(SHOTS / "06-exam-tab.png"))
            # info tab
            page.evaluate("() => document.querySelector('.tab[data-v=\"info\"]').click()")
            page.wait_for_timeout(250)
            res["info_tab"] = page.evaluate("""() => ({rows: document.querySelectorAll('.enr tr').length,
                overflow: document.documentElement.scrollWidth - window.innerWidth,
                txt: document.querySelector('.enr').innerText.slice(0,200)})""")
            page.screenshot(path=str(SHOTS / "07-info-tab.png"), full_page=True)
            # e3 open
            page.evaluate("() => document.querySelector('.tab[data-v=\"matrix\"]').click()")
            page.wait_for_timeout(150)
            page.evaluate("() => document.getElementById('e3toggle').click()")
            page.wait_for_timeout(250)
            res["e3_open"] = page.evaluate("""() => ({on: document.getElementById('e3').classList.contains('open'),
                btns: document.querySelectorAll('.e3sub button').length,
                txt: document.querySelector('#e3 .e3body').innerText.slice(0,200),
                overflow: document.documentElement.scrollWidth - window.innerWidth})""")
            page.screenshot(path=str(SHOTS / "08-e3-open.png"))
        page.close()

    # deep link test
    page = b.new_page(viewport={"width": 390, "height": 844})
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(URL + "#2026-11-23/3")
    page.wait_for_timeout(600)
    res["deeplink"] = page.evaluate("""() => ({on: document.getElementById('sh').classList.contains('on'),
        title: document.getElementById('shdt').textContent, sub: document.getElementById('shst').textContent})""")
    res["deeplink"]["errors"] = errs
    page.close()
    b.close()

print(json.dumps(res, ensure_ascii=False, indent=1))
