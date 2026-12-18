// What the book needs to know about the twelve builds and the pads: node meta.mjs → builds.json
import fs from 'fs';
import './mine.js';
import './builds.js';
const M = globalThis.MINE, KIND = { timber: 'a leg', keg: 'a keg', load: 'the rope' };
const out = { pads: M.PADS.map(p => ({ id: p.id, name: p.name, x: p.x, yd: p.yd, d: p.d, y: p.y })), keg: M.KEG, rope: M.ROPE, base: M.BASE, rules: { snap: M.SNAP, keep: M.KEEP, crush: M.CRUSH, grav: M.GRAV, flat: M.FLAT, ball: M.BALL }, levels: M.LEVELS,
  gen: JSON.parse(fs.readFileSync(new URL('./out/gen-summary.json', import.meta.url))),
  builds: globalThis.BUILDS.map((b, j) => { const S = M.build(b.tpl, b.seed), w = b.ways[0], p = S.pieces[w.i];
    return { id: S.id, tpl: b.tpl, name: S.name, note: S.note, pad: M.PADS[j % 4].id, count: S.count, goblins: S.goblins, has: S.has, wide: +(S.half * 2).toFixed(0), tall: +S.tall.toFixed(0), towers: S.recipe.towers.map(t => t.n),
      weak: { kind: KIND[w.m], where: w.m === 'timber' ? (p.storey ? 'a first-floor leg, over the rock' : 'a ground-floor leg') : w.m === 'keg' ? 'a keg' : 'the rope', out: w.out, flat: w.flat, all: w.all, n: w.n },
      ways: b.ways.map(q => ({ m: q.m, flat: q.flat, all: q.all, out: q.out })), good: b.ways.filter(q => q.flat >= 0.6).length, drift: b.stand.drift }; }) };
fs.writeFileSync(new URL('./builds.json', import.meta.url), JSON.stringify(out));
console.log(out.builds.map(b => `${b.id} ${b.name} on ${b.pad}: ${b.count} pieces, ${b.goblins} goblins, ${b.wide} x ${b.tall} m, W ${b.weak.where}`).join('\n'));
