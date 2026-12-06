#!/usr/bin/env python3
"""v7 배포용 분할 — 단일 HTML을 index.html + 데이터 청크(d1~d3.js)로 나눈다.

deed.page 는 요청 본문 4MB 상한이라 4.2MB 단일 파일이 413이 된다.
데이터 const 블록만 외부 스크립트로 옮겨 각 파일을 4MB 아래로 만든다.
(클래식 스크립트의 최상위 const 는 전역 렉시컬 환경을 공유하므로 뒤 스크립트에서 그대로 보인다.)

v96 — 그림 모드(IMG_MODE):
  split (기본) 그림 1,680장(53MB)을 복사하지 않는다. v6.js if8ImgUrl()이 회차별로
               deed.page 그림 사이트 3곳(exam2-img-1~3)에서 받으므로 배포본은 약 11MB.
               (deed.page 무료 한도 25MB/사이트 안)
  local        그림을 info8_img/로 복사하고 INFO8_IMG_BASE를 빈 값으로 바꿔 상대경로로 받는다.
               오프라인 검사·백업용(약 63MB — 무료 한도 초과, 올리지 않는다).

사용
  SPLIT_VER=20261206v96 OUT_DIR=/workspace/deploy/exam2_full/site python3 tools_split_deploy.py
  IMG_MODE=local OUT_DIR=/workspace/deploy/exam2_full/site_local python3 tools_split_deploy.py
출력: {index.html,d1.js...,covers/} 기본 경로 /workspace/deploy/exam2_full/site
"""
import os, re, sys, json, shutil, base64

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
SRC = os.path.join(REPO, 'artifacts', 'exam2-full-1019-1201-app.html')
OUT = os.environ.get('OUT_DIR') or '/workspace/deploy/exam2_full/site'
IMG_MODE = (os.environ.get('IMG_MODE') or 'split').strip().lower()
assert IMG_MODE in ('split', 'local'), 'IMG_MODE는 split 또는 local'
DEED_SITE_LIMIT = 25 * 1024 * 1024          # deed.page Free 사이트당 25MB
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
        assert len(cover_ids) >= 100, '표지 이미지 %d장 확인' % len(cover_ids)

    # v110 — 손필기 6장(단일본은 base64 data URI)도 정적 파일(hw/<id>.webp)로 빼서
    #   index/d*.js를 가볍게 한다. 단일본은 그대로 base64(오프라인에서도 보임)를 유지한다.
    mh = re.search(r'(?m)^const HW=(\{.*?\});\n', data)
    hw_items = []
    if mh:
        try:
            _hw = json.loads(mh.group(1))
        except Exception:
            _hw = {}
        hw_items = [_hw] if _hw.get('items') else []
        items = _hw.get('items') or []
        hw_dst = os.path.join(OUT, 'hw')
        os.makedirs(hw_dst, exist_ok=True)
        n_hw = 0
        for it in items:
            src = it.get('src') or ''
            m = re.match(r'data:image/(\w+);base64,(.+)$', src, re.S)
            if not m:
                continue
            ext = 'webp' if m.group(1) == 'webp' else m.group(1)
            rel = 'hw/%s.%s' % (it['id'], ext)
            with open(os.path.join(OUT, rel), 'wb') as fh:
                fh.write(base64.b64decode(m.group(2)))
            n_hw += 1
            it.pop('src', None)
            it['src'] = rel
            it['file'] = rel
        data = data[:mh.start()] + 'const HW=' + json.dumps(_hw, ensure_ascii=False, separators=(',', ':')) + ';\n' + data[mh.end():]
        print('hw', n_hw, '장 →', hw_dst)
    # v110 — 나노바나나 실사 그림 주소는 split 모드에서도 그대로 둔다(별도 사이트).
    if 'window.NB_IMG_BASE=' in data:
        assert 'exam2-nb-img' in data or 'window.NB_IMG_BASE=""' in data, 'NB_IMG_BASE 주소 확인'

    # v94 — 8단 3D 그림 1,680장(info8_img/)도 covers처럼 정적 폴더로 빼고,
    # 단일본이 쓰는 호스팅 주소(INFO8_IMG_BASE)를 빈 값으로 바꿔 상대경로로 받게 한다.
    # v96 — 그림을 복사하는 local 모드에서만 주소를 지운다. split 모드는 빌드본의
    #        INFO8_IMG_BASE(exam2-img-1) + INFO8_IMG_SPLIT(회차→1|2|3)을 그대로 쓴다.
    if IMG_MODE == 'local':
        mi = re.search(r'window\.INFO8_IMG_BASE="[^"]*";', data)
        if mi:
            data = data[:mi.start()] + 'window.INFO8_IMG_BASE="";' + data[mi.end():]
        else:
            print('WARN: INFO8_IMG_BASE 설정을 찾지 못했습니다 (상대경로 기본값으로 동작)')
    else:
        assert 'window.INFO8_IMG_SPLIT=' in data, 'INFO8_IMG_SPLIT 맵이 없습니다 — build_v6.py로 다시 빌드하세요'
        assert 'window.INFO8_IMG_BASE="https://exam2-img-1.deed.page/"' in data, 'INFO8_IMG_BASE가 그림 사이트가 아닙니다'
    # v103 — 배경은 기기에서 직접 그린다(사진 프레임·MP4 없음). 예전 배포본에서 남은 정적 파일은 지운다.
    for stale in ('bg_frames', 'study-scroll-video-12cuts.mp4'):
        p = os.path.join(OUT, stale)
        if os.path.isdir(p):
            shutil.rmtree(p, ignore_errors=True)
        elif os.path.exists(p):
            try:
                os.remove(p)
            except OSError:
                pass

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
        assert n == len(cover_ids), '표지 이미지 복사 %d장 확인' % len(cover_ids)
        cmap = {cid: 'covers/%s.jpg' % cid for cid in cover_ids}
        open(os.path.join(OUT, 'covers.js'), 'w', encoding='utf-8').write(
            '/* v78 표지 이미지 105장 — 분할본은 정적 파일 상대경로(총 %.1fMB) */\n' % (n * 0.016)
            + 'const COVERS=' + json.dumps(cmap, ensure_ascii=False, separators=(',', ':')) + ';\n')
        print('covers', n, '장 →', os.path.join(OUT, 'covers'))
    # v94/v96 — 8단 3D 그림 1,680장: local 모드만 복사한다.
    img_dst = os.path.join(OUT, 'info8_img')
    if IMG_MODE == 'local':
        img_src = os.path.join(ROOT, 'data', 'info8_img')
        shutil.rmtree(img_dst, ignore_errors=True)
        shutil.copytree(img_src, img_dst)
        n_img = len([f for f in os.listdir(img_dst) if f.lower().endswith('.jpg')])
        assert n_img == len(cover_ids) * 16, 'info8_img %d장 복사 확인(현재 %d장)' % (len(cover_ids) * 16, n_img)
        print('info8_img', n_img, '장 →', img_dst, '(local)')
    else:
        shutil.rmtree(img_dst, ignore_errors=True)   # 이전 local 산출물이 남지 않게
        print('info8_img 분산 모드 — 그림은 deed.page 3사이트에서 받음(복사 안 함)')
    # v103 — 배경 프레임·영상은 더 이상 배포하지 않는다(고해상도 3D 렌더로 교체).
    for stale in ('bg_frames', 'study-scroll-video-12cuts.mp4'):
        p = os.path.join(OUT, stale)
        if os.path.isdir(p):
            shutil.rmtree(p, ignore_errors=True)
        elif os.path.exists(p):
            os.remove(p)
    print('배경 — 실시간 렌더(사진 프레임·영상 없음)')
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
    # 표지 이미지까지 더한 실제 업로드 용량(폴더 전체)
    disk = 0
    for cur, _dirs, fs in os.walk(OUT):
        disk += sum(os.path.getsize(os.path.join(cur, x)) for x in fs)
    print('total', f'{tot:,}', 'bytes · 폴더 전체', f'{disk:,}', 'bytes (%.1fMB)' % (disk / 1048576))
    if IMG_MODE == 'split':
        assert disk < DEED_SITE_LIMIT, 'deed.page 무료 한도 25MB 초과: %.1fMB' % (disk / 1048576)
        print('deed.page 25MB 한도 OK — %.1fMB / 25MB' % (disk / 1048576))
    else:
        print('local 모드는 25MB를 넘습니다(업로드용 아님) — 검사·백업 전용')


if __name__ == '__main__':
    main()
