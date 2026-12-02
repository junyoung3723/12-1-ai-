#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""[pickle-hanbyeol] 2026-12-03 — 세션 76회차 '한 페이지' 미니앱 생성기

미니앱은 페이지가 하나뿐이고, 폴더에는 css/이미지/폰트 같은 자산만 들어간다.
그래서 `artifacts/exam2-sessions/` 의 76개 세션 HTML 본문을 <template> 으로 한 페이지에 담고
`#/s/<회차ID>` 해시로 전환한다(앱 안에서 인터넷 없이 열람).

사용:
  python3 build_miniapp_sessions.py [출력 index.html 경로]
"""
import json, os, re, sys
import build_sessions as bs

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.abspath(
    os.path.join(bs.REPO, '..', '..', 'miniapps', 'exam2-sessions', 'index.html'))
SESS = bs.OUT
OPEN = '<div class="wrap">'
CUT = '<script>window.__APPS__'

EXTRA_CSS = """
.wrap{padding-bottom:calc(40px + env(safe-area-inset-bottom))}
.mtop{position:sticky;top:0;z-index:40;display:flex;align-items:center;gap:9px;padding:10px 14px calc(10px + env(safe-area-inset-top));background:color-mix(in srgb,var(--paper) 90%,transparent);backdrop-filter:blur(12px);border-bottom:1px solid var(--line)}
.mtop .back{text-decoration:none;font-size:13px;font-weight:700;color:var(--acc);padding:6px 10px;border:1px solid var(--line);border-radius:10px;background:var(--surface)}
.mtop .tt{font-size:13px;font-weight:700;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mtop .sub{font-size:11px;color:var(--muted);margin-top:2px}
.mtop .icon{margin-left:auto}
#q{width:100%;font:inherit;font-size:14px;padding:11px 13px;border:1px solid var(--line);border-radius:11px;background:var(--surface);color:var(--ink)}
.grp{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:14px 16px;margin:14px 0;box-shadow:var(--sh)}
.grp h2{font-size:15px;margin:0 0 4px;display:flex;align-items:center;gap:8px}
.grp h2 em{font-style:normal;font-size:11.5px;color:var(--muted);font-weight:600;margin-left:auto}
.sw{width:9px;height:9px;border-radius:3px;display:inline-block}
.scope{font-size:12px;color:var(--muted);margin:0 0 10px;line-height:1.6}
a.row{display:grid;grid-template-columns:52px 52px 1fr auto;gap:8px;align-items:center;text-decoration:none;padding:10px 8px;border-top:1px solid var(--line2);font-size:13.5px}
a.row:hover{background:var(--surface2)}
a.row .d{color:var(--muted);font-variant-numeric:tabular-nums;font-size:12.5px}
a.row .p{font-size:11.5px;color:var(--acc);font-weight:700}
a.row .t{color:var(--ink);line-height:1.45}
a.row .c{color:var(--muted);font-size:11.5px;white-space:nowrap}
a.row em.ai{font-style:normal;font-size:10px;font-weight:800;color:#4f46e5;border:1px solid rgba(79,70,229,.3);background:rgba(79,70,229,.08);border-radius:5px;padding:1px 4px;margin-left:5px;vertical-align:1px}
.hide{display:none}
.toast{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);background:var(--ink);color:var(--paper);font-size:12.5px;padding:9px 14px;border-radius:999px;z-index:99;opacity:0;transition:opacity .18s;pointer-events:none}
.toast.on{opacity:.94}
@media (max-width:420px){a.row{grid-template-columns:46px 44px 1fr}a.row .c{display:none}}
@media (min-width:720px){.wrap{max-width:860px}}
"""

JS = r"""
(function(){
  var K='sess.';
  function get(k,d){try{var v=localStorage.getItem(K+k);return v==null?d:JSON.parse(v)}catch(e){return d}}
  function set(k,v){try{localStorage.setItem(K+k,JSON.stringify(v))}catch(e){}}
  var app=document.getElementById('app'), list=document.getElementById('list'), q=document.getElementById('q');
  var tb=document.getElementById('themeBtn'), back=document.getElementById('backBtn'), tt=document.getElementById('ttl'), sub=document.getElementById('sub');
  var toast=document.getElementById('toast'), tid=null;
  function tip(t){toast.textContent=t;toast.classList.add('on');clearTimeout(tid);tid=setTimeout(function(){toast.classList.remove('on')},1600)}
  function paintT(){tb.textContent=document.documentElement.getAttribute('data-theme')==='dark'?'☀':'☾'}
  document.documentElement.setAttribute('data-theme',get('theme','light'));paintT();
  tb.addEventListener('click',function(){var t=document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark';document.documentElement.setAttribute('data-theme',t);set('theme',t);paintT()});

  var S={}; (window.__SESSIONS__||[]).forEach(function(x){S[x.id]=x});
  var APPS=window.__APPS__||{};

  function listView(){
    list.hidden=false; app.hidden=true; app.innerHTML='';
    back.hidden=true; tt.textContent='세션 76회차'; sub.textContent='과목·날짜·교시·제목으로 찾기';
    document.title='세션별 교시 기록 · 태인고 2-2 2차고사';
  }
  function open(id){
    var t=document.querySelector('template[data-s="'+id+'"]'); var s=S[id]; if(!t||!s) return listView();
    list.hidden=true; app.hidden=false;
    app.innerHTML='<div class="wrap">'+t.innerHTML+'</div>';
    back.hidden=false; tt.textContent=s.title; sub.textContent=s.subj+' · '+s.date+' · '+s.period+'교시';
    document.title=s.subj+' '+s.title;
    window.scrollTo(0,0);
    mount(id);
  }
  function mount(id){
    // 학습앱 전환 — 페이지 이동 없이 iframe 문서만 바꾼다.
    var apps=APPS[id]||[];
    app.querySelectorAll('[data-app]').forEach(function(b){
      b.addEventListener('click',function(){
        var a=apps.filter(function(x){return x.id===b.getAttribute('data-app')})[0];
        var host=app.querySelector('#appHost'); if(!a||!host) return;
        host.innerHTML='';
        var f=document.createElement('iframe');
        f.title=a.name||'학습앱';
        f.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms allow-popups allow-modals');
        f.srcdoc=a.html; host.appendChild(f);
        app.querySelectorAll('[data-app]').forEach(function(x){x.classList.toggle('on',x===b)});
      });
    });
    // 주소 복사 — 클립보드는 이 화면에서 막혀 있어, 주소를 선택해 길게 눌러 복사하게 한다.
    app.querySelectorAll('[data-copyurl]').forEach(function(b){
      b.addEventListener('click',function(){
        var box=b.closest('.urlbox'); var code=box?box.querySelector('code'):null;
        if(!code) return;
        try{var r=document.createRange();r.selectNodeContents(code);var sel=getSelection();sel.removeAllRanges();sel.addRange(r);}catch(e){}
        tip('주소를 길게 눌러 복사하세요');
      });
    });
    // 퀴즈 — 정답을 누르면 그 자리에서 해설이 열린다.
    app.querySelectorAll('.q').forEach(function(qq){
      qq.querySelectorAll('[data-opt]').forEach(function(b){
        b.addEventListener('click',function(){
          if(qq.dataset.done) return; qq.dataset.done='1';
          var a=Number(qq.dataset.a), pick=Number(b.getAttribute('data-opt'));
          qq.querySelectorAll('[data-opt]').forEach(function(x){var v=Number(x.getAttribute('data-opt'));if(v===a)x.classList.add('right');else if(v===pick)x.classList.add('wrong')});
          var w=qq.querySelector('.why'); if(w) w.hidden=false;
        });
      });
    });
    // 읽음 표시
    var rb=app.querySelector('#readBtn');
    if(rb){var rid=rb.getAttribute('data-read');
      function paint(){var on=(get('read',[])||[]).indexOf(rid)>=0;rb.textContent=on?'✓ 읽음':'읽음 표시';rb.classList.toggle('pri',on)}
      paint();
      rb.addEventListener('click',function(){var arr=get('read',[])||[];var i=arr.indexOf(rid);if(i>=0)arr.splice(i,1);else arr.push(rid);set('read',arr);paint()});
    }
    // 전사본 복사 버튼 — 선택해서 길게 눌러 복사
    var cb=app.querySelector('#copyBtn');
    if(cb){cb.addEventListener('click',function(){
      var el=app.querySelector('#rawBody'); if(!el) return;
      var d=el.closest('details'); if(d) d.open=true;
      try{var r=document.createRange();r.selectNodeContents(el);var s2=getSelection();s2.removeAllRanges();s2.addRange(r);}catch(e){}
      tip('원문을 길게 눌러 복사하세요');
    })}
  }
  function route(){
    var h=location.hash||'';
    var m=h.match(/^#\/s\/([^\/?#]+)/);
    if(m) open(decodeURIComponent(m[1])); else listView();
  }
  back.addEventListener('click',function(){location.hash='#/';});
  window.addEventListener('hashchange',route);
  q.addEventListener('input',function(){
    var v=q.value.trim().toLowerCase();
    var toks=v.split(/\s+/).filter(Boolean);
    document.querySelectorAll('a.row').forEach(function(a){
      var dq=a.getAttribute('data-q')||'';
      var hit=toks.every(function(t){return dq.indexOf(t)>=0});
      a.classList.toggle('hide',toks.length>0&&!hit);
    });
    document.querySelectorAll('section.grp').forEach(function(g){var any=g.querySelectorAll('a.row:not(.hide)').length;g.style.display=any?'':'none'});
  });
  route();
})();
"""


def extract(path):
    s = open(path, encoding='utf-8').read()
    a = s.index(OPEN) + len(OPEN)
    b = s.index(CUT)
    inner = s[a:b].rstrip()
    if inner.endswith('</div>'):
        inner = inner[:-6]
    # 폴더 안 상대 링크 → 해시 라우트
    inner = re.sub(r'href="\./([A-Za-z0-9_\-]+)\.html"', lambda m: 'href="#/s/' + m.group(1) + '"', inner)
    inner = inner.replace('href="./index.html"', 'href="#/"')
    apps = []
    m = re.search(r'window\.__APPS__=(\[.*?\]);', s, re.S)
    if m:
        try:
            apps = json.loads(m.group(1))
        except Exception:
            apps = []
    return inner, apps


def main():
    raw, courses, origins, base, pro, T, CH, lecs, AI = bs.load()
    lecs = [t for t in lecs if t['subject'] in bs.ORDER]
    by = {}
    for t in lecs:
        by.setdefault(t['subject'], []).append(t)

    blocks, templates, apps_map = [], [], {}
    for s in bs.ORDER:
        rows = sorted(by.get(s, []), key=lambda x: (x['date'], int(re.sub(r'\D', '', str(x['period'])) or 0)))
        if not rows:
            continue
        meta = base.get('subjects', {}).get(s, {})
        items = []
        for t in rows:
            inner, apps = extract(os.path.join(SESS, t['id'] + '.html'))
            templates.append(f'<template data-s="{bs.esc(t["id"])}">{inner}</template>')
            if apps:
                apps_map[t['id']] = apps
            items.append(
                f'<a class="row" href="#/s/{bs.esc(t["id"])}" data-q="{bs.esc((s + " " + str(t.get("title", "")) + " " + t["date"] + " " + t["date"][5:].replace("-", "/") + " " + t["date"][5:].replace("-", ".") + " " + str(t["period"])).lower())}">'
                f'<span class="d">{bs.esc(t["date"][5:].replace("-", "."))}</span>'
                f'<span class="p">{t["period"]}교시</span>'
                f'<span class="t">{bs.esc(t.get("title"))}{bs.AI_MARK if AI.get(t["id"]) else ""}</span>'
                f'<span class="c">{bs.nf(t.get("chars"))}자</span></a>')
        blocks.append(f'''<section class="grp" data-subj="{bs.esc(s)}">
      <h2><span class="sw" style="background:{bs.C[s]}"></span>{bs.esc(s)} <em>{len(rows)}회차 · 시험 {bs.esc(meta.get('exam',''))}</em></h2>
      <p class="scope">{bs.esc(meta.get('scope',''))}</p>
      {''.join(items)}
    </section>''')

    sess_json = json.dumps([{'id': t['id'], 'subj': t['subject'], 'date': t['date'],
                             'period': t['period'], 'title': t.get('title', '')} for t in lecs],
                           ensure_ascii=False, separators=(',', ':'))
    sess_json = sess_json.replace('</', '<\\/')

    page = f'''<!DOCTYPE html>
<html lang="ko" data-theme="light" data-wide>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<title>세션별 교시 기록 · 태인고 2-2 2차고사 (10/19~12/02)</title>
<meta name="description" content="태인고 2-2 2차고사 76회차 세션 — 핵심 요약·AI 해설·학습앱·퀴즈·전사본 원문·원본 링크를 한 페이지에서.">
<style>{bs.CSS}{EXTRA_CSS}</style>
</head>
<body>
<div class="mtop"><a class="back" id="backBtn" href="#/" hidden>← 목록</a>
  <div style="min-width:0"><div class="tt" id="ttl">세션 76회차</div><div class="sub" id="sub">과목·날짜·교시·제목으로 찾기</div></div>
  <button class="icon" id="themeBtn" aria-label="라이트/다크 전환">☾</button></div>
<div class="wrap" id="list">
  <header class="hero">
    <div class="kicker">태인고 2학년 2반 · 2026 2학기 2차고사</div>
    <h1>교시마다 한 화면씩<br><span style="font-size:.62em;color:var(--muted);font-weight:600">세션 {len(lecs)}개 · AI 해설 {sum(1 for t in lecs if AI.get(t['id']))}개 · 인터넷 없이 열림</span></h1>
    <p class="lead">수업 하나를 고르면 그 회차의 <b>핵심 요약 · AI 선생님 해설 · 출제 포인트 · 학습앱 · 퀴즈 · 전사본 원문 · 웹 주소</b>가 한 화면에 열립니다. 화면 전환은 앱 안에서 끝납니다.</p>
    <div class="row" style="margin-top:12px"><input id="q" placeholder="과목·날짜·교시·제목으로 찾기 (예: 물리 11/17)" autocomplete="off"></div>
  </header>
  {''.join(blocks)}
  <div class="foot">응시 6과목 · {len(lecs)}회차 · 2026-12-03 (pickle-hanbyeol) · 급우 이름은 ○○ 처리<br>
  웹에서 열기: <a href="https://exam2-1019-1201.deed.page/" target="_blank" rel="noopener noreferrer">2차고사 스튜디오</a></div>
</div>
<div id="app" hidden></div>
<div class="toast" id="toast"></div>
<div id="store" hidden>{''.join(templates)}</div>
<script>window.__SESSIONS__={sess_json};window.__APPS__={json.dumps(apps_map, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')};</script>
<script>{JS}</script>
</body>
</html>
'''
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, 'w', encoding='utf-8').write(page)
    print(f'wrote {OUT} · {len(page.encode())/1048576:.2f} MB · 세션 {len(lecs)} · template {len(templates)} · 앱 {len(apps_map)}')


if __name__ == '__main__':
    main()
