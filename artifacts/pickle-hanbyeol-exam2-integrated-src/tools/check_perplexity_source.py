#!/usr/bin/env python3
"""Verify the single approved Perplexity source record exactly matches preserved files."""
import json
from pathlib import Path
root = Path(__file__).resolve().parents[1]
data = json.loads((root / 'data/raw.json').read_text(encoding='utf-8'))
records = data.get('perplexitySources', [])
assert len(records) == 1, f'expected exactly one lesson, got {len(records)}'
r = records[0]
assert (r['lessonLabel'], r['period'], r['subject']) == ('11월 23일 월 2교시 물리', 2, '물리학Ⅰ')
assert r['sessionUrl'] == 'https://www.perplexity.ai/session/a2d2c8e6-c63c-4188-b8d0-a0a35865792e'
for field, filename in [('question','questionFile'), ('answer','answerFile')]:
    original = (root / r[filename]).read_text(encoding='utf-8')
    assert r[field] == original, f'{field} differs from preserved source file'
assert '잡담 포함' in r['questionProvenance']
assert '텍스트로 표시' in r['answerProvenance']
print('PASS: one lesson only; question and answer exactly match preserved source files')
