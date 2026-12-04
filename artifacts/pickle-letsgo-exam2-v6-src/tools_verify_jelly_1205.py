#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""[pickle-hanbyeol] jellykit 레이어 검증 — ⌘K 팔레트·이어보기/핀·도구함 번호·전사본 읽기
시간·데이터 관리·서술형 Diff·계산기·단위 변환.

사용: python3 tools_verify_jelly_1205.py [url|file]
결과: verify-jelly-1205.json · 스크린샷 work/folio-shots/jellykit_applied_*.png
"""
import json, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
T = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '..', 'exam2-full-1019-1201-app.html')
T = T if T.startswith('http') else 'file://' + os.path.abspath(T)
SHOT_DIR = '/workspace/work/folio-shots'
os.makedirs(SHOT_DIR, exist_ok=True)
OUT = os.path.join(ROOT, 'verify-jelly-1205.json')

res = {'target': T, 'console': [], 'pageerrors': [], 'external': [], 'checks': {}, 'errors': []}


def check(name, ok, detail=None):
    res['checks'][name] = {'ok': bool(ok), 'detail': detail}
    if not ok:
        res['errors'].append(name + (' :: ' + str(detail) if detail else ''))


def new_page(browser, w, h, scheme='dark'):
    ctx = browser.new_context(viewport={'width': w, 'height': h}, color_scheme=scheme,
                              locale='ko-KR', timezone_id='Asia/Seoul')
    page = ctx.new_page()
    page.on('console', lambda m: res['console'].append({'type': m.type, 'text': m.text[:300]}) if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: res['pageerrors'].append(str(e)[:300]))
    page.on('request', lambda r: res['external'].append(r.url[:160]) if not r.url.startswith(('file://', 'data:', 'blob:')) else None)
    return ctx, page


OVERFLOW_JS = """() => ({
  docW: document.documentElement.scrollWidth,
  winW: window.innerWidth,
  over: Math.max(0, document.documentElement.scrollWidth - window.innerWidth)
})"""


def run():
    with sync_playwright() as p:
        b = p.chromium.launch()

        # ───────── 데스크톱 1440×900 ─────────
        ctx, page = new_page(b, 1440, 900)
        page.goto(T)
        page.wait_for_timeout(900)

        check('home_rendered', page.locator('#app .brief').count() > 0)
        check('search_button', page.locator('.hdr [data-jk-palette]').count() > 0)
        check('continue_section', page.locator('#app .jk-cont-sec').count() == 1)
        o = page.evaluate(OVERFLOW_JS)
        check('home_no_overflow_desktop', o['over'] == 0, o)
        page.screenshot(path=os.path.join(SHOT_DIR, 'jellykit_home_after.png'))

        # 빈 상태 카피
        empty = page.locator('#app .jk-cont-empty').inner_text() if page.locator('#app .jk-cont-empty').count() else ''
        check('empty_state_copy', '이렇게 채웁니다' in empty, empty[:60])

        # ───────── ⌘K 팔레트 ─────────
        page.click('.hdr [data-jk-palette]')
        page.wait_for_timeout(350)
        check('palette_open', page.locator('.jk-pal').count() == 1)
        check('palette_focus', page.evaluate("() => document.activeElement && document.activeElement.id") == 'jkPalQ')
        page.screenshot(path=os.path.join(SHOT_DIR, 'jellykit_palette_empty.png'))
        page.fill('#jkPalQ', '축전기')
        page.wait_for_timeout(400)
        rows = page.locator('.jk-pal [data-jk-row]').count()
        check('palette_query_rows', rows > 0, rows)
        page.screenshot(path=os.path.join(SHOT_DIR, 'jellykit_palette_query.png'))
        groups = page.locator('.jk-pal .jk-pal-group').all_inner_texts()
        check('palette_grouped', any('강의' in g for g in groups), groups)

        # Enter로 즉시 이동 → 강의 플레이어
        page.keyboard.press('Enter')
        page.wait_for_timeout(700)
        check('palette_enter_opens_lecture', page.locator('.sheet .tabs').count() == 1)
        check('palette_closed_after_enter', page.locator('.jk-pal').count() == 0)

        # ───────── 플레이어: 읽기 시간 · 핀 ─────────
        rt = page.locator('.sheet .jk-rt').inner_text() if page.locator('.sheet .jk-rt').count() else ''
        check('read_time_chip', '분당 500자' in rt and '분' in rt, rt)
        check('player_pin_button', page.locator('.sheet-ft [data-jk-pin]').count() == 1)
        page.screenshot(path=os.path.join(SHOT_DIR, 'jellykit_player_meta.png'))
        page.click('.sheet-ft [data-jk-pin]')
        page.wait_for_timeout(250)
        pinned = page.evaluate("() => JSON.parse(localStorage.getItem('v6.jk.pin') || '[]')")
        check('pin_saved', len(pinned) == 1, pinned)

        # 전사본 원문 탭
        page.click('.sheet .tab[data-tab="raw"]')
        page.wait_for_timeout(300)
        check('raw_tab_body', page.locator('#rawBody').count() == 1)

        # 닫고 홈 복귀
        page.click('.sheet-ft [data-close]')
        page.wait_for_timeout(700)
        check('back_home', page.locator('#app .brief').count() > 0)
        rec = page.evaluate("() => JSON.parse(localStorage.getItem('v6.jk.recent') || '[]')")
        check('recent_saved', len(rec) >= 1 and rec[0]['k'] == 'lec', rec[:2])
        check('pin_card_on_home', page.locator('#app .jk-cont .jk-pin.on').count() >= 1)
        check('continue_cards', page.locator('#app .jk-cont').count() >= 1)
        page.screenshot(path=os.path.join(SHOT_DIR, 'jellykit_home_continue.png'))

        # 이어보기 카드 클릭 → 같은 회차 다시 열림
        page.click('#app .jk-cont-link')
        page.wait_for_timeout(700)
        check('continue_click_opens', page.locator('.sheet .tabs').count() == 1)
        page.click('.sheet-ft [data-close]')
        page.wait_for_timeout(500)

        # ───────── 도구함 ─────────
        page.goto(T + '#/tools')
        page.wait_for_timeout(900)
        check('tools_local_badge', page.locator('#app .course-head .jk-local').count() == 1)
        check('tools_recommended', page.locator('#app .jk-rec-card').count() == 8)
        nums = page.locator('#app button.tool[data-tool] .jk-no').all_inner_texts()
        check('tools_numbered', len(nums) >= 22 and nums[0] == '01', nums[:4])
        tags = page.locator('#app button.tool[data-tool] .jk-tag').all_inner_texts()
        check('tools_tagged', len(tags) == len(nums), tags[:6])
        o = page.evaluate(OVERFLOW_JS)
        check('tools_no_overflow', o['over'] == 0, o)
        page.screenshot(path=os.path.join(SHOT_DIR, 'jellykit_tools_index.png'), full_page=False)

        # ───────── 서술형 Diff ─────────
        page.click('#app button.tool[data-tool="diff"]')
        page.wait_for_timeout(400)
        check('diff_sheet', page.locator('#jkDiffA').count() == 1)
        check('tools_status_bar', page.locator('.sheet-ft .jk-status').count() == 1)
        page.select_option('#jkDiffPick', index=1)
        page.wait_for_timeout(200)
        page.fill('#jkDiffA', '첫째, 축전기는 전하를 저장한다.\n둘째, 전기용량은 Q/V다.\n셋째, 유전체를 넣으면 늘어난다.')
        page.wait_for_timeout(500)
        sum_txt = page.locator('.jk-diff-sum').inner_text() if page.locator('.jk-diff-sum').count() else ''
        check('diff_summary', '일치' in sum_txt and '일치율' in sum_txt, sum_txt.replace('\n', ' ')[:80])
        addrows = page.locator('.jk-dl-row.add').count()
        delrows = page.locator('.jk-dl-row.del').count()
        check('diff_rows_marks', addrows + delrows > 0, [addrows, delrows])
        kw = page.locator('.jk-kw').count()
        check('diff_keyword_check', kw > 0, kw)
        page.screenshot(path=os.path.join(SHOT_DIR, 'jellykit_diff.png'))
        # 공백 무시 토글
        page.uncheck('#jkDiffWS')
        page.wait_for_timeout(400)
        check('diff_ws_toggle', page.locator('.jk-diff-sum').count() == 1)
        page.check('#jkDiffWS')
        page.click('.sheet-ft [data-close]')
        page.wait_for_timeout(400)

        # ───────── 계산기 ─────────
        page.click('#app button.tool[data-tool="calc"]')
        page.wait_for_timeout(400)
        page.fill('#jkExpr', 'sin(30)+2^3*sqrt(9)')
        page.wait_for_timeout(300)
        prev = page.locator('#jkPrev').inner_text()
        check('calc_preview', '24.5' in prev, prev)
        page.keyboard.press('Enter')
        page.wait_for_timeout(300)
        hist = page.locator('#jkHist .jk-hist-row').count()
        check('calc_history', hist >= 1, hist)
        page.click('[data-jk-deg="0"]')
        page.fill('#jkExpr', 'sin(pi/2)')
        page.wait_for_timeout(300)
        check('calc_rad', '1' in page.locator('#jkPrev').inner_text(), page.locator('#jkPrev').inner_text())
        page.screenshot(path=os.path.join(SHOT_DIR, 'jellykit_calc.png'))
        # 키패드 입력
        page.fill('#jkExpr', '')
        page.click('[data-jk-ins="7"]')
        page.click('[data-jk-ins="*"]')
        page.click('[data-jk-ins="6"]')
        page.wait_for_timeout(200)
        check('calc_keypad', page.locator('#jkPrev').inner_text().replace(' ', '') == '=42', page.locator('#jkPrev').inner_text())
        page.click('.sheet-ft [data-close]')
        page.wait_for_timeout(400)

        # ───────── 단위 변환 ─────────
        page.click('#app button.tool[data-tool="units"]')
        page.wait_for_timeout(500)
        out = page.locator('#jkUnitOut').inner_text()
        check('units_default', '0.01' in out, out.replace('\n', ' '))
        page.click('[data-jk-cat="전기용량"]')
        page.wait_for_timeout(300)
        page.select_option('#jkUnitFrom', 'μF')
        page.select_option('#jkUnitTo', 'F')
        page.fill('#jkUnitVal', '470')
        page.wait_for_timeout(300)
        u = page.locator('#jkUnitOut').inner_text()
        check('units_uf_to_f', '0.00047' in u or '4.7e-4' in u, u.replace('\n', ' '))
        page.click('[data-jk-cat="온도"]')
        page.wait_for_timeout(250)
        page.select_option('#jkUnitFrom', '°C')
        page.select_option('#jkUnitTo', '°F')
        page.fill('#jkUnitVal', '100')
        page.wait_for_timeout(300)
        t = page.locator('#jkUnitOut').inner_text()
        check('units_temp', '212' in t, t.replace('\n', ' '))
        page.screenshot(path=os.path.join(SHOT_DIR, 'jellykit_units.png'))
        page.click('.sheet-ft [data-close]')
        page.wait_for_timeout(400)

        # ───────── 데이터 관리 ─────────
        page.click('#app button.tool[data-tool="storage"]')
        page.wait_for_timeout(400)
        check('storage_rows', page.locator('.jk-store-row').count() >= 3)
        check('storage_total', page.locator('.jk-store-hd b').count() == 1)
        page.screenshot(path=os.path.join(SHOT_DIR, 'jellykit_storage.png'))
        # 2단계 확인: 첫 클릭은 확인 버튼만, 실제 삭제는 두 번째
        before = page.evaluate("() => localStorage.getItem('v6.jk.pin') !== null")
        page.click('[data-jk-wipe]')
        page.wait_for_timeout(200)
        check('wipe_two_step', page.locator('[data-jk-wipe-yes]').count() == 1)
        after_first = page.evaluate("() => localStorage.getItem('v6.jk.pin') !== null")
        check('wipe_not_yet', before == after_first)
        page.click('[data-jk-wipe-no]')
        page.wait_for_timeout(200)
        check('wipe_cancel', page.locator('[data-jk-wipe-yes]').count() == 0)
        # 항목 삭제 2단계
        page.click('.jk-store-row [data-jk-key-del]')
        page.wait_for_timeout(150)
        check('key_del_two_step', page.locator('[data-jk-key-yes]').count() == 1)
        page.click('[data-jk-key-no]')
        page.wait_for_timeout(200)
        check('key_del_cancel', page.locator('[data-jk-key-yes]').count() == 0)
        # 실제 전체 삭제 → 기록 0
        page.click('[data-jk-wipe]')
        page.wait_for_timeout(150)
        page.click('[data-jk-wipe-yes]')
        page.wait_for_timeout(300)
        left = page.evaluate("() => Object.keys(localStorage).filter(k => k.indexOf('v6.') === 0).length")
        check('wipe_all_clears', left == 0, left)
        page.click('.sheet-ft [data-close]')
        page.wait_for_timeout(300)

        # 데이터 불변: 데이터 const 해시가 같아야 한다
        datahash = page.evaluate("""() => {
          const parts = [JSON.stringify(PRO.stats), RAW.transcripts.length, RAW.apps.length,
            Object.keys(AINOTE).length, TEACH.comments.length, V7.mock.subjects.length, SAPP.length];
          return parts.join('|');
        }""")
        res['data_sig'] = datahash

        # ───────── 다크/라이트 · 스킨 전환 ─────────
        for skin in ['hix', 'studio', 'folio', 'folio-ivory']:
            page.evaluate("(s) => { localStorage.setItem('v6.skin3', JSON.stringify(s)); }", skin)
            page.goto('about:blank')
            page.goto(T + '#/tools')
            page.wait_for_timeout(900)
            sk = page.evaluate("() => document.documentElement.getAttribute('data-skin')")
            o = page.evaluate(OVERFLOW_JS)
            check('skin_' + skin, sk == skin and o['over'] == 0, [sk, o])
            if skin in ('hix', 'folio-ivory'):
                page.screenshot(path=os.path.join(SHOT_DIR, 'jellykit_tools_' + skin + '.png'))
        # 팔레트도 스킨에서 열리는지
        page.click('.hdr [data-jk-palette]')
        page.wait_for_timeout(300)
        o = page.evaluate(OVERFLOW_JS)
        check('palette_skin_ok', page.locator('.jk-pal').count() == 1 and o['over'] == 0, o)
        page.keyboard.press('Escape')
        page.wait_for_timeout(200)
        check('palette_escape', page.locator('.jk-pal').count() == 0)

        # ───────── 모바일 390×844 ─────────
        mctx, mp = new_page(b, 390, 844)
        mp.goto(T)
        mp.wait_for_timeout(900)
        o = mp.evaluate(OVERFLOW_JS)
        check('mobile_home_no_overflow', o['over'] == 0, o)
        check('mobile_search_button', mp.locator('.hdr [data-jk-palette]').count() == 1)
        mp.screenshot(path=os.path.join(SHOT_DIR, 'jellykit_applied_mobile.png'))
        mp.click('.hdr [data-jk-palette]')
        mp.wait_for_timeout(400)
        box = mp.evaluate("""() => {
          const r = document.querySelector('.jk-pal .jk-row');
          const b = r ? r.getBoundingClientRect() : null;
          return b ? {w: b.width, h: b.height} : null;
        }""")
        check('mobile_palette_rows_44', box and box['h'] >= 44, box)
        o = mp.evaluate(OVERFLOW_JS)
        check('mobile_palette_no_overflow', o['over'] == 0, o)
        mp.screenshot(path=os.path.join(SHOT_DIR, 'jellykit_palette_mobile.png'))
        mp.fill('#jkPalQ', '정족수')
        mp.wait_for_timeout(400)
        check('mobile_palette_query', mp.locator('.jk-pal [data-jk-row]').count() > 0)
        mp.keyboard.press('Escape')
        mp.goto(T + '#/tools')
        mp.wait_for_timeout(900)
        o = mp.evaluate(OVERFLOW_JS)
        check('mobile_tools_no_overflow', o['over'] == 0, o)
        mp.screenshot(path=os.path.join(SHOT_DIR, 'jellykit_tools_mobile.png'))
        # 모바일 Diff 시트
        mp.click('#app button.tool[data-tool="diff"]')
        mp.wait_for_timeout(400)
        o = mp.evaluate(OVERFLOW_JS)
        check('mobile_diff_no_overflow', o['over'] == 0, o)
        mp.screenshot(path=os.path.join(SHOT_DIR, 'jellykit_diff_mobile.png'))
        mctx.close()

        # 데스크톱 최종 스크린샷(라이트·다크 홈)
        for theme, name in (('dark', 'jellykit_applied_desktop.png'), ('light', 'jellykit_applied_desktop_light.png')):
            tctx, tp = new_page(b, 1440, 900, 'light' if theme == 'light' else 'dark')
            tp.goto(T)
            tp.evaluate("(th) => { localStorage.setItem('v6.theme', JSON.stringify(th)); }", theme)
            tp.goto(T)
            tp.wait_for_timeout(900)
            o = tp.evaluate(OVERFLOW_JS)
            check('home_' + theme + '_overflow', o['over'] == 0, o)
            tp.screenshot(path=os.path.join(SHOT_DIR, name))
            tctx.close()

        ctx.close()
        b.close()


run()

res['console_errors'] = [c for c in res['console'] if c['type'] == 'error']
check('console_error_0', len(res['console_errors']) == 0, res['console_errors'][:3])
check('pageerror_0', len(res['pageerrors']) == 0, res['pageerrors'][:3])
check('external_requests_0', len(res['external']) == 0, res['external'][:5])

with open(OUT, 'w', encoding='utf-8') as f:
    json.dump(res, f, ensure_ascii=False, indent=1)
print('checks', len(res['checks']), '| failed', len(res['errors']))
for k, v in res['checks'].items():
    if not v['ok']:
        print('FAIL', k, v['detail'])
print('console errors', len(res['console_errors']), '| pageerrors', len(res['pageerrors']), '| external', len(res['external']))
print('saved', OUT)
