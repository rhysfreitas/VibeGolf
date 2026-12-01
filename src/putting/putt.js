// The putting core, shared by the practice greens and (later) the courses. Pure: no DOM, no Three.js.
//
// One door for a putt, whoever supplies it: rollPutt({ from, heading, speed, ... }) takes a rolling speed (m/s) and a
// start direction and rolls the ball with physics.js on the green at its green speed. Today the simulated-shot tool
// supplies them (the swing-length bar is pace, the aim line is the start line: pctToSpeed); the camera's `putt` event
// ({ speed, hla, confidence, views, source }, claude/brief-camera-putting-coaching.md Stage 1b) will supply them later
// with no change here.
//
//   const r = rollPutt({ from: [x, z], heading, speed, groundAt, surfaceAt, cup: [x, z], stimp })
//   r.outcome 'holed' | 'rest' | 'void', r.end [x, y, z], r.pts [{ t, p: [x, y, z] }] in world coordinates
//   gimme(r.end, cup, ft)                 a ball at rest within the gimme distance is holed for one more stroke
//   puttResult({ from, cup, aim, heading, end, holed })  how far long or short, and the start line against the aim
//   readout(result)                       "2.1 ft long · started 1° right of your aim" (shown after a practice putt only)
//   solvePutt({ from, cup, ... })         the heading and speed that hole it (auto-aim, tests, the plan tools)
//
// Headings are radians in the ground plane: 0 = straight down −z, + = turning right (toward +x), the same sense as
// HLA in physics.js.

import { simulate } from '../physics.js';
import { CUP_R } from './capture.js';
import { DEFAULT_STIMP } from './green-speed.js';

export const FT = 0.3048;
export const PUTT_VMAX = 6;                    // m/s at 100% on the bar: about 92 ft on a flat green at stimp 8.6
export const PUTT_PCT_MIN = 2;                 // the bar's bottom for the putter (0.12 m/s: a tap)
export const GIMME_FT = 3;                     // the default gimme, a setting: off (0) or 2 to 8 ft
export const GIMME_CHOICES = [0, 2, 3, 4, 5, 6, 7, 8];
const MPH = 0.44704, DEG = Math.PI / 180;

export const pctToSpeed = pct => PUTT_VMAX * Math.max(0, pct) / 100;
export const speedToPct = v => 100 * v / PUTT_VMAX;

export const headingOf = (from, to) => Math.atan2(to[0] - from[0], -(to[1] - from[1]));
export const dirOf = h => [Math.sin(h), -Math.cos(h)];

// Roll a putt. from, cup: [x, z] in the green's world; heading in radians; speed: rolling speed in m/s.
// groundAt(x, z) and surfaceAt(x, z) in the same world. cup null rolls it out with no hole.
export function rollPutt({ from, heading, speed, groundAt, surfaceAt = () => 'green', cup = null, stimp = DEFAULT_STIMP, solidAt = null, voidY }) {
  const [fx, fz] = from;
  const shot = { Speed: Math.max(0, speed) / MPH, VLA: 0, HLA: heading / DEG, TotalSpin: 0, SpinAxis: 0 };
  const r = simulate(shot, {
    putt: true, stimp,
    groundAt: (x, z) => groundAt(fx + x, fz + z),
    surfaceAt: (x, z) => surfaceAt(fx + x, fz + z),
    solidAt: solidAt ? (x, y, z) => solidAt(fx + x, y, fz + z) : null,
    cup: cup ? { x: cup[0] - fx, z: cup[1] - fz } : null,
    voidY,
  });
  const pts = r.pts.map(q => ({ t: q.t, p: [q.p[0] + fx, q.p[1], q.p[2] + fz] }));
  let end = pts[pts.length - 1].p;
  if (r.outcome === 'holed') end = [cup[0], (groundAt(cup[0], cup[1]) ?? end[1]) - 0.06, cup[1]];
  return { outcome: r.outcome, end, pts, time: r.totalTime };
}

// a ball at rest inside the gimme distance (ft; 0 = gimmes off) is holed for one more stroke
export const gimme = (end, cup, ft = GIMME_FT) => ft > 0 && Math.hypot(end[0] - cup[0], end[end.length === 3 ? 2 : 1] - cup[1]) <= ft * FT;

// What came of a putt. aim: the heading the player meant (the aim line, or the line to the hole when nothing was
// set); heading: the one it started on. longFt + = past the hole along the line from the ball to the hole, − = short;
// sideFt + = right of the hole; lineDeg + = started right of the aim.
export function puttResult({ from, cup, aim = null, heading, end, holed = false }) {
  const toHole = headingOf(from, cup), [ux, uz] = dirOf(toHole);
  const ex = end[0] - cup[0], ez = end[end.length === 3 ? 2 : 1] - cup[1];
  const along = ex * ux + ez * uz, side = ex * -uz + ez * ux;
  let line = (heading - (aim ?? toHole)) / DEG;
  line = ((line + 540) % 360) - 180;
  return {
    holed, longFt: holed ? 0 : along / FT, sideFt: holed ? 0 : side / FT,
    leaveFt: holed ? 0 : Math.hypot(ex, ez) / FT, lineDeg: line,
    distFt: Math.hypot(cup[0] - from[0], cup[1] - from[1]) / FT,
  };
}

const ft1 = v => (Math.abs(v) < 10 ? Math.abs(v).toFixed(1) : String(Math.round(Math.abs(v))));
// the small readout after a practice putt (never before it, never on a course)
export function readout(r) {
  const start = Math.abs(r.lineDeg) < 0.25 ? 'started on your aim'
    : `started ${Math.abs(r.lineDeg) < 9.95 ? Math.abs(r.lineDeg).toFixed(1).replace(/\.0$/, '') : Math.round(Math.abs(r.lineDeg))}° ${r.lineDeg > 0 ? 'right' : 'left'} of your aim`;
  if (r.holed) return `Holed · ${start}`;
  const parts = [];
  if (Math.abs(r.longFt) >= 0.05) parts.push(`${ft1(r.longFt)} ft ${r.longFt > 0 ? 'long' : 'short'}`);
  if (Math.abs(r.sideFt) >= 0.5 || !parts.length) parts.push(`${ft1(r.sideFt)} ft ${r.sideFt > 0 ? 'right' : 'left'}`);
  return `${parts.join(', ')} · ${start}`;
}

// A decent amateur's putt for the tool's Hit (Ideal plays it exact): start line σ 1°, pace σ 6%.
export function puttMiss(rand = Math.random) {
  const gauss = () => { let u = 0, v = 0; while (u === 0) u = rand(); while (v === 0) v = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  return { turn: gauss() * 1.0 * DEG, pace: 1 + gauss() * 0.06 };
}

// The heading and speed that hole a putt, dying `past` metres beyond the hole (0.45 m, about 18 in, by default).
// Rolls with no cup and nudges the line until the path crosses the hole's centre. Returns { heading, speed, ok }.
export function solvePutt({ from, cup, groundAt, surfaceAt = () => 'green', stimp = DEFAULT_STIMP, past = 0.45 }) {
  const d = Math.hypot(cup[0] - from[0], cup[1] - from[1]);
  const base = headingOf(from, cup), [ux, uz] = dirOf(base);
  const along = p => (p[0] - from[0]) * ux + (p[2] - from[1]) * uz;
  const roll = (h, v) => rollPutt({ from, heading: h, speed: v, groundAt, surfaceAt, stimp });
  // where the path crosses the hole's distance along the line, and its side offset there (m, + = right)
  const sideAt = res => {
    const P = res.pts;
    for (let i = 1; i < P.length; i++) {
      const a = along(P[i - 1].p), b = along(P[i].p);
      if (a < d && b >= d) {
        const f = (d - a) / (b - a || 1), x = P[i - 1].p[0] + (P[i].p[0] - P[i - 1].p[0]) * f, z = P[i - 1].p[2] + (P[i].p[2] - P[i - 1].p[2]) * f;
        return (x - cup[0]) * -uz + (z - cup[1]) * ux;
      }
    }
    return null;
  };
  const speedFor = h => { // bisection on how far down the line it finishes
    let lo = 0.05, hi = PUTT_VMAX * 1.6;
    for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (along(roll(h, m).end) < d + past) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };
  let h = base, v = speedFor(h), ok = false;
  for (let it = 0; it < 14; it++) {
    const res = roll(h, v), e = sideAt(res);
    if (e === null) { v *= 1.1; continue; }
    if (Math.abs(e) < CUP_R * 0.15) { ok = true; break; }
    h -= Math.atan2(e, d) * 0.9;
    v = speedFor(h);
  }
  return { heading: h, speed: v, ok };
}
