#!/usr/bin/env python3
"""2차고사 통합 앱 빌더 — 확정된 독서와 작문·영어Ⅱ 범위만 단일 HTML로 구성.

원본 JSON은 보존하고, 공개 앱 출력용 payload에서 두 과목과 공식 일정만 선택한다.
사용:
  python3 build_integrated.py            # 검증 후 artifacts·exports에 쓰기
  python3 build_integrated.py --check    # 쓰지 않고 검사만
"""
import json, glob, os, sys, hashlib

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
OUTS = [
    os.path.join(REPO, 'artifacts', 'pickle-hanbyeol-exam2-integrated-pro.html'),
    os.path.join(REPO, 'artifacts', 'exam2-full-1019-1201-app.html'),
    os.path.join(REPO, 'exports', 'exam2-6subjects-integrated-pro.html'),
    os.path.join(REPO, 'exports', 'exam2-6subjects-final.html'),
]
ORDER = ['독서와작문', '영어Ⅱ']
SUBJECTS = set(ORDER)
EXPECTED_EXAMS = {
    '독서와작문': ('12/07(월)', '1교시', '09:10~10:00'),
    '영어Ⅱ': ('12/08(화)', '3교시', '11:50~12:40'),
}

# Owner-directed hold: the 11/17 p4 Korean AI HTMLs match Gmail copies at HTML-byte level only.
# This does not establish transcript/audio/class duplication; transcript source/hash, actual period,
# and official-scope match remain unconfirmed.
EXCLUDED_CANDIDATE_APP_IDS = {'a1117_p4_국어_로봇도덕적지위_수필'}
EXCLUDED_CANDIDATE_TRANSCRIPT_IDS = {'h20261117p4kor'}
EXCLUDED_CANDIDATE_RECORDS = {
    ('2026-11-17', 4, '독서와작문', '「로봇의 도덕적 지위」 수필 쓰기(국어 2차시)')
}


def js_json(obj):
    s = json.dumps(obj, ensure_ascii=False, separators=(',', ':'))
    return s.replace('</', '<\\/').replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')


def filter_event(event, unrelated_subjects):
    """Keep calendar structure but suppress unrelated subject names/details."""
    ev = dict(event)
    if 'override' in ev:
        ev['override'] = {k: (v if v in SUBJECTS else None) for k, v in ev['override'].items()}
    label = ev.get('label', '')
    if any(name in label for name in unrelated_subjects):
        ev['label'] = '학사 일정 메모 (다른 과목 세부 내용은 제외)'
    return ev


def filter_payload(base, subs, raw, extra):
    """Make a two-subject app view without editing any source JSON files."""
    unrelated_subjects = tuple(s for s in base['subjects'] if s not in SUBJECTS)
    base['subjects'] = {s: base['subjects'][s] for s in ORDER}
    base['records'] = [
        r for r in base['records']
        if r.get('s') in SUBJECTS
        and (r.get('d'), r.get('p'), r.get('s'), r.get('t')) not in EXCLUDED_CANDIDATE_RECORDS
    ]
    base['unmapped'] = []
    base['template'] = {
        day: [s if s in SUBJECTS else None for s in periods]
        for day, periods in base['template'].items()
    }
    base['events'] = {d: filter_event(ev, unrelated_subjects) for d, ev in base['events'].items()}
    base['units'] = {s: base['units'].get(s, []) for s in ORDER}
    base['concepts'] = {s: base['concepts'].get(s, []) for s in ORDER}
    base['enrichment'] = [x for x in base['enrichment'] if x.get('s') in SUBJECTS]
    base['skipped'] = [x for x in base['skipped'] if x.get('s') in SUBJECTS]
    base['selection'] = {
        'fixed': [], 'off': [],
        'note': '이 앱은 사용자가 지정한 독서와 작문·영어Ⅱ 두 과목만 표시합니다.'
    }
    base['exam'] = [
        {**day, 'rows': [row for row in day['rows'] if row[2] in SUBJECTS]}
        for day in base['exam']
    ]
    base['exam'] = [day for day in base['exam'] if day['rows']]

    # Reflect the user-supplied official range while identifying the missing mock source.
    # Keep textbook units distinct from worksheet page numbering and show the correction source.
    kor = base['subjects']['독서와작문']
    kor['scope'] = '교과서 4~6단원 + 학습지 134–221쪽'
    kor['scopeSource'] = '쪽수 출처: 2026-12-09 BAZE 감사 정정(사용자 확인) — 134–221쪽은 학습지 쪽수이며 교과서 쪽수가 아닙니다.'
    kor['fnote'] = (kor.get('fnote', '').strip() + (' ' if kor.get('fnote') else '') + kor['scopeSource'])
    eng = base['subjects']['영어Ⅱ']
    note = '공식 범위에 고2 10월 모의고사가 포함되지만, 모의고사 원문·문항·해설은 현재 자료에서 확인되지 않아 임의로 만들지 않았습니다.'
    eng['fnote'] = (eng.get('fnote', '').strip() + (' ' if eng.get('fnote') else '') + note)

    # Only the two requested subjects are embedded. No 11/12 BAZE candidate HTML/PNG is loaded here.
    subs = [d for d in subs if d.get('subj') in SUBJECTS]
    by_subj = {d['subj']: d for d in subs}
    assert set(by_subj) == SUBJECTS, sorted(by_subj)
    for d in subs:
        d['cards'] = list(d['cards'])
        d['quiz'] = list(d['quiz'])

    skipped_keys = {(x.get('d'), x.get('p'), x.get('s')) for x in base['skipped']}
    raw['transcripts'] = [
        t for t in raw['transcripts']
        if t.get('subject') in SUBJECTS
        and (t.get('date'), t.get('period'), t.get('subject')) not in skipped_keys
        and t.get('id') not in EXCLUDED_CANDIDATE_TRANSCRIPT_IDS
        and t.get('id') != 't1126p4'  # 11/26 Korean period and unit were explicitly estimates.
    ]
    raw['apps'] = [
        a for a in raw['apps']
        if a.get('subject') in SUBJECTS
        and a.get('scope') != 'out'
        and (a.get('date'), a.get('period'), a.get('subject')) not in skipped_keys
        and a.get('id') not in EXCLUDED_CANDIDATE_APP_IDS
    ]
    # Keep the existing English-II entry; compare only text objects in this payload, not source originals.
    assert any(t.get('id') == 't1117p4' for t in raw['transcripts'])
    assert any(a.get('id') == 'a1117_p4_영어_가정법should생략' for a in raw['apps'])
    body_subjects = {}
    for t in raw['transcripts']:
        if t.get('body'):
            body_subjects.setdefault(t['body'], set()).add(t.get('subject'))
    assert not any(len(subjects) > 1 for subjects in body_subjects.values())
    raw['coverage'] = dict(raw['coverage'])
    raw['coverage']['lessons'] = len(raw['transcripts'])
    raw['coverage']['subjects'] = ORDER[:]
    raw['coverage']['chars'] = sum(int(t.get('chars') or len(t.get('body', ''))) for t in raw['transcripts'])
    dates = [t.get('date') for t in raw['transcripts'] if t.get('date')]
    raw['coverage']['first'] = min(dates) if dates else ''
    raw['coverage']['last'] = max(dates) if dates else ''

    extra['compare'] = [x for x in extra['compare'] if x.get('s') in SUBJECTS]
    extra['cheat'] = [x for x in extra['cheat'] if x.get('s') in SUBJECTS]
    extra['essay'] = [x for x in extra['essay'] if x.get('s') in SUBJECTS]
    extra['guard'] = {
        k: [x for x in extra['guard'].get(k, []) if x.get('s') in SUBJECTS]
        for k in ('mis', 'out')
    }
    plan_days = []
    for day in extra['planner'].get('days', []):
        tasks = [t for t in day.get('tasks', []) if t.get('s') in SUBJECTS]
        if not tasks:
            continue
        for task in tasks:
            if task.get('s') == '영어Ⅱ' and '모의고사' in task.get('t', ''):
                task['t'] = '고2 10월 모의고사 원문 확보 여부 확인 (자료 미확보 · 문항 생성 안 함)'
        day['tasks'] = tasks
        day['focus'] = ' · '.join(s for s in ORDER if any(t.get('s') == s for t in tasks)) + ' 학습 블록'
        # Remove stale D-day and unrelated subject names from the generated label.
        day['lab'] = day.get('lab', '').split(' · ')[0] + ' · 학습'
        plan_days.append(day)
    extra['planner'] = {'days': plan_days}

    observed = {}
    for day in base['exam']:
        for period, time, subject in day['rows']:
            observed[subject] = (day['day'], period, time)
    assert observed == EXPECTED_EXAMS, observed
    assert [d['subj'] for d in sorted(subs, key=lambda x: ORDER.index(x['subj']))] == ORDER
    return base, subs, raw, extra


def load_data():
    base = json.load(open(os.path.join(ROOT, 'base.json'), encoding='utf-8'))
    subs = [json.load(open(f, encoding='utf-8')) for f in sorted(glob.glob(os.path.join(ROOT, 'data', '*.json')))
            if os.path.basename(f) not in ('raw.json', 'extras.json')]
    raw = json.load(open(os.path.join(ROOT, 'data', 'raw.json'), encoding='utf-8'))
    extra = json.load(open(os.path.join(ROOT, 'data', 'extras.json'), encoding='utf-8'))
    base, subs, raw, extra = filter_payload(base, subs, raw, extra)
    subs.sort(key=lambda d: ORDER.index(d['subj']))
    ids = set()
    for d in subs:
        for c in d['cards']:
            assert c['id'] not in ids, c['id']; ids.add(c['id'])
            for k in ('unit', 'src', 'q', 'a', 'trap', 'keys'):
                assert c.get(k), (c['id'], k)
        for q in d['quiz']:
            assert q['id'] not in ids, q['id']; ids.add(q['id'])
            assert q['type'] in ('mcq', 'ox', 'short'), q
            if q['type'] == 'mcq':
                assert len(q['opts']) == 4 and 0 <= q['a'] < 4, q['id']
    pro = {'subjects': subs, 'stats': {'cards': sum(len(d['cards']) for d in subs),
                                       'quiz': sum(len(d['quiz']) for d in subs)}}
    return base, pro, raw, extra


def build(base, pro, raw, extra, verify):
    css = open(os.path.join(SRC, 'style.css'), encoding='utf-8').read()
    css += '\n' + open(os.path.join(SRC, 'style-extra.css'), encoding='utf-8').read()
    head = open(os.path.join(SRC, 'head.html'), encoding='utf-8').read().replace('<!--STYLE-->', '<style>\n' + css + '</style>')
    js = '\n'.join(open(p, encoding='utf-8').read() for p in sorted(glob.glob(os.path.join(SRC, 'js', '*.js'))))
    payload = ('const BASE = ' + js_json(base) + ';\n'
               'const PRO = ' + js_json(pro) + ';\n'
               'const RAW = ' + js_json(raw) + ';\n'
               'const EXTRA = ' + js_json(extra) + ';\n'
               'const VERIFY = ' + js_json(verify) + ';\n')
    return head + '<script>\n' + payload + js + '\n</script>\n</body>\n</html>\n'


def main():
    base, pro, raw, extra = load_data()
    vpath = os.path.join(ROOT, 'verify-report.json')
    verify = json.load(open(vpath, encoding='utf-8')) if os.path.exists(vpath) else None
    html = build(base, pro, raw, extra, verify)
    print('subjects', ', '.join(ORDER), 'records', len(base['records']), 'cards', pro['stats']['cards'],
          'quiz', pro['stats']['quiz'], 'raw', len(raw['transcripts']), 'apps', len(raw['apps']),
          'compare', len(extra['compare']), 'essay', len(extra['essay']))
    print('bytes', len(html.encode()), 'MB', round(len(html.encode()) / 1048576, 2), 'verify', bool(verify))
    assert '555242ef' not in html and 'BAZE_화면이미지_0' not in html
    if '--check' in sys.argv:
        return
    for out in OUTS:
        os.makedirs(os.path.dirname(out), exist_ok=True)
        with open(out, 'w', encoding='utf-8') as f:
            f.write(html)
        print('wrote', out, hashlib.sha1(html.encode()).hexdigest()[:10])


if __name__ == '__main__':
    main()
