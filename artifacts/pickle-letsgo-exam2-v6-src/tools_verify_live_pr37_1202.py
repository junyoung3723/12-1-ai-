import json, pathlib
from playwright.sync_api import sync_playwright

URL = "https://exam2-1019-1201.deed.page/"
SHOTS = pathlib.Path("/workspace/downloads")
res = {"url": URL, "console_errors": [], "page_errors": [], "checks": {}}

badge_probe = """() => {
  const tabs = [...document.querySelectorAll('.tabbar a')];
  return tabs.map(a => {
    const r = a.getBoundingClientRect();
    const el = document.elementFromPoint(r.left + r.width/2, r.top + r.height/2);
    return {label: a.textContent.trim(), hit: !!(el && el.closest('.tabbar a') === a),
            hitTag: el ? el.tagName + '.' + (el.className||'') : null,
            hitHref: el && el.closest('a') ? (el.closest('a').href||'').slice(0,50) : null};
  });
}"""

with sync_playwright() as p:
    b = p.chromium.launch(args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                        user_agent="Mozilla/5.0 (Linux; Android 13; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36",
                        is_mobile=True, has_touch=True)
    pg = ctx.new_page()
    pg.on("console", lambda m: res["console_errors"].append(m.text[:200]) if m.type == "error" else None)
    pg.on("pageerror", lambda e: res["page_errors"].append(str(e)[:200]))

    def ov(tag):
        v = pg.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
        res["checks"].setdefault("overflow", {})[tag] = v

    pg.goto(URL + "?v=27", wait_until="load", timeout=90000)
    pg.wait_for_timeout(1200)
    res["checks"]["title"] = pg.title()
    res["checks"]["footer"] = pg.inner_text("footer").replace("\n", " | ")[:400]
    ov("home")
    pg.screenshot(path=str(SHOTS / "exam2_v27_live_home.png"))
    res["checks"]["badge_tabs_home"] = pg.evaluate(badge_probe)

    pg.goto(URL + "?v=27#/links", wait_until="load", timeout=90000)
    pg.wait_for_timeout(900)
    res["checks"]["links"] = {
        "rows": pg.eval_on_selector_all(".lrow2", "e=>e.length"),
        "headline": pg.inner_text(".course-title"),
        "firstUrl": pg.eval_on_selector(".lrow2 .lr-t span", "e=>e.textContent.trim()"),
        "copyAll": bool(pg.query_selector("#copyAllLinks")),
        "appOpenBtns": pg.eval_on_selector_all("[data-lect]", "e=>e.length"),
    }
    ov("links")
    pg.screenshot(path=str(SHOTS / "exam2_v27_live_links.png"))

    pg.goto(URL + "?v=27#/courses", wait_until="load", timeout=90000)
    pg.wait_for_timeout(800)
    pg.click(".lecture")
    pg.wait_for_timeout(600)
    res["checks"]["tabs"] = pg.eval_on_selector_all(".tabs .tab", "e=>e.map(x=>x.textContent.trim())")
    res["checks"]["badge_sheet"] = pg.evaluate("""() => {
      const btns=[...document.querySelectorAll('.sheet-ft button, .sheet-ft a')];
      return btns.map(b=>{const r=b.getBoundingClientRect(); const el=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2);
        return {t:b.textContent.trim().slice(0,10), hit: !!(el && b.contains(el)), hitHref: el&&el.closest('a')?(el.closest('a').href||'').slice(0,45):null}});
    }""")
    res["checks"]["badge_tabs_player"] = pg.evaluate(badge_probe)
    pg.click('.tab[data-tab="ai"]')
    pg.wait_for_timeout(500)
    res["checks"]["ai"] = {
        "lead": pg.inner_text(".ai-lead").replace("\n", " ")[:140],
        "cards": pg.eval_on_selector_all(".sheet-bd .pl-card h4", "e=>e.map(x=>x.textContent.trim())"),
        "textChars": len(pg.inner_text("#plBody")),
    }
    ov("player_ai")
    pg.screenshot(path=str(SHOTS / "exam2_v27_live_ainote.png"))
    pg.click('.tab[data-tab="web"]')
    pg.wait_for_timeout(400)
    res["checks"]["web"] = {"urls": pg.eval_on_selector_all(".urlbox code", "e=>e.map(x=>x.textContent.trim())")}
    ov("player_web")
    pg.screenshot(path=str(SHOTS / "exam2_v27_live_webtab.png"))
    pg.click('[data-close]')
    pg.wait_for_timeout(600)
    res["checks"]["after_close_hash"] = pg.evaluate("() => location.hash")
    ov("after_close")

    # 웹 링크 탭의 '새 탭에서 열기' 실측 (첫 방문 = 안내 페이지)
    sess = res["checks"]["web"]["urls"][0]
    pg2 = ctx.new_page()
    pg2.on("console", lambda m: res["console_errors"].append("sess:" + m.text[:150]) if m.type == "error" else None)
    pg2.on("pageerror", lambda e: res["page_errors"].append("sess:" + str(e)[:150]))
    pg2.goto(sess, wait_until="load", timeout=90000)
    pg2.wait_for_timeout(1200)
    notice = "External Content Notice" in pg2.title()
    res["checks"]["session_first_visit"] = {"url": sess, "title": pg2.title(), "notice": notice}
    if notice:
        pg2.screenshot(path=str(SHOTS / "exam2_v27_live_link_notice.png"))
        pg2.click("text=Open the page")
        pg2.wait_for_timeout(4000)
    res["checks"]["session_after_open"] = {
        "url": pg2.url, "title": pg2.title(),
        "sections": pg2.eval_on_selector_all("section.card h2", "e=>e.map(x=>x.textContent.replace(/\\s+/g,' ').trim())"),
        "aiChars": len(pg2.inner_text("#ai")) if pg2.query_selector("#ai") else 0,
        "typo": "곰 파일" in (pg2.inner_text("body") if pg2.query_selector("body") else ""),
        "overflow": pg2.evaluate("() => document.documentElement.scrollWidth - window.innerWidth"),
    }
    pg2.screenshot(path=str(SHOTS / "exam2_v27_live_session.png"))
    b.close()

print(json.dumps(res, ensure_ascii=False, indent=1))
(SHOTS / "exam2_v27_live_verify.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
