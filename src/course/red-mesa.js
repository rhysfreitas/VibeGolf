// Red Mesa: nine holes across and between red-rock mesas, high on the plateau.
// Same format as aerie.js, plus what desert holes need (see terrain.js for the shapes):
//   line      the playing line from the back tee to the pin; tees and yardages are measured on it
//   heading   compass bearing of the hole (tee to green), for the sun and the wind
//   tees      { canyon, mesa, sage, lizard: [x, z] }; yards { same keys: card yardage }
//   floor     the canyon floor { y, relief, solid, washes, gorges }; fairways / sand painted on any ground
//   islands   kinds 'mesa' (playable top), 'rock' (cliffs and walls), plus the Aerie kinds;
//             slope { from, to } makes a ramp
//   green, bunkers, landforms, water   shaped features (features.js); green.pins are picked per round
//   rocks     arches and hoodoos the ball can hit; props: scenery placed by type (dwellings: cliff dwellings in an
//             alcove at height y in the wall that faces rot, found by walking in from x, z)
// The course builder will read and write this same shape.

import { withBays } from './mesa-bays.js';
export const COURSE = {
  id: 'redmesa', name: 'Red Mesa', theme: 'mesa', altFt: 5200,
  blurb: 'Nine holes across and between red-rock mesas. Miss off the top and you play it from the canyon floor.',
  voidText: ['Into the gorge', 'Ends in the gorge'],
  signature: { time: 'golden', wind: 'light', windFrom: 'random', weather: 'clear', temp: 'mild' },
  teeSets: [
    { id: 'canyon', name: 'Canyon', color: '#b5532f', minDrive: 260 },
    { id: 'mesa', name: 'Mesa', color: '#d9a521', minDrive: 220 },
    { id: 'sage', name: 'Sage', color: '#6f9a5a', minDrive: 185 },
    { id: 'lizard', name: 'Lizard', color: '#dcc79c', minDrive: 0 },
  ],
  // the tips tee: an option in the data, switched off (docs/COURSE-DESIGN.md "The tips tee"). Kept out of teeSets and
  // each hole's tees/yards; turning it on is putting it first in teeSets and copying each hole's tips into tees and yards
  tipsSet: { id: 'butte', name: 'Butte', color: '#6b2a1a', minDrive: 290 },
};

/* ---------- helpers for laying out tees on the playing line ---------- */
function lineLen(L) { let s = 0; for (let i = 1; i < L.length; i++) s += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); return s; }
function along(L, d) { // point d metres along the line from its start
  for (let i = 1; i < L.length; i++) {
    const [ax, az] = L[i - 1], [bx, bz] = L[i], s = Math.hypot(bx - ax, bz - az);
    if (d <= s || i === L.length - 1) { const t = d / s; return [ax + (bx - ax) * t, az + (bz - az) * t]; }
    d -= s;
  }
  return L.at(-1);
}
const YD = 0.9144;
// forward tees: each set moves up the line by the difference in card yardage; nudge = sideways metres
function teesOn(line, yards, nudge = {}) {
  const full = lineLen(line), tees = {};
  for (const [id, y] of Object.entries(yards)) {
    const p = along(line, Math.max(0, full - y * YD));
    tees[id] = [+(p[0] + (nudge[id] || 0)).toFixed(1), +p[1].toFixed(1)];
  }
  return tees;
}
// a tee straight-line `yards` from the pin, at sideways position x (for holes measured point to point)
function teeFrom(pin, yards, x) { const d = yards * YD, dx = x - pin[0]; return [x, +(pin[1] + Math.sqrt(Math.max(0, d * d - dx * dx))).toFixed(1)]; }

/* ---------- the holes ---------- */
const L1 = [[0, 0], [-8, -165], [8, -268], [48, -350]];
const L2 = [[0, 0], [0, -120], [3, -250], [2, -375]];
const P3 = [-3, -212];
const L4 = [[0, 0], [0, -174], [-20, -258], [-60, -322]];
const L5 = [[0, 0], [6, -185], [38, -280], [44, -370], [26, -484]];
const P6 = [0, -160];
const L7 = [[-1, -23], [-6, -180], [18, -312]];
const L8 = [[0, 0], [-4, -200], [8, -290], [22, -412]];
const L9 = [[0, 0], [-4, -220], [30, -340], [-6, -462]];

const RAW = [
  {
    name: 'Rimrock', par: 4, heading: 4, bays: true,
    yards: { canyon: 395, mesa: 355, sage: 310, lizard: 240 },
    blurb: 'A Cape along the rim: the hole bends right around a notch of canyon to a green out on a promontory. Bite off the corner for a short approach over the notch, or play safe left and come in longer. The fairway steps down a low ledge toward the edge, a house-sized boulder sits off the left of the landing area, and a miss right drops forty metres to the canyon floor.',
    line: L1, pin: [52, -352],
    tees: { ...teesOn(L1, { canyon: 395, mesa: 355, sage: 310, lizard: 240 }, { mesa: -1, sage: -2 }), lizard: [14, -151] },
    tips: { tee: [-9.3, 19.6], yards: 419 },
    floor: { y: -40, relief: 2.2 },
    islands: [
      { x: -45, z: -175, rx: 86, rz: 232, p: 3.2, top: 0, depth: 40, kind: 'mesa', seed: 1, relief: 1.1, trees: 70 },
      { x: 60, z: -354, rx: 34, rz: 31, p: 2.6, top: 0, depth: 40, kind: 'mesa', seed: 2, relief: 0.6, trees: 6 },
      { x: 23, z: -346, rx: 12, rz: 28, p: 2.6, top: 0, depth: 40, kind: 'mesa', seed: 6, relief: 0.4, trees: 0 }, // the promontory's neck: joins the green's mesa to the main one, so the safe way round stays on land
      { x: 36, z: -333, rx: 7, rz: 11, p: 2.6, top: 0, depth: 40, kind: 'mesa', seed: 7, relief: 0.4, trees: 0 },  // (and closes the notch's tip, which ran on into the fairway as a crack)
      // more to look at: outcrops on the mesa top to the left, near and far
      { x: -112, z: -128, rx: 16, rz: 26, rot: 0.3, p: 2.6, top: 9, depth: 49, kind: 'rock', seed: 3 },
      { x: -100, z: -292, rx: 13, rz: 15, p: 2.4, top: 16, depth: 56, kind: 'rock', seed: 4 },
      { x: -150, z: -420, rx: 34, rz: 22, rot: -0.4, p: 3, top: 30, depth: 70, kind: 'rock', seed: 5 },
    ],
    fairways: [{ pts: [[-8, -116, 10, 9], [-8, -150, 18, 12], [-5, -185, 28, 18], [-2, -220, 31, 22], [4, -248, 24, 18], [8, -266, 25, 19], [22, -294, 22, 18]] }, { pts: [[36, -330, 9, 9], [42, -338, 11, 11]] }],
    green: { shape: [], x: 52, z: -352, rx: 14, rz: 12, lobes: [[-1, 0, 10, 16, -35], [6, 5, 7, 6, 0], [6, -4, 6, 5, 0]], join: 4, style: 'plateau', raise: 0.9, falseFront: 0.6, side: -1.2, pins: [[52, -352], [49.9, -358.7], [55.5, -345.7], [59.2, -355]] },
    bunkers: [
      { x: 38.2, z: -361.6, rx: 6, rz: 4.5, style: 'flashed' }, { x: 41.2, z: -346.4, rx: 4.5, rz: 2.6, style: 'pot' },
      { x: 24, z: -236, rx: 15, rz: 6, rot: 0.6, style: 'flashed', toward: [0, 0] }, { x: 30, z: -288, rx: 12, rz: 7, rot: 0.6, style: 'waste' }, { x: -20, z: -290, rx: 11, rz: 6, rot: -0.2, style: 'flashed', toward: [0, 0] },
    ],
    landforms: [
      { type: 'tilt', x: -2, z: -225, length: 90, width: 56, grade: -4 },
      // a low ledge across the landing area: safe left stays up top; the corner side is a level lower
      { type: 'step', x: 0, z: -246, rot: 0.785, length: 8, width: 150, height: 1.8, run: 400 },
      { type: 'swale', x: 43.6, z: -336.1, rot: 0.483 + Math.PI / 2, length: 30, width: 10, height: 0.6 },
    ],
    // a house-sized boulder off the left of the landing area, with rock spilled around its foot
    rocks: [
      { type: 'boulder', x: -50, z: -207, r: 11, h: 15, rot: 0.5, pe: 3.2 },
      // spires down on the canyon floor to the right, their tops just over the rim
      { type: 'hoodoo', x: 96, z: -150, r: 4.2, h: 42 }, { type: 'hoodoo', x: 114, z: -178, r: 5, h: 50 }, { type: 'hoodoo', x: 103, z: -207, r: 3.6, h: 37 },
      { type: 'hoodoo', x: 130, z: -236, r: 4.6, h: 46 }, { type: 'hoodoo', x: 94, z: -262, r: 3.4, h: 33 },
    ],
    rockfalls: [{ x: -45, z: -207, rx: 14, rz: 12, toward: [-56, -208], height: 2.6, n: 26, size: [0.4, 2] }],
    targets: [{ name: 'Safe left', x: -8, z: -222 }, { name: 'Bite the corner', x: 12, z: -270, bold: true }, { name: 'Green', pin: true }],
    drops: [],
    props: [{ type: 'windmill', x: 16, z: 14, rot: 0.4 }],
    glyph: 'spiral',
  },
  {
    name: 'The Chute', par: 4, heading: 82, bays: { seed: 2 },
    yards: { canyon: 410, mesa: 370, sage: 320, lizard: 260 },
    blurb: 'Out through a slot in the rim, 27 m between rock, and down a sandstone ramp into a box canyon that opens up at the fork. A grove of cottonwoods splits the landing area: left of it, a wide plateau a few metres up with rock spilling down its face; right, the lower fairway, 60 to 70 m wide, with a speed slot. A dry wash crosses short of the green where the canyon walls are cut back. The green falls from a rockfall on the left toward a pot bunker on the right.',
    line: L2, pin: [1, -374],
    tees: { ...teesOn(L2, { canyon: 410, mesa: 370, sage: 320 }), lizard: [46, -146] },
    tips: { tee: [-1.3, 27.3], yards: 440 },
    floor: { y: -32, relief: 1.4, washes: [{ pts: [[-170, -358], [-110, -345], [-60, -330], [-20, -326], [20, -322], [70, -315], [120, -312], [170, -318]], w: 10 }] },
    floorPlay: true, // the box canyon floor is where the hole ends
    islands: [
      { x: 0, z: 32, rx: 62, rz: 76, p: 3, top: 0, depth: 32, kind: 'mesa', seed: 21, trees: 16 },
      { x: 0, z: -150, rx: 70, rz: 122, p: 3.6, top: 0, depth: 32, kind: 'mesa', seed: 22, relief: 0.5, slope: { from: [0, -42, 0], to: [0, -236, -32] }, trees: 0 },
      // the canyon walls: narrow by the tee, cut well back around the fork, open where the wash crosses
      { x: -88, z: -43, rx: 56, rz: 52, p: 5, top: 14, depth: 46, kind: 'rock', seed: 24, trees: 6 },
      { x: -138, z: -198, rx: 56, rz: 103, p: 5, top: 14, depth: 46, kind: 'rock', seed: 241, trees: 6 },
      { x: -84, z: -430, rx: 42, rz: 47, p: 4, top: 12, depth: 44, kind: 'rock', seed: 26 },
      { x: 88, z: -36, rx: 56, rz: 44, p: 5, top: 16, depth: 48, kind: 'rock', seed: 25, trees: 6 },
      { x: 122, z: -186, rx: 56, rz: 106, p: 5, top: 16, depth: 48, kind: 'rock', seed: 251, trees: 6 },
      { x: 74, z: -400, rx: 42, rz: 54, p: 4, top: 10, depth: 42, kind: 'rock', seed: 27 },
      { x: 0, z: -442, rx: 84, rz: 44, p: 2.6, top: 13, depth: 45, kind: 'rock', seed: 28 },
      // the chute: rock either side of a 27 m slot in the rim, 25-65 m out, that the drive leaves through (2 m left of the line, so the plateau's line clears it too)
      { x: -36, z: -45, rx: 20.5, rz: 20, p: 4, top: 9, depth: 41, kind: 'rock', seed: 242, trees: 0 },
      { x: 32, z: -45, rx: 20.5, rz: 20, p: 4, top: 9, depth: 41, kind: 'rock', seed: 252, trees: 0 },
      // the upper plateau, left of the grove: rises out of the ramp and stays about 4 m above the lower fairway
      { x: -48, z: -195, rx: 31, rz: 100, p: 3.2, top: -29, depth: 10, kind: 'mesa', seed: 29, relief: 0.4, slope: { from: [-48, -110, -7.5], to: [-48, -236, -29] }, trees: 0 },
      // the forward tee's low plateau on the right, where the canyon widens
      { x: 46, z: -146, rx: 14, rz: 24, p: 3, top: -14, depth: 12, kind: 'mesa', seed: 30, relief: 0.2, slope: { from: [46, -122, -11.5], to: [46, -170, -18] }, trees: 0 },
    ],
    fairways: [
      { pts: [[0, -112, 12, 12], [2, -160, 16, 24], [6, -205, 16, 40], [10, -250, 17, 46], [8, -292, 22, 46], [4, -318, 14, 16]] }, // lower: opens to 60-70 m where drives land (80 m with the plateau's)
      { pts: [[-30, -122, 8, 8], [-42, -160, 14, 14], [-48, -210, 18, 16], [-46, -255, 16, 14], [-38, -288, 10, 9]] },             // upper plateau
      { pts: [[1, -338, 10, 10], [1, -352, 11, 11]] },                                                                         // between the wash and the green
    ],
    green: { shape: [], x: 1, z: -374, rx: 14, rz: 13, lobes: [[0, -3, 13, 11, 20], [3, 8, 8, 10, 30], [-7, 6, 6, 6, 0]], join: 3, style: 'punchbowl', tilt: 0.6, side: -2.1, dish: 0.05, raise: -1.2, apron: 11, runoff: true, pins: [[1, -374], [-6, -369], [7, -379], [-4, -381]] },
    bunkers: [{ x: -16, z: -360, rx: 5, rz: 4, style: 'grass' }, { x: 17, z: -381, rx: 4.5, rz: 3.5, style: 'pot' }, { x: -64, z: -246, rx: 12, rz: 6, rot: 0.15, style: 'flashed' }],
    landforms: [
      { type: 'step', x: 12, z: -226, length: 22, width: 24, height: 2.5, run: 12 }, // the speed slot, right side only
    ],
    groves: [{ x: -15, z: -231, rx: 5, rz: 24, n: 8, type: 'cotton', s: [1.2, 1.7], seed: 5 }],
    rockfalls: [
      { x: -14, z: -165, rx: 30, rz: 4.5, toward: [-28, -165], height: 2.6, n: 22, size: [0.35, 1.3] }, // spilled down the plateau's face
      { x: -14, z: -277, rx: 16, rz: 4.5, toward: [-28, -277], height: 2.6, n: 14, size: [0.35, 1.3] },
      { x: -28, z: -392, rx: 15, rz: 14, toward: [-44, -404], height: 30, n: 70, size: [0.3, 3.2] },     // the rockfall behind the green
    ],
    targets: [{ name: 'Lower right', x: 12, z: -262 }, { name: 'Upper plateau', x: -46, z: -232 }, { name: 'Green', pin: true }],
    drops: [],
    props: [{ type: 'swallows', x: 0, z: -390 }, { type: 'dwellings', x: 50, z: -192, y: -6, rot: -Math.PI / 2, w: 30, h: 12 }],
    glyph: 'snake',
  },
  {
    name: 'Kestrel', par: 3, heading: 192, bays: true,
    yards: { canyon: 265, mesa: 190, sage: 160, lizard: 120 },
    blurb: 'The big drop, to a big Redan angled away from you, with wide short-grass runoffs around it. The wash snakes in to the front left of the green and plays like a greenside bunker; a big bunker sits back right. Short of the wash is a fairway to bail out to. Every tee sits right at the lip of its ledge, so you see the whole shot below you. On the mesa behind, a great arch.',
    pin: P3,
    tees: { canyon: teeFrom(P3, 265, 0), mesa: teeFrom(P3, 190, -16), sage: teeFrom(P3, 160, 15), lizard: teeFrom(P3, 120, -11) },
    tips: { tee: [10.2, 50.3], yards: 287 },
    // short pads at the very front of each ledge, so the drop and the green are in view from the ball
    teePads: { canyon: { l: 7 }, mesa: { l: 7 }, sage: { l: 7 }, lizard: { l: 7 } },
    floor: { y: -70, relief: 2.6, washes: [{ pts: [[-140, -158], [-80, -166], [-42, -176], [-22, -186], [-2, -190], [22, -184], [60, -178], [150, -168]], w: 13 }] },
    islands: [
      { x: 0, z: 37.8, rx: 8, rz: 9, p: 2.2, top: 0, depth: 70, kind: 'tee', seed: 31, lip: 0.2, rail: true }, // back 40 yd: a long-iron Redan, apart from Trestle's mid iron
      { x: -16, z: -31.8, rx: 8, rz: 8.5, p: 2.2, top: -15, depth: 55, kind: 'tee', seed: 32, lip: 0.2 },
      { x: 15, z: -59.8, rx: 8, rz: 8.5, p: 2.2, top: -35, depth: 35, kind: 'tee', seed: 33, lip: 0.2 },
      { x: -11, z: -95.1, rx: 9, rz: 9, p: 2.2, top: -50, depth: 20, kind: 'tee', seed: 34, lip: 0.2 },
      { x: 0, z: -330, rx: 180, rz: 66, p: 2.6, top: 12, depth: 82, kind: 'rock', seed: 36 },
      { x: -175, z: -120, rx: 80, rz: 180, p: 2.6, top: 6, depth: 76, kind: 'rock', seed: 37 },
      { x: 180, z: -120, rx: 80, rz: 180, p: 2.6, top: 8, depth: 78, kind: 'rock', seed: 38 },
    ],
    // a fairway to bail out to, widening from the forward ledge to the wash
    fairways: [{ pts: [[18, -104, 3, 3], [10, -126, 14, 22], [0, -148, 30, 40], [-3, -158, 34, 44]] }],
    green: { shape: [], x: -3, z: -212, rx: 16, rz: 25, rot: -0.85, lobes: [[-1, -9, 13, 15, 8], [1, 9, 12, 15, -8], [11, 4, 8, 9, 0]], join: 6, style: 'redan', raise: 0.3, apron: 16, runoff: true, pins: [[-3, -212], [7, -204], [-10, -221], [3, -225]] },
    bunkers: [{ x: 30, z: -238, rx: 12, rz: 8, rot: -0.6, style: 'flashed' }],
    targets: [{ name: 'Green', pin: true }, { name: 'Bail out short', x: 4, z: -140 }],
    drops: [],
    rocks: [{ type: 'arch', x: 70, z: -310, rot: 0, w: 150, h: 68, t: 22, d: 26, crown: 0.6, flare: 16 }],
    props: [{ type: 'kestrels', x: 0, z: -110, y: -35 }, { type: 'boulders', x: 2, z: -262, w: 120, d: 14, n: 26 }, { type: 'dwellings', x: -75, z: -128, y: -44, rot: Math.PI / 2, w: 38, h: 15 }],
    glyph: 'bird',
  },
  {
    name: "Needle's Eye", par: 4, heading: 250, bays: true,
    yards: { canyon: 370, mesa: 335, sage: 290, lizard: 235 },
    blurb: 'Through a long arch slung diagonally across the fairway about 170 yards out, then the fairway turns left around a bunker group and climbs 8 m to a two-tier green up on a bench of the mesa, with short grass falling away round it. From the right side you can see the back tier and attack it; from the left you can\'t.',
    line: L4, pin: [-57.2, -322.9],
    tees: { ...teesOn(L4, { canyon: 370, mesa: 335, sage: 290 }), lizard: [53, -156] },
    tips: { tee: [0.5, 27.4], yards: 400 },
    floor: { y: -35, relief: 2 },
    islands: [
      { x: 0, z: 22, rx: 56, rz: 70, p: 3, top: 0, depth: 35, kind: 'mesa', seed: 41, trees: 12 },
      { x: -10, z: -232, rx: 92, rz: 206, p: 3, top: 4, depth: 39, kind: 'mesa', seed: 42, slope: { from: [0, -40, 0], to: [0, -150, 4] }, trees: 50 },
    ],
    fairways: [{ pts: [[0, -108, 10, 10], [0, -174, 14, 14], [-4, -212, 25, 33], [-16, -248, 21, 30], [-32, -280, 19, 22], [-46, -303, 11, 11]] }],
    green: { shape: [], x: -62, z: -327, rx: 16, rz: 13, lobes: [[0, 1, 9, 18, -32], [7, 5, 6, 6, 0], [-6, -5, 6, 6, 0]], join: 4, style: 'tiered', tiers: [{ b: 1, step: 0.6 }], apron: 10, runoff: true, pins: [[-57.2, -322.9], [-69.1, -330.9], [-58.6, -334.9], [-65.4, -319.1]] },
    bunkers: [
      { x: -38, z: -246, rx: 13, rz: 7, rot: 0.6, style: 'flashed', toward: [0, -180] },
      { x: -74, z: -319.7, rx: 5, rz: 6, style: 'grass' }, { x: -49.6, z: -324, rx: 4, rz: 3, style: 'pot' }, { x: 22, z: -228, rx: 14, rz: 6, rot: -0.35, style: 'flashed', toward: [0, -100] },
    ],
    landforms: [
      { type: 'ridge', x: 12, z: -236, rot: -0.3, length: 50, width: 16, height: 1.4 },
      { type: 'tilt', x: 0, z: -235, length: 90, width: 90, grade: 3 },   // the landing area leans left, away from the arch's right foot
      { type: 'swale', x: -52.6, z: -311.6, rot: -0.547 + Math.PI / 2, length: 34, width: 10, height: 0.7 },
      // the bench: the last 50 m climb 8 m up onto a higher level of the mesa, wall to wall
      { type: 'step', x: -36, z: -284, from: [-20, -258], length: 54, width: 190, height: -8, run: 400 },
    ],
    rocks: [
      // one long arch slung diagonally across the fairway, about 130 m foot to foot: the right foot 120 yd out
      // on the right, the left foot 220 yd out on the left. Thick buttressed legs, a thin span 34 m over the fairway
      { type: 'arch', x: -1, z: -155, rot: 0.83, y: 1.8, w: 100, h: 36, t: 14, d: 20, crown: 0.55, flare: 12, fh: 22 },
    ],
    rockfalls: [ // rubble heaped against each foot
      { x: 50, z: -99, rx: 14, rz: 10, toward: [41, -109], height: 6, n: 22, size: [0.4, 2.4] },
      { x: -52, z: -211, rx: 14, rz: 10, toward: [-43, -201], height: 6, n: 22, size: [0.4, 2.4] },
      { x: 30, z: -122, rx: 8, rz: 6, toward: [41, -109], height: 3, n: 10, size: [0.4, 1.6] },
    ],
    targets: [{ name: 'Left side', x: -4, z: -218 }, { name: 'Right side', x: 2, z: -246 }, { name: 'Green', pin: true }],
    drops: [],
    props: [],
    glyph: 'sun',
  },
  {
    name: 'Switchback', par: 5, heading: 348, bays: true,
    yards: { canyon: 495, mesa: 460, sage: 425, lizard: 360 },
    blurb: 'A double dogleg up the foot of a long plateau wall, like the old road it is named for: the hole climbs about 12 m in two ramps at the bends, the fairway tilting toward the cliff. A band of desert waste crosses the second-shot zone: carry it or lay up. The crowned green sits in an alcove in the rock.',
    line: L5, pin: [26, -485],
    tees: { ...teesOn(L5, { canyon: 495, mesa: 460 }), sage: [20.3, -101.7], lizard: [33, -172] },
    tips: { tee: [0.2, -3.2], yards: 535 }, // the old back tee
    floor: { y: 0, relief: 1.6, washes: [{ pts: [[46, 60], [42, -110], [62, -215], [84, -300], [92, -385], [80, -445], [96, -540]], w: 18 }] },
    islands: [
      { x: -82, z: -40, rx: 56, rz: 130, p: 3.4, top: 55, depth: 55, kind: 'rock', seed: 51 },
      { x: -70, z: -238, rx: 62, rz: 92, p: 3, top: 58, depth: 58, kind: 'rock', seed: 52 },
      { x: -42, z: -372, rx: 56, rz: 72, p: 3, top: 54, depth: 54, kind: 'rock', seed: 53 },
      { x: -46, z: -478, rx: 46, rz: 62, p: 2.8, top: 56, depth: 56, kind: 'rock', seed: 54 },
      { x: 22, z: -562, rx: 92, rz: 56, p: 2.8, top: 57, depth: 57, kind: 'rock', seed: 55 },
      { x: 92, z: -505, rx: 36, rz: 42, p: 2.6, top: 40, depth: 40, kind: 'rock', seed: 56 },
    ],
    fairways: [{ pts: [[1, -112, 11, 11], [5, -165, 18, 14], [18, -232, 25, 25], [34, -282, 22, 20], [38, -308, 19, 17]] }, { pts: [[43, -344, 21, 19], [44, -375, 23, 18], [38, -420, 13, 11], [33, -452, 11, 11]] }],
    green: { shape: [], x: 26, z: -485, rx: 15, rz: 13, lobes: [[0, 0, 8, 19, -45], [-4, -5, 7.5, 7.5, 0]], join: 4, style: 'crowned', crown: 0.15, pins: [[26, -485], [20, -489], [32, -481], [24, -479]] },
    bunkers: [
      { x: 40, z: -330, rx: 28, rz: 6, rot: 0.1, style: 'waste' },
      { x: 43, z: -476, rx: 5, rz: 4, style: 'flashed' }, { x: 12, z: -495, rx: 4, rz: 3.5, style: 'pot' }, { x: 12, z: -292, rx: 13, rz: 6, rot: 0.4, style: 'flashed', toward: [5, -170] }, { x: 54, z: -428, rx: 12, rz: 6, rot: -0.2, style: 'flashed', toward: [26, -485] },
    ],
    landforms: [
      { type: 'tilt', x: 10, z: -215, length: 80, width: 70, grade: 5.5 },
      // the switchbacks: two ramps of 6 m at the bends, wall to wall
      { type: 'step', x: 12, z: -205, from: [4, -160], length: 56, width: 250, height: -6, run: 900 },
      { type: 'step', x: 42, z: -398, from: [44, -350], length: 56, width: 250, height: -6, run: 900 },
      { type: 'mound', x: 58, z: -262, length: 26, width: 18, height: 1.8 },
      { type: 'ridge', x: 44, z: -405, rot: 0.2, length: 40, width: 12, height: 0.9 },
    ],
    targets: [{ name: 'Fairway', x: 24, z: -252 }, { name: 'Lay up', x: 40, z: -302 }, { name: 'Over the waste', x: 44, z: -382, bold: true }, { name: 'Green', pin: true }],
    drops: [],
    props: [{ type: 'mine', x: 0, z: -236, rot: Math.PI / 2 }],
    glyph: 'hand',
  },
  {
    name: 'Trestle', par: 3, heading: 96, bays: { talus: 0 },
    yards: { canyon: 175, mesa: 150, sage: 130, lizard: 100 },
    blurb: 'Mesa to mesa over a deep gorge, the one true penalty on the course, to a Biarritz green split by a deep swale. The tees sit in a notch cut 17 m down into the mesa\'s lip, at the green\'s height, so it plays level: the whole carry, with no help from a drop. Front pin: land short of the swale. Back pin: carry it. The old railroad crosses the gorge on a trestle to your right.',
    pin: P6,
    tees: { canyon: [0, 0], mesa: teeFrom(P6, 150, 3), sage: teeFrom(P6, 130, -6), lizard: [-84.5, -125] },
    tips: { tee: [0, 13.7], yards: 190 },
    // tiered: the tee mesa is 5 m up, the back pad a further 1.5 m, the sage pad on its own lower ledge
    teePads: { canyon: { h: 0.6 }, mesa: { h: 0.3 } },
    floor: { y: -140, relief: 4, solid: false },
    islands: [
      { x: 0, z: 40, rx: 62, rz: 86, p: 3.2, top: 5, depth: 145, kind: 'mesa', seed: 61, trees: 14 },
      { x: -25, z: -38, rx: 18, rz: 22, p: 2.6, top: 3.5, depth: 143.5, kind: 'mesa', seed: 62, relief: 0.4 },
      { x: -20, z: -176, rx: 102, rz: 72, p: 3, top: -12, depth: 128, kind: 'mesa', seed: 63, trees: 26 },
    ],
    // the notch: the tees cut 17 m down into the mesa's lip, to the green's height, so the shot is level across the gorge
    landforms: [{ type: 'step', x: 0, z: 30, from: [0, 60], length: 12, width: 52, height: 17, run: 76 },
      // the notch's walls aren't one straight cut: buttresses stand out of them and bays run back into the rim (all 13 m or more off the tees' lines)
      { type: 'mound', x: -20, z: -6, width: 14, length: 16, height: 8 }, { type: 'bowl', x: -27, z: -22, width: 16, length: 14, height: 6 },
      { type: 'mound', x: -20.5, z: -33, width: 11, length: 11, height: 5 }, { type: 'bowl', x: -26, z: 12, width: 14, length: 14, height: 5 },
      { type: 'bowl', x: 27, z: -4, width: 16, length: 16, height: 6 }, { type: 'mound', x: 20, z: -19, width: 13, length: 14, height: 9 },
      { type: 'bowl', x: 26, z: -31, width: 12, length: 10, height: 4 }, { type: 'mound', x: 20.5, z: 10, width: 12, length: 14, height: 6 }],
    fairways: [{ pts: [[-2, -112, 10], [-1, -136, 14]] }],
    green: { shape: [], x: 0, z: -170, rx: 13, rz: 22, rot: 0, lobes: [[1, -11, 13, 12, 0], [0, 11, 12, 12, 0]], join: 9, style: 'biarritz', apron: 11, runoff: true, pins: [P6, [-3, -180], [5, -155], [4, -186]] },
    bunkers: [{ x: -18, z: -170, rx: 3, rz: 14, style: 'flashed', toward: [0, -170] }, { x: 17, z: -166, rx: 3, rz: 12, style: 'flashed', toward: [0, -170] }],
    targets: [{ name: 'Green', pin: true }],
    drops: [[0, -120], [-28, -116]],
    props: [{ type: 'trestle', x: 52, z0: 260, z1: -520, y: 6.2 }],
    glyph: 'train',
  },
  {
    name: 'Hoodoos', par: 4, heading: 10, bays: true,
    yards: { canyon: 320, mesa: 295, sage: 260, lizard: 205 },
    blurb: 'A drivable par four with nothing in between: a table rock the size of a house blocks the straight line, with a few small spires to its right. Go for the receiving fairway in front of the green, around or over the rock, or lay up on the raised fairway plateau to the left, with a huge bunker below its left edge. Miss either and you are in the native desert. The two forward tees sit on a ramp that climbs from the mesa top to the plateau, so it is easy to reach, and the plateau tilts gently toward the hole.',
    line: L7, pin: [18, -312], corridor: 0, // no rough down the middle: miss the targets and you are in the native
    tees: { ...teesOn(L7, { canyon: 320, mesa: 295 }), sage: [-33, -80], lizard: [-31, -128] },
    tips: { tee: [5.8, 3.6], yards: 350 },
    floor: { y: -25, relief: 1.8 },
    islands: [
      { x: -12, z: -165, rx: 104, rz: 232, p: 3, top: 0, depth: 25, kind: 'mesa', seed: 71, trees: 40 },
      // the forward tees' ramp: climbs from the mesa top up to the fairway plateau, so the plateau is easy to reach
      { x: -34, z: -94, rx: 13, rz: 58, p: 4, top: 0, depth: 31, kind: 'mesa', seed: 72, relief: 0.2, trees: 0, slope: { from: [-34, -30, -1.6], to: [-34, -138, 5.8] } }, // its end runs on under the plateau // starts under the mesa top and rises out of it
      // the raised fairway plateau: rock faces all round, its top tilting gently (2.5%) toward the hole on its right
      { x: -50, z: -212, rx: 26, rz: 77, p: 3.2, top: 5.5, depth: 31, kind: 'mesa', seed: 73, relief: 0.4, trees: 0, slope: { from: [-76, -212, 6.9], to: [-24, -212, 5.6] } },
    ],
    fairways: [
      { pts: [[-46, -152, 10, 10], [-50, -178, 22, 21], [-52, -225, 23, 22], [-48, -265, 18, 18], [-42, -282, 9, 9]] }, // the plateau
      { pts: [[22, -250, 16, 16], [26, -270, 23, 22], [26, -290, 18, 18]] },                                             // receiving fairway
    ],
    green: { shape: [], x: 23, z: -320, rx: 20, rz: 14, rot: 0.15, lobes: [[-9, -4, 11, 11, 20], [9, 3, 11, 10, -20]], join: 6, style: 'tiered', tiers: [{ b: 0, step: 0.6, axis: 'u' }], side: 1, apron: 10, runoff: true, pins: [[18, -312], [30, -318], [12, -324], [34, -327]] },
    bunkers: [
      { x: -92, z: -180, rx: 16, rz: 120, style: 'flashed', toward: [-50, -200] }, // the huge fairway bunker below the plateau's left edge
      { x: -29, z: -300, rx: 12, rz: 24, style: 'flashed', toward: [23, -320] },   // front left of the green
    ],
    rocks: [
      // the blocker: a table rock, a broad block on a short column, and a few small spires to its right. It stands left of
      // the go-for-it line (moved 8 m left 11 November, so a drive at the receiving fairway clears its cap's right edge)
      { type: 'hoodoo', x: -10, z: -205, r: 8, h: 17, cap: 9 },
      { type: 'boulder', x: -10, z: -205, r: 21, h: 13, pe: 4, rot: 0.3, y: 15 },
      { type: 'hoodoo', x: 34, z: -201, r: 2, h: 10 }, { type: 'hoodoo', x: 34, z: -224, r: 2.2, h: 13 }, { type: 'hoodoo', x: 55, z: -214, r: 1.8, h: 8 },
    ],
    targets: [{ name: 'Upper plateau', x: -50, z: -215 }, { name: 'Go for it', x: 24, z: -268, bold: true }, { name: 'Green', pin: true }],
    drops: [],
    props: [{ type: 'balanced', x: 66, z: -352 }],
    glyph: 'spirals',
  },
  {
    name: 'Dry Wash', par: 4, heading: 168, bays: true,
    yards: { canyon: 475, mesa: 420, sage: 370, lizard: 225 },
    blurb: 'Off a ledge 12 m up the canyon wall, beside a waterfall that pours off the left wall and becomes a burn on the canyon floor below. It swings right across the front of the landing area, back left across the second shot, then cuts across the front of the green and into the right wall. The green is an Eden, back to front, with a bunker right.',
    line: L8, pin: [22, -412],
    tees: { canyon: [0.5, 20], ...teesOn(L8, { mesa: 420, sage: 370 }), lizard: [-45, -226] },
    teePads: { canyon: { h: 2.5 } }, // built up 2 m on the ledge so the camera sees over its lip to the landing area
    tips: { tee: [1, 40], yards: 497, pad: { h: 3.5 } },
    floor: { y: 0, relief: 1.5 },
    // the river: from the foot of the falls, right across the landing area, back left, then along the wall and out
    rivers: [{ pts: [[-58, -108], [-38, -111], [-15, -120], [8, -133], [30, -148], [47, -166], [52, -188], [46, -210], [34, -232], [20, -252], [8, -270], [-8, -286], [-26, -300], [-42, -314], [-50, -332], [-46, -350], [-28, -363], [0, -373], [28, -381], [56, -388], [84, -393]], w: 7 }],
    islands: [
      { x: -134, z: -200, rx: 72, rz: 270, p: 3, top: 48, depth: 48, kind: 'rock', seed: 81 },
      { x: 136, z: -210, rx: 72, rz: 320, p: 3, top: 52, depth: 52, kind: 'rock', seed: 82 },
      { x: 45, z: -560, rx: 85, rz: 60, p: 2.6, top: 50, depth: 50, kind: 'rock', seed: 83 },
      // the tee ledge: a shelf of the left wall 12 m above the floor, under the back two tees
      { x: -16, z: -8, rx: 48, rz: 58, p: 3, top: 12, depth: 12, kind: 'mesa', seed: 84, relief: 0.4, trees: 4 },
    ],
    rockfalls: [{ x: -14, z: -70, rx: 44, rz: 5, toward: [-14, -58], height: 3.5, n: 30, size: [0.4, 2.2] }], // rock fallen from the ledge's face
    fairways: [{ pts: [[-3, -150, 15, 13], [-5, -185, 27, 23], [-2, -228, 27, 22], [0, -250, 15, 9]] }, { pts: [[4, -305, 15, 14], [9, -338, 22, 20], [13, -358, 14, 12]] }],
    green: { x: 22, z: -412, rx: 16, rz: 14, lobes: [[1, 0, 9, 18, 35], [-7, 6, 7, 6, 0], [7, -6, 6, 5, 0]], join: 2.5, style: 'tilt', tilt: 2, shape: [{ bowl: [-6, 6], r: 9, h: 0.3 }], apron: 12, runoff: true, pins: [[22, -412], [16, -418], [28, -406], [25, -420]] },
    bunkers: [{ x: 44, z: -410, rx: 9, rz: 8, rot: 0.5, style: 'flashed', toward: [22, -412] }],
    landforms: [{ type: 'ridge', x: -5, z: -205, length: 50, width: 12, height: 1.1 }, { type: 'tilt', x: -5, z: -220, length: 90, width: 90, grade: -3 }],
    targets: [{ name: 'Fairway', x: -5, z: -215 }, { name: 'Lay up', x: 8, z: -335 }, { name: 'Green', pin: true }],
    drops: [],
    props: [
      { type: 'waterfall', x: -62, z: -108, rot: Math.PI / 2, w: 22, back: 80 },
      { type: 'fossil', x: -63, z: -236, rot: Math.PI / 2 }, { type: 'cottonwoods' },
      { type: 'dwellings', x: 55, z: -262, y: 20, rot: -Math.PI / 2, w: 26, h: 11 },
    ],
    glyph: 'lizard',
  },
  {
    name: 'The Climb', par: 5, heading: 262, bays: true,
    yards: { canyon: 598, mesa: 515, sage: 400, lizard: 325 },
    blurb: 'The walk home: three tiers stepping back up to the top, each shot up a level: two steps of 14 m with level ground between. The fairway climbs each step up a steep bank in a gully eroded into the tier\'s wall. The last rise hides the green, so the third is blind, and the plateau green has a false front: come up short and it rolls back down the gully. The junior tee sits on its own ledge just below the middle tier. The clubhouse and a window arch wait on the summit.',
    line: L9, pin: [-6, -468],
    tees: { canyon: [1.4, 75], ...teesOn(L9, { mesa: 515 }), sage: [-25.9, -105.8], lizard: [-36, -188] },
    tips: { tee: [1.9, 101], yards: 627 },
    floor: { y: 0, relief: 1.5 },
    islands: [
      // the middle tier, 14 m up; its front wall is cut by an eroded gully the fairway climbs
      { x: 0, z: -377, rx: 84, rz: 81, p: 3.2, top: 14, depth: 14, kind: 'mesa', seed: 91, trees: 24 }, // runs on under the top tier: no slot between them
      { x: -50.5, z: -265, rx: 30, rz: 56, rot: 0.224, p: 3.6, top: 14, depth: 14, kind: 'mesa', seed: 911, trees: 6 },  // the wall left of the gully
      { x: 66.5, z: -239, rx: 30, rz: 56, rot: 0.224, p: 3.6, top: 14, depth: 14, kind: 'mesa', seed: 912, trees: 6 },   // and right of it
      { x: 8, z: -251, rx: 36, rz: 61, rot: 0.224, p: 3, top: 0, depth: 14, kind: 'mesa', seed: 92, relief: 0.4, slope: { from: [-1.8, -226, 0], to: [3.1, -246, 14] }, trees: 0 }, // the first step, 14 m in 20 m; tucked under the walls each side and the tier above (no slots to the floor)
      // fillers where three pieces meet and their rounded corners left a hole to the floor
      { x: 53, z: -292, rx: 12, rz: 10, p: 2.6, top: 14, depth: 14, kind: 'mesa', seed: 914, relief: 0.2, trees: 0 },
      { x: -38, z: -451, rx: 9, rz: 5, p: 2.6, top: 14, depth: 14, kind: 'mesa', seed: 915, relief: 0.2, trees: 0 },
      // the junior tee's ledge, a metre below the middle tier
      { x: -37, z: -191, rx: 13, rz: 12, p: 3, top: 13, depth: 13, kind: 'mesa', seed: 913, relief: 0.2, trees: 0 },
      // the top tier, 28 m up, and its gully: from the middle tier straight up to the green's false front
      { x: -8, z: -506, rx: 78, rz: 54, p: 3, top: 28, depth: 28, kind: 'mesa', seed: 93, trees: 18 },
      { x: -48, z: -400, rx: 28, rz: 44, rot: -0.287, p: 3.6, top: 28, depth: 14, kind: 'mesa', seed: 931, trees: 4 },
      { x: 63, z: -432, rx: 28, rz: 44, rot: -0.287, p: 3.6, top: 28, depth: 14, kind: 'mesa', seed: 932, trees: 4 },
      { x: 7.5, z: -416, rx: 35, rz: 48, rot: -0.287, p: 3, top: 14, depth: 14, kind: 'mesa', seed: 94, relief: 0.4, slope: { from: [16.4, -386, 14], to: [11, -405, 28] }, trees: 0 }, // the second step, 14 m in 20 m
      { x: 150, z: -260, rx: 60, rz: 230, p: 3, top: 44, depth: 44, kind: 'rock', seed: 95 },
      { x: -150, z: -240, rx: 60, rz: 230, p: 3, top: 40, depth: 40, kind: 'rock', seed: 96 },
    ],
    fairways: [{ pts: [[-1, -108, 14, 14], [-4, -160, 24, 24], [-3, -198, 25, 25]] }, { pts: [[-2, -210, 27, 27], [-1.5, -223, 26, 26]] }, { pts: [[4, -252, 23, 27], [15, -290, 19, 19]] }, { pts: [[20, -304, 22, 22], [28, -336, 20, 20], [20, -366, 16, 16], [17, -382, 14, 14]] }, { pts: [[10, -410, 16, 16], [0, -448, 13, 13]] }],
    green: { shape: [], x: -6, z: -468, rx: 15, rz: 12, lobes: [[0, -5, 15, 7.5, 0], [2, 6, 7, 13, 35]], join: 5, style: 'plateau', raise: 1.2, falseFront: 0.6, pins: [[-6, -468], [-13, -461], [-2, -463], [-4, -477]] },
    bunkers: [
      { x: -24, z: -462, rx: 5, rz: 4, style: 'flashed' }, { x: 10, z: -476, rx: 4, rz: 3.5, style: 'pot' },
      { x: 24, z: -182, rx: 13, rz: 6, rot: 0.1, style: 'grass', toward: [0, -100] }, { x: 29, z: -420, rx: 12, rz: 7, rot: 0.3, style: 'grass', toward: [24, -330] }, { x: -1, z: -330, rx: 13, rz: 6, rot: -0.3, style: 'flashed', toward: [6, -262] },
    ],
    landforms: [{ type: 'tilt', x: 22, z: -316, length: 70, width: 50, grade: -3 }],
    rockfalls: [ // rock fallen from the gully walls
      { x: -21, z: -257, rx: 44, rz: 5, toward: [-31, -255], height: 3, n: 24, size: [0.4, 1.8] },
      { x: 36, z: -244, rx: 44, rz: 5, toward: [46, -246], height: 3, n: 24, size: [0.4, 1.8] },
      { x: -17, z: -408, rx: 34, rz: 5, toward: [-27, -405], height: 3, n: 18, size: [0.4, 1.8] },
      { x: 32, z: -424, rx: 34, rz: 5, toward: [42, -427], height: 3, n: 18, size: [0.4, 1.8] },
    ],
    targets: [{ name: 'Lower fairway', x: -3, z: -170 }, { name: 'Middle tier', x: 24, z: -316 }, { name: 'Green', pin: true }],
    drops: [],
    props: [{ type: 'clubhouse', x: 32, z: -512, rot: -0.3 }, { type: 'observatory', x: -46, z: -506 }, { type: 'windowArch', x: -15, z: -610, w: 48, h: 72, t: 14, d: 16 }],
    glyph: 'stars',
  },
];
// walls with bays and buttresses in their true outline, and talus at their feet (mesa-bays.js), on the holes marked `bays`
export const HOLES = RAW.map(h => (h.bays ? withBays(h) : h));
