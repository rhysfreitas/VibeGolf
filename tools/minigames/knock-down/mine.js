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
  // ---------- a build: a cluster of slender towers ----------
  // A tower is one bay wide: two bents and a deck a storey, storeys 6.3 apart (a 5.5 bent and a 0.8 deck). It stands on
  // two legs with nothing to spare, so breaking either ground-floor bent brings the whole tower over. Towers are joined
  // by bridges that lie loose on ledges of the tower decks. A recipe is plain data:
  //   towers  [{ u, n, rock }]        across the pad, storeys, rock pillars for the ground floor
  //   bridges [{ a, b, s, load }]     from tower a to tower b, resting on their storey-s decks; load: a rock bucket hung
  //                                   `load` below the bridge on a rope
  //   items   [[kind, u, h]]          rock, crate, gob, cart, keg, standing at height h
  const PITCH = 6.3, BH = 5.5, BW = 2.4, DP = 3.6, HALF = 3, LEDGE = 2.2;
  const fl = s => s * PITCH;                                                       // the floor of storey s (0 = the pad)
  function make(r) {
    const T = r.towers, br = r.bridges || [], out = [];
    T.forEach((t, ti) => { for (let s = 0; s < t.n; s++) { const h = fl(s);
      for (const side of [-1, 1]) out.push(t.rock && s === 0 ? P('stone', t.u + side * HALF, h, 0, 3, BH, 3, { tower: ti, storey: s, side }) : P('timber', t.u + side * HALF, h, 0, BW, BH, 1.4, { tower: ti, storey: s, side }));
      const L = t.u - HALF - 1.5 - (br.some(b => b.b === ti && b.s === s) ? LEDGE : 0), R = t.u + HALF + 1.5 + (br.some(b => b.a === ti && b.s === s) ? LEDGE : 0);
      out.push(P('timber', (L + R) / 2, h + BH, 0, R - L, 0.8, DP, { tower: ti, storey: s, deck: true })); } });
    br.forEach((b, bi) => { const L = T[b.a].u + HALF + 1.5 + 0.4, R = T[b.b].u - HALF - 1.5 - 0.4, u = (L + R) / 2;
      out.push(P('timber', u, fl(b.s + 1), 0, R - L, 0.8, DP - 0.4, { bridge: true, beam: bi }));
      if (b.load) out.push(P('load', u, fl(b.s + 1) - b.load - SIZE.load[1], 0, ...SIZE.load, { hang: bi, rope: b.load })); });
    for (const [kind, u, h] of r.items || []) out.push(P(KIND[kind], u, h, 0, ...SIZE[kind]));
    out.forEach((p, i) => { p.i = i; }); for (const p of out) if (p.hang !== undefined) p.anchor = out.findIndex(q => q.beam === p.hang);
    return out;
  }
  // ---------- the templates: each makes a recipe from a seed ----------
  const rng = seed => { let a = (seed * 0x9E3779B1) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const inT = (t, s) => ['gob', t.u, fl(s)], top = t => fl(t.n), midU = (a, b) => (a.u + b.u) / 2;
  const TEMPLATES = {
    pair: { name: 'Twin Hoists', note: 'A tall tower and a shorter one with a bridge between them.', make(R) {
      const hi = 4 + (R() * 2 | 0), lo = 2 + (R() * 2 | 0), D = 15 + (R() * 2 | 0) * 2, flip = R() < 0.5 ? 1 : -1, s = lo - 1 - (lo > 2 && R() < 0.4 ? 1 : 0);
      const A = { u: -D / 2, n: flip > 0 ? hi : lo }, B = { u: D / 2, n: flip > 0 ? lo : hi }, m = 0, I = [];
      I.push(['cart', m, fl(s + 1) + 0.8], ['gob', m, fl(s + 1) + 2.6]); if (R() < 0.5) I.push(['keg', m, 0]); else I.push(['crate', m, 0], ['crate', m, 2.6], ['gob', m, 5.2]);
      I.push(['rock', A.u, top(A)], ['rock', B.u, top(B)], inT(A, 0), inT(B, 0), inT(A, A.n - 1), inT(B, B.n - 1)); if (hi > 4) I.push(inT(flip > 0 ? A : B, 2));
      return { towers: [A, B], bridges: [{ a: 0, b: 1, s }], items: I }; } },
    trio: { name: 'Three Stacks', note: 'Three towers with a bridge either side of the middle one. The middle tower takes both bridges with it.', make(R) {
      const ns = [3 + (R() * 2 | 0), 5, 3 + (R() * 2 | 0)], T = [-15, 0, 15].map((u, i) => ({ u, n: ns[i] })), I = [];
      const B = [{ a: 0, b: 1, s: 1 + (R() * (ns[0] - 1) | 0) }, { a: 1, b: 2, s: 1 + (R() * (ns[2] - 1) | 0) }];
      for (const b of B) I.push(['gob', midU(T[b.a], T[b.b]), fl(b.s + 1) + 0.8]);
      I.push(['rock', 0, top(T[1])], inT(T[1], 0), inT(T[1], 3), inT(T[0], ns[0] - 1), inT(T[2], ns[2] - 1), inT(T[R() < 0.5 ? 0 : 2], 0));
      I.push(R() < 0.5 ? ['keg', -7.5, 0] : ['crate', -7.5, 0]); if (R() < 0.4) I.push(['keg', 7.5, 0]);
      return { towers: T, bridges: B, items: I }; } },
    mill: { name: 'Stamp Mill', note: 'Timber towers standing on rock pillars. The rock will not break, so the way in is the first storey of timber, or the keg.', make(R) {
      const n = 4, D = 17 + (R() * 2 | 0) * 2, A = { u: -D / 2, n, rock: true }, B = { u: D / 2, n: n - (R() < 0.5 ? 1 : 0), rock: true }, s = 1 + (R() * 2 | 0), I = [];
      for (let k = 0; k < 3; k++) I.push(['crate', 0, k * 2.6]); I.push(['gob', 0, 7.8], ['cart', 0, fl(s + 1) + 0.8], ['gob', 0, fl(s + 1) + 2.6]);
      const kt = R() < 0.5 ? A : B; I.push(['keg', kt.u, fl(1)], inT(kt === A ? B : A, 1), ['gob', A.u - 7, 0], inT(A, 2), inT(A, n - 1), ['rock', A.u, top(A)]);      // no goblin stands between the rock pillars: a ball has to thread a 3.75 m slot to reach one there if (B.n > 2) I.push(inT(B, B.n - 1));
      return { towers: [A, B], bridges: [{ a: 0, b: 1, s }], items: I }; } },
    gantry: { name: 'Gantry', note: 'Two tall towers with a beam across the top and a rock bucket hung from it over a hut. Cut the rope, or drop the beam, and the bucket goes through the roof.', make(R) {
      const n = 4 + (R() * 2 | 0), A = { u: -10.5, n }, B = { u: 10.5, n }, C = { u: 0, n: 1 + (R() * 2 | 0) }, I = [];
      const drop = Math.max(2.5, Math.min(6, fl(n) - top(C) - 3 - 4 - (R() * 3 | 0)));
      I.push(R() < 0.7 ? ['keg', 0, 0] : inT(C, 0), ['gob', 0, top(C)], inT(A, 0), inT(B, 0), inT(A, n - 2), inT(B, n - 1), ['rock', A.u, top(A)]); if (C.n > 1) I.push(inT(C, 1));
      return { towers: [A, C, B], bridges: [{ a: 0, b: 2, s: n - 1, load: drop }], items: I }; } },
    store: { name: 'Powder Store', note: 'Kegs stacked between two towers, a third tower bridged on. The kegs take the inside legs of both towers.', make(R) {
      const ns = [4 + (R() * 2 | 0), 3 + (R() * 2 | 0), 2 + (R() * 2 | 0)], side = R() < 0.5 ? 1 : -1, T = [-13, 0, 15].map((u, i) => ({ u: u * side, n: ns[i] })).sort((a, b) => a.u - b.u), I = [];
      const [a, b] = side > 0 ? [1, 2] : [0, 1], [ka, kb] = side > 0 ? [0, 1] : [1, 2], s = Math.min(T[a].n, T[b].n) - 1;
      const m = midU(T[ka], T[kb]); I.push(['keg', m, 0], ['keg', m, 2.8]);
      I.push(['gob', midU(T[a], T[b]), fl(s + 1) + 0.8], ['rock', T[ka].u, top(T[ka])]); for (const t of T) I.push(inT(t, 0), inT(t, t.n - 1));
      return { towers: T, bridges: [{ a, b, s }], items: I }; } },
    viaduct: { name: 'Viaduct', note: 'Four low towers carrying one long deck of bridges, a cart on top, kegs under the spans. One keg sets off the next.', make(R) {
      const n = 2 + (R() * 2 | 0), T = [-21, -7, 7, 21].map(u => ({ u, n })), B = [0, 1, 2].map(a => ({ a, b: a + 1, s: n - 1 })), I = [];
      const kegs = R() < 0.6 ? [0, 1, 2] : [0, 2]; for (const k of kegs) I.push(['keg', midU(T[k], T[k + 1]), 0]);
      for (const k of [0, 1, 2]) { const u = midU(T[k], T[k + 1]); I.push(k === 1 ? ['cart', u, fl(n) + 0.8] : ['gob', u, fl(n) + 0.8]); if (k === 1) I.push(['gob', u, fl(n) + 2.6]); if (!kegs.includes(k)) I.push(['crate', u, 0]); }
      for (const t of T) I.push(inT(t, R() < 0.5 ? 0 : n - 1)); I.push(['rock', T[0].u, top(T[0])], ['rock', T[3].u, top(T[3])]);
      return { towers: T, bridges: B, items: I }; } },
    stair: { name: 'Headframe Stair', note: 'Four towers stepping up, each bridged to the next from its top deck, kegs under the two spans at the tall end.', make(R) {
      const dir = R() < 0.5 ? 1 : -1, base = 1 + (R() * 2 | 0), ns = [0, 1, 2, 3].map(i => base + i), T = [-21, -7, 7, 21].map((u, i) => ({ u, n: dir > 0 ? ns[i] : ns[3 - i] })), I = [];
      const B = [0, 1, 2].map(a => ({ a, b: a + 1, s: Math.min(T[a].n, T[a + 1].n) - 1 }));
      for (const b of B) I.push(['gob', midU(T[b.a], T[b.b]), fl(b.s + 1) + 0.8]); const tall = dir > 0 ? T[3] : T[0], low = dir > 0 ? T[0] : T[3];
      I.push(['rock', tall.u, top(tall)], inT(tall, 0), inT(tall, tall.n - 1), inT(T[dir > 0 ? 2 : 1], 0), ['gob', low.u, top(low)], ['keg', midU(T[1], T[2]), 0], ['keg', dir > 0 ? midU(T[2], T[3]) : midU(T[0], T[1]), 0]); if (R() < 0.5) I.push(['cart', low.u + 0, top(low) + 0]);
      return { towers: T, bridges: B, items: I.filter((q, i, a) => !(q[0] === 'cart' && a.some(z => z[0] === 'gob' && z[1] === q[1] && z[2] === q[2]))) }; } },
    crane: { name: 'Double Gantry', note: 'Three towers of a height with two beams, a rock bucket hung from each over a keg. Cut either rope and the bucket sets the keg off.', make(R) {
      const n = 3 + (R() * 2 | 0), T = [-16, 0, 16].map(u => ({ u, n })), I = [], kside = R() < 0.5 ? -8 : 8, drop = 3 + (R() * 3 | 0);
      I.push(['keg', kside, 0], ['gob', kside + 2.6, 0], ['keg', -kside, 0], ['crate', -kside + 2.6, 0], ['gob', -kside + 2.6, 2.6]);
      for (const t of T) I.push(inT(t, 0), inT(t, n - 1)); I.push(['rock', 0, top(T[1])]);
      return { towers: T, bridges: [{ a: 0, b: 1, s: n - 1, load: drop }, { a: 1, b: 2, s: n - 1, load: drop }], items: I }; } },
  };
  const BASE = 1.25;            // the drawings above are at 80%: an Amateur's build is 1.25 times them
  // a build from a template and a seed (or from a stored recipe), at the Amateur's size
  function build(tpl, seed, recipe) {
    const T = TEMPLATES[tpl], r = recipe || T.make(rng(seed)), pieces = make(r);
    for (const p of pieces) { p.pos = p.pos.map(v => v * BASE); p.size = p.size.map(v => v * BASE); if (p.rope) p.rope *= BASE; }
    const xs = pieces.flatMap(p => [p.pos[0] - p.size[0] / 2, p.pos[0] + p.size[0] / 2]);
    return { id: tpl + seed, tpl, seed, name: T.name, note: T.note, recipe: r, pieces, goblins: pieces.filter(p => p.m === 'goblin').length,
      count: pieces.filter(p => p.m !== 'goblin').length, half: Math.max(...xs.map(Math.abs)), tall: Math.max(...pieces.map(p => p.pos[1] + p.size[1] / 2)),
      has: { keg: pieces.filter(p => p.m === 'keg').length, rope: pieces.filter(p => p.m === 'load').length, rock: pieces.some(p => p.m === 'stone' && p.side), cart: pieces.filter(p => p.m === 'cart').length, crate: pieces.filter(p => p.m === 'crate').length } };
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
    { id: 'pro', label: 'Pro', k: 0.65, s: 0.62, r: 0.85, keep: 0.55, flat: 0.85 }, { id: 'tour', label: 'Tour', k: 0.42, s: 0.5, r: 0.8, keep: 0.45, flat: 0.85 }];
  const CAM = { back: 5.2, up: 1.6, fov: 46, pitch: 0.08 };
  // pad frame <-> world
  const toWorld = (p, [u, h, w]) => [p.x + u, p.y + h, -(p.d + w)];
  const toPad = (p, [x, y, z]) => [x - p.x, y - p.y, -z - p.d];
  g.MINE = { YD, GORGE, ground, hill, SPIRES, riverD, PADS, HW, HD, MAT, TEMPLATES, build, make, aimAt, sized, LEVELS, BALL, SNAP, KEEP, GRAV, CRUSH, KEG, ROPE, FLAT, BASE, CAM, toWorld, toPad, fl };
})(typeof window !== 'undefined' ? window : globalThis);
