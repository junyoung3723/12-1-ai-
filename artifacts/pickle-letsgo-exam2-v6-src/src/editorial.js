  /* ══════════════════════════════════════════════════════════════════════
     EDITORIAL 2026 — 새 기본 테마의 장면·인포그래픽·타이포 (v82 · 2026-12-05)
       · 홈 히어로: 큰 세리프 타이틀 + 모노 D-day·카운트다운 + 헤어라인 캡션
       · 스크롤 3D: 캔버스(#ed-bg)에 부유하는 다면체·링·입자를 3D 투영으로 그린다.
         회전·이동은 스크롤 진행도(--scroll-p)와 시간에 함께 연동된다.
       · 인포그래픽: 시험 타임라인·과목 비중 막대·준비도 도넛·주별 회차 스트립(SVG)
       · 미니 주석: 강의·캘린더 칸에 헤어라인 캡션(교시·인포4장·원본연동)을 덧붙인다
       · 다른 스킨에서는 캔버스·장식이 스스로 꺼진다(스킨 선택은 그대로 동작).
       외부 요청 없음. 폰트는 head.html의 Google Fonts(실패하면 시스템 세리프로 폴백).
     ══════════════════════════════════════════════════════════════════════ */

  const ED = { cv: null, ctx: null, raf: 0, t: 0, p: 0, w: 0, h: 0, dpr: 1, io: null, last: 0, cd: 0 };
  const edOn = () => state.skin === 'editorial';

  /* ---------- 값 도우미 ---------- */
  const edNum = (n) => Number(n || 0).toLocaleString('ko-KR');
  function edScopeCount() {
    let n = 0; ALL_LEC.forEach(l => { if (String(l.period) === '0' || l.date < CAL_START || l.date > CAL_END) n++; });
    return n;
  }
  const edLinked = () => ALL_LEC.filter(l => sessCount(l.id)).length;
  function edWeekCounts() {
    const out = []; const start = new Date(CAL_START + 'T00:00:00');
    const end = new Date(CAL_END + 'T00:00:00');
    let cur = null, wi = 0;
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dow = d.getDay(); if (dow === 0 || dow === 6) continue;
      if (!cur || dow === 1) { wi++; cur = { no: wi, n: 0, lab: `${d.getMonth() + 1}/${d.getDate()}` }; out.push(cur); }
      const iso = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      cur.n += ALL_LEC.filter(l => l.date === iso && String(l.period) !== '0').length;
    }
    return out;
  }

  /* ---------- SVG 인포그래픽 ---------- */
  function edDonut(val, label, sub) {
    const v = Math.max(0, Math.min(100, Math.round(val)));
    const R = 34, Cc = 2 * Math.PI * R;
    return `<svg class="ed-svg" viewBox="0 0 96 96" role="img" aria-label="${esc(label + ' ' + v + '%')}">
      <circle cx="48" cy="48" r="${R}" fill="none" class="dim" stroke-width="1"/>
      <circle cx="48" cy="48" r="${R}" fill="none" class="acc" stroke-width="2.5" stroke-linecap="butt"
        stroke-dasharray="${(Cc * v / 100).toFixed(1)} ${Cc.toFixed(1)}" transform="rotate(-90 48 48)"/>
      <text x="48" y="47" text-anchor="middle" style="font-family:var(--serif);font-size:19px;fill:var(--ink)">${v}%</text>
      <text x="48" y="62" text-anchor="middle">${esc(sub || '')}</text>
    </svg>`;
  }
  function edTimeline() {
    const P = (typeof ptimes === 'function') ? ptimes() : { 1: '09:10', 2: '10:30', 3: '11:50' };
    const slots = EXAM_DAYS.flatMap(d => d.slots.map(s => ({ d, s, t: P[s.p] || s.time.split('–')[0] })));
    const W = 560, H = 138, padL = 46, padR = 46;
    const x = (i) => padL + i * ((W - padL - padR) / Math.max(1, slots.length - 1));
    const dayLab = EXAM_DAYS.map((d, i) => ({ i, lab: d.lab.replace(' (', '·').replace(')', '') }));
    const nextIdx = (() => { const E = (typeof examNow === 'function') ? examNow() : null; if (!E || !E.next) return -1; return slots.findIndex(z => z.d.d === E.next.day.d && z.s.p === E.next.slot.p); })();
    return `<figure class="ed-figure"><svg class="ed-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="2차고사 시간표 타임라인">
      <line x1="${padL}" y1="72" x2="${W - padR}" y2="72" class="stroke"/>
      ${slots.map((z, i) => {
      const cx = x(i), big = z.d.slots.length;
      return `<circle cx="${cx}" cy="72" r="${i === nextIdx ? 5 : 3}" fill="${i === nextIdx ? 'var(--acc)' : 'var(--paper)'}" stroke="${i === nextIdx ? 'var(--acc)' : 'var(--line2)'}" stroke-width="1.5"/>
        <line x1="${cx}" y1="72" x2="${cx}" y2="${48 - (i % 2) * 9}" class="dim"/>
        <text x="${cx}" y="${40 - (i % 2) * 9}" text-anchor="middle">${esc(z.t)}</text>
        <text x="${cx}" y="92" text-anchor="middle" style="font-family:var(--serif);font-size:12px;fill:var(--ink)">${esc(z.s.subjs.join('·'))}</text>
        <text x="${cx}" y="106" text-anchor="middle">${esc(z.s.p)}교시</text>`;
    }).join('')}
      ${dayLab.map((d, i) => {
      const first = slots.findIndex(z => z.d.d === EXAM_DAYS[i].d);
      const cnt = EXAM_DAYS[i].slots.length;
      const cx = (x(first) + x(first + cnt - 1)) / 2;
      return `<text x="${cx}" y="126" text-anchor="middle" style="letter-spacing:.16em">${esc(d.lab)}</text>`;
    }).join('')}
      ${nextIdx >= 0 ? `<text x="${x(nextIdx)}" y="12" text-anchor="middle" style="fill:var(--acc);letter-spacing:.12em">다음</text>` : ''}
    </svg><figcaption>시험 타임라인 · 12/07–12/09 · 교시 시각은 앱 설정값</figcaption></figure>`;
  }
  function edBars() {
    const rows = ORDER.map(s => {
      const L = LEC_BY_SUBJ[s] || []; const r = L.filter(l => state.read.has(l.id)).length;
      return { s, v: pct(r, L.length), n: L.length, r };
    });
    const W = 520, H = 158, bh = 15, gap = 7;
    return `<figure class="ed-figure"><svg class="ed-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="과목별 강의 읽음 비중">
      ${rows.map((x, i) => {
      const y = 6 + i * (bh + gap), len = (W - 150) * x.v / 100;
      return `<text x="0" y="${y + bh - 4}" style="font-family:var(--serif);font-size:11px;fill:var(--ink)">${esc(x.s)}</text>
        <line x1="86" y1="${y + bh / 2}" x2="${W - 54}" y2="${y + bh / 2}" class="dim"/>
        <line x1="86" y1="${y + bh / 2}" x2="${86 + len}" y2="${y + bh / 2}" class="acc" stroke-width="2"/>
        <circle cx="${86 + len}" cy="${y + bh / 2}" r="2" fill="var(--acc)"/>
        <text x="${W - 46}" y="${y + bh - 4}" text-anchor="end">${x.v}% · ${x.r}/${x.n}</text>`;
    }).join('')}
    </svg><figcaption>과목별 읽음 비중 · 강의 ${ALL_LEC.length}회차</figcaption></figure>`;
  }
  function edCalendarStrip() {
    const W = edWeekCounts(); const max = Math.max(1, ...W.map(w => w.n));
    const W0 = 520, H = 92, bw = (W0 - 40) / Math.max(1, W.length);
    return `<figure class="ed-figure"><svg class="ed-svg" viewBox="0 0 ${W0} ${H}" role="img" aria-label="주별 기록 회차">
      <line x1="0" y1="${H - 24}" x2="${W0}" y2="${H - 24}" class="stroke"/>
      ${W.map((w, i) => {
      const h = Math.max(3, (H - 46) * w.n / max), x = 20 + i * bw;
      return `<rect x="${x + bw * .18}" y="${H - 24 - h}" width="${bw * .64}" height="${h}" fill="rgba(201,168,130,.28)" stroke="var(--acc)" stroke-width=".8"/>
        <text x="${x + bw / 2}" y="${H - 30 - h}" text-anchor="middle">${w.n}</text>
        <text x="${x + bw / 2}" y="${H - 10}" text-anchor="middle">${esc(w.lab)}</text>`;
    }).join('')}
    </svg><figcaption>주별 기록 · 10/19–12/03 · 1~7교시 회차 수</figcaption></figure>`;
  }

  function edSlotList() {
    const P = (typeof ptimes === 'function') ? ptimes() : { 1: '09:10', 2: '10:30', 3: '11:50' };
    const rows = EXAM_DAYS.flatMap(d => d.slots.map(s => ({ d, s })));
    const E = (typeof examNow === 'function') ? examNow() : null;
    return `<div class="ed-sklab">시험 시간표 · 12/07–12/09 · 교시 시각은 앱 설정값</div><ul class="ed-sklist">${rows.map(z => {
      const on = E && E.next && E.next.day.d === z.d.d && E.next.slot.p === z.s.p;
      return `<li class="${on ? 'on' : ''}" title="${esc(z.d.lab)}"><span class="d">${esc(z.d.d.slice(5).replace('-', '/'))}</span><span class="p">${z.s.p}교시</span><b>${esc(z.s.subjs.join(' · '))}</b><span class="t">${esc(P[z.s.p] || z.s.time.split('–')[0])}</span></li>`;
    }).join('')}</ul>`;
  }

  /* ---------- 홈 히어로 ---------- */
  function editorialHero() {
    if (!edOn()) return '';   // 기본(힉스필드) 홈은 원장형 브리핑을 쓴다.
    const I = examInfo();
    const E = (typeof examNow === 'function') ? examNow() : null;
    const tgt = E && E.cur ? E.cur.end : (E && E.next ? E.next.start : null);
    const tgtLab = E && E.cur ? `${E.cur.slot.p}교시 종료까지` : (E && E.next ? `${E.next.slot.p}교시 시작까지` : '시험 종료');
    const subjCnt = EXAM_SUBJECTS.length;
    const info4n = (typeof INFO4 !== 'undefined' && INFO4.cards) ? Object.keys(INFO4.cards).length : 0;
    const info4c = (typeof INFO4 !== 'undefined' && INFO4.cards) ? Object.values(INFO4.cards).reduce((n, v) => n + v.length, 0) : 0;
    return `<section class="ed-hero" aria-label="2026 2학기 2차고사">
      <div class="ed-hero-top">
        <span class="ed-kicker">2026 2학기 · 2차고사</span>
        <span class="ed-hero-rule" aria-hidden="true"></span>
        <span class="anno">태인고 2학년 2반</span>
        <span class="anno">응시 ${subjCnt}과목</span>
        <span class="anno">${esc(I.nextDay ? I.nextDay.lab : '')}</span>
      </div>
      <h1 class="ed-title">마지막 이틀,<br><em>기록</em>으로 버티기<span class="thin">.</span></h1>
      <div class="ed-hero-grid">
        <div>
          <p class="ed-lede">오늘 날짜로 자동 계산되는 <b>${esc(I.label)}</b>. 시험 흐름은 <b>오늘</b>에서 교시 타이머로, 틀린 문항은 <b>복습</b>에서 잊을 때쯤 다시, 남은 범위는 <b>진도</b>에서 한눈에. 모든 기록은 이 기기에만 남습니다.</p>
          <div class="ed-anchor" aria-label="앱 요약">
            <span class="anno">회차 <b>${edNum(ALL_LEC.length)}</b></span>
            <span class="anno">인포4장 <b>${info4c}</b>장</span>
            <span class="anno">원본연동 <b>${edLinked()}</b>/${ALL_LEC.length}</span>
            <span class="anno dim">교시미상·기타 <b>${edScopeCount()}</b>건</span>
            <span class="anno dim">코멘트 ${CM.comments.length}</span>
            <span class="anno dim">모의 ${MOCK_ALL.length}문항</span>
          </div>
          <a class="ed-scrollcue" href="#/today">오늘의 전략 <span aria-hidden="true"></span> 스크롤</a>
        </div>
        <div class="ed-count">
          <div class="ed-dwrap">
            <div class="ed-dnum" aria-label="${esc(I.label)}">${esc(I.label)}</div>
            <div class="ed-dlab">${esc(I.phase === 'before' ? '첫 시험까지' : I.phase === 'exam' ? '시험 기간' : '시험 종료')}</div>
          </div>
          <div class="ed-cd">
            <span class="k">${esc(tgtLab)}</span>
            <span class="v" data-ed-cd="${tgt ? tgt.getTime() : ''}">${tgt ? '—' : '끝'}</span>
          </div>
        </div>
      </div>
      <div class="ed-fig-hide-m">${edTimeline()}</div>
      <div class="ed-fig-only-m">${edSlotList()}</div>
    </section>`;
  }

  /* ---------- 오늘 화면·진도 화면 보강 ---------- */
  // 과목별 미니 진행 행 — 작은 화면에서도 읽히는 HTML 막대(모노 수치)
  function edSubjectRows() {
    return `<div class="ed-rows">${ORDER.map(s => {
      const L = LEC_BY_SUBJ[s] || []; const r = L.filter(l => state.read.has(l.id)).length; const v = pct(r, L.length);
      return `<div class="ed-row"><span class="n">${esc(s)}</span><span class="bar"><i style="width:${v}%"></i></span><span class="v">${v}% <em>${r}/${L.length}</em></span></div>`;
    }).join('')}</div>`;
  }
  function edTodayStrip() {
    const rows = ORDER.map(s => {
      const L = LEC_BY_SUBJ[s] || []; const r = L.filter(l => state.read.has(l.id)).length;
      return pct(r, L.length);
    });
    const avg = Math.round(rows.reduce((n, v) => n + v, 0) / Math.max(1, rows.length));
    const info4c = (typeof INFO4 !== 'undefined' && INFO4.cards) ? Object.values(INFO4.cards).reduce((n, v) => n + v.length, 0) : 0;
    return `<section class="pl-card v67-card ed-scene" style="grid-column:1/-1">
      <h2 class="v67-h">한눈에 · 진도 인포그래픽</h2>
      <div class="ed-mini">
        <div class="ed-mini-donut">${edDonut(avg, '평균 읽음', '강의 기준')}</div>
        <div class="ed-mini-body">${edSubjectRows()}
          <p class="ed-mini-cap">강의 ${ALL_LEC.length}회차 · 인포4장 ${info4c}장 · 원본연동 ${edLinked()} · 교시미상·기타 ${edScopeCount()}건</p>
        </div>
      </div>
    </section>`;
  }
  function edD3Strip() {
    const rows = ORDER.map(s => { const L = LEC_BY_SUBJ[s] || []; const r = L.filter(l => state.read.has(l.id)).length; return pct(r, L.length); });
    const avg = Math.round(rows.reduce((n, v) => n + v, 0) / Math.max(1, rows.length));
    return `<section class="ed-d3 ed-scene" aria-label="시험 한눈에">
      <div class="ed-d3-left">${edTimeline()}</div>
      <div class="ed-d3-right">
        <div class="ed-d3-donut">${edDonut(avg, '평균 읽음', '강의 기준')}</div>
        ${edSubjectRows()}
      </div>
    </section>`;
  }
  function edProgressHead() {
    return `<div class="ed-progress-fig ed-scene" style="margin:18px 0 6px">${edBars()}</div>`;
  }

  /* ---------- 미니 주석 달기 (강의 행) ---------- */
  function edAnnotate() {
    if (!edOn()) return;
    $$('#app .post[data-lect]').forEach(el => {
      if (el.querySelector('.anno')) return;
      const id = el.getAttribute('data-lect'); const l = T[id]; if (!l) return;
      const parts = [`${pl(l.period)}`];
      if (INFO4 && INFO4.cards && INFO4.cards[id]) parts.push(`인포4장`);
      parts.push(sessCount(id) ? '원본연동' : '요약');
      const host = el.querySelector('.pt') || el;
      parts.forEach((p, i) => {
        const sp = document.createElement('span');
        sp.className = 'anno' + (p === '원본연동' ? ' on' : '');
        sp.textContent = p;
        if (i === 0) sp.style.marginLeft = '8px';
        host.appendChild(sp);
      });
    });
    $$('#app .cm-fc').forEach(el => {
      if (el.querySelector('.anno')) return;
      const sub = el.querySelector('.cm-fc-hd .small.muted'); if (!sub) return;
      const t = sub.textContent || '';
      const parts = [];
      const m = t.match(/\d{4}-\d{2}-\d{2}/); if (m) parts.push(m[0].slice(5).replace('-', '/'));
      if (/chat|채팅/i.test(t)) parts.push('채팅수확');
      if (/baze|베이즈/i.test(t)) parts.push('베이즈');
      if (/과제|수행/.test(t)) parts.push('과제');
      parts.slice(0, 3).forEach(p => { const sp = document.createElement('span'); sp.className = 'anno'; sp.textContent = p; sub.appendChild(sp); });
    });
  }

  /* ---------- 스크롤 진행도·등장 ---------- */
  function edProgress() {
    const doc = document.documentElement;
    const max = Math.max(1, doc.scrollHeight - window.innerHeight);
    const p = Math.max(0, Math.min(1, (window.scrollY || 0) / max));
    ED.p = p; doc.style.setProperty('--scroll-p', p.toFixed(4));
  }
  function edObserve() {
    if (!('IntersectionObserver' in window)) { $$('[data-ed-reveal]').forEach(e => e.classList.add('ed-in')); return; }
    if (ED.io) ED.io.disconnect();
    ED.io = new IntersectionObserver((ents) => {
      ents.forEach(en => { if (en.isIntersecting) { en.target.classList.add('ed-in'); ED.io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    let i = 0;
    $$('#app .sec, #app .course-head, #app .d3hero, #app .cal-week, #app .fh-card, #app .subj-card, #app .ed-figure').forEach(el => {
      if (el.closest('.ed-hero')) return;
      el.setAttribute('data-ed-reveal', '1');
      el.style.setProperty('--ed-d', Math.min(6, i++ % 6) * 55 + 'ms');
      ED.io.observe(el);
    });
  }

  /* ---------- 3D 씬 (캔버스 · 원근 투영) ---------- */
  const ED_POLY = {
    ico: (() => {  // 정이십면체 꼭짓점·모서리
      const t = (1 + Math.sqrt(5)) / 2, v = [];
      [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]]
        .forEach(p => { const n = Math.hypot(p[0], p[1], p[2]); v.push([p[0] / n, p[1] / n, p[2] / n]); });
      const e = [], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) if (d(v[i], v[j]) < 1.12) e.push([i, j]);
      return { v, e };
    })(),
    oct: (() => {
      const v = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
      const e = []; for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) if (Math.hypot(v[i][0] - v[j][0], v[i][1] - v[j][1], v[i][2] - v[j][2]) < 1.5) e.push([i, j]);
      return { v, e };
    })(),
  };
  function edSceneInit() {
    if (!edOn()) return;
    if (!ED.cv) {
      const cv = document.createElement('canvas');
      cv.id = 'ed-bg'; cv.setAttribute('aria-hidden', 'true');
      document.body.insertBefore(cv, document.body.firstChild);
      ED.cv = cv; ED.ctx = cv.getContext('2d');
      ED.objs = [
        { p: ED_POLY.ico, x: .86, y: .26, z: 3.6, sx: 1, sy: .5, spin: .11, size: 1.12, a: .34 },
        { p: ED_POLY.oct, x: .10, y: .74, z: 4.4, sx: -1, sy: .32, spin: -.09, size: .68, a: .22 },
        { p: ED_POLY.ico, x: .66, y: .96, z: 5.2, sx: 1.4, sy: .8, spin: .06, size: .48, a: .14 },
      ];
      ED.dots = Array.from({ length: 110 }, () => ({
        x: Math.random(), y: Math.random(),
        z: .4 + Math.random() * .9, r: .5 + Math.random() * 1.6, s: .1 + Math.random() * .5,
      }));
    }
    const cv = ED.cv;
    const dpr = Math.min(1.6, window.devicePixelRatio || 1);
    ED.dpr = dpr; ED.w = window.innerWidth; ED.h = window.innerHeight;
    cv.width = Math.round(ED.w * dpr); cv.height = Math.round(ED.h * dpr);
    cv.style.width = ED.w + 'px'; cv.style.height = ED.h + 'px';
    if (!ED.raf) ED.raf = requestAnimationFrame(edDraw);
  }
  function edSceneStop() {
    if (ED.raf) cancelAnimationFrame(ED.raf); ED.raf = 0;
    if (ED.cv) { ED.cv.remove(); ED.cv = null; ED.ctx = null; }
  }
  function edProject(v3, o, rot) {
    // Y축·X축 회전 → 원근 투영
    const [x0, y0, z0] = v3;
    const cy = Math.cos(rot[1]), sy = Math.sin(rot[1]), cx = Math.cos(rot[0]), sx = Math.sin(rot[0]);
    let x = x0 * cy - z0 * sy, z = x0 * sy + z0 * cy, y = y0;
    const y2 = y * cx - z * sx, z2 = y * sx + z * cx;
    const zz = z2 + o.z;
    const k = 1 / Math.max(.25, zz);
    return [o.x * ED.w + x * k * ED.w * .34 * o.size, o.y * ED.h + y2 * k * ED.w * .34 * o.size, zz];
  }
  function edDraw(ts) {
    const cv = ED.cv, ctx = ED.ctx;
    if (!cv || !ctx) { ED.raf = 0; return; }
    const dt = Math.min(50, ts - (ED.last || ts)); ED.last = ts;
    ED.t += dt / 1000;
    const p = ED.p;
    ctx.setTransform(ED.dpr, 0, 0, ED.dpr, 0, 0);
    ctx.clearRect(0, 0, ED.w, ED.h);

    // 부유 입자 — 스크롤하면 위로 흐른다
    ctx.save();
    ED.dots.forEach(d => {
      const y = ((d.y - p * .55 + ED.t * .006 * d.s) % 1 + 1) % 1;
      const x = d.x + Math.sin(ED.t * .25 * d.s + d.y * 6) * .012;
      const r = d.r * (0.6 + p * .5);
      ctx.fillStyle = `rgba(214,206,190,${.10 + d.s * .18})`;
      ctx.beginPath(); ctx.arc(x * ED.w, y * ED.h, r, 0, 6.2832); ctx.fill();
    });
    ctx.restore();

    // 다면체 와이어
    ED.objs.forEach((o, oi) => {
      const rot = [ED.t * o.sy + p * 1.5 * o.spin + oi, ED.t * o.sx + p * 2.4 * o.spin];
      const c = `rgba(201,168,130,${o.a * (.45 + .55 * (1 - p))})`;
      const c2 = `rgba(140,164,200,${o.a * .55})`;
      const pts = o.p.v.map(v => edProject(v, o, rot));
      ctx.lineWidth = 1;
      o.p.e.forEach(([a, b]) => {
        const A = pts[a], B = pts[b];
        const depth = (A[2] + B[2]) / 2;
        ctx.strokeStyle = depth > o.z * .9 ? c2 : c;
        ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke();
      });
      ctx.fillStyle = c;
      pts.forEach(A => { ctx.beginPath(); ctx.arc(A[0], A[1], 1.3, 0, 6.2832); ctx.fill(); });
    });

    // 링 — 스크롤에 따라 기울고 커진다
    ctx.save();
    const ringR = Math.min(ED.w, ED.h) * (.22 + p * .1);
    const cx = ED.w * .5, cy = ED.h * (.44 + p * .12);
    ctx.translate(cx, cy);
    ctx.scale(1, .28 + p * .12);
    ctx.rotate(ED.t * .04);
    ctx.strokeStyle = 'rgba(201,168,130,.10)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, 0, ringR, 0, 6.2832); ctx.stroke();
    ctx.strokeStyle = 'rgba(140,164,200,.07)';
    ctx.beginPath(); ctx.arc(0, 0, ringR * 1.28, 0, 6.2832); ctx.stroke();
    ctx.restore();

    ED.raf = requestAnimationFrame(edDraw);
  }

  /* ---------- 카운트다운 ---------- */
  function edTickCd() {
    $$('[data-ed-cd]').forEach(el => {
      const t = +el.getAttribute('data-ed-cd'); if (!t) { el.textContent = '끝'; return; }
      let s = Math.max(0, Math.round((t - Date.now()) / 1000));
      const d = Math.floor(s / 86400); s %= 86400;
      const h = Math.floor(s / 3600); s %= 3600;
      const m = Math.floor(s / 60), ss = s % 60;
      el.innerHTML = (d ? d + '<i>일</i> ' : '') + pad(h) + '<i>:</i>' + pad(m) + '<i>:</i>' + pad(ss);
    });
  }

  /* ---------- 스킨·화면 연결 ---------- */
  function editorialAfter(h) {
    try {
      edProgress();
      if (edOn()) { edSceneInit(); edObserve(); edAnnotate(); edTickCd(); }
      else { edSceneStop(); $$('#app [data-ed-reveal]').forEach(e => e.classList.add('ed-in')); }
    } catch (e) { }
  }
  let edScrollQ = false;
  window.addEventListener('scroll', () => {
    if (edScrollQ) return; edScrollQ = true;
    requestAnimationFrame(() => { edScrollQ = false; edProgress(); });
  }, { passive: true });
  window.addEventListener('resize', () => { if (edOn()) edSceneInit(); edProgress(); }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (ED.raf) cancelAnimationFrame(ED.raf); ED.raf = 0; }
    else if (edOn()) edSceneInit();
  });
  // 테마가 바뀌면 캔버스도 따라 켜고 끈다.
  new MutationObserver(() => {
    const on = edOn();
    if (on && !ED.cv) edSceneInit();
    else if (!on && ED.cv) edSceneStop();
    document.querySelectorAll('[data-ed-cd]').forEach(() => { });
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-skin'] });
  ED.cd = setInterval(edTickCd, 1000);
  try { if (!state.theme || state.theme === 'light') { state.theme = 'dark'; store.set('theme', 'dark'); } } catch (e) { }
  edProgress();
  /* EDITORIAL_END */
