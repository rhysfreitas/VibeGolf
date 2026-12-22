// A cave as one solid place (Hollowmere): the rock and the air as a volume, the ground under it and the plateau over it
// as height maps, read from assets/<id>/*.bin (gzipped; written by tools/hollowmere/pack.mjs). Pure (no DOM, no
// Three.js), so the ball, the tests and the drawing all use the same rock.
//
// Course axes here: X east, Y north, Z up, metres, Z 0 = the live river. A hole's frame (x right, y up, -z down the
// line) is a turn and a shift of them: hole.frame = { at: [X, Y], base: Z, dir: [fx, fy] }, dir the way -z points.
const IN_NODE = typeof process !== 'undefined' && !!process.versions?.node && typeof window === 'undefined';

export async function bytes(url) {
  let b;
  if (IN_NODE) { const fs = await import('node:fs'); b = new Uint8Array(fs.readFileSync(url)); }
  else {
    const r = await fetch(url); if (!r.ok) throw new Error(`${url.pathname.split('/').pop()}: ${r.status}`);
    b = new Uint8Array(await r.arrayBuffer());
  }
  if (b[0] !== 0x1f || b[1] !== 0x8b) return b;                 // a server that already unzipped it
  if (IN_NODE) { const z = await import('node:zlib'); return new Uint8Array(z.gunzipSync(b)); }
  if (typeof DecompressionStream === 'undefined') { const { gunzipSync } = await import('../../vendor/fflate/gunzip.js'); return gunzipSync(b); }   // iPhones before iOS 16.4
  return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}

// what each square metre plays as (the pack's codes) -> the engine's surface; 9 = the Deep, the swallow hole and any
// hole in the plateau: lost, a stroke and a drop beside where it went over
export const CODES = ['desert', 'rough', 'fairway', 'fringe', 'fringe', 'tee', 'sand', 'waste', 'water', 'water', 'firstcut'];

export function heights(u, off, W, H) {
  const n = W * H, a = new Uint16Array(n);
  for (let i = 0; i < n; i++) {
    const v = u[off + i] | u[off + n + i] << 8, d = v & 1 ? -((v + 1) >> 1) : v >> 1;
    const w = i % W ? a[i - 1] : 0, s = i >= W ? a[i - W] : w, sw = i % W && i >= W ? a[i - W - 1] : s;
    a[i] = (i % W ? w + s - sw : s) + d;
  }
  return a;
}

// url(name): where a file of the cave is
export async function loadCavern(url) {
  const [ib, land, vol] = await Promise.all(['index.bin', 'land.bin', 'vol.bin'].map(n => bytes(url(n))));
  const M = JSON.parse(new TextDecoder().decode(ib)), [X0, Y0, W, H] = M.map, n = W * H;
  const G = heights(land, 0, W, H), S = heights(land, n * 2, W, H), kG = land.subarray(n * 4, n * 5), kS = land.subarray(n * 5, n * 6), open = land.subarray(n * 6, n * 7);
  const hAt = (F, X, Y) => {
    const x = Math.min(W - 1.001, Math.max(0, X - X0)), y = Math.min(H - 1.001, Math.max(0, Y - Y0)), i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * W + i;
    return ((F[k] * (1 - u) + F[k + 1] * u) * (1 - v) + (F[k + W] * (1 - u) + F[k + W + 1] * u) * v) / 100 - 40;
  };
  const idx = (X, Y) => Math.min(H - 1, Math.max(0, Math.round(Y - Y0))) * W + Math.min(W - 1, Math.max(0, Math.round(X - X0)));
  // metres of air to the nearest rock (negative inside it), clipped at 12
  const [nx, ny, nz] = M.vol.n, [ox, oy, oz] = M.vol.o, vs = M.vol.s;
  const airAt = (X, Y, Z) => {
    const x = (X - ox) / vs, y = (Y - oy) / vs, z = (Z - oz) / vs;
    if (z >= nz - 1) return 12;
    if (x < 0 || y < 0 || z < 0 || x >= nx - 1 || y >= ny - 1) return 3;
    const i = x | 0, j = y | 0, k = z | 0, u = x - i, v = y - j, w = z - k, p = (k * ny + j) * nx + i, q = p + nx * ny;
    const a = (vol[p] * (1 - u) + vol[p + 1] * u) * (1 - v) + (vol[p + nx] * (1 - u) + vol[p + nx + 1] * u) * v;
    const b = (vol[q] * (1 - u) + vol[q + 1] * u) * (1 - v) + (vol[q + nx] * (1 - u) + vol[q + nx + 1] * u) * v;
    return ((a * (1 - w) + b * w) / 255 - 0.5) * 24;
  };
  return { M, X0, Y0, W, H, G, S, kG, kS, open, vol, hAt, idx, airAt, bytes: name => bytes(url(name)) };
}

export function frameMath(F) { // hole frame <-> course axes
  const [fx, fy] = F.dir, rx = fy, ry = -fx, [ax, ay] = F.at;
  return {
    toCourse: (x, z) => [ax + x * rx - z * fx, ay + x * ry - z * fy],
    toHole: (X, Y) => [(X - ax) * rx + (Y - ay) * ry, -((X - ax) * fx + (Y - ay) * fy)],
    vecToHole: (vx, vy) => [vx * rx + vy * ry, -(vx * fx + vy * fy)],
    vecToCourse: (x, z) => [x * rx - z * fx, x * ry - z * fy],
  };
}

// hole.top: the hole plays on the plateau (or starts there): the plateau is its ground wherever it has a floor, and the
// cave below shows through its holes ('lost' when the hole never plays down there: hole.below = false). hole.levels =
// { y, split }: the plateau's ground only north of course Y = y, the cave's south of it (a green under the roof);
// split is the height between the two levels, for a ball whose height is known (twoLevels)
export function cavernField(C, h) {
  const { toCourse } = frameMath(h.frame), P = [...h.line, ...Object.values(h.tees), h.tips?.tee].filter(Boolean), xs = P.map(p => p[0]), zs = P.map(p => p[1]);
  const m = 150, x0 = Math.floor(Math.min(...xs) - m), z0 = Math.floor(Math.min(...zs) - m), nX = Math.ceil(Math.max(...xs) + m) - x0 + 1, nZ = Math.ceil(Math.max(...zs) + m) - z0 + 1;
  const hs = new Float32Array(nX * nZ), s = new Uint8Array(nX * nZ), k9 = new Uint8Array(nX * nZ), base = h.frame.base;
  for (let j = 0; j < nZ; j++) for (let i = 0; i < nX; i++) {
    const [X, Y] = toCourse(x0 + i, z0 + j), k = j * nX + i, q = C.idx(X, Y), up = h.top && !C.open[q] && !(h.levels && Y < h.levels.y);
    hs[k] = C.hAt(up ? C.S : C.G, X, Y) - base;
    k9[k] = s[k] = up ? C.kS[q] : h.top && h.below === false ? 9 : C.kG[q];
  }
  return { x0, z0, cell: 1, nx: nX, nz: nZ, h: hs, s, m: k9, codes: CODES, ready: true };
}

// the rock for the ball: walls, roof, columns and anything hanging, from the volume. A ball that flies into a wall often
// drops at its foot (soak), so a corridor isn't a bumper lane; a roof knocks it down; where hole.lively says (the geode)
// the stone gives it all back
export function cavernRock(C, h, groundAt) {
  const { toCourse, vecToHole } = frameMath(h.frame), base = h.frame.base, L = h.lively;
  function solidAt(x, y, z) {
    const [X, Y] = toCourse(x, z), Z = y + base;
    if (C.airAt(X, Y, Z) > -0.15) return null;
    const g = groundAt(x, z, y); if (g !== null && y < g + 1.2 && y > g - 3) return null;       // the ground's own business
    const e = 2, gx = C.airAt(X + e, Y, Z) - C.airAt(X - e, Y, Z), gy = C.airAt(X, Y + e, Z) - C.airAt(X, Y - e, Z), gz = C.airAt(X, Y, Z + e) - C.airAt(X, Y, Z - e), l = Math.hypot(gx, gy, gz) || 1;
    const [a, b] = vecToHole(gx / l, gy / l), n = [a, gz / l, b];
    if (!(L && Math.hypot(X - L[0], Y - L[1]) < L[2])) n.soak = n[1] < -0.5 ? 0.15 : 0.45;
    return n;
  }
  // the roof over a spot (hole frame), or null under the open sky
  function ceilingAt(x, z) {
    const [X, Y] = toCourse(x, z), g = groundAt(x, z) ?? 0;
    for (let y = g + 4; y + base < 200; y += 0.5) if (C.airAt(X, Y, y + base) < 0) return y;
    return null;
  }
  return { solidAt, ceilingAt };
}

// which level a ball at height y is on, where that isn't the level the hole's field has there (else null)
export function twoLevels(C, h) {
  const { toCourse } = frameMath(h.frame), base = h.frame.base;
  const other = (x, z, y) => {
    const [X, Y] = toCourse(x, z), q = C.idx(X, Y); if (C.open[q]) return null;
    const up = y + base > h.levels.split; return up === (Y >= h.levels.y) ? null : { X, Y, q, up };
  };
  return {
    groundAt: (x, z, y) => { const o = other(x, z, y); return o ? C.hAt(o.up ? C.S : C.G, o.X, o.Y) - base : null; },
    surfaceAt: (x, z, y) => { const o = other(x, z, y); return o ? CODES[(o.up ? C.kS : C.kG)[o.q]] : null; },
  };
}
