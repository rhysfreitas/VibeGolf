// The fore half of a great ship, bow up and half buried: round the 6th green on Wrecker's Reach (reach-wreck.js, smaller and
// turned over) and, first, round the 7th green on the first Wrecker's Reach (Rhys,
// 22 December 2026: "half of a ship that is half buried and half sticking up behind the green ... somewhat enclosing the
// back side"). One shape for the ball (tools/wreckersreach/holes.mjs turns `walls()` into blocks) and for the picture
// (links-world.js). Ship's axes: a = metres toward the bow, u = metres to the right looking at the bow, y = metres over
// the sand inside her. Her left side is planked nearly to the break; her right side is down to bare ribs with gaps.
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), sm = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); };
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
export const BOW = { stem: 28, beam: 17.5, break: { '-1': -11, 1: -6 }, step: 1.75, list: 0.13, deck: 10.6, deckFrom: 20.5, bare: [-6, 14] };
export const halfBeam = a => { const t = cl((a + 5) / (BOW.stem + 5), 0, 1); return BOW.beam * Math.pow(Math.max(0, 1 - Math.pow(t, 2.3)), 0.66); };
// a point of her side: flared at the bow, the stem raked forward, the whole of her leaning a little to the right
export const skin = (a, sg, y) => { const s = sm((a - 2) / 26), b = halfBeam(a); return [a + s * s * y * 0.24, sg * (b * (0.95 + 0.05 * sm(y / 6)) + s * y * 0.13 * Math.min(1, b / 5)) + BOW.list * y]; };
export const topAt = (a, sg) => { const s = cl((a + 15) / 43, 0, 1), torn = sm((a - BOW.break[sg]) / (sg < 0 ? 22 : 24)); return (sg < 0 ? 3.2 : 2.6) + (5.6 + 8.6 * Math.pow(s, 2)) * torn + 0.9 * (hash(Math.round(a / BOW.step), sg + 5) - 0.5) * (1 - 0.7 * s); };
export const frames = sg => { const o = []; for (let a = BOW.break[sg]; a < BOW.stem - 0.6; a += BOW.step * (a > 20 ? 0.8 : 1)) o.push(a); return o; };
export const bareAt = (a, sg) => sg > 0 && a < BOW.bare[1];
// metres outside her side (negative inside), from the plan at the sand
const PLAN = (() => { const L = []; for (let a = -16; a <= BOW.stem; a += 0.5) L.push([a, halfBeam(a)]); return L; })();
export function outside(a, u) {
  const v = Math.abs(u); let d = Infinity; for (let i = 0; i < PLAN.length - 1; i++) { const [ax, ay] = PLAN[i], [bx, by] = PLAN[i + 1], dx = bx - ax, dy = by - ay, t = cl(((a - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy), 0, 1); d = Math.min(d, Math.hypot(a - ax - dx * t, v - ay - dy * t)); }
  return a < BOW.stem && v < halfBeam(a) ? -d : d;
}
// sand banked against her outside, highest toward the bow
export const drift = (a, u) => { if (a < -20 || a > 60 || Math.abs(u) > 50) return 0; const d = outside(a, u); if (d <= 0.1) return 0; return (u < 0 ? 4.6 : 3.6) * sm((a + (u < 0 ? 12 : -4)) / 13) * sm((d - 0.1) / 0.9) * (1 - sm((d - 4) / 17)); };
// what the ball hits: blocks { a, u, turn (from her axis), l, w, y0, h, kind }
export function walls() {
  const o = [], block = (p, q, w, y0, y1, kind) => { const da = q[0] - p[0], du = q[1] - p[1], l = Math.hypot(da, du); o.push({ a: (p[0] + q[0]) / 2, u: (p[1] + q[1]) / 2, turn: Math.atan2(du, da), l, w, y0, h: y1 - y0, kind }); };
  for (const sg of [-1, 1]) {
    const F = [...frames(sg), BOW.stem];
    for (let i = 0; i < F.length; i++) {
      const a = F[i], b = F[i + 1];
      if (bareAt(a, sg)) { const h = topAt(a, sg), p = skin(a, sg, h * 0.45); block([p[0] - 0.3, p[1]], [p[0] + 0.3, p[1]], 0.7, -1.2, h, 'rib'); continue; }
      if (b === undefined) continue;
      const h = Math.min(topAt(a, sg), topAt(b, sg));
      for (const [y0, y1] of [[-1.2, Math.min(5, h)], [5, h]]) { if (y1 - y0 < 0.5) continue; const ym = Math.max(0, (y0 + y1) / 2), p = skin(a, sg, ym), q = skin(b, sg, ym), e = 0.15 / Math.max(0.5, Math.hypot(q[0] - p[0], q[1] - p[1])); block([p[0] - (q[0] - p[0]) * e, p[1] - (q[1] - p[1]) * e], [q[0] + (q[0] - p[0]) * e, q[1] + (q[1] - p[1]) * e], 1.1, y0, y1, 'side'); }
    }
  }
  for (let a = BOW.deckFrom; a < 27; a += 2) { const b = halfBeam(a + 1); if (b > 1.5) block([a + 1, -b + 0.6], [a + 1, b - 0.6], 2, BOW.deck - 0.3, BOW.deck + 0.2, 'deck'); }
  return o;
}
