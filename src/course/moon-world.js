// Draws Moonfall (global THREE). One valley for all nine holes, drawn from the same maps the ball plays on (moon-land.js): the hole
// being played at a metre a cell, the rest of the valley at four, the mountains beyond at ten and fifty; the pieces of the moon come
// packed in assets/moonfall/mesh.bin with their light. No shadow pass and no real light on the land: the game's own sun and sky only
// light the ball, the pin and the markers. Shaders: moon-shaders.js. Everything is in land axes (Z up) under one group turned into
// the hole's frame. The way a height map is cut into triangles is the Fold's.
import { heights, frameMath } from './cavern.js';
import { nearHole } from './moon-land.js';
import * as SH from './moon-shaders.js';

const LOW = matchMedia('(pointer: coarse)').matches || !!window.__lowq;
let D = null, NOW = null;
const V = v => ({ value: v }), F = (a, n) => new THREE.Float32BufferAttribute(a, n);

export async function initMoon(C) {
  const M = C.M, T3 = THREE, at = f => C.url(f).href;
  const load = (f, set) => new Promise((ok, no) => new T3.TextureLoader().load(at(f), t => { t.flipY = false; set?.(t); ok(t); }, undefined, no));
  const rep = t => { t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = LOW ? 4 : 8; }, map = t => { t.generateMipmaps = false; t.minFilter = T3.LinearFilter; };
  const [mb, fb, gr, cr, xt, vn, mo, lt, mw, kd, cl, sl, mr, cp, tt, bt, tr] = await Promise.all([C.bytes('mesh.bin'), C.bytes('far.bin'), load('grain.webp', rep), load('crust.webp', rep), load('crystal.webp', rep), load('vein.webp', rep), load('moon.webp', t => { t.anisotropy = 4; }), load('light.webp', map), load('mown.png', map), load('kind.png', map), load('cliff.webp', rep), load('slate.webp', rep), load('moor.webp', rep), load('clumps.webp', t => { t.anisotropy = 4; }), load('tree.webp', t => { t.anisotropy = 4; }), load('bough.webp', t => { t.anisotropy = 4; }), fetch(at('trees.json')).then(r => r.json())]);
  const noise = (() => { const m = 256, d = new Uint8Array(m * m * 4); let s = 77; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 2147483647 * 255; } const t = new T3.DataTexture(d, m, m, T3.RGBAFormat); t.minFilter = t.magFilter = T3.LinearFilter; t.wrapS = t.wrapT = T3.RepeatWrapping; t.needsUpdate = true; return t; })();
  const U = { uN: V(noise), grT: V(gr), crT: V(cr), xtT: V(xt), vnT: V(vn), moonT: V(mo), clT: V(cl), slT: V(sl), moT: V(mr), cpT: V(cp), trT: V(tt), boT: V(bt), key: V(new T3.Vector3(...M.key)), moon: V(new T3.Vector3(...M.moon)), cam: V(new T3.Vector3()), bl: V(new T3.Vector3(0, 0, -999)), uT: V(0) };
  const uni = g => ({ ...U, uG: V(facing(g)), uL: V(null), uM: V(null), uK: V(null), box: V(new T3.Vector4(g.x0, g.y0, g.nx, g.ny)), cell: V(new T3.Vector2(g.cell, g.cell)), cut: V(new T3.Vector4(1e9, 1e9, -1e9, -1e9)) });
  const lib = SH.LIB(LOW), mat = (frag, vert = SH.V0, un = U, x = {}) => { const m = new T3.ShaderMaterial({ glslVersion: T3.GLSL3, uniforms: un, vertexShader: vert, fragmentShader: lib + SH.FIN + frag, side: T3.DoubleSide, ...x }); m.toneMapped = false; return m; };
  const wide = uni(C.wide), own = { ...U, uG: V(null), uL: V(null), uM: V(null), uK: V(null), box: V(new T3.Vector4()), cell: V(new T3.Vector2(1, 0.5)), cut: V(new T3.Vector4(1e9, 1e9, -1e9, -1e9)), tq: V(new T3.Vector2(LOW ? 72 : 124, LOW ? 0.56 : 0.44)) };
  wide.uL.value = lt; wide.uM.value = mw; wide.uK.value = kd;
  const wet = { ...U, env: V(null), envOn: V(0), mO: V(new T3.Vector3()), mA: V(new T3.Vector3()), mB: V(new T3.Vector3()), mN: V(new T3.Vector3()), mR: V(new T3.Vector4()), mE: V(null) };
  const mats = { own: mat(SH.ground(false), SH.V0, own), wide: mat(SH.ground(false), SH.V0, wide), far: mat(SH.ground(true), SH.VN), shard: mat(SH.shard, SH.VSH), water: mat(SH.water, SH.V0, wet), pine: mat(SH.pine, SH.VPINE), card: mat(SH.card, SH.VCARD), bark: mat(SH.bark, SH.VPINE), stone: mat(SH.stone, SH.VLUMP), chip: mat(SH.chip, SH.VLUMP), tuft: mat(SH.tuft, SH.VTUFT, own), thing: mat(SH.thing, SH.VTH),
    dome: mat(SH.dome, 'out vec3 vP;out vec3 vN;out vec4 vE;void main(){vN=position;vP=position;vE=vec4(0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', U, { depthWrite: false }) };
  D = { C, M, U, own, wide, wet, mb, fb, mats, load, map, geos: shapes(tr) }; D.fixed = fixed();
  return D;
}
// which way the ground faces, how high it is, and whether something lies over open ground there
function facing(g) {
  const { G, nx, ny, cell, ov } = g, n = nx * ny, half = THREE.DataUtils.toHalfFloat, a = new Uint16Array(n * 4), nl = new Uint16Array(2049), one = half(1); for (let i = 0; i < 2049; i++) nl[i] = half((i - 1024) / 1024);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const k = y * nx + x, r = x < nx - 1 ? k + 1 : k, l = x ? k - 1 : k, u = y < ny - 1 ? k + nx : k, d = y ? k - nx : k, same = q => !ov || !ov[q] === !ov[k], R = same(r) ? r : k, L = same(l) ? l : k, T = same(u) ? u : k, B = same(d) ? d : k;
    const gx = (G[R] - G[L]) / 100 / cell / Math.max(1, R - L), gy = (G[T] - G[B]) / 100 / cell / Math.max(1, (T - B) / nx), s = 1024 / Math.sqrt(1 + gx * gx + gy * gy);
    a[k * 4] = nl[Math.round(1024 - gx * s)]; a[k * 4 + 1] = nl[Math.round(1024 - gy * s)]; a[k * 4 + 2] = half(G[k] / 100 - 40); a[k * 4 + 3] = ov && ov[k] ? one : 0;
  }
  const t = new THREE.DataTexture(a, nx, ny, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

/* ---------- shapes drawn many times ---------- */
function shapes(TREES) {
  const mk = (P, N, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', F(P, 3)); g.setAttribute('normal', F(N, 3)); g.setIndex(I); g.userData.keep = true; return g; };
  // a spruce, one metre tall, grown by tools/moonfall/trees.py: each bough a card from above, folded down its middle and bent as the
  // bough sags, and one hanging under it (bough.webp)
  const spruce = T => {
    const P = [], N = [], Uv = [], I = [];
    for (const [z0, a, R, up, sag, tip, v] of T) {
      const c = Math.cos(a), t = Math.sin(a), cu = Math.cos(up * 0.8), su = Math.sin(up), big = R > 0.05, X = big ? [-0.02, 0.36, 0.7, 1.06] : [-0.02, 0.55, 1.06];
      const at = (x, y, z) => { const o = x * R * cu, q = z0 + R * (su * x - sag * x * x + tip * Math.max(x - 0.55, 0) ** 2 * 2) + z * R * 0.95; P.push(o * c - y * R * t, o * t + y * R * c, q); const h = Math.hypot(P[P.length - 3], P[P.length - 2]) || 1; N.push(P[P.length - 3] / h * 0.8, P[P.length - 2] / h * 0.8, 0.6); };
      let b = P.length / 3; for (const x of X) for (const y of [-0.54, 0, 0.54]) { at(x, y, -Math.abs(y) * 0.45); Uv.push((v + (x + 0.02) / 1.08) / 4, (0.54 - y) / 1.08 * 2 / 3); }
      for (let i = 0; i < X.length - 1; i++) for (const k of [0, 1]) { const q = b + i * 3 + k; I.push(q, q + 3, q + 4, q, q + 4, q + 1); }
      if (R < 0.03) continue; b = P.length / 3; for (const x of X) for (const z of [0.14, -0.4]) { at(x, 0, z); Uv.push((v + (x + 0.02) / 1.08) / 4, 2 / 3 + (0.14 - z) / 0.54 / 3); }
      for (let i = 0; i < X.length - 1; i++) { const q = b + i * 2; I.push(q, q + 2, q + 3, q, q + 3, q + 1); }
    }
    const g = mk(P, N, I); g.setAttribute('aU', F(Uv, 2)); return g;
  };
  // the same tree as a picture that turns to face you (tree.webp); the second pair of triangles only fills it out for the flyover check
  const card = (() => { const g = mk([-0.25, 0, 0, 0.25, 0, 0, 0.25, 0, 0.99, -0.25, 0, 0.99, 0, -0.2, 0, 0, 0.2, 0, 0, 0, 0.99], Array(21).fill(0), [0, 1, 2, 0, 2, 3, 4, 5, 6]); g.setAttribute('aU', F([-1, 0, 1, 0, 1, 1, -1, 1, 9, 9, 9, 9, 9, 9], 2)); return g; })();
  const trunk = (h, r0, r1) => { const P = [], N = [], I = []; for (const [z, r] of [[-0.03, r0], [h, r1]]) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; P.push(Math.cos(a) * r, Math.sin(a) * r, z + (z > 0.2 ? (i % 3) * 0.02 : 0)); N.push(Math.cos(a), Math.sin(a), 0.1); } for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; I.push(i, j, 6 + j, i, 6 + j, 6 + i); } return mk(P, N, I); };
  const lump = k => { const g = new THREE.BoxGeometry(1.5, 1.5, 1.5, k, k, k), p = g.attributes.position, nz = (x, y, z) => Math.sin(x * 5.1 + y * 3.7) * 0.5 + Math.sin(y * 4.3 + z * 4.9) * 0.5; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = Math.hypot(x, y, z) || 1, e = (1 + 0.16 * nz(x, y, z)) * (0.42 + 0.58 / l); p.setXYZ(i, x * e, y * e, z * e + 0.3); } g.deleteAttribute('uv'); g.userData.keep = true; return g; };
  const shardlet = seed => { let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position, at = new Map(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(); if (!at.has(k)) at.set(k, 0.68 + 0.5 * r()); const e = at.get(k); p.setXYZ(i, p.getX(i) * e, p.getY(i) * e, p.getZ(i) * e * 0.9 + 0.25); } g.deleteAttribute('uv'); g.setIndex([...Array(p.count).keys()]); g.userData.keep = true; return g; };
  const tuft = new THREE.InstancedBufferGeometry(), P = [], I = []; for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI + 0.2, c = Math.cos(a) * 0.5, t = Math.sin(a) * 0.5, b = i * 4; P.push(-c, -t, 0, c, t, 0, c, t, 1, -c, -t, 1); I.push(b, b + 1, b + 2, b, b + 2, b + 3); } P.push(-0.34, -0.3, 0.6, 0.34, -0.3, 0.6, 0.34, 0.3, 0.6, -0.34, 0.3, 0.6); I.push(12, 13, 14, 12, 14, 15); // three pictures through one root, and heather's top laid flat, so it is round from above
  const n = LOW ? 72 : 124, id = new Float32Array(n * n); for (let i = 0; i < n * n; i++) id[i] = i; tuft.setAttribute('position', F(P, 3)); tuft.setAttribute('aB', F(P, 3)); tuft.setIndex(I); tuft.setAttribute('aI', new THREE.InstancedBufferAttribute(id, 1)); tuft.instanceCount = n * n; tuft.userData.keep = true;
  return { near: TREES.map(spruce), card, trunk: (g => (g.setAttribute('aU', F(Array(24).fill(1), 2)), g))(trunk(0.9, 0.0135, 0.0022)), stub: trunk(0.45, 0.018, 0.013), rock: lump(3), rockFar: shardlet(5), tuft };
}
function copies(geo, L) {   // L: [x, y, z, turn, a, b, c, d, light, light low, sky, glow]
  const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]);
  const A = [0, 1, 2].map(() => new Float32Array(L.length * 4)); L.forEach((p, i) => A.forEach((a, q) => { for (let j = 0; j < 4; j++) a[i * 4 + j] = p[q * 4 + j]; }));
  ['aP', 'aQ', 'aR'].forEach((n, q) => g.setAttribute(n, new THREE.InstancedBufferAttribute(A[q], 4))); g.instanceCount = L.length; return g;
}

/* ---------- what is the same on every hole ---------- */
const buf = (o, A, n) => new A(D.mb.buffer.slice(D.mb.byteOffset + o, D.mb.byteOffset + o + n * A.BYTES_PER_ELEMENT));
function fixed() {
  const { M, mats, C } = D, out = [], put = (g, m, name) => { g.computeBoundingSphere(); g.userData.keep = true; const o = new THREE.Mesh(g, m); o.name = name; out.push(o); return o; };
  for (const c of M.chunks) {
    const n = c.n, p = buf(c.p, Uint16Array, n * 3), b = buf(c.b, Int8Array, n * 3), u = buf(c.u, Float32Array, n * 2), a = buf(c.a, Uint8Array, n * 4), l = buf(c.l, Uint8Array, n * 2), P = new Float32Array(n * 3), N = new Int8Array(n * 4), W = new Float32Array(n * 2), A = new Uint8Array(n * 4), L = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { for (let q = 0; q < 3; q++) { P[i * 3 + q] = c.o[q] + p[q * n + i] * c.s; N[i * 4 + q] = b[q * n + i]; } for (let q = 0; q < 4; q++) A[i * 4 + q] = a[q * n + i]; for (let q = 0; q < 2; q++) { W[i * 2 + q] = u[q * n + i]; L[i * 4 + q] = l[q * n + i]; } }
    const d = buf(c.i, Int32Array, c.m * 3), I = new Uint32Array(c.m * 3); let v = 0; for (let i = 0; i < I.length; i++) I[i] = v += d[i];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aU', new THREE.BufferAttribute(W, 2)); g.setAttribute('aA', new THREE.BufferAttribute(A, 4, true)); g.setAttribute('aL', new THREE.BufferAttribute(L, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); put(g, mats.shard, 'moon ' + c.k);
  }
  // the valley's sides and the mountains, in two rings
  let off = 0; const wd = C.wide;
  M.far.forEach(([x0, y0, st, nx, ny], ring) => {
    const n = nx * ny, G = heights(D.fb, off, nx, ny), lt = D.fb.subarray(off + n * 2, off + n * 3); off += n * 3;
    const f0 = M.far[0], hole = ring ? [f0[0] + 30, f0[1] + 30, f0[0] + (f0[3] - 1) * f0[2] - 30, f0[1] + (f0[4] - 1) * f0[2] - 30] : [wd.x0 + 4, wd.y0 + 4, wd.x0 + (wd.nx - 1) * wd.cell - 4, wd.y0 + (wd.ny - 1) * wd.cell - 4];
    const skip = (x, y, s) => x0 + x * st > hole[0] && y0 + y * st > hole[1] && x0 + (x + s) * st < hole[2] && y0 + (y + s) * st < hole[3], part = (x, y, s) => x0 + (x + s) * st > hole[0] && y0 + (y + s) * st > hole[1] && x0 + x * st < hole[2] && y0 + y * st < hole[3];
    const parts = quads(G, nx, ny, new Uint8Array(n), (x, y, s) => { if (part(x, y, s)) return -1; const d = Math.max(0, Math.hypot(x0 + (x + s / 2) * st - 200, y0 + (y + s / 2) * st) - 900); return (LOW ? 1.5 : 1) * 20 * (2.2 + d / 105); }, () => 1, skip, 32, 5);
    for (const { Q, I } of parts) {
      const m = Q.length, P = new Float32Array(m * 3), A = new Float32Array(m * 4);
      for (let i = 0; i < m; i++) { const k = Q[i], x = k % nx, y = (k - x) / nx, a = (G[k + (x < nx - 1 ? 1 : 0)] - G[k - (x ? 1 : 0)]) / 40 / st, b = (G[k + (y < ny - 1 ? nx : 0)] - G[k - (y ? nx : 0)]) / 40 / st, l = 1 / Math.sqrt(1 + a * a + b * b), X = x0 + x * st, Y = y0 + y * st, inn = X > hole[0] - st && Y > hole[1] - st && X < hole[2] + st && Y < hole[3] + st; P.set([X, Y, G[k] / 20 - 100 - (inn ? 0.7 : 0)], i * 3); A.set([-a * l, -b * l, lt[k] / 31, 0], i * 4); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aN', new THREE.BufferAttribute(A, 4)); g.setIndex(I); put(g, mats.far, 'mountains').userData.env = true;
    }
  });
  // the lake, and still water in the craters
  { const g = new THREE.BufferGeometry(), P = [-14000, -14000, 0, -1175, -14000, 0, -1175, 14000, 0, -14000, 14000, 0], I = [0, 1, 2, 0, 2, 3]; for (const [x, y, r, z] of M.pools) { const b = P.length / 3; P.push(x - r, y - r, z, x + r, y - r, z, x + r, y + r, z, x - r, y + r, z); I.push(b, b + 1, b + 2, b, b + 2, b + 3); } g.setAttribute('position', F(P, 3)); g.setIndex(I); const o = put(g, mats.water, 'water'); o.onBeforeRender = mirror; }
  { // the old observatory: a broken drum, half a dome, and the telescope still pointing at the gap
    const [ox, oy, oz] = M.obs, P = [], N = [], K = [], I = [], quad = (a, b, c, d, n, k) => { const e = P.length / 3; for (const p of [a, b, c, d]) { P.push(...p); N.push(...n); K.push(...k); } I.push(e, e + 1, e + 2, e, e + 2, e + 3); }, st = [0.20, 0.20, 0.215, 1], bz = [0.10, 0.125, 0.115, 0];
    const drum = (x, y, R, t, hf, n) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, c = [Math.cos(a), Math.sin(a)], d = [Math.cos(b), Math.sin(b)], p = (u, r, z) => [x + u[0] * r, y + u[1] * r, oz + z], h = hf(a), g = hf(b); quad(p(c, R, -3), p(d, R, -3), p(d, R, g), p(c, R, h), [c[0], c[1], 0], st); quad(p(c, R - t, -3), p(d, R - t, -3), p(d, R - t, g), p(c, R - t, h), [-c[0], -c[1], 0], st); quad(p(c, R, h), p(d, R, g), p(d, R - t, g), p(c, R - t, h), [0, 0, 1], st); } }, sm = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
    drum(ox, oy, 11, 1.2, a => 9.5 - 4.5 * sm((Math.cos(a + 2.2) - 0.2) / 0.5) + 0.5 * Math.sin(9 * a), 40); drum(ox - 21, oy - 7, 5, 0.8, a => 4 + 2.5 * Math.sin(3 * a + 1), 22);
    const p = (i, j, r) => { const a = -2.6 + 3.7 * i / 26, e = 1.5708 * j / 9; return [ox + r * Math.cos(a) * Math.cos(e), oy + r * Math.sin(a) * Math.cos(e), oz + 9 + r * Math.sin(e)]; }; for (let j = 0; j < 9; j++) for (let i = 0; i < 26; i++) { if ((i > 19 && j > 3) || (i < 3 && j > 5)) continue; const c = p(i + 0.5, j + 0.5, 1), n = [c[0] - ox, c[1] - oy, c[2] - oz - 9]; for (const r of [10.8, 10.3]) quad(p(i, j, r), p(i + 1, j, r), p(i + 1, j + 1, r), p(i, j + 1, r), r > 10.5 ? n : n.map(v => -v), bz); }
    const A = [ox + 2, oy, oz + 7], B = [ox - 13, oy - 2, oz + 16], ax = new THREE.Vector3(...B).sub(new THREE.Vector3(...A)).normalize(), u = new THREE.Vector3(0.1, 1, 0).cross(ax).normalize(), w = ax.clone().cross(u); for (let i = 0; i < 12; i++) { const f = q => { const a = q / 12 * 6.2832; return u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)); }, c = f(i), d = f(i + 1), at = (b, v) => [b[0] + v.x * 1.3, b[1] + v.y * 1.3, b[2] + v.z * 1.3]; quad(at(A, c), at(A, d), at(B, d), at(B, c), f(i + 0.5).toArray(), bz); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', F(P, 3)); g.setAttribute('normal', F(N, 3)); g.setAttribute('aC', F(K, 4)); g.setAttribute('aL', F(new Float32Array(P.length).map((_, i) => [1, 0.8, 0.03][i % 3]), 3)); g.setIndex(I); put(g, mats.thing, 'observatory'); }
  return out;
}
// what the water mirrors: the mountains, the sky and the pieces, photographed once from over the lake shore
function mirror(renderer) {
  const { wet, U, mats } = D; if (wet.envOn.value || D.busy) return; D.busy = true;
  const T3 = THREE, S = new T3.Scene(), rt = new T3.WebGLCubeRenderTarget(LOW ? 384 : 512, { generateMipmaps: true, minFilter: T3.LinearMipmapLinearFilter }), cc = new T3.CubeCamera(1, 30000, rt), at = new T3.Vector3(-1010, 60, 26), was = U.cam.value.clone();
  for (const o of D.fixed) if (o.name === 'mountains' || (o.name.startsWith('moon') && o.name !== 'moon shell')) S.add(new T3.Mesh(o.geometry, o.material)); const sky = new T3.Mesh(new T3.SphereGeometry(9000, 32, 16), mats.dome); sky.position.copy(at); sky.renderOrder = -9; S.add(sky);
  cc.position.copy(at); S.add(cc); U.cam.value.copy(at); cc.update(renderer, S); U.cam.value.copy(was); wet.env.value = rt.texture; wet.envOn.value = 1; mats.water.uniformsNeedUpdate = true; sky.geometry.dispose(); D.busy = false;
}

/* ---------- a height map as triangles ---------- */
// Squares split until they fit the land; every corner a finer neighbour puts on a square's edge is used by it too (a fan round
// the square's middle), so nothing shows through between them. tol(x, y, s): how far off it may be, in the map's own units
// (under 0: split it).
function quads(G, W, H, used, tol, least, skip, B, shift) {
  const leaves = [];
  for (let by = 0; by < H - 1; by += B) for (let bx = 0; bx < W - 1; bx += B) {
    const st = [[bx, by, B]];
    while (st.length) {
      const [x, y, s] = st.pop(), k = y * W + x; if (x >= W - 1 || y >= H - 1 || skip && skip(x, y, s)) continue; let ok = x + s < W && y + s < H;
      if (ok) { const a = G[k], b = G[k + s], c = G[k + s * W], e = G[k + s * W + s], t = tol(x, y, s, k); if (t < 0) ok = false; for (let j = 0; j <= s && ok; j++) for (let i = 0; i <= s; i++) { const u = i / s, v = j / s; if (Math.abs((a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + e * u) * v - G[k + j * W + i]) > t) { ok = false; break; } } }
      if (s > least(x, y) && !ok || x + s >= W || y + s >= H) { if (s === 1) continue; const g = s / 2; st.push([x, y, g], [x + g, y, g], [x, y + g, g], [x + g, y + g, g]); continue; }
      leaves.push(x, y, s); used[k] = used[k + s] = used[k + s * W] = used[k + s * W + s] = 1;
    }
  }
  const parts = new Map(); for (let l = 0; l < leaves.length; l += 3) { const k = (leaves[l] >> (shift + 3)) * 64 + (leaves[l + 1] >> (shift + 3)); if (!parts.has(k)) parts.set(k, []); parts.get(k).push(l); }
  const id = new Int32Array(W * H), out = [];
  for (const L of parts.values()) {
    const Q = [], I = []; const v = k => { if (!id[k]) { Q.push(k); id[k] = Q.length; } return id[k] - 1; };
    for (const l of L) {
      const x = leaves[l], y = leaves[l + 1], s = leaves[l + 2], k = y * W + x, ring = [];
      for (let i = 0; i < s; i++) if (!i || used[k + i]) ring.push(k + i); for (let i = 0; i < s; i++) if (!i || used[k + s + i * W]) ring.push(k + s + i * W);
      for (let i = s; i > 0; i--) if (i === s || used[k + s * W + i]) ring.push(k + s * W + i); for (let i = s; i > 0; i--) if (i === s || used[k + i * W]) ring.push(k + i * W);
      if (ring.length === 4) { const [a, b, c, d] = ring.map(v); if (Math.abs(G[ring[0]] - G[ring[2]]) < Math.abs(G[ring[1]] - G[ring[3]])) I.push(a, b, c, a, c, d); else I.push(b, c, d, b, d, a); } else { const m = v(k + (s >> 1) * W + (s >> 1)), r = ring.map(v); for (let i = 0; i < r.length; i++) I.push(m, r[i], r[(i + 1) % r.length]); }
    }
    for (const k of Q) id[k] = 0; if (I.length) out.push({ Q, I });
  }
  return out;
}
function sheet(g, G, parts, m, name, W3) {
  let tris = 0; for (const { Q, I } of parts) { const n = Q.length, P = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = Q[i], x = k % g.nx; P[i * 3] = x * g.cell + g.x0; P[i * 3 + 1] = (k - x) / g.nx * g.cell + g.y0; P[i * 3 + 2] = G[k] / 100 - 40; } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setIndex(I); q.computeBoundingSphere(); const o = new THREE.Mesh(q, m); o.name = name; W3.add(o); tris += I.length / 3; } return tris;
}
// the ground of a hole: its own map, finest where it is mown and close to the play; then the rest of the valley round it
function buildGround(k, near, W3) {
  const { C, mats, wide } = D, g = C.holes[k], w = C.wide, f = LOW ? 1.5 : 1, { nx, ny, x0, y0, G, U, ov, s: code } = g; let tris = 0;
  const X1 = x0 + nx - 1, Y1 = y0 + ny - 1; wide.cut.value.set(x0 + 0.02, y0 + 0.02, X1 - 0.02, Y1 - 0.02);
  const tol = (x, y, s, q) => { const c = code[q], d = near(x + s / 2 + x0, y + s / 2 + y0); return (d < 60 ? (c === 0 ? 5 : 2) : (5 + (d - 60) * 0.22) * f); };
  let low = G; if (U) {   // the open ground: under what lies over it, but level with it where the two meet
    low = U.slice(); for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) { const q = y * nx + x; if (!ov[q]) continue; for (const e of [1, -1, nx, -nx, nx + 1, nx - 1, 1 - nx, -1 - nx]) if (!ov[q + e] && Math.abs(G[q + e] - G[q]) < 150) { low[q] = G[q]; break; } } }
  tris += sheet(g, low, quads(low, nx, ny, new Uint8Array(nx * ny), tol, (x, y) => (near(x + x0, y + y0) < 110 ? 1 : 2), null, 16, 5), mats.own, 'ground', W3);
  if (ov) {   // what lies over open ground: the slab's top, the shell's back, the turf in the dish
    let top = G, lay = ov; if (k === 1) {   // the turf runs on a metre into the dish, so its edge is where the two meet and not a row of steps
      top = G.slice(); lay = ov.map(v => (v === 1 ? 1 : 0)); for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) { const q = y * nx + x; if (ov[q] === 2 && [1, -1, nx, -nx, nx + 1, nx - 1, 1 - nx, -1 - nx].some(e => ov[q + e] === 1)) { lay[q] = 1; let m = 0, n = 0; for (const e of [1, -1, nx, -nx, nx + 1, nx - 1, 1 - nx, -1 - nx]) if (ov[q + e] === 1) { m += G[q + e]; n++; } top[q] = Math.min(G[q] - 12, m / n); } } }
    const on = (x, y) => lay[y * nx + x] === 1, all = (x, y, s) => { let n = 0; for (let j = 0; j <= s; j++) for (let i = 0; i <= s; i++) if (x + i < nx && y + j < ny && on(x + i, y + j)) n++; return n === 0 ? 0 : n === (s + 1) * (s + 1) ? 2 : 1; };
    tris += sheet(g, top, quads(top, nx, ny, new Uint8Array(nx * ny), (x, y, s, q) => (all(x, y, s) === 2 ? tol(x, y, s, q) : -1), () => 1, (x, y, s) => { const a = all(x, y, s); return a === 0 || (s === 1 && a === 1); }, 16, 5), mats.own, 'deck', W3);
    if (k !== 1) {   // the broken edge under it
      const P = [], N = [], A = [], Uv = [], L = [], I = [], full = (x, y) => x >= 0 && y >= 0 && x < nx - 1 && y < ny - 1 && all(x, y, 1) === 2, dep = k === 2 ? 4.5 : 3;
      for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) { if (!full(x, y)) continue; for (const [dx, dy, a, b] of [[0, -1, [0, 0], [1, 0]], [0, 1, [1, 1], [0, 1]], [-1, 0, [0, 1], [0, 0]], [1, 0, [1, 0], [1, 1]]]) { if (full(x + dx, y + dy)) continue; { const i = (y + a[1]) * nx + x + a[0], j = (y + b[1]) * nx + x + b[0]; if (low[i] === G[i] && low[j] === G[j]) continue; } const e = P.length / 3; let mx = dx * 0.5, my = dy * 0.5; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (!full(x + i, y + j)) { mx += i * 0.2; my += j * 0.2; } const ml = Math.hypot(mx, my) || 1, sun = Math.min(1, Math.max(0, (mx * D.M.key[0] + my * D.M.key[1]) / ml * 2 + 0.3)); for (const [q, z] of [[a, 0], [b, 0], [b, -dep], [a, -dep]]) { const X = x + q[0] + x0, Y = y + q[1] + y0; P.push(X, Y, G[(y + q[1]) * nx + x + q[0]] / 100 - 40 + z); N.push(mx / ml, my / ml, 0.25); Uv.push((X * -my / ml + Y * mx / ml) / 60, z / 60); A.push(0, 0, 0.43, sun * 0.8); L.push(0.6, 0.15); } I.push(e, e + 1, e + 2, e, e + 2, e + 3); } }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', F(P, 3)); q.setAttribute('normal', F(N, 3)); q.setAttribute('aA', F(A, 4)); q.setAttribute('aU', F(Uv, 2)); q.setAttribute('aL', F(L, 2)); q.setIndex(I); q.computeBoundingSphere(); const o = new THREE.Mesh(q, mats.shard); o.name = 'edge'; W3.add(o); tris += I.length / 3;
    }
  }
  { // a hem round the hole's own map, so the seam with the coarser one never opens
    const P = [], I = [], z = (x, y) => low[y * nx + x] / 100 - 40, edge = []; for (let x = 0; x < nx; x += 1) edge.push([x, 0]); for (let y = 1; y < ny; y++) edge.push([nx - 1, y]); for (let x = nx - 2; x >= 0; x--) edge.push([x, ny - 1]); for (let y = ny - 2; y >= 0; y--) edge.push([0, y]);
    edge.forEach(([x, y], i) => { P.push(x + x0, y + y0, z(x, y), x + x0, y + y0, z(x, y) - 2.5); if (i) I.push(i * 2 - 2, i * 2, i * 2 + 1, i * 2 - 2, i * 2 + 1, i * 2 - 1); }); const q = new THREE.BufferGeometry(); q.setAttribute('position', F(P, 3)); q.setIndex(I); q.computeBoundingSphere(); const o = new THREE.Mesh(q, mats.own); o.name = 'ground'; W3.add(o); tris += I.length / 3; }
  const c = w.cell, X = x => w.x0 + x * c, Y = y => w.y0 + y * c;
  tris += sheet(w, w.G, quads(w.G, w.nx, w.ny, new Uint8Array(w.nx * w.ny), (x, y, s) => { if (s > 1 && X(x + s) > x0 && X(x) < X1 && Y(y + s) > y0 && Y(y) < Y1) return -1; const d = near(X(x + s / 2), Y(y + s / 2)); return (8 + Math.max(0, d - 60) * 0.20) * f; }, () => 1, (x, y, s) => X(x) >= x0 && Y(y) >= y0 && X(x + s) <= X1 && Y(y + s) <= Y1, 32, 4), mats.wide, 'ground', W3);
  return tris;
}

/* ---------- a hole ---------- */
export function buildMoon(h, k, { group }) {
  const { C, M, U, own, wet, mats, geos } = D, f = h.frame, g = C.holes[k], W = new THREE.Group(); W.matrixAutoUpdate = false; W.name = 'moonfall';
  const [rx, ry] = [f.dir[1], -f.dir[0]], [fx, fy] = f.dir, [ax, ay] = f.at;
  W.matrix.set(rx, ry, 0, -(ax * rx + ay * ry), 0, 0, 1, -f.base, -fx, -fy, 0, ax * fx + ay * fy, 0, 0, 0, 1); group.add(W); W.updateMatrixWorld(true);
  const near = nearHole(C, k); own.uG.value?.dispose(); own.uG.value = facing(g); own.box.value.set(g.x0, g.y0, g.nx, g.ny);
  const mine = NOW = { h, W, ready: Promise.all(['light', 'mown', 'kind'].map(n => D.load(`${n}-${k + 1}.${n === 'light' ? 'webp' : 'png'}`, D.map))).then(t => { if (NOW !== mine) return t.forEach(e => e.dispose()); t.forEach((e, i) => { const u = own[['uL', 'uM', 'uK'][i]]; u.value?.dispose(); u.value = e; }); }) };
  window.__canyonReady = false; mine.ready.then(() => { window.__canyonReady = true; });
  // the big piece the water of this hole mirrors
  { const q = C.shards.find(s => s.name === ({ 5: 'keel', 4: 'eye', 6: 'eye' }[k] || 'shell')); wet.mO.value.set(...q.O); wet.mA.value.set(...q.a); wet.mB.value.set(...q.b); wet.mN.value.set(...q.n); wet.mR.value.set(q.R, q.t, q.r, 0); wet.mE.value?.dispose(); const t = wet.mE.value = new THREE.DataTexture(q.B.slice(), 360, 1, THREE.RedFormat, THREE.FloatType); t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; }
  for (const o of D.fixed) W.add(o);
  let tris = buildGround(k, near, W); for (const o of D.fixed) tris += (o.geometry.index ? o.geometry.index.count : 0) / 3;
  const inst = (geo, L, m, name) => {
    if (!L.length) return; const q = copies(geo, L), bb = new THREE.Box3(), v = new THREE.Vector3(); let big = 0; for (const p of L) { bb.expandByPoint(v.set(p[0], p[1], p[2])); big = Math.max(big, p[4]); }
    q.userData.shared = true; q.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); q.boundingSphere.radius += big + 1; const o = new THREE.Mesh(q, m); o.name = name; W.add(o); tris += L.length * geo.index.count / 3;
    const lump = m === mats.stone || m === mats.chip; o.userData.placeAt = { count: L.length, get: (i, m4) => { const p = L[i], c = Math.cos(p[3]), s = Math.sin(p[3]), u = p[4], w = lump ? p[5] : u; return m4.set(c * u, -s * u, lump ? 0 : p[6] * u, p[0], s * u, c * u, lump ? 0 : p[7] * u, p[1], 0, 0, w, p[2], 0, 0, 0, 1); } };   // for the flyover check
  };
  const rows = (kd, fn) => { const P = C.props[kd], out = []; for (let i = 0; i < P.length; i += 13) { const d = near(P[i], P[i + 1]); if (!fn(d, P[i + 4])) continue; const p = [P[i], P[i + 1], P[i + 2], P[i + 3], P[i + 4], P[i + 5], P[i + 10], P[i + 11], P[i + 7], P[i + 12], P[i + 8], P[i + 9]]; p.d = d; p.kind = P[i + 6]; out.push(p); } return out; };
  const blocks = (L, s) => { const m = new Map(); for (const p of L) { const q = Math.floor(p[0] / s) * 97 + Math.floor(p[1] / s); if (!m.has(q)) m.set(q, []); m.get(q).push(p); } return [...m.values()]; };
  const N1 = LOW ? 34 : 55, N2 = LOW ? 110 : 190, pines = rows('pine', () => true), whole = pines.filter(p => !p.kind);
  geos.near.forEach((q, i) => { for (const L of blocks(whole.filter((p, j) => p.d < N1 && j % 3 === i), 260)) inst(q, L, mats.pine, 'pine'); });
  for (const L of blocks(whole.filter(p => p.d >= N1 && p.d < N2), 300)) inst(geos.card, L, mats.card, 'pine'); for (const L of blocks(whole.filter(p => p.d >= N2), 520)) inst(geos.card, L, mats.card, 'pine far');
  for (const L of blocks(whole.filter(p => p.d < N1), 420)) inst(geos.trunk, L, mats.bark, 'trunk'); inst(geos.stub, pines.filter(p => p.kind && p.d < 500), mats.bark, 'trunk');
  const st = rows('stone', (d, r) => d < 200 || r > 1.6), ch = rows('chip', (d, r) => d < 90 || r > 1.2 && d < 700); for (const L of blocks(st.filter(p => p.d < 90), 420)) inst(geos.rock, L, mats.stone, 'boulder'); for (const L of blocks(st.filter(p => p.d >= 90), 900)) inst(geos.rockFar, L, mats.stone, 'boulder'); for (const L of blocks(ch, 900)) inst(geos.rockFar, L, mats.chip, 'chip');
  const tf = new THREE.Mesh(geos.tuft, mats.tuft); tf.frustumCulled = false; tf.name = 'tufts'; W.add(tf); tris += geos.tuft.instanceCount * geos.tuft.index.count / 3;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(9000, 32, 16), mats.dome); dome.renderOrder = -9; dome.frustumCulled = false; dome.name = 'dome'; dome.matrixAutoUpdate = false; W.add(dome);
  mine.dome = dome; mine.tris = Math.round(tris);
  return { anims: [(dt, clock) => { U.uT.value = clock % 3600; }], trees: [], tris: mine.tris };
}
// before a frame: where the eye is, in the land's axes
export function eye(camera, map, ball) { if (!NOW) return; NOW.W.updateMatrixWorld(); camera.updateMatrixWorld(); const p = D.U.cam.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(NOW.inv ||= new THREE.Matrix4().copy(NOW.W.matrixWorld).invert()), d = NOW.dome; d.matrix.makeTranslation(p.x, p.y, p.z); d.matrixWorldNeedsUpdate = true; if (ball) D.U.bl.value.copy(ball.position).applyMatrix4(NOW.inv); }
export function sunDirOf(h, out) { const s = D.M.key, [x, z] = frameMath(h.frame).vecToHole(s[0], s[1]); return out.set(x, s[2], z).normalize(); }

/* ---------- the map and the lies ---------- */
export function mapPaint(T, h) {
  const { C } = D, K = h.n - 1, { toCourse } = frameMath(h.frame), P = { firstcut: '#3f6e4c', fairway: '#4b9159', fringe: '#5ba468', green: '#8fd98a', tee: '#6fb478', sand: '#d5dbe6' }, S = C.shards.filter(q => !['dish', 'crust', 'turtle'].includes(q.name));
  return (x, z) => {
    const [X, Y] = toCourse(x, z), s = T.surfaceAt(x, z), c = C.at(K, X, Y); if (c === 10) return '#7fe0ff'; if (c === 4) return '#1d3350';
    for (const q of S) { const dx = X - q.c[0], dy = Y - q.c[1]; if (dx * dx + dy * dy > q.r * q.r) continue; const up = Math.abs(q.n[2]) > 0.02 ? q.n[2] : 0.02 * Math.sign(q.n[2] || 1), dz = -(dx * q.n[0] + dy * q.n[1]) / up; if (Math.abs(dz) > q.r) continue; const u = dx * q.a[0] + dy * q.a[1] + dz * q.a[2], v = dx * q.b[0] + dy * q.b[1] + dz * q.b[2]; if (Math.hypot(u, v) < q.B[(Math.floor(Math.atan2(v, u) * 57.2958) + 360) % 360]) return q.n[2] < 0 ? '#9fd4f7' : '#aab0bc'; }
    const col = P[s] || (c === 5 || c === 7 ? '#8b909b' : '#3d4a47'); if (s === 'green' || s === 'tee' || s === 'sand') return col;
    const sh = Math.max(0.55, Math.min(1.25, 1 + (C.hAt(K, X + 2, Y - 2) - C.hAt(K, X - 2, Y + 2)) * 0.07)); return col.replace(/[0-9a-f]{2}/g, v => Math.min(255, Math.round(parseInt(v, 16) * sh)).toString(16).padStart(2, '0'));
  };
}
export const lieName = (h, x, z, lie) => (lie === 'desert' || lie === 'beach' ? 'Moon crust' : 'Heather');
