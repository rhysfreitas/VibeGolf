// Sample shapes of the drills green for the shapes sheet (shapes.py): random shapes, one shape at three strengths,
// the named shapes, and the drills calling the lane and the circles.
//   node tools/putting/shapes-data.mjs > /tmp/shapes.json && python3 tools/putting/shapes.py /tmp/shapes.json out.pdf
import * as D from '../../src/putting/drills-green.js';

const step = 0.4, xs = [], zs = [];
for (let x = -26; x <= 26 + 1e-9; x += step) xs.push(+x.toFixed(2));
for (let z = -19; z <= 19 + 1e-9; z += step) zs.push(+z.toFixed(2));
const NAMES = { mound: h => (h > 0 ? 'crown' : 'bowl'), ridge: h => (h > 0 ? 'spine' : 'swale'), tier: () => 'tier', shelf: () => 'shelf' };
const panel = (S, title) => ({
  title, severity: S.severity, drills: S.drills, seed: S.seed,
  pieces: S.pieces.filter(f => f.k !== 'tilt').map(f => NAMES[f.k](f.h)),
  H: zs.map(z => xs.map(x => (D.onDeck(x, z) ? +D.heightAt(x, z, S).toFixed(3) : null))),
  F: zs.map(z => xs.map(x => (D.inside(x, z) && D.isFace(x, z, S) ? 1 : 0))),
  cups: S.cups, maxSlope: +(S.maxSlope * 100).toFixed(1),
  cupMax: +(Math.max(...S.cups.map(c => D.slopeAt(c[0], c[1], S).s)) * 100).toFixed(1),
});
const random = [], strengths = [], named = [];
const recent = [];
for (let seed = 1; seed <= 12; seed++) { const S = D.makeShape({ seed, severity: 'tour', recent: recent.slice(-3) }); recent.push(S); random.push(panel(S, `Shuffle ${seed}`)); }
for (const seed of [4, 7, 10]) for (const sev of ['gentle', 'tour', 'wild']) strengths.push(panel(D.makeShape({ seed, severity: sev }), `Shuffle ${seed} · ${D.SEVERITY[sev].name}`));
for (const id of D.NAMED_IDS) named.push(panel(D.namedShape(id, 'tour'), D.namedShape(id, 'tour').name));
named.push(panel(D.makeShape({ seed: 7, severity: 'tour', drill: 'pace' }), 'Pace ladder called on Shuffle 7'));
named.push(panel(D.makeShape({ seed: 7, severity: 'tour', drill: 'circle' }), 'Make circle called on Shuffle 7'));
const outline = [], collar = [];
for (let i = 0; i <= 360; i += 2) { const t = i * Math.PI / 180, r = D.edgeRadius(t); outline.push([r * Math.cos(t), r * Math.sin(t)]); collar.push([(r + D.COLLAR) * Math.cos(t), (r + D.COLLAR) * Math.sin(t)]); }
console.log(JSON.stringify({ xs, zs, outline, collar, lane: D.LANE, rings: D.RINGS, circles: D.CIRCLES, severity: D.SEVERITY, random, strengths, named }));
