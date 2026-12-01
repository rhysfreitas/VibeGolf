// The drills green's plan data, from src/putting/drills-green.js, for plan.py (the plan book on white pages).
//   node tools/putting/plan-data.mjs > /tmp/drills.json && python3 tools/putting/plan.py /tmp/drills.json out.pdf
import * as D from '../../src/putting/drills-green.js';
import { restSlope } from '../../src/putting/green-speed.js';

const step = 0.25, xs = [], zs = [];
for (let x = -26; x <= 26 + 1e-9; x += step) xs.push(+x.toFixed(2));
for (let z = -19; z <= 19 + 1e-9; z += step) zs.push(+z.toFixed(2));
const shapes = {};
for (const [id, P] of Object.entries(D.SHAPES)) {
  const H = zs.map(z => xs.map(x => (D.onDeck(x, z) ? +D.heightAt(x, z, P).toFixed(4) : null)));
  const S = zs.map(z => xs.map(x => (D.inside(x, z) ? +(D.slopeAt(x, z, P).s * 100).toFixed(2) : null)));
  let maxOff = 0;
  for (let i = 0; i < zs.length; i++) for (let j = 0; j < xs.length; j++) {
    const x = xs[j], z = zs[i]; if (!D.inside(x, z)) continue;
    if (Math.abs(x - (D.FEATURES.tier.x + D.FEATURES.tier.lean * z)) < D.FEATURES.tier.w * 0.7) continue;
    maxOff = Math.max(maxOff, S[i][j]);
  }
  shapes[id] = { ...P, H, S, maxOff, cups: D.CUPS.map(c => +(D.slopeAt(c.x, c.z, P).s * 100).toFixed(1)), rest: +(restSlope(P.maxStimp) * 100).toFixed(1) };
}
const outline = [], collar = [];
for (let i = 0; i <= 360; i++) { const t = i * Math.PI / 180, r = D.edgeRadius(t); outline.push([r * Math.cos(t), r * Math.sin(t)]); collar.push([(r + D.COLLAR) * Math.cos(t), (r + D.COLLAR) * Math.sin(t)]); }
const section = (pts, P) => pts.map(([x, z]) => (D.onDeck(x, z) ? D.heightAt(x, z, P) : null));
const A = [], B = [];
for (let x = -26; x <= 26; x += 0.1) A.push([x, 3]);                     // A–A: west to east through the hump, cup 4 and the tier
for (let z = -19; z <= 19; z += 0.1) B.push([7, z]);                     // B–B: north to south through the valley and below the hump
console.log(JSON.stringify({
  xs, zs, shapes, outline, collar, area: D.area(), site: D.SITE, lane: D.LANE, rings: D.RINGS, circles: D.CIRCLES, features: D.FEATURES, cups: D.CUPS,
  sections: { A: { pts: A, h: section(A, D.SHAPES.tour), g: A.map(([x, z]) => D.surfaceAt(x, z)) }, B: { pts: B, h: section(B, D.SHAPES.tour), g: B.map(([x, z]) => D.surfaceAt(x, z)) } },
}));
