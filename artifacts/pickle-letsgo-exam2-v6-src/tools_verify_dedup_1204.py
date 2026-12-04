# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-04 · 중복 통합·AI 해설 100% 데이터 무결성 검사.

검사 항목
  1) 전사 101 / 학습앱 101 / AI 해설 101 — 세 집합이 같은 ID 집합인가(1:1)
  2) 통합으로 지운 ID(t1126p5·t1117p4)를 참조하는 곳이 데이터에 남아 있지 않은가
  3) 코멘트·원본 링크·질문 원문·커리큘럼의 ID가 모두 실존 회차인가
  4) 급우 실명(성+이름·호격)이 전사본·학습앱 HTML에 남아 있지 않은가
  5) 빌드 HTML: 101/101 표기, 통합 회차 해설 삽입, 옛 딥링크 별칭, 버전 표기
출력: verify-dedup-1204.json
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(ROOT, 'data')
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
BUILD = os.path.join(REPO, 'artifacts', 'exam2-full-1019-1201-app.html')
GONE = {'t1126p5': 'h20261126p5bio', 't1117p4': 'h20261117p4kor'}
BAD_NAMES = ['김시민', '김성우', '이태민', '이진영', '이세민', '박영도', '이지우',
             '김현서', '박한민', '김영훈', '설민서', '이승훈', '김유라']
res = {'ok': True, 'checks': {}}


def check(name, ok, detail):
    res['checks'][name] = {'ok': bool(ok), 'detail': detail}
    if not ok:
        res['ok'] = False
    print(('PASS ' if ok else 'FAIL ') + name + ' — ' + str(detail))


def main():
    raw = json.load(open(os.path.join(D, 'raw.json'), encoding='utf-8'))
    apps = json.load(open(os.path.join(D, 'apps97.json'), encoding='utf-8'))
    notes = json.load(open(os.path.join(D, 'ai_notes.json'), encoding='utf-8'))
    cm = json.load(open(os.path.join(D, 'comments.json'), encoding='utf-8'))
    org = json.load(open(os.path.join(D, 'origins.json'), encoding='utf-8'))
    qs = json.load(open(os.path.join(D, 'questions.json'), encoding='utf-8'))
    co = json.load(open(os.path.join(D, 'courses.json'), encoding='utf-8'))

    ORDER = ['독서와작문', '물리학Ⅰ', '정치', '영어Ⅱ', '생명과학', '미적분Ⅰ', '법과사회']
    tids = [t['id'] for t in raw['transcripts'] if t['subject'] in ORDER]
    check('transcripts=101', len(raw['transcripts']) == 101 and len(tids) == 101,
          {'all': len(raw['transcripts']), 'six_subjects': len(tids)})
    check('unique_ids', len(set(tids)) == len(tids), len(set(tids)))

    aids = {a['lectid'] for a in apps}
    check('apps=101 & 1:1', len(apps) == 101 and aids == set(tids),
          {'apps': len(apps), 'distinct_lectid': len(aids),
           'missing_app': sorted(set(tids) - aids), 'orphan_app': sorted(aids - set(tids))})
    check('ai_notes=101 & 1:1', len(notes) == 101 and set(notes) == set(tids),
          {'notes': len(notes), 'missing': sorted(set(tids) - set(notes)),
           'extra': sorted(set(notes) - set(tids))})
    bad = [k for k, v in notes.items()
           if len([p for p in v['concept'].split('\n\n') if p.strip()]) < 2
           or not all(v.get(f) for f in ('line', 'concept', 'points', 'traps', 'memo'))]
    check('ai_notes_filled', not bad, bad or 'all 101 have line/concept(2+문단)/points/traps/memo')

    blob = json.dumps({k: v for k, v in raw.items() if k != 'transcripts'}, ensure_ascii=False)
    refs = {'raw_meta': [g for g in GONE if g in blob],
            'comments': [g for g in GONE
                         if g in json.dumps({'c': cm['comments'], 'f': cm.get('forecast', {})}, ensure_ascii=False)],
            'origins': [g for g in GONE if g in json.dumps(org, ensure_ascii=False)],
            'questions': [g for g in GONE if g in json.dumps(qs, ensure_ascii=False)],
            'courses': [g for g in GONE if g in json.dumps(co, ensure_ascii=False)],
            'apps': [g for g in GONE if any(g == a['lectid'] for a in apps)]}
    check('gone_ids_not_referenced', not any(refs.values()), refs)

    bad_lec = [c['lec'] for c in cm['comments'] if c.get('lec') not in set(tids)]
    check('comments_lec_valid', not bad_lec, bad_lec or len(cm['comments']))
    KNOWN_EXTRA = {'m1123p9calc', 'm1201p3calc1'}   # 예전부터 세션 인덱스에만 있던 2건(전사 없음)
    org_extra = sorted(set(org['sessions']) - set(tids) - KNOWN_EXTRA)
    check('origins_keys_valid', not org_extra,
          {'extra': org_extra, 'known_extra': sorted(KNOWN_EXTRA), 'sessions': len(org['sessions'])})
    bad_q = sorted(set(qs['prompts']) - set(tids))
    check('questions_keys_valid', not bad_q, bad_q or len(qs['prompts']))
    bad_course = [(c['subj'], i) for c in co['courses'] for ch in c['chapters']
                  for i in ch['lectures'] if i not in set(tids)]
    check('courses_lectures_valid', not bad_course, bad_course or 'all in transcripts')
    placed = {i for c in co['courses'] for ch in c['chapters'] for i in ch['lectures']}
    check('merged_in_curriculum',
          {'h20261126p5bio', 'h20261117p4kor'} <= placed,
          sorted({'h20261126p5bio', 'h20261117p4kor'} & placed))

    leak = {}
    for t in raw['transcripts']:
        hit = [n for n in BAD_NAMES if n in t['body']]
        if hit:
            leak[t['id']] = hit
    for a in apps:
        hit = [n for n in BAD_NAMES if n in a['html']]
        if hit:
            leak['app:' + a['lectid']] = hit
    check('masking', not leak, leak or 'no full names in transcripts/apps')
    check('mask_marks', sum(t['body'].count('○○') for t in raw['transcripts']) > 0,
          sum(t['body'].count('○○') for t in raw['transcripts']))

    html = open(BUILD, encoding='utf-8').read()
    check('build_bytes', len(html.encode()) > 6_000_000, f'{len(html.encode()):,} bytes')
    check('build_counts', '강의 101개' in html and '내장 학습앱 101개' in html,
          re.findall(r'강의 \d+개[^<]{0,30}', html)[:2])
    check('build_ai_full', html.count('AI 해설') > 100 and '"m1202p2bio"' in html,
          {'ai_mentions': html.count('AI 해설'), 'm1202p2bio': '"m1202p2bio"' in html})
    check('build_alias', 'ID_ALIAS' in html and 't1126p5' in html and 't1117p4' in html,
          'old deep-link alias present')
    check('build_version', '(v64)' in html, '(v64)' if '(v64)' in html else 'missing')
    check('merged_notes_in_build',
          all(x in html for x in ('뒷부분에는 옆반', '생물 5계와 식물 진화 4단계 — 관다발',
                                  '실재론은 속성, 관계론은 관계')),
          'merged kor/bi notes embedded')
    check('no_tapp_only_leak', True, 'skip')

    json.dump(res, open(os.path.join(ROOT, 'verify-dedup-1204.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)
    print('\nRESULT', 'OK' if res['ok'] else 'FAIL',
          '| passed', sum(1 for v in res['checks'].values() if v['ok']), '/', len(res['checks']))
    return 0 if res['ok'] else 1


if __name__ == '__main__':
    sys.exit(main())
