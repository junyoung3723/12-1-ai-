# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-05 · 미적분Ⅰ 참고 회차 2건을 앱 데이터에 추가한다 (102 → 104회차).

추가 회차
  1) m1123p9calc  — 11/23 녹음(14:30 시작) 후반 87분~ 구간의 미적분 수업.
     앞 36분은 이미 m1123p5phys(물리학Ⅰ)로 반영돼 있어, 남은 미적분 구간만 떼어 낸다.
     원본: artifacts/manus-q-audio-transcripts-2026-12-03/manus-q-transcript-11.23...5영어.txt
  2) m1201p3calc1 — 12/01 3교시 옆반(1반) 미적분. 전체 52분 중 6:19~22:14만 전사된 부분본.
     원본: 같은 폴더의 manus-q-transcript-12.1...3미적(1반).txt (이미 ○○ 마스킹됨)

두 회차 모두 2026-12-04 v33 배포 때 '4MB 단일 요청 상한' 때문에 앱에서 빠졌던 자료다.
(v33 노트: "참고 회차 2건(m1201p3calc1 1반 미적·m1123p9calc 후반 미적)은 앱에서 제외")
지금은 분할 배포로 상한이 풀려 다시 넣는다.

하는 일
  1) raw.json      : transcripts[] 2건 추가 + coverage 갱신 + masking 기록
  2) comments.json : 전사본에서 뽑은 선생님 코멘트 11건 추가
  3) ai_notes.json : 두 회차 AI 해설 신규
  4) origins.json  : 원음 전사만 확보(status=missing)로 등록
  5) courses.json  : m1123p9calc → calc-c2(Ⅲ. 적분·정적분과 넓이), m1201p3calc1 → 미적분Ⅰ-12 신설
  6) 화면 표기      : 102 → 104 (head.html·v6.js), comments meta 갱신
  (회차별 학습앱은 tools_session_apps_1205.py가 raw·ai·comments에서 다시 만든다)

실행: python3 tools_add_mijeok_refs_1205.py
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
AUDIO = os.path.join(REPO, 'artifacts', 'manus-q-audio-transcripts-2026-12-03')

TS = re.compile(r'^\[(\d+):(\d+)\.\d+ - (\d+):(\d+)\.\d+\]\s*(.*)')


def paragraphs(pairs, per=260):
    """(초, 문장) 목록 → 앱 본문(타임스탬프 제거, 260자 안팎 문단)."""
    out, buf, n = [], [], 0
    for _sec, line in pairs:
        line = line.strip()
        if not line:
            continue
        buf.append(line)
        n += len(line)
        if n >= per:
            out.append(' '.join(buf))
            buf, n = [], 0
    if buf:
        out.append(' '.join(buf))
    return '\n'.join(out)


def read_segment(path, seg=0, sec_from=0, sec_to=None):
    """전사 TXT에서 (세그먼트, 초구간)만 뽑는다. 타임스탬프가 0으로 돌아가면 세그먼트 +1."""
    cur, prev, pairs = 0, -1, []
    for raw in open(path, encoding='utf-8'):
        m = TS.match(raw.strip())
        if not m:
            continue
        sec = int(m.group(1)) * 60 + int(m.group(2))
        if prev >= 0 and sec < prev - 60:
            cur += 1
        prev = sec
        if cur != seg or sec < sec_from:
            continue
        if sec_to is not None and sec > sec_to:
            continue
        pairs.append((sec, m.group(5)))
    return pairs


def read_file_all(path):
    pairs = []
    for raw in open(path, encoding='utf-8'):
        m = TS.match(raw.strip())
        if m:
            pairs.append((int(m.group(1)) * 60 + int(m.group(2)), m.group(5)))
    return pairs


# 1) 본문 -----------------------------------------------------------------
A_P = read_segment(os.path.join(AUDIO, 'manus-q-transcript-11.23...5영어.txt'), 0, 87 * 60 + 16)
A_P += read_segment(os.path.join(AUDIO, 'manus-q-transcript-11.23...5영어.txt'), 1, 0, 165)
A = paragraphs(A_P)

B_P = read_file_all(os.path.join(AUDIO, 'manus-q-transcript-12.1...3미적(1반).txt'))
B = paragraphs(B_P)
MASK_B = [('세민이', '○○이'), ('태탄이', '○○이'), ('민우가', '○○가'), ('회찬이', '○○이')]
for a_, b_ in MASK_B:
    B = B.replace(a_, b_)
assert B.endswith('많이 먹었다.'), B[-40:]

A_ID, A_DATE, A_TITLE = 'm1123p9calc', '2026-11-23', '11/23 녹음 후반부 미적분Ⅰ — 정적분과 넓이(이차·삼차함수)에서 두 곡선 사이 넓이까지'
A_SRC = ("원음 전사(마누스 큐 · whisper, 2026-12-03) · 11/23 14:30 시작 녹음의 87분 이후 구간 — "
         "같은 파일 앞 36분은 물리학Ⅰ(m1123p5phys)로 반영, 교시 미상")
B_ID, B_DATE, B_TITLE = 'm1201p3calc1', '2026-12-01', '12/01 3교시(옆반 1반) 미적분Ⅰ — 시험 범위·교과서 중심 안내 (부분 전사)'
B_SRC = ("원음 전사(마누스 큐, 2026-12-03) · 52분 녹음 중 6:19~22:14만 전사된 부분본 · "
         "옆반(1반) 자료 — 본인 시간표 아님")

# 2) AI 해설 ---------------------------------------------------------------
AI = {}
AI[A_ID] = {
    'line': '넓이는 ∫(위 − 아래), x축 아래 구간은 부호를 바꿔 더한다 — 교차하면 교점에서 구간 분할.',
    'concept': (
        '11/23 14:30에 시작한 녹음의 후반부(87분 이후)에 잡힌 미적분 수업입니다. 앞 36분은 물리학Ⅰ 파동·이중 슬릿 수업이라 '
        'm1123p5phys로 따로 들어가 있고, 여기 담긴 것은 그 뒤에 이어진 Ⅲ. 적분 「정적분과 넓이」 문제 풀이입니다. '
        '교시는 전사본만으로 확정되지 않습니다.\n\n'
        '첫 문제는 닫힌구간 [1, 3]에서 이차함수와 x축으로 둘러싸인 넓이였습니다. 선생님은 <b>그림부터 그리라</b>고 반복했습니다. '
        '식을 -x(x-2)로 묶어 x축과 만나는 점 0과 2를 찾고, 주어진 구간 [1, 3]을 보면 1~2는 곡선이 x축 위, 2~3은 아래입니다. '
        '정적분을 그대로 하면 아래 구간이 음수로 잡혀 상쇄되지만, 넓이는 상쇄가 아니라 <b>절댓값의 합</b>이므로 아래 구간에는 '
        '마이너스를 한 번 붙여 더해야 합니다. 계산은 위끝 대입 값에서 아래끝 대입 값을 빼는 방식으로, 빼는 식 전체를 괄호로 '
        '묶어야 한다고 거듭 짚었습니다. 이 문제의 답은 2입니다.\n\n'
        '두 번째는 삼차함수 x³-3x²-x+3과 x축 사이의 넓이였습니다. 인수정리로 x=1을 찾아 조립제법을 거쳐 '
        '(x-1)(x+1)(x-3)으로 인수분해하고, 근 -1·1·3에서 구간을 [-1, 1]과 [1, 3]으로 나눴습니다. 앞 구간은 위끝과 아래끝이 '
        '대칭(0을 중심으로 같음)이라 홀수차항이 0이 되고 짝수차항만 2배가 되는 성질로 2∫₀¹(-3x²+3)dx=4까지 빠르게 계산했습니다. '
        '선생님은 이 성질이 <b>위끝과 아래끝이 같을 때만</b> 통한다고 못 박았습니다. 뒤 구간 계산에서는 x축 아래로 내려간 부분의 '
        '부호를 처음에 놓쳐 값이 0으로 나왔다가, "넓이니까 여기는 마이너스"라며 바로잡았습니다. 이 장면이 이 회차에서 가장 '
        '값진 대목입니다 — 계산 실수의 정체가 적분이 아니라 부호였습니다.\n\n'
        '마지막으로 두 곡선 사이의 넓이로 넘어갔습니다. 원리는 위 곡선의 정적분에서 아래 곡선의 정적분을 빼는 것이고, '
        '같은 구간이므로 ∫(위 − 아래)dx 한 줄로 씁니다. 다만 두 곡선이 중간에서 교차하면 어느 쪽이 위인지가 바뀌므로 '
        '교점을 먼저 구해(두 식을 같다고 놓고 풀어서) 구간을 나누고, 나뉜 구간마다 위 − 아래를 다시 정해야 합니다. '
        '마이너스를 괄호 안에 모두 분배해 계산을 단순하게 바꾸는 요령도 함께 짚었습니다.\n\n'
        '수업은 "20분에 종 치지?"로 끝났고, 다음 시간에 예제 3번·문제 3번·예제 4번·문제 4번을 하고 그다음에 속도와 거리로 '
        '넘어간다고 예고했습니다. 2차고사 미적분Ⅰ 범위(Ⅱ-03 ~ Ⅲ. 적분, 87~159쪽) 안의 내용입니다.'
    ),
    'points': [
        '넓이 = <b>∫(위 곡선 − 아래 곡선)</b>, x축 아래 구간은 <b>부호를 바꿔 더한다</b>',
        '곡선이 교차하면 <b>교점에서 구간을 나누고</b> 구간마다 위·아래를 다시 판정',
        '위끝·아래끝이 대칭이면 <b>홀수차항 = 0, 짝수차항 = 2배</b> (대칭일 때만)',
        '다음 수업 예고: <b>예제 3·문제 3·예제 4·문제 4</b> → 그다음 <b>속도와 거리</b>',
    ],
    'traps': [
        'x축 아래 구간의 정적분을 그대로 더해 넓이를 0으로 만드는 실수 — 넓이는 상쇄가 아니라 절댓값의 합이다.',
        '위끝 대입 − 아래끝 대입에서 <b>괄호를 빼먹는</b> 계산 오류. 선생님도 이 회차에서 부호를 놓쳐 값을 다시 계산했다.',
        '대칭 성질(홀수차항 0)을 <b>위끝·아래끝이 다를 때</b> 쓰는 실수.',
        '두 곡선이 교차하는데 한 구간으로 한꺼번에 적분하는 실수 — 교점을 기준으로 나눠야 한다.',
    ],
    'memo': [
        '넓이 문제는 "그림 → x축과 만나는 점 → 구간별 위/아래 → 부호" 순서로 기계적으로.',
        '계산이 한 번이라도 어긋나면 부분점수만 남는다("나가리") — 검산을 습관으로.',
        '교점은 두 식을 같다고 놓고 푼다. 교차하면 위아래가 뒤집힌다.',
    ],
}
AI[B_ID] = {
    'line': '옆반(1반) 미적분 시간의 안내 — 교과서 범위를 넘지 않고, 예제·중간 마무리·대단원 마무리만 낸다.',
    'concept': (
        '12/01 3교시에 옆반(1반)에서 진행된 미적분 수업의 녹음입니다. 2학년 2반의 같은 시간은 독서와작문이라 본인 시간표의 '
        '수업은 아니고, 옆반 자료로 받은 것입니다. 52분짜리 녹음 가운데 전사된 구간은 6:19~22:14뿐이라 수업 앞부분과 '
        '후반부(문제 풀이)는 남아 있지 않습니다.\n\n'
        '남아 있는 구간은 대부분 교실 운영과 잡담이지만, 그 안에 2차고사 미적분Ⅰ 대비에 바로 쓸 수 있는 안내가 들어 있습니다. '
        '선생님은 "2학년 시험 문제는 평이하다"고 말하면서, <b>적분은 시간이 많이 걸리는 잡계산이 많으니 분수 계산을 천천히</b> '
        '하라고 했습니다. 그리고 <b>교과서 범위를 절대 벗어나지 않는다</b>며, 교과서 예제 문제와 중간 마무리·대단원 마무리 문제만 '
        '반복해서 풀라고 했습니다. 다른 문제집을 끌고 와서 되지도 않을 문제를 붙들지 말고, 할 것이 없으면 단어라도 외우라고 '
        '덧붙였습니다.\n\n'
        '같은 구간에 시험 기간 교실 이동 안내도 있습니다. 2학년 1반은 도서관, 2학년 2반은 스마트 교실, 1학년은 진로활동실, '
        '3학년은 영어실로 물건을 옮기고 그 자리에서 시험을 본다는 내용입니다. 2반 학생에게도 해당되는 안내입니다.\n\n'
        '정리하면, 이 회차는 수업 내용 자체보다 <b>미적분 시험을 어떻게 준비하라는 지시</b>로 읽는 것이 맞습니다. '
        '1반 수업에서 나온 말이라 2반 수업과 진도·설명이 다를 수 있으니, 학습은 2반 미적분 회차를 기준으로 하고 이 회차는 '
        '시험 운영·범위 확인용으로만 보세요.'
    ),
    'points': [
        '미적분 시험은 <b>교과서 범위 안에서만</b> — 예제·중간 마무리·대단원 마무리 중심',
        '적분은 <b>잡계산(분수 계산)이 많으니</b> 시간을 두고 천천히',
        '시험 기간 2학년 2반 교실은 <b>스마트 교실</b>(물건은 미리 옮겨 둠)',
        '전사본은 6:19~22:14만 남은 <b>부분 기록</b> — 문제 풀이 부분은 없음',
    ],
    'traps': [
        '다른 문제집·모의고사로 범위를 넓히는 것 — 이 안내는 "교과서만"이라고 못 박았다.',
        '적분 계산에서 분수를 급하게 약분하다 부호·계수를 틀리는 것.',
        '옆반(1반) 수업 내용을 2반 진도로 착각하는 것 — 진도·설명은 반별로 다를 수 있다.',
    ],
    'memo': [
        '미적분 대비 순서: 교과서 예제 → 중간 마무리 → 대단원 마무리.',
        '계산 문제는 시간 싸움 — 분수 계산을 천천히, 검산까지.',
        '시험 기간 2반은 스마트 교실 사용.',
    ],
}

# 3) 선생님 코멘트 ---------------------------------------------------------
CM = [
    (A_ID, '미적분Ⅰ', A_DATE, 0, 'key', '넓이 = 정적분? 부호 주의',
     '넓이를 구할 때 정적분을 그대로 쓰면 x축 아래 구간이 음수로 잡혀 상쇄되니, 구간을 나눠 부호를 맞춰야 한다고 짚었습니다.',
     '적, 어, 적분 구간이 여기 x축, 여기 밑에 있으면 음수 나올 거니까 얘하고 얘하고 분명히 상쇄될 거야',
     '적분값과 넓이를 구분하는 이 회차의 출발점.'),
    (A_ID, '미적분Ⅰ', A_DATE, 0, 'key', '그림부터, 그리고 위−아래',
     '넓이 문제는 그림을 먼저 그리고, 위에 있는 곡선에서 아래 곡선을 빼서 적분하라고 했습니다.',
     '위에 있는 곡선에서, 위 곡선에서 아래 곡선 빼고. 어떻게 하는 거야? 적분하는 거야, 적분 구간에서 A에서 B까지.',
     '두 곡선 사이 넓이의 기본형을 그 자리에서 정리한 대목.'),
    (A_ID, '미적분Ⅰ', A_DATE, 0, 'key', '교점은 두 식을 같다고 놓고',
     '두 곡선의 교점은 두 식을 같다고 놓고 풀어서 찾으라고 했습니다.',
     '교점은 어떻게 찾아? f하고 g하고 갖다 놓고 풀어서 교점을 찾아야지.',
     '교차하는 곡선 넓이의 첫 단계.'),
    (A_ID, '미적분Ⅰ', A_DATE, 0, 'key', '대칭 구간일 때만 홀수차항 0',
     '위끝과 아래끝이 같을 때만 홀수차항이 0이 되어 계산을 줄일 수 있다고 못 박았습니다.',
     '아무 때나 되는 건 아니고 위끝하고 아래 끝 똑같을 때만 갈 수 있다고.',
     '삼차함수 [-1,1] 구간을 2배로 계산한 근거.'),
    (A_ID, '미적분Ⅰ', A_DATE, 0, 'trap', '계산 한 번 어긋나면 나가리',
     '계산이 한 번이라도 어긋나면 점수가 무너진다며 검산을 강조했습니다.',
     '보시다시피 계산이 한 번이라도 어긋나면 어떻게 돼요? 나가리 돼요.',
     '실제로 이 회차에서 부호를 놓쳐 값을 다시 계산했습니다.'),
    (A_ID, '미적분Ⅰ', A_DATE, 0, 'task', '다음 시간 범위 예고',
     '다음 시간에 예제 3번·문제 3번·예제 4번·문제 4번을 하고, 그다음에 속도와 거리로 넘어간다고 예고했습니다.',
     '여기에서 예제 3번, 문제 3번, 예제 4번, 문제 4번. 몇 개 안 되지만 그래프 그려야지, 적분해야지, 계산해야지.',
     '2차고사 범위(Ⅲ. 적분) 안의 진도 예고.'),
    (B_ID, '미적분Ⅰ', B_DATE, 3, 'exam', '2학년 미적분 시험은 평이',
     '2학년 미적분 시험은 평이한 편이라고 했습니다.',
     '2학년 거는 시험 문제는 평이한데요.',
     '옆반(1반) 수업에서 나온 2학년 시험 난이도 언급 — 반별 차이는 확인되지 않음.'),
    (B_ID, '미적분Ⅰ', B_DATE, 3, 'key', '적분은 잡계산 — 천천히',
     '적분은 시간이 많이 걸리는 잡계산이 많으니 분수 계산을 천천히 하라고 했습니다.',
     '니들도 알다시피 적분이 상당히 시간이 많이 걸리는 잡계산이 많아서.',
     '계산 속도보다 정확도를 요구한 대목.'),
    (B_ID, '미적분Ⅰ', B_DATE, 3, 'scope', '교과서 범위를 벗어나지 않음',
     '시험은 교과서 범위를 절대 벗어나지 않는다고 못 박았습니다.',
     '그리고 절대 교과서 범위를 벗어나서 출제하지 않아요.',
     '시험 범위를 좁혀 주는 핵심 안내.'),
    (B_ID, '미적분Ⅰ', B_DATE, 3, 'key', '예제·중간 마무리·대단원 마무리만',
     '교과서 예제 문제와 중간 마무리, 대단원 마무리 문제만 반복해서 풀라고 했습니다.',
     '교과서 예제 문제, 중간 마무리, 대단원 마무리만 주구장창 풀어요.',
     '남은 기간 문제 선택 기준.'),
    (B_ID, '미적분Ⅰ', B_DATE, 3, 'exam', '2학년 2반은 스마트 교실',
     '시험 기간에 2학년 2반은 스마트 교실로 물건을 옮기고 그 자리에서 시험을 본다고 안내했습니다.',
     '2학년 2반은 스마트 교실로 갈 거야.',
     '2반 학생에게도 해당되는 시험 기간 교실 안내.'),
]


def load(name):
    return json.load(open(os.path.join(ROOT, 'data', name), encoding='utf-8'))


def dump(obj, name):
    json.dump(obj, open(os.path.join(ROOT, 'data', name), 'w', encoding='utf-8'),
              ensure_ascii=False, separators=(',', ':'))


# 검증: 인용문이 본문에 실제로 있는지
for _l, _s, _d, _p, _t, _tp, _c, _q, _n in CM:
    body = A if _l == A_ID else B
    assert _q in body, '인용문이 전사본에 없음: ' + _q[:40]

# 1) raw.json -------------------------------------------------------------
raw = load('raw.json')
tr = raw['transcripts']
have = {t['id'] for t in tr}
if A_ID not in have:
    i = next(i for i, t in enumerate(tr) if t['id'] == 'm1123p5phys')
    tr.insert(i + 1, {'id': A_ID, 'date': A_DATE, 'period': 0, 'subject': '미적분Ⅰ',
                      'title': A_TITLE, 'source': A_SRC, 'chars': len(A), 'body': A})
if B_ID not in have:
    i = next(i for i, t in enumerate(tr) if t['id'] == 'bz1201kor')
    tr.insert(i + 1, {'id': B_ID, 'date': B_DATE, 'period': 3, 'subject': '미적분Ⅰ',
                      'title': B_TITLE, 'source': B_SRC, 'chars': len(B), 'body': B,
                      'note': '옆반(1반) 자료 — 본인 시간표 아님 · 52분 중 6:19~22:14 부분 전사'})

chars = sum(len(t['body']) for t in tr if not t['id'].startswith('tapp'))
cov = raw['coverage']
cov['lessons'] = len(tr)
cov['first'] = min(t['date'] for t in tr)
cov['last'] = max(t['date'] for t in tr)
cov['chars'] = chars
cov['note'] = ('chars = 앱 HTML 전재(tapp*) 제외 전사 본문 합계(2026-12-04 중복 2쌍 통합·마스킹 보완 후 재계산, '
               '2026-12-05 10/08 6교시 생명과학 + 미적분 참고 2건(11/23 후반·12/01 1반) 추가 반영)')
mk = raw.setdefault('masking', {})
mk.setdefault('added_2026_12_05_refs', [
    '12/01 3교시 1반 미적분 전사본: 급우 호명 4건 ○○ 처리 — 나머지는 수확 시 이미 마스킹',
    '11/23 후반 미적분 전사본: 수확본이 이미 ○○ 마스킹 상태',
])
dump(raw, 'raw.json')

# 2) comments.json --------------------------------------------------------
cs = load('comments.json')
exist = {c['id'] for c in cs['comments']}
n = 189
for lec, subj, date, p, typ, topic, clean, quote, note in CM:
    n += 1
    cid = 'c%03d' % n
    if cid in exist:
        continue
    cs['comments'].append({'id': cid, 'lec': lec, 'subj': subj, 'date': date, 'p': p,
                           'type': typ, 'topic': topic, 'clean': clean, 'quote': quote, 'note': note})
cs['meta']['count'] = len(cs['comments'])
cs['meta']['sources'] = '104회차 전사본 + AI 해설 104회차'
cs['meta']['updated'] = '2026-12-05'
cs['meta']['merge_note'] = (cs['meta'].get('merge_note', '') +
                            ' 2026-12-05: 미적분 참고 2건(11/23 후반·12/01 1반) 추가로 전사·학습앱·AI 해설 104개 1:1.')
dump(cs, 'comments.json')

# 3) ai_notes.json --------------------------------------------------------
ai = load('ai_notes.json')
ai[A_ID] = AI[A_ID]
ai[B_ID] = AI[B_ID]
dump(ai, 'ai_notes.json')

# 4) origins.json ---------------------------------------------------------
og = load('origins.json')
og['sessions'][A_ID] = {
    'status': 'missing', 'perplexity': [], 'baze': [],
    'note': '기기 녹음 원음(마누스 큐 whisper 전사)만 확보 — 세션 링크 없음. 2026-12-04 v33 배포 때 4MB 상한으로 빠졌던 참고 회차.',
    'evidence': ['artifacts/manus-q-audio-transcripts-2026-12-03/manus-q-transcript-11.23...5영어.txt (87분 이후 구간)'],
}
og['sessions'][B_ID] = {
    'status': 'missing', 'perplexity': [], 'baze': [],
    'note': '옆반(1반) 녹음 원음 전사만 확보 — 52분 중 6:19~22:14 부분 전사. 세션 링크 없음.',
    'evidence': ['artifacts/manus-q-audio-transcripts-2026-12-03/manus-q-transcript-12.1...3미적(1반).txt'],
}
og.setdefault('meta', {})['refs_2026_12_05'] = 'v33에서 4MB 상한으로 제외했던 참고 회차 2건을 분할 배포 이후 다시 등록.'
dump(og, 'origins.json')

# 5) courses.json ---------------------------------------------------------
co = load('courses.json')
calc = next(c for c in co['courses'] if c['subj'] == '미적분Ⅰ')
c2 = next(ch for ch in calc['chapters'] if ch['id'] == 'calc-c2')
if A_ID not in c2['lectures']:
    c2['lectures'].append(A_ID)
if not any(ch['id'] == '미적분Ⅰ-12' for ch in calc['chapters']):
    calc['chapters'].append({'id': '미적분Ⅰ-12', 'unit': 'Ⅲ. 적분',
                             'title': '12월 회차 — 12/01 3교시(옆반 1반) 미적분 시험 안내',
                             'lectures': [B_ID]})
co['meta']['updated'] = '2026-12-05'
co['meta']['note'] = co['meta']['note'] + ' 2026-12-05: 미적분 참고 2건 편성(11/23 후반 → calc-c2, 12/01 1반 → 미적분Ⅰ-12).'
dump(co, 'courses.json')

# 6) 화면 표기 -------------------------------------------------------------
head_p = os.path.join(ROOT, 'src', 'head.html')
head = open(head_p, encoding='utf-8').read()
head = head.replace('7과목 강의 102개·내장 학습앱 102개·선생님 코멘트 189건',
                    '7과목 강의 104개·내장 학습앱 104개·선생님 코멘트 %d건' % len(cs['comments']))
open(head_p, 'w', encoding='utf-8').write(head)

js_p = os.path.join(ROOT, 'src', 'v6.js')
js = open(js_p, encoding='utf-8').read()
js = js.replace('// 회차별 내장 학습앱 102개', '// 회차별 내장 학습앱 104개')
js = js.replace('/* --------------------------- 회차별 학습앱 102개 --------------------------- */',
                '/* --------------------------- 회차별 학습앱 104개 --------------------------- */')
open(js_p, 'w', encoding='utf-8').write(js)

print('transcripts', len(tr), '| A', len(A), 'chars | B', len(B), 'chars')
print('comments', len(cs['comments']), '| ai', len(ai), '| origins', len(og['sessions']))
