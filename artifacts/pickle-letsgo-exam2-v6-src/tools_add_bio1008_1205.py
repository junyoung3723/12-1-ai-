# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-05 · 10/08 6교시 생명과학 회차를 앱 데이터에 추가한다.

사용자 업로드 원본: work/bio_1008_p6.txt (2026-10-08 15:21 시작, 끝 '화9'에서 잘림)

하는 일
  1) raw.json      : transcripts[]에 h20261008p6bio 추가 + coverage(회차·첫날짜·글자수) 갱신
  2) comments.json : 전사본에서 뽑은 선생님 코멘트 9건 추가(c181~c189), meta.count 갱신
  3) origins.json  : 원본 세션 링크 없음(status=missing)으로 등록
  4) courses.json  : 생명과학 '2차 범위 밖 복습' 단원에 편성
  5) head.html·v6.js의 회차·앱·코멘트 수 표기 갱신 (101 → 102)

마스킹: 저장소 기존 마스킹 목록에 있는 급우 호명 1건(지우), 교사 이름 1건(혜정)을 ○○로.
  이름 여부가 불확실한 호격 1건(유아야)도 ○○로 가렸다.
  그 밖에 전화번호·메일·학번은 원문에 없다. 문장·잡담·잘린 끝은 그대로 둔다.

실행: python3 tools_add_bio1008_1205.py [원본경로]
"""
import json, os, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1] if len(sys.argv) > 1 else '/workspace/work/bio_1008_p6.txt'
ID = 'h20261008p6bio'
DATE = '2026-10-08'
TITLE = '10/08 6교시 생명과학 — 항상성·자율신경 복습과 시험 안내'
SOURCE = "사용자 업로드 원음 STT(2026-10-08 15:21 시작) · 끝 '화9'에서 잘림"

MASKS = [
    ('지우. 야.', '○○. 야.'),
    ('혜정 선생님', '○○ 선생님'),
    ('유아야', '○○야'),
]


def load(name):
    return json.load(open(os.path.join(ROOT, 'data', name), encoding='utf-8'))


def dump(obj, name):
    json.dump(obj, open(os.path.join(ROOT, 'data', name), 'w', encoding='utf-8'),
              ensure_ascii=False, separators=(',', ':'))


raw_body = open(SRC, encoding='utf-8').read()
lines = raw_body.split('\n')
assert lines[0].startswith('**2026년 10월 8일'), lines[0][:40]
body = '\n'.join(lines[1:]).strip()
for a, b in MASKS:
    assert a in body, '마스킹 대상 없음: ' + a
    body = body.replace(a, b)
assert '지우' not in body and '혜정' not in body and '유아야' not in body
assert body.endswith('화9'), body[-20:]

# 1) raw.json -------------------------------------------------------------
raw = load('raw.json')
if not any(t['id'] == ID for t in raw['transcripts']):
    raw['transcripts'].insert(0, {
        'id': ID, 'date': DATE, 'period': 6, 'subject': '생명과학',
        'title': TITLE, 'source': SOURCE, 'chars': len(body), 'body': body,
    })
else:
    for t in raw['transcripts']:
        if t['id'] == ID:
            t.update({'chars': len(body), 'body': body, 'source': SOURCE, 'title': TITLE})

ORDER = ['독서와작문', '물리학Ⅰ', '정치', '영어Ⅱ', '생명과학', '미적분Ⅰ', '법과사회']
raw['transcripts'] = [t for t in raw['transcripts'] if t['subject'] in ORDER]
tr = raw['transcripts']
chars = sum(len(t['body']) for t in tr if not t['id'].startswith('tapp'))
cov = raw.setdefault('coverage', {})
cov['lessons'] = len(tr)
cov['first'] = min(t['date'] for t in tr)
cov['last'] = max(t['date'] for t in tr)
cov['chars'] = chars
cov['note'] = ('chars = 앱 HTML 전재(tapp*) 제외 전사 본문 합계(2026-12-04 중복 2쌍 통합·마스킹 보완 후 재계산, '
               '2026-12-05 10/08 6교시 생명과학 추가 반영)')
mk = raw.setdefault('masking', {})
mk['names'] = mk.get('names', 0) + 3
mk.setdefault('added_2026_12_05', [
    '10/08 6교시 생명과학 사용자 업로드 전사본: 급우 호명 1건·교사 이름 1건 ○○ 처리',
    "이름 여부가 불확실한 호격 1건('○○야')도 ○○ 처리",
])
dump(raw, 'raw.json')

# 2) comments.json --------------------------------------------------------
CM = [
    ('scope', '시험 범위·일정', '자, 시험 보면 여기까지. 우리는. 날은. 화요일날.',
     '시험 범위는 여기까지이고, 시험은 화요일에 봅니다.',
     '10/08 회차에서 다음 시험 범위를 잘라 준 장면. 2차고사(12/07~09) 일정과는 별개다.'),
    ('key', '교과서 우선', '교과서에 집중하시고요. 교과서. 에도 중요 표시를 했으니 교과서를 우선으로 봐야 되겠죠.',
     '문제집보다 교과서에 집중하고, 교과서에 표시한 중요 부분을 우선해서 보라고 했습니다.',
     '문제집을 보다 교과서를 소홀히 하기 쉽다고 짚은 장면.'),
    ('exam', '교과서 문제 30문항·30점',
     '교과서 문제가 몇 개라고요? 총. 30개. 30점. 교과식으로 주어진 문제. 교과식이 아니고 단답형으로 주어진 점수.',
     '교과서 문제 30개가 30점, 단답형으로 출제된다고 했습니다.',
     '10/08 회차의 안내 — 2차고사 출제 예고가 아니다.'),
    ('key', '중요 표시 글씨', '진하게. 칠해진 글씨는 중요 표시되어 있는 중요한 글씨들은 꼭 한 번씩 읽어라.',
     '진하게 칠해진 중요 표시 글씨는 꼭 한 번씩 읽으라고 했습니다.',
     '교과서에 해 둔 표시를 그대로 훑으라는 지시.'),
    ('exam', '서술형 마지막 = 척수',
     '제일 마지막 선답 서술형 마지막 문제는 척수. 예요. 신경. 지금이 바로이 요건 척수 문제고요. 척수 문제에서는 연합경이 없는 거야.',
     '서술형 마지막 문제는 척수 반사이고, 척수에는 연합뉴런이 없다고 짚었습니다.',
     '10/08 회차의 안내 — 2차고사 출제 예고가 아니다.'),
    ('exam', '뉴런 3종 그림',
     '지금 뉴런은 세 가지가 있다고 했네. 어떤 것이 감각. 연합 뉴런, 운동 뉴런 세 가지를 그림으로 나타내서 표시할 수 있느냐',
     '감각·연합·운동 뉴런 세 가지를 그림으로 표시할 수 있는지 묻는 문제가 나온다고 했습니다.',
     '10/08 회차의 안내 — 2차고사 출제 예고가 아니다.'),
    ('task', '지난 시험 문제 회수', '답은 안 가르쳐 줄 거야. 답은 안 가르쳐 줄 거야. 답 풀면 안 돼요. 걷어가려고요.',
     '나눠 준 지난 시험 문제는 답을 알려주지 않고 회수한다고 했습니다.',
     '시험 문제 사전 유출로 보이지 않게 하려는 설명도 함께 했다.'),
    ('key', '여름 행동이 느린 이유', '여름에, 여름이, 여름에 열을 안 내려고 천천히 움직이는 거예요.',
     '여름에 행동이 느린 것은 열 발생을 줄이려는 것이라고 설명했습니다.',
     '체온 조절과 행동을 연결해 짚은 장면.'),
    ('key', '열 발산량 증가', '열이 날아가라고 하는 것이 뭐라고 그래요? 열 발산량 증가라고 하죠.',
     '더울 때 피부 혈관이 확장되어 열 발산량이 증가한다고 정리했습니다.',
     '추울 때와 방향이 반대라는 점을 함께 확인.'),
]
for _t, _topic, q, _c, _n in CM:
    assert q in body, '인용문이 전사본에 없음: ' + q[:30]

cs = load('comments.json')
have = {c['id'] for c in cs['comments']}
for i, (typ, topic, quote, clean, note) in enumerate(CM, start=181):
    cid = 'c%03d' % i
    if cid in have:
        continue
    cs['comments'].append({
        'id': cid, 'lec': ID, 'subj': '생명과학', 'date': DATE, 'p': 6,
        'type': typ, 'topic': topic, 'clean': clean, 'quote': quote, 'note': note,
    })
cs['meta']['count'] = len(cs['comments'])
cs['meta']['sources'] = '102회차 전사본 + AI 해설 102회차'
cs['meta']['updated'] = '2026-12-05'
dump(cs, 'comments.json')

# 3) origins.json ---------------------------------------------------------
og = load('origins.json')
og['sessions'][ID] = {
    'status': 'missing', 'perplexity': [], 'baze': [],
    'note': '사용자 업로드 원음 전사만 확보 — 원본 세션 링크 미확인',
    'evidence': ['work/bio_1008_p6.txt (2026-10-08 15:21 6교시 녹음 전사)'],
}
dump(og, 'origins.json')

# 4) courses.json ---------------------------------------------------------
co = load('courses.json')
bio = next(c for c in co['courses'] if c['subj'] == '생명과학')
if not any(l == ID for ch in bio['chapters'] for l in ch['lectures']):
    ch = {'id': '생명과학-10a', 'unit': '2차 범위 밖 복습',
          'title': '10/08 6교시 — 항상성·자율신경(120~199쪽 이전 단원)', 'lectures': [ID]}
    idx = next((i for i, c in enumerate(bio['chapters']) if c['id'] == '생명과학-10'), len(bio['chapters']))
    bio['chapters'].insert(idx, ch)
dump(co, 'courses.json')

# 5) 화면 표기 -------------------------------------------------------------
head = open(os.path.join(ROOT, 'src', 'head.html'), encoding='utf-8').read()
head = head.replace('7과목 강의 101개·내장 학습앱 101개·선생님 코멘트 180건',
                    '7과목 강의 102개·내장 학습앱 102개·선생님 코멘트 %d건' % len(cs['comments']))
open(os.path.join(ROOT, 'src', 'head.html'), 'w', encoding='utf-8').write(head)

js = open(os.path.join(ROOT, 'src', 'v6.js'), encoding='utf-8').read()
js = js.replace('// 회차별 내장 학습앱 100개', '// 회차별 내장 학습앱 102개')
js = js.replace('/* --------------------------- 회차별 학습앱 100개 --------------------------- */',
                '/* --------------------------- 회차별 학습앱 102개 --------------------------- */')
open(os.path.join(ROOT, 'src', 'v6.js'), 'w', encoding='utf-8').write(js)

print('transcripts', len(tr), '| comments', len(cs['comments']), '| chars', chars,
      '| first', cov['first'], '| body', len(body))
