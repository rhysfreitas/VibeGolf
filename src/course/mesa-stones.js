// Red Mesa's stacked stone, planned (pure: no THREE, so the terrain can make it solid and tools can read it).
// planStones(hole, T) -> { stones: [x, y0, z, r, h, seed] to draw (mesa-layers.js), stacks: one body a pile
// ({ x, z, y, r, h }: the game plays each as a boulder), junipers: the few trees set beside them }.
// Blocks round the hole's outcrops, low ledges beside the hole on native ground and rough (13 m or more off
// the fairway), and rock by the back tee. Seeded by the hole, so every device lays the same stones.
import { edgeRadius } from './terrain.js';
import { rng } from './noise.js';

export function planStones(h, T) {
  const stones = [], stacks = [], junipers = [], S = { stone: (x, y, z, r, hh, seed) => stones.push(mute ? [x, y, z, r, hh, seed, 1] : [x, y, z, r, hh, seed]) };
  let mute = false;   // a pile the tee rule refuses is still planned (so every other pile stays exactly where it was) and taken out at the end
  const R = rng(h.par * 211 + 9), fy = T.floor ? T.floor.y : -60;
  const tees = Object.values(h.tees), tee = tees[0], pin = h.pin, line = h.line || [tee, pin];
  const flat = (x, z) => { const a = T.groundAt(x - 2.5, z), b = T.groundAt(x + 2.5, z), c = T.groundAt(x, z - 2.5), d = T.groundAt(x, z + 2.5); return a !== null && b !== null && c !== null && d !== null && Math.abs(a - b) < 1.6 && Math.abs(c - d) < 1.6; };   // never on a bank (the Trestle's notch walls)
  const open = (x, z, off = 12) => { const s = T.surfaceAt(x, z); return (s === 'desert' || s === 'rough') && flat(x, z) && T.fairwayD(x, z) > off && !tees.some(t => Math.hypot(t[0] - x, t[1] - z) < 7) && Math.hypot(pin[0] - x, pin[1] - z) > 26; };
  const low = (x, z) => T.groundAt(x, z) ?? (T.inGorge?.(x, z) ? null : T.floorShape ? T.floorShape(x, z) : fy);
  let seed = 1;
  const juniper = (x, z) => { const y = T.groundAt(x, z); if (y !== null && open(x, z, 14)) junipers.push({ x, y, z, s: 0.8 + R() * 0.8, type: R() < 0.7 ? 'juniper' : 'pinyon', r: R(), hide: !teeClear(x, z, 2.5, 6) }); };
  // a stack: stones piled from the ground up to a height, each a little smaller and off-centre
  // nothing stands in a tee's line of play (Rhys, 13 December 2026: a 13 m pile 25 m in front of the Hoodoos' Sage tee), for every tee
  // set and the tips, toward the pin and every target: no pile over 1.5 m within 14 m of a tee, and out to 200 m none whose edge is
  // within 5 m + 4% of the distance of an aim line and taller than 1 m + 3% of the distance. A first, wider rule took 180 piles to
  // remove 17 (14 December); a refused pile is still planned and dropped at the end, so the others stay where they were
  const allTees = [...tees, ...(h.tips ? [h.tips.tee] : [])], aims = [pin, ...(h.targets || []).map(t => (t.pin ? pin : [t.x, t.z]))];
  const teeClear = (x, z, r, tall) => {
    for (const t of allTees) { const dx = x - t[0], dz = z - t[1]; if (Math.hypot(dx, dz) - r < 14 && tall > 1.5) return false;
      for (const a of aims) { const L = Math.hypot(a[0] - t[0], a[1] - t[1]); if (L < 30) continue; const ux = (a[0] - t[0]) / L, uz = (a[1] - t[1]) / L, al = dx * ux + dz * uz, lat = Math.abs(-dx * uz + dz * ux);
        if (al > -2 && al < Math.min(L, 200) && lat - r < 5 + al * 0.04 && tall > 1 + al * 0.03) return false; } }
    return true;
  };
  const stack = (x, z, y0, top, r) => { mute = !teeClear(x, z, r, top - y0); try { stackIn(x, z, y0, top, r); } finally { mute = false; } };
  const stackIn = (x, z, y0, top, r) => { let y = y0 - 0.6, rr = r, cx = x, cz = z;
    for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const g = low(x + ax * r, z + az * r); if (g === null || Math.abs(g - y0) > Math.max(1.6, r * 0.35)) return; }   // its whole foot on ground: nothing hangs over a lip
    if (top - y0 > 0.7 && !mute) stacks.push({ x, z, y: y0 - 0.5, r: r * 0.95, h: top - y0 + 0.5 });
    for (let k = 0; k < 8 && y < top - 0.3; k++) { const hh = Math.max(0.5, Math.min(top - y, rr * (0.45 + R() * 0.35))); S.stone(cx, y, cz, rr, hh, seed++); y += Math.max(0.4, hh * 0.93); rr *= 0.86 + R() * 0.1; cx += (R() - 0.5) * rr * 0.3; cz += (R() - 0.5) * rr * 0.3; } };

  // 1. rims: buttresses that step down from the lip to the canyon floor
  // a budget: about 28 buttresses a hole however much wall it has, so a hole of slots and gullies isn't buried in stone
  const wall = T.ISL.reduce((a, I) => a + (I.kind === 'rock' ? Math.PI * (I.rx + I.rz) : 0), 0), keep = Math.min(1, (h.bays ? 44 : 28) * 40 / Math.max(1, wall));
  for (const I of T.ISL) {
    if (I.kind !== 'rock') continue;   // the mesas' own walls carry their relief now (wallRelief)
    const per = Math.PI * (I.rx + I.rz), n = Math.max(6, Math.round(per / 40));
    for (let j = 0; j < n; j++) {
      const th = (j + R() * 0.6) / n * 6.2832, e = edgeRadius(I, th), ox = e.x - I.x, oz = e.z - I.z, ol = Math.hypot(ox, oz) || 1, nx = ox / ol, nz = oz / ol;
      if (R() > keep) continue;
      const rim = T.groundAt(e.x - nx * 1.5, e.z - nz * 1.5); if (rim === null) continue;
      const g1 = low(e.x + nx * 9, e.z + nz * 9); if (g1 === null || rim - g1 < 7) continue;
      if (I.kind === 'rock' && !open(e.x + nx * 6, e.z + nz * 6, 8)) continue;
      const H = rim - g1, k = I.kind === 'rock' ? 0.55 : 1;
      [[3.5, 0.7, 7], [9.5, 0.44, 8.5], [16.5, 0.2, 10]].forEach(([d, f, r], q) => {
        const x = e.x + nx * d * k + (R() - 0.5) * 4, z = e.z + nz * d * k + (R() - 0.5) * 4, g = low(x, z);
        if (g === null || (I.kind === 'rock' && !open(x, z, 6)) || R() < 0.12 * q) return;
        stack(x, z, g, g + Math.min(6.5 - q * 1.6, (g1 - g) + H * (f + (R() - 0.5) * 0.14)), r * k * (0.75 + R() * 0.5));   // fallen blocks at the wall's foot, never a tower of discs up its face
      });
    }
  }
  // 2. ledges beside the hole: low slabs of slickrock on native ground and rough, a juniper by some
  let len = 0; for (let i = 1; i < line.length; i++) len += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
  const at = s => { let acc = 0; for (let i = 1; i < line.length; i++) { const l = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); if (s <= acc + l || i === line.length - 1) { const t = (s - acc) / l; return { x: line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, z: line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t, ux: (line[i][0] - line[i - 1][0]) / l, uz: (line[i][1] - line[i - 1][1]) / l }; } acc += l; } };
  for (let s = 24; s < len + 40; s += 40 + R() * 26) for (const side of R() < 0.5 ? [1, -1] : R() < 0.5 ? [1] : [-1]) {   // down the whole hole, often on both sides
    const P = at(Math.min(s, len));
    for (let lat = 22 + R() * 10; lat < 95; lat += 6) {
      const x = P.x - P.uz * lat * side + P.ux * (s - Math.min(s, len)), z = P.z + P.ux * lat * side + P.uz * (s - Math.min(s, len)), g = T.groundAt(x, z);
      if (g === null) break; if (!open(x, z, 13)) continue;
      const big = R() < 0.22, r = big ? 4.5 + R() * 2.5 : 2.6 + R() * 2.6, n = 2 + Math.floor(R() * 3);
      for (let q = 0; q < n; q++) { const a = R() * 6.28, d = q ? r * (0.5 + R() * 0.9) : 0, sx = x + Math.cos(a) * d, sz = z + Math.sin(a) * d, sg = T.groundAt(sx, sz);
        if (sg === null || !open(sx, sz, 11)) continue;
        const rr = r * (q ? 0.45 + R() * 0.4 : 1); stack(sx, sz, sg, sg + rr * (big && !q ? 0.75 + R() * 0.6 : 0.28 + R() * 0.3), rr); }
      if (R() < 0.3) juniper(x + (R() - 0.5) * r * 3, z + (R() - 0.5) * r * 3);
      break;
    }
  }
  // 3. by the back tee: rock and a juniper either side, close enough to frame the view
  const P0 = at(0);
  [[16, -14, 2.2, 2.4], [22, 17, 2.6, 2.0], [36, 23, 2.0, 3.2]].forEach(([f, l, r, top]) => {
    const x = tee[0] + P0.ux * f - P0.uz * l, z = tee[1] + P0.uz * f + P0.ux * l, g = T.groundAt(x, z);
    if (g === null || !open(x, z, 6)) return;
    stack(x, z, g, g + top, r); S.stone(x + r * 0.9, g - 0.4, z + r * 0.5, r * 0.55, r * 0.5, seed++); S.stone(x - r * 0.8, g - 0.3, z - r * 0.7, r * 0.4, r * 0.35, seed++);
    if (l < 0) juniper(x - P0.uz * Math.sign(l) * (r + 2.5), z + P0.ux * Math.sign(l) * (r + 2.5));   // one by the tee, not three
  });
  // 4. on the rims: blocks of caprock standing along the lips of the walls beside the hole, breaking the skyline
  if (h.bays) {
    const dLine = (x, z) => { let d = 1e9; for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))); d = Math.min(d, Math.hypot(x - ax - ex * t, z - az - ez * t)); } return d; };
    const R4 = rng(h.par * 97 + 31), sites = [];
    for (const I of T.ISL) {
      if (I.kind !== 'rock' && I.kind !== 'mesa') continue;
      const n = Math.max(6, Math.round(Math.PI * (I.rx + I.rz) / 22));
      for (let j = 0; j < n; j++) {
        const th = (j + R4() * 0.7) / n * 6.2832, e = edgeRadius(I, th), ox = e.x - I.x, oz = e.z - I.z, ol = Math.hypot(ox, oz) || 1, nx = ox / ol, nz = oz / ol, r = 2.6 + R4() * 3.2, u = R4(), v = R4();
        const x = e.x - nx * (r + 1.6), z = e.z - nz * (r + 1.6), g = T.groundAt(x, z), below = low(e.x + nx * 8, e.z + nz * 8), d = dLine(x, z);
        if (g === null || below === null || g - below < 9 || d > 240 || d < 30) continue;
        sites.push({ x, z, g, r, u, v, d });
      }
    }
    // and along the lips of banks inside the ground itself (the Trestle's notch, a table top's face)
    for (let sAl = 0; sAl < len + 30; sAl += 9) { const Pq = at(Math.min(sAl, len)); for (let lat = -108; lat <= 108; lat += 9) {
      if (Math.abs(lat) < 14) continue;
      const x = Pq.x - Pq.uz * lat + (R4() - 0.5) * 5, z = Pq.z + Pq.ux * lat + (R4() - 0.5) * 5, g = T.groundAt(x, z), r = 2.4 + R4() * 2.6, u = R4(), v = R4(); if (g === null) continue;
      let lip = false; for (let a = 0; a < 8 && !lip; a++) { const q = T.groundAt(x + Math.cos(a * 0.785) * (r + 6.5), z + Math.sin(a * 0.785) * (r + 6.5)); lip = q !== null && g - q > 7; }
      if (lip) sites.push({ x, z, g, r, u, v, d: Math.abs(lat) * 0.6 });
    } }
    sites.sort((a, b) => a.d - b.d); const took = [];
    for (const k of sites) {
      if (took.length >= 22) break; if (took.some(o => Math.hypot(o.x - k.x, o.z - k.z) < 26) || !open(k.x, k.z, 16)) continue;
      const before = stones.length; stack(k.x, k.z, k.g, k.g + k.r * (0.55 + k.u * 0.7), k.r);
      if (stones.length > before) { took.push(k); if (k.v < 0.5) stack(k.x + (k.u - 0.5) * k.r * 2.4, k.z + (k.v - 0.25) * k.r * 4, k.g, k.g + k.r * 0.4, k.r * 0.6); }
    }
  }
  return { stones: stones.filter(s => !s[6]), stacks, junipers: junipers.filter(j => !j.hide).map(({ hide, ...j }) => j) };
}
