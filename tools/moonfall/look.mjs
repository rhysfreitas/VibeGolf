// node tools/moonfall/look.mjs [holes...] [--v=game,tee,land,green] [--w=960 --h=443] [--pose=x,y,up,lookx,looky,lookup,fov --name=n]
// pictures in the game, to out/look-N-view.jpg. --pose: land axes (up: over the ground; the look point's is a height).
import fs from 'node:fs';
import { createTerrain } from '../../src/course/terrain.js';
import { frameMath } from '../../src/course/cavern.js';
import { openCourse, loadCourse, viewPoses, goHole, setPose } from '../review/page.mjs';
const A = process.argv.slice(2), opt = (k, d) => (A.find(a => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=')[1], V = opt('v', 'game,land,green').split(','), out = new URL('./out/', import.meta.url).pathname; fs.mkdirSync(out, { recursive: true });
const { HOLES, COURSE } = await loadCourse('moonfall'), W = A.filter(a => !a.startsWith('--')).map(Number); if (!W.length) W.push(1, 2, 3, 4, 5, 6, 7, 8, 9);
const { browser, page: pg, errs } = await openCourse('moonfall', { width: +opt('w', 960), height: +opt('h', 443), clean: opt('ui', '0') === '0' }); pg.on('console', m => { if (/error|warn/i.test(m.type()) && !/GPU stall/.test(m.text())) console.log(m.text().slice(0, 1500)); });
for (const n of W) {
  const h = HOLES[n - 1], t = createTerrain(h), P = viewPoses(h, t, COURSE), { toHole } = frameMath(h.frame), K = COURSE.moon3d; await goHole(pg, n);
  const mine = A.filter(a => a.startsWith('--pose=')).map((a, i) => { const [x, y, up, u, v, w, f] = a.slice(7).split(',').map(Number), p = toHole(x, y), q = toHole(u, v), b = h.frame.base; return ['p' + (i + 1), { pos: [p[0], K.hAt(n - 1, x, y) + up - b, p[1]], look: [q[0], w - b, q[1]], fov: f || 60 }]; });
  for (const [v, po] of [...V.filter(Boolean).map(v => [v, P[v]]), ...mine]) { if (v === 'game') await pg.evaluate(() => { window.__pose = null; __advance(1); }); else await setPose(pg, po); await pg.evaluate(() => { __advance(0); __advance(0); }); await pg.screenshot({ path: `${out}look-${n}-${v}.jpg`, quality: 92, type: 'jpeg' }); }
  console.log(n, h.name, await pg.evaluate(() => { window.__pose = null; __advance(0.1); const c = __camera, F = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); let d = 0, t = 0; const k = {}; __scene.traverseVisible(o => { if (o.isMesh && o.geometry.index && (!o.frustumCulled || F.intersectsObject(o))) { d++; const q = o.geometry.index.count / 3 * (isFinite(o.geometry.instanceCount) ? o.geometry.instanceCount : 1); t += q; const m = (o.name || '?').split(' ')[0]; k[m] = (k[m] || 0) + Math.round(q / 1000); } }); return `tee view: ${d} draws, ${Math.round(t / 1000)}k triangles ${JSON.stringify(k)}`; }));
}
console.log('errors', JSON.stringify(errs.slice(0, 4)).slice(0, 1500)); await browser.close();
