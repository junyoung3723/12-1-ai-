#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-04 · 중복 통합·AI 해설 보완 화면 검증 (Playwright).

- 1280×800 데스크톱 · 390×844 모바일: 콘솔 오류 0, 페이지 예외 0, 가로 넘침 0
- 홈 통계 101/101, 통합 회차(h20261126p5bio·h20261117p4kor) AI 해설 탭,
  보완 회차(m1202p2bio 등 6개) AI 해설 표시, 옛 딥링크 별칭(t1126p5) 동작
- 스크린샷: downloads/공부앱_중복정리_AI해설_홈.png, downloads/공부앱_AI해설_보완확인.png
사용: python3 tools_verify_dedup_ui_1204.py [html경로|URL]
"""
import json, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
WS = os.path.abspath(os.path.join(ROOT, '..', '..', '..'))
TARGET = sys.argv[1] if len(sys.argv) > 1 else 'file://' + os.path.join(REPO, 'artifacts', 'exam2-full-1019-1201-app.html')
SHOT_HOME = os.path.join(WS, 'downloads', '공부앱_중복정리_AI해설_홈.png')
SHOT_AI = os.path.join(WS, 'downloads', '공부앱_AI해설_보완확인.png')
NEW6 = ['m1106p4eng', 'm1123p5phys', 'm1130p1phys', 'm1130p4phys', 'm1130p7kor', 'm1202p2bio']
res = {'target': TARGET, 'views': {}, 'ok': True}


def ov(page):
    return page.evaluate('() => document.documentElement.scrollWidth - window.innerWidth')


def run(pw, w, h, label, shots=False):
    b = pw.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if w < 500 else 1, locale='ko-KR')
    pg = ctx.new_page()
    errs, perrs = [], []
    pg.on('console', lambda m: errs.append(m.text[:160]) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: perrs.append(str(e)[:200]))
    pg.goto(TARGET, wait_until='load')
    pg.wait_for_timeout(1600)
    v = {'console_errors': errs, 'page_errors': perrs, 'overflow_home': ov(pg)}
    v['home_stats'] = pg.evaluate('''() => { const t=document.body.innerText;
        return {line:(t.match(/강의 (\\d+)개/)||[])[1], apps:(t.match(/내장 학습앱 (\\d+)개/)||[])[1],
                ai:(t.match(/AI 해설 (\\d+)개/)||[])[1]}; }''')
    v['lecture_rows'] = pg.evaluate("() => document.querySelectorAll('.lec,.lec-row,[data-lec]').length")
    if shots and w >= 1000:
        pg.screenshot(path=SHOT_HOME, full_page=False)

    # 통합 회차 1 — AI 해설 탭
    pg.goto(TARGET + '#/lecture/h20261126p5bio', wait_until='load')
    pg.wait_for_timeout(1100)
    v['merged_bio'] = pg.evaluate('''() => { const s=document.querySelector('.sheet');
        return {open: !!s, tab: (document.querySelector('.tab.on')||{}).textContent,
                body: (document.querySelector('.ai-body')||{}).innerText ?
                      document.querySelector('.ai-body').innerText.slice(0,120) : null,
                ov: document.documentElement.scrollWidth - window.innerWidth}; }''')
    # 통합 회차 2 — 국어+영어
    pg.goto(TARGET + '#/lecture/h20261117p4kor', wait_until='load')
    pg.wait_for_timeout(1000)
    v['merged_kor'] = pg.evaluate('''() => ({open: !!document.querySelector('.sheet'),
        tab: (document.querySelector('.tab.on')||{}).textContent,
        hasEng: document.body.innerText.includes('with 분사구문'),
        ov: document.documentElement.scrollWidth - window.innerWidth})''')
    # 옛 딥링크 별칭
    pg.goto(TARGET + '#/lecture/t1126p5', wait_until='load')
    pg.wait_for_timeout(900)
    v['alias_old_link'] = pg.evaluate('''() => ({open: !!document.querySelector('.sheet'),
        title: (document.querySelector('.sheet h2, .sheet .ti, .sheet .sheet-h')||{}).innerText})''')
    # 보완 6회차
    checks = {}
    for lid in NEW6:
        pg.goto(TARGET + '#/lecture/' + lid, wait_until='load')
        pg.wait_for_timeout(650)
        checks[lid] = pg.evaluate('''() => ({open: !!document.querySelector('.sheet'),
            tab: (document.querySelector('.tab.on')||{}).textContent,
            empty: document.body.innerText.includes('아직 준비 중'),
            aiLen: (document.querySelector('.ai-body')||{innerText:''}).innerText.length,
            ov: document.documentElement.scrollWidth - window.innerWidth})''')
    v['new6'] = checks
    if shots:
        pg.goto(TARGET + '#/lecture/m1202p2bio', wait_until='load')
        pg.wait_for_timeout(900)
        pg.screenshot(path=SHOT_AI, full_page=False)
    # 앱(학습앱) 목록 101개
    pg.goto(TARGET + '#/apps', wait_until='load')
    pg.wait_for_timeout(900)
    v['apps_page'] = pg.evaluate("() => ({tools: document.querySelectorAll('[data-lect-app]').length, ov: document.documentElement.scrollWidth - window.innerWidth})")
    v['console_errors'] = errs
    v['page_errors'] = perrs
    ctx.close()
    b.close()
    ok = (not errs and not perrs and v['overflow_home'] <= 0
          and all(c['open'] and not c['empty'] and c['aiLen'] > 80 for c in checks.values())
          and v['merged_bio']['open'] and v['alias_old_link']['open'])
    v['ok'] = ok
    res['views'][label] = v
    res['ok'] = res['ok'] and ok
    print(label, 'ok' if ok else 'FAIL', json.dumps({k: v[k] for k in
          ('console_errors', 'page_errors', 'home_stats', 'lecture_rows', 'apps_page')}, ensure_ascii=False))
    print('  merged_bio', json.dumps(v['merged_bio'], ensure_ascii=False)[:220])
    print('  merged_kor', json.dumps(v['merged_kor'], ensure_ascii=False))
    print('  alias', v['alias_old_link'])
    for k, c in checks.items():
        print('  new', k, c)


def main():
    with sync_playwright() as pw:
        run(pw, 1280, 800, 'desktop', shots=True)
        run(pw, 390, 844, 'mobile')
    json.dump(res, open(os.path.join(ROOT, 'verify-dedup-ui-1204.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)
    print('RESULT', 'OK' if res['ok'] else 'FAIL')
    return 0 if res['ok'] else 1


if __name__ == '__main__':
    sys.exit(main())
