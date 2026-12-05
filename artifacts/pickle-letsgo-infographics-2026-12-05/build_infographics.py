# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-05 · 내장 학습앱별 '클로드형' 인포그래픽 4카드 데이터 빌드·검증

입력
  - authoring/d_*.py           : 과목별 저작 원본(앱마다 정의·관계도·심볼 / 3단계 / 4분면 / 함정)
  - ../pickle-letsgo-exam2-v6-src/data/apps97.json : 내장 학습앱 목록(제목·과목·날짜·교시·lectid)
출력
  - data/{과목}.json           : 과목별 카드 세트(시험 순서)
  - data/all.json              : 전 과목 합본 + 메타(시험 일정·건너뛴 앱·집계)
  - viewer.html                : 데이터 내장 단일 HTML 뷰어
검증(실패 시 exit 1)
  - 앱마다 카드 정확히 4장, type 순서 concept→process→matrix→trap_check
  - process steps 정확히 3개('Step 1:'~'Step 3:'), matrix Q1~Q4 모두 비어 있지 않음
  - trap_check traps ≥ 2, ⚠️ 1개 이상 + 💡 1개 이상
  - 앱 간 본문 문자열 중복 0 (카드 제목은 규격이라 제외)
  - 저장소 앱 목록과 1:1 대조(누락·중복·존재하지 않는 id 0), 제외 과목(법과사회·지구과학) 0
  - 실명 점검: '선생님'·'쌤'·마스킹 기록에 나온 급우 이름 0
실행: python3 build_infographics.py
"""
import json, os, re, sys, importlib.util, html

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, '..', 'pickle-letsgo-exam2-v6-src', 'data', 'apps97.json')
AUTH = os.path.join(ROOT, 'authoring')
OUT = os.path.join(ROOT, 'data')

# 시험 순서(사용자 확정: 정치 응시, 법과사회 미응시)
EXAM = [
    ('독서와작문', '독서와작문', 'd_kor', '2026-12-07', '월', 1, '교과서 134~221쪽 + 학습지'),
    ('물리학Ⅰ', '물리학Ⅰ', 'd_phys', '2026-12-07', '월', 2, '교과서 98~194쪽'),
    ('정치', '정치', 'd_pol', '2026-12-08', '화', 2, 'Ⅰ~Ⅲ단원'),
    ('영어Ⅱ', '영어Ⅱ', 'd_eng', '2026-12-08', '화', 3, 'Lesson 3~4 + 10월 학력평가'),
    ('생명과학', '생명과학Ⅰ', 'd_bio', '2026-12-09', '수', 1, '교과서 120~199쪽'),
    ('미적분Ⅰ', '미적분Ⅰ', 'd_calc', '2026-12-09', '수', 2, '교과서 87~159쪽'),
]
EXCLUDED_SUBJECTS = {'법과사회': '미응시 과목(정치 선택)', '지구과학': '미응시 과목(물리학Ⅰ 선택)'}
TYPES = [('concept', '개념 정의 및 핵심 심볼'), ('process', '3단계 인과 메커니즘 흐름도'),
         ('matrix', '시험 출제 4분면 매트릭스'), ('trap_check', '함정 방지 체크리스트 & 꿀팁')]
BANNED = ['선생님', '쌤', '진우', '도현', '정민', '서현', '김유라', '○○']


def load_mod(name):
    spec = importlib.util.spec_from_file_location(name, os.path.join(AUTH, name + '.py'))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def title_of(a):
    m = re.search(r'<title>(.*?)</title>', a['html'], re.S)
    return html.unescape(m.group(1)).strip() if m else a['name']


def main():
    apps = json.load(open(SRC, encoding='utf-8'))
    by_id = {a['id']: a for a in apps}
    errors, sets, per_subject = [], [], {}
    seen_ids = set()
    for subj, label, mod, date, wd, period, scope in EXAM:
        rows = load_mod(mod).APPS
        lst = []
        for i, row in enumerate(rows, 1):
            if len(row) != 9:
                errors.append(f'{mod}#{i}: 튜플 길이 {len(row)}')
                continue
            sid, unit, d, g, sym, steps, qs, traps, note = row
            if sid in seen_ids:
                errors.append(f'중복 앱 {sid}')
            seen_ids.add(sid)
            a = by_id.get(sid)
            if not a:
                errors.append(f'저장소에 없는 앱 {sid}')
                continue
            if a['subject'] != subj:
                errors.append(f'{sid}: 과목 불일치 {a["subject"]} != {subj}')
            app_id = f'{label}_{unit}_{i:02d}'
            content = f'정의: {d}\n관계도: {g}\n심볼: {sym}'
            rec = {
                'app_id': app_id,
                'app_title': title_of(a),
                'source_app_id': sid,
                'lecture_id': a.get('lectid'),
                'subject': label,
                'class_date': a.get('date'),
                'exam': {'date': date, 'weekday': wd, 'period': period, 'scope': scope},
                'note': note,
                'author': 'pickle-letsgo',
                'cards': [
                    {'card_no': 1, 'type': 'concept', 'title': TYPES[0][1], 'content': content,
                     'definition': d, 'diagram': g, 'symbol': sym},
                    {'card_no': 2, 'type': 'process', 'title': TYPES[1][1], 'steps': list(steps)},
                    {'card_no': 3, 'type': 'matrix', 'title': TYPES[2][1],
                     'quadrants': {f'Q{k + 1}': q for k, q in enumerate(qs)}},
                    {'card_no': 4, 'type': 'trap_check', 'title': TYPES[3][1], 'traps': list(traps)},
                ],
            }
            lst.append(rec)
        per_subject[label] = lst
        sets.extend(lst)

    # ---- 스키마 검증
    for r in sets:
        c = r['cards']
        if len(c) != 4:
            errors.append(f'{r["app_id"]}: 카드 {len(c)}장')
        for k, (t, ti) in enumerate(TYPES):
            if c[k]['type'] != t or c[k]['card_no'] != k + 1 or c[k]['title'] != ti:
                errors.append(f'{r["app_id"]}: 카드{k + 1} 규격 불일치')
        if not c[0]['content'].strip():
            errors.append(f'{r["app_id"]}: concept 비어 있음')
        st = c[1]['steps']
        if len(st) != 3 or any(not s.startswith(f'Step {n + 1}:') for n, s in enumerate(st)):
            errors.append(f'{r["app_id"]}: steps 규격 오류')
        q = c[2]['quadrants']
        if sorted(q) != ['Q1', 'Q2', 'Q3', 'Q4'] or any(not v.strip() for v in q.values()):
            errors.append(f'{r["app_id"]}: quadrants 규격 오류')
        tr = c[3]['traps']
        if len(tr) < 2 or not any(x.startswith('⚠️') for x in tr) or not any(x.startswith('💡') for x in tr):
            errors.append(f'{r["app_id"]}: traps 규격 오류')

    # ---- 중복 문장 검사(앱 간·앱 내 모두)
    owner = {}
    for r in sets:
        c = r['cards']
        texts = [c[0]['definition'], c[0]['diagram'], c[0]['symbol']] + c[1]['steps'] + \
            list(c[2]['quadrants'].values()) + c[3]['traps']
        for t in texts:
            key = re.sub(r'\s+', ' ', t).strip()
            if key in owner and owner[key] != r['app_id']:
                errors.append(f'중복 문장: {owner[key]} ↔ {r["app_id"]}: {key[:50]}')
            elif key in owner:
                errors.append(f'앱 내 중복 문장: {r["app_id"]}: {key[:50]}')
            owner[key] = r['app_id']

    # ---- 실명·호칭 점검
    blob = json.dumps(sets, ensure_ascii=False)
    for b in BANNED:
        if b in blob:
            errors.append(f'금지어 포함: {b}')

    # ---- 저장소 앱 목록과 대조
    skipped, missing = [], []
    for a in apps:
        if a['subject'] in EXCLUDED_SUBJECTS:
            skipped.append({'source_app_id': a['id'], 'subject': a['subject'], 'title': title_of(a),
                            'reason': EXCLUDED_SUBJECTS[a['subject']]})
        elif a['id'] not in seen_ids:
            missing.append(a['id'])
    if missing:
        errors.append(f'카드 없는 응시 과목 앱: {missing}')
    for r in sets:
        if by_id[r['source_app_id']]['subject'] in EXCLUDED_SUBJECTS:
            errors.append(f'제외 과목 앱 포함: {r["source_app_id"]}')

    counts = {k: {'apps': len(v), 'cards': sum(len(x['cards']) for x in v)} for k, v in per_subject.items()}
    total = {'apps': len(sets), 'cards': sum(len(x['cards']) for x in sets),
             'repo_apps': len(apps), 'skipped': len(skipped)}
    if errors:
        print('FAIL', len(errors))
        for e in errors:
            print(' -', e)
        sys.exit(1)

    os.makedirs(OUT, exist_ok=True)
    fn = {'독서와작문': 'kor', '물리학Ⅰ': 'phys', '정치': 'pol', '영어Ⅱ': 'eng', '생명과학Ⅰ': 'bio', '미적분Ⅰ': 'calc'}
    for label, lst in per_subject.items():
        json.dump(lst, open(os.path.join(OUT, f'{fn[label]}.json'), 'w', encoding='utf-8'),
                  ensure_ascii=False, indent=1)
    meta = {
        'schema': 'claude-style-4card/v1',
        'author': 'pickle-letsgo',
        'generated': '2026-12-05',
        'source': 'artifacts/pickle-letsgo-exam2-v6-src/data/apps97.json + data/ai_notes.json',
        'exam_order': [{'subject': l, 'date': d, 'weekday': w, 'period': p, 'scope': s}
                       for _, l, _, d, w, p, s in EXAM],
        'counts': counts, 'total': total, 'skipped': skipped,
    }
    allj = {'meta': meta, 'sets': sets}
    json.dump(allj, open(os.path.join(OUT, 'all.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

    tpl = open(os.path.join(ROOT, 'viewer.template.html'), encoding='utf-8').read()
    data = json.dumps(allj, ensure_ascii=False).replace('</', '<\\/')
    open(os.path.join(ROOT, 'viewer.html'), 'w', encoding='utf-8').write(tpl.replace('/*__DATA__*/null', data))
    print('PASS')
    print(json.dumps({'counts': counts, 'total': total}, ensure_ascii=False))


if __name__ == '__main__':
    main()
