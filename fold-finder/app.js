/* fold-finder app.js — 필터·정렬·검색·관심(localStorage)·상세 모달·질문 복사
   작성: 레츠고 (pickle-letsgo) · 외부 라이브러리 0개 (순수 JS) */
(function () {
  'use strict';

  var DATA = window.FOLD_DATA;
  var LIST = DATA.listings;
  var byId = new Map(LIST.map(function (x) { return [x.id, x]; }));
  var FAV_KEY = 'fold-finder:favs:v1';

  var GEN_ORDER = { fold6: 0, fold7: 1, fold8: 2 };
  var SORT_LABEL = { priceAsc: '낮은 가격순', priceDesc: '높은 가격순', trust: '추천·신뢰도순' };
  var TRUST_LABEL = ['정보 없음', '낮음', '보통', '높음'];
  var TIER_LABEL = ['', '약', '보통', '강'];

  function $(sel, el) { return (el || document).querySelector(sel); }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function won(n) { return Number(n).toLocaleString('ko-KR'); }
  function genLabel(it) { return DATA.gens[it.gen].label; }
  function platLabel(it) { return DATA.platforms[it.platform].label; }

  /* ───────── 관심 표시 (localStorage) ───────── */
  function loadFavs() {
    try {
      var raw = localStorage.getItem(FAV_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.filter(function (id) { return byId.has(id); }) : [];
    } catch (e) { return []; }
  }
  function saveFavs() {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(Array.from(favs))); } catch (e) {}
  }
  var favs = new Set(loadFavs());

  /* ───────── 추천·신뢰도 점수 (단순 합산 참고 지표) ───────── */
  function trustBreakdown(it) {
    var parts = [];
    parts.push({ label: '기본', v: 25, cls: '' });
    parts.push({ label: '판매자 신뢰도 ' + TRUST_LABEL[it.seller.trust || 0], v: (it.seller.trust || 0) * 12, cls: (it.seller.trust || 0) > 0 ? 'plus' : '' });
    if (it.safePay) parts.push({ label: '안전결제·바로구매 가능', v: 14, cls: 'plus' });
    if (it.photos && it.photos.length) parts.push({ label: '실사진 확인', v: 6, cls: 'plus' });
    parts.push({ label: '보드 생존 근거 ' + TIER_LABEL[it.tier || 1], v: (it.tier || 1) * 7, cls: '' });
    if (it.nearby) parts.push({ label: '전북·정읍 인근', v: 6, cls: 'plus' });
    if (it.pick) parts.push({ label: '추천 픽', v: 4, cls: 'plus' });
    var w = Math.min(4, (it.warnings || []).length);
    if (w) parts.push({ label: '주의점 ' + (it.warnings || []).length + '개', v: -5 * w, cls: 'minus' });
    var raw = parts.reduce(function (a, b) { return a + b.v; }, 0);
    return { raw: raw, score: Math.max(5, Math.min(99, raw)), parts: parts };
  }
  function trustScore(it) { return trustBreakdown(it).score; }

  /* ───────── 상태 ───────── */
  var state = { tab: 'all', filters: new Set(), q: '', sort: 'priceAsc' };
  (function readHash() {
    var h = (location.hash || '').replace('#', '');
    if (h === 'fold6' || h === 'fold7' || h === 'fold8') state.tab = h;
  })();

  var listEl = $('#list');
  var cardEl = {};
  var currentId = null;
  var lastTrigger = null;

  /* ───────── SVG 조각 ───────── */
  var HEART = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 7.9 3.6 4.5 7.2 4.5c2 0 3.7 1 4.8 2.6 1.1-1.6 2.8-2.6 4.8-2.6 3.6 0 5.8 3.4 4.5 6.8-1.8 4.6-9.3 9.2-9.3 9.2z" fill="currentColor"/></svg>';
  var PHONE = '<svg viewBox="0 0 48 48" width="42" height="42" aria-hidden="true"><rect x="13" y="5" width="22" height="38" rx="5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M24 5v38" stroke="currentColor" stroke-width="2.4"/><circle cx="20" cy="38.5" r="1.5" fill="currentColor"/><circle cx="28" cy="38.5" r="1.5" fill="currentColor"/></svg>';
  var CHEV_L = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M14.5 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var CHEV_R = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9.5 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* ───────── 카드 ───────── */
  function warnClass(w) {
    if (w.indexOf('패턴 잠금') !== -1) return ' class="lockw"';
    if (w.indexOf('이중 게시') !== -1 || w.indexOf('중복') !== -1) return ' class="dupw"';
    return '';
  }
  function thumbBadges(it) {
    var h = '';
    h += '<span class="b b' + it.gen.slice(-1) + '">' + esc(genLabel(it)) + '</span>';
    h += '<span class="b plat ' + it.platform + '">' + esc(platLabel(it)) + '</span>';
    if (it.lock) h += '<span class="b lock">패턴 잠금 주의</span>';
    if (it.dup && it.dup.kind === 'dup') h += '<span class="b dup">이중 게시</span>';
    if (it.dup && it.dup.kind === 'cross') h += '<span class="b cross">타 플랫폼 중복</span>';
    if (it.safePay) h += '<span class="b safe">안전결제·바로구매</span>';
    if (it.pick) h += '<span class="b pick">★ ' + esc(it.pick) + '</span>';
    return h;
  }

  function cardHTML(it) {
    var grade = DATA.grades[it.grade];
    var hasPhoto = it.photos && it.photos.length > 0;
    var src = hasPhoto ? it.photos[0] : '';
    var alt = esc(it.title) + ' 매물 사진';
    var thumbInner;
    if (hasPhoto) {
      thumbInner =
        '<div class="blur" aria-hidden="true"></div>' +
        '<img src="' + esc(src) + '" alt="' + alt + '" loading="lazy" decoding="async">';
    } else {
      thumbInner =
        '<div class="nophoto" aria-hidden="true">' + PHONE + '<b>사진 캡처 없음</b><span>판매자 설명으로만 확인된 매물</span></div>';
    }
    var photoCt = '';
    if (hasPhoto) {
      photoCt = it.photoCount ? '사진 ' + it.photoCount + '장' : '사진 ' + it.photos.length + '장 캡처';
    } else if (it.photoCount) {
      photoCt = '사진 ' + it.photoCount + '장 (미캡처)';
    }

    var specs = '';
    if (it.capacity) specs += '<li class="cap">' + esc(it.capacity) + '</li>';
    if (it.carrier) specs += '<li>' + esc(it.carrier) + '</li>';
    if (!it.capacity) specs += '<li>용량 미표기</li>';
    if (!it.carrier) specs += '<li>통신사 미표기</li>';

    var warns = (it.warnings || []).map(function (w) {
      return '<li' + warnClass(w) + '>' + esc(w) + '</li>';
    }).join('');

    var pressed = favs.has(it.id) ? 'true' : 'false';

    return '' +
      '<article class="card gen' + it.gen.slice(-1) + (hasPhoto ? ' hasphoto' : ' nophoto-card') + '" data-id="' + it.id + '"' +
        (hasPhoto ? ' style="--photo:url(\'' + esc(src) + '\')"' : '') + '>' +
        '<div class="thumb">' +
          thumbInner +
          '<div class="badges">' + thumbBadges(it) + '</div>' +
          '<button type="button" class="fav" data-fav="' + it.id + '" aria-pressed="' + pressed + '" aria-label="' + esc(it.title) + ' 관심 표시">' + HEART + '</button>' +
          (photoCt ? '<span class="photoct">' + esc(photoCt) + '</span>' : '') +
        '</div>' +
        '<div class="body">' +
          '<div class="pricerow"><span class="price">' + won(it.price) + '<small>원</small></span>' +
            '<span class="grade g-' + it.grade + '">' + esc(grade.label) + '</span></div>' +
          '<h3>' + esc(it.title) + '</h3>' +
          '<p class="meta"><b>' + esc(it.region) + '</b> · ' + esc(it.seller.name) + '</p>' +
          '<ul class="specs">' + specs + '</ul>' +
          '<p class="ev"><b>보드 생존</b><span>' + esc(it.evidence) + '</span></p>' +
          '<p class="scr"><b>화면</b> ' + esc(it.screen) + '</p>' +
          (warns ? '<ul class="warns">' + warns + '</ul>' : '') +
          '<div class="cardfoot">' +
            '<a class="btn ghost" href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(it.title) + ' 원문 보기 (새 창)">원문 보기 ↗</a>' +
            '<button type="button" class="btn primary js-open" data-open="' + it.id + '">상세 · 체크리스트</button>' +
          '</div>' +
        '</div>' +
      '</article>';
  }

  function buildCards() {
    listEl.innerHTML = LIST.map(cardHTML).join('');
    LIST.forEach(function (it) { cardEl[it.id] = listEl.querySelector('.card[data-id="' + it.id + '"]'); });
  }

  /* ───────── 필터 · 정렬 ───────── */
  function haystack(it) {
    return [it.title, it.region, it.area, it.seller.name, it.capacity || '', it.carrier || '', it.carrierNote || '',
      platLabel(it), genLabel(it), it.screen, it.evidence, it.posted, (it.facts || []).map(function (f) { return f.join(' '); }).join(' ')]
      .join(' ').toLowerCase();
  }
  function matches(it) {
    if (state.tab !== 'all' && it.gen !== state.tab) return false;
    var f = state.filters;
    if (f.has('safe') && !it.safePay) return false;
    if (f.has('nearby') && !it.nearby) return false;
    if (f.has('photo') && !(it.photos && it.photos.length)) return false;
    if (f.has('cap256') && it.capacity !== '256GB') return false;
    if (f.has('cap512') && it.capacity !== '512GB') return false;
    if (f.has('fav') && !favs.has(it.id)) return false;
    if (state.q) {
      var terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
      var hay = haystack(it);
      for (var i = 0; i < terms.length; i++) { if (hay.indexOf(terms[i]) === -1) return false; }
    }
    return true;
  }
  function sortList(arr) {
    var s = state.sort;
    return arr.slice().sort(function (a, b) {
      var byGen = (GEN_ORDER[a.gen] - GEN_ORDER[b.gen]) || (a.no - b.no);
      if (s === 'priceAsc') return (a.price - b.price) || byGen;
      if (s === 'priceDesc') return (b.price - a.price) || byGen;
      // 추천·신뢰도순: 점수 내림차순 → 가격 오름차순
      return (trustScore(b) - trustScore(a)) || (a.price - b.price) || byGen;
    });
  }

  function update() {
    var base = LIST.filter(function (it) { return state.tab === 'all' || it.gen === state.tab; }).length;
    var shown = sortList(LIST.filter(matches));
    var vis = new Set(shown.map(function (x) { return x.id; }));

    LIST.forEach(function (it) { cardEl[it.id].hidden = !vis.has(it.id); });
    shown.forEach(function (it) { listEl.appendChild(cardEl[it.id]); });

    var baseLabel = state.tab === 'all' ? '전체 ' + base + '건' : DATA.gens[state.tab].label + ' ' + base + '건';
    $('#count').innerHTML = '<b>' + esc(baseLabel) + '</b> 중 <b>' + shown.length + '건</b> 표시 · ' + esc(SORT_LABEL[state.sort]);

    listEl.hidden = shown.length === 0;
    $('#empty').hidden = shown.length !== 0;
    $('#f8Banner').hidden = state.tab !== 'fold8';

    $$('.tab').forEach(function (t) { t.setAttribute('aria-selected', t.dataset.tab === state.tab ? 'true' : 'false'); });
    $$('.chip').forEach(function (c) { c.setAttribute('aria-pressed', state.filters.has(c.dataset.filter) ? 'true' : 'false'); });

    var active = state.tab !== 'all' || state.filters.size > 0 || state.q !== '' || state.sort !== 'priceAsc';
    $('#reset').hidden = !active;
  }

  function resetAll() {
    state.tab = 'all';
    state.filters.clear();
    state.q = '';
    state.sort = 'priceAsc';
    $('#q').value = '';
    $('#sort').value = 'priceAsc';
    update();
  }

  /* ───────── 관심 토글 ───────── */
  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 1800);
  }

  function toggleFav(id) {
    if (!byId.has(id)) return;
    var on = !favs.has(id);
    if (on) favs.add(id); else favs.delete(id);
    saveFavs();
    $$('[data-fav="' + id + '"]').forEach(function (b) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    toast(on ? '관심 표시에 담았어요 ♥ (' + favs.size + ')' : '관심 표시에서 뺐어요');
    if (state.filters.has('fav')) update();
  }

  /* ───────── 질문 텍스트 · 복사 ───────── */
  function askText(it) {
    var qs = [];
    if (it.askExtra) qs.push(it.askExtra);
    DATA.checklist.forEach(function (c) { qs.push(c.q); });
    var head = '[' + genLabel(it) + ' · ' + won(it.price) + '원 · ' + platLabel(it) + ']\n' + it.title + '\n\n';
    return head + qs.map(function (q, i) { return (i + 1) + '. ' + q; }).join('\n');
  }
  function allChecklistText() {
    return '[폴드 구매 전 판매자 체크리스트 질문]\n\n' +
      DATA.checklist.map(function (c, i) { return (i + 1) + '. ' + c.k + '\n' + c.q; }).join('\n\n');
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus(); ta.select();
    try { ta.setSelectionRange(0, text.length); } catch (e) {}
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }
  function copyText(text, okMsg) {
    function done(ok) { toast(ok ? okMsg : '복사에 실패했어요 — 텍스트를 길게 눌러 직접 복사해 주세요'); }
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); });
    } else {
      done(fallbackCopy(text));
    }
  }

  /* ───────── 상세 모달 ───────── */
  var overlay = $('#overlay');
  var sheet = $('#sheet');

  function galleryHTML(it) {
    if (!it.photos || !it.photos.length) {
      return '<div class="mgallery"><div class="mnophoto">' + PHONE +
        '<b>사진 캡처 없음</b><span>이 매물은 판매자 상세 설명으로만 확인했습니다.<br>사진은 원문에서 직접 확인하세요.</span></div></div>';
    }
    var n = it.photos.length;
    var slides = it.photos.map(function (p, i) {
      return '<figure class="mslide"><img src="' + esc(p) + '" alt="' + esc(it.title) + ' 사진 ' + (i + 1) + '"' + (i === 0 ? '' : ' loading="lazy"') + ' decoding="async"></figure>';
    }).join('');
    var thumbs = n > 1 ? '<div class="mthumbs" role="group" aria-label="사진 선택">' + it.photos.map(function (p, i) {
      return '<button type="button" class="mthumb" data-i="' + i + '" aria-current="' + (i === 0 ? 'true' : 'false') + '" aria-label="사진 ' + (i + 1) + '"><img src="' + esc(p) + '" alt="" loading="lazy"></button>';
    }).join('') + '</div>' : '';
    var nav = n > 1 ? '<button type="button" class="mnav prev" aria-label="이전 사진">' + CHEV_L + '</button><button type="button" class="mnav next" aria-label="다음 사진">' + CHEV_R + '</button><span class="mcount" id="mCount">1 / ' + n + '</span>' : '';
    return '<div class="mgallery"><div class="mtrack" id="mtrack" tabindex="0" aria-label="매물 사진 ' + n + '장 (좌우로 넘기기)">' + slides + '</div>' + nav + '</div>' + thumbs;
  }

  function modalHTML(it) {
    var gen = DATA.gens[it.gen];
    var grade = DATA.grades[it.grade];
    var tb = trustBreakdown(it);
    var pct = Math.max(6, Math.min(100, tb.score));

    var badges =
      '<span class="b b' + it.gen.slice(-1) + '">' + esc(gen.full) + '</span>' +
      '<span class="b plat ' + it.platform + '">' + esc(platLabel(it)) + '</span>' +
      (it.lock ? '<span class="b lock">패턴 잠금 주의</span>' : '') +
      (it.dup && it.dup.kind === 'dup' ? '<span class="b dup">이중 게시</span>' : '') +
      (it.dup && it.dup.kind === 'cross' ? '<span class="b cross">타 플랫폼 중복</span>' : '') +
      (it.safePay ? '<span class="b safe">안전결제·바로구매</span>' : '') +
      (it.pick ? '<span class="b pick">★ ' + esc(it.pick) + '</span>' : '');

    var warnItems = (it.warnings || []).map(function (w) {
      return '<li' + warnClass(w) + '>' + esc(w) + '</li>';
    }).join('');

    var facts = (it.facts || []).map(function (f) {
      return '<div><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>';
    }).join('');

    var parts = tb.parts.map(function (p) {
      var sign = p.v > 0 ? '+' + p.v : (p.v < 0 ? '-' + Math.abs(p.v) : '0');
      return '<li class="' + p.cls + '">' + esc(p.label) + ' ' + sign + '</li>';
    }).join('');

    return '' +
      '<div class="mtop">' +
        '<span class="mkind">' + esc(gen.label) + ' · ' + it.no + '번 · ' + esc(platLabel(it)) + '</span>' +
        '<button type="button" class="mclose" id="mClose" aria-label="상세 닫기">×</button>' +
      '</div>' +
      galleryHTML(it) +
      '<div class="mbody">' +
        '<div class="mbadges">' + badges + '</div>' +
        '<div class="mprice"><strong>' + won(it.price) + '</strong><small>원</small><span class="grade g-' + it.grade + '">' + esc(grade.label) + '</span></div>' +
        '<h2 class="mtitle" id="mTitle">' + esc(it.title) + '</h2>' +
        '<p class="mmeta">' + esc(it.region) + ' · 판매자 <b>' + esc(it.seller.name) + '</b> (' + esc(it.seller.meta) + ')</p>' +

        (it.dup ? '<div class="dupcall ' + it.dup.kind + '"><b>' + (it.dup.kind === 'dup' ? '이중 게시 — 같은 기기가 다른 플랫폼에도' : '타 플랫폼 중복 게시') + '</b>' + esc(it.dup.text) + '</div>' : '') +

        '<div class="msection"><h4>보드 생존 근거</h4><p>' + esc(it.evidenceFull || it.evidence) + '</p></div>' +
        '<div class="msection"><h4>화면 상태</h4><p>' + esc(it.screen) + '</p></div>' +
        (warnItems ? '<div class="msection"><h4>주의점</h4><ul class="mwarns">' + warnItems + '</ul></div>' : '') +
        '<div class="msection"><h4>판매자 설명 원문</h4><blockquote class="blockquote">' + esc(it.desc) + '</blockquote></div>' +
        '<div class="msection"><h4>매물 정보</h4><dl class="facts">' + facts + '</dl></div>' +
        '<div class="msection"><h4>추천 · 신뢰도 점수</h4>' +
          '<div class="trust"><span class="num">' + tb.score + '<small>점</small></span><span class="bar" aria-hidden="true"><i style="width:' + pct + '%"></i></span></div>' +
          '<ul class="tparts">' + parts + '</ul>' +
          '<p class="tnote">판매자 신뢰도·안전결제·실사진·보드 생존 근거·인근 여부·주의점 개수를 단순 합산한 참고 점수입니다(공식 신용도 아님).</p>' +
        '</div>' +
        (it.notes ? '<div class="msection"><h4>참고</h4><p>' + esc(it.notes) + '</p></div>' : '') +
        '<div class="msection copybox">' +
          '<h4>판매자에게 보낼 체크리스트 질문</h4>' +
          '<pre class="askpre" id="askPre">' + esc(askText(it)) + '</pre>' +
          '<button type="button" class="btn primary" id="mCopy2">이 질문 복사</button>' +
        '</div>' +
      '</div>' +
      '<div class="mfoot">' +
        '<a class="btn ghost" href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer">원문 보기 ↗</a>' +
        '<button type="button" class="btn primary" id="mCopy">질문 복사</button>' +
        '<button type="button" class="btn ghost favbtn" id="mFav" data-fav="' + it.id + '" aria-pressed="' + (favs.has(it.id) ? 'true' : 'false') + '" aria-label="관심 표시">' + HEART + '</button>' +
      '</div>';
  }

  function bindGallery(it) {
    var track = $('#mtrack');
    if (!track) return;
    var n = it.photos.length;
    var count = $('#mCount');
    var thumbs = $$('.mthumb');
    function setIdx(i) {
      if (count) count.textContent = (i + 1) + ' / ' + n;
      thumbs.forEach(function (b) { b.setAttribute('aria-current', Number(b.dataset.i) === i ? 'true' : 'false'); });
    }
    function idxNow() { return Math.max(0, Math.min(n - 1, Math.round(track.scrollLeft / Math.max(1, track.clientWidth)))); }
    track.addEventListener('scroll', function () { setIdx(idxNow()); }, { passive: true });
    thumbs.forEach(function (b) {
      b.addEventListener('click', function () {
        var i = Number(b.dataset.i);
        track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' });
        setIdx(i);
      });
    });
    var prev = $('.mnav.prev'), next = $('.mnav.next');
    if (prev) prev.addEventListener('click', function () { var i = Math.max(0, idxNow() - 1); track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' }); setIdx(i); });
    if (next) next.addEventListener('click', function () { var i = Math.min(n - 1, idxNow() + 1); track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' }); setIdx(i); });
  }

  function openModal(id, trigger) {
    var it = byId.get(id);
    if (!it) return;
    currentId = id;
    lastTrigger = trigger || document.activeElement;
    sheet.setAttribute('data-gen', it.gen);
    sheet.innerHTML = modalHTML(it);
    overlay.hidden = false;
    document.body.classList.add('modal-open');
    sheet.scrollTop = 0;

    $('#mClose').addEventListener('click', closeModal);
    $('#mCopy').addEventListener('click', function () { copyText(askText(it), '질문 6개를 복사했어요 — 채팅에 붙여넣으세요'); });
    var c2 = $('#mCopy2');
    if (c2) c2.addEventListener('click', function () { copyText(askText(it), '질문 6개를 복사했어요 — 채팅에 붙여넣으세요'); });
    $('#mFav').addEventListener('click', function () { toggleFav(it.id); });
    bindGallery(it);
    try { $('#mClose').focus({ preventScroll: true }); } catch (e) {}
  }

  function closeModal() {
    if (overlay.hidden) return;
    overlay.hidden = true;
    document.body.classList.remove('modal-open');
    currentId = null;
    if (lastTrigger && document.contains(lastTrigger) && typeof lastTrigger.focus === 'function') {
      try { lastTrigger.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  /* ───────── 이벤트 연결 ───────── */
  function bind() {
    $$('.tab').forEach(function (t) {
      t.addEventListener('click', function () { state.tab = t.dataset.tab; update(); });
    });
    $$('.sum[data-jump]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.tab = b.dataset.jump;
        update();
        var c = $('#controls');
        window.scrollTo({ top: c.getBoundingClientRect().top + window.pageYOffset - 2, behavior: 'smooth' });
      });
    });
    $$('.chip').forEach(function (c) {
      c.addEventListener('click', function () {
        var k = c.dataset.filter;
        if (state.filters.has(k)) state.filters.delete(k); else state.filters.add(k);
        update();
      });
    });
    $('#q').addEventListener('input', function (e) { state.q = e.target.value.trim(); update(); });
    $('#sort').addEventListener('change', function (e) { state.sort = e.target.value; update(); });
    $('#reset').addEventListener('click', resetAll);
    $$('[data-reset]').forEach(function (b) { b.addEventListener('click', resetAll); });

    listEl.addEventListener('click', function (e) {
      var card = e.target.closest('.card');
      if (!card) return;
      var id = card.dataset.id;
      if (e.target.closest('a')) return;                       // 원문 보기 링크는 그대로 새 창으로
      if (e.target.closest('.fav')) { e.preventDefault(); toggleFav(id); return; }
      openModal(id, card.querySelector('.js-open'));
    });

    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeModal(); });
    document.addEventListener('keydown', function (e) {
      if (overlay.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); closeModal(); }
      // 간단한 포커스 가두기 (Tab)
      if (e.key === 'Tab') {
        var f = $$('a[href], button:not([disabled]), [tabindex="0"]', sheet).filter(function (el) { return el.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    $('#copyAll').addEventListener('click', function () {
      copyText(allChecklistText(), '체크리스트 질문 6개를 복사했어요');
    });

    // 사진 로딩 실패 시 카드에서 조용히 표시
    document.addEventListener('error', function (e) {
      var t = e.target;
      if (t && t.tagName === 'IMG' && t.closest('.thumb')) t.style.opacity = '0';
    }, true);
  }

  /* ───────── 최초 렌더 ───────── */
  function renderStatic() {
    $('#qlist').innerHTML = DATA.checklist.map(function (c) {
      return '<li><b>' + esc(c.k) + '</b><p>' + esc(c.q) + '</p></li>';
    }).join('');
    $('#tips').innerHTML = DATA.tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
  }

  function init() {
    renderStatic();
    buildCards();
    bind();
    $('#sort').value = state.sort;
    update();
  }

  init();
})();
