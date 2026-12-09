/* =========================================================================
   부트 · 라우팅 · 전역 바인딩
   ========================================================================= */
window.IntApp = {
  store, data: { BASE, PRO, RAW, EXTRA, DECKS, ALLCARDS, ALLQUIZ },
  features: FEATURES, GCOL, ORDER, stats,
  openCell: (d, p) => { switchView('matrix'); setTimeout(() => openCell(d, p), 60); },
  openFlash, openQuiz, openRaw, openApp, openCompare, openCheat, openPlanner, openEssay, openMemo, openProgress, openBookmarks,
  toast, switchView
};

/* ---- 해시 딥링크 ---- */
function applyHash() {
  const h = location.hash.replace(/^#\/?/, '');
  if (!h) return false;
  const parts = h.split('/').map(decodeURIComponent);
  const k = parts[0];
  if (k === 'c' && /^\d{4}-\d{2}-\d{2}$/.test(parts[1] || '')) {
    switchView('matrix'); openCell(parts[1], +parts[2] || 1); return true;
  }
  if (k === 'f' && BYID[parts[1]]) { const c = BYID[parts[1]]; openFlash(c.subj, c.id); return true; }
  if (k === 'r' && TR[parts[1]]) { openRaw(parts[1]); return true; }
  if (k === 'a' && AP[parts[1]]) { openApp(parts[1]); return true; }
  if (k === 'q' && parts[1]) { switchView('search'); $('#searchInput').value = parts[1]; doSearch(); return true; }
  if (k === 's' && parts[1]) {
    switchView('subject'); const el = $('#subj-' + parts[1]);
    if (el) setTimeout(() => el.scrollIntoView({ block: 'start' }), 80);
    return true;
  }
  return false;
}
window.addEventListener('hashchange', () => { closeSheet(); applyHash(); });

/* ---- 전역 바인딩 ---- */
function bindGlobal() {
  $('#themeBtn').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    toast(next === 'dark' ? '다크 그라데이션 테마' : '고대비 라이트 테마');
  });
  $('#tabs').addEventListener('click', e => { const b = e.target.closest('.tab'); if (b) switchView(b.dataset.v); });
  $('#ovX').addEventListener('click', closeOverlay);
  document.addEventListener('click', e => {
    if (e.target.closest('[data-ov-close]')) closeOverlay();
  });
  $('#shx').addEventListener('click', closeSheet);
  $('#bd').addEventListener('click', closeSheet);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if ($('#overlay').classList.contains('on')) closeOverlay(); else closeSheet(); }
  });
  $('#importFile').addEventListener('change', e => {
    const f = e.target.files && e.target.files[0];
    if (f) importState(f);
    e.target.value = '';
  });
  bindSearch();
}

function headerMeta() {
  const d = examLeft();
  const el = $('#dday');
  if (el) { el.textContent = examStatus(); if ((d >= 0 && d <= 7) || /일차/.test(el.textContent)) el.classList.add('hot'); }
  const dates = new Set(BASE.records.map(r => r.d));
  const c = $('#cnt'); if (c) c.textContent = '기록 ' + BASE.records.length + '건 · ' + dates.size + '일 · 원문 ' + TRS.length + '교시';
}

/* ---- 전체 렌더 ---- */
function renderAll() {
  renderHome(); buildChips(); renderWeeks(); renderSubjects(); renderExam(); renderInfo();
}
function boot() {
  headerMeta();
  renderAll();
  bindGlobal();
  refreshProgress();
  applyHash();
  if (T.running) toast('진행 중이던 집중 타이머가 이어집니다');
  console.log('[통합PRO] ready · cards', STATS.cards, 'quiz', STATS.quiz, 'raw', TRS.length, 'apps', APPS.length);
}
boot();
