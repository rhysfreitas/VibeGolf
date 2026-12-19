// Spot Claim, the Lost Chessboard: Rhys's own scene (15 December 2026): "Ancient lost world with lifesize chess pieces
// all in ruin. A clear board with unmarked tiles. The tiles turn black or white based on the spot you claim." (global
// THREE). From grey-box book 2 (tools/minigames/spot-claim/), with his notes on it (16 December): the ruined wall with
// arches runs all the way round so every tee has something to look at, the cliff walls are detailed to look old, white
// sits across from black and red across from green. Each player hits from the top of a ruined rook in their own stone.
//   const w = createSpotChess(container)      (the same surface as the other Spot Claim scenes)

import { createSpotStage, tex, rng, hash, BY, CZ, BW, corner, face, clear } from './spot-stage.js';
import { PITCH, MID, SEAT_POS, spotAt, ORDER } from '../spot-logic.js';

const WHT = 0xddd6c2, BLK = 0x3a3836, RED = 0x94493a, GRN = 0x4f8468, PST = [WHT, BLK, RED, GRN];      // by player
const STN = 0x9c988c, STD = 0x86837a, MOSS = 0x5f7d4a;
const anim = {};

export function createSpotChess(container) {
  const sp = createSpotStage(container, { fog: [0xeae4c8, 180, 2700], far: 12000 });
  const { h } = sp, { L, P, B, add, box, sph, cyl } = h, rnd = rng(41), rr = (a, b) => a + (b - a) * rnd();
  const stat = sp.group(), GY = BY - 1;

  /* ---------- textures: old stone ---------- */
  const stone = (base, { blocks = 0, moss = 0.25, streak = 0.5, crack = 10 } = {}, rep = null) => tex(512, 512, (c, w) => { c.fillStyle = base; c.fillRect(0, 0, w, w);
    for (let k = 0; k < 5200; k++) { const v = Math.random(); c.fillStyle = v < 0.5 ? `rgba(0,0,0,${Math.random() * 0.1})` : `rgba(255,255,255,${Math.random() * 0.1})`; c.fillRect(Math.random() * w, Math.random() * w, 1 + Math.random() * 3, 1 + Math.random() * 3); }
    if (blocks) { const n = blocks; c.strokeStyle = 'rgba(0,0,0,0.38)'; c.lineWidth = 3; for (let j = 0; j <= n; j++) { c.beginPath(); c.moveTo(0, j * w / n); c.lineTo(w, j * w / n); c.stroke(); for (let i = 0; i < n / 2 + 1; i++) { const x = i * w / (n / 2) + (j % 2) * w / n; c.beginPath(); c.moveTo(x, j * w / n); c.lineTo(x, (j + 1) * w / n); c.stroke(); } }
      for (let k = 0; k < n * n / 2; k++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,250,235'},${Math.random() * 0.1})`; c.fillRect(Math.floor(Math.random() * n / 2) * w / (n / 2), Math.floor(Math.random() * n) * w / n, w / (n / 2), w / n); } }
    for (let k = 0; k < 26 * streak; k++) { const x = Math.random() * w, g = c.createLinearGradient(0, 0, 0, w); g.addColorStop(0, `rgba(20,24,18,${0.1 + Math.random() * 0.22})`); g.addColorStop(0.4 + Math.random() * 0.6, 'rgba(20,24,18,0)'); c.fillStyle = g; c.fillRect(x, 0, 4 + Math.random() * 18, w); }
    c.strokeStyle = 'rgba(15,15,12,0.55)'; c.lineWidth = 1.5; for (let k = 0; k < crack; k++) { let x = Math.random() * w, y = Math.random() * w; c.beginPath(); c.moveTo(x, y); for (let s = 0; s < 9; s++) { x += (Math.random() - 0.5) * 46; y += 10 + Math.random() * 34; c.lineTo(x, y); } c.stroke(); }
    for (let k = 0; k < 90 * moss; k++) { const x = Math.random() * w, y = w - Math.pow(Math.random(), 2.2) * w, r = 8 + Math.random() * 30; const g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, `rgba(${70 + Math.random() * 30},${105 + Math.random() * 40},60,0.55)`); g.addColorStop(1, 'rgba(80,120,60,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } }, rep);
  const wallT = stone('#bdb7a6', { blocks: 10, moss: 0.5, streak: 0.25, crack: 6 }), flagT = stone('#b6b2a4', { moss: 0.3, crack: 5, streak: 0 }), pieceT = stone('#ffffff', { moss: 0.55, streak: 1, crack: 12 }), tileT = stone('#aaa69a', { moss: 0.12, crack: 7, streak: 0 });
  const pieceM = PST.map(c => new THREE.MeshLambertMaterial({ map: pieceT, color: c, side: THREE.DoubleSide })), WM = new THREE.MeshLambertMaterial({ map: wallT }), WM2 = new THREE.MeshLambertMaterial({ map: wallT, color: 0xcfc8b6 }), mossM = L(MOSS);

  const SUN = [520, 400, 260];
  /* ---------- the land: a jungle basin under the walls of a table mountain ---------- */
  const WALL_R = 400, CLIFF_R = 1500;
  const gh = (x, z) => { const r = Math.hypot(x, z - CZ); return GY + Math.max(0, r - 430) * 0.11 + 2.5 * Math.sin(x * 0.021 + 1) * Math.sin(z * 0.017) * Math.min(1, r / 300) + (r > 600 ? 16 * Math.sin(x * 0.006) * Math.cos(z * 0.007) : 0); };
  const landCol = (x, z) => { const n = hash(Math.floor(x / 11), Math.floor(z / 11)), m = hash(Math.floor(x / 53), Math.floor(z / 47)), r = Math.hypot(x, z - CZ); let c = [0.30 + 0.07 * n, 0.44 + 0.08 * n, 0.24 + 0.04 * n]; if (m > 0.72) c = [0.40, 0.38, 0.26]; if (m < 0.2) c = [0.24, 0.40, 0.22]; if (r < 330) c = c.map((q, i) => q * 0.6 + [0.50, 0.50, 0.44][i] * 0.4); return c; };
  sp.sheet(1300, 1300, 110, 110, 0, CZ, (x, z) => gh(x, z) - 1.4, landCol);
  for (const [cx, cz] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) sp.sheet(1300, 1300, 26, 26, cx * 1300, CZ + cz * 1300, (x, z) => gh(x, z) - 1.4, landCol);
  sp.dome([[0, '#7fa6c4'], [0.45, '#bfd0cf'], [0.8, '#f1e6c2'], [1, '#f4e9c6']], 6000, BY - 300);
  // the cliffs: one wall all round, in beds, with buttresses and bays, dark streaks, ledges of green, and falls
  const cliffT = tex(1024, 1024, (c, w) => { c.fillStyle = '#c4bba8'; c.fillRect(0, 0, w, w);
    for (let k = 0; k < 9000; k++) { c.fillStyle = Math.random() < 0.5 ? `rgba(40,34,28,${Math.random() * 0.12})` : `rgba(255,246,228,${Math.random() * 0.12})`; c.fillRect(Math.random() * w, Math.random() * w, 2 + Math.random() * 10, 1 + Math.random() * 4); }
    let y = 0; while (y < w) { const th = 14 + Math.random() * 46, sh = 0.82 + Math.random() * 0.3; c.fillStyle = sh > 1 ? `rgba(255,244,222,${(sh - 1) * 0.6})` : `rgba(30,26,22,${(1 - sh) * 0.9})`; c.fillRect(0, y, w, th);      // a bed, its own shade
      c.strokeStyle = 'rgba(28,24,20,0.38)'; c.lineWidth = 1.5 + Math.random() * 2; c.beginPath(); for (let x = 0; x <= w; x += 32) c.lineTo(x, y + th + 3 * Math.sin(x * 0.02 + y) * (x % w ? 1 : 0)); c.stroke();                        // the shadow under it
      c.strokeStyle = 'rgba(28,24,20,0.3)'; c.lineWidth = 1.2; for (let k = 0; k < 9; k++) { const x = Math.random() * w; c.beginPath(); c.moveTo(x, y + 2); c.lineTo(x + (Math.random() - 0.5) * 5, y + th - 2); c.stroke(); }            // joints
      if (Math.random() < 0.3) for (let k = 0; k < 16; k++) { const x = Math.random() * w, r = 8 + Math.random() * 20; c.fillStyle = ['rgba(62,98,54,0.85)', 'rgba(78,116,62,0.8)', 'rgba(52,84,48,0.85)'][k % 3]; c.beginPath(); c.ellipse(x, y + th, r, r * 0.42, 0, 0, 7); c.fill(); }   // a green ledge
      y += th; }
    for (let k = 0; k < 26; k++) { const x = Math.random() * w, y0 = Math.random() * w * 0.6, len = 120 + Math.random() * 420, g = c.createLinearGradient(0, y0, 0, y0 + len); g.addColorStop(0, `rgba(22,22,20,${0.2 + Math.random() * 0.3})`); g.addColorStop(1, 'rgba(22,22,20,0)'); c.fillStyle = g; c.fillRect(x, y0, 5 + Math.random() * 16, len); } });
  cliffT.repeat.set(1, 1);
  { const N = 240, ROWS = 14, H = 620, pos = [], col = [], uvs = [], idx = [], rad = [];
    for (let i = 0; i <= N; i++) { const a = i / N * 6.283; rad.push(CLIFF_R + 130 * Math.sin(a * 5 + 1) + 80 * Math.sin(a * 11 + 2) + 46 * Math.sin(a * 23) + 30 * Math.sin(a * 47 + 4)); }
    for (let j = 0; j <= ROWS; j++) { const t = j / ROWS, y = GY + 60 + t * H, bench = 26 * Math.floor(t * 4) + (t > 0.93 ? -40 * (t - 0.93) / 0.07 : 0);
      for (let i = 0; i <= N; i++) { const a = i / N * 6.283, r = rad[i % N] + bench + 18 * Math.sin(a * 60 + j * 1.7) * (j % 2), x = Math.cos(a) * r, z = CZ + Math.sin(a) * r; pos.push(x, y, z); uvs.push(i / N * 18, t * 1.15);
        const bed = Math.pow(0.5 + 0.5 * Math.sin(t * 46 + Math.sin(a * 9) * 1.2), 2) * 1.6 - 0.3, n = hash(i, j), st = Math.max(0, Math.sin(a * 37 + 2 * Math.sin(a * 5))) ** 6; let c = [1.16 + 0.1 * n, 1.12 + 0.1 * n, 1.06 + 0.1 * n];
        c = c.map(q => q * (1 - 0.5 * st * (1 - t * 0.5))); if (t > 0.95) c = [0.30, 0.46, 0.26]; if (t < 0.12) c = c.map((q, k) => q * 0.6 + [0.26, 0.40, 0.24][k] * 0.4); col.push(...c.map(q => q * 0.8)); } }
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c2 = a + N + 1, d = c2 + 1; idx.push(a, b, c2, b, d, c2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, map: cliffT, side: THREE.DoubleSide })); m.userData.keep = true; sp.root.add(m);
    // the plateau's rim of forest, and the far summits beyond
    const top = new THREE.Mesh(new THREE.RingGeometry(CLIFF_R - 40, CLIFF_R + 2600, 96, 1).rotateX(-Math.PI / 2), L(0x4c7045)); top.position.set(0, GY + 60 + H - 6, CZ); top.userData.keep = true; sp.root.add(top);
    const tufts = []; for (let k = 0; k < 420; k++) { const a = rr(0, 6.283), i = Math.floor(a / 6.283 * N), r = rad[i] + 110 + rr(0, 260); tufts.push([Math.cos(a) * r, CZ + Math.sin(a) * r, rr(26, 60)]); }
    sp.inst(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }), tufts.length, (i, d) => { const t = tufts[i]; d.position.set(t[0], GY + 60 + H + t[2] * 0.3, t[1]); d.scale.set(t[2], t[2] * 0.7, t[2]); d.rotation.y = i; }, { cast: false, recv: false, colors: i => [0x3f6b3a, 0x4c7a42, 0x35602f, 0x567f45][i % 4] });
    // waterfalls off the rim, each into a cloud of mist
    const fallT = tex(64, 512, (c, w) => { c.clearRect(0, 0, 64, 512); for (let k = 0; k < 46; k++) { const x = 32 + (Math.random() - 0.5) * (20 + 40 * Math.random()), y0 = Math.random() < 0.5 ? 0 : Math.random() * 300, len = 150 + Math.random() * 360, g = c.createLinearGradient(0, y0, 0, y0 + len); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.15, `rgba(255,255,255,${0.35 + Math.random() * 0.5})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x, y0, 1.5 + Math.random() * 5, len); } });
    const fallM = new THREE.MeshBasicMaterial({ color: 0xf2f7f8, map: fallT, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); anim.falls = [];
    for (const a of [0.35, 1.25, 2.05, 2.9, 3.85, 4.5, 5.35, 5.95]) { const i = Math.round(a / 6.283 * N) % N, r = rad[i] + 60, x = Math.cos(a) * r, z = CZ + Math.sin(a) * r, w = rr(40, 80), hh = H * rr(0.72, 0.96);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(w, hh, 1, 8), fallM); f.position.set(x - Math.cos(a) * 46, GY + 60 + H - hh / 2 - 4, z - Math.sin(a) * 46); f.rotation.y = -a + Math.PI / 2; f.userData.keep = true; sp.root.add(f); anim.falls.push(f);
      for (let k = 0; k < 5; k++) sph(rr(26, 54), h.SMOKE(0xf2f7f8, 0.26), x - Math.cos(a) * (60 + k * 16), GY + 60 + H - hh + rr(0, 60), z - Math.sin(a) * (60 + k * 16) + rr(-30, 30), 1.4, 0.7, 1.4, false).userData.keep = true; }
    const far = []; for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + 0.4; far.push([Math.cos(a) * 4300, CZ + Math.sin(a) * 4300, 700 + rr(0, 500), 900 + rr(0, 500)]); }
    sp.inst(new THREE.CylinderGeometry(0.82, 1, 1, 9), L(0x8fa3a0), far.length, (i, d) => { const m2 = far[i]; d.position.set(m2[0], GY + 500 + m2[3] / 2, m2[1]); d.scale.set(m2[2], m2[3], m2[2]); }, { cast: false, recv: false }); }

  /* ---------- the jungle ---------- */
  { const T = []; let guard = 0; while (T.length < 760 && guard++ < 12000) { const a = rr(0, 6.283), r = 250 + Math.pow(rnd(), 0.8) * 1180, x = Math.cos(a) * r, z = CZ + Math.sin(a) * r; if (Math.abs(r - WALL_R) < 26) continue; if (r < 430 && !clear(x, z, { tee: 60, lane: 60 })) continue; T.push([x, z, rr(42, 96) * (r < 430 ? 0.8 : 1), rnd()]); }
    sp.inst(new THREE.CylinderGeometry(0.42, 1.25, 1, 8, 3), L(0x6a5540), T.length, (i, d) => { const t = T[i]; d.position.set(t[0], gh(t[0], t[1]) + t[2] * 0.3, t[1]); d.scale.set(t[2] * 0.045, t[2] * 0.62, t[2] * 0.045); d.rotation.z = (t[3] - 0.5) * 0.16; }, { recv: false });
    const CG = new THREE.IcosahedronGeometry(1, 1); { const p = CG.attributes.position, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = 1 + 0.16 * Math.sin(p.getX(i) * 5 + p.getZ(i) * 4) + 0.1 * Math.sin(p.getY(i) * 8 + p.getX(i) * 3) + 0.07 * Math.sin(p.getZ(i) * 13); const y = p.getY(i); p.setXYZ(i, p.getX(i) * k, y * k * (y < 0 ? 0.45 : 0.8), p.getZ(i) * k); const sh = 0.55 + 0.5 * Math.max(0, y) + 0.1 * Math.sin(p.getX(i) * 17 + p.getZ(i) * 13); col.set([sh * 1.02, sh, sh * 0.9], i * 3); } CG.setAttribute('color', new THREE.BufferAttribute(col, 3)); CG.computeVertexNormals(); }
    const crowns = []; for (const t of T) for (let k = 0, nk = Math.hypot(t[0], t[1] - CZ) < 620 ? 4 : 2; k < nk; k++) { const a = k * 1.9 + t[3] * 6, o = k ? t[2] * 0.2 : 0; crowns.push([t[0] + Math.cos(a) * o, gh(t[0], t[1]) + t[2] * (k ? 0.6 + 0.07 * (k % 3) : 0.74), t[1] + Math.sin(a) * o, t[2] * (k ? 0.2 + 0.03 * (k % 2) : 0.27), t[3] + k * 0.13]); }
    sp.inst(CG, new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), crowns.length, (i, d) => { const c = crowns[i]; d.position.set(c[0], c[1], c[2]); d.scale.setScalar(c[3]); d.rotation.y = c[4] * 5; }, { recv: false, colors: i => [0x4a7a3c, 0x5c8c44, 0x3f6e36, 0x6f9a48, 0x39683a, 0x7a9c3e][Math.floor(crowns[i][4] * 11) % 6] });
    // tree ferns and broad leaves on the court's edge and along the wall
    const F = []; for (let k = 0; k < 300; k++) { const a = rr(0, 6.283), r = rr(190, 470), x = Math.cos(a) * r, z = CZ + Math.sin(a) * r; if (!clear(x, z, { tee: 44, lane: 46 })) continue; F.push([x, z, rr(5, 13), rnd()]); }
    // a rosette of arching fronds (one geometry, a strip a frond), for the tree ferns' heads and the ferns on the ground
    const frondG = (n, droop) => { const pos = [], col = [], idx = []; for (let f = 0; f < n; f++) { const a = f / n * 6.283 + (f % 2) * 0.2, ca = Math.cos(a), sa = Math.sin(a), b0 = pos.length / 3; for (let q = 0; q <= 5; q++) { const t = q / 5, r = t * 1.0, y = Math.sin(t * 2.3) * 0.42 - t * t * droop, w = 0.19 * Math.sin(Math.min(1, t * 1.25 + 0.12) * Math.PI) + 0.01, sh = 0.62 + 0.45 * t;
          pos.push(ca * r - sa * w, y, sa * r + ca * w, ca * r + sa * w, y, sa * r - ca * w); col.push(sh, sh, sh * 0.9, sh * 0.9, sh * 0.95, sh * 0.8); if (q < 5) idx.push(b0 + q * 2, b0 + q * 2 + 1, b0 + q * 2 + 2, b0 + q * 2 + 1, b0 + q * 2 + 3, b0 + q * 2 + 2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
    const fernM = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide });
    sp.inst(frondG(11, 0.55), fernM, F.length, (i, d) => { const f = F[i]; d.position.set(f[0], gh(f[0], f[1]) + f[2] * 0.9, f[1]); d.scale.set(f[2] * 0.95, f[2] * 0.8, f[2] * 0.95); d.rotation.y = f[3] * 6; }, { recv: false, colors: i => [0x5f9a4a, 0x6fae52, 0x4f8a42][i % 3] });
    // ferns and broad leaves on the ground all over the court and under the trees
    const G2 = []; for (let k = 0; k < 620; k++) { const a = rr(0, 6.283), r = rr(120, 460), x = Math.cos(a) * r, z = CZ + Math.sin(a) * r; if (!clear(x, z, { tee: 30, lane: 34 })) continue; G2.push([x, z, rr(2.2, 5.5), rnd()]); }
    sp.inst(frondG(8, 0.25), fernM, G2.length, (i, d) => { const f = G2[i]; d.position.set(f[0], gh(f[0], f[1]) + 0.3, f[1]); d.scale.set(f[2], f[2] * 1.1, f[2]); d.rotation.y = f[3] * 6; }, { recv: false, cast: false, colors: i => [0x5f9a4a, 0x7ab356, 0x4a8440, 0x8fbf5a][i % 4] });
    // palms leaning out of the canopy
    const PL = []; for (let k = 0; k < 46; k++) { const a = rr(0, 6.283), r = rr(300, 900), x = Math.cos(a) * r, z = CZ + Math.sin(a) * r; if (Math.abs(r - WALL_R) < 30 || !clear(x, z, { tee: 60, lane: 64 })) continue; PL.push([x, z, rr(60, 110), rnd()]); }
    sp.inst(new THREE.CylinderGeometry(0.5, 0.9, 1, 7), L(0x7a6a52), PL.length, (i, d) => { const t = PL[i]; d.position.set(t[0], gh(t[0], t[1]) + t[2] * 0.5, t[1]); d.scale.set(t[2] * 0.02, t[2], t[2] * 0.02); d.rotation.z = (t[3] - 0.5) * 0.2; }, { recv: false });
    sp.inst(frondG(13, 0.75), fernM, PL.length, (i, d) => { const t = PL[i]; d.position.set(t[0] - (t[3] - 0.5) * 0.2 * t[2] * 0.5, gh(t[0], t[1]) + t[2] * 0.99, t[1]); d.scale.setScalar(t[2] * 0.26); d.rotation.y = t[3] * 6; }, { recv: false, colors: i => [0x6fa04a, 0x5c9044][i % 2] });
    // low mist lying in the basin, in drifts
    const mistT = tex(256, 64, (c, w, hq) => { const g = c.createLinearGradient(0, 0, 0, hq); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.55, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, hq); const g2 = c.createLinearGradient(0, 0, w, 0); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(0.25, 'rgba(0,0,0,0)'); g2.addColorStop(0.75, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = g2; c.fillRect(0, 0, w, hq); }); mistT.wrapS = mistT.wrapT = THREE.ClampToEdgeWrapping;
    anim.mist = []; for (let k = 0; k < 26; k++) { const near = k >= 10, a = k / (near ? 16 : 10) * 6.283 + rr(0, 0.3), r = near ? rr(330, 620) : rr(700, 1300), m = new THREE.Mesh(new THREE.PlaneGeometry(near ? rr(260, 420) : rr(420, 760), near ? rr(40, 70) : rr(60, 120)), new THREE.MeshBasicMaterial({ map: mistT, color: 0xfff6dc, transparent: true, opacity: 0.1, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.position.set(Math.cos(a) * r, GY + (near ? rr(10, 34) : rr(40, 130)), CZ + Math.sin(a) * r); m.rotation.y = -a + Math.PI / 2; m.userData.keep = true; m.userData.a = a; m.userData.r = r; sp.root.add(m); anim.mist.push(m); }
    // shafts of low sun through the gaps in the canopy, down onto the court (two crossed sheets a shaft, so every tee sees them)
    const shaftT = tex(64, 256, (c, w, hq) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, hq); const g2 = c.createLinearGradient(0, 0, 0, hq); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(0.3, 'rgba(0,0,0,0)'); g2.addColorStop(0.8, 'rgba(0,0,0,0.25)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = g2; c.fillRect(0, 0, w, hq); }); shaftT.wrapS = shaftT.wrapT = THREE.ClampToEdgeWrapping;
    anim.shafts = []; const SD = new THREE.Vector3(...SUN).normalize(), up = new THREE.Vector3(0, 1, 0), q0 = new THREE.Quaternion().setFromUnitVectors(up, SD);
    for (let k = 0; k < 13; k++) { const a = k * 2.4 + 0.5, r = k < 3 ? rr(20, 70) : rr(110, 430), x = Math.cos(a) * r, z = CZ + Math.sin(a) * r, len = rr(380, 560), w = rr(26, 60);
      for (let q = 0; q < 2; q++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), new THREE.MeshBasicMaterial({ map: shaftT, color: 0xffe2a0, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.quaternion.copy(q0); m.rotateY(q * Math.PI / 2 + k); m.position.set(x, GY, z).addScaledVector(SD, len * 0.5 - 6); m.userData.keep = true; m.userData.ph = k * 1.7; sp.root.add(m); anim.shafts.push(m); } } }

  /* ---------- the court: cracked, sunk and overgrown flagstones round the one clear board ---------- */
  { const F = []; for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) { if (Math.abs(i) <= 1 && Math.abs(j) <= 1) continue; const far = Math.max(Math.abs(i), Math.abs(j)); if (rnd() < 0.16 + 0.05 * far) continue; const x = i * PITCH + rr(-1.5, 1.5), z = CZ + j * PITCH + rr(-1.5, 1.5); let near = false; for (const [sx, sz] of SEAT_POS) if (Math.hypot(x - sx, z - sz) < 22) near = true; if (near || Math.hypot(x, z - CZ) > WALL_R - 30) continue; F.push([x, z, PITCH - rr(1.5, 5), PITCH - rr(1.5, 5), rr(-0.5, 0.8), rr(-0.045, 0.045), rr(-0.045, 0.045), rr(-0.05, 0.05), rnd()]); }
    sp.inst(new THREE.BoxGeometry(1, 2.6, 1), new THREE.MeshLambertMaterial({ map: flagT, color: 0xffffff }), F.length, (i, d) => { const f = F[i]; d.position.set(f[0], GY - 0.5 + f[4], f[1]); d.scale.set(f[2], 1, f[3]); d.rotation.set(f[5], f[7], f[6]); }, { colors: i => [0xe6e2d6, 0xcfcabb, 0xbcc4a8, 0xd9d4c4, 0xaab79a][Math.floor(F[i][8] * 5)] });
    // grass and small plants in the joints
    const G2 = []; for (let k = 0; k < 520; k++) { const x = rr(-280, 280), z = CZ + rr(-280, 280); if (Math.abs(x) < BW / 2 + 4 && Math.abs(z - CZ) < BW / 2 + 4) continue; G2.push([Math.round(x / PITCH) * PITCH + PITCH / 2 + rr(-2, 2), z, rr(1.2, 3.4)]); }
    sp.inst(new THREE.ConeGeometry(1, 1, 5), L(0x5f8f4a), G2.length, (i, d) => { const g = G2[i]; d.position.set(g[0], GY + 0.6 + g[2] * 0.4, g[1]); d.scale.set(g[2] * 0.7, g[2], g[2] * 0.7); }, { cast: false, recv: false }); }
  sp.use(stat);
  // the board: one great slab, its nine tiles plain and worn until claimed
  { box(BW + 10, 4, BW + 10, new THREE.MeshLambertMaterial({ map: stone('#77746c', { blocks: 0, moss: 0.3, crack: 8, streak: 0 }) }), 0, BY - 2.05, CZ); box(BW, 4, BW, 0x5f5c55, 0, BY - 2.0, CZ, false);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = sx * (BW / 2 + 1), z = CZ + sz * (BW / 2 + 1); cyl(3.2, 3.8, 5, STN, x, BY + 0.5, z, 8); sph(2.6, STD, x, BY + 4.6, z); } }
  const live = sp.group(true), spots = [], TS = PITCH - 1.6;
  const tileOn = [new THREE.MeshPhongMaterial({ color: 0xf6f2e8, shininess: 70, specular: 0x555555 }), new THREE.MeshPhongMaterial({ color: 0x151517, shininess: 90, specular: 0x666666 }), new THREE.MeshPhongMaterial({ color: 0x8f3a28, shininess: 50, specular: 0x332a22 }), new THREE.MeshPhongMaterial({ color: 0x2f7a56, shininess: 50, specular: 0x223328 })];
  const tilePlain = new THREE.MeshLambertMaterial({ map: tileT }), tileBase = new THREE.MeshLambertMaterial({ map: tileT, color: 0xb9b5a8 }), inlay = PST.map((c, k) => L([0xb9a25a, 0xb9a25a, 0xd9c08a, 0xd9c08a][k]));
  for (let i = 0; i < 9; i++) { const s = spotAt(i), g = new THREE.Group(); g.position.set(s.x, BY, s.z); live.add(g);
    const base = new THREE.Mesh(new THREE.BoxGeometry(TS, 0.3, TS), tileBase); base.position.y = 0.02; base.receiveShadow = true; base.rotation.y = (i * 7 % 4) * Math.PI / 2; g.add(base);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(1, 0.34, 1), L(0x6d6a62)); rim.position.y = 0.06; g.add(rim);
    const tile = new THREE.Mesh(new THREE.BoxGeometry(1, 0.4, 1), tilePlain); tile.position.y = 0.1; tile.receiveShadow = true; tile.rotation.y = (i * 5 % 4) * Math.PI / 2; g.add(tile);
    spots.push({ g, base, rim, tile, own: -2, t: 1 }); }

  /* ---------- the pieces ---------- */
  const PAWN = [[0, 0], [5, 0], [5.2, 1.2], [3.6, 2], [2.2, 5], [1.8, 8], [3, 8.6], [3, 9.4], [1.6, 9.8], [2.2, 10.6], [2.7, 12], [2.2, 13.4], [0, 14.2]];
  const ROOK = [[0, 0], [5.6, 0], [5.8, 1.4], [4.2, 2.4], [3.5, 6], [3.3, 11], [4.6, 12], [4.6, 15.4], [3.5, 15.4], [3.5, 14.2], [0, 14.2]];
  const TEE = [[0, 0], [5.6, 0], [5.8, 1.4], [4.2, 2.4], [3.5, 6], [3.3, 11], [4.6, 12], [4.6, 14.2], [0, 14.2]];
  const BISH = [[0, 0], [5.4, 0], [5.6, 1.3], [3.6, 2.2], [2.2, 6], [1.7, 11], [3, 11.6], [3, 12.4], [1.7, 12.8], [2.5, 14.4], [2.7, 16], [2, 17.8], [0.9, 19.2], [0.7, 19.6], [1, 20.2], [0, 20.8]];
  const QUEEN = [[0, 0], [6, 0], [6.2, 1.4], [4, 2.4], [2.5, 7], [1.9, 14], [3.4, 14.8], [3.4, 15.6], [2, 16], [2.5, 18], [3.6, 20.6], [2.6, 20.8], [1.6, 21.6], [1.1, 22.6], [0, 23.2]];
  const KING = [[0, 0], [6.2, 0], [6.4, 1.5], [4.2, 2.5], [2.7, 7.5], [2.1, 15], [3.6, 15.8], [3.6, 16.7], [2.2, 17.1], [2.6, 19], [3.7, 22.2], [2.8, 22.6], [0, 23]];
  const HEAD = [[0, 0], [1.9, 0.2], [2.6, 1.6], [2.4, 3.2], [1.4, 4.6], [0, 5]];
  // moss on the shoulders and the foot, and a vine or two wound up the stem
  function dress(g, prof, s) { const m = sp.lathe(prof.slice(0, 4).map(p => [p[0] * 1.03, p[1]]), s, mossM, 20); g.add(m); const top = prof[prof.length - 1][1] * s;
    for (let k = 0; k < 3; k++) { const pts = []; const a0 = rr(0, 6.28), turns = rr(1.2, 2.4), h1 = top * rr(0.5, 0.92); for (let t = 0; t <= 1; t += 0.06) { const y = t * h1, rr2 = radAt(prof, y / s) * s + 0.25 * s; pts.push(new THREE.Vector3(Math.cos(a0 + t * turns * 6.28) * rr2, y, Math.sin(a0 + t * turns * 6.28) * rr2)); } const v = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.22 * s, 5), L(0x4a7a3c)); v.castShadow = true; g.add(v); }
    for (let k = 0; k < 5; k++) { const y = top * rr(0.3, 0.95), a = rr(0, 6.28), r2 = radAt(prof, y / s) * s; const b2 = new THREE.Mesh(h.SG, mossM); b2.position.set(Math.cos(a) * r2, y, Math.sin(a) * r2); b2.scale.set(1.1 * s, 0.5 * s, 1.1 * s); g.add(b2); } }
  const radAt = (prof, y) => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][1] && prof[i][1] > prof[i - 1][1]) { const f = (y - prof[i - 1][1]) / (prof[i][1] - prof[i - 1][1]); return prof[i - 1][0] + (prof[i][0] - prof[i - 1][0]) * f; } return prof[prof.length - 2][0]; };
  function piece(prof, k, x, z, s, { rz = 0, rx = 0, ry = 0, sink = 0, cross = false, crown = false, cut = 1 } = {}) { const g = new THREE.Group(); g.position.set(x, gh(x, z) - sink, z); g.rotation.order = 'YXZ'; g.rotation.set(rx, ry, rz); stat.add(g);
    const pr = cut < 1 ? prof.filter(p => p[1] <= prof[prof.length - 1][1] * cut).concat([[0, prof[prof.length - 1][1] * cut]]) : prof; g.add(sp.lathe(pr, s, pieceM[k])); const top = prof[prof.length - 1][1] * s;
    const mk = (geo, px, py, pz) => { const o = new THREE.Mesh(geo, pieceM[k]); o.position.set(px, py, pz); o.castShadow = true; g.add(o); return o; };
    if (cross && cut >= 1) { mk(new THREE.BoxGeometry(0.9 * s, 3.6 * s, 0.9 * s), 0, top + 1.6 * s, 0); mk(new THREE.BoxGeometry(2.8 * s, 0.9 * s, 0.9 * s), 0, top + 2.1 * s, 0); }
    if (crown && cut >= 1) for (let q = 0; q < 8; q++) { const a = q / 8 * 6.283; mk(new THREE.SphereGeometry(0.55 * s, 8, 6), Math.cos(a) * 3.4 * s, 20.9 * s, Math.sin(a) * 3.4 * s); }
    dress(g, pr, s); return g; }
  function knight(k, x, z, s, ry) { const g = new THREE.Group(); g.position.set(x, gh(x, z) - 2, z); g.rotation.y = ry; stat.add(g); const bx = (w, hh, d, px, py, pz, rz = 0, m = pieceM[k]) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w * s, hh * s, d * s), m); o.position.set(px * s, py * s, pz * s); o.rotation.z = rz; o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
    const base = [[0, 0], [5.6, 0], [5.8, 1.4], [4, 2.4], [3.6, 4.4], [0, 4.4]]; g.add(sp.lathe(base, s, pieceM[k], 24)); bx(5, 8, 4.4, 0, 8, 0, -0.12); bx(4.6, 6, 4.2, 0.9, 13.4, 0, -0.42); bx(4.8, 0.8, 4.4, 1.9, 16.1, 0, -0.42, L(STD)); dress(g, base, s);
    const hd = new THREE.Group(); hd.position.set(13 * s, 2.4 * s, 5 * s); hd.rotation.set(0.3, 0.8, 1.2); g.add(hd); for (const [w, hh, d, x2, y2, z2] of [[6.6, 3.6, 3.8, 0, 0, 0], [1, 2, 1, -2.4, 2.4, 1.2], [1, 2, 1, -2.4, 2.4, -1.2], [1.2, 1.2, 4, 2.2, 0.6, 0]]) { const o = new THREE.Mesh(new THREE.BoxGeometry(w * s, hh * s, d * s), pieceM[k]); o.position.set(x2 * s, y2 * s, z2 * s); o.castShadow = true; hd.add(o); } }
  // the four tees: ruined rooks, each in its player's stone
  { const TH = -GY + 0, s = (0 - GY) / 14.2, rt = 4.6 * s;
    sp.tees((k, g) => { const pk = ORDER.indexOf(k), m = sp.lathe(TEE, s, pieceM[pk]); m.position.set(0, GY, rt - 0.6); g.add(m); const base = new THREE.Group(); base.position.copy(m.position); g.add(base); dress(base, TEE, s);
      for (let q = 0; q < 12; q++) { const a = q / 12 * 6.283 + 0.26; if (Math.cos(a) > -0.1 || q === 7) continue; const o = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.4 + (q % 3) * 0.8, 2.4), pieceM[pk]); o.position.set(Math.sin(a) * (rt - 1.3), 1.2 + (q % 3) * 0.4, rt - 0.6 - Math.cos(a) * (rt - 1.3)); o.rotation.y = a; o.castShadow = true; g.add(o); }
      for (let q = 0; q < 5; q++) { const o = new THREE.Mesh(new THREE.BoxGeometry(rr(3, 7), rr(3, 6), rr(3, 7)), pieceM[pk]); o.position.set(rr(-14, 14), GY + 2, rt * 2 + rr(4, 16)); o.rotation.set(rr(0, 1), rr(0, 3), rr(0, 1)); o.castShadow = true; g.add(o); }
      const cap = new THREE.Mesh(new THREE.CircleGeometry(rt - 0.15, 44).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: flagT, color: PST[pk] })); cap.position.set(0, 0.03, rt - 0.6); cap.receiveShadow = true; g.add(cap);
      const rg = new THREE.Mesh(new THREE.RingGeometry(rt - 2.6, rt - 2.2, 44).rotateX(-Math.PI / 2), L(0x6d6a62)); rg.position.set(0, 0.05, rt - 0.6); g.add(rg);
      for (let q = 0; q < 7; q++) { const a = 2.2 + q * 0.33, tf = new THREE.Mesh(new THREE.SphereGeometry(rr(0.5, 1.1), 7, 5), L(0x5f8a4a)); tf.scale.y = 0.35; tf.position.set(Math.sin(a) * (rt - 1.6), 0.1, rt - 0.6 - Math.cos(a) * (rt - 1.6)); g.add(tf); }
      sp.mat(g, 0x4f7a4a); void TH; }); }
  // standing landmarks in the four corners
  { let [x, z] = corner(-1, -1, 165); piece(KING, 0, x, z, 3.0, { rz: 0.17, rx: 0.05, sink: 5, cross: true }); [x, z] = corner(1, -1, 165); piece(QUEEN, 1, x, z, 2.9, { rz: -0.05, sink: 3, crown: true });
    [x, z] = corner(-1, 1, 165); knight(0, x, z, 2.5, face(x, z) + 1.2); [x, z] = corner(1, 1, 165); piece(BISH, 1, x, z, 2.9, { rz: -0.1, sink: 4 }); }
  // more of both armies further out, inside the wall; some broken off short
  for (const [prof, k, x, z, s, o] of [[ROOK, 1, -270, CZ - 80, 3.0, { sink: 6, rz: 0.04 }], [BISH, 0, 276, CZ - 70, 2.6, { sink: 4, rz: -0.09 }], [ROOK, 0, 290, CZ - 250, 3.2, { sink: 8 }], [BISH, 1, -290, CZ - 262, 2.8, { rz: 0.12, sink: 5 }], [KING, 1, 262, CZ + 256, 2.8, { rz: -0.2, sink: 7, cross: true }], [QUEEN, 0, -270, CZ + 246, 2.7, { sink: 6, crown: true }],
    [ROOK, 2, -76, CZ - 290, 2.4, { sink: 9, rz: 0.1 }], [BISH, 3, 82, CZ + 286, 2.4, { sink: 5 }], [QUEEN, 2, 300, CZ + 60, 2.5, { sink: 4, cut: 0.62 }], [KING, 3, -304, CZ + 70, 2.6, { sink: 5, cut: 0.7 }], [BISH, 0, 80, CZ - 300, 2.2, { sink: 3, cut: 0.55 }], [ROOK, 1, -90, CZ + 300, 2.6, { sink: 7, rz: -0.08 }]]) piece(prof, k, x, z, s, o);
  // fallen: a queen on her side, a rook in drums, pawns half buried or toppled, a great head
  piece(QUEEN, 0, -100, CZ - 92, 2.2, { rz: Math.PI / 2 - 0.06, ry: 0.8, sink: -10 });
  for (const [x, z, k, o] of [[90, CZ - 98, 1, { sink: 6, rz: 0.2 }], [-106, CZ + 86, 0, { rz: Math.PI / 2, ry: 1.9, sink: -8 }], [98, CZ + 92, 1, { sink: 14, rz: -0.14 }], [-196, CZ - 12, 1, { sink: 9, rz: 0.3 }], [200, CZ + 14, 0, { sink: 3 }], [-44, CZ - 204, 1, { rz: Math.PI / 2, ry: -0.6, sink: -8 }], [46, CZ + 206, 0, { rz: Math.PI / 2 + 0.1, ry: 2.6, sink: -7 }], [214, CZ - 152, 0, { sink: 11, rz: 0.1 }], [-218, CZ + 150, 1, { sink: 4 }],
    [-206, CZ - 196, 2, { sink: 5, rz: 0.15 }], [210, CZ + 200, 3, { sink: 8 }], [150, CZ - 222, 3, { rz: Math.PI / 2, ry: 0.4, sink: -8 }], [-150, CZ + 226, 2, { sink: 12, rz: -0.2 }]]) piece(PAWN, k, x, z, 2.0, o);
  { const dx = 66, dz = CZ - 68; const drum = (x, z, r, hh, rz, ry) => { const o = add(new THREE.CylinderGeometry(r, r, hh, 22), pieceM[1], x, GY + r * 0.9, z); o.rotation.z = rz; o.rotation.y = ry; }; drum(dx + 16, dz - 24, 11, 16, Math.PI / 2, 0.5); drum(dx + 38, dz - 42, 10.5, 12, Math.PI / 2 + 0.2, 1.3); add(new THREE.CylinderGeometry(12.5, 12.5, 7, 22), pieceM[1], dx, GY + 2, dz); for (let k = 0; k < 6; k++) { const o = box(rr(4, 7), rr(4, 7), rr(4, 7), pieceM[1], dx + 42 + rr(-10, 10), GY + 2, dz - 22 + rr(-12, 12)); o.rotation.set(rr(0, 1), rr(0, 3), 0); } }
  { const g = new THREE.Group(); g.position.set(-70, GY + 7, CZ + 150); g.rotation.set(0.5, 2.2, 1.3); stat.add(g); g.add(sp.lathe(HEAD, 5, pieceM[0], 18)); const cr = new THREE.Mesh(new THREE.BoxGeometry(3, 8, 3), pieceM[0]); cr.position.y = 28; g.add(cr); }
  // broken columns, obelisks and rubble about the court
  for (const [x, z, hh, fall] of [[-64, CZ + 64, 26, 0], [66, CZ + 62, 14, 0], [-176, CZ - 56, 38, 0], [180, CZ + 58, 22, 0], [-60, CZ - 170, 44, 0], [170, CZ - 170, 30, 0], [-168, CZ + 170, 34, 0], [-150, CZ + 20, 0, 1], [120, CZ - 222, 0, 1], [240, CZ - 20, 48, 0], [-240, CZ + 24, 40, 0], [20, CZ + 250, 36, 0], [-24, CZ - 250, 50, 0]]) { const m = new THREE.MeshLambertMaterial({ map: wallT, color: 0xd9d4c4 }); cyl(5.6, 6, 3, STN, x, GY + 1.5, z, 14); if (fall) { const o = add(new THREE.CylinderGeometry(4, 4, 30, 14), m, x + 14, GY + 3.6, z - 6); o.rotation.z = Math.PI / 2; o.rotation.y = 0.6; } else { add(new THREE.CylinderGeometry(3.6, 4.2, hh, 14), m, x, GY + 3 + hh / 2, z); if (hh > 30) { box(12, 3, 12, STN, x, GY + 4.5 + hh, z); box(9, 2, 9, STD, x, GY + 7 + hh, z); } cyl(4.3, 4.5, hh * 0.45, mossM, x, GY + 3 + hh * 0.225, z, 14); } }
  { const R = []; for (let i = 0; i < 150; i++) { const a = rr(0, 6.283), r = rr(66, 380), x = Math.cos(a) * r, z = CZ + Math.sin(a) * r; if (Math.abs(x) < BW / 2 + 6 && Math.abs(z - CZ) < BW / 2 + 6) continue; let near = false; for (const [sx, sz] of SEAT_POS) if (Math.hypot(x - sx, z - sz) < 20) near = true; if (!near) R.push([x, z, rr(1.6, 7), rr(0, 3), rr(-0.4, 0.4), rnd()]); }
    sp.inst(new THREE.BoxGeometry(1, 0.7, 1.2), new THREE.MeshLambertMaterial({ map: flagT, color: 0xffffff }), R.length, (i, d) => { const q = R[i]; d.position.set(q[0], gh(q[0], q[1]) + q[2] * 0.3, q[1]); d.scale.setScalar(q[2]); d.rotation.set(q[4], q[3], q[4] * 0.6); }, { colors: i => [0xe0dccf, 0xc4c0b2, 0xb3bd9f][Math.floor(R[i][5] * 3)] }); }

  /* ---------- the ruined wall with arches, all the way round ---------- */
  { // one bay: a wall 64 m wide with a tall pointed arch through it, in dressed blocks
    const bay = (w, hh, aw, ah) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, hh); s.lineTo(w / 2, hh); s.lineTo(w / 2, 0); s.lineTo(aw / 2, 0); s.lineTo(aw / 2, ah - aw / 2); s.absarc(0, ah - aw / 2, aw / 2, 0, Math.PI, false); s.lineTo(-aw / 2, 0); s.lineTo(-w / 2, 0);
      const g = new THREE.ExtrudeGeometry(s, { depth: 16, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -8); const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + p.getZ(i)) / 40, p.getY(i) / 40); return g; };
    const BAY = bay(64, 80, 30, 58), SOLID = new THREE.BoxGeometry(64, 80, 16); { const uv = SOLID.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.6, uv.getY(i) * 2); }
    const GATE = bay(110, 130, 44, 96), n = 9, bays = [], solids = [], caps = [], ivy = [], rub = [];
    for (let side = 0; side < 4; side++) { const yaw = side * Math.PI / 2, cx = Math.sin(yaw), cz2 = -Math.cos(yaw), tx = Math.cos(yaw), tz = Math.sin(yaw);   // side 0 is north (behind the tee across from yours)
      const at = (u, out = 0) => [cx * (WALL_R + out) + tx * u, CZ + cz2 * (WALL_R + out) + tz * u];
      // the great gate in the middle of each side, with towers either side of it
      { const [x, z] = at(0), y = gh(x, z) - 2, m = new THREE.Mesh(GATE, WM); m.position.set(x, y, z); m.rotation.y = -yaw; m.castShadow = true; m.receiveShadow = true; m.scale.y = [1, 0.86, 0.94, 0.8][side]; stat.add(m);
        for (const s of [-1, 1]) { const [bx, bz] = at(s * 70); const o = add(new THREE.BoxGeometry(34, 170 - (s > 0 ? 40 : 0) - side * 8, 34), WM2, bx, y + (170 - (s > 0 ? 40 : 0) - side * 8) / 2, bz); o.rotation.y = -yaw; for (let q = 0; q < 4; q++) if ((q + side) % 3) { const [mx, mz] = at(s * 70 + (q % 2 ? 11 : -11), q < 2 ? 11 : -11); box(8, 10, 8, STN, mx, y + 175 - (s > 0 ? 40 : 0) - side * 8, mz); } ivy.push([bx - cx * 17.5, y + 60, bz - cz2 * 17.5, 30, 110, yaw]); }
        // a colossal statue niche over the gate: a pawn of each army in turn
        const gy = y + 130 * [1, 0.86, 0.94, 0.8][side]; box(20, 5, 15, STN, x, gy + 2.5, z).rotation.y = -yaw; const st = sp.lathe(PAWN, 0.9, pieceM[side % 2], 16); st.position.set(x, gy + 5, z); stat.add(st); }
      for (let b = -n; b <= n; b++) { if (Math.abs(b) < 2) continue; const u = b * 64 + (b > 0 ? 24 : -24), [x, z] = at(u), y = gh(x, z) - 2, hs = 0.55 + 0.75 * hash(side * 31 + b, 7), kind = hash(b, side * 13 + 3);
        if (kind < 0.14) { for (let q = 0; q < 9; q++) rub.push([x + rr(-28, 28), z + rr(-16, 16), rr(5, 14), rr(0, 3)]); continue; }      // a breach: only rubble
        (kind < 0.62 ? bays : solids).push([x, y, z, yaw, hs]);
        if (hash(b, side) > 0.45) caps.push([x + tx * rr(-20, 20), y + 80 * hs + 3, z + tz * rr(-20, 20), yaw, rr(8, 22)]);
        if (hash(b * 3, side * 5) > 0.35) ivy.push([x - cx * 8.3 + tx * rr(-18, 18), y + 80 * hs - rr(14, 30), z - cz2 * 8.3 + tz * rr(-18, 18), rr(14, 30), rr(26, 60), yaw]);
        if (kind > 0.8) rub.push([x - cx * 22, z - cz2 * 22, rr(6, 12), rr(0, 3)]); } }
    sp.inst(BAY, WM, bays.length, (i, d) => { const b = bays[i]; d.position.set(b[0], b[1], b[2]); d.rotation.y = -b[3]; d.scale.set(1, b[4], 1); });
    sp.inst(SOLID, WM2, solids.length, (i, d) => { const b = solids[i]; d.position.set(b[0], b[1] + 40 * b[4], b[2]); d.rotation.y = -b[3]; d.scale.set(1, b[4], 1); });
    sp.inst(new THREE.BoxGeometry(1, 6, 18), L(STN), caps.length, (i, d) => { const c = caps[i]; d.position.set(c[0], c[1], c[2]); d.rotation.y = -c[3]; d.scale.set(c[4], 1, 1); });
    const ivyT = tex(256, 256, (c, w) => { c.clearRect(0, 0, w, w); for (let k = 0; k < 420; k++) { const x = w / 2 + (Math.random() - 0.5) * w * (0.35 + 0.6 * Math.random()), y = Math.pow(Math.random(), 0.7) * w, r = 5 + Math.random() * 11; if (Math.abs(x - w / 2) > w * 0.5 * (1 - 0.55 * y / w)) continue; c.fillStyle = ['#3f6f38', '#4f8444', '#5a9450', '#356030'][k % 4]; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }); ivyT.wrapS = ivyT.wrapT = THREE.ClampToEdgeWrapping;
    sp.inst(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ map: ivyT, alphaTest: 0.5, side: THREE.DoubleSide }), ivy.length, (i, d) => { const v = ivy[i]; d.position.set(v[0], v[1], v[2]); d.rotation.y = -v[5]; d.scale.set(v[3], v[4], 1); }, { cast: false });
    sp.inst(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ map: flagT }), rub.length, (i, d) => { const q = rub[i]; d.position.set(q[0], gh(q[0], q[1]) + q[2] * 0.4, q[1]); d.scale.set(q[2], q[2] * 0.7, q[2]); d.rotation.y = q[3]; });
    // beyond the wall: a stepped temple (north), a broken aqueduct (east), a great stair and stelae (south), a tower stump (west)
    { const tz2 = CZ - 620, ty = gh(0, tz2) - 4; for (let s = 0; s < 7; s++) add(new THREE.BoxGeometry(300 - s * 38, 26, 220 - s * 28), s % 2 ? WM : WM2, 0, ty + 13 + s * 26, tz2); box(46, 40, 40, WM2, 0, ty + 202, tz2); for (const sx of [-1, 1]) cyl(5, 5, 40, STN, sx * 16, ty + 202, tz2 + 24, 10); box(60, 8, 54, STN, 0, ty + 226, tz2); for (let s = 0; s < 22; s++) box(40, 8.4, 8, STD, 0, ty + 4 + s * 8.3, tz2 + 132 - s * 8.6);
      for (let k = 0; k < 9; k++) { const x = 600, z = CZ - 300 + k * 74, y = gh(x, z) - 3, tall = k === 3 || k === 6 ? 0.45 : 1; box(16, 110 * tall, 22, WM2, x, y + 55 * tall, z); if (tall === 1 && k < 8 && k !== 2 && k !== 5) { const t = add(new THREE.TorusGeometry(29, 8, 6, 14, Math.PI), WM, x, y + 96, z + 37); t.rotation.y = Math.PI / 2; box(16, 14, 74, STN, x, y + 128, z + 37); } }
      { const sz3 = CZ + 600, y = gh(0, sz3) - 3; for (let s = 0; s < 14; s++) box(220 - s * 6, 7, 16, s % 2 ? STN : STD, 0, y + 3.5 + s * 7, sz3 + s * 16); for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { const o = box(18, 70 - k * 10, 6, WM2, sx * (140 + k * 46), y + 35 - k * 5, sz3 + 20 + k * 26); o.rotation.z = sx * 0.05 * k; } }
      { const x = -610, z = CZ + 40, y = gh(x, z) - 3; cyl(46, 54, 120, WM2, x, y + 60, z, 18); cyl(40, 46, 60, WM, x, y + 150, z, 18).scale.set(1, 1, 0.8); for (let q = 0; q < 7; q++) box(12, 16, 12, STN, x + Math.cos(q) * 40, y + 186, z + Math.sin(q) * 34); } } }

  stat.traverse(o => { const g = o.geometry, mt = o.material; if (!g || !mt || mt.map !== wallT || o.isInstancedMesh) return; const uv = g.attributes.uv, q = g.parameters || {}, T = 40;
    if (g.type === 'BoxGeometry') { const dim = [[q.depth, q.height], [q.depth, q.height], [q.width, q.depth], [q.width, q.depth], [q.width, q.height], [q.width, q.height]]; for (let i = 0; i < uv.count; i++) { const d = dim[Math.floor(i / 4)]; uv.setXY(i, uv.getX(i) * d[0] / T, uv.getY(i) * d[1] / T); } }
    else if (g.type === 'CylinderGeometry') { const cu = Math.max(1, Math.round(6.283 * Math.max(q.radiusTop, q.radiusBottom) / T)); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * cu, uv.getY(i) * q.height / T); } });
  const wingG = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.5, 1, 0, 0, 0, 0, 0.5], 3)); g.computeVertexNormals(); return g; })();
  const bird = (hex, size) => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide }), wl = new THREE.Mesh(wingG, m), wr = new THREE.Mesh(wingG, m); wr.scale.x = -1; g.add(wl, wr); const b = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.5, 5), m); b.rotation.x = Math.PI / 2; g.add(b); g.scale.setScalar(size); g.userData = { wl, wr, keep: true }; sp.root.add(g); return g; };
  anim.macaws = [0xc8372d, 0xd8a02a, 0x2f6fb5, 0xc8372d, 0x3f9a55].map((c, k) => { const g = bird(c, 5); g.userData.k = k; return g; });
  anim.burst = [0xc8372d, 0x2f6fb5, 0xd8a02a, 0xf2f2f2, 0xc8372d, 0x3f9a55, 0x2f6fb5].map((c, k) => { const g = bird(c, 4); g.visible = false; g.userData.k = k; return g; }); anim.burstT = 9; anim.burstA = 0;
  anim.flies = [0xf2c84a, 0x6fb5e8, 0xffffff, 0xe8804a, 0xf2c84a, 0xb58ae8, 0x6fb5e8, 0xffffff].map((c, k) => { const g = bird(c, 1.1); g.children[2].visible = false; g.userData.k = k; return g; });
  { const mk = new THREE.Group(); mk.position.set(82, GY + 20.6, CZ - 92); mk.rotation.y = 2.6; mk.scale.setScalar(1.25); mk.userData.keep = true; sp.root.add(mk); const fur = L(0x6a4a34), fc = L(0xd9b996); const bd = new THREE.Mesh(new THREE.SphereGeometry(3.2, 10, 8), fur); bd.scale.set(0.9, 1.2, 0.9); bd.position.y = 3.6; mk.add(bd); const hd = new THREE.Mesh(new THREE.SphereGeometry(2.1, 10, 8), fur); hd.position.set(0, 8.4, 0.6); mk.add(hd); const fa = new THREE.Mesh(new THREE.SphereGeometry(1.4, 8, 6), fc); fa.position.set(0, 8.1, 2.1); fa.scale.z = 0.5; mk.add(fa);
    for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.8, 6, 5), fc); e.position.set(sx * 2.1, 8.8, 0.4); mk.add(e); const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.5, 5, 6), fur); arm.position.set(sx * 2.6, 3.2, 1.2); arm.rotation.z = sx * 0.3; mk.add(arm); const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.6, 3.4, 6), fur); leg.position.set(sx * 1.6, 0.8, 2.4); leg.rotation.x = 1.3; mk.add(leg); }
    const tail = new THREE.Group(); tail.position.set(0, 1, -2.6); mk.add(tail); for (let q = 0; q < 7; q++) { const t = new THREE.Mesh(new THREE.SphereGeometry(0.6, 6, 5), fur); t.position.set(0, -q * 1.25, -Math.sin(q * 0.5) * 1.6); tail.add(t); } anim.monkey = { g: mk, hd, tail }; }
  sp.merge(stat); sp.teeG.forEach(g => sp.merge(g));
  sp.light({ hemi: [0xe4ece6, 0x66764e, 0.52], key: { color: 0xffdca0, int: 0.86, pos: SUN, box: 460, far: 2400 }, fills: [[0xcfe0e8, 0.16, [-400, 300, -400]]] });

  /* ---------- the game ---------- */
  let side = 12.8, aimed = 4, win = null;
  function setSide(m) { side = m; for (const s of spots) { s.tile.scale.set(m, 1, m); s.rim.scale.set(Math.min(TS, m + 1.4), 1, Math.min(TS, m + 1.4)); } sp.aim(sp.ring.visible ? aimed : null, m * 0.82); sp.shadows(); }
  function aim(i) { aimed = i; sp.aim(i, side * 0.82, 0.7); }
  function show(own) { for (let i = 0; i < 9; i++) { const s = spots[i], o = own[i]; if (o === s.own) continue; s.tile.material = o >= 0 ? tileOn[o] : tilePlain; s.rim.material = o >= 0 ? inlay[o] : L(0x6d6a62); s.own = o; s.t = 0; } sp.shadows(); }
  function claim(i, p) { spots[i].t = 0; sp.pop(i, [0xfffbe8, 0x9aa0b8, 0xffb08a, 0x9af0c8][p], { y: 2, dust: 0xcfcabb, size: 2.6 }); sp.pop(i, 0xfff3c4, { y: 7, dust: null, size: 1.5 }); anim.burstT = 0; anim.burstA = Math.atan2(spotAt(i).z - CZ, spotAt(i).x) + 2.2; }
  function finish(line) { win = line ? { line, t: 0 } : null; if (!line) for (const s of spots) { s.tile.position.y = 0.1; s.tile.rotation.x = 0; } if (line) for (const i of line) sp.pop(i, 0xffe9a8, { y: 6, dust: null, size: 3 }); }
  function animate(clock, dt) {
    let moved = false;
    for (let i = 0; i < 9; i++) { const s = spots[i]; if (s.t < 1) { s.t = Math.min(1, s.t + dt * 2.6); const k = s.t; s.tile.position.y = 0.1 + (s.own >= 0 ? 1.6 * Math.sin(k * Math.PI) * (1 - k * 0.3) : 0); s.tile.rotation.x = s.own >= 0 ? (1 - k) * Math.PI : 0; moved = true; }
      else if (win && win.line.includes(i)) { s.tile.position.y = 0.1 + Math.abs(Math.sin(win.t * 4 + i)) * 1.2; moved = true; } }
    if (win) win.t += dt;
    if (anim.falls) for (const f of anim.falls) { const p = f.geometry.attributes.position; for (let k = 0; k < p.count; k++) p.setX(k, (k % 2 ? 0.5 : -0.5) * f.geometry.parameters.width * (1 + 0.08 * Math.sin(clock * 3 + p.getY(k) * 0.05))); p.needsUpdate = true; }
    if (anim.mist) anim.mist.forEach((m, k) => { m.material.opacity = (k >= 10 ? 0.3 : 0.16) + 0.06 * Math.sin(clock * 0.2 + k); const a = m.userData.a + clock * 0.004 * (k % 2 ? 1 : -1); m.position.x = Math.cos(a) * m.userData.r; m.position.z = CZ + Math.sin(a) * m.userData.r; m.rotation.y = -a + Math.PI / 2; });
    if (anim.shafts) for (const m of anim.shafts) m.material.opacity = 0.085 + 0.035 * Math.sin(clock * 0.35 + m.userData.ph);
    const flap = (g, sp2, amp = 0.9) => { const w = Math.sin(clock * sp2 + g.userData.k * 2) * amp; g.userData.wl.rotation.z = w; g.userData.wr.rotation.z = -w; };
    for (const g of anim.macaws) { const k = g.userData.k, a = clock * 0.16 + k * 0.22, R = 300 + k * 14; g.position.set(Math.cos(a) * R, GY + 150 + Math.sin(clock * 0.4 + k) * 16 + k * 5, CZ + Math.sin(a) * R * 0.8); g.rotation.y = -a - Math.PI; flap(g, 7); }
    anim.burstT += dt; for (const g of anim.burst) { const k = g.userData.k, t = anim.burstT - k * 0.12; g.visible = t > 0 && t < 7; if (!g.visible) continue; const a = anim.burstA + (k - 3) * 0.09, d = 250 - t * 95; g.position.set(Math.cos(a) * d + Math.sin(a) * (k - 3) * 8, GY + 40 + t * 26 + Math.sin(t * 2 + k) * 5, CZ + Math.sin(a) * d - Math.cos(a) * (k - 3) * 8); g.rotation.y = -a + Math.PI / 2; flap(g, 11); }
    for (const g of anim.flies) { const k = g.userData.k, a = clock * (0.35 + k * 0.05) + k * 0.8, R = 34 + k * 11; g.position.set(Math.cos(a) * R + Math.sin(clock * 1.3 + k) * 6, GY + 6 + k * 1.4 + Math.sin(clock * 2.1 + k * 2) * 3, CZ + Math.sin(a * 1.2) * R); g.rotation.y = -a; flap(g, 16, 1.2); }
    if (anim.monkey) { anim.monkey.hd.rotation.y = Math.sin(clock * 0.5) * 0.7; anim.monkey.tail.rotation.x = Math.sin(clock * 1.2) * 0.25; }
    if (moved) sp.shadows();
    sp.tick(dt);
  }
  return sp.world({ setPlayers() {}, setSide, show, claim, aim, finish, animate, wide: { pos: [-260, 215, 200], look: [10, BY + 6, CZ - 10] } });
}
