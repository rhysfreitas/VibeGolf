// Play data for the mini games (claude/brief-play-data.md): what each game asked for and what happened, worked out
// from the game's own numbers, so every game hands kit.record(ask, outcome) records shaped alike. Pure (no DOM, no
// Three.js), tested in tests/play-data.test.mjs.
//
// Units: yards for distances and misses (+ = long, right, high), feet for heights, mph, degrees. Every ask carries
// `yd`, the main distance asked for (the recorder uses it to tell a partial swing from a full one); the kit adds the
// club suggested and used, the scale and the seconds since the last swing. Every outcome carries `hit` and, on a
// miss, `reason` from the game's fixed list in REASONS.

export const YD = 0.9144, FT = 0.3048;
export const REASONS = {
  'shape-it': ['short', 'wide-left', 'wide-right', 'too-high', 'too-low'],
  'golf-bowling': ['short', 'wide', 'over', 'pins-left'],
  'wedge-ladder': ['short', 'long', 'left', 'right'],
  horse: ['short', 'long', 'left', 'right', 'shape', 'height'],
  'carnival-booth': ['short', 'left', 'right', 'high', 'low', 'wall'],
  'shooting-gallery': ['short', 'left', 'right', 'high', 'low', 'rock', 'other-target'],
  'carnival-derby': ['short', 'long', 'left', 'right', 'high', 'low', 'other-pad'],
  'cannon-duel': ['short', 'left', 'right', 'high', 'low', 'other-piece', 'asteroid'],
  'spot-claim': ['short', 'long', 'left', 'right', 'other-spot', 'own-spot'],
  'on-a-roll': ['out-of-reach', 'wrong-way'],
  'tumble-tower': ['short', 'long', 'left', 'right', 'nothing-fell'],
  'trouble-shooters': ['short', 'long', 'left', 'right', 'other-spot', 'quiet', 'reloading'],
  'island-hopper': ['short', 'long', 'left', 'right', 'rolled-off', 'stayed', 'other-island'],
  'zombie-siege': ['short', 'long', 'left', 'right', 'no-target'],
  zombies: ['short', 'long', 'left', 'right', 'no-target'],
};

const r1 = v => (v === null || v === undefined || !isFinite(v) ? null : Math.round(v * 10) / 10);
const yd = m => r1(m / YD);
// where a flight crosses the plane z = Z going downrange (−z), while still in the air; null if it came down first
export function crossAt(pts, Z) {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if (a.phase !== 'flight' && b.phase !== 'flight') break;
    if (a.p[2] > Z && b.p[2] <= Z) { const f = (a.p[2] - Z) / (a.p[2] - b.p[2]); return { x: a.p[0] + (b.p[0] - a.p[0]) * f, y: a.p[1] + (b.p[1] - a.p[1]) * f, t: a.t + (b.t - a.t) * f }; }
  }
  return null;
}
export const landOf = pts => (pts.find(q => q.phase !== 'flight') || pts[pts.length - 1]).p;
// a landing against a target seen from `from` (all metres, x right, −z downrange): along (+ long) and side (+ right)
export function missOf(land, target, from = { x: 0, z: 0 }) {
  const tx = target.x - from.x, tz = target.z - from.z, L = Math.hypot(tx, tz) || 1, ux = tx / L, uz = tz / L;
  const dx = land.x - target.x, dz = land.z - target.z;
  return { long: dx * ux + dz * uz, right: dx * -uz + dz * ux };
}
// the bigger part of a miss names it
const dirOf = (long, right) => (Math.abs(long) >= Math.abs(right) ? (long > 0 ? 'long' : 'short') : right > 0 ? 'right' : 'left');
// the shot's shape read from the ball: start line and curve (yards the landing sits off the start line)
export function shapeRead(ball, carryYd, landRightYd) {
  const start = +ball.HLA || 0, axis = +ball.SpinAxis || 0;
  const onStart = carryYd * Math.tan(start * Math.PI / 180);
  return { start: r1(start), axis: r1(axis), curve: r1(landRightYd - onStart) };
}

// ---------- Shape It ----------
// rings: buildRings(); results: testRings(); ball; r: the flight; asked: the shape key; shapeName(hla, axis): the read;
// scene: which scene the round was played in (bay, fiesta, fountains; look only, the same game in each)
export function shapeIt({ asked, rings, results, ball, r, refCarryYd, read = null, scene = null }) {
  const land = landOf(r.pts), carry = Math.hypot(land[0], land[2]) / YD;
  const gates = rings.map((g, i) => {
    const res = results[i], reached = res.t !== null && res.t !== undefined;
    let off = null, high = null, reason = null;
    if (res.p) {
      off = ((res.p[0] - g.c[0]) * -g.n[2] + (res.p[2] - g.c[2]) * g.n[0]) / YD;     // + = right of centre
      if (g.kind === 'ring') high = (res.p[1] - g.c[1]) / YD;
    }
    if (!res.hit) reason = !reached ? 'short' : g.kind === 'ring' && Math.abs(high) > Math.abs(off) ? (high > 0 ? 'too-high' : 'too-low') : off < 0 ? 'wide-left' : 'wide-right';
    return { through: !!res.hit, perfect: !!res.perfect, off: r1(off), ...(g.kind === 'ring' ? { high: r1(high) } : {}), reached, reason };
  });
  const sr = shapeRead(ball, carry, land[0] / YD);
  const curveShapes = ['straight', 'draw', 'fade', 'hook', 'slice'];
  return {
    ask: { shape: asked, kind: rings[0] ? rings[0].kind : null, yd: r1(refCarryYd), ...(scene ? { scene } : {}),
      gates: rings.map(g => ({ yd: yd(g.dist), width: yd(2 * g.r), ...(g.kind === 'ring' ? { heightFt: r1(g.c[1] / FT) } : {}) })) },   // width: a gate's posts apart, a ring across
    outcome: { hit: results.every(x => x.hit), gates: results.filter(x => x.hit).length, perfects: results.filter(x => x.perfect).length, perGate: gates,
      reason: gates.find(g => g.reason) ? gates.find(g => g.reason).reason : null, carry: r1(carry),
      read: { ...sr, shape: read }, matched: read && curveShapes.includes(asked) ? read.toLowerCase() === asked : null },
  };
}

// ---------- Golf Bowling ----------
// res: bowl(); L: the lane in metres; up: pins up before; frame, ball (1-3); aimX: where the game's line crosses the
// head pin's row (m); split: the game's own call; the row crossing is found from the ball's points
export function bowling({ res, L, up, frame, ball, aimX = null, laneYd, split = false }) {
  const land = res.landing, n = res.down.length, fresh = up.length === 10;
  let crossX = null;
  for (let i = 1; i < res.ballPts.length; i++) { const a = res.ballPts[i - 1].p, b = res.ballPts[i].p; if (-a[2] < L && -b[2] >= L) { const f = (L + a[2]) / (a[2] - b[2]); crossX = a[0] + (b[0] - a[0]) * f; break; } }
  const pocket = crossX === null ? null : Math.abs(crossX) < 0.5 ? 'nose' : Math.abs(crossX) <= 3 ? (crossX > 0 ? '1-3' : '1-2') : 'outside';
  const ct = res.contact;
  const strike = fresh && n === 10, spare = !fresh && !res.standing.length;
  const reason = strike || spare ? null : res.reason === 'hit' ? 'pins-left' : res.reason;
  return {
    ask: { lane: laneYd, yd: laneYd, frame, ball, pinsUp: up.slice(), aim: aimX === null ? null : yd(aimX) },
    outcome: { hit: n > 0, strike, spare, down: n, left: res.standing.slice(), split: !!split,
      landing: land ? { long: yd(-land.z - L), right: yd(land.x) } : null, flewIn: ct ? ct.y > 0.4 : null,
      entry: ct ? { mph: r1(ct.speed * 2.237), angle: r1(ct.angle), heightFt: r1(ct.y / FT) } : null,
      row: crossX === null ? null : yd(crossX), pocket, bumped: !!res.bumped, reason },
  };
}

// ---------- Wedge Ladder ----------
// j: judge(); diff; rung (index played); move: step()
export function wedge({ j, diff, rung, move, landX }) {
  return {
    ask: { rung: rung + 1, rungs: diff.rungs.length, yd: j.target, band: diff.band, perfect: diff.perfect },
    outcome: { hit: j.inBand, perfect: j.perfect, carry: r1(j.yd), long: r1(j.off), right: yd(landX), onRunway: j.onRunway, missYd: r1(j.missYd),
      move: move.climbed ? 'climb' : move.held ? 'hold' : move.dropped ? 'drop' : 'stay', reason: j.inBand ? null : j.dir },
  };
}

// ---------- Golf HORSE ----------
// call { ring, shape, height }; T: the ring; ringR (m); j: judge(); role 'set' | 'match'; caller: the setter's seat
export function horse({ call, T, ringRm, bullRm, apexLineFt = null, j, land, apexFt, role, caller, letter = false }) {
  const m = missOf(land, { x: T.px, z: T.pz });
  const reason = j.made ? null : !j.inRing ? dirOf(m.long, m.right) : !j.shapeOk ? 'shape' : 'height';
  return {
    ask: { ring: call.ring, yd: T.yd, size: yd(ringRm), bull: yd(bullRm), shape: call.shape, height: call.height, apexLineFt: r1(apexLineFt), role, caller },
    outcome: { hit: j.made, bull: j.bull, inRing: j.inRing, long: yd(m.long), right: yd(m.right), missYd: r1(j.missYd), landedIn: j.landedIn,
      read: { shape: j.shape, apexFt: r1(apexFt) }, shapeOk: j.shapeOk, heightOk: j.heightOk, letter, reason },
  };
}

// ---------- Carnival Booth ----------
// row: the target asked; aim: the game's aim point { x, y, z } (m); hit: findHit's hit or null; near; pts: the flight
export function carnival({ row, rowYd, aim, hit, near, pts }) {
  const c = aim ? crossAt(pts, aim.z) : null;
  let reason = null, off = null;
  if (!hit || hit.kind === 'wall') {
    if (hit && hit.kind === 'wall') reason = 'wall';
    else if (!c) reason = 'short';
    else { const dx = (c.x - aim.x) / YD, dy = (c.y - aim.y) / YD; reason = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'high' : 'low'; }
  }
  if (c && aim) off = { right: yd(c.x - aim.x), high: yd(c.y - aim.y) };
  const fell = hit && hit.kind !== 'wall' ? { cans: 'can', boards: 'board', ducks: 'duck', bell: 'bell' }[hit.kind] : null;
  return {
    ask: { target: row, yd: rowYd, aim: aim ? { right: yd(aim.x), heightFt: r1(aim.y / FT) } : null },
    outcome: { hit: !!fell, what: fell, onTarget: !!hit && hit.kind === row, perfect: !!(hit && hit.perfect), atShelf: off,
      near: near && near.kind ? { target: near.kind, yd: r1(near.yd) } : null, reason },
  };
}

// ---------- Shooting Gallery ----------
// target: the plate aimed at (gallery-logic.js layout(), with its frame n, r); hit: findHit's hit or null; near;
// pts: the flight; scene: the scene's id; mode: 'solo' | 'room'; claim: raceHit's result in a race (or null)
export function gallery({ target, hit, near, pts, scene, mode, claim = null, names = [] }) {
  // where the flight crossed the aimed plate's plane, front to back, while in the air
  let c = null;
  if (target) for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i]; if (a.phase && a.phase !== 'flight') break;
    const sa = (a.p[0] - target.x) * target.n[0] + (a.p[2] - target.z) * target.n[2], sb = (b.p[0] - target.x) * target.n[0] + (b.p[2] - target.z) * target.n[2];
    if (sa > 0 && sb <= 0) { const f = sa / (sa - sb), q = j => a.p[j] + (b.p[j] - a.p[j]) * f; c = { right: (q(0) - target.x) * target.r[0] + (q(2) - target.z) * target.r[2], high: q(1) - target.y }; break; }
  }
  const tgt = hit && hit.kind === 'target', onTarget = !!(tgt && target && hit.i === target.i);
  let reason = null;
  if (!onTarget) {
    if (tgt) reason = 'other-target';
    else if (hit && hit.kind === 'solid' && hit.what !== 'ground') reason = 'rock';
    else if (!c) reason = 'short';
    else reason = Math.abs(c.right) >= Math.abs(c.high) ? (c.right > 0 ? 'right' : 'left') : c.high > 0 ? 'high' : 'low';
  }
  return {
    ask: { scene, mode, target: target ? target.name : null, set: target ? target.set : null, yd: target ? r1(Math.hypot(target.x, target.z) / YD) : null,
      heightFt: target ? r1(target.y / FT) : null, sizeYd: target ? { w: yd(target.w), h: yd(target.h) } : null },
    outcome: { hit: !!tgt, onTarget, what: tgt ? (names[hit.i] || hit.i) : null, bull: !!(tgt && hit.bull), stoppedBy: hit && hit.kind === 'solid' ? hit.what : null,
      atPlate: c ? { right: yd(c.right), high: yd(c.high) } : null, near: near ? { target: names[near.i] || near.i, yd: r1(near.yd) } : null, claim, reason },
  };
}

// ---------- Trouble Shooters ----------
// target: the spot aimed at (a scene's SPOTS entry, or its BEACON) with `beacon: true` for the beacon; res: land()'s
// result; land: where the ball landed { x, z }; stage: the trouble's stage on the target when the ball was hit (0 quiet);
// names: the spots' names; wave: the wave; scale: the player's landing-area scale
export function trouble({ target, res, land, scene, stage = 0, wave = 0, names = [], scale = 1, heading = null }) {
  const m = target ? missOf(land, { x: target.x, z: -target.d }) : { long: 0, right: 0 };
  const did = res.kind === 'clear' || res.kind === 'knock' || res.kind === 'cutoff' || res.kind === 'beacon';
  const onTarget = !!target && (target.beacon ? res.kind === 'beacon' || res.kind === 'reload' : res.i === target.i);
  const reason = did ? null : res.kind === 'quiet' ? (onTarget ? 'quiet' : 'other-spot') : res.kind === 'reload' ? 'reloading' : dirOf(m.long, m.right);
  return {
    ask: { scene, target: target ? target.name : null, beacon: !!(target && target.beacon), yd: target ? r1(Math.hypot(target.x, target.d) / YD) : null, dropFt: target ? r1(-target.y / FT) : null,
      sizeYd: target ? { w: yd(target.rx * 2 * scale), d: yd(target.rd * 2 * scale) } : null, stage, wave, heading },
    outcome: { hit: did, onTarget, result: res.kind, what: res.i >= 0 ? (names[res.i] || res.i) : null, heart: !!res.heart, direct: !!res.direct, cleared: res.n || 0,
      long: yd(m.long), right: yd(m.right), reason },
  };
}

// ---------- Carnival Derby ----------
// at: derby-logic's aimOf (the ring, the mouth or the lit pad); res: judge()'s result; gain: what the swing added to
// the race; stage: the rocket's stage (0-2); streak: the clown's hits in a row before this swing; size: the player's
// target scale; lead: spaces ahead of the best rival after the swing (negative when behind)
export function derby({ scene, at, res, gain = 0, stage = 0, streak = 0, prog = 0, size = 1, rivals = 0, lead = 0 }) {
  return {
    ask: { scene, target: at.name, yd: r1(at.yd), stage, streak, size: Math.round(size * 100) / 100 },
    outcome: { hit: !!res.hit, gain, best: !!res.best, face: !!res.face, long: yd(res.long || 0), right: yd(res.right || 0), high: yd(res.high || 0),
      prog, rivals, lead, reason: res.hit ? null : res.why },
  };
}

// ---------- Spot Claim ----------
// at: spot-logic's spotFor (the spot aimed at, as the hitter's tee sees it); name: its name from there; why: what
// landing in it would have done; res: judge(); out: apply(); side: the hitter's spot size (yd); held: spots held
// after the swing; live: real time against the computer (false: turns); wasOwner: who held the aimed spot (-1 none)
export function spot({ scene, at, name, why, res, out, side, held = 0, rivals = 0, live = true, wasOwner = -1, picked = true }) {
  const aimed = out.hit && out.spot === at.i, got = out.hit && !out.kept;
  const dir = Math.abs(res.long) > Math.abs(res.right) ? (res.long > 0 ? 'long' : 'short') : (res.right > 0 ? 'right' : 'left');
  return {
    ask: { scene, target: name, yd: r1(at.d / YD), row: at.row, col: at.col, side, why, taken: wasOwner >= 0, live, picked },
    outcome: { hit: got, aimed, centre: !!out.centre, stole: out.stole >= 0, won: !!out.won, long: r1(res.long), right: r1(res.right), off: r1(res.off), held, rivals,
      reason: got ? null : out.kept ? 'own-spot' : dir },
  };
}

// ---------- On a Roll ----------
// plan: roll-logic's plan() for the hitter (kind 'push' with the landing spot, or 'hit'), in field space; aimYd: what
// the suggested swing plays in flat yards; s: strike(); out: apply(); ball: the snowball's middle when the shot reached
// it (field space); land: where the shot came down or met the snowball; blast: the hitter's level; live: you and the
// computer partner (false: people taking turns); seat: 0 ledge A, 1 ledge B
export function roll({ plan, aimYd = null, s, out, ball, land, blast = 1, live = true, seat = 0, rings = 0, lit = 0 }) {
  const off = plan && plan.kind === 'push' ? Math.hypot(land[0] - plan.aim[0], land[1] - plan.aim[1]) / YD : null;
  const moved = out.kind === 'hit' || out.kind === 'shove';
  return {
    ask: { yd: r1(aimYd), kind: plan ? plan.kind : null, across: !!(plan && plan.across), toBallYd: plan ? r1(Math.hypot(plan.aim[0] - ball[0], plan.aim[1] - ball[1]) / YD) : null, blast, live, seat, lit },
    outcome: { hit: moved && out.toward > 0, kind: out.kind, direct: s.kind === 'hit', fromBallYd: out.m == null ? null : r1(out.m / YD), shoveYd: r1(out.dist / YD),
      toward: out.toward == null ? null : Math.round(out.toward * 100) / 100, offYd: r1(off), rings, wall: !!out.wall,
      reason: out.kind === 'miss' ? 'out-of-reach' : out.toward <= 0 ? 'wrong-way' : null },
  };
}

// ---------- Tumble Tower ----------
// way: what was aimed at in words; piece: that piece; build: the build (tumble/builds.js); pad: its pad; reached: the
// flight came into the pad's box; touched: the ball met something that moves; outs: goblins out; down: the share of the
// build that came down with this ball; miss: where a flight that never reached the build went (short/long/left/right)
export function tumble({ way, piece, aimYd = null, build, pad, mode = 'run', scene = 'mine', reached, touched, outs, down, cleared, miss = null }) {
  return {
    ask: { yd: r1(aimYd), way, piece: piece ? (piece.arm ? 'arm' : piece.hang !== undefined ? 'rope' : piece.m) : null, build: build.id, tier: build.set ? 5 : build.tier, pad: pad.id, mode, scene },
    outcome: { hit: outs > 0, reached: !!reached, touched: !!touched, outs, down: Math.round(down * 100) / 100, cleared: !!cleared,
      reason: outs > 0 ? null : !reached ? miss : 'nothing-fell' },
  };
}

// ---------- Island Hopper ----------
// target: the island picked; from: where you stood; res: resolveHop(); land: the landing point (world metres)
export function island({ target, from, res, land, padRm, options = 0 }) {
  const m = missOf(land, { x: target.x, z: target.z }, from);
  const onTarget = res.kind === 'hop' && res.island === target;
  const reason = onTarget ? null : res.kind === 'stayed' ? 'stayed' : res.kind === 'hop' ? 'other-island' : res.rolledOff ? 'rolled-off' : dirOf(m.long, m.right);
  return {
    ask: { band: target.band, yd: r1(Math.hypot(target.x - from.x, target.z - from.z) / YD), size: yd(target.r), pad: yd(padRm), options },
    outcome: { hit: res.kind === 'hop', onTarget, pad: !!res.pad, long: yd(m.long), right: yd(m.right), missYd: res.kind === 'fall' ? r1(res.missYd) : 0,
      result: res.kind === 'fall' ? (res.rolledOff ? 'rolled-off' : 'fell') : res.kind, reason },
  };
}

// ---------- Zombie Siege and Golf Zombies ----------
// target: the zombie or pack aimed at { x, z } (or null); threat: the nearest zombie's distance (yd) from where
// you stand or the fence; land { x, z }; kills; blastYd; ball: the ball type; from { x, z }
export function blast({ target, threatYd, land, from = { x: 0, z: 0 }, kills, wounded = 0, chain = 0, direct = false, blastYd, ball = 'standard', up = false, missYd = null, extra = {} }) {
  const m = target ? missOf(land, target, from) : null;
  const reason = kills || wounded ? null : !m ? 'no-target' : dirOf(m.long, m.right);
  return {
    ask: { yd: target ? r1(Math.hypot(target.x - from.x, target.z - from.z) / YD) : null, threatYd: r1(threatYd), ball, ...(up ? { upgraded: true } : {}), blastYd: r1(blastYd) },
    outcome: { hit: kills > 0 || wounded > 0, kills, wounded, chain, direct: !!direct, long: m ? yd(m.long) : null, right: m ? yd(m.right) : null, missYd: r1(missYd), ...extra, reason },
  };
}

// Cannon Duel. piece: the piece aimed at (at the player's size); plays: its flat-yard number; hit: findHit()'s result;
// near: nearOf() for the piece aimed at; out: apply()'s result. Yards, + right / high.
export function duel({ scene, i, piece, plays, hit, near, out, size = 1, theirs = 0, mine = 0 }) {
  const got = out.piece >= 0, aimed = got && hit.i === i;
  const reason = aimed ? null : got ? 'other-piece' : hit.kind === 'rock' ? 'asteroid' : (near.why === 'ok' ? null : near.why);
  return {
    ask: { scene, target: piece.id, yd: plays, w: r1(piece.w / YD), h: r1(piece.h / YD), up: r1(piece.y / YD), size },
    outcome: { hit: got, reason: got && aimed ? null : reason || 'short', right: r1(near.right / YD), high: r1(near.high / YD), by: r1(near.by / YD),
      aimed, gun: !!(got && out.piece === 6), opened: !!out.opened, win: !!out.win, theirs, mine },
  };
}
