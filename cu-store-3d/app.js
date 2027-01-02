/* ============================================================
   CU 편의점 매장 3D — Three.js 뷰어
   scene.js(window.CU_SCENE) 하나로 뷰어·렌더·OBJ가 같은 형상을 쓴다.
   ============================================================ */
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';

const D = window.CU_SCENE;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------------------------------------------------------- 프리셋 */
const PRESETS = [
  { id: 'iso', name: '전체 조감', fov: 34,
    eye: [-4.90, 13.60, -3.75], target: [3.80, 1.20, 4.80] },
  { id: 'entrance', name: '출입구 → 매장', fov: 68,
    eye: [6.20, 1.62, 0.85], target: [2.60, 1.05, 5.20] },
  { id: 'coffee', name: '취식대 · 커피머신', fov: 70,
    eye: [2.38, 1.56, 3.25], target: [5.82, 1.02, 0.55] },
  { id: 'aisle', name: '중앙 진열대 · 냉동고', fov: 62,
    eye: [4.30, 1.50, 2.32], target: [4.02, 0.96, 7.35] },
  { id: 'rear', name: '후면 냉장고 · 쇼케이스', fov: 82,
    eye: [4.85, 1.60, 7.55], target: [7.40, 1.00, 7.10] },
];

const ZONE_CAM = {
  entrance: { eye: [5.60, 1.55, 2.55], target: [5.10, 1.10, 0.25], fov: 72 },
  cafe:     { eye: [4.30, 1.50, 3.30], target: [1.90, 0.95, 1.55], fov: 66 },
  living:   { eye: [5.70, 1.50, 2.00], target: [7.35, 1.25, 3.10], fov: 68 },
  gondola:  { eye: [4.95, 1.50, 2.10], target: [4.95, 1.05, 5.60], fov: 64 },
  freezer:  { eye: [3.95, 1.45, 2.85], target: [3.05, 0.95, 4.45], fov: 66 },
  chilled:  { eye: [5.60, 1.50, 8.30], target: [7.42, 1.15, 7.95], fov: 72 },
  multideck:{ eye: [5.45, 1.50, 5.15], target: [7.25, 1.10, 5.15], fov: 70 },
  liquor:   { eye: [3.30, 1.50, 5.85], target: [1.30, 1.10, 4.15], fov: 70 },
  counter:  { eye: [5.05, 1.50, 7.35], target: [5.85, 1.05, 9.35], fov: 70 },
  ceiling:  { eye: [4.20, 1.10, 4.30], target: [4.60, 2.75, 2.30], fov: 74 },
};

/* ---------------------------------------------------------- 상태 */
let renderer, scene, camera, controls, raycaster, pointer;
let storeGroup, ledMats = [], cutMeshes = [], allMeshes = [];
let activeZone = null, activeHighlight = [], boxHelper = null;
let tween = null;
const clock = new THREE.Clock();
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------------------------------------------------- 형상 → 메시 */
function geometryFor(p) {
  let g;
  if (p.s === 'box') g = new THREE.BoxGeometry(p.d[0], p.d[1], p.d[2]);
  else if (p.s === 'quad') g = new THREE.PlaneGeometry(p.d[0], p.d[1]);
  else if (p.s === 'cyl') g = new THREE.CylinderGeometry(p.d[0] / 2, p.d[0] / 2, p.d[1], p.sg || 12, 1, false);
  else if (p.s === 'sphere') {
    g = new THREE.SphereGeometry(0.5, 18, 12);
    g.scale(Math.max(p.d[0], 0.01), Math.max(p.d[1], 0.01), Math.max(p.d[2], 0.01));
  } else return null;
  return g.toNonIndexed();
}

function buildStore() {
  const buckets = new Map();
  const euler = new THREE.Euler();
  const mtx = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v3 = new THREE.Vector3();

  for (const p of D.parts) {
    const tags = p.t || [];
    const key = `${p.c}|${p.a || 1}|${p.e || 0}|${p.m || ''}|${p.z}|${tags.join('.')}`;
    let b = buckets.get(key);
    if (!b) {
      b = { p, tags, pos: [], nor: [] };
      buckets.set(key, b);
    }
    const g = geometryFor(p);
    if (!g) continue;
    if (p.r) {
      euler.set(
        THREE.MathUtils.degToRad(p.r[0]),
        THREE.MathUtils.degToRad(p.r[1]),
        THREE.MathUtils.degToRad(p.r[2]), 'XYZ');
      q.setFromEuler(euler);
      mtx.makeRotationFromQuaternion(q);
      mtx.setPosition(p.p[0], p.p[1], p.p[2]);
    } else {
      mtx.makeTranslation(p.p[0], p.p[1], p.p[2]);
    }
    g.applyMatrix4(mtx);
    const pos = g.getAttribute('position').array;
    const nor = g.getAttribute('normal').array;
    b.pos.push(pos);
    b.nor.push(nor);
    g.dispose();
  }

  storeGroup = new THREE.Group();
  for (const [, b] of buckets) {
    const n = b.pos.reduce((s, a) => s + a.length, 0);
    const P = new Float32Array(n);
    const N = new Float32Array(n);
    let o = 0;
    for (let i = 0; i < b.pos.length; i++) {
      P.set(b.pos[i], o);
      N.set(b.nor[i], o);
      o += b.pos[i].length;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    geo.computeBoundingSphere();

    const p = b.p;
    const emi = (p.e || 0) > 0;
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(p.c),
      roughness: p.m === 'metal' ? 0.34 : (p.m === 'glass' ? 0.08 : 0.86),
      metalness: p.m === 'metal' ? 0.62 : 0.04,
      transparent: (p.a || 1) < 0.999,
      opacity: p.a || 1,
      side: THREE.DoubleSide,
      emissive: emi ? new THREE.Color(p.c) : new THREE.Color(0x000000),
      emissiveIntensity: emi ? Math.min(1.25, 0.35 + (p.e || 0) * 0.95) : 0,
      depthWrite: (p.a || 1) > 0.72,
    });
    if (p.m === 'glow') { mat.transparent = true; mat.depthWrite = false; }
    if (emi && b.tags.includes('led')) {
      mat.emissiveIntensity = 1.9;
      ledMats.push(mat);
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData = { zone: p.z, tags: b.tags };
    mesh.matrixAutoUpdate = false;
    storeGroup.add(mesh);
    allMeshes.push(mesh);
    if (b.tags.includes('ceil') || b.tags.includes('cutwall') || b.tags.includes('cutglass')) {
      cutMeshes.push(mesh);
    }
  }
  return storeGroup;
}

/* ---------------------------------------------------------- 초기화 */
function init() {
  const canvas = $('#gl');
  const wrap = $('#canvasWrap');
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    $('#loader').innerHTML = '<span>이 브라우저에서는 3D를 열 수 없습니다.<br>아래 렌더 이미지를 봐 주세요.</span>';
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  scene = new THREE.Scene();
  const lightMode = document.documentElement.dataset.theme === 'light';
  scene.fog = new THREE.Fog(lightMode ? 0xe6dfd0 : 0x0b1017, 34, 68);

  camera = new THREE.PerspectiveCamera(38, 1, 0.08, 160);
  camera.position.set(-6.5, 12.6, -4.2);

  controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.62;
  controls.zoomSpeed = 0.85;
  controls.panSpeed = 0.7;
  controls.minDistance = 0.9;
  controls.maxDistance = 30;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.autoRotateSpeed = 0.7;
  controls.target.set(3.8, 1.2, 4.8);

  // 조명
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9b9484, 1.25));
  const key = new THREE.DirectionalLight(0xfff6e8, 1.45);
  key.position.set(7, 12, 3);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xdcecff, 0.62);
  fill.position.set(-8, 7, -5);
  scene.add(fill);
  const bounce = new THREE.DirectionalLight(0xffffff, 0.28);
  bounce.position.set(0, -6, 2);
  scene.add(bounce);

  buildStore();
  scene.add(storeGroup);

  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();

  boxHelper = new THREE.Box3Helper(new THREE.Box3(), 0x8ecb45);
  boxHelper.material.transparent = true;
  boxHelper.material.opacity = 0.85;
  boxHelper.visible = false;
  scene.add(boxHelper);

  resize();
  new ResizeObserver(resize).observe(wrap);
  bindCanvas(canvas);
  setCutaway(true);
  applyPreset(PRESETS[0], true);
  $('#loader').classList.add('done');
  animate();
}

function resize() {
  const wrap = $('#canvasWrap');
  const w = wrap.clientWidth, h = wrap.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

/* ---------------------------------------------------------- 카메라 이동 */
function applyPreset(pr, instant) {
  const eye = new THREE.Vector3(...pr.eye);
  const tgt = new THREE.Vector3(...pr.target);
  if (instant || reduceMotion) {
    camera.position.copy(eye);
    controls.target.copy(tgt);
    camera.fov = pr.fov; camera.updateProjectionMatrix();
    controls.update();
  } else {
    tween = { from: camera.position.clone(), to: eye, fromT: controls.target.clone(), toT: tgt,
              fromF: camera.fov, toF: pr.fov, t: 0, dur: 1.05 };
  }
}

/* ---------------------------------------------------------- 캔버스 상호작용 */
function bindCanvas(canvas) {
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    const dt = performance.now() - down.t;
    down = null;
    if (moved > 7 || dt > 700) return;
    pick(e);
  });
}

function pick(e) {
  const r = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
  pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(storeGroup.children, false);
  if (!hits.length) return;
  const zone = hits[0].object.userData.zone;
  if (zone) selectZone(zone, true);
}

/* ---------------------------------------------------------- 구역 선택 */
function selectZone(id, move) {
  const z = D.zones.find((x) => x.id === id);
  if (!z) return;
  clearHighlight();
  activeZone = id;

  const box = new THREE.Box3();
  for (const m of allMeshes) {
    if (m.userData.zone !== id) continue;
    if (!m.visible) continue;
    box.expandByObject(m);
  }
  if (!box.isEmpty()) {
    boxHelper.box.copy(box);
    boxHelper.visible = true;
  }
  showPanel(z);
  $$('.zchip').forEach((c) => c.classList.toggle('on', c.dataset.zone === id));
  if (move && ZONE_CAM[id] && !reduceMotion) {
    const c = ZONE_CAM[id];
    const d = Math.max(2.3, new THREE.Vector3(...c.eye).distanceTo(new THREE.Vector3(...c.target)) * 1.25);
    const dir = new THREE.Vector3(...c.eye).sub(new THREE.Vector3(...c.target)).normalize();
    const tgt = new THREE.Vector3(...c.target);
    tween = { from: camera.position.clone(), to: tgt.clone().add(dir.multiplyScalar(d)),
              fromT: controls.target.clone(), toT: tgt, fromF: camera.fov, toF: c.fov, t: 0, dur: 0.95 };
  } else if (move && ZONE_CAM[id]) {
    applyPreset({ eye: ZONE_CAM[id].eye, target: ZONE_CAM[id].target, fov: ZONE_CAM[id].fov }, true);
  }
}

function clearHighlight() {
  activeHighlight = [];
  boxHelper.visible = false;
}

function showPanel(z) {
  const panel = $('#zonePanel');
  $('#zpNo').textContent = String(z.no).padStart(2, '0');
  $('#zpName').textContent = z.name;
  $('#zpEn').textContent = z.en;
  $('#zpDesc').textContent = z.desc;
  $('#zpSpec').innerHTML = z.spec.map((s) => `<li>${s}</li>`).join('');
  $('#zpPhoto').textContent = 'PHOTO ' + z.photo;
  panel.hidden = false;
  $('#canvasWrap').classList.add('panel-open');
  $('#zpGo').onclick = () => { selectZone(z.id, true); };
}

/* ---------------------------------------------------------- 토글 */
let cutOn = true, ledOn = true, spinOn = false;

function setCutaway(on) {
  cutOn = on;
  for (const m of cutMeshes) m.visible = !on;
  $('#cutBtn').classList.toggle('on', on);
  $('#cutBtn').setAttribute('aria-pressed', String(on));
  if (activeZone) selectZone(activeZone, false);
}

function setLed(on) {
  ledOn = on;
  for (const m of ledMats) {
    m.emissiveIntensity = on ? 1.9 : 0.05;
    m.color.setHex(on ? 0xfff7e6 : 0x8b8778);
  }
  $('#ledBtn').classList.toggle('on', on);
  $('#ledBtn').setAttribute('aria-pressed', String(on));
}

function setSpin(on) {
  spinOn = on;
  controls.autoRotate = on;
  $('#spinBtn').classList.toggle('on', on);
  $('#spinBtn').setAttribute('aria-pressed', String(on));
}

/* ---------------------------------------------------------- 루프 */
function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();
  if (tween) {
    tween.t = Math.min(1, tween.t + dt / tween.dur);
    const e = tween.t < .5 ? 4 * tween.t ** 3 : 1 - Math.pow(-2 * tween.t + 2, 3) / 2;
    camera.position.lerpVectors(tween.from, tween.to, e);
    controls.target.lerpVectors(tween.fromT, tween.toT, e);
    camera.fov = tween.fromF + (tween.toF - tween.fromF) * e;
    camera.updateProjectionMatrix();
    if (tween.t >= 1) tween = null;
  }
  controls.update();
  renderer.render(scene, camera);
}

/* ---------------------------------------------------------- UI 조립 */
function buildUI() {
  const pr = $('#presetRow');
  PRESETS.forEach((p, i) => {
    const b = document.createElement('button');
    b.className = 'preset' + (i === 0 ? ' on' : '');
    b.textContent = p.name;
    b.onclick = () => {
      $$('.preset').forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
      deselect();
      applyPreset(p);
    };
    pr.appendChild(b);
  });

  const chips = $('#zoneChips');
  const grid = $('#zoneGrid');
  for (const z of D.zones) {
    const c = document.createElement('button');
    c.className = 'zchip';
    c.dataset.zone = z.id;
    c.innerHTML = `<i></i>${z.no}. ${z.name}`;
    c.onclick = () => selectZone(z.id, true);
    chips.appendChild(c);

    const card = document.createElement('button');
    card.className = 'zcard rv';
    card.dataset.zone = z.id;
    card.style.setProperty('--zc', z.color);
    card.innerHTML = `<div class="zc-top"><span class="zc-no">${String(z.no).padStart(2, '0')}</span>
        <span class="zc-en">${z.en}</span></div>
      <h3>${z.name}</h3><p>${z.desc}</p>
      <div class="zc-spec">${z.spec.map((s) => `<span>${s}</span>`).join('')}</div>
      <span class="zc-go">이 구역으로 시점 이동
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h13"/><path d="M12 5l7 7-7 7"/></svg>
      </span>`;
    card.onclick = () => {
      selectZone(z.id, true);
      $('#viewer').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    };
    grid.appendChild(card);
  }
}

function deselect() {
  clearHighlight();
  activeZone = null;
  $('#zonePanel').hidden = true;
  $('#canvasWrap').classList.remove('panel-open');
  $$('.zchip').forEach((c) => c.classList.remove('on'));
}

/* ---------------------------------------------------------- 테마 */
function initTheme() {
  const saved = localStorage.getItem('cu3d-theme');
  const t = saved || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  document.documentElement.dataset.theme = t;
  $('#themeBtn').onclick = () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('cu3d-theme', next);
    if (scene) scene.fog.color.setHex(next === 'dark' ? 0x0b1017 : 0xe6dfd0);
  };
}

/* ---------------------------------------------------------- 스크롤 효과 */
function initScroll() {
  const fill = $('#progressFill');
  const glow = $('.hero-glow'), bgword = $('.hero-bgword');
  const onScroll = () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    fill.style.width = (h > 0 ? (scrollY / h) * 100 : 0) + '%';
    if (glow) glow.style.transform = `translateY(${scrollY * 0.12}px)`;
    if (bgword) bgword.style.transform = `translateY(${scrollY * 0.22}px)`;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const io = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }, { threshold: 0.01, rootMargin: '0px 0px -6% 0px' });

  // 빠르게 지나가도 내용이 남아 있지 않도록 보정
  let rafPending = false;
  const revealPass = () => {
    for (const el of $$('.rv:not(.in)')) {
      const r = el.getBoundingClientRect();
      if (r.top < innerHeight * 0.98) el.classList.add('in');
    }
  };
  addEventListener('scroll', () => {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => { rafPending = false; revealPass(); });
  }, { passive: true });
  $$('.sec-head, .zcard, .ceil-card, .ph, .rd, .m-card, .file').forEach((el, i) => {
    if (!el.classList.contains('rv')) el.classList.add('rv');
    el.style.transitionDelay = (i % 6) * 40 + 'ms';
    io.observe(el);
  });

  revealPass();
  $('#zpClose').onclick = deselect;
  $('#cutBtn').onclick = () => setCutaway(!cutOn);
  $('#ledBtn').onclick = () => setLed(!ledOn);
  $('#spinBtn').onclick = () => setSpin(!spinOn);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') deselect(); });
}

/* ---------------------------------------------------------- 시작 */
initTheme();
buildUI();
initScroll();
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', init);
else init();
