// The drills green (Practice Ground, beside the Swing Lab): one analytic surface with parameters, so groundAt, the
// physics, the grid and the beads all follow it, and a reshape is a blend between parameter sets. Pure, no DOM.
// PLAN DRAFT (1 December 2026): drawn for Rhys to approve before it goes into the world (claude/brief-putting-green.md,
// Stage 2). Nothing in the game uses it yet.
//
// Local coordinates in metres: origin at the green's middle, x east (right from the tee line), z south (toward the
// tee line), so north (−z) is downrange like everything else on the campus. Heights are above the deck's top edge.
//
//   const g = DRILLS;                        // outline, features, cups
//   heightAt(x, z, SHAPES.tour)             // the surface for a shape (or a blend: mixShapes(a, b, t))
//   inside(x, z)                            // on the putting surface
//   surfaceAt(x, z)                         // 'green' | 'fringe' | null (off the deck)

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

// the fixed drills: they keep their shape in every shape but Flat
export const LANE = { x: -16, z0: -9.5, len: 60 * FT, w: 3, past: 3 * FT, start: 1.2 };   // the hole at z0, marks south
export const RINGS = [3 * FT, 6 * FT, 9 * FT];
export const CIRCLES = [
  { id: 'c2', x: -4, z: 7, slope: 0.02, fall: 245, r: 2.9 },      // fall: compass bearing the slope runs down to
  { id: 'c4', x: -6.5, z: -8.5, slope: 0.04, fall: 295, r: 2.9 },
];
const BAND = 2.8, LANE_BAND = 3;              // metres over which a drill blends into the free surface

// the free surface's features (positions for Tour; Shuffle moves them within limits)
export const FEATURES = {
  hump: { x: 5, z: 3, s: 3.2 },              // a crowned hump (s: its spread)
  valley: { x: 7, z: -11, sx: 3.8, sz: 2.4 },  // a swale running east–west
  tier: { x: 12, lean: 0.18, w: 3.2 },       // the step up to the east tier: x = 12 + 0.18·z, 3.2 m wide
};

// the nine cups ([x, z]); every one on ground of 3% or less, except the two circle cups, which sit on their slopes
export const CUPS = [
  { n: 1, x: LANE.x, z: LANE.z0, name: 'Lane' },
  { n: 2, x: CIRCLES[0].x, z: CIRCLES[0].z, name: '2% circle' },
  { n: 3, x: CIRCLES[1].x, z: CIRCLES[1].z, name: '4% circle' },
  { n: 4, x: 5, z: 3, name: 'Hump crown' },
  { n: 5, x: 7.5, z: -11, name: 'Valley' },
  { n: 6, x: 6, z: 10.5, name: 'Below the hump' },
  { n: 7, x: 17.5, z: -8, name: 'Tier, north' },
  { n: 8, x: 20, z: 1, name: 'Tier, back' },
  { n: 9, x: 16.5, z: 9.5, name: 'Tier, south' },
];

// shapes: the free surface's parameters. dial 0 turns the drills flat too (Flat)
export const SHAPES = {
  flat:   { id: 'flat', name: 'Flat', drills: 0, tilt: 0, tiltDir: 270, hump: 0, valley: 0, tier: 0, roll: 0, maxStimp: 13 },
  gentle: { id: 'gentle', name: 'Gentle', drills: 1, tilt: 0.008, tiltDir: 270, hump: 0.1, valley: 0.08, tier: 0.15, roll: 0, maxStimp: 13 },
  tour:   { id: 'tour', name: 'Tour', drills: 1, tilt: 0.01, tiltDir: 270, hump: 0.24, valley: 0.18, tier: 0.4, roll: 0, maxStimp: 13 },
  wild:   { id: 'wild', name: 'Wild', drills: 1, tilt: 0.012, tiltDir: 270, hump: 0.3, valley: 0.24, tier: 0.5, roll: 0.03, seed: 3, maxStimp: 10 },
};

const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bearing = deg => { const r = deg * Math.PI / 180; return [Math.sin(r), -Math.cos(r)]; };   // compass: 0 = north (−z)

function free(x, z, P, F = FEATURES) {
  const [tx, tz] = bearing(P.tiltDir);
  let h = -P.tilt * (x * tx + z * tz);                 // falls toward tiltDir
  h += P.hump * Math.exp(-((x - F.hump.x) ** 2 + (z - F.hump.z) ** 2) / (2 * F.hump.s ** 2));
  h -= P.valley * Math.exp(-(((x - F.valley.x) / F.valley.sx) ** 2 + ((z - F.valley.z) / F.valley.sz) ** 2) / 2);
  h += P.tier * sstep(-F.tier.w / 2, F.tier.w / 2, x - (F.tier.x + F.tier.lean * z));
  if (P.roll) { const k = P.seed || 1; h += P.roll * (Math.sin(x / 4.3 + k) * Math.cos(z / 3.7 - 0.7 * k) + 0.6 * Math.sin((x + z) / 5.9 + 2 * k)); }
  return h;
}
function laneDist(x, z) {                              // distance outside the lane's strip (0 inside)
  const dx = Math.max(0, Math.abs(x - LANE.x) - LANE.w / 2);
  const dz = Math.max(0, LANE.z0 - LANE.past - 0.6 - z, z - (LANE.z0 + LANE.len + LANE.start));
  return Math.hypot(dx, dz);
}

export function heightAt(x, z, P = SHAPES.tour, F = FEATURES) {
  // the drills keep their shape (level, 2%, 4%) and ride at the free surface's height at their middle
  let h = free(x, z, P, F);
  const k = P.drills ?? 1;
  if (k > 0) {
    const wl = 1 - sstep(0, LANE_BAND, laneDist(x, z));
    if (wl > 0) h += (free(LANE.x, LANE.z0 + LANE.len / 2, P, F) - h) * wl;
    for (const c of CIRCLES) {
      const d = Math.hypot(x - c.x, z - c.z), w = 1 - sstep(c.r, c.r + BAND, d);
      if (w <= 0) continue;
      const [fx, fz] = bearing(c.fall), t = free(c.x, c.z, P, F) - k * c.slope * ((x - c.x) * fx + (z - c.z) * fz);
      h += (t - h) * w;
    }
  }
  return h;
}

// a reshape is a two-second blend between parameter sets (numbers only; features stay put)
export function mixShapes(a, b, t) {
  const o = { ...b }; for (const key of ['drills', 'tilt', 'hump', 'valley', 'tier', 'roll']) o[key] = (a[key] ?? 0) + ((b[key] ?? 0) - (a[key] ?? 0)) * t;
  return o;
}

// slope (rise over run) and its compass bearing downhill at a spot
export function slopeAt(x, z, P = SHAPES.tour, e = 0.25) {
  const gx = (heightAt(x + e, z, P) - heightAt(x - e, z, P)) / (2 * e), gz = (heightAt(x, z + e, P) - heightAt(x, z - e, P)) / (2 * e);
  const s = Math.hypot(gx, gz), down = ((Math.atan2(-gx, gz) * 180 / Math.PI) + 180 + 360) % 360;
  return { s, gx, gz, down };
}

export function area(step = 0.25) {
  let n = 0; for (let x = -26; x <= 26; x += step) for (let z = -20; z <= 20; z += step) if (inside(x, z)) n++;
  return n * step * step;
}
