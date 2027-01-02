/* =========================================================
   도전 골든벨 100 — 2026학년도 태인고 도전 골든벨 기출 100문항
   빠른 암기(플래시카드) · 퀴즈 · 전체 리스트 · 파트별 집중
   Liquid Glass + Glow UI · Web Audio 터치음 · 파티클/콘페티
   ========================================================= */
(function () {
  'use strict';

  const DATA = window.GOLDENBELL;
  const ALL = DATA.questions;
  const SECS = DATA.sections;
  const byId = {};
  ALL.forEach(q => { byId[q.id] = q; });
  const secById = {};
  SECS.forEach(s => { secById[s.id] = s; });

  const CIRC = ['①', '②', '③', '④', '⑤', '⑥'];
  const LS_KEY = 'goldenbell2026_v1';
  const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const shuffleArr = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

  /* ---------------- State ---------------- */
  const S = {
    mode: 'learn',
    sec: 0,
    query: '',
    status: {},        // id -> 'c' | 'w'
    star: {},          // id -> true
    sound: true,
    theme: 'dark',
    auto: false,
    shuffle: false,
    onlyStar: false,
    listHideAns: false,
    listOverride: {},
    learnDeck: [],
    learnKey: null,
    learnIdx: 0,
    learnRevealed: false,
    revealAt: 0,
    learnAllOpen: false,
    ovOpen: true,
    quiz: {
      key: null,
      deck: [],
      idx: 0,
      phase: 'question', // question | done | empty
      selected: null,
      judged: false,
      correct: false,
      revealed: false,
      answeredAt: 0,
      session: { c: 0, w: 0 },
      sessionWrong: [],
      wrongOnly: false
    }
  };
  let autoTimer = 0;

  /* ---------------- Persistence ---------------- */
  function loadStore() {
    try {
      const o = JSON.parse(localStorage.getItem(LS_KEY) || '{}');
      if (!o || typeof o !== 'object') return;
      if (o.status && typeof o.status === 'object') S.status = o.status;
      if (o.star && typeof o.star === 'object') S.star = o.star;
      if (typeof o.sound === 'boolean') S.sound = o.sound;
      if (o.theme === 'light' || o.theme === 'dark') S.theme = o.theme;
      if (typeof o.auto === 'boolean') S.auto = o.auto;
      if (typeof o.shuffle === 'boolean') S.shuffle = o.shuffle;
      if (typeof o.onlyStar === 'boolean') S.onlyStar = o.onlyStar;
      if (typeof o.listHideAns === 'boolean') S.listHideAns = o.listHideAns;
    } catch (e) { /* ignore */ }
  }
  function saveStore() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({
        status: S.status, star: S.star, sound: S.sound, theme: S.theme,
        auto: S.auto, shuffle: S.shuffle, onlyStar: S.onlyStar, listHideAns: S.listHideAns
      }));
    } catch (e) { /* ignore */ }
  }

  /* ---------------- Sound (Web Audio API, no external files) ---------------- */
  const Sound = {
    ctx: null,
    ensure() {
      if (!S.sound) return null;
      try {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          this.ctx = new AC();
        }
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return this.ctx;
      } catch (e) { return null; }
    },
    blip(freq, dur, type, vol, when, slideTo) {
      const c = this.ensure();
      if (!c) return;
      try {
        const t = c.currentTime + (when || 0);
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = type || 'sine';
        o.frequency.setValueAtTime(freq, t);
        if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol || 0.06, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(c.destination);
        o.start(t); o.stop(t + dur + 0.03);
      } catch (e) { /* ignore */ }
    },
    tap() { this.blip(720, 0.045, 'triangle', 0.045); },
    pop() { this.blip(420, 0.085, 'sine', 0.055, 0, 880); },
    reveal() { this.blip(880, 0.12, 'sine', 0.05); this.blip(1320, 0.16, 'sine', 0.035, 0.05); },
    correct() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.blip(f, 0.24, 'sine', 0.065, i * 0.065));
      this.blip(1567.98, 0.32, 'triangle', 0.028, 0.2);
    },
    wrong() {
      this.blip(196, 0.16, 'triangle', 0.075, 0, 146.8);
      this.blip(146.8, 0.22, 'sine', 0.065, 0.1, 110);
    },
    finish() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.blip(f, 0.36, 'sine', 0.065, i * 0.09));
    }
  };

  /* ---------------- Confetti / particles ---------------- */
  const FX = {
    c: null, x: null, parts: [], raf: 0, dpr: 1,
    init() {
      this.c = document.getElementById('fx');
      if (!this.c) return;
      this.x = this.c.getContext('2d');
      this.resize();
      window.addEventListener('resize', () => this.resize());
    },
    resize() {
      if (!this.c) return;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth, h = window.innerHeight;
      this.c.width = Math.round(w * this.dpr);
      this.c.height = Math.round(h * this.dpr);
      this.c.style.width = w + 'px';
      this.c.style.height = h + 'px';
      this.x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    },
    burst(x, y, opts) {
      if (REDUCED || !this.x) return;
      const o = opts || {};
      const n = o.n || 36;
      const colors = ['#ffd257', '#ffb300', '#7df0d0', '#7cc4ff', '#ff8fb3', '#c6a6ff', '#ffffff'];
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = (3.4 + Math.random() * 6.6) * (o.power || 1);
        this.parts.push({
          x: x, y: y,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2.6,
          g: 0.2 + Math.random() * 0.12,
          life: 1, decay: 0.011 + Math.random() * 0.012,
          size: 3 + Math.random() * 5.5,
          color: colors[(Math.random() * colors.length) | 0],
          rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.32,
          shape: Math.random() < 0.35 ? 'circle' : 'rect'
        });
      }
      if (!this.raf) this.loop();
    },
    loop() {
      this.raf = requestAnimationFrame(() => this.loop());
      const x = this.x;
      const w = window.innerWidth, h = window.innerHeight;
      x.clearRect(0, 0, w, h);
      for (let i = this.parts.length - 1; i >= 0; i--) {
        const p = this.parts[i];
        p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= 0.99;
        p.life -= p.decay; p.rot += p.vr;
        if (p.life <= 0 || p.y > h + 40) { this.parts.splice(i, 1); continue; }
        x.save();
        x.globalAlpha = Math.max(0, Math.min(1, p.life));
        x.fillStyle = p.color;
        x.translate(p.x, p.y); x.rotate(p.rot);
        if (p.shape === 'circle') { x.beginPath(); x.arc(0, 0, p.size / 2, 0, 6.2832); x.fill(); }
        else x.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.62);
        x.restore();
      }
      if (!this.parts.length) { cancelAnimationFrame(this.raf); this.raf = 0; x.clearRect(0, 0, w, h); }
    }
  };

  /* ---------------- Derived helpers ---------------- */
  function matches(q, query) {
    const t = query.replace(/^#/, '').trim();
    if (!t) return true;
    if (/^\d+$/.test(t) && q.id === parseInt(t, 10)) return true;
    const hay = norm([q.q, q.a || '', q.aText || '', (q.alts || []).join(' '), (q.opts || []).join(' '), q.note || ''].join(' '));
    return norm(t).split(' ').filter(Boolean).every(w => hay.indexOf(w) !== -1);
  }
  function filtered() {
    const qn = S.query.trim();
    return ALL.filter(q => (S.sec === 0 || q.sec === S.sec) && matches(q, qn));
  }
  function secStats(secId) {
    const s = secById[secId];
    let c = 0, w = 0;
    for (let i = s.from; i <= s.to; i++) {
      const st = S.status[i];
      if (st === 'c') c++; else if (st === 'w') w++;
    }
    const solved = c + w;
    return { c, w, solved, total: s.count, acc: solved ? Math.round(c / solved * 100) : null, prog: Math.round(solved / s.count * 100) };
  }
  function allStats() {
    let c = 0, w = 0;
    for (const q of ALL) {
      const st = S.status[q.id];
      if (st === 'c') c++; else if (st === 'w') w++;
    }
    const solved = c + w;
    return { c, w, solved, total: ALL.length, acc: solved ? Math.round(c / solved * 100) : null, prog: Math.round(solved / ALL.length * 100) };
  }
  function qtypeBadge(q) {
    if (q.type === 'ox') return '<span class="tbadge ox">O/X</span>';
    if (q.type === 'choice') return '<span class="tbadge ch">객관식</span>';
    return '<span class="tbadge sh">단답</span>';
  }
  function answerHTML(q) {
    if (q.type === 'ox') {
      return '<div class="ans-ox ' + (q.a === 'O' ? 'o' : 'x') + '">' + q.a + '</div><div class="ans-sub" style="text-align:center">정답은 <b>' + q.a + '</b></div>';
    }
    if (q.type === 'choice') {
      const list = q.opts.map((o, i) => {
        const hit = i === q.ans;
        return '<div class="ans-opt ' + (hit ? 'hit' : '') + '"><span>' + CIRC[i] + '</span><b>' + esc(o) + '</b>' + (hit ? '<em>정답</em>' : '') + '</div>';
      }).join('');
      return '<div class="ans-choice">' + list + '</div>' + (q.both ? '<div class="ans-sub">a단조와 가단조는 같은 조예요 · 둘 다 정답</div>' : '');
    }
    let sub = '';
    if (q.alts) {
      const others = q.alts.filter(a => a !== q.a);
      if (others.length) sub += '<div class="ans-sub">다른 표기: ' + others.map(esc).join(', ') + '</div>';
    }
    if (q.note) sub += '<div class="ans-sub">' + esc(q.note) + '</div>';
    return '<div class="ans-text">' + esc(q.a) + '</div>' + sub;
  }
  function inlineAns(q) {
    if (q.type === 'ox') return '정답 <b class="ans-inline ' + (q.a === 'O' ? 'o' : 'x') + '">' + q.a + '</b>';
    if (q.type === 'choice') {
      return '정답 ' + q.opts.map((o, i) => {
        const hit = i === q.ans || q.both;
        return '<span class="' + (hit ? 'hit' : '') + '">' + CIRC[i] + ' ' + esc(o) + '</span>';
      }).join(' / ');
    }
    let s = '정답 <b>' + esc(q.a) + '</b>';
    if (q.alts) {
      const others = q.alts.filter(a => a !== q.a);
      if (others.length) s += ' <span style="color:var(--ink3);font-weight:700">/ ' + others.map(esc).join(', ') + '</span>';
    }
    if (q.note) s += ' <span style="color:var(--ink3);font-weight:700">(' + esc(q.note) + ')</span>';
    return s;
  }
  function statusMark(id) {
    const st = S.status[id];
    if (st === 'c') return '<span class="smark ok">✓ 맞힘</span>';
    if (st === 'w') return '<span class="smark ng">✗ 틀림</span>';
    return '';
  }
  function emptyHTML(title, sub) {
    return '<div class="empty glass"><div class="em">🔍</div><h3>' + esc(title) + '</h3><p>' + esc(sub || '') + '</p>' +
      '<button type="button" class="btn primary rip" id="emptyReset">전체 100문항 보기</button></div>';
  }
  let toastTimer = 0;
  function toast(msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 1900);
  }

  /* ---------------- Topbar (chips / overview / banner / dock) ---------------- */
  function renderChips() {
    const wrap = document.getElementById('partChips');
    const a = allStats();
    let html = '<button type="button" class="chip glass rip ' + (S.sec === 0 ? 'active' : '') + '" data-sec="0" aria-pressed="' + (S.sec === 0) + '">' +
      '<i class="cdot" style="--p:' + (a.prog / 100) + '"></i><span>전체</span><b class="cnt">' + ALL.length + '</b></button>';
    SECS.forEach(s => {
      const st = secStats(s.id);
      const active = S.sec === s.id;
      html += '<button type="button" class="chip glass rip ' + (active ? 'active' : '') + '" data-sec="' + s.id + '" aria-pressed="' + active + '">' +
        '<i class="cdot" style="--p:' + (st.prog / 100) + '"></i><span>' + esc(s.tab) + '</span><b class="cnt">' + s.count + '</b></button>';
    });
    wrap.innerHTML = html;
  }

  function renderOverview() {
    const a = allStats();
    document.getElementById('ovSub').textContent = '풀이 ' + a.solved + ' / ' + a.total + ' · 정답률 ' + (a.acc === null ? '–' : a.acc + '%');
    document.getElementById('ovBar').style.width = a.prog + '%';
    const grid = document.getElementById('ovGrid');
    grid.innerHTML = SECS.map(s => {
      const st = secStats(s.id);
      const active = S.sec === s.id;
      return '<button type="button" class="ovcard rip ' + (active ? 'active' : '') + '" data-sec="' + s.id + '" aria-pressed="' + active + '">' +
        '<span class="ovc-top"><span class="ovc-roman">' + s.roman + '</span><span class="ovc-name">' + esc(s.short) + '</span></span>' +
        '<span class="ovc-stat"><span>' + st.solved + '/' + st.total + '</span><small>' + (st.acc === null ? '–' : st.acc + '%') + '</small></span>' +
        '<span class="bar"><i style="width:' + st.prog + '%"></i></span></button>';
    }).join('');
  }

  function renderFocusBanner() {
    const el = document.getElementById('focusBanner');
    if (!S.sec) { el.hidden = true; el.innerHTML = ''; return; }
    const s = secById[S.sec];
    const st = secStats(S.sec);
    el.hidden = false;
    el.innerHTML =
      '<div class="fb-title">' + esc(s.tab) + ' <small>' + s.from + '~' + s.to + '번 · ' + s.count + '문항</small></div>' +
      '<div class="fb-stats"><span>풀이 ' + st.solved + '/' + st.total + '</span><span class="c">✓ ' + st.c + '</span><span class="w">✗ ' + st.w + '</span><span class="a">정답률 ' + (st.acc === null ? '–' : st.acc + '%') + '</span></div>' +
      '<div class="bar"><i style="width:' + st.prog + '%"></i></div>' +
      '<div class="fb-actions">' +
      '<button type="button" class="btn primary rip" data-act="quiz">🎯 이 파트 퀴즈</button>' +
      '<button type="button" class="btn rip" data-act="learn">🃏 이 파트 암기</button>' +
      '<button type="button" class="btn rip" data-act="all">전체로</button>' +
      '</div>';
  }

  function updateDock() {
    document.querySelectorAll('.dockbtn').forEach(b => {
      const on = b.dataset.mode === S.mode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }
  function updateTopIcons() {
    const sb = document.getElementById('soundBtn');
    if (sb) { sb.textContent = S.sound ? '🔊' : '🔇'; sb.setAttribute('aria-pressed', String(S.sound)); sb.title = S.sound ? '터치음 켜짐 (탭하여 끄기)' : '터치음 꺼짐 (탭하여 켜기)'; }
    const tb = document.getElementById('themeBtn');
    if (tb) { tb.textContent = S.theme === 'dark' ? '☀️' : '🌙'; tb.title = S.theme === 'dark' ? '라이트 모드로' : '다크 모드로'; }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = S.theme === 'dark' ? '#070b16' : '#eef2ff';
  }
  function applyTheme() {
    document.documentElement.dataset.theme = S.theme;
    updateTopIcons();
  }

  /* ---------------- Learn (플래시카드) ---------------- */
  function learnKey() { return JSON.stringify([S.sec, S.query.trim(), S.onlyStar, S.shuffle]); }
  function ensureLearnDeck() {
    const k = learnKey();
    if (S.learnKey === k) return;
    let ids = filtered().map(q => q.id);
    if (S.onlyStar) ids = ids.filter(id => !!S.star[id]);
    if (S.shuffle) ids = shuffleArr(ids);
    S.learnDeck = ids;
    S.learnKey = k;
    if (S.learnIdx >= ids.length) S.learnIdx = 0;
    if (S.learnIdx < 0) S.learnIdx = 0;
    S.learnRevealed = false;
  }
  function bulkAnswer(q) {
    if (q.type === 'ox') return '<small>정답</small>' + q.a;
    if (q.type === 'choice') return '<small>정답</small>' + esc(q.aText || q.opts[q.ans]);
    let s = '<small>정답</small>' + esc(q.a);
    if (q.alts) {
      const o = q.alts.filter(a => a !== q.a);
      if (o.length) s += ' <small>또는 ' + o.map(esc).join(', ') + '</small>';
    }
    return s;
  }
  function bulkHTML(deck) {
    return '<div class="view-head"><div class="pills"><span class="pill seq">' + deck.length + '문항 · 전체 정답</span>' + (S.query.trim() ? '<span class="pill part">"' + esc(S.query.trim()) + '" 검색</span>' : '') + '</div>' +
      '<button type="button" class="btn small glass rip" id="fcRevealAll" aria-pressed="true">전체 정답 접기</button></div>' +
      '<div class="bulk-list">' + deck.map(id => {
        const q = byId[id];
        return '<div class="bulk-item glass"><span class="bulk-num">' + q.id + '</span>' +
          '<div class="bulk-main"><div class="bulk-q">' + esc(q.q) + '</div><div class="bulk-a">' + bulkAnswer(q) + '</div></div>' +
          '<button type="button" class="bulk-star rip" data-starid="' + q.id + '" aria-pressed="' + (!!S.star[q.id]) + '" aria-label="헷갈림 별표">' + (S.star[q.id] ? '★' : '☆') + '</button></div>';
      }).join('') + '</div>';
  }
  function renderLearn(anim) {
    const host = document.getElementById('learnView');
    ensureLearnDeck();
    const deck = S.learnDeck;
    if (!deck.length) {
      host.innerHTML = S.onlyStar
        ? emptyHTML('★ 표시한 문항이 없어요', '카드의 ☆를 눌러 헷갈리는 문항을 표시해 보세요.')
        : emptyHTML('해당 문항이 없어요', '검색어나 파트를 바꿔 보세요.');
      return;
    }
    if (S.learnAllOpen) { host.innerHTML = bulkHTML(deck); return; }
    if (S.learnIdx < 0 || S.learnIdx >= deck.length) S.learnIdx = 0;
    const q = byId[deck[S.learnIdx]];
    const s = secById[q.sec];
    const rev = S.learnRevealed;
    const qinfo = S.query.trim() ? '<p class="search-info">"' + esc(S.query.trim()) + '" 검색 결과 <b>' + deck.length + '</b>문항</p>' : '';
    host.innerHTML = qinfo +
      '<div class="view-head">' +
      '<div class="pills"><span class="pill seq">' + (S.learnIdx + 1) + ' / ' + deck.length + '</span><span class="pill part">' + esc(s.tab) + '</span>' + qtypeBadge(q) + '</div>' +
      '<div class="view-tools"><button type="button" class="btn small glass rip" id="fcRevealAll" aria-pressed="false">전체 정답 펼치기</button></div>' +
      '</div>' +
      '<article class="flashcard glass spec rip ' + (anim || '') + (rev ? ' revealed' : '') + '" id="flashcard" role="button" tabindex="0" aria-label="탭하여 ' + (rev ? '다음 문제로' : '정답 보기') + '">' +
      '<div class="fc-top"><span class="qnum">' + q.id + '</span><span class="fc-sec">' + esc(s.roman) + ' ' + esc(s.name) + '</span>' +
      '<button type="button" class="star rip" id="fcStar" data-starid="' + q.id + '" aria-pressed="' + (!!S.star[q.id]) + '" aria-label="헷갈림 별표">' + (S.star[q.id] ? '★' : '☆') + '</button></div>' +
      '<div class="fc-q">' + esc(q.q) + '</div>' +
      '<div class="fc-ans"' + (rev ? '' : ' hidden') + '>' + answerHTML(q) + '</div>' +
      '<div class="fc-hint">' + (rev ? '한 번 더 탭하면 다음 문제 →' : '탭해서 정답 보기') + '</div>' +
      '<div class="fc-progress"><i style="width:' + (((S.learnIdx + 1) / deck.length) * 100).toFixed(1) + '%"></i></div>' +
      '</article>' +
      '<div class="learn-nav">' +
      '<button type="button" class="btn glass rip" id="fcPrev">◀ 이전</button>' +
      '<button type="button" class="btn primary rip" id="fcNext">다음 ▶</button>' +
      '</div>' +
      '<div class="learn-tools">' +
      '<button type="button" class="btn glass rip" id="fcToggleAns" aria-pressed="' + rev + '">' + (rev ? '🙈 정답 가리기' : '👁 정답 보기') + '</button>' +
      '<button type="button" class="btn glass rip" id="fcOnlyStar" aria-pressed="' + S.onlyStar + '">★ 헷갈림만 ' + (S.onlyStar ? 'ON' : 'OFF') + '</button>' +
      '<button type="button" class="btn glass rip" id="fcShuffle" aria-pressed="' + S.shuffle + '">🔀 섞기 ' + (S.shuffle ? 'ON' : 'OFF') + '</button>' +
      '</div>';
  }
  function onFlashTap() {
    if (S.learnIdx >= S.learnDeck.length) return;
    if (!S.learnRevealed) {
      S.learnRevealed = true;
      S.revealAt = performance.now();
      Sound.reveal();
      const card = document.getElementById('flashcard');
      if (!card) return;
      const ans = card.querySelector('.fc-ans');
      if (ans) ans.hidden = false;
      card.classList.add('revealed');
      card.classList.remove('glow-ok'); void card.offsetWidth; card.classList.add('glow-ok');
      const hint = card.querySelector('.fc-hint');
      if (hint) hint.textContent = '한 번 더 탭하면 다음 문제 →';
      // sparkle burst near answer
      const r = card.getBoundingClientRect();
      FX.burst(r.left + r.width / 2, r.top + r.height * 0.62, { n: 14, power: 0.55 });
    } else if (performance.now() - S.revealAt > 240) {
      learnNext();
    }
  }
  function learnNext() {
    const len = S.learnDeck.length;
    if (!len) return;
    S.learnRevealed = false;
    if (S.learnIdx + 1 < len) {
      S.learnIdx++;
      Sound.pop();
      renderLearn('anim-next');
    } else {
      toast('마지막 카드예요 — 처음으로 돌아갑니다');
      S.learnIdx = 0;
      Sound.pop();
      renderLearn('anim-next');
    }
  }
  function learnPrev() {
    const len = S.learnDeck.length;
    if (!len) return;
    S.learnRevealed = false;
    S.learnIdx = (S.learnIdx - 1 + len) % len;
    Sound.pop();
    renderLearn('anim-prev');
  }

  /* ---------------- Quiz ---------------- */
  function quizKey() { return JSON.stringify([S.sec, S.query.trim(), S.shuffle, S.quiz.wrongOnly]); }
  function buildQuizDeck() {
    const qz = S.quiz;
    let pool = filtered();
    if (qz.wrongOnly) pool = pool.filter(q => S.status[q.id] === 'w');
    let ids = pool.map(q => q.id);
    if (S.shuffle) ids = shuffleArr(ids);
    qz.deck = ids;
    qz.idx = 0;
    qz.selected = null;
    qz.judged = false;
    qz.correct = false;
    qz.revealed = false;
    qz.answeredAt = 0;
    qz.session = { c: 0, w: 0 };
    qz.sessionWrong = [];
    qz.phase = ids.length ? 'question' : 'empty';
    qz.key = quizKey();
    clearTimeout(autoTimer);
  }
  function ensureQuizDeck() { if (S.quiz.key !== quizKey()) buildQuizDeck(); }

  function quizOptionsHTML(q, qz) {
    const judged = qz.judged;
    if (q.type === 'ox') {
      const mk = v => {
        let cls = '';
        if (judged) cls = (v === q.a) ? 'correct' : (v === qz.selected ? 'wrong' : 'dim');
        return '<button type="button" class="opt ox ' + (v === 'O' ? 'o' : 'x') + ' rip ' + cls + '" data-opt="' + v + '" aria-pressed="' + (qz.selected === v) + '"><span class="glyph">' + v + '</span></button>';
      };
      return '<div class="ox-row">' + mk('O') + mk('X') + '</div>';
    }
    if (q.type === 'choice') {
      return q.opts.map((o, i) => {
        let cls = '';
        if (judged) {
          const isAns = q.both ? true : i === q.ans;
          cls = isAns ? 'correct' : (i === qz.selected ? 'wrong' : 'dim');
        }
        return '<button type="button" class="opt choice rip ' + cls + '" data-opt="' + i + '" aria-pressed="' + (qz.selected === i) + '"><span class="onum">' + CIRC[i] + '</span><span class="otxt">' + esc(o) + '</span></button>';
      }).join('');
    }
    // short answer
    if (!qz.revealed) return '<button type="button" class="btn primary big rip" id="qReveal">정답 보기</button>';
    let sc = '';
    if (!judged) sc = '<div class="selfcheck"><button type="button" class="btn ok rip" id="qYes">맞힘 ✓</button><button type="button" class="btn ng rip" id="qNo">틀림 ✗</button></div>';
    return '<div class="short-answer">' + answerHTML(q) + '</div>' + sc;
  }
  function feedbackHTML(q, qz) {
    if (!qz.judged) return '';
    const cls = qz.correct ? 'ok' : 'ng';
    const line = qz.correct ? '🎉 정답! 잘했어요' : '✗ 아쉬워요';
    let ans = '';
    if (q.type === 'ox') ans = '<small>정답</small>' + q.a;
    else if (q.type === 'choice') ans = '<small>정답</small>' + esc(q.aText || q.opts[q.ans]);
    else {
      let extra = '';
      if (q.alts) { const o = q.alts.filter(a => a !== q.a); if (o.length) extra = ' / ' + esc(o.join(', ')); }
      ans = '<small>정답</small>' + esc(q.a) + extra;
      if (q.note) ans += ' <span style="color:var(--ink3);font-weight:700;font-size:12px">(' + esc(q.note) + ')</span>';
    }
    return '<div class="qc-feedback ' + cls + '" id="qcFeedback"><div class="fb-line">' + line + '</div><div class="fb-ans">' + ans + '</div></div>';
  }
  function resultHTML() {
    const qz = S.quiz;
    const c = qz.session.c, w = qz.session.w, t = c + w;
    const acc = t ? Math.round(c / t * 100) : 0;
    const emoji = acc >= 90 ? '🏆' : acc >= 70 ? '🎉' : acc >= 50 ? '💪' : '📚';
    const title = acc >= 90 ? '완벽에 가까워요!' : acc >= 70 ? '훌륭해요!' : acc >= 50 ? '좋아요, 조금만 더!' : '한 번 더 복습해 봐요';
    return '<div class="result glass spec">' +
      '<div class="res-emoji">' + emoji + '</div>' +
      '<h3>' + title + '</h3>' +
      '<div class="gauge" style="--p:' + (acc / 100) + '"><div class="gauge-in"><b>' + acc + '%</b><span>정답률</span></div></div>' +
      '<div class="res-score"><b>' + c + '</b> / ' + t + ' 문제 정답</div>' +
      '<div class="res-counts"><span class="c">✓ 맞힘 ' + c + '</span><span class="w">✗ 틀림 ' + w + '</span></div>' +
      '<div class="res-actions">' +
      (qz.sessionWrong.length ? '<button type="button" class="btn primary rip" id="qRetryWrong">🔁 틀린 문제 다시 풀기 (' + qz.sessionWrong.length + ')</button>' : '') +
      '<button type="button" class="btn rip" id="qRestart">↺ 처음부터 다시 풀기</button>' +
      '<button type="button" class="btn rip" id="qGoLearn">🃏 암기 모드로 가기</button>' +
      '</div></div>';
  }
  function quizToolsHTML() {
    const qz = S.quiz;
    return '<div class="quiz-tools">' +
      '<button type="button" class="btn glass rip" id="qShuffle" aria-pressed="' + S.shuffle + '">🔀 섞기 ' + (S.shuffle ? 'ON' : 'OFF') + '</button>' +
      '<button type="button" class="btn glass rip" id="qAuto" aria-pressed="' + S.auto + '">⚡ 자동넘김 ' + (S.auto ? 'ON' : 'OFF') + '</button>' +
      '<button type="button" class="btn glass rip" id="qWrongOnly" aria-pressed="' + qz.wrongOnly + '">🔁 틀린 문제만</button>' +
      '<button type="button" class="btn glass rip" id="qRestart">↺ 처음부터</button>' +
      '</div>';
  }
  function renderQuiz(anim) {
    const host = document.getElementById('quizView');
    ensureQuizDeck();
    const qz = S.quiz;
    if (!qz.deck.length || qz.phase === 'empty') {
      host.innerHTML = emptyHTML(qz.wrongOnly ? '틀린 문항이 없어요' : '해당 문항이 없어요', qz.wrongOnly ? '먼저 퀴즈를 풀어 보세요.' : '검색어나 파트를 바꿔 보세요.') + quizToolsHTML();
      return;
    }
    if (qz.phase === 'done') { host.innerHTML = resultHTML(); return; }
    const q = byId[qz.deck[qz.idx]];
    const s = secById[q.sec];
    const total = qz.deck.length;
    const c = qz.session.c, w = qz.session.w;
    const acc = (c + w) ? Math.round(c / (c + w) * 100) : null;
    const prog = ((qz.idx + (qz.judged ? 1 : 0)) / total) * 100;
    let hint;
    if (qz.judged) hint = '<div class="qc-hint go" id="qcHint">화면을 탭하면 다음 문제 →</div>';
    else if (q.type === 'short') hint = '<div class="qc-hint" id="qcHint">' + (qz.revealed ? '맞혔으면 맞힘, 틀렸으면 틀림을 눌러요' : '정답을 떠올린 뒤 아래 버튼을 눌러요') + '</div>';
    else if (q.type === 'ox') hint = '<div class="qc-hint" id="qcHint">O 또는 X를 선택하세요</div>';
    else hint = '<div class="qc-hint" id="qcHint">정답을 선택하세요</div>';
    const qinfo = S.query.trim() ? '<p class="search-info">"' + esc(S.query.trim()) + '" 검색 결과 <b>' + total + '</b>문항</p>' : '';
    host.innerHTML = qinfo +
      '<div class="quiz-top">' +
      '<div class="pills"><span class="pill seq">Q ' + (qz.idx + 1) + ' / ' + total + '</span><span class="pill part">' + esc(s.tab) + '</span></div>' +
      '<div class="qstats"><span class="qstat ok">✓ ' + c + '</span><span class="qstat ng">✗ ' + w + '</span><span class="qstat rate">' + (acc === null ? '–' : acc + '%') + '</span></div>' +
      '</div>' +
      '<div class="bar quizbar"><i style="width:' + prog.toFixed(1) + '%"></i></div>' +
      '<article class="quizcard glass spec ' + (anim || '') + '" id="quizCard" data-clickable="' + (qz.judged ? '1' : '0') + '">' +
      '<div class="qc-top"><span class="qnum">' + q.id + '</span><span class="fc-sec">' + esc(s.roman) + ' ' + esc(s.name) + '</span>' +
      '<button type="button" class="star rip" id="qStar" data-starid="' + q.id + '" aria-pressed="' + (!!S.star[q.id]) + '" aria-label="헷갈림 별표">' + (S.star[q.id] ? '★' : '☆') + '</button></div>' +
      '<div class="qc-q">' + esc(q.q) + '</div>' +
      '<div class="qc-opts" id="qcOpts">' + quizOptionsHTML(q, qz) + '</div>' +
      feedbackHTML(q, qz) +
      hint +
      '</article>' +
      quizToolsHTML();
  }

  function onPickOption(el) {
    const qz = S.quiz;
    if (qz.judged || qz.phase !== 'question') return;
    const q = byId[qz.deck[qz.idx]];
    if (q.type === 'ox') {
      const v = el.dataset.opt;
      judgeAttempt(v === q.a, v);
    } else if (q.type === 'choice') {
      const i = parseInt(el.dataset.opt, 10);
      judgeAttempt(q.both ? true : i === q.ans, i);
    }
  }
  function judgeAttempt(isCorrect, chosen) {
    const qz = S.quiz;
    if (qz.judged || qz.phase !== 'question') return;
    const q = byId[qz.deck[qz.idx]];
    qz.selected = chosen;
    qz.judged = true;
    qz.correct = !!isCorrect;
    qz.answeredAt = performance.now();
    S.status[q.id] = isCorrect ? 'c' : 'w';
    saveStore();
    qz.session[isCorrect ? 'c' : 'w']++;
    if (!isCorrect) qz.sessionWrong.push(q.id);

    const card = document.getElementById('quizCard');
    const rect = card ? card.getBoundingClientRect() : null;

    if (isCorrect) Sound.correct(); else Sound.wrong();
    renderQuiz();
    requestAnimationFrame(() => {
      const c = document.getElementById('quizCard');
      if (c) c.classList.add(isCorrect ? 'glow-ok' : 'shake');
      if (!isCorrect) { requestAnimationFrame(() => { const c2 = document.getElementById('quizCard'); if (c2) c2.classList.add('glow-ng'); }); }
    });
    if (isCorrect && rect) {
      FX.burst(rect.left + rect.width / 2, rect.top + Math.min(rect.height * 0.4, 210), { n: 46, power: 1.15 });
      FX.burst(rect.left + rect.width * 0.18, rect.top + 56, { n: 14, power: 0.8 });
      FX.burst(rect.left + rect.width * 0.82, rect.top + 56, { n: 14, power: 0.8 });
    }
    renderChips(); renderOverview(); renderFocusBanner();
    if (S.auto) scheduleAuto();
  }
  function scheduleAuto() {
    clearTimeout(autoTimer);
    autoTimer = setTimeout(() => {
      if (S.mode !== 'quiz') return;
      const qz = S.quiz;
      if (qz.phase === 'question' && qz.judged) quizNext();
    }, 1000);
  }
  function quizNext() {
    const qz = S.quiz;
    if (qz.phase !== 'question') return;
    clearTimeout(autoTimer);
    qz.idx++;
    qz.selected = null;
    qz.judged = false;
    qz.correct = false;
    qz.revealed = false;
    qz.answeredAt = 0;
    if (qz.idx >= qz.deck.length) {
      qz.phase = 'done';
      Sound.finish();
      renderQuiz();
      renderChips(); renderOverview(); renderFocusBanner();
      return;
    }
    qz.phase = 'question';
    Sound.pop();
    renderQuiz('anim-next');
  }
  function retryWrong() {
    const qz = S.quiz;
    if (!qz.sessionWrong.length) { toast('틀린 문항이 없어요'); return; }
    qz.deck = qz.sessionWrong.slice();
    qz.idx = 0;
    qz.phase = 'question';
    qz.selected = null; qz.judged = false; qz.revealed = false; qz.answeredAt = 0;
    qz.session = { c: 0, w: 0 };
    qz.sessionWrong = [];
    qz.wrongOnly = false;
    qz.key = quizKey();
    renderQuiz('anim-next');
    toast('🔁 틀린 문제 ' + qz.deck.length + '개 다시 풀기');
  }
  function toggleWrongOnly() {
    const qz = S.quiz;
    const next = !qz.wrongOnly;
    const wrongPool = filtered().filter(q => S.status[q.id] === 'w');
    if (next && !wrongPool.length) { toast('틀린 문항이 없어요 — 먼저 퀴즈를 풀어 보세요'); return; }
    qz.wrongOnly = next;
    S.quiz.key = null;
    ensureQuizDeck();
    renderQuiz();
    toast(next ? '🔁 틀린 문제 ' + wrongPool.length + '개만 풀기' : '전체 문제 풀기');
  }

  /* ---------------- List ---------------- */
  function renderList() {
    const host = document.getElementById('listView');
    const items = filtered();
    const head = '<div class="view-head">' +
      '<div class="pills"><span class="pill seq">' + items.length + '문항</span>' + (S.query.trim() ? '<span class="pill part">"' + esc(S.query.trim()) + '" 검색</span>' : '') + '</div>' +
      '<button type="button" class="btn small glass rip" id="listToggleAns" aria-pressed="' + S.listHideAns + '">' + (S.listHideAns ? '정답 모두 보기' : '정답 모두 숨기기') + '</button>' +
      '</div>';
    if (!items.length) { host.innerHTML = head + emptyHTML('해당 문항이 없어요', '검색어나 파트를 바꿔 보세요.'); return; }
    const rows = items.map(q => {
      const s = secById[q.sec];
      const open = (q.id in S.listOverride) ? S.listOverride[q.id] : !S.listHideAns;
      return '<div class="list-item glass ' + (open ? 'open' : '') + '" data-id="' + q.id + '">' +
        '<div class="li-head">' +
        '<span class="li-num">' + q.id + '</span>' +
        '<div class="li-main"><div class="li-q">' + esc(q.q) + '</div>' +
        '<div class="li-meta"><span class="mini-badge">' + esc(s.tab) + '</span>' + statusMark(q.id) + '</div></div>' +
        '<button type="button" class="star rip" data-starid="' + q.id + '" aria-pressed="' + (!!S.star[q.id]) + '" aria-label="헷갈림 별표">' + (S.star[q.id] ? '★' : '☆') + '</button>' +
        '</div>' +
        '<div class="li-ans"' + (open ? '' : ' hidden') + '>' + inlineAns(q) + '</div>' +
        '</div>';
    }).join('');
    host.innerHTML = head + '<div class="listwrap">' + rows + '</div>';
  }

  /* ---------------- Mode & filter transitions ---------------- */
  function resetForFilterChange() {
    S.learnKey = null; S.learnIdx = 0; S.learnRevealed = false; S.learnAllOpen = false;
    S.quiz.key = null;
    S.listOverride = {};
  }
  function setSec(id) {
    if (S.sec === id) return;
    S.sec = id;
    resetForFilterChange();
    renderAll();
    if (id) toast(secById[id].tab + ' 집중 모드');
  }
  function setMode(m) {
    if (S.mode === m) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    S.mode = m;
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function resetFilters() {
    S.sec = 0;
    S.query = '';
    S.onlyStar = false;
    const inp = document.getElementById('search');
    if (inp) inp.value = '';
    const clr = document.getElementById('clearSearch');
    if (clr) clr.hidden = true;
    resetForFilterChange();
    renderAll();
  }
  function renderAll() {
    renderChips();
    renderOverview();
    renderFocusBanner();
    updateDock();
    const lv = document.getElementById('learnView'), qv = document.getElementById('quizView'), lsv = document.getElementById('listView');
    lv.hidden = S.mode !== 'learn';
    qv.hidden = S.mode !== 'quiz';
    lsv.hidden = S.mode !== 'list';
    if (S.mode === 'learn') renderLearn();
    else if (S.mode === 'quiz') renderQuiz();
    else renderList();
  }

  function toggleStar(id) {
    const on = !S.star[id];
    if (on) S.star[id] = true; else delete S.star[id];
    saveStore();
    document.querySelectorAll('[data-starid="' + id + '"]').forEach(b => {
      b.setAttribute('aria-pressed', String(on));
      b.textContent = on ? '★' : '☆';
    });
    toast(on ? '★ 헷갈림으로 표시했어요' : '별표를 해제했어요');
    if (S.onlyStar) {
      S.learnKey = null;
      if (S.mode === 'learn') { ensureLearnDeck(); renderLearn(); }
    }
  }

  /* ---------------- Events ---------------- */
  function bindEvents() {
    const $ = id => document.getElementById(id);

    // ripple on any .rip element
    document.addEventListener('pointerdown', e => {
      const el = e.target.closest && e.target.closest('.rip');
      if (!el) return;
      const r = el.getBoundingClientRect();
      const size = Math.max(r.width, r.height) * 1.15;
      const sp = document.createElement('span');
      sp.className = 'ripple';
      sp.style.width = sp.style.height = size + 'px';
      sp.style.left = (e.clientX - r.left - size / 2) + 'px';
      sp.style.top = (e.clientY - r.top - size / 2) + 'px';
      el.appendChild(sp);
      setTimeout(() => { if (sp.parentNode) sp.parentNode.removeChild(sp); }, 620);
    }, { passive: true });

    // generic button tap sound (capture so it fires before re-render)
    document.addEventListener('click', e => {
      const btn = e.target.closest && e.target.closest('button');
      if (!btn) return;
      if (btn.classList.contains('opt')) return;       // judged sounds handle options
      if (btn.classList.contains('dockbtn')) { Sound.tap(); return; }
      Sound.tap();
    }, true);

    // header buttons
    $('soundBtn').addEventListener('click', () => {
      S.sound = !S.sound; saveStore(); updateTopIcons();
      if (S.sound) Sound.tap();
      toast(S.sound ? '🔊 터치음 켜짐' : '🔇 터치음 꺼짐');
    });
    $('themeBtn').addEventListener('click', () => {
      S.theme = S.theme === 'dark' ? 'light' : 'dark';
      saveStore(); applyTheme();
      toast(S.theme === 'dark' ? '🌙 다크 모드' : '☀️ 라이트 모드');
    });
    $('ovToggle').addEventListener('click', () => {
      S.ovOpen = !S.ovOpen;
      const ov = $('overview');
      ov.classList.toggle('collapsed', !S.ovOpen);
      $('ovToggle').textContent = S.ovOpen ? '접기' : '펼치기';
      $('ovToggle').setAttribute('aria-expanded', String(S.ovOpen));
    });
    // reset (two-step, no blocking dialog)
    let resetArmed = 0, resetDisarm = 0;
    $('resetBtn').addEventListener('click', () => {
      const btn = $('resetBtn');
      if (resetArmed && performance.now() - resetArmed < 2800) {
        resetArmed = 0; clearTimeout(resetDisarm);
        S.status = {}; S.star = {}; S.listOverride = {}; S.onlyStar = false;
        saveStore(); resetForFilterChange(); renderAll();
        btn.textContent = '초기화';
        toast('🧼 맞힘·틀림·별표 기록을 모두 초기화했어요');
        return;
      }
      resetArmed = performance.now();
      btn.textContent = '한 번 더!';
      toast('한 번 더 누르면 기록이 초기화돼요');
      clearTimeout(resetDisarm);
      resetDisarm = setTimeout(() => { resetArmed = 0; btn.textContent = '초기화'; }, 2800);
    });

    // search
    const inp = $('search');
    let searchTimer = 0;
    inp.addEventListener('input', () => {
      S.query = inp.value;
      $('clearSearch').hidden = !S.query;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => { resetForFilterChange(); renderAll(); }, 90);
    });
    $('clearSearch').addEventListener('click', () => {
      inp.value = ''; S.query = ''; $('clearSearch').hidden = true;
      resetForFilterChange(); renderAll(); inp.focus();
    });

    // chips
    $('partChips').addEventListener('click', e => {
      const c = e.target.closest('.chip');
      if (!c) return;
      setSec(parseInt(c.dataset.sec, 10));
    });

    // overview grid
    $('ovGrid').addEventListener('click', e => {
      const c = e.target.closest('.ovcard');
      if (!c) return;
      const id = parseInt(c.dataset.sec, 10);
      setSec(S.sec === id ? 0 : id);
    });

    // focus banner
    $('focusBanner').addEventListener('click', e => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const act = b.dataset.act;
      if (act === 'all') { setSec(0); return; }
      if (act === 'quiz') { S.mode = 'quiz'; renderAll(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      if (act === 'learn') { S.mode = 'learn'; renderAll(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    });

    // dock
    document.querySelector('.dock').addEventListener('click', e => {
      const b = e.target.closest('.dockbtn');
      if (!b) return;
      setMode(b.dataset.mode);
    });

    // ---- learn view ----
    $('learnView').addEventListener('click', e => {
      if (e.target.closest('#emptyReset')) { resetFilters(); return; }
      const star = e.target.closest('[data-starid]');
      if (star) { toggleStar(parseInt(star.dataset.starid, 10)); return; }
      if (e.target.closest('#fcRevealAll')) {
        S.learnAllOpen = !S.learnAllOpen; S.learnRevealed = false; renderLearn(); return;
      }
      if (e.target.closest('#fcPrev')) { learnPrev(); return; }
      if (e.target.closest('#fcNext')) { learnNext(); return; }
      if (e.target.closest('#fcToggleAns')) {
        S.learnRevealed = !S.learnRevealed;
        if (S.learnRevealed) { S.revealAt = performance.now(); Sound.reveal(); }
        renderLearn();
        if (S.learnRevealed) { const c = document.getElementById('flashcard'); if (c) c.classList.add('glow-ok'); }
        return;
      }
      if (e.target.closest('#fcOnlyStar')) {
        S.onlyStar = !S.onlyStar; saveStore(); S.learnKey = null; S.learnIdx = 0; S.learnRevealed = false;
        renderLearn(); toast(S.onlyStar ? '★ 헷갈림 문항만 보기' : '전체 문항 보기'); return;
      }
      if (e.target.closest('#fcShuffle')) {
        S.shuffle = !S.shuffle; saveStore(); S.learnKey = null; S.quiz.key = null; S.learnIdx = 0; S.learnRevealed = false;
        renderLearn(); toast(S.shuffle ? '🔀 랜덤 섞기 ON' : '번호 순서로 보기'); return;
      }
      if (e.target.closest('#flashcard')) { onFlashTap(); return; }
    });

    // ---- quiz view ----
    $('quizView').addEventListener('click', e => {
      const qz = S.quiz;
      if (e.target.closest('#emptyReset')) { resetFilters(); return; }
      if (e.target.closest('#qShuffle')) {
        S.shuffle = !S.shuffle; saveStore(); S.quiz.key = null; S.learnKey = null; ensureQuizDeck(); renderQuiz();
        toast(S.shuffle ? '🔀 랜덤 섞기 ON' : '번호 순서로 풀기'); return;
      }
      if (e.target.closest('#qAuto')) {
        S.auto = !S.auto; saveStore(); renderQuiz();
        if (S.auto && qz.judged) scheduleAuto();
        toast(S.auto ? '⚡ 정답 확인 후 1초 뒤 자동으로 넘어가요' : '⚡ 자동넘김 OFF'); return;
      }
      if (e.target.closest('#qWrongOnly')) { toggleWrongOnly(); return; }
      if (e.target.closest('#qRestart')) {
        qz.wrongOnly = false; qz.key = null; ensureQuizDeck(); renderQuiz(); toast('↺ 처음부터 다시!'); return;
      }
      if (e.target.closest('#qRetryWrong')) { retryWrong(); return; }
      if (e.target.closest('#qGoLearn')) { setMode('learn'); return; }

      const star = e.target.closest('[data-starid]');
      if (star) { toggleStar(parseInt(star.dataset.starid, 10)); return; }

      const opt = e.target.closest('.opt');
      if (opt) {
        if (qz.judged) { if (performance.now() - qz.answeredAt > 260) quizNext(); }
        else onPickOption(opt);
        return;
      }
      if (e.target.closest('#qReveal')) {
        if (!qz.judged) { qz.revealed = true; Sound.reveal(); renderQuiz(); }
        return;
      }
      if (e.target.closest('#qYes')) { judgeAttempt(true, null); return; }
      if (e.target.closest('#qNo')) { judgeAttempt(false, null); return; }

      const card = e.target.closest('#quizCard');
      if (card && qz.judged && performance.now() - qz.answeredAt > 260) { quizNext(); return; }
    });

    // ---- list view ----
    $('listView').addEventListener('click', e => {
      if (e.target.closest('#emptyReset')) { resetFilters(); return; }
      const star = e.target.closest('[data-starid]');
      if (star) { toggleStar(parseInt(star.dataset.starid, 10)); return; }
      if (e.target.closest('#listToggleAns')) {
        S.listHideAns = !S.listHideAns; S.listOverride = {}; saveStore(); renderList(); return;
      }
      const row = e.target.closest('.list-item');
      if (row) {
        const id = parseInt(row.dataset.id, 10);
        const ans = row.querySelector('.li-ans');
        const nextOpen = ans ? ans.hidden : true;
        if (ans) ans.hidden = !nextOpen;
        row.classList.toggle('open', nextOpen);
        S.listOverride[id] = nextOpen;
      }
    });

    // keyboard (desktop convenience)
    document.addEventListener('keydown', e => {
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const onButton = e.target && e.target.closest && e.target.closest('button');
      if (S.mode === 'learn' && !S.learnAllOpen) {
        if (e.key === 'ArrowRight' || (e.key === ' ' && !onButton)) { e.preventDefault(); onFlashTap(); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); learnPrev(); }
      } else if (S.mode === 'quiz') {
        const qz = S.quiz;
        if (qz.phase === 'question' && qz.judged && (e.key === 'Enter' || e.key === ' ') && !onButton) { e.preventDefault(); quizNext(); }
      }
    });

    // compact topbar on scroll
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const tb = document.getElementById('topbar');
        if (tb) tb.classList.toggle('compact', window.scrollY > 36);
        ticking = false;
      });
    }, { passive: true });
  }

  /* ---------------- Init ---------------- */
  function init() {
    loadStore();
    applyTheme();
    FX.init();
    document.getElementById('overview').classList.toggle('collapsed', !S.ovOpen);
    bindEvents();
    renderAll();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
