#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v110 — 나노바나나 프로 인포그래픽·손필기 6장을 앱이 쓸 수 있는 형태로 준비한다.

  1) work/baze_nanobanana_800/manifest.json(읽기 전용)의 generated 목록 → data/nanobanana.json
     생성된 PNG(1376×768)를 WebP(q85)로 바꿔 deploy/exam2_full/nb_site/nb/{회차}_{슬롯}.webp 에 둔다.
     (원본 폴더는 읽기만 한다 — PROTOCOL.md 규칙)
  2) downloads/baze_handwrite_1~6.png → data/handwrite/hw1~6.webp (앱 단일본에 base64로 박힌다)

사용: python3 tools_v110_images_1206.py [--only nb|hw]
"""
import json
import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.abspath(__file__))
WS = os.path.abspath(os.path.join(ROOT, '..', '..', '..'))          # /workspace
NB_SRC = os.path.join(WS, 'work', 'baze_nanobanana_800')
NB_SITE = os.path.join(WS, 'deploy', 'exam2_full', 'nb_site')
HW_SRC = os.path.join(WS, 'downloads')
DATA = os.path.join(ROOT, 'data')
NB_BASE = 'https://exam2-nb-img.deed.page/'

HW = [
    ('hw1', '독서와작문', '「타자에 대한 상상력」 — 제재 정리', '논설문 · 나채 · 타자 존중과 의사소통'),
    ('hw2', '독서와작문', '「안테나를 안으로도 향하게 하라」 — 제재 개관', '수필 · 사건 2개 · 표현상 특징'),
    ('hw3', '독서와작문', '「로봇, 마음 그리고 윤리」 — 논설문', '실체론적 관점 vs 관계론적 관점'),
    ('hw4', '독서와작문', '「아이히만과 악의 평범성」 — 설명문', '제재 개관 · 관점 변화 · 논증 2개'),
    ('hw5', '물리학Ⅰ', '축전기 · 자성체 · 전류의 자기작용 · 전자기 유도', '00~03단원 공식과 그래프'),
    ('hw6', '물리학Ⅰ', '에너지 준위 · 에너지띠와 반도체', '서술형 대비 · 광전효과 · p-n 접합'),
]


def prep_nb():
    man = json.load(open(os.path.join(NB_SRC, 'manifest.json'), encoding='utf-8'))
    gen = man['generated']
    os.makedirs(os.path.join(NB_SITE, 'nb'), exist_ok=True)
    slots, n, total = {}, 0, 0
    for g in sorted(gen, key=lambda x: (x['lecture_id'], x['slot'])):
        src = os.path.join(NB_SRC, g.get('file') or '{}_{:02d}.png'.format(g['lecture_id'], g['slot']))
        if not os.path.exists(src):                      # 파일이 아직 없는 항목은 건너뛴다
            print('SKIP(파일 없음)', src)
            continue
        dst = os.path.join(NB_SITE, 'nb', '{}_{}.webp'.format(g['lecture_id'], g['slot']))
        if not os.path.exists(dst):
            im = Image.open(src).convert('RGB')
            im.save(dst, 'WEBP', quality=85, method=6)
        total += os.path.getsize(dst)
        slots.setdefault(g['lecture_id'], []).append(g['slot'])
        n += 1
    for k in slots:
        slots[k].sort()
    data = {
        'meta': {
            'source': 'work/baze_nanobanana_800/manifest.json',
            'model': man['meta'].get('model'),
            'size': man['meta'].get('size'),
            'built': max(g['at'] for g in gen),
            'images': n,
            'lectures': len(slots),
            'bytes': total,
            'note': 'generated 항목만 담는다. 백그라운드 배치가 계속 늘리므로 다시 실행해 갱신한다.',
        },
        'base': NB_BASE,
        'slots': slots,
    }
    json.dump(data, open(os.path.join(DATA, 'nanobanana.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=0, sort_keys=True)
    print('nb: %d장 · %d회차 · %.1fMB → %s' % (n, len(slots), total / 1048576, os.path.join(NB_SITE, 'nb')))
    return data


def prep_hw():
    d = os.path.join(DATA, 'handwrite')
    os.makedirs(d, exist_ok=True)
    items, total = [], 0
    for i, (hid, subj, title, sub) in enumerate(HW, 1):
        src = os.path.join(HW_SRC, 'baze_handwrite_%d.png' % i)
        assert os.path.exists(src), src
        dst = os.path.join(d, hid + '.webp')
        im = Image.open(src).convert('RGB')
        im.save(dst, 'WEBP', quality=88, method=6)
        sz = os.path.getsize(dst)
        total += sz
        items.append({'id': hid, 'n': i, 'subj': subj, 'title': title, 'sub': sub,
                      'w': im.size[0], 'h': im.size[1], 'file': 'handwrite/%s.webp' % hid})
    json.dump({'meta': {'count': len(items), 'bytes': total, 'built': '2026-12-06',
                        'note': '내일(12/07) 1교시 독서와작문 4장 · 2교시 물리학Ⅰ 2장. 나노바나나 프로 인쇄체 재현.'},
               'items': items},
              open(os.path.join(DATA, 'handwrite.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=0)
    print('hw: %d장 · %.1fMB' % (len(items), total / 1048576))


if __name__ == '__main__':
    only = sys.argv[sys.argv.index('--only') + 1] if '--only' in sys.argv else ''
    if only != 'hw':
        prep_nb()
    if only != 'nb':
        prep_hw()
