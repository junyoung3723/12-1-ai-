#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-05 · 10/08 6교시 생명과학 회차 라이브/로컬 검증.

확인 항목
  - #/lecture/h20261008p6bio 직접 진입 → 플레이어 열림, 제목·날짜·교시 표시
  - AI 해설 탭에 해설 본문, 학습앱 탭에 1:1 앱, 전사본 원문 탭에 끝 '화9' + 마스킹 확인
  - 코멘트 화면에 10/08 코멘트 9건
  - 콘솔 오류 0 · 페이지 예외 0 · 가로 넘침 0 (390×844 · 1280×900)
사용: python3 tools_verify_bio1008_1205.py [url|file]
"""
import json, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
T = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '..', 'exam2-full-1019-1201-app.html')
LOCAL = not T.startswith('http')
URL = T if not LOCAL else 'file://' + os.path.abspath(T)
OUT = os.path.join(ROOT, 'verify-bio1008-1205.json')
SHOT = '/workspace/downloads/공부앱_bio1008_확인.png'
LEC = 'h20261008p6bio'
res = {'target': URL}


def run(pw, w, h, tag, shot=False):
    b = pw.chromium.launch(args=['--no-sandbox'])
    c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, locale='ko-KR')
    p = c.new_page()
    errs, perrs = [], []
    p.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    p.on('pageerror', lambda e: perrs.append(str(e)))
    r = {'view': tag}
    base = URL.split('#')[0]
    p.goto(base + '#/lecture/' + LEC + '/ai', wait_until='load')
    p.wait_for_timeout(1200)

    r['hash'] = p.evaluate('location.hash')
    r['player_open'] = bool(p.query_selector('.sheet-in'))
    r['title'] = (p.query_selector('.sheet-in h2').inner_text() if p.query_selector('.sheet-in h2') else '')
    r['kicker'] = (p.query_selector('.sheet-in .kicker').inner_text() if p.query_selector('.sheet-in .kicker') else '')
    r['badge'] = (p.query_selector('.sheet-in .badge').inner_text() if p.query_selector('.sheet-in .badge') else '')
    r['ai_line'] = (p.query_selector('.ai-lead b').inner_text() if p.query_selector('.ai-lead b') else '')
    r['ai_paras'] = p.eval_on_selector_all('.ai-body p', 'n => n.length')
    r['overflow'] = p.evaluate('document.documentElement.scrollWidth - window.innerWidth')

    if shot:
        p.screenshot(path=SHOT, full_page=False)

    # 학습앱 탭 → 1:1 앱
    p.click('.tab[data-tab="app"]'); p.wait_for_timeout(700)
    r['own_app_label'] = (p.query_selector('.app-bar-t b').inner_text() if p.query_selector('.app-bar-t b') else '')
    r['app_buttons'] = p.eval_on_selector_all('.app-row [data-app]', 'n => n.length')
    fr = p.query_selector('#appHost iframe')
    r['app_iframe'] = bool(fr)
    if fr:
        fd = fr.content_frame()
        r['app_iframe_title'] = (fd.query_selector('title').inner_text() if fd.query_selector('title') else '')

    # 전사본 원문 탭
    p.click('.tab[data-tab="raw"]'); p.wait_for_timeout(500)
    raw = p.inner_text('#rawBody') if p.query_selector('#rawBody') else ''
    r['raw_chars'] = len(raw)
    r['raw_tail'] = raw.strip()[-24:]
    r['raw_masked'] = ('○○' in raw) and ('지우' not in raw) and ('혜정' not in raw)

    # 코멘트 화면
    p.goto(base + '#/comments', wait_until='load'); p.wait_for_timeout(900)
    r['comments_total'] = p.eval_on_selector_all('.cm-tile', 'n => n.length')
    r['comments_1008'] = p.evaluate("""() => Array.from(document.querySelectorAll('.cm-tile'))
        .filter(e => (e.querySelector('.cm-tile-foot span')||{}).textContent?.indexOf('항상성') >= 0).length""")
    # 회차 필터로 10/08 회차만 보기
    p.select_option('#cmLec', LEC) if p.query_selector('#cmLec') else None
    p.wait_for_timeout(600)
    r['comments_filtered'] = p.eval_on_selector_all('.cm-tile', 'n => n.length')
    r['comments_count_txt'] = (p.inner_text('#cmCount') if p.query_selector('#cmCount') else '')
    r['overflow_comments'] = p.evaluate('document.documentElement.scrollWidth - window.innerWidth')

    r['console_errors'] = errs
    r['page_errors'] = perrs
    b.close()
    return r


with sync_playwright() as pw:
    res['mobile'] = run(pw, 390, 844, '390x844', shot=True)
    res['desktop'] = run(pw, 1280, 900, '1280x900')

res['ok'] = all(not v['console_errors'] and not v['page_errors'] and v['overflow'] <= 0
                and v['overflow_comments'] <= 0 and v['player_open'] and v['raw_masked']
                and v['raw_tail'].endswith('화9') for v in (res['mobile'], res['desktop']))
json.dump(res, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps(res, ensure_ascii=False, indent=1))
print('OK' if res['ok'] else 'FAIL')
