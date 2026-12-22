// node tools/aerie/tableland/probe.mjs hole view x y [x y ...] : what is at a pixel (960x443), in the course's own axes
import { createTerrain } from '../../../src/course/terrain.js';
import { openCourse, loadCourse, viewPoses, goHole, setPose } from '../../review/page.mjs';
const [n, v, ...q] = process.argv.slice(2), { HOLES, COURSE } = await loadCourse('aerie'), h = HOLES[n - 1], { browser, page: pg } = await openCourse('aerie', { width: 960, height: 443, clean: true, init: `try{localStorage.setItem('vibegolf.course.aerie.tee','${process.env.TEE || 'eagle'}')}catch(e){}` });
await goHole(pg, +n); if (v === 'game') await pg.evaluate(() => { window.__pose = null; __advance(1); }); else await setPose(pg, viewPoses(h, createTerrain(h), COURSE)[v]);
console.log(await pg.evaluate(q => { const cam = __camera, r = new THREE.Raycaster(), w = __scene.getObjectByName('aerie'), o = []; r.far = 9000; for (let i = 0; i < q.length; i += 2) { r.setFromCamera(new THREE.Vector2(q[i] / 480 - 1, 1 - q[i + 1] / 221.5), cam); const a = r.intersectObjects([w], true).slice(0, 3).map(x => { const p = w.worldToLocal(x.point.clone()); return `${x.object.name} ${Math.round(x.distance)}m x${p.x.toFixed(0)} y${(-p.z).toFixed(0)} up${p.y.toFixed(1)}`; }); o.push(q[i] + ',' + q[i + 1] + ' ' + a.join(' | ')); } return o.join('\n'); }, q.map(Number)).catch(e => e.message));
await browser.close();
