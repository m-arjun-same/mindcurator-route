/* Mind Curator Studio — 3D diorama (own procedural code, three.js). No model files, no textures from disk. */
(function () {
  var T = window.THREE, MC = window.MC = window.MC || {};
  var W = MC.World = { ready: false, mode: 'off', active: false, vehicle: 'van', driveSeg: 0, driveT: 0 };
  var renderer, scene, camera, canvas, curve, stopsU = [], stopPos = [], pins = [], labels = [], vehicles = {}, car, clock = 0;
  var hub = { tx: 0, tz: 4, dist: 118, ttx: 0, ttz: 4, tdist: 118 };
  var COL = { cream: 0xF5EEDC, teal: 0x0F4C4A, deep: 0x0B3D3A, yellow: 0xFFC72C, red: 0xD43D2A, gold: 0xC9A227, brown: 0x2B2118 };

  /* ---------- helpers ---------- */
  function rnd(seed) { var s = seed; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  function noise(x, z) {
    return Math.sin(x * 0.11) * Math.cos(z * 0.13) * 1.6 + Math.sin(x * 0.047 + 1.7) * Math.sin(z * 0.06 + 0.4) * 2.6 + Math.sin((x + z) * 0.23) * 0.5;
  }
  var routeSamples = [];
  function distToRoute(x, z) {
    var best = 1e9;
    for (var i = 0; i < routeSamples.length; i++) { var p = routeSamples[i], dx = p.x - x, dz = p.z - z, d = dx * dx + dz * dz; if (d < best) best = d; }
    return Math.sqrt(best);
  }
  var HW = 78, HD = 40;
  function height(x, z) {
    var edge = Math.min(HW - Math.abs(x), HD - Math.abs(z));
    var wob = Math.sin(x * 0.21) * 2.2 + Math.cos(z * 0.33) * 1.8;
    var land = Math.max(0, Math.min(1, (edge + wob - 3) / 7));
    var d = distToRoute(x, z), flat = Math.max(0, Math.min(1, (d - 1.5) / 9));
    var h = (noise(x, z) + 2.2) * flat * 1.0 + 0.6;
    return h * land - (1 - land) * 2.4;
  }
  function mat(c, o) { return new T.MeshLambertMaterial(Object.assign({ color: c, flatShading: true }, o || {})); }
  function box(w, h, d, c) { var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat(c)); m.position.y = h / 2; return m; }
  function label(text, sub) {
    var c = document.createElement('canvas'); c.width = 512; c.height = 160; var g = c.getContext('2d');
    g.fillStyle = '#F5EEDC'; rr(g, 4, 4, 504, 152, 26); g.fill(); g.lineWidth = 8; g.strokeStyle = '#2B2118'; g.stroke();
    g.fillStyle = '#2B2118'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '400 30px "DM Sans", Arial, sans-serif'; g.fillText(sub, 256, 44);
    g.font = '400 70px Anton, Impact, "Arial Narrow", sans-serif'; g.fillText(text.toUpperCase(), 256, 104, 470);
    var tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
    var s = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false })); s.scale.set(5.4, 1.7, 1); s.renderOrder = 5; labels.push(s); return s;
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function starShape() {
    var s = new T.Shape();
    for (var i = 0; i < 10; i++) { var a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 0.48 : 1.1; if (i) s.lineTo(Math.cos(a) * r, -Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, -Math.sin(a) * r); }
    return s;
  }

  /* ---------- vehicles (code-built) ---------- */
  function wheel(x, z) { var w = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 0.26, 10), mat(0x1c1a17)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.34, z); return w; }
  function wheels(g, fx, bx, z) { [[fx, z], [fx, -z], [bx, z], [bx, -z]].forEach(function (p) { g.add(wheel(p[0], p[1])); }); }
  function lamp(g, x, z) { var l = new T.Mesh(new T.BoxGeometry(0.08, 0.18, 0.26), new T.MeshBasicMaterial({ color: 0xFFF3B0 })); l.position.set(x, 0.72, z); g.add(l); }
  function buildVan() {
    var g = new T.Group(), b = box(2.9, 1.25, 1.35, COL.yellow); b.position.y = 0.34 + 0.63; g.add(b);
    var top = box(2.5, 0.42, 1.25, COL.cream); top.position.set(-0.1, 1.6 + 0.21, 0); g.add(top);
    var win = box(0.06, 0.5, 1.1, 0x23464a); win.position.set(1.46, 1.3, 0); g.add(win);
    var s1 = box(1.6, 0.4, 0.04, 0x23464a); s1.position.set(0.2, 1.3, 0.69); g.add(s1); var s2 = s1.clone(); s2.position.z = -0.69; g.add(s2);
    var stripe = box(2.92, 0.14, 1.37, COL.cream); stripe.position.y = 0.92; g.add(stripe);
    wheels(g, 0.95, -0.95, 0.62); lamp(g, 1.47, 0.45); lamp(g, 1.47, -0.45); return g;
  }
  function buildSUV() {
    var g = new T.Group(), b = box(3.0, 0.8, 1.45, COL.yellow); b.position.y = 0.42 + 0.4; g.add(b);
    var cab = box(1.9, 0.7, 1.3, COL.yellow); cab.position.set(-0.3, 1.22 + 0.35, 0); g.add(cab);
    var win = box(1.92, 0.42, 1.32, 0x23464a); win.position.set(-0.3, 1.36 + 0.21, 0); g.add(win);
    var roof = box(1.7, 0.1, 1.2, COL.brown); roof.position.set(-0.3, 1.95, 0); g.add(roof);
    var bar = box(0.12, 0.5, 1.5, 0x1c1a17); bar.position.set(1.56, 0.7, 0); g.add(bar);
    wheels(g, 1.0, -1.0, 0.68); g.children.forEach(function (c) { if (c.geometry.type === 'CylinderGeometry') c.scale.set(1.25, 1, 1.25), c.position.y = 0.42; });
    lamp(g, 1.52, 0.5); lamp(g, 1.52, -0.5); return g;
  }
  function buildConv() {
    var g = new T.Group(), b = box(3.3, 0.55, 1.4, COL.yellow); b.position.y = 0.3 + 0.27; g.add(b);
    var hood = box(1.1, 0.16, 1.3, COL.yellow); hood.position.set(1.0, 0.85 + 0.08, 0); g.add(hood);
    var tail = box(0.9, 0.16, 1.3, COL.yellow); tail.position.set(-1.15, 0.85 + 0.08, 0); g.add(tail);
    var seat = box(1.1, 0.3, 1.1, COL.red); seat.position.set(-0.15, 0.82 + 0.15, 0); g.add(seat);
    var ws = box(0.06, 0.42, 1.2, 0x23464a); ws.position.set(0.48, 0.9 + 0.21, 0); ws.rotation.z = 0.35; g.add(ws);
    wheels(g, 1.05, -1.05, 0.64); lamp(g, 1.66, 0.45); lamp(g, 1.66, -0.45); return g;
  }

  /* ---------- stop landmarks: one small code-built scene per step ---------- */
  function landmark(i) {
    var g = new T.Group(), c = [0x2F7F7A, 0xE39A3B, 0xB8553A, 0x3C6E9E, 0x7FA35B, 0xD9B44A, 0x8B5E83, 0x4E8F8B][i];
    if (i === 0) { g.add(pos(box(3, 2.2, 3, COL.cream), -3, 0)); var r = new T.Mesh(new T.ConeGeometry(2.6, 1.6, 4), mat(c)); r.position.set(-3, 3, 0); r.rotation.y = Math.PI / 4; g.add(r); g.add(pos(box(0.8, 1.2, 0.2, COL.brown), -3, 1.52)); g.add(pos(box(1.6, 1.4, 1.6, c), 0.2, -2.2)); }
    if (i === 1) { g.add(pos(box(4, 0.4, 3, COL.brown), -3, 0)); var scr = box(3.4, 2.4, 0.25, COL.cream); scr.position.set(-3, 1.9, -0.8); g.add(scr); var p = box(2.8, 1.8, 0.1, c); p.position.set(-3, 1.9, -0.64); g.add(p); g.add(pos(box(0.4, 0.9, 0.4, COL.brown), -3, -0.8)); }
    if (i === 2) { var t = box(3.4, 0.5, 2.4, COL.brown); t.position.set(-3, 1.2, 0); g.add(t); [[-4.4, 1], [-1.6, 1], [-4.4, -1], [-1.6, -1]].forEach(function (q) { g.add(pos(box(0.3, 1.2, 0.3, COL.brown), q[0], q[1])); }); var pa = box(1.4, 0.08, 1.8, COL.cream); pa.position.set(-3.3, 1.5, 0); g.add(pa); var pe = box(0.14, 0.14, 1.2, COL.red); pe.position.set(-2.2, 1.56, 0.1); pe.rotation.y = 0.5; g.add(pe); }
    if (i === 3) { var ph = box(1.5, 3.2, 0.3, COL.brown); ph.position.set(-4.2, 1.6, 0); g.add(ph); var ps = box(1.2, 2.6, 0.1, c); ps.position.set(-4.2, 1.7, 0.18); g.add(ps); var tb = box(2.6, 2.0, 0.3, COL.brown); tb.position.set(-2, 1.0, -0.6); g.add(tb); var ts = box(2.3, 1.7, 0.1, COL.cream); ts.position.set(-2, 1.05, -0.42); g.add(ts); var cr = box(0.3, 4.5, 0.3, COL.yellow); cr.position.set(-6, 2.25, -1.5); g.add(cr); var arm = box(3, 0.25, 0.25, COL.yellow); arm.position.set(-4.8, 4.4, -1.5); g.add(arm); }
    if (i === 4) { var ring = new T.Mesh(new T.TorusGeometry(1.7, 0.36, 6, 14), mat(c)); ring.position.set(-3.2, 2.6, 0); g.add(ring); var k1 = box(0.4, 1.3, 0.4, COL.cream); k1.position.set(-3.7, 2.3, 0); k1.rotation.z = 0.7; g.add(k1); var k2 = box(0.4, 2.2, 0.4, COL.cream); k2.position.set(-2.8, 2.7, 0); k2.rotation.z = -0.7; g.add(k2); g.add(pos(box(0.5, 0.9, 0.5, COL.brown), -3.2, 0)); }
    if (i === 5) { var body = new T.Mesh(new T.CylinderGeometry(0.8, 0.8, 3, 8), mat(COL.cream)); body.position.set(-3.4, 2.4, 0); g.add(body); var nose = new T.Mesh(new T.ConeGeometry(0.8, 1.4, 8), mat(COL.red)); nose.position.set(-3.4, 4.6, 0); g.add(nose); [0, 1, 2].forEach(function (k) { var f = box(0.2, 1.1, 0.9, COL.red); var a = k / 3 * Math.PI * 2; f.position.set(-3.4 + Math.cos(a) * 0.9, 1.2, Math.sin(a) * 0.9); f.rotation.y = -a; g.add(f); }); g.add(pos(box(3, 0.5, 3, COL.brown), -3.4, 0)); }
    if (i === 6) { var kr = new T.Mesh(new T.TorusGeometry(1.0, 0.3, 6, 12), mat(COL.gold)); kr.position.set(-4.4, 2.2, 0); g.add(kr); var ks = box(3, 0.4, 0.4, COL.gold); ks.position.set(-2.2, 2.2, 0); g.add(ks); var kt = box(0.4, 0.8, 0.4, COL.gold); kt.position.set(-1.1, 1.7, 0); g.add(kt); var kt2 = kt.clone(); kt2.position.x = -1.9; g.add(kt2); g.add(pos(box(0.4, 1.4, 0.4, COL.brown), -3, 0)); }
    if (i === 7) { g.add(pos(box(3.2, 2, 2.6, COL.cream), -3.2, 0)); var aw = box(3.6, 0.3, 1.4, c); aw.position.set(-3.2, 2.1, 1.6); aw.rotation.x = 0.3; g.add(aw); var cx = box(0.5, 1.6, 0.3, COL.red); cx.position.set(-3.2, 3.3, 0); g.add(cx); var cy = box(1.6, 0.5, 0.3, COL.red); cy.position.set(-3.2, 3.3, 0); g.add(cy); }
    return g;
  }
  function pos(m, x, z) { m.position.x = x; m.position.z = z; return m; }

  /* ---------- build ---------- */
  W.build = function (cv, onStage) {
    var t0 = performance.now();
    canvas = cv;
    renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.outputColorSpace = T.SRGBColorSpace;
    scene = new T.Scene(); scene.background = new T.Color(0x9CCFD0); scene.fog = new T.Fog(0x9CCFD0, 150, 420);
    camera = new T.PerspectiveCamera(38, 1, 0.5, 700);
    scene.add(new T.HemisphereLight(0xffffff, 0x6a5a40, 1.15));
    var sun = new T.DirectionalLight(0xfff1d6, 1.9); sun.position.set(-40, 60, 30); scene.add(sun);

    // route through 8 stops + a finish point
    var pts = [[-64, 12], [-48, -8], [-31, 9], [-14, -10], [3, 8], [20, -9], [37, 10], [53, -6], [66, 9]];
    var ctrl = [];
    pts.forEach(function (p, i) { ctrl.push(new T.Vector3(p[0], 0, p[1])); if (i < pts.length - 1) { var n = pts[i + 1]; ctrl.push(new T.Vector3((p[0] + n[0]) / 2 + (i % 2 ? 2.5 : -2.5), 0, (p[1] + n[1]) / 2 + (i % 2 ? -3 : 3))); } });
    var flat = new T.CatmullRomCurve3(ctrl, false, 'catmullrom', 0.5);
    routeSamples = flat.getSpacedPoints(260);
    curve = new T.CatmullRomCurve3(routeSamples.filter(function (_, i) { return i % 2 === 0; }).map(function (p) { return new T.Vector3(p.x, 0, p.z); }), false, 'catmullrom', 0.5);
    var lens = curve.getLengths(400), total = lens[400];
    pts.forEach(function (p) { // nearest u for each stop
      var best = 0, bd = 1e9; for (var k = 0; k <= 400; k++) { var q = curve.getPointAt(k / 400), d = (q.x - p[0]) * (q.x - p[0]) + (q.z - p[1]) * (q.z - p[1]); if (d < bd) { bd = d; best = k / 400; } }
      stopsU.push(best);
    });
    W.totalLength = total;
    onStage && onStage();

    // terrain
    var geo = new T.PlaneGeometry(HW * 2, HD * 2, 96, 50); geo.rotateX(-Math.PI / 2);
    var pa = geo.attributes.position, cols = new Float32Array(pa.count * 3), cA = new T.Color(), cB = new T.Color(), r0 = rnd(7);
    for (var i = 0; i < pa.count; i++) {
      var x = pa.getX(i), z = pa.getZ(i), h = height(x, z); pa.setY(i, h);
      var k = (x + HW) / (HW * 2);
      cA.set(0x6FA35A).lerp(cB.set(0xD9B36A), Math.max(0, Math.min(1, (k - 0.35) * 2))).lerp(cB.set(0xC7774A), Math.max(0, Math.min(1, (k - 0.72) * 3)));
      if (h < 0.15) cA.set(0xE6D3A1); if (h > 3.4) cA.lerp(cB.set(0xF5EEDC), 0.35);
      var j = 0.92 + r0() * 0.16; cols[i * 3] = cA.r * j; cols[i * 3 + 1] = cA.g * j; cols[i * 3 + 2] = cA.b * j;
    }
    geo.setAttribute('color', new T.BufferAttribute(cols, 3)); var ng = geo.toNonIndexed(); ng.computeVertexNormals();
    scene.add(new T.Mesh(ng, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
    var water = new T.Mesh(new T.PlaneGeometry(600, 600), new T.MeshLambertMaterial({ color: 0x2F8F92 })); water.rotation.x = -Math.PI / 2; water.position.y = -0.35; scene.add(water);
    var base = new T.Mesh(new T.BoxGeometry(HW * 2 - 8, 3, HD * 2 - 8), mat(0x8A6A45)); base.position.y = -2.4; scene.add(base);
    onStage && onStage();

    // road + route line
    function ribbon(w, y, color) {
      var n = 320, v = [], idx = [];
      for (var s = 0; s <= n; s++) { var p = curve.getPointAt(s / n), t = curve.getTangentAt(s / n), nx = -t.z, nz = t.x, hh = height(p.x, p.z) + y; v.push(p.x + nx * w, hh, p.z + nz * w, p.x - nx * w, hh, p.z - nz * w); if (s < n) { var a = s * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals();
      return new T.Mesh(g, new T.MeshBasicMaterial({ color: color, side: T.DoubleSide }));
    }
    scene.add(ribbon(1.5, 0.1, 0x3a3630)); scene.add(ribbon(0.28, 0.16, COL.red));
    onStage && onStage();

    // trees + rocks (instanced)
    var r1 = rnd(31), dummy = new T.Object3D(), trees = [], rocks = [];
    for (var n = 0; n < 900 && trees.length < 420; n++) { var tx = (r1() * 2 - 1) * (HW - 6), tz = (r1() * 2 - 1) * (HD - 6), th = height(tx, tz), d = distToRoute(tx, tz); if (th > 0.5 && d > 3.2) { if (tx < 12 || r1() < 0.25) trees.push([tx, th, tz, 0.7 + r1() * 0.9]); else if (r1() < 0.5) rocks.push([tx, th, tz, 0.5 + r1() * 1.2]); } }
    var trunk = new T.InstancedMesh(new T.CylinderGeometry(0.12, 0.16, 0.7, 5), mat(0x5a4028), trees.length);
    var crown = new T.InstancedMesh(new T.ConeGeometry(0.75, 1.9, 6), mat(0x2F6B4F), trees.length);
    trees.forEach(function (t, i2) { dummy.position.set(t[0], t[1] + 0.35 * t[3], t[2]); dummy.scale.setScalar(t[3]); dummy.rotation.set(0, i2, 0); dummy.updateMatrix(); trunk.setMatrixAt(i2, dummy.matrix); dummy.position.y = t[1] + 1.5 * t[3]; dummy.updateMatrix(); crown.setMatrixAt(i2, dummy.matrix); });
    scene.add(trunk, crown);
    var rock = new T.InstancedMesh(new T.DodecahedronGeometry(0.9, 0), mat(0xB0694A), rocks.length);
    rocks.forEach(function (t, i3) { dummy.position.set(t[0], t[1] + 0.3, t[2]); dummy.scale.set(t[3], t[3] * (0.8 + (i3 % 3) * 0.5), t[3]); dummy.rotation.set(i3, i3 * 2, 0); dummy.updateMatrix(); rock.setMatrixAt(i3, dummy.matrix); });
    scene.add(rock);
    onStage && onStage();

    // stops: landmark, sign, pin
    var star = new T.ExtrudeGeometry(starShape(), { depth: 0.3, bevelEnabled: false });
    for (var s = 0; s < 8; s++) {
      var p = curve.getPointAt(stopsU[s]), t = curve.getTangentAt(stopsU[s]), nx = -t.z, nz = t.x, y = height(p.x, p.z);
      stopPos.push(new T.Vector3(p.x, y, p.z));
      var lm = landmark(s); lm.position.set(p.x + nx * 2.2, height(p.x + nx * 5, p.z + nz * 5), p.z + nz * 2.2); lm.rotation.y = Math.atan2(nx, nz) + Math.PI / 2 + Math.PI; scene.add(lm);
      var sg = label(MC.STEPS[s].name, 'STEP ' + (s + 1) + ' OF 8'); sg.position.set(p.x - nx * 4, y + 3.4, p.z - nz * 4); scene.add(sg);
      var post = box(0.18, 2.4, 0.18, COL.brown); post.position.set(p.x - nx * 4, y + 1.2, p.z - nz * 4); scene.add(post);
      var pin = new T.Mesh(star, new T.MeshBasicMaterial({ color: COL.yellow })); pin.position.set(p.x, y + 6.4, p.z); pin.userData.step = s; pin.scale.setScalar(1.25); scene.add(pin); pins.push(pin);
      var stem = box(0.1, 4.6, 0.1, COL.brown); stem.position.set(p.x, y + 2.9, p.z); scene.add(stem);
      var hit = new T.Mesh(new T.SphereGeometry(3.2, 8, 6), new T.MeshBasicMaterial({ visible: false })); hit.position.copy(pin.position); hit.userData.step = s; scene.add(hit); pins.push(hit);
    }
    // finish flag
    var fp = curve.getPointAt(stopsU[8]), fy = height(fp.x, fp.z); var pole = box(0.16, 5, 0.16, COL.brown); pole.position.set(fp.x + 2, fy + 2.5, fp.z); scene.add(pole);
    var flag = box(2.2, 1.3, 0.08, COL.red); flag.position.set(fp.x + 3.1, fy + 4.3, fp.z); scene.add(flag);
    onStage && onStage();

    vehicles.van = buildVan(); vehicles.suv = buildSUV(); vehicles.convertible = buildConv();
    car = new T.Group(); Object.keys(vehicles).forEach(function (k) { vehicles[k].visible = k === W.vehicle; car.add(vehicles[k]); }); car.scale.setScalar(0.9); scene.add(car);
    W.placeCar(stopsU[0]);
    W.resize(); window.addEventListener('resize', W.resize);
    bindHub();
    W.ready = true; W.buildMs = Math.round(performance.now() - t0);
    onStage && onStage();
  };

  W.resize = function () {
    if (!renderer) return; var w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 52 : 38; camera.updateProjectionMatrix(); W.dirty = true;
  };
  W.setVehicle = function (k) { if (!vehicles[k]) return; W.vehicle = k; Object.keys(vehicles).forEach(function (n) { vehicles[n].visible = n === k; }); W.dirty = true; };
  W.placeCar = function (u) {
    u = Math.max(0, Math.min(1, u)); var p = curve.getPointAt(u), t = curve.getTangentAt(u);
    car.position.set(p.x, height(p.x, p.z) + 0.16, p.z); car.rotation.y = Math.atan2(-t.z, t.x); W.carU = u; return { p: car.position, t: t };
  };
  W.stopU = function (i) { return stopsU[i]; };

  /* snapshot of a stop, used as that step's hero picture (our own render, not a photo) */
  W.snapshot = function (i, w, h) {
    labels.forEach(function (l) { l.visible = false; }); pins.forEach(function (p) { p.visible = false; });
    var pw = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = 34; camera.updateProjectionMatrix();
    var u = stopsU[i], r = W.placeCar(Math.min(1, u + 0.012)), s = stopPos[Math.min(i, 7)], t = curve.getTangentAt(u);
    camera.position.set(s.x + t.x * 17 + (-t.z) * -12, s.y + 8, s.z + t.z * 17 + t.x * -12); camera.lookAt(s.x - t.z * 1.5, s.y + 1.6, s.z + t.x * 1.5);
    renderer.render(scene, camera); var url = '';
    try { url = canvas.toDataURL('image/jpeg', 0.82); } catch (e) { url = ''; }
    labels.forEach(function (l) { l.visible = true; }); pins.forEach(function (p, k) { p.visible = true; });
    renderer.setPixelRatio(pw); W.resize(); return url;
  };

  /* ---------- modes ---------- */
  W.setHub = function (focusStep) {
    W.mode = 'hub'; W.active = true; if (!hub.fitted) { hub.fitted = true; hub.dist = hub.tdist = W.fitDist(); if (window.innerWidth < window.innerHeight && focusStep == null) { hub.tx = hub.ttx = stopPos[0].x + 18; } }
    if (focusStep != null && stopPos[focusStep]) { hub.ttx = stopPos[focusStep].x; hub.ttz = stopPos[focusStep].z + 4; hub.tdist = 58; W.placeCar(stopsU[focusStep]); }
    W.dirty = true;
  };
  W.setDrive = function (seg) { W.mode = 'drive'; W.driveSeg = seg; W.dirty = true; };
  W.setActive = function (on) { W.active = on; W.dirty = true; };
  W.setProgress = function (t) { W.driveT = Math.max(0, Math.min(1, t)); W.dirty = true; };
  W.off = function () { W.mode = 'off'; W.active = false; };

  var look = new T.Vector3(), cpos = new T.Vector3(), smooth = { init: false };
  W.frame = function (dt) {
    if (!W.ready || !W.active || W.mode === 'off') return false;
    clock += dt;
    if (W.mode === 'hub') {
      var k = 1 - Math.exp(-dt * 6); hub.tx += (hub.ttx - hub.tx) * k; hub.tz += (hub.ttz - hub.tz) * k; hub.dist += (hub.tdist - hub.dist) * k;
      var port = window.innerWidth < window.innerHeight, dd = hub.dist * (port ? 1.25 : 1);
      camera.position.set(hub.tx, dd * 0.78, hub.tz + dd * 0.66); camera.lookAt(hub.tx, 0, hub.tz);
      car.position.y += Math.sin(clock * 9) * 0.004;
      for (var i = 0; i < pins.length; i += 2) { pins[i].rotation.y = clock * 1.2 + i; pins[i].position.y = stopPos[i / 2].y + 6.4 + Math.sin(clock * 2 + i) * 0.25; }
      smooth.init = false; setLabelScale(Math.max(1, Math.min(3.4, dd / 52)));
    } else {
      var a = stopsU[W.driveSeg], b = stopsU[W.driveSeg + 1], u = a + (b - a) * W.driveT, r = W.placeCar(u);
      car.position.y += Math.sin(clock * 14) * 0.018;
      cpos.set(r.p.x - r.t.x * 15 + (-r.t.z) * 3, r.p.y + 7.2, r.p.z - r.t.z * 15 + r.t.x * 3); look.set(r.p.x + r.t.x * 7, r.p.y + 1, r.p.z + r.t.z * 7); setLabelScale(1);
      if (!smooth.init) { camera.position.copy(cpos); smooth.look = look.clone(); smooth.init = true; }
      var q = 1 - Math.exp(-dt * 5); camera.position.lerp(cpos, q); smooth.look.lerp(look, q); camera.lookAt(smooth.look);
      for (var j = 0; j < pins.length; j += 2) pins[j].rotation.y = clock * 1.2 + j;
    }
    renderer.render(scene, camera); return true;
  };

  var lblS = 0; function setLabelScale(k) { if (Math.abs(k - lblS) < 0.01) return; lblS = k; labels.forEach(function (l) { l.scale.set(5.4 * k, 1.7 * k, 1); }); }
  W.fitDist = function () { var a = window.innerWidth / window.innerHeight, port = a < 1, t = Math.tan((port ? 52 : 38) * Math.PI / 360); var d = 84 / (1.02 * t * a) / (port ? 1.25 : 1); return Math.max(90, Math.min(port ? 150 : 210, d)); };
  /* ---------- hub interaction: drag to pan, wheel/pinch to zoom, click a pin ---------- */
  var ray = new T.Raycaster(), ndc = new T.Vector2();
  function pick(e) { var r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); var h = ray.intersectObjects(pins, false); return h.length ? h[0].object.userData.step : -1; }
  function bindHub() {
    var down = null, moved = 0, pts = {}, pinch = 0;
    canvas.addEventListener('pointerdown', function (e) { if (W.mode !== 'hub') return; pts[e.pointerId] = e; down = { x: e.clientX, y: e.clientY }; moved = 0; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} canvas.classList.add('is-drag'); });
    canvas.addEventListener('pointermove', function (e) {
      if (W.mode !== 'hub') return;
      if (!down) { canvas.style.cursor = pick(e) >= 0 ? 'pointer' : 'grab'; return; }
      pts[e.pointerId] = e; var ids = Object.keys(pts);
      if (ids.length === 2) { var a = pts[ids[0]], b = pts[ids[1]], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) hub.tdist = clampD(hub.tdist * pinch / d); pinch = d; moved = 99; return; }
      var dx = e.clientX - down.x, dy = e.clientY - down.y; moved += Math.abs(dx) + Math.abs(dy); down.x = e.clientX; down.y = e.clientY;
      var s = hub.dist / window.innerHeight * 1.1; hub.ttx = Math.max(-HW, Math.min(HW, hub.ttx - dx * s)); hub.ttz = Math.max(-HD, Math.min(HD, hub.ttz - dy * s * 1.3));
    });
    function up(e) { if (W.mode !== 'hub') return; delete pts[e.pointerId]; pinch = 0; canvas.classList.remove('is-drag'); if (down && moved < 6) { var s = pick(e); if (s >= 0 && W.onPin) W.onPin(s); } down = null; }
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', function (e) { delete pts[e.pointerId]; down = null; pinch = 0; });
    canvas.addEventListener('wheel', function (e) { if (W.mode !== 'hub') return; e.preventDefault(); hub.tdist = clampD(hub.tdist * (e.deltaY > 0 ? 1.1 : 0.9)); }, { passive: false });
  }
  function clampD(d) { return Math.max(30, Math.min(Math.max(150, W.fitDist() * 1.15), d)); }
  W.hubState = hub;
  W.projectStop = function (i) { var v = stopPos[i].clone(); v.y += 6.4; v.project(camera); return { x: (v.x + 1) / 2 * window.innerWidth, y: (1 - v.y) / 2 * window.innerHeight }; };
})();
