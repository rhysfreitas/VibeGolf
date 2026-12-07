// node tools/smallhaven/sample.mjs : the plan book's numbers. For every hole: a 1 m grid of the ground and surfaces
// over the hole (out/grid/h<n>.bin: float32 heights in course metres, then a byte a cell for the surface, a byte for
// what stands there), the furniture's outlines, the profile along the line, drives and approaches flown with the
// game's physics (src/physics.js: the house's walls knock a ball back or drop it at their foot, wallSoak 0.45; the
// cushions and the timbers play it straight back), and the checks (out/grid/checks.txt; a line starting ! breaks a
// rule). out/grid/holes.json carries everything the plans and the book draw.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { simulate } from '../../src/physics.js';
import { HOLES, COURSE, BACK, YDR, project, along, dirAt } from './holes.mjs';
import { BUILT, SURFS, ENGINE, PENALTY, toC, toR } from './scene.mjs';
import { BOXES, L } from './house.mjs';
import { inPlan } from './world.mjs';
import { TOUR, AM } from './flight.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(HERE, 'out/grid');
fs.mkdirSync(OUT, { recursive: true });
const S = 60, YD = 0.9144, CHK = [];
const say = (bad, s) => { CHK.push((bad ? '! ' : '  ') + s); };
const yds = m => Math.round(m / YD);
const shotOf = ([, Speed, VLA, TotalSpin], hla = 0) => ({ Speed, VLA, HLA: hla, TotalSpin, SpinAxis: 0 });
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const MID = ['DR', 150, 12, 2900];           // a 150 mph driver (a good amateur)
const KIND = ['lawn', 'wall', 'boards', 'herringbone', 'stone', 'tile', 'paving', 'decking', 'treads', 'counter', 'rug', 'soft', 'wood', 'water', 'sand', 'green', 'roof', 'other'];
const kindOf = (s) => s.wall ? 'wall' : s.k === 'lawn' || s.k === 'roof' ? s.k : ['boards', 'herringbone', 'stone', 'tile', 'paving', 'decking', 'treads', 'counter'].includes(s.k) ? s.k
  : ['hallrug', 'studyrug', 'rugfamily', 'playrug', 'landingrug'].includes(s.k) ? 'rug' : ['bed', 'sofa', 'duvet', 'books', 'lounger'].includes(s.k) ? 'soft'
  : ['water', 'sink', 'puddle'].includes(s.k) ? 'water' : ['sand', 'flour'].includes(s.k) ? 'sand' : ['felt', 'atlas', 'mat', 'towel', 'placemat'].includes(s.k) ? 'green'
  : ['toychest', 'bench', 'table', 'desk', 'bookcase', 'cabinet', 'tablebase', 'shelf', 'board', 'plank', 'stool', 'drawer', 'timber', 'bowl'].includes(s.k) ? 'wood' : 'other';

// labels for the plans (real metres)
const LABELS = {
  1: [[[34.4, 24.0], 'Bed'], [[31.9, 24.3], 'Duvet'], [[34.1, 20.38], 'Toy chest'], [[29.6, 26.3], 'Pins'], [[30.0, 21.0], 'Window wall']],
  2: [[[28.45, 23.6], 'Picture'], [[27.6, 25.9], 'Hall (a fall)'], [[28.0, 26.3], 'Rail']],
  3: [[[39.55, 31.82], 'Flour'], [[39.55, 35.2], 'Sink'], [[39.55, 36.6], 'Fridge'], [[38.85, 32.2], 'Drawers'], [[38.75, 34.25], 'Plank'], [[37.85, 33.7], 'Island'], [[37.6, 34.1], 'Bowl'], [[36.6, 32.0], 'Floor (a fall)']],
  4: [[[10.3, 33.4], 'Shelf'], [[12.3, 32.9], 'Near felt'], [[11.05, 31.8], 'Stool'], [[11.7, 34.45], 'Stool'], [[10.9, 33.4], 'Floor (a fall)']],
  5: [[[11.99, 27.86], 'Stack A'], [[12.41, 26.6], 'Stack B'], [[13.58, 26.72], 'Stack C'], [[13.2, 24.2], 'Atlas'], [[14.55, 20.75], 'Desk'], [[10.4, 24.1], 'Fireplace']],
  6: [[[25.0, 37.0], 'Pool'], [[21.3, 39.3], 'Lounger'], [[25.0, 44.8], 'Steps'], [[20.2, 41.5], 'Arcade']],
  7: [[[44.45, 58.15], 'Towel'], [[43.9, 57.75], 'Sand'], [[45.12, 59.28], 'Bucket'], [[38.0, 61.4], 'Swing']],
  8: [[[5.58, 40.14], 'Puddle'], [[6.9, 40.25], 'Hose'], [[5.2, 43.5], 'Sprinkler'], [[10.6, 42.0], 'West wing'], [[7.0, 54.0], 'Pond']],
  9: [[[10.8, 11.8], 'Mower'], [[3.6, 15.2], 'Dandelion'], [[9.6, 14.4], 'Dandelion']],
};

const holesOut = [];
for (const B of BUILT) {
  const h = B.h, n = h.n;
  // ---- the grid (course metres, 1 m)
  const pts = [...h.line, ...Object.values(h.teePts), h.tipsPt];
  const m = h.n >= 6 ? 1.6 : 1.4;
  let x0 = Math.min(...pts.map(p => p[0])) - m, x1 = Math.max(...pts.map(p => p[0])) + m, y0 = Math.min(...pts.map(p => p[1])) - m, y1 = Math.max(...pts.map(p => p[1])) + m;
  const X0 = Math.floor(x0 * S), X1 = Math.ceil(x1 * S), Z0 = Math.floor(-y1 * S), Z1 = Math.ceil(-y0 * S), W = X1 - X0, H = Z1 - Z0;
  const hgt = new Float32Array(W * H), srf = new Uint8Array(W * H), knd = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const X = X0 + i + 0.5, Z = Z0 + j + 0.5, [x, y] = toR(X, Z), s = B.stand(x, y);
    hgt[j * W + i] = s.h * S; srf[j * W + i] = SURFS.indexOf(B.surface(x, y, s)); knd[j * W + i] = KIND.indexOf(kindOf(s));
  }
  fs.writeFileSync(`${OUT}/h${n}.bin`, Buffer.concat([Buffer.from(hgt.buffer), Buffer.from(srf.buffer), Buffer.from(knd.buffer)]));
  // furniture and walls in the box (outlines, course metres)
  const outl = [];
  for (const b of BOXES) {
    if (['ceiling', 'crown', 'pergola', 'arcroof', 'chandelier', 'lamp', 'glass', 'stringer', 'drawerfront', 'pooltile'].includes(b.k)) continue;
    let poly;
    if (b.c) poly = Array.from({ length: 16 }, (_, i) => [b.c[0] + b.r * Math.cos(i / 16 * 2 * Math.PI), b.c[1] + b.r * Math.sin(i / 16 * 2 * Math.PI)]);
    else if (b.cx !== undefined) { const a = b.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); poly = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [b.cx + u * b.w / 2 * c - v * b.d / 2 * s, b.cy + u * b.w / 2 * s + v * b.d / 2 * c]); }
    else poly = [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]];
    if (poly.every(p => p[0] < x0 || p[0] > x1) || poly.every(p => p[1] < y0 || p[1] > y1)) continue;
    if (b.h1 < h.level - 0.6 && h.n < 6) continue;            // under this floor
    if (b.h0 > h.cap) continue;                                 // above this hole's ceiling
    if (Math.max(...poly.map(p => p[0])) - Math.min(...poly.map(p => p[0])) > 6 && b.h1 - b.h0 < 0.05) continue;   // slabs
    outl.push({ k: b.k, poly: poly.map(p => toC(...p)), wall: b.h1 > h.cap, tall: b.h1 - b.h0 });
  }
  // ---- the line, every 2 m of course
  const lenC = h.len * S, prof = [];
  for (let s = 0; s <= lenC + 0.01; s += 2) { const [x, y] = along(h.line, s / S), st = B.stand(x, y), ov = B.overhead(x, y); prof.push([s, +(st.h * S).toFixed(2), B.surface(x, y, st), ov === null ? null : +((st.h + ov) * S).toFixed(1)]);
  }
  const tee0 = h.teePts[BACK], teeY = B.stand(...tee0).h * S, pinY = B.stand(...h.pin).h * S;
  const rise = Math.max(0, ...prof.map(p => p[1] - teeY)), fall = Math.max(0, ...prof.map(p => teeY - p[1]));

  // ---- a shot from a spot toward an aim (real metres), flown in course metres
  function fly(from, aim, club, opts = {}) {
    const T = toC(...from), A = toC(...aim), d = [A[0] - T[0], A[1] - T[1]], l = Math.hypot(...d), D = [d[0] / l, d[1] / l], R = [-D[1], D[0]];
    const y0 = B.ground(...T);
    const W2 = (x, z) => [T[0] + x * R[0] - z * D[0], T[1] + x * R[1] - z * D[1]];
    const r = simulate(shotOf(club, opts.hla || 0), { groundAt: (x, z) => B.ground(...W2(x, z)) - y0, surfaceAt: (x, z) => ENGINE[B.surfC(...W2(x, z))] || 'rough',
      solidAt: (x, y, z) => { const [X, Z] = W2(x, z), nn = B.solidAt(X, y + y0, Z); if (!nn) return null; const o = [nn[0] * R[0] + nn[2] * R[1], nn[1], -(nn[0] * D[0] + nn[2] * D[1])]; o.soak = nn.soak; return o; },
      wallSoak: 0.45, rng: rng(opts.seed || 11) });
    const P = r.pts.map(p => { const [X, Z] = W2(p.p[0], p.p[2]); return [X, Z, p.p[1] + y0, p.phase === 'flight' ? 0 : 1]; });
    const end = P.at(-1), rest = B.surfC(end[0], end[1]), land = P.find(p => p[3] === 1) || end;
    return { P, rest, carry: Math.hypot(land[0] - T[0], land[1] - T[1]), total: Math.hypot(end[0] - T[0], end[1] - T[1]), end: toR(end[0], end[1]), apex: Math.max(...P.map(p => p[2])) - y0, rocks: r.rockHits, club: club[0] };
  }
  // the shot as s along the line for the profile: [s, y, phase]
  const onLine = f => f.P.filter((_, i) => i % 3 === 0 || i === f.P.length - 1).map(([X, Z, y, ph]) => { const pr = project(h.line, ...toR(X, Z)); return [+(pr.s * S).toFixed(1), +y.toFixed(2), ph]; });
  const firstAim = h.targets.find(t => !t.bold)?.at || h.line[1];
  const drives = {};
  if (h.par > 3) for (const [k, c] of [['tour', TOUR[0]], ['mid', MID]]) { const f = fly(tee0, firstAim, c); drives[k] = { pts: onLine(f), carry: f.carry, total: f.total, rest: f.rest, rocks: f.rocks, apex: f.apex }; }
  // the club from each tee that finishes nearest a spot (tour and amateur), and where it finishes
  function bestClub(from, spot, set, tag) {
    let best = null;
    for (const c of set) {
      const f = fly(from, spot, c), d = Math.hypot(f.end[0] - spot[0], f.end[1] - spot[1]);
      if (!best || d < best.d) best = { d, f, c: c[0] };
    }
    return { club: best.c, missYd: Math.round(best.d / YDR), rest: best.f.rest };
  }

  // ---- targets: distance from the back tee, fairway width across the line there, what's left to the pin
  const across = (p, dir) => {
    // contiguous fairway (or tee/fringe) through p, across dir, 1 m steps, up to 200 m each way
    const R = [-dir[1], dir[0]]; let a = 0, b = 0;
    const ok = (o) => { const [X, Z] = toC(...p); const q = toR(X + R[0] * o, Z + R[1] * o); return ['fairway', 'tee', 'fringe', 'green'].includes(B.surface(...q)); };
    if (!ok(0)) return 0;
    while (a < 200 && ok(-(a + 1))) a++; while (b < 200 && ok(b + 1)) b++;
    return a + b + 1;
  };
  const sideHaz = (p, dir) => { const R = [-dir[1], dir[0]], [X, Z] = toC(...p), sides = new Set(); for (let o = 1; o <= 70; o++) for (const sg of [-1, 1]) { const q = toR(X + R[0] * o * sg, Z + R[1] * o * sg); if (PENALTY.has(B.surface(...q))) sides.add(sg < 0 ? 'left' : 'right'); } return [...sides]; };
  const targets = h.targets.map(t => {
    const T0 = toC(...tee0), A = toC(...t.at), dir = [A[0] - T0[0], A[1] - T0[1]], l = Math.hypot(...dir);
    const pr = project(h.line, ...t.at), ld = dirAt(h.line, pr.s), dC = [ld[0], -ld[1]];
    return { name: t.name, bold: !!t.bold, layup: !!t.layup, at: t.at, p: toC(...t.at), d: Math.round(l / YD), width: across(t.at, dC), toPin: Math.round(Math.hypot(t.at[0] - h.pin[0], t.at[1] - h.pin[1]) / YDR), penSides: sideHaz(t.at, dC), surf: B.surface(...t.at) };
  });
  const bold = targets.find(t => t.bold);
  let boldOut = null;
  if (bold) {
    // the bold line starts at the tee, or (a second shot's decision: `from`) at that target
    const src = h.targets.find(t => t.bold);
    const start = src.from !== undefined ? h.targets[src.from].at : tee0, startY = B.stand(...start).h * S;
    const club = src.from !== undefined ? TOUR[1] : TOUR[0], club2 = src.from !== undefined ? ['3W', 136, 11.5, 3900] : MID;
    const dr = {}; for (const [k, c] of [['tour', club], ['mid', club2]]) { const f = fly(start, bold.at, c); dr[k] = { carry: f.carry, total: f.total, rest: f.rest, rocks: f.rocks, P: f.P, club: c[0] }; }
    // the bold line's ground, start → bold target → pin
    const L2 = [start, bold.at, h.pin], P2 = [];
    const l2 = (Math.hypot(L2[1][0] - L2[0][0], L2[1][1] - L2[0][1]) + Math.hypot(L2[2][0] - L2[1][0], L2[2][1] - L2[1][1])) * S;
    for (let s = 0; s <= l2; s += 2) { const [x, y] = along(L2, s / S), st = B.stand(x, y); P2.push([s, +(st.h * S).toFixed(2), B.surface(x, y, st), null]); }
    const onB = f => f.P.filter((_, i) => i % 3 === 0 || i === f.P.length - 1).map(([X, Z, y, ph]) => { const pr = project(L2, ...toR(X, Z)); return [+(pr.s * S).toFixed(1), +y.toFixed(2), ph]; });
    boldOut = { from: src.from !== undefined ? h.targets[src.from].name : null, line: L2.map(p => toC(...p)), prof: P2, drives: Object.fromEntries(Object.entries(dr).map(([k, v]) => [k, { pts: onB(v), carry: v.carry, total: v.total, rest: v.rest, rocks: v.rocks, club: v.club, apex: Math.max(...v.P.map(p => p[2])) - startY }])) };
    // the carry over penalty ground on the bold line
    let lastPen = null, firstPen = null; for (const p of P2) { if (p[0] > Math.hypot(toC(...bold.at)[0] - toC(...start)[0], toC(...bold.at)[1] - toC(...start)[1])) break; if (PENALTY.has(p[2])) { lastPen = p[0]; if (firstPen === null) firstPen = p[0]; } }
    boldOut.len = yds(Math.hypot(toC(...bold.at)[0] - toC(...start)[0], toC(...bold.at)[1] - toC(...start)[1]));
    boldOut.carry = lastPen === null ? 0 : yds(lastPen); boldOut.entry = firstPen === null ? null : yds(firstPen);
  }

  // ---- checks
  const nm = `${n} `;
  // pins: on the green, the slope there
  for (const [i, p] of h.green.pins.entries()) {
    const sf = B.surface(...p), [X, Z] = toC(...p), g = (a, b) => B.ground(X + a, Z + b), sl = Math.hypot(g(1.5, 0) - g(-1.5, 0), g(0, 1.5) - g(0, -1.5)) / 3 * 100;
    say(sf !== 'green' || sl > 3, `${nm}pin ${i + 1}: on ${sf}, ${sl.toFixed(1)}%`);
  }
  // tees: on what, nothing overhead under 45 m, in sight of the target
  const view = (from, aimP) => {
    const T = toC(...from), A = toC(...aimP), d = [A[0] - T[0], A[1] - T[1]], l = Math.hypot(...d), D = [d[0] / l, d[1] / l];
    const cam = [T[0] - D[0] * 3.2, B.ground(...T) + 1.55, T[1] - D[1] * 3.2], tgt = [A[0], B.ground(...A) + 1.0, A[1]];
    const L3 = Math.hypot(tgt[0] - cam[0], tgt[2] - cam[2]); let hid = null;
    for (let s = 4; s < L3 - 2; s += 0.5) { const t = s / L3, x = cam[0] + (tgt[0] - cam[0]) * t, z = cam[2] + (tgt[2] - cam[2]) * t, y = cam[1] + (tgt[1] - cam[1]) * t; if (B.ground(x, z) > y) { hid = Math.round(s); break; } }
    const ang = Math.atan2(tgt[1] - cam[1], L3) * 180 / Math.PI;
    return { hid, ang, inFrame: ang <= 19 && ang >= -31 };
  };
  const views = {};
  for (const [k, p] of Object.entries(h.teePts)) {
    const st = B.stand(...p), sf = B.surface(...p, st), ov = B.overhead(...p);
    const aimP = h.par === 3 ? h.pin : (h.targets.find(t => !t.bold)?.at || h.pin);
    const v = view(p, aimP); views[k] = v;
    say(sf !== 'tee' || (ov !== null && ov * S < 45), `${nm}tee ${k}: ${h.yards[k]} yd, on ${st.k} (${sf}), ${ov === null ? 'open sky' : Math.round(ov * S) + ' m clear overhead'}; ${h.par === 3 ? 'the green' : 'the target'} ${v.hid === null ? 'in sight' : 'hidden ' + v.hid + ' m out'}, ${v.ang.toFixed(0)}° ${v.inFrame ? 'in frame' : 'OUT OF FRAME'}`);
  }
  // tips
  { const p = h.tipsPt, st = B.stand(...p), sf = B.surface(...p, st), ov = B.overhead(...p), bh = h.tipsBehind;
    say(!(bh >= 20 && bh <= 50) || (ov !== null && ov * S < 45) || sf === 'fairway', `${nm}tips (Thimble): ${h.tipsYards} yd, ${bh.toFixed(0)} yd from the back tee, on ${st.k} (${sf}), ${ov === null ? 'open sky' : Math.round(ov * S) + ' m clear'}`); }
  // landing areas
  for (const t of targets) say(t.width < 40 && !t.bold, `${nm}landing widths: ${t.name} (${t.d} yd from ${BACK}) ${t.width} m of fairway across the line, ${t.toPin} yd left${t.penSides.length ? '; penalty ground ' + t.penSides.join(' and ') + ' within 70 m' : ''}${t.penSides.length > 1 ? ' (BOTH SIDES)' : ''}`);
  // forced carries: on the straight line from each tee to its first target (par 3: the pin), the far end of any
  // penalty ground that has to be flown
  for (const [k, p] of Object.entries(h.teePts)) {
    const aim = h.par === 3 ? h.pin : (h.targets.find(t => !t.bold)?.at || h.pin), T = toC(...p), A = toC(...aim), l = Math.hypot(A[0] - T[0], A[1] - T[1]);
    let last = null; for (let s = 0; s < l; s += 1) { const q = toR(T[0] + (A[0] - T[0]) * s / l, T[1] + (A[1] - T[1]) * s / l); const sf = B.surface(...q); if (PENALTY.has(sf)) last = s; }
    const set = COURSE.teeSets.find(t => t.id === k), drive = set.minDrive || 150, lim = h.par === 3 ? (k === 'bead' ? 90 : 9e9) : 0.6 * drive;
    if (last !== null) say(yds(last) > lim, `${nm}forced carry from ${k}: ${yds(last)} yd over penalty ground (limit ${h.par === 3 ? (k === 'bead' ? '90 yd for the forward tee' : 'none') : Math.round(lim) + ' yd'})`);
  }
  // what the holes play like: the tour (and amateur) club from each tee that finishes nearest the first target or the
  // pin (par 3s), and into the green from the first target
  const plays = {};
  for (const [k, p] of Object.entries(h.teePts)) {
    if (h.par === 3) { plays[k] = { tour: bestClub(p, h.pin, TOUR.slice(1)), am: bestClub(p, h.pin, AM.slice(1)) }; say(false, `${nm}from ${k} (${h.yards[k]} yd): a tour ${plays[k].tour.club} (finishes ${plays[k].tour.missYd} yd off the pin, on ${plays[k].tour.rest}), an amateur's ${plays[k].am.club} (${plays[k].am.missYd} yd off, on ${plays[k].am.rest})`); }
  }
  if (h.par > 3) {
    const t0 = targets.find(t => !t.bold), into = bestClub(t0.at, h.pin, TOUR.slice(1));
    say(false, `${nm}from ${t0.name}: a tour ${into.club} in (${t0.toPin} yd; finishes ${into.missYd} yd off the pin, on ${into.rest})`);
    for (const [k, d] of Object.entries(drives)) say(false, `${nm}drive from ${BACK} (${k === 'tour' ? 'tour, 167 mph' : '150 mph'}): carries ${yds(d.carry)} yd, finishes ${yds(d.total)} yd out on ${d.rest}${d.rocks ? ', off a wall' : ''}`);
  }
  if (boldOut) { const safe = targets.find(t => t.layup) || targets.find(t => !t.bold), fr = boldOut.from ? `from ${boldOut.from}` : `from ${BACK}`;
    say(false, `${nm}bold: ${bold.name} ${boldOut.len} yd ${fr}, ${boldOut.carry ? 'a carry of ' + boldOut.carry + ' yd over penalty ground (it starts ' + boldOut.entry + ' yd out)' : 'no penalty ground to carry'}, ${bold.toPin} yd left; the safe line (${safe.name}) leaves ${safe.toPin}; a tour ${boldOut.drives.tour.club} at it finishes on ${boldOut.drives.tour.rest}, the ${boldOut.drives.mid.club === 'DR' ? '150 mph drive' : 'amateur ' + boldOut.drives.mid.club} on ${boldOut.drives.mid.rest}`); }

  holesOut.push({ n, name: h.name, par: h.par, shape: h.shape, W, H, x0: X0, z0: Z0, level: h.level * S, line: h.line.map(p => toC(...p)), len: h.len * S,
    tees: Object.fromEntries(Object.entries(h.teePts).map(([k, p]) => [k, toC(...p)])), tips: toC(...h.tipsPt), tipsYards: h.tipsYards, yards: h.yards,
    pin: toC(...h.pin), pins: h.green.pins.map(p => toC(...p)), targets, bold: boldOut, prof, drives, teeY, pinY, rise: Math.round(rise), fall: Math.round(fall),
    outlines: outl, labels: (LABELS[n] || []).map(([p, t]) => [toC(...p), t]), views, plays, drop: h.drop ? { name: h.drop.name, p: toC(...h.drop.at) } : null,
    stacks: (h.stacks || []).map(([p, hh, nm2]) => [toC(...p), hh * S, nm2]) });
  console.log(`hole ${n} ${h.name}: ${W}×${H}`);
}
// the course map: the lot every 0.08 m real (what stands there, its height, and the lawn's paint from the outdoor holes)
{
  const c = 0.08, nx = Math.round(56 / c), ny = Math.round(70 / c), K = new Uint8Array(nx * ny), Hh = new Float32Array(nx * ny);
  const OUTB = BUILT.filter(B => B.h.n >= 6), rank = { green: 5, fringe: 4, tee: 4, fairway: 3, sand: 3, firstcut: 2, water: 3 };
  const MK = ['uncut', 'mown', 'firstcut', 'green', 'sand', 'water', 'floor', 'stone', 'wood', 'soft', 'wall', 'roof', 'rug', 'felt'];
  const near = (B, x, y) => Math.min(...B.h.line.map(p => Math.hypot(x - p[0], y - p[1]))) < 9;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = (i + 0.5) * c, y = 70 - (j + 0.5) * c, st = BUILT[8].stand(x, y);   // the 9th: outdoors, cap 20, roofs
    let m = 'uncut';
    if (st.k === 'roof') m = 'roof';
    else if (st.k === 'lawn') { let best = null; for (const B of OUTB) { if (!near(B, x, y)) continue; const sf = B.surface(x, y); if (best === null || (rank[sf] ?? 0) > (rank[best] ?? 0)) best = sf; }
      m = best === null || best === 'uncut' ? 'uncut' : best === 'fairway' || best === 'tee' ? 'mown' : best === 'fringe' ? 'green' : best; }
    else if (['water', 'puddle'].includes(st.k)) m = 'water';
    else if (['sand'].includes(st.k)) m = 'sand';
    else if (['paving', 'decking', 'gravel', 'drive', 'concrete'].includes(st.k)) m = 'stone';
    else if (['towel', 'mat'].includes(st.k)) m = 'green';
    else m = 'wood';
    K[j * nx + i] = MK.indexOf(m); Hh[j * nx + i] = st.h;
  }
  fs.writeFileSync(`${OUT}/map.bin`, Buffer.concat([Buffer.from(Hh.buffer), Buffer.from(K.buffer)]));
  fs.writeFileSync(`${OUT}/map.json`, JSON.stringify({ nx, ny, c, MK }));
}
// greens: area of each hole's green (m²)
for (const H0 of holesOut) {
  const raw = fs.readFileSync(`${OUT}/h${H0.n}.bin`), srf = new Uint8Array(raw.buffer, raw.byteOffset + H0.W * H0.H * 4, H0.W * H0.H);
  let g = 0; for (const v of srf) if (v === SURFS.indexOf('green')) g++;
  H0.greenArea = g;
  CHK.push(`  ${H0.n} green: ${g} m²`);
}
fs.writeFileSync(`${OUT}/holes.json`, JSON.stringify({ course: COURSE, back: BACK, teeSets: COURSE.teeSets, tipsSet: COURSE.tipsSet, SURFS, KIND, holes: holesOut }));
fs.writeFileSync(`${OUT}/checks.txt`, CHK.join('\n') + '\n');
console.log(CHK.join('\n'));
