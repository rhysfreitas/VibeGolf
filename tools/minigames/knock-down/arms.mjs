// The counterweighted arms on their own: node arms.mjs [kind] [hold] [trigger: rope|prop|basket|none]  → what one ball on the trigger does
import { createSim } from './sim.mjs';
const M = globalThis.MINE;
export function testBuild(kind, holdKind, dir = 1, R = M.rng(5)) { const I = [], X = [], G = [], used = new Set();
  const t = M.tower(R, [5.2, 4.6, 5], { half: 3.2, crib: false, lop: false }); const e = M.ARMS[kind](R, 0, dir, 0, holdKind, I, X, G);
  t.u = kind === 'fling' ? dir * M.FLING.range : kind === 'swing' ? dir * (e.hi + 3.2 + t.ovL + t.half) : dir * (e.hi + 4 + t.half + 2);
  for (const s of [0, 1, 2]) I.push(M.inT(t, s, used)); M.topOf(R, t, I, X, 'hut');
  return { towers: [t], bridges: [], items: I.filter(Boolean), extra: X, ground: G, kinds: [kind, 'tower'], links: [], tier: 2, cap: 8, name: kind }; }
if (process.argv[1].endsWith('arms.mjs')) { const [kind = 'fling', holdKind = 'rope', trig = holdKind, lv = 'amateur'] = process.argv.slice(2);
  const S = M.sized(M.build('s2', 1, testBuild(kind, holdKind)), M.LEVELS.find(l => l.id === lv)), a = S.pieces.find(p => p.arm), pr = S.pieces.find(p => p.tag && p.tag.startsWith('prop'));
  const sim = createSim(S), at = trig === 'basket' ? M.aimAt(S, a.i, true) : trig === 'prop' ? M.aimAt(S, pr.i) : M.aimAt(S, a.i);
  if (trig !== 'none') { const sp = 20, r = 30 * Math.PI / 180, vy = -sp * Math.sin(r), vz = sp * Math.cos(r), T = 0.5; sim.fire([at[0], at[1] - vy * T + 0.5 * 9.81 * T * T, -vz * T], [0, vy, vz]); } else sim.fire([40, 5, 0], [0, 0, 5]);
  const ai = sim.items[a.i], shot = sim.items.find(i => i.p.tag === 'shot'); let far = 0, top = 0, land = null;
  for (let i = 0; i < 900; i++) { sim.step(); if (shot && shot.alive) { const q = shot.b.position; top = Math.max(top, q.y); if (!land && ai.cutAt !== undefined && sim.time > ai.cutAt + 0.5 && q.y < 3 * S.k * M.BASE) land = [q.x, sim.time - ai.cutAt]; } }
  sim.judge(); console.log(kind, holdKind, trig, lv, 'k', S.k.toFixed(2), '| released by', ai.cutBy || '-', '| out', S.goblins - sim.left().length, '/', S.goblins, sim.items.filter(i => i.p.m === 'goblin').map(i => i.why || '-').join(','), '|', (sim.flat() * 100).toFixed(0) + '% down', shot ? `| shot peak ${(top / S.k / M.BASE).toFixed(1)} lands u ${land ? (land[0] / S.k / M.BASE).toFixed(1) + ' after ' + land[1].toFixed(1) + ' s' : '-'} (tower at ${S.recipe.towers[0].u})` : '', '| arm angle', (2 * Math.atan2(ai.b.quaternion.z, ai.b.quaternion.w) * 180 / Math.PI).toFixed(0)); }
