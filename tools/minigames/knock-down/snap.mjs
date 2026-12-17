// Does a hit on the BOTTOM of a tower bring it down? Book 1's rules (timber only moves) against timber the ball breaks.
import { createSim } from './sim.mjs';
const M = globalThis.MINE, B = 1.25;
// a taller, heavier tower than the book's: five storeys with rock on two of the decks, to load the ground floor
const P = (m, u, h, w, sx, sy, sz, o = {}) => ({ m, pos: [u, h + sy / 2, w].map(v => v * B), size: [sx, sy, sz].map(v => v * B), ...o });
const tall = { id: 'tall', name: 'tall', k: B, weak: { at: [0, 0, 0] }, pieces: [] };
for (let f = 0; f < 5; f++) { const h = f * 6.3; tall.pieces.push(P('timber', -3.6, h, 0, 2.8, 5.5, 1.4), P('timber', 3.6, h, 0, 2.8, 5.5, 1.4), P('timber', 0, h + 5.5, 0, 10, 0.8, 4.6), P('knocker', 0, h, 0, 2.2, 2.6, 2.2)); if (f === 1 || f === 3) tall.pieces.push(P('stone', 2.6, h + 6.3, 1.2, 2.2, 2, 2)); }
tall.knockers = 5;
const cases = [['book tower, 3 storeys', M.sized(M.STRUCTS.winch, 1), 3], ['tall tower, 5 storeys + rock', tall, 5]];
for (const [name, S, n] of cases) for (const [label, opt, mass] of [['timber only moves, ball 36', {}, 36], ['timber only moves, ball 90', {}, 90], ['timber only moves, ball 200', {}, 200], ['ball breaks timber, ball 36', { snap: 12 }, 36]]) {
  M.BALL.mass = mass; let out = 0, flat = 0, N = 0; const per = [];
  for (const [sp, deg] of [[18.5, 35], [19.5, 36], [20.2, 30], [21.9, 20]]) for (const du of [-0.8, 0, 0.8]) for (const hh of [1.5, 3]) {
    const b = createSim(S, opt), u = -3.6 * B + du, r = deg * Math.PI / 180, vy = -sp * Math.sin(r), vz = sp * Math.cos(r), T = 0.5;
    b.fire([u, hh - vy * T + 0.5 * 9.81 * T * T, -vz * T], [0, vy, vz]); b.run(10); const k = n - b.left().length; out += k; flat += b.flat(); N++; per.push(k); }
  console.log(name.padEnd(30), label.padEnd(30), 'ground-floor hit:', (out / N).toFixed(1), 'of', n, 'out on average; whole thing down in', per.filter(k => k === n).length, 'of', N, '; share of structure down', (flat / N * 100).toFixed(0) + '%');
}
