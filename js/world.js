/* Mind Curator Studio — 3D world v9 (own procedural code, three.js). No model files, no textures from disk.
   Two places live in one scene: the MAP (hub + drive) at ground level, and a straight-road SET high above it
   that is only used to render our own still pictures (gate, step heroes, teasers, menu, cards, vehicles).
   v9: lit with a sun, soft shadows, a code-made sky and environment map, filmic tone mapping; terrain with relief,
   a water shader with shore foam, a textured road, mixed vegetation, detailed vehicles (vehicles.js) and landmarks (landmarks.js).
   The public API, camera framing and interaction are the same as v8. */
(function () {
  var T = window.THREE, MC = window.MC = window.MC || {}, K = MC.K;
  var W = MC.World = { ready: false, mode: 'off', active: false, vehicle: 'van', driveSeg: 0, driveT: 0, carY: 0, q: {} };
  var renderer, scene, oscene, camera, canvas, curve, stopsU = [], stopPos = [], pins = [], hits = [], vehicles = {}, car, shadow, clock = 0, total = 1;
  var roadMesh, shoulderMesh, lineMesh, decalsA = [], decalsB = [], set, SP = {}, lmCache = [], sites = [];
  var sun, hemi, sky, water, sunDir, envTex, postsMesh;
  var hub = { tx: 0, tz: 0, dist: 120, ttx: 0, ttz: 0, tdist: 120, sx: 1e9, sz: 0, sd: 0 };
  var COL = { cream: 0xF5EEDC, teal: 0x0F4C4A, yellow: 0xFFC72C, red: 0xD43D2A, gold: 0xE0A91B, brown: 0x2B2118 };
  var SKYTOP = 0x4f9bd8, SKYHOR = 0xcfe3ec, SETY = 300, TW = 420, TD = 290, WATER_Y = -0.4;

  /* ---------- helpers ---------- */
  function rnd(seed) { var s = seed; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  function c01(v) { return Math.max(0, Math.min(1, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ss(a, b, v) { var t = c01((v - a) / (b - a)); return t * t * (3 - 2 * t); }
  function noise(x, z) { return Math.sin(x * 0.11) * Math.cos(z * 0.13) * 1.6 + Math.sin(x * 0.047 + 1.7) * Math.sin(z * 0.06 + 0.4) * 2.6 + Math.sin((x + z) * 0.23) * 0.5; }
  var routeSamples = [];
  function distToRoute(x, z) { var best = 1e9; for (var i = 0; i < routeSamples.length; i++) { var p = routeSamples[i], dx = p.x - x, dz = p.z - z, d = dx * dx + dz * dz; if (d < best) best = d; } return Math.sqrt(best); }
  var LX = 178, LZ = 116;
  function land(x, z) {
    var e = 1 - Math.pow(x / LX, 2) - Math.pow(z / LZ, 2) + Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.06) * 0.2 + Math.sin((x - z) * 0.11) * 0.06;
    var l1 = Math.hypot((x + 98) / 27, (z + 56) / 15) - 1, l2 = Math.hypot((x - 92) / 24, (z - 60) / 14) - 1, l3 = Math.hypot((x - 8) / 17, (z + 66) / 10) - 1, l4 = Math.hypot((x + 20) / 20, (z - 70) / 11) - 1;
    e = Math.min(e, l1 * 0.5, l2 * 0.5, l3 * 0.5, l4 * 0.5); return c01(e / 0.13);
  }
  /* ground height: flat along the road and on the landmark sites, rolling beyond, hills and peaks far from the road */
  function height(x, z) {
    var m = land(x, z); if (m <= 0) return -2.2;
    var d = distToRoute(x, z), flat = ss(3.4, 13, d), i, s;
    for (i = 0; i < sites.length; i++) { s = sites[i]; flat = Math.min(flat, ss(7, 13.5, Math.hypot(x - s.x, z - s.z))); }
    var roll = Math.max(0, noise(x, z) + 2.4) * 0.5 + (K.fbm(x * 0.07, z * 0.07, 4) - 0.35) * 2.6;
    var far = ss(15, 40, d), ridge = Math.max(0, Math.sin(x * 0.052 + z * 0.021) * Math.cos(z * 0.071 + 0.6)) * (6 + K.fbm(x * 0.045 + 9, z * 0.045, 3) * 9) * far;
    var h = 0.6 + Math.max(-0.25, roll) * flat + ridge * (0.55 + 0.9 * K.fbm(x * 0.13, z * 0.13 + 4, 2));
    var mm = m * m * (3 - 2 * m); return h * mm - (1 - mm) * 2.2;
  }
  function starShape() { var s = new T.Shape(); for (var i = 0; i < 10; i++) { var a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 0.44 : 1; if (i) s.lineTo(Math.cos(a) * r, -Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, -Math.sin(a) * r); } return s; }
  function std(o) { if (W.q.lite) { var l = {}; ['color', 'map', 'vertexColors', 'side'].forEach(function (k) { if (o && o[k] != null) l[k] = o[k]; }); return new T.MeshLambertMaterial(l); } return new T.MeshStandardMaterial(Object.assign({ roughness: 0.9, metalness: 0 }, o || {})); }
  /* software renderers get plain matte materials: every pixel there is drawn by the CPU */
  function liteMaterials() { ['matte', 'satin', 'metal', 'paint', 'glass'].forEach(function (k) { K.M[k] = new T.MeshLambertMaterial({ vertexColors: true }); }); K.M.clear = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.4, depthWrite: false, side: T.DoubleSide }); K.M.clay = new T.MeshLambertMaterial({ color: 0xF1E8D2 }); }
  function shadowOn(m, cast, recv) { m.castShadow = cast !== false; m.receiveShadow = !!recv; return m; }

  /* ---------- quality: pick a level for the device, and step down if frames run slow ---------- */
  function detectQ() {
    var m = /[?&]q=(high|mid|low)/.exec(location.search), name = '';
    try { var gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''; } catch (e) {}
    var soft = /swiftshader|llvmpipe|software|basic render/i.test(name), mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || Math.min(screen.width, screen.height) < 700;
    var mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8;
    var tier = m ? { high: 2, mid: 1, low: 0 }[m[1]] : soft ? 0 : (mobile && (mem <= 4 || cores <= 4)) ? 0 : mobile ? 1 : 2;
    W.q = { tier: tier, lock: !!m, soft: soft, shadows: tier > 0, size: tier > 1 ? 2048 : 1024, pr: soft && !m ? 0.5 : Math.min(window.devicePixelRatio || 1, [1.25, 1.5, 1.75][tier]), veg: soft && !m ? 0.22 : [0.55, 0.8, 1][tier], stillShadows: !soft || !!(m && m[1] !== 'low'), still: soft && !m ? 0.6 : 1, env: !(soft && !m), lite: soft && !m, every: soft && !m ? 4 : 1, step: 0, acc: 0, n: 0, last: 0 };
  }
  function applyQ() { renderer.setPixelRatio(W.q.pr); sun.castShadow = W.q.shadows; renderer.shadowMap.enabled = true; W.resize(); }
  function stepDown() {
    var q = W.q; if (q.lock || q.step >= 3) return; q.step++;
    if (q.step === 1) { if (q.shadows) q.shadows = false; else q.pr = Math.min(q.pr, 1); }
    else if (q.step === 2) q.pr = Math.min(q.pr, 1); else q.pr = Math.min(q.pr, 0.75);
    applyQ();
  }
  function meter() {
    var q = W.q, now = performance.now(), d = now - q.last; q.last = now; if (d > 400 || q.lock) { q.acc = q.n = 0; return; }
    q.acc += d; q.n++; if (q.n >= 36) { if (q.acc / q.n > 42) stepDown(); q.acc = q.n = 0; }
  }

  /* ---------- textures made in code ---------- */
  function roadTexture() {
    var cv = document.createElement('canvas'); cv.width = 256; cv.height = 512; var g = cv.getContext('2d'), r = rnd(11), i;
    g.fillStyle = '#4a4742'; g.fillRect(0, 0, 256, 512);
    for (i = 0; i < 5200; i++) { var v = 50 + r() * 50 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v - 4) + ',' + (0.25 + r() * 0.4) + ')'; g.fillRect(r() * 256, r() * 512, 1 + r() * 2, 1 + r() * 2); }
    g.fillStyle = 'rgba(30,28,26,.22)'; g.fillRect(52, 0, 44, 512); g.fillRect(160, 0, 44, 512); // tyre tracks
    g.fillStyle = '#EDE4CC'; g.fillRect(12, 0, 8, 512); g.fillRect(236, 0, 8, 512);
    g.fillStyle = '#FFC72C'; g.fillRect(124, 30, 8, 230);
    var t = new T.CanvasTexture(cv); t.wrapS = T.ClampToEdgeWrapping; t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t;
  }
  /* a strip that follows the route and the ground */
  function ribbon(w, y, mat, vScale) {
    var n = 420, v = [], uv = [], idx = [];
    for (var s = 0; s <= n; s++) { var p = curve.getPointAt(s / n), t = curve.getTangentAt(s / n), nx = -t.z, nz = t.x, hh = height(p.x, p.z) + y; v.push(p.x + nx * w, hh, p.z + nz * w, p.x - nx * w, hh, p.z - nz * w); uv.push(0, s / n * total / (vScale || 8), 1, s / n * total / (vScale || 8)); if (s < n) { var a = s * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return new T.Mesh(g, mat);
  }

  /* ---------- vegetation and rocks: a few shapes, instanced ---------- */
  function treeGeos() {
    var G = {}, b;
    G.pine = K.merge([{ g: K.cyl(0.09, 0.15, 0.8, 6), c: 0x5a4028, m: K.mx([0, 0.4, 0]) }, { g: K.cone(0.82, 1.15, 8), c: 0x245c43, m: K.mx([0, 1.2, 0]) }, { g: K.cone(0.64, 1.0, 8), c: 0x2d6e4c, m: K.mx([0.03, 1.78, 0.02]) }, { g: K.cone(0.44, 0.9, 8), c: 0x3a8257, m: K.mx([0, 2.34, 0]) }]);
    G.leaf = K.merge([{ g: K.cyl(0.1, 0.16, 1.0, 6), c: 0x6a4a2c, m: K.mx([0, 0.5, 0]) }, { g: K.shade(K.blob(0.95, 2, 0.2, 2), 0.72, 1.12), c: 0x4f9a4a, m: K.mx([0, 1.75, 0], null, [1, 0.9, 1]) }, { g: K.shade(K.blob(0.62, 1, 0.22, 5), 0.75, 1.12), c: 0x5fae52, m: K.mx([0.55, 1.35, 0.25]) }, { g: K.shade(K.blob(0.55, 1, 0.22, 8), 0.75, 1.1), c: 0x46904a, m: K.mx([-0.5, 1.4, -0.3]) }]);
    G.bush = K.merge([{ g: K.shade(K.blob(0.55, 1, 0.25, 3), 0.7, 1.1), c: 0x5b9a4c, m: K.mx([0, 0.3, 0], null, [1, 0.7, 1]) }, { g: K.shade(K.blob(0.36, 1, 0.25, 6), 0.7, 1.1), c: 0x6aa655, m: K.mx([0.42, 0.22, 0.1], null, [1, 0.7, 1]) }]);
    G.rock = K.merge([{ g: K.shade(K.blob(0.9, 1, 0.34, 4), 0.7, 1.1), c: 0xffffff, m: K.mx([0, 0.3, 0], null, [1, 0.62, 0.85]) }, { g: K.shade(K.blob(0.5, 0, 0.3, 9), 0.7, 1.1), c: 0xf0f0f0, m: K.mx([0.75, 0.16, 0.3], null, [1, 0.6, 1]) }]);
    G.cactus = K.merge([{ g: K.cap(0.16, 1.3, 8), c: 0x4f8a4c, m: K.mx([0, 0.9, 0]) }, { g: K.cap(0.1, 0.5, 6), c: 0x4f8a4c, m: K.mx([0.42, 1.25, 0]) }, { g: K.cap(0.1, 0.22, 6), c: 0x4f8a4c, m: K.mx([0.27, 0.98, 0], [0, 0, Math.PI / 2]) }, { g: K.cap(0.09, 0.36, 6), c: 0x569252, m: K.mx([-0.38, 1.05, 0]) }, { g: K.cap(0.09, 0.2, 6), c: 0x569252, m: K.mx([-0.24, 0.84, 0], [0, 0, Math.PI / 2]) }]);
    G.mesa = K.merge([{ g: K.shade(K.lathe([[0, 0], [1.25, 0], [1.05, 0.55], [0.92, 0.6], [0.84, 1.25], [0.7, 1.32], [0.62, 1.8], [0, 1.84]], 9), 0.7, 1.08), c: 0xffffff }]);
    return G;
  }
  var _d = new T.Object3D(), _c = new T.Color();
  function instanced(geo, mat, list, cast) { // list: [x, y, z, scale, rotY, colour, sy]
    var m = new T.InstancedMesh(geo, mat, list.length);
    list.forEach(function (t, i) { _d.position.set(t[0], t[1], t[2]); _d.scale.set(t[3], t[3] * (t[6] || 1), t[3]); _d.rotation.set(0, t[4] || 0, 0); _d.updateMatrix(); m.setMatrixAt(i, _d.matrix); m.setColorAt(i, _c.set(t[5] == null ? 0xffffff : t[5])); });
    m.castShadow = cast !== false; m.receiveShadow = false; if (m.instanceColor) m.instanceColor.needsUpdate = true; return m;
  }

  /* ---------- water: depth colour from the terrain, moving ripples, sun glint, foam along the shore ---------- */
  var WV = '#include <common>\n#include <fog_pars_vertex>\nvarying vec3 vW;\nvoid main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}';
  var WF = '#include <common>\n#include <fog_pars_fragment>\nuniform float uT; uniform vec3 uSun; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uSky; uniform sampler2D uH; uniform vec4 uRect; varying vec3 vW;\n' +
    'void main(){ vec2 uv = (vW.xz - uRect.xy) / uRect.zw; float inside = step(0.0,uv.x)*step(uv.x,1.0)*step(0.0,uv.y)*step(uv.y,1.0);\n' +
    ' float h = mix(-2.2, texture2D(uH, uv).r * 8.0 - 4.0, inside); float dep = clamp((-0.4 - h) / 1.7, 0.0, 1.0); vec2 p = vW.xz; float t = uT;\n' +
    ' vec2 g = vec2(cos(p.x*0.35 + t*0.9 + sin(p.y*0.2)), cos(p.y*0.42 - t*0.7 + sin(p.x*0.17))) * 0.07;\n' +
    ' g += vec2(cos(p.x*1.3 - t*1.6 + p.y*0.6), cos(p.y*1.1 + t*1.3 - p.x*0.5)) * 0.04; g += vec2(cos(p.x*3.1 + t*2.2 + p.y), cos(p.y*2.7 - t*2.0 - p.x)) * 0.016;\n' +
    ' vec3 n = normalize(vec3(-g.x, 1.0, -g.y)); vec3 v = normalize(cameraPosition - vW); float fr = pow(1.0 - max(dot(n, v), 0.0), 3.0) * 0.55 + 0.05;\n' +
    ' vec3 col = mix(uShallow, uDeep, smoothstep(0.0, 1.0, dep)); col = mix(col, uSky, fr);\n' +
    ' float sp = pow(max(dot(reflect(-normalize(uSun), n), v), 0.0), 140.0); col += vec3(1.0, 0.95, 0.85) * sp * 1.5; col += vec3(1.0) * smoothstep(0.085, 0.11, length(g)) * 0.05;\n' +
    ' float shore = 1.0 - clamp((-0.4 - h) / 0.55, 0.0, 1.0); float band = sin(t * 1.3 + sin(p.x * 0.45 + t * 0.4) * 2.0 + sin(p.y * 0.5) * 2.0) * 0.5 + 0.5;\n' +
    ' float foam = smoothstep(0.5, 0.98, shore) * (0.72 + 0.28 * band) + smoothstep(0.05, 0.5, shore) * 0.12 * band; col = mix(col, vec3(1.0), clamp(foam, 0.0, 1.0) * 0.8 * inside);\n' +
    ' gl_FragColor = vec4(col, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}';

  /* ---------- ground lettering: a decal grid that follows the terrain ---------- */
  function groundText(text, c, t, wid) {
    var cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; var g = cv.getContext('2d');
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 210px Anton, Impact, "Arial Narrow", sans-serif'; g.fillText(text.toUpperCase(), 512, 138, 1000);
    var tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    var rx = -t.z, rz = t.x, nu = 16, nv = 4, hgt = wid / 4, v = [], uv = [], idx = [];
    for (var j = 0; j <= nv; j++) for (var i = 0; i <= nu; i++) {
      var u = i / nu - 0.5, w = j / nv, x = c.x + rx * u * wid + t.x * w * hgt, z = c.z + rz * u * wid + t.z * w * hgt;
      v.push(x, height(x, z) + 0.2, z); uv.push(i / nu, w);
      if (i < nu && j < nv) { var a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    }
    var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(v, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    var m = new T.Mesh(geo, new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: T.DoubleSide, opacity: 0.92, toneMapped: false })); m.renderOrder = 2; return m;
  }

  /* ---------- sun and its shadow box ---------- */
  var _sc = new T.Vector3();
  function aimSun(x, y, z, half) {
    _sc.set(x, y, z); sun.target.position.copy(_sc); sun.position.copy(sunDir).multiplyScalar(260).add(_sc); sun.target.updateMatrixWorld();
    var c = sun.shadow.camera; c.left = -half; c.right = half; c.top = half; c.bottom = -half; c.near = 20; c.far = 560; c.updateProjectionMatrix();
    sun.shadow.normalBias = half * 0.0022; sun.shadow.bias = -0.0004; renderer.shadowMap.needsUpdate = true;
  }
  function setSky(top, hor, fogNear, fogFar) { sky.material.uniforms.uTop.value.set(top); sky.material.uniforms.uHor.value.set(hor); scene.fog.color.set(hor); if (fogNear != null) { scene.fog.near = fogNear; scene.fog.far = fogFar; } if (water && water.material.uniforms) water.material.uniforms.uSky.value.set(hor).lerp(_c.set(top), 0.35); }

  /* ---------- build ---------- */
  W.build = function (cv, onStage) {
    var t0 = performance.now(), i, s; canvas = cv; W.marks = []; function mark(n) { W.marks.push(n + ':' + Math.round(performance.now() - t0)); }
    renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
    detectQ(); renderer.setPixelRatio(W.q.pr); K.makeMaterials(); if (W.q.lite) liteMaterials(); mark('gl');
    sunDir = new T.Vector3(-0.5, 0.74, 0.45).normalize(); envTex = W.q.env ? K.makeEnv(renderer, sunDir) : null; mark('env');
    scene = new T.Scene(); scene.fog = new T.Fog(SKYHOR, 150, 420); scene.environment = envTex; scene.environmentIntensity = 0.5;
    oscene = new T.Scene(); oscene.environment = envTex; oscene.environmentIntensity = 0.75; oscene.add(new T.HemisphereLight(0xffffff, 0x8a7a60, 0.9)); var os = new T.DirectionalLight(0xfff1d6, 2.6); os.position.set(-6, 9, 8); oscene.add(os);
    camera = new T.PerspectiveCamera(38, 1, 0.5, 1500);
    sky = new T.Mesh(new T.SphereGeometry(1000, 32, 16), K.skyMaterial(SKYTOP, SKYHOR, sunDir, 1)); sky.renderOrder = -1000; sky.frustumCulled = false; scene.add(sky);
    hemi = new T.HemisphereLight(0xd6e8ff, 0x8a7350, W.q.env ? 0.62 : 1.5); scene.add(hemi);
    sun = new T.DirectionalLight(0xfff0d8, 3.0); sun.castShadow = W.q.shadows; sun.shadow.mapSize.set(W.q.size, W.q.size); scene.add(sun, sun.target);

    // the route: same control points as v8, so the layout of the map is unchanged
    var pts = [[-64, 12], [-48, -8], [-31, 9], [-14, -10], [3, 8], [20, -9], [37, 10], [53, -6], [66, 9]], ctrl = [];
    pts.forEach(function (p, k) { ctrl.push(new T.Vector3(p[0], 0, p[1])); if (k < pts.length - 1) { var n = pts[k + 1]; ctrl.push(new T.Vector3((p[0] + n[0]) / 2 + (k % 2 ? 2.5 : -2.5), 0, (p[1] + n[1]) / 2 + (k % 2 ? -3 : 3))); } });
    var flat = new T.CatmullRomCurve3(ctrl, false, 'catmullrom', 0.5); routeSamples = flat.getSpacedPoints(260);
    curve = new T.CatmullRomCurve3(routeSamples.filter(function (_, k) { return k % 2 === 0; }).map(function (p) { return new T.Vector3(p.x, 0, p.z); }), false, 'catmullrom', 0.5); total = curve.getLength();
    pts.forEach(function (p) { var best = 0, bd = 1e9; for (var k = 0; k <= 400; k++) { var q = curve.getPointAt(k / 400), d = (q.x - p[0]) * (q.x - p[0]) + (q.z - p[1]) * (q.z - p[1]); if (d < bd) { bd = d; best = k / 400; } } stopsU.push(best); });
    for (s = 0; s < 8; s++) { var sp = curve.getPointAt(stopsU[s]), st = curve.getTangentAt(stopsU[s]); sites.push({ x: sp.x - st.z * 12.5, z: sp.z + st.x * 12.5, nx: -st.z, nz: st.x }); }
    mark('route'); onStage && onStage();

    // terrain
    var NX = W.q.lite ? 126 : 252, NZ = W.q.lite ? 87 : 174, geo = new T.PlaneGeometry(TW, TD, NX, NZ); geo.rotateX(-Math.PI / 2);
    var pa = geo.attributes.position, cols = new Float32Array(pa.count * 3), hs = new Float32Array(pa.count), hmap = new Uint8Array(pa.count), cA = new T.Color(), cB = new T.Color();
    mark('pre'); for (i = 0; i < pa.count; i++) { var hx = pa.getX(i), hz = pa.getZ(i), hh = height(hx, hz); hs[i] = hh; pa.setY(i, hh); hmap[i] = Math.round(c01((hh + 4) / 8) * 255); }
    mark('h'); geo.computeVertexNormals(); var na = geo.attributes.normal;
    for (i = 0; i < pa.count; i++) {
      var x = pa.getX(i), z = pa.getZ(i), h = hs[i], k = (x + 90) / 180, slope = 1 - na.getY(i), n1 = K.fbm(x * 0.09 + 3, z * 0.09, 3), n2 = K.fbm(x * 0.4, z * 0.4 + 7, 2);
      cA.set(0x5f9c4e).lerp(cB.set(0x86b25a), c01(n1 * 1.6 - 0.3)).lerp(cB.set(0xcfae62), c01((k - 0.36) * 2.1 + (n1 - 0.5) * 0.5)).lerp(cB.set(0xc47a4c), c01((k - 0.7) * 3 + (n1 - 0.5) * 0.4));
      cA.lerp(cB.set(k > 0.6 ? 0x9a5a3c : 0x7d7566), c01((slope - 0.1) * 3.4));                         // bare rock on steep ground
      if (h > 5.5) cA.lerp(cB.set(k > 0.6 ? 0xa86a48 : 0x8c8474), c01((h - 5.5) / 3) * 0.7);
      if (h > 12.5 && k < 0.62) cA.lerp(cB.set(0xF4F1EA), c01((h - 12.5) / 2.5 + (n2 - 0.5)));            // snow caps in the west
      cA.lerp(cB.set(0xE9D6A4), 1 - ss(0.1, 0.62, h));                                                    // beaches
      if (h < WATER_Y) cA.lerp(cB.set(0xb9c9a8), c01((WATER_Y - h) / 1.6));
      var j = 0.9 + n2 * 0.2; cols[i * 3] = cA.r * j; cols[i * 3 + 1] = cA.g * j; cols[i * 3 + 2] = cA.b * j;
    }
    mark('col'); geo.setAttribute('color', new T.BufferAttribute(cols, 3));
    mark('a'); var grain = K.grainTexture(128, 0.82, 1.0, 5, 6); grain.repeat.set(70, 48); mark('grain');
    var ground = new T.Mesh(geo, std({ vertexColors: true, map: grain, roughness: 0.96 })); ground.receiveShadow = true; scene.add(ground);
    var ht = new T.DataTexture(hmap, NX + 1, NZ + 1, T.RedFormat, T.UnsignedByteType); ht.minFilter = ht.magFilter = T.LinearFilter; ht.unpackAlignment = 1; ht.needsUpdate = true;
    mark('ht');
    water = new T.Mesh(new T.PlaneGeometry(3200, 3200), new T.ShaderMaterial({ uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { uT: { value: 0 }, uSun: { value: sunDir.clone() }, uDeep: { value: new T.Color(0x176a98) }, uShallow: { value: new T.Color(0x58c2c4) }, uSky: { value: new T.Color(SKYHOR) }, uH: { value: null }, uRect: { value: new T.Vector4(-TW / 2, -TD / 2, TW, TD) } }]), vertexShader: WV, fragmentShader: WF, fog: true }));
    mark('wmat'); water.material.uniforms.uH.value = ht; if (W.q.lite) water.material = new T.MeshBasicMaterial({ color: 0x4fb0cc }); water.rotation.x = -Math.PI / 2; water.position.y = WATER_Y; scene.add(water);
    mark('terrain'); onStage && onStage();

    // road (drive), its shoulder, and the thin yellow route line (hub)
    var rtx = roadTexture(); mark('rtex'); roadMesh = ribbon(1.9, 0.14, std({ map: rtx, roughness: 0.82 })); roadMesh.receiveShadow = true; mark('rib1');
    shoulderMesh = ribbon(2.7, 0.07, std({ color: 0xa8956f, roughness: 1 }), 8); shoulderMesh.receiveShadow = true;
    lineMesh = ribbon(0.3, 0.34, new T.MeshBasicMaterial({ color: COL.yellow, side: T.DoubleSide, toneMapped: false })); scene.add(shoulderMesh, roadMesh, lineMesh); mark('rib3');
    var posts = [], np = Math.floor(total / 7);
    for (s = 1; s < np; s++) { var pu = s * 7 / total, pp = curve.getPointAt(pu), pt = curve.getTangentAt(pu), sd = s % 2 ? 1 : -1, px = pp.x - pt.z * 2.45 * sd, pz = pp.z + pt.x * 2.45 * sd; posts.push([px, height(px, pz), pz, 1, 0, 0xffffff]); }
    postsMesh = instanced(K.merge([{ g: K.rbox(0.09, 0.62, 0.09, 0.03), c: 0xF4EEDD, m: K.mx([0, 0.3, 0]) }, { g: K.rbox(0.1, 0.12, 0.1, 0.03), c: 0xD43D2A, m: K.mx([0, 0.5, 0]) }]), std({ vertexColors: true, roughness: 0.7 }), posts); scene.add(postsMesh);
    mark('road'); onStage && onStage();

    // vegetation
    var G = treeGeos(), r1 = rnd(31), L = { pine: [], leaf: [], bush: [], rock: [], cactus: [], mesa: [] }, want = Math.round(1500 * W.q.veg), tries = 0, count = 0;
    while (tries++ < 9000 && count < want) {
      var tx = (r1() * 2 - 1) * 185, tz = (r1() * 2 - 1) * 122, th = height(tx, tz), d = distToRoute(tx, tz), nearSite = false; if (th < 0.55 || d < 6.5) continue;
      for (i = 0; i < 8; i++) if (Math.hypot(tx - sites[i].x, tz - sites[i].z) < 8.5) nearSite = true; if (nearSite) continue;
      var kk = (tx + 90) / 180, clump = K.fbm(tx * 0.06 + 20, tz * 0.06, 3), sc = 0.75 + r1() * 0.85, ry = r1() * 6.28, tint;
      if (kk < 0.42 + (clump - 0.5) * 0.3) { // green west: forest
        if (clump < 0.4 && r1() < 0.7) continue; tint = _c.setHSL(0.3, 0, 0.82 + r1() * 0.18).getHex();
        if (th > 9) continue; if (th > 3.6 || r1() < 0.55) L.pine.push([tx, th - 0.05, tz, sc * 1.05, ry, tint]); else if (r1() < 0.8) L.leaf.push([tx, th - 0.05, tz, sc, ry, tint]); else L.bush.push([tx, th, tz, sc * 1.2, ry, tint]);
      } else if (kk < 0.7 + (clump - 0.5) * 0.2) { // golden middle: open country
        if (th > 7 || r1() < 0.45) continue; var q = r1();
        if (q < 0.4) L.leaf.push([tx, th - 0.05, tz, sc * 0.95, ry, 0xd9cf8e]); else if (q < 0.72) L.bush.push([tx, th, tz, sc * 1.3, ry, 0xc9c27a]); else if (q < 0.9) L.rock.push([tx, th, tz, sc, ry, 0xb7a98c]); else L.pine.push([tx, th - 0.05, tz, sc, ry, 0xd0d8a0]);
      } else { // red east: desert
        if (r1() < 0.5) continue; var q2 = r1();
        if (q2 < 0.36 && th < 5) L.cactus.push([tx, th - 0.05, tz, sc * 1.15, ry, 0xffffff]); else if (q2 < 0.74) L.rock.push([tx, th, tz, sc * 1.2, ry, 0xc77a52]); else if (q2 < 0.84 && d > 16 && th < 4) L.mesa.push([tx, th - 0.2, tz, 2.2 + r1() * 2.6, ry, 0xc9714a, 0.8 + r1() * 0.7]); else L.bush.push([tx, th, tz, sc, ry, 0xb9a05c]);
      }
      count++;
    }
    var vm = std({ vertexColors: true, roughness: 0.92 });
    Object.keys(L).forEach(function (kind) { if (L[kind].length) scene.add(instanced(G[kind], vm, L[kind])); });
    W.treeGeos = G; W.vegMat = vm;
    // a ring of clouds near the horizon
    var cl = [], rc = rnd(77); for (i = 0; i < 16; i++) { var ca = i / 16 * 6.28 + rc(), cr = 300 + rc() * 220; cl.push([Math.cos(ca) * cr, 46 + rc() * 40, Math.sin(ca) * cr * 0.8, 16 + rc() * 20, rc() * 6, 0xffffff, 0.3 + rc() * 0.14]); }
    var clouds = instanced(K.merge([{ g: K.blob(1, 1, 0.2, 1), c: 0xffffff }, { g: K.blob(0.7, 1, 0.2, 4), c: 0xffffff, m: K.mx([0.95, -0.08, 0.2]) }, { g: K.blob(0.6, 1, 0.2, 7), c: 0xffffff, m: K.mx([-0.9, -0.1, -0.1]) }]), new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0x9fb0c0, fog: false }), cl, false); scene.add(clouds);
    mark('veg'); onStage && onStage();

    // stops: landmark (far side of the road, facing it), teardrop pin, ground lettering
    var prof = [[0, 0], [0.36, 0.9], [0.78, 1.6], [1, 2.25], [0.9, 2.8], [0.58, 3.15], [0, 3.3]].map(function (q) { return new T.Vector2(q[0], q[1]); });
    var drop = new T.LatheGeometry(prof, 20), star = new T.ShapeGeometry(starShape()), gold = std({ color: 0xF2B41C, roughness: 0.32, metalness: 0.35, envMapIntensity: 1.4 }), white = new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide, toneMapped: false });
    for (s = 0; s < 9; s++) {
      var p = curve.getPointAt(stopsU[s]), t = curve.getTangentAt(stopsU[s]), nX = -t.z, nZ = t.x, y = height(p.x, p.z);
      var name = s < 8 ? MC.STEPS[s].name : 'Your website', dw = Math.min(15, 3 + name.length * 1.15);
      [0.011, -0.021].forEach(function (off, q) { if ((q === 0 && s === 8) || (q === 1 && s === 0)) { (q ? decalsB : decalsA).push(null); return; } var au = c01(stopsU[s] + off), dec = groundText(name, curve.getPointAt(au), curve.getTangentAt(au), dw); dec.visible = false; scene.add(dec); (q ? decalsB : decalsA).push(dec); });
      if (s === 8) { scene.add(finishGate(p, t, y)); break; }
      stopPos.push(new T.Vector3(p.x, y, p.z));
      var st2 = sites[s], l = lm(s); l.position.set(st2.x, height(st2.x, st2.z) - 0.02, st2.z); l.rotation.y = -0.5; l.scale.setScalar(1.3); scene.add(l);
      var pin = new T.Group(), body = shadowOn(new T.Mesh(drop, gold)); body.scale.z = 0.42; pin.add(body); var stm = new T.Mesh(star, white); stm.scale.setScalar(0.56); stm.position.set(0, 2.25, 0.44); pin.add(stm);
      pin.position.set(p.x - nX * 4.2, y + 0.2, p.z - nZ * 4.2); pin.rotation.x = -0.32; scene.add(pin); pins.push(pin);
      var hit = new T.Mesh(new T.SphereGeometry(3, 8, 6), new T.MeshBasicMaterial({ visible: false })); hit.position.set(pin.position.x, y + 2.2, pin.position.z); hit.userData.step = s; scene.add(hit); hits.push(hit);
    }
    mark('stops'); onStage && onStage();

    ['van', 'suv', 'convertible'].forEach(function (k) { vehicles[k] = K.vehicles[k](); });
    car = new T.Group(); Object.keys(vehicles).forEach(function (k) { vehicles[k].visible = k === W.vehicle; car.add(vehicles[k]); });
    shadow = new T.Mesh(new T.CircleGeometry(1.5, 24), new T.MeshBasicMaterial({ color: 0x1c1a17, transparent: true, opacity: 0.26, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.scale.set(1.35, 0.72, 1); shadow.position.y = 0.03; car.add(shadow); scene.add(car); mark('veh');
    buildSet(); mark('set'); applyQ(); shadow.visible = !W.q.shadows; W.placeCar(stopsU[0]); window.addEventListener('resize', W.resize); bindHub();
    W.ready = true; W.buildMs = Math.round(performance.now() - t0); onStage && onStage();
  };
  function lm(i) { if (!lmCache[i]) lmCache[i] = K.landmarks[i](); return lmCache[i]; }
  /* each landmark is used in three places (map, picture set, object render), so hand out copies that share geometry */
  function lmCopy(i) { return lm(i).clone(); }
  function finishGate(p, t, y) {
    var b = new K.Bag(), i, j; [-3.1, 3.1].forEach(function (z) { b.add('satin', K.cyl(0.14, 0.16, 5.2, 12), 0xF5EEDC, [0, 2.6, z]); b.add('satin', K.sph(0.24, 12, 8), COL.yellow, [0, 5.3, z]); b.add('matte', K.cyl(0.4, 0.46, 0.3, 12), 0x8a8478, [0, 0.15, z]); });
    b.add('satin', K.rbox(0.16, 1.1, 6.2, 0.05), 0x1c1a17, [0, 4.5, 0]);
    for (i = 0; i < 12; i++) for (j = 0; j < 2; j++) if ((i + j) % 2) { b.add('satin', K.box(0.18, 0.5, 0.5), 0xF5EEDC, [0, 4.25 + j * 0.5, -2.75 + i * 0.5]); }
    var g = b.build(); g.position.set(p.x + t.x * 2.2, y, p.z + t.z * 2.2); g.rotation.y = Math.atan2(-t.z, t.x); return g;
  }

  /* ---------- the straight-road SET (for our own still pictures) ---------- */
  var PAL = [
    { g: 0x86b765, s: 0xcfe6ee, f: 0xffffff, h: 0x6aa272 }, { g: 0x93bb68, s: 0xd3e9ee, f: 0xf4ffdc, h: 0x7dae72 },
    { g: 0xb9bc6c, s: 0xdcebe4, f: 0xf0e8a8, h: 0x9fae6a }, { g: 0xd3b56b, s: 0xe6ecd6, f: 0xeed58c, h: 0xb9995c },
    { g: 0xdcab66, s: 0xf5e4c0, f: 0xe6c080, h: 0xc0834f }, { g: 0xd89659, s: 0xf7d6a6, f: 0xe0aa72, h: 0xb8663f },
    { g: 0xcc8052, s: 0xf5c498, f: 0xd89468, h: 0xa3523c }, { g: 0xbf7150, s: 0xedb49a, f: 0xd08868, h: 0x8a4a44 }
  ];
  var TOPS = [0x1b6fd2, 0x1f72d2, 0x2c78d0, 0x4a8ad2, 0x7fabdc, 0x8ea6d8, 0x9a9ad2, 0x9488c8];
  function setH(x, z) { var ax = Math.abs(x), az = Math.abs(z + 60), e = ss(400, 300, ax) * ss(620, 500, Math.abs(z)); return (ss(8, 46, ax) * Math.max(0, K.fbm(x * 0.028 + 50, z * 0.028, 3) * 11 - 3.2) + Math.max(ss(75, 230, ax), ss(230, 420, az)) * Math.max(0, K.fbm(x * 0.0085 + 7, z * 0.0085 + 3, 5) * 150 - 38)) * e; }
  function buildSet() {
    set = new T.Group(); set.position.y = SETY; set.visible = false; scene.add(set);
    var far = new T.Mesh(new T.PlaneGeometry(2400, 2400), std({ color: 0xffffff, roughness: 1 })); far.rotation.x = -Math.PI / 2; far.position.y = -0.35; set.add(far);
    var g = new T.PlaneGeometry(800, 1240, 160, 248); g.rotateX(-Math.PI / 2); var pa = g.attributes.position, c = new Float32Array(pa.count * 3), i;
    for (i = 0; i < pa.count; i++) { var x = pa.getX(i), z = pa.getZ(i), h = setH(x, z); pa.setY(i, h); var k = 0.86 + K.fbm(x * 0.07, z * 0.07, 3) * 0.26 - c01(h / 14) * 0.1 - c01((h - 16) / 50) * 0.22, sh = (1 - ss(3.4, 5.2, Math.abs(x))) * (1 - c01(h)), big = K.fbm(x * 0.016 + 3, z * 0.016, 2); k *= 0.84 + big * 0.32; c[i * 3] = k * lerp(1, 0.86, sh); c[i * 3 + 1] = k * lerp(1, 0.78, sh); c[i * 3 + 2] = k * lerp(1, 0.66, sh); }
    g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals(); var grain = K.grainTexture(128, 0.8, 1.0, 9, 6); grain.repeat.set(170, 260);
    SP.groundMat = std({ vertexColors: true, map: grain, roughness: 0.96 }); far.material = SP.farMat = std({ color: 0xffffff, roughness: 1 }); var gm = new T.Mesh(g, SP.groundMat); gm.receiveShadow = true; set.add(gm);
    var rt = roadTexture(); rt.repeat.set(1, 1400 / 15.6); var road = new T.Mesh(new T.PlaneGeometry(7.4, 1400), std({ map: rt, roughness: 0.82 })); road.rotation.x = -Math.PI / 2; road.position.y = 0.05; road.receiveShadow = true; set.add(road);
    var sh2 = new T.Mesh(new T.PlaneGeometry(10.6, 1400), std({ color: 0xa8956f, roughness: 1 })); sh2.rotation.x = -Math.PI / 2; sh2.position.y = 0.02; sh2.receiveShadow = true; set.add(sh2);
    // vegetation: a green set and a desert set, shown by palette
    var G = W.treeGeos, r = rnd(91), F = { pine: [], leaf: [], bush: [] }, D = { cactus: [], rock: [], mesa: [], bush: [] }, n, side, z2, x2, s;
    for (n = 0; n < 700; n++) { side = r() < 0.5 ? -1 : 1; x2 = side * (8.5 + Math.pow(r(), 1.7) * 170); z2 = (r() * 2 - 1) * 500; s = 1.5 + r() * 1.7; var hh = setH(x2, z2), q = r(); if (Math.abs(x2) < 17 && z2 > -14 && z2 < 52) q = 0.99; if (hh > 30) continue; (q < 0.5 ? F.pine : q < 0.82 ? F.leaf : F.bush).push([x2, hh - 0.1, z2, q < 0.82 ? s : s * 0.8, r() * 6.28, _c.setHSL(0, 0, 0.8 + r() * 0.2).getHex()]); }
    for (n = 0; n < 300; n++) { side = r() < 0.5 ? -1 : 1; x2 = side * (8 + Math.pow(r(), 1.5) * 170); z2 = (r() * 2 - 1) * 500; s = 1.4 + r() * 1.6; var h3 = setH(x2, z2), q3 = r(); if (Math.abs(x2) < 17 && z2 > -14 && z2 < 52) q3 = 0.99; if (h3 > 30) continue; if (q3 < 0.34) D.cactus.push([x2, h3 - 0.1, z2, s * 1.2, r() * 6.28, 0xffffff]); else if (q3 < 0.7) D.rock.push([x2, h3, z2, s, r() * 6.28, 0xffffff]); else if (q3 < 0.8 && Math.abs(x2) > 40) D.mesa.push([x2, h3 - 0.4, z2, 7 + r() * 10, r() * 6.28, 0xffffff, 0.8 + r() * 0.8]); else D.bush.push([x2, h3, z2, s, r() * 6.28, 0xe0c890]); }
    var tg = K.merge([{ g: K.cone(0.1, 0.5, 4), c: 0xffffff, m: K.mx([0, 0.22, 0], [0.2, 0, 0.15]) }, { g: K.cone(0.09, 0.42, 4), c: 0xe8e8e8, m: K.mx([0.12, 0.18, 0.05], [-0.25, 0, -0.3]) }, { g: K.cone(0.09, 0.38, 4), c: 0xf4f4f4, m: K.mx([-0.1, 0.16, -0.08], [0.1, 0, 0.4]) }, { g: K.cone(0.08, 0.34, 4), c: 0xdcdcdc, m: K.mx([0.02, 0.15, 0.13], [0.45, 0, 0]) }]), tufts = [], peb = [];
    for (n = 0; n < 4200; n++) { side = r() < 0.5 ? -1 : 1; x2 = side * (5.6 + Math.pow(r(), 2) * 70); z2 = (r() * 2 - 1) * 150; var th2 = setH(x2, z2); if (r() < 0.86) tufts.push([x2, th2, z2, 0.45 + r() * 0.75, r() * 6.28, _c.setHSL(0, 0, 0.62 + r() * 0.3).getHex()]); else peb.push([x2, th2 - 0.05, z2, 0.14 + r() * 0.3, r() * 6.28, 0xffffff]); }
    SP.tuftMat = std({ vertexColors: true, roughness: 1 }); var tm = instanced(tg, SP.tuftMat, tufts, false); set.add(tm);
    SP.fol = W.vegMat.clone(); SP.forest = new T.Group(); SP.desert = new T.Group(); set.add(SP.forest, SP.desert);
    SP.rockMat = std({ vertexColors: true, roughness: 0.95 }); set.add(instanced(G.rock, SP.rockMat, peb));
    Object.keys(F).forEach(function (k) { SP.forest.add(instanced(G[k], SP.fol, F[k])); });
    Object.keys(D).forEach(function (k) { SP.desert.add(instanced(G[k], k === 'rock' || k === 'mesa' ? SP.rockMat : SP.fol, D[k])); });
    SP.hill = std({ color: 0x5f9a6a, roughness: 1 });
    // telegraph poles: depth cue down the road
    var poles = []; for (i = 0; i < 34; i++) { var pz2 = -640 + i * 38; if (pz2 > -16 && pz2 < 56) continue; poles.push([-7.6, 0, pz2, 1, 0, 0xffffff]); }
    set.add(instanced(K.merge([{ g: K.cyl(0.11, 0.15, 8.4, 8), c: 0x6a4a2c, m: K.mx([0, 4.2, 0]) }, { g: K.rbox(2.3, 0.14, 0.14, 0.04), c: 0x6a4a2c, m: K.mx([0, 7.6, 0]) }, { g: K.rbox(1.6, 0.12, 0.12, 0.04), c: 0x6a4a2c, m: K.mx([0, 7.0, 0]) }, { g: K.cyl(0.05, 0.05, 0.16, 6), c: 0xE8E2D0, m: K.mx([-1.0, 7.75, 0]) }, { g: K.cyl(0.05, 0.05, 0.16, 6), c: 0xE8E2D0, m: K.mx([1.0, 7.75, 0]) }]), std({ vertexColors: true, roughness: 0.9 }), poles));
    SP.slot = new T.Group(); set.add(SP.slot);
  }
  var VIEW = {
    rear: { p: [0, 3.6, 19], l: [0, 2.6, -60], f: 38, slot: [-12.5, -20, 1.2], c: [0, -24], half: 52 }, front: { p: [2.6, 1.7, -10.5], l: [0, 1.5, 0], f: 40, slot: [-11, 13, 1.25], c: [0, 8], half: 32 },
    gate: { p: [-10, 7.5, 34], l: [1, 2.4, -60], f: 42, slot: [-11, -30, 0.9], c: [0, -18], half: 66 }, aerial: { p: [26, 74, 30], l: [0, 0, -14], f: 40, slot: [-12, -20, 0.9], c: [0, -14], half: 80 }, q: { p: [6.2, 3.2, -8], l: [0, 1.1, 0.4], f: 34, slot: [-13.5, 9, 1.0], c: [0, 3], half: 26 }
  };
  function stillOn(on, half, cx, cz) {
    if (on) { if (sun.castShadow !== W.q.stillShadows) sun.castShadow = W.q.stillShadows; aimSun(cx, SETY, cz, half); shadow.visible = !W.q.stillShadows; }
    else { if (sun.castShadow !== W.q.shadows) sun.castShadow = W.q.shadows; shadow.visible = !W.q.shadows; hub.sx = 1e9; }
  }
  function poseCar(steer) { var v = vehicles[W.vehicle]; if (v && v.userData.steer) v.userData.steer.forEach(function (p) { p.rotation.y = steer; }); }
  /* W.shot({view,pal,veh,lm,w,h}) → JPEG data URL of our own scene */
  W.shot = function (o) {
    var p = PAL[o.pal || 0], v = VIEW[o.view], pr = renderer.getPixelRatio(), keepV = W.vehicle, keepU = W.carU, url = '', des = (o.pal || 0) >= 5, slot;
    renderer.setPixelRatio(W.q.still); renderer.setSize(o.w, o.h, false); camera.aspect = o.w / o.h; camera.fov = v.f; camera.updateProjectionMatrix();
    set.visible = true; sky.visible = true; SP.groundMat.color.set(p.g); SP.farMat.color.set(p.g).multiplyScalar(0.93); SP.fol.color.set(p.f); SP.tuftMat.color.set(p.g).multiplyScalar(0.72); SP.rockMat.color.set(p.h).lerp(_c.set(0xffffff), 0.25); SP.hill.color.set(p.h); SP.forest.visible = !des; SP.desert.visible = des;
    setSky(TOPS[o.pal || 0], p.s, 160, 900); renderer.toneMappingExposure = 1.22;
    while (SP.slot.children.length) SP.slot.remove(SP.slot.children[0]);
    if (o.lm != null) { slot = SP.slot.userData['l' + o.lm] || (SP.slot.userData['l' + o.lm] = lmCopy(o.lm)); slot.position.set(v.slot[0], 0, v.slot[1]); slot.rotation.y = v.slot[1] < 0 ? 0.9 : 2.25; slot.scale.setScalar(v.slot[2]); SP.slot.add(slot); }
    if (o.veh) W.setVehicle(o.veh); car.scale.setScalar(1); car.position.set(0, SETY + 0.06, 0); car.rotation.set(0, Math.PI / 2, 0); poseCar(0);
    camera.position.set(v.p[0], SETY + v.p[1], v.p[2]); camera.lookAt(v.l[0], SETY + v.l[1], v.l[2]); sky.position.copy(camera.position);
    stillOn(true, v.half, v.c[0], v.c[1]); renderer.render(scene, camera); try { url = canvas.toDataURL('image/jpeg', 0.88); } catch (e) { url = ''; }
    set.visible = false; stillOn(false); W.setVehicle(keepV); setSky(SKYTOP, SKYHOR); renderer.toneMappingExposure = 1.02; renderer.setPixelRatio(pr); W.placeCar(keepU); W.resize(); return url;
  };
  /* W.shotObj({kind:'veh'|'lm', id, w}) → transparent PNG of one object */
  W.shotObj = function (o) {
    var pr = renderer.getPixelRatio(), url = '', obj, keepV = W.vehicle, keepU = W.carU;
    renderer.setPixelRatio(1); renderer.setSize(o.w, o.w, false); camera.aspect = 1; camera.fov = 30; camera.updateProjectionMatrix(); renderer.setClearColor(0x000000, 0);
    if (o.kind === 'veh') { W.setVehicle(o.id); obj = car; car.scale.setScalar(1); car.position.set(0, 0, 0); car.rotation.set(0, -Math.PI / 2 + 0.7, 0); poseCar(0.25); shadow.visible = false; oscene.add(car); camera.position.set(0, 2.5, 8.4); camera.lookAt(0, 0.95, 0); oscene.overrideMaterial = null; }
    else { obj = SP.slot.userData['o' + o.id] || (SP.slot.userData['o' + o.id] = lmCopy(o.id)); obj.position.set(0, 0, 0); obj.rotation.y = -0.55; obj.scale.setScalar(1); oscene.add(obj); camera.position.set(0, 8.5, 25); camera.lookAt(0, 3.7, 0); oscene.overrideMaterial = K.M.clay; }
    renderer.render(oscene, camera); try { url = canvas.toDataURL('image/png'); } catch (e) { url = ''; }
    oscene.overrideMaterial = null; oscene.remove(obj);
    if (o.kind === 'veh') { scene.add(car); shadow.visible = !W.q.shadows; poseCar(0); W.setVehicle(keepV); W.placeCar(keepU); }
    renderer.setClearColor(0x000000, 1); renderer.setPixelRatio(pr); W.resize(); return url;
  };

  W.resize = function () { if (!renderer) return; var w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 52 : 38; camera.updateProjectionMatrix(); W.dirty = true; };
  W.setVehicle = function (k) { if (!vehicles[k]) return; W.vehicle = k; Object.keys(vehicles).forEach(function (n) { vehicles[n].visible = n === k; }); W.dirty = true; hub.sx = 1e9; };
  var _t2 = new T.Vector3();
  W.placeCar = function (u) {
    u = c01(u); var p = curve.getPointAt(u), t = curve.getTangentAt(u); W.carY = height(p.x, p.z) + 0.16; car.position.set(p.x, W.carY, p.z); car.rotation.set(0, Math.atan2(-t.z, t.x), 0);
    var v = vehicles[W.vehicle], ds = (u - (W.carU == null ? u : W.carU)) * total; W.carU = u;
    if (v && v.userData.wheels && Math.abs(ds) < 30) { var a = ds / v.userData.R; v.userData.wheels.forEach(function (w) { w.rotation.z -= a; }); curve.getTangentAt(c01(u + 0.004), _t2); var turn = Math.atan2(t.x * _t2.z - t.z * _t2.x, t.x * _t2.x + t.z * _t2.z); poseCar(Math.max(-0.5, Math.min(0.5, -turn * 5.5))); }
    return { p: car.position, t: t };
  };
  W.stopU = function (i) { return stopsU[i]; };

  /* ---------- modes ---------- */
  function port() { return window.innerWidth < window.innerHeight; }
  W.fitDist = function () { var a = window.innerWidth / window.innerHeight; if (a < 1) return 86; return Math.max(96, Math.min(172, 151 / (0.689 * a))); };
  function limits(d) { var a = window.innerWidth / window.innerHeight, half = d * Math.tan((port() ? 52 : 38) * Math.PI / 360) * a; return { x: Math.max(6, 72 - half * 0.42), z: Math.max(4, 30 - d * 0.14) }; }
  function clampHub() { var l = limits(hub.tdist); hub.ttx = Math.max(-l.x, Math.min(l.x, hub.ttx)); hub.ttz = Math.max(-l.z, Math.min(l.z, hub.ttz)); }
  function clampD(d) { var f = W.fitDist(); return Math.max(f * 0.34, Math.min(f, d)); }
  function showRoad(on) { roadMesh.visible = shoulderMesh.visible = postsMesh.visible = on; lineMesh.visible = !on; }
  W.setHub = function (focusStep) {
    W.mode = 'hub'; W.active = true; var f = W.fitDist();
    if (!hub.fitted) { hub.fitted = true; hub.dist = hub.tdist = f; hub.tx = hub.ttx = port() ? stopPos[0].x + 14 : 1; hub.tz = hub.ttz = 2; }
    if (focusStep != null && stopPos[focusStep]) { hub.ttx = stopPos[focusStep].x; hub.ttz = stopPos[focusStep].z + 2; hub.tdist = f * 0.62; W.placeCar(stopsU[focusStep]); }
    clampHub(); showRoad(false); decalsA.concat(decalsB).forEach(function (d) { if (d) d.visible = false; }); hub.sx = 1e9; W.dirty = true;
  };
  W.resetHub = function () { hub.tdist = W.fitDist(); hub.ttx = port() ? car.position.x : 1; hub.ttz = 2; clampHub(); };
  W.zoom = function (k) { hub.tdist = clampD(hub.tdist * k); clampHub(); };
  W.setDrive = function (seg) { W.mode = 'drive'; W.driveSeg = seg; showRoad(true); decalsA.forEach(function (d, i) { if (d) d.visible = i === seg; }); decalsB.forEach(function (d, i) { if (d) d.visible = i === seg + 1; }); smooth.init = false; W.carU = null; W.dirty = true; };
  W.setActive = function (on) { W.active = on; W.dirty = true; if (on) W.q.last = 0; };
  W.setProgress = function (t) { W.driveT = c01(t); W.dirty = true; };
  W.off = function () { W.mode = 'off'; W.active = false; };

  var look = new T.Vector3(), cpos = new T.Vector3(), smooth = { init: false }, fcount = 0;
  W.frame = function (dt) {
    if (!W.ready || !W.active || W.mode === 'off') return false; fcount++;
    if (W.q.every > 1) { // slow renderer: draw every 4th tick while something moves, and about twice a second while nothing does
      var mv = W.dirty || (W.mode === 'hub' ? Math.abs(hub.ttx - hub.tx) + Math.abs(hub.ttz - hub.tz) + Math.abs(hub.tdist - hub.dist) > 0.02 : W.driveT !== W._lt); if (mv) W._still = 0; else W._still = (W._still || 0) + dt;
      W._dt = (W._dt || 0) + dt; if (fcount % (W._still > 1.2 ? W.q.every * 8 : W.q.every)) return false; dt = Math.min(0.25, W._dt); W._dt = 0; W._lt = W.driveT; W.dirty = false;
    }
    clock += dt; if (water.material.uniforms) water.material.uniforms.uT.value = clock; sky.visible = W.mode !== 'hub';
    if (W.mode === 'hub') {
      var k = 1 - Math.exp(-dt * 6); hub.tx += (hub.ttx - hub.tx) * k; hub.tz += (hub.ttz - hub.tz) * k; hub.dist += (hub.tdist - hub.dist) * k;
      var f = W.fitDist(), z = c01((f - hub.dist) / (f * 0.66)), tilt = lerp(45, 54, z) * Math.PI / 180, dd = hub.dist, zk = dd / f, pp = port();
      camera.position.set(hub.tx, dd * Math.sin(tilt), hub.tz + dd * Math.cos(tilt)); camera.lookAt(hub.tx, 0, hub.tz);
      scene.fog.near = dd * 1.25; scene.fog.far = dd * 3.6;
      car.scale.setScalar((pp ? 1.4 : 2.0) * Math.pow(zk, 0.82)); car.position.y = W.carY + Math.sin(clock * 9) * 0.02;
      var ps = Math.max(0.8, 1.7 * zk * (f / 123) * (pp ? 0.7 : 1)); for (var i = 0; i < pins.length; i++) { pins[i].scale.setScalar(ps); pins[i].position.y = stopPos[i].y + 0.2 + Math.abs(Math.sin(clock * 1.6 + i)) * 0.5 * ps; }
      if (sun.castShadow && (Math.abs(hub.tx - hub.sx) + Math.abs(hub.tz - hub.sz) + Math.abs(dd - hub.sd) > dd * 0.02 || fcount % 4 === 0)) { if (Math.abs(hub.tx - hub.sx) + Math.abs(hub.tz - hub.sz) + Math.abs(dd - hub.sd) > dd * 0.02) { hub.sx = hub.tx; hub.sz = hub.tz; hub.sd = dd; aimSun(hub.tx, 0, hub.tz - dd * 0.12, Math.max(34, dd * (pp ? 0.7 : 1.02))); } else renderer.shadowMap.needsUpdate = true; }
      smooth.init = false;
    } else {
      var a = stopsU[W.driveSeg], b = stopsU[W.driveSeg + 1], e = W.driveT, u = a + (b - a) * e, r = W.placeCar(u), rx = -r.t.z, rz = r.t.x, pq = port();
      car.scale.setScalar(1); car.position.y = W.carY + Math.sin(clock * 14) * 0.012;
      var back = lerp(pq ? 12 : 13, pq ? 8 : 7, e), up = lerp(5, 3, e), side = lerp(3, 1.6, e);
      cpos.set(r.p.x - r.t.x * back + rx * side, r.p.y + up, r.p.z - r.t.z * back + rz * side); look.set(r.p.x + r.t.x * 5, r.p.y + 1.1, r.p.z + r.t.z * 5);
      if (!smooth.init) { camera.position.copy(cpos); smooth.look = look.clone(); smooth.init = true; }
      var q = 1 - Math.exp(-dt * 5); camera.position.lerp(cpos, q); smooth.look.lerp(look, q); camera.lookAt(smooth.look);
      scene.fog.near = 60; scene.fog.far = 340; for (var j = 0; j < pins.length; j++) { pins[j].scale.setScalar(0.62); pins[j].position.y = stopPos[j].y + 0.2; }
      if (sun.castShadow) aimSun(r.p.x + r.t.x * 14, r.p.y, r.p.z + r.t.z * 14, 40); hub.sx = 1e9;
    }
    sky.position.copy(camera.position); renderer.render(scene, camera); meter(); return true;
  };

  /* ---------- hub interaction: drag pans inside bounds, wheel/pinch dollies, pins are clickable ---------- */
  var ray = new T.Raycaster(), ndc = new T.Vector2();
  function pick(e) { var r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); var h = ray.intersectObjects(hits, false); return h.length ? h[0].object.userData.step : -1; }
  function bindHub() {
    var down = null, moved = 0, pts = {}, pinch = 0, hov = -1;
    canvas.addEventListener('pointerdown', function (e) { if (W.mode !== 'hub') return; pts[e.pointerId] = e; down = { x: e.clientX, y: e.clientY }; moved = 0; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} canvas.classList.add('is-drag'); });
    canvas.addEventListener('pointermove', function (e) {
      if (W.mode !== 'hub') return;
      if (!down) { var s = pick(e); canvas.style.cursor = s >= 0 ? 'pointer' : 'grab'; if (s !== hov) { hov = s; W.onHover && W.onHover(s); } return; }
      pts[e.pointerId] = e; var ids = Object.keys(pts);
      if (ids.length === 2) { var a = pts[ids[0]], b = pts[ids[1]], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) W.zoom(pinch / d); pinch = d; moved = 99; return; }
      var dx = e.clientX - down.x, dy = e.clientY - down.y; moved += Math.abs(dx) + Math.abs(dy); down.x = e.clientX; down.y = e.clientY;
      var sc = hub.dist / window.innerHeight * 0.95; hub.ttx -= dx * sc; hub.ttz -= dy * sc * 1.35; clampHub(); if (hov >= 0) { hov = -1; W.onHover && W.onHover(-1); }
    });
    function up(e) { if (W.mode !== 'hub') return; delete pts[e.pointerId]; pinch = 0; canvas.classList.remove('is-drag'); if (down && moved < 6) { var s = pick(e); if (s >= 0 && W.onPin) W.onPin(s); } down = null; }
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', function (e) { delete pts[e.pointerId]; down = null; pinch = 0; });
    canvas.addEventListener('pointerleave', function () { if (hov >= 0) { hov = -1; W.onHover && W.onHover(-1); } });
    window.addEventListener('wheel', function (e) { if (W.mode !== 'hub' || !W.hubWheel || !W.hubWheel(e)) return; e.preventDefault(); W.zoom(e.deltaY > 0 ? 0.88 : 1.13); }, { passive: false });
  }
  /* small picture of the map itself (for the EXPLORE IN 3D thumbnail) */
  W.hubShot = function (w) {
    var pr = renderer.getPixelRatio(), m = W.mode, a = W.active, url = '', h = Math.round(w * 0.62);
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = 38; camera.updateProjectionMatrix();
    showRoad(false); car.scale.setScalar(2.6);
    camera.position.set(1, 100, 2 + 100); camera.lookAt(1, 0, 2); sky.position.copy(camera.position); scene.fog.near = 130; scene.fog.far = 440; if (sun.castShadow) aimSun(1, 0, -6, 120);
    renderer.render(scene, camera); try { url = canvas.toDataURL('image/jpeg', 0.82); } catch (e) {}
    if (m === 'drive') { showRoad(true); car.scale.setScalar(1); }
    W.mode = m; W.active = a; hub.sx = 1e9; renderer.setPixelRatio(pr); W.resize(); return url;
  };
  W.hubState = hub; W.hubLimits = function () { return limits(hub.tdist); };
  W.projectStop = function (i) { var v = hits[i].position.clone(); v.project(camera); return { x: (v.x + 1) / 2 * window.innerWidth, y: (1 - v.y) / 2 * window.innerHeight }; };
  /* fraction of the screen width the vehicle covers right now (for QA) */
  W.carFrac = function () { var m = 0, M = 0, f = true, s = car.scale.x, q = new T.Vector3(); [[-1.5, 0.7], [1.5, 0.7], [-1.5, -0.7], [1.5, -0.7]].forEach(function (c) { q.set(c[0] * s, 0.9 * s, c[1] * s).applyAxisAngle(new T.Vector3(0, 1, 0), car.rotation.y).add(car.position).project(camera); if (f) { m = M = q.x; f = false; } m = Math.min(m, q.x); M = Math.max(M, q.x); }); return (M - m) / 2; };
  /* QA: one frame of the live scene at a given mode, forced through the renderer */
  W.info = function () { return { tris: renderer.info.render.triangles, calls: renderer.info.render.calls, q: W.q }; };
})();
