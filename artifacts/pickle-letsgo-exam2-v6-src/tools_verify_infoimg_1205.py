#!/usr/bin/env python3
"""설명 그림 400장(PR #108) 검증 — 파일·manifest·앱 화면(390/1280px)·axe·크게 보기 키보드.

사용: python3 tools_verify_infoimg_1205.py [--split /path/to/site] [--axe /path/axe.min.js] [--shot-dir DIR]
  기본은 저장소 루트를 로컬 서버로 띄워 단일본(artifacts/exam2-full-1019-1201-app.html)을 연다.
  --split 을 주면 tools_split_deploy.py 출력 폴더도 같은 검사를 한다.
결과: verify-infoimg-1205.json
"""
import argparse, functools, http.server, json, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
IMG = os.path.join(REPO, 'artifacts', 'pickle-letsgo-infographics-2026-12-05', 'img')
# 과목이 다른 회차 6개(국·물·정·영·생·미)
SAMPLE = ['h20261019kor', 'h20261109p4phys', 't1117p2', 'h20261021p1eng', 't1118p2', 't1117p1']


def serve(path):
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    h = functools.partial(Q, directory=path)
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, srv.server_address[1]


def check_files():
    man = json.load(open(os.path.join(IMG, 'manifest.json'), encoding='utf-8'))
    apps = man['apps']
    gaps, per, total = [], {}, 0
    for k, a in apps.items():
        if [i['card_no'] for i in a['images']] != [1, 2, 3, 4]:
            gaps.append(k + ':cards')
        for im in a['images']:
            p = os.path.join(IMG, im['path'])
            if not os.path.exists(p) or not im.get('alt'):
                gaps.append(im['path'])
                continue
            per[a['code']] = per.get(a['code'], 0) + 1
            total += os.path.getsize(p)
    files = sum(len([f for f in fs if f.endswith('.webp')]) for _, _, fs in os.walk(IMG))
    sizes = [os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(IMG) for f in fs if f.endswith('.webp')]
    return {'apps': len(apps), 'manifest_images': sum(len(a['images']) for a in apps.values()), 'webp_files': files,
            'gaps': gaps, 'per_subject': per, 'bytes_total': total, 'max_bytes': max(sizes), 'avg_bytes': round(sum(sizes) / len(sizes)),
            'over_60kb': sum(1 for s in sizes if s > 60 * 1024),
            'manifest_bytes': os.path.getsize(os.path.join(IMG, 'manifest.json'))}


AXE_RUN = """async (scope) => {
  const opt = {runOnly: {type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']}};
  const r = await axe.run(scope ? {include: [scope]} : document, opt);
  return r.violations.map(v => ({id: v.id, n: v.nodes.length, t: v.nodes.slice(0, 3).map(x => x.target.join(' '))}));
}"""


def check_page(pw, url, axe_src, shot_dir, tag):
    out = []
    br = pw.chromium.launch()
    for w in (390, 1280):
        ctx = br.new_context(viewport={'width': w, 'height': 900})
        pg = ctx.new_page()
        errs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        failed = []
        pg.on('requestfailed', lambda r: failed.append(r.url))
        pg.on('response', lambda r: failed.append(str(r.status) + ' ' + r.url) if r.status >= 400 else None)
        for lec in SAMPLE:
            errs.clear(); failed.clear()
            pg.goto(url + '#/lecture/' + lec + '/ai', wait_until='load')
            # 해시만 바뀌면 이전 회차 화면이 잠시 남는다 → 이 회차의 버튼이 뜰 때까지 기다린다
            pg.wait_for_selector(f'.iimg [data-iimg="{lec}"]', timeout=15000)
            pg.wait_for_timeout(300)
            pg.eval_on_selector('.iimg', 'e => e.scrollIntoView({block: "center"})')
            # 모바일 스와이프 줄은 가로로도 밀어 4장 모두 불러오게 한다
            pg.eval_on_selector('.iimg-row', 'e => { e.scrollLeft = e.scrollWidth; }')
            pg.wait_for_function("() => [...document.querySelectorAll('.iimg img')].every(i => i.complete && i.naturalWidth > 0)", timeout=15000)
            info = pg.evaluate("""() => {
              const imgs = [...document.querySelectorAll('.iimg img')];
              const de = document.documentElement;
              return {n: imgs.length, loaded: imgs.filter(i => i.naturalWidth === 1080).length,
                lazy: imgs.every(i => i.loading === 'lazy'), alt: imgs.every(i => (i.alt || '').length > 5),
                hover: de.scrollWidth - de.clientWidth, bodyOver: document.body.scrollWidth - de.clientWidth,
                src0: imgs[0] && imgs[0].getAttribute('src'),
                row: (() => { const r = document.querySelector('.iimg-row').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; })()}
            }""")
            if shot_dir and lec in SAMPLE[:2]:
                pg.eval_on_selector('.iimg', 'e => { e.closest(".iimg-row") ; e.querySelector(".iimg-row").scrollLeft = 0; e.scrollIntoView({block: "start"}); }')
                pg.screenshot(path=os.path.join(shot_dir, f'verify-{tag}-{w}-{lec}.png'))
            # 키보드: 첫 그림 버튼에 초점 → Enter → dialog 열림 → → 키 → Esc → 초점 복귀
            pg.focus('.iimg-b')
            pg.keyboard.press('Enter')
            pg.wait_for_selector('#iimgLB[open]', timeout=5000)
            pg.wait_for_function("() => document.getElementById('iimgLBimg').complete && document.getElementById('iimgLBimg').naturalWidth > 0")
            lb = pg.evaluate("() => ({n: document.getElementById('iimgLBn').textContent, focusIn: document.getElementById('iimgLB').contains(document.activeElement), modal: document.getElementById('iimgLB').matches(':modal')})")
            if axe_src and not pg.evaluate('typeof axe !== "undefined"'):
                pg.add_script_tag(content=axe_src)
            ax_lb = pg.evaluate(AXE_RUN, '#iimgLB') if axe_src else None
            pg.keyboard.press('ArrowRight')
            lb['afterRight'] = pg.text_content('#iimgLBn')
            pg.keyboard.press('Escape')
            pg.wait_for_function("() => !document.getElementById('iimgLB').open")
            lb['focusBack'] = pg.evaluate("() => !!(document.activeElement && document.activeElement.matches('.iimg-b'))")
            ax_strip = ax_full = ax_base = None
            if axe_src:
                if not pg.evaluate('typeof axe !== "undefined"'):
                    pg.add_script_tag(content=axe_src)
                ax_strip = pg.evaluate(AXE_RUN, '.iimg')
                ax_full = pg.evaluate(AXE_RUN, None)
                # 같은 화면에서 설명 그림만 뺀 기준선과 비교 → 새로 생긴 위반 = 0 이어야 한다
                pg.evaluate("() => { const s = document.querySelector('.iimg'); window.__iimg = s; s.remove(); }")
                ax_base = pg.evaluate(AXE_RUN, None)
                pg.evaluate("() => { const h = document.querySelector('.ai-lead'); if (h && window.__iimg) h.after(window.__iimg); }")
            base_ids = {(v['id']): v['n'] for v in (ax_base or [])}
            new = [v for v in (ax_full or []) if v['n'] > base_ids.get(v['id'], 0)]
            out.append({'w': w, 'lec': lec, **info, 'lightbox': lb, 'console_errors': list(errs), 'failed': list(failed),
                        'axe_strip': ax_strip, 'axe_lightbox': ax_lb, 'axe_new_vs_baseline': new,
                        'axe_page_total': sum(v['n'] for v in (ax_full or [])), 'axe_page': ax_full, 'axe_baseline': ax_base})
        ctx.close()
    br.close()
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--split')
    ap.add_argument('--axe', default='/workspace/work/axe.min.js')
    ap.add_argument('--shot-dir')
    a = ap.parse_args()
    axe_src = open(a.axe, encoding='utf-8').read() if a.axe and os.path.exists(a.axe) else None
    rep = {'files': check_files()}
    srv, port = serve(REPO)
    targets = [('single', f'http://127.0.0.1:{port}/artifacts/exam2-full-1019-1201-app.html')]
    if a.split:
        s2, p2 = serve(a.split)
        targets.append(('split', f'http://127.0.0.1:{p2}/index.html'))
    with sync_playwright() as pw:
        for tag, url in targets:
            rep[tag] = check_page(pw, url, axe_src, a.shot_dir, tag)
    ok = True
    f = rep['files']
    ok &= f['apps'] == 100 and f['manifest_images'] == 400 and f['webp_files'] == 400 and not f['gaps']
    for tag, _ in targets:
        for r in rep[tag]:
            ok &= (r['n'] == 4 and r['loaded'] == 4 and r['lazy'] and r['alt'] and r['hover'] <= 0 and not r['console_errors']
                   and not r['failed'] and not r['axe_new_vs_baseline'] and not r['axe_strip'] and not r['axe_lightbox']
                   and r['lightbox']['focusIn'] and r['lightbox']['focusBack'] and r['lightbox']['n'] == '1 / 4'
                   and r['lightbox']['afterRight'] == '2 / 4')
    rep['ok'] = bool(ok)
    json.dump(rep, open(os.path.join(ROOT, 'verify-infoimg-1205.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    summ = {t: [(r['w'], r['lec'], r['loaded'], r['hover'], len(r['console_errors']), len(r['failed']),
                 len(r['axe_new_vs_baseline']), len(r['axe_strip'] or []), len(r['axe_lightbox'] or []), r['lightbox']) for r in rep[t]] for t, _ in targets}
    print(json.dumps({'ok': rep['ok'], 'files': {k: v for k, v in f.items() if k != 'gaps'}, 'gaps': len(f['gaps']), **summ}, ensure_ascii=False, indent=0))
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
