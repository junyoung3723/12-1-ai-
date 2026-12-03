# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-05 · 선생님 코멘트 후보 문장 추출 v2(검토용)."""
import json, os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
raw = json.load(open(os.path.join(ROOT, 'data', 'raw.json'), encoding='utf-8'))
ORDER = ['독서와작문', '물리학Ⅰ', '정치', '영어Ⅱ', '생명과학', '미적분Ⅰ', '법과사회']
old = json.load(open(os.path.join(ROOT, 'data', 'comments.json'), encoding='utf-8'))['comments']
oldq = [c['quote'][:36] for c in old]

STRONG = re.compile(r'(시험|출제|문항)')
TEACH = re.compile(r'(밑줄|별표|외우|외워|암기|범위|쪽|페이지|학습지|과제|숙제|서술형|평가|감점|문제로|문제에|문제가|문제는|문제를)')
VERBAL = re.compile(r'(요[.?!]?$|니다|죠|까[.?!]?$|세요|네요|거예요|겁니다|하세요|봐요|봅시다)')
BADLINE = re.compile(r'(\{|https?://|```|^###|^\*\*|Speaker|^\[)')
SPLIT = re.compile(r'(?<=[.?!])\s+|\n+')


def clean(s):
    s = s.strip()
    s = re.sub(r'^[-*>\s]+', '', s)
    s = re.sub(r'^\*{0,2}Speaker\s*\d+\*{0,2}\s*', '', s)
    s = re.sub(r'^\[\d{1,3}:\d{2}(?::\d{2})?\]\s*', '', s)
    return re.sub(r'\s+', ' ', s)


def main():
    subj_filter = sys.argv[1] if len(sys.argv) > 1 else None
    per = int(sys.argv[2]) if len(sys.argv) > 2 else 10
    minlen = int(sys.argv[3]) if len(sys.argv) > 3 else 20
    for t in raw['transcripts']:
        if t['subject'] not in ORDER:
            continue
        if subj_filter and t['subject'] != subj_filter:
            continue
        if '앱 본문 전재' in t['title'] or len(t['body']) < 800:
            continue
        body = t['body'].replace('\r', '')
        sents = [clean(s) for s in SPLIT.split(body)]
        cand, seen = [], set()
        for i, s in enumerate(sents):
            if not (minlen <= len(s) <= 240) or BADLINE.search(s):
                continue
            strong = bool(STRONG.search(s)) and bool(TEACH.search(s))
            if not (strong or (STRONG.search(s) and VERBAL.search(s))):
                continue
            if not VERBAL.search(s):
                continue
            key = s[:28]
            if key in seen:
                continue
            seen.add(key)
            score = 0
            if re.search(r'시험', s): score += 4
            if re.search(r'출제', s): score += 3
            if re.search(r'범위', s): score += 3
            if re.search(r'밑줄|별표', s): score += 3
            if re.search(r'외우|암기', s): score += 2
            if re.search(r'감점|실수|틀리', s): score += 2
            if re.search(r'쪽|페이지', s): score += 2
            if re.search(r'학습지|과제|숙제|서술형', s): score += 2
            if re.search(r'반드시|꼭|다 외|중요', s): score += 2
            dup = 'OLD' if any(q and q in s for q in oldq) else ''
            cand.append((score, i, dup, s))
        cand.sort(key=lambda x: (-x[0], x[1]))
        pick = cand[:per]
        pick.sort(key=lambda x: x[1])
        if not pick:
            continue
        print(f"\n### {t['id']} | {t['subject']} | {t['date']} {t['period']}교시 | {t['title'][:44]} | {len(t['body'])}자")
        for score, i, dup, s in pick:
            print(f"[{dup:3} {score:2}] {s}")


if __name__ == '__main__':
    main()
