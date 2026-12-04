#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""[pickle-letsgo] PR #73 통합 검증 — 기본(딥 차콜) + FOLIO 2026 두 스킨 공존.

사용: python3 tools_verify_pr73_folio.py [url|file]
  · 기본 스킨 = 딥 차콜(hix), 테마 = dark, 배경 #0D0F12 인지
  · 스킨 선택기에서 FOLIO 다크 오닉스 / 라이트 아이보리 둘 다 전환·저장 유지
  · 17개 라우트 × 3스킨: 콘솔 오류 0 · 페이지 예외 0 · 가로 넘침 0
  · 클릭 이동 회귀(과목 카드 → 강의 → 플레이어 → 닫기)
결과: verify-pr73-folio-1205.json, 스크린샷 downloads/공부앱_pr73_folio_확인.png
"""
import json, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
T = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '..', 'exam2-full-1019-1201-app.html')
T = T if T.startswith('http') else 'file://' + os.path.abspath(T)
OUT_JSON = os.path.join(ROOT, 'verify-pr73-folio-1205.json')
SHOT = '/workspace/downloads/공부앱_pr73_folio_확인.png'
SHOT_DIR = '/workspace/downloads/_pr73'

ROUTES = [
    ('', 'home'), ('#/d3', 'd3'), ('#/courses', 'courses'), ('#/course/독서와작문', 'course'),
    ('#/lecture/h20261019kor', 'lecture'), ('#/mock', 'mock'), ('#/cheat', 'cheat'),
    ('#/comments', 'comments'), ('#/calendar', 'calendar'), ('#/archive', 'archive'),
    ('#/apps', 'apps'), ('#/links', 'links'), ('#/data', 'data'), ('#/hub', 'hub'),
    ('#/tools', 'tools'), ('#/tasks', 'tasks'), ('#/day/2026-12-04', 'day'),
]

res = {'target': T, 'console': [], 'pageerrors': [], 'views': {}, 'skins': {}, 'routes': {}, 'shots': []}


def snapshot_js(p):
    return p.evaluate('''() => {
      const de = document.documentElement, cs = getComputedStyle(document.body);
      const hdr = document.querySelector('#app .hdr');
      return {
        skin: de.getAttribute('data-skin'), theme: de.getAttribute('data-theme'),
        bg: cs.backgroundColor, color: cs.color,
        skinLabel: (document.querySelector('.skindd > summary') || {}).textContent?.trim() || null,
        skinOptions: Array.from(document.querySelectorAll('[data-set-skin]')).map(b => b.getAttribute('data-set-skin')),
        overflow: de.scrollWidth - de.clientWidth,
        hdrOverflow: hdr ? hdr.scrollWidth - hdr.clientWidth : null,
        stage: !!document.querySelector('#app .folio-stage'),
        meta: !!document.querySelector('#app .folio-meta'),
        prog: !!document.querySelector('#app .folio-prog'),
        secLabels: document.querySelectorAll('#app .sec-hd h2[data-sec]').length,
      };
    }''')


def pick_skin(p, key, w):
    # 스킨 드롭다운 열고 옵션 클릭
    p.click('.skindd > summary')
    p.wait_for_timeout(150)
    p.click('[data-set-skin="%s"]' % key)
    p.wait_for_timeout(700)


def run_view(pw, w, h, tag, dpr):
    b = pw.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dpr, locale='ko-KR')
    p = ctx.new_page()
    errs = []
    perrs = []
    p.on('console', lambda m: errs.append([tag, m.text[:200]]) if m.type == 'error' else None)
    p.on('pageerror', lambda e: perrs.append([tag, str(e)[:240]]))
    out = {}

    # 1) 첫 진입 — 저장값 없이 기본 화면
    p.goto(T, wait_until='load')
    p.evaluate("() => { localStorage.clear(); }")
    p.goto(T, wait_until='load')
    p.wait_for_timeout(900)
    out['default'] = snapshot_js(p)
    out['default']['readPref'] = p.evaluate("document.documentElement.getAttribute('data-read-pref')")
    out['default']['lectures'] = p.eval_on_selector_all('#app .lecture, #app .subj-card', 'n=>n.length')

    # 2) 클릭 회귀 — 과목 카드 → 강의실 → 플레이어 → 닫기
    p.click('.subj-card'); p.wait_for_timeout(500)
    out['click'] = {'subj_hash': p.evaluate('location.hash'),
                    'lectures': p.eval_on_selector_all('.lecture', 'n=>n.length')}
    p.click('.lecture'); p.wait_for_timeout(600)
    out['click']['player'] = bool(p.query_selector('.sheet-in'))
    out['click']['player_hash'] = p.evaluate('location.hash')
    p.click('[data-close]'); p.wait_for_timeout(400)
    out['click']['closed'] = not p.query_selector('.sheet-in')

    # 3) FOLIO 두 스킨 전환
    for key in ('folio', 'folio-ivory'):
        p.goto(T, wait_until='load')
        p.wait_for_timeout(700)
        pick_skin(p, key, w)
        out[key] = snapshot_js(p)
        # 스킨 저장 유지 — 새로고침 후에도
        p.reload(wait_until='load')
        p.wait_for_timeout(800)
        out[key]['persisted'] = p.evaluate("document.documentElement.getAttribute('data-skin')")
        p.screenshot(path=os.path.join(SHOT_DIR, '%s_%s.png' % (tag, key)))

    # 4) 기본으로 되돌리기 — FOLIO 장식이 꺼지는지
    pick_skin(p, 'hix', w)
    out['back_to_hix'] = snapshot_js(p)

    # 5) 라우트 전수 × 스킨 (넘침·오류)
    for skin in ('hix', 'folio', 'folio-ivory'):
        for frag, name in ROUTES:
            p.goto(T + frag, wait_until='load')
            p.wait_for_timeout(120)
            if skin != 'hix':
                p.evaluate("s => { localStorage.setItem('v6.skin3', JSON.stringify(s)); }", skin)
                p.goto(T + frag, wait_until='load')
            p.wait_for_timeout(600)
            key = '%s/%s/%s' % (tag, skin, name)
            res['routes'][key] = p.evaluate('''() => {
              const de = document.documentElement;
              const body = document.body;
              return {skin: de.getAttribute('data-skin'), theme: de.getAttribute('data-theme'),
                      overflow: de.scrollWidth - de.clientWidth,
                      bodyOverflow: body.scrollWidth - body.clientWidth,
                      height: document.querySelector('#app') ? document.querySelector('#app').scrollHeight : 0};
            }''')

    out['console'] = errs
    out['pageerrors'] = perrs
    res['console'] += errs
    res['pageerrors'] += perrs
    res['views'][tag] = out

    # 6) 대표 스크린샷 (데스크톱만 합성 — 기본/FOLIO 다크/FOLIO 아이보리)
    if tag == 'desktop':
        p.goto(T, wait_until='load')
        p.evaluate("() => localStorage.clear()")
        p.goto(T, wait_until='load'); p.wait_for_timeout(900)
        p.screenshot(path=os.path.join(SHOT_DIR, 'desktop_default_hix.png'))
    ctx.close()
    b.close()


def main():
    os.makedirs(SHOT_DIR, exist_ok=True)
    with sync_playwright() as pw:
        run_view(pw, 1440, 1000, 'desktop', 1)
        run_view(pw, 390, 844, 'mobile', 2)

    # 대표 스크린샷: 3장을 세로로 붙여 한 파일로
    from PIL import Image
    paths = [os.path.join(SHOT_DIR, n) for n in ('desktop_default_hix.png', 'desktop_folio.png', 'desktop_folio-ivory.png')]
    ims = [Image.open(x) for x in paths if os.path.exists(x)]
    if ims:
        w = max(i.width for i in ims)
        canvas = Image.new('RGB', (w, sum(i.height for i in ims) + 12 * (len(ims) - 1)), (24, 27, 32))
        y = 0
        for i in ims:
            canvas.paste(i, (0, y)); y += i.height + 12
        canvas.save(SHOT)
        res['shots'].append(SHOT)

    # 요약 판정
    bad_routes = {k: v for k, v in res['routes'].items() if v['overflow'] > 0 or v['bodyOverflow'] > 0}
    res['summary'] = {
        'console_errors': len(res['console']),
        'page_errors': len(res['pageerrors']),
        'routes_checked': len(res['routes']),
        'routes_with_overflow': bad_routes,
        'desktop_default': res['views']['desktop']['default'],
        'desktop_folio': {k: res['views']['desktop']['folio'].get(k) for k in ('skin', 'theme', 'bg', 'stage', 'prog', 'persisted')},
        'desktop_folio_ivory': {k: res['views']['desktop']['folio-ivory'].get(k) for k in ('skin', 'theme', 'bg', 'stage', 'persisted')},
        'mobile_default': res['views']['mobile']['default'],
        'click_desktop': res['views']['desktop']['click'],
        'click_mobile': res['views']['mobile']['click'],
    }
    json.dump(res, open(OUT_JSON, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(json.dumps(res['summary'], ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()
