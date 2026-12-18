// Makes builds from the templates and keeps the ones that pass two checks at the Amateur's size:
//   it fits the pad and stands when left alone (nothing drifts 0.6 m in 6 s, no goblin out);
//   one ball on its best way in (a bottom leg, a keg or a rope) brings down 60% of it and 60% of its goblins;
//   and a ball on at least half of its bottom legs brings down 40% of it or more.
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
      const legs = W.filter(w => w.m === 'timber'), half = legs.filter(w => w.flat >= 0.4).length / (legs.length || 1), fits = S.half <= 34.5;
      const stand = st.drift < 0.6 && !st.out, ok = fits && stand && W[0].flat >= 0.6 && W[0].out >= 0.6 * S.goblins && half >= 0.5;      // Rhys, 17 December: it need not all fall, but a hit at the bottom should bring it down most of the time
      got.push({ tpl, seed, ok, why: !fits ? 'wide' : !stand ? 'stand' : ok ? '' : 'weak', legsHalf: half, stand: st, ways: W, sig: JSON.stringify([S.recipe.towers.map(t => t.n), S.has]) });
      console.log(`${S.id.padEnd(9)} ${ok ? 'PASS' : 'fail ' + (!fits ? 'wide' : !stand ? 'stand' : 'weak')}  ${S.count} pieces, ${S.has.lean} leaning, drift ${st.drift.toFixed(2)}, best ${W[0].m} #${W[0].i}: ${W[0].out.toFixed(1)}/${S.goblins} out ${(W[0].flat * 100).toFixed(0)}% down; bottom legs that bring 40% down: ${legs.filter(w => w.flat >= 0.4).length} of ${legs.length}`); }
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
    fs.writeFileSync(HERE + 'out/gen-summary.json', JSON.stringify({ tried: all.length, passed: pass.length, why: { wide: all.filter(g => g.why === 'wide').length, stand: all.filter(g => g.why === 'stand').length, weak: all.filter(g => g.why === 'weak').length }, by: Object.fromEntries(Object.keys(M.TEMPLATES).map(t => [t, [all.filter(g => g.tpl === t).length, pass.filter(g => g.tpl === t).length]])) }));
    console.log('tried', all.length, 'passed', pass.length, 'kept', out.length, out.map(b => b.tpl + b.seed).join(' ')); }
}
