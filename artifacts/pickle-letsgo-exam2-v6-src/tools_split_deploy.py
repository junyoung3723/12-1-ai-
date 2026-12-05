#!/usr/bin/env python3
"""v7 배포용 분할 — 단일 HTML을 index.html + 데이터 청크(d1~d3.js)로 나눈다.

deed.page 는 요청 본문 4MB 상한이라 4.2MB 단일 파일이 413이 된다.
데이터 const 블록만 외부 스크립트로 옮겨 각 파일을 4MB 아래로 만든다.
(클래식 스크립트의 최상위 const 는 전역 렉시컬 환경을 공유하므로 뒤 스크립트에서 그대로 보인다.)

사용: python3 tools_split_deploy.py
출력: /workspace/deploy/exam2_full/site/{index.html,d1.js,d2.js,d3.js}
"""
import os, re, sys, json, shutil

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
SRC = os.path.join(REPO, 'artifacts', 'exam2-full-1019-1201-app.html')
OUT = os.environ.get('OUT_DIR') or '/workspace/deploy/exam2_full/site'
CHARS_PER_PART = int(os.environ.get('CHARS_PER_PART', '600000'))   # 한글 3바이트 기준 약 2.2MB
# 배포본 파일은 이름이 고정이라 deed.page CDN이 옛 사본을 캐시한다(s-maxage=86400).
# script 태그에 버전 쿼리를 붙여 매 배포마다 새 URL로 받게 한다.
import time
VER = os.environ.get('SPLIT_VER') or time.strftime('%Y%m%d%H%M')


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

    # v78 — 표지 이미지 105장은 base64 대신 정적 파일(covers/<id>.jpg)로 빼서 분할본을 가볍게 한다.
    # 단일본의 `const COVERS={"id":"data:image/jpeg;base64,..."}`를 상대경로 맵으로 바꿔 covers.js로 내보낸다.
    mc = re.search(r'(?m)^const COVERS=(\{.*?\});\n', data)
    cover_ids = []
    if mc:
        cover_ids = list(json.loads(mc.group(1)).keys())
        data = data[:mc.start()] + data[mc.end():]
        assert len(cover_ids) == 105, '표지 이미지 105장 확인(현재 %d)' % len(cover_ids)

    # const 문 경계에서 자른다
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
    # 빈 조각 정리
    parts = [p for p in parts if p.strip()]

    os.makedirs(OUT, exist_ok=True)
    # 표지 이미지 정적 파일 복사 + 상대경로 맵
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
        assert n == 105, '표지 이미지 복사 105장 확인'
        cmap = {cid: 'covers/%s.jpg' % cid for cid in cover_ids}
        open(os.path.join(OUT, 'covers.js'), 'w', encoding='utf-8').write(
            '/* v78 표지 이미지 105장 — 분할본은 정적 파일 상대경로(총 %.1fMB) */\n' % (n * 0.016)
            + 'const COVERS=' + json.dumps(cmap, ensure_ascii=False, separators=(',', ':')) + ';\n')
        print('covers', n, '장 →', os.path.join(OUT, 'covers'))
    # 설명 그림 400장(PR #108) — 단일본 기준 상대경로를 분할본 기준 'infoimg/'로 바꾸고 img 폴더를 복사한다.
    iimg_src = os.path.join(REPO, 'artifacts', 'pickle-letsgo-infographics-2026-12-05', 'img')
    iimg_dst = os.path.join(OUT, 'infoimg')
    shutil.rmtree(iimg_dst, ignore_errors=True)
    nimg = 0
    if os.path.isdir(iimg_src):
        shutil.copytree(iimg_src, iimg_dst, ignore=shutil.ignore_patterns('*.json'))
        nimg = sum(len([f for f in fs if f.endswith('.webp')]) for _, _, fs in os.walk(iimg_dst))
        assert nimg == 400, '설명 그림 400장 복사 확인(현재 %d)' % nimg
        parts = [p.replace('"base":"pickle-letsgo-infographics-2026-12-05/img/"', '"base":"infoimg/"')
                  .replace('"fallback":"../artifacts/pickle-letsgo-infographics-2026-12-05/img/"', '"fallback":"infoimg/"') for p in parts]
        assert any('"base":"infoimg/"' in p for p in parts), 'INFOIMG base 치환 확인'
        print('infoimg', nimg, '장 →', iimg_dst)
    names = ['d%d.js' % (n + 1) for n in range(len(parts))]
    for name, body in zip(names, parts):
        open(os.path.join(OUT, name), 'w', encoding='utf-8').write(body)
    tags = ''.join('<script src="%s?v=%s"></script>\n' % (n, VER) for n in names)
    if cover_ids:
        tags = '<script src="covers.js?v=%s"></script>\n' % VER + tags
    html = head + tags + '<script>\n' + app + '\n</script>\n</body>\n</html>\n'
    open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(html)

    print('parts', [(n, len(p), len(p.encode())) for n, p in zip(names, parts)])
    tot = 0
    for f in ['index.html'] + names:
        b = os.path.getsize(os.path.join(OUT, f))
        tot += b
        print(f, f'{b:,} bytes', 'OK' if b < 4194304 else 'TOO BIG')
    print('total', f'{tot:,}', 'bytes')


if __name__ == '__main__':
    main()
