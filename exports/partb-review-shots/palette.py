import math, itertools, json

def hx(h):
    h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))
def lin(c):
    c=c/255
    return c/12.92 if c<=0.04045 else ((c+0.055)/1.055)**2.4
def rel_lum(rgb):
    r,g,b=[lin(v) for v in rgb]; return 0.2126*r+0.7152*g+0.0722*b
def contrast(a,b):
    la,lb=rel_lum(a),rel_lum(b); hi,lo=max(la,lb),min(la,lb); return (hi+0.05)/(lo+0.05)
def rgb_to_xyz(rgb):
    r,g,b=[lin(v) for v in rgb]
    return (r*0.4124564+g*0.3575761+b*0.1804375,
            r*0.2126729+g*0.7151522+b*0.0721750,
            r*0.0193339+g*0.1191920+b*0.9503041)
def lab(rgb):
    x,y,z=rgb_to_xyz(rgb); xn,yn,zn=0.95047,1.0,1.08883
    def f(t):
        d=6/29; return t**(1/3) if t>d**3 else t/(3*d*d)+4/29
    fx,fy,fz=f(x/xn),f(y/yn),f(z/zn)
    return (116*fy-16,500*(fx-fy),200*(fy-fz))
def de2000(c1,c2):
    L1,a1,b1=c1; L2,a2,b2=c2
    C1=math.hypot(a1,b1); C2=math.hypot(a2,b2); Cb=(C1+C2)/2
    G=0.5*(1-math.sqrt(Cb**7/(Cb**7+25**7))) if Cb>0 else 0.5
    a1p=(1+G)*a1; a2p=(1+G)*a2
    C1p=math.hypot(a1p,b1); C2p=math.hypot(a2p,b2)
    h1p=math.degrees(math.atan2(b1,a1p))%360; h2p=math.degrees(math.atan2(b2,a2p))%360
    dLp=L2-L1; dCp=C2p-C1p; dhp=h2p-h1p
    if C1p*C2p==0: dhp=0
    elif dhp>180: dhp-=360
    elif dhp<-180: dhp+=360
    dHp=2*math.sqrt(C1p*C2p)*math.sin(math.radians(dhp/2))
    Lbp=(L1+L2)/2; Cbp=(C1p+C2p)/2
    if C1p*C2p==0: hbp=h1p+h2p
    elif abs(h1p-h2p)<=180: hbp=(h1p+h2p)/2
    else: hbp=(h1p+h2p+360)/2 if h1p+h2p<360 else (h1p+h2p-360)/2
    T=(1-0.17*math.cos(math.radians(hbp-30))+0.24*math.cos(math.radians(2*hbp))
       +0.32*math.cos(math.radians(3*hbp+6))-0.20*math.cos(math.radians(4*hbp-63)))
    dth=30*math.exp(-((hbp-275)/25)**2)
    Rc=2*math.sqrt(Cbp**7/(Cbp**7+25**7))
    Sl=1+(0.015*(Lbp-50)**2)/math.sqrt(20+(Lbp-50)**2)
    Sc=1+0.045*Cbp; Sh=1+0.015*Cbp*T
    Rt=-math.sin(math.radians(2*dth))*Rc
    return math.sqrt((dLp/Sl)**2+(dCp/Sc)**2+(dHp/Sh)**2+Rt*(dCp/Sc)*(dHp/Sh))
M_DEU=[[0.367322,0.860646,-0.227968],[0.280085,0.672501,0.047413],[-0.011820,0.042940,0.968881]]
M_PRO=[[0.152286,1.052583,-0.204868],[0.114503,0.786281,0.099216],[-0.003882,-0.048116,1.051998]]
M_TRI=[[1.255528,-0.076749,-0.178779],[-0.078411,0.930809,0.147602],[0.004733,0.691367,0.303900]]
def sim(rgb,M):
    v=[c/255 for c in rgb]
    return tuple(round(max(0,min(1,sum(M[i][j]*v[j] for j in range(3))))*255) for i in range(3))

OLD={
 "물리학Ⅰ":"#2563eb","정치":"#7c3aed","영어Ⅱ":"#0891b2","스포츠과학":"#16a34a",
 "독서와작문":"#d97706","음악감상과비평":"#db2777","인간과심리":"#c026d3","생명과학":"#059669",
 "미적분Ⅰ":"#dc2626","지구과학":"#0d9488","법과사회":"#4f46e5","진로활동":"#64748b"}
NEW={
 "물리학Ⅰ":"#1d4ed8","정치":"#6d28d9","영어Ⅱ":"#0e7490","스포츠과학":"#4d7c0f",
 "독서와작문":"#b45309","음악감상과비평":"#9d174d","인간과심리":"#a21caf","생명과학":"#15803d",
 "미적분Ⅰ":"#b91c1c","지구과학":"#0f766e","법과사회":"#3730a3","진로활동":"#475569"}

EXAM=["독서와작문","물리학Ⅰ","지구과학","정치","법과사회","영어Ⅱ","생명과학","미적분Ⅰ"]

def report(pal,label):
    print(f"\n#### {label}")
    print("| 과목 | hex | 흰글자 대비 | AA |")
    print("|---|---|---|---|")
    for k,v in pal.items():
        r=contrast(hx(v),(255,255,255))
        print(f"| {k} | {v} | {r:.2f}:1 | {'O' if r>=4.5 else 'X'} |")
    L={k:lab(hx(v)) for k,v in pal.items()}
    pairs=sorted((de2000(L[a],L[b]),a,b) for a,b in itertools.combinations(pal,2))
    print("closest pairs (normal):", [(round(p[0],1),p[1],p[2]) for p in pairs[:6]])
    for nm,M in [("deutan",M_DEU),("protan",M_PRO),("tritan",M_TRI)]:
        S={k:lab(sim(hx(v),M)) for k,v in pal.items()}
        ps=sorted((de2000(S[a],S[b]),a,b) for a,b in itertools.combinations(pal,2))
        print(f"closest pairs ({nm}):", [(round(p[0],1),p[1],p[2]) for p in ps[:5]])
    print("exam-only closest (normal):", [(round(p[0],1),p[1],p[2]) for p in pairs if p[1] in EXAM and p[2] in EXAM][:5])
    print("min white ratio:", round(min(contrast(hx(v),(255,255,255)) for v in pal.values()),2))

report(OLD,"현행 팔레트")
report(NEW,"제안 팔레트 (700/800 계열)")

# state colors proposal
print("\n#### 제안 상태 색")
tests={
 "수업만 배경 #eef1f5 → #e8edf3?":None,
}
for txt,bg in [("#8f98a5","#eef1f5"),("#5b6673","#eef1f5"),("#556070","#e8edf3"),("#4b5563","#e8edf3")]:
    print(f"글자 {txt} on {bg}: {contrast(hx(txt),hx(bg)):.2f}:1")
for b in ["#dfe3e8","#cbd5e1","#b6c2d1","#94a3b8"]:
    print(f"빈칸 점선 {b} on 흰색: {contrast(hx(b),(255,255,255)):.2f}:1 / on #eef1f5: {contrast(hx(b),hx('#eef1f5')):.2f}:1")
print("수업만 배경 vs 빈칸 흰색 대비(테두리 없이): #eef1f5 대비", round(contrast(hx('#eef1f5'),(255,255,255)),2))
print("수업만 배경 후보 #e2e8f0 vs 흰색:", round(contrast(hx('#e2e8f0'),(255,255,255)),2))
print("글자 #4b5563 on #e2e8f0:", round(contrast(hx('#4b5563'),hx('#e2e8f0')),2))
print("수업만 배경 후보 #dbe3ec vs 흰색:", round(contrast(hx('#dbe3ec'),(255,255,255)),2))
print("글자 #475569 on #dbe3ec:", round(contrast(hx('#475569'),hx('#dbe3ec')),2))
print("빈칸 테두리 #94a3b8 vs #ffffff:", round(contrast(hx('#94a3b8'),(255,255,255)),2))
print("빈칸 테두리 #8b98a8 vs #dbe3ec:", round(contrast(hx('#8b98a8'),hx('#dbe3ec')),2))
