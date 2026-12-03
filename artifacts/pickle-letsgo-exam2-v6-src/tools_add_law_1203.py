# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-04 · 법과사회 7번째 과목 추가 (사용자 지시)

소스
- 10/22 1교시: 퍼플렉시티 내보내기 세션 cb73ddc6 (죄형법정주의·5원칙) — 정리 전사
- 11/16 3교시: 기존 정치 전사 t1116p3 안의 '3교시 법과 사회 — 형법·형사절차' 구간
- 11/17 2교시: 퍼플렉시티 내보내기 세션 fb45055d (형사절차·헌재·상소·노동법) — 정리 노트
- 11/24 2교시: 기존 정치 전사 t1124p2 안의 '107쪽 청소년 근로' 구간

하는 일
1) raw.json 에 법과사회 전사 4건 추가
2) courses.json 에 법과사회 단원 3개 추가
3) base_overlay.json 에 법과사회 과목 메타 생성(build_v6.py가 base.json에 덮어 병합)
4) concepts.json 에 법과사회 개념 4개 추가
5) origins.json 에 세션 링크·근거 추가
6) data/ai/07_law.py 에 AI 해설 4건 생성

실행: python3 tools_add_law_1203.py [--check]
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
RAW = os.path.join(ROOT, 'data', 'raw.json')
COURSES = os.path.join(ROOT, 'data', 'courses.json')
ORIG = os.path.join(ROOT, 'data', 'origins.json')
CONC = os.path.join(ROOT, 'data', 'concepts.json')
BASE_OUT = os.path.join(ROOT, 'data', 'base_overlay.json')
AI_OUT = os.path.join(ROOT, 'data', 'ai', '07_law.py')
PX = os.path.abspath(os.path.join(REPO, '..', '..', 'work', 'perplexity_export_1202', 'px',
                                  'conversations-20261202_081516-d72511ad.json'))

SUBJ = '법과사회'
SRC_PX = '퍼플렉시티 전사 정리(2026-12-02 내보내기)'


def px_answer(uuid):
    d = json.load(open(PX, encoding='utf-8'))['conversations']
    for c in d:
        if c['context_uuid'] == uuid:
            return c['entries'][0].get('answer') or ''
    raise SystemExit('세션 없음: ' + uuid)


def clean(t):
    t = t.replace('\r', '')
    t = re.sub(r'\n{3,}', '\n\n', t)
    return t.strip()


def slice_from(body, marker, fallback=None):
    i = body.find(marker)
    if i < 0:
        return fallback
    return body[i:]


def main():
    check = '--check' in sys.argv
    raw = json.load(open(RAW, encoding='utf-8'))
    by = {t['id']: t for t in raw['transcripts']}
    courses = json.load(open(COURSES, encoding='utf-8'))
    orig = json.load(open(ORIG, encoding='utf-8'))
    conc = json.load(open(CONC, encoding='utf-8'))

    b1022 = clean(px_answer('cb73ddc6-8046-4457-bb5a-2cdaf0e9f32f'))
    b1117 = clean(px_answer('fb45055d-5dde-4a09-8f28-8e31341d3c96') if False else px_answer('fb45055d-5dde-4a09-8398-8e31341d3c96'))
    b1116 = slice_from(by['t1116p3']['body'], '3교시 법과 사회 — 형법·형사절차')
    b1124 = slice_from(by['t1124p2']['body'], '107쪽, 107쪽 청소년')
    if not b1116 or not b1124:
        raise SystemExit('구간 추출 실패')
    b1116 = clean(b1116)
    b1124 = clean(b1124)

    plan = [
        ('law1022p1', '2026-10-22', '1', '10/22 1교시 법과사회 — 죄형법정주의와 5가지 파생 원칙', SRC_PX, b1022),
        ('law1116p3', '2026-11-16', '3', '11/16 3교시 법과사회 — 범죄 성립 3단계와 형사절차', '퍼플렉시티 수업노트 전사본(DOCX)', b1116),
        ('law1117p2', '2026-11-17', '2', '11/17 2교시 법과사회 — 형사절차 심화(기소유예·보석·상소)와 헌법재판', '퍼플렉시티 세션 정리(2026-12-02 내보내기)', b1117),
        ('law1124p2', '2026-11-24', '2', '11/24 2교시 법과사회 — 청소년 근로 보호(근로기준법)', '퍼플렉시티 수업노트 전사본(DOCX)', b1124),
    ]
    added = []
    for tid, date, p, title, src, body in plan:
        if tid in by:
            continue
        raw['transcripts'].append({'id': tid, 'date': date, 'period': p, 'subject': SUBJ,
                                   'title': title, 'source': src, 'chars': len(body), 'body': body})
        added.append((tid, len(body)))
    raw['transcripts'].sort(key=lambda x: (x['date'], str(x['period']), x['id']))
    cov = raw.setdefault('coverage', {})
    cov['subjects'] = sorted({t['subject'] for t in raw['transcripts'] if not t['id'].startswith('tapp')})
    cov['chars'] = sum(t['chars'] for t in raw['transcripts'] if not t['id'].startswith('tapp'))
    cov['lessons'] = len(raw['transcripts'])
    cov['note'] = 'chars = 앱 HTML 전재(tapp*) 제외 전사 본문 합계(2026-12-04 법과사회 추가 후 재계산)'

    if not any(c['subj'] == SUBJ for c in courses['courses']):
        courses['courses'].append({'subj': SUBJ, 'chapters': [
            {'id': 'law-c1', 'unit': 'Ⅱ. 법의 이해와 적용', 'title': '죄형법정주의와 파생 원칙', 'lectures': ['law1022p1']},
            {'id': 'law-c2', 'unit': 'Ⅲ. 사회생활과 법', 'title': '범죄의 성립과 형사절차', 'lectures': ['law1116p3', 'law1117p2']},
            {'id': 'law-c3', 'unit': 'Ⅲ. 사회생활과 법', 'title': '청소년의 근로 보호', 'lectures': ['law1124p2']},
        ]})

    overlay = {
        '법과사회': {
            'short': '법', 'color': '#92400e',
            'exam': '12/08(화) 2교시 (정치와 같은 교시)',
            'scope': 'Ⅱ. 법의 이해와 적용 ~ Ⅲ. 사회생활과 법 — 형법과 형사절차 69p ~ 청소년의 근로 보호 109p',
            'focus': [
                '<b>Ⅱ. 법의 이해와 적용</b> — 죄형법정주의와 5가지 파생 원칙(관습형법 금지·소급효 금지·명확성·적정성·유추해석 금지)',
                '<b>Ⅲ. 사회생활과 법</b> — 범죄 성립 3단계(구성요건·위법성·책임)와 조각 사유',
                '형사절차 — 피의자·피고인, 기소유예·집행유예, 구속·보석, 구형, 상소(항소·상고·항고)',
                '헌법재판 — 법원의 제청(위헌법률심판)과 개인의 청구(헌법소원)',
                '청소년의 근로 보호 — 연소자 취업 제한, 근로시간·휴게·임금, 근로계약 서면 명시',
            ],
            'fnote': '12/08 2교시 인쇄 시간표에 정치와 법과사회가 함께 적혀 있습니다. 6과목 앱에서는 정치 시간에 다룬 법과사회 구간과 퍼플렉시티 세션으로 보강했습니다.',
            'fcount': 5,
            'deep': {
                'src': '법과사회 추가 출처: 10/22·11/17 퍼플렉시티 세션 원문(2026-12-02 내보내기), 11/16·11/24 수업 전사',
                'points': [
                    '죄형법정주의 5원칙의 사례를 하나씩 붙여 외운다(관습·소급·명확·적정·유추)',
                    '범죄 성립은 앞 단계에서 걸러지면 뒤 단계로 가지 않는다',
                    '기소유예(검사)와 집행유예(법원)의 주체·시점 차이',
                    '청소년 근로: 15세·중학 재학 18세, 1주 40시간·1일 8시간, 연장 12시간',
                ],
                'traps': [
                    '위법성 조각(정당방위)과 책임 조각(심신상실)을 바꿔 쓰기',
                    '항소·상고·항고의 대상 뒤바꾸기',
                    '"법정 52시간"으로 쓰기 — 법정은 40시간, 연장 포함 최대가 52시간',
                ],
            },
        }
    }

    if '법과사회' not in conc.get('subjects', {}):
        conc.setdefault('subjects', {})[SUBJ] = {
            'scope': '2026 2학기 2차고사 법과사회 범위: 형법과 형사절차(69p) ~ 청소년의 근로 보호(109p)',
            'caution': '수업 전사·퍼플렉시티 세션에서 확인된 내용을 정리한 학습 가이드입니다. 교과서 원문 대조가 필요합니다.',
            'concepts': [
                {'title': '죄형법정주의', 'summary': '법률 없으면 범죄도 형벌도 없다 — 형법의 근거는 성문 법률이다.',
                 'paragraphs': ['죄형법정주의는 무엇이 범죄이고 어떤 형벌을 줄지를 국회가 만든 법률로 정해야 한다는 원리다. 여기서 다섯 가지 파생 원칙이 나온다. 관습형법 금지, 소급효 금지, 명확성, 적정성, 유추해석 금지다.']},
                {'title': '범죄의 성립 3단계', 'summary': '구성요건 해당 → 위법성 → 책임 순으로 판단한다.',
                 'paragraphs': ['형법이 금지한 행위에 해당하는지(구성요건), 위법한지(위법성), 행위자에게 비난 가능한지(책임)를 차례로 본다. 앞 단계에서 부정되면 뒤 단계는 검토하지 않는다.']},
                {'title': '형사절차', 'summary': '기소 전 피의자, 기소 후 피고인 — 수사·기소·공판·집행의 흐름.',
                 'paragraphs': ['검사는 기소 또는 불기소(기소유예)를 결정하고, 법원은 유죄 여부와 형을 판단한다. 구속·보석은 판사가 판단하며, 검사의 구형에 법원이 구속되지는 않는다.']},
                {'title': '청소년의 근로 보호', 'summary': '연소자의 취업 제한과 근로시간·휴게·임금의 최저 기준.',
                 'paragraphs': ['근로기준법은 15세 미만, 중학교 재학 중인 18세 미만의 취업을 원칙적으로 금지한다. 법정 근로시간은 1주 40시간·1일 8시간이고 연장은 1주 12시간까지다.']},
            ],
        }

    s = orig['sessions']
    s.setdefault('law1022p1', {'status': 'partial', 'perplexity': [
        {'url': 'https://www.perplexity.ai/session/cb73ddc6-8046-4457-bb5a-2cdaf0e9f32f', 'label': '퍼플렉시티 세션', 'title': '10/22 1교시 법과사회 — 죄형법정주의 5원칙'}],
        'baze': [], 'note': '2026-12-02 퍼플렉시티 내보내기에서 확보', 'evidence': ['artifacts/manus-q-perplexity-review']})
    s.setdefault('law1117p2', {'status': 'partial', 'perplexity': [
        {'url': 'https://www.perplexity.ai/session/fb45055d-5dde-4a09-8398-8e31341d3c96', 'label': '퍼플렉시티 세션', 'title': '11/17 2교시 법과사회 — 형사절차·헌재·노동법'}],
        'baze': [], 'note': '2026-12-02 퍼플렉시티 내보내기에서 확보', 'evidence': ['artifacts/manus-q-perplexity-review']})
    s.setdefault('law1116p3', {'status': 'missing', 'perplexity': [], 'baze': [],
                               'note': '11/16 3교시 정치 전사에 함께 기록된 법과사회 구간', 'evidence': ['data/raw.json t1116p3']})
    s.setdefault('law1124p2', {'status': 'missing', 'perplexity': [], 'baze': [],
                               'note': '11/24 2교시 정치 전사에 함께 기록된 청소년 근로 구간', 'evidence': ['data/raw.json t1124p2']})
    orig['meta']['updated'] = '2026-12-04'

    print('added', added)
    print('coverage', cov['lessons'], cov['chars'], cov['subjects'])
    if check:
        return
    json.dump(raw, open(RAW, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump(courses, open(COURSES, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump(orig, open(ORIG, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump(conc, open(CONC, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump(overlay, open(BASE_OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    write_ai()
    print('wrote raw/courses/origins/concepts/base_overlay/ai')


def write_ai():
    notes = {
        'law1022p1': {
            'line': '죄형법정주의는 "법률 없으면 범죄·형벌 없다" — 파생 원칙 5개가 시험의 축이다.',
            'concept': '10/22 1교시는 죄형법정주의와 그 파생 원칙을 다룹니다. 형법의 근거는 성문 법률이어야 하며, 여기서 ① 관습형법 금지 ② 소급효 금지 ③ 명확성 ④ 적정성 ⑤ 유추해석 금지가 나옵니다.\n\n관습형법 금지는 마을 관습으로 도로 사용료를 물리는 식의 처벌을 막습니다. 소급효 금지는 행위 후에 만들어진 법으로 이전 행위를 처벌하지 못하게 하되, 피고인에게 유리한 변경은 예외로 인정합니다. 명확성은 "지나치게 알몸을 노출"처럼 범위가 모호한 조항을 무효로 만듭니다. 적정성은 죄질과 형벌의 균형을 보고, 유추해석 금지는 "소·말·양" 조항을 염소에 적용하지 못하게 합니다.',
            'points': ['죄형법정주의 = 법률 없으면 범죄·형벌 없다', '5원칙: 관습·소급(금지)·명확·적정·유추(금지)', '소급효 금지의 예외 = 피고인에게 유리한 법 변경'],
            'traps': ['명확성과 적정성을 바꿔 쓰기', '유추해석 금지를 "비슷하면 적용 가능"으로 뒤집기', '소급효 예외를 "불리한 변경에도 소급"으로 확대'],
            'memo': ['관·소·명·적·유 다섯 글자로 고정', '사례 하나씩 붙이기: 도로사용료(관습)·복도 뛰기(소급)·알몸(명확)·뺑소니(적정)·염소(유추)'],
        },
        'law1116p3': {
            'line': '범죄 성립은 구성요건 → 위법성 → 책임, 앞에서 걸러지면 뒤는 보지 않는다.',
            'concept': '11/16 3교시는 범죄 성립의 3단계와 형사절차 용어를 정리했습니다. 구성요건은 형법이 금지한 행위에 해당하는지, 위법성은 정당방위·긴급피난·정당행위 같은 조각 사유가 있는지, 책임은 심신상실 등으로 비난 가능성이 있는지를 봅니다.\n\n형사절차에서는 기소 전에는 피의자, 기소되면 피고인이 됩니다. 검사는 기소 또는 기소유예를 결정하고, 구속·보석은 판사가 판단합니다. 검사의 구형은 요청일 뿐 법원을 구속하지 않습니다.',
            'points': ['3단계: 구성요건 해당 → 위법성 → 책임', '위법성 조각: 정당방위·긴급피난·정당행위 / 책임 조각: 심신상실', '기소 전 피의자 · 기소 후 피고인', '구형은 검사의 요청, 법원은 구속되지 않음'],
            'traps': ['심신상실을 위법성 조각으로 분류', '구성요건에 해당하면 무조건 책임까지 검토한다고 보기', '집행유예와 기소유예를 같은 것으로 보기'],
            'memo': ['세 관문 그림으로 외우기', '위법성=행위를 보고, 책임=사람을 본다'],
        },
        'law1117p2': {
            'line': '기소유예는 검사, 집행유예는 법원 — 주체와 시점이 다르다.',
            'concept': '11/17 2교시는 형사절차 심화와 헌법재판, 상소 제도를 정리했습니다. 기소유예는 검사가 기소하지 않고 끝내는 처분이고, 집행유예는 법원이 유죄를 선고한 뒤 형의 집행을 미루는 것입니다.\n\n헌법재판에서는 법원이 위헌법률심판을 제청하고, 개인은 헌법소원을 청구합니다. 상소는 항소(1심→2심), 상고(2심→대법원), 항고(명령·결정)로 나뉩니다.',
            'points': ['기소유예(검사·기소 전) vs 집행유예(법원·유죄 판결 후)', '위헌법률심판은 법원의 제청, 헌법소원은 개인의 청구', '항소·상고·항고의 대상 구분'],
            'traps': ['기소유예를 법원의 판단으로 쓰기', '제청과 청구의 주체를 뒤바꾸기', '항고를 판결에 대한 불복으로 쓰기'],
            'memo': ['검사=기소, 판사=형', '1심→항소, 2심→상고, 명령·결정→항고'],
        },
        'law1124p2': {
            'line': '청소년 근로는 "15세·중학 재학 18세, 40시간·8시간, 연장 12시간"으로 숫자를 잡는다.',
            'concept': '11/24 2교시는 청소년 근로 보호입니다. 근로기준법은 15세 미만인 사람과 중학교에 재학 중인 18세 미만인 사람을 원칙적으로 근로자로 쓸 수 없게 하고, 예외적으로 고용노동부 장관의 취직인허증을 인정합니다.\n\n법정 근로시간은 1주 40시간·1일 8시간이며 합의하면 1주 12시간까지 연장할 수 있습니다. 휴게는 4시간에 30분, 8시간에 1시간 이상입니다. 임금은 통화로 전액 직접 지급하고 월 1회 이상 일정한 날에 줘야 하며, 근로조건은 서면으로 명시해야 합니다.',
            'points': ['15세 미만·중학 재학 18세 미만 원칙 금지(취직인허증 예외)', '1주 40시간·1일 8시간, 연장 1주 12시간', '휴게 4시간/30분 · 8시간/1시간', '임금: 통화·전액·직접·월 1회 이상 / 근로조건 서면 명시'],
            'traps': ['법정 근로시간을 52시간으로 쓰기', '18세 미만 전부를 취업 금지로 넓히기', '휴게시간을 근로시간으로 계산하지 않기'],
            'memo': ['15·18·40·8·12·30분/1시간 숫자 카드로 외우기', '근로계약서에 임금·시간·휴일·휴가·업무를 적는다'],
        },
    }
    src = '# -*- coding: utf-8 -*-\n"""AI 선생님 해설 — 법과사회 (4회차, 2026-12-04 추가)."""\n\nNOTES = ' + json.dumps(notes, ensure_ascii=False, indent=4) + '\n'
    open(AI_OUT, 'w', encoding='utf-8').write(src)


if __name__ == '__main__':
    main()
