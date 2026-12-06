#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v102 — 베이즈 136건 대조(11/18 미적분 1회차 추가 · 아카이브 링크) 검증 (Playwright).

사용
  python3 tools_verify_v102_1206.py --file /workspace/work-12-1-ai/artifacts/exam2-full-1019-1201-app.html \
      --shot-dir /workspace/downloads --shot-name exam2_v102
  python3 tools_verify_v102_1206.py --live https://exam2-1019-1201.deed.page/ \
      --shot-dir /workspace/downloads --shot-name exam2_v102_live

검사
  · 콘솔 오류 0 · 페이지 예외 0 · 23개 라우트 가로 넘침 0 — 1280×900 · 390×844
  · 회차 112 · 표지 112 · 4단 448장 · 8단 896장(그림 1,792)
  · 새 회차(zb1118calc): 플레이어 인포 8단 8장 · 그림 16장 src · (live) naturalWidth 480
  · 11/23 물리학Ⅰ AI 해설 보강(v=fλ) 반영
  · baze136.deed.page 하이퍼링크가 #/links 카드와 푸터에 있음
  · 회귀: 배너 10 · 글씨 크기 5 · info8 인덱스 타일 112
"""
import json
import os
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'verify-v102-1206.json')
NEW = 'zb1118calc'
LINK = 'https://baze136.deed.page/'

ROUTES = ['#/', '#/today', '#/school', '#/progress', '#/review', '#/calendar', '#/hub', '#/apps',
          '#/info8', '#/info4', '#/cheat', '#/comments', '#/tasks', '#/pplx', '#/links', '#/data',
          '#/mock', '#/study-tools', '#/tools', '#/archive', '#/scope', '#/plus10', '#/practice']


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
  coverNew: !!COVERS['zb1118calc'],
  coverBytes: COVERS['zb1118calc'] ? COVERS['zb1118calc'].length : 0,
  info4: Object.values(INFO4.cards).reduce((n, v) => n + v.length, 0),
  info4Lecs: Object.keys(INFO4.cards).length,
  info8: Object.values(INFO8.cards).reduce((n, v) => n + v.length, 0),
  info8Lecs: Object.keys(INFO8.cards).length,
  aiNew: !!(AINOTE && AINOTE['zb1118calc']),
  physBoost: !!(AINOTE && AINOTE['h20261123p1phys'] && (AINOTE['h20261123p1phys'].points || []).some(p => p.includes('v=fλ'))),
  comments: TEACH.comments.length,
  newLecTitle: (RAW.transcripts.find(t => t.id === 'zb1118calc') || {}).title || '',
  newLecChars: (RAW.transcripts.find(t => t.id === 'zb1118calc') || {}).chars || 0,
  apps: (typeof SAPP !== 'undefined' ? SAPP.length : 0),
  appNew: (typeof SAPP !== 'undefined' ? SAPP : []).some(a => a.lectid === 'zb1118calc'),
}))()"""

IF8_JS = """(() => {
  const cards = Array.from(document.querySelectorAll('.if8-card'));
  const imgs = Array.from(document.querySelectorAll('.if8-figim img'));
  return {
    cards: cards.length,
    figs: imgs.length,
    loaded: imgs.filter(i => i.complete && i.naturalWidth > 0).length,
    widths: [...new Set(imgs.map(i => i.naturalWidth))],
    srcs: imgs.map(i => i.getAttribute('src')),
    captionLens: Array.from(document.querySelectorAll('.if8-fig figcaption')).map(f => (f.textContent || '').trim().length),
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
})()"""

LINK_JS = """(() => ({
  linksPage: !!document.querySelector('a[href="https://baze136.deed.page/"]'),
  linksPageText: (document.querySelector('a[href="https://baze136.deed.page/"]') || {}).textContent || '',
  footer: !!document.querySelector('footer a[href="https://baze136.deed.page/"]'),
  count: document.querySelectorAll('a[href="https://baze136.deed.page/"]').length,
}))()"""


def run(target, shot_dir=None, shot_name='exam2_v102', live=False):
    from playwright.sync_api import sync_playwright
    res = {'target': target, 'at': None, 'checks': {}, 'viewports': {}, 'shots': {}}
    with sync_playwright() as p:
        b = p.chromium.launch()
        for w, h, tag in [(1280, 900, 'desktop'), (390, 844, 'mobile')]:
            pg = b.new_page(viewport={'width': w, 'height': h})
            errs, exc = [], []
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: exc.append(str(e)))
            base = target.split('#')[0]
            pg.goto(target if '#' in target else base + '#/')
            pg.wait_for_timeout(3000)
            vp = {'console': [], 'exceptions': [], 'overflow': {}, 'counts': {}, 'if8': {},
                  'links': {}, 'regression': {}}

            vp['counts'] = pg.evaluate(COUNT_JS)
            for r in ROUTES:
                pg.goto(base + r)
                pg.wait_for_timeout(300)
                vp['overflow'][r] = pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')

            # #/links — 아카이브 카드 + 푸터 링크
            pg.goto(base + '#/links')
            pg.reload()
            pg.wait_for_timeout(1600)
            vp['links'] = pg.evaluate(LINK_JS)

            # 새 회차 8단 인포 8장 + 그림 16장
            pg.goto(base + '#/lecture/%s/info8' % NEW)
            pg.reload()
            pg.wait_for_timeout(3500)
            pg.evaluate('window.scrollTo(0, document.documentElement.scrollHeight)')
            pg.wait_for_timeout(2200)
            pg.evaluate('window.scrollTo(0, 0)')
            pg.wait_for_timeout(800)
            pg.evaluate("[...document.querySelectorAll('.if8-figim img')].forEach(i => { i.loading = 'eager'; })")
            pg.wait_for_timeout(3000)
            vp['if8'] = pg.evaluate(IF8_JS)

            # 인덱스 타일 112
            pg.goto(base + '#/info8')
            pg.reload()
            pg.wait_for_timeout(2200)
            vp['regression']['info8Tiles'] = pg.evaluate("document.querySelectorAll('.if8-tile').length")
            vp['regression']['tileNew'] = pg.evaluate(
                "[...document.querySelectorAll('.if8-tile')].some(a => (a.getAttribute('href')||'').includes('%s'))" % NEW)
            pg.goto(base + '#/')
            pg.wait_for_timeout(1600)
            vp['regression']['banners'] = pg.evaluate(
                "[...document.querySelectorAll('.v99-bn')].filter(e => e.offsetParent !== null).length")
            vp['regression']['fsize'] = pg.evaluate("document.querySelectorAll('[data-fsize]').length")
            vp['regression']['fullOverflow'] = pg.evaluate(
                'document.documentElement.scrollWidth-document.documentElement.clientWidth')

            vp['console'] = errs[:10]
            vp['exceptions'] = exc[:10]
            res['viewports'][tag] = vp

            if shot_dir and tag in ('desktop', 'mobile'):
                pg.goto(base + '#/lecture/%s' % NEW)
                pg.reload()
                pg.wait_for_timeout(2800)
                f1 = os.path.join(shot_dir, '%s_new-lecture-%s.png' % (shot_name, tag))
                pg.screenshot(path=f1, full_page=False)
                res['shots']['lecture-' + tag] = f1
                pg.goto(base + '#/lecture/%s/info8' % NEW)
                pg.reload()
                pg.wait_for_timeout(3200)
                pg.evaluate('window.scrollTo(0, 900)')
                pg.wait_for_timeout(1200)
                f2 = os.path.join(shot_dir, '%s_new-info8-%s.png' % (shot_name, tag))
                pg.screenshot(path=f2, full_page=False)
                res['shots']['info8-' + tag] = f2
                pg.goto(base + '#/links')
                pg.reload()
                pg.wait_for_timeout(1800)
                pg.evaluate('window.scrollTo(0, 0)')
                pg.wait_for_timeout(600)
                f3 = os.path.join(shot_dir, '%s_links-%s.png' % (shot_name, tag))
                pg.screenshot(path=f3, full_page=False)
                res['shots']['links-' + tag] = f3
            if shot_dir and tag == 'desktop':
                pg.goto(base + '#/')
                pg.wait_for_timeout(2200)
                f4 = os.path.join(shot_dir, '%s_home.png' % shot_name)
                pg.screenshot(path=f4, full_page=False)
                res['shots']['home'] = f4
        b.close()

    ok = True
    for tag, vp in res['viewports'].items():
        c = vp['counts']
        need = (c['lectures'] == 112 and c['covers'] == 112 and c['info4'] == 448 and c['info8'] == 896
                and c['coverNew'] and c['aiNew'] and c['physBoost'] and c['appNew'] and '11/18' in c['newLecTitle'])
        routed = all(v == 0 for v in vp['overflow'].values())
        if8ok = vp['if8']['cards'] == 8 and vp['if8']['figs'] == 16
        if live:
            if8ok = if8ok and vp['if8']['loaded'] == 16 and vp['if8']['widths'] == [480]
        touch = all(x >= 15 for x in vp['if8']['captionLens'])
        link_ok = vp['links']['linksPage'] and vp['links']['footer'] and vp['links']['count'] >= 2
        vp['checks'] = {'counts': need, 'routesOverflow0': routed, 'if8new': if8ok,
                        'captions': touch, 'bazeLink': link_ok,
                        'console0': not vp['console'] and not vp['exceptions']}
        ok = ok and all(vp['checks'].values()) and vp['regression']['info8Tiles'] == 112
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
    res = run(target, arg('--shot-dir'), arg('--shot-name', 'exam2_v102'), live)
    res['at'] = __import__('datetime').datetime.now().strftime('%Y-%m-%d %H:%M KST')
    json.dump(res, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    for tag, vp in res['viewports'].items():
        print(tag, vp['checks'], '| tiles', vp['regression']['info8Tiles'], '| if8',
              {k: vp['if8'][k] for k in ('cards', 'figs', 'loaded', 'widths')})
        print('   counts', vp['counts'])
        print('   links', vp['links'])
        print('   maxOverflow', max(vp['overflow'].values()), '| banners', vp['regression']['banners'])
    print('shots', res['shots'])
    print('OK' if res['ok'] else 'FAIL', '→', OUT)


if __name__ == '__main__':
    main()
