#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""[pickle-letsgo] 라이브(deed.page 무료 배지) 겹침 검사 — 하단 탭·플레이어 버튼 중심 hit-test"""
import json, sys
from playwright.sync_api import sync_playwright
U = sys.argv[1] if len(sys.argv) > 1 else 'https://exam2-1019-1201.deed.page/'
JS_TABS = """() => {
  const badge=document.querySelector('[data-deed-badge]');
  const br=badge?badge.getBoundingClientRect():null;
  const tabs=[...document.querySelectorAll('.tabbar a')];
  return {badge: br?[Math.round(br.left),Math.round(br.top),Math.round(br.width),Math.round(br.height)]:null,
          tabs: tabs.map(t=>{const r=t.getBoundingClientRect(); const cx=r.left+r.width/2, cy=r.top+r.height/2;
            const el=document.elementFromPoint(cx,cy); return [(t.textContent||'').trim().slice(0,8), !!el&&(el===t||t.contains(el))];})};
}"""
JS_FT = """() => {
  const btns=[...document.querySelectorAll('.sheet-ft button, .sheet-ft a')];
  return btns.map(b=>{const r=b.getBoundingClientRect(); const cx=r.left+r.width/2, cy=r.top+r.height/2;
    const el=document.elementFromPoint(cx,cy); return [(b.textContent||'').trim().slice(0,10), !!el&&(el===b||b.contains(el))];});
}"""
out = {}
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox'])
    for w, h in [(390, 844), (360, 740), (412, 915), (1280, 800)]:
        p = b.new_context(viewport={'width': w, 'height': h}, locale='ko-KR').new_page()
        p.goto(U, wait_until='load'); p.wait_for_timeout(900)
        r = p.evaluate(JS_TABS)
        p.goto(U + '#/course/' + '%EC%A0%95%EC%B9%98', wait_until='load'); p.wait_for_timeout(800)
        p.locator('button.lecture[data-lect]').nth(0).click(); p.wait_for_timeout(500)
        r['sheet_ft'] = p.evaluate(JS_FT)
        r['overflow'] = p.evaluate("()=>document.documentElement.scrollWidth-window.innerWidth")
        out[f'{w}x{h}'] = r
        p.screenshot(path=f'/workspace/downloads/exam2_v22_live_{w}.png')
        p.close()
    b.close()
print(json.dumps(out, ensure_ascii=False, indent=1))
