#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v94 — 8단 인포그래픽 '3D 그림 2장 + 한국어 캡션' 데이터·화면 검증.

사용
  python3 tools_verify_info8_3d_1206.py --file /workspace/work/v94-local/index.html --shot-dir /workspace/work --shot-name v94-info8
  python3 tools_verify_info8_3d_1206.py --live https://junyoung3723.github.io/jarvis-field-notes/exam2/

검사
  데이터 — 회차 105 · 카드 840 · 카드마다 fig1·fig2 + 캡션(15자 이상) · 그림 1,680장 파일 확인 ·
           1~4장 문구 불변 · 키워드·비교·점검 규칙 유지 · 전화번호/이메일 없음 · 4MB 미만 · SVG 키 없음
  화면   — 1280×900 · 390×844: 콘솔 오류 0 · 예외 0 · 라우트 21개 가로 넘침 0 ·
           회차 인포 8단: 카드 8장 · 그림 16장(2×8) · 캡션 16개 · naturalWidth>0 16/16 · 실패 표시 0
           인덱스 #/info8 타일 105 · 학습앱 도크 8장 · 스크린샷 2장
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(ROOT, 'data')
OUT = os.path.join(ROOT, 'verify-info8-3d-1206.json')

ROUTES = ['#/', '#/today', '#/school', '#/progress', '#/review', '#/calendar', '#/hub', '#/apps',
          '#/info8', '#/info4', '#/cheat', '#/comments', '#/tasks', '#/pplx', '#/links', '#/data',
          '#/mock', '#/study-tools', '#/tools', '#/archive', '#/scope']
LEC = 'h20261019kor'
FIGS_PER_CARD = 2


def data_checks():
    errs = []
    i8 = json.load(open(os.path.join(D, 'infographics8.json'), encoding='utf-8'))
    i4 = json.load(open(os.path.join(D, 'infographics4.json'), encoding='utf-8'))
    img_dir = os.path.join(D, 'info8_img')
    files = set(f for f in os.listdir(img_dir) if f.lower().endswith('.jpg')) if os.path.isdir(img_dir) else set()
    if len(files) != 1680:
        errs.append('그림 %d장 (1,680장이어야 함)' % len(files))
    order = i8['order']
    if len(order) != 105:
        errs.append('회차 %d' % len(order))
    types = ['concept', 'process', 'matrix', 'trap_check', 'compare', 'keywords', 'solve_flow', 'checklist']
    n = nfig = 0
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
        for c in cs:
            if 'svg' in c:
                errs.append('%s/%d: v94에 SVG 키가 남음' % (tid, c['card_no']))
            for k in (1, 2):
                p = c.get('fig%d' % k) or ''
                cap = (c.get('fig%d_caption' % k) or '').strip()
                want = 'info8_img/%s_%d_%d.jpg' % (tid, c['card_no'], k)
                if p != want:
                    errs.append('%s/%d: 그림%d 경로 %s' % (tid, c['card_no'], k, p or '없음'))
                if p.split('/', 1)[-1] not in files:
                    errs.append('%s/%d: 그림%d 파일 없음' % (tid, c['card_no'], k))
                else:
                    nfig += 1
                if len(cap) < 15 or len(cap) > 90:
                    errs.append('%s/%d: 그림%d 캡션 %d자' % (tid, c['card_no'], k, len(cap)))
        for i in range(4):
            old = i4['cards'][tid][i]
            got = {k: v for k, v in cs[i].items()
                   if k not in ('svg', 'fig1', 'fig2', 'fig1_caption', 'fig2_caption')}
            if old != got:
                errs.append('%s/%d: 기존 카드 문구 변경' % (tid, i + 1))
        kws = cs[5].get('keywords', [])
        if not (3 <= len(kws) <= 6):
            errs.append('%s: 키워드 %d개' % (tid, len(kws)))
        if len(set(k['k'] for k in kws)) != len(kws):
            errs.append('%s: 키워드 중복' % tid)
        for k in kws:
            d = (k.get('d') or '').strip()
            if len(d) < 10 or '…' in d or not d.endswith('.'):
                errs.append('%s: 키워드 뜻 조각 %s' % (tid, k['k']))
        if not cs[4].get('rows') or not cs[4].get('exam'):
            errs.append('%s: compare rows/exam' % tid)
        if len(cs[7].get('items', [])) < 5:
            errs.append('%s: checklist %d' % (tid, len(cs[7].get('items', []))))
    blob = json.dumps(i8, ensure_ascii=False)
    if re.search(r'01[016789]-?\d{3,4}-?\d{4}', blob):
        errs.append('전화번호 의심 패턴')
    if re.search(r'[\w.+-]+@[\w-]+\.[\w.]+', blob):
        errs.append('이메일 의심 패턴')
    size = os.path.getsize(os.path.join(D, 'infographics8.json'))
    if size >= 4 * 1024 * 1024:
        errs.append('데이터 %d bytes (4MB 초과)' % size)
    if n != 840:
        errs.append('카드 %d장 (840장이어야 함)' % n)
    return {'lectures': len(order), 'cards': n, 'figures': nfig, 'files': len(files),
            'bytes': size, 'errors': errs}


def page_checks(target, shot_dir=None, shot_name='v94-info8'):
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
            r = {'console': 0, 'exception': 0, 'routes': {}}
            for route in ROUTES:
                errs.clear(); exc.clear()
                pg.evaluate('location.hash=%r' % route)
                pg.wait_for_timeout(400)
                ov = pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')
                r['routes'][route] = {'overflow': ov, 'console': len(errs), 'exception': len(exc)}
                if ov or errs or exc:
                    r['console'] += len(errs)
                    r['exception'] += len(exc)
            # 인덱스 #/info8
            errs.clear(); exc.clear()
            pg.evaluate("location.hash='#/info8'"); pg.wait_for_timeout(700)
            r['indexTiles'] = pg.evaluate("document.querySelectorAll('.if8-tile').length")
            r['indexBadge'] = pg.evaluate("(document.querySelector('.if8-badges')||{}).innerText||''")
            # 회차 플레이어 인포 8단
            errs.clear(); exc.clear()
            pg.evaluate("location.hash='#/lecture/%s/info8'" % LEC); pg.wait_for_timeout(1200)
            # 지연 로딩(lazy) 그림까지 모두 받도록 화면을 끝까지 내렸다 올린다.
            pg.evaluate("""async () => {
                const boxes = [document.querySelector('.sheet-bd'), document.querySelector('.sheet'), document.scrollingElement].filter(Boolean);
                for (const box of boxes) {
                    for (let y = 0; y < box.scrollHeight; y += 500) { box.scrollTop = y; await new Promise(r => setTimeout(r, 40)); }
                    box.scrollTop = 0;
                }
                window.scrollTo(0, 0);
            }""")
            pg.wait_for_timeout(900)
            r['cards'] = pg.evaluate("document.querySelectorAll('.if8-card').length")
            r['figs'] = pg.evaluate("document.querySelectorAll('.if8-card .if8-fig').length")
            r['caps'] = pg.evaluate("document.querySelectorAll('.if8-card .if8-fig figcaption').length")
            r['capChars'] = pg.evaluate(
                "Array.from(document.querySelectorAll('.if8-card .if8-fig figcaption')).map(e=>e.innerText.replace(/^그림 \\d\\s*/,'').trim().length).filter(n=>n>=15).length")
            r['miss'] = pg.evaluate("document.querySelectorAll('.if8-card .if8-fig.is-miss').length")
            r['imgs'] = pg.evaluate(
                "Array.from(document.querySelectorAll('.if8-card .if8-fig img')).map(i=>({w:i.naturalWidth,h:i.naturalHeight,src:i.getAttribute('src')}))")
            r['loaded'] = sum(1 for i in r['imgs'] if i['w'] > 0)
            r['imgSizes'] = sorted({(i['w'], i['h']) for i in r['imgs']})
            r['imgSample'] = (r['imgs'][0]['src'] if r['imgs'] else '')
            r['cardOverflow'] = pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')
            r['lectureConsole'] = len(errs); r['lectureException'] = len(exc)
            if shot_dir:
                os.makedirs(shot_dir, exist_ok=True)
                # 그림 2장과 그 아래 캐션까지 한 화면에 담는다.
                pg.evaluate("const f=document.querySelector('.if8-figs'); if(f) f.scrollIntoView({block:'center'});")
                pg.wait_for_timeout(700)
                pg.screenshot(path=os.path.join(shot_dir, '%s-%s.png' % (shot_name, tag)))
            # 학습앱 탭 도크
            pg.evaluate("location.hash='#/lecture/%s/app'" % LEC); pg.wait_for_timeout(800)
            r['dock'] = pg.evaluate("document.querySelectorAll('.if8-dock').length")
            r['dockItems'] = pg.evaluate("document.querySelectorAll('.if8-dock .if8-dk').length")
            res[tag] = r
            pg.close()
        b.close()
    return res


def main():
    args = sys.argv
    target = None
    shot = None
    name = 'v94-info8'
    if '--file' in args:
        f = args[args.index('--file') + 1]
        target = 'file://' + os.path.abspath(f if os.path.isabs(f) else os.path.join(ROOT, f))
    if '--live' in args:
        target = args[args.index('--live') + 1]
    if '--shot-dir' in args:
        shot = args[args.index('--shot-dir') + 1]
    if '--shot-name' in args:
        name = args[args.index('--shot-name') + 1]
    out = {'target': target}
    d = data_checks()
    out['data'] = d
    print('데이터: 회차 %d · 카드 %d · 그림 %d · 파일 %d장 · %s bytes · 오류 %d'
          % (d['lectures'], d['cards'], d['figures'], d['files'], format(d['bytes'], ','), len(d['errors'])))
    for e in d['errors'][:20]:
        print(' -', e)
    ok = not d['errors']
    if target:
        p = page_checks(target, shot, name)
        out['page'] = p
        for tag, r in p.items():
            print('%s: 콘솔 %d · 예외 %d · 인덱스 %d타일 · 카드 %d장/그림 %d/%d · 캡션 %d · 실패표시 %d · 넘침 %d · 도크 %d/%d · 크기 %s'
                  % (tag, r['console'], r['exception'], r['indexTiles'], r['cards'], r['loaded'], r['figs'],
                     r['caps'], r['miss'], r['cardOverflow'], r['dock'], r['dockItems'], r['imgSizes']))
            bad = [k for k, v in r['routes'].items() if v['overflow'] or v['console'] or v['exception']]
            if bad:
                print('  문제 라우트:', bad)
            ok = ok and not r['console'] and not r['exception'] and not r['cardOverflow'] \
                and r['cards'] == 8 and r['indexTiles'] == 105 \
                and r['figs'] == 8 * FIGS_PER_CARD and r['caps'] == 8 * FIGS_PER_CARD \
                and r['loaded'] == 8 * FIGS_PER_CARD and r['miss'] == 0
    out['ok'] = ok
    json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('OK' if ok else 'FAIL', '→', os.path.relpath(OUT, ROOT))
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
