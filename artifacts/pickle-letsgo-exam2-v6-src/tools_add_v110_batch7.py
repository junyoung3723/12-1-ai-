# -*- coding: utf-8 -*-
"""[pickle-hanbyeol] 2026-12-07 · v110 — 12/06 업로드분 신규 7회차 + 11/04 생명과학 보완.

사용자 지시: “날짜 특정해도 좋고 못해도 좋으니 시험 범위 순서에 맞게 짜서 데이터에 추가,
중복 빼고는 다 추가하고 예전과 같은 작업해”, “보완만”, “앱에추가”.

하는 일
  1) raw.json            : 신규 7회차(영어Ⅱ 2 · 생명과학 2 · 정치 2 · 물리학Ⅰ 1) + 11/04 보완 본문
  2) ai_notes.json       : 신규 7회차 해설 + 11/04 해설 보강
  3) comments.json       : 전사본에서 뽑은 선생님 코멘트(인용 검증)
  4) origins.json        : 원본 세션 링크 없음(status=missing)
  5) courses.json        : 시험범위·단원 순서에 맞춰 편성
  6) infographics4/8     : 4단 4장 · 8단 8장(+그림 2장·캡션) 회차별 추가
  7) info8_split.json    : 새 회차 7개를 분산 맵에 등록(그림은 override로 크롬 웹에서 로드)
  8) 화면 표기           : 강의 수·3D 그림 수·릴리스 노트 갱신

내용 원본: /workspace/work/b7_eng.py · b7_bio.py · b7_pol.py · b7_phys.py · b7_patch.py
실행: python3 tools_add_v110_batch7.py
"""
import importlib.util
import json
import os
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
WORK = '/workspace/work'
ORDER = ['독서와작문', '물리학Ⅰ', '정치', '영어Ⅱ', '생명과학', '미적분Ⅰ', '법과사회']


def load_mod(name):
    spec = importlib.util.spec_from_file_location(name, os.path.join(WORK, name + '.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def load(name):
    return json.load(open(os.path.join(ROOT, 'data', name), encoding='utf-8'))


def dump(obj, name):
    json.dump(obj, open(os.path.join(ROOT, 'data', name), 'w', encoding='utf-8'),
              ensure_ascii=False, separators=(',', ':'))


LECS = []
for m in ('b7_eng', 'b7_bio', 'b7_pol', 'b7_phys'):
    LECS += load_mod(m).LECS
PATCH = load_mod('b7_patch')

assert len(LECS) == 7, len(LECS)
ids = [x['id'] for x in LECS]
assert len(set(ids)) == 7
assert len({(x['date'], x['period'], x['id']) for x in LECS}) == 7

# ---------------------------------------------------------------- 1) raw.json
raw = load('raw.json')
tr = raw['transcripts']
existing = {t['id'] for t in tr}
for lec in LECS:
    assert lec['id'] not in existing, '이미 있는 회차: ' + lec['id']
    assert lec['subject'] in ORDER, lec['subject']
    body = lec['body'].strip()
    assert len(body) > 1200, (lec['id'], len(body))
    pos = len(tr)
    for i, t in enumerate(tr):
        if (t['date'], t['period']) > (lec['date'], lec['period']):
            pos = i
            break
    tr.insert(pos, {'id': lec['id'], 'date': lec['date'], 'period': lec['period'],
                    'subject': lec['subject'], 'title': lec['title'],
                    'source': lec['source'], 'chars': len(body), 'body': body})

# 11/04 생명과학 — 기존 회차 유지 + 교정 본문 병합(‘보완만’)
pat = [t for t in tr if t['id'] == PATCH.ID]
assert len(pat) == 1, pat
pat = pat[0]
if PATCH.APPENDIX_TITLE not in pat['body']:
    pat['body'] = pat['body'].rstrip() + '\n\n' + PATCH.APPENDIX.strip()
    pat['chars'] = len(pat['body'])
    pat['source'] = pat.get('source', '') + ' · 2026-12-06 교정본 보완(보조 T·형질·기억세포·1·2차 면역) 병합'
    print('11/04 보완 본문 병합 →', pat['chars'], '자')
else:
    print('11/04 보완 본문 이미 병합됨')

chars = sum(len(t['body']) for t in tr if not t['id'].startswith('tapp'))
cov = raw.setdefault('coverage', {})
cov['lessons'] = len(tr)
cov['first'] = min(t['date'] for t in tr)
cov['last'] = max(t['date'] for t in tr)
cov['chars'] = chars
cov['note'] = ('chars = 앱 HTML 전재(tapp*) 제외 전사 본문 합계 — 2026-12-07 v110 신규 7회차'
               '(영어Ⅱ 2·생명과학 2·정치 2·물리학Ⅰ 1)와 11/04 생명과학 보완 반영')
mk = raw.setdefault('masking', {})
mk['added_2026_12_07_v110'] = [
    '신규 7회차는 수업 정리본·심화 보고서 기반으로 옮기며 급우 실명·호격을 두지 않았다.',
    '11/04 생명과학 보완은 면역 단원 설명만 병합하고 개인 일화는 넣지 않았다.',
]
dump(raw, 'raw.json')
print('transcripts', len(tr), '| chars', chars)

# ---------------------------------------------------------------- 2) ai_notes.json
ai = load('ai_notes.json')
for lec in LECS:
    assert lec['id'] not in ai, lec['id']
    ai[lec['id']] = lec['ai']
a = ai[PATCH.ID]
if AI_MARK := '방어 작용' not in a.get('concept', ''):
    a['concept'] = a.get('concept', '').rstrip() + PATCH.AI_CONCEPT_ADD
    a['points'] = (a.get('points') or []) + PATCH.AI_POINTS_ADD
    a['traps'] = (a.get('traps') or []) + PATCH.AI_TRAPS_ADD
    print('11/04 AI 해설 보강 →', len(a['points']), 'points')
dump(ai, 'ai_notes.json')
print('ai notes', len(ai))

# ---------------------------------------------------------------- 3) comments.json
cs = load('comments.json')
nxt = max(int(c['id'][1:]) for c in cs['comments']) + 1
added = 0


def add_comments(lec_id, subj, date, p, items):
    global nxt, added
    for typ, topic, quote, clean, note in items:
        body = next(t['body'] for t in tr if t['id'] == lec_id)
        assert quote in body, '인용문이 본문에 없음(%s): %s' % (lec_id, quote[:40])
        if any(c['lec'] == lec_id and c['quote'] == quote for c in cs['comments']):
            continue
        cs['comments'].append({'id': 'c%03d' % nxt, 'lec': lec_id, 'subj': subj, 'date': date,
                               'p': p, 'type': typ, 'topic': topic, 'clean': clean,
                               'quote': quote, 'note': note})
        nxt += 1
        added += 1


for lec in LECS:
    add_comments(lec['id'], lec['subject'], lec['date'], lec['period'], lec['comments'])
add_comments(PATCH.ID, '생명과학', '2026-11-04', 2, PATCH.COMMENTS)
cs['meta']['count'] = len(cs['comments'])
cs['meta']['sources'] = '119회차 전사본 + AI 해설 119회차'
cs['meta']['updated'] = '2026-12-07'
cs['meta']['merge_note'] = (cs['meta'].get('merge_note', '') +
                            ' 2026-12-07: v110 신규 7회차·11/04 생명과학 보완 코멘트 %d건 추가.' % added)
dump(cs, 'comments.json')
print('comments', len(cs['comments']), '(+%d)' % added)

# ---------------------------------------------------------------- 4) origins.json
og = load('origins.json')
for lec in LECS:
    og['sessions'][lec['id']] = {
        'status': 'missing', 'perplexity': [], 'baze': [],
        'note': '사용자 업로드 정리본만 확보 — 원본 세션 링크 미확인',
        'evidence': [lec['source']],
    }
dump(og, 'origins.json')

# ---------------------------------------------------------------- 5) courses.json
co = load('courses.json')


def course(subj):
    return next(c for c in co['courses'] if c['subj'] == subj)


def chapter(subj, cid):
    return next((ch for ch in course(subj)['chapters'] if ch['id'] == cid), None)


def ensure_chapter(subj, cid, unit, title):
    ch = chapter(subj, cid)
    if ch is None:
        ch = {'id': cid, 'unit': unit, 'title': title, 'lectures': []}
        course(subj)['chapters'].append(ch)
    return ch


# 생명과학 — 물질대사·기관계(교과서 2단원, 2차 범위 밖 기초)
ch = ensure_chapter('생명과학', '생명과학-9', '2차 범위 밖 기초',
                    '날짜 미상 — 물질대사·6대 영양소·ATP · 기관계 통합과 흡수·배설(교과서 2단원)')
for i in ('uxbiosupply', 'uxbioorgans'):
    if not any(i in c['lectures'] for c in course('생명과학')['chapters']):
        ch['lectures'].append(i)
# 영어Ⅱ
ch = ensure_chapter('영어Ⅱ', '영어Ⅱ-10', '10월 수업', '10월 회차')
if 'uxengdespite' not in [x for c in course('영어Ⅱ')['chapters'] for x in c['lectures']]:
    ch['lectures'].append('uxengdespite')
ch = ensure_chapter('영어Ⅱ', '영어Ⅱ-11', '11월 수업', '11월 회차')
if 'uxengcolloc' not in [x for c in course('영어Ⅱ')['chapters'] for x in c['lectures']]:
    ch['lectures'].append('uxengcolloc')
# 정치
ch = ensure_chapter('정치', '정치-09', '2차 범위 밖 기초(Ⅰ. 시민 생활과 정치)',
                    '날짜 미상 — 학교·학급 민주주의와 풀뿌리 민주주의')
if 'uxpolgrass' not in [x for c in course('정치')['chapters'] for x in c['lectures']]:
    ch['lectures'].append('uxpolgrass')
ch = ensure_chapter('정치', '정치-10', '10월 수업', '10월 회차')
if 'uxpolelect' not in [x for c in course('정치')['chapters'] for x in c['lectures']]:
    ch['lectures'].insert(0, 'uxpolelect')
# 물리학Ⅰ
ch = ensure_chapter('물리학Ⅰ', '물리학Ⅰ-12', '시험 대비 정리',
                    '12/06 — 핵심 12문장 심화 정리(운동학·힘·회전·운동량·열역학·전기)')
if 'uxphys12' not in [x for c in course('물리학Ⅰ')['chapters'] for x in c['lectures']]:
    ch['lectures'].append('uxphys12')

# 단원 순서: 9월 → 10월 → 11월 → 12월
def ch_key(ch):
    i = ch['id']
    for m, n in (('-9', 9), ('-10a', 10), ('-10b', 10.1), ('-10', 10.2), ('-11', 11), ('-12', 12)):
        if i.endswith(m):
            return n
    return 0


for c in co['courses']:
    c['chapters'].sort(key=ch_key)
co['meta']['updated'] = '2026-12-07'
co['meta']['note'] = (co['meta'].get('note', '') +
                      ' 2026-12-07 v110: 신규 7회차를 단원 순서에 맞춰 편성(생명과학-9·정치-09·물리학Ⅰ-12 신설).')
dump(co, 'courses.json')
placed = {i for c in co['courses'] for ch in c['chapters'] for i in ch['lectures']}
print('courses placed', len(placed), '| missing',
      sorted((existing | set(ids) | {PATCH.ID}) - placed)[:5])

# ---------------------------------------------------------------- 6) infographics4 / 8
I4 = load('infographics4.json')
I8 = load('infographics8.json')
for lec in LECS:
    assert lec['id'] not in I4['cards'] and lec['id'] not in I8['cards'], lec['id']
    assert len(lec['info4']) == 4 and [c['card_no'] for c in lec['info4']] == [1, 2, 3, 4]
    assert len(lec['info8']) == 8 and [c['card_no'] for c in lec['info8']] == list(range(1, 9))
    types = [c['type'] for c in lec['info8']]
    assert types == ['concept', 'process', 'matrix', 'trap_check', 'compare', 'keywords', 'solve_flow', 'checklist'], types
    for c in lec['info4']:
        c.setdefault('type', {1: 'concept', 2: 'process', 3: 'matrix', 4: 'trap_check'}[c['card_no']])
    I4['cards'][lec['id']] = lec['info4']
    cards = []
    for c in lec['info8']:
        c = dict(c)
        c['fig1'] = 'info8_img/%s_%d_1.jpg' % (lec['id'], c['card_no'])
        c['fig2'] = 'info8_img/%s_%d_2.jpg' % (lec['id'], c['card_no'])
        assert len(c['fig1_caption'].strip()) >= 15 and len(c['fig2_caption'].strip()) >= 15
        cards.append(c)
    I8['cards'][lec['id']] = cards

# 11/04 — 누락된 면역 설명 보완
c1 = I8['cards'][PATCH.ID][0]
if '히스타민' not in c1['content']:
    c1['content'] = c1['content'].rstrip() + PATCH.CARD1_ADD
c3 = I8['cards'][PATCH.ID][2]
c3['quadrants'][PATCH.CARD3_Q4[0]] = PATCH.CARD3_Q4[1]
c4 = I8['cards'][PATCH.ID][3]
for t in PATCH.CARD4_ADD:
    if t not in c4['traps']:
        c4['traps'].insert(-1, t)
c6 = I8['cards'][PATCH.ID][5]
have_k = {k['k'] for k in c6['keywords']}
for k in PATCH.CARD6_ADD_KEYWORDS:
    if k['k'] not in have_k:
        c6['keywords'].append(k)
c6['chain'] = PATCH.CARD6_CHAIN
c8 = I8['cards'][PATCH.ID][7]
have_t = {x['t'] for x in c8['items']}
for it in PATCH.CARD8_ADD:
    if it['t'] not in have_t:
        c8['items'].insert(-1, it)
i4c1 = I4['cards'][PATCH.ID][0]
if '히스타민' not in i4c1['content']:
    i4c1['content'] = i4c1['content'].rstrip() + PATCH.CARD1_ADD
i4c3 = I4['cards'][PATCH.ID][2]
i4c3['quadrants'][PATCH.CARD3_Q4[0]] = PATCH.CARD3_Q4[1]
i4c4 = I4['cards'][PATCH.ID][3]
for t in PATCH.CARD4_ADD:
    if t not in i4c4['traps']:
        i4c4['traps'].insert(-1, t)

n_lec = len(I8['cards'])
I4['meta'].update({'title': '%d회차 4단 인포그래픽 — 개념·메커니즘·출제 4분면·함정 체크' % n_lec,
                   'lectures': n_lec, 'cards': sum(len(v) for v in I4['cards'].values()),
                   'built': '2026-12-07',
                   'source': '전사본 %d회차 · AI 해설 %d · 선생님 코멘트 %d건 기반 집필'
                             % (n_lec, len(ai), len(cs['comments']))})
I8['meta'].update({'title': '%d회차 8단 인포그래픽 — 개념·메커니즘·4분면·함정·대비·키워드·풀이·체크' % n_lec,
                   'lectures': n_lec, 'cards': sum(len(v) for v in I8['cards'].values()),
                   'figures': sum(len(v) for v in I8['cards'].values()) * 2,
                   'built': '2026-12-07',
                   'source': '전사본 %d회차 · AI 해설 %d · 선생님 코멘트 %d건 · 기존 4단 카드 %d장'
                             % (n_lec, len(ai), len(cs['comments']), sum(len(v) for v in I4['cards'].values()))})
order = I8.get('order')
if isinstance(order, list):
    for lec in sorted(LECS, key=lambda x: (x['date'], x['period'])):
        if lec['id'] in order:
            continue
        at = len(order)
        for i, x in enumerate(order):
            tx = next((t for t in tr if t['id'] == x), None)
            if tx and (tx['date'], tx['period']) > (lec['date'], lec['period']):
                at = i
                break
        order.insert(at, lec['id'])
dump(I4, 'infographics4.json')
dump(I8, 'infographics8.json')
print('info4', len(I4['cards']), sum(len(v) for v in I4['cards'].values()))
print('info8', len(I8['cards']), sum(len(v) for v in I8['cards'].values()))

# ---------------------------------------------------------------- 7) info8_split.json
sp_path = os.path.join(ROOT, 'data', 'info8_split.json')
sp = load('info8_split.json')
for lec in LECS:
    sp[lec['id']] = 1
HIDDEN = {'h20261118kor', 'px1020p3kor', 'bz1023p3kor', 'h20261021p1phys',
          'h20261021p2kor', 'tr1118p4', 't1120p5'}
HIDDEN |= {t['id'] for t in tr if t['subject'] == '법과사회'}
visible = set(I8['cards']) - HIDDEN
assert set(sp) == visible, sorted(visible - set(sp))[:5]
dump(sp, 'info8_split.json')
print('info8_split', len(sp))

# ---------------------------------------------------------------- 8) 화면 표기
head_p = os.path.join(ROOT, 'src', 'head.html')
head = open(head_p, encoding='utf-8').read()
head = head.replace(
    'app-version" content="v110 · 2026-12-06 · 나노바나나 실사 인포그래픽 · 손필기 6장 · 시험 신호 306건 · 강의 영상 7편 · 교과서 7개 · 20가지 도구"',
    'app-version" content="v110 · 2026-12-07 · 신규 7회차·11/04 생명과학 보완(119회차) · 표지·8단 3D 112장"')
head = head.replace('6과목 강의 100회차', '6과목 강의 107회차')
open(head_p, 'w', encoding='utf-8').write(head)
print('head.html updated')
