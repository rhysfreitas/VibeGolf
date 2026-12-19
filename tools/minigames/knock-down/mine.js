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
    arm: { name: 'Arm', dens: 0.6, fr: 0.6, col: 0x5b3d24 },                 // an arm's beam: iron-bound, nothing breaks it
    weight: { name: 'Counterweight', dens: 5, fr: 0.7, col: 0x33363d },
  };
  // ---------- scenes (book 7, 18 December 2026): the same roles, other materials ----------
  // A piece's m is its role in a build (timber = what the ball breaks, stone = what it doesn't, crate, keg, load, cart);
  // a scene says what that role is made of and how it behaves. fr: friction between everything; snap: the ball speed that
  // breaks the breakable role; hits: how many ball hits a plain piece of it takes; keepMul: on the level's speed kept
  // through it; crush: the landing speed that breaks it; soak: the ball stops in the solid role and that piece crumbles;
  // crateKeep: the speed kept through a crate; keg: changes to the blast; noLean: nothing leans (too slippery);
  // crack: the bottom legs of every tower are cracked (they break at one hit).
  const THEMES = {
    mine: { id: 'mine', name: 'Cliffside mine', fr: 0.6, mat: {} },
    ice: { id: 'ice', name: 'Ice citadel', fr: 0.2, snap: 4, keepMul: 1.3, crush: 6, soak: true, crateKeep: 0.92, keg: { kick: 6, rb: 10 }, noLean: true,
      mat: { timber: { name: 'Ice', dens: 0.9, col: 0x9fd4ee }, stone: { name: 'Packed snow', dens: 0.5, col: 0xf2f6fa }, crate: { name: 'Ice lantern', col: 0xbfeaf5 }, keg: { name: 'Frost bomb', col: 0x49d6e8 }, load: { name: 'Icicle', col: 0xc8ecf8 }, cart: { name: 'Sled' } } },
    yard: { id: 'yard', name: 'Demolition yard', fr: 0.7, hits: 2, keepMul: 0.7, crush: 9, crateKeep: 0.95, crack: true, crackMore: 0.4, sets: 'yard',
      mat: { timber: { name: 'Concrete', dens: 1.8, col: 0xb4b2ac }, stone: { name: 'Steel', dens: 2.4, col: 0x4f6f8f }, crate: { name: 'Glazing', col: 0x9fd8e0 }, keg: { name: 'Gas bottles', col: 0xe0562a }, load: { name: 'Skip', col: 0xe0b020 }, cart: { name: 'Site dumper' } } },
  };
  const ACTIVE = (typeof process !== 'undefined' && process.env && process.env.THEME) || (typeof location !== 'undefined' && new URLSearchParams(location.search).get('scene')) || 'mine';
  let TH = THEMES[ACTIVE];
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
  const DK = 0.8, DP = 3.6, LEDGE = 2.2, TQ = 1.4;
  const rng = seed => { let a = (seed * 0x9E3779B1) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const pick = (R, a) => a[R() * a.length | 0], rnd = (R, a, b) => a + R() * (b - a), r1 = v => Math.round(v * 10) / 10;
  const floorOf = (t, s) => { let y = t.y0 || 0; for (let k = 0; k < s; k++) y += t.st[k].h + DK; return y; };       // the floor of storey s; s = st.length is the roof
  const roof = t => floorOf(t, t.st.length);
  function make(r) {
    const T = r.towers, br = r.bridges || [], out = [];
    T.forEach((t, ti) => { const low = t.st.findIndex(q => q.mat === 'timber');
      t.st.forEach((q, s) => { const h0 = floorOf(t, s);
        if (q.mat === 'crib') { const k = Math.max(2, Math.round(q.h / 1.8)); for (let c = 0; c < k; c++) out.push(P('timber', t.u, h0 + c * q.h / k, 0, 2 * q.half + t.bw, q.h / k, 3, { tower: ti, storey: s, crib: true })); }
        else for (const side of [-1, 1]) out.push(q.mat === 'stone' || q.rockSide === side ? P('stone', t.u + side * q.half, h0, 0, 2.8, q.h, 3, { tower: ti, storey: s, side }) : P('timber', t.u + side * q.half, h0, 0, t.bw, q.h, TQ, { tower: ti, storey: s, side, str: q.crack ? 'rotten' : q.str, way: s === low || undefined }));
        const L = t.u - q.half - t.ovL - (br.some(b => b.b === ti && b.sb === s) ? LEDGE : 0), R = t.u + q.half + t.ovR + (br.some(b => b.a === ti && b.sa === s) ? LEDGE : 0);
        out.push(P('timber', (L + R) / 2, h0 + q.h, 0, R - L, DK, DP, { tower: ti, storey: s, deck: true })); }); });
    br.forEach((b, bi) => { const A = T[b.a], B = T[b.b], x0 = A.u + A.st[b.sa].half + A.ovR + 0.4, x1 = B.u - B.st[b.sb].half - B.ovL - 0.4, y0 = floorOf(A, b.sa + 1), y1 = floorOf(B, b.sb + 1), ang = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0), u = (x0 + x1) / 2;
      out.push({ m: 'timber', pos: [u, (y0 + y1) / 2 + DK / 2 / Math.cos(ang) + 0.03, 0], size: [len, DK, DP - 0.4], rot: ang || undefined, bridge: true, beam: bi });
      if (b.load && !ang) out.push(b.platform ? P('timber', u, y0 - b.load - 0.8, 0, 6.4, 0.8, 3, { hang: bi, rope: b.load, platform: true }) : P('load', u, y0 - b.load - SIZE.load[1], 0, ...SIZE.load, { hang: bi, rope: b.load })); });
    for (const [kind, u, h] of r.items || []) out.push(P(KIND[kind], u, h, 0, ...SIZE[kind]));
    for (const e of r.extra || []) out.push({ m: e.m, pos: [e.u, e.h, 0], size: e.size, rot: e.rot || undefined, lean: !!e.rot || undefined, way: e.way, tag: e.tag, ball: e.ball, str: e.str, ...(e.x || {}) });
    out.forEach((p, i) => { p.i = i; }); for (const p of out) { if (p.hang !== undefined) p.anchor = out.findIndex(q => q.beam === p.hang); if (p.propTag) p.anchor = out.findIndex(q => q.tag === p.propTag); }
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
    if (o.rock) st[0].mat = 'stone'; else if (o.crib || (o.crib !== false && st.length > 1 && R() < 0.14)) st[0].mat = 'crib'; else if (o.lop !== false && R() < 0.2) st[0].rockSide = pick(R, [-1, 1]);      // lopsided: one rock leg, so the timber one is the way in
    st.forEach((q, s) => { if (q.mat === 'timber') { const v = R(); if (v < 0.12) q.str = 'rotten'; else if (v < 0.22 && s) q.str = 'tough'; } });
    if (st.length > 3 && R() < 0.22) st[1 + (R() * (st.length - 2) | 0)].mat = 'stone';
    if (TH.crack) { const q = st.find(v => v.mat === 'timber'); if (q) q.crack = true; const up = st.filter(v => v.mat === 'timber' && !v.crack); if (up.length && R() < (TH.crackMore || 0)) up[R() * up.length | 0].crack = true; }
    const ov = () => o.slim ? r1(rnd(R, 1.1, 1.4)) : r1(rnd(R, 1.1, 2.3)); return { u: 0, y0: o.y0 || 0, half: st[0].half, bw, ovL: ov(), ovR: ov(), st }; }
  const extras = (R, n, lo = 3.5, hi = 6.8) => Array.from({ length: n }, () => r1(rnd(R, lo, hi)));
  // towers in a row: gaps[i] is the clear gap between tower i's deck and tower i+1's; then centred on the pad
  function row(T, gaps) { let x = 0; T.forEach((t, i) => { if (i) x += T[i - 1].st[0].half + T[i - 1].ovR + gaps[i - 1] + t.ovL + t.st[0].half; t.u = x; }); const mid = (T[0].u - T[0].st[0].half + T[T.length - 1].u + T[T.length - 1].st[0].half) / 2; T.forEach(t => { t.u = r1(t.u - mid); }); return T; }
  const gapMid = (A, B) => (A.u + A.st[0].half + A.ovR + B.u - B.st[0].half - B.ovL) / 2;
  const roomy = (t, s) => t.st[s].mat !== 'crib' && t.st[s].h >= 3.1 && 2 * t.st[s].half - (t.st[s].mat === 'stone' ? 2.8 : t.bw) >= 2.5;
  // a goblin inside a tower, as near storey s as there is room; on the roof if nowhere
  function inT(t, s, used) { const order = t.st.map((q, k) => k).sort((a, b) => Math.abs(a - s) - Math.abs(b - s)); for (const k of order) if (roomy(t, k) && !used.has(t.u + ':' + k)) { used.add(t.u + ':' + k); return ['gob', t.u, floorOf(t, k)]; } return null; }
  // what stands on a roof: a rock, a post on end, crates, a hut, an A-frame of two leaning planks with a goblin under it
  function topOf(R, t, I, X, kind) { const y = roof(t), k0 = kind || pick(R, ['rock', 'rock', 'post', 'crates', 'hut', 'hut', 'aframe', 'aframe', 'none']), k = TH.noLean && k0 === 'aframe' ? 'hut' : k0, top = t.st[t.st.length - 1];
    if (k === 'rock') I.push(['rock', t.u + r1(rnd(R, -1, 1)), y]);
    if (k === 'post') X.push({ m: 'timber', u: t.u + r1(rnd(R, -1.2, 1.2)), h: y + 1.9, size: [1.3, 3.8, 1.3] });
    if (k === 'crates') { const u = t.u + pick(R, [-1.4, 0, 1.4]); I.push(['crate', u, y], ['crate', u, y + 2.6]); if (R() < 0.6) I.push(['gob', u, y + 5.2]); }
    if (k === 'hut') { const w = Math.min(top.half - 0.3, 2.3), hh = r1(rnd(R, 2.9, 3.6)); for (const s of [-1, 1]) X.push({ m: 'timber', u: t.u + s * w, h: y + hh / 2, size: [1, hh, 1.2] }); X.push({ m: 'timber', u: t.u, h: y + hh + 0.3, size: [2 * w + 2, 0.6, 2.8] }); I.push(['gob', t.u, y]); if (R() < 0.5) I.push(['crate', t.u + pick(R, [-1, 1]), y + hh + 0.6]); }
    if (k === 'aframe') { const L = 5, a = 0.6, sx = L / 2 * Math.sin(a), cy = L / 2 * Math.cos(a), off = 0.42 / Math.cos(a) + 0.05; for (const s of [-1, 1]) { X.push({ m: 'timber', u: t.u + s * (sx + off), h: y + cy + 0.2, size: [0.8, L, 2.6], rot: s * a }); X.push({ m: 'stone', u: t.u + s * (2 * sx + off + 1.05), h: y + 0.45, size: [1, 0.9, 2.2] }); } I.push(['gob', t.u, y]); }
    return k; }
  // a plank leaning against the outside of a tower's bottom storey, its foot against a rock chock
  function brace(R, t, side, X) { const q = t.st[0]; if (TH.noLean) return; if (q.mat !== 'timber' || q.rockSide === side || q.h < 4.4 || t.y0) return; const a = rnd(R, 0.36, 0.5), L = Math.min(q.h * 0.92 / Math.cos(a), 8), face = t.u + side * (q.half + t.bw / 2), sx = L / 2 * Math.sin(a), off = 0.42 / Math.cos(a) + 0.06;
    X.push({ m: 'timber', u: face + side * (sx + off), h: L / 2 * Math.cos(a) + 0.2, size: [0.8, L, 2.4], rot: side * a }); X.push({ m: 'stone', u: face + side * (2 * sx + off + 1.1), h: 0.5, size: [1.1, 1, 2.2] }); }
  function dress(R, T, I, X, { bare = [], braces = 0.5 } = {}) { T.forEach((t, i) => { if (!bare.includes(i)) topOf(R, t, I, X); }); if (R() < braces) brace(R, T[0], -1, X); if (R() < braces) brace(R, T[T.length - 1], 1, X); }
  const bridgeGap = R => r1(rnd(R, 5, 8.5)), kegGap = R => r1(rnd(R, 3.2, 5));
  // ---------- forms that are not towers (each returns its half width) ----------
  const deg = Math.PI / 180;
  // a gate: two rock piers, a timber corbel on each, a rock lintel across. Break a corbel and the lintel comes down.
  function gate(R, u, y0, I, X) { const H = r1(rnd(R, 5, 7.5)), w = r1(rnd(R, 4.2, 5.2));
    for (const s of [-1, 1]) { X.push({ m: 'stone', u: u + s * w, h: y0 + H / 2, size: [3, H, 3] }); X.push({ m: 'timber', u: u + s * w, h: y0 + H + 1.5, size: [2.8, 3, 3.8], way: true, tag: 'corbel' }); }
    X.push({ m: 'stone', u, h: y0 + H + 3 + 0.9, size: [2 * w + 4, 1.8, 3], tag: 'lintel' }); I.push(['gob', u - 1.4, y0], ['gob', u, y0 + H + 4.8]); if (R() < 0.5) I.push(['crate', u + 1.6, y0]); else I.push(['gob', u + 1.5, y0]);
    return w + 2; }
  // a wall of blocks in courses, mostly timber, a goblin on top and one sheltering beside it
  function wall(R, u, y0, I, X) { const rows = 3 + (R() * 2 | 0); for (let r = 0; r < rows; r++) { const n = 3, sh = r % 2 ? 0.8 : 0; for (let c = 0; c < n; c++) { const v = R(); X.push({ m: v < 0.2 ? 'stone' : 'timber', u: u + sh + (c - (n - 1) / 2) * 3.05, h: y0 + r * 2 + 1, size: [3, 2, 3], str: v > 0.82 ? 'rotten' : undefined, way: !r && v >= 0.2 || undefined, tag: 'block' }); } }
    I.push(['gob', u + pick(R, [-1.5, 0, 1.5]), y0 + rows * 2]); return 4.6; }
  // a pyramid of crates or logs with a goblin on top
  function pyramid(R, u, y0, I, X) { const logs = R() < 0.45, n = 3 + (R() < 0.3 ? 1 : 0), w = logs ? 3.1 : 2.6, h = logs ? 2 : 2.6;
    for (let r = 0; r < n; r++) for (let c = 0; c < n - r; c++) { const x = u + (c - (n - r - 1) / 2) * (w + 0.05); if (logs) X.push({ m: 'timber', u: x, h: y0 + r * h + h / 2, size: [w, h, 3], way: !r || undefined, tag: 'log' }); else I.push(['crate', x, y0 + r * h]); }
    I.push(['gob', u, y0 + n * h]); return n * w / 2 + 0.2; }
  // a chute: a rock shelf with a boulder on it held by a timber block, and a rock slide down toward the rest of the build.
  // dir +1 slides toward +u. n boulders. Ground pieces are fixed rock.
  function chute(R, u, dir, I, X, G, n = 1) { const H = r1(rnd(R, 7, 9.5)), Ls = 5 + n * 3.6, tilt = (n > 1 ? 2.4 : 6) * deg, big = n > 1, run = (H - 1.4) / Math.tan(31 * deg), a = Math.atan2(1.4 - H, run), len = Math.hypot(run, H - 1.4), half = (Ls + run) / 2;
    const us = u - dir * (half - Ls / 2), x0 = us + dir * Ls / 2, x1 = x0 + dir * run, top = H - 0.2;
    G.push({ pos: [us, H - 1.5], size: [Ls, 3, 4.6], rot: -dir * tilt }, { pos: [us, (H - 2.6) / 2], size: [Ls - 1, H - 2.6, 4] });
    G.push({ pos: [(x0 + x1) / 2, (top + 1.4) / 2 - 1 / Math.cos(a) - 0.1], size: [len + 0.6, 2, 4.4], rot: dir * a });
    const yAt = x => H + 0.05 - dir * (x - us) * Math.tan(tilt); let x = us + dir * (Ls / 2 - 1.5);
    X.push({ m: 'timber', u: x, h: yAt(x) + (big ? 1.4 : 1.25), size: big ? [2.6, 2.7, 3.6] : [2.4, 2.4, 3.4], way: true, tag: 'chock' }); x -= dir * (big ? 3.05 : 2.95);
    for (let k = 0; k < n; k++) { X.push({ m: 'stone', u: x, h: yAt(x) + 1.75, size: [3.4, 3.4, 3.4], ball: true, tag: 'boulder' }); x -= dir * 3.5; }
    I.push(['gob', x + dir * 0.4, yAt(x) + 0.05]); return half + 0.4; }
  // ---------- counterweighted arms (book 6) ----------
  // An arm is one rigid piece (a beam or a log, with parts fixed to it) that turns about a pivot in the plane of the build.
  // It is held still until it is set off: its tie rope is cut, its prop is knocked out, or the ball hits its basket (or a
  // blast reaches it). dir +1 works toward +u. Each returns { lo, hi }: how far it reaches either side of u.
  //   x.arm 'fling' | 'tip' | 'swing'   x.pl the pivot in the piece's own frame   x.parts [{ m, off, size }] fixed to it
  //   x.hold 'rope' | 'prop'   x.tie { u, h0, h1 } the rope   x.propTag the prop's tag   x.basket { off, r } what a ball can hit
  const rotv = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  let armN = 0;
  function armPiece(X, G, P, pl, rot, size, x) { const c = rotv(pl, rot), pos = [P[0] - c[0], P[1] - c[1]], at = l => { const v = rotv(l, rot); return [pos[0] + v[0], pos[1] + v[1]]; };
    x.pl = pl; x.armId = ++armN; X.push({ m: 'arm', u: pos[0], h: pos[1], size, rot, x }); return { at, id: armN }; }
  function hold(X, a, x, kind, tieAt, propAt, y0, id, sag = 0) { if (kind === 'rope') { const t = a.at(tieAt); x.hold = 'rope'; x.tie = { u: t[0], h0: y0, h1: t[1] - 0.4 }; }
    else { const t = a.at(propAt), h = t[1] - y0 - 0.06 - sag; x.hold = 'prop'; x.propTag = 'prop' + id; X.push({ m: 'timber', u: t[0], h: y0 + h / 2, size: [2, h, 1.8], way: true, tag: 'prop' + id }); } }
  // the catapult: a boulder in a cup on the long end, a basket of ore on the short one. The basket drops and the boulder is lobbed toward dir.
  const FLING = { La: 7.5, Ls: 5, Hp: 4.9, a: 32 * deg, ball: 2.4, dens: 24, range: 13 };
  function fling(R, u, dir, y0, kind, I, X, G) { const F = FLING, Lb = F.La + F.Ls, P = [u, y0 + F.Hp + 0.7], x = { arm: 'fling' }, bx = dir * (Lb / 2 - 1.6);
    x.parts = [{ m: 'weight', off: [bx, -1.9], size: [3, 3, 2.8], dens: F.dens }, { m: 'arm', off: [-dir * (Lb / 2 - 0.25), 1.2], size: [0.5, 1.6, 2.4] }];
    x.basket = { off: [bx, -1.9], r: 1.9 }; G.push({ pos: [u, y0 + F.Hp / 2], size: [2, F.Hp, 3], arm: armN + 1 });
    const a = armPiece(X, G, P, [dir * (F.La - F.Ls) / 2, 0], dir * F.a, [Lb, 0.8, 2.4], x), b = a.at([-dir * (Lb / 2 - 0.55 - F.ball / 2), 0.4 + F.ball / 2 + 0.03]);
    X.push({ m: 'stone', u: b[0], h: b[1], size: [F.ball, F.ball, F.ball], ball: true, tag: 'shot' });
    hold(X, a, x, kind, [-dir * (Lb / 2 - F.La * 0.5), -0.4], [bx, -3.4], y0, a.id, 1.5 * Math.sin(F.a));
    return { lo: F.La * Math.cos(F.a) + 0.6, hi: F.Ls + 1.2 }; }
  // the see-saw: goblins on the light end, a basket of ore on the other over a keg. The basket drops and they are thrown off.
  function tip(R, u, dir, y0, kind, I, X, G) { const Hp = 7, L = 7, P = [u, y0 + Hp + 0.7], x = { arm: 'tip' }, bx = dir * (L - 1.6);
    x.parts = [{ m: 'weight', off: [bx, -1.9], size: [3, 3, 2.8], dens: 5 }]; x.basket = { off: [bx, -1.9], r: 1.9 }; G.push({ pos: [u, y0 + Hp / 2], size: [2, Hp, 3], arm: armN + 1 });
    const a = armPiece(X, G, P, [0, 0], 0, [2 * L, 0.8, 2.6], x); hold(X, a, x, kind, [-dir * (L - 0.2), -0.4], [bx + dir * 1.05, -3.4], y0, a.id); if (kind !== 'rope') X[X.length - 1].size[0] = 0.9;
    I.push(['gob', u - dir * (L - 1.8), P[1] + 0.4], ['gob', u - dir * (L - 4.4), P[1] + 0.4]); I.push(['keg', u + bx - (kind === 'rope' ? 0 : dir * 0.6), y0]);
    return { lo: L + 0.2, hi: L + 0.2 }; }
  // the swinging log: a heavy log on a gallows that stands behind the build, drawn back and held. Let go, it swings through whatever stands toward dir.
  const SWING = { L: 10, Hg: 13.5, a: 62 * deg };
  function swing(R, u, dir, y0, kind, I, X, G) { const W = SWING, P = [u, y0 + W.Hg - 0.2], x = { arm: 'swing', punch: true, stem: true, dens: 5, basket: { off: [0, 0], r: 2 } };
    G.push({ pos: [u, y0 + W.Hg / 2, 3.6], size: [2.4, W.Hg, 2.4] }, { pos: [u, y0 + W.Hg + 0.5, 1.6], size: [1.6, 1, 5.6] });
    const a = armPiece(X, G, P, [0, W.L], -dir * W.a, [3, 3, 3], x); { const lg = a.at([0, 0]); if (kind === 'rope') { x.hold = 'rope'; x.tie = { u: lg[0], h0: y0, h1: lg[1] - 1.6 }; } else { const h = lg[1] - 2.1 - y0 - 0.06; x.hold = 'prop'; x.propTag = 'prop' + a.id; X.push({ m: 'timber', u: lg[0], h: y0 + h / 2, size: [2.6, h, 1.8], way: true, tag: 'prop' + a.id }); } }
    return { lo: W.L * Math.sin(W.a) + 1.6, hi: 1.3, reach: W.L * Math.sin(W.a) }; }
  const ARMS = { fling, tip, swing };
  // ---------- mix and match: a build from parts chosen separately ----------
  // tier 1 is a small build for the start of a run, tier 4 a sprawling one. Slots in a row are towers or other forms; some
  // stand on a rock step; neighbouring towers are joined by a bridge, a ramp, a beam with a bucket or a platform hung from
  // it, or stand apart with a keg between them.
  const SLOTS = [0, [1, 2, 2], [2, 3], [3], [3, 4, 4]], CAP = [0, 4, 6, 7, 8];
  function compose(R0, tier) { for (let attempt = 0; attempt < 40; attempt++) { const R = R0, r = tryCompose(R, tier); if (r) return r; } throw new Error('no build'); }
  function tryCompose(R, tier) {
    const n = pick(R, SLOTS[tier]), kinds = [], I = [], X = [], G = [], used = new Set();
    for (let i = 0; i < n; i++) { const v = R(), end = (i === 0 || i === n - 1) && n > 1; kinds.push(v < 0.5 ? 'tower' : v < 0.59 ? (tier > 1 ? 'gate' : 'tower') : v < 0.71 ? (tier > 1 ? 'wall' : 'pyramid') : v < 0.84 ? 'pyramid' : end && !kinds.includes('chute') ? 'chute' : 'tower'); }
    if (!kinds.includes('tower')) kinds[kinds[0] === 'chute' ? n - 1 : 0] = 'tower'; if (tier === 1 && n === 1) kinds[0] = 'tower';
    const y0 = kinds.map(k => k !== 'chute' && tier > 1 && R() < 0.32 ? pick(R, [2, 3, 4.5]) : 0);
    // links between neighbouring towers, and the deck levels they ask of each tower
    const links = [], need = kinds.map(() => []), noTop = new Set();
    for (let i = 0; i + 1 < n; i++) { if (kinds[i] !== 'tower' || kinds[i + 1] !== 'tower') { links.push(null); continue; }
      const v = R(), kind = tier === 1 ? (v < 0.6 ? 'bridge' : 'keg') : v < 0.38 ? 'bridge' : v < 0.54 ? (TH.noLean ? 'bridge' : 'ramp') : v < 0.76 ? 'beam' : 'keg', base = Math.max(y0[i], y0[i + 1]);
      const D = r1(base + (kind === 'beam' ? (tier > 2 ? rnd(R, 14, 22) : rnd(R, 10, 14)) : tier === 1 ? rnd(R, 5.5, 9) : rnd(R, 7.5, 13))), d2 = kind === 'ramp' ? r1(D + rnd(R, 1.2, 2.2) * pick(R, [-1, 1])) : D;
      links.push({ kind, a: D, b: d2 }); if (kind !== 'keg') { need[i].push(D); need[i + 1].push(d2); if (kind === 'beam') { noTop.add(i); noTop.add(i + 1); } } }
    // the towers
    const T = kinds.map((k, i) => { if (k !== 'tower') return null; const lv = need[i].slice().sort((a, b) => a - b), hs = []; let y = y0[i];
      for (const L of lv) { if (L - y < 4.35) return 0; hs.push(...under(R, r1(L - y))); y = L; }
      const beamTop = noTop.has(i); if (beamTop && links.some((l, li) => l && l.kind === 'beam' && ((li === i && l.a < y - 0.05) || (li === i - 1 && l.b < y - 0.05)))) return 0;
      const ex = beamTop ? 0 : lv.length ? [0, R() * 2 | 0, R() * 2 | 0, R() * 3 | 0, 1 + (R() * 2 | 0)][tier] : [0, 2, 2 + (R() * 2 | 0), 3 + (R() * 2 | 0), 3 + (R() * 3 | 0)][tier];
      return tower(R, hs.concat(extras(R, ex)), { y0: y0[i], crib: tier === 1 ? false : undefined }); });
    if (T.some(t => t === 0)) return null;
    // place the slots in a row
    const halfOf = [], form = []; let x = 0; const centres = [];
    kinds.forEach((k, i) => { const hw = k === 'tower' ? T[i].st[0].half + Math.max(T[i].ovL, T[i].ovR) : k === 'gate' ? 7.2 : k === 'wall' ? 4.6 : k === 'pyramid' ? 4.4 : 9.5; halfOf.push(hw);
      if (i) { const l = links[i - 1], gap = l ? (l.kind === 'keg' ? kegGap(R) : l.kind === 'beam' ? r1(rnd(R, 5.6, 7.6)) : bridgeGap(R)) : r1(rnd(R, 2.6, 4.4)); x += halfOf[i - 1] + gap + hw; } centres.push(x); });
    const mid = (centres[0] - halfOf[0] + centres[n - 1] + halfOf[n - 1]) / 2; centres.forEach((c, i) => { centres[i] = r1(c - mid); if (T[i]) T[i].u = centres[i]; });
    if (centres[n - 1] + halfOf[n - 1] > 27) return null;
    // rock steps under some slots
    kinds.forEach((k, i) => { if (y0[i]) G.push({ pos: [centres[i], y0[i] / 2], size: [2 * halfOf[i] + 1.6, y0[i], 5.2] }); });
    // the forms
    kinds.forEach((k, i) => { const u = centres[i]; if (k === 'gate') gate(R, u, y0[i], I, X); if (k === 'wall') wall(R, u, y0[i], I, X); if (k === 'pyramid') pyramid(R, u, y0[i], I, X); if (k === 'chute') chute(R, u, i === 0 ? 1 : -1, I, X, G); });
    // what joins and fills the gaps
    const towers = T.filter(Boolean), ti = i => towers.indexOf(T[i]), bridges = [], lvOf = (t, y) => t.st.findIndex((q, s) => Math.abs(floorOf(t, s + 1) - y) < 0.12);
    for (let i = 0; i + 1 < n; i++) { const l = links[i], A = T[i], B = T[i + 1], gm = A && B ? gapMid(A, B) : (centres[i] + halfOf[i] + centres[i + 1] - halfOf[i + 1]) / 2, gy = Math.max(0, Math.min(y0[i], y0[i + 1]) ? 0 : 0);
      if (!l) { if (R() < 0.75 && kinds[i] !== 'chute' && kinds[i + 1] !== 'chute') I.push(['keg', gm, 0]); continue; }      // a keg between neighbours that are not joined, most of the time: it is what lets one ball reach both
      if (l.kind === 'keg') { I.push(['keg', gm, 0]); if (tier > 2 && R() < 0.5) I.push(['keg', gm, 2.8]); continue; }
      const sa = lvOf(A, l.a), sb = lvOf(B, l.b); if (sa < 0 || sb < 0) return null;
      if (l.kind === 'beam') { const plat = R() < 0.4, drop = r1(rnd(R, 3, 6)); bridges.push({ a: ti(i), sa, b: ti(i + 1), sb, load: drop, platform: plat }); I.push(['keg', gm, 0]); if (plat) I.push(['gob', gm - 1.6, l.a - drop - 0.8 + 0.8], ['gob', gm + 1.6, l.a - drop]); }
      else { bridges.push({ a: ti(i), sa, b: ti(i + 1), sb }); if (l.kind === 'bridge') { if (R() < 0.45) I.push(['cart', gm, l.a + DK], ['gob', gm, l.a + DK + 1.8]); else I.push(['gob', gm, l.a + DK]); } const v = R(); if (v < 0.45) I.push(['keg', gm, 0]); else if (v < 0.7) I.push(['crate', gm, 0], ['gob', gm, 2.6]); } }
    kinds.forEach((k, i) => { const t = T[i]; if (!t) return; I.push(inT(t, 0, used), inT(t, t.st.length - 1, used)); if (tier > 2) I.push(inT(t, 2, used)); if (!noTop.has(i)) topOf(R, t, I, X); });
    if (T[0] && R() < 0.4) brace(R, T[0], -1, X); if (T[n - 1] && R() < 0.4) brace(R, T[n - 1], 1, X);
    const names = { gate: 'Gate', wall: 'Block Wall', pyramid: 'Pyramid', chute: 'Boulder Chute' }, tw = towers.length, parts = kinds.filter(k => k !== 'tower').map(k => names[k]).filter((v, i2, a) => a.indexOf(v) === i2);
    const tn = links.some(l => l && l.kind === 'beam') ? (tw > 2 ? 'Double Gantry' : 'Gantry') : ['', 'Hoist', 'Twin Hoists', 'Three Stacks', 'Four Stacks'][tw];
    return { towers, bridges, items: I.filter(Boolean), extra: X, ground: G, kinds, links: links.map(l => l ? l.kind : '-'), tier, name: parts.concat(tn).slice(0, 2).join(' and '), cap: CAP[tier] };
  }
  // ---------- set pieces, designed by hand (they pass the same checks as the rest) ----------
  const SETS = [
    { name: 'The Ore Chute', note: 'A boulder on a rock shelf behind a timber block. Its slide runs down at a hut, a keg and a tall tower.', make(R) { const I = [], X = [], G = [], used = new Set();
      const h1 = tower(R, [4.4], { half: 2.8, crib: false, lop: false }), big = tower(R, [5.2, 4.4, 6, 4], { half: 3.4, crib: false, lop: false });
      const T = [h1, big]; h1.u = 6.2; h1.ovL = 1.1; h1.ovR = 1.3; big.u = 18.4; big.ovL = big.ovR = 1.3; chute(R, -12, 1, I, X, G, 1);
      I.push(['keg', gapMid(h1, big), 0], ['gob', big.u + 7.5, 0]); for (const t of T) I.push(inT(t, 0, used), inT(t, 1, used), inT(t, t.st.length - 1, used)); I.push(['gob', h1.u, roof(h1)]); topOf(R, big, I, X, 'hut');
      return { towers: T, bridges: [], items: I.filter(Boolean), extra: X, ground: G, kinds: ['chute', 'tower', 'tower'], links: [], tier: 4, cap: 8 }; } },
    { name: 'The Keystone Gate', note: 'A great rock gate on timber corbels with goblins on the lintel, kegs in the gateway, a tower either side on a rock step and a keg at the foot of each.', make(R) { const I = [], X = [], G = [], used = new Set();
      const A = tower(R, [5.4, 4.6, 5.8], { half: 3, y0: 3, crib: false }), B = tower(R, [4.4, 6.2, 3.8, 4.6], { half: 3.2, y0: 2, crib: false }); A.u = -17; B.u = 17.5;
      G.push({ pos: [A.u, 1.5], size: [11, 3, 5.2] }, { pos: [B.u, 1], size: [11.4, 2, 5.2] });
      for (const s of [-1, 1]) { X.push({ m: 'stone', u: s * 6.2, h: 5, size: [3.4, 10, 3] }); X.push({ m: 'timber', u: s * 6.2, h: 11.5, size: [3, 3, 3.8], way: true, tag: 'corbel' }); } X.push({ m: 'stone', u: 0, h: 14, size: [17, 2, 3], tag: 'lintel' });
      I.push(['keg', -1.8, 0], ['keg', 1.8, 0], ['keg', -10.4, 0], ['keg', 10.6, 0], ['gob', -4.5, 15], ['gob', 0, 15], ['gob', 4.5, 15]); for (const t of [A, B]) I.push(inT(t, 0, used), inT(t, 1, used), inT(t, t.st.length - 1, used)); topOf(R, A, I, X, 'hut'); topOf(R, B, I, X, 'post'); brace(R, B, 1, X);
      return { towers: [A, B], bridges: [], items: I.filter(Boolean), extra: X, ground: G, kinds: ['tower', 'gate', 'tower'], links: [], tier: 4, cap: 8 }; } },
    { name: 'The Hanging Camp', note: 'Two tall towers with a beam across the top and the goblins\' camp hung under it on ropes, over a stack of kegs; a log pyramid and a wall beside them.', make(R) { const I = [], X = [], G = [], used = new Set(), D = 24.6;
      const A = tower(R, split(R, D, 4), { half: 3.2, crib: false, lop: false }), B = tower(R, split(R, D, 5), { half: 3, crib: false, lop: false }); A.u = -9.5; B.u = 7; A.ovR = B.ovL = 1.3;
      const m = gapMid(A, B); I.push(['keg', m, 0], ['keg', m, 2.8], ['gob', m - 2, D - 4.8], ['gob', m + 2, D - 4.8]);
      pyramid(R, 19, 0, I, X); wall(R, -21, 0, I, X); for (const t of [A, B]) I.push(inT(t, 0, used), inT(t, 2, used)); topOf(R, A, I, X, 'rock'); topOf(R, B, I, X, 'post');
      return { towers: [A, B], bridges: [{ a: 0, sa: A.st.length - 1, b: 1, sb: B.st.length - 1, load: 4.8, platform: true }], items: I.filter(Boolean), extra: X, ground: G, kinds: ['wall', 'tower', 'tower', 'pyramid'], links: [], tier: 4, cap: 8 }; } },
  ];
  // the Demolition yard's own hand-made set pieces (book 7, Rhys's pick: hand-make some), then the mine's three
  const YARD_SETS = [
    { name: 'The Car Park', note: 'Three concrete frames with slabs across between them, gas bottles under each slab and the gremlins on the decks.', make(R) { const I = [], X = [], G = [], used = new Set();
      const A = tower(R, [4.4, 4.4, 4.4], { half: 3.2, crib: false, lop: false }), B = tower(R, [4.4, 4.4, 4.4, 4.4], { half: 3.2, crib: false, lop: false }), C = tower(R, [4.4, 4.4, 4.4], { half: 3.2, crib: false, lop: false });
      A.u = -19; B.u = 0; C.u = 19; for (const t of [A, B, C]) { t.ovL = t.ovR = 1.2; for (const q of t.st) q.crack = false; t.st[0].crack = true; }
      I.push(['keg', gapMid(A, B), 0], ['keg', gapMid(B, C), 0]); for (const t of [A, B, C]) I.push(inT(t, 1, used), inT(t, t.st.length - 1, used)); topOf(R, B, I, X, 'post');
      return { towers: [A, B, C], bridges: [{ a: 0, sa: 1, b: 1, sb: 1 }, { a: 1, sa: 1, b: 2, sb: 1 }, { a: 0, sa: 2, b: 1, sb: 2 }], items: I.filter(Boolean), extra: X, ground: G, kinds: ['tower', 'tower', 'tower'], links: ['bridge', 'bridge'], tier: 4, cap: 8 }; } },
    { name: 'The Skip Hoist', note: 'Two tall frames with a beam across the top and a skip of rubble hung under it over the gas bottles; a glazed lobby and a wall of blocks either side.', make(R) { const I = [], X = [], G = [], used = new Set(), D = 17.6;
      const A = tower(R, split(R, D, 3), { half: 3, crib: false, lop: false }), B = tower(R, split(R, D, 3), { half: 3, crib: false, lop: false }); for (const t of [A, B]) t.st[1].crack = true; A.u = -8; B.u = 8; A.ovR = B.ovL = 1.3;
      const m = gapMid(A, B); I.push(['keg', m, 0], ['keg', m + 2.8, 0]); for (const t of [A, B]) I.push(inT(t, 0, used), inT(t, 2, used), inT(t, t.st.length - 1, used));
      pyramid(R, 21, 0, I, X); wall(R, -21, 0, I, X);
      return { towers: [A, B], bridges: [{ a: 0, sa: A.st.length - 1, b: 1, sb: B.st.length - 1, load: 4.2 }], items: I.filter(Boolean), extra: X, ground: G, kinds: ['wall', 'tower', 'tower', 'pyramid'], links: ['load'], tier: 4, cap: 8 }; } },
    { name: 'The Tower Block', note: 'One tall concrete block in the middle, cracked low down, with a shorter frame leaning on it from each side; gas bottles at its foot.', make(R) { const I = [], X = [], G = [], used = new Set();
      const C = tower(R, [5, 4.4, 4.4, 4.4, 4.4], { half: 3.4, crib: false, lop: false }), A = tower(R, [4.4, 4.4], { half: 3, crib: false, lop: false }), B = tower(R, [4.4, 4.4, 4.4], { half: 3, crib: false, lop: false });
      A.u = -17; C.u = 0; B.u = 17; for (const t of [A, B, C]) t.ovL = t.ovR = 1.1; C.st[1].crack = true; B.st[1].crack = true;
      I.push(['keg', gapMid(A, C), 0], ['keg', gapMid(C, B), 0]); for (const t of [A, C, B]) I.push(inT(t, 0, used), inT(t, t.st.length - 1, used)); I.push(inT(C, 2, used)); topOf(R, C, I, X, 'hut');
      return { towers: [A, C, B], bridges: [{ a: 0, sa: 1, b: 1, sb: 1 }, { a: 1, sa: 2, b: 2, sb: 2 }], items: I.filter(Boolean), extra: X, ground: G, kinds: ['tower', 'tower', 'tower'], links: ['bridge', 'bridge'], tier: 4, cap: 8 }; } },
  ];
  // the templates: s1 to s4 are mix-and-match builds by size, set the hand-made ones (seed 1, 2, 3)
  // a build with a counterweighted arm at one end of a small mix-and-match build. Seeds 1 to 6: catapult, see-saw, swinging log, held by a rope, then by a prop.
  const shift = (r, d) => { for (const t of r.towers) t.u += d; for (const q of r.items) q[1] += d; for (const e of r.extra) { e.u += d; if (e.x && e.x.tie) e.x.tie.u += d; } for (const g of r.ground) g.pos[0] += d; };
  const ARMNAME = { fling: 'Catapult', tip: 'See-saw', swing: 'Swinging Log' };
  function armBuild(R, seed) { const kind = ['fling', 'tip', 'swing'][(seed - 1) % 3], holdK = ((seed - 1) / 3 | 0) % 2 ? 'prop' : 'rope', dir = ((seed - 1) / 6 | 0) % 2 ? -1 : 1;
    for (let k = 0; k < 60; k++) { const sub = tryCompose(R, R() < 0.5 ? 1 : 2); if (!sub || sub.kinds.includes('chute')) continue;
      const ps = make(sub), xs = ps.flatMap(p => [p.pos[0] - p.size[0] / 2, p.pos[0] + p.size[0] / 2]).concat(sub.ground.flatMap(g => [g.pos[0] - g.size[0] / 2, g.pos[0] + g.size[0] / 2])), near = dir > 0 ? Math.min(...xs) : Math.max(...xs), far = dir > 0 ? Math.max(...xs) : Math.min(...xs);
      const I = [], X = [], G = [], e = ARMS[kind](R, 0, dir, 0, holdK, I, X, G), tw = sub.towers.slice().sort((a, b) => dir * (a.u - b.u))[0];
      if (kind === 'swing' && sub.ground.some(g => Math.abs(g.pos[0] - near) < SWING.L)) continue;      // the log would stop against a rock step
      let u = kind === 'swing' ? near - dir * (e.hi + 2) : near - dir * (e.hi + (kind === 'tip' ? 1 : 2.6)); if (kind === 'fling') { const want = tw.u - dir * FLING.range; if (dir * (want - u) < 0) u = want; else if (dir * (far - (u + dir * FLING.range)) < 2) continue; }
      const arm = { towers: [], items: I, extra: X, ground: G }; shift(arm, u); const lo = u - dir * e.lo, mid = (lo + far) / 2; if (Math.abs(far - lo) / 2 > 27) continue;
      sub.items.push(...I); sub.extra.push(...X); sub.ground.push(...G); shift(sub, -mid);
      return { ...sub, kinds: dir > 0 ? [kind, ...sub.kinds] : [...sub.kinds, kind], tier: sub.tier + 1, cap: CAP[sub.tier + 1], name: ARMNAME[kind] + ' and ' + sub.name.split(' and ')[0] }; }
    throw new Error('no build'); }
  const TEMPLATES = { s1: { make: R => compose(R, 1) }, s2: { make: R => compose(R, 2) }, s3: { make: R => compose(R, 3) }, s4: { make: R => compose(R, 4) },
    set: { make: (R, seed) => { const L = TH.sets === 'yard' ? YARD_SETS.concat(SETS) : SETS, S = L[(seed - 1) % L.length], r = S.make(R); r.name = S.name; r.note = S.note; r.set = true; return r; } }, arm: { make: armBuild } };
  const scl = (p, f) => { p.pos = p.pos.map(v => v * f); p.size = p.size.map(v => v * f); if (p.rope) p.rope *= f; if (p.pl) p.pl = p.pl.map(v => v * f); if (p.parts) p.parts = p.parts.map(q => ({ ...q, off: q.off.map(v => v * f), size: q.size.map(v => v * f) })); if (p.tie) p.tie = { u: p.tie.u * f, h0: p.tie.h0 * f, h1: p.tie.h1 * f }; if (p.basket) p.basket = { off: p.basket.off.map(v => v * f), r: p.basket.r * f }; return p; };
  const BASE = 1.25;            // the drawings above are at 80%: an Amateur's build is 1.25 times them
  // a build from a template and a seed (or from a stored recipe), at the Amateur's size
  function build(tpl, seed, recipe, theme) {
    TH = THEMES[theme || ACTIVE];
    const T = TEMPLATES[tpl], r = recipe || T.make(rng(seed * 7 + tpl.length * 131 + tpl.charCodeAt(1) + (TH.id === 'mine' ? 0 : TH.id.length * 977)), seed); { const cap = r.cap || 8, g = r.items.filter(q => q[0] === 'gob'), keep = Math.min(3, cap), drop = new Set(g.slice(keep, Math.max(keep, g.length - (cap - keep)))); r.items = r.items.filter(q => !drop.has(q)); }
    const pieces = make(r), ground = (r.ground || []).map(q => ({ pos: q.pos.map(v => v * BASE), size: q.size.map(v => v * BASE), rot: q.rot || 0, arm: q.arm }));
    for (const p of pieces) scl(p, BASE);
    const xs = pieces.flatMap(p => [p.pos[0] - p.size[0] / 2, p.pos[0] + p.size[0] / 2]).concat(ground.flatMap(q => [q.pos[0] - q.size[0] / 2, q.pos[0] + q.size[0] / 2])), n = m => pieces.filter(p => p.m === m).length;
    // the skyline: the highest thing in each of 16 columns across the build, for the sameness check
    const x0 = Math.min(...xs), x1 = Math.max(...xs), sky = Array(16).fill(0); for (const p of pieces.concat(ground)) { const a = Math.max(0, Math.floor((p.pos[0] - p.size[0] / 2 - x0) / (x1 - x0) * 16)), b = Math.min(15, Math.floor((p.pos[0] + p.size[0] / 2 - x0) / (x1 - x0) * 16 - 1e-6)); for (let c = a; c <= b; c++) sky[c] = Math.max(sky[c], p.pos[1] + p.size[1] / 2); }
    return { id: tpl + '-' + seed, theme: TH.id, tpl, seed, tier: r.tier, set: !!r.set, name: r.name, note: r.note || '', kinds: r.kinds, links: r.links, recipe: r, pieces, ground, sky, goblins: n('goblin'),
      count: pieces.length - n('goblin'), half: Math.max(...xs.map(Math.abs)), tall: Math.max(...pieces.map(p => p.pos[1] + p.size[1] / 2)),
      has: { keg: n('keg'), rope: pieces.filter(p => p.hang !== undefined).length, platform: pieces.some(p => p.platform), rock: pieces.some(p => p.m === 'stone' && p.side), lean: pieces.filter(p => p.rot && !p.arm).length, crib: pieces.some(p => p.crib), ramp: pieces.some(p => p.bridge && p.rot),
        cart: n('cart'), crate: n('crate'), boulder: pieces.filter(p => p.ball).length, step: (r.ground || []).some(q => !q.rot && q.size[1] <= 4.6), arm: pieces.filter(p => p.arm).map(p => p.arm + ':' + p.hold), rotten: pieces.some(p => p.str === 'rotten'), tough: pieces.some(p => p.str === 'tough'), forms: (r.kinds || []).filter(k => k !== 'tower') } };
  }
  // where a ball should go to hit piece i's way in: a leg or a keg at its middle, a hung load on its rope
  const aimAt = (S, i, basket) => { const p = S.pieces[i]; if (p.arm) { if (basket || !p.tie) { const v = rotv(p.basket.off, p.rot || 0); return [p.pos[0] + v[0], p.pos[1] + v[1], 0]; } return [p.tie.u, (p.tie.h0 + p.tie.h1) / 2, 0]; } return p.hang !== undefined ? [p.pos[0], p.pos[1] + p.size[1] / 2 + p.rope / 2, 0] : [p.pos[0], p.pos[1], 0]; };
  // a build at a level's size: it grows from the middle of its pad's floor, no wider than the pad lets it
  const TIER = [1, 1.6, 1.3, 1.1, 1];      // small builds are drawn bigger: fewer, chunkier pieces at the start of a run (at x1 a one-tower build was the hardest thing to hit)
  const sized = (S, L) => { const k = Math.min(L.s * TIER[S.set ? 4 : S.tier || 4], (HW - 2.5) / S.half); return { ...S, k, lv: L, ground: S.ground.map(q => ({ ...q, pos: q.pos.map(v => v * k), size: q.size.map(v => v * k) })), pieces: S.pieces.map(p => scl({ ...p }, k)) }; };
  // ---------- the rules of the tumble (the numbers the balance run settled are in LEVELS and here) ----------
  const BALL = { r: 0.9, mass: 36 };         // how big and how heavy the ball is to the build (at Amateur size)
  const GRAV = 2, CRUSH = 10;                // the build falls under twice real gravity; timber that lands or is struck at CRUSH m/s or more breaks
  const KEEP = 0.65, SNAP = 12;              // the ball breaks a timber piece it strikes at SNAP m/s or more and flies on with KEEP of its speed
  const KEG = { rb: 8, rp: 13, rc: 15, kick: 15, fuse: 0.18 };    // a keg breaks timber and crates and puts goblins out within rb (drawing units), shoves everything within rp at up to kick m/s, and sets off any keg within rc after fuse s
  const ROPE = { near: 0.6, slack: 0.7, punch: 6, keep: 0.8, roll: 0.93 };      // roll: the speed a rolling boulder keeps through a timber piece    // a rope is cut when the ball passes within near of it (plus the ball's own radius) or strikes its bucket, and lets go when its beam has moved slack or broken; falling at punch m/s or more the bucket breaks the timber it lands on and keeps `keep` of its speed
  const LAST = 0.5;                          // the last goblin of a build runs once this share of it is down (one goblin left in the wreckage was taking half the balls)
  const FLAT = 0.8;                          // when this share of the timber, crates, carts and kegs is down, the goblins left run
  // The levels. k: how scattered that player is against the game's amateur (Cannon Duel's assumption). What the level changes:
  // s the build's size (no wider than the pad lets it), r the ball's size, keep the speed the ball keeps through timber
  // (0.85 goes through three or four pieces, 0.45 through one), flat the share of the build that has to be down before the
  // goblins left run. Settled by odds.mjs so that every level takes about 2.5 balls a build, the Beginner a little under.
  const LEVELS = [
    { id: 'beginner', label: 'Beginner', k: 1.5, s: 1.4, r: 2, keep: 0.85, flat: 0.7 }, { id: 'amateur', label: 'Amateur', k: 1.0, s: 1.0, r: 1, keep: KEEP, flat: FLAT },
    { id: 'pro', label: 'Pro', k: 0.65, s: 0.62, r: 0.9, keep: 0.65, flat: 0.8 }, { id: 'tour', label: 'Tour', k: 0.42, s: 0.5, r: 0.9, keep: 0.6, flat: 0.8 }];
  const CAM = { back: 5.2, up: 1.6, fov: 46, pitch: 0.08 };
  // ---------- the other scenes' ground and pads (book 7) ----------
  const mkPads = (list, yAt) => list.map(([id, name, x, yd, y], i) => { const d = yd * YD; return { id, name, x, yd, d, hw: HW, hd: HD, y: y !== undefined ? y : Math.round(yAt(x, d + 4) * 2) / 2, n: i + 1 }; });
  // The Ice citadel: your lookout on one shore of a frozen moat 30 m down; across it the glacier climbs in ice shelves to the citadel's wall.
  const MOAT = -30;
  function iceHill(x, d) {
    if (d < 74) return MOAT;
    let y = MOAT + 22 * sm((d - 74) / 14) + Math.max(0, d - 88) * 0.27;
    y += n2(x, d) * 1.4 * sm((d - 88) / 20);
    { const ST = 6, q = (y + 1.5 * n2(x * 2.1, d * 2.1)) / ST, f = q - Math.floor(q), led = (Math.floor(q) + sm((f - 0.7) / 0.3)) * ST; y += (led - y) * sm((d - 86) / 10); }
    if (d > 196) y = y + (26 - y) * sm((d - 196) / 14);                            // the citadel's terrace
    const side = sm((Math.abs(x) - 118) / 50); y += (MOAT + 3 + 2 * n2(x * 0.5, d * 0.5) - y) * side;
    if (d > 300) y += sm((d - 300) / 300) * (140 + 90 * n2(x * 0.2 + 1, d * 0.2));    // the mountains behind
    return y;
  }
  const ICEPADS = mkPads([['shelf', 'Moat shelf', -36, 102], ['gate', 'Gate terrace', 38, 121], ['ward', 'Inner ward', -32, 144], ['keep', 'Keep terrace', 36, 166]], iceHill);
  function iceGround(x, z) { const d = -z; if (d < 4) return 0; for (const p of ICEPADS) if (Math.abs(x - p.x) <= p.hw && Math.abs(d - p.d) <= p.hd) return p.y; if (d < 20) return MOAT * sm((d - 4) / 14); return d < 74 ? MOAT + 0.15 * n2(x * 3, d * 3) : iceHill(x, d); }
  // The Demolition yard: you are up a scaffold tower at the site's edge; the yard is flat, 14 m below, and the pads are the
  // tops of what is left standing: a basement slab, a loading dock, a podium, a car park's deck.
  const LOT = -14;
  const YARDPADS = mkPads([['slab', 'Basement slab', -38, 100, -11], ['dock', 'Loading dock', 36, 118, -7], ['podium', 'Podium', -30, 141, -2], ['deck', 'Car park deck', 38, 163, 4]]);
  const heap = (x, d, cx, cd, r, h) => h * Math.max(0, 1 - Math.hypot(x - cx, d - cd) / r) ** 1.5;
  function yardGround(x, z) { const d = -z; for (const p of YARDPADS) if (Math.abs(x - p.x) <= p.hw && Math.abs(d - p.d) <= p.hd) return p.y;
    return LOT + 0.5 * n2(x * 2, d * 2) + heap(x, d, -92, 150, 30, 9) + heap(x, d, 96, 96, 26, 7) + heap(x, d, 4, 205, 34, 8) + heap(x, d, -70, 62, 20, 5) + heap(x, d, 64, 44, 16, 4); }
  const SCENES = { mine: { PADS, ground, floor: GORGE }, ice: { PADS: ICEPADS, ground: iceGround, floor: MOAT, hill: iceHill }, yard: { PADS: YARDPADS, ground: yardGround, floor: LOT } };
  const SCN = SCENES[ACTIVE];
  // pad frame <-> world
  const toWorld = (p, [u, h, w]) => [p.x + u, p.y + h, -(p.d + w)];
  const toPad = (p, [x, y, z]) => [x - p.x, y - p.y, -z - p.d];
  g.MINE = { ACTIVE, THEMES, SCENES, theme: () => TH, YD, GORGE, ground: SCN.ground, hill, SPIRES, riverD, PADS: SCN.PADS, HW, HD, MAT, TEMPLATES, build, make, aimAt, sized, LEVELS, BALL, SNAP, KEEP, GRAV, CRUSH, KEG, ROPE, FLAT, LAST, TIER, BASE, CAM, ARMS, FLING, SWING, tower, topOf, inT, compose, rng, rotv, toWorld, toPad, floorOf };
})(typeof window !== 'undefined' ? window : globalThis);
