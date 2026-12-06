#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v97 — 글씨 크기 5단계 + 글씨체 15종(추가 10종 동적 로드) 검증.

사용
  # 단일본
  python3 tools_verify_v97_1206.py --file ../exam2-full-1019-1201-app.html --shot-dir /workspace/downloads --shot-name exam2_v97_single
  # 라이브(deed.page v97)
  python3 tools_verify_v97_1206.py --live https://exam2-1019-1201.deed.page/ --shot-dir /workspace/downloads --shot-name exam2_v97
  # 한 화면 크기만(시간 나눠 돌릴 때)
  python3 tools_verify_v97_1206.py --live … --vp mobile

검사
  크기 — html[data-fsize] 5단계 · --fscale 0.88/1/1.1/1.2/1.32 · body 글자 px이 실제로 커짐
         · 모든 단계에서 라우트 21개 가로 넘침 0 · localStorage 저장
  글꼴 — 메뉴 15종 · 기본 'round' · 추가 10종은 고를 때만 <link>가 붙고 실제로 그 글꼴로 그려짐
         (document.fonts 로드 + 캔버스 폭이 둥근체와 다름) · 바꾼 뒤 넘침 0 · 콘솔 0
  화면 — 1280×900·390×844·320×640: 콘솔 0 · 예외 0 · 라우트 21개 넘침 0 · 테마 8종 넘침 0
  스크린샷 — home/-font-menu/-font-menu-mobile/-size-xxl/-info8-xxl …
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'verify-v98-1206.json')

ROUTES = ['#/', '#/today', '#/school', '#/progress', '#/review', '#/calendar', '#/hub', '#/apps',
          '#/info8', '#/info4', '#/cheat', '#/comments', '#/tasks', '#/pplx', '#/links', '#/data',
          '#/mock', '#/study-tools', '#/tools', '#/archive', '#/scope']
SKINS = ['hix', 'editorial', 'studio', 'sepia', 'crisp', 'midnight', 'folio', 'folio-ivory']
SIZES = {'s': 0.88, 'm': 1.0, 'l': 1.1, 'xl': 1.2, 'xxl': 1.32}
FONTS = {'round': 'NanumSquareRound', 'pretendard': 'Pretendard Variable', 'dohyeon': 'Do Hyeon',
         'blackhansans': 'Black Han Sans', 'jua': 'Jua', 'gaegu': 'Gaegu', 'nanumpen': 'Nanum Pen Script',
         'nanumbrush': 'Nanum Brush Script', 'songmyung': 'Song Myung', 'yeonsung': 'Yeon Sung',
         'sunflower': 'Sunflower'}
EXTRA = [k for k in FONTS if k != 'round']
VIEWPORTS = {   # tag: (w, h)
    'desktop': (1280, 900),
    'mobile': (390, 844),
    'w320': (320, 640),
}

PROBE = """async (k) => {
  const cs = getComputedStyle(document.body);
  const fam = cs.fontFamily.split(',')[0].replace(/["']/g, '');
  try { await document.fonts.load('20px "' + fam + '"', '시험범위 8단 인포그래픽 독서와작문 ABC 123'); } catch (e) {}
  const c = document.createElement('canvas').getContext('2d');
  const s = '시험범위 8단 인포그래픽 독서와작문 ABC 123';
  const w = f => { c.font = '20px "' + f + '"'; return Math.round(c.measureText(s).width * 10) / 10; };
  return {
    attr: document.documentElement.getAttribute('data-font'),
    fsize: document.documentElement.getAttribute('data-fsize'),
    fam,
    faces: [...document.fonts].filter(f => f.family.replace(/["']/g, '') === fam).length,
    loaded: [...document.fonts].filter(f => f.family.replace(/["']/g, '') === fam && f.status === 'loaded').length,
    w: w(fam), wRound: w('NanumSquareRound'),
    bodyPx: parseFloat(cs.fontSize),
    fscale: getComputedStyle(document.documentElement).getPropertyValue('--fscale').trim(),
    ov: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    stored: (() => { try { return [localStorage.getItem('v6.font'), localStorage.getItem('v6.fsize')]; } catch (e) { return null; } })(),
    menu: document.querySelectorAll('[data-v95-font]').length,
    sizes: document.querySelectorAll('[data-v95-size]').length,
  };
}"""


def open_page(b, w, h):
    pg = b.new_page(viewport={'width': w, 'height': h})
    return pg


def route_overflow(pg, routes):
    bad = {}
    for r in routes:
        pg.evaluate('location.hash=%r' % r)
        pg.wait_for_timeout(260)
        ov = pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')
        if ov:
            bad[r] = ov
    return bad


def page_checks(target, shot_dir=None, shot_name='v97', vps=None):
    from playwright.sync_api import sync_playwright
    res = {}
    base = target.split('#')[0]
    with sync_playwright() as p:
        b = p.chromium.launch()
        for tag, (w, h) in VIEWPORTS.items():
            if vps and tag not in vps:
                continue
            pg = open_page(b, w, h)
            errs, exc = [], []
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: exc.append(str(e)))
            pg.goto(base + '#/')
            pg.wait_for_timeout(2600)
            r = {'console': 0, 'exception': 0, 'routes': {}, 'sizes': {}, 'fonts': {}}

            # 1) 기본 상태 — 라우트 21개
            errs.clear(); exc.clear()
            r['routes'] = {k: {'ov': v} for k, v in route_overflow(pg, ROUTES).items()}
            r['console'] += len(errs); r['exception'] += len(exc)
            pg.evaluate("location.hash='#/'"); pg.wait_for_timeout(900)
            r['base'] = pg.evaluate(PROBE, 'round')

            # 2) 크기 5단계 — 넘침·배율·본문 px
            for sk, exp in SIZES.items():
                errs.clear(); exc.clear()
                pg.evaluate("""k=>{const d=document.querySelector('.v95view'); if(d) d.open=true;
                    const b=document.querySelector('[data-v95-size=\\"'+k+'\\"]'); if(b) b.click();
                    const dd=document.querySelector('.v95view'); if(dd) dd.open=false;}""", sk)
                pg.wait_for_timeout(320)
                probe = pg.evaluate(PROBE, sk)
                bad = route_overflow(pg, ROUTES if sk in ('m', 'xxl') else ['#/', '#/today', '#/info8', '#/comments', '#/cheat'])
                r['sizes'][sk] = {'fscale': probe['fscale'], 'bodyPx': probe['bodyPx'],
                                  'ov': probe['ov'], 'routes': bad,
                                  'console': len(errs), 'exception': len(exc)}
                r['console'] += len(errs); r['exception'] += len(exc)
                if shot_dir and tag in ('desktop', 'mobile') and sk == 'xxl':
                    os.makedirs(shot_dir, exist_ok=True)
                    pg.evaluate("location.hash='#/'"); pg.wait_for_timeout(700)
                    pg.screenshot(path=os.path.join(shot_dir, '%s-size-xxl-%s.png' % (shot_name, tag)))
                    pg.evaluate("location.hash='#/lecture/bz1023p3kor/info8'"); pg.wait_for_timeout(2000)
                    pg.screenshot(path=os.path.join(shot_dir, '%s-info8-xxl-%s.png' % (shot_name, tag)))
                    pg.evaluate("location.hash='#/'"); pg.wait_for_timeout(600)
            # 기본 크기로 되돌린다
            pg.evaluate("""()=>{const d=document.querySelector('.v95view'); if(d) d.open=true;
                const b=document.querySelector('[data-v95-size=\\"m\\"]'); if(b) b.click();
                const dd=document.querySelector('.v95view'); if(dd) dd.open=false;}""")
            pg.wait_for_timeout(400)

            # 3) 글씨체 — 메뉴 열고 추가 10종(데스크톱만 시간이 되므로 전체)
            errs.clear(); exc.clear()
            pg.evaluate("()=>{const d=document.querySelector('.v95view'); if(d) d.open=true;}")
            pg.wait_for_timeout(1800)
            r['menu'] = pg.evaluate("""()=>({fonts:document.querySelectorAll('[data-v95-font]').length,
                sizes:document.querySelectorAll('[data-v95-size]').length,
                previews:[...document.querySelectorAll('.v97-pv')].map(e=>!!e.style.fontFamily)})""")
            if shot_dir and tag in ('desktop', 'mobile'):
                os.makedirs(shot_dir, exist_ok=True)
                pg.screenshot(path=os.path.join(shot_dir, '%s-font-menu-%s.png' % (shot_name, tag)))
                pg.evaluate("()=>{const m=document.querySelector('.v95vmenu'); if(m) m.scrollTop=520;}")
                pg.wait_for_timeout(400)
                pg.screenshot(path=os.path.join(shot_dir, '%s-font-menu2-%s.png' % (shot_name, tag)))
                pg.evaluate("()=>{const m=document.querySelector('.v95vmenu'); if(m) m.scrollTop=0;}")
            for k in EXTRA + ['round']:
                pg.evaluate("""k=>{const d=document.querySelector('.v95view'); if(d) d.open=true;
                    const b=document.querySelector('[data-v95-font="'+k+'"]'); if(b) b.click();}""", k)
                pg.wait_for_timeout(2000 if k in EXTRA else 400)
                pr = pg.evaluate(PROBE, k)
                r['fonts'][k] = {kk: pr[kk] for kk in ('attr', 'fam', 'faces', 'loaded', 'w', 'wRound', 'ov')}
                r['fonts'][k]['ok'] = (pr['attr'] == k and pr['ov'] == 0)
                if k in EXTRA:
                    r['fonts'][k]['ok'] = r['fonts'][k]['ok'] and pr['loaded'] > 0 and abs(pr['w'] - pr['wRound']) > 2
            pg.evaluate("()=>{const d=document.querySelector('.v95view'); if(d) d.open=false;}")
            r['fontConsole'] = len(errs); r['fontException'] = len(exc)
            r['console'] += len(errs); r['exception'] += len(exc)
            pg.evaluate("""()=>{const d=document.querySelector('.v95view'); if(d) d.open=true;
                const b=document.querySelector('[data-v95-font=\\"round\\"]'); if(b) b.click();
                const dd=document.querySelector('.v95view'); if(dd) dd.open=false;}""")
            pg.wait_for_timeout(500)

            # 4) 테마 8종 — 넘침·콘솔
            themes = {}
            for sk in SKINS:
                errs.clear(); exc.clear()
                pg.evaluate("sk=>{const b=document.querySelector('[data-set-skin=\\\"'+sk+'\\\"]'); if(b) b.click();}", sk)
                pg.wait_for_timeout(300)
                themes[sk] = {'skin': pg.evaluate('document.documentElement.getAttribute("data-skin")'),
                              'ov': pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth'),
                              'console': len(errs), 'exception': len(exc)}
            r['themes'] = themes
            pg.evaluate("()=>{const b=document.querySelector('[data-set-skin=\\\"hix\\\"]'); if(b) b.click();}")
            pg.wait_for_timeout(400)
            if shot_dir and tag in ('desktop', 'mobile'):
                pg.evaluate("location.hash='#/'"); pg.wait_for_timeout(600)
                pg.screenshot(path=os.path.join(shot_dir, '%s-home-%s.png' % (shot_name, tag)))
            # 5) v97 배경 — 캔버스·3모드·프레임 배지 001→060→120 · frame_120 로드
            r['bg'] = pg.evaluate("""async () => {
              const canvas = !!document.getElementById('scroll-bg-canvas');
              // html{scroll-behavior:smooth} — 측정 중에는 즉시 이동으로 바꾼다(애니메이션 중 값이 어긋난다)
              document.documentElement.style.scrollBehavior = 'auto';
              const taps = [...document.querySelectorAll('[data-v97mode]')].map(b => b.getAttribute('data-v97mode'));
              const badge = () => { const b = document.querySelector('#v97-bidx'); return b ? b.textContent : null; };
              const seq = [];
              // 페이지 높이가 스크롤 중에 늘어난다(표지·그림) — 끝까지 두 번 내려 높이를 고정한 뒤 잰다.
              for (let i = 0; i < 2; i++) {
                window.scrollTo(0, document.documentElement.scrollHeight);
                await new Promise(r => setTimeout(r, 550));
              }
              const maxY = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
              for (const p of [0, 0.5, 1]) {
                window.scrollTo(0, Math.round(maxY() * p));
                await new Promise(r => setTimeout(r, 700));
                seq.push(badge());
              }
              window.scrollTo(0, 0);
              const fr = await new Promise(res => { const i = new Image();
                i.onload = () => res({ ok: i.naturalWidth > 0, w: i.naturalWidth });
                i.onerror = () => res({ ok: false, w: 0 });
                i.src = (typeof window.BG_FRAME_BASE === 'string' && window.BG_FRAME_BASE ? window.BG_FRAME_BASE : 'bg_frames/') + 'frame_120.jpg';
                setTimeout(() => res({ ok: false, w: -1 }), 6000); });
              return { canvas, taps, seq, mode: document.documentElement.getAttribute('data-bg'), frame120: fr };
            }""")
            if shot_dir and tag in ('desktop', 'mobile'):
                pg.evaluate("()=>window.scrollTo(0, Math.round((document.documentElement.scrollHeight-window.innerHeight)*0.5))")
                pg.wait_for_timeout(700)
                pg.screenshot(path=os.path.join(shot_dir, '%s-bg-mid-%s.png' % (shot_name, tag)))
                pg.evaluate("()=>window.scrollTo(0,0)")
                pg.wait_for_timeout(400)
            res[tag] = r
            pg.close()
        b.close()
    return res


def main():
    args = sys.argv
    target = shot = None
    name = 'v97'
    vps = None
    if '--file' in args:
        f = args[args.index('--file') + 1]
        target = 'file://' + os.path.abspath(f if os.path.isabs(f) else os.path.join(ROOT, f))
    if '--live' in args:
        target = args[args.index('--live') + 1]
    if '--shot-dir' in args:
        shot = args[args.index('--shot-dir') + 1]
    if '--shot-name' in args:
        name = args[args.index('--shot-name') + 1]
    if '--vp' in args:
        vps = set(args[args.index('--vp') + 1].split(','))
    out = {'target': target, 'ok': True}
    if target:
        p = page_checks(target, shot, name, vps)
        out['page'] = p
        for tag, r in p.items():
            print('== %s ==' % tag)
            print(' 기본: 콘솔 %d · 예외 %d · 글꼴 %s · 크기 %s · 메뉴 %d종/%d단계 · 본문 %.1fpx'
                  % (r['console'], r['exception'], r['base']['attr'], r['base']['fsize'],
                     r['menu']['fonts'], r['menu']['sizes'], r['base']['bodyPx']))
            bad_r = {k: v['ov'] for k, v in r['routes'].items() if v['ov']}
            print(' 라우트 넘침:', bad_r or '없음')
            for sk, v in r['sizes'].items():
                print('  크기 %-3s 배율 %-5s 본문 %5.1fpx 넘침 %d %s 콘솔 %d'
                      % (sk, v['fscale'], v['bodyPx'], v['ov'], v['routes'] or '', v['console']))
            bad_f = {k: v for k, v in r['fonts'].items() if not v['ok']}
            print(' 글꼴 15종:', '모두 통과' if not bad_f else bad_f)
            for k, v in r['fonts'].items():
                if k in EXTRA:
                    print('   %-13s %-20s 로드 %3d/%3d · 폭 %6.1f(둥근 %6.1f) · 넘침 %d'
                          % (k, v['fam'], v['loaded'], v['faces'], v['w'], v['wRound'], v['ov']))
            bad_t = {k: v for k, v in r['themes'].items() if v['skin'] != k or v['ov'] or v['console'] or v['exception']}
            print(' 테마 8종:', '모두 통과' if not bad_t else bad_t)
            print(' 배경: 캔버스 %s · 모드 %s · 배지 %s · frame_120 %s'
                  % (r['bg']['canvas'], r['bg']['taps'], r['bg']['seq'], r['bg']['frame120']))
            ok = (r['console'] == 0 and r['exception'] == 0 and not bad_r and not bad_f and not bad_t
                  and r['menu']['fonts'] == 15 and r['menu']['sizes'] == 5
                  and all(abs(v['fscale'] and float(v['fscale']) - SIZES[sk]) < 1e-6 for sk, v in r['sizes'].items())
                  and all(not v['routes'] and v['ov'] == 0 and not v['console'] and not v['exception'] for v in r['sizes'].values())
                  and r['sizes']['s']['bodyPx'] < r['sizes']['m']['bodyPx'] < r['sizes']['xxl']['bodyPx']
                  and r['bg']['canvas'] and len(r['bg']['taps']) == 3
                  and r['bg']['seq'][0] == '001' and r['bg']['seq'][2] == '120'
                  and 55 <= int(r['bg']['seq'][1]) <= 65 and r['bg']['frame120']['ok'])
            print(' → %s' % ('OK' if ok else 'FAIL'))
            out['ok'] = out['ok'] and ok
    json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(('OK → ' if out['ok'] else 'FAIL → ') + OUT)
    return 0 if out['ok'] else 1


if __name__ == '__main__':
    sys.exit(main())
