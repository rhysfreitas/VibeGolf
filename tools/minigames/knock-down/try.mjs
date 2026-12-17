// Quick checks of the tumble: does each structure stand by itself, and what does a straight hit on its weak point do?
//   node try.mjs
import { createSim } from './sim.mjs';
const M = globalThis.MINE;
for (const S of Object.values(M.STRUCTS).filter(q => q.big)) {
  // 1. left alone, awake, for 6 s
  const a = createSim(M.sized(S, 1), { awake: true }); for (let i = 0; i < 720; i++) a.step(); a.judge();
  const drift = Math.max(...a.items.map(it => it.alive ? Math.hypot(it.b.position.x - it.start[0], it.b.position.y - it.start[1], it.b.position.z - it.start[2]) : 99));
  // 2. a wedge-like ball into the weak point: 27 m/s, coming down at 42 degrees
  const res = [];
  for (const [sp, deg] of [[19, 36], [21, 28], [24, 20]]) {
    const b = createSim(M.sized(S, 1)), [u, h, w] = S.weak.at, r = deg * Math.PI / 180, vy = -sp * Math.sin(r), vz = sp * Math.cos(r), T = 0.5;
    b.fire([u, h - vy * T + 0.5 * 9.81 * T * T, w - vz * T], [0, vy, vz]); b.run(9);
    res.push(`${sp}m/s@${deg}: ${S.knockers - b.left().length}/${S.knockers} out (${b.items.filter(it => it.p.m === 'knocker').map(it => it.why || '-').join(',')}) t=${b.time.toFixed(1)}`);
  }
  console.log(S.id.padEnd(8), S.pieces.length - S.knockers, 'pieces', 'stands: drift', drift.toFixed(2), 'm, out', S.knockers - a.left().length, '|', res.join(' | '));
}
