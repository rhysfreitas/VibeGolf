// Smallhaven: each hole's ground, surfaces and solid things from the house (house.mjs, world.mjs) and the hole data
// (holes.mjs). The house is real metres; the ball flies in course metres (×60: X = 60x, Z = −60y, Y = 60h).
//
// A hole's ground is a height field: the highest top of anything you can stand on under the hole's `cap` (its
// ceiling), else the lawn. Anything that rises through the cap (a wall, a bookcase, the fridge) is ground too, as a
// cliff 2 m over the cap: the game's physics knocks a ball back off it or drops it at its foot (wallSoak 0.45, round
// 0). What hangs over the floor (ceilings, the chandeliers, the arcade's roof) is solid (`solidAt`), and so are the pool
// table's cushions and the sandbox's timbers, with no soak: they play the ball straight back (Rhys's picks, round 0).
// Outdoors the roofs are ground.
//
// Surfaces (the plan's names; `ENGINE` maps them to physics.js): tee, green, fringe, fairway (hard floors, rugs,
// stone, decking, the stair treads, mown lawn), firstcut (the duvet; first cut on the lawn), rough (soft furniture,
// the drawers, the study rug's fringe), uncut (lawn left 20 ft tall: a hack out, the Wrecker's Reach tussock lie),
// sand (flour, the sandbox, clippings), water (the pool, the sink, the puddle), fall (penalty ground: the floor below a
// counter, a table or a rail; the pockets), wall (the top of anything over the cap), roof.
import { BOXES, L, SURF as KSURF, SOAK, ROOFS, TOWER, POCKETS } from './house.mjs';
import { lawnAt, inPlan, heights, duvetAt, atlasAt, OVERHEAD } from './world.mjs';
import { HOLES, SCALE, project, along, dirAt } from './holes.mjs';
import { makeGreen, makeFairway } from './shapes.mjs';
import { smooth, clamp } from './geo.mjs';

export const SURFS = ['tee', 'green', 'fringe', 'fairway', 'firstcut', 'rough', 'uncut', 'sand', 'water', 'fall', 'wall', 'roof'];
export const ENGINE = { tee: 'tee', green: 'green', fringe: 'fringe', fairway: 'fairway', firstcut: 'firstcut', rough: 'rough', uncut: 'tussock', sand: 'sand', water: 'water', fall: 'water', wall: 'desert', roof: 'rough' };
export const PENALTY = new Set(['water', 'fall']);
const S = SCALE;
export const toC = (x, y) => [x * S, -y * S];          // real (x, y) → course (X, Z)
export const toR = (X, Z) => [X / S, -Z / S];
const FLOORS = new Set(['boards', 'herringbone', 'stone', 'tile', 'hallrug', 'rugfamily', 'studyrug', 'paving', 'decking']);
const SOFT = new Set(['bed', 'sofa', 'books', 'hose']);
const BOUNCE = new Set(['cushion', 'timber']);         // solid with no soak, not ground

// a coarse bin of the boxes (1 m real) so a lookup reads only the boxes near a point
const BIN = new Map(), bk = (i, j) => i * 1000 + j;
const footprint = b => {
  if (b.c) return [b.c[0] - b.r, b.c[1] - b.r, b.c[0] + b.r, b.c[1] + b.r];
  if (b.cx !== undefined) { const r = Math.hypot(b.w, b.d) / 2; return [b.cx - r, b.cy - r, b.cx + r, b.cy + r]; }
  return [b.x0, b.y0, b.x1, b.y1];
};
for (const b of BOXES) { const [x0, y0, x1, y1] = footprint(b); for (let i = Math.floor(x0); i <= Math.floor(x1); i++) for (let j = Math.floor(y0); j <= Math.floor(y1); j++) { const k = bk(i, j); if (!BIN.has(k)) BIN.set(k, []); BIN.get(k).push(b); } }
const near = (x, y) => BIN.get(bk(Math.floor(x), Math.floor(y))) || [];

// the roofs (outdoors: ground)
function roofAt(x, y) {
  let h = null;
  for (const r of ROOFS) {
    const [x0, x1, y0, y1] = r.roof; if (x < x0 || x > x1 || y < y0 || y > y1) continue;
    const t = r.axis === 'x' ? 1 - Math.abs(y - (y0 + y1) / 2) / ((y1 - y0) / 2) : 1 - Math.abs(x - (x0 + x1) / 2) / ((x1 - x0) / 2);
    const v = r.eave + (r.ridge - r.eave) * t; if (h === null || v > h) h = v;
  }
  const [x0, x1, y0, y1] = TOWER.roof;
  if (x >= x0 && x <= x1 && y >= y0 && y <= y1) { const t = 1 - Math.max(Math.abs(x - (x0 + x1) / 2) / ((x1 - x0) / 2), Math.abs(y - (y0 + y1) / 2) / ((y1 - y0) / 2)); const v = TOWER.eave + (TOWER.apex - TOWER.eave) * t; if (h === null || v > h) h = v; }
  return h;
}

// what stands at (x, y) for a hole with ceiling `cap` (real metres): { h, k, wall }
export function standAt(x, y, cap, outdoors) {
  let g = null, k = null, wall = false;
  for (const b of near(x, y)) {
    if (OVERHEAD.has(b.k) || BOUNCE.has(b.k)) continue;
    if (!inPlan(b, x, y)) continue;
    let [h0, h1] = heights(b, x, y);
    if (b.k === 'duvet') h1 = duvetAt(x, y);
    if (b.k === 'atlas') h1 = atlasAt(b, x, y);
    if (b.k === 'puddle') return { h: h1, k: 'puddle' };
    if (h1 > cap) { if (h0 >= cap - 0.05) continue; h1 = cap + 0.034; }   // through the cap: a wall 2 m over it
    if (g === null || h1 > g) { g = h1; k = b.k; wall = h1 > cap; }
  }
  if (outdoors) { const r = roofAt(x, y); if (r !== null && (g === null || r > g)) return { h: r, k: 'roof', wall: false }; }
  if (k === 'felt' || k === 'cushion') for (const p of POCKETS) if (Math.hypot(x - p.c[0], y - p.c[1]) < p.r) return { h: L.gf + 0.3, k: 'pocket' };
  const lawn = lawnAt(x, y);
  if (g === null || g < lawn) return { h: lawn, k: 'lawn', wall: false };
  return { h: g, k, wall };
}

// ---- each hole
export function buildHole(hh) {
  const cap = hh.cap, outdoors = hh.n >= 6, line = hh.line, lineC = line.map(p => toC(...p));
  const last = lineC.at(-1), prev = lineC.at(-2), endHead = Math.atan2(last[0] - prev[0], -(last[1] - prev[1]));
  // the lawn green (8, 9): lobes in course metres, levelled to the pin and given its fall and features
  let gm = null, gUV = null, greenY = null;
  const G = hh.green;
  if (G.lawn) {
    const GR = makeGreen(last, endHead, { seed: 70 + hh.n, lobes: G.lawn.lobes, wob: 1.2 });
    gm = GR.gm; gUV = GR.uv;
    const pinH = lawnAt(...hh.pin);
    greenY = (x, y) => {
      const [u, v] = gUV(...toC(x, y)), f = G.lawn.fall, a = f.toward * Math.PI / 180;
      let dy = -(u * Math.sin(a) + v * Math.cos(a)) * f.pct / 100;
      if (G.lawn.bowl) { const b = G.lawn.bowl, d = Math.hypot(u - b.at[0], v - b.at[1]); dy -= b.h * Math.exp(-((d / (b.r / 1.6)) ** 2)); }
      return pinH + dy / S;
    };
  }
  const gOval = G.oval ? (x, y) => { const [cx, cy, rx, ry, rot] = G.oval, a = rot * Math.PI / 180, dx = x - cx, dy = y - cy, u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a); return Math.hypot(u / rx, v / ry); } : null;
  const fwD = hh.fairway ? makeFairway(lineC, hh.fairway.map(p => ({ ...p, e: p.e.map(([s, a, b]) => [s * S, a * S, b * S]), wob: 2.5 }))) : null;
  const bunkers = (hh.bunkers || []).map(b => ({ ...b, a: b.rot * Math.PI / 180 }));
  const inBunker = (x, y) => bunkers.some(b => { const dx = x - b.at[0], dy = y - b.at[1], u = dx * Math.cos(b.a) + dy * Math.sin(b.a), v = -dx * Math.sin(b.a) + dy * Math.cos(b.a); return Math.hypot(u / b.rx, v / b.ry) < 1 + 0.08 * Math.sin(Math.atan2(v, u) * 3 + hh.n); });
  const tees = [...Object.entries(hh.teePts).map(([k, p]) => ({ k, p })), { k: 'tips', p: hh.tipsPt }];

  // ground (real metres)
  function stand(x, y) {
    const s = standAt(x, y, cap, outdoors);
    if (greenY && s.k === 'lawn') {
      const go = gm(...toC(x, y));
      if (go < 9) { const t = 1 - smooth((go + 1) / 10); s.h = s.h + (greenY(x, y) - s.h) * t; }
    }
    if (hh.teeH) for (const t of tees) if (hh.teeH[t.k] !== undefined && Math.hypot(x - t.p[0], y - t.p[1]) < 0.01) s.h = hh.teeH[t.k];
    return s;
  }
  function surface(x, y, s = stand(x, y)) {
    const k = s.k;
    if (s.wall) return 'wall';
    if (k === 'roof') return 'roof';
    if (k === 'pocket') return 'fall';
    if (k === 'water' || k === 'sink' || k === 'puddle') return 'water';
    if (k === 'sand' || k === 'flour') return 'sand';
    // greens: the object, or the lawn green
    if (G.obj && k === G.obj) return gOval ? (gOval(x, y) < 1 ? 'green' : 'fringe') : 'green';
    if (G.lawn && k === 'lawn') { const go = gm(...toC(x, y)); if (go < 0) return 'green'; if (go < G.lawn.apron) return 'fringe'; }
    // tee pads: 0.09 × 0.1 m real (5.4 × 6 m) round each tee spot, on whatever it stands on
    for (const t of tees) if (Math.abs(x - t.p[0]) < 0.045 && Math.abs(y - t.p[1]) < 0.05 && k !== 'lounger') return 'tee';
    if (k === 'lounger' || k === 'stool' || k === 'board' || k === 'shelf' || k === 'cabinet') return 'tee';
    if (hh.falls && FLOORS.has(k) && Math.abs(s.h - hh.falls.level) < 0.03) return 'fall';
    if (k === 'lawn') {
      if (inBunker(x, y)) return 'sand';
      const [X, Z] = toC(x, y), fd = fwD ? fwD(X, Z) : 99;
      // the tee boxes: mown short round each tee (first cut, so no tee sits on fairway) and a first-cut walk from the
      // back tee to where the fairway starts
      for (const t of tees) if (Math.hypot(x - t.p[0], y - t.p[1]) < 0.22) return 'firstcut';
      if (hh.walk) { const pr = project(line, x, y); if (pr.s > -0.6 && pr.s < hh.walk && Math.abs(pr.off) < 0.3) return 'firstcut'; }
      if (fd < 0) return 'fairway';
      for (const [cx, cy, r] of hh.mown || []) if (Math.hypot(x - cx, y - cy) < r) return 'fairway';
      if (hh.mownBox) { const [a, b, c, d] = hh.mownBox; if (x > a && x < b && y > c && y < d) return 'fairway'; }
      if (hh.cut) { const pr = project(line, x, y); if (Math.sign(pr.off) === hh.cut.side && pr.s > hh.cut.from && pr.s < hh.cut.to && x < 9.85) return 'firstcut'; }
      if (fd < 5 || (G.lawn && gm(X, Z) < G.lawn.apron + 6)) return 'firstcut';
      if (hh.n === 6) return 'fairway';   // the lawn off the courtyard steps is mown (the 6th's "long: down a step")
      return 'uncut';
    }
    if (k === 'duvet') return 'firstcut';
    if (k === 'studyrug') { const e = Math.min(x - 11.0, 15.0 - x, y - 23.0, 28.2 - y); if (e < 0.05) return 'rough'; }
    if (k === 'drawer' || SOFT.has(k)) return 'rough';
    return KSURF[k] || 'fairway';
  }
  // solid things over the ground (course metres in, outward normal out, with soak)
  function solidAt(X, Y, Z) {
    const x = X / S, y = -Z / S, hgt = Y / S;
    for (const b of near(x, y)) {
      const bounce = BOUNCE.has(b.k);
      if (!bounce && !OVERHEAD.has(b.k)) { const [h0] = heights(b, x, y); if (h0 < cap - 0.05) continue; }
      if (b.k === 'crown' || b.k === 'pergola') continue;
      const [h0, h1] = heights(b, x, y);
      if (hgt < h0 || hgt > h1 || !inPlan(b, x, y)) continue;
      // the nearest face
      let n = [0, 1, 0], d = h1 - hgt;
      if (hgt - h0 < d) { d = hgt - h0; n = [0, -1, 0]; }
      if (!b.c && b.cx === undefined) for (const [dd, nn] of [[x - b.x0, [-1, 0, 0]], [b.x1 - x, [1, 0, 0]], [y - b.y0, [0, 0, 1]], [b.y1 - y, [0, 0, -1]]]) if (dd < d) { d = dd; n = nn; }
      if (b.c) { const r = b.r - Math.hypot(x - b.c[0], y - b.c[1]); if (r < d) { const l = Math.hypot(x - b.c[0], y - b.c[1]) || 1; n = [(x - b.c[0]) / l, 0, -(y - b.c[1]) / l]; } }
      const o = n.slice(); o.soak = bounce ? 0 : (SOAK[b.k] ?? SOAK.default);
      return o;
    }
    return null;
  }
  // over a point: what hangs above the ground there (real metres; for the overhead check)
  function overhead(x, y) {
    const s = stand(x, y); let lo = null;
    for (const b of near(x, y)) {
      if (!inPlan(b, x, y)) continue;
      const [h0] = heights(b, x, y);
      if (h0 <= s.h + 1e-4) continue;
      if (lo === null || h0 < lo) lo = h0;
    }
    return lo === null ? null : lo - s.h;
  }
  const ground = (X, Z) => stand(X / S, -Z / S).h * S;
  const surfC = (X, Z) => surface(X / S, -Z / S);
  return { h: hh, stand, surface, solidAt, overhead, ground, surfC, gm, fwD, lineC };
}
export const BUILT = HOLES.map(buildHole);
