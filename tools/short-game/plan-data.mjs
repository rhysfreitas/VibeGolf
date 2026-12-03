// Data for the short-game plan book (plan.py draws it): node tools/short-game/plan-data.mjs > out/plan-data.json
import * as T from './table.mjs';
import { layout } from '../putting-course/landforms.mjs';

const r1 = v => Math.round(v * 100) / 100;
const loop = (f, n = 240) => Array.from({ length: n }, (_, i) => f(i / n * 2 * Math.PI));
const greenLocal = loop(th => { const r = T.edgeRadius(th); return [r1(r * Math.cos(th)), r1(-0.5 + r * Math.sin(th))]; });
const ellLocal = B => loop(a => { const r = B.rot * Math.PI / 180, c = Math.cos(a) * B.rx, s = Math.sin(a) * B.rw; return [r1(B.u + c * Math.cos(r) - s * Math.sin(r)), r1(B.w + c * Math.sin(r) + s * Math.cos(r))]; }, 80);

// the table's surfaces on a 0.25 m grid in its own frame
const STEP = 0.25, N = Math.round(2 * T.R / STEP);
const codes = { null: 0, green: 1, fringe: 2, sand: 3, runoff: 4, rough: 5, apron: 6 };
const grid = [];
for (let j = 0; j < N; j++) { const row = []; for (let i = 0; i < N; i++) row.push(codes[T.surfaceLocal(-T.R + (i + 0.5) * STEP, -T.R + (j + 0.5) * STEP)]); grid.push(row); }

// three turns, seen from the 35 yd spot (and the nearest spot, which moves with the turn)
const ANGLES = [0, 120, 240];
const turns = ANGLES.map(ang => ({
  ang, near: T.spotAt(17, ang),
  shots: [35, 17].map(yd => { const sp = T.spotAt(yd, ang); return { yd, spot: [sp.x, r1(sp.z)], spotYd: r1(sp.yd), holes: T.HOLES.map(h => ({ n: h.n, at: T.toWorld(h.u, h.w, ang).map(r1), ...T.shotTo(sp, h, ang) })) }; }),
}));

// a spread of how far the nearest spot sits, over all turns
const nearYd = []; for (let a = 0; a < 360; a += 5) nearYd.push(T.spotAt(17, a).yd);

// shapes: one of each strength, the heights on a 0.4 m grid over the green (null off it)
const SH = { gentle: 4, tour: 11, wild: 23 };
const shapes = Object.entries(SH).map(([sev, seed]) => {
  const S = T.makeShape(seed, sev), G = [], st = 0.4;
  let lo = 1e9, hi = -1e9;
  for (let w = -13.2; w <= 13.2; w += st) { const row = []; for (let u = -14; u <= 14; u += st) { if (!T.onGreen(u, w)) { row.push(null); continue; } const h = T.heightAt(u, w, S); lo = Math.min(lo, h); hi = Math.max(hi, h); row.push(r1(h * 1000) / 1000); } G.push(row); }
  return { sev, name: T.SEVERITY[sev].name, seed, max: r1(T.maxSlope(S, 0.4) * 100), cups: T.HOLES.map(h => r1(T.slopeAt(h.u, h.w, S) * 100)), lo, hi, grid: G, u0: -14, w0: -13.2, st };
});
// over many shapes: the steepest cup and the steepest ground off the faces, by strength
const stats = Object.keys(T.SEVERITY).map(sev => { let cup = 0, mx = 0; for (let s = 1; s <= 200; s++) { const S = T.makeShape(s, sev); mx = Math.max(mx, S.max); for (const h of T.HOLES) cup = Math.max(cup, T.slopeAt(h.u, h.w, S)); } return { sev, cup: r1(cup * 100), max: r1(mx * 100) }; });

// the campus round it (practice-ground.js), for the site plan
const YD = T.YD, pod = (yd, dx, r) => ({ yd, x: -80 + dx, z: -92 - yd * YD, r });
const PODS = [pod(30, -8, 4.5), pod(50, 10, 5.5), pod(70, -14, 6.5), pod(90, 6, 7), pod(110, -12, 8)];
const podLights = PODS.map(p => [p.x + (p.x < -80 ? -p.r - 4 : p.r + 4), p.z + 3]);
// the west path today, then on past the old tee to the farthest spot
const PATH_NOW = [[-74, -40, -78, -83, 1.2], [-72, 8, -74, -40, 1.2]];
const PATH_NEW = [[-78, -83, -97, -80.5, 1.2], [-97, -80.5, -113, -84, 1.2], [-113, -84, -119.5, -91.5, 1.2]];
const lampsOf = (P, i0) => { const out = []; P.forEach(([ax, az, bx, bz, hw], k) => { const i = i0 + k, L = Math.hypot(bx - ax, bz - az); if (L < 9) return; const n = Math.max(1, Math.round(L / 20)), ux = (bx - ax) / L, uz = (bz - az) / L; for (let q = 0; q < n; q++) { const t = (q + 0.5) / n, sd = (q + i) % 2 ? 1 : -1; out.push([r1(ax + (bx - ax) * t - uz * sd * (hw + 0.9)), r1(az + (bz - az) * t + ux * sd * (hw + 0.9))]); } }); return out; };
const pc = layout('peaks');

const spots = T.SPOTS.map(yd => {
  const s = T.spotAt(yd, 0); let lo = 1e9, hi = 0;
  for (let a = 0; a < 360; a += 5) { const sp = T.spotAt(yd, a); for (const h of T.HOLES) { const d = T.shotTo(sp, h, a).yd; lo = Math.min(lo, d); hi = Math.max(hi, d); } }
  return { yd, x: s.x, z: r1(s.z), fixed: s.fixed, lo: r1(lo), hi: r1(hi) };
});
// clearances
const podGap = PODS.map(p => ({ yd: p.yd, gap: r1(Math.hypot(p.x - T.C.x, p.z - T.C.z) - T.R - p.r) }));
const stripPodGap = Math.min(...PODS.map(p => Math.abs(p.x - T.C.x) - p.r - T.STRIP.half - T.STRIP.rough));
const putGap = Math.min(...pc.outline.map(([x, z]) => (x < -60 && x > -160 ? z - (-80.5) : 1e9)));

console.log(JSON.stringify({
  C: T.C, R: T.R, FRAME: T.FRAME, COLLAR: T.COLLAR, YD,
  green: greenLocal, bunkers: T.BUNKERS.map(B => ({ ...B, pts: ellLocal(B) })), holes: T.HOLES,
  grid, gridStep: STEP, codes, turns, nearYd: [r1(Math.min(...nearYd)), r1(Math.max(...nearYd))],
  shapes, stats, spots, strip: T.STRIP,
  site: {
    SG: { x0: -146, x1: -68, z0: -76, z1: -214 }, SG_TEE: { x0: -94, x1: -68, z0: -84, z1: -98 }, HEDGE_X: -66,
    PODS, podLights, CHIP: { x: -112, z: -100, rx: 13, rz: 10 }, OLD_BUNKERS: [[-124, -94, 4.2, 2.6], [-104, -111, 4.6, 2.4], [-121, -110, 3.4, 2.2]],
    plaques: [[-88, -96, 'FW'], [-86, -96, 'RGH'], [-74, -96, 'SAND'], [-72, -96, 'UP']],
    masts: [[-150, -110], [-150, -185], [-66, -150], [-66, -220]], pathNow: PATH_NOW, pathNew: PATH_NEW,
    lampsNow: lampsOf([[-74, -40, -78, -83, 1.2]], 8), lampsNew: lampsOf(PATH_NEW, 9),
    putting: pc.outline.map(([x, z]) => [r1(x), r1(z)]),
  },
  checks: { greenM2: 505, podGap, stripPodGap: r1(stripPodGap), putGap: r1(putGap) },
}));
