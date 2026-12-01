// The drills green's plan data, from src/putting/drills-green.js, for plan.py (the plan book on white pages).
//   node tools/putting/plan-data.mjs > /tmp/drills.json && python3 tools/putting/plan.py /tmp/drills.json out.pdf
import * as D from '../../src/putting/drills-green.js';
import { restSlope } from '../../src/putting/green-speed.js';

const step = 0.25, xs = [], zs = [];
for (let x = -26; x <= 26 + 1e-9; x += step) xs.push(+x.toFixed(2));
for (let z = -19; z <= 19 + 1e-9; z += step) zs.push(+z.toFixed(2));
// the first plan's layout: the Tour shape with both drills up, at the three strengths (and Flat)
const both = ['lane', 'circles'];
const SH = { flat: D.namedShape('flat', 'tour', both), gentle: D.namedShape('tour', 'gentle', both), tour: D.namedShape('tour', 'tour', both), wild: D.namedShape('tour', 'wild', both) };
const CUPS = D.CUPS;
const shapes = {};
for (const [id, P] of Object.entries(SH)) {
  const H = zs.map(z => xs.map(x => (D.onDeck(x, z) ? +D.heightAt(x, z, P).toFixed(4) : null)));
  const S = zs.map(z => xs.map(x => (D.inside(x, z) ? +(D.slopeAt(x, z, P).s * 100).toFixed(2) : null)));
  shapes[id] = { id, name: id === 'flat' ? 'Flat' : D.SEVERITY[id].name, maxStimp: P.maxStimp, H, S, maxOff: +(P.maxSlope * 100).toFixed(1),
    cups: CUPS.map(c => +(D.slopeAt(c.x, c.z, P).s * 100).toFixed(1)), rest: +(restSlope(P.maxStimp) * 100).toFixed(1) };
}
const outline = [], collar = [];
for (let i = 0; i <= 360; i++) { const t = i * Math.PI / 180, r = D.edgeRadius(t); outline.push([r * Math.cos(t), r * Math.sin(t)]); collar.push([(r + D.COLLAR) * Math.cos(t), (r + D.COLLAR) * Math.sin(t)]); }
const section = (pts, P) => pts.map(([x, z]) => (D.onDeck(x, z) ? D.heightAt(x, z, P) : null));
const FEATURES = { hump: { x: 5, z: 3 }, valley: { x: 7, z: -11 }, tier: { x: 12, lean: Math.tan(10 * Math.PI / 180), w: 3.2 } };
const A = [], B = [];
for (let x = -26; x <= 26; x += 0.1) A.push([x, 3]);                     // A–A: west to east through the hump, cup 4 and the tier
for (let z = -19; z <= 19; z += 0.1) B.push([7, z]);                     // B–B: north to south through the valley and below the hump
console.log(JSON.stringify({
  xs, zs, shapes, outline, collar, area: D.area(), site: D.SITE, lane: D.LANE, rings: D.RINGS, circles: D.CIRCLES, features: FEATURES, cups: CUPS,
  sections: { A: { pts: A, h: section(A, SH.tour), g: A.map(([x, z]) => D.surfaceAt(x, z)) }, B: { pts: B, h: section(B, SH.tour), g: B.map(([x, z]) => D.surfaceAt(x, z)) } },
}));
