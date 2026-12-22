// Draws Rimeholm Glacier (global THREE). One land for all nine holes, drawn from the same maps the ball plays on
// (glacier-land.js): the ground is triangulated here, finest near the hole's lines; the ship, the mammoth in its clear ice, the
// camp, the bergs and the mountains out to the horizon come packed in assets/glacier/mesh.bin. The light was worked out ahead of
// time (light.bin: how high the shade reaches over every metre; fill.webp: the light that isn't the sun's), so there is no
// shadow pass and no real light on the land; the game's own sun and sky only light the ball, the pin and the markers.
// Shaders: glacier-shaders.js. Everything is in land axes (X east, Y north, Z up) under one group turned into the hole's frame.
// The way the ground is cut into triangles is the Buried Kingdom's (dune-world.js).
import { heights, frameMath } from './cavern.js';
import { nearHole } from './glacier-land.js';
import { climbBack as back } from './dune-land.js';
import * as SH from './glacier-shaders.js';

const LOW = matchMedia('(pointer: coarse)').matches || !!window.__lowq;
let D = null, NOW = null;
const F = (a, n) => new THREE.Float32BufferAttribute(a, n), V = v => ({ value: v });

// wind-carved snow as a picture that repeats every 64 m: how it leans (r, g) and how high it stands (b)
function snowPicture() {
  const n = 512, h = new Float32Array(n * n), rnd = (() => { let s = 91; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  for (const [cx, cy, a] of [[6, 27, 1], [13, 55, 0.5], [29, 109, 0.26], [3, 7, 0.55]]) {
    const g = new Float32Array(cx * cy).map(rnd); for (let y = 0; y < n; y++) { const v = y / n * cy, j = v | 0, e = v - j, w = e * e * (3 - 2 * e), j1 = (j + 1) % cy; for (let x = 0; x < n; x++) { const u = x / n * cx, i = u | 0, f = u - i, q = f * f * (3 - 2 * f), i1 = (i + 1) % cx; h[y * n + x] += a * ((g[j * cx + i] * (1 - q) + g[j * cx + i1] * q) * (1 - w) + (g[j1 * cx + i] * (1 - q) + g[j1 * cx + i1] * q) * w); } } }
  const d = new Uint8Array(n * n * 4), c = v => Math.max(0, Math.min(255, 127.5 + 127.5 * v));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = y * n + x; d[k * 4] = c((h[y * n + (x + n - 1) % n] - h[y * n + (x + 1) % n]) * 2.6); d[k * 4 + 1] = c((h[((y + n - 1) % n) * n + x] - h[((y + 1) % n) * n + x]) * 1.3); d[k * 4 + 2] = h[k] / 2.31 * 255; d[k * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = LOW ? 4 : 8; t.needsUpdate = true; return t;
}

export async function initGlacier(C) {
  const M = C.M, [X0, Y0, W, H] = M.map, n = W * H, T3 = THREE, at = f => C.url(f).href, G = C.G;
  const load = (f, set) => new Promise((ok, no) => new T3.TextureLoader().load(at(f), t => { set(t); ok(t); }, undefined, no));
  const rep = t => { t.wrapS = t.wrapT = T3.RepeatWrapping; t.flipY = false; t.anisotropy = LOW ? 4 : 8; }, map = t => { t.flipY = false; t.generateMipmaps = false; t.minFilter = T3.LinearFilter; }, mip = t => { t.flipY = false; t.anisotropy = 4; };
  const [lb, mb, gr, fill, top_, far_, mown] = await Promise.all([C.bytes('light.bin'), C.bytes('mesh.bin'), load('grain.webp', rep), load('fill.webp', map), load('top.webp', map), load('far.webp', mip), load('mown.png', map)]);
  const half = T3.DataUtils.toHalfFloat, d2 = (a, w, h, f, ty, fi) => { const t = new T3.DataTexture(a, w, h, f, ty); t.minFilter = t.magFilter = fi; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const sh = new Uint16Array(n * 4), lut = new Uint16Array(65536); for (let i = 0; i < 65536; i++) lut[i] = half(i / 100 - 40);
  [0, 2, 3].forEach((c, q) => { const h = heights(lb, n * 2 * q, W, H); for (let i = 0; i < n; i++) sh[i * 4 + c] = lut[h[i]]; });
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
    const k = y * W + x, c = cls[k]; if (!c || c === 2 && (C.kind[k] === 5 || C.kind[k] === 7)) continue; let a = 0, b = 0, m = 0, xx = 0, xy = 0, yy = 0; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const q = k + j * W + i; if (cls[q] === c && i * i + j * j < 27 && Math.abs(G[q] - G[k]) < 140) { a += i; b += j; m++; xx += i * i; xy += i * j; yy += j * j; } } if (m < 4) continue;
    a /= m; b /= m; xx = xx / m - a * a; yy = yy / m - b * b; xy = xy / m - a * b; const t = 0.5 * Math.atan2(2 * xy, xx - yy), nx = -Math.sin(t), ny = Math.cos(t), res = xx * nx * nx + 2 * xy * nx * ny + yy * ny * ny, d = a * nx + b * ny, w = res < 0.35 ? 1 : res < 1 ? 0.5 : 0; if (w && Math.abs(d) < 1.4) slip.set(k, [nx * d * w, ny * d * w]); }
  // which way each wall looks, read over 10 m and carried a few metres past it (every 2 m)
  const wW = W >> 1, wH = H >> 1, wd = new Uint8Array(wW * wH * 4).fill(128); for (let y = 5; y < wH - 5; y++) for (let x = 5; x < wW - 5; x++) { const k = y * 2 * W + x * 2, near = q => Math.abs(G[q + 2] - G[q - 2]) + Math.abs(G[q + 2 * W] - G[q - 2 * W]) > 380; if (!near(k) && !near(k + 3) && !near(k - 3) && !near(k + 3 * W) && !near(k - 3 * W)) continue; let u = 0, v = 0; for (let j = -8; j <= 8; j += 2) for (let i = -8; i <= 8; i += 2) { const e = G[k + j * W + i], g = i * i + j * j > 70 ? 0 : 1; u -= i * e * g; v -= j * e * g; } const q = Math.hypot(u, v) || 1; wd[(y * wW + x) * 4] = 127.5 + 127 * u / q; wd[(y * wW + x) * 4 + 1] = 127.5 + 127 * v / q; }
  // the land from above every 2 m, with the ship, for the water to mirror; and the pack ice (r where it lies, g each plate's own shade)
  const w2 = W >> 1, h2 = H >> 1, top = new Float32Array(w2 * h2); for (let j = 0; j < h2; j++) for (let i = 0; i < w2; i++) top[j * w2 + i] = G[j * 2 * W + i * 2] / 100 - 40;
  for (const [x, y, w, d, a, hi] of M.boxes) { const c = Math.cos(a), s = Math.sin(a), r = Math.hypot(w, d) / 2; for (let j = Math.floor((y - r - Y0) / 2); j <= (y + r - Y0) / 2; j++) for (let i = Math.floor((x - r - X0) / 2); i <= (x + r - X0) / 2; i++) { const dx = i * 2 + X0 - x, dy = j * 2 + Y0 - y; if (i >= 0 && j >= 0 && i < w2 && j < h2 && Math.abs(dx * c + dy * s) < w / 2 + 1 && Math.abs(-dx * s + dy * c) < d / 2 + 1) top[j * w2 + i] = Math.max(top[j * w2 + i], hi); } }
  const pk = new Uint8Array(n * 2), seen = new Uint8Array(n); { let s = 7; const st = []; for (let i = 0; i < n; i++) { if (C.kind[i] !== 7 || seen[i]) continue; s = (s * 16807) % 2147483647; const v = 40 + s % 200; st.push(i); seen[i] = 1; while (st.length) { const k = st.pop(); pk[k * 2] = 255; pk[k * 2 + 1] = v; for (const q of [k + 1, k - 1, k + W, k - W]) if (q >= 0 && q < n && !seen[q] && C.kind[q] === 7) { seen[q] = 1; st.push(q); } } } }
  const pack = d2(pk, W, H, T3.RGFormat, T3.UnsignedByteType, T3.LinearFilter); pack.generateMipmaps = true; pack.minFilter = T3.LinearMipmapLinearFilter; pack.anisotropy = 4;
  const noise = (() => { const m = 256, d = new Uint8Array(m * m * 4); let s = 77; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 2147483647 * 255; } const t = d2(d, m, m, T3.RGBAFormat, T3.UnsignedByteType, T3.LinearFilter); t.wrapS = t.wrapT = T3.RepeatWrapping; return t; })();
  const uK = d2(C.kind.slice(), W, H, T3.RedIntegerFormat, T3.UnsignedByteType, T3.NearestFilter); uK.internalFormat = 'R8UI';
  const U = { uN: V(noise), uSn: V(snowPicture()), uS: V(d2(sh, W, H, T3.RGBAFormat, T3.HalfFloatType, T3.LinearFilter)), uG: V(d2(nm, W, H, T3.RGFormat, T3.HalfFloatType, T3.LinearFilter)), uH: V(d2(top, w2, h2, T3.RedFormat, T3.FloatType, T3.NearestFilter)), uK: V(uK), uW: V(d2(wd, wW, wH, T3.RGBAFormat, T3.UnsignedByteType, T3.LinearFilter)), uF: V(fill), uTop: V(top_), uPk: V(pack), farT: V(far_), farm: V(new T3.Vector4(...M.far.map)), gr: V(gr),
    mA: V(mown), mH: V(mown), mHb: V(new T3.Vector4(-9999, -9999, 1, 1)), sun: V(new T3.Vector3(...M.sun)), cam: V(new T3.Vector3()), mapo: V(new T3.Vector4(...M.map)), uT: V(0) };
  const mat = (frag, vert = SH.V0, x = {}) => { const m = new T3.ShaderMaterial({ glslVersion: T3.GLSL3, uniforms: U, vertexShader: vert, fragmentShader: SH.LIB + SH.FIN + frag, side: T3.DoubleSide, ...x }); m.toneMapped = false; return m; };
  const mats = { ground: mat(SH.ground(false)), far: mat(SH.ground(true)), thing: mat(SH.thing, SH.VR), pane: mat(SH.pane, SH.VR, { transparent: true, depthWrite: false }), water: mat(`#define STEPS ${LOW ? 18 : 40}\n#define GROW ${LOW ? '1.28' : '1.12'}\n` + SH.water), lump: mat(SH.lump, SH.VI), flag: mat(SH.flag, SH.VFLAG),
    dome: mat(SH.dome, 'out vec3 vP;out vec3 vN;out vec4 vE;void main(){vN=position;vP=position;vE=vec4(0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', { depthWrite: false }) };
  D = { C, M, U, mb, slip, mats, load, map, geos: shapes() }; D.fixed = fixed();
  return D;
}

/* ---------- shapes drawn many times ---------- */
function shapes() {
  const lump = k => { const g = new THREE.BoxGeometry(1, 0.8, 1, k, k, k), p = g.attributes.position, nz = (x, y, z) => Math.sin(x * 9.1 + y * 5.7) * 0.5 + Math.sin(y * 8.3 + z * 6.9) * 0.5; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = Math.hypot(x, y, z) || 1, e = (1 + 0.2 * nz(x, y, z)) * (0.3 + 0.7 * 0.6 / l); p.setXYZ(i, x * e, y * e, z * e * 0.8 + 0.26); } g.deleteAttribute('uv'); return g; };
  const P = [], T = [], I = []; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; for (const z of [0, 1]) { P.push(Math.cos(a) * 0.03, Math.sin(a) * 0.03, z); T.push(0); } } for (let i = 0; i < 4; i++) { const a = i * 2, b = ((i + 1) % 4) * 2; I.push(a, b, b + 1, a, b + 1, a + 1); }
  for (let i = 0; i <= 5; i++) { const t = i / 5; for (const z of [0.99, 0.71 + 0.05 * t]) { P.push(0.03 + t * 0.86, 0, z); T.push(t || 0.001); } if (i) { const k = 8 + i * 2; I.push(k - 2, k - 1, k + 1, k - 2, k + 1, k); } }
  const fl = new THREE.BufferGeometry(); fl.setAttribute('position', F(P, 3)); fl.setAttribute('aT', F(T, 1)); fl.setIndex(I);
  return { flag: fl, rock: lump(3), rockFar: lump(1) };
}

/* ---------- what is the same on every hole: ship, mammoth, camp, bergs, mountains, water ---------- */
const buf = (o, A, n) => new A(D.mb.buffer.slice(D.mb.byteOffset + o, D.mb.byteOffset + o + n * A.BYTES_PER_ELEMENT));
function fixed() {
  const { M, mats } = D, out = [], put = (g, m, name) => { g.computeBoundingSphere(); g.userData.keep = true; const o = new THREE.Mesh(g, m); o.name = name; out.push(o); return o; };
  for (const c of M.chunks) {
    const n = c.n, p = buf(c.p, Uint16Array, n * 3), b = buf(c.b, Int8Array, n * 3), cc = buf(c.c, Uint8Array, n * 4), l = buf(c.l, Uint8Array, n * 4), P = new Float32Array(n * 3), N = new Int8Array(n * 4), K = new Uint8Array(n * 4), Lg = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { for (let a = 0; a < 3; a++) { P[i * 3 + a] = c.o[a] + p[a * n + i] * c.s; N[i * 4 + a] = b[a * n + i]; } for (let a = 0; a < 4; a++) { Lg[i * 4 + a] = l[a * n + i]; K[i * 4 + a] = cc[a * n + i]; } }
    const d = buf(c.i, Int32Array, c.m * 3), I = new Uint32Array(c.m * 3); let v = 0; for (let i = 0; i < I.length; i++) I[i] = v += d[i];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(K, 4, true)); g.setAttribute('aL', new THREE.BufferAttribute(Lg, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1));
    const o = put(g, c.k === -1 ? mats.pane : mats.thing, c.k === -1 ? 'pane' : c.k === -2 ? 'bergs' : 'things'); if (c.k === -1) o.renderOrder = 3;
  }
  { const f = M.far, nx = f.nx, ny = f.ny, n = nx * ny, z = buf(f.z, Uint16Array, n), hd = buf(f.h, Uint8Array, n), P = new Float32Array(n * 3);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; P[k * 3] = f.x[i]; P[k * 3 + 1] = f.y[j]; P[k * 3 + 2] = (z[k] - 4000) / 20; }
    const pa = new THREE.BufferAttribute(P, 3), S = 38;
    for (let b = 0; b < ny - 1; b += S) for (let a = 0; a < nx - 1; a += S) { const I = [], bb = new THREE.Box3(), v = new THREE.Vector3(); for (let j = b; j < Math.min(b + S, ny - 1); j++) for (let i = a; i < Math.min(a + S, nx - 1); i++) { const k = j * nx + i; if (hd[k] && hd[k + 1] && hd[k + nx] && hd[k + nx + 1]) continue; I.push(k, k + 1, k + nx + 1, k, k + nx + 1, k + nx); } if (!I.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', pa); g.setIndex(I); for (const i of I) bb.expandByPoint(v.fromBufferAttribute(pa, i)); put(g, mats.far, 'mountains'); g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); } }
  { const [fx, fy, fw] = M.far.map, y1 = 470, g = new THREE.PlaneGeometry(fw, y1 - fy); g.translate(fx + fw / 2, (fy + y1) / 2, 0); put(g, mats.water, 'water'); }
  return out;
}

/* ---------- the ground, finest where it is mown and close to the play ---------- */
// Squares of 16 m split until they fit the land; every corner a finer neighbour puts on a square's edge is used by it too
// (a fan round the square's middle), so nothing shows through between them.
function buildGround(near, W3) {
  const { C, mats, slip } = D, { G, kS, kind, W, H, X0, Y0 } = C, used = new Uint8Array(W * H), leaves = [];
  for (let by = 0; by < H - 1; by += 16) for (let bx = 0; bx < W - 1; bx += 16) {
    const d = near(bx + 8 + X0, by + 8 + Y0), tol = d < 60 ? 0.04 : d < 170 ? 0.13 : d < 420 ? 0.4 : 1.1, min = d < 210 ? 1 : 2, st = [[bx, by, 16]];
    while (st.length) {
      const [x, y, s] = st.pop(), k = y * W + x; if (x >= W - 1 || y >= H - 1) continue; let ok = x + s < W && y + s < H, wet = true;
      if (ok) { const a = G[k], b = G[k + s], c = G[k + s * W], e = G[k + s * W + s], t = (d < 60 && kS[k] > 1 && kS[k] < 7 && kS[k] !== 4 ? 0.02 : tol) * 100; for (let j = 0; j <= s && (ok || wet); j++) for (let i = 0; i <= s; i++) { const g = G[k + j * W + i], u = i / s, v = j / s; const kd = kind[k + j * W + i]; if (kd !== 5 && kd !== 7) wet = false; if (ok && Math.abs((a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + e * u) * v - g) > t) ok = false; } if (wet) continue; }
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
export function buildGlacier(h, k, { group }) {
  const { C, M, U, mats, geos } = D, f = h.frame, W = new THREE.Group(); W.matrixAutoUpdate = false; W.name = 'glacier';
  const [rx, ry] = [f.dir[1], -f.dir[0]], [fx, fy] = f.dir, [ax, ay] = f.at;
  W.matrix.set(rx, ry, 0, -(ax * rx + ay * ry), 0, 0, 1, -f.base, -fx, -fy, 0, ax * fx + ay * fy, 0, 0, 0, 1); group.add(W); W.updateMatrixWorld(true);
  const near = nearHole(C, k); if (U.mH.value !== U.mA.value) U.mH.value.dispose(); U.mH.value = U.mA.value; U.mHb.value.set(-9999, -9999, 1, 1);
  const mine = NOW = { h, W, ready: D.load(`mown-${k + 1}.png`, D.map).then(t => { if (NOW !== mine) return t.dispose(); U.mH.value = t; U.mHb.value.set(...M.mown[k]); }) };
  window.__canyonReady = false; mine.ready.then(() => { window.__canyonReady = true; });
  for (const o of D.fixed) W.add(o);
  let tris = buildGround(near, W); for (const o of D.fixed) tris += (o.geometry.index ? o.geometry.index.count : 0) / 3;
  const inst = (geo, L2, m, name) => {
    if (!L2.length) return; const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]);
    const A = new Float32Array(L2.length * 4), B = new Float32Array(L2.length * 4), bb = new THREE.Box3(), v = new THREE.Vector3(); let big = 0; L2.forEach((p, i) => { A.set(p.slice(0, 4), i * 4); B.set(p.slice(4, 8), i * 4); bb.expandByPoint(v.set(p[0], p[1], p[2])); big = Math.max(big, p[4], p[5]); });
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = L2.length; g.userData.shared = true; g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += big + 2;
    const o = new THREE.Mesh(g, m); o.name = name; W.add(o);
    o.userData.placeAt = { count: L2.length, get: (i, m4) => { const p = L2[i], c = Math.cos(p[3]), s = Math.sin(p[3]), u = name === 'flag' ? p[5] : p[4], w = name === 'flag' ? p[4] : p[5]; return m4.set(c * u, -s * u, 0, p[0], s * u, c * u, 0, p[1], 0, 0, w, p[2], 0, 0, 0, 1); } };   // for the flyover check
    tris += L2.length * geo.index.count / 3;
  };
  const pick = (kd, fn) => { const P = C.props[kd], out = []; for (let i = 0; i < P.length; i += 8) { const d = near(P[i], P[i + 1]); if (fn(d, P[i + 4])) { const p = Array.from(P.subarray(i, i + 8)); p.d = d; out.push(p); } } return out; };
  inst(geos.flag, pick('flag', d => d < 330), mats.flag, 'flag');
  const rocks = pick('rock', (d, s) => d < 260 || s > 1.4); inst(geos.rock, rocks.filter(p => p.d < 70), mats.lump, 'rock'); inst(geos.rockFar, rocks.filter(p => p.d >= 70), mats.lump, 'rock');
  const dome = new THREE.Mesh(new THREE.SphereGeometry(6000, 32, 16), mats.dome); dome.renderOrder = -9; dome.frustumCulled = false; dome.name = 'dome'; dome.matrixAutoUpdate = false; W.add(dome);
  mine.dome = dome; mine.tris = Math.round(tris);
  return { anims: [(dt, clock) => { U.uT.value = clock % 3600; }], trees: [], tris: mine.tris };
}
// before a frame: where the eye is, in the land's axes
export function eye(camera) { if (!NOW) return; NOW.W.updateMatrixWorld(); camera.updateMatrixWorld(); const p = D.U.cam.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(NOW.inv ||= new THREE.Matrix4().copy(NOW.W.matrixWorld).invert()), d = NOW.dome; d.matrix.makeTranslation(p.x, p.y, p.z); d.matrixWorldNeedsUpdate = true; }
export function sunDirOf(h, out) { const s = D.M.sun, [x, z] = frameMath(h.frame).vecToHole(s[0], s[1]); return out.set(x, s[2] + 0.25, z).normalize(); }   // a little higher than the real one, so the ball isn't a silhouette

/* ---------- the map and the lies ---------- */
export function mapPaint(T, h) {
  const { C } = D, { toCourse } = frameMath(h.frame), P = { fairway: '#9fcfe6', firstcut: '#8db8d0', fringe: '#6aa844', green: '#6fc255', tee: '#bfe0ee', sand: '#23262c' }, K = ['#d4dde8', '#6b5f58', '#8fc0d8', '#c3d2de', '#17707c', '#123a4d', '#5d534e', '#aebdca'], B = [...C.M.boxes.map(([x, y, w, d, a]) => [x, y, w / 2, d / 2, Math.cos(a), Math.sin(a)])];
  return (x, z) => { const [X, Y] = toCourse(x, z), s = T.surfaceAt(x, z); for (const [cx, cy, w, d, c, e] of B) { const dx = X - cx, dy = Y - cy; if (Math.abs(dx * c + dy * e) < w && Math.abs(-dx * e + dy * c) < d) return '#7a4f2e'; } if (P[s]) return P[s]; const q = C.idx(X, Y); if (C.kS[q] === 9) return '#1c5f8c'; const sh = Math.max(0.62, Math.min(1.1, 1 - (C.hAt(X + 2, Y) - C.hAt(X - 2, Y)) * -0.06)); return K[C.kind[q]].replace(/[0-9a-f]{2}/g, v => Math.min(255, Math.round(parseInt(v, 16) * sh)).toString(16).padStart(2, '0')); };
}
export const climbBack = (h, T, W, from, end) => { const d = back(h, T, W, from, end); return d && new THREE.Vector3(d.x, d.y, d.z); };
