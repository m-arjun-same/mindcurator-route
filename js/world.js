/* Mind Curator Studio — 3D world (own procedural code, three.js). No model files, no textures from disk.
   Two places live in one scene: the MAP (hub + drive) at ground level, and a straight-road SET high above it
   that is only used to render our own still pictures (gate, step heroes, teasers, menu, cards, vehicles). */
(function () {
  var T = window.THREE, MC = window.MC = window.MC || {};
  var W = MC.World = { ready: false, mode: 'off', active: false, vehicle: 'van', driveSeg: 0, driveT: 0, carY: 0 };
  var renderer, scene, oscene, camera, canvas, curve, stopsU = [], stopPos = [], pins = [], hits = [], vehicles = {}, car, shadow, clock = 0;
  var roadMesh, dashMesh, lineMesh, decalsA = [], decalsB = [], set, SP = {}, lmCache = [], creamMat;
  var hub = { tx: 0, tz: 0, dist: 120, ttx: 0, ttz: 0, tdist: 120 };
  var COL = { cream: 0xF5EEDC, teal: 0x0F4C4A, yellow: 0xFFC72C, red: 0xD43D2A, gold: 0xE0A91B, brown: 0x2B2118 };
  var SKY = 0x8FC6DC, SEA = 0x2C82AE, SETY = 300;

  /* ---------- helpers ---------- */
  function rnd(seed) { var s = seed; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  function c01(v) { return Math.max(0, Math.min(1, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function noise(x, z) { return Math.sin(x * 0.11) * Math.cos(z * 0.13) * 1.6 + Math.sin(x * 0.047 + 1.7) * Math.sin(z * 0.06 + 0.4) * 2.6 + Math.sin((x + z) * 0.23) * 0.5; }
  var routeSamples = [];
  function distToRoute(x, z) { var best = 1e9; for (var i = 0; i < routeSamples.length; i++) { var p = routeSamples[i], dx = p.x - x, dz = p.z - z, d = dx * dx + dz * dz; if (d < best) best = d; } return Math.sqrt(best); }
  var LX = 178, LZ = 116;
  function land(x, z) {
    var e = 1 - Math.pow(x / LX, 2) - Math.pow(z / LZ, 2) + Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.06) * 0.2 + Math.sin((x - z) * 0.11) * 0.06;
    var l1 = Math.hypot((x + 98) / 27, (z + 56) / 15) - 1, l2 = Math.hypot((x - 92) / 24, (z - 60) / 14) - 1, l3 = Math.hypot((x - 8) / 17, (z + 66) / 10) - 1, l4 = Math.hypot((x + 20) / 20, (z - 70) / 11) - 1;
    e = Math.min(e, l1 * 0.5, l2 * 0.5, l3 * 0.5, l4 * 0.5); return c01(e / 0.13);
  }
  function height(x, z) {
    var m = land(x, z), d = distToRoute(x, z), flat = c01((d - 3.2) / 9);
    var ridge = Math.max(0, Math.sin(x * 0.052 + z * 0.021) * Math.cos(z * 0.071 + 0.6)) * 6.5 * c01((d - 16) / 22);
    return ((noise(x, z) + 2.4) * flat + 0.6 + ridge) * m - (1 - m) * 2.2;
  }
  function mat(c, o) { return new T.MeshLambertMaterial(Object.assign({ color: c, flatShading: true }, o || {})); }
  function box(w, h, d, c) { var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat(c)); m.position.y = h / 2; return m; }
  function pos(m, x, z) { m.position.x = x; m.position.z = z; return m; }
  function starShape() { var s = new T.Shape(); for (var i = 0; i < 10; i++) { var a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 0.44 : 1; if (i) s.lineTo(Math.cos(a) * r, -Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, -Math.sin(a) * r); } return s; }

  /* ---------- vehicles (code-built) ---------- */
  function wheel(x, z) { var w = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 0.26, 12), mat(0x1c1a17)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.34, z); return w; }
  function wheels(g, fx, bx, z) { [[fx, z], [fx, -z], [bx, z], [bx, -z]].forEach(function (p) { g.add(wheel(p[0], p[1])); }); }
  function lamp(g, x, z, c) { var l = new T.Mesh(new T.BoxGeometry(0.08, 0.18, 0.26), new T.MeshBasicMaterial({ color: c || 0xFFF3B0 })); l.position.set(x, 0.72, z); g.add(l); }
  function buildVan() {
    var g = new T.Group(), b = box(2.9, 1.25, 1.35, COL.yellow); b.position.y = 0.34 + 0.63; g.add(b);
    var top = box(2.5, 0.42, 1.25, COL.cream); top.position.set(-0.1, 1.6 + 0.21, 0); g.add(top);
    var win = box(0.06, 0.5, 1.1, 0x23464a); win.position.set(1.46, 1.3, 0); g.add(win);
    var rw = box(0.06, 0.42, 0.9, 0x23464a); rw.position.set(-1.46, 1.32, 0); g.add(rw);
    var s1 = box(1.6, 0.4, 0.04, 0x23464a); s1.position.set(0.2, 1.3, 0.69); g.add(s1); var s2 = s1.clone(); s2.position.z = -0.69; g.add(s2);
    var stripe = box(2.92, 0.14, 1.37, COL.cream); stripe.position.y = 0.92; g.add(stripe);
    var bump = box(0.1, 0.16, 1.4, 0x3a342d); bump.position.set(-1.5, 0.5, 0); g.add(bump);
    wheels(g, 0.95, -0.95, 0.62); lamp(g, 1.47, 0.45); lamp(g, 1.47, -0.45); lamp(g, -1.47, 0.5, 0xD43D2A); lamp(g, -1.47, -0.5, 0xD43D2A); return g;
  }
  function buildSUV() {
    var g = new T.Group(), b = box(3.0, 0.8, 1.45, COL.yellow); b.position.y = 0.42 + 0.4; g.add(b);
    var cab = box(1.9, 0.7, 1.3, COL.yellow); cab.position.set(-0.3, 1.22 + 0.35, 0); g.add(cab);
    var win = box(1.92, 0.42, 1.32, 0x23464a); win.position.set(-0.3, 1.36 + 0.21, 0); g.add(win);
    var roof = box(1.7, 0.1, 1.2, COL.brown); roof.position.set(-0.3, 1.95, 0); g.add(roof);
    var bar = box(0.12, 0.5, 1.5, 0x1c1a17); bar.position.set(1.56, 0.7, 0); g.add(bar);
    wheels(g, 1.0, -1.0, 0.68); g.children.forEach(function (c) { if (c.geometry.type === 'CylinderGeometry') { c.scale.set(1.25, 1, 1.25); c.position.y = 0.42; } });
    lamp(g, 1.52, 0.5); lamp(g, 1.52, -0.5); lamp(g, -1.52, 0.5, 0xD43D2A); lamp(g, -1.52, -0.5, 0xD43D2A); return g;
  }
  function buildConv() {
    var g = new T.Group(), b = box(3.3, 0.55, 1.4, COL.yellow); b.position.y = 0.3 + 0.27; g.add(b);
    var hood = box(1.1, 0.16, 1.3, COL.yellow); hood.position.set(1.0, 0.85 + 0.08, 0); g.add(hood);
    var tail = box(0.9, 0.16, 1.3, COL.yellow); tail.position.set(-1.15, 0.85 + 0.08, 0); g.add(tail);
    var seat = box(1.1, 0.3, 1.1, COL.red); seat.position.set(-0.15, 0.82 + 0.15, 0); g.add(seat);
    var ws = box(0.06, 0.42, 1.2, 0x23464a); ws.position.set(0.48, 0.9 + 0.21, 0); ws.rotation.z = 0.35; g.add(ws);
    wheels(g, 1.05, -1.05, 0.64); lamp(g, 1.66, 0.45); lamp(g, 1.66, -0.45); lamp(g, -1.66, 0.5, 0xD43D2A); lamp(g, -1.66, -0.5, 0xD43D2A); return g;
  }

  /* ---------- one small code-built landmark per step ---------- */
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

  /* ground lettering: a decal grid that follows the terrain */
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
    var m = new T.Mesh(geo, new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: T.DoubleSide, opacity: 0.94 })); m.renderOrder = 2; return m;
  }

  /* ---------- the straight-road SET (for our own still pictures) ---------- */
  var PAL = [
    { g: 0x7fae5f, s: 0xa9d8e6, f: 0x2f6b4f, h: 0x5f9a6a }, { g: 0x8fb564, s: 0xb5dfe6, f: 0x3b7a4f, h: 0x74a56a },
    { g: 0xb9b866, s: 0xc7e3df, f: 0x5a8048, h: 0x9aa862 }, { g: 0xd3b56b, s: 0xd9e5cf, f: 0x6f8044, h: 0xb9995c },
    { g: 0xd9a660, s: 0xf0dfb8, f: 0x7b7a3c, h: 0xc0834f }, { g: 0xd58f55, s: 0xf5cf9a, f: 0x8a6a3a, h: 0xb8663f },
    { g: 0xc77a4e, s: 0xf2b98a, f: 0x8e5a38, h: 0xa3523c }, { g: 0xb86b4d, s: 0xe8a98e, f: 0x7c4a3a, h: 0x8a4a44 }
  ];
  function buildSet() {
    set = new T.Group(); set.position.y = SETY; set.visible = false; scene.add(set);
    SP.ground = new T.Mesh(new T.PlaneGeometry(1400, 1400), new T.MeshLambertMaterial({ color: 0x7fae5f })); SP.ground.rotation.x = -Math.PI / 2; set.add(SP.ground);
    var road = new T.Mesh(new T.PlaneGeometry(7.4, 1400), new T.MeshLambertMaterial({ color: 0x4b453e })); road.rotation.x = -Math.PI / 2; road.position.y = 0.03; set.add(road);
    var edge = new T.MeshBasicMaterial({ color: 0xEDE4CC });
    [-3.3, 3.3].forEach(function (x) { var e = new T.Mesh(new T.PlaneGeometry(0.16, 1400), edge); e.rotation.x = -Math.PI / 2; e.position.set(x, 0.05, 0); set.add(e); });
    var dash = new T.InstancedMesh(new T.PlaneGeometry(0.22, 3.2), new T.MeshBasicMaterial({ color: COL.yellow }), 180), d = new T.Object3D();
    for (var i = 0; i < 180; i++) { d.position.set(0, 0.06, -630 + i * 7); d.rotation.set(-Math.PI / 2, 0, 0); d.updateMatrix(); dash.setMatrixAt(i, d.matrix); } set.add(dash);
    var r = rnd(91), n = 260, side, x, s; SP.fol = mat(0x2f6b4f); SP.hill = mat(0x5f9a6a);
    var trunk = new T.InstancedMesh(new T.CylinderGeometry(0.16, 0.22, 1.2, 5), mat(0x5a4028), n), crown = new T.InstancedMesh(new T.ConeGeometry(1.2, 3.2, 6), SP.fol, n), rock = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), SP.hill, 120);
    for (i = 0; i < n; i++) { side = r() < 0.5 ? -1 : 1; x = side * (9 + Math.pow(r(), 1.6) * 150); var z = (r() * 2 - 1) * 520; s = 0.7 + r() * 1.3; d.rotation.set(0, i, 0); d.scale.setScalar(s); d.position.set(x, 0.6 * s, z); d.updateMatrix(); trunk.setMatrixAt(i, d.matrix); d.position.y = 2.6 * s; d.updateMatrix(); crown.setMatrixAt(i, d.matrix); }
    for (i = 0; i < 120; i++) { side = r() < 0.5 ? -1 : 1; d.position.set(side * (7 + r() * 120), 0.3, (r() * 2 - 1) * 520); d.rotation.set(i, i * 2, 0); s = 0.5 + r() * 1.8; d.scale.set(s, s * (0.6 + r()), s); d.updateMatrix(); rock.setMatrixAt(i, d.matrix); }
    set.add(trunk, crown, rock);
    for (i = 0; i < 26; i++) { var a = i / 26 * Math.PI * 2 + r() * 0.2, rad = 300 + r() * 120, hh = 40 + r() * 70, m; if (Math.abs(Math.sin(a)) < 0.16) continue; m = new T.Mesh(i % 3 ? new T.ConeGeometry(60 + r() * 50, hh, 5) : new T.CylinderGeometry(40, 62, hh * 0.7, 6), SP.hill); m.position.set(Math.sin(a) * rad, hh * 0.3, Math.cos(a) * rad); m.rotation.y = i; set.add(m); }
    SP.slot = new T.Group(); SP.slot.position.set(-6.5, 0, -17); SP.slot.rotation.y = -Math.PI / 2 + 0.5; SP.slot.scale.setScalar(1.5); set.add(SP.slot);
  }
  function lm(i) { if (!lmCache[i]) lmCache[i] = landmark(i); return lmCache[i]; }
  var VIEW = {
    rear: { p: [0, 3.6, 19], l: [0, 2.6, -60], f: 38 }, front: { p: [2.6, 1.7, -10.5], l: [0, 1.5, 0], f: 40 },
    gate: { p: [-10, 7.5, 34], l: [1, 2.4, -60], f: 42 }, aerial: { p: [26, 74, 30], l: [0, 0, -14], f: 40 }, q: { p: [6.2, 3.2, -8], l: [0, 1.1, 0.4], f: 34 }
  };
  /* W.shot({view,pal,veh,lm,w,h}) → JPEG data URL of our own scene */
  W.shot = function (o) {
    var p = PAL[o.pal || 0], v = VIEW[o.view], pr = renderer.getPixelRatio(), keepV = W.vehicle, keepU = W.carU, url = '';
    renderer.setPixelRatio(1); renderer.setSize(o.w, o.h, false); camera.aspect = o.w / o.h; camera.fov = v.f; camera.updateProjectionMatrix();
    set.visible = true; SP.ground.material.color.set(p.g); SP.fol.color.set(p.f); SP.hill.color.set(p.h); scene.background.set(p.s); scene.fog.color.set(p.s); scene.fog.near = 70; scene.fog.far = 420;
    while (SP.slot.children.length) SP.slot.remove(SP.slot.children[0]); if (o.lm != null) SP.slot.add(lm(o.lm));
    if (o.veh) W.setVehicle(o.veh); car.scale.setScalar(1); car.position.set(0, SETY + 0.06, 0); car.rotation.y = Math.PI / 2;
    camera.position.set(v.p[0], SETY + v.p[1], v.p[2]); camera.lookAt(v.l[0], SETY + v.l[1], v.l[2]);
    renderer.render(scene, camera); try { url = canvas.toDataURL('image/jpeg', 0.86); } catch (e) { url = ''; }
    set.visible = false; W.setVehicle(keepV); scene.background.set(SKY); scene.fog.color.set(SKY); renderer.setPixelRatio(pr); W.placeCar(keepU); W.resize(); return url;
  };
  /* W.shotObj({kind:'veh'|'lm', id, w}) → transparent PNG of one object */
  W.shotObj = function (o) {
    var pr = renderer.getPixelRatio(), url = '', obj, keepV = W.vehicle, keepU = W.carU;
    renderer.setPixelRatio(1); renderer.setSize(o.w, o.w, false); camera.aspect = 1; camera.fov = 30; camera.updateProjectionMatrix(); renderer.setClearColor(0x000000, 0);
    if (o.kind === 'veh') { W.setVehicle(o.id); obj = car; car.scale.setScalar(1); car.position.set(0, 0, 0); car.rotation.y = -Math.PI / 2 + 0.7; shadow.visible = false; oscene.add(car); camera.position.set(0, 2.5, 8.4); camera.lookAt(0, 0.95, 0); oscene.overrideMaterial = null; }
    else { obj = lm(o.id); obj.position.set(3, -2.2, 0); obj.rotation.y = 0.6; oscene.add(obj); camera.position.set(0, 3, 15); camera.lookAt(0, 0.4, 0); oscene.overrideMaterial = creamMat; }
    renderer.render(oscene, camera); try { url = canvas.toDataURL('image/png'); } catch (e) { url = ''; }
    oscene.overrideMaterial = null; oscene.remove(obj);
    if (o.kind === 'veh') { scene.add(car); shadow.visible = true; W.setVehicle(keepV); W.placeCar(keepU); } else { obj.position.set(0, 0, 0); obj.rotation.y = 0; }
    renderer.setClearColor(0x000000, 1); renderer.setPixelRatio(pr); W.resize(); return url;
  };

  /* ---------- build ---------- */
  W.build = function (cv, onStage) {
    var t0 = performance.now(); canvas = cv;
    renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75)); renderer.outputColorSpace = T.SRGBColorSpace;
    scene = new T.Scene(); scene.background = new T.Color(SKY); scene.fog = new T.Fog(SKY, 150, 420);
    oscene = new T.Scene(); oscene.add(new T.HemisphereLight(0xffffff, 0x8a7a60, 1.25)); var os = new T.DirectionalLight(0xfff1d6, 1.8); os.position.set(-6, 9, 8); oscene.add(os); creamMat = mat(0xEFE6CF);
    camera = new T.PerspectiveCamera(38, 1, 0.5, 1400);
    scene.add(new T.HemisphereLight(0xffffff, 0x6a5a40, 1.15)); var sun = new T.DirectionalLight(0xfff1d6, 1.9); sun.position.set(-40, 60, 30); scene.add(sun);

    var pts = [[-64, 12], [-48, -8], [-31, 9], [-14, -10], [3, 8], [20, -9], [37, 10], [53, -6], [66, 9]], ctrl = [];
    pts.forEach(function (p, i) { ctrl.push(new T.Vector3(p[0], 0, p[1])); if (i < pts.length - 1) { var n = pts[i + 1]; ctrl.push(new T.Vector3((p[0] + n[0]) / 2 + (i % 2 ? 2.5 : -2.5), 0, (p[1] + n[1]) / 2 + (i % 2 ? -3 : 3))); } });
    var flat = new T.CatmullRomCurve3(ctrl, false, 'catmullrom', 0.5); routeSamples = flat.getSpacedPoints(260);
    curve = new T.CatmullRomCurve3(routeSamples.filter(function (_, i) { return i % 2 === 0; }).map(function (p) { return new T.Vector3(p.x, 0, p.z); }), false, 'catmullrom', 0.5);
    pts.forEach(function (p) { var best = 0, bd = 1e9; for (var k = 0; k <= 400; k++) { var q = curve.getPointAt(k / 400), d = (q.x - p[0]) * (q.x - p[0]) + (q.z - p[1]) * (q.z - p[1]); if (d < bd) { bd = d; best = k / 400; } } stopsU.push(best); });
    onStage && onStage();

    // terrain: land to the edges, sea beyond, lakes
    var geo = new T.PlaneGeometry(400, 270, 150, 100); geo.rotateX(-Math.PI / 2);
    var pa = geo.attributes.position, cols = new Float32Array(pa.count * 3), cA = new T.Color(), cB = new T.Color(), r0 = rnd(7);
    for (var i = 0; i < pa.count; i++) {
      var x = pa.getX(i), z = pa.getZ(i), h = height(x, z); pa.setY(i, h); var k = (x + 90) / 180;
      cA.set(0x6FA35A).lerp(cB.set(0xD9B36A), c01((k - 0.35) * 2)).lerp(cB.set(0xC7774A), c01((k - 0.72) * 3));
      if (h < 0.25) cA.set(0xE6D3A1); if (h > 4.2) cA.lerp(cB.set(0x8a7f6a), 0.45); if (h > 6.4) cA.lerp(cB.set(0xF5EEDC), 0.6);
      var j = 0.92 + r0() * 0.16; cols[i * 3] = cA.r * j; cols[i * 3 + 1] = cA.g * j; cols[i * 3 + 2] = cA.b * j;
    }
    geo.setAttribute('color', new T.BufferAttribute(cols, 3)); var ng = geo.toNonIndexed(); ng.computeVertexNormals();
    scene.add(new T.Mesh(ng, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
    var water = new T.Mesh(new T.PlaneGeometry(3000, 3000), new T.MeshLambertMaterial({ color: SEA })); water.rotation.x = -Math.PI / 2; water.position.y = -0.4; scene.add(water);
    onStage && onStage();

    function ribbon(w, y, color) {
      var n = 320, v = [], idx = [];
      for (var s = 0; s <= n; s++) { var p = curve.getPointAt(s / n), t = curve.getTangentAt(s / n), nx = -t.z, nz = t.x, hh = height(p.x, p.z) + y; v.push(p.x + nx * w, hh, p.z + nz * w, p.x - nx * w, hh, p.z - nz * w); if (s < n) { var a = s * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(idx); return new T.Mesh(g, new T.MeshBasicMaterial({ color: color, side: T.DoubleSide }));
    }
    roadMesh = ribbon(1.9, 0.14, 0x4b453e); lineMesh = ribbon(0.3, 0.34, COL.yellow); scene.add(roadMesh, lineMesh);
    var dv = [], di = [], total = curve.getLength(), nd = Math.floor(total / 2.6);
    for (var s = 0; s < nd; s++) { var u0 = s * 2.6 / total, u1 = Math.min(1, (s * 2.6 + 1.2) / total), a0 = curve.getPointAt(u0), a1 = curve.getPointAt(u1), tt = curve.getTangentAt(u0), ox = -tt.z * 0.09, oz = tt.x * 0.09, b = dv.length / 3, y0 = height(a0.x, a0.z) + 0.19, y1 = height(a1.x, a1.z) + 0.19; dv.push(a0.x + ox, y0, a0.z + oz, a0.x - ox, y0, a0.z - oz, a1.x + ox, y1, a1.z + oz, a1.x - ox, y1, a1.z - oz); di.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    var dg = new T.BufferGeometry(); dg.setAttribute('position', new T.Float32BufferAttribute(dv, 3)); dg.setIndex(di); dashMesh = new T.Mesh(dg, new T.MeshBasicMaterial({ color: COL.yellow, side: T.DoubleSide })); scene.add(dashMesh);
    onStage && onStage();

    // trees + rocks (instanced)
    var r1 = rnd(31), dummy = new T.Object3D(), trees = [], rocks = [];
    for (var n = 0; n < 5200 && trees.length < 1500; n++) { var tx = (r1() * 2 - 1) * 185, tz = (r1() * 2 - 1) * 122, th = height(tx, tz), d = distToRoute(tx, tz); if (th > 0.5 && th < 5.2 && d > 7.5) { if (tx < 12 || r1() < 0.25) trees.push([tx, th, tz, 0.7 + r1() * 0.9]); else if (r1() < 0.5) rocks.push([tx, th, tz, 0.5 + r1() * 1.2]); } }
    var trunk = new T.InstancedMesh(new T.CylinderGeometry(0.12, 0.16, 0.7, 5), mat(0x5a4028), trees.length), crown = new T.InstancedMesh(new T.ConeGeometry(0.75, 1.9, 6), mat(0x2F6B4F), trees.length);
    trees.forEach(function (t, i2) { dummy.position.set(t[0], t[1] + 0.35 * t[3], t[2]); dummy.scale.setScalar(t[3]); dummy.rotation.set(0, i2, 0); dummy.updateMatrix(); trunk.setMatrixAt(i2, dummy.matrix); dummy.position.y = t[1] + 1.5 * t[3]; dummy.updateMatrix(); crown.setMatrixAt(i2, dummy.matrix); });
    var rock = new T.InstancedMesh(new T.DodecahedronGeometry(0.9, 0), mat(0xB0694A), rocks.length);
    rocks.forEach(function (t, i3) { dummy.position.set(t[0], t[1] + 0.3, t[2]); dummy.scale.set(t[3], t[3] * (0.8 + (i3 % 3) * 0.5), t[3]); dummy.rotation.set(i3, i3 * 2, 0); dummy.updateMatrix(); rock.setMatrixAt(i3, dummy.matrix); });
    scene.add(trunk, crown, rock);
    onStage && onStage();

    // stops: landmark, teardrop pin, ground lettering
    var prof = [[0, 0], [0.36, 0.9], [0.78, 1.6], [1, 2.25], [0.9, 2.8], [0.58, 3.15], [0, 3.3]].map(function (q) { return new T.Vector2(q[0], q[1]); });
    var drop = new T.LatheGeometry(prof, 16), star = new T.ShapeGeometry(starShape()), gold = new T.MeshLambertMaterial({ color: COL.gold }), white = new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide });
    for (s = 0; s < 9; s++) {
      var p = curve.getPointAt(stopsU[s]), t = curve.getTangentAt(stopsU[s]), nX = -t.z, nZ = t.x, y = height(p.x, p.z);
      var name = s < 8 ? MC.STEPS[s].name : 'Your website', dw = Math.min(15, 3 + name.length * 1.15);
      [0.011, -0.021].forEach(function (off, q) { if ((q === 0 && s === 8) || (q === 1 && s === 0)) { (q ? decalsB : decalsA).push(null); return; } var au = c01(stopsU[s] + off), dec = groundText(name, curve.getPointAt(au), curve.getTangentAt(au), dw); dec.visible = false; scene.add(dec); (q ? decalsB : decalsA).push(dec); });
      if (s === 8) { var pole = box(0.16, 5, 0.16, COL.brown); pole.position.set(p.x + 2, y + 2.5, p.z); scene.add(pole); var flag = box(2.2, 1.3, 0.08, COL.red); flag.position.set(p.x + 3.1, y + 4.3, p.z); scene.add(flag); break; }
      stopPos.push(new T.Vector3(p.x, y, p.z));
      var l = landmark(s); l.position.set(p.x + nX * 12, height(p.x + nX * 9, p.z + nZ * 9), p.z + nZ * 12); l.rotation.y = Math.atan2(nX, nZ) + Math.PI * 1.5; scene.add(l);
      var pin = new T.Group(), body = new T.Mesh(drop, gold); body.scale.z = 0.42; pin.add(body); var st = new T.Mesh(star, white); st.scale.setScalar(0.56); st.position.set(0, 2.25, 0.44); pin.add(st);
      pin.position.set(p.x - nX * 4.2, y + 0.2, p.z - nZ * 4.2); pin.rotation.x = -0.32; scene.add(pin); pins.push(pin);
      var hit = new T.Mesh(new T.SphereGeometry(3, 8, 6), new T.MeshBasicMaterial({ visible: false })); hit.position.set(pin.position.x, y + 2.2, pin.position.z); hit.userData.step = s; scene.add(hit); hits.push(hit);
    }
    onStage && onStage();

    vehicles.van = buildVan(); vehicles.suv = buildSUV(); vehicles.convertible = buildConv();
    car = new T.Group(); Object.keys(vehicles).forEach(function (k) { vehicles[k].visible = k === W.vehicle; car.add(vehicles[k]); });
    shadow = new T.Mesh(new T.CircleGeometry(1.5, 20), new T.MeshBasicMaterial({ color: 0x1c1a17, transparent: true, opacity: 0.28, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.scale.set(1.3, 0.75, 1); shadow.position.y = 0.03; car.add(shadow); scene.add(car);
    buildSet(); W.placeCar(stopsU[0]); W.resize(); window.addEventListener('resize', W.resize); bindHub();
    W.ready = true; W.buildMs = Math.round(performance.now() - t0); onStage && onStage();
  };

  W.resize = function () { if (!renderer) return; var w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 52 : 38; camera.updateProjectionMatrix(); W.dirty = true; };
  W.setVehicle = function (k) { if (!vehicles[k]) return; W.vehicle = k; Object.keys(vehicles).forEach(function (n) { vehicles[n].visible = n === k; }); W.dirty = true; };
  W.placeCar = function (u) { u = c01(u); var p = curve.getPointAt(u), t = curve.getTangentAt(u); W.carY = height(p.x, p.z) + 0.16; car.position.set(p.x, W.carY, p.z); car.rotation.y = Math.atan2(-t.z, t.x); W.carU = u; return { p: car.position, t: t }; };
  W.stopU = function (i) { return stopsU[i]; };

  /* ---------- modes ---------- */
  function port() { return window.innerWidth < window.innerHeight; }
  W.fitDist = function () { var a = window.innerWidth / window.innerHeight; if (a < 1) return 86; return Math.max(96, Math.min(172, 151 / (0.689 * a))); };
  function limits(d) { var a = window.innerWidth / window.innerHeight, half = d * Math.tan((port() ? 52 : 38) * Math.PI / 360) * a; return { x: Math.max(6, 72 - half * 0.42), z: Math.max(4, 30 - d * 0.14) }; }
  function clampHub() { var l = limits(hub.tdist); hub.ttx = Math.max(-l.x, Math.min(l.x, hub.ttx)); hub.ttz = Math.max(-l.z, Math.min(l.z, hub.ttz)); }
  function clampD(d) { var f = W.fitDist(); return Math.max(f * 0.34, Math.min(f, d)); }
  W.setHub = function (focusStep) {
    W.mode = 'hub'; W.active = true; var f = W.fitDist();
    if (!hub.fitted) { hub.fitted = true; hub.dist = hub.tdist = f; hub.tx = hub.ttx = port() ? stopPos[0].x + 14 : 1; hub.tz = hub.ttz = 2; }
    if (focusStep != null && stopPos[focusStep]) { hub.ttx = stopPos[focusStep].x; hub.ttz = stopPos[focusStep].z + 2; hub.tdist = f * 0.62; W.placeCar(stopsU[focusStep]); }
    clampHub(); roadMesh.visible = dashMesh.visible = false; lineMesh.visible = true; decalsA.concat(decalsB).forEach(function (d) { if (d) d.visible = false; }); W.dirty = true;
  };
  W.resetHub = function () { hub.tdist = W.fitDist(); hub.ttx = port() ? car.position.x : 1; hub.ttz = 2; clampHub(); };
  W.zoom = function (k) { hub.tdist = clampD(hub.tdist * k); clampHub(); };
  W.setDrive = function (seg) { W.mode = 'drive'; W.driveSeg = seg; roadMesh.visible = dashMesh.visible = true; lineMesh.visible = false; decalsA.forEach(function (d, i) { if (d) d.visible = i === seg; }); decalsB.forEach(function (d, i) { if (d) d.visible = i === seg + 1; }); smooth.init = false; W.dirty = true; };
  W.setActive = function (on) { W.active = on; W.dirty = true; };
  W.setProgress = function (t) { W.driveT = c01(t); W.dirty = true; };
  W.off = function () { W.mode = 'off'; W.active = false; };

  var look = new T.Vector3(), cpos = new T.Vector3(), smooth = { init: false };
  W.frame = function (dt) {
    if (!W.ready || !W.active || W.mode === 'off') return false; clock += dt;
    if (W.mode === 'hub') {
      var k = 1 - Math.exp(-dt * 6); hub.tx += (hub.ttx - hub.tx) * k; hub.tz += (hub.ttz - hub.tz) * k; hub.dist += (hub.tdist - hub.dist) * k;
      var f = W.fitDist(), z = c01((f - hub.dist) / (f * 0.66)), tilt = lerp(45, 54, z) * Math.PI / 180, dd = hub.dist, zk = dd / f, pp = port();
      camera.position.set(hub.tx, dd * Math.sin(tilt), hub.tz + dd * Math.cos(tilt)); camera.lookAt(hub.tx, 0, hub.tz);
      scene.fog.near = dd * 1.15; scene.fog.far = dd * 3.2;
      car.scale.setScalar((pp ? 1.4 : 2.0) * Math.pow(zk, 0.82)); car.position.y = W.carY + Math.sin(clock * 9) * 0.03;
      var ps = Math.max(0.8, 1.7 * zk * (f / 123) * (pp ? 0.7 : 1)); for (var i = 0; i < pins.length; i++) { pins[i].scale.setScalar(ps); pins[i].position.y = stopPos[i].y + 0.2 + Math.abs(Math.sin(clock * 1.6 + i)) * 0.5 * ps; }
      smooth.init = false;
    } else {
      var a = stopsU[W.driveSeg], b = stopsU[W.driveSeg + 1], e = W.driveT, u = a + (b - a) * e, r = W.placeCar(u), rx = -r.t.z, rz = r.t.x, pq = port();
      car.scale.setScalar(1); car.position.y = W.carY + Math.sin(clock * 14) * 0.015;
      var back = lerp(pq ? 12 : 13, pq ? 8 : 7, e), up = lerp(5, 3, e), side = lerp(3, 1.6, e);
      cpos.set(r.p.x - r.t.x * back + rx * side, r.p.y + up, r.p.z - r.t.z * back + rz * side); look.set(r.p.x + r.t.x * 5, r.p.y + 1.1, r.p.z + r.t.z * 5);
      if (!smooth.init) { camera.position.copy(cpos); smooth.look = look.clone(); smooth.init = true; }
      var q = 1 - Math.exp(-dt * 5); camera.position.lerp(cpos, q); smooth.look.lerp(look, q); camera.lookAt(smooth.look);
      scene.fog.near = 45; scene.fog.far = 300; for (var j = 0; j < pins.length; j++) { pins[j].scale.setScalar(0.62); pins[j].position.y = stopPos[j].y + 0.2; }
    }
    renderer.render(scene, camera); return true;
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
    roadMesh.visible = dashMesh.visible = false; lineMesh.visible = true; car.scale.setScalar(2.6);
    camera.position.set(1, 100, 2 + 100); camera.lookAt(1, 0, 2); scene.fog.near = 120; scene.fog.far = 400;
    renderer.render(scene, camera); try { url = canvas.toDataURL('image/jpeg', 0.8); } catch (e) {}
    if (m === 'drive') { roadMesh.visible = dashMesh.visible = true; lineMesh.visible = false; car.scale.setScalar(1); }
    W.mode = m; W.active = a; renderer.setPixelRatio(pr); W.resize(); return url;
  };
  W.hubState = hub; W.hubLimits = function () { return limits(hub.tdist); };
  W.projectStop = function (i) { var v = hits[i].position.clone(); v.project(camera); return { x: (v.x + 1) / 2 * window.innerWidth, y: (1 - v.y) / 2 * window.innerHeight }; };
  /* fraction of the screen width the vehicle covers right now (for QA) */
  W.carFrac = function () { var m = 0, M = 0, f = true, s = car.scale.x, q = new T.Vector3(); [[-1.5, 0.7], [1.5, 0.7], [-1.5, -0.7], [1.5, -0.7]].forEach(function (c) { q.set(c[0] * s, 0.9 * s, c[1] * s).applyAxisAngle(new T.Vector3(0, 1, 0), car.rotation.y).add(car.position).project(camera); if (f) { m = M = q.x; f = false; } m = Math.min(m, q.x); M = Math.max(M, q.x); }); return (M - m) / 2; };
})();
