// Knock-down game concept, the Cliffside mine: the data the grey-box scene, the physics and the odds all read.
// Metres; the ball at the origin on your ledge, x right, y up, -z downrange. Sizes are the Amateur's.
// A structure is drawn in its pad's frame: u across (right +), h up from the pad, w back (away from the tee +).
(function (g) {
  const YD = 0.9144, GORGE = -42;
  const sm = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const n2 = (x, z) => Math.sin(x * 0.031 + 1.3) * Math.cos(z * 0.027 - 0.4) + 0.5 * Math.sin(x * 0.067 - z * 0.059 + 2.1);
  // the far side with no benches cut in it: a crag 190 m wide standing over the gorge, a wall and a broken skyline behind
  // the pads, two free-standing spires, lower ground either side and far ridges behind
  const SPIRES = [[-106, 122, 50, 9], [106, 150, 66, 11], [-122, 198, 78, 14]];      // x, metres out, top, radius at half height
  function hill(x, d) {
    let y;
    if (d < 70) return GORGE;
    if (d < 86) y = GORGE + 32 * sm((d - 70) / 16); else y = -10 + (d - 86) * 0.3;
    const top = 60 + 13 * n2(x * 1.7, 200) + 9 * Math.sin(x * 0.045 + 1);
    if (d > 176) y = 17 + (top - 17) * sm((d - 176) / 22) - Math.max(0, d - 200) * 0.1;
    if (d > 86) { y += n2(x, d) * 1.6 * sm((d - 86) / 20);       // rock ledges: level shelves 7 m apart with steep risers between
      const ST = 5, q = (y + 1.8 * n2(x * 2.3, d * 2.3)) / ST, f = q - Math.floor(q), led = (Math.floor(q) + sm((f - 0.68) / 0.32)) * ST; y += (led - y) * sm((d - 88) / 10); }
    const side = sm((Math.abs(x) - 104) / 60); y += (GORGE + 7 + 2 * n2(x * 0.5, d * 0.5) - y) * side;      // the crag's flanks fall to the valley
    y += (GORGE + 7 - y) * sm((d - 250) / 70);                                                                  // and its back
    for (const [sx, sdd, h, r] of SPIRES) { const q = Math.hypot(x - sx, d - sdd) / r; if (q < 2.2) y = Math.max(y, h - (h + 44) * Math.pow(q / 2.2, 1.6) + 3 * n2(x * 3, d * 3)); }
    if (d > 340) y += sm((d - 340) / 260) * (95 + 70 * n2(x * 0.22 + 3, d * 0.22));                               // far ridges
    return y;
  }
  // four building pads (five of 36 m in book 1): benches 72 x 26 m built out of the mountainside, the front a sheer drop
  const HW = 36, HD = 13;
  const PADS = [
    ['spur', 'Lower spur', -38, 105], ['landing', 'Landing', 36, 125], ['bench', 'High bench', -30, 147], ['terrace', 'Top terrace', 38, 168],
  ].map(([id, name, x, yd], i) => { const d = yd * YD; return { id, name, x, yd, d, hw: HW, hd: HD, y: Math.round(hill(x, d + 4) * 2) / 2, n: i + 1 }; });
  const riverD = x => 44 + 7 * Math.sin(x / 60);
  function ground(x, z) {
    const d = -z;
    if (d < 4) return 0;
    for (const p of PADS) if (Math.abs(x - p.x) <= p.hw && Math.abs(d - p.d) <= p.hd) return p.y;
    if (d < 20) return GORGE * sm((d - 4) / 14);
    let y = hill(x, d);
    if (d < 70) { const r = Math.abs(d - riverD(x)); y = GORGE + n2(x, d) * 0.8 - 1.6 * (1 - sm(r / 9)); }
    return y;
  }

  // ---------- materials ----------
  // dens: mass per m3 in the physics; fr: friction; brittle: breaks when the ball or anything heavy meets it; boom: blows up
  const MAT = {
    timber: { name: 'Timber', dens: 0.6, fr: 0.6, col: 0x9a6b3f },
    stone: { name: 'Rock', dens: 2.6, fr: 0.75, col: 0x8d8f94 },
    crate: { name: 'Crates', dens: 0.3, fr: 0.5, col: 0xd9b25c, brittle: true },
    cart: { name: 'Ore cart', dens: 0.9, fr: 0.04, col: 0x4a4f58 },
    keg: { name: 'Powder keg', dens: 0.5, fr: 0.6, col: 0xb5332a, boom: true },
    load: { name: 'Hanging load', dens: 2.4, fr: 0.7, col: 0x4a4f58 },
    goblin: { name: 'Goblin', dens: 0.45, fr: 0.5, col: 0x7e9a4a },
  };
  // ---------- the pieces ----------
  const P = (m, u, h, w, sx, sy, sz, o = {}) => ({ m, pos: [u, h + sy / 2, w], size: [sx, sy, sz], ...o });
  const SIZE = { rock: [2.6, 2.2, 2.6], crate: [2.6, 2.6, 2.6], gob: [2.2, 2.6, 2.2], cart: [3.2, 1.8, 2.6], keg: [2.2, 2.8, 2.2], load: [3, 3, 3] };
  const KIND = { rock: 'stone', crate: 'crate', gob: 'goblin', cart: 'cart', keg: 'keg' };
  // ---------- a build: a cluster of slender towers, none of them regular ----------
  // A tower is one bay wide and stands on two legs a storey with nothing to spare, so breaking a bottom leg usually brings
  // it over. Nothing about it repeats: every storey has its own height, every tower its own width, leg size and overhangs;
  // upper storeys can step in; a storey can be rock, or a crib of stacked logs; tops are huts, A-frames, posts, crates.
  // Towers are joined by bridges that lie loose on ledges of the decks: level where the two decks match, a ramp where they
  // don't. Planks lean against the outside as braces. A recipe is plain data:
  //   towers  [{ u, half, bw, ovL, ovR, st: [{ h, half, mat }] }]     st from the ground up; mat timber | stone | crib
  //   bridges [{ a, sa, b, sb, load }]     from tower a's storey-sa deck to tower b's storey-sb deck; load: a bucket hung under it
  //   items   [[kind, u, h]]               rock, crate, gob, cart, keg, standing at height h
  //   extra   [{ m, u, h, size, rot }]     anything else, rot about the line from the tee (leaning pieces)
  const DK = 0.8, DP = 3.6, LEDGE = 2.2, TH = 1.4;
  const rng = seed => { let a = (seed * 0x9E3779B1) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const pick = (R, a) => a[R() * a.length | 0], rnd = (R, a, b) => a + R() * (b - a), r1 = v => Math.round(v * 10) / 10;
  const floorOf = (t, s) => { let y = 0; for (let k = 0; k < s; k++) y += t.st[k].h + DK; return y; };       // the floor of storey s; s = st.length is the roof
  const roof = t => floorOf(t, t.st.length);
  function make(r) {
    const T = r.towers, br = r.bridges || [], out = [];
    T.forEach((t, ti) => { const low = t.st.findIndex(q => q.mat === 'timber');
      t.st.forEach((q, s) => { const h0 = floorOf(t, s);
        if (q.mat === 'crib') { const k = Math.max(2, Math.round(q.h / 1.8)); for (let c = 0; c < k; c++) out.push(P('timber', t.u, h0 + c * q.h / k, 0, 2 * q.half + t.bw, q.h / k, 3, { tower: ti, storey: s, crib: true })); }
        else for (const side of [-1, 1]) out.push(q.mat === 'stone' ? P('stone', t.u + side * q.half, h0, 0, 2.8, q.h, 3, { tower: ti, storey: s, side }) : P('timber', t.u + side * q.half, h0, 0, t.bw, q.h, TH, { tower: ti, storey: s, side, way: s === low || undefined }));
        const L = t.u - q.half - t.ovL - (br.some(b => b.b === ti && b.sb === s) ? LEDGE : 0), R = t.u + q.half + t.ovR + (br.some(b => b.a === ti && b.sa === s) ? LEDGE : 0);
        out.push(P('timber', (L + R) / 2, h0 + q.h, 0, R - L, DK, DP, { tower: ti, storey: s, deck: true })); }); });
    br.forEach((b, bi) => { const A = T[b.a], B = T[b.b], x0 = A.u + A.st[b.sa].half + A.ovR + 0.4, x1 = B.u - B.st[b.sb].half - B.ovL - 0.4, y0 = floorOf(A, b.sa + 1), y1 = floorOf(B, b.sb + 1), ang = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0), u = (x0 + x1) / 2;
      out.push({ m: 'timber', pos: [u, (y0 + y1) / 2 + DK / 2 / Math.cos(ang) + 0.03, 0], size: [len, DK, DP - 0.4], rot: ang || undefined, bridge: true, beam: bi });
      if (b.load && !ang) out.push(P('load', u, y0 - b.load - SIZE.load[1], 0, ...SIZE.load, { hang: bi, rope: b.load })); });
    for (const [kind, u, h] of r.items || []) out.push(P(KIND[kind], u, h, 0, ...SIZE[kind]));
    for (const e of r.extra || []) out.push({ m: e.m, pos: [e.u, e.h, 0], size: e.size, rot: e.rot || undefined, lean: !!e.rot || undefined });
    out.forEach((p, i) => { p.i = i; }); for (const p of out) if (p.hang !== undefined) p.anchor = out.findIndex(q => q.beam === p.hang);
    return out;
  }
  // ---------- the parts the templates are made from ----------
  // storey heights that add up to a deck level: n storeys whose legs and decks reach `total`
  function split(R, total, n) { const C = total - n * DK; for (let k = 0; k < 30; k++) { const w = Array.from({ length: n }, () => rnd(R, 0.55, 1.45)), sum = w.reduce((a, b) => a + b, 0), h = w.map(v => r1(v / sum * C)); h[n - 1] = r1(C - h.slice(0, -1).reduce((a, b) => a + b, 0)); if (h.every(v => v >= 3.3 && v <= 8)) return h; } const e = Array(n).fill(r1(C / n)); e[n - 1] = r1(C - e.slice(0, -1).reduce((a, b) => a + b, 0)); return e; }
  const fits = (total, n) => (total - n * DK) / n >= 3.4 && (total - n * DK) / n <= 7.6;
  const under = (R, total) => { const ok = [1, 2, 3, 4].filter(n => fits(total, n)); return split(R, total, pick(R, ok)); };
  // a tower from its storey heights: its own width, leg size and overhangs; upper storeys may step in
  function tower(R, heights, o = {}) { let half = o.half || pick(R, [2.7, 3, 3.3, 3.7, 4.1]); const bw = pick(R, [1.8, 2.1, 2.4]);
    const st = heights.map((h, s) => { if (s && R() < 0.3) half = Math.max(2.6, r1(half - rnd(R, 0.3, 0.7))); return { h, half, mat: 'timber' }; });
    if (o.rock) st[0].mat = 'stone'; else if (o.crib || (o.crib !== false && st.length > 1 && R() < 0.14)) st[0].mat = 'crib';
    if (st.length > 3 && R() < 0.22) st[1 + (R() * (st.length - 2) | 0)].mat = 'stone';
    const ov = () => o.slim ? r1(rnd(R, 1.1, 1.4)) : r1(rnd(R, 1.1, 2.3)); return { u: 0, half: st[0].half, bw, ovL: ov(), ovR: ov(), st }; }
  const extras = (R, n, lo = 3.5, hi = 6.8) => Array.from({ length: n }, () => r1(rnd(R, lo, hi)));
  // towers in a row: gaps[i] is the clear gap between tower i's deck and tower i+1's; then centred on the pad
  function row(T, gaps) { let x = 0; T.forEach((t, i) => { if (i) x += T[i - 1].st[0].half + T[i - 1].ovR + gaps[i - 1] + t.ovL + t.st[0].half; t.u = x; }); const mid = (T[0].u - T[0].st[0].half + T[T.length - 1].u + T[T.length - 1].st[0].half) / 2; T.forEach(t => { t.u = r1(t.u - mid); }); return T; }
  const gapMid = (A, B) => (A.u + A.st[0].half + A.ovR + B.u - B.st[0].half - B.ovL) / 2;
  const roomy = (t, s) => t.st[s].mat !== 'crib' && t.st[s].h >= 3.1 && 2 * t.st[s].half - (t.st[s].mat === 'stone' ? 2.8 : t.bw) >= 2.5;
  // a goblin inside a tower, as near storey s as there is room; on the roof if nowhere
  function inT(t, s, used) { const order = t.st.map((q, k) => k).sort((a, b) => Math.abs(a - s) - Math.abs(b - s)); for (const k of order) if (roomy(t, k) && !used.has(t.u + ':' + k)) { used.add(t.u + ':' + k); return ['gob', t.u, floorOf(t, k)]; } return null; }
  // what stands on a roof: a rock, a post on end, crates, a hut, an A-frame of two leaning planks with a goblin under it
  function topOf(R, t, I, X, kind) { const y = roof(t), k = kind || pick(R, ['rock', 'rock', 'post', 'crates', 'hut', 'hut', 'aframe', 'aframe', 'none']), top = t.st[t.st.length - 1];
    if (k === 'rock') I.push(['rock', t.u + r1(rnd(R, -1, 1)), y]);
    if (k === 'post') X.push({ m: 'timber', u: t.u + r1(rnd(R, -1.2, 1.2)), h: y + 1.9, size: [1.3, 3.8, 1.3] });
    if (k === 'crates') { const u = t.u + pick(R, [-1.4, 0, 1.4]); I.push(['crate', u, y], ['crate', u, y + 2.6]); if (R() < 0.6) I.push(['gob', u, y + 5.2]); }
    if (k === 'hut') { const w = Math.min(top.half - 0.3, 2.3), hh = r1(rnd(R, 2.9, 3.6)); for (const s of [-1, 1]) X.push({ m: 'timber', u: t.u + s * w, h: y + hh / 2, size: [1, hh, 1.2] }); X.push({ m: 'timber', u: t.u, h: y + hh + 0.3, size: [2 * w + 2, 0.6, 2.8] }); I.push(['gob', t.u, y]); if (R() < 0.5) I.push(['crate', t.u + pick(R, [-1, 1]), y + hh + 0.6]); }
    if (k === 'aframe') { const L = 5, a = 0.6, sx = L / 2 * Math.sin(a), cy = L / 2 * Math.cos(a), off = 0.42 / Math.cos(a) + 0.05; for (const s of [-1, 1]) { X.push({ m: 'timber', u: t.u + s * (sx + off), h: y + cy + 0.2, size: [0.8, L, 2.6], rot: s * a }); X.push({ m: 'stone', u: t.u + s * (2 * sx + off + 1.05), h: y + 0.45, size: [1, 0.9, 2.2] }); } I.push(['gob', t.u, y]); }
    return k; }
  // a plank leaning against the outside of a tower's bottom storey, its foot against a rock chock
  function brace(R, t, side, X) { const q = t.st[0]; if (q.mat !== 'timber' || q.h < 4.4) return; const a = rnd(R, 0.36, 0.5), L = Math.min(q.h * 0.92 / Math.cos(a), 8), face = t.u + side * (q.half + t.bw / 2), sx = L / 2 * Math.sin(a), off = 0.42 / Math.cos(a) + 0.06;
    X.push({ m: 'timber', u: face + side * (sx + off), h: L / 2 * Math.cos(a) + 0.2, size: [0.8, L, 2.4], rot: side * a }); X.push({ m: 'stone', u: face + side * (2 * sx + off + 1.1), h: 0.5, size: [1.1, 1, 2.2] }); }
  function dress(R, T, I, X, { bare = [], braces = 0.5 } = {}) { T.forEach((t, i) => { if (!bare.includes(i)) topOf(R, t, I, X); }); if (R() < braces) brace(R, T[0], -1, X); if (R() < braces) brace(R, T[T.length - 1], 1, X); }
  const bridgeGap = R => r1(rnd(R, 5, 8.5)), kegGap = R => r1(rnd(R, 3.2, 5));
  // ---------- the templates: each makes a recipe from a seed ----------
  const TEMPLATES = {
    pair: { name: 'Twin Hoists', note: 'A tall tower and a shorter one with a bridge or a ramp between them.', make(R) {
      const D = r1(rnd(R, 10.5, 16)), slope = R() < 0.35 ? r1(rnd(R, 1.2, 2.2)) * pick(R, [-1, 1]) : 0, flip = R() < 0.5, I = [], X = [], used = new Set();
      const hi = tower(R, under(R, D).concat(extras(R, 1 + (R() * 3 | 0)))), lo = tower(R, under(R, D + slope).concat(extras(R, R() * 2 | 0)));
      const T = row(flip ? [lo, hi] : [hi, lo], [bridgeGap(R)]), [A, B] = T, sa = (A === hi ? D : D + slope), nA = A.st.findIndex((q, s) => Math.abs(floorOf(A, s + 1) - (A === hi ? D : D + slope)) < 0.12), nB = B.st.findIndex((q, s) => Math.abs(floorOf(B, s + 1) - (B === hi ? D : D + slope)) < 0.12), m = gapMid(A, B);
      if (!slope) I.push(['cart', m, D + DK], ['gob', m, D + DK + 1.8]); if (R() < 0.55) I.push(['keg', m, 0]); else I.push(['crate', m, 0], ['crate', m, 2.6], ['gob', m, 5.2]);
      for (const t of T) I.push(inT(t, 0, used), inT(t, t.st.length - 1, used)); I.push(inT(hi, 2, used)); dress(R, T, I, X);
      return { towers: T, bridges: [{ a: 0, sa: nA, b: 1, sb: nB }], items: I.filter(Boolean), extra: X }; } },
    trio: { name: 'Three Stacks', note: 'Three towers, the middle one carrying a bridge on each side at different heights.', make(R) {
      const D1 = r1(rnd(R, 8.5, 13)), D2 = r1(D1 + rnd(R, 4.4, 8)), I = [], X = [], used = new Set(), sw = R() < 0.5;
      const mid = tower(R, under(R, D1).concat(under(R, D2 - D1), extras(R, 1 + (R() * 2 | 0)))), a = tower(R, under(R, D1).concat(extras(R, R() * 2 | 0))), c = tower(R, under(R, D2).concat(extras(R, R() * 2 | 0)));
      const T = row(sw ? [c, mid, a] : [a, mid, c], [bridgeGap(R), bridgeGap(R)]), lv = (t, y) => t.st.findIndex((q, s) => Math.abs(floorOf(t, s + 1) - y) < 0.12), dL = sw ? D2 : D1, dR = sw ? D1 : D2;
      I.push(['gob', gapMid(T[0], T[1]), dL + DK], ['gob', gapMid(T[1], T[2]), dR + DK]); for (const t of T) I.push(inT(t, 0, used), inT(t, t.st.length - 1, used)); I.push(inT(mid, 2, used));
      I.push(R() < 0.6 ? ['keg', gapMid(T[0], T[1]), 0] : ['crate', gapMid(T[0], T[1]), 0]); if (R() < 0.45) I.push(['keg', gapMid(T[1], T[2]), 0]); dress(R, T, I, X);
      return { towers: T, bridges: [{ a: 0, sa: lv(T[0], dL), b: 1, sb: lv(T[1], dL) }, { a: 1, sa: lv(T[1], dR), b: 2, sb: lv(T[2], dR) }], items: I.filter(Boolean), extra: X }; } },
    mill: { name: 'Stamp Mill', note: 'Timber towers standing on rock pillars of different heights. The rock will not break, so the way in is the timber above it, or the keg.', make(R) {
      const D = r1(rnd(R, 12, 17)), I = [], X = [], used = new Set(), base = () => { const h = under(R, D); h[0] = Math.min(h[0], 6.2); const rest = D - h[0] - DK; return [h[0]].concat(fits(rest, h.length - 1 || 1) ? split(R, rest, h.length - 1 || 1) : split(R, rest, 2)); };
      const A = tower(R, base().concat(extras(R, 1 + (R() * 2 | 0))), { rock: true }), B = tower(R, base().concat(extras(R, R() * 2 | 0)), { rock: true }), T = row([A, B], [r1(rnd(R, 6, 8.5))]), lv = t => t.st.findIndex((q, s) => Math.abs(floorOf(t, s + 1) - D) < 0.12), m = gapMid(A, B);
      for (let k = 0; k < 2 + (R() * 2 | 0); k++) I.push(['crate', m, k * 2.6]); I.push(['gob', m, I.length * 2.6], ['cart', m, D + DK], ['gob', m, D + DK + 1.8]);
      const kt = R() < 0.5 ? A : B; if (roomy(kt, 1)) { I.push(['keg', kt.u, floorOf(kt, 1)]); used.add(kt.u + ':1'); } I.push(['gob', T[0].u - T[0].st[0].half - T[0].ovL - 2.5, 0]);
      for (const t of T) I.push(inT(t, 1, used), inT(t, t.st.length - 1, used)); dress(R, T, I, X, { braces: 0 });
      return { towers: T, bridges: [{ a: 0, sa: lv(A), b: 1, sb: lv(B) }], items: I.filter(Boolean), extra: X }; } },
    gantry: { name: 'Gantry', note: 'Two towers of a height, built differently, with a beam across the top and a rock bucket hung over a hut with a keg in it.', make(R) {
      const D = r1(rnd(R, 21, 29)), I = [], X = [], used = new Set(), n = () => pick(R, [3, 4, 5].filter(k => fits(D, k)));
      const A = tower(R, split(R, D, n()), { crib: false }), B = tower(R, split(R, D, n()), { crib: false }), C = tower(R, extras(R, 1 + (R() * 2 | 0), 3.6, 5), { half: 2.8, crib: false }); C.ovL = C.ovR = 1.2;
      const T = row([A, C, B], [kegGap(R) - 1.6, kegGap(R) - 1.6]), drop = r1(Math.max(2.5, Math.min(7, D - roof(C) - 3 - rnd(R, 4, 6.5))));
      I.push(['keg', C.u, 0], ['gob', C.u, roof(C)]); used.add(C.u + ':0'); if (C.st.length > 1) I.push(inT(C, 1, used)); for (const t of [A, B]) I.push(inT(t, 0, used), inT(t, t.st.length - 2, used));
      topOf(R, A, I, X, pick(R, ['rock', 'post', 'none'])); topOf(R, B, I, X, pick(R, ['rock', 'post', 'crates'])); if (R() < 0.5) brace(R, A, -1, X); if (R() < 0.5) brace(R, B, 1, X);
      return { towers: T, bridges: [{ a: 0, sa: A.st.length - 1, b: 2, sb: B.st.length - 1, load: drop }], items: I.filter(Boolean), extra: X }; } },
    store: { name: 'Powder Store', note: 'Kegs stacked between two towers, a third tower joined on by a bridge or a ramp.', make(R) {
      const D = r1(rnd(R, 9, 14)), slope = R() < 0.4 ? r1(rnd(R, 1.2, 2)) * pick(R, [-1, 1]) : 0, I = [], X = [], used = new Set(), side = R() < 0.5;
      const a = tower(R, extras(R, 3 + (R() * 3 | 0), 3.6, 7)), b = tower(R, under(R, D).concat(extras(R, 1 + (R() * 2 | 0)))), c = tower(R, under(R, D + slope).concat(extras(R, R() * 2 | 0)));
      const T = row(side ? [c, b, a] : [a, b, c], side ? [bridgeGap(R), kegGap(R)] : [kegGap(R), bridgeGap(R)]), lv = (t, y) => t.st.findIndex((q, s) => Math.abs(floorOf(t, s + 1) - y) < 0.12), [ka, kb] = side ? [1, 2] : [0, 1], [ba, bb] = side ? [0, 1] : [1, 2];
      const m = gapMid(T[ka], T[kb]); I.push(['keg', m, 0], ['keg', m, 2.8]); if (!slope) I.push(['gob', gapMid(T[ba], T[bb]), D + DK]); for (const t of T) I.push(inT(t, 0, used), inT(t, t.st.length - 1, used)); dress(R, T, I, X);
      return { towers: T, bridges: [{ a: ba, sa: lv(T[ba], T[ba] === c ? D + slope : D), b: bb, sb: lv(T[bb], T[bb] === c ? D + slope : D) }], items: I.filter(Boolean), extra: X }; } },
    viaduct: { name: 'Viaduct', note: 'Four low towers, no two alike, carrying one long deck of bridges, kegs under the spans. One keg sets off the next.', make(R) {
      const D = r1(rnd(R, 7.2, 12)), I = [], X = [], used = new Set(), tall = R() * 4 | 0;
      const T = row([0, 1, 2, 3].map(i => tower(R, under(R, D).concat(i === tall ? extras(R, 1 + (R() * 2 | 0)) : []), { half: pick(R, [2.7, 2.9, 3.1]), slim: true })), [0, 1, 2].map(() => r1(rnd(R, 5, 5.6))));
      const lv = t => t.st.findIndex((q, s) => Math.abs(floorOf(t, s + 1) - D) < 0.12), kegs = R() < 0.65 ? [0, 1, 2] : [0, 2];
      for (const k of [0, 1, 2]) { const u = gapMid(T[k], T[k + 1]); if (kegs.includes(k)) I.push(['keg', u, 0]); else I.push(['crate', u, 0]); I.push(k === 1 ? ['cart', u, D + DK] : ['gob', u, D + DK]); if (k === 1) I.push(['gob', u, D + DK + 1.8]); }
      for (const t of T) I.push(inT(t, R() * t.st.length | 0, used)); dress(R, T, I, X, { braces: 0 });
      return { towers: T, bridges: [0, 1, 2].map(a => ({ a, sa: lv(T[a]), b: a + 1, sb: lv(T[a + 1]) })), items: I.filter(Boolean), extra: X }; } },
    stair: { name: 'Headframe Stair', note: 'Four towers stepping up by uneven steps, each joined to the next, kegs under the two spans at the tall end.', make(R) {
      const dir = R() < 0.5, D = [r1(rnd(R, 5, 8))]; for (let k = 1; k < 3; k++) D.push(r1(D[k - 1] + rnd(R, 4.4, 7.5))); const I = [], X = [], used = new Set();
      const O = () => ({ half: pick(R, [2.7, 2.9, 3.1]), slim: true }), tw = [tower(R, under(R, D[0]), O())]; for (let k = 1; k < 3; k++) tw.push(tower(R, under(R, D[k - 1]).concat(under(R, D[k] - D[k - 1])), O())); tw.push(tower(R, under(R, D[2]).concat(extras(R, 1 + (R() * 2 | 0))), O()));
      const T = row(dir ? tw : tw.slice().reverse(), [0, 1, 2].map(() => r1(rnd(R, 5, 5.6)))), lv = (t, y) => t.st.findIndex((q, s) => Math.abs(floorOf(t, s + 1) - y) < 0.12), dOf = k => dir ? D[k] : D[2 - k];
      for (const k of [0, 1, 2]) I.push(['gob', gapMid(T[k], T[k + 1]), dOf(k) + DK]); const hiEnd = dir ? [1, 2] : [0, 1]; for (const k of hiEnd) I.push(['keg', gapMid(T[k], T[k + 1]), 0]);
      for (const t of T) I.push(inT(t, t.st.length - 1, used)); I.push(inT(tw[3], 0, used)); dress(R, T, I, X, { braces: 0 });
      return { towers: T, bridges: [0, 1, 2].map(a => ({ a, sa: lv(T[a], dOf(a)), b: a + 1, sb: lv(T[a + 1], dOf(a)) })), items: I.filter(Boolean), extra: X }; } },
    crane: { name: 'Double Gantry', note: 'Three towers of a height, each built differently, two beams, a rock bucket hung from each over a keg.', make(R) {
      const D = r1(rnd(R, 15, 24)), I = [], X = [], used = new Set(), n = () => pick(R, [2, 3, 4].filter(k => fits(D, k)));
      const T = row([0, 1, 2].map(() => tower(R, split(R, D, n()), { crib: false })), [r1(rnd(R, 5.4, 7.5)), r1(rnd(R, 5.4, 7.5))]);
      for (const k of [0, 1]) { const u = gapMid(T[k], T[k + 1]); I.push(['keg', u, 0]); if (R() < 0.5) I.push(['crate', u + 2.5, 0], ['gob', u + 2.5, 2.6]); }
      for (const t of T) I.push(inT(t, 0, used), inT(t, t.st.length - 1, used)); topOf(R, T[1], I, X, pick(R, ['rock', 'post'])); topOf(R, T[0], I, X, pick(R, ['none', 'post', 'crates'])); if (R() < 0.6) brace(R, T[0], -1, X); if (R() < 0.6) brace(R, T[2], 1, X);
      return { towers: T, bridges: [0, 1].map(a => ({ a, sa: T[a].st.length - 1, b: a + 1, sb: T[a + 1].st.length - 1, load: r1(rnd(R, 3, 6)) })), items: I.filter(Boolean), extra: X }; } },
  };
  const BASE = 1.25;            // the drawings above are at 80%: an Amateur's build is 1.25 times them
  // a build from a template and a seed (or from a stored recipe), at the Amateur's size
  function build(tpl, seed, recipe) {
    const T = TEMPLATES[tpl], r = recipe || T.make(rng(seed)); { const g = r.items.filter(q => q[0] === 'gob'), drop = new Set(g.slice(3, Math.max(3, g.length - 5))); r.items = r.items.filter(q => !drop.has(q)); }
    const pieces = make(r);
    for (const p of pieces) { p.pos = p.pos.map(v => v * BASE); p.size = p.size.map(v => v * BASE); if (p.rope) p.rope *= BASE; }
    const xs = pieces.flatMap(p => [p.pos[0] - p.size[0] / 2, p.pos[0] + p.size[0] / 2]);
    return { id: tpl + seed, tpl, seed, name: T.name, note: T.note, recipe: r, pieces, goblins: pieces.filter(p => p.m === 'goblin').length,
      count: pieces.filter(p => p.m !== 'goblin').length, half: Math.max(...xs.map(Math.abs)), tall: Math.max(...pieces.map(p => p.pos[1] + p.size[1] / 2)),
      has: { keg: pieces.filter(p => p.m === 'keg').length, rope: pieces.filter(p => p.m === 'load').length, rock: pieces.some(p => p.m === 'stone' && p.side), lean: pieces.filter(p => p.rot).length, crib: pieces.some(p => p.crib), ramp: pieces.some(p => p.bridge && p.rot), cart: pieces.filter(p => p.m === 'cart').length, crate: pieces.filter(p => p.m === 'crate').length } };
  }
  // where a ball should go to hit piece i's way in: a leg or a keg at its middle, a hung load on its rope
  const aimAt = (S, i) => { const p = S.pieces[i]; return p.m === 'load' ? [p.pos[0], p.pos[1] + p.size[1] / 2 + p.rope / 2, 0] : [p.pos[0], p.pos[1], 0]; };
  // a build at a level's size: it grows from the middle of its pad's floor, no wider than the pad lets it
  const sized = (S, L) => { const k = Math.min(L.s, (HW - 2.5) / S.half); return { ...S, k, lv: L, pieces: S.pieces.map(p => ({ ...p, pos: p.pos.map(v => v * k), size: p.size.map(v => v * k), rope: p.rope && p.rope * k })) }; };
  // ---------- the rules of the tumble (the numbers the balance run settled are in LEVELS and here) ----------
  const BALL = { r: 0.9, mass: 36 };         // how big and how heavy the ball is to the build (at Amateur size)
  const GRAV = 2, CRUSH = 10;                // the build falls under twice real gravity; timber that lands or is struck at CRUSH m/s or more breaks
  const KEEP = 0.65, SNAP = 12;              // the ball breaks a timber piece it strikes at SNAP m/s or more and flies on with KEEP of its speed
  const KEG = { rb: 8, rp: 13, rc: 15, kick: 15, fuse: 0.18 };    // a keg breaks timber and crates and puts goblins out within rb (drawing units), shoves everything within rp at up to kick m/s, and sets off any keg within rc after fuse s
  const ROPE = { near: 0.6, slack: 0.7, punch: 6, keep: 0.8 };    // a rope is cut when the ball passes within near of it (plus the ball's own radius) or strikes its bucket, and lets go when its beam has moved slack or broken; falling at punch m/s or more the bucket breaks the timber it lands on and keeps `keep` of its speed
  const FLAT = 0.8;                          // when this share of the timber, crates, carts and kegs is down, the goblins left run
  // The levels. k: how scattered that player is against the game's amateur (Cannon Duel's assumption). What the level changes:
  // s the build's size (no wider than the pad lets it), r the ball's size, keep the speed the ball keeps through timber
  // (0.85 goes through three or four pieces, 0.45 through one), flat the share of the build that has to be down before the
  // goblins left run. Settled by odds.mjs so that every level takes about 2.5 balls a build, the Beginner a little under.
  const LEVELS = [
    { id: 'beginner', label: 'Beginner', k: 1.5, s: 1.4, r: 2, keep: 0.85, flat: 0.7 }, { id: 'amateur', label: 'Amateur', k: 1.0, s: 1.0, r: 1, keep: KEEP, flat: FLAT },
    { id: 'pro', label: 'Pro', k: 0.65, s: 0.62, r: 0.9, keep: 0.65, flat: 0.8 }, { id: 'tour', label: 'Tour', k: 0.42, s: 0.5, r: 0.9, keep: 0.6, flat: 0.8 }];
  const CAM = { back: 5.2, up: 1.6, fov: 46, pitch: 0.08 };
  // pad frame <-> world
  const toWorld = (p, [u, h, w]) => [p.x + u, p.y + h, -(p.d + w)];
  const toPad = (p, [x, y, z]) => [x - p.x, y - p.y, -z - p.d];
  g.MINE = { YD, GORGE, ground, hill, SPIRES, riverD, PADS, HW, HD, MAT, TEMPLATES, build, make, aimAt, sized, LEVELS, BALL, SNAP, KEEP, GRAV, CRUSH, KEG, ROPE, FLAT, BASE, CAM, toWorld, toPad, floorOf };
})(typeof window !== 'undefined' ? window : globalThis);
