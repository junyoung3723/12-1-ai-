#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""[pickle-letsgo] v53 로컬 검증 — 콘솔 오류·코멘트 UI(검색·타일·열·글꼴)·앱 100·모바일 넘침."""
import json, os, sys
from playwright.sync_api import sync_playwright

ROOT = '/workspace/work-12-1-ai'
HTML = os.path.join(ROOT, 'artifacts', 'exam2-full-1019-1201-app.html')
OUT = '/workspace/downloads'
URL = 'file://' + HTML
res = {'console': [], 'errors': [], 'checks': {}, 'shots': []}


def check(pg, name, fn):
    try:
        res['checks'][name] = fn()
    except Exception as e:
        res['checks'][name] = 'ERR ' + str(e)[:200]


def run():
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--no-sandbox'])
        # ── 데스크톱 1280 ──
        pg = b.new_page(viewport={'width': 1280, 'height': 900})
        pg.on('console', lambda m: res['console'].append([m.type, m.text[:200]]) if m.type in ('error', 'warning') else None)
        pg.on('pageerror', lambda e: res['errors'].append(str(e)[:300]))
        pg.goto(URL, wait_until='load')
        pg.wait_for_timeout(600)
        check(pg, 'home_stats', lambda: pg.eval_on_selector('.cal-stats, .hero', 'e => document.body.innerText.includes("학습앱")'))
        pg.goto(URL + '#/comments', wait_until='load'); pg.wait_for_timeout(500)
        check(pg, 'tiles_all', lambda: pg.eval_on_selector_all('.cm-tile', 'a => a.length'))
        check(pg, 'count_label', lambda: pg.eval_on_selector('#cmCount', 'e => e.textContent'))
        # 검색
        pg.fill('#cmQ', '별표'); pg.wait_for_timeout(250)
        check(pg, 'search_별표', lambda: pg.eval_on_selector_all('.cm-tile', 'a => a.length'))
        pg.fill('#cmQ', '히스타민'); pg.wait_for_timeout(250)
        check(pg, 'search_히스타민', lambda: pg.eval_on_selector_all('.cm-tile', 'a => a.length'))
        pg.fill('#cmQ', ''); pg.wait_for_timeout(200)
        # 과목 필터
        pg.click('[data-cm-subj="정치"]'); pg.wait_for_timeout(250)
        check(pg, 'filter_정치', lambda: pg.eval_on_selector_all('.cm-tile', 'a => a.length'))
        pg.click('[data-cm-subj="전체"]'); pg.wait_for_timeout(200)
        # 열 조절
        check(pg, 'cols3', lambda: pg.eval_on_selector('#cmGrid', 'e => getComputedStyle(e).gridTemplateColumns.split(" ").length'))
        pg.click('[data-cm-cols="4"]'); pg.wait_for_timeout(200)
        check(pg, 'cols4', lambda: pg.eval_on_selector('#cmGrid', 'e => getComputedStyle(e).gridTemplateColumns.split(" ").length'))
        pg.screenshot(path=os.path.join(OUT, 'exam2_v53_comments_grid.png'), full_page=False)
        res['shots'].append('downloads/exam2_v53_comments_grid.png')
        pg.click('[data-cm-cols="3"]'); pg.wait_for_timeout(200)
        # 글꼴·크기
        pg.click('[data-cm-font="serif"]'); pg.wait_for_timeout(150)
        check(pg, 'font_serif', lambda: 'Georgia' in pg.eval_on_selector('#cmGrid', 'e => getComputedStyle(e).fontFamily'))
        pg.click('[data-cm-size="17"]'); pg.wait_for_timeout(150)
        check(pg, 'size_17', lambda: pg.eval_on_selector('#cmGrid', 'e => getComputedStyle(e).fontSize'))
        # 상세 시트
        pg.click('.cm-tile'); pg.wait_for_timeout(300)
        check(pg, 'detail_open', lambda: pg.eval_on_selector_all('.sheet', 'a => a.length'))
        check(pg, 'detail_raw_fold', lambda: pg.eval_on_selector_all('.cm-raw summary', 'a => a.length'))
        pg.click('.sheet [data-close]'); pg.wait_for_timeout(200)
        # 저장 유지
        pg.reload(wait_until='load'); pg.wait_for_timeout(500)
        check(pg, 'persist_font', lambda: 'Georgia' in pg.eval_on_selector('#cmGrid', 'e => getComputedStyle(e).fontFamily'))
        check(pg, 'persist_size', lambda: pg.eval_on_selector('#cmGrid', 'e => getComputedStyle(e).fontSize'))
        pg.click('[data-cm-font="sans"]'); pg.click('[data-cm-size="15"]'); pg.wait_for_timeout(150)
        # 앱 페이지
        pg.goto(URL + '#/apps', wait_until='load'); pg.wait_for_timeout(500)
        check(pg, 'apps_tiles', lambda: pg.eval_on_selector_all('[data-lect-app]', 'a => a.length'))
        pg.click('[data-lect-app]'); pg.wait_for_timeout(900)
        check(pg, 'player_open', lambda: pg.eval_on_selector_all('.sheet', 'a => a.length'))
        check(pg, 'app_iframe', lambda: pg.eval_on_selector_all('#appHost iframe', 'a => a.length'))
        check(pg, 'app_bar', lambda: pg.eval_on_selector('.app-bar b', 'e => e.textContent'))
        # iframe 내부 앱이 뜨는지
        fr = pg.frame_locator('#appHost iframe')
        check(pg, 'app_tabs_inner', lambda: fr.locator('.bar button').count())
        check(pg, 'app_score_inner', lambda: fr.locator('#sc').inner_text())
        fr.locator('.bar button').nth(2).click(); pg.wait_for_timeout(300)
        check(pg, 'app_blank_pane', lambda: fr.locator('#bin').count())
        pg.screenshot(path='/workspace/downloads/exam2_v53_player_app.png')
        res['shots'].append('downloads/exam2_v53_player_app.png')
        pg.click('.sheet [data-close]'); pg.wait_for_timeout(200)
        # 과제 페이지
        pg.goto(URL + '#/tasks', wait_until='load'); pg.wait_for_timeout(400)
        check(pg, 'tasks_cards', lambda: pg.eval_on_selector_all('.cm-fc', 'a => a.length'))
        # 원본 질문 표시
        pg.goto(URL + '#/lecture/t1116p2/src', wait_until='load'); pg.wait_for_timeout(700)
        check(pg, 'src_question', lambda: pg.eval_on_selector('.sheet-bd', 'e => e.innerText.includes("퍼플렉시티에 올린 질문 원문")'))
        check(pg, 'tabs_single_row', lambda: pg.eval_on_selector('.tabs', 'e => new Set([...e.children].map(c => c.offsetTop)).size'))
        pg.close()

        # ── 모바일 390 ──
        m = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        m.on('pageerror', lambda e: res['errors'].append('m:' + str(e)[:200]))
        m.on('console', lambda x: res['console'].append(['m:' + x.type, x.text[:150]]) if x.type == 'error' else None)
        m.goto(URL + '#/comments', wait_until='load'); m.wait_for_timeout(600)
        check(m, 'm_overflow', lambda: m.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth'))
        check(m, 'm_tiles', lambda: m.eval_on_selector_all('.cm-tile', 'a => a.length'))
        check(m, 'm_toolbar_top', lambda: m.eval_on_selector('.cm-toolbar', 'e => Math.round(e.getBoundingClientRect().top)'))
        m.screenshot(path=os.path.join(OUT, 'exam2_v53_comments_mobile.png'))
        res['shots'].append('downloads/exam2_v53_comments_mobile.png')
        m.goto(URL + '#/lecture/t1116p2/app', wait_until='load'); m.wait_for_timeout(900)
        check(m, 'm_tabs_rows', lambda: m.eval_on_selector('.tabs', 'e => new Set([...e.children].map(c => Math.round(c.offsetTop))).size'))
        check(m, 'm_player_overflow', lambda: m.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth'))
        m.screenshot(path='/workspace/downloads/exam2_v53_player_mobile.png')
        res['shots'].append('downloads/exam2_v53_player_mobile.png')
        m.close()
        b.close()


run()
errs = [c for c in res['console'] if c[0].endswith('error')]
print(json.dumps({'checks': res['checks'], 'console_errors': errs[:10], 'page_errors': res['errors'][:10], 'shots': res['shots']},
                 ensure_ascii=False, indent=1))
