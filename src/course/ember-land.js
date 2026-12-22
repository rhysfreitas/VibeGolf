// The volcano as the ball meets it (Emberfell): one height map with its basalt columns in it, and what each metre plays as, read
// from assets/emberfell/*.bin (written by tools/emberfell/bake.py). Pure (no DOM, no Three.js): the ball, the tests and the
// drawing all use the same maps. Course axes: X east, Y north, Z up, metres, 0 = the sea. A hole's frame is cavern.js frameMath's.
import { bytes, heights, frameMath } from './cavern.js';

// 0 rock, 1 rough, 2 fairway, 3 fringe, 4 green, 5 tee, 6 sand, 7 first cut, 8 lava, 9 the sea, 10 a skylight, 11 the black beach, 12 the vent, 13 too far below the hole to come back from (hole.low)
export const CODES = ['desert', 'rough', 'fairway', 'fringe', 'fringe', 'tee', 'sand', 'firstcut', 'water', 'water', 'water', 'waste', 'water', 'water'];

export async function loadEmber(url) {
  const [ib, land, pb] = await Promise.all(['index.bin', 'land.bin', 'props.bin'].map(n => bytes(url(n))));
  const M = JSON.parse(new TextDecoder().decode(ib)), [X0, Y0, W, H] = M.map, n = W * H;
  const G = heights(land, 0, W, H), k = land.subarray(n * 2, n * 3), col = land.subarray(n * 3, n * 4);
  const hAt = (X, Y) => {
    const x = Math.min(W - 1.001, Math.max(0, X - X0)), y = Math.min(H - 1.001, Math.max(0, Y - Y0)), i = x | 0, j = y | 0, u = x - i, v = y - j, q = j * W + i;
    return ((G[q] * (1 - u) + G[q + 1] * u) * (1 - v) + (G[q + W] * (1 - u) + G[q + W + 1] * u) * v) / 100 - 40;
  };
  const idx = (X, Y) => Math.min(H - 1, Math.max(0, Math.round(Y - Y0))) * W + Math.min(W - 1, Math.max(0, Math.round(X - X0)));
  const props = {};
  for (const kd in M.props) {   // [x, y, z, turn, size, size 2, kind, chance] a thing
    const [o, m, o2] = M.props[kd], q = new Uint16Array(pb.slice(o, o + m * 12).buffer), b = pb.subarray(o2, o2 + m * 2), L = new Float32Array(m * 8);
    for (let i = 0; i < m; i++) { L[i * 8] = q[i] / 25 + X0; L[i * 8 + 1] = q[m + i] / 25 + Y0; L[i * 8 + 2] = q[2 * m + i] / 100 - 40; L[i * 8 + 3] = q[3 * m + i] / 10000; L[i * 8 + 4] = q[4 * m + i] / 1000; L[i * 8 + 5] = q[5 * m + i] / 1000; L[i * 8 + 6] = b[i]; L[i * 8 + 7] = b[m + i] / 255; }
    props[kd] = L;
  }
  return { M, X0, Y0, W, H, G, k, col, hAt, idx, props, bytes: name => bytes(url(name)), url };
}

export const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
// metres from a spot (course axes) to the hole's lines and tees
export function nearHole(C, n) {
  const L = C.M.lines[n], T = C.M.tees[n];
  return (x, y) => { let d = 1e9; for (let i = 1; i < L.length; i++) d = Math.min(d, segD(x, y, L[i - 1], L[i])); for (const t of T) d = Math.min(d, segD(x, y, t, L[1])); return d; };
}

function field(C, h) {
  const { toCourse } = frameMath(h.frame), P = [...h.line, ...Object.values(h.tees)], xs = P.map(p => p[0]), zs = P.map(p => p[1]), m = 150, base = h.frame.base;
  const x0 = Math.floor(Math.min(...xs) - m), z0 = Math.floor(Math.min(...zs) - m), nx = Math.ceil(Math.max(...xs) + m) - x0 + 1, nz = Math.ceil(Math.max(...zs) + m) - z0 + 1, hs = new Float32Array(nx * nz), s = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const [X, Y] = toCourse(x0 + i, z0 + j), q = j * nx + i; hs[q] = C.hAt(X, Y) - base; s[q] = codeAt(C, h, x0 + i, z0 + j); }
  return { x0, z0, cell: 1, nx, nz, h: hs, s, m: s, codes: CODES, ready: true };
}

// what a hole takes from the mountain, worked out when it is first asked for
export function dressHole(C, h) {
  const lazy = (k, f) => { let v; Object.defineProperty(h, k, { enumerable: true, configurable: true, get: () => (v ||= f()) }); };
  lazy('field', () => field(C, h));
  lazy('plants', () => {   // the trees near the play, as they are drawn (ember-world.js), knock a ball down
    const near = nearHole(C, h.n - 1), { toHole } = frameMath(h.frame), P = C.props.tree, out = [];
    for (let i = 0; i < P.length; i += 8) { const x = P[i], y = P[i + 1]; if (near(x, y) > 110) continue; const [a, b] = toHole(x, y); out.push({ type: 'broad', x: a, z: b, h: P[i + 4], cr: P[i + 5] * 0.4, low: 0.34, tr: 0.03 * P[i + 5] }); }
    return out;
  });
  return h;
}
// what a spot plays as on this hole: what the mountain has there, or (13) lost, off the edge of a hole that stands high over it
export const codeAt = (C, h, x, z) => { const k = C.idx(...frameMath(h.frame).toCourse(x, z)), c = C.k[k]; return h.low && c !== 12 && C.G[k] < (h.low + 40) * 100 ? 13 : c; };
