# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-06 · 사용자 업로드 원음 STT 33건 중 '중복 아님 · 2차고사 6과목 시험 내용' 5건을 앱 데이터에 넣는다.

반영(신규 회차 5):
  u1026bio      2026-10-26(월) 방과후 생명과학  생과-*.m4a  (16:52~17:40, 48분)
  u1123p5eng    2026-11-23(월) 5교시 영어Ⅱ      영러-*.m4a  (13:50~14:39)
  u1123p7kor    2026-11-23(월) 7교시 독서와작문  7국어-*.m4a (15:34~16:07)
  u1123p1qphys  2026-11-23(월) 1교시 직후 물리 질문  물리 질문-*.m4a (09:37~09:40)
  ux1124calc    날짜 미상(5교시) 미적분Ⅰ        5 수학(2-*.txt (녹음 시각 없음)

하는 일
  1) raw.json      : transcripts[] 5건 추가 + coverage 갱신 + masking 기록
  2) courses.json  : 4개 과목 '11월 수업' 단원에 추가, 생명과학은 '2차 범위 밖 예습' 단원 신설
  3) origins.json  : 원본 세션 링크 없음(status=missing) 등록
  4) comments.json : 전사본에서 뽑은 선생님 코멘트 20건 추가(인용문 전사본 존재 검증)

마스킹: 급우 호명(최원영·조소윤·서연·전예준·지우·초영)과 교사 호칭(룰리)을 ○○로.
실행: python3 tools_add_1206_uploads.py
"""
import json, os, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
BODIES = '/workspace/work/new-1206/bodies'

NEW = [
    dict(id='u1026bio', date='2026-10-26', period=0, subject='생명과학',
         title='10/26 방과후 생명과학 — 유전 단원 예습(감수분열·비분리)과 시험 안내',
         source='사용자 업로드 원음 STT(2026-10-26 16:52 시작, 48분) · 생과-*.m4a'),
    dict(id='u1123p1qphys', date='2026-11-23', period=1, subject='물리학Ⅰ',
         title='11/23 1교시 직후 물리 질문 — 빛시계·길이 수축(3분)',
         source='사용자 업로드 원음 STT(2026-11-23 09:37 시작, 3분) · 물리 질문-*.m4a'),
    dict(id='u1123p5eng', date='2026-11-23', period=5, subject='영어Ⅱ',
         title='11/23 5교시 영어Ⅱ — 수리할 권리(Right to Repair) 지문과 to부정사·수동태',
         source='사용자 업로드 원음 STT(2026-11-23 13:50 시작, 49분) · 영러-*.m4a'),
    dict(id='u1123p7kor', date='2026-11-23', period=7, subject='독서와작문',
         title='11/23 7교시 독서와작문 — 「안테나를 내 안으로」 수필과 6단원 주제 통합 개관',
         source='사용자 업로드 원음 STT(2026-11-23 15:34 시작, 33분) · 7국어-*.m4a'),
    dict(id='ux1124calc', date='2026-11-24', period=0, subject='미적분Ⅰ',
         title='날짜 미상 — 미적분Ⅰ 정적분 계산·절댓값·우함수/기함수(5교시 녹음)',
         source='사용자 업로드 원음 STT · 5 수학(2-*.txt · 녹음 시각이 남아 있지 않아 날짜 미상'),
]

MASK_NOTE = ('2026-12-06 사용자 업로드분 5회차: 급우 호명(최원영·조소윤·서연·전예준·지우·초영)과 '
             '교사 호칭 1건(룰리)을 ○○ 처리')


def load(name):
    return json.load(open(os.path.join(ROOT, 'data', name), encoding='utf-8'))


def dump(obj, name):
    json.dump(obj, open(os.path.join(ROOT, 'data', name), 'w', encoding='utf-8'),
              ensure_ascii=False, separators=(',', ':'))


# 1) raw.json -------------------------------------------------------------
raw = load('raw.json')
have = {t['id'] for t in raw['transcripts']}
for n in NEW:
    body = open(os.path.join(BODIES, n['id'] + '.txt'), encoding='utf-8').read().strip()
    assert len(body) > 500, (n['id'], len(body))
    for bad in ('최원영', '조소윤', '서연', '전예준', '예준', '지우', '초영', '룰리'):
        assert bad not in body, (n['id'], bad)
    rec = dict(id=n['id'], date=n['date'], period=n['period'], subject=n['subject'],
               title=n['title'], source=n['source'], chars=len(body), body=body)
    if n['id'] in have:
        for t in raw['transcripts']:
            if t['id'] == n['id']:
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
cov['note'] = ('chars = 앱 HTML 전재(tapp*) 제외 전사 본문 합계 — 2026-12-06 사용자 업로드 5회차'
               '(생명과학 10/26·영어Ⅱ 11/23 5교시·독서 11/23 7교시·물리 질문·미적분 날짜 미상) 반영')
mk = raw.setdefault('masking', {})
mk['names'] = mk.get('names', 0) + 7
mk.setdefault('added_2026_12_06', [MASK_NOTE])
dump(raw, 'raw.json')
print('raw: transcripts', len(tr), '| first', cov['first'], '| last', cov['last'], '| chars', cov['chars'])

# 2) courses.json ---------------------------------------------------------
co = load('courses.json')
by = {c['subj']: c for c in co['courses']}
APPEND = [('영어Ⅱ', '영어Ⅱ-11', 'u1123p5eng'),
          ('독서와작문', '독서와작문-11', 'u1123p7kor'),
          ('물리학Ⅰ', '물리학Ⅰ-11', 'u1123p1qphys'),
          ('미적분Ⅰ', '미적분Ⅰ-11', 'ux1124calc')]
for subj, chid, lid in APPEND:
    chs = by[subj]['chapters']
    ch = next((c for c in chs if c['id'] == chid), None)
    if ch is None:
        ch = {'id': chid, 'unit': '11월 수업', 'title': '11월 회차', 'lectures': []}
        chs.append(ch)
    if lid not in ch['lectures']:
        ch['lectures'].append(lid)
bio = by['생명과학']
if not any(c['id'] == '생명과학-10b' for c in bio['chapters']):
    idx = next((i for i, c in enumerate(bio['chapters']) if c['id'] == '생명과학-10a'), len(bio['chapters']))
    bio['chapters'].insert(idx + 1, {
        'id': '생명과학-10b', 'unit': '2차 범위 밖 예습',
        'title': '10/26 방과후 — 유전 단원 예습(완자 222~253쪽)과 발표·시험 안내',
        'lectures': ['u1026bio']})
dump(co, 'courses.json')
placed = {l for c in co['courses'] for ch in c['chapters'] for l in ch['lectures']}
print('courses: 배치', len(placed), '| 미배치', sorted({t['id'] for t in tr} - placed))

# 3) origins.json ---------------------------------------------------------
og = load('origins.json')
for n in NEW:
    og['sessions'][n['id']] = {
        'status': 'missing', 'perplexity': [], 'baze': [],
        'note': '사용자 업로드 원음 전사만 확보 — 원본 세션 링크 없음',
        'evidence': [n['source']],
    }
dump(og, 'origins.json')

# 4) comments.json --------------------------------------------------------
CM = [
    # (회차, 유형, 주제, 인용, 정제문, 비고)
    ('u1026bio', 'scope', '유전 단원 쪽수',
     '아이고 우리 책으로 한번 봐 봐 어디 지금 224쪽부터 224쪽부터 책으로 한번 봐 봐 완자책 224쪽부터 시작해서 어디까지냐면 250원 253쪽까지',
     '유전 단원은 교과서 224쪽(완자 222쪽)부터 253쪽까지라고 범위를 잘라 줬습니다.',
     '2차고사 범위(120~199쪽) 밖 예습 단원 — 3차고사·수능 대비 선행.'),
    ('u1026bio', 'exam', '3점 4문항 배점',
     '50점 중에 3점짜리가 네 문제가 나오는',
     '50점 중 3점짜리 네 문항이 이 짧은 유전 단원에서 나온다고 배점을 계산해 보였습니다.',
     '2차고사가 아닌 3학년 모의 기준 설명 — 단원 비중을 체감시키려는 예시.'),
    ('u1026bio', 'exam', '특목고용 변별 문항',
     '그래서 어 이쪽에서는 특목고 애들이 접근해서 특목고의 아이들만 풀게끔 나오는 문제가 있어요.',
     '유전 단원에는 특목고 학생만 풀도록 낸 변별 문항이 있다고 했습니다.',
     '단원 난도를 미리 알려 준 장면.'),
    ('u1026bio', 'task', '독후 발표·재시험',
     '내일 뭐 재시험 보는 것은 특별히 어려움은 없고 어려운 거 없고 그냥 볼 수 있는 문제라고 생각해.',
     '재시험은 어렵지 않게 낸다고 예고했습니다.',
     '발표 자료(PPT)에서만 시험 문제를 낸다고 한 규칙과 함께 나온 말.'),
    ('u1026bio', 'key', '유전 문제가 어려운 지점',
     '이게 이제 애들이 나중에 시험 문제가 되면 나중에 엄청 어려워해.',
     '비분리 그림이 시험 문제로 나오면 학생들이 가장 어려워한다고 짚었습니다.',
     '감수분열 그림을 직접 그려 가며 설명한 직후.'),
    ('u1123p5eng', 'key', '과거분사 = 형용사',
     '과거 분사로 쓰면 얘는 형용사의 의미가 있어요.',
     '명사 앞의 과거분사는 형용사 역할을 한다고 짚었습니다.',
     '“damaged devices”를 주격 보어·형용사로 읽는 근거.'),
    ('u1123p5eng', 'key', '문장이 길어도 2형식',
     '그쪽으로 설명해 주는 이 대 전체는 뭐라며 문장이 길긴 하지만 주격 보어야.',
     '주어를 설명하는 긴 어구 전체가 주격 보어이고, 문장은 2형식이라고 했습니다.',
     '형식 판별 문제의 핵심.'),
    ('u1123p5eng', 'key', 'to부정사 부사적 용법',
     '근데 부사적 용법의 가장 흔한 것은 목적이야?',
     '부사적 용법에서 가장 흔한 것은 목적(~하기 위해)이라고 했습니다.',
     '밑줄 친 용법과 같은 문장을 고르는 유형 대비.'),
    ('u1123p5eng', 'key', '제3자 수리점 금지',
     '고객들이 고객들이 그들의 만나진 아이템을 손들이 또 썰파리 루피얼샷 제3자의 수리샵에 맡겨지는 걸 허락하지 않는다.',
     '제조사가 소비자의 제품을 제3자 수리점에 맡기는 것을 허락하지 않는다는 문장을 짚었습니다.',
     '수동태·5형식 확인 지점(음성인식 오류 다수).'),
    ('u1123p7kor', 'exam', '킬러 문항 5개',
     '저번에 너무 쉽게 돼 가지고 약간 분별력이 없다는 느낌이 들어서 이번에 변별력을 좀 주려고 킬러 문항을 두 개 매고',
     '지난 시험이 쉬워 변별력이 없었다며 이번에는 킬러 문항을 두어 난도를 올린다고 했습니다.',
     '출제 방향을 직접 밝힌 장면.'),
    ('u1123p7kor', 'exam', '감각형 5문항',
     '그냥 딱딱 감각형으로 풀 수 있는 거는 26.',
     '26문항 가운데 감각적으로 풀 수 있는 문항은 다섯 개 정도라고 했습니다.',
     '나머지는 앞뒤 맥락을 읽어야 풀린다는 설명과 함께.'),
    ('u1123p7kor', 'scope', '수필 소단원은 범위 밖',
     '숲필은 아까 여기 있었던 것처럼 요런 식의 표현상의 특징을 가지고 있다라고 보시면 여기는 시험 문제는 안 나와요.',
     '포토에세이로 나온 수필은 표현상 특징만 보고 시험 문제는 나오지 않는다고 했습니다.',
     '195쪽 소단원 문제까지가 범위.'),
    ('u1123p7kor', 'key', '안테나의 뜻',
     '어차피 수필이기도 하고 내용 자체도 안테라를 아는 쪽으로 사용하자라는 뜻이에요.',
     '「안테나를 내 안으로」는 안테나를 나를 향하게 쓰자는 뜻이라고 정리했습니다.',
     '제목의 비유를 해석하는 지점.'),
    ('u1123p7kor', 'scope', '6단원은 주제 통합',
     '6단원 미래를 여는 독서와 장문이라고 해서 두 개가 있는데 하나만 할 거예요.',
     '6단원 두 단원 가운데 하나만 다룬다고 했습니다.',
     '주제 통합적 읽기(인류의 미래)가 시험 범위.'),
    ('u1123p1qphys', 'key', '광원의 위치',
     '그러니까 이 광원이 여기 있어야 되는데 어디 있다는 얘기야?',
     '빛시계 그림에서 광원이 어느 기준계에 있는지가 문제의 출발점이라고 되짚었습니다.',
     '1교시 수업 직후 질문 — 3분.'),
    ('u1123p1qphys', 'key', '등속 직선 운동 조건',
     '그렇지. 등속 직세 운동은 아니니까.',
     '특수상대성 이론은 등속 직선 운동(관성계)에서만 쓴다고 확인했습니다.',
     '가속 운동에는 적용할 수 없다는 조건.'),
    ('ux1124calc', 'key', '절댓값은 구간 분할',
     '절대값 감칠 때 절대 0보다 큰 구간 작은 구간 둘로 나뉘어야 된다는 거 잊으면 안 돼요.',
     '절댓값이 들어간 정적분은 0을 기준으로 구간을 나눠야 한다고 강조했습니다.',
     '|2x−1|은 x=1/2에서 부호가 바뀐다.'),
    ('ux1124calc', 'key', '함수가 다르면 못 합친다',
     '합치고 싶지만 못 합쳐.',
     '구간마다 함수가 다르면 하나로 합쳐 적분할 수 없다고 했습니다.',
     '구간을 쪼개 각각 적분해 더하는 이유.'),
    ('ux1124calc', 'key', '짝수차·홀수차 성질',
     '근데 그거 기억하는 것보다 마이축 대칭하고 무슨 차 짝수 차 Y축하고 짝수찬 기억해.',
     'y축 대칭(우함수)은 짝수 차, 원점 대칭(기함수)은 홀수 차로 묶어 기억하라고 했습니다.',
     '−a~a 적분에서 짝수차는 2배, 홀수차는 0.'),
    ('ux1124calc', 'key', '합칠 수 있으면 합친다',
     '그러니까 합칠 수 있으면 합치는 게 너무나도 좋아.',
     '구간이 이어지고 함수가 같으면 합쳐서 한 번에 적분하는 게 좋다고 했습니다.',
     '계산 실수를 줄이는 순서.'),
]

cs = load('comments.json')
bodies = {t['id']: t['body'] for t in tr}
have_ids = {c['id'] for c in cs['comments']}
next_no = max(int(c['id'][1:]) for c in cs['comments']) + 1
added = 0
for lec, typ, topic, quote, clean, note in CM:
    assert quote in bodies[lec], ('인용문 없음', lec, quote[:40])
    if any(c['lec'] == lec and c['quote'] == quote for c in cs['comments']):
        continue
    rec = next(t for t in tr if t['id'] == lec)
    cid = 'c%03d' % next_no
    next_no += 1
    cs['comments'].append({'id': cid, 'lec': lec, 'subj': rec['subject'], 'date': rec['date'],
                           'p': rec['period'], 'type': typ, 'topic': topic,
                           'clean': clean, 'quote': quote, 'note': note})
    added += 1
cs['meta']['count'] = len(cs['comments'])
cs['meta']['sources'] = '%d회차 전사본 + AI 해설 %d회차' % (len(tr), len(tr))
cs['meta']['updated'] = '2026-12-06'
cs['meta']['added_2026_12_06'] = '사용자 업로드 5회차에서 뽑은 코멘트 %d건 추가' % added
dump(cs, 'comments.json')
print('comments: +%d → %d' % (added, len(cs['comments'])))
