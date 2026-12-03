// The putting course's ground (claude/brief-putting-course.md): pure, shared by the game, the campus and the design tools.
// The picked layout (Peaks and Troughs) is baked into course-field.js every 0.5 m; this decodes it once and reads it.
// Campus metres (x east, z south). Heights are against the campus ground (0), the course sunk in its hollow:
//   ground.heightAt(x, z)    the putting surface (bicubic), the run-off and the banks up to the campus, the burn cut in
//   ground.surfaceAt(x, z)   'green' inside the edge, 'fringe' on its 1.5 m collar, 'firstcut' on the run-off,
//                            'water' in the burn, 'rough' on the banks
//   ground.edgeAt(x, z)      metres inside the putting edge (< 0 outside)
//   ground.inBox(x, z)       inside the baked grid (outside it the campus ground holds: the banks meet it at 0)
//   ground.weight(x, z)      0 on the course and its run-off, 1 where the banks have reached the campus
import { FIELD, H, E } from './course-field.js';
import { unpackHeights } from '../course/field-code.js';

const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function dec(b64) {
  const bin = typeof atob === 'function' ? atob(b64) : Buffer.from(b64, 'base64').toString('binary');
  const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return unpackHeights(new Int16Array(u.buffer), FIELD.nx);
}
export const BURN = { half: 1.3, stone: 1.9, depth: 0.35, under: 0.22 };   // water 2.6 m wide, its stone edges, its bed, its level under the bank

let cached = null;
export function courseGround() {
  if (cached) return cached;
  const { x0, z0, x1, z1, cell, nx, nz, fringe, bank } = FIELD;
  const Hq = dec(H), Eq = dec(E);
  const Hm = new Float32Array(Hq.length), Em = new Float32Array(Eq.length);
  for (let i = 0; i < Hq.length; i++) { Hm[i] = Hq[i] / 1000; Em[i] = Eq[i] / 100; }
  const inBox = (x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
  // Catmull-Rom across 4×4 cells, so the slope runs on smoothly from cell to cell (bilinear puts a crease at every line)
  const cr = (p0, p1, p2, p3, t) => p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
  const at = (A, i, j) => A[Math.max(0, Math.min(nz - 1, j)) * nx + Math.max(0, Math.min(nx - 1, i))];
  function cubic(A, x, z) {
    const fx = Math.max(0, Math.min(nx - 1.0001, (x - x0) / cell)), fz = Math.max(0, Math.min(nz - 1.0001, (z - z0) / cell));
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, r = [];
    for (let k = -1; k <= 2; k++) r.push(cr(at(A, i - 1, j + k), at(A, i, j + k), at(A, i + 1, j + k), at(A, i + 2, j + k), u));
    return cr(r[0], r[1], r[2], r[3], v);
  }
  function linear(A, x, z) {
    const fx = Math.max(0, Math.min(nx - 1.0001, (x - x0) / cell)), fz = Math.max(0, Math.min(nz - 1.0001, (z - z0) / cell));
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * nx + i;
    return (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + nx] * (1 - u) + A[k + nx + 1] * u) * v;
  }
  const edgeAt = (x, z) => (inBox(x, z) ? linear(Em, x, z) : -99);
  const weight = (x, z) => sstep(bank[0], bank[1], edgeAt(x, z));
  const plain = (x, z) => { const e = edgeAt(x, z); return e >= 0 ? cubic(Hm, x, z) : cubic(Hm, x, z) * (1 - sstep(bank[0], bank[1], e)); };
  // the burn: a level ribbon of water cut into the bank, each stretch's level a little under the bank beside it
  const segs = [];
  for (let k = 0; k < FIELD.burn.length - 1; k++) {
    const [ax, az] = FIELD.burn[k], [bx, bz] = FIELD.burn[k + 1], pad = BURN.stone + 1;
    segs.push({ ax, az, bx, bz, ya: plain(ax, az) - BURN.under, yb: plain(bx, bz) - BURN.under, x0: Math.min(ax, bx) - pad, x1: Math.max(ax, bx) + pad, z0: Math.min(az, bz) - pad, z1: Math.max(az, bz) + pad });
  }
  function burnAt(x, z) {            // → { d, y } the nearest stretch (d: metres off its line, y: its water level) or null
    let best = null;
    for (const s of segs) {
      if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue;
      const vx = s.bx - s.ax, vz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * vx + (z - s.az) * vz) / (vx * vx + vz * vz)));
      const d = Math.hypot(x - s.ax - vx * t, z - s.az - vz * t);
      if (!best || d < best.d) best = { d, y: s.ya + (s.yb - s.ya) * t };
    }
    return best;
  }
  function heightAt(x, z) {
    const h = plain(x, z);
    if (edgeAt(x, z) > bank[0]) return h;
    const b = burnAt(x, z);
    if (!b || b.d > BURN.stone + 0.6) return h;
    const bed = b.y - BURN.depth;
    return bed + (h - bed) * sstep(BURN.half - 0.1, BURN.stone + 0.6, b.d);
  }
  function surfaceAt(x, z) {
    const e = edgeAt(x, z);
    if (e > 0) return 'green';
    if (e > -fringe) return 'fringe';
    if (e > bank[0]) return 'firstcut';
    const b = burnAt(x, z);
    return b && b.d < BURN.half ? 'water' : 'rough';
  }
  const slopeAt = (x, z, d = 0.25) => Math.hypot(heightAt(x + d, z) - heightAt(x - d, z), heightAt(x, z + d) - heightAt(x, z - d)) / (2 * d);
  cached = { FIELD, heightAt, surfaceAt, edgeAt, inBox, weight, burnAt, slopeAt, inside: (x, z) => edgeAt(x, z) > 0 };
  return cached;
}
