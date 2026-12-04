#!/usr/bin/env python3
"""v7 배포용 분할 — 단일 HTML을 index.html + 데이터 청크(d1~d3.js)로 나눈다.

deed.page 는 요청 본문 4MB 상한이라 4.2MB 단일 파일이 413이 된다.
데이터 const 블록만 외부 스크립트로 옮겨 각 파일을 4MB 아래로 만든다.
(클래식 스크립트의 최상위 const 는 전역 렉시컬 환경을 공유하므로 뒤 스크립트에서 그대로 보인다.)

사용: python3 tools_split_deploy.py
출력: /workspace/deploy/exam2_full/site/{index.html,d1.js,d2.js,d3.js,…,sw.js}
"""
import os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
SRC = os.path.join(REPO, 'artifacts', 'exam2-full-1019-1201-app.html')
OUT = '/workspace/deploy/exam2_full/site'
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
    names = ['d%d.js' % (n + 1) for n in range(len(parts))]
    for name, body in zip(names, parts):
        open(os.path.join(OUT, name), 'w', encoding='utf-8').write(body)
    tags = ''.join('<script src="%s?v=%s"></script>\n' % (n, VER) for n in names)
    html = head + tags + '<script>\n' + app + '\n</script>\n</body>\n</html>\n'
    open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(html)
    # v65: 오프라인 저장용 서비스 워커(같은 사이트 파일만 캐시). 캐시 이름에 배포 버전을 넣어 새 배포 때 옛 캐시를 비운다.
    sw = os.path.join(ROOT, 'src', 'sw.js')
    if os.path.exists(sw):
        open(os.path.join(OUT, 'sw.js'), 'w', encoding='utf-8').write(open(sw, encoding='utf-8').read().replace('__VER__', VER))
        names = names + ['sw.js']

    print('parts', [(n, len(p), len(p.encode())) for n, p in zip(names, parts)])
    tot = 0
    for f in ['index.html'] + names:
        b = os.path.getsize(os.path.join(OUT, f))
        tot += b
        print(f, f'{b:,} bytes', 'OK' if b < 4194304 else 'TOO BIG')
    print('total', f'{tot:,}', 'bytes')


if __name__ == '__main__':
    main()
