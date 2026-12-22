// Trouble Shooters, scene 2: Wildfire (pure data). Approved as a grey-box on 12 December 2026
// (claude/status-team-triage-wildfire.md; the picks in claude/trouble-shooters-picks-2026-12-12.md).
// You hit from a helipad on a ridge; a town lies in the canyon bottom with twelve sectors round it. Fire spreads
// uphill and downwind, and if it reaches the town the run is over. Land on the far bullseye to call in the tanker.

import { sm, gauss, shelf, padded, landOf } from './ground.js';

export const ID = 'wildfire';
export const NAME = 'Wildfire';
export const BLURB = 'Fire is breaking out round a canyon town. Your ball is the water: land it in a burning sector before the fire reaches the town.';
export const WORDS = {
  thing: 'fire', things: 'fires', spot: 'sector', goal: 'the town', goalLong: 'the town',
  spawn: 'Fire at', clear: 'OUT!', heart: 'DOUSED!', direct: 'DOUSED!', knock: 'Knocked down', cutoff: 'SOAKED!',
  heading: 'spreading to', over: 'THE FIRE REACHED THE TOWN', overSub: 'The town is alight',
  alarm: 'THE TOWN!', alarmSub: 'Fire is spreading toward the town',
  rules: [
    'Fires break out in the sectors round the town and <b>spread</b>, uphill and downwind first. If fire reaches <b>the town</b>, the run is over.',
    'Land a ball <b>in a burning sector</b> to knock the fire down a stage. Land it <b>in the heart</b> of the sector and it is out.',
    'A scorched trail shows where a fire is spreading. Land in <b>that sector</b> first to soak it.',
    'The red and white bullseye far out on the right calls in the <b>tanker</b>: small and medium fires go out, the biggest drop to small. It reloads for three minutes.',
  ],
};
export const HEART = 'centre';
export const DIRECT = false;
export const WATER = -25.7;
export const PITCH = -0.03;

const HILLS = [[-49, 94, 22, 13, 12], [50, 98, 20, 13, 11], [-70, 150, 24, 17, 14], [74, 154, 24, 17, 15], [-6, 170, 19, 10, 6.5],
  [-120, 70, 36, 60, 34], [124, 80, 36, 60, 36], [-140, 200, 44, 70, 50], [146, 210, 44, 70, 54], [0, 340, 170, 46, 70], [50, 208, 15, 10, 5]];
const onShelf = shelf(12, 1.2);
export function base(x, d) {
  let y = -24 + 0.03 * Math.max(0, d - 120);                        // the canyon floor
  y += 0.006 * Math.max(0, Math.abs(x) - 20) ** 2 * sm(0, 60, d);   // the canyon walls
  y += 0.0035 * Math.max(0, d - 140) ** 2;                          // the mountain face beyond the town
  y = Math.min(y, 85);
  y += gauss(x, d, 36, 112, 17, 11, -5);                            // the lake
  for (const [cx, cd, rx, rd, a] of HILLS) y += gauss(x, d, cx, cd, rx, rd, a);
  y += 0.6 * Math.sin(x * 0.071 + d * 0.031) + 0.5 * Math.sin(x * 0.043 - d * 0.057 + 1.3) + 0.25 * Math.sin(x * 0.13 + d * 0.11);
  return onShelf(x, d, y);
}

// the sectors: name, x, d, half-width, half-depth, turn, bench (a levelled shelf, its lift) or null (the natural slope)
const RAW = [
  ['Trailhead', -19, 46, 6.5, 5.6, 0.3, 1.0],
  ['Picnic Ground', 17, 55, 7, 6, -0.25, 1.0],
  ["Miner's Spur", -43, 92, 10, 8, 0.35, null],   // 9 m in (and The Ranch 6 m) to fit a projector's view (18 December 2026)
  ['The Orchard', -25, 114, 11, 9, 0.15, null],
  ['The Ranch', 44, 96, 10, 8, -0.3, null],
  ['Mill Road', 25, 140, 12, 9.5, -0.15, null],
  ['Powerline Cut', -62, 146, 12.5, 10, 0.4, null],
  ['The Quarry', 66, 150, 13, 10, -0.4, null],
  ['Church Hill', -6, 168, 14, 10.5, 0, null],
  ['Deer Saddle', -38, 198, 15.5, 11.5, 0.25, null],
  ['High Meadow', 26, 202, 16, 12, -0.2, null],
  ['Summit Trail', -4, 214, 17, 12, 0, null],
];
export const SPOTS = RAW.map(([name, x, d, rx, rd, rot, bench], i) => ({ i, n: i + 1, name, x, d, rx, rd, rot, bench, tilt: 0.05, y: 0 }));
// the air-attack beacon: a 16 m pad at 234 yd (Rhys, 12 December 2026: "the 16 m at 234 for now")
export const BEACON = { name: 'Air-attack beacon', x: 50, d: 208, rx: 8, rd: 8, rot: 0, bench: 0.5, tilt: 0, y: 0, reload: 180 };
const PADS = [...SPOTS.filter(z => z.bench != null), BEACON];
for (const z of PADS) z.y = base(z.x, z.d) + z.bench;
// the shapes above, then the land as modelled for the picture (cliffs, benches, gullies): what is drawn is what a ball meets
export const shapesAt = padded(base, PADS), land = await landOf(ID);
const h = (x, d) => shapesAt(x, d) + land(x, d);
for (const z of SPOTS) z.y = h(z.x, z.d);
export const heightAt = h;
export const groundAt = (x, z) => h(x, -z);

export const LINKS = [[1, 3], [1, 4], [2, 5], [2, 6], [3, 4], [3, 7], [4, 7], [4, 9], [5, 6], [5, 8], [6, 8], [6, 9], [7, 10], [8, 11], [9, 10], [9, 11], [10, 12], [11, 12]].map(([a, b]) => [a - 1, b - 1]);
// what you are protecting: the town, reached from its three edge sectors (Rhys, 12 December 2026)
export const GOAL = { spot: -1, x: 1, d: 129, y: h(1, 129), name: 'The town', from: [3, 5, 8] };
export const ENTRY = null;         // a fire can start in any sector
// which way a fire goes next: uphill first, and downwind (ctx.wind is a unit vector in x, d; the way it blows)
export function rank(from, to, ctx) {
  const A = SPOTS[from], B = to < 0 ? GOAL : SPOTS[to], L = Math.hypot(B.x - A.x, B.d - A.d) || 1;
  return (B.y - A.y) / 12 + 0.7 * (((B.x - A.x) * ctx.wind.x + (B.d - A.d) * ctx.wind.d) / L);
}
