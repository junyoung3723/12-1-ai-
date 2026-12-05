#!/usr/bin/env python3
"""v78 표지 이미지 전수 검증 — 로컬 단일본/분할본 공통.

확인 항목
  1) 주요 라우트: 콘솔 오류 0 · 페이지 예외 0 · 가로 넘침 0
  2) #/courses 7과목: 강의 행 수 == 표지 <img> 수, 깨진 이미지 0
  3) #/archive · #/day/<d>: 표지 <img> 깨짐 0
  4) 105회차 전수: #/lecture/<id> 히어로 표지 존재 + complete && naturalWidth>0 (105/105)
  5) 7종 테마: 강의실·플레이어 렌더 · 히어로 흰 글자 · 가로 넘침 0
사용:
  python3 tools_verify_covers_1205.py --file <html> --json <out.json> [--shot <dir>] [--live <base-url>]
"""
import json, os, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
FILE = os.path.join(REPO, 'artifacts', 'exam2-full-1019-1201-app.html')
OUT = os.path.join(ROOT, 'verify-covers-1205.json')
SHOT = '/workspace/work/covers-shots'
BASE = None
argv = sys.argv
for i, a in enumerate(argv):
    if a == '--file': FILE = argv[i + 1]
    if a == '--json': OUT = argv[i + 1]
    if a == '--shot': SHOT = argv[i + 1]
    if a == '--live': BASE = argv[i + 1]
os.makedirs(SHOT, exist_ok=True)

SUBJ = ['독서와작문', '물리학Ⅰ', '정치', '영어Ⅱ', '생명과학', '미적분Ⅰ', '법과사회']
SKINS = ['editorial', 'hix', 'studio', 'sepia', 'crisp', 'midnight', 'folio', 'folio-ivory']
ROUTES = ['#/', '#/courses', '#/archive', '#/scope', '#/tasks', '#/mock', '#/cheat', '#/info4', '#/apps', '#/calendar']

IDS = [x['id'] for x in json.load(open('/workspace/work/covers/lectures_105.json', encoding='utf-8'))]

from playwright.sync_api import sync_playwright

WAIT_IMGS = """async () => {
  // lazy 이미지가 모두 로드될 때까지(최대 12초) 기다린다
  const t0 = Date.now();
  while (Date.now() - t0 < 12000) {
    const pend = Array.from(document.images).filter(i => !i.complete);
    if (!pend.length) return true;
    await new Promise(r => setTimeout(r, 120));
  }
  return false;
}"""

SCROLL = """async () => {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  for (let pass = 0; pass < 4; pass++) {
    for (let y = 0; y < document.documentElement.scrollHeight; y += Math.max(300, innerHeight * 0.7)) {
      window.scrollTo(0, y); await sleep(60);
    }
    await sleep(250);
  }
  // 아직 lazy로 안 뜬 이미지는 하나씩 화면에 올려 강제로 읽게 한다
  for (let round = 0; round < 3; round++) {
    const pend = [...document.images].filter(i => !(i.complete && i.naturalWidth > 0));
    if (!pend.length) break;
    for (const i of pend) { i.scrollIntoView({ block: 'center' }); await sleep(45); }
    await sleep(400);
  }
  window.scrollTo(0, 0); await sleep(120);
}"""


def probe(pg):
    return pg.evaluate("""() => {
      const imgs = Array.from(document.querySelectorAll('img'));
      const bad = imgs.filter(i => !(i.complete && i.naturalWidth > 0))
        .map(i => ({src: (i.currentSrc || i.src || '').slice(0, 60), cls: i.className, alt: i.alt}));
      const rows = document.querySelectorAll('.lecture').length;
      const rowImgs = document.querySelectorAll('.lecture img').length;
      const hero = document.querySelector('.pl-hero img');
      return {
        imgs: imgs.length, broken: bad, rows: rows, rowImgs: rowImgs,
        hero: !!hero, heroOk: hero ? (hero.complete && hero.naturalWidth > 0) : false,
        heroBox: hero ? (() => { const r = hero.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })() : null,
        overflow: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)
      };
    }""")


def main():
    out = {'file': FILE, 'live': BASE, 'bytes': os.path.getsize(FILE) if not BASE else None,
           'routes': {}, 'subjects': {}, 'lectures': {}, 'skins': {}, 'console': [], 'pageerrors': [], 'shots': []}
    url = (BASE.rstrip('/') + '/') if BASE else ('file://' + FILE)
    fails = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        for label, vw, vh in [('desktop', 1440, 900), ('mobile', 390, 844)]:
            ctx = b.new_context(viewport={'width': vw, 'height': vh})
            pg = ctx.new_page()
            pg.on('console', lambda m: out['console'].append({'view': label, 'type': m.type, 'text': m.text[:200]}) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: out['pageerrors'].append({'view': label, 'err': str(e)[:300]}))
            pg.set_default_timeout(30000)

            for r in ROUTES:
                pg.goto(url + r, wait_until='load')
                pg.wait_for_timeout(250)
                pg.evaluate(SCROLL)
                pg.evaluate(WAIT_IMGS)
                d = probe(pg)
                out['routes'][label + ' ' + r] = d
                if d['broken'] or d['overflow']:
                    fails.append((label, r, len(d['broken']), d['overflow']))
                if label == 'desktop' and r in ('#/', '#/courses', '#/archive'):
                    pg.screenshot(path=os.path.join(SHOT, 'v78-%s-%s.png' % (label, r.strip('#/') or 'home')))
                    out['shots'].append('v78-%s-%s.png' % (label, r.strip('#/') or 'home'))

            for s in SUBJ:
                pg.goto(url + '#/course/' + s, wait_until='load')
                pg.wait_for_timeout(250)
                pg.evaluate(SCROLL)
                pg.evaluate(WAIT_IMGS)
                d = probe(pg)
                out['subjects'][label + ' ' + s] = d
                if d['broken'] or d['overflow'] or d['rows'] != d['rowImgs']:
                    fails.append((label, s, len(d['broken']), d['overflow'], d['rows'], d['rowImgs']))

            # 105회차 히어로 전수
            pg.goto(url + '#/courses', wait_until='load')
            pg.wait_for_timeout(200)
            okn = 0
            for lid in IDS:
                pg.evaluate("id => { location.hash = '#/lecture/' + id; }", lid)
                pg.wait_for_timeout(110)
                st = pg.evaluate("""() => {
                  const h = document.querySelector('.pl-hero img');
                  return {hero: !!h, ok: h ? (h.complete && h.naturalWidth > 0) : false};
                }""")
                if st['hero'] and not st['ok']:      # 파일(covers/*.jpg) 로드가 늦는 경우 한 번 더 기다린다
                    pg.wait_for_timeout(700)
                    st = pg.evaluate("""() => {
                      const h = document.querySelector('.pl-hero img');
                      return {hero: !!h, ok: h ? (h.complete && h.naturalWidth > 0) : false};
                    }""")
                out['lectures'][label + ' ' + lid] = st
                if st['hero'] and st['ok']:
                    okn += 1
                else:
                    fails.append((label, 'lecture ' + lid, st))
            out['lectureCoverage_' + label] = okn

            for sk in SKINS:
                pg.goto(url + '#/', wait_until='load')
                pg.wait_for_timeout(200)
                pg.evaluate("s => { try { localStorage.setItem('vet.v6.skin3', s); localStorage.setItem('v6.skin3', s); } catch (e) {} }", sk)
                pg.evaluate("""s => { document.documentElement.setAttribute('data-skin', s);
                  const d = document.querySelector('.skindd'); if (d) d.open = false; }""", sk)
                pg.goto(url + '#/course/' + SUBJ[0], wait_until='load')
                pg.wait_for_timeout(200)
                pg.evaluate(SCROLL)
                pg.evaluate(WAIT_IMGS)
                c1 = probe(pg)
                pg.evaluate("() => { location.hash = '#/lecture/h20261008p6bio'; }")
                pg.wait_for_timeout(350)
                c2 = pg.evaluate("""() => {
                  const h = document.querySelector('.pl-hero img'), t = document.querySelector('.pl-hero-txt h2');
                  return {hero: !!h, heroOk: h ? (h.complete && h.naturalWidth > 0) : false,
                          color: t ? getComputedStyle(t).color : '',
                          overflow: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
                          heroH: h ? Math.round(h.getBoundingClientRect().height) : 0};
                }""")
                out['skins'][label + ' ' + sk] = {'course': {'rows': c1['rows'], 'imgs': c1['rowImgs'], 'broken': len(c1['broken']), 'overflow': c1['overflow']}, 'lecture': c2}
                if c1['broken'] or c2['overflow'] or not c2['heroOk']:
                    fails.append((label, 'skin ' + sk, len(c1['broken']), c2))
                if label == 'desktop':
                    pg.screenshot(path=os.path.join(SHOT, 'v78-theme-%s-lecture.png' % sk))
                    out['shots'].append('v78-theme-%s-lecture.png' % sk)

            pg.goto(url + '#/lecture/h20261008p6bio', wait_until='load')
            pg.wait_for_timeout(500)
            pg.screenshot(path=os.path.join(SHOT, 'v78-%s-lecture.png' % label))
            out['shots'].append('v78-%s-lecture.png' % label)
            pg.goto(url + '#/', wait_until='load')
            pg.wait_for_timeout(900)
            pg.screenshot(path=os.path.join(SHOT, 'v78-%s-home.png' % label))
            out['shots'].append('v78-%s-home.png' % label)
            ctx.close()
        b.close()
    out['fails'] = fails
    json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('routes', len(out['routes']), '| console errors', len(out['console']), '| pageerrors', len(out['pageerrors']))
    print('coverage', {k: v for k, v in out.items() if k.startswith('lectureCoverage')})
    print('fails', len(fails))
    for f in fails[:8]:
        print('  FAIL', f)


if __name__ == '__main__':
    main()
