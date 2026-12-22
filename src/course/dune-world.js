// Draws the Buried Kingdom (global THREE). One land for all nine holes, drawn from the same maps the ball plays on
// (dune-land.js): the ground is triangulated here, finest near the hole's lines; the ruins and the desert out to the horizon
// come packed in assets/dune/mesh.bin. The light was worked out ahead of time (light.bin: how high the shade reaches over every
// metre; fill.webp: the light that isn't the sun's), so there is no shadow pass and no real light on the land; the game's own
// sun and sky only light the ball, the pin and the markers. Shaders: dune-shaders.js. Everything is in land axes (X with the
// wind, Y true south, Z up) under one group turned into the hole's frame.
import { heights, frameMath } from './cavern.js';
import { nearHole, climbBack as back } from './dune-land.js';
import * as SH from './dune-shaders.js';

const LOW = matchMedia('(pointer: coarse)').matches || !!window.__lowq;
let D = null, NOW = null;
const F = (a, n) => new THREE.Float32BufferAttribute(a, n), V = v => ({ value: v });

export async function initDune(C) {
  const M = C.M, [X0, Y0, W, H] = M.map, n = W * H, T3 = THREE, at = f => C.url(f).href, G = C.G;
  const load = (f, set) => new Promise((ok, no) => new T3.TextureLoader().load(at(f), t => { set(t); ok(t); }, undefined, no));
  const rep = t => { t.wrapS = t.wrapT = T3.RepeatWrapping; t.flipY = false; t.anisotropy = LOW ? 4 : 8; }, map = t => { t.flipY = false; t.generateMipmaps = false; t.minFilter = T3.LinearFilter; }, up = t => { rep(t); t.flipY = true; }, sk = t => { t.generateMipmaps = false; t.minFilter = T3.LinearFilter; };
  const [lb, mb, ca, cb, gr, td, rel, sky, fill, mown] = await Promise.all([C.bytes('light.bin'), C.bytes('mesh.bin'), load('cliff-a.webp', rep), load('cliff-b.webp', rep), load('grain.webp', rep), load('turf.webp', rep), load('relief.webp', up), load('sky.webp', sk), load('fill.webp', map), load('mown.png', map)]);
  const half = T3.DataUtils.toHalfFloat, d2 = (a, w, h, f, ty, fi) => { const t = new T3.DataTexture(a, w, h, f, ty); t.minFilter = t.magFilter = fi; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const sh = new Uint16Array(n * 4), lut = new Uint16Array(65536); for (let i = 0; i < 65536; i++) lut[i] = half(i / 100 - 40);
  for (let c = 0; c < 4; c++) { const h = heights(lb, n * 2 * c, W, H); for (let i = 0; i < n; i++) sh[i * 4 + c] = lut[h[i]]; }
  // which way the ground faces; a cliff's is read over 9 m, so a wall across the grid is one face and not its steps
  const nm = new Uint16Array(n * 2), nl = new Uint16Array(2049); for (let i = 0; i < 2049; i++) nl[i] = half((i - 1024) / 1024);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x; let gx = (G[k + (x < W - 1 ? 1 : 0)] - G[k - (x ? 1 : 0)]) / 200, gy = (G[k + (y < H - 1 ? W : 0)] - G[k - (y ? W : 0)]) / 200, l = gx * gx + gy * gy;
    if (l > 0.8 && x > 4 && y > 4 && x < W - 5 && y < H - 5) { let u = 0, v = 0; for (let j = -4; j <= 4; j += 2) for (let i = -4; i <= 4; i += 2) { const e = G[k + j * W + i]; u += i * e; v += j * e; } const q = Math.hypot(u, v), m = Math.sqrt(l); if (q > 0) { gx = gx * 0.3 + u / q * m * 0.7; gy = gy * 0.3 + v / q * m * 0.7; } l = gx * gx + gy * gy; }
    l = 1024 / Math.sqrt(1 + l); nm[k * 2] = nl[Math.round(1024 - gx * l)]; nm[k * 2 + 1] = nl[Math.round(1024 - gy * l)];
  }
  // a wall that crosses the grid at an angle is a row of steps on it: its top edge and its foot are drawn along the line the steps make
  const cls = new Uint8Array(n), slip = new Map(), J = 90;
  for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) { const k = y * W + x, g = G[k]; let lo = g, hi = g; for (const q of [k + 1, k - 1, k + W, k - W]) { if (G[q] < lo) lo = G[q]; if (G[q] > hi) hi = G[q]; } if (g - lo > J && hi - g < J * 0.5) cls[k] = 1; else if (hi - g > J && g - lo < J * 0.5) cls[k] = 2; }
  for (let y = 5; y < H - 5; y++) for (let x = 5; x < W - 5; x++) {   // a line fitted through its neighbours; near a corner, where no line fits, only a little
    const k = y * W + x, c = cls[k]; if (!c) continue; let a = 0, b = 0, m = 0, xx = 0, xy = 0, yy = 0; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const q = k + j * W + i; if (cls[q] === c && i * i + j * j < 27 && Math.abs(G[q] - G[k]) < 140) { a += i; b += j; m++; xx += i * i; xy += i * j; yy += j * j; } } if (m < 4) continue;
    a /= m; b /= m; xx = xx / m - a * a; yy = yy / m - b * b; xy = xy / m - a * b; const t = 0.5 * Math.atan2(2 * xy, xx - yy), nx = -Math.sin(t), ny = Math.cos(t), res = xx * nx * nx + 2 * xy * nx * ny + yy * ny * ny, d = a * nx + b * ny, w = res < 0.35 ? 1 : res < 1 ? 0.5 : 0; if (w && Math.abs(d) < 1.4) slip.set(k, [nx * d * w, ny * d * w]); }
  // which way each wall looks, read over 10 m and carried a few metres past it (every 2 m)
  const wW = W >> 1, wH = H >> 1, wd = new Uint8Array(wW * wH * 4).fill(128); for (let y = 5; y < wH - 5; y++) for (let x = 5; x < wW - 5; x++) { const k = y * 2 * W + x * 2, near = q => Math.abs(G[q + 2] - G[q - 2]) + Math.abs(G[q + 2 * W] - G[q - 2 * W]) > 380; if (!near(k) && !near(k + 3) && !near(k - 3) && !near(k + 3 * W) && !near(k - 3 * W)) continue; let u = 0, v = 0; for (let j = -8; j <= 8; j += 2) for (let i = -8; i <= 8; i += 2) { const e = G[k + j * W + i], g = i * i + j * j > 70 ? 0 : 1; u -= i * e * g; v -= j * e * g; } const q = Math.hypot(u, v) || 1; wd[(y * wW + x) * 4] = 127.5 + 127 * u / q; wd[(y * wW + x) * 4 + 1] = 127.5 + 127 * v / q; }
  // the land from above every 2 m (r, with the ruins; g without), for the water to mirror
  const w2 = W >> 1, h2 = H >> 1, top = new Float32Array(w2 * h2 * 2); for (let j = 0; j < h2; j++) for (let i = 0; i < w2; i++) { const z = G[j * 2 * W + i * 2] / 100 - 40; top[(j * w2 + i) * 2] = top[(j * w2 + i) * 2 + 1] = z; }
  for (const [x, y, w, d, a, hi] of M.boxes) { const c = Math.cos(a), s = Math.sin(a), r = Math.hypot(w, d) / 2; for (let j = Math.floor((y - r - Y0) / 2); j <= (y + r - Y0) / 2; j++) for (let i = Math.floor((x - r - X0) / 2); i <= (x + r - X0) / 2; i++) { const dx = i * 2 + X0 - x, dy = j * 2 + Y0 - y; if (i >= 0 && j >= 0 && i < w2 && j < h2 && Math.abs(dx * c + dy * s) < w / 2 + 1 && Math.abs(-dx * s + dy * c) < d / 2 + 1) top[(j * w2 + i) * 2] = Math.max(top[(j * w2 + i) * 2], hi); } }
  const noise = (() => { const m = 256, d = new Uint8Array(m * m * 4); let s = 77; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 2147483647 * 255; } const t = d2(d, m, m, T3.RGBAFormat, T3.UnsignedByteType, T3.LinearFilter); t.wrapS = t.wrapT = T3.RepeatWrapping; return t; })();
  const uK = d2(C.kind.slice(), W, H, T3.RedIntegerFormat, T3.UnsignedByteType, T3.NearestFilter); uK.internalFormat = 'R8UI';
  const v3 = a => new T3.Vector3(...a);
  const U = { uN: V(noise), uS: V(d2(sh, W, H, T3.RGBAFormat, T3.HalfFloatType, T3.LinearFilter)), uG: V(d2(nm, W, H, T3.RGFormat, T3.HalfFloatType, T3.LinearFilter)), uH: V(d2(top, w2, h2, T3.RGFormat, T3.FloatType, T3.NearestFilter)), uK: V(uK), uW: V(d2(wd, wW, wH, T3.RGBAFormat, T3.UnsignedByteType, T3.LinearFilter)), uF: V(fill), ca: V(ca), cb: V(cb), gr: V(gr), td: V(td), rel: V(rel), sky: V(sky),
    mA: V(mown), mH: V(mown), mHb: V(new T3.Vector4(-9999, -9999, 1, 1)), sun: V(v3(M.sun)), srot: V(M.srot), cam: V(new T3.Vector3()), mapo: V(new T3.Vector4(...M.map)), uT: V(0) };
  const mat = (frag, vert = SH.V0, x = {}) => { const m = new T3.ShaderMaterial({ glslVersion: T3.GLSL3, uniforms: U, vertexShader: vert, fragmentShader: SH.LIB + SH.FIN + frag, side: T3.DoubleSide, ...x }); m.toneMapped = false; return m; };
  const mats = { ground: mat(SH.ground(false)), far: mat(SH.ground(true)), ruin: mat(SH.ruin, SH.VR), water: mat(`#define STEPS ${LOW ? 22 : 46}\n#define GROW ${LOW ? '1.24' : '1.11'}\n` + SH.water), palm: mat(SH.palm, SH.VPALM), leafy: mat(SH.leafy, SH.VI), lump: mat(SH.lump, SH.VI),
    dome: mat(SH.dome, 'out vec3 vP;out vec3 vN;out vec4 vE;void main(){vN=position;vP=position;vE=vec4(0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', { depthWrite: false }) };
  D = { C, M, U, mb, slip, mats, load, map, geos: shapes() }; D.fixed = fixed();
  return D;
}

/* ---------- shapes drawn many times ---------- */
function shapes() {
  const make = f => { let s = 4711; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, P = [], N = [], C = [], T = [], U = [], I = []; f({ r, I, v: (p, n, c, t = [0, 1], u = [0, 0]) => { P.push(...p); const l = Math.hypot(...n) || 1; N.push(...n.map(e => e / l)); C.push(...c); T.push(...t); U.push(...u); return P.length / 3 - 1; } }); const g = new THREE.BufferGeometry(); for (const [k, a, q] of [['position', P, 3], ['normal', N, 3], ['aC', C, 3], ['aT', T, 2], ['uv', U, 2]]) g.setAttribute(k, F(a, q)); g.setIndex(I); return g; };
  // a date palm: a ringed trunk, arching fronds folded along the rib (leaflets cut by the shader near by), dead ones hanging under
  const palm = (nf, seg, sides, rings) => make(({ r, v, I }) => {
    for (let j = 0; j <= rings; j++) { const t = j / rings, R = 0.30 - 0.09 * t + (j === 0 ? 0.08 : 0); for (let i = 0; i <= sides; i++) { const a = i / sides * 6.2832, k = v([Math.cos(a) * R, Math.sin(a) * R, 0], [Math.cos(a), Math.sin(a), 0], [0.30, 0.225, 0.145], [t, 0.8], [-1, 0]); if (j && i) I.push(k - 1, k, k - sides - 1, k - 1, k - sides - 1, k - sides - 2); } }
    for (let f = 0; f < nf; f++) {
      const dead = f >= nf * 0.86, a = f * 2.39996 + r() * 0.3, up = dead ? -0.9 : 1.15 - 1.35 * f / nf, L = (dead ? 1.7 : 2.9) * (0.88 + 0.24 * r()), c = Math.cos(a), s = Math.sin(a), wd = dead ? 0.24 : 0.44; let x = 0.1, z = 0.05, an = up; const col = dead ? [0.34, 0.26, 0.13] : [0.125 + 0.04 * r(), 0.19 + 0.05 * r(), 0.055], li = dead ? 0.4 : 0.55 + 0.45 * (1 - f / nf);
      for (let j = 0; j <= seg; j++) { const t = j / seg, w = wd * Math.min(1, 0.35 + t * 3), nx = -Math.sin(an), nz = Math.cos(an), q = 0.55; for (const e of [-1, 0, 1]) { const k = v([c * x - s * e * w, s * x + c * e * w, z - Math.abs(e) * w * q], [c * nx - s * e * q, s * nx + c * e * q, nz], col, [1, li], [t, e]); if (j && e > -1) I.push(k - 4, k - 3, k - 1, k - 1, k - 3, k); } x += Math.cos(an) * L / seg; z += Math.sin(an) * L / seg; an -= 1.9 / seg * (0.6 + t); }
    } });
  const blades = (nb, sp, col, ball) => make(({ r, v, I }) => { for (let i = 0; i < nb; i++) { const a = r() * 6.283, l = ball ? 0.2 + r() * 1.25 : 0.15 + r() * sp * 0.8, c = Math.cos(a), s = Math.sin(a), h = ball ? Math.max(0.16, 1 - l * 0.55) * (0.65 + 0.4 * r()) : 0.5 + 0.5 * r(), b = ball ? r() * 0.3 : r() * 0.12, w = ball ? (nb > 99 ? 0.028 : 0.055) : nb > 9 ? 0.012 : 0.04, q = 0.5 + 0.5 * Math.min(1, l), k = v([c * b - s * w, s * b + c * w, ball ? 0.1 * r() : 0], [c * 0.5, s * 0.5, 0.7], col.map(e => e * 0.55)), e = v([c * b + s * w, s * b - c * w, 0], [c * 0.5, s * 0.5, 0.7], col.map(e => e * 0.55)); const m = v([c * l * 0.33 - s * w * 1.5, s * l * 0.33 + c * w * 1.5, h * 0.7], [c * 0.6, s * 0.6, 0.6], col), o = v([c * l * 0.33 + s * w * 1.5, s * l * 0.33 - c * w * 1.5, h * 0.7], [c * 0.6, s * 0.6, 0.6], col), t = v([c * l * 0.5, s * l * 0.5, h * (0.75 + 0.25 * (1 - q * 0.4))], [c * 0.6, s * 0.6, 0.6], col.map(e => e * 1.35)); I.push(k, e, m, m, e, o, m, o, t); } });
  const lump = (k, sq) => { const g = new THREE.BoxGeometry(1, sq ? 1 : 0.8, 1, k, k, k), p = g.attributes.position, nz = (x, y, z) => Math.sin(x * 9.1 + y * 5.7) * 0.5 + Math.sin(y * 8.3 + z * 6.9) * 0.5; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), e = 1 + (sq ? 0.05 : 0.22) * nz(x, y, z); p.setXYZ(i, x * e, y * e + (sq ? 0 : 0.12 * z), z * e * (sq ? 1 : 0.8) + (sq ? 0.5 : 0.26)); } g.setAttribute('aC', F(new Float32Array(p.count * 3).fill(1), 3)); g.deleteAttribute('uv'); return g; };
  const cross = (col) => blades(5, 1, col);
  return { palm: palm(30, 5, 7, 5), palmMid: palm(18, 3, 4, 2), palmFar: palm(10, 2, 3, 1), tuft: [blades(LOW ? 30 : 46, 1.15, [0.46, 0.39, 0.17]), blades(LOW ? 30 : 46, 1.15, [0.27, 0.29, 0.10])], tuftFar: [cross([0.42, 0.36, 0.16]), cross([0.25, 0.27, 0.095])], bush: blades(LOW ? 150 : 220, 1, [0.205, 0.225, 0.12], true), bushFar: blades(44, 1, [0.20, 0.22, 0.115], true), rock: lump(2), rockFar: lump(1), block: lump(2, true), blockFar: lump(1, true) };
}

/* ---------- what is the same on every hole: ruins, far desert, water ---------- */
const buf = (o, A, n) => new A(D.mb.buffer.slice(D.mb.byteOffset + o, D.mb.byteOffset + o + n * A.BYTES_PER_ELEMENT));
function fixed() {
  const { M, mats } = D, out = [], put = (g, m, name) => { g.computeBoundingSphere(); g.userData.keep = true; const o = new THREE.Mesh(g, m); o.name = name; out.push(o); return o; };
  for (const c of M.chunks) {
    const n = c.n, p = buf(c.p, Uint16Array, n * 3), b = buf(c.b, Int8Array, n * 3), cc = buf(c.c, Uint8Array, n * 4), l = buf(c.l, Uint8Array, n * 4), P = new Float32Array(n * 3), N = new Int8Array(n * 4), K = new Uint8Array(n * 4), Lg = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { for (let a = 0; a < 3; a++) { P[i * 3 + a] = c.o[a] + p[a * n + i] * c.s; N[i * 4 + a] = b[a * n + i]; } for (let a = 0; a < 4; a++) { Lg[i * 4 + a] = l[a * n + i]; K[i * 4 + a] = cc[a * n + i]; } }
    const d = buf(c.i, Int32Array, c.m * 3), I = new Uint32Array(c.m * 3); let v = 0; for (let i = 0; i < I.length; i++) I[i] = v += d[i];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(K, 4, true)); g.setAttribute('aL', new THREE.BufferAttribute(Lg, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); put(g, mats.ruin, 'ruin');
  }
  { const f = M.far, nx = f.nx, ny = f.ny, n = nx * ny, z = buf(f.z, Uint16Array, n), kd = buf(f.k, Uint8Array, n), hd = buf(f.h, Uint8Array, n), P = new Float32Array(n * 3), N = new Int8Array(n * 4), E = new Float32Array(n * 4), at = (i, j) => (z[j * nx + i] - 2000) / 20 + (hd[j * nx + i] ? 40 : 0);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, a = Math.max(0, i - 1), b = Math.min(nx - 1, i + 1), c = Math.max(0, j - 1), e = Math.min(ny - 1, j + 1), gx = (at(b, j) - at(a, j)) / (f.x[b] - f.x[a]), gy = (at(i, e) - at(i, c)) / (f.y[e] - f.y[c]), l = 127 / Math.hypot(gx, gy, 1); P.set([f.x[i], f.y[j], (z[k] - 2000) / 20], k * 3); N.set([-gx * l, -gy * l, l, 0], k * 4); E[k * 4] = kd[k]; }
    const pa = new THREE.BufferAttribute(P, 3), na = new THREE.BufferAttribute(N, 4, true), ea = new THREE.BufferAttribute(E, 4), S = 40;
    for (let b = 0; b < ny - 1; b += S) for (let a = 0; a < nx - 1; a += S) { const I = [], bb = new THREE.Box3(), v = new THREE.Vector3(); for (let j = b; j < Math.min(b + S, ny - 1); j++) for (let i = a; i < Math.min(a + S, nx - 1); i++) { const k = j * nx + i; if (hd[k] && hd[k + 1] && hd[k + nx] && hd[k + nx + 1]) continue; I.push(k, k + 1, k + nx + 1, k, k + nx + 1, k + nx); } if (!I.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', pa); g.setAttribute('normal', na); g.setAttribute('aE', ea); g.setIndex(I); for (const i of I) bb.expandByPoint(v.fromBufferAttribute(pa, i)); const o = put(g, mats.far, 'desert'); g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); void o; } }
  { const f = M.far, y0 = f.y[0], y1 = f.y[f.ny - 1], g = new THREE.PlaneGeometry(1250, y1 - y0); g.translate(-5, (y0 + y1) / 2, 0); put(g, mats.water, 'water'); }
  return out;
}

/* ---------- the ground, finest where it is mown and close to the play ---------- */
// Squares of 16 m split until they fit the land; every corner a finer neighbour puts on a square's edge is used by it too
// (a fan round the square's middle), so nothing shows through between them.
function buildGround(near, W3) {
  const { C, mats, slip } = D, { G, kS, W, H, X0, Y0 } = C, used = new Uint8Array(W * H), leaves = [];
  for (let by = 0; by < H - 1; by += 16) for (let bx = 0; bx < W - 1; bx += 16) {
    const d = near(bx + 8 + X0, by + 8 + Y0), tol = d < 60 ? 0.04 : d < 170 ? 0.13 : d < 420 ? 0.4 : 1.1, min = d < 210 ? 1 : 2, st = [[bx, by, 16]];
    while (st.length) {
      const [x, y, s] = st.pop(), k = y * W + x; if (x >= W - 1 || y >= H - 1) continue; let ok = x + s < W && y + s < H, wet = true;
      if (ok) { const a = G[k], b = G[k + s], c = G[k + s * W], e = G[k + s * W + s], t = (d < 60 && kS[k + (s >> 1) * W + (s >> 1)] > 1 && kS[k] < 8 ? 0.015 : tol) * 100; for (let j = 0; j <= s && (ok || wet); j++) for (let i = 0; i <= s; i++) { const g = G[k + j * W + i], u = i / s, v = j / s; if (g > 3750) wet = false; if (ok && Math.abs((a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + e * u) * v - g) > t) ok = false; } if (wet) continue; }
      if (s > min && !ok || x + s >= W || y + s >= H) { if (s === 1) continue; const g = s / 2; st.push([x, y, g], [x + g, y, g], [x, y + g, g], [x + g, y + g, g]); continue; }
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
    const n = Q.length, P = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = Q[i], x = k % W; id[k] = 0; P[i * 3] = x + X0; P[i * 3 + 1] = (k - x) / W + Y0; const e = slip.get(k); if (e) { P[i * 3] += e[0]; P[i * 3 + 1] += e[1]; } P[i * 3 + 2] = G[k] / 100 - 40; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(I), 1) : new THREE.BufferAttribute(new Uint16Array(I), 1)); g.computeBoundingSphere();
    const o = new THREE.Mesh(g, mats.ground); o.name = 'ground'; W3.add(o); tris += I.length / 3;
  }
  return tris;
}

/* ---------- a hole ---------- */
export function buildDune(h, k, { group }) {
  const { C, M, U, mats, geos } = D, f = h.frame, W = new THREE.Group(); W.matrixAutoUpdate = false; W.name = 'dune';
  const [rx, ry] = [f.dir[1], -f.dir[0]], [fx, fy] = f.dir, [ax, ay] = f.at;
  W.matrix.set(rx, ry, 0, -(ax * rx + ay * ry), 0, 0, 1, -f.base, -fx, -fy, 0, ax * fx + ay * fy, 0, 0, 0, 1); group.add(W); W.updateMatrixWorld(true);
  const near = nearHole(C, k); if (U.mH.value !== U.mA.value) U.mH.value.dispose(); U.mH.value = U.mA.value; U.mHb.value.set(-9999, -9999, 1, 1);
  const mine = NOW = { h, W, ready: D.load(`mown-${k + 1}.png`, D.map).then(t => { if (NOW !== mine) return t.dispose(); U.mH.value = t; U.mHb.value.set(...M.mown[k]); }) };
  window.__canyonReady = false; mine.ready.then(() => { window.__canyonReady = true; });
  for (const o of D.fixed) W.add(o);
  let tris = buildGround(near, W); for (const o of D.fixed) tris += (o.geometry.index ? o.geometry.index.count : 0) / 3;
  const inst = (geo, L2, m, name) => {
    if (!L2.length) return; const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]);
    const A = new Float32Array(L2.length * 4), B = new Float32Array(L2.length * 4), bb = new THREE.Box3(), v = new THREE.Vector3(); let big = 0; L2.forEach((p, i) => { A.set(p.slice(0, 4), i * 4); B.set(p.slice(4, 8), i * 4); bb.expandByPoint(v.set(p[0], p[1], p[2])); big = Math.max(big, p[4] + 3, p[5]); });
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = L2.length; g.userData.shared = true; g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += big + 2;
    const o = new THREE.Mesh(g, m); o.name = name; W.add(o);
    o.userData.placeAt = { count: L2.length, get: (i, m4) => { const p = L2[i], c = Math.cos(p[3]), s = Math.sin(p[3]); if (name === 'palm') return m4.set(c * p[5], -s * p[5], 0, p[0], s * p[5], c * p[5], 0, p[1], 0, 0, p[5], p[2] + p[4], 0, 0, 0, 1); return m4.set(c * p[4], -s * p[4], 0, p[0], s * p[4], c * p[4], 0, p[1], 0, 0, p[5], p[2], 0, 0, 0, 1); } };   // for the flyover check
    tris += L2.length * geo.index.count / 3;
  };
  const pick = (kd, fn) => { const P = C.props[kd], out = []; for (let i = 0; i < P.length; i += 8) { const d = near(P[i], P[i + 1]); if (fn(d, i / 8, P[i + 4])) { const p = Array.from(P.subarray(i, i + 8)); p.d = d; out.push(p); } } return out; };
  const some = i => (i * 0.618034) % 1, blocks = (L2, s) => { const m = new Map(); for (const p of L2) { const q = Math.floor(p[0] / s) * 97 + Math.floor(p[1] / s); if (!m.has(q)) m.set(q, []); m.get(q).push(p); } return [...m.values()]; };
  const palms = pick('palm', () => true), pn = LOW ? 70 : 110; inst(geos.palm, palms.filter(p => p.d < pn), mats.palm, 'palm'); inst(geos.palmMid, palms.filter(p => p.d >= pn && p.d < 330), mats.palm, 'palm'); inst(geos.palmFar, palms.filter(p => p.d >= 330), mats.palm, 'palm');
  const tufts = pick('tuft', (d, i) => d < 150 || some(i) < 0.25), tn = LOW ? 34 : 55; for (const t of [0, 1]) { const L = tufts.filter(p => p[6] === t); for (const q of blocks(L.filter(p => p.d < tn), 260)) inst(geos.tuft[t], q, mats.leafy, 'tuft'); for (const q of blocks(L.filter(p => p.d >= tn), 700)) inst(geos.tuftFar[t], q, mats.leafy, 'tuft'); }
  const bush = pick('bush', () => true); inst(geos.bush, bush.filter(p => p.d < 90), mats.leafy, 'bush'); inst(geos.bushFar, bush.filter(p => p.d >= 90), mats.leafy, 'bush');
  for (const kd of ['rock', 'block']) { const L = pick(kd, (d, i, s) => d < 220 || s > 2.2); inst(geos[kd], L.filter(p => p.d < 70), mats.lump, kd); inst(geos[kd + 'Far'], L.filter(p => p.d >= 70), mats.lump, kd); }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(6000, 32, 16), mats.dome); dome.renderOrder = -9; dome.frustumCulled = false; dome.name = 'dome'; dome.matrixAutoUpdate = false; W.add(dome);
  mine.dome = dome; mine.tris = Math.round(tris);
  return { anims: [(dt, clock) => { U.uT.value = clock % 3600; }], trees: [], tris: mine.tris };
}
// before a frame: where the eye is, in the land's axes
export function eye(camera) { if (!NOW) return; NOW.W.updateMatrixWorld(); camera.updateMatrixWorld(); const p = D.U.cam.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(NOW.inv ||= new THREE.Matrix4().copy(NOW.W.matrixWorld).invert()), d = NOW.dome; d.matrix.makeTranslation(p.x, p.y, p.z); d.matrixWorldNeedsUpdate = true; }
export function sunDirOf(h, out) { const s = D.M.sun, [x, z] = frameMath(h.frame).vecToHole(s[0], s[1]); return out.set(x, s[2], z).normalize(); }

/* ---------- the map and the lies ---------- */
export function mapPaint(T, h) {
  const { C } = D, { toCourse } = frameMath(h.frame), P = { rough: '#8c8a44', firstcut: '#5f8a34', fairway: '#5e9a3a', fringe: '#6aa844', green: '#7cc65b', tee: '#86b85e', sand: '#f0dcae', water: '#2f6a78' }, K = ['#cda468', '#b59c78', '#a98a5e', '#4f6b2a', '#c8bda4', '#e2dccb', '#bfa373'], B = [...C.M.boxes.map(([x, y, w, d, a]) => [x, y, w / 2, d / 2, Math.cos(a), Math.sin(a)])];
  return (x, z) => { const [X, Y] = toCourse(x, z), s = T.surfaceAt(x, z); for (const [cx, cy, w, d, c, e] of B) { const dx = X - cx, dy = Y - cy; if (Math.abs(dx * c + dy * e) < w && Math.abs(-dx * e + dy * c) < d) return '#6b5a42'; } if (P[s]) return P[s]; const q = C.idx(X, Y), sh = Math.max(0.72, Math.min(1.12, 1 - (C.hAt(X + 2, Y) - C.hAt(X - 2, Y)) * -0.09)); return K[C.kind[q]].replace(/[0-9a-f]{2}/g, v => Math.min(255, Math.round(parseInt(v, 16) * sh)).toString(16).padStart(2, '0')); };
}
export const lieName = (h, x, z) => { const { C } = D, [X, Y] = frameMath(h.frame).toCourse(x, z), k = C.kind[C.idx(X, Y)]; return k === 2 || k === 4 || k === 5 ? 'Stone' : 'Rock'; };
export const climbBack = (h, T, W, from, end) => { const d = back(h, T, W, from, end); return d && new THREE.Vector3(d.x, d.y, d.z); };
