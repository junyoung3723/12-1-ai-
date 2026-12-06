#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""추가 화면 확인 — 강의·8단 인포·치트·링크·320px·다른 스킨."""
import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

FILE = '/workspace/work-12-1-ai/artifacts/exam2-full-1019-1201-app.html'
D = os.path.dirname(FILE)


def serve():
    class H(SimpleHTTPRequestHandler):
        def __init__(self, *a, **k):
            super().__init__(*a, directory=D, **k)

        def log_message(self, *a):
            pass

    srv = ThreadingHTTPServer(('127.0.0.1', 0), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return 'http://127.0.0.1:%d/%s' % (srv.server_address[1], os.path.basename(FILE))


url = serve()
from playwright.sync_api import sync_playwright

JOBS = [
    ('#/lecture/h20261019kor', 'lecture', 1280, 900, 0),
    ('#/lecture/h20261019kor/info8', 'info8', 1280, 900, 700),
    ('#/cheat', 'cheat', 1280, 900, 0),
    ('#/links', 'links', 1280, 900, 0),
    ('#/', 'home320', 320, 640, 0),
    ('#/d1', 'd1-320', 320, 640, 0),
    ('#/mock', 'mock', 1280, 900, 0),
]
with sync_playwright() as p:
    b = p.chromium.launch()
    for route, name, w, h, y in JOBS:
        pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=2)
        errs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.goto(url + route)
        pg.reload()
        pg.wait_for_timeout(2600)
        if y:
            pg.evaluate('window.scrollTo(0,%d)' % y)
            pg.wait_for_timeout(700)
        ov = pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')
        pg.screenshot(path='/workspace/downloads/exam2_v104_%s.png' % name)
        print(name, 'overflow', ov, 'errs', errs[:3])
        pg.close()
    # 다른 스킨(스튜디오 라이트) 확인
    pg = b.new_page(viewport={'width': 1280, 'height': 900}, device_scale_factor=1)
    pg.goto(url + '#/')
    pg.wait_for_timeout(1800)
    pg.evaluate("document.querySelector('[data-set-skin=\"studio\"]') ? document.querySelector('[data-set-skin=\"studio\"]').click() : null")
    pg.wait_for_timeout(1400)
    pg.screenshot(path='/workspace/downloads/exam2_v104_skin-studio.png')
    print('studio skin shot')
    b.close()
