#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""배경만 보기 — #app을 잠시 투명하게 해 캔버스(3D 다크 배경)를 확인한다."""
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
    pg = b.new_page(viewport={'width': 1280, 'height': 900}, device_scale_factor=2)
    pg.goto(url + '#/d1')
    pg.wait_for_timeout(2500)
    print('canvas px', pg.evaluate("[document.getElementById('scroll-bg-canvas').width, document.getElementById('scroll-bg-canvas').height]"))
    print('sample', pg.evaluate("""(() => {
      const c = document.getElementById('scroll-bg-canvas');
      const ctx = c.getContext('2d');
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      let sum = 0, mx = 0;
      for (let i = 0; i < d.length; i += 4 * 997) { const v = d[i] + d[i+1] + d[i+2]; sum += v; if (v > mx) mx = v; }
      return { n: Math.floor(d.length / (4*997)), avg: Math.round(sum / Math.floor(d.length/(4*997)) / 3), max: mx };
    })()"""))
    pg.evaluate("document.getElementById('app').style.opacity='0'")
    pg.wait_for_timeout(400)
    for i, y in enumerate([0, 900, 2400, 4200]):
        pg.evaluate("window.scrollTo(0,%d)" % y)
        pg.wait_for_timeout(700)
        pg.screenshot(path='/workspace/downloads/exam2_v103_bg_%d.png' % i)
    # 스크롤에 따라 실제로 달라지는지
    pg.evaluate("window.scrollTo(0,0)")
    pg.wait_for_timeout(500)
    a = pg.evaluate("document.getElementById('scroll-bg-canvas').toDataURL().length")
    pg.evaluate("window.scrollTo(0,4000)")
    pg.wait_for_timeout(900)
    bb = pg.evaluate("document.getElementById('scroll-bg-canvas').toDataURL().length")
    print('dataURL len', a, bb, 'diff', abs(a - bb))
    b.close()
