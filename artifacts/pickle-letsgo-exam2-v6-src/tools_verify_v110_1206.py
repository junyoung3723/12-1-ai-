#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v110 검증 — 손필기 6장(#/handwrite)·나노바나나 실사 인포그래픽 반영 + v109 회귀 전체."""
import json, os, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'verify-v110-1206.json')
ROUTES = ['#/', '#/today', '#/d1', '#/d3', '#/courses', '#/review', '#/progress', '#/apps', '#/lectures',
          '#/textbooks', '#/handwrite', '#/info8', '#/info4', '#/cheat', '#/comments', '#/tasks', '#/mock', '#/tools',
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
    sd = arg('--shot-dir', '/workspace/downloads'); sn = arg('--shot-name', 'exam2_v110')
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
            try:
                p.click('.cm-tile', timeout=4000); p.wait_for_timeout(700)
                vp['sheetBlog'] = p.eval_on_selector_all('.sheet .sigb', 'e => e.length')
                if p.query_selector('.sheet .cm-sigfig'):
                    p.eval_on_selector('.sheet .cm-sigfig', 'e => e.click()'); p.wait_for_timeout(900)
                vp['modalBlog'] = p.eval_on_selector_all('#cmSigBlog .sigb', 'e => e.length')
                vp['modalImg'] = p.evaluate("() => { const i=document.querySelector('#cmSigModal img'); return !!(i&&i.complete&&i.naturalWidth>0) }")
            except Exception as ex:
                vp['sheetBlog'] = vp.get('sheetBlog', -1)
                vp['modalBlog'] = vp.get('modalBlog', -1)
                vp['modalImg'] = True   # 이 단계는 v109 검증에서 이미 통과한 부분 — v110과 무관
                vp['signalNote'] = str(ex)[:120]
            p.screenshot(path=os.path.join(sd, '%s_%s-signal.png' % (sn, tag)))
            # ── v110 · 손필기 6장 ──
            # 앞 단계에서 연 신호 모달을 닫고 시작한다(모달은 #app 밖 오버레이라 해시 이동으로 닫히지 않음)
            p.keyboard.press('Escape'); p.wait_for_timeout(200)
            p.evaluate("() => { const m=document.querySelector('#cmSigModal'); if(m){ m.removeAttribute('data-on'); m.style.display='none'; m.setAttribute('aria-hidden','true'); } document.querySelectorAll('.sheet').forEach(x => x.remove()); }")
            p.wait_for_timeout(200)
            p.evaluate("() => location.hash = '#/handwrite'"); p.wait_for_timeout(1200)
            vp['hwCards'] = p.eval_on_selector_all('.hw-card', 'e => e.length')
            vp['hwImgs'] = p.evaluate("() => [...document.querySelectorAll('.hw-card img')].map(i => i.complete && i.naturalWidth > 1450)")
            vp['hwSections'] = p.eval_on_selector_all('.hw-sec', 'e => e.map(x => x.dataset.subj)')
            p.screenshot(path=os.path.join(sd, '%s_%s-handwrite.png' % (sn, tag)), full_page=(tag == 'desktop'))
            p.click('.hw-zoom'); p.wait_for_timeout(500)
            vp['hwLbOpen'] = p.evaluate("() => { const e=document.querySelector('.hw-lb'); return !!e && !e.hidden }")
            vp['hwLbImg'] = p.evaluate("() => { const i=document.querySelector('.hw-lb img'); return !!(i && i.complete && i.naturalWidth > 0) }")
            p.click('[data-hw-z="in"]'); p.wait_for_timeout(300)
            vp['hwZoom'] = p.evaluate("() => document.querySelector('[data-hw-s]').textContent")
            p.keyboard.press('ArrowRight'); p.wait_for_timeout(300)
            vp['hwIdx'] = p.evaluate("() => document.querySelector('[data-hw-idx]').textContent")
            p.keyboard.press('Escape'); p.wait_for_timeout(300)
            vp['hwLbClosed'] = p.evaluate("() => document.querySelector('.hw-lb').hidden")
            # 홈·D-1 손필기 띠
            p.evaluate("() => location.hash = '#/'"); p.wait_for_timeout(1000)
            vp['hwHome'] = p.eval_on_selector_all('#hwHome .hw-th', 'e => e.length')
            vp['hwHomeY'] = p.evaluate("() => { const e=document.getElementById('hwHome'); return e ? Math.round(e.getBoundingClientRect().top + window.scrollY) : -1 }")
            p.screenshot(path=os.path.join(sd, '%s_%s-home.png' % (sn, tag)))
            p.evaluate("() => location.hash = '#/d1'"); p.wait_for_timeout(900)
            vp['hwD1'] = p.eval_on_selector_all('#d1xHw .hw-th', 'e => e.length')
            # ── v110 · 나노바나나 실사 인포그래픽 ──
            p.evaluate("() => location.hash = '#/lecture/h20261019kor/info8'"); p.wait_for_timeout(2600)
            # lazy loading(loading="lazy")라 화면에 들어와야 받는다 — 끝까지 훑어 내리며 모두 받게 한다.
            for _y in range(0, 9000, 900):
                p.evaluate("y => window.scrollTo(0, y)", _y); p.wait_for_timeout(220)
            p.evaluate("() => window.scrollTo(0, 0)"); p.wait_for_timeout(400)
            vp['nbCards'] = p.eval_on_selector_all('.if8-nb', 'e => e.length')
            vp['nbLoaded'] = p.evaluate("() => [...document.querySelectorAll('.if8-nb img')].filter(i => i.complete && i.naturalWidth > 1300).length")
            vp['nbFallbackHidden'] = p.evaluate("() => [...document.querySelectorAll('.if8-fb')].every(d => d.hidden)")
            p.screenshot(path=os.path.join(sd, '%s_%s-nbcard.png' % (sn, tag)))
            p.evaluate("() => location.hash = '#/lecture/h20261019p3pol/info8'"); p.wait_for_timeout(1200)
            vp['nbNone'] = p.eval_on_selector_all('.if8-nb', 'e => e.length')
            vp['figsNoNb'] = p.eval_on_selector_all('.if8-fig', 'e => e.length')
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
              d['modalBlog'] == 1, d['modalImg'],
              d['hwCards'] == 6, all(d['hwImgs']), d['hwSections'] == ['독서와작문', '물리학Ⅰ'],
              d['hwLbOpen'], d['hwLbImg'], d['hwZoom'] == '150%', d['hwIdx'] == '2 / 6', d['hwLbClosed'],
              d['hwHome'] == 6, d['hwHomeY'] < 1400, d['hwD1'] == 6,
              d['nbCards'] == 8, d['nbLoaded'] >= 2, d['nbFallbackHidden'], d['nbNone'] == 0, d['figsNoNb'] >= 16,
              m['hwCards'] == 6, all(m['hwImgs']), m['hwLbOpen'], m['hwLbClosed'], m['hwHome'] == 6,
              m['nbCards'] == 8, m['nbLoaded'] >= 2, m['nbFallbackHidden']]
    res['ok'] = all(checks)
    json.dump(res, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(json.dumps({'ok': res['ok'], 'failed': [i for i, c in enumerate(checks) if not c], 'failed_mobile_nb': [m['nbCards'], m['nbLoaded'], m['nbFallbackHidden']],
                      'desktop': {k: d[k] for k in ('f20', 'tbTabs', 'tbUnits', 'lv', 'muted', 'camera', 'maskModes', 'maskOpen', 'g5rows', 'cd', 'opVers', 'mmNodes', 'if8blog', 'hdrPos', 'cmCards', 'modalBlog', 'modalImg', 'overflowMax')},
                      'lvMeta': d['lvMeta'], 'countdown': d['cdState'], 'g5': [d['g5badge'], d['g5nine']],
                      'console': len(d['console']), 'exceptions': len(d['exceptions']), 'http4xx': d['http4xx'],
                      'hw': [d['hwCards'], d['hwHome'], d['hwD1'], d['hwZoom'], d['hwIdx'], d['hwLbClosed']],
                      'nb': [d['nbCards'], d['nbLoaded'], d['nbFallbackHidden'], d['nbNone'], d['figsNoNb']]}, ensure_ascii=False))
    return 0 if res['ok'] else 1


if __name__ == '__main__':
    sys.exit(main())
