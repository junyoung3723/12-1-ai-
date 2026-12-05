#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""PR #86 통합 검증 — 날짜·교시별 공식 시험범위 화면(v75).

사용: python3 tools_verify_pr86_scope_1205.py [url|file]
  · 데스크톱 1280×900 · 모바일 390×844
  · #/scope: 3일 · 6슬롯 · 과목 카드 8 · 응시 배지 6 · 미응시 배지 2 · 시간표 원문 표기 유지
  · 홈: 응시 6과목 문구 · 시험 스트립 링크 · D-2 카운터 / #/tasks 11건 / 스킨 7종 전환
  · 콘솔 오류 0 · 페이지 예외 0 · 가로 넘침 0
결과: verify-pr86-scope-1205.json, downloads/exam2_pr86_*.png
"""
import json, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
T = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '..', 'exam2-full-1019-1201-app.html')
T = T if T.startswith('http') else 'file://' + os.path.abspath(T)
TAG = os.environ.get('VERIFY_TAG', '')
OUT_JSON = os.path.join(ROOT, 'verify-pr86-scope-1205%s.json' % TAG)
DL = '/workspace/downloads'
SHOT_M = os.path.join(DL, 'exam2_pr86_scope_mobile%s.png' % TAG)
SHOT_D = os.path.join(DL, 'exam2_pr86_scope_desktop%s.png' % TAG)
SHOT_HOME_D = os.path.join(DL, 'exam2_pr86_home_desktop%s.png' % TAG)
SHOT_TASKS_D = os.path.join(DL, 'exam2_pr86_tasks_desktop%s.png' % TAG)

ROUTES = ['', '#/scope', '#/d3', '#/tasks', '#/courses', '#/mock', '#/cheat', '#/comments',
          '#/calendar', '#/apps', '#/data']

res = {'target': T, 'views': {}, 'console': [], 'pageerrors': [], 'routes': {}, 'shots': []}


def scope_counts(p):
    return p.evaluate('''() => {
      const q = (s) => Array.from(document.querySelectorAll(s));
      return {
        days: q('#app .scope-day').length,
        dayHeads: q('#app .scope-day-head h2').map(e => e.textContent.trim()),
        slots: q('#app .scope-slot').length,
        slotLabels: q('#app .scope-slot-head').map(e => e.textContent.replace(/\\s+/g, ' ').trim()),
        subjects: q('#app .scope-subject').length,
        subjectNames: q('#app .scope-subject h4').map(e => e.textContent.replace(/\\s+/g, ' ').trim()),
        examBadges: q('#app .scope-badge.on').length,
        refBadges: q('#app .scope-badge.ref').length,
        sources: q('#app .scope-links a').map(e => e.textContent.trim() + '|' + e.getAttribute('href')),
        notice: (q('#app .scope-notice')[0] || {}).textContent?.replace(/\\s+/g, ' ').trim() || null,
        disclaimer: (q('#app .scope-disclaimer')[0] || {}).textContent?.replace(/\\s+/g, ' ').trim() || null,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    }''')


def home_state(p):
    return p.evaluate('''() => {
      const strip = document.querySelector('#app .exam-strip');
      return {
        hash: location.hash,
        meta: Array.from(document.querySelectorAll('#app .brief-meta span')).map(e => e.textContent.trim()),
        strip: strip ? strip.textContent.replace(/\\s+/g, ' ').trim() : null,
        stripLinks: strip ? Array.from(strip.querySelectorAll('a')).map(a => a.textContent.trim() + '|' + a.getAttribute('href')) : [],
        scopeNote: (document.querySelector('#app .brief > p.small') || {}).textContent?.replace(/\\s+/g, ' ').trim() || null,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    }''')


def run_view(pw, w, h, tag, dpr):
    b = pw.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dpr, locale='ko-KR')
    p = ctx.new_page()
    errs, perrs = [], []
    p.on('console', lambda m: errs.append([tag, m.text[:200]]) if m.type == 'error' else None)
    p.on('pageerror', lambda e: perrs.append([tag, str(e)[:240]]))
    out = {}

    p.goto(T, wait_until='load')
    p.evaluate("() => localStorage.clear()")
    p.goto(T, wait_until='load')
    p.wait_for_timeout(900)
    out['home'] = home_state(p)
    if w >= 1200:
        p.screenshot(path=SHOT_HOME_D, full_page=False)
        res['shots'].append(SHOT_HOME_D)

    # 홈 '공식 시험범위' 버튼 클릭 → #/scope
    p.click('#app .brief-actions a[href="#/scope"]')
    p.wait_for_timeout(700)
    out['scope'] = scope_counts(p)
    out['scope']['hash'] = p.evaluate('location.hash')
    p.screenshot(path=SHOT_D if w >= 1200 else SHOT_M, full_page=False)
    res['shots'].append(SHOT_D if w >= 1200 else SHOT_M)

    # 경로별 콘솔·넘침 순회
    for r in ROUTES:
        p.goto(T + r, wait_until='load')
        p.wait_for_timeout(500)
        res['routes'].setdefault(r or '#/', {})[tag] = p.evaluate(
            '() => document.documentElement.scrollWidth - document.documentElement.clientWidth')

    # #/tasks 카드 수
    p.goto(T + '#/tasks', wait_until='load'); p.wait_for_timeout(700)
    out['tasks'] = p.evaluate("() => ({cards: document.querySelectorAll('#app .task, #app .tsk, #app article').length})")
    if w >= 1200:
        p.screenshot(path=SHOT_TASKS_D, full_page=False)
        res['shots'].append(SHOT_TASKS_D)

    # 스킨 7종 전환
    p.goto(T + '#/', wait_until='load'); p.wait_for_timeout(700)
    keys = p.evaluate("() => Array.from(document.querySelectorAll('[data-set-skin]')).map(b => b.getAttribute('data-set-skin'))")
    out['skins'] = {'options': keys, 'switched': {}}
    for k in keys:
        p.goto(T + '#/', wait_until='load'); p.wait_for_timeout(400)
        p.click('.skindd > summary'); p.wait_for_timeout(200)
        p.click('[data-set-skin="%s"]' % k); p.wait_for_timeout(350)
        p.click('a[href="#/scope"]'); p.wait_for_timeout(400)
        out['skins']['switched'][k] = p.evaluate('''() => ({
          skin: document.documentElement.getAttribute('data-skin'),
          scopeDays: document.querySelectorAll('#app .scope-day').length,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        })''')

    out['console'] = errs
    out['pageerrors'] = perrs
    res['console'] += errs
    res['pageerrors'] += perrs
    res['views'][tag] = out
    b.close()


with sync_playwright() as pw:
    run_view(pw, 1280, 900, 'desktop', 1)
    run_view(pw, 390, 844, 'mobile', 2)

res['ok'] = (not res['console'] and not res['pageerrors']
             and all(v == 0 for r in res['routes'].values() for v in r.values()))
json.dump(res, open(OUT_JSON, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps({k: res[k] for k in ('ok', 'console', 'pageerrors')}, ensure_ascii=False))
for tag, v in res['views'].items():
    print('---', tag)
    print('home.meta', v['home']['meta'])
    print('home.strip', v['home']['strip'])
    print('home.scopeNote', v['home']['scopeNote'])
    print('scope', json.dumps({k: v['scope'][k] for k in ('hash', 'days', 'slots', 'subjects', 'examBadges', 'refBadges', 'overflow')}, ensure_ascii=False))
    print('scope.subjectNames', v['scope']['subjectNames'])
    print('scope.slotLabels', v['scope']['slotLabels'])
    print('tasks', v['tasks'], 'skins', v['skins']['options'])
    print('overflow by route', {r: x[tag] for r, x in res['routes'].items()})
print('json', OUT_JSON)
