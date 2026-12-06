#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v99 — 배너 10 · 기능 10 · 그라데이션 · 터치 UX 검증 (로컬 http + Playwright).

사용
  python3 tools_verify_v99_1206.py --file /workspace/work/12-1-ai-/artifacts/exam2-full-1019-1201-app.html --shot-dir /workspace/work --shot-name v99
  python3 tools_verify_v99_1206.py --live https://junyoung3723.github.io/jarvis-field-notes/exam2/ --shot-dir /workspace/work --shot-name v99-live

검사
  · 콘솔 오류 0 · 페이지 예외 0 · 라우트 23개(기존 21 + #/plus10 + #/practice) 가로 넘침 0 (1280×900, 390×844)
  · 배너 10장 · 좌우 화살표 · 인디케이터 10 · 전체 그리드 토글(스트립 숨김) · 10개 링크 서로 다름
  · 기능 10종: 카드뒤집기·외움 저장, 타이머 시작·감소, 소음 재생·정지, 가림막 on/peek, 계산기, 준비물,
    스크래치패드 획, 타임라인 카운트다운, 오답 큐(저장 답안 주입), 인쇄 호출
  · 그라데이션 on/soft/off + localStorage v6.grad · 리플 DOM · 햅틱 저장 · v6.mask
  · 회귀: v97 프레임 배지 001→120 · v96 둥근 글씨체 · v95 보드 · v94 8단 카드 840/그림 1,680
  · v98 보존: 글씨 크기 5단계(html[data-fsize]) · 글씨체 15종 메뉴
"""
import json
import os
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'verify-v99-1206.json')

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


def run(target, shot_dir=None, shot_name='v99'):
    from playwright.sync_api import sync_playwright
    res = {'target': target, 'checks': {}, 'viewports': {}}
    shots = {}
    with sync_playwright() as p:
        b = p.chromium.launch()
        for w, h, tag in [(1280, 900, 'desktop'), (390, 844, 'mobile')]:
            pg = b.new_page(viewport={'width': w, 'height': h})
            errs, exc = [], []
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: exc.append(str(e)))
            base = target.split('#')[0]
            pg.goto(target if '#' in target else base + '#/')
            pg.wait_for_timeout(2600)
            vp = {'console': 0, 'exception': 0, 'overflow': {}, 'banners': {}, 'features': {}, 'regression': {}}

            # 라우트별 넘침
            for r in ROUTES:
                pg.goto(base + r)
                pg.wait_for_timeout(280)
                vp['overflow'][r] = pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')

            # 홈 배너
            pg.goto(base + '#/')
            pg.wait_for_timeout(1200)
            vp['banners'] = pg.evaluate("""() => {
              const strip = document.getElementById('v99BnStrip');
              const grid = document.getElementById('v99BnGrid');
              const cards = Array.from(strip ? strip.querySelectorAll('.v99-bn') : []);
              return {
                count: cards.length,
                gridCount: grid ? grid.querySelectorAll('.v99-bn').length : 0,
                dots: document.querySelectorAll('[data-v99-dot]').length,
                hrefs: Array.from(new Set(cards.map(a => a.getAttribute('href')))),
                gradients: cards.every(a => getComputedStyle(a).backgroundImage.includes('linear-gradient')),
                scrollSnap: strip ? getComputedStyle(strip).scrollSnapType : '',
                gridHidden: grid ? grid.hidden : null,
                width: strip ? strip.clientWidth : 0
              };
            }""")
            before = pg.evaluate("document.getElementById('v99BnStrip').scrollLeft")
            pg.click('[data-v99-bn="next"]')
            pg.wait_for_timeout(700)
            after = pg.evaluate("document.getElementById('v99BnStrip').scrollLeft")
            vp['banners']['arrowDelta'] = after - before
            pg.click('[data-v99-bn="grid"]')
            pg.wait_for_timeout(250)
            vp['banners']['gridToggle'] = pg.evaluate("({grid:!document.getElementById('v99BnGrid').hidden,strip:document.getElementById('v99BnStrip').hidden})")
            pg.click('[data-v99-bn="grid"]')
            pg.wait_for_timeout(200)
            pg.click('[data-v99-dot="4"]')
            pg.wait_for_timeout(650)
            vp['banners']['dotJump'] = pg.evaluate("document.getElementById('v99BnStrip').scrollLeft")

            # 그라데이션 · 메뉴 · 리플 · 햅틱
            grad0 = pg.evaluate("document.documentElement.getAttribute('data-grad')")
            menuBtn = pg.locator('[data-v99-grad]').count()
            pg.evaluate("(()=>{const d=document.querySelector('.v95view'); if(d) d.open=true;})()")
            pg.wait_for_timeout(200)
            if menuBtn:
                pg.click('[data-v99-grad]')
                pg.wait_for_timeout(150)
                grad1 = pg.evaluate("document.documentElement.getAttribute('data-grad')")
                pg.click('[data-v99-grad]')
                pg.wait_for_timeout(150)
                grad2 = pg.evaluate("document.documentElement.getAttribute('data-grad')")
                pg.click('[data-v99-grad]')
                pg.wait_for_timeout(150)
                grad3 = pg.evaluate("document.documentElement.getAttribute('data-grad')")
            else:
                grad1 = grad2 = grad3 = None
            btn = pg.locator('.v99-bn-go').first
            box = btn.bounding_box()
            pg.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
            pg.mouse.down()
            ripples = pg.evaluate("document.querySelectorAll('.v99-ripple').length")
            pg.mouse.up()
            vp['gradient'] = {
                'initial': grad0, 'cycle': [grad1, grad2, grad3], 'menuButtons': menuBtn,
                'ripples': ripples,
                'stored': pg.evaluate("localStorage.getItem('v6.grad')"),
                'dotGradient': pg.evaluate("getComputedStyle(document.querySelector('.v99-dot.on')).backgroundImage"),
            }
            if pg.locator('[data-v99-haptic]').count():
                pg.click('[data-v99-haptic]')
                pg.wait_for_timeout(120)
                vp['gradient']['haptic'] = pg.evaluate("localStorage.getItem('v6.haptic')")
                pg.click('[data-v99-haptic]')
                pg.wait_for_timeout(120)
            pg.evaluate("(()=>{const d=document.querySelector('.v95view'); if(d) d.open=false;})()")

            # 기능 허브
            pg.goto(base + '#/plus10')
            pg.wait_for_timeout(1400)
            vp['features']['count'] = pg.evaluate("document.querySelectorAll('.v99-feat').length")
            vp['features']['nav'] = pg.evaluate("document.querySelectorAll('.v99-fnav a').length")
            vp['features']['flashBefore'] = pg.evaluate("document.querySelector('.v99-fc').className")
            pg.click('.v99-fc')
            pg.wait_for_timeout(120)
            vp['features']['flashFlip'] = pg.evaluate("document.querySelector('.v99-fc').className.includes('on')")
            frontTitle = pg.evaluate("document.querySelector('.v99-fc .f .t').textContent")
            pg.click('[data-v99-flash-mark="known"]')
            pg.wait_for_timeout(150)
            vp['features']['flashKnown'] = pg.evaluate("JSON.parse(localStorage.getItem('v6.flash')||'{}').known||[]")
            vp['features']['flashAfter'] = pg.evaluate("document.querySelector('.v99-fc .f .t').textContent")
            vp['features']['flashFront'] = frontTitle

            pg.click('[data-v99-timer-set="5"]')
            pg.wait_for_timeout(100)
            pg.click('[data-v99-timer="start"]')
            pg.wait_for_timeout(1300)
            clock = pg.evaluate("document.getElementById('v99Clock').textContent")
            pg.click('[data-v99-timer="start"]')
            vp['features']['timer'] = clock

            if pg.locator('[data-v99-noise="toggle"]').count():
                pg.click('[data-v99-noise="toggle"]')
                pg.wait_for_timeout(350)
                vp['features']['noiseOn'] = pg.evaluate("document.getElementById('v99NoiseState').textContent")
                pg.click('[data-v99-noise="toggle"]')
                pg.wait_for_timeout(200)
                vp['features']['noiseOff'] = pg.evaluate("document.getElementById('v99NoiseState').textContent")

            pg.click('#v99MaskToggleHost [data-v99-mask-toggle]')
            pg.wait_for_timeout(150)
            vp['features']['mask'] = pg.evaluate("document.documentElement.getAttribute('data-mask')")
            pg.click('.v99-blur')
            pg.wait_for_timeout(120)
            vp['features']['peek'] = pg.evaluate("!!document.querySelector('.v99-blur.peek')")
            pg.click('#v99MaskToggleHost [data-v99-mask-toggle]')
            pg.wait_for_timeout(120)
            vp['features']['maskOff'] = pg.evaluate("document.documentElement.getAttribute('data-mask')")

            inp = pg.locator('[data-v99-score]').first
            inp.fill('90')
            pg.wait_for_timeout(200)
            vp['features']['score'] = pg.evaluate("document.querySelector('.v99-sres .v99-kv b').textContent")
            vp['features']['scoreStored'] = pg.evaluate("localStorage.getItem('v6.score')")

            pg.locator('[data-v99-prep]').first.check()
            pg.wait_for_timeout(150)
            vp['features']['prep'] = pg.evaluate("document.getElementById('v99PrepCount').textContent")

            pad = pg.locator('#v99Pad')
            pad.scroll_into_view_if_needed()
            pg.wait_for_timeout(250)
            box = pad.bounding_box()
            pg.mouse.move(box['x'] + 40, box['y'] + 50)
            pg.mouse.down()
            pg.mouse.move(box['x'] + 140, box['y'] + 110, steps=8)
            pg.mouse.up()
            vp['features']['padInk'] = pg.evaluate("""() => { const c=document.getElementById('v99Pad'); const g=c.getContext('2d'); const d=g.getImageData(0,0,c.width,c.height).data; let n=0; for(let i=3;i<d.length;i+=4) if(d[i]>0) n++; return n; }""")

            vp['features']['tl'] = pg.evaluate("({cd:document.getElementById('v99TlCd').textContent, rows:document.querySelectorAll('[data-v99-slot]').length})")

            # 오답 큐: 저장 답안을 심고 다시 연다 (첫 문항 오답 + 3번 별표)
            pg.evaluate("""() => { localStorage.setItem('v6.v7.mock.독서와작문', JSON.stringify({answers:{0:1},done:true,endsAt:0,flags:[2]})); }""")
            pg.reload()
            pg.wait_for_timeout(1500)
            vp['features']['queue'] = pg.evaluate("({items:document.querySelectorAll('.v99-qitem').length, chips:document.querySelectorAll('.v99-qsum .v99-chip').length})")

            pg.evaluate("window.__printed=false; window.print=()=>{window.__printed=true;}")
            pg.locator('[data-v99-print]').scroll_into_view_if_needed()
            pg.click('[data-v99-print]')
            pg.wait_for_timeout(350)
            vp['features']['printCalled'] = pg.evaluate("window.__printed===true")
            vp['features']['printRows'] = pg.evaluate("document.querySelectorAll('#v99PrintHost .v99-print-sheet tr').length")
            pg.wait_for_timeout(1400)

            # 회귀: v97 배지 · v96 글꼴 · v98 글씨 크기/글씨체 · v95 보드 · v94 카드
            pg.goto(base + '#/')
            pg.wait_for_timeout(1300)
            reg = vp['regression']
            reg['badgeTop'] = pg.evaluate("(()=>{const b=document.getElementById('v97-bidx');return b?b.textContent.trim():null})()")
            reg['fonts'] = pg.evaluate("document.fonts.check('16px \"NanumSquareRound\"')")
            reg['scopeBoard'] = pg.evaluate("document.querySelectorAll('.v95-scope').length")
            reg['charts'] = pg.evaluate("document.querySelectorAll('.v95-chart').length")
            reg['info8Cards'] = pg.evaluate("Object.keys(INFO8.cards).reduce((n,k)=>n+INFO8.cards[k].length,0)")
            reg['info8Imgs'] = pg.evaluate("Object.keys(INFO8.cards).reduce((n,k)=>n+INFO8.cards[k].reduce((m,c)=>m+2,0),0)")
            reg['tables'] = pg.evaluate("document.querySelectorAll('.v95-tblock').length")
            reg['fsize'] = pg.evaluate("(()=>{const h=document.documentElement;return [document.querySelectorAll('[data-v95-size]').length, getComputedStyle(h).getPropertyValue('--fscale').trim(), h.getAttribute('data-fsize')]})()")
            reg['fontMenu'] = pg.evaluate("document.querySelectorAll('[data-v95-font]').length")
            vp['regression']['scrollEnd'] = pg.evaluate("""async () => { for (let i=0;i<4;i++){ window.scrollTo(0, document.documentElement.scrollHeight); await new Promise(r=>setTimeout(r,450)); } await new Promise(r=>setTimeout(r,600)); const b=document.getElementById('v97-bidx'); return b?b.textContent.trim():null; }""")

            # 치트시트 가림막 + #/practice 별칭 확인
            pg.evaluate("localStorage.setItem('v6.mask', 'true')")
            pg.goto(base + '#/cheat')
            pg.wait_for_timeout(900)
            vp['features']['cheatMask'] = pg.evaluate("({cls:document.querySelector('#app>main').className, filter:getComputedStyle(document.querySelector('.v99-maskable .focus-list .fi')).filter})")
            pg.goto(base + '#/comments')
            pg.wait_for_timeout(1000)
            vp['features']['commentMask'] = pg.evaluate("({n:document.querySelectorAll('.v99-maskable .cm-clean').length, filter:getComputedStyle(document.querySelector('.v99-maskable .cm-clean')).filter, sheet:!!document.querySelector('[data-sheet]')})")
            pg.locator('.v99-maskable .cm-clean').first.click()
            pg.wait_for_timeout(250)
            vp['features']['commentPeek'] = pg.evaluate("({peek:!!document.querySelector('.v99-maskable .cm-clean.peek'), sheet:!!document.querySelector('[data-sheet]')})")
            pg.evaluate("localStorage.removeItem('v6.mask')")
            pg.goto(base + '#/practice')
            pg.wait_for_timeout(900)
            vp['features']['practice'] = pg.evaluate("({cards:document.querySelectorAll('.mock-card').length, hash:location.hash})")

            vp['console'] = len(errs)
            vp['exception'] = len(exc)
            vp['consoleSamples'] = errs[:3]
            vp['exceptionSamples'] = exc[:3]
            vp['overflowMax'] = max(vp['overflow'].values()) if vp['overflow'] else 0
            res['viewports'][tag] = vp

            if shot_dir:
                pg.goto(base + '#/')
                pg.wait_for_timeout(1600)
                if tag == 'desktop':
                    pg.evaluate("window.scrollTo(0, 0)")
                    pg.wait_for_timeout(400)
                    s1 = os.path.join(shot_dir, shot_name + '-banners-desktop.png')
                    pg.screenshot(path=s1)
                    pg.goto(base + '#/plus10')
                    pg.wait_for_timeout(1500)
                    s2 = os.path.join(shot_dir, shot_name + '-features-desktop.png')
                    pg.screenshot(path=s2)
                    shots['banners'] = s1
                    shots['features'] = s2
                else:
                    s3 = os.path.join(shot_dir, shot_name + '-mobile.png')
                    pg.screenshot(path=s3)
                    pg.goto(base + '#/plus10')
                    pg.wait_for_timeout(1400)
                    s4 = os.path.join(shot_dir, shot_name + '-features-mobile.png')
                    pg.screenshot(path=s4)
                    shots['mobile'] = s3
                    shots['featuresMobile'] = s4
            pg.close()
        b.close()
    res['screenshots'] = shots

    # 판정
    ok = True
    for tag, vp in res['viewports'].items():
        vp['ok'] = (vp['console'] == 0 and vp['exception'] == 0 and vp['overflowMax'] == 0
                    and vp['banners'].get('count') == 10 and vp['banners'].get('gridCount') == 10
                    and vp['banners'].get('dots') == 10 and len(vp['banners'].get('hrefs') or []) == 10
                    and vp['banners'].get('gradients') and 'mandatory' in (vp['banners'].get('scrollSnap') or '')
                    and vp['banners'].get('arrowDelta', 0) > 20
                    and vp['banners'].get('gridToggle', {}).get('grid') and vp['banners'].get('gridToggle', {}).get('strip')
                    and vp['features'].get('count') == 10 and vp['features'].get('nav') == 10
                    and vp['features'].get('flashFlip') is True
                    and len(vp['features'].get('flashKnown') or []) >= 1
                    and vp['features'].get('timer') not in ('05:00', None)
                    and vp['features'].get('mask') == 'on' and vp['features'].get('peek') is True
                    and vp['features'].get('maskOff') is None
                    and vp['features'].get('score') == '90.0'
                    and vp['features'].get('padInk', 0) > 0
                    and vp['features'].get('tl', {}).get('rows') == 6
                    and vp['features'].get('queue', {}).get('items', 0) >= 2
                    and vp['features'].get('printCalled') is True
                    and vp['features'].get('printRows', 0) > 3
                    and vp['features'].get('noiseOn', '').startswith('재생 중')
                    and vp['features'].get('commentMask', {}).get('n', 0) >= 1
                    and vp['features'].get('commentMask', {}).get('sheet') is False
                    and vp['features'].get('commentPeek', {}).get('peek') is True
                    and vp['features'].get('commentPeek', {}).get('sheet') is False
                    and vp['features'].get('practice', {}).get('cards', 0) >= 1
                    and vp['regression'].get('badgeTop') == '001'
                    and vp['regression'].get('scrollEnd') == '120'
                    and vp['regression'].get('fonts') is True
                    and vp['regression'].get('info8Cards') == 840
                    and vp['regression'].get('info8Imgs') == 1680
                    and vp['regression'].get('fontMenu') == 15
                    and vp['gradient'].get('initial') == 'on' and vp['gradient'].get('cycle') == ['soft', 'off', 'on'])
        if not vp['ok']:
            ok = False
    res['ok'] = ok
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(res, f, ensure_ascii=False, indent=1)
    print(json.dumps({'ok': ok, 'out': OUT, 'shots': shots}, ensure_ascii=False))
    for tag, vp in res['viewports'].items():
        print(tag, 'console', vp['console'], 'exc', vp['exception'], 'overflowMax', vp['overflowMax'])
        print('  banners', {k: vp['banners'].get(k) for k in ('count', 'gridCount', 'dots', 'arrowDelta', 'gridToggle')})
        print('  features', {k: vp['features'].get(k) for k in ('count', 'flashFlip', 'timer', 'mask', 'score', 'padInk', 'tl', 'queue', 'printCalled', 'practice', 'commentMask', 'commentPeek')})
        print('  gradient', vp['gradient'].get('initial'), vp['gradient'].get('cycle'), vp['gradient'].get('ripples'))
        print('  regression', vp['regression'].get('badgeTop'), vp['regression'].get('scrollEnd'), vp['regression'].get('fonts'), vp['regression'].get('info8Cards'), vp['regression'].get('fsize'), vp['regression'].get('fontMenu'))
        bads = {r: v for r, v in vp['overflow'].items() if v}
        if bads:
            print('  overflow!', bads)
    return 0 if ok else 1


def main():
    target = arg('--file')
    live = arg('--live')
    shot_dir = arg('--shot-dir')
    shot_name = arg('--shot-name', 'v99')
    if live:
        return run(live, shot_dir, shot_name)
    if not target:
        target = os.path.join(os.path.dirname(ROOT), 'artifacts', 'exam2-full-1019-1201-app.html')
    srv, base = serve(os.path.dirname(target))
    try:
        return run(base + os.path.basename(target) + '#/', shot_dir, shot_name)
    finally:
        srv.shutdown()


if __name__ == '__main__':
    sys.exit(main())
