// Draws The Reclaim: Sunken City (global THREE). One city for all nine holes, drawn from the same maps the ball plays on
// (sunken-land.js): the ground is triangulated here, finest near the hole's lines; the buildings, decks and water come packed
// in assets/sunken/mesh.bin. The light was worked out ahead of time (light.bin): how high the shade reaches over every
// metre, and how much open sky each spot has, so there is no shadow pass and no real light on the city; the game's own sun
// and sky only light the ball, the pin and the markers. Shaders: sunken-shaders.js. Everything is in course axes (X east,
// Y north, Z up) under one group turned into the hole's frame.
import { heights, frameMath } from './cavern.js';
import { nearHole } from './sunken-land.js';
import * as SH from './sunken-shaders.js';

const LOW = matchMedia('(pointer: coarse)').matches || !!window.__lowq;
let D = null, NOW = null;
const F = (a, n) => new THREE.Float32BufferAttribute(a, n), V = v => ({ value: v });

const image = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
export async function initSunken(C) {
  const M = C.M, [X0, Y0, W, H] = M.map, n = W * H, T3 = THREE, at = f => C.url(f).href;
  const tex = (f, rep, plain) => new Promise((ok, no) => new T3.TextureLoader().load(at(f), t => { if (rep) t.wrapS = t.wrapT = T3.RepeatWrapping; if (plain) { t.generateMipmaps = false; t.minFilter = T3.LinearFilter; } else t.anisotropy = LOW ? 4 : 8; ok(t); }, undefined, no));
  const [lb, mb, mask, cd, cn, gd, td, shr, tuf, sky] = await Promise.all([C.bytes('light.bin'), C.bytes('mesh.bin'), image(at('mask.png')), tex('cliff_d.webp', 1), tex('cliff_n.webp', 1), tex('ground_d.webp', 1), tex('turf_d.webp', 1), tex('shrub.webp'), tex('tuft.webp'), tex('sky.webp', 0, 1)]);
  const half = T3.DataUtils.toHalfFloat, sh = new Uint16Array(n * 4), lut = new Uint16Array(65536); for (let i = 0; i < 65536; i++) lut[i] = half(i / 100 - 40);
  for (let c = 0; c < 4; c++) { const h = heights(lb, n * 2 * c, W, H); for (let i = 0; i < n; i++) sh[i * 4 + c] = lut[h[i]]; }
  const d2 = (a, w, h, f, ty, fi) => { const t = new T3.DataTexture(a, w, h, f, ty); t.minFilter = t.magFilter = fi; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const an = M.ao.n, ak = an[0] * an[1] * an[2], ao = new T3.Data3DTexture(lb.slice(n * 8, n * 8 + ak), ...an); ao.format = T3.RedFormat; ao.type = T3.UnsignedByteType; ao.minFilter = ao.magFilter = T3.LinearFilter; ao.unpackAlignment = 1; ao.needsUpdate = true;
  const street = lb.subarray(n * 8 + ak);   // the streets' own height every 8 m: a cut face knows how far below them it is
  // the city's skyline from above, 2 m a cell, for the water to mirror
  const w2 = M.h2[0], h2 = M.h2[1], top = new Float32Array(w2 * h2); for (let j = 0; j < h2; j++) for (let i = 0; i < w2; i++) { const k = j * 2 * W + i * 2; top[j * w2 + i] = Math.max(C.T[k], C.R[k], C.T[k + 1]) / 100 - 40; }
  const noise = (() => { const m = 256, d = new Uint8Array(m * m * 4); let s = 77; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 2147483647 * 255; } const t = d2(d, m, m, T3.RGBAFormat, T3.UnsignedByteType, T3.LinearFilter); t.wrapS = t.wrapT = T3.RepeatWrapping; return t; })();
  const crop = (x, y, w, h, tw, th) => { const c = document.createElement('canvas'); c.width = tw; c.height = th; const g = c.getContext('2d'); g.drawImage(mask, x, y, w, h, 0, 0, tw, th); const t = new T3.CanvasTexture(c); t.flipY = false; t.generateMipmaps = false; t.minFilter = T3.LinearFilter; return t; };
  const v3 = a => new T3.Vector3(...a);
  const U = { uA: V(ao), uH: V(d2(top, w2, h2, T3.RedFormat, T3.FloatType, T3.NearestFilter)), uN: V(noise), uS: V(d2(sh, W, H, T3.RGBAFormat, T3.HalfFloatType, T3.LinearFilter)), cd: V(cd), cn: V(cn), gd: V(gd), td: V(td), sky: V(sky), shr: V(shr), tuf: V(tuf), lft: V(SH.leaves()), bbt: V(SH.billboard()),
    mM: V(crop(0, 0, W * 2, H * 2, W, H)), mN: V(null), mNb: V(new T3.Vector4()), ao0: V(v3(M.ao.o)), aos: V(v3(an).multiply(v3(M.ao.s))), sun: V(v3(M.sun)), cam: V(new T3.Vector3()), mapo: V(new T3.Vector4(...M.map)), uT: V(0) };
  const mat = (frag, vert = SH.V0, x = {}) => { const m = new T3.ShaderMaterial({ glslVersion: T3.GLSL3, uniforms: U, vertexShader: vert, fragmentShader: SH.LIB + SH.FIN + frag, side: T3.DoubleSide, ...x }); m.toneMapped = false; return m; };
  const mats = { ground: mat(SH.ground(false)), deck: mat(SH.ground(true)), city: mat(SH.city, SH.VC), water: mat(`#define STEPS ${LOW ? 26 : 60}\n#define GROW ${LOW ? '1.22' : '1.09'}\n` + SH.water), shrub: mat(SH.leaf('shr', 4, 2, 'vec3(.24,.32,.12)'), SH.VI), tuft: mat(SH.leaf('tuf', 4, 1, 'vec3(.12,.155,.06)'), SH.VI), tree: mat(SH.tree, SH.TV), rock: mat(SH.rock, SH.VI), car: mat(SH.car, SH.VI), cable: mat(SH.cable), far: mat(SH.far),
    pole: mat(SH.flat('1.4'), SH.VI), flag: mat(SH.flat('1.7,.16,.06'), SH.VI), dome: mat(SH.dome, 'out vec3 vP;out vec3 vN;out vec4 vE;void main(){vN=position;vP=position;vE=vec4(0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', { depthWrite: false }) };
  D = { C, M, U, mb, street, crop, mats, geos: shapes() }; D.fixed = fixed();
  return D;
}

/* ---------- shapes drawn many times ---------- */
const geoOf = (P, Uv, N, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', F(P, 3)); g.setAttribute('uv', F(Uv, 2)); g.setAttribute('normal', F(N, 3)); g.setIndex(I); return g; };
function shapes() {
  const cards = k => { const P = [], Uv = [], N = [], I = []; for (let i = 0; i < k; i++) { const a = i / k * Math.PI, c = Math.cos(a) / 2, s = Math.sin(a) / 2, b = P.length / 3; P.push(-c, -s, 0, c, s, 0, -c, -s, 1, c, s, 1); Uv.push(0, 0, 1, 0, 0, 1, 1, 1); for (let j = 0; j < 4; j++) N.push(-s * 2, c * 2, 0.9); I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } return geoOf(P, Uv, N, I); };
  // a broadleaf tree: leaf-spray cards on a lumpy crown, lit by the crown's own shape. q: cards a lobe
  const tree = (f, q, big, limbs) => {
    let s = 5 + f * 977; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, P = [], Uv = [], N = [], A = [], I = [], lob = [], nl = 6 + f;
    const limb = (a, b, r0, r1) => { const k = P.length / 3, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d); let u = [d[1], -d[0], 0]; const lu = Math.hypot(...u); u = lu < 0.01 ? [1, 0, 0] : u.map(v => v / lu); const w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]].map(v => v / L), m = limbs ? 6 : 4;
      for (let i = 0; i <= m; i++) { const t = i / m * 6.2832, c = Math.cos(t), e = Math.sin(t), n = [0, 1, 2].map(j => u[j] * c + w[j] * e); P.push(...a.map((v, j) => v + n[j] * r0), ...b.map((v, j) => v + n[j] * r1)); N.push(...n, ...n); Uv.push(-1, 0, -1, 0); A.push(1, 0, 0, 1, 0, 0); if (i < m) { const o = k + i * 2; I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } } };
    limb([0, 0, 0], [0.02, 0.01, 0.4], 0.030, 0.019);
    for (let i = 0; i < nl; i++) { const a = i / nl * 6.283 + r(), e = i === 0 ? 0 : 0.20 + 0.13 * r(), z = i === 0 ? 0.80 : 0.40 + 0.34 * r(), c = [Math.cos(a) * e, Math.sin(a) * e, z]; lob.push([...c, 0.16 + 0.07 * r()]); const l0 = 0.30 + 0.06 * r(); if (limbs) limb([0.02, 0.01, l0], [c[0] * 0.8, c[1] * 0.8, z - 0.04], 0.014, 0.004); }
    for (const [lx, ly, lz, lr] of lob) for (let i = 0; i < q; i++) {
      const t = r() * 6.283, zz = r() * 1.7 - 0.7, k = Math.sqrt(Math.max(0, 1 - zz * zz)), n = [k * Math.cos(t), k * Math.sin(t), zz], rr = lr * (0.55 + 0.5 * r()), o = [lx + n[0] * rr * 1.12, ly + n[1] * rr * 1.12, lz + n[2] * rr * 0.82], sz = (0.085 + 0.055 * r()) * big;
      let a = [r() - 0.5, r() - 0.5, (r() - 0.5) * 0.8]; const la = Math.hypot(...a); a = a.map(v => v / la); let b = [a[1] * n[2] - a[2] * n[1], a[2] * n[0] - a[0] * n[2], a[0] * n[1] - a[1] * n[0]]; const lb = Math.hypot(...b) || 1; b = b.map(v => v / lb);
      const kk = P.length / 3, v = (r() * 4) | 0, ux = (v % 2) * 0.5, uy = (v >> 1) * 0.5; let out = [o[0] * 1.1, o[1] * 1.1, (o[2] - 0.55) * 1.5]; const lg = Math.hypot(...out) || 1; out = out.map(e => e / lg);
      const nn = [n[0] * 0.55 + out[0] * 0.6, n[1] * 0.55 + out[1] * 0.6, n[2] * 0.55 + out[2] * 0.6 + 0.12], ln = Math.hypot(...nn), dp = Math.min(1, Math.max(0.12, Math.hypot(o[0], o[1]) * 1.7 + (o[2] - 0.42) * 1.35));
      for (const [i0, j0] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { P.push(o[0] + (a[0] * i0 + b[0] * j0) * sz, o[1] + (a[1] * i0 + b[1] * j0) * sz, o[2] + (a[2] * i0 + b[2] * j0) * sz); N.push(...nn.map(e => e / ln)); Uv.push(ux + (i0 + 1) / 4, uy + (j0 + 1) / 4); A.push(dp, 0, 0); }
      I.push(kk, kk + 1, kk + 2, kk + 2, kk + 1, kk + 3);
    }
    const g = geoOf(P, Uv, N, I); g.setAttribute('aN', F(A, 3)); return g;
  };
  const rock = k => { const g = new THREE.BoxGeometry(1, 0.8, 0.62, k, k, k), p = g.attributes.position, nz = (x, y, z) => Math.sin(x * 9.1 + y * 5.7) * 0.5 + Math.sin(y * 8.3 + z * 6.9) * 0.5; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), e = 1 + 0.20 * nz(x, y, z); p.setXYZ(i, x * e, y * e + 0.12 * z, z * e + 0.12 + 0.10 * x); } return g; };
  const car = (() => { const P = [], N = [], Uv = [], I = [], bx = (w, l, h, x, y, z, k) => { const g = new THREE.BoxGeometry(l, w, h).translate(x, y, z), b = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < 24; i++) Uv.push(k, 0); I.push(...[...g.index.array].map(i => i + b)); };
    bx(1.95, 4.9, 0.62, 0, 0, 0.72, 0); bx(1.7, 2.5, 0.60, -0.15, 0, 1.30, 1); bx(1.62, 2.0, 0.10, -0.15, 0, 1.64, 0); bx(0.5, 0.35, 0.22, -0.15, 0, 1.8, 3); for (const x of [-1.5, 1.5]) for (const y of [-0.88, 0.88]) bx(0.26, 0.72, 0.68, x, y, 0.34, 2); return geoOf(P, Uv, N, I); })();
  return { shrub: cards(3), tuft: cards(2), tree: [0, 1, 2].map(f => tree(f, 18, 1, true)), mid: [0, 1, 2].map(f => tree(f, 5, 1.75, false)), far: [0, 1, 2].map(f => tree(f, 2, 2.6, false)), rock: rock(2), rockFar: rock(1), car,
    pole: new THREE.CylinderGeometry(0.03, 0.03, 2.6, 6).rotateX(Math.PI / 2).translate(0, 0, 1.3), flag: new THREE.PlaneGeometry(1.1, 0.7).rotateX(Math.PI / 2).translate(0.55, 0, 2.25) };
}

/* ---------- what is the same on every hole: buildings, decks, water, cables ---------- */
const buf = (o, A, n) => new A(D.mb.buffer.slice(D.mb.byteOffset + o, D.mb.byteOffset + o + n * A.BYTES_PER_ELEMENT));
function fixed() {
  const { M, mats } = D, out = [], undiff = (o, m) => { const d = buf(o, Int32Array, m * 3), a = new Uint32Array(m * 3); let v = 0; for (let i = 0; i < a.length; i++) a[i] = v += d[i]; return a; };
  const put = (g, m, name) => { g.computeBoundingSphere(); g.userData.keep = true; const o = new THREE.Mesh(g, m); o.name = name; out.push(o); return o; };
  const tile = new Map();   // buildings in 320 m squares, one mesh each
  for (const c of M.chunks) {
    const n = c.n, p = buf(c.p, Uint16Array, n * 3), u = buf(c.u, Uint16Array, n * 3), b = buf(c.b, Int8Array, n * 6), P = new Float32Array(n * 3), Q = new Float32Array(n * 3), N = new Int8Array(n * 4), E = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { P[i * 3 + a] = c.o[a] + p[a * n + i] * c.s; Q[i * 3 + a] = c.uo[a] + u[a * n + i] * c.us; N[i * 4 + a] = b[a * n + i]; E[i * 3 + a] = b[(3 + a) * n + i] / (a === 0 ? 30 : a === 1 ? 127 : 10); }
    const k = c.far ? 'far' : Math.floor((P[0] + 4000) / 320) * 100 + Math.floor((P[1] + 4000) / 320); if (!tile.has(k)) tile.set(k, []); tile.get(k).push({ P, N, Q, E, I: undiff(c.i, c.m) });
  }
  for (const [k, L] of tile) {
    const all = (q, A) => { const o = new A(L.reduce((t, p) => t + p[q].length, 0)); let i = 0; for (const p of L) { o.set(p[q], i); i += p[q].length; } return o; }, I = all('I', Uint32Array); let i = 0, v = 0; for (const p of L) { for (let j = 0; j < p.I.length; j++) I[i++] += v; v += p.P.length / 3; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(all('P', Float32Array), 3)); g.setAttribute('normal', new THREE.BufferAttribute(all('N', Int8Array), 4, true)); g.setAttribute('aU', new THREE.BufferAttribute(all('Q', Float32Array), 3)); g.setAttribute('aB', new THREE.BufferAttribute(all('E', Float32Array), 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); put(g, mats.city, k === 'far' ? 'skyline' : 'city');
  }
  { const d = M.deck, n = d.n, p = buf(d.p, Uint16Array, n * 3), b = buf(d.b, Int8Array, n * 3), P = new Float32Array(n * 3), N = new Int8Array(n * 4), s = [0.025, 0.025, 0.002]; for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { P[i * 3 + a] = d.o[a] + p[a * n + i] * s[a]; N[i * 4 + a] = b[a * n + i]; }
    const I = undiff(d.i, d.m), parts = new Map(); for (let t = 0; t < I.length; t += 3) { const k = Math.floor(P[I[t] * 3] / 260) * 100 + Math.floor(P[I[t] * 3 + 1] / 260); if (!parts.has(k)) parts.set(k, []); parts.get(k).push(I[t], I[t + 1], I[t + 2]); }
    const pa = new THREE.BufferAttribute(P, 3), na = new THREE.BufferAttribute(N, 4, true), ea = new THREE.BufferAttribute(new Uint8Array(n * 4), 4);
    for (const L of parts.values()) { const g = new THREE.BufferGeometry(), bb = new THREE.Box3(), v = new THREE.Vector3(); g.setAttribute('position', pa); g.setAttribute('normal', na); g.setAttribute('aE', ea); g.setIndex(L); for (const i of L) bb.expandByPoint(v.fromBufferAttribute(pa, i)); const o = put(g, mats.deck, 'deck'); g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); o.userData.own = true; } }
  { const w = M.water, n = w.n, p = buf(w.p, Uint16Array, n * 3), d = buf(w.d, Uint8Array, n * 4), P = new Float32Array(n * 12), N = new Int8Array(n * 16), E = new Float32Array(n * 16), I = new Uint32Array(n * 6);
    for (let i = 0; i < n; i++) { const x = p[i] / 10 + D.C.X0, y = p[n + i] / 10 + D.C.Y0, z = p[2 * n + i] / 10 - 40; [[0, 0], [4, 0], [4, 4], [0, 4]].forEach(([a, b], c) => { const o = i * 4 + c; P[o * 3] = x + a; P[o * 3 + 1] = y + b; P[o * 3 + 2] = z; N[o * 4 + 2] = 127; E[o * 4] = d[i * 4 + c] / 8; }); I.set([0, 1, 2, 0, 2, 3].map(q => q + i * 4), i * 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aE', new THREE.BufferAttribute(E, 4)); g.setIndex(new THREE.BufferAttribute(I, 1)); put(g, mats.water, 'water'); }
  { const g = new THREE.PlaneGeometry(9000, 9000); g.translate(400, 600, -3); g.setAttribute('aE', F(new Float32Array(16), 4)); put(g, mats.far, 'plain'); }
  { const P = [], N = [], I = []; for (const L of M.cable) for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], r = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 0.1 ? 0.09 : 0.34, A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A).normalize(), u = (Math.abs(d.z) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1)).cross(d).normalize(), w = d.clone().cross(u), k = P.length / 3;
      for (let q = 0; q < 4; q++) { const n = u.clone().multiplyScalar(Math.cos(q * 1.571)).addScaledVector(w, Math.sin(q * 1.571)); for (const e of [A, B]) { P.push(e.x + n.x * r, e.y + n.y * r, e.z + n.z * r); N.push(n.x, n.y, n.z); } } for (let q = 0; q < 4; q++) { const j = (q + 1) % 4; I.push(k + q * 2, k + q * 2 + 1, k + j * 2, k + j * 2, k + q * 2 + 1, k + j * 2 + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', F(P, 3)); g.setAttribute('normal', F(N, 3)); g.setAttribute('aE', F(new Float32Array(P.length / 3 * 4), 4)); g.setIndex(I); put(g, mats.cable, 'cable'); }
  return out;
}

/* ---------- the ground, finest where it is mown and close to the play ---------- */
// Squares of 16 m split until they fit the land; every corner a finer neighbour puts on a square's edge is used by it too
// (a fan round the square's middle), so nothing shows through between them.
function buildGround(near, W3) {
  const { C, M, mats, street } = D, { G, T, R, thick, kT, W, H, X0, Y0 } = C, used = new Uint8Array(W * H), leaves = [], sw = M.street[0], z = k => G[k] / 100 - 40;
  const hid = k => R[k] > 0 && k > W * 3 && R[k - 3] > 0 && R[k + 3] > 0 && R[k - W * 3] > 0 && R[k + W * 3] > 0;
  for (let by = 0; by + 16 < H; by += 16) for (let bx = 0; bx + 16 < W; bx += 16) {
    const d = near(bx + 8 + X0, by + 8 + Y0), tol = d < 70 ? 0.03 : d < 170 ? 0.1 : d < 420 ? 0.35 : 0.9, min = d < 170 ? 1 : 2, st = [[bx, by, 16]];
    while (st.length) {
      const [x, y, s] = st.pop(), k = y * W + x, a = G[k], b = G[k + s], c = G[k + s * W], e = G[k + s * W + s]; let ok = true, any = false; const t = (d < 70 && kT[k + (s >> 1) * W + (s >> 1)] > 1 && kT[k] < 8 ? 0.012 : tol) * 100;
      for (let j = 0; j <= s && (ok || !any); j++) for (let i = 0; i <= s; i++) { const q = k + j * W + i, u = i / s, v = j / s; if (!any && !hid(q)) any = true; if (ok && Math.abs((a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + e * u) * v - G[q]) > t) ok = false; }
      if (!any) continue;
      if (s > min && !ok) { const g = s / 2; st.push([x, y, g], [x + g, y, g], [x, y + g, g], [x + g, y + g, g]); continue; }
      leaves.push(x, y, s); used[k] = used[k + s] = used[k + s * W] = used[k + s * W + s] = 1;
    }
  }
  const parts = new Map(); for (let l = 0; l < leaves.length; l += 3) { const k = (leaves[l] >> 8) * 64 + (leaves[l + 1] >> 8); if (!parts.has(k)) parts.set(k, []); parts.get(k).push(l); }
  const id = new Int32Array(W * H); let tris = 0;
  for (const L of parts.values()) {
    const Q = [], I = []; const v = k => { if (!id[k]) { Q.push(k); id[k] = Q.length; } return id[k] - 1; };
    for (const l of L) {
      const x = leaves[l], y = leaves[l + 1], s = leaves[l + 2], k = y * W + x, ring = [];
      for (let i = 0; i < s; i++) if (!i || used[k + i]) ring.push(k + i); for (let i = 0; i < s; i++) if (!i || used[k + s + i * W]) ring.push(k + s + i * W);
      for (let i = s; i > 0; i--) if (i === s || used[k + s * W + i]) ring.push(k + s * W + i); for (let i = s; i > 0; i--) if (i === s || used[k + i * W]) ring.push(k + i * W);
      if (ring.length === 4) { const [a, b, c, d] = ring.map(v); if (Math.abs(G[ring[0]] - G[ring[2]]) < Math.abs(G[ring[1]] - G[ring[3]])) I.push(a, b, c, a, c, d); else I.push(b, c, d, b, d, a); } else { const m = v(k + (s >> 1) * W + (s >> 1)), r = ring.map(v); for (let i = 0; i < r.length; i++) I.push(m, r[i], r[(i + 1) % r.length]); }
    }
    const n = Q.length, P = new Float32Array(n * 3), N = new Int8Array(n * 4), E = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const k = Q[i], x = k % W, y = (k - x) / W; id[k] = 0; P[i * 3] = x + X0; P[i * 3 + 1] = y + Y0; P[i * 3 + 2] = z(k);
let gx = (G[k + (x < W - 1 ? 1 : 0)] - G[k - (x ? 1 : 0)]) / 200, gy = (G[k + (y < H - 1 ? W : 0)] - G[k - (y ? W : 0)]) / 200, l = Math.hypot(gx, gy);
      if (l > 0.9 && x > 5 && y > 5 && x < W - 6 && y < H - 6) {   // a cut face: which way it looks is read over 10 m, so a wall across the grid is one face and not its steps
        let u = 0, v = 0; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const r = i * i + j * j; if (!r || r > 27) continue; const e = G[k + j * W + i]; u += i * e; v += j * e; } const q = Math.hypot(u, v); if (q > 0) { gx = u / q * l; gy = v / q * l; } }
      l = 127 / Math.hypot(gx, gy, 1); N[i * 4] = -gx * l; N[i * 4 + 1] = -gy * l; N[i * 4 + 2] = l;
      E[i * 4] = thick[k] && T[k] - G[k] > 250 ? 1 : 0; E[i * 4 + 1] = street[Math.min(M.street[1] - 1, y >> 3) * sw + Math.min(sw - 1, x >> 3)] / 10 - 10;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aE', new THREE.BufferAttribute(E, 4)); g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(I), 1) : new THREE.BufferAttribute(new Uint16Array(I), 1)); g.computeBoundingSphere();
    const o = new THREE.Mesh(g, mats.ground); o.name = 'ground'; W3.add(o); tris += I.length / 3;
  }
  return tris;
}

/* ---------- a hole ---------- */
export function buildSunken(h, k, { group }) {
  const { C, M, U, mats, geos } = D, f = h.frame, fm = frameMath(f), W = new THREE.Group(); W.matrixAutoUpdate = false; W.name = 'sunken';
  const [rx, ry] = [f.dir[1], -f.dir[0]], [fx, fy] = f.dir, [ax, ay] = f.at;
  W.matrix.set(rx, ry, 0, -(ax * rx + ay * ry), 0, 0, 1, -f.base, -fx, -fy, 0, ax * fx + ay * fy, 0, 0, 0, 1); group.add(W); W.updateMatrixWorld(true);
  const near = nearHole(C, k), L = [...M.lines[k], ...M.tees[k]], xs = L.map(p => p[0]), ys = L.map(p => p[1]);
  { const x0 = Math.max(M.map[0], Math.floor(Math.min(...xs) - 60)), y0 = Math.max(M.map[1], Math.floor(Math.min(...ys) - 60)), x1 = Math.min(M.map[0] + M.map[2], Math.ceil(Math.max(...xs) + 60)), y1 = Math.min(M.map[1] + M.map[3], Math.ceil(Math.max(...ys) + 60)), w = (x1 - x0) * 2, q = (y1 - y0) * 2; U.mN.value?.dispose(); U.mN.value = D.crop((x0 - M.map[0]) * 2, (y0 - M.map[1]) * 2, w, q, w, q); U.mNb.value.set(x0, y0, x1 - x0, y1 - y0); }
  for (const o of D.fixed) W.add(o);
  let tris = buildGround(near, W); for (const o of D.fixed) tris += (o.geometry.index ? o.geometry.index.count : 0) / 3;
  const inst = (geo, L2, m, name) => {
    if (!L2.length) return; const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]);
    const A = new Float32Array(L2.length * 4), B = new Float32Array(L2.length * 4), bb = new THREE.Box3(), v = new THREE.Vector3(); let big = 0; L2.forEach((p, i) => { A.set(p.slice(0, 4), i * 4); B.set(p.slice(4, 8), i * 4); bb.expandByPoint(v.set(p[0], p[1], p[2])); big = Math.max(big, p[4], p[5]); });
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = L2.length; g.userData.shared = true; g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += big + 2;
    const o = new THREE.Mesh(g, m); o.name = name; W.add(o);
    o.userData.placeAt = { count: L2.length, get: (i, m4) => { const p = L2[i], [w, t] = name === 'tree' ? [p[5], p[4]] : [p[4], p[5]], c = Math.cos(p[3]), s = Math.sin(p[3]); return m4.set(c * w, -s * w, 0, p[0], s * w, c * w, 0, p[1], 0, 0, t, p[2], 0, 0, 0, 1); } };   // for the flyover check
    tris += L2.length * geo.index.count / 3;
  };
  const pick = (kd, fn) => { const P = C.props[kd], out = []; for (let i = 0; i < P.length; i += 8) { if (kd === 'tuft' || kd === 'shrub') { const q = C.kT[C.idx(P[i], P[i + 1])]; if (q > 1 && q < 7) continue; }   // none in the sand or on mown grass
       const d = near(P[i], P[i + 1]); if (fn(d, i / 8, P[i + 4])) { const p = Array.from(P.subarray(i, i + 8)); p.d = d; out.push(p); } } return out; };
  const some = i => (i * 0.618034) % 1, blocks = (L2, s) => { const m = new Map(); for (const p of L2) { const q = Math.floor(p[0] / s) * 97 + Math.floor(p[1] / s); if (!m.has(q)) m.set(q, []); m.get(q).push(p); } return [...m.entries()]; };
  const trees = pick('tree', (d, i) => d < 300 || some(i) < (d < 700 ? 0.8 : 0.5));
  for (const t of [0, 1, 2]) inst(geos.tree[t], trees.filter(p => p.d < (LOW ? 60 : 85) && p[6] === t), mats.tree, 'tree');
  for (const [q, L2] of blocks(trees.filter(p => p.d >= (LOW ? 60 : 85) && p.d < 240), 230)) inst(geos.mid[Math.abs(q) % 3], L2, mats.tree, 'tree');
  for (const [q, L2] of blocks(trees.filter(p => p.d >= 240), 420)) inst(geos.far[Math.abs(q) % 3], L2, mats.tree, 'tree');
  for (const [, L2] of blocks(pick('shrub', (d, i, s) => d < 120 || (d < 420 && some(i) < 0.5) || (s > 3.4 && some(i) < 0.6)), 420)) inst(geos.shrub, L2, mats.shrub, 'shrub');
  for (const [, L2] of blocks(pick('tuft', (d, i) => d < (LOW ? 34 : 60) || (d < (LOW ? 80 : 120) && some(i) < 0.4)), 200)) inst(geos.tuft, L2, mats.tuft, 'tuft');
  const rocks = pick('rock', (d, i, s) => d < 160 || s > 1.6); inst(geos.rock, rocks.filter(p => p.d < 60), mats.rock, 'rock'); inst(geos.rockFar, rocks.filter(p => p.d >= 60), mats.rock, 'rock');
  inst(geos.car, pick('car', d => d < 420), mats.car, 'car');
  const pin = fm.toCourse(...h.pin), flags = pick('flag', () => true).filter(p => Math.hypot(p[0] - pin[0], p[1] - pin[1]) > 40); inst(geos.pole, flags, mats.pole, 'pole'); inst(geos.flag, flags, mats.flag, 'flag');
  const dome = new THREE.Mesh(new THREE.SphereGeometry(6000, 32, 16), mats.dome); dome.renderOrder = -9; dome.frustumCulled = false; dome.name = 'dome'; W.add(dome);
  dome.matrixAutoUpdate = false;
  NOW = { h, W, tris: Math.round(tris) };
  return { anims: [(dt, clock) => { U.uT.value = clock % 3600; }], trees: [], tris: NOW.tris };
}
// before a frame: where the eye is, in the city's axes
export function eye(camera) { if (!NOW) return; NOW.W.updateMatrixWorld(); camera.updateMatrixWorld(); const p = D.U.cam.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(NOW.inv ||= new THREE.Matrix4().copy(NOW.W.matrixWorld).invert()), d = NOW.dome ||= NOW.W.getObjectByName('dome'); d.matrix.makeTranslation(p.x, p.y, p.z); d.matrixWorldNeedsUpdate = true; }
export function sunDirOf(h, out) { const s = D.M.sun, [x, z] = frameMath(h.frame).vecToHole(s[0], s[1]); return out.set(x, s[2], z).normalize(); }

/* ---------- the map and the lies ---------- */
export function mapPaint(T, h) {
  const { C } = D, { toCourse } = frameMath(h.frame), P = { desert: '#77746d', rough: '#3d6a2b', firstcut: '#4c7d33', fairway: '#5e9a3a', fringe: '#6aa844', green: '#7cc65b', tee: '#86b85e', sand: '#e8d29a', water: '#2f6a78', void: '#15110f' };
  return (x, z) => { const [X, Y] = toCourse(x, z), q = C.idx(X, Y); if (C.R[q]) return '#33322f'; for (const [cx, cy, w, d, a] of C.M.slabs) { const c = Math.cos(a), s = Math.sin(a), dx = X - cx, dy = Y - cy; if (Math.abs(dx * c + dy * s) < Math.max(w, 3) / 2 && Math.abs(-dx * s + dy * c) < d / 2) return '#4b4944'; } const s = T.surfaceAt(x, z); if (s === 'water' && C.kT[q] === 9) return '#2b2a26'; if (s === 'desert' && C.thick[q]) return '#9a978c'; return P[s] || P.desert; };
}
export const lieName = (h, x, z, y) => { const { C } = D, [X, Y] = frameMath(h.frame).toCourse(x, z), q = C.idx(X, Y), Z = (y ?? -99) + h.frame.base + 0.7; return C.R[q] && Z > C.R[q] / 100 - 40 ? 'Rooftop' : C.G[q] < 3300 ? 'Rubble' : 'Street'; };
