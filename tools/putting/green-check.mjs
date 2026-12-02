// Headless check of the drills green (putting.html): renders at phone and desktop sizes, putts in each mode, a
// reshape, and the draw cost.   node tools/putting/green-check.mjs [outDir]   (CHROME=/path/to/chrome if needed)
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(REPO, 'tools/putting/out'));
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const only = (process.env.ONLY || '').split(',').filter(Boolean);
const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
async function open(w, h, q = '?mode=free') {
  const pg = await b.newPage({ viewport: { width: w, height: h } }); pg.setDefaultTimeout(600000);
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.addInitScript(() => { window.__lowq = true; });
  await pg.route('**/*', r => {
    const u = new URL(r.request().url()), f = path.join(REPO, decodeURIComponent(u.pathname));
    if (u.hostname !== 'vibegolf.local' || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' });
  });
  await pg.goto('http://vibegolf.local/putting.html' + q);
  await pg.waitForFunction(() => window.__putt);
  return { pg, errs };
}
const shot = async (pg, name) => { await pg.screenshot({ path: path.join(OUT, name + '.png') }); console.log('wrote', name); };
const draws = pg => pg.evaluate(() => { const r = window.__world.renderer; r.info.reset(); r.render(window.__world.scene, window.__world.camera); return { calls: r.info.render.calls, tris: r.info.render.triangles }; });
const want = k => !only.length || only.includes(k);

for (const [w, h] of (process.env.SIZES || '844x390,667x375,1280x800').split(',').map(s => s.split('x').map(Number))) {
  const { pg, errs } = await open(w, h);
  await pg.evaluate(() => window.__advance(0.5));
  if (want('views')) {
    await shot(pg, `free-${w}x${h}`);
    console.log(w, h, 'draws', JSON.stringify(await draws(pg)));
    await pg.click('#btnGreen'); await shot(pg, `flyout-${w}x${h}`); await pg.click('#green .x');
    await pg.click('#btnDrills'); await shot(pg, `menu-${w}x${h}`); await pg.click('#practice .pr-card[data-mode=free]');
    await pg.locator('.st-btn').click(); await shot(pg, `tool-${w}x${h}`); await pg.locator('.st-x').click();
  }
  if (w === 844 && want('putts')) {
    // an Ideal putt from a known spot, then the readout
    const r = await pg.evaluate(() => { const P = window.__putt; P.place(-2, 6, 3); P.shoot(30, true); window.__advance(9, 3); return { phase: P.state.phase, result: document.getElementById('rResult').textContent }; });
    console.log('putt:', JSON.stringify(r)); await shot(pg, `after-putt-${w}x${h}`);
    for (const m of ['pace', 'circle', 'lag']) {
      await pg.evaluate(m => { window.__putt.setMode(m); window.__advance(6.5, 6); }, m);
      await shot(pg, `${m}-${w}x${h}`);
      const r2 = await pg.evaluate(() => { const P = window.__putt; P.shoot(35, false); window.__advance(10, 4); window.__advance(2); return { mode: document.getElementById('rMode').textContent, result: document.getElementById('rResult').textContent }; });
      console.log(m, JSON.stringify(r2));
    }
  }
  if (want('camera')) {
    // the camera never cuts: step a mode change (reshape and glide to the new ball) and a new spot, frame by frame;
    // then a reshape in place: the camera should hold its place behind the ball (its offset from the ball steady)
    const r = await pg.evaluate(() => {
      const P = window.__putt, cam = window.__world.camera, out = { steps: [], frames: [] };
      const run = (sec, tag) => { let last = cam.position.clone(), max = 0, t = 0;
        for (let i = 0; i < sec * 30; i++) { window.__advance(1 / 30); t += 1 / 30; const d = cam.position.distanceTo(last); max = Math.max(max, d); last = cam.position.clone();
          if (P.state.phase === 'address' && !P.moving && !out[tag]) out[tag] = +t.toFixed(2); }
        out.steps.push({ tag, maxStep: +max.toFixed(3) }); };
      P.setMode('free'); window.__advance(3); P.state.phase = 'address';
      P.setMode('pace'); run(7, 'paceReadyAt');
      P.place(5, -6, 7); run(3, 'placeReadyAt');
      P.state.shape = 'shuffle'; P.state.strength = 'wild'; P.reshape();
      const b = P.state.ball; let dx = 0, dy = [Infinity, -Infinity];
      const off0 = cam.position.clone().sub(new THREE.Vector3(b[0], 0, b[1]));
      for (let i = 0; i < 75; i++) { window.__advance(1 / 30); const o = cam.position.clone().sub(new THREE.Vector3(b[0], 0, b[1]));
        dx = Math.max(dx, Math.hypot(o.x - off0.x, o.z - off0.z)); dy = [Math.min(dy[0], o.y), Math.max(dy[1], o.y)]; }
      out.reshapeHold = { horiz: +dx.toFixed(3), heightRange: dy.map(v => +v.toFixed(3)), phase: P.state.phase };
      return out;
    });
    console.log('camera', JSON.stringify(r));
    // frames of a reshape from behind the ball: free putting, then a wild shuffle
    await pg.evaluate(() => { const P = window.__putt; P.setMode('free'); window.__advance(6); P.place(-6, 6, 4); window.__advance(3); P.state.shape = 'shuffle'; P.state.strength = 'wild'; P.state.seed = 11; P.reshape(); });
    await shot(pg, `shape-0-${w}x${h}`);
    for (const [i, t] of [[1, 0.7], [2, 0.7], [3, 0.8]]) { await pg.evaluate(t => window.__advance(t, 3), t); await shot(pg, `shape-${i}-${w}x${h}`); }
  }
  if (w === 1280 && want('overview')) {
    for (const [name, pos, look] of [['over', [-30, 22, 30], [2, 0, -2]], ['machinery', [4, 2.4, 25], [0, 0.4, 8]], ['side', [-36, 4, -2], [0, 0, -2]], ['terrace', [-41, 2.2, 15], [-27, 0.6, 2]], ['path', [-56, 2.4, 33], [-34, 0.4, 14]], ['rack', [-26.5, 1.4, 10.5], [-29.5, 0.4, 7.5]]]) {
      for (const sh of ['tour', 'shuffle']) {
        await pg.evaluate(([pos, look, sh]) => { window.__pose = { pos, look, fov: 50 }; window.__putt.setMode('free'); window.__putt.setShape(sh, 'wild', 7); window.__putt.pose(); window.__advance(0.2); }, [pos, look, sh]);
        await shot(pg, `${name}-${sh}`);
      }
    }
    await pg.evaluate(() => { window.__pose = null; window.__putt.pose(); });
  }
  if (errs.length) console.log('ERRORS', w, h, errs.slice(0, 5));
  await pg.close();
}
await b.close();
