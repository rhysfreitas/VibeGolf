// What the book needs to know about the twelve builds and the pads: node meta.mjs → builds.json
import fs from 'fs';
import './mine.js';
import './builds.js';
const M = globalThis.MINE;
// small builds stand on the near pads, the big ones anywhere
export const PAD = (S, j) => M.PADS[S.tier === 1 ? 0 : S.tier === 2 ? S.seed % 3 : S.tier === 3 ? 1 + S.seed % 3 : (S.seed + (S.set ? 1 : 0)) % 4];
const out = { pads: M.PADS.map(p => ({ id: p.id, name: p.name, x: p.x, yd: p.yd, d: p.d, y: p.y })), keg: M.KEG, rope: M.ROPE, base: M.BASE, rules: { snap: M.SNAP, keep: M.KEEP, crush: M.CRUSH, grav: M.GRAV, flat: M.FLAT, ball: M.BALL }, levels: M.LEVELS,
  gen: JSON.parse(fs.readFileSync(new URL('./out/gen-summary.json', import.meta.url))),
  builds: globalThis.BUILDS.map((b, j) => { const S = M.build(b.tpl, b.seed), w = b.ways[0], p = S.pieces[w.i], legs = b.ways.filter(q => q.leg);
    const kind = p.arm ? 'the arm itself' : (p.tag || '').startsWith('prop') ? 'the arm\'s prop' : p.m === 'keg' ? 'a keg' : p.hang !== undefined ? 'the rope' : p.tag === 'chock' ? 'the boulder\'s block' : p.tag === 'corbel' ? 'a corbel' : p.tag === 'block' || p.tag === 'log' ? 'a bottom block' : 'a bottom leg';
    return { id: S.id, tpl: b.tpl, tier: S.tier, set: S.set, name: S.name, note: S.note, kinds: S.kinds, links: S.links, pad: PAD(S, j).id, count: S.count, goblins: S.goblins, has: S.has, wide: +(S.half * 2).toFixed(0), tall: +S.tall.toFixed(0),
      weak: { kind, out: w.out, flat: w.flat, all: w.all, n: w.n }, ways: b.ways.map(q => ({ m: q.m, tag: q.tag, leg: q.leg, flat: q.flat, all: q.all, out: q.out })), good: b.ways.filter(q => q.flat >= 0.6).length, legs: [legs.filter(q => q.flat >= 0.4).length, legs.length], drift: b.stand.drift }; }) };
fs.writeFileSync(new URL('./builds.json', import.meta.url), JSON.stringify(out));
if (process.argv[1].endsWith('meta.mjs')) console.log(out.builds.map(b => `${b.id} tier ${b.tier} ${b.name} on ${b.pad}: ${b.count} pieces, ${b.goblins} goblins, ${b.wide} x ${b.tall} m, W ${b.weak.kind}`).join('\n'));
