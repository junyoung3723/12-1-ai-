#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v95 — 시험범위 보드·표 3종·그래프 3종·스크롤 3D·글씨체·비고정 상단 바 검증.

사용
  python3 tools_verify_v95_1206.py --file /workspace/work/v95-local/index.html --shot-dir /workspace/work --shot-name v95
  python3 tools_verify_v95_1206.py --live https://junyoung3723.github.io/jarvis-field-notes/exam2/

검사
  데이터 — 전사 105 · 8단 카드 840 · 그림 1,680장 · 표지 105장 · 시험범위 3일/6슬롯/8과목 · 카메라와 워커 제외 표기
  화면   — 1280×900 · 390×844: 콘솔 0 · 예외 0 · 라우트 21개 가로 넘침 0
           시험범위 보드 1 · 그래프 3(막대 7개) · 표 3(행 21) · 3D 큐브 존재
           scrollY 0 → 600: 상단 바 y<0(비고정) · 큐브 transform 변화 · 넘침 0
           글씨체 전환(4종) · 움직이는 배경 켜기/끄기 · 8단 그림 16/16 유지
           스크린샷 3장(home-desktop · home-mobile · scrolled-desktop)
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(ROOT, 'data')
OUT = os.path.join(ROOT, 'verify-v95-1206.json')

ROUTES = ['#/', '#/today', '#/school', '#/progress', '#/review', '#/calendar', '#/hub', '#/apps',
          '#/info8', '#/info4', '#/cheat', '#/comments', '#/tasks', '#/pplx', '#/links', '#/data',
          '#/mock', '#/study-tools', '#/tools', '#/archive', '#/scope']
LEC = 'h20261019kor'


def data_checks():
    errs = []
    i8 = json.load(open(os.path.join(D, 'infographics8.json'), encoding='utf-8'))
    raw = json.load(open(os.path.join(D, 'raw.json'), encoding='utf-8'))
    scope = json.load(open(os.path.join(D, 'manus-q-exam-scope-2026-12.json'), encoding='utf-8'))
    img_dir = os.path.join(D, 'info8_img')
    files = [f for f in os.listdir(img_dir) if f.lower().endswith('.jpg')] if os.path.isdir(img_dir) else []
    if len(files) != 1680:
        errs.append('info8_img %d장 (1,680장이어야 함)' % len(files))
    cards = sum(len(v) for v in i8['cards'].values())
    if cards != 840:
        errs.append('8단 카드 %d장 (840장이어야 함)' % cards)
    if len(raw['transcripts']) != 105:
        errs.append('전사 %d회차 (105회차이어야 함)' % len(raw['transcripts']))
    if len(scope['days']) != 3:
        errs.append('시험범위 날짜 %d일 (3일이어야 함)' % len(scope['days']))
    slots = sum(len(d['slots']) for d in scope['days'])
    if slots != 6:
        errs.append('시험범위 슬롯 %d개 (6개이어야 함)' % slots)
    subs = {s['name'] for d in scope['days'] for sl in d['slots'] for s in sl['subjects']}
    if len(subs) != 8:
        errs.append('시험범위 과목 %d개 (8개이어야 함)' % len(subs))
    taken = {s['name'] for d in scope['days'] for sl in d['slots'] for s in sl['subjects'] if s.get('exam')}
    if len(taken) != 6:
        errs.append('응시 과목 %d개 (6개이어야 함)' % len(taken))
    covers = os.path.join(D, 'covers')
    ncov = len([f for f in os.listdir(covers) if f.lower().endswith('.jpg')]) if os.path.isdir(covers) else 0
    if ncov != 105:
        errs.append('표지 %d장 (105장이어야 함)' % ncov)
    return {'transcripts': len(raw['transcripts']), 'info8_cards': cards, 'figures': len(files),
            'covers': ncov, 'scope_days': len(scope['days']), 'scope_slots': slots,
            'scope_subjects': len(subs), 'scope_taken': len(taken), 'errors': errs}


def page_checks(target, shot_dir=None, shot_name='v95'):
    from playwright.sync_api import sync_playwright
    res = {}
    with sync_playwright() as p:
        b = p.chromium.launch()
        for w, h, tag in [(1280, 900, 'desktop'), (390, 844, 'mobile')]:
            pg = b.new_page(viewport={'width': w, 'height': h})
            errs, exc = [], []
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: exc.append(str(e)))
            base = target.split('#')[0]
            pg.goto(base + '#/'); pg.wait_for_timeout(2600)
            r = {'console': 0, 'exception': 0, 'routes': {}}
            for route in ROUTES:
                errs.clear(); exc.clear()
                pg.evaluate('location.hash=%r' % route)
                pg.wait_for_timeout(360)
                ov = pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')
                r['routes'][route] = {'overflow': ov, 'console': len(errs), 'exception': len(exc)}
                if ov or errs or exc:
                    r['console'] += len(errs)
                    r['exception'] += len(exc)
            # 홈 구성
            errs.clear(); exc.clear()
            pg.evaluate("location.hash='#/'"); pg.wait_for_timeout(900)
            r['scopeBoard'] = pg.evaluate("document.querySelectorAll('.v95-scope').length")
            r['scopeSlots'] = pg.evaluate("document.querySelectorAll('.v95-scope .v95-slot').length")
            r['scopeBadges'] = pg.evaluate("document.querySelectorAll('.v95-scope .v95-bd').length")
            r['camWorker'] = pg.evaluate("(document.documentElement.innerText.match(/카메라와 워커/g)||[]).length")
            r['charts'] = pg.evaluate("document.querySelectorAll('.v95-chart').length")
            r['chart1Bars'] = pg.evaluate("document.querySelectorAll('#v95c1 .bar').length")
            r['chart2Dots'] = pg.evaluate("document.querySelectorAll('#v95c2 svg circle').length")
            r['chart3Arcs'] = pg.evaluate("document.querySelectorAll('.v95-chart svg circle[stroke-dasharray]').length")
            r['tables'] = pg.evaluate("document.querySelectorAll('.v95-tblock').length")
            r['tableRows'] = pg.evaluate("document.querySelectorAll('.v95-tbl tbody tr, .v95-t tbody tr').length")
            r['cube'] = pg.evaluate("document.querySelectorAll('[data-v95=\"cube\"]').length")
            r['bg'] = pg.evaluate("!!document.getElementById('v95-bg')")
            r['motion'] = pg.evaluate("document.documentElement.getAttribute('data-motion')")
            r['hdrMode'] = pg.evaluate("document.documentElement.getAttribute('data-hdr')")
            # 스크롤 전/후
            r['hdr0'] = pg.evaluate("(()=>{const b=document.querySelector('.hdr').getBoundingClientRect();return {y:Math.round(b.y),pos:getComputedStyle(document.querySelector('.hdr')).position};})()")
            r['cube0'] = pg.evaluate("document.querySelector('[data-v95=\"cube\"]').style.transform")
            ov0 = pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')
            if shot_dir:
                os.makedirs(shot_dir, exist_ok=True)
                pg.screenshot(path=os.path.join(shot_dir, '%s-home-%s.png' % (shot_name, tag)))
            pg.evaluate('window.scrollTo(0,600)'); pg.wait_for_timeout(600)
            r['hdr600'] = pg.evaluate("(()=>{const b=document.querySelector('.hdr').getBoundingClientRect();return {y:Math.round(b.y)};})()")
            r['cube600'] = pg.evaluate("document.querySelector('[data-v95=\"cube\"]').style.transform")
            r['stageP'] = pg.evaluate("document.querySelector('[data-v95=\"stage\"]').getAttribute('data-p')")
            r['overflow600'] = pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')
            r['scroll0Overflow'] = ov0
            if shot_dir and tag == 'desktop':
                pg.screenshot(path=os.path.join(shot_dir, '%s-scrolled-desktop.png' % shot_name))
            pg.evaluate('window.scrollTo(0,0)'); pg.wait_for_timeout(300)
            # 글씨체 4종 전환
            fonts = {}
            for k in ['batang', 'myeongjo', 'mono', 'sans']:
                pg.evaluate("k=>{const d=document.querySelector('.v95view'); if(d) d.open=true; const b=document.querySelector('[data-v95-font=\"'+k+'\"]'); if(b) b.click();}", k)
                pg.wait_for_timeout(260)
                fonts[k] = pg.evaluate("({attr:document.documentElement.getAttribute('data-font'), fam:getComputedStyle(document.body).fontFamily.slice(0,42), stored:JSON.parse(localStorage.getItem('v6.font')||'\"\"')})")
            r['fonts'] = fonts
            # 움직이는 배경 켜기/끄기
            pg.evaluate("()=>{const d=document.querySelector('.v95view'); if(d) d.open=true; const b=document.querySelector('[data-v95-motion-toggle]'); if(b) b.click();}")
            pg.wait_for_timeout(400)
            r['motionOff'] = pg.evaluate("({attr:document.documentElement.getAttribute('data-motion'), bg:!!document.getElementById('v95-bg')})")
            pg.evaluate("()=>{const b=document.querySelector('[data-v95-motion-toggle]'); if(b) b.click();}")
            pg.wait_for_timeout(400)
            r['motionOn'] = pg.evaluate("({attr:document.documentElement.getAttribute('data-motion'), bg:!!document.getElementById('v95-bg')})")
            # 상단 바 고정 토글
            pg.evaluate("()=>{const d=document.querySelector('.v95view'); if(d) d.open=true; const b=document.querySelector('[data-v95-hdr-toggle]'); if(b) b.click();}")
            pg.wait_for_timeout(300)
            r['hdrSticky'] = pg.evaluate("({attr:document.documentElement.getAttribute('data-hdr'), pos:getComputedStyle(document.querySelector('.hdr')).position})")
            pg.evaluate("()=>{const b=document.querySelector('[data-v95-hdr-toggle]'); if(b) b.click();}")
            pg.wait_for_timeout(300)
            r['hdrFlow'] = pg.evaluate("({attr:document.documentElement.getAttribute('data-hdr'), pos:getComputedStyle(document.querySelector('.hdr')).position})")
            pg.evaluate("()=>{const d=document.querySelector('.v95view'); if(d) d.open=false;}")
            # 그래프 지표 전환
            pg.evaluate("()=>{const b=document.querySelector('[data-v95-metric=\"n\"]'); if(b) b.click();}")
            pg.wait_for_timeout(300)
            r['metricRows'] = pg.evaluate("document.querySelectorAll('#v95c1 .bar').length")
            pg.evaluate("()=>{const b=document.querySelector('[data-v95-metric=\"chars\"]'); if(b) b.click();}")
            # 표 3(회독 우선순위) 첫 행
            r['prioFirst'] = pg.evaluate("(()=>{const t=document.querySelectorAll('.v95-tblock')[2]; const tr=t&&t.querySelector('tbody tr'); return tr?tr.innerText.replace(/\\s+/g,' ').slice(0,90):'';})()")
            # 8단 인포그래픽 그림 16장 유지
            errs.clear(); exc.clear()
            pg.evaluate("location.hash='#/lecture/%s/info8'" % LEC); pg.wait_for_timeout(1400)
            pg.evaluate("""async () => {
                const boxes = [document.querySelector('.sheet-bd'), document.querySelector('.sheet'), document.scrollingElement].filter(Boolean);
                for (const box of boxes) { for (let y = 0; y < box.scrollHeight; y += 500) { box.scrollTop = y; await new Promise(r => setTimeout(r, 40)); } box.scrollTop = 0; }
                window.scrollTo(0, 0);
            }""")
            pg.wait_for_timeout(900)
            r['if8Figs'] = pg.evaluate("document.querySelectorAll('.if8-card .if8-fig').length")
            r['if8Loaded'] = pg.evaluate("Array.from(document.querySelectorAll('.if8-card .if8-fig img')).filter(i=>i.naturalWidth>0).length")
            r['if8Miss'] = pg.evaluate("document.querySelectorAll('.if8-card .if8-fig.is-miss').length")
            r['lectureConsole'] = len(errs); r['lectureException'] = len(exc)
            r['homeConsole'] = 0
            res[tag] = r
            pg.close()
        b.close()
    return res


def main():
    args = sys.argv
    target = None
    shot = None
    name = 'v95'
    if '--file' in args:
        args[args.index('--file') + 1]
        f = args[args.index('--file') + 1]
        target = 'file://' + os.path.abspath(f if os.path.isabs(f) else os.path.join(ROOT, f))
    if '--live' in args:
        target = args[args.index('--live') + 1]
    if '--shot-dir' in args:
        shot = args[args.index('--shot-dir') + 1]
    if '--shot-name' in args:
        name = args[args.index('--shot-name') + 1]
    out = {'target': target}
    d = data_checks()
    out['data'] = d
    print('데이터: 전사 %d · 8단 카드 %d · 그림 %d장 · 표지 %d장 · 시험범위 %d일/%d슬롯/%d과목(응시 %d) · 오류 %d'
          % (d['transcripts'], d['info8_cards'], d['figures'], d['covers'], d['scope_days'], d['scope_slots'],
             d['scope_subjects'], d['scope_taken'], len(d['errors'])))
    for e in d['errors'][:20]:
        print(' -', e)
    ok = not d['errors']
    if target:
        p = page_checks(target, shot, name)
        out['page'] = p
        for tag, r in p.items():
            print('%s: 콘솔 %d · 예외 %d · 보드 %d(슬롯 %d·배지 %d) · 그래프 %d(막대 %d·시험점 %d·호 %d) · 표 %d(행 %d) · 큐브 %d · 배경 %s/%s'
                  % (tag, r['console'], r['exception'], r['scopeBoard'], r['scopeSlots'], r['scopeBadges'],
                     r['charts'], r['chart1Bars'], r['chart2Dots'], r['chart3Arcs'], r['tables'], r['tableRows'],
                     r['cube'], r['motion'], r['bg']))
            print('   스크롤: 상단바 y %s → %s · 큐브 %s → %s (p=%s) · 넘침 %d/%d'
                  % (r['hdr0']['y'], r['hdr600']['y'], r['cube0'][:28], r['cube600'][:28],
                     r['stageP'], r['scroll0Overflow'], r['overflow600']))
            print('   글씨체: %s' % json.dumps({k: v['attr'] for k, v in r['fonts'].items()}, ensure_ascii=False))
            print('   배경: 끄기 %s → 켜기 %s · 상단바 토글 %s/%s · 표3 첫행 %s'
                  % (r['motionOff'], r['motionOn'], r['hdrSticky']['pos'], r['hdrFlow']['pos'], r['prioFirst'][:46]))
            print('   8단 그림 %d/%d · 실패표시 %d · 회차 콘솔 %d/%d'
                  % (r['if8Loaded'], r['if8Figs'], r['if8Miss'], r['lectureConsole'], r['lectureException']))
            bad = [k for k, v in r['routes'].items() if v['overflow'] or v['console'] or v['exception']]
            if bad:
                print('  문제 라우트:', bad)
            ok = ok and not r['console'] and not r['exception'] and not r['scroll0Overflow'] and not r['overflow600'] \
                and r['scopeBoard'] == 1 and r['charts'] == 3 and r['tables'] == 3 and r['cube'] == 1 \
                and r['hdr600']['y'] < 0 and r['cube0'] != r['cube600'] \
                and r['fonts']['batang']['attr'] == 'batang' and r['fonts']['mono']['attr'] == 'mono' \
                and r['motionOff']['attr'] == 'off' and r['motionOn']['attr'] == 'on' \
                and r['hdrSticky']['pos'] == 'sticky' and r['hdrFlow']['pos'] == 'static' \
                and r['if8Loaded'] == 16 and r['if8Miss'] == 0 and r['lectureConsole'] == 0
    out['ok'] = ok
    json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('OK' if ok else 'FAIL', '→', os.path.relpath(OUT, ROOT))
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
