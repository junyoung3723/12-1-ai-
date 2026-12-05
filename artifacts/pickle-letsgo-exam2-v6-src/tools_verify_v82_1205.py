#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v82 검증 — PR #77 10기능 · 캘린더 P1 · 2026 에디토리얼 3D.
데스크톱 1280×900 · 모바일 390×844.
확인: 홈 히어로/3D 캔버스/세리프 폰트, #/today 4카드+인포그래픽, #/review, #/progress,
      #/calendar 12/03·교시미상 13건·겹침 시트, 백업 내보내기/가져오기, #/info4 420장, #/scope,
      홈 D-2, 스킨 7종+에디토리얼, 콘솔 오류 0, 가로 넘침 0.
사용: python3 tools_verify_v82_1205.py [url|file]
결과: verify-v82-1205[_live].json + downloads 스크린샷
"""
import json, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
T = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '..', 'exam2-full-1019-1201-app.html')
T = T if T.startswith('http') else 'file://' + os.path.abspath(T)
LIVE = 'live' if T.startswith('http') else 'local'
OUT = os.path.join(ROOT, 'verify-v82-1205_%s.json' % LIVE)
DL = '/workspace/downloads'

res = {'target': T, 'desktop': {}, 'mobile': {}, 'console': [], 'pageerrors': [], 'shots': []}

INFO = '''() => {
  const q = (s) => Array.from(document.querySelectorAll(s));
  const txt = (e) => (e ? e.textContent.replace(/\\s+/g, ' ').trim() : null);
  const skin = document.documentElement.getAttribute('data-skin');
  const hero = document.querySelector('.ed-hero');
  return {
    skin,
    title: document.title,
    hero: !!hero,
    heroTitle: txt(document.querySelector('.ed-title')),
    dnum: txt(document.querySelector('.ed-dnum')),
    cd: txt(document.querySelector('[data-ed-cd]')),
    canvas: !!document.querySelector('#ed-bg'),
    canvasSize: (() => { const c = document.querySelector('#ed-bg'); return c ? [c.width, c.height] : null; })(),
    serifHead: (() => { const h = document.querySelector('.ed-title'); return h ? getComputedStyle(h).fontFamily : null; })(),
    heroFontSize: (() => { const h = document.querySelector('.ed-title'); return h ? Math.round(parseFloat(getComputedStyle(h).fontSize)) : null; })(),
    annos: q('.anno').length,
    svgs: q('#app svg.ed-svg').length,
    scrollP: getComputedStyle(document.documentElement).getPropertyValue('--scroll-p').trim(),
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    navCount: q('.nav a').length,
    skins: q('.skinmenu button').length,
    tabbar: q('.tabbar a').length,
    bodyBg: getComputedStyle(document.body).backgroundColor,
  };
}'''

CAL = '''() => {
  const q = (s) => Array.from(document.querySelectorAll(s));
  const txt = (e) => (e ? e.textContent.replace(/\\s+/g, ' ').trim() : null);
  return {
    weeks: q('.cal-week').length,
    cells: q('.cal-cell.has').length,
    multi: q('.cal-cell.multi').length,
    looseCard: !!document.querySelector('#calLoose'),
    looseItems: q('.cal-loose-i').length,
    looseTexts: q('.cal-loose-i').slice(0, 4).map(txt),
    has1203: q('.cal-cell').some(e => (e.getAttribute('title') || '').includes('지방자치')),
    stats: txt(document.querySelector('.cal-stats')),
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
}'''

TODAY = '''() => {
  const q = (s) => Array.from(document.querySelectorAll(s));
  const txt = (e) => (e ? e.textContent.replace(/\\s+/g, ' ').trim() : null);
  return {
    cards: q('.v67-card').length,
    h: q('.v67-card .v67-h').map(txt),
    timer: !!document.querySelector('#v67live'),
    big: txt(document.querySelector('.v67-big')),
    blocks: q('.v67-blocks li').length,
    sleep: !!document.querySelector('.v67-sleep'),
    post: q('.v67-post').length,
    donut: !!document.querySelector('.ed-figure svg.ed-svg'),
    flow: !!document.querySelector('#v67flow') || q('.v67b-flow').length,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
}'''


def newpage(b, w, h):
    ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1)
    pg = ctx.new_page()
    errs = []
    pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    return ctx, pg, errs


def run(b, w, h, key, shots):
    ctx, pg, errs = newpage(b, w, h)
    pg.goto(T + '#/', wait_until='load')
    pg.wait_for_timeout(1200)
    out = {}
    out['home'] = pg.evaluate(INFO)
    # 스크롤 → --scroll-p 변화 + 3D 캔버스 회전(픽셀 변화)
    before = pg.evaluate("() => { const c=document.querySelector('#ed-bg'); return c? c.toDataURL().length : 0 }")
    pg.evaluate("window.scrollTo(0, document.body.scrollHeight*0.55)")
    pg.wait_for_timeout(900)
    mid = pg.evaluate(INFO)
    out['afterScroll'] = {'scrollP': mid['scrollP'], 'canvas': mid['canvas'], 'overflow': mid['overflow']}
    out['canvasBeforeAfter'] = [before, pg.evaluate("() => { const c=document.querySelector('#ed-bg'); return c? c.toDataURL().length : 0 }")]
    for name, hash in [('today', '#/today'), ('review', '#/review'), ('progress', '#/progress'), ('calendar', '#/calendar'), ('scope', '#/scope'), ('info4', '#/info4'), ('tasks', '#/tasks'), ('d3', '#/d3')]:
        pg.evaluate("(h) => { location.hash = h }", hash)
        pg.wait_for_timeout(700)
        if name == 'today':
            out['todayDetail'] = pg.evaluate(TODAY)
        if name == 'calendar':
            out['calDetail'] = pg.evaluate(CAL)
        out[name] = pg.evaluate("() => ({ overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, svg: document.querySelectorAll('#app svg').length, h1: (document.querySelector('#app h1')||{}).textContent })")
        if name == 'info4':
            out['info4Detail'] = pg.evaluate("() => ({ tiles: document.querySelectorAll('#app .if4-tile, #app .info4-tile').length, cards: document.querySelectorAll('#app .if4-card').length, mentions420: document.body.textContent.indexOf('420') >= 0 })")
        if name == 'scope':
            out['scopeDetail'] = pg.evaluate("() => ({ slots: document.querySelectorAll('#app .scope-slot, #app .scope-table tr').length, days: document.querySelectorAll('#app .scope-day').length, text: (document.querySelector('#app h1')||{}).textContent })")
        if name == 'review':
            out['reviewDetail'] = pg.evaluate("() => ({ chips: document.querySelectorAll('#app .v67-chips .chip').length, empty: !!document.querySelector('#app .empty'), hasAdd: !!document.querySelector('[data-v67=srs-add]') })")
        if name == 'progress':
            out['progressDetail'] = pg.evaluate("() => ({ rows: document.querySelectorAll('#app .v67-table tbody tr').length, scopeBtns: document.querySelectorAll('#app .v67-ch').length, bars: document.querySelectorAll('#app .ed-svg').length })")
        if hash in shots:
            pg.screenshot(path=shots[hash], full_page=False)
            res['shots'].append(shots[hash])
    # 겹침 시트
    pg.evaluate("() => { location.hash = '#/calendar' }")
    pg.wait_for_timeout(500)
    pg.evaluate("() => { const c = document.querySelector('.cal-cell.multi'); if (c) c.click(); }")
    pg.wait_for_timeout(500)
    out['multiSheet'] = pg.evaluate("() => { const s=document.querySelector('.sheet'); return { open: !!s, title: s? s.textContent.replace(/\\s+/g,' ').trim().slice(0,90):null, items: document.querySelectorAll('.sheet .cal-pick').length }; }")
    pg.keyboard.press('Escape')
    pg.wait_for_timeout(300)
    # 백업 내보내기 / 가져오기 — 실제 왕복(체크 → 내보내기 → 저장소 비우기 → 붙여넣기 복원 → 새로고침)
    pg.evaluate("() => { location.hash = '#/' }")
    pg.wait_for_timeout(800)
    pg.evaluate("() => { const c = document.querySelector('input[data-plan]'); if (c && !c.checked) c.click(); }")
    pg.wait_for_timeout(400)
    checkedBefore = pg.evaluate("() => { const c = document.querySelector('input[data-plan]'); return c ? { key: c.getAttribute('data-plan'), on: c.checked } : null }")
    out['backupFlow'] = {'checkedBefore': checkedBefore}
    pg.evaluate("() => { const b = document.querySelector('[data-tool=\"backup\"]'); if (b) b.click(); }")
    pg.wait_for_timeout(600)
    out['backup'] = pg.evaluate("() => { const d=document.querySelector('.sheet'); return { open: !!d, hasExport: !!document.querySelector('[data-v67=\"export\"]'), hasImport: !!document.querySelector('[data-v67-import]'), hasPaste: !!document.querySelector('#v67paste') }; }")
    if out['backup']['open']:
        with pg.expect_download() as dl:
            pg.click('[data-v67="export"]')
        d = dl.value
        p = d.path()
        out['backup']['downloadName'] = d.suggested_filename
        txt = open(p, encoding='utf-8').read() if p else ''
        out['backup']['bytes'] = len(txt.encode())
        try:
            j = json.loads(txt)
            out['backup']['validJson'] = j.get('app') == 'taein-exam2-study' and bool(j.get('keys'))
            out['backup']['keyCount'] = len(j.get('keys') or {})
            out['backup']['hasPlan'] = 'v6.d3plan' in (j.get('keys') or {})
        except Exception as e:
            out['backup']['err'] = str(e)
        # 저장소를 비워 복원이 실제로 되살리는지 본다
        pg.evaluate("() => { localStorage.clear(); }")
        pg.evaluate("(t) => { const ta = document.querySelector('#v67paste'); if (ta) ta.value = t; }", txt)
        pg.evaluate("() => { const b = document.querySelector('[data-v67=\"import-paste\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(2600)
        pg.wait_for_timeout(600)
        out['backupFlow']['afterRestore'] = pg.evaluate("() => { const c = document.querySelector('input[data-plan]'); return c ? { key: c.getAttribute('data-plan'), on: c.checked } : null }")
        out['backupFlow']['restored'] = bool(checkedBefore and out['backupFlow']['afterRestore'] and out['backupFlow']['afterRestore']['on'])
        out['backupFlow']['hash'] = pg.evaluate("() => location.hash")
    # 학습 도구 50
    pg.evaluate("() => { location.hash = '#/study-tools' }")
    pg.wait_for_timeout(700)
    out['studyTools'] = pg.evaluate("() => ({ cards: document.querySelectorAll('#app .v67-jk-card').length, chips: document.querySelectorAll('#app .v67-jk-chips .chip').length, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth })")
    # 스킨 8종 표시 + 다른 스킨에서 캔버스 꺼짐
    pg.evaluate("() => { location.hash = '#/' }")
    pg.wait_for_timeout(500)
    out['skinSwitch'] = pg.evaluate("""() => {
      const dd = document.querySelector('.skindd'); if (dd) dd.open = true;
      const bs = Array.from(document.querySelectorAll('[data-set-skin]'));
      const names = bs.map(b => b.getAttribute('data-set-skin'));
      const hix = bs.find(b => b.getAttribute('data-set-skin') === 'hix');
      if (hix) hix.click();
      return { names, count: names.length };
    }""")
    pg.wait_for_timeout(700)
    out['skinHix'] = pg.evaluate("() => ({ skin: document.documentElement.getAttribute('data-skin'), canvas: !!document.querySelector('#ed-bg'), overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth })")
    # 에디토리얼로 되돌리기
    pg.evaluate("""() => { const dd=document.querySelector('.skindd'); if (dd) dd.open = true; const b=Array.from(document.querySelectorAll('[data-set-skin]')).find(x=>x.getAttribute('data-set-skin')==='editorial'); if (b) b.click(); }""")
    pg.wait_for_timeout(800)
    out['skinBack'] = pg.evaluate("() => ({ skin: document.documentElement.getAttribute('data-skin'), canvas: !!document.querySelector('#ed-bg') })")
    pg.evaluate("() => window.scrollTo(0,0)")
    pg.wait_for_timeout(400)
    if key == 'desktop':
        pg.evaluate("() => { location.hash = '#/calendar' }")
        pg.wait_for_timeout(700)
        pg.screenshot(path=os.path.join(DL, 'exam2_v82_calendar_desktop.png'))
        res['shots'].append(os.path.join(DL, 'exam2_v82_calendar_desktop.png'))
        pg.evaluate("() => { location.hash = '#/' }")
        pg.wait_for_timeout(700)
        pg.screenshot(path=os.path.join(DL, 'exam2_v82_editorial_desktop.png'))
        res['shots'].append(os.path.join(DL, 'exam2_v82_editorial_desktop.png'))
    else:
        pg.evaluate("() => { location.hash = '#/today' }")
        pg.wait_for_timeout(700)
        pg.screenshot(path=os.path.join(DL, 'exam2_v82_today_mobile.png'))
        res['shots'].append(os.path.join(DL, 'exam2_v82_today_mobile.png'))
        pg.evaluate("() => { location.hash = '#/' }")
        pg.wait_for_timeout(700)
        pg.screenshot(path=os.path.join(DL, 'exam2_v82_editorial_mobile.png'))
        res['shots'].append(os.path.join(DL, 'exam2_v82_editorial_mobile.png'))
        pg.screenshot(path=os.path.join(DL, 'exam2_v82_editorial_mobile_full.png'), full_page=True)
    res['console'] += errs
    ctx.close()
    return out


with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox', '--allow-file-access-from-files'])
    res['desktop'] = run(b, 1280, 900, 'desktop', {'#/info4': os.path.join(DL, 'exam2_v82_info4_desktop.png')})
    res['mobile'] = run(b, 390, 844, 'mobile', {'#/calendar': os.path.join(DL, 'exam2_v82_calendar_mobile.png')})
    b.close()

json.dump(res, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps({k: res[k] for k in ['console', 'pageerrors']}, ensure_ascii=False))
print('desktop', json.dumps(res['desktop'].get('home'), ensure_ascii=False))
print('overflow-d', res['desktop'].get('home', {}).get('overflow'), 'overflow-m', res['mobile'].get('home', {}).get('overflow'))
print('wrote', OUT)
