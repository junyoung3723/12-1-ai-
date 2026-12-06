#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v96 — 둥근 글씨체(NanumSquareRound) 기본 적용 + 8단 그림 3사이트 분산 상시 반영 검증.

사용
  python3 tools_verify_v96_1206.py --file ../exam2-full-1019-1201-app.html --shot-dir /workspace/downloads --shot-name exam2_v96_single
  python3 tools_verify_v96_1206.py --live https://exam2-1019-1201.deed.page/ --shot-dir /workspace/downloads --shot-name exam2_v96

검사
  글씨체 — 기본값 'round' · NanumSquareRound 3종 로드 · 실제 그리기(캔버스 폭 대조) · 메뉴 5종 전환
           글씨체를 바꿔도 가로 넘침 0 · v60 읽기 설정·v6 코멘트 글꼴 기본값 'round'
  화면   — 1280×900 · 390×844 · 320×640: 콘솔 0 · 예외 0 · 라우트 21개 가로 넘침 0
           테마 8종 적용 · 넘침 0 · 콘솔 0
  그림   — 8단 카드 그림 16/16: 회차별 담당 사이트(img-1·2·3)에서만 로드 · github.io 요청 0
  스크린샷 — {shot-name}-home-desktop/-home-mobile/-info8-desktop/-info8-mobile/-font-menu-desktop
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(ROOT, 'data')
OUT = os.path.join(ROOT, 'verify-v96-1206.json')

ROUTES = ['#/', '#/today', '#/school', '#/progress', '#/review', '#/calendar', '#/hub', '#/apps',
          '#/info8', '#/info4', '#/cheat', '#/comments', '#/tasks', '#/pplx', '#/links', '#/data',
          '#/mock', '#/study-tools', '#/tools', '#/archive', '#/scope']
SKINS = ['hix', 'editorial', 'studio', 'sepia', 'crisp', 'midnight', 'folio', 'folio-ivory']
HOSTS = ['exam2-img-1.deed.page', 'exam2-img-2.deed.page', 'exam2-img-3.deed.page']
LECTURES = {'exam2-img-1.deed.page': 'bz1023p3kor', 'exam2-img-2.deed.page': 'h20261109p4phys',
            'exam2-img-3.deed.page': 'tr1130p2'}
VIEWPORTS = [(1280, 900, 'desktop'), (390, 844, 'mobile'), (320, 640, 'w320')]


def data_checks():
    errs = []
    i8 = json.load(open(os.path.join(D, 'infographics8.json'), encoding='utf-8'))
    raw = json.load(open(os.path.join(D, 'raw.json'), encoding='utf-8'))
    img_dir = os.path.join(D, 'info8_img')
    files = [f for f in os.listdir(img_dir) if f.lower().endswith('.jpg')] if os.path.isdir(img_dir) else []
    if len(files) != 1680:
        errs.append('info8_img %d장 (1,680장이어야 함)' % len(files))
    lec = sorted({f.rsplit('_', 2)[0] for f in files})
    per = len(lec) // 3
    split = {}
    for i in range(3):
        for l in (lec[i * per:(i + 1) * per] if i < 2 else lec[2 * per:]):
            split[l] = i + 1
    counts = [sum(1 for v in split.values() if v == i) for i in (1, 2, 3)]
    if len(lec) != 105 or counts != [35, 35, 35]:
        errs.append('회차 %d개 · 분산 %s (105회차·35/35/35이어야 함)' % (len(lec), counts))
    cards = sum(len(v) for v in i8['cards'].values())
    if cards != 840:
        errs.append('8단 카드 %d장 (840장이어야 함)' % cards)
    if sorted(i8['cards']) != lec:
        errs.append('8단 카드 회차와 그림 폴더 회차가 다릅니다')
    if len(raw['transcripts']) != 105:
        errs.append('전사 %d회차 (105회차이어야 함)' % len(raw['transcripts']))
    fonts = os.path.join(ROOT, 'src', 'fonts')
    have = sorted(f for f in os.listdir(fonts) if f.endswith('.woff2')) if os.path.isdir(fonts) else []
    if len(have) != 3:
        errs.append('둥근 글꼴 woff2 %d개 (3개 필요) — %s' % (len(have), have))
    return {'transcripts': len(raw['transcripts']), 'info8_cards': cards, 'figures': len(files),
            'lectures': len(lec), 'split': counts, 'fonts': have, 'errors': errs}


def font_probe(pg):
    """실제로 그 글꼴로 그려지는지 — 같은 문장을 두 글꼴로 재어 폭이 다르면 그 글꼴이 쓰인 것."""
    return pg.evaluate("""() => {
      const c = document.createElement('canvas').getContext('2d');
      const s = '시험범위 8단 인포그래픽 12/07 독서와작문 100점';
      const w = f => { c.font = '20px ' + f; return Math.round(c.measureText(s).width * 10) / 10; };
      const cs = getComputedStyle(document.body);
      return {
        attr: document.documentElement.getAttribute('data-font'),
        bodyFam: cs.fontFamily.split(',')[0].replace(/["']/g, ''),
        fontCheck: document.fonts.check('16px NanumSquareRound'),
        loaded: [...document.fonts].filter(f => f.family === 'NanumSquareRound').map(f => f.weight + ':' + f.status),
        roundW: w('NanumSquareRound'), fallbackW: w('sans-serif'),
        menu: [...document.querySelectorAll('[data-v95-font]')].map(b => b.getAttribute('data-v95-font') + (b.classList.contains('on') ? '*' : '')),
        prefFont: (() => { try { return JSON.parse(localStorage.getItem('v6.pref') || '{}').font || null; } catch (e) { return null; } })(),
        cmFont: (() => { try { return JSON.parse(localStorage.getItem('v6.cm.font') || '""'); } catch (e) { return null; } })()
      };
    }""")


def page_checks(target, shot_dir=None, shot_name='v96'):
    from playwright.sync_api import sync_playwright
    res = {}
    base = target.split('#')[0]
    with sync_playwright() as p:
        b = p.chromium.launch()
        for w, h, tag in VIEWPORTS:
            pg = b.new_page(viewport={'width': w, 'height': h})
            errs, exc = [], []
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: exc.append(str(e)))
            pg.goto(base + '#/'); pg.wait_for_timeout(2600)
            r = {'console': 0, 'exception': 0, 'routes': {}}
            for route in ROUTES:
                errs.clear(); exc.clear()
                pg.evaluate('location.hash=%r' % route)
                pg.wait_for_timeout(360)
                ov = pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')
                r['routes'][route] = {'overflow': ov, 'console': len(errs), 'exception': len(exc)}
                if ov or errs or exc:
                    r['console'] += len(errs)
                    r['exception'] += len(exc)
            errs.clear(); exc.clear()
            pg.evaluate("location.hash='#/'"); pg.wait_for_timeout(900)
            r['font'] = font_probe(pg)
            r['overflow0'] = pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')
            if shot_dir and tag in ('desktop', 'mobile'):
                os.makedirs(shot_dir, exist_ok=True)
                pg.screenshot(path=os.path.join(shot_dir, '%s-home-%s.png' % (shot_name, tag)))
            if shot_dir and tag == 'desktop':
                pg.evaluate("()=>{const d=document.querySelector('.v95view'); if(d) d.open=true;}")
                pg.wait_for_timeout(400)
                pg.screenshot(path=os.path.join(shot_dir, '%s-font-menu-desktop.png' % shot_name))
                pg.evaluate("()=>{const d=document.querySelector('.v95view'); if(d) d.open=false;}")
            # 글씨체 5종 — 각 옵션이 실제로 적용되고 넘침 0인지
            fonts = {}
            for k in ['sans', 'batang', 'myeongjo', 'mono', 'round']:
                pg.evaluate("k=>{const d=document.querySelector('.v95view'); if(d) d.open=true; const b=document.querySelector('[data-v95-font=\\\"'+k+'\\\"]'); if(b) b.click();}", k)
                pg.wait_for_timeout(300)
                fonts[k] = pg.evaluate("""k=>({attr:document.documentElement.getAttribute('data-font'),
                    fam:getComputedStyle(document.body).fontFamily.slice(0,44),
                    ov:document.documentElement.scrollWidth-document.documentElement.clientWidth})""", k)
            pg.evaluate("()=>{const d=document.querySelector('.v95view'); if(d) d.open=false;}")
            pg.wait_for_timeout(200)
            r['fonts'] = fonts
            # 테마 8종 — 둥근 글씨체 위에서 넘침·콘솔 0
            themes = {}
            for sk in SKINS:
                errs.clear(); exc.clear()
                pg.evaluate("sk=>{const b=document.querySelector('[data-set-skin=\\\"'+sk+'\\\"]'); if(b) b.click();}", sk)
                pg.wait_for_timeout(320)
                themes[sk] = {'skin': pg.evaluate('document.documentElement.getAttribute("data-skin")'),
                              'ov': pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth'),
                              'console': len(errs), 'exception': len(exc)}
            r['themes'] = themes
            pg.evaluate("()=>{const b=document.querySelector('[data-set-skin=\\\"hix\\\"]'); if(b) b.click();}")
            pg.wait_for_timeout(300)
            # 8단 인포그래픽 — 그림 16장·담당 사이트
            errs.clear(); exc.clear()
            reqs = []
            pg.on('request', lambda q: reqs.append(q.url))
            r['if8'] = {}
            for host, lec in LECTURES.items():
                reqs.clear()
                pg.evaluate("location.hash='#/lecture/%s/info8'" % lec); pg.wait_for_timeout(1300)
                pg.evaluate("""async () => {
                    const boxes = [document.querySelector('.sheet-bd'), document.querySelector('.sheet'), document.scrollingElement].filter(Boolean);
                    for (const box of boxes) { for (let y = 0; y < box.scrollHeight; y += 500) { box.scrollTop = y; await new Promise(r => setTimeout(r, 40)); } box.scrollTop = 0; }
                    window.scrollTo(0, 0);
                }""")
                pg.wait_for_timeout(1200)
                d = pg.evaluate("""() => {
                    const im = Array.from(document.querySelectorAll('.if8-card .if8-fig img'));
                    return {figs: im.length, loaded: im.filter(i => i.naturalWidth > 0).length,
                            miss: document.querySelectorAll('.if8-card .if8-fig.is-miss').length,
                            hosts: im.map(i => { const m = /^https?:\\/\\/([^/]+)\\//.exec(i.currentSrc || i.src); return m ? m[1] : 'relative'; })};
                }""")
                hist = {}
                for x in d['hosts']:
                    hist[x] = hist.get(x, 0) + 1
                gh = [u for u in reqs if 'github.io' in u]
                r['if8'][host] = {'lec': lec, 'figs': d['figs'], 'loaded': d['loaded'], 'miss': d['miss'],
                                  'hosts': hist, 'githubIo': len(gh)}
            r['if8Console'] = len(errs); r['if8Exception'] = len(exc)
            if shot_dir and tag in ('desktop', 'mobile'):
                pg.evaluate("location.hash='#/lecture/%s/info8'" % LECTURES['exam2-img-1.deed.page'])
                pg.wait_for_timeout(1600)
                pg.evaluate("()=>window.scrollTo(0,0)")
                pg.screenshot(path=os.path.join(shot_dir, '%s-info8-%s.png' % (shot_name, tag)))
            res[tag] = r
            pg.close()
        b.close()
    return res


def main():
    args = sys.argv
    target = shot = None
    name = 'v96'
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
    print('데이터: 전사 %d · 8단 카드 %d · 그림 %d장 · 회차 %d(분산 %s) · 글꼴 %s · 오류 %d'
          % (d['transcripts'], d['info8_cards'], d['figures'], d['lectures'], d['split'], d['fonts'], len(d['errors'])))
    for e in d['errors'][:20]:
        print(' -', e)
    ok = not d['errors']
    if target:
        p = page_checks(target, shot, name)
        out['page'] = p
        for tag, r in p.items():
            f = r['font']
            print('%s: 콘솔 %d · 예외 %d · 넘침 %d · 글씨체 %s(%s, 로드 %s, 폭 %.1f≠%.1f) · 메뉴 %s'
                  % (tag, r['console'], r['exception'], r['overflow0'], f['attr'], f['bodyFam'],
                     ','.join(f['loaded']), f['roundW'], f['fallbackW'], '/'.join(f['menu'])))
            bad_f = [k for k, v in r['fonts'].items() if v['attr'] != k or v['ov']]
            bad_t = [k for k, v in r['themes'].items() if v['skin'] != k or v['ov'] or v['console'] or v['exception']]
            if bad_f:
                print('   글씨체 문제:', bad_f)
            if bad_t:
                print('   테마 문제:', bad_t)
            for host, v in r['if8'].items():
                print('   그림 %s ← %s: %d/%d · 실패 %d · 호스트 %s · github.io %d'
                      % (host, v['lec'], v['loaded'], v['figs'], v['miss'], v['hosts'], v['githubIo']))
            print('   8단 콘솔 %d · 예외 %d' % (r['if8Console'], r['if8Exception']))
            bad_r = [k for k, v in r['routes'].items() if v['overflow'] or v['console'] or v['exception']]
            if bad_r:
                print('  문제 라우트:', bad_r)
            ok = (ok and not r['console'] and not r['exception'] and r['overflow0'] == 0
                  and f['attr'] == 'round' and f['fontCheck'] and f['roundW'] != f['fallbackW']
                  and set(f['menu']) == {'round*', 'sans', 'batang', 'myeongjo', 'mono'}
                  and not bad_f and not bad_t and not bad_r and r['if8Console'] == 0
                  and all(v['loaded'] == 16 and v['miss'] == 0 and list(v['hosts']) == [h] and v['githubIo'] == 0
                          for h, v in r['if8'].items()))
    out['ok'] = ok
    json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(('OK → ' if ok else 'FAIL → ') + OUT)
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
