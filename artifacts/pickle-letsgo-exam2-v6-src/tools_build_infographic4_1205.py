#!/usr/bin/env python3
"""4단 인포그래픽 데이터 조립·검증 — data/info4/{과목}.json → data/infographics4.json

규격(plan.md):
  카드1 concept : title '개념 정의 및 핵심 심볼', content(정의+관계구조+심볼 묘사)
  카드2 process : title '3단계 인과 메커니즘 흐름도', steps[3]
  카드3 matrix  : title '시험 출제 4분면 매트릭스', quadrants{Q1..Q4}
  카드4 trap_check : title '함정 방지 체크리스트 & 꿀팁', traps[>=2]
"""
import json, os, sys, glob, hashlib

ROOT = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(ROOT, 'data')
SRC = os.path.join(D, 'info4')
OUT = os.path.join(D, 'infographics4.json')
TITLES = ['개념 정의 및 핵심 심볼', '3단계 인과 메커니즘 흐름도', '시험 출제 4분면 매트릭스', '함정 방지 체크리스트 & 꿀팁']
TYPES = ['concept', 'process', 'matrix', 'trap_check']


def main():
    raw = json.load(open(os.path.join(D, 'raw.json'), encoding='utf-8'))
    lecs = raw['transcripts']
    ids = [t['id'] for t in lecs]
    subj = {t['id']: t['subject'] for t in lecs}
    meta = {t['id']: {'subject': t['subject'], 'date': t['date'], 'period': t['period'], 'title': t['title']} for t in lecs}

    cards = {}
    errs = []
    for f in sorted(glob.glob(os.path.join(SRC, '*.json'))):
        d = json.load(open(f, encoding='utf-8'))
        for k, v in d.items():
            if k in cards:
                errs.append('중복 회차: %s (%s)' % (k, f))
            cards[k] = v

    missing = [i for i in ids if i not in cards]
    extra = [k for k in cards if k not in ids]
    if missing:
        errs.append('누락 회차 %d: %s' % (len(missing), missing))
    if extra:
        errs.append('대상 밖 회차 %d: %s' % (len(extra), extra))

    seen = {}
    for k in ids:
        if k not in cards:
            continue
        cs = cards[k]
        if len(cs) != 4:
            errs.append('%s: 카드 %d장' % (k, len(cs)))
            continue
        for i, c in enumerate(cs):
            if c.get('card_no') != i + 1:
                errs.append('%s: card_no %s (기대 %d)' % (k, c.get('card_no'), i + 1))
            if c.get('type') != TYPES[i]:
                errs.append('%s: type %s (기대 %s)' % (k, c.get('type'), TYPES[i]))
            if c.get('title') != TITLES[i]:
                errs.append('%s: title %r (기대 %r)' % (k, c.get('title'), TITLES[i]))
            body = json.dumps(c, ensure_ascii=False, sort_keys=True)
            if body in seen:
                errs.append('%s: 카드 %d가 %s와 완전히 동일(복붙)' % (k, i + 1, seen[body]))
            seen[body] = k
            if i == 0:
                if len(c.get('content', '')) < 80:
                    errs.append('%s: content 짧음(%d자)' % (k, len(c.get('content', ''))))
                if not c.get('symbol'):
                    errs.append('%s: symbol 없음' % k)
            elif i == 1:
                st = c.get('steps') or []
                if len(st) != 3:
                    errs.append('%s: steps %d개' % (k, len(st)))
                for j, s in enumerate(st):
                    if not s.startswith('Step %d:' % (j + 1)):
                        errs.append('%s: steps[%d] 접두사' % (k, j))
                    if len(s) < 20:
                        errs.append('%s: steps[%d] 짧음' % (k, j))
            elif i == 2:
                q = c.get('quadrants') or {}
                if sorted(q) != ['Q1', 'Q2', 'Q3', 'Q4']:
                    errs.append('%s: quadrants 키 %s' % (k, sorted(q)))
                for qk, qv in q.items():
                    if len(qv) < 15:
                        errs.append('%s: %s 짧음' % (k, qk))
                if len(set(q.values())) < 4:
                    errs.append('%s: quadrants 중복 문구' % k)
            else:
                tr = c.get('traps') or []
                if len(tr) < 2:
                    errs.append('%s: traps %d개' % (k, len(tr)))
                if tr and not tr[0].startswith('⚠️'):
                    errs.append('%s: 첫 함정에 ⚠️ 없음' % k)
                if not any(x.startswith('💡') for x in tr):
                    errs.append('%s: 💡 꿀팁 없음' % k)

    n_cards = sum(len(v) for v in cards.values())
    print('회차 %d / 카드 %d장 / 오류 %d' % (len(cards), n_cards, len(errs)))
    for e in errs[:40]:
        print(' -', e)
    if errs or '--check' in sys.argv:
        return 1 if errs else 0

    out = {
        'meta': {
            'title': '105회차 4단 인포그래픽 — 개념·메커니즘·출제 4분면·함정 체크',
            'author': 'pickle-letsgo (@letsgo)',
            'built': '2026-12-05',
            'source': '전사본 105회차 · AI 해설 105 · 선생님 코멘트 200건 기반 집필',
            'lectures': len(cards),
            'cards': n_cards,
            'per_lecture': 4,
            'sha': hashlib.sha256(json.dumps(cards, ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:12],
        },
        'subjects': {k: sum(1 for i in cards if subj[i] == k) for k in sorted(set(subj.values()))},
        'order': ids,
        'lectures': meta,
        'cards': {k: cards[k] for k in ids if k in cards},
    }
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('wrote', os.path.relpath(OUT, ROOT), os.path.getsize(OUT), 'bytes', out['meta']['sha'])
    return 0


if __name__ == '__main__':
    sys.exit(main())
