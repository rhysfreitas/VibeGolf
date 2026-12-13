// A juniper's habit, from the tree itself (pure): which of the five trunks, how tall, how the crown sits.
// Shared by the drawing (main.js buildTrees) and the body the ball meets (bodyOf), so they agree.
export const TOPS = [[0.5, 1, 0.12], [0.12, 1, 0.05], [1.05, 1, 0.15], [0, 1, 0], [0.2, 1, -0.2]];   // where each trunk ends, a unit tall
const SHAPE = { juniper: 1.5, pinyon: 1.9, oak: 3 };
export function habit(t) {
  const s = (SHAPE[t.type] || 1.5) * t.s, h1 = (t.r * 7) % 1, h2 = (t.r * 13) % 1, h3 = (t.r * 29) % 1, yaw = t.r * 6.28;
  // tall, the rim classic, low and spreading, or wind-thrown
  const F = h2 < 0.2 ? { v: h3 < 0.7 ? 1 : 4, k: 0.85 + h1 * 0.35, ht: 1.55 + h1 * 0.7, sp: 0.7, up: 1.15, out: 0.2 }
    : h2 < 0.52 ? { v: h3 < 0.55 ? 0 : h3 < 0.8 ? 4 : 1, k: 0.85 + h1 * 0.4, ht: 0.9 + h1 * 0.6, sp: 1, up: 1, out: 0.4 }
    : h2 < 0.85 ? { v: h3 < 0.65 ? 3 : 0, k: 0.75 + h1 * 0.6, ht: 0.32 + h1 * 0.3, sp: 1.45, up: 0.75, out: 0.25 }
    : { v: 2, k: 0.9 + h1 * 0.4, ht: 0.7 + h1 * 0.45, sp: 1.1, up: 0.7, out: 0.95 };
  const S = s * F.k, Ht = S * F.ht, w = S * (F.v === 3 ? 0.75 : 0.5), [ux, , uz] = TOPS[F.v];
  const cx = Math.cos(yaw), cz = -Math.sin(yaw);
  return { F, S, Ht, w, yaw, cx, cz, ox: (ux * Math.cos(yaw) + uz * Math.sin(yaw)) * w, oz: (-ux * Math.sin(yaw) + uz * Math.cos(yaw)) * w };
}
// the body for trees.js: h tall, the canopy from h * low up, cr in radius, moved (ox, oz) off the trunk
export function bodyOf(t) {
  const H = habit(t), { F, S, Ht } = H, top = Ht + S * (0.7 * F.up + 0.3), bot = Math.max(0.15, Ht - S * 0.2);
  return { h: top, low: Math.min(0.9, bot / top), cr: S * (0.5 * F.sp + 0.3), tr: Math.max(0.15, H.w * 0.3), ox: H.ox + H.cx * S * F.out * 0.45, oz: H.oz + H.cz * S * F.out * 0.45 };
}
