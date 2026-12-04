  /* ══════════════════════════════════════════════════════════════════════════
     JELLYKIT 레이어 (pickle-hanbyeol · 2026-12-05)
     jellykit.site 분석 보고서(reports/jellykit-50-study-app-ideas-2026-12-05.md)
     TOP 10 중 이번 PR 몫 — 찾기(⌘K)·이어보기·핀·도구함 인덱스·전사본 읽기 시간·
     저장량 관리·서술형 Diff·공학용 계산기·단위 변환.
     · 기존 스킨(힉스필드·스튜디오·FOLIO 두 버전 등)과 기능 코드는 건드리지 않는다.
     · 외부 요청 0: 라이브러리·CDN 없이 브라우저 API만 쓴다.
     · 저장 키는 모두 `v6.jk.` 아래에만 둔다(기존 진도·북마크 키와 섞이지 않게).
     ══════════════════════════════════════════════════════════════════════════ */

  /* ---------- 0. 작은 상태 · 저장 도우미 ---------- */
  const JKP = 'jk.';
  const jkGet = (k, d) => { try { const v = localStorage.getItem(LS + JKP + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const jkSet = (k, v) => { try { localStorage.setItem(LS + JKP + k, JSON.stringify(v)); } catch (e) { } };
  const jkDel = (k) => { try { localStorage.removeItem(LS + JKP + k); } catch (e) { } };
  const jkList = (k) => { const v = jkGet(k, []); return Array.isArray(v) ? v : []; };
  const jkToolState = { last: '', calc: { expr: '', ans: 0, deg: true }, diff: { essay: '', ws: true } };

  /* ---------- 1. 이어보기(최근 5) · 핀 고정 ---------- */
  const JKR_MAX = 5;
  const jkRecentAll = () => jkList('recent');
  function jkTouch(kind, id, tab) {
    if (!id) return;
    const list = jkRecentAll().filter(x => !(x && x.k === kind && String(x.id) === String(id)));
    list.unshift({ k: kind, id: String(id), tab: tab || null, at: Date.now() });
    jkSet('recent', list.slice(0, JKR_MAX));
  }
  const jkPinsAll = () => jkList('pin');
  const jkPinId = (kind, id) => kind + ':' + String(id);
  const jkIsPinned = (kind, id) => jkPinsAll().some(x => x && x.k === kind && String(x.id) === String(id));
  function jkTogglePin(spec, tab) {
    const i = spec.indexOf(':');
    const kind = spec.slice(0, i), id = spec.slice(i + 1);
    const list = jkPinsAll();
    const at = list.findIndex(x => x && x.k === kind && String(x.id) === id);
    if (at >= 0) list.splice(at, 1);
    else list.unshift({ k: kind, id, tab: tab || null, at: Date.now() });
    jkSet('pin', list.slice(0, 12));
    return at < 0;
  }
  const JK_TAB_LABEL = { sum: '핵심 요약', ai: 'AI 해설', point: '출제 포인트', app: '학습앱', quiz: '퀴즈', raw: '전사본 원문', src: '원본 링크', web: '웹 링크' };

  function jkEntry(kind, id, tab) {
    if (kind === 'lec') {
      const l = T[id]; if (!l) return null;
      const L = dLabel(l.date);
      return {
        kind, id, tab: tab || 'sum', subj: l.subject,
        title: l.title || '(제목 없음)',
        kick: SHORT[l.subject] + ' · ' + L.mm + ' ' + L.dd + '일 · ' + pl(l.period),
        meta: JK_TAB_LABEL[tab] || '핵심 요약',
        href: '#/lecture/' + encodeURIComponent(id) + (tab && tab !== 'sum' ? '/' + tab : ''),
      };
    }
    if (kind === 'tool') {
      const t = TOOLS[id]; if (!t) return null;
      return { kind, id, subj: null, title: t[1], kick: '도구 · ' + (JK_TAG[id] || '학습'), meta: t[2], tool: id };
    }
    return null;
  }

  function jkCardHTML(e, pinned) {
    const m = jkEntry(e.k, e.id, e.tab); if (!m) return '';
    const sub = m.subj
      ? '<span class="jk-cont-sub" style="background:' + G[m.subj] + '">' + esc(SHORT[m.subj]) + '</span>'
      : '<span class="jk-cont-sub" style="background:var(--ink4)">' + ic('target') + '</span>';
    const body = '<div class="jk-cont-top">' + sub + '<span class="jk-cont-kick">' + esc(m.kick) + '</span></div>'
      + '<div class="jk-cont-t">' + esc(m.title) + '</div>'
      + '<div class="jk-cont-m">' + esc(m.meta) + '<i class="jk-dot"></i>' + (pinned ? '핀 고정' : '이어서 보기') + '</div>';
    const link = m.href
      ? '<a class="jk-cont-link" href="' + esc(m.href) + '">' + body + '</a>'
      : '<button class="jk-cont-link" data-tool="' + esc(m.tool) + '">' + body + '</button>';
    return '<div class="jk-cont">' + link
      + '<button class="jk-pin ' + (pinned ? 'on' : '') + '" data-jk-pin="' + esc(jkPinId(e.k, e.id)) + '"'
      + ' data-jk-pintab="' + esc(e.tab || '') + '"'
      + ' aria-pressed="' + !!pinned + '" title="' + (pinned ? '핀 해제' : '핀 고정') + '"'
      + ' aria-label="' + (pinned ? '핀 해제' : '핀 고정') + '">' + ic('star', pinned ? 'fill' : '') + '</button></div>';
  }

  function jkHomeHTML() {
    const pins = jkPinsAll();
    const rec = jkRecentAll();
    const pinCards = pins.map(p => jkCardHTML(p, true)).join('');
    const recCards = rec.filter(r => !jkIsPinned(r.k, r.id)).map(r => jkCardHTML(r, false)).join('');
    const has = pinCards || recCards;
    const start = ALL_LEC.filter(l => !state.read.has(l.id)).slice(0, 3);
    const pick = (start.length ? start : ALL_LEC.slice(0, 3)).map(l => {
      const L = dLabel(l.date);
      return '<a class="jk-cont-link" href="#/lecture/' + encodeURIComponent(l.id) + '">'
        + '<div class="jk-cont-top"><span class="jk-cont-sub" style="background:' + G[l.subject] + '">' + esc(SHORT[l.subject]) + '</span>'
        + '<span class="jk-cont-kick">' + esc(SHORT[l.subject] + ' · ' + L.mm + ' ' + L.dd + '일 · ' + pl(l.period)) + '</span></div>'
        + '<div class="jk-cont-t">' + esc(l.title) + '</div>'
        + '<div class="jk-cont-m">약 ' + Math.max(1, Math.round((l.chars || 0) / 500)) + '분<i class="jk-dot"></i>' + nf(l.chars) + '자</div></a>';
    }).join('');
    const empty = has ? '' : '<div class="jk-cont-empty"><b>아직 기록이 없습니다 — 이렇게 채웁니다</b>'
      + '<span>회차나 도구를 한 번 열면 마지막으로 본 탭까지 여기에 남습니다. ☆를 누르면 핀으로 고정되어 맨 위에 남습니다. 기록은 이 브라우저에만 저장됩니다.</span>'
      + '<div class="jk-cont-actions">' + pick + '</div></div>';
    return '<div class="sec-hd"><div><h2>이어서 보기</h2><p>마지막으로 연 회차·도구를 최대 ' + JKR_MAX + '개까지 기억하고, 핀 고정한 것은 맨 위에 남깁니다. 모두 이 브라우저에만 저장됩니다.</p></div>'
      + '<span class="jk-local">저장 ' + (pins.length + rec.length) + '건 · 서버 전송 없음</span></div>'
      + (pinCards ? '<div class="jk-cont-grid" style="margin-bottom:12px">' + pinCards + '</div>' : '')
      + (recCards ? '<div class="jk-cont-grid">' + recCards + '</div>' : '')
      + empty;
  }

  function jkInjectHome() {
    const main = document.querySelector('#app > main.wrap') || document.querySelector('#app main.wrap');
    if (!main) return;
    const brief = main.querySelector('.brief');
    if (!brief) return;
    let sec = main.querySelector('.jk-cont-sec');
    if (!sec) {
      sec = document.createElement('section');
      sec.className = 'sec jk-cont-sec';
      brief.parentNode.insertBefore(sec, brief.nextSibling);
    }
    sec.innerHTML = jkHomeHTML();
  }

  function jkRepaintHome() {
    const sec = document.querySelector('#app .jk-cont-sec');
    if (sec) sec.innerHTML = jkHomeHTML();
  }

  /* ---------- 2. 헤더 · 홈의 검색 버튼 ---------- */
  function jkInjectHeader() {
    const act = document.querySelector('#app .hdr .hdr-act');
    if (act && !act.querySelector('[data-jk-palette]')) {
      const b = document.createElement('button');
      b.className = 'icon-btn jk-search-btn';
      b.setAttribute('data-jk-palette', '1');
      b.setAttribute('aria-label', '통합 검색 열기 (Ctrl K 또는 ⌘K)');
      b.innerHTML = ic('search') + '<span>검색</span><kbd class="jk-kbd">⌘K</kbd>';
      act.insertBefore(b, act.firstChild);
    }
    const ba = document.querySelector('#app .brief .brief-actions');
    if (ba && !ba.querySelector('[data-jk-palette]')) {
      const b = document.createElement('button');
      b.className = 'btn btn-sm';
      b.setAttribute('data-jk-palette', '1');
      b.innerHTML = ic('search') + '통합 검색 <kbd class="jk-kbd">⌘K</kbd>';
      ba.insertBefore(b, ba.firstChild);
    }
  }

  /* ---------- 3. ⌘K 통합 검색 팔레트 ---------- */
  const JK_PAGES = [
    ['#/', '홈', '이어서 보기 · 오늘 플랜'], ['#/d3', examInfo().label + ' 집중 모드', '날짜별 플랜 · 다음 시험'],
    ['#/courses', '강의실', '7과목 단원별 ' + ALL_LEC.length + '회차'], ['#/mock', '실전 모의고사', MOCK_ALL.length + '문항 · OMR'],
    ['#/cheat', '10분 치트시트', '시험 직전 요약'], ['#/comments', '선생님 코멘트', CM.comments.length + '건'],
    ['#/hub', '기능 허브', FEATURES.length + '가지'], ['#/tools', '도구함', '학습 도구 모음'],
    ['#/apps', '회차별 학습앱', SAPPS.length + '개'], ['#/calendar', '주별 캘린더', '수업이 있던 날'],
    ['#/archive', '날짜별 아카이브', '기록·전사본'], ['#/links', '세션 링크', '회차별 주소 복사'],
    ['#/tasks', '과제·수행 기록', '채팅·BAZE에서 찾은 과제'], ['#/data', '데이터', '앱 구성·출처'],
  ];
  let jkPalCache = null;
  function jkPalIndex() {
    if (jkPalCache) return jkPalCache;
    const idx = { lec: [], cm: [], ai: [], qz: [] };
    ALL_LEC.forEach(l => {
      const L = dLabel(l.date);
      idx.lec.push({
        id: l.id, subj: l.subject, title: l.title || '',
        meta: SHORT[l.subject] + ' · ' + L.mm + ' ' + L.dd + '일 · ' + pl(l.period),
        hay: (l.title + ' ' + l.subject + ' ' + L.mm + ' ' + L.dd + ' ' + l.period).toLowerCase(),
        body: String(l.body || '').toLowerCase(), raw: String(l.body || ''),
      });
    });
    CM.comments.forEach(c => {
      idx.cm.push({
        id: c.id, lec: c.lec, subj: c.subj, title: c.topic || '',
        meta: (CM_TYPES[c.type] || {}).label || c.type,
        hay: (c.topic + ' ' + c.clean + ' ' + c.subj + ' ' + c.date + ' ' + ((CM_TYPES[c.type] || {}).label || '') + ' ' + String(c.quote || '').slice(0, 400)).toLowerCase(),
      });
    });
    Object.keys(AINOTE || {}).forEach(id => {
      const n = AINOTE[id]; const l = T[id]; if (!n || !l) return;
      idx.ai.push({
        id, subj: l.subject, title: l.title || '',
        meta: 'AI 해설 · ' + SHORT[l.subject],
        hay: ((n.line || '') + ' ' + (n.memo || '') + ' ' + ((n.points || []).join(' ')) + ' ' + String(n.concept || '').slice(0, 2000)).toLowerCase(),
      });
    });
    MOCK_ALL.forEach((q, i) => {
      idx.qz.push({
        n: i, subj: q.subj, title: String(q.q || '').slice(0, 120),
        meta: '실전 문항 · ' + (q.unit || q.subj || ''),
        hay: ((q.q || '') + ' ' + (q.unit || '') + ' ' + (q.subj || '')).toLowerCase(),
      });
    });
    jkPalCache = idx;
    return idx;
  }

  function jkClip(s, at, n) {
    const from = Math.max(0, at - (n || 46)), to = Math.min(s.length, at + (n || 74));
    return (from > 0 ? '…' : '') + s.slice(from, to).replace(/\s+/g, ' ') + (to < s.length ? '…' : '');
  }
  function jkMark(text, q) {
    const s = esc(text);
    const words = String(q || '').trim().split(/\s+/).filter(w => w.length >= 1).slice(0, 3)
      .map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (!words.length) return s;
    try { return s.replace(new RegExp('(' + words.join('|') + ')', 'gi'), '<mark>$1</mark>'); } catch (e) { return s; }
  }

  function jkPalRows(q) {
    const raw = String(q || '').trim();
    const Q = raw.toLowerCase();
    const rows = [];
    if (!Q) {
      ORDER.forEach(s => rows.push({
        g: '과목', ico: SHORT[s], subj: s, title: s,
        meta: (LEC_BY_SUBJ[s] || []).length + '강의', act: { h: '#/course/' + encodeURIComponent(s) },
      }));
      JK_REC.forEach(k => rows.push(jkToolRow(k, '도구')));
      rows.push({ g: '페이지', ico: '', title: '도구함 전체', meta: '학습 도구 모음', act: { h: '#/tools' } });
      rows.push({ g: '페이지', ico: '', title: '실전 모의고사 ' + MOCK_ALL.length + '문항', meta: 'OMR · 자동 채점', act: { h: '#/mock' } });
      return rows;
    }
    const idx = jkPalIndex();
    const take = (list, n) => list.slice(0, n);
    const lec = [];
    idx.lec.forEach(l => {
      const inTitle = l.hay.indexOf(Q) >= 0;
      const at = inTitle ? -1 : l.body.indexOf(Q);
      if (!inTitle && at < 0) return;
      lec.push({ score: inTitle ? 60 : 30, row: { g: '강의', ico: SHORT[l.subj], subj: l.subj, title: l.title, meta: at >= 0 ? jkClip(l.raw, at) : l.meta, act: { lec: l.id, tab: at >= 0 ? 'raw' : 'sum' } } });
    });
    lec.sort((a, b) => b.score - a.score).forEach(x => { if (rows.filter(r => r.g === '강의').length < 6) rows.push(x.row); });
    const cm = idx.cm.filter(c => c.hay.indexOf(Q) >= 0).slice(0, 5);
    cm.forEach(c => rows.push({ g: '코멘트', ico: SHORT[c.subj] || '', subj: c.subj, title: c.title, meta: c.meta + ' · ' + c.subj, act: { cm: c.id } }));
    const ai = idx.ai.filter(a => a.hay.indexOf(Q) >= 0).slice(0, 4);
    ai.forEach(a => rows.push({ g: 'AI 해설', ico: SHORT[a.subj] || '', subj: a.subj, title: a.title, meta: a.meta, act: { lec: a.id, tab: 'ai' } }));
    const qz = idx.qz.filter(x => x.hay.indexOf(Q) >= 0).slice(0, 4);
    qz.forEach(x => rows.push({ g: '모의고사', ico: '문', title: x.title, meta: x.meta + ' · 실전에서 풀기', act: { h: '#/mock' } }));
    Object.keys(TOOLS).forEach(k => {
      if (k === 'focus') return;
      const t = TOOLS[k];
      if ((t[1] + ' ' + t[2] + ' ' + (JK_TAG[k] || '')).toLowerCase().indexOf(Q) >= 0) rows.push(jkToolRow(k, '도구'));
    });
    JK_PAGES.filter(p => (p[1] + ' ' + p[2]).toLowerCase().indexOf(Q) >= 0).slice(0, 4)
      .forEach(p => rows.push({ g: '페이지', ico: '', title: p[1], meta: p[2], act: { h: p[0] } }));
    return rows;
  }

  function jkToolRow(k, g) {
    const t = TOOLS[k];
    return { g: g || '도구', ico: '', title: t[1], meta: (JK_TAG[k] || '학습') + ' · ' + t[2], act: { tool: k } };
  }

  let jkPalRowsCache = [], jkPalSel = 0;
  function jkPalBodyHTML(q) {
    const rows = jkPalRows(q);
    jkPalRowsCache = rows;
    if (!rows.length) {
      return '<div class="jk-pal-empty"><b>"' + esc(q) + '" 검색 결과가 없습니다</b>다른 단어로 찾거나 <b>도구함</b>·<b>강의실</b>에서 직접 골라 보세요.</div>';
    }
    if (jkPalSel >= rows.length) jkPalSel = 0;
    let html = '', g = '';
    rows.forEach((r, i) => {
      if (r.g !== g) { g = r.g; html += '<div class="jk-pal-group">' + esc(g) + '<i></i></div>'; }
      const ico = r.subj
        ? '<span class="jk-ico sub" style="background:' + G[r.subj] + '">' + esc(r.ico || SHORT[r.subj]) + '</span>'
        : '<span class="jk-ico">' + esc(r.ico || '›') + '</span>';
      html += '<button class="jk-row' + (i === jkPalSel ? ' sel' : '') + '" data-jk-row="' + i + '" role="option" aria-selected="' + (i === jkPalSel) + '">'
        + ico + '<span class="jk-tx"><b>' + jkMark(r.title, q) + '</b><span>' + esc(r.meta || '') + '</span></span>'
        + '<span class="jk-enter">↵</span></button>';
    });
    return html;
  }

  function jkPalCount(rows) {
    const n = { '과목': 0, '강의': 0, '코멘트': 0, 'AI 해설': 0, '모의고사': 0, '도구': 0, '페이지': 0 };
    rows.forEach(r => { n[r.g] = (n[r.g] || 0) + 1; });
    return Object.keys(n).filter(k => n[k]).map(k => k + ' ' + n[k]).join(' · ');
  }

  let jkPalNode = null;
  function jkPalOpen() {
    if (jkPalNode) { const i = document.getElementById('jkPalQ'); if (i) i.focus(); return; }
    jkPalSel = 0;
    const n = jkPalCount(jkPalRows(''));
    const node = document.createElement('div');
    node.className = 'jk-pal';
    node.setAttribute('data-jk-pal', '1');
    node.innerHTML = '<div class="jk-pal-box" role="dialog" aria-modal="true" aria-label="통합 검색">'
      + '<div class="jk-pal-in">' + ic('search')
      + '<input id="jkPalQ" type="search" role="combobox" aria-expanded="true" aria-controls="jkPalList" aria-autocomplete="list"'
      + ' placeholder="과목 · 회차 · 개념 · 코멘트 · 도구 (예: 정족수, 축전기, 서술형)" autocomplete="off" spellcheck="false">'
      + '<span class="jk-pal-esc">Esc</span></div>'
      + '<div class="jk-pal-body" id="jkPalList" role="listbox">' + jkPalBodyHTML('') + '</div>'
      + '<div class="jk-pal-foot"><span><kbd class="jk-kbd">↑</kbd><kbd class="jk-kbd">↓</kbd> 이동</span>'
      + '<span><kbd class="jk-kbd">↵</kbd> 열기</span><span><kbd class="jk-kbd">Esc</kbd> 닫기</span>'
      + '<span class="jk-count">' + (n ? '자주 찾는 ' + n : '') + ' · 이 브라우저에서만 검색 · 업로드 0</span></div></div>';
    document.body.appendChild(node);
    document.body.classList.add('lock');
    jkPalNode = node;
    const input = node.querySelector('#jkPalQ');
    input.focus();
    input.addEventListener('input', () => {
      jkPalSel = 0;
      const body = node.querySelector('#jkPalList');
      body.innerHTML = jkPalBodyHTML(input.value);
      const rows = jkPalRows(input.value);
      const c = node.querySelector('.jk-count');
      if (c) c.textContent = (rows.length ? '결과 ' + rows.length + '건 · ' : '') + '이 브라우저에서만 검색 · 업로드 0';
    });
  }
  function jkPalClose() {
    if (!jkPalNode) return;
    jkPalNode.remove();
    jkPalNode = null;
    if (!document.querySelector('.sheet')) document.body.classList.remove('lock');
  }
  function jkPalPaintSel() {
    if (!jkPalNode) return;
    const rows = jkPalNode.querySelectorAll('[data-jk-row]');
    rows.forEach(el => {
      const on = Number(el.getAttribute('data-jk-row')) === jkPalSel;
      el.classList.toggle('sel', on);
      el.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
    });
  }
  function jkPalMove(d) {
    const n = jkPalRowsCache.length; if (!n) return;
    jkPalSel = (jkPalSel + d + n) % n;
    jkPalPaintSel();
  }
  function jkPalGo(r) {
    if (!r || !r.act) return;
    const a = r.act;
    jkPalClose();
    if (a.lec) { openLecture(a.lec, a.tab || 'sum'); return; }
    if (a.tool) { jkToolState.last = a.tool; openSheet(toolSheet(a.tool)); return; }
    if (a.cm) { const c = CM.comments.find(x => x.id === a.cm); if (c) { openSheet(cmDetail(c)); return; } }
    if (a.h) {
      if ((location.hash || '#/') === a.h) route(); else location.hash = a.h;
      return;
    }
  }

  /* ---------- 4. 도구함 — 번호 · 추천 · 태그 · 로컬 배지 ---------- */
  const JK_TAG = {
    timer: '시간', flash: '암기', quiz: '암기', compare: '암기', cheat: '요약', essay: '실전', planner: '시간',
    search: '찾기', guard: '암기', progress: '기록', mask: '암기', wrong: '실전', focus: '요약', plan3: '시간',
    rounds: '기록', ox: '실전', kw: '실전', forecast: '실전', checklist: '실전', prefs: '읽기',
    diff: '실전', calc: '계산', units: '계산', storage: '관리',
  };
  const JK_REC = ['cheat', 'mask', 'rounds', 'ox', 'kw', 'timer', 'diff', 'calc'];

  function jkDecorateTools() {
    const main = document.querySelector('#app > main.wrap') || document.querySelector('#app main.wrap');
    if (!main) return;
    const head = main.querySelector('.course-head');
    if (head && !head.querySelector('.jk-local')) {
      const box = document.createElement('div');
      box.className = 'jk-tools-head';
      box.innerHTML = '<span class="jk-local">브라우저 로컬 처리 · 업로드 0</span>'
        + '<span class="jk-note">계산·비교·검색이 모두 이 기기 안에서 끝납니다. 학습 기록도 이 브라우저에만 남습니다.</span>';
      head.appendChild(box);
    }
    const grid = main.querySelector('section.sec .grid.g-3');
    if (grid && !main.querySelector('.jk-rec')) {
      const sec = document.createElement('section');
      sec.className = 'sec jk-rec';
      sec.innerHTML = '<div class="sec-hd"><div><h2>추천 ' + JK_REC.length + '</h2>'
        + '<p>시험 사흘 전에 자주 꺼내는 도구를 손으로 골랐습니다. 사용 기록을 세지 않으므로 순서는 취향대로 바뀌지 않습니다.</p></div>'
        + '<span class="jk-status">' + ALL_LEC.length + '강의 · ' + Object.keys(TOOLS).filter(k => k !== 'focus').length + '도구 · 업로드 0</span></div>'
        + '<div class="jk-rec-grid">' + JK_REC.filter(k => TOOLS[k]).map((k, i) =>
          '<button class="jk-rec-card" data-tool="' + k + '"><span class="jk-rec-n">' + pad(i + 1) + '</span>'
          + '<span class="jk-tx"><b>' + esc(TOOLS[k][1]) + '</b><span>' + esc((JK_TAG[k] || '학습') + ' · ' + TOOLS[k][2]) + '</span></span></button>').join('')
        + '</div>';
      const host = grid.closest('section');
      if (host && host.parentNode) host.parentNode.insertBefore(sec, host);
    }
    document.querySelectorAll('#app button.tool[data-tool]').forEach((card, i) => {
      if (!card.querySelector('.jk-no')) {
        const n = document.createElement('span');
        n.className = 'jk-no';
        n.setAttribute('aria-hidden', 'true');
        n.textContent = pad(i + 1);
        card.insertBefore(n, card.firstChild);
      }
      const k = card.getAttribute('data-tool');
      if (!card.querySelector('.jk-tag')) {
        const t = document.createElement('span');
        t.className = 'jk-tag';
        t.textContent = JK_TAG[k] || '학습';
        card.appendChild(t);
      }
    });
  }

  /* ---------- 5. 화면 장식 — 시트(플레이어·도구) ---------- */
  function jkAfterSheet() {
    const sh = state.sheet;
    if (!sh) return;
    const isPlayer = !!sh.querySelector('.tabs') && !!PL;
    if (isPlayer) {
      jkTouch('lec', PL.id, state.tab);
      const sub = sh.querySelector('.sheet-hd .sub');
      if (sub && !sub.querySelector('.jk-rt')) {
        const min = Math.max(1, Math.round((PL.chars || 0) / 500));
        const chip = document.createElement('span');
        chip.className = 'chip jk-rt';
        chip.setAttribute('title', '분당 500자 기준으로 계산한 예상 읽기 시간입니다');
        chip.textContent = '약 ' + min + '분 읽기 · 분당 500자';
        sub.appendChild(chip);
      }
      const ft = sh.querySelector('.sheet-ft');
      if (ft && !ft.querySelector('[data-jk-pin]')) {
        const on = jkIsPinned('lec', PL.id);
        const b = document.createElement('button');
        b.className = 'btn btn-sm' + (on ? ' btn-pri' : '');
        b.setAttribute('data-jk-pin', 'lec:' + PL.id);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.innerHTML = ic('star', on ? 'fill' : '') + (on ? '핀 고정됨' : '핀');
        const close = ft.querySelector('[data-close]');
        ft.insertBefore(b, close || null);
      }
      return;
    }
    if (!sh.querySelector('#toolBody')) return;
    const ft = sh.querySelector('.sheet-ft');
    if (ft && !ft.querySelector('.jk-status')) {
      const s = document.createElement('span');
      s.className = 'jk-status';
      s.textContent = '이 브라우저에서만 처리 · 업로드 없음';
      const close = ft.querySelector('[data-close]');
      ft.insertBefore(s, close || null);
    }
    const k = jkToolState.last;
    if (k === 'units') window.setTimeout(jkUnitPaint, 0);
    if (k === 'calc') window.setTimeout(jkCalcPreview, 0);
    if (k && TOOLS[k] && !sh.querySelector('.sheet-hd [data-jk-pin]')) {
      const on = jkIsPinned('tool', k);
      const b = document.createElement('button');
      b.className = 'icon-btn';
      b.setAttribute('data-jk-pin', 'tool:' + k);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', on ? '핀 해제' : '도구 핀 고정');
      b.className += on ? ' on' : '';
      b.style.color = on ? 'var(--acc)' : '';
      b.innerHTML = ic('star', on ? 'fill' : '');
      const close = sh.querySelector('.sheet-hd [data-close]');
      if (close && close.parentNode) close.parentNode.insertBefore(b, close);
    }
  }

  function jkDecorateBase() {
    if (!document.getElementById('app')) return;
    jkInjectHeader();
    const h = (location.hash || '').indexOf('#/lecture/') === 0 ? (state.base || '#/') : (location.hash || '#/');
    if (h === '' || h === '#' || h === '#/') jkInjectHome();
    if (h === '#/tools') jkDecorateTools();
  }

  /* ---------- 6. 도구 — 데이터 관리 ---------- */
  const JK_LABELS = {
    read: '읽음 표시', mark: '북마크', hl: '형광펜', rounds: '회독 횟수', wrong: '오답 노트',
    d3plan: '3일 플랜 체크', check: '시험 직전 체크리스트', plan: '예전 플래너 체크', kw: '서술형 키워드 체크',
    pref: '읽기 설정', skin3: '스킨', theme: '라이트·다크', 'cm.cols': '코멘트 열 수', 'cm.font': '코멘트 글꼴',
    'cm.size': '코멘트 글자 크기', 'jk.recent': '최근 본 회차·도구', 'jk.pin': '핀 고정', 'jk.calc': '계산 기록',
  };
  function jkKeyLabel(k) {
    const short = k.indexOf(LS) === 0 ? k.slice(LS.length) : k;
    if (JK_LABELS[short]) return JK_LABELS[short];
    if (short.indexOf('v7.mock.') === 0) return '모의고사 응시 · ' + short.slice(8).replace(/\./g, ' ');
    if (short.indexOf('jk.') === 0) return 'JELLYKIT · ' + short.slice(3);
    return short;
  }
  function jkBytes(s) { return String(s == null ? '' : s).length * 2; }
  function jkKB(n) { return n >= 1024 * 1024 ? (n / 1048576).toFixed(2) + ' MB' : n >= 1024 ? (n / 1024).toFixed(1) + ' KB' : n + ' B'; }
  function jkStoreKeys() {
    const out = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || k.indexOf(LS) !== 0) continue;
        const v = localStorage.getItem(k) || '';
        out.push({ k, n: jkBytes(v), raw: v.length });
      }
    } catch (e) { }
    return out.sort((a, b) => b.n - a.n);
  }
  function jkStorageHTML() {
    const rows = jkStoreKeys();
    const total = rows.reduce((n, r) => n + r.n, 0);
    const stat = [
      ['읽음', state.read.size], ['북마크', state.mark.size], ['형광펜', hlCount()],
      ['회독', roundTotal()], ['핀', jkPinsAll().length], ['최근', jkRecentAll().length],
    ];
    return '<div class="jk-store">'
      + '<div class="jk-store-hd"><div><b>' + jkKB(total) + '</b><span> · 이 브라우저에 저장된 공부 기록 ' + rows.length + '개 항목</span></div>'
      + '<span class="jk-local">로컬 저장 ' + jkKB(total) + '</span></div>'
      + '<div class="small muted" style="margin:8px 0 12px">읽음·북마크·형광펜·회독·핀·최근은 모두 <b>이 브라우저(localStorage)</b>에만 있습니다. 서버로 보내지 않고 계정도 만들지 않습니다. 아래에서 항목별로 지우거나 모두 지울 수 있습니다 — 지운 기록은 되돌릴 수 없습니다.</div>'
      + '<div class="jk-store-row" style="border-bottom:0;padding-bottom:2px"><div class="jk-st-t"><b>내 학습 상태</b><span>' + stat.map(x => x[0] + ' ' + x[1]).join(' · ') + '</span></div></div>'
      + rows.map(r => '<div class="jk-store-row" data-jk-strow="' + esc(r.k) + '">'
        + '<div class="jk-st-t"><b>' + esc(jkKeyLabel(r.k)) + '</b><span>' + esc(r.k) + '</span></div>'
        + '<span class="jk-st-sz">' + jkKB(r.n) + '</span>'
        + '<div class="jk-st-act"><button class="jk-mini" data-jk-key-del="' + esc(r.k) + '">삭제</button></div></div>').join('')
      + (rows.length ? '' : '<div class="empty" style="padding:18px">저장된 기록이 없습니다.</div>')
      + '<div class="jk-store-total"><span class="jk-tot-t">전체 삭제 — 읽음·북마크·형광펜·회독·핀·최근·모의고사 기록까지 모두 지웁니다. 스킨·글꼴 같은 화면 설정도 지워지며 새로 열 때 기본값이 됩니다.</span>'
      + '<span class="jk-st-act" id="jkWipeAct"><button class="jk-mini bad" data-jk-wipe="1">전체 삭제</button></span></div>'
      + '</div>';
  }
  function jkRepaintTool() {
    const b = document.getElementById('toolBody');
    if (b && jkToolState.last === 'storage') b.innerHTML = jkStorageHTML();
  }
  function jkReloadState() {
    state.read = new Set(store.get('read', []));
    state.mark = new Set(store.get('mark', []));
  }
  function jkClearAll() {
    try {
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.indexOf(LS) === 0) keys.push(k);
      }
      keys.forEach(k => localStorage.removeItem(k));
    } catch (e) { }
    state.read = new Set();
    state.mark = new Set();
    jkPalCache = null;
    jkToolState.calc = { expr: '', ans: 0, deg: true };
  }

  /* ---------- 7. 도구 — 서술형 답안 Diff ---------- */
  const JK_DIFF_MAX = 500;
  function jkDiffSplit(text) {
    const t = String(text || '').replace(/\r/g, '').trim();
    if (!t) return [];
    let lines = t.split('\n').map(x => x.trim()).filter(Boolean);
    if (lines.length <= 1) lines = t.split(/(?<=[.!?。？！])\s+/).map(x => x.trim()).filter(Boolean);
    return lines.slice(0, JK_DIFF_MAX);
  }
  function jkDiffRun(a, b, ws) {
    const A = jkDiffSplit(a), B = jkDiffSplit(b);
    const key = (s) => (ws ? s.replace(/\s+/g, '') : s);
    const n = A.length, m = B.length;
    const dp = [];
    for (let i = 0; i <= n; i++) dp.push(new Int32Array(m + 1));
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        dp[i][j] = key(A[i]) === key(B[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    const ops = []; let i = 0, j = 0;
    while (i < n && j < m) {
      if (key(A[i]) === key(B[j])) { ops.push(['=', A[i]]); i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) { ops.push(['-', A[i]]); i++; }
      else { ops.push(['+', B[j]]); j++; }
    }
    while (i < n) { ops.push(['-', A[i]]); i++; }
    while (j < m) { ops.push(['+', B[j]]); j++; }
    const eq = ops.filter(o => o[0] === '=').length;
    const del = ops.filter(o => o[0] === '-').length;
    const add = ops.filter(o => o[0] === '+').length;
    return { ops, eq, del, add, n: A.length, m: B.length, rate: (n + m) ? Math.round(eq * 2 / (n + m) * 100) : 0 };
  }
  function jkDiffHTML() {
    const essays = EXTRA.essay || [];
    const sel = jkToolState.diff.essay;
    return '<div class="jk-diff">'
      + '<div class="jk-diff-pick"><span class="small muted" style="flex:none">문항</span>'
      + '<select id="jkDiffPick" aria-label="서술형 문항 선택"><option value="">직접 입력 (문항 선택 안 함)</option>'
      + essays.map(e => '<option value="' + esc(e.id) + '"' + (sel === e.id ? ' selected' : '') + '>' + esc(e.s + ' · ' + e.id + ' · ' + e.pts + '점 · ' + String(e.q || '').slice(0, 30)) + '</option>').join('')
      + '</select><button class="jk-mini" data-jk-diff-load="1">모범답안 불러오기</button></div>'
      + '<div class="jk-diff-panes">'
      + '<div class="jk-pane"><label>내 답안</label><textarea id="jkDiffA" placeholder="내가 쓴 답안을 붙여넣으세요. 줄이 하나면 문장 단위로 나누어 비교합니다."></textarea></div>'
      + '<div class="jk-pane"><label>모범답안 · 핵심 키워드</label><textarea id="jkDiffB" placeholder="모범답안을 붙여넣거나 위에서 문항을 골라 불러오세요."></textarea></div>'
      + '</div>'
      + '<div class="jk-diff-opt"><label class="jk-switch"><input type="checkbox" id="jkDiffWS" checked>공백 무시 (한국어 띄어쓰기 흔들림 보정)</label>'
      + '<button class="jk-mini" data-jk-diff-run="1">비교</button>'
      + '<button class="jk-mini" data-jk-diff-copy="1">틀린 줄만 복사</button>'
      + '<button class="jk-mini" data-jk-diff-clear="1">지우기</button></div>'
      + '<div id="jkDiffOut"><div class="jk-diff-empty">두 칸을 채우면 줄 단위로 비교합니다. 왼쪽(내 답)에만 있는 줄은 <b>고칠 줄</b>, 오른쪽(모범답안)에만 있는 줄은 <b>빠진 내용</b>입니다.</div></div>'
      + '<div class="small muted" style="margin-top:12px">줄 단위 비교입니다(줄이 하나면 문장 단위). 채점은 사람이 하는 것이므로 참고용으로만 쓰세요. 입력한 답안은 저장하지 않고, 비교는 이 브라우저 안에서만 합니다.</div>'
      + '</div>';
  }
  function jkDiffPaint() {
    const a = document.getElementById('jkDiffA'), b = document.getElementById('jkDiffB');
    const host = document.getElementById('jkDiffOut');
    if (!a || !b || !host) return null;
    const ws = !!($('#jkDiffWS') || {}).checked;
    const data = jkDiffRun(a.value, b.value, ws);
    if (!data.ops.length) {
      host.innerHTML = '<div class="jk-diff-empty">비교할 내용이 없습니다. 내 답안과 모범답안을 채워 주세요.</div>';
      return data;
    }
    const essay = (EXTRA.essay || []).find(e => e.id === jkToolState.diff.essay);
    let kw = '';
    if (essay && (essay.keys || []).length) {
      const mine = String(a.value || '').replace(/\s+/g, '');
      kw = '<div class="jk-kw-row">' + essay.keys.map(k => {
        const hit = mine.indexOf(String(k).replace(/\s+/g, '')) >= 0;
        return '<span class="jk-kw ' + (hit ? 'hit' : 'miss') + '">' + esc(k) + '</span>';
      }).join('') + '</div>';
    }
    const rows = data.ops.map(o => '<div class="jk-dl-row ' + (o[0] === '=' ? 'eq' : o[0] === '-' ? 'del' : 'add') + '">'
      + '<span class="jk-dl-k">' + (o[0] === '=' ? '·' : o[0] === '-' ? '−' : '+') + '</span><span>' + esc(o[1]) + '</span></div>').join('');
    host.innerHTML = '<div class="jk-diff-sum"><span>일치 <b>' + data.eq + '</b>줄</span>'
      + '<span style="color:var(--bad)">내 답만 <b>' + data.del + '</b>줄</span>'
      + '<span style="color:var(--ok)">모범답안에만 <b>' + data.add + '</b>줄</span>'
      + '<span>일치율 <b>' + data.rate + '%</b></span>'
      + (data.n >= JK_DIFF_MAX || data.m >= JK_DIFF_MAX ? '<span class="small muted">앞 ' + JK_DIFF_MAX + '줄만 비교했습니다</span>' : '')
      + '</div>' + kw + '<div class="jk-diff-out">' + rows + '</div>';
    return data;
  }
  function jkDiffCopy() {
    const a = document.getElementById('jkDiffA'), b = document.getElementById('jkDiffB');
    if (!a || !b) return;
    const ws = !!($('#jkDiffWS') || {}).checked;
    const data = jkDiffRun(a.value, b.value, ws);
    const lines = data.ops.filter(o => o[0] !== '=').map(o => (o[0] === '-' ? '− 내 답: ' : '+ 모범: ') + o[1]);
    const txt = lines.length ? lines.join('\n') : '일치하는 줄만 있습니다.';
    const done = (ok) => {
      const btn = document.querySelector('[data-jk-diff-copy]');
      if (!btn) return;
      const t = btn.textContent;
      btn.textContent = ok ? '복사됨' : '길게 눌러 복사';
      setTimeout(() => { btn.textContent = t; }, 1500);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => done(true)).catch(() => done(false));
    else done(false);
  }

  /* ---------- 8. 도구 — 공학용 계산기 ---------- */
  function jkFact(n) {
    if (n < 0 || Math.abs(n - Math.round(n)) > 1e-9 || n > 170) throw new Error('팩토리얼은 0~170의 정수만');
    let r = 1; for (let i = 2; i <= Math.round(n); i++) r *= i; return r;
  }
  function jkFn(name, v, deg) {
    const d2r = deg ? Math.PI / 180 : 1, r2d = deg ? 180 / Math.PI : 1;
    switch (name) {
      case 'sin': return Math.sin(v * d2r);
      case 'cos': return Math.cos(v * d2r);
      case 'tan': return Math.tan(v * d2r);
      case 'asin': return Math.asin(v) * r2d;
      case 'acos': return Math.acos(v) * r2d;
      case 'atan': return Math.atan(v) * r2d;
      case 'ln': return Math.log(v);
      case 'log': return Math.log10(v);
      case 'log2': return Math.log2(v);
      case 'sqrt': return Math.sqrt(v);
      case 'abs': return Math.abs(v);
      case 'exp': return Math.exp(v);
      case 'round': return Math.round(v);
      case 'floor': return Math.floor(v);
      case 'ceil': return Math.ceil(v);
      default: throw new Error('모르는 함수: ' + name);
    }
  }
  function jkEval(expr, deg, ansVal) {
    let s = String(expr || '').replace(/×/g, '*').replace(/÷/g, '/').replace(/[−–—]/g, '-')
      .replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/\s+/g, '');
    if (!s) throw new Error('식을 입력하세요');
    const toks = []; let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/[0-9.]/.test(c)) {
        let j = i; while (j < s.length && /[0-9.]/.test(s[j])) j++;
        const num = parseFloat(s.slice(i, j));
        if (!isFinite(num)) throw new Error('숫자 형식이 아닙니다');
        toks.push({ t: 'n', v: num }); i = j; continue;
      }
      if (/[a-zA-Z]/.test(c)) {
        let j = i; while (j < s.length && /[a-zA-Z]/.test(s[j])) j++;
        toks.push({ t: 'i', v: s.slice(i, j).toLowerCase() }); i = j; continue;
      }
      if ('+-*/^()!'.indexOf(c) >= 0) { toks.push({ t: 'o', v: c }); i++; continue; }
      throw new Error('알 수 없는 문자: ' + c);
    }
    let p = 0;
    const peek = () => toks[p];
    const eat = (v) => { const t = toks[p]; if (t && t.t === 'o' && t.v === v) { p++; return true; } return false; };
    function pe() { let v = pt(); for (;;) { if (eat('+')) v += pt(); else if (eat('-')) v -= pt(); else return v; } }
    function pt() { let v = pu(); for (;;) { if (eat('*')) v *= pu(); else if (eat('/')) { const d = pu(); v /= d; } else return v; } }
    function pu() { if (eat('-')) return -pu(); if (eat('+')) return pu(); return pp(); }
    function pp() { const b = pf(); if (eat('^')) return Math.pow(b, pu()); return b; }
    function pf() { let v = pa(); while (eat('!')) v = jkFact(v); return v; }
    function pa() {
      const t = peek();
      if (!t) throw new Error('식이 끝나지 않았습니다');
      if (t.t === 'n') { p++; return t.v; }
      if (t.t === 'i') {
        p++;
        const name = t.v;
        if (name === 'pi') return Math.PI;
        if (name === 'e') return Math.E;
        if (name === 'ans') return Number(ansVal) || 0;
        if (eat('(')) { const v = pe(); if (!eat(')')) throw new Error('괄호를 닫으세요'); return jkFn(name, v, deg); }
        const nx = peek();
        if (nx && nx.t === 'n') { p++; return jkFn(name, nx.v, deg); }
        throw new Error('함수는 괄호로 감싸세요: ' + name + '(…)');
      }
      if (t.t === 'o' && t.v === '(') { p++; const v = pe(); if (!eat(')')) throw new Error('괄호를 닫으세요'); return v; }
      throw new Error('예상하지 못한 기호: ' + t.v);
    }
    const v = pe();
    if (p < toks.length) throw new Error('남은 기호: ' + toks[p].v);
    if (typeof v !== 'number' || !isFinite(v)) throw new Error('결과가 숫자가 아닙니다');
    return v;
  }
  function jkNum(v) {
    if (!isFinite(v)) return '∞';
    if (Math.abs(v) < 1e-12) return '0';
    if (Number.isInteger(v) && Math.abs(v) < 1e15) return String(v);
    const a = Math.abs(v);
    if (a < 1e-5 || a >= 1e15) return v.toExponential(6).replace(/e\+?(-?)(\d+)/, 'e$1$2');
    return String(Number(v.toPrecision(12)));
  }
  const JK_KEYS = [
    ['sin(', 'sin', 'fn'], ['cos(', 'cos', 'fn'], ['tan(', 'tan', 'fn'], ['ln(', 'ln', 'fn'], ['log(', 'log', 'fn'],
    ['(', '(', 'fn'], [')', ')', 'fn'], ['sqrt(', '√', 'fn'], ['^', 'xʸ', 'fn'], ['!', 'n!', 'fn'],
    ['7', '7'], ['8', '8'], ['9', '9'], ['/', '÷', 'op'], ['C', 'C', 'fn'],
    ['4', '4'], ['5', '5'], ['6', '6'], ['*', '×', 'op'], ['⌫', '⌫', 'fn'],
    ['1', '1'], ['2', '2'], ['3', '3'], ['-', '−', 'op'], ['pi', 'π', 'fn'],
    ['0', '0'], ['.', '.'], ['ans', 'Ans', 'fn'], ['+', '+', 'op'], ['=', '=', 'eq'],
  ];
  function jkCalcHTML() {
    const c = jkToolState.calc;
    return '<div class="jk-calc">'
      + '<div class="jk-calc-top"><span class="jk-seg" role="group" aria-label="각도 단위">'
      + '<button data-jk-deg="1" class="' + (c.deg ? 'on' : '') + '">DEG</button>'
      + '<button data-jk-deg="0" class="' + (c.deg ? '' : 'on') + '">RAD</button></span>'
      + '<span class="jk-ans">Ans <b id="jkAns">' + jkNum(c.ans) + '</b></span></div>'
      + '<input id="jkExpr" class="jk-expr" inputmode="text" autocomplete="off" spellcheck="false" aria-label="계산식"'
      + ' placeholder="예: sin(30)+2^3·sqrt(9)" value="' + esc(c.expr) + '">'
      + '<div class="jk-prev idle" id="jkPrev">식을 입력하면 결과가 바로 보입니다. Enter = 계산</div>'
      + '<div class="jk-keys">' + JK_KEYS.map(([ins, label, cls]) =>
        '<button class="jk-key ' + (cls || '') + '" data-jk-ins="' + esc(ins) + '">' + esc(label) + '</button>').join('') + '</div>'
      + '<div class="jk-hist-head">계산 기록<button class="jk-mini" data-jk-hist-clear="1">지우기</button></div>'
      + '<div class="jk-hist" id="jkHist">' + jkHistHTML() + '</div>'
      + '<div class="small muted" style="margin-top:12px">공식 감각 잡기용입니다 — 전기용량 C=Q/V, 시상수 τ=RC, 열효율 η=W/Q₁, 평균변화율 Δy/Δx. 실제 시험에서는 학교 규정상 허용되는 계산기만 쓰세요. 계산은 이 브라우저 안에서만 하고 기록은 기기에 남습니다.</div>'
      + '</div>';
  }
  function jkHistHTML() {
    const list = jkList('calc');
    if (!list.length) return '<div class="small muted" style="padding:6px 8px">아직 계산 기록이 없습니다.</div>';
    return list.map((h, i) => '<button class="jk-hist-row" data-jk-hist="' + i + '"><span class="jk-he">' + esc(h.e) + '</span><span class="jk-hr">= ' + esc(h.r) + '</span></button>').join('');
  }
  function jkPressIns(ins) {
    const el = document.getElementById('jkExpr');
    if (!el) return;
    if (ins === 'C') { el.value = ''; jkCalcPreview(); el.focus(); return; }
    if (ins === '⌫') {
      const s = el.selectionStart == null ? el.value.length : el.selectionStart;
      const e = el.selectionEnd == null ? s : el.selectionEnd;
      if (s !== e) el.value = el.value.slice(0, s) + el.value.slice(e);
      else if (s > 0) el.value = el.value.slice(0, s - 1) + el.value.slice(s);
      jkCalcPreview(); el.focus(); return;
    }
    if (ins === '=') { jkCalcEquals(); return; }
    const s = el.selectionStart == null ? el.value.length : el.selectionStart;
    const e = el.selectionEnd == null ? s : el.selectionEnd;
    el.value = el.value.slice(0, s) + ins + el.value.slice(e);
    const pos = s + ins.length;
    el.focus();
    try { el.setSelectionRange(pos, pos); } catch (err) { }
    jkCalcPreview();
  }
  function jkCalcPreview() {
    const el = document.getElementById('jkExpr'), out = document.getElementById('jkPrev');
    if (!el || !out) return;
    jkToolState.calc.expr = el.value;
    const v = el.value.trim();
    if (!v) { out.className = 'jk-prev idle'; out.textContent = '식을 입력하면 결과가 바로 보입니다. Enter = 계산'; return; }
    try {
      const r = jkEval(v, jkToolState.calc.deg, jkToolState.calc.ans);
      out.className = 'jk-prev';
      out.textContent = '= ' + jkNum(r);
    } catch (err) {
      out.className = 'jk-prev err';
      out.textContent = String(err.message || '계산할 수 없습니다');
    }
  }
  function jkCalcEquals() {
    const el = document.getElementById('jkExpr');
    if (!el) return;
    const v = el.value.trim();
    if (!v) return;
    try {
      const r = jkEval(v, jkToolState.calc.deg, jkToolState.calc.ans);
      jkToolState.calc.ans = r;
      const list = jkList('calc');
      list.unshift({ e: v.slice(0, 120), r: jkNum(r), at: Date.now() });
      jkSet('calc', list.slice(0, 12));
      const ans = document.getElementById('jkAns');
      if (ans) ans.textContent = jkNum(r);
      const out = document.getElementById('jkPrev');
      if (out) { out.className = 'jk-prev'; out.textContent = '= ' + jkNum(r); }
      const h = document.getElementById('jkHist');
      if (h) h.innerHTML = jkHistHTML();
    } catch (err) {
      const out = document.getElementById('jkPrev');
      if (out) { out.className = 'jk-prev err'; out.textContent = String(err.message || '계산할 수 없습니다'); }
    }
  }

  /* ---------- 9. 도구 — 단위 변환기 ---------- */
  const JK_UNITS = {
    '길이': { nm: 1e-9, 'μm': 1e-6, mm: 1e-3, cm: 1e-2, m: 1, km: 1000, in: 0.0254, ft: 0.3048, mi: 1609.344, '해리': 1852 },
    '면적': { 'mm²': 1e-6, 'cm²': 1e-4, 'm²': 1, 'km²': 1e6, ha: 1e4, '평': 3.305785, acre: 4046.8564224 },
    '부피': { mL: 1e-3, L: 1, 'cm³': 1e-3, 'm³': 1000, 'gal(US)': 3.785411784 },
    '질량': { mg: 1e-6, g: 1e-3, kg: 1, t: 1000, oz: 0.028349523125, lb: 0.45359237 },
    '속력': { 'm/s': 1, 'km/h': 1 / 3.6, 'mph': 0.44704, 'knot': 0.514444 },
    '압력': { Pa: 1, hPa: 100, kPa: 1000, bar: 1e5, atm: 101325, mmHg: 133.322387415 },
    '에너지': { J: 1, kJ: 1000, cal: 4.184, kcal: 4184, eV: 1.602176634e-19, kWh: 3.6e6, Wh: 3600 },
    '일률': { W: 1, kW: 1000, MW: 1e6, '마력(PS)': 735.49875, hp: 745.6998715822702 },
    '전하': { C: 1, mC: 1e-3, 'μC': 1e-6, nC: 1e-9 },
    '전기용량': { F: 1, mF: 1e-3, 'μF': 1e-6, nF: 1e-9, pF: 1e-12 },
    '전류': { A: 1, mA: 1e-3, 'μA': 1e-6 },
    '전압': { V: 1, mV: 1e-3, kV: 1000 },
    '저항': { 'Ω': 1, 'kΩ': 1e3, 'MΩ': 1e6 },
    '주파수': { Hz: 1, kHz: 1e3, MHz: 1e6, GHz: 1e9 },
    '각도': { rad: 1, '°': Math.PI / 180, grad: Math.PI / 200 },
    '데이터': { bit: 0.125, B: 1, KB: 1024, MB: 1048576, GB: 1073741824 },
    '시간': { ms: 1e-3, s: 1, min: 60, h: 3600, day: 86400 },
  };
  const JK_TEMP = { '°C': 1, '°F': 1, K: 1 };
  const jkUnitState = { cat: '길이', from: 'cm', to: 'm', val: '1' };
  const jkUnitList = (cat) => (cat === '온도' ? Object.keys(JK_TEMP) : Object.keys(JK_UNITS[cat] || {}));
  function jkConvert(cat, from, to, v) {
    if (cat === '온도') {
      const K = from === '°C' ? v + 273.15 : from === '°F' ? (v - 32) * 5 / 9 + 273.15 : v;
      return to === '°C' ? K - 273.15 : to === '°F' ? (K - 273.15) * 9 / 5 + 32 : K;
    }
    const c = JK_UNITS[cat]; if (!c || !(from in c) || !(to in c)) return NaN;
    return v * c[from] / c[to];
  }
  function jkUnitsHTML() {
    const cats = ['길이', '면적', '부피', '질량', '온도', '속력', '압력', '에너지', '일률', '전하', '전기용량', '전류', '전압', '저항', '주파수', '각도', '데이터', '시간'];
    const st = jkUnitState;
    if (cats.indexOf(st.cat) < 0) st.cat = '길이';
    const list = jkUnitList(st.cat);
    if (list.indexOf(st.from) < 0) st.from = list[0];
    if (list.indexOf(st.to) < 0) st.to = list[Math.min(1, list.length - 1)];
    return '<div class="jk-units">'
      + '<div class="jk-units-cats">' + cats.map(c => '<button class="jk-cat ' + (c === st.cat ? 'on' : '') + '" data-jk-cat="' + esc(c) + '">' + esc(c) + '</button>').join('') + '</div>'
      + '<div class="jk-unit-grid">'
      + '<div class="jk-unit-cell"><label>에서</label><select id="jkUnitFrom" aria-label="원래 단위">' + list.map(u => '<option value="' + esc(u) + '"' + (u === st.from ? ' selected' : '') + '>' + esc(u) + '</option>').join('') + '</select></div>'
      + '<div class="jk-unit-cell"><label>값</label><input id="jkUnitVal" inputmode="decimal" value="' + esc(st.val) + '" aria-label="변환할 값"></div>'
      + '</div>'
      + '<div class="jk-unit-mid"><button class="jk-swap" data-jk-swap="1">⇄ 단위 맞바꾸기</button></div>'
      + '<div class="jk-unit-grid">'
      + '<div class="jk-unit-cell"><label>으로</label><select id="jkUnitTo" aria-label="바꿀 단위">' + list.map(u => '<option value="' + esc(u) + '"' + (u === st.to ? ' selected' : '') + '>' + esc(u) + '</option>').join('') + '</select></div>'
      + '<div class="jk-unit-cell"><label>결과</label><div class="jk-unit-out" id="jkUnitOut"><b>—</b></div></div>'
      + '</div>'
      + '<div class="small muted" style="margin-top:12px">물리Ⅰ 접두어 실수(μF↔F, mA↔A, nm↔m), eV↔J, °↔rad를 한 화면에서 확인합니다. 데이터는 KB=1024B 기준입니다. 변환은 이 브라우저 안에서만 계산합니다.</div>'
      + '</div>';
  }
  function jkUnitPaint() {
    const val = document.getElementById('jkUnitVal');
    const out = document.getElementById('jkUnitOut');
    if (!val || !out) return;
    const st = jkUnitState;
    st.val = val.value;
    const v = parseFloat(String(val.value).replace(/,/g, ''));
    if (!isFinite(v)) { out.innerHTML = '<b>—</b><span>숫자를 입력하세요</span>'; return; }
    const r = jkConvert(st.cat, st.from, st.to, v);
    const one = jkConvert(st.cat, st.from, st.to, 1);
    out.innerHTML = '<b>' + esc(jkNum(r)) + '</b><span>' + esc(st.to) + '</span>'
      + '<button class="jk-mini" data-jk-copyval="' + esc(jkNum(r)) + '">복사</button>'
      + '<div class="small muted" style="width:100%">1 ' + esc(st.from) + ' = ' + esc(jkNum(one)) + ' ' + esc(st.to) + '</div>';
  }

  /* ---------- 10. 도구 시트 본문 연결 ---------- */
  TOOLS.diff = ['compare', '서술형 답안 비교', '내 답 vs 모범답안 · 줄 단위'];
  TOOLS.calc = ['target', '공학용 계산기', '삼각·로그·거듭제곱 · 계산 기록'];
  TOOLS.units = ['compare', '단위 변환기', 'μF↔F · eV↔J · °↔rad'];
  TOOLS.storage = ['archive', '데이터 관리', '저장량 확인 · 항목별 초기화'];

  function jkToolSheetBody(k, opt) {
    jkToolState.last = k;
    if (k === 'storage') return jkStorageHTML();
    if (k === 'diff') return jkDiffHTML();
    if (k === 'calc') return jkCalcHTML();
    if (k === 'units') return jkUnitsHTML();
    return '';
  }

  /* ---------- 11. 이벤트 ---------- */
  document.addEventListener('keydown', (e) => {
    if (jkPalNode) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); jkPalClose(); return; }
      if (e.key === 'ArrowDown') { e.preventDefault(); jkPalMove(1); return; }
      if (e.key === 'ArrowUp') { e.preventDefault(); jkPalMove(-1); return; }
      if (e.key === 'Enter') { e.preventDefault(); jkPalGo(jkPalRowsCache[jkPalSel]); return; }
      if (e.key === 'Tab') { e.preventDefault(); const i = document.getElementById('jkPalQ'); if (i) i.focus(); return; }
      return;
    }
    if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'k') {
      e.preventDefault(); jkPalOpen(); return;
    }
  }, true);

  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!t || !t.closest) return;
    if (t === jkPalNode) { jkPalClose(); return; }
    const open = t.closest('[data-jk-palette]');
    if (open) { e.preventDefault(); jkPalOpen(); return; }
    const row = t.closest('[data-jk-row]');
    if (row && jkPalNode) { jkPalGo(jkPalRowsCache[Number(row.getAttribute('data-jk-row'))]); return; }

    const pin = t.closest('[data-jk-pin]');
    if (pin) {
      e.preventDefault();
      const spec = pin.getAttribute('data-jk-pin');
      // 핀은 '어느 탭에서 보던 회차인지'까지 기억한다 — 플레이어에서 누르면 지금 탭, 홈 카드에서 누르면 카드의 탭.
      const tab = pin.getAttribute('data-jk-pintab') || (spec.indexOf('lec:') === 0 ? state.tab : null);
      const on = jkTogglePin(spec, tab);
      pin.classList.toggle('on', on);
      pin.setAttribute('aria-pressed', on ? 'true' : 'false');
      pin.setAttribute('aria-label', on ? '핀 해제' : '핀 고정');
      if (pin.classList.contains('btn')) {
        pin.classList.toggle('btn-pri', on);
        pin.innerHTML = ic('star', on ? 'fill' : '') + (on ? '핀 고정됨' : '핀');
      } else if (pin.classList.contains('icon-btn')) {
        pin.style.color = on ? 'var(--acc)' : '';
        pin.innerHTML = ic('star', on ? 'fill' : '');
      } else {
        pin.innerHTML = ic('star', on ? 'fill' : '');
      }
      jkRepaintHome();
      return;
    }

    const c = t.closest('[data-jk-cat]');
    if (c) { jkUnitState.cat = c.getAttribute('data-jk-cat'); jkToolState.last = 'units'; const b = document.getElementById('toolBody'); if (b) b.innerHTML = jkUnitsHTML(); jkUnitPaint(); return; }
    if (t.closest('[data-jk-swap]')) {
      const f = document.getElementById('jkUnitFrom'), to = document.getElementById('jkUnitTo');
      if (!f || !to) return;
      const tmp = jkUnitState.from; jkUnitState.from = jkUnitState.to; jkUnitState.to = tmp;
      f.value = jkUnitState.from; to.value = jkUnitState.to;
      jkUnitPaint(); return;
    }
    const cv = t.closest('[data-jk-copyval]');
    if (cv) {
      const v = cv.getAttribute('data-jk-copyval');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(() => { cv.textContent = '복사됨'; setTimeout(() => { cv.textContent = '복사'; }, 1300); });
      return;
    }

    if (t.closest('[data-jk-deg]')) {
      const d = t.closest('[data-jk-deg]');
      jkToolState.calc.deg = d.getAttribute('data-jk-deg') === '1';
      d.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === d));
      jkCalcPreview(); return;
    }
    const ins = t.closest('[data-jk-ins]');
    if (ins) { jkPressIns(ins.getAttribute('data-jk-ins')); return; }
    const hist = t.closest('[data-jk-hist]');
    if (hist) {
      const h = jkList('calc')[Number(hist.getAttribute('data-jk-hist'))];
      if (h) { const el = document.getElementById('jkExpr'); if (el) { el.value = h.e; jkCalcPreview(); el.focus(); } }
      return;
    }
    if (t.closest('[data-jk-hist-clear]')) { jkSet('calc', []); const h = document.getElementById('jkHist'); if (h) h.innerHTML = jkHistHTML(); return; }

    if (t.closest('[data-jk-diff-run]')) { jkDiffPaint(); return; }
    if (t.closest('[data-jk-diff-load]')) {
      const pick = document.getElementById('jkDiffPick');
      const id = pick ? pick.value : '';
      jkToolState.diff.essay = id;
      const es = (EXTRA.essay || []).find(x => x.id === id);
      const b = document.getElementById('jkDiffB');
      if (es && b) { b.value = String(es.model || ''); jkDiffPaint(); }
      return;
    }
    if (t.closest('[data-jk-diff-clear]')) {
      ['jkDiffA', 'jkDiffB'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
      const out = document.getElementById('jkDiffOut');
      if (out) out.innerHTML = '<div class="jk-diff-empty">지웠습니다. 내 답안과 모범답안을 다시 채워 주세요.</div>';
      return;
    }
    if (t.closest('[data-jk-diff-copy]')) { jkDiffCopy(); return; }

    const kd = t.closest('[data-jk-key-del]');
    if (kd) {
      const key = kd.getAttribute('data-jk-key-del');
      const cell = kd.closest('.jk-st-act');
      if (cell) cell.innerHTML = '<button class="jk-mini bad" data-jk-key-yes="' + esc(key) + '">정말 지우기</button>'
        + '<button class="jk-mini" data-jk-key-no="1">취소</button>';
      return;
    }
    const ky = t.closest('[data-jk-key-yes]');
    if (ky) {
      try { localStorage.removeItem(ky.getAttribute('data-jk-key-yes')); } catch (err) { }
      jkReloadState(); jkPalCache = null; jkRepaintTool(); return;
    }
    if (t.closest('[data-jk-key-no]')) { jkRepaintTool(); return; }

    if (t.closest('[data-jk-wipe]')) {
      const act = document.getElementById('jkWipeAct');
      if (act) act.innerHTML = '<button class="jk-mini bad" data-jk-wipe-yes="1">모두 지우기</button>'
        + '<button class="jk-mini" data-jk-wipe-no="1">취소</button>';
      return;
    }
    if (t.closest('[data-jk-wipe-yes]')) {
      jkClearAll();
      jkRepaintTool();
      const host = document.getElementById('jkWipeAct');
      if (host) host.innerHTML = '<span class="small muted">지웠습니다 · 이 브라우저의 기록 0건</span>';
      return;
    }
    if (t.closest('[data-jk-wipe-no]')) {
      const act = document.getElementById('jkWipeAct');
      if (act) act.innerHTML = '<button class="jk-mini bad" data-jk-wipe="1">전체 삭제</button>';
      return;
    }
  }, true);

  document.addEventListener('input', (e) => {
    const id = e.target && e.target.id;
    if (id === 'jkExpr') { jkCalcPreview(); return; }
    if (id === 'jkUnitVal') { jkUnitPaint(); return; }
    if (id === 'jkDiffA' || id === 'jkDiffB') { clearTimeout(jkDiffTimer); jkDiffTimer = setTimeout(jkDiffPaint, 260); return; }
  }, true);
  let jkDiffTimer = null;
  document.addEventListener('change', (e) => {
    const id = e.target && e.target.id;
    if (id === 'jkUnitFrom' || id === 'jkUnitTo') {
      jkUnitState.from = document.getElementById('jkUnitFrom').value;
      jkUnitState.to = document.getElementById('jkUnitTo').value;
      jkUnitPaint(); return;
    }
    if (id === 'jkDiffPick') {
      jkToolState.diff.essay = e.target.value;
      const es = (EXTRA.essay || []).find(x => x.id === e.target.value);
      const b = document.getElementById('jkDiffB');
      if (es && b) { b.value = String(es.model || ''); jkDiffPaint(); }
      return;
    }
    if (id === 'jkDiffWS') { jkDiffPaint(); return; }
  }, true);
  document.addEventListener('keydown', (e) => {
    const t = e.target;
    if (t && t.id === 'jkExpr' && e.key === 'Enter') { e.preventDefault(); jkCalcEquals(); }
  });

  /* 도구 열기 기록 — v6의 [data-tool] 처리보다 먼저(캡처) 알아챈다. */
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!t || !t.closest) return;
    const el = t.closest('[data-tool]');
    if (el) {
      const k = el.getAttribute('data-tool');
      if (TOOLS[k]) { jkToolState.last = k; jkTouch('tool', k, null); }
    }
    const tab = t.closest('.tabs [data-tab]');
    if (tab && PL) jkTouch('lec', PL.id, tab.getAttribute('data-tab'));
  }, true);

  /* 시트가 열릴 때 장식 — openSheet 를 한 겹 감싼다(기존 동작은 그대로). */
  const jkOpenSheetOrig = openSheet;
  openSheet = function (html) {
    jkOpenSheetOrig(html);
    try { jkAfterSheet(); } catch (err) { }
  };

  /* 화면이 다시 그려질 때 장식 — #app의 직계 자식 교체만 본다. */
  let jkQ = false;
  function jkSchedule() {
    if (jkQ) return;
    jkQ = true;
    (window.requestAnimationFrame || window.setTimeout)(() => {
      jkQ = false;
      try { jkDecorateBase(); } catch (err) { }
    });
  }
  (function jkStart() {
    const app = document.getElementById('app');
    if (app && window.MutationObserver) {
      const mo = new MutationObserver(jkSchedule);
      mo.observe(app, { childList: true });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', jkSchedule);
    else jkSchedule();
    window.setTimeout(jkSchedule, 200);
    window.addEventListener('hashchange', jkSchedule);
  })();
