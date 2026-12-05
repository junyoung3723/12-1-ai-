#!/usr/bin/env python3
"""4단 인포그래픽 집필용 회차별 다이제스트 출력 — ai_notes + 코멘트 + 전사 키워드를 한 회차씩 압축."""
import json, os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(ROOT, 'data')
raw = json.load(open(os.path.join(D, 'raw.json'), encoding='utf-8'))
ai = json.load(open(os.path.join(D, 'ai_notes.json'), encoding='utf-8'))
cm = json.load(open(os.path.join(D, 'comments.json'), encoding='utf-8'))['comments']
by = {}
for c in cm:
    by.setdefault(c['lec'], []).append(c)


def clean(s):
    return re.sub(r'<[^>]+>', '', str(s or ''))


def digest(t, idx):
    n = ai.get(t['id'], {})
    cs = by.get(t['id'], [])
    lines = []
    lines.append('### [%d] %s | %s | %s %s교시 | %s' % (idx, t['id'], t['subject'], t['date'], t['period'], t['title']))
    if n.get('line'):
        lines.append('L: ' + clean(n['line']))
    for p in n.get('points', [])[:4]:
        lines.append(' P: ' + clean(p))
    for p in n.get('traps', [])[:3]:
        lines.append(' T: ' + clean(p))
    for p in n.get('memo', [])[:2]:
        lines.append(' M: ' + clean(p))
    for c in cs[:3]:
        lines.append(' C[%s/%s]: %s' % (c['type'], c.get('topic', ''), clean(c['clean'])[:110]))
    if not n:
        lines.append('L: (AI 해설 없음) ' + clean(t['body'])[:220])
    return '\n'.join(lines)


def main():
    subj = sys.argv[1] if len(sys.argv) > 1 else None
    lo = int(sys.argv[2]) if len(sys.argv) > 2 else 0
    hi = int(sys.argv[3]) if len(sys.argv) > 3 else 999
    for i, t in enumerate(raw['transcripts'], 1):
        if subj and t['subject'] != subj:
            continue
        if not (lo <= i <= hi):
            continue
        print(digest(t, i))


if __name__ == '__main__':
    main()
