#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""06 KEYWORDS 카드의 한 줄 뜻 다듬기 — data/infographics8.json 카드 6만 다시 쓴다.

v90 보고서(§5)에 남긴 한계를 없앤다.
  · 뜻이 문장 조각("아세틸콜린이라고 짚었고")이던 것을 data/kw_glossary.json의 정리된 한 줄 뜻으로 바꾼다.
  · 낱말 자체가 조각인 키워드("준비해야", "챕터까지")를 버리고, 그 회차 본문에 실제로 나온 용어를 쓴다.
  · 같은 과목에 용어가 모자라면 같은 단원의 필수 용어로 채우고 src='subj'로 표시한다.

1~5·7·8장과 카드 6의 SVG 골격·색은 건드리지 않는다. 키워드 이름이 바뀐 카드만 SVG 라벨을 다시 그린다.

사용:
  python3 tools_polish_keywords_1206.py --check   # 무엇이 바뀔지 미리보기
  python3 tools_polish_keywords_1206.py           # data/infographics8.json 갱신
"""
import json, os, sys, math, importlib.util

ROOT = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(ROOT, 'data')
I8 = os.path.join(D, 'infographics8.json')

spec = importlib.util.spec_from_file_location('b8', os.path.join(ROOT, 'tools_build_info8_1206.py'))
b8 = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b8)

GLOSS = json.load(open(os.path.join(D, 'kw_glossary.json'), encoding='utf-8'))
SUBJECTS = GLOSS['_meta'].get('subjects') or {}
SHARED = GLOSS['_shared']
GENERIC = set(GLOSS['_meta'].get('generic') or [])
SCOPE = GLOSS['_meta'].get('scope') or {}


def subj_of(t):
    s = t['subject']
    for k in GLOSS:
        if k.startswith('_'):
            continue
        if s == k or s.startswith(k):
            return k
    return None


def gloss_map():
    """용어 -> (정의, 과목군)"""
    m = {}
    for k, v in SHARED.items():
        if k in GENERIC:
            continue
        m[k] = (v, '_shared')
    for g, terms in GLOSS.items():
        if g.startswith('_'):
            continue
        for k, v in terms.items():
            if k in GENERIC:
                continue
            m[k] = (v, g)
    return m


def lecture_text(tid, t, a, i4):
    parts = [t.get('body') or '', t.get('title') or '']
    if a:
        parts += [a.get('line') or '', a.get('concept') or '']
        for k in ('points', 'traps', 'memo'):
            parts += [b8.strip_tags(x) for x in (a.get(k) or [])]
    for c in (i4.get('cards', {}).get(tid) or [])[:4]:
        for k in ('title', 'content'):
            if c.get(k):
                parts.append(str(c[k]))
        for k in ('keywords',):
            if c.get(k):
                parts += list(c[k])
    return '\n'.join(parts)


def pick_keywords(tid, t, a, i4, G, freq, subl_freq=None):
    subl_freq = subl_freq or {}
    text = lecture_text(tid, t, a, i4)
    sj = subj_of(t)
    scored = {}
    for term, (d, grp) in G.items():
        if grp == '_shared':
            if sj not in SCOPE.get(term, []):
                continue
        elif grp != sj:
            continue
        n = text.count(term)
        if n == 0:
            continue
        base = 1.0 + math.log1p(n)
        spec = 1.0 / math.log(2 + freq.get(term, 1))
        scored[term] = base * spec + (0.8 if grp == sj else 0.0) + (0.02 * len(term))
    ranked = sorted(scored.items(), key=lambda kv: (-kv[1], -len(kv[0])))

    picked = []
    for term, _ in ranked:
        if len(picked) >= 6:
            break
        if any(term in p or p in term for p in picked):
            continue
        picked.append(term)

    matched = len(picked)
    # 같은 단원 필수 용어로 채운다 — 본문 용어가 3개 이상이면 최대 2개,
    # 본문이 짧으면(0~2개) 3개까지. 회차마다 시작점을 달리해 같은 과목 카드가 겹치지 않게 한다.
    fill_allowed = 2 if matched >= 3 else 3
    target = min(6, matched + fill_allowed) if matched else 3
    if len(picked) < target:
        pool = [k for k in GLOSS.get(sj, {}) if k not in picked and k not in GENERIC]
        pool.sort(key=lambda k: (-subl_freq.get(k, 0), -len(k)))
        if pool:
            for term in pool:
                if len(picked) >= target:
                    break
                if any(term in p or p in term for p in picked):
                    continue
                picked.append(term)
    while len(picked) < min(3, target):
        for term in G:
            if term not in picked:
                picked.append(term)
                break
        else:
            break

    out = []
    # 본문에 먼저 나온 말부터 놓아 chain이 수업 흐름을 따른다. 단원 보충은 뒤에 붙인다.
    def pos(term):
        i = text.find(term)
        return i if i >= 0 else 10 ** 9
    ordered = sorted([p for p in picked if p in scored], key=lambda x: (pos(x), -len(x)))
    ordered += [p for p in picked if p not in scored]
    for term in ordered:
        d = G[term][0]
        out.append({'k': term, 'd': d, 'src': 'lec' if term in scored else 'subj'})
    return out


def main():
    check = '--check' in sys.argv
    i8 = json.load(open(I8, encoding='utf-8'))
    i4 = json.load(open(os.path.join(D, 'infographics4.json'), encoding='utf-8'))
    raw = json.load(open(os.path.join(D, 'raw.json'), encoding='utf-8'))
    notes = json.load(open(os.path.join(D, 'ai_notes.json'), encoding='utf-8'))
    T = {x['id']: x for x in raw['transcripts']}
    G = gloss_map()
    order = i8['order']

    freq = {}
    subl_freq = {}
    for tid in order:
        txt = lecture_text(tid, T[tid], notes.get(tid), i4)
        sj = subj_of(T[tid])
        for term in G:
            freq[term] = freq.get(term, 0) + txt.count(term)
            if G[term][1] == sj:
                subl_freq[term] = subl_freq.get(term, 0) + txt.count(term)

    changed_kw = changed_svg = 0
    stats = {'lec': 0, 'subj': 0, 'cards': 0, 'kw': 0}
    samples = []
    for tid in order:
        t = T[tid]
        a = notes.get(tid) or {}
        kws = pick_keywords(tid, t, a, i4, G, freq, subl_freq)
        card = i8['cards'][tid][5]
        assert card['type'] == 'keywords'
        old = json.dumps({k: v for k, v in card.items() if k != 'svg'}, ensure_ascii=False, sort_keys=True)
        center = card.get('center') or kws[0]['k']
        new = {
            'card_no': 6, 'type': 'keywords', 'title': card['title'],
            'keywords': kws,
            'links': [[i, i + 1, ['→', '⇒', '↔'][i % 3]] for i in range(len(kws) - 1)],
            'chain': ' → '.join(k['k'] for k in kws[:4]),
            'content': ('이 회차 본문에 나온 용어 %d개를 골라 한 줄 뜻과 함께 외운다. 답안에는 %s 순서로 넣는다.'
                        % (sum(1 for k in kws if k['src'] == 'lec'), ' → '.join(k['k'] for k in kws[:4]))),
        }
        if any(k['src'] == 'subj' for k in kws):
            n = sum(1 for k in kws if k['src'] == 'subj')
            if 6 - n < 3:
                new['content'] = ('이 회차는 본문이 짧아 같은 단원 필수 용어 %d개 위주로 묶었다. '
                                  '답안에는 %s 순서로 넣는다.' % (n, new['chain']))
            else:
                new['content'] = ('이 회차 본문에 나온 용어 %d개에 같은 단원 필수 용어 %d개를 더했다. '
                                  '답안에는 %s 순서로 넣는다.' % (6 - n, n, new['chain']))
        new['svg'] = b8.svg_keywords(kws, center, tid)
        if old != json.dumps(new, ensure_ascii=False, sort_keys=True):
            changed_kw += 1
        if card.get('svg') != new['svg']:
            changed_svg += 1
        i8['cards'][tid][5] = new
        stats['cards'] += 1
        stats['kw'] += len(kws)
        stats['lec'] += sum(1 for k in kws if k['src'] == 'lec')
        stats['subj'] += sum(1 for k in kws if k['src'] == 'subj')
        if len(samples) < 3:
            samples.append((tid, t['title'], kws))

    print('카드 %d · 키워드 %d · 본문 매칭 %d · 단원 보충 %d' % (stats['cards'], stats['kw'], stats['lec'], stats['subj']))
    print('바뀐 카드 %d / %d · SVG 교체 %d' % (changed_kw, len(order), changed_svg))
    for tid, title, kws in samples:
        print('\n[%s] %s' % (tid, title))
        for k in kws:
            print('  -', k['k'], '|', k['d'], '|', k['src'])

    if check:
        return 0

    meta = i8.setdefault('meta', {})
    meta['built'] = '2026-12-06'
    meta['keywords_polish'] = {
        'tool': 'tools_polish_keywords_1206.py',
        'glossary_terms': len(G),
        'matched': stats['lec'],
        'subject_fallback': stats['subj'],
        'note': '카드 6 한 줄 뜻을 정리된 정의로 교체, 낱말 조각 키워드 제거',
    }
    meta['sha'] = b8.card_digest(i8) if hasattr(b8, 'card_digest') else meta.get('sha')
    json.dump(i8, open(I8, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('\n저장:', I8, os.path.getsize(I8), 'bytes')
    return 0


if __name__ == '__main__':
    sys.exit(main())
