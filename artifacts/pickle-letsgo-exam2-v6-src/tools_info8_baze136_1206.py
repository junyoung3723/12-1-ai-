# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-06 · 베이즈 DB 07번(11/18 1교시 미적분Ⅰ) 8단 인포그래픽 카드 8장.
- data/info8_new_baze136.json 작성
- 카드 그림 16장(info8_img/zb1118calc_*.jpg) + 표지 1장(covers/zb1118calc.jpg) 렌더
- data/infographics8.json 에 합치고 meta/order/lectures 갱신

실행: python3 tools_info8_baze136_1206.py
"""
import json, os, re, importlib.util

ROOT = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(ROOT, 'data')
TID = 'zb1118calc'
TYPES = ['concept', 'process', 'matrix', 'trap_check', 'compare', 'keywords', 'solve_flow', 'checklist']
TITLES = ['개념 정의 및 핵심 심볼', '3단계 인과 메커니즘 흐름도', '시험 출제 4분면 매트릭스',
          '함정 방지 체크리스트 & 꿀팁', '핵심 개념 비교·대비표', '빈출 서술형·필수 키워드 네트워크',
          '1분 실전 풀이 알고리즘·판단 순서도', '시험 직전 30초 최종 암기·자가점검 스코어카드']

CARDS = [
    dict(card_no=1, type='concept', title=TITLES[0],
         content='삼차함수의 개형은 도함수의 부호가 결정한다. f′(x)=0에서 부호가 바뀌면 그 x가 극대·극소이고, '
                 '증감표(+,−,+)를 그리면 극값과 그래프의 오르내림이 한 번에 정리된다. 상수항이 없으면 원점을 지나고, '
                 'x축과 만나는 점의 수가 서로 다른 실근의 개수다. 위치를 미분하면 속도, 속도를 미분하면 가속도가 된다.',
         symbol='위로 올라갔다 내려갔다 다시 올라가는 삼차곡선, 극대·극소 두 점, 아래에 +/−/+ 증감표, 옆에 v(t)→a(t) 화살표.'),
    dict(card_no=2, type='process', title=TITLES[1], steps=[
        'Step 1: f′(x)를 구해 인수분해하고 f′(x)=0인 x를 찾는다 — f=2x³−3x²−12x이면 f′=6(x+1)(x−2).',
        'Step 2: 증감표에 부호(+,−,+)를 적고 f(−1)=7(극대), f(2)=−20(극소)을 대입해 구한다.',
        'Step 3: y축은 극값 사이(−1과 2 사이), x축은 7에 가깝게 잡고 원점 통과·x축 교점 3개를 표시해 개형을 완성한다.']),
    dict(card_no=3, type='matrix', title=TITLES[2], quadrants={
        'Q1': 'f′을 인수분해해 극값과 실근 개수를 구하는 기본 문항.',
        'Q2': '위치·속도·가속도 관계로 t=3일 때 v(3)·a(3)을 구하는 문항.',
        'Q3': '비대칭 구간에서 홀수 차수 항을 0으로 지워 버리는 실수.',
        'Q4': '정적분을 분수로 계산해 부호까지 서술하는 문항.'}),
    dict(card_no=4, type='trap_check', title=TITLES[3], traps=[
        '⚠️ 오답 함정: 기함수(홀수 차수) 소거를 −2~1 같은 비대칭 구간에 쓴다 — 대칭(∫₋ₐᵃ)일 때만 0이다.',
        '⚠️ 오답 함정: f(2)에서 16−(4×…)의 부호·괄호를 놓쳐 극솟값을 −20이 아닌 값으로 낸다.',
        '💡 판별 꿀팁: 정적분은 상수항 적분(+x)을 먼저 챙기고, 정수부를 정리한 뒤 통분한다 — 계산 순서가 답을 가른다.']),
    dict(card_no=5, type='compare', title=TITLES[4], a='극대', b='극소',
         rows=[{'k': '부호 변화', 'a': 'f′이 +에서 −로 바뀌는 점', 'b': 'f′이 −에서 +로 바뀌는 점'},
               {'k': '이 수업의 값', 'a': 'x=−1에서 f(−1)=7', 'b': 'x=2에서 f(2)=−20'},
               {'k': '그래프 모양', 'a': '올라갔다 내려가는 봉우리', 'b': '내려갔다 올라가는 골짜기'}],
         content='극대와 극소는 둘 다 f′=0이지만 부호가 바뀌는 방향이 반대다. 부호 변화를 먼저 읽으면 극값의 종류를 헷갈리지 않는다. '
                 '이 회차는 “개형은 미분 → 증감표 → 극값 → 축·실근 순서로 그린다”로 요약된다.',
         exam='x=−1 극대 7 · x=2 극소 −20', verdict='극대·극소의 x좌표와 값을 서로 바꿔 놓은 선택지가 대표 오답이다.'),
    dict(card_no=6, type='keywords', title=TITLES[5],
         keywords=[{'k': '삼차함수', 'd': 'f′=0인 x와 부호 변화로 개형을 그리는 함수'},
                   {'k': '증감표', 'd': 'f′의 부호를 구간별로 적어 오르내림을 정리한 표'},
                   {'k': '극댓값', 'd': 'f′이 +에서 −로 바뀔 때의 함숫값'},
                   {'k': '극솟값', 'd': 'f′이 −에서 +로 바뀔 때의 함숫값'},
                   {'k': '속도', 'd': '위치를 시간으로 미분한 값 v(t)'},
                   {'k': '가속도', 'd': '속도를 시간으로 미분한 값 a(t)'}],
         links=[[0, 1, '→'], [1, 2, '⇒'], [1, 3, '⇒'], [4, 5, '→'], [0, 4, '↔']],
         chain='삼차함수 → 증감표 → 극댓값·극솟값 / 위치 → 속도 → 가속도',
         content='서술형 답안에는 삼차함수 → 증감표 → 극댓값·극솟값 순서로 쓰고, 속도·가속도는 “위치를 미분하면 속도”라는 한 문장으로 시작한다.'),
    dict(card_no=7, type='solve_flow', title=TITLES[6], steps=[
        {'k': '유형', 't': '개형인가, 속도·가속도인가, 정적분인가를 먼저 가른다.'},
        {'k': '조건', 't': '개형이면 f′ 인수분해, 속도면 t값, 정적분이면 위끝·아래끝을 확인한다.'},
        {'k': '적용', 't': '증감표·대입·구간 분할 중 해당 계산을 한 줄씩 적는다.'},
        {'k': '검산', 't': '비대칭 구간에 기함수 소거를 쓰지 않았는지, 상수항 적분을 빠뜨리지 않았는지 본다.'},
        {'k': '답안', 't': '극값은 좌표로, 정적분은 분수로 끝까지 정리해 적는다.'}],
         decision={'q': '위끝·아래끝이 대칭인가?', 'yes': '홀수 차수 항은 0으로 지워도 된다', 'no': '지우면 오답 — 그대로 적분한다'},
         limit='1분',
         content='시험에서 이 회차 유형을 만나면 1분 안에 유형 → 조건 → 적용을 훑고, 검산에서 대칭 여부와 상수항만 확인한다.'),
    dict(card_no=8, type='checklist', title=TITLES[7], items=[
        {'t': '개형 4단계: f′ 인수분해 → 증감표 → 극값 대입 → 축·절편·실근', 'src': '암기'},
        {'t': 'f=2x³−3x²−12x → 극대 (−1,7) · 극소 (2,−20) · 원점 통과', 'src': '암기'},
        {'t': '위치 미분 = 속도 v(t), 속도 미분 = 가속도 a(t), t=3이면 v=3·a=10', 'src': '암기'},
        {'t': '확인: 비대칭 구간에서 홀수 차수 항을 지웠는가', 'src': '함정'},
        {'t': '확인: 상수항 적분(+x)을 빠뜨렸는가', 'src': '함정'},
        {'t': '선생님: “분수 계산 조심하세요” — 정수부 먼저, 그다음 통분', 'src': '선생님'}],
         note='30초 요약: 개형은 미분과 증감표, 정적분은 상수항과 대칭 조건만 확인한다.',
         content='시험 직전 이 카드만 보고 넘긴다. 6개 중 5개 이상 체크되면 이 회차는 마무리, 3개 이하면 1번 카드로 돌아간다.'),
]
assert [c['type'] for c in CARDS] == TYPES

out = os.path.join(D, 'info8_new_baze136.json')
json.dump({TID: CARDS}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('cards json', out)

# ---- 그림·표지 렌더 (tools_figs_1206.py 의 렌더러 재사용) ----
spec = importlib.util.spec_from_file_location('figs', os.path.join(ROOT, 'tools_figs_1206.py'))
F = importlib.util.module_from_spec(spec)
spec.loader.exec_module(F)

raw = json.load(open(os.path.join(D, 'raw.json'), encoding='utf-8'))
meta = {t['id']: t for t in raw['transcripts']}
ainotes = json.load(open(os.path.join(D, 'ai_notes.json'), encoding='utf-8'))
t = meta[TID]
acc = F.ACC[t['subject']]
label = '%s · %s %s교시' % (t['subject'], t['date'][5:].replace('-', '/'), t['period'] if t['period'] else '—')
made = 0
for c in CARDS:
    p = dict(c)
    p['card_no'] = c['card_no']
    if c['type'] == 'concept':
        p['glyph'] = F.GLYPH.get(t['subject'][:2], t['subject'][0])
        pts = [re.sub(r'<[^>]+>', '', x) for x in (ainotes.get(TID, {}).get('points') or [])]
        p['chips'] = [F.short(x, 14) for x in pts[:3]] or ['개념']
        p['detail'] = [s.strip() for s in re.split(r'(?<=[.다])\s', c.get('content', '')) if s.strip()][:3]
    elif c['type'] == 'process':
        p['detail'] = c.get('steps', [])
    elif c['type'] == 'matrix':
        p['detail'] = list(c.get('quadrants', {}).values())
    elif c['type'] == 'trap_check':
        p['detail'] = c.get('traps', [])
    elif c['type'] == 'compare':
        p['detail'] = ['%s: %s' % (r['k'], r['a']) for r in c.get('rows', [])][:3]
    elif c['type'] == 'keywords':
        p['detail'] = [kw['d'] for kw in c.get('keywords', [])][:3]
        p['center'] = c.get('center') or t['subject']
    elif c['type'] == 'solve_flow':
        p['detail'] = [s['t'] for s in c.get('steps', [])][:3]
    else:
        p['detail'] = [i['t'] for i in c.get('items', [])][:3]
    for v in (1, 2):
        F.draw_card(c['type'], acc, label, c['title'], p, v).save(
            os.path.join(F.IMG, '%s_%d_%d.jpg' % (TID, c['card_no'], v)), quality=84, optimize=True)
        made += 1
F.render_cover(acc, '%s · %s' % (t['subject'], t['date'].replace('-', '.')), t['title']).save(
    os.path.join(F.COV, TID + '.jpg'), quality=86, optimize=True)
print('figures', made, '+ cover 1')

# ---- infographics8.json 합치기 (merge 도구와 같은 규칙) ----
I8 = os.path.join(D, 'infographics8.json')
CAP = os.path.join(D, 'info8_fig_captions.json')
d = json.load(open(I8, encoding='utf-8'))
caps = json.load(open(CAP, encoding='utf-8'))
LABEL = {'concept': '개념 도식', 'process': '3단계 흐름', 'matrix': '출제 4분면', 'trap_check': '함정 경고',
         'compare': '대비표', 'keywords': '키워드 네트워크', 'solve_flow': '풀이 순서', 'checklist': '자가점검'}


def clip(s, n=46):
    s = re.sub(r'<[^>]+>', '', str(s)).strip().replace('\n', ' ')
    s = re.sub(r'\s+', ' ', s)
    return s[:n].rstrip(' ,·…') + ('…' if len(s) > n else '')


def first_text(c):
    tt = c['type']
    if tt in ('concept', 'compare'):
        return c.get('content') or c.get('symbol') or ''
    if tt == 'process':
        return c['steps'][0]
    if tt == 'matrix':
        return c['quadrants']['Q1']
    if tt == 'trap_check':
        return c['traps'][0]
    if tt == 'keywords':
        return c['keywords'][0]['d'] if c.get('keywords') else ''
    if tt == 'solve_flow':
        return c['steps'][0]['t']
    return c['items'][0]['t']


def detail_texts(c):
    tt = c['type']
    if tt == 'concept':
        return [s.strip() for s in re.split(r'(?<=[.다])\s', c.get('content', '')) if s.strip()]
    if tt == 'process':
        return c['steps']
    if tt == 'matrix':
        return list(c['quadrants'].values())
    if tt == 'trap_check':
        return c['traps']
    if tt == 'compare':
        return ['%s: %s' % (r['k'], r['a']) for r in c['rows']]
    if tt == 'keywords':
        return [k['d'] for k in c.get('keywords', [])]
    if tt == 'solve_flow':
        return [s['t'] for s in c['steps']]
    return [i['t'] for i in c['items']]


for c in CARDS:
    c.pop('svg', None)
    lab = LABEL[c['type']]
    c1 = ('%s · %s' % (lab, clip(first_text(c), 44)))[:88]
    c2 = ('카드 %02d 요점 · %s' % (c['card_no'], clip(detail_texts(c)[1] if len(detail_texts(c)) > 1 else first_text(c), 44)))[:88]
    for n, cap in ((1, c1), (2, c2)):
        assert 15 <= len(cap) <= 90, (c['card_no'], n, len(cap), cap)
        c['fig%d' % n] = 'info8_img/%s_%d_%d.jpg' % (TID, c['card_no'], n)
        c['fig%d_caption' % n] = cap
    c['fig1_caption'], c['fig2_caption'] = c1, c2

d['cards'][TID] = CARDS
d['lectures'][TID] = {'subject': t['subject'], 'date': t['date'], 'period': t['period'], 'title': t['title']}
caps[TID] = [{'card_no': c['card_no'], 'fig1_caption': c['fig1_caption'],
              'fig2_caption': c['fig2_caption']} for c in CARDS]
if TID not in d['order']:
    d['order'].append(TID)
d['order'].sort(key=lambda i: (d['lectures'][i]['date'], int(d['lectures'][i]['period']), i))
n_cards = sum(len(v) for v in d['cards'].values())
d['meta'].update({
    'title': '%d회차 8단 인포그래픽 — 개념·메커니즘·4분면·함정·대비·키워드·풀이·체크' % len(d['cards']),
    'source': '전사본 %d회차 · AI 해설 %d · 선생님 코멘트 %d건 · 기존 4단 카드 %d장'
              % (len(d['cards']), len(d['cards']),
                 len(json.load(open(os.path.join(D, 'comments.json'), encoding='utf-8'))['comments']),
                 len(d['cards']) * 4),
    'built': '2026-12-06',
    'lectures': len(d['cards']),
    'cards': n_cards,
    'figures': n_cards * 2,
})
d['subjects'] = {}
for tid in d['cards']:
    s = d['lectures'][tid]['subject']
    d['subjects'][s] = d['subjects'].get(s, 0) + 1
json.dump(d, open(I8, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
json.dump(caps, open(CAP, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('info8: 회차 %d · 카드 %d · 그림 %d' % (len(d['cards']), n_cards, n_cards * 2))
