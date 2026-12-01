#!/usr/bin/env python3
"""2차고사 통합 PRO 검증 — 콘솔 오류 0 · 가로 넘침 0 · WCAG AA(4.5:1) · 10기능 실제 동작 · 스크린샷.

사용: LD_LIBRARY_PATH=/workspace/.cache/syslibs/usr/lib/x86_64-linux-gnu python3 verify_integrated.py
"""
import asyncio, json, os, sys, tempfile
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
DEFAULT_HTML = os.path.join(REPO, 'artifacts', 'pickle-hanbyeol-exam2-integrated-pro.html')
# 검증 대상: 인자로 받은 파일(최종 배포본 재검증용) 또는 기본 빌드본
HTML = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 and not sys.argv[1].startswith('-') else DEFAULT_HTML
SHOTS = os.path.join(REPO, 'exports', 'integrated-shots')
SHOTS_EXTRA = os.path.join(SHOTS, 'extra')
SHOTS_FINAL = os.path.join(REPO, 'exports', 'final-shots')

CONTRAST_JS = r"""
() => {
  const parse = s => { const m = String(s).match(/rgba?\(([^)]+)\)/); if (!m) return null;
    const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lin = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const lum = c => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); const hi = Math.max(l1, l2), lo = Math.min(l1, l2); return (hi + 0.05) / (lo + 0.05); };
  const over = (t, b) => ({ r: t.r * t.a + b.r * (1 - t.a), g: t.g * t.a + b.g * (1 - t.a), b: t.b * t.a + b.b * (1 - t.a), a: 1 });
  const stops = img => { const out = []; const re = /(rgba?\([^)]*\))/g; let m;
    while ((m = re.exec(img))) { const c = parse(m[1]); if (c) out.push(c); } return out; };
  const cs0 = getComputedStyle(document.body);
  const theme = document.documentElement.dataset.theme || 'dark';
  const fallback = theme === 'light' ? { r: 238, g: 241, b: 247, a: 1 } : { r: 7, g: 10, b: 16, a: 1 };
  let roots = [];
  const bb = parse(cs0.backgroundColor); if (bb && bb.a >= 0.99) roots.push({ ...bb, a: 1 });
  for (const s of stops(cs0.backgroundImage)) if (s.a >= 0.99) roots.push({ ...s, a: 1 });
  if (!roots.length) roots = [fallback];
  const candsFor = el => {
    const chain = []; for (let n = el; n && n !== document.documentElement; n = n.parentElement) chain.push(n);
    chain.reverse();
    let cands = roots;
    for (const n of chain) {
      const cs = getComputedStyle(n);
      const bg = parse(cs.backgroundColor);
      const st = cs.backgroundImage && cs.backgroundImage !== 'none' ? stops(cs.backgroundImage) : [];
      cands = cands.flatMap(base => { const b1 = bg && bg.a > 0 ? over(bg, base) : base; return st.length ? st.map(s => over(s, b1)) : [b1]; });
      if (cands.length > 10) cands = cands.slice(0, 10);
    }
    return cands;
  };
  const out = { checked: 0, fail: [], min: 99, minText: '' };
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('#toast:not(.on)')) continue;
    if (el.closest('#overlay') && !el.closest('#overlay.on')) continue;
    if (el.closest('svg, iframe')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.5) continue;
    if (!el.getClientRects().length) continue;
    let txt = ''; for (const n of el.childNodes) if (n.nodeType === 3) txt += n.nodeValue;
    txt = txt.trim(); if (!txt) continue;
    const col = parse(cs.color); if (!col || col.a < 0.3) continue;
    const fs = parseFloat(cs.fontSize), w = parseFloat(cs.fontWeight) || 400;
    const large = fs >= 24 || (fs >= 18.66 && w >= 700);
    const need = large ? 3 : 4.5;
    let worst = 99, worstBg = null;
    for (const bg of candsFor(el)) { const r = ratio(col, bg); if (r < worst) { worst = r; worstBg = bg; } }
    out.checked++;
    if (worst < out.min) { out.min = worst; out.minText = txt.slice(0, 30); }
    if (worst < need - 0.01) out.fail.push({ text: txt.slice(0, 40), ratio: Math.round(worst * 100) / 100, need,
        color: cs.color, cls: (el.className && String(el.className).slice(0, 46)) || el.tagName });
  }
  return out;
}
"""

OVERFLOW_JS = r"""
() => {
  const vw = window.innerWidth;
  const doc = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
  const wide = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.position === 'fixed') continue;
    if (el.closest('.chips, .tabs, table, .qz-opts')) continue;
    const r = el.getBoundingClientRect();
    if (r.width > vw + 1 && cs.display !== 'inline') wide.push({ cls: String(el.className).slice(0, 40), w: Math.round(r.width) });
  }
  return { vw, doc, wide: wide.slice(0, 5) };
}
"""


def ok(name, cond, note=''):
    return {'name': name, 'ok': bool(cond), 'note': note}


async def test_feature(page, feats, name, fn):
    try:
        r = await fn()
        feats.append(ok(name, r[0], r[1]))
    except Exception as e:
        feats.append(ok(name, False, '예외: ' + str(e)[:120]))


async def run():
    os.makedirs(SHOTS, exist_ok=True)
    os.makedirs(SHOTS_EXTRA, exist_ok=True)
    os.makedirs(SHOTS_FINAL, exist_ok=True)
    report = {'at': '', 'html': os.path.relpath(HTML, REPO), 'consoleErrors': 0, 'overflow': 0, 'contrastDark': 0, 'contrastLight': 0,
              'features': [], 'views': {}, 'shots': [], 'finalShots': []}
    console, pageerrors = [], []

    async with async_playwright() as p:
        browser = await p.chromium.launch()
        for label, w, h in [('390', 390, 844), ('1280', 1280, 800)]:
            ctx = await browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if w < 500 else 1,
                                            accept_downloads=True)
            page = await ctx.new_page()
            page.on('console', lambda m: console.append(m.type + ': ' + m.text) if m.type == 'error' else None)
            page.on('pageerror', lambda e: pageerrors.append(str(e)))
            await page.goto('file://' + HTML)
            await page.wait_for_timeout(600)
            v = {}
            feats = []
            v['featCount'] = await page.locator('#v-home .feat').count()
            v['overflow_home'] = await page.evaluate(OVERFLOW_JS)
            v['contrast_home_dark'] = await page.evaluate(CONTRAST_JS)
            await page.evaluate("document.getElementById('toast').classList.remove('on')")
            await page.wait_for_timeout(350)
            if w == 390:
                await page.screenshot(path=os.path.join(SHOTS, '01-home-390.png'))
                report['shots'].append('01-home-390.png')
                await page.screenshot(path=os.path.join(SHOTS_FINAL, 'home-390.png'))
                report['finalShots'].append('home-390.png')

            # ① 타이머
            async def f1():
                await page.click('.feat[data-feat="timer"]')
                await page.wait_for_selector('#overlay.on')
                t0 = await page.inner_text('#tmTime')
                await page.click('#tmStart'); await page.wait_for_timeout(1300)
                t1 = await page.inner_text('#tmTime')
                await page.click('#tmStart'); await page.wait_for_timeout(400)
                t2 = await page.inner_text('#tmTime'); await page.wait_for_timeout(700)
                t3 = await page.inner_text('#tmTime')
                await page.click('#tmFlip')
                flip = await page.evaluate("document.getElementById('tmCard').classList.contains('show')")
                await page.click('#tmKnow')
                saved = await page.evaluate("Object.keys(JSON.parse(localStorage.getItem('pro.v2.cards')||'{}')).length")
                v['timer'] = {'t0': t0, 't1': t1, 'pause': t2, 'pause_hold': t3, 'flip': flip, 'saved': saved}
                v['contrast_timer'] = await page.evaluate(CONTRAST_JS)
                v['overflow_timer'] = await page.evaluate(OVERFLOW_JS)
                await page.evaluate("document.getElementById('toast').classList.remove('on')")
                await page.click('#ovX'); await page.wait_for_timeout(250)
                return (t0 != t1 and t2 == t3 and flip and saved >= 1, f"{t0}→{t1}, 일시정지 {t2}={t3}, 카드뒤집기 {flip}, 저장 {saved}")
            await test_feature(page, feats, '① 30분 타이머 + 플래시카드', f1)

            # ② 가림막 + 퀴즈
            async def f2():
                await page.evaluate("openRecall('정치')"); await page.wait_for_timeout(250)
                masked = await page.locator('.blk.mask').count()
                f0 = await page.evaluate("getComputedStyle(document.querySelector('.blk.mask .tx')).filter")
                await page.click('.blk.mask')
                revealed = await page.locator('.blk.reveal').count()
                await page.click('#ovFoot [data-rc="know"]')
                rsaved = await page.evaluate("Object.keys(JSON.parse(localStorage.getItem('pro.v2.recall')||'{}')).length")
                await page.click('#ovX'); await page.wait_for_timeout(150)
                await page.evaluate("openQuiz({subject:'정치'})"); await page.wait_for_timeout(250)
                total = await page.evaluate('Q.list.length')
                typ = await page.evaluate('Q.list[Q.i].type')
                wrongBefore = await page.evaluate("Object.keys(JSON.parse(localStorage.getItem('pro.v2.wrong')||'{}')).length")
                if typ == 'mcq':
                    idx = await page.evaluate('Q.list[Q.i].a')
                    bad = (idx + 1) % 4
                    await page.click(f'#ovBody [data-opt="{bad}"]')
                elif typ == 'ox':
                    val = await page.evaluate('Q.list[Q.i].a')
                    await page.click(f'#ovBody [data-ox="{str(not val).lower()}"]')
                else:
                    await page.fill('#qzInput', 'zzz')
                    await page.click('#qzCheck')
                await page.wait_for_timeout(250)
                fb = await page.inner_text('#qzFb')
                wrongAfter = await page.evaluate("Object.keys(JSON.parse(localStorage.getItem('pro.v2.wrong')||'{}')).length")
                v['recall_quiz'] = {'masked': masked, 'blur': f0, 'revealed': revealed, 'recallSaved': rsaved,
                                    'quizTotal': total, 'type': typ, 'trap': '왜 틀리는가' in fb, 'wrongQueue': wrongAfter}
                v['contrast_quiz'] = await page.evaluate(CONTRAST_JS)
                await page.evaluate("document.getElementById('toast').classList.remove('on')")
                if w == 390:
                    await page.screenshot(path=os.path.join(SHOTS_EXTRA, '02-quiz-390.png'))
                await page.click('#ovX'); await page.wait_for_timeout(200)
                return (masked >= 3 and revealed >= 1 and rsaved >= 1 and total >= 5 and '왜 틀리는가' in fb and wrongAfter > wrongBefore,
                        f"가려짐 {masked}({f0}) → 확인 {revealed}, 퀴즈 {total}문항, 오답큐 {wrongBefore}→{wrongAfter}")
            await test_feature(page, feats, '② 암기 가림막 + 랜덤 퀴즈', f2)

            # ③ 검색 + 딥링크
            async def f3():
                await page.click('.tab[data-v="search"]')
                await page.fill('#searchInput', '정족수'); await page.wait_for_timeout(520)
                n1 = await page.locator('#searchRes .res').count()
                meta = await page.inner_text('#searchMeta')
                await page.locator('#searchRes .res').first.click(); await page.wait_for_timeout(350)
                ov = await page.evaluate("document.getElementById('overlay').classList.contains('on')")
                await page.keyboard.press('Escape'); await page.wait_for_timeout(200)
                await page.fill('#searchInput', '악의 평범성'); await page.wait_for_timeout(520)
                n2 = await page.locator('#searchRes .res').count()
                hasRaw = await page.evaluate("[...document.querySelectorAll('#searchRes .ty')].some(e=>e.textContent==='원문')")
                await page.fill('#searchInput', '11/16'); await page.wait_for_timeout(520)
                n3 = await page.locator('#searchRes .res').count()
                await page.evaluate("location.hash='#/r/t1117p3'"); await page.wait_for_timeout(600)
                deep = await page.evaluate("document.getElementById('overlay').classList.contains('on')")
                deepLen = await page.evaluate("(document.querySelector('.rawview')||{textContent:''}).textContent.length")
                await page.keyboard.press('Escape'); await page.wait_for_timeout(200)
                await page.evaluate("location.hash=''")
                v['search'] = {'정족수': n1, 'meta': meta[:90], 'overlay': ov, '악의평범성': n2, 'rawHit': hasRaw, '11/16': n3,
                               'deep': deep, 'deepLen': deepLen}
                v['contrast_search'] = await page.evaluate(CONTRAST_JS)
                if w == 390:
                    await page.fill('#searchInput', '정족수'); await page.wait_for_timeout(500)
                    await page.evaluate("document.getElementById('toast').classList.remove('on')")
                    await page.wait_for_timeout(450)
                    await page.screenshot(path=os.path.join(SHOTS, '02-search-390.png'))
                    report['shots'].append('02-search-390.png')
                return (n1 >= 5 and ov and hasRaw and deep and deepLen > 50000,
                        f"정족수 {n1}건 · 악의평범성 {n2}건(원문 {hasRaw}) · 11/16 {n3}건 · 딥링크 원문 {deepLen}자")
            await test_feature(page, feats, '③ 전역 통합 검색 + 딥링크', f3)

            # ④ 완료 체크 + 진도
            async def f4():
                before = await page.inner_text('#progMini')
                bnum = await page.evaluate("(()=>{const s=IntApp.stats().total;return s.known+s.cellsDone})()")
                await page.click('.tab[data-v="matrix"]'); await page.wait_for_timeout(250)
                await page.locator('.cell.d').first.click(); await page.wait_for_timeout(300)
                opened = await page.evaluate("document.getElementById('sheet').classList.contains('on')")
                hasTick = await page.locator('#cellDone').count()
                await page.click('#cellDone'); await page.wait_for_timeout(300)
                tickOn = await page.evaluate("document.getElementById('cellDone').classList.contains('on')")
                after = await page.inner_text('#progMini')
                stored = await page.evaluate("Object.keys(JSON.parse(localStorage.getItem('pro.v2.done')||'{}')).length")
                anum = await page.evaluate("(()=>{const s=IntApp.stats().total;return s.known+s.cellsDone})()")
                await page.click('#shx'); await page.wait_for_timeout(200)
                await page.evaluate("openProgress()"); await page.wait_for_timeout(300)
                gauge = await page.locator('#ovBody .gauge svg').count()
                bars = await page.locator('#ovBody .bar-row').count()
                v['progress'] = {'before': before, 'after': after, 'stored': stored, 'gauge': gauge, 'bars': bars, 'sheet': opened}
                await page.click('#ovX'); await page.wait_for_timeout(200)
                return (opened and hasTick and tickOn and stored >= 1 and gauge == 1 and bars == 6 and anum == bnum + 1,
                        f"완료 {before}→{after} (진도 항목 {bnum}→{anum}), 체크 {stored}개, 게이지 {gauge}, 과목바 {bars}")
            await test_feature(page, feats, '④ 교시 완료 체크 + 진도 게이지', f4)

            # ⑤ 북마크·오답 모아보기
            async def f5():
                await page.evaluate("openFlash('미적분Ⅰ','calc-04')"); await page.wait_for_timeout(250)
                await page.click('#ovFoot [data-fc="book"]'); await page.wait_for_timeout(200)
                b1 = await page.evaluate("Object.keys(JSON.parse(localStorage.getItem('pro.v2.book')||'{}').cards||{}).length")
                await page.click('#ovX'); await page.wait_for_timeout(150)
                await page.evaluate("openBookmarks()"); await page.wait_for_timeout(300)
                cards = await page.locator('#bmList .res').count()
                await page.click('#ovBody [data-bm="quiz"]'); await page.wait_for_timeout(300)
                quiz = await page.locator('#bmList .res').count()
                weak = await page.locator('#ovBody [data-weak]').count()
                v['bookmark'] = {'cards': b1, 'list': cards, 'quizList': quiz, 'weak': weak}
                await page.click('#ovX'); await page.wait_for_timeout(150)
                return (b1 >= 1 and cards >= 1 and quiz >= 1, f"카드 북마크 {b1}, 모아보기 {cards}건, 오답 {quiz}건, 취약단원 {weak}")
            await test_feature(page, feats, '⑤ 헷갈림·오답 북마크 모아보기', f5)

            # ⑥ 비교표
            async def f6():
                await page.evaluate("openCompare()"); await page.wait_for_timeout(300)
                n = await page.locator('.cmp').count()
                verdicts = await page.locator('.cmp-v').count()
                traps = await page.locator('.cmp-t').count()
                subs = await page.evaluate("new Set([...document.querySelectorAll('.cmp-h')].map(e=>e.textContent.slice(0,2))).size")
                v['compare'] = {'pairs': n, 'verdict': verdicts, 'trap': traps}
                v['contrast_compare'] = await page.evaluate(CONTRAST_JS)
                v['overflow_compare'] = await page.evaluate(OVERFLOW_JS)
                if w == 1280:
                    await page.evaluate("document.getElementById('toast').classList.remove('on')")
                    await page.wait_for_timeout(400)
                    await page.screenshot(path=os.path.join(SHOTS_EXTRA, '03-compare-1280.png'))
                await page.click('#ovX'); await page.wait_for_timeout(150)
                return (n >= 12 and verdicts == n and traps == n, f"{n}쌍 · 판별 {verdicts} · 함정 {traps}")
            await test_feature(page, feats, '⑥ 6과목 1:1 비교표', f6)

            # ⑦ 치트시트
            async def f7():
                await page.evaluate("openCheat()"); await page.wait_for_timeout(300)
                segs = await page.locator('#cheatSeg button').count()
                secs = await page.locator('.cheat-sec').count()
                rows = await page.locator('.cheat-sec .r').count()
                printBtn = await page.locator('#cheatPrint').count()
                names = []
                for i in range(segs):
                    await page.locator('#cheatSeg button').nth(i).click(); await page.wait_for_timeout(150)
                    names.append(await page.locator('.cheat-sec').count())
                v['cheat'] = {'tabs': segs, 'secs': secs, 'rows': rows, 'perSubject': names, 'print': printBtn}
                await page.click('#ovX'); await page.wait_for_timeout(150)
                return (segs == 6 and min(names) >= 2 and rows >= 6 and printBtn == 1, f"{segs}과목 · 섹션 {names} · 항목 {rows} · 인쇄버튼 {printBtn}")
            await test_feature(page, feats, '⑦ 과목별 1장 치트시트', f7)

            # ⑧ 플래너
            async def f8():
                await page.evaluate("openPlanner()"); await page.wait_for_timeout(300)
                days = await page.locator('#ovBody .plan-day').count()
                tasks = await page.locator('#ovBody .task').count()
                await page.locator('#ovBody .task').first.click(); await page.wait_for_timeout(200)
                on = await page.locator('#ovBody .task.on').count()
                saved = await page.evaluate("Object.keys(JSON.parse(localStorage.getItem('pro.v2.plan')||'{}')).length")
                v['planner'] = {'days': days, 'tasks': tasks, 'checked': on, 'saved': saved}
                await page.click('#ovX'); await page.wait_for_timeout(150)
                return (days == 9 and tasks >= 20 and on == 1 and saved == 1, f"{days}일 · 할 일 {tasks}개 · 체크 {on} · 저장 {saved}")
            await test_feature(page, feats, '⑧ D-6 역산 스케줄러', f8)

            # ⑨ 서술형 자가채점
            async def f9():
                await page.evaluate("openEssay({id:'e04'})"); await page.wait_for_timeout(300)
                keys = await page.evaluate("ESSAY.find(e=>e.id==='e04').keys")
                await page.fill('#esAns', '재적 과반수 출석과 3분의 2 이상 찬성이 필요하다.')
                await page.click('#esGrade'); await page.wait_for_timeout(300)
                res = await page.inner_text('#esResult')
                hit = await page.locator('#esResult .kw span.hit').count()
                miss = await page.locator('#esResult .kw span.miss').count()
                model = await page.evaluate("document.getElementById('esModelBox').style.display")
                saved = await page.evaluate("Object.keys(JSON.parse(localStorage.getItem('pro.v2.essay')||'{}')).length")
                v['essay'] = {'keys': len(keys), 'hit': hit, 'miss': miss, 'model': model, 'saved': saved, 'res': res[:60]}
                await page.click('#ovX'); await page.wait_for_timeout(150)
                return (hit >= 2 and miss == 1 and '키워드' in res and saved >= 1, f"키워드 {len(keys)}개 중 {hit} 적중 · 누락 {miss} · 모범답안 {model}")
            await test_feature(page, feats, '⑨ 서술형 키워드 자가채점', f9)

            # ⑩ 메모 + 백업/복원 + 원문
            async def f10():
                await page.evaluate("openMemo()"); await page.wait_for_timeout(300)
                await page.fill('#ovBody textarea[data-memo2="정치"]', '정족수는 재적/출석 분모부터')
                await page.wait_for_timeout(700)
                memo = await page.evaluate("JSON.parse(localStorage.getItem('pro.v2.memo')||'{}').정치")
                await page.evaluate("document.getElementById('toast').classList.remove('on')")
                if w == 390:
                    await page.screenshot(path=os.path.join(SHOTS_EXTRA, '04-memo-390.png'))
                # 내보내기
                async with page.expect_download(timeout=8000) as dl:
                    await page.click('#expBtn')
                d = await dl.value
                fname = d.suggested_filename
                path = await d.path()
                size = os.path.getsize(path) if path else 0
                # 가져오기(병합)
                tmp = os.path.join(tempfile.gettempdir(), 'imp-test.json')
                json.dump({'memo': {'물리학Ⅰ': '가져온 메모'}, 'plan': {'2026-12-05|0': 1}}, open(tmp, 'w'), ensure_ascii=False)
                await page.set_input_files('#importFile', tmp)
                await page.wait_for_timeout(400)
                await page.click('#impMerge'); await page.wait_for_timeout(500)
                imp = await page.evaluate("JSON.parse(localStorage.getItem('pro.v2.memo')||'{}')['물리학Ⅰ']")
                v['memo'] = {'saved': memo, 'file': fname, 'bytes': size, 'imported': imp}
                # 원문
                await page.evaluate("openRaw('t1117p3')"); await page.wait_for_timeout(400)
                rawlen = await page.evaluate("document.querySelector('.rawview').textContent.length")
                maskedNote = '마스킹' in (await page.inner_text('#ovBody'))
                names = await page.evaluate("['민재','서윤','광진'].some(n=>document.querySelector('.rawview').textContent.includes(n))")
                v['raw'] = {'len': rawlen, 'note': maskedNote, 'namesLeft': names}
                await page.evaluate("document.getElementById('toast').classList.remove('on')")
                await page.wait_for_timeout(450)
                if w == 390:
                    await page.screenshot(path=os.path.join(SHOTS, '03-raw-390.png'))
                    report['shots'].append('03-raw-390.png')
                v['contrast_raw'] = await page.evaluate(CONTRAST_JS)
                v['overflow_raw'] = await page.evaluate(OVERFLOW_JS)
                await page.click('#ovX'); await page.wait_for_timeout(200)
                return (memo and size > 100 and imp == '가져온 메모' and rawlen > 50000 and maskedNote and not names,
                        f"메모 저장·내보내기 {fname}({size}b)·가져오기 '{imp}' · 원문 {rawlen}자 · 마스킹 {maskedNote}")
            await test_feature(page, feats, '⑩ 메모 + JSON 백업/복원 + 원문', f10)

            # 기존 학습앱(iframe)
            async def f11():
                await page.evaluate("openApp('a1116_p3_정치_국회권력분립')"); await page.wait_for_timeout(1200)
                title = await page.evaluate("(()=>{const f=document.getElementById('appFrame'); return f&&f.contentDocument? f.contentDocument.title : ''})()")
                h = await page.evaluate("(()=>{const f=document.getElementById('appFrame'); return f&&f.contentDocument? f.contentDocument.body.innerHTML.length : 0})()")
                v['app'] = {'title': title, 'html': h}
                await page.click('#ovX'); await page.wait_for_timeout(200)
                return (h > 500, f"iframe 본문 {h}자 · 제목 '{title[:30]}'")
            await test_feature(page, feats, '⑪ 기존 학습앱 열람(iframe)', f11)

            # ⑫ 이슈 #13 확정 데이터 보강(공식·함정) 블록
            async def f12():
                await page.click('.tab[data-v="subject"]'); await page.wait_for_timeout(350)
                info = await page.evaluate("""() => {
                    const d = [...document.querySelectorAll('#subjects details.foc.deep')];
                    return { n: d.length, items: d.reduce((a, x) => a + x.querySelectorAll('li').length, 0),
                             traps: d.reduce((a, x) => a + x.querySelectorAll('.fnote li').length, 0),
                             first: (d[0] || {textContent: ''}).textContent.replace(/\\s+/g, ' ').slice(0, 70) };
                }""")
                v['deep'] = info
                return (info['n'] == 5 and info['items'] >= 18 and info['traps'] >= 2,
                        f"보강 블록 {info['n']}과목 · 항목 {info['items']}개(함정 {info['traps']}) · {info['first'][:40]}")
            await test_feature(page, feats, '⑫ 이슈 #13 확정 데이터 보강', f12)

            # 탭별 넘침·대비
            for tab, key in [('matrix', 'matrix'), ('subject', 'subject'), ('exam', 'exam'), ('info', 'info')]:
                await page.click(f'.tab[data-v="{tab}"]'); await page.wait_for_timeout(300)
                v['overflow_' + key] = await page.evaluate(OVERFLOW_JS)
                v['contrast_' + key] = await page.evaluate(CONTRAST_JS)
                if tab == 'subject' and w == 390:
                    await page.evaluate("""() => {
                        document.getElementById('toast').classList.remove('on');
                        const d = document.querySelector('#subjects details.foc.deep');
                        if (d) { d.open = true; d.scrollIntoView({block: 'center'}); }
                    }""")
                    await page.wait_for_timeout(450)
                    await page.screenshot(path=os.path.join(SHOTS_FINAL, 'study-390.png'))
                    report['finalShots'].append('study-390.png')
            # 라이트 테마
            await page.click('.tab[data-v="home"]'); await page.wait_for_timeout(200)
            await page.click('#themeBtn'); await page.wait_for_timeout(400)
            v['contrast_light_home'] = await page.evaluate(CONTRAST_JS)
            v['overflow_light'] = await page.evaluate(OVERFLOW_JS)
            await page.evaluate("openCompare()"); await page.wait_for_timeout(300)
            v['contrast_light_compare'] = await page.evaluate(CONTRAST_JS)
            await page.click('#ovX')
            await page.evaluate("document.getElementById('toast').classList.remove('on')")
            if w == 1280:
                await page.screenshot(path=os.path.join(SHOTS_EXTRA, '05-home-light-1280.png'))
            if w == 390:
                await page.screenshot(path=os.path.join(SHOTS_EXTRA, '06-home-light-390.png'))
            await page.click('#themeBtn'); await page.wait_for_timeout(250)

            v['features'] = feats
            v['featOk'] = sum(1 for f in feats if f['ok'])
            report['views'][label] = v
            await ctx.close()
        await browser.close()

    # ---- 집계 ----
    allf = [v for vv in report['views'].values() for v in vv['features']]
    report['consoleErrors'] = len(console)
    report['features'] = allf
    report['pageerrors'] = pageerrors
    report['console'] = console[:10]
    mins = {k: round(v[k]['min'], 2) for k, v in report['views'].items() for k in v if k.startswith('contrast_')}
    fails = {k: v[k]['fail'][:6] for k, v in report['views'].items() for k in v if k.startswith('contrast_') and v[k]['fail']}
    report['minContrast'] = mins
    report['contrastFailures'] = fails
    dark = [m for k, m in mins.items() if 'light' not in k]
    light = [m for k, m in mins.items() if 'light' in k]
    report['contrastDark'] = min(dark) if dark else 0
    report['contrastLight'] = min(light) if light else 0
    ovf = {k: vv[k] for k, vv in report['views'].items() for k in vv if k.startswith('overflow')}
    report['overflow'] = max([max(0, o['doc'] - o['vw']) for o in ovf.values()] or [0])
    report['overflowDetail'] = {f'{k}:{kk}': o for k, vv in report['views'].items() for kk, o in vv.items() if kk.startswith('overflow')}
    report['at'] = __import__('datetime').datetime.now().astimezone().strftime('%Y-%m-%d %H:%M %Z')
    if HTML == DEFAULT_HTML:
        json.dump(report, open(os.path.join(ROOT, 'verify-report.json'), 'w'), ensure_ascii=False, indent=1)

    passed = (report['consoleErrors'] == 0 and not pageerrors and report['overflow'] <= 1
              and not fails and all(f['ok'] for f in allf))
    print(json.dumps({'html': os.path.relpath(HTML, REPO), 'consoleErrors': report['consoleErrors'], 'pageerrors': pageerrors[:3],
                      'overflow': report['overflow'], 'contrastDark': report['contrastDark'],
                      'contrastLight': report['contrastLight'], 'contrastFails': list(fails)[:4],
                      'features': [(f['name'], f['ok'], f['note']) for f in allf][:14]}, ensure_ascii=False, indent=1))
    print('RESULT', 'PASS' if passed else 'PARTIAL')
    return 0 if passed else 1


if __name__ == '__main__':
    sys.exit(asyncio.run(run()))
