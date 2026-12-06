  /* ══════════════════════════════════════════════════════════════════════
     V106 — 2026-12-06 (pickle-letsgo) · 시험 신호 316건
       · #/comments 상단 「카드 보기 / 과목별 AI 블로그」 전환
       · 과목별 에디토리얼 블로그: 도입 요약 · 출제 경향 · 핵심 코멘트(네온 밑줄) · 마무리
       · 신호를 누르면 인포그래픽 316장(exam2-sig-img.deed.page/sig/<id>.webp)이 모달로 뜬다
     · v6.js의 IIFE 안(V103 뒤, 부팅 직전)에 삽입된다. 기존 함수·데이터는 읽기만 한다.
     ══════════════════════════════════════════════════════════════════════ */

  const V106_SUBJECTS = ['독서와작문', '물리학Ⅰ', '정치', '영어Ⅱ', '생명과학', '미적분Ⅰ'];
  const V106_ADVICE = {
    '독서와작문': '제목·주제는 “글 전체를 덮는가” 하나로 판정하고, 논증 지문은 주장→이유→근거→예상 반론 네 칸으로 정리하세요. 2차 범위 지문이 1차보다 어렵다고 했으니, 같은 지문을 두 번 읽되 두 번째는 문단 역할을 표시하며 읽는 것이 좋습니다.',
    '물리학Ⅰ': '공식 대입 문항이 반드시 나온다고 했습니다. 단위를 먼저 맞추고, 조건(운동 방향·기준계)을 문제지에 표시하세요. 전기용량·광전효과·경로차처럼 공식이 갈리는 지점만 따로 카드로 만들어 반복하세요.',
    '정치': '별표가 붙은 곳이 곧 답안의 뼈대입니다. 대통령제·의원내각제 비교, 국회의 권한, 헌법재판소 심판 두 가지를 표로 묶고, 조문 번호보다 주체·대상·절차를 외우세요.',
    '영어Ⅱ': '어법은 밑줄 친 표현의 문법적 역할을 먼저 판단하고, 빈칸은 절대 비우지 마세요. 간접 의문문 어순과 가정법 동사원형은 서술형으로도 나올 수 있으니 문장을 직접 써 보세요.',
    '생명과학': '분류 8단계·3역 6계는 그림을 그려 가며 외우고, 감수분열의 의의와 유전자 빈도 계산은 문제로 풀어야 늘어납니다. 별표·동그라미가 붙은 분류군만 따로 표로 정리하세요.',
    '미적분Ⅰ': '교과서 범위를 벗어나지 않는다고 했으니 예제와 연습문제가 우선입니다. 기함수·우함수 판별, 적분 상수 처리, 계산 과정 쓰기를 매 문제에서 반복하세요.'
  };
  const V106_TREND = {
    '독서와작문': '2차 범위 지문의 난도가 올라갔고, 제목·주제·주제 통합·재구성처럼 글 전체 구조를 묻는 문항이 반복됩니다. AI 관련 모의고사 지문도 예고되었습니다.',
    '물리학Ⅰ': '공식 대입형과 그래프 해석형이 중심입니다. 상대성이론·광전효과·파동의 경로차처럼 조건을 붙여 헷갈리게 만드는 문항이 반복됩니다.',
    '정치': '별표로 강조한 개념이 그대로 출제 포인트가 됩니다. 정부 형태 비교, 국회의 권한, 헌법재판소 심판, 지방자치가 축입니다.',
    '영어Ⅱ': '어법·어휘 밑줄형과 빈칸 추론이 중심이고, 같은 용법을 고르는 문항이 반복됩니다. 수행평가 제출 규정 변경도 함께 확인하세요.',
    '생명과학': '분류 단원의 암기량이 많고, 감수분열·자연선택·유전자 빈도 계산이 출제 포인트입니다. 별표·동그라미 지시가 유난히 많은 과목입니다.',
    '미적분Ⅰ': '교과서 예제·연습문제 수준에서 출제되고, 계산 과정을 요구하는 서술형이 섞입니다. 대칭성과 적분 상수 처리에서 실수가 갈립니다.'
  };

  function v106ImgUrl(id) {
    const base = (function () { try { return window.SIG_IMG_BASE || 'https://exam2-sig-img.deed.page/sig/'; } catch (e) { return ''; } })();
    return base + encodeURIComponent(id) + '.webp';
  }
  function v106TypeLabel(c) { return (CM_TYPES[c.type] || {}).label || c.type; }
  function v106Date(c) { const L = dLabel(c.date); return L.mm + '/' + L.dd + (c.p ? ' ' + c.p + '교시' : ''); }

  /* 상세 시트 안에 들어가는 인포그래픽 */
  function sigFig(c) {
    return `<figure class="cm-sigfig loading" data-sigfig="${esc(c.id)}">
      <img src="${esc(v106ImgUrl(c.id))}" alt="${esc(c.topic + ' — 시험 신호 인포그래픽')}" loading="eager" decoding="async"
           onload="this.parentNode.classList.remove('loading');this.parentNode.classList.add('ready')"
           onerror="this.parentNode.classList.remove('loading')">
      <figcaption><b>${esc(c.id.toUpperCase())}</b> 시험 신호 인포그래픽 · ${esc(c.subj)} ${esc(v106Date(c))}<span class="zoom">누르면 크게 보기 ⤢</span></figcaption>
    </figure>`;
  }

  /* 라이트박스 */
  function v106Modal(c) {
    let m = document.getElementById('cmSigModal');
    if (!m) {
      m = document.createElement('div');
      m.id = 'cmSigModal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
      m.innerHTML = '<div class="m-box"><button class="m-close" aria-label="닫기">×</button><img alt=""><div class="m-blog" id="cmSigBlog"></div><div class="m-cap"></div></div>';
      m.addEventListener('click', (e) => {
        if (e.target === m || e.target.classList.contains('m-close')) v106CloseModal();
      });
      document.body.appendChild(m);
    }
    const img = m.querySelector('img');
    img.src = v106ImgUrl(c.id);
    img.alt = c.topic + ' — ' + c.clean;
    m.querySelector('.m-cap').textContent = c.subj + ' · ' + v106Date(c) + ' · ' + v106TypeLabel(c) + ' · ' + c.id.toUpperCase();
    m.querySelector('#cmSigBlog').innerHTML = v106SigBlog(c);
    m.setAttribute('data-on', '1');
    document.documentElement.classList.add('scrollhdr');
    document.documentElement.style.overflow = 'hidden';
  }
  function v106CloseModal() {
    const m = document.getElementById('cmSigModal');
    if (m) { m.setAttribute('data-on', '0'); m.querySelector('img').src = ''; }
    document.documentElement.style.overflow = '';
    document.documentElement.classList.remove('scrollhdr');
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') v106CloseModal(); });

  /* 인포그래픽 아래 시험 해설 블로그 */
  function v106SigBlog(c) {
    const rel = CM.comments.filter(x => x.lec === c.lec && x.id !== c.id).slice(0, 3);
    const neigh = CM.comments.filter(x => x.subj === c.subj && x.id !== c.id && x.importance === 'high').slice(0, 2);
    return `<div class="sigb">
      <span class="sigb-k">${esc(c.subj)} · ${esc(v106Date(c))} 시험 해설</span>
      <h3>${esc(c.topic)}</h3>
      <p class="sigb-lead">${c.importance === 'high' ? v106Neon(c.clean, 'mag') : esc(c.clean)}</p>
      <div class="sigb-note"><b>왜 중요한가</b><p>${esc(c.note || '')}</p></div>
      ${rel.length ? `<div class="sigb-rel"><b>같은 수업의 다른 신호</b><ul>${rel.map(x => `<li data-sig="${esc(x.id)}">${esc(x.clean)}<small>${esc(x.topic)}</small></li>`).join('')}</ul></div>` : ''}
      ${neigh.length ? `<div class="sigb-rel"><b>이 과목 핵심 신호</b><ul>${neigh.map(x => `<li data-sig="${esc(x.id)}">${esc(x.clean)}<small>${esc(x.topic)}</small></li>`).join('')}</ul></div>` : ''}
      <p class="sigb-more"><a href="#/lecture/${encodeURIComponent(c.lec)}/ai">이 회차 AI 해설 →</a> <a href="#/cheat">한 페이지 압축 →</a></p>
    </div>`;
  }

  /* 네온 밑줄 — 중요한 문장에 발광 밑줄 */
  function v106Neon(text, cls) { return `<span class="cm-neon ${cls || ''}">${esc(text)}</span>`; }

  /* 블로그 한 편 */
  function v106Post(subj) {
    const list = CM.comments.filter(c => c.subj === subj);
    if (!list.length) return '';
    const high = list.filter(c => (c.importance || '') === 'high');
    const byType = {};
    list.forEach(c => { byType[c.type] = (byType[c.type] || 0) + 1; });
    const fc = (CM.forecast || {})[subj] || {};
    const lead = (fc.summary || '').split('. ').slice(0, 2).join('. ').replace(/\.?$/, '.');
    const pick = (high.length ? high : list).slice()
      .sort((a, b) => (b.date + String(b.p)).localeCompare(a.date + String(a.p)))
      .slice(0, 8);
    const cls = subj === '생명과학' ? '' : subj === '정치' ? 'gold' : 'mag';
    return `<article class="cm-post" style="--c:${C[subj] || '#2dd4bf'}" data-bp-subj="${esc(subj)}">
      <span class="bp-kicker">과목별 AI 시험 신호 블로그</span>
      <h2>${esc(subj)} — <em>${esc((fc.keywords || [])[0] || (list[0] || {}).topic || '시험 신호')}</em>를 축으로</h2>
      <p class="bp-lead">${esc(lead || '')}</p>
      <div class="bp-stats">
        <span>신호 <b>${list.length}</b>건</span>
        <span>출제 예고 <b>${byType.exam || 0}</b></span>
        <span>범위 정정 <b>${byType.scope || 0}</b></span>
        <span>중요 <b>${high.length}</b></span>
        <span>회차 <b>${new Set(list.map(c => c.lec)).size}</b>개</span>
      </div>
      <h3>출제 경향</h3>
      <p class="bp-lead" style="margin:0 0 8px">${esc(V106_TREND[subj] || '')}</p>
      <div class="bp-stats">${(fc.keywords || []).slice(0, 6).map(k => `<span>${esc(k)}</span>`).join('')}</div>
      <h3>핵심 코멘트 ${pick.length}개</h3>
      ${pick.map(c => `<blockquote class="bp-quote ${c.importance === 'high' ? 'hi' : ''}" data-sig="${esc(c.id)}" role="button" tabindex="0">
        <div class="q-t">${c.importance === 'high' ? v106Neon(c.clean, cls) : esc(c.clean)}</div>
        <div class="q-m"><i>${esc(v106TypeLabel(c))}</i><span>${esc(v106Date(c))}</span><span>${esc(c.topic)}</span>
          ${c.importance === 'high' ? '<i class="hi">중요</i>' : ''}<span class="q-go">인포그래픽 →</span></div>
      </blockquote>`).join('')}
      <h3>마무리 조언</h3>
      <p class="bp-close"><b>오늘 할 일 —</b> ${esc(V106_ADVICE[subj] || '')}</p>
    </article>`;
  }

  function v106BlogHTML() {
    return `<div class="cm-blog" id="cmBlog">${V106_SUBJECTS.map(v106Post).join('')}</div>`;
  }

  function v106SetView(v) {
    store.set('cmView', v);
    const wrap = $('.cm-wrap'); if (!wrap) return;
    const cards = wrap.querySelectorAll('.cm-toolbar, .cm-grid, .sec > .sec-hd');
    if (v === 'blog') {
      wrap.querySelectorAll('.cm-toolbar, .cm-grid').forEach(el => { el.style.display = 'none'; });
      if (!wrap.querySelector('#cmBlog')) {
        const sec = wrap.querySelector('.sec'); if (sec) sec.insertAdjacentHTML('beforeend', v106BlogHTML());
      }
      const b = wrap.querySelector('#cmBlog'); if (b) b.style.display = '';
      wrap.querySelectorAll('.cm-wrap > .sec').forEach((s, i) => { if (i > 0) s.style.display = 'none'; });
    } else {
      wrap.querySelectorAll('.cm-toolbar, .cm-grid').forEach(el => { el.style.display = ''; });
      const b = wrap.querySelector('#cmBlog'); if (b) b.style.display = 'none';
      wrap.querySelectorAll('.cm-wrap > .sec').forEach(s => { s.style.display = ''; });
    }
    $$('.cm-vtab').forEach(b => b.classList.toggle('on', b.getAttribute('data-cmv') === v));
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function v106Tabs() {
    const wrap = $('.cm-wrap'); if (!wrap) return;
    if (!wrap.querySelector('.cm-vtabs')) {
      const bar = document.createElement('div');
      bar.className = 'cm-vtabs';
      bar.innerHTML = `<button class="cm-vtab" data-cmv="cards">카드 보기 <b>${CM.comments.length}</b></button>` +
        `<button class="cm-vtab" data-cmv="blog">과목별 AI 블로그 <b>6</b></button>` +
        `<span class="cm-vhint">신호를 누르면 인포그래픽 이미지가 뜹니다 · ${CM.comments.length}장</span>`;
      const head = wrap.querySelector('.course-head');
      if (head) head.insertAdjacentElement('afterend', bar);
    }
    v106SetView(store.get('cmView', 'cards') === 'blog' ? 'blog' : 'cards');
  }

  document.addEventListener('click', (e) => {
    const t = e.target; if (!t || !t.closest) return;
    const tab = t.closest('[data-cmv]');
    if (tab) { e.preventDefault(); v106SetView(tab.getAttribute('data-cmv')); return; }
    const q = t.closest('[data-sig]');
    if (q) {
      const c = CM.comments.find(x => x.id === q.getAttribute('data-sig'));
      if (c) { e.preventDefault(); v106Modal(c); return; }
    }
    const fig = t.closest('[data-sigfig]');
    if (fig) {
      const c = CM.comments.find(x => x.id === fig.getAttribute('data-sigfig'));
      if (c) { e.preventDefault(); v106Modal(c); }
    }
  });

  function v106After(h) {
    try {
      if (String(h || '').indexOf('#/comments') === 0) v106Tabs();
    } catch (e) { }
  }
  /* V106_END */
