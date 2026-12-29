/* ============================================================
   중고매장 판매물품 3D 카탈로그 — UI · 인터랙션
   ============================================================ */
(function () {
  'use strict';
  const DATA = window.SHOP_DATA, S3D = window.S3D;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CATS = DATA.categories;
  const CAT_COL = S3D.CAT_COLORS;
  const items = DATA.items;
  const byId = new Map(items.map(i => [i.id, i]));

  const state = {
    mode: 'studio', filter: 'all', q: '', currentId: items[0].id, focusCat: 'all',
    list: items.slice(), selectedShowId: null
  };

  const stage = $('#stage'), canvas = $('#gl');
  let R = null;
  try { R = new S3D.Renderer(canvas); } catch (e) { console.error(e); $('#sheet').innerHTML = '<div class="box">이 브라우저에서는 WebGL을 쓸 수 없습니다.</div>'; return; }
  R.setItems(items);

  /* ---------------- 카메라 인터랙션 ---------------- */
  const camS = R.cam.studio, camH = R.cam.show;
  const DEFAULT_YAW = 0.52, DEFAULT_PITCH = 0.21;
  let raf = null, lastTs = 0, velYaw = 0, velPitch = 0;
  let pointers = new Map(), drag = null, pinch = null, moved = 0, downT = 0;

  function invalidate() { if (raf == null) raf = requestAnimationFrame(tick); }
  function tick(ts) {
    raf = null;
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000 || 0.016)); lastTs = ts;
    let more = false;
    if (state.mode === 'studio') {
      if (camS.auto && !drag) { camS.yaw += dt * 0.55; more = true; }
      if (!drag && Math.abs(velYaw) > 0.0004) { camS.yaw += velYaw; velYaw *= 0.90; more = true; }
    } else {
      if (!drag && Math.abs(velYaw) > 0.0004) { camH.yaw += velYaw; velYaw *= 0.90; more = true; }
    }
    if (!drag) { velYaw *= 0.90; }
    R.render();
    if (more) invalidate();
  }
  function applyDrag(dx, dy) {
    if (state.mode === 'studio') {
      camS.yaw -= dx * 0.0085; camS.pitch = Math.max(-0.25, Math.min(1.15, camS.pitch + dy * 0.006));
      velYaw = -dx * 0.0085; velPitch = 0;
    } else {
      camH.yaw -= dx * 0.006; camH.pitch = Math.max(0.12, Math.min(1.32, camH.pitch + dy * 0.005));
      velYaw = -dx * 0.006;
    }
  }
  function zoomBy(f) {
    if (state.mode === 'studio') camS.zoom = Math.max(0.45, Math.min(2.8, camS.zoom * f));
    else camH.zoom = Math.max(0.32, Math.min(3.0, camH.zoom * f));
    invalidate();
  }
  function onDown(e) {
    if (e.target.closest && e.target.closest('button')) return;
    stage.setPointerCapture && stage.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    downT = performance.now(); moved = 0;
    if (pointers.size === 1) { drag = { x: e.clientX, y: e.clientY }; velYaw = 0; }
    else if (pointers.size === 2) {
      const p = Array.from(pointers.values()); pinch = { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), zoom: state.mode === 'studio' ? camS.zoom : camH.zoom }; drag = null;
    }
    e.preventDefault();
  }
  function onMove(e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2 && pinch) {
      const p = Array.from(pointers.values()); const d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1;
      const z = pinch.zoom * pinch.d / d;
      if (state.mode === 'studio') camS.zoom = Math.max(0.45, Math.min(2.8, z)); else camH.zoom = Math.max(0.32, Math.min(3.0, z));
      moved = 99; invalidate(); e.preventDefault(); return;
    }
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      applyDrag(dx, dy); invalidate(); e.preventDefault();
    }
  }
  function onUp(e) {
    if (!pointers.has(e.pointerId)) return;
    const last = { x: e.clientX, y: e.clientY };
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (pointers.size === 1) { const p = Array.from(pointers.values())[0]; drag = { x: p.x, y: p.y }; }
    const wasTap = drag && moved < 8 && performance.now() - downT < 420;
    if (pointers.size === 0) {
      drag = null;
      if (wasTap && state.mode === 'showroom') tryPick(last.x, last.y);
    }
  }
  stage.addEventListener('pointerdown', onDown);
  stage.addEventListener('pointermove', onMove);
  stage.addEventListener('pointerup', onUp);
  stage.addEventListener('pointercancel', onUp);
  stage.addEventListener('wheel', (e) => { e.preventDefault(); zoomBy(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
  stage.addEventListener('dblclick', (e) => { if (e.target === canvas) zoomBy(1.35); });

  /* ---------------- 필터 · 목록 ---------------- */
  function match(it, q) {
    if (!q) return true;
    const hay = [it.name, it.sub, CATS.find(c => c.id === it.cat).label, (it.note || []).join(' '), (it.specs || []).map(s => s[0] + ' ' + s[1]).join(' '), (it.badges || []).map(b => b.t).join(' '), it.memo || '', it.modelNote || ''].join(' ').toLowerCase();
    return q.toLowerCase().split(/\s+/).filter(Boolean).every(w => hay.indexOf(w) >= 0);
  }
  function applyFilters() {
    state.list = items.filter(it => (state.filter === 'all' || it.cat === state.filter) && match(it, state.q.trim()));
    if (!state.list.some(it => it.id === state.currentId) && state.list.length) select(state.list[0].id, { keepFilter: true });
    renderChips(); renderList(); updateHud();
    if (state.mode === 'showroom' && state.q.trim()) setMode('studio');
    invalidate();
  }
  function renderChips() {
    const counts = DATA.counts;
    let html = `<button class="chip ${state.filter === 'all' ? 'on' : ''}" data-cat="all"><i style="background:linear-gradient(90deg,#4fa8ff,#ff8154,#42d6a4)"></i>전체 <b>${DATA.total}</b></button>`;
    for (const c of CATS) html += `<button class="chip ${state.filter === c.id ? 'on' : ''}" data-cat="${c.id}" style="--c:${CAT_COL[c.id]}"><i style="background:${CAT_COL[c.id]}"></i>${esc(c.label)} <b>${counts[c.id]}</b></button>`;
    $('#cats').innerHTML = html;
    $('#cats').querySelectorAll('.chip').forEach(b => b.onclick = () => setFilter(b.dataset.cat));
  }
  function renderList() {
    const listEl = $('#list');
    $('#listCount').textContent = state.list.length + ' / ' + items.length + '종';
    if (!state.list.length) { listEl.innerHTML = '<div class="empty">검색 결과가 없습니다.<br>다른 말로 찾아보세요.</div>'; return; }
    let html = '', lastCat = null;
    state.list.forEach(it => {
      if (it.cat !== lastCat) { lastCat = it.cat; if (state.filter === 'all') html += `<div class="listCat">${esc(CATS.find(c => c.id === it.cat).label)} · ${DATA.counts[it.cat]}종</div>`; }
      const idx = items.indexOf(it) + 1;
      const danger = (it.badges || []).some(b => b.k === 'danger'), warn = (it.badges || []).some(b => b.k === 'warn' || b.k === 'hot');
      html += `<button class="li ${it.id === state.currentId ? 'on' : ''}" data-id="${it.id}">
        <span class="num">${String(idx).padStart(2, '0')}</span><span class="bar" style="background:${CAT_COL[it.cat]}"></span>
        <span class="tx"><span class="nm">${esc(it.name)}</span><span class="sb">${esc(it.sub)}</span></span>
        ${danger ? '<span class="warn red">주의</span>' : (warn ? '<span class="warn">확인</span>' : '')}</button>`;
    });
    listEl.innerHTML = html;
    listEl.querySelectorAll('.li').forEach(b => b.onclick = () => select(b.dataset.id));
  }
  function renderBadges(it) {
    const arr = (it.badges || []).slice();
    return arr.map(b => `<span class="badge ${esc(b.k || 'info')}">${esc(b.t)}</span>`).join('');
  }
  function noteHtml(it) {
    if (!it.note || !it.note.length) return `<div class="noneNote">포스트잇 라벨 없음 — 진열 상태와 외관으로만 구분되는 물품입니다.</div>`;
    const lines = it.note.map(l => `<span class="${/판독 불가/.test(l) ? 'bad' : ''}">${esc(l)}</span>`).join('\n');
    return `<div class="noteLines">${lines}</div>`;
  }
  function updateHud() {
    const it = byId.get(state.currentId); if (!it) return;
    const cat = CATS.find(c => c.id === it.cat);
    $('#tagName').textContent = it.name; $('#tagSub').textContent = it.sub;
    const idx = state.list.findIndex(x => x.id === it.id);
    $('#counter').innerHTML = idx >= 0 ? `<b>${idx + 1}</b> / ${state.list.length}` : `${items.indexOf(it) + 1} / ${items.length}`;
    document.title = it.name + ' · 중고매장 3D 카탈로그';
  }

  /* ---------------- 선택 · 시트 ---------------- */
  function select(id, opts) {
    const it = byId.get(id); if (!it) return;
    state.currentId = id;
    if (state.mode === 'studio') {
      R.buildStudio(id);
      camS.zoom = 1; camS.pitch = DEFAULT_PITCH;
      if (!opts || !opts.keepYaw) camS.yaw = DEFAULT_YAW;
      renderSheet(it);
    }
    renderList(); updateHud();
    if (state.mode === 'showroom') {
      state.selectedShowId = id; updatePickCard();
    }
    invalidate();
  }
  function renderSheet(it) {
    const cat = CATS.find(c => c.id === it.cat);
    const specs = (it.specs || []).map(s => `<tr><th>${esc(s[0])}</th><td>${esc(s[1])}</td></tr>`).join('');
    const photos = (it.photos || []).map(n => '#' + n).join(' · ');
    $('#sheet').innerHTML = `
      <div class="shHead">
        <div class="ttl">
          <div class="crumbs"><i style="background:${CAT_COL[it.cat]}"></i>${esc(cat.label)} <span>·</span> <span>사진 ${esc(photos || '—')}</span></div>
          <h2>${esc(it.name)}</h2>
          <p class="sub2">${esc(it.sub)}</p>
        </div>
        <div class="badges">${renderBadges(it)}</div>
      </div>
      <div class="shCols">
        <div class="box noteBox"><h3>원본 포스트잇 문구</h3>${noteHtml(it)}${it.memo ? `<p class="memo">${esc(it.memo)}</p>` : ''}</div>
        <div class="box"><h3>사양표 (포스트잇 판독)</h3><table class="spec">${specs}</table></div>
        <div class="box"><h3>3D 모델</h3><p class="mnote">${esc(it.modelNote || '')}</p>
          <p class="meta">사진 번호 ${esc(photos || '—')} · ${it.labeled ? '포스트잇 라벨 있음' : '포스트잇 라벨 없음(진열 물품)'} · 사진 원본 0장</p></div>
      </div>
      <div class="shFoot">
        <button class="pri" id="btnShowroomHere">통합 쇼룸에서 이 물품 보기</button>
        <button id="btnPrev2">← 이전 품목</button><button id="btnNext2">다음 품목 →</button>
      </div>`;
    $('#btnShowroomHere').onclick = () => { state.focusCat = it.cat; setMode('showroom', { focus: it.cat }); state.selectedShowId = it.id; updatePickCard(); invalidate(); };
    $('#btnPrev2').onclick = () => step(-1); $('#btnNext2').onclick = () => step(1);
  }
  function step(d) {
    if (!state.list.length) return;
    const i = state.list.findIndex(x => x.id === state.currentId);
    const n = (i + d + state.list.length) % state.list.length;
    select(state.list[n].id);
  }

  /* ---------------- 모드 전환 ---------------- */
  function setMode(m, opts) {
    if (state.mode === m && !opts) return;
    state.mode = m;
    document.body.dataset.mode = m;
    $('#mStudio').classList.toggle('on', m === 'studio'); $('#mShow').classList.toggle('on', m === 'showroom');
    $('#mStudio').setAttribute('aria-selected', m === 'studio'); $('#mShow').setAttribute('aria-selected', m === 'showroom');
    const sz = R.size();
    if (m === 'showroom') {
      R.setMode('showroom');
      const fc = opts && opts.focus ? opts.focus : (state.filter !== 'all' ? state.filter : 'all');
      state.focusCat = fc; R.focusCat = fc;
      R.showFit(fc, sz.aspect);
      state.selectedShowId = (state.filter === 'all' || fc === byId.get(state.currentId).cat) ? state.currentId : null;
      $('#prevBtn').classList.add('hide'); $('#nextBtn').classList.add('hide'); $('#autoBtn').classList.add('hide');
      $('#hint').textContent = '물품을 탭해 선택 · 드래그 회전 · 휠/핀치 확대';
      $('#sheet').style.display = 'none';
      updatePickCard();
    } else {
      R.setMode('studio');
      $('#prevBtn').classList.remove('hide'); $('#nextBtn').classList.remove('hide'); $('#autoBtn').classList.remove('hide');
      $('#hint').textContent = '드래그로 360° 회전 · 휠/핀치로 확대';
      $('#pickCard').hidden = true;
      $('#sheet').style.display = '';
      select(state.currentId, { keepYaw: false });
    }
    updateHud(); invalidate();
  }
  function updatePickCard() {
    R.selectedShowId = state.selectedShowId || null;
    const it = state.selectedShowId ? byId.get(state.selectedShowId) : null;
    const card = $('#pickCard');
    if (state.mode !== 'showroom' || !it) { card.hidden = true; return; }
    card.hidden = false;
    $('#pcDot').style.background = CAT_COL[it.cat];
    $('#pcName').textContent = it.name; $('#pcSub').textContent = it.sub;
    updateHud();
  }
  function tryPick(px, py) {
    const id = R.pick(px, py);
    if (!id) { state.selectedShowId = null; updatePickCard(); invalidate(); return; }
    state.currentId = id; state.selectedShowId = id;
    renderList(); updatePickCard(); invalidate();
  }
  function setFilter(cat) {
    state.filter = cat;
    if (state.mode === 'showroom') {
      state.focusCat = cat; R.focusCat = cat; R.showFit(cat, R.size().aspect);
      state.selectedShowId = null; updatePickCard();
    }
    applyFilters();
    if (state.mode === 'showroom') { drawOnly(); }
  }
  function drawOnly() { invalidate(); }

  /* ---------------- 버튼 ---------------- */
  $('#mStudio').onclick = () => setMode('studio');
  $('#mShow').onclick = () => setMode('showroom');
  $('#prevBtn').onclick = () => step(-1); $('#nextBtn').onclick = () => step(1);
  $('#autoBtn').onclick = () => { camS.auto = !camS.auto; $('#autoBtn').classList.toggle('on', camS.auto); invalidate(); };
  $('#zoomIn').onclick = () => zoomBy(0.84); $('#zoomOut').onclick = () => zoomBy(1.19);
  $('#resetBtn').onclick = () => {
    if (state.mode === 'studio') { camS.zoom = 1; camS.yaw = DEFAULT_YAW; camS.pitch = DEFAULT_PITCH; }
    else { R.showFit(state.focusCat, R.size().aspect); }
    invalidate();
  };
  $('#pcGo').onclick = () => { const id = state.currentId; setMode('studio'); select(id); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  $('#fsBtn').onclick = () => { stage.classList.toggle('fs'); $('#fsBtn').textContent = stage.classList.contains('fs') ? '⤡ 닫기' : '⤢ 크게'; setTimeout(() => { R.size(); invalidate(); }, 30); };
  $('#q').addEventListener('input', (e) => { state.q = e.target.value; applyFilters(); });
  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1);
  });
  let rzT = null;
  window.addEventListener('resize', () => {
    clearTimeout(rzT);
    rzT = setTimeout(() => {
      R.size();
      if (state.mode === 'showroom') { const y = camH.yaw, p = camH.pitch; R.showFit(state.focusCat, R.size().aspect); camH.yaw = y; camH.pitch = p; }
      invalidate();
    }, 120);
  });

  /* ---------------- 시작 ---------------- */
  renderChips(); renderList();
  R.buildStudio(state.currentId);
  renderSheet(byId.get(state.currentId)); updateHud();
  invalidate();

  // 테스트·검수용 핸들 (UI 없는 환경에서도 조작 가능)
  window.ShopApp = {
    state, select, setMode, setFilter, step, zoomBy, renderer: R,
    setYawPitch(y, p) { if (state.mode === 'studio') { camS.yaw = y; camS.pitch = p; camS.auto = false; } else { camH.yaw = y; camH.pitch = p; } invalidate(); },
    showFit(cat) { state.focusCat = cat; R.focusCat = cat; R.showFit(cat, R.size().aspect); invalidate(); },
    pickAt(px, py) { tryPick(px, py); }, render() { R.render(); }
  };
})();
