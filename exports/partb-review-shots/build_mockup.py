import json, re, os

SRC = "artifacts/exam2-full-1019-1201-app.html"
OUT = "artifacts/pickle-hanbyeol-issue5-partb-mockup.html"

src = open(SRC, encoding="utf-8").read()
DATA = json.loads(re.search(r'const DATA = (\{.*?\});\n', src, re.S).group(1))

# --- 제안 팔레트 적용 (색만 교체, 데이터는 A 원본 그대로) ---
NEW = {
 "물리학Ⅰ":"#1d4ed8","정치":"#6d28d9","영어Ⅱ":"#0e7490","스포츠과학":"#4d7c0f",
 "독서와작문":"#b45309","음악감상과비평":"#9d174d","인간과심리":"#a21caf","생명과학":"#15803d",
 "미적분Ⅰ":"#b91c1c","지구과학":"#0f766e","법과사회":"#3730a3","진로활동":"#475569",
}
OLD = {k: v["color"] for k, v in DATA["subjects"].items()}
for k, v in NEW.items():
    if k in DATA["subjects"]:
        DATA["subjects"][k]["color"] = v
DATA["_paletteFrom"] = OLD

html = """<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>[Part B 개선안 목업] 태인고 2-2 · 2차고사 교시별 정리</title>
<style>
:root{
  --bg:#f5f6f8; --card:#fff; --line:#e4e7ec; --txt:#14181f; --sub:#5b6673; --faint:#6b7280;
  --tt-bg:#ffffff; --tt-line:#c3ccd8; --tt-txt:#475569;
  --empty-line:#8494a4; --empty-hatch:#dde3ea;
}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;padding:0;background:var(--bg);color:var(--txt);
  font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif;
  -webkit-text-size-adjust:100%;overflow-x:hidden}
body{padding-bottom:24px}
header{position:sticky;top:0;z-index:30;background:rgba(245,246,248,.96);backdrop-filter:blur(10px);
  border-bottom:1px solid var(--line);padding:9px 14px 0}
h1{font-size:14.5px;margin:0;font-weight:800;letter-spacing:-.2px;line-height:1.3}
.h1sub{font-size:11px;color:var(--sub);margin-top:2px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.dday{background:#111827;color:#fff;border-radius:999px;padding:2px 8px;font-weight:800;font-size:11px}
.dday.hot{background:#b91c1c}
.tabs{display:flex;gap:2px;margin-top:8px;overflow-x:auto;scrollbar-width:none}
.tabs::-webkit-scrollbar{display:none}
.tab{flex:0 0 auto;border:0;background:transparent;color:var(--sub);font-size:12.5px;font-weight:700;
  padding:11px 11px 11px;border-bottom:2.5px solid transparent;font-family:inherit;min-height:44px}
.tab.on{color:var(--txt);border-bottom-color:var(--txt)}
main{padding:12px 12px 0;max-width:760px;margin:0 auto}
.view{display:none}.view.on{display:block}

/* ==== NEW: 시험 직전 3일 ==== */
.e3{background:#111827;color:#fff;border-radius:14px;margin-bottom:12px;overflow:hidden}
.e3bar{display:flex;align-items:center;gap:8px;padding:0 12px;min-height:48px;cursor:pointer;width:100%;
  background:transparent;border:0;color:#fff;font-family:inherit;text-align:left}
.e3bar .lb{font-size:11px;font-weight:900;background:#b91c1c;border-radius:6px;padding:2px 6px;flex:0 0 auto}
.e3bar .t{font-size:12px;font-weight:800;flex:1 1 auto;line-height:1.25}
.e3bar .chev{font-size:11px;opacity:.7;transition:transform .2s}
.e3.open .e3bar .chev{transform:rotate(180deg)}
.e3body{display:none;padding:0 13px 11px}
.e3.open .e3body{display:block}
.e3 h2{margin:0 0 2px;font-size:13px;font-weight:900;letter-spacing:-.2px}
.e3 .sub{font-size:11px;opacity:.72;margin-bottom:10px}
.e3day{border-top:1px solid rgba(255,255,255,.16);padding:9px 0 3px}
.e3day .row{display:flex;align-items:center;gap:7px;margin-bottom:6px}
.e3day .dd{font-size:10.5px;font-weight:900;background:rgba(255,255,255,.14);border-radius:6px;padding:2px 6px}
.e3day .cd{font-size:10.5px;opacity:.7}
.e3sub{display:flex;gap:6px;flex-wrap:wrap}
.e3sub button{display:flex;align-items:center;gap:6px;border:0;border-radius:9px;padding:7px 9px;
  font-family:inherit;font-size:12px;font-weight:800;color:#fff;min-height:34px}
.e3sub button small{font-weight:700;opacity:.8;font-size:10.5px}
.e3 .tip{font-size:10.5px;opacity:.65;margin-top:8px;line-height:1.5}

/* ==== 범례 (카드마다 반복) ==== */
.legend{display:flex;flex-wrap:wrap;gap:9px;font-size:11px;color:var(--sub);margin:0 0 10px;align-items:center}
.lg{display:flex;align-items:center;gap:5px}
.sw{width:13px;height:13px;border-radius:4px;display:inline-block}
.sw.data{background:#1d4ed8}
.sw.tt{background:var(--tt-bg);border:1px solid var(--tt-line)}
.sw.none{background:#fff;border:1.5px dashed var(--empty-line);
  background-image:repeating-linear-gradient(45deg,var(--empty-hatch) 0 1.5px,transparent 1.5px 6px)}
.legend.inline{margin:2px 2px 8px;font-size:10px;gap:7px}
.legend.inline .sw{width:10px;height:10px;border-radius:3px}

.chips{display:flex;gap:6px;overflow-x:auto;padding:0 0 10px;scrollbar-width:none}
.chips::-webkit-scrollbar{display:none}
.chip{flex:0 0 auto;display:flex;align-items:center;gap:5px;border:1px solid var(--line);background:#fff;
  border-radius:999px;padding:8px 11px;font-size:12px;font-weight:700;color:#374151;font-family:inherit;min-height:44px}
.chip .dot{width:9px;height:9px;border-radius:3px;display:inline-block}
.chip.on{background:#111827;color:#fff;border-color:#111827}
.chip.on .dot{box-shadow:0 0 0 1.5px rgba(255,255,255,.8)}

.week{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 10px 8px;margin-bottom:12px;
  box-shadow:0 1px 2px rgba(16,24,40,.04)}
.wkh{display:flex;justify-content:space-between;align-items:baseline;margin:0 2px 4px}
.wkh b{font-size:12.5px}.wkh span{font-size:11px;color:var(--faint)}
.grid{display:grid;grid-template-columns:20px repeat(5,minmax(0,1fr));gap:4px}
.gh{font-size:10.5px;color:var(--sub);text-align:center;font-weight:700;padding-bottom:2px;line-height:1.25}
.gh b{display:block;font-size:11.5px;color:var(--txt);font-weight:800}
.ph{font-size:10px;color:var(--faint);text-align:center;display:flex;align-items:center;justify-content:center}
.cell{position:relative;min-height:44px;border-radius:9px;display:flex;flex-direction:column;
  align-items:center;justify-content:center;font-size:11.5px;font-weight:800;cursor:pointer;
  padding:3px 1px;line-height:1.15;transition:transform .08s}
.cell:active{transform:scale(.96)}
.cell.d{color:#fff;box-shadow:0 1px 3px rgba(16,24,40,.18)}
.cell.tt{background:var(--tt-bg);border:1px solid var(--tt-line);color:var(--tt-txt);font-weight:700}
.cell.none{background:#fff;border:1.5px dashed var(--empty-line);cursor:default;
  background-image:repeating-linear-gradient(45deg,var(--empty-hatch) 0 1.5px,transparent 1.5px 7px)}
.cell.ev{background:#fff7ed;color:#92400e;border:1.5px solid #f0b678;font-size:10px}
.cell .cnt{position:absolute;top:2px;right:3px;background:rgba(255,255,255,.95);color:#111827;
  border-radius:999px;font-size:10px;font-weight:800;padding:0 4px;min-width:15px;line-height:13px;text-align:center}
/* 옆반·교시확인 표시: 글자 대신 모양(모서리 삼각형 / 빈 원) */
.cell .mk{position:absolute;left:2px;bottom:2px;width:0;height:0;border-style:solid;
  border-width:0 0 8px 8px;border-color:transparent transparent rgba(255,255,255,.95) transparent}
.cell .mk.check{width:7px;height:7px;border:2px solid rgba(255,255,255,.95);border-radius:50%;border-style:solid;background:transparent}

.wev{display:flex;gap:6px;margin-top:7px;padding-top:7px;border-top:1px dashed var(--line);font-size:10.5px;color:var(--sub);flex-wrap:wrap}
.wev i{font-style:normal;background:#f3f4f6;border-radius:6px;padding:2px 6px;color:#4b5563}
.wev i.hot{background:#fef2f2;color:#b91c1c}
.logic{font-size:11.5px;color:var(--sub);background:#fff;border:1px solid var(--line);border-radius:12px;
  padding:10px 12px;line-height:1.7;margin-bottom:12px}
.logic b{color:var(--txt)}

.scard{background:#fff;border:1px solid var(--line);border-radius:14px;padding:13px 14px;margin-bottom:10px;position:relative;overflow:hidden}
.scard::before{content:"";position:absolute;left:0;top:0;bottom:0;width:5px;background:var(--c,#999)}
.scard h3{margin:0 0 3px;font-size:14.5px;display:flex;align-items:center;gap:7px}
.scard .exam{font-size:11px;color:var(--sub);margin-bottom:8px}
.scard .scope{font-size:12px;line-height:1.6;background:#f8f9fb;border-radius:9px;padding:8px 10px;margin-bottom:9px;color:#374151}
.scope .last{display:block;margin-top:6px;font-size:11px;color:#6b7280}
.info{background:#fff;border:1px solid var(--line);border-radius:14px;padding:13px 14px;margin-bottom:10px;font-size:12.5px;line-height:1.7}
.info h3{margin:0 0 8px;font-size:13.5px}
.info ul{margin:0;padding-left:17px;color:#374151}.info li{margin-bottom:5px}
.mini{font-size:11px;color:var(--faint);text-align:center;margin:14px 0 8px;line-height:1.6}
#bd{position:fixed;inset:0;background:rgba(15,23,42,.45);opacity:0;pointer-events:none;transition:.18s;z-index:50}
#bd.on{opacity:1;pointer-events:auto}
#sh{position:fixed;left:0;right:0;bottom:0;z-index:60;background:#fff;border-radius:18px 18px 0 0;
  transform:translateY(102%);transition:transform .22s ease;max-height:84vh;display:flex;flex-direction:column;
  box-shadow:0 -8px 30px rgba(15,23,42,.2)}
#sh.on{transform:translateY(0)}
.shh{padding:14px 16px 10px;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;gap:10px;align-items:flex-start}
.shh .dt{font-size:11.5px;color:var(--sub);font-weight:700}
.shh .st{font-size:18px;font-weight:900;letter-spacing:-.4px;margin-top:1px}
.shh button{border:0;background:#f3f4f6;border-radius:999px;width:44px;height:44px;font-size:15px;color:#4b5563;font-family:inherit}
.shb{padding:12px 16px 22px;overflow-y:auto}
.rc{border:1px solid var(--line);border-radius:12px;padding:11px 12px;margin-bottom:10px}
.rc .rh{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px}
.rc .sub{font-size:10.5px;font-weight:800;color:#fff;border-radius:6px;padding:2px 7px}
.rc .bdg{font-size:10px;font-weight:800;background:#fff1f2;color:#be123c;border-radius:6px;padding:2px 6px}
.rc .tt{font-size:13.5px;font-weight:800;line-height:1.35;margin:2px 0 7px}
.rc ul{margin:0;padding-left:16px;font-size:12.5px;line-height:1.65;color:#374151}
.rc .src{margin-top:7px;font-size:10.5px;color:var(--faint)}
.emptybox{background:#f8f9fb;border:1px dashed #c3ccd8;border-radius:12px;padding:13px;font-size:12.5px;line-height:1.6;color:#4b5563}
.scopebox{margin-top:12px;background:#f8f9fb;border-radius:12px;padding:11px 12px;font-size:12px;line-height:1.6}
.scopebox b{display:block;font-size:11px;color:var(--sub);margin-bottom:4px}
@media(min-width:640px){.cell{min-height:48px;font-size:12px}#sh{left:50%;right:auto;transform:translate(-50%,102%);width:min(640px,100%)}#sh.on{transform:translate(-50%,0)}}
</style>
</head>
<body>
<header>
  <h1>태인고 2-2 · 2차고사 교시별 정리 <span style="font-weight:700;font-size:10.5px;color:#6b7280">Part B 개선안 목업</span></h1>
  <div class="h1sub"><span>2026-10-19 ~ 12-01</span><span id="dday" class="dday">-</span><span id="cnt"></span></div>
  <nav class="tabs" id="tabs">
    <button class="tab on" data-v="matrix">날짜×교시</button>
    <button class="tab" data-v="exam">시험 직전 3일</button>
    <button class="tab" data-v="subject">과목별 범위</button>
    <button class="tab" data-v="info">데이터 안내</button>
  </nav>
</header>
<main>
  <section class="view on" id="v-matrix">
    <div class="e3" id="e3"></div>
    <div class="legend">
      <span class="lg"><i class="sw data"></i>자료 있음</span>
      <span class="lg"><i class="sw tt"></i>수업만</span>
      <span class="lg"><i class="sw none"></i>빈칸</span>
    </div>
    <div class="chips" id="chips"></div>
    <div id="weeks"></div>
    <div class="logic"><b>읽는 법</b> — 진한 칸 = 실제 수업 기록이 있는 교시(눌러서 내용 보기). <b>흰 바탕 + 회색 테두리 + 과목 글자</b> = 수업은 있으나 기록이 없는 교시. <b>점선 + 사선 무늬</b> = 수업이 아예 없는 칸. 왼쪽 아래 흰 <b>삼각형</b>은 옆반·보충 자료, 흰 <b>빈 원</b>은 라벨이 시간표와 어긋난 기록(교시 확인 필요)입니다.</div>
  </section>
  <section class="view" id="v-exam"><div id="exam"></div></section>
  <section class="view" id="v-subject"><div id="subjects"></div></section>
  <section class="view" id="v-info"><div id="info"></div></section>
  <div class="mini">Part B(한별 피클) 개선안 목업 · 데이터는 Part A 원본 그대로, 색·상태·직전 3일 UX만 제안 방식으로 바꾼 비교용 파일입니다.</div>
</main>
<div id="bd"></div>
<div id="sh" role="dialog" aria-modal="true">
  <div class="shh"><div><div class="dt" id="shdt"></div><div class="st" id="shst"></div></div><button id="shx" aria-label="닫기">✕</button></div>
  <div class="shb" id="shb"></div>
</div>
<script>
const DATA = __DATA__;
const SUBJ=DATA.subjects, TPL=DATA.template, EV=DATA.events;
const ORDER=['독서와작문','물리학Ⅰ','지구과학','정치','법과사회','영어Ⅱ','생명과학','미적분Ⅰ','인간과심리','음악감상과비평','스포츠과학','진로활동'];
const p2=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const parse=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const fmt=s=>{const d=parse(s);return (d.getMonth()+1)+'월 '+d.getDate()+'일('+DATA.weekdays[(d.getDay()+6)%7]+')'};
const shortDate=s=>{const d=parse(s);return (d.getMonth()+1)+'/'+d.getDate()};
const REC={},LOOSE={};
DATA.records.forEach(r=>{ if(r.p){(REC[r.d+'-'+r.p]=REC[r.d+'-'+r.p]||[]).push(r)} else {(LOOSE[r.d]=LOOSE[r.d]||[]).push(r)} });
const recCountByDate={}; DATA.records.forEach(r=>recCountByDate[r.d]=(recCountByDate[r.d]||0)+1);

/* D-day */
(()=>{const now=new Date();
 const diff=Math.ceil((new Date(2026,11,7)-new Date(now.getFullYear(),now.getMonth(),now.getDate()))/86400000);
 const el=document.getElementById('dday');
 if(diff>0){el.textContent='시험 D-'+diff; if(diff<=7)el.classList.add('hot')}
 else if(diff===0){el.textContent='시험 1일차';el.classList.add('hot')}
 else{el.textContent='시험 기간';el.classList.add('hot')}
 document.getElementById('cnt').textContent='기록 '+DATA.records.length+'건 · '+Object.keys(recCountByDate).length+'일';
})();

/* ==== 시험 직전 3일 카드 ==== */
const lastRec=(name)=>{const rs=DATA.records.filter(r=>r.s===name); return rs.length?rs[rs.length-1]:null};
(()=>{
  const days=[['12/07(월)','2026-12-07',[['독서와작문','1교시 09:10'],['물리학Ⅰ','2교시'],['지구과학','2교시(선택)']]],
              ['12/08(화)','2026-12-08',[['정치','2교시'],['법과사회','2교시(선택)'],['영어Ⅱ','3교시']]],
              ['12/09(수)','2026-12-09',[['생명과학','1교시'],['미적분Ⅰ','2교시']]]];
  const bar='<button class="e3bar" id="e3toggle" aria-expanded="false"><span class="lb">D-6</span>'
    +'<span class="t">12/07 독서·물리/지구 → 12/08 정치/법·영어 → 12/09 생·미적</span><span class="chev">▼</span></button>';
  let h=bar+'<div class="e3body"><h2>시험 직전 3일 — 이 순서로 보세요</h2><div class="sub">기록이 끝난 12/01부터 12/07 첫 시험까지 6일 · 과목을 누르면 범위와 마지막 수업 기록으로 이동</div>';
  days.forEach(([label,iso,subs])=>{
    const d=Math.round((parse(iso)-parse('2026-12-01'))/86400000);
    h+='<div class="e3day"><div class="row"><span class="dd">'+label+'</span><span class="cd">D-'+(6+d)+'</span></div><div class="e3sub">';
    subs.forEach(([name,slot])=>{
      const c=(SUBJ[name]||{}).color||'#475569';
      h+='<button style="background:'+c+'" data-subj="'+name+'">'+name+'<small>'+slot+'</small></button>';
    });
    h+='</div></div>';
  });
  h+='<div class="tip">지필 대상이 아닌 인간과 심리·음악 감상과 비평·스포츠과학은 이 카드에서 뺐습니다(수행·실기).</div></div>';
  document.getElementById('e3').innerHTML=h;
  document.getElementById('e3toggle').onclick=()=>{
    const el=document.getElementById('e3'); el.classList.toggle('open');
    document.getElementById('e3toggle').setAttribute('aria-expanded', el.classList.contains('open'));
  };
})();

/* 필터 */
let filter='all';
const chipBox=document.getElementById('chips');
const chips=[{k:'all',n:'전체'},{k:'data',n:'자료 있는 날만'}].concat(ORDER.filter(k=>SUBJ[k]).map(k=>({k,n:SUBJ[k].short+' '+k,c:SUBJ[k].color})));
chips.forEach(c=>{
  const b=document.createElement('button');
  b.className='chip'+(c.k==='all'?' on':''); b.dataset.k=c.k;
  b.innerHTML=(c.c?'<i class="dot" style="background:'+c.c+'"></i>':'')+c.n;
  b.onclick=()=>{filter=c.k;[...chipBox.children].forEach(x=>x.classList.toggle('on',x.dataset.k===filter));renderWeeks()};
  chipBox.appendChild(b);
});

function subjectAt(ds,p){
  const d=parse(ds),wd=(d.getDay()+6)%7,ev=EV[ds];
  if(ev){ if(ev.blank&&ev.blank.indexOf(p)>=0)return null; if(ev.all_blank)return null;
          if(ev.override&&(p in ev.override))return ev.override[p]; }
  if(wd>4)return null;
  const t=TPL[String(wd)]||[]; return t[p-1]||null;
}
function cellHTML(ds,p){
  const ev=EV[ds]||{}, s=subjectAt(ds,p), recs=REC[ds+'-'+p]||[];
  if(recs.length){
    const subj=recs[0].s, col=(SUBJ[subj]||{}).color||'#475569';
    const mk=recs[0].tag?'<span class="mk'+(recs[0].tag.indexOf('확인')>=0?' check':'')+'" aria-hidden="true"></span>':'';
    const lab=(SUBJ[subj]||{}).short||'·';
    return '<div class="cell d" style="background:'+col+'" data-d="'+ds+'" data-p="'+p+'" role="button" tabindex="0" aria-label="'+fmt(ds)+' '+p+'교시 '+subj+' 기록 '+recs.length+'건'+(recs[0].tag?' '+recs[0].tag:'')+'">'
      +'<span>'+lab+'</span>'+mk+'<span class="cnt">'+recs.length+'</span></div>';
  }
  if(s){
    if(filter==='data')return '<div class="cell none" style="background-image:none"></div>';
    return '<div class="cell tt" data-d="'+ds+'" data-p="'+p+'" role="button" tabindex="0" aria-label="'+fmt(ds)+' '+p+'교시 '+s+' 수업 · 기록 없음"><span>'+(SUBJ[s]||{}).short+'</span></div>';
  }
  if(filter==='data')return '<div class="cell none" style="background-image:none"></div>';
  if(ev.all_blank)return '<div class="cell ev" data-d="'+ds+'" data-p="'+p+'">행사</div>';
  return '<div class="cell none"></div>';
}
function renderWeeks(){
  const box=document.getElementById('weeks'); box.innerHTML='';
  let cur=parse(DATA.start); const end=parse(DATA.end); const all=[];
  while(cur<=end){all.push(ymd(cur));cur=new Date(cur.getTime()+86400000)}
  const weeks=[]; let wk=[];
  all.forEach(ds=>{wk.push(ds); if(parse(ds).getDay()===0){weeks.push(wk);wk=[]}});
  if(wk.length)weeks.push(wk);
  const legend='<div class="legend inline"><span class="lg"><i class="sw data"></i>자료</span><span class="lg"><i class="sw tt"></i>수업만</span><span class="lg"><i class="sw none"></i>빈칸</span></div>';
  let n=0;
  weeks.forEach(wk=>{
    const mon=wk.filter(ds=>![0,6].includes(parse(ds).getDay()));
    if(!mon.length)return;
    if(filter==='data'&&!mon.some(ds=>(recCountByDate[ds]||0)>0))return;
    if(filter!=='all'&&filter!=='data'&&!mon.some(ds=>DATA.records.some(r=>r.d===ds&&r.s===filter)))return;
    n++;
    const card=document.createElement('div'); card.className='week';
    let h='<div class="wkh"><b>'+n+'주차</b><span>'+shortDate(wk[0])+' ~ '+shortDate(wk[wk.length-1])+'</span></div>'+legend;
    h+='<div class="grid"><div class="gh"></div>';
    mon.forEach(ds=>{const d=parse(ds);h+='<div class="gh">'+DATA.weekdays[(d.getDay()+6)%7]+'<b>'+d.getDate()+'</b></div>'});
    for(let p=1;p<=7;p++){h+='<div class="ph">'+p+'</div>';mon.forEach(ds=>{h+=cellHTML(ds,p)})}
    h+='</div>';
    const ex=[];
    wk.filter(ds=>[0,6].includes(parse(ds).getDay())).forEach(ds=>{const e=EV[ds];if(e)ex.push('<i>'+shortDate(ds)+' '+DATA.weekdays[(parse(ds).getDay()+6)%7]+' · '+e.label+'</i>')});
    const evs=mon.filter(ds=>EV[ds]).map(ds=>{const e=EV[ds];const hot=(e.kind==='exam'||e.label.indexOf('수행')>=0)?' class="hot"':'';return '<i'+hot+'>'+shortDate(ds)+' · '+e.label+'</i>'});
    const loose=mon.filter(ds=>LOOSE[ds]&&LOOSE[ds].length).map(ds=>'<i>'+shortDate(ds)+' 교시 밖 기록 '+LOOSE[ds].length+'건</i>');
    const box2=[...evs,...loose,...ex];
    if(box2.length)h+='<div class="wev">'+box2.join('')+'</div>';
    card.innerHTML=h; box.appendChild(card);
  });
}
renderWeeks();

/* 시트 */
const sh=document.getElementById('sh'),bd=document.getElementById('bd'),shb=document.getElementById('shb');
const closeSheet=()=>{sh.classList.remove('on');bd.classList.remove('on')};
bd.onclick=closeSheet; document.getElementById('shx').onclick=closeSheet;
function openCell(ds,p){
  const recs=REC[ds+'-'+p]||[], s=subjectAt(ds,p), ev=EV[ds]||{};
  document.getElementById('shdt').textContent=fmt(ds)+' · '+p+'교시';
  const mainS=recs.length?recs[0].s:s;
  document.getElementById('shst').innerHTML=mainS?'<span style="display:inline-block;width:9px;height:9px;border-radius:3px;background:'+((SUBJ[mainS]||{}).color||'#888')+';margin-right:6px"></span>'+mainS:(ev.label||'수업 없음');
  let h='';
  if(recs.length){recs.forEach(r=>{const c=(SUBJ[r.s]||{}).color||'#475569';
    h+='<div class="rc"><div class="rh"><span class="sub" style="background:'+c+'">'+r.s+'</span>'+(r.tag?'<span class="bdg">'+r.tag+'</span>':'')+'</div><div class="tt">'+r.t+'</div><ul>'+r.k.map(x=>'<li>'+x+'</li>').join('')+'</ul><div class="src">출처 · '+r.src+'</div></div>'});
    if(s&&!recs.some(r=>r.s===s))h+='<div class="emptybox">이 교시 정규 수업은 <b>'+s+'</b>입니다. 위 기록은 옆반·보충 등 <b>다른 과목</b> 자료입니다.</div>';
  } else if(s) h+='<div class="emptybox">이 교시는 <b>'+s+'</b> 수업이 있습니다.<br>다만 녹음·공책 필기·정리본이 남아 있지 않아 <b>비워 두었습니다</b>.</div>';
  else h+='<div class="emptybox">'+(ev.all_blank?'이 날은 교과 수업이 없는 날입니다.':'수업이 편성되지 않은 교시입니다.')+(ev.label?'<br><b>'+ev.label+'</b>':'')+'</div>';
  if(mainS&&SUBJ[mainS])h+='<div class="scopebox"><b>2차고사 범위 · '+SUBJ[mainS].exam+'</b>'+SUBJ[mainS].scope+'</div>';
  shb.innerHTML=h;sh.classList.add('on');bd.classList.add('on');
}
document.addEventListener('click',e=>{
  const c=e.target.closest('.cell[data-d]'); if(c)openCell(c.dataset.d,Number(c.dataset.p));
  const b=e.target.closest('[data-subj]');
  if(b){const nm=b.dataset.subj;
    if(location.hash!=='#'+nm){location.hash=nm}
    switchView('subject');
    const el=document.querySelector('[data-card="'+nm+'"]'); if(el){el.scrollIntoView({block:'start'});el.style.outline='3px solid '+(SUBJ[nm].color)+'33'}
  }
});
function switchView(v){
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',t.dataset.v===v));
  document.querySelectorAll('.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));
  window.scrollTo({top:0,behavior:'instant'});
}
document.getElementById('tabs').onclick=e=>{const b=e.target.closest('.tab');if(b)switchView(b.dataset.v)};

/* 과목별 */
(()=>{
  const sb=document.getElementById('subjects');
  ORDER.forEach(name=>{
    const s=SUBJ[name]; if(!s)return;
    const mine=DATA.records.filter(r=>r.s===name);
    const last=lastRec(name);
    const card=document.createElement('div'); card.className='scard'; card.style.setProperty('--c',s.color); card.dataset.card=name;
    card.innerHTML='<h3><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:'+s.color+'"></span>'+name+'</h3>'
      +'<div class="exam">'+(s.exam==='지필 없음'?'지필 대상 아님 · 수행/실기':'시험 '+s.exam)+'</div>'
      +'<div class="scope">'+s.scope
      +(last?'<span class="last">마지막 수업 기록 · '+shortDate(last.d)+(last.p?' '+last.p+'교시':'')+' · '+last.t+'</span>':'<span class="last">남은 수업 기록 없음</span>')
      +'</div><div class="recs" style="display:flex;flex-wrap:wrap;gap:5px">'
      +(mine.length?mine.map(r=>'<button data-go="'+r.d+'#'+(r.p||1)+'" style="border:1px solid #e4e7ec;background:#fff;border-radius:7px;font-size:11px;padding:6px 8px;font-family:inherit;font-weight:700;color:#374151;min-height:34px">'+shortDate(r.d)+(r.p?' '+r.p+'교시':' 교시밖')+'</button>').join(''):'')+'</div>';
    sb.appendChild(card);
  });
  sb.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(!b)return;const[d,p]=b.dataset.go.split('#');switchView('matrix');setTimeout(()=>openCell(d,Number(p)),120)});
})();

/* 시험 일정 (원본과 동일 데이터 + 표) */
(()=>{
  let h='<div class="info"><h3>2차고사 시간표 (12/07 월 ~ 12/09 수)</h3><ul>';
  DATA.exam.forEach(d=>{h+='<li><b>'+d.day+'</b><ul>';d.rows.forEach(r=>{h+='<li>'+r[0]+' · '+r[1]+' — <b>'+r[2]+'</b></li>'});h+='</ul></li>'});
  h+='</ul></div>';
  h+='<div class="info"><h3>남은 6일 배분 (제안)</h3><ul>'
   +'<li><b>12/01~02</b> 독서와 작문(1일차 1교시) + 물리학Ⅰ/지구과학 범위 끝까지 1회독</li>'
   +'<li><b>12/03~04</b> 정치·법과 사회(정족수·숫자) + 영어Ⅱ 지문 구조</li>'
   +'<li><b>12/05~06</b> 생명과학 → 미적분Ⅰ 계산 연습, 1일차 과목 오답만 다시</li>'
   +'<li>시험 전날(12/06)은 12/07 두 과목만 — 마지막 날 과목은 12/08 밤에 넘깁니다</li></ul></div>';
  document.getElementById('exam').innerHTML=h;
})();

/* 데이터 안내 */
(()=>{
  let h='<div class="info"><h3>이 목업은</h3><ul><li>Part A 원본 <code>artifacts/exam2-full-1019-1201-app.html</code>의 데이터 52건을 <b>그대로</b> 쓰고, 색·상태 표현·시험 직전 UX만 Part B 제안으로 바꾼 비교용 파일입니다.</li><li>제안 근거 수치와 CSS는 <code>tasks/pickle-hanbyeol-2026-12-01-issue5-partb-review.md</code>에 정리했습니다.</li></ul></div>';
  document.getElementById('info').innerHTML=h;
})();
</script>
</body>
</html>
"""

html = html.replace("__DATA__", json.dumps(DATA, ensure_ascii=False))
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, "w", encoding="utf-8").write(html)
print("wrote", OUT, len(html))
