# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-04 · origins.json / courses.json 갱신 (11/24 원음 3건 + 12/01 영어 병합)

- bz1201eng: 베이즈 회의록 + 퍼플렉시티 전사 두 링크를 한 회차(병합) 아래로 모은다 → status 'linked'
- m1124p1calc / m1124p2pol / tr1124p3: 기기 녹음 원음이라 세션 링크 없음 → status 'missing'
  (tr1124p3은 기존 링크 없음 상태 그대로, 본문만 원음 전문으로 보강)
- courses.json: 새 회차 2건을 단원에 넣는다(미적분 정적분과 넓이 / 정치 행정부).
  독서 11/24는 kor-c4(주제 통합)에 이미 자리가 없다 → 새 단원은 만들지 않고 '주제 통합' 단원에 넣는다.
"""
import json, os

ROOT = os.path.dirname(os.path.abspath(__file__))
P_ORIG = os.path.join(ROOT, 'data', 'origins.json')
P_COURSE = os.path.join(ROOT, 'data', 'courses.json')

o = json.load(open(P_ORIG, encoding='utf-8'))
S = o['sessions']

px = S['t1201p4']['perplexity'][0]
bz = S['bz1201eng']['baze'][0]
S['bz1201eng'] = {
    'status': 'linked',
    'perplexity': [px],
    'baze': [bz],
    'note': '같은 수업(12/01 4교시)을 잡은 두 녹음을 한 회차로 병합했습니다. 본문은 음성 인식이 깨끗한 베이즈 회의록 기준이고, 퍼플렉시티 전사는 원본 링크와 대조용으로 함께 둡니다.',
    'evidence': ['BAZE 회의록 Markdown 내보내기', '퍼플렉시티 데이터 내보내기 2026-12-02', 'tools_add_1124_1204.py(병합)'],
}
S.pop('t1201p4', None)

for lid, note in [
    ('m1124p1calc', '기기 녹음 원음(삼성 녹음기 STT)만 확보 — 퍼플렉시티·베이즈 세션 링크 없음'),
    ('m1124p2pol', '기기 녹음 원음(삼성 녹음기 STT)만 확보 — 퍼플렉시티·베이즈 세션 링크 없음'),
    ('tr1124p3', '본문을 기기 녹음 원음(삼성 녹음기 STT)으로 보강 — 세션 링크는 여전히 없음'),
]:
    prev = S.get(lid, {})
    S[lid] = {
        'status': 'missing',
        'perplexity': prev.get('perplexity', []),
        'baze': prev.get('baze', []),
        'note': note,
        'evidence': ['기기 녹음 2026-12-04 업로드(원음 전사)'],
    }
o['meta']['updated'] = '2026-12-04'
o['meta']['add_1124_1204'] = {
    'date': '2026-11-24',
    'how_determined': '두 m4a tkhd 생성 시각 차 3,540초(59분) → 연속 두 교시(수학→정치). 2-2 시간표가 1 미적분Ⅰ·2 정치·3 독서이고, 기존 tr1124p3 요약이 11/24 3교시 주제 통합적 읽기 수업임을 남기고 있어 1·2·3교시로 특정.',
    'files': ['1 수학-95f8de….m4a (47.7분)', '1 수학_original….txt', '2정치-8ff853….m4a (46.5분)', '2정치_original….txt', '3독서_original….txt'],
}
json.dump(o, open(P_ORIG, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

c = json.load(open(P_COURSE, encoding='utf-8'))
for co in c['courses']:
    if co['subj'] == '미적분Ⅰ':
        for ch in co['chapters']:
            if ch['id'] == 'calc-c2' and 'm1124p1calc' not in ch['lectures']:
                ch['lectures'].insert(0, 'm1124p1calc')
    if co['subj'] == '정치':
        new = {'id': 'pol-c3', 'unit': 'Ⅲ. 민주 국가의 정부 형태',
               'title': '행정부 — 대통령의 지위·권한과 국무회의', 'lectures': ['m1124p2pol']}
        if not any(ch['id'] == 'pol-c3' for ch in co['chapters']):
            co['chapters'].append(new)
    if co['subj'] == '독서와작문':
        for ch in co['chapters']:
            if ch['id'] == 'kor-c4' and 'tr1124p3' not in ch['lectures']:
                ch['lectures'].insert(0, 'tr1124p3')
json.dump(c, open(P_COURSE, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('origins sessions', len(S), '| courses updated')
for co in c['courses']:
    print(co['subj'], [(ch['id'], ch['lectures']) for ch in co['chapters']])
