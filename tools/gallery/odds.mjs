// The Shooting Gallery's hit odds with the real solids (claude/brief-shooting-gallery.md, "The numbers so far").
// For every target: the Ideal swing (the game's auto-aim ball) must hit it, then N simulated amateur swings at it
// (aim.js amateurMiss, tour-stock CLUBS), flown with the game's physics against the plates and the rock. Prints the
// share of swings that hit something, hit the target aimed at, and were stopped by rock, at each difficulty.
//   node tools/gallery/odds.mjs [--n=20] [--scene=backwoods] [--diffs=amateur,beginner] [--per]
import { simulate } from '../../src/physics.js';
import { amateurMiss, toolBall } from '../../src/minigames/aim.js';
import { CLUBS } from '../../src/minigames/shape-it-logic.js';
import * as G from '../../src/minigames/gallery-logic.js';

const args = process.argv.slice(2), flag = (k, d) => (args.find(a => a.startsWith(`--${k}=`)) || `=${d}`).split('=')[1];
const N = +flag('n', 20), sceneId = flag('scene', 'backwoods'), per = args.includes('--per');
const diffs = flag('diffs', 'amateur,beginner').split(',');
const S = await import(`../../src/minigames/gallery/${sceneId}.js`);
const groundAt = G.groundFor(S);
const sim = b => simulate(b, { groundAt, flightOnly: true });
let seed = 12345; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const out = {};
for (const id of diffs) {
  const diff = G.DIFFICULTIES.find(d => d.id === id), lay = G.layout(S, diff);
  let any = 0, aimed = 0, rock = 0, n = 0, bulls = 0; const idealMiss = [], bySet = {};
  for (const t of lay.targets) {
    if (t.away) continue;                       // a moving target out of the scene for now
    const sol = G.solveClear(sim, CLUBS, t, lay, S, { toolBall });
    const ideal = G.findHit(sim(sol.ball).pts, lay, S).hit;
    if (!ideal || ideal.kind !== 'target' || ideal.i !== t.i) idealMiss.push(`${t.no} ${t.name} (${ideal ? ideal.kind === 'target' ? 'hit ' + lay.targets[ideal.i].name : ideal.what : 'nothing'})`);
    let a = 0, h = 0;
    for (let k = 0; k < N; k++) {
      const { hit } = G.findHit(sim(amateurMiss(sol.ball, rnd)).pts, lay, S);
      n++;
      if (hit && hit.kind === 'target') { any++; a++; if (hit.i === t.i) { aimed++; h++; } if (hit.bull) bulls++; }
      else if (hit && hit.kind === 'solid' && hit.what !== 'ground') rock++;
    }
    const B = bySet[t.set] = bySet[t.set] || { n: 0, any: 0, aimed: 0 }; B.n += N; B.any += a; B.aimed += h;
    if (per) console.log(`${id.padEnd(9)} ${String(t.no).padStart(2)} ${t.name.padEnd(16)} ${CLUBS[sol.club].id.padEnd(3)} ${Math.round(sol.k * 100)}%  any ${Math.round(a / N * 100)}%  aimed ${Math.round(h / N * 100)}%`);
  }
  const pc = v => Math.round(v / n * 100);
  out[id] = { any: pc(any), aimed: pc(aimed), rock: pc(rock), bulls: pc(bulls), idealMiss, bySet: Object.fromEntries(Object.entries(bySet).map(([k, v]) => [k, { any: Math.round(v.any / v.n * 100), aimed: Math.round(v.aimed / v.n * 100) }])) };
  console.log(`${diff.label}: ${pc(any)}% of swings hit something, ${pc(aimed)}% the target aimed at, ${pc(rock)}% stopped by rock or a building, ${pc(bulls)}% on a dot (${n} swings)`);
  console.log('  by set piece (any / aimed):', Object.entries(out[id].bySet).map(([k, v]) => `${S.SETS[k]} ${v.any}/${v.aimed}`).join(' · '));
  if (idealMiss.length) console.log('  Ideal swing misses:', idealMiss.join('; '));
}
if (args.includes('--json')) console.log(JSON.stringify(out));
