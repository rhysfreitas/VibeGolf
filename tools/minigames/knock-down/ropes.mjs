// How reliable is the rope? Twelve balls through each rope of each build that has one.
import { hit } from './try.mjs'; import './builds.js';
const M = globalThis.MINE, SH = []; for (const [sp, deg] of [[18.8, 37], [19.8, 24], [22, 18], [20.5, 30]]) for (const du of [-0.7, 0, 0.7]) SH.push([sp, deg, du]);
for (const b of globalThis.BUILDS) { const S = M.sized(M.build(b.tpl, b.seed), M.LEVELS[1]); for (const p of S.pieces.filter(q => q.m === 'load')) { const r = hit(S, p.i, SH); console.log(`${S.id} rope at u ${p.pos[0].toFixed(0)}: ${r.out.toFixed(1)} of ${S.goblins} out, ${(r.flat * 100).toFixed(0)}% down, cleared ${r.all} of ${r.n}`); } }
