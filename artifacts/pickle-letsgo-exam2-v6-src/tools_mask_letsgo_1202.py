# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-02 · 총괄 검수 — 급우·교사 실명·계정 메일 마스킹

PR #35 검수 중 공개 배포본/저장소 규약(AGENTS.md 3조) 위반 4건을 찾아 보완했다.
- h20261019p3pol · h20261022p1pol : '지원이' → '○○이' (급우 호명)
- h20261118kor : '희철이' → '○○이' (급우 언급)
- t1118p2 : '김진원' → '○○' (전사본·분석 노트에서 동급생으로 언급)
- 내장 학습앱 a1118_p1_미적분_정적분활용 · a1116_p5_영어II_굿즈활동 · a1118_p3_영어II_ewaste :
  교사 실명 '박해정'·'김진원' → '○○'
- origins.json : 계정 메일 주소 → '구글 계정'

이름 외 문장은 바꾸지 않았고, 바뀐 회차의 chars 와 coverage.chars 를 다시 계산했다.
"""
import json, os, re

ROOT = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(ROOT, 'data', 'raw.json')
ORIG = os.path.join(ROOT, 'data', 'origins.json')

BODY_RULES = [
    ('지원이', '○○이'),
    ('희철이', '○○이'),
    ('김진원', '○○'),
]
APP_RULES = [
    ('박해정', '○○'),
    ('김진원', '○○'),
]
EMAIL = 'a37233095@gmail.com'


def main():
    raw = json.load(open(RAW, encoding='utf-8'))
    changed = []
    for t in raw['transcripts']:
        body = t['body']
        new = body
        for a, b in BODY_RULES:
            new = new.replace(a, b)
        if new != body:
            t['body'] = new
            before = t['chars']
            t['chars'] = len(new)
            changed.append((t['id'], before, t['chars']))
    apps = []
    for a in raw['apps']:
        h = a['html']
        nh = h
        for x, y in APP_RULES:
            nh = nh.replace(x, y)
        if nh != h:
            a['html'] = nh
            apps.append(a['id'])
    cov = raw.get('coverage')
    if cov is not None:
        cov['chars'] = sum(t['chars'] for t in raw['transcripts'] if not t['id'].startswith('tapp'))
        cov['note'] = 'chars = 앱 HTML 전재(tapp*) 제외 전사 본문 합계(2026-12-02 총괄 마스킹 후 재계산)'
    mk = raw.get('masking')
    if mk is not None:
        mk['names'] = int(mk.get('names', 0)) + 4   # 김진원·박해정·지원·희철
        mk['added_2026_12_02'] = ['김진원(교사·동급생)', '박해정(교사)', '지원(급우)', '희철(급우)']
    json.dump(raw, open(RAW, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

    orig = open(ORIG, encoding='utf-8').read()
    n_mail = orig.count(EMAIL)
    orig = orig.replace(EMAIL, '구글 계정')
    open(ORIG, 'w', encoding='utf-8').write(orig)

    print('transcripts changed:', changed)
    print('apps changed:', apps)
    print('email replaced:', n_mail)
    print('coverage.chars:', cov['chars'] if cov else None)


if __name__ == '__main__':
    main()
