#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""4단 인포그래픽 105회차 전수 렌더 점검 — 모바일 390×844에서 회차마다 카드 4장 렌더·내부 넘침·빈 필드 확인.

사용: python3 tools_check_info4_all_1205.py [url|file]
결과: verify-info4-all-1205.json
"""
import json, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
T = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '..', 'exam2-full-1019-1201-app.html')
T = T if T.startswith('http') else 'file://' + os.path.abspath(T)
OUT = os.path.join(ROOT, 'verify-info4-all-1205.json')
raw = json.load(open(os.path.join(ROOT, 'data', 'raw.json'), encoding='utf-8'))
IDS = [t['id'] for t in raw['transcripts']]

res = {'target': T, 'total': len(IDS), 'bad': [], 'rows': []}
with sync_playwright() as pw:
    b = pw.chromium.launch()
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, device_scale_factor=1)
    p = ctx.new_page()
    errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:200]))
    p.goto(T + '#/', wait_until='load')
    p.wait_for_timeout(700)
    for i, lid in enumerate(IDS):
        p.evaluate("(id) => { location.hash = '#/lecture/' + id + '/info4'; }", lid)
        p.wait_for_timeout(220)
        r = p.evaluate('''() => {
          const cards = Array.from(document.querySelectorAll('#plBody .if4-card'));
          const inner = cards.map(c => c.scrollWidth - c.clientWidth);
          const empty = Array.from(document.querySelectorAll('#plBody .if4-txt, #plBody .if4-steps li p, #plBody .if4-q p, #plBody .if4-tr li'))
            .filter(e => (e.textContent || '').trim().length < 5).length;
          return {
            cards: cards.length,
            steps: document.querySelectorAll('#plBody .if4-steps li').length,
            quads: document.querySelectorAll('#plBody .if4-q').length,
            traps: document.querySelectorAll('#plBody .if4-tr li').length,
            innerOverflow: Math.max(0, ...inner, 0),
            docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            empty,
            height: cards.length ? Math.round(cards[0].getBoundingClientRect().width) : 0,
          };
        }''')
        r['id'] = lid
        res['rows'].append(r)
        if r['cards'] != 4 or r['steps'] != 3 or r['quads'] != 4 or r['traps'] < 2 or r['innerOverflow'] > 1 or r['docOverflow'] > 0 or r['empty']:
            res['bad'].append(r)
    res['pageerrors'] = errs
    ctx.close(); b.close()

print('총', res['total'], '회차 · 이상', len(res['bad']), '· pageerrors', len(res['pageerrors']))
for r in res['bad'][:10]:
    print(' ', r)
print('max innerOverflow', max((r['innerOverflow'] for r in res['rows']), default=0),
      '| max docOverflow', max((r['docOverflow'] for r in res['rows']), default=0))
json.dump(res, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('wrote', OUT)
