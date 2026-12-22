// node tools/aerie/tableland/look.mjs [holes...] [--v=tee,land,green,game] [--w=960 --h=443] : quick looks in the game,
// to out/look-N-view.jpg, with what each view costs. game = the real view over the ball, as you play it.
import fs from 'fs';
import { createTerrain } from '../../../src/course/terrain.js';
import { openCourse, loadCourse, viewPoses, goHole, setPose } from '../../review/page.mjs';
const A = process.argv.slice(2), opt = (k, d) => (A.find(a => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=')[1], V = opt('v', 'game,land,green').split(','), out = new URL('./out/', import.meta.url).pathname;
const { HOLES, COURSE } = await loadCourse('aerie'), W = A.filter(a => !a.startsWith('--')).map(Number); if (!W.length) W.push(1, 2, 3, 4, 5, 6, 7, 8, 9);
const { browser, page: pg, errs } = await openCourse('aerie', { width: +opt('w', 960), height: +opt('h', 443), clean: true, init: `try{localStorage.setItem('vibegolf.course.aerie.tee','${opt('tee','eagle')}')}catch(e){}` });
for (const n of W) {
  const h = HOLES[n - 1], P = viewPoses(h, createTerrain(h), COURSE), t = Date.now(); await goHole(pg, n);
  for (const v of V) { if (v === 'game') await pg.evaluate(() => { window.__pose = null; __advance(1); }); else await setPose(pg, P[v]); await pg.screenshot({ path: `${out}look-${n}-${v}.jpg`, quality: 92, type: 'jpeg' }); }
  console.log(n, h.name, await pg.evaluate(() => { const c = {}; __scene.traverse(o => { if (o.isMesh && o.geometry.index) c[o.name || '?'] = (c[o.name || '?'] || 0) + o.geometry.index.count / 3 * (o.count || 1); }); return JSON.stringify(Object.fromEntries(Object.entries(c).filter(e => e[1] > 900).map(([k, v]) => [k, Math.round(v / 1000)]))) + ' k triangles in all'; }), Math.round((Date.now() - t) / 1000) + 's');
}
console.log('errors', JSON.stringify(errs.slice(0, 4))); await browser.close();
