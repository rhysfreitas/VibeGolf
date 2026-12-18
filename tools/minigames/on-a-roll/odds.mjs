// On a Roll: whole runs through the game's own rules (src/minigames/roll-logic.js) with the game's flights and its
// decent amateur, to check the pace and that the far ledge matters.
//   node tools/minigames/on-a-roll/odds.mjs [--runs=60] [--gap=20] [--diff=amateur] [--k=1]
// Each player swings every `gap` seconds at what plan() suggests (the computer partner's aim, which the page also
// suggests to you), scattered k times the amateur; the shot reaches the snowball when its flight ends.
import { simulate } from '../../../src/physics.js';
import { CLUBS } from '../../../src/minigames/shape-it-logic.js';
import { toolBall, amateurMiss } from '../../../src/minigames/aim.js';
import { solveLanding } from '../../../src/minigames/trouble-logic.js';
import * as RL from '../../../src/minigames/roll-logic.js';

const ARG = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
const N = +(ARG.runs || 60), GAP = +(ARG.gap || 20), K = +(ARG.k || 1), diff = RL.DIFFICULTIES.find(d => d.id === (ARG.diff || 'amateur'));
let seed = +(ARG.seed || 7); const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const sims = [0, 1].map(s => { const ground = RL.groundFor(s); return { fly: b => simulate(b, { groundAt: ground, flightOnly: true }), full: b => simulate(b, { groundAt: ground }) }; });
const solve = (s, a) => solveLanding(sims[s].fly, CLUBS, a, { toolBall });

function run(seats) {
  const g = RL.createGame(seats.map((s, i) => ({ name: 'P' + i, blast: diff.blast })), { mode: 'live', rnd });
  g.players.forEach((p, i) => { p.seat = seats[i]; });
  const next = seats.map((_, i) => GAP * (i + 1) / seats.length), air = [];
  const st = { sw: 0, hit: 0, shove: 0, miss: 0, toward: 0 };
  while (!RL.timeUp(g) && g.t < 1800) {
    const dt = 0.1; g.t += dt; RL.roll(g, dt);
    for (let i = air.length - 1; i >= 0; i--) {
      const A = air[i]; A.left -= dt; if (A.left > 0) continue; air.splice(i, 1);
      const out = RL.apply(g, A.p, A.s); st.sw++; st[out.kind === 'gone' ? 'miss' : out.kind]++; if (out.toward > Math.cos(35 * Math.PI / 180)) st.toward++;
    }
    for (let i = 0; i < seats.length; i++) {
      if (g.t < next[i]) continue; next[i] += GAP; if (g.ball.gone) continue;
      const seat = seats[i], P = RL.plan(g, seat, diff.blast);
      const ball = RL.partnerBall(seat, P.aim, K, { sim: sims[seat].fly, solve: (sim, a) => solve(seat, a), miss: amateurMiss, rnd });
      const pts = sims[seat].full(ball).pts, s = RL.strike(g, seat, pts);
      air.push({ p: i, s, left: s.t });
    }
  }
  return { rings: g.rings, min: g.t / 60, falls: g.falls, st };
}
for (const [name, seats] of [['Two facing (you and the partner)', [0, 1]], ['Two on one ledge', [0, 0]], ['One alone', [0]]]) {
  const r = []; for (let i = 0; i < N; i++) r.push(run(seats));
  const sum = k => r.reduce((a, q) => a + q[k], 0), sw = r.reduce((a, q) => a + q.st.sw, 0), pc = (k) => Math.round(100 * r.reduce((a, q) => a + q.st[k], 0) / sw);
  const rs = r.map(q => q.rings).sort((a, b) => a - b), at = p => rs[Math.floor((rs.length - 1) * p)];
  console.log(`${name}: ${(sum('rings') / N).toFixed(1)} rings (${at(0.1)} to ${at(0.9)}), ${(sum('min') / N).toFixed(1)} min, ${(sw / Math.max(1, sum('rings'))).toFixed(1)} swings a ring; shove ${pc('shove')}%, hit ${pc('hit')}%, out of reach ${pc('miss')}%, toward the ring ${pc('toward')}%; over the edge ${(sum('falls') / N).toFixed(2)} a run`);
}
