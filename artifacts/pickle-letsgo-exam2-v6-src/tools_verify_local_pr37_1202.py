import json, sys, pathlib
from playwright.sync_api import sync_playwright

APP = pathlib.Path(sys.argv[1]).resolve()
OUT = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else None
res = {"app": str(APP), "console_errors": [], "page_errors": [], "checks": {}}

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                        user_agent="Mozilla/5.0 (Linux; Android 13; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36")
    pg = ctx.new_page()
    pg.on("console", lambda m: res["console_errors"].append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: res["page_errors"].append(str(e)))

    def overflow(tag):
        v = pg.evaluate("() => [document.documentElement.scrollWidth, window.innerWidth]")
        res["checks"].setdefault("overflow", {})[tag] = v[0] - v[1]
        return v

    pg.goto(APP.as_uri() + "#/", wait_until="load")
    pg.wait_for_timeout(600)
    res["checks"]["title"] = pg.title()
    res["checks"]["footer"] = pg.inner_text("footer")[:400] if pg.query_selector("footer") else None
    overflow("home")
    if OUT: pg.screenshot(path=str(OUT / "local_home.png"))

    # 세션 링크 페이지
    pg.goto(APP.as_uri() + "#/links", wait_until="load")
    pg.wait_for_timeout(500)
    rows = pg.eval_on_selector_all(".lrow2", "els => els.length")
    copy_all = pg.query_selector("#copyAllLinks") is not None
    open_btn = pg.eval_on_selector_all("[data-lect]", "els => els.length")
    res["checks"]["links"] = {"rows": rows, "copyAll": copy_all, "appOpenButtons": open_btn,
                              "aiCount": pg.inner_text(".chip") if pg.query_selector(".chip") else None}
    overflow("links")
    if OUT: pg.screenshot(path=str(OUT / "local_links.png"), full_page=False)

    # 강의 → 플레이어 탭
    pg.goto(APP.as_uri() + "#/courses", wait_until="load")
    pg.wait_for_timeout(500)
    overflow("courses")
    first = pg.query_selector("[data-lect], .lecture")
    pg.click(".lecture")
    pg.wait_for_timeout(500)
    tabs = pg.eval_on_selector_all(".tabs .tab", "els => els.map(e => e.textContent.trim())")
    res["checks"]["tabs"] = tabs
    res["checks"]["tab_selected"] = pg.eval_on_selector_all(".tabs .tab.on", "els => els.map(e=>e.textContent.trim())")
    # AI 해설 탭
    pg.click('.tab[data-tab="ai"]')
    pg.wait_for_timeout(300)
    res["checks"]["ai_tab"] = {
        "lead": pg.inner_text(".ai-lead")[:120] if pg.query_selector(".ai-lead") else None,
        "cards": pg.eval_on_selector_all(".sheet-bd .pl-card h4", "els => els.map(e=>e.textContent.trim())"),
        "chars": len(pg.inner_text("#plBody")),
    }
    overflow("player_ai")
    if OUT: pg.screenshot(path=str(OUT / "local_player_ai.png"))
    # 웹 링크 탭
    pg.click('.tab[data-tab="web"]')
    pg.wait_for_timeout(300)
    res["checks"]["web_tab"] = {
        "urls": pg.eval_on_selector_all(".urlbox code", "els => els.map(e=>e.textContent.trim())"),
        "copyBtns": pg.eval_on_selector_all("[data-copyurl]", "els => els.length"),
    }
    overflow("player_web")
    if OUT: pg.screenshot(path=str(OUT / "local_player_web.png"))
    # 닫기 → 스크롤 복원 / 이중 렌더 확인
    pg.click('.tab[data-tab="raw"]')
    pg.wait_for_timeout(200)
    res["checks"]["raw_len"] = len(pg.inner_text("#plBody"))
    pg.click('[data-close]')
    pg.wait_for_timeout(500)
    res["checks"]["closed_hash"] = pg.evaluate("() => location.hash")

    # 다크 모드 홈(넘침)
    pg.emulate_media(color_scheme="dark")
    pg.goto(APP.as_uri() + "#/", wait_until="load")
    pg.wait_for_timeout(300)
    overflow("home_dark")

    # 데스크톱
    ctx2 = b.new_context(viewport={"width": 1280, "height": 800})
    p2 = ctx2.new_page()
    p2.on("console", lambda m: res["console_errors"].append("desktop:" + m.text) if m.type == "error" else None)
    p2.on("pageerror", lambda e: res["page_errors"].append("desktop:" + str(e)))
    p2.goto(APP.as_uri() + "#/links", wait_until="load")
    p2.wait_for_timeout(400)
    res["checks"]["desktop_links_rows"] = p2.eval_on_selector_all(".lrow2", "els => els.length")
    res["checks"]["desktop_overflow"] = p2.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
    p2.goto(APP.as_uri() + "#/", wait_until="load")
    p2.wait_for_timeout(300)
    res["checks"]["desktop_home_overflow"] = p2.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
    b.close()

print(json.dumps(res, ensure_ascii=False, indent=1))
if OUT:
    (OUT / "local_verify.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
