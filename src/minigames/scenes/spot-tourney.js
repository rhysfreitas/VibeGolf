// Spot Claim, the Tournament Grounds: a level tournament field in a bowl of meadow on a bright day (global THREE).
// From grey-box book 2 (tools/minigames/spot-claim/, approved 16 December 2026, with Rhys's note to add visual layering:
// "the background in the tournament grounds ... will need a lot added"). Nine sawdust forecourts, each with a small
// pavilion in its middle; each player hits from a timber tower on one side of the rail. So that every tee has
// something to look at, a landmark stands behind each side: the castle (north), the village with its church and
// windmill (east), the royal camp below the abbey (south) and the lake under the watchtower (west).
//   const w = createSpotTourney(container)      (the same surface as the other Spot Claim scenes)

import { createSpotStage, tex, rng, hash, BY, CZ, BW, corner, face, clear, hexOf } from './spot-stage.js';
import { MID, SEAT_POS, spotAt, ORDER } from '../spot-logic.js';

const anim = {};
const PCOL = [0x2f78c8, 0xe2a62b, 0xc8372d, 0x3f9458], CANVAS = 0xe9e2d0;
const ST = 0xb9b2a2, ST2 = 0xa59d8c, RF = 0x7c4a3a, TIMBER = 0x6b4a34, DARK = 0x4f3626;

export function createSpotTourney(container) {
  const sp = createSpotStage(container, { fog: [0xcfe0ea, 1300, 6000], far: 14000 });
  const { h } = sp, { L, P, B, add, box, sph, cyl, flag } = h, rnd = rng(23), rr = (a, b) => a + (b - a) * rnd();
  const stat = sp.group();

  /* ---------- the land ---------- */
  const R0 = 330;                                                    // the level meadow's radius
  const KNOLLS = [[0, CZ - 620, 300, 46], [640, CZ + 60, 170, 34], [-80, CZ + 760, 330, 60], [-700, CZ - 520, 220, 70], [520, CZ - 640, 260, 30], [-560, CZ + 520, 260, 34]];
  const LAKE = { x: -640, z: CZ + 40, rx: 250, rz: 330 };
  const lakeD = (x, z) => Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
  function tg0(x, z) {
    const r = Math.hypot(x, z - CZ); let y = BY + Math.max(0, r - R0) * 0.07 + Math.max(0, r - 1100) * 0.1;
    if (r > 700) { const k = Math.min(1, (r - 700) / 500); y += k * (55 * Math.sin(x * 0.0031 + 1) * Math.sin(z * 0.0027 + 2) + 28 * Math.sin(x * 0.0071) * Math.sin(z * 0.0063 + 1)); }
    for (const [kx, kz, kr, kh] of KNOLLS) { const d = Math.hypot(x - kx, z - kz) / kr; if (d < 1) y += kh * (1 - d * d) * (1 - d * d); }
    if (r > R0) y += 4 * Math.sin(x * 0.011) * Math.sin(z * 0.009) * Math.min(1, (r - R0) / 120);
    const ld = lakeD(x, z); if (ld < 1.25) y = Math.min(y, BY - 0.4 - 7 * Math.max(0, 1 - ld)) + Math.max(0, ld - 1) * 0;
    return y;
  }
  // a level pad under each big building, blended out into the hill, so nothing stands over a falling slope
  const PADS = [[0, CZ - 620, 240, 420], [-80, CZ + 780, 110, 230], [650, CZ + 40, 60, 130], [-700, CZ - 520, 50, 120]].map(p => [...p, tg0(p[0], p[1])]);
  function tg(x, z) { let y = tg0(x, z); for (const [px, pz, r0, r1, py] of PADS) { const d = Math.hypot(x - px, z - pz); if (d < r1) { const t = Math.max(0, (d - r0) / (r1 - r0)), k = t * t * (3 - 2 * t); y = py + (y - py) * k; } } return y; }
  const roadD = (x, z) => { const ax = Math.abs(x), az = Math.abs(z - CZ); let d = 1e9; if (az < 700 && ax > 60) d = Math.min(d, Math.abs(az - 0) + 0 * ax); if (ax < 700 && az > 60) d = Math.min(d, ax); const r = Math.hypot(x, z - CZ); if (r < BW / 2 + 30) d = 1e9; return Math.min(d, Math.abs(r - (BW / 2 + 44))); };
  const FIELDS = [[0.80, 0.74, 0.42], [0.47, 0.63, 0.30], [0.60, 0.72, 0.36], [0.62, 0.50, 0.30], [0.40, 0.58, 0.28], [0.86, 0.80, 0.50]];
  function landCol(x, z, y) {
    const n = hash(Math.floor(x / 9), Math.floor(z / 9)), r = Math.hypot(x, z - CZ); let c = [0.36 + 0.05 * n, 0.56 + 0.06 * n, 0.26 + 0.03 * n];
    if (r < R0) { const st = (Math.floor((x + z) / 14) % 2) * 0.03; c = [0.40 + st, 0.60 + st, 0.28]; }
    if (r > 520 && r < 1500) { const a = 0.5, u = x * Math.cos(a) + z * Math.sin(a), v = -x * Math.sin(a) + z * Math.cos(a), i = Math.floor(u / 90), j = Math.floor(v / 70), k = Math.floor(hash(i, j) * 9);
      if (k < FIELDS.length) { c = FIELDS[k].slice(); const st = (Math.floor((k % 2 ? u : v) / 6) % 2) * 0.04; c = c.map(q => q - st); const e = Math.min(u / 90 - i, 1 - (u / 90 - i)) * 90, e2 = Math.min(v / 70 - j, 1 - (v / 70 - j)) * 70; if (Math.min(e, e2) < 3) c = [0.22, 0.38, 0.18]; } }
    if (roadD(x, z) < 5 && r < 720) c = [0.72, 0.64, 0.46];
    const ld = lakeD(x, z); if (ld < 1.12) c = ld < 1 ? [0.55, 0.52, 0.40] : [0.74, 0.70, 0.52];
    if (r > 1300) c = c.map((q, i) => q * 0.8 + [0.36, 0.48, 0.42][i] * 0.2);
    return c.map(q => q * 0.84);
  }
  sp.sheet(1500, 1500, 150, 150, 0, CZ, (x, z) => tg(x, z) - 0.25, landCol);
  for (const [cx, cz] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) sp.sheet(1500, 1500, 30, 30, cx * 1500, CZ + cz * 1500, (x, z) => tg(x, z) - 0.25, landCol);
  // sky, clouds, the far hills and mountains all round
  sp.dome([[0, '#2f6fc0'], [0.45, '#6ea6dc'], [0.82, '#bcd8ee'], [1, '#e6eef2']], 6200, BY - 300);
  { const cm = new THREE.MeshLambertMaterial({ color: 0xffffff, fog: false, emissive: 0x8899aa, emissiveIntensity: 0.55 }); const puffs = [];
    for (let k = 0; k < 26; k++) { const a = k / 26 * 6.283 + rr(0, 0.2), r = 2300 + rr(0, 1200), cx = Math.cos(a) * r, cz = CZ + Math.sin(a) * r, cy = 420 + rr(0, 520), s = 80 + rr(0, 90); for (let j = 0; j < 6; j++) puffs.push([cx + (j - 2.5) * s * 0.7 * Math.sin(a) + rr(0, 30), cy + rr(0, s * 0.25), cz - (j - 2.5) * s * 0.7 * Math.cos(a), s * (0.5 + rr(0, 0.6))]); }
    sp.inst(new THREE.SphereGeometry(1, 12, 8), cm, puffs.length, (i, d) => { const p = puffs[i]; d.position.set(p[0], p[1], p[2]); d.scale.set(p[3] * 1.3, p[3] * 0.5, p[3] * 0.9); }, { cast: false, recv: false });
    const mts = []; for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283, r = 3000 + rr(0, 700); mts.push([Math.cos(a) * r, CZ + Math.sin(a) * r, 420 + rr(0, 420), 480 + rr(0, 300), rr(0, 3)]); }
    sp.inst(new THREE.ConeGeometry(1, 1, 7), L(0x8a9bb0), mts.length, (i, d) => { const m = mts[i]; d.position.set(m[0], m[2] / 2 + BY + 40, m[1]); d.scale.set(m[3], m[2], m[3]); d.rotation.y = m[4]; }, { cast: false, recv: false });
    sp.inst(new THREE.ConeGeometry(1, 1, 7), L(0xf2f5f8), mts.length, (i, d) => { const m = mts[i]; d.position.set(m[0], m[2] * 0.86 + BY + 40.5, m[1]); d.scale.set(m[3] * 0.3, m[2] * 0.3, m[3] * 0.3); d.rotation.y = m[4]; }, { cast: false, recv: false });
  }
  // the lake
  { const g = new THREE.CircleGeometry(1, 48); g.rotateX(-Math.PI / 2); const m = add(g, new THREE.MeshPhongMaterial({ color: 0x5b93b8, shininess: 90, specular: 0x99aabb, transparent: true, opacity: 0.9 }), LAKE.x, BY - 1.1, LAKE.z, false); m.scale.set(LAKE.rx * 1.04, 1, LAKE.rz * 1.04); m.userData.keep = true; }

  /* ---------- trees: round broadleaves and dark firs, clear of the field, the tees, the camp and the village ---------- */
  { const occupied = (x, z) => Math.hypot(x, z - CZ) < R0 - 10 || lakeD(x, z) < 1.2 || (Math.abs(x) < 240 && z < CZ - 420 && z > CZ - 800) || (x > 420 && x < 900 && Math.abs(z - CZ) < 320) || (Math.abs(x + 20) < 330 && z > CZ + 380 && z < CZ + 720) || roadD(x, z) < 12;
    const T = []; let guard = 0; while (T.length < 620 && guard++ < 9000) { const a = rr(0, 6.283), r = 300 + Math.pow(rnd(), 0.7) * 1700, x = Math.cos(a) * r, z = CZ + Math.sin(a) * r; if (occupied(x, z)) continue; const j = Math.floor(hash(Math.floor(x / 150), Math.floor(z / 150)) * 3); if (j === 0 && r > 520 && rnd() < 0.8) continue; T.push([x, z, rr(20, 40), rnd() < (r > 900 ? 0.6 : 0.25) ? 1 : 0, rnd()]); }
    const broad = T.filter(t => !t[3]), fir = T.filter(t => t[3]);
    sp.inst(new THREE.CylinderGeometry(0.6, 1, 1, 6), L(DARK), T.length, (i, d) => { const t = T[i]; d.position.set(t[0], tg(t[0], t[1]) + t[2] * 0.16, t[1]); d.scale.set(t[2] * 0.06, t[2] * 0.34, t[2] * 0.06); }, { recv: false });
    const BG = new THREE.IcosahedronGeometry(1, 1); { const p = BG.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.16 * Math.sin(p.getX(i) * 7 + p.getY(i) * 5) + 0.1 * Math.sin(p.getZ(i) * 9); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } BG.computeVertexNormals(); }
    sp.inst(BG, new THREE.MeshLambertMaterial({ color: 0xffffff }), broad.length, (i, d) => { const t = broad[i]; d.position.set(t[0], tg(t[0], t[1]) + t[2] * 0.62, t[1]); d.scale.set(t[2] * 0.42, t[2] * 0.46, t[2] * 0.42); d.rotation.y = t[4] * 6; }, { recv: false, colors: i => [0x4f7a3f, 0x5c8748, 0x466f3a, 0x6a9450, 0x587f3c][i % 5] });
    sp.inst(new THREE.ConeGeometry(1, 1, 8), new THREE.MeshLambertMaterial({ color: 0xffffff }), fir.length, (i, d) => { const t = fir[i]; d.position.set(t[0], tg(t[0], t[1]) + t[2] * 0.68, t[1]); d.scale.set(t[2] * 0.26, t[2] * 1.0, t[2] * 0.26); }, { recv: false, colors: i => [0x2f5a3a, 0x386644, 0x2a5033][i % 3] }); }

  /* ---------- the field: mown turf, the rail, nine forecourts with a pavilion each ---------- */
  sp.use(stat);
  { const t = tex(512, 512, (c, w) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#74a04a' : '#7cab52'; c.fillRect(i * 64, 0, 64, w); } for (let k = 0; k < 2500; k++) { c.fillStyle = `rgba(${40 + Math.random() * 40},${90 + Math.random() * 50},30,0.18)`; c.fillRect(Math.random() * w, Math.random() * w, 2, 3); } c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 6; c.strokeRect(10, 10, w - 20, w - 20); }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    const g = new THREE.PlaneGeometry(BW + 30, BW + 30); g.rotateX(-Math.PI / 2); const m = add(g, new THREE.MeshLambertMaterial({ map: t }), 0, BY + 0.02, CZ, false); m.receiveShadow = true; m.userData.keep = true; }
  const railM = L(0xf1ead8);
  const rail = (x1, z1, x2, z2, m = railM, hh = 1.5) => { const n = Math.max(1, Math.round(Math.hypot(x2 - x1, z2 - z1) / 9)); for (let i = 0; i <= n; i++) { const x = x1 + (x2 - x1) * i / n, z = z1 + (z2 - z1) * i / n; box(0.5, hh, 0.5, m, x, tg(x, z) + hh / 2, z); } for (const yy of [hh - 0.2, hh * 0.5]) box(Math.abs(x2 - x1) || 0.3, 0.26, Math.abs(z2 - z1) || 0.3, m, (x1 + x2) / 2, tg((x1 + x2) / 2, (z1 + z2) / 2) + yy, (z1 + z2) / 2); };
  { const a = BW / 2 + 15; for (const s of [-1, 1]) { rail(-a, CZ + s * a, -14, CZ + s * a); rail(14, CZ + s * a, a, CZ + s * a); rail(s * a, CZ - a, s * a, CZ - 14); rail(s * a, CZ + 14, s * a, CZ + a); } }
  // pavilion cloth: plain canvas, and one a player
  const stripe = (c, s) => { const t = tex(256, 64, (k, w, hh) => { for (let i = 0; i < 12; i++) { k.fillStyle = i % 2 ? s : hexOf(c); k.fillRect(i * w / 12, 0, w / 12 + 1, hh); } k.fillStyle = 'rgba(0,0,0,0.12)'; k.fillRect(0, hh - 8, w, 8); }); return new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }); };
  const clothPlain = stripe(CANVAS, '#cfc6b2'), cloth = PCOL.map(c => stripe(c, '#f4efe6')), sand = L(0xd9c9a0), sandIn = L(0xe7dab8), sandOn = PCOL.map(c => L(c)), sandInOn = PCOL.map(c => L(new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.5).getHex())), bannerM = PCOL.map(c => L(c, { side: THREE.DoubleSide })), gold = P(0xe9c84a, 90);
  const live = sp.group(true), spots = [], PR = 2.5;
  for (let i = 0; i < 9; i++) { const s = spotAt(i), g = new THREE.Group(); g.position.set(s.x, BY, s.z); live.add(g);
    const mk = (geo, m, y) => { const o = new THREE.Mesh(geo, m); o.position.y = y; o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
    const outer = mk(new THREE.BoxGeometry(1, 0.16, 1), sand, 0.1), inner = mk(new THREE.BoxGeometry(1, 0.2, 1), sandIn, 0.12); outer.castShadow = inner.castShadow = false;
    const wall = mk(new THREE.CylinderGeometry(PR, PR, PR * 0.8, 20, 1, true), clothPlain, PR * 0.4 + 0.2), roof = mk(new THREE.ConeGeometry(PR + 0.6, PR * 1.05, 20, 1, true), clothPlain, PR * 1.32 + 0.2);
    mk(new THREE.BoxGeometry(1.5, 1.7, 0.12), L(0x3a2c20), 0.95).position.z = PR - 0.02;
    const pole = mk(new THREE.CylinderGeometry(0.12, 0.14, 1, 8), L(DARK), 0), knob = mk(new THREE.SphereGeometry(0.32, 10, 8), gold, 0);
    const ban = new THREE.Group(); g.add(ban); const b1 = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 5.6, 4, 6), bannerM[0]); b1.position.set(1.15, 0, 0); b1.castShadow = true; ban.add(b1); const b2 = b1.clone(); b2.rotation.y = Math.PI / 2; b2.position.set(0, 0, 1.15); ban.add(b2);
    const pegs = []; for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = mk(new THREE.CylinderGeometry(0.14, 0.14, 2.4, 6), L(DARK), 1.2); const f = mk(new THREE.BoxGeometry(1.2, 0.75, 0.06), L(0xf4efe6), 2.1); pegs.push([p, f, dx, dz]); }
    spots.push({ g, outer, inner, wall, roof, pole, knob, ban, b1, b2, pegs, own: -2, t: 1, up: 0 }); }

  /* ---------- the tees: braced timber towers in each player's colour ---------- */
  const TH = -BY;
  sp.tees((k, g) => { const c = PCOL[ORDER.indexOf(k)], tm = L(TIMBER), dk = L(DARK);
    const b = (w, hh, d, m, x, y, z, rz = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), typeof m === 'number' ? L(m) : m); o.position.set(x, y, z); o.rotation.z = rz; o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
    for (let i = 0; i < 8; i++) b(2.7, 0.3, 11, i % 2 ? 0x7a5236 : 0x84593b, -9.45 + i * 2.7, -0.15, 5);
    for (const [x, z] of [[-10, 0.2], [10, 0.2], [-10, 9.8], [10, 9.8]]) b(1.1, TH + 1, 1.1, dk, x, -TH / 2 - 0.5, z);
    for (let lv = 0; lv < Math.floor(TH / 8); lv++) { const y = -4.5 - lv * 8; for (const z of [0.2, 9.8]) { b(20, 0.6, 0.6, dk, 0, y - 4, z); b(21.6, 0.5, 0.5, tm, 0, y, z, (lv % 2 ? 1 : -1) * 0.38); } for (const x of [-10, 10]) { const o = b(0.5, 0.5, 12.6, tm, x, y, 5); o.rotation.x = (lv % 2 ? 1 : -1) * 0.7; b(0.6, 0.6, 9.6, dk, x, y - 4, 5); } }
    // the stair up the back, the rails, the flags and the bunting
    for (let s = 0; s < 14; s++) b(3, 0.25, 1.1, tm, 7.5, -TH + (s + 1) * TH / 14, 11 + (13 - s) * 1.15);
    for (const x of [-10.6, 10.6]) { b(0.5, 1.2, 10.4, dk, x, 0.6, 5.2); b(0.4, 10, 0.4, dk, x, 5, 0.2); const f = b(3.2, 2.1, 0.12, c, x + (x < 0 ? -1.75 : 1.75), 8.9, 0.2); f.userData.flag = 1; }
    b(22, 1.2, 0.5, dk, 0, 0.6, 10.2);
    for (let i = 0; i < 8; i++) b(2.75, 1.9, 0.12, i % 2 ? 0xf4efe6 : c, -9.6 + i * 2.75, -1.25, -0.45); b(22, 0.5, 0.5, dk, 0, -0.3, -0.4);
    for (let i = 0; i < 6; i++) b(1.9, 4.6, 0.1, i % 2 ? c : 0xf4efe6, -10.7, -3.4 - i * 0.2, 1.4 + i * 1.6).rotation.y = Math.PI / 2;
    sp.mat(g); });

  /* ---------- the crowd's stands, one in each corner, facing the field ---------- */
  sp.use(stat);
  const crowd = [];
  function stand(x, z, len, c) { const g = new THREE.Group(), y0 = tg(x, z); g.position.set(x, y0, z); g.rotation.y = face(x, z); stat.add(g); sp.use(g);
    for (let t = 0; t < 7; t++) box(len, 1.6 + t * 1.6, 3, 0xa98c64, 0, (1.6 + t * 1.6) / 2 + 1, -t * 3); box(len, 1, 22, TIMBER, 0, 0.5, -9);
    for (let i = 0; i <= len / 11; i++) for (const pz of [1.5, -19.5]) box(0.5, pz > 0 ? 12.5 : 18, 0.5, DARK, -len / 2 + i * 11, (pz > 0 ? 12.5 : 18) / 2, pz);
    const rf = box(len + 3, 0.4, 23.5, c, 0, 15.4, -9); rf.rotation.x = 0.24; for (let i = 0; i < len / 5.5; i++) box(2.75, 1.4, 0.15, i % 2 ? 0xf4efe6 : c, -len / 2 + 1.4 + i * 5.5, 11.6, 1.6);
    for (let i = 0; i < len / 5.5; i++) box(2.75, 1.6, 0.15, i % 2 ? c : 0xf4efe6, -len / 2 + 1.4 + i * 5.5, 0.9, 1.7);
    for (const sx of [-1, 1]) { box(0.3, 10, 0.3, DARK, sx * (len / 2 + 1), 22, -9); const f = box(4, 2.4, 0.1, c, sx * (len / 2 + 1) + 2.1, 25.8, -9); f.userData.flag = 1; }
    const cy = Math.cos(g.rotation.y), sy = Math.sin(g.rotation.y);
    for (let t = 0; t < 7; t++) for (let k = 0; k < len / 2.2; k++) { if (rnd() < 0.18) continue; const lx = -len / 2 + 1.2 + k * 2.2, lz = -t * 3; crowd.push([x + lx * cy + lz * sy, y0 + 2.6 + t * 1.6 + 0.9, z - lx * sy + lz * cy, rnd()]); }
    sp.use(stat); }
  { const cs = [0xb3261e, 0x2f6fb5, 0xe0a92a, 0x3f8f55]; let i = 0; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const [x, z] = corner(sx, sz, 118); stand(x, z, 92, cs[i++]); } }
  sp.inst(new THREE.BoxGeometry(1.1, 1.5, 0.9), new THREE.MeshLambertMaterial({ color: 0xffffff }), crowd.length, (i, d) => { const c = crowd[i]; d.position.set(c[0], c[1], c[2]); }, { cast: false, colors: i => [0x8a4fa3, 0xc8372d, 0x2f6fb5, 0xe0a92a, 0x3f8f55, 0xd9cdbd, 0x7a5236, 0x9aa0a6][Math.floor(crowd[i][3] * 8)] });
  sp.inst(new THREE.SphereGeometry(0.45, 8, 6), L(0xe8c6a0), crowd.length, (i, d) => { const c = crowd[i]; d.position.set(c[0], c[1] + 1.15, c[2]); }, { cast: false });

  /* ---------- round the rail: banner poles, heralds, camp tents, the tilt, the butts, stalls, carts, hay ---------- */
  const flags = [];
  const pole = (x, z, hh, c, big = false) => { const y = tg(x, z); cyl(0.16, 0.22, hh, DARK, x, y + hh / 2, z, 6); const f = box(big ? 3.2 : 1.7, big ? 6.4 : 4.4, 0.1, c, x + (big ? 1.8 : 1), y + hh - (big ? 3.6 : 2.6), z); f.userData.flag = 1; sph(0.3, gold, x, y + hh + 0.2, z, 1, 1, 1, false); };
  for (let i = 0; i < 40; i++) { const t = i / 40 * 4, sd = t | 0, u = (t - sd) * 2 - 1, a = BW / 2 + 22; if (Math.abs(u) < 0.18) continue; const [x, z] = sd === 0 ? [u * a, CZ + a] : sd === 1 ? [a, CZ + u * a] : sd === 2 ? [u * a, CZ - a] : [-a, CZ + u * a]; pole(x, z, 12, PCOL[i % 4]); }
  function tent(x, z, c, r = 4.6, m = null) { if (!clear(x, z, { tee: 30, lane: 26 })) return; const y = tg(x, z), cm = m || L(c, { side: THREE.DoubleSide }); add(new THREE.CylinderGeometry(r, r, r * 0.75, 16, 1, true), cm, x, y + r * 0.375, z); add(new THREE.ConeGeometry(r + 0.7, r, 16, 1, true), cm, x, y + r * 1.25, z); box(r * 0.4, r * 0.55, 0.2, 0x3a2c20, x, y + r * 0.28, z + r - 0.05); cyl(0.12, 0.12, r * 0.9, DARK, x, y + r * 2.1, z, 6); const f = box(r * 0.5, r * 0.3, 0.08, c === CANVAS ? 0xb3261e : c, x + r * 0.28, y + r * 2.4, z); f.userData.flag = 1; }
  for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + 0.07, r = rr(212, 300), x = Math.cos(a) * r, z = CZ + Math.sin(a) * r; let ok = true; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const [dx, dz] = corner(sx, sz, 128); if (Math.hypot(x - dx, z - dz) < 76) ok = false; } if (ok) tent(x, z, [0xc8372d, CANVAS, 0x2f6fb5, CANVAS, 0x3f8f55, 0xe0a92a, CANVAS, 0x8a4fa3][i % 8], rr(3.6, 5.4)); }
  // the tilt (the jousting lane), south-east, with two riders charging
  function horse(x, z, ry, coat, cloth2 = null, rider = null) { const g = new THREE.Group(); g.position.set(x, tg(x, z), z); g.rotation.y = ry; stat.add(g); sp.use(g);
    box(1.1, 1.5, 3.4, coat, 0, 2.2, 0); for (const [dx, dz] of [[-0.4, 1.3], [0.4, 1.3], [-0.4, -1.3], [0.4, -1.3]]) box(0.3, 1.6, 0.3, coat, dx, 0.8, dz); const n = box(0.8, 1.9, 1, coat, 0, 3.3, -1.9); n.rotation.x = 0.6; box(0.7, 0.9, 1.6, coat, 0, 4.1, -2.8); box(0.2, 1.2, 0.3, DARK, 0, 2.4, 1.9).rotation.x = -0.5;
    if (cloth2 != null) { box(1.5, 1.4, 3.7, cloth2, 0, 2.3, 0, false); box(0.9, 1.0, 0.9, cloth2, 0, 3.6, -1.8, false); }
    if (rider != null) { box(0.9, 1.6, 0.7, 0x9aa0a6, 0, 3.9, 0.1); sph(0.45, P(0x9aa0a6, 80), 0, 5.1, 0.1); box(0.12, 0.9, 0.12, rider, 0, 5.9, 0.1); const l = cyl(0.09, 0.11, 7.5, rider, 0.8, 4.3, -2.6, 6); l.rotation.x = Math.PI / 2 - 0.08; box(1.2, 1.4, 0.14, rider, -0.75, 3.9, -0.3); }
    sp.use(stat); }
  { const x0 = 210, z0 = CZ + 236; rail(x0 - 70, z0, x0 + 70, z0, L(0xb3261e), 1.3); horse(x0 - 52, z0 + 2.4, -Math.PI / 2, 0x6b4a34, 0xc8372d, 0xc8372d); horse(x0 + 50, z0 - 2.4, Math.PI / 2, 0x2e2a26, 0x2f6fb5, 0x2f6fb5); for (const sx of [-1, 1]) pole(x0 + sx * 78, z0, 14, sx < 0 ? 0xc8372d : 0x2f6fb5, true); }
  // archery butts and archers, north-west
  { const x0 = -236, z0 = CZ - 236; for (let k = 0; k < 4; k++) { const x = x0 + k * 9 - 13, z = z0 - k * 9 + 13, y = tg(x, z); const t = cyl(2.2, 2.2, 0.8, 0xe2c27a, x, y + 2.4, z, 20); t.rotation.x = Math.PI / 2; t.rotation.z = Math.PI / 4; for (const [r, c] of [[1.7, 0xf4efe6], [1.2, 0x2f6fb5], [0.6, 0xc8372d]]) { const q = cyl(r, r, 0.86, c, x, y + 2.4, z, 20); q.rotation.x = Math.PI / 2; q.rotation.z = Math.PI / 4; } box(0.3, 2.6, 0.3, DARK, x - 1, y + 1.3, z - 1); box(0.3, 2.6, 0.3, DARK, x + 1, y + 1.3, z + 1); } }
  // market stalls, carts, barrels, hay, a paddock of horses
  function stall(x, z, c) { if (!clear(x, z, { tee: 30, lane: 26 })) return; const g = new THREE.Group(); g.position.set(x, tg(x, z), z); g.rotation.y = face(x, z); stat.add(g); sp.use(g); box(8, 1.6, 3.4, TIMBER, 0, 1.8, 0); for (const sx of [-3.8, 3.8]) for (const sz of [-1.5, 1.5]) box(0.3, 5, 0.3, DARK, sx, 2.5, sz); const r = box(9.4, 0.25, 5, c, 0, 5.4, 0.3); r.rotation.x = 0.28; for (let i = 0; i < 6; i++) box(1.56, 1, 0.1, i % 2 ? 0xf4efe6 : c, -3.9 + i * 1.56, 4.6, 2.6); for (let i = 0; i < 5; i++) sph(0.5, [0xc8372d, 0xe0a92a, 0x6a9450, 0xb5652f][i % 4], -3 + i * 1.5, 2.9, 0.4); sp.use(stat); }
  for (const [a, r, c] of [[0.55, 322, 0xb3261e], [0.72, 318, 0x2f6fb5], [0.9, 326, 0xe0a92a], [3.7, 320, 0x3f8f55], [3.88, 324, 0x8a4fa3], [2.3, 318, 0xb3261e], [2.46, 324, 0xe0a92a], [5.3, 320, 0x2f6fb5], [5.47, 326, 0x3f8f55]]) stall(Math.cos(a) * r, CZ + Math.sin(a) * r, c);
  function cart(x, z, ry) { const g = new THREE.Group(); g.position.set(x, tg(x, z), z); g.rotation.y = ry; stat.add(g); sp.use(g); box(4.4, 1.4, 7.6, 0x7a5236, 0, 2.4, 0); for (const s of [-1, 1]) { const w = cyl(1.7, 1.7, 0.4, DARK, s * 2.5, 1.7, 0.6, 14); w.rotation.z = Math.PI / 2; } box(0.3, 0.3, 5, DARK, -1, 2, -6); box(0.3, 0.3, 5, DARK, 1, 2, -6); for (let i = 0; i < 6; i++) cyl(0.8, 0.8, 1.5, 0xc9a05a, rr(-1.3, 1.3), 3.8, rr(-2.8, 2.8), 10); sp.use(stat); }
  cart(-110, CZ + 250, 0.5); cart(264, CZ - 60, 2.2); cart(-250, CZ + 120, -1.1); cart(70, CZ - 262, 1.4);
  for (let i = 0; i < 26; i++) { const a = rr(0, 6.283), r = rr(214, 318), x = Math.cos(a) * r, z = CZ + Math.sin(a) * r; if (!clear(x, z, { tee: 30, lane: 26 })) continue; if (i % 3 === 0) { const b2 = cyl(1.6, 1.6, 2.4, 0xd9bf6a, x, tg(x, z) + 1.6, z, 14); b2.rotation.z = Math.PI / 2; b2.rotation.y = rr(0, 3); } else h.barrel(x, tg(x, z), z, 2.2); }
  { const px = -250, pz = CZ + 250; rail(px - 22, pz - 16, px + 22, pz - 16, L(TIMBER)); rail(px - 22, pz + 16, px + 22, pz + 16, L(TIMBER)); rail(px - 22, pz - 16, px - 22, pz + 16, L(TIMBER)); rail(px + 22, pz - 16, px + 22, pz + 16, L(TIMBER)); horse(px - 8, pz - 4, 0.8, 0x6b4a34); horse(px + 9, pz + 5, -2.1, 0xd9cdbd); horse(px + 2, pz - 9, 2.6, 0x2e2a26); }

  /* ---------- north: the castle on its hill, with a moat and a bridge ---------- */
  const tower = (x, z, r, hh, y, c = ST, roofC = RF) => { cyl(r, r * 1.08, hh, c, x, y + hh / 2, z, 16); cyl(r + 1.4, r + 1.4, 5, c, x, y + hh + 2.5, z, 16); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; box(2.6, 3, 2.6, c, x + Math.cos(a) * (r + 0.6), y + hh + 6.5, z + Math.sin(a) * (r + 0.6)).rotation.y = -a; } add(new THREE.ConeGeometry(r + 1, r * 1.9, 16), roofC, x, y + hh + 5 + r * 0.95, z); cyl(0.3, 0.3, 12, DARK, x, y + hh + 5 + r * 1.9 + 6, z, 6); const f = box(6, 3.4, 0.2, 0xc8372d, x + 3.2, y + hh + 5 + r * 1.9 + 10, z); f.userData.flag = 1; for (let k = 0; k < 3; k++) box(1, 3, 0.4, 0x2a2622, x + Math.sin(k * 2.1) * r * 0.99, y + hh * (0.45 + 0.2 * k), z + Math.cos(k * 2.1) * r * 0.99).rotation.y = k * 2.1; };
  { const cz = CZ - 620, cy = tg(0, cz) - 4, wt = tex(256, 256, (c, w) => { c.fillStyle = '#b9b2a2'; c.fillRect(0, 0, w, w); for (let j = 0; j < 16; j++) for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(${90 + Math.random() * 60},${85 + Math.random() * 55},${70 + Math.random() * 50},0.22)`; c.fillRect(i * 32 - (j % 2) * 16, j * 16, 30, 14); } }, [6, 2]), WM = new THREE.MeshLambertMaterial({ map: wt });
    const wall = (w, hh, d, x, z) => { box(w, hh, d, WM, x, cy + hh / 2, z); const n = Math.floor(Math.max(w, d) / 10); for (let i = 0; i < n; i++) box(w > d ? 5 : w, 5, w > d ? d : 5, ST, w > d ? x - w / 2 + 5 + i * 10 : x, cy + hh + 2.5, w > d ? z : z - d / 2 + 5 + i * 10); };
    wall(280, 44, 12, 0, cz + 80); wall(12, 44, 180, -140, cz - 10); wall(12, 44, 180, 140, cz - 10); wall(280, 44, 12, 0, cz - 100);
    tower(-140, cz + 80, 18, 66, cy); tower(140, cz + 80, 18, 66, cy); tower(-140, cz - 100, 16, 60, cy); tower(140, cz - 100, 16, 60, cy); tower(-34, cz + 82, 12, 58, cy); tower(34, cz + 82, 12, 58, cy);
    box(32, 32, 6, 0x3a2c20, 0, cy + 16, cz + 87); box(84, 30, 14, ST, 0, cy + 58, cz + 82); for (let i = 0; i < 8; i++) box(5, 5, 14, ST, -35 + i * 10, cy + 75.5, cz + 82); box(26, 28, 1, 0x5a4633, 0, cy + 14, cz + 91);
    box(104, 124, 86, new THREE.MeshLambertMaterial({ map: wt }), 0, cy + 62, cz - 20); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) tower(sx * 52, cz - 20 + sz * 43, 12, 140, cy, ST2, 0x4f6a8a); for (let i = 0; i < 9; i++) box(6, 6, 86, ST2, -48 + i * 12, cy + 127, cz - 20); for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) box(5, 9, 1, 0x2a2622, -30 + k * 20, cy + 40 + j * 28, cz + 23.2);
    box(60, 40, 44, ST2, -84, cy + 20, cz - 40); add(new THREE.ConeGeometry(40, 24, 4), RF, -84, cy + 52, cz - 40).rotation.y = Math.PI / 4; box(50, 30, 40, ST2, 88, cy + 15, cz - 50); add(new THREE.ConeGeometry(34, 20, 4), RF, 88, cy + 40, cz - 50).rotation.y = Math.PI / 4;
    // the moat and the bridge down to the field
    const mg = new THREE.RingGeometry(196, 232, 48); mg.rotateX(-Math.PI / 2); const mo = add(mg, new THREE.MeshPhongMaterial({ color: 0x5b93b8, shininess: 80 }), 0, tg(0, cz) + 0.35, cz, false); mo.userData.keep = true;
    box(22, 2, 70, 0x8a8478, 0, cy + 3, cz + 122); for (const sx of [-1, 1]) box(1.5, 3, 70, ST, sx * 10.5, cy + 5, cz + 122); for (let k = 0; k < 3; k++) box(18, 14, 5, ST, 0, cy - 4, cz + 100 + k * 22); }
  /* ---------- east: the village, its church and the windmill ---------- */
  function house(x, z, w, d, hh, ry, wallC = 0xf1ead8, roofC = 0x8a4a36) { const g = new THREE.Group(); g.position.set(x, tg(x, z) - 1, z); g.rotation.y = ry; stat.add(g); sp.use(g);
    box(w, hh, d, wallC, 0, hh / 2, 0); const rf = add(new THREE.CylinderGeometry(0.01, d * 0.72, w + 2, 4, 1), roofC, 0, hh + d * 0.36 - 0.01 + 0, 0); rf.rotation.z = Math.PI / 2; rf.rotation.x = Math.PI / 4; rf.scale.set(1, 1, 0.72);
    for (const sx of [-1, 1]) { box(0.5, hh, 0.5, DARK, sx * w / 2, hh / 2, d / 2 + 0.05); box(0.5, hh, 0.5, DARK, sx * w / 2, hh / 2, -d / 2 - 0.05); } box(w, 0.5, 0.3, DARK, 0, hh * 0.55, d / 2 + 0.1); box(w, 0.5, 0.3, DARK, 0, hh - 0.25, d / 2 + 0.1);
    box(2.2, 4, 0.3, 0x4f3626, -w * 0.2, 2, d / 2 + 0.15); for (const k of [0.15, 0.35]) box(2, 2, 0.3, 0x3f5a70, w * k, hh * 0.6, d / 2 + 0.15); box(2.4, 5, 2.4, 0x8a8478, w * 0.3, hh + d * 0.5, 0); sp.use(stat); }
  { const vx = 650, vz = CZ + 40; for (const [dx, dz, w, d, hh, ry] of [[-110, -120, 22, 14, 11, 1.4], [-70, -60, 26, 15, 12, 1.7], [-130, 10, 20, 14, 10, 1.5], [-80, 70, 24, 14, 12, 1.2], [-20, -150, 20, 13, 10, 0.3], [40, -90, 24, 15, 12, 2.9], [-30, 130, 22, 14, 11, 0.2], [60, 110, 26, 16, 13, 2.6], [110, -20, 22, 14, 11, 1.6], [-160, -60, 18, 12, 9, 1.9], [-170, 90, 20, 13, 10, 1.1], [130, 60, 20, 13, 10, 2.0], [90, -150, 20, 13, 10, 0.9]]) house(vx + dx, vz + dz, w, d, hh, ry, [0xf1ead8, 0xe6dcc4, 0xd9cdb4][Math.abs(dx) % 3], [0x8a4a36, 0x7c4a3a, 0x6b5a48][Math.abs(dz) % 3]);
    // the church
    const cy = tg(vx, vz) - 1; box(30, 26, 60, ST, vx, cy + 13, vz); const rf = add(new THREE.CylinderGeometry(0.01, 24, 62, 4, 1), 0x4f5a66, vx, cy + 26 + 12, vz); rf.rotation.x = Math.PI / 2; rf.rotation.y = Math.PI / 4; rf.scale.set(0.9, 1, 1);
    box(18, 70, 18, ST2, vx, cy + 35, vz - 38); add(new THREE.ConeGeometry(14, 52, 4), 0x4f5a66, vx, cy + 96, vz - 38).rotation.y = Math.PI / 4; cyl(0.3, 0.3, 8, gold, vx, cy + 126, vz - 38, 6); box(4, 0.6, 0.6, gold, vx, cy + 127, vz - 38); for (let k = 0; k < 4; k++) box(4, 12, 1, 0x3f5a70, vx - 15.2, cy + 14, vz - 20 + k * 14);
    // the windmill on its knoll
    const mx = 640, mz = CZ + 60 - 200, my = tg(mx, mz); cyl(9, 14, 46, 0xe6dcc4, mx, my + 23, mz, 12); add(new THREE.ConeGeometry(11, 14, 12), 0x6b4a34, mx, my + 53, mz); const sails = new THREE.Group(); sails.position.set(mx - 11.5, my + 44, mz); sails.userData.keep = true; sp.root.add(sails); for (let k = 0; k < 4; k++) { const arm = new THREE.Group(); arm.rotation.x = k * Math.PI / 2; sails.add(arm); const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 34, 1.2), L(DARK)); s1.position.y = 17; arm.add(s1); const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 26, 7), L(0xf1ead8)); s2.position.set(0, 20, 3.6); arm.add(s2); } anim.sails = sails;
    // smoke from two chimneys
    for (const [sx, sz] of [[vx - 70, vz - 60], [vx + 60, vz + 110]]) for (let k = 0; k < 5; k++) sph(5 + k * 2.4, h.SMOKE(0xdedad2, 0.34 - k * 0.05), sx + 5 + k * 7, tg(sx, sz) + 26 + k * 13, sz + k * 3, 1, 1, 1, false); }
  /* ---------- south: the royal camp below the abbey ---------- */
  { const kx = -20, kz = CZ + 500, ky = tg(kx, kz); const KM = stripe(0x7a2f8a, '#f1d98a');
    add(new THREE.CylinderGeometry(26, 26, 16, 24, 1, true), KM, kx, ky + 8, kz); add(new THREE.ConeGeometry(30, 26, 24, 1, true), KM, kx, ky + 29, kz); cyl(0.5, 0.5, 26, DARK, kx, ky + 50, kz, 6); const f = box(12, 7, 0.2, 0x7a2f8a, kx + 6.4, ky + 58, kz); f.userData.flag = 1; sph(1, gold, kx, ky + 63.5, kz, 1, 1, 1, false);
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, r = rr(70, 190), x = kx + Math.cos(a) * r, z = kz + Math.sin(a) * r * 0.7; tent(x, z, [CANVAS, 0xc8372d, CANVAS, 0x2f6fb5, 0xe0a92a][i % 5], rr(5, 9)); }
    // a trebuchet, wagons, camp fires
    { const g = new THREE.Group(); g.position.set(kx + 150, tg(kx + 150, kz - 70), kz - 70); g.rotation.y = 0.7; stat.add(g); sp.use(g); for (const s of [-1, 1]) { const a = box(1.2, 26, 1.2, TIMBER, s * 5, 12, 5); a.rotation.x = 0.4; const b2 = box(1.2, 26, 1.2, TIMBER, s * 5, 12, -5); b2.rotation.x = -0.4; box(1.4, 1.4, 30, DARK, s * 5, 0.7, 0); } box(11, 1.2, 1.2, DARK, 0, 23, 0); const arm = box(1.4, 1.4, 48, TIMBER, 0, 26, 9); arm.rotation.x = 0.5; box(7, 7, 7, 0x5a5650, 0, 16, -10); sp.use(stat); }
    cart(kx - 120, kz - 60, 0.3); cart(kx + 60, kz + 80, 2.0);
    for (const [fx, fz] of [[kx - 50, kz - 70], [kx + 70, kz - 30], [kx - 10, kz + 90]]) { const y = tg(fx, fz); cyl(2.6, 3, 1, 0x5a5650, fx, y + 0.5, fz, 10); add(new THREE.ConeGeometry(1.8, 4.6, 8), B(0xffa63a), fx, y + 3, fz, false); add(new THREE.ConeGeometry(1, 3, 8), B(0xffe08a), fx, y + 2.6, fz, false); for (let k = 0; k < 4; k++) sph(3 + k * 1.6, h.SMOKE(0xd8d4cc, 0.3 - k * 0.05), fx + k * 3, y + 9 + k * 8, fz + k * 2, 1, 1, 1, false); }
    // the abbey on the hill behind: a nave, a tower, a cloister of arches
    const ax = -80, az = CZ + 780, ay = tg(ax, az) - 3; box(46, 46, 120, ST2, ax, ay + 23, az); const ar = add(new THREE.CylinderGeometry(0.01, 36, 122, 4, 1), 0x5a5650, ax, ay + 46 + 18, az); ar.rotation.x = Math.PI / 2; ar.rotation.y = Math.PI / 4; ar.scale.set(0.9, 1, 1);
    box(30, 92, 30, ST, ax, ay + 46, az - 72); for (let k = 0; k < 4; k++) box(6, 8, 6, ST, ax + (k % 2 ? 12 : -12), ay + 96, az - 72 + (k < 2 ? 12 : -12)); for (let k = 0; k < 6; k++) box(1, 18, 6, 0x3f5a70, ax - 23.2, ay + 22, az - 40 + k * 18);
    for (let k = 0; k < 7; k++) { box(3, 18, 3, ST, ax + 50 + k * 13, ay + 9, az + 40); if (k < 6) add(new THREE.TorusGeometry(6.5, 1.6, 6, 12, Math.PI), ST, ax + 56.5 + k * 13, ay + 18, az + 40); } box(84, 3, 4, ST, ax + 89, ay + 26, az + 40); }
  /* ---------- west: the lake, its boats and jetty, the watchtower on the crag ---------- */
  { const wx = -700, wz = CZ - 520, wy = tg(wx, wz) - 6; for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; const b2 = box(rr(30, 60), rr(30, 70), rr(30, 60), k % 2 ? 0x8a8478 : 0x7d776c, wx + Math.cos(a) * 80, wy - 8 + rr(-6, 10), wz + Math.sin(a) * 80); b2.rotation.set(rr(-0.3, 0.3), rr(0, 3), rr(-0.3, 0.3)); }
    tower(wx, wz, 16, 84, wy, ST2, 0x7c4a3a); box(40, 26, 30, ST, wx + 34, wy + 13, wz + 10); add(new THREE.ConeGeometry(28, 16, 4), RF, wx + 34, wy + 34, wz + 10).rotation.y = Math.PI / 4;
    // the jetty and boats
    const jx = LAKE.x + 150, jz = LAKE.z + 20; box(90, 0.8, 7, TIMBER, jx - 20, BY + 0.2, jz); for (let k = 0; k < 8; k++) for (const s of [-3.5, 3.5]) box(0.7, 6, 0.7, DARK, jx - 62 + k * 12, BY - 2, jz + s);
    const boat = (x, z, ry, c, sail) => { const g = new THREE.Group(); g.position.set(x, BY - 1, z); g.rotation.y = ry; g.userData.keep = true; sp.root.add(g); const hl = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), L(c, { side: THREE.DoubleSide })); hl.scale.set(4, 3, 12); hl.castShadow = true; g.add(hl); if (sail) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 20, 6), L(DARK)); m.position.y = 10; g.add(m); const s = new THREE.Mesh(new THREE.PlaneGeometry(11, 15), L(sail, { side: THREE.DoubleSide })); s.position.set(0, 11, 0.4); g.add(s); } return g; };
    anim.boats = [boat(LAKE.x - 20, LAKE.z - 90, 0.6, 0x6b4a34, 0xf1ead8), boat(LAKE.x + 40, LAKE.z + 140, 2.4, 0x4f3626, 0xc8372d)]; boat(jx - 40, jz + 9, 0.1, 0x7a5236, null); boat(jx - 10, jz - 9, 3.0, 0x6b4a34, null);
    // a stone bridge over the stream out of the lake, and a fishing hut
    const bx = LAKE.x + 60, bz = LAKE.z - LAKE.rz - 40; box(60, 5, 12, ST, bx, tg(bx, bz) + 4, bz); for (const s of [-1, 1]) box(60, 3, 1.5, ST2, bx, tg(bx, bz) + 8, bz + s * 5.6); house(LAKE.x + 210, LAKE.z - 170, 16, 11, 8, 0.9, 0xd9cdb4, 0x6b5a48); house(LAKE.x + 230, LAKE.z + 200, 18, 12, 9, 2.3); }
  // roads' milestones and wayside shrines, statues by each tee's foot: knights on plinths
  for (const [sx, sz] of SEAT_POS) for (const s of [-1, 1]) { const dx = sz === SEAT_POS[0][1] || sz === SEAT_POS[2][1] ? s * 24 : 0, dz = dx ? 0 : s * 24, x = sx + dx + (dx ? 0 : Math.sign(sx) * 6), z = sz + dz + (dz ? 0 : Math.sign(sz - CZ) * 6), y = tg(x, z); box(4, 5, 4, ST, x, y + 2.5, z); box(1.6, 5, 1.2, 0x9aa0a6, x, y + 7.5, z); sph(0.8, P(0x9aa0a6, 80), x, y + 10.6, z); cyl(0.1, 0.1, 9, DARK, x + 1.2, y + 9, z, 5); }

  sp.merge(stat); sp.teeG.forEach(g => sp.merge(g));
  // flags are static cloth, merged with the rest; the spots' banners, the windmill and the boats move
  sp.light({ hemi: [0xeaf3fb, 0x7d8f5c, 0.46], key: { color: 0xfff3d9, int: 0.74, pos: [-420, 620, 380], box: 420, far: 2400 }, fills: [[0xcfe0ff, 0.14, [400, 300, -500]]] });

  /* ---------- the game ---------- */
  let side = 12.8, aimed = 4, win = null;
  function setSide(m) { side = m; for (const s of spots) { s.outer.scale.set(m, 1, m); s.inner.scale.set(Math.max(1, m - 2), 1, Math.max(1, m - 2)); for (const [p, f, dx, dz] of s.pegs) { p.position.set(dx * m / 2, 1.2, dz * m / 2); f.position.set(dx * m / 2 + 0.66, 2.1, dz * m / 2); } } sp.aim(sp.ring.visible ? aimed : null, m * 0.82); sp.shadows(); }
  function aim(i) { aimed = i; sp.aim(i, side * 0.82, 0.5); }
  function show(own) { for (let i = 0; i < 9; i++) { const s = spots[i], o = own[i]; if (o === s.own) continue; const on = o >= 0;
      s.wall.material = s.roof.material = on ? cloth[o] : clothPlain; s.outer.material = on ? sandOn[o] : sand; s.inner.material = on ? sandInOn[o] : sandIn; s.ban.visible = on; if (on) s.b1.material = s.b2.material = bannerM[o]; for (const [, f] of s.pegs) f.material = on ? bannerM[o] : L(0xf4efe6);
      s.own = o; s.t = 0; } sp.shadows(); }
  function claim(i, p) { spots[i].t = 0; sp.pop(i, PCOL[p], { y: 8, dust: 0xe7dab8 }); }
  function finish(line, winner) { win = line ? { line, t: 0 } : null; if (line) for (const i of line) sp.pop(i, 0xffe9a8, { y: 14, dust: null, size: 3 }); void winner; }
  function animate(clock, dt) {
    let moved = false; const top = 0.2 + PR * 1.85;
    for (const s of spots) { const on = s.own >= 0, want = on ? 1 : 0; if (s.t < 1) { s.t = Math.min(1, s.t + dt * 1.8); moved = true; } s.up += (want - s.up) * Math.min(1, dt * 5); const ph = 4 + 9 * s.up; s.pole.scale.y = ph; s.pole.position.y = top + ph / 2; s.knob.position.y = top + ph + 0.2;
      s.ban.position.y = top + 3.2 + (ph - 6.4) * (on ? 1 - Math.pow(1 - s.t, 3) : 1); const w = Math.sin(clock * 2.2 + s.g.position.x) * 0.12; s.b1.rotation.y = w; s.b2.rotation.y = Math.PI / 2 + w;
      if (win && win.line.includes(spots.indexOf(s))) { s.roof.position.y = PR * 1.32 + 0.2 + Math.abs(Math.sin(win.t * 5 + s.g.position.z)) * 1.2; moved = true; } }
    if (win) win.t += dt;
    if (anim.sails) anim.sails.rotation.x = clock * 0.5;
    if (anim.boats) anim.boats.forEach((b2, k) => { const a = clock * 0.02 + k * 2.6; b2.position.x = LAKE.x + Math.cos(a) * LAKE.rx * 0.55; b2.position.z = LAKE.z + Math.sin(a) * LAKE.rz * 0.55; b2.rotation.y = -a; });
    if (moved) sp.shadows();
    sp.tick(dt);
  }
  return sp.world({ setPlayers() {}, setSide, show, claim, aim, finish, animate, wide: { pos: [-260, 215, 200], look: [10, BY + 6, CZ - 10] } });
}
