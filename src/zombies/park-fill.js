// The fairground round the fields (global THREE, r147). Rhys, 10 December 2026, with reference pictures of horror
// carnivals: "it just feels like open fields with four rides in it": add a lot more booths and rides, a super slide,
// a zipper, all kinds of rides, game booths (a shooting gallery, ring toss, all those types), circus tents; each
// field's own ride stays the centrepiece of its side.
//
//   const F = addParkFill(ctx);   F.update(t, dt);   F.occupied(x, z, r) → true where something stands
//
// Booths line both edges of every field, facing in (marquee signs with bulbs, striped awnings, what each game has on
// its counter); behind them and in the gaps between the fields stand the rides and tents. Nothing stands inside a
// field (the play), and everything is scenery: nothing is solid for the ball. Lit marquees, bulbs and bunting are
// a few draws: one merged weathered mesh, one sign atlas, one points draw of bulbs, one of pennants.

import { createMerger, canvasTex } from './build-kit.js';
import { YD, halfWidth, toField } from './park-map.js';

const GAMES = ['RING TOSS', 'SHOOTING GALLERY', 'DUCK POND', 'BALLOON DARTS', 'MILK BOTTLES', 'HOOP SHOT', 'SKEE BALL', 'COIN TOSS',
  'FROG BOG', 'WATER RACE', 'BEAN BAGS', 'TIN CANS', 'GUESS YOUR WEIGHT', 'FORTUNES', 'LONGEST DRIVE', 'PUTT PUTT', 'CLOSEST TO THE PIN',
  'PRIZE EVERY TIME', 'BINGO', 'KNOCK EM DOWN'];
const FOOD = ['CORN DOGS', 'FUNNEL CAKE', 'COTTON CANDY', 'POPCORN', 'LEMONADE', 'CANDY APPLES', 'HOT DOGS', 'SNO CONES'];
const RIDES = ['SUPER SLIDE', 'THE ZIPPER', 'DROP ZONE', 'PIRATE SHIP', 'THE SPIDER', 'SCRAMBLER', 'TILT A WHIRL', 'HELTER SKELTER',
  'BUMPER CARS', 'GHOST TRAIN', 'FUN HOUSE', 'TEACUPS', 'HALL OF MIRRORS', 'BIG TOP', 'SIDESHOW', 'WILD MOUSE'];
const SIGNS = [...GAMES, ...FOOD, ...RIDES];
const COLS = 4, ROWS = Math.ceil(SIGNS.length / COLS), CW = 512, CH = 144;
const PAL = [['#8a1e1a', '#e8d090'], ['#1e4a5a', '#f0d27a'], ['#5a2a6a', '#f4c060'], ['#2a5a2a', '#f8e0a0'], ['#9a5a12', '#fff0c8'], ['#20304a', '#ff9a5a'], ['#6a1a3a', '#9ae0ff']];
const AWN = [0x8a1e1a, 0x1e4a6a, 0x5a2a6a, 0x2a5a2a, 0xa86a12, 0x6a1a3a, 0x1e5a5a];
const CREAM = 0xd8ccb0;

function signAtlas() {
  return canvasTex(COLS * CW, ROWS * CH, (g) => {
    g.clearRect(0, 0, COLS * CW, ROWS * CH);
    SIGNS.forEach((name, i) => {
      const x0 = (i % COLS) * CW, y0 = Math.floor(i / COLS) * CH, [bg, fg] = PAL[i % PAL.length];
      // a marquee board: a scalloped top, a border, the name in a showy serif, missing a letter now and then
      g.save(); g.translate(x0, y0);
      g.beginPath(); g.moveTo(6, CH - 6); g.lineTo(6, 46);
      const n = 7; for (let k = 0; k < n; k++) { const a = 6 + (CW - 12) * k / n, b = 6 + (CW - 12) * (k + 1) / n; g.quadraticCurveTo((a + b) / 2, 6 - (k === 3 ? 10 : 0), b, 46); }
      g.lineTo(CW - 6, CH - 6); g.closePath();
      const gr = g.createLinearGradient(0, 0, 0, CH); gr.addColorStop(0, bg); gr.addColorStop(1, '#140c08'); g.fillStyle = gr; g.fill();
      g.lineWidth = 8; g.strokeStyle = fg; g.stroke();
      g.lineWidth = 2; g.strokeStyle = 'rgba(0,0,0,0.6)'; g.stroke();
      const size = Math.min(64, (CW - 60) / (name.length * 0.62)); g.font = `900 ${size}px Georgia, "Times New Roman", serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const gone = name.length > 6 && (i * 7) % 5 === 0 ? 1 + ((i * 3) % (name.length - 2)) : -1;
      const step = g.measureText(name).width / name.length, x = CW / 2 - step * (name.length - 1) / 2;
      name.split('').forEach((ch, k) => { const xx = x + k * step; if (k === gone) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillText(ch, xx, CH * 0.62); return; } g.fillStyle = '#000'; g.fillText(ch, xx + 3, CH * 0.62 + 4); g.fillStyle = fg; g.fillText(ch, xx, CH * 0.62); });
      for (let k = 0; k < 220; k++) { g.fillStyle = `rgba(${20 + Math.random() * 40},${10 + Math.random() * 20},4,${Math.random() * 0.35})`; g.fillRect(Math.random() * CW, 40 + Math.random() * (CH - 46), 2 + Math.random() * 16, 1 + Math.random() * 5); }
      for (let k = 0; k < 5; k++) { g.fillStyle = `rgba(100,46,16,${0.3 + Math.random() * 0.4})`; g.fillRect(Math.random() * CW, 50, 2 + Math.random() * 3, 30 + Math.random() * 60); }
      g.restore();
    });
  });
}
let _glowT = null, _poolT = null;
const glowTex = () => _glowT || (_glowT = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.22, 'rgba(255,240,210,0.75)'); gr.addColorStop(1, 'rgba(255,200,140,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }, { srgb: false }));
const poolTex = () => _poolT || (_poolT = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }, { srgb: false }));

// bulbs as one points draw: each with its own flicker (a third dying), or chasing round a ride (aI its place in the chase)
function bulbPoints(list, U, { size = 0.9, chase = false } = {}) {
  const n = list.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), ph = new Float32Array(n * 2), c = new THREE.Color();
  list.forEach((b, i) => { pos.set([b[0], b[1], b[2]], i * 3); c.setHex(b[3]); col.set([c.r, c.g, c.b], i * 3); ph[i * 2] = b[4] != null ? b[4] : Math.random(); ph[i * 2 + 1] = b[5] != null ? b[5] : (Math.random() < 0.3 ? 1 : 0); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aPh', new THREE.BufferAttribute(ph, 2));
  const m = new THREE.PointsMaterial({ size, map: glowTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }); // bulbs glow through the fog
  m.onBeforeCompile = sh => {
    sh.uniforms.uT = U.uT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aPh; uniform float uT;')
      .replace('#include <color_vertex>', chase ? `#include <color_vertex>
float fl = step(0.45, fract(aPh.x / 4.0 - uT * 1.4)) * 0.85 + 0.15;
fl *= 1.0 - 0.9 * step(0.94, fract(sin(floor(uT * 8.0) + aPh.x * 7.0) * 4375.5));
fl *= 0.3 + 0.7 * smoothstep(-0.9, -0.6, sin(uT * 0.27 + aPh.y * 3.0));
vColor *= fl;` : `#include <color_vertex>
float fl = 0.82 + 0.18 * sin(uT * (6.0 + aPh.x * 11.0) + aPh.x * 40.0);
if (aPh.y > 0.5) { float stut = step(0.45, fract(sin(floor(uT * 15.0 + aPh.x * 99.0)) * 4375.5)); fl *= sin(uT * (0.5 + aPh.x) + aPh.x * 30.0) > 0.4 ? stut : 1.0; fl *= smoothstep(-0.98, -0.75, sin(uT * 0.21 + aPh.x * 17.0)); }
vColor *= fl;`)
      .replace('gl_PointSize = size;', 'gl_PointSize = size * (0.35 + 0.65 * fl);');
  };
  m.customProgramCacheKey = () => chase ? 'fillChase' : 'fillBulbs';
  const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
}
// stripes round a cylinder or cone: colour each triangle by the angle of its centre
function striped(geo, n, c1, c2) {
  const g = geo.toNonIndexed(), p = g.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color(c1), b = new THREE.Color(c2);
  for (let i = 0; i < p.count; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    const k = Math.floor((Math.atan2(z, x) + Math.PI) / (Math.PI * 2) * n) % 2, c = k ? a : b;
    for (let j = 0; j < 3; j++) col.set([c.r, c.g, c.b], (i + j) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.dispose(); return g;
}

export function addParkFill(ctx) {
  const { root, map, frames, groundRaw, at, headingOf, B, rides, lowq, mat, R } = ctx;
  const U = { uT: { value: 0 } };
  const m = createMerger(), dark = createMerger();
  const bulbs = [], pools = [], signQuads = [], pennants = [], updates = [], spots = [];
  const occupied = (x, z, r) => spots.some(s => Math.hypot(s[0] - x, s[1] - z) < s[2] + r);
  const inField = (x, z, pad) => map.fields.some(f => { const { d, l } = toField(frames[f.id], x, z); return d > -3 && d < f.length + 4 && Math.abs(l) < halfWidth(f, Math.max(0, d)) + pad; });
  const nearBuilding = (x, z, mm) => x > B.x0 - mm && x < B.x1 + mm && z > B.z0 - mm && z < B.z1 + mm;
  const rideXZ = Object.values(rides || {}).map(r => [r.g.position.x, r.g.position.z]);
  const clearAt = (x, z, r) => !occupied(x, z, r) && !nearBuilding(x, z, 26 + r) && !rideXZ.some(p => Math.hypot(p[0] - x, p[1] - z) < 26 + r)
    && [0, 1, 2, 3, 4, 5, 6, 7].every(k => !inField(x + Math.cos(k * 0.785) * r, z + Math.sin(k * 0.785) * r, 1.5)) && !inField(x, z, 1.5);
  // local → world, facing yaw (local +z forward, +x right)
  const L = (p, yaw) => (u, y, v) => [p[0] + Math.cos(yaw) * u + Math.sin(yaw) * v, p[1] + y, p[2] - Math.sin(yaw) * u + Math.cos(yaw) * v];
  const yawFacing = (fx, fz) => Math.atan2(fx, fz);

  /* ---------- the game booths and food stands along every field's edges ---------- */
  const outer = m, K = 1.45; // booths built at their origin, then placed half as big again: a 6 m front, a 2 m marquee
  function booth(p, yaw, kind, lit) {
    const m = createMerger(), P = (u, y, v) => [u, y, v], PW = (u, y, v) => L(p, yaw)(u * K, y * K, v * K), W = 4.2, D = 3, ci = Math.floor(R() * AWN.length), c1 = AWN[ci], wood = [0x3a2c22, 0x2e2620, 0x40302a][Math.floor(R() * 3)];
    const sag = (R() - 0.5) * 0.08;
    m.box(W, 0.3, D, 0x2a2420, ...P(0, 0.15, 0), 0, yaw, 0);
    m.box(W, 2.8, 0.12, wood, ...P(0, 1.55, -D / 2), 0, yaw, 0);
    for (const s of [-1, 1]) m.box(0.12, 2.8, D, wood, ...P(s * W / 2, 1.55, 0), 0, yaw, 0);
    m.box(W + 0.3, 0.15, D + 0.5, 0x262220, ...P(0, 3.0, -0.1), -0.12, yaw, sag);
    m.box(W, 1.0, 0.35, c1, ...P(0, 0.65, D / 2 - 0.2), 0, yaw, 0); m.box(W + 0.1, 0.08, 0.5, CREAM, ...P(0, 1.18, D / 2 - 0.2), 0, yaw, 0);
    for (let k = 0; k < 7; k++) m.box(W / 7 - 0.02, 0.05, 1.3, k % 2 ? c1 : CREAM, ...P(-W / 2 + (k + 0.5) * W / 7, 2.72 - (k === 3 && R() < 0.3 ? 0.4 : 0), D / 2 + 0.45), 0.38, yaw, 0);
    // what's on the counter and the back wall, by the game
    if (kind === 'SHOOTING GALLERY' || kind === 'KNOCK EM DOWN') { for (let r2 = 0; r2 < 3; r2++) for (let k = 0; k < 8; k++) m.box(0.22, 0.2, 0.06, r2 === 1 ? 0xd8b030 : 0x8a8a88, ...P(-1.6 + k * 0.46 + (r2 % 2) * 0.2, 1.5 + r2 * 0.45, -D / 2 + 0.12), 0, yaw, 0); for (const s of [-1, 1]) m.beam(P(s * 1.2, 1.25, D / 2 - 0.2), P(s * 1.1, 1.35, D / 2 - 0.9), 0.04, 0x2a2a2a); }
    else if (kind === 'RING TOSS' || kind === 'MILK BOTTLES' || kind === 'TIN CANS') { for (let r2 = 0; r2 < 4; r2++) for (let k = 0; k < 7; k++) m.cyl(0.06, 0.08, 0.3, 6, kind === 'TIN CANS' ? 0x9a9a92 : r2 % 2 ? 0x2a6a3a : 0x6a9a8a, ...P(-1.3 + k * 0.43, 1.28 + r2 * 0.05, 0.4 - r2 * 0.4)); }
    else if (kind === 'DUCK POND' || kind === 'WATER RACE' || kind === 'FROG BOG') { m.box(W - 0.6, 0.35, 1.2, 0x1a3a5a, ...P(0, 1.2, 0.3), 0, yaw, 0); for (let k = 0; k < 9; k++) m.box(0.2, 0.15, 0.25, kind === 'FROG BOG' ? 0x3a8a2a : 0xe0c020, ...P(-1.5 + k * 0.38, 1.42, 0.1 + (k % 2) * 0.35), 0, yaw + k, 0); }
    else if (kind === 'BALLOON DARTS') { for (let r2 = 0; r2 < 4; r2++) for (let k = 0; k < 9; k++) if (R() < 0.7) m.add(new THREE.SphereGeometry(0.13, 6, 5), [0x9a2a2a, 0x2a4a9a, 0xb09a2a, 0x2a7a3a][(k + r2) % 4], ...P(-1.7 + k * 0.42, 1.4 + r2 * 0.36, -D / 2 + 0.18)); }
    else if (kind === 'HOOP SHOT') { m.box(1.4, 0.9, 0.06, 0xd8d0c0, ...P(0, 2.2, -D / 2 + 0.2), 0, yaw, 0); m.add(new THREE.TorusGeometry(0.25, 0.025, 5, 12), 0xc85a1a, ...P(0, 1.85, -D / 2 + 0.5), Math.PI / 2, yaw, 0); }
    else if (kind === 'LONGEST DRIVE' || kind === 'PUTT PUTT' || kind === 'CLOSEST TO THE PIN') { m.box(W - 0.6, 0.06, 1.6, 0x2a5a2a, ...P(0, 1.22, 0.1), 0, yaw, 0); m.beam(P(1, 1.25, 0), P(1, 2.0, 0), 0.02, 0xd8d0c0); m.box(0.3, 0.2, 0.01, 0xc82a2a, ...P(1.15, 1.9, 0), 0, yaw, 0); }
    else if (FOOD.includes(kind)) { // a food stand: a service window and a giant prop on the roof
      m.box(W - 0.8, 1.2, 0.06, 0x0a0806, ...P(0, 1.85, D / 2 - 0.05), 0, yaw, 0);
      if (kind === 'CORN DOGS' || kind === 'HOT DOGS') { m.cyl(0.35, 0.35, 2.4, 10, 0xb06a2a, ...P(0, 4.9, -0.2), 0, 0, Math.PI / 2 - 0.3); m.cyl(0.05, 0.05, 1.0, 5, 0xd8c090, ...P(1.3, 5.3, -0.2), 0, 0, Math.PI / 2 - 0.3); }
      else if (kind === 'COTTON CANDY' || kind === 'SNO CONES') { m.cyl(0.05, 0.4, 1.4, 10, 0xd8c090, ...P(0, 4.4, -0.2)); m.add(new THREE.SphereGeometry(0.85, 10, 8), kind === 'SNO CONES' ? 0x3a8ac8 : 0xd87aa8, ...P(0, 5.5, -0.2)); }
      else if (kind === 'POPCORN') { m.cyl(0.8, 0.6, 1.4, 12, 0xc82a2a, ...P(0, 4.4, -0.2)); m.add(new THREE.SphereGeometry(0.75, 10, 6), 0xf0e4b0, ...P(0, 5.15, -0.2)); }
      else { m.cyl(0.55, 0.45, 1.3, 10, 0xe8c040, ...P(0, 4.35, -0.2)); }
    }
    // prizes hanging inside on the walls: faded bears, every booth but the food
    if (!FOOD.includes(kind)) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const col = [0x8a5a62, 0x4a5a7a, 0x8a7a4a, 0x4a6a4a][(k + (s > 0 ? 1 : 0)) % 4]; m.add(new THREE.SphereGeometry(0.18, 6, 5), col, ...P(s * (W / 2 - 0.25), 2.25 - k * 0.15, -0.8 + k * 0.7)); m.add(new THREE.SphereGeometry(0.12, 6, 5), col, ...P(s * (W / 2 - 0.25), 2.5 - k * 0.15, -0.8 + k * 0.7)); }
    // the marquee sign, its bulbs, and the bulbs along the awning's edge
    for (const s of [-1, 1]) m.box(0.1, 1.4, 0.1, 0x1e1a16, ...P(s * W * 0.48, 3.65, D / 2 + 0.02), 0, yaw, 0);
    signQuads.push({ P: PW, w: W * 1.08, h: W * 1.08 * CH / CW, y: 3.55, v: D / 2 + 0.08, i: SIGNS.indexOf(kind), lit });
    const bc = [0xffc070, 0xffe0a0, 0xff9a6a][Math.floor(R() * 3)];
    if (lit) {
      for (let k = 0; k <= 12; k++) { const u = -W * 0.52 + W * 1.04 * k / 12; bulbs.push([...PW(u, 3.55 + W * 1.08 * CH / CW / 2 + 0.06 - Math.abs(u) * 0.05, D / 2 + 0.14), bc]); }
      for (let k = 0; k <= 8; k++) bulbs.push([...PW(-W / 2 + W * k / 8, 2.42, D / 2 + 1.05), bc]);
      const q = PW(0, 0, D / 2 + 3); pools.push([q[0], q[2], 8, 0xffa860]);
    } else if (R() < 0.5) for (let k = 0; k < 3; k++) bulbs.push([...PW(-W / 2 + R() * W, 2.42, D / 2 + 1.05), bc, R(), 1]); // a few left, stuttering
    outer.add(m.mesh(null).geometry, null, p[0], p[1], p[2], 0, yaw, 0, new THREE.Vector3(K, K, K));
  }
  const ROWS = [];
  { const c = at('midway', 98, 31); spots.push([c[0], c[2], 6]); } // the stall whose roof came down (park-art.js)
  for (const f of map.fields) for (const s of [-1, 1]) {
    const fr = frames[f.id];
    for (let d = 26 + R() * 6; d < f.length + 4; d += 9 + R() * 5) {
      if (R() < 0.12) { d += 6; continue; } // a gap now and then
      // just inside the field's edge, so they frame the view
      const l = s * (halfWidth(f, Math.min(d, f.length)) - 2.5 + R() * 2), [x, z] = [fr.o[0] + (fr.dir[0] * d + fr.side[0] * l) * YD, fr.o[1] + (fr.dir[1] * d + fr.side[1] * l) * YD];
      if (occupied(x, z, 4.4) || nearBuilding(x, z, 18)) continue;
      const fx = -s * fr.side[0], fz = -s * fr.side[1], yaw = yawFacing(fx, fz) + (R() - 0.5) * 0.12, y = groundRaw(x, z);
      const kind = R() < 0.25 ? FOOD[Math.floor(R() * FOOD.length)] : GAMES[Math.floor(R() * GAMES.length)];
      booth([x, y, z], yaw, kind, R() < 0.68);
      spots.push([x, z, 4.4]); ROWS.push({ f: f.id, s, d, x, z, y, yaw });
    }
  }
  // the second row's lamp posts: a lantern every few booths, lit or dead
  ROWS.forEach((b, i) => { if (i % 3) return; const P = L([b.x, b.y, b.z], b.yaw); m.cyl(0.08, 0.11, 5, 6, 0x1e2024, ...P(3.8, 2.5, 5)); m.cyl(0.24, 0.16, 0.45, 8, 0x2a2420, ...P(3.8, 5.15, 5)); if (R() < 0.6) { bulbs.push([...P(3.8, 5.15, 5), 0xffd8a0]); const q = P(3.8, 0, 5); pools.push([q[0], q[2], 6, 0xffc080]); } });
  // bunting: pennants on a sagging line from sign to sign down each row
  const byRow = {}; for (const b of ROWS) (byRow[b.f + b.s] = byRow[b.f + b.s] || []).push(b);
  for (const list of Object.values(byRow)) for (let i = 1; i < list.length; i++) {
    const a = L([list[i - 1].x, list[i - 1].y, list[i - 1].z], list[i - 1].yaw)(0, 6.6, 2.4), b = L([list[i].x, list[i].y, list[i].z], list[i].yaw)(0, 6.6, 2.4);
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]); if (len > 22) continue;
    for (let k = 0; k <= len / 0.9; k++) { const u = k / (len / 0.9); pennants.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 1.1 * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u, Math.atan2(b[0] - a[0], b[2] - a[2])]); }
  }
  // and a few strings high across the Midway and the Carousel plaza
  for (const [fid, ds] of [['midway', [40, 165, 190]], ['carousel', [35, 70, 128]], ['coaster', [40]], ['ferris', [45, 100]]]) for (const d of ds) {
    const f = map.fields.find(o => o.id === fid), hw = halfWidth(f, d) + 4.5, a = at(fid, d, -hw, 8.5), b = at(fid, d + 6, hw, 8.5), len = Math.hypot(b[0] - a[0], b[2] - a[2]);
    for (let k = 0; k <= len / 0.9; k++) { const u = k / (len / 0.9); pennants.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 3.5 * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u, Math.atan2(b[0] - a[0], b[2] - a[2])]); }
    for (const e of [a, b]) m.cyl(0.08, 0.12, e[1] - groundRaw(e[0], e[2]) + 0.3, 6, 0x2a2c30, e[0], (e[1] + groundRaw(e[0], e[2])) / 2, e[2]);
  }

  /* ---------- the rides and tents behind the booths and in the gaps ---------- */
  const parts = []; // moving parts: { g, update(t, dt) }
  const grp = (p, yaw) => { const g = new THREE.Group(); g.position.set(p[0], p[1], p[2]); g.rotation.y = yaw; root.add(g); return g; };
  const sub = (build, material = mat) => { const mm = createMerger(); build(mm); const me = mm.mesh(material); me.castShadow = true; me.receiveShadow = true; return me; };
  const ride = {
    // a super slide: a stair tower and four wavy lanes coming down toward the field
    superslide(p, yaw) { const P = L(p, yaw); m.box(4, 13, 4, 0x3a3e44, ...P(0, 6.5, -14), 0, yaw, 0); m.box(5, 2.4, 5, 0xc8a040, ...P(0, 14.2, -14), 0, yaw, 0);
      for (let k = 0; k < 4; k++) for (let i = 0; i < 26; i++) { const u0 = i / 26, u1 = (i + 1) / 26, y = u => 12.5 * (1 - u) + 1.3 * Math.sin(u * Math.PI * 4) * (1 - u) + 0.4, v = u => -12 + u * 26; const a = P(-2.1 + k * 1.4, y(u0), v(u0)), b = P(-2.1 + k * 1.4, y(u1), v(u1)); m.beam(a, b, 0.62, [0xd8b030, 0xc82a2a, 0x2a6ac8, 0x3a9a3a][k], 4); }
      for (let i = 0; i < 6; i++) m.beam(P(-2.8, 0, -10 + i * 4), P(-2.8, Math.max(0.5, 12.5 * (1 - (i * 4 + 2) / 26)), -10 + i * 4), 0.12, 0x2a2a2a);
      for (let k = 0; k < 14; k++) bulbs.push([...P(-2.5 + k * 0.38, 15.5, -11.4), 0xffd070]);
      for (const k of [0, 4]) for (let i = 0; i <= 26; i += 2) { const u = i / 26; bulbs.push([...P(-2.8 + k * 1.4, 12.5 * (1 - u) + 1.3 * Math.sin(u * Math.PI * 4) * (1 - u) + 1.1, -12 + u * 26), 0xffe0a0]); } signQuads.push({ P, w: 6, h: 6 * CH / CW, y: 15.6, v: -11.4, i: SIGNS.indexOf('SUPER SLIDE'), lit: true }); },
    // the zipper: a tall boom turning end over end on its tower, cages round its edge
    zipper(p, yaw) { const P = L(p, yaw); m.box(9, 1.2, 3, 0x2a3a5a, ...P(0, 0.6, 0), 0, yaw, 0); for (const s of [-1, 1]) m.beam(P(s * 3, 1, 0), P(0, 12, 0), 0.35, 0x3a3e44);
      const g = grp(P(0, 12, 0), yaw); const boom = new THREE.Group(); g.add(boom);
      boom.add(sub(mm => { mm.box(1.4, 22, 0.8, 0x6a2a2a, 0, 0, 0); for (let k = -4; k <= 4; k++) if (k) mm.box(2.0, 1.6, 1.6, k % 2 ? 0x2a6a8a : 0xd8b030, k > 0 ? 1.7 : -1.7, k * 2.3, 0.4); }));
      const zb = []; for (let k = -5; k <= 5; k++) zb.push([0, k * 2.0, 0.5, 0xff6a3a, k, 0]);
      const zp = bulbPoints(zb, U, { size: 1.0, chase: true }); boom.add(zp);
      parts.push({ update: (t, dt) => { boom.rotation.z += dt * 0.35; } }); },
    // a drop tower: the car climbs slowly and lets go
    droptower(p, yaw) { const P = L(p, yaw), H = 42; m.box(2.2, H, 2.2, 0x3a3e44, ...P(0, H / 2, 0), 0, yaw, 0); m.box(3.4, 1.6, 3.4, 0x6a2a2a, ...P(0, H + 0.8, 0), 0, yaw, 0); m.cyl(4, 4.5, 1.2, 12, 0x2a2a2a, ...P(0, 0.6, 0));
      for (let k = 0; k < 40; k++) for (const [a, b] of [[1.15, 1.15], [-1.15, 1.15], [1.15, -1.15], [-1.15, -1.15]]) bulbs.push([...P(a, 2 + k * 1.0, b), k % 2 ? 0xff5a3a : 0xffd070, k / 40, 0]);
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; bulbs.push([...P(Math.cos(a) * 1.9, H + 1.7, Math.sin(a) * 1.9), 0xff3a2a]); }
      const car = grp(P(0, 2, 0), yaw); car.add(sub(mm => { mm.cyl(2.6, 2.6, 1.0, 12, 0xc8a030, 0, 0, 0); for (let k = 0; k < 8; k++) mm.box(0.6, 1.2, 0.6, 0x1a1a1a, Math.cos(k * 0.785) * 2.4, -0.5, Math.sin(k * 0.785) * 2.4); }));
      const S = { y: 2, phase: 0, t: R() * 10 };
      parts.push({ update: (t, dt) => { S.t += dt; const c = S.t % 26; const y = c < 16 ? 2 + (H - 6) * (c / 16) : c < 19 ? H - 4 : c < 20 ? Math.max(2, H - 4 - (H - 6) * Math.pow(c - 19, 2) * 1.6) : 2; car.position.y = p[1] + y; } }); },
    // a pirate ship swinging on its A-frame
    pirate(p, yaw) { const P = L(p, yaw); for (const s of [-1, 1]) { m.beam(P(-4, 0, s * 3), P(0, 11, s * 1.2), 0.3, 0x5a2a2a); m.beam(P(4, 0, s * 3), P(0, 11, s * 1.2), 0.3, 0x5a2a2a); }
      const g = grp(P(0, 11, 0), yaw); const sw = new THREE.Group(); g.add(sw);
      sw.add(sub(mm => { for (const s of [-1, 1]) mm.beam([0, 0, s * 1.1], [0, -7.5, s * 1.1], 0.18, 0x3a3e44); mm.box(12, 2.2, 3.2, 0x4a2a1a, 0, -8.5, 0); mm.box(12.6, 0.4, 3.4, 0xc8a040, 0, -7.4, 0); mm.box(2.2, 3, 3, 0x4a2a1a, -6.2, -7.3, 0, 0, 0, 0.3); mm.box(2.2, 3, 3, 0x4a2a1a, 6.2, -7.3, 0, 0, 0, -0.3); mm.beam([0, -7.2, 0], [0, -1.5, 0], 0.1, 0x2a1a10); mm.box(2.6, 1.8, 0.05, 0x1a1a1a, 0, -3.8, 0); }));
      const pb = []; for (let k = 0; k <= 20; k++) pb.push([-6 + k * 0.6, -7.2, 1.75, k % 2 ? 0xffd070 : 0xff5a3a, k, 0]); sw.add(bulbPoints(pb, U, { size: 1.2, chase: true }));
      for (let k = 0; k <= 12; k++) { const a = P(-4 + 4 * k / 12, 11 * k / 12, 0); bulbs.push([...a, 0xffc060]); const b = P(4 - 4 * k / 12, 11 * k / 12, 0); bulbs.push([...b, 0xffc060]); }
      parts.push({ update: t => { sw.rotation.z = 0.55 * Math.sin(t * 0.9); } }); },
    // the spider: a hub with eight arms, cars on their ends
    spider(p, yaw) { const P = L(p, yaw); m.cyl(5, 5.5, 0.8, 16, 0x2a2a2a, ...P(0, 0.4, 0)); m.cyl(0.8, 1.2, 5, 10, 0x5a2a6a, ...P(0, 2.9, 0));
      const g = grp(P(0, 5.2, 0), yaw), spin = new THREE.Group(); g.add(spin);
      spin.add(sub(mm => { for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, x = Math.cos(a) * 7, z = Math.sin(a) * 7; mm.beam([0, 0, 0], [x, -2.2 + (k % 2) * 1.2, z], 0.22, 0x5a2a6a); mm.add(new THREE.SphereGeometry(1.0, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), [0xd8b030, 0x2a8a6a][k % 2], x, -3.4 + (k % 2) * 1.2, z, Math.PI); } }));
      const sb = []; for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; sb.push([Math.cos(a) * 1.4, 0.4, Math.sin(a) * 1.4, 0xb08aff, k, 0]); } spin.add(bulbPoints(sb, U, { size: 0.8, chase: true }));
      parts.push({ update: (t, dt) => { spin.rotation.y += dt * 0.25; } }); },
    // the scrambler: three arms of four cars, standing still
    scrambler(p, yaw) { const P = L(p, yaw); m.cyl(9, 9, 0.3, 20, 0x2a2420, ...P(0, 0.15, 0)); m.cyl(0.6, 0.8, 4, 8, 0x3a3e44, ...P(0, 2, 0)); for (let k = 0; k < 30; k++) { const a = k / 30 * Math.PI * 2; bulbs.push([...P(Math.cos(a) * 9, 0.4, Math.sin(a) * 9), k % 2 ? 0x7ad8ff : 0xffd070]); } for (let k = 0; k < 8; k++) bulbs.push([...P(0, 4.1 + k * 0.01, 0), 0xffe0a0]);
      for (let k = 0; k < 3; k++) { const a = k * 2.094 + R(), x = Math.cos(a) * 4.5, z = Math.sin(a) * 4.5; m.beam(P(0, 3.6, 0), P(x, 2.8, z), 0.2, 0x3a3e44); for (let j = 0; j < 4; j++) { const b = j * 1.57 + R(); m.box(1.3, 0.9, 1.1, [0xc82a2a, 0x2a6ac8, 0xd8b030][k], ...P(x + Math.cos(b) * 2.2, 0.8, z + Math.sin(b) * 2.2), 0, b, 0); } } },
    // a tilt-a-whirl: an undulating platform and shell cars
    tilt(p, yaw) { const P = L(p, yaw); m.cyl(8.5, 8.8, 0.8, 24, 0x5a3a2a, ...P(0, 0.4, 0)); m.cyl(8.2, 8.2, 0.12, 24, 0xc8a040, ...P(0, 0.85, 0)); m.cyl(0.4, 0.5, 7, 8, 0x3a3e44, ...P(0, 3.5, 0)); m.add(striped(new THREE.ConeGeometry(3.5, 2.2, 14), 14, 0xc82a2a, CREAM), null, ...P(0, 7.6, 0)); for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2; bulbs.push([...P(Math.cos(a) * 8.6, 0.9, Math.sin(a) * 8.6), k % 2 ? 0xff7a4a : 0xffe0a0]); } for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; bulbs.push([...P(Math.cos(a) * 3.5, 6.5, Math.sin(a) * 3.5), 0xffd070]); }
      for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, x = Math.cos(a) * 5.5, z = Math.sin(a) * 5.5; m.add(new THREE.SphereGeometry(1.4, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), [0x9a2a3a, 0x2a5a9a, 0xd8a030, 0x2a8a5a][k % 4], ...P(x, 0.9, z), 0, a, 0.4); m.box(1.6, 0.5, 1.6, 0x1a1a1a, ...P(x, 1.1, z), 0, a, 0); } },
    // a helter skelter: a striped tower with the slide wound round it
    helter(p, yaw) { const P = L(p, yaw); m.add(striped(new THREE.CylinderGeometry(1.8, 3, 14, 16, 1), 16, 0xc82a2a, CREAM), null, ...P(0, 7, 0)); m.add(striped(new THREE.ConeGeometry(2.4, 3.5, 16), 16, 0xc82a2a, CREAM), null, ...P(0, 15.7, 0));
      for (let i = 0; i < 48; i++) { const a = i * 0.3, r = 3.3 - i * 0.02, y = 13 - i * 0.26; m.box(1.4, 0.2, 1.3, 0xd8b030, ...P(Math.cos(a) * r, y, Math.sin(a) * r), 0, -a + yaw, -0.2); if (i % 2 === 0) bulbs.push([...P(Math.cos(a) * (r + 0.8), y + 0.3, Math.sin(a) * (r + 0.8)), 0xffd070]); }
      m.beam(P(0, 17.4, 0), P(0, 19.5, 0), 0.05, 0x2a2a2a); pennants.push([...P(0.4, 19.2, 0), yaw]); bulbs.push([...P(0, 17.6, 0), 0xffd070]); },
    // bumper cars under a roof on posts, lights round its edge
    bumper(p, yaw) { const P = L(p, yaw); m.box(18, 0.3, 12, 0x3a3a3a, ...P(0, 0.15, 0), 0, yaw, 0); m.box(19, 0.6, 13, 0x2a3a6a, ...P(0, 5.2, 0), 0, yaw, 0);
      for (const [u, v] of [[-9, -6], [9, -6], [-9, 6], [9, 6], [0, -6], [0, 6]]) m.box(0.4, 5, 0.4, 0xc8a040, ...P(u, 2.6, v), 0, yaw, 0);
      for (let k = 0; k < 10; k++) { m.box(1.6, 0.7, 2.2, [0xc82a2a, 0x2a6ac8, 0xd8b030, 0x3a9a3a][k % 4], ...P(-7 + R() * 14, 0.6, -4.5 + R() * 9), 0, R() * 6, 0); }
      for (let k = 0; k <= 24; k++) bulbs.push([...P(-9.5 + k * 19 / 24, 5.6, 6.6), k % 2 ? 0xffd070 : 0xff6a4a, k, 0]);
      signQuads.push({ P, w: 7, h: 7 * CH / CW, y: 6.7, v: 6.6, i: SIGNS.indexOf('BUMPER CARS'), lit: true }); },
    // the ghost train: a crooked dark front, its sign, a skull over the doors
    ghost(p, yaw) { const P = L(p, yaw); m.box(16, 7, 9, 0x241e28, ...P(0, 3.5, 0), 0, yaw, 0.02); m.box(16.5, 1.2, 9.5, 0x3a1e2a, ...P(0, 7.4, 0), 0, yaw, -0.04);
      for (const u of [-4, 4]) m.box(3, 3.4, 0.3, 0x050505, ...P(u, 1.9, 4.55), 0, yaw, 0); m.add(new THREE.SphereGeometry(1.6, 10, 8), 0xd8d0bc, ...P(0, 6.2, 4.6));
      for (const u of [-0.55, 0.55]) bulbs.push([...P(u, 6.4, 6.2), 0x7aff5a, R(), 1]);
      for (let i = 0; i < 20; i++) { const a = i / 19; m.box(0.25, 0.25, 0.25, 0x3a3a3a, ...P(-8 + a * 16, 0.2, 6 + Math.sin(a * 9) * 0.6), 0, yaw, 0); }
      signQuads.push({ P, w: 9, h: 9 * CH / CW, y: 8.9, v: 4.8, i: SIGNS.indexOf('GHOST TRAIN'), lit: true }); },
    // the fun house: a striped front, its rolling barrel at the door
    funhouse(p, yaw) { const P = L(p, yaw); m.box(14, 8, 8, 0x5a2a5a, ...P(0, 4, 0), 0, yaw, 0); for (let k = 0; k < 7; k++) m.box(2, 8, 0.1, k % 2 ? 0xd8b030 : 0x5a2a5a, ...P(-6 + k * 2, 4, 4.05), 0, yaw, 0);
      const g = grp(P(0, 1.6, 5.2), yaw), barrel = new THREE.Group(); g.add(barrel); barrel.add(sub(mm => mm.add(striped(new THREE.CylinderGeometry(1.6, 1.6, 4, 16, 1, true), 8, 0xc82a2a, CREAM), null, 0, 0, 0, Math.PI / 2, 0, 0)));
      parts.push({ update: (t, dt) => { barrel.rotation.z += dt * 0.5; } });
      for (let k = 0; k <= 16; k++) bulbs.push([...P(-7 + k * 14 / 16, 8.2, 4.2), 0xffe0a0, k, 0]);
      signQuads.push({ P, w: 8, h: 8 * CH / CW, y: 9.4, v: 4.3, i: SIGNS.indexOf('FUN HOUSE'), lit: true }); },
    // teacups: a small platform of cups
    teacups(p, yaw) { const P = L(p, yaw); m.cyl(6, 6.2, 0.5, 20, 0x4a3a5a, ...P(0, 0.25, 0)); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; m.cyl(0.9, 0.6, 0.9, 10, [0xd87aa8, 0x7ac8d8, 0xd8c87a][k % 3], ...P(Math.cos(a) * 3.8, 0.95, Math.sin(a) * 3.8)); } m.add(striped(new THREE.ConeGeometry(4.5, 2.5, 12), 12, 0xd87aa8, CREAM), null, ...P(0, 6, 0)); m.cyl(0.25, 0.25, 4.8, 6, 0xc8a040, ...P(0, 3, 0)); for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; bulbs.push([...P(Math.cos(a) * 4.5, 4.8, Math.sin(a) * 4.5), k % 2 ? 0xff9ad0 : 0xffe0a0]); } },
    // a wild mouse: a tight timber-framed coaster
    mouse(p, yaw) { const P = L(p, yaw); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) m.box(0.3, 6 + j * 1.5, 0.3, 0x5a4a38, ...P(-10 + i * 4, (6 + j * 1.5) / 2, -3 + j * 3), 0, yaw, 0);
      for (let j = 0; j < 3; j++) { m.box(22, 0.3, 1.4, j % 2 ? 0xc82a2a : 0xd8b030, ...P(0, 6.2 + j * 1.5, -3 + j * 3), 0, yaw, 0); for (let k = 0; k <= 22; k += 2) bulbs.push([...P(-11 + k, 6.5 + j * 1.5, -2.2 + j * 3), j % 2 ? 0xff6a4a : 0xffd070]); }
      m.box(1.4, 1.0, 2.0, 0xc82a2a, ...P(4, 7.8, 0), 0, yaw + 1.57, 0); signQuads.push({ P, w: 6, h: 6 * CH / CW, y: 11.6, v: 3.6, i: SIGNS.indexOf('WILD MOUSE'), lit: R() < 0.5 }); },
  };
  // circus tents: striped walls and a peaked roof, a flag; the big top with two peaks and a sign
  function tent(p, yaw, r, big) {
    const P = L(p, yaw), c = [0xa82020, 0x1e3a7a, 0x6a2a6a, 0x2a6a3a][Math.floor(R() * 4)], wall = big ? 4.5 : 3, roofH = big ? r * 0.8 : r * 0.9;
    const peaks = big ? [[-r * 0.35, 0], [r * 0.35, 0]] : [[0, 0]];
    for (const [u, v] of peaks) {
      m.add(striped(new THREE.CylinderGeometry(r * (big ? 0.75 : 1), r * (big ? 0.75 : 1), wall, 24, 1, true), 16, c, CREAM), null, ...P(u, wall / 2, v));
      m.add(striped(new THREE.ConeGeometry(r * (big ? 0.85 : 1.08), roofH, 24, 1, true), 16, c, CREAM), null, ...P(u, wall + roofH / 2, v));
      m.beam(P(u, wall + roofH - 0.2, v), P(u, wall + roofH + 2.5, v), 0.06, 0x2a2a2a); pennants.push([...P(u + 0.4, wall + roofH + 2.2, v), yaw]);
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; bulbs.push([...P(u + Math.cos(a) * r * (big ? 0.86 : 1.1), wall + 0.05, v + Math.sin(a) * r * (big ? 0.86 : 1.1)), k % 2 ? 0xffd070 : 0xff7a4a, R(), R() < 0.3 ? 1 : 0]); }
    }
    m.box(big ? 4 : 2.2, big ? 3.4 : 2.4, 0.5, 0x0a0808, ...P(0, big ? 1.7 : 1.2, r * (big ? 0.75 : 1) + 0.1), 0, yaw, 0);
    if (big) { signQuads.push({ P, w: 9, h: 9 * CH / CW, y: wall + 2.8, v: r * 0.76 + 0.6, i: SIGNS.indexOf('BIG TOP'), lit: true }); const q = P(0, 0, r + 4); pools.push([q[0], q[2], 12, 0xffb070]); }
    else if (R() < 0.5) signQuads.push({ P, w: 5, h: 5 * CH / CW, y: wall + 0.9, v: r + 0.3, i: SIGNS.indexOf(R() < 0.5 ? 'SIDESHOW' : 'HALL OF MIRRORS'), lit: R() < 0.6 });
  }
  // where they go: beside each field, past its booths, facing it; the biggest first and nearest
  const LOTS = [['superslide', 17], ['zipper', 12], ['droptower', 6], ['pirate', 10], ['spider', 10], ['scrambler', 10], ['tilt', 9], ['helter', 6], ['bumper', 12], ['ghost', 11],
    ['funhouse', 10], ['teacups', 7], ['mouse', 12], ['bigtop', 19], ['tent', 8], ['tent', 7], ['tent', 9], ['tent', 6], ['tent', 7], ['tent', 8],
    ['zipper', 12], ['droptower', 6], ['pirate', 10], ['spider', 10], ['tilt', 9], ['helter', 6], ['scrambler', 10], ['teacups', 7], ['tent', 7], ['tent', 6], ['bigtop', 17], ['superslide', 17]];
  const order = map.fields.map(f => f.id); let fi = 0; const placedLots = [];
  for (const [kind, r] of LOTS) {
    let done = false;
    for (let tries = 0; tries < 400 && !done; tries++) {
      const f = map.fields.find(o => o.id === order[(fi + Math.floor(tries / 50)) % order.length]), fr = frames[f.id], s = R() < 0.5 ? -1 : 1;
      // what you see through a window is about 20 degrees either side, so: on the skyline past the field's far end
      // (not past the Ferris wheel's, which runs down to the lake), or in the band between the field's edge and 20 degrees
      const beyond = f.id !== 'ferris' && R() < 0.55;
      const d = beyond ? f.length + 10 + r / YD + R() * 70 : 70 + R() * (f.length - 50);
      const l = beyond ? (R() - 0.5) * 2 * 0.33 * d : s * (halfWidth(f, Math.min(d, f.length)) + 2 + r / YD + R() * 10);
      if (Math.abs(l) > Math.tan(tries < 300 ? 0.35 : 0.5) * d) continue;
      const x = fr.o[0] + (fr.dir[0] * d + fr.side[0] * l) * YD, z = fr.o[1] + (fr.dir[1] * d + fr.side[1] * l) * YD;
      if (!clearAt(x, z, r)) continue;
      const toward = beyond ? [-fr.dir[0], -fr.dir[1]] : [-s * fr.side[0], -s * fr.side[1]];
      const yaw = yawFacing(toward[0], toward[1]) + (R() - 0.5) * 0.3, p = [x, groundRaw(x, z), z];
      if (kind === 'bigtop') tent(p, yaw, r * 0.95, true); else if (kind === 'tent') tent(p, yaw, r * 0.8, false); else ride[kind](p, yaw);
      spots.push([x, z, r]); placedLots.push([kind, f.id, Math.round(d), Math.round(l), Math.round(Math.atan2(Math.abs(l), d) * 57.3)]); done = true;
    }
    fi++;
  }

  /* ---------- the centrepieces lit: the Ferris wheel's rim and spokes, the swing ride's crown, the coaster's track ---------- */
  for (const R2 of Object.values(rides || {})) {
    if (R2.kind === 'wheel' && R2.top) { const b = []; for (let k = 0; k < 128; k++) { const a = k / 128 * Math.PI * 2; b.push([Math.cos(a) * 26, Math.sin(a) * 26, 0.5, k % 2 ? 0xff5a8a : 0xffd070, k, 0]); } for (let s = 0; s < 16; s++) { const a = s / 16 * Math.PI * 2; for (let k = 1; k <= 8; k++) b.push([Math.cos(a) * k * 3.1, Math.sin(a) * k * 3.1, 0.4, 0x9ad0ff, k * 2 + s, 1]); } R2.top.add(bulbPoints(b, U, { size: 1.5, chase: true })); }
    if (R2.kind === 'swing' && R2.top) { const b = []; for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2; b.push([Math.cos(a) * 6.8, 0.3, Math.sin(a) * 6.8, k % 2 ? 0xffd070 : 0x7ad8ff, k, 0]); } R2.top.add(bulbPoints(b, U, { size: 1.1, chase: true })); }
    if (R2.kind === 'coaster' && R2.curve) { const b = []; for (let k = 0; k <= 70; k++) { const q = R2.curve.getPointAt(k / 70); b.push([q.x, q.y + 0.9, q.z, 0xffc060, k, R() < 0.4 ? 1 : 0]); } R2.g.add(bulbPoints(b, U, { size: 1.0 })); }
  }

  /* ---------- draw it all ---------- */
  { const me = m.mesh(mat); me.castShadow = false; me.receiveShadow = true; root.add(me); } // it spans the park: casting would draw it all again into the moon's shadow map
  root.add(bulbPoints(bulbs, U, { size: 1.5 }));
  { // the marquee signs: one atlas, unlit material (they glow), dimmed where the booth is dark
    const pos = [], uv = [], col = [];
    for (const q of signQuads) {
      if (q.i < 0) continue; const cx = (q.i % COLS) / COLS, cy = 1 - (Math.floor(q.i / COLS) + 1) / ROWS, w = 1 / COLS, h = 1 / ROWS;
      const c = [q.P(-q.w / 2, q.y - q.h / 2, q.v), q.P(q.w / 2, q.y - q.h / 2, q.v), q.P(q.w / 2, q.y + q.h / 2, q.v), q.P(-q.w / 2, q.y + q.h / 2, q.v)], t = [[cx, cy], [cx + w, cy], [cx + w, cy + h], [cx, cy + h]], k = q.lit ? 1 : 0.22;
      for (const j of [0, 1, 2, 0, 2, 3]) { pos.push(...c[j]); uv.push(...t[j]); col.push(k, k * 0.95, k * 0.9); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    root.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: signAtlas(), vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: true })));
  }
  { // pennants: one triangle each, instanced, stirring in the wind
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.3, 0, 0, 0.3, 0, 0, 0, -0.55, 0], 3)); tri.computeVertexNormals();
    const pm = new THREE.InstancedMesh(tri, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: 0x100806 }), pennants.length), o = new THREE.Object3D(), c = new THREE.Color();
    const PC = [0x9a1e1a, 0xc89a2a, 0x1e4a8a, 0x2a6a3a, 0x6a2a6a, 0xd8ccb0];
    pennants.forEach((q, i) => pm.setColorAt(i, c.setHex(PC[i % PC.length]).multiplyScalar(0.7 + R() * 0.35)));
    root.add(pm);
    const place = t => { pennants.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(0.25 * Math.sin(t * 2.1 + i * 0.7), q[3] + Math.PI / 2, 0); o.updateMatrix(); pm.setMatrixAt(i, o.matrix); }); pm.instanceMatrix.needsUpdate = true; };
    place(0); let acc = 0; updates.push((t, dt) => { acc += dt; if (acc > 1 / 15) { acc = 0; place(t); } });
  }
  { // warm pools of light on the ground in front of what's lit (additive decals, no lights)
    const pos = [], col = [], uvs = [], cc = new THREE.Color();
    for (const [x, z, r, c] of pools) { cc.setHex(c); const q = [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], u = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const k of [0, 2, 1, 0, 3, 2]) { pos.push(q[k][0], groundRaw(q[k][0], q[k][1]) + 0.1, q[k][1]); col.push(cc.r, cc.g, cc.b); uvs.push(...u[k]); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    const me = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: poolTex(), vertexColors: true, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    me.renderOrder = 1; root.add(me);
  }
  return {
    occupied,
    lots: placedLots,
    perches: ROWS.map(b => [b.x, b.y + 3.1 * K + 0.1, b.z]), // booth roofs, for the crows
    count: { booths: ROWS.length, lots: spots.length - ROWS.length, bulbs: bulbs.length, pennants: pennants.length },
    update(t, dt) { U.uT.value = t; for (const p of parts) p.update(t, dt); for (const f of updates) f(t, dt); },
  };
}
