/* Mind Curator Studio — 3D kit (own code, three.js). Helpers shared by the vehicles, landmarks and the world:
   noise, geometry merge with vertex colours, rounded boxes, shared materials, a code-made sky and its environment map. */
(function () {
  var T = window.THREE, MC = window.MC = window.MC || {}, K = MC.K = {};
  if (!T) return;

  /* ---------- numbers ---------- */
  K.rnd = function (seed) { var s = seed; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; };
  K.c01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  K.lerp = function (a, b, t) { return a + (b - a) * t; };
  K.ss = function (a, b, v) { var t = K.c01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  function hash(ix, iz) { var n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453; return n - Math.floor(n); }
  K.vnoise = function (x, z) {
    var ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
    var a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  };
  K.fbm = function (x, z, oct) { var s = 0, a = 0.5, f = 1, n = 0; for (var i = 0; i < (oct || 4); i++) { s += K.vnoise(x * f + i * 17.3, z * f - i * 9.1) * a; n += a; a *= 0.5; f *= 2.03; } return s / n; };

  /* ---------- colour ---------- */
  var _c = new T.Color();
  K.col = function (hex) { return new T.Color(hex); };
  K.mix = function (a, b, t) { return new T.Color(a).lerp(_c.set(b), t); };

  /* ---------- geometry ---------- */
  /* merge([{g, m, c}]) → one non-indexed geometry with position, normal and colour. Mirrored parts get their winding flipped. */
  K.merge = function (parts) {
    var n = 0, gs = [], i, j;
    for (i = 0; i < parts.length; i++) {
      var p = parts[i], g = p.g.index ? p.g.toNonIndexed() : p.g.clone();
      if (!g.attributes.normal) g.computeVertexNormals();
      if (p.m) {
        g.applyMatrix4(p.m);
        if (p.m.determinant() < 0) { var a = g.attributes.position.array, b = g.attributes.normal.array, cc = g.attributes.color ? g.attributes.color.array : null, t; for (j = 0; j < a.length; j += 9) { for (var q = 0; q < 3; q++) { t = a[j + 3 + q]; a[j + 3 + q] = a[j + 6 + q]; a[j + 6 + q] = t; t = b[j + 3 + q]; b[j + 3 + q] = b[j + 6 + q]; b[j + 6 + q] = t; if (cc) { t = cc[j + 3 + q]; cc[j + 3 + q] = cc[j + 6 + q]; cc[j + 6 + q] = t; } } } }
      }
      n += g.attributes.position.count; gs.push(g);
    }
    var pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), o = 0;
    for (i = 0; i < gs.length; i++) {
      var gg = gs[i], cnt = gg.attributes.position.count, c = parts[i].c;
      pos.set(gg.attributes.position.array, o * 3); nor.set(gg.attributes.normal.array, o * 3);
      if (gg.attributes.color && c == null) col.set(gg.attributes.color.array.subarray(0, cnt * 3), o * 3);
      else { var cl = c && c.isColor ? c : _c.set(c == null ? 0xffffff : c), r = cl.r, gr = cl.g, bl = cl.b, k = gg.attributes.color ? gg.attributes.color.array : null; for (j = 0; j < cnt; j++) { var s = (o + j) * 3; col[s] = r * (k ? k[j * 3] : 1); col[s + 1] = gr * (k ? k[j * 3 + 1] : 1); col[s + 2] = bl * (k ? k[j * 3 + 2] : 1); } }
      o += cnt; gg.dispose();
    }
    var out = new T.BufferGeometry();
    out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3)); out.setAttribute('color', new T.BufferAttribute(col, 3));
    return out;
  };
  /* rounded box, centred, w along x, h along y, d along z */
  K.rbox = function (w, h, d, r, seg) {
    r = Math.min(r == null ? 0.05 : r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001); var iw = w / 2 - r, ih = h / 2 - r, rc = Math.min(r * 0.6, iw, ih), s = new T.Shape();
    s.moveTo(-iw + rc, -ih); s.lineTo(iw - rc, -ih); s.absarc(iw - rc, -ih + rc, rc, -Math.PI / 2, 0, false); s.lineTo(iw, ih - rc); s.absarc(iw - rc, ih - rc, rc, 0, Math.PI / 2, false);
    s.lineTo(-iw + rc, ih); s.absarc(-iw + rc, ih - rc, rc, Math.PI / 2, Math.PI, false); s.lineTo(-iw, -ih + rc); s.absarc(-iw + rc, -ih + rc, rc, Math.PI, Math.PI * 1.5, false);
    var g = new T.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: seg || 2, curveSegments: 3, steps: 1 });
    g.translate(0, 0, -(d - 2 * r) / 2); g.deleteAttribute('uv'); return g;
  };
  K.box = function (w, h, d) { var g = new T.BoxGeometry(w, h, d); g.deleteAttribute('uv'); return g; };
  K.cyl = function (r1, r2, h, n, open) { var g = new T.CylinderGeometry(r1, r2, h, n || 12, 1, !!open); g.deleteAttribute('uv'); return g; };
  K.sph = function (r, a, b) { var g = new T.SphereGeometry(r, a || 12, b || 8); g.deleteAttribute('uv'); return g; };
  K.cap = function (r, len, n) { var g = new T.CapsuleGeometry(r, len, 3, n || 8); g.deleteAttribute('uv'); return g; };
  K.tor = function (R, r, a, b, arc) { var g = new T.TorusGeometry(R, r, a || 6, b || 16, arc == null ? Math.PI * 2 : arc); g.deleteAttribute('uv'); return g; };
  K.lathe = function (pts, n) { var g = new T.LatheGeometry(pts.map(function (p) { return new T.Vector2(p[0], p[1]); }), n || 16); g.deleteAttribute('uv'); return g; };
  K.cone = function (r, h, n, open) { var g = new T.ConeGeometry(r, h, n || 8, 1, !!open); g.deleteAttribute('uv'); return g; };
  /* lumpy ball: icosphere pushed in and out by noise, soft normals */
  K.blob = function (r, detail, amp, seed, sy) {
    var g = new T.IcosahedronGeometry(1, detail == null ? 1 : detail), p = g.attributes.position, nrm = g.attributes.normal, v = new T.Vector3(); g.deleteAttribute('uv'); seed = seed || 0;
    for (var i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); var k = 1 + (K.fbm(v.x * 1.7 + seed, v.y * 1.7 + v.z * 1.3 - seed, 2) - 0.5) * 2 * (amp == null ? 0.25 : amp); nrm.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, v.x * k * r, v.y * k * r * (sy || 1), v.z * k * r); }
    return g;
  };
  /* paint a top-lit gradient into the colour attribute (fake ambient shade): bottom × lo, top × hi */
  K.shade = function (g, lo, hi, tint) {
    g.computeBoundingBox(); var p = g.attributes.position, y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y, c = new Float32Array(p.count * 3), t = tint ? _c.set(tint) : null;
    for (var i = 0; i < p.count; i++) { var k = K.lerp(lo, hi, (p.getY(i) - y0) / Math.max(1e-5, y1 - y0)); c[i * 3] = k * (t ? t.r : 1); c[i * 3 + 1] = k * (t ? t.g : 1); c[i * 3 + 2] = k * (t ? t.b : 1); }
    g.setAttribute('color', new T.BufferAttribute(c, 3)); return g;
  };

  /* ---------- part bag: collect parts by material, bake to a few meshes ---------- */
  var _e = new T.Euler(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3();
  function mx(pos, rot, scl) {
    pos = pos || [0, 0, 0]; rot = rot || [0, 0, 0]; if (scl == null) scl = 1; if (typeof scl === 'number') scl = [scl, scl, scl];
    return new T.Matrix4().compose(_p.set(pos[0], pos[1], pos[2]), _q.setFromEuler(_e.set(rot[0], rot[1], rot[2])), _s.set(scl[0], scl[1], scl[2]));
  }
  K.mx = mx;
  function Bag() { this.p = {}; this.st = [new T.Matrix4()]; }
  Bag.prototype.add = function (mat, geo, col, pos, rot, scl) { (this.p[mat] = this.p[mat] || []).push({ g: geo, m: this.st[this.st.length - 1].clone().multiply(mx(pos, rot, scl)), c: col }); return this; };
  Bag.prototype.push = function (pos, rot, scl) { this.st.push(this.st[this.st.length - 1].clone().multiply(mx(pos, rot, scl))); return this; };
  Bag.prototype.pop = function () { this.st.pop(); return this; };
  Bag.prototype.build = function (g) {
    g = g || new T.Group();
    for (var k in this.p) { var m = new T.Mesh(K.merge(this.p[k]), K.M[k]); m.castShadow = k !== 'glow'; m.receiveShadow = k === 'matte' || k === 'satin'; m.userData.mat = k; g.add(m); }
    return g;
  };
  K.Bag = Bag;

  /* ---------- shared materials ---------- */
  K.M = {};
  K.makeMaterials = function () {
    var M = K.M;
    M.matte = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0 });
    M.satin = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.05 });
    M.metal = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 1 });
    M.paint = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.12, clearcoat: 1, clearcoatRoughness: 0.07, envMapIntensity: 1.15 });
    M.glass = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.05, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.7 });
    M.clear = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.38, envMapIntensity: 1.8, depthWrite: false, side: T.DoubleSide });
    M.glow = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    M.clay = new T.MeshStandardMaterial({ color: 0xF1E8D2, roughness: 0.74, metalness: 0 });
    return M;
  };

  /* ---------- sky: one gradient shader for the dome, and a small scene rendered into the environment map ---------- */
  var SKY_V = 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; }';
  var SKY_F = 'uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uSun; uniform vec3 uSunCol; uniform float uGlow; varying vec3 vD;\n' +
    'void main(){ vec3 d = normalize(vD); float h = clamp(d.y, 0.0, 1.0); vec3 c = mix(uHor, uTop, pow(h, 0.55));\n' +
    ' float s = max(dot(d, normalize(uSun)), 0.0); c += uSunCol * (pow(s, 900.0) * 6.0 * uGlow + pow(s, 24.0) * 0.22 * uGlow + pow(s, 4.0) * 0.08);\n' +
    ' gl_FragColor = vec4(c, 1.0);\n #include <tonemapping_fragment>\n #include <colorspace_fragment>\n }';
  K.skyMaterial = function (top, hor, sun, glow) {
    return new T.ShaderMaterial({ uniforms: { uTop: { value: new T.Color(top) }, uHor: { value: new T.Color(hor) }, uSun: { value: sun.clone().normalize() }, uSunCol: { value: new T.Color(0xfff2d8) }, uGlow: { value: glow == null ? 1 : glow } },
      vertexShader: SKY_V, fragmentShader: SKY_F, side: T.BackSide, depthWrite: false, depthTest: false, fog: false });
  };
  K.makeEnv = function (renderer, sunDir) {
    var s = new T.Scene(), sky = new T.Mesh(new T.SphereGeometry(50, 32, 16), K.skyMaterial(0x5fa3d9, 0xdfeaf0, sunDir, 0)); sky.material.toneMapped = false; s.add(sky);
    var ground = new T.Mesh(new T.CircleGeometry(49, 24), new T.MeshBasicMaterial({ color: 0x6f7a52 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -1.2; s.add(ground);
    var sun = new T.Mesh(new T.SphereGeometry(4.2, 16, 12), new T.MeshBasicMaterial({ color: new T.Color(14, 12.5, 10) })); sun.position.copy(sunDir).normalize().multiplyScalar(44); s.add(sun);
    var cm = new T.MeshBasicMaterial({ color: new T.Color(1.9, 1.9, 1.95) }), r = K.rnd(5);
    for (var i = 0; i < 9; i++) { var a = i / 9 * Math.PI * 2 + r(), c = new T.Mesh(new T.SphereGeometry(1, 10, 8), cm); c.position.set(Math.cos(a) * 40, 9 + r() * 14, Math.sin(a) * 40); c.scale.set(7 + r() * 7, 1.6 + r() * 1.4, 4 + r() * 3); c.lookAt(0, c.position.y, 0); s.add(c); }
    var pm = new T.PMREMGenerator(renderer), rt = pm.fromScene(s, 0.02); pm.dispose();
    s.traverse(function (o) { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    return rt.texture;
  };

  /* small tiling grain texture (multiplies the ground colour so close-ups are not flat) */
  K.grainTexture = function (size, lo, hi, seed, scale) {
    var cv = document.createElement('canvas'); cv.width = cv.height = size; var g = cv.getContext('2d'), im = g.createImageData(size, size), d = im.data, r = K.rnd(seed || 3), sc = scale || 6;
    for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) {
      var u = x / size, v = y / size, n = 0, w = 0, f = sc, a = 1; // tileable value noise: blend four shifted copies
      for (var o = 0; o < 3; o++) { var n1 = K.vnoise(u * f, v * f), n2 = K.vnoise((u - 1) * f, v * f), n3 = K.vnoise(u * f, (v - 1) * f), n4 = K.vnoise((u - 1) * f, (v - 1) * f); n += ((n1 * (1 - u) + n2 * u) * (1 - v) + (n3 * (1 - u) + n4 * u) * v) * a; w += a; a *= 0.5; f *= 2; }
      var k = K.lerp(lo, hi, K.c01(n / w * 1.25 - 0.12 + (r() - 0.5) * 0.1)) * 255, i = (y * size + x) * 4; d[i] = d[i + 1] = d[i + 2] = k; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); var t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; return t;
  };
})();
