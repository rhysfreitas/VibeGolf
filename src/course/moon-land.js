// Moonfall as the ball meets it: the valley, what each metre plays as, and what stands on it (the pieces of the moon, boulders,
// pines), read from assets/moonfall/*.bin (written by tools/moonfall/bake.py). Pure (no DOM, no Three.js): the ball, the tests and
// the drawing all use the same maps. Every hole has its own map at a metre a cell; the rest of the valley is one map at four.
//
// Land axes: X east, Y north, Z up, metres; 0 is the lake. A hole's frame is cavern.js frameMath's.
//
// A piece of the moon is part of a thick round shell: centre c, facing out along n, long axis a, outer radius R, thickness t, its
// edge B (and the edge of a hole through it, Hb) as distances from the centre every degree round.
import { bytes, heights, frameMath } from './cavern.js';
import { segD } from './reach-land.js';

export const CODES = ['rough', 'fairway', 'fairway', 'sand', 'water', 'desert', 'tee', 'beach', 'fringe', 'firstcut', 'void'];   // 2 the turf in the Cradle; 5 crust; 7 the Turtleback's worn crust; 10 the glowing cracks
const LAID = ['dish', 'crust', 'turtle'];   // these lie flat: their upper face is ground in the hole's own map

export async function loadMoon(url) {
  const [ib, land, pb, ...own] = await Promise.all(['index.bin', 'land.bin', 'props.bin', ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `land-${n}.bin`)].map(n => bytes(url(n))));
  const M = JSON.parse(new TextDecoder().decode(ib)), [X0, Y0, W, H, cell] = M.map;
  const grid = (b, x0, y0, nx, ny, st, over) => { const n = nx * ny, g = { x0, y0, nx, ny, cell: st, G: heights(b, 0, nx, ny), s: b.subarray(n * 2, n * 3) }; if (over) { g.ov = b.subarray(n * 3, n * 4); g.U = heights(b, n * 4, nx, ny); } return g; };
  const wide = grid(land, X0, Y0, W, H, cell), holes = own.map((b, k) => grid(b, ...M.patch[k].slice(0, 4), 1, M.patch[k][4]));
  const inside = (g, X, Y) => X >= g.x0 && Y >= g.y0 && X < g.x0 + g.nx - 1 && Y < g.y0 + g.ny - 1;
  const lerp = (g, X, Y) => { const x = Math.min(g.nx - 1.001, Math.max(0, (X - g.x0) / g.cell)), y = Math.min(g.ny - 1.001, Math.max(0, (Y - g.y0) / g.cell)), i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * g.nx + i, G = g.G; return ((G[k] * (1 - u) + G[k + 1] * u) * (1 - v) + (G[k + g.nx] * (1 - u) + G[k + g.nx + 1] * u) * v) / 100 - 40; };
  const code = (g, X, Y) => g.s[Math.min(g.ny - 1, Math.max(0, Math.round((Y - g.y0) / g.cell))) * g.nx + Math.min(g.nx - 1, Math.max(0, Math.round((X - g.x0) / g.cell)))];
  const of = (k, X, Y) => (holes[k] && inside(holes[k], X, Y) ? holes[k] : wide);
  const props = {};
  for (const k in M.props) {   // [x, y, z, turn, size, second size, kind, light, sky, glow, lean x, lean y, light low down]
    const [o, m, o2] = M.props[k], q = new Uint16Array(pb.buffer, pb.byteOffset + o, m * 6), b = pb.subarray(o2, o2 + m * 7), S = 13, L = new Float32Array(m * S);
    for (let i = 0; i < m; i++) { const e = i * S; L[e] = q[i] / 15 + X0 - 400; L[e + 1] = q[m + i] / 15 + Y0 - 400; L[e + 2] = q[2 * m + i] / 100 - 40; L[e + 3] = q[3 * m + i] / 10000; L[e + 4] = q[4 * m + i] / 1000; L[e + 5] = q[5 * m + i] / 1000; L[e + 6] = b[i]; L[e + 7] = b[m + i] / 255; L[e + 8] = b[2 * m + i] / 255; L[e + 9] = b[3 * m + i] / 255; L[e + 10] = (b[4 * m + i] - 128) / 400; L[e + 11] = (b[5 * m + i] - 128) / 400; L[e + 12] = b[6 * m + i] / 255; }
    props[k] = L;
  }
  const edge = new Uint16Array(pb.buffer, pb.byteOffset + M.B, M.shards.length * 360), open = new Uint16Array(pb.buffer, pb.byteOffset + M.Hb, 360);
  const shards = M.shards.map((s, i) => { const { n, a, R } = s, b = [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]], B = Float32Array.from(edge.subarray(i * 360, i * 360 + 360), v => v / 100), Hb = s.name === 'eye' ? Float32Array.from(open, v => v / 100) : null; return { ...s, b, B, Hb, O: s.c.map((v, q) => v - R * n[q]), r: Math.max(...B) }; });
  return { M, wide, holes, props, shards, hAt: (k, X, Y) => lerp(of(k, X, Y), X, Y), at: (k, X, Y) => code(of(k, X, Y), X, Y), bytes: name => bytes(url(name)), url };
}

// how a spot stands to a piece: null outside it, else the way out (through its nearest face or edge)
export function within(q, x, y, z, slack = 0) {
  const { O, n, a, b, R, t, B, Hb } = q, px = x - O[0], py = y - O[1], pz = z - O[2], r = Math.hypot(px, py, pz); if (r > R + slack || r < R - t - slack) return null;
  const k = px * n[0] + py * n[1] + pz * n[2]; if (k < 0) return null;
  const u = R * Math.atan2(px * a[0] + py * a[1] + pz * a[2], k), v = R * Math.atan2(px * b[0] + py * b[1] + pz * b[2], k), w = Math.hypot(u, v); let e = Math.atan2(v, u) * 57.29578; if (e < 0) e += 360;
  const i = Math.floor(e) % 360, f = e - Math.floor(e), j = (i + 1) % 360, edge = B[i] * (1 - f) + B[j] * f; if (w > edge + slack) return null; const open = Hb ? Hb[i] * (1 - f) + Hb[j] * f : -1; if (w < open - slack) return null;
  const face = Math.min(R - r, r - R + t), rim = Math.min(edge - w, Hb ? w - open : 1e9);
  if (rim < face * 0.5) { const s = edge - w < w - open || !Hb ? 1 : -1, c = s * u / (w || 1), d = s * v / (w || 1); return [a[0] * c + b[0] * d, a[1] * c + b[1] * d, a[2] * c + b[2] * d]; }
  const s = r > R - t / 2 ? 1 / r : -1 / r; return [px * s, py * s, pz * s];
}

// metres from a spot (land axes) to the hole's lines and tees
export function nearHole(C, k) {
  const L = C.M.lines[k], T = C.M.tees[k];
  return (x, y) => { let d = 1e9; for (const l of L) for (let i = 1; i < l.length; i++) d = Math.min(d, segD(x, y, l[i - 1], l[i])); for (const t of T) d = Math.min(d, segD(x, y, t, L[0][1])); return d; };
}

function field(C, h) {
  const { toCourse } = frameMath(h.frame), P = [...h.line, ...h.targets.filter(t => !t.pin).map(t => [t.x, t.z]), ...Object.values(h.tees), h.tips.tee], xs = P.map(p => p[0]), zs = P.map(p => p[1]), m = 130, base = h.frame.base, K = h.n - 1;
  const x0 = Math.floor(Math.min(...xs) - m), z0 = Math.floor(Math.min(...zs) - m), nx = Math.ceil(Math.max(...xs) + m) - x0 + 1, nz = Math.ceil(Math.max(...zs) + m) - z0 + 1, hs = new Float32Array(nx * nz), s = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const [X, Y] = toCourse(x0 + i, z0 + j), k = j * nx + i; hs[k] = C.hAt(K, X, Y) - base; s[k] = C.at(K, X, Y); }
  return { x0, z0, cell: 1, nx, nz, h: hs, s, m: s, codes: CODES, ready: true };
}

const stones = (C, near, d) => { const P = C.props.stone, out = []; for (let i = 0; i < P.length; i += 13) if (P[i + 4] > 0.7 && near(P[i], P[i + 1]) < d + P[i + 4]) out.push({ x: P[i], y: P[i + 1], z: P[i + 2] + P[i + 5] * 0.3, r: P[i + 4] * 0.82, h: P[i + 5] * 0.72 }); return out; };
function world(C, h) {
  const { toCourse, vecToHole } = frameMath(h.frame), base = h.frame.base, near = nearHole(C, h.n - 1), S = C.shards.filter(q => !LAID.includes(q.name) && near(q.c[0], q.c[1]) < 160 + q.r), B = stones(C, near, 150), [ox, oy, oz] = C.M.obs;
  const wall = (v, soak) => { const [a, b] = vecToHole(v[0], v[1]), l = Math.hypot(a, b, v[2]), n = [a / l, v[2] / l, b / l]; n.soak = soak; return n; };
  return {
    levels: null,
    rock: () => ({
      solidAt(x, y, z) {
        const [X, Y] = toCourse(x, z), Z = y + base;
        for (const q of S) { const e = q.r * 1.1 + q.t, dx = X - q.c[0], dy = Y - q.c[1], dz = Z - q.c[2]; if (dx * dx + dy * dy + dz * dz > e * e) continue; const n = within(q, X, Y, Z); if (n) return wall(n, 0.3); }
        for (const q of B) { const dx = (X - q.x) / q.r, dy = (Y - q.y) / q.r, dz = (Z - q.z) / q.h; if (dx * dx + dy * dy + dz * dz < 1) return wall([dx / q.r, dy / q.r, Math.max(0.05, dz / q.h)], 0.45); }
        const u = X - ox, v = Y - oy, r = Math.hypot(u, v); if (r < 11 && Z < oz + 9) return wall([u / r, v / r, 0.1], 0.45);   // the old observatory
        return null;
      },
      ceilingAt: () => null,
    }),
  };
}

// what a hole takes from the land, worked out when it is first asked for
export function dressHole(C, h) {
  const lazy = (k, f) => { let v; Object.defineProperty(h, k, { enumerable: true, configurable: true, get: () => (v ||= f()) }); };
  lazy('field', () => field(C, h));
  Object.defineProperty(h, 'solidWorld', { enumerable: false, value: world(C, h) });
  lazy('plants', () => {   // the pines near the play, where they are drawn
    const near = nearHole(C, h.n - 1), { toHole } = frameMath(h.frame), P = C.props.pine, out = [];
    for (let i = 0; i < P.length; i += 13) { if (near(P[i], P[i + 1]) > 120) continue; const H = P[i + 4], snap = P[i + 6] > 0, [a, b] = toHole(P[i] + P[i + 10] * H * 0.4, P[i + 1] + P[i + 11] * H * 0.4); out.push(snap ? { type: 'pine', x: a, z: b, h: H * 0.45, cr: 0.3, low: 0.96, tr: 0.018 * H } : { type: 'pine', x: a, z: b, h: H, cr: H * 0.15, low: 0.1, tr: 0.018 * H }); }
    return out;
  });
  return h;
}
// what became of a ball that came to rest off the course
export const gone = (C, h, x, z) => { const [X, Y] = frameMath(h.frame).toCourse(x, z); return C.at(h.n - 1, X, Y) === 10 ? 'Into the glow' : 'In the water'; };
