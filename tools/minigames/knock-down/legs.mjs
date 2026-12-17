// For each compound: does it stand, and what does breaking each tower's legs do? 12 balls a leg at the pads' arrival speeds.
import fs from 'fs';
import { createSim } from './sim.mjs';
const M = globalThis.MINE, OUT = {};
for (const S0 of Object.values(M.STRUCTS).filter(q => q.big)) { const S = M.sized(S0, 1);
  const a = createSim(S, { awake: true }); for (let i = 0; i < 540; i++) a.step(); a.judge();
  const drift = Math.max(...a.items.map(it => it.alive ? Math.hypot(it.b.position.x - it.start[0], it.b.position.y - it.start[1], it.b.position.z - it.start[2]) : 99));
  const xs = S.pieces.flatMap(p => [p.pos[0] - p.size[0] / 2, p.pos[0] + p.size[0] / 2]), top = Math.max(...S.pieces.map(p => p.pos[1] + p.size[1] / 2));
  OUT[S.id] = { pieces: S.pieces.length - S.knockers, knockers: S.knockers, wide: Math.max(...xs) - Math.min(...xs), tall: top, drift, legs: [] };
  console.log(`${S.id}: ${S.pieces.length - S.knockers} pieces, ${S.knockers} knockers, ${(Math.max(...xs) - Math.min(...xs)).toFixed(0)} x ${top.toFixed(0)} m; left alone: drift ${drift.toFixed(2)} m, ${S.knockers - a.left().length} out`);
  for (const leg of S.pieces.filter(p => p.m === 'timber' && p.side && (p.storey === 0 || (p.storey === 1 && S.pieces.some(q => q.tower === p.tower && q.storey === 0 && q.m === 'stone'))))) { let out = 0, flat = 0, N = 0, all = 0;
    for (const [sp, deg] of [[18.5, 35], [19.5, 36], [20.2, 30], [21.9, 20]]) for (const du of [-0.6, 0.6]) {
      const b = createSim(S), [u, h] = leg.pos, r = deg * Math.PI / 180, vy = -sp * Math.sin(r), vz = sp * Math.cos(r), T = 0.5;
      b.fire([u + du, h - 0.5 - vy * T + 0.5 * 9.81 * T * T, -vz * T], [0, vy, vz]); b.run(10); out += S.knockers - b.left().length; flat += b.flat(); N++; if (!b.left().length) all++; }
    OUT[S.id].legs.push({ tower: leg.tower + 1, side: leg.side, key: !!leg.key, at: leg.pos, out: out / N, flat: flat / N, all, n: N });
    console.log(`   tower ${leg.tower + 1} ${leg.side < 0 ? 'left ' : 'right'} leg${leg.key ? ' (W)' : '    '}: ${(out / N).toFixed(1)} of ${S.knockers} out, ${(flat / N * 100).toFixed(0)}% of it down, cleared outright ${all} of ${N}`); } }

fs.writeFileSync(new URL('./legs.json', import.meta.url), JSON.stringify(OUT));
