// The case that would not move in book 1: a timber prop holding up one end of a heavy rock lintel, knockers on top and under it.
import { createSim } from './sim.mjs';
const M = globalThis.MINE, B = 1.25;
const P = (m, u, h, w, sx, sy, sz) => ({ m, pos: [u, h + sy / 2, w].map(v => v * B), size: [sx, sy, sz].map(v => v * B) });
const S = { id: 'gate1', k: B, weak: { at: [0, 0, 0] }, knockers: 3, pieces: [P('stone', -5, 0, 0, 6, 6, 4), P('timber', 5.6, 0, 0, 4, 6, 1.4), P('stone', 0.4, 6, 0, 13.6, 2, 3.4), P('knocker', -3.5, 8, 0, 2.2, 2.6, 2.2), P('knocker', 3.6, 8, 0, 2.2, 2.6, 2.2), P('knocker', 1, 0, 0, 2.2, 2.6, 2.2)] };
for (const [label, opt, mass] of [['timber only moves, ball 36', {}, 36], ['timber only moves, ball 90', {}, 90], ['timber only moves, ball 200', {}, 200], ['ball breaks timber, ball 36', { snap: 12 }, 36]]) {
  M.BALL.mass = mass; let out = 0, N = 0, all = 0;
  for (const [sp, deg] of [[18.5, 35], [19.5, 36], [20.2, 30], [21.9, 20]]) for (const du of [-1, 0, 1]) for (const hh of [1.5, 3]) {
    const b = createSim(S, opt), u = 5.6 * B + du, r = deg * Math.PI / 180, vy = -sp * Math.sin(r), vz = sp * Math.cos(r), T = 0.5;
    b.fire([u, hh - vy * T + 0.5 * 9.81 * T * T, -vz * T], [0, vy, vz]); b.run(10); const k = 3 - b.left().length; out += k; N++; if (k === 3) all++; }
  console.log(label.padEnd(30), 'prop hit:', (out / N).toFixed(1), 'of 3 out; all three in', all, 'of', N);
}
