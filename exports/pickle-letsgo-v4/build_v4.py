#!/usr/bin/env python3
"""v4 — 총괄(pickle-letsgo) 검수 반영본.

BASE : artifacts/exam2-full-1019-1201-app.html (v3, PR #10)
DATA : exports/pickle-letsgo-v4/enrich_data_v4.json (PR #11 보강 데이터 + 총괄 검수 수정)
OUT  : artifacts/exam2-full-1019-1201-app.html (v4)

총괄 검수에서 바뀐 점(한별 피클 PR #11 대비):
- 11/24 2교시 정치: 제목에서 '연소근로' 제거, 형사절차·근로 항목은 '범위 밖' 상자로 이동
- 11/26 4교시 독서: tag '교시 추정' → '단원 추정', 6단원 추정 각주
- 11/24 3교시 독서(주제 통합적 읽기 6단계) 복원 — 6단원이라 범위 안
- 생명과학 핵심 개념 3건(세포분열·유전 정보 위계·혈액형) 제외 — 120~199쪽 밖
"""
import json, re, sys, pathlib, copy

ROOT = pathlib.Path(__file__).resolve().parent
while not (ROOT / "AGENTS.md").exists():
    ROOT = ROOT.parent
REPO = ROOT
APP = REPO / "artifacts/exam2-full-1019-1201-app.html"
HERE = pathlib.Path(__file__).resolve().parent
BASE_IN = HERE / "base_v3.html"   # PR #10 머지본(v3) 고정 입력 — 재실행해도 같은 결과
MY = json.loads((HERE / "enrich_data_v4.json").read_text(encoding="utf-8"))

base_html = BASE_IN.read_text(encoding="utf-8")
base = json.loads(re.search(r"const DATA = (\{.*?\});\nconst SUBJ", base_html, re.S).group(1))

SIX = ["독서와작문", "물리학Ⅰ", "정치", "영어Ⅱ", "생명과학", "미적분Ⅰ"]
OFF = ("지구과학", "법과사회")

mine = [dict(r) for r in MY["records"] if r["s"] not in OFF]

SCOPE_NEW = {
    ("2026-11-23", 3, "정치"),
    ("2026-11-24", 2, "정치"),
    ("2026-11-26", 1, "정치"),
    ("2026-11-24", 7, "미적분Ⅰ"),
    ("2026-11-26", 7, "미적분Ⅰ"),
    ("2026-11-26", 6, "생명과학"),
    ("2026-11-26", 4, "독서와작문"),
    ("2026-11-24", 3, "독서와작문"),
    ("2026-11-13", 4, "영어Ⅱ"), ("2026-11-12", 6, "생명과학"), ("2026-11-11", 3, "독서와작문"),
}
ENRICH = {
    ("2026-10-21", 1, "물리학Ⅰ"), ("2026-11-09", 1, "물리학Ⅰ"), ("2026-11-09", 2, "물리학Ⅰ"),
    ("2026-11-16", 1, "물리학Ⅰ"), ("2026-11-16", 2, "물리학Ⅰ"), ("2026-11-16", 4, "물리학Ⅰ"),
    ("2026-11-23", 1, "물리학Ⅰ"),
    ("2026-11-09", 3, "정치"), ("2026-11-13", 0, "정치"), ("2026-11-16", 3, "정치"), ("2026-11-17", 2, "정치"),
    ("2026-11-11", 2, "생명과학"), ("2026-11-12", 6, "생명과학"), ("2026-11-17", 6, "생명과학"), ("2026-11-18", 2, "생명과학"),
    ("2026-11-17", 4, "영어Ⅱ"), ("2026-11-18", 3, "영어Ⅱ"), ("2026-11-13", 4, "영어Ⅱ"),
    ("2026-11-06", 3, "독서와작문"), ("2026-11-13", 3, "독서와작문"), ("2026-11-17", 3, "독서와작문"),
    ("2026-11-17", 4, "독서와작문"), ("2026-11-18", 4, "독서와작문"), ("2026-11-20", 5, "독서와작문"),
    ("2026-11-11", 1, "미적분Ⅰ"), ("2026-11-12", 7, "미적분Ⅰ"), ("2026-11-17", 1, "미적분Ⅰ"),
    ("2026-11-17", 3, "미적분Ⅰ"), ("2026-11-17", 7, "미적분Ⅰ"), ("2026-11-18", 1, "미적분Ⅰ"),
}
SKIP_NOTE = {
    ("2026-11-25", 3, "영어Ⅱ"): "Lesson 3·4·10월 모평 범위 밖 지문(수리 가능성 지수)",
    ("2026-11-26", 0, "영어Ⅱ"): "Lesson 3·4 범위 밖 지문 해설(방과후)",
}
EXTRA_SKIP = [
    {"d": "2026-11-24", "p": 2, "s": "정치",
     "why": "같은 수업의 검사 항소·배상명령·연소근로 — 형사절차·청소년 근로(법과 사회 단원)"},
]

mine_new = [r for r in mine if (r["d"], r["p"], r["s"]) in SCOPE_NEW]
for r in mine_new:
    if (r["d"], r["p"], r["s"]) == ("2026-11-24", 2, "정치"):
        r["k"] = [x for x in r["k"] if "연소근로:" not in x]

DROP = [("2026-11-13", 2, "영어Ⅱ"), ("2026-11-12", 0, "생명과학"), ("2026-11-11", 3, "영어Ⅱ")]
v3recs = [r for r in base["records"] if (r["d"], r["p"], r["s"]) not in DROP]

TITLE_KEEP = {
    ("2026-10-28", 3, "영어Ⅱ"): "투표 제도 지문 — FPTP·대안투표·콘도르세 + 병렬구조",
    ("2026-11-17", 3, "독서와작문"): "「로봇의 도덕적 지위」·AI 그림 판별·수필과 일기",
}
ADD_BULLET = {("2026-11-16", 2, "물리학Ⅰ"): ["복습 문제 3종"]}

enrich_src = {}
for r in mine:
    k = (r["d"], r["p"], r["s"])
    if k in ENRICH:
        enrich_src[k] = r

by_key = {}
for r in v3recs:
    by_key.setdefault((r["d"], r["p"], r["s"]), []).append(r)

used = set()
merged = list(v3recs)
idx = {id(r): i for i, r in enumerate(merged)}


def sim(a, b):
    n = 0
    for x, y in zip(a, b):
        if x != y:
            break
        n += 1
    return n


for k, m in enrich_src.items():
    cands = [r for r in by_key.get(k, []) if id(r) not in used]
    if not cands:
        continue
    tgt = max(cands, key=lambda r: sim(r["t"], m["t"]))
    used.add(id(tgt))
    i = idx[id(tgt)]
    new = copy.deepcopy(tgt)
    new["t"] = TITLE_KEEP.get(k, m["t"])
    k_list = list(m["k"])
    for extra in ADD_BULLET.get(k, []):
        if extra not in k_list:
            k_list.append(extra)
    new["k"] = k_list
    new["src"] = m["src"]
    new["tag"] = m.get("tag", "")
    merged[i] = new

present = {(r["d"], r["p"], r["s"]) for r in merged}
added = 0
for m in mine_new:
    k = (m["d"], m["p"], m["s"])
    if k in present:
        continue
    merged.append(copy.deepcopy(m))
    present.add(k)
    added += 1

data = copy.deepcopy(base)
data["records"] = merged
data["concepts"] = MY["concepts"]
SKIP_KEYS = {(k[0], k[2]) for k in SKIP_NOTE}
data["enrichment"] = [e for e in MY["enrichment"] if (e["d"], e["s"]) not in SKIP_KEYS]
data["skipped"] = [{"d": k[0], "p": k[1], "s": k[2], "why": v} for k, v in SKIP_NOTE.items()] + EXTRA_SKIP
data["selection"] = MY["selection"]

unmapped = base["unmapped"]
have = {(u["d"], u["t"]) for u in unmapped}
for u in MY["unmapped"]:
    if (u["d"], u["t"]) not in have:
        unmapped.append(u)
data["unmapped"] = unmapped

blob = json.dumps(data, ensure_ascii=False)
for f in ["010-", "010 ", "정준영", "@gmail", "학번", "2208", "주민", "김예진", "이도윤", "김주몽"]:
    if f in blob:
        sys.exit(f"개인정보 의심 문자열: {f}")

DATA_JS = json.dumps(data, ensure_ascii=False, separators=(",", ":"))

html = base_html
m = re.search(r"const DATA = (\{.*?\});\nconst SUBJ", html, re.S)
html = html[:m.start(1)] + DATA_JS + html[m.end(1):]

EXTRA_CSS = """
/* ===== v4 보강분 ===== */
.concept{margin:9px 0 0;padding-top:9px;border-top:1px dashed #dfe3e8}
.concept .ct{font-size:11px;color:var(--sub);font-weight:800;margin-bottom:4px}
.concept ul{margin:0;padding:0;list-style:none}
.concept li{font-size:12px;line-height:1.55;color:#374151;padding:6px 0;border-bottom:1px solid #f1f3f6}
.concept li:last-child{border-bottom:0}
.concept li b{color:var(--txt)}
.concept li .cd{font-size:10px;color:var(--faint);font-weight:700;margin-left:5px}
.enr{background:#fff;border:1px solid var(--line);border-radius:14px;padding:13px 14px;margin-bottom:10px;font-size:12.5px;line-height:1.7}
.enr h3{margin:0 0 8px;font-size:13.5px}
.enr table{width:100%;border-collapse:collapse;font-size:11.5px}
.enr td{padding:5px 4px;border-top:1px solid #eef1f5;vertical-align:top}
.enr td:first-child{width:48px;color:var(--faint);font-weight:700}
.enr td:nth-child(2){width:60px;color:#4b5563}
.tagnew{display:inline-block;font-size:9.5px;font-weight:800;border-radius:5px;padding:1px 5px}
.tagnew.new{background:#dcfce7;color:#166534}
.tagnew.fix{background:#fee2e2;color:#991b1b}
.tagnew.add{background:#dbeafe;color:#1e40af}
"""
html = html.replace("</style>", EXTRA_CSS + "</style>", 1)

anchor = """    ${s.plan?`<div class="plan">${s.plan}</div>`:''}\n"""
concept_block = """    ${(DATA.concepts[name]||[]).length?`<div class="concept"><div class="ct">핵심 개념 — 수업 기록에서 뽑은 것</div><ul>${DATA.concepts[name].map(c=>`<li><b>${c.t}</b> — ${c.b}<span class="cd">· ${c.d}</span></li>`).join('')}</ul></div>`:''}\n"""
if anchor not in html:
    sys.exit("과목 카드 앵커를 찾지 못했습니다")
html = html.replace(anchor, anchor + concept_block, 1)

info_anchor = """ih+=`<div class="info"><h3>개인정보</h3><ul>"""
enr_block = """ih+=`<div class="enr"><h3>이번 보강에서 새로 찾은 것 · 바로잡은 것</h3>
<table>${DATA.enrichment.map(e=>`<tr><td><span class="tagnew ${e.kind}">${e.kind==='new'?'신규':(e.kind==='fix'?'정정':'보강')}</span></td>
<td>${e.d.length>7?e.d:shortDate(e.d)}</td><td><b>${e.s}</b> ${e.t}<div style="color:#9aa3af;font-size:10.5px">${e.src}</div></td></tr>`).join('')}</table></div>`;
"""
if info_anchor not in html:
    sys.exit("안내 앵커를 찾지 못했습니다")
skip_block = """ih+=`<div class="info"><h3>공식 범위 밖이라 넣지 않은 자료</h3><ul>
${(DATA.skipped||[]).map(k=>`<li><b>${shortDate(k.d)} ${k.s}</b> — ${k.why} <span style="color:#6b7280">(원문은 워크스페이스에 보존)</span></li>`).join('')}
</ul><div class="warn" style="margin-top:9px">응시 6과목 · 공식 시험범위 안 내용만 화면에 넣는 기준을 지켰습니다. 판단이 필요한 자료는 이슈 #5에 남겨 두었습니다.</div></div>`;
"""
html = html.replace(info_anchor, enr_block + skip_block + info_anchor, 1)

html = html.replace(
    "<li><b>방과후</b> — 11/11 독서와 작문, 11/12 생명과학은 방과후 기록이라 날짜 카드에 따로 적었습니다.</li>",
    "<li><b>방과후</b> — 11/11 독서와 작문, 11/26 영어Ⅱ는 방과후·교시 밖 기록이라 날짜 카드와 상세 시트에 적었습니다. 11/12 생명과학은 아카이브 기준 <b>6교시</b>로 바로잡았습니다(수요일 5·6교시는 공강 편성이라 보충 수업으로 봅니다).</li>")
html = html.replace(
    "<li><b>교시 확인 필요</b> — 10/21 1교시 ‘물리’, 11/11 3교시 ‘국어’, 11/13 ‘심리·정치 보충’은 라벨과 실제 시간표가 어긋나 표시를 남겼습니다.</li>",
    "<li><b>교시 확인 필요</b> — 10/21 1교시 ‘물리’, 11/11 3교시 ‘국어’(영어Ⅱ 칸에 있던 것을 독서와 작문으로 바로잡음), 11/13 ‘심리·정치 보충’은 라벨과 실제 시간표가 어긋나 표시를 남겼습니다. 11/24 3교시 독서와 11/26 4교시 독서는 <b>단원 표기만 추정</b>입니다(교과서 목차로 확인 권장).</li>")
html = html.replace(
    "<li><b>수업 기록</b> 그 기간에 남아 있는 수업 녹음 전사본·퍼플렉시티 수업노트·공책 필기 사진 전사·정리본·점수판</li>",
    "<li><b>수업 기록</b> 그 기간에 남아 있는 수업 녹음 전사본·퍼플렉시티 세션 정리·공책 필기 17장 전사·BAZE 회의록·정리본·학습앱</li>")

html = html.replace("${r.t.slice(0,14)}", "${r.t.slice(0,9)}")
html = html.replace("11/25 1교시 미적분·2교시 생명과학 기록 없음",
                    "11/25 1교시 미적분·2교시 생명과학 기록 없음(남은 3교시 영어Ⅱ는 범위 밖 지문)")

n_new = added - 3   # 교시·과목 정정 3건은 신규가 아니라 라벨 교체
n_fix = 3
n_conc = sum(len(v) for v in MY["concepts"].values())
html = html.replace("</footer>",
    f"<br><span style=\"opacity:.85\">v4 — 6과목 전수 재탐색(신규 {n_new}건·정정 {n_fix}건·핵심 개념 {n_conc}개), 총괄 검수 반영</span></footer>", 1)

APP.write_text(html, encoding="utf-8")
print("wrote", APP, len(html), "bytes / records", len(data["records"]), "/ added", added, "/ concepts", n_conc)
