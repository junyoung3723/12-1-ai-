# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-05 · 과목별 전수 스윕 — 신호 키워드가 든 문장 전체 출력.

사용: python3 tools_sweep_1205.py <과목> [최대문장수] [--ids id1,id2]
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
raw = json.load(open(os.path.join(ROOT, 'data', 'raw.json'), encoding='utf-8'))
SIG = re.compile(r'시험|출제|문항|범위|밑줄|별표|외우|외워|암기|감점|학습지|프린트|서술형|수행평가|과제|숙제|\d+\s*쪽')
SPLIT = re.compile(r'(?<=[.?!])\s+|\n+')
BAD = re.compile(r'(\{|https?://|```|^###|^\*\*|Speaker|^\[|\|)')


def clean(s):
    s = s.strip()
    s = re.sub(r'^[-*>\s]+', '', s)
    s = re.sub(r'^\*{0,2}Speaker\s*\d+\*{0,2}\s*', '', s)
    s = re.sub(r'^\[\d{1,3}:\d{2}(?::\d{2})?\]\s*', '', s)
    return re.sub(r'\s+', ' ', s)


def main():
    subj = sys.argv[1]
    cap = int(sys.argv[2]) if len(sys.argv) > 2 and not sys.argv[2].startswith('--') else 10 ** 9
    only = None
    for a in sys.argv[2:]:
        if a.startswith('--ids='):
            only = set(a[6:].split(','))
    n = 0
    for t in raw['transcripts']:
        if t['subject'] != subj or '앱 본문 전재' in t['title'] or len(t['body']) < 800:
            continue
        if only and t['id'] not in only:
            continue
        sents = [clean(s) for s in SPLIT.split(t['body'].replace('\r', ''))]
        picked = []
        for i, s in enumerate(sents):
            if 20 <= len(s) <= 200 and SIG.search(s) and not BAD.search(s):
                picked.append((i, s))
        if not picked:
            continue
        print(f"\n=== {t['id']} | {t['date']} {t['period']}교시 | {t['title'][:46]} | {len(t['body'])}자 | {len(picked)}문장")
        for i, s in picked:
            if n >= cap:
                return
            n += 1
            print(f"  {i:4} {s}")


if __name__ == '__main__':
    main()
