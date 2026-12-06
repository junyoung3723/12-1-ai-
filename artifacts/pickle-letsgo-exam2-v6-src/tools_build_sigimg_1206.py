#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v106 — 시험 신호 1건당 인포그래픽 이미지 1장(1080×720 WebP)을 만든다.

- 앞 160건 → site1, 나머지 → site2 (deed.page 무료 25MB/사이트 분산).
- 이미지에는 멘트(정제문)·과목·날짜/교시·유형·중요도·신호 번호가 들어간다.
출력: /workspace/deploy/exam2_sig_img/site{1,2}/sig/<id>.webp + index.html + manifest
"""
import json
import os
import textwrap
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = '/workspace/deploy/exam2_sig_img'
FD = '/workspace/.fonts'
W, H = 1080, 720
SPLIT = 160

SUBJ = {
    '독서와작문': ((56, 189, 248), '독서와작문'),
    '물리학Ⅰ': ((129, 140, 248), '물리학Ⅰ'),
    '정치': ((251, 191, 36), '정치'),
    '영어Ⅱ': ((52, 211, 153), '영어Ⅱ'),
    '생명과학': ((45, 212, 191), '생명과학'),
    '미적분Ⅰ': ((244, 114, 182), '미적분Ⅰ'),
    '법과사회': ((148, 163, 184), '법과사회'),
}
TYPE = {'exam': ('출제 예고', (248, 113, 113)), 'scope': ('범위 제외', (56, 189, 248)),
        'key': ('개념 강조', (167, 139, 250)), 'trap': ('함정·감점', (251, 146, 60)),
        'task': ('과제·수행', (148, 163, 184))}


def font(size, bold=True):
    f = ImageFont.truetype(os.path.join(FD, 'Hahmlet.ttf'), size)
    try:
        f.set_variation_by_name('Bold' if bold else 'Regular')
    except Exception:
        pass
    return f


def wrap(draw, text, fnt, maxw):
    words = text.split(' ')
    lines, cur = [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if draw.textlength(t, font=fnt) <= maxw or not cur:
            cur = t
        else:
            lines.append(cur); cur = w
    if cur:
        lines.append(cur)
    return lines


def main():
    cm = json.load(open(os.path.join(ROOT, 'data', 'comments.json'), encoding='utf-8'))
    items = cm['comments']
    for i in (1, 2):
        d = os.path.join(OUT, 'site%d' % i, 'sig')
        os.makedirs(d, exist_ok=True)
    man = {'site1': [], 'site2': []}
    total = 0
    for idx, c in enumerate(items):
        assert 'id' in c, (idx, type(c), c)
        site = 1 if idx < SPLIT else 2
        col, sname = SUBJ.get(c['subj'], ((148, 163, 184), c['subj']))
        ty, tcol = TYPE.get(c['type'], ('개념', (148, 163, 184)))
        img = Image.new('RGB', (W, H), (7, 10, 17))
        dr = ImageDraw.Draw(img)
        # 배경 그라데이션
        for y in range(H):
            k = y / H
            r = int(7 + col[0] * 0.10 * (1 - k) + 3 * k)
            g = int(10 + col[1] * 0.10 * (1 - k) + 6 * k)
            b = int(17 + col[2] * 0.13 * (1 - k) + 9 * k)
            dr.line([(0, y), (W, y)], fill=(r, g, b))
        # 상단 글로우 + 왼쪽 액센트
        for x in range(0, W, 2):
            a = max(0, 1 - abs(x - W * 0.22) / (W * 0.55))
            dr.line([(x, 0), (x, 260)], fill=(int(7 + col[0] * 0.16 * a), int(10 + col[1] * 0.16 * a), int(17 + col[2] * 0.2 * a)))
        dr.rectangle([0, 0, 10, H], fill=col)
        # 헤더
        fb = font(30); fs = font(26, False)
        sname_d = sname.replace('Ⅰ', 'I')          # Hahmlet에 로마숫자 글리프가 없어 I로 바꾼다
        dr.text((52, 52), sname_d, font=font(34), fill=(235, 242, 250))
        sub = ('%s · %s교시' % (c['date'], c['p'])) if c.get('p') else c['date']
        dr.text((52 + dr.textlength(sname_d, font=font(34)) + 18, 60), sub, font=fs, fill=(150, 166, 186))
        # 유형 배지
        bw = dr.textlength(ty, font=fs) + 34
        dr.rounded_rectangle([W - 52 - bw, 50, W - 52, 98], radius=24, fill=(tcol[0] // 4, tcol[1] // 4, tcol[2] // 4), outline=tcol, width=2)
        dr.text((W - 52 - bw + 17, 59), ty, font=fs, fill=tcol)
        # 중요도
        imp = c.get('importance', 'mid')
        if imp == 'high':
            dr.rounded_rectangle([W - 52 - bw - 84, 50, W - 52 - bw - 10, 98], radius=24, fill=(120, 20, 30), outline=(248, 113, 113), width=2)
            dr.text((W - 52 - bw - 70, 59), '중요', font=fs, fill=(252, 165, 165))
        # 번호
        dr.text((52, 128), c['id'].upper(), font=font(24), fill=(120, 137, 158))
        # 제목(토픽)
        topic = (c.get('topic') or '')[:34]
        dr.text((52, 168), topic, font=font(46), fill=(255, 255, 255))
        # 본문
        body = c.get('clean') or c.get('quote') or ''
        fbody = font(38, False)
        lines = wrap(dr, body, fbody, W - 104)
        if len(lines) > 7:
            # 글자가 넘치면 조금 줄인다
            fbody = font(34, False)
            lines = wrap(dr, body, fbody, W - 104)
        y = 250
        for ln in lines[:9]:
            dr.text((52, y), ln, font=fbody, fill=(226, 234, 244))
            y += int(fbody.size * 1.42)
        # 왜 중요한가 — 본문 아래에 작게
        note = (c.get('note') or '').strip()
        if note:
            fn = font(25, False)
            nl = wrap(dr, note, fn, W - 104)
            ny = max(y + 18, 400)
            dr.text((52, ny), '왜 중요한가', font=font(22), fill=col)
            ny += 34
            for ln in nl[:4]:
                dr.text((52, ny), ln, font=fn, fill=(168, 182, 200))
                ny += 36
        # 원문 인용(작게)
        q = (c.get('quote') or '').strip()
        if q and q != body:
            fq = font(22, False)
            ql = wrap(dr, '“' + q[:120] + ('…' if len(q) > 120 else '') + '”', fq, W - 104)
            y = max(y + 14, 560)
            for ln in ql[:2]:
                dr.text((52, y), ln, font=fq, fill=(133, 150, 170))
                y += 30
        # 푸터
        dr.line([(52, H - 74), (W - 52, H - 74)], fill=(40, 52, 68), width=1)
        dr.text((52, H - 58), '태인고 2학년 2학기 2차고사 · 선생님 시험 신호 인포그래픽', font=font(22, False), fill=(120, 136, 156))
        dr.text((W - 190, H - 58), 'SIGNAL %03d' % (idx + 1), font=font(22), fill=col)
        p = os.path.join(OUT, 'site%d' % site, 'sig', '%s.webp' % c['id'])
        img.save(p, 'WEBP', quality=80, method=4)
        man['site%d' % site].append(os.path.getsize(p))
        total += 1
    for i in (1, 2):
        d = os.path.join(OUT, 'site%d' % i)
        ids = [os.path.basename(f)[:-5] for f in sorted(os.listdir(os.path.join(d, 'sig')))]
        open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(
            '<!doctype html><html lang="ko"><meta charset="utf-8"><title>2차고사 시험 신호 인포그래픽 %d</title>'
            '<body style="background:#070a11;color:#e6edf6;font-family:sans-serif;padding:28px">'
            '<h1>시험 신호 인포그래픽 · 묶음 %d</h1><p>%d장 · 이 사이트는 이미지 정적 파일만 담습니다. '
            '앱: <a style="color:#5eead4" href="https://exam2-1019-1201.deed.page/#/comments">exam2-1019-1201.deed.page</a></p>'
            '<p>경로: <code>/sig/&lt;id&gt;.webp</code> · %s … %s</p></body></html>'
            % (i, i, len(ids), ids[0] if ids else '-', ids[-1] if ids else '-'))
    print('images', total, 'total MB', round(sum(man['site1'] + man['site2']) / 1048576, 2),
          'site1', len(man['site1']), round(sum(man['site1']) / 1048576, 2), 'MB',
          'site2', len(man['site2']), round(sum(man['site2']) / 1048576, 2), 'MB')


if __name__ == '__main__':
    main()
