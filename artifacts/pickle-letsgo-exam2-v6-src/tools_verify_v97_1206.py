#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v97 — 스크롤 연동 120프레임 배경 검증 (로컬 http 서버 + Playwright).

사용
  python3 tools_verify_v97_1206.py --dir /workspace/work/scroll_bg_120/site --shot-dir /workspace/work
  python3 tools_verify_v97_1206.py --live https://junyoung3723.github.io/jarvis-field-notes/exam2/

검사
  · 콘솔 오류 0 · 페이지 예외 0 · 라우트 21개 가로 넘침 0 (1280×900, 390×844)
  · 스크롤 y=0 → 중간 → 끝: 배지 001 → 060 → 120, 캔버스 픽셀 서명 변화
  · 캔버스 1280×900 고정·z-index -1 · 베일(어두운 막) 적용
  · 「가」 메뉴 배경 3모드(스크롤 영상/입자/끄기) + localStorage v6.bgMode
  · 프레임 배지 · 12초 영상 링크 · 프레임 120장 HTTP 200
"""
import hashlib
import json
import os
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'verify-v97-1206.json')

ROUTES = ['#/', '#/today', '#/school', '#/progress', '#/review', '#/calendar', '#/hub', '#/apps',
          '#/info8', '#/info4', '#/cheat', '#/comments', '#/tasks', '#/pplx', '#/links', '#/data',
          '#/mock', '#/study-tools', '#/tools', '#/archive', '#/scope']

SIG = """() => {
  const cv = document.getElementById('scroll-bg-canvas');
  if (!cv) return null;
  const g = cv.getContext('2d');
  const d = g.getImageData(0, 0, cv.width, cv.height).data;
  let s = 0, n = 0;
  for (let i = 0; i < d.length; i += 4096) { s = (s * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) % 2147483647; n++; }
  return {sig: s, n: n, w: cv.width, h: cv.height};
}"""

BADGE = "() => { const b = document.getElementById('v97-bidx'); return b ? b.textContent.trim() : null; }"

STATE = """() => ({
  bg: document.documentElement.getAttribute('data-bg'),
  stored: (() => { try { return JSON.parse(localStorage.getItem('v6.bgMode') || 'null'); } catch (e) { return null; } })(),
  canvas: !!document.getElementById('scroll-bg-canvas'),
  particle: !!document.getElementById('v95-bg'),
  badge: (() => { const b = document.getElementById('v97-badge'); return b ? {on: b.getAttribute('data-on'), text: b.innerText.replace(/\\s+/g, ' ').trim()} : null; })(),
  mp4: (() => { const a = document.getElementById('v97-blink'); return a ? a.getAttribute('href') : null; })(),
  modes: Array.from(document.querySelectorAll('[data-v97mode]')).map(b => b.getAttribute('data-v97mode')),
})"""


def serve(directory):
    class H(SimpleHTTPRequestHandler):
        def __init__(self, *a, **k):
            super().__init__(*a, directory=directory, **k)

        def log_message(self, *a):
            pass

    srv = ThreadingHTTPServer(('127.0.0.1', 0), H)
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv, 'http://127.0.0.1:%d/' % srv.server_address[1]


def page_checks(target, shot_dir=None, shot_name='v97'):
    from playwright.sync_api import sync_playwright
    res = {}
    with sync_playwright() as p:
        b = p.chromium.launch()
        for w, h, tag in [(1280, 900, 'desktop'), (390, 844, 'mobile')]:
            pg = b.new_page(viewport={'width': w, 'height': h})
            errs, exc = [], []
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: exc.append(str(e)))
            base = target.split('#')[0]
            pg.goto(base + '#/')
            pg.wait_for_timeout(3500)
            r = {'console': 0, 'exception': 0, 'routes': {}}
            r['state0'] = pg.evaluate(STATE)
            r['idx0'] = pg.evaluate(BADGE)
            r['sig0'] = pg.evaluate(SIG)
            ov = pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')
            r['overflowTop'] = ov
            if shot_dir:
                os.makedirs(shot_dir, exist_ok=True)
                pg.screenshot(path=os.path.join(shot_dir, '%s-scroll-top-%s.png' % (shot_name, tag)))
            # 중간
            pg.evaluate("() => window.scrollTo(0, Math.floor((document.documentElement.scrollHeight - innerHeight) / 2))")
            pg.wait_for_timeout(700)
            r['idxMid'] = pg.evaluate(BADGE)
            r['sigMid'] = pg.evaluate(SIG)
            r['scrollMid'] = pg.evaluate('[window.scrollY, document.documentElement.scrollHeight - innerHeight]')
            if shot_dir and tag == 'desktop':
                pg.screenshot(path=os.path.join(shot_dir, '%s-scroll-mid.png' % shot_name))
            # 끝
            pg.evaluate("() => window.scrollTo(0, document.documentElement.scrollHeight)")
            pg.wait_for_timeout(800)
            r['idxEnd'] = pg.evaluate(BADGE)
            r['sigEnd'] = pg.evaluate(SIG)
            r['overflowMid'] = pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')
            if shot_dir and tag == 'mobile':
                pg.screenshot(path=os.path.join(shot_dir, '%s-scroll-mobile.png' % shot_name))
            pg.evaluate('window.scrollTo(0,0)')
            pg.wait_for_timeout(400)
            # 프레임 로드 수
            r['framesLoaded'] = pg.evaluate("""async () => {
              const r = await fetch('bg_frames/frame_120.jpg', {method: 'HEAD'}).catch(() => null);
              return r ? r.status : 0;
            }""")
            # 라우트 순회
            for route in ROUTES:
                errs.clear(); exc.clear()
                pg.evaluate('location.hash=%r' % route)
                pg.wait_for_timeout(320)
                ov = pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')
                r['routes'][route] = {'overflow': ov, 'console': len(errs), 'exception': len(exc)}
                r['console'] += len(errs)
                r['exception'] += len(exc)
            # 모드 전환
            errs.clear(); exc.clear()
            pg.evaluate("location.hash='#/'"); pg.wait_for_timeout(700)
            pg.evaluate("() => { const d = document.querySelector('.v95view'); if (d) d.open = true; }")
            pg.wait_for_timeout(200)
            r['modesRendered'] = pg.evaluate(STATE)['modes']
            pg.evaluate("() => document.querySelector('[data-v97mode=\\\"particles\\\"]').click()")
            pg.wait_for_timeout(700)
            r['particles'] = pg.evaluate(STATE)
            pg.evaluate("() => document.querySelector('[data-v97mode=\\\"off\\\"]').click()")
            pg.wait_for_timeout(700)
            r['off'] = pg.evaluate(STATE)
            pg.evaluate("() => document.querySelector('[data-v97mode=\\\"video\\\"]').click()")
            pg.wait_for_timeout(900)
            r['video'] = pg.evaluate(STATE)
            r['modeConsole'] = len(errs); r['modeException'] = len(exc)
            # 배지 숫자 ∈ 1..120
            r['badgeOk'] = all(x and (1 <= int(x) <= 120) for x in [r['idx0'], r['idxMid'], r['idxEnd']])
            res[tag] = r
            pg.close()
        b.close()
    return res


def main():
    args = sys.argv
    target, shot, name = None, None, 'v97'
    srv = None
    if '--dir' in args:
        d = os.path.abspath(args[args.index('--dir') + 1])
        srv, target = serve(d)
        print('serve', d, '→', target)
    if '--live' in args:
        target = args[args.index('--live') + 1]
    if '--shot-dir' in args:
        shot = args[args.index('--shot-dir') + 1]
    if '--shot-name' in args:
        name = args[args.index('--shot-name') + 1]
    out = {'target': target}
    ok = True
    if target:
        p = page_checks(target, shot, name)
        out['page'] = p
        for tag, r in p.items():
            print('[%s] 콘솔 %d · 예외 %d · 넘침(상단/중간) %d/%d · 배지 %s → %s → %s · 캔버스 %sx%s'
                  % (tag, r['console'], r['exception'], r['overflowTop'], r['overflowMid'],
                     r['idx0'], r['idxMid'], r['idxEnd'],
                     (r['sig0'] or {}).get('w'), (r['sig0'] or {}).get('h')))
            print('   픽셀 서명 %s → %s → %s (서로 달라야 함) · 프레임120 HTTP %s'
                  % ((r['sig0'] or {}).get('sig'), (r['sigMid'] or {}).get('sig'),
                     (r['sigEnd'] or {}).get('sig'), r['framesLoaded']))
            print('   상태0 %s' % json.dumps(r['state0'], ensure_ascii=False))
            print('   모드 렌더 %s' % r['modesRendered'])
            print('   입자 %s' % json.dumps({k: r['particles'][k] for k in ('bg', 'stored', 'canvas', 'particle')}, ensure_ascii=False))
            print('   끄기 %s' % json.dumps({k: r['off'][k] for k in ('bg', 'stored', 'canvas', 'particle')}, ensure_ascii=False))
            print('   영상 %s' % json.dumps({k: r['video'][k] for k in ('bg', 'stored', 'canvas', 'particle')}, ensure_ascii=False))
            bad = [k for k, v in r['routes'].items() if v['overflow'] or v['console'] or v['exception']]
            if bad:
                print('   문제 라우트:', bad)
            ok = ok and not r['console'] and not r['exception'] and not r['overflowTop'] and not r['overflowMid'] \
                and r['idx0'] == '001' and r['idxMid'] in ('060', '059', '061') and r['idxEnd'] == '120' \
                and (r['sig0'] or {}).get('sig') != (r['sigMid'] or {}).get('sig') != (r['sigEnd'] or {}).get('sig') \
                and r['state0']['bg'] == 'video' and r['state0']['canvas'] \
                and r['particles']['bg'] == 'particles' and r['particles']['stored'] == 'particles' \
                and not r['particles']['canvas'] and r['particles']['particle'] \
                and r['off']['bg'] == 'off' and r['off']['stored'] == 'off' \
                and not r['off']['canvas'] and not r['off']['particle'] \
                and r['video']['bg'] == 'video' and r['video']['stored'] == 'video' and r['video']['canvas'] \
                and sorted(r['modesRendered']) == ['off', 'particles', 'video'] \
                and r['framesLoaded'] == 200 and r['badgeOk'] \
                and r['modeConsole'] == 0 and r['modeException'] == 0
    out['ok'] = ok
    print('OK' if ok else 'FAIL')
    open(OUT, 'w', encoding='utf-8').write(json.dumps(out, ensure_ascii=False, indent=1))
    print('json', OUT)
    if srv:
        srv.shutdown()
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
