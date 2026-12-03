#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""[pickle-letsgo] v54 테마 6종 검증 — 데스크톱/390 각 테마 콘솔·넘침·적용 확인."""
import json, os
from playwright.sync_api import sync_playwright

HTML = '/workspace/work-12-1-ai/artifacts/exam2-full-1019-1201-app.html'
URL = 'file://' + HTML
OUT = '/workspace/downloads'
SKINS = ['studio', 'folio', 'hix', 'sepia', 'crisp', 'midnight']
res = {'checks': {}, 'console': [], 'errors': [], 'shots': []}


def main():
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--no-sandbox'])
        pg = b.new_page(viewport={'width': 1280, 'height': 900})
        pg.on('console', lambda m: res['console'].append([m.type, m.text[:160]]) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: res['errors'].append(str(e)[:200]))
        pg.goto(URL + '#/comments', wait_until='load'); pg.wait_for_timeout(500)
        for sk in SKINS:
            pg.click('.skindd > summary'); pg.wait_for_timeout(120)
            pg.click('[data-set-skin="%s"]' % sk); pg.wait_for_timeout(350)
            res['checks'][sk] = pg.evaluate('''() => {
              const de = document.documentElement;
              const cs = getComputedStyle(document.body);
              const grid = document.getElementById('cmGrid');
              return {skin: de.getAttribute('data-skin'), bg: cs.backgroundColor,
                      tiles: document.querySelectorAll('.cm-tile').length,
                      ov: de.scrollWidth - de.clientWidth,
                      acc: getComputedStyle(de).getPropertyValue('--acc').trim()};
            }''')
        # 테마 저장 유지
        pg.reload(wait_until='load'); pg.wait_for_timeout(500)
        res['checks']['persist'] = pg.evaluate("document.documentElement.getAttribute('data-skin')")
        # FOLIO 스크린샷(데스크톱)
        pg.click('.skindd > summary'); pg.wait_for_timeout(120)
        pg.click('[data-set-skin="folio"]'); pg.wait_for_timeout(300)
        pg.screenshot(path=os.path.join(OUT, 'exam2_v54_theme_folio_desktop.png'))
        res['shots'].append('downloads/exam2_v54_theme_folio_desktop.png')
        pg.click('.skindd > summary'); pg.wait_for_timeout(120)
        pg.click('[data-set-skin="hix"]'); pg.wait_for_timeout(300)
        pg.screenshot(path=os.path.join(OUT, 'exam2_v54_theme_hix_desktop.png'))
        res['shots'].append('downloads/exam2_v54_theme_hix_desktop.png')
        pg.close()

        m = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        m.on('pageerror', lambda e: res['errors'].append('m:' + str(e)[:200]))
        m.on('console', lambda x: res['console'].append(['m', x.text[:160]]) if x.type == 'error' else None)
        m.goto(URL + '#/comments', wait_until='load'); m.wait_for_timeout(500)
        res['checks']['m_studio_ov'] = m.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
        for sk in ['folio', 'sepia', 'crisp', 'midnight']:
            m.click('.skindd > summary'); m.wait_for_timeout(120)
            m.click('[data-set-skin="%s"]' % sk); m.wait_for_timeout(300)
            res['checks']['m_' + sk] = m.evaluate('''() => ({skin: document.documentElement.getAttribute('data-skin'),
                ov: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                tiles: document.querySelectorAll('.cm-tile').length})''')
        m.click('.skindd > summary'); m.wait_for_timeout(120)
        m.click('[data-set-skin="folio"]'); m.wait_for_timeout(300)
        m.screenshot(path=os.path.join(OUT, 'exam2_v54_theme_folio_mobile.png'))
        res['shots'].append('downloads/exam2_v54_theme_folio_mobile.png')
        # 플레이어(앱 탭) — 새벽 테마
        m.click('.skindd > summary'); m.wait_for_timeout(120)
        m.click('[data-set-skin="sepia"]'); m.wait_for_timeout(250)
        m.goto(URL + '#/lecture/t1116p2/app', wait_until='load'); m.wait_for_timeout(800)
        res['checks']['m_player_sepia_ov'] = m.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
        m.screenshot(path=os.path.join(OUT, 'exam2_v54_player_sepia_mobile.png'))
        res['shots'].append('downloads/exam2_v54_player_sepia_mobile.png')
        m.close()
        b.close()
    print(json.dumps(res, ensure_ascii=False, indent=1))


main()
