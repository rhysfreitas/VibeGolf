// Tumble Tower's Ice citadel, as data (pure: no DOM, no Three.js). Metres; your ball at the origin on your lookout,
// x right, y up, -z downrange. From the grey-box (tools/minigames/knock-down/mine.js SCENES.ice, book 7, 18 December 2026).
// Across a frozen moat 30 m down the glacier climbs in ice shelves to the citadel's wall; the four pads are shelves of cut
// ice blocks (72 x 18 m) at 102 to 166 yd.
export const YD = 0.9144, MOAT = -30, FLOOR = MOAT;
const sm = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const n2 = (x, z) => Math.sin(x * 0.031 + 1.3) * Math.cos(z * 0.027 - 0.4) + 0.5 * Math.sin(x * 0.067 - z * 0.059 + 2.1);
export function hill(x, d) {
  if (d < 74) return MOAT;
  let y = MOAT + 22 * sm((d - 74) / 14) + Math.max(0, d - 88) * 0.27;
  y += n2(x, d) * 1.4 * sm((d - 88) / 20);
  { const ST = 6, q = (y + 1.5 * n2(x * 2.1, d * 2.1)) / ST, f = q - Math.floor(q), led = (Math.floor(q) + sm((f - 0.7) / 0.3)) * ST; y += (led - y) * sm((d - 86) / 10); }
  if (d > 196) y = y + (26 - y) * sm((d - 196) / 14);                            // the citadel's terrace
  const side = sm((Math.abs(x) - 118) / 50); y += (MOAT + 3 + 2 * n2(x * 0.5, d * 0.5) - y) * side;
  if (d > 300) y += sm((d - 300) / 300) * (140 + 90 * n2(x * 0.2 + 1, d * 0.2));    // the mountains behind
  return y;
}
export const HW = 36, HD = 9; // pads 72 x 18 m, nearly straight ahead so a build fits a projector's view (Rhys, 18 December 2026)
export const PADS = [['shelf', 'Moat shelf', -6, 102], ['gate', 'Gate terrace', 6, 121], ['ward', 'Inner ward', -6, 144], ['keep', 'Keep terrace', 6, 166]]
  .map(([id, name, x, yd], i) => { const d = yd * YD; return { id, name, x, yd, d, hw: HW, hd: HD, y: Math.round(hill(x, d + 4) * 2) / 2, n: i + 1 }; });
export function ground(x, z) {
  const d = -z; if (d < 4) return 0;
  for (const p of PADS) if (Math.abs(x - p.x) <= p.hw && Math.abs(d - p.d) <= p.hd) return p.y;
  if (d < 20) return MOAT * sm((d - 4) / 14);
  return d < 74 ? MOAT + 0.15 * n2(x * 3, d * 3) : hill(x, d);
}
export const bare = ground;
