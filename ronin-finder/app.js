/* RONIN FINDER — DJI 로닌 전국 최저가 35건 (2026-12-27 KST) */
(function () {
  'use strict';

  var DATA = window.RONIN_DATA;
  if (!DATA || !DATA.listings) return;

  var LIST = DATA.listings;
  var META = DATA.meta;
  var BY_ID = {};
  LIST.forEach(function (x) { BY_ID[x.id] = x; });

  var FAV_KEY = 'roninFinder.favs.v1';
  var SORT_LABEL = { price_asc: '낮은 가격순', price_desc: '높은 가격순', recommend: '추천순' };
  var TAB_LABEL = { all: '전체', normal: '정상 작동', faulty: '고장·하자', top3: '추천 TOP 3' };

  var ICON = {
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.4 5.4 0 0 0-7.6 0L12 5.8l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6l1.2 1.2L12 21l7.6-7.6 1.2-1.2a5.4 5.4 0 0 0 0-7.6z"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z"/><circle cx="12" cy="10" r="2.4"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.4-3 8.2-7 10-4-1.8-7-5.6-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/></svg>'
  };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function won(n) { return Number(n).toLocaleString('ko-KR'); }
  function condClass(c) { return c === '정상 작동' ? 'ok' : c === '경미 하자' ? 'warn' : 'bad'; }

  /* ── DOM ── */
  var statsEl = $('#stats');
  var lowestEl = $('#lowest');
  var pickRowEl = $('#pickRow');
  var honorableEl = $('#honorable');
  var picksMoreEl = $('#picksMore');
  var tabsEl = $('#tabs');
  var chipsEl = $('#chips');
  var qInput = $('#q');
  var sortSel = $('#sort');
  var fSafe = $('#fSafe');
  var fPhoto = $('#fPhoto');
  var fFav = $('#fFav');
  var favNEl = $('#favN');
  var countEl = $('#count');
  var resetBtn = $('#reset');
  var listEl = $('#list');
  var emptyEl = $('#empty');
  var emptyReset = $('#emptyReset');
  var tableBody = $('#marketTable tbody');
  var modalEl = $('#modal');
  var sheetEl = $('#sheet');
  var mBody = $('#mBody');
  var mFoot = $('#mFoot');
  var mClose = $('#mClose');
  var lightboxEl = $('#lightbox');
  var lbImg = $('#lbImg');
  var lbCap = $('#lbCap');
  var toastEl = $('#toast');

  /* ── State ── */
  var state = { tab: 'all', model: 'all', safe: false, photo: false, favOnly: false, q: '', sort: 'price_asc' };
  var favs = loadFavs();
  var lastFocus = null;
  var currentId = null;
  var toastTimer = 0;

  function loadFavs() {
    try {
      var arr = JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
      var set = new Set();
      if (Array.isArray(arr)) arr.forEach(function (id) { if (BY_ID[id]) set.add(id); });
      return set;
    } catch (e) { return new Set(); }
  }
  function saveFavs() {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(Array.from(favs))); } catch (e) {}
  }

  /* ── Hero ── */
  function renderStats() {
    statsEl.innerHTML =
      '<div class="stat total"><span>총 매물</span><b>' + META.total + '<small>건</small></b></div>' +
      '<div class="stat ok"><span>정상 작동</span><b>' + META.normal + '<small>건</small></b></div>' +
      '<div class="stat bad"><span>고장·하자</span><b>' + META.faulty + '<small>건</small></b></div>';
    var cAll = $('[data-count="all"]'), cNormal = $('[data-count="normal"]'), cFaulty = $('[data-count="faulty"]');
    if (cAll) cAll.textContent = META.total;
    if (cNormal) cNormal.textContent = META.normal;
    if (cFaulty) cFaulty.textContent = META.faulty;
  }

  function renderLowest() {
    lowestEl.innerHTML = META.lowest.map(function (l) {
      var x = BY_ID[l.id];
      return '<button type="button" class="pill" data-open="' + esc(l.id) + '" title="' + esc(x ? x.title : '') + '">' + esc(l.label) + '</button>';
    }).join('');
  }

  /* ── 추천 TOP 3 ── */
  function renderPicks() {
    pickRowEl.innerHTML = DATA.picks.map(function (p, i) {
      var x = BY_ID[p.id];
      if (!x) return '';
      return '<button type="button" class="pick r' + p.rank + '" data-open="' + esc(x.id) + '" aria-label="추천 ' + p.rank + '위 ' + esc(x.model) + ' ' + won(x.price) + '원 상세 보기">' +
        '<span class="rthumb"><span class="rank">TOP ' + p.rank + '</span><img src="' + esc(x.photo) + '" alt="' + esc(x.title) + '"' + (i === 0 ? '' : ' loading="lazy"') + ' decoding="async"></span>' +
        '<span class="rbody">' +
          '<span class="rmodel">' + esc(x.model) + ' · ' + esc(x.platform) + '</span>' +
          '<span class="rtitle">' + esc(x.title) + '</span>' +
          '<span class="rprice">' + won(x.price) + '<small>원</small></span>' +
          '<span class="rwhy">' + esc(p.short) + ' · ' + esc(x.region) + '</span>' +
        '</span>' +
      '</button>';
    }).join('');
    honorableEl.innerHTML = META.honorable.map(function (h) {
      var x = BY_ID[h.id];
      if (!x) return '';
      return '<span>' + esc(h.label) + ' <button type="button" data-open="' + esc(x.id) + '">' + esc(x.model) + ' ' + won(x.price) + '원</button></span>';
    }).join('<span aria-hidden="true">·</span>');
  }

  /* ── Toolbar ── */
  function renderChips() {
    var html = '<button type="button" class="chip is-on" data-model="all">전체 <i>' + META.total + '</i></button>';
    html += DATA.models.map(function (m) {
      return '<button type="button" class="chip" data-model="' + esc(m.key) + '">' + esc(m.label) + ' <i>' + m.count + '</i></button>';
    }).join('');
    chipsEl.innerHTML = html;
  }

  /* ── Market table ── */
  function renderMarket() {
    tableBody.innerHTML = DATA.market.map(function (m) {
      return '<tr>' +
        '<td>' + esc(m.model) + (m.note ? '<span class="mnote">' + esc(m.note) + '</span>' : '') + '</td>' +
        '<td>' + m.count + '</td>' +
        '<td>' + won(m.min) + '</td>' +
        '<td' + (m.normalMin == null ? ' class="dim"' : '') + '>' + (m.normalMin == null ? '—' : won(m.normalMin)) + '</td>' +
        '<td>' + won(m.avg) + '</td>' +
      '</tr>';
    }).join('');
  }

  /* ── List ── */
  function cardHTML(x) {
    var cCls = condClass(x.condition);
    var fav = favs.has(x.id);
    var cautions = x.cautions.filter(function (c) { return c[0] !== 'good'; });
    var shown = cautions.slice(0, 2);
    var more = cautions.length - shown.length;
    var flags = '';
    if (shown.length || more > 0) {
      flags = '<div class="flags">' + shown.map(function (c) {
        return '<span class="flag f-' + c[0] + '">' + esc(c[1]) + '</span>';
      }).join('') + (more > 0 ? '<span class="flag f-more">+' + more + '</span>' : '') + '</div>';
    }
    return '<article class="card' + (x.group === 2 ? ' is-faulty' : '') + (fav ? ' is-fav' : '') + '" data-id="' + esc(x.id) + '" tabindex="0" role="button" aria-haspopup="dialog" aria-label="' + esc(x.model) + ' ' + won(x.price) + '원, ' + esc(x.title) + ' — 상세 보기">' +
      '<div class="thumb">' +
        (x.pick ? '<span class="badge-rank r' + x.pick + '">TOP ' + x.pick + '</span>' : '') +
        '<img src="' + esc(x.photo) + '" alt="' + esc(x.title) + '" loading="lazy" decoding="async">' +
      '</div>' +
      '<div class="body">' +
        '<div class="top">' +
          '<span class="price">' + won(x.price) + '<small>원</small></span>' +
          '<button type="button" class="fav" data-fav="' + esc(x.id) + '" aria-pressed="' + fav + '" aria-label="' + esc(x.title) + ' 관심 표시">' + ICON.heart + '</button>' +
        '</div>' +
        '<p class="title">' + esc(x.title) + '</p>' +
        '<div class="tags">' +
          '<span class="bdg bdg-model">' + esc(x.model) + '</span>' +
          '<span class="bdg bdg-' + cCls + '">' + esc(x.condition) + '</span>' +
          '<span class="bdg bdg-plat">' + esc(x.platform) + '</span>' +
        '</div>' +
        '<p class="meta"><span class="reg">' + ICON.pin + esc(x.region) + '</span><span class="sep">·</span><span class="safe">' + ICON.shield + esc(x.safePayShort) + '</span></p>' +
        '<p class="summary"><b>구성</b>' + esc(x.components) + '</p>' +
        flags +
        '<div class="foot">' +
          '<span class="posted">' + esc(x.postedAt) + '</span>' +
          '<a class="src" href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">원문 보기 ↗</a>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  var SORTERS = {
    price_asc: function (a, b) { return a.price - b.price || b.score - a.score; },
    price_desc: function (a, b) { return b.price - a.price || b.score - a.score; },
    recommend: function (a, b) {
      if (a.pick && b.pick) return a.pick - b.pick;
      if (a.pick) return -1;
      if (b.pick) return 1;
      return b.score - a.score || a.price - b.price;
    }
  };

  function haystack(x) {
    if (!x._hay) x._hay = (x.title + ' ' + x.region + ' ' + x.seller + ' ' + x.model + ' ' + x.family + ' ' + x.platform + ' ' + x.condition + ' ' + x.components + ' ' + x.statusNote + ' ' + x.id).toLowerCase();
    return x._hay;
  }

  function filtered() {
    var tokens = state.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    var out = LIST.filter(function (x) {
      if (state.tab === 'normal' && x.group !== 1) return false;
      if (state.tab === 'faulty' && x.group !== 2) return false;
      if (state.tab === 'top3' && !x.pick) return false;
      if (state.model !== 'all' && x.family !== state.model) return false;
      if (state.safe && !x.safePay) return false;
      if (state.photo && !x.photo) return false;
      if (state.favOnly && !favs.has(x.id)) return false;
      if (tokens.length) {
        var h = haystack(x);
        for (var i = 0; i < tokens.length; i++) { if (h.indexOf(tokens[i]) === -1) return false; }
      }
      return true;
    });
    out.sort(SORTERS[state.sort] || SORTERS.price_asc);
    return out;
  }

  function apply() {
    var out = filtered();
    if (out.length) {
      emptyEl.hidden = true;
      listEl.innerHTML = out.map(cardHTML).join('');
    } else {
      listEl.innerHTML = '';
      emptyEl.hidden = false;
    }
    var parts = [TAB_LABEL[state.tab]];
    if (state.model !== 'all') parts.push(state.model);
    if (state.safe) parts.push('안전결제');
    if (state.photo) parts.push('사진 있음');
    if (state.favOnly) parts.push('관심만');
    if (state.q.trim()) parts.push('“' + state.q.trim() + '”');
    countEl.innerHTML = '<b>' + out.length + '</b>건<span class="sep">·</span>' + esc(SORT_LABEL[state.sort]) +
      (parts.length > 1 ? '<span class="sep">·</span>' + esc(parts.join(' · ')) : '');
    var isDefault = state.tab === 'all' && state.model === 'all' && !state.safe && !state.photo && !state.favOnly && !state.q.trim() && state.sort === 'price_asc';
    resetBtn.hidden = isDefault;
  }

  function setToggle(btn, on) { btn.setAttribute('aria-pressed', String(on)); }

  function resetAll() {
    state.tab = 'all'; state.model = 'all'; state.safe = false; state.photo = false; state.favOnly = false; state.q = ''; state.sort = 'price_asc';
    qInput.value = '';
    sortSel.value = 'price_asc';
    setToggle(fSafe, false); setToggle(fPhoto, false); setToggle(fFav, false);
    $$('.tab', tabsEl).forEach(function (t) {
      var on = t.getAttribute('data-tab') === 'all';
      t.classList.toggle('is-on', on);
      t.setAttribute('aria-selected', String(on));
    });
    $$('.chip', chipsEl).forEach(function (c) { c.classList.toggle('is-on', c.getAttribute('data-model') === 'all'); });
    apply();
  }

  function selectTab(tab) {
    state.tab = tab;
    $$('.tab', tabsEl).forEach(function (t) {
      var on = t.getAttribute('data-tab') === tab;
      t.classList.toggle('is-on', on);
      t.setAttribute('aria-selected', String(on));
    });
    apply();
  }

  /* ── Favorites ── */
  function toggleFav(id) {
    var on = !favs.has(id);
    if (on) favs.add(id); else favs.delete(id);
    saveFavs();
    $$('[data-fav]').forEach(function (b) {
      if (b.getAttribute('data-fav') !== id) return;
      b.setAttribute('aria-pressed', String(on));
      if (b.classList.contains('fav')) {
        var card = b.closest('.card');
        if (card) card.classList.toggle('is-fav', on);
      }
    });
    if (favNEl) favNEl.textContent = String(favs.size);
    if (state.favOnly) apply();
    toast(on ? '관심 목록에 담았어요' : '관심 목록에서 뺐어요');
  }

  /* ── Clipboard ── */
  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.left = '-9999px'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus(); ta.select();
    try { ta.setSelectionRange(0, text.length); } catch (e) {}
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function handleCopy(btn) {
    var x = BY_ID[currentId];
    if (!x) return;
    copyText(x.question).then(function (ok) {
      if (!ok) { toast('복사하지 못했어요 — 질문을 길게 눌러 직접 복사해 주세요'); return; }
      toast('구매 전 질문을 복사했어요');
      if (btn.classList.contains('q-copy')) {
        var orig = btn.textContent;
        btn.textContent = '복사됨 ✓';
        setTimeout(function () { if (btn.isConnected) btn.textContent = orig; }, 1600);
      } else {
        btn.classList.add('is-done');
        var o2 = btn.getAttribute('data-label') || btn.textContent;
        btn.setAttribute('data-label', o2);
        btn.textContent = '복사됨 ✓';
        setTimeout(function () { if (btn.isConnected) { btn.textContent = o2; btn.classList.remove('is-done'); } }, 1600);
      }
    });
  }

  /* ── Toast ── */
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 1900);
  }

  /* ── Modal ── */
  function renderModal(x) {
    var fav = favs.has(x.id);
    var cCls = condClass(x.condition);
    var cCounts = [];
    if (x.views != null) cCounts.push('조회 ' + won(x.views));
    if (x.favorites != null) cCounts.push('관심 ' + x.favorites);
    if (x.chats != null) cCounts.push('채팅 ' + x.chats);

    var facts =
      '<div class="fact"><span>판매자</span><b>' + esc(x.sellerName) + (x.sellerMeta ? ' <span class="fmeta">' + esc(x.sellerMeta) + '</span>' : '') + '</b></div>' +
      '<div class="fact"><span>지역</span><b>' + esc(x.region) + '</b></div>' +
      '<div class="fact"><span>플랫폼 · 게시</span><b>' + esc(x.platform) + ' · ' + esc(x.postedAt) + '</b></div>' +
      '<div class="fact"><span>결제</span><b>' + esc(x.safePay) + '</b></div>' +
      '<div class="fact"><span>조회 · 관심 · 채팅</span><b>' + esc(cCounts.join(' · ') || '표기 없음') + '</b></div>' +
      '<div class="fact"><span>매물 번호</span><b>' + esc(x.id) + '</b></div>';

    var cautionHtml;
    if (x.cautions.length) {
      cautionHtml = '<ul class="m-list">' + x.cautions.map(function (c) {
        return '<li class="f-' + c[0] + '">' + esc(c[1]) + '</li>';
      }).join('') + '</ul>';
    } else {
      cautionHtml = '<p>표기된 주의사항은 없어요. 거래 전 정상 작동·구성품을 직접 확인하세요.</p>';
    }

    mBody.innerHTML =
      '<div class="m-photo" role="button" tabindex="0" aria-label="사진 크게 보기">' +
        '<img src="' + esc(x.photo) + '" alt="' + esc(x.title) + '">' +
        '<span class="zoom">⤢ 크게 보기</span>' +
      '</div>' +
      '<div class="m-tags">' +
        '<span class="bdg bdg-model">' + esc(x.model) + '</span>' +
        '<span class="bdg bdg-' + cCls + '">' + esc(x.condition) + '</span>' +
        '<span class="bdg bdg-plat">' + esc(x.platform) + '</span>' +
        '<span class="bdg bdg-safe">' + esc(x.safePayShort) + '</span>' +
        (x.pick ? '<span class="bdg bdg-gold">추천 TOP ' + x.pick + '</span>' : '') +
        (x.group === 2 ? '<span class="bdg bdg-bad">고장·하자 그룹</span>' : '') +
      '</div>' +
      '<div class="m-price-row"><p class="m-price">' + won(x.price) + '<small>원</small></p><span class="m-id">' + esc(x.id) + '</span></div>' +
      '<h2 class="m-title" id="mTitle">' + esc(x.title) + '</h2>' +
      (x.pick ? '<div class="m-pick"><b>추천 TOP ' + x.pick + ' 선정 이유</b>' + esc(x.pickReason) + '</div>' : '') +
      '<div class="facts">' + facts + '</div>' +
      '<div class="m-sec"><h3>상태 메모</h3><p>' + esc(x.statusNote) + '</p></div>' +
      '<div class="m-sec"><h3>구성품</h3><p>' + esc(x.components) + '</p></div>' +
      '<div class="m-sec"><h3 class="warn-h">주의점 · 체크 포인트</h3>' + cautionHtml + '</div>' +
      (x.crossPost ? '<div class="m-cross"><b>이중게시 · 다른 플랫폼 동일 매물</b>' + esc(x.crossPost) + '</div>' : '') +
      '<div class="q-box">' +
        '<div class="q-head"><h3>구매 전 질문 · 복붙용</h3><button type="button" class="q-copy" data-copy>복사</button></div>' +
        '<pre class="q-text">' + esc(x.question) + '</pre>' +
      '</div>';

    mFoot.innerHTML =
      '<a class="btn btn-primary" href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">원문 보기 ↗</a>' +
      '<button type="button" class="btn btn-ghost" data-copy>질문 복사</button>' +
      '<button type="button" class="btn btn-fav" data-fav="' + esc(x.id) + '" aria-pressed="' + fav + '" aria-label="관심 표시" title="관심 표시">' + ICON.heart + '</button>';
  }

  function openModal(id) {
    var x = BY_ID[id];
    if (!x) return;
    currentId = id;
    if (modalEl.hidden) lastFocus = document.activeElement;
    renderModal(x);
    modalEl.hidden = false;
    document.documentElement.classList.add('modal-open');
    if (mBody) mBody.scrollTop = 0;
    mClose.focus({ preventScroll: true });
  }

  function closeModal() {
    if (modalEl.hidden) return;
    modalEl.hidden = true;
    if (lightboxEl.hidden) document.documentElement.classList.remove('modal-open');
    currentId = null;
    if (lastFocus && document.contains(lastFocus) && typeof lastFocus.focus === 'function') lastFocus.focus({ preventScroll: true });
    lastFocus = null;
  }

  /* ── Lightbox ── */
  function openLightbox(id) {
    var x = BY_ID[id];
    if (!x) return;
    lbImg.src = x.photo;
    lbImg.alt = x.title;
    lbCap.textContent = x.model + ' · ' + x.title + ' · ' + won(x.price) + '원 (' + x.platform + ')';
    lightboxEl.hidden = false;
  }
  function closeLightbox() {
    if (lightboxEl.hidden) return;
    lightboxEl.hidden = true;
    lbImg.removeAttribute('src');
    if (modalEl.hidden) document.documentElement.classList.remove('modal-open');
  }

  /* ── Events ── */
  tabsEl.addEventListener('click', function (e) {
    var t = e.target.closest('.tab');
    if (t) selectTab(t.getAttribute('data-tab'));
  });

  chipsEl.addEventListener('click', function (e) {
    var c = e.target.closest('.chip');
    if (!c) return;
    state.model = c.getAttribute('data-model');
    $$('.chip', chipsEl).forEach(function (el) { el.classList.toggle('is-on', el === c); });
    apply();
  });

  qInput.addEventListener('input', function () {
    state.q = qInput.value;
    apply();
  });

  sortSel.addEventListener('change', function () {
    state.sort = sortSel.value;
    apply();
  });

  fSafe.addEventListener('click', function () {
    state.safe = !state.safe;
    setToggle(fSafe, state.safe);
    apply();
  });
  fPhoto.addEventListener('click', function () {
    state.photo = !state.photo;
    setToggle(fPhoto, state.photo);
    apply();
  });
  fFav.addEventListener('click', function () {
    state.favOnly = !state.favOnly;
    setToggle(fFav, state.favOnly);
    apply();
  });

  resetBtn.addEventListener('click', resetAll);
  emptyReset.addEventListener('click', resetAll);

  picksMoreEl.addEventListener('click', function () {
    selectTab('top3');
    var top = listEl.getBoundingClientRect().top + window.pageYOffset - 190;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  });

  /* 추천 TOP 3 · 대표 최저가 · 차선 (문서 어디서든 data-open) */
  document.addEventListener('click', function (e) {
    var opener = e.target.closest('[data-open]');
    if (opener) {
      e.preventDefault();
      openModal(opener.getAttribute('data-open'));
    }
  });

  listEl.addEventListener('click', function (e) {
    var favBtn = e.target.closest('.fav');
    if (favBtn) {
      e.preventDefault();
      e.stopPropagation();
      toggleFav(favBtn.getAttribute('data-fav'));
      return;
    }
    if (e.target.closest('a.src')) return;
    var card = e.target.closest('.card');
    if (card) openModal(card.getAttribute('data-id'));
  });

  listEl.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (e.target.closest('a, button')) return;
    var card = e.target.closest('.card');
    if (card) {
      e.preventDefault();
      openModal(card.getAttribute('data-id'));
    }
  });

  modalEl.addEventListener('click', function (e) {
    if (e.target.closest('[data-close]') || e.target.closest('#mClose')) { closeModal(); return; }
    var copyBtn = e.target.closest('[data-copy]');
    if (copyBtn) { handleCopy(copyBtn); return; }
    var favBtn = e.target.closest('[data-fav]');
    if (favBtn) { toggleFav(favBtn.getAttribute('data-fav')); return; }
    if (e.target.closest('.m-photo')) { openLightbox(currentId); return; }
  });

  mBody.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('m-photo')) {
      e.preventDefault();
      openLightbox(currentId);
    }
  });

  modalEl.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    var f = $$('button, a[href], input, select, [tabindex]:not([tabindex="-1"])', sheetEl).filter(function (el) {
      return el.offsetParent !== null && !el.disabled;
    });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === sheetEl)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  lightboxEl.addEventListener('click', closeLightbox);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' || e.key === 'Esc') {
      if (!lightboxEl.hidden) { closeLightbox(); return; }
      if (!modalEl.hidden) closeModal();
      return;
    }
    if (e.key === '/' && modalEl.hidden && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName)) {
      e.preventDefault();
      qInput.focus();
    }
  });

  /* 이미지 로드 실패 표시 */
  document.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG') {
      t.classList.add('is-broken');
      var box = t.closest('.thumb, .rthumb, .m-photo');
      if (box) box.classList.add('noimg');
    }
  }, true);

  /* ── Init ── */
  renderStats();
  renderLowest();
  renderPicks();
  renderChips();
  renderMarket();
  favNEl.textContent = String(favs.size);
  apply();
})();
