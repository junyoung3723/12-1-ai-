#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""[pickle-letsgo] v57 검증 — PR #60 5건 반영 후 분할 사이트(로컬/라이브) 확인.

확인: 데이터 개수(전사 103·내장 앱 103·코멘트 180·AI 해설 97), 신규 3회차 화면,
콘솔 오류 0·pageerror 0·가로 넘침 0(390/1280).

실행: python3 tools_verify_v57_1206.py [URL]
  URL 생략 시 로컬 분할본(file://.../deploy/exam2_full/site/index.html)
"""
import json, os, sys
from playwright.sync_api import sync_playwright

OUT = '/workspace/downloads'
ARG = sys.argv[1] if len(sys.argv) > 1 else 'file:///workspace/deploy/exam2_full/site/index.html'
TAG = sys.argv[2] if len(sys.argv) > 2 else 'local'
res = {'url': ARG, 'console': [], 'errors': [], 'checks': {}, 'shots': []}


def check(pg, name, fn):
    try:
        res['checks'][name] = fn()
    except Exception as e:
        res['checks'][name] = 'ERR ' + str(e)[:200]


def hook(pg, tag):
    pg.on('console', lambda m: res['console'].append([tag + m.type, m.text[:220]]) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: res['errors'].append(tag + str(e)[:260]))


def run():
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--no-sandbox'])
        # 데스크톱 1280
        pg = b.new_page(viewport={'width': 1280, 'height': 900})
        hook(pg, 'D:')
        pg.goto(ARG, wait_until='load')
        pg.wait_for_timeout(1200)
        check(pg, 'raw_transcripts', lambda: pg.evaluate('RAW.transcripts.length'))
        check(pg, 'raw_parts_ok', lambda: pg.evaluate('RAW.transcripts.filter(t=>t.body&&t.chars).length'))
        check(pg, 'sapp_len', lambda: pg.evaluate('SAPP.length'))
        check(pg, 'teach_count', lambda: pg.evaluate('TEACH.comments.length'))
        check(pg, 'ainote_len', lambda: pg.evaluate('Object.keys(AINOTE).length'))
        check(pg, 'coverage', lambda: pg.evaluate('RAW.coverage.lessons'))
        check(pg, 'new_ids_present', lambda: pg.evaluate(
            "['px1019p3law','px1020p3kor','bz1023p3kor'].filter(i=>RAW.transcripts.some(t=>t.id===i)).length"))
        check(pg, 'sapp_covers_new', lambda: pg.evaluate(
            "['px1019p3law','px1020p3kor','bz1023p3kor'].filter(i=>SAPP.some(a=>a.lectid===i)).length"))
        check(pg, 'd_overflow', lambda: pg.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth'))
        pg.screenshot(path=os.path.join(OUT, f'exam2_v57_{TAG}_home.png'))
        res['shots'].append(f'downloads/exam2_v57_{TAG}_home.png')

        # 신규 회차 — 10/19 법과사회
        pg.goto(ARG + '#/lecture/px1019p3law/raw', wait_until='load'); pg.wait_for_timeout(800)
        check(pg, 'px1019_body', lambda: pg.eval_on_selector('.sheet-bd', 'e => e.innerText.includes("형법의 보장적 기능") && e.innerText.length > 5000'))
        pg.goto(ARG + '#/lecture/px1019p3law/ai', wait_until='load'); pg.wait_for_timeout(700)
        check(pg, 'px1019_ai', lambda: pg.eval_on_selector('.sheet-bd', 'e => e.innerText.includes("보호적 기능") && e.innerText.includes("죄형법정주의")'))
        check(pg, 'px1019_overflow', lambda: pg.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth'))
        pg.screenshot(path=os.path.join(OUT, f'exam2_v57_{TAG}_px1019.png'))
        res['shots'].append(f'downloads/exam2_v57_{TAG}_px1019.png')
        pg.goto(ARG + '#/lecture/px1019p3law/app', wait_until='load'); pg.wait_for_timeout(1000)
        check(pg, 'px1019_app_iframe', lambda: pg.eval_on_selector_all('#appHost iframe', 'a => a.length'))
        fr = pg.frame_locator('#appHost iframe')
        check(pg, 'px1019_app_bar_btns', lambda: fr.locator('.bar button').count())
        pg.screenshot(path=os.path.join(OUT, f'exam2_v57_{TAG}_px1019_app.png'))
        res['shots'].append(f'downloads/exam2_v57_{TAG}_px1019_app.png')

        # 신규 회차 — 10/20 비시험범위
        pg.goto(ARG + '#/lecture/px1020p3kor/raw', wait_until='load'); pg.wait_for_timeout(700)
        check(pg, 'px1020_label', lambda: pg.eval_on_selector('.sheet-bd', 'e => e.innerText.includes("비시험범위")'))
        check(pg, 'px1020_masked', lambda: pg.eval_on_selector('.sheet-bd', 'e => !/진우|도현|정민|서현/.test(e.innerText)'))
        pg.screenshot(path=os.path.join(OUT, f'exam2_v57_{TAG}_px1020.png'))
        res['shots'].append(f'downloads/exam2_v57_{TAG}_px1020.png')

        # 코멘트
        pg.goto(ARG + '#/comments', wait_until='load'); pg.wait_for_timeout(700)
        check(pg, 'cm_tiles', lambda: pg.eval_on_selector_all('.cm-tile', 'a => a.length'))
        check(pg, 'cm_count', lambda: pg.eval_on_selector('#cmCount', 'e => e.textContent'))
        pg.screenshot(path=os.path.join(OUT, f'exam2_v57_{TAG}_comments.png'))
        res['shots'].append(f'downloads/exam2_v57_{TAG}_comments.png')

        # 내장 앱 목록
        pg.goto(ARG + '#/apps', wait_until='load'); pg.wait_for_timeout(700)
        check(pg, 'apps_tiles', lambda: pg.eval_on_selector_all('[data-lect-app]', 'a => a.length'))
        pg.close()

        # 모바일 390
        m = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        hook(m, 'M:')
        for route, key in [('', 'm_home'), ('#/lecture/px1019p3law/raw', 'm_px1019'), ('#/comments', 'm_comments'), ('#/apps', 'm_apps')]:
            m.goto(ARG + route, wait_until='load'); m.wait_for_timeout(700)
            if route in ('', '#/apps'):
                check(m, key + '_overflow', lambda: m.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth'))
            else:
                check(m, key + '_overflow', lambda: m.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth'))
            m.screenshot(path=os.path.join(OUT, f'exam2_v57_{TAG}_{key}.png'))
            res['shots'].append(f'downloads/exam2_v57_{TAG}_{key}.png')
        m.close()
        b.close()


run()
errs = [c for c in res['console'] if c[0].endswith('error')]
print(json.dumps({'url': res['url'], 'checks': res['checks'], 'console_errors': errs[:10],
                  'page_errors': res['errors'][:10], 'shots': res['shots']}, ensure_ascii=False, indent=1))
