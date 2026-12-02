#!/usr/bin/env python3
"""세션(교시)별 단일 HTML 생성기 — 2026-12-02 (pickle-hanbyeol)

통합 앱(artifacts/exam2-full-1019-1201-app.html)과 같은 데이터(raw/courses/origins/base)로
**회차 하나 = HTML 파일 하나**를 만든다. 파일 안에는 해시 라우터가 없어서
버튼을 눌러도 첫 화면으로 되돌아가지 않는다.

사용:
  python3 build_sessions.py            # artifacts/exam2-sessions/ 생성
  python3 build_sessions.py --check    # 데이터만 검사
"""
import json, os, sys, re, html
from urllib.parse import quote

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
INCLUDE = os.path.join(REPO, 'artifacts', 'pickle-hanbyeol-exam2-integrated-src')
OUT = os.path.join(REPO, 'artifacts', 'exam2-sessions')

ORDER = ['독서와작문', '물리학Ⅰ', '정치', '영어Ⅱ', '생명과학', '미적분Ⅰ']
SHORT = {'독서와작문': '독', '물리학Ⅰ': '물', '정치': '정', '영어Ⅱ': '영', '생명과학': '생', '미적분Ⅰ': '미'}
C = {'독서와작문': '#c2410c', '물리학Ⅰ': '#1d4ed8', '정치': '#6d28d9', '영어Ⅱ': '#0e7490', '생명과학': '#15803d', '미적분Ⅰ': '#b91c1c'}
WD = ['월', '화', '수', '목', '금', '토', '일']
AI_MARK = ' <em class="ai">AI</em>'
MIRROR = 'https://raw.githack.com/junyoung3723/12-1-ai-/main/artifacts/exam2-sessions/'
CANON = 'https://junyoung3723.github.io/12-1-ai-/artifacts/exam2-sessions/'
PROXY = 'https://htmlpreview.github.io/?https://raw.githubusercontent.com/junyoung3723/12-1-ai-/main/artifacts/exam2-sessions/'

esc = lambda s: html.escape(str(s if s is not None else ''), quote=True)
nf = lambda n: format(int(n or 0), ',')


def dlabel(iso):
    y, m, d = iso.split('-')
    import datetime
    wd = WD[datetime.date(int(y), int(m), int(d)).weekday()]
    return f"{int(m)}월 {int(d)}일({wd})"


def js_json(obj):
    s = json.dumps(obj, ensure_ascii=False, separators=(',', ':'))
    return s.replace('</', '<\\/').replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')


APP_GUARD = ("<script>(function(){try{document.addEventListener(\"submit\",function(e){"
             "if(e.cancelable!==false){e.preventDefault();}},true);}catch(err){}})();</scr" + "ipt>")


def load():
    raw = json.load(open(os.path.join(ROOT, 'data', 'raw.json'), encoding='utf-8'))
    courses = json.load(open(os.path.join(ROOT, 'data', 'courses.json'), encoding='utf-8'))
    origins = json.load(open(os.path.join(ROOT, 'data', 'origins.json'), encoding='utf-8'))
    ai_path = os.path.join(ROOT, 'data', 'ai_notes.json')
    ai = json.load(open(ai_path, encoding='utf-8')) if os.path.exists(ai_path) else {}
    base = json.load(open(os.path.join(INCLUDE, 'base.json'), encoding='utf-8'))
    pro = {}
    for f in sorted(os.listdir(os.path.join(INCLUDE, 'data'))):
        if not f.endswith('.json') or f in ('raw.json', 'extras.json'):
            continue
        d = json.load(open(os.path.join(INCLUDE, 'data', f), encoding='utf-8'))
        pro[d['subj']] = d
    T = {t['id']: t for t in raw['transcripts'] if t['subject'] in ORDER}
    CH = {}
    for c in courses['courses']:
        for ch in c['chapters']:
            for lid in ch['lectures']:
                CH[lid] = ch
    lec = [t for t in T.values() if lid_ok(t, courses)]
    return raw, courses, origins, base, pro, T, CH, lec, ai


def lid_ok(t, courses):
    return True


def outline(body):
    lines = [l.strip() for l in str(body or '').split('\n')]
    out = []
    for l in lines:
        if re.match(r'^#{1,4}\s*\S', l):
            out.append(re.sub(r'^#{1,4}\s*', '', l)[:80])
        elif len(out) < 8 and re.match(r'^(?:\d+[.)]\s*|[-•▪◦]\s*)\S', l) and len(l) < 60:
            out.append(re.sub(r'^(?:\d+[.)]\s*|[-•▪◦]\s*)', '', l))
        if len(out) >= 8:
            break
    return out[:8]


def excerpt(body, n=1400):
    t = str(body or '').strip()
    return t[:n] + ('…' if len(t) > n else '')


CSS = """
:root{--paper:#f5f3ee;--surface:#fffefa;--surface2:#faf8f2;--ink:#20251f;--ink2:#3f463c;--muted:#71776f;--line:#e3e0d6;--line2:#efece3;--acc:#2f5140;--acc2:#e8f0e9;--ok:#15803d;--warn:#b45309;--miss:#78716c;--sh:0 10px 30px rgba(38,43,35,.06);--r:16px}
@media (prefers-color-scheme:dark){:root{--paper:#141613;--surface:#1b1e1a;--surface2:#20241f;--ink:#e8e6df;--ink2:#cfccc2;--muted:#9aa096;--line:#2e332c;--line2:#262a24;--acc:#9dc9ab;--acc2:#233026;--sh:0 10px 30px rgba(0,0,0,.35)}}
html[data-theme="light"]{--paper:#f5f3ee;--surface:#fffefa;--surface2:#faf8f2;--ink:#20251f;--ink2:#3f463c;--muted:#71776f;--line:#e3e0d6;--line2:#efece3;--acc:#2f5140;--acc2:#e8f0e9;--sh:0 10px 30px rgba(38,43,35,.06)}
html[data-theme="dark"]{--paper:#141613;--surface:#1b1e1a;--surface2:#20241f;--ink:#e8e6df;--ink2:#cfccc2;--muted:#9aa096;--line:#2e332c;--line2:#262a24;--acc:#9dc9ab;--acc2:#233026;--sh:0 10px 30px rgba(0,0,0,.35)}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.7 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,sans-serif;overflow-wrap:anywhere;word-break:break-word}
a{color:inherit}
.top{position:sticky;top:0;z-index:30;display:flex;align-items:center;gap:10px;padding:10px 16px;background:color-mix(in srgb,var(--paper) 88%,transparent);backdrop-filter:blur(12px);border-bottom:1px solid var(--line)}
.top .back{text-decoration:none;font-size:13px;font-weight:700;color:var(--acc);padding:6px 10px;border:1px solid var(--line);border-radius:10px;background:var(--surface)}
.top .who{font-size:12px;color:var(--muted);margin-left:auto;letter-spacing:.02em}
.icon{border:1px solid var(--line);background:var(--surface);color:var(--ink);width:34px;height:34px;border-radius:10px;font-size:15px;cursor:pointer}
.wrap{max-width:820px;margin:0 auto;padding:0 18px 90px}
.hero{padding:26px 0 18px;border-bottom:1px solid var(--line2)}
.kicker{font-size:12.5px;letter-spacing:.06em;font-weight:700;color:var(--acc);text-transform:none}
h1{font-size:clamp(22px,5.2vw,30px);line-height:1.32;margin:8px 0 12px;letter-spacing:-.02em}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.chip{font-size:11.5px;padding:4px 9px;border:1px solid var(--line);border-radius:999px;color:var(--ink2);background:var(--surface2);white-space:normal;max-width:100%}
.chip.ok{border-color:#bfe3c9;background:#eaf6ee;color:#166534}
.chip.part{border-color:#f3dfb3;background:#fdf3df;color:#92400e}
.chip.miss{background:var(--surface2);color:var(--muted)}
html[data-theme="dark"] .chip.ok{background:#1d2f23;color:#8ed3a3;border-color:#2f4d38}
html[data-theme="dark"] .chip.part{background:#33290f;color:#f0c680;border-color:#54401a}
.pager{display:flex;gap:8px;padding:14px 0 0}
.pager a,.pager span{flex:1;text-align:center;font-size:13px;padding:9px 10px;border:1px solid var(--line);border-radius:11px;background:var(--surface);text-decoration:none;color:var(--ink2)}
.pager span{opacity:.45}
section.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:18px 18px 16px;margin:16px 0;box-shadow:var(--sh)}
section.card>h2{font-size:15px;margin:0 0 10px;letter-spacing:-.01em;display:flex;align-items:center;gap:8px}
section.card>h2 .n{font-size:11px;color:var(--muted);font-weight:700;border:1px solid var(--line);border-radius:6px;padding:1px 6px}
.lead{font-size:14.5px;color:var(--ink2);white-space:pre-wrap;margin:0}
ol.toc{margin:0;padding-left:18px;font-size:13.5px;color:var(--ink2)}
ol.toc li{margin:3px 0}
ul.focus{margin:0;padding:0;list-style:none;display:grid;gap:8px}
ul.focus li{font-size:13.5px;line-height:1.62;color:var(--ink2);padding:10px 12px;background:var(--surface2);border:1px solid var(--line2);border-left:3px solid var(--acc);border-radius:10px}
ul.focus li b{color:var(--ink)}
.ai-line{display:flex;gap:9px;align-items:flex-start;font-size:15px;line-height:1.6;font-weight:700;padding:13px 14px;border:1px solid var(--line);border-radius:12px;background:linear-gradient(135deg,rgba(47,81,64,.07),rgba(20,120,120,.06));margin-bottom:12px}
.ai-line .tag{flex:none;font-size:10.5px;font-weight:800;padding:4px 8px;border-radius:7px;background:var(--acc);color:#fff;white-space:nowrap}
.ai-body p{margin:0 0 10px;font-size:14px;line-height:1.85;color:var(--ink2)}
.ai-body p:last-child{margin-bottom:0}
ul.trap li{border-left-color:#b45309}
ul.trap li::marker{color:#b45309}
.urlbox{padding:13px 14px;border:1px solid var(--line);border-radius:12px;background:var(--surface2);margin:10px 0}
.urlbox .ub-t{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:8px}
.urlbox .ub-t b{font-size:13px}
.urlbox code{display:block;font:12px/1.6 ui-monospace,SFMono-Regular,Menlo,"D2Coding",monospace;color:var(--ink2);word-break:break-all;background:var(--surface);border:1px solid var(--line);border-radius:9px;padding:8px 10px}
.note{font-size:12px;color:var(--muted);margin-top:10px}
.row{display:flex;flex-wrap:wrap;gap:8px}
.btn{display:inline-flex;align-items:center;gap:6px;font:inherit;font-size:13px;padding:8px 13px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--ink);cursor:pointer;text-decoration:none}
.btn.pri{background:var(--acc);color:#fff;border-color:var(--acc);font-weight:700}
html[data-theme="dark"] .btn.pri{color:#0f1512}
.btn:active{transform:translateY(1px)}
.apps{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:10px}
.apps .btn.on{background:var(--acc2);border-color:var(--acc);font-weight:700}
.frame{position:relative;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--surface2)}
.frame iframe{display:block;width:100%;height:70vh;min-height:420px;border:0;background:#fff}
.empty{font-size:13px;color:var(--muted);padding:14px;border:1px dashed var(--line);border-radius:12px;text-align:center}
.q{border:1px solid var(--line);border-radius:12px;padding:12px 13px;margin:10px 0;background:var(--surface2)}
.q .qt{font-size:11.5px;color:var(--muted);margin-bottom:5px}
.q .qq{font-size:14px;font-weight:650;line-height:1.6;margin-bottom:9px}
.opt{display:flex;gap:8px;width:100%;text-align:left;font:inherit;font-size:13.5px;padding:9px 11px;margin:5px 0;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink);cursor:pointer}
.opt .oi{font-weight:700;color:var(--acc)}
.opt.right{border-color:#86c79a;background:#eaf6ee;color:#14532d}
.opt.wrong{border-color:#e8b4ad;background:#fdecea;color:#7f1d1d}
.why{font-size:13px;line-height:1.62;color:var(--ink2);margin-top:8px;padding:10px 12px;background:var(--surface);border:1px solid var(--line);border-radius:10px}
.why b{color:var(--ink)}
details.raw{border:1px solid var(--line);border-radius:12px;background:var(--surface2)}
details.raw>summary{cursor:pointer;padding:12px 14px;font-size:13.5px;font-weight:700;color:var(--acc)}
pre.raw{margin:0;padding:0 14px 14px;font:13px/1.72 ui-monospace,SFMono-Regular,"D2Coding",Menlo,monospace;white-space:pre-wrap;word-break:break-word;color:var(--ink2);max-height:70vh;overflow:auto}
.links{display:grid;gap:8px}
.link{display:flex;align-items:center;gap:10px;text-decoration:none;padding:11px 12px;border:1px solid var(--line);border-radius:11px;background:var(--surface2)}
.link .tag{font-size:10.5px;font-weight:800;letter-spacing:.04em;padding:3px 7px;border-radius:6px;background:var(--acc);color:#fff}
.link .tag.bz{background:#7c3aed}
.link b{font-size:13.5px;display:block;line-height:1.4}
.link .sub{font-size:11.5px;color:var(--muted);word-break:break-all}
.foot{margin-top:26px;border-top:1px solid var(--line);padding-top:16px;font-size:12px;color:var(--muted);line-height:1.7}
@media (max-width:420px){section.card{padding:15px 14px 13px;border-radius:14px}.wrap{padding:0 12px 80px}}
@media print{.top,.pager,.btn,.apps{display:none}section.card{box-shadow:none;break-inside:avoid}}
"""

JS = """
(function(){
  var K='sess.';
  function get(k,d){try{var v=localStorage.getItem(K+k);return v==null?d:JSON.parse(v)}catch(e){return d}}
  function set(k,v){try{localStorage.setItem(K+k,JSON.stringify(v))}catch(e){}}
  document.documentElement.setAttribute('data-theme',get('theme','light'));
  var tb=document.getElementById('themeBtn');
  function paintT(){tb.textContent=document.documentElement.getAttribute('data-theme')==='dark'?'☀':'☾'}
  paintT();
  tb.addEventListener('click',function(){
    var t=document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark';
    document.documentElement.setAttribute('data-theme',t);set('theme',t);paintT();
  });
  // 학습앱 전환 — 페이지 이동 없이 iframe 문서만 바꾼다.
  var apps=window.__APPS__||[];
  document.querySelectorAll('[data-app]').forEach(function(b){
    b.addEventListener('click',function(){
      var a=apps.filter(function(x){return x.id===b.getAttribute('data-app')})[0];
      var host=document.getElementById('appHost');
      if(!a||!host) return;
      host.innerHTML='';
      var f=document.createElement('iframe');
      f.title=a.name||'학습앱';
      f.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms allow-popups allow-modals');
      f.srcdoc=a.html;
      host.appendChild(f);
      document.querySelectorAll('[data-app]').forEach(function(x){x.classList.toggle('on',x===b)});
    });
  });
  // 웹 주소 복사 (이 회차의 링크)
  document.querySelectorAll('[data-copyurl]').forEach(function(b){
    b.addEventListener('click',function(){
      var u=b.getAttribute('data-copyurl');
      function done(){var t=b.textContent;b.textContent='복사됨 ✓';setTimeout(function(){b.textContent=t},1400)}
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(u).then(done).catch(function(){})}
    });
  });
  // 퀴즈 — 정답을 누르면 그 자리에서 해설이 열린다.
  document.querySelectorAll('.q').forEach(function(q){
    q.querySelectorAll('[data-opt]').forEach(function(b){
      b.addEventListener('click',function(){
        if(q.dataset.done) return; q.dataset.done='1';
        var a=Number(q.dataset.a), pick=Number(b.getAttribute('data-opt'));
        q.querySelectorAll('[data-opt]').forEach(function(x){
          var v=Number(x.getAttribute('data-opt'));
          if(v===a) x.classList.add('right'); else if(v===pick) x.classList.add('wrong');
        });
        var w=q.querySelector('.why'); if(w) w.hidden=false;
        var arr=get('wrong',[]); if(pick!==a){arr.push(q.dataset.id);set('wrong',arr.slice(-200))}
      });
    });
  });
  // 읽음 표시
  var rb=document.getElementById('readBtn');
  if(rb){var id=rb.getAttribute('data-read');
    function paint(){var on=(get('read',[])||[]).indexOf(id)>=0;rb.textContent=on?'✓ 읽음':'읽음 표시';rb.classList.toggle('pri',on)}
    paint();
    rb.addEventListener('click',function(){
      var arr=get('read',[])||[]; var i=arr.indexOf(id);
      if(i>=0) arr.splice(i,1); else arr.push(id);
      set('read',arr); paint();
    });
  }
  // 전사본 복사
  var cb=document.getElementById('copyBtn');
  if(cb){cb.addEventListener('click',function(){
    var el=document.getElementById('rawBody'); if(!el) return;
    var t=el.textContent;
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(function(){cb.textContent='복사됨 ✓';setTimeout(function(){cb.textContent='전문 복사'},1500)}).catch(function(){cb.textContent='복사 실패'})}
    else{var r=document.createRange();r.selectNodeContents(el);var s=getSelection();s.removeAllRanges();s.addRange(r);cb.textContent='선택됨 — 길게 눌러 복사'}
  })}
})();
"""


def _ai_section(n):
    if not n:
        return ('\n  <section class="card" id="ai"><h2><span class="n">02</span>AI 선생님 해설</h2>'
                '<div class="empty">이 회차의 AI 해설은 아직 준비 중입니다. 핵심 요약과 전사본 원문으로 복습하세요.</div></section>')
    paras = [p for p in str(n.get('concept', '')).split('\n\n') if p.strip()]
    body = ''.join(f'<p>{p}</p>' for p in paras)
    pts = ''.join(f'<li>{x}</li>' for x in (n.get('points') or []))
    trp = ''.join(f'<li>{x}</li>' for x in (n.get('traps') or []))
    mem = ''.join(f'<li>{x}</li>' for x in (n.get('memo') or []))
    return f"""
  <section class="card" id="ai">
    <h2><span class="n">02</span>AI 선생님 해설 <span class="chip">개념 · 포인트 · 함정 · 암기</span></h2>
    <div class="ai-line"><span class="tag">한 줄</span><span>{esc(n.get('line', ''))}</span></div>
    <div class="ai-body">{body}</div>
    <div class="note" style="margin:14px 0 6px"><b style="color:var(--ink)">출제 포인트</b></div>
    <ul class="focus">{pts}</ul>
    <div class="note" style="margin:14px 0 6px"><b style="color:var(--ink)">함정 · 오답 주의</b></div>
    <ul class="focus trap">{trp}</ul>
    <div class="note" style="margin:14px 0 6px"><b style="color:var(--ink)">한눈에 외우는 요약 · 연결 팁</b></div>
    <ul class="focus">{mem}</ul>
    <div class="note">AI 해설은 수업 전사·범위표를 바탕으로 정리한 학습용 요약입니다. 판서·교재와 함께 확인하세요.</div>
  </section>"""


def _web_section(t):
    mid = quote(str(t['id']), safe='')
    m = MIRROR + mid + '.html'
    c = CANON + mid + '.html'
    x = PROXY + mid + '.html'
    return f"""
  <section class="card" id="web">
    <h2><span class="n">08</span>이 수업의 웹 주소</h2>
    <p class="lead" style="font-size:13.5px;margin-bottom:6px">이 페이지가 곧 파일 하나이고, 아래 주소로 언제든 다시 열 수 있습니다. 친구에게 보내거나 노트에 붙여 두세요.</p>
    <div class="urlbox"><div class="ub-t"><b>지금 바로 열리는 주소</b><span class="chip">미러 · 첫 방문에 안내 한 번</span></div>
      <code>{esc(m)}</code>
      <div class="row" style="margin-top:10px"><a class="btn pri" href="{esc(m)}" target="_blank" rel="noopener noreferrer">새 탭에서 열기 ↗</a>
      <button class="btn" data-copyurl="{esc(m)}">주소 복사</button></div></div>
    <div class="urlbox"><div class="ub-t"><b>대체 주소</b><span class="chip">미러가 옛 사본을 보여 줄 때</span></div>
      <code>{esc(x)}</code>
      <div class="row" style="margin-top:10px"><a class="btn" href="{esc(x)}" target="_blank" rel="noopener noreferrer">새 탭에서 열기 ↗</a>
      <button class="btn" data-copyurl="{esc(x)}">주소 복사</button></div></div>
    <div class="urlbox"><div class="ub-t"><b>정식 주소 (GitHub Pages)</b><span class="chip">배포 켜면 같은 경로</span></div>
      <code>{esc(c)}</code>
      <div class="row" style="margin-top:10px"><button class="btn" data-copyurl="{esc(c)}">주소 복사</button></div></div>
    <div class="note">첫 칸 미러는 처음 열 때 <b>‘Open the page’</b> 안내가 한 번 뜰 수 있고, 방금 고친 내용은 반영이 늦을 수 있습니다. 그럴 때는 <b>대체 주소</b>를 쓰세요. 전체 74개 주소는 <a href="index.html">세션 목록</a>과 통합 앱의 ‘세션 링크’에서 한 번에 볼 수 있습니다.</div>
  </section>"""


def page(t, ctx, prev, nxt):
    subj = t['subject']
    ch = ctx['CH'].get(t['id'], {})
    meta = ctx['base'].get('subjects', {}).get(subj, {})
    sess = ctx['origins']['sessions'].get(t['id'], {})
    px = sess.get('perplexity') or []
    bz = sess.get('baze') or []
    status = 'ok' if (px and bz) else ('part' if (px or bz) else 'miss')
    badge = {'ok': ('원본 연동', 'ok'), 'part': ('일부 연동', 'part'), 'miss': ('원문만', 'miss')}[status]
    apps = [a for a in ctx['apps_by'].get((t['date'], str(t['period'])), []) if a.get('subject') == subj]
    if not apps:
        apps = [a for a in ctx['raw']['apps'] if a.get('date') == t['date'] and a.get('period') == str(t['period']) and a.get('subject') == subj]
    quiz = (ctx['pro'].get(subj) or {}).get('quiz') or []
    focus = meta.get('focus') or []
    ol = outline(t.get('body'))
    apps_json = js_json([{'id': a['id'], 'name': a.get('name', ''), 'html': a.get('html', '')} for a in apps])
    ai_sec = _ai_section(ctx['ai'].get(t['id']))
    web_sec = _web_section(t)

    app_sec = ''
    if apps:
        epy = ('<script>(function(){try{document.addEventListener("submit",function(e){if(e.cancelable!==false){e.preventDefault();}},true);}'
               'catch(err){}})();<\\/script>')
        app_sec = f"""
  <section class="card" id="app">
    <h2><span class="n">04</span>학습앱</h2>
    <div class="apps">{''.join(f'<button class="btn{" on" if i == 0 else ""}" data-app="{esc(a["id"])}">{esc(a.get("name", "학습앱"))}{(f" · {a['kb']}KB" if a.get("kb") else "")}</button>' for i, a in enumerate(apps))}</div>
    <div class="frame" id="appHost"><iframe title="{esc(apps[0].get("name", "학습앱"))}" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals" srcdoc="{esc(_inject_guard(apps[0].get('html', '')))}"></iframe></div>
    <div class="note">앱 안의 버튼을 눌러도 이 페이지는 그대로 유지됩니다(앱 안에서만 움직입니다).</div>
  </section>"""
    else:
        app_sec = """
  <section class="card" id="app">
    <h2><span class="n">04</span>학습앱</h2>
    <div class="empty">이 회차에 따로 저장된 학습앱은 없습니다. 전사본 원문과 퀴즈로 복습하세요.</div>
  </section>"""

    quiz_sec = ''
    if quiz:
        items = []
        for i, q in enumerate(quiz):
            if q.get('type') == 'mcq':
                opts = ''.join(f'<button class="opt" data-opt="{oi}"><span class="oi">{"①②③④"[oi] if oi < 4 else oi + 1}</span><span>{esc(o)}</span></button>' for oi, o in enumerate(q.get('opts', [])))
            elif q.get('type') == 'ox':
                opts = ('<button class="opt" data-opt="1"><span class="oi">O</span></button>'
                        '<button class="opt" data-opt="0"><span class="oi">X</span></button>')
            else:
                opts = ''
            items.append(f"""<div class="q" data-id="{esc(q.get('id'))}" data-a="{q.get('a') if isinstance(q.get('a'), int) else 1}">
      <div class="qt">{esc(q.get('unit', ''))}{f" · {i + 1}/{len(quiz)}" if len(quiz) > 1 else ""}</div>
      <div class="qq">{esc(q.get('q', ''))}</div>{opts}
      <div class="why" hidden>{esc(q.get('why', ''))}{('<br><b>함정</b> ' + esc(q.get('trap'))) if q.get('trap') else ''}</div>
    </div>""")
        quiz_sec = f"""
  <section class="card" id="quiz">
    <h2><span class="n">05</span>퀴즈 <span class="chip">{esc(subj)} {len(quiz)}문항</span></h2>
    {''.join(items)}
    <div class="note">정답을 누르면 그 자리에서 해설이 열립니다. 틀린 문항은 같은 브라우저에 기록됩니다.</div>
  </section>"""
    else:
        quiz_sec = """
  <section class="card" id="quiz"><h2><span class="n">05</span>퀴즈</h2><div class="empty">이 과목의 퀴즈 묶음이 아직 없습니다.</div></section>"""

    links = []
    for p in px:
        links.append(f'<a class="link" href="{esc(p.get("url"))}" target="_blank" rel="noopener noreferrer"><span class="tag">PX</span><span><b>{esc(p.get("title") or p.get("label") or "퍼플렉시티 세션")}</b><span class="sub">{esc(p.get("url"))}</span></span></a>')
    for b in bz:
        links.append(f'<a class="link" href="{esc(b.get("url"))}" target="_blank" rel="noopener noreferrer"><span class="tag bz">BZ</span><span><b>{esc(b.get("title") or b.get("label") or "베이즈 원본")}</b><span class="sub">{esc(b.get("url"))}</span></span></a>')
    src_sec = f"""
  <section class="card" id="src">
    <h2><span class="n">07</span>원본 링크</h2>
    {('<div class="links">' + ''.join(links) + '</div>') if links else '<div class="empty">이 회차는 원본 세션 링크가 확보되지 않았습니다. 전사본 원문은 위에서 전문으로 읽을 수 있습니다.</div>'}
    {f'<div class="note">근거: {esc(" · ".join(sess.get("evidence") or []))}</div>' if sess.get('evidence') else ''}
    <div class="note">퍼플렉시티·베이즈 링크는 구글 계정으로 로그인해야 열립니다.</div>
  </section>"""

    prev_html = f'<a href="{prev["id"]}.html">← {esc(short(prev["title"]))}</a>' if prev else '<span>← 이전</span>'
    nxt_html = f'<a href="{nxt["id"]}.html">{esc(short(nxt["title"]))} →</a>' if nxt else '<span>다음 →</span>'

    return f"""<!DOCTYPE html>
<html lang="ko" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<title>{esc(subj)} {esc(dlabel(t['date']))} {t['period']}교시 · {esc(t['title'])}</title>
<meta name="description" content="{esc(subj)} {esc(dlabel(t['date']))} {t['period']}교시 수업 기록 — 핵심 요약·출제 포인트·학습앱·퀴즈·전사본 원문·원본 링크.">
<style>{CSS}</style>
</head>
<body>
<div class="top">
  <a class="back" href="index.html">← 세션 목록</a>
  <span class="who">{esc(subj)} · {esc(dlabel(t['date']))} · {t['period']}교시</span>
  <button class="icon" id="themeBtn" aria-label="라이트/다크 전환">☾</button>
</div>
<div class="wrap">
  <header class="hero">
    <div class="kicker">{esc(subj)} · {esc(dlabel(t['date']))} {t['period']}교시 · {nf(t.get('chars'))}자</div>
    <h1>{esc(t.get('title'))}</h1>
    <div class="chips">
      <span class="chip {badge[1]}">{badge[0]}</span>
      <span class="chip">시험 {esc(meta.get('exam', '미정'))}</span>
      {f'<span class="chip">{esc(ch.get("unit", ""))}</span>' if ch.get('unit') else ''}
      <span class="chip">출처 {esc(t.get('source', ''))}</span>
    </div>
    <div class="row" style="margin-top:14px">
      <a class="btn" href="#ai">AI 해설</a>
      <a class="btn" href="#point">출제 포인트</a>
      <a class="btn" href="#raw">전사본 전문</a>
      <button class="btn" id="readBtn" data-read="{esc(t['id'])}">읽음 표시</button>
    </div>
  </header>

  <nav class="pager">{prev_html}{nxt_html}</nav>

  <section class="card" id="sum">
    <h2><span class="n">01</span>핵심 요약</h2>
    {f'<ol class="toc">{"".join(f"<li>{esc(o)}</li>" for o in ol)}</ol>' if ol else ''}
    <p class="lead" style="margin-top:{'12px' if ol else '0'}">{esc(excerpt(t.get('body')))}</p>
    <div class="note">시험 범위: {esc(meta.get('scope', '—'))}</div>
  </section>

{ai_sec}

  <section class="card" id="point">
    <h2><span class="n">03</span>출제 포인트</h2>
    <ul class="focus">{''.join(f'<li>{f}</li>' for f in focus[:8]) if focus else '<li>이 과목의 출제 포인트가 아직 정리되지 않았습니다.</li>'}</ul>
    <div class="note">범위표·수업 기록 기준입니다. 시험 전 범위표를 한 번 더 확인하세요.</div>
  </section>
{app_sec}
{quiz_sec}

  <section class="card" id="raw">
    <h2><span class="n">06</span>전사본 원문 <span class="chip">{nf(t.get('chars'))}자</span></h2>
    <div class="row" style="margin-bottom:10px"><button class="btn" id="copyBtn">전문 복사</button><span class="chip">출처 {esc(t.get('source', ''))}</span></div>
    <details class="raw"><summary>원문 펼치기 ({nf(t.get('chars'))}자)</summary><pre class="raw" id="rawBody">{esc(t.get('body'))}</pre></details>
    <div class="note">급우 이름·연락처는 AGENTS.md 3조에 따라 ○○로 가렸습니다.</div>
  </section>
{src_sec}
{web_sec}

  <nav class="pager">{prev_html}{nxt_html}</nav>
  <div class="foot">
    <b>{esc(subj)} · {esc(dlabel(t['date']))} {t['period']}교시</b> · 세션별 단일 HTML (pickle-hanbyeol, 2026-12-02)<br>
    통합 앱에서 보기: <a href="../exam2-full-1019-1201-app.html#/lecture/{esc(t['id'])}">2차고사 스튜디오</a> · <a href="index.html">세션 목록</a>
  </div>
</div>
<script>window.__APPS__={apps_json};</script>
<script>{JS}</script>
{APP_GUARD}
</body>
</html>
"""


def _inject_guard(h):
    h = str(h or '')
    if re.search(r'<head[^>]*>', h, re.I):
        return re.sub(r'<head[^>]*>', lambda m: m.group(0) + APP_GUARD, h, count=1, flags=re.I)
    return APP_GUARD + h


def short(s, n=18):
    s = str(s or '')
    return s if len(s) <= n else s[:n] + '…'


def index_page(lecs, ctx):
    by = {}
    for t in lecs:
        by.setdefault(t['subject'], []).append(t)
    blocks = []
    for s in ORDER:
        rows = sorted(by.get(s, []), key=lambda x: (x['date'], int(re.sub(r'\D', '', str(x['period'])) or 0)))
        if not rows:
            continue
        meta = ctx['base'].get('subjects', {}).get(s, {})
        items = ''.join(
            f'<a class="row" href="{esc(t["id"])}.html" data-s="{esc(s)}" data-q="{esc((t.get("title", "") + " " + t["date"] + " " + str(t["period"])).lower())}">'
            f'<span class="d">{esc(t["date"][5:].replace("-", "."))}</span>'
            f'<span class="p">{t["period"]}교시</span>'
            f'<span class="t">{esc(t.get("title"))}{AI_MARK if ctx["ai"].get(t["id"]) else ""}</span>'
            f'<span class="c">{nf(t.get("chars"))}자</span></a>'
            for t in rows)
        blocks.append(f"""
    <section class="grp" data-subj="{esc(s)}">
      <h2><span class="sw" style="background:{C[s]}"></span>{esc(s)} <em>{len(rows)}회차 · 시험 {esc(meta.get('exam', ''))}</em></h2>
      <p class="scope">{esc(meta.get('scope', ''))}</p>
      {items}
    </section>""")

    return f"""<!DOCTYPE html>
<html lang="ko" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>세션별 교시 기록 · 태인고 2-2 2차고사 (10/19~12/02)</title>
<style>{CSS}
.grp{{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:16px;margin:16px 0;box-shadow:var(--sh)}}
.grp h2{{font-size:15px;margin:0 0 4px;display:flex;align-items:center;gap:8px}}
.grp h2 em{{font-style:normal;font-size:11.5px;color:var(--muted);font-weight:600;margin-left:auto}}
.sw{{width:9px;height:9px;border-radius:3px;display:inline-block}}
.scope{{font-size:12px;color:var(--muted);margin:0 0 12px;line-height:1.6}}
a.row{{display:grid;grid-template-columns:52px 52px 1fr auto;gap:8px;align-items:center;text-decoration:none;padding:10px 8px;border-top:1px solid var(--line2);font-size:13.5px}}
a.row:hover{{background:var(--surface2)}}
a.row .d{{color:var(--muted);font-variant-numeric:tabular-nums;font-size:12.5px}}
a.row .p{{font-size:11.5px;color:var(--acc);font-weight:700}}
a.row .t{{color:var(--ink);line-height:1.45}}
a.row .c{{color:var(--muted);font-size:11.5px;white-space:nowrap}}
a.row em.ai{{font-style:normal;font-size:10px;font-weight:800;color:#4f46e5;border:1px solid rgba(79,70,229,.3);background:rgba(79,70,229,.08);border-radius:5px;padding:1px 4px;margin-left:5px;vertical-align:1px}}
#q{{width:100%;font:inherit;font-size:14px;padding:11px 13px;border:1px solid var(--line);border-radius:11px;background:var(--surface);color:var(--ink)}}
.hide{{display:none}}
@media (max-width:420px){{a.row{{grid-template-columns:46px 44px 1fr;}}a.row .c{{display:none}}}}
</style>
</head>
<body>
<div class="top"><a class="back" href="../exam2-full-1019-1201-app.html">← 통합 앱</a><span class="who">세션별 교시 기록 · 10/19~12/02</span><button class="icon" id="themeBtn" aria-label="라이트/다크 전환">☾</button></div>
<div class="wrap">
  <header class="hero">
    <div class="kicker">태인고 2학년 2반 · 2026 2학기 2차고사</div>
    <h1>교시마다 파일 하나, 링크 하나<br><span style="font-size:.62em;color:var(--muted);font-weight:600">세션별 단일 HTML · {len(lecs)}개 회차 · AI 해설 {sum(1 for t in lecs if ctx['ai'].get(t['id']))}개</span></h1>
    <p class="lead">수업 하나가 HTML 파일 하나이고 주소도 하나입니다. 파일 안에서 이동이 끝나기 때문에 버튼을 눌러도 첫 화면으로 돌아가지 않습니다. 각 회차에는 핵심 요약과 함께 <b>AI 선생님 해설</b>(개념 풀이 · 출제 포인트 · 함정 · 암기 팁)이 들어 있습니다.</p>
    <div class="row" style="margin-top:12px"><input id="q" placeholder="과목·날짜·교시·제목으로 찾기 (예: 물리 11/17)" autocomplete="off"></div>
  </header>
  <div id="list">{''.join(blocks)}</div>
  <div class="foot">응시 6과목 · {len(lecs)}회차 · 생성 2026-12-02 (pickle-hanbyeol) · 급우 이름은 ○○ 처리<br>
  <a href="../exam2-full-1019-1201-app.html">통합 앱(2차고사 스튜디오)</a></div>
</div>
<script>{JS}
(function(){{
  var q=document.getElementById('q');
  q.addEventListener('input',function(){{
    var v=q.value.trim().toLowerCase();
    document.querySelectorAll('a.row').forEach(function(a){{ a.classList.toggle('hide', v && !(a.getAttribute('data-q')||'').includes(v)) }});
    document.querySelectorAll('section.grp').forEach(function(g){{
      var any=g.querySelectorAll('a.row:not(.hide)').length;
      g.style.display=any?'':'none';
    }});
  }});
}})();</script>
</body>
</html>
"""


def main():
    raw, courses, origins, base, pro, T, CH, lecs, AI = load()
    apps_by = {}
    for a in raw.get('apps', []):
        apps_by.setdefault((a.get('date'), str(a.get('period'))), []).append(a)
    ctx = {'raw': raw, 'origins': origins, 'base': base, 'pro': pro, 'CH': CH, 'apps_by': apps_by, 'ai': AI}

    lecs = [t for t in lecs if t['subject'] in ORDER]
    if '--check' in sys.argv:
        print(f'세션 {len(lecs)}개 · 앱 {sum(1 for t in lecs if ctx["apps_by"].get((t["date"], str(t["period"]))))}회차 연결')
        return

    os.makedirs(OUT, exist_ok=True)
    by = {}
    for t in lecs:
        by.setdefault(t['subject'], []).append(t)
    for s in by:
        by[s].sort(key=lambda x: (x['date'], int(re.sub(r'\D', '', str(x['period'])) or 0)))
    flat = [t for s in ORDER for t in by.get(s, [])]
    pos = {t['id']: i for i, t in enumerate(flat)}

    total = 0
    for t in flat:
        i = pos[t['id']]
        prev = flat[i - 1] if i > 0 and flat[i - 1]['subject'] == t['subject'] else None
        nxt = flat[i + 1] if i + 1 < len(flat) and flat[i + 1]['subject'] == t['subject'] else None
        html_out = page(t, ctx, prev, nxt)
        p = os.path.join(OUT, t['id'] + '.html')
        open(p, 'w', encoding='utf-8').write(html_out)
        total += len(html_out.encode('utf-8'))
    open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(index_page(flat, ctx))
    print(f'wrote {len(flat)} 세션 HTML + index.html → {OUT} ({total / 1048576:.2f} MB)')


if __name__ == '__main__':
    main()
