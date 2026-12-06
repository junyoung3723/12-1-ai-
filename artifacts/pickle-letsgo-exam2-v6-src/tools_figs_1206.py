# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-06 · 신규 5회차 카드 그림 80장 + 표지 5장 렌더.

기존 105회차 그림(AI 3D 렌더)은 건드리지 않고, 신규 회차만 이 스크립트가 그린다.
480×360 JPEG · 어두운 바탕 + 과목 색 · 카드 종류별 도식(개념/3단계/4분면/함정/대비/키워드/풀이/체크).

실행: python3 tools_figs_1206.py
"""
import json, os, re, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(ROOT, 'data')
IMG = os.path.join(D, 'info8_img')
COV = os.path.join(D, 'covers')
FONT_R = '/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf'
FONT_B = '/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf'

ACC = {'독서와작문': (130, 100, 255), '물리학Ⅰ': (40, 170, 240), '정치': (245, 165, 45),
       '영어Ⅱ': (30, 190, 140), '생명과학': (238, 85, 165), '미적분Ⅰ': (110, 115, 245),
       '법과사회': (20, 140, 130)}
GLYPH = {'미적': '∫', '물리': 'Φ', '생명': '生', '영어': 'A', '독서': '文', '정치': '政', '법과': '法'}

W, H = 480, 360
S = 2
PANEL = (21, 27, 36)
CARD = (27, 34, 45)
CHIP = (34, 42, 55)
INK = (232, 238, 246)
MUT = (148, 159, 177)


def font(sz, bold=False):
    return ImageFont.truetype(FONT_B if bold else FONT_R, sz)


def wrap(d, text, fnt, maxw):
    lines, cur = [], ''
    for ch in str(text):
        t = cur + ch
        if d.textlength(t, font=fnt) > maxw and cur:
            lines.append(cur)
            cur = ch
        else:
            cur = t
    if cur:
        lines.append(cur)
    return lines


def short(t, n=30):
    t = re.sub(r'[⚠️💡]', '', str(t)).strip()
    t = re.split(r'\s—\s|[.]\s', t)[0].strip()
    return t[:n].strip()


def base(accent):
    im = Image.new('RGB', (W * S, H * S), (11, 15, 20))
    d = ImageDraw.Draw(im)
    for y in range(H * S):
        t = y / (H * S)
        d.line([(0, y), (W * S, y)], fill=(int(11 + 12 * t), int(15 + 13 * t), int(20 + 16 * t)))
    glow = Image.new('RGB', im.size, (0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([-W * S * 0.1, -H * S * 0.5, W * S * 0.85, H * S * 0.85],
               fill=tuple(int(v * 0.34) for v in accent))
    glow = glow.filter(ImageFilter.GaussianBlur(80 * S))
    im = Image.blend(im, glow, 0.42)
    d = ImageDraw.Draw(im)
    for x in range(0, W * S, 30 * S):
        d.line([(x, 0), (x, H * S)], fill=(255, 255, 255, 0) if False else (20, 26, 35))
    for y in range(0, H * S, 30 * S):
        d.line([(0, y), (W * S, y)], fill=(20, 26, 35))
    return im, d


def arrow(d, x1, y1, x2, y2, accent, w=2):
    d.line([(x1, y1), (x2, y2)], fill=accent, width=int(w * S))
    ang = math.atan2(y2 - y1, x2 - x1)
    L = 7 * S
    for s in (-0.5, 0.5):
        d.line([(x2, y2), (x2 - L * math.cos(ang + s), y2 - L * math.sin(ang + s))], fill=accent, width=int(w * S))


def draw_card(kind, accent, label, title, payload, variant):
    im, d = base(accent)
    f = font(10 * S)
    fsm = font(9 * S)
    fx = font(8 * S)

    d.text((16 * S, 12 * S), label, font=fx, fill=MUT)
    tw = d.textlength(label, font=fx)
    d.line([(16 * S + tw + 10 * S, 18 * S), (16 * S + tw + 46 * S, 18 * S)], fill=accent, width=int(1.5 * S))
    d.text((16 * S, H * S - 24 * S), title, font=f, fill=INK)

    box = [18 * S, 40 * S, W * S - 18 * S, H * S - 32 * S]
    d.rounded_rectangle(box, radius=10 * S, fill=CARD, outline=(44, 54, 70), width=int(1 * S))
    x0, y0, x1, y1 = box
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2

    if kind == 'concept':
        r = 50 * S
        for i, rr in enumerate((r + 30 * S, r + 15 * S, r)):
            d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=accent, width=int(1 * S))
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=CHIP, outline=accent, width=int(2 * S))
        d.text((cx, cy), payload.get('glyph', '·'), font=font(28 * S, True), fill=accent, anchor='mm')
        chips = payload.get('chips', [])[:3]
        for i, c in enumerate(chips):
            ang = -math.pi / 2 + i * 2 * math.pi / 3
            px, py = cx + math.cos(ang) * 126 * S, cy + math.sin(ang) * 78 * S
            d.line([(cx + math.cos(ang) * r, cy + math.sin(ang) * r), (px, py)], fill=accent, width=int(1 * S))
            tw2 = d.textlength(c, font=fsm)
            d.rounded_rectangle([px - tw2 / 2 - 8 * S, py - 11 * S, px + tw2 / 2 + 8 * S, py + 11 * S],
                                radius=9 * S, fill=CHIP, outline=accent, width=int(1 * S))
            d.text((px, py), c, font=fsm, fill=INK, anchor='mm')

    elif kind == 'process':
        steps = payload.get('steps', [])[:3]
        bw, bh = (x1 - x0) * 0.27, (y1 - y0) * 0.40
        for i, s in enumerate(steps):
            bx = x0 + 18 * S + i * (bw + 22 * S)
            by = y0 + (y1 - y0) * 0.22 + (0 if i % 2 == 0 else 20 * S)
            d.rounded_rectangle([bx, by, bx + bw, by + bh], radius=9 * S, fill=CHIP,
                                outline=accent, width=int(1.4 * S))
            d.text((bx + 9 * S, by + 7 * S), 'STEP %d' % (i + 1), font=fx, fill=accent)
            for j, ln in enumerate(wrap(d, short(s, 40).replace('Step %d:' % (i + 1), ''), fsm, bw - 16 * S)[:3]):
                d.text((bx + 9 * S, by + 24 * S + j * 13 * S), ln, font=fsm, fill=INK)
            if i < 2:
                arrow(d, bx + bw + 3 * S, by + bh / 2, bx + bw + 17 * S, by + bh / 2, accent)

    elif kind == 'matrix':
        q = payload.get('quadrants', {})
        gw, gh = (x1 - x0) * 0.44, (y1 - y0) * 0.38
        pos = {'Q1': (0.03, 0.05), 'Q2': (0.52, 0.05), 'Q3': (0.03, 0.52), 'Q4': (0.52, 0.52)}
        for k, (fx2, fy) in pos.items():
            bx, by = x0 + (x1 - x0) * fx2 + 6 * S, y0 + (y1 - y0) * fy + 6 * S
            d.rounded_rectangle([bx, by, bx + gw, by + gh], radius=8 * S, fill=CHIP,
                                outline=(52, 62, 80), width=int(1 * S))
            d.text((bx + 8 * S, by + 5 * S), k, font=fx, fill=accent)
            for j, ln in enumerate(wrap(d, short(q.get(k, ''), 46), fsm, gw - 14 * S)[:3]):
                d.text((bx + 8 * S, by + 19 * S + j * 12 * S), ln, font=fsm, fill=INK)

    elif kind == 'trap_check':
        for i, t in enumerate(payload.get('traps', [])[:3]):
            y = y0 + 16 * S + i * 32 * S
            d.rounded_rectangle([x0 + 14 * S, y, x1 - 14 * S, y + 26 * S], radius=7 * S,
                                fill=CHIP, outline=(52, 62, 80), width=int(1 * S))
            col = (246, 176, 74) if i < 2 else (86, 214, 158)
            d.ellipse([x0 + 22 * S, y + 7 * S, x0 + 34 * S, y + 19 * S], outline=col, width=int(1.4 * S))
            d.text((x0 + 28 * S, y + 13 * S), '!' if i < 2 else '✓', font=font(8 * S, True), fill=col, anchor='mm')
            for j, ln in enumerate(wrap(d, short(t, 52), fsm, (x1 - x0) - 56 * S)[:1]):
                d.text((x0 + 40 * S, y + 7 * S), ln, font=fsm, fill=INK)

    elif kind == 'compare':
        d.line([(cx, y0 + 14 * S), (cx, y1 - 14 * S)], fill=(52, 62, 80), width=int(1 * S))
        rows = payload.get('rows', [])[:3]
        for i, (lab, key) in enumerate(((payload.get('a', 'A'), 'a'), (payload.get('b', 'B'), 'b'))):
            bx = x0 + 12 * S + i * (x1 - x0) / 2
            d.text((bx, y0 + 12 * S), short(lab, 18), font=font(12 * S, True), fill=accent)
            for j, r in enumerate(rows):
                yy = y0 + 38 * S + j * 34 * S
                d.text((bx, yy), short(r.get('k', ''), 10), font=fx, fill=MUT)
                for k2, ln in enumerate(wrap(d, short(r.get(key, ''), 34), fsm, (x1 - x0) / 2 - 24 * S)[:2]):
                    d.text((bx, yy + 12 * S + k2 * 11 * S), ln, font=fsm, fill=INK)

    elif kind == 'keywords':
        kws = payload.get('keywords', [])[:6]
        n = max(1, len(kws))
        d.ellipse([cx - 28 * S, cy - 28 * S, cx + 28 * S, cy + 28 * S], fill=CHIP, outline=accent, width=int(2 * S))
        d.text((cx, cy), short(payload.get('center', '핵심'), 5), font=font(9 * S, True), fill=accent, anchor='mm')
        for i, kw in enumerate(kws):
            ang = -math.pi / 2 + i * 2 * math.pi / n
            px, py = cx + math.cos(ang) * 132 * S, cy + math.sin(ang) * 84 * S
            d.line([(cx + math.cos(ang) * 28 * S, cy + math.sin(ang) * 28 * S), (px, py)],
                   fill=(60, 72, 92), width=int(1 * S))
            d.ellipse([px - 4 * S, py - 4 * S, px + 4 * S, py + 4 * S], fill=accent)
            t = kw.get('k', '') if isinstance(kw, dict) else str(kw)
            d.text((px, py - 12 * S), short(t, 10), font=fsm, fill=INK, anchor='mm')

    elif kind == 'solve_flow':
        steps = payload.get('steps', [])[:4]
        for i, s in enumerate(steps):
            y = y0 + 14 * S + i * 27 * S
            d.rounded_rectangle([x0 + 12 * S, y, x1 - 12 * S, y + 22 * S], radius=6 * S, fill=CHIP)
            d.text((x0 + 18 * S, y + 4 * S), '%d' % (i + 1), font=font(10 * S, True), fill=accent)
            txt = s.get('t', '') if isinstance(s, dict) else str(s)
            d.text((x0 + 34 * S, y + 5 * S), short(txt, 44), font=fsm, fill=INK)
            if i < len(steps) - 1:
                arrow(d, x0 + 22 * S, y + 22 * S, x0 + 22 * S, y + 27 * S, accent, 1)

    else:  # checklist
        items = payload.get('items', [])[:4]
        for i, it in enumerate(items):
            y = y0 + 15 * S + i * 28 * S
            t = it.get('t', '') if isinstance(it, dict) else str(it)
            d.rounded_rectangle([x0 + 16 * S, y, x0 + 26 * S, y + 10 * S], radius=2 * S, outline=accent, width=int(1 * S))
            d.line([(x0 + 18 * S, y + 5 * S), (x0 + 21 * S, y + 8 * S)], fill=accent, width=int(1 * S))
            d.line([(x0 + 21 * S, y + 8 * S), (x0 + 25 * S, y + 2 * S)], fill=accent, width=int(1 * S))
            d.text((x0 + 34 * S, y - 1 * S), short(t, 46), font=fsm, fill=INK)

    if variant == 2:
        d.rounded_rectangle(box, radius=10 * S, fill=(17, 22, 30), outline=accent, width=int(1 * S))
        d.text((x0 + 14 * S, y0 + 8 * S), '0%d' % payload.get('card_no', 1), font=font(24 * S, True), fill=accent)
        for j, ln in enumerate(payload.get('detail', [])[:3]):
            yy = y0 + 50 * S + j * 26 * S
            d.ellipse([x0 + 18 * S, yy + 6 * S, x0 + 23 * S, yy + 11 * S], fill=accent)
            for k2, sub in enumerate(wrap(d, short(ln, 52), fsm, (x1 - x0) - 48 * S)[:2]):
                d.text((x0 + 30 * S, yy + k2 * 11 * S), sub, font=fsm, fill=INK)
    return im.resize((W, H), Image.LANCZOS)


def render_cover(accent, label, title):
    """표지는 글자를 넣지 않는다 — 플레이어 히어로가 제목을 위에 덮어 쓰기 때문."""
    im = Image.new('RGB', (480 * S, 270 * S), (12, 16, 22))
    d = ImageDraw.Draw(im)
    for y in range(270 * S):
        t = y / (270 * S)
        d.line([(0, y), (480 * S, y)], fill=(int(12 + 12 * t), int(16 + 13 * t), int(22 + 17 * t)))
    glow = Image.new('RGB', im.size, (0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([-90 * S, 10 * S, 330 * S, 350 * S], fill=tuple(int(v * 0.42) for v in accent))
    glow = glow.filter(ImageFilter.GaussianBlur(66 * S))
    im = Image.blend(im, glow, 0.5)
    d = ImageDraw.Draw(im)
    cx, cy = 240 * S, 135 * S
    for i, r in enumerate((92, 68, 44)):
        d.ellipse([cx - r * S, cy - r * S, cx + r * S, cy + r * S],
                  outline=tuple(min(255, int(v * (0.55 + 0.15 * i))) for v in accent), width=int(1.5 * S))
    d.text((cx, cy), GLYPH.get(label[:2], '·'), font=font(26 * S, True),
           fill=tuple(min(255, int(v * 0.9)) for v in accent), anchor='mm')
    for k in range(9):
        y = int(28 * S + k * 26 * S)
        d.line([(24 * S, y), (24 * S + (18 + (k % 3) * 9) * S, y)], fill=(58, 68, 86), width=int(1 * S))
    return im.resize((480, 270), Image.LANCZOS)


def main():
    raw = json.load(open(os.path.join(D, 'raw.json'), encoding='utf-8'))
    meta = {t['id']: t for t in raw['transcripts']}
    new = json.load(open(os.path.join(D, 'info8_new_1206.json'), encoding='utf-8'))
    ainotes = json.load(open(os.path.join(D, 'ai_notes.json'), encoding='utf-8'))
    made = 0
    for tid, cards in new.items():
        t = meta[tid]
        acc = ACC[t['subject']]
        label = '%s · %s %s교시' % (t['subject'], t['date'][5:].replace('-', '/'),
                                    t['period'] if t['period'] else '—')
        for c in cards:
            p = dict(c)
            p['card_no'] = c['card_no']
            if c['type'] == 'concept':
                p['glyph'] = GLYPH.get(t['subject'][:2], t['subject'][0])
                pts = [re.sub(r'<[^>]+>', '', x) for x in (ainotes.get(tid, {}).get('points') or [])]
                p['chips'] = [short(x, 14) for x in pts[:3]] or ['개념']
                p['detail'] = [s.strip() for s in re.split(r'(?<=[.다])\s', c.get('content', '')) if s.strip()][:3]
            elif c['type'] == 'process':
                p['detail'] = c.get('steps', [])
            elif c['type'] == 'matrix':
                p['detail'] = list(c.get('quadrants', {}).values())
            elif c['type'] == 'trap_check':
                p['detail'] = c.get('traps', [])
            elif c['type'] == 'compare':
                p['detail'] = ['%s: %s' % (r['k'], r['a']) for r in c.get('rows', [])][:3]
            elif c['type'] == 'keywords':
                p['detail'] = [kw['d'] for kw in c.get('keywords', [])][:3]
                p['center'] = c.get('center') or t['subject']
            elif c['type'] == 'solve_flow':
                p['detail'] = [s['t'] for s in c.get('steps', [])][:3]
            else:
                p['detail'] = [i['t'] for i in c.get('items', [])][:3]
            for v in (1, 2):
                draw_card(c['type'], acc, label, c['title'], p, v).save(
                    os.path.join(IMG, '%s_%d_%d.jpg' % (tid, c['card_no'], v)), quality=84, optimize=True)
                made += 1
        render_cover(acc, '%s · %s' % (t['subject'], t['date'].replace('-', '.')), t['title']).save(
            os.path.join(COV, tid + '.jpg'), quality=86, optimize=True)
    print('그림 %d장 · 표지 %d장' % (made, len(new)))


if __name__ == '__main__':
    main()
