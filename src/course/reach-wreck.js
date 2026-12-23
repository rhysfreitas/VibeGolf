// The half-buried wreck round the back of the 6th green, the Slide (Rhys, 22 December 2026: "I think we put her in"): the fore
// half of a ship, bow up. The shape is bow-shape.js at about three quarters, turned over, so her planked side is on the right and
// her bare ribs are on the left, where the slope runs a ball. Her floor stays rough and sand (his pick): a ball hit too long rolls
// in at her open end and has to be pitched back out. She is put into the land as it loads, on top of what bake.py wrote, so a
// bake doesn't lose her. setWreck (pure): blocks and the mast for the ball, sand banked outside her. wreckMesh: the drawing, in
// the ships' own shader. Her shadow on the land is worked out in reach-world.js. Keep her right of the 7th's tee shots.
import * as B from './bow-shape.js';
export const W = { at: [263.5, 1116], dir: [-0.42, -0.9075], s: 0.74, ribsFrom: 1.5, planksFrom: -5, tall: 0.62 };
const A = W.dir, U = [A[1], -A[0]];   // U: to her right looking at the bow (land axes)
// her axes to the land's; bow-shape's left (sg -1, planked) goes on her right
const L = (a, u) => [W.at[0] + W.s * (a * A[0] - u * U[0]), W.at[1] + W.s * (a * A[1] - u * U[1])];
const inv = (x, y) => { const dx = (x - W.at[0]) / W.s, dy = (y - W.at[1]) / W.s; return [dx * A[0] + dy * A[1], -(dx * U[0] + dy * U[1])]; };
const from = sg => (sg < 0 ? W.planksFrom : W.ribsFrom);
let z0 = null;
export const inHer = (x, y) => { const [a, u] = inv(x, y); return a > -4 && a < B.BOW.stem && Math.abs(u) < B.halfBeam(a); };
export function setWreck(C) {   // the sand and the blocks
  z0 = C.hAt(...L(10, 0)); const { X0, Y0, W: w, H, G, kS } = C, mown = q => [2, 3, 7].includes(kS[q]);
  for (let y = 1070; y < 1150; y++) for (let x = 205; x < 295; x++) { const q = (y - Y0) * w + x - X0, [a, u] = inv(x, y); if (mown(q) || u > 0) continue; const d = B.drift(a, u) * 0.55; if (d > 0.02) { let m = 9; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (mown(q + j * w + i)) m = Math.min(m, Math.hypot(i, j)); G[q] += Math.round(d * 100 * Math.min(1, m / 4)); if (d > 0.4) kS[q] = 9; } }
  const T = Math.atan2(A[1], A[0]), out = [];
  for (const b of B.walls()) {
    const sg = b.u < 0 ? -1 : 1, deck = b.kind === 'deck'; if (!deck && b.a < from(sg)) continue;
    const [x, y] = L(b.a, b.u), p = L(b.a + Math.cos(b.turn), b.u + Math.sin(b.turn)), t = Math.atan2(p[1] - y, p[0] - x);
    out.push([x, y, b.l * W.s, Math.max(0.6, b.w * W.s), t, z0 + (b.y0 + b.h) * W.tall, z0 + b.y0 * W.tall]);
  }
  C.M.boxes.push(...out); const m = L(21.5, 0.5), m2 = L(19, -1.5); C.M.caps.push([m[0], m[1], z0 - 1, m2[0], m2[1], z0 + 17, 0.32]); C.wreck = { boxes: out, z0, mast: [m, m2] };
  // no dune grass through her planks or standing on her floor
  const P = C.props.tuft, keep = []; for (let i = 0; i < P.length; i += 8) { const [a, u] = inv(P[i], P[i + 1]); if (a > -8 && a < 31 && Math.abs(u) < 20 && B.outside(a, u) < 1.2) continue; for (let k = 0; k < 8; k++) keep.push(P[i + k]); } C.props.tuft = new Float32Array(keep);
}
export function wreckMesh(C, lit) {   // position, normal, colour+kind, light: the ships' own shader
  const P = [], N = [], K = [], Q = [], I = [], sh = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const pt = (a, sg, y, inn = 0) => { const [x, u] = B.skin(a, sg, y), b = B.halfBeam(a); return [...L(x - (a > 22 ? inn * 0.8 : 0), u - sg * Math.min(inn, b * 0.8)), z0 + y * W.tall]; }, at = (a, u, y) => [...L(a, u), z0 + y * W.tall];
  const quad = (a, b, c, d, col) => { const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1, m = n.map(v => v / l), o = P.length / 3; for (const p of [a, b, c, d]) { P.push(...p); N.push(...m); K.push(...col, 4 / 255); Q.push(...lit(p, m)); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const bar = (p, q, w, col) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1, t = d.map(v => v / l), a = Math.abs(t[2]) > 0.8 ? [A[0], A[1], 0] : [0, 0, 1]; let s = [t[1] * a[2] - t[2] * a[1], t[2] * a[0] - t[0] * a[2], t[0] * a[1] - t[1] * a[0]]; const sl = Math.hypot(...s); s = s.map(v => v / sl * w / 2); const r = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]], c = (o, i, j) => o.map((v, k) => v + s[k] * i + r[k] * j), S = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i < 4; i++) { const u = S[i], v = S[(i + 1) % 4]; quad(c(p, ...u), c(p, ...v), c(q, ...v), c(q, ...u), col); } quad(...S.map(u => c(q, ...u)), col); };
  const grey = [0.36, 0.315, 0.26], dark = grey.map(v => v * 0.66), rope = [0.16, 0.14, 0.12], stem = B.BOW.stem;
  for (const sg of [-1, 1]) {
    const S = []; for (let a = from(sg); a < stem; a += a > 20 ? 0.7 : 0.9) S.push(a); S.push(stem);
    for (let j = 0; j < 40; j++) { const y0 = -1.4 + j * 0.58, y1 = y0 + 0.545; let id = 0, left = sh(j, sg) * 6;
      for (let i = 0; i < S.length - 1; i++) { const a0 = S[i], a1 = S[i + 1], am = (a0 + a1) / 2, top = Math.min(B.topAt(a0, sg), B.topAt(a1, sg)) - 0.3; left -= a1 - a0; if (left < 0) { id++; left = 5 + 3 * sh(j * 7 + id, sg); }
        const gone = B.bareAt(am, sg) ? !(am > 9 && sh(id, j * 3) < 0.25) : sh(id * 1.3 + 2, j * 2.1 + sg) < (y1 > top - 1.6 ? 0.42 : am < from(sg) + 6 ? 0.3 : 0.05); if (y1 > top || gone) continue;
        const k = 0.75 + 0.45 * sh(id + 20 * (sg + 1), j), col = grey.map(v => v * k), w = (sh(id, j + 40) - 0.5) * 0.09; quad(pt(a0, sg, y0, w), pt(a1, sg, y0, w), pt(a1, sg, y1, w), pt(a0, sg, y1, w), col); quad(pt(a0, sg, y0, w + 0.25), pt(a0, sg, y1, w + 0.25), pt(a1, sg, y1, w + 0.25), pt(a1, sg, y0, w + 0.25), col); } }
    for (const a of B.frames(sg)) { if (a < from(sg)) continue; const top = B.topAt(a, sg) + (B.bareAt(a, sg) ? 0 : 0.5 + 1.5 * sh(a, 3)); for (let i = 0; i < 7; i++) bar(pt(a, sg, -1.4 + (top + 1.4) * i / 7, 0.5), pt(a, sg, -1.4 + (top + 1.4) * (i + 1) / 7, 0.5), 0.36 * (1 - i * 0.05), dark.map(v => v * (0.85 + 0.5 * sh(a, sg)))); }
    for (const y of [3.1, 6.6, 9.4, 12.6]) { let p = null; for (const a of S) { const ok = !B.bareAt(a, sg) && a > from(sg) + 4 && B.topAt(a, sg) > y + 0.7, q = ok ? pt(a, sg, y, -0.12) : null; if (p && q) bar(p, q, 0.26, dark); p = q; } }
  }
  for (let a = 18; a < 27; a += 1.75) bar(pt(a, -1, B.BOW.deck - 0.35, 0.3), pt(a, 1, B.BOW.deck - 0.35, 0.3), 0.3, dark);
  for (let u = -13; u < 13; u += 0.6) { const a0 = B.BOW.deckFrom - 1.6 + 2.6 * sh(u, 1); let a1 = a0; while (a1 < 27 && B.halfBeam(a1) > Math.abs(u) + 0.5) a1 += 0.3; if (a1 - a0 < 0.8) continue; const V = u + B.BOW.list * B.BOW.deck, k = 0.7 + 0.35 * sh(u, 2); quad(at(a0, V, B.BOW.deck), at(a0, V + 0.56, B.BOW.deck), at(a1, V + 0.56, B.BOW.deck), at(a1, V, B.BOW.deck), grey.map(v => v * k)); }
  { let p = null; for (let i = 0; i <= 8; i++) { const y = -1.4 + 19.6 * i / 8, q = at(B.skin(stem, 1, y)[0] + 0.25, B.BOW.list * y, y); if (p) bar(p, q, 0.6, dark); p = q; } }
  bar(at(21, 1.5, 13.4), at(33, 2.2, 19.5), 0.55, grey); bar(at(33, 2.2, 19.5), at(43, 2.8, 25), 0.4, grey);
  const [m, m2] = C.wreck.mast, M = t => [m[0] + (m2[0] - m[0]) * t, m[1] + (m2[1] - m[1]) * t, z0 - 1 + 18 * t]; bar(M(0), M(0.6), 0.62, grey); bar(M(0.6), M(1), 0.44, grey); { const y = M(0.72), p = y.map((v, k) => v + U[k] * 4.6 || v), q = y.map((v, k) => v - U[k] * 4 || v); p[2] = y[2] + 1.1; q[2] = y[2] - 1.1; bar(p, q, 0.24, grey); for (const e of [pt(14, -1, 9, 0), pt(20, -1, 11, 0), pt(16, 1, 9, 0), pt(21, 1, 11, 0)]) bar(e, M(0.8), 0.06, rope); }
  return { P, N, K, Q, I };
}
