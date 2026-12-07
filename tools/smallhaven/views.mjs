// node tools/smallhaven/views.mjs [name...] : views of the house at ×60 through the game's own camera
// (src/stance.js: 3.2 m behind the ball, 1.55 m up, 50° vertical field of view, the ball 88% of the way down),
// drawn from house.mjs: every box with a texture laid at its real size (boards 0.12 m wide = 7.2 m), the afternoon
// sun with real shadows (it gets in only through windows and doors), a sky dome. out/views/<name>.png.
// Needs playwright (npm i --no-save playwright) and Chrome (CHROME=/usr/bin/google-chrome).
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import { BOXES, ROOFS, TOWER, RAILS, LINES, L, LOT, STAIRS } from './house.mjs';
import { groundAt, lawnAt } from './world.mjs';
import { BUILT } from './scene.mjs';
import { HOLES } from './holes.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const HERE = path.dirname(fileURLToPath(import.meta.url)), REPO = path.resolve(HERE, '../..'), OUT = path.join(HERE, 'out/views');
fs.mkdirSync(OUT, { recursive: true });
const S = 60, W = 844, H = 390, DPR = 2;
const C = (x, y, h) => [x * S, h * S, -y * S];                         // real → course

// ---------- geometry, grouped by kind, positions in course metres, uv in real metres along the face ----------
const G = {};
const grp = k => (G[k] ||= { p: [], u: [] });
function quad(k, a, b, c, d, ua, ub, uc, ud) { const g = grp(k); g.p.push(...a, ...b, ...c, ...a, ...c, ...d); g.u.push(...ua, ...ub, ...uc, ...ua, ...uc, ...ud); }
function boxFaces(b) {
  let pts;
  if (b.cx !== undefined) {
    const a = b.rot * Math.PI / 180, cu = Math.cos(a), su = Math.sin(a), hw = b.w / 2, hd = b.d / 2;
    pts = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([u, v]) => [b.cx + u * cu - v * su, b.cy + u * su + v * cu]);
  } else pts = [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]];
  const k = b.k, h0 = b.h0, h1 = b.h1;
  // top and bottom (uv: x, y in real metres)
  quad(k, C(...pts[0], h1), C(...pts[1], h1), C(...pts[2], h1), C(...pts[3], h1), pts[0], pts[1], pts[2], pts[3]);
  quad(k, C(...pts[0], h0), C(...pts[3], h0), C(...pts[2], h0), C(...pts[1], h0), pts[0], pts[3], pts[2], pts[1]);
  for (let i = 0; i < 4; i++) {
    const p = pts[i], q = pts[(i + 1) % 4], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const s0 = (p[0] + p[1]), s1 = s0 + len;                         // along: continuous-ish across neighbours
    quad(k, C(...p, h0), C(...q, h0), C(...q, h1), C(...p, h1), [s0, h0], [s1, h0], [s1, h1], [s0, h1]);
  }
}
function cyl(b) {
  const n = b.r > 1 ? 18 : 10, k = b.k;
  for (let i = 0; i < n; i++) {
    const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
    const p = [b.c[0] + Math.cos(a0) * b.r, b.c[1] + Math.sin(a0) * b.r], q = [b.c[0] + Math.cos(a1) * b.r, b.c[1] + Math.sin(a1) * b.r];
    const s0 = a0 * b.r, s1 = a1 * b.r;
    quad(k, C(...p, b.h0), C(...q, b.h0), C(...q, b.h1), C(...p, b.h1), [s0, b.h0], [s1, b.h0], [s1, b.h1], [s0, b.h1]);
    const g = grp(k), top = C(...b.c, b.h1); g.p.push(...top, ...C(...q, b.h1), ...C(...p, b.h1)); g.u.push(...b.c, ...q, ...p);
  }
}
function roof(r) {
  const [x0, x1, y0, y1] = r.roof, e = r.eave, t = r.ridge, k = r.k;
  if (r.axis === 'x') {
    const ym = (y0 + y1) / 2;
    quad(k, C(x0, y0, e), C(x1, y0, e), C(x1, ym, t), C(x0, ym, t), [x0, 0], [x1, 0], [x1, ym - y0], [x0, ym - y0]);
    quad(k, C(x1, y1, e), C(x0, y1, e), C(x0, ym, t), C(x1, ym, t), [x1, 0], [x0, 0], [x0, y1 - ym], [x1, y1 - ym]);
    for (const x of [x0, x1]) { const g = grp('render'); g.p.push(...C(x, y0, e), ...C(x, y1, e), ...C(x, ym, t)); g.u.push(y0, e, y1, e, ym, t); }
  } else {
    const xm = (x0 + x1) / 2;
    quad(k, C(x0, y1, e), C(x0, y0, e), C(xm, y0, t), C(xm, y1, t), [y1, 0], [y0, 0], [y0, xm - x0], [y1, xm - x0]);
    quad(k, C(x1, y0, e), C(x1, y1, e), C(xm, y1, t), C(xm, y0, t), [y0, 0], [y1, 0], [y1, x1 - xm], [y0, x1 - xm]);
    for (const y of [y0, y1]) { const g = grp('render'); g.p.push(...C(x0, y, e), ...C(x1, y, e), ...C(xm, y, t)); g.u.push(x0, e, x1, e, xm, t); }
  }
}
function pyramid(r) {
  const [x0, x1, y0, y1] = r.roof, e = r.eave, a = r.apex, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, k = r.k;
  const c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4], g = grp(k); g.p.push(...C(...p, e), ...C(...q, e), ...C(cx, cy, a)); g.u.push(0, 0, 4, 0, 2, 3); }
}
for (const b0 of BOXES) {
  let b = b0;
  if (b.rel) { const c = b.c || [b.cx ?? (b.x0 + b.x1) / 2, b.cy ?? (b.y0 + b.y1) / 2], g = lawnAt(...c); b = { ...b, h0: b.h0 + g, h1: b.h1 + g }; }
  if (b.k === 'puddle') b = { ...b, h0: b.h1 + 0.004, h1: b.h1 + 0.007 };
  b.c ? cyl(b) : boxFaces(b);
}
for (const r of ROOFS) roof(r);
pyramid(TOWER);
// rails: balusters every 0.11 m and a handrail
for (const r of RAILS) {
  const [a, b] = [r.from, r.to], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(len / 0.11);
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, h0 = r.h0(y);
    boxFaces({ x0: x - 0.012, x1: x + 0.012, y0: y - 0.012, y1: y + 0.012, h0, h1: h0 + r.top, k: 'iron' });
  }
  const steps = 16;
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps, t1 = (i + 1) / steps, p = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0], q = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1];
    const hA = r.h0(p[1]) + r.top, hB = r.h0(q[1]) + r.top;
    boxFaces({ x0: Math.min(p[0], q[0]) - 0.025, x1: Math.max(p[0], q[0]) + 0.025, y0: Math.min(p[1], q[1]) - 0.025, y1: Math.max(p[1], q[1]) + 0.025, h0: Math.min(hA, hB) - 0.03, h1: Math.max(hA, hB), k: 'iron' });
  }
}
// the lawn: a grid over the lot and a margin, painted mown (stripes) near the outdoor lines and uncut elsewhere
const OUT_LINES = [LINES[5], LINES[6], LINES[7], LINES[8]];
const segDist = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
const lineDist = (x, y) => Math.min(...OUT_LINES.flatMap(Lp => Lp.slice(1).map((b, i) => segDist(x, y, Lp[i], b))));
// what stays mown: the stripes along the outdoor lines, round the sandbox, the drive and the fountain court, a path
// round the house; everything else in the lot is uncut grass, 0.1 m real (20 ft at ×60), drawn as a raised sward
const OUTB = BUILT.filter(B => B.h.n >= 6);
const lawnSurf = (x, y) => { let best = 'uncut'; const rank = { green: 5, fringe: 4, tee: 4, fairway: 3, sand: 3, firstcut: 2, uncut: 0 };
  for (const B of OUTB) { if (Math.min(...B.h.line.map(p => Math.hypot(x - p[0], y - p[1]))) > 7) continue; const st = B.stand(x, y); if (st.k !== 'lawn') continue; const sf = B.surface(x, y, st); if ((rank[sf] ?? 0) > (rank[best] ?? 0)) best = sf; } return best; };
const mown0 = (x, y) => lineDist(x, y) < 0.75 || (x > 39.6 && x < 44.4 && y < 18.4) || Math.hypot(x - 25, y - 12) < 6 ||
  (x > 42 && x < 47 && y > 56 && y < 61) || (x > 9 && x < 41 && y > 19 && y < 44.6) || (x > 31.5 && x < 40.5 && y > 42.5 && y < 47.5) || (x > 40.5 && x < 48.5 && y > 17.5 && y < 26.5) || (x > 23.5 && x < 26.5 && y > 17 && y < 20);
export const UNCUT = 0.1;
function lawnMesh(x0 = -30, x1 = 86, y0 = -25, y1 = 100, c = 0.25, fine = false) {
  const nx = Math.round((x1 - x0) / c) + 1, ny = Math.round((y1 - y0) / c) + 1;
  const pos = [], col = [], idx = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * c, y = y0 + j * c, inLot = x >= LOT.x0 && x <= LOT.x1 && y >= LOT.y0 && y <= LOT.y1;
    const coarseIn = !fine && x > LOT.x0 + 0.3 && x < LOT.x1 - 0.3 && y > LOT.y0 + 0.3 && y < LOT.y1 - 0.3;
    if (coarseIn) { pos.push(...C(x, y, lawnAt(x, y) - 0.03)); col.push(0.3, 0.4, 0.2); continue; }
    const street = y < 0 && y > -8, sf = inLot ? lawnSurf(x, y) : 'fairway', cut = !inLot || sf !== 'uncut' || (x > 9 && x < 41 && y > 19 && y < 44.6) || (x > 40.5 && x < 48.5 && y > 17.5 && y < 26.5);
    let gH = inLot ? lawnAt(x, y) : 0;
    if (inLot && (sf === 'green' || sf === 'fringe')) { for (const B of OUTB) { const st = B.stand(x, y); if (B.surface(x, y, st) === sf) { gH = st.h; break; } } }
    const h = gH + (cut || street ? 0 : UNCUT * (0.85 + 0.3 * Math.abs(Math.sin(x * 2.3 + y * 1.7))));
    pos.push(...C(x, y, h));
    let rgb;
    if (street) rgb = [0.42, 0.42, 0.43];
    else if (!inLot) rgb = [0.36, 0.45, 0.24];
    else if (sf === 'green' || sf === 'fringe' || sf === 'tee') rgb = sf === 'fringe' ? [0.36, 0.6, 0.26] : [0.42, 0.7, 0.3];
    else if (sf === 'sand') rgb = [0.62, 0.66, 0.34];      // clippings
    else if (sf === 'firstcut') rgb = [0.35, 0.5, 0.22];
    else if (cut) { const s = Math.floor((x - y) / 0.53) % 2; rgb = s ? [0.44, 0.62, 0.28] : [0.33, 0.5, 0.21]; }   // mown in passes 0.53 m wide (one mower pass)
    else rgb = [0.38, 0.44, 0.2];
    const n = 0.92 + 0.12 * Math.sin(x * 9.1 + y * 7.3) * Math.sin(x * 3.7 - y * 5.1);
    col.push(...rgb.map(v => v * n));
  }
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, cc = a + nx, d = cc + 1; idx.push(a, b, cc, b, d, cc); }
  return { pos, col, idx };
}

// ---------- the views ----------
const YD = 0.9144;
function stance(ball, aim) {
  const back = 3.2, up = 1.55, fov = 50, ballAt = 0.88;
  let d = [aim[0] - ball[0], aim[2] - ball[2]]; const l = Math.hypot(...d); d = d.map(v => v / l);
  const pos = [ball[0] - d[0] * back, ball[1] + up, ball[2] - d[1] * back];
  const half = fov * Math.PI / 360, alpha = Math.atan2(pos[1] - ball[1], back), beta = Math.atan((2 * ballAt - 1) * Math.tan(half));
  const pitch = alpha - beta;
  return { pos, look: [pos[0] + d[0] * 100, pos[1] - 100 * Math.tan(pitch), pos[2] + d[1] * 100], ball };
}
const ballAt = (x, y, level) => { const g = groundAt(x, y, level + 0.05); return C(x, y, g.h); };
const aimAt = (x, y, h = 0) => C(x, y, h);
const V = [];
const view = (name, ball, aim, note) => V.push({ name, ball, aim, note });
const Ln = LINES;
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
view('h1_tee', ballAt(...Ln[0][0], L.uf), aimAt(...Ln[0][1]), 'Kid\'s room: the back tee down the floorboards to the corner');
view('h1_corner', ballAt(...lerp(Ln[0][0], Ln[0][1], 0.92), L.uf), aimAt(...Ln[0][2]), 'From the corner to the play rug');
view('h2_marble', ballAt(...Ln[1][0], L.uf), aimAt(...Ln[1][1]), 'Stairs: Marble, 245 yd, on the gallery');
view('h2_bead', ballAt(Ln[1][0][0], STAIRS.head + 0.004, L.uf), aimAt(...Ln[1][1]), 'Stairs: Bead, at the stair head');
view('h3_tee', ballAt(...Ln[2][0], 1.3), aimAt(...Ln[2][1]), 'Kitchen: the cutting board, along the counter');
view('h3_approach', ballAt(39.7, 33.3, 1.3), aimAt(...Ln[2][2]), 'Kitchen: across the gap to the island');
view('h4_tee', ballAt(...Ln[3][0], 1.1), aimAt(...Ln[3][1]), 'Games room: the shelf to the pool table');
view('h5_tee', ballAt(...Ln[4][0], L.gf), aimAt(...Ln[4][1]), 'Study: across the rug between the book stacks');
view('h5_approach', ballAt(...lerp(Ln[4][1], Ln[4][2], 0.15), L.gf), aimAt(...Ln[4][2]), 'Study: up to the atlas');
view('h6_tee', ballAt(Ln[5][0][0], 40.30, L.court + 0.40), aimAt(...Ln[5][1]), 'Courtyard: the tee on the sun lounger');
view('h7_tee', ballAt(...Ln[6][0], 0.2), aimAt(...Ln[6][1]), 'Back lawn to the sandbox');
view('h8_tee', ballAt(...Ln[7][0], 0.2), aimAt(...Ln[7][1]), 'The side yard\'s stripe');
view('h9_tee', ballAt(...Ln[8][0], 0.3), aimAt(...Ln[8][1]), 'The front lawn to the mower');
view('h6_corner', ballAt(Ln[5][0][0], 40.30, L.court + 0.40), aimAt(23.6, 42.6), 'Courtyard: the bold line over the pool\'s corner');
view('h6_green', ballAt(23.5, 43.6, L.court), aimAt(23, 36), 'Courtyard: from the 6th green, looking back at the tower');
view('h7_green', ballAt(44.6, 58.0, 0.1), aimAt(30, 30), 'Sandbox: from the towel, looking back at the house');
view('h8_green', ballAt(5.6, 38.5, 0.1), aimAt(14, 30), 'Side yard: from the 8th green toward the tower');
view('h9_land', ballAt(6.6, 15.2, 0.3), aimAt(10.8, 11.8), 'Front lawn: the drive\'s landing, the mower ahead');
// the plan book's three views a hole: from the back tee, from the landing area (a par 3: the forward tee), short of
// the green
const stand = (B, p) => C(...p, B.stand(...p).h);
for (const B of BUILT) {
  const h = B.h, n = h.n, t0 = h.targets.find(t => !t.bold && !t.layup), aim = h.par === 3 ? h.pin : t0.at;
  view(`b${n}_tee`, stand(B, h.teePts.marble), aimAt(...aim), `${h.name}: from the back tee`);
  if (h.par === 3) view(`b${n}_land`, stand(B, h.teePts.bead), aimAt(...h.pin), `${h.name}: from the forward tee`);
  else view(`b${n}_land`, stand(B, t0.at), aimAt(...h.pin), `${h.name}: from ${t0.name}`);
  // short of the green: 45 m of course back down the last leg (a par 3: half way)
  const Lp = h.line, a = Lp.at(-2), b = Lp.at(-1), l = Math.hypot(b[0] - a[0], b[1] - a[1]), back = Math.min(h.par === 3 ? l / 2 : 0.75, l * 0.6);
  const g = n === 3 ? [38.2, 34.7] : [b[0] - (b[0] - a[0]) / l * back, b[1] - (b[1] - a[1]) / l * back];
  view(`b${n}_green`, stand(B, g), aimAt(...h.pin), `${h.name}: short of the green`);
}
V.push({ name: 'air_garden', cam: { pos: C(44, 82, 14), look: C(25, 32, 0) }, note: 'From over the back hedge' });
V.push({ name: 'air_front', cam: { pos: C(-10, -18, 16), look: C(24, 26, 0) }, note: 'From over the street' });

const PAGE = fs.readFileSync(path.join(HERE, 'views-page.html'), 'utf8');
const want = process.argv.slice(2);
const list = V.filter(v => !want.length || want.some(w => v.name.startsWith(w)));
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await browser.newPage({ viewport: { width: W, height: H } }); pg.setDefaultTimeout(900000);
pg.on('pageerror', e => console.log('PAGEERR', e.message)); pg.on('console', m => console.log('console', m.text()));
await pg.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: PAGE, contentType: 'text/html' });
  try { return r.fulfill({ body: fs.readFileSync(path.join(REPO, u.pathname)), contentType: 'text/javascript' }); } catch (e) { return r.fulfill({ status: 404, body: '' }); } });
await pg.goto('http://page.local/');
const lawnA = lawnMesh(), lawnB = lawnMesh(LOT.x0, LOT.x1, LOT.y0, LOT.y1, 0.12, true);
const lawn = { pos: [...lawnA.pos, ...lawnB.pos], col: [...lawnA.col, ...lawnB.col], idx: [...lawnA.idx, ...lawnB.idx.map(i => i + lawnA.pos.length / 3)] };
const groups = Object.fromEntries(Object.entries(G).map(([k, g]) => [k, { p: g.p, u: g.u }]));
await pg.evaluate(D => window.build(D), { w: W, h: H, dpr: DPR, groups, lawn, sun: { az: 232, el: 36 } });
const meta = {};
for (const v of list) {
  const s = v.cam ? { ...v.cam, ball: [0, -1e4, 0] } : stance(v.ball, v.aim);
  const t0 = Date.now(), url = await pg.evaluate(s => window.shot(s), s);
  fs.writeFileSync(path.join(OUT, v.name + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  meta[v.name] = v.note;
  console.log(v.name, ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
await browser.close();
let old = {}; try { old = JSON.parse(fs.readFileSync(path.join(OUT, 'notes.json'))); } catch (e) {}
fs.writeFileSync(path.join(OUT, 'notes.json'), JSON.stringify({ ...old, ...meta }, null, 1));
