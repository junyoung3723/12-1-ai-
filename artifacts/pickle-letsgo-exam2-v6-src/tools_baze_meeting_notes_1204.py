# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-04 · 베이즈(A계정) 회의록 전수 재탐색 도구

app.baze.co 회의록 목록(107건)에서 7과목 수업 회의록을 찾아 Markdown 내보내기(요약+전체 스크립트)로
내려받은 파일을 전사본 후보로 추출하고, 급우·교사 실명을 마스킹해 raw.json·origins.json에 반영한다.

사용:
  python3 tools_baze_meeting_notes_1204.py extract [--dl /workspace/downloads]
  python3 tools_baze_meeting_notes_1204.py merge   [--data <src>/data]
  python3 tools_baze_meeting_notes_1204.py check
"""

import json, os, re, sys
# ---------- 1) 회의록 Markdown → 전사본 후보 ----------

DL = os.environ.get('BAZE_DL', '/workspace/downloads')
OUT = os.environ.get('BAZE_EXTRACTED', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'baze_extracted_1204.json'))

SPEC = [
    # (파일명, id, date, period, subject, title)
    ('의원내각제의 특징과 장단점 수업.md', 'bz1103pol', '2026-11-03', 2, '정치',
     '11/03 2교시 정치 — 의원내각제의 특징·장단점과 의회-내각 상호 견제'),
    ('‘악의 평범성’과 아이히만 재판의 쟁점 이해.md', 'bz1104kor', '2026-11-04', 4, '독서와작문',
     '11/04 독서와작문 — 「악의 평범성」 아이히만 재판과 전체주의·근본 악'),
    ('논증 글쓰기와 타자 이해의 부족.md', 'bz1109kor', '2026-11-09', 7, '독서와작문',
     '11/09 7교시 독서와작문 — 「타자에 대한 상상력」과 논증 글쓰기 점검'),
    ('사법의 한계·입법 참여와 시험 부정 의혹 수업.md', 'bz1112pol', '2026-11-12', 1, '정치',
     '11/12 1교시 정치 — 사법의 한계, 입법을 통한 보완과 시민의 입법 참여'),
    ('영어 독해 수업 이자와 시간, 아리스토텔레스 윤리학.md', 'bz1130eng', '2026-11-30', 5, '영어Ⅱ',
     '11/30 5교시 영어Ⅱ — 이자·시간 지문과 아리스토텔레스 윤리학 독해'),
    ('헌법재판소의 심판 종류와 헌법소원 수업.md', 'bz1201pol', '2026-12-01', 2, '정치',
     '12/01 2교시 정치 — 헌법재판소의 심판 종류와 헌법소원'),
    ('아렌트·아이히만과 언어·이질성 독해 문항 해설.md', 'bz1201kor', '2026-12-01', 3, '독서와작문',
     '12/01 3교시 독서와작문 — 아렌트·아이히만과 언어, 이질성 독해 문항 해설'),
    ('생존·사망률 지문과 대중문화 지문 문법·독해 수업.md', 'bz1201eng', '2026-12-01', 4, '영어Ⅱ',
     '12/01 4교시 영어Ⅱ — 생존·사망률 지문 문법과 대중문화·사법 독립 지문'),
    ('디지털 시스템 지문 수업과 3번 암기 과제.md', 'bz1202eng', '2026-12-02', 3, '영어Ⅱ',
     '12/02 3교시 영어Ⅱ — 디지털 시스템 지문 독해와 3번 암기 과제'),
    ('지방자치의 유형과 의의.md', 'bz1203pol', '2026-12-03', 1, '정치',
     '12/03 1교시 정치 — 지방자치의 유형과 의의(주민자치·단체자치)'),
]

UTT = re.compile(r'^- \*\*(Speaker \d+)\*\* \[(\d+:\d+)\]:\s*(.*)$')


def parse(path):
    s = open(path, encoding='utf-8').read()
    title = s.split('\n', 1)[0].lstrip('# ').strip()
    m = re.search(r'- 날짜: (.+)', s)
    dt = m.group(1).strip() if m else ''
    head, _, tail = s.partition('## 스크립트')
    summ = head.split('## 요약', 1)[1] if '## 요약' in head else ''
    # 요약에서 Details·Next Steps 이전 본문만
    body_sum = re.split(r'^####\s*(Details|Next Steps)', summ, flags=re.M)[0].strip()
    lines, nspk = [], 0
    for ln in tail.splitlines():
        mm = UTT.match(ln.strip())
        if mm:
            nspk += 1
            lines.append(mm.group(3).strip())
        elif ln.strip().startswith('- **Speaker'):
            lines.append(ln.strip())
    return {
        'file': os.path.basename(path), 'title': title, 'datetime': dt,
        'summary': body_sum, 'utterances': nspk,
        'script': '\n'.join(lines),
    }


def extract_main():
    out = []
    for fn, tid, date, period, subject, title in SPEC:
        p = os.path.join(DL, fn)
        d = parse(p)
        d.update(id=tid, date=date, period=period, subject=subject, apptitle=title)
        out.append(d)
        print(f"{tid:12} {date} p{period} {subject:6} utt={d['utterances']:4} "
              f"script={len(d['script']):6}자 요약={len(d['summary']):4}자 | {d['datetime']}")
    json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('wrote', OUT)




# ---------- 2) 실명 마스킹 ----------
import re

FULL = ['신현우', '신예준', '홍성준', '김경호', '이규형', '김주옥', '박해정', '김진원',
        '추지혜', '신선기', '최지운', '황병은', '호일찬', '박민재', '김민재', '김예진',
        '김유라', '전예준']

NAMES = ['민재', '정우', '민석', '해찬', '예은', '시우', '현우', '민서', '예진', '예준',
         '승준', '성준', '경호', '광진', '지명', '예음', '유라']

# 단어와 겹치지 않게 호명형만 치환하는 것들
PARTIAL = [('지명이', '○○이'), ('지명아', '○○아'), ('지명이는', '○○이는'),
           ('지명이랑', '○○이랑'), ('지명이 선생님', '○○ 선생님')]

EMAIL = re.compile(r'[\w.+-]+@[\w-]+\.[\w.]+')
PHONE = re.compile(r'\b0\d{1,2}[-.\s]?\d{3,4}[-.\s]?\d{4}\b')


def mask(text):
    for p, r in PARTIAL:
        text = text.replace(p, r)
    for n in FULL:
        text = text.replace(n, '○○')
    for n in NAMES:
        if n in ('지명',):
            continue            # '지명(指名)' 같은 일반명사와 겹쳐 호명형만 위에서 처리
        text = re.sub(r'(?<![가-힣])' + n, '○○', text)
    text = EMAIL.sub('○○', text)
    text = PHONE.sub('○○', text)
    return text


def hits(text):
    out = {}
    for n in FULL + NAMES:
        c = len(re.findall(n, text))
        if c:
            out[n] = c
    return out

# ---------- 3) raw.json·origins.json 반영 ----------

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(ROOT, 'data')
EX = os.environ.get('BAZE_EXTRACTED', os.path.join(ROOT, 'baze_extracted_1204.json'))

BAZE = 'https://app.baze.co/dashboard/meeting-notes/'
MID = {   # 회의록 UUID (A계정 app.baze.co)
    'bz1103pol': '8af7f74e-5886-441f-bc19-ec3a7adc1554',
    'bz1104kor': '72b62d0f-347a-48c8-b400-66d01dab7471',
    'bz1109kor': 'ef40be1f-3a09-4331-ba00-36c3987f0203',
    'bz1112pol': '918d2cb6-39c0-48dc-9406-3393df37e56b',
    'bz1130eng': 'a1abf1fd-6f41-4d7b-bd95-7f5a7ffeabcb',
    'bz1201pol': 'dc06ddfc-aeeb-466f-a307-c8a9fb2592f5',
    'bz1201kor': 'dcce6013-ac68-43f6-85d5-e2ec22c4babf',
    'bz1201eng': '939e7014-02bc-43a7-821c-8b7e7dfe32a1',
    'bz1202eng': '76b2dc05-3f48-4730-8a13-d559b74f9b38',
    'bz1203pol': 'a60b3ce8-3563-4503-8701-472364926ab3',
}
SRC = 'BAZE 회의록 Markdown 내보내기(요약+전체 스크립트, 2026-12-04)'
PERIOD_NOTE = {
    'bz1104kor': '수요일 2-2 시간표에 독서와작문이 없어 교시는 녹음 시작 시각(12:02) 기준 추정',
    'bz1109kor': '월요일 7교시 독서와작문 — 녹음은 15:46 시작(6교시와 경계)',
    'bz1130eng': '월요일 5교시 영어Ⅱ — 녹음은 13:36 시작(4교시 수업 끝자락 포함)',
    'bz1201kor': '화요일 3교시 독서와작문 — 녹음은 11:14 시작',
    'bz1201eng': '화요일 4교시 영어Ⅱ — 녹음은 11:53 시작',
}


def merge_main():
    check = '--check' in sys.argv
    ex = json.load(open(EX, encoding='utf-8'))
    rawp = os.path.join(DATA, 'raw.json')
    orgp = os.path.join(DATA, 'origins.json')
    raw = json.load(open(rawp, encoding='utf-8'))
    org = json.load(open(orgp, encoding='utf-8'))
    have = {t['id'] for t in raw['transcripts']}

    added = []
    for e in ex:
        tid = e['id']
        if tid in have:
            print('skip(이미 있음)', tid)
            continue
        body = mask(e['script']).strip()
        summary = mask(e['summary']).strip()
        t = {
            'id': tid, 'date': e['date'], 'period': e['period'], 'subject': e['subject'],
            'title': e['apptitle'], 'source': SRC, 'chars': len(body),
            'body': body,
            'baze_summary': summary,
        }
        if tid in PERIOD_NOTE:
            t['note'] = PERIOD_NOTE[tid]
        raw['transcripts'].append(t)
        org['sessions'][tid] = {
            'status': 'partial',
            'perplexity': [],
            'baze': [{'url': BAZE + MID[tid], 'label': '베이즈 회의록', 'title': e['title']}],
            'note': '2026-12-04 베이즈 A계정 회의록 전수 재탐색에서 새로 발굴한 회차(요약·전체 스크립트 포함). 퍼플렉시티 세션 링크는 미확보.',
            'evidence': ['app.baze.co 회의록 목록 107건 전수(2026-12-04)', 'BAZE 회의록 Markdown 내보내기(요약+스크립트)'],
        }
        added.append((tid, len(body), len(summary)))

    raw['transcripts'].sort(key=lambda t: (t['date'], str(t['period'])))
    cov = raw['coverage']
    cov['lessons'] = len(raw['transcripts'])
    cov['chars'] = sum(t['chars'] for t in raw['transcripts'] if not t['id'].startswith('tapp'))
    cov['subjects'] = ['독서와작문', '물리학Ⅰ', '미적분Ⅰ', '법과사회', '생명과학', '영어Ⅱ', '정치']
    cov['first'], cov['last'] = raw['transcripts'][0]['date'], raw['transcripts'][-1]['date']
    cov['note'] = 'chars = 앱 HTML 전재(tapp*) 제외 전사 본문 합계(2026-12-04 베이즈 회의록 10건 추가 후 재계산)'

    mk = raw.setdefault('masking', {})
    mk['added_2026_12_04'] = ['베이즈 회의록 10건의 급우·교사 실명(신현우·신예준·홍성준·김경호·김유라·전예준·호일찬·광진·지명·예음·승준 등)과 교사 실명(이규형·김주옥·박해정·김진원·추지혜·신선기·최지운·황병은) ○○ 처리']
    if 'baze_rescan_2026_12_04' not in raw:
        raw['baze_rescan_2026_12_04'] = {
            'date': '2026-12-04',
            'account': 'A계정(a37233095@gmail.com) app.baze.co/dashboard/meeting-notes',
            'meetings_listed': 107,
            'new_transcripts': [a[0] for a in added],
            'note': '회의록 목록을 끝까지(더 불러오기 포함) 펼쳐 107건 확인. 7과목 수업 회의록 중 앱에 없던 10건을 요약+전체 스크립트로 반영. 나머지는 지구과학(응시 제외)·법과사회(응시 제외)·기도·설교·음악·잡담·"준비됨"(본문 없음).',
        }
    print('추가', len(added))
    for a in added:
        print('  ', a)
    if check:
        return
    json.dump(raw, open(rawp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    org['meta']['updated'] = '2026-12-04'
    json.dump(org, open(orgp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('raw.json', f"{os.path.getsize(rawp):,}", 'origins.json', f"{os.path.getsize(orgp):,}")


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if cmd in ('extract', 'all'):
        extract_main()
    if cmd in ('merge', 'all'):
        merge_main()
