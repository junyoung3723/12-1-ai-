#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v100 — 전체 UX 다듬기 검증 (로컬 http + Playwright).

사용
  python3 tools_verify_v100_1206.py --file /workspace/work/12-1-ai-/artifacts/exam2-full-1019-1201-app.html \
      --shot-dir /workspace/work --shot-name v100
  python3 tools_verify_v100_1206.py --live https://junyoung3723.github.io/jarvis-field-notes/exam2/ \
      --shot-dir /workspace/work --shot-name v100-live

검사
  · 콘솔 오류 0 · 페이지 예외 0 · 23개 라우트 가로 넘침 0 — 1280×900 · 390×844 · 320×700
  · 푸터 원장형 카드: 빠른 이동 6칩(홈·시험범위·기능10·모의고사·인포8단·치트) · 맨 위로 클릭 → scrollY 0
  · 플로팅 배지: 접기 토글·저장(v6.v100badge) · 푸터/탭바와 겹침 0 · 푸터에서는 물러남
  · v99 배너 「전체 10개」: 스트립 display:none · 화면에 보이는 배너 10장(20장 중복 없음)
  · 통일 토스트: 글씨 크기·테마·복사 → .v67-toast-i 문구, 탭바 위 위치
  · ESC: 테마 메뉴·강의 시트 닫힘 · 포커스 복귀
  · 빈 상태: #/review 다음 행동 버튼 · 코멘트 검색 결과 없음에도 버튼
  · 활성 탭: #/practice → 실전 하나만 on · aria-current · #/scope → D-1
  · 터치 영역: .btn 최소 높이 · 가로 넘침 320px 0
  · 회귀: v99 배너 10·기능 10 · v98 크기 5/글씨체 15 · v95 보드 · v97 배지 001→120 · v94 840/1680
"""
import json
import os
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'verify-v100-1206.json')

ROUTES = ['#/', '#/today', '#/school', '#/progress', '#/review', '#/calendar', '#/hub', '#/apps',
          '#/info8', '#/info4', '#/cheat', '#/comments', '#/tasks', '#/pplx', '#/links', '#/data',
          '#/mock', '#/study-tools', '#/tools', '#/archive', '#/scope', '#/plus10', '#/practice']

CHIPS = ['#/', '#/scope', '#/plus10', '#/mock', '#/info8', '#/cheat']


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


OVERLAP_JS = """(() => {
  const bd = document.getElementById('v97-badge');
  if (!bd) return { badge: false };
  const a = bd.getBoundingClientRect();
  const inter = (el) => {
    if (!el) return 0;
    const r = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(a.right, r.right) - Math.max(a.left, r.left));
    const y = Math.max(0, Math.min(a.bottom, r.bottom) - Math.max(a.top, r.top));
    return Math.round(x * y);
  };
  const fx = document.getElementById('v100Fx');
  const row = document.querySelector('.footer .row');
  const tb = document.querySelector('.tabbar');
  const cs = getComputedStyle(bd);
  return {
    badge: true, opacity: +cs.opacity, display: cs.display,
    rect: { x: Math.round(a.x), y: Math.round(a.y), w: Math.round(a.width), h: Math.round(a.height) },
    ft: document.documentElement.getAttribute('data-v100-ft'),
    bmin: document.documentElement.getAttribute('data-v100-bmin'),
    overlapFx: inter(fx), overlapRow: inter(row), overlapTab: inter(tb),
    tabbarTop: tb ? Math.round(tb.getBoundingClientRect().top) : null,
  };
})()"""

FOOTER_JS = """(() => {
  const fx = document.getElementById('v100Fx');
  const chips = Array.from(document.querySelectorAll('.v100-chip'));
  const top = document.querySelector('[data-v100="top"]');
  const tb = document.querySelector('.tabbar');
  const foot = document.querySelector('.footer');
  const last = foot ? foot.querySelector('.row > div:last-child') : null;
  const r = (e) => e ? e.getBoundingClientRect() : null;
  return {
    fx: !!fx, chipCount: chips.length,
    hrefs: chips.map(a => a.getAttribute('href')),
    labels: chips.map(a => (a.textContent || '').replace(/\\s+/g, ' ').trim()),
    active: (document.querySelector('.v100-chip.on') || {}).getAttribute ? document.querySelector('.v100-chip.on').getAttribute('href') : null,
    topBtn: !!top, topH: top ? Math.round(top.getBoundingClientRect().height) : 0,
    footerBottomGap: foot && tb ? Math.round(tb.getBoundingClientRect().top - (last ? last.getBoundingClientRect().bottom : foot.getBoundingClientRect().bottom)) : null,
    docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
})()"""


def run(target, shot_dir=None, shot_name='v100'):
    from playwright.sync_api import sync_playwright
    res = {'target': target, 'checks': {}, 'viewports': {}, 'shots': {}}
    with sync_playwright() as p:
        b = p.chromium.launch()
        for w, h, tag in [(1280, 900, 'desktop'), (390, 844, 'mobile'), (320, 700, 'narrow')]:
            pg = b.new_page(viewport={'width': w, 'height': h})
            errs, exc = [], []
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: exc.append(str(e)))
            base = target.split('#')[0]
            pg.goto(target if '#' in target else base + '#/')
            pg.wait_for_timeout(2600)
            vp = {'console': [], 'exceptions': [], 'overflow': {}, 'footer': {}, 'badge': {},
                  'bannerFix': {}, 'toast': {}, 'esc': {}, 'empty': {}, 'active': {}, 'touch': {},
                  'smoothTop': {}, 'regression': {}}

            # ── 라우트별 넘침
            for r in ROUTES:
                pg.goto(base + r)
                pg.wait_for_timeout(260)
                vp['overflow'][r] = pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')

            # ── 푸터 카드
            pg.goto(base + '#/')
            pg.wait_for_timeout(900)
            vp['footer'] = pg.evaluate(FOOTER_JS)
            pg.evaluate('window.scrollTo(0, document.documentElement.scrollHeight)')
            pg.wait_for_timeout(600)
            vp['footer']['bottom'] = pg.evaluate("""() => {
              const tb = document.querySelector('.tabbar');
              const last = document.querySelector('.footer .row > div:last-child');
              const fx = document.getElementById('v100Fx');
              const tbOn = tb && getComputedStyle(tb).display !== 'none';
              const tbR = tbOn ? tb.getBoundingClientRect() : null;
              const lR = last ? last.getBoundingClientRect() : null;
              return { tabbarTop: tbR ? Math.round(tbR.top) : null,
                       textBottom: lR ? Math.round(lR.bottom) : null,
                       gap: (tbOn && last) ? Math.round(tbR.top - lR.bottom) : null,
                       fxBottom: fx ? Math.round(fx.getBoundingClientRect().bottom) : null };
            }""")
            pg.evaluate('window.scrollTo(0, document.documentElement.scrollHeight)')
            pg.wait_for_timeout(700)
            vp['badge'] = pg.evaluate(OVERLAP_JS)
            # 맨 위로 클릭 → 부드럽게 0
            y0 = pg.evaluate('Math.round(scrollY)')
            pg.click('[data-v100="top"]')
            pg.wait_for_timeout(120)
            ymid = pg.evaluate('Math.round(scrollY)')
            try:
                pg.wait_for_function('Math.round(scrollY) === 0', timeout=2500)
            except Exception:
                pass
            vp['smoothTop'] = {'from': y0, 'mid': ymid, 'end': pg.evaluate('Math.round(scrollY)')}

            # ── 배지 접기 토글 + 저장
            pg.evaluate('window.scrollTo(0, Math.round(document.documentElement.scrollHeight*0.35))')
            pg.wait_for_timeout(500)
            pg.click('[data-v100="bmin"]')
            pg.wait_for_timeout(260)
            vp['badge']['afterToggle'] = pg.evaluate("({bmin:document.documentElement.getAttribute('data-v100-bmin'), stored:localStorage.getItem('v6.v100badge'), w:Math.round(document.getElementById('v97-badge').getBoundingClientRect().width)})")
            pg.reload()
            pg.wait_for_timeout(2000)
            vp['badge']['afterReload'] = pg.evaluate("({bmin:document.documentElement.getAttribute('data-v100-bmin'), stored:localStorage.getItem('v6.v100badge'), w:Math.round(document.getElementById('v97-badge').getBoundingClientRect().width)})")
            pg.evaluate('window.scrollTo(0, Math.round(document.documentElement.scrollHeight*0.35))')
            pg.wait_for_timeout(400)
            pg.click('[data-v100="bmin"]')
            pg.wait_for_timeout(250)

            # ── v99 배너 「전체 10개」 — 스트립 실제 숨김(20장 중복 없음)
            pg.goto(base + '#/')
            pg.wait_for_timeout(1400)
            pg.click('[data-v99-bn="grid"]')
            pg.wait_for_timeout(400)
            vp['bannerFix'] = pg.evaluate("""() => {
              const strip = document.getElementById('v99BnStrip');
              const grid = document.getElementById('v99BnGrid');
              const vis = (el) => el && el.offsetParent !== null;
              const cards = Array.from(document.querySelectorAll('.v99-bn'));
              return {
                stripHidden: strip ? strip.hidden : null,
                stripDisplay: strip ? getComputedStyle(strip).display : null,
                gridHidden: grid ? grid.hidden : null,
                gridDisplay: grid ? getComputedStyle(grid).display : null,
                gridCards: grid ? grid.querySelectorAll('.v99-bn').length : 0,
                visibleCards: cards.filter(vis).length,
                stripCards: strip ? strip.querySelectorAll('.v99-bn').length : 0,
              };
            }""")
            pg.click('[data-v99-bn="grid"]')
            pg.wait_for_timeout(250)
            vp['bannerFix']['afterToggleBack'] = pg.evaluate("""() => {
              const strip = document.getElementById('v99BnStrip');
              return { stripDisplay: strip ? getComputedStyle(strip).display : null,
                       visibleCards: Array.from(document.querySelectorAll('.v99-bn')).filter(e => e.offsetParent !== null).length };
            }""")

            # ── 통일 토스트 (글씨 크기)
            pg.evaluate("document.querySelectorAll('.v67-toast-i').forEach(e=>e.remove())")
            pg.evaluate("(()=>{const d=document.querySelector('.v95view'); if(d) d.open=true;})()")
            pg.wait_for_timeout(200)
            before = pg.evaluate("document.documentElement.getAttribute('data-fsize')")
            pg.click('[data-v95-size="l"]')
            pg.wait_for_timeout(300)
            t1 = pg.evaluate("Array.from(document.querySelectorAll('.v67-toast-i')).map(e=>e.textContent.trim()).slice(-1)[0]||''")
            tpos = pg.evaluate("(()=>{const t=document.querySelector('.v67-toast'); if(!t) return null; const r=t.getBoundingClientRect(); const tb=document.querySelector('.tabbar'); return {bottom:Math.round(innerHeight-r.bottom), tabbarTop: tb?Math.round(tb.getBoundingClientRect().top):null, text: (t.textContent||'').trim()};})()")
            pg.click('[data-v95-size="m"]')
            pg.wait_for_timeout(200)
            vp['toast'] = {'sizeToast': t1.strip(), 'pos': tpos, 'fsizeBefore': before,
                           'fsizeAfter': pg.evaluate("document.documentElement.getAttribute('data-fsize')")}
            # 복사 토스트
            pg.goto(base + '#/links')
            pg.wait_for_timeout(700)
            if pg.locator('[data-copyurl]').count():
                pg.locator('[data-copyurl]').first.click()
                pg.wait_for_timeout(600)
                vp['toast']['copyToast'] = pg.evaluate("Array.from(document.querySelectorAll('.v67-toast-i')).map(e=>e.textContent.trim()).join(' | ')")
                pg.evaluate("(()=>{const b=document.querySelector('[data-close]'); if(b) b.click();})()")
            # 테마 토스트
            pg.goto(base + '#/')
            pg.wait_for_timeout(900)
            def pick_skin(i):
                if pg.locator('.skindd > summary').count():
                    if pg.evaluate("!!document.querySelector('.skindd[open]')") is False:
                        pg.click('.skindd > summary')
                        pg.wait_for_timeout(220)
                    loc = pg.locator('[data-set-skin]')
                    if loc.count() > i:
                        loc.nth(i).click(force=True)
                        pg.wait_for_timeout(320)
            pick_skin(1)
            vp['toast']['themeToast'] = pg.evaluate("Array.from(document.querySelectorAll('.v67-toast-i')).map(e=>e.textContent.trim()).slice(-1)[0]||''")
            # 테마 시험 후 기본(힉스필드)으로 되돌린다 — 스크린샷·회귀 검사는 기본 스킨 기준
            pg.evaluate("localStorage.removeItem('v6.skin4'); localStorage.removeItem('v6.skin3'); localStorage.setItem('v6.skin4','hix'); localStorage.setItem('v6.skin3','hix');")
            pg.goto(base + '#/')
            pg.wait_for_timeout(1400)
            vp['toast']['skinBack'] = pg.evaluate("document.documentElement.getAttribute('data-skin')")

            # ── ESC: 테마 메뉴
            pg.click('.skindd > summary')
            pg.wait_for_timeout(200)
            opened = pg.evaluate("!!document.querySelector('.skindd[open]')")
            pg.keyboard.press('Escape')
            pg.wait_for_timeout(250)
            vp['esc']['menu'] = {'opened': opened, 'after': pg.evaluate("!!document.querySelector('.skindd[open]')"),
                                 'focus': pg.evaluate("(document.activeElement && document.activeElement.tagName + '.' + (document.activeElement.className||'')) || ''")}
            # ESC: 강의 시트
            pg.goto(base + '#/courses')
            pg.wait_for_timeout(900)
            if pg.locator('.lecture').count():
                pg.locator('.lecture').first.click()
                pg.wait_for_timeout(800)
                sheetBefore = pg.evaluate("!!document.querySelector('.sheet')")
                pg.keyboard.press('Escape')
                pg.wait_for_timeout(500)
                vp['esc']['sheet'] = {'opened': sheetBefore, 'after': pg.evaluate("!!document.querySelector('.sheet')"),
                                      'focus': pg.evaluate("document.activeElement ? document.activeElement.tagName : ''")}

            # ── 빈 상태 다음 행동
            pg.goto(base + '#/review')
            pg.wait_for_timeout(900)
            vp['empty']['review'] = pg.evaluate("(()=>{const b=document.querySelector('.v100-empty-act'); return {acts:b?b.querySelectorAll('a').length:0, texts:b?Array.from(b.querySelectorAll('a')).map(a=>a.textContent.trim()):[]};})()")
            pg.goto(base + '#/comments')
            pg.wait_for_timeout(900)
            if pg.locator('#cmQ').count():
                pg.fill('#cmQ', 'zzz없는검색어zzz')
                pg.wait_for_timeout(500)
                vp['empty']['search'] = pg.evaluate("(()=>{const e=document.querySelector('#app > main .empty'); const b=e?e.querySelector('.v100-empty-act'):null; return {text:e?e.textContent.trim().slice(0,40):'', acts:b?b.querySelectorAll('a').length:0};})()")

            # ── 활성 탭
            pg.goto(base + '#/practice')
            pg.wait_for_timeout(800)
            vp['active']['practice'] = pg.evaluate("""() => {
              const tb = Array.from(document.querySelectorAll('.tabbar a.on'));
              const nv = Array.from(document.querySelectorAll('.nav a.on'));
              return { tabOn: tb.map(a=>a.getAttribute('href')), tabCount: tb.length,
                       navOn: nv.map(a=>a.getAttribute('href')), aria: tb.filter(a=>a.getAttribute('aria-current')==='page').length };
            }""")
            pg.goto(base + '#/scope')
            pg.wait_for_timeout(800)
            vp['active']['scope'] = pg.evaluate("""() => {
              const nv = Array.from(document.querySelectorAll('.nav a.on'));
              return { navOn: nv.map(a=>a.getAttribute('href')), navCount: nv.length };
            }""")

            # ── 터치 영역
            pg.goto(base + '#/plus10')
            pg.wait_for_timeout(900)
            vp['touch'] = pg.evaluate("""() => {
              const els = Array.from(document.querySelectorAll('main .btn, main .chip, .nav a, .tabbar a'));
              const vis = els.filter(e => e.offsetParent !== null);
              const hs = vis.map(e => Math.round(e.getBoundingClientRect().height));
              const minH = hs.length ? Math.min(...hs) : null;
              return { n: hs.length, minH, under40: hs.filter(x => x < 40).length };
            }""")

            # ── 회귀
            pg.goto(base + '#/')
            pg.wait_for_timeout(1200)
            vp['regression'] = pg.evaluate("""() => {
              const q = (s) => document.querySelectorAll(s).length;
              const badge = document.getElementById('v97-badge');
              return {
                banners: Array.from(document.querySelectorAll('.v99-bn')).filter(e => e.offsetParent !== null).length,
                bannerDom: q('.v99-bn'), dots: q('[data-v99-dot]'),
                fsize: q('[data-v95-size]'), fonts: q('[data-v95-font]'),
                scopeBoard: !!document.querySelector('.v95-scope'),
                frameIdx: (document.getElementById('v97-bidx') || {}).textContent || '',
                badge: badge ? getComputedStyle(badge).display : '',
                grad: document.documentElement.getAttribute('data-grad'),
                fontFamily: getComputedStyle(document.body).fontFamily.slice(0, 60),
              };
            }""")
            pg.goto(base + '#/info8')
            pg.wait_for_timeout(1200)
            vp['regression']['info8'] = pg.evaluate("""() => ({
              tiles: document.querySelectorAll('.if8-tile').length,
              count: (document.getElementById('if8Count') || {}).textContent || '',
              badges: (document.querySelector('.if8-badges') || {}).textContent || '',
              hiddenGridCards: Array.from(document.querySelectorAll('.v99-bn')).filter(e => e.offsetParent !== null).length,
            })""")
            tile = pg.locator('.if8-tile').first
            if tile.count():
                tile.click()
                pg.wait_for_timeout(1600)
                vp['regression']['info8Lecture'] = pg.evaluate("""() => ({
                  caps: document.querySelectorAll('.if8-cap').length,
                  figs: document.querySelectorAll('.if8-figs img').length,
                })""")
            pg.goto(base + '#/plus10')
            pg.wait_for_timeout(1000)
            vp['regression']['plus10'] = pg.evaluate("() => document.querySelectorAll('[id^=\"v99-f-\"]').length")

            # ── 스크린샷
            if shot_dir:
                os.makedirs(shot_dir, exist_ok=True)
                def shot(path, route, full=False, scroll=None):
                    pg.goto(base + route)
                    pg.wait_for_timeout(1500)
                    if scroll is not None:
                        pg.evaluate('window.scrollTo(0, document.documentElement.scrollHeight)')
                        pg.wait_for_timeout(800)
                    pg.screenshot(path=path, full_page=full)
                if tag == 'desktop':
                    shot(os.path.join(shot_dir, '%s-home-desktop.png' % shot_name), '#/')
                    shot(os.path.join(shot_dir, '%s-footer-desktop.png' % shot_name), '#/', scroll=True)
                if tag == 'mobile':
                    shot(os.path.join(shot_dir, '%s-footer-mobile.png' % shot_name), '#/', scroll=True)
                vp['shots'] = True

            vp['console'] = errs[:8]
            vp['exceptions'] = exc[:8]
            res['viewports'][tag] = vp
            pg.close()
        b.close()
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(res, f, ensure_ascii=False, indent=1)
    return res


def summarize(res):
    ok = True
    print('target', res['target'])
    for tag, vp in res['viewports'].items():
        over = {k: v for k, v in vp['overflow'].items() if v}
        f = vp['footer']
        bdg = vp['badge']
        bf = vp['bannerFix']
        line = []
        line.append('console %d' % len(vp['console']))
        line.append('exc %d' % len(vp['exceptions']))
        line.append('overflow %s' % (over or '0'))
        line.append('chips %d' % f.get('chipCount', 0))
        line.append('footTabGap %s' % (f.get('bottom', {}) or {}).get('gap'))
        line.append('topH %s' % f.get('topH'))
        line.append('topEndY %s' % vp['smoothTop'].get('end'))
        line.append('badgeOpacity %s' % bdg.get('opacity'))
        line.append('overlap fx/row/tab %s/%s/%s' % (bdg.get('overlapFx'), bdg.get('overlapRow'), bdg.get('overlapTab')))
        line.append('strip %s visible %s' % (bf.get('stripDisplay'), bf.get('visibleCards')))
        line.append('toast %r' % (vp['toast'].get('sizeToast', '')[:26]))
        line.append('esc %s' % vp['esc'])
        line.append('empty %s' % {k: v.get('acts') for k, v in vp['empty'].items()})
        line.append('reg %s' % {k: (v if not isinstance(v, dict) else v) for k, v in vp['regression'].items() if k in ('banners', 'dots', 'fsize', 'fonts', 'tiles', 'caps', 'figs', 'plus10', 'frameIdx', 'info8Lecture')})
        line.append('active %s' % vp['active'].get('practice'))
        line.append('touch %s' % vp['touch'])
        print(tag, ' | '.join(line))
        if len(vp['console']) or len(vp['exceptions']) or over:
            ok = False
        if bf.get('stripDisplay') != 'none' or bf.get('visibleCards') != 10:
            ok = False
        if vp['smoothTop'].get('end') != 0:
            ok = False
        if bdg.get('opacity', 0) > 0.1 and (bdg.get('overlapFx') or bdg.get('overlapRow') or bdg.get('overlapTab')):
            ok = False
        if f.get('chipCount') != 6:
            ok = False
    print('RESULT', 'PASS' if ok else 'CHECK')


if __name__ == '__main__':
    tgt = arg('--live')
    if tgt:
        target = tgt
    else:
        f = arg('--file')
        if not f:
            print(__doc__)
            sys.exit(2)
        srv, base = serve(os.path.dirname(os.path.abspath(f)))
        target = base + os.path.basename(f)
    res = run(target, arg('--shot-dir'), arg('--shot-name', 'v100'))
    summarize(res)
