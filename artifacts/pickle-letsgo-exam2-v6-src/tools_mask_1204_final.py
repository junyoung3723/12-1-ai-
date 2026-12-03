# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-04 · 남은 개인정보 마스킹 (4차)
- 전사본에 남아 있던 급우 이름: 박한민·설민서·김영훈·현서(가)
- 원음 메타데이터의 계정 이메일: a37233095@gmail.com → ○○
"""
import json, os, re

ROOT = os.path.dirname(os.path.abspath(__file__))
P = os.path.join(ROOT, 'data', 'raw.json')
REPL = [
    ('박한민', '○○'), ('설민서', '○○'), ('김영훈', '○○'),
    ('현서가', '○○가'), ('현서', '○○'),
    ('a37233095@gmail.com', '○○'),
]

raw = json.load(open(P, encoding='utf-8'))
n = 0
for t in raw['transcripts']:
    b = t['body']
    for a, c in REPL:
        if a in b:
            n += b.count(a)
            b = b.replace(a, c)
    t['body'] = b
s = json.dumps(raw, ensure_ascii=False, separators=(',', ':'))
for a, c in REPL:
    if a in s:
        n += s.count(a)
        s = s.replace(a, c)
json.dump(json.loads(s), open(P, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('masked', n, '건')
