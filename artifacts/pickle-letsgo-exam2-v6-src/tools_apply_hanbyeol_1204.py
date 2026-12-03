# -*- coding: utf-8 -*-
"""[pickle-hanbyeol] 2026-12-04 · v7 데이터 병합기

총괄 파일(data/v7_authored.py, tools_build_v7.py)은 건드리지 않고,
이미 만들어진 data/v7.json에 내 담당분만 병합한다.

  - 독서와작문 · 물리학Ⅰ · 생명과학: 20문항씩(총 60문항) 새로 채움 → ready
  - 법과사회: 총괄 초안 20문항 유지 + 심화 20문항 추가(중복 없음) → 40문항
  - 10분 치트시트: 세 과목 항목 보강(CHEAT_PATCH)
  - 사용자 지시(2026-12-04): 「카메라와 워커」는 시험범위가 아니므로 문항·치트시트·단원 목록에서 제외

사용:
  python3 tools_apply_hanbyeol_1204.py           # 병합 후 data/v7.json에 쓰기
  python3 tools_apply_hanbyeol_1204.py --check   # 현재 v7.json만 검사

정답 위치는 총괄 규칙(PR #45)대로 ①~⑤ 각 4문항(법과사회는 각 8문항)으로 균형 배치한다.
"""
import json, os, random, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ROOT, 'data'))
from v7_authored_hanbyeol import KOR, PHYS, BIO, LAW_EXTRA, CHEAT_PATCH  # noqa: E402

OUT = os.path.join(ROOT, 'data', 'v7.json')
REPORT = os.path.join(ROOT, 'verify-v7-hanbyeol-1204.json')
ORDER = ['독서와작문', '물리학Ⅰ', '정치', '영어Ⅱ', '생명과학', '미적분Ⅰ', '법과사회']
EXAM = {'독서와작문': '12/07(월) 1교시', '물리학Ⅰ': '12/07(월) 2교시', '정치': '12/08(화) 2교시',
        '법과사회': '12/08(화) 2교시', '영어Ⅱ': '12/08(화) 3교시', '생명과학': '12/09(수) 1교시',
        '미적분Ⅰ': '12/09(수) 2교시'}
KEYS = ('n', 'unit', 'q', 'opts', 'a', 'why', 'trap')

EXCLUDED = ('카메라와 워커', '카메라', '워커', 'camera', 'walker', 'worker')


def excluded(text):
    t = str(text).lower()
    return any(x.lower() in t for x in EXCLUDED)


def balance(items, seed):
    """정답 위치를 ①~⑤에 고르게 배분하고 순서를 섞는다(해설·선지 내용은 그대로)."""
    rnd = random.Random(seed)
    out = []
    for q in items:
        q = dict(q)
        opts = list(q['opts'])
        target = len(out) % 5
        if q['a'] != target:
            opts[q['a']], opts[target] = opts[target], opts[q['a']]
            q['opts'] = opts
            q['a'] = target
        out.append(q)
    rnd.shuffle(out)
    for i, q in enumerate(out, 1):
        q['n'] = i
    return out


def merge():
    data = json.load(open(OUT, encoding='utf-8'))
    mock, cheat = data['mock'], data['cheat']
    subs = {s['subj']: s for s in mock['subjects']}
    removed = []

    # ── 3과목 60문항 ──────────────────────────────────────────────
    for subj, items, seed in (('독서와작문', KOR, 1204), ('물리학Ⅰ', PHYS, 1207), ('생명과학', BIO, 1209)):
        qs = balance(items, seed)
        mock['items'][subj] = qs
        s = subs[subj]
        s['ready'] = True
        s['count'] = len(qs)
        s['prep'] = 0
        s['minutes'] = 20
        s['source'] = 'pickle-hanbyeol 직접 작성 · 10/19~12/02 수업 전사·AI 해설·범위표 근거(이슈 #25)'
        s['units'] = sorted({q['unit'] for q in qs})

    # ── 법과사회: 초안 20 + 심화 20 ───────────────────────────────
    law = mock['items']['법과사회']
    seen = {re.sub(r'\s+', '', q['q']) for q in law}
    extra = [q for q in balance(LAW_EXTRA, 1208) if re.sub(r'\s+', '', q['q']) not in seen]
    law_all = []
    for q in law + extra:
        q = dict(q)
        q['n'] = len(law_all) + 1
        law_all.append(q)
    mock['items']['법과사회'] = law_all
    s = subs['법과사회']
    s['count'] = len(law_all)
    s['prep'] = 0
    s['minutes'] = 40
    s['source'] = ('총괄 pickle-letsgo 초안 20문항 + pickle-hanbyeol 심화 20문항(형사절차·청소년 근로) · '
                   '수업 전사·퍼플렉시티 세션(10/22 · 11/16 · 11/17 · 11/24) 근거')
    s['units'] = sorted({q['unit'] for q in law_all})

    # ── 치트시트 3과목 보강 ───────────────────────────────────────
    for subj, patch in CHEAT_PATCH.items():
        cur = dict(cheat['items'][subj])
        cur.update({'exam': patch['exam'], 'scope': patch['scope'],
                    'secs': [{'t': t, 'rows': [list(r) for r in rows]} for t, rows in patch['secs']],
                    'numbers': list(patch.get('numbers', [])), 'traps': list(patch.get('traps', []))})
        cheat['items'][subj] = cur

    # ── 범위 제외: 「카메라와 워커」 ───────────────────────────────
    def scrub(text):
        out = str(text)
        for tok in ('「카메라와 워커」', '카메라와 워커', '카메라', '워커'):
            out = out.replace(tok, '다른 작품')
        return out

    for subj in ORDER:
        kept = []
        for q in mock['prep'].get(subj, []):
            if excluded(q.get('q', '')) or excluded(q.get('unit', '')):
                removed.append({'where': 'prep', 'subj': subj, 'q': q.get('q', '')[:90]})
                continue
            q = dict(q)
            for k in ('unit', 'q', 'why', 'trap'):
                if k in q and isinstance(q[k], str) and excluded(q[k]):
                    removed.append({'where': 'prep-' + k, 'subj': subj, 'q': q[k][:90]})
                    q[k] = scrub(q[k])
            kept.append(q)
        if subj in mock['prep']:
            mock['prep'][subj] = kept
        cs = cheat['items'].get(subj)
        if cs:
            new_secs = []
            for sec in cs['secs']:
                if excluded(sec['t']):
                    removed.append({'where': 'cheat-sec', 'subj': subj, 'q': sec['t']})
                    continue
                rows = [r for r in sec['rows'] if not (excluded(r[0]) or excluded(r[1]))]
                if len(rows) != len(sec['rows']):
                    removed.append({'where': 'cheat-row', 'subj': subj, 'q': sec['t']})
                if rows:
                    new_secs.append({'t': sec['t'], 'rows': rows})
            cs['secs'] = new_secs
            cs['traps'] = [t for t in cs.get('traps', []) if not excluded(t)]
    for s in mock['subjects']:
        s['units'] = [u for u in s.get('units', []) if not excluded(u)]

    # ── meta ────────────────────────────────────────────────────
    ready = [s['subj'] for s in mock['subjects'] if s['ready']]
    data['meta'].update({
        'version': 'v7',
        'updated': '2026-12-04',
        'author': 'pickle-letsgo + pickle-hanbyeol',
        'note': ('실전 파이널 모의고사 — 5지선다 OMR, 자동 채점, 문항별 해설·함정 포인트. '
                 '7과목 160문항(법과사회 40문항: 총괄 초안 20 + 한별 심화 20). '
                 '10분 치트시트 7과목. 사용자 지시(2026-12-04)로 비시험범위 작품 1편을 문항·치트시트에서 제외.'),
        'readySubjects': [s for s in ORDER if s in ready],
        'totalReady': sum(s['count'] for s in mock['subjects'] if s['ready']),
    })
    return data, removed


def verify(data):
    errs, dist = [], {}
    for subj in ORDER:
        qs = data['mock']['items'].get(subj, [])
        if not qs:
            continue
        seen_q, cnt = {}, {i: 0 for i in range(5)}
        for q in qs:
            missing = [k for k in KEYS if k not in q]
            if missing:
                errs.append(f'{subj}#{q.get("n")} 키 누락 {missing}')
                continue
            if not isinstance(q['opts'], list) or len(q['opts']) != 5:
                errs.append(f'{subj}#{q["n"]} 선지 수 {len(q.get("opts") or [])}')
            if len({o.strip() for o in q['opts']}) != 5:
                errs.append(f'{subj}#{q["n"]} 선지 중복')
            if any(not str(o).strip() for o in q['opts']):
                errs.append(f'{subj}#{q["n"]} 빈 선지')
            if not isinstance(q['a'], int) or not 0 <= q['a'] <= 4:
                errs.append(f'{subj}#{q["n"]} 정답 index {q["a"]}')
            else:
                cnt[q['a']] += 1
            if not str(q['why']).strip() or not str(q['trap']).strip():
                errs.append(f'{subj}#{q["n"]} 해설/함정 비어 있음')
            key = re.sub(r'\s+', '', q['q'])
            if key in seen_q:
                errs.append(f'{subj} 문항 중복: #{seen_q[key]} ↔ #{q["n"]}')
            seen_q[key] = q['n']
        for q in qs:
            if excluded(q['q']) or excluded(q['unit']):
                errs.append(f'{subj}#{q["n"]} 범위 제외 항목 포함')
        for i, v in enumerate(qs, 1):
            if qs[i - 1]['n'] != i:
                errs.append(f'{subj} 번호 불연속 (위치 {i} ≠ n {qs[i-1]["n"]})')
                break
        dist[subj] = cnt
        n = len(qs)
        if n % 5 == 0:
            for i, c in cnt.items():
                if c != n // 5:
                    errs.append(f'{subj} 정답 분포 불균형 ①②③④⑤={list(cnt.values())}')
                    break
    for subj, cs in data['cheat']['items'].items():
        if not cs.get('exam') or not cs.get('scope'):
            errs.append(f'cheat {subj} exam/scope 누락')
        for sec in cs.get('secs', []):
            if len(sec.get('t', '')) == 0 or not sec.get('rows'):
                errs.append(f'cheat {subj} 빈 섹션')
            for r in sec.get('rows', []):
                if len(r) != 2:
                    errs.append(f'cheat {subj} 행 형식 오류 {r}')
        if excluded(json.dumps(cs, ensure_ascii=False)):
            errs.append(f'cheat {subj} 범위 제외 항목 포함')
    raw = open(OUT, encoding='utf-8').read() if '--check' not in sys.argv else ''
    return errs, dist, raw


def main():
    check = '--check' in sys.argv
    if check:
        data = json.load(open(OUT, encoding='utf-8'))
        removed = []
    else:
        data, removed = merge()

    total = sum(len(data['mock']['items'].get(s, [])) for s in ORDER)
    print('ready', data['meta']['readySubjects'], '| totalReady', data['meta']['totalReady'], '| items', total)
    for s in data['mock']['subjects']:
        print(f"  {s['subj']:<6} ready={s['ready']} count={s['count']} min={s['minutes']} prep={s['prep']}")
    errs, dist, _ = verify(data)
    print('정답 분포', {k: list(v.values()) for k, v in dist.items()})
    if removed:
        print('범위 제외로 삭제:', len(removed))
        for r in removed:
            print('   -', r['where'], r['subj'], '|', r['q'])

    report = {'author': 'pickle-hanbyeol', 'date': '2026-12-04', 'ok': not errs,
              'totalItems': total, 'totalReady': data['meta']['totalReady'],
              'subjects': [{k: s[k] for k in ('subj', 'ready', 'count', 'minutes', 'prep')} for s in data['mock']['subjects']],
              'answerDistribution': dist, 'excludedScopeRemoved': removed, 'errors': errs}
    if errs:
        print('검사 실패', len(errs))
        for e in errs[:40]:
            print('  !', e)
    if not check and not errs:
        text = json.dumps(data, ensure_ascii=False, indent=1)
        # 파일 전체에 범위 제외 항목이 남아 있지 않은지 확인
        if excluded(text):
            errs.append('v7.json 전체에 범위 제외 항목(카메라/워커)이 남아 있음')
            report['ok'] = False
            report['errors'] = errs
            print('검사 실패:', errs[-1])
        else:
            open(OUT, 'w', encoding='utf-8').write(text)
            print('wrote data/v7.json', round(len(text.encode()) / 1024, 1), 'KB')
    json.dump(report, open(REPORT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('report', os.path.relpath(REPORT, ROOT), '| ok =', report['ok'])
    sys.exit(1 if errs else 0)


if __name__ == '__main__':
    main()
