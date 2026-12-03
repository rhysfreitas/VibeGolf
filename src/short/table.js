// The short-game turntable (claude/brief-short-game.md; plan round 1, Rhys's picks 2 December 2026). Pure: no DOM, no
// Three.js. The numbers are the plan book's (tools/short-game/table.mjs drew it); the game reads them from here.
//
// Frames. The table's own frame: u east, w south when the table stands at its home angle (the green's front facing the
// spots). The page's frame is the campus slid so the table's centre is the origin (STATIONS.short): x east, z south,
// −z north (you hit north, like the range). A look turns the table `ang` degrees clockwise seen from above.
//
//   toWorld(u, w, ang) / toLocal(x, z, ang)          the two frames
//   groundLocal(u, w, S) / surfaceLocal(u, w)        the table's ground over the campus (m) and what it is
//   look = { ang, shape }  ·  groundAt(x, z, look)   the ground in the page's frame (null off the table)
//   makeShape(seed, severity) / namedShape(id, severity)   the green's shapes (the drills green's way, this outline)
//   spotAt(yd, look)                                  where a spot is (the nearest moves with the turn)

export const YD = 0.9144;
export const SITE = { x: -124, z: -185 };     // the table's centre on the campus
export const R = 20;                          // 40 m across (TGL's GreenZone is 41 yd)
export const FRAME = 0.25;                    // the slim brushed frame round the edge, flush with the ground
export const COLLAR = 1.0;                    // fringe round the green
export const GREEN_Y = 0.25;                  // the green's mean level over the apron
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------- the green: a rounded box with lobes, about 505 m² ---------- */
const OUT = { cu: 0, cw: -0.5, a: 12.8, b: 11.6, n: 2.5, lobes: [[2, 0.06, 0.3], [3, 0.05, -1.0], [5, 0.025, 0.7]] };
export function edgeRadius(th) {
  const c = Math.cos(th), s = Math.sin(th), n = OUT.n;
  const r0 = 1 / Math.pow(Math.pow(Math.abs(c) / OUT.a, n) + Math.pow(Math.abs(s) / OUT.b, n), 1 / n);
  let k = 1; for (const [m, amp, ph] of OUT.lobes) k += amp * Math.sin(m * th + ph);
  return r0 * k;
}
// + inside the green, metres (radially from its middle)
export const greenEdge = (u, w) => { const du = u - OUT.cu, dw = w - OUT.cw; return edgeRadius(Math.atan2(dw, du)) - Math.hypot(du, dw); };
export const onGreen = (u, w) => greenEdge(u, w) > 0;
export const GREEN_MID = [OUT.cu, OUT.cw];

/* ---------- three bunkers, each a different style ---------- */
export const BUNKERS = [
  { id: 'pot', name: 'Pot bunker', u: -5.2, w: 13.4, rx: 2.1, rw: 2.0, rot: 0, depth: 1.1, wall: 0.72 },
  { id: 'flash', name: 'Flashed-face bunker', u: 15.8, w: 3.0, rx: 1.9, rw: 4.4, rot: 12, depth: 0.6, wall: 0.45, lip: 0.4 },
  { id: 'flat', name: 'Flat-floored bunker', u: -12.4, w: -11.4, rx: 4.8, rw: 1.9, rot: -42, depth: 0.5, wall: 0.8 },
];
// a bunker's normalised radius at a spot (< 1 inside), and the direction to the green's middle in its frame
function bunkerR(u, w, B) {
  const r = B.rot * Math.PI / 180, du = u - B.u, dw = w - B.w, a = du * Math.cos(r) + dw * Math.sin(r), b = -du * Math.sin(r) + dw * Math.cos(r);
  return Math.hypot(a / B.rx, b / B.rw);
}
export const bunkerAt = (u, w) => BUNKERS.find(B => bunkerR(u, w, B) < 1) || null;

/* ---------- the surrounds ---------- */
// short grass falling away on the back right, rough on the left, the apron (first cut) elsewhere; each as a weight that
// blends over a few degrees, so the ground has no seams where they meet
const wrapDeg = a => ((a + 540) % 360) - 180;
function zones(u, w) {
  const a = Math.atan2(w, u), th = a * 180 / Math.PI, r = Math.hypot(u, w), wob = 6 * Math.sin(3 * a + r * 0.35) + 3 * Math.sin(7 * a);
  const ro = 1 - sstep(41, 51, Math.abs(wrapDeg(th - wob + 54)));      // the run-off: centred on the back right
  const rg = 1 - sstep(22.5, 32.5, Math.abs(wrapDeg(th - wob - 167.5)));  // the rough: the left side
  return { ro, rg };
}
function zoneOf(u, w) { const z = zones(u, w); return z.ro > 0.5 ? 'runoff' : z.rg > 0.5 ? 'rough' : 'apron'; }
export function surfaceLocal(u, w) {
  if (Math.hypot(u, w) > R) return null;
  if (onGreen(u, w)) return 'green';
  if (bunkerAt(u, w)) return 'sand';
  if (greenEdge(u, w) > -COLLAR) return 'fringe';
  return zoneOf(u, w);
}
// what each plays as in the physics (src/physics.js SURFACES): the run-off is short grass, the apron a first cut
export const PHYS = { green: 'green', fringe: 'fringe', sand: 'sand', runoff: 'fringe', rough: 'rough', apron: 'firstcut' };

// the ground over the campus, metres: the green at GREEN_Y plus its shape, a bank down to the apron, the run-off falling
// away to just under the rim, the bunkers sunk (the pot's sod wall steep), and the edge meeting the frame at 0
export function surroundY(u, w) {
  const r = Math.hypot(u, w), e = -greenEdge(u, w);                  // metres outside the green
  const du = u - OUT.cu, dw = w - OUT.cw, eRim = Math.max(2, R - Math.hypot(OUT.cu, OUT.cw) - edgeRadius(Math.atan2(dw, du)));
  const bank = GREEN_Y + (0.05 - GREEN_Y) * sstep(0, 3.6, e);
  const run = GREEN_Y + (-0.08 - GREEN_Y) * sstep(0, eRim - 1.4, e);
  const { ro } = zones(u, w);
  return (bank * (1 - ro) + run * ro) * (1 - sstep(R - 1.6, R - FRAME, r));
}
export function bunkerDip(u, w) {
  let d = 0;
  for (const B of BUNKERS) {
    const k = bunkerR(u, w, B); if (k > 1.25) continue;
    let dip = B.depth * (1 - sstep(B.wall, 1.0, k));
    if (B.lip) {                                                        // the flashed face: sand carried up to a lip on the green's side
      const toG = Math.atan2(GREEN_MID[1] - B.w, GREEN_MID[0] - B.u), at = Math.atan2(w - B.w, u - B.u);
      const face = Math.max(0, Math.cos(at - toG));
      dip -= B.lip * face * Math.exp(-(((k - 0.98) / 0.12) ** 2));
    }
    d = Math.max(d, dip);
  }
  return d;
}

/* ---------- the green's shapes: the drills green's way (a lean plus three to five pieces), on this outline ---------- */
export const SEVERITY = {
  gentle: { id: 'gentle', name: 'Gentle', scale: 0.45, max: 0.03, maxStimp: 13 },
  tour: { id: 'tour', name: 'Tour', scale: 1, max: 0.055, maxStimp: 13 },
  wild: { id: 'wild', name: 'Wild', scale: 1.5, max: 0.075, maxStimp: 10 },
};
// five holes, practice pins in each; they turn with the table, never move on the green
export const HOLES = [
  { n: 1, u: 1.4, w: 6.9, name: 'Front' }, { n: 2, u: -5.8, w: 3.4, name: 'Over the pot' },
  { n: 3, u: 6.2, w: -4.5, name: 'Over the run-off' }, { n: 4, u: -2.4, w: -8.0, name: 'Back' },
  { n: 5, u: 8.6, w: 2.4, name: 'By the flashed face' },
];
export const CUP_SLOPE = 0.03;
const bearing = deg => { const r = deg * Math.PI / 180; return [Math.sin(r), -Math.cos(r)]; };
const local = (u, w, f) => { const [du, dw] = bearing(f.rot || 0), pu = u - f.u, pw = w - f.w; return [pu * du + pw * dw, pu * -dw + pw * du]; };
function piece(f, u, w) {
  switch (f.k) {
    case 'tilt': { const [tu, tw] = bearing(f.dir); return -f.g * (u * tu + w * tw); }
    case 'mound': { const [a, b] = local(u, w, f); return f.h * Math.exp(-((a / f.sa) ** 2 + (b / f.sb) ** 2) / 2); }
    case 'ridge': { const [a, b] = local(u, w, f), da = Math.max(0, Math.abs(a) - f.len / 2); return f.h * Math.exp(-(da * da + b * b) / (2 * f.s * f.s)); }
    case 'tier': { const [a, b] = local(u, w, f); return f.h * sstep(-f.wd / 2, f.wd / 2, b - (f.bend || 0) * a * a / 100); }
  }
  return 0;
}
const onFace = (f, u, w) => { if (f.k !== 'tier') return false; const [a, b] = local(u, w, f); return Math.abs(b - (f.bend || 0) * a * a / 100) < f.wd * 0.62; };
const rawAt = (u, w, S) => { let t = 0, h = 0; for (const f of S.pieces) { const v = piece(f, u, w); if (f.k === 'tilt') t += v; else h += v; } return t + h * S.k; };
const PAD = { r0: 1.2, r1: 3.4, max: 0.025 };
// the green's surface over its mean level; where a shape leans more than 2.5% at a hole the excess lean is taken out round it
export function shapeAt(u, w, S) {
  if (S.blend) { const [A, B, k] = S.blend; return k <= 0 ? shapeAt(u, w, A) : k >= 1 ? shapeAt(u, w, B) : shapeAt(u, w, A) * (1 - k) + shapeAt(u, w, B) * k; }
  let h = rawAt(u, w, S);
  for (const c of HOLES) {
    const d = Math.hypot(u - c.u, w - c.w); if (d >= PAD.r1) continue;
    const e = 0.4, gu = (rawAt(c.u + e, c.w, S) - rawAt(c.u - e, c.w, S)) / (2 * e), gw = (rawAt(c.u, c.w + e, S) - rawAt(c.u, c.w - e, S)) / (2 * e);
    const g = Math.hypot(gu, gw); if (g <= PAD.max) continue;
    h -= (1 - PAD.max / g) * (gu * (u - c.u) + gw * (w - c.w)) * (1 - sstep(PAD.r0, PAD.r1, d));
  }
  return h;
}
export const isFace = (u, w, S) => (S.blend ? isFace(u, w, S.blend[2] < 0.5 ? S.blend[0] : S.blend[1]) : S.pieces.some(f => onFace(f, u, w)));
// a reshape part way: the two shapes blended (eased by the caller), absolute in both, so nothing builds up
export const blendShape = (A, B, k) => ({ blend: [A, B, k], severity: B.severity, maxStimp: Math.min(A.maxStimp, B.maxStimp) });
export function shapeSlope(u, w, S, e = 0.25) { const gu = (shapeAt(u + e, w, S) - shapeAt(u - e, w, S)) / (2 * e), gw = (shapeAt(u, w + e, S) - shapeAt(u, w - e, S)) / (2 * e); return Math.hypot(gu, gw); }
export function maxSlope(S, step = 0.6) { let m = 0; for (let u = -15; u <= 15; u += step) for (let w = -14; w <= 14; w += step) if (onGreen(u, w) && !isFace(u, w, S)) m = Math.max(m, shapeSlope(u, w, S)); return m; }
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function fit(S) {
  const sev = SEVERITY[S.severity];
  for (let i = 0; i < 12; i++) { const m = maxSlope(S, 0.8); S.max = m; if (m <= sev.max) break; S.k *= Math.max(0.75, Math.min(0.97, sev.max / m)); }
  return S;
}
export function makeShape(seed = 1, severity = 'tour') {
  const R_ = rng(seed * 7919 + 17), U = (a, b) => a + (b - a) * R_(), sev = SEVERITY[severity];
  const pieces = [{ k: 'tilt', g: U(0.005, 0.012), dir: U(0, 360) }];
  const kinds = ['mound', 'mound', 'bowl', 'ridge', 'swale', 'tier'], placed = []; let tiers = 0;
  const clear = f => !HOLES.some(c => { for (let a = 0; a < 6.3; a += 0.8) if (onFace({ ...f, wd: f.wd + 2.6 }, c.u + Math.cos(a), c.w + Math.sin(a))) return true; return false; });
  const n = 3 + Math.floor(R_() * 3);
  for (let t = 0; t < 40 && pieces.length < n + 1; t++) {
    const kind = kinds[Math.floor(R_() * kinds.length)]; if (kind === 'tier' && tiers) continue;
    const u = U(-11, 11), w = U(-10, 10); if (greenEdge(u, w) < (kind === 'tier' ? -4 : 2) || placed.some(([a, b]) => Math.hypot(a - u, b - w) < 8)) continue;
    let f;
    if (kind === 'mound' || kind === 'bowl') f = { k: 'mound', u, w, sa: U(2.6, 4.6), sb: U(2.4, 3.8), rot: U(0, 180), h: (kind === 'bowl' ? -1 : 1) * U(0.14, 0.26) };
    else if (kind === 'ridge' || kind === 'swale') f = { k: 'ridge', u, w, rot: U(0, 180), len: U(5, 16), s: U(2.2, 3.2), h: (kind === 'swale' ? -1 : 1) * U(0.1, 0.2) };
    else { f = { k: 'tier', u, w, rot: U(0, 360), h: U(0.25, 0.4), wd: U(2.8, 3.4), bend: U(-1.2, 1.2) }; if (!clear(f)) continue; tiers++; }
    pieces.push(f); placed.push([u, w]);
  }
  return fit({ id: 'shuffle', name: 'Shuffle', seed, severity, pieces, k: sev.scale, maxStimp: sev.maxStimp });
}
// named shapes to come back to, as on the drills green
const NAMED = {
  flat: { name: 'Flat', pieces: [{ k: 'tilt', g: 0.008, dir: 160 }] },
  tour: { name: 'Tour', pieces: [{ k: 'tilt', g: 0.012, dir: 170 }, { k: 'mound', u: -7, w: -2, sa: 4, sb: 3.2, rot: 30, h: 0.22 }, { k: 'ridge', u: 4, w: -8, rot: 80, len: 10, s: 2.6, h: 0.14 }, { k: 'mound', u: 9.5, w: 6.5, sa: 3, sb: 2.6, rot: 0, h: -0.16 }] },
  biarritz: { name: 'Biarritz', pieces: [{ k: 'tilt', g: 0.01, dir: 180 }, { k: 'ridge', u: 1, w: 0.2, rot: 90, len: 24, s: 1.6, h: -0.42 }] },
  plateau: { name: 'Double plateau', pieces: [{ k: 'tilt', g: 0.009, dir: 200 }, { k: 'mound', u: -6.5, w: -6.5, sa: 4.2, sb: 3.6, rot: 20, h: 0.3 }, { k: 'mound', u: 7, w: 3.5, sa: 4.0, sb: 3.4, rot: -10, h: 0.3 }] },
};
export const NAMED_IDS = Object.keys(NAMED);
export function namedShape(id, severity = 'tour') {
  const N = NAMED[id] || NAMED.tour;
  return fit({ id, name: N.name, seed: null, severity, pieces: N.pieces, k: SEVERITY[severity].scale, maxStimp: SEVERITY[severity].maxStimp });
}
export const shapeOf = ({ id = 'tour', seed = 1, severity = 'tour' } = {}) => (id === 'shuffle' ? makeShape(seed, severity) : namedShape(id, severity));

/* ---------- the table's ground and surfaces ---------- */
// the green's surface, with the collar blended to the bank so the edge has no step
export function groundLocal(u, w, S) {
  if (Math.hypot(u, w) > R) return 0;
  const e = greenEdge(u, w), base = surroundY(u, w) - bunkerDip(u, w);
  if (e < -COLLAR - 0.6) return base;
  const g = GREEN_Y + shapeAt(u, w, S), k = sstep(-COLLAR - 0.6, 0, e);
  return base * (1 - k) + g * k;
}

/* ---------- the two frames ---------- */
export function toWorld(u, w, ang) { const a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [u * c - w * s, u * s + w * c]; }
export function toLocal(x, z, ang) { const a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [x * c + z * s, -x * s + z * c]; }
export const onTable = (x, z) => x * x + z * z < R * R;
// a look: the table's angle and its green's shape; the ground in the page's frame (null off the table)
export function groundAt(x, z, look) { if (!onTable(x, z)) return null; const [u, w] = toLocal(x, z, look.ang); return groundLocal(u, w, look.shape); }
export function surfaceAt(x, z, look) { if (!onTable(x, z)) return null; const [u, w] = toLocal(x, z, look.ang); return surfaceLocal(u, w); }
export const holeAt = (i, ang) => toWorld(HOLES[i].u, HOLES[i].w, ang);

/* ---------- the line of spots, hitting north (−z) ---------- */
// distances in yards from the middle of the green (the table's centre); the nearest is on the table's apron, placed
// after the table stops: 5 yd short of the green's edge along the line, slid back off any sand
export const SPOTS = [17, 25, 35, 50, 75, 100];
export const STRIP = { half: 4, rough: 5, z0: R + 1, z1: 100 * YD + 5 };
export function spotAt(yd, look = { ang: 0 }) {
  if (yd !== SPOTS[0]) return { x: 0, z: yd * YD, yd, fixed: true };
  const ang = look.ang;
  let w = R; while (w > 0 && !onGreen(...toLocal(0, w, ang))) w -= 0.05;
  let z = w + 5 * YD;
  while (surfaceAt(0, z, { ang }) === 'sand' && z < R - 0.5) z += 0.1;
  z = Math.min(z, R - 0.6);
  return { x: 0, z, yd: z / YD, fixed: false };
}

/* ---------- turning: absolute, so many new looks never drift ---------- */
// the short way round from a to b (degrees), and the angle at a fraction k of the move (eased); the end is exactly b
export const wrap = a => ((a % 360) + 360) % 360;
export const turnDelta = (a, b) => { let d = wrap(b) - wrap(a); if (d > 180) d -= 360; if (d < -180) d += 360; return d; };
export const easeTurn = k => { const t = Math.max(0, Math.min(1, k)); return t * t * (3 - 2 * t); };
export const angleAt = (a, b, k) => (k >= 1 ? wrap(b) : wrap(a + turnDelta(a, b) * easeTurn(k)));
// how long a move takes: the turn at about 30° a second, never under the reshape's two seconds
export const moveSeconds = (a, b) => Math.max(2, Math.abs(turnDelta(a, b)) / 30);
// the next look's angle: at least 45° from the last, seeded
export function nextAngle(cur, R_) { for (let i = 0; i < 20; i++) { const a = Math.round(R_() * 72) * 5; if (Math.abs(turnDelta(cur, a)) >= 45) return wrap(a); } return wrap(cur + 135); }

/* ---------- the area's scenery, kept (Rhys, 2 December): the five wedge pods and the old tee, campus metres ---------- */
const pod = (yd, dx, r) => ({ yd, x: -80 + dx, z: -92 - yd * YD, r, flag: '#e8483b', pod: true });
export const PODS = [pod(30, -8, 4.5), pod(50, 10, 5.5), pod(70, -14, 6.5), pod(90, 6, 7), pod(110, -12, 8)];
export const OLD_TEE = { x0: -94, x1: -68, z0: -84, z1: -98 };

/* ---------- a ball left on ground too steep to hold it runs down to rest (the drills green's rule) ---------- */
// The rest rule is the physics' own: it stops where 5/7 · slope < the surface's rolling resistance. Returns the spot
// it rolls to (the same spot if it holds). simulate: physics.js's, passed in so this file stays free of it.
export function settle(x, z, look, { simulate, stimp = 10, phys = PHYS } = {}) {
  const g = (a, b) => groundAt(a, b, look) ?? 0, e = 0.25;
  const gx = (g(x + e, z) - g(x - e, z)) / (2 * e), gz = (g(x, z + e) - g(x, z - e)) / (2 * e);
  if (Math.hypot(gx, gz) < 1e-4) return [x, z];
  const surf = (a, b) => { const s = surfaceAt(a, b, look); return s ? phys[s] : 'fairway'; };
  const hla = Math.atan2(-gx, gz) * 180 / Math.PI;                  // straight down the fall line (0 = −z, + = right)
  const r = simulate({ Speed: 0.1, VLA: 0, HLA: hla, TotalSpin: 0, SpinAxis: 0 },
    { putt: true, stimp, groundAt: (a, b) => g(a + x, b + z), surfaceAt: (a, b) => surf(a + x, b + z) });
  const p = r.pts[r.pts.length - 1].p;
  return Math.hypot(p[0], p[2]) < 0.03 ? [x, z] : [x + p[0], z + p[2]];
}
