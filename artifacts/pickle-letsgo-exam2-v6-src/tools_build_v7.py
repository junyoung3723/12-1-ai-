# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-03 · v7 데이터 조립기

- 총괄 담당 3과목 60문항(data/v7_authored.py) + 10분 치트시트 6과목
- 나머지 3과목(독서와작문·물리학Ⅰ·생명과학)은 기존 퀴즈 문항을 '예비 문항'으로 붙여
  pickle-hanbyeol·manus-q가 60문항을 합류시킬 수 있는 같은 구조를 미리 만들어 둔다.

출력: data/v7.json  (build_v6.py가 const V7로 싣는다)
"""
import json, os, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
INCLUDE = os.path.join(REPO, 'artifacts', 'pickle-hanbyeol-exam2-integrated-src', 'data')
OUT = os.path.join(ROOT, 'data', 'v7.json')

sys.path.insert(0, os.path.join(ROOT, 'data'))
from v7_authored import POL, ENG, CALC, LAW, CHEAT  # noqa: E402

ORDER = ['독서와작문', '물리학Ⅰ', '정치', '영어Ⅱ', '생명과학', '미적분Ⅰ', '법과사회']
FILES = {'독서와작문': 'kor.json', '물리학Ⅰ': 'phys.json', '생명과학': 'bio.json'}
EXAM = {'독서와작문': '12/07(월) 1교시', '물리학Ⅰ': '12/07(월) 2교시', '정치': '12/08(화) 2교시',
        '법과사회': '12/08(화) 2교시', '영어Ⅱ': '12/08(화) 3교시', '생명과학': '12/09(수) 1교시', '미적분Ⅰ': '12/09(수) 2교시'}

MINE = {'정치': POL, '영어Ⅱ': ENG, '미적분Ⅰ': CALC, '법과사회': LAW}


def balance_options(items, seed):
    """정답 위치를 ①~⑤에 고르게 분배한다(원본 해설은 그대로, 선지만 자리를 바꾼다)."""
    import random
    rnd = random.Random(seed)
    out = []
    for i, q in enumerate(items):
        q = dict(q)
        opts = list(q['opts'])
        target = i % 5
        a = q['a']
        if a != target:
            opts[a], opts[target] = opts[target], opts[a]
            q['opts'] = opts
            q['a'] = target
        out.append(q)
    # 순서를 한 번 섞어 과목 안에서 위치가 규칙적으로 보이지 않게 한다
    rnd.shuffle(out)
    for i, q in enumerate(out, 1):
        q['n'] = i
    return out


def seed(subj):
    """기존 퀴즈(객관식·OX·단답)를 '예비 개념 확인'으로 변환 — 시험 OMR에는 넣지 않는다."""
    p = os.path.join(INCLUDE, FILES[subj])
    d = json.load(open(p, encoding='utf-8'))
    out = []
    for i, q in enumerate(d.get('quiz', []), 1):
        out.append(dict(n=i, unit=q.get('unit', ''), type=q.get('type', 'mcq'), q=q['q'],
                        opts=q.get('opts', []), a=q.get('a'),
                        why=q.get('why', ''), trap=q.get('trap', ''), seed=True))
    return out


def main():
    check = '--check' in sys.argv
    subjects, items, prep = [], {}, {}
    for s in ORDER:
        if s in MINE:
            qs = balance_options(MINE[s], seed=hash(s) % 10000)
            for q in qs:
                q['seed'] = False
            ready, minutes = True, 25
            src = '총괄 pickle-letsgo 직접 작성 · 10/19~12/02 수업 전사본·AI 해설·범위표 근거'
        else:
            qs = seed(s)
            ready, minutes = False, 20
            src = '준비 중 — pickle-hanbyeol 60문항 합류 대기. 지금은 기존 퀴즈 기반 예비 개념 확인으로 연습'
        subjects.append(dict(subj=s, exam=EXAM[s], ready=ready,
                             count=len(qs) if ready else 0, prep=0 if ready else len(qs),
                             minutes=minutes, source=src,
                             units=sorted({q['unit'] for q in qs if q.get('unit')})))
        items[s] = qs if ready else []
        if not ready:
            prep[s] = qs

    data = {
        'meta': {
            'version': 'v7',
            'updated': '2026-12-03',
            'author': 'pickle-letsgo',
            'note': '실전 파이널 모의고사 — 5지선다 OMR, 자동 채점, 문항별 해설·함정 포인트. '
                    '정치·영어Ⅱ·미적분Ⅰ은 20문항씩 완성(60문항), 나머지 3과목은 기존 퀴즈 기반 예비 문항.',
            'readySubjects': [s for s in ORDER if s in MINE],
            'totalReady': sum(len(v) for v in MINE.values()),
        },
        'mock': {'subjects': subjects, 'items': items, 'prep': prep},
        'cheat': {
            'subjects': ORDER,
            'items': {s: dict(exam=CHEAT[s]['exam'], scope=CHEAT[s]['scope'],
                              secs=[{'t': t, 'rows': [list(r) for r in rows]} for t, rows in CHEAT[s]['secs']],
                              numbers=CHEAT[s].get('numbers', []), traps=CHEAT[s].get('traps', []))
                      for s in ORDER},
        },
    }
    print('subjects', [(x['subj'], x['count'], 'ready' if x['ready'] else 'seed') for x in subjects])
    print('total questions', sum(x['count'] for x in subjects), '| authored', sum(len(v) for v in MINE.values()))
    print('cheat subjects', len(data['cheat']['items']))
    if not check:
        json.dump(data, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print('wrote', os.path.relpath(OUT, REPO), round(os.path.getsize(OUT) / 1024, 1), 'KB')


if __name__ == '__main__':
    main()
