#!/usr/bin/env python3
"""라이브 v23 실사용 동선 확인 — 과목/캘린더 → 강의 → 닫기(스크롤 복원), 콘솔 0"""
import json, sys
from playwright.sync_api import sync_playwright
U = sys.argv[1] if len(sys.argv) > 1 else 'https://exam2-1019-1201.deed.page/'
out = {}
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox'])
    for w, h in [(390, 844), (1280, 800)]:
        p = b.new_context(viewport={'width': w, 'height': h}, locale='ko-KR').new_page()
        errs, perrs = [], []
        p.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        p.on('pageerror', lambda e: perrs.append(str(e)))
        r = {}
        p.goto(U, wait_until='load'); p.wait_for_timeout(900)
        r['title'] = p.title(); r['overflow'] = p.evaluate("()=>document.documentElement.scrollWidth-window.innerWidth")
        p.goto(U + '#/course/' + '%EB%AC%BC%EB%A6%AC%ED%95%99%E2%85%A0', wait_until='load'); p.wait_for_timeout(700)
        # 클릭 '그 순간'의 스크롤을 기록한다(플레이라이트 자동 스크롤과 무관하게 복원 정확도 측정)
        p.evaluate("""() => {
          window.__yAt = null;
          addEventListener('click', e => {
            const t = e.target.closest && e.target.closest('[data-lect]');
            if (t) window.__yAt = Math.round(window.scrollY);
          }, true);
        }""")
        p.evaluate("()=>window.scrollTo({top:700,behavior:'instant'})"); p.wait_for_timeout(250)
        btn = p.locator('button.lecture[data-lect]').nth(2); btn.scroll_into_view_if_needed(); p.wait_for_timeout(150)
        y1 = p.evaluate("()=>window.scrollY"); btn.click(); p.wait_for_timeout(500)
        y1 = p.evaluate("()=>window.__yAt") if p.evaluate("()=>window.__yAt") is not None else y1
        r['hash'] = p.evaluate("()=>location.hash"); r['player'] = p.evaluate("()=>!!document.querySelector('.sheet [id=\"plBody\"]')")
        p.click('[data-close]'); p.wait_for_timeout(600)
        r['close_hash'] = p.evaluate("()=>location.hash"); r['still_course'] = p.evaluate("()=>!!document.querySelector('main .course-title')")
        r['scroll'] = [y1, p.evaluate("()=>window.scrollY")]
        p.goto(U + '#/calendar', wait_until='load'); p.wait_for_timeout(700)
        c = p.locator('button.cal-cell.has[data-lect]').nth(6); c.scroll_into_view_if_needed(); p.wait_for_timeout(150)
        yc = p.evaluate("()=>window.scrollY"); c.click(); p.wait_for_timeout(450)
        r['cal_hash'] = p.evaluate("()=>location.hash"); r['cal_player'] = p.evaluate("()=>!!document.querySelector('.sheet [id=\"plBody\"]')")
        p.click('[data-close]'); p.wait_for_timeout(600)
        r['cal_close'] = p.evaluate("()=>location.hash"); r['cal_ok'] = p.evaluate("()=>!!document.querySelector('.cal-week')")
        r['cal_scroll'] = [yc, p.evaluate("()=>window.scrollY")]
        p.screenshot(path=f'/workspace/downloads/exam2_v23_live_calendar_{w}.png')
        r['errs'] = errs; r['perrs'] = perrs
        out[f'{w}x{h}'] = r
        p.close()
    b.close()
print(json.dumps(out, ensure_ascii=False, indent=1))
