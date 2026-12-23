// Halcyon Ring's land as the ball meets it: the ground, the lawns hung over the chasm, what each metre plays as, and what
// stands on it, read from assets/ring/*.bin (written by tools/halcyon/bake.py). Pure (no DOM, no Three.js): the ball, the
// tests and the drawing all use the same maps.
//
// Land axes: X across the ring (the rim walls stand at -450 and 450), Y along it, Z up from the ring's floor, metres. The floor
// is the inside of a cylinder 5 km in radius, so on a hole the ground climbs by circ(distance along the ring from its back
// tee). A hole's frame is cavern.js frameMath's.
import { bytes, heights, frameMath } from './cavern.js';

export const RR = 5000, WALL = 320, HALF = 450;
export const ROOF = [[-450, 320], [-310, 414], [-130, 450], [130, 450], [310, 414], [450, 320]];   // the glass roof across the ring, [x, height]
export const CODES = ['desert', 'rough', 'fairway', 'fringe', 'fringe', 'tee', 'sand', 'firstcut', 'water', 'water'];
export const circ = d => d * d / (RR + Math.sqrt(RR * RR - d * d));

export async function loadRing(url) {
  const [ib, land, pb] = await Promise.all(['index.bin', 'land.bin', 'props.bin'].map(n => bytes(url(n))));
  const M = JSON.parse(new TextDecoder().decode(ib)), [X0, Y0, W, H] = M.map, n = W * H;
  const G = heights(land, 0, W, H), kS = land.subarray(n * 2, n * 3), kc = land.slice(n * 3, n * 4), kind = kc.map(v => v & 127);   // kc: 128 marks a square drawn as a clean wall instead
  const idx = (X, Y) => Math.min(H - 1, Math.max(0, Math.round(Y - Y0))) * W + Math.min(W - 1, Math.max(0, Math.round(X - X0)));
  const inP = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
  for (const d of M.decks) d.b = [Math.min(...d.p.map(p => p[0])), Math.min(...d.p.map(p => p[1])), Math.max(...d.p.map(p => p[0])), Math.max(...d.p.map(p => p[1]))];
  const deckAt = (X, Y) => M.decks.find(d => X >= d.b[0] && Y >= d.b[1] && X <= d.b[2] && Y <= d.b[3] && inP(d.p, X, Y)) || null;
  // a hung green's own surface over its plane, millimetres every metre
  const over = ([x0, y0, w, h, v], X, Y) => { const x = Math.min(w - 1.001, Math.max(0, X - x0)), y = Math.min(h - 1.001, Math.max(0, Y - y0)), i = x | 0, j = y | 0, p = x - i, q = y - j, k = j * w + i; return ((v[k] * (1 - p) + v[k + 1] * p) * (1 - q) + (v[k + w] * (1 - p) + v[k + w + 1] * p) * q) / 1000; };
  // the ground's height over the ring's floor, the hung lawns included
  const hAt = (X, Y) => {
    const d = deckAt(X, Y); if (d) return d.z + d.gx * (X - d.c[0]) + d.gy * (Y - d.c[1]) + (d.s ? over(d.s, X, Y) : 0);
    const x = Math.min(W - 1.001, Math.max(0, X - X0)), y = Math.min(H - 1.001, Math.max(0, Y - Y0)), i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * W + i;
    return ((G[k] * (1 - u) + G[k + 1] * u) * (1 - v) + (G[k + W] * (1 - u) + G[k + W + 1] * u) * v) / 100 - 40;
  };
  const [o, m, o2] = M.props.tree, q = new Uint16Array(pb.buffer, pb.byteOffset + o, m * 6), b = pb.subarray(o2, o2 + m * 2), trees = [];
  for (let i = 0; i < m; i++) trees.push({ x: q[i] / 30 + X0, y: q[m + i] / 30 + Y0, z: q[2 * m + i] / 100 - 40, turn: q[3 * m + i] / 10000, s: q[4 * m + i] / 1000, w: q[5 * m + i] / 1000, k: b[i], c: b[m + i] / 255 });
  return { M, X0, Y0, W, H, G, kS, kind, kc, hAt, idx, deckAt, trees, bytes: name => bytes(url(name)), url };
}

export const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
// metres from a spot (land axes) to the hole's lines and tees
export function nearHole(C, k) {
  const L = C.M.lines[k], T = C.M.tees[k];
  return (x, y) => { let d = 1e9; for (let i = 1; i < L.length; i++) d = Math.min(d, segD(x, y, L[i - 1], L[i])); for (const t of T) d = Math.min(d, segD(x, y, t, L[1])); return d; };
}

function field(C, h) {
  const { toCourse } = frameMath(h.frame), P = [...h.line, ...h.targets.filter(t => !t.pin).map(t => [t.x, t.z]), ...Object.values(h.tees), h.tips.tee], xs = P.map(p => p[0]), zs = P.map(p => p[1]), m = 130, base = h.frame.base, yb = h.frame.at[1];
  const x0 = Math.floor(Math.min(...xs) - m), z0 = Math.floor(Math.min(...zs) - m), nx = Math.ceil(Math.max(...xs) + m) - x0 + 1, nz = Math.ceil(Math.max(...zs) + m) - z0 + 1, hs = new Float32Array(nx * nz), s = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const [X, Y] = toCourse(x0 + i, z0 + j), k = j * nx + i; hs[k] = C.hAt(X, Y) + circ(Y - yb) - base; s[k] = C.kS[C.idx(X, Y)]; }
  return { x0, z0, cell: 1, nx, nz, h: hs, s, m: s, codes: CODES, ready: true };
}

// the gate's legs, the glasshouse, the cradle's frame, the clubhouse and the rim walls: a ball that hits one often drops at its foot
function world(C, h) {
  const { toCourse, vecToHole } = frameMath(h.frame), base = h.frame.base, yb = h.frame.at[1], near = nearHole(C, h.n - 1);
  const mine = C.M.solids.map(b => ({ c: b.slice(0, 3), a: [b.slice(3, 6), b.slice(6, 9), b.slice(9, 12)], e: b.slice(12, 15), r: Math.hypot(b[12], b[13], b[14]) })).filter(b => near(b.c[0], b.c[1]) < 160 + b.r);
  const out = (nx, ny, nz, soak) => { const [a, b] = vecToHole(nx, ny), n = [a, nz, b]; n.soak = soak; return n; };
  return {
    levels: null,
    rock: () => ({
      solidAt(x, y, z) {
        const [X, Y] = toCourse(x, z); if (Math.abs(X) > HALF - 0.6) return out(X > 0 ? -1 : 1, 0, 0, 0.45);
        const Z = y + base - circ(Y - yb);
        for (const b of mine) {
          const dx = X - b.c[0], dy = Y - b.c[1], dz = Z - b.c[2]; if (dx * dx + dy * dy + dz * dz > b.r * b.r) continue;
          let best = 1e9, n = null;
          for (let i = 0; i < 3; i++) { const q = dx * b.a[i][0] + dy * b.a[i][1] + dz * b.a[i][2], o = b.e[i] - Math.abs(q); if (o < 0) { n = null; break; } if (o < best) { best = o; const s = Math.sign(q) || 1; n = b.a[i].map(v => v * s); } }
          if (n) return out(n[0], n[1], n[2], n[2] > 0.6 ? 0 : 0.4);
        }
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
  lazy('plants', () => {   // the trees near the play, as they are drawn, knock a ball down
    const near = nearHole(C, h.n - 1), { toHole } = frameMath(h.frame);
    return C.trees.filter(t => near(t.x, t.y) < 110).map(t => { const [x, z] = toHole(t.x, t.y), K = C.M.kinds[t.k]; return { type: 'broad', x, z, h: K.h * t.s, cr: K.r * t.w * 0.94, low: K.low / K.h, tr: 0.36 * t.s }; });
  });
  return h;
}
// on the hull's glass or the glass along the rim (all the water on the course that isn't the lake or a pool)
export const isGlass = (C, h, x, z) => { const [X, Y] = frameMath(h.frame).toCourse(x, z), k = C.idx(X, Y); return C.kS[k] === 8 && C.kind[k] !== 3; };
