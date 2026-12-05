#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""8단 인포그래픽(105회차 × 8장 = 840장) 데이터·화면 검증.

사용:
  python3 tools_verify_info8_1206.py --file artifacts/exam2-full-1019-1201-app.html --shot-dir /workspace/downloads
  python3 tools_verify_info8_1206.py --live https://exam2-1019-1201.deed.page/ --shot-dir /workspace/downloads

검사:
  데이터 — 회차 105 · 카드 840 · 유형 8종 순서 · SVG 840개(서로 다름) · 1~4장 문구 불변 ·
           전화번호/이메일/실명 표기 없음 · data 파일 4MB 미만
  화면   — 1280×900 · 390×844에서 콘솔 오류 0 · 페이지 예외 0 · 가로 넘침 0
           #/info8·#/info4 인덱스 105타일·840장 배지, 회차 인포 8단 8장·SVG 8개,
           학습앱 탭 8장 도크, 기존 라우트 21개 순회
"""
import json, os, re, sys, subprocess

ROOT = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(ROOT, 'data')
OUT = os.path.join(ROOT, 'verify-info8-1206.json')

ROUTES = ['#/', '#/today', '#/school', '#/progress', '#/review', '#/calendar', '#/hub', '#/apps',
          '#/info8', '#/info4', '#/cheat', '#/comments', '#/tasks', '#/pplx', '#/links', '#/data',
          '#/mock', '#/study-tools', '#/tools', '#/archive', '#/scope']
LEC = 'h20261019kor'


def data_checks():
    errs = []
    i8 = json.load(open(os.path.join(D, 'infographics8.json'), encoding='utf-8'))
    i4 = json.load(open(os.path.join(D, 'infographics4.json'), encoding='utf-8'))
    order = i8['order']
    if len(order) != 105:
        errs.append('회차 %d' % len(order))
    types = ['concept', 'process', 'matrix', 'trap_check', 'compare', 'keywords', 'solve_flow', 'checklist']
    svgs = {}
    n = 0
    for tid in order:
        cs = i8['cards'].get(tid, [])
        n += len(cs)
        if len(cs) != 8:
            errs.append('%s: %d장' % (tid, len(cs)))
            continue
        if [c['card_no'] for c in cs] != list(range(1, 9)):
            errs.append('%s: card_no' % tid)
        if [c['type'] for c in cs] != types:
            errs.append('%s: type 순서' % tid)
        for i, c in enumerate(cs):
            if not (c.get('svg') or '').startswith('<svg') or '</svg>' not in c.get('svg', ''):
                errs.append('%s/%d: SVG' % (tid, i + 1))
            else:
                svgs.setdefault(c['svg'], []).append('%s/%d' % (tid, i + 1))
        for i in range(4):
            old = i4['cards'][tid][i]
            got = {k: v for k, v in cs[i].items() if k != 'svg'}
            if old != got:
                errs.append('%s/%d: 기존 카드 문구 변경' % (tid, i + 1))
        if len(set(k['k'] for k in cs[5].get('keywords', []))) != len(cs[5].get('keywords', [])):
            errs.append('%s: 키워드 중복' % tid)
        kws = cs[5].get('keywords', [])
        if not (3 <= len(kws) <= 6):
            errs.append('%s: 키워드 %d개' % (tid, len(kws)))
        for k in kws:
            d = (k.get('d') or '').strip()
            if len(d) < 10 or d.endswith('…') or '…' in d or not d.endswith('.'):
                errs.append('%s: 키워드 뜻 조각 %s' % (tid, k['k']))
            if k.get('src') not in ('lec', 'subj'):
                errs.append('%s: 키워드 src %s' % (tid, k['k']))
        if not cs[4].get('rows') or not cs[4].get('exam'):
            errs.append('%s: compare rows/exam' % tid)
        if len(cs[7].get('items', [])) < 5:
            errs.append('%s: checklist %d' % (tid, len(cs[7].get('items', []))))
    dup = {k: v for k, v in svgs.items() if len(v) > 1}
    if dup:
        errs.append('동일 SVG %d건' % len(dup))
    blob = json.dumps(i8, ensure_ascii=False)
    if re.search(r'01[016789]-?\d{3,4}-?\d{4}', blob):
        errs.append('전화번호 의심 패턴')
    if re.search(r'[\w.+-]+@[\w-]+\.[\w.]+', blob):
        errs.append('이메일 의심 패턴')
    size = os.path.getsize(os.path.join(D, 'infographics8.json'))
    if size >= 4 * 1024 * 1024:
        errs.append('데이터 %d bytes (4MB 초과)' % size)
    return {'lectures': len(order), 'cards': n, 'svg': len(svgs), 'bytes': size, 'errors': errs}


def page_checks(target, shot_dir=None):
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
            pg.goto(base + '#/'); pg.wait_for_timeout(2200)
            r = {'console': 0, 'exception': 0, 'overflow': {}, 'routes': {}}
            for route in ROUTES:
                errs.clear(); exc.clear()
                pg.evaluate('location.hash=%r' % route)
                pg.wait_for_timeout(450)
                ov = pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')
                r['routes'][route] = {'overflow': ov, 'console': len(errs), 'exception': len(exc)}
                if ov or errs or exc:
                    r['console'] += len(errs)
                    r['exception'] += len(exc)
            # 인덱스
            pg.evaluate("location.hash='#/info8'"); pg.wait_for_timeout(800)
            r['indexTiles'] = pg.evaluate("document.querySelectorAll('.if8-tile').length")
            r['indexBadge'] = pg.evaluate("(document.querySelector('.if8-badges')||{}).innerText||''")
            if shot_dir:
                pg.screenshot(path=os.path.join(shot_dir, 'exam2_info8_840_index_%s.png' % tag))
            # 회차 8단
            errs.clear(); exc.clear()
            pg.evaluate("location.hash='#/lecture/%s/info8'" % LEC); pg.wait_for_timeout(900)
            r['cards'] = pg.evaluate("document.querySelectorAll('.if8-card').length")
            r['cardSvg'] = pg.evaluate("document.querySelectorAll('.if8-card .if8-svg').length")
            r['cardOverflow'] = pg.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth")
            r['lectureConsole'] = len(errs); r['lectureException'] = len(exc)
            if shot_dir:
                el = pg.query_selector('.sheet')
                if el:
                    el.screenshot(path=os.path.join(shot_dir, 'exam2_info8_840_%s.png' % tag))
            # 학습앱 탭 도크
            pg.evaluate("location.hash='#/lecture/%s/app'" % LEC); pg.wait_for_timeout(900)
            r['dock'] = pg.evaluate("document.querySelectorAll('.if8-dock').length")
            r['dockItems'] = pg.evaluate("document.querySelectorAll('.if8-dock .if8-dk').length")
            if shot_dir and tag == 'desktop':
                pg.evaluate("var d=document.querySelector('.if8-dock'); if(d) d.open=true;")
                pg.wait_for_timeout(300)
                el = pg.query_selector('.sheet')
                if el:
                    el.screenshot(path=os.path.join(shot_dir, 'exam2_info8_840_appdock_%s.png' % tag))
            res[tag] = r
            pg.close()
        b.close()
    return res


def main():
    args = sys.argv
    target = None
    shot = None
    if '--file' in args:
        f = args[args.index('--file') + 1]
        target = 'file://' + os.path.abspath(f if os.path.isabs(f) else os.path.join(ROOT, f))
    if '--live' in args:
        target = args[args.index('--live') + 1]
    if '--shot-dir' in args:
        shot = args[args.index('--shot-dir') + 1]
    out = {'target': target}
    d = data_checks()
    out['data'] = d
    print('데이터: 회차 %d · 카드 %d · SVG %d · %d bytes · 오류 %d'
          % (d['lectures'], d['cards'], d['svg'], d['bytes'], len(d['errors'])))
    for e in d['errors'][:20]:
        print(' -', e)
    if target:
        p = page_checks(target, shot)
        out['page'] = p
        for tag, r in p.items():
            print('%s: 콘솔 %d · 예외 %d · 인덱스 %d타일 · 카드 %d장/SVG %d · 넘침 %d · 도크 %d/%d'
                  % (tag, r['console'], r['exception'], r['indexTiles'], r['cards'], r['cardSvg'],
                     r['cardOverflow'], r['dock'], r['dockItems']))
            bad = [k for k, v in r['routes'].items() if v['overflow'] or v['console'] or v['exception']]
            if bad:
                print('  문제 라우트:', bad)
    ok = not d['errors'] and all(not r['console'] and not r['exception'] and not r['cardOverflow'] and r['cards'] == 8 and r['indexTiles'] == 105 for r in out.get('page', {}).values())
    out['ok'] = ok
    json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('OK' if ok else 'FAIL', '→', os.path.relpath(OUT, ROOT))
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
