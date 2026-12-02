#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-02 v28 라이브 검증 — 390×844 실측
콘솔 오류 0 · 가로 넘침 0 · 하단 탭/플레이어 버튼이 deed.page 배지에 가려지지 않는지 · 개념 가이드 4개 · 새 회차 전문.
"""
import json, pathlib, sys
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
            hitHref: el && el.closest('a') ? (el.closest('a').href||'').slice(0,40) : null};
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
        res["checks"].setdefault("overflow", {})[tag] = pg.evaluate(
            "() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth)")

    pg.goto(URL + "?v=28", wait_until="load", timeout=90000)
    pg.wait_for_timeout(1500)
    res["checks"]["title"] = pg.title()
    res["checks"]["footer"] = pg.inner_text("footer").replace("\n", " | ")[:300]
    ov("home")
    pg.screenshot(path=str(SHOTS / "exam2_v28_live_home.png"))
    res["checks"]["badge_tabs_home"] = pg.evaluate(badge_probe)

    # 개념 가이드 4개 (미적분Ⅰ)
    pg.goto(URL + "?v=28#/course/" + "%EB%AF%B8%EC%A0%81%EB%B6%84%E2%85%A0", wait_until="load", timeout=90000)
    pg.wait_for_timeout(1200)
    res["checks"]["concepts"] = pg.eval_on_selector_all(".cguide details.cg", "e=>e.length")
    pg.eval_on_selector(".cguide details.cg summary", "e=>e.click()")
    pg.wait_for_timeout(400)
    ov("concept")
    pg.screenshot(path=str(SHOTS / "exam2_v28_live_concept.png"))

    # 새 회차 전문 + 하단 버튼 hit-test
    pg.goto(URL + "?v=28#/lecture/t1201p4", wait_until="load", timeout=90000)
    pg.wait_for_timeout(1000)
    res["checks"]["new_lecture_title"] = pg.inner_text(".sheet-title h2")
    for t in pg.locator(".tabs .tab").all():
        if t.inner_text().strip() == "전사본 원문":
            t.click(); break
    pg.wait_for_timeout(500)
    res["checks"]["new_lecture_raw"] = len(pg.inner_text("#rawBody"))
    ov("player")
    res["checks"]["badge_sheet"] = pg.evaluate("""() => {
      const btns=[...document.querySelectorAll('.sheet-ft button, .sheet-ft a')];
      return btns.map(b=>{const r=b.getBoundingClientRect(); const el=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2);
        return {t:b.textContent.trim().slice(0,10), hit: !!(el && b.contains(el)),
                hitHref: el&&el.closest('a')?(el.closest('a').href||'').slice(0,40):null};});
    }""")
    pg.screenshot(path=str(SHOTS / "exam2_v28_live_player.png"))

    b.close()

ovf = [v for v in res["checks"]["overflow"].values() if v]
tabs_ok = all(t["hit"] for t in res["checks"].get("badge_tabs_home", []))
sheet_ok = all(t["hit"] for t in res["checks"].get("badge_sheet", []))
res["pass"] = (not res["console_errors"] and not res["page_errors"] and not ovf and tabs_ok and sheet_ok
               and res["checks"]["concepts"] == 4 and res["checks"]["new_lecture_raw"] >= 14000)
json.dump(res, open("/workspace/downloads/exam2_v28_live_verify.json", "w"), ensure_ascii=False, indent=1)
print(json.dumps(res, ensure_ascii=False))
sys.exit(0 if res["pass"] else 1)
