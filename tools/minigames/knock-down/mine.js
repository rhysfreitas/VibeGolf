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
  // dens: mass per m3 in the physics; fr: friction; brittle: breaks when the ball or anything heavy meets it
  const MAT = {
    timber: { name: 'Timber', dens: 0.6, fr: 0.6, col: 0x9a6b3f },
    stone: { name: 'Rock', dens: 2.6, fr: 0.75, col: 0x8d8f94 },
    crate: { name: 'Crates', dens: 0.3, fr: 0.5, col: 0xd9b25c, brittle: true },
    cart: { name: 'Ore cart', dens: 0.9, fr: 0.04, col: 0x4a4f58 },
    knocker: { name: 'Knocker', dens: 0.45, fr: 0.5, col: 0xe07b2a },
  };
  // ---------- the pieces ----------
  const P = (m, u, h, w, sx, sy, sz, o = {}) => ({ m, pos: [u, h + sy / 2, w], size: [sx, sy, sz], ...o });
  const bent = (u, h, H, wid = 4.2, th = 1.4, o) => P('timber', u, h, 0, wid, H, th, o);     // a boarded timber bent, broadside to the tee
  const deck = (u, h, len, dp = 6, o) => P('timber', u, h, 0, len, 0.8, dp, o);
  const rock = (u, h, w, sx, sy, sz, o) => P('stone', u, h, w, sx, sy, sz, o);
  const crate = (u, h, w = 0, s = 3) => P('crate', u, h, w, s, s, s);
  const kn = (u, h, w = 0) => P('knocker', u, h, w, 2.2, 2.6, 2.2);
  const STRUCTS = {
    stack: { name: 'The Stone Gate', note: 'Two rock pillars that will not move, with a timber bridge standing on top of them. The timber is the way in.',
      weak: { at: [-5.6, 8.6, 0], label: 'either bent on the pillars' },
      pieces: [rock(-5.6, 0, 0, 5, 6, 4), rock(5.6, 0, 0, 5, 6, 4), bent(-5.6, 6, 5, 3.6, 1.3, { key: true }), bent(5.6, 6, 5, 3.6, 1.3), deck(0, 11, 15, 4.4),
        crate(-3, 11.8), kn(-3, 14.8), kn(3.5, 11.8), kn(0, 0)] },
    trestle: { name: 'The Trestle', note: 'Two spans on three bents, an ore cart on top. Take out the middle bent and both spans drop.',
      weak: { at: [0, 3, 0], label: 'the middle bent' },
      pieces: [bent(-9, 0, 7, 4), bent(0, 0, 7, 4, 1.4, { key: true }), bent(9, 0, 7, 4), deck(-4.95, 7, 9.7, 5), deck(4.95, 7, 9.7, 5),
        P('cart', 5.2, 7.8, 0, 3.2, 1.8, 2.6), kn(5.2, 9.6), kn(-5, 7.8), kn(4.6, 0)] },
    lookout: { name: 'The Lookout', note: 'A deck on two timber bents with a hut on top. Either bent brings the deck down on whoever is under it.',
      weak: { at: [-5.5, 3, 0], label: 'either bent' },
      pieces: [bent(-5.5, 0, 8, 4.4, 1.5, { key: true }), bent(5.5, 0, 8, 4.4, 1.5), deck(0, 8, 15, 5),
        crate(-4.5, 8.8), bent(-0.4, 8.8, 5, 2.6, 1.2), bent(5.4, 8.8, 5, 2.6, 1.2), deck(2.5, 13.8, 8.6, 4), kn(2.5, 14.6), kn(2.5, 8.8), kn(0, 0)] },
    crates: { name: 'The Crate Wall', note: 'Crates under a plank and a boulder. Any crate the ball meets is gone; take the column under the boulder and it all tips.',
      weak: { at: [-3, 3, 0], label: 'the crates under the boulder' },
      pieces: [crate(-3, 0), crate(0, 0), crate(3, 0), crate(-3, 3), crate(0, 3), crate(3, 3), crate(-3, 6), crate(0, 6), crate(3, 6),
        deck(0, 9, 11, 4.4), rock(-3.2, 9.8, 0, 4, 3, 3.4), kn(-3.2, 12.8), kn(3.4, 9.8), kn(0, 0, 4.6)] },
    winch: { name: 'The Winch Tower', note: 'Three storeys, tall and narrow, a rock drum on top. A solid hit on any bent and the whole tower goes over.',
      weak: { at: [-3.6, 9, 0], label: 'any bent, best the middle storey' },
      pieces: [bent(-3.6, 0, 5.5, 2.8, 1.4), bent(3.6, 0, 5.5, 2.8, 1.4), deck(0, 5.5, 10, 4.6),
        bent(-3.6, 6.3, 5.5, 2.8, 1.4, { key: true }), bent(3.6, 6.3, 5.5, 2.8, 1.4), deck(0, 11.8, 10, 4.6),
        bent(-3.6, 12.6, 5.5, 2.8, 1.4), bent(3.6, 12.6, 5.5, 2.8, 1.4), deck(0, 18.1, 10, 4.6),
        rock(0, 18.9, 0, 2.6, 2.4, 2.6), kn(0, 0), kn(0, 6.3), kn(0, 12.6)] },
  };
  // ---------- compounds (book 2): 30 to 40 pieces, built as clusters of slender towers ----------
  // A tower is one bay wide: two bents and a deck a storey, storeys 6.3 apart (a 5.5 bent and a 0.8 deck). It stands on
  // two legs with nothing to spare, so breaking either ground-floor bent brings the whole tower over. (A wide frame of
  // bays was tried first: it has support to spare, and a bottom hit brought down only 8 to 19% of it.) Towers are joined
  // by bridges that lie loose on ledges of the tower decks, and stand close enough to fall into each other.
  const PITCH = 6.3, BH = 5.5, BW = 2.4, DP = 3.6, HALF = 3, LEDGE = 2.2;
  const fl = s => s * PITCH;                                                       // the floor of storey s (0 = the pad)
  function cluster({ towers, bridges = [], rockBase = [] }) {
    const out = [];
    towers.forEach((t, ti) => { for (let s = 0; s < t.n; s++) { const h = fl(s);
      for (const side of [-1, 1]) out.push(rockBase.includes(ti) && s === 0 ? rock(t.u + side * HALF, h, 0, 3, BH, 3, { tower: ti, storey: s, side }) : bent(t.u + side * HALF, h, BH, BW, 1.4, { tower: ti, storey: s, side }));
      const L = t.u - HALF - 1.5 - (bridges.some(b => b.b === ti && b.s === s) ? LEDGE : 0), R = t.u + HALF + 1.5 + (bridges.some(b => b.a === ti && b.s === s) ? LEDGE : 0);
      out.push(P('timber', (L + R) / 2, h + BH, 0, R - L, 0.8, DP, { tower: ti, storey: s, deck: true })); } });
    for (const b of bridges) { const A = towers[b.a], B2 = towers[b.b], L = A.u + HALF + 1.5 + 0.4, R = B2.u - HALF - 1.5 - 0.4; out.push(P('timber', (L + R) / 2, fl(b.s + 1), 0, R - L, 0.8, DP - 0.4, { bridge: true })); }
    return out;
  }
  function compound(id, name, note, label, F, key, extras) { const pieces = cluster(F), k = pieces.find(q => q.tower === key[0] && q.storey === (key[2] || 0) && q.side === key[1]); k.key = true;
    STRUCTS[id] = { name, note, big: true, towers: F.towers, weak: { at: [k.pos[0], k.pos[1], 0], label }, pieces: pieces.concat(extras(F.towers)) }; }
  const cart = (u, h) => P('cart', u, h, 0, 3.2, 1.8, 2.6);
  compound('hoists', 'The Twin Hoists', 'A tall hoist tower and a shorter one, a bridge between them with an ore cart on it.', 'a ground-floor bent of the tall tower',
    { towers: [{ u: -9.5, n: 5 }, { u: 9.5, n: 3 }], bridges: [{ a: 0, b: 1, s: 1 }] }, [0, -1],
    t => [cart(0, fl(2) + 0.8), kn(0, fl(2) + 2.6), crate(0, 0), crate(0, 3), kn(0, 6), rock(-9.5, fl(5), 0, 2.6, 2.2, 2.6), rock(9.5, fl(3), 0, 2.6, 2.2, 2.6),
      kn(-9.5, 0), kn(9.5, 0), kn(-9.5, fl(2)), kn(9.5, fl(1)), kn(-9.5, fl(4))]);
  compound('stacks', 'The Three Stacks', 'Three towers of three, five and four storeys with a bridge either side of the middle one. The middle tower is the prize: it takes both bridges.', 'a ground-floor bent of the middle tower',
    { towers: [{ u: -15, n: 3 }, { u: 0, n: 5 }, { u: 15, n: 4 }], bridges: [{ a: 0, b: 1, s: 1 }, { a: 1, b: 2, s: 2 }] }, [1, 1],
    t => [crate(-15, 0), rock(0, fl(5), 0, 2.6, 2.2, 2.6), rock(15, fl(4), 0, 2.6, 2.2, 2.6), kn(-7.5, fl(2) + 0.8), kn(7.5, fl(3) + 0.8),
      kn(0, 0), kn(15, 0), kn(-15, fl(2)), kn(0, fl(3)), kn(15, fl(2))]);
  compound('mill', 'The Stamp Mill', 'Two timber towers standing on rock pillars, a tower of crates between them. The rock will not break, so the first storey of timber is the lowest place to hit.', 'a first-floor bent, over the rock',
    { towers: [{ u: -10, n: 4 }, { u: 10, n: 4 }], bridges: [{ a: 0, b: 1, s: 2 }], rockBase: [0, 1] }, [0, -1, 1],
    t => [crate(0, 0), crate(0, 3), crate(0, 6), crate(0, 9), kn(0, 12), rock(-10, fl(4), 0, 2.6, 2.2, 2.6), cart(0, fl(3) + 0.8), kn(0, fl(3) + 2.6),
      kn(-10, 0), kn(10, 0), kn(-10, fl(2)), kn(10, fl(3))]);
  compound('row', 'The Row', 'Four separate towers, three, four, three and two storeys, a cart on two of them. The widest of the four: each ball that finds a leg takes a tower.', 'a ground-floor bent of the tallest tower',
    { towers: [{ u: -15.9, n: 3 }, { u: -5.3, n: 4 }, { u: 5.3, n: 3 }, { u: 15.9, n: 2 }] }, [1, -1],
    t => [cart(-15.9, fl(3)), kn(-15.9, fl(3) + 1.8), cart(15.9, fl(2)), kn(15.9, fl(2) + 1.8), rock(-5.3, fl(4), 0, 2.6, 2.2, 2.6), crate(5.3, fl(3)),
      kn(-5.3, 0), kn(5.3, 0), kn(-5.3, fl(2)), kn(5.3, fl(2)), kn(15.9, 0)]);
  const BASE = 1.25;            // the drawings above are at 80%: an Amateur's structure is 1.25 times them
  for (const [id, s] of Object.entries(STRUCTS)) { s.id = id; s.weak.at = s.weak.at.map(v => v * BASE); s.pieces.forEach(p => { p.pos = p.pos.map(v => v * BASE); p.size = p.size.map(v => v * BASE); }); s.pieces.forEach((p, i) => { p.i = i; }); s.knockers = s.pieces.filter(p => p.m === 'knocker').length; }
  const ON = { spur: 'hoists', landing: 'stacks', bench: 'mill', terrace: 'row' };   // which sample stands on which pad in the book
  // a structure at a level's size: it grows from the middle of its pad's floor
  const sized = (s, k) => ({ ...s, k: k * BASE, weak: { ...s.weak, at: s.weak.at.map(v => v * k) }, pieces: s.pieces.map(p => ({ ...p, pos: p.pos.map(v => v * k), size: p.size.map(v => v * k) })) });
  const LEVELS = [   // structure scale; how scattered that player is against the game's amateur (Cannon Duel's assumption)
    { id: 'beginner', label: 'Beginner', s: 1.4, k: 1.5 }, { id: 'amateur', label: 'Amateur', s: 1.0, k: 1.0 },
    { id: 'pro', label: 'Pro', s: 0.75, k: 0.65 }, { id: 'tour', label: 'Tour', s: 0.58, k: 0.42 }];
  const BALL = { r: 0.9, mass: 36 };
  const GRAV = 2, CRUSH = 10;                // the structure falls under twice real gravity (it is building-sized: at 1 g a 40 m tower takes 7 s to come down); timber that lands or is struck at CRUSH m/s or more breaks
  const KEEP = 0.65, SNAP = 12;                         // the ball breaks a timber piece it strikes at this speed (m/s, about 27 mph) or more; 0 = timber only moves (book 1)      // how big and how heavy the ball is to the structure (at Amateur size)
  const CAM = { back: 5.2, up: 1.6, fov: 46, pitch: 0.08 };
  // pad frame <-> world
  const toWorld = (p, [u, h, w]) => [p.x + u, p.y + h, -(p.d + w)];
  const toPad = (p, [x, y, z]) => [x - p.x, y - p.y, -z - p.d];
  g.MINE = { YD, GORGE, ground, hill, SPIRES, riverD, PADS, HW, HD, MAT, STRUCTS, ON, sized, LEVELS, BALL, SNAP, KEEP, GRAV, CRUSH, CAM, toWorld, toPad };
})(typeof window !== 'undefined' ? window : globalThis);
