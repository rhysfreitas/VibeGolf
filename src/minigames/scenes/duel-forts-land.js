// Cannon Duel, the hill forts: the country round the two forts (art pass 1, second round, 16 December 2026; Rhys: the
// surrounding buildings, the trees, the far clouds and the far mountains hadn't been touched). Global THREE.
// Scenery only: the ball meets nothing here.
//   mountains(par)   three ranges, one behind another: wooded foothills, a rocky range with snow, far pale peaks
//   sky(par)         cumulus built from many puffs with flat bases, small banks and towers out by the horizon, cirrus
//   plant(...) + trees(par)   broadleaves, spruce, pines and poplars as lumpy shaded shapes (simple ones far off)
//   house / church / windmill / farm / road / buildings(par)   the village: bays of windows and doors from one
//                    facade atlas, tiled roofs, chimneys; all walls one mesh, all roofs another
// Colours here are the scene's own (hex-like values, as the other materials use them).

import { tex, hash } from './duel-stage.js';

export const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t, mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], clamp = v => Math.max(0, Math.min(1, v));
export const vn = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); return mix(mix(hash(xi, zi), hash(xi + 1, zi), u), mix(hash(xi, zi + 1), hash(xi + 1, zi + 1), u), v); };
export const fbm = (x, z, o = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vn(x * f + i * 13.7, z * f); a *= 0.5; f *= 2.03; } return s; };
export const ridged = (x, z, o = 5) => { let s = 0, a = 0.5, f = 1, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(vn(x * f + 17 * i, z * f) * 2 - 1); n *= n; s += a * n * w; w = Math.min(1, n * 1.7); a *= 0.5; f *= 2.1; } return s; };
const SUN = (() => { const v = [-260, 330, 280], l = Math.hypot(...v); return v.map(q => q / l); })();     // the stage's key light (duel-forts.js st.light)
const HAZE = [0.80, 0.87, 0.93], CZ = -300;

export function Geo() { const P = [], C = [], U = [], N = [];
  return { P, C, U, N,
    v(p, c, u, n) { P.push(p[0], p[1], p[2]); C.push(c[0], c[1], c[2]); if (u) U.push(u[0], u[1]); if (n) N.push(n[0], n[1], n[2]); },
    tri(a, b, c, col, ua, ub, uc) { this.v(a, col, ua); this.v(b, col, ub); this.v(c, col, uc); },
    quad(a, b, c, d, col, uv = []) { this.tri(a, b, c, col, uv[0], uv[1], uv[2]); this.tri(a, c, d, col, uv[0], uv[2], uv[3]); },
    geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      if (U.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); if (N.length) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); else g.computeVertexNormals(); return g; } }; }

// `opts` lets another scene use this country (Spot Claim's Tournament Grounds): full = mountains and clouds all the way
// round, cz = the z they ring, y0 = the ground's level, near(x, z) = where trees get their full shapes, scale = buildings' size
export function createFortsLand({ st, F, shade, opts = {} }) {
  const OC = opts.cz != null ? opts.cz : CZ, FULL = !!opts.full, Y0 = opts.y0 || 0, SC = opts.scale || 1;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color();

  /* ================= the far mountains ================= */
  function range(par, o) { const { r0, r1, nr, peak, haze, snow, tree, k, seed } = o, na = FULL ? Math.round(o.na * 2.1) : o.na, base = o.base + Y0, A0 = FULL ? -Math.PI : -1.5, A1 = FULL ? Math.PI : 1.5, n = (na + 1) * (nr + 1), P = new Float32Array(n * 3), H = new Float32Array(n), idx = [];
    for (let i = 0; i <= na; i++) for (let j = 0; j <= nr; j++) { const a = A0 + (A1 - A0) * i / na, t = j / nr, r = r0 + (r1 - r0) * t, x = Math.sin(a) * r, z = OC - Math.cos(a) * r, q = i * (nr + 1) + j;
      const env = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.06)), 0.85), massif = 0.42 + 0.58 * smooth(0.2, 0.8, FULL ? vn(Math.sin(a) * o.wave * 0.7 + seed + 9, Math.cos(a) * o.wave * 0.7 + seed) : vn(a * o.wave + seed, 3.3 + seed)), edge = FULL ? 1 : smooth(0, 0.12, Math.min(i, na - i) / na);
      const rough = o.round ? fbm(x / k + seed, z / k) * 1.2 : ridged(x / k + seed, z / k), h = env * massif * (0.22 + 0.78 * rough) * (0.5 + 0.5 * edge);
      H[q] = h; P[q * 3] = x; P[q * 3 + 1] = base + peak * h; P[q * 3 + 2] = z; if (i < na && j < nr) idx.push(q, q + 1, q + nr + 1, q + 1, q + nr + 2, q + nr + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(idx); g.computeVertexNormals();
    const nm = g.attributes.normal, col = new Float32Array(n * 3);
    for (let q = 0; q < n; q++) { const x = P[q * 3], z = P[q * 3 + 2], h = H[q]; let nx = nm.getX(q), ny = nm.getY(q), nz = nm.getZ(q); if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const d = Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]), nz1 = vn(x / 95, z / 95), nz2 = vn(x / 31 + 9, z / 31);
      let c = mix3([0.17, 0.30, 0.21], [0.26, 0.40, 0.24], nz2);                                                    // forest
      c = mix3(c, mix3([0.40, 0.50, 0.30], [0.52, 0.55, 0.36], nz1), smooth(tree - 0.07, tree + 0.05, h + (nz2 - 0.5) * 0.08));   // alpine meadow
      c = mix3(c, mix3([0.30, 0.31, 0.38], [0.50, 0.47, 0.47], nz1), Math.max(smooth(tree + 0.04, tree + 0.2, h), o.round ? 0 : smooth(0.84, 0.6, ny) * smooth(tree - 0.1, tree, h)));   // rock
      c = mix3(c, [0.97, 0.98, 1.0], smooth(snow - 0.05, snow + 0.07, h + (nz1 - 0.5) * 0.16) * smooth(0.38, 0.66, ny + (nz2 - 0.5) * 0.2));     // snow, off the steepest faces
      const l = 0.34 + 0.92 * d; c = [c[0] * l, c[1] * l, c[2] * (l + (1 - Math.min(1, l)) * 0.22)];                 // shaded faces go blue
      c = mix3(c, HAZE, clamp(haze + (1 - Math.min(1, h * 1.6)) * 0.22 * (1 - haze))); col.set(c, q * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false, side: THREE.DoubleSide })); m.userData.keep = true; par.add(m); return m; }
  function mountains(par) {
    range(par, { r0: 3350, r1: 4050, na: 150, nr: 12, peak: 1250, base: -40, haze: 0.44, snow: 0.42, tree: 0.14, k: 420, seed: 3.1, wave: 3.4 });
    range(par, { r0: 2450, r1: 3350, na: 190, nr: 16, peak: 820, base: -30, haze: 0.2, snow: 0.62, tree: 0.3, k: 340, seed: 7.7, wave: 4.6 });
    range(par, { r0: 1500, r1: 2550, na: 170, nr: 16, peak: 300, base: 10, haze: 0.1, snow: 9, tree: 0.9, k: 330, seed: 1.3, wave: 6.2, round: true }); }

  /* ================= the sky ================= */
  function sky(par) { const G = Geo(), T1 = new THREE.SphereGeometry(1, 9, 6).toNonIndexed().attributes.position, T2 = new THREE.SphereGeometry(1, 8, 5).toNonIndexed().attributes.position;
    const SH = [0.60, 0.67, 0.78], BASE = [0.52, 0.58, 0.69], CREAM = [1.0, 0.97, 0.90];
    const puff = (T, cx, cy, cz, sx, sy, sz, floor, top, hz) => { for (let i = 0; i < T.count; i++) { const nx = T.getX(i), ny = T.getY(i), nz = T.getZ(i); let y = cy + ny * sy, under = false; if (y < floor) { y = floor; under = true; }
        const lit = clamp(0.5 + 0.55 * ny + 0.35 * (nx * SUN[0] + nz * SUN[2])), up = smooth(floor, top, y);
        let c = under ? BASE : mix3(mix3(SH, [1, 1, 1], smooth(0.2, 0.85, lit) * (0.55 + 0.45 * up)), CREAM, 0.3 * clamp(nx * SUN[0] + ny * SUN[1] + nz * SUN[2]));
        G.v([cx + nx * sx, y, cz + nz * sz], mix3(c, HAZE, hz)); } };
    const cloud = (cx, cy, cz, s, len, tall, hz, T, sd, flat = 1) => { const nb = Math.max(3, Math.round(len / (s * 0.5))), floor = cy, top = cy + s * (0.9 + tall);
      for (let j = 0; j < nb; j++) { const u = nb > 1 ? j / (nb - 1) : 0.5, mid = 1 - Math.abs(u - 0.5) * 1.5, q = s * (0.5 + 0.5 * mid) * (0.75 + 0.5 * hash(sd, j)), x = cx + (u - 0.5) * len + (hash(sd, j + 20) - 0.5) * s * 0.4, z = cz + (hash(sd, j + 40) - 0.5) * s * 0.9;
        puff(T, x, cy + q * 0.22 * flat, z, q * 1.3, q * 0.62 * flat, q, floor, top, hz);                                         // the base row
        const up = Math.round((mid * (1.1 + tall * 2.4) + hash(sd, j + 60) * 0.8) * (flat < 1 ? 0.4 : 1)); let yy = cy + q * 0.55, qq = q;
        for (let k = 0; k < up; k++) { qq *= 0.66 + hash(sd, j * 7 + k) * 0.16; yy += qq * 0.72; puff(T, x + (hash(sd, j * 5 + k + 80) - 0.5) * q * 0.9, yy, z + (hash(sd, j * 3 + k + 90) - 0.5) * q * 0.6, qq * 1.12, qq * 0.8, qq, floor, top, hz); }   // turrets
        if (flat === 1 && hash(sd, j + 110) < 0.4) puff(T, x + (hash(sd, j + 120) - 0.5) * q * 1.6, cy + q * 0.3, z + q * 0.7, q * 0.6, q * 0.4, q * 0.55, floor, top, hz); } };
    for (let k = 0; k < (FULL ? 16 : 11); k++) { const a = (FULL ? -Math.PI + k * 0.3927 : -2.0 + k * 0.4) + hash(k, 201) * 0.22, r = 1300 + hash(k, 202) * 1100; cloud(Math.sin(a) * r, Y0 + (!FULL && Math.abs(a) < 0.55 ? r * 0.36 : 330) + hash(k, 203) * 280, OC - Math.cos(a) * r, 70 + hash(k, 204) * 70, 260 + hash(k, 205) * 320, hash(k, 206) * 0.5, 0.04 + (r - 1300) / 1100 * 0.12, T1, k + 300); }
    for (let k = 0; k < (FULL ? 42 : 20); k++) { const a = (FULL ? -Math.PI : -1.5) + (k + hash(k, 211)) * 0.15, r = 2700 + hash(k, 212) * 1250; cloud(Math.sin(a) * r, Y0 + 380 + hash(k, 213) * 560, OC - Math.cos(a) * r, 50 + hash(k, 214) * 40, 300 + hash(k, 215) * 420, 0, 0.36 + (r - 2700) / 1250 * 0.3, T2, k + 400, 0.55); }     // banks out by the horizon
    for (let k = 0; k < (FULL ? 6 : 3); k++) { const a = [-1.05, 0.62, 1.25, -2.5, 2.3, 3.0][k], r = 3100 + hash(k, 222) * 600; cloud(Math.sin(a) * r, Y0 + 420 + hash(k, 223) * 160, OC - Math.cos(a) * r, 150 + hash(k, 224) * 60, 520, 1.5, 0.46, T1, k + 500); }                                          // far towers of cumulus
    const m = new THREE.Mesh(G.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false })); m.userData.keep = true; m.frustumCulled = false; par.add(m);
    const ct = tex(512, 128, (c, w, h) => { c.clearRect(0, 0, w, h); for (let i = 0; i < 150; i++) { const x = hash(i, 231) * w, y = 12 + hash(i, 232) * (h - 24), l = 60 + hash(i, 233) * 190, e = Math.sin(Math.PI * x / w) * Math.sin(Math.PI * y / h);
        const g = c.createLinearGradient(x - l / 2, 0, x + l / 2, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(255,255,255,${0.2 * e})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.strokeStyle = g; c.lineWidth = 1 + hash(i, 234) * 5; c.beginPath(); c.moveTo(x - l / 2, y); c.quadraticCurveTo(x, y - 8 + hash(i, 235) * 16, x + l / 2, y + (hash(i, 236) - 0.5) * 18); c.stroke(); } });
    ct.wrapS = ct.wrapT = THREE.ClampToEdgeWrapping; ct.anisotropy = 1;
    const cm = new THREE.MeshBasicMaterial({ map: ct, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide });
    [[-900, 1500, -2100, 3000, 0.25], [1300, 1750, -2600, 3400, -0.4], [200, 1900, -1500, 2600, 0.1], [-2000, 1400, -2900, 2800, 0.6]].concat(FULL ? [[700, 1600, 2400, 3000, 0.3], [-1500, 1800, 2700, 3200, -0.5], [2300, 1500, 300, 2800, 1.2]] : []).map(q => [q[0], q[1], q[2] + OC - CZ, q[3], q[4]]).forEach(([x, y, z, w, ry]) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.3), cm); p.rotation.set(-Math.PI / 2 + 0.08, 0, ry); p.position.set(x, y, z); p.userData.keep = true; p.renderOrder = 2; par.add(p); }); }

  /* ================= trees ================= */
  const ICO = new THREE.IcosahedronGeometry(1, 1).attributes.position, TRUNK = [1.12, 0.56, 0.74];        // the trunk's colour is set against the leaf tint that multiplies it
  function blob(G, cx, cy, cz, rx, ry, rz, sd) { for (let i = 0; i < ICO.count; i++) { let x = ICO.getX(i), y = ICO.getY(i), z = ICO.getZ(i); const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l;
      const r = 1 + 0.2 * Math.sin(x * 4.1 + sd) * Math.sin(y * 3.7 + sd * 1.7) + 0.13 * Math.sin(z * 6.3 + sd * 3.1 + x * 2), sun = clamp(x * SUN[0] + y * SUN[1] + z * SUN[2]);
      const s = (0.56 + 0.4 * smooth(-0.7, 0.7, y) + 0.2 * sun) * (0.9 + 0.2 * hash(Math.round(x * 9) + sd, Math.round(y * 9 + z * 5)));
      G.v([cx + x * r * rx, cy + y * r * ry, cz + z * r * rz], [s, s * (1 + 0.06 * sun), s * 0.9], null, [x, y * 0.9 + 0.1, z]); } }
  function trunk(G, y0, y1, r0, r1, n = 5) { for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), c0 = TRUNK.map(q => q * 0.8);
      G.v([ca * r0, y0, sa * r0], c0, null, [ca, 0, sa]); G.v([cb * r1, y1, sb * r1], TRUNK, null, [cb, 0, sb]); G.v([cb * r0, y0, sb * r0], c0, null, [cb, 0, sb]);
      G.v([ca * r0, y0, sa * r0], c0, null, [ca, 0, sa]); G.v([ca * r1, y1, sa * r1], TRUNK, null, [ca, 0, sa]); G.v([cb * r1, y1, sb * r1], TRUNK, null, [cb, 0, sb]); } }
  function tier(G, y0, h, r, sd, n = 9) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + sd, b = (i + 1) / n * 6.283 + sd, ra = r * (i % 2 ? 0.76 : 1), rb = r * ((i + 1) % 2 ? 0.76 : 1), ya = y0 + (i % 2 ? h * 0.1 : 0), yb = y0 + ((i + 1) % 2 ? h * 0.1 : 0);
      const pa = [Math.cos(a) * ra, ya, Math.sin(a) * ra], pb = [Math.cos(b) * rb, yb, Math.sin(b) * rb], m = (a + b) / 2, sun = clamp(Math.cos(m) * SUN[0] + Math.sin(m) * SUN[2] + 0.4), l = 0.62 + 0.36 * sun;
      G.v(pa, [l * 0.74, l * 0.76, l * 0.72], null, [Math.cos(a), 0.5, Math.sin(a)]); G.v([0, y0 + h, 0], [l * 1.12, l * 1.16, l], null, [Math.cos(m), 0.5, Math.sin(m)]); G.v(pb, [l * 0.74, l * 0.76, l * 0.72], null, [Math.cos(b), 0.5, Math.sin(b)]); } }
  const KINDS = {
    round: G => { trunk(G, 0, 0.5, 0.045, 0.028); blob(G, 0, 0.68, 0, 0.3, 0.3, 0.3, 1); blob(G, 0.16, 0.54, 0.08, 0.2, 0.19, 0.2, 2); blob(G, -0.15, 0.57, -0.07, 0.21, 0.2, 0.21, 3); blob(G, 0.02, 0.87, -0.03, 0.17, 0.15, 0.17, 4); },
    oak: G => { trunk(G, 0, 0.42, 0.06, 0.04); blob(G, -0.22, 0.55, 0, 0.26, 0.2, 0.24, 5); blob(G, 0.23, 0.58, 0.05, 0.27, 0.21, 0.25, 6); blob(G, 0, 0.74, -0.05, 0.3, 0.24, 0.28, 7); blob(G, 0.02, 0.5, 0.2, 0.2, 0.16, 0.2, 8); },
    tall: G => { trunk(G, 0, 0.36, 0.035, 0.024); blob(G, 0, 0.5, 0, 0.2, 0.25, 0.2, 9); blob(G, 0.03, 0.76, 0, 0.17, 0.23, 0.17, 10); blob(G, -0.09, 0.4, 0.06, 0.14, 0.14, 0.14, 11); },
    spruce: G => { trunk(G, 0, 0.3, 0.035, 0.02); for (let i = 0; i < 5; i++) tier(G, 0.13 + 0.16 * i, 0.3 - i * 0.012, 0.27 * (1 - i * 0.17), i * 0.5); },
    pine: G => { trunk(G, 0, 0.7, 0.032, 0.018); for (let i = 0; i < 3; i++) tier(G, 0.48 + 0.15 * i, 0.26, 0.22 * (1 - i * 0.24), i * 0.8 + 1); tier(G, 0.34, 0.14, 0.1, 2.2, 5); },
    poplar: G => { trunk(G, 0, 0.2, 0.03, 0.022); blob(G, 0, 0.36, 0, 0.11, 0.24, 0.11, 12); blob(G, 0.01, 0.62, 0, 0.1, 0.24, 0.1, 13); blob(G, 0, 0.84, 0, 0.07, 0.16, 0.07, 14); },
    farLeaf: G => { trunk(G, 0, 0.45, 0.04, 0.03, 4); blob(G, 0, 0.66, 0, 0.33, 0.32, 0.33, 15); },
    farFir: G => { trunk(G, 0, 0.2, 0.03, 0.02, 4); tier(G, 0.12, 0.5, 0.26, 0, 7); tier(G, 0.42, 0.58, 0.18, 0.4, 7); },
  };
  const LEAF = [0x4c8a3c, 0x55893c, 0x628f3a, 0x417a3a, 0x6f9440, 0x4c8548], FIR = [0x2f5f3a, 0x35684a, 0x2a5440, 0x3b6a3c], plants = {};
  // kind: 'leaf' | 'fir' picks a shape by distance and by the tree itself; or a shape's own name
  function plant(kind, x, y, z, h, tone = 1, hex = null) { const i = Math.round(x * 3.1 + z * 7.3), near = opts.near ? opts.near(x, z) : Math.hypot(x, z) < 320;
    let k = kind; if (kind === 'leaf') k = near ? ['round', 'oak', 'tall', 'round', 'oak'][Math.floor(hash(i, 251) * 5)] : 'farLeaf'; else if (kind === 'fir') k = near ? (hash(i, 252) < 0.72 ? 'spruce' : 'pine') : 'farFir';
    const fir = k === 'spruce' || k === 'pine' || k === 'farFir', pal = fir ? FIR : LEAF; (plants[k] = plants[k] || []).push({ x, y, z, h, w: 0.88 + hash(i, 253) * 0.3, ry: hash(i, 254) * 6.283, tone, hex: hex != null ? hex : pal[Math.floor(hash(i, 255) * pal.length)] }); }
  function trees(par) { const mat = shade(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); let n = 0;
    for (const k in plants) { const G = Geo(); KINDS[k](G); const list = plants[k], mesh = new THREE.InstancedMesh(G.geo(), mat, list.length); n += list.length * G.P.length / 9;
      list.forEach((p, i) => { M.compose(V.set(p.x, p.y - 0.3, p.z), Q.setFromEuler(E.set(0, p.ry, 0)), Sc.set(p.h * p.w, p.h, p.h * p.w)); mesh.setMatrixAt(i, M); mesh.setColorAt(i, C.set(p.hex).multiplyScalar(p.tone)); });
      mesh.castShadow = mesh.receiveShadow = true; par.add(mesh); } return n; }

  /* ================= buildings ================= */
  const TR = 2.4;                                                                                           // metres a repeat of the roof tiles
  const atlas = tex(1024, 1024, (c) => { const S = 256;
    const cell = (i, j, f) => { c.save(); c.translate(i * S, j * S); c.beginPath(); c.rect(0, 0, S, S); c.clip(); f(i * 4 + j); c.restore(); };
    const speck = (sd, n, a) => { for (let k = 0; k < n; k++) { c.fillStyle = k % 2 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; c.fillRect(hash(k, sd) * S, hash(k, sd + 1) * S, 3 + hash(k, sd + 2) * 5, 2 + hash(k, sd + 3) * 3); } };
    const plaster = sd => { c.fillStyle = '#f3eee4'; c.fillRect(0, 0, S, S); speck(sd + 300, 260, 0.035); const g = c.createLinearGradient(0, S * 0.7, 0, S); g.addColorStop(0, 'rgba(90,80,60,0)'); g.addColorStop(1, 'rgba(90,80,60,0.16)'); c.fillStyle = g; c.fillRect(0, 0, S, S); };
    const stone = sd => { c.fillStyle = '#cfc7b6'; c.fillRect(0, 0, S, S); for (let r = 0; r < 8; r++) for (let k = -1; k < 5; k++) { const x = k * 64 + (r % 2) * 32 + hash(r, k + sd) * 10, l = 196 + hash(r * 5 + k, sd + 2) * 44 | 0; c.fillStyle = `rgb(${l},${l - 6},${l - 20})`; c.fillRect(x + 2, r * 32 + 2, 60, 28); } speck(sd + 400, 160, 0.05); };
    const beam = (x, y, w, h) => { c.fillStyle = '#4a3426'; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(255,220,180,0.10)'; c.fillRect(x, y, w, Math.min(h, 3)); };
    const diag = (x0, y0, x1, y1) => { c.strokeStyle = '#4a3426'; c.lineWidth = 15; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
    const frame = () => { beam(0, 0, S, 16); beam(0, S - 16, S, 16); beam(0, 0, 13, S); beam(S - 13, 0, 13, S); };
    const win = (x, y, w, h, shut, box, arch) => { c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(x - 6, y - 4, w + 12, h + 14);
      if (shut) { c.fillStyle = shut; c.fillRect(x - w * 0.46, y, w * 0.42, h); c.fillRect(x + w + w * 0.04, y, w * 0.42, h); c.fillStyle = 'rgba(0,0,0,0.22)'; for (let k = 1; k < 7; k++) { c.fillRect(x - w * 0.46, y + k * h / 7, w * 0.42, 2); c.fillRect(x + w + w * 0.04, y + k * h / 7, w * 0.42, 2); } }
      c.fillStyle = '#fbf6ea'; c.fillRect(x - 5, y - 5, w + 10, h + 10); c.fillStyle = '#27333f'; c.fillRect(x, y, w, h);
      if (arch) { c.fillStyle = '#fbf6ea'; c.beginPath(); c.arc(x + w / 2, y, w / 2 + 5, Math.PI, 0); c.fill(); c.fillStyle = '#27333f'; c.beginPath(); c.arc(x + w / 2, y, w / 2, Math.PI, 0); c.fill(); }
      c.fillStyle = 'rgba(150,190,220,0.42)'; c.fillRect(x, y, w * 0.5, h * 0.5); c.fillStyle = '#fbf6ea'; c.fillRect(x + w / 2 - 2, y, 4, h); c.fillRect(x, y + h * 0.46, w, 4); c.fillStyle = '#b9ad98'; c.fillRect(x - 10, y + h + 5, w + 20, 7);
      if (box) { c.fillStyle = '#5a3d28'; c.fillRect(x - 8, y + h + 2, w + 16, 14); for (let k = 0; k < 9; k++) { c.fillStyle = k % 3 ? '#4f8a3c' : ['#d8453a', '#f2c23c', '#e884a6'][k % 2 + (k > 5 ? 1 : 0)]; c.beginPath(); c.arc(x - 4 + k * (w + 8) / 8, y + h + 1 - (k % 2) * 4, 7, 0, 7); c.fill(); } } };
    const door = (x, w, h, colr, arch) => { const y = S - h; c.fillStyle = '#b9ad98'; c.fillRect(x - 9, y - 9, w + 18, h + 9); if (arch) { c.beginPath(); c.arc(x + w / 2, y, w / 2 + 9, Math.PI, 0); c.fill(); }
      c.fillStyle = colr; c.fillRect(x, y, w, h); if (arch) { c.beginPath(); c.arc(x + w / 2, y, w / 2, Math.PI, 0); c.fill(); } c.fillStyle = 'rgba(0,0,0,0.25)'; for (let k = 1; k < Math.round(w / 14); k++) c.fillRect(x + k * 14, y - (arch ? w / 2 : 0), 2, h + (arch ? w / 2 : 0)); c.fillStyle = '#1e1a18'; c.fillRect(x + w * 0.5 - 2, y - (arch ? w / 2 : 0), 3, h + (arch ? w / 2 : 0)); c.fillStyle = '#d9b85a'; c.fillRect(x + w * 0.58, y + h * 0.5, 6, 6); c.fillStyle = '#a79c88'; c.fillRect(x - 16, S - 8, w + 32, 8); };
    const SH = ['#5f8a5a', '#4d6f96', '#a0463a', '#6b7f4a'];
    // row 0, plaster: blank, a shuttered window, a door, a window with a flower box
    cell(0, 0, sd => plaster(sd)); cell(1, 0, sd => { plaster(sd); win(88, 60, 80, 118, SH[0]); }); cell(2, 0, sd => { plaster(sd); door(84, 88, 176, '#6b4a30'); c.fillStyle = '#4a3426'; c.fillRect(70, 52, 116, 12); }); cell(3, 0, sd => { plaster(sd); win(88, 56, 80, 112, SH[1], true); });
    // row 1, half-timber: braces, a window, a cross, two small windows
    cell(0, 1, sd => { plaster(sd); frame(); beam(121, 0, 14, S); diag(20, S - 20, 115, 22); diag(S - 20, S - 20, 141, 22); }); cell(1, 1, sd => { plaster(sd); frame(); beam(60, 0, 12, S); beam(184, 0, 12, S); win(88, 62, 80, 108, null); beam(72, 190, 112, 10); });
    cell(2, 1, sd => { plaster(sd); frame(); diag(16, 20, S - 16, S - 20); diag(S - 16, 20, 16, S - 20); }); cell(3, 1, sd => { plaster(sd); frame(); beam(121, 0, 14, S); win(40, 70, 56, 92, null); win(160, 70, 56, 92, null, true); });
    // row 2, stone: blank, a small window, a great arched door, a lancet
    cell(0, 2, sd => stone(sd)); cell(1, 2, sd => { stone(sd); win(96, 80, 64, 96, null); }); cell(2, 2, sd => { stone(sd); door(64, 128, 120, '#5a3d28', true); }); cell(3, 2, sd => { stone(sd); win(104, 86, 48, 130, null, false, true); });
    // row 3, gables (the triangle inside the square) and the tower's clock
    cell(0, 3, sd => { plaster(sd); win(108, 150, 40, 54, null); }); cell(1, 3, sd => { plaster(sd); beam(0, S - 16, S, 16); beam(121, 0, 14, S); diag(0, S, 128, 0); diag(S, S, 128, 0); beam(58, 150, 140, 12); win(108, 172, 40, 50, null); });
    cell(2, 3, sd => { stone(sd); c.fillStyle = '#27333f'; c.beginPath(); c.arc(128, 170, 22, 0, 7); c.fill(); c.strokeStyle = '#e9e2d2'; c.lineWidth = 6; c.stroke(); });
    cell(3, 3, sd => { stone(sd); c.fillStyle = '#f6f1e2'; c.beginPath(); c.arc(128, 128, 84, 0, 7); c.fill(); c.strokeStyle = '#3a3026'; c.lineWidth = 9; c.stroke(); c.fillStyle = '#3a3026'; for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; c.fillRect(128 + Math.cos(a) * 66 - 4, 128 + Math.sin(a) * 66 - 4, 8, 8); } c.lineWidth = 8; c.beginPath(); c.moveTo(128, 128); c.lineTo(128, 66); c.moveTo(128, 128); c.lineTo(170, 150); c.stroke(); }); });
  atlas.anisotropy = 2;
  const tiles = tex(256, 256, (c, w, h) => { c.fillStyle = '#7a7068'; c.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let k = -1; k < 9; k++) { const l = 205 + hash(r, k + 5) * 50 | 0, x = k * 32 + (r % 2) * 16; c.fillStyle = `rgb(${l},${l - 8},${l - 14})`; c.beginPath(); c.moveTo(x + 1, h - r * 32 - 31); c.lineTo(x + 31, h - r * 32 - 31); c.lineTo(x + 31, h - r * 32 - 9); c.quadraticCurveTo(x + 16, h - r * 32 + 3, x + 1, h - r * 32 - 9); c.fill(); } });
  tiles.anisotropy = 2;
  const e = 0.004, uvc = (i, j) => { const u0 = i / 4 + e, u1 = (i + 1) / 4 - e, v1 = 1 - j / 4 - e, v0 = 1 - (j + 1) / 4 + e; return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; };
  const W = Geo(), R = Geo(), chimneys = [], hex = h => { C.set(h); return [C.r, C.g, C.b]; };
  const frameOf = (x, z, ry, y) => { const cs = Math.cos(ry), sn = Math.sin(ry); return (lx, ly, lz) => [x + (lx * cs + lz * sn) * SC, y + ly * SC, z + (-lx * sn + lz * cs) * SC]; };
  function wall(T, ax, az, bx, bz, y0, y1, nb, ns, pick, tint) { for (let s = 0; s < ns; s++) for (let b = 0; b < nb; b++) { const f0 = b / nb, f1 = (b + 1) / nb, ya = y0 + (y1 - y0) * s / ns, yb = y0 + (y1 - y0) * (s + 1) / ns, x0 = mix(ax, bx, f0), z0 = mix(az, bz, f0), x1 = mix(ax, bx, f1), z1 = mix(az, bz, f1), ce = pick(b, s);
      W.quad(T(x0, ya, z0), T(x1, ya, z1), T(x1, yb, z1), T(x0, yb, z0), tint, uvc(ce[0], ce[1])); } }
  function cube(T, cx, cz, w, d, y0, y1, ce, tint, nb = 1, ns = 1) { const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, pk = typeof ce === 'function' ? ce : () => ce;
    wall(T, x0, z1, x1, z1, y0, y1, nb, ns, (b, s) => pk(b, s, 0), tint); wall(T, x1, z1, x1, z0, y0, y1, nb, ns, (b, s) => pk(b, s, 1), tint); wall(T, x1, z0, x0, z0, y0, y1, nb, ns, (b, s) => pk(b, s, 2), tint); wall(T, x0, z0, x0, z1, y0, y1, nb, ns, (b, s) => pk(b, s, 3), tint);
    W.quad(T(x0, y1, z1), T(x1, y1, z1), T(x1, y1, z0), T(x0, y1, z0), tint.map(q => q * 0.8), uvc(0, 2)); }
  function gableRoof(T, w, d, h, rh, tint, og = 0.6, oe = 0.75, og1 = og) { const k = rh / (d / 2), ey = h - oe * k, L = Math.hypot(d / 2 + oe, rh + oe * k) / TR, x0 = -w / 2 - og, x1 = w / 2 + og1, lo = tint.map(q => q * 0.8), u0 = x0 / TR, u1 = x1 / TR;
    for (const s of [1, -1]) { const a = T(x0, ey, s * (d / 2 + oe)), b = T(x1, ey, s * (d / 2 + oe)), c2 = T(x1, h + rh, 0), d2 = T(x0, h + rh, 0);
      R.v(a, lo, [u0, 0]); R.v(b, lo, [u1, 0]); R.v(c2, tint, [u1, L]); R.v(a, lo, [u0, 0]); R.v(c2, tint, [u1, L]); R.v(d2, tint, [u0, L]); } }
  function spire(T, cx, cz, r, y0, h, n, tint, rot = Math.PI / 4) { for (let i = 0; i < n; i++) { const a = rot + i / n * 6.283, b = rot + (i + 1) / n * 6.283, lo = tint.map(q => q * 0.82);
      R.v(T(cx + Math.sin(a) * r, y0, cz + Math.cos(a) * r), lo, [0, 0]); R.v(T(cx + Math.sin(b) * r, y0, cz + Math.cos(b) * r), lo, [2 * r * Math.sin(3.1416 / n) / TR, 0]); R.v(T(cx, y0 + h, cz), tint, [r * Math.sin(3.1416 / n) / TR, Math.hypot(h, r) / TR]); } }
  const WALLS = [0xefe6d2, 0xe6d7b8, 0xf4ecd9, 0xd9c9a8, 0xead0a0, 0xe8c9b4, 0xf1ead8], ROOFS = [0xb5553a, 0xa3492f, 0xc0623f, 0x8a5a44, 0xb5553a, 0x6f7785, 0xc46a45], THATCH = 0xbfa568, SLATE = 0x6f7785, STONEW = 0xe2dccd;
  // a house: w along its ridge, d across it, h to the eaves; its front (the door) faces local +z, turned by ry
  function house(x, z, w, d, h, ry, o = {}) { const sd = o.seed != null ? o.seed : Math.round(x * 1.7 + z * 3.3), y = F.ground(x, z) - 1, T = frameOf(x, z, ry, y), style = o.style != null ? o.style : [0, 1, 1, 2, 0, 1][Math.floor(hash(sd, 1) * 6)];
    const ns = o.ns || Math.max(1, Math.round((h - 1) / 3.0)), nf = o.nf || Math.max(2, Math.round(w / 3.3)), nd = Math.max(1, Math.round(d / 3.5)), dr = o.door != null ? o.door : Math.floor(hash(sd, 2) * nf), r0 = style >= 2 ? 2 : 0, r1 = style === 0 ? 0 : style === 3 ? 2 : 1;
    const tint = hex(o.wall != null ? o.wall : style === 3 ? STONEW : WALLS[Math.floor(hash(sd, 3) * WALLS.length)]), rt = hex(o.roof != null ? o.roof : ROOFS[Math.floor(hash(sd, 4) * ROOFS.length)]), st0 = hex(0xd9d2c2);
    const upper = (b, s, f) => { const q = hash(sd + f * 31, b * 7 + s * 13); return r1 === 0 ? [q < 0.2 ? 0 : q < 0.6 ? 1 : 3, 0] : r1 === 2 ? [q < 0.55 ? 0 : 1, 2] : [q < 0.3 ? 0 : q < 0.62 ? 1 : q < 0.8 ? 2 : 3, 1]; };
    const pick = f => (b, s) => s > 0 ? upper(b, s, f) : f === 0 && b === dr ? [2, o.barn ? 2 : r0] : o.barn ? [0, 2] : hash(sd + f * 17, b + 40) < 0.3 ? [0, r0] : [r0 === 2 ? 1 : hash(sd + f, b + 50) < 0.5 ? 1 : 3, r0];
    const x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2, rh = d * (o.pitch || 0.56);
    cube(T, 0, 0, w + 0.3, d + 0.3, 0, 1.05, [0, 2], st0);                                                // the plinth, which shows on a slope
    wall(T, x0, z1, x1, z1, 1, h, nf, ns, pick(0), tint); wall(T, x1, z1, x1, z0, 1, h, nd, ns, pick(1), tint); wall(T, x1, z0, x0, z0, 1, h, nf, ns, pick(2), tint); wall(T, x0, z0, x0, z1, 1, h, nd, ns, pick(3), tint);
    const gc = uvc(style === 0 ? 0 : style === 3 ? 2 : 1, 3), gm = [(gc[0][0] + gc[1][0]) / 2, gc[2][1]];
    W.tri(T(x1, h, z1), T(x1, h, z0), T(x1, h + rh, 0), tint, gc[0], gc[1], gm); W.tri(T(x0, h, z0), T(x0, h, z1), T(x0, h + rh, 0), tint, gc[0], gc[1], gm);
    gableRoof(T, w, d, h, rh, rt);
    if (!o.barn) { const cx = w * 0.27 * (hash(sd, 5) < 0.5 ? 1 : -1), cz = -d * 0.14, top = h + rh + 1.2; cube(T, cx, cz, 1.0, 1.0, h + rh * 0.45, top, [0, 2], hex(0xc9b9a6)); cube(T, cx, cz, 1.3, 1.3, top, top + 0.25, [0, 2], hex(0x8a7a6a)); chimneys.push(T(cx, top + 1, cz)); }
    if (o.wing) { const ww = w * 0.5, wd = d * 0.8, T2 = frameOf(...((p) => [p[0], p[2]])(T(w * 0.2, 0, d / 2 + ww / 2 - 0.5)), ry + Math.PI / 2, y), wh = h - 0.4, wr = wd * 0.56;    // a wing out of the front: an L
      wall(T2, -ww / 2, wd / 2, ww / 2, wd / 2, 1, wh, 2, ns, pick(5), tint); wall(T2, ww / 2, -wd / 2, -ww / 2, -wd / 2, 1, wh, 2, ns, pick(6), tint); wall(T2, -ww / 2, -wd / 2, -ww / 2, wd / 2, 1, wh, Math.max(1, Math.round(wd / 3.5)), ns, pick(7), tint);
      W.tri(T2(-ww / 2, wh, -wd / 2), T2(-ww / 2, wh, wd / 2), T2(-ww / 2, wh + wr, 0), tint, gc[0], gc[1], gm); gableRoof(T2, ww, wd, wh, wr, rt, 0.6, 0.75, d * 0.5); }
    return T; }
  function church(x, z) { const y = F.ground(x, z) - 1, T = frameOf(x, z, 0, y), st0 = hex(0xe6e0d0), sl = hex(SLATE);
    const nave = (cz, len, wd, h, pitch, nb) => { const Tn = frameOf(x, z + cz, Math.PI / 2, y), x0 = -len / 2, x1 = len / 2, z0 = -wd / 2, z1 = wd / 2, rh = wd * pitch, gc = uvc(2, 3), gm = [(gc[0][0] + gc[1][0]) / 2, gc[2][1]];
      const side = (b, s) => s === 0 ? [0, 2] : [3, 2]; wall(Tn, x0, z1, x1, z1, 0, h, nb, 2, side, st0); wall(Tn, x1, z0, x0, z0, 0, h, nb, 2, side, st0); wall(Tn, x1, z1, x1, z0, 0, h, 2, 2, () => [0, 2], st0); wall(Tn, x0, z0, x0, z1, 0, h, 2, 2, () => [0, 2], st0);
      W.tri(Tn(x1, h, z1), Tn(x1, h, z0), Tn(x1, h + rh, 0), st0, gc[0], gc[1], gm); W.tri(Tn(x0, h, z0), Tn(x0, h, z1), Tn(x0, h + rh, 0), st0, gc[0], gc[1], gm); gableRoof(Tn, len, wd, h, rh, sl, 0.3, 0.6);
      for (let b = 0; b <= nb; b++) for (const s of [-1, 1]) { const bx = x0 + (x1 - x0) * b / nb; cube(Tn, bx, s * (wd / 2 + 0.7), 1.0, 1.4, 0, h * 0.72, [0, 2], st0.map(q => q * 0.94)); R.quad(Tn(bx - 0.5, h * 0.72, s * (wd / 2 + 1.4)), Tn(bx + 0.5, h * 0.72, s * (wd / 2 + 1.4)), Tn(bx + 0.5, h * 0.9, s * wd / 2), Tn(bx - 0.5, h * 0.9, s * wd / 2), sl, [[0, 0], [0.4, 0], [0.4, 0.6], [0, 0.6]]); } };
    nave(-1, 26, 13, 12, 0.72, 5); nave(-18, 10, 9.5, 9, 0.7, 2);                                           // the nave and the chancel behind it
    const tz = 15, th = 29, tw = 8.4; cube(T, 0, tz, tw, tw, 0, th, (b, s, f) => s === 0 ? (f === 0 ? [2, 2] : [0, 2]) : s === 3 ? [3, 3] : s === 4 ? [3, 2] : s === 2 ? [1, 2] : [0, 2], st0, 1, 5);
    cube(T, 0, tz, tw + 0.7, tw + 0.7, th, th + 0.9, [0, 2], st0.map(q => q * 0.9), 2, 1);                // the parapet
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cube(T, sx * tw / 2, tz + sz * tw / 2, 1.1, 1.1, th, th + 2.4, [0, 2], st0); spire(T, sx * tw / 2, tz + sz * tw / 2, 0.85, th + 2.4, 2.6, 4, sl); }
    spire(T, 0, tz, 4.4, th + 0.9, 23, 8, sl, Math.PI / 8);
    for (const [ax, az, bx, bz] of [[-20, 30, 20, 30], [20, 30, 20, -28], [20, -28, -20, -28], [-20, -28, -20, 30]]) { const n = Math.round(Math.hypot(bx - ax, bz - az) / 4); for (let i = 0; i < n; i++) { if (az === 30 && bz === 30 && i === Math.floor(n / 2)) continue;       // the churchyard wall, a gap at the gate
        const f0 = i / n, f1 = (i + 1) / n, p = [mix(ax, bx, f0), mix(az, bz, f0)], q = [mix(ax, bx, f1), mix(az, bz, f1)], g0 = F.ground(x + p[0], z + p[1]), g1 = F.ground(x + q[0], z + q[1]), u = uvc(0, 2);
        W.quad([x + p[0], g0 - 0.4, z + p[1]], [x + q[0], g1 - 0.4, z + q[1]], [x + q[0], g1 + 1.5, z + q[1]], [x + p[0], g0 + 1.5, z + p[1]], st0.map(v => v * 0.9), [u[0], u[1], [u[1][0], 0.37], [u[0][0], 0.37]]); } }
    return { top: [x, y + th + 0.9 + 23, z + tz] }; }
  function windmill(x, z, par, boxes) { const y = F.ground(x, z) - 1, n = 12, H = 25, r0 = 8, r1 = 5, wash = hex(0xf1ebde), T = frameOf(x, z, 0, y), ring = (k, s) => { const a = k / n * 6.283 + 0.26, r = mix(r0, r1, s / 3); return [Math.sin(a) * r, 1 + (H - 1) * s / 3, Math.cos(a) * r]; };
    for (let k = 0; k < n; k++) { const a = ring(k, 0), b = ring(k + 1, 0); W.quad(T(a[0] * 1.03, 0, a[2] * 1.03), T(b[0] * 1.03, 0, b[2] * 1.03), T(b[0] * 1.03, 1, b[2] * 1.03), T(a[0] * 1.03, 1, a[2] * 1.03), hex(0xd9d2c2), uvc(0, 2));
      for (let s = 0; s < 3; s++) { const p = ring(k, s), q = ring(k + 1, s), p2 = ring(k, s + 1), q2 = ring(k + 1, s + 1), ce = s === 0 ? (k === 0 ? [2, 0] : k % 4 === 2 ? [1, 0] : [0, 0]) : (k + s) % 3 === 0 ? [1, 0] : [0, 0]; W.quad(T(...p), T(...q), T(...q2), T(...p2), wash, uvc(ce[0], ce[1])); } }
    boxes(x, y, z, H); }
  // a farm: a house, a stone barn and a yard wall
  function farm(x, z, ry, sd) { house(x, z, 12, 8, 7, ry, { seed: sd, style: sd % 2 ? 2 : 0, roof: sd % 3 ? undefined : THATCH }); const cs = Math.cos(ry), sn = Math.sin(ry), bx = x + 15 * cs + 13 * sn, bz = z - 15 * sn + 13 * cs;
    house(bx, bz, 16, 9, 6.5, ry + Math.PI / 2, { seed: sd + 9, style: 3, barn: true, nf: 3, door: 1, ns: 1, roof: sd % 2 ? THATCH : 0x8a5a44, pitch: 0.62 }); return [[x - 14 * cs + 12 * sn, z + 14 * sn + 12 * cs], [bx + 12 * sn, bz + 12 * cs]]; }
  // a lane laid on the ground through the points
  const lanes = [];
  function road(par, pts, w = 4.2) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal'), n = Math.ceil(c.getLength() / 5), G = Geo(), col = [0.80, 0.72, 0.54], ed = [0.62, 0.60, 0.42]; let prev = null;
    for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), t = c.getTangentAt(i / n), nx = -t.z, nz = t.x, far = p.z < -462 || Math.abs(p.x) > 372, lift = far ? 1.7 : 0.32, fade = smooth(0, 0.06, Math.min(i, n - i) / n);
      const L = [p.x + nx * w / 2, 0, p.z + nz * w / 2], Rr = [p.x - nx * w / 2, 0, p.z - nz * w / 2]; L[1] = Math.max(F.ground(L[0], L[2]), F.VALLEY - 1.2) + lift; Rr[1] = Math.max(F.ground(Rr[0], Rr[2]), F.VALLEY - 1.2) + lift; lanes.push([p.x, p.z]);
      const cc = mix3(ed, col, 0.5 + 0.5 * hash(i, 261)); if (prev) { G.quad(prev.L, L, Rr, prev.R, cc); } prev = { L, R: Rr }; }
    const m = new THREE.Mesh(G.geo(), shade(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide }))); m.receiveShadow = true; m.userData.keep = true; par.add(m); }
  const nearLane = (x, z, r) => lanes.some(p => Math.hypot(p[0] - x, p[1] - z) < r);
  function buildings(par) {
    const wm = new THREE.Mesh(W.geo(), shade(new THREE.MeshLambertMaterial({ map: atlas, vertexColors: true, side: THREE.DoubleSide }))), rm = new THREE.Mesh(R.geo(), shade(new THREE.MeshLambertMaterial({ map: tiles, vertexColors: true, side: THREE.DoubleSide })));
    for (const m of [wm, rm]) { m.castShadow = m.receiveShadow = true; m.userData.keep = true; par.add(m); } return (W.P.length + R.P.length) / 9; }

  return { mountains, sky, plant, trees, house, church, windmill, farm, road, nearLane, buildings, chimneys, Geo, hex };
}
