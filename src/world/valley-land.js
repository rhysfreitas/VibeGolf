// The river valley the Practice Ground stands in (pure: no DOM, no Three.js). One cause: a river swung against the
// foot of a wooded bluff, cut it back, and left a dead-level terrace on the inside of its bend. The campus is laid on
// that terrace; the city stands on the plain over the river. Campus metres: x right, -z downrange, 0 the campus's level.
import { fbm, sstep } from './stage.js';

export const WATER = -13;
// the campus's own ground (practice-ground.js draws it); the valley's mesh begins at its edge
export const BOX = { x0: -262, x1: 190, z0: -400, z1: 110 };
const CORE = { x0: -236, x1: 172, z0: -372, z1: 78 };
export const RIVER = [[-1500, 2600], [-900, 1300], [-560, 560], [-400, 160], [-352, -120], [-330, -330], [-215, -545], [40, -650], [330, -730], [620, -990], [900, -1500], [1500, -2500], [2900, -4300]];
const HALF = 58;
// metres outside the river's edge (< 0 in it), and which side: +1 over the river (the city's), -1 the campus's
export function river(x, z) {
  let d = 1e9, s = 1;
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, az] = RIVER[i], [bx, bz] = RIVER[i + 1], vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)));
    const ex = x - ax - vx * t, ez = z - az - vz * t, q = Math.hypot(ex, ez);
    if (q < d) { d = q; s = vx * ez - vz * ex < 0 ? 1 : -1; }
  }
  return { d: d - HALF - 16 * (fbm(x / 130 + 3, z / 130 + 7) - 0.5) * 2, side: s };
}
export const coreDist = (x, z) => Math.hypot(Math.max(CORE.x0 - x, x - CORE.x1, 0), Math.max(CORE.z0 - z, z - CORE.z1, 0));
export function valleyH(x, z) {
  const o = coreDist(x, z); if (o <= 0) return 0;
  const R = river(x, z), n = fbm(x / 210 + 11, z / 210 + 5), n2 = fbm(x / 60, z / 60 + 20);
  const az = Math.abs(Math.atan2(x + 40, -z + 60));                                    // off the line to the city
  let h;
  if (R.side < 0) {
    // the bluff the river left behind: east and south of the terrace, higher the further you go
    const e = sstep(8, 330, x - 185 + 60 * (n - 0.5)), s = sstep(20, 420, z - 105 + 60 * (n2 - 0.5));
    h = (34 + 74 * n) * Math.max(e, s * 0.8) + 3 * (n2 - 0.4) * sstep(0, 50, o);
  } else {
    // over the river: a low plain toward the city, bluffs either side of it
    h = 3 + 9 * n + (50 + 95 * n) * sstep(0.42, 0.95, az) * sstep(30, 430, R.d);
  }
  h *= sstep(0, 26, o);
  const k = sstep(-8, R.side < 0 ? 34 : 60, R.d);
  return (WATER - 2.5) * (1 - k) + h * k;
}
