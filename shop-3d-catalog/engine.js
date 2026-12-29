/* ============================================================
   S3D — 순수 WebGL(2/1) + GLSL 절차적 3D 엔진 (외부 CDN 0%)
   · 사진 0장 — 모든 형상·포스트잇·로고·키보드·화면은 코드/Canvas2D로 생성
   ============================================================ */
(function (global) {
  'use strict';
  const PI = Math.PI;

  /* ---------------- mat4 (column-major) ---------------- */
  function m4() { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; }
  function mul2(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  }
  function mul(a, b) { let r = mul2(a, b); for (let i = 2; i < arguments.length; i++) r = mul2(r, arguments[i]); return r; }
  function mulAll() { let m = arguments[0]; for (let i = 1; i < arguments.length; i++) m = mul(m, arguments[i]); return m; }
  function T(x, y, z) { const m = m4(); m[12] = x; m[13] = y; m[14] = z; return m; }
  function S(x, y, z) { if (y === undefined) { y = x; z = x; } const m = m4(); m[0] = x; m[5] = y; m[10] = z; return m; }
  function RX(a) { const c = Math.cos(a), s = Math.sin(a), m = m4(); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; }
  function RY(a) { const c = Math.cos(a), s = Math.sin(a), m = m4(); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; }
  function RZ(a) { const c = Math.cos(a), s = Math.sin(a), m = m4(); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; }
  function perspective(fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2), m = new Float32Array(16);
    m[0] = f / aspect; m[5] = f; m[10] = (far + near) / (near - far); m[11] = -1; m[14] = 2 * far * near / (near - far);
    return m;
  }
  function lookAt(eye, c, up) {
    let zx = eye[0] - c[0], zy = eye[1] - c[1], zz = eye[2] - c[2];
    let l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
    let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
    l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    const m = new Float32Array(16);
    m[0] = xx; m[1] = yx; m[2] = zx; m[3] = 0;
    m[4] = xy; m[5] = yy; m[6] = zy; m[7] = 0;
    m[8] = xz; m[9] = yz; m[10] = zz; m[11] = 0;
    m[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    m[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    m[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
    m[15] = 1;
    return m;
  }
  function tp(m, x, y, z) { return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]; }
  function normalMat3(m) {
    const a00 = m[0], a01 = m[4], a02 = m[8], a10 = m[1], a11 = m[5], a12 = m[9], a20 = m[2], a21 = m[6], a22 = m[10];
    return [
      a11 * a22 - a12 * a21, -(a10 * a22 - a12 * a20), a10 * a21 - a11 * a20,
      -(a01 * a22 - a02 * a21), a00 * a22 - a02 * a20, -(a00 * a21 - a01 * a20),
      a01 * a12 - a02 * a11, -(a00 * a12 - a02 * a10), a00 * a11 - a01 * a10
    ];
  }
  function tn(nm, x, y, z) {
    let nx = nm[0] * x + nm[1] * y + nm[2] * z, ny = nm[3] * x + nm[4] * y + nm[5] * z, nz = nm[6] * x + nm[7] * y + nm[8] * z;
    const l = Math.hypot(nx, ny, nz) || 1; return [nx / l, ny / l, nz / l];
  }
  function hexRgb(hex) {
    if (!hex) return [1, 1, 1];
    let h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
  }

  /* ---------------- Canvas2D textures ---------------- */
  const FONT_HAND = '"Nanum Brush Script","Nanum Pen Script","Noto Sans CJK KR","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  const FONT_UI = '"Noto Sans CJK KR","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic","NanumSquareRound",sans-serif';
  function mkC(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function rr(x, X, Y, W, H, R) {
    x.beginPath(); x.moveTo(X + R, Y); x.lineTo(X + W - R, Y); x.quadraticCurveTo(X + W, Y, X + W, Y + R);
    x.lineTo(X + W, Y + H - R); x.quadraticCurveTo(X + W, Y + H, X + W - R, Y + H); x.lineTo(X + R, Y + H);
    x.quadraticCurveTo(X, Y + H, X, Y + H - R); x.lineTo(X, Y + R); x.quadraticCurveTo(X, Y, X + R, Y); x.closePath();
  }

  const Tex = {
    _cache: new Map(),
    get(key, fn) { if (!this._cache.has(key)) this._cache.set(key, fn()); return this._cache.get(key); },

    note(lines) {
      const key = 'note:' + lines.join('|');
      return this.get(key, () => {
        const W = 448, H = 448, c = mkC(W, H), x = c.getContext('2d');
        const g = x.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, '#fff27c'); g.addColorStop(0.55, '#ffe45b'); g.addColorStop(1, '#f6cd3c');
        x.fillStyle = g; x.fillRect(0, 0, W, H);
        for (let i = 0; i < 220; i++) {
          x.fillStyle = 'rgba(120,96,10,' + (0.02 + Math.random() * 0.035).toFixed(3) + ')';
          x.fillRect(Math.random() * W, Math.random() * H, 2 + Math.random() * 4, 2 + Math.random() * 4);
        }
        x.strokeStyle = 'rgba(150,120,30,.25)'; x.lineWidth = 2; x.strokeRect(1, 1, W - 2, H - 2);
        x.save(); x.globalAlpha = 0.20; x.fillStyle = '#7d6200'; x.font = 'italic bold 30px ' + FONT_UI; x.textAlign = 'center'; x.fillText('freeT', W / 2, H - 22); x.restore();
        const maxW = W - 72, maxH = H - 108, n = lines.length;
        let size = 82;
        const fits = (sz) => {
          for (let i = 0; i < n; i++) {
            const t = (i === 0 && n > 1) ? Math.round(sz * 1.06) : sz;
            x.font = 'bold ' + t + 'px ' + FONT_HAND;
            if (x.measureText(lines[i]).width > maxW) return false;
          }
          return sz * 1.2 * n <= maxH;
        };
        while (size > 20 && !fits(size)) size -= 2;
        const lh = size * 1.2, total = lh * n;
        let y = (H - total) / 2 + size * 0.86 - 10;
        for (let i = 0; i < n; i++) {
          const title = i === 0 && n > 1;
          const sz = title ? Math.round(size * 1.06) : size;
          const bad = /판독 불가/.test(lines[i]);
          x.font = 'bold ' + sz + 'px ' + FONT_HAND;
          x.fillStyle = bad ? '#8f3a10' : '#16223c';
          x.save(); x.translate(24 + (i % 2 ? 5 : 0), y + i * lh + (title ? 0 : 6)); x.rotate((i % 2 ? 1 : -1) * 0.012); x.fillText(lines[i], 0, 0); x.restore();
        }
        return c;
      });
    },

    logo(text, bg, fg, italic) {
      return this.get('logo:' + text + ':' + bg + ':' + fg + ':' + italic, () => {
        const W = 320, H = 96, c = mkC(W, H), x = c.getContext('2d');
        x.fillStyle = bg; x.fillRect(0, 0, W, H);
        x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
        let sz = 62; x.font = (italic ? 'italic ' : '') + 'bold ' + sz + 'px ' + FONT_UI;
        while (x.measureText(text).width > W - 26 && sz > 20) { sz -= 2; x.font = (italic ? 'italic ' : '') + 'bold ' + sz + 'px ' + FONT_UI; }
        x.fillText(text, W / 2, H / 2 + 2);
        return c;
      });
    },

    mesh(dark) {
      return this.get('mesh:' + (dark ? 'd' : 'w'), () => {
        const S0 = 128, c = mkC(S0, S0), x = c.getContext('2d');
        x.fillStyle = dark ? '#0b0c0f' : '#dfe1e5'; x.fillRect(0, 0, S0, S0);
        const cols = 12, step = S0 / cols;
        for (let j = 0; j < cols; j++) for (let i = 0; i < cols; i++) {
          const ox = (j % 2) * step / 2;
          x.beginPath(); x.arc(i * step + ox + step / 2, j * step + step / 2, step * 0.30, 0, PI * 2);
          x.fillStyle = dark ? '#1c2029' : '#f4f5f7'; x.fill();
          x.beginPath(); x.arc(i * step + ox + step / 2 + 1.2, j * step + step / 2 + 1.2, step * 0.30, 0, PI * 2);
          x.strokeStyle = dark ? '#050608' : '#b9bcc3'; x.lineWidth = 1.4; x.stroke();
        }
        return c;
      });
    },

    keyboard(light) {
      return this.get('kb:' + (light ? 'l' : 'd'), () => {
        const W = 512, H = 200, c = mkC(W, H), x = c.getContext('2d');
        x.fillStyle = light ? '#d8dbe0' : '#0e0f13'; x.fillRect(0, 0, W, H);
        const rows = 5, cols = 14, pad = 6, kW = (W - pad * (cols + 1)) / cols, kH = (H - pad * (rows + 1)) / rows;
        for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
          x.fillStyle = light ? '#f6f7f9' : '#262932';
          rr(x, pad + q * (kW + pad), pad + r * (kH + pad), kW, kH, 5); x.fill();
          x.fillStyle = light ? '#c4c8cf' : '#16171c';
          x.fillRect(pad + q * (kW + pad) + 3, pad + r * (kH + pad) + kH - 2.5, kW - 6, 2.5);
        }
        return c;
      });
    },

    laptopScreen() {
      return this.get('lapscreen', () => {
        const W = 448, H = 280, c = mkC(W, H), x = c.getContext('2d');
        const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0a1019'); g.addColorStop(0.5, '#14243a'); g.addColorStop(1, '#0b111c');
        x.fillStyle = g; x.fillRect(0, 0, W, H);
        const rg = x.createRadialGradient(W * 0.35, H * 0.42, 10, W * 0.35, H * 0.42, W * 0.55); rg.addColorStop(0, 'rgba(90,160,255,.34)'); rg.addColorStop(1, 'rgba(90,160,255,0)');
        x.fillStyle = rg; x.fillRect(0, 0, W, H);
        x.fillStyle = 'rgba(255,255,255,.06)'; x.beginPath(); x.moveTo(W * 0.52, 0); x.lineTo(W * 0.78, 0); x.lineTo(W * 0.42, H); x.lineTo(W * 0.16, H); x.closePath(); x.fill();
        x.fillStyle = 'rgba(8,10,16,.85)'; x.fillRect(0, H - 26, W, 26);
        x.fillStyle = 'rgba(140,170,210,.55)'; for (let i = 0; i < 4; i++) { rr(x, 14 + i * 30, H - 19, 20, 12, 3); x.fill(); }
        x.textAlign = 'right'; x.fillStyle = 'rgba(170,195,225,.65)'; x.font = '16px ' + FONT_UI; x.fillText('11:42', W - 14, H - 8);
        return c;
      });
    },

    phoneScreen(crack) {
      return this.get('phscreen:' + (crack ? 'c' : 'n'), () => {
        const W = 224, H = 448, c = mkC(W, H), x = c.getContext('2d');
        const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#060910'); g.addColorStop(0.5, '#101b2c'); g.addColorStop(1, '#070a11');
        x.fillStyle = g; x.fillRect(0, 0, W, H);
        const rg = x.createRadialGradient(W * 0.6, H * 0.3, 5, W * 0.6, H * 0.3, W * 0.8); rg.addColorStop(0, 'rgba(120,170,255,.25)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = rg; x.fillRect(0, 0, W, H);
        x.fillStyle = 'rgba(255,255,255,.07)'; x.beginPath(); x.moveTo(W * 0.55, 0); x.lineTo(W * 0.95, 0); x.lineTo(W * 0.5, H); x.lineTo(W * 0.18, H); x.closePath(); x.fill();
        if (crack) {
          x.strokeStyle = 'rgba(215,235,255,.9)'; x.lineWidth = 2.2;
          const cx0 = W * 0.34, cy0 = H * 0.46;
          for (let i = 0; i < 11; i++) {
            const a = i / 11 * PI * 2 + (i % 3) * 0.22; let px = cx0, py = cy0, len = 40 + (i * 37 % 150);
            x.beginPath(); x.moveTo(px, py);
            for (let s = 0; s < 4; s++) { px += Math.cos(a + (s % 2 ? 0.25 : -0.2)) * len / 4; py += Math.sin(a + (s % 2 ? -0.2 : 0.22)) * len / 4; x.lineTo(px, py); }
            x.stroke();
          }
          x.fillStyle = 'rgba(20,26,40,.85)'; x.beginPath(); x.ellipse(cx0, cy0, 16, 26, 0.3, 0, PI * 2); x.fill();
          x.strokeStyle = 'rgba(190,220,255,.7)'; x.lineWidth = 1.4;
          for (let i = 0; i < 6; i++) { x.beginPath(); x.ellipse(cx0 + (i - 2.5) * 7, cy0 + (i % 3 - 1) * 40, 34, 18, i * 0.5, 0, PI); x.stroke(); }
        }
        return c;
      });
    },

    cam(style, bodyHex) {
      return this.get('cam:' + style + ':' + bodyHex, () => {
        const S0 = 128, c = mkC(S0, S0), x = c.getContext('2d');
        x.fillStyle = bodyHex; x.fillRect(0, 0, S0, S0);
        const lens = (cx, cy, r) => {
          x.beginPath(); x.arc(cx, cy, r, 0, PI * 2); x.fillStyle = '#0b0d12'; x.fill();
          x.beginPath(); x.arc(cx, cy, r * 0.66, 0, PI * 2); x.fillStyle = '#1b2740'; x.fill();
          x.beginPath(); x.arc(cx - r * 0.2, cy - r * 0.2, r * 0.24, 0, PI * 2); x.fillStyle = 'rgba(150,200,255,.75)'; x.fill();
        };
        x.fillStyle = 'rgba(0,0,0,.28)'; rr(x, 18, 8, 40, S0 - 16, 16); x.fill();
        if (style === 's21' || style === 's22') { lens(38, 34, 14); lens(38, 64, 14); lens(38, 94, 14); x.fillStyle = '#e6e9ef'; x.beginPath(); x.arc(38, 116, 5, 0, PI * 2); x.fill(); }
        else if (style === 's23' || style === 's25') { [26, 54, 82].forEach(y => lens(34, y, 13)); x.fillStyle = '#e6e9ef'; x.beginPath(); x.arc(34, 108, 5, 0, PI * 2); x.fill(); }
        else if (style === 's26u') { x.fillStyle = 'rgba(0,0,0,.35)'; rr(x, 8, 8, 76, 112, 14); x.fill(); lens(30, 34, 13); lens(64, 34, 13); lens(30, 66, 13); lens(64, 66, 13); lens(46, 100, 10); }
        else if (style === 'a36') { lens(34, 30, 13); lens(34, 62, 13); lens(34, 94, 13); }
        else if (style === 'wide') { lens(34, 34, 15); lens(34, 72, 15); x.fillStyle = '#e6e9ef'; x.beginPath(); x.arc(34, 104, 6, 0, PI * 2); x.fill(); }
        else if (style === 'fold') { lens(30, 34, 13); lens(30, 64, 13); lens(30, 92, 13); }
        return c;
      });
    },

    keypad() {
      return this.get('keypad', () => {
        const W = 192, H = 240, c = mkC(W, H), x = c.getContext('2d');
        x.fillStyle = '#1a1c21'; x.fillRect(0, 0, W, H);
        for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) {
          x.fillStyle = '#2c3039'; rr(x, 16 + q * 56, 18 + r * 46, 46, 34, 8); x.fill();
          x.fillStyle = 'rgba(210,220,235,.55)'; x.font = 'bold 18px ' + FONT_UI; x.textAlign = 'center'; x.fillText('' + ((r * 3 + q + 1) % 10), 16 + q * 56 + 23, 42 + r * 46);
        }
        return c;
      });
    },

    monitorScreen(brand) {
      return this.get('monscr:' + brand, () => {
        const W = 448, H = 264, c = mkC(W, H), x = c.getContext('2d');
        const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#05070c'); g.addColorStop(0.45, '#0f1726'); g.addColorStop(1, '#06080d');
        x.fillStyle = g; x.fillRect(0, 0, W, H);
        x.fillStyle = 'rgba(255,255,255,.055)'; x.beginPath(); x.moveTo(W * 0.6, 0); x.lineTo(W * 0.86, 0); x.lineTo(W * 0.48, H); x.lineTo(W * 0.22, H); x.closePath(); x.fill();
        x.fillStyle = 'rgba(255,255,255,.035)'; x.beginPath(); x.moveTo(W * 0.1, 0); x.lineTo(W * 0.2, 0); x.lineTo(0, H * 0.7); x.lineTo(0, H * 0.35); x.closePath(); x.fill();
        x.fillStyle = 'rgba(190,205,230,.55)'; x.font = 'bold 20px ' + FONT_UI; x.textAlign = 'right'; x.fillText(brand, W - 16, H - 14);
        return c;
      });
    },

    board(label, count, accent) {
      return this.get('board:' + label + count, () => {
        const W = 512, H = 168, c = mkC(W, H), x = c.getContext('2d');
        x.fillStyle = '#0e121a'; x.fillRect(0, 0, W, H);
        x.fillStyle = accent; x.fillRect(0, 0, 12, H);
        x.fillStyle = '#f2f5fa'; x.textBaseline = 'middle'; x.font = 'bold 62px ' + FONT_UI; x.fillText(label, 34, 68);
        x.fillStyle = '#9aa6b8'; x.font = 'bold 30px ' + FONT_UI; x.fillText(count + '종', 36, 128);
        x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 2; x.strokeRect(1, 1, W - 2, H - 2);
        return c;
      });
    },

    floor() {
      return this.get('floor', () => {
        const S0 = 512, c = mkC(S0, S0), x = c.getContext('2d');
        x.fillStyle = '#111520'; x.fillRect(0, 0, S0, S0);
        for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
          x.fillStyle = (i + j) % 2 ? '#141927' : '#10141e'; x.fillRect(i * 64, j * 64, 64, 64);
        }
        x.strokeStyle = 'rgba(120,150,210,.10)'; x.lineWidth = 2;
        for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, S0); x.stroke(); x.beginPath(); x.moveTo(0, i * 64); x.lineTo(S0, i * 64); x.stroke(); }
        return c;
      });
    },

    blob() {
      return this.get('blob', () => {
        const S0 = 128, c = mkC(S0, S0), x = c.getContext('2d');
        const g = x.createRadialGradient(S0 / 2, S0 / 2, 2, S0 / 2, S0 / 2, S0 / 2);
        g.addColorStop(0, 'rgba(0,0,0,.82)'); g.addColorStop(0.55, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g; x.fillRect(0, 0, S0, S0);
        return c;
      });
    },
    ring() {
      return this.get('ring', () => {
        const S0 = 160, c = mkC(S0, S0), x = c.getContext('2d');
        x.fillStyle = 'rgba(255,214,90,.13)'; x.beginPath(); x.arc(S0 / 2, S0 / 2, S0 / 2 - 8, 0, PI * 2); x.fill();
        x.strokeStyle = 'rgba(255,214,90,.30)'; x.lineWidth = 26;
        x.beginPath(); x.arc(S0 / 2, S0 / 2, S0 / 2 - 16, 0, PI * 2); x.stroke();
        x.strokeStyle = 'rgba(255,224,120,1)'; x.lineWidth = 11;
        x.beginPath(); x.arc(S0 / 2, S0 / 2, S0 / 2 - 14, 0, PI * 2); x.stroke();
        return c;
      });
    },

    boxArt(kind) {
      return this.get('box:' + kind, () => {
        if (kind === 'corsair') {
          const W = 320, H = 360, c = mkC(W, H), x = c.getContext('2d');
          x.fillStyle = '#141518'; x.fillRect(0, 0, W, H);
          x.fillStyle = '#c9f03e'; x.beginPath(); x.moveTo(0, 210); x.lineTo(W, 60); x.lineTo(W, 120); x.lineTo(0, 270); x.closePath(); x.fill();
          x.fillStyle = '#ffffff'; x.font = 'bold 30px ' + FONT_UI; x.fillText('CORSAIR', 22, 48);
          x.font = 'bold 68px ' + FONT_UI; x.fillText('HS35', 20, 130);
          x.fillStyle = '#c9f03e'; x.font = 'bold 28px ' + FONT_UI; x.fillText('v3 WIRELESS', 22, 176);
          // headset silhouette
          x.strokeStyle = '#e8eaee'; x.lineWidth = 12; x.beginPath(); x.arc(210, 300, 52, PI, PI * 2); x.stroke();
          x.fillStyle = '#22242a'; rr(x, 140, 292, 34, 52, 12); x.fill(); rr(x, 246, 292, 34, 52, 12); x.fill();
          x.strokeStyle = '#f1f3f6'; x.lineWidth = 4; rr(x, 140, 292, 34, 52, 12); x.stroke(); rr(x, 246, 292, 34, 52, 12); x.stroke();
          return c;
        }
        if (kind === 'corsairSide') {
          const W = 200, H = 360, c = mkC(W, H), x = c.getContext('2d');
          x.fillStyle = '#101114'; x.fillRect(0, 0, W, H);
          x.fillStyle = '#c9f03e'; x.fillRect(0, 284, W, 14);
          x.save(); x.translate(W / 2, 40); x.fillStyle = '#f2f4f7'; x.font = 'bold 26px ' + FONT_UI; x.fillText('WIRELESS', 0, 0); x.restore();
          return c;
        }
        if (kind === 'ns2') {
          const W = 320, H = 440, c = mkC(W, H), x = c.getContext('2d');
          const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ff5a3c'); g.addColorStop(1, '#d81f24');
          x.fillStyle = g; x.fillRect(0, 0, W, H);
          x.fillStyle = '#fff'; x.textAlign = 'center';
          x.font = 'bold 34px ' + FONT_UI; x.fillText('NINTENDO', W / 2, 56);
          x.font = 'bold 210px ' + FONT_UI; x.fillText('2', W / 2, 250);
          x.font = 'bold 32px ' + FONT_UI; x.fillText('SWITCH', W / 2, 320);
          rr(x, 96, 344, 128, 58, 28); x.fillStyle = 'rgba(20,20,24,.9)'; x.fill();
          rr(x, 106, 352, 24, 42, 10); x.fillStyle = '#2f8cff'; x.fill();
          rr(x, 190, 352, 24, 42, 10); x.fillStyle = '#ff6a2b'; x.fill();
          return c;
        }
        if (kind === 'hybox') {
          const W = 260, H = 320, c = mkC(W, H), x = c.getContext('2d');
          x.fillStyle = '#f4f5f7'; x.fillRect(0, 0, W, H);
          x.fillStyle = '#e11d2e'; x.fillRect(0, 0, W, 44);
          x.fillStyle = '#fff'; x.font = 'bold 22px ' + FONT_UI; x.fillText('NS2  WIRELESS', 16, 30);
          rr(x, 46, 70, 168, 150, 36); x.fillStyle = '#23262e'; x.fill();
          x.beginPath(); x.arc(88, 140, 22, 0, PI * 2); x.fillStyle = '#0e1014'; x.fill();
          x.beginPath(); x.arc(172, 140, 22, 0, PI * 2); x.fill();
          x.fillStyle = '#e11d2e'; x.beginPath(); x.arc(120, 104, 6, 0, PI * 2); x.fill();
          x.fillStyle = '#1b1e26'; x.font = 'bold 24px ' + FONT_UI; x.textAlign = 'center'; x.fillText('무선 컨트롤러', W / 2, 258);
          x.fillStyle = '#6a7280'; x.font = '18px ' + FONT_UI; x.fillText('HY · 2.4G', W / 2, 288);
          return c;
        }
        if (kind === 'anam') {
          const W = 448, H = 270, c = mkC(W, H), x = c.getContext('2d');
          x.fillStyle = '#f3f4f6'; x.fillRect(0, 0, W, H);
          x.fillStyle = '#1b2f6b'; x.font = 'bold 58px ' + FONT_UI; x.fillText('ANAM', 26, 82);
          x.fillStyle = '#1b2f6b'; x.font = 'bold 25px ' + FONT_UI; x.fillText('BLUETOOTH', 28, 132); x.fillText('CD-MP3', 28, 164); x.fillText('PLAYER', 28, 196);
          x.beginPath(); x.arc(340, 150, 70, 0, PI * 2); x.fillStyle = '#22305a'; x.fill();
          x.beginPath(); x.arc(340, 150, 28, 0, PI * 2); x.fillStyle = '#0d1326'; x.fill();
          x.strokeStyle = '#8ea4d8'; x.lineWidth = 3; x.beginPath(); x.arc(340, 150, 52, 0, PI * 1.4); x.stroke();
          return c;
        }
        if (kind === 'motoHeader') {
          const W = 448, H = 150, c = mkC(W, H), x = c.getContext('2d');
          x.fillStyle = '#16246b'; x.fillRect(0, 0, W, H);
          x.fillStyle = '#fff'; x.beginPath(); x.arc(58, 72, 34, 0, PI * 2); x.fill();
          x.fillStyle = '#16246b'; x.font = 'bold 46px ' + FONT_UI; x.textAlign = 'center'; x.fillText('M', 58, 88);
          x.fillStyle = '#fff'; x.font = 'italic bold 54px ' + FONT_UI; x.textAlign = 'left'; x.fillText('MOTOROLA', 106, 70);
          x.fillStyle = '#cfe0ff'; x.font = 'bold 30px ' + FONT_UI; x.fillText('서비스센터', 108, 116);
          return c;
        }
        if (kind === 'motoBody') {
          const W = 200, H = 260, c = mkC(W, H), x = c.getContext('2d');
          x.fillStyle = '#111216'; x.fillRect(0, 0, W, H);
          x.save(); x.translate(W / 2, H / 2); x.rotate(-PI / 2); x.fillStyle = '#e6e8ec'; x.font = 'italic bold 52px ' + FONT_UI; x.textAlign = 'center'; x.fillText('MOTOROLA', 0, 18); x.restore();
          return c;
        }
        return mkC(8, 8);
      });
    }
  };

  /* ---------------- Builder ---------------- */
  function Builder() {
    this.base = m4(); this.mats = {}; this.batches = new Map();
    this.min = [1e9, 1e9, 1e9]; this.max = [-1e9, -1e9, -1e9];
    this.cmin = [1e9, 1e9, 1e9]; this.cmax = [-1e9, -1e9, -1e9];
  }
  Builder.prototype.setBase = function (m) { this.base = m || m4(); };
  Builder.prototype.mat = function (key, def) { if (!this.mats[key]) this.mats[key] = def; return key; };
  Builder.prototype.batch = function (key) {
    let b = this.batches.get(key);
    if (!b) {
      const d = this.mats[key]; if (!d) { console.warn('[S3D] missing material:', key); return null; }
      b = { key, pos: [], nrm: [], uv: [], def: d, n: 0 }; this.batches.set(key, b);
    }
    return b;
  };
  Builder.prototype._v = function (b, p, n, u, v) {
    b.pos.push(p[0], p[1], p[2]); b.nrm.push(n[0], n[1], n[2]); b.uv.push(u, v); b.n++;
    const core = b.def.core !== false;
    for (let i = 0; i < 3; i++) {
      if (p[i] < this.min[i]) this.min[i] = p[i]; if (p[i] > this.max[i]) this.max[i] = p[i];
      if (core) { if (p[i] < this.cmin[i]) this.cmin[i] = p[i]; if (p[i] > this.cmax[i]) this.cmax[i] = p[i]; }
    }
  };
  Builder.prototype.box = function (key, w, h, d, M) {
    const m = mul(this.base, M || m4()); const b = this.batch(key); if (!b) return;
    const nm = normalMat3(m), hx = w / 2, hy = h / 2, hz = d / 2;
    const faces = [
      [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz], 1, 0, 0],
      [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz], -1, 0, 0],
      [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz], 0, 1, 0],
      [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz], 0, -1, 0],
      [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz], 0, 0, 1],
      [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz], 0, 0, -1]
    ];
    const U = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (const f of faces) {
      const n = tn(nm, f[4], f[5], f[6]);
      const P = [tp(m, f[0][0], f[0][1], f[0][2]), tp(m, f[1][0], f[1][1], f[1][2]), tp(m, f[2][0], f[2][1], f[2][2]), tp(m, f[3][0], f[3][1], f[3][2])];
      for (const i of [0, 1, 2, 0, 2, 3]) this._v(b, P[i], n, U[i][0], U[i][1]);
    }
  };
  Builder.prototype.quad = function (key, w, h, M) {
    const m = mul(this.base, M || m4()); const b = this.batch(key); if (!b) return;
    const n = tn(normalMat3(m), 0, 0, 1);
    const P = [tp(m, -w / 2, -h / 2, 0), tp(m, w / 2, -h / 2, 0), tp(m, w / 2, h / 2, 0), tp(m, -w / 2, h / 2, 0)];
    const U = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (const i of [0, 1, 2, 0, 2, 3]) this._v(b, P[i], n, U[i][0], U[i][1]);
  };
  Builder.prototype.cyl = function (key, rt, rb, h, seg, M) {
    const m = mul(this.base, M || m4()); const b = this.batch(key); if (!b) return;
    const nm = normalMat3(m), y0 = -h / 2, y1 = h / 2, sl = (rb - rt) / h;
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * 2 * PI, a1 = (i + 1) / seg * 2 * PI;
      const s0 = Math.sin(a0), c0 = Math.cos(a0), s1 = Math.sin(a1), c1 = Math.cos(a1);
      const n0 = tn(nm, s0, sl, c0), n1 = tn(nm, s1, sl, c1);
      const p00 = tp(m, rb * s0, y0, rb * c0), p01 = tp(m, rb * s1, y0, rb * c1), p10 = tp(m, rt * s1, y1, rt * c1), p11 = tp(m, rt * s0, y1, rt * c0);
      const u0 = i / seg, u1 = (i + 1) / seg;
      this._v(b, p00, n0, u0, 0); this._v(b, p01, n1, u1, 0); this._v(b, p10, n1, u1, 1);
      this._v(b, p00, n0, u0, 0); this._v(b, p10, n1, u1, 1); this._v(b, p11, n0, u0, 1);
    }
    const nt = tn(nm, 0, 1, 0), nb = tn(nm, 0, -1, 0), ct = tp(m, 0, y1, 0), cb = tp(m, 0, y0, 0);
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * 2 * PI, a1 = (i + 1) / seg * 2 * PI;
      const t0 = tp(m, rt * Math.sin(a0), y1, rt * Math.cos(a0)), t1 = tp(m, rt * Math.sin(a1), y1, rt * Math.cos(a1));
      this._v(b, ct, nt, 0.5, 0.5); this._v(b, t0, nt, 0.5, 0.5); this._v(b, t1, nt, 0.5, 0.5);
      const b0 = tp(m, rb * Math.sin(a0), y0, rb * Math.cos(a0)), b1 = tp(m, rb * Math.sin(a1), y0, rb * Math.cos(a1));
      this._v(b, cb, nb, 0.5, 0.5); this._v(b, b1, nb, 0.5, 0.5); this._v(b, b0, nb, 0.5, 0.5);
    }
  };
  Builder.prototype.sphere = function (key, r, seg, rings, M) {
    const m = mul(this.base, M || m4()); const b = this.batch(key); if (!b) return;
    const nm = normalMat3(m), P = [], N = [];
    for (let j = 0; j <= rings; j++) {
      const ph = -PI / 2 + PI * j / rings, cy = Math.sin(ph), cr = Math.cos(ph);
      for (let i = 0; i <= seg; i++) {
        const th = i / seg * 2 * PI, x = cr * Math.cos(th), z = cr * Math.sin(th);
        P.push(tp(m, r * x, r * cy, r * z)); N.push(tn(nm, x, cy, z));
      }
    }
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
      const a = j * (seg + 1) + i, b2 = a + 1, c = a + seg + 1, d = c + 1;
      this._v(b, P[a], N[a], 0, 0); this._v(b, P[c], N[c], 0, 0); this._v(b, P[b2], N[b2], 0, 0);
      this._v(b, P[b2], N[b2], 0, 0); this._v(b, P[c], N[c], 0, 0); this._v(b, P[d], N[d], 0, 0);
    }
  };
  Builder.prototype.disk = function (key, r, seg, M) {
    const m = mul(this.base, M || m4()); const b = this.batch(key); if (!b) return;
    const n = tn(normalMat3(m), 0, 1, 0), c = tp(m, 0, 0, 0);
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * 2 * PI, a1 = (i + 1) / seg * 2 * PI;
      const p0 = tp(m, r * Math.sin(a0), 0, r * Math.cos(a0)), p1 = tp(m, r * Math.sin(a1), 0, r * Math.cos(a1));
      this._v(b, c, n, 0.5, 0.5); this._v(b, p0, n, 0.5, 0.5); this._v(b, p1, n, 0.5, 0.5);
    }
  };
  Builder.prototype.ring = function (key, rOut, rIn, seg, M) {
    const m = mul(this.base, M || m4()); const b = this.batch(key); if (!b) return;
    const n = tn(normalMat3(m), 0, 0, 1);
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * 2 * PI, a1 = (i + 1) / seg * 2 * PI;
      const o0 = tp(m, rOut * Math.cos(a0), rOut * Math.sin(a0), 0), o1 = tp(m, rOut * Math.cos(a1), rOut * Math.sin(a1), 0);
      const i0 = tp(m, rIn * Math.cos(a0), rIn * Math.sin(a0), 0), i1 = tp(m, rIn * Math.cos(a1), rIn * Math.sin(a1), 0);
      this._v(b, i0, n, 0, 0); this._v(b, o0, n, 0, 0); this._v(b, o1, n, 0, 0);
      this._v(b, i0, n, 0, 0); this._v(b, o1, n, 0, 0); this._v(b, i1, n, 0, 0);
    }
  };
  Builder.prototype.bounds = function () {
    const b = this;
    const center = [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2];
    const hx = (b.max[0] - b.min[0]) / 2, hy = (b.max[1] - b.min[1]) / 2, hz = (b.max[2] - b.min[2]) / 2;
    return {
      min: b.min, max: b.max,
      cmin: b.cmin, cmax: b.cmax,
      center: center,
      ccenter: [(b.cmin[0] + b.cmax[0]) / 2, (b.cmin[1] + b.cmax[1]) / 2, (b.cmin[2] + b.cmax[2]) / 2],
      csize: [b.cmax[0] - b.cmin[0], b.cmax[1] - b.cmin[1], b.cmax[2] - b.cmin[2]],
      size: [b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]],
      radius: Math.hypot(hx, hy, hz) * 1.04
    };
  };

  /* ---------------- materials & models ---------------- */
  function M_standard(B) {
    B.mat('pblack', { col: '#0c0d10', spec: 0.55, shine: 30 });
    B.mat('pblackGloss', { col: '#08090c', spec: 1.2, shine: 70, fres: 0.35 });
    B.mat('pdark', { col: '#191b20', spec: 0.45, shine: 26 });
    B.mat('pgray', { col: '#30343c', spec: 0.5, shine: 26 });
    B.mat('pmetal', { col: '#8f96a0', spec: 1.1, shine: 58, fres: 0.28 });
    B.mat('pmetald', { col: '#434852', spec: 0.9, shine: 44 });
    B.mat('pwhite', { col: '#e9eaec', spec: 0.48, shine: 32 });
    B.mat('pwhite2', { col: '#f5f6f8', spec: 0.5, shine: 34 });
    B.mat('psilver', { col: '#bcc1c9', spec: 1.0, shine: 52, fres: 0.24 });
    B.mat('prubber', { col: '#0a0b0d', spec: 0.08, shine: 8, fres: 0.02 });
    B.mat('ledr', { col: '#000000', spec: 0.0, shine: 4, emis: '#ff5a36', fres: 0 });
    B.mat('leds', { col: '#000000', spec: 0.0, shine: 4, emis: '#3fb0ff', fres: 0 });
    B.mat('ledg', { col: '#000000', spec: 0.0, shine: 4, emis: '#3cff7a', fres: 0 });
    B.mat('ledb', { col: '#000000', spec: 0.0, shine: 4, emis: '#3f6dff', fres: 0 });
    B.mat('ledw', { col: '#000000', spec: 0.0, shine: 4, emis: '#fff0c8', fres: 0 });
    B.mat('glass', { col: '#86b4e4', alpha: 0.20, spec: 1.5, shine: 80, fres: 0.85, blend: true });
    B.mat('glass2', { col: '#cfe8ff', alpha: 0.16, spec: 1.5, shine: 80, fres: 0.85, blend: true });
    B.mat('lens', { col: '#101a2c', spec: 1.6, shine: 90, fres: 0.9 });
    B.mat('mobo', { col: '#123326', spec: 0.3, shine: 18 });
    B.mat('red', { col: '#c22127', spec: 0.5, shine: 32 });
    B.mat('blue', { col: '#2a66c9', spec: 0.5, shine: 32 });
    B.mat('yellow', { col: '#e8c531', spec: 0.4, shine: 26 });
    B.mat('green', { col: '#2eaa5c', spec: 0.4, shine: 26 });
  }
  function col(B, hex, opts) { const k = 'c_' + hex + (opts && opts.tag ? '_' + opts.tag : ''); B.mat(k, Object.assign({ col: hex, spec: 0.6, shine: 34, fres: 0.2 }, opts || {})); return k; }
  function texMat(B, key, canvas, opts) { B.mat(key, Object.assign({ tex: canvas, col: '#ffffff', spec: 0.08, shine: 8, fres: 0.04 }, opts || {})); return key; }
  function logoKey(B, text, bg, fg, italic) {
    const k = 'logo_' + text + '_' + bg.replace('#', '') + '_' + fg.replace('#', '');
    B.mat(k, { tex: Tex.logo(text, bg, fg, italic), col: '#ffffff', spec: 0.15, shine: 14, fres: 0.04 });
    return k;
  }

  const LBL = { SAMSUNG: 'SAMSUNG', hp: 'hp', LG: 'LG', XNOTE: 'XNOTE', TOSHIBA: 'TOSHIBA', LUCOMS: 'LUCOMS', GREEN: 'GREEN', PS4: 'PS4', PS3: 'PS3', XBOX: 'XBOX 360', HORI: 'HORI' };

  /* --- 포스트잇 --- */
  function note(B, it, w, h, M) {
    if (!it.note || !it.note.length) return;
    const key = texMat(B, 'note_' + it.id, Tex.note(it.note), { spec: 0.04, shine: 6, fres: 0.02, core: false });
    B.quad(key, w, h, M);
  }

  /* --- PC 타워 --- */
  function pcTower(B, it, p) {
    const w = 0.42, h = 1.0, d = 0.86;
    const bodyKey = p.body === 'white' ? 'pwhite' : (p.body === 'dark' ? 'pdark' : 'pblack');
    if (p.glass) {
      B.box('pblack', 0.014, h - 0.07, d - 0.07, T(-w / 2 + 0.062, h / 2, 0));   // 메인보드 트레이
      B.box('pblack', w - 0.07, 0.02, d - 0.07, T(0, 0.036, 0));                   // 바닥 판
    } else {
      B.box('pblack', w - 0.05, h - 0.05, d - 0.05, T(0, h / 2, -0.005));
    }
    B.box(bodyKey, w, 0.035, d, T(0, h - 0.0175, 0));
    B.box(bodyKey, w, 0.03, d, T(0, 0.015, 0));
    B.box(bodyKey, 0.02, h - 0.05, d - 0.02, T(-w / 2 + 0.01, h / 2, 0));
    B.box('pblack', w - 0.05, h - 0.05, 0.02, T(0, h / 2, -d / 2 + 0.012));
    // feet
    for (const xx of [-0.15, 0.15]) for (const zz of [-0.32, 0.32]) B.cyl('prubber', 0.025, 0.025, 0.022, 10, T(xx, 0.003, zz));
    // front
    if (p.front === 'mesh') {
      B.box(bodyKey, w, h - 0.03, 0.03, T(0, h / 2, d / 2 - 0.018));
      const mk = texMat(B, 'mesh_' + (p.body === 'white' ? 'w' : 'd'), Tex.mesh(p.body !== 'white'), { spec: 0.3, shine: 18, col: '#ffffff' });
      B.quad(mk, w - 0.05, h - 0.12, T(0, h / 2 + 0.005, d / 2 + 0.001));
      B.disk('pmetald', 0.014, 12, mul(T(0.0, h - 0.05, d / 2 + 0.004), RX(PI / 2)));
    } else if (p.front === 'lg') {
      B.box('pblack', w, h - 0.03, 0.035, T(0, h / 2, d / 2 - 0.016));
      B.box('ledr', 0.018, h * 0.70, 0.012, T(-w / 2 + 0.036, h * 0.50, d / 2 + 0.004));
      B.box('ledr', 0.018, h * 0.70, 0.012, T(w / 2 - 0.036, h * 0.50, d / 2 + 0.004));
      B.quad(logoKey(B, 'LG', '#0c0d10', '#e8eaf0'), 0.11, 0.033, T(0, h * 0.93, d / 2 + 0.006));
      for (let i = 0; i < 3; i++) B.box('pmetald', w * 0.60, 0.026, 0.007, T(0, h * (0.82 - i * 0.055), d / 2 + 0.004));
      B.disk('pmetald', 0.013, 12, mul(T(0.09, 0.06, d / 2 + 0.008), RX(PI / 2)));
      B.box('prubber', 0.035, 0.008, 0.005, T(-0.09, h * 0.065, d / 2 + 0.004));
    } else {
      B.box(bodyKey, w, h - 0.03, 0.035, T(0, h / 2, d / 2 - 0.016));
      if (p.brand) B.quad(logoKey(B, p.brand, p.body === 'white' ? '#e9eaec' : '#0c0d10', p.body === 'white' ? '#3a3f4a' : '#dfe3ea'), 0.17, 0.048, T(0, h * 0.075, d / 2 + 0.005));
      B.disk('pmetald', 0.015, 12, mul(T(0, h * 0.91, d / 2 + 0.004), RX(PI / 2)));
      B.box('prubber', 0.03, 0.009, 0.005, T(-0.10, h * 0.84, d / 2 + 0.003));
      B.box('prubber', 0.03, 0.009, 0.005, T(-0.06, h * 0.84, d / 2 + 0.003));
      B.box('pmetald', w * 0.5, 0.02, 0.006, T(0, h * 0.78, d / 2 + 0.004));
    }
    // right side (+x)
    if (p.glass) {
      B.quad('glass', d - 0.03, h - 0.07, mul(T(w / 2 - 0.002, h / 2, 0), RY(PI / 2)));
      // interior
      B.box('mobo', 0.012, 0.52, 0.46, T(-w / 2 + 0.075, h * 0.56, -0.04));
      B.cyl('pmetal', 0.085, 0.085, 0.055, 14, T(-w / 2 + 0.155, h * 0.70, -0.04));
      B.disk('pmetald', 0.075, 14, mul(T(-w / 2 + 0.185, h * 0.70, -0.04), RZ(-PI / 2)));
      B.box('pgray', 0.10, 0.085, 0.52, T(-0.02, h * 0.44, 0.05));
      B.box('pmetal', 0.104, 0.018, 0.50, T(-0.02, h * 0.44 + 0.052, 0.05));
      for (const zz of [-0.10, 0.18]) B.disk('pblack', 0.058, 12, mul(T(0.032, h * 0.44, zz), RZ(-PI / 2)));
      B.box('pblack', 0.24, 0.15, 0.42, T(-0.03, 0.105, -0.10));
      B.box('pmetald', 0.20, 0.06, 0.30, T(-0.05, h * 0.82, 0.22));
      const lk = p.led === '#e2502c' ? 'ledr' : (p.led ? 'leds' : 'ledw');
      if (p.led) {
        for (const yy of [h * 0.68, h * 0.37]) {
          B.disk('pblack', 0.088, 18, T(0.0, yy, d / 2 - 0.062));
          B.ring(lk, 0.086, 0.070, 20, T(0.0, yy, d / 2 - 0.058));
        }
        B.ring(lk, 0.07, 0.056, 18, mul(T(-w / 2 + 0.186, h * 0.70, -0.04), RZ(-PI / 2)));
      }
      // 가로 지지대
      B.box('pmetald', 0.36, 0.02, 0.02, T(0, h * 0.60, 0.30));
    } else {
      B.box(bodyKey, 0.02, h - 0.05, d - 0.02, T(w / 2 - 0.01, h / 2, 0));
      // 측면 통풍 슬롯
      for (let i = 0; i < 5; i++) B.box('prubber', 0.004, 0.012, d * 0.55, T(w / 2 + 0.002, h * (0.35 + i * 0.05), 0.02));
    }
    // 포스트잇 (오른쪽 옆면)
    note(B, it, 0.32, 0.32, mul(T(w / 2 + 0.013, h * 0.285, 0.04), RY(PI / 2), RZ(-0.035)));
  }

  /* --- TV PC --- */
  function tvPc(B, it) {
    B.box('pblack', 0.66, 0.032, 0.36, T(0, 0.016, 0.02));
    B.box('pblack', 0.11, 0.20, 0.06, T(0, 0.13, -0.07));
    B.box('pdark', 0.56, 0.095, 0.30, T(0, 0.078, 0.05));
    B.disk('prubber', 0.016, 12, mul(T(0.21, 0.078, 0.201), RX(PI / 2)));
    B.box('prubber', 0.045, 0.012, 0.005, T(-0.18, 0.09, 0.201));
    B.box('prubber', 0.02, 0.012, 0.005, T(-0.12, 0.09, 0.201));
    B.box('pblackGloss', 1.52, 0.86, 0.055, T(0, 0.68, -0.02));
    B.quad(texMat(B, 'monscr_TVPC', Tex.monitorScreen('TV'), { spec: 1.1, shine: 80, fres: 0.55 }), 1.46, 0.80, T(0, 0.68, 0.0085));
    B.quad(logoKey(B, 'SAMSUNG', '#08090c', '#aeb4bf'), 0.16, 0.04, T(0, 0.262, 0.009));
    note(B, it, 0.27, 0.27, mul(T(-0.09, 0.20, 0.206), RX(-0.16), RZ(-0.04)));
  }

  /* --- 노트북 --- */
  function laptop(B, it, p) {
    const W = p.w || 1.0, D = 0.68, bh = 0.046, lidH = 0.62;
    const kBody = col(B, p.color, { spec: 0.75, shine: 42, fres: 0.24 });
    const kIn = p.kb === 'light' ? 'pdark' : 'pblack';
    B.box(kBody, W, bh, D, T(0, bh / 2 + 0.008, 0));
    for (const xx of [-W * 0.4, W * 0.4]) for (const zz of [-0.26, 0.26]) B.cyl('prubber', 0.02, 0.02, 0.016, 8, T(xx, 0.002, zz));
    // keyboard
    B.quad(texMat(B, 'kb_' + (p.kb || 'dark'), Tex.keyboard(p.kb === 'light'), { spec: 0.25, shine: 16 }), W * 0.86, D * 0.48, mul(T(0, bh + 0.0095, -0.075), RX(-PI / 2)));
    // touchpad
    B.box(p.kb === 'light' ? 'psilver' : 'pdark', 0.21, 0.004, 0.115, T(0, bh + 0.0095, 0.195));
    // front lip
    B.box(kBody, W, 0.012, 0.03, T(0, bh - 0.004, D / 2 + 0.012));
    // hinge
    B.cyl('pmetald', 0.016, 0.016, W * 0.9, 10, mul(T(0, bh + 0.012, -D / 2 + 0.012), RZ(-PI / 2)));
    // lid
    const hinge = mul(T(0, bh + 0.012, -D / 2 + 0.012), RX(-0.24));
    B.box(kBody, W, lidH, 0.022, mul(hinge, T(0, lidH / 2, 0)));
    B.quad(texMat(B, 'lapscreen', Tex.laptopScreen(), { spec: 1.0, shine: 76, fres: 0.5 }), W - 0.085, lidH - 0.135, mul(hinge, T(0, lidH / 2 + 0.022, 0.0125)));
    if (p.brand) {
      const bk = logoKey(B, p.brand, p.kb === 'light' ? '#eef0f2' : '#17181d', p.kb === 'light' ? '#5b616c' : '#cfd4dd', p.brand === 'hp');
      B.quad(bk, W * 0.15, W * 0.045, mul(hinge, T(0, 0.055, 0.0128)));
      B.quad(logoKey(B, p.brand, p.color, p.kb === 'light' ? '#5b616c' : '#c7ccd6', p.brand === 'hp'), W * 0.22, W * 0.066, mul(hinge, T(0, lidH * 0.5, -0.0125), RY(PI)));
    }
    note(B, it, 0.30, 0.30, mul(T(W * 0.265, bh + 0.088, 0.165), RX(-0.95), RZ(0.05)));
  }

  /* --- PS4 PRO --- */
  function ps4pro(B, it) {
    const W = 0.96, D = 1.0;
    B.box('pwhite', W, 0.078, D, T(0, 0.041, 0));
    B.box('pblack', W * 0.88, 0.086, D * 0.955, T(0, 0.123, 0));
    B.box('pwhite', W, 0.078, D, mul(T(0.012, 0.205, 0), RZ(-0.03)));
    B.box('ledb', 0.46, 0.011, 0.006, T(0, 0.123, D * 0.478 + 0.002));
    B.quad(logoKey(B, 'PS4', '#0c0d10', '#dfe3ea'), 0.15, 0.045, T(0.0, 0.118, D * 0.478 + 0.008));
    for (const xx of [-0.36, 0.36]) for (const zz of [-0.4, 0.4]) B.cyl('prubber', 0.028, 0.028, 0.012, 10, T(xx, 0.004, zz));
    note(B, it, 0.30, 0.30, mul(T(-0.24, 0.155, D / 2 + 0.05), RX(-0.24), RZ(-0.05)));
  }

  /* --- PS4 SLIM (레드 변형 공용) --- */
  function ps4slim(B, it, p) {
    const W = 0.94, D = 0.95;
    const kc = col(B, p.color, { spec: 0.6, shine: 36, fres: 0.22 });
    B.box(kc, W, 0.042, D, mul(T(0, 0.021, 0), RZ(0.0)));
    B.box('pblack', W * 0.90, 0.03, D * 0.94, T(0, 0.057, 0));
    B.box(kc, W, 0.042, D, T(0, 0.093, 0));
    B.box('ledb', 0.42, 0.010, 0.006, T(0, 0.057, D * 0.471 + 0.002));
    B.quad(logoKey(B, 'PS4', '#0b0c0f', '#e3e6ec'), 0.15, 0.045, T(0.0, 0.058, D * 0.471 + 0.008));
    // ports
    B.box('prubber', 0.06, 0.012, 0.006, T(-0.22, 0.058, D * 0.471 + 0.006));
    B.box('prubber', 0.03, 0.010, 0.006, T(0.26, 0.058, D * 0.471 + 0.006));
    for (const xx of [-0.34, 0.34]) for (const zz of [-0.38, 0.38]) B.cyl('prubber', 0.024, 0.024, 0.01, 10, T(xx, 0.003, zz));
    if (it.labeled) note(B, it, 0.30, 0.30, mul(T(-0.22, 0.145, D / 2 + 0.05), RX(-0.24), RZ(-0.05)));
    else {
      // 레드 한정판: 상판 그래픽 엠블럼
      B.quad(logoKey(B, 'PS4', p.color || '#b3151c', '#111318'), 0.20, 0.06, mul(T(0.18, 0.119, 0.06), RX(-PI / 2)));
    }
  }

  /* --- PS3 --- */
  function ps3(B, it) {
    B.box('pblackGloss', 0.86, 0.14, 0.84, T(0, 0.07, 0));
    B.box('pblackGloss', 0.82, 0.055, 0.78, T(0, 0.167, 0));
    B.box('psilver', 0.864, 0.018, 0.844, T(0, 0.144, 0));
    B.quad(logoKey(B, 'PS3', '#08090c', '#d9dde5'), 0.20, 0.062, mul(T(-0.18, 0.195, 0.04), RX(-PI / 2)));
    B.box('ledw', 0.10, 0.004, 0.03, T(-0.10, 0.1955, 0.33));
    B.cyl('pmetald', 0.03, 0.03, 0.012, 12, T(0.30, 0.07, 0.42 + 0.001));
    note(B, it, 0.27, 0.27, mul(T(-0.10, 0.15, 0.42 + 0.03), RX(-0.20)));
  }

  /* --- XBOX 360 (세로 거치) --- */
  function xbox360(B, it) {
    B.box('pblackGloss', 0.36, 0.80, 0.62, T(0, 0.40, 0));
    B.box('pblack', 0.30, 0.02, 0.56, T(0, 0.806, 0));
    B.quad(texMat(B, 'mesh_d', Tex.mesh(true), { spec: 0.35, shine: 20 }), 0.55, 0.55, mul(T(0.181, 0.42, 0), RY(PI / 2)));
    B.quad(texMat(B, 'mesh_d', Tex.mesh(true)), 0.31, 0.56, mul(T(0, 0.42, -0.311), RY(PI)));
    B.quad(logoKey(B, 'XBOX 360', '#08090c', '#e6e9ef'), 0.24, 0.085, mul(T(0, 0.50, 0.3115), RZ(PI / 2)));
    B.disk('pmetald', 0.026, 14, mul(T(0, 0.70, 0.312), RX(PI / 2)));
    B.ring('ledg', 0.030, 0.019, 16, T(0, 0.70, 0.314));
    B.box('ledg', 0.006, 0.10, 0.006, T(0.145, 0.36, 0.312));
    note(B, it, 0.30, 0.30, mul(T(-0.01, 0.215, 0.315 + 0.024), RX(-0.10), RZ(-0.05)));
  }

  /* --- 아케이드 스틱 --- */
  const ART_PAINTERS = {
    whiteblue(x, W, H) {
      const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#f6f8fc'); g.addColorStop(0.5, '#dbe7f7'); g.addColorStop(1, '#9fbce6');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.fillStyle = 'rgba(43,107,214,.55)'; x.beginPath(); x.moveTo(0, H); x.quadraticCurveTo(W * 0.35, H * 0.2, W * 0.72, H * 0.35); x.lineTo(W * 0.72, H); x.closePath(); x.fill();
      x.fillStyle = 'rgba(31,58,130,.75)'; x.beginPath(); x.arc(W * 0.68, H * 0.30, H * 0.24, 0, PI * 2); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 6; x.beginPath(); x.arc(W * 0.68, H * 0.30, H * 0.16, 0, PI * 1.5); x.stroke();
      x.fillStyle = 'rgba(255,255,255,.8)'; x.font = 'bold 34px ' + FONT_UI; x.fillText('ARCADE', 16, H - 14);
    },
    hori(x, W, H) {
      x.fillStyle = '#121317'; x.fillRect(0, 0, W, H);
      x.strokeStyle = 'rgba(255,255,255,.05)'; x.lineWidth = 2; for (let i = 0; i < W; i += 18) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); }
      x.fillStyle = '#e9ebef'; x.font = 'italic bold 44px ' + FONT_UI; x.fillText('HORI', 18, H - 18);
      x.fillStyle = '#f05a28'; x.fillRect(18, 22, 46, 8);
    },
    colorful(x, W, H) {
      const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#3b2a7a'); g.addColorStop(0.5, '#1f8fb8'); g.addColorStop(1, '#f0a13a');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      const cols = ['#ffd23f', '#ff5d8f', '#3fe0b0', '#ffffff', '#ff8c42'];
      for (let i = 0; i < 9; i++) { x.fillStyle = cols[i % cols.length]; x.beginPath(); x.arc(W * (0.1 + 0.1 * i), H * (0.25 + 0.12 * ((i * 5) % 6)), 14 + (i * 7) % 28, 0, PI * 2); x.fill(); }
      x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 8; x.beginPath(); x.moveTo(0, H * 0.8); x.quadraticCurveTo(W * 0.5, H * 0.3, W, H * 0.7); x.stroke();
    },
    gray(x, W, H) {
      const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#5a5f6a'); g.addColorStop(1, '#3a3e47');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = 3; for (let i = -H; i < W; i += 26) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + H, H); x.stroke(); }
    }
  };
  function stick(B, it, p) {
    const W = 1.0, H = 0.16, D = 0.70;
    const kFrame = col(B, p.frame, { spec: 0.5, shine: 30, tag: 'stf' });
    B.box(kFrame, W, H, D, T(0, H / 2, 0));
    B.box('prubber', W * 0.96, 0.012, D * 0.96, T(0, 0.006, 0));
    // top art
    B.mat('art_' + p.art, { tex: (function () { const c = mkC(512, 360), x = c.getContext('2d'); ART_PAINTERS[p.art](x, 512, 360); return c; })(), col: '#ffffff', spec: 0.35, shine: 24, fres: 0.15 });
    B.quad('art_' + p.art, W - 0.045, D - 0.045, mul(T(0, H + 0.0015, 0), RX(-PI / 2)));
    // frame edge (top border)
    B.box(kFrame, W, 0.012, 0.02, T(0, H - 0.004, D / 2));
    // joystick
    B.disk('prubber', 0.056, 16, T(-0.30, H + 0.006, 0.04));
    B.cyl('pmetal', 0.013, 0.016, 0.12, 8, T(-0.30, H + 0.065, 0.04));
    B.sphere(col(B, p.ball, { spec: 1.1, shine: 60, fres: 0.4, tag: 'ball' }), 0.064, 16, 12, T(-0.30, H + 0.158, 0.04));
    // buttons 2 rows x 4
    const bx = [0.02, 0.135, 0.25, 0.365], bz = [-0.095, 0.095];
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
      const k = col(B, p.buttons[r * 4 + i], { spec: 0.7, shine: 44, fres: 0.2, tag: 'btn' });
      B.cyl(k, 0.044, 0.044, 0.030, 16, T(bx[i], H + 0.014, bz[r]));
      B.disk(col(B, p.buttons[r * 4 + i], { spec: 0.7, shine: 44, tag: 'btn' }), 0.044, 16, T(bx[i], H + 0.030, bz[r]));
    }
    // start / select / home
    B.cyl('prubber', 0.016, 0.016, 0.016, 10, T(-0.08, H + 0.007, -0.25));
    B.cyl('prubber', 0.016, 0.016, 0.016, 10, T(0.02, H + 0.007, -0.25));
    B.cyl('prubber', 0.020, 0.020, 0.016, 10, T(-0.30, H + 0.007, -0.25));
  }

  /* --- XBOX 360 컨트롤러 --- */
  function controllerXbox(B) {
    B.sphere('pwhite', 1, 24, 14, mul(T(0, 0.080, 0), S(0.170, 0.056, 0.104)));
    B.sphere('pwhite', 1, 18, 12, mul(T(-0.145, 0.048, 0.075), RY(0.22), RX(0.45), S(0.052, 0.112, 0.056)));
    B.sphere('pwhite', 1, 18, 12, mul(T(0.145, 0.048, 0.075), RY(-0.22), RX(0.45), S(0.052, 0.112, 0.056)));
    B.box('pwhite', 0.16, 0.02, 0.10, T(0, 0.125, -0.02));
    B.cyl('prubber', 0.020, 0.026, 0.032, 12, T(-0.085, 0.152, 0.015));
    B.disk('prubber', 0.032, 14, T(-0.085, 0.170, 0.015));
    B.cyl('prubber', 0.020, 0.026, 0.032, 12, T(0.075, 0.118, 0.060));
    B.disk('prubber', 0.032, 14, T(0.075, 0.136, 0.060));
    B.box('pgray', 0.032, 0.014, 0.052, T(-0.07, 0.126, 0.058));
    B.box('pgray', 0.052, 0.014, 0.032, T(-0.07, 0.126, 0.058));
    const fb = [['#e8c531', 0.125, 0.145, 0.03], ['#2eaa5c', 0.10, 0.16, 0.06], ['#c22127', 0.15, 0.145, 0.035], ['#2a66c9', 0.125, 0.13, 0.075]];
    for (const f of fb) { const k = col(B, f[0], { tag: 'xb', spec: 0.6, shine: 44 }); B.cyl(k, 0.018, 0.018, 0.012, 10, T(f[1], f[2], f[3])); }
    B.ring('ledg', 0.026, 0.016, 16, mul(T(0, 0.150, -0.035), RX(-0.55)));
    B.disk('pmetald', 0.026, 14, mul(T(0, 0.148, -0.036), RX(-0.55)));
    // 케이블
    B.cyl('prubber', 0.007, 0.007, 0.20, 6, mul(T(0, 0.03, -0.19), RX(PI / 2)));
  }

  /* --- CORSAIR 박스 --- */
  function boxCorsair(B) {
    B.box('pblack', 0.60, 0.70, 0.30, T(0, 0.35, 0));
    B.quad(texMat(B, 'box_corsair', Tex.boxArt('corsair')), 0.60, 0.70, T(0, 0.35, 0.151));
    B.quad(texMat(B, 'box_corsairSide', Tex.boxArt('corsairSide')), 0.30, 0.70, mul(T(0.301, 0.35, 0), RY(PI / 2)));
  }

  /* --- Switch 2 + NS2 패키지 --- */
  function packSwitch2(B) {
    // 스탠디
    B.box('pdark', 0.52, 0.76, 0.05, T(-0.46, 0.38, -0.14));
    B.quad(texMat(B, 'box_ns2', Tex.boxArt('ns2')), 0.52, 0.76, T(-0.46, 0.38, -0.113));
    // NS2 무선 컨트롤러 박스
    B.box('pwhite', 0.36, 0.44, 0.13, T(0.03, 0.22, -0.02));
    B.quad(texMat(B, 'box_hybox', Tex.boxArt('hybox')), 0.36, 0.44, T(0.03, 0.22, 0.046));
    // NS2 컨트롤러 (블루/오렌지)
    const cols = ['#ff6a2b', '#2f8cff'];
    cols.forEach((c, i) => {
      const k = col(B, c, { spec: 0.7, shine: 40, tag: 'ns2' });
      const x0 = 0.40 + i * 0.13;
      B.box(k, 0.075, 0.31, 0.09, mul(T(x0, 0.16, 0.10), RZ(-0.06 + i * 0.12)));
      B.cyl('prubber', 0.022, 0.026, 0.02, 12, mul(T(x0, 0.265, 0.10), RX(PI / 2)));
      B.disk('prubber', 0.024, 12, mul(T(x0, 0.20, 0.147), RZ(0)));
      B.disk('prubber', 0.024, 12, mul(T(x0, 0.20, 0.148), RX(PI / 2)));
    });
  }

  /* --- ANAM CD 플레이어 박스 --- */
  function boxAnam(B) {
    B.box('pwhite', 0.74, 0.44, 0.36, mul(T(0, 0.22, 0), RY(-0.18)));
    B.quad(texMat(B, 'box_anam', Tex.boxArt('anam')), 0.74, 0.44, mul(T(0, 0.22, 0), RY(-0.18), T(0, 0, 0.181)));
  }

  /* --- 빔프로젝터 --- */
  function projector(B, it) {
    B.cyl('pwhite', 0.205, 0.225, 0.04, 24, T(0, 0.02, 0));
    B.box('pwhite', 0.07, 0.10, 0.07, T(0, 0.09, -0.03));
    const body = mul(T(0, 0.34, 0.02), RX(-0.14));
    B.cyl('pwhite', 0.19, 0.20, 0.52, 26, mul(body, RX(PI / 2)));
    B.ring('pwhite', 0.20, 0.185, 26, mul(body, T(0, 0, -0.262)));
    // 렌즈
    B.ring('pmetald', 0.150, 0.120, 26, mul(body, T(0, 0, 0.2615)));
    B.disk('lens', 0.118, 24, mul(body, T(0, 0, 0.2625), RX(PI / 2)));
    B.disk('leds', 0.035, 14, mul(body, T(0, 0, 0.2645), RX(PI / 2)));
    // 상단 버튼
    B.cyl('pmetald', 0.022, 0.022, 0.012, 12, mul(body, T(0.0, 0.192, -0.12)));
    B.disk('ledw', 0.008, 8, mul(body, T(0.06, 0.192, -0.12)));
    // 받침 암
    for (const sx of [-1, 1]) B.box('pmetald', 0.02, 0.17, 0.04, mul(T(sx * 0.20, 0.22, -0.04), RZ(sx * 0.12)));
    note(B, it, 0.30, 0.30, mul(T(0.255, 0.36, 0.06), RY(0.95), RX(-0.16), RZ(-0.05)));
  }

  /* --- 모니터 --- */
  function monitor(B, p, baseM) {
    const w = p.w, h = p.h, cy = 0.20 + h / 2;
    const kBezel = col(B, p.bezel, { spec: 0.55, shine: 34, fres: 0.25, tag: 'bz' });
    const kStand = col(B, p.stand, { spec: 0.5, shine: 30, tag: 'st' });
    const X = (mm) => mul(baseM || m4(), mm);
    B.box(kBezel, w, h, 0.035, X(T(0, cy, 0)));
    B.quad(texMat(B, 'monscr_' + p.brand, Tex.monitorScreen(p.brand), { spec: 1.15, shine: 82, fres: 0.6 }), w - 0.06, h - 0.065, X(T(0, cy, 0.019)));
    B.quad(logoKey(B, p.brand, p.bezel, p.stand === '#d9dbe0' ? '#4a5160' : '#c6ccd8'), 0.13, 0.035, X(T(0, 0.20 + 0.022, 0.0195)));
    B.box(kStand, 0.09, 0.19, 0.05, X(T(0, 0.105, -0.035)));
    B.box(kStand, w * 0.42, 0.026, 0.22, X(T(0, 0.013, -0.03)));
  }
  function monitorStack(B) {
    monitor(B, { w: 1.34, h: 0.74, bezel: '#17181c', stand: '#111216', brand: 'LG' }, mul(T(-0.16, 0, -0.22), RY(0.22)));
    monitor(B, { w: 1.06, h: 0.60, bezel: '#1a1b20', stand: '#0f1013', brand: 'SAMSUNG' }, mul(T(-0.56, 0, 0.20), RY(0.42)));
    monitor(B, { w: 1.00, h: 0.58, bezel: '#d9dbe0', stand: '#d9dbe0', brand: 'SAMSUNG' }, mul(T(0.46, 0, 0.22), RY(-0.34)));
  }

  /* --- MOTOROLA 쇼케이스 --- */
  function showcase(B) {
    // 캐비닛
    B.box('pblack', 0.96, 0.50, 0.52, T(0, 0.25, 0));
    B.quad(texMat(B, 'motoBody', Tex.boxArt('motoBody')), 0.22, 0.30, mul(T(0.0, 0.25, 0.261), RZ(-PI / 2)));
    // 아크릴 케이스
    B.box('glass', 0.90, 0.44, 0.44, T(0, 0.72, 0));
    B.box('pblack', 0.92, 0.02, 0.46, T(0, 0.505, 0));
    B.box('pblack', 0.92, 0.02, 0.46, T(0, 0.945, 0));
    // 헤더
    B.box('pblack', 0.98, 0.34, 0.04, T(0, 1.26, -0.22));
    B.quad(texMat(B, 'motoHeader', Tex.boxArt('motoHeader')), 0.94, 0.31, T(0, 1.26, -0.198));
    B.box('pblack', 0.03, 0.40, 0.03, T(-0.44, 1.05, -0.22));
    B.box('pblack', 0.03, 0.40, 0.03, T(0.44, 1.05, -0.22));
    // 빈티지 폰 6대
    const phones = [['#c9a24a', -0.30, 0.12], ['#15161a', -0.18, 0.04], ['#b3202a', -0.05, 0.13], ['#c9ccd2', 0.09, 0.05], ['#c9a24a', 0.22, 0.13], ['#1a1c22', 0.32, 0.02]];
    phones.forEach((ph, i) => {
      const k = col(B, ph[0], { spec: 1.0, shine: 54, fres: 0.35, tag: 'mt' });
      const ry = -0.4 + i * 0.16;
      B.box(k, 0.075, 0.17, 0.028, mul(T(ph[1], 0.60, ph[2]), RY(ry), RX(-0.10)));
      B.box('pblack', 0.06, 0.05, 0.030, mul(T(ph[1], 0.665, ph[2]), RY(ry), RX(-0.10)));
      B.cyl('pmetald', 0.012, 0.012, 0.08, 8, mul(T(ph[1], 0.515, ph[2]), RZ(PI / 2)));
    });
  }

  /* --- 갤럭시 폰 (바 / 폴드 / 폴더폰) --- */
  function phone(B, it, p) {
    const w = p.hw || 0.24, h = p.hh || 0.50, t = 0.026;
    let topY = h;
    if (p.kind === 'bar') {
      const kBody = col(B, p.color, { spec: 0.95, shine: 52, fres: 0.34, tag: 'ph' });
      const L = mul(T(0, 0.004, 0.02), RX(-0.13), T(0, 0, -0.02));
      B.box(kBody, w, h, t, mul(L, T(0, h / 2, 0)));
      B.quad(texMat(B, 'phscr', Tex.phoneScreen(false), { spec: 1.15, shine: 84, fres: 0.6 }), w - 0.02, h - 0.03, mul(L, T(0, h / 2, t / 2 + 0.0012)));
      // 측면 버튼
      B.box('pmetald', 0.006, 0.06, 0.012, mul(L, T(w / 2 + 0.002, h * 0.68, 0)));
      // 후면 카메라 모듈
      B.quad(texMat(B, 'cam_' + p.camera, Tex.cam(p.camera, p.color), { spec: 1.1, shine: 70, fres: 0.4 }), 0.11, 0.11, mul(L, T(-w / 2 + 0.068, h - 0.075, -t / 2 - 0.0015), RY(PI)));
      if (p.swollen) {
        // 배터리 스웰링: 뒷면 부푼 돔
        B.sphere(col(B, p.color, { spec: 0.95, shine: 52, fres: 0.34, tag: 'ph' }), 1, 20, 12, mul(L, T(0, h * 0.46, -t / 2 - 0.046), S(w * 0.40, h * 0.34, 0.052)));
      }
      if (p.box) {
        // 제품 박스 뒤에
        B.box('pwhite', 0.30, 0.18, 0.12, mul(T(0.02, 0.09, -0.20), RY(0.05)));
        B.box('pdark', 0.28, 0.012, 0.10, mul(T(0.02, 0.185, -0.20), RY(0.05)));
      }
    } else if (p.kind === 'fold') {
      const kBody = col(B, p.color, { spec: 0.95, shine: 52, fres: 0.34, tag: 'ph' });
      const L = T(0, 0.004, 0.02);
      const hw = w / 2, ang = 0.78;
      B.box(kBody, hw, h, t, mul(L, T(hw / 2, h / 2, 0)));
      B.quad(texMat(B, 'phscr', Tex.phoneScreen(true), { spec: 1.15, shine: 84, fres: 0.6 }), hw - 0.012, h - 0.03, mul(L, T(hw / 2, h / 2, t / 2 + 0.0012)));
      B.box(kBody, hw, h, t, mul(L, RY(ang), T(-hw / 2, h / 2, 0)));
      B.quad(texMat(B, 'phscr', Tex.phoneScreen(false)), hw - 0.012, h - 0.03, mul(L, RY(ang), T(-hw / 2, h / 2, t / 2 + 0.0012)));
      B.cyl('pmetald', 0.024, 0.024, h, 10, mul(L, T(0, h / 2, -t / 2 + 0.004)));
      B.quad(texMat(B, 'cam_fold', Tex.cam('fold', p.color)), 0.11, 0.11, mul(L, T(hw / 2 + 0.022, h - 0.075, -t / 2 - 0.0015), RY(PI)));
      topY = h;
    } else { // flip (폴더폰)
      const kBody = col(B, p.color, { spec: 0.9, shine: 46, fres: 0.3, tag: 'ph' });
      const fw = w, fd = 0.30, ft = 0.03;
      if (p.open_) {
        // 반쯤 열린 클램셸: 아래판 + 위판(약 100°)
        B.box(kBody, fw, ft, fd, T(0, ft / 2 + 0.002, 0));
        B.quad(texMat(B, 'keypad', Tex.keypad(), { spec: 0.3, shine: 20 }), fw - 0.05, fd - 0.10, mul(T(0, ft + 0.003, 0.01), RX(-PI / 2)));
        const hinge = mul(T(0, ft, -fd / 2 + 0.008), RX(-0.32));
        B.box(kBody, fw, ft, 0.24, mul(hinge, T(0, ft / 2, 0.12)));
        B.quad(texMat(B, 'phscr', Tex.phoneScreen(false), { spec: 1.1, shine: 80, fres: 0.5 }), fw - 0.045, 0.17, mul(hinge, T(0, ft + 0.002, 0.125), RX(-PI / 2)));
        B.cyl('pmetald', 0.022, 0.022, fw * 0.98, 10, mul(T(0, ft, -fd / 2 + 0.008), RZ(PI / 2)));
        topY = 0.30;
      } else {
        // 닫힌 폴더폰
        B.box(kBody, fw, 0.040, fd, T(0, 0.020, 0));
        B.cyl('pmetald', 0.022, 0.022, fw * 0.96, 10, mul(T(0, 0.022, -fd / 2), RZ(PI / 2)));
        B.quad(texMat(B, 'phscr', Tex.phoneScreen(false), { spec: 1.1, shine: 80, fres: 0.5 }), fw * 0.52, 0.10, mul(T(0, 0.046, 0.06), RX(-PI / 2)));
        B.box('pmetald', fw * 0.5, 0.004, 0.05, T(0, 0.044, -0.10));
        topY = 0.08;
      }
      if (p.box) {
        B.box('pwhite2', 0.34, 0.16, 0.24, T(0.42, 0.08, -0.04));
        B.quad(logoKey(B, 'LTE', '#f5f6f8', '#2a4fa8'), 0.18, 0.06, mul(T(0.42, 0.08, 0.081), RY(0)));
        topY = 0.16;
      }
    }
    // 노란 포스트잇 카드 (폰 위쪽으로 보이게)
    note(B, it, 0.33, 0.33, mul(T(0, topY + 0.170, -0.05), RX(-0.06)));
  }

  function buildItem(B, it) {
    M_standard(B);
    const m = it.model;
    switch (m.type) {
      case 'pc_tower': pcTower(B, it, m); break;
      case 'tv_pc': tvPc(B, it, m); break;
      case 'laptop': laptop(B, it, m); break;
      case 'ps4pro': ps4pro(B, it, m); break;
      case 'ps4slim': ps4slim(B, it, m); break;
      case 'ps3': ps3(B, it, m); break;
      case 'xbox360': xbox360(B, it, m); break;
      case 'stick': stick(B, it, m); break;
      case 'controller_xbox': controllerXbox(B, m); break;
      case 'box_corsair': boxCorsair(B, m); break;
      case 'pack_switch2': packSwitch2(B, m); break;
      case 'box_anam': boxAnam(B, m); break;
      case 'projector': projector(B, it, m); break;
      case 'monitor': monitor(B, m); break;
      case 'monitor_stack': monitorStack(B, m); break;
      case 'showcase': showcase(B, m); break;
      case 'phone': phone(B, it, m); break;
      default: B.box('pgray', 0.5, 0.5, 0.5, T(0, 0.25, 0));
    }
  }

  /* ---------------- Renderer ---------------- */
  const VS_MAIN = [
    'precision highp float;',
    'attribute vec3 aPos; attribute vec3 aNrm; attribute vec2 aUv;',
    'uniform mat4 uVP;',
    'varying vec3 vN; varying vec3 vW; varying vec2 vUv;',
    'void main(){ vN = aNrm; vW = aPos; vUv = aUv; gl_Position = uVP * vec4(aPos, 1.0); }'
  ].join('\n');
  const FS_MAIN = [
    'precision highp float;',
    'varying vec3 vN; varying vec3 vW; varying vec2 vUv;',
    'uniform vec3 uCol; uniform sampler2D uTex; uniform float uUseTex;',
    'uniform float uSpec; uniform float uShine; uniform float uFres; uniform float uAlpha;',
    'uniform vec3 uEmis; uniform vec3 uCam; uniform vec3 uFogCol; uniform vec2 uFog;',
    'void main(){',
    '  vec3 albedo = uCol;',
    '  if(uUseTex > 0.5) albedo *= texture2D(uTex, vUv).rgb;',
    '  albedo = pow(max(albedo, vec3(0.0)), vec3(2.2));',
    '  vec3 N = normalize(vN);',
    '  vec3 V = normalize(uCam - vW);',
    '  vec3 L = normalize(vec3(0.45, 0.85, 0.55));',
    '  vec3 L2 = normalize(vec3(-0.65, 0.35, -0.55));',
    '  float d1 = max(dot(N, L), 0.0);',
    '  float d2 = max(dot(N, L2), 0.0);',
    '  float hemi = N.y * 0.5 + 0.5;',
    '  vec3 amb = mix(vec3(0.085,0.095,0.12), vec3(0.34,0.38,0.46), hemi);',
    '  vec3 diff = albedo * (amb + vec3(1.0,0.97,0.92) * d1 * 1.05 + vec3(0.42,0.55,0.80) * d2 * 0.40);',
    '  vec3 H = normalize(L + V);',
    '  float sp = pow(max(dot(N, H), 0.0), uShine) * uSpec;',
    '  vec3 H2 = normalize(L2 + V);',
    '  sp += pow(max(dot(N, H2), 0.0), uShine) * uSpec * 0.35;',
    '  vec3 col = diff + vec3(1.0,0.98,0.95) * sp * 0.6 + uEmis;',
    '  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);',
    '  col += uFres * fres * vec3(0.45,0.6,0.85);',
    '  col = col / (1.0 + col * 0.26);',
    '  col = pow(col, vec3(1.0 / 2.2));',
    '  float dist = length(uCam - vW);',
    '  float fg = clamp((dist - uFog.x) / max(uFog.y - uFog.x, 0.001), 0.0, 1.0);',
    '  col = mix(col, uFogCol, fg * 0.85);',
    '  gl_FragColor = vec4(col, uAlpha);',
    '}'
  ].join('\n');
  const VS_SHD = [
    'precision highp float;',
    'attribute vec3 aPos; attribute vec2 aUv; uniform mat4 uVP; varying vec2 vUv;',
    'void main(){ vUv = aUv; gl_Position = uVP * vec4(aPos, 1.0); }'
  ].join('\n');
  const FS_SHD = [
    'precision highp float;',
    'varying vec2 vUv; uniform sampler2D uTex; uniform vec4 uColor;',
    'void main(){ float a = texture2D(uTex, vUv).a * uColor.a; gl_FragColor = vec4(uColor.rgb, a); }'
  ].join('\n');

  function compile(gl, vs, fs) {
    function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error('[S3D] shader', gl.getShaderInfoLog(s)); return s; }
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error('[S3D] link', gl.getProgramInfoLog(p));
    return p;
  }

  function Renderer(canvas) {
    this.canvas = canvas;
    const opts = { alpha: true, antialias: true, premultipliedAlpha: false, preserveDrawingBuffer: true };
    const gl = canvas.getContext('webgl2', opts) || canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts);
    if (!gl) throw new Error('WebGL을 쓸 수 없습니다');
    this.gl = gl;
    this.prog = compile(gl, VS_MAIN, FS_MAIN);
    this.shd = compile(gl, VS_SHD, FS_SHD);
    this.loc = {}; this.sloc = {};
    ['uVP', 'uCol', 'uTex', 'uUseTex', 'uSpec', 'uShine', 'uFres', 'uAlpha', 'uEmis', 'uCam', 'uFogCol', 'uFog'].forEach(n => this.loc[n] = gl.getUniformLocation(this.prog, n));
    ['aPos', 'aNrm', 'aUv'].forEach(n => this.loc[n] = gl.getAttribLocation(this.prog, n));
    ['uVP', 'uTex', 'uColor'].forEach(n => this.sloc[n] = gl.getUniformLocation(this.shd, n));
    ['aPos', 'aUv'].forEach(n => this.sloc[n] = gl.getAttribLocation(this.shd, n));
    this.texCache = new Map();
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    this.items = []; this.byId = new Map();
    this.studio = { batches: null, bounds: null, id: null };
    this.show = null;
    this.mode = 'studio';
    this.cam = {
      studio: { yaw: 0.62, pitch: 0.20, zoom: 1, auto: true },
      show: { yaw: -0.42, pitch: 0.68, zoom: 1, dist: null, center: [0, 0.9, 0], distAuto: 16 }
    };
    this.focusCat = 'all';
    this.selectedShowId = null;
    this.shadowBuf = gl.createBuffer();
  }

  Renderer.prototype.setItems = function (items) { this.items = items; this.byId = new Map(); items.forEach(it => this.byId.set(it.id, it)); };
  Renderer.prototype.size = function () {
    const c = this.canvas, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(2, Math.round(c.clientWidth * dpr)), h = Math.max(2, Math.round(c.clientHeight * dpr));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return { w: c.width, h: c.height, aspect: c.width / c.height, dpr };
  };
  Renderer.prototype.getTex = function (canvas) {
    let t = this.texCache.get(canvas);
    if (t) return t;
    const gl = this.gl; t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const ext = gl.getExtension('EXT_texture_filter_anisotropic') || gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic') || gl.getExtension('MOZ_EXT_texture_filter_anisotropic');
    if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 1));
    this.texCache.set(canvas, t); return t;
  };
  Renderer.prototype.upload = function (builder) {
    const gl = this.gl, out = [];
    builder.batches.forEach((b) => {
      if (!b.n) return;
      const d = b.def;
      const mk = (arr) => { const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW); return buf; };
      out.push({
        vbo: mk(b.pos), nbo: mk(b.nrm), ubo: mk(b.uv), n: b.n,
        col: d.tex ? [1, 1, 1] : hexRgb(d.col || '#ffffff'), tex: d.tex ? this.getTex(d.tex) : null,
        spec: d.spec === undefined ? 0.35 : d.spec, shine: d.shine === undefined ? 24 : d.shine,
        fres: d.fres === undefined ? 0.12 : d.fres, emis: d.emis ? hexRgb(d.emis).map(v => v * 1.8) : [0, 0, 0],
        alpha: d.alpha === undefined ? 1 : d.alpha, blend: !!d.blend, core: d.core !== false
      });
    });
    return out;
  };
  Renderer.prototype.deleteBatches = function (bs) { if (!bs) return; const gl = this.gl; for (const b of bs) { gl.deleteBuffer(b.vbo); gl.deleteBuffer(b.nbo); gl.deleteBuffer(b.ubo); } };

  Renderer.prototype.buildStudio = function (id) {
    if (this.studio.id === id && this.studio.batches) return;
    this.deleteBatches(this.studio.batches);
    const it = this.byId.get(id); if (!it) return;
    const B = new Builder(); buildItem(B, it);
    this.studio = { id, batches: this.upload(B), bounds: B.bounds() };
  };

  const CAT_COLORS = { pc: '#4fa8ff', laptop: '#9b7bff', console: '#ff7a4a', phone: '#3fd0a0', display: '#f2c14e' };
  const CAT_ORDER = ['pc', 'laptop', 'console', 'phone', 'display'];
  const CAT_LABEL = { pc: 'PC', laptop: '노트북', console: '콘솔·스틱', phone: '폰·태블릿', display: '디스플레이·기타' };
  const SHOW_TARGET = { pc: 1.18, laptop: 1.02, console: 0.98, phone: 0.84, display: 1.16 };
  const SHOW_SP = { pc: 1.54, laptop: 1.44, console: 1.48, phone: 1.10, display: 1.58 };
  const ROW_Z = [-5.3, -2.65, 0.0, 2.65, 5.3];
  const SHELF_TOP = 0.42, SHELF_D = 2.15, SPACING = 1.46;

  Renderer.prototype.buildShowroom = function () {
    if (this.show) return;
    const gl = this.gl;
    const room = new Builder(); M_standard(room);
    // 바닥
    room.mat('floorTex', { tex: Tex.floor(), col: '#ffffff', spec: 0.35, shine: 26, fres: 0.1, core: false });
    // 바닥 quad (100 x 100) at y=0
    room.quad('floorTex', 46, 46, mul(T(0, -0.001, 0), RX(-PI / 2)));
    // 진열대 5개
    const groups = {};
    const meta = [];
    CAT_ORDER.forEach((cat, ci) => {
      const list = this.items.filter(it => it.cat === cat);
      const z = ROW_Z[ci], sp = SHOW_SP[cat];
      const twoRow = list.length > 7;
      const perRow = twoRow ? Math.ceil(list.length / 2) : list.length;
      const rowW = perRow * sp + 1.0;
      room.mat('shelf', { col: '#242a36', spec: 0.5, shine: 26, fres: 0.16 });
      room.mat('shelfTop', { col: '#2f3746', spec: 0.65, shine: 34, fres: 0.22 });
      room.box('shelf', rowW, SHELF_TOP, SHELF_D, T(0, SHELF_TOP / 2, z));
      room.box('shelfTop', rowW + 0.06, 0.03, SHELF_D + 0.06, T(0, SHELF_TOP + 0.0, z));
      room.mat('shelfLed', { col: '#000000', emis: CAT_COLORS[cat], spec: 0, shine: 4, fres: 0 });
      room.box('shelfLed', rowW - 0.1, 0.022, 0.022, T(0, SHELF_TOP - 0.035, z + SHELF_D / 2 - 0.02));
      // 카테고리 간판
      room.mat('board_' + cat, { tex: Tex.board(CAT_LABEL[cat], list.length, CAT_COLORS[cat]), col: '#ffffff', spec: 0.2, shine: 16, core: false });
      const bx = -rowW / 2 - 0.95;
      room.box('shelf', 0.06, 1.5, 0.06, T(bx, 0.75, z - SHELF_D / 2 + 0.07));
      room.box('shelf', 0.06, 1.5, 0.06, T(bx, 0.75, z + SHELF_D / 2 - 0.05));
      room.box('shelf', 0.72, 0.04, 0.06, T(bx + 0.3, 1.48, z + 0.01));
      room.quad('board_' + cat, 1.42, 0.47, T(bx + 0.03, 1.20, z + 0.02));
      // 그룹 빌더
      const gb = new Builder(); M_standard(gb);
      list.forEach((it, i) => {
        const coreB = new Builder(); buildItem(coreB, it); const bb = coreB.bounds();
        const D = Math.max(bb.csize[0], bb.csize[1], bb.csize[2]) || 1;
        const s = SHOW_TARGET[cat] / D;
        let col = i, zz = z, tilt = (i % 2 ? 0.05 : -0.05);
        if (twoRow) {
          if (i < perRow) { col = i; zz = z - 0.54; tilt = i % 2 ? -0.06 : 0.06; }
          else { col = i - perRow; zz = z + 0.56; tilt = (i - perRow) % 2 ? 0.05 : -0.05; }
        }
        const x = (col - (perRow - 1) / 2) * sp;
        gb.setBase(mulAll(T(x, SHELF_TOP + 0.015, zz), RY(cat === 'phone' ? 0 : tilt), S(s, s, s)));
        buildItem(gb, it);
        gb.setBase(m4());
        meta.push({
          id: it.id, cat: cat, x: x, z: zz, s: s, shelfTop: SHELF_TOP + 0.03,
          cx: x + bb.ccenter[0] * s, cy: SHELF_TOP + 0.015 + bb.ccenter[1] * s, cz: zz + bb.ccenter[2] * s,
          r: Math.max(0.34, Math.hypot(bb.csize[0], bb.csize[1], bb.csize[2]) * s * 0.6),
          hw: Math.max(0.42, Math.max(bb.csize[0] * s, bb.csize[2] * s) * 0.70), hd: Math.max(0.42, Math.max(bb.csize[0] * s, bb.csize[2] * s) * 0.70)
        });
      });
      groups[cat] = { batches: this.upload(gb), rowW: rowW, z: z };
    });
    this.show = { room: this.upload(room), groups: groups, meta: meta, metaById: new Map(meta.map(m => [m.id, m])) };
    this.show.roomW = Math.max.apply(null, CAT_ORDER.map(c => groups[c].rowW)) + 2.0;
    this.show.roomD = 13.4;
  };

  Renderer.prototype.setMode = function (mode) { this.mode = mode; if (mode === 'showroom') this.buildShowroom(); };

  Renderer.prototype.currentCam = function (aspect) {
    const fov = (this.mode === 'studio' ? 34 : 38) * PI / 180;
    const tanV = Math.tan(fov / 2), tanH = tanV * aspect;
    if (this.mode === 'studio') {
      const b = this.studio.bounds || { center: [0, 0.5, 0], radius: 1 };
      const c = this.cam.studio;
      const target = b.center;
      const r = Math.max(0.35, b.radius || 1);
      let dist = Math.max(r / tanV, r / tanH) * 1.06 * c.zoom;
      dist = Math.max(dist, 1.2);
      const eye = [target[0] + dist * Math.sin(c.yaw) * Math.cos(c.pitch), target[1] + dist * Math.sin(c.pitch), target[2] + dist * Math.cos(c.yaw) * Math.cos(c.pitch)];
      return { eye, target, fov, near: Math.max(0.05, dist * 0.05), far: Math.max(60, dist * 6), tanV, tanH };
    }
    const c = this.cam.show;
    const target = c.center, dist = (c.distAuto || 16) * c.zoom;
    const eye = [target[0] + dist * Math.sin(c.yaw) * Math.cos(c.pitch), target[1] + dist * Math.sin(c.pitch), target[2] + dist * Math.cos(c.yaw) * Math.cos(c.pitch)];
    return { eye, target, fov, near: Math.max(0.1, dist * 0.02), far: dist * 4 + 40, tanV, tanH };
  };

  Renderer.prototype._fitDist = function (yaw, pitch, target, pts, aspect, tanV) {
    const tanH = tanV * aspect;
    const dir = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    const f = [-dir[0], -dir[1], -dir[2]];
    let rx = -f[2], ry = 0, rz = f[0];
    const rl = Math.hypot(rx, ry, rz) || 1; rx /= rl; ry /= rl; rz /= rl;
    const ux = ry * f[2] - rz * f[1], uy = rz * f[0] - rx * f[2], uz = rx * f[1] - ry * f[0];
    let d = 0;
    for (const p of pts) {
      const vx = p[0] - target[0], vy = p[1] - target[1], vz = p[2] - target[2];
      const vr = vx * rx + vy * ry + vz * rz, vu = vx * ux + vy * uy + vz * uz, vf = vx * f[0] + vy * f[1] + vz * f[2];
      d = Math.max(d, Math.abs(vr) / tanH - vf, Math.abs(vu) / tanV - vf);
    }
    return d * 1.07;
  };

  Renderer.prototype.showFit = function (cat, aspect) {
    const c = this.cam.show, fov = 38 * PI / 180, tanV = Math.tan(fov / 2);
    if ((!cat || cat === 'all') && aspect < 0.9) cat = 'console';   // 세로 화면: 전체 진열을 놓고 가운데 진열대에 맞춤
    if (!cat || cat === 'all') {
      const roomW = this.show ? this.show.roomW : 14, roomD = this.show ? this.show.roomD : 12.6;
      c.yaw = aspect < 0.9 ? 0.55 : 0.74; c.pitch = aspect < 0.9 ? 0.86 : 0.58;
      c.center = [0, 0.85, 0];
      const pts = [];
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [0, 1.9]) pts.push([sx * roomW / 2, y, sz * roomD / 2]);
      c.distAuto = this._fitDist(c.yaw, c.pitch, c.center, pts, aspect, tanV);
      if (aspect < 0.9) c.distAuto *= 1.05;
    } else {
      const gi = CAT_ORDER.indexOf(cat);
      c.yaw = aspect < 0.9 ? 0.30 : 0.44; c.pitch = 0.54;
      c.center = [0.0, 0.45 + 0.60, ROW_Z[gi]];
      const pts = [];
      if (this.show) {
        for (const m of this.show.meta) {
          if (m.cat !== cat) continue;
          for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [SHELF_TOP, SHELF_TOP + 1.55]) pts.push([m.x + sx * 0.80, y, m.z + sz * 0.80]);
        }
      }
      c.distAuto = Math.max(this._fitDist(c.yaw, c.pitch, c.center, pts, aspect, tanV), 4.5);
    }
    c.zoom = 1;
  };

  Renderer.prototype.drawBatches = function (bs, cam, vp, isShow) {
    const gl = this.gl, L = this.loc;
    gl.useProgram(this.prog);
    gl.uniformMatrix4fv(L.uVP, false, vp);
    gl.uniform3f(L.uCam, cam.eye[0], cam.eye[1], cam.eye[2]);
    gl.uniform3f(L.uFogCol, 0.055, 0.068, 0.10);
    if (isShow) gl.uniform2f(L.uFog, 14, 46); else gl.uniform2f(L.uFog, 200, 260);
    gl.uniform1i(L.uTex, 0);
    // opaque → blend
    const ordered = bs.slice().sort((a, b) => (a.blend ? 1 : 0) - (b.blend ? 1 : 0));
    let curBlend = null;
    for (const b of ordered) {
      if (curBlend !== b.blend) { curBlend = b.blend; if (b.blend) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); } else { gl.disable(gl.BLEND); gl.depthMask(true); } }
      gl.uniform3fv(L.uCol, b.col); gl.uniform1f(L.uSpec, b.spec); gl.uniform1f(L.uShine, b.shine); gl.uniform1f(L.uFres, b.fres);
      gl.uniform1f(L.uAlpha, b.alpha); gl.uniform3fv(L.uEmis, b.emis);
      if (b.tex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, b.tex); gl.uniform1f(L.uUseTex, 1); } else gl.uniform1f(L.uUseTex, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, b.vbo); gl.enableVertexAttribArray(L.aPos); gl.vertexAttribPointer(L.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, b.nbo); gl.enableVertexAttribArray(L.aNrm); gl.vertexAttribPointer(L.aNrm, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, b.ubo); gl.enableVertexAttribArray(L.aUv); gl.vertexAttribPointer(L.aUv, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, b.n);
    }
    gl.depthMask(true); gl.disable(gl.BLEND);
  };

  Renderer.prototype.drawOverlays = function (quads, cam, vp) {
    // quads: [{x,y,z,rx,rz,color:[r,g,b,a],tex:canvas}]
    if (!quads.length) return;
    const gl = this.gl, S = this.sloc;
    const pos = [], uv = [];
    for (const q of quads) {
      const w = q.sx || 1, d = q.sz || 1; const y = q.y;
      pos.push(q.x - w, y, q.z - d, q.x + w, y, q.z - d, q.x + w, y, q.z + d, q.x - w, y, q.z + d);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    }
    gl.useProgram(this.shd);
    gl.uniformMatrix4fv(S.uVP, false, vp);
    gl.uniform1i(S.uTex, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.shadowBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(S.aPos); gl.vertexAttribPointer(S.aPos, 3, gl.FLOAT, false, 0, 0);
    gl.disableVertexAttribArray(S.aUv);
    const uvBuf = this.uvBuf || (this.uvBuf = gl.createBuffer());
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(S.aUv); gl.vertexAttribPointer(S.aUv, 2, gl.FLOAT, false, 0, 0);
    for (let i = 0; i < quads.length; i++) {
      const q = quads[i];
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, q.tex);
      gl.uniform4f(S.uColor, q.color[0], q.color[1], q.color[2], q.color[3]);
      gl.drawArrays(gl.TRIANGLES, i * 4, 4);
    }
    gl.disableVertexAttribArray(S.aUv); gl.enableVertexAttribArray(S.aUv);
    gl.depthMask(true); gl.disable(gl.BLEND);
  };

  Renderer.prototype.render = function () {
    const gl = this.gl, sz = this.size();
    gl.viewport(0, 0, sz.w, sz.h);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const cam = this.currentCam(sz.aspect);
    const proj = perspective(cam.fov, sz.aspect, cam.near, cam.far);
    const view = lookAt(cam.eye, cam.target, [0, 1, 0]);
    const vp = mul(proj, view);
    this.vp = vp; this.lastCam = cam; this.lastAspect = sz.aspect;
    if (this.mode === 'studio') {
      if (this.studio.batches) {
        this.drawBatches(this.studio.batches, cam, vp, false);
        // 접지 그림자
        const b = this.studio.bounds;
        const w = Math.max(b.size[0], b.size[2]) * 0.62;
        const q = [{ x: (b.cmin[0] + b.cmax[0]) / 2, y: b.cmin[1] + 0.002, z: (b.cmin[2] + b.cmax[2]) / 2, sx: w, sz: w, tex: this.getTex(Tex.blob()), color: [0, 0, 0, 0.55] }];
        this.drawOverlays(q, cam, vp);
      }
    } else if (this.show) {
      this.drawBatches(this.show.room, cam, vp, true);
      const cat = this.focusCat;
      const cats = (cat && cat !== 'all') ? [cat] : CAT_ORDER;
      for (const c of cats) this.drawBatches(this.show.groups[c].batches, cam, vp, true);
      // 그림자 + 선택 링
      const blobs = [], rings = [];
      for (const m of this.show.meta) {
        if (cats.indexOf(m.cat) < 0) continue;
        blobs.push({ x: m.x, y: (m.shelfTop || SHELF_TOP) + 0.003, z: m.z, sx: 0.64, sz: 0.46, tex: this.getTex(Tex.blob()), color: [0, 0, 0, 0.55] });
      }
      if (this.selectedShowId) {
        const m = this.show.metaById.get(this.selectedShowId);
        if (m && cats.indexOf(m.cat) >= 0) rings.push({ x: m.x, y: (m.shelfTop || SHELF_TOP) + 0.008, z: m.z, sx: (m.hw || 0.6), sz: (m.hd || 0.6), tex: this.getTex(Tex.ring()), color: [1.0, 0.84, 0.35, 1.0] });
      }
      this.drawOverlays(blobs.concat(rings), cam, vp);
    }
  };

  Renderer.prototype.ray = function (px, py) {
    const rect = this.canvas.getBoundingClientRect();
    const nx = ((px - rect.left) / rect.width) * 2 - 1, ny = 1 - ((py - rect.top) / rect.height) * 2;
    const cam = this.lastCam, c = cam; if (!c) return null;
    let fx = c.target[0] - c.eye[0], fy = c.target[1] - c.eye[1], fz = c.target[2] - c.eye[2];
    let l = Math.hypot(fx, fy, fz) || 1; fx /= l; fy /= l; fz /= l;
    let rx = fy * 0 - fz * 1, ry = fz * 0 - fx * 0, rz = fx * 1 - fy * 0; // forward × up(0,1,0)
    rx = fy * 0 - fz * 1; ry = fz * 0 - fx * 0; rz = fx * 1 - fy * 0;
    l = Math.hypot(rx, ry, rz) || 1; rx /= l; ry /= l; rz /= l;
    const ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx;
    const dx = fx + rx * nx * this.lastCam.tanH + ux * ny * this.lastCam.tanV;
    const dy = fy + ry * nx * this.lastCam.tanH + uy * ny * this.lastCam.tanV;
    const dz = fz + rz * nx * this.lastCam.tanH + uz * ny * this.lastCam.tanV;
    return { o: c.eye, d: [dx, dy, dz] };
  };
  Renderer.prototype.pick = function (px, py) {
    if (!this.show) return null;
    const r = this.ray(px, py); if (!r) return null;
    let best = null, bestT = 1e9;
    for (const m of this.show.meta) {
      const ox = r.o[0] - m.cx, oy = r.o[1] - m.cy, oz = r.o[2] - m.cz;
      const b = ox * r.d[0] + oy * r.d[1] + oz * r.d[2];
      const c = ox * ox + oy * oy + oz * oz - m.r * m.r;
      const disc = b * b - c;
      if (disc < 0) continue;
      const t = -b - Math.sqrt(disc);
      if (t > 0.05 && t < bestT) { bestT = t; best = m.id; }
    }
    return best;
  };

  global.S3D = {
    Builder, Renderer, Tex, buildItem, m4, T, RY, RX, RZ, S, mul, mulAll, CAT_ORDER, CAT_LABEL, CAT_COLORS, ROW_Z, SHELF_TOP, SPACING, SHOW_TARGET
  };
})(window);
