import json, os, math
from playwright.sync_api import sync_playwright

SRC = os.path.abspath("artifacts/exam2-full-1019-1201-app.html")
OUT = os.path.abspath("exports/partb-review-shots")
os.makedirs(OUT, exist_ok=True)
res = {}

with sync_playwright() as p:
    b = p.chromium.launch()
    for W, H, tag in [(390, 844, "390"), (360, 800, "360"), (320, 640, "320")]:
        ctx = b.new_context(viewport={"width": W, "height": H}, device_scale_factor=2,
                            is_mobile=True, has_touch=True)
        pg = ctx.new_page()
        errs = []
        pg.on("console", lambda m: errs.append(f"{m.type}: {m.text}") if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
        pg.goto("file://" + SRC); pg.wait_for_timeout(500)
        r = pg.evaluate("""() => {
          const o={};
          o.overflowX = document.documentElement.scrollWidth - innerWidth;
          o.docHeight = document.documentElement.scrollHeight;
          o.screens = +(document.documentElement.scrollHeight/innerHeight).toFixed(2);
          const wk=[...document.querySelectorAll('#v-matrix .week')];
          o.weekH = wk.map(w=>+w.getBoundingClientRect().height.toFixed(1));
          o.firstWeek = {top:+wk[0].getBoundingClientRect().top.toFixed(1), bottom:+wk[0].getBoundingClientRect().bottom.toFixed(1)};
          o.visibleWeeks = wk.filter(w=>{const b=w.getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight}).length;
          const c=document.querySelector('.cell'); const cb=c.getBoundingClientRect();
          o.cell = {w:+cb.width.toFixed(1), h:+cb.height.toFixed(1)};
          // smallest tap target among .cell, .chip, .tab, .recs button
          const sizes=(sel)=>[...document.querySelectorAll(sel)].map(e=>{const b=e.getBoundingClientRect();return +Math.min(b.width,b.height).toFixed(1)});
          o.minCell = Math.min(...sizes('.cell'));
          o.minChipH = Math.min(...[...document.querySelectorAll('.chip')].map(e=>+e.getBoundingClientRect().height.toFixed(1)));
          o.tabH = +document.querySelector('.tab').getBoundingClientRect().height.toFixed(1);
          // count states
          o.counts = {data:document.querySelectorAll('.cell.d').length, tt:document.querySelectorAll('.cell.tt').length,
                      none:document.querySelectorAll('.cell.none').length, ev:document.querySelectorAll('.cell.ev').length};
          // grid overflow inside card
          const g=document.querySelector('#v-matrix .week .grid');
          o.gridOverflow = g.scrollWidth - g.clientWidth;
          return o;
        }""")
        r["consoleErrors"] = errs
        res[tag] = r
        pg.screenshot(path=f"{OUT}/00-width{tag}-first-screen.png")
        if tag == "360":
            pg.screenshot(path=f"{OUT}/00b-width360-fullpage.png", full_page=True)
        ctx.close()
    b.close()

print(json.dumps(res, ensure_ascii=False, indent=1))
json.dump(res, open(f"{OUT}/measure-widths.json", "w"), ensure_ascii=False, indent=1)
