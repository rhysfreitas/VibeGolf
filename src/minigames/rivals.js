// Computer rivals for the real-time races (pure: no DOM, no Three.js). A rival hits real simulated balls: the ideal
// ball for its target with the game's amateur miss (aim.js amateurMiss) scaled by its scatter k, about every 20
// seconds on a clock that the game runs only while you are over the ball or it is in the air (Rhys, 12-13 December
// 2026, Photo Finish; the same rivals race in Wedge Ladder, Island Hopper and the Shooting Gallery since 17 December).
import { RIVALS, RIVAL_NAMES, CPU_FIRST, CPU_GAP, between } from './derby-logic.js';
export { RIVALS, RIVAL_NAMES, CPU_FIRST, CPU_GAP, between };
export const RIVAL_COLORS = ['#e0503a', '#3a86e0', '#3ac07a'];
export const skillById = id => RIVALS.find(r => r.id === id) || RIVALS[1];
export const countOf = opt => ({ r1: 1, r2: 2, r3: 3 }[opt] || 2);
// the start-screen choices every race offers
export const RIVAL_OPTIONS = [
  { id: 'rivals', label: 'Rivals', def: 'r2', choices: [{ id: 'r1', label: '1' }, { id: 'r2', label: '2' }, { id: 'r3', label: '3' }] },
  { id: 'skill', label: 'Rival skill', def: 'regular', choices: RIVALS.map(r => ({ id: r.id, label: r.label })) },
];
// a rival's ball: the ideal one, missed like the game's amateur times its scatter k
export function scattered(ideal, k, miss, rnd = Math.random) {
  const m = miss(ideal, rnd), o = { ...ideal };
  for (const f of ['HLA', 'SpinAxis', 'Speed', 'VLA', 'TotalSpin']) o[f] = (ideal[f] || 0) + ((m[f] || 0) - (ideal[f] || 0)) * k;
  return o;
}
// A flight shown as time passes: step(dt) adds the points reached to `arr` (x, y, z triples for a tracer) and
// answers true once the ball is down.
export function createFlight(pts, extra = {}) {
  return { ...extra, pts, t: 0, k: 0, arr: [],
    step(dt) { this.t += dt; while (this.k < this.pts.length && this.pts[this.k].t <= this.t) { const q = this.pts[this.k].p; this.arr.push(q[0], q[1], q[2]); this.k++; } return this.k >= this.pts.length; } };
}
// the flight up to its landing, then at rest (a rival's ball is not watched rolling)
export function toLanding(pts) {
  const k = pts.findIndex(q => q.phase && q.phase !== 'flight'); if (k < 0) return pts;
  const out = pts.slice(0, k + 1); out.push({ ...pts[k], t: pts[k].t + 0.4, phase: 'rest' }); return out;
}
export const PLACES = ['1st', '2nd', '3rd', '4th'];
// points every race pays on top of the game's own: the win, second and third
export const RACE_POINTS = { win: 500, place: [0, 200, 100, 0] };
