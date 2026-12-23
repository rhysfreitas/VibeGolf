// Cloudrest, land first, as the ball meets it: the folded wall of stone, the river, the terraces, what each metre plays as, and
// what stands on it (the arch over the 7th, the monastery's walls and halls, the pines), read from assets/fold/*.bin (written by
// tools/cloudrest/fold/bake.py). Pure (no DOM, no Three.js): the ball, the tests and the drawing all use the same maps.
//
// Land axes: X (true west), Y (true south), Z up, metres; 0 is the river. A hole's frame is cavern.js frameMath's.
import { bytes, heights, frameMath } from './cavern.js';
import { segD } from './reach-land.js';

export const CODES = ['desert', 'rough', 'fairway', 'fringe', 'pot', 'tee', 'sand', 'firstcut', 'water', 'waste', 'rough', 'rough', 'sand', 'void', 'void'];   // 0 rock; 9 gravel; 10 the open hillside; 11 tea; 12 the court's raked gravel; 13 too far under or over this hole's own grass; 14 the cloud

export async function loadFold(url) {
  const [ib, land, pb] = await Promise.all(['index.bin', 'land.bin', 'props.bin'].map(n => bytes(url(n))));
  const M = JSON.parse(new TextDecoder().decode(ib)), [X0, Y0, W, H] = M.map, n = W * H;
  const G = heights(land, 0, W, H), kS = land.subarray(n * 2, n * 3), kind = land.subarray(n * 3, n * 4);
  const hAt = (X, Y) => {
    const x = Math.min(W - 1.001, Math.max(0, X - X0)), y = Math.min(H - 1.001, Math.max(0, Y - Y0)), i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * W + i;
    return ((G[k] * (1 - u) + G[k + 1] * u) * (1 - v) + (G[k + W] * (1 - u) + G[k + W + 1] * u) * v) / 100 - 40;
  };
  const idx = (X, Y) => Math.min(H - 1, Math.max(0, Math.round(Y - Y0))) * W + Math.min(W - 1, Math.max(0, Math.round(X - X0)));
  const props = {};
  for (const k in M.props) {   // [x, y, z, turn, size, size 2, kind, tone] a plant
    const [o, m, o2] = M.props[k], q = new Uint16Array(pb.buffer, pb.byteOffset + o, m * 6), b = pb.subarray(o2, o2 + m * 2), L = new Float32Array(m * 8);
    for (let i = 0; i < m; i++) { L[i * 8] = q[i] / 30 + X0; L[i * 8 + 1] = q[m + i] / 30 + Y0; L[i * 8 + 2] = q[2 * m + i] / 100 - 40; L[i * 8 + 3] = q[3 * m + i] / 10000; L[i * 8 + 4] = q[4 * m + i] / 1000; L[i * 8 + 5] = q[5 * m + i] / 1000; L[i * 8 + 6] = b[i]; L[i * 8 + 7] = b[m + i] / 255; }
    props[k] = L;
  }
  return { M, X0, Y0, W, H, G, kS, kind, hAt, idx, props, bytes: name => bytes(url(name)), url };
}

// metres from a spot (land axes) to the hole's lines and tees
export function nearHole(C, k) {
  const L = C.M.lines[k], T = C.M.tees[k];
  return (x, y) => { let d = 1e9; for (let i = 1; i < L.length; i++) d = Math.min(d, segD(x, y, L[i - 1], L[i])); for (const t of T) d = Math.min(d, segD(x, y, t, L[1])); return d; };
}

const UNDER = 11, OVER = 15, REACH = 48;   // metres under or over the hole's own grass within REACH of a spot: beyond that a ball there is gone
function field(C, h) {
  const { toCourse } = frameMath(h.frame), P = [...h.line, ...h.targets.filter(t => !t.pin).map(t => [t.x, t.z]), ...Object.values(h.tees), h.tips.tee], xs = P.map(p => p[0]), zs = P.map(p => p[1]), m = 130, base = h.frame.base, near = nearHole(C, h.n - 1);
  const x0 = Math.floor(Math.min(...xs) - m), z0 = Math.floor(Math.min(...zs) - m), nx = Math.ceil(Math.max(...xs) + m) - x0 + 1, nz = Math.ceil(Math.max(...zs) + m) - z0 + 1, hs = new Float32Array(nx * nz), s = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const [X, Y] = toCourse(x0 + i, z0 + j), k = j * nx + i; hs[k] = C.hAt(X, Y) - base; s[k] = C.kS[C.idx(X, Y)]; }
  // the lowest and highest of the hole's own grass round every spot, on a 4 m grid
  const S = 4, w = Math.ceil(nx / S), t = Math.ceil(nz / S), lo = new Float32Array(w * t).fill(1e9), hi = new Float32Array(w * t).fill(-1e9), r = REACH / S | 0;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, c = s[k]; if (c !== 2 && c !== 3 && c !== 5 && c !== 6) continue; const [X, Y] = toCourse(x0 + i, z0 + j); if (near(X, Y) > 62) continue; const q = (j / S | 0) * w + (i / S | 0); if (hs[k] < lo[q]) lo[q] = hs[k]; if (hs[k] > hi[q]) hi[q] = hs[k]; }
  const spread = (a, f, bad) => { const b = new Float32Array(w * t); for (let j = 0; j < t; j++) for (let i = 0; i < w; i++) { let v = bad; for (let e = Math.max(0, i - r); e <= Math.min(w - 1, i + r); e++) v = f(v, a[j * w + e]); b[j * w + i] = v; } const c = new Float32Array(w * t); for (let i = 0; i < w; i++) for (let j = 0; j < t; j++) { let v = bad; for (let e = Math.max(0, j - r); e <= Math.min(t - 1, j + r); e++) v = f(v, b[e * w + i]); c[j * w + i] = v; } return c; };
  const L = spread(lo, Math.min, 1e9), U = spread(hi, Math.max, -1e9); let l0 = 1e9, u0 = -1e9; for (let q = 0; q < lo.length; q++) { l0 = Math.min(l0, lo[q]); u0 = Math.max(u0, hi[q]); }   // with none of it near, the whole hole's
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, q = (j / S | 0) * w + (i / S | 0); if (s[k] === 14) continue; const near = L[q] < 1e8; if (hs[k] < (near ? L[q] : l0) - UNDER || hs[k] > (near ? U[q] : u0) + OVER) s[k] = 13; }
  return { x0, z0, cell: 1, nx, nz, h: hs, s, m: s, codes: CODES, ready: true };
}

// the arch over the 7th as seven layers, each opening wider than the last toward the front; walls and halls as turned boxes
function world(C, h) {
  const { toCourse, vecToHole } = frameMath(h.frame), base = h.frame.base, near = nearHole(C, h.n - 1), V = C.M.vault, K = V.F.length - 1, arch = near(-672 - V.cx, -20 - V.F[K]) < 260;
  const boxes = C.M.boxes.map(([x, y, w, d, a, hi]) => ({ x, y, w: w / 2, d: d / 2, c: Math.cos(a), s: Math.sin(a), hi, r: Math.hypot(w, d) / 2 })).filter(b => near(b.x, b.y) < 160 + b.r);
  const wall = (nx, ny, nz) => { const [a, b] = vecToHole(nx, ny), l = Math.hypot(a, b, nz), n = [a / l, nz / l, b / l]; n.soak = 0.45; return n; };
  return {
    levels: null,
    rock: () => ({
      solidAt(x, y, z) {
        const [X, Y] = toCourse(x, z), Z = y + base;
        if (arch) {
          const p = -672 - X - V.cx, q = -20 - Y;   // the arch was drawn facing the other way
          if (q > V.F[K] && q < 610 && Math.abs(p) < 125 && Z < 196 - 0.0035 * p * p) {
            let i = K; while (i > 0 && q >= V.F[i - 1]) i--;
            const u = p / V.A[i], v = Math.max(-0.2, (Z - V.zf) / V.B[i]), r = Math.hypot(u, v);
            if (r > 1) { const deep = (r - 1) * V.A[i], front = q - V.F[i]; return front < deep ? wall(0, 1, 0) : wall(u / r, 0, -v / r); }
          }
        }
        for (const b of boxes) {
          const dx = X - b.x, dy = Y - b.y; if (Z > b.hi || dx * dx + dy * dy > b.r * b.r) continue;
          const lid = b.hi - Z < 0.9 ? 1.2 : 0, u = dx * b.c + dy * b.s, v = -dx * b.s + dy * b.c, ou = b.w - Math.abs(u), ov = b.d - Math.abs(v); if (ou < 0 || ov < 0) continue;   // lid: up and off a wall or a roof, never at rest there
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
  lazy('plants', () => {   // the pines near the play, where they are drawn
    const near = nearHole(C, h.n - 1), { toHole } = frameMath(h.frame), out = [];
    for (const kd of ['pine', 'face']) { const P = C.props[kd]; for (let i = 0; i < P.length; i += 8) { if (near(P[i], P[i + 1]) > 110) continue; const H = P[i + 4], t = P[i + 3], [a, b] = toHole(P[i] + Math.cos(t) * H * 0.12, P[i + 1] + Math.sin(t) * H * 0.12); out.push({ type: 'broad', x: a, z: b, h: H, cr: H * 0.33, low: 0.36, tr: 0.022 * H }); } }
    return out;
  });
  return h;
}
// what became of a ball that came to rest off the course: null, or the word for it
export const gone = (C, h, x, z, from) => { const [X, Y] = frameMath(h.frame).toCourse(x, z), k = C.idx(X, Y); return C.kS[k] === 14 ? 'Into the clouds' : C.kS[k] === 8 ? (C.G[k] / 100 - 40 < 1 ? 'In the river' : 'In the water') : C.G[k] / 100 - 40 - h.frame.base > from ? 'Lost up on the rock' : 'Over the edge'; };
