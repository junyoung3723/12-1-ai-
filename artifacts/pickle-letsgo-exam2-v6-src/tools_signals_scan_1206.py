#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""112회차 전사본에서 '시험 신호' 후보 문장을 뽑는다 (v106).

- 기존 comments.json 235건과 겹치는 문장(8자 shingle 겹침)은 버린다.
- 후보를 과목·회차·점수와 함께 JSON으로 남기고, 상위 N개를 사람이 읽기 좋게 출력한다.

사용: python3 tools_signals_scan_1206.py --top 150
출력: data/signal_candidates.json
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
RAW = json.load(open(os.path.join(ROOT, 'data', 'raw.json'), encoding='utf-8'))
CM = json.load(open(os.path.join(ROOT, 'data', 'comments.json'), encoding='utf-8'))
OUT = os.path.join(ROOT, 'data', 'signal_candidates.json')

KW = {
    'exam': ['시험에', '시험 문제', '출제', '문항', '모의고사', '시험지', '낸다', '나온다', '나올', '문제로', '시험 범위', '시험범위', '객관식', '단답'],
    'scope': ['안 낸다', '안 나온', '안 나와', '제외', '빼고', '빠진다', '여기까지', '까지다', '범위가', '쪽까지', '안 들어'],
    'key': ['중요', '별표', '밑줄', '외워', '외우', '꼭', '핵심', '서술형', '함정', '헷갈', '실수', '감점', '반드시', '기억', '암기'],
    'task': ['과제', '수행', '제출', '조별', '발표', '평가'],
}
NEG = ['그런데', '근데', '자,', '어,', '음,', '봐요', '보세요']


def shingles(s, n=8):
    s = re.sub(r'[^가-힣A-Za-z0-9]', '', s)
    return {s[i:i + n] for i in range(max(0, len(s) - n + 1))}


EXIST = []
for c in CM['comments']:
    EXIST.append((shingles(c.get('quote', '') + c.get('clean', '')), c['id']))

sent_re = re.compile(r'(?<=[.!?])\s+|\n')
ANNO = re.compile(r'\*\*|\[|\]|정리한 것|라고 말했|교사는|교안은|출처|^\s*-|\|')


def split_sent(body):
    out = []
    for para in body.split('\n'):
        for s in re.split(r'(?<=[.!?])\s+', para):
            s = s.strip()
            if 12 <= len(s) <= 200 and not ANNO.search(s):
                out.append(s)
    return out


def score(s):
    sc = 0
    hits = []
    for k, words in KW.items():
        for w in words:
            if w in s:
                sc += 3 if k in ('exam', 'scope') else 2
                hits.append((k, w))
    if s.endswith('?'):
        sc -= 3
    if len(s) > 130:
        sc -= 1
    return sc, hits


def main():
    top = int(sys.argv[sys.argv.index('--top') + 1]) if '--top' in sys.argv else 150
    cands = []
    for t in RAW['transcripts']:
        for s in split_sent(t['body']):
            sc, hits = score(s)
            if sc < 3:
                continue
            sh = shingles(s)
            dup = False
            for esh, cid in EXIST:
                if len(sh & esh) >= 4:
                    dup = True
                    break
            if dup:
                continue
            cands.append({'lec': t['id'], 'subj': t['subject'], 'date': t['date'], 'p': t['period'],
                          'title': t['title'], 'quote': s, 'score': sc,
                          'hits': sorted({k for k, _ in hits})})
    # 회차당 최대 3개, 점수순
    per = {}
    out = []
    for c in sorted(cands, key=lambda x: -x['score']):
        n = per.get(c['lec'], 0)
        if n >= 5:
            continue
        per[c['lec']] = n + 1
        out.append(c)
    json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('candidates', len(out), '→', OUT)
    for i, c in enumerate(out[:top]):
        print('%3d %-10s %s p%d %-22s | %s' % (i + 1, c['subj'], c['date'][5:], c['p'], c['lec'], c['quote'][:110]))


if __name__ == '__main__':
    main()
