#!/usr/bin/env python3
"""AI 선생님 해설 데이터 빌더 — data/ai/*.py → data/ai_notes.json

각 과목 파일은 NOTES = {강의ID: {line, concept, points, traps, memo}} 를 정의한다.
앱(build_v6.py)과 세션 페이지(build_sessions.py)가 같은 JSON을 읽는다.

사용:
  python3 build_ai_notes.py           # 병합 + 검사 + 쓰기
  python3 build_ai_notes.py --check   # 검사만
"""
import json, os, sys, glob, re

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
AI_DIR = os.path.join(ROOT, 'data', 'ai')
OUT = os.path.join(ROOT, 'data', 'ai_notes.json')
ORDER = ['독서와작문', '물리학Ⅰ', '정치', '영어Ⅱ', '생명과학', '미적분Ⅰ', '법과사회']
REQ = ('line', 'concept', 'points', 'traps', 'memo')


def collect():
    notes = {}
    for path in sorted(glob.glob(os.path.join(AI_DIR, '*.py'))):
        ns = {}
        src = open(path, encoding='utf-8').read()
        exec(compile(src, path, 'exec'), ns)
        for k, v in ns['NOTES'].items():
            if k in notes:
                raise SystemExit(f'중복 ID: {k} ({path})')
            notes[k] = v
    return notes


def main():
    raw = json.load(open(os.path.join(ROOT, 'data', 'raw.json'), encoding='utf-8'))
    T = {t['id']: t for t in raw['transcripts'] if t['subject'] in ORDER}
    notes = collect()

    missing = [i for i in T if i not in notes]
    extra = [i for i in notes if i not in T]
    bad = []
    for i, n in notes.items():
        for f in REQ:
            if not n.get(f):
                bad.append(f'{i}:{f}')
        if len([p for p in str(n.get('concept', '')).split('\n\n') if p.strip()]) < 2:
            bad.append(f'{i}:concept-paragraphs')

    sizes = [len(n['concept']) for n in notes.values()]
    chars = sum(len(n['concept']) + sum(len(x) for x in n['points']) +
                sum(len(x) for x in n['traps']) + sum(len(x) for x in n['memo']) for n in notes.values())
    print(f'해설 {len(notes)}개 / 강의 {len(T)}개 · 평균 개념 {sum(sizes) // max(1, len(sizes))}자 · 합계 {chars:,}자')
    if missing:
        print('MISSING(신규 회차 — 앱에서 "준비 중"으로 표시):', missing)
    if extra:
        print('EXTRA:', extra)
    if bad:
        print('BAD:', bad)
    if '--check' in sys.argv:
        return 1 if (extra or bad) else 0
    if extra or bad:
        raise SystemExit('데이터 검사 실패 — 먼저 고치세요.')
    if missing:
        print('NOTE: 신규 회차 해설은 다음 작업에서 채웁니다(앱은 준비 중으로 표시).')
    json.dump(notes, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('wrote', os.path.relpath(OUT, REPO), f'{os.path.getsize(OUT):,} bytes')
    return 0


if __name__ == '__main__':
    sys.exit(main())
