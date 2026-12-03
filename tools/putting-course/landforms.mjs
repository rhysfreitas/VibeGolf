// The putting course's landforms: three layouts for Rhys to choose from (claude/brief-putting-course.md, step 1).
// Pure. Campus coordinates (x east, z south: −z is downrange), heights in metres against the campus ground (0);
// the Academy terrace's deck stands at about +0.6. Each layout is a floor that falls toward the burn, then
// landforms added on it, then the outline: features fade out over the last few metres inside the putting edge
// (fringe and run-offs), and outside it the amphitheatre's banks climb to the campus.
//   layout(id) → { id, name, heightAt(x, z), inside(x, z), edgeDist(x, z), outline, burn, bridges, steps, notes }
// Once a layout is picked, its height function moves to src/ for the blockout (sampled at 0.5 m or finer).

export const SITE = { x0: -212, x1: -80, z0: -68, z1: 50 };
export const TERRACE = { x0: -70, x1: -30, z0: 20, z1: 46, y: 0.6 };      // the campus-hub brief's terrace
export const HEDGE_PATH = [[-64, 17], [-72, 8], [-74, -40], [-78, -83]];   // today's west path, kept along the rim

const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bell = r => (r >= 1 ? 0 : 0.5 * (1 + Math.cos(Math.PI * r)));        // 1 at 0, 0 at 1, flat at both ends
const lerp = (a, b, t) => a + (b - a) * t;

// closed Catmull-Rom through control points → a dense polygon
function smoothLoop(P, per = 24) {
  const out = [], n = P.length;
  for (let i = 0; i < n; i++) {
    const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(j => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  return out;
}
function smoothLine(P, per = 16) {
  const out = [], n = P.length, g = i => P[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < n - 1; i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(j => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  out.push(P[n - 1]);
  return out;
}
const polyArea = P => Math.abs(P.reduce((s, [x, z], i) => { const [x2, z2] = P[(i + 1) % P.length]; return s + x * z2 - x2 * z; }, 0)) / 2;
function inPoly(x, z, P) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, zi] = P[i], [xj, zj] = P[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}
// distance to a polyline, and how far along it (0..1) the nearest point is
function lineDist(x, z, L) {
  let best = 1e9, bt = 0, acc = 0, side = 1;
  const seg = []; let tot = 0;
  for (let i = 0; i < L.length - 1; i++) { const l = Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]); seg.push(l); tot += l; }
  for (let i = 0; i < L.length - 1; i++) {
    const [ax, az] = L[i], [bx, bz] = L[i + 1], vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / l2)), d = Math.hypot(x - ax - vx * t, z - az - vz * t);
    if (d < best) { best = d; bt = (acc + t * seg[i]) / tot; side = Math.sign(vx * (z - az) - vz * (x - ax)) || 1; }
    acc += seg[i];
  }
  return { d: best, t: bt, side, len: tot };
}
// a profile of knots [t, v] read with smoothsteps between them
const prof = (K, t) => { if (t <= K[0][0]) return K[0][1]; for (let i = 0; i < K.length - 1; i++) if (t <= K[i + 1][0]) return lerp(K[i][1], K[i + 1][1], sstep(K[i][0], K[i + 1][0], t)); return K[K.length - 1][1]; };
const rotUV = (x, z, f) => { const r = (f.rot || 0) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), dx = x - f.x, dz = z - f.z; return [dx * c + dz * s, -dx * s + dz * c]; };

// a soft roll over the whole floor so the ground between features is never dead flat: smooth value noise,
// about 30 m between crests, so its slopes stay in the 2-5% a ball finishes on
function hash(i, j, seed) { let h = (i * 374761393 + j * 668265263 + seed * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, z, cell, seed) {
  const fx = x / cell, fz = z / cell, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
  return lerp(lerp(hash(i, j, seed), hash(i + 1, j, seed), su), lerp(hash(i, j + 1, seed), hash(i + 1, j + 1, seed), su), sv) * 2 - 1;
}
const roll = (x, z, R) => R.a * (vnoise(x, z, R.cell, R.seed) + 0.35 * vnoise(x, z, R.cell / 2, R.seed + 7));

// ---- landforms: each returns a height to add (m) ----
const LF = {
  // a ridge along a smoothed line, its height along it from a profile, a cosine cross-section `w` either side
  ridge(f, x, z) { const L = f._L || (f._L = smoothLine(f.pts)); const { d, t } = lineDist(x, z, L); return prof(f.h, t) * bell(d / f.w); },
  // a smooth mound (h > 0) or hollow (h < 0), elliptical
  mound(f, x, z) { const [u, v] = rotUV(x, z, f); return f.h * bell(Math.hypot(u / f.rx, v / (f.rz || f.rx))); },
  // a level-topped plateau (superellipse), its face `face` metres wide all round
  plateau(f, x, z) {
    const [u, v] = rotUV(x, z, f), p = f.p || 3, e = (Math.abs(u / f.rx) ** p + Math.abs(v / f.rz) ** p) ** (1 / p);
    const r = Math.min(f.rx, f.rz); return f.h * sstep(1 + f.face / r, 1 - 0.1 * f.face / r, e);
  },
  // a tier: a step of h along a line (high on its left, looking along it), the face `face` wide, fading at its ends
  tier(f, x, z) {
    const L = f._L || (f._L = smoothLine(f.pts)); const { d, t, side } = lineDist(x, z, L), s = side * d;
    const ends = sstep(0, f.fade || 0.12, t) * sstep(1, 1 - (f.fade || 0.12), t);
    return f.h * (sstep(-f.face / 2, f.face / 2, s) - 0.5) * ends + (f.h * 0.5) * (f.base ?? 0);
  },
  // tiers in arcs round a centre (the amphitheatre): each ring steps down `h` going out, the face `face` wide
  rings(f, x, z) { const r = Math.hypot(x - f.x, z - f.z); return f.r.reduce((s, ri) => s - f.h * sstep(ri - f.face / 2, ri + f.face / 2, r), 0); },
  // a swale (Biarritz): a trough along a short line, `w` either side, fading at its ends
  swale(f, x, z) { const L = f._L || (f._L = smoothLine(f.pts)); const { d, t } = lineDist(x, z, L); return -f.depth * bell(d / f.w) * sstep(0, 0.18, t) * sstep(1, 0.82, t); },
};
// a true punchbowl: the ground round it levelled (no lip), then the green dips into a hollow with a flat floor.
// Applied after the other landforms: level = the height at its centre without it.
function punchbowl(f, x, z, h, h0) {
  const r = Math.hypot(x - f.x, z - f.z);
  const lev = lerp(h, h0, sstep(f.r + f.shelf + 6, f.r + f.shelf, r));    // level ground round it, blending out over 6 m
  return lev - f.depth * sstep(f.r, f.r * f.floor, r);
}

// ---- the shared outline: an irregular, flowing edge, about 11,000 m² of putting surface ----
const OUTLINE_PTS = [[-92, -58], [-118, -64], [-146, -58], [-176, -64], [-199, -51], [-207, -27], [-201, -3], [-208, 19],
  [-197, 39], [-172, 45], [-150, 37], [-126, 46], [-101, 43], [-88, 27], [-93, 6], [-86, -16], [-90, -38]];
const OUTLINE = smoothLoop(OUTLINE_PTS.map(([x, z]) => [-147 + (x + 147) * 0.965, -8 + (z + 8) * 0.965]));
export const FRINGE = 1.5, CALM = 7;                       // the fringe outside the edge; features fade over CALM m inside it
function edgeDistOf(P) {
  return (x, z) => {
    let d = 1e9;
    for (let i = 0; i < P.length; i++) {
      const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], vx = bx - ax, vz = bz - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)));
      d = Math.min(d, Math.hypot(x - ax - vx * t, z - az - vz * t));
    }
    return inPoly(x, z, P) ? d : -d;
  };
}

// ---- the three layouts ----
const LAYOUTS = {
  // A. The Spine: one ridge on the diagonal splits the course into an upper half under the terrace and a lower half
  // by the burn; the full 2.5 m in its western half, a saddle you can putt over in the middle, its east end short of
  // the edge so you can putt round it. The concept plan's arrangement, worked up.
  spine: {
    name: 'A · The Spine', short: 'One diagonal ridge splits it in two',
    floor: { at: [-90, 40], y: -2.7, to: [-205, -55], y2: -3.9 },
    feats: [
      { k: 'ridge', pts: [[-192, 10], [-176, 4], [-148, -10], [-124, -22], [-106, -33]], w: 20,
        h: [[0, 0.3], [0.12, 1.8], [0.3, 2.5], [0.42, 2.3], [0.56, 1.25], [0.66, 1.3], [0.8, 1.9], [0.93, 1.0], [1, 0.2]], label: 'the Spine, 2.5 m', at: [-173, 3] },
      { k: 'plateau', x: -141, z: -42, rx: 11, rz: 8, rot: 10, h: 0.95, face: 7, label: 'double plateau' },
      { k: 'plateau', x: -116, z: -43, rx: 9, rz: 7.5, rot: -15, h: 0.8, face: 7 },
      { k: 'swale', pts: [[-121, 9], [-114, 25], [-110, 40]], w: 6.5, depth: 0.8, label: 'Biarritz swale', at: [-109, 18] },
      { k: 'tier', pts: [[-198, 26], [-180, 33], [-162, 34]], h: 0.75, face: 6, fade: 0.25, label: 'tier', at: [-180, 30] },
      { k: 'mound', x: -140, z: 24, rx: 9, rz: 7, rot: 30, h: 0.6 },
      { k: 'mound', x: -97, z: -8, rx: 7, h: 0.5 },
      { k: 'mound', x: -190, z: -40, rx: 7, rz: 9, h: 0.5 },
    ],
    bowl: { x: -181, z: -35, r: 13, depth: 1.1, floor: 0.35, shelf: 2, label: 'punchbowl' },
    burn: [[-214, 46], [-213, 20], [-211, -6], [-213, -30], [-206, -58], [-186, -70], [-150, -66], [-118, -72]],
    section: [[-96, 40], [-196, -54]], putt: { ball: [-156, 26], to: [-178, -24] }, extra: [{ text: 'saddle, 1.3 m', at: [-141, -16] }],
    bridges: [[-212, -15], [-160, -68]],
    blurb: ['The ridge runs corner to corner, so most putts across the middle go over it at the saddle or round its east end.',
      'The upper half under the terrace is gentler: the Biarritz swale, a tier and soft rolls. The lower half has the punchbowl and the double plateau.',
      'From the terrace the ridge crosses the view, with the burn and its bridges beyond it.'],
  },
  // B. The Amphitheatre: broad tiers step down in arcs from the terrace like seating, three steps of 0.8 m to a stage
  // at the bottom where the punchbowl sits; the ridge is a spur running in from the north rim, putted round its nose.
  theatre: {
    name: 'B · The Amphitheatre', short: 'Tiers step down in arcs from the terrace',
    floor: { at: [-90, 40], y: -2.3, to: [-205, -40], y2: -2.5 },
    feats: [
      { k: 'rings', x: -62, z: 34, r: [56, 96], h: 0.9, face: 6, label: 'tiers, 0.9 m each', at: [-112, 44] },
      { k: 'ridge', rim: true, pts: [[-140, -70], [-142, -50], [-147, -34], [-156, -20], [-166, -10]], w: 19,
        h: [[0, 2.2], [0.25, 2.5], [0.55, 2.2], [0.8, 1.2], [1, 0.25]], label: 'the Spur, 2.5 m', at: [-147, -40] },
      { k: 'swale', pts: [[-125, -43], [-112, -26], [-108, -8]], w: 6.5, depth: 0.8, label: 'Biarritz swale', at: [-106, -30] },
      { k: 'plateau', x: -132, z: 30, rx: 9, rz: 7, rot: 20, h: 0.9, face: 7, label: 'double plateau', at: [-122, 37] },
      { k: 'plateau', x: -112, z: 33, rx: 8, rz: 6.5, rot: -10, h: 0.75, face: 7 },
      { k: 'mound', x: -185, z: -40, rx: 9, rz: 7, h: 0.7 },
      { k: 'mound', x: -196, z: 26, rx: 8, h: 0.55 },
      { k: 'mound', x: -100, z: -48, rx: 7, h: 0.5 },
    ],
    bowl: { x: -182, z: 4, r: 13, depth: 1.1, floor: 0.35, shelf: 3, label: 'punchbowl (the stage)' },
    burn: [[-214, 46], [-213, 22], [-212, -2], [-213, -26], [-208, -56], [-196, -72], [-172, -74]],
    section: [[-88, 32], [-202, 0]], putt: { ball: [-126, -16], to: [-170, -48] }, extra: [{ text: 'upper tier', at: [-102, 6] }, { text: 'middle tier', at: [-136, 0] }, { text: 'lower tier, the stage', at: [-172, 24] }],
    bridges: [[-212, 6], [-203, -62]],
    blurb: ['Three broad tiers fall away from the terrace in arcs, so many putts climb or drop a tier, often on the diagonal.',
      'The punchbowl sits on the stage at the bottom. The Spur runs in from the north rim; putt round its nose, or over its low tail.',
      'From the terrace you look down the steps like seats in a theatre, the burn at the foot.'],
  },
  // C. Peaks and Troughs: the Himalayas' rolling ground everywhere, a crescent ridge wrapped round a level central
  // basin with the punchbowl sunk in it, the double plateau and the Biarritz out on the rolls.
  peaks: {
    name: 'C · Peaks and Troughs', roll: { a: 0.38, cell: 30, seed: 3 }, short: 'Rolling ground, a crescent ridge round a basin',
    floor: { at: [-120, 45], y: -2.7, to: [-140, -66], y2: -4.6 },
    feats: [
      { k: 'ridge', pts: [[-125.9, -31.7], [-146.0, -38.0], [-166.1, -31.7], [-177.7, -17.8], [-181.0, -3.0], [-176.3, 14.5]], w: 16,
        h: [[0, 0.2], [0.14, 1.3], [0.3, 1.25], [0.5, 2.2], [0.68, 2.5], [0.86, 1.6], [1, 0.2]], label: 'the Crescent, 2.5 m', at: [-196, -12] },
      { k: 'plateau', x: -108, z: 21, rx: 9, rz: 7, rot: 0, h: 0.9, face: 7, label: 'double plateau', at: [-95, 33] },
      { k: 'plateau', x: -103, z: -2, rx: 8, rz: 7, rot: 0, h: 0.8, face: 7 },
      { k: 'swale', pts: [[-200, 30], [-185, 34], [-168, 34]], w: 6.5, depth: 0.8, label: 'Biarritz swale', at: [-184, 41] },
      { k: 'mound', x: -192, z: -44, rx: 11.6, h: 0.63 }, { k: 'mound', x: -186, z: 14, rx: 8.7, h: 0.42 },
      { k: 'mound', x: -100, z: -38, rx: 10.2, rz: 8.7, h: 0.56 }, { k: 'mound', x: -128, z: 30, rx: 10.2, h: -0.42 },
      { k: 'mound', x: -150, z: 33, rx: 11.6, rz: 8.7, rot: 40, h: 0.52 }, { k: 'mound', x: -120, z: -20, rx: 8.7, h: 0.39 },
      { k: 'mound', x: -170, z: -55, rx: 8.7, h: -0.35 }, { k: 'mound', x: -200, z: -15, rx: 8.7, h: 0.42 },
      { k: 'mound', x: -125, z: -55, rx: 10.2, rz: 7.2, h: 0.42 }, { k: 'mound', x: -94, z: -20, rx: 7.2, h: -0.32 },
    ],
    bowl: { x: -146, z: -3, r: 13, depth: 1.1, floor: 0.35, shelf: 1, label: 'punchbowl in the basin' },
    burn: [[-82, -72], [-110, -73], [-140, -71], [-170, -74], [-200, -66], [-215, -44], [-215, -20]],
    section: [[-90, 8], [-202, -14]], putt: { ball: [-152, -4], to: [-204, -14] }, extra: [{ text: 'level basin', at: [-134, 8] }],
    bridges: [[-128, -72], [-208, -58]],
    blurb: ['No tiers and no single divide: humps and hollows everywhere, as on the Himalayas at St Andrews.',
      'A crescent ridge wraps the west and north of a level basin with the punchbowl sunk in it, so putts into the basin come over or round the crescent.',
      'From the terrace it reads as a sea of rolls with the crescent rising behind the bowl.'],
  },
};

export const IDS = Object.keys(LAYOUTS);

export function layout(id) {
  const L = LAYOUTS[id];
  const edgeDist = edgeDistOf(OUTLINE);
  const [ax, az] = L.floor.at, [bx, bz] = L.floor.to, vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz;
  const floorAt = (x, z) => lerp(L.floor.y, L.floor.y2, Math.max(-0.2, Math.min(1.2, ((x - ax) * vx + (z - az) * vz) / l2)));
  const R = L.roll || { a: 0.3, cell: 30, seed: 3 };
  const feats = (x, z) => L.feats.reduce((s, f) => s + (f.k === 'rings' || f.rim ? 0 : LF[f.k](f, x, z)), 0) + roll(x, z, R);
  const base = (x, z) => floorAt(x, z) + L.feats.reduce((s, f) => s + (f.k === 'rings' || f.rim ? LF[f.k](f, x, z) : 0), 0);   // the amphitheatre's tiers and a spur off the rim are part of the floor
  // the putting surface and its surrounds (features calm toward the edge)
  function surface(x, z) {
    const e = edgeDist(x, z), calm = sstep(0, CALM, e);
    let h = base(x, z) + feats(x, z) * calm;
    if (L.bowl) { const b = L.bowl; h = punchbowl(b, x, z, h, base(b.x, b.z) + feats(b.x, b.z)); }
    return h;
  }
  // outside: run-offs then the amphitheatre's banks up to the campus (to the terrace on the east)
  function heightAt(x, z) {
    const e = edgeDist(x, z), h = surface(x, z);
    if (e >= 0) return h;
    const rim = 0, w = sstep(-(FRINGE + 4), -(FRINGE + 18), e);   // fringe and run-off level, then a bank about 14 m
    const hs = surface(x - 0, z);                                 // the surface carried on outward, calmed
    return lerp(hs, rim, w);
  }
  return {
    id, name: L.name, short: L.short, blurb: L.blurb, heightAt, surfaceAt: surface, edgeDist, inside: (x, z) => edgeDist(x, z) > 0,
    outline: OUTLINE, area: polyArea(OUTLINE), burn: smoothLine(L.burn), bridges: L.bridges, feats: L.feats, bowl: L.bowl, section: L.section, putt: L.putt,
    labels: [...L.feats.filter(f => f.label).map(f => ({ text: f.label, at: f.at || [f.x, f.z] })), { text: L.bowl.label, at: [L.bowl.x, L.bowl.z] }, ...(L.extra || [])],
    ridge: L.feats.find(f => f.k === 'ridge'),
  };
}
