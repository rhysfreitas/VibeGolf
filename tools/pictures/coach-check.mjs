// Coaching on the pictures, headlessly: node tools/pictures/coach-check.mjs [--skills=shape.draw,compress,driverUp,wedges.half] [--w=844 --h=390]
// Each skill: opened, then live shots (with club data) through it; the picture with its goals after the 6th shot and
// in flight on the 7th. Also Watch my swing after two shots. Writes tools/review/out/pics_coach_<skill>_<view>.png.
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), OUT = path.join(REPO, 'tools/review/out'); fs.mkdirSync(OUT, { recursive: true });
const args = process.argv.slice(2), flag = k => (args.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const W = +(flag('w') || 844), H = +(flag('h') || 390);
const SKILLS = (flag('skills') || 'shape.draw,compress,driverUp,wedges').split(',');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json' };
const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// shots by club: a little scatter round a stock shot, club data with it
const STOCK = { DR: [150, 12, 2700, 103], '7i': [118, 17, 6900, 89], PW: [100, 25, 9000, 80], '5i': [128, 13, 5500, 93], '9i': [108, 21, 8200, 84], SW: [80, 31, 9600, 72], HY: [140, 11, 4500, 98] };
let bad = 0;
const run = async (key, watch) => {
  const pg = await b.newPage({ viewport: { width: W, height: H } }); pg.setDefaultTimeout(600000);
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: '', contentType: 'text/css' });
    const f = path.join(REPO, decodeURIComponent(u.pathname)); try { return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); } catch (e) { return r.fulfill({ status: 404, body: '' }); } });
  await pg.addInitScript(() => { window.__lowq = true; window.__noVar = true; window.__testMode = false; try { localStorage.clear(); } catch (e) { /* off */ } });
  const tag = watch ? 'watch' : key.replace('.', '_');
  const snap = async v => { const f = path.join(OUT, `pics_coach_${tag}_${v}.png`); await pg.screenshot({ path: f }); console.log(f); };
  await pg.goto(`http://vibegolf.local/range.html?mode=coach${watch ? '' : '&skill=' + key}`); await pg.waitForTimeout(2500);
  if (watch) await pg.evaluate(() => document.querySelector('[data-m=watch]')?.click());
  else await pg.evaluate(() => document.querySelector('.co-go')?.click());
  await pg.waitForTimeout(400); await pg.evaluate(() => __advance(3, 3));
  const club = await pg.evaluate(() => window.PracticeGround && window.__range.state.club);
  const id = await pg.evaluate(c => document.querySelector('#pics .pv-club text')?.textContent || '', club);
  const st = Object.entries(STOCK).find(([k]) => id.replace(/\s/g, '').toUpperCase().startsWith(k === 'DR' ? 'DRIVER' : k.toUpperCase())) || ['7i', STOCK['7i']];
  const [sp, vla, spin, cs] = st[1];
  const n = watch ? 2 : 7;
  for (let i = 0; i < n; i++) {
    const j = (i * 37 % 11) / 10 - 0.5;
    await pg.evaluate(s => window.PracticeGround.receiveShot(s), { Meta: { timing: { takeaway: 1000, transition: 1000 + 840 + j * 160, impact: 1000 + 840 + j * 160 + 275 - j * 40, finish: null } }, BallData: { Speed: sp * (1 + j * 0.03), VLA: vla + j * 2, HLA: -1.5 + j * 2, TotalSpin: spin * (1 + j * 0.1), SpinAxis: -4 + j * 5 }, ClubData: { Speed: cs * (1 + j * 0.02), Path: 2 + j, FaceToTarget: -0.5 + j, AngleOfAttack: -3 + j } });
    if (i === n - 1 && !watch) { await pg.evaluate(() => __advance(1.0, 3)); await snap('flight'); }
    await pg.evaluate(() => __advance(10, 6));
  }
  await snap('rest');
  console.log(tag, errs.length ? 'ERRORS:\n' + errs.join('\n') : 'no page errors'); if (errs.length) bad++;
  await pg.close();
};
await run('', true);
for (const k of SKILLS) await run(k, false);
await b.close(); process.exit(bad ? 1 : 0);
