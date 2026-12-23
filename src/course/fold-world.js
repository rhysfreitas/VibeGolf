// Draws Cloudrest, land first (global THREE). One land for all nine holes, drawn from the same maps the ball plays on
// (fold-land.js): the ground, cliffs and all, is triangulated here, finest near the hole's lines; the arch, the monastery and the
// bridges come packed in assets/fold/mesh.bin and the folds beyond in far.bin. The light was worked out ahead of time (light.bin:
// how high the shade reaches over every metre; fill.webp: the light that isn't the sun's), so there is no shadow pass and no real
// light on the land; the game's own sun and sky only light the ball, the pin and the markers. Shaders: fold-shaders.js. Everything
// is in land axes (Z up) under one group turned into the hole's frame. The pines are the Aerie's (aerie-plants.js, its pictures).
import { heights, frameMath } from './cavern.js';
import { nearHole } from './fold-land.js';
import { pineGeo, bushGeo } from './aerie-plants.js';
import * as SH from './fold-shaders.js';

const LOW = matchMedia('(pointer: coarse)').matches || !!window.__lowq;
let D = null, NOW = null;
const V = v => ({ value: v });

export async function initFold(C) {
  const M = C.M, [X0, Y0, W, H] = M.map, n = W * H, T3 = THREE, at = f => C.url(f).href, G = C.G;
  const load = (f, set) => new Promise((ok, no) => new T3.TextureLoader().load(at(f), t => { set(t); ok(t); }, undefined, no));
  const rep = t => { t.wrapS = t.wrapT = T3.RepeatWrapping; t.flipY = false; t.anisotropy = LOW ? 4 : 8; }, map = t => { t.flipY = false; t.generateMipmaps = false; t.minFilter = T3.LinearFilter; }, card = t => { t.anisotropy = 4; };
  const sk = t => { t.generateMipmaps = false; t.minFilter = T3.LinearFilter; };
  const [lb, mb, fb, gr, td, sky, fill, mown, wet, pine, farP] = await Promise.all([C.bytes('light.bin'), C.bytes('mesh.bin'), C.bytes('far.bin'), load('grain.webp', rep), load('turf.webp', rep), load('sky.webp', sk), load('fill.webp', map), load('mown.png', map), load('wet.png', map), load('../aerie/tex/pine.webp', card), load('../aerie/tex/far.webp', card)]);
  const half = T3.DataUtils.toHalfFloat, d2 = (a, w, h, f, ty, fi) => { const t = new T3.DataTexture(a, w, h, f, ty); t.minFilter = t.magFilter = fi; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const sh = new Uint16Array(n * 4), lut = new Uint16Array(65536); for (let i = 0; i < 65536; i++) lut[i] = half(i / 100 - 40);
  { const h = heights(lb, 0, W, H), v = Array.from({ length: 64 }, (_, i) => half(i / 63)); for (let i = 0; i < n; i++) { sh[i * 4] = lut[h[i]]; sh[i * 4 + 2] = v[lb[n * 2 + i]]; sh[i * 4 + 3] = lut[G[i]]; } }
  // which way the ground faces (a steep wall's read a little wider, so the metre grid doesn't show in it), and how steep it is
  const nm = new Uint16Array(n * 4), nl = new Uint16Array(2049), slope = new Uint8Array(n); for (let i = 0; i < 2049; i++) nl[i] = half((i - 1024) / 1024);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x; let gx = (G[k + (x < W - 1 ? 1 : 0)] - G[k - (x ? 1 : 0)]) / 200, gy = (G[k + (y < H - 1 ? W : 0)] - G[k - (y ? W : 0)]) / 200, l = gx * gx + gy * gy;
    if (l > 2 && x > 2 && y > 2 && x < W - 3 && y < H - 3) { let u = 0, v = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const e = G[k + j * W + i]; u += i * e; v += j * e; } gx = gx * 0.35 + u / 5000 * 0.65; gy = gy * 0.35 + v / 5000 * 0.65; l = gx * gx + gy * gy; }
    slope[k] = Math.min(255, Math.sqrt(l) * 16); l = 1024 / Math.sqrt(1 + l); nm[k * 4] = nl[Math.round(1024 - gx * l)]; nm[k * 4 + 1] = nl[Math.round(1024 - gy * l)]; nm[k * 4 + 2] = lut[G[k]];
  }
  const w2 = W >> 1, h2 = H >> 1, top = new Float32Array(w2 * h2); for (let j = 0; j < h2; j++) for (let i = 0; i < w2; i++) top[j * w2 + i] = G[j * 2 * W + i * 2] / 100 - 40;   // for the water to mirror
  const noise = (() => { const m = 256, d = new Uint8Array(m * m * 4); let s = 77; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 2147483647 * 255; } const t = d2(d, m, m, T3.RGBAFormat, T3.UnsignedByteType, T3.LinearFilter); t.wrapS = t.wrapT = T3.RepeatWrapping; return t; })();
  const uK = d2(C.kind.slice(), W, H, T3.RedIntegerFormat, T3.UnsignedByteType, T3.NearestFilter); uK.internalFormat = 'R8UI';
  const U = { uN: V(noise), uS: V(d2(sh, W, H, T3.RGBAFormat, T3.HalfFloatType, T3.NearestFilter)), uG: V(d2(nm, W, H, T3.RGBAFormat, T3.HalfFloatType, T3.LinearFilter)), uH: V(d2(top, w2, h2, T3.RedFormat, T3.FloatType, T3.NearestFilter)), uK: V(uK), uF: V(fill), td: V(td), sky: V(sky), gr: V(gr), wet: V(wet), leafT: V(pine),
    mA: V(mown), mH: V(mown), mHb: V(new T3.Vector4(-9999, -9999, 1, 1)), sun: V(new T3.Vector3(...M.sun)), cam: V(new T3.Vector3()), mapo: V(new T3.Vector4(...M.map)), uT: V(0) };
  const lib = SH.LIB(LOW), mat = (frag, vert = SH.V0, x = {}, un = U) => { const m = new T3.ShaderMaterial({ glslVersion: T3.GLSL3, uniforms: un, vertexShader: vert, fragmentShader: lib + SH.FIN + frag, side: T3.DoubleSide, ...x }); m.toneMapped = false; return m; }, soft = { transparent: true, depthWrite: false };
  const mats = { ground: mat(SH.ground(false, LOW)), far: mat(SH.ground(true, LOW), SH.VN), thing: mat(SH.thing, SH.VR), leaf: mat('#define LEAF vec3(.62,.80,.50)\n' + SH.leaf, SH.VLEAF), bush: mat('#define LEAF vec3(.80,.98,.55)\n' + SH.leaf, SH.VLEAF), bark: mat(SH.bark, SH.VBARK), pineFar: mat('#define LEAF vec3(.90,1.10,.70)\n' + SH.leaf, SH.VFAR, {}, { ...U, leafT: V(farP) }), fall: mat(SH.fall, SH.VFALL, soft), puff: mat(SH.puff, SH.VPUFF, soft),
    dome: mat(SH.dome, 'out vec3 vP;out vec3 vN;out vec4 vE;void main(){vN=position;vP=position;vE=vec4(0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', { depthWrite: false }) };
  const quad = new T3.BufferGeometry(); quad.setAttribute('position', new T3.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); quad.setIndex([0, 1, 2, 2, 1, 3]);
  D = { C, M, U, mb, fb, slope, mats, load, map, geos: { pine: [0, 1, 2].map(pineGeo), bush: bushGeo(), bushFar: few(bushGeo(), 6), quad } }; D.fixed = fixed();
  return D;
}

const few = (g, n) => { const I = []; for (let i = 0; i < n; i++) { const b = Math.round(i * 19 / (n - 1)) * 4; I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } const p = g.attributes.position; for (let i = 0; i < p.count; i += 4) { const c = [0, 1, 2].map(a => (p.array[i * 3 + a] + p.array[i * 3 + 3 + a] + p.array[i * 3 + 6 + a] + p.array[i * 3 + 9 + a]) / 4); for (let j = 0; j < 12; j++) p.array[i * 3 + j] = c[j % 3] + (p.array[i * 3 + j] - c[j % 3]) * 1.6; } g.setIndex(I); return g; };   // the same bush with n bigger leaves, for further off

/* ---------- what is the same on every hole ---------- */
const buf = (o, A, n) => new A(D.mb.buffer.slice(D.mb.byteOffset + o, D.mb.byteOffset + o + n * A.BYTES_PER_ELEMENT));
function fixed() {
  const { M, mats } = D, out = [], put = (g, m, name) => { g.computeBoundingSphere(); g.userData.keep = true; const o = new THREE.Mesh(g, m); o.name = name; out.push(o); return o; };
  for (const c of M.chunks) {
    const n = c.n, p = buf(c.p, Uint16Array, n * 3), b = buf(c.b, Int8Array, n * 3), cc = buf(c.c, Uint8Array, n * 4), l = buf(c.l, Uint8Array, n * 4), P = new Float32Array(n * 3), N = new Int8Array(n * 4), K = new Uint8Array(n * 4), Lg = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { for (let a = 0; a < 3; a++) { P[i * 3 + a] = c.o[a] + p[a * n + i] * c.s; N[i * 4 + a] = b[a * n + i]; } for (let a = 0; a < 4; a++) { Lg[i * 4 + a] = l[a * n + i]; K[i * 4 + a] = cc[a * n + i]; } }
    const d = buf(c.i, Int32Array, c.m * 3), I = new Uint32Array(c.m * 3); let v = 0; for (let i = 0; i < I.length; i++) I[i] = v += d[i];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(K, 4, true)); g.setAttribute('aL', new THREE.BufferAttribute(Lg, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1));
    put(g, mats.thing, 'things');
  }
  // the folds beyond, in two rings: 8 m a cell close in, 16 m further out
  const box = M.map;
  M.far.forEach(([x0, y0, r], ring) => {
    const S = 900, n = S * S, o = ring * n * 4, G = heights(D.fb, o, S, S), kf = D.fb.subarray(o + n * 2, o + n * 3), lt = D.fb.subarray(o + n * 3, o + n * 4), used = new Uint8Array(n), hole = ring ? [M.far[0][0] + 20, M.far[0][1] + 20, M.far[0][0] + 7180, M.far[0][1] + 7180] : [box[0] + 12, box[1] + 12, box[0] + box[2] - 13, box[1] + box[3] - 13];
    const inside = (x, y, s) => x0 + x * r > hole[0] && y0 + y * r > hole[1] && x0 + (x + s) * r < hole[2] && y0 + (y + s) * r < hole[3];
    const parts = quads(G, S, S, used, (x, y, s) => { const d = Math.max(0, Math.hypot(x0 + (x + s / 2) * r, y0 + (y + s / 2) * r) - 700), k = (y + (s >> 1)) * S + x + (s >> 1), g = Math.hypot(G[k + 1] - G[k - 1], G[k + S] - G[k - S]) / 8 / r; return (LOW ? 1.5 : 1) * (2.2 + d / 170) * 4 * Math.sqrt(1 + g * g); }, () => 1, inside, 32, 5);
    const N = (k, x, y) => { const a = (G[k + (x < S - 1 ? 1 : 0)] - G[k - (x ? 1 : 0)]) / 8 / r, b = (G[k + (y < S - 1 ? S : 0)] - G[k - (y ? S : 0)]) / 8 / r, l = 1 / Math.sqrt(1 + a * a + b * b); return [-a * l, -b * l, l]; };
    for (const { Q, I } of parts) { const m = Q.length, P = new Float32Array(m * 3), A = new Float32Array(m * 4); for (let i = 0; i < m; i++) { const k = Q[i], x = k % S, y = (k - x) / S, q = N(k, x, y); P[i * 3] = x0 + x * r; P[i * 3 + 1] = y0 + y * r; P[i * 3 + 2] = G[k] / 4 - 100; A[i * 4] = q[0]; A[i * 4 + 1] = q[1]; A[i * 4 + 2] = kf[k] ? 1 : 0; A[i * 4 + 3] = lt[k] / 15; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aN', new THREE.BufferAttribute(A, 4)); g.setIndex(m > 65535 ? new THREE.BufferAttribute(new Uint32Array(I), 1) : new THREE.BufferAttribute(new Uint16Array(I), 1)); put(g, mats.far, 'beyond'); }
  });
  // falling water: two cloths a fall, one a little in front of the other
  { const P = [], S = [], I = []; for (const f of M.falls) { const nc = f.c.length, nr = f.c[0].length; for (let q = 0; q < 2; q++) { const b = P.length / 3; for (let c = 0; c < nc; c++) { let L = 0; const A = f.c[c]; for (let j = 0; j < nr; j++) { if (j) L += Math.hypot(A[j][0] - A[j - 1][0], A[j][1] - A[j - 1][1], A[j][2] - A[j - 1][2]); const e = f.c[Math.min(nc - 1, c + 1)][j], a = f.c[Math.max(0, c - 1)][j], l = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1, u = c / (nc - 1), wide = (u - 0.5) * f.w * 0.0016 * L, t = q * (0.2 + 0.012 * L); P.push(A[j][0] + (e[0] - a[0]) / l * wide + (e[1] - a[1]) / l * t, A[j][1] + (e[1] - a[1]) / l * wide - (e[0] - a[0]) / l * t, A[j][2] + 0.05 + q * 0.1); S.push(u * f.w + q * 31, L + q * 17, u, j / (nr - 1)); if (c && j) { const k = b + c * nr + j; I.push(k - nr - 1, k - 1, k, k - nr - 1, k, k - nr); } } } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 4)); g.setIndex(I); put(g, mats.fall, 'falls').renderOrder = 3; }
  // the spray at the foot of each fall, and drifts of cloud that lie against the foot of the wall
  { const L = []; let s = 9; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647; for (const f of M.falls) { if (f.w < 1.5) continue; const n = Math.round(4 + f.w * 0.7); for (let i = 0; i < n; i++) { const A = f.c[Math.floor(rn() * f.c.length)], p = A[A.length - 1 - Math.floor(rn() * 4)]; L.push([p[0] + (rn() - 0.5) * f.w, p[1] + (rn() - 0.5) * f.w, p[2] + rn() * 5, (0.45 + 0.6 * rn()) * Math.min(12, 3 + f.w), rn(), 0, 0.30, 0]); } }
    const { C } = D; for (let i = 0; i < 2600 && L.length < 150; i++) { const x = box[0] + rn() * box[2], y = box[1] + rn() * box[3], k = C.idx(x, y); if (C.kS[k] !== 14) continue; let edge = false; for (let a = 0; a < 8 && !edge; a++) edge = C.G[C.idx(x + Math.cos(a * 0.785) * 26, y + Math.sin(a * 0.785) * 26)] > 2800; if (!edge) continue; L.push([x, y, -19 + rn() * 12, 14 + rn() * 26, rn(), 1, 0.34, 0]); }
    const g = copies(D.geos.quad, L), o = put(g, mats.puff, 'mist'); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2000); o.renderOrder = 4; }
  return out;
}
function copies(geo, L) {
  const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]);
  const A = new Float32Array(L.length * 4), B = new Float32Array(L.length * 4); L.forEach((p, i) => { A.set(p.slice(0, 4), i * 4); B.set(p.slice(4, 8), i * 4); });
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = L.length; return g;
}

/* ---------- a height map as triangles ---------- */
// Squares split until they fit the land; every corner a finer neighbour puts on a square's edge is used by it too (a fan round
// the square's middle), so nothing shows through between them. tol(x, y, s): how far off it may be, in the map's own units.
function quads(G, W, H, used, tol, least, skip, B, shift) {
  const leaves = [];
  for (let by = 0; by < H - 1; by += B) for (let bx = 0; bx < W - 1; bx += B) {
    const st = [[bx, by, B]];
    while (st.length) {
      const [x, y, s] = st.pop(), k = y * W + x; if (x >= W - 1 || y >= H - 1 || skip && skip(x, y, s)) continue; let ok = x + s < W && y + s < H;
      if (ok) { const a = G[k], b = G[k + s], c = G[k + s * W], e = G[k + s * W + s], t = tol(x, y, s, k); for (let j = 0; j <= s && ok; j++) for (let i = 0; i <= s; i++) { const u = i / s, v = j / s; if (Math.abs((a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + e * u) * v - G[k + j * W + i]) > t) { ok = false; break; } } }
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
// the ground of a hole: finest where it is mown and close to the play. On a wall the height may be further off, since what shows is how far the wall stands from where it should
function buildGround(near, W3) {
  const { C, mats, slope } = D, { G, kS, kind, W, H, X0, Y0 } = C, f = LOW ? 1.5 : 1, nb = (W >> 4) + 1, dist = new Float32Array(nb * ((H >> 4) + 1)); for (let j = 0; j <= H >> 4; j++) for (let i = 0; i < nb; i++) dist[j * nb + i] = near(i * 16 + 8 + X0, j * 16 + 8 + Y0);
  const dAt = (x, y) => dist[(y >> 4) * nb + (x >> 4)];
  let tris = 0;
  for (const { Q, I } of quads(G, W, H, new Uint8Array(W * H), (x, y, s, k) => { const d = dAt(x, y), c = kS[k]; if (kind[k] === 9) return 120; const g = slope[k + (s >> 1) * W + (s >> 1)] / 16; return 100 * (d < 60 ? (c > 1 && c < 8 ? 0.02 : 0.05) : (0.05 + (d - 60) * 0.0026) * f) * Math.sqrt(1 + g * g) * (g > 1 ? 1.5 : 1); }, (x, y) => dAt(x, y) < 190 ? 1 : 2, null, 16, 5)) {
    const n = Q.length, P = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = Q[i], x = k % W; P[i * 3] = x + X0; P[i * 3 + 1] = (k - x) / W + Y0; P[i * 3 + 2] = G[k] / 100 - 40; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(I), 1) : new THREE.BufferAttribute(new Uint16Array(I), 1)); g.computeBoundingSphere();
    const o = new THREE.Mesh(g, mats.ground); o.name = 'ground'; W3.add(o); tris += I.length / 3;
  }
  return tris;
}

/* ---------- a hole ---------- */
export function buildFold(h, k, { group }) {
  const { C, M, U, mats, geos } = D, f = h.frame, W = new THREE.Group(); W.matrixAutoUpdate = false; W.name = 'fold';
  const [rx, ry] = [f.dir[1], -f.dir[0]], [fx, fy] = f.dir, [ax, ay] = f.at;
  W.matrix.set(rx, ry, 0, -(ax * rx + ay * ry), 0, 0, 1, -f.base, -fx, -fy, 0, ax * fx + ay * fy, 0, 0, 0, 1); group.add(W); W.updateMatrixWorld(true);
  const near = nearHole(C, k); if (U.mH.value !== U.mA.value) U.mH.value.dispose(); U.mH.value = U.mA.value; U.mHb.value.set(-9999, -9999, 1, 1);
  const mine = NOW = { h, W, ready: D.load(`mown-${k + 1}.png`, D.map).then(t => { if (NOW !== mine) return t.dispose(); U.mH.value = t; U.mHb.value.set(...M.mown[k]); }) };
  window.__canyonReady = false; mine.ready.then(() => { window.__canyonReady = true; });
  for (const o of D.fixed) W.add(o);
  let tris = buildGround(near, W); for (const o of D.fixed) tris += (o.geometry.index ? o.geometry.index.count : 0) / 3;
  const inst = (geo, L2, m, name) => {
    if (!L2.length) return; const g = copies(geo, L2), bb = new THREE.Box3(), v = new THREE.Vector3(); let big = 0; for (const p of L2) { bb.expandByPoint(v.set(p[0], p[1], p[2])); big = Math.max(big, p[4], p[5]); }
    g.userData.shared = true; g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += big + 1;
    const o = new THREE.Mesh(g, m); o.name = name; W.add(o);
    const card = m === mats.pineFar; o.userData.placeAt = { count: L2.length, get: (i, m4) => { const p = L2[i], c = card ? 1 : Math.cos(p[3]), s = card ? 0 : Math.sin(p[3]), u = p[4] * (card ? 0.4 : 1.15), w = p[5] * (card ? 0.55 : 1); return card ? m4.set(u, 0, 0, p[0], 0, 0, u, p[1], 0, w, 0, p[2] + w, 0, 0, 0, 1) : m4.set(c * u, 0, s * u, p[0], s * u, 0, -c * u, p[1], 0, w, 0, p[2], 0, 0, 0, 1); } };   // for the flyover check
    tris += L2.length * geo.index.count / 3;
  };
  const pick = (kd, fn) => { const P = C.props[kd], out = []; for (let i = 0; i < P.length; i += 8) { const d = near(P[i], P[i + 1]); if (fn(d, i / 8, P[i + 4])) { const p = Array.from(P.subarray(i, i + 8)); p.d = d; p[2] -= 0.15; out.push(p); } } return out; };
  const some = i => (i * 0.618034) % 1, blocks = (L2, s) => { const m = new Map(); for (const p of L2) { const q = Math.floor(p[0] / s) * 97 + Math.floor(p[1] / s); if (!m.has(q)) m.set(q, []); m.get(q).push(p); } return [...m.values()]; };
  const N1 = LOW ? 40 : 60, pines = [...pick('pine', () => true), ...pick('face', () => true)];
  geos.pine.forEach((g, i) => { for (const q of blocks(pines.filter(p => p.d < N1 && p[6] % 3 === i), 220)) { inst(g.leaf, q, mats.leaf, 'pine'); inst(g.trunk, q, mats.bark, 'trunk'); } });
  for (const q of blocks(pines.filter(p => p.d >= N1).map(p => { p[6] /= 255; return p; }), 270)) inst(geos.quad, q, mats.pineFar, 'pine far');
  const N2 = LOW ? 34 : 60, bushes = pick('bush', (d, i) => d < N2 || some(i) < (d < 130 ? 0.45 : d < 260 ? 0.16 : 0));
  for (const q of blocks(bushes.filter(p => p.d < N2), 260)) inst(geos.bush, q, mats.bush, 'bush'); for (const q of blocks(bushes.filter(p => p.d >= N2), 330)) inst(geos.bushFar, q, mats.bush, 'bush');
  const dome = new THREE.Mesh(new THREE.SphereGeometry(6000, 32, 16), mats.dome); dome.renderOrder = -9; dome.frustumCulled = false; dome.name = 'dome'; dome.matrixAutoUpdate = false; W.add(dome);
  mine.dome = dome; mine.tris = Math.round(tris);
  return { anims: [(dt, clock) => { U.uT.value = clock % 3600; }], trees: [], tris: mine.tris };
}
// before a frame: where the eye is, in the land's axes
export function eye(camera) { if (!NOW) return; NOW.W.updateMatrixWorld(); camera.updateMatrixWorld(); const p = D.U.cam.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(NOW.inv ||= new THREE.Matrix4().copy(NOW.W.matrixWorld).invert()), d = NOW.dome; d.matrix.makeTranslation(p.x, p.y, p.z); d.matrixWorldNeedsUpdate = true; }
export function sunDirOf(h, out) { const s = D.M.sun, [x, z] = frameMath(h.frame).vecToHole(s[0], s[1]); return out.set(x, s[2], z).normalize(); }

/* ---------- the map and the lies ---------- */
export function mapPaint(T, h) {
  const { C } = D, { toCourse } = frameMath(h.frame), P = { rough: '#5f8347', firstcut: '#5c9444', fairway: '#5fa83e', fringe: '#6fb548', green: '#8fd968', tee: '#8bbf62', sand: '#f0e4c4', waste: '#a9a08e' }, B = C.M.boxes.map(([x, y, w, d, a]) => [x, y, w / 2, d / 2, Math.cos(a), Math.sin(a)]);
  return (x, z) => { const [X, Y] = toCourse(x, z), s = T.surfaceAt(x, z), k = C.idx(X, Y), c = C.kS[k]; for (const [cx, cy, w, d, e, f] of B) { const dx = X - cx, dy = Y - cy; if (Math.abs(dx * e + dy * f) < w && Math.abs(-dx * f + dy * e) < d) return '#7a2f28'; } if (c === 14) return '#dfe8ee'; if (c === 8) return C.G[k] < 4100 ? '#3f8b90' : '#7fb4c4'; const col = s === 'sand' && c === 12 ? '#dcd8cc' : P[s] || (c === 0 ? '#6d6a60' : c === 11 ? '#3f6b35' : '#49693a'); if (s === 'green' || s === 'tee' || s === 'sand') return col; const sh = Math.max(0.55, Math.min(1.15, 1 + (C.hAt(X, Y + 2) - C.hAt(X, Y - 2)) * -0.07)); return col.replace(/[0-9a-f]{2}/g, v => Math.min(255, Math.round(parseInt(v, 16) * sh)).toString(16).padStart(2, '0')); };
}
export const lieName = (h, x, z, lie) => { const { C } = D, k = C.idx(...frameMath(h.frame).toCourse(x, z)), c = C.kS[k]; return lie === 'waste' ? 'Gravel' : lie === 'sand' ? (c === 12 ? 'Raked gravel' : 'Bunker') : lie === 'desert' ? 'Rock' : c === 10 ? 'Hillside' : c === 11 ? 'Tea' : 'Rough'; };
