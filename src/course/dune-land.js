// The Buried Kingdom's land as the ball meets it: the ground, what each metre plays as, and the ruins standing on it, read
// from assets/dune/*.bin (written by tools/buriedkingdom/dune/bake.py). Pure (no DOM, no Three.js): the ball, the tests and
// the drawing all use the same maps.
//
// Land axes: X runs with the wind (true west), Y is true south, Z up, metres; 0 is the river. A hole's frame is cavern.js
// frameMath's; hole.heading is the true bearing.
import { bytes, heights, frameMath } from './cavern.js';

export const CODES = ['desert', 'rough', 'fairway', 'fringe', 'fringe', 'tee', 'sand', 'firstcut', 'water', 'waste'];   // 9: firm sand

export async function loadDune(url) {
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
  return { M, X0, Y0, W, H, G, kS, kind, hAt, idx, props, bytes: name => bytes(url(name)), url };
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

// columns, statues, gates and beams: solid, and a ball that hits one drops at its foot 45% of the time
function world(C, h) {
  const { toCourse, vecToHole } = frameMath(h.frame), base = h.frame.base, near = nearHole(C, h.n - 1);
  const mine = [...C.M.boxes.map(([x, y, w, d, a, hi]) => ({ x, y, w: w / 2, d: d / 2, c: Math.cos(a), s: Math.sin(a), hi, r: Math.hypot(w, d) / 2 })), ...C.M.cols.map(([x, y, r, hi]) => ({ x, y, round: r, hi, r }))].filter(b => near(b.x, b.y) < 160 + b.r);
  const wall = (nx, ny, nz) => { const [a, b] = vecToHole(nx, ny), l = Math.hypot(a, b, nz), n = [a / l, nz / l, b / l]; n.soak = 0.45; return n; };
  return {
    levels: null,
    rock: () => ({
      solidAt(x, y, z) {
        const [X, Y] = toCourse(x, z), Z = y + base;
        for (const b of mine) {
          const dx = X - b.x, dy = Y - b.y; if (Z > b.hi || dx * dx + dy * dy > b.r * b.r) continue;
          const lid = b.hi - Z < 0.9 ? 1.2 : 0;   // on top of one: up and off it, never at rest there
          if (b.round) { const l = Math.hypot(dx, dy) || 1; return wall(dx / l || 1, dy / l, lid); }
          const u = dx * b.c + dy * b.s, v = -dx * b.s + dy * b.c, ou = b.w - Math.abs(u), ov = b.d - Math.abs(v); if (ou < 0 || ov < 0) continue;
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
  lazy('plants', () => {   // palms, as they are drawn: a ball flies under the crown
    const near = nearHole(C, h.n - 1), { toHole } = frameMath(h.frame), P = C.props.palm, out = [];
    for (let i = 0; i < P.length; i += 8) { if (near(P[i], P[i + 1]) > 110) continue; const [a, b] = toHole(P[i], P[i + 1]); out.push({ type: 'palm', x: a, z: b, h: P[i + 4] + 1.2, cr: 2.7 * P[i + 5], low: 0.78, tr: 0.36 }); }
    return out;
  });
  return h;
}

// a ball that has run down the dune's face or off the pyramid can be too far under the green to climb back: the game offers a
// drop (one stroke) at the last good ground it crossed, 4 m back toward where it was hit. path: [{ w: { x, y, z } }]
export function climbBack(h, T, path, from, end) {
  const pinY = T.groundAt(h.pin[0], h.pin[1]); if (pinY - end.y < 9) return null;
  for (let i = path.length - 1; i >= 0; i--) {
    const p = path[i].w || path[i], g = T.groundAt(p.x, p.z), s = T.surfaceAt(p.x, p.z); if (g === null || g < end.y + 7 || !(s === 'fairway' || s === 'fringe' || s === 'firstcut' || s === 'green' || s === 'rough' || s === 'waste' || s === 'tee')) continue;
    const q = T.slopeAt(p.x, p.z, 1.5); if (Math.hypot(q.x, q.z) > 0.28) continue;
    const dx = from.x - p.x, dz = from.z - p.z, l = Math.hypot(dx, dz) || 1, b = { x: p.x + dx / l * 4, z: p.z + dz / l * 4 }, y = T.groundAt(b.x, b.z), e = T.slopeAt(b.x, b.z, 1.5);
    if (y === null || y < end.y + 6 || Math.hypot(e.x, e.z) > 0.28) return { x: from.x, y: from.y, z: from.z }; return { ...b, y };
  }
  return null;
}
