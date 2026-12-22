// node tools/eldergrove/king/stuck.mjs [seeds] [holes...] : every tee set played by the review player; the worst rounds, stroke by stroke
import { createTerrain } from '../../../src/course/terrain.js';
import { makePlayer } from '../../review/play.mjs';
import { COURSE, HOLES } from '../../../src/course/fallenking.js';
const { playHole } = makePlayer(COURSE), [N = 16, ...only] = process.argv.slice(2).map(Number), sc = { king: 1, root: .92, bough: .86, twig: .8 };
for (const h of HOLES) { if (only.length && !only.includes(h.n)) continue; const T = createTerrain(h); for (const id of Object.keys(h.tees)) { let sum = 0, pen = 0; const bad = []; for (let k = 0; k < N; k++) { const r = playHole(h, T, id, 71 + k * 53 + h.n, { scale: sc[id], trace: true }); sum += r.n; pen += r.pen; if (r.stuck || r.n > h.par + (+process.env.OVER || 3)) bad.push((r.stuck ? 'STUCK ' : r.n + ' ') + r.log.join(' | ')); }
  console.log(h.n, id.padEnd(6), (sum / N - h.par).toFixed(2), 'pen', (pen / N).toFixed(2)); bad.slice(0, 2).forEach(b => console.log('      ', b)); } }
