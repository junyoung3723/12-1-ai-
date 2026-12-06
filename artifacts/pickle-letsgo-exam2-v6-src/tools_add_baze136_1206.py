# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-06 · 베이즈 A계정 지메일 DB 136건(baze136.deed.page) 중
2차고사 6과목 시험범위에서 빠져 있던 1건을 앱에 넣고, 물리학Ⅰ 1건은 기존 회차 AI 해설에 보강한다.

신규 회차 1
  zb1118calc  2026-11-18(수) 1교시 미적분Ⅰ — 삼차함수 개형·속도와 가속도·정적분
              원본: 베이즈 DB 07번 `[수업/수학] 삼차함수_속도와가속도_정적분` ·
              voice_261118_092347(09:23 시작, 16분 11초)
              ※ 앱의 `t1118p1`(같은 날 1교시, 절댓값 정적분)과 6-gram 겹침 14.5% —
                삼차함수 개형·v(t)/a(t)·기함수 대칭 소거는 앱에 없던 내용.

보강 (기존 회차, 새 카드 없이 AI 해설만)
  h20261123p1phys  베이즈 DB 113·114(11/23 1교시 물리학Ⅰ 정밀분석·자체판독노트)의
                   시험 대비 요약(v=fλ·T·f=1·진폭 2A 함정·우주 소리 '매질'·18문항)을 points/traps/memo에 추가.

하는 일
  1) raw.json      : transcripts[] 1건 추가 + coverage·masking 갱신
  2) courses.json  : 미적분Ⅰ '11월 수업' 단원에 추가
  3) origins.json  : 원본 세션 링크 없음(status=missing) 등록
  4) ai_notes.json : 신규 1건 해설 + h20261123p1phys 보강
  5) comments.json : 신규 회차 선생님 코멘트 5건(인용문 전사본 존재 검증)
  6) data/info4/미적분Ⅰ.json : 4단 카드 4장 추가 (infographics4.json은 빌드 도구로 재조립)

마스킹: 급우 호명(민성·지우·준우)을 ○○로.
실행: python3 tools_add_baze136_1206.py
"""
import json, os, re

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = '/workspace/work/baze_db_mail_bodies/007.txt'

NEW = dict(
    id='zb1118calc', date='2026-11-18', period=1, subject='미적분Ⅰ',
    title='11/18 1교시 미적분Ⅰ — 삼차함수 개형·속도와 가속도·정적분',
    source='베이즈 A계정 Gmail DB 07번 · voice_261118_092347 원음 STT(2026-11-18 09:23 시작, 16분 11초) · 베이즈 정밀분석 요약 포함',
)


def load(name):
    return json.load(open(os.path.join(ROOT, 'data', name), encoding='utf-8'))


def dump(obj, name):
    json.dump(obj, open(os.path.join(ROOT, 'data', name), 'w', encoding='utf-8'),
              ensure_ascii=False, separators=(',', ':'))


def build_body():
    """007번 메일의 [CORRECTED_TRANSCRIPT]에서 전사 전문을 뽑고, 읽을 수 있게 정밀분석 요약을 덧붙인다."""
    s = open(SRC, encoding='utf-8').read().replace('\r', '')
    i = s.find('## [CORRECTED_TRANSCRIPT]')
    j = s.find('## [RESOURCES]')
    assert i > 0 and j > i
    part = s[i:j]
    lines = [l.strip() for l in part.split('\n') if l.strip()]
    out = []
    for l in lines:
        if l.startswith('##') or l.startswith('아래는 자동 전사'):
            continue
        if l.startswith('↳') or l.startswith('[교정'):
            continue
        if re.fullmatch(r'\d{1,2}:\d{2}', l):
            out.append(l)
        elif out:
            out[-1] = out[-1] + ' ' + l
        else:
            out.append(l)
    tr = ' '.join(out)
    for name in ('민성', '지우', '준우'):
        tr = tr.replace(name, '○○')
    assert '민성' not in tr and '지우' not in tr and '준우' not in tr

    summary = (
        "\n\n## 베이즈 DB 정밀분석 요약 (07번 메일)\n\n"
        "- **삼차함수 미분·증감표·개형**(05:30~09:07): f(x)=2x³−3x²−12x → f′(x)=6(x+1)(x−2)=0 → "
        "극대 (−1, 7), 극소 (2, −20), 상수항이 없어 원점 (0,0) 통과, x축과 서로 다른 세 점에서 만나 실근 3개.\n"
        "- **위치·속도·가속도**(09:07~10:20): 위치를 미분하면 속도 v(t), 속도를 미분하면 가속도 a(t). "
        "v(t)=3t²−8t, a(t)=6t−8에서 t=3일 때 v(3)=3, a(3)=10.\n"
        "- **정적분 2문항·대칭구간 오개념 교정**(10:27~13:10): ∫₀²(x²−4x+1)dx=−10/3, ∫₋₂¹(x³+x²)dx=−3/4. "
        "홀수 차수(기함수) 항을 0으로 지우는 공식은 위끝·아래끝이 대칭(∫₋ₐᵃ)일 때만 쓴다.\n"
        "- **수업 앞부분**(00:01~05:24)은 수능 전날 부정행위·감독·내신 담소이고, 13:50 이후는 교실 잡담이다. "
        "시험 범위는 05:30~13:10 구간이다.\n"
    )
    return tr + summary


# 1) raw.json -------------------------------------------------------------
body = build_body()
assert 5000 < len(body) < 20000
raw = load('raw.json')
have = {t['id'] for t in raw['transcripts']}
rec = dict(id=NEW['id'], date=NEW['date'], period=NEW['period'], subject=NEW['subject'],
           title=NEW['title'], source=NEW['source'], chars=len(body), body=body)
if NEW['id'] in have:
    for t in raw['transcripts']:
        if t['id'] == NEW['id']:
            t.update(rec)
else:
    raw['transcripts'].append(rec)
ORDER = ['독서와작문', '물리학Ⅰ', '정치', '영어Ⅱ', '생명과학', '미적분Ⅰ', '법과사회']
raw['transcripts'] = [t for t in raw['transcripts'] if t['subject'] in ORDER]
raw['transcripts'].sort(key=lambda t: (t['date'], int(t['period']), t['id']))
tr = raw['transcripts']
cov = raw.setdefault('coverage', {})
cov['lessons'] = len(tr)
cov['first'] = min(t['date'] for t in tr)
cov['last'] = max(t['date'] for t in tr)
cov['chars'] = sum(len(t['body']) for t in tr if not t['id'].startswith('tapp'))
cov['note'] = ('chars = 앱 HTML 전재(tapp*) 제외 전사 본문 합계 — 2026-12-06 베이즈 DB 136건 대조 후 '
               '11/18 1교시 미적분(삼차함수·속도/가속도·정적분) 1회차 추가')
mk = raw.setdefault('masking', {})
mk['names'] = mk.get('names', 0) + 3
mk.setdefault('added_2026_12_06_baze136', [
    '베이즈 DB 07번(11/18 1교시 미적분) 전사본: 급우 호명 민성·지우·준우 3건 ○○ 처리'])
dump(raw, 'raw.json')
print('raw: transcripts', len(tr), '| chars', cov['chars'])

# 2) courses.json ---------------------------------------------------------
co = load('courses.json')
by = {c['subj']: c for c in co['courses']}
chs = by['미적분Ⅰ']['chapters']
ch = next((c for c in chs if c['id'] == '미적분Ⅰ-11'), None)
if ch is None:
    ch = {'id': '미적분Ⅰ-11', 'unit': '11월 수업', 'title': '11월 회차', 'lectures': []}
    chs.append(ch)
if NEW['id'] not in ch['lectures']:
    ch['lectures'].append(NEW['id'])
dump(co, 'courses.json')
placed = {l for c in co['courses'] for ch2 in c['chapters'] for l in ch2['lectures']}
print('courses: 배치', len(placed), '| 미배치', sorted({t['id'] for t in tr} - placed))

# 3) origins.json ---------------------------------------------------------
og = load('origins.json')
og['sessions'][NEW['id']] = {
    'status': 'missing', 'perplexity': [], 'baze': [],
    'note': '베이즈 A계정 Gmail DB 07번 메일로만 남은 원음 전사 — 원본 세션 링크 없음',
    'evidence': ['베이즈 DB 07 [수업/수학] 삼차함수_속도와가속도_정적분', 'work/voice_261118_092347_utf8.txt'],
}
dump(og, 'origins.json')

# 4) ai_notes.json --------------------------------------------------------
ai = load('ai_notes.json')
ai[NEW['id']] = {
    'line': '삼차함수는 도함수의 부호로 개형을 그리고, 위치를 미분하면 속도·가속도가 된다.',
    'concept': (
        '11/18 1교시는 미적분Ⅰ 2차 범위(II.03 함수의 증가와 감소·극대와 극소 ~ III. 적분)의 실전 유형을 한 번에 훑은 수업입니다. '
        '먼저 f(x)=2x³−3x²−12x에서 도함수 f′(x)=6x²−6x−12=6(x+1)(x−2)를 인수분해해 x=−1, 2에서 부호가 바뀐다는 것을 확인하고, '
        '증감표(+,−,+)로 x=−1에서 극대 7, x=2에서 극소 −20을 구합니다. 상수항이 없어 (0,0)을 지나고, '
        'x축과 서로 다른 세 점에서 만나므로 실근이 3개라는 판정까지 이어집니다.\n\n'
        '두 번째 유형은 위치·속도·가속도입니다. 위치 x(t)를 미분하면 속도 v(t), 속도를 미분하면 가속도 a(t)가 됩니다. '
        'v(t)=3t²−8t, a(t)=6t−8에서 t=3일 때 v(3)=3, a(3)=10을 대입으로 구합니다. 관계식만 외우고 대입을 틀리는 실수가 가장 흔합니다.\n\n'
        '세 번째는 정적분 계산입니다. 아래끝이 0이면 위끝만 대입하면 되고, ∫₀²(x²−4x+1)dx는 상수항 적분(+x)을 빠뜨리지 않고 '
        '정수부를 먼저 정리해 −10/3입니다. ∫₋₂¹(x³+x²)dx에서는 홀수 차수 항을 0으로 지우는 기함수 성질을 쓰면 안 됩니다 — '
        '그 공식은 위끝·아래끝이 대칭(∫₋ₐᵃ)일 때만 성립합니다.'
    ),
    'points': [
        '삼차함수 개형 4단계 — <b>f′ 인수분해 → 증감표 → 극값 대입 → 축·절편·실근 개수</b>',
        '위치를 미분하면 <b>속도 v(t)</b>, 속도를 미분하면 <b>가속도 a(t)</b> — t값 대입까지',
        '아래끝이 0이면 <b>위끝만 대입</b>, 상수항 적분 <b>+x</b>를 빠뜨리지 않기',
        '<b>기함수(홀수 차수) 소거는 대칭구간 ∫₋ₐᵃ에서만</b>',
    ],
    'traps': [
        '비대칭 구간(−2~1)에서 홀수 차수 항을 0으로 지우면 답이 달라진다.',
        'f(2) 계산에서 16−(4×…)처럼 부호·괄호를 놓쳐 −20 대신 다른 값을 낸다.',
        '정적분에서 상수항 적분(+x)을 빠뜨리거나, 정수부 정리 전에 통분해 계산이 꼬인다.',
    ],
    'memo': [
        'f(x)=2x³−3x²−12x → 극대 (−1, 7) · 극소 (2, −20) · 원점 통과 · 실근 3개.',
        '∫₀²(x²−4x+1)dx=−10/3 · ∫₋₂¹(x³+x²)dx=−3/4.',
    ],
}
# 보강 — 11/23 1교시 물리학Ⅰ (베이즈 DB 113·114)
phys = ai['h20261123p1phys']
add_points = [
    '<b>v=fλ · T×f=1</b> — 같은 매질에서 속력이 일정하므로 진동수와 파장은 반비례',
    '<b>진폭 A</b>는 진동 중심~마루(골) 거리 — 진폭 2m면 마루~골은 4m',
    '우주에서 소리가 전달되지 않는 이유는 <b>매질이 없어서</b>(공기 부재가 아니다)',
]
add_traps = ['진폭과 마루~골 높이차(2A)를 바꿔 놓는 선택지 — 진폭은 절반 값이다.']
add_memo = ['2차고사 물리학Ⅰ은 24문항에서 6문항을 덜어 <b>18문항</b>(11/23 교사 공지).']
for p in add_points:
    if p not in phys['points']:
        phys['points'].append(p)
for t_ in add_traps:
    if t_ not in phys['traps']:
        phys['traps'].append(t_)
for m in add_memo:
    if m not in phys['memo']:
        phys['memo'].append(m)
phys['augmented_baze136'] = '베이즈 DB 113(정밀분석·오인식 교정표)·114(자체판독노트)의 시험 대비 요약을 points·traps·memo에 보강(2026-12-06)'
dump(ai, 'ai_notes.json')
print('ai_notes:', len(ai), '| physics points', len(phys['points']))

# 5) comments.json --------------------------------------------------------
CM = [
    ('key', '삼차함수는 미분부터',
     '자 여기 그랬고 개형 그리세요라고 했는데 몇 차원 또 3차 함수 양손 그러면 내가 대충 생각하는 그래프는 위로 올라가는 그래프 그렇지? 그래서 첫 번째 뭐 해야 돼? 미분해야 돼.',
     '삼차함수 개형을 그리라고 하면 먼저 미분해서 도함수를 구하라고 했습니다.',
     '개형 4단계의 출발점 — 미분 없이 그래프부터 그리면 극값을 못 찾는다.'),
    ('key', '극대·극소의 방향',
     '그지? 여기 올라갔다 내려갔는가 극대값. 내려갔다가 올라가니까 여기서 블랙홀 이렇게 그리면 이렇게 해야 된다.',
     '증감표에서 올라갔다 내려가면 극대, 내려갔다 올라가면 극소라고 짚었습니다.',
     '부호 변화(+,−,+)와 극대·극소를 짝지어 기억하는 장면.'),
    ('key', '위치 미분 = 속도',
     '얘 리뷰나 뭐 나와요? 또 나와요. 속도 두 글자 쓰이셔서 VT라고 쓰고요.',
     '위치를 미분하면 속도라서 v(t), 가속도는 a(t)로 쓴다고 했습니다.',
     '속도·가속도 문항의 기본 관계.'),
    ('exam', '기함수 소거의 조건',
     '그건 언제 해야 되냐? 밑에다가 아랫빛이 똑같은데. 무슨 말이라 그랬어?',
     '홀수 차수 항을 지우는 공식은 위끝과 아래끝이 같을 때(대칭구간)만 쓴다고 조건을 달았습니다.',
     '−2~1 비대칭 적분에서 그대로 지우면 오답 — 이 수업의 핵심 함정.'),
    ('task', '분수 계산 점검',
     '10시간 열어서 떨리지만 군수 계산 조심하세요.',
     '정적분 분수 계산에서 통분과 부호를 조심하라고 당부했습니다.',
     '위끝·아래끝 대입 뒤 정수부를 먼저 정리하는 습관.'),
]
cs = load('comments.json')
bodies = {t['id']: t['body'] for t in tr}
next_no = max(int(c['id'][1:]) for c in cs['comments']) + 1
added = 0
for typ, topic, quote, clean, note in CM:
    assert quote in bodies[NEW['id']], ('인용문 없음', topic, quote[:40])
    if any(c['lec'] == NEW['id'] and c['quote'] == quote for c in cs['comments']):
        continue
    cs['comments'].append({'id': 'c%03d' % next_no, 'lec': NEW['id'], 'subj': NEW['subject'],
                           'date': NEW['date'], 'p': NEW['period'], 'type': typ, 'topic': topic,
                           'clean': clean, 'quote': quote, 'note': note})
    next_no += 1
    added += 1
cs['meta']['count'] = len(cs['comments'])
cs['meta']['updated'] = '2026-12-06'
cs['meta']['added_2026_12_06_baze136'] = '베이즈 DB 07번(11/18 1교시 미적분)에서 뽑은 코멘트 %d건' % added
dump(cs, 'comments.json')
print('comments: +%d → %d' % (added, len(cs['comments'])))

# 6) info4/미적분Ⅰ.json ---------------------------------------------------
p4 = os.path.join(ROOT, 'data', 'info4', '미적분Ⅰ.json')
d4 = json.load(open(p4, encoding='utf-8'))
T = ['개념 정의 및 핵심 심볼', '3단계 인과 메커니즘 흐름도', '시험 출제 4분면 매트릭스', '함정 방지 체크리스트 & 꿀팁']
d4[NEW['id']] = [
    dict(card_no=1, type='concept', title=T[0],
         content='삼차함수의 개형은 도함수의 부호로 결정된다. f′(x)=0인 x에서 부호가 바뀌면 극값이고, '
                 '증감표(+,−,+)를 그리면 극대·극소의 위치와 값을 한눈에 읽는다. 상수항이 없으면 원점을 지나고, '
                 'x축과 만나는 점의 수가 곧 서로 다른 실근의 개수다. 위치를 미분하면 속도, 속도를 미분하면 가속도가 된다.',
         symbol='위로 올라갔다 내려갔다 다시 올라가는 곡선 위에 극대·극소 점 두 개, 아래에 +/−/+ 증감표, 옆에 v(t)→a(t) 화살표.'),
    dict(card_no=2, type='process', title=T[1], steps=[
        'Step 1: f′(x)를 구해 인수분해하고 f′(x)=0인 x를 찾는다 — 2x³−3x²−12x이면 f′(x)=6(x+1)(x−2).',
        'Step 2: 증감표에 부호(+,−,+)를 적고 극대 f(−1)=7, 극소 f(2)=−20을 대입해 구한다.',
        'Step 3: y축 위치(극값 사이), x축 위치(0보다 7에 가깝게), 원점 통과, x축 교점 3개를 표시해 개형을 완성한다.']),
    dict(card_no=3, type='matrix', title=T[2], quadrants={
        'Q1': 'f′(x)를 인수분해해 극값과 실근 개수를 구하는 기본 문항.',
        'Q2': '위치·속도·가속도 관계로 t=3일 때 v(3)·a(3)을 구하는 문항.',
        'Q3': '비대칭 구간에서 홀수 차수 항을 지워 버리는 실수.',
        'Q4': '정적분 값을 분수로 계산해 부호까지 서술하는 문항.'}),
    dict(card_no=4, type='trap_check', title=T[3], traps=[
        '⚠️ 오답 함정: 기함수(홀수 차수) 소거를 −2~1 같은 비대칭 구간에 쓴다 — 대칭(∫₋ₐᵃ)일 때만 0이다.',
        '⚠️ 오답 함정: f(2)에서 16−(4×…)의 부호·괄호를 놓쳐 극솟값을 −20이 아닌 값으로 낸다.',
        '💡 판별 꿀팁: 정적분은 상수항 적분(+x)을 먼저 챙기고, 정수부를 정리한 뒤 통분한다 — 계산 순서가 답을 가른다.'])]

dump(d4, 'info4/미적분Ⅰ.json')
print('info4: 미적분Ⅰ', len(d4), '회차')
print('DONE')
