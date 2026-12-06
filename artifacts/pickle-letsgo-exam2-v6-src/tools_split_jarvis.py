#!/usr/bin/env python3
"""jarvis-field-notes/exam2 배포용 분할 — 단일 HTML을 index.html + 데이터 청크로 나눈다.

deed.page 분할본(tools_split_deploy.py)과 같은 구조를 GitHub Pages에도 만든다.
표지 이미지 105장은 base64 대신 정적 파일(covers/<id>.jpg) + covers.js 상대경로 맵으로 뺀다.

사용:
  python3 tools_split_jarvis.py                       # /workspace/work/jarvis-field-notes/exam2
  python3 tools_split_jarvis.py --out <dir> --ver v83
"""
import json
import os
import re
import shutil
import sys
import time

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
SRC = os.path.join(REPO, 'artifacts', 'exam2-full-1019-1201-app.html')
OUT = '/workspace/work/jarvis-field-notes/exam2'
CHARS_PER_PART = int(os.environ.get('CHARS_PER_PART', '700000'))

args = sys.argv[1:]
VER = os.environ.get('SPLIT_VER') or time.strftime('%Y%m%d%H%M')
for i, a in enumerate(args):
    if a == '--out':
        OUT = args[i + 1]
    elif a == '--ver':
        VER = args[i + 1]


def main():
    s = open(SRC, encoding='utf-8').read()
    i = s.find('<script>')
    k = s.find('/* =========================================================================\n   v6 —', i)
    if i < 0 or k < 0:
        raise SystemExit('구조를 찾지 못했습니다')
    head, data, app = s[:i], s[i + len('<script>\n'):k], s[k:]
    app = app.replace('</script>\n</body>', '').rstrip()
    if app.endswith('</html>'):
        app = app[:-7].rstrip()

    # v78 — 표지 이미지 105장은 정적 파일로
    mc = re.search(r'(?m)^const COVERS=(\{.*?\});\n', data)
    cover_ids = []
    if mc:
        cover_ids = list(json.loads(mc.group(1)).keys())
        data = data[:mc.start()] + data[mc.end():]
        assert len(cover_ids) >= 100, '표지 이미지 수 확인(현재 %d)' % len(cover_ids)

    # v94 — 8단 3D 그림 1,680장(info8_img/)을 정적 폴더로 두고, 호스팅 주소 대신 상대경로를 쓰게 한다.
    mi = re.search(r'window\.INFO8_IMG_BASE="[^"]*";', data)
    if mi:
        data = data[:mi.start()] + 'window.INFO8_IMG_BASE="";' + data[mi.end():]
    else:
        print('WARN: INFO8_IMG_BASE 설정을 찾지 못했습니다 (상대경로 기본값으로 동작)')
    # v101 — 새 회차(r101) 8단 그림은 이 사이트의 같은 폴더(info8_img/)에서 상대경로로 받는다.
    # v110 — 12/07 신규 7회차 112장도 같다.
    mo = re.search(r'window\.INFO8_IMG_OVERRIDE=\{[^}]*\};', data)
    NEW_IDS = ('h20261013p4bio', 'uxengdespite', 'uxengcolloc', 'uxbiosupply', 'uxbioorgans',
               'uxphys12', 'uxpolgrass', 'uxpolelect')
    if mo:
        data = data[:mo.start()] + 'window.INFO8_IMG_OVERRIDE=' + json.dumps(
            {k: '' for k in NEW_IDS}, ensure_ascii=False, separators=(',', ':')) + ';' + data[mo.end():]
    else:
        print('WARN: INFO8_IMG_OVERRIDE 설정을 찾지 못했습니다 (기본 주소로 동작)')
    # v97 — 스크롤 배경 120프레임·12초 영상을 같은 폴더의 정적 파일로 받게 한다.
    mbg = re.search(r'window\.BG_FRAME_BASE="[^"]*";', data)
    if mbg:
        data = data[:mbg.start()] + 'window.BG_FRAME_BASE="bg_frames/";' + data[mbg.end():]
    else:
        print('WARN: BG_FRAME_BASE 설정을 찾지 못했습니다 (상대경로 기본값으로 동작)')
    mvd = re.search(r'window\.BG_VIDEO_URL="[^"]*";', data)
    if mvd:
        data = data[:mvd.start()] + 'window.BG_VIDEO_URL="study-scroll-video-12cuts.mp4";' + data[mvd.end():]
    else:
        print('WARN: BG_VIDEO_URL 설정을 찾지 못했습니다 (상대경로 기본값으로 동작)')

    parts, cur, pos = [], '', 0
    for m in re.finditer(r'(?m)^const [A-Z0-9_]+=', data):
        start = m.start()
        if start > pos:
            cur += data[pos:start]
            pos = start
        if len(cur) >= CHARS_PER_PART:
            parts.append(cur)
            cur = ''
    cur += data[pos:]
    parts.append(cur)
    parts = [p for p in parts if p.strip()]

    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        if re.match(r'^d\d+\.js$', f):
            os.remove(os.path.join(OUT, f))

    if cover_ids:
        cov_src = os.path.join(ROOT, 'data', 'covers')
        cov_dst = os.path.join(OUT, 'covers')
        shutil.rmtree(cov_dst, ignore_errors=True)
        os.makedirs(cov_dst, exist_ok=True)
        n = 0
        for cid in cover_ids:
            p = os.path.join(cov_src, cid + '.jpg')
            assert os.path.exists(p), '표지 이미지 없음: ' + p
            shutil.copyfile(p, os.path.join(cov_dst, cid + '.jpg'))
            n += 1
        assert n == len(cover_ids), '표지 이미지 복사 수 확인(%d/%d)' % (n, len(cover_ids))
        cmap = {cid: 'covers/%s.jpg' % cid for cid in cover_ids}
        open(os.path.join(OUT, 'covers.js'), 'w', encoding='utf-8').write(
            '/* v110 표지 이미지 %d장 — 분할본은 정적 파일 상대경로 */\n' % len(cover_ids)
            + 'const COVERS=' + json.dumps(cmap, ensure_ascii=False, separators=(',', ':')) + ';\n')
        print('covers', n, '장 →', cov_dst)
    # v94 — 8단 3D 그림 1,680장 복사
    img_src = os.path.join(ROOT, 'data', 'info8_img')
    img_dst = os.path.join(OUT, 'info8_img')
    shutil.rmtree(img_dst, ignore_errors=True)
    shutil.copytree(img_src, img_dst)
    n_img = len([f for f in os.listdir(img_dst) if f.lower().endswith('.jpg')])
    assert n_img == 1904, 'info8_img 1,904장 복사 확인(현재 %d장)' % n_img
    print('info8_img', n_img, '장 →', img_dst)
    # v97 — 스크롤 배경 120프레임 + 12초 영상
    bg_src = os.path.join(ROOT, 'assets', 'bg_frames')
    bg_dst = os.path.join(OUT, 'bg_frames')
    shutil.rmtree(bg_dst, ignore_errors=True)
    shutil.copytree(bg_src, bg_dst)
    n_bg = len([f for f in os.listdir(bg_dst) if f.lower().endswith('.jpg')])
    assert n_bg == 120, 'bg_frames 120장 복사 확인(현재 %d장)' % n_bg
    shutil.copyfile(os.path.join(ROOT, 'assets', 'study-scroll-video-12cuts.mp4'),
                    os.path.join(OUT, 'study-scroll-video-12cuts.mp4'))
    print('bg_frames', n_bg, '장 →', bg_dst)

    names = ['d%d.js' % (n + 1) for n in range(len(parts))]
    for name, body in zip(names, parts):
        open(os.path.join(OUT, name), 'w', encoding='utf-8').write(body)
    tags = ''.join('<script src="%s?v=%s"></script>\n' % (n, VER) for n in names)
    if cover_ids:
        tags = '<script src="covers.js?v=%s"></script>\n' % VER + tags
    html = head + tags + '<script>\n' + app + '\n</script>\n</body>\n</html>\n'
    open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(html)

    print('out', OUT, 'ver', VER, 'parts', len(parts))
    for f in ['index.html'] + names:
        print(' ', f, '{:,}'.format(os.path.getsize(os.path.join(OUT, f))), 'bytes')


if __name__ == '__main__':
    main()
