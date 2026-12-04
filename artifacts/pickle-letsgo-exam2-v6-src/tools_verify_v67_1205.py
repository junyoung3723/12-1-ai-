#!/usr/bin/env python3
"""v67 기능 스모크 테스트 (headless chromium, pickle-letsgo 2026-12-05) — main v70(FOLIO·skin3) 병합 후 + 학습 도구 50(#/study-tools).
usage: python3 tools_verify_v67_1205.py ../exam2-full-1019-1201-app.html /tmp/v67-smoke.json [스크린샷 폴더]"""
import json, os, sys
from playwright.sync_api import sync_playwright

src = os.path.abspath(sys.argv[1]); out = sys.argv[2]; shots = sys.argv[3] if len(sys.argv) > 3 else None
FAKE = "(()=>{const T=new Date('%s').getTime();const D=Date;const off=T-D.now();class FD extends D{constructor(...a){if(a.length)super(...a);else super(D.now()+off);} static now(){return D.now()+off;}};window.Date=FD;})()"
R = []
def ok(name, cond, info=''):
    R.append({'test': name, 'pass': bool(cond), 'info': str(info)[:300]}); print(('PASS ' if cond else 'FAIL ') + name, info if not cond else '')

with sync_playwright() as p:
    b = p.chromium.launch()
    def page(clock, w=360, h=780, init=None, skin='hix'):
        ctx = b.new_context(viewport={'width': w, 'height': h}, timezone_id='Asia/Seoul', locale='ko-KR', accept_downloads=True)
        ctx.add_init_script(FAKE % clock)
        if init: ctx.add_init_script(init)
        if skin: ctx.add_init_script("try{if(!localStorage.getItem('v6.skin3'))localStorage.setItem('v6.skin3',JSON.stringify('%s'))}catch(e){}" % skin)
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.goto('file://' + src); pg.wait_for_timeout(500)
        return ctx, pg, errs

    # A) 12/05 10:00 KST — D-2
    ctx, pg, errs = page('2026-12-05T10:00:00+09:00')
    ok('title shows D-2 from device date', 'D-2' in pg.title(), pg.title())
    ok('nav label D-2 (no hardcoded D-3)', pg.locator('.tabbar a[href="#/d3"]').inner_text().strip() == 'D-2', pg.locator('.tabbar a[href="#/d3"]').inner_text())
    ok('home plan highlights 12/05 column', '12/05' in pg.locator('.d3cols .d3day.now .d3day-hd b').inner_text())
    pg.evaluate("location.hash='#/d3'"); pg.wait_for_timeout(250)
    ok('d3 view today = D-2 plan', '12/05' in pg.locator('.d3cols .d3day.now .d3day-hd b').inner_text())
    pg.evaluate("location.hash='#/hub'"); pg.wait_for_timeout(250)
    n = pg.locator('.fh-card').count(); ok('hub lists 40 features', n == 40, n)
    ok('hub NEW badges = 10', pg.locator('.fh-card .v67-new').count() == 10)
    # today
    pg.evaluate("location.hash='#/today'"); pg.wait_for_timeout(300)
    ok('today: next exam = 12/07 1교시 독서와작문', '독서와작문' in pg.locator('#v67live .v67-live').inner_text(), pg.locator('#v67live .v67-live').inner_text())
    nb = pg.locator('.v67-blocks li').count(); ok('auto pomodoro produced blocks', nb >= 3, nb)
    first = pg.locator('.v67-blocks li').first.inner_text(); ok('first block is a Monday subject (독서와작문/물리학Ⅰ)', ('독서와작문' in first) or ('물리학Ⅰ' in first), first)
    pg.locator('[data-v67-start]').first.click(); pg.wait_for_timeout(300)
    ok('focus timer persisted', pg.evaluate("!!JSON.parse(localStorage.getItem('v6.v67.focus')||'null')"))
    ok('focus mode on (data-zen) + floating bar', pg.evaluate("document.documentElement.hasAttribute('data-zen')") and pg.locator('#v67zen').count() == 1)
    ok('tabbar hidden in focus mode', not pg.locator('.tabbar').is_visible())
    if shots: pg.screenshot(path=os.path.join(shots, 'm360-focus-mode-today.png'))
    pg.locator('#v67zen [data-v67="zen-off"]').click(); pg.wait_for_timeout(150)
    ok('focus mode off', not pg.evaluate("document.documentElement.hasAttribute('data-zen')"))
    pg.keyboard.press('f'); pg.wait_for_timeout(100); ok('F key toggles focus mode', pg.evaluate("document.documentElement.hasAttribute('data-zen')")); pg.keyboard.press('f')
    pg.evaluate("location.hash='#/'"); pg.wait_for_timeout(200)
    ok('d3bar shows running focus pill', pg.locator('.d3bar .v67-pill').count() >= 1)
    # mood + sleep
    pg.evaluate("location.hash='#/today'"); pg.wait_for_timeout(250)
    pg.locator('[data-v67-mood="2"]').click(); pg.wait_for_timeout(150)
    ok('condition saved', pg.evaluate("JSON.parse(localStorage.getItem('v6.v67.cond'))['2026-12-05'].mood") == 2)
    ok('low mood tip shown', '컨디션이 낮아요' in pg.locator('#v67sleep').inner_text())
    pg.fill('[data-v67-sleep="wake"]', '07:00'); pg.dispatch_event('[data-v67-sleep="wake"]', 'change'); pg.wait_for_timeout(150)
    ok('bedtime recomputed (07:00 - 7.5h = 23:30)', '23:30' in pg.locator('#v67sleep').inner_text(), pg.locator('#v67sleep .v67-kv').first.inner_text())
    # post-exam
    pg.fill('[data-v67-post="정치"][data-f="score"]', '88'); pg.dispatch_event('[data-v67-post="정치"][data-f="score"]', 'change')
    ok('post-exam score saved', pg.evaluate("JSON.parse(localStorage.getItem('v6.v67.post'))['정치'].score") == 88)
    # period time edit
    pg.locator('.v67-set summary').click(); pg.fill('[data-v67-pt="1"]', '08:40'); pg.dispatch_event('[data-v67-pt="1"]', 'change'); pg.wait_for_timeout(150)
    ok('period time editable', '08:40' in pg.locator('#v67live').inner_text())
    if shots: pg.screenshot(path=os.path.join(shots, 'm360-today.png'), full_page=False)
    # review / SRS
    pg.evaluate("location.hash='#/review'"); pg.wait_for_timeout(250)
    pg.locator('[data-v67="srs-add"]').click(); pg.wait_for_timeout(250)
    ok('SRS: 10 new items enrolled', pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('v6.v67.srs'))).length") == 10)
    pg.locator('[data-v67-srs-pick]').first.click(); pg.wait_for_timeout(150)
    ok('SRS: graded + explanation shown', pg.locator('.v67-srs-card .why').count() == 1)
    ok('SRS: box/due updated', pg.evaluate("Object.values(JSON.parse(localStorage.getItem('v6.v67.srs'))).some(r=>r.last)"))
    pg.locator('[data-v67="srs-next"]').click(); pg.wait_for_timeout(150)
    ok('SRS: next card renders', pg.locator('.v67-srs-card').count() == 1)
    if shots: pg.screenshot(path=os.path.join(shots, 'm360-review.png'))
    # progress + scope
    pg.evaluate("location.hash='#/progress'"); pg.wait_for_timeout(250)
    ok('progress table 7 rows', pg.locator('.v67-table tbody tr').count() == 7)
    b1 = pg.locator('.v67-ch').first; b1.click(); pg.wait_for_timeout(80)
    ok('scope cycles 남음→1회독', '1회독' in b1.inner_text())
    b1.click(); pg.wait_for_timeout(80); ok('scope cycles →완벽', '완벽' in b1.inner_text())
    pg.evaluate("location.hash='#/today'"); pg.wait_for_timeout(120); pg.evaluate("location.hash='#/progress'"); pg.wait_for_timeout(200)
    ok('readiness reflects scope', pg.evaluate("[...document.querySelectorAll('.v67-table tbody tr td:nth-child(3) b')].some(e=>parseInt(e.textContent)>0)"))
    if shots: pg.screenshot(path=os.path.join(shots, 'm360-progress.png'))
    # tools: backup/offline/sleep/scope/post open without errors
    for k in ['backup', 'offline', 'sleep', 'scope', 'post', 'search', 'progress', 'plan3']:
        pg.evaluate("location.hash='#/tools'"); pg.wait_for_timeout(120)
        loc = pg.locator(f'[data-tool="{k}"]').first
        if loc.count(): loc.click(); pg.wait_for_timeout(200); ok(f'tool sheet opens: {k}', pg.locator('.sheet #toolBody').count() == 1); pg.keyboard.press('Escape'); pg.locator('[data-close]').first.click() if pg.locator('[data-close]').count() else None
        else: ok(f'tool sheet opens: {k}', False, 'no button')
    # backup export content
    data = pg.evaluate("(()=>{const k={};for(let i=0;i<localStorage.length;i++){const x=localStorage.key(i);if(x.startsWith('v6.'))k[x]=1};return Object.keys(k).length})()")
    pg.evaluate("location.hash='#/tools'"); pg.wait_for_timeout(100); pg.locator('[data-tool="backup"]').first.click(); pg.wait_for_timeout(150)
    with pg.expect_download() as dl: pg.locator('[data-v67="export"]').click()
    d = dl.value; path = d.path(); bk = json.load(open(path))
    ok('export JSON has all v6.* keys', bk.get('app') == 'taein-exam2-study' and len(bk['keys']) == data, (len(bk['keys']), data))
    # offline status on file://
    pg.locator('[data-close]').first.click(); pg.evaluate("location.hash='#/tools'"); pg.wait_for_timeout(100); pg.locator('[data-tool="offline"]').first.click(); pg.wait_for_timeout(500)
    ok('offline tool reports unsupported on file://', '지원 안 됨' in pg.locator('#v67off').inner_text(), pg.locator('#v67off').inner_text())
    pg.locator('[data-close]').first.click()
    # search highlight
    pg.locator('[data-tool="search"]').first.click(); pg.wait_for_timeout(150); pg.fill('#sq', '축전기'); pg.wait_for_timeout(400)
    ok('search highlights matches with <mark>', pg.locator('#sres mark').count() > 0, pg.locator('#sres').inner_text()[:100])
    pg.locator('[data-close]').first.click()
    # theme toggle on hix → studio light
    pg.locator('[data-act="theme"]').first.click(); pg.wait_for_timeout(200)
    ok('theme toggle on hix → studio light', pg.evaluate("document.documentElement.dataset.skin+'/'+document.documentElement.dataset.theme") == 'studio/light')
    pg.locator('[data-act="theme"]').first.click(); pg.wait_for_timeout(200)
    ok('studio toggles to dark (both-theme skin)', pg.evaluate("document.documentElement.dataset.skin+'/'+document.documentElement.dataset.theme") == 'studio/dark')
    ok('no page/console errors (12/05 session)', not errs, errs[:3])
    # import (merge) into fresh context
    ctx.close()
    ctx, pg, errs = page('2026-12-05T21:00:00+09:00')
    pg.evaluate("location.hash='#/tools'"); pg.wait_for_timeout(120); pg.locator('[data-tool="backup"]').first.click(); pg.wait_for_timeout(150)
    pg.fill('#v67paste', json.dumps(bk)); pg.locator('[data-v67="import-paste"]').click(); pg.wait_for_timeout(200); pg.wait_for_timeout(2300); pg.wait_for_load_state('load')
    ok('import merges keys after reload', pg.evaluate("!!localStorage.getItem('v6.v67.srs') && !!localStorage.getItem('v6.v67.post')"), pg.evaluate("Object.keys(localStorage).join(',')") + ' | bk:' + ','.join(bk['keys'].keys()))
    ok('no errors (import session)', not errs, errs[:3])
    ctx.close()

    # B) 시험 당일 12/07 09:20 — 1교시 진행 중
    ctx, pg, errs = page('2026-12-07T09:20:00+09:00')
    ok('exam day label D-DAY', 'D-DAY' in pg.title(), pg.title())
    pg.evaluate("location.hash='#/today'"); pg.wait_for_timeout(300)
    t = pg.locator('#v67live .v67-live').inner_text()
    ok('exam day: 1교시 독서와작문 in progress', '지금 시험 중' in t and '독서와작문' in t, t)
    before = pg.locator('#v67live .v67-big').inner_text(); pg.wait_for_timeout(1300); after = pg.locator('#v67live .v67-big').inner_text()
    ok('countdown ticks', before != after, (before, after))
    ok('auto plan excludes finished? (독서와작문 still running → present ok)', pg.locator('.v67-blocks li').count() >= 1)
    if shots: pg.screenshot(path=os.path.join(shots, 'm360-examday-0920.png'))
    ok('no errors (exam day)', not errs, errs[:3])
    ctx.close()

    # C) localStorage 막힘 → 메모리 대체
    ctx, pg, errs = page('2026-12-05T10:00:00+09:00', init="(()=>{const s=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new DOMException('QuotaExceededError','QuotaExceededError')};})()", skin=None)
    pg.evaluate("location.hash='#/progress'"); pg.wait_for_timeout(200)
    b1 = pg.locator('.v67-ch').first; b1.click(); pg.wait_for_timeout(80); b1.click(); pg.wait_for_timeout(80)
    pg.evaluate("location.hash='#/today'"); pg.wait_for_timeout(100); pg.evaluate("location.hash='#/progress'"); pg.wait_for_timeout(200)
    ok('storage blocked: state kept in memory this session', '완벽' in pg.locator('.v67-ch').first.inner_text())
    ok('no errors (storage blocked)', not errs, errs[:3])
    ctx.close()


    # E) 학습 도구 50 (#/study-tools · jellykit.site)
    ctx, pg, errs = page('Sat 2026-12-05 10:00 AM KST (UTC+09:00)')
    ok('nav has 학습 도구 link (tabbar)', pg.locator('.tabbar a[href="#/study-tools"]').count() == 1)
    ok('nav has 학습 도구 link (header)', pg.locator('.nav a[href="#/study-tools"]').count() >= 1)
    pg.evaluate("location.hash='#/study-tools'"); pg.wait_for_timeout(300)
    cards = pg.locator('.v67-jk-card'); ok('study-tools: 50 cards', cards.count() == 50, cards.count())
    hrefs = pg.evaluate("[...document.querySelectorAll('.v67-jk-a')].map(a=>a.href)")
    ok('study-tools: 50 unique jellykit URLs', len(set(hrefs)) == 50 and all(h.startswith('https://jellykit.site/tools/') and h.endswith('/') for h in hrefs), len(set(hrefs)))
    ok('study-tools: all links new tab + rel noopener', pg.evaluate("[...document.querySelectorAll('.v67-jk-a')].every(a=>a.target==='_blank'&&/noopener/.test(a.rel))"))
    ok('study-tools: data defined once (JK slugs unique in source)', open(src, encoding='utf-8').read().count('"scientific-calculator-pro"') == 1)
    ok('study-tools: external caption', '외부 사이트 · 파일은 브라우저에서만 처리' in pg.locator('.v67-jk-note').inner_text())
    pg.locator('[data-v67-jkgrp="pdf"]').click(); pg.wait_for_timeout(150)
    n = cards.count(); ok('category chip PDF filters (9)', n == 9, n)
    ok('category chip aria-pressed', pg.locator('[data-v67-jkgrp="pdf"]').get_attribute('aria-pressed') == 'true')
    pg.locator('[data-v67-jkgrp=""]').click(); pg.wait_for_timeout(150)
    pg.locator('[data-v67-jksubj="mij"]').click(); pg.wait_for_timeout(150)
    names = pg.evaluate("[...document.querySelectorAll('.v67-jk-n')].map(e=>e.textContent)")
    ok('subject 미적분 → 계산기 recommended', any('계산기' in x for x in names) and not any('음성 녹음기' == x for x in names), names[:6])
    pg.locator('[data-v67-jksubj="phy"]').click(); pg.wait_for_timeout(150)
    names = pg.evaluate("[...document.querySelectorAll('.v67-jk-n')].map(e=>e.textContent)")
    ok('subject 물리 → 계산기·단위 변환 recommended', any('계산기' in x for x in names) and any('변환' in x for x in names), names[:8])
    pg.locator('[data-v67-jksubj=""]').click(); pg.wait_for_timeout(100)
    pg.fill('#v67jkq', '글자'); pg.wait_for_timeout(350)
    names = pg.evaluate("[...document.querySelectorAll('.v67-jk-n')].map(e=>e.textContent)")
    ok('search 글자 → 글자 수 세기', '글자 수 세기' in names, names)
    ok('search keeps input focus', pg.evaluate("document.activeElement && document.activeElement.id") == 'v67jkq')
    pg.fill('#v67jkq', 'zzzz없는도구'); pg.wait_for_timeout(350)
    ok('search empty state', pg.locator('#v67jkgrid .empty').count() == 1)
    pg.fill('#v67jkq', ''); pg.wait_for_timeout(350)
    pg.locator('[data-v67-jkfav="pomodoro-timer"]').click(); pg.wait_for_timeout(120)
    pg.locator('[data-v67-jkfav="pdf-merge"]').click(); pg.wait_for_timeout(120)
    ok('favorite saved to localStorage', pg.evaluate("JSON.parse(localStorage.getItem('v6.v67.jkfav'))") == ['pomodoro-timer', 'pdf-merge'])
    ok('favorite star aria-pressed + first in grid', pg.locator('[data-v67-jkfav="pomodoro-timer"]').get_attribute('aria-pressed') == 'true' and pg.locator('.v67-jk-card').first.locator('.v67-jk-n').inner_text() in ('뽀모도로 타이머', 'PDF 합치기'))
    pg.locator('[data-v67-jkfavonly]').click(); pg.wait_for_timeout(120)
    ok('★ filter shows only favorites (2)', cards.count() == 2, cards.count())
    pg.reload(); pg.wait_for_timeout(400); pg.evaluate("location.hash='#/study-tools'"); pg.wait_for_timeout(250)
    ok('favorites persist after reload', pg.locator('.v67-jk-card.fav').count() == 2)
    pg.locator('[data-v67-jkfav="pdf-merge"]').click(); pg.wait_for_timeout(120)
    ok('favorite toggles off', pg.evaluate("JSON.parse(localStorage.getItem('v6.v67.jkfav'))") == ['pomodoro-timer'])
    ok('star buttons ≥44px', pg.evaluate("[...document.querySelectorAll('.v67-jk-star')].every(b=>{const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44})"))
    ok('chips ≥44px tall', pg.evaluate("[...document.querySelectorAll('.v67-jk-chips .chip')].every(b=>b.getBoundingClientRect().height>=44)"))
    with pg.context.expect_page() as np: pg.locator('.v67-jk-a').first.click(modifiers=[])
    newp = np.value; ok('card opens new tab (jellykit)', 'jellykit.site/tools/' in newp.url, newp.url); newp.close()
    ok('no errors (study-tools)', not errs, errs[:3])
    ctx.close()
    # E2) localStorage 막힘 → 즐겨찾기는 메모리로
    ctx, pg, errs = page('Sat 2026-12-05 10:00 AM KST (UTC+09:00)', init="(()=>{Storage.prototype.setItem=function(){throw new DOMException('QuotaExceededError','QuotaExceededError')};})()", skin=None)
    pg.evaluate("location.hash='#/study-tools'"); pg.wait_for_timeout(250)
    pg.locator('[data-v67-jkfav="timer"]').click(); pg.wait_for_timeout(120)
    ok('storage blocked: favorite kept in memory', pg.locator('[data-v67-jkfav="timer"]').get_attribute('aria-pressed') == 'true')
    ok('no errors (study-tools, storage blocked)', not errs, errs[:3])
    ctx.close()
    # F) v70 FOLIO 스킨: 라이트·다크 전환이 오닉스 ↔ 아이보리로
    ctx, pg, errs = page('Sat 2026-12-05 10:00 AM KST (UTC+09:00)', skin='folio')
    ok('folio skin boots dark', pg.evaluate("document.documentElement.dataset.skin+'/'+document.documentElement.dataset.theme") == 'folio/dark')
    pg.locator('[data-act="theme"]').first.click(); pg.wait_for_timeout(200)
    ok('theme toggle folio → folio-ivory light', pg.evaluate("document.documentElement.dataset.skin+'/'+document.documentElement.dataset.theme") == 'folio-ivory/light')
    pg.evaluate("location.hash='#/study-tools'"); pg.wait_for_timeout(300)
    ok('study-tools renders on folio-ivory', pg.locator('.v67-jk-card').count() == 50)
    ok('no errors (folio)', not errs, errs[:3])
    ctx.close()
    # D) desktop screenshots
    if shots:
        ctx, pg, errs = page('2026-12-05T10:00:00+09:00', w=1280, h=860)
        for r, nm in [('#/', 'home'), ('#/today', 'today'), ('#/progress', 'progress'), ('#/review', 'review'), ('#/hub', 'hub')]:
            pg.evaluate(f"location.hash='{r}'"); pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(shots, f'desktop-{nm}.png'))
        ok('no errors (desktop)', not errs, errs[:3]); ctx.close()
        for w, h, tag in [(360, 780, 'm360'), (280, 653, 'fold-cover-280'), (717, 841, 'fold-inner-717')]:
            ctx, pg, errs = page('2026-12-05T10:00:00+09:00', w=w, h=h)
            for r, nm in [('#/', 'home'), ('#/hub', 'hub')] + ([('#/today', 'today'), ('#/progress', 'progress')] if tag != 'm360' else []):
                pg.evaluate(f"location.hash='{r}'"); pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(shots, f'{tag}-{nm}.png'))
            ctx.close()
        ctx, pg, errs = page('2026-12-05T10:00:00+09:00', w=360, h=780, skin='studio')
        pg.evaluate("localStorage.setItem('v6.theme',JSON.stringify('light'))"); pg.reload(); pg.wait_for_timeout(400)
        pg.evaluate("location.hash='#/today'"); pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(shots, 'm360-light-today.png'))
        ctx.close()
    b.close()
json.dump(R, open(out, 'w'), ensure_ascii=False, indent=1)
print('passed', sum(r['pass'] for r in R), '/', len(R))
