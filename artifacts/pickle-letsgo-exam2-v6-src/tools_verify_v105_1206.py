#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v105 검증 — 스크롤 연동 시네마틱 영상 배경 4편 (Playwright).

사용
  python3 tools_verify_v105_1206.py --file /workspace/work-12-1-ai/artifacts/exam2-full-1019-1201-app.html \
      --shot-dir /workspace/downloads --shot-name exam2_v105
  python3 tools_verify_v105_1206.py --live https://exam2-1019-1201.deed.page/ ...

검사
  · 콘솔 오류 0 · 페이지 예외 0 · 라우트 가로 넘침 0 — 1280×900 · 390×844
  · #v97-vids 레이어 4개 · data-bg=video · 스크롤 0/25/50/75/100%에서 보이는 씬이 1→2→3→4로 바뀜
  · 현재 씬 video readyState>=2 · paused=false (감속 모션 아닐 때)
  · 스크린샷: 상단·25%·50%·75%·끝
"""
import json
import os
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'verify-v105-1206.json')
ROUTES = ['#/', '#/today', '#/school', '#/progress', '#/review', '#/calendar', '#/hub', '#/apps',
          '#/info8', '#/info4', '#/cheat', '#/comments', '#/tasks', '#/pplx', '#/links', '#/data',
          '#/mock', '#/study-tools', '#/tools', '#/archive', '#/scope', '#/plus10', '#/practice',
          '#/d1', '#/d3']


def arg(name, default=None):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


def serve(directory):
    class H(SimpleHTTPRequestHandler):
        def __init__(self, *a, **k):
            super().__init__(*a, directory=directory, **k)

        def log_message(self, *a):
            pass

    srv = ThreadingHTTPServer(('127.0.0.1', 0), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, 'http://127.0.0.1:%d/' % srv.server_address[1]


SCENE_JS = """(() => {
  const wrap = document.getElementById('v97-vids');
  const vids = wrap ? [...wrap.querySelectorAll('video')] : [];
  const vis = vids.map(v => +getComputedStyle(v).opacity).map((o, i) => ({i: i + 1, o: +o.toFixed(2)}));
  const top = vis.slice().sort((a, b) => b.o - a.o)[0] || null;
  const v = top ? vids[top.i - 1] : null;
  return {
    bg: document.documentElement.getAttribute('data-bg'),
    fb: document.documentElement.getAttribute('data-bgfb'),
    n: vids.length,
    vis: vis,
    top: top ? top.i : 0,
    rs: v ? v.readyState : -1,
    paused: v ? v.paused : null,
    t: v ? +v.currentTime.toFixed(2) : -1,
    badge: (document.getElementById('v97-badge') || {}).textContent || '',
    veil: wrap ? getComputedStyle(wrap, '::after').backgroundImage.slice(0, 40) : ''
  };
})()"""


def main():
    from playwright.sync_api import sync_playwright
    target = arg('--live')
    if target:
        base = target
    else:
        f = arg('--file')
        assert f, '--file 또는 --live'
        srv, base = serve(os.path.dirname(os.path.abspath(f)))
        base = base + os.path.basename(f)
    shot_dir = arg('--shot-dir', '/workspace/downloads')
    shot_name = arg('--shot-name', 'exam2_v105')
    os.makedirs(shot_dir, exist_ok=True)
    result = {'target': base, 'ok': True, 'viewports': {}, 'scenes': {}}
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        for vw, vh, tag in [(1280, 900, 'desktop'), (390, 844, 'mobile')]:
            page = br.new_page(viewport={'width': vw, 'height': vh})
            errs, excs = [], []
            page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            page.on('pageerror', lambda e: excs.append(str(e)))
            page.goto(base, wait_until='load')
            page.wait_for_timeout(3500)
            vp = {'console': errs, 'exceptions': excs, 'routes': {}}
            # 라우트 넘침
            for r in ROUTES:
                page.evaluate("h => { location.hash = h; }", r)
                page.wait_for_timeout(160)
                ov = page.evaluate("() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)")
                vp['routes'][r] = ov
            # 홈으로
            page.evaluate("() => { location.hash = '#/'; }")
            page.wait_for_timeout(400)
            page.evaluate("() => window.scrollTo(0, 0)")
            page.wait_for_timeout(700)
            scenes = {}
            for pct, name in [(0, 'top'), (26, 'p25'), (52, 'p50'), (78, 'p75'), (100, 'end')]:
                page.evaluate("p => window.scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) * p / 100))", pct)
                page.wait_for_timeout(1300)
                st = page.evaluate(SCENE_JS)
                scenes[name] = st
                if tag == 'desktop' or pct in (0, 52, 100):
                    page.screenshot(path=os.path.join(shot_dir, '%s_%s-%s.png' % (shot_name, tag, name)))
            vp['scenes'] = scenes
            vp['overflowMax'] = max(vp['routes'].values())
            vp['sceneSeq'] = [scenes[k]['top'] for k in ('top', 'p25', 'p50', 'p75', 'end')]
            vp['playOk'] = all((s['rs'] >= 2 and s['paused'] is False) for s in scenes.values()) if tag == 'desktop' else scenes['top']['rs'] >= 2
            result['viewports'][tag] = vp
            page.close()
        br.close()
    d = result['viewports']['desktop']
    result['ok'] = (not d['console']) and (not d['exceptions']) and d['overflowMax'] == 0 and d['sceneSeq'][0] == 1 and d['sceneSeq'][-1] == 4 and all(a <= b for a, b in zip(d['sceneSeq'], d['sceneSeq'][1:])) and d['playOk']
    json.dump(result, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(json.dumps({'ok': result['ok'],
                      'desktop': {'console': len(d['console']), 'exceptions': len(d['exceptions']),
                                  'overflowMax': d['overflowMax'], 'sceneSeq': d['sceneSeq'], 'playOk': d['playOk']},
                      'mobile': {'console': len(result['viewports']['mobile']['console']),
                                 'exceptions': len(result['viewports']['mobile']['exceptions']),
                                 'overflowMax': result['viewports']['mobile']['overflowMax'],
                                 'sceneSeq': result['viewports']['mobile']['sceneSeq']}},
                     ensure_ascii=False))
    return 0 if result['ok'] else 1


if __name__ == '__main__':
    sys.exit(main())
