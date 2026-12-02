#!/usr/bin/env python3
"""2026-12-02 추가 반영 — 누락 6과목 회차(기록 요약) + 퍼플렉시티 세션 링크.

raw.json(한별 피클 스키마)에 그동안 전사본이 없던 6과목 회차를 '수업 기록 요약'
형태로 채우고, Gmail DB에 첨부된 퍼플렉시티 전체 세션 목록
(perplexity-A-all-sessions-2025-09-to-2026-11.csv)에서 확인한 세션 링크를
origins.json에 연결한다. 새 회차는 courses.json에 없어도 '추가 회차' 단원으로
자동 편성된다.
"""
import json, os, re

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
INC = os.path.join(REPO, 'artifacts', 'pickle-hanbyeol-exam2-integrated-src')
RAW = os.path.join(INC, 'data', 'raw.json')
ORI = os.path.join(ROOT, 'data', 'origins.json')

PPLX = 'https://www.perplexity.ai/session/'

# (id, date, period, subject, title, tag, [요약], session_id or None)
NEW = [
    ('tr1021p1', '2026-10-21', '1', '물리학Ⅰ', '10/21 1교시 물리학Ⅰ — 반도체와 특수 상대성 이론', '교시 확인 필요',
     ['반도체 — 에너지띠(원자가띠·전도띠·띠간격)와 pn접합',
      '특수 상대성 개념 복습(상대성 원리·광속 불변)'],
     '34365c1a-b153-41e1-8da7-3918f8d0c32c'),
    ('tr1028p2', '2026-10-28', '2', '생명과학', '10/28 2교시 생명과학 — 면역·효소와 생기부(세특) 안내',
     '',
     ['코로나19, 항생제, 과산화수소 카탈레이스 효소 실험',
      '선천성 면역 개념',
      '수업 뒤 생기부 세특 작성 안내'],
     'b2c9bc40-515a-44d4-a3d6-7d31466e6cf5'),
    ('tr1028p3', '2026-10-28', '3', '영어Ⅱ', '10/28 3교시 영어Ⅱ — 투표 제도 지문(FPTP·대안투표·콘도르세)',
     '',
     ['교과서 67쪽 지문',
      '다수대표제·대안투표·콘도르세 방식의 장단점',
      '병렬구조(parallelism) 문법'],
     'acff300b-906b-41f8-8d28-f2e5d57257de'),
    ('tr1106p3', '2026-11-06', '3', '독서와작문', '11/06 3교시 독서와 작문 — 「악의 평범성」 아이히만과 아렌트',
     '',
     ['한나 아렌트의 ‘악의 평범성’ 개념',
      '아이히만 재판과 책임론',
      '논술형 글쓰기 소재로 연결'],
     None),
    ('tr1109p1', '2026-11-09', '1', '물리학Ⅰ', '11/09 1교시 물리학Ⅰ — 빛의 스펙트럼과 에너지 준위',
     '',
     ['연속 스펙트럼과 선 스펙트럼',
      '에너지 준위·전자 전이(흡수선·방출선)',
      'E=hf — 파장이 짧을수록 에너지가 크다'],
     None),
    ('tr1109p2', '2026-11-09', '2', '물리학Ⅰ', '11/09 2교시 물리학Ⅰ — 반도체 pn접합·다이오드·정류',
     '',
     ['순수 반도체(Si·Ge)·불순물 반도체(n형 5족·p형 3족)',
      'pn접합의 순방향/역방향 바이어스',
      '정류 작용과 다이오드'],
     '91237ba9-35c4-4705-b64a-ed1dce120216'),
    ('tr1109p3', '2026-11-09', '3', '정치', '11/09 3교시 정치 — 의원내각제 vs 대통령제',
     '',
     ['대통령제 — 입법부·행정부 각각 선거로 구성, 불신임·해산 없음',
      '의원내각제 — 의회 다수당이 내각 구성, 상호 불신임·해산',
      '단점: 정치적 책임 소재 불명확, 다수당 횡포 견제 어려움',
      '개헌 논의 — 대통령 5년 단임 → 6년 중임제 등'],
     'eda4b22f-a8b9-49c5-8c78-6dcfbd765f8f'),
    ('tr1109p5', '2026-11-09', '5', '영어Ⅱ', '11/09 5교시 영어Ⅱ — 투표 제도 지문(instead of·whichever·병렬구조)',
     '',
     ['다수대표제·승인투표·STV 비교',
      'instead of + 동명사, whichever 구문',
      '병렬구조 문법'],
     None),
    ('tr1111p1', '2026-11-11', '1', '미적분Ⅰ', '11/11 1교시 미적분Ⅰ — 도함수·정적분 계산 정리',
     '',
     ['정리본 보관 — 세부 단원 표기는 없음',
      '같은 날 4교시 이후 기록과 이어짐'],
     None),
    ('tr1111p2', '2026-11-11', '2', '생명과학', '11/11 2교시 생명과학 — 생명의 유전 정보와 대립유전자',
     '',
     ['같은 유전자 자리에 대립유전자가 존재',
      '동형접합(AA·aa) / 이형접합(Aa)',
      '공책 필기(46~47쪽)와 대조 확인'],
     None),
    ('tr1111p3', '2026-11-11', '3', '독서와작문', '11/11 3교시 독서와 작문 — 「타자에 대한 상상력」',
     '옆반 · 교시 확인 필요',
     ['녹음 라벨은 ’3교시 국어’ — 수요일 3교시 정규 과목은 영어Ⅱ',
      '원본에서는 영어Ⅱ 칸에 있었으나 과목을 국어(독서와 작문)로 바로잡음',
      '타자(他者)에 대한 상상력 — 읽기 단원 수업'],
     None),
    ('tr1112p7', '2026-11-12', '7', '미적분Ⅰ', '11/12 7교시 미적분Ⅰ — 한계비용 함수로 총비용 함수 구하기',
     '',
     ['한계비용 → 총비용 (적분)',
      '‘적분 후 미분’ vs ‘미분 후 적분’',
      '정적분 도입'],
     '9453160d-be1e-432e-986a-a5803fcf3c28'),
    ('tr1113p0', '2026-11-13', '0', '정치', '11/13 정치 보충 — 대통령제와 2원집정부제',
     '보충 · 교시 미확인',
     ['대통령제 장단점, 여소야대',
      '프랑스식 2원집정부제(동거정부)',
      '우리나라 개헌사'],
     None),
    ('tr1117p3c', '2026-11-17', '3', '미적분Ⅰ', '11/17 3교시(옆반 1반) 미적분 — 삼차함수 그래프와 정적분 넓이',
     '옆반(1반)',
     ['삼차함수 개형 그리기',
      '정적분으로 넓이 구하기'],
     None),
    ('tr1117p4k', '2026-11-17', '4', '독서와작문', '11/17 4교시(옆반) 독서와 작문 — 「로봇의 도덕적 지위」 수필 쓰기',
     '옆반',
     ['3교시에 이어 국어 2차시 — 로봇의 도덕적 지위 수필',
      '같은 교시 옆반 영어(가정법 should 생략) 앱도 함께 보존'],
     None),
    ('tr1117p5', '2026-11-17', '5', '생명과학', '11/17 5교시(옆반 1반) 생명과학 — 「가타카」·세포분열·자연선택',
     '옆반(1반)',
     ['영화 「가타카」와 유전공학',
      '체세포분열·감수분열 비교',
      '자연선택'],
     None),
    ('tr1118p4', '2026-11-18', '4', '독서와작문', '11/18 4교시(옆반 1반) 독서와 작문 — 「카메라와 워커」·「눈길」',
     '옆반(1반)',
     ['문학 작품 읽기(독서와 작문 5단원)',
      '작품 해석'],
     None),
    ('tr1123p1', '2026-11-23', '1', '물리학Ⅰ', '11/23 1교시 물리학Ⅰ — 입자와 파동·전자기파·E=hf',
     '',
     ['입자/파동 판별 — 질량 유무, 간섭·회절',
      '파동 요소(마루·골·진동중심·진폭·파장·주기·진동수) → v=fλ, T·f=1',
      '전자기파 7종·가시광선, E=hf — 교과서 138쪽'],
     None),
    ('tr1123p2', '2026-11-23', '2', '물리학Ⅰ', '11/23 2교시 물리학Ⅰ — 파동의 중첩과 합성파',
     '',
     ['파동의 중첩 — 두 파동이 한 지점에서 겹치는 현상',
      '합성파 — 겹쳐 있는 동안 나타나는 파동(높이 4+3=7)',
      '겹친 뒤에는 각 파동이 원래 방향으로 지나감'],
     'a2d2c8e6-c63c-4188-b8d0-a0a35865792e'),
    ('tr1124p3', '2026-11-24', '3', '독서와작문', '11/24 3교시 독서와 작문 — 주제 통합적 읽기 6단계',
     '교시 추정',
     ['같은 날 2교시 정치 녹음에 함께 담긴 국어 수업',
      '⑴ 여러 글 읽기 → ⑵ 관점·정보 전달 방식 파악 → ⑶ 비교·대조 → ⑷ 신뢰성·타당성 평가 → ⑸ 자신의 관점 → ⑹ 재구성(교사 강조)'],
     None),
    ('tr1127p3', '2026-11-27', '3', '독서와작문', '11/27 3교시 독서와 작문 — 기후 위기 대응, 빌 게이츠 「기후 재앙을 피하는 법」',
     '세션 관측',
     ['낙관론(기술·자본으로 해결) vs 비관론(집단 학습) 비교',
      '물 중심의 4가지 대응 — 도시 성장 방식·자연 회복력·식수 확보·적응 프로젝트 투자',
      '2020~2030년 1조 8,000억 달러 투자 → 약 7조 달러 이익(세계적응위원회)',
      '도덕적 책임 — 기후변화에 기여한 나라가 피해국을 도와야 한다'],
     None),
    ('tr1130p2', '2026-11-30', '2', '물리학Ⅰ', '11/30 2교시 물리학Ⅰ — 광전효과와 빛의 이중성',
     '세션 관측',
     ['광전효과 — 문턱 진동수보다 큰 빛에서 광전자 방출',
      '일함수 W, E=hf — 진동수가 크면 광자 한 개의 에너지가 크다',
      '빛의 세기가 크면 광자 수가 많아 광전자 수가 늘어난다(1:1 대응)',
      '아인슈타인의 광자설 — 빛은 파동이면서 입자(이중성), 현상에 따라 한 성질만 나타남'],
     None),
]

SUMMARY_NOTE = ('※ 이 회차는 공개 기록(수업 기록 요약)만 남아 있습니다. '
                '전사 원문은 아래 원본 링크(퍼플렉시티/베이즈 세션)에서 확인할 수 있습니다.')


def body_for(date, period, subj, title, bullets, linked):
    d = date.split('-')
    head = f'{int(d[1])}/{int(d[2])} {period}교시 · {subj}'
    lines = [title, head, '', '[수업 기록 요약]'] + ['- ' + b for b in bullets]
    if linked:
        lines += ['', SUMMARY_NOTE]
    else:
        lines += ['', '※ 이 회차는 공개 기록(수업 기록 요약)만 남아 있고, 원본 세션 링크는 아직 확인되지 않았습니다.']
    return '\n'.join(lines)


def main():
    raw = json.load(open(RAW, encoding='utf-8'))
    ori = json.load(open(ORI, encoding='utf-8'))
    have = {t['id'] for t in raw['transcripts']}
    havek = {(t['date'], t['period'], t['subject']) for t in raw['transcripts']}
    added = 0
    for tid, date, per, subj, title, tag, bullets, sid in NEW:
        if tid in have or (date, per, subj) in havek:
            continue
        url = (PPLX + sid) if sid else None
        raw['transcripts'].append({
            'id': tid, 'date': date, 'period': per, 'subject': subj,
            'title': title + (' · ' + tag if tag else ''),
            'source': '수업 기록 요약(아카이브 기록)' + (' + 퍼플렉시티 세션 링크' if url else ''),
            'date2': date[:8] + '00', 'chars': 0,
            'body': body_for(date, per, subj, title, bullets, bool(url)),
        })
        raw['transcripts'][-1]['chars'] = len(raw['transcripts'][-1]['body'])
        if url:
            ori['sessions'][tid] = {
                'status': 'partial',
                'perplexity': [{'url': url, 'label': '퍼플렉시티 세션',
                                'title': title}],
                'baze': [],
                'note': '전사 원문은 퍼플렉시티 세션에 있고, 공개 앱에는 수업 기록 요약만 싣었습니다.',
                'evidence': ['Gmail DB 1a217c33d71c643d · perplexity-A-all-sessions-2025-09-to-2026-11.csv (2026-12-02 확인)'],
            }
        else:
            ori['sessions'][tid] = {
                'status': 'missing', 'perplexity': [], 'baze': [],
                'note': '공개 기록(수업 기록 요약)만 확보 — 원본 세션 링크 미확인',
                'evidence': ['base.json 수업 기록'],
            }
        added += 1
    # 기존 회차에 퍼플렉시티 링크 보강 (이미 양쪽 링크가 있는 회차는 그대로)
    extra_links = {
        't1124p2': ('424ade05-5ae7-4f95-99e0-0873003d521f', '11/24 2교시 정치 — 사법·연소근로·주제 통합적 읽기'),
    }
    for tid, (sid, title) in extra_links.items():
        s = ori['sessions'].setdefault(tid, {'status': 'partial', 'perplexity': [], 'baze': [], 'evidence': []})
        if not any(x['url'].endswith(sid) for x in s['perplexity']):
            s['perplexity'].append({'url': PPLX + sid, 'label': '퍼플렉시티 세션', 'title': title})
        s['status'] = 'linked' if (s['perplexity'] and s['baze']) else 'partial'
    json.dump(raw, open(RAW, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump(ori, open(ORI, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('added', added, 'transcripts ->', len(raw['transcripts']))
    both = sum(1 for v in ori['sessions'].values() if v.get('perplexity') and v.get('baze'))
    one = sum(1 for v in ori['sessions'].values() if (v.get('perplexity') or v.get('baze')) and not (v.get('perplexity') and v.get('baze')))
    none = sum(1 for v in ori['sessions'].values() if not v.get('perplexity') and not v.get('baze'))
    print('sessions', len(ori['sessions']), 'both', both, 'one', one, 'none', none)


if __name__ == '__main__':
    main()
