# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-06 · 신규 5회차의 8단 인포그래픽 8장을 만들어 data/infographics8.json에 더한다.

- 1~4장: 방금 갱신한 4단 카드(data/info4 → infographics4.json) 문구 그대로
- 5~8장: tools_build_info8_1206.py의 조립기(load/lecture_material/build_lecture)를 그대로 호출
- 기존 105회차 카드는 건드리지 않는다(신규 5회차만 append)
- 대비쌍(05 COMPARE)은 data/info8_compare_override.json에 5쌍을 지정

실행: python3 tools_info8_1206.py   (그림 렌더 전에 먼저 실행)
"""
import json, os, re, importlib.util

ROOT = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(ROOT, 'data')

OVR = {
    'u1026bio': ['체세포분열', '감수분열'],
    'u1123p5eng': ['2형식', '5형식'],
    'u1123p7kor': ['트렌드', '나만의 방식'],
    'u1123p1qphys': ['시간 팽창', '길이 수축'],
    'ux1124calc': ['우함수', '기함수'],
}

op = os.path.join(D, 'info8_compare_override.json')
ov = json.load(open(op, encoding='utf-8'))
for k, v in OVR.items():
    ov[k] = v
json.dump(ov, open(op, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

spec = importlib.util.spec_from_file_location('i8gen', os.path.join(ROOT, 'tools_build_info8_1206.py'))
gen = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gen)
raw, ai, cm, i4, pairs = gen.load()

new = {}
for tid in OVR:
    t, a, old, sents, comments = gen.lecture_material(tid, raw, ai, cm, i4)
    cards = gen.build_lecture(tid, t, a, old, sents, comments, pairs)
    for c in cards:
        c.pop('svg', None)
    assert len(cards) == 8 and [c['card_no'] for c in cards] == list(range(1, 9))
    new[tid] = cards

json.dump(new, open(os.path.join(D, 'info8_new_1206.json'), 'w', encoding='utf-8'),
          ensure_ascii=False, indent=1)
print('신규 카드', sum(len(v) for v in new.values()), '장 /', len(new), '회차')
