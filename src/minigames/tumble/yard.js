// Tumble Tower's Demolition yard, as data (pure: no DOM, no Three.js). Metres; your ball at the origin on a scaffold
// tower's deck, x right, y up, -z downrange. From the grey-box (tools/minigames/knock-down/mine.js SCENES.yard, book 7).
// The yard is flat, 14 m below the deck, with rubble heaps; the pads are the tops of what is left standing (72 x 18 m):
// a basement slab, a loading dock, a podium and a car park's deck at 100 to 163 yd.
export const YD = 0.9144, LOT = -14, FLOOR = LOT;
const n2 = (x, z) => Math.sin(x * 0.031 + 1.3) * Math.cos(z * 0.027 - 0.4) + 0.5 * Math.sin(x * 0.067 - z * 0.059 + 2.1);
export const HW = 36, HD = 9; // pads 72 x 18 m, nearly straight ahead so a build fits a projector's view (Rhys, 18 December 2026)
export const PADS = [['slab', 'Basement slab', -6, 100, -11], ['dock', 'Loading dock', 6, 118, -7], ['podium', 'Podium', -6, 141, -2], ['deck', 'Car park deck', 6, 163, 4]]
  .map(([id, name, x, yd, y], i) => ({ id, name, x, yd, d: yd * YD, hw: HW, hd: HD, y, n: i + 1 }));
// rubble heaps [x, metres out, radius, height]
export const HEAPS = [[-92, 150, 30, 9], [96, 96, 26, 7], [4, 205, 34, 8], [-70, 62, 20, 5], [64, 44, 16, 4]];
const heap = (x, d, cx, cd, r, h) => h * Math.max(0, 1 - Math.hypot(x - cx, d - cd) / r) ** 1.5;
// the yard's ground, without your scaffold (what the land is drawn from)
export function bare(x, z) {
  const d = -z; for (const p of PADS) if (Math.abs(x - p.x) <= p.hw && Math.abs(d - p.d) <= p.hd) return p.y;
  let y = LOT + 0.5 * n2(x * 2, d * 2); for (const [cx, cd, r, h] of HEAPS) y += heap(x, d, cx, cd, r, h); return y;
}
// the scaffold's plank deck you stand on (13.6 x 9.4 m) is ground too
export const ground = (x, z) => (Math.abs(x) <= 6.8 && z >= -2.5 && z <= 6.9 ? 0 : bare(x, z));
