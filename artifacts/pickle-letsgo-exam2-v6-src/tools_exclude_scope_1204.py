# -*- coding: utf-8 -*-
"""[pickle-hanbyeol] 2026-12-04 · 사용자 지시 반영 — 비시험범위 작품 1편을 '시험 대비' 산출물에서 제외

사용자 지시(2026-12-04): "이 앱에서 그 작품은 시험범위 아님, 아예 빼버려"
→ 모의고사·치트시트·범위표·개념 카드·퀴즈·비교표·서술형·플래너에서 제외한다.
→ 수업 전사 원문(raw.json)·세션 아카이브는 '무엇을 배웠는가'의 기록이므로 보존한다(삭제 금지 규칙).

대상
  - base.json  : 독서와작문 5단원 focus 문구
  - data/kor.json : 카드 kor-04, 퀴즈 kor-q3, kor-05의 비교/함정 문구
  - data/extras.json : 비교표 c22, 서술형 e02, extras.cheat 국어 5단원 행, 플래너 12/02 과제 문구
출력
  - 각 파일 덮어쓰기 + 제외 기록(JSON) 출력
"""
import json, os, re

ROOT = os.path.dirname(os.path.abspath(__file__))
INC = os.path.join(ROOT, '..', 'pickle-hanbyeol-exam2-integrated-src')
BASE = os.path.join(INC, 'base.json')
KOR = os.path.join(INC, 'data', 'kor.json')
EXTRA = os.path.join(INC, 'data', 'extras.json')
REPORT = os.path.join(ROOT, 'verify-scope-exclusion-1204.json')

TOKENS = ('카메라와 워커', '「카메라', '카메라', '워커')
log = []


def hit(text):
    return any(t in str(text) for t in TOKENS)


def clean(text, repl='비시험범위 작품'):
    out = str(text)
    for t in ('「카메라와 워커」', '카메라와 워커', '카메라', '워커'):
        out = out.replace(t, repl)
    return re.sub(repl + r'(?:[·,]\s*' + repl + r')+', repl, out)


def dump(obj, path, **kw):
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, **kw)


def main():
    # 1) base.json — 시험범위 요약에서 제외
    b = json.load(open(BASE, encoding='utf-8'))
    focus = b['subjects']['독서와작문']['focus']
    for i, f in enumerate(focus):
        if hit(f):
            log.append({'file': 'base.json', 'where': f'focus[{i}]', 'before': f})
            focus[i] = ('<b>5단원 문학</b> — 「눈길」: 인물·상황·서술자의 태도 파악, 작품 해석(11/17·11/18 수업 기록) '
                        '· 사용자 지시(2026-12-04)로 비시험범위 작품 1편 제외')
    dump(b, BASE, indent=1)

    # 2) kor.json — 원본 서식(한 줄 배열)을 유지하는 텍스트 수술
    src = open(KOR, encoding='utf-8').read()

    def drop_object(text, id_value):
        i = text.find('      "id": "%s",' % id_value)
        if i < 0:
            return text, False
        b = text.rfind('    {\n', 0, i)
        e = text.find('\n    },\n', i)
        return text[:b] + text[e + len('\n    },\n'):], True

    for oid in ('kor-04', 'kor-q3'):
        src, ok = drop_object(src, oid)
        log.append({'file': 'kor.json', 'where': 'object ' + oid, 'removed': ok})
    for old, rep in (('「카메라와 워커」 = 진로·성공관의 갈등 / ', ''),
                     ('「카메라와 워커」의 인물과 섞지 말 것. ', '')):
        if old in src:
            src = src.replace(old, rep)
            log.append({'file': 'kor.json', 'where': 'text', 'before': old[:60]})
    k = json.loads(src)
    open(KOR, 'w', encoding='utf-8').write(src)

    # 3) extras.json — 비교표·서술형·치트 행·플래너
    e = json.load(open(EXTRA, encoding='utf-8'))
    e['compare'] = [c for c in e['compare'] if not hit(json.dumps(c, ensure_ascii=False))]
    e['essay'] = [c for c in e['essay'] if not hit(json.dumps(c, ensure_ascii=False))]
    for cs in e['cheat']:
        if cs.get('s') != '독서와작문':
            continue
        secs = []
        for sec in cs['secs']:
            rows = [r for r in sec['rows'] if not hit(r[0]) and not hit(r[1])]
            if len(rows) != len(sec['rows']):
                log.append({'file': 'extras.json', 'where': 'cheat ' + sec['t'], 'before': str(len(sec['rows'])) + '행 → ' + str(len(rows)) + '행'})
            if rows:
                secs.append({'t': sec['t'], 'rows': rows})
        cs['secs'] = secs
        cs['must'] = [m for m in cs.get('must', []) if not hit(m)]
    for day in e['planner']['days']:
        for task in day['tasks']:
            if hit(task.get('t', '')):
                log.append({'file': 'extras.json', 'where': 'planner ' + day['d'], 'before': task['t']})
                task['t'] = clean(task['t'])
    dump(e, EXTRA, separators=(',', ':'))

    # 검증: 시험 대비 데이터(base focus·카드·퀴즈·비교표·서술형·치트·플래너)에 잔존 0
    blob = json.dumps([b['subjects']['독서와작문']['focus'], k, e], ensure_ascii=False)
    left = [m.start() for m in re.finditer('|'.join(TOKENS), blob)]
    report = {'author': 'pickle-hanbyeol', 'date': '2026-12-04', 'removed': log,
              'residualInExamScope': len(left), 'ok': not left}
    json.dump(report, open(REPORT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('제외', len(log), '건 | 시험대비 데이터 잔존', len(left), '| ok', report['ok'])
    for r in log:
        print(' -', r['file'], r['where'], '|', str(r.get('before', r.get('removed')))[:80])


if __name__ == '__main__':
    main()
