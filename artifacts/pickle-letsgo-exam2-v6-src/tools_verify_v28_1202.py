#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-02 v28 검증 — 개념 가이드 24개 · 새 회차 2개 · 전문 교체 7개 · 넘침 0
390×844 / 1280×800, 콘솔 오류 0, 가로 넘침 0, 개념 가이드 상세 열림 확인, 스크린샷 저장.
"""
import json, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
APP = 'file://' + os.path.join(ROOT, '..', 'exam2-full-1019-1201-app.html')
OUT = '/workspace/downloads'
SUBJ = ['독서와작문', '물리학Ⅰ', '정치', '영어Ⅱ', '생명과학', '미적분Ⅰ']
res = {'at': '', 'consoleErrors': 0, 'pageErrors': 0, 'overflow': {}, 'concepts': {}, 'players': {}, 'pass': False}


def overflow(page):
    return page.evaluate("() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)")


def run(width, height, tag):
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--no-sandbox'])
        pg = b.new_page(viewport={'width': width, 'height': height})
        errs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(APP, wait_until='load')
        pg.wait_for_timeout(600)
        res['overflow'][tag + ':home'] = overflow(pg)
        pg.screenshot(path=f'{OUT}/exam2_v28_{tag}_home.png', full_page=False)

        for s in SUBJ:
            pg.goto(APP + '#/course/' + s, wait_until='load')
            pg.wait_for_timeout(400)
            n = pg.locator('.cguide details.cg').count()
            res['concepts'][s] = n
            res['overflow'][tag + ':course:' + s] = overflow(pg)
            if s == '미적분Ⅰ':
                pg.locator('.cguide details.cg').first.locator('summary').click()
                pg.wait_for_timeout(250)
                res['overflow'][tag + ':concept-open'] = overflow(pg)
                pg.screenshot(path=f'{OUT}/exam2_v28_{tag}_concept.png', full_page=False)

        for lid, want in [('t1201p4', 14602), ('tr1130p2', 3366), ('t1126p1', 9379)]:
            pg.goto(APP + '#/lecture/' + lid, wait_until='load')
            pg.wait_for_timeout(500)
            opened = pg.locator('.sheet').count()
            btns = pg.locator('.tabs .tab')
            raw = 0
            for i in range(btns.count()):
                if btns.nth(i).inner_text().strip() == '전사본 원문':
                    btns.nth(i).click()
                    pg.wait_for_timeout(300)
                    raw = len(pg.locator('#rawBody').inner_text())
                    res['overflow'][tag + ':raw:' + lid] = overflow(pg)
                    break
            res['players'][lid] = {'open': opened, 'raw': raw, 'want': want}
            if lid == 't1201p4':
                pg.screenshot(path=f'{OUT}/exam2_v28_{tag}_new_lecture.png', full_page=False)

        res['consoleErrors'] += len([e for e in errs])
        b.close()


run(390, 844, 'm')
run(1280, 800, 'd')
ov = [v for v in res['overflow'].values() if v]
players_ok = all(v['open'] == 1 and v['raw'] >= v['want'] * 0.9 for v in res['players'].values())
res['pass'] = (res['consoleErrors'] == 0 and not ov and players_ok and
               all(n == 4 for n in res['concepts'].values()))
import datetime
res['at'] = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).strftime('%Y-%m-%d %H:%M KST')
json.dump(res, open('/workspace/downloads/exam2_v28_verify.json', 'w'), ensure_ascii=False, indent=1)
print(json.dumps(res, ensure_ascii=False))
sys.exit(0 if res['pass'] else 1)
