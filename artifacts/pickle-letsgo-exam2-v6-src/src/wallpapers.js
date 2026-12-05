/* ═══════════════════════════════════════════════════════════════════════════
   WALLPAPERS.JS — 배경화면 10종 (pickle-letsgo · 2026-12-05)
   · 테마(8종)와 독립. html[data-wp="<id>"] + #wp 레이어.
   · CSS 그라데이션 7종 + 캔버스 3종(옵시디언 다면체·딥 오션 웨이브·에디토리얼 스타필드).
   · localStorage 키 `v6.wp`. '없음'이면 data-wp 속성을 지워 기존 화면 그대로.
   · prefers-reduced-motion 이면 캔버스는 한 프레임만 그리고 멈춘다.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var LIST = [
    { k: 'none', label: '없음', desc: '테마 기본 배경 그대로', kind: '' },
    { k: 'obsidian', label: '옵시디언 3D 다면체', desc: '회전하는 와이어 다면체 · 딥 옵시디언', kind: 'poly' },
    { k: 'indigo', label: '미드나잇 인디고 메시', desc: '인디고·바이올렛 메시 그라데이션', kind: '' },
    { k: 'ocean', label: '딥 오션 웨이브', desc: '느리게 흐르는 심해 파형', kind: 'waves' },
    { k: 'starfield', label: '에디토리얼 스타필드', desc: '은은한 별밭과 성좌선', kind: 'stars' },
    { k: 'charcoal', label: '웜 차콜 텍스처', desc: '따뜻한 차콜 · 가는 직조 결', kind: '' },
    { k: 'grid', label: '시안 모노 그리드', desc: '모눈 64px · 320px 강조선', kind: '' },
    { k: 'forest', label: '포레스트 앰비언트', desc: '깊은 초록의 은은한 광원', kind: '' },
    { k: 'rose', label: '더스트 로즈 글로우', desc: '로즈·앰버의 먼지빛 번짐', kind: '' },
    { k: 'dots', label: '도트 매트릭스 노이즈', desc: '16px 도트 격자 · 보랏빛 안개', kind: '' },
    { k: 'amber', label: '앰버 호라이즌 그라데이션', desc: '노을 지평선 · 앰버 그라데이션', kind: '' },
  ];
  var BY = {};
  LIST.forEach(function (w) { BY[w.k] = w; });
  var KEY = 'wp';
  var cur = 'none';
  var cv = null, ctx = null, raf = 0, last = 0, kind = '', stars = [], poly = null, dpr = 1;
  var reduced = false;
  try { reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { }

  function layer() {
    var el = document.getElementById('wp');
    if (!el) { el = document.createElement('div'); el.id = 'wp'; el.setAttribute('aria-hidden', 'true'); document.body.insertBefore(el, document.body.firstChild); }
    return el;
  }

  function isDark() {
    var t = document.documentElement.getAttribute('data-theme');
    return t !== 'light';
  }

  function polyData() {
    var p = (1 + Math.sqrt(5)) / 2;
    var v = [[0, 1, p], [0, -1, p], [0, 1, -p], [0, -1, -p], [1, p, 0], [-1, p, 0], [1, -p, 0], [-1, -p, 0], [p, 0, 1], [-p, 0, 1], [p, 0, -1], [-p, 0, -1]];
    var n = Math.sqrt(1 + p * p);
    v = v.map(function (a) { return [a[0] / n, a[1] / n, a[2] / n]; });
    var e = [];
    for (var i = 0; i < v.length; i++) for (var j = i + 1; j < v.length; j++) {
      var dx = v[i][0] - v[j][0], dy = v[i][1] - v[j][1], dz = v[i][2] - v[j][2];
      if (Math.sqrt(dx * dx + dy * dy + dz * dz) < 1.16) e.push([i, j]);
    }
    return { v: v, e: e };
  }

  function makeStars(w, h) {
    var arr = [], n = Math.max(60, Math.min(190, Math.round(w * h / 9000)));
    for (var i = 0; i < n; i++) arr.push({
      x: Math.random() * w, y: Math.random() * h * 0.92,
      r: 0.4 + Math.random() * 1.25, ph: Math.random() * Math.PI * 2,
      sp: 0.4 + Math.random() * 0.9, big: Math.random() < 0.10,
    });
    return arr;
  }

  function size() {
    if (!cv) return;
    var w = window.innerWidth, h = window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stars = makeStars(w, h);
    if (kind && reduced) draw(0);
  }

  function draw(t) {
    if (!ctx || !cv) return;
    var w = window.innerWidth, h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    var dark = isDark();
    if (kind === 'poly') {
      var P = poly || (poly = polyData());
      var cx = w * 0.5, cy = h * 0.40, s = Math.min(w, h) * 0.30;
      var ry = t * 0.00016, rx = 0.42 + Math.sin(t * 0.00011) * 0.10, rz = t * 0.00005;
      var cosY = Math.cos(ry), sinY = Math.sin(ry), cosX = Math.cos(rx), sinX = Math.sin(rx), cosZ = Math.cos(rz), sinZ = Math.sin(rz);
      var pts = P.v.map(function (a) {
        var x = a[0] * cosY + a[2] * sinY, z = -a[0] * sinY + a[2] * cosY, y = a[1];
        var y2 = y * cosX - z * sinX, z2 = y * sinX + z * cosX;
        var x3 = x * cosZ - y2 * sinZ, y3 = x * sinZ + y2 * cosZ;
        var persp = 2.6 / (2.6 + z2 * 0.55);
        return [cx + x3 * s * persp, cy + y3 * s * persp, persp];
      });
      ctx.lineWidth = 1;
      ctx.strokeStyle = dark ? 'rgba(178,166,255,0.30)' : 'rgba(64,56,150,0.22)';
      P.e.forEach(function (ed) {
        var a = pts[ed[0]], b = pts[ed[1]];
        ctx.globalAlpha = 0.55 + 0.45 * Math.min(a[2], b[2]);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      });
      ctx.globalAlpha = 1;
      ctx.fillStyle = dark ? 'rgba(205,198,255,0.55)' : 'rgba(70,60,160,0.40)';
      pts.forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], 1.6 * p[2], 0, Math.PI * 2); ctx.fill(); });
      var g = ctx.createRadialGradient(cx, cy, s * 0.2, cx, cy, s * 1.5);
      g.addColorStop(0, dark ? 'rgba(124,106,246,0.10)' : 'rgba(124,106,246,0.06)');
      g.addColorStop(1, 'rgba(124,106,246,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    } else if (kind === 'waves') {
      var layers = [
        { y: 0.78, amp: 12, len: 0.0042, sp: 0.00022, c: dark ? 'rgba(34,211,238,0.08)' : 'rgba(14,116,144,0.05)' },
        { y: 0.83, amp: 17, len: 0.0034, sp: -0.00017, c: dark ? 'rgba(56,189,248,0.07)' : 'rgba(12,74,110,0.04)' },
        { y: 0.88, amp: 22, len: 0.0028, sp: 0.00013, c: dark ? 'rgba(37,99,235,0.06)' : 'rgba(30,64,175,0.04)' },
        { y: 0.94, amp: 26, len: 0.0022, sp: -0.00010, c: dark ? 'rgba(15,58,120,0.08)' : 'rgba(15,40,90,0.05)' },
      ];
      layers.forEach(function (L, li) {
        var base = h * L.y;
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (var x = 0; x <= w; x += 6) {
          var y = base + Math.sin(x * L.len + t * L.sp + li) * L.amp + Math.sin(x * L.len * 2.3 + t * L.sp * 1.7) * (L.amp * 0.35);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h); ctx.closePath();
        ctx.fillStyle = L.c;
        ctx.fill();
        ctx.beginPath();
        for (var x2 = 0; x2 <= w; x2 += 6) {
          var y2 = base + Math.sin(x2 * L.len + t * L.sp + li) * L.amp + Math.sin(x2 * L.len * 2.3 + t * L.sp * 1.7) * (L.amp * 0.35);
          if (x2 === 0) ctx.moveTo(x2, y2); else ctx.lineTo(x2, y2);
        }
        ctx.strokeStyle = dark ? 'rgba(125,230,245,0.16)' : 'rgba(20,90,120,0.14)';
        ctx.lineWidth = 1; ctx.stroke();
      });
    } else if (kind === 'stars') {
      var ink = dark ? '255,255,255' : '30,38,70';
      stars.forEach(function (s) {
        var a = dark ? 0.18 + 0.34 * (0.5 + 0.5 * Math.sin(t * 0.0012 * s.sp + s.ph)) : 0.12 + 0.22 * (0.5 + 0.5 * Math.sin(t * 0.0012 * s.sp + s.ph));
        var x = (s.x + t * 0.0035 * s.sp) % w;
        ctx.beginPath(); ctx.arc(x, s.y, s.r * (s.big ? 1.5 : 1), 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + ink + ',' + a.toFixed(3) + ')'; ctx.fill();
      });
      var bright = stars.filter(function (s) { return s.big; }).slice(0, 12);
      ctx.strokeStyle = dark ? 'rgba(190,200,255,0.07)' : 'rgba(40,50,110,0.06)';
      ctx.lineWidth = 1;
      bright.forEach(function (s, i) {
        var n = bright[(i + 1) % bright.length];
        var dx = s.x - n.x, dy = s.y - n.y;
        if (dx * dx + dy * dy < (w * 0.22) * (w * 0.22)) {
          ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(n.x, n.y); ctx.stroke();
        }
      });
    }
  }

  function tick(now) {
    raf = 0;
    if (!kind || reduced) return;
    if (!last) last = now;
    if (now - last >= 33) { last = now; draw(now); }
    raf = window.requestAnimationFrame(tick);
  }

  function start(k) {
    kind = k || '';
    var host = layer();
    var old = host.querySelector('canvas');
    if (old) old.remove();
    if (!kind) return;
    cv = document.createElement('canvas');
    ctx = cv.getContext('2d');
    host.insertBefore(cv, host.firstChild);
    size();
    if (reduced) { draw(0); return; }
    if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
    last = 0;
    raf = window.requestAnimationFrame(tick);
  }

  function apply(k, announce) {
    var w = BY[k] ? k : 'none';
    cur = w;
    if (w === 'none') document.documentElement.removeAttribute('data-wp');
    else document.documentElement.setAttribute('data-wp', w);
    layer();
    start(w === 'none' ? '' : BY[w].kind);
    try { store.set(KEY, w); } catch (e) { }
    var btn = document.querySelector('[data-act="wp"] small');
    if (btn) btn.textContent = '테마와 별도 · 지금: ' + (w === 'none' ? '없음' : '적용 중');
    var live = document.getElementById('wpLive');
    if (announce && live) live.textContent = w === 'none' ? '배경화면을 껐습니다. 테마 기본 배경입니다.' : '배경화면: ' + BY[w].label + ' 적용.';
    var host = document.getElementById('wp');
    if (host) { var v = host.querySelector('.wp-veil'); if (!v) { v = document.createElement('div'); v.className = 'wp-veil'; host.appendChild(v); } }
  }

  function panel() {
    var tiles = LIST.map(function (w) {
      var on = w.k === cur;
      return '<button class="wp-tile' + (on ? ' on' : '') + '" data-set-wp="' + w.k + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="wp-th" data-k="' + w.k + '"><span class="wp-chk">' + ic('check') + '</span></span>' +
        '<b>' + esc(w.label) + '</b><small>' + esc(w.desc) + '</small></button>';
    }).join('');
    openSheet('<div class="sheet" role="dialog" aria-modal="true" aria-label="배경화면 10종">' +
      '<div class="sheet-in">' +
      '<div class="sheet-hd"><div class="sheet-title"><span class="kicker">AMBIENT</span><h2>배경화면 10종</h2>' +
      '<div class="sub"><span>테마(8종)는 그대로 두고 배경만 바꿉니다</span><span>선택은 이 기기에 저장됩니다</span></div></div>' +
      '<button class="icon-btn" data-close aria-label="닫기">' + ic('close') + '</button></div>' +
      '<div class="sheet-bd"><div class="wp-grid" role="group" aria-label="배경화면 10종">' + tiles + '</div>' +
      '<p class="wp-note">배경은 본문 대비를 해치지 않도록 낮은 농도로만 깔립니다. 캔버스 3종(다면체·웨이브·스타필드)은 기기에서 직접 그리며, 움직임을 줄이는 설정(prefers-reduced-motion)이면 정지 화면으로 표시합니다. 외부 이미지를 쓰지 않아 오프라인 단일본에서도 그대로 보입니다.</p>' +
      '<div class="wp-live" id="wpLive" role="status" aria-live="polite"></div></div>' +
      '</div></div>');
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-set-wp]') : null;
    if (b) {
      e.preventDefault();
      var k = b.getAttribute('data-set-wp');
      apply(k, true);
      var host = b.closest('.wp-grid');
      if (host) {
        Array.prototype.forEach.call(host.querySelectorAll('[data-set-wp]'), function (x) {
          var on = x === b;
          x.classList.toggle('on', on);
          x.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      }
      return;
    }
    var t = e.target.closest ? e.target.closest('[data-act="wp"]') : null;
    if (t) { e.preventDefault(); var d = t.closest('details'); if (d) d.open = false; panel(); return; }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { /* 시트는 v6의 ESC 처리(closeLecture)가 닫는다 */ }
  });

  var rt = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rt); rt = setTimeout(size, 140);
  });
  document.addEventListener('visibilitychange', function () {
    if (!kind || reduced) return;
    if (document.hidden) { if (raf) { window.cancelAnimationFrame(raf); raf = 0; } }
    else if (!raf) { last = 0; raf = window.requestAnimationFrame(tick); }
  });

  apply(store.get(KEY, 'none') || 'none', false);
})();
