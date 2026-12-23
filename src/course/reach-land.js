// Wrecker's Reach as the ball meets it: the spit, the reef, the harbour, what each metre plays as, and what stands on it (hulls,
// masts, buildings, dune grass), read from assets/reach/*.bin (written by tools/wreckersreach/reef/bake.py). Pure (no DOM, no
// Three.js): the ball, the tests and the drawing all use the same maps.
//
// Land axes: X east, Y north, Z up, metres; 0 is the sea. A hole's frame is cavern.js frameMath's.
import { bytes, heights, frameMath } from './cavern.js';
import { setWreck } from './reach-wreck.js';

export const CODES = ['desert', 'rough', 'fairway', 'fringe', 'pot', 'tee', 'sand', 'firstcut', 'water', 'waste', 'beach', 'tussock'];   // 0: rock, stone or timber; 6: blowouts and the harbour's pits; 9: bare dune

export async function loadReach(url) {
  const [ib, land, pb] = await Promise.all(['index.bin', 'land.bin', 'props.bin'].map(n => bytes(url(n))));
  const M = JSON.parse(new TextDecoder().decode(ib)), [X0, Y0, W, H] = M.map, n = W * H;
  const G = heights(land, 0, W, H), kS = land.subarray(n * 2, n * 3), kind = land.subarray(n * 3, n * 4);
  const hAt = (X, Y) => {
    const x = Math.min(W - 1.001, Math.max(0, X - X0)), y = Math.min(H - 1.001, Math.max(0, Y - Y0)), i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * W + i;
    return ((G[k] * (1 - u) + G[k + 1] * u) * (1 - v) + (G[k + W] * (1 - u) + G[k + W + 1] * u) * v) / 100 - 40;
  };
  const idx = (X, Y) => Math.min(H - 1, Math.max(0, Math.round(Y - Y0))) * W + Math.min(W - 1, Math.max(0, Math.round(X - X0)));
  const props = {};
  for (const k in M.props) {   // [x, y, z, turn, size, size 2, kind, chance] a thing
    const [o, m, o2] = M.props[k], q = new Uint16Array(pb.buffer, pb.byteOffset + o, m * 6), b = pb.subarray(o2, o2 + m * 2), L = new Float32Array(m * 8);
    for (let i = 0; i < m; i++) { L[i * 8] = q[i] / 30 + X0; L[i * 8 + 1] = q[m + i] / 30 + Y0; L[i * 8 + 2] = q[2 * m + i] / 100 - 40; L[i * 8 + 3] = q[3 * m + i] / 10000; L[i * 8 + 4] = q[4 * m + i] / 1000; L[i * 8 + 5] = q[5 * m + i] / 1000; L[i * 8 + 6] = b[i]; L[i * 8 + 7] = b[m + i] / 255; }
    props[k] = L;
  }
  const C = { M, X0, Y0, W, H, G, kS, kind, hAt, idx, props, bytes: name => bytes(url(name)), url }; setWreck(C); return C;
}

export const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
// metres from a spot (land axes) to the hole's lines and tees
export function nearHole(C, k) {
  const L = C.M.lines[k], T = C.M.tees[k];
  return (x, y) => { let d = 1e9; for (let i = 1; i < L.length; i++) d = Math.min(d, segD(x, y, L[i - 1], L[i])); for (const t of T) d = Math.min(d, segD(x, y, t, L[1])); return d; };
}

function field(C, h) {
  const { toCourse } = frameMath(h.frame), P = [...h.line, ...h.targets.filter(t => !t.pin).map(t => [t.x, t.z]), ...Object.values(h.tees), h.tips.tee], xs = P.map(p => p[0]), zs = P.map(p => p[1]), m = 130, base = h.frame.base;
  const x0 = Math.floor(Math.min(...xs) - m), z0 = Math.floor(Math.min(...zs) - m), nx = Math.ceil(Math.max(...xs) + m) - x0 + 1, nz = Math.ceil(Math.max(...zs) + m) - z0 + 1, hs = new Float32Array(nx * nz), s = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const [X, Y] = toCourse(x0 + i, z0 + j), k = j * nx + i; hs[k] = C.hAt(X, Y) - base; s[k] = C.kS[C.idx(X, Y)]; }
  return { x0, z0, cell: 1, nx, nz, h: hs, s, m: s, codes: CODES, ready: true };
}

// the ship in the cut and the harbour's buildings as turned boxes, masts as leaning poles: solid for the ball
function world(C, h) {
  const { toCourse, vecToHole } = frameMath(h.frame), base = h.frame.base, near = nearHole(C, h.n - 1);
  const boxes = C.M.boxes.map(([x, y, w, d, a, hi, lo = -99]) => ({ lo, x, y, w: w / 2, d: d / 2, c: Math.cos(a), s: Math.sin(a), hi, r: Math.hypot(w, d) / 2 })).filter(b => near(b.x, b.y) < 160 + b.r);
  const caps = C.M.caps.map(([x, y, z, u, v, w, r]) => ({ x, y, z, dx: u - x, dy: v - y, dz: w - z, r, l2: (u - x) ** 2 + (v - y) ** 2 + (w - z) ** 2 })).filter(b => near(b.x, b.y) < 160);
  const wall = (nx, ny, nz) => { const [a, b] = vecToHole(nx, ny), l = Math.hypot(a, b, nz), n = [a / l, nz / l, b / l]; n.soak = 0.45; return n; };
  return {
    levels: null,
    rock: () => ({
      solidAt(x, y, z) {
        const [X, Y] = toCourse(x, z), Z = y + base;
        for (const b of caps) {
          const px = X - b.x, py = Y - b.y, pz = Z - b.z, t = Math.max(0, Math.min(1, (px * b.dx + py * b.dy + pz * b.dz) / b.l2)), u = px - b.dx * t, v = py - b.dy * t, w = pz - b.dz * t, l = Math.hypot(u, v, w);
          if (l < b.r) return l > 0.01 ? wall(u / l, v / l, w / l) : wall(1, 0, 0);
        }
        for (const b of boxes) {
          const dx = X - b.x, dy = Y - b.y; if (Z > b.hi || Z < b.lo || dx * dx + dy * dy > b.r * b.r) continue;
          const lid = b.hi - Z < 0.9 ? 1.2 : 0, u = dx * b.c + dy * b.s, v = -dx * b.s + dy * b.c, ou = b.w - Math.abs(u), ov = b.d - Math.abs(v); if (ou < 0 || ov < 0) continue;   // lid: up and off a deck or a roof, never at rest there
          return ou < ov ? wall(Math.sign(u) * b.c, Math.sign(u) * b.s, lid) : wall(-Math.sign(v) * b.s, Math.sign(v) * b.c, lid);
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
  lazy('plants', () => {   // dune grass where it stands thick (the lie Dune grass): a low ball into it is knocked down
    const near = nearHole(C, h.n - 1), { toHole } = frameMath(h.frame), out = [], S = 3;
    for (let y = 1; y < C.H; y += S) for (let x = 1; x < C.W; x += S) { if (C.kS[y * C.W + x] !== 11) continue; const X = x + C.X0, Y = y + C.Y0; if (near(X, Y) > 100) continue; const [a, b] = toHole(X, Y); out.push({ type: 'tussock', x: a, z: b, h: 1.25, cr: 1.9, low: 0, tr: 0.02 }); }
    return out;
  });
  return h;
}
