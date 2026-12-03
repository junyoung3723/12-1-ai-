# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-05 · 후보 문장 + 앞뒤 문맥 출력(검토용)."""
import json, os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
raw = json.load(open(os.path.join(ROOT, 'data', 'raw.json'), encoding='utf-8'))
ORDER = ['독서와작문', '물리학Ⅰ', '정치', '영어Ⅱ', '생명과학', '미적분Ⅰ', '법과사회']
old = json.load(open(os.path.join(ROOT, 'data', 'comments.json'), encoding='utf-8'))['comments']
oldq = [c['quote'][:30] for c in old]

EXAM = re.compile(r'시험|출제|문항|문제')
DIRECT = re.compile(r'낸다|내요|낼 거|내겠|냅니다|나옵니다|나와요|나온다|출제|범위|쪽이|페이지|문항')
MARK = re.compile(r'밑줄|별표|외우|외워|암기|학습지|감점|써 놓|표시해|체크')
NOISE = re.compile(r'수능|토익|세무사|모의고사|인터뷰|뉴스|기사|수석|점수대|AI 안경|정리한 것입니다|시험 대비용으로')
BADLINE = re.compile(r'(\{|https?://|```|^###|^\*\*|Speaker|^\[)')
SPLIT = re.compile(r'(?<=[.?!])\s+|\n+')


def clean(s):
    s = s.strip()
    s = re.sub(r'^[-*>\s]+', '', s)
    s = re.sub(r'^\*{0,2}Speaker\s*\d+\*{0,2}\s*', '', s)
    s = re.sub(r'^\[\d{1,3}:\d{2}(?::\d{2})?\]\s*', '', s)
    return re.sub(r'\s+', ' ', s)


def main():
    subj = sys.argv[1]
    per = int(sys.argv[2]) if len(sys.argv) > 2 else 20
    want = sys.argv[3].split(',') if len(sys.argv) > 3 else None
    rows = []
    for t in raw['transcripts']:
        if t['subject'] != subj or '앱 본문 전재' in t['title'] or len(t['body']) < 800:
            continue
        if want and t['id'] not in want:
            continue
        sents = [clean(s) for s in SPLIT.split(t['body'].replace('\r', ''))]
        for i, s in enumerate(sents):
            if not (20 <= len(s) <= 230) or BADLINE.search(s) or NOISE.search(s):
                continue
            if not (EXAM.search(s) and DIRECT.search(s)) and not (MARK.search(s) and re.search(r'하세요|쳐|봐요|놔요|둘|합시다|되죠|돼요|하죠', s)):
                continue
            score = 0
            if re.search(r'시험|출제', s): score += 3
            if re.search(r'범위|문항|쪽|페이지', s): score += 2
            if re.search(r'밑줄|별표|외우|암기|학습지', s): score += 2
            if re.search(r'감점|틀리|실수', s): score += 1
            if re.search(r'반드시|꼭|다 외|중요', s): score += 1
            dup = 'OLD' if any(q and q in s for q in oldq) else ''
            rows.append((score, t, i, sents, s, dup))
    rows.sort(key=lambda x: -x[0])
    keep = rows[:per]
    for score, t, i, sents, s, dup in keep:
        print(f"\n[{dup:3}{score:2}] {t['id']} {t['date']} {t['period']}교시")
        for j in (i - 1, i, i + 1):
            if 0 <= j < len(sents):
                print(('  > ' if j == i else '    ') + sents[j][:230])


if __name__ == '__main__':
    main()
