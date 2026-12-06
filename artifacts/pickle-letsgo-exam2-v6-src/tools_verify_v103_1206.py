#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v103 검증 — 고화질 3D 다크 배경 + D-1 실전 센터 10가지 (Playwright).

사용
  python3 tools_verify_v103_1206.py --file /workspace/work-12-1-ai/artifacts/exam2-full-1019-1201-app.html \
      --shot-dir /workspace/downloads --shot-name exam2_v103
  python3 tools_verify_v103_1206.py --live https://exam2-1019-1201.deed.page/ \
      --shot-dir /workspace/downloads --shot-name exam2_v103_live

검사
  · 콘솔 오류 0 · 페이지 예외 0 · 24개 라우트 가로 넘침 0 — 1280×900 · 390×844
  · 배경: #scroll-bg-canvas · data-bg=aurora · DPR 정합 픽셀 · 스크롤에 따라 그림이 바뀜
          · 저화질 프레임(bg_frames)·MP4 요청 0
  · D-1: 카드 10장(d1f1~d1f10) · 카운트다운 1초 갱신 · 함정 · 소거 토글 저장
          · 스프린트 타이머 감소 · O/X 채점·해설 · 30초 훑기 오버레이 · 3일 보드 · 밤/아침 분표
  · 홈: D-1 입구 카드 · 배너 10 · baze136 링크 2곳
  · 회귀: 회차 112 · 표지 112 · 4단 448 · 8단 896 · 댓글 235
"""
import json
import os
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'verify-v103-1206.json')

ROUTES = ['#/', '#/today', '#/school', '#/progress', '#/review', '#/calendar', '#/hub', '#/apps',
          '#/info8', '#/info4', '#/cheat', '#/comments', '#/tasks', '#/pplx', '#/links', '#/data',
          '#/mock', '#/study-tools', '#/tools', '#/archive', '#/scope', '#/plus10', '#/practice',
          '#/d1', '#/d3']


def arg(name, default=None):
    if name in sys.argv:
        return sys.argv[sys.argv.index(name) + 1]
    return default


def serve(directory):
    class H(SimpleHTTPRequestHandler):
        def __init__(self, *a, **k):
            super().__init__(*a, directory=directory, **k)

        def log_message(self, *a):
            pass

    srv = ThreadingHTTPServer(('127.0.0.1', 0), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, 'http://127.0.0.1:%d/' % srv.server_address[1]


COUNT_JS = """(() => ({
  lectures: RAW.transcripts.length,
  covers: Object.keys(COVERS).length,
  info4: Object.values(INFO4.cards).reduce((n, v) => n + v.length, 0),
  info8: Object.values(INFO8.cards).reduce((n, v) => n + v.length, 0),
  comments: TEACH.comments.length,
  apps: (typeof SAPP !== 'undefined' ? SAPP.length : 0),
  baze: document.querySelectorAll('a[href="https://baze136.deed.page/"]').length,
}))()"""

BG_JS = """(() => {
  const c = document.getElementById('scroll-bg-canvas');
  if (!c) return { ok: false };
  const cs = getComputedStyle(c);
  const px = () => {
    try {
      const ctx = c.getContext('2d');
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      let sum = 0, n = 0, mx = 0;
      for (let i = 0; i < d.length; i += 4 * 1201) { const v = d[i] + d[i + 1] + d[i + 2]; sum += v; n++; if (v > mx) mx = v; }
      return Math.round(sum / Math.max(1, n));
    } catch (e) { return -1; }
  };
  return {
    ok: true, id: c.id, w: c.width, h: c.height,
    cssW: c.clientWidth, cssH: c.clientHeight,
    dpr: window.devicePixelRatio || 1,
    mode: document.documentElement.getAttribute('data-bg'),
    opacity: cs.opacity, z: cs.zIndex, pos: cs.position,
    avg: px(), dataLen: (() => { try { return c.toDataURL().length; } catch (e) { return -1; } })(),
    badge: !!document.getElementById('v97-badge'),
  };
})()"""

D1_JS = """(() => {
  const ids = [...Array(10)].map((_, i) => !!document.getElementById('d1f' + (i + 1)));
  const q = (s) => document.querySelector(s);
  return {
    cards: document.querySelectorAll('.d1x-card').length,
    ids: ids.filter(Boolean).length,
    nav: document.querySelectorAll('.d1x-navb').length,
    cd: (q('#d1xCd') || {}).textContent || '',
    heroes: (q('#d1xHeroCd') || {}).textContent || '',
    traps: document.querySelectorAll('.d1x-traplist li').length,
    memo: document.querySelectorAll('.d1x-memo').length,
    chk: document.querySelectorAll('.d1x-chk').length,
    pack: document.querySelectorAll('.d1x-pack').length,
    daycards: document.querySelectorAll('.d1x-daycard').length,
    splitRows: document.querySelectorAll('#d1f10 tbody tr').length,
    clock: (q('#d1xClock') || {}).textContent || '',
    quizQ: (q('.d1x-qtext') || {}).textContent || '',
    ox: document.querySelectorAll('.d1x-oxbtn').length,
    swiftBtn: !!q('[data-d1-swift]'),
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
})()"""


def run(target, shot_dir=None, shot_name='exam2_v103', live=False):
    from playwright.sync_api import sync_playwright
    res = {'target': target, 'checks': {}, 'viewports': {}, 'shots': {}}
    with sync_playwright() as p:
        b = p.chromium.launch()
        for w, h, tag in [(1280, 900, 'desktop'), (390, 844, 'mobile')]:
            pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=2)
            errs, exc, reqs = [], [], []
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: exc.append(str(e)))
            pg.on('request', lambda r: reqs.append(r.url))
            base = target.split('#')[0]
            pg.goto(base + '#/')
            pg.wait_for_timeout(2600)
            vp = {'console': [], 'exceptions': [], 'overflow': {}, 'counts': {}, 'bg': {},
                  'd1': {}, 'home': {}, 'bad': []}

            vp['counts'] = pg.evaluate(COUNT_JS)
            for r in ROUTES:
                pg.goto(base + r)
                pg.wait_for_timeout(260)
                vp['overflow'][r] = pg.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')

            pg.goto(base + '#/links')
            pg.wait_for_timeout(700)
            vp['links'] = pg.evaluate('document.querySelectorAll(\'a[href="https://baze136.deed.page/"]\').length')

            # ── 배경 ──
            pg.goto(base + '#/d1')
            pg.reload()
            pg.wait_for_timeout(2600)
            bg1 = pg.evaluate(BG_JS)
            pg.evaluate('window.scrollTo(0, Math.round(document.documentElement.scrollHeight * 0.55))')
            pg.wait_for_timeout(1200)
            bg2 = pg.evaluate(BG_JS)
            bg1['avgScrolled'] = bg2.get('avg')
            bg1['dataLenScrolled'] = bg2.get('dataLen')
            vp['bg'] = bg1
            vp['bad'] = sorted({u for u in reqs if 'bg_frames' in u or '.mp4' in u})[:5]

            # ── D-1 ──
            pg.evaluate('window.scrollTo(0,0)')
            pg.wait_for_timeout(600)
            d1a = pg.evaluate(D1_JS)
            pg.wait_for_timeout(1300)
            d1b = pg.evaluate(D1_JS)
            d1a['cdTicked'] = d1a['cd'] != d1b['cd']
            # 소거 토글 — 필터가 '아직'이라 체크한 항목은 목록에서 사라진다. 저장값으로 확인한다.
            before = pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('v6.d1memo')||'{}')).length")
            pg.evaluate("document.querySelector('[data-d1-memo]').click()")
            pg.wait_for_timeout(500)
            d1a['memoOn'] = pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('v6.d1memo')||'{}')).length") - before
            d1a['memoListed'] = pg.evaluate("document.querySelectorAll('.d1x-memo').length")
            pg.reload()
            pg.wait_for_timeout(2200)
            d1a['memoSaved'] = pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('v6.d1memo')||'{}')).length")
            pg.evaluate("document.querySelector('[data-d1-mfilter=\"all\"]').click()")
            pg.wait_for_timeout(500)
            d1a['memoAll'] = pg.evaluate("document.querySelectorAll('.d1x-memo.on').length")
            pg.evaluate("document.querySelector('[data-d1-mreset]').click()")
            pg.wait_for_timeout(400)
            # 타이머
            pg.evaluate("document.querySelector('[data-d1-timer=\"10\"]').click()")
            pg.wait_for_timeout(2200)
            d1a['timer'] = pg.evaluate("(document.querySelector('#d1xClock')||{}).textContent")
            pg.evaluate("document.querySelector('[data-d1-treset]').click()")
            # 퀴즈
            pg.evaluate("document.querySelector('[data-d1-ans]').click()")
            pg.wait_for_timeout(500)
            d1a['quizFb'] = pg.evaluate("!!document.querySelector('.d1x-fb')")
            d1a['quizNext'] = pg.evaluate("!!document.querySelector('[data-d1-qnext]')")
            pg.evaluate("[...document.querySelectorAll('[data-d1-qnext]')].forEach(b => b.click())")
            pg.wait_for_timeout(400)
            d1a['quizMoved'] = pg.evaluate("(document.querySelector('.d1x-qn')||{}).textContent || ''")
            # 30초 훑기
            pg.evaluate("document.querySelector('[data-d1-swift]').click()")
            pg.wait_for_timeout(700)
            d1a['swiftOpen'] = pg.evaluate("!!document.getElementById('d1xSwift')")
            d1a['swiftCount'] = pg.evaluate("(document.querySelector('.d1x-sw-n')||{}).textContent || ''")
            d1a['swiftText'] = pg.evaluate("((document.querySelector('.d1x-sw-t')||{}).textContent||'').slice(0, 40)")
            if shot_dir and tag == 'desktop':
                pg.screenshot(path=os.path.join(shot_dir, '%s_swift-desktop.png' % shot_name))
                res['shots']['swift'] = os.path.join(shot_dir, '%s_swift-desktop.png' % shot_name)
            pg.keyboard.press('Escape')
            pg.wait_for_timeout(400)
            d1a['swiftClosed'] = pg.evaluate("!document.getElementById('d1xSwift')")
            vp['d1'] = d1a

            # 스크린샷
            if shot_dir:
                pg.goto(base + '#/d1')
                pg.reload()
                pg.wait_for_timeout(2400)
                f = os.path.join(shot_dir, '%s_d1-top-%s.png' % (shot_name, tag))
                pg.screenshot(path=f); res['shots']['d1-top-' + tag] = f
                pg.evaluate("document.getElementById('d1f4').scrollIntoView({block:'start'})")
                pg.wait_for_timeout(900)
                f = os.path.join(shot_dir, '%s_d1-memo-%s.png' % (shot_name, tag))
                pg.screenshot(path=f); res['shots']['d1-memo-' + tag] = f
                pg.evaluate("document.getElementById('d1f8').scrollIntoView({block:'start'})")
                pg.wait_for_timeout(800)
                f = os.path.join(shot_dir, '%s_d1-quiz-%s.png' % (shot_name, tag))
                pg.screenshot(path=f); res['shots']['d1-quiz-' + tag] = f
                pg.goto(base + '#/')
                pg.reload()
                pg.wait_for_timeout(2200)
                pg.evaluate('window.scrollTo(0,0)')
                pg.wait_for_timeout(500)
                f = os.path.join(shot_dir, '%s_home-%s.png' % (shot_name, tag))
                pg.screenshot(path=f); res['shots']['home-' + tag] = f
                pg.evaluate('window.scrollTo(0, Math.round(document.documentElement.scrollHeight*0.5))')
                pg.wait_for_timeout(900)
                f = os.path.join(shot_dir, '%s_home-mid-%s.png' % (shot_name, tag))
                pg.screenshot(path=f); res['shots']['home-mid-' + tag] = f

            pg.goto(base + '#/')
            pg.wait_for_timeout(1700)
            vp['home'] = pg.evaluate("""(() => ({
              cta: !!document.querySelector('.d1x-cta'),
              ctaText: ((document.querySelector('.d1x-cta') || {}).innerText || '').split(String.fromCharCode(10)).join(' | '),
              banners: [...document.querySelectorAll('.v99-bn')].filter(e => e.offsetParent !== null).length,
              fsize5: document.querySelectorAll('[data-fsize]').length >= 5,
              wpPanel: !!document.querySelector('[data-act="wp"]'),
              overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            }))()""")

            vp['console'] = errs[:10]
            vp['exceptions'] = exc[:10]
            res['viewports'][tag] = vp
        b.close()

    ok = True
    for tag, vp in res['viewports'].items():
        c, bg, d1 = vp['counts'], vp['bg'], vp['d1']
        c_ok = (c['lectures'] == 112 and c['covers'] == 112 and c['info4'] == 448 and c['info8'] == 896
                and c['comments'] == 235 and c['apps'] >= 112 and c['baze'] >= 1 and vp.get('links', 0) >= 2)
        routed = all(v == 0 for v in vp['overflow'].values())
        bg_ok = (bg.get('ok') and bg.get('mode') == 'aurora'
                 and bg.get('w', 0) >= bg.get('cssW', 1) * 1.5
                 and bg.get('h', 0) >= bg.get('cssH', 1) * 1.5
                 and bg.get('pos') == 'fixed' and bg.get('z') == '-1'
                 and bg.get('avg') > 8 and bg.get('avgScrolled') is not None
                 and bg.get('dataLen') != bg.get('dataLenScrolled'))
        d_ok = (d1.get('cards') == 10 and d1.get('ids') == 10 and d1.get('nav') == 10
                and d1.get('cdTicked') and d1.get('traps') > 5 and d1.get('memo') > 0
                and d1.get('memoSaved', 0) >= 1 and d1.get('timer') not in (None, '00:10:00')
                and d1.get('quizFb') and d1.get('quizNext') and d1.get('swiftOpen')
                and d1.get('swiftClosed') and d1.get('splitRows') == 4 and d1.get('daycards') == 3
                and d1.get('pack') == 2 and d1.get('overflow') == 0)
        h_ok = vp['home'].get('cta') and vp['home'].get('banners') == 10
        vp['checks'] = {'counts': c_ok, 'routesOverflow0': routed, 'bg3d': bg_ok,
                        'd1features': d_ok, 'home': h_ok,
                        'console0': not vp['console'] and not vp['exceptions'],
                        'noOldFrames': not vp['bad']}
        ok = ok and all(vp['checks'].values())
    res['ok'] = ok
    return res


def main():
    live = arg('--live')
    file_ = arg('--file')
    shot_dir = arg('--shot-dir')
    shot_name = arg('--shot-name', 'exam2_v103')
    if live:
        res = run(live, shot_dir, shot_name, live=True)
        target = live
    else:
        file_ = file_ or os.path.join(ROOT, '..', '..', 'artifacts', 'exam2-full-1019-1201-app.html')
        srv, url = serve(os.path.dirname(os.path.abspath(file_)))
        res = run(url + os.path.basename(file_), shot_dir, shot_name, live=False)
        target = os.path.abspath(file_)
    res['target'] = target
    json.dump(res, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(json.dumps({k: res[k] for k in ('target', 'ok')}, ensure_ascii=False))
    for tag, vp in res['viewports'].items():
        print('·', tag, vp['checks'])
        print('   bg', {k: vp['bg'].get(k) for k in ('w', 'h', 'cssW', 'cssH', 'mode', 'avg', 'avgScrolled', 'dataLen', 'dataLenScrolled')})
        print('   d1', {k: vp['d1'].get(k) for k in ('cards', 'ids', 'cd', 'cdTicked', 'traps', 'memo', 'memoOn', 'memoSaved', 'timer', 'quizFb', 'swiftOpen', 'swiftClosed', 'splitRows', 'daycards')})
        print('   console', vp['console'][:3], 'exc', vp['exceptions'][:3], 'old', vp['bad'])
    print('saved', OUT)


if __name__ == '__main__':
    main()
