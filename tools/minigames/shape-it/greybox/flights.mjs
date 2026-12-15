import { simulate } from '../../../../src/physics.js';
import { CLUBS, DIFFICULTIES, shapeBall, buildRings, clubIndex } from '../../../../src/minigames/shape-it-logic.js';
const out = {};
for (const [name, club, shape, diff] of [['gateDraw','7i','draw','amateur'],['gateFade','5i','fade','beginner'],['ringFade','7i','fade','pro'],['ringDraw','7i','draw','pro'],['ringHigh','9i','high','pro']]) {
  const res = simulate(shapeBall(CLUBS[clubIndex(club)], shape), { groundAt: () => 0 });
  const fl = []; for (const q of res.pts) { fl.push(q.p.map(v => +v.toFixed(2))); if (q.phase !== 'flight') break; }
  const rings = buildRings(res.pts, DIFFICULTIES.find(d => d.id === diff));
  const step = Math.max(1, Math.floor(fl.length / 80));
  out[name] = { club, shape, diff, pts: fl.filter((_, i) => i % step === 0 || i === fl.length - 1), rings: rings.map(r => ({ kind: r.kind, c: r.c.map(v => +v.toFixed(2)), n: r.n.map(v => +v.toFixed(3)), r: +r.r.toFixed(2), top: r.top && +r.top.toFixed(1), dist: +r.dist.toFixed(1) })) };
  console.error(name, 'carry yd', (Math.hypot(fl.at(-1)[0], fl.at(-1)[2]) / 0.9144).toFixed(0), rings.map(r => `${(r.dist/0.9144).toFixed(0)}yd y${r.c[1].toFixed(0)} x${r.c[0].toFixed(1)} r${r.r.toFixed(1)}`).join(' | '));
}
console.log('window.FL=' + JSON.stringify(out) + ';');
