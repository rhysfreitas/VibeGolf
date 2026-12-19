// Tumble Tower's first scene, the Cliffside mine, as data (pure: no DOM, no Three.js). Metres; your ball at the origin
// on your ledge, x right, y up, -z downrange. From the grey-box (tools/minigames/knock-down/mine.js, books 1 to 6).
// Across a gorge stands a crag with four building pads (benches 72 x 18 m with a sheer front) at 105 to 168 yd.
export const YD = 0.9144, GORGE = -42;
const sm = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const n2 = (x, z) => Math.sin(x * 0.031 + 1.3) * Math.cos(z * 0.027 - 0.4) + 0.5 * Math.sin(x * 0.067 - z * 0.059 + 2.1);
// the far side: a crag 190 m wide over the gorge, rock ledges, a broken skyline, two spires, far ridges behind
export const SPIRES = [[-106, 122, 50, 9], [106, 150, 66, 11], [-122, 198, 78, 14]];      // x, metres out, top, radius at half height
export function hill(x, d) {
  let y;
  if (d < 70) return GORGE;
  if (d < 86) y = GORGE + 32 * sm((d - 70) / 16); else y = -10 + (d - 86) * 0.3;
  const top = 60 + 13 * n2(x * 1.7, 200) + 9 * Math.sin(x * 0.045 + 1);
  if (d > 176) y = 17 + (top - 17) * sm((d - 176) / 22) - Math.max(0, d - 200) * 0.1;
  if (d > 86) { y += n2(x, d) * 1.6 * sm((d - 86) / 20);
    const ST = 5, q = (y + 1.8 * n2(x * 2.3, d * 2.3)) / ST, f = q - Math.floor(q), led = (Math.floor(q) + sm((f - 0.68) / 0.32)) * ST; y += (led - y) * sm((d - 88) / 10); }
  const side = sm((Math.abs(x) - 104) / 60); y += (GORGE + 7 + 2 * n2(x * 0.5, d * 0.5) - y) * side;
  y += (GORGE + 7 - y) * sm((d - 250) / 70);
  for (const [sx, sdd, h, r] of SPIRES) { const q = Math.hypot(x - sx, d - sdd) / r; if (q < 2.2) y = Math.max(y, h - (h + 44) * Math.pow(q / 2.2, 1.6) + 3 * n2(x * 3, d * 3)); }
  if (d > 340) y += sm((d - 340) / 260) * (95 + 70 * n2(x * 0.22 + 3, d * 0.22));
  return y;
}
export const HW = 36, HD = 9; // pads 72 x 18 m, nearly straight ahead so a build fits a projector's view (Rhys, 18 December 2026)
export const PADS = [
  ['spur', 'Lower spur', -6, 105], ['landing', 'Landing', 6, 125], ['bench', 'High bench', -6, 147], ['terrace', 'Top terrace', 6, 168],
].map(([id, name, x, yd], i) => { const d = yd * YD; return { id, name, x, yd, d, hw: HW, hd: HD, y: Math.round(hill(x, d + 4) * 2) / 2, n: i + 1 }; });
export const riverD = x => 44 + 7 * Math.sin(x / 60);
export function ground(x, z) {
  const d = -z;
  if (d < 4) return 0;
  for (const p of PADS) if (Math.abs(x - p.x) <= p.hw && Math.abs(d - p.d) <= p.hd) return p.y;
  if (d < 20) return GORGE * sm((d - 4) / 14);
  let y = hill(x, d);
  if (d < 70) { const r = Math.abs(d - riverD(x)); y = GORGE + n2(x, d) * 0.8 - 1.6 * (1 - sm(r / 9)); }
  return y;
}
export const n2c = n2;
