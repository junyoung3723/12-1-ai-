/* ============================================================
   페이지 인터랙션
   ============================================================ */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const toast = (msg) => {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(t._tid);
    t._tid = setTimeout(() => t.classList.remove('on'), 2200);
  };

  /* ---------------- 테마 ---------------- */
  const root = document.documentElement;
  const saved = localStorage.getItem('walkin-theme');
  if (saved) root.setAttribute('data-theme', saved);
  $('#themeBtn').addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    localStorage.setItem('walkin-theme', next);
  });

  /* ---------------- 진행률 · 상단바 ---------------- */
  const fill = $('#progressFill'), topbar = $('#topbar');
  function onScroll() {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    fill.style.width = (h > 0 ? (window.scrollY / h) * 100 : 0) + '%';
    topbar.classList.toggle('solid', window.scrollY > 40);
    const secs = $$('main section[id]');
    let cur = null;
    for (const s of secs) if (s.getBoundingClientRect().top <= 120) cur = s.id;
    $$('.nav-pills a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + cur));
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------- 등장 애니메이션 ---------------- */
  const io = new IntersectionObserver((es) => {
    es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  $$('.rv').forEach(el => io.observe(el));

  /* ---------------- 숫자 카운트 ---------------- */
  const cio = new IntersectionObserver((es) => {
    es.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const to = parseFloat(el.dataset.count);
      const dec = parseInt(el.dataset.decimal || '0', 10);
      const small = el.querySelector('small');
      const smallHTML = small ? small.outerHTML : '';
      let t0 = null;
      const dur = 1200;
      function step(ts) {
        if (!t0) t0 = ts;
        const k = Math.min(1, (ts - t0) / dur);
        const e2 = 1 - Math.pow(1 - k, 3);
        const v = to * e2;
        el.innerHTML = (dec ? v.toFixed(1) : Math.round(v)) + smallHTML;
        if (k < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
      cio.unobserve(el);
    });
  }, { threshold: 0.6 });
  $$('.stat-num[data-count]').forEach(el => cio.observe(el));

  /* ---------------- 시계 ---------------- */
  const clock = $('#nowClock');
  function tick() {
    const d = new Date();
    clock.textContent = [d.getHours(), d.getMinutes(), d.getSeconds()]
      .map(n => String(n).padStart(2, '0')).join(':');
  }
  tick(); setInterval(tick, 1000);

  /* ---------------- 흐르는 띠 ---------------- */
  const items = ['WALK-IN COOLER', '2.6 × 4.8 × 2.35 m', '3-FAN UNIT COOLER', 'GRAVITY FEED RACK 10.5°',
    'REACH-IN GLASS DOORS ×3', 'PUSH BAR + GREEN BUTTON', '1,726 PARTS', '40,893 TRIANGLES',
    '.OBJ / BLENDER READY'];
  $('#ribbonTrack').innerHTML = [0, 1].map(() =>
    '<span>' + items.map(x => x + ' <i>·</i>').join(' ') + '</span>').join('');

  /* ---------------- 뷰어 ---------------- */
  const presetRow = $('#presetRow');
  const zoneInfo = $('#zoneInfo');
  const zoneTip = $('#zoneTip');
  const hint = $('#hint');
  const canvasWrap = $('#canvasWrap');

  const ZONE_LABEL = {
    shell: ['단열 패널 셸', '샌드위치 패널 외벽 · 천장 · 콘크리트 바닥'],
    door: ['출입문', '백색 단열 도어 · 수평 잠금 바 · 초록 PUSH 버튼'],
    glass: ['유리문 쇼케이스', '매장 쪽 3칸 리치인 유리문 · 조명 투과'],
    cooler: ['천장 유닛쿨러', '3팬 증발기 · 보온 배관 2가닥'],
    lamp: ['천장 LED 조명', '원형 방수 등기구 2기'],
    leftrack: ['좌측 앵글 랙', '경량 철제 앵글 · 5단 · 목재 선반'],
    leftstock: ['좌측 재고', '병맥주 · 소주 · 캔 · 박스'],
    rightrack: ['우측 경사 랙', '다단 경사 와이어 슬라이드 · 자동 앞당김'],
    rightstock: ['우측 진열', '캔 · 페트 · 박스 · 유리문 앞 진열'],
    floorstock: ['바닥 재고', '삼다수 · 생수 팩 · 공박스'],
    store: ['매장 측', '유리문 너머 판매 진열대']
  };

  let SPEC = {};

  function buildZones(data) {
    const list = $('#zoneList');
    list.innerHTML = '';
    data.zones.forEach(z => {
      SPEC[z.id] = z;
      const b = document.createElement('button');
      b.className = 'zone-item';
      b.dataset.zone = z.id;
      b.innerHTML = '<i></i><span>' + z.label + '</span>';
      b.addEventListener('click', () => {
        WalkInViewer.selectZone(z.id);
        showZone(z.id);
        $$('.zone-item').forEach(x => x.classList.toggle('on', x.dataset.zone === z.id));
      });
      b.addEventListener('mouseenter', () => {
        if (WalkInViewer.hoverAt) return;
      });
      list.appendChild(b);
    });
    $('#zoneNote').textContent = data.zones.length;
  }

  function showZone(id) {
    const z = SPEC[id];
    if (!z) return;
    zoneInfo.querySelector('.zi-title').textContent = z.label;
    zoneInfo.querySelector('.zi-sub').textContent = z.sub || '';
    const ul = zoneInfo.querySelector('.zi-spec');
    ul.innerHTML = (z.spec || []).map(s => '<li>' + s + '</li>').join('');
  }

  function buildPresets(data) {
    presetRow.innerHTML = '';
    data.presets.forEach((p, i) => {
      const b = document.createElement('button');
      b.className = 'preset' + (p.id === 'iso' ? ' on' : '');
      b.dataset.preset = p.id;
      b.innerHTML = '<span class="pi">0' + (i + 1) + '</span>' + p.label;
      b.title = p.desc || '';
      b.addEventListener('click', () => {
        WalkInViewer.preset(p.id);
        $$('.preset').forEach(x => x.classList.toggle('on', x === b));
        syncCutForPreset();
      });
      presetRow.appendChild(b);
    });
  }

  // 시점이 실내(복도·설비·랙)면 벽·천장 투시를 끄고, 전체 조감이면 켠다
  function syncCutForPreset() {
    const want = WalkInViewer.currentPreset === 'iso';
    const cb = $('#tgCut');
    if (cb.checked !== want) { cb.checked = want; WalkInViewer.setCut(want); }
  }

  let ready = false;
  WalkInViewer.init({
    canvas: 'gl', wrap: 'canvasWrap',
    onReady: (info) => {
      ready = true;
      $('#loader').classList.add('hide');
      $('#triNote').textContent = info.tris.toLocaleString();
      $('#fpsNote').textContent = info.meshes;
    }
  }).then(data => {
    buildZones(data);
    buildPresets(data);
    $('#triNote').textContent = Math.round(data.nodes.length ? 40893 : 0).toLocaleString();
    $('#loader').classList.add('hide');
    setTimeout(() => hint.classList.add('off'), 7000);
  }).catch(err => {
    console.error(err);
    $('#loader').innerHTML = '<span>모델을 불러오지 못했습니다</span>';
  });

  /* 마우스 */
  let raf = null, lastEvt = null;
  canvasWrap.addEventListener('pointermove', (e) => {
    if (!ready) return;
    lastEvt = e;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = null;
      if (!lastEvt) return;
      const z = WalkInViewer.hoverAt(lastEvt.clientX, lastEvt.clientY);
      const r = canvasWrap.getBoundingClientRect();
      if (z) {
        zoneTip.textContent = ZONE_LABEL[z] ? ZONE_LABEL[z][0] : z;
        zoneTip.style.left = (lastEvt.clientX - r.left) + 'px';
        zoneTip.style.top = (lastEvt.clientY - r.top) + 'px';
        zoneTip.classList.add('on');
        canvasWrap.style.cursor = 'pointer';
      } else {
        zoneTip.classList.remove('on');
        canvasWrap.style.cursor = 'grab';
      }
    });
  });
  canvasWrap.addEventListener('pointerleave', () => zoneTip.classList.remove('on'));
  canvasWrap.addEventListener('click', (e) => {
    if (!ready) return;
    const z = WalkInViewer.clickAt(e.clientX, e.clientY);
    if (z) {
      showZone(z);
      $$('.zone-item').forEach(x => x.classList.toggle('on', x.dataset.zone === z));
      const p = WalkInViewer.currentPreset;
      $$('.preset').forEach(x => x.classList.toggle('on', x.dataset.preset === p));
      syncCutForPreset();
    } else {
      $$('.zone-item').forEach(x => x.classList.remove('on'));
    }
  });

  /* 스위치 */
  $('#tgCut').addEventListener('change', e => WalkInViewer.setCut(e.target.checked));
  $('#tgFan').addEventListener('change', e => WalkInViewer.setFan(e.target.checked));
  $('#tgAir').addEventListener('change', e => WalkInViewer.setAir(e.target.checked));
  $('#tgSpin').addEventListener('change', e => WalkInViewer.setSpin(e.target.checked));
  $('#btnReset').addEventListener('click', () => {
    WalkInViewer.preset('iso');
    $$('.preset').forEach(x => x.classList.toggle('on', x.dataset.preset === 'iso'));
    syncCutForPreset();
    toast('처음 시점으로 돌아왔습니다');
  });
  $('#btnShot').addEventListener('click', () => { WalkInViewer.shot(); toast('현재 화면을 PNG로 저장합니다'); });

  /* 뷰어가 화면 밖이면 렌더 중지 */
  const vio = new IntersectionObserver((es) => {
    es.forEach(e => WalkInViewer.setActive(e.isIntersecting));
  }, { threshold: 0.02 });
  vio.observe($('#viewer'));

  /* 리사이즈 */
  let rt = null;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => WalkInViewer.onResize(), 120);
  });

  /* 랙 카드 → 뷰어 시점 */
  $$('[data-preset]').forEach(a => {
    if (a.tagName !== 'A') return;
    a.addEventListener('click', () => {
      const id = a.dataset.preset;
      setTimeout(() => {
        WalkInViewer.preset(id);
        $$('.preset').forEach(x => x.classList.toggle('on', x.dataset.preset === id));
        syncCutForPreset();
      }, 420);
    });
  });

  /* 다운로드 토스트 */
  $$('a[download]').forEach(a => a.addEventListener('click', () => {
    toast('내려받는 중 — ' + (a.getAttribute('href') || ''));
  }));
})();
