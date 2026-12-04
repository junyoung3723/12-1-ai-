#!/usr/bin/env python3
"""커리큘럼 누락 회차 정리 — courses.json에 없는 62회차를 '월별 수업 회차' 단원으로 편성.

앱은 courses에 없는 회차를 '추가 회차' 한 덩어리로 몰아 넣는다(62/101). 강의실에서
찾기 어려우므로, 기존 단원은 그대로 두고 남은 회차를 날짜(월)별 단원으로 나눠 넣는다.
"""
import json, os, collections

ROOT = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(ROOT, 'data')
raw = json.load(open(os.path.join(D, 'raw.json'), encoding='utf-8'))
co = json.load(open(os.path.join(D, 'courses.json'), encoding='utf-8'))
ORDER = ['독서와작문', '물리학Ⅰ', '정치', '영어Ⅱ', '생명과학', '미적분Ⅰ', '법과사회']
T = {t['id']: t for t in raw['transcripts'] if t['subject'] in ORDER}
placed = {l for c in co['courses'] for ch in c['chapters'] for l in ch['lectures']}
rest = [i for i in T if i not in placed]

by = collections.defaultdict(list)
for i in rest:
    t = T[i]
    by[(t['subject'], t['date'][5:7])].append(t)

added = 0
for c in co['courses']:
    if c['subj'] not in ORDER:
        continue
    months = sorted(m for (s, m) in by if s == c['subj'])
    for m in months:
        list_ = sorted(by[(c['subj'], m)], key=lambda t: (t['date'], int(t['period'] or 0)))
        titles = ' · '.join(t['title'].split(' — ')[0][:26] for t in list_[:2])
        c['chapters'].append({
            'id': f"{c['subj']}-{m}",
            'unit': f'{int(m)}월 수업',
            'title': f'{int(m)}월 회차 — {titles}' + (f" 외 {len(list_) - 2}" if len(list_) > 2 else ''),
            'lectures': [t['id'] for t in list_],
        })
        added += len(list_)

co['meta']['updated'] = '2026-12-05'
co['meta']['note'] = co['meta'].get('note', '') + ' 2026-12-05: courses에 없던 62회차를 월별 수업 단원으로 편성(추가 회차 몰림 해소).'
json.dump(co, open(os.path.join(D, 'courses.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('moved', added, 'lectures into month chapters; remaining unplaced', len([i for i in T if i not in placed]) - added)
