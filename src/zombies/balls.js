// The zombies game's balls (stage 2), pure. You carry the standard ball (unlimited) and two special
// slots, as CoD's two guns (Rhys's pick). Specials come in sleeves from the old range ball machines
// (his idea) or from the mystery box (the claw machine). Tiering follows CoD: cheap and slightly better
// at the start, better ones deeper in the building, the best only from the box. Prices, sleeves and
// effect sizes are defaults (claude/brief-zombies-game.md), kept here so they're easy to change.
//
// `up` is what the High striker (the upgrade machine) multiplies: about half as much again of the ball's
// effect (radius, duration or count). Sizes are yards, times seconds.

export const BALLS = {
  standard: { id: 'standard', name: 'Standard', short: 'Std', color: '#f4efe4', tracer: '#ffd59a', sleeve: Infinity, from: null,
    what: 'Explodes where it lands; a full swing blasts bigger than a pitch.' },
  cluster: { id: 'cluster', name: 'Cluster', short: 'Clus', color: '#ff8a3a', tracer: '#ffa860', sleeve: 8, price: 500, from: 'arcade', tier: 1,
    what: 'Splits near the top into five bomblets strung along the line.', n: 5, k: 0.62, spread: [-0.30, -0.15, 0, 0.12, 0.24] },
  skipper: { id: 'skipper', name: 'Skipper', short: 'Skip', color: '#3aa8ff', tracer: '#7cc4ff', sleeve: 8, price: 500, from: 'arcade', tier: 1,
    what: 'Explodes on landing and again on each of its next two bounces.', n: 3 },
  fire: { id: 'fire', name: 'Fire', short: 'Fire', color: '#ff4a1a', tracer: '#ff7a3a', sleeve: 6, price: 1250, from: 'wing', tier: 2,
    what: 'Leaves a burning patch for about 20 s; anything walking through it dies.', r: 6, secs: 20 },
  freeze: { id: 'freeze', name: 'Freeze', short: 'Frz', color: '#9ae8ff', tracer: '#bdf0ff', sleeve: 6, price: 1250, from: 'wing', tier: 2,
    what: 'Holds everything in a wide circle for about 15 s.', r: 15, secs: 15 },
  mine: { id: 'mine', name: 'Mine', short: 'Mine', color: '#e83a5a', tracer: '#ff6a80', sleeve: 6, price: 1500, from: 'loft', tier: 3,
    what: 'Waits where it stops for a zombie, then goes off. Good to lay in the breather.', trig: 4, r: 11 },
  lure: { id: 'lure', name: 'Lure', short: 'Lure', color: '#7aff6a', tracer: '#a8ff9a', sleeve: 3, box: true, tier: 4,
    what: 'Draws the zombies in that field to it, then explodes.', secs: 10, r: 16 },
  ray: { id: 'ray', name: 'Ray ball', short: 'Ray', color: '#ff2a6a', tracer: '#ff5a8a', sleeve: 6, box: true, tier: 4,
    what: 'Fires lasers down at every zombie it flies over or near, burning through them, then explodes where it lands.', r: 16 },
  nuke: { id: 'nuke', name: 'Nuke', short: 'Nuke', color: '#ffe23a', tracer: '#fff07a', sleeve: 1, box: true, tier: 4,
    what: 'A huge blast, whatever the ball speed.', r: 45 },
  seeker: { id: 'seeker', name: 'Seeker', short: 'Seek', color: '#c86aff', tracer: '#d89aff', sleeve: 4, box: true, tier: 4,
    what: 'Splits into five homing darts; each finds the nearest zombie.', n: 5, reach: 90, r: 3 },
  arc: { id: 'arc', name: 'Arc ball', short: 'Arc', color: '#6ac8ff', tracer: '#9adcff', sleeve: 5, box: true, tier: 4,
    what: 'Chains lightning through up to ten zombies from where it lands.', n: 10, hop: 14 },
  hole: { id: 'hole', name: 'Black hole', short: 'Hole', color: '#8a5aff', tracer: '#a88aff', sleeve: 3, box: true, tier: 4,
    what: 'Pulls a pack together and holds it for a few seconds: set up the next shot.', r: 22, secs: 5 },
  sentry: { id: 'sentry', name: 'Sentry', short: 'Sent', color: '#ffb03a', tracer: '#ffc870', sleeve: 2, box: true, tier: 4,
    what: 'Plants a turret that picks off zombies near it for about 30 s.', range: 30, every: 1.0, secs: 30 },
};
export const BALL_IDS = Object.keys(BALLS).filter(k => k !== 'standard');
export const MACHINE_BALLS = BALL_IDS.filter(k => !BALLS[k].box);
export const BOX_BALLS = BALL_IDS.filter(k => BALLS[k].box);

// what the box can give: its seven, and the two cheap ones as duds (weights)
export const BOX_ODDS = { lure: 1, ray: 1, nuke: 0.6, seeker: 1, arc: 1, hole: 1, sentry: 1, cluster: 0.7, skipper: 0.7 };

export const PERKS = {
  quick: { id: 'quick', name: 'Quick feet', short: 'QF', color: '#6ad1ff', what: 'Walk in half the time.' },
  thick: { id: 'thick', name: 'Thick boards', short: 'TB', color: '#d8a060', what: 'Windows hold 8 boards (repair them up).' },
  sleeves: { id: 'sleeves', name: 'Full sleeves', short: 'FS', color: '#8aff9a', what: 'Half as many balls again in every sleeve.' },
  wind: { id: 'wind', name: 'Second wind', short: 'SW', color: '#ff6a6a', what: 'One breached window is rebuilt instead of ending the run. You lose your other perks.' },
};
export const MAX_PERKS = 4;
export const UPGRADE = 1.5; // the High striker: half as much again

export const sleeveOf = (id, { sleeves = false, up = false } = {}) => {
  const b = BALLS[id]; if (!b || !isFinite(b.sleeve)) return Infinity;
  return Math.ceil(b.sleeve * (sleeves ? 1.5 : 1) * (up ? UPGRADE : 1));
};
// an effect number, upgraded or not (counts round up)
export const eff = (v, up, count = false) => (up ? (count ? Math.round(v * UPGRADE) : v * UPGRADE) : v);
export const ballLabel = (id, up) => `${BALLS[id].name}${up ? '+' : ''}`;

/* ---------------- effect geometry (pure; world metres, the run's zombies) ---------------- */

// where a Cluster's bomblets land: strung along the line through the landing point (dir: unit x, z of the
// shot), never nearer than 10 yd to the ball, a little scatter across
export function clusterPoints(land, dir, carryM, { n = 5, spread = BALLS.cluster.spread, rng = Math.random, minM = 9 } = {}) {
  const S = spread.length === n ? spread : Array.from({ length: n }, (_, i) => -0.3 + 0.54 * i / Math.max(1, n - 1));
  const side = [-dir[1], dir[0]];
  return S.map(s => {
    const a = Math.max(minM - carryM, carryM * s), lat = (rng() - 0.5) * 4;
    return { x: land.x + dir[0] * a + side[0] * lat, z: land.z + dir[1] * a + side[1] * lat };
  });
}
// the Arc ball's chain: the nearest zombie to the landing within `startM`, then hop to the nearest not yet hit
// within `hopM`, up to n
export function arcChain(zombies, at, { n = 10, startM = 18, hopM = 14 * 0.9144 } = {}) {
  const live = zombies.filter(z => z.state !== 'dead'), out = [];
  let cur = at, reach = startM;
  while (out.length < n) {
    let best = null, bd = reach;
    for (const z of live) { if (out.includes(z)) continue; const d = Math.hypot(z.x - cur.x, z.z - cur.z); if (d < bd) { bd = d; best = z; } }
    if (!best) break;
    out.push(best); cur = best; reach = hopM;
  }
  return out;
}
// the Seeker's darts: the n zombies nearest the split point within reach (one each; spare darts double up)
export function seekerTargets(zombies, at, { n = 5, reachM = 90 * 0.9144 } = {}) {
  const live = zombies.filter(z => z.state !== 'dead').map(z => ({ z, d: Math.hypot(z.x - at.x, z.z - at.z) })).filter(o => o.d <= reachM).sort((a, b) => a.d - b.d);
  return live.slice(0, n).map(o => o.z);
}
// the Ray ball: zombies within r of the ball's path across the ground (any normal flight: it doesn't depend on a
// low ball; the brief's rule), while the ball is up to `maxUp` m over them
export function rayHits(zombies, ball, r, floorAt, maxUp = 60) {
  return zombies.filter(z => z.state !== 'dead' && !z.zapped && Math.hypot(z.x - ball.x, z.z - ball.z) <= r && ball.y - floorAt(z.x, z.z) <= maxUp);
}
// weighted pick from the box's odds, leaving out what you carry
export function boxPick(rng = Math.random, carry = []) {
  const ent = Object.entries(BOX_ODDS).filter(([k]) => !carry.includes(k));
  const tot = ent.reduce((s, [, w]) => s + w, 0); let u = rng() * tot;
  for (const [k, w] of ent) { u -= w; if (u <= 0) return k; }
  return ent[ent.length - 1][0];
}
