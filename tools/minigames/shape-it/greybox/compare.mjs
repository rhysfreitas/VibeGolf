// Renders the built Shape It scenes through the grey-box's own camera and shapes, beside the approved grey-box, so the
// two can be compared view for view (the grey-box's camera is 7 m back, 2.2 m up with a 54° lens; the game's is 3.2 m
// back and 1.55 m up, so the game is also rendered as it plays).
//   NODE_PATH=<playwright> node tools/minigames/shape-it/greybox/compare.mjs [--scenes=fiesta,fountains] [--views=tee-gate,tee-ring,game-gate,game-ring,over,full] [--tag=x]
// Writes tools/minigames/shape-it/greybox/out/built-<scene>-<view>[-tag].png. Render the grey-box's own with shoot.mjs (README).
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url)), REPO = path.resolve(HERE, '../../../..'), OUT = path.join(HERE, 'out');
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const args = process.argv.slice(2), flag = (k, d) => (args.find(a => a.startsWith(`--${k}=`)) || `=${d}`).split('=')[1];
const scenes = flag('scenes', 'fiesta,fountains').split(','), views = flag('views', 'tee-gate,tee-ring,game-gate,game-ring').split(','), tag = flag('tag', '') ? '-' + flag('tag', '') : '';
const W = +flag('w', 1688), H = +flag('h', 780);
// the grey-box's cameras (lib.js setView in clouds.html / fountains.html)
const CAMS = { tee: { p: [0, 2.2, 7], t: [0, 12.4, -90], fov: 54 }, over: { fiesta: { p: [-150, 62, 95], t: [10, 22, -70], fov: 50 }, fountains: { p: [-150, 120, 110], t: [10, 5, -230], fov: 50 } } };
const SHAPES = { gate: ['7i', 'draw', 'amateur'], ring: ['7i', 'fade', 'pro'] };
const exe = ['/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', '/usr/bin/google-chrome'].find(f => fs.existsSync(f));
const b = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const CLEAN = '.mg-tl,.mg-tr,.mg-play,.mg-result,.mg-splash,.mg-board,.st,#rotate,.mg-rotate,#pics,.mg-prompt{visibility:hidden!important}';
for (const sc of scenes) for (const v of views) {
  const [cam, mode] = v.split('-'), pg = await b.newPage({ viewport: { width: W, height: H } }); pg.setDefaultTimeout(900000);
  pg.on('pageerror', e => console.log('ERR', sc, e.message));
  await pg.route('**/*', r => {
    const u = new URL(r.request().url()); if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: '', contentType: 'text/css' });
    const f = path.join(REPO, decodeURIComponent(u.pathname));
    try { return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); } catch { return r.fulfill({ status: 404, body: '' }); }
  });
  await pg.addInitScript(() => { let sd = 12345; Math.random = () => ((sd = Math.imul(sd ^ (sd >>> 15), 2246822507) + 0x6d2b79f5 >>> 0) >>> 8) / 16777216; window.__lowq = true; try { localStorage.clear(); localStorage.setItem('vibegolf.mg.shape-it.diff', 'amateur'); } catch (e) {} });
  await pg.goto(`http://vibegolf.local/shape-it.html?scene=${sc}`);
  await pg.waitForFunction(() => !!window.__advance && !!window.__rings, null, { timeout: 120000 });
  await pg.evaluate(() => document.querySelector('[data-go]')?.click()); await pg.waitForTimeout(1500);
  await pg.addStyleTag({ content: CLEAN });
  const [club, shape, diff] = SHAPES[mode || 'gate'];
  await pg.evaluate(async ([club, shape, diff]) => {
    const L = await import('/src/minigames/shape-it-logic.js'), P = await import('/src/physics.js');
    const res = P.simulate(L.shapeBall(L.CLUBS[L.clubIndex(club)], shape), { groundAt: () => 0 });
    window.__rings(L.buildRings(res.pts, L.DIFFICULTIES.find(d => d.id === diff)), res.pts);
  }, [club, shape, diff]);
  await pg.evaluate(() => window.__advance(2, 0));
  if (cam === 'game') await pg.evaluate(() => window.__advance(0.1, 0));
  else {
    const C = cam === 'tee' ? CAMS.tee : CAMS.over[sc];
    const data = await pg.evaluate(C => { const { camera, renderer, scene } = window.__world; camera.position.set(...C.p); camera.lookAt(...C.t); camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); renderer.render(scene, camera); return renderer.domElement.toDataURL('image/png'); }, C);
    fs.writeFileSync(path.join(OUT, `built-${sc}-${v}${tag}.png`), Buffer.from(data.split(',')[1], 'base64'));
  }
  const name = path.join(OUT, `built-${sc}-${v}${tag}.png`);
  if (cam === 'game') await pg.screenshot({ path: name });
  console.log('shot', name); await pg.close();
}
await b.close();
