/* V112_INSERT — 2026-12-06 (pickle-letsgo)
   #/concept — 12/07 1일차 두 과목 개념 손노트 20장 (독서와작문 10 · 물리학Ⅰ 10).
   데이터: data/concept20.json → const CONCEPT20 (build_v6.py가 넣는다). 이미지는 사이트의 concept/*.webp */
function c20Items() { try { return (typeof CONCEPT20 !== 'undefined' && CONCEPT20 && CONCEPT20.items) ? CONCEPT20.items : []; } catch (e) { return []; } }
const C20_SUBJ = ['독서와작문', '물리학Ⅰ'];
let c20Tab = '독서와작문';
let c20Zoom = null;

function c20View(h) {
  if (h !== '#/concept') return '';
  const items = c20Items();
  if (!items.length) return `<div class="wrap"><div class="empty">개념 노트 데이터가 없습니다.</div></div>`;
  const list = (k) => items.filter(x => x.subj === k);
  const cur = list(c20Tab).length ? c20Tab : C20_SUBJ[0];
  const rows = list(cur);
  return `<div class="wrap c20">
    <header class="c20-hd">
      <span class="c20-kicker">${esc(hwDayLabel())} · 1·2교시</span>
      <h1>개념 손노트 <em>20장</em></h1>
      <p class="c20-lead">문제가 아니라 <b>개념</b>입니다. 흰 종이에 검정 필기와 노란 강조만 쓴 손노트 — 한 장에 개념 하나를 정의·원리·공식·함정까지 담았습니다. 눌러서 크게 보세요.</p>
      <div class="c20-tabs" role="tablist">${C20_SUBJ.map(s => `<button role="tab" aria-selected="${s === cur}" class="c20-tab ${s === cur ? 'on' : ''}" data-c20-tab="${esc(s)}">${esc(s)} <b>${list(s).length}</b></button>`).join('')}</div>
    </header>
    <div class="c20-grid">${rows.map(it => `<a class="c20-card" href="#/concept" data-c20-open="${esc(it.id)}">
        <span class="c20-th"><img src="${esc(it.file)}" alt="${esc(it.subj)} 개념노트 ${it.n} — ${esc(it.title)}" width="${it.w}" height="${it.h}" loading="lazy" decoding="async"></span>
        <span class="c20-cap"><b>${it.n}. ${esc(it.title)}</b><span>${esc(it.sub)}</span></span></a>`).join('')}</div>
    <p class="c20-foot">${C20_SUBJ.map(s => { const f = list(s)[0]; return f ? esc(f.exam) + ' ' + esc(s) : ''; }).filter(Boolean).join(' · ')} — 시험 전 10분에 1번부터 훑으세요.</p>
  </div>`;
}

function c20Open(id) {
  const items = c20Items();
  const i = items.findIndex(x => x.id === id); if (i < 0) return;
  c20Zoom = i;
  const it = items[i];
  const old = document.querySelector('.c20-lb'); if (old) old.remove();
  const d = document.createElement('div');
  d.className = 'c20-lb'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
  d.innerHTML = `<div class="c20-lb-in">
    <div class="c20-lb-hd"><b>${esc(it.subj)} ${it.n}/10</b><span>${esc(it.title)}</span>
      <button class="icon-btn" data-c20-close aria-label="닫기">${ic('close')}</button></div>
    <div class="c20-lb-bd"><img src="${esc(it.file)}" alt="${esc(it.title)}"></div>
    <div class="c20-lb-ft"><button class="btn btn-sm" data-c20-nav="-1">← 이전</button>
      <span class="small muted">${i + 1} / ${items.length}</span>
      <button class="btn btn-sm" data-c20-nav="1">다음 →</button></div></div>`;
  document.body.appendChild(d); document.body.classList.add('lock');
}
function c20Close() { const d = document.querySelector('.c20-lb'); if (d) d.remove(); document.body.classList.remove('lock'); c20Zoom = null; }
document.addEventListener('click', (e) => {
  const t = e.target;
  const tab = t.closest('[data-c20-tab]');
  if (tab) { c20Tab = tab.getAttribute('data-c20-tab'); const app = document.getElementById('app'); if (app) app.innerHTML = c20View('#/concept'); return; }
  const open = t.closest('[data-c20-open]');
  if (open) { e.preventDefault(); c20Open(open.getAttribute('data-c20-open')); return; }
  if (t.closest('[data-c20-close]') || (t.classList && t.classList.contains('c20-lb'))) { c20Close(); return; }
  const nav = t.closest('[data-c20-nav]');
  if (nav && c20Zoom !== null) {
    const items = c20Items(); const i = (c20Zoom + Number(nav.getAttribute('data-c20-nav')) + items.length) % items.length;
    c20Close(); c20Open(items[i].id); return;
  }
});
document.addEventListener('keydown', (e) => {
  if (!document.querySelector('.c20-lb')) return;
  if (e.key === 'Escape') c20Close();
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    const items = c20Items(); const i = (c20Zoom + (e.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length;
    c20Close(); c20Open(items[i].id);
  }
});
/* V112_END */
