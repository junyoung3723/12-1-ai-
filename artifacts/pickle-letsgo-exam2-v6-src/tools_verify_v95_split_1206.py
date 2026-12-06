#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v95 분산 배포 검증 — 그림 3개 사이트 로드·320px 넘침·테마 8종·표지.

사용
  python3 tools_verify_v95_split_1206.py --live https://exam2-1019-1201.deed.page/
  python3 tools_verify_v95_split_1206.py --file /workspace/downloads/태인고_....html
"""
import json
import os
import re
import sys
from collections import Counter

HOSTS = ['exam2-img-1.deed.page', 'exam2-img-2.deed.page', 'exam2-img-3.deed.page']
LECTURES = {'exam2-img-1.deed.page': 'bz1023p3kor', 'exam2-img-2.deed.page': 'h20261109p4phys',
            'exam2-img-3.deed.page': 'tr1130p2'}
SKINS = ['hix', 'editorial', 'studio', 'sepia', 'crisp', 'midnight', 'folio', 'folio-ivory']
R320 = ['#/', '#/archive', '#/info8', '#/data', '#/cheat', '#/today', '#/calendar', '#/tasks', '#/scope']
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'verify-v95-split-1206.json')


def run(target, label, shot_dir=None):
    from playwright.sync_api import sync_playwright
    res = {'target': target, 'label': label, 'lectures': {}, 'routes320': {}, 'themes': {}, 'errors': []}
    with sync_playwright() as p:
        b = p.chromium.launch()
        # ---- 1) 회차별 그림 3개 호스트 로드 (데스크톱)
        pg = b.new_page(viewport={'width': 1280, 'height': 900})
        errs, reqs = [], []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append('EXC ' + str(e)))
        pg.on('requestfailed', lambda r: errs.append('REQFAIL ' + r.url[:90]))
        pg.on('request', lambda r: reqs.append(r.url))
        base = target.split('#')[0]
        pg.goto(base + '#/'); pg.wait_for_timeout(2600)
        for host, lec in LECTURES.items():
            errs.clear(); reqs.clear()
            pg.evaluate("location.hash='#/lecture/%s/info8'" % lec)
            pg.wait_for_timeout(1200)
            pg.evaluate("""async () => {
                const boxes = [document.querySelector('.sheet-bd'), document.querySelector('.sheet'), document.scrollingElement].filter(Boolean);
                for (const box of boxes) { for (let y = 0; y < box.scrollHeight; y += 500) { box.scrollTop = y; await new Promise(r => setTimeout(r, 40)); } box.scrollTop = 0; }
                window.scrollTo(0, 0);
            }""")
            pg.wait_for_timeout(1400)
            d = pg.evaluate("""() => {
                const im = Array.from(document.querySelectorAll('.if8-card .if8-fig img'));
                return { figs: im.length, loaded: im.filter(i => i.naturalWidth > 0).length,
                         miss: document.querySelectorAll('.if8-card .if8-fig.is-miss').length,
                         hosts: im.map(i => i.currentSrc || i.src) };
            }""")
            hist = Counter()
            for u in d['hosts']:
                m = re.match(r'https?://([^/]+)/', u)
                hist[m.group(1) if m else 'relative'] += 1
            res['lectures'][host] = {'lec': lec, 'figs': d['figs'], 'loaded': d['loaded'], 'miss': d['miss'],
                                     'hosts': dict(hist), 'console': len(errs), 'errs': errs[:4]}
            if not (d['figs'] == 16 and d['loaded'] == 16 and list(hist) == [host]):
                res['errors'].append('%s: figs %d loaded %d hosts %s' % (host, d['figs'], d['loaded'], dict(hist)))
            if errs:
                res['errors'].append('%s console %s' % (host, errs[:3]))
        # 표지 이미지(정적 covers/) — 홈 카드 한 장 이상 로드
        pg.evaluate("location.hash='#/archive'"); pg.wait_for_timeout(900)
        res['covers'] = pg.evaluate("""() => { const im = Array.from(document.querySelectorAll('img'));
            const cov = im.filter(i => (i.currentSrc || i.src).indexOf('covers/') > -1);
            return { total: cov.length, loaded: cov.filter(i => i.naturalWidth > 0).length }; }""")
        # 8단 인덱스 타일 105
        pg.evaluate("location.hash='#/info8'"); pg.wait_for_timeout(900)
        res['info8Tiles'] = pg.evaluate("document.querySelectorAll('.if8-tile, .if8t, a[href*=\"/info8\"]').length")
        pg.close()

        # ---- 2) 320px 넘침
        p2 = b.new_page(viewport={'width': 320, 'height': 640})
        e2 = []
        p2.on('console', lambda m: e2.append(m.text) if m.type == 'error' else None)
        p2.on('pageerror', lambda e: e2.append('EXC ' + str(e)))
        p2.goto(base + '#/'); p2.wait_for_timeout(2400)
        for r in R320:
            e2.clear()
            p2.evaluate("location.hash=%r" % r); p2.wait_for_timeout(420)
            ov = p2.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')
            res['routes320'][r] = {'overflow': ov, 'console': len(e2)}
            if ov or e2:
                res['errors'].append('320 %s overflow %d console %s' % (r, ov, e2[:2]))
        p2.close()

        # ---- 3) 테마 8종
        p3 = b.new_page(viewport={'width': 1280, 'height': 900})
        e3 = []
        p3.on('console', lambda m: e3.append(m.text) if m.type == 'error' else None)
        p3.on('pageerror', lambda e: e3.append('EXC ' + str(e)))
        p3.goto(base + '#/'); p3.wait_for_timeout(2400)
        for k in SKINS:
            e3.clear()
            p3.evaluate("k => { const b = document.querySelector('[data-set-skin=\"'+k+'\"]'); if (b) b.click(); }", k)
            p3.wait_for_timeout(500)
            got = p3.evaluate("document.documentElement.getAttribute('data-skin')")
            ov = p3.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')
            res['themes'][k] = {'applied': got, 'overflow': ov, 'console': len(e3)}
            if got != k or ov or e3:
                res['errors'].append('theme %s got %s overflow %d console %s' % (k, got, ov, e3[:2]))
        p3.evaluate("() => { const b = document.querySelector('[data-set-skin=\"hix\"]'); if (b) b.click(); }")
        p3.wait_for_timeout(600)
        if shot_dir:
            os.makedirs(shot_dir, exist_ok=True)
            p3.evaluate("window.scrollTo(0,0)"); p3.wait_for_timeout(300)
            p3.screenshot(path=os.path.join(shot_dir, '%s-home-desktop.png' % label))
            p3.evaluate("location.hash='#/info8'"); p3.wait_for_timeout(1200)
            p3.screenshot(path=os.path.join(shot_dir, '%s-info8_desktop.png' % label))
            p3.evaluate("location.hash='#/lecture/%s/info8'" % LECTURES[HOSTS[1]]); p3.wait_for_timeout(1500)
            p3.evaluate("""async () => { const box = document.querySelector('.sheet-bd') || document.scrollingElement;
                for (let y = 0; y < box.scrollHeight; y += 500) { box.scrollTop = y; await new Promise(r => setTimeout(r, 40)); } }""")
            p3.wait_for_timeout(900)
            p3.screenshot(path=os.path.join(shot_dir, '%s-info8_cards_desktop.png' % label))
        p3.close()
        # 모바일 스크린샷
        if shot_dir:
            p4 = b.new_page(viewport={'width': 390, 'height': 844})
            p4.goto(base + '#/'); p4.wait_for_timeout(2600)
            p4.screenshot(path=os.path.join(shot_dir, '%s-home-mobile.png' % label))
            p4.evaluate("location.hash='#/info8'"); p4.wait_for_timeout(1200)
            p4.screenshot(path=os.path.join(shot_dir, '%s-info8_mobile.png' % label))
            p4.close()
        b.close()
    res['ok'] = not res['errors']
    return res


def main():
    a = sys.argv
    target = None
    if '--live' in a:
        target = a[a.index('--live') + 1]
        label = 'v95live'
    elif '--file' in a:
        f = a[a.index('--file') + 1]
        target = 'file://' + os.path.abspath(f)
        label = 'v95single'
    if '--label' in a:
        label = a[a.index('--label') + 1]
    shot = a[a.index('--shot-dir') + 1] if '--shot-dir' in a else None
    r = run(target, label, shot)
    print(json.dumps({k: v for k, v in r.items() if k != 'routes320'}, ensure_ascii=False, indent=1)[:3000])
    print('320px:', {k: (v['overflow'], v['console']) for k, v in r['routes320'].items()})
    json.dump(r, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('OK' if r['ok'] else 'FAIL', '→', OUT)
    return 0 if r['ok'] else 1


if __name__ == '__main__':
    sys.exit(main())
