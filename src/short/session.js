// The short-game area's rules between shots (claude/brief-short-game.md). Pure: no DOM, no Three.js; the page
// (src/short/main.js) draws what it decides, and tests/short-game.test.mjs holds it to the brief:
//   - the table turns and reshapes between shots only: nothing moves once the ball is down, and a New look asked for
//     while a shot is in the air waits for it to finish;
//   - a live swing that arrives while the table moves is held and played when the ball is ready (src/live-queue.js);
//   - every look is absolute (an angle and a shape's recipe), so many new looks never drift.
import * as T from './table.js';
import { createLiveQueue } from '../live-queue.js';

export const MODES = { free: { id: 'free', name: 'Free practice' }, landing: { id: 'landing', name: 'Landing spot' } };
// the R10 and short chips (Rhys, 2 December: test first). Until his test sets it, the label is off.
export const R10_MIN = [0, 10, 15, 20];

// a look: where the table stands and the green's shape, by recipe ({ id, seed, severity }), never by heights
export const lookOf = ({ ang = 0, shape = { id: 'tour', severity: 'tour' } } = {}) => ({ ang: T.wrap(ang), shape: { id: shape.id, seed: shape.seed ?? null, severity: shape.severity || 'tour' } });
export const sameLook = (a, b) => a.ang === b.ang && a.shape.id === b.shape.id && a.shape.seed === b.shape.seed && a.shape.severity === b.shape.severity;

// a new look: a fresh angle (45° or more from the last) and a new random shape; maybe a new spot too
export function pickLook(cur, R_, { severity = cur.shape.severity, spot = null, moveSpot = false } = {}) {
  const ang = T.nextAngle(cur.ang, R_), seed = 1 + Math.floor(R_() * 9999);
  let nextSpot = spot;
  if (moveSpot && spot != null) { const others = T.SPOTS.filter(s => s !== spot); nextSpot = others[Math.floor(R_() * others.length)]; }
  return { look: lookOf({ ang, shape: { id: 'shuffle', seed, severity } }), spot: nextSpot };
}

/* ---------- the session: what may happen when ---------- */
// phases: 'moving' (the table turns and reshapes; no ball) → 'ready' (the ball is down: nothing moves) → 'flight' →
// 'result' (the ball at rest; the readout) → 'moving' or 'ready' again
// gate: anything else the ball waits for before it's down (the page's drum raising it); the page flushes the queue then
export function createSession({ look = lookOf(), now = () => Date.now(), play = () => {}, gate = () => true, onHold = null, onDrop = null } = {}) {
  const S = {
    phase: 'ready', look, from: null, to: null, t: 0, dur: 0, wanted: null,
    shapes: new Map(),
  };
  const shapeFor = spec => { const k = `${spec.id}|${spec.seed}|${spec.severity}`; if (!S.shapes.has(k)) { if (S.shapes.size > 24) S.shapes.clear(); S.shapes.set(k, T.shapeOf(spec)); } return S.shapes.get(k); };
  const queue = createLiveQueue({ ready: () => S.phase === 'ready' && gate(), canHold: () => true, play: shot => play(shot), now, onHold, onDrop });
  function begin(to) {
    S.from = S.look; S.to = to; S.t = 0; S.dur = T.moveSeconds(S.from.ang, to.ang); S.phase = 'moving';
  }
  const api = {
    get phase() { return S.phase; }, get look() { return S.look; }, get target() { return S.to || S.look; }, get pending() { return S.wanted; },
    get moving() { return S.phase === 'moving'; }, get progress() { return S.phase === 'moving' ? Math.min(1, S.t / S.dur) : 1; },
    queue, shapeFor,
    // ask for a look: now if nothing is in the air, else when the shot is done. Returns 'moving' | 'queued' | 'same'
    request(to) {
      if (S.phase === 'flight') { S.wanted = to; return 'queued'; }
      if (S.phase === 'moving') { S.wanted = to; return 'queued'; }
      if (sameLook(to, S.look)) return 'same';
      begin(to); return 'moving';
    },
    // the shot left the ball: only from 'ready'
    shot() { if (S.phase !== 'ready') return false; S.phase = 'flight'; return true; },
    // the ball came to rest
    done() { if (S.phase !== 'flight') return; S.phase = 'result'; if (S.wanted) { const w = S.wanted; S.wanted = null; if (!sameLook(w, S.look)) begin(w); } },
    // the result has been read: back to the ball (a look asked for meanwhile turns first)
    next() { if (S.phase === 'result') { if (S.wanted) { const w = S.wanted; S.wanted = null; if (!sameLook(w, S.look)) { begin(w); return 'moving'; } } S.phase = 'ready'; queue.flush(); return 'ready'; } return S.phase; },
    // time passes: the table turns; at the end the look is exactly the target, and the ball can be placed
    step(dt) {
      if (S.phase !== 'moving') return null;
      S.t += dt;
      if (S.t >= S.dur) {
        S.look = S.to; S.to = null; S.from = null;
        if (S.wanted) { const w = S.wanted; S.wanted = null; if (!sameLook(w, S.look)) { begin(w); return 'moving'; } }
        S.phase = 'ready'; queue.flush(); return 'arrived';
      }
      return 'moving';
    },
    // what the table looks like right now: its angle and the green's shape (blended through a reshape)
    current() {
      if (S.phase !== 'moving') return { ang: S.look.ang, shape: shapeFor(S.look.shape) };
      const k = Math.min(1, S.t / S.dur), A = shapeFor(S.from.shape), B = shapeFor(S.to.shape);
      const ks = T.easeTurn(Math.min(1, S.t / 2));                  // the reshape takes two seconds, the turn may take longer
      return { ang: T.angleAt(S.from.ang, S.to.ang, k), shape: A === B ? B : T.blendShape(A, B, ks) };
    },
    // a live swing: played now if the ball is down, else held (and played when it is), never dropped silently
    live(shot) { return queue.push(shot); },
    // tests: finish a move at once
    finish() { while (S.phase === 'moving') api.step(1); },
  };
  return api;
}

/* ---------- the landing ring: on the green, sized to the shot's length, turning with the table ---------- */
export const ringSize = distM => Math.max(1.0, Math.min(4.0, 0.6 + 0.045 * distM));
// a ring for a spot: a seeded spot on the green, clear of its edge by more than the ring, in the table's frame
export function pickRing(spot, look, R_) {
  for (let i = 0; i < 80; i++) {
    const u = (R_() * 2 - 1) * 11, w = (R_() * 2 - 1) * 10.5;
    const [x, z] = T.toWorld(u, w, look.ang), d = Math.hypot(x - spot.x, z - spot.z), r = ringSize(d);
    if (T.greenEdge(u, w) < r + 0.8) continue;
    return { u, w, r };
  }
  return { u: 0, w: 0, r: 1.5 };
}
export const ringAt = (ring, ang) => { const [x, z] = T.toWorld(ring.u, ring.w, ang); return { x, z, r: ring.r }; };

/* ---------- the grouping: each shot against its own target, in its own line (long up, right right) ---------- */
// where p lies from target, along the line from start to target: along + = long, side + = right as you face the target.
// The map groups exact repeats (the same spot, look and pin or ring) and draws them this way round the target.
export function groupPoint(start, target, p) {
  const lx = target[0] - start[0], lz = target[1] - start[1], L = Math.hypot(lx, lz) || 1, fx = lx / L, fz = lz / L;
  const dx = p[0] - target[0], dz = p[1] - target[1];
  return { along: dx * fx + dz * fz, side: dx * -fz + dz * fx };   // right of (fx, fz) in x east, z south is (-fz, fx)
}
// the group's numbers: its centre (the average miss), how far shots finish from the target on average, and the spread
// about the centre (the average distance from it)
export function groupStats(pts) {
  const n = pts.length;
  if (!n) return { n: 0, along: 0, side: 0, avg: 0, spread: 0 };
  const along = pts.reduce((a, q) => a + q.along, 0) / n, side = pts.reduce((a, q) => a + q.side, 0) / n;
  const avg = pts.reduce((a, q) => a + Math.hypot(q.along, q.side), 0) / n;
  const spread = pts.reduce((a, q) => a + Math.hypot(q.along - along, q.side - side), 0) / n;
  return { n, along, side, avg, spread };
}
// the line under the map: free practice in feet from the pin, landing spot in yards from the ring
export function groupText(st, { mode = 'free', inRing = 0 } = {}) {
  if (!st.n) return mode === 'landing' ? 'Your group for this ring shows here' : 'Your group for this pin and look shows here';
  const u = mode === 'landing' ? T.YD : FT, unit = mode === 'landing' ? 'yd' : 'ft', f = v => (v / u).toFixed(1);
  const way = [];
  if (Math.abs(st.along) / u >= 0.5) way.push(`${f(Math.abs(st.along))} ${st.along > 0 ? 'long' : 'short'}`);
  if (Math.abs(st.side) / u >= 0.5) way.push(`${f(Math.abs(st.side))} ${st.side > 0 ? 'right' : 'left'}`);
  const centre = way.length ? `centre ${way.join(', ')}` : 'centred';
  const head = mode === 'landing' ? `${inRing} of ${st.n} in the ring` : `${st.n} shot${st.n > 1 ? 's' : ''} · avg ${f(st.avg)} ${unit}`;
  return `${head} · ${centre}`;
}

/* ---------- the readouts ---------- */
const FT = 0.3048, yd = m => m / T.YD;
const r1 = v => Math.round(v * 10) / 10;
// free practice: how far from the pin, the carry and the roll
export function freeResult({ start, land, rest, pin }) {
  const carry = Math.hypot(land[0] - start[0], land[1] - start[1]), total = Math.hypot(rest[0] - start[0], rest[1] - start[1]);
  const left = Math.hypot(rest[0] - pin[0], rest[1] - pin[1]), roll = Math.hypot(rest[0] - land[0], rest[1] - land[1]);
  // long or short of the pin along the line from the ball, and which side (+ right as you look at the pin)
  const g = groupPoint(start, pin, rest), L = Math.hypot(pin[0] - start[0], pin[1] - start[1]) || 1;
  return { leftFt: r1(left / FT), carryYd: r1(yd(carry)), rollYd: r1(yd(roll)), totalYd: r1(yd(total)), longFt: r1(g.along / FT), rightFt: r1(g.side / FT), pinYd: r1(yd(L)) };
}
export function freeText(r, holed = false) {
  if (holed) return `In the hole · carry ${Math.round(r.carryYd)} · rolled ${r.rollYd.toFixed(1)}`;
  const left = r.leftFt < 30 ? `${r.leftFt.toFixed(1)} ft` : `${(r.leftFt / 3).toFixed(1)} yd`;
  const way = Math.abs(r.longFt) >= Math.abs(r.rightFt) ? (r.longFt > 0 ? 'long' : 'short') : (r.rightFt > 0 ? 'right' : 'left');
  return `${left} ${r.leftFt < 1 ? 'away' : way} · carry ${Math.round(r.carryYd)} · rolled ${r.rollYd.toFixed(1)}`;
}
// landing spot: where it came down against the ring, and how far it rolled out
export function landingResult({ start, land, rest, ring }) {
  const c = Math.hypot(land[0] - start[0], land[1] - start[1]), rc = Math.hypot(ring.x - start[0], ring.z - start[1]);
  const off = Math.hypot(land[0] - ring.x, land[1] - ring.z), inRing = off <= ring.r;
  const lx = ring.x - start[0], lz = ring.z - start[1], L = Math.hypot(lx, lz) || 1;
  const along = ((land[0] - ring.x) * lx + (land[1] - ring.z) * lz) / L;
  return { inRing, carryYd: r1(yd(c)), ringYd: r1(yd(rc)), offYd: r1(yd(off)), longYd: r1(yd(along)), rollYd: r1(yd(Math.hypot(rest[0] - land[0], rest[1] - land[1]))) };
}
export function landingText(r) {
  const where = r.inRing ? 'In the ring' : `${Math.abs(r.longYd) >= r.offYd * 0.6 ? `${Math.abs(r.longYd).toFixed(1)} yd ${r.longYd > 0 ? 'long' : 'short'}` : `${r.offYd.toFixed(1)} yd wide`}`;
  return `${where} · carry ${Math.round(r.carryYd)} (ring ${Math.round(r.ringYd)}) · rolled ${r.rollYd.toFixed(1)}`;
}
// how each club releases: the typical roll-out on the green, from this session's landing shots
export function releaseOf(list) {
  const by = {};
  for (const s of list) if (s.onGreen) (by[s.club] ||= []).push(s.rollYd);
  const out = {};
  for (const [c, a] of Object.entries(by)) { const v = a.slice().sort((x, y) => x - y); out[c] = { n: v.length, roll: r1(v[v.length >> 1]) }; }
  return out;
}
// a spot whose shot is shorter than the R10 reads reliably is tool-only (0: the label is off)
export const toolOnly = (distYd, minYd) => minYd > 0 && distYd < minYd;
