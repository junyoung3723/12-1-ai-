# -*- coding: utf-8 -*-
"""[pickle-hanbyeol] 2026-12-04 · 빌드 산출물 검사 — 앱 HTML에 실제로 실린 V7 데이터를 꺼내 검증한다.

브라우저(Playwright)는 이 작업 환경에서 실행되지 않아(libnspr4 없음) 화면 검사 대신
빌드된 HTML의 `const V7=` 블록을 파싱해 스키마·문항 수·범위 제외 준수를 확인한다.
화면 회귀(콘솔·넘침·OMR 카드)는 총괄이 배포 후 tools_verify_live_v7.py로 확인한다.
"""
import json, os, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
HTML = os.path.join(REPO, 'artifacts', 'exam2-full-1019-1201-app.html')
ORDER = ['독서와작문', '물리학Ⅰ', '정치', '영어Ⅱ', '생명과학', '미적분Ⅰ', '법과사회']
KEYS = ('n', 'unit', 'q', 'opts', 'a', 'why', 'trap')

html = open(HTML, encoding='utf-8').read()
i = html.find('const V7=')
if i < 0:
    print('FAIL: const V7 없음'); sys.exit(1)
j = html.find(';\n', i)
raw = html[i + len('const V7='):j].replace('<\\/', '</')
v7 = json.loads(raw)

mock, cheat = v7['mock'], v7['cheat']
counts = {s['subj']: (s['ready'], s['count'], len(mock['items'].get(s['subj'], []))) for s in mock['subjects']}
print('subjects(ready, count, items):', counts)
print('totalReady', v7['meta']['totalReady'], '| cheat subjects', len(cheat['items']))

errs = []
for subj in ORDER:
    qs = mock['items'].get(subj, [])
    dist = {x: 0 for x in range(5)}
    for q in qs:
        if any(k not in q for k in KEYS):
            errs.append(f'{subj} 키 누락')
        if len(q.get('opts', [])) != 5:
            errs.append(f'{subj}#{q.get("n")} 선지 {len(q.get("opts", []))}')
        if not isinstance(q.get('a'), int) or not 0 <= q['a'] <= 4:
            errs.append(f'{subj}#{q.get("n")} 정답 {q.get("a")}')
        else:
            dist[q['a']] += 1
    print(f'  {subj}: {len(qs)}문항 정답분포 {list(dist.values())}')

# 범위 제외 준수: 모의고사·치트시트·range 표시에 비시험범위 작품이 없어야 한다
scope_blob = json.dumps({'mock': mock, 'cheat': cheat}, ensure_ascii=False)
for tok in ('카메라', '워커', 'camera', 'walker', 'worker'):
    if tok in scope_blob:
        errs.append('모의고사/치트시트에 범위 제외 항목: ' + tok)

# 전사·아카이브에는 남아 있음(의도적 보존) — 건수만 보고
for tok in ('카메라', '워커'):
    print('archive(전사·아카이브) 내', tok, html.count(tok), '회 — 보존')

print('OK' if not errs else 'FAIL', errs[:10])
json.dump({'author': 'pickle-hanbyeol', 'date': '2026-12-04', 'html': os.path.relpath(HTML, REPO),
           'bytes': len(html.encode()), 'subjects': {k: list(v) for k, v in counts.items()},
           'totalReady': v7['meta']['totalReady'], 'errors': errs, 'ok': not errs},
          open(os.path.join(ROOT, 'verify-built-hanbyeol-1204.json'), 'w', encoding='utf-8'),
          ensure_ascii=False, indent=1)
sys.exit(1 if errs else 0)
