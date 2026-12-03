/* Mind Curator Studio — the eight step landmarks (own procedural code, three.js). No model files.
   Each one is built from rounded parts in a part bag and baked to a few meshes.
   Local axes: +z is the front (faces the road), +y up, origin on the ground at the centre. Footprint about 9 x 7. */
(function () {
  var T = window.THREE, MC = window.MC, K = MC && MC.K; if (!T || !K) return;
  var PI = Math.PI, CRM = 0xF2E9D2, DK = 0x26211c, YEL = 0xF6B51E, RED = 0xD43D2A, TEAL = 0x2F7F7A, WOOD = 0xB37F4C, STONE = 0xBDB3A0, CH = 0xDADCDE, GL = 0x1b3b42;

  function base(b, w, d, col) { b.add('matte', K.rbox(w, 0.3, d, 0.12), col || STONE, [0, 0.13, 0]); }
  function post(b, x, z, h, r, col, mat) { b.add(mat || 'matte', K.cyl(r, r, h, 10), col, [x, h / 2 + 0.2, z]); }
  function win(b, x, y, z, w, h, ry) { b.add('matte', K.rbox(w + 0.14, h + 0.14, 0.1, 0.04), CRM, [x, y, z], [0, ry || 0, 0]); b.add('glass', K.rbox(w, h, 0.12, 0.03), GL, [x, y, z], [0, ry || 0, 0]); }
  function planter(b, x, z, s) { b.add('matte', K.cyl(0.34 * s, 0.26 * s, 0.4 * s, 10), 0xB8553A, [x, 0.48 * s, z]); b.add('matte', K.blob(0.42 * s, 1, 0.3, x * 7 + z), 0x3f8a52, [x, 0.95 * s, z]); }
  function cone(b, x, z) { b.add('matte', K.box(0.42, 0.05, 0.42), DK, [x, 0.3, z]); b.add('satin', K.cone(0.16, 0.5, 10), 0xF27A1E, [x, 0.57, z]); b.add('satin', K.cyl(0.105, 0.125, 0.1, 10), 0xFFFFFF, [x, 0.55, z]); }
  function gable(w, h, d) { var s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); var g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); g.deleteAttribute('uv'); return g; }

  /* 0 Understand: a corner cafe, where the first conversation happens */
  function understand() {
    var b = new K.Bag(), i; base(b, 8.6, 6.4);
    b.add('matte', K.rbox(5.2, 3.3, 3.8, 0.1), CRM, [-1.2, 1.9, -0.8]);
    b.add('matte', K.rbox(5.5, 0.22, 4.1, 0.08), 0xE2D6B8, [-1.2, 3.62, -0.8]);
    b.add('matte', gable(5.6, 1.5, 4.3), 0xB8553A, [-1.2, 3.7, -0.8]); b.add('matte', K.rbox(0.5, 1.2, 0.5, 0.05), 0x9c4630, [0.4, 4.3, -1.6]); b.add('matte', K.rbox(0.62, 0.12, 0.62, 0.04), DK, [0.4, 4.92, -1.6]);
    b.add('matte', K.rbox(1.0, 2.0, 0.12, 0.05), 0x2F6F6A, [-2.7, 1.28, 1.12]); b.add('glass', K.rbox(0.62, 0.8, 0.14, 0.03), GL, [-2.7, 1.72, 1.13]); b.add('metal', K.sph(0.06, 8, 6), 0xE8C25A, [-2.36, 1.25, 1.2]);
    win(b, -0.5, 1.95, 1.12, 1.9, 1.3); b.add('matte', K.box(0.06, 1.3, 0.14), CRM, [-0.5, 1.95, 1.13]);
    win(b, 1.42, 2.0, -0.8, 1.5, 1.1, PI / 2);
    for (i = 0; i < 7; i++) b.add('satin', K.rbox(0.62, 0.1, 1.5, 0.04), i % 2 ? CRM : TEAL, [-3.26 + i * 0.62, 2.95, 1.75], [0.42, 0, 0]);
    b.add('matte', K.rbox(4.4, 0.12, 0.12, 0.04), TEAL, [-1.4, 2.62, 2.42]);
    b.add('matte', K.rbox(2.6, 0.5, 0.1, 0.05), DK, [-1.2, 3.3, 1.14]); b.add('glow', K.rbox(1.9, 0.1, 0.04, 0.02), 0xFFE9B0, [-1.2, 3.36, 1.2]); b.add('glow', K.rbox(1.2, 0.07, 0.04, 0.02), 0xFFE9B0, [-1.2, 3.2, 1.2]);
    post(b, 2.7, 1.5, 0.95, 0.06, DK); b.add('matte', K.cyl(0.36, 0.36, 0.05, 16), DK, [2.7, 0.3, 1.5]); b.add('satin', K.cyl(0.72, 0.72, 0.07, 24), WOOD, [2.7, 1.24, 1.5]);
    [-1, 1].forEach(function (s) {
      b.add('satin', K.rbox(0.5, 0.07, 0.5, 0.03), TEAL, [2.7 + s * 1.05, 0.82, 1.5]); b.add('satin', K.rbox(0.07, 0.66, 0.5, 0.03), TEAL, [2.7 + s * 1.28, 1.18, 1.5], [0, 0, -s * 0.1]);
      [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(function (q) { post(b, 2.7 + s * 1.05 + q[0], 1.5 + q[1], 0.6, 0.028, DK); });
      b.add('satin', K.cyl(0.085, 0.065, 0.13, 12), 0xFFFFFF, [2.7 + s * 0.3, 1.34, 1.5 + s * 0.1]); b.add('satin', K.cyl(0.13, 0.13, 0.02, 12), 0xFFFFFF, [2.7 + s * 0.3, 1.285, 1.5 + s * 0.1]);
    });
    post(b, 2.7, 1.5, 3.1, 0.035, CH, 'metal'); b.add('satin', K.cone(1.55, 0.6, 8), YEL, [2.7, 3.3, 1.5]); b.add('satin', K.sph(0.07, 8, 6), CRM, [2.7, 3.64, 1.5]);
    post(b, 3.7, -1.6, 3.0, 0.06, DK); b.add('satin', K.rbox(1.9, 1.2, 0.2, 0.09), YEL, [3.7, 3.6, -1.6]); b.add('satin', K.cone(0.22, 0.4, 4), YEL, [3.2, 2.92, -1.6], [0, PI / 4, PI]);
    [-0.45, 0, 0.45].forEach(function (x) { b.add('matte', K.sph(0.13, 10, 8), DK, [3.7 + x, 3.6, -1.48]); });
    planter(b, -3.7, 1.7, 1); planter(b, 0.9, 1.7, 0.9); planter(b, -4.0, -2.2, 1.2);
    return b.build();
  }

  /* 1 Free Sample: a big easel with a homepage on it, lit, with a gift box */
  function sample() {
    var b = new K.Bag(), i; base(b, 8.2, 5.6, 0x8a6a4a);
    b.push([0, 0, -0.4], [-0.16, 0, 0]);
    b.add('satin', K.rbox(6.4, 4.2, 0.22, 0.08), WOOD, [0, 3.2, 0]); b.add('satin', K.rbox(6.0, 3.8, 0.1, 0.04), 0xFBF6EA, [0, 3.2, 0.12]);
    b.add('satin', K.rbox(6.0, 0.36, 0.06, 0.03), 0xE9DFC8, [0, 4.92, 0.18]); [-2.7, -2.45, -2.2].forEach(function (x, k) { b.add('matte', K.sph(0.07, 8, 6), [RED, YEL, 0x4FA36A][k], [x, 4.92, 0.22]); });
    b.add('satin', K.rbox(2.9, 0.24, 0.06, 0.02), 0xD9CFB8, [0.6, 4.92, 0.22]);
    b.add('satin', K.rbox(5.4, 1.5, 0.06, 0.05), TEAL, [0, 3.72, 0.2]); b.add('satin', K.rbox(2.6, 0.26, 0.05, 0.03), CRM, [-1.0, 4.02, 0.25]); b.add('satin', K.rbox(1.8, 0.18, 0.05, 0.03), 0x9fd0c8, [-1.4, 3.66, 0.25]);
    b.add('satin', K.rbox(1.05, 0.34, 0.07, 0.1), YEL, [-1.78, 3.24, 0.26]); b.add('satin', K.sph(0.5, 16, 12), YEL, [1.6, 3.72, 0.2], null, [1, 1, 0.12]);
    for (i = 0; i < 3; i++) { b.add('satin', K.rbox(1.6, 0.9, 0.05, 0.05), [0xF3C9A0, 0xBFDCD3, 0xF2DE9A][i], [-1.9 + i * 1.9, 2.3, 0.2]); b.add('satin', K.rbox(1.2, 0.1, 0.05, 0.02), 0xCFC5AE, [-2.1 + i * 1.9, 1.66, 0.2]); }
    b.add('metal', K.rbox(6.7, 0.16, 0.5, 0.05), 0xC79A5E, [0, 1.06, 0.2]);
    b.pop();
    [-2.3, 2.3].forEach(function (x) { b.add('satin', K.rbox(0.22, 5.9, 0.22, 0.06), WOOD, [x, 2.9, -0.05], [-0.16, 0, 0]); });
    b.add('satin', K.rbox(0.22, 5.4, 0.22, 0.06), 0x9a6c40, [0, 2.55, -1.75], [0.42, 0, 0]); b.add('satin', K.rbox(4.9, 0.18, 0.18, 0.05), 0x9a6c40, [0, 0.95, -0.25]);
    [-3.2, 3.2].forEach(function (x) { b.add('matte', K.cyl(0.26, 0.3, 0.14, 12), DK, [x, 0.34, 1.9]); post(b, x, 1.9, 0.42, 0.04, DK); b.add('matte', K.cyl(0.2, 0.14, 0.4, 12), DK, [x, 0.74, 1.8], [-0.95, 0, 0]); b.add('glow', K.cyl(0.17, 0.17, 0.03, 12), 0xFFF2C4, [x, 0.86, 1.64], [-0.95, 0, 0]); });
    b.add('satin', K.rbox(1.1, 0.9, 1.1, 0.06), RED, [2.2, 0.72, 1.6], [0, 0.4, 0]); b.add('satin', K.rbox(1.2, 0.24, 1.2, 0.05), 0xE4543F, [2.2, 1.26, 1.6], [0, 0.4, 0]);
    b.add('satin', K.rbox(0.22, 1.16, 1.22, 0.03), YEL, [2.2, 0.8, 1.6], [0, 0.4, 0]); b.add('satin', K.rbox(1.22, 1.16, 0.22, 0.03), YEL, [2.2, 0.8, 1.6], [0, 0.4, 0]);
    b.add('satin', K.tor(0.2, 0.06, 6, 14), YEL, [2.02, 1.52, 1.6], [0, 0.4, 0.5]); b.add('satin', K.tor(0.2, 0.06, 6, 14), YEL, [2.38, 1.52, 1.6], [0, 0.4, -0.5]);
    planter(b, -3.5, 0.6, 1);
    return b.build();
  }

  /* 2 Quote: a giant clipboard with the written quote, a pen and an ink stamp */
  function quote() {
    var b = new K.Bag(), i; base(b, 8.0, 5.6);
    b.push([-0.6, 0.3, -0.5], [-0.3, 0.12, 0]);
    b.add('satin', K.rbox(4.2, 5.6, 0.24, 0.1), WOOD, [0, 2.9, 0]); b.add('satin', K.rbox(3.7, 4.8, 0.06, 0.03), 0xEFE8D6, [0.07, 2.69, 0.13], [0, 0, 0.02]); b.add('satin', K.rbox(3.7, 4.8, 0.08, 0.03), 0xFBF7EC, [0, 2.75, 0.17]);
    b.add('metal', K.rbox(1.7, 0.5, 0.2, 0.08), CH, [0, 5.42, 0.22]); b.add('metal', K.tor(0.24, 0.06, 6, 14), CH, [0, 5.78, 0.2]); b.add('metal', K.rbox(2.2, 0.16, 0.16, 0.05), 0xB9BCC0, [0, 5.18, 0.26]);
    b.add('matte', K.rbox(1.9, 0.26, 0.04, 0.02), DK, [-0.7, 4.55, 0.22]);
    for (i = 0; i < 5; i++) { b.add('matte', K.rbox(i % 2 ? 2.0 : 2.5, 0.1, 0.04, 0.02), 0x9b9484, [-0.45 - (i % 2 ? 0.25 : 0), 3.95 - i * 0.42, 0.22]); b.add('matte', K.rbox(0.55, 0.1, 0.04, 0.02), 0x5c564b, [1.25, 3.95 - i * 0.42, 0.22]); }
    b.add('matte', K.rbox(3.2, 0.03, 0.04, 0.01), DK, [0, 1.95, 0.22]); b.add('matte', K.rbox(0.9, 0.2, 0.04, 0.02), RED, [1.08, 1.6, 0.22]);
    [[-1.3, 1.02, 0.5], [-1.0, 1.1, -0.6], [-0.72, 1.0, 0.7], [-0.44, 1.08, -0.5], [-0.1, 0.98, 0.1]].forEach(function (q) { b.add('matte', K.cap(0.03, 0.34, 5), 0x1F4F8A, [q[0], q[1], 0.22], [0, 0, q[2] + PI / 2]); });
    b.add('satin', K.cyl(0.36, 0.36, 0.05, 20), RED, [1.05, 0.98, 0.22], [PI / 2, 0, 0]); b.add('satin', K.tor(0.28, 0.035, 5, 20), 0xF2B8AC, [1.05, 0.98, 0.26]);
    b.pop();
    b.add('satin', K.rbox(0.26, 3.4, 0.26, 0.06), 0x9a6c40, [-0.6, 1.9, -2.2], [0.5, 0, 0]);
    b.push([2.6, 0.3, 0.6], [0.0, 0.5, -0.5]);
    b.add('paint', K.cyl(0.26, 0.26, 3.1, 16), 0x1F4F8A, [0, 2.3, 0]); b.add('metal', K.cyl(0.275, 0.275, 0.16, 16), 0xE8C25A, [0, 0.82, 0]); b.add('metal', K.cyl(0.275, 0.275, 0.12, 16), 0xE8C25A, [0, 3.3, 0]);
    b.add('paint', K.cyl(0.2, 0.26, 0.5, 16), 0x1F4F8A, [0, 4.08, 0]); b.add('paint', K.sph(0.2, 12, 8), 0x1F4F8A, [0, 4.32, 0]); b.add('metal', K.rbox(0.07, 1.2, 0.1, 0.03), 0xE8C25A, [0, 3.6, 0.3]);
    b.add('metal', K.cone(0.26, 0.74, 16), 0xE8C25A, [0, 0.38, 0], [PI, 0, 0]); b.add('matte', K.cone(0.07, 0.2, 8), DK, [0, 0.1, 0], [PI, 0, 0]);
    b.pop();
    b.add('matte', K.rbox(1.5, 0.22, 1.1, 0.06), DK, [2.7, 0.4, 2.0], [0, -0.3, 0]); b.add('matte', K.rbox(1.26, 0.06, 0.86, 0.02), 0x1F4F8A, [2.7, 0.52, 2.0], [0, -0.3, 0]);
    b.add('satin', K.rbox(0.9, 0.3, 0.6, 0.06), WOOD, [-3.2, 0.44, 1.9], [0, 0.4, 0]); b.add('satin', K.lathe([[0.0, 0], [0.2, 0], [0.13, 0.25], [0.11, 0.5], [0.24, 0.7], [0.27, 0.86], [0.18, 1.0], [0, 1.04]], 14), 0x8a5a34, [-3.2, 0.58, 1.9]);
    return b.build();
  }

  /* 3 Build: scaffold around a site being built, with a tower crane */
  function build() {
    var b = new K.Bag(), i, j; base(b, 8.8, 6.2, 0xA79C88);
    b.add('satin', K.rbox(4.6, 0.5, 0.5, 0.06), DK, [-0.6, 4.9, -0.3]); [-2.5, -2.2, -1.9].forEach(function (x, k) { b.add('matte', K.sph(0.09, 8, 6), [RED, YEL, 0x4FA36A][k], [x, 4.9, -0.02]); });
    b.add('satin', K.rbox(4.6, 3.3, 0.36, 0.06), 0xFBF6EA, [-0.6, 3.0, -0.3]);
    b.add('satin', K.rbox(4.0, 1.1, 0.14, 0.05), TEAL, [-0.6, 3.8, -0.1]); b.add('satin', K.rbox(1.8, 0.2, 0.06, 0.03), CRM, [-1.4, 3.95, 0.0]); b.add('satin', K.rbox(0.8, 0.26, 0.08, 0.08), YEL, [-1.9, 3.55, 0.0]);
    b.add('satin', K.rbox(1.2, 0.9, 0.14, 0.05), 0xF3C9A0, [-2.0, 2.45, -0.1]); b.add('satin', K.rbox(1.2, 0.9, 0.14, 0.05), 0xBFDCD3, [-0.6, 2.45, -0.1]);
    b.add('matte', K.rbox(1.2, 0.9, 0.05, 0.03), 0xD8CFBA, [0.8, 2.45, -0.14]);
    b.add('satin', K.rbox(4.0, 0.18, 0.1, 0.04), 0xCFC5AE, [-0.6, 1.72, -0.1]);
    var SC = 0xC9CCD0, xs = [-3.1, -0.6, 1.9], ys = [0.3, 2.0, 3.7, 5.4];
    xs.forEach(function (x) { [0.25, 1.15].forEach(function (z) { post(b, x, z, 5.4, 0.05, SC, 'metal'); }); });
    for (j = 1; j < ys.length; j++) {
      [0.25, 1.15].forEach(function (z) { b.add('metal', K.cyl(0.04, 0.04, 5.0, 6), SC, [-0.6, ys[j], z], [0, 0, PI / 2]); });
      xs.forEach(function (x) { b.add('metal', K.cyl(0.04, 0.04, 0.9, 6), SC, [x, ys[j], 0.7], [PI / 2, 0, 0]); });
      if (j < 3) b.add('satin', K.rbox(4.9, 0.08, 0.86, 0.03), 0xC08F55, [-0.6, ys[j] + 0.06, 0.7]);
    }
    b.add('metal', K.cyl(0.035, 0.035, 3.0, 6), SC, [-1.85, 1.15, 1.15], [0, 0, 0.96]); b.add('metal', K.cyl(0.035, 0.035, 3.0, 6), SC, [0.65, 2.85, 1.15], [0, 0, -0.96]);
    [-0.2, 0.2].forEach(function (s) { b.add('metal', K.cyl(0.03, 0.03, 2.1, 6), YEL, [1.3 + s, 1.25, 1.42], [0.18, 0, 0]); }); for (i = 0; i < 6; i++) b.add('metal', K.cyl(0.022, 0.022, 0.4, 5), YEL, [1.3, 0.5 + i * 0.3, 1.56 - i * 0.055], [0, 0, PI / 2]);
    b.add('matte', K.rbox(1.2, 0.4, 1.2, 0.06), 0x6f6a60, [3.3, 0.48, -1.6]);
    [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]].forEach(function (q) { post(b, 3.3 + q[0], -1.6 + q[1], 7.6, 0.045, YEL, 'satin'); });
    for (i = 0; i < 9; i++) { b.add('satin', K.cyl(0.03, 0.03, 0.96, 5), YEL, [3.3, 1.1 + i * 0.8, -1.38], [0, 0, i % 2 ? 0.55 : -0.55]); b.add('satin', K.cyl(0.03, 0.03, 0.96, 5), YEL, [3.52, 1.1 + i * 0.8, -1.6], [i % 2 ? 0.55 : -0.55, 0, 0]); }
    b.add('satin', K.rbox(0.8, 0.7, 0.8, 0.08), YEL, [3.3, 7.6, -1.6]); b.add('glass', K.rbox(0.62, 0.36, 0.84, 0.04), GL, [3.3, 7.68, -1.6]);
    b.push([3.3, 8.1, -1.6], [0, 0.5, 0]);
    b.add('satin', K.rbox(6.6, 0.16, 0.16, 0.04), YEL, [-2.6, 0.12, 0]); b.add('satin', K.rbox(6.2, 0.1, 0.1, 0.03), YEL, [-2.5, 0.72, 0], [0, 0, -0.1]);
    for (i = 0; i < 10; i++) b.add('satin', K.cyl(0.025, 0.025, 0.7, 5), YEL, [-0.3 - i * 0.6, 0.4 - i * 0.03, 0], [0, 0, i % 2 ? 0.7 : -0.7]);
    b.add('satin', K.rbox(2.0, 0.16, 0.16, 0.04), YEL, [1.3, 0.12, 0]); b.add('matte', K.rbox(0.8, 0.6, 0.6, 0.06), 0x6f6a60, [1.9, -0.2, 0]); b.add('satin', K.cone(0.2, 1.0, 4), YEL, [0, 0.9, 0]);
    b.add('matte', K.cyl(0.012, 0.012, 3.1, 4), DK, [-4.4, -1.5, 0]); b.add('matte', K.box(0.3, 0.2, 0.26), DK, [-4.4, 0.02, 0]); b.add('metal', K.tor(0.12, 0.035, 5, 10, PI * 1.4), CH, [-4.4, -3.14, 0]);
    b.add('satin', K.rbox(1.2, 0.9, 0.14, 0.05), 0xF2DE9A, [-4.4, -3.75, 0], [0, -0.5, 0]);
    b.pop();
    for (i = 0; i < 9; i++) b.add('matte', K.rbox(0.56, 0.26, 0.3, 0.03), i % 3 ? 0xB8553A : 0xC9694B, [-3.3 + (i % 3) * 0.6 + (Math.floor(i / 3) % 2) * 0.18, 0.42 + Math.floor(i / 3) * 0.27, 2.3]);
    cone(b, 0.2, 2.5); cone(b, 2.5, 2.3); cone(b, 3.8, 1.0);
    b.add('satin', K.rbox(1.8, 0.3, 0.08, 0.03), YEL, [-1.0, 1.0, 2.6]); for (i = 0; i < 4; i++) b.add('matte', K.box(0.16, 0.31, 0.09), DK, [-1.6 + i * 0.42, 1.0, 2.6], [0, 0, 0.5]); post(b, -1.8, 2.6, 0.9, 0.04, DK); post(b, -0.2, 2.6, 0.9, 0.04, DK);
    return b.build();
  }

  /* 4 Approval: a gate with a big tick, a raised barrier and revision flags */
  function approval() {
    var b = new K.Bag(), i; base(b, 8.4, 5.4);
    [-2.5, 2.5].forEach(function (x) {
      b.add('matte', K.rbox(1.3, 0.5, 1.3, 0.08), STONE, [x, 0.5, 0]); b.add('matte', K.rbox(0.95, 4.2, 0.95, 0.07), CRM, [x, 2.8, 0]); b.add('matte', K.rbox(1.2, 0.3, 1.2, 0.07), STONE, [x, 5.0, 0]);
      for (i = 0; i < 4; i++) b.add('matte', K.rbox(0.99, 0.06, 0.99, 0.02), 0xD9CEB4, [x, 1.4 + i * 0.9, 0]);
    });
    b.add('matte', K.rbox(6.6, 0.8, 1.05, 0.1), TEAL, [0, 5.5, 0]); b.add('matte', K.rbox(6.9, 0.2, 1.25, 0.06), STONE, [0, 5.98, 0]);
    b.add('satin', K.rbox(3.4, 0.3, 0.08, 0.04), CRM, [0, 5.5, 0.54]); b.add('satin', K.rbox(3.4, 0.3, 0.08, 0.04), CRM, [0, 5.5, -0.54]);
    b.add('metal', K.cyl(1.45, 1.45, 0.3, 36), 0xE8C25A, [0, 7.4, 0], [PI / 2, 0, 0]); b.add('paint', K.cyl(1.24, 1.24, 0.34, 36), 0x2E9E63, [0, 7.4, 0], [PI / 2, 0, 0]);
    b.add('satin', K.rbox(0.9, 0.3, 0.2, 0.08), 0xFFFFFF, [-0.42, 7.16, 0.2], [0, 0, -0.78]); b.add('satin', K.rbox(1.55, 0.3, 0.2, 0.08), 0xFFFFFF, [0.3, 7.52, 0.2], [0, 0, 0.9]);
    b.add('satin', K.rbox(0.9, 0.3, 0.2, 0.08), 0xFFFFFF, [0.42, 7.16, -0.2], [0, 0, 0.78]); b.add('satin', K.rbox(1.55, 0.3, 0.2, 0.08), 0xFFFFFF, [-0.3, 7.52, -0.2], [0, 0, -0.9]);
    b.add('matte', K.rbox(0.5, 1.2, 0.5, 0.06), DK, [-1.55, 0.9, 1.0]); b.push([-1.55, 1.4, 1.3], [0, 0, 1.0]); b.add('satin', K.rbox(3.2, 0.18, 0.12, 0.04), 0xFFFFFF, [1.5, 0, 0]); for (i = 0; i < 4; i++) b.add('satin', K.rbox(0.4, 0.19, 0.13, 0.03), RED, [0.5 + i * 0.8, 0, 0]); b.pop();
    [[3.7, 1.6, YEL, 1], [3.9, 0.6, 0xE4543F, 2], [3.6, -0.6, TEAL, 3]].forEach(function (q) { post(b, q[0], q[1], 1.4 + q[3] * 0.5, 0.035, CH, 'metal'); b.add('satin', K.rbox(0.9, 0.5, 0.04, 0.02), q[2], [q[0] + 0.47, 1.3 + q[3] * 0.5, q[1]]); });
    b.add('satin', K.rbox(1.3, 0.8, 1.3, 0.08), WOOD, [-3.6, 0.68, 1.6], [0, 0.3, 0]); b.add('satin', K.cyl(0.5, 0.5, 0.1, 20), RED, [-3.6, 1.14, 1.6]); b.add('satin', K.tor(0.36, 0.04, 5, 20), 0xF2B8AC, [-3.6, 1.2, 1.6], [PI / 2, 0, 0]);
    planter(b, 3.6, -1.9, 1.1); planter(b, -3.7, -1.6, 1.1);
    return b.build();
  }

  /* 5 Go-Live: a rocket on its pad with the service tower */
  function golive() {
    var b = new K.Bag(), i, a; base(b, 8.2, 6.2, 0x9c968a);
    b.add('matte', K.cyl(2.5, 2.8, 0.5, 28), 0x7d776c, [-0.6, 0.5, 0]); b.add('matte', K.cyl(1.5, 1.5, 0.12, 28), DK, [-0.6, 0.78, 0]); b.add('satin', K.tor(2.1, 0.06, 5, 32), YEL, [-0.6, 0.77, 0], [PI / 2, 0, 0]);
    b.push([-0.6, 1.5, 0]);
    b.add('paint', K.lathe([[0.0, 6.6], [0.2, 6.45], [0.52, 5.9], [0.82, 5.1], [0.95, 4.2], [0.98, 1.2], [0.9, 0.5], [0.72, 0.0], [0, 0]], 28), 0xFBF6EA);
    b.add('paint', K.lathe([[0.0, 6.62], [0.21, 6.47], [0.535, 5.92], [0.83, 5.12], [0.84, 5.02]], 28), RED);
    b.add('paint', K.cyl(0.99, 0.99, 0.34, 28), RED, [0, 3.4, 0]); b.add('paint', K.cyl(0.99, 0.99, 0.14, 28), TEAL, [0, 1.3, 0]);
    b.add('metal', K.tor(0.36, 0.07, 8, 20), CH, [0, 4.5, 0.93]); b.add('glass', K.sph(0.33, 16, 12), 0x2b6f8a, [0, 4.5, 0.86], null, [1, 1, 0.4]);
    b.add('metal', K.tor(0.24, 0.05, 8, 16), CH, [0, 2.6, 0.98]); b.add('glass', K.sph(0.21, 12, 10), 0x2b6f8a, [0, 2.6, 0.92], null, [1, 1, 0.4]);
    for (i = 0; i < 4; i++) { a = i / 4 * PI * 2 + PI / 4; var fs = new T.Shape(); fs.moveTo(0, 0); fs.lineTo(1.05, -0.5); fs.lineTo(1.05, 0.3); fs.lineTo(0.2, 1.9); fs.lineTo(0, 1.9); fs.closePath(); var fg = new T.ExtrudeGeometry(fs, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 }); fg.translate(0.86, 0.1, -0.05); fg.deleteAttribute('uv'); b.add('paint', fg, RED, null, [0, a, 0]); }
    b.add('metal', K.lathe([[0.3, 0], [0.5, -0.56], [0.66, -0.56], [0.62, -0.5], [0.36, 0]], 20), 0x8f9296); b.add('glow', K.cyl(0.42, 0.3, 0.05, 16), 0xFFB040, [0, -0.5, 0]);
    b.pop();
    for (i = 0; i < 4; i++) { a = i / 4 * PI * 2; b.add('matte', K.rbox(0.36, 0.9, 0.36, 0.05), DK, [-0.6 + Math.cos(a) * 1.35, 1.2, Math.sin(a) * 1.35]); }
    var TW = 0xB9483A;
    [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]].forEach(function (q) { post(b, 2.4 + q[0], -0.4 + q[1], 7.2, 0.05, TW, 'satin'); });
    for (i = 0; i < 8; i++) { b.add('satin', K.cyl(0.03, 0.03, 1.15, 5), TW, [2.4, 1.2 + i * 0.85, -0.05], [0, 0, i % 2 ? 0.62 : -0.62]); b.add('satin', K.cyl(0.03, 0.03, 1.15, 5), TW, [2.75, 1.2 + i * 0.85, -0.4], [i % 2 ? 0.62 : -0.62, 0, 0]); b.add('satin', K.rbox(0.8, 0.05, 0.8, 0.02), TW, [2.4, 0.78 + i * 0.85, -0.4]); }
    b.add('satin', K.rbox(2.2, 0.14, 0.5, 0.04), TW, [1.2, 5.9, -0.3]); b.add('satin', K.rbox(1.9, 0.12, 0.4, 0.04), TW, [1.35, 3.6, -0.3]); b.add('matte', K.rbox(0.9, 0.12, 0.9, 0.04), DK, [2.4, 7.56, -0.4]);
    post(b, 2.4, -0.4, 8.4, 0.025, CH, 'metal'); b.add('glow', K.sph(0.1, 8, 6), 0xFF4B3A, [2.4, 8.64, -0.4]);
    b.add('paint', K.cap(0.55, 1.2, 12), 0xFBF6EA, [-3.3, 0.9, -1.6], [PI / 2, 0, 0]); b.add('matte', K.rbox(0.3, 0.5, 1.4, 0.05), DK, [-3.3, 0.5, -1.6]); b.add('metal', K.cyl(0.05, 0.05, 2.4, 6), CH, [-2.2, 0.7, -1.2], [0, 0.5, PI / 2]);
    b.add('matte', K.rbox(2.0, 1.1, 0.2, 0.06), DK, [-2.9, 1.5, 2.2], [0, 0.35, 0]); post(b, -3.6, 1.95, 0.8, 0.05, DK); post(b, -2.2, 2.45, 0.8, 0.05, DK);
    b.push([-2.9, 1.5, 2.2], [0, 0.35, 0]); [-0.6, 0, 0.6].forEach(function (x, k) { b.add('glow', K.rbox(0.36, 0.6, 0.04, 0.03), k === 2 ? 0x7CFF9E : 0xFFB040, [x, 0, 0.12]); }); b.pop();
    return b.build();
  }

  /* 6 Handover: a golden key on a plinth, the open door of a finished house, boxes handed over */
  function handover() {
    var b = new K.Bag(); base(b, 8.4, 5.8);
    b.add('matte', K.rbox(0.4, 5.0, 0.6, 0.06), CRM, [-3.2, 2.75, -0.8]); b.add('matte', K.rbox(0.4, 5.0, 0.6, 0.06), CRM, [-0.6, 2.75, -0.8]); b.add('matte', K.rbox(3.4, 0.5, 0.7, 0.08), CRM, [-1.9, 5.3, -0.8]);
    b.add('matte', gable(3.8, 0.9, 0.8), 0xB8553A, [-1.9, 5.55, -0.8]);
    b.add('matte', K.rbox(3.0, 0.2, 1.3, 0.06), STONE, [-1.9, 0.36, -0.2]); b.add('matte', K.rbox(3.4, 0.2, 1.7, 0.06), STONE, [-1.9, 0.2, 0.1]);
    b.push([-3.0, 0.46, -0.6], [0, 1.05, 0]); b.add('paint', K.rbox(2.2, 4.5, 0.16, 0.05), TEAL, [1.1, 2.25, 0]); b.add('paint', K.rbox(1.5, 1.5, 0.2, 0.04), 0x286b66, [1.1, 3.35, 0]); b.add('paint', K.rbox(1.5, 1.5, 0.2, 0.04), 0x286b66, [1.1, 1.25, 0]); b.add('metal', K.sph(0.13, 10, 8), 0xE8C25A, [1.95, 2.3, 0.16]); b.pop();
    b.add('glow', K.rbox(2.2, 4.4, 0.05, 0.02), 0xFFE9B0, [-1.9, 2.7, -1.0]);
    b.add('matte', K.rbox(2.2, 0.7, 1.6, 0.1), STONE, [2.2, 0.62, 0.2]); b.add('matte', K.rbox(1.8, 0.3, 1.3, 0.08), 0xD9CEB4, [2.2, 1.1, 0.2]);
    b.push([2.2, 1.3, 0.2], [0, -0.35, 0]);
    b.add('metal', K.tor(0.95, 0.3, 12, 32), 0xE8B93A, [0, 4.6, 0]); b.add('metal', K.cyl(0.24, 0.24, 3.4, 16), 0xE8B93A, [0, 2.0, 0]); b.add('metal', K.cyl(0.34, 0.34, 0.18, 16), 0xE8B93A, [0, 3.55, 0]); b.add('metal', K.cyl(0.3, 0.3, 0.14, 16), 0xE8B93A, [0, 3.2, 0]);
    b.add('metal', K.rbox(0.9, 0.34, 0.26, 0.06), 0xE8B93A, [0.5, 0.5, 0]); b.add('metal', K.rbox(0.62, 0.3, 0.26, 0.06), 0xE8B93A, [0.38, 1.0, 0]); b.add('metal', K.rbox(0.8, 0.26, 0.26, 0.06), 0xE8B93A, [0.46, 1.48, 0]);
    b.add('satin', K.rbox(0.9, 0.6, 0.05, 0.03), RED, [1.3, 4.0, 0.0], [0, 0, -0.5]); b.add('matte', K.cyl(0.012, 0.012, 0.7, 4), DK, [0.95, 4.3, 0], [0, 0, 1.0]);
    b.pop();
    [[0.3, 0.72, 1.9, 1.0, WOOD, 0.2], [1.2, 0.62, 2.3, 0.8, 0xC79A5E, -0.3], [0.5, 1.5, 1.95, 0.7, 0xD2A56B, 0.5]].forEach(function (q) { b.add('satin', K.rbox(q[3], q[3] * 0.85, q[3], 0.04), q[4], [q[0], q[1], q[2]], [0, q[5], 0]); b.add('matte', K.rbox(q[3] * 0.24, q[3] * 0.86, q[3] * 1.01, 0.02), 0xE9DFC8, [q[0], q[1], q[2]], [0, q[5], 0]); });
    planter(b, -3.8, 1.2, 1.1); planter(b, -0.1, 0.4, 0.9); planter(b, 3.7, 1.9, 1);
    return b.build();
  }

  /* 7 After-Care: a small service garage with a wrench sign */
  function aftercare() {
    var b = new K.Bag(), i; base(b, 8.6, 6.2, 0x9c968a);
    b.add('matte', K.rbox(6.0, 3.4, 3.8, 0.1), CRM, [-0.8, 2.0, -0.8]); b.add('matte', K.rbox(6.4, 0.34, 4.2, 0.1), TEAL, [-0.8, 3.85, -0.8]); b.add('matte', K.rbox(6.0, 0.5, 3.8, 0.08), 0xE2D6B8, [-0.8, 4.2, -0.8]);
    b.add('matte', K.rbox(3.0, 2.7, 0.14, 0.04), 0x2a2622, [-1.9, 1.62, 1.08]);
    for (i = 0; i < 6; i++) b.add('metal', K.rbox(2.9, 0.2, 0.1, 0.03), 0xC9CCD0, [-1.9, 2.85 - i * 0.22, 1.14]);
    b.add('matte', K.rbox(3.3, 0.24, 0.3, 0.05), TEAL, [-1.9, 3.08, 1.14]);
    b.add('paint', K.rbox(0.9, 0.5, 0.45, 0.05), RED, [-1.9, 0.6, 1.5]); b.add('metal', K.rbox(0.5, 0.06, 0.1, 0.02), CH, [-1.9, 0.9, 1.5]);
    win(b, 1.0, 2.2, 1.12, 1.3, 1.1);
    b.add('matte', K.rbox(1.7, 0.34, 0.08, 0.04), DK, [1.0, 3.2, 1.14]); b.add('glow', K.rbox(1.2, 0.1, 0.04, 0.02), 0x7CFF9E, [1.0, 3.2, 1.19]);
    post(b, 1.2, -0.6, 5.6, 0.07, DK); b.add('paint', K.cyl(1.25, 1.25, 0.24, 32), YEL, [1.2, 6.4, -0.6], [PI / 2, 0, 0]); b.add('satin', K.tor(1.25, 0.08, 6, 32), DK, [1.2, 6.4, -0.48]);
    b.push([1.2, 6.4, -0.44], [0, 0, 0.78]);
    b.add('metal', K.rbox(0.28, 1.5, 0.12, 0.05), 0x3a3a38); b.add('metal', K.tor(0.3, 0.13, 6, 16, PI * 1.5), 0x3a3a38, [0, 0.86, 0], [0, 0, PI * 0.75]); b.add('metal', K.tor(0.24, 0.11, 6, 16), 0x3a3a38, [0, -0.86, 0]);
    b.pop();
    for (i = 0; i < 4; i++) b.add('matte', K.tor(0.42, 0.2, 8, 18), 0x1c1b19, [3.4, 0.5 + i * 0.38, 1.4 + (i % 2) * 0.05], [PI / 2, 0, 0]);
    b.add('paint', K.cyl(0.42, 0.42, 1.1, 16), 0x2B6F8A, [3.1, 0.84, -0.4]); b.add('metal', K.tor(0.42, 0.03, 5, 16), CH, [3.1, 1.1, -0.4], [PI / 2, 0, 0]); b.add('metal', K.tor(0.42, 0.03, 5, 16), CH, [3.1, 0.6, -0.4], [PI / 2, 0, 0]);
    b.add('satin', K.rbox(1.2, 0.8, 0.8, 0.06), 0xFFFFFF, [-4.0, 0.7, 1.7], [0, 0.3, 0]); b.add('satin', K.rbox(0.5, 0.16, 0.06, 0.02), RED, [-3.88, 0.74, 2.1], [0, 0.3, 0]); b.add('satin', K.rbox(0.16, 0.5, 0.06, 0.02), RED, [-3.88, 0.74, 2.1], [0, 0.3, 0]);
    b.add('satin', K.cyl(0.4, 0.4, 0.2, 16), RED, [0.0, 1.5, 1.2], [PI / 2, 0, 0]); b.add('matte', K.tor(0.3, 0.07, 6, 16), DK, [0.0, 1.5, 1.3]);
    planter(b, 2.3, 1.8, 1);
    return b.build();
  }

  K.landmarks = [understand, sample, quote, build, approval, golive, handover, aftercare];
})();
