// On a Roll: a co-op game (pure: no DOM, no Three.js). Rhys's picks, 17-18 December 2026 (claude/status-big-push.md
// in the project, grey-box book 1 in tools/minigames/on-a-roll/):
//   - a giant snowball on a snowfield between two ice ledges that face each other, 280 yd apart, 14 m above the field;
//   - a ball that lands near the snowball shoves it straight away from where it landed; one that hits it in flight
//     shoves it harder, along the shot; roll it through the lit rune ring, then the next;
//   - "do A but have the blast circle smaller and the ball a little bigger": 28 m across, a shove only out to 38 m,
//     so a shot that lands behind the snowball (pulling it toward you) has only a thin strip at fading strength, and
//     the player on the far ledge does the pulling;
//   - endless: the clock starts at 3:00 and every ring adds time; the snowball never grows; gentle slopes;
//   - (18 December, after the first build) no hazards, the challenge is only moving it: the field sits in a pit, its
//     banks keep the snowball in, and a ball landed up the bank (or over the top) pushes it back off the wall.
// The numbers marked "Claude's" are proposals, to tune from play.
//
// Frames. Field space: x right and d downrange as seen from ledge A (metres); the field's middle at d = MID; ledge B's
// ball at d = FAR. A seat's own frame has its ball at the origin and the field straight ahead down -z (seat 0 is
// ledge A, seat 1 ledge B, turned round). Tested in tests/on-a-roll.test.mjs.

export const YD = 0.9144, G = 9.81;
export const TUNE_V = 4;                   // bump whenever a tuning number below changes (play data)
export const MID = 140 * YD;               // a ledge's ball to the field's middle
export const FAR = 2 * MID;                // ledge A's ball to ledge B's
export const DROP = 14;                    // the field lies this far below the ledges (Rhys's pick: 14 m, as drawn)
export const HALF = [78, 62], CORNER = 30; // the field: a rounded rectangle 156 x 124 m
// the pit's banks: [width, height over the floor] along the long sides and at the ledge ends. The ends are lower so
// the tee 14 m up still sees the floor over them. Every bank is at least TOE steep at its foot, so a snowball never
// rests on one: it rolls back down (Claude's).
export const BANK = { side: [30, 14], end: [32, 7] }, TOE = 0.22;
// an ice wall along the top of the banks (Rhys, 18 December 2026: an ice wall, not the orange fence): its inner face
// `off` m past the bank's top, `thick` m thick, `tall` high, and only a `low` kerb in front of each ledge (within
// `gap` m of the middle) so the tee still sees the floor. A ball meets it; the snowball never gets that far.
export const WALL = { off: 3, thick: 4, tall: 3.4, low: 0.7, gap: 64 };
export const R = 14;                       // the snowball's radius (Rhys: "a little bigger"; it was 10)
export const RING_R = 15;                  // a ring: 30 m across; it counts when the snowball's middle passes inside
export const LIP = 0.5;                    // a ledge's deck ends this far in front of the ball
// the shove (Rhys's rule A, smaller): full strength out to FULL from the snowball's middle, fading to nothing at REACH
export const REACH = 38, FULL = 26;
export const SHOVE = 15;                   // a full shove rolls it this far on the flat (m)
export const HIT = 20;                     // a square hit in flight, this far
export const MU = 0.12;                    // rolling resistance in deep snow
export const START = 180;                  // the clock (s) at the start (Claude's)
export const BONUS = 120;                  // seconds a ring adds, shared by those hitting at once (Claude's)

// the floor's humps and hollows, [x, d, height, radius] gaussians: none (Rhys, 18 December 2026: "no undulation on the bottom.
// Its already a hard enough game"; book 1 had five, up to 3.2 m, and a low crown in the middle)
export const BUMPS = [];
// the rune rings, point-symmetric so both ledges get the same game; ring 1 is the start in the middle
export const RINGS = [[0, MID], [-46, 100], [44, 96], [-44, FAR - 96], [46, FAR - 100], [-2, FAR - 90], [2, 90]].map(([x, d], i) => ({ n: i + 1, x, d }));

// the ring each one falls on when the field is turned round (what ledge B sees where ledge A sees this one)
export const TWIN = RINGS.map(L => RINGS.findIndex(M => Math.abs(M.x + L.x) < 1e-6 && Math.abs(M.d - (FAR - L.d)) < 1e-6));

// a player's level: how far their own shots reach the snowball (Beginner bigger, Tour smaller) (Claude's)
export const DIFFICULTIES = [
  { id: 'beginner', label: 'Beginner', blast: 1.25, note: 'Your shots shove it from further away.' },
  { id: 'amateur', label: 'Amateur', blast: 1, note: 'A shove reaches 38 m from the snowball\'s middle.' },
  { id: 'pro', label: 'Pro', blast: 0.88, note: 'Land closer to shove it.' },
  { id: 'tour', label: 'Tour', blast: 0.76, note: 'Land close: a shove reaches 29 m.' },
];
// the computer partner: its scatter against the game's amateur (aim.js amateurMiss)
export const PARTNERS = [
  { id: 'rookie', label: 'Rookie', k: 1.4 },
  { id: 'regular', label: 'Regular', k: 1.0 },
  { id: 'sharp', label: 'Sharp', k: 0.75 },
];
export const CPU_FIRST = [7, 11];          // seconds to the partner's first swing
export const CPU_GAP = [17, 23];           // between its swings after that
export const PARTNER_NAME = 'Dusty';
export const between = ([a, b], rnd = Math.random) => a + (b - a) * rnd();

export const POINTS = { ring: 100, through: 50, hit: 20 };
export const CHALLENGES = [
  { id: 'ring3', text: 'Roll it through 3 rings', key: 'rings', goal: 3 },
  { id: 'ring6', text: 'Roll it through 6 rings', key: 'rings', goal: 6 },
  { id: 'through2', text: 'Send it through a ring yourself, twice', key: 'through', goal: 2 },
  { id: 'hit', text: 'Hit the snowball in flight', key: 'hit', goal: 1 },
  { id: 'hit3', text: 'Hit the snowball in flight 3 times', key: 'hit', goal: 3 },
  { id: 'wall', text: 'Push it off the wall twice', key: 'wall', goal: 2 },
];

/* ---------------------------------------- the field ---------------------------------------- */

const sm = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const n2 = (x, d) => Math.sin(x * 0.043 + 1.3) * Math.sin(d * 0.037 + 0.4) + 0.5 * Math.sin(x * 0.11 - d * 0.083);
// distance outside the field's edge (< 0 on the field)
export function sdf(x, d) {
  const qx = Math.abs(x) - (HALF[0] - CORNER), qd = Math.abs(d - MID) - (HALF[1] - CORNER);
  return Math.hypot(Math.max(qx, 0), Math.max(qd, 0)) + Math.min(Math.max(qx, qd), 0) - CORNER;
}
// the field's surface (y, metres; the ledges' decks are at 0)
export function field(x, d) { let y = -DROP; for (const [bx, bd, a, r] of BUMPS) y += a * Math.exp(-((x - bx) ** 2 + (d - bd) ** 2) / (2 * r * r)); return y; }
export const fieldGrad = (x, d) => [(field(x + 0.5, d) - field(x - 0.5, d)), (field(x, d + 0.5) - field(x, d - 0.5))];
// the bank's [width, height] where (x, d) lies outside the field: the side's, the end's, or between at a corner
export function bankOf(x, d) {
  const qx = Math.max(Math.abs(x) - (HALF[0] - CORNER), 0), qd = Math.max(Math.abs(d - MID) - (HALF[1] - CORNER), 0);
  const q = qx * qx + qd * qd, w = q > 0 ? qd * qd / q : 0, [sw, sh] = BANK.side, [ew, eh] = BANK.end;
  return [sw + (ew - sw) * w, sh + (eh - sh) * w];
}
// how far past the top of the bank (> 0 out on the rim; < 0 in the pit)
export const pastRim = (x, d) => sdf(x, d) - bankOf(x, d)[0];
// how much (x, d) lies off an end of the field rather than a side (0 side .. 1 end)
function endness(x, d) {
  const qx = Math.max(Math.abs(x) - (HALF[0] - CORNER), 0), qd = Math.max(Math.abs(d - MID) - (HALF[1] - CORNER), 0), q = qx * qx + qd * qd;
  return q > 0 ? qd * qd / q : 0;
}
// the wall's height at (x, d) where it stands (its full height, ignoring where its faces are)
export const wallTop = (x, d) => WALL.tall + (WALL.low - WALL.tall) * sm((endness(x, d) - 0.6) / 0.3) * sm((WALL.gap + 15 - Math.abs(x)) / 30);
// the wall standing on the ground at (x, d) (0 off it)
export function wallAt(x, d) {
  const p = pastRim(x, d), a = WALL.off, b = WALL.off + WALL.thick;
  if (p < a - 0.6 || p > b + 0.6) return 0;
  return wallTop(x, d) * sm((p - a + 0.6) / 1.2) * sm((b + 0.6 - p) / 1.2);
}
// the ground everywhere: the snow (below) with the ice wall on it
export const heightAt = (x, d) => snowAt(x, d) + wallAt(x, d);
// the snow: the field, the pit's banks (steepest at the top, so the floor shows over them), the snow beyond, the two
// ledges' decks
export function snowAt(x, d) {
  const e = sdf(x, d); if (e <= 0) return field(x, d);
  const [W, H] = bankOf(x, d), u = Math.min(1, e / W), k = Math.min(1, TOE * W / H);
  let y = field(x, d) + H * (k * u + (1 - k) * u * u);
  if (e > W) {
    // in front of each ledge the ground stays down at the rim's height, in place of climbing back to the lip, so the whole
    // floor shows from the tee (Rhys, 22 December 2026: on a phone the slope hid the bottom of the near rings)
    const front = sm((150 - Math.abs(x)) / 50) * sm((64 - Math.min(d, FAR - d)) / 18);
    y += (1.4 * n2(x, d) + 0.8) * sm((e - W) / 30) * (1 - 0.7 * front) + (DROP - H) * sm((e - W) / 40) * (1 - front);
  }
  for (const [td, s] of [[0, 1], [FAR, -1]]) {
    const k = (d - td) * s;
    if (k < 2.6 && Math.abs(x) < 150) { const top = sm((2.6 - k) / 1.4) * sm((150 - Math.abs(x)) / 30); y = y * (1 - top) + 0; }
  }
  return y;
}
// the snowball's middle at (x, d): resting on the field, or against a bank (the sphere meets the slope before its
// middle is over it)
const RIM_S = [0, 0.45, 0.8, 1].flatMap(f => (f ? [0, 1, 2, 3, 4, 5, 6, 7] : [0]).map(k => [f * Math.cos(k * Math.PI / 4), f * Math.sin(k * Math.PI / 4)]));
export function centreAt(x, d) {
  if (sdf(x, d) < -R - 2) return field(x, d) + R * 0.94;
  let y = -Infinity;
  for (const [a, b] of RIM_S) { const px = x + a * R, pd = d + b * R, r2 = (a * a + b * b) * R * R; y = Math.max(y, heightAt(px, pd) + Math.sqrt(Math.max(0, R * R - r2))); }
  return y - R * 0.06;
}
const centreGrad = (x, d) => [(centreAt(x + 0.5, d) - centreAt(x - 0.5, d)), (centreAt(x, d + 0.5) - centreAt(x, d - 0.5))];

/* ---------------------------------------- the seats ---------------------------------------- */

export const SEATS = 2;
// a point in a seat's own frame (x right, z with -z toward the field) → field space (x, d), and back
export function toField(seat, x, z) { return seat ? [-x, FAR + z] : [x, -z]; }
export function toSeat(seat, X, D) { return seat ? [-X, D - FAR] : [X, -D]; }
// the ground a seat's ball flies over, in its own frame
export const groundFor = seat => (x, z) => { const [X, D] = toField(seat, x, z); return heightAt(X, D); };
export const landOf = pts => (pts.find(q => q.phase !== 'flight') || pts[pts.length - 1]);
// a ball stops where it lands in the snow
export function cutLanding(pts) {
  const k = pts.findIndex(q => q.phase !== 'flight'); if (k < 0) return pts;
  const out = pts.slice(0, k + 1); out.push({ ...pts[k], t: pts[k].t + 0.5, phase: 'rest' }); return out;
}

/* ---------------------------------------- a game ---------------------------------------- */

// players: [{ name, cpu?, blast }] in seat order (player i hits from ledge i % 2); mode 'live' (everyone hits when
// ready: you and the computer partner) or 'turns' (people at one device take turns, alternating ledges)
export function createGame(players, { mode = 'live', rnd = Math.random, start = START } = {}) {
  const g = {
    mode, t: 0, clock: start, rnd, rings: 0, hist: [0], live: 0, next: 0, lastBy: -1, by: null, over: false,
    ball: { x: RINGS[0].x, d: RINGS[0].d, vx: 0, vd: 0, spin: 0 }, home: [RINGS[0].x, RINGS[0].d],
    players: players.map((p, i) => ({ i, name: p.name, cpu: p.cpu || null, seat: i % SEATS, blast: p.blast || 1, swings: 0, through: 0, hits: 0, shoves: 0, misses: 0, walls: 0 })),
  };
  g.live = pickRing(g); g.hist.push(g.live); g.next = pickRing(g);
  return g;
}
// the next ring: never the one just cleared nor the one before it, nor the one lit now
function pickRing(g) {
  const recent = g.hist.slice(-2).concat([g.live, g.next]); let k, tries = 0;
  do { k = Math.floor(g.rnd() * RINGS.length); tries++; } while (recent.includes(k) && tries < 50);
  return k;
}
// seconds a ring adds: shared by those hitting at once
export const bonusOf = g => (g.mode === 'live' ? BONUS / g.players.length : BONUS);
export const left = g => g.clock - g.t;
export const timeUp = g => g.t >= g.clock;
export const rolling = g => Math.hypot(g.ball.vx, g.ball.vd) > 0.01;
export const ringAt = k => RINGS[k];

// roll the snowball on for dt seconds. Returns what happened: [{ kind: 'ring', n, by } | { kind: 'stop' }]. The
// banks keep it in: it rolls up them and back down.
export function roll(g, dt) {
  const out = [], b = g.ball;
  const steps = Math.max(1, Math.ceil(dt / 0.02)), h = dt / steps, a = MU * G, K = (5 / 7) * G;
  for (let s = 0; s < steps; s++) {
    const sp = Math.hypot(b.vx, b.vd), gr = sdf(b.x, b.d) < -R - 2 ? fieldGrad(b.x, b.d) : centreGrad(b.x, b.d), ax = -K * gr[0], ad = -K * gr[1], pull = Math.hypot(ax, ad);
    if (sp < 0.12 && pull < a) { if (sp > 0) out.push({ kind: 'stop' }); b.vx = b.vd = 0; break; }
    const fx = sp > 1e-6 ? -a * b.vx / sp : 0, fd = sp > 1e-6 ? -a * b.vd / sp : 0;
    b.vx += (ax + fx) * h; b.vd += (ad + fd) * h; b.x += b.vx * h; b.d += b.vd * h;
    b.spin += Math.hypot(b.vx, b.vd) * h / R;
    const L = RINGS[g.live];
    if (Math.hypot(b.x - L.x, b.d - L.d) < RING_R) {
      g.rings++; g.clock += bonusOf(g); g.home = [L.x, L.d];
      const by = g.lastBy; if (by >= 0) g.players[by].through++;
      out.push({ kind: 'ring', n: L.n, k: g.live, by, add: bonusOf(g) });
      g.hist.push(g.live); g.live = g.next; g.next = pickRing(g);
    }
    // a backstop: the banks are too high for any shove, but never let it reach the top
    const e = sdf(b.x, b.d), W = bankOf(b.x, b.d)[0];
    if (e > 0.6 * W) {
      const nx = sdf(b.x + 0.5, b.d) - sdf(b.x - 0.5, b.d), nd = sdf(b.x, b.d + 0.5) - sdf(b.x, b.d - 0.5), nl = Math.hypot(nx, nd) || 1, out_ = (b.vx * nx + b.vd * nd) / nl;
      if (out_ > 0) { b.vx -= out_ * nx / nl; b.vd -= out_ * nd / nl; }
    }
  }
  return out;
}

// where the snowball will be `t` seconds from now if nothing else touches it (for a shot in the air)
export function predict(g, t) {
  const c = { ...g, ball: { ...g.ball }, players: g.players.map(q => ({ ...q })), rnd: () => 0.5, hist: g.hist.slice() };
  let left = t; while (left > 0) { const dt = Math.min(0.1, left); roll(c, dt); left -= dt; }
  return { x: c.ball.x, d: c.ball.d };
}
// the snowball's middle (field space, y up)
export const centreY = (x, d) => centreAt(x, d);

// what a flight (pts in the hitter's own frame, with t) does: hits the snowball in the air, or lands
//   { kind: 'hit', at: [X, D], t, k (the point index), dir: [dx, dd], along }   a square hit has along 1
//   { kind: 'land', at: [X, D], t }
export function strike(g, seat, pts) {
  let prev = null, from = null;
  for (let k = 0; k < pts.length; k++) {
    const q = pts[k], [X, D] = toField(seat, q.p[0], q.p[2]), cur = [X, q.p[1], D];
    if (q.phase !== 'flight') return { kind: 'land', at: [X, D], t: q.t, k };
    if (prev) {
      if (!from || q.t - from.t > 0.25) from = { t: q.t, c: predict(g, q.t) };
      const C = from.c;
      {
        const cy = centreY(C.x, C.d);
        for (let s = 0; s <= 1; s += 0.2) {
          const px = prev[0] + (cur[0] - prev[0]) * s, py = prev[1] + (cur[1] - prev[1]) * s, pd = prev[2] + (cur[2] - prev[2]) * s;
          if (Math.hypot(px - C.x, py - cy, pd - C.d) <= R) {
            const nx = C.x - px, nd = C.d - pd, nl = Math.hypot(nx, nd) || 1, fx = cur[0] - prev[0], fd = cur[2] - prev[2], fl = Math.hypot(fx, fd) || 1;
            return { kind: 'hit', at: [px, pd], y: py, t: pts[k - 1].t + (q.t - pts[k - 1].t) * s, k, dir: [nx / nl, nd / nl], along: Math.max(0.5, (nx * fx + nd * fd) / (nl * fl)) };
          }
        }
      }
    }
    prev = cur;
  }
  const q = pts[pts.length - 1], [X, D] = toField(seat, q.p[0], q.p[2]);
  return { kind: 'land', at: [X, D], t: q.t, k: pts.length - 1 };
}
// the flight to show: up to where it hit the snowball (then it drops dead), else to its landing, at rest
export function cutAt(pts, s) {
  if (s.kind !== 'hit') return cutLanding(pts);
  const k = Math.max(1, s.k), a = pts[k - 1], out = pts.slice(0, k);
  out.push({ t: s.t, p: [a.p[0], a.p[1], a.p[2]], phase: 'flight' });
  return out;
}
// how hard a landing at m metres from the snowball's middle shoves it (0..1) for a player with blast b
export const shoveOf = (m, b = 1) => (m > REACH * b ? 0 : m <= FULL * b ? 1 : (REACH * b - m) / ((REACH - FULL) * b));
const speedFor = dist => Math.sqrt(2 * MU * G * Math.max(0, dist));

// player p's shot s (from strike) reaches the snowball now. Returns { kind: 'hit' | 'shove' | 'miss', dir,
// dist, m (m from the snowball's middle), toward (cos of the angle between the shove and the line to the lit ring),
// wall (it was against a bank and went back off it) }
export function apply(g, p, s) {
  const P = g.players[p], b = g.ball, out = { kind: 'miss', dist: 0, m: null, dir: null, toward: null, wall: false };
  P.swings++;
  let dir, dist;
  if (s.kind === 'hit') { dir = s.dir; dist = HIT * s.along; out.kind = 'hit'; P.hits++; out.m = 0; }
  else {
    const m = Math.hypot(b.x - s.at[0], b.d - s.at[1]); out.m = m;
    const f = shoveOf(m, P.blast); if (!f) { P.misses++; return out; }
    dir = [(b.x - s.at[0]) / m, (b.d - s.at[1]) / m]; dist = SHOVE * f; out.kind = 'shove'; P.shoves++;
  }
  const v = speedFor(dist); b.vx += dir[0] * v; b.vd += dir[1] * v; g.lastBy = p;
  const L = RINGS[g.live], ul = Math.hypot(L.x - b.x, L.d - b.d) || 1;
  out.dir = dir; out.dist = dist; out.toward = (dir[0] * (L.x - b.x) + dir[1] * (L.d - b.d)) / ul;
  // pushed off the wall: it was against a bank and went back toward the middle
  const ex = sdf(b.x + 0.5, b.d) - sdf(b.x - 0.5, b.d), ed = sdf(b.x, b.d + 0.5) - sdf(b.x, b.d - 0.5);
  if (sdf(b.x, b.d) > -R && dir[0] * ex + dir[1] * ed < 0) { out.wall = true; P.walls++; }
  return out;
}

/* ---------------------------------------- what to aim at ---------------------------------------- */

export const SHIELD = 32;                  // a shot aimed closer than this past the snowball's middle hits it first
export const STAND = 22;                   // where to land for a full shove (inside FULL, clear of the snowball)
// the shot for `seat` just now: { kind: 'hit' (aim at the snowball) | 'push' (land at `aim`), aim: [X, D], why }
export function plan(g, seat, blast = 1) {
  const b = g.ball, L = RINGS[g.live], T = toField(seat, 0, 0);
  let u = [L.x - b.x, L.d - b.d]; const r = Math.hypot(...u) || 1; u = [u[0] / r, u[1] / r];
  let a = [b.x - T[0], b.d - T[1]]; const al = Math.hypot(...a) || 1; a = [a[0] / al, a[1] / al];
  if (a[0] * u[0] + a[1] * u[1] > 0.8 && r > RING_R) return { kind: 'hit', aim: [b.x, b.d], why: 'Hit it: the ring is straight on' };
  const full = FULL * blast, reach = REACH * blast, want = Math.min(1, r / SHOVE);
  for (const deg of [0, 15, -15, 30, -30, 45, -45, 60, -60]) {
    const q = deg * Math.PI / 180, c = Math.cos(q), s = Math.sin(q), v = [u[0] * c - u[1] * s, u[0] * s + u[1] * c];
    if (v[0] * u[0] + v[1] * u[1] < 0.45) break;
    const m = want > 0.8 ? Math.min(STAND, full - 2) : full + (reach - full) * (1 - want);
    const A = [b.x - v[0] * m, b.d - v[1] * m], rel = [A[0] - b.x, A[1] - b.d], along = rel[0] * a[0] + rel[1] * a[1], side = Math.abs(rel[0] * -a[1] + rel[1] * a[0]);
    if (along > -R && along < SHIELD && side < R + 1.5) continue;   // the snowball is in the way
    if (pastRim(A[0], A[1]) > 12) continue;                         // keep the landing in the pit, or just over its top
    return { kind: 'push', aim: A, why: deg ? 'Shove it round toward the ring' : 'Shove it toward the ring' };
  }
  // nothing from this side: a nudge across, for the far ledge to take on
  const side = [-u[1], u[0]], s2 = (side[0] * a[0] + side[1] * a[1]) > 0 ? -1 : 1, A = [b.x - side[0] * s2 * STAND, b.d - side[1] * s2 * STAND];
  return { kind: 'push', aim: A, why: g.players.length > 1 ? 'It\'s your partner\'s to pull: nudge it across' : 'Nudge it across: the walls bring it back', across: true };
}
// the computer partner's swing at an aim (its own frame): the ideal ball, scattered k times the game's amateur
export function partnerBall(seat, aim, k, { sim, solve, miss, rnd = Math.random }) {
  const [x, z] = toSeat(seat, aim[0], aim[1]), ideal = solve(sim, { x, d: -z }).ball, m = miss(ideal, rnd), o = { ...ideal };
  for (const f of ['HLA', 'SpinAxis', 'Speed', 'VLA', 'TotalSpin']) o[f] = ideal[f] + (m[f] - ideal[f]) * k;
  return o;
}
