# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-05 · 회차별 내장 학습앱 97개 생성기.

회차(raw.json transcripts) 1개당 앱 1개. 앱 내용은 그 회차의 전사본과 AI 해설에서만
가져온다(창작 없음). 구성:
  1) 핵심 카드  — AI 해설의 강조어(굵게·따옴표)와 그 문장
  2) 빈칸 훈련  — 전사본 문장에서 핵심어를 가린 뒤 입력·채점
  3) 원문 대조  — 전사본 문장 그대로(O) / 핵심어를 바꿔 놓음(X) 판별
  4) 문장 재조립 — 전사본 문장 어절을 섞어 순서대로 고르기
  5) 시험 신호  — 그 회차의 선생님 코멘트 + AI 출제 포인트·함정
  6) 회차 미니 도구 — 과목별 계산·분류 연습(해당 자료가 있을 때만)

출력: data/apps97.json  [{id, name, subject, date, period, lectid, kb, html, modes}]
"""
import json, os, re, random, html

ROOT = os.path.dirname(os.path.abspath(__file__))
RAW = json.load(open(os.path.join(ROOT, 'data', 'raw.json'), encoding='utf-8'))
AI = json.load(open(os.path.join(ROOT, 'data', 'ai_notes.json'), encoding='utf-8'))
CM = json.load(open(os.path.join(ROOT, 'data', 'comments.json'), encoding='utf-8'))['comments']
OUT = os.path.join(ROOT, 'data', 'apps97.json')
ORDER = ['독서와작문', '물리학Ⅰ', '정치', '영어Ⅱ', '생명과학', '미적분Ⅰ', '법과사회']
COLOR = {'독서와작문': '#7c5cff', '물리학Ⅰ': '#0ea5e9', '정치': '#f59e0b', '영어Ⅱ': '#10b981',
         '생명과학': '#ec4899', '미적분Ⅰ': '#6366f1', '법과사회': '#0f766e'}
BAD = ['김현서', '박한민', '김영훈', '설민서', '이승훈', '민석', '성준', '민재', '현서', '민서']
SPLIT = re.compile(r'(?<=[.?!])\s+|\n+')


def esc(s):
    return html.escape(s, quote=True)


def strip_tags(s):
    return re.sub(r'<[^>]+>', '', s or '').strip()


def sents(body):
    out = []
    for p in SPLIT.split(body.replace('\r', '')):
        p = re.sub(r'^\s*[-*>]+', '', p).strip()
        p = re.sub(r'^\*{0,2}Speaker\s*\d+\*{0,2}\s*', '', p)
        p = re.sub(r'^\[\d{1,3}:\d{2}(?::\d{2})?\]\s*', '', p)
        p = re.sub(r'\s+', ' ', p).strip()
        if 25 <= len(p) <= 160 and not re.search(r'(\{|https?://|\||Speaker)', p):
            out.append(p)
    return out


STOP = set('''그리고 그래서 그러면 그런데 하지만 그러나 이제 여러분 우리 저기 뭐야 뭡니까
있습니다 있는데 하니까 이렇게 저렇게 그렇게 이런 저런 것들 수업 선생님 오늘 다음 지금
대한 통해 대해 대한 거예요 겁니다 합니다 하시고 하세요 보세요 이거 그거 저거
'''.split())


def terms_of(tid, note):
    """핵심어: AI 해설의 강조어·따옴표 + 전사본의 영어/숫자/반복 명사. 전사본에 있는 것을 우선."""
    body = T_BODY[tid]
    cand = []
    if note:
        blobs = [note.get('line', '')] + note.get('points', []) + note.get('traps', []) + note.get('memo', [])
        for b in blobs:
            for m in re.findall(r'<b>(.+?)</b>', b):
                cand.append(strip_tags(m))
            for m in re.findall(r'[‘“]([^’”]{2,22})[’”]', b):
                cand.append(m)
    for m in re.findall(r'[A-Za-z][A-Za-z\-]{3,20}(?:\s[A-Za-z][A-Za-z\-]{2,15})?', body):
        cand.append(m)
    for m in re.findall(r'[가-힣]{2,}\s?[=＝]\s?[^ .]{1,12}', body):
        cand.append(m)
    # 반복되는 한글 명사 후보(2~6자, 서술 어미 제외)
    freq = {}
    for w in re.findall(r'[가-힣]{2,6}', body):
        if w in STOP or re.search(r'(다|요|죠|까|며|고|서|면|게|지|나|은|는|이|가|을|를|의|에|와|과|로)$', w):
            continue
        freq[w] = freq.get(w, 0) + 1
    for w, n in sorted(freq.items(), key=lambda x: -x[1])[:60]:
        if n >= 2:
            cand.append(w)
    seen, out = set(), []
    for c in cand:
        c = re.sub(r'\s+', ' ', strip_tags(c)).strip(' .,·')
        if not (2 <= len(c) <= 30) or c in STOP or c in seen:
            continue
        seen.add(c)
        out.append(c)
    # 전사본에 실제로 있는 말을 먼저, 그다음 빈도
    out.sort(key=lambda x: (x not in body, -body.count(x), -len(x)))
    return out[:10]


def card_of(term, note, tid):
    """용어 → 설명: AI 해설에서 그 용어가 든 문장을 우선 사용."""
    pools = []
    if note:
        pools += note.get('points', []) + note.get('traps', []) + note.get('memo', [])
    pools += [note.get('concept', '') if note else '']
    for p in pools:
        t = strip_tags(p)
        if term in t and 12 <= len(t) <= 160:
            return t
    for s in sents(T_BODY[tid]):
        if term in s:
            return s
    return ''


APP_TMPL = r'''<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>__TITLE__</title>
<style>
:root{--bg:#0e1116;--card:#161c24;--line:#26303c;--ink:#e8eef6;--mut:#93a1b3;--acc:__ACC__}
*{box-sizing:border-box}html,body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.6 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Pretendard",system-ui,sans-serif}
body{padding:14px 12px 90px}
.hd{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px}
.bdg{font-size:10.5px;font-weight:800;letter-spacing:.04em;padding:3px 8px;border-radius:6px;background:var(--acc);color:#080b0f}
.ti{font-size:16px;font-weight:800;line-height:1.35;margin:2px 0 4px;letter-spacing:-.01em}
.sub{font-size:11.5px;color:var(--mut)}
.bar{position:sticky;top:0;z-index:5;display:flex;gap:6px;overflow:auto;padding:10px 0 8px;background:linear-gradient(var(--bg) 70%,transparent);scrollbar-width:none}
.bar::-webkit-scrollbar{display:none}
.bar button{flex:0 0 auto;font:inherit;font-size:12px;font-weight:700;padding:6px 11px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--mut);cursor:pointer}
.bar button.on{background:var(--acc);border-color:var(--acc);color:#080b0f}
.pane{display:none;animation:f .18s ease}@keyframes f{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
.pane.on{display:block}
.card{border:1px solid var(--line);border-radius:14px;background:var(--card);padding:13px 14px;margin-bottom:10px}
.card h4{margin:0 0 7px;font-size:12px;letter-spacing:.03em;color:var(--acc);text-transform:uppercase}
.q{font-size:14.5px;line-height:1.62;font-weight:650}
.mut{color:var(--mut);font-size:12.5px}
.btn{font:inherit;font-size:13px;font-weight:700;padding:8px 13px;border-radius:10px;border:1px solid var(--line);background:#1d2530;color:var(--ink);cursor:pointer}
.btn.pri{background:var(--acc);border-color:var(--acc);color:#080b0f}
.btn:disabled{opacity:.5}
.row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
input.it{flex:1;min-width:0;font:inherit;padding:9px 11px;border-radius:10px;border:1px solid var(--line);background:#0b0f14;color:var(--ink)}
.flip{perspective:1000px;cursor:pointer;min-height:132px}
.flip .in{position:relative;transform-style:preserve-3d;transition:transform .45s;min-height:132px}
.flip.f .in{transform:rotateY(180deg)}
.face{position:absolute;inset:0;backface-visibility:hidden;border:1px solid var(--line);border-radius:14px;background:var(--card);padding:14px;display:flex;flex-direction:column;justify-content:center;gap:6px}
.face.b{transform:rotateY(180deg)}
.kw{font-size:19px;font-weight:800;letter-spacing:-.01em}
.ans{font-size:13.5px;line-height:1.65;color:var(--ink)}
.ok{color:#34d399}.no{color:#fb7185}
.chip{display:inline-block;font-size:11.5px;padding:5px 9px;border-radius:8px;border:1px solid var(--line);background:#0f141a;margin:3px 3px 0 0;cursor:pointer}
.chip.done{opacity:.25;text-decoration:line-through;pointer-events:none}
.bl{font-size:14px;line-height:1.9}
.bl u{text-decoration:none;border-bottom:2px solid var(--acc);color:var(--acc);font-weight:800}
.prog{height:5px;border-radius:99px;background:#1b232e;overflow:hidden;margin:6px 0 2px}
.prog i{display:block;height:100%;background:var(--acc);width:0;transition:width .2s}
.tag{font-size:10.5px;font-weight:800;padding:2px 6px;border-radius:5px;margin-right:6px;background:#22303d;color:var(--mut)}
ul.li{margin:6px 0 0;padding-left:16px}ul.li li{margin:4px 0;font-size:13.5px}
.foot{position:fixed;left:0;right:0;bottom:0;padding:8px 12px;background:rgba(14,17,22,.92);border-top:1px solid var(--line);font-size:11.5px;color:var(--mut);display:flex;justify-content:space-between;gap:8px}
</style></head><body>
<div class="hd"><span class="bdg">__SUBJ__</span><span class="sub">__DATE__ __P__교시 · __CHARS__자 전사</span></div>
<div class="ti">__TITLE__</div>
<div class="bar" id="bar"></div>
<div id="body"></div>
<div class="foot"><span id="sc">점수 0 / 0</span><span>__LABEL__</span></div>
<script>
const D=__DATA__;
const TABS=[["sum","요약"],["card","카드 "+D.cards.length],["blank","빈칸 "+D.blanks.length],["cmp","대조 "+D.cmp.length],["ord","재조립 "+D.ord.length],["sig","시험 신호 "+(D.points.length+D.traps.length+D.cm.length)]];
if(D.tool)TABS.push(["tool",D.tool.name]);
let S={right:0,total:0},cur="sum";
const el=id=>document.getElementById(id);
function add(ok){S.total++;if(ok)S.right++;el("sc").textContent="점수 "+S.right+" / "+S.total}
function paint(){
  el("bar").innerHTML=TABS.map(([k,l])=>`<button data-t="${k}" class="${k===cur?'on':''}">${l}</button>`).join("");
  el("body").innerHTML=VIEW[cur]();
  if(cur==="card")bindCard(); if(cur==="blank")bindBlank(); if(cur==="cmp")bindCmp();
  if(cur==="ord")bindOrd(); if(cur==="tool"&&D.tool)bindTool();
}
el("bar").addEventListener("click",e=>{const b=e.target.closest("[data-t]");if(!b)return;cur=b.dataset.t;paint()});
document.addEventListener("click",e=>{if(e.target.closest("a[href^='#']"))e.preventDefault()});
const VIEW={
 sum:()=>`<div class="card"><h4>한 줄</h4><div class="q">${D.line}</div></div>
  <div class="card"><h4>개념</h4><div class="ans">${D.concept}</div></div>
  <div class="card"><h4>이 앱에서 하는 것</h4><div class="mut">카드 ${D.cards.length} · 빈칸 ${D.blanks.length} · 원문 대조 ${D.cmp.length} · 문장 재조립 ${D.ord.length} · 시험 신호 ${D.points.length+D.traps.length+D.cm.length}. 모두 이 회차 전사본과 AI 해설에서만 만들었습니다.</div></div>`,
 card:()=>{const c=D.cards[cardI];return `<div class="card"><h4>핵심 카드 ${cardI+1} / ${D.cards.length}</h4>
  <div class="flip" id="fl"><div class="in"><div class="face"><span class="mut">눌러서 설명 보기</span><div class="kw">${c.k}</div></div>
  <div class="face b"><span class="mut">설명</span><div class="ans">${c.v}</div></div></div></div>
  <div class="row"><button class="btn" id="prev">← 이전</button><button class="btn" id="flipb">뒤집기</button><button class="btn pri" id="next">다음 →</button></div></div>`},
 blank:()=>`<div class="card"><h4>빈칸 훈련 ${bi+1} / ${D.blanks.length}</h4><div class="bl">${D.blanks[bi].q}</div>
  <div class="row"><input class="it" id="bin" placeholder="빈칸에 들어갈 말"><button class="btn pri" id="bchk">확인</button></div>
  <div class="row"><button class="btn" id="bhint">힌트(첫 글자)</button><button class="btn" id="bskip">건너뛰기</button></div>
  <div id="bfb" class="mut" style="margin-top:8px"></div></div>`,
 cmp:()=>`<div class="card"><h4>원문 대조 ${ci+1} / ${D.cmp.length}</h4><div class="mut">이 문장이 수업 전사본에 <b>그대로</b> 있으면 O, 낱말이 바뀌었으면 X.</div>
  <div class="q" style="margin-top:8px">${D.cmp[ci].q}</div>
  <div class="row"><button class="btn pri" data-a="1">O 그대로</button><button class="btn pri" data-a="0">X 바뀜</button></div>
  <div id="cfb" class="mut" style="margin-top:8px"></div></div>`,
 ord:()=>`<div class="card"><h4>문장 재조립 ${oi+1} / ${D.ord.length}</h4><div class="mut">어절을 순서대로 눌러 원문 문장을 만드세요.</div>
  <div class="bl" id="oslot" style="min-height:52px;border-bottom:1px dashed var(--line)"></div>
  <div id="ochips" style="margin-top:6px">${D.ord[oi].chips.map((c,i)=>`<span class="chip" data-c="${i}">${c}</span>`).join("")}</div>
  <div class="row"><button class="btn" id="oreset">다시</button></div><div id="ofb" class="mut" style="margin-top:8px"></div></div>`,
 sig:()=>`${D.cm.length?`<div class="card"><h4>선생님 코멘트 ${D.cm.length}건</h4>${D.cm.map(c=>`<div style="margin-bottom:9px"><span class="tag" style="background:${c.col}">${c.t}</span><b>${c.topic}</b><div class="ans" style="margin-top:3px">${c.clean}</div><div class="mut">원문: ${c.quote}</div></div>`).join("")}</div>`:""}
  ${D.points.length?`<div class="card"><h4>출제 포인트</h4><ul class="li">${D.points.map(p=>`<li>${p}</li>`).join("")}</ul></div>`:""}
  ${D.traps.length?`<div class="card"><h4>함정</h4><ul class="li">${D.traps.map(p=>`<li>${p}</li>`).join("")}</ul></div>`:""}
  ${D.memo.length?`<div class="card"><h4>암기·연결 팁</h4><ul class="li">${D.memo.map(p=>`<li>${p}</li>`).join("")}</ul></div>`:""}`,
 tool:()=>D.tool?D.tool.html:""
};
let cardI=0,bi=0,ci=0,oi=0;
function bindCard(){
  el("fl").onclick=()=>el("fl").classList.toggle("f");
  el("flipb").onclick=e=>{e.stopPropagation();el("fl").classList.toggle("f")};
  el("prev").onclick=()=>{cardI=(cardI+D.cards.length-1)%D.cards.length;paint()};
  el("next").onclick=()=>{cardI=(cardI+1)%D.cards.length;paint()};
}
function norm(s){return (s||"").replace(/\s+/g,"").replace(/[.,!?"'’”]/g,"").toLowerCase()}
function bindBlank(){
  const b=D.blanks[bi],inp=el("bin"),fb=el("bfb");
  inp.onkeydown=e=>{if(e.key==="Enter")el("bchk").click()};
  el("bchk").onclick=()=>{
    const v=norm(inp.value), t=norm(b.a);
    if(!v)return;
    const ok=v===t||(v.length>=2&&t.includes(v));
    fb.className=ok?"ok":"no";
    fb.innerHTML=(ok?"정답 — ":"아쉽습니다 — ")+"<b>"+b.a+"</b>";
    add(ok);
  };
  el("bhint").onclick=()=>{fb.className="mut";fb.textContent="힌트: «"+b.a.slice(0,1)+"» 로 시작, "+b.a.length+"글자"};
  el("bskip").onclick=()=>{fb.className="mut";fb.innerHTML="정답: <b>"+b.a+"</b>";add(false)};
}
function bindCmp(){
  const c=D.cmp[ci],fb=el("cfb");
  document.querySelectorAll("[data-a]").forEach(btn=>btn.onclick=()=>{
    const pick=btn.dataset.a==="1"?1:0, ok=pick===c.a;
    fb.className=ok?"ok":"no";
    fb.innerHTML=(ok?"맞습니다. ":"틀렸습니다. ")+(c.a?"전사본에 그대로 있는 문장입니다.":"낱말이 바뀐 문장입니다.")+"<br>전사 원문: "+c.o;
    add(ok);
  });
}
function bindOrd(){
  const o=D.ord[oi];let picked=[];
  const slot=el("oslot"),fb=el("ofb");
  const paint2=()=>{slot.innerHTML=picked.map(i=>`<span class="chip">${o.chips[i]}</span>`).join(" ");
    el("ochips").querySelectorAll("[data-c]").forEach(c=>c.classList.toggle("done",picked.includes(+c.dataset.c)))};
  el("ochips").querySelectorAll("[data-c]").forEach(c=>c.onclick=()=>{
    if(picked.includes(+c.dataset.c))return;picked.push(+c.dataset.c);paint2();
    if(picked.length===o.chips.length){
      const ok=picked.join(",")===o.order.join(",");
      fb.className=ok?"ok":"no";fb.innerHTML=(ok?"정답입니다. ":"순서가 다릅니다. ")+"정답: "+o.chips.join(" ");add(ok);
    }});
  el("oreset").onclick=()=>{picked=[];fb.textContent="";paint2()};
  paint2();
}
function bindTool(){
  const t=D.tool;
  if(t.kind==="calc"){
    const r=el("toolOut");
    const upd=()=>{const a=+el("ta").value,b=+el("tb").value;r.innerHTML=t.calc(a,b)};
    el("ta").oninput=upd;el("tb").oninput=upd;upd();
  }
  if(t.kind==="order"){
    let picked=[];
    const out=el("toolOut");
    const draw=()=>{out.innerHTML=picked.map(i=>`<span class="chip">${t.items[i]}</span>`).join(" ")};
    el("toolChips").querySelectorAll("[data-i]").forEach(c=>c.onclick=()=>{
      if(picked.includes(+c.dataset.i))return;picked.push(+c.dataset.i);draw();
      if(picked.length===t.items.length){
        const ok=picked.join(",")===t.answer.join(",");
        out.innerHTML+=(ok?' <span class="ok">정답</span>':' <span class="no">다시 — 정답: '+t.answer.map(i=>t.items[i]).join(" → ")+'</span>');
        add(ok);
      }});
    el("toolReset").onclick=()=>{picked=[];draw()};
    draw();
  }
}
paint();el("sc").textContent="점수 0 / 0";
</script></body></html>'''


def js(o):
    s = json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    return s.replace('</', '<\\/').replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')


def build_tool(t, terms):
    """과목별 미니 도구 — 회차 자료로만 만든다."""
    subj = t['subject']
    body = T_BODY[t['id']]
    if subj == '미적분Ⅰ':
        m = re.search(r'([A-Za-z])\s*=\s*([^ ]{2,24})', body)
        return {'name': '부호·계산 점검', 'kind': 'calc',
                'html': '''<div class="card"><h4>정적분 계산 점검기</h4>
<div class="mut">F(b) − F(a)에서 빼는 식 전체에 괄호를 씌워 계산합니다. 아래 두 값을 넣어 부호와 괄호를 확인하세요.</div>
<div class="row"><input class="it" id="ta" type="number" value="2" placeholder="F(b)"><input class="it" id="tb" type="number" value="-3" placeholder="F(a)"></div>
<div class="card" style="margin-top:10px"><div id="toolOut" class="q"></div></div></div>''',
                'calc': '__CALC__'}
    if subj == '물리학Ⅰ':
        return {'name': '비례 관계 계산', 'kind': 'calc',
                'html': '''<div class="card"><h4>전기 용량 C = εS/d 계산기</h4>
<div class="mut">면적 S(cm²)와 간격 d(mm)를 바꾸면 전기 용량이 몇 배가 되는지 바로 보여 줍니다.</div>
<div class="row"><input class="it" id="ta" type="number" value="100" placeholder="면적 S(cm²)"><input class="it" id="tb" type="number" value="1" placeholder="간격 d(mm)"></div>
<div class="card" style="margin-top:10px"><div id="toolOut" class="q"></div></div></div>''',
                'calc': '__CALC__'}
    if subj == '생명과학':
        # 분류 8단계가 실제 수업에 나온 회차만 정렬 도구 제공
        steps = ['역', '계', '문', '강', '목', '과', '속', '종']
        if '분류' in body and all(s in body for s in ['종', '속', '과']):
            order = list(range(8))
            return {'name': '분류 8단계 정렬', 'kind': 'order', 'items': ['종', '역', '과', '계', '속', '강', '목', '문'],
                    'answer': [1, 3, 7, 5, 6, 4, 2, 0],
                    'html': '''<div class="card"><h4>분류 8단계 정렬</h4><div class="mut">가장 넓은 것(역)부터 가장 좁은 것(종)까지 순서대로 누르세요.</div>
<div id="toolOut" class="bl" style="margin-top:8px;min-height:40px"></div>
<div id="toolChips" style="margin-top:6px">__CHIPS__</div>
<div class="row"><button class="btn" id="toolReset">다시</button></div></div>'''}
    return None


T_BODY = {t['id']: t['body'] for t in RAW['transcripts']}


def make(t, note, comments):
    tid = t['id']
    random.seed(tid)
    body = t['body']
    terms = terms_of(tid, note)
    ss = sents(body)
    # 카드 — 용어 + 그 용어가 나오는 AI 해설/전사 문장
    cards, ctx_used = [], set()
    for term in terms:
        v = card_of(term, note, tid)
        if v and term != v and v not in ctx_used:
            ctx_used.add(v)
            cards.append({'k': esc(term), 'v': esc(v)})
        if len(cards) >= 7:
            break
    if len(cards) < 3 and note:
        # 용어가 부족하면 AI 해설 포인트 자체를 카드로(앞머리를 제목으로)
        for p in (note.get('points') or []) + (note.get('traps') or []):
            txt = strip_tags(p)
            if len(txt) < 12:
                continue
            head = txt.split('—')[0].split('·')[0].strip()[:24]
            cards.append({'k': esc(head), 'v': esc(txt[:170])})
            if len(cards) >= 4:
                break
    # 빈칸 — 핵심어가 든 전사 문장, 부족하면 문장에서 긴 낱말을 가린다
    blanks = []
    # 1순위: AI 해설의 정제된 문장(굵게 표시한 핵심어를 가린다)
    if note:
        for ptxt in (note.get('points') or []) + (note.get('traps') or []) + (note.get('memo') or []):
            t2 = strip_tags(ptxt)
            if not (14 <= len(t2) <= 150):
                continue
            hit = [x for x in terms if x in t2 and t2.count(x) == 1]
            w = max(hit, key=len) if hit else None
            if not w:
                # 굵게 표시한 말 → 없으면 가장 긴 낱말
                bold = [strip_tags(x) for x in re.findall(r'<b>(.+?)</b>', ptxt)]
                bold = [x for x in bold if x in t2 and t2.count(x) == 1 and 2 <= len(x) <= 24]
                if bold:
                    w = max(bold, key=len)
                else:
                    ws = [x for x in re.findall(r'[가-힣A-Za-z]{3,10}', t2) if x not in STOP]
                    if not ws:
                        continue
                    w = max(ws, key=len)
                    if t2.count(w) != 1:
                        continue
            else:
                pass
            if any(b['a'] == esc(w) for b in blanks):
                continue
            blanks.append({'q': esc(t2).replace(esc(w), '<u>＿＿＿</u>', 1), 'a': esc(w)})
            if len(blanks) >= 6:
                break
    for term in terms:
        if len(blanks) >= 6:
            break
        for s2 in ss:
            if term in s2 and s2.count(term) == 1 and 12 <= len(s2) <= 140:
                q = esc(s2).replace(esc(term), '<u>＿＿＿</u>', 1)
                blanks.append({'q': q, 'a': esc(term)})
                break
        if len(blanks) >= 6:
            break
    if len(blanks) < 4:
        for s2 in ss:
            if len(blanks) >= 5:
                break
            ws = [w for w in re.findall(r'[가-힣A-Za-z]{3,10}', s2) if w not in STOP]
            if not ws or any(b['a'] == esc(ws[0]) for b in blanks):
                continue
            w = max(ws, key=len)
            if s2.count(w) != 1:
                continue
            blanks.append({'q': esc(s2).replace(esc(w), '<u>＿＿＿</u>', 1), 'a': esc(w)})
    # 원문 대조 — 그대로(O) / 낱말 바꿈(X)
    cmp = []
    if len(terms) >= 2:
        for i, s2 in enumerate(ss):
            if len(cmp) >= 5:
                break
            hit = [x for x in terms if x in s2 and s2.count(x) == 1]
            if not hit:
                continue
            term = hit[0]
            if i % 2 == 0:
                cmp.append({'q': esc(s2), 'a': 1, 'o': esc(s2)})
            else:
                other = [x for x in terms if x != term and x not in s2]
                if not other:
                    cmp.append({'q': esc(s2), 'a': 1, 'o': esc(s2)})
                else:
                    fake = s2.replace(term, other[0], 1)
                    cmp.append({'q': esc(fake), 'a': 0, 'o': esc(s2)})
    # 재조립 — 짧은 문장 3개
    ords = []
    for s2 in ss:
        if not (22 <= len(s2) <= 80):
            continue
        ch = s2.split()
        if not (3 <= len(ch) <= 8):
            continue
        idx = list(range(len(ch)))
        sh = idx[:]
        random.shuffle(sh)
        if sh == idx:
            sh = sh[1:] + sh[:1]
        ords.append({'chips': [esc(c) for c in ch], 'order': sh})
        if len(ords) >= 3:
            break
    pts = [p for p in (note or {}).get('points', [])]
    trs = [p for p in (note or {}).get('traps', [])]
    memo = [p for p in (note or {}).get('memo', [])]
    cms = [{'t': c['type'], 'topic': esc(c['topic']), 'clean': esc(c['clean']), 'quote': esc(c['quote']),
            'col': {'exam': '#7f1d1d', 'scope': '#155e75', 'key': '#4c1d95', 'trap': '#78350f', 'task': '#134e4a'}[c['type']]}
           for c in comments]
    line = esc(strip_tags((note or {}).get('line') or (ss[0] if ss else t['title'])))
    concept = esc(strip_tags((note or {}).get('concept') or ' '.join(ss[:3])))[:1200]
    tool = build_tool(t, terms)
    data = {'line': line, 'concept': concept, 'cards': cards, 'blanks': blanks, 'cmp': cmp, 'ord': ords,
            'points': pts, 'traps': trs, 'memo': memo, 'cm': cms, 'tool': None}
    if tool:
        tl = dict(tool)
        if tl.get('kind') == 'order':
            tl['html'] = tl['html'].replace('__CHIPS__', ''.join(
                f'<span class="chip" data-i="{i}">{esc(it)}</span>' for i, it in enumerate(tl['items'])))
        data['tool'] = {k: v for k, v in tl.items() if k in ('name', 'kind', 'html', 'items', 'answer')}
    h = (APP_TMPL.replace('__TITLE__', esc(f"{t['subject']} · {t['title'][:48]}"))
         .replace('__ACC__', COLOR[t['subject']]).replace('__SUBJ__', esc(t['subject']))
         .replace('__DATE__', t['date']).replace('__P__', str(t['period']) if t['period'] else '교시 미상')
         .replace('__CHARS__', f"{len(body):,}").replace('__TITLE__', esc(t['title']))
         .replace('__LABEL__', '전사본·AI 해설 기반 자동 구성'))
    if tool and 'calc' in tool:
        if t['subject'] == '물리학Ⅰ':
            fn = 'const k=8.85e-12;const C=(s,d)=>{const a=s*1e-4,dd=d*1e-3;return k*a/d};const c0=C(100,1);const out=(a,b)=>{const v=C(a,b);return "<b>C = εS/d</b> 기준으로 "+a+"cm² · "+b+"mm → 기준(100cm²·1mm)의 <b>"+(v/c0).toFixed(2)+"배</b>"+((a/100)*(1/b)).toFixed(2)+"배(이론) · 면적에 비례, 간격에 반비례"};'
        else:
            fn = 'const out=(a,b)=>{const v=+(a-b).toFixed(6);const w=a<0?`|${a}|`:a;return "F(b) − F(a) = ("+a+") − ("+b+") = <b>"+v+"</b><br><span style=\\"color:#93a1b3\\">빼는 식 전체를 괄호로 묶었는지 확인 — (" + a + ") − (" + b + ")</span>"};'
        h = h.replace('const D=__DATA__;', 'const D=__DATA__;\n' + fn)
    h = h.replace('__DATA__', js(data))
    return h


def main():
    notes = AI
    cm_by = {}
    for c in CM:
        cm_by.setdefault(c['lec'], []).append(c)
    apps = []
    for t in RAW['transcripts']:
        if t['subject'] not in ORDER:
            continue
        h = make(t, notes.get(t['id']), cm_by.get(t['id'], []))
        for b in BAD:
            if b in h:
                raise SystemExit(f'개인정보 의심 {b} / {t["id"]}')
        apps.append({'id': 'sapp_' + t['id'], 'name': (f"{t['subject']} · {t['period']}교시 맞춤 학습앱" if t['period'] else f"{t['subject']} · 교시 미상 맞춤 학습앱"),
                     'subject': t['subject'], 'date': t['date'], 'period': t['period'],
                     'lectid': t['id'], 'kb': round(len(h.encode()) / 1024, 1), 'html': h})
    json.dump(apps, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    tot = sum(a['kb'] for a in apps)
    print('apps', len(apps), '| total', round(tot / 1024, 2), 'MB | bytes', os.path.getsize(OUT))
    print('min/max kb', min(a['kb'] for a in apps), max(a['kb'] for a in apps))


if __name__ == '__main__':
    main()
