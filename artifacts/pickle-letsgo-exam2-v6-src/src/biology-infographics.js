  // BIOLOGY_INFO is verified, anonymized educational summary data loaded by build_v6.py.
  const BIO_PANELS = (typeof BIOLOGY_INFO !== 'undefined' && Array.isArray(BIOLOGY_INFO.panels)) ? BIOLOGY_INFO.panels : [];
  const bioText = (value) => esc(String(value || '')).replace(/\n/g, '<br>');
  function bioPanelMarkup(p, i) {
    const body = p.kind === 'flow' ? `<div class="bio-flow">${p.nodes.map((n, j) => `<div class="bio-node"><span>${String(j + 1).padStart(2, '0')}</span><b>${bioText(n)}</b></div>${j < p.nodes.length - 1 ? '<i class="bio-arrow" aria-hidden="true">→</i>' : ''}`).join('')}</div>`
      : p.kind === 'compare' ? `<div class="bio-compare">${p.columns.map(c => `<section class="bio-compare-col ${c.tone}"><h3>${bioText(c.label)}</h3><ul>${c.items.map(x => `<li>${bioText(x)}</li>`).join('')}</ul></section>`).join('')}</div>`
      : p.kind === 'matrix' ? `<div class="bio-table-wrap"><table class="bio-table"><thead><tr>${p.headers.map(h => `<th scope="col">${bioText(h)}</th>`).join('')}</tr></thead><tbody>${p.rows.map(r => `<tr>${r.map((x, j) => `<${j === 0 ? 'th scope="row"' : 'td'}>${bioText(x)}</${j === 0 ? 'th' : 'td'}>`).join('')}</tr>`).join('')}</tbody></table></div>`
      : p.kind === 'branch' ? `<div class="bio-branch"><div class="bio-node bio-root"><span>01</span><b>${bioText(p.nodes[0])}</b></div><div class="bio-branch-line" aria-hidden="true"></div><div class="bio-node bio-middle"><span>02</span><b>${bioText(p.nodes[1])}</b></div><div class="bio-branch-line" aria-hidden="true"></div><div class="bio-branch-leaves">${p.nodes.slice(2).map((n, j) => `<div class="bio-node"><span>${String(j + 3).padStart(2, '0')}</span><b>${bioText(n)}</b></div>`).join('')}</div></div>`
      : `<ol class="bio-timeline">${p.steps.map((s, j) => `<li><span>${String(j + 1).padStart(2, '0')}</span><div><b>${bioText(s.label)}</b><p>${bioText(s.detail)}</p></div></li>`).join('')}</ol>`;
    const refs = Array.isArray(p.source_refs) ? p.source_refs : [];
    const notes = `${p.scope_note ? `<aside class="bio-scope"><span class="bio-scope-label">${bioText(p.scope_label || '복습 안내')}</span><p>${bioText(p.scope_note)}</p></aside>` : ''}${refs.length ? `<p class="bio-sources"><b>익명 요약 출처</b> ${refs.map(r => `${bioText(r.app_id)} · 카드 ${bioText(r.card_no)}`).join(' / ')}</p>` : ''}`;
    return `<article class="bio-panel bio-${p.kind}" style="--bio-index:${i}"><div class="bio-panel-head"><span class="bio-eyebrow">${bioText(p.eyebrow)}</span><span class="bio-panel-no">0${i + 1}</span></div><h2>${bioText(p.title)}</h2><p class="bio-summary">${bioText(p.summary)}</p>${body}${notes}</article>`;
  }
  function biologyInfographicsView() {
    return `${chrome('#/bio-infographics')}<main class="wrap bio-page"><section class="bio-hero"><span class="eyebrow">BIOLOGY VISUAL REVIEW</span><h1 class="course-title">생명과학 <em>핵심 인포그래픽</em></h1><p class="lead muted">검증된 익명 학습 요약을 흐름도·비교표·판정 매트릭스로 다시 읽습니다. 각 패널의 범위 안내와 익명 출처를 함께 확인하세요. 출제 빈도나 출제 보장을 뜻하지 않습니다.</p><div class="bio-hero-meta"><span class="badge">${BIO_PANELS.length}개 패널</span><span class="badge">익명 교육 요약만 사용</span></div></section><section class="bio-grid" aria-label="생명과학 인포그래픽 패널">${BIO_PANELS.map(bioPanelMarkup).join('')}</section></main>${footer()}`;
  }

  // Keep the feature isolated from the shared v6.js navigation/router surface.
  const bioChromeBase = chrome;
  chrome = function (route) {
    const html = bioChromeBase(route);
    const link = '<a href="#/bio-infographics"' + (route.startsWith('#/bio-infographics') ? ' class="on"' : '') + '>생명 인포</a>';
    let out = html.replace('</nav></div></header>', link + '</nav></div></header>');
    return out.replace(/(<nav class="tabbar"[^>]*>)([\s\S]*?)(<\/nav>)/, '$1$2' + link + '$3');
  };
  const bioRouteBase = route;
  route = function () {
    if ((location.hash || '#/') === '#/bio-infographics') {
      closeSheet();
      state.base = '#/bio-infographics';
      $('#app').innerHTML = biologyInfographicsView();
      window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
      try { mobTabSync(); } catch (e) { }
      return;
    }
    bioRouteBase();
  };
