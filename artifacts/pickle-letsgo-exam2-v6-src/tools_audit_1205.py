#!/usr/bin/env python3
"""2026-12-05 데이터 전수 점검 — D-2 전환 전 유령 키·불일치·오분류·깨진 링크 검사."""
import json, os, re, sys, collections

ROOT = os.path.dirname(os.path.abspath(__file__))
ORDER = ['독서와작문', '물리학Ⅰ', '정치', '영어Ⅱ', '생명과학', '미적분Ⅰ', '법과사회']
J = lambda n: json.load(open(os.path.join(ROOT, 'data', n), encoding='utf-8'))

raw = J('raw.json'); T = raw['transcripts']; APPS = raw['apps']
orig = J('origins.json'); S = orig['sessions']
ai = J('ai_notes.json'); C = J('comments.json')['comments']
CO = J('courses.json')['courses']
SAPP = J('apps97.json')
V7 = J('v7.json')
Q = J('questions.json')
concepts = J('concepts.json')
issues = []
def add(kind, msg):
    issues.append((kind, msg))

ids = [t['id'] for t in T]
idset = set(ids)
byid = {t['id']: t for t in T}

# 1) 유령/누락 키
for k in S:
    if k not in idset:
        add('ghost-origin', f'{k}')
for k in ids:
    if k not in S:
        add('missing-origin', k)
for k in ai:
    if k not in idset:
        add('ghost-ai', k)
for k in ids:
    if k not in ai:
        add('missing-ai', k)

# 2) 과목·날짜·교시
for t in T:
    if t['subject'] not in ORDER:
        add('bad-subject', f"{t['id']} {t['subject']}")
    m = re.search(r'(20\d{6})p(\d+)', t['id'])
    if m:
        d = m.group(1); p = m.group(2)
        ds = f'{d[:4]}-{d[4:6]}-{d[6:]}'
        if ds != t['date']:
            add('date-mismatch', f"{t['id']} id={ds} date={t['date']}")
        if str(t['period']) != p:
            add('period-mismatch', f"{t['id']} idP={p} period={t['period']}")
    else:
        m2 = re.search(r'(1[01])(\d{2})p(\d+)', t['id'])
        if m2:
            mm, dd, p = m2.groups()
            ds = f'2026-{mm}-{dd}'
            if ds != t['date']:
                add('date-mismatch', f"{t['id']} id={ds} date={t['date']}")
            if str(t['period']) != p:
                add('period-mismatch', f"{t['id']} idP={p} period={t['period']}")

# 3) 학습앱
sapp_ids = set()
for a in SAPP:
    if a['lectid'] not in idset:
        add('sapp-orphan', f"{a['id']} lectid={a['lectid']}")
    if a['subject'] not in ORDER:
        add('sapp-bad-subject', f"{a['id']} {a['subject']}")
    t = byid.get(a['lectid'])
    if t:
        if t['subject'] != a['subject']:
            add('sapp-subject-diff', f"{a['id']} app={a['subject']} lec={t['subject']}")
        if str(a['date']) != str(t['date']):
            add('sapp-date-diff', f"{a['id']} app={a['date']} lec={t['date']} ({a['lectid']})")
        if str(a['period']) != str(t['period']):
            add('sapp-period-diff', f"{a['id']} appP={a['period']} lecP={t['period']} ({a['lectid']})")
    sapp_ids.add(a['id'])
if len(SAPP) != len(ids):
    add('count-sapp', f'apps97={len(SAPP)} transcripts={len(ids)}')

# 4) 코멘트
cids = [c['id'] for c in C]
for k, v in collections.Counter(cids).items():
    if v > 1:
        add('dup-comment-id', k)
for c in C:
    if c['lec'] not in idset:
        add('comment-orphan', f"{c['id']} lec={c['lec']}")
    else:
        t = byid[c['lec']]
        if c['subj'] != t['subject']:
            add('comment-subject-diff', f"{c['id']} {c['subj']} != {t['subject']}")
        if str(c.get('date')) != str(t['date']) or str(c.get('p')) != str(t['period']):
            add('comment-date-period-diff', f"{c['id']} {c.get('date')}/{c.get('p')} lec={t['date']}/{t['period']}")

# 5) 커리큘럼
placed = []
for co in CO:
    if co['subj'] not in ORDER:
        add('bad-course-subject', co['subj'])
    for ch in co['chapters']:
        for l in ch['lectures']:
            placed.append(l)
            if l not in idset:
                add('course-orphan', f"{co['subj']} {ch.get('unit')} {l}")
            elif byid[l]['subject'] != co['subj']:
                add('course-lecture-subject-diff', f"{co['subj']} ← {l}({byid[l]['subject']})")
dup = [k for k, v in collections.Counter(placed).items() if v > 1]
for k in dup:
    add('course-dup-lecture', k)
for k in ids:
    if k not in set(placed):
        add('unplaced-lecture', k)

# 6) AI 해설 필드
for k, v in ai.items():
    for f in ('line', 'concept', 'points', 'traps', 'memo'):
        if not v.get(f):
            add('ai-field-missing', f'{k}.{f}')

# 7) v7 모의고사/치트
subs = V7.get('mock', {}).get('subjects', [])
tot = sum(x['count'] for x in subs)
if tot != 160:
    add('mock-count', str(tot))
items = V7.get('mock', {}).get('items', {})
n = sum(len(v) for v in items.values())
if n != tot:
    add('mock-items-count', f'{n} != {tot}')
for s in subs:
    if s['subj'] not in ORDER:
        add('mock-bad-subject', s['subj'])
    if len(items.get(s['subj'], [])) != s['count']:
        add('mock-subject-count', f"{s['subj']} {len(items.get(s['subj'], []))} != {s['count']}")
for s, arr in items.items():
    for q in arr:
        if q.get('subj') and q['subj'] != s:
            add('mock-item-subject-diff', f'{s} {q.get("n")} {q.get("subj")}')
        if q.get('subj') and q['subj'] not in ORDER:
            add('mock-item-bad-subject', f'{s} {q.get("n")} {q.get("subj")}')
if not V7.get('cheat', {}).get('items'):
    add('cheat-missing', '')

# 8) 내부 링크 (#/lecture/<id>, #/course/<subj>)
route_re = re.compile(r"#/(lecture|course|tool)/([^'\"\s<>)]+)")
scan_files = ['src/v6.js', 'src/v60.js', 'src/head.html']
for f in scan_files:
    p = os.path.join(ROOT, f)
    if not os.path.exists(p):
        continue
    txt = open(p, encoding='utf-8').read()
    for kind, val in route_re.findall(txt):
        if '&lt;' in val or '&#' in val:
            continue
        if kind == 'lecture' and val not in idset and '${' not in val:
            add('broken-internal-link', f'{f}: #/lecture/{val}')
        if kind == 'course' and val not in ORDER and '${' not in val:
            add('broken-internal-link', f'{f}: #/course/{val}')

# 9) 깨진 외부 링크(문자열 형태)
url_re = re.compile(r'https?://[^\s"\'<>)]+')
urls = collections.Counter()
for k, v in S.items():
    for grp in ('perplexity', 'baze'):
        for u in v.get(grp) or []:
            urls[u['url']] += 1
        for e in v.get('evidence') or []:
            if isinstance(e, dict) and e.get('url'):
                urls[e['url']] += 1
for u in urls:
    if not re.match(r'^https?://[\w.-]+/', u):
        add('bad-url', u)

# 10) 마스킹 이상(단어 전체 ○○ / 일반어 오마스킹 후보)
of = collections.Counter()
for t in T:
    for tok in re.findall(r'[가-힣]{0,4}○{2,}[가-힣]{0,4}', t['body']):
        of[tok] += 1
common = re.compile(r'^(대통령|국회|정부|헌법|법원|학교|선생님|학생|친구|시험|문제|답|수업|교과서|시간|과목|단원|내용|그것|이것|저것|무엇|어떤|우리|너희|사람|때문|경우|생각|말씀|설명|질문|대답|정도|부분|방법|이유|결과|관계|사회|경제|문화|역사|과학|물리|화학|생물|수학|영어|국어|정치|법|헌법재판소|국무총리|국회의원|대법원|법률|조약|권리|의무|주권|민주주의|선거|정당|내각|행정부|입법부|사법부)')

print('== issues ==')
g = collections.defaultdict(list)
for k, m in issues:
    g[k].append(m)
for k in sorted(g):
    print(f'[{k}] {len(g[k])}')
    for m in g[k][:12]:
        print('   ', m)
    if len(g[k]) > 12:
        print('    ...', len(g[k]) - 12, 'more')
print('\n== ○○ 마스킹 상위 ==')
print([x for x in of.most_common(40)])
print('\n== 일반어로 보이는 마스킹 ==')
sus = [(t['id'], tok) for t in T for tok in re.findall(r'.{0,6}○{2,}.{0,6}', t['body']) if common.search(tok.replace('○', ''))]
print(len(sus))
for x in sus[:30]:
    print(x)
print('\ntotal issues', len(issues))

# ---- 요약: 검증 리포트 ----
summary = {
    'transcripts': len(T), 'apps97': len(SAPP), 'ai_notes': len(ai), 'comments': len(C),
    'origins': len(S), 'courses_placed': len(set(placed)), 'mock': tot, 'cheat_subjects': len(V7.get('cheat', {}).get('items', {})),
}
blocking = {k: v for k, v in g.items() if k not in ('period-mismatch',)}
report = {'at': __import__('datetime').datetime.now().astimezone().strftime('%Y-%m-%d %H:%M %Z'),
          'summary': summary, 'issues': {k: len(v) for k, v in g.items()},
          'blocking': {k: len(v) for k, v in blocking.items()}, 'pass': not blocking}
json.dump(report, open(os.path.join(ROOT, 'verify-data-1205.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('\nSUMMARY', summary)
print('BLOCKING', report['blocking'], 'PASS' if report['pass'] else 'FAIL')
