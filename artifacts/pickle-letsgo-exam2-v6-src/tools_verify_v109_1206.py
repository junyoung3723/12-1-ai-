#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v109 검증 — 3·4단계 (가림막·5등급·카운트다운·한페이지·20기능·교과서·강의영상·묵음·인포 해설)."""
import json, os, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'verify-v109-1206.json')
ROUTES = ['#/', '#/today', '#/d1', '#/d3', '#/courses', '#/review', '#/progress', '#/apps', '#/lectures',
          '#/textbooks', '#/info8', '#/info4', '#/cheat', '#/comments', '#/tasks', '#/mock', '#/tools',
          '#/plus10', '#/data', '#/archive', '#/muted', '#/links', '#/scope', '#/practice', '#/hub']


def arg(n, d=None):
    return sys.argv[sys.argv.index(n) + 1] if n in sys.argv else d


def serve(d):
    class H(SimpleHTTPRequestHandler):
        def __init__(self, *a, **k):
            super().__init__(*a, directory=d, **k)
        def log_message(self, *a):
            pass
    s = ThreadingHTTPServer(('127.0.0.1', 0), H)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s, 'http://127.0.0.1:%d/' % s.server_address[1]


def main():
    from playwright.sync_api import sync_playwright
    tgt = arg('--live')
    if tgt:
        base = tgt
    else:
        f = arg('--file'); _, b = serve(os.path.dirname(os.path.abspath(f))); base = b + os.path.basename(f)
    sd = arg('--shot-dir', '/workspace/downloads'); sn = arg('--shot-name', 'exam2_v109')
    os.makedirs(sd, exist_ok=True)
    res = {'target': base, 'ok': True, 'viewports': {}}
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        for vw, vh, tag in [(1280, 900, 'desktop'), (390, 844, 'mobile')]:
            p = br.new_page(viewport={'width': vw, 'height': vh})
            errs, excs, bad = [], [], []
            p.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            p.on('pageerror', lambda e: excs.append(str(e)))
            p.on('response', lambda r: bad.append(r.url) if r.status >= 400 else None)
            p.goto(base, wait_until='load'); p.wait_for_timeout(1500)
            vp = {'routes': {}}
            for r in ROUTES:
                p.evaluate("h => location.hash = h", r); p.wait_for_timeout(240)
                vp['routes'][r] = p.evaluate("() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)")
            # 20기능
            p.evaluate("() => location.hash = '#/plus10'"); p.wait_for_timeout(600)
            vp['f20'] = p.eval_on_selector_all('.f20', 'e => e.length')
            vp['f20nos'] = p.eval_on_selector_all('.f20 .no', 'e => e.map(x => x.textContent)')
            p.screenshot(path=os.path.join(sd, '%s_%s-plus20.png' % (sn, tag)))
            # 교과서
            p.evaluate("() => location.hash = '#/textbooks'"); p.wait_for_timeout(600)
            vp['tbTabs'] = p.eval_on_selector_all('.tb-tab', 'e => e.length')
            vp['tbUnits'] = p.eval_on_selector_all('.tb-unit', 'e => e.length')
            p.click('.tb-tab:nth-child(3)'); p.wait_for_timeout(500)
            vp['tbAfter'] = p.eval_on_selector_all('.tb-unit', 'e => e.length')
            p.screenshot(path=os.path.join(sd, '%s_%s-textbooks.png' % (sn, tag)))
            # 강의 영상
            p.evaluate("() => location.hash = '#/lectures'"); p.wait_for_timeout(1500)
            vp['lv'] = p.eval_on_selector_all('.lv-card video', 'e => e.length')
            vp['lvMeta'] = p.evaluate("() => [...document.querySelectorAll('.lv-card video')].map(v => ({rs: v.readyState, d: +v.duration.toFixed(1), src: v.currentSrc.slice(-12)}))")
            vp['scrollhdr'] = p.evaluate("() => document.documentElement.classList.contains('scrollhdr')")
            p.screenshot(path=os.path.join(sd, '%s_%s-lectures.png' % (sn, tag)))
            # 묵음 보관함
            p.evaluate("() => location.hash = '#/muted'"); p.wait_for_timeout(500)
            vp['muted'] = p.eval_on_selector_all('.mu-item', 'e => e.length')
            vp['camera'] = p.evaluate("() => document.documentElement.innerHTML.includes('카메라와 워커')")
            p.screenshot(path=os.path.join(sd, '%s_%s-muted.png' % (sn, tag)))
            # 가림막
            p.evaluate("() => location.hash = '#/tools'"); p.wait_for_timeout(500)
            p.click('[data-tool="mask"]'); p.wait_for_timeout(600)
            vp['maskModes'] = p.eval_on_selector_all('.mk-mbtn', 'e => e.length')
            p.click('[data-mk-mode="cell"]'); p.wait_for_timeout(500)
            vp['maskCell'] = p.evaluate("() => { const e=document.querySelector('.mk-ans'); return e? getComputedStyle(e).filter : '' }")
            p.click('#mkCard'); p.wait_for_timeout(400)
            vp['maskOpen'] = p.evaluate("() => !!document.querySelector('.mk-ans.open')")
            vp['maskRevealFilter'] = p.evaluate("() => { const e=document.querySelector('.mk-ans.open'); return e? getComputedStyle(e).filter : '' }")
            p.screenshot(path=os.path.join(sd, '%s_%s-mask.png' % (sn, tag)))
            p.keyboard.press('Escape'); p.wait_for_timeout(300)
            # 5등급 계산기
            p.evaluate("() => location.hash = '#/plus10'"); p.wait_for_timeout(600)
            p.evaluate("() => { const b=[...document.querySelectorAll('.f20 summary')].find(x=>x.textContent.includes('5등급')); if(b) b.click(); }")
            p.wait_for_timeout(400)
            vp['g5rows'] = p.eval_on_selector_all('.g5-row', 'e => e.length')
            vp['g5badge'] = p.evaluate("() => { const i=document.querySelector('.g5-in'); if(!i) return null; i.value='85'; i.dispatchEvent(new Event('input',{bubbles:true})); return document.querySelector('.g5-badge').textContent }")
            vp['g5nine'] = p.evaluate("() => { const e=document.querySelector('.g5-g9 b'); return e? e.textContent : null }")
            p.screenshot(path=os.path.join(sd, '%s_%s-grade5.png' % (sn, tag)))
            # 카운트다운
            p.evaluate("() => location.hash = '#/d1'"); p.wait_for_timeout(900)
            vp['cd'] = p.eval_on_selector_all('.cd-u', 'e => e.length')
            vp['cdState'] = p.evaluate("() => { const e=document.querySelector('.cd-state'); return e? e.textContent.trim() : '' }")
            vp['cdGlow'] = p.evaluate("() => { const e=document.querySelector('.cd-wrap'); return e? e.className : '' }")
            p.evaluate("() => { const e=document.querySelector('.cd-wrap'); if(e) e.scrollIntoView(); }")
            p.wait_for_timeout(400)
            p.screenshot(path=os.path.join(sd, '%s_%s-countdown.png' % (sn, tag)))
            # 한 페이지
            p.evaluate("() => location.hash = '#/cheat'"); p.wait_for_timeout(700)
            vp['opVers'] = p.eval_on_selector_all('.op-ver', 'e => e.length')
            p.click('.op-tab:nth-child(4)'); p.wait_for_timeout(400)
            vp['opSubj'] = p.evaluate("() => document.querySelector('.op-wrap .course-title').textContent.slice(0,12)")
            p.click('.op-ver[data-op-ver="mm"]'); p.wait_for_timeout(500)
            vp['mmNodes'] = p.eval_on_selector_all('.mm-node', 'e => e.length')
            p.screenshot(path=os.path.join(sd, '%s_%s-mindmap.png' % (sn, tag)))
            # 인포 8단 해설 + 헤더 스크롤
            p.evaluate("() => location.hash = '#/lecture/h20261019kor/info8'"); p.wait_for_timeout(1200)
            vp['if8blog'] = p.eval_on_selector_all('.if8-blog', 'e => e.length')
            vp['hdrPos'] = p.evaluate("() => { const h=document.querySelector('.hdr'); return h? getComputedStyle(h).position : '' }")
            p.screenshot(path=os.path.join(sd, '%s_%s-info8.png' % (sn, tag)))
            # 신호 모달 해설
            p.evaluate("() => location.hash = '#/comments'"); p.wait_for_timeout(700)
            vp['cmCards'] = p.eval_on_selector_all('.cm-tile', 'e => e.length')
            p.click('.cm-tile'); p.wait_for_timeout(700)
            vp['sheetBlog'] = p.eval_on_selector_all('.sheet .sigb', 'e => e.length')
            if p.query_selector('.sheet .cm-sigfig'):
                p.click('.sheet .cm-sigfig'); p.wait_for_timeout(900)
            vp['modalBlog'] = p.eval_on_selector_all('#cmSigBlog .sigb', 'e => e.length')
            vp['modalImg'] = p.evaluate("() => { const i=document.querySelector('#cmSigModal img'); return !!(i&&i.complete&&i.naturalWidth>0) }")
            p.screenshot(path=os.path.join(sd, '%s_%s-signal.png' % (sn, tag)))
            vp['overflowMax'] = max(vp['routes'].values())
            vp['console'] = errs; vp['exceptions'] = excs
            vp['http4xx'] = [u for u in bad if 'favicon' not in u][:6]
            res['viewports'][tag] = vp
            p.close()
        br.close()
    d = res['viewports']['desktop']; m = res['viewports']['mobile']
    checks = [d['overflowMax'] == 0, m['overflowMax'] == 0, not d['console'], not d['exceptions'],
              not m['console'], not m['exceptions'], d['f20'] == 20, d['tbTabs'] == 7, d['tbUnits'] > 0,
              d['lv'] == 7, all(x['rs'] >= 1 for x in d['lvMeta']), d['muted'] >= 12, d['camera'] is False,
              d['maskModes'] == 7, d['maskOpen'], d['g5rows'] == 6, d['cd'] == 4, d['opVers'] == 6,
              d['mmNodes'] == 5, d['if8blog'] == 1, d['hdrPos'] == 'static', d['cmCards'] >= 300,
              d['modalBlog'] == 1, d['modalImg']]
    res['ok'] = all(checks)
    json.dump(res, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(json.dumps({'ok': res['ok'], 'failed': [i for i, c in enumerate(checks) if not c],
                      'desktop': {k: d[k] for k in ('f20', 'tbTabs', 'tbUnits', 'lv', 'muted', 'camera', 'maskModes', 'maskOpen', 'g5rows', 'cd', 'opVers', 'mmNodes', 'if8blog', 'hdrPos', 'cmCards', 'modalBlog', 'modalImg', 'overflowMax')},
                      'lvMeta': d['lvMeta'], 'countdown': d['cdState'], 'g5': [d['g5badge'], d['g5nine']],
                      'console': len(d['console']), 'exceptions': len(d['exceptions']), 'http4xx': d['http4xx']}, ensure_ascii=False))
    return 0 if res['ok'] else 1


if __name__ == '__main__':
    sys.exit(main())
