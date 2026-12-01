import json, os, sys
from playwright.sync_api import sync_playwright

SRC = os.path.abspath("artifacts/exam2-full-1019-1201-app.html")
OUT = os.path.abspath("exports/partb-review-shots")
os.makedirs(OUT, exist_ok=True)

def run():
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                            is_mobile=True, has_touch=True,
                            user_agent="Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36")
        pg = ctx.new_page()
        errs = []
        pg.on("console", lambda m: errs.append(f"{m.type}: {m.text}") if m.type in ("error","warning") else None)
        pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
        pg.goto("file://" + SRC)
        pg.wait_for_timeout(600)

        # --- 01. first screen ---
        pg.screenshot(path=f"{OUT}/01-matrix-390x844-first-screen.png")
        pg.screenshot(path=f"{OUT}/01b-matrix-fullpage.png", full_page=True)

        meta = pg.evaluate("""() => {
          const r = {};
          r.viewport = {w: innerWidth, h: innerHeight};
          const de = document.documentElement;
          r.docScrollWidth = de.scrollWidth;
          r.bodyScrollWidth = document.body.scrollWidth;
          r.overflowX = de.scrollWidth - innerWidth;
          const hd = document.querySelector('header');
          r.headerHeight = hd.getBoundingClientRect().height;
          const main = document.querySelector('main');
          const cs = getComputedStyle(main);
          r.mainPaddingTop = cs.paddingTop;
          r.mainPaddingLeft = cs.paddingLeft; r.mainPaddingRight = cs.paddingRight;
          const weeks = [...document.querySelectorAll('#v-matrix .week')];
          r.weekCount = weeks.length;
          r.weeks = weeks.map(w => {
            const b = w.getBoundingClientRect();
            const g = w.querySelector('.grid').getBoundingClientRect();
            return {top: b.top + scrollY, height: b.height, gridHeight: g.height,
                    title: w.querySelector('.wkh b').textContent,
                    range: w.querySelector('.wkh span').textContent,
                    cols: getComputedStyle(w.querySelector('.grid')).gridTemplateColumns};
          });
          const c0 = document.querySelector('#v-matrix .week .cell');
          const cs0 = getComputedStyle(c0);
          const c0b = c0.getBoundingClientRect();
          r.cellSample = {w: c0b.width, h: c0b.height, fontSize: cs0.fontSize, lineHeight: cs0.lineHeight,
                          fontWeight: cs0.fontWeight, padding: cs0.padding, radius: cs0.borderRadius};
          const gs = getComputedStyle(document.querySelector('#v-matrix .week .grid'));
          r.grid = {gap: gs.gap, cols: gs.gridTemplateColumns, width: document.querySelector('#v-matrix .week .grid').getBoundingClientRect().width};
          const cnt = document.querySelector('.cell .cnt');
          if (cnt) { const b2 = cnt.getBoundingClientRect(); const c2 = getComputedStyle(cnt);
            r.badge = {w: b2.width, h: b2.height, fontSize: c2.fontSize, bg: c2.backgroundColor, color: c2.color}; }
          const tag = document.querySelector('.cell .tag');
          if (tag) { const b3 = tag.getBoundingClientRect(); const c3 = getComputedStyle(tag);
            r.tagEl = {w: b3.width, h: b3.height, fontSize: c3.fontSize, opacity: c3.opacity}; }
          r.legend = document.querySelector('.legend') ? document.querySelector('.legend').getBoundingClientRect().height : null;
          r.chipsH = document.querySelector('.chips').getBoundingClientRect().height;
          r.chipsScrollW = document.querySelector('.chips').scrollWidth;
          r.chipsClientW = document.querySelector('.chips').clientWidth;
          return r;
        }""")
        print("=== META ===")
        print(json.dumps(meta, ensure_ascii=False, indent=1))

        # how many week cards fit above the fold
        vis = pg.evaluate("""() => {
          const h = innerHeight;
          return [...document.querySelectorAll('#v-matrix .week')].slice(0,4).map(w=>{
            const b=w.getBoundingClientRect();
            return {title:w.querySelector('.wkh b').textContent, top:Math.round(b.top), bottom:Math.round(b.bottom),
                    visiblePx: Math.max(0, Math.min(b.bottom,h)-Math.max(b.top,0))};
          });
        }""")
        print("=== ABOVE FOLD ===", json.dumps(vis, ensure_ascii=False))

        # --- contrast: every .cell every subject color ---
        cont = pg.evaluate("""() => {
          function lum(c){const [r,g,b]=c.map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});return 0.2126*r+0.7152*g+0.0722*b}
          function hexToRgb(h){h=h.replace('#','');if(h.length===3)h=h.split('').map(x=>x+x).join('');return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]}
          function parseRGB(s){const m=s.match(/rgba?\\(([^)]+)\\)/);if(!m)return null;const p=m[1].split(',').map(x=>parseFloat(x));return p.slice(0,3)}
          function ratio(c1,c2){const a=lum(c1),b=lum(c2);const hi=Math.max(a,b),lo=Math.min(a,b);return (hi+0.05)/(lo+0.05)}
          const out={subjects:[], cells:[]};
          // subject palette from DATA
          for (const [name,s] of Object.entries(DATA.subjects)) {
            const rgb=hexToRgb(s.color);
            out.subjects.push({name, short:s.short, hex:s.color, rgb, whiteRatio:+ratio(rgb,[255,255,255]).toFixed(2),
                               blackRatio:+ratio(rgb,[0,0,0]).toFixed(2)});
          }
          // actual rendered cells with data
          const seen={};
          document.querySelectorAll('#v-matrix .cell').forEach(c=>{
            const cs=getComputedStyle(c);
            const bg=parseRGB(cs.backgroundColor)||[255,255,255];
            const fg=parseRGB(cs.color)||[0,0,0];
            const cls=c.className;
            const key=cls+'|'+cs.backgroundColor+'|'+cs.color;
            if(!seen[key]){seen[key]={cls,bg:cs.backgroundColor,fg:cs.color,fontSize:cs.fontSize,fontWeight:cs.fontWeight,
              ratio:+ratio(bg,fg).toFixed(2), n:0};}
            seen[key].n++;
          });
          out.cells=Object.values(seen);
          // state swatches
          const sw={};
          ['.sw.data','.sw.tt','.sw.none'].forEach(sel=>{
            const el=document.querySelector(sel); const cs=getComputedStyle(el);
            sw[sel]={bg:cs.backgroundColor, border:cs.border, color:cs.color};
          });
          out.legendSwatches=sw;
          return out;
        }""")
        print("=== CONTRAST ===")
        print(json.dumps(cont, ensure_ascii=False, indent=1))

        # --- state cells sample measurements ---
        st = pg.evaluate("""() => {
          const pick=(sel)=>{const e=document.querySelector(sel); if(!e) return null; const cs=getComputedStyle(e); const b=e.getBoundingClientRect();
            return {w:+b.width.toFixed(1),h:+b.height.toFixed(1),bg:cs.backgroundColor,color:cs.color,border:cs.border,fontSize:cs.fontSize,fontWeight:cs.fontWeight};};
          return {data:pick('.cell.d'), tt:pick('.cell.tt'), none:pick('.cell.none'), ev:pick('.cell.ev')};
        }""")
        print("=== STATES ===", json.dumps(st, ensure_ascii=False, indent=1))

        # screenshots of legend zoom + a week card
        el = pg.query_selector('#v-matrix .legend')
        if el: el.screenshot(path=f"{OUT}/02-legend-only.png")
        wk = pg.query_selector('#v-matrix .week')
        if wk: wk.screenshot(path=f"{OUT}/03-week-card-1.png")
        # week with most data
        pg.evaluate("""() => {const w=[...document.querySelectorAll('#v-matrix .week')].sort((a,b)=>b.querySelectorAll('.cell.d').length-a.querySelectorAll('.cell.d').length)[0]; w.scrollIntoView({block:'start'});}""")
        pg.wait_for_timeout(300)
        pg.screenshot(path=f"{OUT}/04-week-with-most-data.png")

        # grayscale version of first screen (흑백 인쇄/저조도 시뮬레이션)
        pg.goto("file://" + SRC)
        pg.wait_for_timeout(400)
        pg.add_style_tag(content="html{filter:grayscale(1)}")
        pg.wait_for_timeout(300)
        pg.screenshot(path=f"{OUT}/05-first-screen-grayscale.png")
        pg.add_style_tag(content="html{filter:grayscale(1) contrast(0.55) brightness(0.75)}")
        pg.wait_for_timeout(300)
        pg.screenshot(path=f"{OUT}/06-first-screen-lowlight-grayscale.png")

        # deuteranopia / protanopia simulation via SVG filter
        pg.goto("file://" + SRC)
        pg.wait_for_timeout(400)
        pg.evaluate("""() => {
          const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
          svg.setAttribute('width','0');svg.setAttribute('height','0');svg.style.position='absolute';
          svg.innerHTML=`<filter id="deut"><feColorMatrix type="matrix" values="0.367,0.861,-0.228,0,0 0.280,0.673,0.047,0,0 -0.012,0.043,0.969,0,0 0,0,0,1,0"/></filter>
          <filter id="prot"><feColorMatrix type="matrix" values="0.152,1.052,-0.204,0,0 0.115,0.786,0.099,0,0 -0.004,-0.048,1.052,0,0 0,0,0,1,0"/></filter>
          <filter id="trit"><feColorMatrix type="matrix" values="1.256,-0.077,-0.179,0,0 -0.078,0.931,0.148,0,0 0.005,0.691,0.304,0,0 0,0,0,1,0"/></filter>`;
          document.body.appendChild(svg);
          document.documentElement.style.filter='url(#deut)';
        }""")
        pg.wait_for_timeout(300)
        pg.screenshot(path=f"{OUT}/07-first-screen-deuteranopia.png")
        pg.evaluate("document.documentElement.style.filter='url(#prot)'")
        pg.wait_for_timeout(300)
        pg.screenshot(path=f"{OUT}/08-first-screen-protanopia.png")
        pg.evaluate("document.documentElement.style.filter='url(#trit)'")
        pg.wait_for_timeout(300)
        pg.screenshot(path=f"{OUT}/09-first-screen-tritanopia.png")

        # other tabs
        pg.goto("file://" + SRC); pg.wait_for_timeout(400)
        pg.click("button.tab[data-v='exam']"); pg.wait_for_timeout(300)
        pg.screenshot(path=f"{OUT}/10-exam-tab.png", full_page=True)
        pg.click("button.tab[data-v='subject']"); pg.wait_for_timeout(300)
        pg.screenshot(path=f"{OUT}/11-subject-tab-top.png")

        # bottom sheet opened on a data cell
        pg.click("button.tab[data-v='matrix']"); pg.wait_for_timeout(300)
        pg.click(".cell.d"); pg.wait_for_timeout(500)
        pg.screenshot(path=f"{OUT}/12-cell-sheet.png")
        sheetsz = pg.evaluate("""() => {const s=document.querySelector('#sh'); const b=s.getBoundingClientRect();
          return {h:b.height, top:b.top, maxH:getComputedStyle(s).maxHeight, vh:innerHeight};}""")
        print("=== SHEET ===", json.dumps(sheetsz))

        # data-only filter
        pg.goto("file://" + SRC); pg.wait_for_timeout(400)
        pg.click("button.chip:nth-child(2)"); pg.wait_for_timeout(300)
        pg.screenshot(path=f"{OUT}/13-filter-data-only.png")

        print("=== CONSOLE ===", json.dumps(errs[:20], ensure_ascii=False))
        b.close()

run()
