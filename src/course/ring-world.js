// Draws Halcyon Ring (global THREE). One land for all nine holes, drawn from the same maps the ball plays on (ring-land.js):
// the ground is triangulated here, finest near the hole's lines; what is built on it comes packed in assets/ring/mesh.bin; the
// rest of the ring (its floor, the rim walls, the glass roof, the spokes and the hub) is made here from its measurements. The
// light was worked out ahead of time (light.bin, fill.webp), so there is no shadow pass and no real light on the land; the
// game's own sun and sky only light the ball, the pin and the markers. Shaders: ring-shaders.js. Everything is in land axes (X
// across the ring, Y along it, Z up) under one group turned into the hole's frame, and bent here onto the ring as the hole
// sees it: the climb is counted from its back tee, as the ball's ground is.
import { heights, frameMath } from './cavern.js';
import { nearHole, circ, isGlass as onGlass, RR, WALL, HALF, ROOF } from './ring-land.js';
import * as SH from './ring-shaders.js';

const LOW = matchMedia('(pointer: coarse)').matches || !!window.__lowq;
let D = null, NOW = null;
const V = v => ({ value: v }), F = (a, n) => new THREE.Float32BufferAttribute(a, n);

export async function initRing(C) {
  const M = C.M, [X0, Y0, W, H] = M.map, n = W * H, T3 = THREE, at = f => C.url(f).href, G = C.G;
  const load = (f, set) => new Promise((ok, no) => new T3.TextureLoader().load(at(f), t => { set(t); ok(t); }, undefined, no));
  const map = t => { t.flipY = false; t.generateMipmaps = false; t.minFilter = T3.LinearFilter; }, rep = t => { t.wrapS = t.wrapT = T3.RepeatWrapping; t.flipY = false; t.anisotropy = LOW ? 4 : 8; }, sk = t => { map(t); t.wrapS = T3.RepeatWrapping; }, fl = t => { t.flipY = false; t.wrapT = T3.RepeatWrapping; t.anisotropy = 8; };
  const [lb, mb, td, sky, earth, flo, fill, mown, lip] = await Promise.all([C.bytes('light.bin'), C.bytes('mesh.bin'), load('turf.webp', rep), load('sky.webp', sk), load('earth.webp', map), load('floor.webp', fl), load('fill.webp', map), load('mown.png', map), load('lip.png', map)]);
  const half = T3.DataUtils.toHalfFloat, d2 = (a, w, h, f, ty, fi) => { const t = new T3.DataTexture(a, w, h, f, ty); t.minFilter = t.magFilter = fi; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const sh = new Uint16Array(n * 4), lut = new Uint16Array(65536); for (let i = 0; i < 65536; i++) lut[i] = half(i / 100 - 40);
  for (let c = 0; c < 4; c++) { const h = heights(lb, n * 2 * c, W, H); for (let i = 0; i < n; i++) sh[i * 4 + c] = lut[h[i]]; }
  // which way the ground faces; a cliff's is read over 9 m, so a wall across the grid is one face and not its steps
  const nm = new Uint16Array(n * 2), nl = new Uint16Array(2049); for (let i = 0; i < 2049; i++) nl[i] = half((i - 1024) / 1024);
  const side = (k, p, q) => { let a = G[k + p] - G[k], b = G[k] - G[k - q]; if (Math.abs(a) > 120) a = Math.abs(b) > 120 ? 0 : b; if (Math.abs(b) > 120) b = a; return (a + b) / 200; };   // at an edge, the slope of its own side
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x; let gx = side(k, x < W - 1 ? 1 : 0, x ? 1 : 0), gy = side(k, y < H - 1 ? W : 0, y ? W : 0), l = gx * gx + gy * gy;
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
  const noise = (() => { const m = 256, d = new Uint8Array(m * m * 4); let s = 77; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 2147483647 * 255; } const t = d2(d, m, m, T3.RGBAFormat, T3.UnsignedByteType, T3.LinearFilter); t.wrapS = t.wrapT = T3.RepeatWrapping; return t; })();
  const uK = d2(C.kind.slice(), W, H, T3.RedIntegerFormat, T3.UnsignedByteType, T3.NearestFilter); uK.internalFormat = 'R8UI';
  const v3 = a => new T3.Vector3(...a), e = M.earth;
  const U = { uN: V(noise), uS: V(d2(sh, W, H, T3.RGBAFormat, T3.HalfFloatType, T3.LinearFilter)), uG: V(d2(nm, W, H, T3.RGFormat, T3.HalfFloatType, T3.LinearFilter)), uK: V(uK), uW: V(d2(wd, wW, wH, T3.RGBAFormat, T3.UnsignedByteType, T3.LinearFilter)), uF: V(fill), lip: V(lip), td: V(td), sky: V(sky), earth: V(earth), flo: V(flo), leaf: V(sprigs()),
    mA: V(mown), mH: V(mown), mHb: V(new T3.Vector4(-9999, -9999, 1, 1)), sun: V(v3(M.sun)), cam: V(new T3.Vector3()), camA: V(0), uYb: V(0), mapo: V(new T3.Vector4(...M.map)), uT: V(0), eD: V(v3(e.slice(0, 3))), eA: V(v3(e.slice(3, 6))), eB: V(v3(e.slice(6, 9))), eR: V(e[9]) };
  const mat = (frag, vert = SH.V0, x = {}) => { const m = new T3.ShaderMaterial({ glslVersion: T3.GLSL3, uniforms: U, vertexShader: vert, fragmentShader: SH.LIB + SH.FIN + frag, side: T3.DoubleSide, ...x }); m.toneMapped = false; return m; };
  const thru = { transparent: true, depthWrite: false, premultipliedAlpha: true };
  const mats = { ground: mat(SH.ground(false)), deck: mat(SH.ground(true)), built: mat(SH.built, SH.VR), pane: mat(SH.pane, SH.VR, thru), fall: mat(SH.fall, SH.VR, thru), glass: mat(SH.glass, SH.V0, thru), far: mat(SH.far), spoke: mat(SH.spoke), tree: mat(SH.tree, SH.VT),
    dome: mat(SH.dome, 'out vec3 vP;out vec3 vN;out vec4 vE;void main(){vN=position;vP=position;vE=vec4(0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', { depthWrite: false }) };
  D = { C, M, U, mb, slip, mats, load, map, geos: M.kinds.map((K, k) => [treeGeo(k, LOW ? 240 : 360, 1), treeGeo(k, 72, 0), treeGeo(k, 0, 1), treeGeo(k, 0, 0)]) }; D.fixed = fixed();
  return D;
}

// a sprig of leaves (lower half) and one of needles (upper half), cut out by their edges
function sprigs() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d'); let s = 91; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 62; i++) { const a = r() * 6.283, l = 104 * Math.sqrt(r()), v = 150 + r() * 105 | 0; g.save(); g.translate(128 + Math.cos(a) * l, 128 + Math.sin(a) * l); g.rotate(a + (r() - 0.5) * 2.2); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(0, 0, 21, 10, 0, 0, 6.3); g.fill(); g.restore(); }
  for (let i = 0; i < 150; i++) { const a = r() * 6.283, l = 100 * Math.sqrt(r()), v = 140 + r() * 115 | 0; g.save(); g.translate(128 + Math.cos(a) * l, 384 + Math.sin(a) * l); g.rotate(a + (r() - 0.5) * 1.4); g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 5; g.beginPath(); g.moveTo(-20, 0); g.lineTo(22, 0); g.stroke(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 4; return t;
}
/* ---------- the trees: soft lobes of small leaves round a dark core ---------- */
function treeGeo(k, leaves, core) {
  let s = 4711 + k * 97; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, g = (m, q) => m + q * Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.2832 * r()), P = [], N = [], C = [], T = [], I = [], Q2 = [];
  const v = (p, n, c, t, u = [-1, 0]) => { Q2.push(...u); P.push(...p); const l = Math.hypot(...n) || 1; N.push(...n.map(e => e / l)); C.push(...c); T.push(t); return P.length / 3 - 1; };
  let lob, tk, col; const far = !leaves;
  if (k === 1) { lob = (far ? [0, 3, 6] : [0, 1, 2, 3, 4, 5, 6, 7]).map(i => [[g(0, 0.12), g(0, 0.12), i * 1.9 + 4.2 + (far ? 1 : 0)], [[1.5, 1.75, 1.85, 1.8, 1.65, 1.45, 1.2, 0.85][i], 0, far ? 4.2 : 2.6]]); tk = [0.3, 3]; col = [0.105, 0.2, 0.045]; }
  else if (k === 2) { lob = (far ? [0, 2, 4] : [0, 1, 2, 3, 4]).map(i => [[far ? 0 : g(0, 1.4), far ? 0 : g(0, 1.4), 4.6 + i * 2.5], [6.4 - i, 0, far ? 1.5 : 0.95]]); tk = [0.55, 12]; col = [0.055, 0.12, 0.06]; }
  else if (k === 3) { lob = [0, 1, 2, 3].map(i => [[2.3 * Math.cos(i * 1.57 + 0.4), 2.3 * Math.sin(i * 1.57 + 0.4), g(4.6, 0.4)], [2.4, 0, 1.9]]).concat([[[0, 0, 6], [2.6, 0, 2]]]); if (far) lob = [[[0, 0, 5.2], [4.3, 0, 3]]]; tk = [0.3, 4]; col = [0.8, 0.56, 0.62]; }
  else { lob = [0, 1, 2, 3, 4].map(i => [[3.4 * Math.cos(i * 1.257 + 0.7), 3.4 * Math.sin(i * 1.257 + 0.7), g(7.4, 0.9)], [3.7 * (0.9 + 0.2 * r()), 0, 3.2]]).concat([[[0, 0, 10.2], [4.1, 0, 3.4]]]); if (far) lob = [[[1.8, 0.6, 7.4], [4.4, 0, 3.6]], [[-1.6, -0.9, 8.6], [4.5, 0, 4.2]], [[0.4, 0.8, 10.6], [3.6, 0, 3.2]]]; tk = [0.42, 6.5]; col = [0.095, 0.185, 0.04]; }
  const sd = far ? 3 : leaves > 200 ? 6 : 4; for (let i = 0; i <= sd; i++) { const a = i / sd * 6.2832, c = Math.cos(a), q = Math.sin(a), e = v([c * tk[0], q * tk[0], -0.6], [c, q, 0], [0.19, 0.155, 0.12], 0.3), f = v([c * tk[0] * 0.6, q * tk[0] * 0.6, tk[1]], [c, q, 0], [0.19, 0.155, 0.12], 0.2); if (i) I.push(e - 2, e, f, e - 2, f, f - 2); }
  const base = new THREE.IcosahedronGeometry(1, core), bp = base.attributes.position, lo = Math.min(...lob.map(l => l[0][2] - l[1][2])), hi = Math.max(...lob.map(l => l[0][2] + l[1][2])), op = z => 0.35 + 0.65 * Math.min(1, Math.max(0, (z - lo) / (hi - lo) * 1.25));
  const nl = Math.max(leaves ? 10 : 0, Math.round(leaves / lob.length)), size = 0.98 * Math.sqrt(230 / Math.max(leaves, 1)) * (k === 2 ? 1.35 : k === 1 ? 0.8 : 1);
  for (const [c, e] of lob) {
    const q = far ? 1 : 0.7, rough = far ? 0.16 : 0.1;
    for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i), w = 1 + rough * (Math.sin(x * 9.1 + y * 5.7 + c[0]) + Math.sin(y * 8.3 + z * 6.9 + c[1])), p = [c[0] + x * e[0] * q * w, c[1] + y * e[0] * q * w, c[2] + z * e[2] * q * w], j = v(p, [x, y, z * e[0] / e[2]], col.map(u => u * (far ? 0.72 + 0.3 * z : 0.62)), op(p[2]) * (far ? 0.9 : 0.6)); I.push(j); }
    for (let i = 0; i < nl; i++) {
      let d = [g(0, 1), g(0, 1), g(0, 1)]; let l = Math.hypot(...d); d = d.map(u => u / l); if (d[2] < -0.55 && r() < 0.5) d[2] = -d[2]; const u = 0.72 + 0.36 * Math.sqrt(r()), p = [c[0] + d[0] * e[0] * u, c[1] + d[1] * e[0] * u, c[2] + d[2] * e[2] * u], n = [d[0] / e[0], d[1] / e[0], d[2] / e[2]]; l = Math.hypot(...n); for (let j = 0; j < 3; j++) n[j] /= l;
      let a = [g(0, 1), g(0, 1), g(0, 1)]; const t = (a[0] * n[0] + a[1] * n[1] + a[2] * n[2]) * 0.55; a = a.map((w, j) => w - n[j] * t); l = Math.hypot(...a); a = a.map(w => w / l); const b = [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]], z = size * (0.8 + 0.7 * r()), m = n.map(w => w * 0.75 + g(0, 0.3)), sh = Math.min(1.1, Math.max(0.45, 0.72 + 0.35 * d[2])) * (0.75 + 0.5 * r()), cc = col.map(w => w * sh), o = op(p[2]);
      const o4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => v(p.map((w, j) => w + (a[j] * x + b[j] * y) * z), m, cc, o, [x * 0.5 + 0.5, (y * 0.5 + 0.5) * 0.5 + (k === 2 ? 0.5 : 0)])); I.push(o4[0], o4[1], o4[2], o4[0], o4[2], o4[3]);
    }
  }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', F(P, 3)); q.setAttribute('normal', F(N, 3)); q.setAttribute('aC', F(C, 3)); q.setAttribute('aT', F(T, 1)); q.setAttribute('uv', F(Q2, 2)); q.setIndex(I); return q;
}

/* ---------- what is built on the land, the same on every hole but for the bend ---------- */
const buf = (o, A, n) => new A(D.mb.buffer.slice(D.mb.byteOffset + o, D.mb.byteOffset + o + n * A.BYTES_PER_ELEMENT));
function fixed() {
  const { M, mats } = D, out = [];
  for (const c of M.chunks) {
    const n = c.n, p = buf(c.p, Uint16Array, n * 3), b = buf(c.b, Int8Array, n * 3), cc = buf(c.c, Uint8Array, n * 4), l = buf(c.l, Uint8Array, n * 4), P = new Float32Array(n * 3), Z0 = new Float32Array(n), N = new Int8Array(n * 4), K = new Uint8Array(n * 4), Lg = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { for (let a = 0; a < 3; a++) { P[i * 3 + a] = c.o[a] + p[a * n + i] * c.s; N[i * 4 + a] = b[a * n + i]; } Z0[i] = P[i * 3 + 2]; for (let a = 0; a < 4; a++) { Lg[i * 4 + a] = l[a * n + i]; K[i * 4 + a] = cc[a * n + i]; } }
    const d = buf(c.i, Int32Array, c.m * 3), I = new Uint32Array(c.m * 3); let v = 0; for (let i = 0; i < I.length; i++) I[i] = v += d[i];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(K, 4, true)); g.setAttribute('aL', new THREE.BufferAttribute(Lg, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.userData.keep = true;
    const o = new THREE.Mesh(g, mats[{ 5: 'pane', 6: 'fall', 7: 'deck' }[c.k] || 'built']); o.name = { 5: 'pane', 6: 'fall', 7: 'deck' }[c.k] || 'built'; o.userData.z0 = Z0; if (c.k === 5) o.renderOrder = 3; if (c.k === 6) o.renderOrder = 2; out.push(o);
  }
  return out;
}

/* ---------- the rest of the ring ---------- */
const hs = x => { x >>>= 0; x ^= x >>> 16; x = Math.imul(x, 0x7feb352d) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0x846ca68b) >>> 0; x ^= x >>> 16; return x >>> 0; }, node = i => (hs((Math.imul(i, 73856093) ^ Math.imul(77, 19349663)) >>> 0) / 4294967296 - 0.5) * 230;   // the picture's own chasm (rt.c node)
function ring(yb, W3) {
  const { C, M, mats } = D, y0 = C.Y0, y1 = C.Y0 + C.H - 1, a0 = Math.asin((y0 - yb) / RR), a1 = Math.asin((y1 - yb) / RR), [FS, FL] = M.floor, end = Math.PI * 2 + a0, T = 290;
  // angles round the ring: the course's stretch by its own Y, then on round to where it starts again
  const A = []; const nn = Math.ceil((y1 - y0) / 40); for (let i = 0; i <= nn; i++) { const y = y0 + (y1 - y0) * i / nn; A.push([Math.asin((y - yb) / RR), y]); }
  const near = A.length; { let a = a1, st = 0.008; while (a < end - 1e-6) { const left = end - a, s = Math.min(st, Math.max(0.008, left * 0.12), left); a += s; A.push([a, y1 + RR * (a - a1)]); st = Math.min(0.024, st * 1.08); } }
  const at = (a, h) => [yb + (RR - h) * Math.sin(a), RR - (RR - h) * Math.cos(a)];
  const mesh = (P, N, E, I, m, name, order) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', F(P, 3)); g.setAttribute('normal', F(N, 3)); g.setAttribute('aE', F(E, 4)); g.setIndex(I); g.computeBoundingSphere(); const o = new THREE.Mesh(g, m); o.name = name; if (order) o.renderOrder = order; W3.add(o); return I.length / 3; };
  const strip = (cols, from, to, col, m, name, order) => { const P = [], N = [], E = [], I = [], n = cols; for (let j = from; j <= to; j++) { const [a, s] = A[j]; for (let i = 0; i < n; i++) { const q = col(i, a, s), [y, z] = at(a, q.h); P.push(q.x, y, z); N.push(q.n[0], -Math.sin(a) * q.n[1], Math.cos(a) * q.n[1]); E.push(...q.e); if (j > from && i && !(q.cut)) { const k = P.length / 3 - 1; I.push(k - 1, k, k - n, k - 1, k - n, k - n - 1); } } } return mesh(P, N, E, I, m, name, order); };
  let tris = 0; const L = A.length - 1, S1 = A[L][1], fade = (x, w) => { const t = Math.min(1, Math.max(0, x / w)); return 1 - t * t * (3 - 2 * t); }, c0 = node(FS / T), v1 = (S1 - y1) / T, nd = i => node((((FS / T + i) % 14) + 14) % 14), cE = nd(Math.floor(v1)) + (nd(Math.floor(v1) + 1) - nd(Math.floor(v1))) * (v1 % 1);
  const XS = [-450, -330, -200, -100, 0, 100, 200, 330, 450];
  tris += strip(XS.length, near - 1, L, (i, a, s) => { const x = XS[i], w = 1 - Math.min(1, Math.abs(x) / 330) ** 2, sh = (71 - c0) * fade(s - y1, 420) + (-8 - cE) * fade(S1 - s, 420); return { x, h: 0, n: [0, 1], e: [(x - sh * w) / 900 + 0.5, (s - y1) / FL, 0, 0] }; }, mats.far, 'far');
  for (const q of [0, 1]) { // the walls, near and far, each a mesh so the near one can be left out of view
    const [f, t] = q ? [near - 1, L] : [0, near - 1];
    for (const sd of [-1, 1]) tris += strip(2, f, t, (i, a, s) => ({ x: sd * HALF, h: i * WALL, n: [-sd, 0], e: [s, i * WALL, 0, sd] }), mats.glass, 'wall', q ? 4 : 5);
    tris += strip(10, f, t, (i, a, s) => { const k = i >> 1, [xa, ha] = ROOF[k], [xb, hb] = ROOF[k + 1], sl = (hb - ha) / (xb - xa), l = Math.hypot(1, sl), [x, h] = i & 1 ? [xb, hb] : [xa, ha]; return { x, h, n: [-sl / l, 1 / l], e: [s, x, 1, k], cut: !(i & 1) }; }, mats.glass, 'roof', q ? 4 : 5);
  }
  { // the spokes and the hub they meet at, 5 km up
    const P = [], N = [], E = [], I = [], v = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]], u = a => { const l = Math.hypot(...a); return a.map(e => e / l); }, X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const bm = (a, b, wa, wb) => { const d = u(v(a, b)), l = Math.hypot(...v(a, b)), e = u(X(d, Math.abs(d[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])), f = X(d, e); for (let i = 0; i < 4; i++) { const c = [[1, 1], [-1, 1], [-1, -1], [1, -1]], [p, q] = [c[i], c[(i + 1) % 4]], n = e.map((w, j) => w * (p[0] + q[0]) / 2 + f[j] * (p[1] + q[1]) / 2), k = P.length / 3; for (const [o, w, s] of [[a, wa, 0], [b, wb, l]]) for (const r of [p, q]) { P.push(...o.map((g, j) => g + (e[j] * r[0] + f[j] * r[1]) * w / 2)); N.push(...n); E.push(s, 0, 0, 0); } I.push(k, k + 1, k + 3, k, k + 3, k + 2); } };
    const [gx, gy, gh] = M.gate, hub = [0, yb, RR]; bm([gx, gy, gh + circ(gy - yb) - 2], hub, 17, 70); for (let k = 1; k < 8; k++) { const a = Math.asin((gy - yb) / RR) + k * Math.PI / 4; bm([0, ...at(a, 5)], hub, 40, 70); } bm([-700, yb, RR], [700, yb, RR], 420, 420); tris += mesh(P, N, E, I, mats.spoke, 'spoke');
  }
  return tris;
}

/* ---------- the ground, finest where it is mown and close to the play ---------- */
// Squares of 16 m split until they fit the land; every corner a finer neighbour puts on a square's edge is used by it too
// (a fan round the square's middle), so nothing shows through between them.
function buildGround(near, W3, yb) {
  const { C, mats, slip } = D,  { G, kS, kc, W, H, X0, Y0 } = C, used = new Uint8Array(W * H), leaves = [], cutIn = (k, s) => { for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (kc[k + j * W + i] > 127) return true; return false; };
  for (let by = 0; by < H - 1; by += 16) for (let bx = 0; bx < W - 1; bx += 16) {
    const d = near(bx + 8 + X0, by + 8 + Y0), tol = d < 60 ? 0.04 : d < 170 ? 0.13 : d < 420 ? 0.4 : 1.1, min = d < 210 ? 1 : 2, st = [[bx, by, 16]];
    while (st.length) {
      const [x, y, s] = st.pop(), k = y * W + x; if (x >= W - 1 || y >= H - 1) continue; let ok = x + s < W && y + s < H;
      if (ok) { const a = G[k], b = G[k + s], c = G[k + s * W], e = G[k + s * W + s], t = (d < 60 && kS[k + (s >> 1) * W + (s >> 1)] > 1 && kS[k] < 8 ? 0.015 : tol) * 100; for (let j = 0; j <= s && ok; j++) for (let i = 0; i <= s; i++) { const g = G[k + j * W + i], u = i / s, v = j / s; if (ok && (Math.abs((a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + e * u) * v - g) > t || s > 1 && i < s && j < s && kc[k + j * W + i] > 127)) ok = false; } }
      if (s === 1 && kc[k] > 127) continue;
      if ((s > min || s > 1 && cutIn(k, s)) && !ok || x + s >= W || y + s >= H) { if (s === 1) continue; const g = s / 2; st.push([x, y, g], [x + g, y, g], [x, y + g, g], [x + g, y + g, g]); continue; }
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
    const n = Q.length, P = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = Q[i], x = k % W; id[k] = 0; P[i * 3] = x + X0; P[i * 3 + 1] = (k - x) / W + Y0; const e = slip.get(k); if (e) { P[i * 3] += e[0]; P[i * 3 + 1] += e[1]; } P[i * 3 + 2] = G[k] / 100 - 40 + circ(P[i * 3 + 1] - yb); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(I), 1) : new THREE.BufferAttribute(new Uint16Array(I), 1)); g.computeBoundingSphere();
    const o = new THREE.Mesh(g, mats.ground); o.name = 'ground'; W3.add(o); tris += I.length / 3;
  }
  return tris;
}

// along every edge the ground is two sheets, the upper and the lower, and the shader cuts both on the line itself
function edges(near, W3, yb) {
  const { C, M, mats } = D, [o, m, o2, o3] = M.cuts, id = buf(o, Int32Array, m), z = buf(o2, Uint16Array, m * 8), kk = buf(o3, Uint8Array, m * 2), P = new Float32Array(m * 24), E = new Float32Array(m * 32), N = new Float32Array(m * 24), I = new Uint32Array(m * 12); let k = 0;
  for (let i = 0; i < m; i++) { k += id[i]; const x = k % C.W + C.X0, y = Math.floor(k / C.W) + C.Y0; for (let s = 0; s < 2; s++) { const v = i * 8 + s * 4; for (let c = 0; c < 4; c++) { const q = v + c, h = z[(s * 4 + c) * m + i] / 100 - 40, Y = y + (c >> 1); P[q * 3] = x + (c & 1); P[q * 3 + 1] = Y; P[q * 3 + 2] = h + circ(Y - yb); E[q * 4] = s + 1; E[q * 4 + 1] = kk[s * m + i]; } I.set([v, v + 1, v + 3, v, v + 3, v + 2], i * 12 + s * 6); const a = z[(s * 4) * m + i], b = z[(s * 4 + 1) * m + i], c = z[(s * 4 + 2) * m + i], nx = (a - b) / 100, ny = (a - c) / 100; for (let c = 0; c < 4; c++) { N[(v + c) * 3] = nx; N[(v + c) * 3 + 1] = ny; N[(v + c) * 3 + 2] = 1; } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aE', new THREE.BufferAttribute(E, 4)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); const q = new THREE.Mesh(g, mats.ground); q.name = 'ground'; W3.add(q); return m * 4;
}

/* ---------- a hole ---------- */
export function buildRing(h, k, { group }) {
  const { C, M, U, mats, geos } = D, f = h.frame, W = new THREE.Group(), yb = f.at[1]; W.matrixAutoUpdate = false; W.name = 'ring';
  const [rx, ry] = [f.dir[1], -f.dir[0]], [fx, fy] = f.dir, [ax, ay] = f.at;
  W.matrix.set(rx, ry, 0, -(ax * rx + ay * ry), 0, 0, 1, -f.base, -fx, -fy, 0, ax * fx + ay * fy, 0, 0, 0, 1); group.add(W); W.updateMatrixWorld(true); U.uYb.value = yb;
  const near = nearHole(C, k); if (U.mH.value !== U.mA.value) U.mH.value.dispose(); U.mH.value = U.mA.value; U.mHb.value.set(-9999, -9999, 1, 1);
  const mine = NOW = { h, W, yb, ready: D.load(`mown-${k + 1}.png`, D.map).then(t => { if (NOW !== mine) return t.dispose(); U.mH.value = t; U.mHb.value.set(...M.mown[k]); }) };
  window.__canyonReady = false; mine.ready.then(() => { window.__canyonReady = true; });
  let tris = buildGround(near, W, yb) + edges(near, W, yb) + ring(yb, W);
  for (const o of D.fixed) { const p = o.geometry.attributes.position, z = o.userData.z0; for (let i = 0; i < z.length; i++) p.array[i * 3 + 2] = z[i] + circ(p.array[i * 3 + 1] - yb); p.needsUpdate = true; o.geometry.computeBoundingSphere(); W.add(o); tris += o.geometry.index.count / 3; }
  const inst = (geo, L2) => {
    if (!L2.length) return; const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]);
    const A = new Float32Array(L2.length * 4), B = new Float32Array(L2.length * 4), bb = new THREE.Box3(), v = new THREE.Vector3(); L2.forEach((p, i) => { p.zz = p.z + circ(p.y - yb); A.set([p.x, p.y, p.zz, p.turn], i * 4); B.set([p.w, p.s, p.c, p.d], i * 4); bb.expandByPoint(v.set(p.x, p.y, p.zz)); });
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = L2.length; g.userData.shared = true; g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 20;
    const o = new THREE.Mesh(g, mats.tree); o.name = 'tree'; W.add(o);
    o.userData.placeAt = { count: L2.length, get: (i, m4) => { const p = L2[i], c = Math.cos(p.turn), s = Math.sin(p.turn); return m4.set(c * p.w, -s * p.w, 0, p.x, s * p.w, c * p.w, 0, p.y, 0, 0, p.s, p.zz, 0, 0, 0, 1); } };   // for the flyover check
    tris += L2.length * geo.index.count / 3;
  };
  const T = C.trees.map(t => ({ ...t, d: near(t.x, t.y) })), a = LOW ? 46 : 70, b = LOW ? 150 : 220;
  for (let q = 0; q < 4; q++) { const L = T.filter(t => t.k === q); inst(geos[q][0], L.filter(t => t.d < a)); inst(geos[q][1], L.filter(t => t.d >= a && t.d < b)); inst(geos[q][2], L.filter(t => t.d >= b && t.d < b + 110)); for (const sd of [0, 1]) inst(geos[q][3], L.filter(t => t.d >= b + 110 && (t.y > C.Y0 + C.H / 2 ? 1 : 0) === sd)); }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(6000, 32, 16), mats.dome); dome.renderOrder = -9; dome.frustumCulled = false; dome.name = 'dome'; dome.matrixAutoUpdate = false; W.add(dome);
  mine.dome = dome; mine.roof = W.children.filter(o => o.name === 'roof'); mine.tris = Math.round(tris);
  return { anims: [(dt, clock) => { U.uT.value = clock % 3600; }], trees: [], tris: mine.tris };
}
// before a frame: where the eye is, in the land's axes
// plan: the whole-hole view from above, with the roof lifted off
export function eye(camera, plan) { if (!NOW) return; for (const o of NOW.roof) o.visible = !plan; NOW.W.updateMatrixWorld(); camera.updateMatrixWorld(); const p = D.U.cam.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(NOW.inv ||= new THREE.Matrix4().copy(NOW.W.matrixWorld).invert()), d = NOW.dome; D.U.camA.value = RR - Math.hypot(p.y - NOW.yb, RR - p.z); d.matrix.makeTranslation(p.x, p.y, p.z); d.matrixWorldNeedsUpdate = true; }
export function sunDirOf(h, out) { const s = D.M.sun, [x, z] = frameMath(h.frame).vecToHole(s[0], s[1]); return out.set(x, s[2], z).normalize(); }

/* ---------- the map and the lies ---------- */
export function mapPaint(T, h) {
  const { C } = D, { toCourse } = frameMath(h.frame), P = { rough: '#3f6a35', firstcut: '#4b7d3a', fairway: '#64a84a', fringe: '#6fb552', green: '#8fd873', tee: '#86b85e', sand: '#f1ead9' };
  return (x, z) => { const s = T.surfaceAt(x, z), [X, Y] = toCourse(x, z), q = C.idx(X, Y), k = C.kind[q]; if (P[s] && !(s === 'rough' && (k === 4 || k === 5))) return P[s]; if (s === 'water') return k === 3 ? '#3f7f9c' : (Math.round(X * 0.8 + Y * 0.6) % 26 === 0 || Math.round(X * 0.8 - Y * 0.6) % 26 === 0) ? '#3a4a78' : '#141b3c'; return k === 4 ? '#8d5f9c' : k === 5 ? '#2f5230' : '#d7dbdc'; };
}
export const lieName = () => 'Stone';
export const isFlower = (h, x, z) => { const { C } = D, [X, Y] = frameMath(h.frame).toCourse(x, z); return C.kind[C.idx(X, Y)] === 4; };
export const isGlass = (h, x, z) => onGlass(D.C, h, x, z);
