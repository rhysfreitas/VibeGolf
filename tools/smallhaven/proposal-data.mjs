// The numbers and flight paths behind the scale-and-surfaces proposal (round 0).
// node tools/smallhaven/proposal-data.mjs > tools/smallhaven/out/proposal-data.json; python3 tools/smallhaven/proposal.py
import { simulate, SURFACES } from '../../src/physics.js';
import { TOUR, AM, STAIR, CANDIDATES, carryTo, stairGround, runOut, YD, FT } from './flight.mjs';

const club = (set, id) => set.find(c => c[0] === id);
const shot = (c, p = 1, spin = 1) => ({ Speed: c[1] * p, VLA: c[2], HLA: 0, TotalSpin: c[3] * spin, SpinAxis: 0 });
let seed = 11; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const path = (r, s0 = 0) => r.pts.filter((p, i) => i % 6 === 0 || i === r.pts.length - 1).map(p => [+(s0 - p.p[2]).toFixed(2), +p.p[1].toFixed(2)]);
const out = { carries: {}, stairs: {}, steps: {}, surfaces: {}, gulfs: {} };

// 1. carry to a level plane below the tee
for (const [who, set] of [['tour', TOUR], ['amateur', AM]])
  out.carries[who] = set.map(c => ({ club: c[0], speed: c[1], d0: carryTo(c, 0).carry, d150: carryTo(c, 150 * FT).carry, d180: carryTo(c, 180 * FT).carry, d280: carryTo(c, 280 * FT).carry, desc280: carryTo(c, 280 * FT).descent }));

// 2. the stairs: proposed tee sets (s = metres from the approved back tee, along the line), the club each player hits
const TEES = [['Thimble (tips, off)', -22], ['Marble', 0], ['Jack', 18], ['Button', 36], ['Bead', 53]];
const G = { ...STAIR, profile: [] };
for (let s = -40; s <= 262; s += 0.5) G.profile.push([s, stairGround(0)(0, -s)]);
out.stairs.geom = G;
out.stairs.tees = TEES.map(([name, s0]) => {
  const yards = (STAIR.green - s0) / YD;
  const pick = set => { let best = null; for (const c of set) { const d = carryTo(c, 280 * FT).carry; if (d >= yards - 4 && (!best || d < best.d)) best = { id: c[0], d }; } return best; };
  const t = pick(TOUR), a = pick(AM);
  const fly = (set, id) => path(simulate(shot(club(set, id)), { groundAt: stairGround(s0), surfaceAt: () => 'links', wallSoak: 0.45, rng }), s0);
  return { name, s0, yards, tour: t, amateur: a, tourPath: t && fly(TOUR, t.id), amPath: a && fly(AM, a.id), flatTour: t && carryTo(club(TOUR, t.id), 0).carry };
});

// 3. short shots onto the steps: how many go on down to the landing, by tread surface and nose-down cant
Object.assign(SURFACES, CANDIDATES);
const { head, tread, rise, steps, wall } = STAIR;
const canted = (s0, cant) => (x, z) => { const s = s0 - z; if (s < head) return 0; if (s >= wall) return 60;
  const k = Math.min(steps, Math.floor((s - head) / tread) + 1); if (k >= steps) return -rise * steps;
  const into = s - head - (k - 1) * tread; return -rise * k + tread * cant * (0.5 - into / tread); };
out.steps.rows = [];
for (const surf of ['fairway', 'links', 'floor']) for (const cant of [0, 0.05, 0.1]) {
  let n = 0, ok = 0; seed = 5;
  for (const set of [TOUR, AM]) for (const id of ['SW', 'GW', 'PW', '9i', '7i']) for (let p = 0.4; p <= 1.001; p += 0.05) for (const s0 of [head - 1, head - 30, head - 55, head - 85]) {
    const r = simulate(shot(club(set, id), p, 0.6 + 0.4 * p), { groundAt: canted(s0, cant), surfaceAt: () => surf, wallSoak: 0.45, rng });
    const land = r.pts.find(q => q.phase === 'bounce'); if (!land) continue;
    const ls = s0 - land.p[2]; if (ls < head || ls >= head + tread * (steps - 1)) continue;
    n++; if (r.pts.at(-1).p[1] < -84) ok++;
  }
  out.steps.rows.push({ surf, cant, n, ok });
}
// a demo: a tour sand wedge at 65% from the stair head, on level fairway treads and on links treads canted 10%
const demo = (surf, cant) => { seed = 3; const s0 = head - 1; const r = simulate(shot(club(TOUR, 'SW'), 0.65, 0.86), { groundAt: canted(s0, cant), surfaceAt: () => surf, wallSoak: 0.45, rng }); return { path: path(r, s0), restS: s0 - r.pts.at(-1).p[2], restY: r.pts.at(-1).p[1] }; };
out.steps.demoLevel = demo('fairway', 0); out.steps.demoCant = demo('links', 0.1);
out.steps.profileCant = []; for (let s = 40; s <= 262; s += 0.25) out.steps.profileCant.push([s, canted(0, 0.1)(0, -s)]);

// 4. run-out on the level, by surface
const SH = { 'Tour driver': TOUR[0], 'Amateur driver': AM[0], 'Tour 7 iron': club(TOUR, '7i'), 'Tour PW': club(TOUR, 'PW') };
for (const s of ['fairway', 'links', 'floor', 'firstcut', 'rough', 'green']) out.surfaces[s] = Object.fromEntries(Object.entries(SH).map(([k, c]) => [k, runOut(c, s).roll]));

// 5. gulfs: the 4th (shelf to felt, level across 153 yd of air, 155 ft deep) and the 3rd (counter to island, 70 yd, 180 ft)
const gulf = (edge, far, depth) => (x, z) => { const s = -z; return s < edge ? 0 : s < far ? -depth : s < far + 164 ? 0 : -depth; };
const g4 = (x, z) => { const s = -z; return s < 2 ? 0 : s < 140 ? -47.4 : s < 304 ? 0 : -47.4; };
const g3 = (x, z) => { const s = -z; return s < 92 ? 0 : s < 156 ? -54.9 : s < 264 ? 0 : -54.9; };
const fly = (g, set, id, p = 1, s0 = 0) => { seed = 9; const gg = (x, z) => g(x, z - s0); const r = simulate(shot(club(set, id), p), { groundAt: gg, surfaceAt: () => 'green', wallSoak: 0.45, rng }); return { path: path(r, s0), rest: [s0 - r.pts.at(-1).p[2], r.pts.at(-1).p[1]] }; };
out.gulfs.fourth = { edge: 2, tableNear: 140, tableFar: 304, depth: 47.4, pin: 174,
  shots: [['Tour 6 iron', fly(g4, TOUR, '6i')], ['Tour 8 iron', fly(g4, TOUR, '8i')], ['Tour 9 iron (short)', fly(g4, TOUR, '9i')]] };
out.gulfs.third = { from: 55, edge: 92, islandNear: 156, islandFar: 264, depth: 54.9, pin: 175,
  shots: [['Tour PW', fly(g3, TOUR, 'PW', 1, 55)], ['Tour gap wedge (short)', fly(g3, TOUR, 'GW', 1, 55)], ['Tour 6 iron (long)', fly(g3, TOUR, '6i', 1.1, 55)]] };
console.log(JSON.stringify(out));
