(() => {
  const topics = Array.isArray(window.STUDY_TOPICS) ? window.STUDY_TOPICS : [];
  const root = document.getElementById('app-root');
  if (!root) return;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const view = document.body.dataset.view || 'topic';
  const topicId = document.body.dataset.topic;
  const rootPrefix = document.body.dataset.root || '';
  const homeUrl = `${rootPrefix}manus-q-index.html`;
  const topicsUrl = `${rootPrefix}topics/`;
  const art = glyph => `<div class="hero-art" aria-hidden="true"><div class="art-orbit"></div><div class="art-disc"><span class="art-glyph">${esc(glyph || '文')}</span></div><div class="art-caption">field notes<br>study edition</div></div>`;
  const head = home => `<div class="progress-track" aria-hidden="true"><span data-progress></span></div><header class="site-head"><div class="site-head-inner"><a class="wordmark" href="${esc(homeUrl)}">FIELD NOTES / KOREAN STUDY</a><a class="head-link" href="${home ? '#topics' : esc(homeUrl)}">${home ? 'TOPICS ↓' : '전체 주제 ↗'}</a></div></header>`;

  if (view === 'home') {
    const cards = topics.map((t, i) => `<a class="topic-card reveal" href="${esc(topicsUrl + t.slug + '/manus-q-index.html')}" data-glyph="${esc(t.glyph || '文')}"><small>${esc(t.category)} · ${String(i + 1).padStart(2, '0')}</small><span class="card-arrow" aria-hidden="true">↗</span><h2>${esc(t.title)}</h2><p>${esc(t.lede)}</p></a>`).join('');
    root.innerHTML = `${head(true)}<header class="hero"><div class="hero-copy reveal"><p class="eyebrow">주제별 학습 아카이브 · 2026</p><h1 class="display">읽고,<br>연결하고,<br>기록하다.</h1><p class="lede">개념의 뼈대, 한 걸음 더 들어간 해석, 핵심 필기를 모았습니다. 주제가 다르면 페이지도 나누어, 각 앱을 독립된 작은 서재처럼 구성했습니다.</p><div class="hero-meta"><span>${topics.length} independent topics</span><span>concept · depth · notes</span></div></div>${art('文')}</header><main><section class="editorial-section" id="topics"><div class="section-head"><span class="section-index">01 / INDEX</span><h2 class="section-title">주제별 작은 서재</h2><p class="section-intro">확인된 학습 주제만 개념·심화·필기 중심으로 다시 정리했습니다. 원본 사진은 싣지 않았고, 주제가 불분명한 자료는 임의로 끼워 넣지 않았습니다.</p></div><div class="topic-grid">${cards}</div></section><section class="source-block"><h2>읽는 흐름</h2><p>각 페이지는 핵심 개념 → 심화 설명 → 필기 노트 순서로 구성됩니다. 근거가 된 공공기관·백과사전·학술 자료는 페이지 하단에서 확인할 수 있습니다.</p></section></main><footer class="site-foot"><span>FIELD NOTES / KOREAN STUDY</span><span>개념 · 심화 · 필기</span></footer>`;
    return;
  }

  const t = topics.find(item => item.slug === topicId || item.id === topicId);
  if (!t) {
    root.innerHTML = `${head(false)}<section class="editorial-section"><p class="eyebrow">PAGE NOT FOUND</p><h1 class="section-title">주제를 찾을 수 없습니다.</h1><p><a href="${esc(homeUrl)}">전체 주제로 돌아가기</a></p></section>`;
    return;
  }
  document.body.dataset.tone = t.tone || 'ember';
  document.title = `${t.title} | 개념·심화·필기`;
  const concepts = (t.core_concepts || []).map((item, i) => `<article class="feature reveal"><span class="feature-label">CONCEPT / ${String(i + 1).padStart(2, '0')}</span><h3>${esc(item.heading)}</h3><p>${esc(item.body)}</p></article>`).join('');
  const advanced = (t.advanced || []).map((item, i) => `<article class="feature reveal"><span class="feature-label">READ DEEPER / ${String(i + 1).padStart(2, '0')}</span><h3>${esc(item.heading)}</h3><p>${esc(item.body)}</p></article>`).join('');
  const notes = (t.notes || []).map((note, i) => `<div class="note-row reveal"><span class="note-term">NOTE ${String(i + 1).padStart(2, '0')}</span><p>${esc(note)}</p></div>`).join('');
  const sources = (t.sources || []).map(source => `<li><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.title)}</a> — ${esc(source.supports)}</li>`).join('');
  root.innerHTML = `${head(false)}<header class="hero"><div class="hero-copy reveal"><p class="eyebrow">${esc(t.category)} · ${esc(t.edition || 'STUDY EDITION')}</p><h1 class="display">${esc(t.title)}</h1><p class="lede">${esc(t.lede)}</p><div class="hero-meta"><span>개념</span><span>심화</span><span>필기</span></div></div>${art(t.glyph)}</header><nav class="topic-nav" aria-label="페이지 안에서 이동"><a href="#concepts">개념</a><a href="#advanced">심화 읽기</a><a href="#notes">필기 노트</a><a href="#sources">출처</a></nav><main><section class="editorial-section" id="concepts"><div class="section-head"><span class="section-index">01 / CONCEPT</span><h2 class="section-title">개념의 뼈대</h2><p class="section-intro">작품·주제를 읽을 때 먼저 잡아야 할 핵심 개념입니다.</p></div><div class="columns">${concepts}</div></section><section class="editorial-section" id="advanced"><div class="section-head"><span class="section-index">02 / DEPTH</span><h2 class="section-title">한 겹 더 읽기</h2><p class="section-intro">표면적 설명을 넘어 맥락과 표현이 어떻게 이어지는지 살펴봅니다.</p></div><div class="columns">${advanced}</div></section><section class="editorial-section" id="notes"><div class="section-head"><span class="section-index">03 / NOTES</span><h2 class="section-title">필기 노트</h2><p class="section-intro">핵심 내용을 다시 쓰고, 문맥을 잇는 필기만 남겼습니다.</p></div><div class="note-list">${notes}</div></section><section class="source-block editorial-section" id="sources"><span class="section-index">04 / SOURCES</span><h2>참고한 자료</h2><ul>${sources}</ul><p class="small-note">이 페이지는 복습용 학습 정리입니다. 수업 자료의 출처를 확인하고, 해석에 차이가 있을 수 있는 내용은 해당 출처의 설명을 함께 보세요.</p></section></main><footer class="site-foot"><a href="../../manus-q-index.html">← 주제 목록으로</a><span>원본 사진·개인 기록은 페이지에 포함하지 않음</span></footer>`;
})();
