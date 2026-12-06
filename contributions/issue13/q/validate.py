#!/usr/bin/env python3
"""Offline structural and provenance checks for q/data.json."""
import json
from pathlib import Path

P = Path(__file__).with_name('data.json')
d = json.loads(P.read_text(encoding='utf-8'))
assert d['schema'] == 'issue13-supplement-v1'
assert 'not textbook' in d['disclaimer'].lower() or '교과서 원문' in d['disclaimer']
assert {s['id'] for s in d['sources']} == {'KR-CONST', 'AI-GRAMMAR'}
subjects = d['subjects']
assert [s['subj'] for s in subjects] == ['정치', '영어Ⅱ']
ids = []
for subject in subjects:
    assert len(subject['cards']) >= 4
    assert len(subject['quiz']) >= 4
    for c in subject['cards']:
        ids.append(c['id'])
        for k in ('id','unit','src','q','a','trap','keys'):
            assert c.get(k), (c.get('id'), k)
        assert isinstance(c['keys'], list) and len(c['keys']) > 0
        if subject['subj'] == '정치':
            assert '대한민국헌법 제' in c['src'], c['id']
            assert any(f'제{x}' in c['src'] for x in ('37조','49조','130조','53조','65조')), c['id']
        else:
            assert 'AI' in c['src'] and 'not a textbook' in c['src'], c['id']
            assert 'Lesson' not in c['q'] or 'textbook' in c['src']
    for q in subject['quiz']:
        ids.append(q['id'])
        for k in ('id','type','unit','q','a','why','trap','keys'):
            assert k in q, (q.get('id'), k)
        if q['type'] == 'mcq':
            assert isinstance(q['opts'], list) and len(q['opts']) >= 2
            assert isinstance(q['a'], int) and 0 <= q['a'] < len(q['opts'])
        elif q['type'] == 'ox':
            assert isinstance(q['a'], bool)
        elif q['type'] == 'short':
            assert isinstance(q['a'], list) and q['a']
        else:
            raise AssertionError(('unsupported type', q['type']))
        if subject['subj'] == '정치':
            assert any(f'대한민국헌법 제{x}' in c['src'] for c in subject['cards'] for x in ('37조','49조','130조','53조','65조'))
        else:
            assert 'AI' in q['unit'] or 'AI' in subject['cards'][0]['src']
assert len(ids) == len(set(ids)), 'duplicate ID'
assert len(d['compare']) >= 6
assert all(x.get(k) for x in d['compare'] for k in ('subj','left','right','rule','trap','source'))
assert all(x['subj'] in ('정치','영어Ⅱ') for x in d['compare'])
# Key contrasts guard against accidental loss of the purpose of this contribution.
text = P.read_text(encoding='utf-8')
for phrase in ('출석의원 3분의 2','재적의원 3분의 2','재적 과반 발의','당위','현재 반대 가정','과거 반대 가정'):
    assert phrase in text, phrase
print(f"PASS: {len(subjects)} subjects, {len(ids)} unique cards/quizzes, {len(d['compare'])} comparisons; provenance and schemas valid.")
