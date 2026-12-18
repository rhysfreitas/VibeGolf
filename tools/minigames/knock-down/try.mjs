// A quick look at one build: node try.mjs TEMPLATE SEED [piece index to aim at | 'list']  → does it stand; what a ball on each way in does
import { createSim } from './sim.mjs';
const M = globalThis.MINE;
export function stands(S) { const a = createSim(S, { awake: true }); for (let i = 0; i < 540; i++) a.step(); a.judge();
  const d = it => it.alive ? Math.hypot(it.b.position.x - it.start[0], it.b.position.y - it.start[1], it.b.position.z - it.start[2]) : 99, worst = a.items.slice().sort((p, q) => d(q) - d(p))[0];
  return { drift: d(worst), out: S.goblins - a.left().length, what: worst.p.tag || (worst.p.rot ? (worst.p.bridge ? 'ramp' : 'lean') : worst.p.m) }; }
export const ways = S => S.pieces.filter(p => p.m === 'keg' || p.hang !== undefined || p.way || p.arm);
export function hit(S, i, shots = [[19, 36, -0.6], [21, 22, 0.6]]) { let out = 0, flat = 0, all = 0; const [u, h] = M.aimAt(S, i);
  for (const [sp, deg, du] of shots) { const b = createSim(S), r = deg * Math.PI / 180, vy = -sp * Math.sin(r), vz = sp * Math.cos(r), T = 0.5;
    b.fire([u + du, h - vy * T + 0.5 * 9.81 * T * T, -vz * T], [0, vy, vz]); b.run(10); out += S.goblins - b.left().length; flat += b.flat(); if (!b.left().length) all++; }
  return { out: out / shots.length, flat: flat / shots.length, all, n: shots.length }; }
if (process.argv[1].endsWith('try.mjs')) { const [tpl = 'pair', seed = 1, at] = process.argv.slice(2), S = M.sized(M.build(tpl, +seed), M.LEVELS[1]), st = stands(S); console.log(S.id, S.count, 'pieces', S.goblins, 'goblins; left alone: drift', st.drift.toFixed(2), 'm,', st.out, 'out');
  for (const p of ways(S)) { if (at !== undefined && +at !== p.i) continue; const t0 = Date.now(), r = hit(S, p.i); console.log(`  ${p.m.padEnd(6)} #${String(p.i).padEnd(3)} u ${p.pos[0].toFixed(1).padStart(6)} h ${p.pos[1].toFixed(1).padStart(5)}: ${r.out.toFixed(1)} of ${S.goblins} out, ${(r.flat * 100).toFixed(0)}% down, cleared ${r.all} of ${r.n}  (${((Date.now() - t0) / 1000).toFixed(1)} s)`); } }
