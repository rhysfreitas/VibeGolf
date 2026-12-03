// Headless check of the putting course (putting-course.html): renders from every hole's start at phone and desktop
// sizes, the menu, the card and the fly-out, a round played through with Ideal putts, and the draw cost.
//   node tools/putting-course/course-check.mjs [outDir]       ONLY=views,starts,round,overview,thumb,others  SIZES=844x390,...
//   ROUTE=full|quick|long (for starts)   CHROME=/path/to/chrome if needed
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(REPO, 'tools/putting-course/out/blockout'));
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const only = (process.env.ONLY || '').split(',').filter(Boolean);
const want = k => !only.length || only.includes(k);
const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
async function open(w, h, q = '?mode=full', page = 'putting-course.html') {
  const pg = await b.newPage({ viewport: { width: w, height: h } }); pg.setDefaultTimeout(900000);
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.addInitScript(() => { window.__lowq = true; });
  await pg.route('**/*', r => {
    const u = new URL(r.request().url()), f = path.join(REPO, decodeURIComponent(u.pathname));
    if (u.hostname !== 'vibegolf.local' || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' });
  });
  const t0 = Date.now();
  await pg.goto('http://vibegolf.local/' + page + q);
  await pg.waitForFunction(() => window.__putt || window.__range || window.__world, null, { timeout: 900000 });
  console.log(`${page}${q} ${w}x${h} loaded in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  return { pg, errs };
}
const shot = async (pg, name) => { await pg.screenshot({ path: path.join(OUT, name + '.png') }); console.log('wrote', name); };
const draws = pg => pg.evaluate(() => { const r = window.__world.renderer; r.info.reset(); const t = performance.now(); r.render(window.__world.scene, window.__world.camera); return { calls: r.info.render.calls, tris: r.info.render.triangles, ms: Math.round(performance.now() - t) }; });

for (const [w, h] of (only.length && only.every(k => k === 'others') ? [] : (process.env.SIZES || '844x390,667x375,1280x800').split(',').map(s => s.split('x').map(Number)))) {
  const { pg, errs } = await open(w, h);
  await pg.evaluate(() => window.__advance(4));
  if (want('views')) {
    await shot(pg, `hole1-${w}x${h}`);
    console.log(w, h, 'draws', JSON.stringify(await draws(pg)));
    await pg.click('#btnGreen'); await shot(pg, `flyout-${w}x${h}`); await pg.click('#green .x');
    await pg.click('#btnRounds'); await shot(pg, `menu-${w}x${h}`); await pg.click('#practice', { position: { x: 4, y: 4 } });
    await pg.click('#btnCard'); await shot(pg, `card-${w}x${h}`); await pg.click('#card .x');
    await pg.locator('.st-btn').click(); await shot(pg, `tool-${w}x${h}`); await pg.locator('.st-x').click();
  }
  if (w === 844 && want('starts')) {
    // every hole of a routing from its start, the grid up
    const route = process.env.ROUTE || 'full';
    const n = await pg.evaluate(r => { window.__putt.start(r); window.__advance(4); return window.__putt.state.route.length; }, route);
    for (let k = 0; k < n; k++) {
      await pg.evaluate(k => { window.__putt.hole(k); window.__advance(4); }, k);
      await shot(pg, `${route}-${String(k + 1).padStart(2, '0')}`);
    }
  }
  if (w === 844 && want('round')) {
    // the quick nine with Ideal putts at the solver's pace: every hole should go in, the card at the end
    const r = await pg.evaluate(async () => {
      const P = window.__putt, { solvePutt } = await import('/src/putting/putt.js'), W = window.__world;
      P.start('quick'); window.__advance(4);
      const out = [];
      for (let guard = 0; guard < 60 && P.state.phase !== 'over'; guard++) {
        const s = P.state, cup = [s.route[s.k].cup];
        const c = (await import('/src/putting/course-holes.js')).CUPS[s.cup].at, cl = [c[0] - P.OFF[0], c[1] - P.OFF[1]];
        const sol = solvePutt({ from: s.ball, cup: cl, groundAt: W.groundAt, surfaceAt: W.surfaceAt, stimp: s.stimp });
        s.aim = sol.heading; P.shoot(100 * sol.speed / 8, true);
        window.__advance(14, 6); window.__advance(3);
        out.push(`${s.k}:${document.getElementById('rResult').textContent}`);
      }
      return { out, scores: P.state.scores, phase: P.state.phase };
    });
    console.log('round:', JSON.stringify(r));
    await shot(pg, `round-end-${w}x${h}`);
  }
  if (w === 844 && want('overview')) {
    for (const [name, pose] of [['over-terrace', { pos: [-60, 14, 50], look: [-140, -4, -5], fov: 50 }], ['over-air', { pos: [-146, 70, 95], look: [-146, -4, -8], fov: 50 }],
      ['over-west', { pos: [-235, 18, -10], look: [-140, -4, -8], fov: 50 }], ['over-range', { pos: [0, 2.2, 6], look: [-60, 0, -10], fov: 60 }]]) {
      await pg.evaluate(p => { const o = window.__putt.OFF; window.__pose = { pos: [p.pos[0] - o[0], p.pos[1], p.pos[2] - o[1]], look: [p.look[0] - o[0], p.look[1], p.look[2] - o[1]], fov: p.fov }; window.__putt.pose(); window.__advance(0.1); }, pose);
      await shot(pg, name);
    }
    await pg.evaluate(() => { window.__pose = null; });
  }
  if (want('thumb')) {
    // the Practice Ground tile's picture (assets/thumb-putting-course.jpg): from the bank's top by the terrace, low over the course
    await pg.evaluate(() => { const o = window.__putt.OFF; window.__putt.grid.hide(); window.__pose = { pos: [-94 - o[0], 3.2, 44 - o[1]], look: [-150 - o[0], -3.6, -12 - o[1]], fov: 48 }; window.__putt.pose(); window.__putt.state.phase = 'over'; window.__advance(0.1); });
    await pg.evaluate(() => { for (const id of ['top', 'rightDock', 'hitbar']) document.getElementById(id).style.visibility = 'hidden'; });
    await shot(pg, `thumb-${w}x${h}`);
  }
  if (errs.length) console.log('ERRORS', w, h, errs.slice(0, 8));
  await pg.close();
}
if (want('others')) {
  // the campus's other stations still load clean, and what the course costs them (the 2 m ground)
  for (const [page, q] of [['range.html', '?mode=range'], ['putting.html', '?mode=free']]) {
    const { pg, errs } = await open(844, 390, q, page);
    await pg.waitForTimeout(1500); await pg.evaluate(() => window.__advance && window.__advance(1));
    const w = await pg.evaluate(() => !!window.__world);
    if (w) console.log(page, 'draws', JSON.stringify(await draws(pg)));
    await shot(pg, `other-${page.replace('.html', '')}`);
    if (errs.length) console.log('ERRORS', page, errs.filter(e => !/404/.test(e)).slice(0, 8));
    await pg.close();
  }
}
await b.close();
