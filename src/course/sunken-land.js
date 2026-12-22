// The sunken city as the ball meets it (The Reclaim: Sunken City): the ground, the decks that lie across the gaps (the
// fallen tower, bridge ends, flooded roofs, the overpass), the roofs of the buildings, and what each metre plays as, read
// from assets/sunken/*.bin (written by tools/reclaim/sunken/bake.py). Pure (no DOM, no Three.js): the ball, the tests and
// the drawing all use the same maps.
//
// Course axes: X east, Y north, Z up, metres, 0 = about street level. A hole's frame is cavern.js frameMath's.
//
// There can be three levels over one spot: the ground, a deck over it, a roof. The hole's field is the deck where there is
// one, else the ground. With a height y, a ball is on the highest level it isn't under: so a roof plays (hit off it, or
// roll off it), a ball under a bridge is on the ground there, and everything between is wall.
import { bytes, heights, frameMath } from './cavern.js';

export const CODES = ['desert', 'rough', 'fairway', 'fringe', 'fringe', 'tee', 'sand', 'firstcut', 'water', 'water'];   // 9: the gorge, lost
const STEP = 0.6;   // how far under a level's top a ball may be and still be on it (one step of a fast fall)

export async function loadSunken(url) {
  const [ib, land, pb] = await Promise.all(['index.bin', 'land.bin', 'props.bin'].map(n => bytes(url(n))));
  const M = JSON.parse(new TextDecoder().decode(ib)), [X0, Y0, W, H] = M.map, n = W * H;
  const G = heights(land, 0, W, H), T = heights(land, n * 2, W, H), R = heights(land, n * 4, W, H);
  const kG = land.subarray(n * 6, n * 7), kT = land.subarray(n * 7, n * 8), thick = land.subarray(n * 8, n * 9);
  const hAt = (F, X, Y) => {
    const x = Math.min(W - 1.001, Math.max(0, X - X0)), y = Math.min(H - 1.001, Math.max(0, Y - Y0)), i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * W + i;
    return ((F[k] * (1 - u) + F[k + 1] * u) * (1 - v) + (F[k + W] * (1 - u) + F[k + W + 1] * u) * v) / 100 - 40;
  };
  const idx = (X, Y) => Math.min(H - 1, Math.max(0, Math.round(Y - Y0))) * W + Math.min(W - 1, Math.max(0, Math.round(X - X0)));
  const props = {};
  for (const k in M.props) {   // [x, y, z, turn, size, size 2, kind, chance] a thing
    const [o, m, o2] = M.props[k], q = new Uint16Array(pb.buffer, pb.byteOffset + o, m * 6), b = pb.subarray(o2, o2 + m * 2), L = new Float32Array(m * 8);
    for (let i = 0; i < m; i++) { L[i * 8] = q[i] / 39 + X0; L[i * 8 + 1] = q[m + i] / 39 + Y0; L[i * 8 + 2] = q[2 * m + i] / 100 - 40; L[i * 8 + 3] = q[3 * m + i] / 10000; L[i * 8 + 4] = q[4 * m + i] / 1000; L[i * 8 + 5] = q[5 * m + i] / 1000; L[i * 8 + 6] = b[i]; L[i * 8 + 7] = b[m + i] / 255; }
    props[k] = L;
  }
  return { M, X0, Y0, W, H, G, T, R, kG, kT, thick, hAt, idx, props, roof: q => (R[q] ? R[q] / 100 - 40 : null), bytes: name => bytes(url(name)), url };
}

export const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
// metres from a spot (course axes) to the hole's lines and tees
export function nearHole(C, k) {
  const L = C.M.lines[k], T = C.M.tees[k];
  return (x, y) => { let d = 1e9; for (let i = 1; i < L.length; i++) d = Math.min(d, segD(x, y, L[i - 1], L[i])); for (const t of T) d = Math.min(d, segD(x, y, t, L[1])); return d; };
}

function field(C, h) {
  const { toCourse } = frameMath(h.frame), P = [...h.line, ...Object.values(h.tees)], xs = P.map(p => p[0]), zs = P.map(p => p[1]), m = 130, base = h.frame.base;
  const x0 = Math.floor(Math.min(...xs) - m), z0 = Math.floor(Math.min(...zs) - m), nx = Math.ceil(Math.max(...xs) + m) - x0 + 1, nz = Math.ceil(Math.max(...zs) + m) - z0 + 1, hs = new Float32Array(nx * nz), s = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const [X, Y] = toCourse(x0 + i, z0 + j), k = j * nx + i; hs[k] = C.hAt(C.T, X, Y) - base; s[k] = C.kT[C.idx(X, Y)]; }
  return { x0, z0, cell: 1, nx, nz, h: hs, s, m: s, codes: CODES, ready: true };
}

function world(C, h) {
  const { toCourse, vecToHole } = frameMath(h.frame), base = h.frame.base;
  // the level a ball at height y is on, where that isn't the one the field has there
  const other = (x, z, y) => {
    const [X, Y] = toCourse(x, z), q = C.idx(X, Y), Z = y + base + STEP, r = C.R[q];
    if (r && Z >= r / 100 - 40) return { roof: r / 100 - 40 };
    if (C.thick[q] && Z < C.hAt(C.T, X, Y)) return { X, Y, q };
    return null;
  };
  const levels = {
    groundAt: (x, z, y) => { const o = other(x, z, y); return o ? (o.roof !== undefined ? o.roof : C.hAt(C.G, o.X, o.Y)) - base : null; },
    surfaceAt: (x, z, y) => { const o = other(x, z, y); return o ? (o.roof !== undefined ? 'desert' : CODES[C.kG[o.q]]) : null; },
  };
  // the way out of a wall: toward the nearest spot (within 24 m) that isn't building
  const outOf = (X, Y, Z) => {
    for (let r = 1; r < 25; r += r < 6 ? 1 : 2) {
      let sx = 0, sy = 0, m = 0;
      for (let a = 0; a < 16; a++) { const c = Math.cos(a * 0.3927), s = Math.sin(a * 0.3927), q = C.R[C.idx(X + c * r, Y + s * r)]; if (!q || q / 100 - 40 < Z) { sx += c; sy += s; m++; } }
      if (m && Math.hypot(sx, sy) > 0.2) { const l = Math.hypot(sx, sy); return [sx / l, sy / l]; }
    }
    return [1, 0];
  };
  const boxes = [...C.M.slabs.map(([x, y, w, d, a, hi, lo]) => ({ x, y, w: Math.max(w, 1.4) / 2, d: d / 2, c: Math.cos(a), s: Math.sin(a), lo, hi })), ...C.M.cols.map(([x, y, r, hi]) => ({ x, y, w: r, d: r, c: 1, s: 0, lo: -40, hi }))];
  const near = nearHole(C, h.n - 1), mine = boxes.filter(b => near(b.x, b.y) < 160);
  const wall = (nx, ny, nz, soak) => { const [a, b] = vecToHole(nx, ny), n = [a, nz, b]; n.soak = soak; return n; };
  const rock = () => ({
    solidAt(x, y, z) {
      const [X, Y] = toCourse(x, z), Z = y + base, q = C.idx(X, Y), r = C.R[q];
      if (r && Z < r / 100 - 40 - STEP && Z > C.hAt(C.G, X, Y) - 1) { const o = outOf(X, Y, Z); return wall(o[0], o[1], 0, 0.45); }
      if (C.thick[q]) { const t = C.hAt(C.T, X, Y); if (Z < t - STEP && Z > t - C.thick[q] / 10) return wall(0, 0, -1, 0.1); }   // up into the underside of a deck
      for (const b of mine) {
        if (Z < b.lo || Z > b.hi) continue; const dx = X - b.x, dy = Y - b.y, u = dx * b.c + dy * b.s, v = -dx * b.s + dy * b.c, ou = b.w - Math.abs(u), ov = b.d - Math.abs(v); if (ou < 0 || ov < 0) continue;
        if (Z - b.lo < Math.min(ou, ov)) return wall(0, 0, -1, 0.1);
        return ou < ov ? wall(Math.sign(u) * b.c, Math.sign(u) * b.s, 0, 0.3) : wall(-Math.sign(v) * b.s, Math.sign(v) * b.c, 0, 0.3);
      }
      return null;
    },
    ceilingAt: () => null,
  });
  return { levels, rock };
}

// what a hole takes from the city, worked out when it is first asked for
export function dressHole(C, h) {
  const lazy = (k, f) => { let v; Object.defineProperty(h, k, { enumerable: true, configurable: true, get: () => (v ||= f()) }); };
  lazy('field', () => field(C, h));
  Object.defineProperty(h, 'solidWorld', { enumerable: false, value: world(C, h) });
  // the trees near the play, as they are drawn (sunken-world.js), knock a ball down
  lazy('plants', () => {
    const near = nearHole(C, h.n - 1), { toHole } = frameMath(h.frame), P = C.props.tree, out = [];
    for (let i = 0; i < P.length; i += 8) {
      const x = P[i], y = P[i + 1]; if (near(x, y) > 110 || C.R[C.idx(x, y)]) continue;
      const [a, b] = toHole(x, y), H = P[i + 4]; out.push({ type: 'broad', x: a, z: b, h: H, cr: P[i + 5] * 0.4, low: 0.34, tr: 0.03 * P[i + 5] });
    }
    return out;
  });
  return h;
}
export const isLost = (C, h, x, z) => { const [X, Y] = frameMath(h.frame).toCourse(x, z); return C.kG[C.idx(X, Y)] === 9 || (C.kG[C.idx(X, Y)] === 8 && C.G[C.idx(X, Y)] < 700); };   // the river is at the bottom of the gorge
