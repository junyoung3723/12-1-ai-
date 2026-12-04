import os, shutil
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.abspath(__file__))
T = 'file://' + os.path.join(ROOT, '..', 'exam2-full-1019-1201-app.html')
HOME = '/workspace/downloads/공부앱_unslop_홈.png'
DETAIL = '/workspace/downloads/공부앱_unslop_상세.png'
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox'])
    # 홈 — 모바일(390)
    c = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
    p = c.new_page(); p.goto(T, wait_until='load'); p.wait_for_timeout(1000)
    p.screenshot(path=HOME); c.close()
    # 상세 — 데스크톱 플레이어(AI 해설)
    c = b.new_context(viewport={'width': 1280, 'height': 900}, device_scale_factor=1, locale='ko-KR')
    p = c.new_page(); p.goto(T + '#/lecture/h20261019kor', wait_until='load'); p.wait_for_timeout(1000)
    p.click('.tab[data-tab="ai"]'); p.wait_for_timeout(600)
    p.screenshot(path=DETAIL); c.close()
    b.close()
shutil.copyfile(os.path.join(ROOT, '..', 'exam2-full-1019-1201-app.html'), '/workspace/downloads/태인고_1019_1201_교시별_2차고사_정리앱.html')
print('saved', os.path.getsize(HOME), os.path.getsize(DETAIL))
