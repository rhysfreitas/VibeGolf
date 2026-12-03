// Headless check of the short-game turntable (short-game.html): renders from every spot at phone and desktop sizes, a
// shot from every spot in both modes, twenty new looks with the camera stepped frame by frame (no jumps), the fly-out
// at 667x375 without scrolling, and the draw cost.
//   node tools/short-game/check.mjs [outDir]      ONLY=views,shots,looks,ui,others  SIZES=844x390,…  (CHROME=… if needed)
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(REPO, 'tools/short-game/out'));
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const only = (process.env.ONLY || '').split(',').filter(Boolean);
const want = k => !only.length || only.includes(k);
const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
async function open(w, h, page = 'short-game.html', q = '?mode=free') {
  const pg = await b.newPage({ viewport: { width: w, height: h } }); pg.setDefaultTimeout(900000);
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.addInitScript(() => { window.__lowq = true; window.__noVar = true; });
  await pg.route('**/*', r => {
    const u = new URL(r.request().url()), f = path.join(REPO, decodeURIComponent(u.pathname));
    if (u.hostname !== 'vibegolf.local' || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' });
  });
  await pg.goto(`http://vibegolf.local/${page}${q}`);
  await pg.waitForFunction(() => window.__world && (window.__short || window.__range || window.__putt), null, { timeout: 900000 });
  return { pg, errs };
}
const shot = async (pg, name) => { await pg.screenshot({ path: path.join(OUT, name + '.png') }); console.log('wrote', name); };
const draws = pg => pg.evaluate(() => { const r = window.__world.renderer; r.info.reset(); const t = performance.now(); r.render(window.__world.scene, window.__world.camera); return { calls: r.info.render.calls, tris: r.info.render.triangles, ms: Math.round(performance.now() - t) }; });
const SPOTS = [17, 25, 35, 50, 75, 100];

for (const [w, h] of (process.env.SIZES || '844x390,667x375,1280x800').split(',').map(s => s.split('x').map(Number))) {
  const { pg, errs } = await open(w, h);
  await pg.evaluate(() => { window.__short.finish(); window.__advance(1); });
  if (want('views')) {
    for (const yd of SPOTS) {
      await pg.evaluate(yd => { const S = window.__short; S.setSpot(yd); S.finish(); window.__advance(3.5, 10); }, yd);
      await shot(pg, `spot-${yd}-${w}x${h}`);
      if (yd === 35) console.log(w, h, 'draws at 35 yd', JSON.stringify(await draws(pg)));
    }
  }
  if (want('top')) {
    // from above: the table at three looks, a landing ring, the spots, the pods and the old tee
    for (const [k, ang] of [[0, 0], [1, 120], [2, 240]]) {
      await pg.evaluate(([k, ang]) => {
        const S = window.__short; S.setMode(k === 1 ? 'landing' : 'free'); S.setSpot(35);
        S.newLook({ look: { ang, shape: { id: k === 2 ? 'shuffle' : 'tour', seed: k === 2 ? 77 : null, severity: 'tour' } } }); S.finish();
        window.__pose = { pos: [14, 75, 46], look: [0, 0, 6], fov: 40 }; S.pose(); window.__advance(2, 30);
      }, [k, ang]);
      await shot(pg, `top-${ang}-${w}x${h}`);
    }
    await pg.evaluate(() => { window.__pose = null; window.__short.setMode('free'); window.__short.pose(); });
  }
  if (want('turns')) {
    // one spot, three looks: what turning the table does from where you stand (and a reshape)
    for (const [ang, id, seed] of [[0, 'tour', null], [120, 'tour', null], [240, 'shuffle', 77]]) {
      await pg.evaluate(([ang, id, seed]) => { const S = window.__short; S.setMode('free'); S.setSpot(25); S.setPin(2); S.newLook({ look: { ang, shape: { id, seed, severity: 'tour' } } }); S.finish(); window.__advance(3.5, 30); }, [ang, id, seed]);
      await shot(pg, `turn-${ang}-${w}x${h}`);
    }
  }
  if (want('thumb') && w >= 1280) {
    // the Practice Ground tile's picture (assets/thumb-short.jpg): low over the strip toward the table, the pods beyond
    await pg.evaluate(() => { const S = window.__short; S.setMode('landing'); S.setSpot(35); S.newLook({ look: { ang: 30, shape: { id: 'tour', severity: 'tour' } } }); S.finish();
      window.__pose = { pos: [7, 4.6, 46], look: [-1, -1.2, -2], fov: 44 }; S.pose(); window.__advance(1, 30); S.hideAim();
      for (const id of ['top', 'rightDock', 'hitbar', 'gmap']) document.getElementById(id).style.visibility = 'hidden'; });
    await shot(pg, `thumb-${w}x${h}`);
    await pg.evaluate(() => { window.__pose = null; for (const id of ['top', 'rightDock', 'hitbar', 'gmap']) document.getElementById(id).style.visibility = ''; window.__short.pose(); });
  }
  if (want('ui')) {
    await pg.evaluate(() => { window.__short.setSpot(35); window.__short.finish(); window.__advance(3, 10); });
    await pg.click('#btnTable'); await pg.waitForTimeout(200);
    const fly = await pg.evaluate(() => { const el = document.getElementById('table'), r = el.getBoundingClientRect(); return { scroll: el.scrollHeight > el.clientHeight + 1, top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight }; });
    console.log(w, h, 'fly-out', JSON.stringify(fly));
    await shot(pg, `flyout-${w}x${h}`); await pg.click('#table .x');
    await pg.click('#btnModes'); await shot(pg, `menu-${w}x${h}`); await pg.click('#practice .pr-card[data-mode=free]');
    await pg.locator('.st-btn').click(); await shot(pg, `tool-${w}x${h}`); await pg.locator('.st-x').click();
  }
  if (w === 844 && want('shots')) {
    for (const mode of ['free', 'landing']) {
      await pg.evaluate(m => window.__short.setMode(m), mode);
      for (const yd of SPOTS) {
        const r = await pg.evaluate(yd => {
          const S = window.__short; S.setSpot(yd); S.finish(); window.__advance(3, 30);
          const before = S.session.phase; S.auto(true); const phase = S.session.phase; window.__advance(12, 30);
          return { yd, before, phase, after: S.session.phase, mode: document.getElementById('rMode').textContent, result: document.getElementById('rResult').textContent, note: document.getElementById('rNote').hidden ? '' : document.getElementById('rNote').textContent };
        }, yd);
        console.log(mode, JSON.stringify(r));
        if (yd === 35 || yd === 17) await shot(pg, `after-${mode}-${yd}-${w}x${h}`);
        await pg.evaluate(() => { window.__advance(3, 30); });
      }
    }
    // a live swing while the table moves is held and played when the ball is down
    const live = await pg.evaluate(() => {
      const S = window.__short; S.setMode('free'); S.setSpot(35); S.finish(); window.__advance(2, 30);
      S.newLook(); window.__advance(0.2);
      const moving = S.session.phase;
      const res = S.live({ Speed: 45, VLA: 30, HLA: 0, TotalSpin: 5200, SpinAxis: 0, Meta: { source: 'test' } });
      let played = null; for (let i = 0; i < 300 && !played; i++) { window.__advance(1 / 10); if (S.session.phase === 'flight') played = +(i / 10).toFixed(1); }
      return { moving, res, playedAfter: played };
    });
    console.log('live during a move', JSON.stringify(live));
  }
  if (w === 844 && want('looks')) {
    // twenty new looks in a row, the camera stepped frame by frame: no jumps
    const r = await pg.evaluate(() => {
      const S = window.__short, cam = window.__world.camera; S.setMode('free'); S.setSpot(25); S.finish(); window.__advance(3, 30);
      let worst = 0, worstRot = 0, frames = 0; const out = [];
      for (let k = 0; k < 20; k++) {
        if (k % 5 === 4) S.setSpot([25, 50, 17, 75, 35][k % 5]);
        S.newLook();
        let last = cam.position.clone(), lq = cam.quaternion.clone(), t = 0;
        for (let i = 0; i < 9 * 30; i++) {
          window.__advance(1 / 30); t += 1 / 30; frames++;
          const d = cam.position.distanceTo(last), a = 2 * Math.acos(Math.min(1, Math.abs(cam.quaternion.dot(lq))));
          worst = Math.max(worst, d); worstRot = Math.max(worstRot, a);
          last = cam.position.clone(); lq = cam.quaternion.clone();
          if (S.session.phase === 'ready' && S.ballUp && t > 1) break;
        }
        out.push({ k, ang: S.session.look.ang, shape: S.session.look.shape.seed, spot: S.state.spot, t: +t.toFixed(1) });
      }
      return { worstStepM: +worst.toFixed(3), worstTurnDeg: +(worstRot * 180 / Math.PI).toFixed(2), frames, out: out.slice(0, 6) };
    });
    console.log('twenty looks', JSON.stringify(r));
    await shot(pg, `after-looks-${w}x${h}`);
  }
  if (errs.length) console.log('ERRORS', w, h, errs.slice(0, 8));
  await pg.close();
}
// the rest of the campus with the table on it: the range's tee view and the putting course, draw cost
if (want('others')) {
  for (const [page, q] of [['range.html', '?mode=range'], ['putting-course.html', '?mode=free'], ['putting.html', '?mode=free']]) {
    const { pg, errs } = await open(844, 390, page, q);
    await pg.evaluate(() => window.__advance(1));
    console.log(page, 'draws', JSON.stringify(await draws(pg)));
    await shot(pg, `other-${page.replace('.html', '')}`);
    if (errs.length) console.log('ERRORS', page, errs.slice(0, 6));
    await pg.close();
  }
}
await b.close();
