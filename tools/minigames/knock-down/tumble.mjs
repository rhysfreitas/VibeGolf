// A tumble for the pictures: node tumble.mjs NAME STRUCT PAD speed angle [u h w] [t1,t2,...]  → out/poses-NAME.js (frames of the pad's structure)
// The ball is aimed at the structure's weak point unless a point is given; times are seconds after the ball meets that point.
import fs from 'fs';
import { createSim } from './sim.mjs';
const M = globalThis.MINE, [name, sid, pad, sp = 27, deg = 44, u, h, w, ts = '0,0.35,0.9,1.8,6'] = process.argv.slice(2);
const S = M.sized(M.STRUCTS[sid], 1), at = u !== undefined && u !== '-' ? [+u, +h, +w] : S.weak.at, r = deg * Math.PI / 180, vy = -sp * Math.sin(r), vz = sp * Math.cos(r), T = 0.45;
const b = createSim(S); b.fire([at[0], at[1] - vy * T + 0.5 * 9.81 * T * T, at[2] - vz * T], [0, vy, vz]);
const times = ts.split(',').map(Number), frames = []; let k = 0;
frames.push(b.poses()); for (let i = 0; i < 12 * 90 && k < times.length; i++) { b.step(); if (b.time >= T + times[k] - 1e-6) { b.judge(); frames.push(b.poses()); k++; } }
b.judge(); console.log(name, sid, 'out', S.knockers - b.left().length, '/', S.knockers, b.items.filter(i => i.p.m === 'knocker').map(i => i.why || '-').join(','));
fs.writeFileSync(new URL('./out/poses-' + name + '.js', import.meta.url), 'window.POSES=' + JSON.stringify({ pad, struct: sid, times, frames }) + ';');
