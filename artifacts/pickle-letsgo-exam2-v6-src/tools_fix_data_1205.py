#!/usr/bin/env python3
"""2026-12-05 데이터 정정 — 유령 세션 키 제거 · 과목 오분류 정정 · 과잉 마스킹 복원.

- origins.json: 전사본이 없는 m1123p9calc · m1201p3calc1 제거
- raw.json h20261021p1phys: 물리학Ⅰ → 독서와작문(환경 독서 에세이), 교시 미상(0), 제목 정정
- law1117p2: '대통령이 ○○한다' → '지명한다' (헌법재판관 지명·임명 함정 문장)
- m1130p4phys: '브루-○○이파' → '드브로이파' (물질파)
- apps97.json 해당 학습앱 메타·표지도 같은 정정 반영
"""
import json, os, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(ROOT, 'data')
def load(n): return json.load(open(os.path.join(D, n), encoding='utf-8'))
def save(n, obj):
    with open(os.path.join(D, n), 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))

# 1) 유령 세션 키
orig = load('origins.json')
ghosts = [k for k in ('m1123p9calc', 'm1201p3calc1') if k in orig['sessions']]
for k in ghosts:
    del orig['sessions'][k]
orig['meta']['updated'] = '2026-12-05'
orig['meta']['ghost_note'] = '2026-12-05: 전사본 없는 세션 키(m1123p9calc·m1201p3calc1) 제거. 원음 전사는 artifacts/manus-q-audio-transcripts-2026-12-03/에만 보관.'
save('origins.json', orig)
print('ghost origins removed:', ghosts)

# 2) 과목 오분류 정정
raw = load('raw.json')
T = {t['id']: t for t in raw['transcripts']}
t = T['h20261021p1phys']
before = (t['subject'], t['period'], t['title'])
t['subject'] = '독서와작문'
t['period'] = '0'
t['title'] = '환경 독서 에세이 「컵라면 하나에 담긴 세상」 — 원 기록 과목·교시 오기 정정'
t['source'] = (t.get('source') or '') + ' · 2026-12-05 과목 정정'
print('reclassified:', before, '->', (t['subject'], t['period'], t['title']))

# 3) 과잉 마스킹 복원
b = T['law1117p2']['body']
n1 = b.count('대통령이 ○○한다'); b = b.replace('대통령이 ○○한다', '대통령이 지명한다')
n2 = b.count('○○하고 임명'); b = b.replace('○○하고 임명', '지명하고 임명')
n3 = b.count('○○ 해서 올리면'); b = b.replace('○○ 해서 올리면', '지명해서 올리면')
T['law1117p2']['body'] = b
print('law1117p2 restored:', n1, n2, n3)

b = T['m1130p4phys']['body']
n4 = b.count('브루-○○이파'); b = b.replace('브루-○○이파', '드브로이파')
n5 = b.count('○○이 이름을 따서'); b = b.replace('○○이 이름을 따서', '드브로이 이름을 따서')
T['m1130p4phys']['body'] = b
print('m1130p4phys restored:', n4, n5)

t = T['law1117p2']; t['chars'] = len(t['body'])
save('raw.json', raw)

# 4) 학습앱 메타·표지
apps = load('apps97.json')
for a in apps:
    if a['lectid'] == 'h20261021p1phys':
        a['subject'] = '독서와작문'
        a['period'] = '0'
        a['name'] = '독서와작문 · 환경 독서 에세이 학습앱'
        h = a['html']
        h = h.replace('<span class="bdg">물리학Ⅰ</span>', '<span class="bdg">독서와작문</span>')
        h = h.replace('<span class="sub">2026-10-21 1교시 · 2,324자 전사</span>', '<span class="sub">2026-10-21 · 교시 미상 · 2,324자 전사</span>')
        h = h.replace('<div class="ti">물리학Ⅰ · 10/19 1교시 물리 기록 정리</div>', '<div class="ti">독서와작문 · 환경 독서 에세이 「컵라면 하나에 담긴 세상」</div>')
        a['html'] = h
print('app meta updated')
save('apps97.json', apps)

# 5) AI 해설 첫 문단을 정정된 상태에 맞춤
ai = load('ai_notes.json')
an = ai['h20261021p1phys']
an['line'] = '기록은 물리로 잡혀 있었지만 내용은 환경 독서 에세이 — 독서와작문 참고 자료로 정정했다.'
an['concept'] = ('이 회차는 원래 10/19 1교시 물리로 표시돼 있었지만, 전사본 내용은 『환경과 생태 쫌 아는 10대』 1장 '
                 '「내가 먹는 것이 세상이야」를 읽고 쓴 독서 에세이입니다. 컵라면 면을 튀기는 팜유를 얻으려고 열대우림을 '
                 '플랜테이션으로 바꾸면서 오랑우탄과 지역 주민의 삶터가 위협받는다는 내용이 중심입니다. 그래서 2026-12-05에 '
                 '과목을 독서와작문으로, 교시를 미상으로 정정했습니다.\n\n'
                 '내용은 독서와작문 6단원 통합 읽기와 이어집니다. ‘보이지 않는 연결’(소비–생산–노동–생태)과 ‘책임의 분배’'
                 '(소비자·기업·정부)는 10/21 환경 토론, 11/26 DMZ·인류세, 11/27 기후 대응 수업과 같은 논지입니다. '
                 '물리 복습에는 쓰지 말고, 국어 통합 읽기의 근거 자료로 쓰세요. 물리 10/19 1교시는 전기용량 도입'
                 '(h20261019p1phys)으로 잡으면 됩니다.')
ai['h20261021p1phys'] = an
save('ai_notes.json', ai)
print('ai note updated')
