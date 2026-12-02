// The three landform layouts sampled for options.py (the options sheet on white pages).
//   node tools/putting-course/options-data.mjs > /tmp/pc.json && python3 tools/putting-course/options.py /tmp/pc.json out.pdf
import * as LF from './landforms.mjs';
import { restSlope, flatRoll } from '../../src/putting/green-speed.js';

const step = +(process.env.STEP || 0.5), xs = [], zs = [];
for (let x = LF.SITE.x0; x <= LF.SITE.x1 + 1e-9; x += step) xs.push(+x.toFixed(2));
for (let z = LF.SITE.z0; z <= LF.SITE.z1 + 1e-9; z += step) zs.push(+z.toFixed(2));
const out = { xs, zs, step, site: LF.SITE, terrace: LF.TERRACE, hedge: LF.HEDGE_PATH, layouts: {},
  rest: { 8: restSlope(8), 9: restSlope(9), 10: restSlope(10) }, roll6: { 8: flatRoll(6, 8), 10: flatRoll(6, 10) } };
for (const id of LF.IDS) {
  const L = LF.layout(id);
  const H = zs.map(z => xs.map(x => +L.heightAt(x, z).toFixed(3)));
  const In = zs.map(z => xs.map(x => (L.inside(x, z) ? 1 : 0)));
  out.layouts[id] = { id, name: L.name, short: L.short, blurb: L.blurb, H, In, outline: L.outline, area: L.area, burn: L.burn,
    bridges: L.bridges, labels: L.labels, ridge: L.ridge.pts, bowl: L.bowl, section: L.section,
    sec: (() => { const [[ax, az], [bx, bz]] = L.section, n = Math.round(Math.hypot(bx - ax, bz - az) / 0.25); return Array.from({ length: n + 1 }, (_, i) => { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; return [+(i * 0.25).toFixed(2), +L.heightAt(x, z).toFixed(3), L.inside(x, z) ? 1 : 0]; }); })() };
}
console.log(JSON.stringify(out));
