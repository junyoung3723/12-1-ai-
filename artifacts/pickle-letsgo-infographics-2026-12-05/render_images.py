# -*- coding: utf-8 -*-
"""인포그래픽 4카드 × 100앱 = 400장을 코드로 렌더한다 (AI 이미지 생성 없음).

data/all.json → HTML 템플릿 → Playwright Chromium 스크린샷(1080×1350) → WebP(q≈80)
산출: img/{subj}/{source_app_id}_{1-4}.webp · img/manifest.json · render-report.json

디자인 규칙(unslop 방향): 평면 배경 1색 · 강조 1색(시험지 주황) · 과목색은 왼쪽 얇은 띠만 ·
폰트 1종(Noto Sans KR) · 크기 4단계(26/34/46/64) · 그라데이션·글로우·장식 이모지 없음.
⚠️/💡 표식은 단순 SVG 선 아이콘으로 그린다.

사용: python3 render_images.py [--only sapp_xxx,...] [--jobs 4]
"""
import argparse, asyncio, html, io, json, os, re, sys, time
from pathlib import Path
from PIL import Image
from playwright.async_api import async_playwright

HERE = Path(__file__).resolve().parent
DATA = HERE / 'data' / 'all.json'
OUT = HERE / 'img'
W, H = 1080, 1350
SUBJ = {'독서와작문': 'kor', '물리학Ⅰ': 'phys', '정치': 'pol', '영어Ⅱ': 'eng', '생명과학Ⅰ': 'bio', '미적분Ⅰ': 'calc'}
STRIPE = {'kor': '#A85A2A', 'phys': '#3E5FA8', 'pol': '#6E4FA0', 'eng': '#2C7A85', 'bio': '#39733F', 'calc': '#A0454E'}
TYPE_KO = {'concept': '개념', 'process': '흐름', 'matrix': '출제 4분면', 'trap_check': '함정 점검'}
FONT = None
for p in [Path.home() / '.fonts/NotoSansKR.ttf', Path('/usr/share/fonts/truetype/noto/NotoSansKR[wght].ttf')]:
    if p.exists():
        FONT = p; break
if not FONT:
    sys.exit('Noto Sans KR 폰트가 없습니다: ~/.fonts/NotoSansKR.ttf 에 설치하세요')

# 색: 배경 #0B0C10 · 글자 #ECEEF2 · 보조 #A9AFBB · 강조(시험지 주황) #F0802E · 면 #14161C · 선 #2A2E37
CSS = """
@font-face{font-family:'K';src:url('file://%s');font-weight:100 900}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:1350px;background:#0B0C10;color:#ECEEF2;font-family:'K',sans-serif;
  -webkit-font-smoothing:antialiased;word-break:keep-all;overflow-wrap:anywhere;line-break:strict}
.pg{position:relative;width:1080px;height:1350px;padding:64px 80px 56px 104px;display:flex;flex-direction:column}
.stripe{position:absolute;left:0;top:0;bottom:0;width:12px}
.top{display:flex;justify-content:space-between;align-items:baseline;font-size:26px;font-weight:600;color:#A9AFBB}
.top .n{color:#F0802E;font-variant-numeric:tabular-nums}
.app{font-size:34px;font-weight:600;line-height:1.4;margin-top:12px}
.hr{height:1px;background:#2A2E37;margin:28px 0}
.kind{font-size:26px;font-weight:700;color:#F0802E;letter-spacing:.06em}
.ttl{font-size:46px;font-weight:800;line-height:1.3;margin-top:8px;letter-spacing:-.01em}
.main{flex:1;min-height:0;margin-top:36px;overflow:hidden;display:flex;flex-direction:column}
.foot{margin-top:28px;padding-top:24px;border-top:1px solid #2A2E37;font-size:26px;color:#A9AFBB;display:flex;justify-content:space-between;gap:24px}
.lab{font-size:26px;font-weight:700;color:#F0802E;letter-spacing:.04em;margin-bottom:10px}
.mut{color:#A9AFBB}
/* concept */
.big{font-size:64px;font-weight:800;line-height:1.32;letter-spacing:-.015em}
.big.m{font-size:46px;line-height:1.42}
.key{margin-top:40px;border:1px solid #2A2E37;border-left:4px solid #F0802E;background:#14161C;padding:28px 32px}
.key p{font-size:34px;line-height:1.5;font-weight:500}
.key p+p{margin-top:14px;padding-top:14px;border-top:1px solid #2A2E37}
.sym{margin-top:32px;font-size:34px;line-height:1.5;color:#A9AFBB}
/* process */
.steps{display:flex;flex-direction:column;gap:0;flex:1}
.st{display:flex;gap:36px;position:relative;padding-bottom:44px}
.st:last-child{padding-bottom:0}
.st .no{flex:0 0 96px;height:96px;border:2px solid #F0802E;display:flex;align-items:center;justify-content:center;
  font-size:46px;font-weight:800;color:#F0802E;border-radius:4px}
.st:not(:last-child)::after{content:'';position:absolute;left:47px;top:104px;bottom:8px;width:2px;background:#2A2E37}
.st .tx{font-size:34px;line-height:1.55;font-weight:500;padding-top:14px}
/* matrix */
.mx{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;flex:1;border:1px solid #2A2E37}
.cell{padding:30px 30px;border:1px solid #2A2E37;display:flex;flex-direction:column;min-height:0}
.cell .q{font-size:26px;font-weight:800;color:#F0802E;letter-spacing:.06em}
.cell .h{font-size:34px;font-weight:800;line-height:1.35;margin-top:10px}
.cell .b{font-size:34px;line-height:1.5;margin-top:12px;color:#D5D9E0}
.mx.s .cell .b{font-size:26px}
/* trap */
.tr{display:flex;gap:28px;padding:28px 0;border-bottom:1px solid #2A2E37}
.tr:first-child{padding-top:0}
.ic{flex:0 0 56px;height:56px;margin-top:2px}
.tr .tx{font-size:34px;line-height:1.52;font-weight:500}
.tip{margin-top:36px;border:2px solid #F0802E;padding:30px 32px;display:flex;gap:28px;border-radius:4px}
.tip .tx{font-size:34px;line-height:1.52;font-weight:600}
/* 여유가 있으면 본문을 한 단계 키운다(34→46) */
.fu .st .tx,.fu .tr .tx,.fu .tip .tx{font-size:46px;line-height:1.42}
.fu .big.m{font-size:64px;line-height:1.32}
.fu .st .tx{padding-top:16px}.fu .st{padding-bottom:56px}
.fu .cell .h{font-size:46px;line-height:1.3}
/* 맞춤 단계: 넘치면 본문 34→26, 큰 문장 64→46 */
.f1 .key p,.f1 .sym,.f1 .st .tx,.f1 .tr .tx,.f1 .tip .tx,.f1 .cell .b{font-size:26px}
.f1 .big{font-size:46px}
.f2 .cell .h{font-size:26px}.f2 .app{font-size:26px}.f2 .big{font-size:34px}
"""

WARN = ('<svg class="ic" viewBox="0 0 56 56" aria-hidden="true"><path d="M28 6 L52 49 H4 Z" fill="none" stroke="#F0802E" '
        'stroke-width="3.5" stroke-linejoin="round"/><path d="M28 22 V35" stroke="#F0802E" stroke-width="4" stroke-linecap="round"/>'
        '<circle cx="28" cy="42" r="2.6" fill="#F0802E"/></svg>')
BULB = ('<svg class="ic" viewBox="0 0 56 56" aria-hidden="true"><path d="M28 6c-9.4 0-17 7.3-17 16.4 0 6 3.2 10.4 6.9 13.7 '
        '1.6 1.4 2.6 3.4 2.6 5.5V44h15v-2.4c0-2.1 1-4.1 2.6-5.5 3.7-3.3 6.9-7.7 6.9-13.7C45 13.3 37.4 6 28 6z" fill="none" '
        'stroke="#F0802E" stroke-width="3.5" stroke-linejoin="round"/><path d="M21 50h14" stroke="#F0802E" stroke-width="3.5" '
        'stroke-linecap="round"/></svg>')

E = lambda s: html.escape(str(s or ''), quote=True)


def parse_mark(t):
    t = t.strip()
    kind = 'tip' if t.startswith('💡') else 'warn'
    t = re.sub(r'^(⚠️|⚠|💡)\s*', '', t)
    m = re.match(r'^([^:：]{1,14})[:：]\s*(.*)$', t)
    lab, body = (m.group(1).strip(), m.group(2).strip()) if m else (('판별 꿀팁' if kind == 'tip' else '오답 함정'), t)
    return kind, lab, body


def strip_step(s):
    return re.sub(r'^\s*Step\s*\d+\s*[:：.]\s*', '', s)


def split_q(q):
    if ' — ' in q:
        h, b = q.split(' — ', 1)
        return h.strip(), b.strip()
    return '', q.strip()


def key_line(c):
    t = c['type']
    if t == 'concept':
        return c['definition']
    if t == 'process':
        return ' → '.join(strip_step(s) for s in c['steps'])
    if t == 'matrix':
        return ' · '.join(f"{k} {split_q(v)[0] or split_q(v)[1]}" for k, v in c['quadrants'].items())
    tips = [parse_mark(x) for x in c['traps'] if x.strip().startswith('💡')]
    return tips[0][2] if tips else parse_mark(c['traps'][-1])[2]


def alt_text(s, c):
    return f"{c['title']} — {key_line(c)}"


def body_html(c):
    t = c['type']
    if t == 'concept':
        d = c['definition']
        rows = [p.strip() for p in re.split(r'\s+\|\s+', c['diagram']) if p.strip()]
        return (f'<div class="lab">정의</div><div class="big {"m" if len(d) > 44 else ""}">{E(d)}</div>'
                f'<div class="key"><div class="lab">핵심 관계</div>{"".join(f"<p>{E(r)}</p>" for r in rows)}</div>'
                f'<div class="sym"><span class="lab" style="margin-right:16px">심볼</span>{E(c["symbol"])}</div>')
    if t == 'process':
        return '<div class="steps">' + ''.join(
            f'<div class="st"><div class="no">{i}</div><div class="tx">{E(strip_step(s))}</div></div>'
            for i, s in enumerate(c['steps'], 1)) + '</div>'
    if t == 'matrix':
        cells = []
        for k in ['Q1', 'Q2', 'Q3', 'Q4']:
            h, b = split_q(c['quadrants'].get(k, ''))
            cells.append(f'<div class="cell"><div class="q">{k}</div>' + (f'<div class="h">{E(h)}</div>' if h else '')
                         + f'<div class="b">{E(b)}</div></div>')
        return '<div class="mx">' + ''.join(cells) + '</div>'
    warns, tips = [], []
    for x in c['traps']:
        k, lab, b = parse_mark(x)
        (tips if k == 'tip' else warns).append((lab, b))
    out = ''.join(f'<div class="tr">{WARN}<div><div class="lab">{E(lab)}</div><div class="tx">{E(b)}</div></div></div>' for lab, b in warns)
    out += ''.join(f'<div class="tip">{BULB}<div><div class="lab">{E(lab)}</div><div class="tx">{E(b)}</div></div></div>' for lab, b in tips)
    return out


def page_html(s, c, code, fit):
    ex = s.get('exam') or {}
    md = ex.get('date', '')[5:].replace('-', '/').lstrip('0')
    exam = f"2차고사 {md}({ex.get('weekday','')}) {ex.get('period','')}교시" if md else '2차고사'
    title = s['app_title']
    title = re.sub(r'^[^·]+·\s*', '', title)  # 과목명은 위 줄에 따로 있다
    return f"""<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>{CSS % FONT}</style></head>
<body><div class="pg {'fu' if fit == -1 else 'f%d' % fit}"><div class="stripe" style="background:{STRIPE[code]}"></div>
<div class="top"><span>{E(s['subject'])} · {E(s['class_date'][5:].replace('-', '/'))} 수업</span><span class="n">{c['card_no']} / 4</span></div>
<div class="app">{E(title)}</div><div class="hr"></div>
<div class="kind">{c['card_no']:02d}  {TYPE_KO[c['type']]}</div><div class="ttl">{E(c['title'])}</div>
<div class="main" id="main">{body_html(c)}</div>
<div class="foot"><span>{E(exam)}</span><span>{E(ex.get('scope',''))}</span></div>
</div></body></html>"""


CHECK_JS = """() => {
  const m = document.getElementById('main');
  const bad = [];
  if (m.scrollHeight > m.clientHeight + 1) bad.push('main-v:' + (m.scrollHeight - m.clientHeight));
  document.querySelectorAll('.main *, .app, .ttl, .foot span, .top span').forEach(e => {
    if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible') bad.push('h:' + e.className);
    const r = e.getBoundingClientRect();
    if (r.right > 1080 - 40 + 1 || r.bottom > 1350) bad.push('out:' + (e.className || e.tagName));
  });
  document.querySelectorAll('.cell').forEach((e, i) => { if (e.scrollHeight > e.clientHeight + 1) bad.push('cell' + (i+1) + ':' + (e.scrollHeight - e.clientHeight)); });
  const pg = document.querySelector('.pg');
  if (pg.scrollHeight > 1350 || document.documentElement.scrollWidth > 1080) bad.push('page');
  return bad;
}"""


async def render_one(page, s, c, code):
    for fit in (-1, 0, 1, 2):
        await page.set_content(page_html(s, c, code, fit), wait_until='load')
        await page.evaluate('document.fonts.ready')
        bad = await page.evaluate(CHECK_JS)
        if not bad:
            break
    png = await page.screenshot(type='png', clip={'x': 0, 'y': 0, 'width': W, 'height': H})
    return png, fit, bad


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', default='')
    ap.add_argument('--jobs', type=int, default=4)
    ap.add_argument('--q', type=int, default=80)
    a = ap.parse_args()
    d = json.load(open(DATA, encoding='utf-8'))
    sets = d['sets']
    only = set(x for x in a.only.split(',') if x)
    todo = [(s, c) for s in sets for c in s['cards'] if not only or s['source_app_id'] in only]
    rep_path = HERE / 'render-report.json'
    report = json.load(open(rep_path)) if (only and rep_path.exists()) else {'cards': {}}
    q = asyncio.Queue()
    for x in todo:
        q.put_nowait(x)
    t0 = time.time()
    async with async_playwright() as p:
        br = await p.chromium.launch()

        async def worker():
            pg = await br.new_page(viewport={'width': W, 'height': H}, device_scale_factor=1)
            while not q.empty():
                s, c = q.get_nowait()
                code = SUBJ[s['subject']]
                png, fit, bad = await render_one(pg, s, c, code)
                fn = OUT / code / f"{s['source_app_id']}_{c['card_no']}.webp"
                fn.parent.mkdir(parents=True, exist_ok=True)
                im = Image.open(io.BytesIO(png)).convert('RGB')
                qq = a.q
                while True:
                    buf = io.BytesIO(); im.save(buf, 'WEBP', quality=qq, method=6)
                    if buf.tell() <= 60 * 1024 or qq <= 60:
                        break
                    qq -= 5
                fn.write_bytes(buf.getvalue())
                report['cards'][fn.name] = {'fit': fit, 'overflow': bad, 'bytes': buf.tell(), 'q': qq}
            await pg.close()

        await asyncio.gather(*[worker() for _ in range(a.jobs)])
        await br.close()
    # manifest — 항상 전체 데이터로 다시 쓴다
    man = {'schema': 'pickle-letsgo-infographic-img/v1', 'generated': d['meta'].get('generated'), 'size': [W, H],
           'format': 'webp', 'base': 'img/', 'apps': {}}
    for s in sets:
        code = SUBJ[s['subject']]
        man['apps'][s['source_app_id']] = {
            'lecture_id': s['lecture_id'], 'subject': s['subject'], 'code': code, 'app_title': s['app_title'],
            'images': [{'card_no': c['card_no'], 'type': c['type'], 'path': f"{code}/{s['source_app_id']}_{c['card_no']}.webp",
                        'alt': alt_text(s, c)} for c in s['cards']]}
    json.dump(man, open(OUT / 'manifest.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    cards = report['cards']
    report['summary'] = {'rendered_now': len(todo), 'total_files': len(cards),
                         'overflow_fail': sorted(k for k, v in cards.items() if v['overflow']),
                         'fit_counts': {str(f): sum(1 for v in cards.values() if v['fit'] == f) for f in (-1, 0, 1, 2)},
                         'over_60kb': sorted(k for k, v in cards.items() if v['bytes'] > 60 * 1024),
                         'bytes_total': sum(v['bytes'] for v in cards.values()), 'seconds': round(time.time() - t0, 1)}
    json.dump(report, open(rep_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(json.dumps(report['summary'], ensure_ascii=False))


if __name__ == '__main__':
    asyncio.run(main())
