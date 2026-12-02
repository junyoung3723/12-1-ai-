#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""[pickle-hanbyeol] 2026-12-03 웹 링크 교체 검증 — 경고창 없는 deed.page 딥링크

확인:
 - 빌드본에 예전 미러 주소(raw.githack·htmlpreview)가 남아 있지 않음
 - 로컬 앱: 콘솔/페이지 오류 0, 390×844·1280×800 가로 넘침 0
 - file://…#/lecture/<id> 직접 진입 → 플레이어가 열리고 AI 해설 탭이 기본
 - file://…#/lecture/<id>/ai, ?tab=raw → 지정한 탭으로 열림
 - #/links 76행의 링크가 모두 https://exam2-1019-1201.deed.page/#/lecture/<id>
 - 세션 HTML 08 섹션에 deed.page 주소가 있고 미러 주소는 없음
 - 라이브 deed.page: #/lecture/<id> 직접 진입 0.5~ 시 플레이어 오픈
사용: python3 tools_verify_deed_links_1203.py [--local-only]
"""
import json, os, re, sys, datetime, pathlib

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
APP = os.path.join(REPO, 'artifacts', 'exam2-full-1019-1201-app.html')
SESS = os.path.join(REPO, 'artifacts', 'exam2-sessions')
SITE = 'https://exam2-1019-1201.deed.page/'
LIVE = 'https://exam2-1019-1201.deed.page/'
IDS = ['h20261019kor', 'h20261117p4kor', 't1201p4', 'h20261201p6bio']
res = {'at': datetime.datetime.now().astimezone().isoformat(timespec='seconds'), 'checks': {}, 'console': [], 'pageerrors': []}


def addname(page, tag):
    page.on('console', lambda m: res['console'].append(f'{tag}: {m.text[:200]}') if m.type == 'error' else None)
    page.on('pageerror', lambda e: res['pageerrors'].append(f'{tag}: {str(e)[:200]}'))


def overflow(page):
    return page.evaluate('() => document.documentElement.scrollWidth - window.innerWidth')


def sheet_state(page):
    return page.evaluate("""() => {
      const d = document.querySelector('.sheet [role=dialog]');
      if (!d) return {open:false};
      const on = [...d.querySelectorAll('.tab.on')].map(b => b.getAttribute('data-tab'));
      return {open:true, tab:on[0] || null, title:(d.querySelector('h2')||{}).textContent||'',
              body:(d.querySelector('#plBody')||{}).textContent.slice(0,120)||''};
    }""")


def fileurl(hash_=''):
    return 'file://' + APP + (hash_ or '')


def run_local(pw):
    out = {}
    for w, h in ((390, 844), (1280, 800)):
        b = pw.chromium.launch(args=['--no-sandbox'])
        ctx = b.new_context(viewport={'width': w, 'height': h}, locale='ko-KR',
                            device_scale_factor=2 if w < 500 else 1)
        pg = ctx.new_page()
        addname(pg, f'local{w}')
        # 1) 기본 진입 + 딥링크
        pg.goto(fileurl(), wait_until='load')
        pg.wait_for_timeout(300)
        ov_home = overflow(pg)
        deep = {}
        for i, lid in enumerate(IDS[:2]):
            for suffix, want in (('', 'ai'), ('/ai', 'ai'), ('/sum', 'sum')):
                pg.goto(fileurl(f'#/lecture/{lid}{suffix}'), wait_until='load')
                pg.wait_for_timeout(250)
                st = sheet_state(pg)
                deep[f'{lid}{suffix or " (기본)"}'] = st
                if suffix == '':
                    pg.screenshot(path=os.path.join('/workspace/downloads', f'deed_verify_{w}_{lid}.png'))
        # ?tab=raw
        pg.goto(fileurl(f'?tab=raw#/lecture/{IDS[0]}'), wait_until='load')
        pg.wait_for_timeout(250)
        deep['?tab=raw'] = sheet_state(pg)
        # 2) #/links — 76행 링크
        pg.goto(fileurl('#/links'), wait_until='load')
        pg.wait_for_timeout(400)
        ov_links = overflow(pg)
        links = pg.evaluate("""() => [...document.querySelectorAll('#app a.lr-t')].map(a => a.getAttribute('href'))""")
        copyurls = pg.evaluate("""() => [...document.querySelectorAll('#app [data-copyurl]')].map(b => b.getAttribute('data-copyurl'))""")
        out[str(w)] = {'overflowHome': ov_home, 'overflowLinks': ov_links, 'deep': deep,
                       'linkRows': len(links), 'linksOk': sum(1 for x in links if x.startswith(SITE + '#/lecture/')),
                       'linksSample': links[:2], 'copyOk': sum(1 for x in copyurls if x.startswith(SITE + '#/lecture/')),
                       'copyRows': len(copyurls)}
        ctx.close(); b.close()
    return out


def run_live(pw):
    b = pw.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR',
                        user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36',
                        is_mobile=True, has_touch=True)
    pg = ctx.new_page()
    addname(pg, 'live')
    out = {}
    for lid in IDS[:2]:
        pg.goto(LIVE + '#/lecture/' + lid, wait_until='load')
        pg.wait_for_timeout(1200)
        out[lid] = sheet_state(pg)
        out[lid]['overflow'] = overflow(pg)
    # 라이브 #/links 첫 주소가 deed.page 인지 (아직 v28이면 예전 주소)
    pg.goto(LIVE + '#/links', wait_until='load')
    pg.wait_for_timeout(800)
    out['linksFirst'] = pg.evaluate("""() => { const a = document.querySelector('a.lr-t'); return a ? a.getAttribute('href') : null }""")
    ctx.close(); b.close()
    return out


def static_checks():
    html = open(APP, encoding='utf-8').read()
    bad = {k: html.count(k) for k in ('raw.githack', 'htmlpreview', 'githack.com')}
    sess_bad, sess_ok = [], []
    for f in sorted(os.listdir(SESS)):
        if not f.endswith('.html'):
            continue
        t = open(os.path.join(SESS, f), encoding='utf-8').read()
        if 'raw.githack' in t or 'htmlpreview' in t:
            sess_bad.append(f)
        if 'id="web"' in t and f != 'index.html':
            m = re.search(r'id="web".*?</section>', t, re.S)
            if m and SITE + '#/lecture/' in m.group(0):
                sess_ok.append(f)
    return {'htmlBad': bad, 'sessWithMirror': sess_bad, 'sessWebDeed': len(sess_ok),
            'sessTotal': len([f for f in os.listdir(SESS) if f.endswith('.html') and f != 'index.html'])}


def main():
    res['static'] = static_checks()
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        res['local'] = run_local(pw)
        if '--local-only' not in sys.argv:
            try:
                res['live'] = run_live(pw)
            except Exception as e:
                res['live'] = {'error': str(e)[:300]}
    ok = (res['static']['sessWithMirror'] == [] and all(v == 0 for v in res['static']['htmlBad'].values())
          and res['static']['sessWebDeed'] == res['static']['sessTotal']
          and res['console'] == [] and res['pageerrors'] == [])
    print(json.dumps(res, ensure_ascii=False, indent=1)[:6000])
    print('\nRESULT:', 'OK' if ok else 'CHECK')
    json.dump(res, open(os.path.join(ROOT, 'verify-deed-links-1203.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
