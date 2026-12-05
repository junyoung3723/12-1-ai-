/* [pickle-letsgo] 2차고사 공부 앱 — 빌드 없음, GitHub Pages·file:// 모두 동작 */
(function () {
  'use strict';
  var SUBJ_ORDER = ['korean', 'physics', 'politics', 'english', 'life_science', 'math', 'common'];
  var SUBJ_SHORT = { korean: '독서와 작문', english: '영어Ⅱ', math: '미적분Ⅰ', physics: '물리학', life_science: '생명과학', politics: '정치', common: '공통' };
  var TYPE_LABEL = { image: '사진', study_app_html: '학습앱', notes_text: '필기·텍스트', analysis: '분석', document: '문서', metadata: '메타', transcript: '전사' };
  var DATA = null, ITEMS = [], curSubj = 'korean';

  /* ---------- 저장소(localStorage → 메모리 폴백) ---------- */
  var store = (function () {
    var mem = {}, ok = false, KEY = 'exam2-study-app-v1';
    try { var t = '__t'; localStorage.setItem(t, t); localStorage.removeItem(t); ok = true; } catch (e) { ok = false; }
    var state = { done: {}, wrong: {} };
    if (ok) { try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.done) state = s; } catch (e) {} }
    function save() { if (ok) { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { ok = false; } } else { mem = state; } }
    return {
      persistent: function () { return ok; },
      get: function (k, id) { return !!state[k][id]; },
      toggle: function (k, id) { if (state[k][id]) delete state[k][id]; else state[k][id] = 1; save(); },
      count: function (k) { return Object.keys(state[k]).length; },
      ids: function (k) { return Object.keys(state[k]); },
      reset: function () { state = { done: {}, wrong: {} }; save(); }
    };
  })();

  /* ---------- 유틸 ---------- */
  function $(s) { return document.querySelector(s); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function color(s) { return 'var(--' + (SUBJ_SHORT[s] ? s : 'common') + ')'; }
  function kstToday() {
    var now = new Date(Date.now() + 9 * 3600 * 1000); // KST
    return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  }
  function dday(iso) {
    var p = iso.split('-'); var d = Date.UTC(+p[0], +p[1] - 1, +p[2]);
    var n = Math.round((d - kstToday()) / 86400000);
    return n > 0 ? 'D-' + n : (n === 0 ? 'D-DAY' : '지남');
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- 렌더 시 중복 제거 (sha256 · id) ---------- */
  function dedupe(list) {
    var bySha = {}, byId = {}, out = [];
    list.forEach(function (it) {
      if (!it || !it.id) return;
      if (byId[it.id]) return;
      var key = it.sha256 || ('id:' + it.id);
      if (bySha[key]) return;
      if (it.sha256_original && bySha[it.sha256_original]) return;
      bySha[key] = 1; byId[it.id] = 1; if (it.sha256_original) bySha[it.sha256_original] = 1;
      out.push(it);
    });
    return out;
  }

  /* ---------- 일정 ---------- */
  function renderSchedule() {
    var v = $('#v-schedule'); v.innerHTML = '';
    var days = {};
    DATA.exam_schedule.forEach(function (s) { (days[s.date] = days[s.date] || []).push(s); });
    Object.keys(days).sort().forEach(function (d) {
      var box = el('div', 'day'); var first = days[d][0];
      var h = el('h2'); h.innerHTML = esc(d.slice(5).replace('-', '/') + '(' + first.dow + ')') + '<span class="dd">' + dday(d) + '</span>';
      box.appendChild(h);
      days[d].sort(function (a, b) { return a.period - b.period; }).forEach(function (s) {
        var row = el('div', 'slot');
        row.appendChild(el('div', 'per', s.period + '교시'));
        var mid = el('div');
        mid.innerHTML = '<span class="dot" style="background:' + color(s.subject) + '"></span><span class="subj">' + esc(s.name) + '</span> <span class="rng">' + esc(s.range) + '</span>' +
          (s.alt ? '<div class="alt">선택: ' + esc(s.alt.name) + ' (' + esc(s.alt.range) + ')' + (s.alt.name === '지구과학' || s.alt.name === '법과 사회' ? ' · 이 앱 자료는 ' + esc(s.name) + ' 위주' : '') + '</div>' : '');
        row.appendChild(mid);
        var go = el('button', 'go', '자료 ' + ITEMS.filter(function (i) { return i.subject === s.subject; }).length);
        go.onclick = function () { curSubj = s.subject; show('materials'); };
        row.appendChild(go);
        box.appendChild(row);
      });
      v.appendChild(box);
    });
    var note = el('p', 'muted', '일정·범위 출처: 학교 공지(2026학년도 2학기 2차시험 시험범위). 교시 시작 시각은 자료에 없어 표시하지 않습니다.');
    v.appendChild(note);
  }
  function renderDday() {
    var first = DATA.exam_schedule.map(function (s) { return s.date; }).sort()[0];
    var nxt = DATA.exam_schedule.filter(function (s) { return dday(s.date) !== '지남'; }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.period - b.period; })[0];
    $('#dday').innerHTML = '첫 시험 12/7(월) <b>' + dday(first) + '</b>' + (nxt ? ' · 다음: ' + esc(nxt.name) + ' <b>' + dday(nxt.date) + '</b>' : ' · 시험 종료');
  }

  /* ---------- 항목 카드 ---------- */
  function itemCard(it, snippet) {
    var li = el('li', 'item' + (store.get('done', it.id) ? ' isdone' : ''));
    li.style.setProperty('--c', color(it.subject));
    var t = el('div', 't', it.title); t.onclick = function () { openItem(it); }; li.appendChild(t);
    var m = el('div', 'meta');
    m.appendChild(el('span', 'badge', SUBJ_SHORT[it.subject] || it.subject));
    m.appendChild(el('span', 'badge', TYPE_LABEL[it.type] || it.type));
    if (it.date) m.appendChild(el('span', null, it.date));
    m.appendChild(el('span', null, (it.ext || '').toUpperCase()));
    if (it.scope_uncertain) m.appendChild(el('span', 'badge warn', '범위 불확실'));
    if (it.status === 'existing_in_repo') m.appendChild(el('span', 'badge repo', '저장소 기존 파일'));
    li.appendChild(m);
    if (it.scope_uncertain && it.notes && it.notes.length) {
      var n = it.notes.filter(function (x) { return /scope uncertain/.test(x); })[0];
      if (n) li.appendChild(el('div', 'snip', '⚠ ' + n));
    }
    if (snippet) { var sn = el('div', 'snip'); sn.innerHTML = snippet; li.appendChild(sn); }
    var a = el('div', 'acts');
    [['done', '✓ 공부함'], ['wrong', '✗ 오답']].forEach(function (p) {
      var b = el('button', p[0] + (store.get(p[0], it.id) ? ' on' : ''), p[1]);
      b.onclick = function () { store.toggle(p[0], it.id); refresh(); };
      a.appendChild(b);
    });
    var o = el('button', null, '열기'); o.onclick = function () { openItem(it); }; a.appendChild(o);
    li.appendChild(a);
    return li;
  }

  /* ---------- 자료 ---------- */
  function renderChips() {
    var c = $('#subjChips'); c.innerHTML = '';
    SUBJ_ORDER.forEach(function (s) {
      var n = ITEMS.filter(function (i) { return i.subject === s; }).length;
      var b = el('button', 'chip' + (s === curSubj ? ' on' : ''), SUBJ_SHORT[s] + ' ' + n);
      b.onclick = function () { curSubj = s; renderMaterials(); };
      c.appendChild(b);
    });
  }
  function renderMaterials() {
    renderChips();
    var tf = $('#typeFilter').value, hide = $('#hideDone').checked;
    var list = dedupe(ITEMS.filter(function (i) { return i.subject === curSubj && (!tf || i.type === tf) && !(hide && store.get('done', i.id)); }));
    list.sort(function (a, b) { return (a.date || '') < (b.date || '') ? 1 : -1; });
    var ul = $('#matList'); ul.innerHTML = '';
    if (!list.length) ul.appendChild(el('li', 'muted', '해당 자료가 없습니다.'));
    list.forEach(function (i) { ul.appendChild(itemCard(i)); });
  }

  /* ---------- 검색 ---------- */
  function renderSearch() {
    var q = $('#q').value.trim(); var ul = $('#qList'); ul.innerHTML = '';
    if (q.length < 1) { $('#qInfo').textContent = '자료 ' + ITEMS.length + '건의 제목·본문(텍스트 자료)에서 찾습니다.'; return; }
    var ql = q.toLowerCase();
    var res = dedupe(ITEMS.filter(function (i) { return (i.title + ' ' + (i.excerpt || '') + ' ' + (i.key_points || []).join(' ')).toLowerCase().indexOf(ql) >= 0; }));
    $('#qInfo').textContent = res.length + '건';
    res.slice(0, 80).forEach(function (i) {
      var sn = '', src = i.excerpt || '', k = src.toLowerCase().indexOf(ql);
      if (k >= 0) { var s = Math.max(0, k - 40); sn = esc(src.slice(s, k)) + '<mark>' + esc(src.substr(k, q.length)) + '</mark>' + esc(src.slice(k + q.length, k + q.length + 60)); }
      ul.appendChild(itemCard(i, sn));
    });
  }

  /* ---------- 체크·오답 ---------- */
  function renderCheck() {
    $('#storeInfo').textContent = store.persistent() ? '체크는 이 기기 브라우저(localStorage)에 저장됩니다.' : '이 브라우저에서는 저장소를 쓸 수 없어 체크가 이 화면을 닫으면 사라집니다(메모리 모드).';
    var box = $('#checkSummary'); box.innerHTML = '';
    SUBJ_ORDER.forEach(function (s) {
      var all = dedupe(ITEMS.filter(function (i) { return i.subject === s; }));
      var d = all.filter(function (i) { return store.get('done', i.id); }).length;
      var row = el('div', 'sumrow');
      row.appendChild(el('span', null, SUBJ_SHORT[s]));
      var bar = el('div', 'bar'); var fill = el('i'); fill.style.width = (all.length ? Math.round(d / all.length * 100) : 0) + '%'; fill.style.background = color(s); bar.appendChild(fill);
      row.appendChild(bar); row.appendChild(el('span', 'muted', d + '/' + all.length));
      box.appendChild(row);
    });
    var ul = $('#wrongList'); ul.innerHTML = '';
    var w = dedupe(ITEMS.filter(function (i) { return store.get('wrong', i.id); }));
    if (!w.length) ul.appendChild(el('li', 'muted', '아직 오답 표시한 자료가 없습니다. 자료 카드의 ✗ 오답 버튼을 누르세요.'));
    w.forEach(function (i) { ul.appendChild(itemCard(i)); });
  }

  /* ---------- 직전 30분 ---------- */
  var PRIORITY = { notes_text: 0, analysis: 1, document: 2, study_app_html: 3, metadata: 5, image: 4 };
  function renderCram() {
    var v = $('#v-cram'); v.innerHTML = '';
    v.appendChild(el('p', 'muted', '시험 직전 30분: 범위 → 오답 표시 → 핵심 정리 순서로 훑어보세요. 시험 날짜순으로 정렬됩니다.'));
    DATA.exam_schedule.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.period - b.period; }).forEach(function (s) {
      var card = el('div', 'cram'); card.style.setProperty('--c', color(s.subject));
      card.appendChild(el('h3', null, s.date.slice(5).replace('-', '/') + '(' + s.dow + ') ' + s.period + '교시 · ' + s.name + '  ' + dday(s.date)));
      card.appendChild(el('div', 'muted', '범위: ' + s.range + (s.alt ? ' / 선택 ' + s.alt.name + ' ' + s.alt.range : '')));
      var all = dedupe(ITEMS.filter(function (i) { return i.subject === s.subject; }));
      var wrong = all.filter(function (i) { return store.get('wrong', i.id); });
      if (wrong.length) {
        card.appendChild(el('div', 'sec', '내 오답 ' + wrong.length));
        var u1 = el('ul'); wrong.slice(0, 6).forEach(function (i) { var li = el('li'); var a = el('a', null, i.title); a.href = '#'; a.onclick = function (e) { e.preventDefault(); openItem(i); }; li.appendChild(a); u1.appendChild(li); }); card.appendChild(u1);
      }
      var pts = [], seen = {};
      all.filter(function (i) { return !i.scope_uncertain; }).sort(function (a, b) { return (PRIORITY[a.type] || 9) - (PRIORITY[b.type] || 9); }).forEach(function (i) {
        (i.key_points || []).forEach(function (p) { if (!seen[p] && pts.length < 8) { seen[p] = 1; pts.push({ p: p, it: i }); } });
      });
      if (pts.length) {
        card.appendChild(el('div', 'sec', '핵심 줄 (정리 자료에서 자동 추출)'));
        var u2 = el('ul'); pts.forEach(function (x) { var li = el('li'); var a = el('a', null, x.p); a.href = '#'; a.onclick = function (e) { e.preventDefault(); openItem(x.it); }; li.appendChild(a); u2.appendChild(li); }); card.appendChild(u2);
      }
      var top = all.filter(function (i) { return i.type === 'notes_text' || i.type === 'analysis' || i.type === 'study_app_html'; }).sort(function (a, b) { return (PRIORITY[a.type] || 9) - (PRIORITY[b.type] || 9); }).slice(0, 5);
      if (top.length) {
        card.appendChild(el('div', 'sec', '먼저 볼 자료'));
        var u3 = el('ul'); top.forEach(function (i) { var li = el('li'); var a = el('a', null, i.title + (i.scope_uncertain ? ' (범위 불확실)' : '')); a.href = '#'; a.onclick = function (e) { e.preventDefault(); openItem(i); }; li.appendChild(a); u3.appendChild(li); }); card.appendChild(u3);
      }
      if (!wrong.length && !pts.length && !top.length) card.appendChild(el('div', 'muted', '이 과목은 정리 텍스트가 적어 자료 탭에서 사진·문서를 보세요.'));
      v.appendChild(card);
    });
  }

  /* ---------- 뷰어 ---------- */
  function openItem(it) {
    var vb = $('#vBody'); vb.innerHTML = '';
    $('#vTitle').textContent = it.title; $('#vOpen').href = it.path;
    var e = (it.ext || '').toLowerCase();
    if (['jpg', 'jpeg', 'png', 'webp', 'gif'].indexOf(e) >= 0) {
      var img = el('img'); img.src = it.path; img.alt = it.title; img.loading = 'lazy'; vb.appendChild(img);
    } else if (e === 'html' || e === 'pdf') {
      var f = el('iframe'); f.src = it.path; f.title = it.title;
      if (e === 'html') f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups');
      vb.appendChild(f);
    } else if (['txt', 'md', 'csv', 'json'].indexOf(e) >= 0) {
      var pre = el('pre', null, '불러오는 중…'); vb.appendChild(pre);
      fetchText(it.path).then(function (t) { pre.textContent = t; }, function () { pre.textContent = (it.excerpt || '') + '\n\n(파일을 직접 열 수 없는 환경이라 앞부분만 보여 줍니다. “새 탭”을 누르세요.)'; });
    } else {
      vb.appendChild(el('pre', null, e.toUpperCase() + ' 문서는 브라우저에서 바로 볼 수 없습니다. 위의 “새 탭”으로 내려받아 여세요.'));
    }
    $('#viewer').hidden = false;
  }
  function fetchText(u) {
    if (window.fetch && location.protocol !== 'file:') return fetch(u).then(function (r) { if (!r.ok) throw 0; return r.text(); });
    return new Promise(function (res, rej) { try { var x = new XMLHttpRequest(); x.open('GET', u); x.onload = function () { (x.status === 200 || x.status === 0) && x.responseText ? res(x.responseText) : rej(); }; x.onerror = rej; x.send(); } catch (er) { rej(er); } });
  }

  /* ---------- 탭 ---------- */
  var current = 'schedule';
  function show(v) {
    current = v;
    document.querySelectorAll('.tabs button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-view') === v); });
    document.querySelectorAll('.view').forEach(function (s) { s.classList.toggle('on', s.id === 'v-' + v); });
    refresh(); window.scrollTo(0, 0);
  }
  function refresh() {
    if (current === 'schedule') renderSchedule();
    if (current === 'materials') renderMaterials();
    if (current === 'search') renderSearch();
    if (current === 'check') renderCheck();
    if (current === 'cram') renderCram();
  }

  function init(d) {
    DATA = d;
    ITEMS = dedupe((d.items || []).filter(function (i) { return i.status !== 'held_back'; }));
    $('#cnt').textContent = ITEMS.length + '건';
    renderDday(); setInterval(renderDday, 60000);
    document.querySelectorAll('.tabs button').forEach(function (b) { b.onclick = function () { show(b.getAttribute('data-view')); }; });
    $('#typeFilter').onchange = renderMaterials; $('#hideDone').onchange = renderMaterials;
    var tmr; $('#q').oninput = function () { clearTimeout(tmr); tmr = setTimeout(renderSearch, 150); };
    $('#vClose').onclick = function () { $('#viewer').hidden = true; $('#vBody').innerHTML = ''; };
    $('#resetMarks').onclick = function () { if (confirm('체크·오답 표시를 모두 지울까요?')) { store.reset(); refresh(); } };
    refresh();
  }

  function boot() {
    var fallback = function () { if (window.EXAM2_INDEX) init(window.EXAM2_INDEX); else document.querySelector('main').innerHTML = '<p>자료 목록(data/index.json)을 불러오지 못했습니다.</p>'; };
    if (window.fetch && location.protocol !== 'file:') {
      fetch('data/index.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(init, fallback);
    } else fallback();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
