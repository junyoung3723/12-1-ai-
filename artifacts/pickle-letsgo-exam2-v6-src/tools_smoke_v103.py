#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v103 빠른 점검 — 로컬 파일을 띄워 콘솔 오류·라우트·D-1 화면을 훑는다."""
import os
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

FILE = sys.argv[1] if len(sys.argv) > 1 else '/workspace/work-12-1-ai/artifacts/exam2-full-1019-1201-app.html'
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

with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h, tag in [(1280, 900, 'desktop'), (390, 844, 'mobile')]:
        pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=2)
        errs, exc = [], []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: exc.append(str(e)))
        pg.goto(url + '#/d1')
        pg.wait_for_timeout(2500)
        info = pg.evaluate("""(() => {
          const q = (s) => document.querySelector(s);
          const cards = document.querySelectorAll('.d1x-card').length;
          const ox = document.querySelectorAll('[data-d1-ans]').length;
          const canvas = q('#scroll-bg-canvas');
          return {
            cards, ox,
            cta: !!q('.d1x-cta'),
            canvas: canvas ? [canvas.width, canvas.height, canvas.style.width, canvas.style.height] : null,
            dataBg: document.documentElement.getAttribute('data-bg'),
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            h1: (q('.d1x-h1') || {}).innerText || '',
            cd: (q('#d1xCd') || {}).textContent || '',
            swift: document.querySelectorAll('.d1x-swprev span').length,
            trap: document.querySelectorAll('.d1x-traplist li').length,
            memo: document.querySelectorAll('.d1x-memo').length,
            chk: document.querySelectorAll('.d1x-chk').length,
            quizQ: (q('.d1x-qtext') || {}).textContent || '',
            quizU: (q('.d1x-qunit') || {}).textContent || '',
          };
        })()""")
        print(tag, 'D1', info)
        print(tag, 'errs', errs[:5], 'exc', exc[:5])
        pg.screenshot(path='/workspace/downloads/exam2_v103_smoke_%s.png' % tag, full_page=False)
        # 홈
        pg.goto(url + '#/')
        pg.wait_for_timeout(1800)
        home = pg.evaluate("""(() => ({
          cta: !!document.querySelector('.d1x-cta'),
          ctaText: (document.querySelector('.d1x-cta') || {}).innerText || '',
          banners: [...document.querySelectorAll('.v99-bn')].filter(e => e.offsetParent !== null).length,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          badge: (document.getElementById('v97-badge') || {}).innerText || '',
        }))()""")
        print(tag, 'HOME', home)
        pg.screenshot(path='/workspace/downloads/exam2_v103_smoke_home_%s.png' % tag, full_page=False)
        print(tag, 'errs2', errs[:8], 'exc2', exc[:5])
    b.close()
