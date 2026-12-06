  /* ══════════════════════════════════════════════════════════════════════
     V107 — 2026-12-06 (pickle-letsgo) · 암기 가림막 7모드 · 2028 5등급제 계산기
              · 정밀 카운트다운 + 앰비언트 라이트 · 한 페이지 5버전 + 마인드맵
       · v6/v99/v103의 함수를 대신 그리는 레이어. 기존 데이터는 읽기만 한다.
     ══════════════════════════════════════════════════════════════════════ */

  const V107 = { maskMode: 'blur', maskOpen: {}, opSubj: null, opVer: 'v1' };

  /* =====================================================================
     1) 암기 가림막 — 7가지 방식
     ===================================================================== */
  const V107_MASKS = [
    ['blur', '가우시안 블러', '답을 흐리게 — 눌러서 또렷하게'],
    ['cell', '빨간 셀로판', '셀로판 너머로 — 눌러서 걷기'],
    ['bar', '검은 마스킹 바', '줄마다 가림막 — 눌러서 열기'],
    ['choseong', '초성 힌트', '첫 글자만 — 나머지는 직접'],
    ['blank', '빈칸 ( )', '답 길이만 보이는 빈칸'],
    ['curtain', '커튼 걷기', '오른쪽으로 밀어서 공개'],
    ['all', '전체 보기', '모두 한 번에 공개 / 다시 가리기'],
  ];
  function v107MaskAnswer(c, mode, open) {
    const a = esc(c.a + (c.f ? ' · ' + c.f : ''));
    const raw = String(c.a + (c.f ? ' · ' + c.f : ''));
    if (open) return `<div class="mk-ans open" data-mk-ans>${a}</div>`;
    if (mode === 'cell') return `<div class="mk-ans mk-cell" data-mk-ans>${a}</div>`;
    if (mode === 'bar') return `<div class="mk-ans mk-bar" data-mk-ans>${a}</div>`;
    if (mode === 'choseong') {
      const hint = raw.split(/(\s+)/).map(w => /^\s+$/.test(w) ? w : (w.length > 0 ? w[0] + '○'.repeat(Math.max(0, w.length - 1)) : w)).join('');
      return `<div class="mk-ans mk-chos" data-mk-ans>${esc(hint)}</div>`;
    }
    if (mode === 'blank') {
      const n = Math.min(18, Math.max(3, raw.replace(/\s/g, '').length));
      return `<div class="mk-ans mk-blank" data-mk-ans>（${'　'.repeat(n)}）<small>${n}글자</small></div>`;
    }
    if (mode === 'curtain') return `<div class="mk-ans mk-curtain" data-mk-ans><span>${a}</span><i></i></div>`;
    return `<div class="mk-ans mk-blur" data-mk-ans>${a}</div>`;
  }
  function v107MaskCard(c, i, total) {
    const open = !!V107.maskOpen[i];
    return `<div class="mk-card" id="mkCard" data-mk-card>
      <div class="mk-top"><span class="chip">${esc(maskState.subj)} · <b>${i + 1}</b>/${total}</span>
        <span class="mk-mode">${esc((V107_MASKS.find(m => m[0] === V107.maskMode) || ['', ''])[1])}</span></div>
      <div class="mk-q">${esc(c.q)}</div>
      ${v107MaskAnswer(c, V107.maskMode, open)}
      <div class="mk-tip">${open ? '다시 누르면 가려집니다.' : '먼저 답을 떠올린 뒤 카드를 누르세요.'}</div>
    </div>`;
  }
  function v107MaskBody() {
    const s = maskState.subj;
    const cards = (PRO_SUB[s] || {}).cards || [];
    const i = Math.min(maskState.i, Math.max(0, cards.length - 1));
    const c = cards[i] || { q: '카드가 없습니다', a: '' };
    return `<div class="mk-modes" role="group" aria-label="가림막 방식">
        ${V107_MASKS.map(([k, t, d]) => `<button class="mk-mbtn ${V107.maskMode === k ? 'on' : ''}" data-mk-mode="${k}" title="${esc(d)}">${esc(t)}</button>`).join('')}
      </div>
      <div class="mk-row"><button class="mk-mini" data-mk-all="1">전체 ${V107.maskMode === 'all' ? '다시 가리기' : '보기'}</button>
        <span class="mk-note">${esc((V107_MASKS.find(m => m[0] === V107.maskMode) || ['', '', ''])[2])}</span></div>
      ${v107MaskCard(c, i, cards.length)}
      <div class="mk-nav">
        <button class="btn btn-sm" data-mask="prev">${ic('arrowL')}</button>
        <button class="btn btn-sm" data-mask="next">${ic('arrowR')}</button>
        <span class="mk-pos">${i + 1} / ${cards.length}</span>
      </div>`;
  }

  /* =====================================================================
     2) 2028 대입 5등급제 계산기
     ===================================================================== */
  const V107_G5 = [[10, 1], [34, 2], [66, 3], [90, 4], [100, 5]];
  const V107_G9 = [[4, 1], [11, 2], [23, 3], [40, 4], [60, 5], [77, 6], [89, 7], [96, 8], [100, 9]];
  const V107_SCORE = { v: store.get('gscore', {}) || {}, mode: store.get('gmode', 'score') || 'score' };
  function v107Erf(x) {
    const s = x < 0 ? -1 : 1; x = Math.abs(x);
    const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741, a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911;
    const t = 1 / (1 + p * x);
    const y = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
    return s * y;
  }
  function v107Pct(score) {
    // 평균 65·표준편차 15를 가정한 정규분포 근사 — 100점에 가까울수록 상위.
    const z = (Number(score) - 65) / 15;
    const upper = 0.5 * (1 - v107Erf(z / Math.SQRT2));   // 상위 비율(%)
    return Math.min(100, Math.max(0.1, upper * 100));
  }
  function v107Grade5(p) { for (const [cut, g] of V107_G5) if (p <= cut) return g; return 5; }
  function v107Grade9(p) { for (const [cut, g] of V107_G9) if (p <= cut) return g; return 9; }
  function v107ScoreHTML() {
    const subs = ORDER.filter(s => EXAM_SUBJECTS.includes(s));
    const mode = V107_SCORE.mode;
    const rows = subs.map(s => {
      const v = V107_SCORE.v[s];
      const num = Number(v);
      const ok = v !== '' && v != null && !Number.isNaN(num);
      const p = ok ? (mode === 'pct' ? num : v107Pct(num)) : null;
      return `<div class="g5-row" data-g5-row="${esc(s)}">
        <b class="g5-subj">${esc(s)}</b>
        <input class="g5-in" type="number" min="0" max="100" step="0.1" inputmode="decimal"
          value="${v == null || v === '' ? '' : esc(v)}" data-g5-input="${esc(s)}"
          placeholder="${mode === 'pct' ? '상위 %' : '0~100'}" aria-label="${esc(s)} ${mode === 'pct' ? '상위 백분율' : '예상 점수'}">
        <span class="g5-pct">${ok ? '상위 ' + p.toFixed(1) + '%' : '—'}</span>
        <span class="g5-badge g${ok ? v107Grade5(p) : 0}">${ok ? v107Grade5(p) + '등급' : '–'}</span>
        <span class="g5-g9">9등급 <b>${ok ? v107Grade9(p) : '–'}</b></span>
      </div>`;
    }).join('');
    const valid = subs.map(s => Number(V107_SCORE.v[s])).filter(v => !Number.isNaN(v) && V107_SCORE.v[subs[subs.indexOf(v)]] !== undefined);
    const nums = subs.map(s => V107_SCORE.v[s]).filter(v => v !== '' && v != null && !Number.isNaN(Number(v))).map(Number);
    const avgPct = nums.length ? nums.reduce((a, b) => a + (mode === 'pct' ? b : v107Pct(b)), 0) / nums.length : null;
    const g5 = avgPct != null ? v107Grade5(avgPct) : null;
    const g9 = avgPct != null ? v107Grade9(avgPct) : null;
    return `<div class="g5-head">
        <div class="g5-modes" role="group" aria-label="계산 기준">${[['score', '점수로 계산'], ['pct', '상위 %로 계산']].map(([k, l]) => `<button class="g5-mbtn ${mode === k ? 'on' : ''}" data-g5-mode="${k}">${l}</button>`).join('')}</div>
        <span class="g5-note">2028학년도 대입 기준 <b>5등급제</b> · 1등급 10% · 2등급 34% · 3등급 66% · 4등급 90% · 5등급 100%</span>
      </div>
      <div class="g5-list">${rows}</div>
      <div class="g5-sum">
        <div class="g5-big"><b>${g5 ? g5 : '–'}</b><span>평균 예상 <em>5등급</em></span></div>
        <div class="g5-small"><span>9등급제 환산(참고)</span><b>${g9 ? g9 + '등급' : '–'}</b></div>
        <div class="g5-small"><span>평균 상위</span><b>${avgPct != null ? avgPct.toFixed(1) + '%' : '–'}</b></div>
        <div class="g5-small"><span>입력 과목</span><b>${nums.length}/${subs.length}</b></div>
      </div>
      <p class="g5-warn">점수→백분율은 평균 65·표준편차 15의 정규분포 가정으로 계산한 <b>시뮬레이션</b>입니다. 실제 등급은 학교의 성적 산출식과 동석차 분포에 따라 달라지므로, 정확히 알면 ‘상위 %로 계산’에 직접 넣으세요. 9등급은 참고용 환산입니다.</p>`;
  }
  function v107ScoreHost() {
    const host = document.getElementById('v99ScoreHost');
    if (host) host.innerHTML = v107ScoreHTML();
    const host2 = document.getElementById('g5Host');
    if (host2) host2.innerHTML = v107ScoreHTML();
  }

  /* =====================================================================
     3) 정밀 카운트다운
     ===================================================================== */
  function v107Next(nowMs) {
    const all = d1Slots();
    const t = nowMs || Date.now();
    for (let i = 0; i < all.length; i++) {
      const s = all[i];
      if (t < s.st.getTime()) {
        // 직전 교시가 끝났고 다음 교시 전이면 '쉬는 시간'
        const prev = all[i - 1];
        const brk = prev && t >= prev.en.getTime() && t < s.st.getTime();
        return { slot: s, prev: prev || null, state: brk ? 'break' : 'before', ms: s.st.getTime() - t };
      }
      if (t >= s.st.getTime() && t < s.en.getTime()) return { slot: s, state: 'now', ms: s.en.getTime() - t };
    }
    return { slot: null, state: 'done', ms: 0 };
  }
  function v107DHMS(ms) {
    const t = Math.max(0, Math.floor(ms / 1000));
    return { d: Math.floor(t / 86400), h: Math.floor((t % 86400) / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 };
  }
  function v107CountdownHTML() {
    const n = v107Next();
    const all = d1Slots();
    const now = Date.now();
    const T = n.slot ? v107DHMS(n.ms) : { d: 0, h: 0, m: 0, s: 0 };
    const urgency = n.state === 'done' ? 'end' : n.state === 'now' ? 'now' : n.ms < 3600e3 ? 'hot' : n.ms < 6 * 3600e3 ? 'warm' : 'calm';
    const subj = n.slot ? (n.slot.subjs || []).join(' · ') : '';
    const accent = n.slot && (n.slot.subjs || [])[0] ? (C[(n.slot.subjs || [])[0]] || '#2dd4bf') : '#2dd4bf';
    const stateLab = n.state === 'now' ? '시험 진행 중' : n.state === 'break' ? '쉬는 시간' : n.state === 'done' ? '시험 종료' : '시험 전';
    const cd = n.state === 'done'
      ? '<b class="cd-done">수고했어요</b>'
      : `<div class="cd-units">
          ${[['일', T.d], ['시', T.h], ['분', T.m], ['초', T.s]].map(([l, v]) => `<span class="cd-u"><b id="cd-${l}">${String(v).padStart(2, '0')}</b><i>${l}</i></span>`).join('')}
        </div>`;
    const rows = all.map(s => {
      const on = n.slot && s.st.getTime() === n.slot.st.getTime();
      const past = s.en.getTime() <= now;
      const left = past ? '지남' : on ? (n.state === 'now' ? '진행 중' : '다음') : d1Span(n.state === 'done' ? 0 : s.st.getTime() - now);
      return `<tr class="${on ? 'on' : ''}${past ? ' past' : ''}">
        <td class="d1x-td-day">${esc(s.lab).replace(' (', '<br>(')}</td>
        <td class="d1x-td-p">${s.p}교시</td>
        <td class="d1x-td-s"><b>${esc((s.subjs || []).join(' · '))}</b><small>${esc(s.time)}</small></td>
        <td class="d1x-td-l">${left}</td></tr>`;
    }).join('');
    return `<div class="cd-wrap ${urgency}" style="--cd:${accent}">
        <div class="cd-state"><span class="cd-dot"></span>${stateLab}${n.state === 'break' && n.prev ? ' · ' + esc((n.prev.subjs || []).join(' · ')) + ' 끝' : ''}</div>
        ${cd}
        <div class="cd-target">${n.state === 'now' ? `${esc(subj)} 시험 종료까지` : n.state === 'break' ? `다음 ${esc(subj)} 시작까지` : n.state === 'done' ? '2차고사가 끝났습니다' : `${esc(subj)} 시작까지`}</div>
        ${n.slot ? `<div class="cd-sub">${esc(n.slot.lab)} ${n.slot.p}교시 · ${esc(n.slot.time)} · ${esc(subj)}</div>` : ''}
      </div>
      <div class="d1x-tblwrap"><table class="d1x-tbl">
        <caption class="d1x-cap">3일 6교시 전체 — 지난 교시는 흐리게, 지금 교시는 강조</caption>
        <thead><tr><th>날짜</th><th>교시</th><th>과목</th><th>남은 시간</th></tr></thead>
        <tbody>${rows}</tbody></table></div>`;
  }
  function v107CountdownTick() {
    const n = v107Next();
    if (n.state === 'done') return;
    const T = v107DHMS(n.ms);
    const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = String(v).padStart(2, '0'); };
    set('cd-일', T.d); set('cd-시', T.h); set('cd-분', T.m); set('cd-초', T.s);
  }

  /* =====================================================================
     4) 한 페이지 압축 — 5버전 + 마인드맵
     ===================================================================== */
  const V107_VER = [
    ['v1', '핵심 요약', '한눈에 보는 출제 핵심'],
    ['v2', '상세 개념·공식', '정의·공식·수치까지'],
    ['v3', '함정·오답', '틀리는 지점만'],
    ['v4', '2단 인쇄', 'A4 두 단으로'],
    ['v5', '직전 10분', '카드로 훑기'],
    ['mm', '마인드맵', '과목 전체 구조'],
  ];
  function v107CheatData(s) {
    const it = (V7CHEAT.items || {})[s] || { secs: [], numbers: [], traps: [] };
    const cms = CM.comments.filter(c => c.subj === s);
    return { it, cms };
  }
  function v107CheatHead(s) {
    return `<div class="op-tabs" role="tablist">${EXAM_SUBJECTS.map(x => `<button role="tab" aria-selected="${x === s}" class="op-tab ${x === s ? 'on' : ''}" data-op-subj="${esc(x)}" style="--c:${C[x] || '#2dd4bf'}">${esc(x)}</button>`).join('')}</div>`;
  }
  function v107CheatBody(s, v) {
    const { it, cms } = v107CheatData(s);
    const hi = cms.filter(c => c.importance === 'high').slice(0, 8);
    const nums = it.numbers || [], traps = it.traps || [], secs = it.secs || [];
    if (v === 'v1') {
      return `<div class="op-grid2">
        <div class="op-card"><h4>출제 범위</h4><p>${esc(it.scope || (S[s] || {}).scope || '')}</p>
          <h4 style="margin-top:14px">한 줄 핵심</h4><ul>${secs.map(sec => `<li><b>${esc(sec.t)}</b> — ${esc((sec.rows || []).slice(0, 2).map(r => r[1]).join(' / '))}</li>`).join('')}</ul></div>
        <div class="op-card"><h4>시험 신호 ${cms.length}건 중 중요한 것</h4>
          <ul class="op-quotes">${(hi.length ? hi : cms.slice(0, 6)).map(c => `<li data-op-sig="${esc(c.id)}"><span class="op-neon">${esc(c.clean)}</span><small>${esc(c.topic)} · ${esc(c.date.slice(5))}</small></li>`).join('')}</ul></div>
      </div>
      <div class="op-card" style="margin-top:14px"><h4>숫자·공식</h4><ul class="op-nums">${nums.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
    }
    if (v === 'v2') {
      return secs.map(sec => `<div class="op-card"><h4>${esc(sec.t)}</h4><table class="op-tbl">${(sec.rows || []).map(r => `<tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td></tr>`).join('')}</table></div>`).join('')
        + `<div class="op-card"><h4>공식·수치 총정리</h4><ul class="op-nums">${nums.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`
        + `<div class="op-card"><h4>선생님 설명에서 더 — ${esc(s)}</h4><ul class="op-quotes">${cms.filter(c => c.type === 'key').slice(0, 8).map(c => `<li data-op-sig="${esc(c.id)}"><span>${esc(c.clean)}</span><small>${esc(c.topic)}</small></li>`).join('')}</ul></div>`;
    }
    if (v === 'v3') {
      return `<div class="op-grid2">
        <div class="op-card trap"><h4>치트 함정 포인트</h4><ul>${traps.map(x => `<li>${esc(x)}</li>`).join('') || '<li>정리된 함정이 없습니다.</li>'}</ul></div>
        <div class="op-card trap"><h4>전사본에서 — 함정·감점</h4><ul class="op-quotes">${cms.filter(c => c.type === 'trap' || c.type === 'scope').slice(0, 10).map(c => `<li data-op-sig="${esc(c.id)}"><span>${esc(c.clean)}</span><small>${esc(c.topic)} · ${esc(c.date.slice(5))}</small></li>`).join('')}</ul></div>
      </div>`;
    }
    if (v === 'v4') {
      return `<div class="op-print-sheet"><div class="op-ps-hd"><b>${esc(s)}</b><span>태인고 2-2 · 2차고사 한 페이지</span></div>
        <div class="op-ps-cols">
          <div>${secs.map(sec => `<h5>${esc(sec.t)}</h5><table>${(sec.rows || []).map(r => `<tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td></tr>`).join('')}</table>`).join('')}</div>
          <div><h5>숫자·공식</h5><ul>${nums.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
            <h5>함정</h5><ul>${traps.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
            <h5>중요 신호</h5><ul>${hi.slice(0, 5).map(c => `<li>${esc(c.clean)}</li>`).join('')}</ul></div>
        </div></div>`;
    }
    if (v === 'v5') {
      const cards = [];
      nums.slice(0, 8).forEach(x => cards.push(['공식·수치', x]));
      traps.slice(0, 6).forEach(x => cards.push(['함정', x]));
      hi.slice(0, 6).forEach(c => cards.push([c.topic, c.clean]));
      return `<div class="op-cards">${cards.map(([k, t], i) => `<div class="op-fc"><span>${i + 1}</span><b>${esc(k)}</b><p>${esc(t)}</p></div>`).join('')}</div>`;
    }
    return v107Mindmap(s);
  }
  function v107Mindmap(s) {
    const { it, cms } = v107CheatData(s);
    const center = s;
    const branches = [
      ['출제 범위', (it.scope || (S[s] || {}).scope || '').slice(0, 40), C[s] || '#2dd4bf'],
      ['핵심 개념', (it.secs || []).map(x => x.t).slice(0, 4).join(' · '), '#60a5fa'],
      ['공식·수치', (it.numbers || []).slice(0, 3).join(' · '), '#fbbf24'],
      ['함정', (it.traps || []).slice(0, 3).join(' · '), '#f87171'],
      ['선생님 신호', cms.filter(c => c.importance === 'high').slice(0, 2).map(c => c.clean).join(' · '), '#a78bfa'],
    ];
    const W = 960, H = 620, cx = W / 2, cy = H / 2;
    const pos = branches.map((b, i) => {
      const ang = -Math.PI / 2 + i * (2 * Math.PI / branches.length);
      return [cx + Math.cos(ang) * 300, cy + Math.sin(ang) * 200, ang];
    });
    const nodes = branches.map((b, i) => {
      const [x, y] = pos[i];
      const w = 250, h = 100;
      const words = b[1] ? String(b[1]).split(' ').reduce((acc, w) => { const last = acc[acc.length - 1]; if (last && (last + ' ' + w).length <= 18) acc[acc.length - 1] = last + ' ' + w; else acc.push(w); return acc; }, []) : [];
      return `<g class="mm-node">
        <line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="${b[2]}" stroke-opacity=".45" stroke-width="1.6"/>
        <rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="14" fill="#0b1220" stroke="${b[2]}" stroke-opacity=".7"/>
        <text x="${x - w / 2 + 14}" y="${y - h / 2 + 24}" fill="${b[2]}" font-size="13" font-weight="700">${esc(b[0])}</text>
        ${words.slice(0, 3).map((ln, k) => `<text x="${x - w / 2 + 14}" y="${y - h / 2 + 46 + k * 17}" fill="#c9d6e5" font-size="11.5">${esc(ln)}</text>`).join('')}
      </g>`;
    }).join('');
    return `<div class="op-mm"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(s)} 마인드맵">
      <defs><radialGradient id="mmg"><stop offset="0" stop-color="${C[s] || '#2dd4bf'}" stop-opacity=".35"/><stop offset="1" stop-color="${C[s] || '#2dd4bf'}" stop-opacity="0"/></radialGradient></defs>
      <circle cx="${cx}" cy="${cy}" r="210" fill="url(#mmg)"/>
      ${nodes}
      <circle cx="${cx}" cy="${cy}" r="74" fill="#081018" stroke="${C[s] || '#2dd4bf'}" stroke-width="2"/>
      <text x="${cx}" y="${cy - 4}" text-anchor="middle" fill="#fff" font-size="19" font-weight="800">${esc(s)}</text>
      <text x="${cx}" y="${cy + 18}" text-anchor="middle" fill="#93a4ba" font-size="11">2차고사 정리</text>
    </svg><p class="op-mmn">가지가 시험의 축입니다 — 범위·개념·공식·함정·신호를 한 장으로 묶었습니다.</p></div>`;
  }
  function v107CheatView() {
    const s = V107.opSubj && EXAM_SUBJECTS.includes(V107.opSubj) ? V107.opSubj : EXAM_SUBJECTS[0];
    const v = V107.opVer || 'v1';
    return `${chrome('#/cheat')}
    <main class="wrap op-wrap">
      <section class="course-head">
        <span class="eyebrow">시험 직전 · 한 페이지 압축</span>
        <h1 class="course-title">${esc(s)} <em>한 페이지</em> 시험 정리</h1>
        <p class="lead muted" style="margin-top:8px">${EXAM_SUBJECTS.length}과목을 6가지 보기로 압축했습니다. 과목 탭과 버전 탭은 누르는 즉시 바뀌고, 값은 이 기기에 저장됩니다.</p>
        <div class="op-toolbar"><span class="mock-clock" id="cheatClock">${cheatClockText()}</span>
          <button class="btn btn-pri btn-sm" data-cheat-timer="start">10분 시작</button>
          <button class="btn btn-sm" data-cheat-timer="stop">멈춤</button>
          <button class="btn btn-sm" data-op-print="1">인쇄 · PDF</button>
          <a class="btn btn-sm" href="#/mock">모의고사 →</a></div>
      </section>
      ${v107CheatHead(s)}
      <div class="op-vers" role="tablist">${V107_VER.map(([k, t, d]) => `<button role="tab" aria-selected="${v === k}" class="op-ver ${v === k ? 'on' : ''}" data-op-ver="${k}"><b>${t}</b><small>${d}</small></button>`).join('')}</div>
      <section class="op-body" id="opBody">${v107CheatBody(s, v)}</section>
    </main>${footer()}`;
  }
  function v107CheatRepaint() {
    const s = V107.opSubj && EXAM_SUBJECTS.includes(V107.opSubj) ? V107.opSubj : EXAM_SUBJECTS[0];
    const body = document.getElementById('opBody');
    if (body) body.innerHTML = v107CheatBody(s, V107.opVer || 'v1');
    $$('.op-tab').forEach(b => { const on = b.getAttribute('data-op-subj') === s; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    $$('.op-ver').forEach(b => { const on = b.getAttribute('data-op-ver') === (V107.opVer || 'v1'); b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    const h1 = $('.op-wrap .course-title');
    if (h1) h1.innerHTML = esc(s) + ' <em>한 페이지</em> 시험 정리';
  }

  /* ── 이벤트 (위임) ── */
  document.addEventListener('click', (e) => {
    const t = e.target; if (!t || !t.closest) return;
    const osub = t.closest('[data-op-subj]');
    if (osub) { e.preventDefault(); V107.opSubj = osub.getAttribute('data-op-subj'); store.set('opSubj', V107.opSubj); v107CheatRepaint(); return; }
    const over = t.closest('[data-op-ver]');
    if (over) { e.preventDefault(); V107.opVer = over.getAttribute('data-op-ver'); store.set('opVer', V107.opVer); v107CheatRepaint(); return; }
    if (t.closest('[data-op-print]')) { e.preventDefault(); document.documentElement.classList.add('op-printing'); window.print(); setTimeout(() => document.documentElement.classList.remove('op-printing'), 900); return; }
    const sig = t.closest('[data-op-sig]');
    if (sig) {
      const c = CM.comments.find(x => x.id === sig.getAttribute('data-op-sig'));
      if (c) { e.preventDefault(); v106Modal(c); return; }
    }
    // 암기 가림막
    const mk = t.closest('[data-mk-mode]');
    if (mk) { e.preventDefault(); V107.maskMode = mk.getAttribute('data-mk-mode'); store.set('maskMode', V107.maskMode); V107.maskOpen = {}; openSheet(toolSheet('mask', { subj: maskState.subj })); return; }
    if (t.closest('[data-mk-all]')) {
      e.preventDefault();
      const cards = (PRO_SUB[maskState.subj] || {}).cards || [];
      const allOpen = cards.every((_, i) => V107.maskOpen[i]);
      V107.maskOpen = {}; if (!allOpen) cards.forEach((_, i) => { V107.maskOpen[i] = 1; });
      openSheet(toolSheet('mask', { subj: maskState.subj })); return;
    }
    const mcard = t.closest('#mkCard');
    if (mcard) { V107.maskOpen[maskState.i] = V107.maskOpen[maskState.i] ? 0 : 1; openSheet(toolSheet('mask', { subj: maskState.subj })); return; }
    // 5등급 계산기 모드
    const gm = t.closest('[data-g5-mode]');
    if (gm) { e.preventDefault(); V107_SCORE.mode = gm.getAttribute('data-g5-mode'); store.set('gmode', V107_SCORE.mode); v107ScoreHost(); return; }
  });
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t && t.getAttribute && t.getAttribute('data-g5-input')) {
      V107_SCORE.v[t.getAttribute('data-g5-input')] = t.value;
      store.set('gscore', V107_SCORE.v);
      // 결과만 갱신(포커스 유지)
      const wrap = t.closest('.g5-row');
      if (wrap) {
        const s = t.getAttribute('data-g5-input'); const num = Number(t.value);
        const ok = t.value !== '' && !Number.isNaN(num);
        const p = ok ? (V107_SCORE.mode === 'pct' ? num : v107Pct(num)) : null;
        const pctEl = wrap.querySelector('.g5-pct'), bEl = wrap.querySelector('.g5-badge'), g9El = wrap.querySelector('.g5-g9 b');
        if (pctEl) pctEl.textContent = ok ? '상위 ' + p.toFixed(1) + '%' : '—';
        if (bEl) { bEl.className = 'g5-badge g' + (ok ? v107Grade5(p) : 0); bEl.textContent = ok ? v107Grade5(p) + '등급' : '–'; }
        if (g9El) g9El.textContent = ok ? v107Grade9(p) : '–';
        // 요약 갱신
        const host = document.getElementById('v99ScoreHost') || document.getElementById('g5Host');
        const sum = host && host.querySelector('.g5-sum');
        if (sum) {
          const subs = ORDER.filter(x => EXAM_SUBJECTS.includes(x));
          const vals = subs.map(x => V107_SCORE.v[x]).filter(v => v !== '' && v != null && !Number.isNaN(Number(v))).map(Number);
          const ap = vals.length ? vals.reduce((a, b) => a + (V107_SCORE.mode === 'pct' ? b : v107Pct(b)), 0) / vals.length : null;
          sum.innerHTML = `<div class="g5-big"><b>${ap != null ? v107Grade5(ap) : '–'}</b><span>평균 예상 <em>5등급</em></span></div>
            <div class="g5-small"><span>9등급제 환산(참고)</span><b>${ap != null ? v107Grade9(ap) + '등급' : '–'}</b></div>
            <div class="g5-small"><span>평균 상위</span><b>${ap != null ? ap.toFixed(1) + '%' : '–'}</b></div>
            <div class="g5-small"><span>입력 과목</span><b>${vals.length}/${subs.length}</b></div>`;
        }
      }
    }
  });

  function v107After(h) {
    try {
      if (String(h || '').indexOf('#/cheat') === 0) {
        V107.opSubj = store.get('opSubj', null);
        V107.opVer = store.get('opVer', 'v1');
      }
      if (String(h || '').indexOf('#/d1') === 0) {
        const cd = document.querySelector('.d1x-cd');
        if (cd && !document.getElementById('cd-일')) { /* 2번 카드가 다시 그려지면 아래 인터벌이 채운다 */ }
      }
    } catch (e) { }
  }
  /* 정밀 카운트다운 — 1초마다 숫자만 갱신 */
  setInterval(() => { try { if (location.hash.indexOf('#/d1') === 0) v107CountdownTick(); } catch (e) { } }, 1000);
  /* V107_END */
