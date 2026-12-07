// Smallhaven, plan book round 1: the house course. The concept, the house and grounds, the skeleton (par 35:
// 4 3 4 3 4 4 4 5 4), the routing and the nine hole cards were approved by Rhys on 6 December 2026
// (claude/smallhaven-layout.md in the project); round 0 settled the scale (×60), the floors (today's fairway), the
// treads (flat: a short ball stops on its step), the falls (a stroke and a drop on top, as water) and the greens (one
// speed); the tee views settled the 2nd (blind from all four tees), the landmarks (the big tree and the pergola
// outside, the tower from the greens) and the 6th's tee (on a sun lounger). This file draws the holes on the house
// (house.mjs): the four tee sets and the Thimble tips on every hole, the greens (the object that is the green, or a
// mown green on the lawn), the mown fairways and bunkers outside, the falls, targets, words and card.
//
// Everything here is in REAL metres in the house's frame (x east, y north, the street at y = 0); scene.mjs takes it
// to the course (×60). `P(s, off)` is a point s metres along the hole's line from its start (negative: behind it,
// along the first leg) and `off` metres to the right of travel. 1 yd of course = 0.01524 m real.
import { LINES, NAMES, L, STAIRS } from './house.mjs';

export const SCALE = 60, YD = 0.9144, YDR = YD / SCALE;   // a yard of course in real metres
export const COURSE = {
  id: 'smallhaven', name: 'Smallhaven', theme: 'house', altFt: 0,
  signature: { time: 'afternoon', light: 'sunny afternoon: low warm sun through the windows, long shadows across the floors', wind: 'calm indoors; a light breeze outside', weather: 'clear', temp: 'mild' },
  teeSets: [
    { id: 'marble', name: 'Marble', color: '#3f6fa8', minDrive: 260 },
    { id: 'jack', name: 'Jack', color: '#c0392b', minDrive: 230 },
    { id: 'button', name: 'Button', color: '#e0b03a', minDrive: 200 },
    { id: 'bead', name: 'Bead', color: '#e8e2d0', minDrive: 0 },
  ],
  // the tips tee, switched off (docs/COURSE-DESIGN.md "The tips tee: an option in the data"): kept out of teeSets
  tipsSet: { id: 'thimble', name: 'Thimble', color: '#9a9a9a', minDrive: 290 },
  card: {
    hook: 'You are about an inch tall in a courtyard house on a sunny afternoon. One logic: everything is what it is, sixty times bigger (1 m real is 60 m of course), and nothing moves. Hard floors, stone, decking and the stair treads play as fairway; rugs and mown lawn are fairway; uncut lawn (20 ft tall) is a hack out, always found; flour, sand and grass clippings are bunkers; a play rug, the landing\'s rug, a placemat, the felt, an atlas, a doormat, a beach towel and two mown patches are the greens, all one speed. Water is a stroke. A fall off a counter, a table or through a rail is a stroke and a drop on top, 3 m in from where it went over. Walls and furniture give the ball back to the floor below (45% drop at their foot); the pool table\'s cushions and the sandbox\'s timbers play it straight back.',
    skeleton: 'Par 35: 4 3 4 3 4 4 4 5 4, one par 5. Five holes in the house (the kid\'s room upstairs, the stairs, the kitchen, the games room, the study), then four outside (the swimming pool in the courtyard, the sandbox in the back garden, the mower\'s stripe down the west side yard, the front lawn to the parked mower).',
    classics: 'Dell (2: the floor\'s edge hides the green; play at the picture), Biarritz (5: the atlas\'s gutter), Cape (6: the pool\'s corner), Long (8: the hose across the second). Set pieces: The Wall (4: the cushions) and Sleepers (7: the sandbox\'s timbers).',
    decisions: 'Two, two types: bite off what you dare (6, the pool\'s corner), go or lay up (8, the hose and the puddle).',
    landmarks: 'Inside: the hall\'s chandeliers and the gallery rail (from 1 and 2), the swimming pool through the glass (from 3 and 4). Outside: the big tree at the back of the garden (from 6, 7 and 8\'s tee) and the pergola (from 6 and 7); the tower seen from the 6th and 7th greens and the 8th\'s; the mower from the 8th\'s green and all of the 9th. The reveal: stepping out into the sun on the 6th tee, up on a sun lounger over the pool, after five holes indoors.',
    rhythm: 'A gentle opener round the kid\'s room; the drop down the stairs; the tight counter; the gulf to the pool table; the perched atlas; out into the sun at the pool (the hardest stretch 3-6); the sandbox as a breather with one big question; the one par 5; a long par 4 home. Par 3s 190 and 245; par 4s 340 to 470; the par 5 610.',
    forms: 'Indoors the floor is the fairway and the furniture draws its edges: 1 a fan (the boards open onto the rug past the duvet), 3 broken (counter, gap, island), 5 scalloped (book stacks from alternate sides). Outside the mower draws them: 6 a hook (the deck round the pool\'s corner), 7 a plain strip (the one), 8 an hourglass (pinched at the hose), 9 a funnel (80 yd wide at the tee, closing to the mower).',
    heights: '1 crest and run (the duvet\'s folds), 2 the drop (280 ft down the stairs: the one), 3 a valley carry (bold: counter to island across the gap), 4 level across a gulf (par 3), 5 a perched green (23 ft up on the atlas), 6 level (a pool deck), 7 level with a wall to carry, 8 a hillside bench (bold: the side yard falls 9% away from the house), 9 a fall-away to the street.',
    dials: 'One pushed on every hole: 1 bend (80°), 2 height (280 ft down: past real golf), 3 width (42 m of counter), 4 hazard count (six pockets), 5 green contour (two pages and a gutter), 6 a carry (over the pool\'s corner), 7 one hazard\'s scale (13,000 m² of sand: past real golf), 8 par 5 length (610), 9 par 4 length and width (470 yd, 80 yd wide).',
    newBorrowed: 'New to the register: a valley carry, a par 3 level across a gulf, a causeway to play along (the plank), a green behind a wall (the sandbox), cushions that play, a staircase as a hole, the first course with one par 5. Borrowed (two): a tee shot off a height (2), a chasm beside the fairway (3).',
  },
};
export const BACK = 'marble', FRONT = 'bead';

// ---- line geometry (real metres)
const legsOf = pts => pts.slice(1).map((p, i) => ({ a: pts[i], b: p, len: Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]) }));
export const lenOf = pts => legsOf(pts).reduce((a, l) => a + l.len, 0);
export function along(pts, s, off = 0) {
  const G = legsOf(pts);
  let k = 0;
  if (s < 0) k = 0; else { while (k < G.length - 1 && s > G[k].len) { s -= G[k].len; k++; } }
  const { a, b, len } = G[k], ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
  // right of travel: (uy, -ux)
  return [a[0] + ux * s + uy * off, a[1] + uy * s - ux * off];
}
export function dirAt(pts, s) { const G = legsOf(pts); let k = 0; while (k < G.length - 1 && s > G[k].len) { s -= G[k].len; k++; } const { a, b, len } = G[k]; return [(b[0] - a[0]) / len, (b[1] - a[1]) / len]; }
// nearest point on the line: { s, off (+ right of travel), d }
export function project(pts, x, y) {
  let best = { d: Infinity }, acc = 0;
  for (const { a, b, len } of legsOf(pts)) {
    const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len, t = Math.max(0, Math.min(len, (x - a[0]) * ux + (y - a[1]) * uy));
    const px = a[0] + ux * t, py = a[1] + uy * t, d = Math.hypot(x - px, y - py);
    if (d < best.d) best = { d, s: acc + t, off: (x - a[0]) * uy - (y - a[1]) * ux };
    acc += len;
  }
  return best;
}
const yd = m => m / YDR, m = y => y * YDR;
const r5 = v => Math.round(v / 5) * 5;

function hole(def) {
  const line = LINES[def.n - 1], len = lenOf(line), P = (s, off = 0) => along(line, s, off);
  const h = { ...def, name: NAMES[def.n - 1], line, len, pin: line.at(-1), P };
  Object.assign(h, def.build(P, line, len));
  // tees: a number is s along the line; [x, y] a spot
  h.teePts = {}; h.yards = {};
  for (const [k, v] of Object.entries(h.tees)) {
    const p = typeof v === 'number' ? P(v) : v;
    h.teePts[k] = p;
    // card yards: along the line on a par 4 or 5 (from where the tee projects onto it, plus how far it sits off or
    // behind); on a par 3 straight from the tee to the pin
    if (def.par === 3) h.yards[k] = r5(yd(Math.hypot(p[0] - h.pin[0], p[1] - h.pin[1])));
    else { const pr = project(line, ...p), back = pr.s <= 0.001 ? Math.hypot(p[0] - line[0][0], p[1] - line[0][1]) : 0; h.yards[k] = r5(yd(len - pr.s + back)); }
  }
  const tp = Array.isArray(h.tips) ? h.tips : P(h.tips);
  h.tipsPt = tp;
  if (def.par === 3) h.tipsYards = r5(yd(Math.hypot(tp[0] - h.pin[0], tp[1] - h.pin[1])));
  else { const pr = project(line, ...tp), b = h.teePts[BACK]; h.tipsYards = r5(h.yards[BACK] + (pr.s <= 0.001 ? yd(Math.hypot(tp[0] - b[0], tp[1] - b[1])) : -yd(pr.s))); }
  h.tipsBehind = yd(Math.hypot(tp[0] - h.teePts[BACK][0], tp[1] - h.teePts[BACK][1]));
  return h;
}
const T = (P, s) => P(s);

// Green specs. `obj`: the green is this object's top (the kind in house.mjs), all of it, or only inside `oval`
// ([cx, cy, rx, ry, rotDeg]: the 4th's felt, the rest an apron). `lawn`: a mown green on the lawn, lobes in COURSE
// metres in the green's frame (u right of the last leg, v past the pin), with a fall (pct, toward a bearing in the
// green's frame: 0 = away from you, 90 = right) and features, levelled to the pin and blended back into the lawn.
// `pins`: pin spots for the round (the first is the line's end).
export const HOLES = [
  // 1. THE PINS: wake up small. From beside the toy bowling pins down the floorboards, round the foot of the bed and
  // the duvet slid half off it, to the play rug
  hole({ n: 1, par: 4, level: L.uf, cap: 5.3, shape: 'Dogleg left (80°), round the duvet',
    tips: -0.457,
    build: P => ({
      tees: { marble: 0, jack: m(25), button: m(55), bead: m(90) },
      green: { obj: 'playrug', pins: [[33.0, 21.62], [33.12, 21.58], [32.9, 21.68]] },
      targets: [{ name: 'The corner', at: P(3.4, 0.05) }],
      words: {
        story: 'Wake up small: from beside the toy bowling pins (60 ft tall, scenery), down the floorboards and round the foot of the bed to the play rug.',
        plays: 'The floorboards run south from the door to the room\'s far wall, then the hole turns 80° left along it to a play rug by the toy chest. The duvet has slid half off the bed onto the floor on the inside of the bend: rolling folds up to 16 ft high. Lay up to the corner, or draw it round; the boards run on (a drive runs about 17 yd on today\'s fairway) and the wall gives a long ball back. A gentle opener with no penalty ground anywhere.',
        safe: 'A long iron or a 3 wood to the corner (225 yd), a mid iron in along the floor.',
        bold: null,
        miss: 'Inside: the duvet\'s folds, an awkward stance and a short pitch off them. Outside and long: the walls give the ball back to the boards. Long of the green: the boards run on to the toy chest.',
      },
      card: {
        type: 'Original (a gentle opener)', form: 'Fan: the boards open past the duvet onto the rug', feature: 'The duvet slid off the bed; the bed as a 100 ft mesa; the pins', job: 'The duvet a lie-setter on the inside of the bend; the bed a frame; the pins the aim point back from the green',
        decision: 'None: one clear line', miss: 'Small: the duvet\'s folds (inside). Medium: off the walls, back onto the boards. Big: none on this hole. Safe miss at the green: short, on the boards',
        view: 'Near: the boards and the pins beside the tee. Middle: the floor to the far wall, the bed\'s foot and the duvet to the left. Beyond: the window in the far wall. The corner is in sight',
        ground: 'Crest and run: carry the duvet\'s first fold and the boards run you round; land in the folds and it stops. Net level',
        height: 'Crest and run', dial: 'Bend: 80°, the sharpest on the course', shots: { tee: 'A draw, or a lay-up to the corner', approach: 'A mid iron in along the floor' }, hazard: 'Inside the bend: the duvet', surround: 'Boards all round: a firm run-off; the toy chest long right',
      },
    }),
  }),

  // 2. THE LANDING: Rhys's hole. On the gallery in line with the top flight, straight down eight steps to a rug on the
  // landing, 280 ft below
  hole({ n: 2, par: 3, level: L.uf, cap: 5.6, shape: 'Straight down the stairs',
    tips: [28.45, 28.32],
    build: P => ({
      tees: { marble: [28.45, 27.9], jack: [28.45, 27.6], button: [28.45, 27.3], bead: [28.45, 27.05] },
      green: { obj: 'landingrug', pins: [[28.45, 24.2], [28.42, 24.06], [28.5, 24.33]] },
      targets: [],
      falls: { level: L.gf + 0.01, why: 'the hall floor through the rail' },
      words: {
        story: 'Rhys\'s hole: tee on the gallery in line with the top flight, straight down eight steps to a rug on the landing.',
        plays: 'The gallery\'s floor ends at the stair head and the green is 280 ft below, on the landing\'s rug against the wall: from every tee the floor\'s edge hides it (Rhys\'s pick: blind from all four), so aim at the picture on the wall behind the landing. Every club flies 60-75 yd further down that drop: from Marble it is a tour 7 iron, an amateur\'s 5 iron. A short ball stops on the step it lands on (the treads are flat fairway: Rhys\'s pick), 35 ft up from the next, and plays from there. The rail is on the right: through it is a fall to the hall floor.',
        safe: 'The club that flies the drop (a tour 7 iron from Marble, a pitching wedge from Bead) at the picture.',
        bold: null,
        miss: 'Short: a step, and the next shot from it. Long: the wall behind the landing gives it back onto the landing. Left: the wall beside the stairs. Right, through the rail: a fall to the hall floor (a stroke, a drop on the step it left).',
      },
      card: {
        type: 'Dell: the floor\'s edge hides the green; play at the picture on the wall behind it', form: 'Par 3', feature: 'The steps; the wall behind the landing; the picture; the rail', job: 'The steps a lie-setter (a short ball stays on its step); the wall a helper (a backstop); the picture the aim point; the rail the one penalty side',
        decision: 'None', miss: 'Small: short on a step, a pitch on down. Medium: the wall long, back onto the landing. Big: right through the rail. Safe miss: long',
        view: 'Blind, on purpose (Rhys\'s pick, all four tees). Near: the gallery\'s boards and the top step\'s edge. Middle: nothing: the drop. Beyond: the picture on the wall behind the landing, the rail on the right, the hall and the chandeliers',
        ground: 'The drop, the only one on the course: 280 ft down in 131 yd. Tee sets step back along the gallery; Bead is at the stair head',
        height: 'Drop (the one)', dial: 'Height: 280 ft down. Past real golf', shots: { tee: 'A mid iron, dead straight; it plays far shorter than the card', approach: '' }, hazard: 'Right: through the rail', surround: 'The wall behind and left; the rail right; boards round the rug',
      },
    }),
  }),

  // 3. THE COUNTER: Rhys's hole. Off a cutting board along the stone counter, then across the gap to the island
  hole({ n: 3, par: 4, level: L.gf + L.counter, cap: 4.9, shape: 'Dogleg left (about 115°), counter to island',
    tips: -0.53,
    build: P => ({
      tees: { marble: 0, jack: 0.3, button: 0.61, bead: 0.92 },
      green: { obj: 'placemat', pins: [[37.85, 34.6], [37.78, 34.52], [37.92, 34.68]] },
      targets: [{ name: 'Short of the sink', at: P(2.85, -0.12) }],
      falls: { level: L.gf + 0.01, why: 'the kitchen floor' },
      words: {
        story: 'Rhys\'s hole: tee on a cutting board, play along the stone counter, then carry the 56 yd gap to the kitchen island.',
        plays: 'The counter is 42 m of stone between the backsplash and its front edge, running away from the tee with spilled flour across it 70 yd out and the sink at the far end. Lay up short of the sink to a number: a tour driver from the back tee runs on to the sink\'s edge. Then a wedge across the gap to a linen placemat on the island, the fruit bowl behind it. The serving plank bridges the gap at the island\'s near end: the way round, so nobody is forced to carry. The stone island is firm: an approach lands and releases.',
        safe: 'An iron to the counter short of the sink (about 190 yd), a wedge across; or along the plank.',
        bold: null,
        miss: 'Wall side: the backsplash gives it back onto the counter. Front edge: the open drawers catch a near miss 30 ft down (rough), else it falls to the floor (a stroke, a drop on the counter). Long of the island: the floor (a stroke, a drop on the island).',
      },
      card: {
        type: 'Original', form: 'Broken: counter, gap, island', feature: 'The flour; the open drawers; the serving plank; the backsplash; the sink', job: 'The flour a hazard (a bunker across the counter); the drawers a lie-setter; the plank a helper (the way round); the backsplash a helper; the sink a hazard at the counter\'s end',
        decision: 'None: the plank is there so nobody is forced to carry', miss: 'Small: the backsplash or a drawer. Medium: off the front edge to the floor. Big: the sink. Safe miss at the green: short, onto the plank or the island\'s stone',
        view: 'Near: the counter and the flour. Middle: the counter\'s length to the sink and the fridge. Beyond: the family room and the pool through the glass gable. The island is off the left of the frame',
        ground: 'Valley carry (bold, new): tee and green both at the counter\'s height, 3 ft (55 m) over the floor, a gulf between. Net level',
        height: 'Valley carry', dial: 'Fairway width: 42 m, the tight hole', shots: { tee: 'A straight iron to a number', approach: 'A wedge across the gap, or along the plank' }, hazard: 'Across: the flour; at the end: the sink; left: the edge', surround: 'The island\'s stone; the bowl behind; the floor all round',
      },
    }),
  }),

  // 4. EIGHT BALL: from a shelf on the games room wall, level across 150 ft of air to the pool table
  hole({ n: 4, par: 3, level: L.gf + L.felt, cap: 2.6, shape: 'Straight, across a gulf',
    tips: [10.32, 33.62],
    build: P => ({
      tees: { marble: [10.3, 33.0], jack: [10.45, 32.62], button: [11.05, 32.05], bead: [11.7, 34.2] },
      green: { obj: 'felt', oval: [13.2, 33.0, 0.32, 0.25, 0], pins: [[13.2, 33.0], [13.38, 32.9], [13.05, 33.1]] },
      targets: [],
      falls: { level: L.gf + 0.01, why: 'the games room floor and the pockets' },
      drop: { name: 'The near felt', at: [11.65, 33.0] },
      words: {
        story: 'From a shelf on the games room wall, level across 150 ft of air to the pool table, a green round its foot spot.',
        plays: 'All carry: from the shelf 150 ft across the gap to the felt, the same height. The green is the felt round the foot spot (900 m²); the rest of the felt is its apron. The cushions are 6 ft banks that play the ball straight back, so the far one is a backstop; the six pockets are pits round the felt\'s edge (a stroke), and the three balls on the felt are 11 ft boulders. Button and Bead tee off bar stools beside the table, so their carries are short.',
        safe: 'A mid iron at the middle of the green, using the far cushion as a backstop.',
        bold: null,
        miss: 'Short: the floor (a stroke, a drop zone on the near felt) or the near felt. Long: the far cushion plays it back. Wide: a cushion, or a pocket (a stroke, a drop on the felt).',
      },
      card: {
        type: 'Original, with The Wall (the cushions)', form: 'Par 3', feature: 'The cushions; the six pockets; the balls; the gap', job: 'The cushions a helper (they play the ball back); the pockets a hazard; the balls obstacles; the gap the carry',
        decision: 'None', miss: 'Small: the near felt or a cushion. Medium: a pocket. Big: short into the gap. Safe miss: long, off the far cushion',
        view: 'Near: the shelf\'s edge. Middle: the table under its lamp. Beyond: the glass doors to the courtyard and the pool',
        ground: 'Level par 3 across a gulf (new): tee and green at one height, 46 m up, the floor between',
        height: 'Level across a gulf', dial: 'Hazard count: six pockets round one green', shots: { tee: 'A mid or long iron, all carry', approach: '' }, hazard: 'In front: the gap (across)', surround: 'The cushions all round; the pockets in the edge; the near felt an apron',
      },
    }),
  }),

  // 5. THE ATLAS: across the study's rug between stacks of books, up to a green on an open atlas
  hole({ n: 5, par: 4, level: L.gf, cap: 2.6, shape: 'Dogleg right (about 85°), between the stacks',
    tips: [10.31, 28.5],
    build: P => ({
      tees: { marble: 0, jack: m(25), button: m(50), bead: m(85) },
      green: { obj: 'atlas', pins: [[13.29, 24.75], [13.11, 24.45], [13.17, 24.75]] },
      targets: [{ name: 'The corner', at: P(3.85, 0.05) }],
      stacks: [[P(1.4, -0.42), 0.3, 'Stack A'], [P(2.45, 0.4), 0.35, 'Stack B'], [P(3.35, -0.36), 0.25, 'Stack C']],
      words: {
        story: 'Across the study\'s patterned rug between stacks of books, up to a green on an open atlas.',
        plays: 'Three stacks of books (15-21 m tall) bite in from alternate sides down the rug; the hole turns right at the far end, toward the desk, where the atlas lies open on three big books, 23 ft up. Its two pages are the green\'s two halves and the gutter between them the swale (a Biarritz on a par 4): the pin is on the front page or the back one. Short is the foot of the books and a pitch up; the book\'s edge is a 23 ft bank all round.',
        safe: 'A fade off the first stack to the corner (255 yd), a high short iron up to the atlas.',
        bold: null,
        miss: 'Short: the foot of the books, a pitch up. Long: the floor toward the desk. Sides: the boards past the rug, or a stack (it drops at the foot, or comes back). Into the bookcases: back to the floor.',
      },
      card: {
        type: 'Biarritz, on a par 4: the atlas\'s gutter is the swale', form: 'Scalloped: book stacks from alternate sides', feature: 'The book stacks; the atlas on its books; the bookcases', job: 'The stacks hazards and aim points; the atlas the green; the bookcases a helper',
        decision: 'None', miss: 'Small: the rug\'s fringe (rough). Medium: a stack. Big: none: the bookcases give it back. Safe miss at the green: short, a pitch up',
        view: 'Near: the first stack on the left. Middle: the rug, the second and third stacks, the far wall. Beyond: the desk and the atlas on its books, to the right',
        ground: 'Perched green: 23 ft up on the atlas in the last 45 yd, a sheer front. Net +23 ft',
        height: 'Perched green', dial: 'Green contour: two pages and a gutter (1,260 m²)', shots: { tee: 'A fade off the first stack', approach: 'A high short iron that stops on a page' }, hazard: 'Alternate sides: the stacks', surround: 'A 23 ft bank all round the book: the floor below',
      },
    }),
  }),

  // 6. THE DEEP END: out into the sun. From a sun lounger on the pool's west deck, round or across the corner of the
  // pool to the doormat on the north deck
  hole({ n: 6, par: 4, level: L.court, cap: 2.95, shape: 'Dogleg right (about 75°), round the pool',
    tips: [21.26, 39.95],
    build: P => ({
      tees: { marble: [21.3, 40.3], jack: 0.381, button: 0.762, bead: 1.3 },
      teeH: { marble: L.court + 0.40 },   // on the lounger (Rhys's pick)
      green: { obj: 'mat', pins: [[25.5, 43.3], [25.62, 43.32], [25.38, 43.26]] },
      targets: [{ name: 'Round the corner', at: [22.6, 43.45] }, { name: 'Over the corner', at: [23.9, 43.1], bold: true }],
      words: {
        story: 'Out into the sun: from a sun lounger on the pool\'s west deck, round or across the corner of the swimming pool to a doormat on the north deck.',
        plays: 'Up on the lounger (24 m) the pool\'s corner sits across the line and the doormat lies on the far deck past it. Safe: up the west deck and round the corner, a fade that stays dry, leaving a long second. Bold: across the corner, a carry of about 150 yd over the water to the north deck, leaving a wedge. The deck is level stone and runs; the arcade\'s columns frame the west side. Long off the north deck is the lawn, 18 m down a step.',
        safe: 'A fade round the corner to the north deck (220 yd), a long iron in (190 yd).',
        bold: 'Over the corner: carry about 150 yd of water to the north deck (250 yd), a wedge in (105 yd).',
        miss: 'Left on the safe line: the arcade, the columns, then the west wing\'s glass (back to the deck). Right: the pool (a stroke). Long: off the north deck down a step to the lawn, a pitch back up.',
      },
      card: {
        type: 'Cape: the deck wraps the pool\'s corner', form: 'Hook: the deck round the pool', feature: 'The swimming pool; the arcade\'s columns; the lounger', job: 'The pool the hazard (the more of the corner you carry, the shorter the second); the columns a frame; the lounger the tee',
        decision: 'Bite off what you dare: round the corner or over it', miss: 'Small: the deck. Medium: the arcade (left) or the lawn (long). Big: the pool. Safe miss at the green: left, on the deck',
        view: 'From the lounger, 24 m up: near, the deck and the pool\'s corner on the right; middle, the north deck and the doormat; beyond, the back lawn, the pergola and the big tree',
        ground: 'Level: a pool deck is level. The interest is the water',
        height: 'Level', dial: 'A carry: about 150 yd over water on the bold line (55% of a drive)', shots: { tee: 'A fade round, or a high carry across', approach: 'A short iron, or a long one from the safe side' }, hazard: 'Diagonal, right: the pool', surround: 'Water short right; the deck\'s edge and a step down behind; the courtyard steps left',
      },
    }),
  }),

  // 7. THE SANDBOX: across the back lawn to the sandbox, over its timber wall, to a beach towel spread on the sand
  hole({ n: 7, par: 4, level: 0, cap: 20, shape: 'Slight dogleg right, to a wall',
    tips: -0.457,
    build: P => ({
      tees: { marble: 0, jack: 0.381, button: 0.762, bead: 1.29 },
      green: { obj: 'towel', pins: [[44.6, 58.6], [44.42, 58.52], [44.78, 58.72]] },
      walk: 1.55,
      fairway: [{ e: [[1.5, 0.3, 0.3], [1.9, 0.38, 0.38], [2.4, 0.42, 0.42], [3.4, 0.42, 0.42], [3.9, 0.38, 0.36]] }],
      mownBox: [42.9, 46.0, 57.05, 60.1],   // short grass round the sandbox (0.6 m off its timbers)
      targets: [{ name: 'The stripe', at: P(3.25, 0) }],
      words: {
        story: 'Across the back lawn to the sandbox, over its timber wall, to a beach towel spread on the sand.',
        plays: 'A plain mown stripe across the lawn, uncut grass 20 ft tall either side, to the sandbox: 13,000 m² of sand inside timbers 40 ft high, a beach towel on the sand the only grass. Drive as hard as you like down the stripe: a tour drive finishes about 280 yd out, short of the timbers, and the timber gives anything longer straight back to the lawn. Then a high short iron over the wall that has to stop on the towel; the bucket stands in the back corner.',
        safe: 'Driver down the stripe, a high wedge or short iron over the timbers.',
        bold: null,
        miss: 'Short of the wall: the timber plays it back to the lawn. Over the towel or wide of it: sand all round. Wide off the tee: uncut grass, a hack out.',
      },
      card: {
        type: 'Original, with Sleepers (the sandbox\'s timbers)', form: 'Strip: the plain one', feature: 'The sandbox; the timbers; the towel; the bucket', job: 'The sand the hazard and the hole\'s whole question; the timbers a helper (they play the ball back); the bucket a frame',
        decision: 'None', miss: 'Small: the first cut. Medium: uncut grass, a hack out, or sand round the towel. Big: none. Safe miss at the green: the middle of the towel',
        view: 'Near: the mown stripe between banks of uncut grass. Middle: the sandbox\'s timbers and the bucket above them. Beyond: the swing, the big tree and the hedge',
        ground: 'Level, with a wall to carry. Plain, on purpose: the sand is the feature',
        height: 'Level', dial: 'One hazard\'s scale: 13,000 m² of sand. Past real golf', shots: { tee: 'Driver, as hard as you like', approach: 'A high carry over the wall that stops' }, hazard: 'Across, in front of the green: the timbers and the sand', surround: 'Sand all round; the timbers 40 ft up beyond it',
      },
    }),
  }),

  // 8. THE LONG STRIPE: the mower's stripe down the west side yard, the west wing's wall on the left, uncut grass on the
  // right, a garden hose across it
  hole({ n: 8, par: 5, level: 0, cap: 20, shape: 'Slight dogleg left, along a bench',
    tips: -0.61,
    build: P => ({
      tees: { marble: 0, jack: m(30), button: m(65), bead: m(110) },
      green: { lawn: { lobes: [[0, 0, 12, 16, -10], [-6, 6, 8, 7], [6, -7, 7, 6]], fall: { toward: 95, pct: 1.8 }, bowl: { at: [12, 2], r: 9, h: 0.9 }, apron: 4 },
               pins: [[5.5, 37.6], [5.53, 37.48], [5.6, 37.75]] },
      walk: 1.95,
      fairway: [{ e: [[1.9, 0.4, 0.36], [2.5, 0.58, 0.47], [3.5, 0.78, 0.6], [5.0, 0.75, 0.6], [6.1, 0.5, 0.42], [7.0, 0.2, 0.2], [7.5, 0.38, 0.34], [8.2, 0.48, 0.42], [8.95, 0.3, 0.3]] }],
      cut: { side: -1, from: 0.6, to: 9.4 },   // first cut between the stripe and the wall (left, the high side)
      targets: [{ name: 'The bench', at: P(4.3, -0.12) }, { name: 'Short of the puddle', at: P(6.35, 0), layup: true }, { name: 'Over the hose', at: P(8.0, 0), bold: true, from: 0 }],
      words: {
        story: 'The mower\'s stripe down the side of the house, the west wing\'s wall on one side and 20 ft grass on the other, a garden hose lying across it.',
        plays: 'The side yard falls 9% away from the house, and gently downhill: the stripe runs along the bench with first cut up to the wall on the left (the high side) and uncut grass below it on the right. A sprinkler head on the left is the aim point off the tee. Where a good second finishes (about 460 yd out) the garden hose crosses the stripe (a 4 ft bank) where it pinches to 25 m, and its leaking joint has left a puddle across the stripe just short of it. Lay up short of the puddle and play a mid iron in, or carry the puddle and the hose with the second and have a wedge.',
        safe: 'A draw held against the slope to the bench (285 yd), a lay-up short of the puddle (135 yd), a mid iron in (195 yd).',
        bold: 'Over the hose: carry the puddle and the hose with the second (about 175 yd; 240 yd to the far bulb), a wedge in (85 yd).',
        miss: 'High side: first cut, then the wall gives it back. Low side: uncut grass, a hack out, always found. The puddle: a stroke. The hose: it kicks.',
      },
      card: {
        type: 'Long: a cross hazard where the second wants to finish', form: 'Hourglass: pinched at the hose', feature: 'The hose and the puddle; the west wing\'s wall; the sprinkler head', job: 'The hose and puddle a hazard (across, at the pinch); the wall a helper; the sprinkler an aim point',
        decision: 'Go or lay up: carry the hose and the puddle with the second, or lay up short of them', miss: 'Small: first cut (high side). Medium: uncut grass (low side), a hack out. Big: the puddle. Safe miss at the green: left, on the high side',
        view: 'Near: the stripe. Middle: the bench running down beside the wall, the sprinkler, the hose. Beyond: the front lawn and the street trees',
        ground: 'Hillside bench (bold): the lawn falls 8-10% away from the house and gently downhill; the high side has the angle',
        height: 'Hillside bench', dial: 'Length: 610 yd, the one par 5', shots: { tee: 'A draw held against the slope', approach: 'A pitch, after a lay-up or a long carry' }, hazard: 'Across, at the pinch: the hose and the puddle', surround: 'A hollow on the low side; first cut up to the wall on the high side',
      },
    }),
  }),

  // 9. THE MOWER: down the last stripe on the front lawn to a fresh-mown green beside the parked mower
  hole({ n: 9, par: 4, level: 0, cap: 20, shape: 'Slight dogleg left, downhill',
    tips: -0.457,
    build: P => ({
      tees: { marble: 0, jack: m(25), button: m(55), bead: m(90) },
      green: { lawn: { lobes: [[0, 0, 13, 17, 12], [-7, 8, 8, 8], [7, -8, 8, 7]], fall: { toward: 30, pct: 2.2 }, apron: 5 },
               pins: [[9.2, 12.4], [9.08, 12.5], [9.3, 12.28]] },
      walk: 1.6,
      fairway: [{ e: [[1.55, 0.6, 0.55], [2.4, 0.62, 0.6], [4.0, 0.55, 0.5], [5.2, 0.38, 0.34], [6.4, 0.24, 0.24], [6.9, 0.2, 0.2]] }],
      bunkers: [{ at: P(4.75, -0.42), rx: 0.16, ry: 0.09, rot: 30, name: 'clippings' }, { at: P(6.75, -0.3), rx: 0.11, ry: 0.07, rot: 70, name: 'clippings' }, { at: P(7.0, 0.32), rx: 0.12, ry: 0.07, rot: 10, name: 'clippings' }],
      targets: [{ name: 'The funnel', at: P(4.4, 0) }],
      words: {
        story: 'Down the last stripe on the front lawn to the green beside the parked mower, the fountain behind.',
        plays: 'The front lawn falls toward the street and the stripe funnels with it, 80 yd wide off the tee and closing to the mower. Dandelions stand like palms along the edges (aim points). Piles of clippings are the bunkers: one on the left where drives finish, two round the green. The green is the freshly mown patch at the stripe\'s end, falling away from you; the mower stands 60 ft tall beyond it, its deck a backstop.',
        safe: 'Driver down the funnel (290 yd), a long iron that lands short and runs on.',
        bold: null,
        miss: 'Either side: uncut grass, a hack out. Long: the mower\'s deck, back onto the green. Short: clippings.',
      },
      card: {
        type: 'Original', form: 'Funnel: wide at the tee, closing to the mower', feature: 'The mower; the clippings; the dandelions', job: 'The mower a frame and a backstop; the clippings hazards; the dandelions aim points',
        decision: 'None: a strong finish, not a trick', miss: 'Small: first cut. Medium: clippings, uncut grass. Big: none. Safe miss at the green: short, it runs on',
        view: 'Near: dandelions. Middle: the stripe narrowing downhill. Beyond: the mower, the fountain court and the street trees',
        ground: 'Fall-away: the lawn runs down toward the street (about 8 m), and the green runs away with it',
        height: 'Fall-away', dial: 'Length: 470 yd, the long par 4, on the widest fairway (80 yd)', shots: { tee: 'Driver', approach: 'A long iron that lands short and runs on' }, hazard: 'Left where drives finish; round the green: the clippings', surround: 'Clippings front left and right; the mower beyond',
      },
    }),
  }),
];
