#!/usr/bin/env python3
"""2차고사 PRO 검증 — 콘솔 오류 0 · 가로 넘침 0 · WCAG AA(4.5:1) · 기능 동작 · 스크린샷."""
import asyncio, json, os, sys
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
HTML = os.path.join(REPO, 'artifacts', 'pickle-hanbyeol-exam2-6subjects-enriched.html')
SHOTS = os.path.join(REPO, 'exports', 'pro-shots')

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
  const all = document.querySelectorAll('body *');
  for (const el of all) {
    if (el.closest('#overlay:not(.on), #toast:not(.on)')) continue;
    if (el.closest('svg')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (!el.getClientRects().length) continue;
    let txt = ''; for (const n of el.childNodes) if (n.nodeType === 3) txt += n.nodeValue;
    txt = txt.trim(); if (!txt) continue;
    const col = parse(cs.color); if (!col || col.a < 0.3) continue;
    const fs = parseFloat(cs.fontSize), w = parseFloat(cs.fontWeight) || 400;
    const large = fs >= 24 || (fs >= 18.66 && w >= 700);
    const need = large ? 3 : 4.5;
    const cands = candsFor(el);
    let worst = 99, worstBg = null;
    for (const bg of cands) { const r = ratio(col, bg); if (r < worst) { worst = r; worstBg = bg; } }
    out.checked++;
    if (worst < out.min) { out.min = worst; out.minText = txt.slice(0, 30); }
    if (worst < need - 0.01) {
      out.fail.push({ text: txt.slice(0, 44), ratio: Math.round(worst * 100) / 100, need,
        color: cs.color, bg: worstBg ? `rgb(${Math.round(worstBg.r)},${Math.round(worstBg.g)},${Math.round(worstBg.b)})` : '',
        cls: (el.className && String(el.className).slice(0, 50)) || el.tagName });
    }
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
    if (el.closest('.chips, .tabs, table')) continue;
    const r = el.getBoundingClientRect();
    if (r.width > vw + 1 && cs.display !== 'inline') {
      wide.push({ cls: String(el.className).slice(0, 40), w: Math.round(r.width) });
    }
  }
  return { vw, doc, wide: wide.slice(0, 6) };
}
"""

async def run():
    os.makedirs(SHOTS, exist_ok=True)
    report = {'console': [], 'pageerror': [], 'views': {}, 'features': {}, 'shots': []}
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        for label, w, h in [('390', 390, 844), ('1280', 1280, 800)]:
            ctx = await browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if w < 500 else 1)
            page = await ctx.new_page()
            page.on('console', lambda m: report['console'].append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
            page.on('pageerror', lambda e: report['pageerror'].append(str(e)))
            await page.goto('file://' + HTML)
            await page.wait_for_timeout(500)

            # --- 기본 화면 ---
            v = {}
            v['overflow_home'] = await page.evaluate(OVERFLOW_JS)
            v['contrast_home'] = await page.evaluate(CONTRAST_JS)
            v['home_cards'] = await page.locator('#v-home .fcard').count()
            v['slots'] = await page.locator('#v-home .slot').count()
            v['slot_done'] = await page.locator('#v-home .slot.done').count()
            v['cards_stat'] = await page.evaluate('PRO.stats.cards')
            v['quiz_stat'] = await page.evaluate('PRO.stats.quiz')

            await page.evaluate("document.getElementById('toast').classList.remove('on')")
            if w == 390:
                await page.screenshot(path=os.path.join(SHOTS, '01-home-390.png'))
                report['shots'].append('01-home-390.png')

            # --- 타이머 ---
            await page.click('#v-home [data-act="timer"]')
            await page.wait_for_selector('#overlay.on')
            t0 = await page.inner_text('#tmTime')
            await page.click('#tmStart')
            await page.wait_for_timeout(1300)
            t1 = await page.inner_text('#tmTime')
            await page.click('#tmStart')  # pause
            await page.wait_for_timeout(500)
            t2 = await page.inner_text('#tmTime')
            await page.wait_for_timeout(800)
            t3 = await page.inner_text('#tmTime')
            v['timer'] = {'t0': t0, 'after1.3s': t1, 'paused': t2, 'still_paused': t3}
            st = await page.evaluate("JSON.parse(localStorage.getItem('pro.v1.timer'))")
            v['timer_store'] = {'running': st['running'], 'remain': st['remain'], 'subject': st['subject']}
            await page.click('#tmFlip')
            flipped = await page.evaluate("document.getElementById('tmCard').classList.contains('show')")
            v['timer_card_flip'] = flipped
            await page.click('#tmKnow')
            marks = await page.evaluate("JSON.parse(localStorage.getItem('pro.v1.cards')||'{}')")
            v['timer_known_saved'] = len(marks) > 0
            await page.evaluate("document.getElementById('toast').classList.remove('on')")
            if w == 390:
                await page.screenshot(path=os.path.join(SHOTS, '02-timer-390.png'))
                report['shots'].append('02-timer-390.png')
            v['contrast_timer'] = await page.evaluate(CONTRAST_JS)
            await page.click('#ovX')
            await page.wait_for_timeout(250)

            # --- 플래시카드 ---
            await page.evaluate("openFlash('미적분Ⅰ','calc-04')")
            await page.wait_for_selector('#overlay.on')
            q = await page.inner_text('.fc-q')
            await page.click('#fcCard')
            fl = await page.evaluate("document.getElementById('fcCard').classList.contains('flip')")
            fields = await page.locator('.fc-field').count()
            v['flash'] = {'q': q[:30], 'flip': fl, 'fields': fields}
            await page.click('#ovFoot [data-fc="next"]')
            v['flash_next'] = (await page.inner_text('.fc-top')).split('·')[0].strip()
            await page.click('#ovX'); await page.wait_for_timeout(200)

            # --- 가림막 ---
            await page.evaluate("openRecall('정치')")
            await page.wait_for_selector('#overlay.on')
            masked = await page.locator('.blk.mask').count()
            f0 = await page.evaluate("getComputedStyle(document.querySelector('.blk.mask .tx')).filter")
            await page.click('.blk.mask')
            revealed = await page.locator('.blk.reveal').count()
            f1 = await page.evaluate("getComputedStyle(document.querySelector('.blk.reveal .tx')).filter")
            v['recall'] = {'masked': masked, 'filter_masked': f0, 'revealed': revealed, 'filter_revealed': f1}
            await page.click('#ovFoot [data-rc="know"]')
            v['recall_store'] = await page.evaluate("JSON.parse(localStorage.getItem('pro.v1.recall')||'{}')")
            v['contrast_recall'] = await page.evaluate(CONTRAST_JS)
            await page.evaluate("document.getElementById('toast').classList.remove('on')")
            if w == 390:
                await page.screenshot(path=os.path.join(SHOTS, '04-recall-390.png'))
                report['shots'].append('04-recall-390.png')
            await page.click('#ovX'); await page.wait_for_timeout(200)

            # --- 랜덤 퀴즈 ---
            await page.evaluate("openQuiz()")
            await page.wait_for_selector('#overlay.on')
            total = await page.evaluate('Q.list.length')
            typ = await page.evaluate('Q.list[Q.i].type')
            if typ == 'mcq':
                idx = await page.evaluate('Q.list[Q.i].a')
                await page.click(f'#ovBody [data-opt="{idx}"]')
            elif typ == 'ox':
                val = await page.evaluate('Q.list[Q.i].a')
                await page.click(f'#ovBody [data-ox="{str(val).lower()}"]')
            else:
                ans = await page.evaluate('Q.list[Q.i].a')
                await page.fill('#qzInput', ans if isinstance(ans, str) else ans[0])
                await page.click('#qzCheck')
            await page.wait_for_timeout(200)
            fb = await page.inner_text('#qzFb')
            v['quiz'] = {'total': total, 'first_type': typ, 'feedback': fb[:80], 'has_trap': '왜 틀리는가' in fb,
                         'score_text': await page.inner_text('.qz-top')}
            await page.evaluate("document.getElementById('toast').classList.remove('on')")
            if w == 390:
                await page.screenshot(path=os.path.join(SHOTS, '03-quiz-390.png'))
                report['shots'].append('03-quiz-390.png')
            v['contrast_quiz'] = await page.evaluate(CONTRAST_JS)
            await page.click('#ovX'); await page.wait_for_timeout(200)

            # --- 테마 ---
            await page.click('#themeBtn')
            await page.wait_for_timeout(300)
            theme = await page.evaluate("document.documentElement.dataset.theme")
            v['theme'] = theme
            v['contrast_light_home'] = await page.evaluate(CONTRAST_JS)
            v['overflow_light'] = await page.evaluate(OVERFLOW_JS)
            await page.evaluate("document.getElementById('toast').classList.remove('on')")
            if w == 1280:
                await page.screenshot(path=os.path.join(SHOTS, '05-home-light-1280.png'))
                report['shots'].append('05-home-light-1280.png')
            await page.click('#themeBtn')  # back to dark
            await page.wait_for_timeout(200)

            # --- 다른 탭/시트 ---
            await page.click('.tab[data-v="matrix"]')
            await page.wait_for_timeout(250)
            v['weeks'] = await page.locator('.week').count()
            v['contrast_matrix'] = await page.evaluate(CONTRAST_JS)
            cells = await page.locator('.cell.d').count()
            v['record_cells'] = cells
            if cells:
                await page.locator('.cell.d').first.click()
                await page.wait_for_timeout(250)
                v['sheet_open'] = await page.evaluate("document.getElementById('sheet').classList.contains('on')")
                await page.click('#shx')
            await page.click('.tab[data-v="subject"]')
            await page.wait_for_timeout(250)
            v['subject_cards'] = await page.locator('.scard').count()
            v['concept_rows'] = await page.locator('.crow').count()
            v['contrast_subject'] = await page.evaluate(CONTRAST_JS)
            await page.evaluate("document.getElementById('toast').classList.remove('on')")
            if w == 1280:
                await page.screenshot(path=os.path.join(SHOTS, '06-subject-1280.png'))
                report['shots'].append('06-subject-1280.png')
            await page.click('.tab[data-v="exam"]')
            await page.wait_for_timeout(200)
            v['exam_has_fixed_text'] = '정치는 정족수' in (await page.inner_text('#v-exam'))
            v['contrast_exam'] = await page.evaluate(CONTRAST_JS)
            await page.click('.tab[data-v="info"]')
            await page.wait_for_timeout(200)
            v['contrast_info'] = await page.evaluate(CONTRAST_JS)
            v['data_counts'] = await page.evaluate("({records:BASE.records.length, days:new Set(BASE.records.map(r=>r.d)).size})")
            v['overflow_info'] = await page.evaluate(OVERFLOW_JS)

            report['views'][label] = v
            await ctx.close()
        await browser.close()

    # 요약
    def fails(v):
        out = []
        for k in ('contrast_home', 'contrast_timer', 'contrast_recall', 'contrast_quiz', 'contrast_light_home',
                  'contrast_matrix', 'contrast_subject', 'contrast_exam', 'contrast_info'):
            if k in v and v[k]['fail']:
                out += [dict(k=k, **f) for f in v[k]['fail']]
        return out
    summary = {'console_errors': len([c for c in report['console'] if c.startswith('error')]),
               'console_all': report['console'][:8], 'pageerrors': report['pageerror'],
               'contrast_failures': {k: fails(v)[:10] for k, v in report['views'].items()},
               'min_contrast': {k: {kk: round(vv['min'], 2) for kk, vv in v.items() if kk.startswith('contrast_') and vv['min'] < 90} for k, v in report['views'].items()},
               'overflow': {k: {kk: v[kk] for kk in v if kk.startswith('overflow')} for k, v in report['views'].items()}}
    json.dump(report, open(os.path.join(ROOT, 'verify-report.json'), 'w'), ensure_ascii=False, indent=1)
    print(json.dumps(summary, ensure_ascii=False, indent=1))
    ok = (summary['console_errors'] == 0 and not summary['pageerrors']
          and all(int(vv['doc']) <= int(vv['vw']) + 1 for v in report['views'].values() for kk, vv in v.items() if kk.startswith('overflow'))
          and not any(summary['contrast_failures'].values()))
    print('RESULT', 'PARTIAL' if not ok else 'PASS')
    return 0 if ok else 1

if __name__ == '__main__':
    sys.exit(asyncio.run(run()))
