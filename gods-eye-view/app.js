/* God's Eye View — 실시간 3D 지구 HUD
 * 자체 WebGL 지구본 (외부 라이브러리 0) + 무료 공개 API 3종 (키 없음)
 *   · USGS   : 최근 24시간 M2.5+ 지진   https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson
 *   · wheretheiss.at : ISS 실시간 위치  https://api.wheretheiss.at/v1/satellites/25544
 *   · Open-Meteo : 거점 현재 날씨        https://api.open-meteo.com/v1/forecast
 */
(function () {
  'use strict';

  /* ============================================================
   * 0. 상수 · 유틸
   * ============================================================ */
  const DEG = Math.PI / 180;
  const FOV = 42;                 // 수직 시야각(도)
  const TAN_HALF_FOV = Math.tan((FOV / 2) * DEG);
  const MIN_DIST = 1.62;
  const MAX_DIST = 10;
  const DEFAULT_VIEW = { lat: 24, lon: 127 };
  const TRAIL_MAX = 120;
  const TEX_W = 2048, TEX_H = 1024;

  const USGS_URL = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson';
  const ISS_URL = 'https://api.wheretheiss.at/v1/satellites/25544';
  const WX_URL = 'https://api.open-meteo.com/v1/forecast';

  const CITIES = [
    { id: 'jeongeup', name: '정읍', en: 'Jeongeup', lat: 35.5699, lon: 126.8560, pos: 'below' },   // 시 중심 일반 좌표만 사용
    { id: 'seoul',    name: '서울', en: 'Seoul',    lat: 37.5665, lon: 126.9780, pos: 'above' },
    { id: 'tokyo',    name: '도쿄', en: 'Tokyo',    lat: 35.6762, lon: 139.6503, pos: 'right' },
    { id: 'sandiego', name: '샌디에이고', en: 'San Diego', lat: 32.7157, lon: -117.1611, pos: 'right' },
    { id: 'newyork',  name: '뉴욕', en: 'New York', lat: 40.7128, lon: -74.0060, pos: 'right' }
  ];

  const MODE_INDEX = { normal: 0, flir: 1, nvg: 2, crt: 3, noir: 4 };
  const MODE_LABEL = { normal: 'NORMAL 위성', flir: 'FLIR 열화상', nvg: 'NVG 야간투시', crt: 'CRT 브라운관', noir: 'NOIR 흑백 전술' };
  const LAYER_LABEL = { quakes: '지진', iss: 'ISS', cities: '거점', grid: '격자', hud: 'HUD' };

  const WMO = {
    0: '맑음', 1: '대체로 맑음', 2: '부분적 구름', 3: '흐림', 45: '안개', 48: '서리 안개',
    51: '약한 이슬비', 53: '이슬비', 55: '강한 이슬비', 56: '어는 이슬비', 57: '강한 어는 이슬비',
    61: '약한 비', 63: '비', 65: '강한 비', 66: '어는 비', 67: '강한 어는 비',
    71: '약한 눈', 73: '눈', 75: '강한 눈', 77: '눈 알갱이',
    80: '약한 소나기', 81: '소나기', 82: '강한 소나기', 85: '약한 소낙눈', 86: '강한 소낙눈',
    95: '뇌우', 96: '뇌우(약한 우박)', 99: '뇌우(강한 우박)'
  };

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  let kstFmt;
  try {
    kstFmt = new Intl.DateTimeFormat('ko-KR', {
      timeZone: 'Asia/Seoul', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hour12: false
    });
  } catch (e) { kstFmt = null; }
  function fmtKst(ms) {
    const d = new Date(ms);
    if (kstFmt) { try { return kstFmt.format(d); } catch (e) { /* fallthrough */ } }
    const k = new Date(d.getTime() + 9 * 3600 * 1000);
    return `${pad2(k.getUTCMonth() + 1)}. ${pad2(k.getUTCDate())}. ${pad2(k.getUTCHours())}:${pad2(k.getUTCMinutes())}`;
  }
  function fmtTimeKst(ms) {
    const d = new Date(ms + 9 * 3600 * 1000);
    return `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())}`;
  }

  /* ============================================================
   * 1. DOM 참조
   * ============================================================ */
  const els = {
    starCanvas: $('#starCanvas'),
    stage: $('#stage'), halo: $('#halo'), globe: $('#globe'), markers: $('#markers'),
    hud: $('#hud'), hudFrame: $('#hudFrame'), hudLatLon: $('#hudLatLon'), hudRange: $('#hudRange'),
    hudSensor: $('#hudSensor'), hudFeed: $('#hudFeed'), targetBox: $('#targetBox'), targetLabel: $('#targetLabel'),
    glFail: $('#glFail'),
    topStack: $('#topStack'), clockUtc: $('#clockUtc'), clockKst: $('#clockKst'),
    chipQuakes: $('#chipQuakes'), chipIss: $('#chipIss'), chipWx: $('#chipWx'),
    queryForm: $('#queryForm'), queryInput: $('#queryInput'), micBtn: $('#micBtn'), sendBtn: $('#sendBtn'),
    chips: $('#chips'), answer: $('#answer'), answerText: $('#answerText'), answerClose: $('#answerClose'),
    bottomStack: $('#bottomStack'), detailCard: $('#detailCard'), dcKicker: $('#dcKicker'), dcTitle: $('#dcTitle'),
    dcRows: $('#dcRows'), dcLink: $('#dcLink'), dcClose: $('#dcClose'),
    tabbar: $('#tabbar'), tabGlobeBtn: $('#tabGlobeBtn'), tabMcpBtn: $('#tabMcpBtn'),
    dock: $('#dock'), dockGlobe: $('#dockGlobe'), dockGuide: $('#dockGuide'),
    modeRow: $('#modeRow'), layerRow: $('#layerRow'),
    zoomOut: $('#zoomOut'), zoomIn: $('#zoomIn'), btnReset: $('#btnReset'), zoomReadout: $('#zoomReadout'),
    toast: $('#toast')
  };

  /* ============================================================
   * 2. 상태
   * ============================================================ */
  const state = {
    mode: 'normal',
    layers: { quakes: true, iss: true, cities: true, grid: true, hud: true },
    quakeStatus: 'loading', quakeErr: null, quakeUpdated: null, quakes: [],
    iss: { status: 'loading', data: null, trail: [], lastOk: null, lastTry: null, fails: 0, inflight: false, err: null },
    weather: { status: 'loading', updated: null, err: null },
    selected: null, // { type: 'quake'|'city'|'iss', id? }
  };

  const cam = { lat: DEFAULT_VIEW.lat, lon: DEFAULT_VIEW.lon, dist: 6.4, vLat: 0, vLon: 0, auto: true, anim: null };
  let initialDist = 6.4;

  /* ============================================================
   * 3. 천문 — 실제 태양 직하점 (주·야 톤)
   * ============================================================ */
  function subsolarPoint(date) {
    const start = Date.UTC(date.getUTCFullYear(), 0, 0);
    const dayOfYear = (Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - start) / 86400000;
    const decl = -23.44 * Math.cos((360 / 365) * (dayOfYear + 10) * DEG);
    const B = (360 / 365) * (dayOfYear - 81) * DEG;
    const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B); // 분
    const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
    let lon = 180 - utcHours * 15 - eot / 4;
    lon = ((lon + 540) % 360) - 180;
    return { lat: decl, lon: lon };
  }
  function sph(latDeg, lonDeg, r) {
    const la = latDeg * DEG, lo = lonDeg * DEG;
    return [r * Math.cos(la) * Math.sin(lo), r * Math.sin(la), r * Math.cos(la) * Math.cos(lo)];
  }
  let sunDir = (function () {
    const s = subsolarPoint(new Date());
    return sph(s.lat, s.lon, 1);
  })();
  let lastSunUpdate = 0;

  /* ============================================================
   * 4. 행렬 수학 (column-major)
   * ============================================================ */
  function vecSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function vecCross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function vecDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function vecNorm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

  function mat4LookAt(eye, center, up) {
    const z = vecNorm(vecSub(eye, center));
    const x = vecNorm(vecCross(up, z));
    const y = vecCross(z, x);
    return new Float32Array([
      x[0], y[0], z[0], 0,
      x[1], y[1], z[1], 0,
      x[2], y[2], z[2], 0,
      -vecDot(x, eye), -vecDot(y, eye), -vecDot(z, eye), 1
    ]);
  }
  function mat4Perspective(fovYRad, aspect, near, far) {
    const f = 1 / Math.tan(fovYRad / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0
    ]);
  }
  function mat4Mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        let s = 0;
        for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
        o[c * 4 + r] = s;
      }
    }
    return o;
  }
  function projectPoint(m, p) {
    return [
      m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
      m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
      m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
      m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]
    ];
  }

  /* ============================================================
   * 5. 별 배경
   * ============================================================ */
  let starSeed = 20261227;
  function rand() {
    starSeed = (starSeed * 1664525 + 1013904223) >>> 0;
    return starSeed / 4294967296;
  }
  function drawStars() {
    const c = els.starCanvas;
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = window.innerWidth, h = window.innerHeight;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const n = Math.round((w * h) / 1500);
    for (let i = 0; i < n; i++) {
      const x = rand() * w, y = rand() * h;
      const r = rand() < 0.92 ? rand() * 0.9 + 0.2 : rand() * 1.5 + 0.6;
      const a = rand() * 0.65 + 0.2;
      const tint = rand();
      ctx.fillStyle = tint < 0.75 ? `rgba(200,230,255,${a.toFixed(2)})` : tint < 0.9 ? `rgba(255,225,190,${a.toFixed(2)})` : `rgba(150,200,255,${a.toFixed(2)})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  }

  /* ============================================================
   * 6. WebGL 지구본
   * ============================================================ */
  const GL = { gl: null, ok: false, dpr: 1 };

  const GLOBE_VS = [
    'attribute vec3 aPos;',
    'attribute vec2 aUv;',
    'uniform mat4 uMVP;',
    'varying vec2 vUv;',
    'varying vec3 vNormal;',
    'varying vec3 vWorld;',
    'void main() {',
    '  vUv = aUv;',
    '  vNormal = aPos;',
    '  vWorld = aPos;',
    '  gl_Position = uMVP * vec4(aPos, 1.0);',
    '}'
  ].join('\n');

  const GLOBE_FS = [
    'precision highp float;',
    'varying vec2 vUv;',
    'varying vec3 vNormal;',
    'varying vec3 vWorld;',
    'uniform sampler2D uLand;',
    'uniform vec3 uEye;',
    'uniform vec3 uSunDir;',
    'uniform float uMode;',
    'uniform float uTime;',
    'uniform vec2 uTexel;',
    'float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    'float vnoise(vec2 p) {',
    '  vec2 i = floor(p); vec2 f = fract(p);',
    '  f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);',
    '}',
    'vec3 ironbow(float t) {',
    '  vec3 c = vec3(0.015, 0.008, 0.06);',
    '  c = mix(c, vec3(0.30, 0.03, 0.48), smoothstep(0.02, 0.28, t));',
    '  c = mix(c, vec3(0.88, 0.10, 0.42), smoothstep(0.28, 0.52, t));',
    '  c = mix(c, vec3(1.00, 0.42, 0.06), smoothstep(0.52, 0.72, t));',
    '  c = mix(c, vec3(1.00, 0.86, 0.22), smoothstep(0.72, 0.88, t));',
    '  c = mix(c, vec3(1.00, 1.00, 0.94), smoothstep(0.88, 1.0, t));',
    '  return c;',
    '}',
    'void main() {',
    '  float land = texture2D(uLand, vUv).r;',
    '  float lR = texture2D(uLand, vUv + vec2(uTexel.x * 1.5, 0.0)).r;',
    '  float lL = texture2D(uLand, vUv - vec2(uTexel.x * 1.5, 0.0)).r;',
    '  float lU = texture2D(uLand, vUv + vec2(0.0, uTexel.y * 1.5)).r;',
    '  float lD = texture2D(uLand, vUv - vec2(0.0, uTexel.y * 1.5)).r;',
    '  float edge = clamp((abs(lR - lL) + abs(lU - lD)) * 1.9, 0.0, 1.0);',
    '  float landA = smoothstep(0.35, 0.65, land);',
    '  float n = vnoise(vUv * vec2(420.0, 210.0));',
    '  float n2 = vnoise(vUv * vec2(90.0, 45.0));',
    '  vec3 N = normalize(vNormal);',
    '  float sun = dot(N, uSunDir);',
    '  float day = smoothstep(-0.18, 0.30, sun);',
    '  float term = exp(-abs(sun) * 9.0);',
    '  vec3 V = normalize(uEye - vWorld);',
    '  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);',
    '  vec3 ocean = mix(vec3(0.010, 0.040, 0.072), vec3(0.018, 0.065, 0.105), n2 * 0.6 + 0.2);',
    '  vec3 landC = mix(vec3(0.055, 0.130, 0.115), vec3(0.095, 0.190, 0.140), n * 0.55 + n2 * 0.45);',
    '  vec3 base = mix(ocean, landC, landA);',
    '  float light = mix(0.55, 1.18, day);',
    '  base *= light;',
    '  float lv = vnoise(vUv * vec2(1900.0, 950.0));',
    '  float lights = landA * (1.0 - day) * smoothstep(0.80, 0.97, lv) * (0.35 + 0.65 * n2);',
    '  base += vec3(1.0, 0.74, 0.36) * lights * 0.8;',
    '  base += vec3(0.55, 0.22, 0.05) * term * 0.35;',
    '  float coastGlow = edge * (0.55 + 0.45 * day);',
    '  base += vec3(0.28, 0.86, 1.0) * coastGlow * 0.85;',
    '  base += vec3(0.10, 0.45, 0.80) * fres * 0.75;',
    '  float luma = dot(base, vec3(0.299, 0.587, 0.114));',
    '  vec3 outc = base;',
    '  if (uMode > 0.5 && uMode < 1.5) {',
    '    float t = clamp(luma * 2.1 + landA * 0.16 + edge * 0.35, 0.0, 1.0);',
    '    outc = ironbow(t);',
    '  } else if (uMode > 1.5 && uMode < 2.5) {',
    '    float g = pow(clamp(luma * 1.35 + 0.06, 0.0, 1.0), 0.85);',
    '    float grain = hash(gl_FragCoord.xy * 0.7 + uTime);',
    '    outc = vec3(0.10, 0.95, 0.32) * (g * 1.35 + grain * 0.06);',
    '    outc += vec3(0.02, 0.12, 0.04) * fres;',
    '  } else if (uMode > 2.5 && uMode < 3.5) {',
    '    float scan = 0.78 + 0.22 * sin(gl_FragCoord.y * 1.9);',
    '    outc = mix(vec3(luma), base, 0.55) * scan * 1.15;',
    '    outc += vec3(0.02, 0.08, 0.10) * scan;',
    '  } else if (uMode > 3.5) {',
    '    float m = pow(clamp(luma * 1.5, 0.0, 1.0), 0.9);',
    '    outc = vec3(m * 0.92, m * 0.97, m * 1.05) + vec3(0.05, 0.05, 0.06) * fres;',
    '  }',
    '  gl_FragColor = vec4(outc, 1.0);',
    '}'
  ].join('\n');

  const FLAT_VS = [
    'attribute vec3 aPos;',
    'uniform mat4 uMVP;',
    'uniform float uPointSize;',
    'void main() {',
    '  gl_Position = uMVP * vec4(aPos, 1.0);',
    '  gl_PointSize = uPointSize;',
    '}'
  ].join('\n');

  const FLAT_FS = [
    'precision mediump float;',
    'uniform vec4 uColor;',
    'uniform float uRound;',
    'void main() {',
    '  if (uRound > 0.5) {',
    '    vec2 c = gl_PointCoord - vec2(0.5);',
    '    if (dot(c, c) > 0.25) discard;',
    '  }',
    '  gl_FragColor = uColor;',
    '}'
  ].join('\n');

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw new Error('shader compile error: ' + log);
    }
    return sh;
  }
  function createProgram(gl, vsSrc, fsSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    const p = gl.createProgram();
    gl.attachShader(p, vs); gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error('program link error: ' + gl.getProgramInfoLog(p));
    }
    return p;
  }

  function buildSphere(latSeg, lonSeg) {
    const verts = [], idx = [];
    for (let i = 0; i <= latSeg; i++) {
      const lat = 90 - (i * 180) / latSeg;
      for (let j = 0; j <= lonSeg; j++) {
        const lon = -180 + (j * 360) / lonSeg;
        const p = sph(lat, lon, 1);
        verts.push(p[0], p[1], p[2], (lon + 180) / 360, (90 - lat) / 180);
      }
    }
    const row = lonSeg + 1;
    for (let i = 0; i < latSeg; i++) {
      for (let j = 0; j < lonSeg; j++) {
        const a = i * row + j, b = i * row + j + 1, c = (i + 1) * row + j + 1, d = (i + 1) * row + j;
        // 바깥에서 볼 때 반시계 방향(CCW)
        idx.push(a, d, c, a, c, b);
      }
    }
    return { verts: new Float32Array(verts), idx: new Uint16Array(idx), count: idx.length };
  }

  function buildGridLines(radius) {
    const minor = [], major = [];
    const seg = (arr, lat1, lon1, lat2, lon2) => {
      const a = sph(lat1, lon1, radius), b = sph(lat2, lon2, radius);
      arr.push(a[0], a[1], a[2], b[0], b[1], b[2]);
    };
    // 경선: 15° 간격
    for (let lon = -180; lon < 180; lon += 15) {
      const arr = (lon === 0 || lon % 45 === 0) ? major : minor;
      for (let lat = -78; lat < 78; lat += 3) seg(arr, lat, lon, lat + 3, lon);
    }
    // 위선: 15° 간격
    for (let lat = -75; lat <= 75; lat += 15) {
      const arr = (lat === 0 || Math.abs(lat) === 45) ? major : minor;
      for (let lon = -180; lon < 180; lon += 4) seg(arr, lat, lon, lat, lon + 4);
    }
    return { minor: new Float32Array(minor), major: new Float32Array(major) };
  }

  const gfx = {
    globeProg: null, flatProg: null,
    globeLoc: {}, flatLoc: {},
    sphereBuf: null, sphereIndexCount: 0,
    gridMinorBuf: null, gridMinorCount: 0, gridMajorBuf: null, gridMajorCount: 0,
    trailBuf: null, trailCapacity: 0,
    landTex: null, placeholderTex: null, texReady: false,
    enabledAttribs: []
  };

  function initGL() {
    const canvas = els.globe;
    let gl = null;
    try {
      gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: false, depth: true, powerPreference: 'high-performance' })
        || canvas.getContext('experimental-webgl');
    } catch (e) { gl = null; }
    if (!gl) {
      els.glFail.hidden = false;
      els.stage.dataset.gl = 'unsupported';
      return false;
    }
    GL.gl = gl;
    try {
      gfx.globeProg = createProgram(gl, GLOBE_VS, GLOBE_FS);
      gfx.flatProg = createProgram(gl, FLAT_VS, FLAT_FS);
    } catch (err) {
      console.error(err);
      els.glFail.hidden = false;
      els.stage.dataset.gl = 'unsupported';
      return false;
    }
    const gp = gfx.globeProg, fp = gfx.flatProg;
    gfx.globeLoc = {
      aPos: gl.getAttribLocation(gp, 'aPos'), aUv: gl.getAttribLocation(gp, 'aUv'),
      uMVP: gl.getUniformLocation(gp, 'uMVP'), uLand: gl.getUniformLocation(gp, 'uLand'),
      uEye: gl.getUniformLocation(gp, 'uEye'), uSunDir: gl.getUniformLocation(gp, 'uSunDir'),
      uMode: gl.getUniformLocation(gp, 'uMode'), uTime: gl.getUniformLocation(gp, 'uTime'),
      uTexel: gl.getUniformLocation(gp, 'uTexel')
    };
    gfx.flatLoc = {
      aPos: gl.getAttribLocation(fp, 'aPos'), uMVP: gl.getUniformLocation(fp, 'uMVP'),
      uPointSize: gl.getUniformLocation(fp, 'uPointSize'), uColor: gl.getUniformLocation(fp, 'uColor'),
      uRound: gl.getUniformLocation(fp, 'uRound')
    };

    // 구체
    const sp = buildSphere(48, 96);
    gfx.sphereBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, gfx.sphereBuf);
    gl.bufferData(gl.ARRAY_BUFFER, sp.verts, gl.STATIC_DRAW);
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, sp.idx, gl.STATIC_DRAW);
    gfx.sphereIndexBuf = ib;
    gfx.sphereIndexCount = sp.count;

    // 격자
    const gr = buildGridLines(1.003);
    gfx.gridMinorBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, gfx.gridMinorBuf);
    gl.bufferData(gl.ARRAY_BUFFER, gr.minor, gl.STATIC_DRAW);
    gfx.gridMinorCount = gr.minor.length / 3;
    gfx.gridMajorBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, gfx.gridMajorBuf);
    gl.bufferData(gl.ARRAY_BUFFER, gr.major, gl.STATIC_DRAW);
    gfx.gridMajorCount = gr.major.length / 3;

    // 궤적 (동적)
    gfx.trailCapacity = TRAIL_MAX * 3;
    gfx.trailBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, gfx.trailBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(gfx.trailCapacity), gl.DYNAMIC_DRAW);

    // 1x1 자리표시 텍스처
    gfx.placeholderTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, gfx.placeholderTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 1, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, new Uint8Array([0]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

    // 대륙 마스크 텍스처 로드
    const img = new Image();
    img.onload = function () {
      try {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gfx.landTex = tex;
        gfx.texReady = true;
      } catch (e) {
        console.warn('land texture failed', e);
      }
    };
    img.onerror = function () { console.warn('land mask image failed to load'); };
    img.src = 'assets/landmask.png';

    canvas.addEventListener('webglcontextlost', function (ev) {
      ev.preventDefault();
      els.glFail.hidden = false;
      els.glFail.firstElementChild.textContent = '그래픽 컨텍스트가 일시적으로 끊겼습니다. 페이지를 새로고침해 주세요.';
      els.stage.dataset.gl = 'lost';
    }, false);

    GL.ok = true;
    return true;
  }

  function resetAttribs() {
    const gl = GL.gl;
    for (let i = 0; i < gfx.enabledAttribs.length; i++) gl.disableVertexAttribArray(gfx.enabledAttribs[i]);
    gfx.enabledAttribs.length = 0;
  }
  function enableAttrib(loc, size, stride, offset) {
    if (loc < 0) return;
    const gl = GL.gl;
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset);
    gfx.enabledAttribs.push(loc);
  }

  function updateTrailBuffer() {
    const gl = GL.gl;
    if (!gl || !gfx.trailBuf) return;
    const t = state.iss.trail;
    const arr = new Float32Array(t.length * 3);
    for (let i = 0; i < t.length; i++) { arr[i * 3] = t[i][0]; arr[i * 3 + 1] = t[i][1]; arr[i * 3 + 2] = t[i][2]; }
    gl.bindBuffer(gl.ARRAY_BUFFER, gfx.trailBuf);
    gl.bufferData(gl.ARRAY_BUFFER, arr, gl.DYNAMIC_DRAW);
    gfx.trailCount = t.length;
  }

  function radiusPx() {
    return (H / 2) / (cam.dist * TAN_HALF_FOV);
  }

  // 상세 카드·답변이 열려 있을 때 시선 중심을 보이는 영역 가운데로 올림 (px, 음수=위)
  let viewShift = 0;
  function viewShiftTarget() {
    if (els.detailCard.hidden) return 0;
    const top = els.topStack.getBoundingClientRect().bottom + 8;
    const cardTop = els.detailCard.getBoundingClientRect().top - 8;
    if (cardTop - top < 90) return 0;
    const center = clamp((top + cardTop) / 2, top + 36, cardTop - 36);
    return clamp(center - H / 2, -H * 0.30, 0);
  }

  function drawScene(eye, mvp, now) {
    if (!GL.ok) return;
    const gl = GL.gl;
    const canvas = els.globe;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.frontFace(gl.CCW);
    gl.disable(gl.BLEND);

    // --- 지구본 ---
    gl.useProgram(gfx.globeProg);
    const glL = gfx.globeLoc;
    gl.uniformMatrix4fv(glL.uMVP, false, mvp);
    gl.uniform3f(glL.uEye, eye[0], eye[1], eye[2]);
    gl.uniform3f(glL.uSunDir, sunDir[0], sunDir[1], sunDir[2]);
    gl.uniform1f(glL.uMode, MODE_INDEX[state.mode]);
    gl.uniform1f(glL.uTime, now / 1000);
    gl.uniform2f(glL.uTexel, 1 / TEX_W, 1 / TEX_H);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, gfx.texReady && gfx.landTex ? gfx.landTex : gfx.placeholderTex);
    gl.uniform1i(glL.uLand, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, gfx.sphereBuf);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gfx.sphereIndexBuf);
    enableAttrib(glL.aPos, 3, 20, 0);
    enableAttrib(glL.aUv, 2, 20, 12);
    gl.drawElements(gl.TRIANGLES, gfx.sphereIndexCount, gl.UNSIGNED_SHORT, 0);
    resetAttribs();

    // --- 격자 · 궤적 (반투명 선) ---
    const wantGrid = state.layers.grid;
    const trailCount = state.layers.iss && state.iss.trail.length > 1 ? state.iss.trail.length : 0;
    if (wantGrid || trailCount) {
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.useProgram(gfx.flatProg);
      const fl = gfx.flatLoc;
      gl.uniformMatrix4fv(fl.uMVP, false, mvp);

      if (wantGrid) {
        gl.uniform1f(fl.uPointSize, 1);
        gl.uniform1f(fl.uRound, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, gfx.gridMinorBuf);
        enableAttrib(fl.aPos, 3, 12, 0);
        gl.uniform4f(fl.uColor, 0.30, 0.86, 1.0, 0.20);
        gl.drawArrays(gl.LINES, 0, gfx.gridMinorCount);
        resetAttribs();

        gl.bindBuffer(gl.ARRAY_BUFFER, gfx.gridMajorBuf);
        enableAttrib(fl.aPos, 3, 12, 0);
        gl.uniform4f(fl.uColor, 0.55, 0.95, 1.0, 0.46);
        gl.drawArrays(gl.LINES, 0, gfx.gridMajorCount);
        resetAttribs();
      }

      if (trailCount) {
        gl.bindBuffer(gl.ARRAY_BUFFER, gfx.trailBuf);
        enableAttrib(fl.aPos, 3, 12, 0);
        gl.uniform1f(fl.uPointSize, 1);
        gl.uniform1f(fl.uRound, 0);
        gl.uniform4f(fl.uColor, 1.0, 0.84, 0.36, 0.9);
        gl.drawArrays(gl.LINE_STRIP, 0, trailCount);
        gl.uniform1f(fl.uPointSize, 3.2 * GL.dpr);
        gl.uniform1f(fl.uRound, 1);
        gl.uniform4f(fl.uColor, 1.0, 0.90, 0.55, 0.8);
        gl.drawArrays(gl.POINTS, 0, trailCount);
        resetAttribs();
      }

      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
  }

  /* ============================================================
   * 7. 카메라
   * ============================================================ */
  function eyePos() {
    return sph(cam.lat, cam.lon, cam.dist);
  }
  function shortestDelta(from, to) {
    let d = ((to - from + 540) % 360) - 180;
    return d;
  }
  function setDist(d) {
    cam.dist = clamp(d, MIN_DIST, MAX_DIST);
    cam.anim = null;
  }
  function focusOn(lat, lon, dist, opts) {
    opts = opts || {};
    cam.auto = false;
    cam.vLat = 0; cam.vLon = 0;
    cam.anim = {
      t0: performance.now(),
      dur: opts.dur || 1000,
      from: { lat: cam.lat, lon: cam.lon, dist: cam.dist },
      to: { lat: clamp(lat, -80, 80), lon: cam.lon + shortestDelta(cam.lon, lon), dist: clamp(dist != null ? dist : Math.min(cam.dist, 2.7), MIN_DIST, MAX_DIST) },
      resumeAuto: !!opts.resumeAuto
    };
  }
  function zoomBy(factor) {
    cam.auto = false;
    setDist(cam.dist * factor);
  }
  function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function stepCamera(now, dt) {
    if (cam.anim) {
      const a = cam.anim;
      const k = clamp((now - a.t0) / a.dur, 0, 1);
      const e = easeInOut(k);
      cam.lat = a.from.lat + (a.to.lat - a.from.lat) * e;
      cam.lon = a.from.lon + (a.to.lon - a.from.lon) * e;
      cam.dist = a.from.dist + (a.to.dist - a.from.dist) * e;
      if (k >= 1) { cam.anim = null; if (a.resumeAuto) cam.auto = true; }
    } else if (cam.auto && pointers.size === 0) {
      cam.lon += 0.02 * (dt / 16.67);
    } else if (pointers.size === 0 && (Math.abs(cam.vLon) > 0.002 || Math.abs(cam.vLat) > 0.002)) {
      cam.lon += cam.vLon;
      cam.lat = clamp(cam.lat + cam.vLat, -80, 80);
      cam.vLon *= 0.92; cam.vLat *= 0.92;
    }
  }

  /* ---------- 포인터(드래그·핀치) ---------- */
  const pointers = new Map();
  let dragStart = null;
  let pinchPrev = 0;
  let lastMoveT = 0;

  function onPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const c = els.globe;
    try { c.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      dragStart = { x: e.clientX, y: e.clientY, moved: false, t: performance.now() };
      cam.vLat = 0; cam.vLon = 0;
      cam.anim = null;
      c.classList.add('dragging');
    } else if (pointers.size === 2) {
      const p = Array.from(pointers.values());
      pinchPrev = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      dragStart = null;
      cam.anim = null;
      cam.auto = false;
    }
  }
  function onPointerMove(e) {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    const now = performance.now();

    if (pointers.size === 1 && dragStart) {
      if (!dragStart.moved && Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y) > 5) {
        dragStart.moved = true; cam.auto = false; cam.anim = null;
      }
      if (dragStart.moved) {
        const degPerPx = (180 / Math.PI) / radiusPx();
        cam.lon -= dx * degPerPx;
        cam.lat = clamp(cam.lat + dy * degPerPx, -80, 80);
        const dts = Math.max(1, now - lastMoveT);
        cam.vLon = (-dx * degPerPx) * Math.min(1, 16.67 / dts) * 0.7 + cam.vLon * 0.3;
        cam.vLat = (dy * degPerPx) * Math.min(1, 16.67 / dts) * 0.7 + cam.vLat * 0.3;
        lastMoveT = now;
      }
    } else if (pointers.size === 2) {
      const arr = Array.from(pointers.values());
      const d = Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y);
      if (pinchPrev > 0 && d > 0) {
        cam.dist = clamp(cam.dist * (pinchPrev / d), MIN_DIST, MAX_DIST);
      }
      pinchPrev = d;
    }
  }
  function onPointerUp(e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinchPrev = 0;
    if (pointers.size === 0) {
      els.globe.classList.remove('dragging');
      if (dragStart && dragStart.moved && performance.now() - lastMoveT > 90) { cam.vLon = 0; cam.vLat = 0; }
      if (dragStart && !dragStart.moved && state.selected) hideDetail();
      dragStart = null;
    }
  }
  function onWheel(e) {
    e.preventDefault();
    cam.auto = false;
    setDist(cam.dist * Math.exp(e.deltaY * 0.0012));
  }

  /* ============================================================
   * 8. 마커
   * ============================================================ */
  const quakeMarkers = [];
  const cityMarkers = [];
  let issMarker = null;

  function placeMarker(m, eye, mvp) {
    if (m.forceOff) {
      if (!m.hidden) { m.el.classList.add('off'); m.hidden = true; }
      return;
    }
    const n = sph(m.lat, m.lon, 1);
    const vis = (n[0] * eye[0] + n[1] * eye[1] + n[2] * eye[2]) > 1.004;
    if (!vis) {
      if (!m.hidden) { m.el.classList.add('off'); m.hidden = true; }
      return;
    }
    const r = m.radius || 1.005;
    const clip = projectPoint(mvp, [n[0] * r, n[1] * r, n[2] * r]);
    if (clip[3] <= 0.0001) {
      if (!m.hidden) { m.el.classList.add('off'); m.hidden = true; }
      return;
    }
    const x = ((clip[0] / clip[3]) * 0.5 + 0.5) * W;
    const y = (1 - ((clip[1] / clip[3]) * 0.5 + 0.5)) * H;
    if (m.hidden) { m.el.classList.remove('off'); m.hidden = false; }
    if (m.px === undefined || Math.abs(m.px - x) > 0.2 || Math.abs(m.py - y) > 0.2) {
      m.px = x; m.py = y;
      m.el.style.transform = m.anchor === 'origin'
        ? `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
        : `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
    m.sx = x; m.sy = y;
  }

  function updateMarkers(eye, mvp) {
    for (let i = 0; i < quakeMarkers.length; i++) placeMarker(quakeMarkers[i], eye, mvp);
    for (let i = 0; i < cityMarkers.length; i++) placeMarker(cityMarkers[i], eye, mvp);
    if (issMarker) placeMarker(issMarker, eye, mvp);
  }

  function buildQuakeMarkers() {
    for (const m of quakeMarkers) m.el.remove();
    quakeMarkers.length = 0;
    for (const q of state.quakes) {
      const tier = q.mag >= 6 ? 4 : q.mag >= 5 ? 3 : q.mag >= 4 ? 2 : q.mag >= 3 ? 1 : 0;
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'mk q q' + tier + (q.mag >= 5 ? ' showtag' : '');
      el.dataset.tier = String(tier);
      el.dataset.id = q.id;
      el.setAttribute('aria-label', '규모 ' + q.mag.toFixed(1) + ' 지진 — ' + q.place);
      const ring = document.createElement('span'); ring.className = 'qring';
      const dot = document.createElement('span'); dot.className = 'qdot';
      const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = 'M' + q.mag.toFixed(1);
      el.append(ring, dot, tag);
      el.addEventListener('click', function (ev) {
        ev.stopPropagation();
        selectQuake(q.id, true);
      });
      els.markers.appendChild(el);
      quakeMarkers.push({ el, lat: q.lat, lon: q.lon, id: q.id, radius: 1.005, anchor: 'center', forceOff: !state.layers.quakes, hidden: false, tier });
    }
    updateSelectionClasses();
  }

  function buildCityMarkers() {
    for (const c of CITIES) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'mk city pos-' + (c.pos || 'right');
      el.dataset.city = c.id;
      el.setAttribute('aria-label', c.name + ' 관측 거점 — 날씨 보기');
      const dot = document.createElement('span'); dot.className = 'cdot';
      const label = document.createElement('span'); label.className = 'clabel'; label.textContent = c.name;
      const temp = document.createElement('b'); temp.className = 'ctemp'; temp.textContent = '';
      label.appendChild(temp);
      el.append(dot, label);
      el.addEventListener('click', function (ev) {
        ev.stopPropagation();
        focusCity(c, true);
      });
      els.markers.appendChild(el);
      cityMarkers.push({ el, lat: c.lat, lon: c.lon, id: c.id, city: c, radius: 1.005, anchor: 'origin', forceOff: !state.layers.cities, hidden: false, tempEl: temp });
    }
  }

  function buildIssMarker() {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'mk iss off';
    el.setAttribute('aria-label', 'ISS 국제우주정거장 실시간 위치 — 상세 보기');
    el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9.5" width="6" height="5" rx="1" fill="currentColor"/><rect x="1" y="10.5" width="7" height="3" fill="currentColor" opacity=".85"/><rect x="16" y="10.5" width="7" height="3" fill="currentColor" opacity=".85"/><rect x="11.2" y="6" width="1.6" height="3.5" fill="currentColor"/></svg><span class="clabel">ISS</span>';
    el.addEventListener('click', function (ev) {
      ev.stopPropagation();
      selectIss(true);
    });
    els.markers.appendChild(el);
    issMarker = { el, lat: 0, lon: 0, radius: 1.02, anchor: 'origin', forceOff: true, hidden: true };
  }

  function updateSelectionClasses() {
    const sel = state.selected;
    for (const m of quakeMarkers) m.el.classList.toggle('selected', !!(sel && sel.type === 'quake' && sel.id === m.id));
    for (const m of cityMarkers) m.el.classList.toggle('selected', !!(sel && sel.type === 'city' && sel.id === m.id));
    if (issMarker) issMarker.el.classList.toggle('selected', !!(sel && sel.type === 'iss'));
  }

  /* ============================================================
   * 9. 데이터: 지진 (USGS)
   * ============================================================ */
  async function fetchQuakes() {
    try {
      const r = await fetch(USGS_URL, { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      const feats = Array.isArray(j.features) ? j.features : [];
      const list = [];
      for (const f of feats) {
        const p = f.properties || {};
        const c = (f.geometry && f.geometry.coordinates) || [];
        const q = {
          id: f.id, mag: Number(p.mag), place: p.place || '알 수 없는 위치', time: Number(p.time),
          url: p.url || '', status: p.status || '', depth: Number(c[2]), lon: Number(c[0]), lat: Number(c[1])
        };
        if (Number.isFinite(q.lat) && Number.isFinite(q.lon) && Number.isFinite(q.mag)) list.push(q);
      }
      list.sort(function (a, b) { return b.mag - a.mag; });
      state.quakes = list;
      state.quakeStatus = 'ok';
      state.quakeErr = null;
      state.quakeUpdated = Date.now();
      buildQuakeMarkers();
      updateQuakeChip();
      if (state.selected && state.selected.type === 'quake') {
        const q = state.quakes.find(function (x) { return x.id === state.selected.id; });
        if (q) showQuakeDetail(q);
      }
    } catch (err) {
      state.quakeErr = String((err && err.message) || err);
      state.quakeStatus = state.quakes.length ? 'warn' : 'err';
      updateQuakeChip();
    }
  }

  function updateQuakeChip() {
    const c = els.chipQuakes;
    const n = state.quakes.length;
    if (state.quakeStatus === 'loading') { c.dataset.state = 'loading'; c.textContent = '지진 불러오는 중…'; }
    else if (state.quakeStatus === 'ok') { c.dataset.state = 'ok'; c.textContent = '지진 ' + n + '건 · 24h'; }
    else if (state.quakeStatus === 'warn') { c.dataset.state = 'warn'; c.textContent = '지진 지연 · ' + n + '건'; }
    else { c.dataset.state = 'err'; c.textContent = '지진 오프라인'; }
    c.title = 'USGS M2.5+ 최근 24시간' + (state.quakeUpdated ? ' · ' + fmtKst(state.quakeUpdated) + ' 수신' : '');
  }

  /* ============================================================
   * 10. 데이터: ISS (wheretheiss.at)
   * ============================================================ */
  function pushTrail(lat, lon) {
    const t = state.iss.trail;
    const p = sph(lat, lon, 1.03);
    if (t.length) {
      const l = t[t.length - 1];
      if (Math.hypot(l[0] - p[0], l[1] - p[1], l[2] - p[2]) < 0.002) return;
    }
    t.push(p);
    if (t.length > TRAIL_MAX) t.shift();
    updateTrailBuffer();
  }

  async function fetchIss() {
    if (state.iss.inflight) return;
    state.iss.inflight = true;
    state.iss.lastTry = Date.now();
    try {
      const r = await fetch(ISS_URL, { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const d = await r.json();
      if (typeof d.latitude !== 'number' || typeof d.longitude !== 'number') throw new Error('잘못된 응답');
      state.iss.data = {
        lat: d.latitude, lon: d.longitude, alt: Number(d.altitude), vel: Number(d.velocity),
        vis: d.visibility || '', ts: Number(d.timestamp) * 1000, footprint: Number(d.footprint)
      };
      state.iss.lastOk = Date.now();
      state.iss.fails = 0;
      state.iss.err = null;
      state.iss.status = 'ok';
      if (issMarker) {
        issMarker.lat = state.iss.data.lat;
        issMarker.lon = state.iss.data.lon;
        issMarker.forceOff = !state.layers.iss;
        issMarker.el.classList.remove('stale');
        var st = state.iss.data.ts;
        issMarker.el.title = 'ISS · 고도 ' + Math.round(state.iss.data.alt) + ' km · 수신 ' + fmtTimeKst(Date.now()) + ' KST (관측 시각 ' + fmtTimeKst(st) + ' KST)';
      }
      pushTrail(state.iss.data.lat, state.iss.data.lon);
      updateIssChip();
      if (state.selected && state.selected.type === 'iss') showIssDetail();
    } catch (err) {
      state.iss.fails++;
      state.iss.err = String((err && err.message) || err);
      state.iss.status = 'retry';
      if (issMarker) issMarker.el.classList.add('stale');
      updateIssChip();
      if (state.selected && state.selected.type === 'iss') showIssDetail();
    } finally {
      state.iss.inflight = false;
    }
  }

  function updateIssChip() {
    const c = els.chipIss;
    const d = state.iss.data;
    if (state.iss.status === 'loading') { c.dataset.state = 'loading'; c.textContent = 'ISS 연결 중…'; }
    else if (state.iss.status === 'ok') { c.dataset.state = 'ok'; c.textContent = 'ISS LIVE · ' + Math.round(d.alt) + ' km'; }
    else if (d) { c.dataset.state = 'warn'; c.textContent = 'ISS 오프라인 · 재시도 중'; }
    else { c.dataset.state = 'err'; c.textContent = 'ISS 오프라인 · 재시도 중'; }
    c.title = 'wheretheiss.at 실시간 ISS' + (state.iss.lastOk ? ' · 마지막 수신 ' + fmtTimeKst(state.iss.lastOk) + ' KST' : '');
  }

  /* ============================================================
   * 11. 데이터: 날씨 (Open-Meteo)
   * ============================================================ */
  async function fetchWeather() {
    try {
      const lat = CITIES.map(function (c) { return c.lat; }).join(',');
      const lon = CITIES.map(function (c) { return c.lon; }).join(',');
      const url = WX_URL + '?latitude=' + lat + '&longitude=' + lon +
        '&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m,is_day&timezone=auto';
      const r = await fetch(url, { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      const arr = Array.isArray(j) ? j : [j];
      let ok = 0;
      for (let i = 0; i < arr.length; i++) {
        const c = CITIES[i];
        const cur = arr[i] && arr[i].current;
        if (!c || !cur) continue;
        c.wx = {
          temp: cur.temperature_2m, feels: cur.apparent_temperature, rh: cur.relative_humidity_2m,
          precip: cur.precipitation, wind: cur.wind_speed_10m, dir: cur.wind_direction_10m,
          code: cur.weather_code, isDay: cur.is_day, time: cur.time, tz: arr[i].timezone_abbreviation || ''
        };
        ok++;
        const m = cityMarkers.find(function (x) { return x.id === c.id; });
        if (m && m.tempEl) m.tempEl.textContent = (c.wx.temp == null ? '' : ' ' + Math.round(c.wx.temp) + '°');
      }
      state.weather.status = ok > 0 ? 'ok' : 'err';
      state.weather.err = ok > 0 ? null : '빈 응답';
      state.weather.updated = Date.now();
      updateWxChip(ok);
      if (state.selected && state.selected.type === 'city') showCityDetail(getCity(state.selected.id));
    } catch (err) {
      state.weather.status = 'err';
      state.weather.err = String((err && err.message) || err);
      updateWxChip(0);
      if (state.selected && state.selected.type === 'city') showCityDetail(getCity(state.selected.id));
    }
  }

  function updateWxChip(ok) {
    const c = els.chipWx;
    if (state.weather.status === 'loading') { c.dataset.state = 'loading'; c.textContent = '날씨 불러오는 중…'; }
    else if (state.weather.status === 'ok') { c.dataset.state = 'ok'; c.textContent = '날씨 ' + ok + '/' + CITIES.length; }
    else { c.dataset.state = 'err'; c.textContent = '날씨 오프라인'; }
    c.title = 'Open-Meteo 현재 날씨' + (state.weather.updated ? ' · ' + fmtKst(state.weather.updated) + ' 수신' : '');
  }

  function getCity(id) { return CITIES.find(function (c) { return c.id === id; }) || null; }

  /* ============================================================
   * 12. 상세 카드 · 선택
   * ============================================================ */
  function renderDetail(d) {
    els.detailCard.hidden = false;
    els.dcKicker.textContent = d.kicker || '';
    els.dcTitle.textContent = d.title || '';
    els.dcRows.textContent = '';
    for (const pair of (d.rows || [])) {
      const row = document.createElement('div'); row.className = 'dc-row';
      const k = document.createElement('span'); k.className = 'k'; k.textContent = pair[0];
      const v = document.createElement('span'); v.className = 'v'; v.textContent = pair[1];
      row.append(k, v);
      els.dcRows.appendChild(row);
    }
    if (d.link && d.link.href) {
      els.dcLink.href = d.link.href;
      els.dcLink.textContent = d.link.label || '원문 보기 ↗';
      els.dcLink.hidden = false;
    } else {
      els.dcLink.hidden = true;
      els.dcLink.removeAttribute('href');
    }
  }

  function hideDetail() {
    els.detailCard.hidden = true;
    state.selected = null;
    updateSelectionClasses();
    if (els.targetBox) els.targetBox.hidden = true;
  }

  function showQuakeDetail(q) {
    state.selected = { type: 'quake', id: q.id };
    updateSelectionClasses();
    renderDetail({
      kicker: 'SEISMIC EVENT · USGS',
      title: 'M ' + q.mag.toFixed(1) + ' — ' + q.place,
      rows: [
        ['규모', 'M ' + q.mag.toFixed(1)],
        ['깊이', q.depth.toFixed(1) + ' km'],
        ['시각 (KST)', fmtKst(q.time)],
        ['좌표', q.lat.toFixed(2) + '°, ' + q.lon.toFixed(2) + '°'],
        ['분석 상태', q.status === 'reviewed' ? '검토됨' : q.status === 'automatic' ? '자동 분석' : (q.status || '—')],
        ['이벤트 ID', q.id]
      ],
      link: q.url ? { href: q.url, label: 'USGS 원문 보기 ↗' } : null
    });
  }

  function selectQuake(id, doFocus) {
    const q = state.quakes.find(function (x) { return x.id === id; });
    if (!q) return;
    if (!state.layers.quakes) setLayer('quakes', true);
    showQuakeDetail(q);
    if (doFocus) focusOn(q.lat, q.lon, 2.9);
  }

  function showCityDetail(city) {
    if (!city) return;
    const isNew = !(state.selected && state.selected.type === 'city' && state.selected.id === city.id);
    state.selected = { type: 'city', id: city.id };
    updateSelectionClasses();
    const wx = city.wx;
    const rows = [
      ['좌표', city.lat.toFixed(4) + ', ' + city.lon.toFixed(4)]
    ];
    if (wx) {
      rows.unshift(
        ['기온', (wx.temp == null ? '—' : wx.temp.toFixed(1) + ' °C')],
        ['체감', (wx.feels == null ? '—' : wx.feels.toFixed(1) + ' °C')],
        ['습도', (wx.rh == null ? '—' : wx.rh + ' %')],
        ['풍속', (wx.wind == null ? '—' : wx.wind.toFixed(1) + ' km/h')],
        ['강수', (wx.precip == null ? '—' : wx.precip.toFixed(1) + ' mm')],
        ['하늘', (WMO[wx.code] || ('코드 ' + wx.code)) + (wx.isDay ? ' · 낮' : ' · 밤')]
      );
      rows.push(['관측 시각', (wx.time || '—').replace('T', ' ') + (wx.tz ? ' (' + wx.tz + ')' : '')]);
    } else {
      rows.unshift(['날씨', state.weather.status === 'loading' ? '수신 중…' : (state.weather.status === 'err' ? '날씨 수신 실패 — 자동 재시도 중' : '수신 대기')]);
    }
    renderDetail({
      kicker: 'OBSERVATION POINT · OPEN-METEO',
      title: city.name + ' (' + city.en + ')',
      rows: rows,
      link: { href: 'https://open-meteo.com/', label: 'Open-Meteo ↗' }
    });
    if (isNew) updateSelectionClasses();
  }

  function focusCity(city, openCard) {
    if (!city) return;
    if (!state.layers.cities) setLayer('cities', true);
    focusOn(city.lat, city.lon, 3.2);
    if (openCard !== false) showCityDetail(city);
    else { state.selected = { type: 'city', id: city.id }; updateSelectionClasses(); }
  }

  function showIssDetail() {
    state.selected = { type: 'iss' };
    updateSelectionClasses();
    const iss = state.iss;
    const d = iss.data;
    const rows = [];
    if (d) {
      rows.push(
        ['위도', d.lat.toFixed(3) + '°'],
        ['경도', d.lon.toFixed(3) + '°'],
        ['고도', (Number.isFinite(d.alt) ? d.alt.toFixed(1) : '—') + ' km'],
        ['속도', (Number.isFinite(d.vel) ? Math.round(d.vel).toLocaleString('ko-KR') : '—') + ' km/h'],
        ['가시성', d.vis === 'daylight' ? '햇빛 받음' : d.vis === 'eclipsed' ? '지구 그림자 속' : (d.vis || '—')],
        ['관측 시각', Number.isFinite(d.ts) && d.ts > 0 ? fmtKst(d.ts) + ' KST' : '—'],
        ['마지막 수신', iss.lastOk ? fmtTimeKst(iss.lastOk) + ' KST' : '—'],
        ['궤적 기록', iss.trail.length + '개 점 (실수신 이동 기록)']
      );
      if (iss.status === 'retry') rows.push(['상태', '오프라인 — 재시도 중 (마지막 수신 위치 표시)']);
    } else {
      rows.push(['상태', iss.status === 'retry' ? '오프라인 — wheretheiss.at에 연결하지 못했습니다. 자동 재시도 중.' : '수신 중…']);
      if (iss.lastTry) rows.push(['마지막 시도', fmtTimeKst(iss.lastTry) + ' KST']);
      if (iss.err) rows.push(['오류', iss.err]);
    }
    renderDetail({
      kicker: 'ORBITAL TRACK · WHERETHEISS.AT',
      title: 'ISS 국제우주정거장 — 실시간',
      rows: rows,
      link: { href: 'https://www.wheretheiss.at/', label: 'wheretheiss.at ↗' }
    });
  }

  function selectIss(doFocus) {
    if (!state.layers.iss) setLayer('iss', true);
    showIssDetail();
    if (doFocus && state.iss.data) focusOn(state.iss.data.lat, state.iss.data.lon, 2.9);
  }

  /* ============================================================
   * 13. HUD 업데이트
   * ============================================================ */
  let lastHudT = 0;
  let hudFramePrev = '';
  let hudClipPrev = '';
  let lastFrameTick = 0;

  function updateHud(now) {
    const R = radiusPx();
    // 상단·하단 UI에 HUD가 가리지 않도록 보이는 띠 안으로 클립
    const tl = els.topStack.getBoundingClientRect().bottom + 2;
    const bl = (els.detailCard.hidden ? els.bottomStack.getBoundingClientRect().top : els.detailCard.getBoundingClientRect().top) - 2;
    const clipKey = Math.round(tl) + '|' + Math.round(bl);
    if (clipKey !== hudClipPrev) {
      hudClipPrev = clipKey;
      if (bl - tl < H - 4) els.hud.style.clipPath = 'inset(' + Math.max(0, Math.round(tl)) + 'px 0px ' + Math.max(0, Math.round(H - bl)) + 'px 0px)';
      else els.hud.style.clipPath = '';
    }
    // 프레임 사각형
    const side = Math.max(140, Math.min(W - 16, R * 2 + 26));
    const key = side.toFixed(0) + '|' + W + '|' + H;
    if (key !== hudFramePrev) {
      hudFramePrev = key;
      els.hudFrame.style.width = side.toFixed(0) + 'px';
      els.hudFrame.style.height = side.toFixed(0) + 'px';
      els.halo.style.width = (R * 2.6).toFixed(0) + 'px';
      els.halo.style.height = (R * 2.6).toFixed(0) + 'px';
    }
    const cy = (H / 2 + viewShift).toFixed(0);
    const left = (W / 2 - side / 2).toFixed(0), top = (H / 2 + viewShift - side / 2).toFixed(0);
    els.hudFrame.style.transform = `translate(${left}px, ${top}px)`;
    els.halo.style.top = cy + 'px';

    // 대상 박스
    if (state.layers.hud && state.selected) {
      let m = null;
      if (state.selected.type === 'quake') m = quakeMarkers.find(function (x) { return x.id === state.selected.id; });
      else if (state.selected.type === 'city') m = cityMarkers.find(function (x) { return x.id === state.selected.id; });
      else if (state.selected.type === 'iss') m = issMarker;
      if (m && !m.hidden && m.sx !== undefined) {
        const sz = state.selected.type === 'quake' ? Math.max(38, (m.tier + 1) * 9 + 20) : 40;
        els.targetBox.hidden = false;
        els.targetBox.style.width = sz + 'px';
        els.targetBox.style.height = sz + 'px';
        els.targetBox.style.transform = `translate(${(m.sx - sz / 2).toFixed(0)}px, ${(m.sy - sz / 2).toFixed(0)}px)`;
        let label = 'TGT';
        if (state.selected.type === 'quake') {
          const q = state.quakes.find(function (x) { return x.id === state.selected.id; });
          label = 'TGT M' + (q ? q.mag.toFixed(1) : '');
        } else if (state.selected.type === 'city') {
          const c = getCity(state.selected.id);
          label = 'TGT ' + (c ? c.name : '');
        } else label = 'TGT ISS';
        if (els.targetLabel.textContent !== label) els.targetLabel.textContent = label;
      } else {
        els.targetBox.hidden = true;
      }
    } else if (!els.targetBox.hidden) {
      els.targetBox.hidden = true;
    }

    // 텍스트 리드아웃 (5Hz)
    if (now - lastHudT > 200) {
      lastHudT = now;
      let lon = ((cam.lon + 540) % 360) - 180;
      const latTxt = Math.abs(cam.lat).toFixed(2) + '°' + (cam.lat >= 0 ? 'N' : 'S');
      const lonTxt = Math.abs(lon).toFixed(2) + '°' + (lon >= 0 ? 'E' : 'W');
      els.hudLatLon.textContent = 'LAT ' + latTxt + ' / LON ' + lonTxt;
      els.hudRange.textContent = 'RNG ' + cam.dist.toFixed(1) + 'R';
      els.hudSensor.textContent = 'SENSOR ' + state.mode.toUpperCase();
      let okCount = 0;
      if (state.quakeStatus === 'ok' || state.quakeStatus === 'warn') okCount++;
      if (state.iss.status === 'ok') okCount++;
      if (state.weather.status === 'ok') okCount++;
      els.hudFeed.textContent = okCount === 3 ? 'FEED LIVE · 3/3' : 'FEED ' + okCount + '/3';
      els.zoomReadout.textContent = 'RNG ' + cam.dist.toFixed(1) + 'R';
    }
  }

  /* ============================================================
   * 14. UI: 답변 · 토스트 · 시계
   * ============================================================ */
  let answerTimer = 0;
  function showAnswer(text, sticky) {
    els.answerText.textContent = text;
    els.answer.hidden = false;
    if (answerTimer) clearTimeout(answerTimer);
    if (!sticky) answerTimer = setTimeout(function () { els.answer.hidden = true; }, 14000);
  }
  function hideAnswer() { els.answer.hidden = true; if (answerTimer) clearTimeout(answerTimer); }

  let toastTimer = 0;
  function showToast(text) {
    els.toast.textContent = text;
    els.toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.hidden = true; }, 2200);
  }

  function tickClock() {
    const now = new Date();
    const u = now.getUTCHours(), um = now.getUTCMinutes(), us = now.getUTCSeconds();
    els.clockUtc.textContent = pad2(u) + ':' + pad2(um) + ':' + pad2(us) + ' UTC';
    const k = (u + 9) % 24;
    els.clockKst.textContent = 'KST ' + pad2(k) + ':' + pad2(um) + ':' + pad2(us);
  }

  /* ============================================================
   * 15. 모드 · 레이어
   * ============================================================ */
  function setMode(mode) {
    if (!(mode in MODE_INDEX)) return;
    state.mode = mode;
    els.stage.dataset.mode = mode;
    $$('.mode-btn', els.modeRow).forEach(function (b) {
      const on = b.dataset.mode === mode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    lastHudT = 0;
  }

  function setLayer(name, on) {
    if (!(name in state.layers)) return;
    state.layers[name] = !!on;
    const btn = els.layerRow.querySelector('[data-layer="' + name + '"]');
    if (btn) {
      btn.classList.toggle('active', !!on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    if (name === 'hud') els.hud.classList.toggle('hud-off', !on);
    if (name === 'quakes') quakeMarkers.forEach(function (m) { m.forceOff = !on; });
    if (name === 'cities') cityMarkers.forEach(function (m) { m.forceOff = !on; });
    if (name === 'iss' && issMarker) issMarker.forceOff = !on || !state.iss.data;
  }

  function resetAll() {
    setMode('normal');
    for (const k of Object.keys(state.layers)) setLayer(k, true);
    hideDetail();
    cam.vLat = 0; cam.vLon = 0;
    focusOn(DEFAULT_VIEW.lat, DEFAULT_VIEW.lon, initialDist, { resumeAuto: true, dur: 1100 });
    return '초기화 완료 — 시점·레이어·센서 모드를 기본값으로 되돌렸습니다.';
  }

  /* ============================================================
   * 16. 자연어 질의
   * ============================================================ */
  const CITY_KEYS = [
    { id: 'jeongeup', re: /정읍|jeongeup|태인/ },
    { id: 'seoul', re: /서울|seoul/ },
    { id: 'tokyo', re: /도쿄|동경|tokyo/ },
    { id: 'sandiego', re: /샌디\s?에이고|샌디\s?에고|샌디\s?디에고|san\s?diego/ },
    { id: 'newyork', re: /뉴욕|new\s?york/ }
  ];
  function matchCity(q) {
    for (const c of CITY_KEYS) if (c.re.test(q)) return getCity(c.id);
    return null;
  }

  function weatherLine(c) {
    if (!c.wx) return c.name + ' — 날씨 ' + (state.weather.status === 'err' ? '수신 실패' : '수신 중');
    return c.name + ' ' + (c.wx.temp == null ? '—' : c.wx.temp.toFixed(1) + '°C') +
      (c.wx.wind != null ? ' · 풍속 ' + c.wx.wind.toFixed(0) + ' km/h' : '') +
      (c.wx.precip != null && c.wx.precip > 0 ? ' · 강수 ' + c.wx.precip.toFixed(1) + ' mm' : '') +
      ' · ' + (WMO[c.wx.code] || '');
  }

  function quakeSummaryText() {
    if (state.quakeStatus === 'loading') return '지진 데이터를 아직 불러오는 중입니다. 잠시 후 다시 시도해 주세요.';
    if (!state.quakes.length) {
      return state.quakeStatus === 'err'
        ? 'USGS 지진 피드를 불러오지 못했습니다(네트워크 오류). 자동으로 다시 시도합니다.'
        : '최근 24시간 M2.5 이상 지진이 없습니다.';
    }
    const top = state.quakes[0];
    return '최근 24시간 M2.5+ 지진 ' + state.quakes.length + '건 · 최대 M' + top.mag.toFixed(1) + ' — ' + top.place + '. 가장 큰 지진으로 이동했습니다.';
  }

  function focusBiggestQuake() {
    if (!state.quakes.length) return quakeSummaryText();
    const q = state.quakes[0];
    if (!state.layers.quakes) setLayer('quakes', true);
    showQuakeDetail(q);
    focusOn(q.lat, q.lon, 2.9);
    return '가장 큰 지진: M' + q.mag.toFixed(1) + ' — ' + q.place + ' (깊이 ' + q.depth.toFixed(1) + ' km, ' + fmtKst(q.time) + ' KST).';
  }

  function issSummaryText() {
    const d = state.iss.data;
    if (!d) {
      return state.iss.status === 'retry'
        ? 'ISS 실시간 위치를 지금 불러올 수 없습니다(오프라인). 8초마다 자동 재시도 중입니다.'
        : 'ISS 실시간 위치를 불러오는 중입니다.';
    }
    const stale = state.iss.status === 'retry' ? ' (오프라인 — 마지막 수신 ' + fmtTimeKst(state.iss.lastOk) + ' KST)' : '';
    return 'ISS 실시간: 위도 ' + d.lat.toFixed(2) + '°, 경도 ' + d.lon.toFixed(2) + '°, 고도 ' + Math.round(d.alt) + ' km, 속도 ' + Math.round(d.vel).toLocaleString('ko-KR') + ' km/h · ' + (d.vis === 'daylight' ? '햇빛 받음' : '지구 그림자 속') + stale + '.';
  }

  function runQuery(raw) {
    const text = String(raw || '').trim();
    if (!text) return null;
    els.queryInput.value = text;
    const q = text.toLowerCase().replace(/[?!.,~'"“”‘’]/g, ' ').replace(/\s+/g, ' ').trim();
    let result = null;

    if (/초기화|리셋|reset|원위치|처음으로/.test(q)) {
      result = resetAll();
    } else if (/flir|열화상|적외선|thermal/.test(q)) {
      setMode('flir'); result = '센서 모드: FLIR(열화상)로 전환했습니다.';
    } else if (/nvg|야간\s?투시|야간\s?모드|나이트\s?비전|night\s?vision|night\s?mode|^night$/.test(q)) {
      setMode('nvg'); result = '센서 모드: NVG(야간투시)로 전환했습니다.';
    } else if (/crt|브라운관|스캔\s?라인|scanline/.test(q)) {
      setMode('crt'); result = '센서 모드: CRT(브라운관 스캔라인)로 전환했습니다.';
    } else if (/noir|누아르|흑백|monochrome|모노/.test(q)) {
      setMode('noir'); result = '센서 모드: NOIR(흑백 전술)로 전환했습니다.';
    } else if (/normal|일반\s?모드|위성\s?모드/.test(q)) {
      setMode('normal'); result = '센서 모드: NORMAL(위성 다크 글로브)로 전환했습니다.';
    } else if (/격자|그리드|grid/.test(q)) {
      const on = !state.layers.grid; setLayer('grid', on); result = '격자 레이어를 ' + (on ? '켰습니다.' : '껐습니다.') + '';
    } else if (/탐지\s?(박스|영역|프레임)|hud|레티클|조준\s?박스/.test(q)) {
      const on = !state.layers.hud; setLayer('hud', on); result = '탐지 HUD 박스를 ' + (on ? '켰습니다.' : '껐습니다.');
    } else if (/거점|도시|city|cities/.test(q) && !/날씨|weather/.test(q)) {
      const on = !state.layers.cities; setLayer('cities', on); result = '거점 레이어를 ' + (on ? '켰습니다.' : '껐습니다.');
    } else if (/iss|우주\s?정거장|space\s?station/.test(q)) {
      if (!state.layers.iss) setLayer('iss', true);
      if (state.iss.data) focusOn(state.iss.data.lat, state.iss.data.lon, 2.9);
      showIssDetail();
      result = issSummaryText();
    } else if (/지진|earthquake|quake|seismic|규모/.test(q)) {
      if (!state.layers.quakes) setLayer('quakes', true);
      if (/가장\s?큰|최대|최강|제일\s?큰|biggest|largest|strongest/.test(q)) {
        result = focusBiggestQuake();
      } else {
        if (state.quakes.length) { showQuakeDetail(state.quakes[0]); focusOn(state.quakes[0].lat, state.quakes[0].lon, 2.9); }
        result = quakeSummaryText();
      }
    } else if (/날씨|weather|기온|온도|temperature/.test(q)) {
      const city = matchCity(q);
      if (city) {
        focusCity(city, true);
        result = weatherLine(city);
      } else {
        result = '거점 날씨 — ' + CITIES.map(weatherLine).join(' / ');
      }
    } else {
      const city = matchCity(q);
      if (city) {
        focusCity(city, true);
        result = weatherLine(city) + ' — ' + city.name + ' 위치로 이동했습니다.';
      } else if (/확대|줌\s?인|가까이|zoom\s?in/.test(q)) {
        zoomBy(0.72); result = '확대했습니다. (RNG ' + cam.dist.toFixed(1) + 'R)';
      } else if (/축소|줌\s?아웃|멀리|zoom\s?out/.test(q)) {
        zoomBy(1.38); result = '축소했습니다. (RNG ' + cam.dist.toFixed(1) + 'R)';
      } else if (/도움말|help|뭐\s?할\s?수|명령/.test(q)) {
        result = '가능한 명령: 정읍·서울·도쿄·샌디에이고·뉴욕, "도쿄 날씨", 지진, "가장 큰 지진", ISS, FLIR, NVG, CRT, NOIR, 야간모드, 격자, HUD, 초기화, 확대/축소.';
      }
    }

    if (result === null) {
      result = '이해하지 못한 명령입니다. 예: "정읍", "도쿄 날씨", "가장 큰 지진", "ISS", "FLIR", "야간모드", "격자", "초기화".';
    }
    showAnswer(result);
    if (document.activeElement === els.queryInput) els.queryInput.blur();
    return result;
  }

  /* ============================================================
   * 17. 음성 질의 (Web Speech API)
   * ============================================================ */
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  let recognizer = null;
  let listening = false;
  let voiceFinal = '';

  function initVoice() {
    if (!SpeechRec) {
      els.micBtn.dataset.state = 'unsupported';
      els.micBtn.title = '음성 인식 미지원 브라우저 — 텍스트 검색을 사용하세요';
      els.micBtn.setAttribute('aria-label', '음성 질의 (이 브라우저는 미지원)');
      return;
    }
    els.micBtn.dataset.state = 'ready';
  }

  function stopListeningUI() {
    listening = false;
    els.micBtn.classList.remove('listening');
    els.micBtn.setAttribute('aria-pressed', 'false');
  }

  function toggleVoice() {
    if (!SpeechRec) {
      showAnswer('이 브라우저는 음성 인식(Web Speech API)을 지원하지 않습니다. 위 텍스트 검색창에 입력하거나 추천 명령 칩을 눌러 주세요.');
      return;
    }
    if (listening && recognizer) {
      try { recognizer.stop(); } catch (e) { /* ignore */ }
      return;
    }
    try {
      recognizer = new SpeechRec();
      recognizer.lang = 'ko-KR';
      recognizer.interimResults = true;
      recognizer.continuous = false;
      recognizer.maxAlternatives = 1;
      voiceFinal = '';
      recognizer.onstart = function () {
        listening = true;
        els.micBtn.classList.add('listening');
        els.micBtn.setAttribute('aria-pressed', 'true');
        showAnswer('듣는 중… 한국어로 명령을 말하세요 (예: "도쿄 날씨").', true);
      };
      recognizer.onresult = function (ev) {
        let interim = '', final = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const t = ev.results[i][0].transcript;
          if (ev.results[i].isFinal) final += t; else interim += t;
        }
        const shown = (final || interim).trim();
        if (shown) els.queryInput.value = shown;
        if (final) voiceFinal = final.trim();
      };
      recognizer.onerror = function (ev) {
        const code = ev && ev.error ? ev.error : '';
        let msg = '음성 인식 오류(' + (code || 'unknown') + '). 다시 시도하거나 텍스트로 입력해 주세요.';
        if (code === 'not-allowed' || code === 'service-not-allowed') msg = '마이크 권한이 거부되었습니다. 브라우저 주소창의 마이크 권한을 허용한 뒤 다시 눌러 주세요.';
        else if (code === 'no-speech') msg = '음성이 감지되지 않았습니다. 마이크 버튼을 누르고 다시 말해 주세요.';
        else if (code === 'network') msg = '음성 인식 서비스에 연결하지 못했습니다. 텍스트 검색을 사용해 주세요.';
        else if (code === 'audio-capture') msg = '마이크 장치를 찾지 못했습니다.';
        voiceFinal = '';
        showAnswer(msg);
      };
      recognizer.onend = function () {
        stopListeningUI();
        const said = voiceFinal;
        voiceFinal = '';
        if (said) runQuery(said);
      };
      recognizer.start();
    } catch (err) {
      stopListeningUI();
      showAnswer('음성 인식을 시작하지 못했습니다: ' + String((err && err.message) || err));
    }
  }

  /* ============================================================
   * 18. 클립보드 복사 (MCP 가이드)
   * ============================================================ */
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) { /* fallback */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.left = '0';
      ta.style.width = '1px'; ta.style.height = '1px'; ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus(); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  function bindCopyButtons() {
    $$('.copybtn').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        const text = btn.getAttribute('data-copy') || '';
        const ok = await copyText(text);
        if (ok) {
          const orig = btn.textContent;
          btn.textContent = '복사됨 ✓';
          btn.classList.add('copied');
          showToast('명령어를 복사했습니다.');
          setTimeout(function () { btn.textContent = orig; btn.classList.remove('copied'); }, 1600);
        } else {
          showToast('복사에 실패했습니다. 명령어를 길게 눌러 선택해 복사하세요.');
        }
      });
    });
  }

  /* ============================================================
   * 19. 탭 · 버튼 바인딩
   * ============================================================ */
  function setTab(tab) {
    const isGlobe = tab === 'globe';
    els.tabGlobeBtn.setAttribute('aria-selected', isGlobe ? 'true' : 'false');
    els.tabMcpBtn.setAttribute('aria-selected', isGlobe ? 'false' : 'true');
    els.dockGlobe.hidden = !isGlobe;
    els.dockGuide.hidden = isGlobe;
    els.dock.scrollTop = 0;
  }

  function bindUI() {
    // 쿼리
    els.queryForm.addEventListener('submit', function (e) {
      e.preventDefault();
      runQuery(els.queryInput.value);
    });
    els.micBtn.addEventListener('click', toggleVoice);
    els.answerClose.addEventListener('click', hideAnswer);
    els.chips.addEventListener('click', function (e) {
      const b = e.target.closest('.qchip');
      if (b) runQuery(b.dataset.q || b.textContent);
    });

    // 탭
    els.tabGlobeBtn.addEventListener('click', function () { setTab('globe'); });
    els.tabMcpBtn.addEventListener('click', function () { setTab('mcp'); });

    // 센서 모드
    els.modeRow.addEventListener('click', function (e) {
      const b = e.target.closest('.mode-btn');
      if (!b) return;
      setMode(b.dataset.mode);
    });

    // 레이어
    els.layerRow.addEventListener('click', function (e) {
      const b = e.target.closest('.layer-btn');
      if (!b) return;
      setLayer(b.dataset.layer, !state.layers[b.dataset.layer]);
    });

    // 줌 · 초기화
    els.zoomIn.addEventListener('click', function () { zoomBy(0.8); });
    els.zoomOut.addEventListener('click', function () { zoomBy(1.25); });
    els.btnReset.addEventListener('click', function () { showAnswer(resetAll()); });

    // 상세 카드 닫기
    els.dcClose.addEventListener('click', hideDetail);

    // 지구본 포인터
    const c = els.globe;
    c.addEventListener('pointerdown', onPointerDown);
    c.addEventListener('pointermove', onPointerMove);
    c.addEventListener('pointerup', onPointerUp);
    c.addEventListener('pointercancel', onPointerUp);
    c.addEventListener('lostpointercapture', onPointerUp);
    c.addEventListener('wheel', onWheel, { passive: false });
    c.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    // 두 손가락 기본 동작(브라우저 확대) 차단
    c.addEventListener('touchmove', function (e) { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });

    bindCopyButtons();
    initVoice();
  }

  /* ============================================================
   * 20. 크기 · 렌더 루프
   * ============================================================ */
  let W = 390, H = 844;
  let firstFrame = false;

  function fitDistance() {
    const w = window.innerWidth, h = window.innerHeight;
    const topH = els.topStack.getBoundingClientRect().height || 140;
    const botH = els.bottomStack.getBoundingClientRect().height || 210;
    const availH = Math.max(200, h - topH - botH);
    const targetR = Math.min(w * 0.44, availH * 0.465, 240);
    return clamp((h / 2) / (Math.max(60, targetR) * TAN_HALF_FOV), 2.2, 9.5);
  }

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    const canvas = els.globe;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    GL.dpr = dpr;
    canvas.width = Math.max(1, Math.round(W * dpr));
    canvas.height = Math.max(1, Math.round(H * dpr));
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    if (GL.ok) GL.gl.viewport(0, 0, canvas.width, canvas.height);
    drawStars();
    hudFramePrev = '';
    if (!firstFrame) {
      initialDist = fitDistance();
      cam.dist = initialDist;
    } else if (cam.auto && !cam.anim) {
      cam.dist = fitDistance();
    }
  }

  let lastT = performance.now();
  function frame(now) {
    const dt = Math.min(60, Math.max(0, now - lastT));
    lastT = now;

    if (now - lastSunUpdate > 30000) {
      lastSunUpdate = now;
      const s = subsolarPoint(new Date());
      sunDir = sph(s.lat, s.lon, 1);
    }

    stepCamera(now, dt);

    viewShift += (viewShiftTarget() - viewShift) * 0.14;
    if (Math.abs(viewShift) < 0.05) viewShift = 0;

    const eye = eyePos();
    const view = mat4LookAt(eye, [0, 0, 0], [0, 1, 0]);
    const proj = mat4Perspective(FOV * DEG, W / H, 0.05, 80);
    proj[13] += (-2 * viewShift) / H;
    const mvp = mat4Mul(proj, view);

    drawScene(eye, mvp, now);
    updateMarkers(eye, mvp);
    updateHud(now);

    if (!firstFrame && GL.ok) {
      firstFrame = true;
      els.stage.dataset.gl = 'ready';
    }
    requestAnimationFrame(frame);
  }

  /* ============================================================
   * 21. 시작
   * ============================================================ */
  function init() {
    initGL();
    buildCityMarkers();
    buildIssMarker();
    bindUI();
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', function () { setTimeout(resize, 200); });

    tickClock();
    setInterval(tickClock, 500);

    updateQuakeChip(); updateIssChip(); updateWxChip(0);

    fetchQuakes(); fetchIss(); fetchWeather();
    setInterval(fetchQuakes, 5 * 60 * 1000);
    setInterval(fetchIss, 8000);
    setInterval(fetchWeather, 10 * 60 * 1000);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && state.iss.status !== 'ok') fetchIss();
    });

    requestAnimationFrame(frame);
  }

  // 테스트·디버그용 읽기 전용 훅
  window.__gev = {
    get state() { return state; },
    get cam() { return cam; },
    get cities() { return CITIES; },
    runQuery: runQuery
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
