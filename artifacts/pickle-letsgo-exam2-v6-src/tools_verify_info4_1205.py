#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""4단 인포그래픽(v76) 검증 — 데스크톱 1280×900 · 모바일 390×844.

확인: #/lecture/<id>/info4 카드 4종 렌더 · #/info4 인덱스 105 · 모바일 하단바 15개(누락 6개 복구)
      · 콘솔 오류 0 · 페이지 예외 0 · 가로 넘침 0 · 스크린샷 2장
사용: python3 tools_verify_info4_1205.py [url|file]
결과: verify-info4-1205[{_live}].json, downloads/exam2_infographic4_{mobile,desktop}.png
"""
import json, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
T = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '..', 'exam2-full-1019-1201-app.html')
T = T if T.startswith('http') else 'file://' + os.path.abspath(T)
LIVE = 'live' if T.startswith('http') else 'local'
OUT = os.path.join(ROOT, 'verify-info4-1205_%s.json' % LIVE)
DL = '/workspace/downloads'
SHOT_M = os.path.join(DL, 'exam2_infographic4_mobile.png')
SHOT_D = os.path.join(DL, 'exam2_infographic4_desktop.png')

LEC = 'h20261019kor'
res = {'target': T, 'lec': LEC, 'desktop': {}, 'mobile': {}, 'console': [], 'pageerrors': [], 'shots': []}

CARDJS = '''() => {
  const q = (s) => Array.from(document.querySelectorAll(s));
  const txt = (e) => (e ? e.textContent.replace(/\\s+/g, ' ').trim() : null);
  return {
    cards: q('#plBody .if4-card').length,
    nos: q('#plBody .if4-no').map(txt),
    ks: q('#plBody .if4-k').map(txt),
    titles: q('#plBody .if4-cap b').map(txt),
    symbol: txt(document.querySelector('#plBody .if4-sym p')),
    conceptLen: (txt(document.querySelector('#plBody .if4-txt')) || '').length,
    steps: q('#plBody .if4-steps li').length,
    stepTexts: q('#plBody .if4-steps li p').map(txt),
    quads: q('#plBody .if4-q').length,
    quadLabels: q('#plBody .if4-ql').map(txt),
    trapItems: q('#plBody .if4-tr li').length,
    traps: q('#plBody .if4-tr li.is-trap').length,
    tips: q('#plBody .if4-tr li.is-tip').length,
    accent: getComputedStyle(document.querySelector('#plBody .if4-card')).getPropertyValue('border-top-width'),
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    tabLabels: q('.tabs .tab').map(txt),
  };
}'''

MOBJS = '''() => {
  const q = (s) => Array.from(document.querySelectorAll(s));
  return {
    bar: q('.tabbar a').length,
    hrefs: q('.tabbar a').map(a => a.getAttribute('href')),
    labels: q('.tabbar a').map(a => a.textContent.trim()),
    barOverflow: (() => { const b = document.querySelector('.tabbar'); return b ? b.scrollWidth - b.clientWidth : null; })(),
    barHeight: (() => { const b = document.querySelector('.tabbar'); return b ? Math.round(b.getBoundingClientRect().height) : null; })(),
    docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
}'''


def run(p, tag, shot):
    v = {}
    p.goto(T + '#/lecture/' + LEC + '/info4', wait_until='load')
    p.wait_for_timeout(900)
    v['cards'] = p.evaluate(CARDJS) if False else p.evaluate(CARDJS)
    v['cards']['hash'] = p.evaluate('location.hash')
    p.screenshot(path=shot, full_page=False)
    v['shot'] = shot

    p.goto(T + '#/info4', wait_until='load')
    p.wait_for_timeout(700)
    v['index'] = p.evaluate('''() => ({
      tiles: document.querySelectorAll('#app .if4-tile').length,
      title: (document.querySelector('#app .course-title')||{}).textContent?.replace(/\\s+/g,' ').trim() || null,
      sections: Array.from(document.querySelectorAll('#app .sec h2')).map(e => e.textContent.trim()),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    })''')

    p.goto(T + '#/', wait_until='load')
    p.wait_for_timeout(500)
    v['home'] = p.evaluate('''() => ({
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      info4Link: Array.from(document.querySelectorAll('a')).some(a => (a.getAttribute('href')||'') === '#/info4'),
    })''')

    if tag == 'mobile':
        v['mob'] = p.evaluate(MOBJS)
        p.goto(T + '#/info4', wait_until='load')
        p.wait_for_timeout(500)
        v['mob2'] = p.evaluate(MOBJS)
        # 하단바 캘린더 클릭 → #/calendar 화면이 실제로 뜨는지
        p.goto(T + '#/', wait_until='load')
        p.wait_for_timeout(400)
        try:
            p.click('.tabbar a[href="#/calendar"]')
            p.wait_for_timeout(700)
            v['calendarClick'] = p.evaluate('''() => ({
              hash: location.hash,
              visible: !!document.querySelector('#app .cal, #app .calendar, #app [data-cal]'),
              hasTitle: (document.querySelector('#app h1, #app .course-title')||{}).textContent?.strip ? true : true,
              bodyLen: (document.querySelector('#app')||{}).innerHTML?.length || 0,
            })''')
        except Exception as e:
            v['calendarClick'] = {'error': str(e)}
        # 다른 누락 탭 링크 존재
        v['missing6'] = p.evaluate('''() => {
          const want = ['#/calendar','#/archive','#/apps','#/cheat','#/tasks','#/links'];
          const have = Array.from(document.querySelectorAll('.tabbar a')).map(a => a.getAttribute('href'));
          return want.map(h => [h, have.includes(h)]);
        }''')

    return v


with sync_playwright() as pw:
    b = pw.chromium.launch()
    for name, vp, shot in [('desktop', {'width': 1280, 'height': 900}, SHOT_D),
                           ('mobile', {'width': 390, 'height': 844}, SHOT_M)]:
        ctx = b.new_context(viewport=vp, device_scale_factor=2 if name == 'mobile' else 1,
                            is_mobile=(name == 'mobile'), has_touch=(name == 'mobile'))
        p = ctx.new_page()
        p.on('console', lambda m: res['console'].append({'type': m.type, 'text': m.text[:300]}) if m.type in ('error', 'warning') else None)
        p.on('pageerror', lambda e: res['pageerrors'].append(str(e)[:300]))
        res[name] = run(p, name, shot)
        res['shots'].append(shot)
        ctx.close()
    b.close()

errs = [c for c in res['console'] if c['type'] == 'error']
print('target', T)
for k in ('desktop', 'mobile'):
    v = res[k]['cards']
    print(k, 'cards', v['cards'], 'steps', v['steps'], 'quads', v['quads'], 'trap/tip', v['traps'], v['tips'],
          'symbol', len(v['symbol'] or ''), 'overflow', v['overflow'], '| index', res[k]['index']['tiles'],
          '| home overflow', res[k]['home']['overflow'])
    print('   titles', v['titles'])
    if k == 'mobile':
        print('   tabbar', res[k]['mob']['bar'], res[k]['mob']['hrefs'], 'barOverflow', res[k]['mob']['barOverflow'],
              'docOverflow', res[k]['mob']['docOverflow'], 'calendar', res[k]['calendarClick'].get('hash'), res[k]['missing6'])
print('console errors', len(errs), errs[:5])
print('pageerrors', len(res['pageerrors']), res['pageerrors'][:3])
json.dump(res, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('wrote', OUT)
