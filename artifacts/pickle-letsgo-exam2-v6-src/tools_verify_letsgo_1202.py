#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""[pickle-letsgo] PR #35 총괄 독립 검증 — 과목/캘린더 → 강의 열기·닫기 = 원래 화면·스크롤 복원

한별 피클의 tools_verify_1202.py 와 별개로, 브리프가 지정한 동선을 직접 다시 짠다.
- 과목 뷰: 아래로 스크롤 → 강의 버튼 → #/lecture/<id> 상세가 뜨고 홈으로 안 감
  → 닫기(✕) → 같은 과목 뷰·같은 스크롤
- 캘린더 뷰: 스크롤 → 칸 버튼 → 상세 → 닫기 → 같은 캘린더·같은 스크롤
- 브라우저 뒤로 가기 → 과목/캘린더로 복귀(홈 아님)
- 새 탭에서 #/lecture/<id> 딥링크 → 상세가 열림, 닫으면 홈
- 강의에서 탭 전환 후 닫기 → 원래 화면 유지
사용: python3 tools_verify_letsgo_1202.py [html경로]
"""
import json, os, sys, datetime
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
WS = os.path.abspath(os.path.join(ROOT, '..', '..', '..', '..'))
TARGET = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.join(
    REPO, 'artifacts', 'exam2-full-1019-1201-app.html')
OUT = os.path.join(ROOT, 'verify-letsgo-1202.json')


def scroll_to_lecture(page, want_y):
    """과목 뷰에서 강의 버튼이 화면 안에 오도록 스크롤하고 그 위치를 돌려준다."""
    page.evaluate("y => window.scrollTo(0, y)", want_y)
    page.wait_for_timeout(120)
    return page.evaluate("() => window.scrollY")


def run(pw, w, h, tag):
    browser = pw.chromium.launch(args=['--no-sandbox'])
    ctx = browser.new_context(viewport={'width': w, 'height': h}, locale='ko-KR')
    page = ctx.new_page()
    errs, perrs = [], []
    page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: perrs.append(str(e)))
    base = 'file://' + TARGET
    r = {}

    # ---------- 1) 과목 뷰 → 강의 → 닫기 ----------
    page.goto(base + '#/course/' + '%EB%AC%BC%EB%A6%AC%ED%95%99%E2%85%A0', wait_until='load')
    page.wait_for_timeout(500)
    y0 = scroll_to_lecture(page, 1400)
    btn = page.locator('button.lecture[data-lect]').nth(2)
    lid = btn.get_attribute('data-lect')
    btn.scroll_into_view_if_needed()
    page.wait_for_timeout(100)
    y1 = page.evaluate("() => window.scrollY")
    btn.click()
    page.wait_for_timeout(350)
    r['course_lecture_id'] = lid
    r['course_hash'] = page.evaluate("() => location.hash")
    r['course_player_open'] = page.evaluate("() => !!document.querySelector('.sheet .player, .sheet [id=\"plBody\"]')")
    r['course_player_title'] = page.evaluate("() => (document.querySelector('#plTitle, .pl-title, .sheet h2')||{}).textContent")
    r['course_not_home'] = page.evaluate("() => !document.querySelector('main .hero, main .home-hero')")
    page.click('[data-close]')
    page.wait_for_timeout(450)
    r['close_hash'] = page.evaluate("() => location.hash")
    r['close_still_course'] = page.evaluate("() => !!document.querySelector('main .course-title')")
    r['close_no_sheet'] = page.evaluate("() => !document.querySelector('.sheet')")
    y2 = page.evaluate("() => window.scrollY")
    r['scroll_before'] = y1
    r['scroll_after'] = y2
    r['scroll_restored'] = abs(y2 - y1) <= 4

    # ---------- 2) 브라우저 뒤로 가기 ----------
    page.locator('button.lecture[data-lect]').nth(4).click()
    page.wait_for_timeout(350)
    r['back_open'] = page.evaluate("() => location.hash.indexOf('#/lecture/') === 0")
    page.go_back()
    page.wait_for_timeout(450)
    r['back_hash'] = page.evaluate("() => location.hash")
    r['back_still_course'] = page.evaluate("() => !!document.querySelector('main .course-title')")

    # ---------- 3) 캘린더 뷰 ----------
    page.goto(base + '#/calendar', wait_until='load')
    page.wait_for_timeout(500)
    cell = page.locator('button.cal-cell.has[data-lect]').nth(6)
    cell.scroll_into_view_if_needed()
    page.wait_for_timeout(120)
    yc = page.evaluate("() => window.scrollY")
    cid = cell.get_attribute('data-lect')
    cell.click()
    page.wait_for_timeout(350)
    r['cal_lecture_id'] = cid
    r['cal_hash'] = page.evaluate("() => location.hash")
    r['cal_player_open'] = page.evaluate("() => !!document.querySelector('.sheet [id=\"plBody\"]')")
    page.click('[data-close]')
    page.wait_for_timeout(450)
    r['cal_close_hash'] = page.evaluate("() => location.hash")
    r['cal_still_calendar'] = page.evaluate("() => !!document.querySelector('.cal-week') && !document.querySelector('.hero')")
    yc2 = page.evaluate("() => window.scrollY")
    r['cal_scroll_before'] = yc
    r['cal_scroll_after'] = yc2
    r['cal_scroll_restored'] = abs(yc2 - yc) <= 4

    # ---------- 4) 딥링크 (새 탭에서 첫 진입) ----------
    page2 = ctx.new_page()
    page2.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    page2.on('pageerror', lambda e: perrs.append(str(e)))
    page2.goto(base + '#/lecture/t1124p7', wait_until='load')
    page2.wait_for_timeout(600)
    r['deeplink_hash'] = page2.evaluate("() => location.hash")
    r['deeplink_open'] = page2.evaluate("() => !!document.querySelector('.sheet [id=\"plBody\"]')")
    page2.click('[data-close]')
    page2.wait_for_timeout(500)
    r['deeplink_close_hash'] = page2.evaluate("() => location.hash")
    r['deeplink_close_home'] = page2.evaluate("() => location.hash === '#/' || location.hash === ''")
    page2.close()
    # ---------- 5) 탭 전환 뒤 닫기 ----------
    page.goto(base + '#/course/' + '%EC%A0%95%EC%B9%98', wait_until='load')
    page.wait_for_timeout(450)
    page.evaluate("() => window.scrollTo(0, 900)")
    page.wait_for_timeout(100)
    page.locator('button.lecture[data-lect]').nth(1).scroll_into_view_if_needed()
    page.wait_for_timeout(150)
    ys = page.evaluate("() => window.scrollY")
    page.locator('button.lecture[data-lect]').nth(1).click()
    page.wait_for_timeout(300)
    page.click('[data-tab="quiz"]')
    page.wait_for_timeout(200)
    r['tab_switch_ok'] = page.evaluate("() => !!document.querySelector('#plBody .quiz, #plBody .qcard, #plBody')")
    page.click('[data-close]')
    page.wait_for_timeout(450)
    r['tab_close_still_course'] = page.evaluate("() => !!document.querySelector('main .course-title')")
    r['tab_close_scroll'] = page.evaluate("() => window.scrollY")
    r['tab_scroll_before'] = ys
    r['tab_scroll_restored'] = abs(page.evaluate("() => window.scrollY") - ys) <= 4

    r['console_errors'] = errs
    r['page_errors'] = perrs
    r['overflow'] = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
    ctx.close()
    browser.close()

    ok_keys = ['course_player_open', 'course_not_home', 'close_still_course', 'close_no_sheet', 'scroll_restored',
               'back_open', 'back_still_course', 'cal_player_open', 'cal_still_calendar', 'cal_scroll_restored',
               'deeplink_open', 'deeplink_close_home', 'tab_close_still_course', 'tab_scroll_restored']
    r['pass'] = all(r.get(k) for k in ok_keys) and not errs and not perrs and r['overflow'] <= 0
    return {tag: r}


def main():
    with sync_playwright() as pw:
        m = run(pw, 390, 844, 'mobile')
        d = run(pw, 1280, 800, 'desktop')
    rep = {'at': datetime.datetime.now().astimezone().strftime('%Y-%m-%d %H:%M %Z'),
           'target': os.path.relpath(TARGET, REPO), 'views': {**m, **d}}
    rep['pass'] = m['mobile']['pass'] and d['desktop']['pass']
    json.dump(rep, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(json.dumps(rep, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()
