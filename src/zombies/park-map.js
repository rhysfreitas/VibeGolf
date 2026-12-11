// The first map of the zombies game: an amusement park shut for years, the old arcade building
// where its four paths cross. Held as data (fields, windows, rooms, items, prices, paths) so a later
// map can swap it: Rhys expects more maps with slightly different mechanics (claude/brief-zombies-game.md).
//
// World frame: x east, z south (north is −z), y up, metres. The building's centre is the origin and
// the ground round it is y = 0. Headings are compass bearings in degrees (0 north, 90 east).
// Field distances are yards out from the window's wall; heights in a field's profile are yards.

export const YD = 0.9144;

export const PARK = {
  id: 'park',
  name: 'The old park',
  floors: { ground: 0.7, loft: 5.8 },              // floor heights: a ground-floor eye is about 2.5 yd up, the loft's about 8
  building: { x0: -12, x1: 12, z0: -9, z1: 9, eaves: 5.8, ridge: 10.2 },
  mat: { inset: 2.4 },                             // the range mat's ball sits this far in from the wall
  rooms: [
    { id: 'arcade', name: 'Arcade floor', floor: 'ground', rect: [-12, -9, 12, 1], start: true },
    { id: 'wing', name: 'The wing', floor: 'ground', rect: [-12, 1, 12, 9] },
    { id: 'loft', name: 'The loft', floor: 'loft', rect: [-12, -9, 12, 9] },
  ],
  // window openings: `at` is the middle of the opening on the wall (x, z); `w` wide; boards across the outside.
  // Each ground window has a contraption (Rhys's picks, 10 December 2026), re-armed for points at the window like
  // the boards. Its target is a big lit green far out in the window's field (`at`: [yd out, yd right] in that field;
  // Rhys, 10 December, after his first game: the old 45 yd pitch onto a 4 yd circle was far too hard, so it's now a
  // full swing at 120-140 yd onto a target about 12 yd across), and landing on it fires the contraption, clearing
  // every zombie in that field within `killYd` (80) of the window and any at it.
  windows: [
    { id: 'N', name: 'North window', room: 'arcade', field: 'midway', at: [3, -9], heading: 0, w: 6.0, boards: 5, contraption: { kind: 'breaker', name: 'Breaker switch', at: [125, -14] } },
    { id: 'E', name: 'East window', room: 'arcade', field: 'carousel', at: [12, -4.2], heading: 90, w: 6.0, boards: 5, contraption: { kind: 'gas', name: 'Gas valve', at: [120, 20] } },
    { id: 'S', name: 'South window', room: 'wing', field: 'ferris', at: [-3, 9], heading: 180, w: 6.0, boards: 5, contraption: { kind: 'gondola', name: 'Gondola release', at: [135, 12] } },
    { id: 'W', name: 'West window', room: 'wing', field: 'coaster', at: [-12, 5], heading: 270, w: 6.0, boards: 5, contraption: { kind: 'car', name: 'Brake lever', at: [140, -14] } },
    // the loft's gable openings: a rail, no boards, never breached (default)
    { id: 'UN', name: 'Loft, north', room: 'loft', field: 'midway', at: [0, -9], heading: 0, w: 5.0, boards: 0, upper: true },
    { id: 'US', name: 'Loft, south', room: 'loft', field: 'ferris', at: [0, 9], heading: 180, w: 5.0, boards: 0, upper: true },
  ],
  // one field off each wall. w0/w1: width in yards at the wall and at the far end.
  // profile: [yd, height yd] knots, eased between (smoothstep); beyond the last knot it holds.
  fields: [
    {
      id: 'midway', name: 'Midway', window: 'N', length: 240, w0: 44, w1: 110,
      profile: [[0, 0], [90, 0], [130, 2.2], [240, -1.5]],
      landmarks: [
        { kind: 'stalls', from: 60, to: 150, side: 34 }, { kind: 'swing', at: 160, off: 0, ride: true },
        { kind: 'booths', at: 205, off: 0 }, { kind: 'gate', at: 240, off: 0 },
      ],
    },
    {
      id: 'carousel', name: 'Carousel plaza', window: 'E', length: 150, w0: 44, w1: 140,
      profile: [[0, 0]], paved: true,
      landmarks: [
        { kind: 'carts', at: 55, off: 0 }, { kind: 'carousel', at: 100, off: 0, ride: true },
        { kind: 'fountain', at: 125, off: -26 }, { kind: 'grove', at: 150, off: 0 },
      ],
    },
    {
      id: 'ferris', name: 'Ferris wheel', window: 'S', length: 250, w0: 44, w1: 130,
      profile: [[0, 0], [120, 0], [125, 0.15], [250, -6.5], [264, -8.6]],
      landmarks: [
        { kind: 'icecream', at: 80, off: -22 }, { kind: 'wheel', at: 200, off: 0, ride: true },
        { kind: 'boardwalk', at: 250, off: 0 },
      ],
    },
    {
      id: 'coaster', name: 'Coaster', window: 'W', length: 160, w0: 44, w1: 110,
      profile: [[0, 0], [55, 0], [100, -1.2], [145, 0], [160, 0]],
      landmarks: [
        { kind: 'queue', at: 70, off: 0 }, { kind: 'track', at: 115, off: 0, ride: true }, { kind: 'lift', at: 160, off: 0 },
      ],
    },
  ],
  // the floor plan for walking (paths.js): the partition between the arcade and the wing (open at door A once it's
  // bought), each stair's foot, its top in the loft and the step off it, and what stands on the floors besides the
  // items (cabinets, the stairs themselves, the workshop, crates, the loft's stair holes). Rects [x0, z0, x1, z1].
  partition: { z: 1, door: [-7.9, -6.1] },
  stairs: [
    { door: 'B', foot: [-10.1, -1.7], top: [-10.1, -8.6], off: [-7.9, -8.2] },
    { door: 'C', foot: [10.1, 1.7], top: [10.1, 8.6], off: [7.9, 8.2] },
  ],
  blocks: [
    { floor: 'ground', what: 'cabinets', rect: [-6.45, -0.05, -1.05, 0.75] },
    { floor: 'ground', what: 'cabinets', rect: [-8.2, -6.95, -7.4, -3.2] },
    { floor: 'ground', what: 'stairs B', rect: [-11.4, -8.4, -8.8, -2.4] },
    { floor: 'ground', what: 'stairs C', rect: [8.8, 2.4, 11.4, 8.4] },
    { floor: 'ground', what: 'bumper car', rect: [6.4, 5.6, 8.6, 7.2] },
    { floor: 'ground', what: 'carousel horse', rect: [6.4, 3.8, 7.2, 4.6] },
    { floor: 'ground', what: 'crates', rect: [-11.4, 7.9, -9.9, 9] },
    { floor: 'loft', what: 'stair hole B', rect: [-11.6, -8.4, -8.6, -2.2] },
    { floor: 'loft', what: 'stair hole C', rect: [8.6, 2.2, 11.6, 8.4] },
    { floor: 'loft', what: 'crates', rect: [-4.6, -8.3, -1.1, -5.1] },
    { floor: 'loft', what: 'crates', rect: [1.1, -8.3, 4.6, -5.1] },
    { floor: 'loft', what: 'old signs', rect: [-2.9, 7.1, 0.7, 8.1] },
  ],
  // the rides as traps (stage 3, defaults): a ball within 8 yd of `at` ([yd out, yd right] in its field) runs the
  // ride once, clearing zombies within `reach` yd of it; the coaster train sweeps the field's whole width within
  // `band` yd of its track. Re-armed at the ride controls in the wing. `platform`: where a General stands on a
  // long field, in front of the ride.
  rides: [
    { id: 'swing', kind: 'swing', name: 'Swing ride', field: 'midway', at: [160, 0], reach: 22, platform: [148, 9] },
    { id: 'carousel', kind: 'carousel', name: 'Carousel', field: 'carousel', at: [100, 0], reach: 17 },
    { id: 'wheel', kind: 'wheel', name: 'Ferris wheel', field: 'ferris', at: [200, 0], reach: 22, platform: [188, -10] },
    { id: 'coaster', kind: 'coaster', name: 'Coaster train', field: 'coaster', at: [115, 2], band: 12 },
  ],
  // doors and stairs, bought like any item (defaults; stage 2)
  doors: [
    { id: 'A', name: 'Door to the wing', from: 'arcade', to: 'wing', price: 750, at: [-7, 1], stand: 'A-arc', face: 180 },
    { id: 'B', name: 'Stairs to the loft', from: 'arcade', to: 'loft', price: 1250, at: [-10, -4.2], stairs: true, stand: 'B-low', face: 0 },
    { id: 'C', name: 'Stairs from the wing', from: 'wing', to: 'loft', price: 1000, at: [10, 4.2], stairs: true, stand: 'C-low', face: 180 },
  ],
  // what is in each room, bought like any item (stage 2). `at` is the item (x, z); `face` the compass way its
  // front faces, so you stand in front of it to buy. Spaced at least 3 m apart so the zoomed map's icons stay
  // big enough to tap. The ride controls (re-arming the rides) come with the rides as traps in stage 3.
  items: [
    { id: 'm-cluster', kind: 'machine', ball: 'cluster', room: 'arcade', at: [-1.2, -8.2], face: 180 },
    { id: 'm-skipper', kind: 'machine', ball: 'skipper', room: 'arcade', at: [-4.6, -8.2], face: 180 },
    { id: 'p-quick', kind: 'perk', perk: 'quick', room: 'arcade', at: [8.6, -8.0], face: 180, price: 1500 },
    { id: 'box-1', kind: 'box', room: 'arcade', at: [11.0, -0.2], face: 270, price: 950 },
    { id: 'm-fire', kind: 'machine', ball: 'fire', room: 'wing', at: [2.0, 8.2], face: 0 },
    { id: 'm-freeze', kind: 'machine', ball: 'freeze', room: 'wing', at: [5.4, 8.2], face: 0 },
    { id: 'p-thick', kind: 'perk', perk: 'thick', room: 'wing', at: [-8.0, 8.0], face: 0, price: 2000 },
    { id: 'controls', kind: 'controls', room: 'wing', at: [4.4, 1.75], face: 180, price: 500 },
    { id: 'box-2', kind: 'box', room: 'wing', at: [0.6, 2.0], face: 180, price: 950 },
    { id: 'm-mine', kind: 'machine', ball: 'mine', room: 'loft', at: [-6, -3], face: 90 },
    { id: 'striker', kind: 'upgrade', room: 'loft', at: [6, 0.4], face: 270, price: 5000 },
    { id: 'p-sleeves', kind: 'perk', perk: 'sleeves', room: 'loft', at: [-6, 3], face: 90, price: 2000 },
    { id: 'p-wind', kind: 'perk', perk: 'wind', room: 'loft', at: [6, 4.4], face: 270, price: 3000 },
    { id: 'box-3', kind: 'box', room: 'loft', at: [6, -3.8], face: 270, price: 950 },
  ],
  boxStart: 'box-1',
  // the walking graph: points at head height in each room (x, z); windows and items join their room's hub.
  // `secs` says how long an edge takes on top of walking (a door, a flight of stairs).
  nodes: {
    'arcade': { room: 'arcade', at: [4.0, -3.0] },
    'wing': { room: 'wing', at: [0.0, 5.0] },
    'loft': { room: 'loft', at: [0.0, 0.0] },
    'A-arc': { room: 'arcade', at: [-7, -0.4] }, 'A-wing': { room: 'wing', at: [-7, 2.4] },
    'B-low': { room: 'arcade', at: [-10, -0.9] }, 'B-top': { room: 'loft', at: [-10, -7.5] },
    'C-low': { room: 'wing', at: [10, 1.6] }, 'C-top': { room: 'loft', at: [10, 7.5] },
  },
  edges: [
    ['arcade', 'A-arc'], ['A-arc', 'A-wing', { door: 'A', secs: 0.6 }], ['A-wing', 'wing'],
    ['arcade', 'B-low'], ['B-low', 'B-top', { door: 'B', secs: 1.4, stairs: true }], ['B-top', 'loft'],
    ['wing', 'C-low'], ['C-low', 'C-top', { door: 'C', secs: 1.4, stairs: true }], ['C-top', 'loft'],
  ],
};

/* ---------------- geometry helpers on the data (pure) ---------------- */

const rad = d => d * Math.PI / 180;
// unit vector out of a wall (x, z) for a compass heading
export const facing = heading => [Math.sin(rad(heading)), -Math.cos(rad(heading))];
export const smooth = t => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

export function byId(list, id) { return list.find(o => o.id === id) || null; }
export const windowOf = (map, id) => byId(map.windows, id);
export const fieldOf = (map, id) => byId(map.fields, id);
export const roomOf = (map, id) => byId(map.rooms, id);
export const floorY = (map, room) => map.floors[(roomOf(map, room) || {}).floor || 'ground'];

// the range mat's ball at a window: world [x, y, z] and the way it faces
export function station(map, winId) {
  const w = windowOf(map, winId), [fx, fz] = facing(w.heading), inset = map.mat.inset;
  return { id: winId, ball: [w.at[0] - fx * inset, floorY(map, w.room), w.at[1] - fz * inset], dir: [fx, fz], heading: w.heading, room: w.room, upper: !!w.upper };
}

// a field's frame: origin on the window's wall, `dir` out of it, `side` to its right
export function fieldFrame(map, f) {
  const w = windowOf(map, f.window), [fx, fz] = facing(w.heading);
  return { o: w.at, dir: [fx, fz], side: [-fz, fx], f, w };
}
// world (x, z) → { d, l } in yards (d out from the wall, l to the right)
export function toField(fr, x, z) { const dx = x - fr.o[0], dz = z - fr.o[1]; return { d: (dx * fr.dir[0] + dz * fr.dir[1]) / YD, l: (dx * fr.side[0] + dz * fr.side[1]) / YD }; }
export function fromField(fr, d, l) { return [fr.o[0] + (fr.dir[0] * d + fr.side[0] * l) * YD, fr.o[1] + (fr.dir[1] * d + fr.side[1] * l) * YD]; }
export const halfWidth = (f, d) => (f.w0 + (f.w1 - f.w0) * Math.min(1, Math.max(0, d / f.length))) / 2;

// height (yd) of a field's profile at d yards
export function profileAt(f, d) {
  const P = f.profile;
  if (d <= P[0][0]) return P[0][1];
  for (let i = 1; i < P.length; i++) if (d <= P[i][0]) { const [a, ya] = P[i - 1], [b, yb] = P[i]; return ya + (yb - ya) * smooth((d - a) / (b - a)); }
  return P[P.length - 1][1];
}

// The ground (world metres; y = 0 at the building): each field's profile, blended by direction from the
// building so the corners meet softly. Inside the footprint it's the ground; floors are separate.
export function makeGround(map) {
  const frames = map.fields.map(f => fieldFrame(map, f));
  return function groundAt(x, z) {
    let sw = 0, sh = 0;
    const ang = Math.atan2(x, -z);
    for (const fr of frames) {
      const fa = Math.atan2(fr.dir[0], -fr.dir[1]);
      let da = Math.abs(ang - fa); if (da > Math.PI) da = 2 * Math.PI - da;
      const c = Math.cos(Math.min(da, Math.PI / 2)), w = Math.pow(Math.max(0, c), 6) + 1e-6;
      const { d } = toField(fr, x, z);
      sw += w; sh += w * profileAt(fr.f, Math.max(0, d)) * YD;
    }
    // fade the profiles in from the building so the walls stand on level ground
    const r = Math.hypot(x, z);
    return sh / sw * smooth((r - 14) / 20);
  };
}

// a window's contraption target in the park's frame (x, z), or null
export function contraptionAt(map, winId) {
  const w = windowOf(map, winId); if (!w || !w.contraption) return null;
  const f = map.fields.find(o => o.window === winId); if (!f) return null;
  return fromField(fieldFrame(map, f), w.contraption.at[0], w.contraption.at[1]);
}

/* ---------------- the walking graph ---------------- */

// node positions as [x, eyeY, z]
const EYE = 1.6;
export function nodePos(map, id) {
  const n = map.nodes[id]; return [n.at[0], floorY(map, n.room) + EYE, n.at[1]];
}
// shortest route between two nodes through open doors (open: Set of door ids) → node ids, or null
export function route(map, from, to, open = new Set()) {
  if (from === to) return [from];
  const adj = {};
  for (const [a, b, o = {}] of map.edges) {
    if (o.door && !open.has(o.door)) continue;
    const pa = nodePos(map, a), pb = nodePos(map, b), c = Math.hypot(pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]) + (o.secs || 0) * 2.3;
    (adj[a] = adj[a] || []).push([b, c]); (adj[b] = adj[b] || []).push([a, c]);
  }
  const dist = { [from]: 0 }, prev = {}, todo = new Set([from]);
  while (todo.size) {
    let u = null; for (const k of todo) if (u === null || dist[k] < dist[u]) u = k;
    todo.delete(u); if (u === to) break;
    for (const [v, c] of adj[u] || []) if (dist[u] + c < (dist[v] ?? Infinity)) { dist[v] = dist[u] + c; prev[v] = u; todo.add(v); }
  }
  if (dist[to] === undefined) return null;
  const out = [to]; while (out[0] !== from) out.unshift(prev[out[0]]);
  return out;
}
export const doorOnEdge = (map, a, b) => { const e = map.edges.find(([p, q]) => (p === a && q === b) || (p === b && q === a)); return e && e[2] ? e[2] : null; };

/* ---------------- items and doors: where you stand to buy one ---------------- */

// everything that can be bought, doors included: { id, kind, room (where you stand), at, face, ... }
export function shopList(map) {
  return [
    ...map.items.filter(i => !i.later),
    ...map.doors.map(d => ({ id: 'door-' + d.id, kind: 'door', door: d.id, room: d.from, at: d.at, face: d.face, price: d.price, name: d.name, stairs: !!d.stairs, stand: d.stand })),
  ];
}
// the pose for buying an item: stand [x, eyeY, z] a pace in front of it, looking at it
export function itemPose(map, it) {
  const fy = floorY(map, it.room);
  if (it.stand) { const p = nodePos(map, it.stand); return { pos: p, look: [it.at[0], fy + (it.stairs ? 2.2 : 1.3), it.at[1]], room: it.room }; }
  // stand far enough back to see the whole thing: the High striker's bell, the claw machine's display over it
  const [fx, fz] = facing(it.face), back = { upgrade: 3.0, box: 2.9, perk: 2.6, machine: 3.4 }[it.kind] || 2.3, lookY = { upgrade: 2.0, box: 1.7, perk: 1.5, machine: 1.2 }[it.kind] || 1.45;
  return { pos: [it.at[0] + fx * back, fy + 1.6, it.at[1] + fz * back], look: [it.at[0], fy + lookY, it.at[1]], room: it.room };
}
// the window a room's view swings back to after buying (the nearest one to `x, z` in that room)
export function roomWindow(map, room, x = 0, z = 0) {
  const ws = map.windows.filter(w => w.room === room);
  if (!ws.length) return null;
  return ws.slice().sort((a, b) => Math.hypot(a.at[0] - x, a.at[1] - z) - Math.hypot(b.at[0] - x, b.at[1] - z))[0].id;
}
