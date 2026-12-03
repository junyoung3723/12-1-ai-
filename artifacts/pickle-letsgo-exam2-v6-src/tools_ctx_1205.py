# -*- coding: utf-8 -*-
"""지정 (회차, 문자열)의 앞뒤 문맥을 보여 준다 — 인용·정제 작성 검토용."""
import json, os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
raw = json.load(open(os.path.join(ROOT, 'data', 'raw.json'), encoding='utf-8'))
T = {t['id']: t for t in raw['transcripts']}
SPLIT = re.compile(r'(?<=[.?!])\s+|\n+')


def clean(s):
    s = s.strip()
    s = re.sub(r'^[-*>\s]+', '', s)
    s = re.sub(r'^\*{0,2}Speaker\s*\d+\*{0,2}\s*', '', s)
    s = re.sub(r'^\[\d{1,3}:\d{2}(?::\d{2})?\]\s*', '', s)
    return re.sub(r'\s+', ' ', s)


def main():
    pairs = []
    for line in open(sys.argv[1], encoding='utf-8'):
        line = line.strip()
        if not line or line.startswith('#'):
            continue
        lec, find = line.split('\t')
        pairs.append((lec, find))
    for lec, find in pairs:
        t = T.get(lec)
        if not t:
            print(f'\n!! {lec} 없음')
            continue
        sents = [clean(s) for s in SPLIT.split(t['body'].replace('\r', ''))]
        hit = [i for i, s in enumerate(sents) if find in s]
        print(f'\n== {lec} | {t["date"]} {t["period"]}교시 | hits={len(hit)}')
        for i in hit[:2]:
            for j in range(max(0, i - 2), min(len(sents), i + 3)):
                print(('  > ' if j == i else '    ') + sents[j][:240])


if __name__ == '__main__':
    main()
