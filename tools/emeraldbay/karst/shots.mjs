// node tools/emeraldbay/karst/shots.mjs [hole ...] [--tide=high] : the game's own shots from every tee at every target, with
// rock, roofs and the sea as the game has them, then the best club from there to the pin.
import { simulate } from '../../../src/physics.js';
import { createTerrain } from '../../../src/course/terrain.js';
import { CLUBS } from '../../../src/world/clubs.js';
import { applyPicks } from '../../../src/course/versions.js';
import { COURSE, HOLES } from '../../../src/course/karst.js';
const A = process.argv.slice(2), tide = A.find(a => a.startsWith('--tide='))?.slice(7) || 'low', W = A.filter(a => !a.startsWith('-')).map(Number);
applyPicks(COURSE, HOLES, { tide }); const YD = .9144, yd = m => Math.round(m / YD), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const PL = { marlin: 1, manta: .92, turtle: .8, clownfish: .66 }, C = Object.fromEntries(CLUBS.map(c => [c.id, c])), T = HOLES.map(createTerrain);
const ph = s => (s === 'tee' || s === 'fringe' ? 'fairway' : s === 'void' ? 'rough' : s);
export function shoot(t, a, b, club, pl = 1, pct = 1) {
  const c = C[club], y0 = t.groundAt(...a), l = dist(a, b), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, w = (x, z) => [a[0] - ux * z - uz * x, a[1] - uz * z + ux * x];
  const r = simulate({ HLA: 0, SpinAxis: 0, Speed: c.Speed * pl * pct, VLA: c.VLA * (pl < .9 ? 1.12 : 1), TotalSpin: c.TotalSpin * (.5 + .5 * pl) }, { rng: () => .99, groundAt: (x, z) => t.groundAt(...w(x, z)) - y0, surfaceAt: (x, z) => ph(t.surfaceAt(...w(x, z))),
    solidAt: (x, y, z) => { const p = w(x, z), n = t.solidAt(p[0], y + y0, p[1]); return n && [-n[0] * uz + n[2] * ux, n[1], -n[0] * ux - n[2] * uz]; } });
  const P = r.pts.map(p => ({ q: w(p.p[0], p.p[2]), y: p.p[1] + y0, hit: p.hit, d: Math.hypot(p.p[0], p.p[2]) })), at = P.at(-1).q; return { at, P, r, surf: t.surfaceAt(...at), hit: P.find(p => p.hit)?.d, carry: P[r.landIdx ?? P.length - 1].d };
}
const bad = r => (r.surf === 'water' || r.surf === 'void' ? 900 : 0) + (r.hit ? 300 : 0) + (r.surf === 'sand' || r.surf === 'desert' ? 25 : 0);
export const best = (t, a, b, pl) => { let B = null; for (const c of CLUBS) { const r = shoot(t, a, b, c.id, pl), e = dist(r.at, b) + bad(r); if (!B || e < B.e) B = { c: c.id, r, e }; } return B; };
const say = r => `${yd(r.carry)}→${yd(r.P.at(-1).d)} ${r.surf}${r.hit ? ` ROCK@${yd(r.hit)}` : ''}`;
if (process.argv[1].endsWith('shots.mjs')) for (const h of HOLES) { if (W.length && !W.includes(h.n)) continue; const t = T[h.n - 1]; console.log(`\n${h.n} ${h.name} par ${h.par} ${Object.values(h.yards).join('/')} tips ${h.tips.yards}`);
  for (const [k, a] of Object.entries(h.tees)) for (const q of h.targets) { const b = q.pin ? h.pin : [q.x, q.z]; if (q.pin && h.par > 3 && dist(a, b) > 330 * YD * PL[k]) continue;
    const B = best(t, a, b, PL[k]), D = shoot(t, a, b, 'DR', PL[k]); let s = ` ${k.padEnd(9)} ${q.name}${q.bold ? '*' : ''} ${yd(dist(a, b))} yd: ${B.c} ${say(B.r)} off by ${yd(dist(B.r.at, b))}`; if (h.par > 3) s += ` | DR ${say(D)}`;
    if (!q.pin && B.e < 60) { const n = best(t, B.r.at, h.pin, PL[k]); s += ` | then ${yd(dist(B.r.at, h.pin))}: ${n.c} ${say(n.r)} left ${yd(dist(n.r.at, h.pin))}`; } console.log(s); } }
