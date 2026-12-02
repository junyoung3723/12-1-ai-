#!/usr/bin/env python3
"""2026-12-02 BAZE 자료 반영 (pickle-hanbyeol)

`reports/study-records-1019-1201.json`(10/19~12/01 전수 수집)의 BAZE 회의록 중
이미 수록된 전사본과 **날짜·교시·과목이 일치하는 것만** origins.json 에 붙인다.
전사본 본문은 raw.json 에 이미 들어 있으므로 새로 만들지 않는다(중복·창작 방지).

- 추가: t1117p7 ← 회의록 bf5cec22 (11/17 7교시 보강 미적분)
        t1116p3 ← 회의록 d8f966ac (11/16 3교시 보강 정치)  ※ 두 번째 원본
        tbaze1126mat ← 회의록 adcfb709 (11/26 7교시 미적분)  ※ 두 번째 원본
- 정정: t1126p1(11/26 1교시 정치)에 붙어 있던 f1495547 은
        회의록 자체 날짜가 2026-11-30 10:53 인 11/30 3교시 정치 회의록이다.
        (downloads/사법부의 구성·권한과 공정한 재판.md 머리말) → 잘못된 연결을 떼고
        h20261130p3pol 에만 남긴다.

사용: python3 tools_apply_baze_1202.py    (여러 번 실행해도 결과가 같다)
"""
import json, os

ROOT = os.path.dirname(os.path.abspath(__file__))
P = os.path.join(ROOT, 'data', 'origins.json')
org = json.load(open(P, encoding='utf-8'))
S = org['sessions']

BAZE = 'https://app.baze.co/dashboard/meeting-notes/'


def add(tid, mid, title, note, ev):
    s = S.setdefault(tid, {'status': 'missing', 'perplexity': [], 'baze': [], 'evidence': []})
    s.setdefault('baze', [])
    if any(b.get('url', '').endswith(mid) for b in s['baze']):
        return False
    s['baze'].append({'url': BAZE + mid, 'label': '베이즈 회의록', 'title': title})
    s.setdefault('evidence', [])
    for e in ev:
        if e not in s['evidence']:
            s['evidence'].append(e)
    if note:
        s['note'] = note
    return True


changed = []

# 1) 11/17 7교시 미적분 — BAZE 회의록 (정적분 계산·구간·부호)
if add('t1117p7', 'bf5cec22-e980-4316-9e80-75dbe4778627', '정적분 계산과 구간·부호 처리 수업',
       '퍼플렉시티 수업노트 + 베이즈 회의록(11/17 7교시 보강) 두 원본',
       ['reports/study-records-1019-1201.json · BAZE 회의록 bf5cec22 (2026-12-02 확인)']):
    changed.append('t1117p7 += bf5cec22')

# 2) 11/16 3교시 정치 — BAZE 회의록 (국회의 구성·권한과 권력 분립)
if add('t1116p3', 'd8f966ac-2f9d-4d48-96ea-774184b175c0', '국회의 구성·권한과 권력 분립 수업',
       '퍼플렉시티 수업노트 + 베이즈 회의록(11/16 3교시 보강) 두 원본',
       ['reports/study-records-1019-1201.json · BAZE 회의록 d8f966ac (2026-12-02 확인)']):
    changed.append('t1116p3 += d8f966ac')

# 3) 11/26 7교시 미적분 — BAZE 회의록 (본문이 수록된 회의록과 같은 제목)
if add('tbaze1126mat', 'adcfb709-087b-4e34-9e14-c44eaef5c7c6', '속도 그래프와 정적분으로 위치·이동 거리 구하기',
       '베이즈 대화(프로젝트 29826) + 베이즈 회의록(10,317자) 두 원본 — 퍼플렉시티 링크는 미확보',
       ['reports/study-records-1019-1201.json · BAZE 회의록 adcfb709 (2026-12-02 확인)',
        'downloads/속도 그래프와 정적분으로 위치·이동 거리 구하기.md (회의록 날짜 2026-11-26 15:45)']):
    changed.append('tbaze1126mat += adcfb709')

# 4) 정정 — 11/26 1교시 정치에 잘못 붙은 11/30 회의록 링크 제거
s = S.get('t1126p1')
if s:
    bad = [b for b in s.get('baze', []) if b.get('url', '').endswith('f1495547-437b-4e06-901b-75085dc75bc1')]
    if bad:
        s['baze'] = [b for b in s.get('baze', []) if not b.get('url', '').endswith('f1495547-437b-4e06-901b-75085dc75bc1')]
        s['note'] = ('[정정 2026-12-02] 붙어 있던 베이즈 회의록 f1495547 은 회의록 머리말 날짜가 '
                     '2026-11-30 10:53 인 11/30 3교시 정치(사법부) 회의록이어서 11/26 1교시에서 떼어 냈습니다. '
                     '이 회차는 퍼플렉시티 세션 정리본만 남아 있어 원본 세션 링크가 없습니다.')
        s.setdefault('evidence', []).append('downloads/사법부의 구성·권한과 공정한 재판.md — 날짜: 2026년 11월 30일 오전 10:53')
        changed.append('t1126p1 -= f1495547(11/30 회의록)')

# 5) 상태 재계산
for k, v in S.items():
    p, b = len(v.get('perplexity') or []), len(v.get('baze') or [])
    v['status'] = 'linked' if (p and b) else ('partial' if (p or b) else 'missing')

# 6) 상태 정의를 앱 배지 규칙과 일치시킨다(예전 값은 일괄 'linked'로 남아 실제와 달랐다)
org['meta']['schema']['status'] = ("linked = 퍼플렉시티+베이즈 원본이 모두 있음(앱 배지 '원본 연동') · "
                                   "partial = 한쪽만(앱 배지 '일부 연동') · missing = 원본 세션 링크 없음(본문만 제공)")
org['meta']['status_note'] = '2026-12-02 BAZE 반영 때 status를 실제 링크 수 기준으로 다시 계산했습니다(앱 배지와 동일 규칙).'

# 7) 남은 BAZE 후보 기록 (날짜가 표시 날짜뿐이라 자동 연결하지 않은 것)
org['meta']['baze_pass_2026_12_02'] = {
    'source': 'reports/study-records-1019-1201.json (BAZE 회의록 26건)',
    'applied': ['t1117p7 ← bf5cec22', 't1116p3 ← d8f966ac', 'tbaze1126mat ← adcfb709'],
    'corrected': ['t1126p1 에서 f1495547 제거(11/30 3교시 회의록)'],
    'unmatched_same_subject': [
        {'meeting': 'eecb1737-d478-464e-9de8-1527621fe957', 'listed': '11/12 4교시 영어Ⅱ',
         'why': '11/12 4교시 영어Ⅱ 전사본이 없음(회의록만 존재)'},
        {'meeting': '918d2cb6-39c0-48dc-9406-3393df37e56b', 'listed': '11/12 1교시 정치',
         'why': '11/12 1교시 정치 전사본이 없음'},
        {'meeting': 'ef40be1f-3a09-4331-ba00-36c3987f0203', 'listed': '11/09 7교시 독서와 작문',
         'why': '11/09 7교시 독서 전사본이 없음'},
        {'meeting': '72b62d0f-347a-48c8-b400-66d01dab7471', 'listed': '11/04 3교시 추정 독서와 작문',
         'why': 'BAZE 목록 날짜는 표시 날짜(실제 녹음일과 다를 수 있음) — 11/13 3교시 독서와 같은 주제라 확인 후 연결'},
        {'meeting': '5e3667ae-00c1-4c56-95ee-4091b46f90f2', 'listed': '11/27 영어Ⅱ',
         'why': '회의록이 처리 전(요약·스크립트 없음)'},
        {'meeting': 'aa4a8f1a-201f-43e1-8fb0-a29b8068cd93', 'listed': '11/03 미적분Ⅰ',
         'why': '11/03 미적분 전사본 없음'},
        {'meeting': '9beb6e70-433b-467f-97c0-cfad18338444', 'listed': '11/04 미적분Ⅰ',
         'why': '11/04 미적분 전사본 없음(1교시는 11/04 1교시 미적분으로 이미 수록 — 동일 회차 여부 확인 필요)'},
        {'meeting': 'b4ce6057-28bd-4461-b940-12087ee43228', 'listed': '11/05 미적분Ⅰ',
         'why': '11/05 수업 기록 없음'},
        {'meeting': 'e3c29ac0-2965-4e48-8069-b4567aaa18a5', 'listed': '11/30 1교시(옆반) 지구과학Ⅰ',
         'why': '응시 6과목 아님(옆반)'},
        {'meeting': 'a64ab059-9f79-4ac5-9d00-0a0ff8a76354', 'listed': '11/17 5교시 인간과 심리',
         'why': '응시 6과목 아님'},
    ],
    'note': '전사본이 이미 있는 회차는 본문을 다시 만들지 않고 링크·근거만 보강했습니다.',
}

json.dump(org, open(P, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('BAZE 반영:', len(changed), '건')
for c in changed:
    print(' -', c)

# 8) raw.json — BAZE 원본이 실제로 받쳐 주는 회차 색인(본문은 이미 transcripts[].body에 있음)
RP = os.path.join(ROOT, 'data', 'raw.json')
raw = json.load(open(RP, encoding='utf-8'))
idx = [
    {'transcript': 'h20261103bio', 'meeting': 'dee3b150-1ddb-4630-a406-369c44a5e4ee',
     'title': '감염성 질환과 면역 체계 수업', 'listed': '2026-11-03 11:48 생명과학',
     'file': 'downloads/감염성 질환과 면역 체계 수업.md', 'chars': 17303},
    {'transcript': 'tbaze1123pol', 'meeting': '0bbbb899-…', 'title': '11월 23일 월 3교시 정치: 국회의 권한과 예산 통제',
     'listed': '2026-11-23 3교시 정치', 'file': 'downloads/11월 23일 월 3교시 정치 국회의 권한과 예산 통제.md', 'chars': 64128},
    {'transcript': 'tbaze1126mat', 'meeting': 'adcfb709-087b-4e34-9e14-c44eaef5c7c6',
     'title': '속도 그래프와 정적분으로 위치·이동 거리 구하기', 'listed': '2026-11-26 15:45 7교시 미적분Ⅰ',
     'file': 'downloads/속도 그래프와 정적분으로 위치·이동 거리 구하기.md', 'chars': 13190},
    {'transcript': 'h20261130p3pol', 'meeting': 'f1495547-437b-4e06-901b-75085dc75bc1',
     'title': '사법부의 구성·권한과 공정한 재판', 'listed': '2026-11-30 10:53 3교시 정치',
     'file': 'downloads/사법부의 구성·권한과 공정한 재판.md', 'chars': 22188},
    {'transcript': 'h20261201p6bio', 'meeting': '1f74a35b-…', 'title': '동물 분류와 발생 특징 수업',
     'listed': '2026-12-01 14:34 6교시 생명과학', 'file': 'downloads/동물 분류와 발생 특징 수업.md', 'chars': 17052},
]
raw['baze'] = {'updated': '2026-12-02', 'source': 'BAZE A계정 회의록 (reports/study-records-1019-1201.json)',
               'note': '본문은 이미 transcripts[].body 에 들어 있어 새로 만들지 않았습니다. 회의록 UUID는 origins.json 의 baze 링크와 같습니다.',
               'sessions': idx}
json.dump(raw, open(RP, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('raw.json baze 색인:', len(idx), '건')
