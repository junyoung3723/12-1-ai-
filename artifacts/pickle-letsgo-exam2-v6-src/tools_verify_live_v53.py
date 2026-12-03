#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""[pickle-letsgo] v53 라이브 검증 — deed.page 실서빙 기준."""
import json
from playwright.sync_api import sync_playwright

BASE = 'https://exam2-1019-1201.deed.page/'
OUT = '/workspace/downloads'
res = {'checks': {}, 'console': [], 'errors': [], 'shots': []}


def main():
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--no-sandbox'])
        pg = b.new_page(viewport={'width': 1280, 'height': 900})
        pg.on('console', lambda m: res['console'].append([m.type, m.text[:160]]) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: res['errors'].append(str(e)[:200]))
        pg.goto(BASE, wait_until='load'); pg.wait_for_timeout(1500)
        res['checks']['home'] = pg.evaluate('''() => ({lec: (document.body.innerText.match(/강의 \\d+개/)||[''])[0],
            appBtn: !!document.querySelector('a[href="#/apps"]'), cm: !!document.querySelector('a[href="#/comments"]')})''')
        pg.goto(BASE + '#/comments', wait_until='load'); pg.wait_for_timeout(1200)
        res['checks']['comments'] = pg.evaluate('''() => ({tiles: document.querySelectorAll('.cm-tile').length,
            first: (document.querySelector('.cm-clean')||{}).textContent,
            ov: document.documentElement.scrollWidth - document.documentElement.clientWidth})''')
        pg.fill('#cmQ', '별표'); pg.wait_for_timeout(300)
        res['checks']['search'] = pg.eval_on_selector_all('.cm-tile', 'a => a.length')
        pg.fill('#cmQ', ''); pg.wait_for_timeout(200)
        pg.click('.cm-tile'); pg.wait_for_timeout(500)
        res['checks']['detail'] = pg.eval_on_selector_all('.sheet', 'a => a.length')
        pg.click('.sheet [data-close]'); pg.wait_for_timeout(300)
        pg.click('[data-cm-cols="4"]'); pg.wait_for_timeout(250)
        res['checks']['cols4'] = pg.eval_on_selector('#cmGrid', 'e => getComputedStyle(e).gridTemplateColumns.split(" ").length')
        pg.screenshot(path=OUT + '/exam2_v53_comments_grid.png')
        res['shots'].append('downloads/exam2_v53_comments_grid.png')
        # 테마
        for sk in ('folio', 'hix'):
            pg.click('.skindd > summary'); pg.wait_for_timeout(150)
            pg.click('[data-set-skin="%s"]' % sk); pg.wait_for_timeout(400)
            res['checks']['theme_' + sk] = pg.evaluate("({skin:document.documentElement.getAttribute('data-skin'),ov:document.documentElement.scrollWidth-document.documentElement.clientWidth})")
            pg.screenshot(path=OUT + '/exam2_v54_theme_%s_live.png' % sk)
        pg.click('.skindd > summary'); pg.wait_for_timeout(150)
        pg.click('[data-set-skin="studio"]'); pg.wait_for_timeout(300)
        # 앱 목록
        pg.goto(BASE + '#/apps', wait_until='load'); pg.wait_for_timeout(1000)
        res['checks']['apps'] = pg.eval_on_selector_all('[data-lect-app]', 'a => a.length')
        pg.click('[data-lect-app]'); pg.wait_for_timeout(1400)
        res['checks']['app_player'] = pg.evaluate('''() => ({sheet: document.querySelectorAll('.sheet').length,
            iframe: document.querySelectorAll('#appHost iframe').length,
            bar: (document.querySelector('.app-bar b')||{}).textContent})''')
        pg.screenshot(path=OUT + '/exam2_v53_player_app_live.png')
        res['shots'].append('downloads/exam2_v53_player_app_live.png')
        fr = pg.frame_locator('#appHost iframe')
        res['checks']['app_inner'] = [fr.locator('.bar button').count(), fr.locator('#sc').inner_text()]
        fr.locator('.bar button').nth(2).click(); pg.wait_for_timeout(400)
        res['checks']['app_blank'] = fr.locator('#bin').count()
        pg.click('.sheet [data-close]'); pg.wait_for_timeout(300)
        # 과제
        pg.goto(BASE + '#/tasks', wait_until='load'); pg.wait_for_timeout(900)
        res['checks']['tasks'] = pg.eval_on_selector_all('.cm-fc', 'a => a.length')
        # 질문 원문
        pg.goto(BASE + '#/lecture/t1116p2/src', wait_until='load'); pg.wait_for_timeout(1200)
        res['checks']['src_q'] = pg.eval_on_selector('.sheet-bd', 'e => e.innerText.includes("퍼플렉시티에 올린 질문 원문")')
        pg.close()

        m = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        m.on('console', lambda x: res['console'].append(['m', x.text[:160]]) if x.type == 'error' else None)
        m.on('pageerror', lambda e: res['errors'].append('m:' + str(e)[:200]))
        m.goto(BASE + '#/comments', wait_until='load'); m.wait_for_timeout(1400)
        res['checks']['m'] = m.evaluate('''() => ({ov: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            tiles: document.querySelectorAll('.cm-tile').length, cols: getComputedStyle(document.getElementById('cmGrid')).gridTemplateColumns})''')
        m.screenshot(path=OUT + '/exam2_v53_comments_mobile.png')
        res['shots'].append('downloads/exam2_v53_comments_mobile.png')
        m.click('.skindd > summary'); m.wait_for_timeout(150)
        m.click('[data-set-skin="folio"]'); m.wait_for_timeout(400)
        res['checks']['m_folio_ov'] = m.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
        m.screenshot(path=OUT + '/exam2_v54_theme_folio_mobile.png')
        res['checks']['m_folio_tiles'] = m.eval_on_selector_all('.cm-tile', 'a => a.length')
        m.close()
        b.close()
    print(json.dumps(res, ensure_ascii=False, indent=1))


main()
