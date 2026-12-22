// Shooting Gallery rules: pure functions (no DOM, no Three.js) so they can be unit tested.
// Design: claude/brief-shooting-gallery.md and docs/MINIGAMES.md "Shooting Gallery". A booth round the tee and a
// layered scene full of targets; a target is an upright plate facing the tee, hit by the ball in flight (no landing
// needed); its glowing dot is the bullseye. Solo: every target pays once, a bullseye doubles it. Same room (2-4
// players in turns) and later the online race: any hit claims a target, another player's hit steals it, and a hit on
// the dot takes it and locks it for good. Difficulty sets target size, never the speed of anything.
//
// The scene is data (gallery/backwoods.js, gallery/oldwest.js): its TARGETS, LAND (the rock's height, a grid), SLABS
// (rock drums: what the land was first cut from), BOXES (built solids),
// optional BEAMS (decks in the air) and place() (targets that move between swings), BOOTH and GY (the
// ground under the booth). Frame: the ball at the origin on the booth's deck, x right, y up, z = -d downrange, metres.

// The tuning version (play data, claude/brief-play-data.md): bump it whenever a tuning number in this game changes,
// so a review never mixes results from before and after.
export const TUNE_V = 6;   // 6: 36 targets a scene (from 48-50), four ducks, the rock read off the new land (22 December 2026); 5: every target within 30 degrees, the Old West and the carnival squeezed sideways (18 December 2026); 4: a timed game, a hit target is spent, the carnival's coaster (12 December 2026); 3: targets that keep moving
export const YD = 0.9144;
export const BULL = 0.35;           // the dot: a circle 35% of the plate's mean size across (Proposed, brief)
export const BALL = 0.0214;
// A timed game, not a count of swings (Rhys, 12 December 2026). Solo: six minutes on the clock. Same room: a chess
// clock, three minutes each, running only on your own turn; the turn passes after every swing.
export const SOLO_SECONDS = 360;
export const ROOM_SECONDS = 180;
export const CAM = { x: 0, y: 1.6, z: 4.5 };   // the tee camera (back 4.5 m, up 1.6 m), for the sight checks

export const DIFFICULTIES = [
  { id: 'beginner', label: 'Beginner', s: 1.3, note: 'Big targets.' },
  { id: 'amateur', label: 'Amateur', s: 1.0, note: 'Standard targets.' },
  { id: 'pro', label: 'Pro', s: 0.78, note: 'Smaller targets.' },
  { id: 'tour', label: 'Tour', s: 0.6, note: 'Small targets. The dots are a real prize.' },
];

export const CHALLENGES = [
  { id: 'surprise3', text: 'Set off 3 surprises', key: 'surprises', goal: 3 },
  { id: 'sets', text: 'Hit a target on every set piece', key: 'sets', goal: 7 },
  { id: 'hits12', text: 'Hit 12 targets', key: 'targets', goal: 12 },
];

/* ---------- the plates ---------- */
// The targets at a difficulty: sizes scaled, each with its frame. n points from the plate toward the tee
// (horizontally), r along the plate to the right as seen from the tee.
// A scene may keep some targets moving, slowly, even while a ball flies (the Old West's ore carts, the carnival's
// duck row; Rhys, 12 December 2026): scene.place(t, seconds) gives { x, y (the plate's foot), d, away (out of the
// scene for now) } at a time on the game's clock. The layout is the scene at `step` seconds; a moving target also
// carries at(dt), where its plate is dt seconds later, which findHit reads with the ball's own flight times.
export function layout(scene, diff = DIFFICULTIES[1], step = 0) {
  const s = diff.s;
  return {
    s, step,
    targets: scene.TARGETS.map(t0 => {
      const live = scene.place && t0.moving, at = live ? scene.place(t0, step) : null;
      const t = at ? { ...t0, x: at.x, d: at.d, y: at.y + t0.h / 2, away: !!at.away } : t0;
      const z = -t.d, L = Math.hypot(t.x, z) || 1, n = [-t.x / L, 0, -z / L], r = [-n[2], 0, n[0]];
      // a bigger or smaller cut-out stands on the same spot: sizes grow from the plate's foot, not its middle
      const w = t.w * s, h = t.h * s, y = t.y - t.h / 2 + h / 2;
      const out = { ...t, z, y, w, h, n, r, bullR: BULL * (w + h) / 4 };
      if (live) out.at = dt => { const q = scene.place(t0, step + dt); return { x: q.x, y: q.y + h / 2, z: -q.d, away: !!q.away, tilt: q.tilt }; };
      return out;
    }),
  };
}

/* ---------- solids ---------- */
// a rock slab's outline: an ellipse whose radius wobbles round it, the same for the ball and the mesh
// (a slab with p > 2 is a superellipse, squarer the higher p: a cliff's blocky ledge; its wobble is smaller)
export function slabR(s, a) {
  const k = s.i * 1.37;
  if (s.p > 2) {
    const sq = Math.pow(Math.pow(Math.abs(Math.cos(a)), s.p) + Math.pow(Math.abs(Math.sin(a)), s.p), -1 / s.p);
    return sq * (1 + 0.04 * Math.sin(3 * a + k) + 0.03 * Math.sin(5 * a + 2.1 * k) + 0.02 * Math.sin(9 * a + 0.7 * k));
  }
  return 1 + 0.08 * Math.sin(3 * a + k) + 0.05 * Math.sin(5 * a + 2.1 * k) + 0.035 * Math.sin(9 * a + 0.7 * k);
}
export function inSlabXZ(s, x, d) {
  const ex = (x - s.x) / s.rx, ed = (d - s.d) / s.rz, e = Math.hypot(ex, ed);
  return e <= 0.8 || e <= slabR(s, Math.atan2(ed, ex));
}
// The land of a scene that has one (LAND, gallery/land-<scene>.js: the camp and the town since 22 December 2026, read off
// the land their pictures are drawn from): its height at (x, d), or -Infinity off its edge.
const LANDS = new WeakMap();
export function landAt(scene, x, d) {
  const L = scene.LAND; if (!L) return -Infinity;
  let h = LANDS.get(L); if (!h) { h = Uint8Array.from(atob(L.data), c => c.charCodeAt(0)); LANDS.set(L, h); }
  const i = Math.round((x - L.x0) / L.step), j = Math.round((d - L.d0) / L.step);
  return i < 0 || j < 0 || i >= L.nx || j >= L.nd ? -Infinity : h[i * L.nd + j] / 4 - 9;
}
const LOW = -3.6;                    // land no higher than this is the ground, not a rock (the pond's banks, the wash)
function inBoxXZ(b, x, d) {
  const dx = x - b.x, dd = d - b.d, c = Math.cos(b.rot), sn = Math.sin(b.rot);
  return Math.abs(dx * c + dd * sn) <= b.hw && Math.abs(-dx * sn + dd * c) <= b.hd;
}
const onDeck = (B, x, d) => x >= B.x0 && x <= B.x1 && d <= B.front && d >= -B.back;
// what's solid at a point: 'ground', 'rock', a box's id, 'deck', 'beam', 'roof', or null for open air
export function solidAt(scene, x, y, z) {
  const d = -z, B = scene.BOOTH;
  if (y <= scene.GY) return 'ground';
  const land = landAt(scene, x, d); if (y <= land) return land <= LOW ? 'ground' : 'rock';
  for (const s of scene.SLABS) if (y >= s.y0 && y <= s.y1 && inSlabXZ(s, x, d)) return 'rock';
  for (const b of scene.BOXES) if (y >= b.y0 && y <= b.y1 && inBoxXZ(b, x, d)) return b.id;
  // a deck between two points (the Old West's trestle): { id, a: [x, y, d], b: [x, y, d], hw (half width), th (thickness) }
  for (const m of scene.BEAMS || []) {
    const ex = m.b[0] - m.a[0], ed = m.b[2] - m.a[2], L2 = ex * ex + ed * ed, f = ((x - m.a[0]) * ex + (d - m.a[2]) * ed) / L2;
    if (f < 0 || f > 1) continue;
    const top = m.a[1] + (m.b[1] - m.a[1]) * f;
    if (y <= top && y >= top - m.th && Math.abs((x - m.a[0]) * ed - (d - m.a[2]) * ex) / Math.sqrt(L2) <= m.hw) return m.id;
  }
  if (B && x >= B.x0 && x <= B.x1) {
    if (y < -0.05 && onDeck(B, x, d)) return 'deck';
    if (y >= B.beam.y0 && y <= B.beam.y1 && d <= B.front && d >= B.front - 0.35) return 'beam';
    if (y >= B.roof.front && y <= B.roof.front + 0.3 && d <= B.front && d >= -B.back) return 'roof';
  }
  return null;
}
// the highest surface at or under height y at (x, z): where a ball that stopped there drops to
export function floorBelow(scene, x, y, z) {
  const d = -z, B = scene.BOOTH;
  let f = scene.GY; const land = landAt(scene, x, d); if (land <= y + 0.05 && land > f) f = land;
  for (const s of scene.SLABS) if (s.y1 <= y + 0.05 && s.y1 > f && inSlabXZ(s, x, d)) f = s.y1;
  for (const b of scene.BOXES) if (b.y1 <= y + 0.05 && b.y1 > f && inBoxXZ(b, x, d)) f = b.y1;
  if (B && y >= -0.05 && f < 0 && onDeck(B, x, d)) f = 0;
  return f;
}
// the ground the physics flies over: the deck, else the creek's level (rock is checked by findHit, in the air)
export const groundFor = scene => (x, z) => (scene.BOOTH && onDeck(scene.BOOTH, x, -z) ? 0 : scene.GY);

/* ---------- what the ball hit ---------- */
// pts: physics points (t, p, phase). The first thing the flight meets wins: a plate crossed front to back, or a solid
// (rock, the cabin, the ground), which stops it and scores nothing. Returns { hit, near }:
//   hit: { kind: 'target', i, p, t, bull, u, v } | { kind: 'solid', what, p, t } | null
//   near: { i, yd } the plate it passed closest to (for "so close"), or null
export function findHit(pts, lay, scene) {
  const T = lay.targets;
  let near = null;
  for (let k = 1; k < pts.length; k++) {
    const a = pts[k - 1], b = pts[k];
    if (a.phase && a.phase !== 'flight') break;
    const A = a.p, P = b.p, dx = P[0] - A[0], dy = P[1] - A[1], dz = P[2] - A[2];
    const at = f => [A[0] + dx * f, A[1] + dy * f, A[2] + dz * f], time = f => a.t + (b.t - a.t) * f;
    let best = null;
    for (const t of T) {
      // a target this player has already hit is spent: the ball goes through where it stood (lay.spent, by index)
      if (lay.spent && lay.spent[t.i]) continue;
      const c = t.at ? t.at(a.t) : t;                    // a moving plate is where it has got to by now
      if (c.away) continue;
      const sa = (A[0] - c.x) * t.n[0] + (A[2] - c.z) * t.n[2], sb = (P[0] - c.x) * t.n[0] + (P[2] - c.z) * t.n[2];
      if (!(sa > 0 && sb <= 0)) continue;
      const f = sa / (sa - sb), q = at(f), u = (q[0] - c.x) * t.r[0] + (q[2] - c.z) * t.r[2], v = q[1] - c.y;
      if (Math.abs(u) <= t.w / 2 + BALL && Math.abs(v) <= t.h / 2 + BALL) {
        if (!best || f < best.f) best = { f, kind: 'target', i: t.i, p: q, bull: Math.hypot(u, v) <= t.bullR + BALL, u, v };
      } else {
        const off = Math.hypot(Math.max(0, Math.abs(u) - t.w / 2), Math.max(0, Math.abs(v) - t.h / 2)) / YD;
        if (!near || off < near.yd) near = { i: t.i, yd: off };
      }
    }
    // solids, sampled along the segment (a ball moves well under a metre a step; sample every 0.3 m)
    const len = Math.hypot(dx, dy, dz), n = Math.max(1, Math.ceil(len / 0.3));
    for (let s = 1; s <= n; s++) {
      const f = s / n;
      if (best && f >= best.f) break;
      const q = at(f), what = solidAt(scene, q[0], q[1], q[2]);
      if (what) { best = { f, kind: 'solid', what, p: q }; break; }
    }
    if (best) { const { f, ...h } = best; return { hit: { ...h, t: time(f) }, near: h.kind === 'target' ? null : near }; }
  }
  return { hit: null, near };
}

// The ball after it hits something: it stops dead, pops back a little and drops to the floor under it.
export function dropAfter(pts, hit, scene) {
  const out = pts.filter(q => q.t < hit.t).map(q => ({ ...q, phase: 'flight' }));
  out.push({ t: hit.t, p: [...hit.p], phase: 'flight' });
  const last = out.length > 2 ? out[out.length - 2] : out[0];
  const dt0 = Math.max(1e-3, hit.t - last.t), vx = (hit.p[0] - last.p[0]) / dt0, vz = (hit.p[2] - last.p[2]) / dt0;
  const back = hit.kind === 'target' ? 0.14 : 0.08;
  let v = [-vx * back, 1.2, -vz * back], p = [...hit.p], t = hit.t;
  const floor = () => floorBelow(scene, p[0], hit.p[1], p[2]);
  let fy = floor();
  for (let i = 0; i < 600 && p[1] > fy; i++) {
    const dt = 1 / 60; v[1] -= 9.81 * dt; p = [p[0] + v[0] * dt, Math.max(fy, p[1] + v[1] * dt), p[2] + v[2] * dt]; t += dt;
    out.push({ t, p: [...p], phase: 'flight' }); fy = Math.min(fy, floor());
  }
  out.push({ t: t + 0.4, p: [p[0], fy, p[2]], phase: 'roll' });
  return out;
}

/* ---------- scoring ---------- */
// solo: every target pays once, at its best (a later bullseye on a target you hit plainly tops it up to double)
export function soloAward(paid, t, bull) {
  const v = t.points * (bull ? 2 : 1), had = paid[t.i] || 0;
  if (v <= had) return 0;
  paid[t.i] = v; return v - had;
}
// the race (same room, and online later): claim, steal, lock
export function createRace(n) { return { owner: Array(n).fill(-1), locked: Array(n).fill(false) }; }
// a hit on target i by player p. Returns { result, from }: 'locked' (nothing changes), 'lock' (a bullseye: yours for
// good; from = whoever held it), 'keep' (already yours), 'claim' (it was nobody's), 'steal' (from = the old owner)
export function raceHit(st, i, p, bull) {
  if (st.locked[i]) return { result: 'locked', from: st.owner[i] };
  const from = st.owner[i];
  if (bull) { st.owner[i] = p; st.locked[i] = true; return { result: 'lock', from: from === p ? -1 : from }; }
  if (from === p) return { result: 'keep', from: -1 };
  st.owner[i] = p;
  return from < 0 ? { result: 'claim', from: -1 } : { result: 'steal', from };
}
export const raceScore = (st, p, targets) => targets.reduce((a, t) => a + (st.owner[t.i] === p ? t.points : 0), 0);
export const raceOver = st => st.locked.every(Boolean);

/* ---------- aiming help (Ideal shot, simulated Hit, the odds tool) ---------- */
// the point to aim at: the target's dot
export const aimPoint = t => ({ x: t.x, y: t.y, z: t.z });
// Ball data whose flight passes through `aim` (a point on an upright target), with the shortest club that reaches its
// height there, the swing trimmed to pass through it. sim(ball) → physics result. clubs: long to short.
export function solveAim(sim, clubs, aim, { club = null, traj = 'normal', axis = 0, toolBall } = {}) {
  const D = Math.hypot(aim.x, aim.z), bearing = Math.atan2(aim.x, -aim.z);
  let hla = bearing * 180 / Math.PI;
  const ball = (c, k) => toolBall(c, k, hla, { traj, axis });
  const at = r => {
    const P = r.pts;
    for (let i = 1; i < P.length; i++) {
      const a = Math.hypot(P[i - 1].p[0], P[i - 1].p[2]), b = Math.hypot(P[i].p[0], P[i].p[2]);
      if (b >= D) { const f = (D - a) / ((b - a) || 1), q = j => P[i - 1].p[j] + (P[i].p[j] - P[i - 1].p[j]) * f; return { y: q(1), x: q(0), z: q(2), t: P[i - 1].t + (P[i].t - P[i - 1].t) * f }; }
    }
    return { y: -Infinity, t: r.flightTime };
  };
  let ci = club;
  if (ci == null) { ci = 0; for (let i = clubs.length - 1; i >= 0; i--) { if (at(sim(ball(clubs[i], 1))).y >= aim.y) { ci = i; break; } } }
  const c = clubs[ci];
  let k = 1, h;
  for (let pass = 0; pass < 3; pass++) {
    let lo = 0.3, hi = 1; k = 1; h = at(sim(ball(c, 1)));
    if (h.y > aim.y) { for (let it = 0; it < 18; it++) { k = (lo + hi) / 2; h = at(sim(ball(c, k))); if (h.y > aim.y) hi = k; else lo = k; } k = (lo + hi) / 2; h = at(sim(ball(c, k))); }
    if (!isFinite(h.y)) break;
    const err = bearing - Math.atan2(h.x, -h.z); if (Math.abs(err) < 0.0005) break;
    hla += err * 180 / Math.PI;                          // aim off so a curve (or the wind) brings it back
  }
  return { club: ci, k, ball: ball(c, k), timeToTarget: h.t };
}

// The auto-aim ball for target t: solveAim with the shortest club, and if that flight meets another plate or rock
// first, the next longer clubs (a flatter line) until one gets there. Returns solveAim's answer plus `clear`.
export function solveClear(sim, clubs, t, lay, scene, o = {}) {
  // a moving target is led: aim where it will be when the ball gets there
  const lead = (o2) => { let sol = solveAim(sim, clubs, aimPoint(t), o2); if (t.at) for (let k = 0; k < 2; k++) { const p = t.at(sol.timeToTarget || 0); sol = solveAim(sim, clubs, { x: p.x, y: p.y, z: p.z }, o2); } return sol; };
  const first = lead(o);
  const ok = sol => { const h = findHit(sim(sol.ball).pts, lay, scene).hit; return !!h && h.kind === 'target' && h.i === t.i; };
  if (o.club != null || ok(first)) return { ...first, clear: o.club == null || ok(first) };
  for (let c = first.club - 1; c >= 0; c--) { const sol = lead({ ...o, club: c }); if (ok(sol)) return { ...sol, clear: true }; }
  return { ...first, clear: false };
}

/* ---------- what a target plays like ---------- */
// The yardage on a target's sign (Rhys, 12 December 2026: "it's hard for me to judge what shot to hit"): the flat
// carry of the swing that passes through it, so its height is already counted. A target 80 yd out and 20 m up plays
// far longer than 80. Built once from a small table of straight flights (every club at eight swing lengths), then a
// lookup: the shortest club that gets up to the target at its distance, trimmed until it passes through it.
// flight(clubIndex, k) → physics points of that swing flown straight over ground well below the tee.
export function makePlays(flight, nClubs) {
  const KS = [0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.925, 1];
  const yAt = (P, D) => { // the ball's height when it is D metres out (null if it never gets there)
    for (let i = 1; i < P.length; i++) { const a = Math.hypot(P[i - 1].p[0], P[i - 1].p[2]), b = Math.hypot(P[i].p[0], P[i].p[2]); if (b >= D) return P[i - 1].p[1] + (P[i].p[1] - P[i - 1].p[1]) * (D - a) / ((b - a) || 1); }
    // past where it came down (the table's ground is well below the tee): carry its last fall on, so the lookup stays smooth
    const n = P.length, a = Math.hypot(P[n - 2].p[0], P[n - 2].p[2]), b = Math.hypot(P[n - 1].p[0], P[n - 1].p[2]);
    return b > a ? P[n - 1].p[1] + (P[n - 1].p[1] - P[n - 2].p[1]) * (D - b) / (b - a) : null;
  };
  const carry = P => { for (let i = 2; i < P.length; i++) if (P[i].p[1] <= 0 && P[i - 1].p[1] > 0) { const f = P[i - 1].p[1] / (P[i - 1].p[1] - P[i].p[1]); return Math.hypot(P[i - 1].p[0] + (P[i].p[0] - P[i - 1].p[0]) * f, P[i - 1].p[2] + (P[i].p[2] - P[i - 1].p[2]) * f); } return Math.hypot(P[P.length - 1].p[0], P[P.length - 1].p[2]); };
  const T = []; for (let c = 0; c < nClubs; c++) T.push(KS.map(k => { const P = flight(c, k); return { P, carry: carry(P) }; }));
  // metres out and metres up (from the tee) → yards of flat carry, or null if no club reaches it
  return (D, y) => {
    for (let c = nClubs - 1; c >= 0; c--) { // clubs run long to short: start from the shortest
      const top = yAt(T[c][KS.length - 1].P, D); if (top == null || top < y) continue;
      for (let j = KS.length - 2; j >= 0; j--) {
        const lo = yAt(T[c][j].P, D), hi = yAt(T[c][j + 1].P, D), l = lo == null ? -1e3 : lo;
        if (l <= y || j === 0) { const f = Math.max(0, Math.min(1, (y - l) / ((hi - l) || 1))); return (T[c][j].carry + (T[c][j + 1].carry - T[c][j].carry) * f) / YD; }
      }
    }
    return null;
  };
}

/* ---------- the layout checks (tests, and the blockout's review) ---------- */
// Does anything stand between the tee camera and target i's dot? Returns null, or { what, i? } for the first blocker:
// another plate in front of it, or a solid.
export function sightBlocker(scene, lay, i) {
  const t = lay.targets[i], C = CAM, to = [t.x - C.x, t.y - C.y, t.z - C.z], L = Math.hypot(...to);
  const u = to.map(v => v / L);
  let best = null;
  for (const o of lay.targets) {
    if (o.i === i || o.moving) continue;                 // a moving plate only passes in front for a moment
    const den = u[0] * o.n[0] + u[2] * o.n[2]; if (Math.abs(den) < 1e-6) continue;
    const s = ((o.x - C.x) * o.n[0] + (o.z - C.z) * o.n[2]) / den;
    if (s <= 0 || s >= L - 0.05) continue;
    const q = [C.x + u[0] * s, C.y + u[1] * s, C.z + u[2] * s];
    const pu = (q[0] - o.x) * o.r[0] + (q[2] - o.z) * o.r[2], pv = q[1] - o.y;
    if (Math.abs(pu) <= o.w / 2 && Math.abs(pv) <= o.h / 2 && (!best || s < best.s)) best = { s, what: 'plate', i: o.i };
  }
  for (let s = 1; s < L - 0.6; s += 0.5) {
    if (best && s >= best.s) break;
    const what = solidAt(scene, C.x + u[0] * s, C.y + u[1] * s, C.z + u[2] * s);
    if (what && what !== 'deck') { best = { s, what }; break; }
  }
  return best;
}
// is any part of target i's plate inside a solid? (its corners and centre)
export function plateBuried(scene, lay, i) {
  const t = lay.targets[i];
  for (const [a, b] of [[0, 0], [-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) {
    const x = t.x + t.r[0] * a * t.w, z = t.z + t.r[2] * a * t.w, y = t.y + b * t.h;
    const what = solidAt(scene, x, y, z); if (what) return what;
  }
  return null;
}
