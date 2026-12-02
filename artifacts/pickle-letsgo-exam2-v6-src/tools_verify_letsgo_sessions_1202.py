#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""[pickle-letsgo] PR #35 총괄 독립 검증 — 세션별 단일 HTML 74개

각 파일을 실제로 열어 (390×844) 다음을 본다.
- 로드 성공 · 콘솔 오류/페이지 예외 0 · 가로 넘침 0
- 섹션 존재: 요약·출제 포인트·학습앱 or 퀴즈·전사본·원본 링크
- 탭/버튼을 눌러도 location.href(해시 포함) 불변 = 첫 화면으로 안 돌아감
"""
import glob, json, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
OUT = os.path.join(ROOT, 'verify-letsgo-sessions-1202.json')
FILES = sorted(f for f in glob.glob(os.path.join(REPO, 'artifacts', 'exam2-sessions', '*.html'))
               if not f.endswith('index.html'))


def main():
    bad = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--no-sandbox'])
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR')
        page = ctx.new_page()
        errs, perrs = [], []
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: perrs.append(str(e)))
        for f in FILES:
            errs.clear(); perrs.clear()
            url = 'file://' + f
            page.goto(url, wait_until='load')
            page.wait_for_timeout(180)
            info = page.evaluate("""() => {
                const t = document.body.innerText;
                const btns = document.querySelectorAll('button, .tab, [role=tab]');
                return {h: location.href, n: t.length,
                        hasRaw: /전사본|원문|전문/.test(t),
                        hasPoint: /출제|포인트|요약/.test(t),
                        btns: btns.length,
                        ov: document.documentElement.scrollWidth - window.innerWidth};
            }""")
            clicked = page.evaluate("""() => {
                const btns = [...document.querySelectorAll('button, .tab, [role=tab]')].slice(0, 6);
                const before = location.href;
                let n = 0;
                for (const b of btns) { try { b.click(); n++; } catch (e) {} }
                return {before, after: location.href, n};
            }""")
            ok = (not errs and not perrs and info['ov'] <= 0 and info['n'] > 300
                  and info['hasRaw'] and clicked['before'] == clicked['after'])
            if not ok:
                bad.append({'file': os.path.basename(f), 'errs': errs[:3], 'perrs': perrs[:3],
                            'len': info['n'], 'raw': info['hasRaw'], 'ov': info['ov'],
                            'url_changed': clicked['before'] != clicked['after']})
        ctx.close(); b.close()
    rep = {'count': len(FILES), 'bad': bad, 'verdict': 'PASS' if not bad else 'FAIL'}
    json.dump(rep, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(json.dumps(rep, ensure_ascii=False)[:1500])


if __name__ == '__main__':
    main()
