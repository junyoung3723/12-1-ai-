import json, re, datetime, collections, os

ROOT=os.environ.get('WORKSPACE','.')
RAW=os.environ.get('APP_RAW', os.path.join(ROOT,'artifacts/pickle-letsgo-exam2-v6-src/data/raw.json'))
raw=json.load(open(RAW)); tr=raw['transcripts']

def load(p):
    d=json.load(open(p))
    if isinstance(d,dict):
        for v in d.values():
            if isinstance(v,list): return v
    return d

sess={}
for p in [os.environ.get('PPLX_EXPORT_1202',''), os.environ.get('PPLX_EXPORT_1125','')]:
    if not p: continue
    for c in load(p):
        sess[c['context_uuid']]=c

def entries(prefix):
    for k,c in sess.items():
        if k.startswith(prefix): return k,c
    return None,None

KST=datetime.timezone(datetime.timedelta(hours=9))
def kst(iso): return datetime.datetime.fromisoformat(iso.replace('Z','+00:00')).astimezone(KST).strftime('%Y-%m-%d %H:%M')

# ---------- 마스킹 ----------
# 마스킹 이름 목록은 공개 저장소에 남기지 않는다.
# 작업 환경에서만 mask-names.local.txt(한 줄에 하나) 또는 MASK_NAMES 환경변수(쉼표 구분)로 넣는다.
import os as _os
def _load_list(env, fname):
    v = _os.environ.get(env)
    if v:
        return [x.strip() for x in v.split(',') if x.strip()]
    fp = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), fname)
    if _os.path.exists(fp):
        return [x.strip() for x in open(fp, encoding='utf-8') if x.strip() and not x.startswith('#')]
    return []
NAMES = _load_list('MASK_NAMES', 'mask-names.local.txt')
TEACHERS = _load_list('MASK_TEACHERS', 'mask-teachers.local.txt')
PART=r'(?:이|가|는|은|을|를|야|아|도|만|랑|이랑|한테|에게|과|와|의|께|께서|부터|까지|보다|처럼|네)?'
def mask(s):
    if not NAMES:
        raise SystemExit('마스킹 이름 목록이 없습니다. MASK_NAMES 또는 mask-names.local.txt 를 채운 뒤 실행하세요.')
    for n in sorted(TEACHERS,key=len,reverse=True):
        s=s.replace(n,'○○')
    for n in sorted(NAMES,key=len,reverse=True):
        s=re.sub(re.escape(n)+PART, '○○', s)
    s=s.replace('a37233095@gmail.com','○○')
    s=re.sub(r'\b\d{2,3}-\d{3,4}-\d{4}\b','○○',s)
    return s

def clean(t):
    t=re.sub(r'\r\n?','\n',t)
    t=re.sub(r'[ \t]+',' ',t)
    t=re.sub(r'\n{3,}','\n\n',t)
    return t.strip()

# ---------- 신규·보강 자료 ----------
items=[]

uid,c=entries('67ce5b6e')
items.append({
 'kind':'new','id':'px1019p3law','date':'2026-10-19','period':3,'subject':'법과사회',
 'title':'10/19 3교시 법과사회(옆반) — 소유권·형사미성년자·소년원·음주운전 사례',
 'source_label':'퍼플렉시티 전사(2026-10-19 11:43 업로드 · 3교시 법사 표기)',
 'text':mask(clean(c['entries'][0]['query'])),
 'url':f"https://www.perplexity.ai/search/{uid}",
 'basis':'첫 질의 머리말 "3교시 법사" + 업로드 11:43(3교시 직후) + 본문이 소유권·형사미성년자·소년원·음주운전(법과사회 진도). 앱에 10/19 법과사회 회차가 없었음',
 'confidence':'high'})

uid,c=entries('19a4f9f9')
txt=clean(c['entries'][0]['query'])
for i in (4,):
    q=clean(c['entries'][i]['query'])
    if q and q not in txt: txt += '\n\n' + q
items.append({
 'kind':'new','id':'px1020p3kor','date':'2026-10-20','period':3,'subject':'독서와작문',
 'title':'10/20 3교시 독서와작문 — 책 배부·1분 발표·PPT 수행평가 안내(비시험범위)',
 'source_label':'퍼플렉시티 전사(2026-10-20 18:27 업로드)',
 'text':mask(txt),
 'url':f"https://www.perplexity.ai/search/{uid}",
 'basis':'본문이 "이번 주는 책 읽기·수행평가(PPT 1장·1분 발표·다음 주 월요일)" 안내. 10/20(화) 3교시가 독서와작문이고, 같은 주 금요일(10/23) BAZE 회의록도 같은 책·PPT 수행 안내라 앞뒤가 맞음. 10/20은 앱에 기록이 하나도 없던 날',
 'confidence':'medium-high'})

# BAZE 10/23
bmd=open(os.environ.get('BAZE_MD','downloads/책 기반 1분 발표와 PPT 준비 논의.md'),encoding='utf-8').read()
i=bmd.find('## 스크립트')
script=clean(bmd[i+len('## 스크립트'):])
script=re.sub(r'- \*\*(학생|박해정 선생님|Speaker 3)\*\* ', '', script)
items.append({
 'kind':'new','id':'bz1023p3kor','date':'2026-10-23','period':3,'subject':'독서와작문',
 'title':'10/23 3교시 독서와작문 — 책 읽기·1분 발표·PPT 제출 안내와 학급 운영(비시험범위)',
 'source_label':'BAZE 회의록 Markdown 내보내기(2026-10-23 11:49 녹음, 52분, 3화자)',
 'text':mask(script),
 'url':'https://app.baze.co/dashboard/meeting-notes/2a849146-4fad-49cb-a387-873d1bff47cf',
 'basis':'회의록 표시 2026-10-23 11:49(금 3교시) 52분. 10/20 퍼플렉시티 전사에서 예고한 책 배부·1분 발표·PPT 수행평가가 그대로 진행됨. 필기시험 범위 설명은 없음(비시험범위)',
 'confidence':'high'})

uid,c=entries('fb45055d')
items.append({
 'kind':'append','id':'law1117p2','date':'2026-11-17','period':2,'subject':'법과사회',
 'title':'11/17 2교시 법과사회 — 원음 전사 추가(기소유예·집행유예·형사보상·헌법소원·최저임금)',
 'source_label':'퍼플렉시티 전사(2026-11-17 10:45 업로드 · 2교시 법과사회 표기)',
 'text':mask(clean(c['entries'][0]['query'])),
 'url':f"https://www.perplexity.ai/search/{uid}",
 'basis':'첫 질의 머리말 "11월 17일 화 2교시 법과사회". 기존 law1117p2(3,300자)는 AI 요약본뿐이어서 원음 전사를 뒤에 붙임',
 'confidence':'high'})

uid,c=entries('6066ba7a')
items.append({
 'kind':'append','id':'h20261110p4kor','date':'2026-11-10','period':4,'subject':'독서와작문',
 'title':'11/10 4교시 독서와작문 — 원음 전사 추가(로봇의 도덕적 지위 지문 읽기)',
 'source_label':'퍼플렉시티 전사(2026-11-10 18:48 업로드)',
 'text':mask(clean(c['entries'][0]['query'])),
 'url':f"https://www.perplexity.ai/search/{uid}",
 'basis':'본문 끝에 「로봇의 도덕적 지위」 관계론 지문 낭독이 그대로 이어짐. 11/10(화) 4교시가 독서와작문이고, 기존 h20261110p4kor(2,817자)는 글쓰기 안내 부분만 담고 있음',
 'confidence':'medium-high'})

# ---------- 출력 ----------
out=[]
for it in items:
    t=it['text']
    out.append({**{k:v for k,v in it.items() if k!='text'},'chars':len(t),'text':t})
json.dump(out, open(os.environ.get('OUT','harvest-items.json'),'w'), ensure_ascii=False, indent=1)
for o in out:
    print(o['kind'], o['id'], o['date'], o['period'], o['subject'], o['chars'], '|', o['title'][:50])
print()
for o in out:
    print('=====',o['id'])
    print(o['text'][:300].replace('\n',' '))
    print()
