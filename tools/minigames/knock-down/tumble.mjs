// A tumble for the pictures: node tumble.mjs NAME BUILD PAD speed angle [piece index | -] [t1,t2,...] [level]  → out/poses-NAME.js
// The ball is aimed at the build's best way in (builds.js) unless a piece is given; times are seconds after the ball gets there.
import fs from 'fs';
import { createSim } from './sim.mjs';
import './builds.js';
import './mine.js';
if (globalThis.MINE.ACTIVE !== 'mine') { await import('./builds-' + globalThis.MINE.ACTIVE + '.js'); globalThis.BUILDS = globalThis['BUILDS_' + globalThis.MINE.ACTIVE]; }
const M = globalThis.MINE, [name, bid, pad, sp = 20, deg = 30, pi = '-', ts = '0,0.35,0.9,1.8,6', lv = 'amateur'] = process.argv.slice(2);
const m = bid.match(/^([a-z0-9]+)-(\d+)$/), S = M.sized(M.build(m[1], +m[2]), M.LEVELS.find(l => l.id === lv)), B = globalThis.BUILDS.find(q => q.tpl === m[1] && q.seed === +m[2]);
const at = pi === 'basket' ? M.aimAt(S, S.pieces.find(p => p.arm).i, true) : pi === 'arm' ? M.aimAt(S, S.pieces.find(p => p.arm).i) : pi === 'prop' ? M.aimAt(S, S.pieces.find(p => p.tag && p.tag.startsWith('prop')).i) : M.aimAt(S, pi === '-' ? B.weak : +pi), r = deg * Math.PI / 180, vy = -sp * Math.sin(r), vz = sp * Math.cos(r), T = 0.45;
const b = createSim(S); b.fire([at[0], at[1] - vy * T + 0.5 * 9.81 * T * T, at[2] - vz * T], [0, vy, vz]);
const times = ts.split(',').map(Number), frames = []; let k = 0;
frames.push(b.poses()); for (let i = 0; i < 12 * 90 && k < times.length; i++) { b.step(); if (b.time >= T + times[k] - 1e-6) { b.judge(); frames.push(b.poses()); k++; } }
b.judge(); console.log(name, bid, 'out', S.goblins - b.left().length, '/', S.goblins, b.items.filter(i => i.p.m === 'goblin').map(i => i.why || '-').join(','), (b.flat() * 100).toFixed(0) + '% down');
fs.writeFileSync(new URL('./out/poses-' + name + '.js', import.meta.url), 'window.POSES=' + JSON.stringify({ pad, build: bid, lv, times, frames }) + ';');
