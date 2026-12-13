// Red Mesa, a trial (13 December 2026; Rhys: the holes "lack depth, variety and visual appeal", against the
// Shooting Gallery's layered rock). Off unless the page has ?layers=1 or window.__layers. Scenery only in the
// trial: nothing here is in the terrain, so the hole plays as before.
//   layerIslands: benches under and tiers over the far mesas, and buttes at several depths beyond the green,
//                 as ragged islands the course's own renderer draws in its sandstone
//   buildLayers:  stacked stone (stepped buttresses down the rims, blocks round the outcrops, ledges beside
//                 the hole, clusters by the tee), junipers beside them, and two far ridgelines in the haze
import { prepIsland, edgeRadius } from './terrain.js';
import { rng, fbm } from './noise.js';
import { TOPS } from './juniper.js';

const THREE = window.THREE;

export function layerIslands(h, T, decos) {
  const fy = T.floor ? T.floor.y : -60, out = [], R = rng(h.par * 53 + Math.round(h.heading) * 7 + 3);
  const tee = Object.values(h.tees)[0], pin = h.pin, dx = pin[0] - tee[0], dz = pin[1] - tee[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
  // nothing new may stand over the hole: each keeps its own radius plus 70 m off the line of play and every tee
  const pts = [...(h.line || [tee, pin]), pin, ...Object.values(h.tees), ...(h.tips ? [h.tips.tee] : [])], samples = [];
  for (let i = 1; i < pts.length; i++) for (let k = 0; k <= 8; k++) samples.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k / 8, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k / 8]);
  const add = (o, seed) => { const r = Math.max(o.rx, o.rz) * 1.08 + 70; if (samples.some(p => Math.hypot(p[0] - o.x, p[1] - o.z) < r)) return; const I = prepIsland({ kind: 'rock', relief: 2, ragged: true, seed, ...o, depth: o.top - fy }); I.layerSeg = Math.max(28, Math.min(72, Math.round(Math.max(o.rx, o.rz) * (Math.hypot(o.x - tee[0], o.z - tee[1]) > 900 ? 0.3 : 0.5)))); out.push(I); };
  decos.forEach((D, i) => {
    const H = D.top - fy, far = Math.hypot(D.x - tee[0], D.z - tee[1]);
    if (far > 1500) return;
    // a bench of fallen rock and a lower shelf under each mesa, so its wall comes down in steps
    add({ x: D.x + (R() - 0.5) * D.rx * 0.2, z: D.z + (R() - 0.5) * D.rz * 0.2, rx: D.rx * (1.22 + R() * 0.2), rz: D.rz * (1.22 + R() * 0.2), rot: D.rot + (R() - 0.5) * 0.3, p: Math.max(2, D.p - 0.4), top: fy + H * (0.36 + R() * 0.14) }, 900 + i * 3);
    if (far < 1000) add({ x: D.x + (R() - 0.5) * D.rx * 0.4, z: D.z + (R() - 0.5) * D.rz * 0.4, rx: D.rx * (1.5 + R() * 0.3), rz: D.rz * (1.5 + R() * 0.3), rot: D.rot + (R() - 0.5) * 0.6, p: 2, top: fy + H * (0.12 + R() * 0.08) }, 901 + i * 3);
    // and on the bigger ones a second storey set back from the rim
    if (D.rx > 70 && R() < 0.6) add({ x: D.x + (R() - 0.5) * D.rx * 0.7, z: D.z + (R() - 0.5) * D.rz * 0.7, rx: D.rx * (0.3 + R() * 0.2), rz: D.rz * (0.3 + R() * 0.25), rot: R() * 3, p: 2.6, top: D.top + H * (0.25 + R() * 0.3) }, 902 + i * 3);
  });
  // buttes and spires at several depths beyond the green, either side of the line you look down
  for (let i = 0, n = 0; i < 200 && n < 9; i++) {
    const d = L + 180 + Math.pow(R(), 0.8) * 1500, side = (R() - 0.5) * 2, lat = side * (90 + d * 0.42);
    const x = tee[0] + ux * d - uz * lat, z = tee[1] + uz * d + ux * lat;
    if (h.islands.some(I => Math.hypot(I.x - x, I.z - z) < Math.max(I.rx, I.rz) + 90)) continue;
    const r = 22 + R() * 46 + d * 0.012, H = 85 + R() * 150 + d * 0.03, rot = R() * 3;
    add({ x, z, rx: r * 2.3, rz: r * 2.1, rot, p: 2, top: fy + H * 0.2 }, 1200 + n * 5);
    add({ x: x + (R() - 0.5) * r * 0.5, z: z + (R() - 0.5) * r * 0.5, rx: r * 1.5, rz: r * 1.35, rot, p: 2.2, top: fy + H * 0.42 }, 1201 + n * 5);
    add({ x, z, rx: r, rz: r * (0.6 + R() * 0.5), rot, p: 2.8, top: fy + H }, 1202 + n * 5);
    if (R() < 0.6) { const a = R() * 6.28, q = r * (1.6 + R()); add({ x: x + Math.cos(a) * q, z: z + Math.sin(a) * q, rx: 7 + R() * 9, rz: 7 + R() * 8, rot: R() * 3, p: 2.6, top: fy + H * (0.7 + R() * 0.35) }, 1203 + n * 5); }
    n++;
  }
  return out;
}

/* ---------- wall relief: how far a wall stands out from its outline at a depth (t: 0 the rim, 1 the foot) ----------
   Beds that step out at two wandering levels, each bed with its own flutes and buttresses, wide bays and
   points along the wall, and on the far mesas a scree skirt. The hole's own walls move only a little, since
   the ball meets the outline. */
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function wallRelief(I, arc, t, H) {
  const far = !!I.ragged, A = far ? Math.min(10, 2 + H * 0.06) : Math.min(2.4, H * 0.07), wl = far ? 36 : 15, sd = I.seed * 1.37;
  const b1 = 0.3 + (fbm(arc / 90 + sd, 1.3) - 0.5) * 0.22, b2 = 0.6 + (fbm(arc / 70 + sd, 2.9) - 0.5) * 0.22, band = t < b1 ? 0 : t < b2 ? 1 : 2;
  const flute = 1 - Math.abs(2 * fbm(arc / wl + sd * 3 + band * 7.3, band * 2.1 + 0.4) - 1);
  let o = ((flute - 0.55) * A * 1.3 + (fbm(arc / (wl * 3.5) + sd, 5.1) - 0.5) * A * 2.2) * Math.min(1, t / 0.1);
  const w = far ? Math.min(16, H * 0.09) : Math.min(2, H * 0.045);
  o += w * (sst(b1 - 0.035, b1 + 0.035, t) + sst(b2 - 0.035, b2 + 0.035, t));
  if (far && t > 0.7) o += Math.pow((t - 0.7) / 0.3, 1.3) * Math.min(45, H * 0.4);
  return o;
}

/* ---------- stacked stone: closed, rounded, banded like the walls ---------- */
const BANDS = [0x7d3a26, 0x8a4630, 0x6e3224, 0x96573c, 0x78382a, 0xa3765a, 0x642c20, 0x84402c];
function stoneMaker() {
  const pos = [], col = [], idx = [], c = new THREE.Color(), c2 = new THREE.Color();
  const RINGS = [[0, 0.84], [0.08, 0.97], [0.24, 1], [0.4, 0.965], [0.56, 1], [0.72, 0.97], [0.88, 0.985], [1, 0.87]];
  function stone(cx, y0, cz, r, hgt, seed, { m = 12, flat = 1 } = {}) {
    const R = rng(seed * 7919 + 17), a = R() * 6.28, b = R() * 6.28, d = R() * 6.28, el = 1 + R() * 0.45, rot = R() * 3.14, cr = Math.cos(rot), sr = Math.sin(rot);
    const base = pos.length / 3, tint = (R() - 0.5) * 0.07;
    for (const [t, k] of RINGS) for (let j = 0; j < m; j++) {
      const th = j / m * 6.2832, rr = r * k * (1 + 0.17 * Math.sin(th * 2 + a) + 0.1 * Math.sin(th * 3 + b) + 0.06 * Math.sin(th * 5 + d));
      const u = Math.cos(th) * rr * el, v = Math.sin(th) * rr * flat, x = cx + u * cr - v * sr, z = cz + u * sr + v * cr, y = y0 + hgt * t;
      pos.push(x, y, z);
      const band = Math.floor(y / 0.9 + fbm(x * 0.05, z * 0.05) * 3);
      c.set(BANDS[((band * 37 + 11) % BANDS.length + BANDS.length) % BANDS.length]).offsetHSL(0, 0, tint + (t > 0.95 ? 0.05 : t < 0.05 ? -0.08 : 0));
      col.push(c.r, c.g, c.b);
    }
    const nr = RINGS.length;
    for (let q = 0; q < nr - 1; q++) for (let j = 0; j < m; j++) { const A = base + q * m + j, B = base + q * m + (j + 1) % m, C = A + m, D = B + m; idx.push(A, C, B, B, C, D); }
    const top = pos.length / 3; pos.push(cx, y0 + hgt * 1.02, cz); c2.set(0x8a5a40).offsetHSL(0, 0, tint); col.push(c2.r, c2.g, c2.b);
    for (let j = 0; j < m; j++) idx.push(base + (nr - 1) * m + j, top, base + (nr - 1) * m + (j + 1) % m);
  }
  function mesh(coarse) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const mm = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94 }));
    mm.castShadow = !coarse; mm.receiveShadow = true; mm.name = 'layers-stone'; return mm;
  }
  return { stone, mesh, count: () => idx.length / 3 };
}

export function buildLayers(h, T, { group, trees, coarse, plan }) {
  const S = stoneMaker(), fy = T.floor ? T.floor.y : -60, tees = Object.values(h.tees), tee = tees[0];
  for (const st of plan.stones) S.stone(...st);
  for (const j of plan.junipers) trees.push({ ...j });
  if (S.count()) group.add(S.mesh(coarse));

  // 4. two ridgelines far out in the haze, stepped like mesas, so the horizon is never a ruled line
  [[5200, 150, 0.6, 0x8a4c3c], [7400, 260, 0.78, 0x7c5a58]].forEach(([rad, hh, haze, colr], k) => {
    const N = 220, p = [], ix = [], c = new THREE.Color(colr).lerp(new THREE.Color(0xe2b58e), haze);
    for (let j = 0; j <= N; j++) { const th = j / N * 6.2832, q = fbm(th * 9 + k * 31, 0.3 + k), step = Math.floor(q * 6) / 6, y = fy + hh * (0.25 + step * 1.1 + (fbm(th * 60, k) - 0.5) * 0.06);
      const x = tee[0] + Math.cos(th) * rad, z = tee[1] + Math.sin(th) * rad; p.push(x, fy - 80, z, x, y, z); }
    for (let j = 0; j < N; j++) { const a = j * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, fog: false, side: THREE.DoubleSide })); m.name = 'layers-ridge'; group.add(m);
  });
  return { stones: plan.stones.length, tris: S.count() };
}

/* ---------- vegetation (round 3): foliage as sprays on cut cards, a gnarled trunk, bunchgrass, yucca ---------- */
let LEAF = null;
// one texture: the left half fine scale-leaf stipple (the pads), the right half a small spray with gaps (the ragged edge)
function juniperTexture() {
  const S = 256, cv = document.createElement('canvas'); cv.width = S * 2; cv.height = S; const g = cv.getContext('2d'), R = rng(77);
  g.fillStyle = 'rgb(118,128,96)'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 5200; i++) { const x = R() * S, y = R() * S, l = 95 + R() * 160, r = 1.2 + R() * 2.6; g.fillStyle = `rgb(${l * 0.9 | 0},${l | 0},${l * 0.76 | 0})`; g.beginPath(); g.ellipse(x, y, r, r * 0.6, R() * 3, 0, 6.3); g.fill(); }
  for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(30,38,24,0.5)'; g.beginPath(); g.arc(R() * S, R() * S, 2 + R() * 5, 0, 6.3); g.fill(); }   // shadowed gaps between sprays
  for (let i = 0; i < 520; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 2.2, d = Math.pow(R(), 0.6) * S * 0.92, x = S * 1.5 + Math.cos(a) * d * 0.55, y = S + Math.sin(a) * d, l = 120 + R() * 130, r = 3 + R() * 5;
    g.fillStyle = `rgb(${l * 0.9 | 0},${l | 0},${l * 0.76 | 0})`; g.beginPath(); g.ellipse(x, y, r, r * 0.7, R() * 3, 0, 6.3); g.fill(); }
  const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4; return tex;
}
// cottonwood leaves: the left half a mosaic of small round leaves with dark gaps, the right half a loose spray of them
function cottonTexture() {
  const S = 256, cv = document.createElement('canvas'); cv.width = S * 2; cv.height = S; const g = cv.getContext('2d'), R = rng(41);
  g.fillStyle = 'rgb(120,124,96)'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 1500; i++) { const x = R() * S, y = R() * S, l = 120 + R() * 135, r = 3 + R() * 4.5; g.fillStyle = `rgb(${l * 0.97 | 0},${l | 0},${l * 0.62 | 0})`; g.beginPath(); g.ellipse(x, y, r, r * 0.8, R() * 3, 0, 6.3); g.fill(); }
  for (let i = 0; i < 150; i++) { g.fillStyle = 'rgba(40,44,22,0.55)'; g.beginPath(); g.arc(R() * S, R() * S, 3 + R() * 6, 0, 6.3); g.fill(); }
  for (let i = 0; i < 230; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 2.4, d = Math.pow(R(), 0.55) * S * 0.94, x = S * 1.5 + Math.cos(a) * d * 0.6, y = S + Math.sin(a) * d, l = 135 + R() * 120, r = 5 + R() * 6;
    g.fillStyle = `rgb(${l * 0.97 | 0},${l | 0},${l * 0.62 | 0})`; g.beginPath(); g.ellipse(x, y, r, r * 0.82, R() * 3, 0, 6.3); g.fill(); }
  const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4; return tex;
}
function limb(pts, r0, r1, P, N, I, C, pale = 0) {   // a tapered, spiral-grained tube through points
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg = 12, rad = 9, base = P.length / 3, fr = c.computeFrenetFrames(seg, false);
  for (let i = 0; i <= seg; i++) { const t = i / seg, o = c.getPoint(t), r = r0 + (r1 - r0) * Math.pow(t, 0.8);
    for (let j = 0; j < rad; j++) { const a = j / rad * 6.2832, tw = a * 3 + t * 7, ridge = 0.5 + 0.5 * Math.sin(tw), k = r * (0.82 + 0.3 * ridge);
      const nx = Math.cos(a) * fr.normals[i].x + Math.sin(a) * fr.binormals[i].x, ny = Math.cos(a) * fr.normals[i].y + Math.sin(a) * fr.binormals[i].y, nz = Math.cos(a) * fr.normals[i].z + Math.sin(a) * fr.binormals[i].z;
      P.push(o.x + nx * k, o.y + ny * k, o.z + nz * k); N.push(nx, ny, nz);
      const l = (pale ? 0.8 : 0.5) + ridge * 0.34; C.push(l, l * 0.93, l * 0.84); } }   // pale weathered ridges, darker furrows
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = base + i * rad + j, b = base + i * rad + (j + 1) % rad; I.push(a, b, a + rad, b, b + rad, a + rad); }
}
// lay the stipple on each face of a pad from whichever side it faces most (the first `n` vertices, three a face), so it never smears into streaks
function padUV(P, U, n) {
  for (let i = 0; i < n; i += 3) { const a = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], b = [P[i * 3 + 3], P[i * 3 + 4], P[i * 3 + 5]], c = [P[i * 3 + 6], P[i * 3 + 7], P[i * 3 + 8]];
    const nx = Math.abs((b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1])), ny = Math.abs((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])), nz = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
    const ax = ny >= nx && ny >= nz ? [0, 2] : nx >= nz ? [2, 1] : [0, 1];
    for (const [k, v] of [[0, a], [1, b], [2, c]]) { U[(i + k) * 2] = Math.min(0.49, Math.max(0.01, (v[ax[0]] * 0.36 + 0.5) * 0.5)); U[(i + k) * 2 + 1] = Math.min(0.99, Math.max(0.01, v[ax[1]] * 0.36 + 0.5)); } }
}
export function leafy() {
  if (LEAF) return LEAF;
  // a pad of foliage: a lumpy, flattened ball in fine stipple, with small sprays standing off its surface
  const R = rng(5), P = [], U = [], N = [];
  const ic = new THREE.IcosahedronGeometry(1, 2).toNonIndexed(), ip = ic.attributes.position;   // 320 triangles a pad: a tree is about 3,000
  for (let i = 0; i < ip.count; i++) { const x = ip.getX(i), y = ip.getY(i), z = ip.getZ(i), k = 0.74 + fbm(x * 1.9 + 3, z * 1.9 + y * 2.3) * 0.42 + fbm(x * 5.5 + y * 3, z * 5.5 + 1) * 0.2;
    const nn = new THREE.Vector3(x, y + 0.25, z).normalize(); P.push(x * k, y * k, z * k); N.push(nn.x, nn.y, nn.z);
    U.push(Math.min(0.49, Math.max(0.01, (((x + z) * 0.6) * 0.5 + 0.5) * 0.5)), Math.min(0.99, Math.max(0.01, (y * 0.75 + (x - z) * 0.3) * 0.5 + 0.5))); }   // laid across the pad, no pole to pinch at
  padUV(P, U, ip.count);
  for (let i = 0; i < 22; i++) {
    const y = 1 - (i + 0.5) / 22 * 1.75, rr = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996, d = new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr).normalize();
    const side = new THREE.Vector3(-d.z, (R() - 0.5) * 1.4, d.x).normalize().multiplyScalar(0.3), o = d.clone().multiplyScalar(0.72), e = d.clone().multiplyScalar(1.16);
    const q = [[o.x - side.x, o.y - side.y, o.z - side.z, 0.5, 0], [o.x + side.x, o.y + side.y, o.z + side.z, 1, 0], [e.x + side.x, e.y + side.y, e.z + side.z, 1, 1], [e.x - side.x, e.y - side.y, e.z - side.z, 0.5, 1]];
    for (const k of [0, 1, 2, 0, 2, 3]) { const v = q[k]; P.push(v[0], v[1], v[2]); U.push(v[3], v[4]); N.push(d.x, d.y * 0.7 + 0.3, d.z); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  const tex = juniperTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.95 });
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.4 });
  // five trunks (each a unit tall to `top`, where its crown sits): thick, flared at the foot, spiral-grained
  const mk = (top, limbs) => { const tp = [], tn = [], ti = [], tc = [];
    for (const [pts, r0, r1, pale] of limbs) limb(pts, r0, r1, tp, tn, ti, tc, pale);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(tn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tc, 3)); g.setIndex(ti); g.userData.keep = true; return { geo: g, top }; };
  const trunks = [
    // 0 the S: the classic rim juniper, one dead limb
    mk(TOPS[0], [[[[0, -0.05, 0], [0.22, 0.24, 0.1], [-0.1, 0.56, -0.08], [0.3, 0.84, 0.04], [0.5, 1, 0.12]], 0.5, 0.2], [[[0.3, 0.84, 0.04], [0.9, 1.05, 0.3], [1.35, 1.3, 0.5]], 0.16, 0.04], [[[0.5, 1, 0.12], [0.2, 1.25, -0.5], [0, 1.5, -1]], 0.15, 0.04], [[[0.5, 1, 0.12], [0.75, 1.35, 0.1], [0.85, 1.7, -0.2]], 0.15, 0.04], [[[-0.1, 0.56, -0.08], [-0.75, 0.8, -0.3], [-1.25, 1, -0.2], [-1.6, 1.32, -0.35]], 0.12, 0.025, 1]]),
    // 1 upright: nearly straight, a slight kink, limbs high (the tall ones)
    mk(TOPS[1], [[[[0, -0.05, 0], [0.06, 0.3, -0.04], [-0.05, 0.62, 0.05], [0.12, 1, 0.05]], 0.4, 0.16], [[[-0.02, 0.7, 0.04], [-0.5, 0.92, 0.3], [-0.8, 1.2, 0.45]], 0.12, 0.03], [[[0.12, 1, 0.05], [0.5, 1.3, -0.2], [0.7, 1.65, -0.3]], 0.13, 0.03], [[[0.12, 1, 0.05], [-0.1, 1.35, -0.3], [-0.2, 1.7, -0.5]], 0.12, 0.03], [[[0.03, 0.42, 0], [0.5, 0.5, -0.4], [0.9, 0.62, -0.7]], 0.08, 0.02, 1]]),
    // 2 wind-thrown: leaning hard one way, the top far out past the foot
    mk(TOPS[2], [[[[0, -0.05, 0], [0.1, 0.22, 0.05], [0.45, 0.5, 0], [0.8, 0.78, 0.12], [1.05, 1, 0.15]], 0.5, 0.18], [[[0.8, 0.78, 0.12], [1.4, 0.95, 0.4], [1.9, 1.2, 0.5]], 0.14, 0.03], [[[1.05, 1, 0.15], [1.3, 1.3, -0.3], [1.7, 1.55, -0.5]], 0.13, 0.03], [[[0.45, 0.5, 0], [0.2, 0.85, -0.5], [0.1, 1.15, -0.9]], 0.1, 0.02, 1]]),
    // 3 twin stems: forks at the ground, a wide low frame (the shrubby ones)
    mk(TOPS[3], [[[[0, -0.05, 0], [0.05, 0.12, 0], [0.5, 0.45, 0.15], [0.9, 0.95, 0.2]], 0.42, 0.12], [[[0, 0, 0], [-0.35, 0.3, -0.1], [-0.75, 0.6, -0.3], [-0.95, 1.05, -0.25]], 0.36, 0.1], [[[0.05, 0.1, 0], [0, 0.5, 0.5], [0.1, 0.95, 0.9]], 0.24, 0.06], [[[-0.35, 0.3, -0.1], [-0.4, 0.5, -0.8], [-0.7, 0.75, -1.3]], 0.1, 0.02, 1]]),
    // 4 corkscrew: wound round on itself, half of it dead and bleached
    mk(TOPS[4], [[[[0, -0.05, 0], [0.3, 0.18, 0.2], [0.1, 0.4, -0.3], [-0.25, 0.6, 0.05], [0.05, 0.82, 0.2], [0.2, 1, -0.2]], 0.48, 0.17], [[[0.2, 1, -0.2], [0.7, 1.25, -0.4], [1.0, 1.5, -0.3]], 0.14, 0.03], [[[0.2, 1, -0.2], [-0.2, 1.3, -0.6], [-0.3, 1.6, -0.9]], 0.13, 0.03], [[[-0.25, 0.6, 0.05], [-0.8, 0.9, 0.3], [-1.1, 1.35, 0.5], [-1.05, 1.75, 0.9]], 0.14, 0.02, 1]]),
  ];
  const bark = new THREE.MeshStandardMaterial({ color: 0xb09a84, vertexColors: true, roughness: 1 });
  geo.userData.keep = true;
  // a lighter pad (100 triangles): the junipers further off, and the sagebrush near the hole
  const soft = (() => { const P2 = [], U2 = [], N2 = [], ic2 = new THREE.IcosahedronGeometry(1, 1).toNonIndexed(), q = ic2.attributes.position, R2 = rng(9);
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = 0.78 + fbm(x * 1.7 + 5, z * 1.7 + y * 2.1) * 0.4, nn = new THREE.Vector3(x, y + 0.3, z).normalize(); P2.push(x * k, y * k, z * k); N2.push(nn.x, nn.y, nn.z);
      U2.push(Math.min(0.49, Math.max(0.01, ((x + y * 0.4) * 0.5 + 0.5) * 0.5)), Math.min(0.99, Math.max(0.01, (z - y * 0.4) * 0.5 + 0.5))); }   // laid on from above, so a low mound's top isn't stretched
    padUV(P2, U2, q.count);
    for (let i = 0; i < 10; i++) { const y = 0.95 - (i + 0.5) / 10 * 1.2, rr = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996, d = new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr).normalize();
      const side = new THREE.Vector3(-d.z, (R2() - 0.5) * 1.4, d.x).normalize().multiplyScalar(0.34), o = d.clone().multiplyScalar(0.7), e = d.clone().multiplyScalar(1.2);
      const c4 = [[o.x - side.x, o.y - side.y, o.z - side.z, 0.5, 0], [o.x + side.x, o.y + side.y, o.z + side.z, 1, 0], [e.x + side.x, e.y + side.y, e.z + side.z, 1, 1], [e.x - side.x, e.y - side.y, e.z - side.z, 0.5, 1]];
      for (const k of [0, 1, 2, 0, 2, 3]) { const v = c4[k]; P2.push(v[0], v[1], v[2]); U2.push(v[3], v[4]); N2.push(d.x, d.y * 0.7 + 0.3, d.z); } }
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(U2, 2)); g2.setAttribute('normal', new THREE.Float32BufferAttribute(N2, 3)); g2.userData.keep = true; return g2; })();
  // cottonwoods: a stout pale trunk that forks low into spreading limbs, under a broad open crown of leaves
  const ctex = cottonTexture();
  const cotton = { mat: new THREE.MeshStandardMaterial({ map: ctex, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.85 }), depth: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: ctex, alphaTest: 0.42 }),
    bark: new THREE.MeshStandardMaterial({ color: 0x9a9082, vertexColors: true, roughness: 1 }),
    trunks: [
      mk([0, 1, 0], [[[[0, -0.05, 0], [0.03, 0.2, 0.02], [-0.02, 0.4, 0]], 0.19, 0.14], [[[-0.02, 0.38, 0], [0.25, 0.62, 0.1], [0.55, 0.98, 0.2]], 0.12, 0.03], [[[-0.02, 0.38, 0], [-0.3, 0.6, -0.12], [-0.5, 0.95, -0.28]], 0.115, 0.03], [[[-0.02, 0.4, 0], [0.02, 0.75, -0.2], [0.05, 1.15, -0.5]], 0.11, 0.025], [[[0.25, 0.62, 0.1], [0.1, 0.85, 0.4], [-0.15, 1.05, 0.55]], 0.1, 0.025], [[[-0.3, 0.6, -0.12], [-0.75, 0.7, 0.1], [-1.0, 0.85, 0.2]], 0.08, 0.02]]),
      mk([0, 1, 0], [[[[0, -0.05, 0], [0.08, 0.15, 0], [0.16, 0.3, 0.05]], 0.2, 0.15], [[[0.16, 0.3, 0.05], [0.5, 0.55, 0.15], [0.7, 0.95, 0.1]], 0.125, 0.03], [[[0.16, 0.3, 0.05], [-0.1, 0.6, -0.1], [-0.45, 1.0, -0.2]], 0.125, 0.03], [[[-0.1, 0.6, -0.1], [0, 0.9, -0.45], [0.2, 1.15, -0.6]], 0.11, 0.025], [[[0.5, 0.55, 0.15], [0.45, 0.8, 0.5], [0.2, 1.05, 0.7]], 0.1, 0.025], [[[-0.1, 0.6, -0.1], [-0.6, 0.72, 0.25], [-0.9, 0.9, 0.45]], 0.09, 0.02]]),
    ],
    tips: [[[0.55, 0.98, 0.2], [-0.5, 0.95, -0.28], [0.05, 1.15, -0.5], [-0.15, 1.05, 0.55], [-1.0, 0.85, 0.2]], [[0.7, 0.95, 0.1], [-0.45, 1.0, -0.2], [0.2, 1.15, -0.6], [0.2, 1.05, 0.7], [-0.9, 0.9, 0.45]]] };
  return LEAF = { geo, mat, depth, trunks, bark, soft, cotton };
}

/* bunchgrass and yucca on the native ground and in the rough, thickest near the hole */
export function buildPlants(h, T, box, { group, coarse }) {
  const R = rng(h.par * 71 + 5), tees = Object.values(h.tees), line = h.line || [tees[0], h.pin];
  const dLine = (x, z) => { let d = 1e9; for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))); d = Math.min(d, Math.hypot(x - ax - ex * t, z - az - ez * t)); } return d; };
  const flat = (x, z) => { const a = T.groundAt(x - 1.5, z), b = T.groundAt(x + 1.5, z), c = T.groundAt(x, z - 1.5), d = T.groundAt(x, z + 1.5); return a !== null && b !== null && c !== null && d !== null && Math.abs(a - b) < 1.3 && Math.abs(c - d) < 1.3; };
  const ok = (x, z, off) => { const s = T.surfaceAt(x, z); return flat(x, z) && (s === 'desert' || (s === 'rough' && T.fairwayD(x, z) > off)) && !tees.some(t => Math.hypot(t[0] - x, t[1] - z) < 5) && !T.features.greens.some(G => Math.hypot(x - G.x, z - G.z) < (G.reach || Math.max(G.rx, G.rz)) + G.apron + 6); };
  // grass: three crossed cards of blades
  const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d');
  for (let i = 0; i < 150; i++) { const x0 = S / 2 + (R() - 0.5) * 26, lean = (R() - 0.5) * 1.5, hh = 50 + R() * 76, l = 170 + R() * 85;
    g.strokeStyle = `rgb(${l | 0},${l * 0.97 | 0},${l * 0.78 | 0})`; g.lineWidth = 0.8 + R() * 1.4; g.beginPath(); g.moveTo(x0, S); g.quadraticCurveTo(x0 + lean * 12, S - hh * 0.6, x0 + lean * 46, S - hh); g.stroke(); }
  const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding;
  const P = [], U = []; for (const r of [0, 1.05, 2.1]) { const c = Math.cos(r) * 0.5, s = Math.sin(r) * 0.5; P.push(-c, 0, -s, c, 0, s, c, 1, s, -c, 0, -s, c, 1, s, -c, 1, -s); U.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  gg.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(18).fill(0).flatMap(() => [0, 1, 0]), 3));   // lit like the ground it stands on
  const want = coarse ? 2600 : 4200, list = [];
  for (let i = 0; i < want * 6 && list.length < want; i++) { const x = box.x0 + R() * (box.x1 - box.x0), z = box.z0 + R() * (box.z1 - box.z0), d = dLine(x, z);
    if (d > 150 || R() > 1.15 - d / 150 || !ok(x, z, 5) || fbm(x / 22, z / 22) < 0.42) continue;
    const y = T.groundAt(x, z); if (y !== null) list.push([x, y, z, 0.45 + R() * R() * 0.9, R()]); }
  const im = new THREE.InstancedMesh(gg, new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 1 }), list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  list.forEach(([x, y, z, s, r], i) => { m.compose(new THREE.Vector3(x, y - 0.03, z), q.setFromAxisAngle(up, r * 6.28), new THREE.Vector3(s * 1.5, s, s * 1.5)); im.setMatrixAt(i, m);
    c.set(r < 0.5 ? 0xc9b06a : r < 0.8 ? 0xa9a468 : 0x8d9a5e).offsetHSL(0, 0, (r - 0.5) * 0.08); im.setColorAt(i, c); });
  im.receiveShadow = true; im.name = 'layers-grass'; group.add(im);
  // yucca: a rosette of stiff blades, a few with a dry bloom stalk
  const yp = [], yi = [], NBL = 22;
  for (let b = 0; b < NBL; b++) { const a = b * 2.39996, tilt = 0.25 + (b / NBL) * 1.05, len = 0.75 + (b % 5) * 0.07, dx = Math.cos(a), dz = Math.sin(a), sx = -dz * 0.045, sz = dx * 0.045, base = yp.length / 3;
    const tx = dx * Math.sin(tilt) * len, ty = Math.cos(tilt) * len, tz = dz * Math.sin(tilt) * len;
    yp.push(sx, 0.05, sz, -sx, 0.05, -sz, tx * 0.5 + sx * 0.8, ty * 0.5, tz * 0.5 + sz * 0.8, tx * 0.5 - sx * 0.8, ty * 0.5, tz * 0.5 - sz * 0.8, tx, ty, tz); yi.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4); }
  const yg = new THREE.BufferGeometry(); yg.setAttribute('position', new THREE.Float32BufferAttribute(yp, 3)); yg.setIndex(yi); yg.computeVertexNormals();
  const ys = []; for (let i = 0; i < 4000 && ys.length < (coarse ? 70 : 110); i++) { const x = box.x0 + R() * (box.x1 - box.x0), z = box.z0 + R() * (box.z1 - box.z0); if (dLine(x, z) > 120 || !ok(x, z, 9)) continue; const y = T.groundAt(x, z); if (y !== null) ys.push([x, y, z, 0.7 + R() * 0.7, R()]); }
  const ym = new THREE.InstancedMesh(yg, new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide }), ys.length);
  ys.forEach(([x, y, z, s, r], i) => { m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, r * 6.28), new THREE.Vector3(s, s, s)); ym.setMatrixAt(i, m); c.set(r < 0.5 ? 0x7f9068 : 0x6f8460).offsetHSL(0, 0, (r - 0.5) * 0.06); ym.setColorAt(i, c); });
  ym.castShadow = !coarse; ym.receiveShadow = true; ym.name = 'layers-yucca'; group.add(ym);
  return { grass: list.length, yucca: ys.length };
}
