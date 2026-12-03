# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-06 · 개인정보 마스킹 보완 (PR #60 검수 중 발견)

1) 본문에 남아 있던 급우 이름 2건 추가 마스킹
   - t1117p3  : '유성이 1월생' (생일 이야기 속 급우 호명)
   - m1130p7kor: '김유라'
   - m1130p7kor·t1117p56 의 '유성'은 각각 유전 형질(우성)·다른 뜻이라 건드리지 않는다.
2) masking 기록 자체에 실명 목록이 적혀 있던 것(added_2026_12_02_px·added_2026_12_04)을
   건수 서술로 바꾼다 — 마스킹 기록이 실명을 다시 공개하면 마스킹이 무의미해진다.
3) chars·coverage.chars 재계산.

실행: python3 tools_privacy_1206.py
"""
import json, os

ROOT = os.path.dirname(os.path.abspath(__file__))
P = os.path.join(ROOT, 'data', 'raw.json')

FIX = {
    't1117p3': [('유성이 1월생', '○○이 1월생')],
    'm1130p7kor': [('김유라', '○○')],
}


def main():
    raw = json.load(open(P, encoding='utf-8'))
    changed = []
    for t in raw['transcripts']:
        rules = FIX.get(t['id'])
        if not rules:
            continue
        b = t['body']
        for a, c in rules:
            if a in b:
                b = b.replace(a, c)
                changed.append((t['id'], a, c))
        t['body'] = b
        t['chars'] = len(b)
    mk = raw.setdefault('masking', {})
    if 'added_2026_12_02_px' in mk:
        mk['added_2026_12_02_px'] = [f'퍼플렉시티 전사 급우 이름 {len(mk["added_2026_12_02_px"])}건 ○○ 처리']
    if 'added_2026_12_04' in mk and '실명' in str(mk['added_2026_12_04']):
        mk['added_2026_12_04'] = ['베이즈 회의록 10건의 급우·교사 실명 19건 ○○ 처리']
    mk['added_2026_12_06'] = [
        'PR #60 추가 발굴 5건 검수: px1020p3kor 급우 이름 4건(진우·도현이·정민이·서현이) ○○ 처리',
        '기존 회차 급우 이름 2건(t1117p3·m1130p7kor) 추가 ○○ 처리',
        'masking 기록에 남아 있던 실명 목록을 건수 서술로 교체',
    ]
    cov = raw.get('coverage') or {}
    cov['chars'] = sum(len(t['body']) for t in raw['transcripts'] if not t['id'].startswith('tapp'))
    cov['lessons'] = len(raw['transcripts'])
    cov['note'] = 'chars = 앱 HTML 전재(tapp*) 제외 전사 본문 합계(2026-12-06 PR #60 5건 반영·마스킹 보완 후 재계산)'
    raw['coverage'] = cov
    json.dump(raw, open(P, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('changed', changed)
    print('coverage', json.dumps(cov, ensure_ascii=False))


if __name__ == '__main__':
    main()
