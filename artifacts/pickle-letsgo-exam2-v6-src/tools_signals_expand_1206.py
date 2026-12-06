#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""시험 신호를 235 → 320+로 확장한다 (v106).

- 112회차 전사본을 다시 훑어 '시험·출제·별표·밑줄·외워·범위·감점·함정'이 나온
  선생님 발화 문장을 뽑고, 기존 235건과 겹치지 않는 것만 남긴다.
- 과목별 단원 어휘로 topic을, 유형별 문장 틀로 note를 만든다. 인용은 전사 원문 그대로.
- 결과: data/comments.json (백업 data/comments_v105.json), data/comments_expand_report.json
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
CM_PATH = os.path.join(ROOT, 'data', 'comments.json')
BACKUP = os.path.join(ROOT, 'data', 'comments_v105.json')
REPORT = os.path.join(ROOT, 'data', 'comments_expand_report.json')

UNITS = {
    '독서와작문': ['제목·주제', '비판적 읽기', '악의 평범성', '로봇의 도덕적 지위', '주제 통합', '재구성', '논증', '예상 반론',
                '아렌트', '아이히만', '뉘렌베르크', '백신', '읽기', '쓰기', '주장과 근거', '매체', '어휘', '문단'],
    '물리학Ⅰ': ['전기용량', '정전기', '전기장', '자기장', '전자기 유도', '파동', '굴절', '전반사', '렌즈', '광전효과',
              '속도', '가속도', '운동량', '에너지', '힘', '충돌', '열역학', '저항', '전류', '전압'],
    '정치': ['헌법', '기본권', '입헌주의', '대통령제', '의원내각제', '국회', '정부', '법치주의', '사법부', '지방자치',
           '선거', '정치 참여', 'NGO', '국정 감사', '탄핵', '위헌법률심판', '정당', '이익집단'],
    '영어Ⅱ': ['Lesson 3', 'Lesson 4', '모의고사', '문법', '어휘', '서술형', '독해', '가정법', '관계사', '분사', '수동태',
            '도치', '지칭', '빈칸 추론', '순서 배열', '요약문'],
    '생명과학': ['항상성', '신경계', '호르몬', '세포 분열', '감수분열', '유전', '자연선택', '분류', '3역 6계', '학명',
              '유전자 빈도', '면역', '히스타민', '삼투압', '체온 조절', '생식', '발생', '진화'],
    '미적분Ⅰ': ['극한', '연속', '미분', '적분', '정적분', '부정적분', '접선', '넓이', '부피', '속도와 거리', '합성함수',
              '삼각함수', '로그함수', '지수함수', '평균값 정리', '최대·최소'],
    '법과사회': ['법의 이념', '죄형법정주의', '근로기준법', '헌법재판', '민법', '형법', '소송', '계약', '불법행위', '노동권'],
}
FILLER = re.compile(r'^(자|어|음|그|그러니까|그런데|여러분들|여러분|이제|그럼|또|근데|야|어어|아)\s*[,.]?\s*')
STRONG = re.compile(r'시험에|시험 문제|출제|별표|밑줄|외워|외우|서술형|시험 범위|시험범위|안 낸|안 나|감점|함정|중요')
BAD = re.compile(r'\*\*|\[|\]|교사는|정리한|퀴즈|받아쓰기|교안|세무사|수행평가|과제 제출|조별|발표|여기까지|다음시간|기억이 안 나|생각이 안 나|소리가 안 나|안 나와도|안 나가야|안 나왔는데|안 나오고|안 나오면')


def _sents(body):
    out = []
    start = 0
    for m in re.finditer(r'(?<=[.!?])\s+|\n', body):
        seg = body[start:m.start()]
        if seg.strip():
            out.append((seg.strip(), start))
        start = m.end()
    seg = body[start:]
    if seg.strip():
        out.append((seg.strip(), start))
    return out


def _heal(body, off, s):
    """STT가 문장 중간에서 끊겨 앞 글자가 잘린 경우, 앞 16자까지 당겨 앞 단어를 살린다."""
    pre = body[max(0, off - 16):off]
    if not pre:
        return s
    cut = pre.rfind(' ')
    head = pre[cut + 1:] if cut >= 0 else ''
    if 1 <= len(head) <= 6:
        joined = (head + s).strip()
        if len(joined) <= 124:
            return joined
    return s


def sh(s, n=6):
    s = re.sub(r'[^가-힣A-Za-z0-9]', '', s)
    return {s[i:i + n] for i in range(max(0, len(s) - n + 1))}


def clean(s):
    s = s.strip()
    for _ in range(2):
        s = FILLER.sub('', s).strip()
    s = re.sub(r'\s+', ' ', s)
    return s


def kind_of(s):
    if re.search(r'안 낸|안 나온|안 나와|안 나왔|빼고|제외|범위가 아|안 들어', s):
        return 'scope'
    if re.search(r'감점|실수|함정|헷갈', s):
        return 'trap'
    if re.search(r'시험에|시험 문제|출제|낼 거|나올 거|나온다|나와요|모의고사', s):
        return 'exam'
    if re.search(r'별표|밑줄|외워|외우|암기|기억', s):
        return 'key'
    return 'key'


def imp_of(t, s):
    if t in ('exam', 'scope'):
        return 'high'
    if re.search(r'별표 (세|네|다섯)|꼭|반드시|매우 중요|엄청', s):
        return 'high'
    return 'mid'


def topic_of(s, subj, title):
    for u in UNITS.get(subj, []):
        if u.replace('·', '') in s.replace('·', ''):
            return u
    t = re.sub(r'^[\d/\s]+(교시)?\s*', '', title or '')
    return (t[:26] or '수업 핵심')


NOTE = {
    'exam': '「{topic}」을(를) 실제 출제로 직접 예고한 장면입니다. {extra}',
    'scope': '「{topic}」을(를) 이번 시험 범위에서 잘라 준 장면입니다. {extra}',
    'key': '「{topic}」에 별표·밑줄·암기를 지시한 장면입니다. 지엽이 아니라 반드시 남겨야 할 개념입니다. {extra}',
    'trap': '실수·감점·함정을 경고한 장면입니다. 「{topic}」에서 같은 함정이 다시 나올 수 있습니다. {extra}',
}


def extra_of(s):
    bits = []
    if '별표' in s:
        m = re.search(r'별표\s*(한|두|세|네|다섯|하나|둘|셋|1|2|3|4|5)\s*개?', s)
        bits.append('별표%s' % ((' ' + m.group(1) + ' 개') if m else '') + ' 지시')
    if '밑줄' in s:
        bits.append('밑줄 지시')
    m = re.search(r'(\d{2,3})\s*쪽', s)
    if m:
        bits.append('%s쪽' % m.group(1))
    if re.search(r'서술형', s):
        bits.append('서술형 대비')
    return ('· '.join(bits) + '.' if bits else '')


def main():
    cm = json.load(open(CM_PATH, encoding='utf-8'))
    raw = json.load(open(os.path.join(ROOT, 'data', 'raw.json'), encoding='utf-8'))
    old = cm['comments']
    exist = [sh(c.get('quote', '') + c.get('clean', '')) for c in old]
    # 기존 id가 c001~c235라면 이어서 c236부터
    start = max(int(re.sub(r'\D', '', c['id']) or 0) for c in old) + 1
    lec = {t['id']: t for t in raw['transcripts']}

    cands = []
    for t in raw['transcripts']:
        n = 0
        body = t['body']
        for m in re.finditer(r'(?<=[.!?])\s+|\n', body):
            pass
        for s, off in _sents(body):
            if not (18 <= len(s) <= 120) or s.endswith('?'):
                continue
            if not STRONG.search(s) or BAD.search(s):
                continue
            s = _heal(body, off, s)
            c = clean(s)
            if len(c) < 16:
                continue
            sig = sh(c)
            if any(len(sig & e) >= 2 for e in exist):
                continue
            if any(len(sig & sh(x['clean'])) >= 2 for x in cands):
                continue
            k = kind_of(c)
            score = (3 if k in ('exam', 'scope') else 2) + (1 if '별표' in c or '밑줄' in c else 0) + (1 if re.search(r'\d{2,3}\s*쪽', c) else 0)
            cands.append({'lec': t['id'], 'subj': t['subject'], 'date': t['date'], 'p': t['period'],
                          'topic': topic_of(c, t['subject'], t['title']), 'clean': c, 'quote': s,
                          'type': k, 'score': score})
            n += 1
            if n >= 3:
                break
    cands.sort(key=lambda x: -x['score'])
    target = int(os.environ.get('TARGET_NEW', '90'))
    new = cands[:target]
    out = []
    for i, c in enumerate(new):
        cid = 'c%03d' % (start + i)
        t = c['type']
        note = NOTE[t].format(topic=c['topic'], extra=extra_of(c['quote'])).strip()
        out.append({'id': cid, 'lec': c['lec'], 'subj': c['subj'], 'date': c['date'], 'p': c['p'],
                    'type': t, 'topic': c['topic'], 'clean': c['clean'], 'quote': c['quote'],
                    'note': note, 'importance': imp_of(t, c['quote']), 'added': 'v106'})
    merged = old + out
    json.dump(merged, open(BACKUP, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    cm['comments'] = merged
    cm['meta']['count'] = len(merged)
    cm['meta']['updated'] = '2026-12-06'
    cm['meta']['expand_v106'] = '112회차 전사본 재전수 스캔으로 %d건 추가(별표·밑줄·출제·범위 발화). 인용은 전사 원문, 정제문은 군더더기 제거.' % len(out)
    json.dump(cm, open(CM_PATH, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    rep = {'before': len(old), 'after': len(merged), 'new': len(out),
           'by_type': {k: sum(1 for x in out if x['type'] == k) for k in ('exam', 'scope', 'key', 'trap')},
           'by_subj': {s: sum(1 for x in out if x['subj'] == s) for s in UNITS}}
    json.dump(rep, open(REPORT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(json.dumps(rep, ensure_ascii=False))
    for x in out[:12]:
        print(x['id'], x['subj'][:4], x['type'], x['topic'], '|', x['clean'][:70])


if __name__ == '__main__':
    main()
