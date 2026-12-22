// Draws Emberfell (global THREE). One volcano for all nine holes, from the same maps the ball plays on (ember-land.js): the ground
// is triangulated here, finest by the play; the cliffs are real basalt columns, a prism a honeycomb cell; lava, sea, trees, smoke and
// the lodge come packed in assets/emberfell/*.bin. The light was worked out ahead of time (light.bin: how high the shade reaches, open
// sky, the lava's glow), so there is no shadow pass; the game's own lights only touch the ball, the pin and the markers. Shaders:
// ember-shaders.js. Course axes (X east, Y north, Z up) under one group turned into the hole's frame.
import { heights, frameMath } from './cavern.js';
import { nearHole, codeAt } from './ember-land.js';
import * as SH from './ember-shaders.js';

const LOW = matchMedia('(pointer: coarse)').matches || !!window.__lowq;
let D = null, NOW = null;
const F = (a, n) => new THREE.Float32BufferAttribute(a, n), V = v => ({ value: v });

export async function init(C) {
  const M = C.M, [X0, Y0, W, H] = M.map, n = W * H, w2 = W >> 1, h2 = H >> 1, w4 = W >> 2, h4 = H >> 2, T3 = THREE, at = f => C.url(f).href;
  const tex = (f, o = {}) => new Promise((ok, no) => new T3.TextureLoader().load(at(f), t => { if (o.rep) t.wrapS = t.wrapT = T3.RepeatWrapping; if (o.u) t.wrapS = T3.RepeatWrapping; if (o.flip === false) t.flipY = false; if (o.plain) { t.generateMipmaps = false; t.minFilter = T3.LinearFilter; } else t.anisotropy = LOW ? 4 : 8; ok(t); }, undefined, no));
  const [lb, cb, vb, sb, rb, mask, alb, cd, gd, td, tuf, sky, crust, plume, steam, wisp] = await Promise.all([C.bytes('light.bin'), C.bytes('cols.bin'), C.bytes('lava.bin'), C.bytes('sea.bin'), C.bytes('rocks.bin'), tex('mask.png', { flip: false, plain: 1 }), tex('albedo.webp', { flip: false }), tex('cliff_d.webp', { rep: 1 }), tex('ground_d.webp', { rep: 1 }), tex('turf_d.webp', { rep: 1 }), tex('tuft.webp'), tex('sky.webp', { u: 1, plain: 1 }), tex('crust.webp', { rep: 1 }), tex('plume.webp'), tex('steam.webp'), tex('wisp.webp')]);
  const half = T3.DataUtils.toHalfFloat, lut = new Uint16Array(65536); for (let i = 0; i < 65536; i++) lut[i] = half(i / 100 - 40);
  const d2 = (a, w, h, f, ty, fi) => { const t = new T3.DataTexture(a, w, h, f, ty); t.minFilter = t.magFilter = fi; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const halfTex = (o, w, h) => { const q = heights(lb, o, w, h), a = new Uint16Array(w * h); for (let i = 0; i < a.length; i++) a[i] = lut[q[i]]; return d2(a, w, h, T3.RedFormat, T3.HalfFloatType, T3.LinearFilter); };
  const n2 = w2 * h2, n4 = w4 * h4, o1 = n * 2, o2 = o1 + n2 * 2, o3 = o2 + n2, g = new Uint8Array(n4 * 4); for (let i = 0; i < n4; i++) for (let c = 0; c < 4; c++) g[i * 4 + c] = lb[o3 + n4 * c + i];
  const noise = (() => { const m = 256, d = new Uint8Array(m * m * 4); let s = 77; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 2147483647 * 255; } const t = d2(d, m, m, T3.RGBAFormat, T3.UnsignedByteType, T3.LinearFilter); t.wrapS = t.wrapT = T3.RepeatWrapping; return t; })();
  const U = { uS: V(halfTex(0, W, H)), uT2: V(halfTex(o1, w2, h2)), uA: V(d2(lb.slice(o2, o3), w2, h2, T3.RedFormat, T3.UnsignedByteType, T3.LinearFilter)), uG: V(d2(g, w4, h4, T3.RGBAFormat, T3.UnsignedByteType, T3.LinearFilter)), uN: V(noise), mM: V(mask), alb: V(alb), cd: V(cd), gd: V(gd), td: V(td), tuf: V(tuf), sky: V(sky), crust: V(crust), plume: V(plume), steam: V(steam), wisp: V(wisp), lft: V(SH.leaves()),
    sun: V(new T3.Vector3(...M.sun)), cam: V(new T3.Vector3()), mapo: V(new T3.Vector4(...M.map)), uT: V(0), planL: V(0) };
  const mat = (frag, vert = SH.V0, x = {}) => { const m = new T3.ShaderMaterial({ glslVersion: T3.GLSL3, uniforms: U, vertexShader: vert, fragmentShader: SH.LIB + SH.FIN + frag, side: T3.DoubleSide, ...x }); m.toneMapped = false; return m; };
  const mats = { ground: mat(SH.ground), column: mat(SH.column, SH.V0, { side: T3.FrontSide }), lava: mat(SH.lava), fall: mat(SH.fall), sea: mat(SH.sea), tuft: mat(SH.tuft, SH.VI), tree: mat(SH.tree, SH.TV), rock: mat(SH.rock, SH.VI), built: mat(SH.built), far: mat(SH.far), smoke: mat(SH.smoke, SH.VS, { transparent: true, depthWrite: false }),
    dome: mat(SH.dome, 'out vec3 vP;out vec3 vN;out vec4 vE;void main(){vN=position;vP=position;vE=vec4(0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', { depthWrite: false }) };
  // the ground as drawn: under the columns it steps out of the way
  const gd2 = Uint16Array.from(C.G); for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; if (!C.col[k]) continue; let m = 65535; for (let b = -W; b <= W; b += W) for (let a = -1; a < 2; a++) m = Math.min(m, C.G[k + b + a]); gd2[k] = Math.max(0, m - 45); }
  D = { C, M, U, mats, cb, vb, sb, G: gd2, rocks: JSON.parse(new TextDecoder().decode(rb)) }; D.geos = shapes(); D.fixed = fixed();
  return D;
}

/* ---------- shapes drawn many times ---------- */
const geoOf = (P, Uv, N, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', F(P, 3)); g.setAttribute('uv', F(Uv, 2)); g.setAttribute('normal', F(N, 3)); g.setIndex(I); return g; };
function shapes() {
  const cards = k => { const P = [], Uv = [], N = [], I = []; for (let i = 0; i < k; i++) { const a = i / k * Math.PI, c = Math.cos(a) / 2, s = Math.sin(a) / 2, b = P.length / 3; P.push(-c, -s, 0, c, s, 0, -c, -s, 1, c, s, 1); Uv.push(0, 0, 1, 0, 0, 1, 1, 1); for (let j = 0; j < 4; j++) N.push(-s * 2, c * 2, 0.9); I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } return geoOf(P, Uv, N, I); };
  // an ʻōhiʻa: several leaning stems under flat-topped clumps of leaf. q: leaf cards a clump
  const tree = (f, q, big, limbs) => {
    let s = 5 + f * 977; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, P = [], Uv = [], N = [], A = [], I = [], lob = [], nl = 6 + f;
    const limb = (a, b, r0, r1) => { const k = P.length / 3, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d); let u = [d[1], -d[0], 0]; const lu = Math.hypot(...u); u = lu < 0.01 ? [1, 0, 0] : u.map(v => v / lu); const w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]].map(v => v / L), m = limbs ? 5 : 3;
      for (let i = 0; i <= m; i++) { const t = i / m * 6.283, c = Math.cos(t), e = Math.sin(t), n = [0, 1, 2].map(j => u[j] * c + w[j] * e); for (const [o, R] of [[a, r0], [b, r1]]) { P.push(o[0] + n[0] * R, o[1] + n[1] * R, o[2] + n[2] * R); N.push(...n); Uv.push(-1, 0); A.push(0, 0, 0); } if (i < m) I.push(k + i * 2, k + i * 2 + 1, k + i * 2 + 2, k + i * 2 + 2, k + i * 2 + 1, k + i * 2 + 3); } };
    limb([0, 0, 0], [0.02, 0.01, 0.36], 0.026, 0.017);
    for (let i = 0; i < nl; i++) { const a = i / nl * 6.283 + r(), e = i === 0 ? 0.04 : 0.20 + 0.18 * r(), z = 0.60 + 0.26 * r() - e * 0.35, c = [Math.cos(a) * e, Math.sin(a) * e, z]; lob.push([...c, 0.13 + 0.06 * r()]); const l0 = 0.20 + 0.14 * r(); if (limbs) limb([0.012, 0.006, l0], [c[0] * 0.85, c[1] * 0.85, z - 0.03], 0.012, 0.004); }
    for (const [lx, ly, lz, lr] of lob) for (let i = 0; i < q; i++) {
      const t = r() * 6.283, zz = r() * 1.6 - 0.6, k = Math.sqrt(Math.max(0, 1 - zz * zz)), n = [k * Math.cos(t), k * Math.sin(t), zz], rr = lr * (0.55 + 0.5 * r()), o = [lx + n[0] * rr * 1.2, ly + n[1] * rr * 1.2, lz + n[2] * rr * 0.72], sz = (0.075 + 0.05 * r()) * big;
      let a = [r() - 0.5, r() - 0.5, (r() - 0.5) * 0.8]; const la = Math.hypot(...a); a = a.map(v => v / la); let b = [a[1] * n[2] - a[2] * n[1], a[2] * n[0] - a[0] * n[2], a[0] * n[1] - a[1] * n[0]]; const lb = Math.hypot(...b) || 1; b = b.map(v => v / lb);
      const kk = P.length / 3, v = (r() * 4) | 0, ux = (v % 2) * 0.5, uy = (v >> 1) * 0.5, rnd = r(); let out = [o[0] * 1.1, o[1] * 1.1, (o[2] - 0.55) * 1.5]; const lg = Math.hypot(...out) || 1; out = out.map(e => e / lg);
      const nn = [n[0] * 0.55 + out[0] * 0.6, n[1] * 0.55 + out[1] * 0.6, n[2] * 0.55 + out[2] * 0.6 + 0.12], ln = Math.hypot(...nn), dp = Math.min(1, Math.max(0.12, Math.hypot(o[0], o[1]) * 1.5 + (o[2] - 0.46) * 1.7));
      for (const [i0, j0] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { P.push(o[0] + (a[0] * i0 + b[0] * j0) * sz, o[1] + (a[1] * i0 + b[1] * j0) * sz, o[2] + (a[2] * i0 + b[2] * j0) * sz); N.push(...nn.map(e => e / ln)); Uv.push(ux + (i0 + 1) / 4, uy + (j0 + 1) / 4); A.push(dp, rnd, 0); }
      I.push(kk, kk + 1, kk + 2, kk + 2, kk + 1, kk + 3);
    }
    const g = geoOf(P, Uv, N, I); g.setAttribute('aN', F(A, 3)); return g;
  };
  const stone = b => { const g = new THREE.BufferGeometry(); g.setAttribute('position', F(b.p, 3)); g.setAttribute('uv', F(new Float32Array(b.p.length / 3 * 2), 2)); g.setIndex(b.i); g.computeVertexNormals(); return g; };
  return { tuft: cards(2), tree: [0, 1, 2].map(f => tree(f, 16, 1, true)), mid: [0, 1, 2].map(f => tree(f, 5, 1.7, false)), far: [0, 1, 2].map(f => tree(f, 2, 2.5, false)), rock: D.rocks.map(stone), rockFar: new THREE.DodecahedronGeometry(0.42, 0).toNonIndexed() };
}

/* ---------- what is the same on every hole: columns, lava, the sea, the lodge, smoke ---------- */
function fixed() {
  const { M, C, mats, cb, vb, sb } = D, out = [], [X0, Y0, W, H] = M.map;
  const put = (g, m, name) => { g.computeBoundingSphere(); g.userData.keep = true; const o = new THREE.Mesh(g, m); o.name = name; out.push(o); return o; };
  const A = a => new THREE.BufferAttribute(a, 1).array;
  {   // the columns, in blocks of 200 m
    const n = M.cols, R = new Uint16Array(cb.slice(0, n * 12).buffer), v = new Int8Array(cb.buffer, cb.byteOffset + n * 12, M.corners * 2), m = M.corners, tile = new Map(); let c = 0;
    for (let i = 0; i < n; i++) {
      const x = R[i] / 25 + X0, y = R[n + i] / 25 + Y0, z = R[2 * n + i] / 100 - 40, lo = R[3 * n + i] / 100 - 40, k = R[4 * n + i], bits = R[5 * n + i], q = Math.floor((x - X0) / 200) * 50 + Math.floor((y - Y0) / 200); if (!tile.has(q)) tile.set(q, { P: [], N: [], E: [], I: [] });
      const t = tile.get(q), id = (i * 0.618034) % 1, P = []; for (let j = 0; j < k; j++) P.push([x + v[c + j] / 20, y + v[m + c + j] / 20]); c += k;
      const b = t.P.length / 3, tilt = (id - 0.5) * 0.05; for (const p of P) { t.P.push(p[0], p[1], z + (p[0] - x) * tilt); t.N.push(0, 0, 127, 0); t.E.push(0, 0, id, 1); } for (let j = 1; j < k - 1; j++) t.I.push(b, b + j, b + j + 1);
      for (let j = 0; j < k; j++) { if (!(bits >> j & 1)) continue; const p = P[j], q2 = P[(j + 1) % k], dx = q2[0] - p[0], dy = q2[1] - p[1], l = Math.hypot(dx, dy) || 1, e = t.P.length / 3; for (const [s, u] of [[p, 0], [q2, 1]]) for (const zz of [z + (s[0] - x) * tilt, lo]) { t.P.push(s[0], s[1], zz); t.N.push(dy / l * 127, -dx / l * 127, 0, 0); t.E.push(u, z - zz, id, 0); } t.I.push(e, e + 1, e + 2, e + 2, e + 1, e + 3); }
    }
    for (const t of tile.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', F(t.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(t.N), 4, true)); g.setAttribute('aE', F(t.E, 4)); g.setIndex(t.I); put(g, mats.column, 'columns'); }
  }
  {   // what is molten
    const n = M.lava * 4, q = new Uint16Array(vb.slice().buffer), P = new Float32Array(n * 3), N = new Int8Array(n * 4), E = new Float32Array(n * 4), I = new Uint32Array(M.lava * 6);
    for (let i = 0; i < n; i++) { P[i * 3] = q[i] / 20 + X0; P[i * 3 + 1] = q[n + i] / 20 + Y0; P[i * 3 + 2] = q[2 * n + i] / 100 - 40; N[i * 4 + 2] = 127; E[i * 4] = q[3 * n + i] / 500 - 4; E[i * 4 + 1] = q[4 * n + i]; }
    for (let i = 0; i < M.lava; i++) I.set([0, 1, 2, 0, 2, 3].map(a => a + i * 4), i * 6);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aE', new THREE.BufferAttribute(E, 4)); g.setIndex(new THREE.BufferAttribute(I, 1)); put(g, mats.lava, 'lava');
  }
  {   // the lavafall in the bay
    const n = 26, m = 22, P = [], N = [], E = [], I = []; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1, t = j / (m - 1), wd = 8.5 * (1 - 0.25 * t) + 1.2 * Math.sin(t * 6); P.push(1716 + u * wd - 2 * t, 1346.2 - 13.4 * Math.sqrt(t) - 1.5 * Math.cos(u * 1.4) + 0.5 * Math.sin(u * 9), 93 - 38.5 * t ** 1.15); N.push(0, -1, 0); E.push((u + 1) / 2, -t * 3, 0, 0); if (i < n - 1 && j < m - 1) { const a = j * n + i; I.push(a, a + 1, a + n, a + n, a + 1, a + n + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', F(P, 3)); g.setAttribute('normal', F(N, 3)); g.setAttribute('aE', F(E, 4)); g.setIndex(I); put(g, mats.fall, 'lavafall');
  }
  {   // the sea: by the shore it knows how far the land is, beyond that one big sheet
    const n = M.sea * 4, q = new Uint16Array(sb.slice().buffer), P = new Float32Array(n * 3), N = new Float32Array(n * 3), E = new Float32Array(n * 4), I = []; for (let i = 0; i < n; i++) { P[i * 3] = q[i] + X0; P[i * 3 + 1] = q[n + i] + Y0; N[i * 3 + 2] = 1; E[i * 4] = q[2 * n + i] / 10 - 200; } for (let i = 0; i < n; i += 4) I.push(i, i + 1, i + 2, i, i + 2, i + 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', F(P, 3)); g.setAttribute('normal', F(N, 3)); g.setAttribute('aE', F(E, 4)); g.setIndex(I); put(g, mats.sea, 'sea');
    const f = new THREE.PlaneGeometry(26000, 26000, 8, 8); f.translate(1000, 800, 0); const e = new Float32Array(f.attributes.position.count * 4); for (let i = 0; i < e.length; i += 4) { e[i] = -120; e[i + 1] = 1; } f.setAttribute('aE', F(e, 4)); put(f, mats.sea, 'open sea');
  }
  {   // the mountain's foot past the map's edge
    const st = 40, E = []; for (let i = 0; i < W - 1; i += st) E.push([i, 0]); for (let j = 0; j < H - 1; j += st) E.push([W - 1, j]); for (let i = W - 1; i > 0; i -= st) E.push([Math.max(0, i), H - 1]); for (let j = H - 1; j > 0; j -= st) E.push([0, j]);
    const R = [0, 50, 160, 420, 1000], P = [], I = [], n = E.length; for (const r of R) for (const [i, j] of E) { const x = i + X0, y = j + Y0, dx = i <= 0 ? -1 : i >= W - 1 ? 1 : 0, dy = j <= 0 ? -1 : j >= H - 1 ? 1 : 0, z = D.G[j * W + i] / 100 - 40; P.push(x + dx * r, y + dy * r, z - (z < 0 ? 0.02 : 0.15) * r - (r ? 0 : 0.05)); }
    for (let k = 0; k < R.length - 1; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n; I.push(a, a + n, b, b, a + n, b + n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', F(P, 3)); g.setAttribute('aE', F(new Float32Array(P.length / 3 * 4), 4)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < N.count; i++) if (N.getZ(i) < 0) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); put(g, mats.far, 'foot');
  }
  {   // the lodge on the island
    const P = [], N = [], E = [], I = [], box = (c, s, rot, col, em = 0) => { const g = new THREE.BoxGeometry(...s).rotateZ(rot).translate(...c), b = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < 24; i++) E.push(...col, em); I.push(...[...g.index.array].map(i => i + b)); };
    const lx = 1826, ly = 868, rt = 97 * Math.PI / 180, lz = C.hAt(lx, ly), cs = Math.cos(rt), sn = Math.sin(rt), L = (a, b) => [lx + a * cs - b * sn, ly + a * sn + b * cs], stone = [0.12, 0.105, 0.11], roof = [0.05, 0.045, 0.048], wood = [0.14, 0.075, 0.04], win = [1.0, 0.46, 0.13];
    for (const [a, b, z, s, c, e] of [[0, 0, 2.2, [34, 10, 4.6], stone], [0, 0, 4.9, [37, 13, 0.6], roof], [-9, -1, 7, [14, 8, 3.4], stone], [-9, -1, 9, [17, 11, 0.55], roof], [13, 0, 6, [4, 4, 9], stone], [0, 5.1, 2.4, [29, 0.25, 2.6], win, 1.3], [-9, 3.1, 7, [12, 0.25, 1.9], win, 1.3], [0, -5.1, 2.4, [26, 0.25, 1.8], win, 1.3], [-17.1, 0, 2.4, [0.25, 7, 2.0], win, 1.3], [0, 8.5, 0.1, [36, 7, 0.5], wood]]) { const [x, y] = L(a, b); box([x, y, lz + z], s, rt, c, e || 0); }
    for (let i = 0; i < 8; i++) { const [x, y] = L(-15.5 + i * 31 / 7, 6); box([x, y, lz + 2.4], [0.5, 0.5, 4.8], rt, wood); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', F(P, 3)); g.setAttribute('normal', F(N, 3)); g.setAttribute('aE', F(E, 4)); g.setIndex(I); put(g, mats.built, 'lodge');
  }
  // the plume beyond the rim, the steam where the river meets the sea, and a breath over every opening
  const S = [[2330, 980, 60, 620, 880, 0, 1], [95, 772, -3, 230, 150, 1, 1]]; for (const [x, y, s] of [[1716, 1328, 1], [1450, 602, 0.62], [860, 858, 0.6], [1930, 900, 1.1], [1600, 1035, 0.8], [1890, 740, 0.7], [1100, 812, 0.7], [566, 432, 0.42], [593, 372, 0.45], [634, 316, 0.42], [1780, 1000, 0.8]]) S.push([x, y, x < 700 ? 24 : Math.max(C.hAt(x, y), 50) + 1, 38 * s, 72 * s, 2, 1]);
  for (const s of S) { const p = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), g = new THREE.InstancedBufferGeometry(); g.index = p.index; for (const a of ['position', 'uv']) g.setAttribute(a, p.attributes[a]); g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array([s[0], s[1], s[2], s[3]]), 4)); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(new Float32Array([s[4], s[5], s[6], 0]), 4)); g.instanceCount = 1; const o = new THREE.Mesh(g, mats.smoke); g.userData.keep = true; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(s[0], s[1], s[2] + s[4] / 2), Math.hypot(s[3], s[4]) / 2); o.name = 'smoke'; o.renderOrder = s[5] === 0 ? 2 : 5; o.userData.at = s; out.push(o); }
  return out;
}

/* ---------- the ground, finest where it is mown and close to the play (as sunken-world.js) ---------- */
function buildGround(near, W3) {
  const { C, M, mats, G } = D, { k: K, col, W, H, X0, Y0 } = C, used = new Uint8Array(W * H), leaves = [];
  const deep = k => K[k] === 9 && G[k] < 3600;   // under the sea, out of sight
  for (let by = 0; by + 16 < H; by += 16) for (let bx = 0; bx + 16 < W; bx += 16) {
    if (deep(by * W + bx) && deep(by * W + bx + 16) && deep((by + 16) * W + bx) && deep((by + 16) * W + bx + 16)) continue;
    const d = near(bx + 8 + X0, by + 8 + Y0), tol = d < 45 ? 0.07 : d < 90 ? 0.16 : d < 200 ? 0.4 : d < 480 ? 1.0 : 2.4, min = d < 170 ? 1 : d < 480 ? 2 : 4, st = [[bx, by, 16]];
    while (st.length) {
      const [x, y, s] = st.pop(), k = y * W + x, a = G[k], b = G[k + s], c = G[k + s * W], e = G[k + s * W + s]; let ok = true, all = true; const kc = K[k + (s >> 1) * W + (s >> 1)], t = (d < 70 && kc > 1 && kc < 8 ? 0.02 : tol) * 100;
      for (let j = 0; j <= s && (ok || all); j++) for (let i = 0; i <= s; i++) { const q = k + j * W + i, u = i / s, v = j / s; if (all && !col[q]) all = false; if (ok && Math.abs((a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + e * u) * v - G[q]) > t) ok = false; }
      if (all && s <= 4) continue;   // columns stand all over it
      if (s > min && !ok) { const g = s / 2; st.push([x, y, g], [x + g, y, g], [x, y + g, g], [x + g, y + g, g]); continue; }
      leaves.push(x, y, s); used[k] = used[k + s] = used[k + s * W] = used[k + s * W + s] = 1;
    }
  }
  const parts = new Map(); for (let l = 0; l < leaves.length; l += 3) { const k = (leaves[l] >> 8) * 64 + (leaves[l + 1] >> 8); if (!parts.has(k)) parts.set(k, []); parts.get(k).push(l); }
  const id = new Int32Array(W * H); let tris = 0;
  for (const L of parts.values()) {
    const Q = [], I = [], v = k => { if (!id[k]) { Q.push(k); id[k] = Q.length; } return id[k] - 1; };
    for (const l of L) {
      const x = leaves[l], y = leaves[l + 1], s = leaves[l + 2], k = y * W + x, ring = [];
      for (let i = 0; i < s; i++) if (!i || used[k + i]) ring.push(k + i); for (let i = 0; i < s; i++) if (!i || used[k + s + i * W]) ring.push(k + s + i * W);
      for (let i = s; i > 0; i--) if (i === s || used[k + s * W + i]) ring.push(k + s * W + i); for (let i = s; i > 0; i--) if (i === s || used[k + i * W]) ring.push(k + i * W);
      if (ring.length === 4) { const [a, b, c, d] = ring.map(v); if (Math.abs(G[ring[0]] - G[ring[2]]) < Math.abs(G[ring[1]] - G[ring[3]])) I.push(a, b, c, a, c, d); else I.push(b, c, d, b, d, a); } else { const m = v(k + (s >> 1) * W + (s >> 1)), r = ring.map(v); for (let i = 0; i < r.length; i++) I.push(m, r[i], r[(i + 1) % r.length]); }
    }
    const n = Q.length, P = new Float32Array(n * 3), N = new Int8Array(n * 4);
    for (let i = 0; i < n; i++) {
      const k = Q[i], x = k % W, y = (k - x) / W; id[k] = 0; P[i * 3] = x + X0; P[i * 3 + 1] = y + Y0; P[i * 3 + 2] = G[k] / 100 - 40;
      let gx = (G[k + (x < W - 1 ? 1 : 0)] - G[k - (x ? 1 : 0)]) / 200, gy = (G[k + (y < H - 1 ? W : 0)] - G[k - (y ? W : 0)]) / 200, l = Math.hypot(gx, gy);
      if (l > 0.9 && x > 3 && y > 3 && x < W - 4 && y < H - 4) { let u = 0, w = 0; for (let j = -3; j <= 3; j++) for (let a = -3; a <= 3; a++) { const r = a * a + j * j; if (!r || r > 10) continue; const e = G[k + j * W + a]; u += a * e; w += j * e; } const q = Math.hypot(u, w); if (q > 0) { gx = u / q * l; gy = w / q * l; } }   // a cut face looks the way it does over a few metres, not a grid step
      l = 127 / Math.hypot(gx, gy, 1); N[i * 4] = -gx * l; N[i * 4 + 1] = -gy * l; N[i * 4 + 2] = l;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aE', new THREE.BufferAttribute(new Uint8Array(n * 4), 4)); g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(I), 1) : new THREE.BufferAttribute(new Uint16Array(I), 1)); g.computeBoundingSphere();
    const o = new THREE.Mesh(g, mats.ground); o.name = 'ground'; W3.add(o); tris += I.length / 3;
  }
  return tris;
}

/* ---------- a hole ---------- */
export function build(h, k, { group }) {
  const { C, U, mats, geos } = D, f = h.frame, W = new THREE.Group(); W.matrixAutoUpdate = false; W.name = 'emberfell';
  const [rx, ry] = [f.dir[1], -f.dir[0]], [fx, fy] = f.dir, [ax, ay] = f.at;
  W.matrix.set(rx, ry, 0, -(ax * rx + ay * ry), 0, 0, 1, -f.base, -fx, -fy, 0, ax * fx + ay * fy, 0, 0, 0, 1); group.add(W); W.updateMatrixWorld(true);
  const near = nearHole(C, k); for (const o of D.fixed) W.add(o);
  let tris = buildGround(near, W); for (const o of D.fixed) tris += (o.geometry.index ? o.geometry.index.count : 0) / 3;
  const inst = (geo, L2, m, name) => {
    if (!L2.length) return; const g = new THREE.InstancedBufferGeometry(); if (geo.index) g.index = geo.index; for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]);
    const A = new Float32Array(L2.length * 4), B = new Float32Array(L2.length * 4), bb = new THREE.Box3(), v = new THREE.Vector3(); let big = 0; L2.forEach((p, i) => { A.set(p.slice(0, 4), i * 4); B.set(p.slice(4, 8), i * 4); bb.expandByPoint(v.set(p[0], p[1], p[2])); big = Math.max(big, p[4], p[5]); });
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = L2.length; g.userData.shared = true; g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += big + 2;
    const o = new THREE.Mesh(g, m); o.name = name; W.add(o);
    o.userData.placeAt = { count: L2.length, get: (i, m4) => { const p = L2[i], [w, t] = name === 'tree' ? [p[5], p[4]] : [p[4], p[5]], c = Math.cos(p[3]), s = Math.sin(p[3]); return m4.set(c * w, -s * w, 0, p[0], s * w, c * w, 0, p[1], 0, 0, t, p[2], 0, 0, 0, 1); } };   // for the flyover check
    tris += L2.length * (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
  };
  const pick = (kd, fn) => { const P = C.props[kd], out = []; for (let i = 0; i < P.length; i += 8) { const d = near(P[i], P[i + 1]); if (fn(d, i / 8, P[i + 4])) { const p = Array.from(P.subarray(i, i + 8)); p.d = d; out.push(p); } } return out; };
  const some = i => (i * 0.618034) % 1, blocks = (L2, s) => { const m = new Map(); for (const p of L2) { const q = Math.floor(p[0] / s) * 97 + Math.floor(p[1] / s); if (!m.has(q)) m.set(q, []); m.get(q).push(p); } return [...m.entries()]; };
  const trees = pick('tree', (d, i) => d < 260 || some(i) < (d < 600 ? 0.8 : 0.5)), nr = LOW ? 60 : 85;
  for (const t of [0, 1, 2]) inst(geos.tree[t], trees.filter(p => p.d < nr && p[6] === t), mats.tree, 'tree');
  for (const [q, L2] of blocks(trees.filter(p => p.d >= nr && p.d < 230), 230)) inst(geos.mid[Math.abs(q) % 3], L2, mats.tree, 'tree');
  for (const [q, L2] of blocks(trees.filter(p => p.d >= 230), 420)) inst(geos.far[Math.abs(q) % 3], L2, mats.tree, 'tree');
  for (const [, L2] of blocks(pick('tuft', (d, i) => d < (LOW ? 70 : 110)), 200)) inst(geos.tuft, L2, mats.tuft, 'tuft');
  const rocks = pick('rock', (d, i, s) => d < 60 ? s > (LOW ? 0.55 : 0) : d < 150 ? s > 0.9 : s > 1.5);
  for (const t of [0, 1, 2]) inst(geos.rock[t], rocks.filter(p => p.d < 60 && p[4] > 0.8 && p[6] === t), mats.rock, 'rock');
  for (const [, L2] of blocks(rocks.filter(p => p.d >= 60 || p[4] <= 0.8), 420)) inst(geos.rockFar, L2, mats.rock, 'rock');
  const dome = new THREE.Mesh(new THREE.SphereGeometry(6000, 32, 16), mats.dome); dome.renderOrder = -9; dome.frustumCulled = false; dome.name = 'dome'; dome.matrixAutoUpdate = false; W.add(dome);
  NOW = { h, W, tris: Math.round(tris), dome };
  return { anims: [(dt, clock) => { U.uT.value = clock % 3600; }], trees: [], tris: NOW.tris };
}
// before a frame: where the eye is, in the mountain's axes
export function eye(camera, plan) { if (!NOW) return; NOW.W.updateMatrixWorld(); camera.updateMatrixWorld(); const p = D.U.cam.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(NOW.inv ||= new THREE.Matrix4().copy(NOW.W.matrixWorld).invert()), d = NOW.dome; d.matrix.makeTranslation(p.x, p.y, p.z); d.matrixWorldNeedsUpdate = true; for (const o of D.fixed) if (o.userData.at) o.visible = !plan && Math.hypot(o.userData.at[0] - p.x, o.userData.at[1] - p.y) > 9; }
export function sunDirOf(h, out) { const s = D.M.sun, [x, z] = frameMath(h.frame).vecToHole(s[0], s[1]); return out.set(x, s[2], z).normalize(); }

/* ---------- the map and the lies ---------- */
const MAPC = ['#4a4348', '#4d5c33', '#5e9a3a', '#6aa844', '#7cc65b', '#86b85e', '#b9aeb0', '#517a35', '#ff6a1c', '#2c5a78', '#c23a10', '#2b292e', '#ff8a2a'];
export function mapPaint(T, h) {
  const { C } = D, { toCourse } = frameMath(h.frame);
  return (x, z) => { const [X, Y] = toCourse(x, z), q = C.idx(X, Y), s = T.surfaceAt(x, z); if (s === 'green') return MAPC[4]; if (s === 'sand') return X > 1100 && X < 1500 ? '#a8432a' : MAPC[6]; return C.col[q] ? '#2e292d' : C.k[q] === 0 && Math.hypot(X - 1450, Y - 602) < 125 ? '#7a3322' : MAPC[C.k[q]]; };
}
export const lieName = (h, x, z) => { const { C } = D, [X, Y] = frameMath(h.frame).toCourse(x, z), q = C.idx(X, Y); return C.col[q] ? 'Basalt' : Math.hypot(X - 1450, Y - 602) < 118 ? 'Cinder' : 'Lava rock'; };
export const wet = (h, x, z) => ({ 9: 'Into the sea', 10: 'Down the skylight', 12: 'Down the vent', 13: h.n === 4 ? 'Off the cone' : 'Off the ledge' }[codeAt(D.C, h, x, z)] || 'Into the lava');
