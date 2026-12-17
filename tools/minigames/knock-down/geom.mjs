// The drawn plan and profile: the ground along each pad's line and the stock flight to its weak point → geom.json
import fs from 'fs';
import './mine.js';
import { simulate } from '../../../src/physics.js';
import { toolBall } from '../../../src/minigames/aim.js';
import { CLUBS } from '../../../src/minigames/shape-it-logic.js';
const M = globalThis.MINE, fly = b => simulate(b, { groundAt: () => -90, flightOnly: true }).pts;
const hAt = (P, D) => { for (let j = 1; j < P.length; j++) { const a = Math.hypot(P[j - 1].p[0], P[j - 1].p[2]), b = Math.hypot(P[j].p[0], P[j].p[2]); if (b >= D) { const f = (D - a) / ((b - a) || 1); return P[j - 1].p[1] + (P[j].p[1] - P[j - 1].p[1]) * f; } } return -1e9; };
const out = { pads: [], spires: M.SPIRES };
for (const p of M.PADS) { const S = M.sized(M.STRUCTS[M.ON[p.id]], 1), [x, y, z] = M.toWorld(p, S.weak.at), D = Math.hypot(x, z), hla = Math.atan2(x, -z) * 180 / Math.PI; let ci = -1, best = 1e9;
  for (let i = 0; i < CLUBS.length; i++) { const h = hAt(fly(toolBall(CLUBS[i], 1, hla)), D); if (h >= y - 0.3 && h - y < best) { best = h - y; ci = i; } }
  let lo = 0.3, hi = 1, k = 1; if (best > 0.3) for (let it = 0; it < 18; it++) { k = (lo + hi) / 2; if (hAt(fly(toolBall(CLUBS[ci], k, hla)), D) > y) hi = k; else lo = k; }
  const P = fly(toolBall(CLUBS[ci], k, hla)), path = []; for (let j = 0; j < P.length; j += 5) { const r = Math.hypot(P[j].p[0], P[j].p[2]); path.push([+r.toFixed(1), +P[j].p[1].toFixed(1)]); if (r > D) break; }
  const prof = []; for (let r = 0; r <= 230; r += 1) prof.push(+M.ground(x / D * r, z / D * r).toFixed(1));
  const hgt = Math.max(...S.pieces.map(q => q.pos[1] + q.size[1] / 2)), wid = Math.max(...S.pieces.map(q => q.pos[0] + q.size[0] / 2)) - Math.min(...S.pieces.map(q => q.pos[0] - q.size[0] / 2));
  out.pads.push({ id: p.id, name: p.name, n: p.n, x: p.x, d: p.d, yd: p.yd, y: p.y, hw: p.hw, hd: p.hd, on: S.id, sname: S.name, note: S.note, weak: S.weak, knockers: S.knockers, club: CLUBS[ci].id, k: +k.toFixed(2), path, prof, D: +D.toFixed(1), hgt: +hgt.toFixed(1), wid: +wid.toFixed(1), apex: Math.max(...P.map(q => q.p[1])) }); }
out.ground = []; for (let d = -10; d <= 240; d += 2) { const row = []; for (let x = -130; x <= 130; x += 2) row.push(+M.ground(x, -d).toFixed(1)); out.ground.push(row); }
fs.writeFileSync(new URL('./geom.json', import.meta.url), JSON.stringify(out)); console.log(out.pads.map(p => `${p.n} ${p.name} ${p.yd} yd ${p.y} m ${p.sname} ${p.wid}x${p.hgt} ${p.club}@${p.k}`).join('\n'));
