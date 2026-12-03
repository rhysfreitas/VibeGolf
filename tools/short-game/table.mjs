// The short-game turntable, as planned (claude/brief-short-game.md, plan round 1, 2 December 2026).
// Pure: no DOM, no Three.js. The plan book draws from it (plan-data.mjs + plan.py); the build will move it into src/.
// Campus coordinates as practice-ground.js: x east, z south (−z is north, downrange; you hit north like the range).
// The table's own frame: u east, w south when the table stands at angle 0 (its "home"), turned by `ang` degrees
// clockwise as seen from above (the plan's north up).

export const YD = 0.9144;
export const C = { x: -124, z: -185 };          // the table's centre (the sketch Rhys accepted)
export const R = 20;                            // 40 m across (TGL's GreenZone is 41 yd, about 37.5 m)
export const FRAME = 0.25;                      // the slim brushed frame round the edge, flush with the ground

// the green: a rounded box with lobes, so it isn't an oval; about 505 m²
const OUT = { cu: 0, cw: -0.5, a: 12.8, b: 11.6, n: 2.5, lobes: [[2, 0.06, 0.3], [3, 0.05, -1.0], [5, 0.025, 0.7]] };
export const COLLAR = 1.0;
export function edgeRadius(th) {                // th measured in the table frame: u = cos, w = sin
  const c = Math.cos(th), s = Math.sin(th), n = OUT.n;
  const r0 = 1 / Math.pow(Math.pow(Math.abs(c) / OUT.a, n) + Math.pow(Math.abs(s) / OUT.b, n), 1 / n);
  let k = 1; for (const [m, amp, ph] of OUT.lobes) k += amp * Math.sin(m * th + ph);
  return r0 * k;
}
export const greenEdge = (u, w) => { const du = u - OUT.cu, dw = w - OUT.cw; return edgeRadius(Math.atan2(dw, du)) - Math.hypot(du, dw); }; // + inside
export const onGreen = (u, w) => greenEdge(u, w) > 0;

// three bunkers, each a different style: [u, w, rx, rw, rot (deg, the long axis from u), depth, style]
export const BUNKERS = [
  { id: 'pot', name: 'Pot bunker (sod face)', u: -5.2, w: 13.4, rx: 2.1, rw: 2.0, rot: 0, depth: 1.1, face: 'sod' },
  { id: 'flash', name: 'Flashed-face bunker', u: 15.8, w: 3.0, rx: 1.9, rw: 4.4, rot: 12, depth: 0.7, face: 'flashed' },
  { id: 'flat', name: 'Flat-floored bunker', u: -12.4, w: -11.4, rx: 4.8, rw: 1.9, rot: -42, depth: 0.5, face: 'grass bank' },
];
const inEll = (u, w, B, grow = 0) => { const r = B.rot * Math.PI / 180, du = u - B.u, dw = w - B.w, a = du * Math.cos(r) + dw * Math.sin(r), b = -du * Math.sin(r) + dw * Math.cos(r); return (a / (B.rx + grow)) ** 2 + (b / (B.rw + grow)) ** 2 < 1; };
export const bunkerAt = (u, w, grow = 0) => BUNKERS.find(B => inEll(u, w, B, grow)) || null;

// the surrounds: short grass falling away on the back right, rough on the left, apron (first cut) elsewhere
export function surfaceLocal(u, w) {
  const r = Math.hypot(u, w);
  if (r > R) return null;
  if (onGreen(u, w)) return 'green';
  const b = bunkerAt(u, w); if (b) return 'sand';
  if (greenEdge(u, w) > -COLLAR) return 'fringe';
  const th = Math.atan2(w, u) * 180 / Math.PI, wob = 6 * Math.sin(3 * Math.atan2(w, u) + r * 0.35) + 3 * Math.sin(7 * Math.atan2(w, u));
  if (th > -100 + wob && th < -8 + wob) return 'runoff';          // back right: short grass falling away
  if ((th > 140 + wob || th < -165 + wob)) return 'rough';         // the left side
  return 'apron';
}

// five holes with practice pins, as on the drills green; they turn with the table, never move on the green
export const HOLES = [
  { n: 1, u: 1.4, w: 6.9, name: 'Front' }, { n: 2, u: -5.8, w: 3.4, name: 'Over the pot' },
  { n: 3, u: 6.2, w: -4.5, name: 'Over the run-off' }, { n: 4, u: -2.4, w: -8.0, name: 'Back' },
  { n: 5, u: 8.6, w: 2.4, name: 'By the flashed face' },
];

// the table frame ↔ campus
export function toWorld(u, w, ang) { const a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [C.x + u * c - w * s, C.z + u * s + w * c]; }
export function toLocal(x, z, ang) { const a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), dx = x - C.x, dz = z - C.z; return [dx * c + dz * s, -dx * s + dz * c]; }
export const surfaceAt = (x, z, ang) => { const [u, w] = toLocal(x, z, ang); return surfaceLocal(u, w); };

// the line of spots: north up a mown strip at x = C.x, distances in yards from the middle of the green (the table's
// centre). The nearest is on the table's own apron: placed after the table stops, 5 yd short of the green's edge
// along the line, slid back off any sand; the rest are fixed off the table.
export const SPOTS = [17, 25, 35, 50, 75, 100];
export const STRIP = { x: C.x, half: 4, z0: C.z + R + 1, z1: C.z + 100 * YD + 5, rough: 5 };
export function spotAt(yd, ang = 0) {
  if (yd !== SPOTS[0]) return { x: C.x, z: C.z + yd * YD, yd, fixed: true };
  let w = R; while (w > 0 && !onGreen(...toLocal(C.x, C.z + w, ang))) w -= 0.05;
  let z = C.z + w + 5 * YD;
  while (surfaceAt(C.x, z, ang) === 'sand' && z < C.z + R - 0.5) z += 0.1;
  z = Math.min(z, C.z + R - 0.6);
  return { x: C.x, z, yd: (z - C.z) / YD, fixed: false, edge: C.z + w };
}

// what a shot from a spot to a hole asks: the distance, the carry to the green's edge, what lies between
export function shotTo(spot, hole, ang) {
  const [hx, hz] = toWorld(hole.u, hole.w, ang), d = Math.hypot(hx - spot.x, hz - spot.z);
  let carry = null; const over = new Set();
  for (let t = 0; t <= d; t += 0.1) {
    const x = spot.x + (hx - spot.x) * t / d, z = spot.z + (hz - spot.z) * t / d, s = surfaceAt(x, z, ang);
    if (s === 'green' && carry === null) carry = t;
    if (s === 'sand' && carry === null) { const [u, w] = toLocal(x, z, ang); over.add(bunkerAt(u, w).id); }
    if (s === 'runoff' && carry === null) over.add('runoff');
    if (s === 'rough' && carry === null && t > 2) over.add('rough');
  }
  return { yd: d / YD, carryYd: carry === null ? null : carry / YD, rollYd: carry === null ? null : (d - carry) / YD, over: [...over] };
}

/* ---------- reshaping: the drills green's way (lean + three to five pieces, seeded), on this outline ---------- */
export const SEVERITY = { gentle: { name: 'Gentle', scale: 0.45, max: 0.03 }, tour: { name: 'Tour', scale: 1, max: 0.055 }, wild: { name: 'Wild', scale: 1.5, max: 0.075 } };
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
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
export function heightAt(u, w, S) {                       // the green's surface over its mean plane, metres
  let h = rawAt(u, w, S);
  for (const c of HOLES) {
    const d = Math.hypot(u - c.u, w - c.w); if (d >= PAD.r1) continue;
    const e = 0.4, gu = (rawAt(c.u + e, c.w, S) - rawAt(c.u - e, c.w, S)) / (2 * e), gw = (rawAt(c.u, c.w + e, S) - rawAt(c.u, c.w - e, S)) / (2 * e);
    const g = Math.hypot(gu, gw); if (g <= PAD.max) continue;
    h -= (1 - PAD.max / g) * (gu * (u - c.u) + gw * (w - c.w)) * (1 - sstep(PAD.r0, PAD.r1, d));
  }
  return h;
}
export const isFace = (u, w, S) => S.pieces.some(f => onFace(f, u, w));
export function slopeAt(u, w, S, e = 0.25) { const gu = (heightAt(u + e, w, S) - heightAt(u - e, w, S)) / (2 * e), gw = (heightAt(u, w + e, S) - heightAt(u, w - e, S)) / (2 * e); return Math.hypot(gu, gw); }
export function maxSlope(S, step = 0.6) { let m = 0; for (let u = -16; u <= 16; u += step) for (let w = -16; w <= 16; w += step) if (onGreen(u, w) && !isFace(u, w, S)) m = Math.max(m, slopeAt(u, w, S)); return m; }
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function makeShape(seed, severity = 'tour') {
  const R_ = rng(seed * 7919), U = (a, b) => a + (b - a) * R_(), sev = SEVERITY[severity];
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
  const S = { seed, severity, pieces, k: sev.scale };
  for (let i = 0; i < 12; i++) { const m = maxSlope(S, 0.8); S.max = m; if (m <= sev.max) break; S.k *= Math.max(0.75, Math.min(0.97, sev.max / m)); }
  return S;
}
