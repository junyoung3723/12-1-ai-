# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-02 — 퍼플렉시티 데이터 내보내기(12-02 17:18 메일) 반영

- 원본: Gmail `1a235d5a4ead3aba` 의 다운로드 링크 → user_data_export_2026-12-02-08-15-16_*.zip
  · conversations-20261202_081516-d72511ad.json (대화 4,695개, 첫 질문 전문 + 답변)
- 10/19~12/02 구간에서 6과목 수업 전사본으로 확인된 세션만 반영한다.
  · 확인 근거: 세션 첫 줄의 "11월 26일 목 1교시 정치" 같은 날짜·교시·과목 표기,
    시간표(base.json template)의 해당 요일·교시 과목, 본문 키워드.
  · 지구과학·법과사회·인간과심리·보건 등은 제외(응시 6과목 원칙).
- 짧은 '수업 기록 요약'만 있던 회차는 전문으로 교체하고, 없던 회차 2개(11/27 4교시 영어, 12/01 4교시 영어)를 추가한다.
- AGENTS.md 3조: 급우 이름은 ○○로 마스킹. 기존 원문은 건드리지 않는다.
"""
import json, os, re

ROOT = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(ROOT, 'data', 'raw.json')
ORIG = os.path.join(ROOT, 'data', 'origins.json')
PX = os.path.join(ROOT, 'data', 'px_export_1202.json')
SRC_ZIP = '/workspace/downloads/user_data_export_2026-12-02-08-15-16_8412de6e-c3ce-47b6-ad70-8dc39d0b8064_2qBXA.zip'
CONV = '/workspace/work/perplexity_export_1202/px/conversations-20261202_081516-d72511ad.json'

PX_BASE = 'https://www.perplexity.ai/session/'
SRC_REPL = '퍼플렉시티 전사(2026-12-02 내보내기 전문)'
SRC_NEW = '퍼플렉시티 전사(2026-12-02 내보내기)'

# 급우 이름 마스킹(새로 반영하는 본문에만 적용)
MASK = [
    ('도윤', '○○'),
    ('지우', '○○'),
    ('서윤', '○○'),
    ('지수', '○○'),
]

REPLACE = {
    't1126p1': dict(uuid='b91960bb-5d2f-4160-a662-1db4f5f17826', period='1',
                    title='11/26 1교시 정치 — 사법부: 법원과 헌법재판소'),
    't1126p4': dict(uuid='fa8de3b3-2445-47e8-a4da-9dc557c21dff', period='4',
                    title='11/26 4교시 독서와 작문 — DMZ 르포·인류세'),
    'h20261126p5bio': dict(uuid='eddb3d98-d244-4e4e-a093-50188c1e94d5', period='6',
                           title='11/26 6교시 생명과학 — 생물 5계·식물 진화·배발생'),
    't1126p5': dict(uuid='eddb3d98-d244-4e4e-a093-50188c1e94d5', period='6',
                    title='11/26 6교시 생명과학 — 생물 5계·식물 진화·배발생'),
    'tr1127p3': dict(uuid='ec97730f-9470-4818-b2cb-3928bd728a54', period='3',
                     title='11/27 3교시 독서와 작문 — 기후 위기 대응, 빌 게이츠 「기후 재앙을 피하는 법」'),
    'tr1130p2': dict(uuid='3f3f3660-c611-4092-be78-e7e7c50def35', period='2',
                     title='11/30 2교시 물리학Ⅰ — 광전효과와 빛의 이중성'),
    'tr1117p3c': dict(uuid='e936fa4d-0cd2-4bd0-8b7d-e8cc93bc0f57', period='3',
                      title='11/17 3교시(옆반 1반) 미적분 — 삼차함수 그래프와 정적분 넓이'),
}

ADD = [
    dict(id='t1127p4', date='2026-11-27', period='4', subject='영어Ⅱ',
         uuid='de3c1fbd-3143-4653-a99d-44857dcaa3b1',
         title='11/27 4교시 영어Ⅱ — with 분사구문·문장 성분 점검'),
    dict(id='t1201p4', date='2026-12-01', period='4', subject='영어Ⅱ',
         uuid='eb498e80-b6cd-48af-ba3a-cb3095723228',
         title='12/01 4교시 영어Ⅱ — 조동사·완전한 문장 확인'),
]


def load_conv():
    d = json.load(open(CONV, encoding='utf-8'))['conversations']
    return {c['context_uuid']: c for c in d}


def clean(q):
    q = q.replace('\r\n', '\n').replace('\r', '\n')
    q = re.sub(r'\n{3,}', '\n\n', q).strip()
    for a, b in MASK:
        q = q.replace(a, b)
    return q


def main():
    C = load_conv()
    raw = json.load(open(RAW, encoding='utf-8'))
    T = {t['id']: t for t in raw['transcripts']}
    orig = json.load(open(ORIG, encoding='utf-8'))
    used = []

    for tid, cfg in REPLACE.items():
        t = T.get(tid)
        if not t:
            raise SystemExit('없는 강의 ID: ' + tid)
        c = C[cfg['uuid']]
        q = clean(c['entries'][0]['query'])
        before = t['chars']
        t['body'] = q
        t['chars'] = len(q)
        t['source'] = SRC_REPL
        t['period'] = cfg['period']
        t['title'] = cfg['title']
        used.append(dict(id=tid, uuid=cfg['uuid'], date=t['date'], period=t['period'],
                         subject=t['subject'], title=t['title'], chars=len(q), before=before,
                         entries=len(c['entries']),
                         answers=sum(len(e.get('answer') or '') for e in c['entries'])))
        s = orig['sessions'].setdefault(tid, {'status': 'missing', 'perplexity': [], 'baze': [], 'evidence': []})
        s['perplexity'] = [{'url': PX_BASE + cfg['uuid'], 'label': '퍼플렉시티 세션(전사 원문)',
                            'title': t['title']}]
        s['status'] = 'linked' if s.get('baze') else 'partial'
        s['note'] = '2026-12-02 퍼플렉시티 데이터 내보내기에서 첫 질문 전문을 확보해 전사본으로 반영.'
        s.setdefault('evidence', [])
        if '퍼플렉시티 데이터 내보내기 2026-12-02' not in s['evidence']:
            s['evidence'].append('퍼플렉시티 데이터 내보내기 2026-12-02')

    for a in ADD:
        if a['id'] in T:
            continue
        c = C[a['uuid']]
        q = clean(c['entries'][0]['query'])
        t = dict(id=a['id'], date=a['date'], period=a['period'], subject=a['subject'],
                 title=a['title'], source=SRC_NEW, chars=len(q), body=q)
        raw['transcripts'].append(t)
        T[a['id']] = t
        used.append(dict(id=a['id'], uuid=a['uuid'], date=a['date'], period=a['period'],
                         subject=a['subject'], title=a['title'], chars=len(q), before=0,
                         entries=len(c['entries']),
                         answers=sum(len(e.get('answer') or '') for e in c['entries']), added=True))
        orig['sessions'][a['id']] = dict(
            status='partial', baze=[],
            perplexity=[{'url': PX_BASE + a['uuid'], 'label': '퍼플렉시티 세션(전사 원문)', 'title': a['title']}],
            note='2026-12-02 퍼플렉시티 데이터 내보내기에서 새로 확인한 회차.',
            evidence=['퍼플렉시티 데이터 내보내기 2026-12-02', 'base.json 시간표(요일·교시 과목) 대조'])

    def _pp(t):
        try:
            return int(t['period'] or 0)
        except (TypeError, ValueError):
            return 8
    raw['transcripts'].sort(key=lambda t: (t['date'], _pp(t)))
    cov = raw.get('coverage')
    if cov is not None:
        cov['chars'] = sum(t['chars'] for t in raw['transcripts'] if not t['id'].startswith('tapp'))
        cov['note'] = 'chars = 앱 HTML 전재(tapp*) 제외 전사 본문 합계(2026-12-02 총괄 마스킹 후 재계산)'

    json.dump(raw, open(RAW, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump(orig, open(ORIG, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

    out = dict(
        source='Perplexity data export — Gmail 1a235d5a4ead3aba (2026-12-02 17:18)',
        zip=os.path.basename(SRC_ZIP), exported_at='2026-12-02T08:15:16Z',
        note='6과목 수업 전사본으로 확인된 세션만 담았다. 첫 질문 = 수업 전사본(전문). 급우 이름은 마스킹.',
        sessions=used,
    )
    json.dump(out, open(PX, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

    print('replaced', len(REPLACE), 'added', len(ADD))
    print('transcripts', len(raw['transcripts']), 'chars', cov['chars'] if cov else None)
    for u in used:
        print(u['id'], u['chars'], u['before'], u['title'])


if __name__ == '__main__':
    main()
