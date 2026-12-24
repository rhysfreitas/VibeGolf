// Renders of the Practice Ground for an art review, served straight from the repo like page.mjs.
//   node tools/review/range.mjs [view ...] [--tag=after] [--w=844 --h=390]
// Views (default: all):
//   tee      the Range's address view, clean          lab    Coaching's view in the Swing Lab
//   short    the short-game tee (station 'short')     flight a 7 iron in flight from the tee
//   wide     back and up behind the tee line          bays   along the tee line from the left end
//   green    the 150 yd green from just short of it   screen the big screen from 200 yd out
//   labout   the Swing Lab from the range, outside    sg     the short-game area from the hedge
//   over     the whole campus from above the Academy
//   cond     the tee view with a lie and wind set (12% up, ball above the feet, sand, 20 mph from the left), the deck tilted
//   ui       the same with the lie and conditions fly-out open (not clean: checks it fits)
//   ref      a 7 iron hit in those conditions, at rest, with the faint reference tracer and the readout
//   fans     the wind wall from behind the bay, up high          deck   the tilting tee close to, tilted
//   pans     the four pans close up in the window (fairway, rough, sand, native), flat, with a 7 iron at address
//   fan      one fan tower close to, from the range
// Prints draws, triangles and a software frame time for the tee view. Writes tools/review/out/range_<view>[_tag].png;
// `python3 tools/review/sheet.py --files ...` makes a contact sheet.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { REPO, OUT } from './page.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const CLEAN = 'body *{visibility:hidden!important} canvas{visibility:visible!important}';
// fixed poses in campus coordinates (the tee station, so the world isn't slid): pos, look, fov
const POSES = {
  wide: [[-6, 9, 22], [4, 0, -90], 55],
  bays: [[-49, 1.7, 1.2], [20, 0.6, -6], 50],
  green: [[-12, 1.7, -150 * 0.9144 + 30], [16, 0, -150 * 0.9144], 40],
  screen: [[10, 2, -200 * 0.9144], [10, 22, -338], 45],
  labout: [[44, 2.2, -26], [64, 3, 0], 45],
  sg: [[-74, 1.7, -88], [-112, 0, -150], 55],
  over: [[0, 70, 75], [0, 0, -140], 55],
  fans: [[-20, 14, 30], [30, 12, -160], 60],
  deck: [[2.4, 1.25, 2.2], [0, -0.15, -0.5], 50],
  fan: [[-66, 14, -82], [-76, 19, -55], 45],
  // aerial views of the whole campus, for the Practice Ground menu's background (render at --w=1600 --h=900)
  airA: [[-40, 115, 150], [-40, 0, -110], 55],
  airB: [[-320, 95, 70], [-10, 0, -110], 50],
  airC: [[230, 85, 40], [-70, 0, -110], 50],
  airD: [[30, 75, -300], [-30, 0, 0], 55],
  airE: [[-190, 48, 95], [10, 0, -170], 55],
  airF: [[-30, 52, 120], [-30, 4, -220], 52],
  airG: [[210, 46, 40], [-40, 0, -170], 55],
  airH: [[-60, 38, 80], [40, 0, -120], 60],
  airI: [[-35, 46, 45], [-35, 2, -240], 56],
  airJ: [[-175, 44, 75], [25, 0, -175], 52],
  // more of the campus for the Practice Ground menu's rotation
  pgDrills: [[132, 11, 26], [112, 0, -30], 52],
  pgDrills2: [[86, 9, 14], [128, -1, -30], 50],
  pgPutt: [[-118, 22, 78], [-160, 0, -20], 55],
  pgPutt2: [[-80, 14, 40], [-180, 0, -40], 55],
  pgShort: [[-116, 13, -64], [-124, 0, -192], 50],
  pgShort2: [[-92, 18, -150], [-140, 0, -195], 52],
  pgLab: [[36, 6, 22], [66, 2, -6], 50],
  // close-ups of the facility's things (24 December 2026)
  zLab: [[52, 2.6, -15], [64.5, 2.6, 0], 50], zLabIn: [[61.2, 1.75, 5.2], [65.5, 1.5, -4], 65], zLabBack: [[64.3, 1.8, -4.4], [64, 1.6, 6], 68],
  zBay: [[-4.2, 1.5, 4.2], [0.6, 0.3, 0], 50], zTee: [[9, 1.7, 5.5], [-14, 0.6, 0.5], 50], zSign: [[6, 1.8, -84], [18, 1.2, -92], 45],
  zScreen: [[-22, 5, -285], [12, 20, -338], 55], zMast: [[-58, 5, -34], [-66, 14, -20], 60], zHedge: [[-62, 2, -58], [-68, 0.8, -100], 50],
  zTerr: [[82, 2.2, 3], [92, 0.6, -9], 55], zBridge: [[-120, 1.6, -64], [-128, -0.6, -73], 55], zBurn: [[-178, 1.2, -66], [-196, -1, -40], 55], zBunk: [[-131.5, 1.5, -166.5], [-136.4, -0.2, -174], 60], zShort: [[-128, 1.8, -118], [-122, 0.4, -128], 55], zGreen: [[14, 2.2, -78], [9, 0, -96], 45],
  pgAcad: [[-84, 7, 8], [-20, 3, 34], 55],
  pgRiver: [[-190, 60, 190], [-260, -10, -300], 58],
  pgTee: [[-24, 9, 11], [24, 8, -170], 58],
  // the tee line and the big screen, for My game
  myA: [[-14, 5, 16], [12, 10, -300], 50],
  myB: [[30, 3.2, 6], [-8, 9, -320], 48],
};
const args = process.argv.slice(2), flag = k => (args.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const ALL = ['tee', 'lab', 'short', 'flight', 'cond', 'ui', 'ref', 'pans', ...Object.keys(POSES)];
const views = args.filter(a => !a.startsWith('--')).length ? args.filter(a => !a.startsWith('--')) : ALL;
const tag = flag('tag') ? '_' + flag('tag') : '', W = +(flag('w') || 844), H = +(flag('h') || 390);

const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errs = [];
async function open(mode) {
  const pg = await b.newPage({ viewport: { width: W, height: H } }); pg.setDefaultTimeout(900000);
  pg.on('pageerror', e => errs.push(`${mode}: ${e.message}`));
  await pg.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: '', contentType: 'text/css' });
    const f = path.join(REPO, decodeURIComponent(u.pathname));
    try { return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); } catch (e) { return r.fulfill({ status: 404, body: '' }); }
  });
  await pg.addInitScript(() => { window.__lowq = true; try { localStorage.clear(); } catch (e) { /* off */ } });
  await pg.goto(`http://vibegolf.local/range.html?mode=${mode}`); await pg.waitForTimeout(2500);
  await pg.evaluate(() => __advance(1, 3));
  return pg;
}
const snap = (pg, v) => pg.screenshot({ path: path.join(OUT, `range_${v}${tag}.png`) });
const clean = pg => pg.addStyleTag({ content: CLEAN });

const t0 = Date.now();
let pg = await open('range');
if (views.includes('tee')) {
  const cost = await pg.evaluate(() => {
    const R = __world.renderer, info = R.info; info.autoReset = false; info.reset(); R.render(__world.scene, __world.camera);
    const calls = info.render.calls, tris = info.render.triangles; info.autoReset = true;
    const gl = R.getContext(), px = new Uint8Array(4), t = performance.now();
    for (let i = 0; i < 4; i++) { R.render(__world.scene, __world.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
    return { calls, tris, ms: Math.round((performance.now() - t) / 4), meshes: (() => { let n = 0; __world.scene.traverse(o => { if (o.isMesh || o.isSprite || o.isPoints) n++; }); return n; })() };
  });
  console.log(`tee view: ${cost.calls} draws, ${cost.meshes} objects, ${Math.round(cost.tris / 1000)}k triangles, ${cost.ms} ms a frame (software)`);
  if (process.env.TOP) console.log(await pg.evaluate(() => { const l = []; __world.scene.traverse(o => { if (!o.isMesh || !o.geometry) return; for (let q = o; q; q = q.parent) if (!q.visible) return; const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : g.isInstancedBufferGeometry ? (g._maxInstanceCount || g.instanceCount) : 1); g.computeBoundingSphere(); const c = g.boundingSphere.center; l.push([Math.round(n), o.castShadow ? 'S' : '', o.material.type || '', Math.round(c.x) + ',' + Math.round(c.z)].join(' ')); }); return l.sort((a, b) => parseInt(b) - parseInt(a)).slice(0, 16).join('\n'); }));
  const st = await clean(pg); await snap(pg, 'tee'); await st.evaluate(s => s.remove());
}
if (views.includes('flight')) {
  await pg.evaluate(() => document.querySelector('.st-ideal')?.click());
  await pg.evaluate(() => __advance(2.2, 2)); const st = await clean(pg); await snap(pg, 'flight'); await st.evaluate(s => s.remove());
  await pg.evaluate(() => __advance(8, 3));
}
const COND = { up: 12, side: 6, surface: 'sand', mph: 20, from: 270 };
if (views.some(v => ['cond', 'ui', 'ref', 'deck'].includes(v))) {
  await pg.evaluate(c => { __range.setCond(c); __advance(4, 4); }, COND);
  if (views.includes('cond')) { const st = await clean(pg); await snap(pg, 'cond'); await st.evaluate(s => s.remove()); }
  if (views.includes('ui')) { await pg.evaluate(() => document.getElementById('btnCond').click()); await pg.waitForTimeout(300); await snap(pg, 'ui');
    const fit = await pg.evaluate(() => { const s = document.getElementById('cond'); return { scroll: s.scrollHeight - s.clientHeight, top: s.getBoundingClientRect().top }; });
    console.log('fly-out: overflow', fit.scroll, 'px, top', Math.round(fit.top));
    await pg.evaluate(() => document.querySelector('#cond .x').click()); }
  if (views.includes('ref')) {
    await pg.evaluate(() => { window.__noVar = true; document.querySelector('.st-ideal')?.click(); __advance(14, 4); });
    await snap(pg, 'ref'); console.log('pictures:', await pg.evaluate(() => [...document.querySelectorAll('#pics .pv-note, #pics .pv-carry')].map(e => e.textContent).join(' | ')));
  }
}
if (views.includes('pans')) {
  const st = await clean(pg);
  for (const surface of ['fairway', 'rough', 'sand', 'desert']) {
    await pg.evaluate(c => { __range.setCond({ up: 0, side: 0, mph: 0, surface: c }); __advance(4, 4); }, surface);
    await pg.evaluate(() => {
      const c = __world.camera, R = __world.renderer;
      if (!window.__origRender) window.__origRender = R.render.bind(R);
      R.render = (s, cam) => { if (cam === c) { cam.position.set(0.55, 0.5, 0.75); cam.lookAt(0, 0, -0.15); cam.fov = 40; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); } window.__origRender(s, cam); };
      __world.aimShadows(new THREE.Vector3(0, 0, -50)); R.render(__world.scene, c);
    });
    await pg.waitForTimeout(200); await snap(pg, 'pan_' + surface);
    await pg.evaluate(() => { __world.renderer.render = window.__origRender; });
  }
  await st.evaluate(s => s.remove());
}
const poses = views.filter(v => POSES[v]);
if (poses.length) {
  const st = await clean(pg);
  for (const v of poses) {
    await pg.evaluate(([p, l, fov]) => { // the range re-places its camera every frame, so hold the pose at render time
      const c = __world.camera, R = __world.renderer;
      if (!window.__origRender) window.__origRender = R.render.bind(R);
      R.render = (s, cam) => {
        if (cam === c) {
          cam.position.set(...p); cam.lookAt(...l); cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
          s.traverse(o => { if ((o.isLine2 && o.renderOrder === 3) || (o.isSprite && o.renderOrder === 6)) o.visible = false; }); // the aim line and its marker
        }
        window.__origRender(s, cam);
      };
      __world.aimShadows(new THREE.Vector3(l[0], 0, l[2]));
      __world.renderer.render(__world.scene, c);
    }, POSES[v]);
    await pg.waitForTimeout(300); await snap(pg, v);
  }
  await st.evaluate(s => s.remove());
}
if (views.includes('short')) {
  await pg.evaluate(() => { if (window.__origRender) __world.renderer.render = window.__origRender; __world.setStation('short'); __advance(0.5); });
  const st = await clean(pg); await snap(pg, 'short'); await st.evaluate(s => s.remove());
}
await pg.close();
if (views.includes('lab')) {
  pg = await open('coach');
  await pg.evaluate(() => document.querySelector('[data-m=watch]')?.click()); await pg.waitForTimeout(500);
  await pg.evaluate(() => __advance(0.5)); await clean(pg); await snap(pg, 'lab'); await pg.close();
}
console.log('done', Math.round((Date.now() - t0) / 1000) + 's', 'errors', JSON.stringify(errs));
await b.close();
