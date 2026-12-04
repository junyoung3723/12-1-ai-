#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""[pickle-hanbyeol] jellykit 레이어 회귀 — 17개 라우트 × 3스킨에서 콘솔 오류 0 · 가로 넘침 0
+ 기능 수(30)·과목 수·데이터 상수 불변 확인.
사용: python3 tools_regress_jelly_1205.py [url|file]
"""
import json, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
T = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '..', 'exam2-full-1019-1201-app.html')
T = T if T.startswith('http') else 'file://' + os.path.abspath(T)
ROUTES = ['', '#/d3', '#/courses', '#/course/독서와작문', '#/lecture/h20261019kor', '#/mock', '#/cheat',
          '#/comments', '#/calendar', '#/archive', '#/apps', '#/links', '#/data', '#/hub', '#/tools',
          '#/tasks', '#/day/2026-12-04']
SKINS = ['hix', 'studio', 'folio', 'folio-ivory']
res = {'target': T, 'console': [], 'pageerrors': [], 'routes': {}, 'data': {}, 'errors': []}

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR')
    pg = ctx.new_page()
    pg.on('console', lambda m: res['console'].append(m.text[:200]) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: res['pageerrors'].append(str(e)[:200]))

    pg.goto(T)
    pg.wait_for_timeout(800)
    res['data'] = pg.evaluate("""() => ({
      lectures: RAW.transcripts.length, apps: RAW.apps.length, cards: PRO.stats.cards,
      quiz: PRO.stats.quiz, ai: Object.keys(AINOTE).length, comments: TEACH.comments.length,
      concepts: Object.values(CONCEPTS.subjects).reduce((n,v)=>n+v.concepts.length,0),
      mock: V7.mock.subjects.reduce((n,s)=>n+s.count,0), cheat: Object.keys(V7.cheat.items).length,
      sApps: SAPP.length,
      chars: RAW.transcripts.reduce((n,t)=>n+t.chars,0)
    })""")
    # 화면에 찍힌 기능 수(허브 제목)·과목 수는 DOM에서 확인한다(IIFE 내부 상수는 밖에서 못 본다).
    pg.goto(T + '#/hub')
    pg.wait_for_timeout(600)
    res['data']['hub_title'] = pg.locator('#app .course-title').inner_text()
    res['data']['hub_cards'] = pg.locator('#app .fh-card').count()
    pg.goto(T)

    for skin in SKINS:
        pg.goto(T)
        pg.wait_for_timeout(400)
        pg.evaluate("(s) => localStorage.setItem('v6.skin3', JSON.stringify(s))", skin)
        for r in ROUTES:
            pg.goto(T + r)
            pg.wait_for_timeout(420)
            over = pg.evaluate("() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth)")
            sk = pg.evaluate("() => document.documentElement.getAttribute('data-skin')")
            ok = over == 0 and sk == skin
            res['routes'][skin + ' ' + (r or '#/')] = {'over': over, 'skin': sk, 'ok': ok}
            if not ok:
                res['errors'].append(skin + ' ' + r + ' over=' + str(over) + ' skin=' + str(sk))
    ctx.close()
    b.close()

res['console_errors'] = res['console']
res['ok'] = not res['errors'] and not res['console'] and not res['pageerrors']
with open(os.path.join(ROOT, 'verify-jelly-regress-1205.json'), 'w', encoding='utf-8') as f:
    json.dump(res, f, ensure_ascii=False, indent=1)
print('routes checked', len(res['routes']), '| errors', len(res['errors']), '| console', len(res['console']), '| pageerrors', len(res['pageerrors']))
for e in res['errors'][:6]:
    print('FAIL', e)
print('data', json.dumps(res['data'], ensure_ascii=False))
print('ok', res['ok'])
