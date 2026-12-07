// Smallhaven: the courtyard house and its grounds, in REAL metres (the approved plan,
// claude/house-course-house-plan.md in the project). x east, y north, the street at y = 0, h up from the lawn.
// The world (world.mjs) multiplies by SCALE: 1 m real = 60 m of course.
//
// Everything is a list of axis-aligned boxes { x0, x1, y0, y1, h0, h1, k } (k: the material/kind), or a
// turned box { cx, cy, w, d, h0, h1, rot, k } (w along rot's heading, d across, rot degrees from +x toward +y),
// a pitched roof { roof: [x0, x1, y0, y1], eave, ridge, axis: 'x' | 'y', k }, or a cylinder { c: [x, y], r, h0, h1, k }.
// Kinds that play: floor surfaces in SURF, walls/furniture solid with SOAK.

export const SCALE = 60;
export const LOT = { x0: 0, x1: 56, y0: 0, y1: 70 };

// levels (real metres above the back lawn)
export const L = {
  lawn: 0, gf: 0.30, gfCeil: 2.70, uf: 3.00, ufCeil: 5.40, hallCeil: 5.70, eave: 6.0,
  court: 0.30, poolWater: 0.25, poolFloor: -0.95,
  counter: 0.91, felt: 0.76, cushion: 0.79, table: 0.76, bed: 0.50,
  riser: 0.18, tread: 0.28,
};

// the stairs (real): top flight x 27.9-29 from the gallery's edge (y 27) south, eight risers down to the landing
export const STAIRS = { x0: 27.9, x1: 29, head: 27, steps: 8, landing: { x0: 26.8, x1: 29, y0: 23.66, y1: 24.76 }, lowSteps: 7 };
STAIRS.landingH = L.uf - STAIRS.steps * L.riser;                     // 1.56

const B = [];                       // every box
const add = (o) => (B.push(o), o);
const box = (x0, x1, y0, y1, h0, h1, k, extra = {}) => add({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0: Math.min(y0, y1), y1: Math.max(y0, y1), h0, h1, k, ...extra });

// a straight wall from (x0, y0) to (x1, y1) (axis-aligned), thickness t centred on the line, h0..h1,
// with openings [a, b, lo, hi, fill] measured in metres along the wall from its start; fill 'glass' or null
function wall(x0, y0, x1, y1, h0, h1, t, k, openings = []) {
  const alongX = y0 === y1, len = Math.abs(alongX ? x1 - x0 : y1 - y0), s = Math.sign(alongX ? x1 - x0 : y1 - y0) || 1;
  const piece = (a, b, lo, hi, kind) => {
    if (b - a < 1e-4 || hi - lo < 1e-4) return;
    if (alongX) box(x0 + s * a, x0 + s * b, y0 - t / 2, y0 + t / 2, lo, hi, kind);
    else box(x0 - t / 2, x0 + t / 2, y0 + s * a, y0 + s * b, lo, hi, kind);
  };
  const ops = [...openings].sort((p, q) => p[0] - q[0]);
  let at = 0;
  for (const [a, b, lo, hi, fill] of ops) {
    piece(at, a, h0, h1, k);
    piece(a, b, h0, lo, k);                       // under a window
    piece(a, b, hi, h1, k);                       // over it (the lintel)
    if (fill === 'glass') {
      if (alongX) box(x0 + s * a, x0 + s * b, y0 - 0.01, y0 + 0.01, lo, hi, 'glass');
      else box(x0 - 0.01, x0 + 0.01, y0 + s * a, y0 + s * b, lo, hi, 'glass');
    }
    at = b;
  }
  piece(at, len, h0, h1, k);
}
const ext = 0.3, int = 0.12;
const G = L.gf, GC = L.gfCeil, U = L.uf, UC = L.ufCeil;
// a window: [a, b] along the wall at its usual heights on a floor
const win = (a, b, floor = G, lo = 0.9, hi = 2.2) => [a, b, floor + lo, floor + hi, 'glass'];
const door = (a, b, floor = G, hi = 2.0) => [a, b, floor, floor + hi, null];
const glassDoor = (a, b, floor = G, hi = 2.3) => [a, b, floor, floor + hi, 'glass'];

/* ------------------------------------------------ the ground floor ------------------------------------------------ */
// slabs (the floor's top is the surface); rooms set their floor's kind
box(10, 40, 20, 29, 0, G, 'boards');            // main block (study, living, hall, dining, mudroom)
box(10, 18, 29, 43, 0, G, 'boards');            // west wing (games room, garden room)
box(32, 40, 29, 43, 0, G, 'stone');             // east wing (kitchen, family room): stone floor
box(21, 29, 20, 27, G, G + 0.0006, 'herringbone'); // the entry hall's herringbone (his photo)
box(36, 40, 20, 29, G, G + 0.0006, 'tile');      // mudroom
box(41, 48, 18, 26, 0, 0.15, 'concrete');       // garage
// the courtyard (stone paving and the pool deck), arcades
for (const [x0, x1, y0, y1] of [[18, 32, 29, 32], [18, 32, 42, 44.5], [18, 22.5, 32, 42], [27.5, 32, 32, 42]]) box(x0, x1, y0, y1, 0, L.court, 'paving');
box(22.5, 27.5, 32, 42, L.poolFloor - 0.2, L.poolFloor, 'pooltile');
for (const [x0, x1, y0, y1] of [[22.5, 27.5, 31.9, 32], [22.5, 27.5, 42, 42.1], [22.4, 22.5, 32, 42], [27.5, 27.6, 32, 42]]) box(x0, x1, y0, y1, L.poolFloor, L.court - 0.02, 'pooltile', { solidOnly: true });
box(22.5, 27.5, 32, 42, L.poolWater - 0.001, L.poolWater, 'water', { water: true });

// exterior walls, ground floor (to the ceiling; the upper floor carries on above)
wall(10, 20, 40, 20, 0, GC + 0.3, ext, 'render', [win(1.5, 4.0), win(6.5, 10.0), win(13.6, 14.4, G, 0.2, 2.4), door(14.4, 15.6, G, 2.6), win(15.6, 16.4, G, 0.2, 2.4), win(20.5, 24.5), win(27, 28.5)]);
wall(10, 20, 10, 43, 0, GC + 0.3, ext, 'render', [win(2, 6), win(10.5, 12.3), win(13.7, 15.5), glassDoor(18, 22)]);
wall(10, 43, 18, 43, 0, GC + 0.3, ext, 'render', [glassDoor(1, 7)]);
wall(18, 29, 18, 43, 0, GC + 0.3, ext, 'render', [glassDoor(2, 6), glassDoor(9.5, 12.5)]);       // west wing to the courtyard
wall(18, 29, 32, 29, 0, GC + 0.3, ext, 'render', [glassDoor(0.5, 2.5), glassDoor(4.5, 9.5, G, 2.4), win(11.2, 13.4)]);   // main block's back wall
wall(32, 29, 32, 43, 0, 5.3, ext, 'render', [win(1.5, 6.5, G, 1.0, 2.2), glassDoor(8.5, 13.5)]);                  // east wing to the courtyard
wall(40, 20, 40, 29, 0, GC + 0.3, ext, 'render', [door(1.5, 2.5)]);
wall(40, 29, 40, 43, 0, 5.3, ext, 'render', [win(1.3, 4.8, G, 1.05, 2.25), glassDoor(9, 13.5)]);
// the east wing's north end: a glass gable (one storey, vaulted)
wall(32, 43, 40, 43, 0, 5.2, ext, 'render', [[0.6, 7.4, G, 5.0, 'glass']]);

// interior walls, ground floor
wall(15.5, 20, 15.5, 29, G, GC, int, 'plaster', [door(7.0, 7.9)]);                         // study | living
wall(21, 20, 21, 29, G, GC, int, 'plaster', [[1, 4, G, G + 2.1, null], [5, 8, G, G + 2.1, null]]);   // living | hall: two arches
wall(29, 20, 29, 29, G, L.hallCeil, int, 'plaster', [[0.5, 3.0, G, G + 2.1, null]]);        // hall | dining: an arch (the hall is double height)
wall(36, 20, 36, 29, G, GC, int, 'plaster', [door(7.0, 7.9)]);                             // dining | mudroom
wall(10, 29, 15.5, 29, G, GC, int, 'plaster', [door(4.0, 4.9)]);                           // study | games room
wall(15.5, 29, 18, 29, G, GC, int, 'plaster');
wall(36, 29, 40, 29, G, GC, int, 'plaster', [door(0.5, 1.4)]);                             // mudroom | kitchen (dining to kitchen is open)
wall(10, 37, 18, 37, G, GC, int, 'plaster', [[5.6, 7.6, G, G + 2.1, null]]);               // games room | garden room

// ceilings over the ground floor (the slab under the upper floor), not over the hall or the east wing
for (const [x0, x1, y0, y1] of [[10, 21, 20, 29], [29, 40, 20, 29], [10, 18, 29, 43]]) box(x0, x1, y0, y1, GC, U - 0.003, 'ceiling');
// the gallery: the upper floor carried across the back of the hall
box(21, 29, 27, 29, GC, U - 0.003, 'ceiling');
box(21, 29, 27, 29, U - 0.001, U, 'boards', { gallery: true });
// the hall's ceiling, high over it; the east wing's vault (drawn as a flat ceiling high up for now)
box(21, 29, 20, 29, L.hallCeil, L.hallCeil + 0.3, 'ceiling');
box(32, 40, 29, 43, 5.0, 5.3, 'ceiling');

/* ------------------------------------------------ the upper floor ------------------------------------------------ */
for (const [x0, x1, y0, y1] of [[10, 21, 20, 29], [29, 40, 20, 29], [10, 18, 29, 43]]) box(x0, x1, y0, y1, U - 0.001, U, 'boards');
wall(10, 20, 21, 20, U, UC + 0.3, ext, 'render', [win(1.5, 5.0, U), win(8.0, 10.0, U)]);
wall(21, 20, 29, 20, U, L.hallCeil + 0.3, ext, 'render', [[2.0, 6.0, U + 0.4, L.hallCeil - 0.4, 'glass']]);   // the hall's tall window
wall(29, 20, 40, 20, U, UC + 0.3, ext, 'render', [win(1.6, 4.6, U, 0.75, 2.1), win(8.0, 10.0, U)]);
wall(10, 20, 10, 43, U, UC + 0.3, ext, 'render', [win(2, 6, U), win(11, 13, U), win(19, 22, U)]);
wall(10, 43, 18, 43, U, UC + 0.3, ext, 'render', [glassDoor(2, 6, U)]);
wall(18, 29, 18, 43, U, UC + 0.3, ext, 'render', [win(2, 4, U), win(6, 8, U), win(10, 12, U)]);
wall(18, 29, 21, 29, U, UC + 0.3, ext, 'render', [win(0.6, 2.4, U)]);
wall(21, 29, 29, 29, U, L.hallCeil + 0.3, ext, 'render', [[1.5, 6.5, U + 0.3, L.hallCeil - 0.3, 'glass']]);   // over the gallery: glass to the courtyard
wall(29, 29, 40, 29, U, UC + 0.3, ext, 'render', [win(2, 4, U), win(7.5, 9.5, U)]);
wall(40, 20, 40, 29, U, UC + 0.3, ext, 'render', [win(3, 6, U)]);
// interior, upper
wall(21, 20, 21, 27, U, L.hallCeil, int, 'plaster');                                           // parents' bath | the hall's void
wall(10, 27, 21, 27, U, UC, int, 'plaster', [door(2.0, 2.9, U), door(8.0, 8.9, U)]);           // parents' rooms | the corridor
wall(17, 20, 17, 27, U, UC, int, 'plaster', [door(5.0, 5.9, U)]);
wall(29, 20, 29, 27, U, L.hallCeil, int, 'plaster', [[0.6, 3.4, U + 0.9, U + 2.1, 'glass']]);  // the kid's room over the hall: an inside window
wall(29, 27, 35.5, 27, U, UC, int, 'plaster', [door(0.4, 1.3, U)]);                          // kid's room | the corridor
wall(35.5, 20, 35.5, 27, U, UC, int, 'plaster', [[1.0, 3.5, U, U + 2.1, null]]);              // kid's room | playroom: a wide opening
wall(10, 34, 16.5, 34, U, UC, int, 'plaster'); wall(10, 37, 16.5, 37, U, UC, int, 'plaster');
wall(16.5, 29, 16.5, 43, U, UC, int, 'plaster', [door(1.5, 2.4, U), door(5.5, 6.4, U), door(10, 10.9, U)]);
// ceilings, upper floor
for (const [x0, x1, y0, y1] of [[10, 21, 20, 29], [29, 40, 20, 29], [10, 18, 29, 43]]) box(x0, x1, y0, y1, UC, UC + 0.3, 'ceiling');

/* ------------------------------------------------ the stairs and the gallery ------------------------------------------------ */
// top flight: eight risers from the gallery's edge (y 27) south to the landing; tread k (1..8) is 0.28 deep
for (let k = 1; k <= STAIRS.steps; k++) {
  const yTop = STAIRS.head - (k - 1) * L.tread, h = U - k * L.riser;
  box(STAIRS.x0, STAIRS.x1, yTop - L.tread, yTop, h - 0.04, h, 'treads', { tread: k });
  box(STAIRS.x0, STAIRS.x1, yTop - L.tread, yTop, G, h - 0.04, 'stringer', { solidOnly: true });
}
box(STAIRS.landing.x0, STAIRS.landing.x1, STAIRS.landing.y0, STAIRS.landing.y1, G, STAIRS.landingH, 'boards', { landing: true });
add({ cx: 28.45, cy: 24.2, w: 0.5, d: 0.38, h0: STAIRS.landingH, h1: STAIRS.landingH + 0.003, rot: 84, k: 'landingrug' });   // the landing's rug (the 2nd's green, 690 m²)
// the lower flight runs west from the landing down to the hall's floor
for (let k = 1; k <= STAIRS.lowSteps; k++) {
  const xr = STAIRS.landing.x0 - (k - 1) * L.tread, h = STAIRS.landingH - k * L.riser;
  box(xr - L.tread, xr, STAIRS.landing.y0, STAIRS.landing.y1, G, h, 'treads');
}
// the rail along the open (west) side of the top flight and across the gallery's front: balusters and a handrail
export const RAILS = [
  { from: [STAIRS.x0, STAIRS.head], to: [STAIRS.x0, STAIRS.landing.y1], h0: (y) => U - Math.ceil((STAIRS.head - y) / L.tread) * L.riser, top: 0.92 },
  { from: [21, 27], to: [STAIRS.x0, 27], h0: () => U, top: 0.95 },
  { from: [STAIRS.landing.x0, STAIRS.landing.y1], to: [STAIRS.landing.x0, STAIRS.landing.y0], h0: () => STAIRS.landingH, top: 0.92 },
];
// the picture on the wall behind the landing (the Dell's marker), on the hall's east wall... the wall behind the
// landing is the south face of... the landing sits against x = 29; the picture hangs on the stair's end wall at y 23.66
box(27.05, 28.95, 23.66, 23.69, STAIRS.landingH + 0.75, STAIRS.landingH + 2.05, 'picture');   // 1.9 × 1.3 m in a gilt frame
box(26.8, 29.0, 23.5, 23.66, G, L.hallCeil, 'plaster', { note: 'the wall behind the landing' });

/* ------------------------------------------------ furniture (solid; it plays) ------------------------------------------------ */
// --- the kid's room (upper floor, hole 1)
box(33.4, 35.4, 23.4, 24.6, U, U + L.bed, 'bed');                                 // single bed, its head at the east wall
box(31.2, 33.4, 22.9, 25.0, U, U + 0.08, 'duvet', { duvet: true });                // the duvet slid half off: hills on the floor
add({ cx: 33.0, cy: 21.62, w: 0.46, d: 0.36, h0: U, h1: U + 0.002, rot: -5, k: 'playrug' });   // the play rug (the green, 0.46 × 0.36: 600 m²), on the pin
box(33.6, 34.6, 20.15, 20.6, U, U + 0.45, 'toychest');
for (const [x, y] of [[29.45, 26.55], [29.6, 26.7], [29.75, 26.55], [29.52, 26.85], [29.68, 26.85]]) add({ c: [x, y], r: 0.03, h0: U, h1: U + 0.3, k: 'pin' });
// --- the hall
add({ c: [25, 22.2], r: 0.35, h0: 4.3, h1: L.hallCeil, k: 'chandelier' });
add({ c: [25, 25.4], r: 0.35, h0: 4.3, h1: L.hallCeil, k: 'chandelier' });
box(22.5, 27.5, 21.0, 26.5, G, G + 0.008, 'hallrug');
box(26.9, 28.3, 25.2, 26.8, G, G + 0.45, 'bench');                                // bench under the stairs
// --- the kitchen (hole 3)
box(39.15, 40, 29.2, 36.2, G, G + L.counter, 'counter');                         // the counter along the east wall (0.7 m in front of the wall: 42 m)
box(39.15, 40, 36.2, 37.0, G, G + 1.9, 'fridge');
box(37.4, 38.3, 33.25, 35.05, G, G + L.counter, 'counter', { island: true });     // the island
// open drawers along the counter's front edge: their floors 0.15 below the top, 0.4 out
for (const [y0, y1] of [[30.9, 31.5], [31.7, 32.3], [32.5, 33.1]]) {
  box(38.75, 39.15, y0, y1, G + L.counter - 0.17, G + L.counter - 0.15, 'drawer', { drawer: true });
  box(38.73, 38.75, y0, y1, G + L.counter - 0.17, G + L.counter - 0.04, 'drawerfront');
  box(38.75, 39.15, y0, y0 + 0.012, G + L.counter - 0.17, G + L.counter - 0.04, 'drawerfront');
  box(38.75, 39.15, y1 - 0.012, y1, G + L.counter - 0.17, G + L.counter - 0.04, 'drawerfront');
}
box(39.45, 39.85, 30.25, 30.75, G + L.counter, G + L.counter + 0.02, 'board');       // the cutting board (the tee)
box(39.3, 39.78, 31.55, 32.1, G + L.counter, G + L.counter + 0.003, 'flour');         // spilled flour (a bunker)
box(39.3, 39.8, 34.9, 35.5, G + L.counter - 0.2, G + L.counter, 'sink', { water: true });
add({ cx: 38.75, cy: 34.45, w: 1.12, d: 0.22, h0: G + L.counter, h1: G + L.counter + 0.02, rot: 0, k: 'plank' });   // the serving plank across the gap
add({ c: [37.6, 34.12], r: 0.14, h0: G + L.counter, h1: G + L.counter + 0.09, k: 'bowl' });                   // the fruit bowl, back left of the green
box(37.62, 38.08, 34.4, 34.8, G + L.counter, G + L.counter + 0.003, 'placemat');                             // a linen placemat (the 3rd's green, 660 m²)
box(30.8, 34.6, 22.8, 26.0, G + 0.72, G + L.table, 'table');                          // the dining table
box(33.0, 38.6, 38.6, 39.5, G, G + 0.42, 'sofa'); box(34.0, 37.0, 40.0, 41.2, G, G + 0.4, 'table');
box(33.0, 39.0, 38.2, 42.2, G, G + 0.006, 'rugfamily');
// --- the games room (hole 4)
box(11.26, 14.06, 32.2, 33.8, G, G + L.felt - 0.06, 'tablebase');
box(11.39, 13.93, 32.37, 33.63, G + L.felt - 0.06, G + L.felt, 'felt');
for (const [x0, x1, y0, y1] of [[11.26, 14.06, 32.2, 32.37], [11.26, 14.06, 33.63, 33.8], [11.26, 11.39, 32.2, 33.8], [13.93, 14.06, 32.2, 33.8]]) box(x0, x1, y0, y1, G + L.felt - 0.06, G + L.cushion, 'cushion');
box(10.15, 10.5, 32.3, 33.7, G + L.felt - 0.03, G + L.felt, 'shelf');                 // the shelf on the west wall (the tee)
add({ c: [12.66, 33], r: 0.25, h0: G + 1.65, h1: G + 1.8, k: 'lamp' });
export const POCKETS = [[11.42, 32.4], [12.66, 32.37], [13.9, 32.4], [11.42, 33.6], [12.66, 33.63], [13.9, 33.6]].map(([x, y]) => ({ c: [x, y], r: 0.06 }));
for (const [x, y] of [[11.05, 32.05], [11.7, 34.2]]) { add({ c: [x, y], r: 0.03, h0: G, h1: G + L.felt - 0.03, k: 'stoolleg' }); add({ c: [x, y], r: 0.18, h0: G + L.felt - 0.03, h1: G + L.felt, k: 'stool' }); }   // bar stools: Button's and Bead's tees
for (const [x, y] of [[12.0, 33.38], [12.55, 32.55], [13.7, 33.42]]) add({ c: [x, y], r: 0.029, h0: G + L.felt, h1: G + L.felt + 0.057, k: 'ball' });
// --- the study (hole 5)
box(10.15, 10.5, 20.15, 27.9, G, GC, 'bookcase'); box(10.5, 15.35, 28.5, 28.85, G, GC, 'bookcase');
box(10.15, 10.5, 27.9, 28.85, G, G + 0.25, 'cabinet');                                       // a low cabinet in the corner (the 5th's tips)
box(10.15, 10.6, 23.2, 25.0, G, G + 1.2, 'fireplace');
box(13.8, 15.3, 20.3, 21.2, G, G + 0.75, 'desk');
box(11.0, 15.0, 23.0, 28.2, G, G + 0.006, 'studyrug');
// the three stacks biting in from alternate sides of the 5th's line (holes.mjs: 1.4 m along it 0.42 left, 2.45 m 0.4 right,
// 3.35 m 0.36 left), 0.3 × 0.22 m, turned square to the line
for (const [x, y, h] of [[11.99, 27.86, 0.3], [12.41, 26.6, 0.35], [13.58, 26.72, 0.25]]) add({ cx: x, cy: y, w: 0.3, d: 0.22, h0: G, h1: G + h, rot: -34, k: 'books' });
add({ cx: 13.2, cy: 24.6, w: 0.42, d: 0.3, h0: G, h1: G + 0.117, rot: 60, k: 'books' });     // the three books under the atlas
add({ cx: 13.2, cy: 24.6, w: 0.7, d: 0.5, h0: G + 0.117, h1: G + 0.125, rot: 60, k: 'atlas' });  // the open atlas (the green)
// --- the courtyard and the pool (hole 6)
for (let y = 29.6; y <= 43.6; y += 2.5) { add({ c: [20.2, y], r: 0.14, h0: L.court, h1: 3.0, k: 'column' }); add({ c: [29.8, y], r: 0.14, h0: L.court, h1: 3.0, k: 'column' }); }
for (let x = 20.2; x <= 29.8; x += 2.4) add({ c: [x, 31.2], r: 0.14, h0: L.court, h1: 3.0, k: 'column' });
box(18, 20.35, 29, 44.5, 3.0, 3.15, 'arcroof'); box(29.65, 32, 29, 44.5, 3.0, 3.15, 'arcroof'); box(18, 32, 29, 31.35, 3.0, 3.15, 'arcroof');
box(23.5, 26.5, 44.5, 45.1, 0, L.court - 0.15, 'paving'); box(23.5, 26.5, 44.5, 44.8, L.court - 0.15, L.court, 'paving');   // the steps down to the lawn
add({ cx: 25.5, cy: 43.3, w: 0.46, d: 0.3, h0: L.court, h1: L.court + 0.01, rot: 8, k: 'mat' });            // the doormat (the 6th's green, 500 m²)
// the 6th's tee: a sun lounger on the west deck (Rhys's pick: the tee looks down over the pool's corner)
box(20.95, 21.65, 38.37, 40.32, L.court, L.court + 0.33, 'loungerframe'); box(20.97, 21.63, 38.42, 40.32, L.court + 0.33, L.court + 0.40, 'lounger');
box(20.97, 21.63, 38.37, 38.52, L.court + 0.40, L.court + 0.75, 'lounger');   // the ball sits at its foot (40.3)
// --- the back garden
export const SANDBOX = { x0: 43.5, x1: 45.4, y0: 57.65, y1: 59.55, t: 0.05, h: 0.2 };
{ const S = SANDBOX; box(S.x0, S.x1, S.y0, S.y0 + S.t, 0, S.h, 'timber'); box(S.x0, S.x1, S.y1 - S.t, S.y1, 0, S.h, 'timber');
  box(S.x0, S.x0 + S.t, S.y0, S.y1, 0, S.h, 'timber'); box(S.x1 - S.t, S.x1, S.y0, S.y1, 0, S.h, 'timber');
  box(S.x0 + S.t, S.x1 - S.t, S.y0 + S.t, S.y1 - S.t, 0, 0.06, 'sand'); }
add({ cx: 44.45, cy: 58.6, w: 1.22, d: 0.6, h0: 0.06, h1: 0.065, rot: 35, k: 'towel' });                     // the beach towel (the 7th's green, 2,600 m²)
add({ c: [45.12, 59.28], r: 0.09, h0: 0.06, h1: 0.26, k: 'bucket' });
add({ cx: 43.9, cy: 59.25, w: 0.3, d: 0.05, h0: 0.06, h1: 0.075, rot: -30, k: 'spade' });
box(32, 40, 43, 47, 0, 0.05, 'decking');
for (const x of [32.1, 35.9, 39.9]) for (const y of [43.1, 46.9]) add({ c: [x, y], r: 0.08, h0: 0.05, h1: 2.6, k: 'post' });
box(32, 40, 43, 47, 2.6, 2.7, 'pergola', { open: true });
for (const [x0, y0] of [[44, 46], [48, 46], [44, 49.5], [48, 49.5]]) box(x0, x0 + 3, y0, y0 + 2.5, 0, 0.35, 'bed');
box(52, 55, 47, 50, 0, 2.4, 'shed');
add({ c: [50, 64], r: 0.5, h0: 0, h1: 4.5, k: 'trunk' }); add({ c: [50, 64], r: 4.5, h0: 3.0, h1: 9.0, k: 'crown' });
box(36, 40, 61, 61.1, 0, 2.2, 'swing');
box(0, 56, 69.4, 70, 0, 1.8, 'hedge');
add({ c: [7, 54], r: 2.5, h0: -0.3, h1: -0.05, k: 'pond' });
// --- the side yard (hole 8) and the front (hole 9)
add({ c: [25, 12], r: 5.5, h0: 0, h1: 0.12, k: 'gravel' }); add({ c: [25, 12], r: 1.6, h0: 0.12, h1: 0.6, k: 'fountain' });
box(40, 44, 0, 18, 0, 0.04, 'drive');
box(10.2, 11.4, 11.1, 12.5, 0, 1.0, 'mower');                                                 // the parked mower
add({ cx: 5.65, cy: 39.92, w: 3.4, d: 0.022, h0: 0, h1: 0.02, rot: 14, k: 'hose', rel: true });              // the garden hose across the 8th (a 4 ft bank)
add({ c: [5.58, 40.14], r: 0.28, h0: -0.01, h1: -0.004, k: 'puddle', rel: true });                        // the puddle from its leaking joint, across the pinch
add({ c: [5.2, 43.5], r: 0.035, h0: 0, h1: 0.025, k: 'sprinkler', rel: true });                          // the sprinkler head (an aim point)
for (const [x, y, h] of [[3.6, 15.2, 0.28], [6.6, 16.9, 0.24], [9.6, 14.4, 0.3], [5.2, 12.6, 0.26], [11.9, 13.6, 0.22]]) {
  add({ c: [x, y], r: 0.005, h0: 0, h1: h, k: 'stalk', rel: true }); add({ c: [x, y], r: 0.03, h0: h, h1: h + 0.02, k: 'dandelion', rel: true }); }
for (const x of [3, 15, 30, 45, 53]) { add({ c: [x, 1.5], r: 0.3, h0: 0, h1: 3, k: 'trunk' }); add({ c: [x, 1.5], r: 2.6, h0: 2.5, h1: 7.5, k: 'crown' }); }

/* ------------------------------------------------ roofs ------------------------------------------------ */
export const ROOFS = [
  { roof: [9.6, 40.4, 19.6, 29.4], eave: L.eave, ridge: 8.2, axis: 'x', k: 'tiles' },
  { roof: [9.6, 18.4, 29.4, 43.4], eave: L.eave, ridge: 8.2, axis: 'y', k: 'tiles' },
  { roof: [31.6, 40.4, 29.4, 43.4], eave: 5.3, ridge: 7.4, axis: 'y', k: 'tiles' },
  { roof: [40.8, 48.2, 17.8, 26.2], eave: 2.8, ridge: 4.6, axis: 'x', k: 'tiles' },
];
// the tower over the hall
box(22, 28, 21, 28, 6.0, 11.0, 'render');
export const TOWER = { roof: [21.7, 28.3, 20.7, 28.3], eave: 11.0, apex: 12.6, k: 'tiles' };
box(41, 48, 18, 26, 0.15, 2.8, 'render');

export const BOXES = B;

// what each kind plays as (a surface on top) and how it gives a ball back (soak: 0.45 walls and furniture,
// 0 for the cushions and the timbers, which play the ball back; Rhys's picks, round 0)
export const SURF = {
  boards: 'fairway', herringbone: 'fairway', stone: 'fairway', tile: 'fairway', paving: 'fairway', decking: 'fairway', treads: 'fairway',
  counter: 'fairway', board: 'tee', shelf: 'tee', drawer: 'rough', plank: 'fairway',
  hallrug: 'fairway', studyrug: 'fairway', rugfamily: 'fairway', duvet: 'firstcut', playrug: 'green', felt: 'green', atlas: 'green', mat: 'green', towel: 'green',
  flour: 'sand', sand: 'sand', books: 'rough', bed: 'rough', table: 'fairway', sofa: 'rough', cushion: 'fairway', lounger: 'tee',
  water: 'water', pool: 'water', sink: 'water',
};
export const SOAK = { cushion: 0, timber: 0, glass: 0.45, render: 0.45, plaster: 0.45, default: 0.45 };

// the nine lines from the approved layout (real metres)
export const LINES = [
  [[30.0, 26.2], [30.6, 22.6], [33.0, 21.6]],
  [[28.45, 27.9], [28.45, 24.2]],
  [[39.7, 30.5], [39.7, 33.6], [37.85, 34.6]],
  [[10.3, 33.0], [13.2, 33.0]],
  [[10.6, 28.3], [14.0, 26.0], [13.2, 24.6]],
  [[21.3, 40.3], [21.6, 42.8], [25.5, 43.3]],
  [[39.4, 55.6], [42.9, 57.4], [44.6, 58.6]],
  [[6.6, 46.8], [5.6, 42.0], [5.5, 37.6]],
  [[4.7, 17.8], [8.0, 13.0], [9.2, 12.4]],
];
export const NAMES = ['The Pins', 'The Landing', 'The Counter', 'Eight Ball', 'The Atlas', 'The Deep End', 'The Sandbox', 'The Long Stripe', 'The Mower'];
