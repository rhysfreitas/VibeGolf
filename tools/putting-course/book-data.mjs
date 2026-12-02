// The plan book's data: the picked ground sampled every 0.5 m, the cups, the three routings and the checks' results
// (out/check.json from check.mjs, which must be run first).
//   node tools/putting-course/check.mjs && node tools/putting-course/book-data.mjs > /tmp/book.json && python3 tools/putting-course/book.py /tmp/book.json book.pdf
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as LF from './landforms.mjs';
import { field } from './field.mjs';
import { CUPS, ROUTINGS, LAYOUT, VMAX, STIMP } from './holes.mjs';
import { restSlope } from '../../src/putting/green-speed.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const F = field(LAYOUT), L = F.L, S = LF.SITE, step = 0.5, xs = [], zs = [];
for (let x = S.x0; x <= S.x1 + 1e-9; x += step) xs.push(+x.toFixed(2));
for (let z = S.z0; z <= S.z1 + 1e-9; z += step) zs.push(+z.toFixed(2));
const H = zs.map(z => xs.map(x => +(F.groundAt(x, z) ?? 0).toFixed(3)));
const In = zs.map(z => xs.map(x => (F.edgeAt(x, z) > 0 ? 1 : 0)));
const check = JSON.parse(fs.readFileSync(path.join(HERE, 'out/check.json')));
console.log(JSON.stringify({
  xs, zs, step, H, In, terrace: LF.TERRACE, hedge: LF.HEDGE_PATH, outline: L.outline, burn: L.burn, bridges: L.bridges,
  labels: L.labels, name: L.name, area: L.area, cups: CUPS, routings: ROUTINGS, check, vmax: VMAX, stimp: STIMP,
  rest: { 8: restSlope(8), 9: restSlope(9), 10: restSlope(10) },
}));
