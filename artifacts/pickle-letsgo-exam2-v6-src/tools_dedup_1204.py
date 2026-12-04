# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-04 · 공부앱 중복 회차 2쌍 통합 (103 → 101)

대상
  · h20261126p5bio ↔ t1126p5   (11/26 6교시 생명과학, 전사 본문 바이트 동일)
  · h20261117p4kor ↔ t1117p4   (11/17 4교시 국어+옆반 영어, 전사 본문 바이트 동일)

남기는 ID(생존)는 각 쌍에서 선생님 코멘트가 붙어 있고 원본 링크·과목 표기가 정확한 h* 쪽이다.
지우는 쪽(t*)에만 있던 내용은 아래로 옮겨 유실이 없게 한다.
  1) raw.json  : 제목·출처·메타데이터 병합, 본문 동일 확인, 지운 ID의 전사록 제거
  2) apps97.json: 회차별 학습앱 2개를 카드·빈칸·대조·재조립·시험신호·미니도구까지 합집합 병합(1:1 유지)
  3) origins.json: 퍼플렉시티 원본 링크·근거 병합
  4) questions.json: 퍼플렉시티 질문 원문 키 이관
  5) courses.json : 커리큘럼 위치 정리(영어Ⅱ → 독서와작문 단원으로 이관)
  6) ai_notes.json: 옛 키 제거(통합 해설은 data/ai/09_merge_fill_1204.py가 저작)
  7) comments.json: 머리말의 회차·해설 수치 갱신
  8) raw.json masking/coverage: 남아 있던 급우 실명 추가 마스킹, 글자수 재계산
  9) src/v6.js : 지운 ID의 옛 딥링크(#/lecture/t1126p5)를 생존 ID로 잇는 별칭 추가

실행: python3 tools_dedup_1204.py
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(ROOT, 'data')

PAIRS = [
    {
        'keep': 'h20261126p5bio', 'drop': 't1126p5',
        'source': '퍼플렉시티 전사(2026-12-02 내보내기 전문) · 동일 세션 시험형 정리본 병합',
        'note': '같은 세션(eddb3d98…)을 전문 전사와 시험형 정리본으로 각각 남긴 중복 회차. 본문이 바이트 단위로 같아 하나로 합치고, 두 해설의 개념·포인트·함정·암기를 모두 살렸다.',
    },
    {
        'keep': 'h20261117p4kor', 'drop': 't1117p4',
        'source': '퍼플렉시티 수업노트 전사본(DOCX) · 전사 아카이브',
        'note': '11/17 4교시는 2반 국어(독서와작문) 수업이며, 같은 전사본에 옆반 영어(가정법·분사구문)가 함께 담겨 있다. 과목을 영어Ⅱ로 잘못 단 중복 회차를 합치고, 영어 파트 해설도 통합 해설에 남겼다.',
    },
]
TODAY = '2026-12-04'


def save(name, obj):
    p = os.path.join(D, name)
    json.dump(obj, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('wrote', name, f'{os.path.getsize(p):,} bytes')


def load(name):
    return json.load(open(os.path.join(D, name), encoding='utf-8'))


# ── 1. 전사록 ────────────────────────────────────────────────────────────
def merge_raw():
    raw = load('raw.json')
    T = {t['id']: t for t in raw['transcripts']}
    for pr in PAIRS:
        k, d = T[pr['keep']], T[pr['drop']]
        assert k['body'] == d['body'], (pr, '본문이 다릅니다')
        assert (k['date'], k['period']) == (d['date'], d['period']), (pr, '날짜·교시 불일치')
        if len(d.get('title', '')) > len(k.get('title', '')):
            k['title'] = d['title']
        k['source'] = pr['source']
        k['chars'] = len(k['body'])
        merged = {'ids': [pr['drop']], 'date': TODAY, 'note': pr['note']}
        if d['subject'] != k['subject']:
            merged['subjects'] = [d['subject']]
        k['merged'] = merged
        print('merge', pr['keep'], '<=', pr['drop'], '|', k['subject'], k['period'], '교시', k['chars'], '자')
    drop = {pr['drop'] for pr in PAIRS}
    raw['transcripts'] = [t for t in raw['transcripts'] if t['id'] not in drop]
    assert len(raw['transcripts']) == 101, len(raw['transcripts'])
    cov = raw.get('coverage') or {}
    cov['lessons'] = len(raw['transcripts'])
    cov['chars'] = sum(len(t['body']) for t in raw['transcripts'] if not t['id'].startswith('tapp'))
    cov['note'] = ('chars = 앱 HTML 전재(tapp*) 제외 전사 본문 합계(2026-12-04 중복 2쌍 통합·마스킹 보완 후 재계산)')
    raw['coverage'] = cov
    return raw


# ── 2. 회차별 학습앱 ─────────────────────────────────────────────────────
DRE = re.compile(r'const D=(\{.*?\});\n', re.S)


def merge_apps():
    apps = load('apps97.json')
    by = {a['lectid']: a for a in apps}
    for pr in PAIRS:
        a, b = by[pr['keep']], by[pr['drop']]
        da = json.loads(DRE.search(a['html']).group(1))
        db = json.loads(DRE.search(b['html']).group(1))
        out = dict(da)
        for f in ('cards', 'blanks', 'cmp'):
            key = 'k' if f == 'cards' else 'q'
            seen = {x[key] for x in out.get(f, [])}
            for x in db.get(f, []):
                if x[key] not in seen:
                    out.setdefault(f, []).append(x)
                    seen.add(x[key])
        # 재조립: 어절 묶음이 같은 문제만 중복으로 본다
        seen = {' '.join(x['chips']) for x in out.get('ord', [])}
        for x in db.get('ord', []):
            c = ' '.join(x['chips'])
            if c not in seen:
                out.setdefault('ord', []).append(x)
                seen.add(c)
        # 시험 신호(선생님 코멘트) 병합
        seen = {c['clean'] for c in out.get('cm', [])}
        for c in db.get('cm', []):
            if c['clean'] not in seen:
                out.setdefault('cm', []).append(c)
                seen.add(c['clean'])
        # 긴 설명·포인트는 통합 해설 파일이 채우므로 여기서는 긴 쪽을 남긴다
        if len(db.get('concept', '')) > len(out.get('concept', '')):
            out['concept'] = db['concept']
        for f in ('points', 'traps', 'memo'):
            for v in db.get(f, []):
                if v not in out.get(f, []):
                    out.setdefault(f, []).append(v)
        if not out.get('tool') and db.get('tool'):
            out['tool'] = db['tool']

        body = json.dumps(out, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
        html = a['html'][:DRE.search(a['html']).start(1) - len('const D=')] + 'const D=' + body + a['html'][DRE.search(a['html']).end(1):]
        a['html'] = html
        a['kb'] = round(len(html.encode()) / 1024, 1)
        a['name'] = f"{a['subject']} · {a['period']}교시 맞춤 학습앱"
        print('app merge', a['id'], 'cards', len(out['cards']), 'blanks', len(out['blanks']),
              'cmp', len(out['cmp']), 'ord', len(out['ord']), 'cm', len(out['cm']), '| kb', a['kb'])
    drop = {pr['drop'] for pr in PAIRS}
    apps = [a for a in apps if a['lectid'] not in drop]
    assert len(apps) == 101, len(apps)
    return apps


# ── 3. 원본 링크 ─────────────────────────────────────────────────────────
def merge_origins():
    o = load('origins.json')
    s = o['sessions']
    n0 = len(s)
    for pr in PAIRS:
        a, b = s[pr['keep']], s[pr['drop']]
        for kind in ('perplexity', 'baze'):
            have = {x['url'] for x in a.get(kind, [])}
            for x in b.get(kind, []):
                if x['url'] not in have:
                    a.setdefault(kind, []).append(x)
                    have.add(x['url'])
        ev = list(dict.fromkeys((a.get('evidence') or []) + (b.get('evidence') or [])))
        a['evidence'] = ev
        a['note'] = (a.get('note', '') + ' / 중복 회차 통합: 원본 링크·근거 병합').strip(' /')
        a['status'] = 'linked'
        del s[pr['drop']]
    assert len(s) == n0 - len(PAIRS), len(s)
    return o


# ── 4~7 ────────────────────────────────────────────────────────────────
def fix_questions(q):
    p = q['prompts']
    for pr in PAIRS:
        if pr['drop'] in p:
            if pr['keep'] not in p:
                p[pr['keep']] = p[pr['drop']]
            del p[pr['drop']]
    return q


def fix_courses(c):
    for co in c['courses']:
        for ch in co['chapters']:
            ch['lectures'] = [i for i in ch['lectures'] if i != 't1117p4']
            ch['lectures'] = ['h20261126p5bio' if i == 't1126p5' else i for i in ch['lectures']]
    # 11/17 4교시(국어+옆반 영어)는 독서와작문 「로봇의 도덕적 지위」 단원으로
    for co in c['courses']:
        if co['subj'] != '독서와작문':
            continue
        for ch in co['chapters']:
            if ch['id'] == 'kor-c2' and 'h20261117p4kor' not in ch['lectures']:
                ch['lectures'].append('h20261117p4kor')
    return c


def fix_comments(cm):
    meta = cm.setdefault('meta', {})
    meta['sources'] = '101회차 전사본 + AI 해설 101회차'
    meta['updated'] = TODAY
    meta['merge_note'] = ('중복 회차 2쌍(h20261126p5bio↔t1126p5·h20261117p4kor↔t1117p4)을 통합해 '
                          '전사·학습앱·AI 해설이 각각 101개로 1:1입니다.')
    return cm


def fix_notes(notes):
    for pr in PAIRS:
        notes.pop(pr['drop'], None)
        notes.pop(pr['keep'], None)      # 통합 해설은 data/ai/09_merge_fill_1204.py가 다시 채운다
    return notes


# ── 8. 남은 실명 마스킹 ─────────────────────────────────────────────────
MASK = [
    # 성+이름 전체
    ('김시민', '○○'), ('김성우', '○○'), ('이태민', '○○'), ('이진영', '○○'),
    ('이세민', '○○'), ('박영도', '○○'), ('이지우', '○○'),
    # 이름만 불린 호격·지칭 (지우개·지우고·태우다·좌지우지 같은 낱말과 겹치지 않게)
    ('지우가', '○○가'), ('지우한테', '○○한테'), ('지우에게', '○○에게'), ('지우야', '○○야'),
    ('지우 바꿔', '○○ 바꿔'), ('정우야', '○○야'),
    ('태우야', '○○야'), ('태우부터', '○○부터'), ('태석이의', '○○이의'), ('태석이', '○○이'),
    ('민수는 없어', '○○는 없어'), ('민수의 승리', '○○의 승리'), ('민수. 갑자기', '○○. 갑자기'),
    ('민준이 형', '○○이 형'), ('민준 형', '○○ 형'),
]


def mask_names(raw):
    n = 0
    for t in raw['transcripts']:
        b = t['body']
        for a, c in MASK:
            if a in b:
                n += b.count(a)
                b = b.replace(a, c)
        if b != t['body']:
            t['body'] = b
            t['chars'] = len(b)
    mk = raw.setdefault('masking', {})
    mk['added_2026_12_04_merge'] = [
        'PR #60 추가 발굴 원음 전사에 남아 있던 급우 이름(성+이름·호격) %d건 ○○ 처리' % n,
    ]
    if n:
        cov = raw['coverage']
        cov['chars'] = sum(len(t['body']) for t in raw['transcripts'] if not t['id'].startswith('tapp'))
    print('masked', n)
    return raw


def main():
    raw = merge_raw()
    raw = mask_names(raw)
    save('raw.json', raw)
    save('apps97.json', merge_apps())
    save('origins.json', merge_origins())
    save('questions.json', fix_questions(load('questions.json')))
    save('courses.json', fix_courses(load('courses.json')))
    save('comments.json', fix_comments(load('comments.json')))
    save('ai_notes.json', fix_notes(load('ai_notes.json')))

    # src/v6.js — 옛 딥링크 별칭 + 버전 표기
    p = os.path.join(ROOT, 'src', 'v6.js')
    js = open(p, encoding='utf-8').read()
    if 'ID_ALIAS' not in js:
        anchor = "  RAW.transcripts.forEach(t => { T[t.id] = t; });\n"
        assert anchor in js
        js = js.replace(anchor, anchor + """
  // 중복 회차 통합으로 사라진 ID의 옛 딥링크·북마크를 살아남은 회차로 잇는다.
  const ID_ALIAS = { t1126p5: 'h20261126p5bio', t1117p4: 'h20261117p4kor' };
  Object.keys(ID_ALIAS).forEach(old => { if (!T[old] && T[ID_ALIAS[old]]) T[old] = T[ID_ALIAS[old]]; });
""", 1)
    js = js.replace('2026-12-04 (v62)', '2026-12-04 (v64)')
    open(p, 'w', encoding='utf-8').write(js)
    print('patched src/v6.js')

    # head.html — 설명 문구 회차 수
    p = os.path.join(ROOT, 'src', 'head.html')
    h = open(p, encoding='utf-8').read()
    h = h.replace('강의 103개·내장 학습앱 103개', '강의 101개·내장 학습앱 101개')
    open(p, 'w', encoding='utf-8').write(h)
    print('patched src/head.html')


if __name__ == '__main__':
    main()
