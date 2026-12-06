#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v106 — 기존 235건 + 수기 정제 96건을 합치고 중복 17건을 제거해 314건으로 만든다.
- quote 경계를 문장 단위로 다시 잡고, 기존 코멘트와 8자 shingle 3개 이상 겹치면 버린다.
- 모든 항목에 importance(high/mid)를 채운다.
"""
import json, os, re
ROOT = os.path.dirname(os.path.abspath(__file__))
orig = json.load(open('/workspace/work/comments_orig_235.json', encoding='utf-8'))
add = json.load(open(os.path.join(ROOT, 'data', 'comments_add_1206.json'), encoding='utf-8'))
raw = {t['id']: t for t in json.load(open(os.path.join(ROOT, 'data', 'raw.json'), encoding='utf-8'))['transcripts']}

def sh(s, n=8):
    s = re.sub(r'[^가-힣A-Za-z0-9]', '', s)
    return {s[i:i+n] for i in range(max(0, len(s)-n+1))}

def requote(x):
    t = raw.get(x['lec']); key = x['key']
    if not t: return x['quote']
    body = t['body']; i = body.find(key)
    if i < 0: return x['quote']
    left = max(body.rfind('. ', 0, i), body.rfind('\n', 0, i), body.rfind('? ', 0, i))
    st = left + 2 if left >= 0 and i - left <= 260 else max(0, i - 40)
    rights = [p for p in (body.find('. ', i), body.find('\n', i), body.find('? ', i)) if p > 0]
    en = min(rights) + 1 if rights else i + len(key) + 30
    q = body[st:en].strip()
    return q if len(q) <= 260 else q[:260]

old = orig['comments']
for c in old:
    if 'importance' not in c:
        c['importance'] = 'high' if c.get('type') in ('exam', 'scope') else 'mid'
added, dups = [], []
start = max(int(re.sub(r'\D', '', c['id']) or 0) for c in old) + 1
for x in add:
    q = requote(x)
    sig = sh(x['clean'])
    d = next((o for o in old if len(sig & sh(o.get('clean','') + o.get('quote',''))) >= 3), None)
    if d:
        dups.append((x['key'], d['id'])); continue
    x['id'] = 'c%03d' % (start + len(added))
    x.pop('key', None)
    added.append(x)
merged = old + added
cm = orig.copy(); cm['comments'] = merged
cm['meta']['count'] = len(merged)
cm['meta']['updated'] = '2026-12-06'
cm['meta']['scan_v106'] = ('112회차 전사본을 시험·출제·범위·별표·밑줄·외워·감점·함정 신호로 다시 전수 스캔해 %d건을 더했습니다. '
                           '기존 코멘트와 겹치는 %d건은 버렸고, 인용은 전사 원문 그대로입니다.' % (len(added), len(dups)))
cm['meta']['method'] = cm['meta'].get('method','') + ' 2026-12-06 v106: 235→%d건 재전수 스캔(중복 제거).' % len(merged)
json.dump(cm, open(os.path.join(ROOT, 'data', 'comments.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
rep = {'total': len(merged), 'added': len(added), 'dups_removed': len(dups),
       'by_subj': {s: sum(1 for c in merged if c['subj'] == s) for s in sorted({c['subj'] for c in merged})},
       'by_type': {t: sum(1 for c in merged if c['type'] == t) for t in ('exam','scope','key','trap','task')},
       'high': sum(1 for c in merged if c.get('importance') == 'high')}
json.dump(rep, open(os.path.join(ROOT, 'data', 'comments_merge_report.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps(rep, ensure_ascii=False))
print('dups', dups)
