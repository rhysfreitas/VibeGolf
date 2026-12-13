// Red Mesa's walls as real shapes (pure): bays run back into each wall and buttresses stand out of it,
// in the island's true outline, so the ball, the tests and the drawing all meet the same rock.
// withBays(hole) returns the hole with a `bay` table on each island (terrain.js prepIsland reads it) and
// talus fans (rockfalls) at the feet of the tall walls. Nothing moves near the play: a buttress only
// stands out where there is room past the lines, fairways, greens, tees, bunkers, rocks and props, and a
// bay only cuts into a playable top where the top is empty.
import { prepIsland, islandF } from './terrain.js';
import { vnoise, rng } from './noise.js';

const N = 360;
const segD = (x, z, ax, az, bx, bz) => { const ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(x - ax - ex * t, z - az - ez * t); };

// how far a point is from everything the hole plays on, each thing's keep-off already taken away
function freeAt(h) {
  const tees = Object.values(h.tees || {}), pin = h.pin, things = [], segs = [];
  const line = h.line || null;
  for (const t of [...tees, ...(h.tips ? [h.tips.tee] : [])]) { things.push([t[0], t[1], 26]); if (!line) segs.push([t[0], t[1], pin[0], pin[1], 32]); }
  if (line) for (let i = 1; i < line.length; i++) segs.push([line[i - 1][0], line[i - 1][1], line[i][0], line[i][1], 32]);
  let prev = null;
  for (const t of h.targets || []) { const p = t.pin ? pin : [t.x, t.z]; things.push([p[0], p[1], 24]); if (prev) segs.push([prev[0], prev[1], p[0], p[1], 30]); prev = p; }
  for (const f of h.fairways || []) for (let i = 1; i < f.pts.length; i++) { const a = f.pts[i - 1], b = f.pts[i], w = Math.max(a[2], a[3] ?? a[2], b[2], b[3] ?? b[2]); segs.push([a[0], a[1], b[0], b[1], w + 16]); }
  const G = h.green; if (G) things.push([G.x, G.z, Math.max(G.rx, G.rz) + 10 + (G.apron ?? 11) + 14]);
  if (h.green?.pins) for (const p of h.green.pins) things.push([p[0], p[1], 34]);
  for (const b of h.bunkers || []) things.push([b.x, b.z, Math.max(b.rx, b.rz) + 10]);
  for (const r of h.rocks || []) things.push([r.x, r.z, (r.r ?? r.ao ?? r.capR ?? 10) + 9]);
  for (const r of h.rockfalls || []) things.push([r.x, r.z, Math.max(r.rx, r.rz) + 5]);
  for (const g of h.groves || []) things.push([g.x, g.z, Math.max(g.rx ?? g.r ?? 8, g.rz ?? g.r ?? 8) + 10]);
  for (const w of h.water || []) things.push([w.x, w.z, Math.max(w.rx, w.rz) + 12]);
  for (const d of h.drops || []) things.push([d[0], d[1], 10]);
  for (const p of h.props || []) { if (p.x == null) continue; if (p.z0 != null) segs.push([p.x, p.z0, p.x, p.z1, 26]); else if (p.z != null) things.push([p.x, p.z, 30]); }
  for (const V of h.rivers || []) for (let i = 1; i < V.pts.length; i++) segs.push([V.pts[i - 1][0], V.pts[i - 1][1], V.pts[i][0], V.pts[i][1], (V.w || 8) / 2 + 10]);
  for (const L of h.landforms || []) if (L.type === 'step' && L.height > 0) things.push([L.x, L.z, Math.hypot(L.length || 30, L.width || 20) / 2 + (L.run ?? 50) + 12]);   // a shaped rim keeps its shape
  // things that stand in or against a wall (a mine's portal, the cliff dwellings, an arch's foot): the wall stays as it is round them
  const anchors = [...(h.props || []).filter(p => p.x != null && p.z != null).map(p => [p.x, p.z, 38]), ...(h.rocks || []).map(r => [r.x, r.z, (r.r ?? r.ao ?? r.capR ?? 10) + 14]), ...(h.rockfalls || []).map(r => [r.x, r.z, Math.max(r.rx, r.rz) + 10])];
  const fn = (x, z) => { let d = 1e9; for (const t of things) d = Math.min(d, Math.hypot(x - t[0], z - t[1]) - t[2]); for (const s of segs) d = Math.min(d, segD(x, z, s[0], s[1], s[2], s[3]) - s[4]); return d; };
  fn.anchor = (x, z) => { let d = 1e9; for (const t of anchors) d = Math.min(d, Math.hypot(x - t[0], z - t[1]) - t[2]); return d; };
  return fn;
}
// the distance from the hole's line (for choosing where talus is seen)
function lineD(h) { const tee = Object.values(h.tees)[0], line = h.line || [tee, h.pin]; return (x, z) => { let d = 1e9; for (let i = 1; i < line.length; i++) d = Math.min(d, segD(x, z, line[i - 1][0], line[i - 1][1], line[i][0], line[i][1])); return d; }; }

export function withBays(hole) {
  const opt = hole.bays === true ? {} : hole.bays, free = freeAt(hole), dLine = lineD(hole), fy = hole.floor ? hole.floor.y : -1e9;
  const P = (hole.islands || []).map(I => prepIsland({ ...I })), talus = [], ledges = [];
  const islands = hole.islands.map((I0, n) => {
    const I = P[n], m = Math.min(I.rx, I.rz);
    if ((I.kind !== 'rock' && I.kind !== 'mesa') || I0.bays === false || I.slope || m < 14) return I0;
    const rock = I.kind === 'rock', k = opt.scale ?? 1, Aout = Math.min(12, m * 0.1) * k, Ain = (rock ? Math.min(26, m * 0.32) : Math.min(11, m * 0.1)) * k;
    // the rim at each outline angle, its distance from the centre, and the length of rim so far
    const pts = [], rad = [], arc = [0];
    for (let j = 0; j < N; j++) { const a = j / N * 6.283185307, ca = Math.cos(a), sa = Math.sin(a), t = Math.pow(Math.pow(Math.abs(ca), I.p) + Math.pow(Math.abs(sa), I.p), -1 / I.p) * I.wob(a), u = t * I.rx * ca, v = t * I.rz * sa;
      pts.push([I.x + u * I.c - v * I.s, I.z + u * I.s + v * I.c]); rad.push(Math.hypot(u, v)); if (j) arc.push(arc[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1])); }
    const per = arc[N - 1] + Math.hypot(pts[0][0] - pts[N - 1][0], pts[0][1] - pts[N - 1][1]), R1 = per / (6.283185307 * 40), R2 = per / (6.283185307 * 15), sd = I.seed * 3.1 + (opt.seed || 0);
    let off = new Float32Array(N);
    for (let j = 0; j < N; j++) {
      const [x, z] = pts[j], a = arc[j] / per * 6.283185307;
      let n1 = (vnoise(Math.cos(a) * R1 + sd, Math.sin(a) * R1 + sd * 1.7) - 0.5) * 2.3 + (vnoise(Math.cos(a) * R2 + sd + 9, Math.sin(a) * R2 - 4) - 0.5) * 0.9;
      n1 = Math.max(-1, Math.min(1, n1 * 1.7)); n1 = Math.sign(n1) * Math.pow(Math.abs(n1), 0.62);   // flat-backed bays, square-shouldered buttresses
      const fineN = (vnoise(arc[j] / 11 + sd, 3.3) - 0.5) * 2;   // a 10 m rhythm of ribs and recesses over the big shapes
      // where this wall runs into another piece of ground as high as itself there is no wall to shape
      let join = 1; for (let q = 0; q < P.length && join > 0; q++) { if (q === n) continue; const O = P[q], top = O.slope ? Math.max(O.slope.from[2], O.slope.to[2]) : O.top; if (top < I.top - 4 || Math.hypot(x - O.x, z - O.z) > O.bound + 40) continue;
        for (const [rr, v] of [[0, 0], [10, 0], [20, 0.35], [30, 0.75]]) { let hit = false; for (let a = 0; a < 8 && !hit; a++) hit = islandF(O, x + Math.cos(a * 0.785) * rr, z + Math.sin(a * 0.785) * rr) < 1; if (hit) { join = Math.min(join, v); break; } } }
      const room = Math.max(0, free(x, z));
      const hold = Math.max(0, Math.min(1, free.anchor(x, z) / 14));
      // a rock wall with no room to stand out keeps its buttresses on today's line and lets the bays run back from it
      const out = Math.min(Aout, room), w = out / Aout, both = n1 > 0 ? n1 * out : n1 * (rock ? Ain : Math.min(Ain, room));
      off[j] = join * hold * ((rock ? both * w - Ain * (1 - n1) / 2 * (1 - w) : both) - (rock ? 2.6 : 1.2) * Math.max(0, fineN) * k);
    }
    for (let pass = 0; pass < 1; pass++) { const o = new Float32Array(N); for (let j = 0; j < N; j++) o[j] = (off[(j + N - 1) % N] + off[j] * 2 + off[(j + 1) % N]) / 4; off = o; }
    // ledges: in some bays of a tall wall the bay doesn't run to the ground; a bench of rock part-way up fills it,
    // its front on the wall's old line (never nearer the play), the wall above standing back from it
    const H = hole.floor && hole.floor.solid !== false ? Math.min(I.depth, I.top - fy) : I.depth;
    if (opt.ledges !== 0 && rock && H >= 22) for (let j = 1; j < N; j += 2) {
      if (!(off[j] < -Ain * 0.45 && off[j] <= off[(j + N - 3) % N] && off[j] <= off[(j + 3) % N])) continue;
      const R = rng(Math.round(Math.abs(pts[j][0] * 3 + pts[j][1] * 11)) + n * 7); if (R() > (opt.ledgeShare ?? 0.6)) continue;
      let a = j, b = j; while (b - j < N / 4 && off[(b + 1) % N] < off[j] * 0.3) b++; while (j - a < N / 4 && off[(a - 1 + N) % N] < off[j] * 0.3) a--;
      const pa = pts[(a + N) % N], pb = pts[b % N], half = Math.hypot(pa[0] - pb[0], pa[1] - pb[1]) / 2; if (half < 9) continue;
      const mx = (pa[0] + pb[0]) / 2, mz = (pa[1] + pb[1]) / 2, ox = mx - I.x, oz = mz - I.z, ol = Math.hypot(ox, oz) || 1, nx = ox / ol, nz = oz / ol, rz = -off[j] * 0.6;
      const c = [mx - nx * rz, mz - nz * rz];
      if (ledges.some(L => Math.hypot(L.x - c[0], L.z - c[1]) < 70) || free.anchor(c[0], c[1]) < 6) continue;
      ledges.push({ x: c[0], z: c[1], rx: half * 1.05, rz, rot: Math.atan2(-nx, nz), p: 3 + R() * 1.5, top: Math.round((I.top - H * (0.42 + R() * 0.26)) * 10) / 10, depth: 0, kind: 'rock', seed: 700 + n * 37 + j, bays: false, ledge: true, bottom: I.top - I.depth, d: dLine(c[0], c[1]) });
    }
    // talus: a fan of fallen rock at the foot of a tall wall, in the back of a bay, where there is room for it
    if (hole.floor?.solid !== false && (rock || I.top - fy > 14)) for (let j = 2; j < N; j += 3) {
      if (!(off[j] < -Ain * 0.35 && off[j] <= off[(j + N - 4) % N] && off[j] <= off[(j + 4) % N])) continue;
      const [x, z] = pts[j], ox = x - I.x, oz = z - I.z, ol = Math.hypot(ox, oz) || 1, nx = ox / ol, nz = oz / ol, e = [x + nx * off[j], z + nz * off[j]];
      const R = rng(Math.round(Math.abs(x * 7 + z * 13)) + n), rz = 9 + R() * 5, rx = 11 + R() * 8, c = [e[0] + nx * rz * 0.7, e[1] + nz * rz * 0.7];
      if (dLine(c[0], c[1]) > 190 || free(c[0], c[1]) < rz - 6) continue;
      if (talus.some(t => Math.hypot(t.x - c[0], t.z - c[1]) < 55)) continue;
      if (ledges.some(L => Math.hypot(L.x - c[0], L.z - c[1]) < Math.max(L.rx, L.rz) + rz + 6)) continue;
      talus.push({ x: c[0], z: c[1], rx, rz, toward: [e[0] - nx * 6, e[1] - nz * 6], height: Math.min(9, 4 + R() * 5), n: 16 + Math.round(R() * 12), size: [0.35, 1.7], talus: true, d: dLine(c[0], c[1]) });
    }
    return { ...I0, bay: Array.from(off, (v, j) => Math.round(v / rad[j] * 1e4) / 1e4) };
  });
  talus.sort((a, b) => a.d - b.d);
  const keep = talus.slice(0, opt.talus ?? 6).map(({ d, ...t }) => t);
  const benches = ledges.sort((a, b) => a.d - b.d).slice(0, opt.ledges ?? 5).map(({ d, bottom, ...L }) => ({ ...L, depth: Math.round((L.top - bottom) * 10) / 10 }));
  return { ...hole, islands: [...islands, ...benches], rockfalls: [...(hole.rockfalls || []), ...keep] };
}
