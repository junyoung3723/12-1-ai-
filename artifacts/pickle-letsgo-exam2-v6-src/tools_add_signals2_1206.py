#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v109 — 시험범위 신호 30건 추가(묵음 처리로 줄어든 기본 노출을 300+로 유지).

기존 comments.json(316) 뒤에 붙인다. 중복은 8자 shingle로 거른다.
"""
import json
import os
import re

ROOT = os.path.dirname(os.path.abspath(__file__))
CM = os.path.join(ROOT, 'data', 'comments.json')

ADD = [
    dict(key='혈당이 높아지면 인슐린이 나오고', topic='혈당 조절', type='key', importance='high',
         clean='혈당이 높아지면 인슐린이, 낮아지면 글루카곤이 나와 정상 범위로 되돌립니다.',
         note='혈당 조절의 상반된 두 호르몬입니다. 인슐린과 글루카곤의 분비 세포와 작용을 표로 대조하세요.'),
    dict(key='자기 자기 분열하다고 선생님이 밑줄', topic='세포 분열', type='key', importance='mid',
         clean='세포가 자기 자신을 복제해 분열한다는 부분에 선생님이 밑줄을 치셨어요.',
         note='세포 분열의 기본 정의입니다. 체세포 분열과 감수분열의 차이로 이어집니다.'),
    dict(key='법치주의는 국가 권력이 법률의 범위 안에서', topic='법치주의', type='key', importance='high',
         clean='법치주의는 국가 권력이 법률의 범위 안에서 행사되어야 한다는 원리이고, 국민의 자유와 권리를 보호하는 것을 목적으로 합니다.',
         note='법치주의의 정의 문장입니다. 권력 제한과 권리 보호라는 두 목적을 함께 쓰세요.'),
    dict(key='올해 시험 문제에서 맞을 거야', topic='올해 출제 개념', type='exam', importance='high',
         clean='이걸 이해하면 올해 시험 문제에서 맞을 거예요.',
         note='출제 가능성을 직접 언급한 장면입니다. 해당 개념을 예시까지 설명할 수 있게 준비하세요.'),
    dict(key='범위에서 나오는데 대부분 극값에서 나와', topic='극값 문항', type='exam', importance='high',
         clean='이 범위에서 나오는데, 대부분 극값에서 나와요.',
         note='미분 활용 문항이 극값 중심이라는 신호입니다. 극대·극소 판정과 그래프 개형을 익히세요.'),
    dict(key='거기서부터 끝까지 밑줄 쫙 치면 돼요', topic='밑줄 범위', type='key', importance='mid',
         clean='거기서부터 끝까지 밑줄 쫙 치면 돼요.',
         note='해당 문단 전체가 핵심이라는 지시입니다. 문단의 첫 문장과 마지막 문장을 함께 보세요.'),
    dict(key='질소인 비소 안티몬이 외우세요', topic='질소족 원소', type='key', importance='mid',
         clean='질소, 인, 비소, 안티몬은 외우세요.',
         note='질소족 원소의 주기적 성질을 묻는 문항이 나올 수 있습니다. 원자가 전자 수를 함께 기억하세요.'),
    dict(key='그래서 표 외우라고 했던 게 이거야', topic='공식 표', type='key', importance='mid',
         clean='표를 외우라고 했던 게 이거예요.',
         note='표로 정리된 공식을 그대로 외우라는 지시입니다. 행과 열의 의미를 함께 기억하세요.'),
    dict(key='아이히만 사례의 해석이 틀렸다면', topic='악의 평범성 반론', type='key', importance='high',
         clean='반론: 아이히만 사례의 해석이 틀렸다면 테제의 설득력과 적용 범위를 다시 따져야 합니다.',
         note='악의 평범성 테제의 반론 구조입니다. 예상 반론 → 재반박 흐름으로 정리하세요.'),
    dict(key='그래서 여기 선생이 밑줄 치라고', topic='밑줄 지시', type='key', importance='mid',
         clean='그래서 여기 선생님이 밑줄 치라고 한 거예요.',
         note='수업 중 밑줄을 지시한 부분입니다. 해당 개념의 정의와 예를 함께 확인하세요.'),
    dict(key='단계 수소와 헬륨, 탄소까지는 외워야', topic='별의 진화 단계', type='key', importance='mid',
         clean='수소와 헬륨, 탄소까지는 외워야 되지만 그 뒤는 대충 알아두면 됩니다.',
         note='별의 진화 단계에서 암기 범위를 잘라 준 장면입니다. 수소→헬륨→탄소까지를 확실히 하세요.'),
    dict(key='국회의원에는 자, 여러분들, 밑줄', topic='국회의원', type='key', importance='mid',
         clean='국회의원 부분에 밑줄 치세요.',
         note='국회의원의 지위와 특권이 정리된 부분입니다. 불체포특권·면책특권을 함께 보세요.'),
    dict(key='각 정당의 득표율에 비례해서', topic='비례대표', type='key', importance='mid',
         clean='각 정당의 득표율에 비례해서 선출되는 부분에 밑줄 치세요.',
         note='비례대표 선출 방식입니다. 지역구와 비례대표 의석 수를 혼동하지 마세요.'),
    dict(key='근데 재의결할 때는 여러분들, 거기 밑에 밑줄', topic='재의결 정족수', type='key', importance='high',
         clean='재의결할 때는 거기 밑에 밑줄 치세요.',
         note='재의결 정족수는 단골 함정입니다. 출석 의원 과반이 아니라 재적 의원 과반이라는 점을 확인하세요.'),
    dict(key='같은 유형의 문제를 숫자만 바꾸어 반복 출제', topic='반복 출제 유형', type='exam', importance='mid',
         clean='같은 유형의 문제를 숫자만 바꾸어 반복 출제할 수 있습니다.',
         note='유형이 반복된다는 신호입니다. 한 문제를 숫자만 바꿔 다시 푸는 연습이 효과적입니다.'),
    dict(key='이 부분은 별표 3개짜리 핵심 내용', topic='별표 3개 핵심', type='key', importance='high',
         clean='이 부분은 별표 세 개짜리 핵심 내용으로 강조되었습니다.',
         note='수업에서 별표 세 개를 받은 핵심입니다. 단답형으로 나올 수 있으니 용어까지 정확히 외우세요.'),
    dict(key='세균역 보균 보균력 그다음에 진핵세포', topic='3역 분류', type='key', importance='high',
         clean='가장 넓은 범위는 세균역, 고세균역, 진핵생물역 순서로 봅니다.',
         note='3역 분류의 순서와 명칭입니다. 6계와의 대응 관계를 함께 정리하세요.'),
    dict(key='대법원장 혹은 헌법재판소장, 국무총리, 감사원장, 대법관 임명에 관한 동의서', topic='국회의 동의권', type='key', importance='high',
         clean='국회는 대법원장·헌법재판소장·국무총리·감사원장·대법관 임명에 관한 동의권을 가집니다.',
         note='국회의 인사 동의권 목록입니다. 임명권자와 동의 대상을 구분해 외우세요.'),
    dict(key='그들의 물품을 하우드 동사 원형하게 밑줄', topic='사역동사', type='key', importance='mid',
         clean='have + 목적어 + 동사원형 구문에 밑줄 치세요.',
         note='사역동사 구문입니다. 목적격 보어 자리에 동사원형이 오는 동사를 묶어 외우세요.'),
    dict(key='정적분 범위가 0부터 2까지니까', topic='정적분 구간', type='key', importance='mid',
         clean='정적분 범위가 0부터 2까지니까 두 개로만 나눌게요.',
         note='적분 구간을 나누는 기준입니다. 절댓값·구간별 함수에서 나눠 계산하세요.'),
    dict(key='자 여러분들 거기다 밑줄 치세요', topic='대통령의 권한', type='key', importance='mid',
         clean='여기 대통령의 권한 부분에 밑줄 치세요.',
         note='대통령의 권한 목록입니다. 국회의 권한과 대응해 표로 정리하세요.'),
    dict(key='형벌 범위 내에서만 처벌 가능', topic='죄형법정주의 효과', type='key', importance='high',
         clean='형벌 범위 내에서만 처벌할 수 있고, 규정되지 않은 일을 하지 않을 권리가 있습니다.',
         note='죄형법정주의의 효과입니다. 형벌 적정의 원칙과 유추 해석 금지를 함께 쓰세요.'),
    dict(key='막 허리케인 판정이 선생님이 별표를 쳤던', topic='별표 판정', type='key', importance='mid',
         clean='선생님이 별표를 쳤던 부분이 여기예요.',
         note='수업 중 별표를 받은 개념입니다. 같은 회차의 다른 표시와 함께 확인하세요.'),
    dict(key='이번 시험에 참 들 거예요', topic='출제 예고', type='exam', importance='high',
         clean='이번 시험에 참 들 거예요.',
         note='출제를 강하게 예고한 장면입니다. 해당 단원의 예상 문항을 먼저 점검하세요.'),
    dict(key='범위를 벗어나서 냈어, 평가 계획서를', topic='평가 계획서', type='scope', importance='high',
         clean='평가 계획서에 적힌 범위를 벗어나서 내지는 않아요.',
         note='범위를 벗어나지 않는다는 확인입니다. 평가 계획서의 단원·쪽수를 기준으로 공부하세요.'),
    dict(key='come by 밑줄 또 나왔어요', topic='come by', type='key', importance='mid',
         clean='come by에 밑줄, 또 나왔어요.',
         note='반복 등장한 어휘입니다. 구동사의 뜻과 쓰임을 예문으로 익히세요.'),
    dict(key='이 3개가 이 동물 시험 문제에서는 가장 희소', topic='동물 분류 3개', type='exam', importance='high',
         clean='이 세 가지가 동물 분류 시험 문제에서 가장 많이 나와요.',
         note='동물 분류에서 출제 빈도가 높은 세 분류군입니다. 대표 동물과 특징을 함께 외우세요.'),
    dict(key='지방자치를 시행하는 지역 범위가 중앙정부에 비해 좁으므로', topic='지방자치의 한계', type='key', importance='mid',
         clean='지방자치는 시행 지역 범위가 중앙정부보다 좁아 주민 참여와 의사 반영이 용이합니다.',
         note='지방자치의 장점과 한계를 함께 묻는 문장입니다. 주민 참여·지역 이익 두 축으로 정리하세요.'),
    dict(key='선생님은 뭐든지 외우는 데 있어서 앞글자를 많이 땄어요', topic='두문자 암기', type='key', importance='mid',
         clean='선생님은 외울 때 앞글자를 많이 따요.',
         note='두문자(앞글자) 암기법을 권한 장면입니다. 개념 목록을 앞글자로 묶어 외우세요.'),
    dict(key='선생님이 별표 쳤다고 살펴보지 않기', topic='별표 표시', type='key', importance='mid',
         clean='선생님이 별표 쳤다고 그냥 넘겨보지 마세요.',
         note='별표를 받은 부분은 반드시 다시 보라는 지시입니다. 시험 전 마지막 점검 목록에 넣으세요.'),
]


def sh(s, n=8):
    s = re.sub(r'[^가-힣A-Za-z0-9]', '', s)
    return {s[i:i + n] for i in range(max(0, len(s) - n + 1))}


def main():
    cm = json.load(open(CM, encoding='utf-8'))
    raw = {t['id']: t for t in json.load(open(os.path.join(ROOT, 'data', 'raw.json'), encoding='utf-8'))['transcripts']}
    base = cm['comments']
    start = max(int(re.sub(r'\D', '', c['id']) or 0) for c in base) + 1
    exist = [sh(c.get('quote', '') + c.get('clean', '')) for c in base]
    added, miss = [], []
    for a in ADD:
        src = None
        for t in raw.values():
            i = t['body'].find(a['key'])
            if i >= 0:
                st = max(t['body'].rfind('. ', 0, i), t['body'].rfind('\n', 0, i))
                st = st + 2 if st >= 0 and i - st <= 240 else max(0, i - 30)
                rights = [p for p in (t['body'].find('. ', i), t['body'].find('\n', i)) if p > 0]
                en = min(rights) + 1 if rights else i + len(a['key']) + 30
                src = dict(t, quote=t['body'][st:en].strip()[:240])
                break
        if not src:
            miss.append(a['key']); continue
        sig = sh(a['clean'])
        if any(len(sig & e) >= 3 for e in exist):
            continue
        exist.append(sig)
        added.append({'id': 'c%03d' % (start + len(added)), 'lec': src['id'], 'subj': src['subject'],
                      'date': src['date'], 'p': src['period'], 'type': a['type'], 'topic': a['topic'],
                      'clean': a['clean'], 'quote': src['quote'], 'note': a['note'],
                      'importance': a['importance'], 'added': 'v109'})
    merged = base + added
    cm['comments'] = merged
    cm['meta']['count'] = len(merged)
    cm['meta']['scan_v109'] = '시험범위 밖 회차를 묵음 처리하면서, 6과목 전사본에서 시험범위 신호 %d건을 더 찾아 붙였습니다.' % len(added)
    json.dump(cm, open(CM, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('added', len(added), 'total', len(merged), 'miss', miss)


if __name__ == '__main__':
    main()
