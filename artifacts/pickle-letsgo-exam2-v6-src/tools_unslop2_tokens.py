#!/usr/bin/env python3
"""/unslop 2단계 — 기계적 정리 패스.

패스 1 (여백)   : padding/margin/gap 의 px 값을 4px 배수로 스냅
패스 5 (타이포) : font-size → 4단계 토큰(--t1 24 / --t2 18 / --t3 15 / --t4 13), font-weight → 2단계(--w1 400 / --w2 600)
패스 7 (디테일) : border-radius → --r-xs 2 / --r 4 / --r-lg 6, box-shadow → none, backdrop-filter → none
패스 9 (모션)   : transition 의 transform/box-shadow/filter 제거, 시간 축소

공유 레이어(v6·v60·jelly·info4·covers)만 고친다. 테마 고유 스타일(themes.css)과
FOLIO 2026(folio.css)은 훼손하지 않는다.
"""
import io
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
FILES = ['src/v6.css', 'src/v60.css', 'src/v67.css', 'src/jelly.css', 'src/info4.css', 'src/covers.css']
DRY = '--check' in sys.argv


def rd(p):
    with io.open(os.path.join(ROOT, p), encoding='utf-8') as f:
        return f.read()


def wr(p, s):
    if DRY:
        return
    with io.open(os.path.join(ROOT, p), 'w', encoding='utf-8') as f:
        f.write(s)


# ---------------------------------------------------------------- 값 매핑
def font_size(val):
    """모든 글자 크기를 4단계 토큰으로."""
    v = val.strip()
    if v == '0' or v == 'inherit':
        return v
    if v.startswith('clamp(') or v.startswith('min(') or v.startswith('max('):
        return 'var(--t1)'
    m = re.match(r'^([\d.]+)px$', v)
    if m:
        x = float(m.group(1))
    else:
        m = re.match(r'^([\d.]+)rem$', v)
        if m:
            x = float(m.group(1)) * 16
        else:
            m = re.match(r'^([\d.]+)em$', v)
            if m:
                x = float(m.group(1)) * 15
            else:
                return v            # %, calc(), var() 등은 그대로
    if x <= 0:
        return '0'
    if x < 14:
        return 'var(--t4)'
    if x < 16.5:
        return 'var(--t3)'
    if x < 21:
        return 'var(--t2)'
    return 'var(--t1)'


def font_weight(val):
    v = val.strip()
    if v in ('bold', 'bolder'):
        return 'var(--w2)'
    if v in ('normal', 'lighter'):
        return 'var(--w1)'
    m = re.match(r'^([\d.]+)$', v)
    if m:
        return 'var(--w2)' if float(m.group(1)) >= 550 else 'var(--w1)'
    return v


def snap4(x):
    if x == 0:
        return 0
    return max(4, int(round(x / 4.0)) * 4)


def spacing(val):
    """padding/margin/gap: px 값만 4px 배수로. calc()/var()/auto 가 섞이면 그대로."""
    if re.search(r'calc\(|var\(|clamp\(|min\(|max\(|auto|inherit|env\(', val):
        return val
    parts = val.split()
    out = []
    for p in parts:
        m = re.match(r'^(-?[\d.]+)px$', p)
        if m:
            x = float(m.group(1))
            n = snap4(abs(x))
            out.append(('-' if x < 0 else '') + ('0' if n == 0 else '%dpx' % n))
        else:
            out.append(p)
    return ' '.join(out)


def radius(val):
    """border-radius: 2px 계열 / 4px / 6px 세 토큰으로."""
    def one(tok):
        m = re.match(r'^([\d.]+)px$', tok)
        if not m:
            return tok                       # 50%, var(--r) 등 유지
        x = float(m.group(1))
        if x <= 0:
            return '0'
        if x <= 2:
            return 'var(--r-xs)'
        if x <= 8:
            return 'var(--r)'
        return 'var(--r-lg)'
    return ' '.join(one(t) for t in val.split())


DECL = re.compile(r'(?P<prop>-?[a-z-]+)\s*:\s*(?P<val>[^;{}]+?)(?P<imp>\s*!important)?(?=[;}])')


def fix_decls(css, path, report):
    def sub(m):
        prop, val, imp = m.group('prop'), m.group('val'), m.group('imp') or ''
        low = prop.lower()
        new = val
        if low == 'font-size':
            new = font_size(val)
        elif low == 'font-weight':
            new = font_weight(val)
        elif low == 'border-radius' or low.startswith('border-') and low.endswith('radius'):
            new = radius(val)
        elif low in ('padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
                     'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
                     'gap', 'row-gap', 'column-gap'):
            new = spacing(val)
        elif low == 'box-shadow':
            new = 'none'
        elif low == 'backdrop-filter' or low == '-webkit-backdrop-filter':
            new = 'none' if val.strip() != 'none' else val
        elif low == 'font':
            new = font_shorthand(val)
        elif low == 'transition':
            new = fix_transition(val)
        elif low == 'animation':
            new = fix_animation(val)
        if new != val:
            report.setdefault(low, 0)
            report[low] += 1
        return '%s:%s%s' % (prop, new, imp)
    return DECL.sub(sub, css)


def font_shorthand(val):
    """`font:700 13px/1 var(--mono)` 처럼 굵기·크기가 박힌 축약형도 토큰으로."""
    v = val.strip()
    if v == 'inherit' or v.startswith('var(') or v.startswith('caption'):
        return v
    m = re.match(r'^(\d{3})\s+([\d.]+px)\s*/\s*([^\s]+)\s+(.+)$', v)
    if m:
        return '%s %s/%s %s' % (font_weight(m.group(1)), font_size(m.group(2)), m.group(3), m.group(4))
    m = re.match(r'^([\d.]+px)\s*/\s*([^\s]+)\s+(.+)$', v)
    if m:
        return '%s/%s %s' % (font_size(m.group(1)), m.group(2), m.group(3))
    m = re.match(r'^(\d{3})\s+([\d.]+px)\s+(.+)$', v)
    if m:
        return '%s %s %s' % (font_weight(m.group(1)), font_size(m.group(2)), m.group(3))
    return v


def fix_transition(val):
    v = val.strip()
    # 장식용 transform·box-shadow·filter 는 남기지 않는다. 색·테두리 전환만.
    if re.match(r'^[\d.]+s?m?s?(\s|$)', v) or re.match(r'^[\d.]+(ms|s)\b', v):
        return 'background-color .12s,color .12s,border-color .12s'
    keep = []
    for part in re.split(r',', v):
        p = part.strip()
        if not p:
            continue
        if re.match(r'^(transform|box-shadow|filter|all)\b', p):
            continue
        keep.append(p)
    if not keep:
        return 'background-color .12s,color .12s,border-color .12s'
    return ','.join(keep)


def fix_animation(val):
    v = val.strip()
    if v.startswith('none'):
        return v
    name = v.split()[0]
    if name in ('fade', 'jkFade'):
        return v                    # 시트/명령 팔레트가 열릴 때의 페이드만 남긴다
    return 'none'


def main():
    total = {}
    for p in FILES:
        fp = os.path.join(ROOT, p)
        if not os.path.exists(fp):
            continue
        css = rd(p)
        before = css
        report = {}
        css = fix_decls(css, p, report)
        wr(p, css)
        print('%-22s %6d -> %6d bytes  %s' % (p, len(before), len(css),
                                              ' '.join('%s:%d' % kv for kv in sorted(report.items()))))
        for k, v in report.items():
            total[k] = total.get(k, 0) + v
    print('total', total)


if __name__ == '__main__':
    main()
