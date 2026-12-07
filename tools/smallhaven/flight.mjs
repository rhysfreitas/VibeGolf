// Smallhaven: what the house's big drops do to the ball, measured in the game's own physics (src/physics.js).
// node tools/smallhaven/flight.mjs          -> tables on stdout
// node tools/smallhaven/flight.mjs --json   -> the same numbers as JSON (for the proposal sheets)
// Every figure is in course units: the ball is a real golf ball, the house is ×60 (1 m real = 60 m of course).
import { simulate, SURFACES } from '../../src/physics.js';

export const SCALE = 60, YD = 0.9144, FT = 0.3048;
// the game's simulated clubs (src/course/main.js CLUBS: TrackMan PGA Tour averages)
export const TOUR = [
  ['DR', 167, 10.9, 2686], ['3W', 158, 9.2, 3655], ['HY', 146, 10.2, 4437], ['5i', 132, 12.1, 5361],
  ['6i', 126, 14.1, 6231], ['7i', 120, 16.3, 7097], ['8i', 115, 18.1, 7998], ['9i', 109, 20.4, 8647],
  ['PW', 102, 24.2, 9304], ['GW', 90, 27.5, 9500], ['SW', 76, 31, 9800],
];
// a mid-handicap amateur: 85% of the tour ball speed, 2° higher, 90% of the spin (driver 142 mph, 13°, about
// TrackMan's amateur average)
export const AM = TOUR.map(([id, s, v, w]) => [id, Math.round(s * 0.85), v + 2, Math.round(w * 0.9)]);
const shotOf = ([, Speed, VLA, TotalSpin]) => ({ Speed, VLA, HLA: 0, TotalSpin, SpinAxis: 0 });

// carry to a level plane `drop` metres below the tee (horizontal distance, yd), the landing angle and the hang time
export function carryTo(club, drop) {
  const r = simulate(shotOf(club), { groundAt: () => -drop, flightOnly: true });
  return { carry: r.carry, descent: r.descent, time: r.flightTime, apexFt: r.apexFt };
}

// the stairs (hole 2) along its line, s in metres from the back tee at real y 27.9: the stair head at s = 54
// (real y 27.0), eight steps of 16.8 m tread and 10.67 m riser (0.28 m and 0.178 m real), the last one landing level,
// the landing from s = 171.6 to 254.4 at −85.3 m (280 ft), the green's middle at s = 222, the wall behind the landing
export const STAIR = { head: 54, tread: 16.8, rise: 280 * FT / 8, steps: 8, wall: 254.4, green: 222 };
export function stairGround(s0) { // s0: where the tee sits (s); returns groundAt(x, z) for a ball hit down −z
  const { head, tread, rise, steps, wall } = STAIR;
  return (x, z) => {
    const s = s0 - z;
    if (s < head) return 0;
    if (s >= wall) return 60; // the wall behind the landing
    return -rise * Math.min(steps, Math.floor((s - head) / tread) + 1);
  };
}
export function stairShot(club, s0, surf = 'fairway', power = 1) {
  const sh = shotOf(club); sh.Speed *= power;
  const r = simulate(sh, { groundAt: stairGround(s0), surfaceAt: () => surf, wallSoak: 0.45, rng: mulberry(7) });
  const end = r.pts.at(-1).p, s = s0 - end[2];
  const land = r.pts.find(p => p.phase === 'bounce');
  return { carryS: land ? s0 - land.p[2] : null, restS: s, restY: end[1], onLanding: end[1] < -84, bounces: r.pts.filter(p => p.phase === 'bounce').length };
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// run-out on a level surface
export function runOut(club, surf) {
  const r = simulate(shotOf(club), { surfaceAt: () => surf, groundAt: () => 0 });
  const b = r.pts.filter(p => p.phase === 'bounce');
  const hop = b.length > 1 ? Math.max(...r.pts.filter(p => p.phase === 'bounce' && p !== b[0]).map(p => p.p[1])) : 0;
  return { carry: r.carry, total: r.totalDown, roll: r.totalDown - r.carry };
}

// candidate surfaces for hard floors (not in physics.js: measured here only)
export const CANDIDATES = {
  floor: { mu: 0.30, eScale: 1.10, tScale: 0.84, crr: 0.07 }, // a real-ish hard floor: lively, runs a long way
};

if (process.argv[1].endsWith('flight.mjs')) {
  const out = {};
  const drops = [0, 150, 180, 280];
  out.carries = {};
  for (const [who, set] of [['tour', TOUR], ['amateur', AM]]) {
    out.carries[who] = set.map(c => ({ club: c[0], speed: c[1], ...Object.fromEntries(drops.map(d => [d, carryTo(c, d * FT)])) }));
  }
  // the stairs: for each club, the tee spot (s) whose shot carries to the green's middle, and the card yardage
  out.stairs = {};
  for (const [who, set] of [['tour', TOUR], ['amateur', AM]]) {
    out.stairs[who] = set.map(c => {
      const flat = carryTo(c, 0).carry, down = carryTo(c, 280 * FT).carry;
      const s0 = STAIR.green - down * YD; // tee spot that puts the carry on the green's middle
      return { club: c[0], flat, down, gain: down - flat, teeS: s0, behindHead: (STAIR.head - s0) / YD, fits: s0 >= STAIR.head - 114 };
    });
  }
  // short shots onto the steps: from the forward tee at the stair head and from 60 yd back, partial swings
  out.steps = {};
  for (const surf of ['fairway', 'links', 'desert']) {
    out.steps[surf] = [];
    for (const [s0, lab] of [[STAIR.head - 1, 'stair head'], [STAIR.head - 55, '60 yd back']]) for (const id of ['SW', 'PW', '9i']) for (const p of [0.6, 0.7, 0.8, 0.9]) {
      const c = TOUR.find(x => x[0] === id), r = stairShot(c, s0, surf, p);
      out.steps[surf].push({ tee: lab, club: id, power: p, landStep: r.carryS === null ? null : Math.max(0, Math.floor((r.carryS - STAIR.head) / STAIR.tread) + 1), carryS: r.carryS, restS: r.restS, onLanding: r.onLanding });
    }
  }
  // surfaces: run-out on the level
  const SH = { 'tour DR': TOUR[0], 'amat DR': AM[0], 'tour 7i': TOUR[5], 'tour PW': TOUR[8] };
  Object.assign(SURFACES, CANDIDATES);
  out.surfaces = {};
  for (const s of ['fairway', 'links', 'beach', 'desert', 'floor', 'firstcut', 'rough', 'green']) out.surfaces[s] = Object.fromEntries(Object.entries(SH).map(([k, c]) => [k, runOut(c, s)]));
  if (process.argv.includes('--json')) { console.log(JSON.stringify(out, null, 1)); process.exit(0); }
  const f = (n, w = 5) => (n === null || n === undefined ? '-' : n.toFixed(0)).padStart(w);
  for (const who of ['tour', 'amateur']) {
    console.log(`\n${who}: carry (yd, level) to a plane 0 / 150 / 180 / 280 ft below the tee, landing angle at 280 ft`);
    for (const r of out.carries[who]) console.log(r.club.padEnd(4), drops.map(d => f(r[d].carry)).join(''), f(r[280].descent, 6) + '°');
  }
  for (const who of ['tour', 'amateur']) {
    console.log(`\n${who}: the stairs (green's middle 280 ft down) — card yd, flat carry, gain, tee behind the stair head (yd)`);
    for (const r of out.stairs[who]) console.log(r.club.padEnd(4), f(r.down), f(r.flat), f(r.gain), f(r.behindHead), r.fits ? '' : '  (off the gallery)');
  }
  for (const surf of Object.keys(out.steps)) {
    console.log(`\nshort shots on the steps (${surf}): tee, club, swing, lands on step, rests at s, on the landing?`);
    for (const r of out.steps[surf]) console.log(r.tee.padEnd(11), r.club.padEnd(3), r.power, String(r.landStep).padStart(3), f(r.restS), r.onLanding ? 'landing' : 'STUCK');
  }
  console.log('\nrun-out (yd past the landing) on the level');
  console.log('surface  ' + Object.keys(SH).map(k => k.padStart(9)).join(''));
  for (const [s, v] of Object.entries(out.surfaces)) console.log(s.padEnd(9) + Object.values(v).map(r => f(r.roll, 9)).join(''));
}
