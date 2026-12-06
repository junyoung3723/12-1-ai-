#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v106 검증 — 시험 신호 316건 · 과목별 AI 블로그 · 네온 밑줄 · 인포 모달 (Playwright)."""
import json, os, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'verify-v106-1206.json')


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
        f = arg('--file'); srv, b = serve(os.path.dirname(os.path.abspath(f))); base = b + os.path.basename(f)
    sd = arg('--shot-dir', '/workspace/downloads'); sn = arg('--shot-name', 'exam2_v106')
    os.makedirs(sd, exist_ok=True)
    res = {'target': base, 'ok': True, 'viewports': {}}
    with sync_playwright() as pw:
        br = pw.chromium.launch()
        for vw, vh, tag in [(1280, 900, 'desktop'), (390, 844, 'mobile')]:
            p = br.new_page(viewport={'width': vw, 'height': vh})
            errs, excs, failed = [], [], []
            p.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            p.on('pageerror', lambda e: excs.append(str(e)))
            p.on('response', lambda r: failed.append(r.url) if r.status >= 400 else None)
            p.goto(base, wait_until='load'); p.wait_for_timeout(1200)
            p.evaluate("() => { location.hash = '#/comments' }"); p.wait_for_timeout(900)
            vp = {}
            vp['tabs'] = p.eval_on_selector_all('.cm-vtab', 'els => els.map(e => e.textContent.trim())')
            vp['cards'] = p.eval_on_selector_all('.cm-tile', 'els => els.length')
            vp['total'] = p.evaluate("() => TEACH.comments.length")
            p.screenshot(path=os.path.join(sd, '%s_%s-cards.png' % (sn, tag)))
            # 블로그
            p.click('.cm-vtab[data-cmv="blog"]'); p.wait_for_timeout(700)
            vp['posts'] = p.eval_on_selector_all('.cm-post', 'els => els.length')
            vp['blogH2'] = p.eval_on_selector_all('.cm-post h2', 'els => els.map(e => e.textContent.trim()).slice(0,6)')
            vp['neon'] = p.eval_on_selector_all('.cm-neon', 'els => els.length')
            vp['neonStyle'] = p.evaluate("() => { const e=document.querySelector('.cm-neon'); if(!e) return null; const s=getComputedStyle(e); return {img:s.backgroundImage.slice(0,60), shadow:s.textShadow.slice(0,40)} }")
            vp['quoteBtns'] = p.eval_on_selector_all('.bp-quote', 'els => els.length')
            p.screenshot(path=os.path.join(sd, '%s_%s-blog.png' % (sn, tag)))
            # 첫 인포 모달
            p.click('.bp-quote'); p.wait_for_timeout(900)
            vp['modalOpen'] = p.evaluate("() => (document.getElementById('cmSigModal')||{}).getAttribute && document.getElementById('cmSigModal').getAttribute('data-on')")
            vp['modalSrc'] = p.evaluate("() => { const m=document.getElementById('cmSigModal'); return m? m.querySelector('img').src : '' }")
            vp['modalLoaded'] = p.evaluate("() => { const m=document.getElementById('cmSigModal'); const i=m&&m.querySelector('img'); return !!(i&&i.complete&&i.naturalWidth>0) }")
            p.screenshot(path=os.path.join(sd, '%s_%s-modal.png' % (sn, tag)))
            p.click('#cmSigModal .m-close'); p.wait_for_timeout(300)
            # 카드 → 상세 시트 안 인포
            p.click('.cm-vtab[data-cmv="cards"]'); p.wait_for_timeout(500)
            p.click('.cm-tile'); p.wait_for_timeout(900)
            vp['sheet'] = p.evaluate("() => !!document.querySelector('.sheet .cm-sigfig')")
            vp['sheetImg'] = p.evaluate("() => { const i=document.querySelector('.sheet .cm-sigfig img'); return i? {src:i.src.slice(0,80), ok:!!(i.complete&&i.naturalWidth>0)} : null }")
            p.screenshot(path=os.path.join(sd, '%s_%s-sheet.png' % (sn, tag)))
            p.keyboard.press('Escape'); p.wait_for_timeout(300)
            # 넘침 (블로그 포함)
            vp['overflow'] = p.evaluate("() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)")
            vp['console'] = errs; vp['exceptions'] = excs
            vp['http4xx'] = [u for u in failed if 'favicon' not in u][:8]
            res['viewports'][tag] = vp
            p.close()
        br.close()
    d = res['viewports']['desktop']; m = res['viewports']['mobile']
    res['ok'] = (not d['console'] and not d['exceptions'] and d['total'] >= 300 and d['posts'] == 6
                 and d['neon'] > 0 and d['modalOpen'] == '1' and d['modalLoaded'] and d['sheet']
                 and d['overflow'] == 0 and m['overflow'] == 0 and not m['console'] and not m['exceptions'])
    json.dump(res, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(json.dumps({'ok': res['ok'],
                      'desktop': {k: d[k] for k in ('total', 'cards', 'posts', 'neon', 'quoteBtns', 'modalLoaded', 'sheet', 'overflow')},
                      'mobile': {k: m[k] for k in ('total', 'posts', 'neon', 'modalLoaded', 'sheet', 'overflow')},
                      'console': len(d['console']), 'exceptions': len(d['exceptions']), 'http4xx': d['http4xx'],
                      'modalSrc': d['modalSrc'][:70]}, ensure_ascii=False))
    return 0 if res['ok'] else 1


if __name__ == '__main__':
    sys.exit(main())
