import json, math, itertools

SUBJ = [
 ("물리학Ⅰ","물","#2563eb","12/07(월) 2교시","있음"),
 ("정치","정","#7c3aed","12/08(화) 2교시","있음"),
 ("영어Ⅱ","영","#0891b2","12/08(화) 3교시","있음"),
 ("스포츠과학","스","#16a34a","지필 없음","없음"),
 ("독서와작문","독","#d97706","12/07(월) 1교시","있음"),
 ("음악감상과비평","음","#db2777","지필 없음","없음"),
 ("인간과심리","인","#c026d3","지필 없음","없음"),
 ("생명과학","생","#059669","12/09(수) 1교시","있음"),
 ("미적분Ⅰ","미","#dc2626","12/09(수) 2교시","있음"),
 ("지구과학","지","#0d9488","12/07(월) 2교시(선택)","있음"),
 ("법과사회","법","#4f46e5","12/08(화) 2교시(선택)","있음"),
 ("진로활동","진","#64748b","-","-"),
]

def hx(h):
    h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))

def lin(c):
    c=c/255
    return c/12.92 if c<=0.04045 else ((c+0.055)/1.055)**2.4

def rel_lum(rgb):
    r,g,b=[lin(v) for v in rgb]
    return 0.2126*r+0.7152*g+0.0722*b

def contrast(a,b):
    la,lb=rel_lum(a),rel_lum(b)
    hi,lo=max(la,lb),min(la,lb)
    return (hi+0.05)/(lo+0.05)

def srgb_lin(rgb): return tuple(lin(v) for v in rgb)

def lin_srgb_back(c):
    c=max(0.0,min(1.0,c))
    return 12.92*c if c<=0.0031308 else 1.055*(c**(1/2.4))-0.055

def rgb_to_xyz(rgb):
    r,g,b=srgb_lin(rgb)
    x=r*0.4124564+g*0.3575761+b*0.1804375
    y=r*0.2126729+g*0.7151522+b*0.0721750
    z=r*0.0193339+g*0.1191920+b*0.9503041
    return x,y,z

def xyz_to_lab(xyz):
    x,y,z=xyz
    xn,yn,zn=0.95047,1.0,1.08883
    def f(t):
        d=6/29
        return t**(1/3) if t>d**3 else t/(3*d*d)+4/29
    fx,fy,fz=f(x/xn),f(y/yn),f(z/zn)
    return (116*fy-16, 500*(fx-fy), 200*(fy-fz))

def lab(rgb): return xyz_to_lab(rgb_to_xyz(rgb))

def de2000(c1,c2):
    L1,a1,b1=c1; L2,a2,b2=c2
    C1=math.hypot(a1,b1); C2=math.hypot(a2,b2); Cb=(C1+C2)/2
    G=0.5*(1-math.sqrt(Cb**7/(Cb**7+25**7))) if Cb>0 else 0.5
    a1p=(1+G)*a1; a2p=(1+G)*a2
    C1p=math.hypot(a1p,b1); C2p=math.hypot(a2p,b2)
    h1p=math.degrees(math.atan2(b1,a1p))%360; h2p=math.degrees(math.atan2(b2,a2p))%360
    dLp=L2-L1; dCp=C2p-C1p
    dhp=h2p-h1p
    if C1p*C2p==0: dhp=0
    elif dhp>180: dhp-=360
    elif dhp<-180: dhp+=360
    dHp=2*math.sqrt(C1p*C2p)*math.sin(math.radians(dhp/2))
    Lbp=(L1+L2)/2; Cbp=(C1p+C2p)/2
    hbp=h1p+h2p
    if C1p*C2p==0: hbp=h1p+h2p
    elif abs(h1p-h2p)<=180: hbp=(h1p+h2p)/2
    else:
        hbp=(h1p+h2p+360)/2 if h1p+h2p<360 else (h1p+h2p-360)/2
    T=(1-0.17*math.cos(math.radians(hbp-30))+0.24*math.cos(math.radians(2*hbp))
       +0.32*math.cos(math.radians(3*hbp+6))-0.20*math.cos(math.radians(4*hbp-63)))
    dth=30*math.exp(-((hbp-275)/25)**2)
    Rc=2*math.sqrt(Cbp**7/(Cbp**7+25**7))
    Sl=1+(0.015*(Lbp-50)**2)/math.sqrt(20+(Lbp-50)**2)
    Sc=1+0.045*Cbp; Sh=1+0.015*Cbp*T
    Rt=-math.sin(math.radians(2*dth))*Rc
    return math.sqrt((dLp/Sl)**2+(dCp/Sc)**2+(dHp/Sh)**2+Rt*(dCp/Sc)*(dHp/Sh))

M_PROTAN=[[0.152286,1.052583,-0.204868],[0.114503,0.786281,0.099216],[-0.003882,-0.048116,1.051998]]
M_DEUTAN=[[0.367322,0.860646,-0.227968],[0.280085,0.672501,0.047413],[-0.011820,0.042940,0.968881]]
M_TRITAN=[[1.255528,-0.076749,-0.178779],[-0.078411,0.930809,0.147602],[0.004733,0.691367,0.303900]]

def sim(rgb, M):
    v=[c/255 for c in rgb]
    out=[sum(M[i][j]*v[j] for j in range(3)) for i in range(3)]
    return tuple(round(max(0,min(1,c))*255) for c in out)

rows=[]
for name,short,hexv,exam,has in SUBJ:
    rgb=hx(hexv)
    rows.append({"name":name,"short":short,"hex":hexv,"rgb":rgb,
                 "white":round(contrast(rgb,(255,255,255)),2),
                 "black":round(contrast(rgb,(0,0,0)),2),
                 "lum":round(rel_lum(rgb),4),
                 "exam":exam,"has":has})
rows_sorted=sorted(rows,key=lambda r:r["white"])
print("### WCAG 흰 글자 대비 (내림차순 정렬: 낮은 것부터)\n")
print("| 과목 | 약자 | hex | rgb | 흰글자 대비 | 판정(AA 4.5) | 검정글자 대비 |")
print("|---|---|---|---|---|---|---|")
for r in rows_sorted:
    mark = "✅ 통과" if r["white"]>=4.5 else ("❌ 미달" if r["white"]<4.5 else "")
    extra = "" if r["white"]>=4.5 else f" (−{4.5-r['white']:.2f})"
    print(f"| {r['name']} | {r['short']} | {r['hex']} | rgb({r['rgb'][0]}, {r['rgb'][1]}, {r['rgb'][2]}) | **{r['white']}:1** | {mark}{extra} | {r['black']}:1 |")

print("\n### 미달 과목 수:", sum(1 for r in rows if r["white"]<4.5), "/", len(rows))

# pairwise among exam subjects (8) and among all
def pair_table(mode):
    labs={r["name"]:lab(r["rgb"]) for r in rows}
    sims={}
    if mode=="normal": pass
    else:
        M={"deutan":M_DEUTAN,"protan":M_PROTAN,"tritan":M_TRITAN}[mode]
        for r in rows:
            sims[r["name"]]=lab(sim(r["rgb"],M))
    pairs=[]
    for a,b in itertools.combinations(rows,2):
        if mode=="normal":
            d=de2000(labs[a["name"]],labs[b["name"]])
        else:
            d=de2000(sims[a["name"]],sims[b["name"]])
        pairs.append((round(d,1),a["name"],b["name"],a["hex"],b["hex"]))
    pairs.sort()
    return pairs

print("\n### 색상 간 ΔE2000 (낮을수록 구분 어려움) — 전체 색각 기준 가장 가까운 8쌍")
for p in pair_table("normal")[:8]:
    print(p)
for mode in ["deutan","protan","tritan"]:
    print(f"\n### {mode} 시뮬레이션 후 가장 가까운 8쌍")
    for p in pair_table(mode)[:8]:
        print(p)

# state grayscale analysis
def gray(rgb):
    # relative luminance -> sRGB gray
    L=rel_lum(rgb)
    g=lin_srgb_back(L)
    return round(g*255)
states={
 "자료 있음(최저 명도 과목 #d97706)": hx("#d97706"),
 "자료 있음(최고 명도 과목 #7c3aed)": hx("#7c3aed"),
 "수업만 .cell.tt #eef1f5": hx("#eef1f5"),
 "빈칸 .cell.none #ffffff": (255,255,255),
 "행사 .cell.ev #fff7ed": hx("#fff7ed"),
}
print("\n### 흑백(grayscale) 변환 명도")
for k,v in states.items():
    print(k, "→ gray", gray(v), " L*=", round(lab(v)[0],1), " relLum=", round(rel_lum(v),4))

print("\n### 상태별 글자 대비")
print("tt 글자 #8f98a5 on #eef1f5:", round(contrast(hx("#8f98a5"),hx("#eef1f5")),2))
print("none 테두리 #dfe3e8 on #fff:", round(contrast(hx("#dfe3e8"),(255,255,255)),2))
print("tt 배경 #eef1f5 vs none 배경 #fff:", round(contrast(hx("#eef1f5"),(255,255,255)),2))
print("ev 글자 #b45309 on #fff7ed:", round(contrast(hx("#b45309"),hx("#fff7ed")),2))

# badge composite
def composite(fg,bg,a):
    return tuple(round(a*fg[i]+(1-a)*bg[i]) for i in range(3))
print("\n### 배지(.cnt) 9px, rgba(255,255,255,.9) + #111827 글자 — 과목색 위 합성 대비")
for r in rows_sorted:
    bg=composite((255,255,255),r["rgb"],0.9)
    print(r["name"], r["hex"], "합성배경", bg, "대비", round(contrast(bg,(17,24,39)),2))

# tag overlay: 8px, opacity .85, inherits white text on color
print("\n### .tag(옆반/교시*) 8px opacity .85 — 흰 글자 85% 합성 대비 (최악/최선)")
for r in [rows_sorted[0], rows_sorted[-1]]:
    fg=composite((255,255,255),r["rgb"],0.85)
    print(r["name"], r["hex"], "→", round(contrast(fg,r["rgb"]),2))

json.dump({"rows":rows,"pairs_normal":pair_table("normal"),"pairs_deutan":pair_table("deutan")},
          open("exports/partb-review-shots/color-analysis.json","w"), ensure_ascii=False, indent=1)
