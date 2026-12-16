/* ============================================================
   WalkIn viewer — Three.js r128
   씬(JSON) 하나로 웹 뷰어 · OBJ · 래스터 렌더가 같은 형상을 쓴다.
   ============================================================ */
window.WalkInViewer = (function () {
  'use strict';

  const CUT_NAMES = ['wall_front', 'wall_left', 'wall_right', 'ceiling'];
  const CUT_ZONES = ['store', 'door'];

  let renderer, scene, camera, controls, clock;
  let root, triCount = 0, meshCount = 0;
  let zoneMeshes = {};      // zoneId → [mesh]
  let meshes = [];
  let fans = [];            // {mesh, center}
  let air = null, airVel = null, airGeo = null;
  let raycaster, pointer = new THREE.Vector2(-2, -2);
  let hovered = null, selected = null;
  let data = null;
  let active = true;
  let cutOn = true, fanOn = true, airOn = true, spinOn = false;
  let camAnim = null;
  let curPreset = 'iso';
  const baseEmissive = new Map();   // mesh → THREE.Color
  const HL = new THREE.Color(0x2f9fd8);
  const HL2 = new THREE.Color(0x1b6f9c);

  // ---------------------------------------------------------------- 형상
  function nodeGeometry(n) {
    let g;
    if (n.k === 'box') {
      g = new THREE.BoxGeometry(n.s[0], n.s[1], n.s[2]);
    } else {
      const rt = (n.r2 === undefined || n.r2 === null) ? n.r : n.r2;
      g = new THREE.CylinderGeometry(rt, n.r, n.h, Math.max(3, n.seg | 0), 1, false);
      if (n.ax === 'x') g.rotateZ(-Math.PI / 2);
      else if (n.ax === 'z') g.rotateX(Math.PI / 2);
    }
    if (n.k === 'box' && n.r) {
      const mz = new THREE.Matrix4().makeRotationZ(n.r[2]);
      const my = new THREE.Matrix4().makeRotationY(n.r[1]);
      const mx = new THREE.Matrix4().makeRotationX(n.r[0]);
      g.applyMatrix4(mz.multiply(my).multiply(mx));
    }
    g.translate(n.c[0], n.c[1], n.c[2]);
    return g;
  }

  function flatten(g) {
    const ng = g.index ? g.toNonIndexed() : g;
    const p = ng.attributes.position.array;
    const nr = ng.attributes.normal.array;
    return { p, n: nr };
  }

  // 재질별·구역별로 합쳐서 메시 수를 줄인다
  function buildMeshes() {
    const groups = new Map();   // key → {zone, mat, cut, pos:[], nrm:[]}
    for (const n of data.nodes) {
      const zone = n.g;
      const matName = n.m;
      const isCut = (n.n && CUT_NAMES.indexOf(n.n) >= 0) || CUT_ZONES.indexOf(zone) >= 0;
      const fanMatch = /^cooler_fan(\d)$/.exec(zone);
      if (fanMatch) { /* 팬 날개는 따로 */ }
      const key = zone + '|' + matName + '|' + (isCut ? 1 : 0);
      let g = groups.get(key);
      if (!g) { g = { zone, mat: matName, cut: isCut, pos: [], nrm: [], fan: fanMatch ? zone : null }; groups.set(key, g); }
      const geo = nodeGeometry(n);
      const f = flatten(geo);
      for (let i = 0; i < f.p.length; i++) g.pos.push(f.p[i]);
      for (let i = 0; i < f.n.length; i++) g.nrm.push(f.n[i]);
      geo.dispose();
    }

    const M = data.materials;
    for (const [key, g] of groups) {
      const md = M[g.mat] || { color: '#cccccc', rough: 0.7, metal: 0.1, opacity: 1, emissive: 0 };
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.nrm, 3));
      geo.computeBoundingSphere();
      const col = new THREE.Color(md.color);
      const transparent = md.opacity < 0.999;
      const mat = new THREE.MeshStandardMaterial({
        color: col,
        roughness: md.rough,
        metalness: md.metal,
        transparent: transparent,
        opacity: md.opacity,
        emissive: md.emissive > 0 ? col.clone().multiplyScalar(md.emissive) : new THREE.Color(0x000000),
        emissiveIntensity: md.emissive > 0 ? 1.0 : 0,
        depthWrite: !transparent,
        side: transparent ? THREE.DoubleSide : THREE.FrontSide,
        flatShading: false
      });
      if (md.emissive >= 0.85) mat.emissiveIntensity = 1.6;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.userData.zone = g.zone;
      mesh.userData.cut = g.cut;
      mesh.castShadow = !transparent && g.zone !== 'store';
      mesh.receiveShadow = g.zone !== 'store';
      mesh.renderOrder = transparent ? 2 : 0;
      mesh.visible = !(cutOn && g.cut);
      baseEmissive.set(mesh, mat.emissive.clone());

      if (g.fan) {
        // 팬 날개: 중심을 축으로 회전할 수 있게 피벗 분리
        const c = new THREE.Vector3();
        mesh.geometry.computeBoundingBox();
        mesh.geometry.boundingBox.getCenter(c);
        mesh.geometry.translate(-c.x, -c.y, -c.z);
        mesh.position.copy(c);
        mesh.userData.pivot = c;
        fans.push(mesh);
      }
      root.add(mesh);
      meshes.push(mesh);
      triCount += geo.attributes.position.count / 3;
      if (!zoneMeshes[g.zone]) zoneMeshes[g.zone] = [];
      zoneMeshes[g.zone].push(mesh);
    }
    meshCount = meshes.length;
  }

  // ---------------------------------------------------------------- 조명
  function buildLights() {
    scene.add(new THREE.HemisphereLight(0xdceaf6, 0x2b2a26, 0.62));

    const key = new THREE.DirectionalLight(0xfff6e6, 0.55);
    key.position.set(3.4, 6.2, 4.4);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -4.5; key.shadow.camera.right = 4.5;
    key.shadow.camera.top = 4.5; key.shadow.camera.bottom = -4.5;
    key.shadow.camera.near = 0.5; key.shadow.camera.far = 18;
    key.shadow.bias = -0.0009;
    key.shadow.normalBias = 0.02;
    scene.add(key);

    const fill = new THREE.DirectionalLight(0xbcdcf6, 0.22);
    fill.position.set(-4.2, 2.4, -3.2);
    scene.add(fill);

    const l1 = new THREE.PointLight(0xfff2d8, 1.0, 4.6, 2.0); l1.position.set(0.42, 2.16, 1.15); scene.add(l1);
    const l2 = new THREE.PointLight(0xfff2d8, 0.9, 4.4, 2.0); l2.position.set(0.42, 2.16, -0.55); scene.add(l2);
    const st = new THREE.PointLight(0xffe6bd, 2.4, 7.0, 2.0); st.position.set(2.1, 1.65, 0.1); scene.add(st);
    const cold = new THREE.PointLight(0xbfe4ff, 0.55, 3.2, 2.0); cold.position.set(-0.52, 1.80, 0.30); scene.add(cold);
  }

  // ---------------------------------------------------------------- 냉기 입자
  function buildAir() {
    const N = 1100;
    const pos = new Float32Array(N * 3);
    airVel = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = -1.15 + Math.random() * 2.3;
      pos[i * 3 + 1] = 0.10 + Math.random() * 2.10;
      pos[i * 3 + 2] = -2.30 + Math.random() * 4.60;
      airVel[i * 3] = (Math.random() - 0.5) * 0.05;
      airVel[i * 3 + 1] = -0.05 - Math.random() * 0.13;
      airVel[i * 3 + 2] = 0.03 + Math.random() * 0.10;
    }
    airGeo = new THREE.BufferGeometry();
    airGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({
      color: 0xbfe8ff, size: 0.018, transparent: true, opacity: 0.42,
      depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
    });
    air = new THREE.Points(airGeo, m);
    air.frustumCulled = false;
    scene.add(air);
  }

  function stepAir(dt) {
    if (!air || !airOn) return;
    const p = airGeo.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) {
      p[i] += airVel[i] * dt * 6;
      p[i + 1] += airVel[i + 1] * dt * 6;
      p[i + 2] += airVel[i + 2] * dt * 6;
      if (p[i + 1] < 0.06) { p[i + 1] = 2.2; p[i] = -1.1 + Math.random() * 2.2; p[i + 2] = -2.2 + Math.random() * 4.4; }
      if (p[i + 2] > 2.35) p[i + 2] = -2.35;
    }
    airGeo.attributes.position.needsUpdate = true;
  }

  // ---------------------------------------------------------------- 카메라 프리셋
  function presetById(id) { return (data.presets || []).find(p => p.id === id); }

  function goPreset(id, instant) {
    const p = presetById(id);
    if (!p) return;
    curPreset = id;
    if (instant) {
      camera.position.fromArray(p.pos);
      controls.target.fromArray(p.target);
      camera.fov = p.fov; camera.updateProjectionMatrix();
      controls.update();
      return;
    }
    camAnim = {
      t: 0, dur: 900,
      from: camera.position.clone(), to: new THREE.Vector3().fromArray(p.pos),
      fromT: controls.target.clone(), toT: new THREE.Vector3().fromArray(p.target),
      fromF: camera.fov, toF: p.fov
    };
  }

  function stepCam(dt) {
    if (!camAnim) return;
    camAnim.t += dt * 1000;
    let k = Math.min(1, camAnim.t / camAnim.dur);
    const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    camera.position.lerpVectors(camAnim.from, camAnim.to, e);
    controls.target.lerpVectors(camAnim.fromT, camAnim.toT, e);
    camera.fov = camAnim.fromF + (camAnim.toF - camAnim.fromF) * e;
    camera.updateProjectionMatrix();
    if (k >= 1) camAnim = null;
  }

  // ---------------------------------------------------------------- 하이라이트
  function setZoneGlow(zoneId, color) {
    const arr = zoneMeshes[zoneId];
    if (!arr) return;
    arr.forEach(m => {
      m.material.emissive.copy(baseEmissive.get(m)).lerp(color, color === HL ? 0.55 : 0.30);
    });
  }
  function clearZone(zoneId) {
    const arr = zoneMeshes[zoneId];
    if (!arr) return;
    arr.forEach(m => m.material.emissive.copy(baseEmissive.get(m)));
  }

  function pick(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(meshes.filter(m => m.visible), false);
    return hits.length ? hits[0].object : null;
  }

  // ---------------------------------------------------------------- 초기화
  function init(opts) {
    const canvas = document.getElementById(opts.canvas || 'gl');
    const wrap = document.getElementById(opts.wrap || 'canvasWrap');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(wrap.clientWidth, wrap.clientHeight, false);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    scene = new THREE.Scene();
    scene.background = null;
    camera = new THREE.PerspectiveCamera(35, wrap.clientWidth / wrap.clientHeight, 0.05, 90);
    camera.position.set(-4.3, 3.45, 5.15);

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.minDistance = 0.55;
    controls.maxDistance = 16;
    controls.maxPolarAngle = Math.PI * 0.505;
    controls.target.set(0.06, 1.0, -0.40);
    controls.zoomSpeed = 0.85;
    controls.screenSpacePanning = true;

    root = new THREE.Group();
    scene.add(root);
    clock = new THREE.Clock();
    raycaster = new THREE.Raycaster();

    return fetch('walkin_scene.json?v=20261216e')
      .then(r => r.json())
      .then(d => {
        data = d;
        buildMeshes();
        buildLights();
        buildAir();
        goPreset('iso', true);
        onResize();
        if (opts.onReady) opts.onReady({ tris: Math.round(triCount), meshes: meshCount, zones: d.zones });
        loop();
        return d;
      });
  }

  function onResize() {
    const wrap = renderer.domElement.parentElement;
    const w = wrap.clientWidth, h = wrap.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  // ---------------------------------------------------------------- 루프
  let last = performance.now();
  function loop() {
    requestAnimationFrame(loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!active) return;

    stepCam(dt);
    stepAir(dt);

    if (fanOn) {
      for (const f of fans) f.rotation.y += dt * 9.0;
    }
    if (spinOn) {
      root.rotation.y += dt * 0.16;
    } else if (Math.abs(root.rotation.y) > 0.0001 && !spinOn) {
      // 자동 회전을 끄면 서서히 제자리로
      root.rotation.y *= (1 - Math.min(1, dt * 4));
      if (Math.abs(root.rotation.y) < 0.001) root.rotation.y = 0;
    }

    controls.update();
    renderer.render(scene, camera);
  }

  // ---------------------------------------------------------------- 공개 API
  const api = {
    init,
    onResize,
    setActive(v) { active = v; },
    get info() { return { tris: Math.round(triCount), meshes: meshCount }; },

    setCut(v) {
      cutOn = v;
      meshes.forEach(m => { if (m.userData.cut) m.visible = !v; });
    },
    setFan(v) { fanOn = v; },
    setAir(v) {
      airOn = v;
      if (air) air.visible = v;
    },
    setSpin(v) { spinOn = v; },
    preset(id) { if (id === 'reset') goPreset(curPreset, false); else goPreset(id); },
    get currentPreset() { return curPreset; },

    hoverAt(x, y) {
      const m = pick(x, y);
      if (hovered && (!m || m.userData.zone !== hovered)) {
        if (hovered !== selected) clearZone(hovered);
        hovered = null;
      }
      if (m) {
        const z = m.userData.zone;
        if (hovered !== z) {
          if (hovered && hovered !== selected) clearZone(hovered);
          hovered = z;
          if (z !== selected) setZoneGlow(z, HL);
        }
      }
      return m ? m.userData.zone : null;
    },

    clickAt(x, y) {
      const m = pick(x, y);
      if (!m) { if (selected) { clearZone(selected); selected = null; } return null; }
      const z = m.userData.zone;
      if (selected && selected !== z) clearZone(selected);
      selected = z;
      setZoneGlow(z, HL);
      const fly = { cooler: 'cooler', leftrack: 'leftrack', leftstock: 'leftrack', rightrack: 'rightrack', rightstock: 'rightrack', glass: 'rightrack', door: 'corridor', lamp: 'cooler', floorstock: 'corridor', shell: 'iso', store: 'iso' }[z];
      if (fly) goPreset(fly);
      return z;
    },

    selectZone(z) {
      if (!z) return;
      if (selected && selected !== z) clearZone(selected);
      selected = z;
      setZoneGlow(z, HL);
      const fly = { cooler: 'cooler', leftrack: 'leftrack', leftstock: 'leftrack', rightrack: 'rightrack', rightstock: 'rightrack', glass: 'rightrack', door: 'corridor', lamp: 'cooler', floorstock: 'corridor', shell: 'iso', store: 'iso' }[z];
      if (fly) goPreset(fly);
    },

    clearSelection() {
      if (selected) clearZone(selected);
      selected = null;
    },

    shot() {
      renderer.render(scene, camera);
      const a = document.createElement('a');
      a.download = 'walkin_cooler_view.png';
      a.href = renderer.domElement.toDataURL('image/png');
      a.click();
    },

    projectPoint(p) {
      const v = new THREE.Vector3(p[0], p[1], p[2]).project(camera);
      const r = renderer.domElement.getBoundingClientRect();
      return { x: (v.x * 0.5 + 0.5) * r.width, y: (-v.y * 0.5 + 0.5) * r.height };
    }
  };

  return api;
})();
