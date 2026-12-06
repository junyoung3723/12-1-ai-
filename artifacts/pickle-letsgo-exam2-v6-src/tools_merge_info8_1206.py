# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-06 · 신규 5회차 8단 카드에 그림(fig1·fig2)과 캡션을 붙여 data/infographics8.json에 합친다.

- 기존 105회차 카드·그림·캡션은 그대로 둔다(신규만 append).
- meta/order/lectures/subjects/카드 수를 새 회차 수에 맞춰 갱신.
실행: python3 tools_info8_1206.py && python3 tools_figs_1206.py && python3 tools_merge_info8_1206.py
"""
import json, os, re

ROOT = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(ROOT, 'data')
I8 = os.path.join(D, 'infographics8.json')
CAP = os.path.join(D, 'info8_fig_captions.json')

TYPE_LABEL = {'concept': '개념 도식', 'process': '3단계 흐름', 'matrix': '출제 4분면',
              'trap_check': '함정 경고', 'compare': '대비표', 'keywords': '키워드 네트워크',
              'solve_flow': '풀이 순서', 'checklist': '자가점검'}


def clip(s, n=46):
    s = re.sub(r'<[^>]+>', '', str(s)).strip().replace('\n', ' ')
    s = re.sub(r'\s+', ' ', s)
    return s[:n].rstrip(' ,·…') + ('…' if len(s) > n else '')


def first_text(c):
    t = c['type']
    if t in ('concept', 'compare'):
        return c.get('content') or c.get('symbol') or ''
    if t == 'process':
        return c['steps'][0]
    if t == 'matrix':
        return c['quadrants']['Q1']
    if t == 'trap_check':
        return c['traps'][0]
    if t == 'keywords':
        return (c['keywords'][0]['d'] if c.get('keywords') else '')
    if t == 'solve_flow':
        return c['steps'][0]['t']
    return c['items'][0]['t']


def detail_texts(c):
    t = c['type']
    if t == 'concept':
        return [s.strip() for s in re.split(r'(?<=[.다])\s', c.get('content', '')) if s.strip()]
    if t == 'process':
        return c['steps']
    if t == 'matrix':
        return list(c['quadrants'].values())
    if t == 'trap_check':
        return c['traps']
    if t == 'compare':
        return ['%s: %s' % (r['k'], r['a']) for r in c['rows']]
    if t == 'keywords':
        return [k['d'] for k in c.get('keywords', [])]
    if t == 'solve_flow':
        return [s['t'] for s in c['steps']]
    return [i['t'] for i in c['items']]


def main():
    d = json.load(open(I8, encoding='utf-8'))
    caps = json.load(open(CAP, encoding='utf-8'))
    new = json.load(open(os.path.join(D, 'info8_new_1206.json'), encoding='utf-8'))
    raw = json.load(open(os.path.join(D, 'raw.json'), encoding='utf-8'))
    meta = {t['id']: t for t in raw['transcripts']}

    # lectures 메타가 비어 있는 회차(다른 PR에서 카드만 넣은 경우)를 raw로 채운다
    for tid in d['cards']:
        if tid not in d['lectures']:
            t = meta[tid]
            d['lectures'][tid] = {'subject': t['subject'], 'date': t['date'],
                                  'period': t['period'], 'title': t['title']}

    for tid, cards in new.items():
        for c in cards:
            c.pop('svg', None)
            lab = TYPE_LABEL[c['type']]
            c1 = ('%s · %s' % (lab, clip(first_text(c), 44)))[:88]
            c2 = ('카드 %02d 요점 · %s' % (c['card_no'], clip(detail_texts(c)[1] if len(detail_texts(c)) > 1 else first_text(c), 44)))[:88]
            for n, cap in ((1, c1), (2, c2)):
                assert 15 <= len(cap) <= 90, (tid, c['card_no'], n, len(cap), cap)
                c['fig%d' % n] = 'info8_img/%s_%d_%d.jpg' % (tid, c['card_no'], n)
                c['fig%d_caption' % n] = cap
            c['fig1_caption'], c['fig2_caption'] = c1, c2
        d['cards'][tid] = cards
        t = meta[tid]
        d['lectures'][tid] = {'subject': t['subject'], 'date': t['date'],
                              'period': t['period'], 'title': t['title']}
        caps[tid] = [{'card_no': c['card_no'], 'fig1_caption': c['fig1_caption'],
                      'fig2_caption': c['fig2_caption']} for c in cards]
        if tid not in d['order']:
            d['order'].append(tid)

    d['order'].sort(key=lambda i: (meta[i]['date'], int(meta[i]['period']), i))
    n_cards = sum(len(v) for v in d['cards'].values())
    d['meta'].update({
        'title': '%d회차 8단 인포그래픽 — 개념·메커니즘·4분면·함정·대비·키워드·풀이·체크' % len(d['cards']),
        'source': '전사본 %d회차 · AI 해설 %d · 선생님 코멘트 %d건 · 기존 4단 카드 %d장'
                  % (len(d['cards']), len(d['cards']), len(json.load(open(os.path.join(D, 'comments.json'), encoding='utf-8'))['comments']), len(d['cards']) * 4),
        'built': '2026-12-06',
        'lectures': len(d['cards']),
        'cards': n_cards,
        'figures': n_cards * 2,
    })
    d['subjects'] = {}
    for tid in d['cards']:
        s = d['lectures'][tid]['subject']
        d['subjects'][s] = d['subjects'].get(s, 0) + 1
    json.dump(d, open(I8, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    json.dump(caps, open(CAP, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('info8: 회차 %d · 카드 %d · 그림 %d' % (len(d['cards']), n_cards, n_cards * 2))


if __name__ == '__main__':
    main()
