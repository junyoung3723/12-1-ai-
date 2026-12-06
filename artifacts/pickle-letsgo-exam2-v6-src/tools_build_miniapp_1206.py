#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""피클 미니앱(c1c3c600-d1df-469b-8259-0d445997228d)용 HTML 빌드.

단일본(`exports/exam2-6subjects-v6.html`)에서 두 가지만 바꾼다.
  1) 표지 이미지 105장 base64를 JPEG q55로 다시 압축 — 10MiB 상한(현재 11.2MB)에 맞춘다.
  2) `window.INFO8_WEB`에 크롬 웹 주소를 넣는다 — 앱 화면은 네트워크가 막혀 3D 그림이 뜨지 않으므로
     인덱스 위에 "크롬 웹에서 1,680장 크게 보기" 안내를 띄운다(그림 로드 실패 시 한 줄 안내로 접힘).

그림 1,680장(49MB)은 넣지 않는다. `window.INFO8_IMG_BASE`(GitHub Pages 주소)가 그대로 남아
뷰어(웹 링크)에서는 그림이 뜨고, 앱 화면에서는 캡션과 카드 본문이 그대로 보인다.

사용: python3 tools_build_miniapp_1206.py [--out <path>] [--width 400] [--quality 58]
"""
import base64
import io
import json
import os
import re
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
SRC = os.path.join(REPO, 'exports', 'exam2-6subjects-v6.html')
OUT = '/workspace/miniapps/exam2-studio/index.html'
WEB = 'https://junyoung3723.github.io/jarvis-field-notes/exam2/#/info8'
LIMIT = 10 * 1024 * 1024


def main():
    args = sys.argv
    out = args[args.index('--out') + 1] if '--out' in args else OUT
    q = int(args[args.index('--quality') + 1]) if '--quality' in args else 58
    w = int(args[args.index('--width') + 1]) if '--width' in args else 400

    s = open(SRC, encoding='utf-8').read()
    before = len(s.encode())

    # 1) 크롬 웹 링크 주입
    base_line = re.search(r'window\.INFO8_IMG_BASE="[^"]*";', s)
    assert base_line, 'INFO8_IMG_BASE 설정을 찾지 못했습니다'
    if 'window.INFO8_WEB=' not in s:
        s = (s[:base_line.end()] + '\nwindow.INFO8_WEB="%s";' % WEB + s[base_line.end():])

    # 1-1) v96 둥근 글씨체 3종 중 굵은 두 벌(700·800)은 base64 대신 네이버 CDN 주소로 바꾼다.
    #      본문(400)은 앱 안에서도 둥근체로 보이게 남기고, 굵은 제목은 합성 굵기로 떨어진다.
    #      (10MiB 상한에 맞추기 위한 조치 — 앱 화면은 네트워크가 막혀 CDN 글꼴은 뜨지 않는다.)
    fonts = list(re.finditer(r'data:font/woff2;base64,[A-Za-z0-9+/=]+', s))
    assert len(fonts) >= 3, '둥근 글씨체 base64 3종을 찾지 못했습니다(현재 %d)' % len(fonts)
    cdn = ['https://hangeul.pstatic.net/hangeul_static/webfont/NanumSquareRound/NanumSquareRoundB.woff2',
           'https://hangeul.pstatic.net/hangeul_static/webfont/NanumSquareRound/NanumSquareRoundEB.woff2']
    for m, u in zip(reversed(fonts[1:3]), reversed(cdn)):
        s = s[:m.start()] + u + s[m.end():]
    print('글꼴: 400 base64 유지 · 700·800 → CDN 주소 (%d bytes 절약)'
          % (sum(len(m.group(0)) for m in fonts[1:3]) - sum(len(u) for u in cdn)))

    # 2) 표지 이미지 base64 다시 압축 — 10MiB 상한에 맞을 때까지 폭·품질을 낮춘다.
    mc = re.search(r'(?m)^const COVERS=(\{.*?\});\n', s)
    assert mc, 'COVERS 를 찾지 못했습니다'
    covers = json.loads(mc.group(1))
    head, tail = s[:mc.start()], s[mc.end():]
    raw_before = sum(len(base64.b64decode(v.split(',', 1)[1])) for v in covers.values())
    raw_after = 0
    for (cw, cq) in [(w, q), (360, 55), (320, 52), (300, 50), (280, 48)]:
        new = {}
        raw_after = 0
        for k, v in covers.items():
            assert v.startswith('data:image/jpeg;base64,'), k
            b = base64.b64decode(v.split(',', 1)[1])
            im = Image.open(io.BytesIO(b)).convert('RGB')
            if im.width > cw:
                im = im.resize((cw, round(im.height * cw / im.width)), Image.LANCZOS)
            buf = io.BytesIO()
            im.save(buf, format='JPEG', quality=cq, optimize=True)
            nb = buf.getvalue()
            raw_after += len(nb)
            new[k] = 'data:image/jpeg;base64,' + base64.b64encode(nb).decode('ascii')
        cand = head + 'const COVERS=' + json.dumps(new, ensure_ascii=False, separators=(',', ':')) + ';\n' + tail
        if len(cand.encode()) <= LIMIT:
            s, w, q = cand, cw, cq
            break
    else:
        s = cand

    size = len(s.encode())
    os.makedirs(os.path.dirname(out), exist_ok=True)
    if size > LIMIT:
        raise SystemExit('미니앱 %s bytes — 10MiB(%s) 초과' % (format(size, ','), format(LIMIT, ',')))
    open(out, 'w', encoding='utf-8').write(s)
    print('표지 %d장 %.2fMB → %.2fMB (%dpx q%d)' % (len(covers), raw_before / 1048576, raw_after / 1048576, w, q))
    print('miniapp %s → %s bytes (%.2fMB) · 여유 %s bytes'
          % (format(before, ','), format(size, ','), size / 1048576, format(LIMIT - size, ',')))


if __name__ == '__main__':
    main()
