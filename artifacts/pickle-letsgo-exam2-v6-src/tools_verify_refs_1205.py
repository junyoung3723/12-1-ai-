#!/usr/bin/env python3
"""2026-12-05 미적분 참고 2회차 반영 검증 — 로컬 빌드/라이브 공용.

확인: 새 회차 2건의 플레이어(핵심 요약·AI 해설·전사본 원문·학습앱) 열림, 새 학습앱 실행,
      선생님 코멘트 목록에 새 코멘트 노출, 콘솔 오류·가로 넘침 0, 스크린샷 저장.
사용: python3 tools_verify_refs_1205.py [url|경로] [태그]
"""
import json, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
WS = os.path.abspath(os.path.join(ROOT, '..', '..', '..'))
TARGET = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '..', 'exam2-full-1019-1201-app.html')
TARGET = TARGET if TARGET.startswith('http') else 'file://' + os.path.abspath(TARGET)
TAG = sys.argv[2] if len(sys.argv) > 2 else 'local'


def tab(page, name):
    page.evaluate("""(nm)=>{const t=[...document.querySelectorAll('.tab')].find(b=>b.textContent.trim().startsWith(nm)); if(t) t.click()}""", name)
    page.wait_for_timeout(700)


def overflow(page):
    return page.evaluate('() => document.documentElement.scrollWidth - window.innerWidth')


def run(pw, w, h, shots=False):
    b = pw.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if w < 500 else 1, locale='ko-KR')
    page = ctx.new_page()
    errs, perrs = [], []
    page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: perrs.append(str(e)))
    c = {'viewport': f'{w}x{h}'}
    page.goto(TARGET, wait_until='load')
    page.wait_for_timeout(1400)
    c['title'] = page.title()
    c['overflow_home'] = overflow(page)
    c['home_meta'] = page.evaluate("() => (document.querySelector('meta[name=description]')||{}).content || ''")
    page.evaluate("() => location.hash = '#/lecture/m1123p9calc'")
    page.wait_for_timeout(900)
    c['A_title'] = (page.text_content('.sheet-title') or '').split('\n')[1].strip() if page.query_selector('.sheet-title') else None
    c['A_ai_len'] = page.evaluate("() => {const n=document.querySelector('.ai-body');return n?n.innerText.length:0}")
    if shots:
        page.screenshot(path=os.path.join(WS, 'downloads', f'exam2_refs_{TAG}_A_ai.png'))
    tab(page, '전사본 원문')
    c['A_raw_len'] = page.evaluate("() => {const n=document.querySelector('.sheet-bd');return n?n.innerText.length:0}")
    tab(page, '학습앱')
    c['A_app_kb'] = page.evaluate("() => {const f=document.querySelector('iframe');return f?Math.round((f.getAttribute('srcdoc')||'').length/1024*10)/10:0}")
    c['A_app_frames_ok'] = page.evaluate("() => !!document.querySelector('iframe')")
    if shots:
        page.screenshot(path=os.path.join(WS, 'downloads', f'exam2_refs_{TAG}_A_app.png'))
    c['A_overflow'] = overflow(page)
    page.evaluate("() => location.hash = '#/lecture/m1201p3calc1'")
    page.wait_for_timeout(900)
    c['B_title'] = (page.text_content('.sheet-title') or '').split('\n')[1].strip() if page.query_selector('.sheet-title') else None
    c['B_ai_len'] = page.evaluate("() => {const n=document.querySelector('.ai-body');return n?n.innerText.length:0}")
    tab(page, '전사본 원문')
    c['B_raw_len'] = page.evaluate("() => {const n=document.querySelector('.sheet-bd');return n?n.innerText.length:0}")
    c['B_overflow'] = overflow(page)
    if shots:
        page.screenshot(path=os.path.join(WS, 'downloads', f'exam2_refs_{TAG}_B_raw.png'))
    # 선생님 코멘트
    page.evaluate("() => location.hash = '#/comments'")
    page.wait_for_timeout(1000)
    c['comments_text_has_new'] = page.evaluate("() => document.body.innerText.includes('교과서 예제 문제와 중간 마무리')")
    c['comments_rows'] = page.evaluate("() => document.querySelectorAll('[data-lec]').length")
    c['comments_total'] = page.evaluate("() => (document.body.innerText.match(/코멘트\\s*(\\d{2,4})건/)||[])[1] || null")
    c['overflow_comments'] = overflow(page)
    if shots:
        page.screenshot(path=os.path.join(WS, 'downloads', f'exam2_refs_{TAG}_comments.png'))
    c['console_errors'] = errs
    c['page_errors'] = perrs
    b.close()
    return c


def main():
    out = []
    with sync_playwright() as pw:
        out.append(run(pw, 390, 844, shots=True))
        out.append(run(pw, 1280, 800))
    ok = all(x['console_errors'] == [] and x['page_errors'] == [] and x['overflow_home'] <= 0 and
             x['A_overflow'] <= 0 and x['B_overflow'] <= 0 and x['overflow_comments'] <= 0 and
             (x['A_ai_len'] or 0) > 500 and (x['B_ai_len'] or 0) > 300 and
             (x['A_raw_len'] or 0) > 5000 and (x['B_raw_len'] or 0) > 500 and
             (x['A_app_kb'] or 0) > 8 and x['A_app_frames_ok'] and x['comments_text_has_new'] and
             '104개' in (x['home_meta'] or '') for x in out)
    print(json.dumps({'ok': ok, 'target': TARGET, 'runs': out}, ensure_ascii=False, indent=1))
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
