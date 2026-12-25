// node tools/moonfall/lie.mjs hole:x,z:lie ... [--w= --h=]  the player's own view of a ball lying at a spot of the hole's frame: out/lie-N-K.jpg
import { createTerrain } from '../../src/course/terrain.js';
import { openCourse, goHole, loadCourse } from '../review/page.mjs';
const A = process.argv.slice(2), o = (k, d) => +(A.find(a => a.startsWith(`--${k}=`)) || `=${d}`).split('=')[1], { browser, page, errs } = await openCourse('moonfall', { width: o('w', 844), height: o('h', 390) }); const { HOLES } = await loadCourse('moonfall'); let k = 0;
for (const a of A.filter(a => !a.startsWith('--'))) { const [n, p, lie] = a.split(':'), [x, z] = p.split(',').map(Number); await goHole(page, +n); console.log(a, await page.evaluate(([x, z, lie, y]) => { __state.ball.set(x, y, z); __state.lie = lie; __state.strokes = 1; __nextLie(); for (let i = 0; i < 40; i++) __advance(0.1); return __state.phase; }, [x, z, lie, createTerrain(HOLES[n - 1]).groundAt(x, z)])); await page.screenshot({ path: new URL(`./out/lie-${n}-${++k}.jpg`, import.meta.url).pathname, quality: 92, type: 'jpeg' }); }
console.log('errors', JSON.stringify(errs)); await browser.close();
