// Smallhaven: the world at ×60. Course metres: X = 60·x, Z = −60·y (north is −Z), height = 60·h.
// The house is boxes in real metres (house.mjs); the grounds are a lawn height over the lot. Round 0.5: enough for
// the tee views; the holes' own ground (forms, greens, the side yard's bench) comes with holes.mjs.
import { BOXES, SCALE, LOT, L, SURF } from './house.mjs';

export const toCourse = (x, y, h = 0) => [x * SCALE, h * SCALE, -y * SCALE];
export const fromCourse = (X, Z) => [X / SCALE, -Z / SCALE];

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// the lawn (real metres): the back lawn level with gentle rolls; the west side yard falling away from the house
// across x 3.5-8 (the 8th's bench, about 9%) and gently south; the front lawn easing down toward the street
export function lawnAt(x, y) {
  let h = 0.02 * Math.sin(x * 0.45 + 1.3) * Math.sin(y * 0.38 + 0.4);
  const side = smooth(48, 44, y) * smooth(10.5, 9.5, x);                      // the side yard, beside the west wing
  h += side * (-0.09 * Math.min(4.5, Math.max(0, 8 - x)) - 0.006 * Math.max(0, 46 - y));
  const front = smooth(21, 18, y);                                            // the front lawn
  h = h * (1 - front) + front * (-0.16 + 0.012 * y + 0.01 * Math.sin(x * 0.7));
  return h;
}

// a box contains (x, y) in plan; turned boxes and cylinders too
export function inPlan(b, x, y) {
  if (b.c) return Math.hypot(x - b.c[0], y - b.c[1]) <= b.r;
  if (b.cx !== undefined) {
    const a = b.rot * Math.PI / 180, dx = x - b.cx, dy = y - b.cy;
    const u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a);
    return Math.abs(u) <= b.w / 2 && Math.abs(v) <= b.d / 2;
  }
  return x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1;
}

// the ground under (x, y) at or below `below` (real metres): the highest top of anything you can stand on, else the lawn
export function groundAt(x, y, below = 99) {
  let g = null, k = null;
  for (const b of BOXES) {
    if (b.h1 > below + 1e-6 || b.k === 'ceiling' || b.k === 'glass' || b.k === 'crown' || b.k === 'chandelier' || b.k === 'lamp' || b.k === 'pergola' || b.k === 'arcroof') continue;
    if (!inPlan(b, x, y)) continue;
    if (g === null || b.h1 > g) { g = b.h1; k = b.k; }
  }
  const lawn = lawnAt(x, y);
  if (g === null || g < lawn) return { h: lawn, k: 'lawn' };
  return { h: g, k };
}
export const surfaceOf = k => SURF[k] || (k === 'lawn' ? 'fairway' : 'rough');
export { L, LOT };
