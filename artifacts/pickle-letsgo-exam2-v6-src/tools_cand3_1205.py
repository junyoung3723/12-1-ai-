# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-05 · 후보 v3 — 신호 확장(과제·학습지·지시·쪽수·수행평가 포함)."""
import json, os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
raw = json.load(open(os.path.join(ROOT, 'data', 'raw.json'), encoding='utf-8'))
old = json.load(open(os.path.join(ROOT, 'data', 'comments.json'), encoding='utf-8'))['comments']
oldq = [c['quote'][:24] for c in old]

EXAM = re.compile(r'시험|출제|문항|문제로|문제에|문제가|문제는|문제를')
SCOPE = re.compile(r'안 낸|안 내|안 나|빼고|빼라|제외|범위 아|범위가 아니|여기까지|안 들어|넘어가')
MARK = re.compile(r'밑줄|별표|외우|외워|암기|학습지|프린트|유인물|써 놓|표시|체크|써 두')
TASK = re.compile(r'과제|숙제|발표|수행|평가|서술형|보고서|준비물|가져오|제출|다음 시간')
PAGE = re.compile(r'\d+\s*쪽|쪽이|페이지|단원|범위')
IMPORT = re.compile(r'중요|핵심|포인트|반드시|꼭|주의|조심|감점|틀리|실수|함정')
DIRECT = re.compile(r'하세요|하죠|하시죠|쳐|봐요|놔요|둘|합시다|되죠|돼요|거예요|겁니다|낸다|내요|나와요|나옵니다|나온다')
NOISE = re.compile(r'수능|토익|세무사|인터뷰|뉴스|기사|수석|점수대|AI 안경|정리한 것입니다|시험 대비용으로|앱은|문제 생성기|화자|전사')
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
    per = int(sys.argv[2]) if len(sys.argv) > 2 else 30
    rows = []
    for t in raw['transcripts']:
        if t['subject'] != subj or '앱 본문 전재' in t['title'] or len(t['body']) < 800:
            continue
        sents = [clean(s) for s in SPLIT.split(t['body'].replace('\r', ''))]
        for i, s in enumerate(sents):
            if not (20 <= len(s) <= 220) or BADLINE.search(s) or NOISE.search(s):
                continue
            if not DIRECT.search(s):
                continue
            n = len([1 for p in (EXAM, MARK, TASK, PAGE, IMPORT) if p.search(s)])
            if n == 0:
                continue
            if EXAM.search(s) and n == 1 and not IMPORT.search(s) and not SCOPE.search(s):
                # 시험 얘기만 있고 지시·강조가 없는 문장은 약하다
                pass
            score = n * 2
            if EXAM.search(s): score += 3
            if SCOPE.search(s): score += 3
            if MARK.search(s): score += 3
            if TASK.search(s): score += 2
            if PAGE.search(s): score += 1
            if IMPORT.search(s): score += 2
            if re.search(r'시험|출제|범위|밑줄|별표|외우|암기|과제|숙제|수행|서술형|학습지', s): score += 1
            dup = 'OLD' if any(q and q in s for q in oldq) else ''
            rows.append((score, t, i, sents, s, dup))
    rows.sort(key=lambda x: -x[0])
    for score, t, i, sents, s, dup in rows[:per]:
        print(f"\n[{dup:3}{score:2}] {t['id']} {t['date']} {t['period']}교시")
        for j in (i - 1, i, i + 1):
            if 0 <= j < len(sents):
                print(('  > ' if j == i else '    ') + sents[j][:220])


if __name__ == '__main__':
    main()
