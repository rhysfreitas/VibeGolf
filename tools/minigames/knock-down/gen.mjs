// Makes builds and keeps the ones that pass the checks at the Amateur's size:
//   it fits the pad and stands when left alone (nothing drifts 0.6 m in 6 s, no goblin out);
//   one ball on its best way in (a bottom leg, a corbel, a block under a boulder, a keg or a rope) brings down 60% of it and
//   60% of its goblins (a tier-1 build: 70%, and that ball clears it outright at least once in two; tiers 3 and 4: half);
//   a ball on at least half of its towers' bottom legs brings down 40% of it or more;
//   its skyline is not level (tier 2 and up: its lowest quarter is under 60% of its highest point).
// Then the sameness check picks from the passes: no two with the same parts joined the same way in the same order, none whose
// skyline is within 10% of another of its tier, and one boulder chute a tier.
//   ONLY=s1,s3,set node gen.mjs [seeds] & ONLY=s2,s4 node gen.mjs [seeds]   → out/gen-<template>.json
//   node gen.mjs pick 0 & node gen.mjs pick 1 ; node gen.mjs pick merge   (SKIP=s3-1 leaves out a build that passed but plays badly in the game)     → builds.js (three of each tier and the set pieces, every way in tested with six balls)
import fs from 'fs';
import './mine.js';
const M0 = globalThis.MINE;
import { stands, ways, hit } from './try.mjs';
const TAG = M0.ACTIVE === 'mine' ? '' : M0.ACTIVE + '-', BFILE = M0.ACTIVE === 'mine' ? 'builds.js' : 'builds-' + M0.ACTIVE + '.js';
const M = globalThis.MINE, HERE = new URL('.', import.meta.url).pathname, A = M.LEVELS[1], TPL = Object.keys(M.TEMPLATES);
const SIX = [[18.8, 37, -0.6], [19, 39, 0.6], [19.8, 24, -0.6], [19.8, 24, 0.6], [22, 18, -0.6], [22, 18, 0.6]];
const score = (S, w) => w.out / S.goblins + w.flat;
const level = S => { const s = S.sky.slice().sort((a, b) => a - b), top = s[15]; return (s[0] + s[1] + s[2] + s[3]) / 4 / top; };
const skyDist = (a, b) => { const ma = Math.max(...a), mb = Math.max(...b), d = f => a.reduce((t, v, i) => t + Math.abs(v / ma - f(i) / mb), 0) / 16; return Math.min(d(i => b[i]), d(i => b[15 - i])); };
if (process.argv[2] !== 'pick') { const N = +(process.argv[2] || 8);
  for (const tpl of TPL.filter(t => !process.env.ONLY || process.env.ONLY.split(',').includes(t))) { const got = [];
    for (let seed = 1; seed <= (tpl === 'set' ? (M.THEMES[M.ACTIVE].sets === 'yard' ? 6 : 3) : tpl === 'arm' ? 18 : tpl === 's4' && process.env.N4 ? +process.env.N4 : N); seed++) { let S; try { S = M.sized(M.build(tpl, seed), A); } catch (e) { console.log(tpl + seed, 'no build'); continue; }
      const st = stands(S), W = ways(S).map(p => ({ i: p.i, m: p.m, tag: p.tag, leg: !!p.side, hung: p.hang !== undefined, ...hit(S, p.i) })).sort((a, b) => score(S, b) - score(S, a));
      const legs = W.filter(w => w.leg), half = legs.filter(w => w.flat >= 0.4).length / (legs.length || 1), fits = S.half <= 34.5, t1 = S.tier === 1, flatSky = S.tier > 1 && level(S) > 0.6;
      const stand = st.drift < 0.6 && !st.out, strong = W.length && W[0].flat >= [0, 0.7, 0.6, 0.5, 0.5][S.tier] && W[0].out >= (S.tier > 2 ? 0.5 : 0.6) * S.goblins && half >= 0.5 && (!t1 || W[0].all >= 1), ok = fits && stand && strong && !flatSky;
      const why = !fits ? 'wide' : !stand ? 'stand' : !strong ? 'weak' : flatSky ? 'level' : '';
      got.push({ tpl, seed, ok, why, arm: (S.has.arm[0] || '').split(':')[0], tier: S.tier, legsHalf: half, stand: st, ways: W, sky: S.sky, sig: S.kinds.join() + '|' + S.links.join() });
      console.log(`${S.id.padEnd(5)} ${(ok ? 'PASS' : 'fail ' + why).padEnd(10)} ${S.name.padEnd(30)} ${S.count} pieces, drift ${st.drift.toFixed(2)}${stand ? '' : ' (' + st.what + ')'}, best ${W[0] ? (W[0].tag || W[0].m) + ': ' + W[0].out.toFixed(1) + '/' + S.goblins + ' out ' + (W[0].flat * 100).toFixed(0) + '% down' : 'none'}; legs that work ${legs.filter(w => w.flat >= 0.4).length} of ${legs.length}`); }
    fs.writeFileSync(HERE + 'out/gen-' + TAG + tpl + '.json', JSON.stringify(got)); }
} else {
  const all = TPL.flatMap(t => JSON.parse(fs.readFileSync(HERE + 'out/gen-' + TAG + t + '.json'))), SKIP = (process.env.SKIP || '').split(','), pass = all.filter(g => g.ok && !SKIP.includes(g.tpl + '-' + g.seed)), pick = [], part = process.argv[3]; let same = 0;
  for (const tpl of TPL) { const mine = []; for (const g of pass.filter(q => q.tpl === tpl)) { if (mine.length >= 3) break; if (tpl !== 'set' && (pick.concat(mine).some(p => p.sig === g.sig) || mine.some(p => skyDist(p.sky, g.sky) < 0.1) || (g.sig.includes('chute') && mine.some(p => p.sig.includes('chute'))) || (tpl === 'arm' && mine.some(p => p.arm === g.arm)))) { same++; continue; } mine.push(g); } pick.push(...mine); }
  if (part === 'dry') { console.log(pick.map(g => g.tpl + '-' + g.seed + ' ' + g.sig).join('\n'), '\ntoo alike', same); process.exit(0); }
  if (part !== 'merge') { const out = pick.map((g, j) => { if (j % 2 !== +part) return null; const S = M.sized(M.build(g.tpl, g.seed), A), W = ways(S).map(p => ({ i: p.i, m: p.m, tag: p.tag, leg: !!p.side, hung: p.hang !== undefined, ...hit(S, p.i, SIX) })).sort((a, b) => score(S, b) - score(S, a));
      console.log(`${S.id.padEnd(5)} ${S.name.padEnd(30)} W ${W[0].tag || W[0].m}: ${W[0].out.toFixed(1)}/${S.goblins} out, ${(W[0].flat * 100).toFixed(0)}% down, cleared ${W[0].all}/6; ways that bring 60% down: ${W.filter(w => w.flat >= 0.6).length} of ${W.length}`);
      return { tpl: g.tpl, seed: g.seed, weak: W[0].i, ways: W, stand: g.stand }; });
    fs.writeFileSync(HERE + 'out/pick-' + TAG + part + '.json', JSON.stringify(out)); }
  else { const P = [0, 1].map(k => JSON.parse(fs.readFileSync(HERE + 'out/pick-' + TAG + k + '.json'))), out = pick.map((g, j) => P[j % 2][j]);
    fs.writeFileSync(HERE + BFILE, '// The builds gen.mjs kept (don\'t hand-edit): template (s1 to s4 by size, set = hand-made), seed, the way in a ball does most on, and every way in tested with six balls.\n(typeof window !== \'undefined\' ? window : globalThis)[' + JSON.stringify(M0.ACTIVE === 'mine' ? 'BUILDS' : 'BUILDS_' + M0.ACTIVE) + '] = ' + JSON.stringify(out) + ';\n');
    const why = {}; for (const g of all) if (g.why) why[g.why] = (why[g.why] || 0) + 1; const stood = {}; for (const g of all) if (g.why === 'stand') stood[g.stand.what] = (stood[g.stand.what] || 0) + 1;
    fs.writeFileSync(HERE + 'out/gen-' + TAG + 'summary.json', JSON.stringify({ tried: all.length, passed: pass.length, same, why, stood, by: Object.fromEntries(TPL.map(t => [t, [all.filter(g => g.tpl === t).length, pass.filter(g => g.tpl === t).length]])) }));
    console.log('tried', all.length, 'passed', pass.length, 'too alike', same, JSON.stringify(why), JSON.stringify(stood), 'kept', out.length, out.map(b => b.tpl + '-' + b.seed).join(' ')); }
}
