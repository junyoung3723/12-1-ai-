'use strict';
/* =========================================================================
   2차고사 통합 PRO — 공통 유틸 · 데이터 · 저장소 · 오버레이
   데이터: BASE(기록) · PRO(카드/퀴즈) · RAW(전사본/학습앱) · EXTRA(비교표·치트·플래너·서술형·방어)
   ========================================================================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad2 = n => String(n).padStart(2, '0');
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const stripTags = s => String(s == null ? '' : s).replace(/<[^>]+>/g, '');

const SUBJ = BASE.subjects;
const ORDER = Object.keys(SUBJ);
const GVAR = { '독서와작문': 'var(--g-kor)', '영어Ⅱ': 'var(--g-eng)' };
const GCLS = { '독서와작문': 'g-kor', '영어Ⅱ': 'g-eng' };
const GCOL = { '독서와작문': ['#7c2d12', '#b45309'], '영어Ⅱ': ['#0b3b3c', '#0e7490'] };
const short = s => (SUBJ[s] || {}).short || '·';

/* ---- 카드·퀴즈 평탄화 ---- */
const DECKS = {}, ALLCARDS = [], ALLQUIZ = [], BYID = {};
PRO.subjects.forEach(b => {
  DECKS[b.subj] = b.cards.map(c => Object.assign({ subj: b.subj }, c));
  b.cards.forEach(c => { ALLCARDS.push(Object.assign({ subj: b.subj }, c)); BYID[c.id] = c; });
  b.quiz.forEach(q => { ALLQUIZ.push(Object.assign({ subj: b.subj }, q)); BYID[q.id] = q; });
});
const STATS = { cards: ALLCARDS.length, quiz: ALLQUIZ.length, subjects: PRO.subjects.length };

/* ---- 원문·학습앱 ---- */
const TRS = RAW.transcripts, APPS = RAW.apps;
const TR = {}; TRS.forEach(t => TR[t.id] = t);
const AP = {}; APPS.forEach(a => AP[a.id] = a);

/* ---- 확장 데이터 ---- */
const CMP = EXTRA.compare, CHEAT = EXTRA.cheat, PLAN = EXTRA.planner, ESSAY = EXTRA.essay, GUARD = EXTRA.guard;

/* ---- 기록 인덱스 ---- */
const REC = {}, LOOSE = {}, REC_COUNT = {};
BASE.records.forEach(r => {
  if (r.p) (REC[r.d + '-' + r.p] = REC[r.d + '-' + r.p] || []).push(r);
  else (LOOSE[r.d] = LOOSE[r.d] || []).push(r);
  REC_COUNT[r.d] = (REC_COUNT[r.d] || 0) + 1;
});
const CELLS = Object.keys(REC).map(k => { const i = k.lastIndexOf('-'); const d = k.slice(0, i), p = +k.slice(i + 1); return { key: d + '|' + p, d, p, s: REC[k][0].s }; });
const CELL_BY_SUBJ = {};
CELLS.forEach(c => { (CELL_BY_SUBJ[c.s] = CELL_BY_SUBJ[c.s] || []).push(c); });

/* ---- 저장소 (모든 키는 pro.v2. 아래, 첫 실행 시 pro.v1에서 이어받기) ---- */
const NS = 'pro.v2.';
let storeOK = true;
const store = {
  get(k, d) { try { const v = localStorage.getItem(NS + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(NS + k, JSON.stringify(v)); return true; } catch (e) { storeOK = false; toast('저장소를 쓸 수 없어 이 화면에서만 유지됩니다'); return false; } },
  del(k) { try { localStorage.removeItem(NS + k); } catch (e) { } }
};
(function migrate() {
  try {
    if (localStorage.getItem(NS + 'migrated')) return;
    ['cards', 'recall', 'theme', 'timer'].forEach(k => {
      const old = localStorage.getItem('pro.v1.' + k);
      if (old && !localStorage.getItem(NS + k)) localStorage.setItem(NS + k, old);
    });
    localStorage.setItem(NS + 'migrated', '1');
  } catch (e) { }
})();

const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
const uid = () => Math.random().toString(36).slice(2, 9);

/* ---- 토스트 ---- */
let toastTimer = null;
function toast(msg) {
  const t = $('#toast'); if (!t) return;
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 2400);
}

/* ---- 테마 ---- */
function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  const b = $('#themeBtn'); if (b) b.setAttribute('aria-pressed', String(t === 'dark'));
  store.set('theme', t);
}
(function initTheme() { applyTheme(store.get('theme', null) || 'dark'); })();

/* ---- D-day ---- */
function examLeft() {
  const now = new Date(); const t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const first = BASE.exam[0] && BASE.exam[0].day.match(/(\d+)\/(\d+)/);
  if (!first) return 0;
  return Math.round((new Date(2026, +first[1] - 1, +first[2]) - t0) / 86400000);
}
function examStatus() {
  const today = todayKey();
  const dates = BASE.exam.map(x => {
    const m = x.day.match(/(\d+)\/(\d+)/);
    return m ? '2026-' + pad2(+m[1]) + '-' + pad2(+m[2]) : '';
  }).filter(Boolean);
  const at = dates.indexOf(today);
  if (at >= 0) return (at + 1) + '일차';
  if (dates.length && today > dates[dates.length - 1]) return '시험 종료';
  if (dates.length && today > dates[0]) return '시험 기간';
  const d = examLeft();
  return d > 0 ? 'D-' + d : '시험 일정';
}

/* ---- 완료 체크 · 진도 ---- */
const doneAll = () => store.get('done', {});
const cellKey = (d, p) => d + '|' + p;
const isCellDone = (d, p) => !!doneAll()[cellKey(d, p)];
function toggleCellDone(d, p) {
  const o = doneAll(); const k = cellKey(d, p);
  if (o[k]) delete o[k]; else o[k] = 1;
  store.set('done', o); refreshProgress();
  return !!o[k];
}
function stats() {
  const cards = store.get('cards', {}), done = doneAll();
  const total = { known: 0, cards: 0, cells: 0, cellsDone: 0, pct: 0 };
  const bySub = {};
  ORDER.forEach(s => {
    const deck = DECKS[s] || [];
    const known = deck.filter(c => cards[c.id] === 'know').length;
    const cells = CELL_BY_SUBJ[s] || [];
    const cd = cells.filter(c => done[c.key]).length;
    const denom = deck.length + cells.length;
    const pct = denom ? Math.round((known + cd) / denom * 100) : 0;
    bySub[s] = { known, cards: deck.length, cells: cells.length, cellsDone: cd, pct };
    total.known += known; total.cards += deck.length; total.cells += cells.length; total.cellsDone += cd;
  });
  const denom = total.cards + total.cells;
  total.pct = denom ? Math.round((total.known + total.cellsDone) / denom * 100) : 0;
  return { total, bySub, quiz: store.get('quiz', null) };
}
function refreshProgress() {
  const st = stats();
  const mini = $('#progMini'); if (mini) mini.textContent = '진도 ' + st.total.pct + '%';
  const host = $('#progDash'); if (host) host.innerHTML = progDashHTML(st);
  $$('#subjects [data-pct]').forEach(el => { const s = el.dataset.pct; if (st.bySub[s]) el.textContent = st.bySub[s].pct + '%'; });
  $$('[data-bar]').forEach(el => { const s = el.dataset.bar; if (st.bySub[s]) el.style.width = st.bySub[s].pct + '%'; });
}
function progDashHTML(st) {
  const R = 44, C = 2 * Math.PI * R, frac = st.total.pct / 100;
  const bars = ORDER.map(s => {
    const v = st.bySub[s];
    return `<div class="bar-row"><span>${short(s)} ${s}</span>
      <span class="bar" style="--g:${GVAR[s]}"><i style="width:${v.pct}%"></i></span>
      <b>${v.pct}%</b></div>`;
  }).join('');
  return `<div class="gauge">
    <svg viewBox="0 0 110 110" role="img" aria-label="전체 학습 진도 ${st.total.pct}%">
      <defs><linearGradient id="pg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4338ca"/><stop offset="1" stop-color="#2563eb"/></linearGradient></defs>
      <circle cx="55" cy="55" r="${R}" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="9"/>
      <circle cx="55" cy="55" r="${R}" fill="none" stroke="url(#pg)" stroke-width="9" stroke-linecap="round"
        stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - frac)).toFixed(1)}" transform="rotate(-90 55 55)"/>
      <text x="55" y="52" text-anchor="middle" fill="currentColor" font-size="20" font-weight="900">${st.total.pct}%</text>
      <text x="55" y="68" text-anchor="middle" fill="currentColor" font-size="9" opacity=".8">전체 진도</text>
    </svg>
    <div class="bars">${bars}</div>
  </div>
  <div class="hint" style="margin-top:8px">카드 <b>${st.total.known}/${st.total.cards}</b> · 교시 <b>${st.total.cellsDone}/${st.total.cells}</b> 완료${st.quiz ? ` · 최근 퀴즈 <b>${st.quiz.score}/${st.quiz.total}</b>` : ''}</div>`;
}

/* ---- 오버레이 (한 겹 뒤로 가기 지원) ---- */
let ovLastFocus = null, ovBack = null, ovTick = null;
function openOverlay(o) {
  if (!$('#overlay').classList.contains('on')) ovLastFocus = document.activeElement;
  $('#ovTitle').textContent = o.title || '';
  $('#ovSub').textContent = o.sub || '';
  $('#ovBody').innerHTML = o.body || '';
  $('#ovFoot').innerHTML = o.foot || '';
  ovBack = o.back || null;
  const ov = $('#overlay'); ov.classList.add('on'); ov.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  const x = $('#ovX'); if (x) x.focus({ preventScroll: true });
  if (o.onMount) o.onMount();
}
function closeOverlay() {
  if (ovTick) { clearInterval(ovTick); ovTick = null; }
  if (ovBack) { const b = ovBack; ovBack = null; b(); return; }
  const ov = $('#overlay'); ov.classList.remove('on'); ov.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  if (ovLastFocus && ovLastFocus.focus) ovLastFocus.focus({ preventScroll: true });
}
function ovSet(body, foot) {
  if (body != null) $('#ovBody').innerHTML = body;
  if (foot != null) $('#ovFoot').innerHTML = foot;
}

/* ---- 교시 시트 ---- */
function openSheet(html, dt, st) {
  $('#shdt').textContent = dt;
  $('#shst').innerHTML = st;
  $('#shb').innerHTML = html;
  const sh = $('#sheet'), bd = $('#bd');
  sh.classList.add('on'); sh.setAttribute('aria-hidden', 'false'); bd.classList.add('on');
  $('#shx').focus({ preventScroll: true });
}
function closeSheet() {
  const sh = $('#sheet'); if (!sh || !sh.classList.contains('on')) return;
  sh.classList.remove('on'); sh.setAttribute('aria-hidden', 'true');
  $('#bd').classList.remove('on');
}

/* ---- 탭 ---- */
function switchView(v) {
  $$('.tab').forEach(t => { const on = t.dataset.v === v; t.classList.toggle('on', on); t.setAttribute('aria-selected', String(on)); });
  $$('.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
  window.scrollTo({ top: 0, behavior: 'auto' });
  if (v === 'search') setTimeout(() => { const i = $('#searchInput'); if (i) i.focus({ preventScroll: true }); }, 60);
}

/* ---- 검색어 하이라이트 ---- */
function hl(text, q) {
  const t = esc(text);
  if (!q) return t;
  const needle = q.trim();
  if (!needle) return t;
  const i = t.toLowerCase().indexOf(esc(needle).toLowerCase());
  if (!i || i < 0) return t;
  return t.slice(0, i) + '<mark>' + t.slice(i, i + esc(needle).length) + '</mark>' + t.slice(i + esc(needle).length);
}
function snippet(text, q, len = 92) {
  const s = String(text || '').replace(/\s+/g, ' ');
  const i = s.toLowerCase().indexOf(String(q || '').toLowerCase());
  if (i < 0) return esc(s.slice(0, len)) + (s.length > len ? '…' : '');
  const a = Math.max(0, i - 34), b = Math.min(s.length, i + len);
  return (a > 0 ? '…' : '') + hl(s.slice(a, b), q) + (b < s.length ? '…' : '');
}
