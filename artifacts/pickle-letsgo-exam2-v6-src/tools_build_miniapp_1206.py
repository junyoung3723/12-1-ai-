#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""피클 미니앱(c1c3c600-d1df-469b-8259-0d445997228d)용 HTML 빌드.

단일본(`exports/exam2-6subjects-v6.html`)에서 세 가지를 바꿔 10MiB 상한 안에 맞춘다.
  1) 표지 이미지 base64를 작은 WebP로 다시 압축 — 폰 화면(320~400px)에 맞춘다.
  2) v110 손필기 8장 base64를 화면 크기(560px)로 줄인다 — 앱은 네트워크가 막혀도 이 그림을 보여 준다.
  3) 둥근 글씨체 굵은 두 벌(700·800)은 네이버 CDN 주소로 바꾼다(앱에서는 합성 굵기로 표시).
  4) `window.INFO8_WEB`에 크롬 웹 주소를 넣는다 — 앱 화면은 네트워크가 막혀 3D 그림이 뜨지 않으므로
     인덱스 위에 "크롬 웹에서 1,904장 크게 보기" 안내를 띄운다(그림 로드 실패 시 한 줄 안내로 접힘).

그림 1,904장(54MB)은 넣지 않는다. `window.INFO8_IMG_BASE`(GitHub Pages 주소)가 그대로 남아
뷰어(웹 링크)에서는 그림이 뜨고, 앱 화면에서는 캡션과 카드 본문이 그대로 보인다.

사용: python3 tools_build_miniapp_1206.py [--out <path>] [--width 320] [--quality 55]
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
HW_MAX = 560


def block(s, name):
    m = re.search(r'(?m)^(?:const |window\.)%s=(\{.*?\});\n' % name, s)
    return m


def main():
    args = sys.argv
    out = args[args.index('--out') + 1] if '--out' in args else OUT
    q = int(args[args.index('--quality') + 1]) if '--quality' in args else 55
    w = int(args[args.index('--width') + 1]) if '--width' in args else 320

    s = open(SRC, encoding='utf-8').read()
    before = len(s.encode())

    # 0) 크롬 웹 링크 주입
    base_line = re.search(r'window\.INFO8_IMG_BASE="[^"]*";', s)
    assert base_line, 'INFO8_IMG_BASE 설정을 찾지 못했습니다'
    if 'window.INFO8_WEB=' not in s:
        s = (s[:base_line.end()] + '\nwindow.INFO8_WEB="%s";' % WEB + s[base_line.end():])

    # 1) 둥근 글씨체 base64 → CDN 주소 (10MiB 상한 — 앱은 네트워크가 막혀 시스템 글씨로 대체된다)
    fonts = list(re.finditer(r'(?<=url\()data:font/woff2;base64,[A-Za-z0-9+/=]+', s))
    assert len(fonts) >= 3, '둥근 글씨체 base64 3종을 찾지 못했습니다(현재 %d)' % len(fonts)
    cdn = 'https://hangeul.pstatic.net/hangeul_static/webfont/NanumSquareRound/NanumSquareRoundB.woff2'
    for m in reversed(fonts):
        s = s[:m.start()] + cdn + s[m.end():]

    # 2) 손필기 8장 — 폰 화면 크기로 줄인다
    mh = block(s, 'HW')
    hw_note = '손필기 없음'
    if mh:
        hw = json.loads(mh.group(1))
        b0 = sum(len(x.get('src', '')) for x in hw.get('items', []))
        a0 = 0
        for it in hw.get('items', []):
            src = it.get('src') or ''
            if not src.startswith('data:image/'):
                continue
            b = base64.b64decode(src.split(',', 1)[1])
            im = Image.open(io.BytesIO(b)).convert('RGB')
            if im.width > HW_MAX:
                im = im.resize((HW_MAX, round(im.height * HW_MAX / im.width)), Image.LANCZOS)
            buf = io.BytesIO()
            im.save(buf, format='WEBP', quality=60, method=6)
            nb = buf.getvalue()
            a0 += len(nb)
            it['src'] = 'data:image/webp;base64,' + base64.b64encode(nb).decode('ascii')
            it['bytes'] = len(nb)
        s = s[:mh.start()] + 'const HW=' + json.dumps(hw, ensure_ascii=False, separators=(',', ':')) + ';\n' + s[mh.end():]
        hw_note = '손필기 %d장 %.2fMB → %.2fMB (%dpx)' % (len(hw.get('items', [])), b0 / 1048576, a0 / 1048576, HW_MAX)

    # 3) 표지 — 필요한 만큼만 압축(WebP). 폭을 낮춰 가며 10MiB에 맞춘다.
    mc = block(s, 'COVERS')
    assert mc, 'COVERS 를 찾지 못했습니다'
    covers = json.loads(mc.group(1))
    head, tail = s[:mc.start()], s[mc.end():]
    raw_before = sum(len(base64.b64decode(v.split(',', 1)[1])) for v in covers.values())
    raw_after = 0
    used = (w, q)
    for (cw, cq) in [(w, q), (300, 54), (280, 52), (260, 50), (240, 48), (220, 45)]:
        new = {}
        raw_after = 0
        for k, v in covers.items():
            assert v.startswith('data:image/'), k
            b = base64.b64decode(v.split(',', 1)[1])
            im = Image.open(io.BytesIO(b)).convert('RGB')
            if im.width > cw:
                im = im.resize((cw, round(im.height * cw / im.width)), Image.LANCZOS)
            buf = io.BytesIO()
            im.save(buf, format='WEBP', quality=cq, method=6)
            nb = buf.getvalue()
            raw_after += len(nb)
            new[k] = 'data:image/webp;base64,' + base64.b64encode(nb).decode('ascii')
        cand = head + 'const COVERS=' + json.dumps(new, ensure_ascii=False, separators=(',', ':')) + ';\n' + tail
        used = (cw, cq)
        if len(cand.encode()) <= LIMIT:
            s = cand
            break
    else:
        s = cand

    size = len(s.encode())
    os.makedirs(os.path.dirname(out), exist_ok=True)
    if size > LIMIT:
        raise SystemExit('미니앱 %s bytes — 10MiB(%s) 초과 (표지 %dpx q%d)' %
                         (format(size, ','), format(LIMIT, ','), used[0], used[1]))
    open(out, 'w', encoding='utf-8').write(s)
    print('글꼴: base64 → CDN 주소(앱에서는 시스템 글씨로 대체)')
    print(hw_note)
    print('표지 %d장 %.2fMB → %.2fMB (%dpx q%d WebP)' % (len(covers), raw_before / 1048576, raw_after / 1048576, used[0], used[1]))
    print('miniapp %s → %s bytes (%.2fMB) · 여유 %s bytes'
          % (format(before, ','), format(size, ','), size / 1048576, format(LIMIT - size, ',')))


if __name__ == '__main__':
    main()
