#!/usr/bin/env python3
"""v97 — 글씨 크기 배율에 맞춰 각 레이어의 'px 글자'를 calc(px * --fscale)로 다시 쓴 CSS를 만든다.

`--t1..--t4` 토큰만으로는 v95·info8·editorial·folio 레이어의 고정 px 글자가 따라오지 않는다.
이 스크립트는 src/*.css에서 `font-size: …px` 선언을 모아, 같은 선택자에 `html[data-fsize]`를
붙인 규칙을 만든다(특이도 0,2,1 — 원래 규칙을 이기고, @media·@supports 문맥은 그대로 유지).

사용:
  python3 tools_gen_fsize_1206.py          # src/fsize.gen.css 쓰기
  python3 tools_gen_fsize_1206.py --check  # 결과만 출력

주의: 새 CSS 레이어에 px 글자를 추가하면 이 스크립트를 다시 돌려 커밋한다.
"""
import os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
OUT = os.path.join(SRC, 'fsize.gen.css')
# v97.css(스크롤 배경)·v98.css(「가」 메뉴 자체)와 round.css(@font-face)는 뺀다 — 메뉴는 크기가 바뀌어도 그대로 두는 편이 안정적이다.
SKIP_FILES = {'round.css', 'v97.css', 'v98.css', 'fsize.gen.css'}
SKIP_SEL = ('.cm-',)          # 선생님 코멘트는 자체 글씨 크기(--fs) 조절이 있다


def strip_comments(s):
    return re.sub(r'/\*.*?\*/', '', s, flags=re.S)


def block_spans(s):
    """@media/@supports(그리고 @keyframes) 블록의 (시작, 끝, prelude) 목록."""
    out = []
    for m in re.finditer(r'@(media|supports|keyframes|-webkit-keyframes)\b([^{]*)\{', s):
        i = m.end() - 1
        depth = 0
        for j in range(i, len(s)):
            if s[j] == '{':
                depth += 1
            elif s[j] == '}':
                depth -= 1
                if depth == 0:
                    out.append((i, j, '@' + m.group(1) + m.group(2).strip()))
                    break
    return out


def split_commas(sel):
    parts, cur, depth = [], '', 0
    for ch in sel:
        if ch == '(':
            depth += 1
        elif ch == ')':
            depth -= 1
        if ch == ',' and depth == 0:
            parts.append(cur.strip())
            cur = ''
        else:
            cur += ch
    if cur.strip():
        parts.append(cur.strip())
    return parts


def scope(sel):
    """선택자 하나에 html[data-fsize]를 붙인다. html/:root로 시작하면 같은 복합 선택자에 넣는다."""
    if sel.startswith('html'):
        return 'html[data-fsize]' + sel[len('html'):]
    if sel.startswith(':root'):
        return 'html[data-fsize]' + sel[len(':root'):]
    return 'html[data-fsize] ' + sel


def scale_value(v):
    if 'px' not in v:
        return None
    return re.sub(r'(-?\d*\.?\d+)px', lambda m: 'calc(%spx * var(--fscale))' % m.group(1), v)


def main():
    rules = []          # (context or None, [selectors], [(prop, value)], value_raw)
    for f in sorted(os.listdir(SRC)):
        if not f.endswith('.css') or f in SKIP_FILES:
            continue
        s = strip_comments(open(os.path.join(SRC, f), encoding='utf-8').read())
        spans = block_spans(s)
        for m in re.finditer(r'([^{}]+)\{([^{}]*)\}', s):
            sel, body = m.group(1).strip(), m.group(2)
            if any(sel.startswith(at) for at in ('@', '%', 'from', 'to')):
                continue
            if re.search(r'@(media|supports|-webkit-keyframes|keyframes)', sel):
                continue
            fs = re.findall(r'(?:^|;)\s*font-size\s*:\s*([^;}]+)', body)
            if not fs:
                continue
            val = fs[-1].strip()
            if val in ('0', 'inherit', 'initial', 'unset') or 'var(--fs' in val or 'var(--read-size' in val:
                continue
            scaled = scale_value(val)
            if not scaled:
                continue
            sels = [x for x in split_commas(sel) if x]
            if not sels or any(any(k in x for k in SKIP_SEL) for x in sels):
                continue
            # 이 규칙이 들어 있는 @media/@supports 문맥
            ctxs = [(a, b, p) for (a, b, p) in spans if a < m.start() < b]
            keyframes = [p for (a, b, p) in ctxs if 'keyframes' in p]
            if keyframes:
                continue
            ctx = ctxs[-1][2] if ctxs else None
            rules.append((ctx, sels, scaled))

    # 같은 선택자는 한 번만(뒤 파일이 이기도록 마지막 값 유지)
    seen = {}
    for ctx, sels, val in rules:
        for sel in sels:
            seen[scope(sel)] = (ctx, val)
    lines = ['/* ═══════════════════════════════════════════════════════════════════════════',
             '   FSIZE — 글씨 크기 배율(v97) 자동 생성 · tools_gen_fsize_1206.py',
             '   src/*.css의 `font-size: Npx`를 같은 선택자 + html[data-fsize]로 다시 쓴다.',
             '   값을 고칠 때는 원본 레이어를 고치고 이 스크립트를 다시 돌린다. 직접 고치지 않는다.',
             '   ═══════════════════════════════════════════════════════════════════════════ */']
    by_ctx = {}
    for sel, (ctx, val) in seen.items():
        by_ctx.setdefault(ctx, []).append((sel, val))
    for ctx in [None] + [c for c in by_ctx if c]:
        items = by_ctx.get(ctx, [])
        if not items:
            continue
        if ctx:
            lines.append(ctx + '{')
        for sel, val in items:
            lines.append('%s{font-size:%s}' % (sel, val))
        if ctx:
            lines.append('}')
    css = '\n'.join(lines) + '\n'
    if '--check' in sys.argv:
        print(css[:2000])
        print('… 규칙 %d개 · %d바이트' % (len(seen), len(css.encode())))
        return
    open(OUT, 'w', encoding='utf-8').write(css)
    print('wrote', os.path.relpath(OUT, ROOT), len(seen), '규칙 ·', round(len(css.encode()) / 1024, 1), 'KB')


if __name__ == '__main__':
    main()
