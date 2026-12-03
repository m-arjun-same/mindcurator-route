/* Mind Curator Studio — vehicles (own procedural code, three.js). No model files.
   Each body is a lofted skin: cross-sections along the length, with wheel arches cut in, two-tone paint in the vertex colours,
   and glass / seams / trim laid on the skin as offset patches. Wheels are separate so they spin and the fronts steer.
   Axes: +x forward, +y up, +z right. */
(function () {
  var T = window.THREE, MC = window.MC, K = MC && MC.K; if (!T || !K) return;
  var lerp = K.lerp, c01 = K.c01, PI = Math.PI, FIELDS = ['w', 'wb', 'yb', 'yl', 'yt', 'wt', 'rt', 'rb', 'cr'], NA = 4;

  /* ---------- lofted body ---------- */
  function Loft(spec) {
    var keys = [], prev = {};
    spec.keys.forEach(function (k) { var o = { x: k.x }; FIELDS.forEach(function (f) { o[f] = k[f] != null ? k[f] : prev[f]; }); keys.push(o); prev = o; });
    this.keys = keys; this.spec = spec; this.cache = {}; this.sh = spec.sh == null ? 0.02 : spec.sh; this.si = spec.si == null ? 0.03 : spec.si;
  }
  Loft.prototype.sec = function (x) {
    var k = this.keys, n = k.length; if (x <= k[0].x) return k[0]; if (x >= k[n - 1].x) return k[n - 1];
    for (var i = 0; i < n - 1; i++) if (x < k[i + 1].x) break;
    var a = k[i], b = k[i + 1], t = (x - a.x) / (b.x - a.x), o = {}; FIELDS.forEach(function (f) { o[f] = lerp(a[f], b[f], t); }); return o;
  };
  Loft.prototype.archY = function (x) { var a = this.spec.arches || [], y = -1e9; for (var i = 0; i < a.length; i++) { var dx = x - a[i].x, R = a[i].r; if (Math.abs(dx) < R) y = Math.max(y, a[i].y + Math.sqrt(R * R - dx * dx)); } return y; };
  /* half cross-section at x: 17 points [y, z, tone] from bottom centre, up the right side, to the roof centre */
  Loft.prototype.ring = function (x) {
    var key = x.toFixed(4), c = this.cache[key]; if (c) return c;
    var p = this.sec(x), yb = Math.max(p.yb, this.archY(x)), yl = Math.max(p.yl, yb + 0.05), o = [], k, a;
    var rb = Math.min(p.rb, (yl - yb) * 0.9, p.wb * 0.9);
    o.push([yb, 0, 2], [yb, p.wb - rb, 2]);
    for (k = 1; k <= NA; k++) { a = k / NA * PI / 2; o.push([yb + rb - rb * Math.cos(a), p.wb - rb + rb * Math.sin(a), k < 2 ? 2 : 0]); }
    o.push([lerp(yb + rb, yl, 0.5), lerp(p.wb, p.w, 0.72), 0], [yl, p.w, 0], [yl, p.w, 1]);
    var up = p.yt >= yl, g = c01(Math.abs(p.yt - yl) / 0.15), sh = this.sh * g, si = this.si * g;
    o.push([yl + sh, p.w - si, 1]);
    if (up) {
      var rt = Math.max(0.001, Math.min(p.rt, (p.yt - yl - sh) * 0.85, p.wt * 0.9)), ys = p.yt - rt, wt = Math.min(p.wt, p.w - si);
      o.push([lerp(yl + sh, ys, 0.5), lerp(p.w - si, wt, 0.5), 1], [ys, wt, 1]);
      for (k = 1; k <= NA; k++) { a = k / NA * PI / 2; o.push([ys + rt * Math.sin(a), wt - rt + rt * Math.cos(a), 1]); }
      o.push([p.yt + p.cr, 0, 1]);
    } else { // open tub (convertible): the inner wall drops from the door top to the floor
      o.push([lerp(yl + sh, p.yt, 0.35), lerp(p.w - si, p.wt, 0.8), 3], [p.yt, p.wt, 3]);
      for (k = 1; k <= NA; k++) o.push([p.yt, p.wt * (1 - k / NA * 0.6), 3]);
      o.push([p.yt, 0, 3]);
    }
    return (this.cache[key] = o);
  };
  Loft.prototype.pt = function (x, u, out) {
    u = u < 0 ? 0 : u > 32 ? 32 : u; var r = this.ring(x), s = 1; if (u > 16) { u = 32 - u; s = -1; }
    var i = Math.min(15, Math.floor(u)), t = u - i, a = r[i], b = r[i + 1]; return out.set(x, lerp(a[0], b[0], t), s * lerp(a[1], b[1], t));
  };
  Loft.prototype.stations = function () {
    var k = this.keys, xs = [], i, s, x0 = k[0].x, x1 = k[k.length - 1].x;
    for (i = 0; i < k.length - 1; i++) { var n = Math.max(1, Math.ceil((k[i + 1].x - k[i].x) / 0.11)); for (s = 0; s < n; s++) xs.push(lerp(k[i].x, k[i + 1].x, s / n)); }
    xs.push(x1);
    (this.spec.arches || []).forEach(function (a) { for (var q = 0; q <= 16; q++) xs.push(a.x + a.r * Math.cos(q / 16 * PI)); xs.push(a.x - a.r - 0.006, a.x + a.r + 0.006); });
    xs = xs.filter(function (v) { return v >= x0 && v <= x1; }).sort(function (a, b) { return a - b; });
    var out = [xs[0]]; for (i = 1; i < xs.length; i++) if (xs[i] - out[out.length - 1] > 0.0025) out.push(xs[i]); return out;
  };
  Loft.prototype.geometry = function () {
    var sp = this.spec, xs = this.stations(), n = xs.length, pos = [], col = [], idx = [], i, j, r, p, c;
    var tones = [sp.colA, sp.colB == null ? sp.colA : sp.colB, sp.colU == null ? 0x26221e : sp.colU, sp.colI == null ? 0x2a211c : sp.colI].map(function (h) { return new T.Color(h); });
    function ringVerts(x) { r = this.ring(x); for (j = 0; j < 32; j++) { p = r[j <= 16 ? j : 32 - j]; pos.push(x, p[0], (j <= 16 ? 1 : -1) * p[1]); c = tones[p[2]]; col.push(c.r, c.g, c.b); } }
    for (i = 0; i < n; i++) ringVerts.call(this, xs[i]);
    for (i = 0; i < n - 1; i++) for (j = 0; j < 32; j++) { var a = i * 32 + j, b = i * 32 + (j + 1) % 32, cc = (i + 1) * 32 + j, d = (i + 1) * 32 + (j + 1) % 32; idx.push(a, cc, b, b, cc, d); }
    // end caps (own vertices, so the fascia keeps a crisp edge)
    for (var e = 0; e < 2; e++) { // each ring point gets a twin on the centre line, so the two-tone split stays level across the face
      var x = e ? xs[n - 1] : xs[0], base = pos.length / 3; ringVerts.call(this, x); r = this.ring(x); var cb = pos.length / 3;
      for (j = 0; j <= 16; j++) { p = r[j]; pos.push(x, p[0], 0); c = tones[p[2]]; col.push(c.r, c.g, c.b); }
      for (j = 0; j < 16; j++) {
        var r0 = base + j, r1 = base + j + 1, l0 = base + (32 - j) % 32, l1 = base + 31 - j, c0 = cb + j, c1 = cb + j + 1;
        if (e) idx.push(c0, r1, r0, c0, c1, r1, c0, l0, l1, c0, l1, c1); else idx.push(c0, r0, r1, c0, r1, c1, c0, l1, l0, c0, c1, l1);
      }
    }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  /* a piece of the skin, pushed out a little: glass, seams, trim. x0..x1 along the car, u0..u1 around it (0 bottom centre, 16 roof centre, 32 back to bottom) */
  var _P = new T.Vector3(), _A = new T.Vector3(), _B = new T.Vector3(), _C = new T.Vector3(), _D = new T.Vector3(), _N = new T.Vector3();
  Loft.prototype.patch = function (x0, x1, u0, u1, o) {
    o = o || {}; var nx = o.nx || Math.max(2, Math.ceil(Math.abs(x1 - x0) / 0.07)), nu = o.nu || Math.max(2, Math.ceil(Math.abs(u1 - u0) * 2.2)), off = o.off == null ? 0.008 : o.off, rd = o.round == null ? 0.4 : o.round;
    var pos = [], nor = [], idx = [], xm = (x0 + x1) / 2, um = (u0 + u1) / 2, hx = (x1 - x0) / 2, hu = (u1 - u0) / 2, i, j;
    for (i = 0; i <= nx; i++) for (j = 0; j <= nu; j++) {
      var a = i / nx * 2 - 1, b = j / nu * 2 - 1, x = xm + a * Math.sqrt(1 - rd * b * b / 2) * hx, u = um + b * Math.sqrt(1 - rd * a * a / 2) * hu;
      this.pt(x, u, _P); this.pt(x + 0.012, u, _A).sub(this.pt(x - 0.012, u, _B)); this.pt(x, u + 0.07, _C).sub(this.pt(x, u - 0.07, _D)); _N.crossVectors(_A, _C).normalize();
      pos.push(_P.x + _N.x * off, _P.y + _N.y * off, _P.z + _N.z * off); nor.push(_N.x, _N.y, _N.z);
    }
    for (i = 0; i < nx; i++) for (j = 0; j < nu; j++) { var q = i * (nu + 1) + j, q2 = q + 1, q3 = q + nu + 1, q4 = q3 + 1; idx.push(q, q3, q2, q2, q3, q4); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
  };
  /* the same patch on both sides */
  function both(L, bag, mat, col, x0, x1, u0, u1, o) { bag.add(mat, L.patch(x0, x1, u0, u1, o), col); bag.add(mat, L.patch(x0, x1, 32 - u1, 32 - u0, o), col); }

  /* ---------- wheels ---------- */
  function wheel(R, w, st) {
    var b = new K.Bag(), f = w * 0.4, i, a;
    b.add('matte', K.lathe([[R * 0.6, -w / 2], [R * 0.88, -w / 2], [R * 0.97, -w / 2 + 0.025], [R, -w / 2 + 0.06], [R, w / 2 - 0.06], [R * 0.97, w / 2 - 0.025], [R * 0.88, w / 2], [R * 0.6, w / 2]], 24), 0x1b1a18, null, [PI / 2, 0, 0]);
    for (i = 0; i < 24; i++) { a = i / 24 * PI * 2; b.add('matte', K.box(0.03, 0.012, w * 0.8), 0x111110, [Math.cos(a) * (R - 0.001), Math.sin(a) * (R - 0.001), 0], [0, 0, a + PI / 2]); } // tread blocks
    if (st.white) { var ring = new T.RingGeometry(R * 0.7, R * 0.83, 28); ring.deleteAttribute('uv'); b.add('matte', ring, 0xEFE6D0, [0, 0, w / 2 + 0.003]); }
    b.add(st.rimMat || 'satin', K.cyl(R * 0.64, R * 0.64, w * 0.8, 24), st.rim, null, [PI / 2, 0, 0]);
    if (st.kind === 'cap') {
      b.add('metal', K.tor(R * 0.56, 0.018, 6, 24), 0xE4E4E4, [0, 0, f]);
      b.add('metal', K.sph(R * 0.34, 16, 10), 0xE9E9E9, [0, 0, f - 0.01], null, [1, 1, 0.42]);
      for (i = 0; i < 8; i++) { a = i / 8 * PI * 2; b.add('matte', K.cyl(0.024, 0.024, 0.012, 8), 0x26221e, [Math.cos(a) * R * 0.46, Math.sin(a) * R * 0.46, f + 0.002], [PI / 2, 0, 0]); }
    } else if (st.kind === 'alloy') {
      for (i = 0; i < 6; i++) { a = i / 6 * PI * 2; b.add('metal', K.rbox(R * 0.5, 0.075, 0.04, 0.015), 0xC4C7CB, [Math.cos(a) * R * 0.34, Math.sin(a) * R * 0.34, f + 0.012], [0, 0, a]); }
      b.add('metal', K.tor(R * 0.6, 0.022, 6, 24), 0xC4C7CB, [0, 0, f]); b.add('metal', K.cyl(0.075, 0.085, 0.05, 12), 0xD8DADD, [0, 0, f + 0.03], [PI / 2, 0, 0]);
      for (i = 0; i < 6; i++) { a = (i + 0.5) / 6 * PI * 2; b.add('matte', K.cyl(0.016, 0.016, 0.02, 6), 0x111110, [Math.cos(a) * 0.12, Math.sin(a) * 0.12, f + 0.012], [PI / 2, 0, 0]); }
    } else { // wire
      b.add('matte', K.cyl(R * 0.57, R * 0.57, 0.01, 24), 0x1a1917, [0, 0, f + 0.001], [PI / 2, 0, 0]);
      for (i = 0; i < 14; i++) { a = i / 14 * PI * 2; b.add('metal', K.cyl(0.008, 0.008, R * 0.56, 5), 0xEDEDED, [Math.cos(a) * R * 0.3, Math.sin(a) * R * 0.3, f + 0.014], [0, 0, a - PI / 2 + (i % 2 ? 0.16 : -0.16)]); }
      b.add('metal', K.tor(R * 0.6, 0.022, 6, 24), 0xEDEDED, [0, 0, f]); b.add('metal', K.sph(0.06, 10, 8), 0xF2F2F2, [0, 0, f + 0.02], null, [1, 1, 0.8]);
      b.add('metal', K.rbox(0.2, 0.03, 0.02, 0.008), 0xF2F2F2, [0, 0, f + 0.05]); // knock-off spinner
    }
    return b.build();
  }
  function mount(g, R, w, xf, xr, zc, st) {
    var proto = wheel(R, w, st), wheels = [], steer = [];
    [[xf, zc, 1], [xf, -zc, 1], [xr, zc, 0], [xr, -zc, 0]].forEach(function (q, i) {
      var piv = new T.Group(), spin = new T.Group(), m = i ? proto.clone() : proto; piv.position.set(q[0], R, q[1]); if (q[1] < 0) m.rotation.y = PI;
      spin.add(m); piv.add(spin); g.add(piv); wheels.push(spin); if (q[2]) steer.push(piv);
    });
    g.userData.wheels = wheels; g.userData.steer = steer; g.userData.R = R; g.userData.base = xf - xr;
  }
  function liners(b, R, ra, yb, W, xs) { xs.forEach(function (x) { b.add('matte', K.box(ra * 2 - 0.03, R + ra - yb - 0.03, (W - 0.25) * 2), 0x141312, [x, (R + ra + yb) / 2, 0]); b.add('matte', K.cyl(0.035, 0.035, (W - 0.1) * 2, 6), 0x1c1b19, [x, R, 0], [PI / 2, 0, 0]); }); }
  function finish(L, b, R, w, xf, xr, zc, st) {
    var g = new T.Group(), body = new T.Mesh(L.geometry(), K.M.paint); body.castShadow = true; body.userData.mat = 'paint'; g.add(body); b.build(g); mount(g, R, w, xf, xr, zc, st); return g;
  }
  function headlamp(b, x, y, z, r, ring) { b.add('metal', K.tor(r, r * 0.2, 6, 20), ring || 0xE6E6E6, [x, y, z], [0, PI / 2, 0]); b.add('metal', K.cyl(r, r * 0.8, 0.05, 20), 0xBFC2C4, [x - 0.03, y, z], [0, 0, -PI / 2]); b.add('glow', K.sph(r * 0.9, 16, 10), 0xFFF2C4, [x - 0.005, y, z], null, [0.34, 1, 1]); }
  function mirrorPair(fn) { fn(1); fn(-1); }

  /* ---------- camper van ---------- */
  function buildVan() {
    var W = 0.70, R = 0.36, ra = 0.435, YEL = 0xF6B51E, CRM = 0xF2E9D2, GL = 0x17343A, CH = 0xE6E6E6, DK = 0x1f1c19;
    var L = new Loft({ colA: YEL, colB: CRM, arches: [{ x: 0.94, y: R, r: ra }, { x: -0.94, y: R, r: ra }], keys: [
      { x: -1.50, w: 0.60, wb: 0.54, yb: 0.42, yl: 1.00, yt: 1.74, wt: 0.50, rt: 0.20, rb: 0.10, cr: 0.02 },
      { x: -1.45, w: 0.67, wb: 0.62, yb: 0.35, yl: 1.02, yt: 1.86, wt: 0.58 },
      { x: -1.34, w: 0.70, wb: 0.66, yb: 0.30, yl: 1.02, yt: 1.92, wt: 0.62, rt: 0.22, rb: 0.09, cr: 0.03 },
      { x: 1.02 }, { x: 1.12, yt: 1.885, rt: 0.18 }, { x: 1.20, yt: 1.77, wt: 0.615, rt: 0.12 },
      { x: 1.42, yt: 1.17, wt: 0.63, w: 0.69, rt: 0.09 }, { x: 1.47, yt: 1.07, wt: 0.62, w: 0.67, wb: 0.62, yb: 0.33, yl: 1.01 },
      { x: 1.50, w: 0.62, wb: 0.56, yb: 0.40, yl: 1.00, yt: 1.03, wt: 0.58 } ] });
    var b = new K.Bag();
    // glass
    [[-1.24, -0.70], [-0.62, -0.08], [0.0, 0.50], [0.60, 1.07]].forEach(function (q) { both(L, b, 'glass', GL, q[0], q[1], 9.35, 10.92, { round: 0.32 }); });
    b.add('glass', L.patch(1.215, 1.405, 15.1, 15.94, { round: 0.35, nu: 5 }), GL); b.add('glass', L.patch(1.215, 1.405, 16.06, 16.9, { round: 0.35, nu: 5 }), GL);
    b.add('glass', K.rbox(0.04, 0.34, 0.84, 0.018), GL, [-1.492, 1.44, 0]); b.add('matte', K.rbox(0.03, 0.4, 0.9, 0.014), DK, [-1.487, 1.44, 0]);
    // trim, seams, handles
    both(L, b, 'metal', CH, -1.40, 1.44, 6.86, 7.0, { round: 0, off: 0.01 });
    [[0.555, 11.6], [1.085, 11.4], [-0.04, 11.6], [-0.66, 11.6]].forEach(function (q) { both(L, b, 'matte', DK, q[0] - 0.006, q[0] + 0.006, 5.2, q[1], { round: 0, off: 0.004, nx: 1, nu: 16 }); });
    mirrorPair(function (s) {
      b.add('metal', K.rbox(0.13, 0.03, 0.03, 0.012), CH, [0.68, 0.92, s * 0.715]); b.add('metal', K.rbox(0.13, 0.03, 0.03, 0.012), CH, [-0.18, 0.92, s * 0.715]);
      b.add('metal', K.cyl(0.012, 0.012, 0.16, 6), CH, [1.16, 1.2, s * 0.74], [s * 0.9, 0, 0]); b.add('metal', K.sph(0.075, 12, 8), CH, [1.17, 1.26, s * 0.81], null, [0.45, 1, 1]);
      headlamp(b, 1.505, 0.70, s * 0.44, 0.105); b.add('glow', K.sph(0.035, 8, 6), 0xFFA02A, [1.50, 0.93, s * 0.53], null, [0.4, 1, 1.5]);
      b.add('metal', K.rbox(0.04, 0.2, 0.1, 0.03), CH, [-1.495, 0.74, s * 0.5]); b.add('glow', K.rbox(0.04, 0.15, 0.065, 0.025), 0xE23A28, [-1.508, 0.75, s * 0.5]); b.add('glow', K.sph(0.022, 8, 6), 0xFFB040, [-1.51, 0.865, s * 0.5]);
      b.add('satin', K.cap(0.03, 0.12, 6), CRM, [1.575, 0.47, s * 0.4]); b.add('satin', K.cap(0.03, 0.12, 6), CRM, [-1.575, 0.47, s * 0.4]);
    });
    // front: the cream V, badge, bumper
    var v = new T.Shape(); v.moveTo(-0.60, 1.0); v.lineTo(0.60, 1.0); v.lineTo(0.60, 0.95); v.lineTo(0.07, 0.51); v.quadraticCurveTo(0, 0.45, -0.07, 0.51); v.lineTo(-0.60, 0.95); v.closePath();
    var vg = new T.ShapeGeometry(v, 6); vg.deleteAttribute('uv'); b.add('paint', vg, CRM, [1.503, 0, 0], [0, PI / 2, 0]);
    b.add('metal', K.cyl(0.1, 0.1, 0.02, 20), CH, [1.508, 0.84, 0], [0, 0, -PI / 2]); b.add('satin', K.cyl(0.075, 0.075, 0.03, 20), YEL, [1.51, 0.84, 0], [0, 0, -PI / 2]);
    b.add('satin', K.cap(0.05, 1.26, 8), CRM, [1.56, 0.43, 0], [PI / 2, 0, 0]); b.add('satin', K.cap(0.05, 1.22, 8), CRM, [-1.56, 0.43, 0], [PI / 2, 0, 0]);
    // rear: engine lid, vents, plate
    b.add('paint', K.rbox(0.02, 0.36, 0.78, 0.008), YEL, [-1.503, 0.66, 0]);
    for (var i = 0; i < 5; i++) b.add('matte', K.rbox(0.02, 0.016, 0.44, 0.006), DK, [-1.505, 0.895 + i * 0.022, 0]);
    b.add('satin', K.rbox(0.015, 0.1, 0.32, 0.006), 0xF7F1E0, [-1.516, 0.66, 0]);
    // roof rack and luggage
    mirrorPair(function (s) { b.add('metal', K.cap(0.017, 1.86, 6), CH, [-0.14, 2.03, s * 0.43], [0, 0, PI / 2]); [-1.0, -0.14, 0.72].forEach(function (x) { b.add('metal', K.cyl(0.014, 0.014, 0.1, 6), CH, [x, 1.98, s * 0.43]); }); });
    [-1.02, -0.58, -0.14, 0.3, 0.74].forEach(function (x) { b.add('metal', K.cap(0.013, 0.86, 6), CH, [x, 2.03, 0], [PI / 2, 0, 0]); });
    b.add('satin', K.rbox(0.66, 0.2, 0.44, 0.04), 0xB37F4C, [-0.62, 2.15, -0.14]); b.add('matte', K.box(0.035, 0.205, 0.45), 0x4a3423, [-0.8, 2.15, -0.14]); b.add('matte', K.box(0.035, 0.205, 0.45), 0x4a3423, [-0.44, 2.15, -0.14]);
    b.add('satin', K.rbox(0.5, 0.27, 0.5, 0.05), 0x2F7F7A, [0.04, 2.185, 0.1]); b.add('metal', K.rbox(0.12, 0.02, 0.03, 0.008), CH, [0.04, 2.33, 0.1]);
    b.add('matte', K.cyl(0.1, 0.1, 0.72, 12), 0xD43D2A, [0.52, 2.15, 0], [PI / 2, 0, 0]); b.add('matte', K.cyl(0.103, 0.103, 0.04, 12), 0xF2E9D2, [0.52, 2.15, 0.2], [PI / 2, 0, 0]); b.add('matte', K.cyl(0.103, 0.103, 0.04, 12), 0xF2E9D2, [0.52, 2.15, -0.2], [PI / 2, 0, 0]);
    b.add('matte', K.rbox(0.3, 0.2, 0.3, 0.02), 0x8a623c, [-0.7, 2.15, 0.25]);
    liners(b, R, ra, 0.30, W, [0.94, -0.94]);
    return finish(L, b, R, 0.22, 0.94, -0.94, W - 0.12, { kind: 'cap', rim: CRM, white: true });
  }

  /* ---------- 4x4 ---------- */
  function buildSUV() {
    var W = 0.74, R = 0.43, ra = 0.51, TEAL = 0x1F7A70, GL = 0x15303A, CH = 0xD9DBDD, DK = 0x1c1b19, PL = 0x24231f;
    var L = new Loft({ colA: TEAL, colB: TEAL, sh: 0.012, si: 0.022, arches: [{ x: 0.98, y: R, r: ra }, { x: -0.98, y: R, r: ra }], keys: [
      { x: -1.52, w: 0.66, wb: 0.60, yb: 0.62, yl: 1.08, yt: 1.82, wt: 0.56, rt: 0.12, rb: 0.08, cr: 0.015 },
      { x: -1.47, w: 0.72, wb: 0.66, yb: 0.52, yl: 1.10, yt: 1.92, wt: 0.62 },
      { x: -1.36, w: 0.74, wb: 0.69, yb: 0.47, yl: 1.10, yt: 1.95, wt: 0.645, rt: 0.13, rb: 0.07, cr: 0.02 },
      { x: 0.16 }, { x: 0.24, yt: 1.925, rt: 0.10 }, { x: 0.34, yt: 1.81, wt: 0.65, rt: 0.08 },
      { x: 0.62, yt: 1.23, wt: 0.69, rt: 0.05 }, { x: 0.70, yt: 1.18, wt: 0.70, cr: 0.03 }, { x: 1.36, yt: 1.14, wt: 0.70, yl: 1.07 },
      { x: 1.47, w: 0.72, wb: 0.66, yb: 0.52, yt: 1.10, wt: 0.67, yl: 1.05 }, { x: 1.53, w: 0.66, wb: 0.60, yb: 0.60, yl: 1.00, yt: 1.04, wt: 0.62 } ] });
    var b = new K.Bag(), i;
    both(L, b, 'glass', GL, -1.26, -0.52, 9.4, 10.9, { round: 0.45 }); both(L, b, 'glass', GL, -0.42, 0.50, 9.4, 10.9, { round: 0.3 });
    b.add('glass', L.patch(0.37, 0.595, 15.08, 16.92, { round: 0.25, nu: 8 }), GL);
    b.add('glass', K.rbox(0.04, 0.36, 0.92, 0.018), GL, [-1.512, 1.52, 0]); b.add('matte', K.rbox(0.03, 0.42, 0.98, 0.014), DK, [-1.506, 1.52, 0]);
    both(L, b, 'matte', PL, -1.40, 1.44, 4.2, 6.15, { round: 0, off: 0.012 }); // lower cladding
    [-0.47, 0.585].forEach(function (x) { both(L, b, 'matte', DK, x - 0.006, x + 0.006, 6.0, 11.5, { round: 0, off: 0.004, nx: 1, nu: 14 }); });
    mirrorPair(function (s) {
      [0.98, -0.98].forEach(function (x) { b.add('matte', K.tor(ra + 0.012, 0.055, 6, 18, PI), PL, [x, R, s * (W - 0.012)]); });
      b.add('matte', K.rbox(1.02, 0.05, 0.15, 0.02), PL, [0, 0.44, s * 0.78]);
      b.add('matte', K.rbox(0.11, 0.03, 0.03, 0.012), PL, [0.42, 1.0, s * 0.752]);
      b.add('matte', K.rbox(0.06, 0.12, 0.14, 0.03), PL, [0.56, 1.24, s * 0.81]); b.add('matte', K.box(0.05, 0.04, 0.1), PL, [0.56, 1.2, s * 0.73]);
      headlamp(b, 1.535, 0.92, s * 0.47, 0.105, 0x30302c); b.add('glow', K.rbox(0.03, 0.045, 0.13, 0.015), 0xFFA02A, [1.535, 0.75, s * 0.47]);
      b.add('glow', K.sph(0.05, 10, 8), 0xFFF2C4, [1.625, 0.62, s * 0.5], null, [0.4, 1, 1]);
      b.add('glow', K.rbox(0.03, 0.26, 0.085, 0.02), 0xE23A28, [-1.525, 0.95, s * 0.6]); b.add('glow', K.rbox(0.03, 0.06, 0.085, 0.02), 0xFFB040, [-1.526, 1.12, s * 0.6]);
      b.add('metal', K.cap(0.022, 1.62, 6), 0x2c2c2a, [-0.56, 2.0, s * 0.56], [0, 0, PI / 2]); [-1.2, -0.56, 0.08].forEach(function (x) { b.add('matte', K.cyl(0.02, 0.026, 0.07, 6), PL, [x, 1.975, s * 0.56]); });
    });
    // grille, bumpers, skid plate
    b.add('matte', K.rbox(0.04, 0.22, 0.66, 0.03), 0x151514, [1.532, 0.92, 0]); for (i = -3; i <= 3; i++) b.add('metal', K.rbox(0.03, 0.17, 0.035, 0.012), CH, [1.55, 0.92, i * 0.085]);
    b.add('matte', K.rbox(0.2, 0.2, 1.5, 0.06), PL, [1.56, 0.62, 0]); b.add('metal', K.rbox(0.16, 0.06, 0.7, 0.02), 0xB9BCC0, [1.575, 0.505, 0], [0, 0, 0.5]);
    b.add('matte', K.rbox(0.16, 0.18, 1.46, 0.05), PL, [-1.555, 0.64, 0]);
    // spare wheel on the tailgate
    var sp = wheel(R * 0.96, 0.24, { kind: 'alloy', rim: 0x2b2d2f }); sp.traverse(function (o) { if (o.isMesh) b.add(o.userData.mat, o.geometry, null, [-1.66, 1.02, 0], [0, -PI / 2, 0]); });
    b.add('matte', K.box(0.1, 0.12, 0.2), PL, [-1.56, 1.02, 0]);
    // roof basket with kit
    [-1.16, -0.86, -0.56, -0.26, 0.04].forEach(function (x) { b.add('metal', K.cap(0.015, 1.1, 6), 0x2c2c2a, [x, 2.01, 0], [PI / 2, 0, 0]); });
    mirrorPair(function (s) { b.add('metal', K.cap(0.015, 1.24, 6), 0x2c2c2a, [-0.56, 2.11, s * 0.5], [0, 0, PI / 2]); [-1.16, -0.56, 0.04].forEach(function (x) { b.add('metal', K.cyl(0.012, 0.012, 0.1, 5), 0x2c2c2a, [x, 2.06, s * 0.5]); }); });
    b.add('metal', K.cap(0.015, 0.98, 6), 0x2c2c2a, [0.06, 2.11, 0], [PI / 2, 0, 0]); b.add('metal', K.cap(0.015, 0.98, 6), 0x2c2c2a, [-1.18, 2.11, 0], [PI / 2, 0, 0]);
    b.add('satin', K.rbox(0.3, 0.36, 0.2, 0.04), 0xD43D2A, [-0.96, 2.2, -0.26]); b.add('satin', K.rbox(0.3, 0.36, 0.2, 0.04), 0xD43D2A, [-0.96, 2.2, -0.02]); b.add('matte', K.cyl(0.03, 0.03, 0.05, 8), 0x1c1b19, [-0.88, 2.4, -0.26]); b.add('matte', K.cyl(0.03, 0.03, 0.05, 8), 0x1c1b19, [-0.88, 2.4, -0.02]);
    b.add('matte', K.cyl(0.11, 0.11, 0.86, 12), 0x8FA37A, [-0.3, 2.13, 0], [PI / 2, 0, 0]); b.add('matte', K.cyl(0.113, 0.113, 0.04, 12), 0x3a3a34, [-0.3, 2.13, 0.25], [PI / 2, 0, 0]); b.add('matte', K.cyl(0.113, 0.113, 0.04, 12), 0x3a3a34, [-0.3, 2.13, -0.25], [PI / 2, 0, 0]);
    b.add('satin', K.rbox(0.42, 0.18, 0.5, 0.03), 0x4a4a44, [-0.76, 2.11, 0.24]);
    b.add('matte', K.cyl(0.006, 0.01, 0.7, 5), 0x1c1b19, [0.86, 1.5, -0.6], [0, 0, 0.3]);
    liners(b, R, ra, 0.47, W, [0.98, -0.98]);
    return finish(L, b, R, 0.28, 0.98, -0.98, W - 0.145, { kind: 'alloy', rim: 0x2b2d2f });
  }

  /* ---------- convertible ---------- */
  function buildConv() {
    var W = 0.70, R = 0.33, ra = 0.40, RED = 0xC8322A, CH = 0xEAEAEA, DK = 0x1c1917, LEA = 0xE8DABD;
    var L = new Loft({ colA: RED, colB: RED, colI: 0x3b2a21, sh: 0.014, si: 0.02, arches: [{ x: 1.05, y: R, r: ra }, { x: -1.02, y: R, r: ra }], keys: [
      { x: -1.65, w: 0.50, wb: 0.44, yb: 0.44, yl: 0.62, yt: 0.66, wt: 0.46, rt: 0.05, rb: 0.08, cr: 0.012 },
      { x: -1.58, w: 0.62, wb: 0.56, yb: 0.36, yl: 0.68, yt: 0.74, wt: 0.58 },
      { x: -1.35, w: 0.69, wb: 0.64, yb: 0.28, yl: 0.76, yt: 0.82, wt: 0.64, rt: 0.06 },
      { x: -0.62, w: 0.70, wb: 0.65, yb: 0.26, yl: 0.80, yt: 0.87, wt: 0.64 },
      { x: -0.585, yt: 0.50, wt: 0.57 }, { x: 0.36 }, { x: 0.395, yt: 0.89, wt: 0.60 }, { x: 0.56, yt: 0.86, wt: 0.62 },
      { x: 1.35, w: 0.68, wb: 0.63, yb: 0.28, yl: 0.70, yt: 0.755, wt: 0.60 },
      { x: 1.56, w: 0.62, wb: 0.56, yb: 0.34, yl: 0.62, yt: 0.67, wt: 0.54 },
      { x: 1.65, w: 0.50, wb: 0.44, yb: 0.44, yl: 0.56, yt: 0.59, wt: 0.44 } ] });
    var b = new K.Bag(), i;
    both(L, b, 'metal', CH, -1.34, 1.34, 6.84, 7.0, { round: 0, off: 0.01 });
    b.add('metal', L.patch(0.6, 1.5, 15.92, 16.08, { round: 0, off: 0.008, nu: 2 }), CH);
    [-0.53, 0.37].forEach(function (x) { both(L, b, 'matte', DK, x - 0.006, x + 0.006, 5.0, 8.9, { round: 0, off: 0.004, nx: 1, nu: 10 }); });
    // cockpit
    mirrorPair(function (s) {
      b.add('satin', K.rbox(0.44, 0.14, 0.42, 0.05), LEA, [-0.1, 0.57, s * 0.27]); b.add('satin', K.rbox(0.15, 0.46, 0.42, 0.06), LEA, [-0.37, 0.78, s * 0.27], [0, 0, 0.2]); b.add('satin', K.rbox(0.1, 0.13, 0.22, 0.04), LEA, [-0.44, 1.05, s * 0.27], [0, 0, 0.2]);
      b.add('metal', K.tor(0.15, 0.02, 6, 14, PI), CH, [-0.56, 0.86, s * 0.27], [0, PI / 2, 0]);
      b.add('metal', K.cap(0.016, 0.4, 6), CH, [0.345, 1.03, s * 0.585], [s * -0.06, 0, 0.44]);
      b.add('metal', K.rbox(0.12, 0.03, 0.03, 0.012), CH, [-0.2, 0.72, s * 0.705]);
      b.add('metal', K.sph(0.06, 10, 8), CH, [0.3, 0.93, s * 0.74], null, [1.5, 0.9, 0.7]); b.add('metal', K.cyl(0.01, 0.01, 0.1, 5), CH, [0.3, 0.87, s * 0.7], [s * 0.5, 0, 0]);
      b.add('metal', K.sph(0.115, 14, 10), RED, [1.42, 0.69, s * 0.47], null, [1.5, 1, 1]); headlamp(b, 1.55, 0.69, s * 0.47, 0.095);
      b.add('glow', K.sph(0.03, 8, 6), 0xFFA02A, [1.63, 0.5, s * 0.42], null, [0.5, 1, 1.4]);
      b.add('metal', K.tor(0.062, 0.012, 6, 14), CH, [-1.652, 0.585, s * 0.34], [0, PI / 2, 0]); b.add('glow', K.sph(0.056, 10, 8), 0xE23A28, [-1.648, 0.585, s * 0.34], null, [0.4, 1, 1]);
      b.add('glow', K.sph(0.03, 8, 6), 0xFFB040, [-1.635, 0.585, s * 0.47], null, [0.4, 1, 1]);
      b.add('metal', K.cyl(0.035, 0.035, 0.14, 10), CH, [-1.66, 0.3, s * 0.26], [0, 0, PI / 2]); b.add('matte', K.cyl(0.027, 0.027, 0.142, 10), 0x0e0e0d, [-1.665, 0.3, s * 0.26], [0, 0, PI / 2]);
      b.add('metal', K.cap(0.028, 0.1, 6), CH, [1.725, 0.4, s * 0.3]); b.add('metal', K.cap(0.028, 0.1, 6), CH, [-1.725, 0.4, s * 0.3]);
    });
    b.add('matte', K.rbox(0.13, 0.15, 1.12, 0.045), 0x2a211c, [0.33, 0.8, 0]); b.add('metal', K.cyl(0.04, 0.04, 0.012, 12), CH, [0.262, 0.82, 0.14], [0, 0, PI / 2]); b.add('metal', K.cyl(0.04, 0.04, 0.012, 12), CH, [0.262, 0.82, 0.38], [0, 0, PI / 2]);
    b.add('matte', K.tor(0.125, 0.017, 6, 18), 0x1a1614, [0.17, 0.86, 0.27], [0, PI / 2 - 0.0, 0.35]); b.add('metal', K.cyl(0.014, 0.014, 0.2, 6), CH, [0.25, 0.84, 0.27], [0, 0, PI / 2 + 0.35]); b.add('metal', K.rbox(0.02, 0.03, 0.23, 0.008), CH, [0.172, 0.86, 0.27]);
    b.add('matte', K.cyl(0.012, 0.012, 0.16, 6), CH, [0.04, 0.6, 0], [0, 0, 0.25]); b.add('matte', K.sph(0.028, 8, 6), 0x1a1614, [0.02, 0.68, 0]);
    b.add('clear', K.box(0.012, 0.4, 1.12), 0xBFE3EA, [0.345, 1.03, 0], [0, 0, 0.44]); b.add('metal', K.cap(0.016, 1.14, 6), CH, [0.262, 1.212, 0], [PI / 2, 0, 0]); b.add('metal', K.cap(0.014, 1.16, 6), CH, [0.43, 0.86, 0], [PI / 2, 0, 0]);
    b.add('matte', K.rbox(0.34, 0.13, 1.22, 0.06), 0x231d1a, [-0.68, 0.905, 0]);
    // nose, tail
    b.add('metal', K.rbox(0.03, 0.2, 0.64, 0.09), CH, [1.648, 0.5, 0]); b.add('matte', K.rbox(0.03, 0.14, 0.58, 0.065), 0x121211, [1.657, 0.5, 0]); for (i = -3; i <= 3; i++) b.add('metal', K.box(0.012, 0.12, 0.012), CH, [1.674, 0.5, i * 0.075]);
    b.add('metal', K.cap(0.034, 1.16, 8), CH, [1.71, 0.37, 0], [PI / 2, 0, 0]); b.add('metal', K.cap(0.034, 1.16, 8), CH, [-1.71, 0.37, 0], [PI / 2, 0, 0]);
    b.add('satin', K.rbox(0.015, 0.1, 0.3, 0.006), 0xF7F1E0, [-1.66, 0.47, 0]);
    // luggage rack with a case on the boot
    mirrorPair(function (s) { b.add('metal', K.cap(0.012, 0.5, 6), CH, [-1.14, 0.87, s * 0.22], [0, 0, PI / 2 + 0.07]); });
    [-1.36, -1.14, -0.92].forEach(function (x, k) { b.add('metal', K.cap(0.011, 0.5, 6), CH, [x, 0.855 + k * 0.016, 0], [PI / 2, 0, 0]); });
    b.add('satin', K.rbox(0.44, 0.17, 0.62, 0.035), 0xB37F4C, [-1.14, 0.975, 0], [0, 0, 0.07]); b.add('matte', K.box(0.45, 0.175, 0.035), 0x4a3423, [-1.14, 0.975, 0.16], [0, 0, 0.07]); b.add('matte', K.box(0.45, 0.175, 0.035), 0x4a3423, [-1.14, 0.975, -0.16], [0, 0, 0.07]);
    liners(b, R, ra, 0.27, W, [1.05, -1.02]);
    return finish(L, b, R, 0.22, 1.05, -1.02, W - 0.125, { kind: 'wire', rim: 0xD8D8D8, rimMat: 'metal' });
  }

  K.vehicles = { van: buildVan, suv: buildSUV, convertible: buildConv };
})();
