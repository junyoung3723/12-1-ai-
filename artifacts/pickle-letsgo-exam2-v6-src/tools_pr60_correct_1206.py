# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-06 · PR #60 검수 정정 — 마스킹 누락 + 전사문 잡음 제거

PR #60(한별 피클) harvest-records.json 검수에서 찾은 3건을 바로잡는다. 여러 번 실행해도 안전하다.
  1) px1020p3kor 에 급우 이름 4건이 ○○ 처리되지 않고 남아 있었다(진우·도현이·정민이·서현이).
     AGENTS.md 2-3(타인 실명 금지)에 따라 ○○ 로 바꾼다.
  2) 같은 회차 본문 끝에 사용자가 퍼플렉시티에 붙인 지시문("이내용 스토리화 해서 … 앱 만들어줘",
     "S 전사용으로 오탈자 수정후 …")이 전사문에 섞여 들어와 있었다. 수업 내용이 아니므로 뺀다.
  3) 같은 회차 앞머리·중간의 외국어 음성인식 오류("Почему это? …", "Back into the airport.")를 뺀다.
텍스트 외 필드(id·title·basis 등)는 건드리지 않고 chars 만 다시 계산한다.

실행: python3 tools_pr60_correct_1206.py
"""
import json, os, re

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
P = os.path.join(REPO, 'artifacts', 'pickle-hanbyeol-missing-days-harvest', 'harvest-records.json')

NAME_FIX = [('진우', '○○'), ('도현이', '○○'), ('정민이', '○○'), ('서현이', '○○')]
DROP = [
    ' S 전사용으로 오탈자 수정후 말풍선 없이 정리',
    ' Sure. Got it. Because. You. Actually. Now. Can. You. In. Barcelona. Just. Start. Or. In. What Are.',
    ' Back into the airport.',
]
TAIL = re.compile(r'\s*이내용 스토리화[^\n]*$')
HEAD = 'Then— 잠깐.'


def main():
    recs = json.load(open(P, encoding='utf-8'))
    log = []
    for r in recs:
        t = r['text']
        n0 = len(t)
        hits = []
        if r['id'] == 'px1020p3kor':
            for a, b in NAME_FIX:
                c = t.count(a)
                if c:
                    t = t.replace(a, b)
                    hits.append(f'{a}×{c} → ○○')
            for d in DROP:
                if d in t:
                    t = t.replace(d, '')
                    hits.append('잡음 제거: ' + d[:24])
            t2 = TAIL.sub('', t)
            if t2 != t:
                t = t2
                hits.append('말미 지시문 제거')
            i = t.find(HEAD)
            if i >= 0:
                t = '잠깐.' + t[i + len(HEAD):]
                hits.append('앞머리 외국어 음성인식 오류 제거')
            t = re.sub(r'[ \t]{2,}', ' ', t)
            t = re.sub(r'\n{3,}', '\n\n', t).strip()
        r['text'] = t
        r['chars'] = len(t)
        if hits:
            log.append({'id': r['id'], 'before': n0, 'after': len(t), 'fix': hits})
    json.dump(recs, open(P, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(json.dumps(log, ensure_ascii=False, indent=1))
    print('total chars', sum(r['chars'] for r in recs))


if __name__ == '__main__':
    main()
