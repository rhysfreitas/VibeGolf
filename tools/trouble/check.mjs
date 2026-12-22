// Trouble Shooters: headless renders and a play check of each scene (no server needed; served from the repo).
//   node tools/trouble/check.mjs [greenkeeper] [wildfire] [dam] [--w=844 --h=390] [--screen=9x12 (a projector: distance x width, ft)] [--only=start,play,trouble,shot,end,wide]
// (wide and end can't share a run: the ending leaves the game over)
// Writes tools/review/out/trouble_<scene>_<view>.png and prints the draw cost, an Ideal shot at every spot
// (it must land on it) and what a shot at a spot with trouble does.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { REPO, OUT } from '../review/page.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const args = process.argv.slice(2), flag = k => (args.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const scenes = args.filter(a => !a.startsWith('--')).length ? args.filter(a => !a.startsWith('--')) : ['greenkeeper', 'wildfire', 'dam'];
const W = +(flag('w') || 844), H = +(flag('h') || 390), SCR = flag('screen'), only = (flag('only') || 'start,play,trouble,shot,end').split(',');
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errs = [];
for (const sc of scenes) {
  const pg = await b.newPage({ viewport: { width: W, height: H } }); pg.setDefaultTimeout(900000);
  pg.on('pageerror', e => errs.push(`${sc}: ${e.message}`)); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(`${sc}: ${m.text()}`); });
  await pg.route('**/*', r => {
    const u = new URL(r.request().url()); if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: '', contentType: 'text/css' });
    const f = path.join(REPO, decodeURIComponent(u.pathname));
    try { return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); } catch (e) { return r.fulfill({ status: 404, body: '' }); }
  });
  await pg.addInitScript(() => { window.__lowq = true; window.__endingMs = 600000; try { localStorage.clear(); } catch (e) { /* off */ } });
  await pg.goto(`http://vibegolf.local/trouble-shooters.html?scene=${sc}${SCR ? '&screen=' + SCR : ''}`); await pg.waitForFunction(() => window.__world && window.__widePose, null, { timeout: 240000 }); await pg.waitForTimeout(500);
  const shot = async v => { if (only.includes(v) || (only.includes('shot') && (v === 'fix' || v === 'burst')) || (only.includes('end') && v === 'end1')) await pg.screenshot({ path: path.join(OUT, `trouble_${sc}_${v}${W === 844 ? '' : '_' + W}${SCR ? '_screen' : ''}.png`) }); };
  await pg.evaluate(() => __advance(0.5, 3)); await shot('start');
  await pg.evaluate(() => document.querySelector('[data-go]')?.click()); await pg.waitForTimeout(1200);
  await pg.evaluate(() => __advance(6, 6)); await shot('play');
  const cost = await pg.evaluate(() => { const R = __world.renderer, info = R.info; info.autoReset = false; info.reset(); R.render(__world.scene, __world.camera); const o = { calls: info.render.calls, tris: info.render.triangles, big: [] }; info.autoReset = true; __world.scene.traverse(m => { if (m.isMesh && m.visible) { const g = m.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3; if (n > 3000) o.big.push(Math.round(n / 1000) + 'k'); } }); return o; });
  // an Ideal shot at every spot lands on it (and on the beacon)
  const ideal = await pg.evaluate(async () => {
    const { simulate } = await import('/src/physics.js'), { G, SC, TL, pickTarget, solveNow } = __ts, out = [], n = SC.SPOTS.length + (SC.BEACON ? 1 : 0);
    for (let i = 0; i < n; i++) { pickTarget(i, { quiet: true }); const s = solveNow(), r = simulate(s.ball, { groundAt: SC.groundAt }), p = TL.cutAt(r.pts), q = p[p.length - 1].p; const on = i < SC.SPOTS.length ? TL.spotAt(SC, q[0], -q[2], 1) === i : TL.onBeacon(SC, q[0], -q[2], 1); out.push(`${i + 1}${on ? '' : '!'}:${s.plays}`); }
    return out.join(' ');
  });
  // let the trouble grow, then look, then hit the most urgent one
  await pg.evaluate(() => __advance(62, 30)); await shot('trouble');
  const res = await pg.evaluate(() => { const { G, SC, TL, pickTarget, solveNow, launch } = __ts; const i = TL.mostUrgent(SC, G.st); pickTarget(i, { quiet: true }); const before = G.st.spots[i].stage; launch(solveNow().ball, 'Ideal'); return [i, before]; });
  // the ball turning into the fix as it comes in, then the burst where it lands
  const fixed = await pg.evaluate(() => { const { G } = __ts; let n = 0; while (n++ < 400 && !(__world.fix && G.shot && G.shot.fl && !G.shot.fl.done && __ts.sv.ball.position.distanceTo(G.shot.end) < 9)) __advance(0.05, 1); return G.shot ? G.shot.fix : -2; });
  await shot('fix'); await pg.evaluate(() => { __advance(0.45, 3); }); await shot('burst'); await pg.evaluate(() => __advance(11, 10));
  await pg.waitForTimeout(900); await pg.evaluate(() => __advance(0.2, 1));
  const res2 = await pg.evaluate(([i, before]) => { const { G, SC } = __ts; return `${SC.SPOTS[i].name}: stage ${before} → ${G.st.spots[i].stage}, cleared ${G.st.cleared}, score ${__kit.player.score}`; }, res);
  await shot('shot');
  // the ending: what was lost, for a few seconds before the end screen
  if (only.includes('end')) { await pg.waitForTimeout(1800); await pg.evaluate(() => { __advance(0.3, 1); __ts.end(); __advance(1.4, 4); }); await shot('end1'); await pg.evaluate(() => __advance(2.6, 6)); await shot('end'); }
  if (only.includes('wide') && !only.includes('end')) { await pg.addStyleTag({ content: 'body *{visibility:hidden!important}' }); await pg.evaluate(() => { __world.renderer.domElement.style.setProperty('visibility', 'visible', 'important'); const c = __world.camera, R = __world.renderer, orig = R.render.bind(R), to = new THREE.Vector3(...__widePose.pos), look = new THREE.Vector3(...__widePose.look); R.render = (s, cam) => { c.position.copy(to); c.lookAt(look); c.updateMatrixWorld(); orig(s, cam); }; __advance(0); }); await shot('wide'); }
  console.log(`${sc}: ${cost.calls} draws, ${Math.round(cost.tris / 1000)}k triangles (meshes ${cost.big.join(' ')}) | ideal ${ideal} | ${res2} | fix on spot ${fixed + 1}`);
  await pg.close();
}
await b.close();
console.log('errors', errs);
