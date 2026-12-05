#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v94 — 8단 인포그래픽 840장에 '3D 구체화 그림 2장'을 붙이고 SVG 도식을 걷어낸다.

[v90] 카드마다 회차 고유 SVG 도식 1개 → [v94] 카드마다 3D 그림 2장(fig1·fig2) + 한국어 캡션.

입력
  data/infographics8.json        v90 데이터(카드 840장, svg 포함)
  data/info8_fig_captions.json   카드별 fig1_caption·fig2_caption (35~70자 한국어 한 줄)
  data/info8_img/                480×360 JPEG 1,680장 = {lecture_id}_{card_no}_{1|2}.jpg
출력
  data/infographics8.json        같은 자리에 fig1·fig2(상대경로)와 캡션을 넣고 svg 키를 지운다

사용: python3 tools_build_info8_3d_1206.py [--check]
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(ROOT, 'data')
I8 = os.path.join(D, 'infographics8.json')
CAP = os.path.join(D, 'info8_fig_captions.json')
IMG = os.path.join(D, 'info8_img')
MIN_CAP, MAX_CAP = 15, 90


def main():
    check = '--check' in sys.argv
    d = json.load(open(I8, encoding='utf-8'))
    caps = json.load(open(CAP, encoding='utf-8'))
    order = d['order']
    errs = []

    if set(order) != set(caps):
        errs.append('캡션 회차 불일치: %s' % sorted(set(order) ^ set(caps))[:5])

    files = set(os.listdir(IMG)) if os.path.isdir(IMG) else set()
    if len(files) != 1680:
        errs.append('이미지 %d장 (1,680장이어야 함)' % len(files))

    n_cards = n_fig = 0
    for tid in order:
        cs = d['cards'][tid]
        by_no = {c['card_no']: c for c in caps[tid]}
        for c in cs:
            n_cards += 1
            cp = by_no.get(c['card_no'])
            if not cp:
                errs.append('%s/%d 캡션 없음' % (tid, c['card_no']))
                continue
            for n in (1, 2):
                cap = (cp['fig%d_caption' % n] or '').strip()
                path = 'info8_img/%s_%d_%d.jpg' % (tid, c['card_no'], n)
                if not (MIN_CAP <= len(cap) <= MAX_CAP):
                    errs.append('%s/%d 그림%d 캡션 %d자' % (tid, c['card_no'], n, len(cap)))
                if path.split('/', 1)[1] not in files:
                    errs.append('이미지 없음: ' + path)
                    continue
                n_fig += 1
                if not check:
                    c['fig%d' % n] = path
                    c['fig%d_caption' % n] = cap
            if not check:
                c.pop('svg', None)

    if n_cards != 840:
        errs.append('카드 %d장 (840장이어야 함)' % n_cards)
    if errs:
        for e in errs[:20]:
            print(' -', e)
        raise SystemExit('실패: %d건' % len(errs))

    if check:
        print('OK — 회차 %d · 카드 %d · 그림 %d장 · 캡션 %d개'
              % (len(order), n_cards, n_fig, n_cards * 2))
        return

    d['meta']['figures'] = n_fig
    d['meta']['figure_size'] = '480x360 JPEG'
    d['meta']['figure_note'] = '카드마다 3D 구체화 그림 2장(fig1·fig2) + 한국어 캡션 한 줄. v90의 SVG 도식은 v94에서 걷어냈다.'
    d['meta']['built'] = '2026-12-06'
    s = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
    assert '</' not in s.replace('<\\/', ''), 'script 종료 태그가 데이터에 남았습니다'
    open(I8, 'w', encoding='utf-8').write(s + '\n')
    print('wrote data/infographics8.json — 회차 %d · 카드 %d · 그림 %d · %s bytes (%.2fMB)'
          % (len(order), n_cards, n_fig, format(len(s.encode()), ','), len(s.encode()) / 1048576))


if __name__ == '__main__':
    main()
