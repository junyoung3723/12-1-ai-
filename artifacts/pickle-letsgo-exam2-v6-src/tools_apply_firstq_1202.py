# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-02 · 퍼플렉시티 '첫 질문 = 전사본' 반영

- 준영 님 제보: 퍼플렉시티 스레드의 **첫 질문**이 곧 수업 전사본이다.
- 이 스크립트는 세션 Markdown 내보내기(첫 질문 원문 포함)에서 첫 질문을 뽑아
  요약만 있던 회차를 실제 전사본으로 교체하고, 인벤토리(미반영 스레드 목록)를 만든다.
- 개인정보(급우 실명·연락처·이메일)는 AGENTS.md 3조에 따라 마스킹한다.
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
WS = '/workspace'
RAW = os.path.join(ROOT, 'data', 'raw.json')
ORIG = os.path.join(ROOT, 'data', 'origins.json')

NAME_ALWAYS = ['민재', '민수', '예진', '서윤', '경민', '종우', '성준', '준영', '나연', '광진', '도영',
               '도윤', '시우', '헌영', '예성', '민석', '현석', '민성', '예준', '해찬', '준혁',
               '은봉', '주몽', '재훈', '정우', '지원', '희철', '지우']
NAME_RULES = [
    (r"지우(?=가|야|래|한테|랑|도|를|에게|[(,)\s:’'\"|]|$)", '○○'),
    (r'(?:소리|현상|유나)(?=야|아)', '○○'),
]


def mask(body):
    body = re.sub(r'[\w.+-]+@[\w-]+\.[\w.]+', '[이메일 삭제]', body)
    body = re.sub(r'\b01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}\b', '[연락처 삭제]', body)
    for nm in NAME_ALWAYS:
        body = body.replace(nm, '○○')
    for pat, rep in NAME_RULES:
        body = re.sub(pat, rep, body)
    return body


def first_query(path):
    t = open(path, encoding='utf-8').read()
    m = re.search(r'^# (.+)$', t, re.M)
    return m.group(1).strip() if m else None


def main():
    raw = json.load(open(RAW, encoding='utf-8'))
    orig = json.load(open(ORIG, encoding='utf-8'))
    tmap = {t['id']: t for t in raw['transcripts']}

    # 1) 11/17 5교시 생명과학(옆반 1반) — 166자 요약 → 첫 질문 전사본 9,885자
    md = os.path.join(WS, 'downloads', '11월 17일 화 5교시 생과(1반)-. 영화가 과학의. 접목해서 이루어지는. 것들이 있어.md')
    q = first_query(md)
    assert q, md
    body = mask(q).strip()
    tr = tmap['tr1117p5']
    before = tr['chars']
    tr['body'] = body
    tr['chars'] = len(body)
    tr['title'] = '11/17 5교시(옆반 1반) 생명과학 — 「가타카」·DNA 염기·세포분열과 유전'
    tr['source'] = '퍼플리시티 세션 첫 질문 원문(Markdown 내보내기 2026-11-17 14:22)'
    print('tr1117p5:', before, '→', tr['chars'])

    # 2) 원본 세션 링크 연결 (11/17 3교시 미적 1반·5교시 생명 1반)
    for tid, sid, label in [
        ('tr1117p5', '04264268-b37a-431d-889d-7af01f94ba64', '11/17 5교시 생과(1반) 첫 질문'),
        ('tr1117p3c', 'e936fa4d-0cd2-4bd0-8b7d-e8cc93bc0f57', '11/17 3교시 수학(1반) 첫 질문'),
    ]:
        s = orig['sessions'].setdefault(tid, {'status': 'missing', 'perplexity': [], 'baze': [], 'evidence': []})
        urls = {p['url'] for p in s.get('perplexity', [])}
        url = 'https://www.perplexity.ai/session/' + sid
        if url not in urls:
            s.setdefault('perplexity', []).append(
                {'url': url, 'label': '퍼플리시티 세션', 'title': label})
        s['status'] = 'linked'
        s['note'] = '첫 질문이 곧 수업 전사본 — 세션 Markdown 내보내기에서 확인(2026-12-02)'

    # 3) 커버리지 갱신
    subs = {}
    for t in raw['transcripts']:
        subs[t['subject']] = subs.get(t['subject'], 0) + t['chars']
    raw['coverage'] = {'lessons': raw['coverage'].get('lessons', 27),
                       'subjects': sorted(subs, key=lambda s: -subs[s]),
                       'first': min(t['date'] for t in raw['transcripts']),
                       'last': max(t['date'] for t in raw['transcripts']),
                       'chars': sum(subs.values())}
    json.dump(raw, open(RAW, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump(orig, open(ORIG, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('coverage:', raw['coverage'])


if __name__ == '__main__':
    main()
