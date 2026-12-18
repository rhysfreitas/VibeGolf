// Makes builds from the templates and keeps the ones that pass two checks at the Amateur's size:
//   it stands when left alone (nothing drifts 0.6 m in 6 s, no goblin out), and
//   one ball on its best way in (a ground-floor leg, a keg or a rope) brings most of it down (60% of it, 70% of its goblins).
//   ONLY=pair,trio,mill,gantry node gen.mjs [seeds] & ONLY=store,viaduct,stair,crane node gen.mjs [seeds]   → out/gen-<template>.json
//   node gen.mjs pick   → builds.js (twelve of the passes, with every way in tested with six balls)
import fs from 'fs';
import { stands, ways, hit } from './try.mjs';
const M = globalThis.MINE, HERE = new URL('.', import.meta.url).pathname, A = M.LEVELS[1];
const SIX = [[18.8, 37, -0.6], [19, 39, 0.6], [19.8, 24, -0.6], [19.8, 24, 0.6], [22, 18, -0.6], [22, 18, 0.6]];
const score = (S, w) => w.out / S.goblins + w.flat;
if (process.argv[2] !== 'pick') { const N = +(process.argv[2] || 5);
  for (const tpl of Object.keys(M.TEMPLATES).filter(t => !process.env.ONLY || process.env.ONLY.split(',').includes(t))) { const got = [];
    for (let seed = 1; seed <= N; seed++) { const S = M.sized(M.build(tpl, seed), A), st = stands(S), W = ways(S).map(p => ({ i: p.i, m: p.m, ...hit(S, p.i) })).sort((a, b) => score(S, b) - score(S, a));
      const ok = st.drift < 0.6 && !st.out && W[0].flat >= 0.6 && W[0].out >= 0.7 * S.goblins && W[0].all >= 1;
      got.push({ tpl, seed, ok, stand: st, ways: W, sig: JSON.stringify([S.recipe.towers.map(t => t.n), S.has]) });
      console.log(`${S.id.padEnd(9)} ${ok ? 'PASS' : 'fail'}  ${S.count} pieces, drift ${st.drift.toFixed(2)}, best ${W[0].m} #${W[0].i}: ${W[0].out.toFixed(1)}/${S.goblins} out ${(W[0].flat * 100).toFixed(0)}% down; ways over 60%: ${W.filter(w => w.flat >= 0.6).length} of ${W.length}`); }
    fs.writeFileSync(HERE + 'out/gen-' + tpl + '.json', JSON.stringify(got)); }
} else {
  // node gen.mjs pick 0 & node gen.mjs pick 1 (each tests half of the twelve), then node gen.mjs pick merge
  const all = Object.keys(M.TEMPLATES).flatMap(t => JSON.parse(fs.readFileSync(HERE + 'out/gen-' + t + '.json'))), pass = all.filter(g => g.ok), pick = [], part = process.argv[3];
  for (const want of [1, 2]) for (const tpl of Object.keys(M.TEMPLATES)) { if (pick.length >= 12) break; const c = pass.filter(g => g.tpl === tpl && !pick.some(p => p.tpl === tpl && p.sig === g.sig) && !pick.includes(g)); if (c.length && pick.filter(p => p.tpl === tpl).length < want) pick.push(c[0]); }
  pick.sort((a, b) => Object.keys(M.TEMPLATES).indexOf(a.tpl) - Object.keys(M.TEMPLATES).indexOf(b.tpl));
  if (part !== 'merge') { const out = pick.map((g, j) => { if (j % 2 !== +part) return null; const S = M.sized(M.build(g.tpl, g.seed), A), W = ways(S).map(p => ({ i: p.i, m: p.m, ...hit(S, p.i, SIX) })).sort((a, b) => score(S, b) - score(S, a));
      console.log(`${S.id.padEnd(9)} W ${W[0].m} #${W[0].i}: ${W[0].out.toFixed(1)}/${S.goblins} out, ${(W[0].flat * 100).toFixed(0)}% down, cleared ${W[0].all}/6; ways that bring 60% down: ${W.filter(w => w.flat >= 0.6).length} of ${W.length}`);
      return { tpl: g.tpl, seed: g.seed, weak: W[0].i, ways: W, stand: g.stand }; });
    fs.writeFileSync(HERE + 'out/pick-' + part + '.json', JSON.stringify(out)); }
  else { const P = [0, 1].map(k => JSON.parse(fs.readFileSync(HERE + 'out/pick-' + k + '.json'))), out = pick.map((g, j) => P[j % 2][j]);
    fs.writeFileSync(HERE + 'builds.js', '// The builds that passed gen.mjs (don\'t hand-edit): template, seed, the way in a ball does most on, and every way in tested with six balls.\n(typeof window !== \'undefined\' ? window : globalThis).BUILDS = ' + JSON.stringify(out) + ';\n');
    fs.writeFileSync(HERE + 'out/gen-summary.json', JSON.stringify({ tried: all.length, passed: pass.length, by: Object.fromEntries(Object.keys(M.TEMPLATES).map(t => [t, [all.filter(g => g.tpl === t).length, pass.filter(g => g.tpl === t).length]])) }));
    console.log('tried', all.length, 'passed', pass.length, 'kept', out.length, out.map(b => b.tpl + b.seed).join(' ')); }
}
