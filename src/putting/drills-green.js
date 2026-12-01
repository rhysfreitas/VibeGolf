// The drills green (Practice Ground, beside the Swing Lab): a green on actuators that reshapes itself between putts.
// Pure, no DOM. PLAN DRAFT (1 December 2026): for Rhys to approve before it goes into the world
// (claude/brief-putting-green.md, Stage 2). Nothing in the game uses it yet.
//
// Rhys's picks (1 December): it builds new random landforms, not one layout turned up or down; named shapes you can
// go back to sit beside them; the drills call the shape (pick the pace ladder or make circle and the green brings up
// the lane or the circles); a severity setting (Gentle, Tour, Wild): you choose the strength, the game the shape.
//
// A shape is a list of landform pieces, all smooth and none narrower than about 4 m (the actuators stand about every
// 2 m, so the green can't make a bump its machinery couldn't):
//   tilt   { k: 'tilt', g, dir }                          the whole green leaning g (rise/run) down toward compass dir
//   mound  { k: 'mound', x, z, sa, sb, rot, h }           a crown (h > 0) or a bowl (h < 0), sa × sb spread
//   ridge  { k: 'ridge', x, z, rot, len, s, h }           a spine (h > 0) or a swale (h < 0) along a line len long
//   tier   { k: 'tier', x, z, rot, h, w, bend }           a step of h up across a line (the high side to the right of
//                                                          rot's direction), its face w wide, bent by bend
//   shelf  { k: 'shelf', x, z, a, b, rot, h, w }          a plateau a × b raised h, its banks w wide
// Tier faces and shelf banks are faces: steeper than the rest, as a ball rolls off them. Everywhere else stays under
// the severity's slope limit, so a ball stops anywhere it can at the green speeds offered.
//
// Local coordinates in metres: origin at the green's middle, x east, z south (toward the tee line); north (−z) is
// downrange. Heights are above the green's middle.
//
//   const S = makeShape({ seed, severity: 'tour', drill: null, recent })   // or namedShape('tour', 'tour', drill)
//   heightAt(x, z, S) · surfaceAt(x, z) · CUPS (nine, fixed) · S.maxSlope · blendHeight(x, z, A, B, t)

export const FT = 0.3048;
// where it sits on the campus (practice-ground.js coordinates): its middle, and the deck's height over the pad
export const SITE = { x: 120, z: -12, deck: 0.6 };

// the outline: a rounded box (superellipse, n 2.6) 46 × 33 m with lobes so it isn't an oval; about 1,300 m²
const OUT = { a: 23, b: 16.5, n: 2.6, lobes: [[2, 0.05, 0.6], [3, 0.04, -0.4], [5, 0.025, 1.1]] };
export const COLLAR = 1.4;                    // fringe round the green, on the deck, before the steel edge

export function edgeRadius(th) {              // distance from the middle to the edge at angle th (x = cos, z = sin)
  const c = Math.cos(th), s = Math.sin(th), n = OUT.n;
  const r0 = 1 / Math.pow(Math.pow(Math.abs(c) / OUT.a, n) + Math.pow(Math.abs(s) / OUT.b, n), 1 / n);
  let k = 1; for (const [m, amp, ph] of OUT.lobes) k += amp * Math.sin(m * th + ph);
  return r0 * k;
}
export const edgeDist = (x, z) => edgeRadius(Math.atan2(z, x)) - Math.hypot(x, z);   // + inside, metres (radially)
export const inside = (x, z) => edgeDist(x, z) > 0;
export const onDeck = (x, z) => edgeDist(x, z) > -COLLAR;
export const surfaceAt = (x, z) => (inside(x, z) ? 'green' : onDeck(x, z) ? 'fringe' : null);

// the drills, brought up when a drill calls for them
export const LANE = { x: -16, z0: -9.5, len: 60 * FT, w: 3, past: 3 * FT, start: 1.2 };   // the hole at z0, marks south
export const RINGS = [3 * FT, 6 * FT, 9 * FT];
export const CIRCLES = [
  { id: 'c2', x: -4, z: 7, slope: 0.02, fall: 245, r: 2.9 },      // fall: compass bearing the slope runs down to
  { id: 'c4', x: -6.5, z: -8.5, slope: 0.04, fall: 295, r: 2.9 },
];
const BAND = 3.2, LANE_BAND = 3.2;            // metres over which a drill blends into the shape round it
export const DRILL_ZONES = { lane: [{ x: LANE.x, z: LANE.z0 + LANE.len / 2, r: 13 }], circles: CIRCLES.map(c => ({ x: c.x, z: c.z, r: c.r + BAND })) };

// severity: how strong the shape is (Rhys picks it; the game picks the shape)
export const SEVERITY = {
  gentle: { id: 'gentle', name: 'Gentle', scale: 0.45, maxSlope: 0.03, maxStimp: 13 },
  tour:   { id: 'tour', name: 'Tour', scale: 1, maxSlope: 0.055, maxStimp: 13 },
  wild:   { id: 'wild', name: 'Wild', scale: 1.5, maxSlope: 0.075, maxStimp: 10 },
};
export const CUP_SLOPE = 0.03;

const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const dsstep = (a, b, x) => { const t = (x - a) / (b - a); return t <= 0 || t >= 1 ? 0 : 6 * t * (1 - t) / (b - a); };
const bearing = deg => { const r = deg * Math.PI / 180; return [Math.sin(r), -Math.cos(r)]; };   // compass: 0 = north (−z)
// a piece's own axes: u along rot (a compass bearing), v to its right
const local = (x, z, f) => { const [dx, dz] = bearing(f.rot || 0), px = x - f.x, pz = z - f.z; return [px * dx + pz * dz, px * -dz + pz * dx]; };

// one piece's height at a spot, and whether the spot is on its face
function piece(f, x, z) {
  switch (f.k) {
    case 'tilt': { const [tx, tz] = bearing(f.dir); return -f.g * (x * tx + z * tz); }
    case 'mound': { const [u, v] = local(x, z, f); return f.h * Math.exp(-((u / f.sa) ** 2 + (v / f.sb) ** 2) / 2); }
    case 'ridge': { const [u, v] = local(x, z, f), du = Math.max(0, Math.abs(u) - f.len / 2); return f.h * Math.exp(-(du * du + v * v) / (2 * f.s * f.s)); }
    case 'tier': { const [u, v] = local(x, z, f); return f.h * sstep(-f.w / 2, f.w / 2, v - (f.bend || 0) * u * u / 100); }
    case 'shelf': { const [u, v] = local(x, z, f), r = Math.pow((u / f.a) ** 4 + (v / f.b) ** 4, 0.25), d = (r - 1) * Math.min(f.a, f.b); return f.h * (1 - sstep(-f.w / 2, f.w / 2, d)); }
  }
  return 0;
}
function onFace(f, x, z) {
  if (f.k === 'tier') { const [u, v] = local(x, z, f); return Math.abs(v - (f.bend || 0) * u * u / 100) < f.w * 0.62; }
  if (f.k === 'shelf') { const [u, v] = local(x, z, f), r = Math.pow((u / f.a) ** 4 + (v / f.b) ** 4, 0.25), d = (r - 1) * Math.min(f.a, f.b); return Math.abs(d) < f.w * 0.62; }
  return false;
}
// when a drill is called the green calms round it: the pieces fade out over 6 m or so toward the drill
function calm(x, z, S) {
  let w = 0;
  for (const d of S.drills || []) {
    if (d === 'lane') w = Math.max(w, 1 - sstep(1.5, 7.5, laneDist(x, z)));
    if (d === 'circles') for (const c of CIRCLES) w = Math.max(w, 1 - sstep(c.r + 0.5, c.r + 6.5, Math.hypot(x - c.x, z - c.z)));
  }
  return w;
}
function freeAt(x, z, S) {
  let h = 0, t = 0;
  for (const f of S.pieces) { const v = piece(f, x, z); if (f.k === 'tilt') t += v; else h += v; }
  return t + h * S.k * (S.drills && S.drills.length ? 1 - calm(x, z, S) : 1);
}
// faces: tier faces, shelf banks and the bands where a drill meets the green round it (a ball rolls off them)
export function isFace(x, z, S) {
  if (S.pieces.some(f => onFace(f, x, z))) return true;
  const D = S.drills || [];
  if (D.includes('lane')) { const d = laneDist(x, z); if (d > 0 && d < LANE_BAND) return true; }
  if (D.includes('circles')) for (const c of CIRCLES) { const d = Math.hypot(x - c.x, z - c.z); if (d > c.r && d < c.r + BAND) return true; }
  return false;
}

function laneDist(x, z) {                              // distance outside the lane's strip (0 inside)
  const dx = Math.max(0, Math.abs(x - LANE.x) - LANE.w / 2);
  const dz = Math.max(0, LANE.z0 - LANE.past - 0.6 - z, z - (LANE.z0 + LANE.len + LANE.start));
  return Math.hypot(dx, dz);
}

// The nine cups are fixed (Rhys, 1 December: moving holes would be unrealistic; a green that changes shape is at
// least close to possible). Only the ground moves: where the shape would lean more than 2.5% at a hole, the
// machinery takes out just the excess lean round it (its curves stay), fading out 1.2 to 3.6 m from the hole. The circle cups sit on their 2%
// and 4% by design when the circles are up.
export const CUPS = [
  { n: 1, x: LANE.x, z: LANE.z0, name: 'Lane' }, { n: 2, x: CIRCLES[0].x, z: CIRCLES[0].z, name: '2% circle' },
  { n: 3, x: CIRCLES[1].x, z: CIRCLES[1].z, name: '4% circle' }, { n: 4, x: 5, z: 3, name: 'Middle' },
  { n: 5, x: 7.5, z: -11, name: 'North' }, { n: 6, x: 6, z: 10.5, name: 'South' },
  { n: 7, x: 17.5, z: -8, name: 'East, north' }, { n: 8, x: 20, z: 1, name: 'East, back' }, { n: 9, x: 16.5, z: 9.5, name: 'East, south' },
];
const PAD = { r0: 1.2, r1: 3.6, max: 0.025 };
export function heightAt(x, z, S) {
  let h = shapeAt(x, z, S);
  for (const c of CUPS) {
    const d = Math.hypot(x - c.x, z - c.z);
    if (d >= PAD.r1 || ((c.n === 2 || c.n === 3) && (S.drills || []).includes('circles'))) continue;
    const e = 0.4;
    const gx = (shapeAt(c.x + e, c.z, S) - shapeAt(c.x - e, c.z, S)) / (2 * e), gz = (shapeAt(c.x, c.z + e, S) - shapeAt(c.x, c.z - e, S)) / (2 * e);
    const g = Math.hypot(gx, gz); if (g <= PAD.max) continue;
    const k = 1 - PAD.max / g, w = 1 - sstep(PAD.r0, PAD.r1, d);
    h -= k * (gx * (x - c.x) + gz * (z - c.z)) * w;
  }
  return h;
}

// the shape, with the drill it was called for brought up (the lane level; the circles on 2% and 4%)
function shapeAt(x, z, S) {
  let h = freeAt(x, z, S);
  const D = S.drills || [];
  if (D.includes('lane')) {
    const w = 1 - sstep(0, LANE_BAND, laneDist(x, z));
    if (w > 0) h += (freeAt(LANE.x, LANE.z0 + LANE.len / 2, S) - h) * w;
  }
  if (D.includes('circles')) for (const c of CIRCLES) {
    const d = Math.hypot(x - c.x, z - c.z), w = 1 - sstep(c.r, c.r + BAND, d);
    if (w <= 0) continue;
    const [fx, fz] = bearing(c.fall), t = freeAt(c.x, c.z, S) - c.slope * ((x - c.x) * fx + (z - c.z) * fz);
    h += (t - h) * w;
  }
  return h;
}
// a reshape: two seconds blending one surface into the next (never with a ball rolling or a putt set up)
export const blendHeight = (x, z, A, B, t) => { const s = sstep(0, 1, t); return heightAt(x, z, A) * (1 - s) + heightAt(x, z, B) * s; };

export function slopeAt(x, z, S, e = 0.25) {
  const gx = (heightAt(x + e, z, S) - heightAt(x - e, z, S)) / (2 * e), gz = (heightAt(x, z + e, S) - heightAt(x, z - e, S)) / (2 * e);
  return { s: Math.hypot(gx, gz), gx, gz, down: ((Math.atan2(-gx, gz) * 180 / Math.PI) + 180 + 360) % 360 };
}
// steepest ground off the faces, sampled every `step` m over the green
export function maxSlope(S, step = 0.5) {
  let m = 0, at = null;
  for (let x = -24; x <= 24; x += step) for (let z = -18; z <= 18; z += step) {
    if (!inside(x, z) || isFace(x, z, S)) continue;
    const s = slopeAt(x, z, S).s; if (s > m) { m = s; at = [x, z]; }
  }
  return { s: m, at };
}
export function area(step = 0.25) {
  let n = 0; for (let x = -26; x <= 26; x += step) for (let z = -20; z <= 20; z += step) if (inside(x, z)) n++;
  return n * step * step;
}

/* ---------- named shapes: ones to come back to ---------- */
const NAMED = {
  flat: { name: 'Flat', pieces: [] },
  tour: { name: 'Tour', pieces: [ // the plan's first layout: an east tier, a hump with a cup on its crown, a valley north
    { k: 'tilt', g: 0.01, dir: 270 }, { k: 'mound', x: 5, z: 3, sa: 3.2, sb: 3.2, rot: 0, h: 0.24 },
    { k: 'mound', x: 7, z: -11, sa: 2.4, sb: 3.8, rot: 0, h: -0.18 }, { k: 'tier', x: 12, z: 0, rot: 10, h: 0.4, w: 3.2, bend: 0 }] },
  biarritz: { name: 'Biarritz', pieces: [ // a deep swale right across, front and back level with each other
    { k: 'tilt', g: 0.008, dir: 200 }, { k: 'ridge', x: 3, z: 0, rot: 95, len: 40, s: 3.4, h: -0.3 },
    { k: 'mound', x: -12, z: 9, sa: 4, sb: 3, rot: 30, h: 0.1 }] },
  plateau: { name: 'Double plateau', pieces: [ // two raised shelves, front-left and back-right, a valley between
    { k: 'tilt', g: 0.008, dir: 250 }, { k: 'shelf', x: -9, z: 6, a: 6.5, b: 8, rot: 0, h: 0.32, w: 3.2 },
    { k: 'shelf', x: 17, z: -3, a: 8.5, b: 6.5, rot: 0, h: 0.38, w: 3.2 }, { k: 'ridge', x: 3, z: -2, rot: 40, len: 10, s: 2.6, h: -0.08 }] },
};
export const NAMED_IDS = Object.keys(NAMED);

/* ---------- random shapes ---------- */
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const KINDS = [['mound', 3], ['bowl', 2], ['ridge', 2], ['swale', 2], ['tier', 2], ['shelf', 1]];

function randomPieces(R) {
  const U = (a, b) => a + (b - a) * R();
  const pickKind = () => { let t = R() * KINDS.reduce((s, k) => s + k[1], 0); for (const [k, w] of KINDS) if ((t -= w) < 0) return k; return 'mound'; };
  const spot = (margin) => { for (let i = 0; i < 60; i++) { const x = U(-20, 20), z = U(-14, 14); if (edgeDist(x, z) > margin) return [x, z]; } return [0, 0]; };
  const pieces = [{ k: 'tilt', g: U(0.005, 0.012), dir: U(0, 360) }];
  const n = 3 + Math.floor(R() * 3), count = {}, placed = [];
  let faces = 0;
  for (let tries = 0; pieces.length < n + 1 && tries < 40; tries++) {
    let kind = pickKind();
    if ((kind === 'tier' || kind === 'shelf') && faces >= 1) continue;           // one face-maker a shape
    if ((count[kind] || 0) >= 2) continue;
    // a face (tier or shelf) must keep clear of every hole, as the cups don't move: try a few places for it
    const clear = f => !CUPS.some(c => { for (let a = 0; a < 6.3; a += 0.8) if (onFace({ ...f, w: f.w + 2.6 }, c.x + Math.cos(a), c.z + Math.sin(a))) return true; return false; });
    let f = null, x = 0, z = 0;
    for (let k = 0; k < (kind === 'tier' || kind === 'shelf' ? 30 : 1) && !f; k++) {
      [x, z] = spot(kind === 'tier' ? -6 : 3);
      if (placed.some(([px, pz]) => Math.hypot(px - x, pz - z) < 9)) continue;
      let g;
      if (kind === 'mound' || kind === 'bowl') g = { k: 'mound', x, z, sa: U(2.6, 5), sb: U(2.4, 4), rot: U(0, 180), h: (kind === 'bowl' ? -1 : 1) * U(0.14, 0.28) };
      else if (kind === 'ridge' || kind === 'swale') g = { k: 'ridge', x, z, rot: U(0, 180), len: U(6, 22), s: U(2.2, 3.4), h: (kind === 'swale' ? -1 : 1) * U(0.1, 0.22) };
      else if (kind === 'tier') g = { k: 'tier', x, z, rot: U(0, 360), h: U(0.25, 0.45), w: U(2.8, 3.6), bend: U(-1.2, 1.2) };
      else g = { k: 'shelf', x, z, a: U(6, 10), b: U(4.5, 7), rot: U(0, 180), h: U(0.22, 0.38), w: U(2.8, 3.4) };
      if ((g.k === 'tier' || g.k === 'shelf') && !clear(g)) continue;
      f = g;
    }
    if (!f) continue;
    pieces.push(f); placed.push([x, z]); count[kind] = (count[kind] || 0) + 1;
    if (kind === 'tier' || kind === 'shelf') faces++;
  }
  return pieces;
}

const pickCups = () => CUPS.map(c => [c.x, c.z]);

// scale the pieces down until the ground off the faces is under the severity's limit (drills included)
function fit(S, sev) {
  for (let i = 0; i < 12; i++) { const m = maxSlope(S, 0.75); S.maxSlope = m.s; if (m.s <= sev.maxSlope) return S; S.k *= Math.max(0.75, Math.min(0.97, sev.maxSlope / m.s)); }
  S.maxSlope = maxSlope(S, 0.75).s;
  return S;
}

const drillsOf = drill => (drill === 'pace' || drill === 'lane' ? ['lane'] : drill === 'circle' || drill === 'circles' ? ['circles'] : Array.isArray(drill) ? drill : []);
// with the pace lane up, the green leans across it (east or west, whichever is nearer), so the lane sits level in it
function forDrills(pieces, drills) {
  if (!drills.includes('lane')) return pieces;
  return pieces.map(f => (f.k === 'tilt' ? { ...f, dir: Math.abs(((f.dir - 90 + 540) % 360) - 180) < 90 ? 90 : 270 } : f));
}

export function namedShape(id, severity = 'tour', drill = null) {
  const sev = SEVERITY[severity], N = NAMED[id];
  const dr = drillsOf(drill), S = { id, name: N.name, seed: null, severity, pieces: forDrills(N.pieces, dr), k: sev.scale, drills: dr, maxStimp: sev.maxStimp };
  fit(S, sev); S.cups = pickCups(S, rng(7 + id.length)); return S;
}

// how different two surfaces are: RMS height difference over the green (m), each taken about its own mean
export function difference(A, B, step = 2) {
  const a = [], b = [];
  for (let x = -22; x <= 22; x += step) for (let z = -16; z <= 16; z += step) if (inside(x, z)) { a.push(heightAt(x, z, A)); b.push(heightAt(x, z, B)); }
  const ma = a.reduce((s, v) => s + v, 0) / a.length, mb = b.reduce((s, v) => s + v, 0) / b.length;
  return Math.sqrt(a.reduce((s, v, i) => s + ((v - ma) - (b[i] - mb)) ** 2, 0) / a.length);
}

// a new random shape. recent: the last few shapes; a draw too like one of them is redrawn
export function makeShape({ seed = 1, severity = 'tour', drill = null, recent = [] } = {}) {
  const sev = SEVERITY[severity];
  let S = null;
  for (let t = 0; t < 8; t++) {
    const R = rng(seed * 7919 + t * 104729);
    const dr = drillsOf(drill);
    S = { id: 'shuffle', name: 'Shuffle', seed, severity, pieces: forDrills(randomPieces(R), dr), k: sev.scale, drills: dr, maxStimp: sev.maxStimp };
    fit(S, sev);
    S.cups = pickCups(S, R);
    if (S.cups.length >= 9 && recent.every(P => difference(S, P) > 0.05 * sev.scale)) break;
  }
  return S;
}
