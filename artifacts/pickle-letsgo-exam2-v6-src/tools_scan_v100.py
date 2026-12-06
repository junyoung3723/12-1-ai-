#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v100 라우트 훑기 — 화면 캡처 + 넘침/오류 요약."""
import threading, json, sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

D = '/workspace/work/12-1-ai-/artifacts'
FILE = sys.argv[1] if len(sys.argv) > 1 else 'exam2-full-1019-1201-app.html'
TAG = sys.argv[2] if len(sys.argv) > 2 else 'scan'
ROUTES = ['#/', '#/today', '#/courses', '#/d3', '#/mock', '#/review', '#/progress', '#/hub',
          '#/study-tools', '#/tools', '#/calendar', '#/archive', '#/apps', '#/info8', '#/cheat',
          '#/comments', '#/tasks', '#/pplx', '#/links', '#/data', '#/scope', '#/plus10', '#/school']


class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=D, **k)
    def log_message(self, *a):
        pass


srv = ThreadingHTTPServer(('127.0.0.1', 0), H)
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = 'http://127.0.0.1:%d/%s' % (srv.server_address[1], FILE)

with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h, vp in [(1280, 900, 'd'), (390, 844, 'm')]:
        pg = b.new_page(viewport={'width': w, 'height': h})
        errs, exc = [], []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: exc.append(str(e)))
        for r in ROUTES:
            pg.goto(base + r); pg.wait_for_timeout(700)
            over = pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')
            empt = pg.evaluate("document.querySelectorAll('.v100-empty-act').length")
            if r in ('#/', '#/data', '#/comments', '#/mock', '#/today', '#/plus10', '#/review', '#/tasks', '#/scope'):
                pg.screenshot(path='/workspace/work/%s-%s%s.png' % (TAG, vp, r.strip('#/').replace('/', '-') or 'home'), full_page=False)
            if over or empt:
                print(vp, r, 'overflow', over, 'emptyActs', empt)
        print(vp, 'console', len(errs), 'exc', len(exc))
        for e in errs[:5]:
            print('  ERR', e[:200])
        for e in exc[:5]:
            print('  EXC', e[:200])
        pg.close()
    b.close()
