# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-05 · 한별 피클 PR #55·#56 수확물 앱 통합.

- PR #56 BAZE 회의록 신규 3건 → raw.json 전사 3건 추가(+원본 링크, 커리큘럼, AI 해설)
- PR #55 채팅 수확 7건 → data/harvest.json (앱 `#/tasks` 화면용)
- 새 회차에서 확인되는 선생님 코멘트 4건을 comments.json에 추가

실행: python3 tools_harvest_1205.py && python3 tools_teacher_comments_1205.py
"""
import json, os, re

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
BZ = os.path.join(REPO, 'artifacts', 'pickle-hanbyeol-baze-study-harvest', 'baze-study-records.json')
CHAT = os.path.join(REPO, 'artifacts', 'pickle-hanbyeol-chat-study-harvest', 'chat-study-records.json')
RAW = os.path.join(ROOT, 'data', 'raw.json')
ORI = os.path.join(ROOT, 'data', 'origins.json')
COU = os.path.join(ROOT, 'data', 'courses.json')
AI = os.path.join(ROOT, 'data', 'ai_notes.json')
HARV = os.path.join(ROOT, 'data', 'harvest.json')

IDS = {'bz-harvest-01': 'bzh1104calc', 'bz-harvest-02': 'bzh1112eng', 'bz-harvest-03': 'bzh1103calc'}

AI_NOTES = {
    'bzh1104calc': {
        'line': '정의역이 있는 최솟값 문제는 그래프 개형을 먼저 그리고, 정의역 밖의 극값은 버린다.',
        'concept': '도함수의 활용에서 최솟값을 구할 때 가장 많이 새는 곳은 계산이 아니라 <b>정의역</b>입니다. 정의역이 x>1로 주어지면, 극값 f(2/3)처럼 구간 밖에 있는 값은 계산할 필요가 없고 구간의 끝 f(4)와 비교해야 합니다. 두 번째 유형은 f\'(x)=12x²(x−1)처럼 <b>중근</b>이 나오는 경우로, 중근에서는 도함수의 부호가 바뀌지 않아 x=0에서 잠시 접하는 개형이 됩니다. 부호가 (−, −, +)로만 바뀌므로 최솟값은 0입니다. 세 번째는 x³−5x²+3x > −k 꼴의 부등식으로, 구간 x≥0에서의 최솟값 f(3)=−9를 찾아 −9 > −k, 곧 k>9로 정리합니다. 마지막으로 위치 x(t)를 미분하면 속도, 속도를 미분하면 가속도이고, 속력은 속도의 절댓값이라 항상 0 이상입니다.',
        'points': ['정의역이 주어지면 <b>구간 밖 극값은 계산하지 않는다</b> — x>1에서 최솟값은 f(4)=−16',
                   'f\'(x)=12x²(x−1)의 <b>중근 x=0</b>에서는 부호가 바뀌지 않는다 — 부호는 (−, −, +), 최솟값 0',
                   'x³−5x²+3x > −k (x≥0) ⇒ 구간 최솟값 f(3)=−9를 써서 <b>k>9</b>',
                   '위치 → 속도 → 가속도, <b>속력 = |속도|</b>'],
        'traps': ['정의역을 확인하지 않고 극값 f(2/3)=68/27을 계산해 시간을 버리는 실수',
                  '중근에서 부호가 바뀐다고 착각해 개형을 잘못 그리는 실수'],
        'memo': ['도함수 인수분해 → 근의 중복 확인 → 부호표 → 구간 안 값만 비교, 네 단계로 고정한다.',
                 '속도가 음수여도 속력은 양수다 — 부호 문제로 자주 틀린다.'],
    },
    'bzh1112eng': {
        'line': '제목·주제 선택형은 ‘지문에 나온 단어 수’가 아니라 ‘지문이 던진 질문과의 일치’로 고른다.',
        'concept': '이 지문은 연령에 따라 책임을 다르게 정하는 것이 적절한가를 묻습니다. 첫 문장 The question이 주어이고, 뒤의 <b>whether절</b>이 그 주어를 설명하는 보어절로 쓰였습니다. 목적절로 쓰인 whether와 구별해야 합니다. 제목 정답은 「Setting responsibility based on age — Is it appropriate?」로, set은 ‘설정하다’, based on은 ‘…에 기반한’입니다. 오답 선지들은 adult·development·democracy·age 같은 단어를 하나씩 겹쳐 놓았지만, 지문의 논점(연령 기준 책임 설정의 타당성)과 맞지 않습니다. 어휘는 mental·cognition·consistent·competent·internalizing·criminal·sufficient·efficient·mature, 표현은 be made up of / be composed of / be comprised in, be accountable for / be responsible for를 문답으로 반복했습니다.',
        'points': ['<b>whether절이 주어 The question을 설명하는 보어절</b>로 쓰인 구조 — 목적절 용법과 구별',
                   '제목 정답은 <b>“Setting responsibility based on age — Is it appropriate?”</b>',
                   '오답 선지는 <b>단어만 겹치는</b> 함정 — 논점 일치로 판정'],
        'traps': ['age가 나왔다고 aging(노화)을 고르는 함정', 'social 하나 겹쳤다고 사회 원인 지문으로 읽는 함정'],
        'memo': ['제목 문항은 선지의 단어를 지문에서 세지 말고, 지문의 질문 문장과 비교한다.',
                 'be made up of = be composed of = be comprised in / be accountable for = be responsible for로 묶어 외운다.'],
    },
    'bzh1103calc': {
        'line': '도함수(이차함수)의 부호만 읽으면 3차함수 개형이 바로 그려진다.',
        'concept': 'f\'(x)=3x²−6x를 3x(x−1)로 인수분해하면 f\'(x)=0인 x는 0과 1입니다. 값을 하나하나 대입하는 대신 <b>도함수 그래프(이차함수)의 부호</b>를 읽으면 구간별 부호가 (+, −, +)로 정해지고, 원함수는 증가–감소–증가 개형이 됩니다. x, f\'(x), f(x) 세 줄짜리 표로 정리하면 개형이 그대로 남습니다. 이 회차는 5분짜리 녹음 조각이라 앞의 최솟값 판정 회차(bzh1104calc)의 도입 예시로 보는 것이 좋습니다.',
        'points': ['f\'(x)=3x²−6x=3x(x−1) → <b>x=0, 1</b>',
                   '도함수 부호 (+, −, +) → 원함수는 <b>증가–감소–증가</b>',
                   '대입 없이 <b>부호표</b>로 개형을 정리'],
        'traps': ['도함수 근의 개수와 부호 변화 횟수를 혼동하는 실수'],
        'memo': ['x / f\'(x) / f(x) 세 줄 표를 매번 그린다 — 개형 문제는 표가 답이다.'],
    },
}

NEW_COM = [
    ('bzh1104calc', 'f(x)의 최솟값은 마이너스 16이야', 'exam', '정의역 x>1의 최솟값',
     '정의역이 x>1이면 최솟값은 f(4) = −16입니다. 구간 밖 극값은 계산하지 않습니다.',
     '정의역을 먼저 확인해야 하는 이유를 실제 계산으로 보여 준 장면. 극값 f(2/3)는 구간 밖이라 버린다.'),
    ('bzh1104calc', '제곱에서 0 나왔지. 중근이야', 'key', '중근에서는 부호가 안 바뀐다',
     '제곱에서 0이 나왔으니 중근입니다. 중근에서는 도함수의 부호가 바뀌지 않습니다.',
     'f\'(x)=12x²(x−1)의 x=0이 중근임을 짚은 장면. 부호표를 (−, −, +)로 잡는 근거.'),
    ('bzh1104calc', '속력은 속도에다가 절댓값', 'key', '속력 = |속도|',
     '속력은 속도에 절댓값을 씌운 것뿐이라 항상 양수입니다.',
     '속도와 속력을 구분한 장면. 부호를 답으로 쓰면 감점.'),
    ('bzh1112eng', 'Setting responsibility based on age', 'exam', '제목 정답 4번',
     '제목 정답은 「Setting responsibility based on age — Is it appropriate?」 4번입니다.',
     '제목 선택형 정답을 직접 확인한 장면. set = 설정하다, based on = …에 기반한.'),
    ('bzh1112eng', 'the question 이 주어야', 'key', 'whether절은 보어절',
     'the question이 주어이고, whether절이 그 주어를 설명하는 보어절입니다.',
     'whether절의 문법 역할을 구분한 장면. 목적절 용법과 헷갈리지 않게 한다.'),
    ('bzh1103calc', '여기가 플러스, 여기 마이너스, 여기 플러스', 'key', '도함수 부호 (+, −, +)',
     '부호는 여기가 플러스, 여기가 마이너스, 여기가 플러스 — (+, −, +)입니다.',
     '도함수 그래프의 부호를 읽어 3차함수 개형을 정하는 장면.'),
]


def main():
    bz = json.load(open(BZ, encoding='utf-8'))
    raw = json.load(open(RAW, encoding='utf-8'))
    have = {t['id'] for t in raw['transcripts']}
    added = 0
    for r in bz['records']:
        tid = IDS[r['id']]
        if tid in have:
            continue
        body = r['transcript_masked'].strip()
        raw['transcripts'].append({
            'id': tid, 'date': r['date'], 'period': 0, 'subject': r['subject'],
            'title': r['title'][:90],
            'source': 'BAZE 회의록(한별 피클 수확)',
            'chars': len(body), 'body': body,
        })
        added += 1
    raw['transcripts'].sort(key=lambda t: (t['date'], str(t['period'])))
    for t in raw['transcripts']:
        t['period'] = int(t['period']) if str(t['period']).isdigit() else 0
    json.dump(raw, open(RAW, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

    # 원본 링크
    o = json.load(open(ORI, encoding='utf-8'))
    for r in bz['records']:
        tid = IDS[r['id']]
        src = r.get('source', {})
        url = src.get('url') if isinstance(src, dict) else ''
        o['sessions'][tid] = {
            'status': 'linked' if url else 'partial',
            'perplexity': [],
            'baze': ([{'url': url, 'label': 'BAZE 회의록', 'title': src.get('baze_title', r['title'])}] if url else []),
            'note': '한별 피클 BAZE 회의록 전수 검사에서 새로 찾은 회차(교시 미확정).',
            'evidence': ['artifacts/pickle-hanbyeol-baze-study-harvest/baze-study-records.json'],
        }
    json.dump(o, open(ORI, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

    # 커리큘럼 — 과목별 '추가 회차' 챕터에 넣는다
    c = json.load(open(COU, encoding='utf-8'))
    for r in bz['records']:
        tid = IDS[r['id']]
        course = next(x for x in c['courses'] if x['subj'] == r['subject'])
        ch = next((x for x in course['chapters'] if x['id'] == 'extra_baze'), None)
        if not ch:
            ch = {'id': 'extra_baze', 'unit': '추가 회차', 'title': 'BAZE 회의록에서 새로 찾은 수업', 'lectures': []}
            course['chapters'].append(ch)
        if tid not in ch['lectures']:
            ch['lectures'].append(tid)
    json.dump(c, open(COU, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

    # AI 해설
    ai = json.load(open(AI, encoding='utf-8'))
    for tid, n in AI_NOTES.items():
        ai[tid] = n
    json.dump(ai, open(AI, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

    # 채팅 수확 7건 → #/tasks 화면 데이터
    chat = json.load(open(CHAT, encoding='utf-8'))
    harvest = {
        'meta': {'built': '2026-12-05',
                 'sources': ['pickle-hanbyeol 채팅 수확 7건 (PR #55)', 'BAZE 회의록 신규 3건 (PR #56)'],
                 'note': '앱에 없던 공부 데이터만 담았습니다. 급우·교사 실명은 ○○ 처리.'},
        'chat': chat.get('records', []),
        'baze': [{'id': IDS[r['id']], 'subject': r['subject'], 'date': r['date'], 'title': r['title'],
                  'chars': r['chars'], 'url': (r.get('source') or {}).get('url', ''),
                  'summary': r.get('summary', ''), 'exam_use': r.get('exam_use', '')} for r in bz['records']],
    }
    json.dump(harvest, open(HARV, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('transcripts added', added, '| total', len(raw['transcripts']))
    print('harvest chat', len(harvest['chat']), '| baze', len(harvest['baze']))
    return NEW_COM


if __name__ == '__main__':
    main()
