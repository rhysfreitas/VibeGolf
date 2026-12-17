// Spot Claim: claim the board (pure: no DOM, no Three.js). Rhys's picks, 15-16 December 2026
// (claude/status-spot-claim.md in the project):
//   - a level 3x3 board of nine spots, 30 yd apart; a raised tee in the middle of each of its four sides, 145 yd from
//     the board's centre and 25 m above it, so every seat sees rows at 115, 145 and 175 yd;
//   - land in a spot and it is yours; any hit on a rival's spot steals it; nothing ever locks;
//   - three in a row wins at once; the clock (or the swings, in turns) is the backup: most spots held;
//   - a spot is as big as the player hitting at it (Beginner 20 yd across, Amateur 14, Pro 10, Tour 7), on the same
//     centres; a hit on its centre is bonus points only;
//   - player 1 sits across from player 2, and player 3 across from player 4.
// The board lives in "board space": seat 0's ball at the origin, -z downrange, the board's centre at (0, -MID).
// A seat's own frame has its ball at the origin and the board straight ahead. Tested in tests/spot-claim.test.mjs.

export const YD = 0.9144;
export const TUNE_V = 1;                 // bump whenever a tuning number below changes (play data)
export const PITCH = 30 * YD;            // between spot centres
export const MID = 145 * YD;             // a tee to the board's centre
export const DROP = 25;                  // the tees stand this far above the board (m)
export const LIP = 0.5;                  // the tee's deck ends this far in front of the ball
export const ROWS_YD = [115, 145, 175];
export const CLOCK = 360;                // real time: seconds before most spots decides it
export const TURN_SWINGS = 12;           // turns: swings each before most spots decides it
export const CENTRE = 0.4;               // the middle share of a spot's side that is its centre

// seat k: where its ball is in board space, and the way it faces (a yaw about +y; 0 faces -z)
export const SEAT_YAW = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
export const SEAT_POS = [[0, 0], [MID, -MID], [0, -2 * MID], [-MID, -MID]];
export const ORDER = [0, 2, 1, 3];       // player i sits at seat ORDER[i]: 1 faces 2, 3 faces 4

// side: a spot's side for this player, in yards
export const DIFFICULTIES = [
  { id: 'beginner', label: 'Beginner', side: 20, note: 'Big spots: 20 yd across.' },
  { id: 'amateur', label: 'Amateur', side: 14, note: 'Spots 14 yd across.' },
  { id: 'pro', label: 'Pro', side: 10, note: 'Spots 10 yd across.' },
  { id: 'tour', label: 'Tour', side: 7, note: 'Small spots: 7 yd across.' },
];
// the computer rivals: their scatter against the game's amateur (aim.js amateurMiss), on Amateur spots
export const RIVALS = [
  { id: 'rookie', label: 'Rookie', k: 1.45 },
  { id: 'regular', label: 'Regular', k: 1.05 },
  { id: 'sharp', label: 'Sharp', k: 0.8 },
];
export const CPU_SIDE = 14;
export const CPU_FIRST = [9, 15];        // seconds to a rival's first swing
export const CPU_GAP = [17, 23];         // seconds between its swings after that
export const RIVAL_NAMES = ['Dusty', 'Maple', 'Buck'];
export const between = ([a, b], rnd = Math.random) => a + (b - a) * rnd();

export const POINTS = { claim: 100, steal: 150, win: 500, place: [0, 200, 100, 0] };
export const paceBonus = swings => Math.max(0, 300 - 30 * Math.max(0, swings - 4));
export const CHALLENGES = [
  { id: 'win', text: 'Win the board', key: 'win', goal: 1 },
  { id: 'steal2', text: 'Steal 2 spots', key: 'steal', goal: 2 },
  { id: 'centre2', text: 'Hit 2 spot centres', key: 'centre', goal: 2 },
  { id: 'middle', text: 'Claim the middle spot', key: 'middle', goal: 1 },
  { id: 'hold4', text: 'Hold 4 spots at once', key: 'held', goal: 4 },
  { id: 'quick', text: 'Win in 6 swings or fewer', key: 'quick', goal: 1 },
];

export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

/* ---------------------------------------- the board and the seats ---------------------------------------- */

// spot i in board space (row 0 is seat 0's near row, column 0 its left)
export const spotAt = i => ({ x: (i % 3 - 1) * PITCH, z: -MID + PITCH - Math.floor(i / 3) * PITCH });
// a point in a seat's own frame → board space, and back
export function toBoard(seat, x, z) { const c = Math.cos(SEAT_YAW[seat]), s = Math.sin(SEAT_YAW[seat]), p = SEAT_POS[seat]; return [p[0] + x * c + z * s, p[1] - x * s + z * c]; }
export function toSeat(seat, X, Z) { const c = Math.cos(SEAT_YAW[seat]), s = Math.sin(SEAT_YAW[seat]), p = SEAT_POS[seat], dx = X - p[0], dz = Z - p[1]; return [dx * c - dz * s, dx * s + dz * c]; }
// spot i as a seat sees it: x right, d downrange (m), the row and column from that seat (0 = near, 0 = left)
export function spotFor(seat, i) {
  const b = spotAt(i), [x, z] = toSeat(seat, b.x, b.z);
  return { i, x, d: -z, row: Math.round((-z - MID) / PITCH) + 1, col: Math.round(x / PITCH) + 1, yd: Math.round(-z / YD) };
}
// the ground a seat's ball flies over, in its own frame: the tee's deck, then the board 25 m below
export const groundAt = (x, z) => (z > -LIP ? 0 : -DROP);
export const landOf = pts => (pts.find(q => q.phase !== 'flight') || pts[pts.length - 1]);
// the flight up to its landing, then at rest: a ball stops where it lands
export function cutLanding(pts) {
  const k = pts.findIndex(q => q.phase !== 'flight'); if (k < 0) return pts;
  const out = pts.slice(0, k + 1); out.push({ ...pts[k], t: pts[k].t + 0.5, phase: 'rest' }); return out;
}

// where a ball from `seat` landed (its own frame, m) against spots `sideYd` across:
// { hit, spot, centre, near (the nearest spot), off (yd outside that spot's edge, 0 inside), long, right (yd, from
//   the spot aimed at when given, else the nearest) }
export function judge(seat, x, z, sideYd, aimed = null) {
  const [X, Z] = toBoard(seat, x, z), h = sideYd * YD / 2;
  let near = 0, nd = Infinity, hit = -1, centre = false;
  for (let i = 0; i < 9; i++) {
    const s = spotAt(i), dx = Math.abs(X - s.x), dz = Math.abs(Z - s.z), d = Math.max(dx, dz);
    if (d < nd) { nd = d; near = i; }
    if (dx <= h && dz <= h) { hit = i; centre = dx <= h * CENTRE && dz <= h * CENTRE; }
  }
  const ref = spotFor(seat, aimed != null ? aimed : near);
  return { hit: hit >= 0, spot: hit, centre, near, off: Math.max(0, (nd - h) / YD), long: (-z - ref.d) / YD, right: (x - ref.x) / YD, X, Z };
}

/* ---------------------------------------- a game ---------------------------------------- */

// players: [{ name, cpu?, side (yd) }], in playing order; mode 'live' (a clock) or 'turns' (swings each)
export function createGame(players, { mode = 'live', clock = CLOCK, swings = TURN_SWINGS } = {}) {
  return {
    mode, clock, cap: swings, t: 0, own: new Array(9).fill(-1), winner: -1, line: null, by: null, draw: false,
    players: players.map((p, i) => ({ i, name: p.name, cpu: p.cpu || null, side: p.side || 14, seat: ORDER[i], swings: 0, claims: 0, steals: 0, lost: 0, centres: 0, best: 0, run: 0 })),
  };
}
export const held = (G, p) => G.own.reduce((n, o) => n + (o === p ? 1 : 0), 0);
export const lineOf = (own, p) => LINES.find(L => L.every(i => own[i] === p)) || null;
// a swing by player p: res from judge(). Returns what it did.
export function apply(G, p, res) {
  const P = G.players[p], out = { hit: false, spot: -1, claimed: false, stole: -1, kept: false, centre: false, line: null, won: false };
  if (G.winner >= 0 || G.draw) return out;
  P.swings++;
  if (!res || !res.hit) { P.run = 0; return out; }
  const i = res.spot, was = G.own[i];
  out.hit = true; out.spot = i; out.centre = !!res.centre; P.run++;
  if (res.centre) P.centres++;
  if (was === p) { out.kept = true; return out; }
  G.own[i] = p; P.claims++;
  if (was >= 0) { out.stole = was; P.steals++; G.players[was].lost++; } else out.claimed = true;
  P.best = Math.max(P.best, held(G, p));
  const L = lineOf(G.own, p);
  if (L) { G.winner = p; G.line = L; G.by = 'line'; out.line = L; out.won = true; }
  return out;
}
// the order of finish: the winner, then by spots held, then fewer swings
export function standings(G) {
  return G.players.map(p => p.i).sort((a, b) => (b === G.winner) - (a === G.winner) || held(G, b) - held(G, a) || G.players[a].swings - G.players[b].swings || a - b);
}
// the backup: the clock has run out, or everyone has had their swings. Most spots wins; level is a draw.
export function timeUp(G) {
  if (G.winner >= 0 || G.draw) return false;
  if (G.mode === 'live' ? G.t < G.clock : !G.players.every(p => p.swings >= G.cap)) return false;
  const n = G.players.map(p => held(G, p.i)), mx = Math.max(...n), top = n.filter(v => v === mx).length;
  if (top > 1 || mx === 0) G.draw = true; else G.winner = n.indexOf(mx);
  G.by = 'count'; return true;
}
export const over = G => G.winner >= 0 || G.draw;

/* ---------------------------------------- what to aim at ---------------------------------------- */

// how good spot i is for player p just now: finish my line, else break a rival's two, else build
function worth(G, p, i) {
  const own = G.own, mine = k => own[k] === p;
  if (mine(i)) return -1;
  let v = 0;
  for (const L of LINES) {
    if (!L.includes(i)) continue;
    const rest = L.filter(k => k !== i), m = rest.filter(mine).length;
    if (m === 2) v += 100;                                         // it finishes my line
    else if (m === 1 && rest.every(k => mine(k) || own[k] < 0)) v += 6;
    else if (m === 0 && rest.every(k => own[k] < 0)) v += 2;
    for (const q of G.players) {
      if (q.i === p) continue;
      const theirs = L.filter(k => own[k] === q.i).length;
      if (theirs === 3) continue;
      if (theirs === 2 && own[i] !== q.i && L.every(k => k === i || own[k] === q.i)) v += 40;   // the open third of their line
      else if (theirs === 2 && own[i] === q.i) v += 3;             // one of their two (a steal breaks it)
    }
  }
  if (i === 4) v += 1.5;
  // a rival's spot is worth taking for what it breaks or finishes, less so just to build on (or two players would
  // trade the middle spot for ever)
  if (own[i] >= 0) v = v >= 40 ? v + 1 : v * 0.3 + 1;
  return v;
}
// the spot to aim at: `ease(i)` (0-1, how likely the player is to land in spot i) weighs near spots up
export function pick(G, p, { rnd = null, ease = null } = {}) {
  let best = 4, bv = -Infinity;
  for (let i = 0; i < 9; i++) {
    let v = worth(G, p, i); if (v < 0) continue;
    if (ease) v *= 0.6 + 0.8 * ease(i);
    if (rnd) v += rnd() * 0.8;
    if (v > bv) { bv = v; best = i; }
  }
  return best;
}
// a rough ease by row for a seat (near rows are easier): the book's Amateur odds
const ROW_EASE = [0.57, 0.39, 0.29];
export const easeFor = seat => i => ROW_EASE[spotFor(seat, i).row];

// a computer rival's swing at spot i from its seat: the ideal ball, scattered k times the game's amateur
export function rivalBall(seat, i, k, { sim, solve, miss, rnd = Math.random }) {
  const at = spotFor(seat, i), ideal = solve(sim, at).ball, m = miss(ideal, rnd), o = { ...ideal };
  for (const f of ['HLA', 'SpinAxis', 'Speed', 'VLA', 'TotalSpin']) o[f] = ideal[f] + (m[f] - ideal[f]) * k;
  return o;
}
