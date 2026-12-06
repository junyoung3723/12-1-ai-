#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v110 — 신규 7회차·11/04 보완·표지·8단 3D 112장 검증 (Playwright).

사용
  python3 tools_verify_v110_1207.py --file /workspace/work/12-1-ai-/artifacts/exam2-full-1019-1201-app.html \
      --shot-dir /workspace/work --shot-name v110
  python3 tools_verify_v110_1207.py --live https://junyoung3723.github.io/jarvis-field-notes/exam2/ \
      --shot-dir /workspace/work --shot-name v110-live

검사
  · 콘솔 오류 0 · 페이지 예외 0 · 라우트 가로 넘침 0 — 1280×900 · 390×844
  · 회차 107 · 표지 107 · 4단 428장 · 8단 855장
  · 신규 7회차: 각 인포 8단 8장·그림 16장, 첫 회차는 캡션 길이·(live) naturalWidth 480
  · 11/04 보완: 본문에 히스타민·기억세포·2차 면역 반응이 들어갔는지
"""
import json
import os
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'verify-v110-1207.json')
NEW = ['uxengdespite', 'uxengcolloc', 'uxbiosupply', 'uxbioorgans', 'uxphys12', 'uxpolgrass', 'uxpolelect']
PATCHED = 'h20261104p2bio'

ROUTES = ['#/', '#/today', '#/school', '#/progress', '#/review', '#/calendar', '#/hub', '#/apps',
          '#/info8', '#/info4', '#/cheat', '#/comments', '#/tasks', '#/pplx', '#/links', '#/data',
          '#/mock', '#/study-tools', '#/tools', '#/archive', '#/scope', '#/plus10', '#/practice',
          '#/lectures', '#/textbooks', '#/muted', '#/d1', '#/concept']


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


COUNT_JS = """(() => ({\n  lectures: RAW.transcripts.length,\n  covers: Object.keys(COVERS).length,\n  coverNew: %s.map(k => !!COVERS[k]).filter(Boolean).length,\n  info4: Object.values(INFO4.cards).reduce((n, v) => n + v.length, 0),\n  info4Lecs: Object.keys(INFO4.cards).length,\n  info8: Object.values(INFO8.cards).reduce((n, v) => n + v.length, 0),\n  info8Lecs: Object.keys(INFO8.cards).length,\n  aiNew: %s.filter(k => !!(AINOTE && AINOTE[k])).length,\n  comments: TEACH.comments.length,\n  newTitles: %s.map(k => ((RAW.transcripts.find(t => t.id === k) || {}).title || '').slice(0, 22)),\n  patchBody: (() => { const t = RAW.transcripts.find(t => t.id === '%s') || {body: ''}; return ['히스타민', '기억세포', '2차 면역 반응'].filter(w => t.body.includes(w)); })(),\n}))()""" % (json.dumps(NEW), json.dumps(NEW), json.dumps(NEW), PATCHED)

IF8_JS = """(() => {
  const cards = Array.from(document.querySelectorAll('.if8-card'));
  const imgs = Array.from(document.querySelectorAll('.if8-figim img'));
  return {
    cards: cards.length,
    figs: imgs.length,
    loaded: imgs.filter(i => i.complete && i.naturalWidth > 0).length,
    widths: [...new Set(imgs.map(i => i.naturalWidth))],
    srcs: imgs.slice(0, 2).map(i => i.getAttribute('src')),
    captionLens: Array.from(document.querySelectorAll('.if8-fig figcaption')).map(f => (f.textContent || '').trim().length),
    title: (document.querySelector('.if8-head h1, .course-title, h1') || {}).textContent || '',
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
})()"""


def run(target, shot_dir=None, shot_name='v110', live=False):
    from playwright.sync_api import sync_playwright
    res = {'target': target, 'checks': {}, 'viewports': {}, 'shots': {}}
    with sync_playwright() as p:
        b = p.chromium.launch()
        for w, h, tag in [(1280, 900, 'desktop'), (390, 844, 'mobile')]:
            pg = b.new_page(viewport={'width': w, 'height': h})
            errs, exc, bad = [], [], []
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: exc.append(str(e)))
            pg.on('response', lambda r: bad.append(r.url) if r.status >= 400 else None)
            base = target.split('#')[0]
            pg.goto(target if '#' in target else base + '#/')
            pg.wait_for_timeout(3200)
            vp = {'console': [], 'exceptions': [], 'overflow': {}, 'counts': {}, 'if8': {}, 'regression': {}}

            vp['counts'] = pg.evaluate(COUNT_JS)
            for r in ROUTES:
                pg.goto(base + r)
                pg.wait_for_timeout(280)
                vp['overflow'][r] = pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')

            per = {}
            for lid in NEW:
                pg.goto(base + '#/lecture/%s/info8' % lid)
                pg.reload()
                pg.wait_for_timeout(1500)
                per[lid] = pg.evaluate("({cards: document.querySelectorAll('.if8-card').length, figs: document.querySelectorAll('.if8-figim img').length, overflow: document.documentElement.scrollWidth-document.documentElement.clientWidth})")
            vp['regression']['perNew'] = per

            # 첫 신규 회차는 그림을 끝까지 로드
            pg.goto(base + '#/lecture/%s/info8' % NEW[0])
            pg.reload()
            pg.wait_for_timeout(3000)
            pg.evaluate('window.scrollTo(0, document.documentElement.scrollHeight)')
            pg.wait_for_timeout(2000)
            pg.evaluate('window.scrollTo(0, 0)')
            pg.evaluate("[...document.querySelectorAll('.if8-figim img')].forEach(i => { i.loading = 'eager'; })")
            pg.wait_for_timeout(2800)
            vp['if8'] = pg.evaluate(IF8_JS)

            pg.goto(base + '#/info8')
            pg.reload()
            pg.wait_for_timeout(2000)
            vp['regression']['info8Tiles'] = pg.evaluate("document.querySelectorAll('.if8-tile').length")
            pg.goto(base + '#/lectures')
            pg.reload()
            pg.wait_for_timeout(1800)
            vp['regression']['lecRows'] = pg.evaluate("document.querySelectorAll('#app a, #app .lec-row').length")
            pg.goto(base + '#/')
            pg.wait_for_timeout(1500)
            vp['regression']['banners'] = pg.evaluate("[...document.querySelectorAll('.v99-bn')].filter(e => e.offsetParent !== null).length")
            vp['regression']['fullOverflow'] = pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')

            # v112 개념 손노트(concept/*.webp)는 배포 사이트에만 있는 정적 파일이라
            #   로컬 단일본에서는 404가 난다 — 우리 작업(회차·표지·그림)과 무관한 자원만 걸러 낸다.
            vp['badUrls'] = [u for u in bad if '/concept/' not in u]
            vp['console'] = [e for e in errs if 'Failed to load resource' not in e][:10]
            vp['exceptions'] = exc[:10]
            res['viewports'][tag] = vp

            if shot_dir and tag == 'desktop':
                pg.goto(base + '#/lecture/%s/info8' % NEW[0])
                pg.reload()
                pg.wait_for_timeout(3200)
                pg.evaluate('window.scrollTo(0, 900)')
                pg.wait_for_timeout(900)
                f1 = os.path.join(shot_dir, '%s-new-info8.png' % shot_name)
                pg.screenshot(path=f1, full_page=False)
                res['shots']['info8'] = f1
                pg.goto(base + '#/')
                pg.wait_for_timeout(2200)
                f2 = os.path.join(shot_dir, '%s-home-desktop.png' % shot_name)
                pg.screenshot(path=f2, full_page=False)
                res['shots']['desktop'] = f2
            if shot_dir and tag == 'mobile':
                pg.goto(base + '#/lecture/%s/info8' % NEW[0])
                pg.reload()
                pg.wait_for_timeout(3000)
                pg.evaluate('window.scrollTo(0, 700)')
                pg.wait_for_timeout(800)
                f3 = os.path.join(shot_dir, '%s-new-info8-mobile.png' % shot_name)
                pg.screenshot(path=f3, full_page=False)
                res['shots']['info8mobile'] = f3
        b.close()

    ok = True
    for tag, vp in res['viewports'].items():
        c = vp['counts']
        counts_ok = (c['lectures'] == 107 and c['covers'] == 107 and c['coverNew'] == 7
                     and c['info4'] == 428 and c['info8'] == 855 and c['aiNew'] == 7
                     and len(c['patchBody']) == 3)
        routed = all(v == 0 for v in vp['overflow'].values())
        per_ok = all(x['cards'] == 8 and x['figs'] == 16 and x['overflow'] == 0 for x in vp['regression']['perNew'].values())
        if8ok = vp['if8']['cards'] == 8 and vp['if8']['figs'] == 16
        if live:
            if8ok = if8ok and vp['if8']['loaded'] == 16 and vp['if8']['widths'] == [480]
        caps = all(x >= 15 for x in vp['if8']['captionLens'])
        vp['checks'] = {'counts': counts_ok, 'routesOverflow0': routed, 'new7': per_ok,
                        'if8': if8ok, 'captions': caps,
                        'console0': not vp['console'] and not vp['exceptions'] and not vp['badUrls']}
        ok = ok and all(vp['checks'].values())
    res['ok'] = ok
    return res


def main():
    live = '--live' in sys.argv
    target = arg('--live') if live else arg('--file')
    if not target:
        raise SystemExit('--file 또는 --live 대상이 필요합니다')
    if not live and not target.startswith('http'):
        srv, base = serve(os.path.dirname(os.path.abspath(target)))
        target = base + os.path.basename(target)
    res = run(target, arg('--shot-dir'), arg('--shot-name', 'v110'), live)
    res['at'] = __import__('datetime').datetime.now().strftime('%Y-%m-%d %H:%M KST')
    json.dump(res, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    for tag, vp in res['viewports'].items():
        print(tag, vp['checks'], '| tiles', vp['regression']['info8Tiles'],
              '| if8', {k: vp['if8'][k] for k in ('cards', 'figs', 'loaded', 'widths')})
        print('   counts', {k: vp['counts'][k] for k in ('lectures', 'covers', 'coverNew', 'info4', 'info8', 'aiNew', 'patchBody')})
        print('   perNew', {k: (v['cards'], v['figs']) for k, v in vp['regression']['perNew'].items()})
        print('   maxOverflow', max(vp['overflow'].values()), '| banners', vp['regression']['banners'])
    print('shots', res['shots'])
    print('OK' if res['ok'] else 'FAIL', '→', OUT)


if __name__ == '__main__':
    main()
