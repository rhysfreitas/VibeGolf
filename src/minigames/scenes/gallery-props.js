// The Shooting Gallery's targets as chunky 3D props and critters (art pass 1, 12 December 2026; Rhys: "I like the
// chunky 3d object method but we should make it clear that there is a target associated with it"). Global THREE.
//
// A prop is built from a few primitives in a unit box that is then scaled to its target's plate: x across (-0.5 left
// to 0.5 right, as seen from the tee), y up (-0.5 its foot to 0.5 its top), z toward the tee (0 is the plate, the
// prop sits behind it, back to about -0.6). A part is [shape, colour, x, y, z, sx, sy, sz, rx, ry, rz]:
//   b box · c cylinder (axis y) · u cylinder wider at the top · d wider at the bottom · s ball · k cone · t ring (in x-y)
// A negative colour glows (flames, lit glass). A prop may have movers: { p: pivot, ax: axis, k: how far, parts }, the
// part that plays the target's gag (a lid that flips, a door that swings, a wheel that spins, a critter that pops up).
// propFor(name) gives { parts, movers } for a target's name; buildProp(def) makes the meshes.

const W = 0x9a7450, DK = 0x5e4734, PL = 0xb8905f, TIN = 0x8d8a84, RUST = 0x8a4a34, IRON = 0x4a4541, RED = 0xb23a2e, CREAM = 0xe8dcc0,
  GRN = 0x5f8f4e, STONE = 0xa39a8c, ROPE = 0xc9b58a, GOLD = 0xd8b04a, BLK = 0x25221f, WHT = 0xf2efe6, BLUE = 0x4d79a8, HAY = 0xd8c070,
  FLAME = -0xffa23a, LIT = -0xffd27a;
const b = (c, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => ['b', c, x, y, z, sx, sy, sz, rx, ry, rz];
const c = (c0, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => ['c', c0, x, y, z, sx, sy, sz, rx, ry, rz];
const u = (c0, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => ['u', c0, x, y, z, sx, sy, sz, rx, ry, rz];
const d = (c0, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => ['d', c0, x, y, z, sx, sy, sz, rx, ry, rz];
const s = (c0, x, y, z, sx, sy = sx, sz = sx) => ['s', c0, x, y, z, sx, sy, sz, 0, 0, 0];
const k = (c0, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => ['k', c0, x, y, z, sx, sy, sz, rx, ry, rz];
const t = (c0, x, y, z, sx, sy, sz = 0.3, rx = 0, ry = 0, rz = 0) => ['t', c0, x, y, z, sx, sy, sz, rx, ry, rz];
const H = Math.PI / 2, Z = -0.28;
const eyes = (x, y, dx = 0.07, z = -0.06, r = 0.05) => [s(WHT, x - dx, y, z, r), s(WHT, x + dx, y, z, r), s(BLK, x - dx, y, z + 0.03, r * 0.5), s(BLK, x + dx, y, z + 0.03, r * 0.5)];

/* ---------- archetypes ---------- */
// a four-legged animal seen from the side, head to the right
const quad = (o = {}) => {
  const C = o.c || W, L = o.leg || C, HC = o.hc || C, p = [
    s(C, -0.04, -0.02, Z, 0.62, 0.36, 0.55), s(HC, 0.3, 0.2, Z, 0.26, 0.26, 0.42), s(o.nose || HC, 0.42, 0.14, Z, 0.16, 0.14, 0.3),
    ...[-0.24, -0.1, 0.1, 0.22].map((x, i) => c(L, x, -0.34, Z + (i % 2 ? 0.14 : -0.14), 0.09, 0.32, 0.12)),
    s(BLK, 0.36, 0.24, -0.08, 0.035), s(o.tail || C, -0.36, 0.04, Z, 0.1, 0.1, 0.16),
  ];
  if (o.ears !== 0) p.push(k(HC, 0.24, 0.36, Z + 0.1, 0.07, 0.12, 0.1), k(HC, 0.24, 0.36, Z - 0.1, 0.07, 0.12, 0.1));
  if (o.droop) p.push(s(o.droop, 0.25, 0.14, -0.1, 0.08, 0.2, 0.08));
  if (o.antler) p.push(c(o.antler, 0.26, 0.44, Z + 0.12, 0.03, 0.26, 0.04, 0, 0, 0.3), c(o.antler, 0.26, 0.44, Z - 0.12, 0.03, 0.26, 0.04, 0, 0, -0.5), b(o.antler, 0.3, 0.5, Z, 0.3, 0.04, 0.5));
  if (o.horn) p.push(t(o.horn, 0.22, 0.3, -0.08, 0.2, 0.2, 0.5), t(o.horn, 0.22, 0.3, -0.48, 0.2, 0.2, 0.5));
  if (o.long) p.push(c(o.long, 0.3, 0.33, Z, 0.035, 0.8, 0.05, H, 0, 0), k(o.long, 0.3, 0.36, 0.1, 0.05, 0.1, 0.05), k(o.long, 0.3, 0.36, -0.66, 0.05, 0.1, 0.05));
  if (o.spike) p.push(k(o.spike, 0.26, 0.4, Z + 0.1, 0.04, 0.16, 0.05), k(o.spike, 0.26, 0.4, Z - 0.1, 0.04, 0.16, 0.05));
  if (o.beard) p.push(k(o.beard, 0.4, 0.02, Z, 0.06, 0.12, 0.08, Math.PI));
  if (o.pack) p.push(b(o.pack, -0.06, 0.2, Z, 0.3, 0.16, 0.7), b(DK, -0.06, 0.1, Z, 0.06, 0.3, 0.72));
  if (o.mask) p.push(b(o.mask, 0.34, 0.24, -0.09, 0.2, 0.06, 0.06));
  return p;
};
// a bird seen from the front (or perched), beak to the right
const bird = (o = {}) => {
  const C = o.c || BLK, HC = o.hc || C;
  return [s(C, 0, -0.08, Z, 0.42, 0.54, 0.5), s(HC, 0.02, 0.26, Z, 0.3, 0.28, 0.4), k(o.beak || GOLD, 0.2, 0.24, Z, 0.1, 0.16, 0.14, 0, 0, -H),
    s(o.wing || C, -0.18, -0.08, Z, 0.16, 0.42, 0.4), s(o.wing || C, 0.18, -0.08, Z, 0.16, 0.42, 0.4), ...eyes(0.04, 0.3, 0.08, -0.1, 0.06),
    k(o.tailc || C, -0.06, -0.4, Z - 0.1, 0.16, 0.2, 0.1, Math.PI), ...(o.comb ? [s(o.comb, 0.02, 0.42, Z, 0.08, 0.1, 0.2), s(o.comb, 0.12, 0.14, Z, 0.06, 0.1, 0.1)] : [])];
};
const barrel = (C = W, y = 0) => [c(C, 0, y, Z, 0.6, 0.86, 0.66), s(C, 0, y, Z, 0.68, 0.6, 0.74), ...[-0.28, 0, 0.28].map(dy => c(IRON, 0, y + dy, Z, 0.66, 0.05, 0.72))];
const bucket = (C = TIN, y = -0.1) => [u(C, 0, y, Z, 0.5, 0.5, 0.56), c(IRON, 0, y + 0.22, Z, 0.52, 0.04, 0.58), t(IRON, 0, y + 0.3, Z, 0.5, 0.5, 0.2)];
const bell = (C = GOLD) => [d(C, 0, -0.06, Z, 0.56, 0.5, 0.62), s(C, 0, 0.18, Z, 0.4, 0.3, 0.44), c(C, 0, -0.3, Z, 0.66, 0.06, 0.72), s(IRON, 0, -0.38, Z, 0.12)];
const lantern = () => [c(IRON, 0, -0.38, Z, 0.4, 0.1, 0.44), c(LIT, 0, -0.08, Z, 0.32, 0.5, 0.36), k(IRON, 0, 0.26, Z, 0.44, 0.2, 0.48), t(IRON, 0, 0.36, Z, 0.34, 0.3, 0.2),
  ...[-0.15, 0.15].map(x => b(IRON, x, -0.08, Z + 0.16, 0.03, 0.5, 0.03))];
const crate = (C = PL, y = 0, hh = 0.6) => [b(C, 0, y, Z, 0.8, hh, 0.6), b(DK, 0, y + hh * 0.3, Z + 0.3, 0.82, 0.07, 0.04), b(DK, 0, y - hh * 0.3, Z + 0.3, 0.82, 0.07, 0.04), b(DK, -0.36, y, Z + 0.3, 0.07, hh, 0.04), b(DK, 0.36, y, Z + 0.3, 0.07, hh, 0.04)];
const frame = (C = DK) => [b(C, -0.44, 0, Z, 0.1, 1, 0.14), b(C, 0.44, 0, Z, 0.1, 1, 0.14), b(C, 0, 0.45, Z, 0.98, 0.1, 0.14)];
const spokes = (C, n, r = 0.44) => Array.from({ length: n }, (_, i) => b(C, 0, 0, 0, r * 2, 0.045, 0.1, 0, 0, i * Math.PI / n));
const wheelM = (C, n, x = 0, y = 0, z = Z, r = 0.44) => ({ p: [x, y, z], ax: 'z', k: 1, parts: [t(C, 0, 0, 0, r * 2.2, r * 2.2, 0.35), c(C, 0, 0, 0, 0.14, 0.16, 0.14, H), ...spokes(C, n, r)] });
const doorM = (C, x = -0.38, w = 0.76, hh = 0.86, y = -0.05, sign = 1) => ({ p: [x, y, Z + 0.06], ax: 'y', k: 1.25 * sign, parts: [b(C, sign * w / 2, 0, 0, w, hh, 0.06), b(DK, sign * w / 2, hh * 0.2, 0.04, w * 0.9, 0.05, 0.03), b(DK, sign * w / 2, -hh * 0.2, 0.04, w * 0.9, 0.05, 0.03), s(GOLD, sign * w * 0.86, 0, 0.06, 0.05)] });
const cart = () => [u(0x6e6258, 0, 0.02, Z, 0.78, 0.46, 0.7), b(IRON, 0, -0.26, Z, 0.84, 0.08, 0.76), ...[-0.26, 0.26].map(x => t(IRON, x, -0.38, Z + 0.34, 0.24, 0.24, 0.5)), s(GOLD, -0.12, 0.3, Z, 0.34, 0.2, 0.4), s(0xb8963e, 0.14, 0.28, Z, 0.3, 0.18, 0.4)];
const wagonBed = (C = W) => [b(C, 0, -0.14, Z, 0.84, 0.2, 0.6), ...[-0.28, 0.28].map(x => t(DK, x, -0.32, Z + 0.32, 0.34, 0.34, 0.4)), ...[-0.28, 0.28].map(x => c(DK, x, -0.32, Z + 0.32, 0.06, 0.1, 0.06, H))];
const shed = (C, RC) => [b(C, 0, -0.1, Z, 0.8, 0.78, 0.7), b(RC, -0.22, 0.36, Z, 0.56, 0.08, 0.86, 0, 0, 0.45), b(RC, 0.22, 0.36, Z, 0.56, 0.08, 0.86, 0, 0, -0.45)];
const windowP = () => ({ parts: [b(DK, 0, 0, Z, 0.7, 0.9, 0.1), b(LIT, 0, 0, Z + 0.04, 0.56, 0.76, 0.06), b(DK, 0, 0, Z + 0.08, 0.04, 0.76, 0.04), b(DK, 0, 0, Z + 0.08, 0.56, 0.04, 0.04), b(PL, 0, -0.47, Z + 0.06, 0.8, 0.06, 0.2)],
  movers: [{ p: [-0.35, 0, Z + 0.1], ax: 'y', k: -1.3, parts: [b(GRN, -0.1, 0, 0, 0.2, 0.86, 0.05)] }, { p: [0.35, 0, Z + 0.1], ax: 'y', k: 1.3, parts: [b(GRN, 0.1, 0, 0, 0.2, 0.86, 0.05)] }] });
const P = (parts, ...movers) => ({ parts, movers });
const pop = (parts, kk = 0.45) => ({ p: [0, 0, 0], ax: 'up', k: kk, parts });

/* ---------- every target, by name ---------- */
const DEFS = {
  /* ----- the Backwoods camp ----- */
  'Bullfrog': () => P([s(0x8a7a5e, 0, -0.42, Z, 0.9, 0.14, 0.8)], pop([s(GRN, 0, -0.14, Z, 0.7, 0.46, 0.6), s(0x9cc27a, 0, -0.24, Z + 0.1, 0.5, 0.26, 0.5), s(GRN, -0.2, 0.14, Z, 0.2), s(GRN, 0.2, 0.14, Z, 0.2), ...eyes(0, 0.16, 0.2, -0.12, 0.07), s(GRN, -0.36, -0.3, Z, 0.24, 0.16, 0.5), s(GRN, 0.36, -0.3, Z, 0.24, 0.16, 0.5)], 0.6)),
  'Tackle box': () => P([b(GRN, 0, -0.16, Z, 0.84, 0.46, 0.56), b(TIN, 0, -0.16, Z + 0.29, 0.14, 0.12, 0.04)], { p: [0, 0.07, Z - 0.28], ax: 'x', k: -1.3, parts: [b(0x4f7a40, 0, 0.07, 0.28, 0.86, 0.14, 0.58), t(IRON, 0, 0.18, 0.28, 0.3, 0.16, 0.2)] }),
  'Turtle on a log': () => P([c(W, 0, -0.3, Z, 0.3, 0.96, 0.4, 0, 0, H), c(0xd9c29a, -0.48, -0.3, Z, 0.26, 0.02, 0.36, 0, 0, H)], pop([s(0x5d7a45, 0, -0.02, Z, 0.56, 0.36, 0.6), s(0x7d9a5a, 0.34, -0.04, Z, 0.18, 0.16, 0.2), s(BLK, 0.4, 0, -0.14, 0.03), s(0x7d9a5a, -0.2, -0.14, Z + 0.2, 0.12, 0.1, 0.12), s(0x7d9a5a, 0.18, -0.14, Z + 0.2, 0.12, 0.1, 0.12)], 0.18)),
  'Lantern': () => P(lantern()),
  'Hound dog': () => P([], pop(quad({ c: 0xa8703c, hc: 0x8c5a30, droop: 0x6e4526, nose: 0x8c5a30, ears: 0 }), 0.3)),
  'Barn owl': () => P([c(W, 0, -0.46, Z, 0.9, 0.08, 0.2, 0, 0, H)], { p: [0, 0, Z], ax: 'y', k: 1, parts: bird({ c: 0xc9a56a, hc: CREAM, wing: 0xa8854f, beak: GOLD }).map(q => (q[4] -= Z, q)) }),
  'Woodpecker': () => P([c(W, -0.26, 0, Z, 0.3, 1, 0.4)], { p: [-0.08, -0.1, Z], ax: 'z', k: 0.5, parts: [s(BLK, 0.14, 0, 0, 0.26, 0.46, 0.3), s(RED, 0.14, 0.28, 0, 0.2), k(TIN, -0.02, 0.28, 0, 0.06, 0.2, 0.08, 0, 0, H), s(WHT, 0.14, 0.02, 0.1, 0.12, 0.3, 0.1), s(WHT, 0.2, 0.3, 0.08, 0.04)] }),
  'Raccoon': () => P([], pop([...quad({ c: 0x8a8a86, hc: 0xb4b4ae, mask: BLK, tail: 0x8a8a86 }), s(BLK, -0.42, 0.1, Z, 0.08), s(0x8a8a86, -0.47, 0.16, Z, 0.07)], 0.35)),
  'Eagle’s nest': () => P([t(W, 0, -0.26, Z, 0.9, 0.36, 0.9, H), s(0x7a5a3a, 0, -0.3, Z, 0.74, 0.2, 0.7)], pop([s(0x4a3626, 0, -0.02, Z, 0.36, 0.44, 0.4), s(WHT, 0.04, 0.28, Z, 0.26), k(GOLD, 0.2, 0.26, Z, 0.1, 0.18, 0.12, 0, 0, -H), ...eyes(0.06, 0.32, 0.07, -0.14, 0.05)], 0.3)),
  'Mailbox': () => P([b(DK, 0, -0.26, Z, 0.1, 0.5, 0.1), c(TIN, 0, 0.14, Z, 0.4, 0.7, 0.44, 0, 0, H), b(TIN, 0, 0.04, Z, 0.7, 0.2, 0.44)], { p: [0.2, 0.1, Z + 0.24], ax: 'z', k: 1.5, parts: [b(RED, 0.1, 0, 0, 0.24, 0.07, 0.03), b(RED, 0.2, 0.06, 0, 0.08, 0.14, 0.03)] }),
  'Chopping block': () => P([c(W, 0, -0.26, Z, 0.6, 0.46, 0.66), c(0xd9c29a, 0, -0.02, Z, 0.56, 0.02, 0.62)], { p: [0.02, 0, Z], ax: 'z', k: 0.7, parts: [b(DK, -0.16, 0.22, 0, 0.06, 0.6, 0.06, 0, 0, 0.6), b(TIN, 0.04, 0.06, 0, 0.22, 0.16, 0.05, 0, 0, 0.6)] }),
  'Woodpile': () => P([...[[-0.3, -0.36], [0, -0.36], [0.3, -0.36], [-0.15, -0.1], [0.15, -0.1], [0, 0.16]].flatMap(([x, y]) => [c(W, x, y, Z, 0.28, 0.7, 0.28, H), c(0xd9c29a, x, y, Z + 0.36, 0.24, 0.02, 0.24, H)])]),
  'Rocking chair': () => P([], { p: [0, -0.44, Z], ax: 'z', k: 0.3, parts: [b(W, 0, 0.2, 0, 0.5, 0.06, 0.5), b(W, -0.22, 0.52, 0, 0.06, 0.66, 0.5), ...[-0.1, 0.02, 0.14].map(x => b(PL, -0.2, 0.56, x - 0.02, 0.04, 0.5, 0.06)), b(W, 0.2, 0.1, 0, 0.05, 0.24, 0.5), b(W, -0.2, 0.1, 0, 0.05, 0.24, 0.5), t(DK, 0, 0.18, 0.22, 0.8, 0.4, 0.2), t(DK, 0, 0.18, -0.22, 0.8, 0.4, 0.2), b(W, 0, 0.36, 0.24, 0.5, 0.05, 0.05), b(W, 0, 0.36, -0.24, 0.5, 0.05, 0.05)] }),
  'Screen door': () => P([...frame(), b(LIT, 0, -0.05, Z - 0.04, 0.76, 0.86, 0.02)], doorM(0x6f8f6a)),
  'Cider jug': () => P([], pop([s(0xb9895a, 0, -0.14, Z, 0.6, 0.6, 0.6), c(0xb9895a, 0, 0.22, Z, 0.2, 0.26, 0.22), c(W, 0, 0.4, Z, 0.14, 0.1, 0.16), t(0xb9895a, 0.2, 0.16, Z, 0.2, 0.2, 0.3), b(CREAM, 0, -0.14, Z + 0.3, 0.3, 0.2, 0.02)], 0.25)),
  'Left window': windowP, 'Right window': windowP,
  'Dinner triangle': () => P([b(DK, 0, 0.46, Z, 0.5, 0.06, 0.1)], { p: [0, 0.44, Z], ax: 'z', k: 0.5, parts: [c(ROPE, 0, -0.1, 0, 0.02, 0.2, 0.02), c(TIN, -0.2, -0.5, 0, 0.05, 0.62, 0.06, 0, 0, -0.52), c(TIN, 0.2, -0.5, 0, 0.05, 0.62, 0.06, 0, 0, 0.52), c(TIN, 0, -0.78, 0, 0.05, 0.72, 0.06, 0, 0, H)] }),
  'Chimney': () => P([b(STONE, 0, -0.1, Z, 0.56, 0.8, 0.56), b(0x8a8276, 0, 0.32, Z, 0.68, 0.1, 0.68), b(BLK, 0, 0.38, Z, 0.4, 0.04, 0.4), ...[[-0.14, -0.3], [0.12, -0.12], [-0.08, 0.1]].map(([x, y]) => b(0x8f8678, x, y, Z + 0.29, 0.24, 0.12, 0.02))]),
  'Weathervane': () => P([c(IRON, 0, -0.26, Z, 0.04, 0.5, 0.05), b(IRON, 0, -0.1, Z, 0.5, 0.03, 0.03), b(IRON, 0, -0.1, Z, 0.03, 0.03, 0.5)], { p: [0, 0.08, Z], ax: 'y', k: 1, parts: [b(GOLD, 0, 0, 0, 0.8, 0.04, 0.04), k(GOLD, 0.44, 0, 0, 0.12, 0.16, 0.08, 0, 0, -H), b(GOLD, -0.36, 0, 0, 0.14, 0.16, 0.03), ...bird({ c: GOLD, beak: GOLD, comb: RED }).map(q => [q[0], q[1], q[2] * 0.5, q[3] * 0.5 + 0.2, (q[4] - Z) * 0.5, q[5] * 0.5, q[6] * 0.5, q[7] * 0.5, q[8], q[9], q[10]])] }),
  'Fishing bobber': () => P([s(BLUE, 0, -0.44, Z, 0.9, 0.08, 0.8)], pop([s(RED, 0, 0, Z, 0.5, 0.3, 0.5), s(WHT, 0, -0.14, Z, 0.5, 0.3, 0.5), c(GOLD, 0, 0.3, Z, 0.05, 0.3, 0.05)], 0.3)),
  'Canoe': () => P([], { p: [0, -0.3, Z], ax: 'z', k: 0.25, parts: [s(0x9c3f2e, 0, 0.1, 0, 0.98, 0.3, 0.5), b(0x6e2a20, 0, 0.2, 0, 0.8, 0.05, 0.4), b(W, -0.14, 0.24, 0, 0.05, 0.05, 0.44), b(W, 0.16, 0.24, 0, 0.05, 0.05, 0.44), b(PL, 0.1, 0.42, 0.1, 0.05, 0.6, 0.04, 0, 0, 0.9), s(PL, 0.34, 0.6, 0.1, 0.14, 0.1, 0.04)] }),
  'Tent': () => P([k(0xc9b58a, 0, 0, Z, 0.98, 0.9, 0.9), k(0x3a3026, 0, -0.14, Z + 0.3, 0.3, 0.6, 0.3), c(DK, 0, 0.44, Z, 0.03, 0.14, 0.03)]),
  'Campfire': () => P([c(W, -0.1, -0.4, Z, 0.14, 0.7, 0.16, 0, 0.5, H), c(W, 0.1, -0.4, Z, 0.14, 0.7, 0.16, 0, -0.5, H), ...[0, 1, 2, 3, 4, 5].map(i => s(STONE, Math.cos(i) * 0.4, -0.44, Z + Math.sin(i) * 0.3, 0.14))], pop([k(FLAME, 0, 0, Z, 0.4, 0.8, 0.4), k(-0xffd24a, 0.02, -0.12, Z + 0.06, 0.22, 0.5, 0.22), k(FLAME, -0.16, -0.16, Z, 0.2, 0.44, 0.2), k(FLAME, 0.18, -0.2, Z, 0.18, 0.36, 0.2)], 0.2)),
  'Coffee pot': () => P([d(0x3f5f8a, 0, -0.1, Z, 0.5, 0.64, 0.5), k(0x3f5f8a, 0, 0.3, Z, 0.44, 0.18, 0.44), s(BLK, 0, 0.42, Z, 0.08), c(0x3f5f8a, 0.3, 0.02, Z, 0.08, 0.36, 0.08, 0, 0, -0.7), t(BLK, -0.28, 0, Z, 0.26, 0.4, 0.2)]),
  'Washtub': () => P([u(TIN, 0, -0.2, Z, 0.9, 0.44, 0.8), c(IRON, 0, 0.01, Z, 0.92, 0.04, 0.82)], pop([s(WHT, -0.2, 0.02, Z, 0.26), s(WHT, 0.06, 0.08, Z, 0.32), s(WHT, 0.26, 0.02, Z, 0.22), s(0xdfeaf2, -0.04, 0.2, Z, 0.18)], 0.2)),
  'Long johns': () => P([b(ROPE, 0, 0.44, Z, 1, 0.02, 0.02)], { p: [0, 0.44, Z], ax: 'x', k: 1, parts: [b(RED, 0, -0.28, 0, 0.4, 0.44, 0.06), b(RED, -0.12, -0.66, 0, 0.14, 0.4, 0.06), b(RED, 0.12, -0.66, 0, 0.14, 0.4, 0.06), b(RED, -0.3, -0.18, 0, 0.26, 0.12, 0.06, 0, 0, 0.5), b(RED, 0.3, -0.18, 0, 0.26, 0.12, 0.06, 0, 0, -0.5), ...[-0.1, 0, 0.1].map(y => s(WHT, 0, -0.2 + y, 0.04, 0.035))] }),
  'Scarecrow': () => P([c(DK, 0, -0.2, Z, 0.05, 0.6, 0.06)], { p: [0, 0.1, Z], ax: 'y', k: 1, parts: [b(DK, 0, 0.06, 0, 0.9, 0.05, 0.05), b(0x5a76a8, 0, -0.06, 0, 0.34, 0.36, 0.2), b(0x5a76a8, -0.3, 0.06, 0, 0.3, 0.12, 0.14), b(0x5a76a8, 0.3, 0.06, 0, 0.3, 0.12, 0.14), s(HAY, 0, 0.22, 0, 0.22), k(W, 0, 0.36, 0, 0.3, 0.16, 0.36), c(W, 0, 0.3, 0, 0.44, 0.02, 0.5), s(HAY, -0.46, 0.06, 0, 0.08), s(HAY, 0.46, 0.06, 0, 0.08), s(BLK, -0.05, 0.24, 0.1, 0.025), s(BLK, 0.05, 0.24, 0.1, 0.025)] }),
  'Beaver dam': () => P([...[0, 1, 2, 3, 4, 5, 6, 7].map(i => c(i % 2 ? W : 0x7a5a3a, -0.36 + i * 0.1, -0.3 + (i % 3) * 0.06, Z + (i % 2) * 0.1, 0.07, 0.7 - (i % 3) * 0.1, 0.09, 0.3, 0, H + (i - 3.5) * 0.12)), s(BLUE, 0, -0.46, Z - 0.2, 1, 0.06, 0.5)], pop([s(0x7a4f2e, 0, 0.02, Z, 0.34, 0.3, 0.4), s(0x7a4f2e, 0.14, 0.14, Z, 0.2), s(WHT, 0.22, 0.08, Z + 0.06, 0.05, 0.08, 0.04), s(BLK, 0.18, 0.18, -0.12, 0.03), s(0x3f2a1c, -0.22, -0.06, Z, 0.24, 0.08, 0.3)], 0.25)),
  'Moose': () => P([], pop(quad({ c: 0x5a4030, hc: 0x4a3426, nose: 0x6e5240, antler: 0xd8c8a0, beard: 0x4a3426, leg: 0x4a3426 }), 0.12)),
  'Lookout bell': () => P([b(DK, 0, 0.44, Z, 0.9, 0.08, 0.14)], { p: [0, 0.4, Z], ax: 'z', k: 0.6, parts: bell().map(q => (q[3] -= 0.36, q[4] -= Z, q)) }),
  'Old pickup': () => P([], { p: [0, -0.4, Z], ax: 'z', k: 0.12, parts: [b(0x7d4a3a, 0, 0.2, 0, 0.96, 0.24, 0.6), b(0x7d4a3a, 0.14, 0.44, 0, 0.36, 0.26, 0.56), b(0xbfd6e0, 0.14, 0.46, 0.29, 0.26, 0.16, 0.02), b(0x6a3d30, -0.3, 0.36, 0, 0.36, 0.1, 0.6), ...[-0.3, 0.3].map(x => t(BLK, x, 0.06, 0.3, 0.26, 0.3, 0.5)), ...[-0.3, 0.3].map(x => s(TIN, x, 0.06, 0.32, 0.1)), s(LIT, 0.48, 0.22, 0.2, 0.07), b(TIN, 0.49, 0.12, 0, 0.03, 0.06, 0.62)] }),
  'Smokehouse': () => P([...shed(0x8a6a4a, 0x5e4a3a), c(STONE, 0.24, 0.5, Z, 0.12, 0.2, 0.14)], doorM(DK, -0.24, 0.48, 0.6, -0.18)),
  'Beehive': () => P([b(W, 0, -0.44, Z, 0.7, 0.08, 0.6), ...[0, 1, 2, 3, 4].map(i => s(GOLD, 0, -0.3 + i * 0.15, Z, 0.7 - i * 0.1 - (i === 0 ? 0.06 : 0), 0.2, 0.62 - i * 0.08)), s(BLK, 0, -0.26, Z + 0.3, 0.1, 0.08, 0.04), ...[[-0.3, 0.2], [0.34, 0.3], [0.2, -0.1], [-0.36, -0.2]].map(([x, y]) => s(BLK, x, y, Z + 0.3, 0.04))]),
  'Outhouse': () => P([b(0x8a6a4a, 0, -0.04, Z, 0.6, 0.9, 0.6), b(0x5e4a3a, 0, 0.44, Z, 0.74, 0.07, 0.74, 0, 0, 0.14)], { p: [-0.24, -0.06, Z + 0.3], ax: 'y', k: 1.25, parts: [b(W, 0.24, 0, 0, 0.48, 0.78, 0.05), s(BLK, 0.24, 0.22, 0.03, 0.14, 0.14, 0.03), s(W, 0.29, 0.24, 0.035, 0.12, 0.12, 0.03)] }),
  'Mountain goat': () => P([], pop(quad({ c: WHT, hc: WHT, spike: 0x3a3632, beard: WHT, nose: 0xe0dcd0 }), 0.3)),
  'Black bear': () => P([], pop([s(BLK, 0, -0.12, Z, 0.56, 0.7, 0.56), s(BLK, 0, 0.3, Z, 0.36, 0.32, 0.4), s(0x6e5240, 0, 0.24, Z + 0.18, 0.16, 0.12, 0.14), s(BLK, -0.14, 0.44, Z, 0.12), s(BLK, 0.14, 0.44, Z, 0.12), ...eyes(0, 0.34, 0.08, -0.1, 0.04), s(BLK, -0.3, 0.06, Z + 0.1, 0.16, 0.36, 0.2), s(BLK, 0.3, 0.06, Z + 0.1, 0.16, 0.36, 0.2), s(BLK, -0.16, -0.42, Z + 0.1, 0.2, 0.14, 0.3), s(BLK, 0.16, -0.42, Z + 0.1, 0.2, 0.14, 0.3)], 0.2)),
  'Treehouse': () => P([c(W, 0, -0.3, Z, 0.16, 0.4, 0.2), b(PL, 0, 0.1, Z, 0.8, 0.46, 0.6), b(0x5e4a3a, -0.22, 0.4, Z, 0.52, 0.07, 0.72, 0, 0, 0.4), b(0x5e4a3a, 0.22, 0.4, Z, 0.52, 0.07, 0.72, 0, 0, -0.4), b(LIT, 0.16, 0.12, Z + 0.3, 0.2, 0.2, 0.02)], { p: [-0.1, -0.12, Z + 0.3], ax: 'x', k: 1.3, parts: [b(DK, 0, -0.1, 0, 0.26, 0.2, 0.04)] }),
  'Bighorn ram': () => P([], { p: [0, -0.4, Z], ax: 'z', k: 0.25, parts: quad({ c: 0xa8845c, hc: 0xb8956a, horn: 0xd8c8a0, ears: 0, nose: CREAM }).map(q => (q[3] += 0.4, q[4] -= Z, q)) }),
  'Buck': () => P([], pop(quad({ c: 0xa8703c, hc: 0xa8703c, antler: 0xd8c8a0, tail: WHT, nose: 0x8c5a30 }), 0.3)),
  'Rain barrel': () => P(barrel(0x8a6a4a)),
  'Well bucket': () => P([b(ROPE, 0, 0.34, Z, 0.03, 0.34, 0.03)], pop(bucket(W, -0.16), 0.25)),
  'Cooler': () => P([b(BLUE, 0, -0.16, Z, 0.84, 0.46, 0.56)], { p: [0, 0.07, Z - 0.28], ax: 'x', k: -1.3, parts: [b(WHT, 0, 0.06, 0.28, 0.88, 0.12, 0.6), b(TIN, 0, 0.14, 0.28, 0.4, 0.04, 0.08)] }),
  'Tire swing': () => P([b(DK, 0, 0.47, Z, 0.8, 0.06, 0.1)], { p: [0, 0.44, Z], ax: 'z', k: 0.7, parts: [c(ROPE, 0, -0.26, 0, 0.03, 0.5, 0.03), t(BLK, 0, -0.66, 0, 0.56, 0.5, 0.6)] }),
  'Frying pan': () => P([], { p: [-0.3, -0.1, Z], ax: 'z', k: 1.2, parts: [c(IRON, 0.36, 0, 0, 0.6, 0.08, 0.6, H), c(BLK, 0.36, 0, 0.03, 0.5, 0.04, 0.5, H), b(IRON, -0.06, 0, 0, 0.36, 0.07, 0.05), s(HAY, 0.36, 0, 0.07, 0.3, 0.3, 0.04)] }),
  'Crow': () => P([c(W, 0, -0.46, Z, 0.9, 0.07, 0.16, 0, 0, H)], pop(bird({ c: BLK, beak: 0x3a3632 }), 0.3)),
  'Windmill wheel': () => P([], { p: [0, 0, Z], ax: 'z', k: 1, parts: [c(IRON, 0, 0, 0, 0.14, 0.2, 0.14, H), ...Array.from({ length: 12 }, (_, i) => b(0xd8d2c4, Math.cos(i * Math.PI / 6) * 0.28, Math.sin(i * Math.PI / 6) * 0.28, 0, 0.4, 0.12, 0.03, 0, 0, i * Math.PI / 6)), t(TIN, 0, 0, 0, 0.9, 0.9, 0.12)] }),

  /* ----- the Old West town ----- */
  'Ore bin': () => P([b(W, 0, 0.02, Z, 0.9, 0.6, 0.6), ...[-0.34, 0.34].map(x => b(DK, x, -0.2, Z, 0.08, 0.6, 0.64)), s(0x8a7a6a, 0, 0.3, Z, 0.7, 0.2, 0.5)], { p: [0, 0.1, Z + 0.32], ax: 'x', k: 1.0, parts: [b(PL, 0, -0.16, 0, 0.4, 0.34, 0.05)] }),
  'Ore bucket': () => P([], { p: [0, 0.3, Z], ax: 'z', k: -1.4, parts: [...bucket(IRON, -0.4), s(GOLD, 0, -0.14, 0, 0.36, 0.14, 0.4)] }),
  'Pack mule': () => P([], { p: [0, -0.4, Z], ax: 'z', k: 0.2, parts: quad({ c: 0x8a7460, hc: 0x7a6452, nose: CREAM, pack: 0xb89a5a }).map(q => (q[3] += 0.4, q[4] -= Z, q)) }),
  'Pickaxe': () => P([], { p: [0, -0.4, Z], ax: 'z', k: 0.9, parts: [b(W, 0, 0.4, 0, 0.07, 0.86, 0.07), t(IRON, 0, 0.5, 0, 0.9, 0.5, 0.25), b(IRON, 0, 0.78, 0, 0.16, 0.1, 0.1)] }),
  'Dynamite crate': () => P([...crate(PL, -0.14, 0.5), ...[-0.2, -0.07, 0.07, 0.2].map(x => c(RED, x, 0.2, Z, 0.11, 0.3, 0.12)), ...[-0.2, -0.07, 0.07, 0.2].map(x => c(ROPE, x, 0.4, Z, 0.02, 0.1, 0.02))], { p: [0, 0.1, Z - 0.3], ax: 'x', k: -1.2, parts: [b(DK, 0, 0.03, 0.3, 0.84, 0.05, 0.64)] }),
  'Miner’s lamp': () => P([b(DK, 0, 0.46, Z, 0.5, 0.06, 0.1)], { p: [0, 0.44, Z], ax: 'z', k: 0.6, parts: lantern().map(q => (q[3] = q[3] * 0.8 - 0.42, q[4] -= Z, q)) }),
  'Lower adit': () => P([...frame(W), b(BLK, 0, -0.05, Z - 0.1, 0.78, 0.86, 0.02)], doorM(PL, -0.38, 0.4, 0.86, -0.05), doorM(PL, 0.38, 0.4, 0.86, -0.05, -1)),
  'Assay shack door': () => P([...frame(), b(BLK, 0, -0.05, Z - 0.06, 0.76, 0.86, 0.02)], doorM(0xa9825c)),
  'Shack window': windowP,
  'Ore chute': () => P([b(W, 0, 0, Z, 1.1, 0.07, 0.4, 0, 0, 0.6), b(DK, 0, 0.06, Z + 0.2, 1.1, 0.16, 0.04, 0, 0, 0.6), b(DK, 0, 0.06, Z - 0.2, 1.1, 0.16, 0.04, 0, 0, 0.6), ...[[-0.2, -0.06], [0.06, 0.12], [0.28, 0.28]].map(([x, y]) => s(0x8a7a6a, x, y, Z, 0.14))]),
  'Wanted poster': () => P([b(W, 0, 0, Z, 0.7, 0.96, 0.06), b(CREAM, 0, 0, Z + 0.04, 0.58, 0.84, 0.02), b(BLK, 0, 0.3, Z + 0.06, 0.44, 0.1, 0.01), s(0x9a8468, 0, 0.02, Z + 0.06, 0.26, 0.3, 0.02), b(BLK, 0, -0.3, Z + 0.06, 0.4, 0.06, 0.01)]),
  'Hoist bucket': () => P([b(ROPE, 0, 0.36, Z, 0.03, 0.3, 0.03)], pop([...bucket(IRON, -0.16), s(0x8a7a6a, 0, 0.1, Z, 0.36, 0.14, 0.4)], 0.3)),
  'Signal bell': () => P([b(DK, 0, 0.44, Z, 0.9, 0.08, 0.14)], { p: [0, 0.4, Z], ax: 'z', k: 0.6, parts: bell(0xc9a24a).map(q => (q[3] -= 0.36, q[4] -= Z, q)) }),
  'Canary cage': () => P([c(IRON, 0, -0.4, Z, 0.6, 0.06, 0.6), k(IRON, 0, 0.36, Z, 0.62, 0.2, 0.62), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => c(IRON, Math.cos(i * 0.785) * 0.28, -0.06, Z + Math.sin(i * 0.785) * 0.28, 0.025, 0.66, 0.03)), t(IRON, 0, 0.46, Z, 0.16, 0.12, 0.2)], pop([s(-0xf2d23a, 0, -0.14, Z, 0.2, 0.24, 0.2), s(-0xf2d23a, 0.03, 0.02, Z, 0.14), k(GOLD, 0.12, 0.02, Z, 0.05, 0.08, 0.06, 0, 0, -H)], 0.12)),
  'Tunnel lantern': () => P(lantern()),
  'Town flag': () => P([c(TIN, -0.4, 0, Z, 0.04, 1, 0.05), s(GOLD, -0.4, 0.5, Z, 0.07)], { p: [-0.4, 0.26, Z], ax: 'y', k: 0.9, parts: [b(RED, 0.36, 0.1, 0, 0.72, 0.14, 0.02), b(WHT, 0.36, -0.03, 0, 0.72, 0.13, 0.02), b(BLUE, 0.36, -0.16, 0, 0.72, 0.13, 0.02)] }),
  'Headframe wheel': () => P([], wheelM(IRON, 4)),
  'Vulture': () => P([c(DK, 0, -0.46, Z, 0.9, 0.07, 0.16, 0, 0, H)], { p: [0, -0.3, Z], ax: 'z', k: 0.35, parts: [s(0x3a3430, 0, 0.22, 0, 0.44, 0.54, 0.5), s(0xc98a7a, 0.1, 0.56, 0, 0.18), k(CREAM, 0.22, 0.52, 0, 0.07, 0.14, 0.08, 0, 0, -H - 0.5), s(WHT, 0.02, 0.42, 0, 0.26, 0.1, 0.3), s(0x3a3430, -0.22, 0.2, 0, 0.14, 0.5, 0.4), s(0x3a3430, 0.22, 0.2, 0, 0.14, 0.5, 0.4), s(BLK, 0.14, 0.6, 0.08, 0.03)] }),
  'Stovepipe': () => P([c(IRON, 0, -0.14, Z, 0.26, 0.72, 0.3), k(IRON, 0, 0.36, Z, 0.5, 0.18, 0.54), c(IRON, 0, 0.24, Z, 0.34, 0.04, 0.38), b(TIN, 0, -0.46, Z, 0.5, 0.06, 0.5)]),
  'Ore cart 1': () => P([], { p: [0, -0.3, Z], ax: 'z', k: 0.9, parts: cart().map(q => (q[3] += 0.3, q[4] -= Z, q)) }),
  'Cactus': () => P([], pop([c(0x6f8f5a, 0, -0.02, Z, 0.24, 0.96, 0.3), s(0x6f8f5a, 0, 0.46, Z, 0.24, 0.12, 0.3), c(0x6f8f5a, -0.24, 0.02, Z, 0.14, 0.3, 0.18), c(0x6f8f5a, -0.14, -0.1, Z, 0.14, 0.24, 0.16, 0, 0, H), c(0x6f8f5a, 0.26, 0.16, Z, 0.14, 0.34, 0.18), c(0x6f8f5a, 0.15, 0.02, Z, 0.14, 0.24, 0.16, 0, 0, H), s(0xd86a8a, 0, 0.52, Z, 0.1)], 0.2)),
  'Rattlesnake': () => P([t(0xa88a5a, 0, -0.36, Z, 0.84, 0.3, 0.7, H), t(0x8a6e44, 0, -0.24, Z, 0.6, 0.24, 0.6, H)], { p: [0, -0.2, Z], ax: 'z', k: 0.5, parts: [c(0xa88a5a, 0.04, 0.2, 0, 0.12, 0.44, 0.14, 0, 0, -0.3), s(0x8a6e44, 0.14, 0.44, 0, 0.22, 0.14, 0.2), s(BLK, 0.2, 0.47, 0.08, 0.025), b(RED, 0.28, 0.42, 0, 0.1, 0.02, 0.03), c(CREAM, -0.3, 0.1, 0, 0.06, 0.24, 0.07, 0, 0, 0.5)] }),
  'Stagecoach': () => P([], { p: [0, -0.4, Z], ax: 'z', k: 0.14, parts: [b(0x8a3a2e, 0, 0.36, 0, 0.6, 0.4, 0.56), b(DK, 0, 0.6, 0, 0.68, 0.06, 0.62), b(BLK, 0, 0.4, 0.29, 0.22, 0.2, 0.02), b(GOLD, 0, 0.2, 0.29, 0.56, 0.04, 0.02), b(DK, 0.38, 0.3, 0, 0.16, 0.08, 0.5), b(W, 0, 0.66, 0, 0.36, 0.1, 0.4), ...[-0.26, 0.26].map(x => t(DK, x, 0.1, 0.32, 0.3, 0.34, 0.4)), ...[-0.26, 0.26].map(x => c(GOLD, x, 0.1, 0.33, 0.06, 0.06, 0.06, H))] }),
  'Dynamite plunger': () => P([b(RED, 0, -0.22, Z, 0.7, 0.46, 0.6), b(DK, 0, 0.02, Z, 0.74, 0.05, 0.64), b(CREAM, 0, -0.22, Z + 0.31, 0.4, 0.2, 0.01)], pop([b(IRON, 0, 0.18, Z, 0.06, 0.4, 0.06), b(W, 0, 0.4, Z, 0.6, 0.08, 0.1)], -0.22)),
  'Tumbleweed': () => P([], { p: [0, 0, Z], ax: 'z', k: 1, parts: [t(0xb89a6a, 0, 0, 0, 0.8, 0.8, 0.5), t(0xa8895a, 0, 0, 0, 0.8, 0.8, 0.5, 0, H), t(0xc4a878, 0, 0, 0, 0.8, 0.8, 0.5, H), t(0xa8895a, 0, 0, 0, 0.6, 0.6, 0.5, 0.8, 0.8), s(0x8a7048, 0, 0, 0, 0.36)] }),
  'Longhorn steer': () => P([], { p: [0, -0.4, Z], ax: 'z', k: 0.2, parts: quad({ c: 0xb06a3c, hc: 0xc98a5a, nose: CREAM, long: CREAM, ears: 0 }).map(q => (q[3] += 0.4, q[4] -= Z, q)) }),
  'Town well': () => P([c(STONE, 0, -0.3, Z, 0.7, 0.4, 0.7), ...[-0.3, 0.3].map(x => b(DK, x, 0.06, Z, 0.06, 0.6, 0.08)), b(0x8a4a34, -0.2, 0.42, Z, 0.5, 0.06, 0.8, 0, 0, 0.5), b(0x8a4a34, 0.2, 0.42, Z, 0.5, 0.06, 0.8, 0, 0, -0.5)], { p: [0, 0.2, Z], ax: 'x', k: 1, parts: [c(W, 0, 0, 0, 0.12, 0.6, 0.14, 0, 0, H), b(IRON, 0.36, 0, 0, 0.04, 0.2, 0.04), c(ROPE, 0, -0.14, 0.04, 0.02, 0.26, 0.02)] }),
  'Hay wagon': () => P(wagonBed(), { p: [0.4, -0.04, Z], ax: 'z', k: 0.5, parts: [s(HAY, -0.4, 0.2, 0, 0.8, 0.4, 0.56), s(0xc9b060, -0.56, 0.16, 0, 0.36, 0.3, 0.5), s(0xc9b060, -0.22, 0.3, 0, 0.36, 0.3, 0.5)] }),
  'Anvil': () => P([b(W, 0, -0.36, Z, 0.6, 0.26, 0.5), b(IRON, 0, -0.14, Z, 0.36, 0.2, 0.3), b(IRON, 0, 0.06, Z, 0.8, 0.16, 0.34), k(IRON, 0.5, 0.06, Z, 0.16, 0.24, 0.3, 0, 0, -H)], { p: [-0.1, 0.14, Z], ax: 'z', k: -0.8, parts: [b(W, -0.06, 0.24, 0, 0.05, 0.5, 0.05), b(IRON, -0.06, 0.5, 0, 0.26, 0.14, 0.12)] }),
  'Piano': () => P([b(0x5a3a26, 0, 0, Z, 0.9, 0.8, 0.4), b(0x6e4a32, 0, 0.42, Z, 0.96, 0.06, 0.46), b(WHT, 0, -0.06, Z + 0.26, 0.8, 0.06, 0.14), ...[-0.3, -0.18, -0.06, 0.06, 0.18, 0.3].map(x => b(BLK, x, -0.02, Z + 0.26, 0.05, 0.05, 0.08)), b(0x5a3a26, 0, -0.14, Z + 0.24, 0.9, 0.06, 0.18), b(CREAM, 0, 0.2, Z + 0.21, 0.4, 0.26, 0.01), ...[-0.38, 0.38].map(x => b(0x5a3a26, x, -0.3, Z + 0.22, 0.07, 0.3, 0.07))]),
  'Swinging doors': () => P([...frame(), b(BLK, 0, -0.05, Z - 0.06, 0.78, 0.86, 0.02)], { p: [-0.38, -0.1, Z + 0.06], ax: 'y', k: 1.3, parts: [b(0xa8623c, 0.19, 0, 0, 0.36, 0.5, 0.05), ...[-0.14, 0, 0.14].map(y => b(DK, 0.19, y, 0.03, 0.3, 0.04, 0.02))] }, { p: [0.38, -0.1, Z + 0.06], ax: 'y', k: -1.3, parts: [b(0xa8623c, -0.19, 0, 0, 0.36, 0.5, 0.05), ...[-0.14, 0, 0.14].map(y => b(DK, -0.19, y, 0.03, 0.3, 0.04, 0.02))] }),
  'Bottle crate': () => P(crate(PL, -0.2, 0.4), pop([-0.26, -0.09, 0.08, 0.25].flatMap((x, i) => [c([GRN, 0x8a5a2e, BLUE, GRN][i], x, 0.14, Z, 0.12, 0.34, 0.14), c([GRN, 0x8a5a2e, BLUE, GRN][i], x, 0.38, Z, 0.05, 0.16, 0.06)]), 0.14)),
  'Left balcony window': windowP, 'Right balcony window': windowP,
  'Saloon sign': () => P([b(DK, 0, 0.46, Z, 0.9, 0.06, 0.1)], { p: [0, 0.44, Z], ax: 'x', k: 0.9, parts: [b(IRON, -0.3, -0.08, 0, 0.02, 0.16, 0.02), b(IRON, 0.3, -0.08, 0, 0.02, 0.16, 0.02), b(0x8a3a2e, 0, -0.44, 0, 0.9, 0.56, 0.06), b(GOLD, 0, -0.44, 0.04, 0.78, 0.44, 0.01), b(0x8a3a2e, 0, -0.44, 0.05, 0.6, 0.12, 0.01), s(0x8a3a2e, 0, -0.26, 0.05, 0.12, 0.1, 0.01)] }),
  'Longhorn skull': () => P([b(DK, 0, 0, Z, 0.5, 0.9, 0.06)], { p: [0, 0.3, Z + 0.04], ax: 'x', k: -1.2, parts: [s(CREAM, 0, -0.2, 0.04, 0.3, 0.44, 0.2), s(CREAM, 0, -0.5, 0.04, 0.18, 0.26, 0.16), s(BLK, -0.08, -0.14, 0.12, 0.07, 0.09, 0.04), s(BLK, 0.08, -0.14, 0.12, 0.07, 0.09, 0.04), c(CREAM, -0.3, 0, 0.04, 0.06, 0.4, 0.08, 0, 0, 1.1), c(CREAM, 0.3, 0, 0.04, 0.06, 0.4, 0.08, 0, 0, -1.1), k(CREAM, -0.48, 0.14, 0.04, 0.06, 0.14, 0.08, 0, 0, 0.3), k(CREAM, 0.48, 0.14, 0.04, 0.06, 0.14, 0.08, 0, 0, -0.3)] }),
  'Rooster': () => P([b(DK, 0, -0.46, Z, 0.8, 0.07, 0.16)], pop(bird({ c: 0xb5532e, hc: 0xd8903a, wing: 0x7a3a22, comb: RED, tailc: 0x2f5a4a }), 0.25)),
  'Bank safe': () => P([b(IRON, 0, -0.02, Z, 0.84, 0.9, 0.6), b(GOLD, 0, -0.02, Z - 0.02, 0.6, 0.66, 0.5), ...[-0.3, 0.3].map(x => b(BLK, x, -0.48, Z, 0.14, 0.06, 0.5))], { p: [-0.38, -0.02, Z + 0.32], ax: 'y', k: 1.3, parts: [b(0x5a544f, 0.38, 0, 0, 0.76, 0.82, 0.07), t(TIN, 0.38, 0, 0.06, 0.26, 0.3, 0.3), c(TIN, 0.38, 0, 0.06, 0.08, 0.08, 0.08, H), b(TIN, 0.62, 0, 0.06, 0.05, 0.3, 0.04)] }),
  'Strongbox': () => P([b(0x5a6a4a, 0, -0.2, Z, 0.84, 0.4, 0.56), ...[-0.3, 0.3].map(x => b(IRON, x, -0.2, Z + 0.01, 0.07, 0.42, 0.58)), s(GOLD, 0, 0.0, Z, 0.6, 0.12, 0.4)], { p: [0, 0.01, Z - 0.28], ax: 'x', k: -1.3, parts: [c(0x5a6a4a, 0, 0.02, 0.28, 0.56, 0.84, 0.3, 0, 0, H), b(GOLD, 0, 0.0, 0.57, 0.12, 0.12, 0.03)] }),
  'Jail door': () => P([...frame(STONE), b(BLK, 0, -0.05, Z - 0.08, 0.78, 0.86, 0.02), ...[-0.3, -0.18, -0.06, 0.06, 0.18, 0.3].map(x => c(IRON, x, -0.05, Z + 0.04, 0.035, 0.86, 0.04)), b(IRON, 0, 0.14, Z + 0.04, 0.78, 0.04, 0.05), b(IRON, 0, -0.26, Z + 0.04, 0.78, 0.04, 0.05)]),
  'Sheriff’s star': () => P([b(DK, 0, 0, Z, 0.1, 1, 0.08)], { p: [0, 0, Z + 0.08], ax: 'z', k: 1, parts: [c(GOLD, 0, 0, 0, 0.4, 0.06, 0.34, H), ...[0, 1, 2, 3, 4].map(i => k(GOLD, Math.sin(i * 1.2566) * 0.3, Math.cos(i * 1.2566) * 0.3, 0, 0.2, 0.34, 0.06, 0, 0, -i * 1.2566)), ...[0, 1, 2, 3, 4].map(i => s(GOLD, Math.sin(i * 1.2566) * 0.47, Math.cos(i * 1.2566) * 0.47, 0, 0.06)), s(0xb8963e, 0, 0, 0.05, 0.2, 0.2, 0.04)] }),
  'Ranch gate': () => P([b(DK, -0.44, 0, Z, 0.07, 1, 0.1), b(DK, 0.44, 0, Z, 0.07, 1, 0.1), b(DK, 0, 0.44, Z, 1, 0.08, 0.12)], { p: [0, 0.4, Z], ax: 'x', k: 0.9, parts: [b(IRON, -0.2, -0.06, 0, 0.02, 0.12, 0.02), b(IRON, 0.2, -0.06, 0, 0.02, 0.12, 0.02), b(W, 0, -0.24, 0, 0.56, 0.24, 0.05), ...quad({ c: IRON, ears: 0 }).map(q => [q[0], q[1], q[2] * 0.3, q[3] * 0.3 - 0.24, 0.04, q[5] * 0.3, q[6] * 0.3, 0.02, q[8], q[9], q[10]])] }, { p: [-0.42, -0.22, Z + 0.06], ax: 'y', k: 1.2, parts: [b(W, 0.21, 0.1, 0, 0.42, 0.05, 0.04), b(W, 0.21, -0.1, 0, 0.42, 0.05, 0.04), b(W, 0.21, 0, 0, 0.46, 0.04, 0.04, 0, 0, 0.45)] }),
  'Covered wagon': () => P([...wagonBed(), c(0xf0e8d8, 0, 0.16, Z, 0.56, 0.8, 0.58, 0, 0, H), ...[-0.3, 0, 0.3].map(x => t(DK, x, 0.16, Z, 0.6, 0.6, 0.12, 0, H))], { p: [-0.4, 0.14, Z], ax: 'y', k: 1.0, parts: [b(0xe0d6c0, 0, 0, 0.14, 0.03, 0.44, 0.26)] }),
  'Perched hawk': () => P([c(DK, 0, -0.46, Z, 0.9, 0.07, 0.16, 0, 0, H)], pop(bird({ c: 0x7a5234, hc: 0x8f6a44, wing: 0x5e3e26, beak: GOLD, tailc: 0xb5532e }), 0.35)),
  'Water tank': () => P([c(0xa9825c, 0, 0, Z, 0.9, 0.86, 0.9), ...[-0.3, 0, 0.3].map(y => c(IRON, 0, y, Z, 0.93, 0.04, 0.93)), k(0x7a5d48, 0, 0.5, Z, 1, 0.16, 1), b(IRON, 0.3, -0.3, Z + 0.4, 0.3, 0.06, 0.06)]),
  'Church bell': () => P([b(WHT, 0, 0.46, Z, 0.9, 0.08, 0.2), b(WHT, -0.42, 0, Z, 0.08, 0.9, 0.2), b(WHT, 0.42, 0, Z, 0.08, 0.9, 0.2)], { p: [0, 0.4, Z], ax: 'z', k: 0.6, parts: bell(0xc9a24a).map(q => (q[3] -= 0.4, q[4] -= Z, q)) }),
};
DEFS['Ore cart 2'] = DEFS['Ore cart 3'] = DEFS['Ore cart 4'] = DEFS['Ore cart 1'];
export const propFor = name => (DEFS[name] ? DEFS[name]() : null);
export const PROP_NAMES = Object.keys(DEFS);

/* ---------- building ---------- */
const GEO = {};
const geoOf = sh => GEO[sh] || (GEO[sh] = (
  sh === 'b' ? new THREE.BoxGeometry(1, 1, 1) : sh === 'c' ? new THREE.CylinderGeometry(0.5, 0.5, 1, 10) : sh === 'u' ? new THREE.CylinderGeometry(0.5, 0.36, 1, 10)
    : sh === 'd' ? new THREE.CylinderGeometry(0.3, 0.5, 1, 10) : sh === 's' ? new THREE.SphereGeometry(0.5, 9, 7) : sh === 'k' ? new THREE.ConeGeometry(0.5, 1, 9)
      : new THREE.TorusGeometry(0.4, 0.09, 6, 14)).toNonIndexed());
const M4 = new THREE.Matrix4(), QQ = new THREE.Quaternion(), EE = new THREE.Euler(), VV = new THREE.Vector3(), SS = new THREE.Vector3(), CC = new THREE.Color();
function merge(parts, glowing) {
  const pos = [], col = [];
  for (const [sh, c0, x, y, z, sx, sy, sz, rx, ry, rz] of parts) {
    if ((c0 < 0) !== glowing) continue;
    const g = geoOf(sh).clone(); g.applyMatrix4(M4.compose(VV.set(x, y, z), QQ.setFromEuler(EE.set(rx, ry, rz)), SS.set(sx, sy, sh === 't' ? sz : sz)));
    const p = g.attributes.position.array; CC.set(Math.abs(c0)); if (!glowing) CC.convertSRGBToLinear();
    for (let i = 0; i < p.length; i += 3) { pos.push(p[i], p[i + 1], p[i + 2]); col.push(CC.r, CC.g, CC.b); }
  }
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
let MAT = null, GLOW = null;
function meshes(parts, into) {
  MAT = MAT || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  GLOW = GLOW || new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide });
  const a = merge(parts, false), g = merge(parts, true);
  if (a) { const m = new THREE.Mesh(a, MAT); m.castShadow = true; m.receiveShadow = true; into.add(m); }
  if (g) into.add(new THREE.Mesh(g, GLOW));
}
// → { group (unit space: scale it to the plate), movers: [{ g, ax, k }] }
export function buildProp(def) {
  const group = new THREE.Group(), movers = [];
  meshes(def.parts, group);
  for (const m of def.movers || []) { const g = new THREE.Group(); g.position.set(...m.p); meshes(m.parts, g); group.add(g); movers.push({ g, ax: m.ax, k: m.k, home: m.p.slice() }); }
  return { group, movers };
}
