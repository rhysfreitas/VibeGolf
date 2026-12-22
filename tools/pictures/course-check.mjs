// The picture bar on the course, headlessly: node tools/pictures/course-check.mjs [--c=aerie,redmesa|all] [--w=844 --h=390]
// [--test=0] [--detail=1] [--tag=] [--views=address,strip,...]. For each course: address on the 1st tee, a live shot in flight, at rest (the shot
// kept), the next address with the ask, and the green. Writes tools/review/out/pics_course_<course>_<view>[_tag].png.
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), OUT = path.join(REPO, 'tools/review/out'); fs.mkdirSync(OUT, { recursive: true });
const args = process.argv.slice(2), flag = k => (args.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const W = +(flag('w') || 844), H = +(flag('h') || 390), tag = flag('tag') ? '_' + flag('tag') : '', testOn = flag('test') === '1', detail = flag('detail') === '1';
const ALL = ['aerie', 'redmesa', 'hollowmere', 'reclaim', 'rimeholm', 'emberfell', 'lostvalley', 'halcyon', 'buriedkingdom', 'wreckersreach', 'eldergrove', 'cloudrest', 'emeraldbay', 'canyon', 'karst', 'fallenking', 'sunken'];
const list = !flag('c') || flag('c') === 'all' ? ALL : flag('c').split(',');
const views = (flag('views') || 'address,flight,rest,next,green').split(',');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json' };
const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0;
for (const c of list) {
  const pg = await b.newPage({ viewport: { width: W, height: H } }); pg.setDefaultTimeout(900000);
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: '', contentType: 'text/css' });
    const f = path.join(REPO, decodeURIComponent(u.pathname)); try { return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); } catch (e) { return r.fulfill({ status: 404, body: '' }); } });
  await pg.addInitScript(([t, d]) => { window.__lowq = true; window.__noVar = true; window.__testMode = t; try { localStorage.clear(); if (d) localStorage.setItem('vibegolf.pics.detail', '1'); } catch (e) { /* off */ } }, [testOn, detail]);
  const snap = async v => { if (!views.includes(v)) return; const f = path.join(OUT, `pics_course_${c}_${v}${tag}.png`); await pg.screenshot({ path: f }); console.log(f); };
  const live = s => pg.evaluate(s => window.Aerie.receiveShot({ ...s }), s);
  await pg.goto(`http://vibegolf.local/course.html?c=${c}`); await pg.waitForSelector('#suGo:not([hidden])', { state: 'attached' }); await pg.waitForTimeout(800);
  await pg.click('#suGo'); await pg.waitForTimeout(300); await pg.evaluate(() => { const s = document.getElementById('skip'); if (s && !s.hidden) s.click(); });
  await pg.evaluate(() => __advance(1.5, 3)); await pg.waitForTimeout(200); await snap('address');
  if (views.includes('strip')) { await pg.evaluate(() => document.querySelector('#pics .pv-club').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await pg.waitForTimeout(200); await snap('strip'); await pg.evaluate(() => { document.getElementById('clubStrip').hidden = true; }); }
  const par3 = await pg.evaluate(() => window.__state && window.__state.club > 2);
  await live(par3 ? { Speed: 118, VLA: 16.8, HLA: 1.1, TotalSpin: 6900, SpinAxis: 3.2, Club: { Speed: 89, Path: -1.8, FaceToTarget: 1.4, AngleOfAttack: -4.4 } }
    : { Speed: 160, VLA: 12.5, HLA: -1.2, TotalSpin: 2700, SpinAxis: -4, Club: { Speed: 108, Path: 2.1, FaceToTarget: 0.4, AngleOfAttack: 1.5 } });
  await pg.evaluate(() => __advance(1.4, 3)); await snap('flight');
  await pg.evaluate(() => { for (let i = 0; i < 40 && window.__state.phase === 'flight'; i++) __advance(0.5); __advance(0.4, 3); }); await snap('rest');
  await pg.evaluate(() => __advance(3, 3)); await snap('next');
  if (views.includes('green')) {
    await pg.evaluate(() => { const S = window.__state; if (S.phase === 'address') { const p = window.__holePin(); S.ball.set(p.x + 4, p.y, p.z + 4); S.lie = 'green'; window.__nextLie(); } __advance(1, 3); });
    await snap('green');
  }
  console.log(c, errs.length ? 'ERRORS:\n' + errs.join('\n') : 'no page errors'); if (errs.length) bad++;
  await pg.close();
}
await b.close();
process.exit(bad ? 1 : 0);
