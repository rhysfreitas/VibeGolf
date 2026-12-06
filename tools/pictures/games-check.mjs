// The picture bar in the mini games, headlessly: node tools/pictures/games-check.mjs [--g=shape-it,...] [--w=844 --h=390] [--detail=1] [--tag=]
// Each game: started, an Ideal shot from the tool (test mode), in flight and after it lands.
// Writes tools/review/out/pics_game_<game>_<view>[_tag].png and prints page errors.
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), OUT = path.join(REPO, 'tools/review/out'); fs.mkdirSync(OUT, { recursive: true });
const args = process.argv.slice(2), flag = k => (args.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const W = +(flag('w') || 844), H = +(flag('h') || 390), tag = flag('tag') ? '_' + flag('tag') : '', detail = flag('detail') === '1';
const GAMES = flag('g') ? flag('g').split(',') : ['shape-it', 'island-hopper', 'wedge-ladder', 'zombie-siege', 'golf-bowling', 'horse', 'carnival-booth'];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0;
for (const g of GAMES) {
  const pg = await b.newPage({ viewport: { width: W, height: H } }); pg.setDefaultTimeout(600000);
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: '', contentType: 'text/css' });
    const f = path.join(REPO, decodeURIComponent(u.pathname)); try { return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); } catch (e) { return r.fulfill({ status: 404, body: '' }); } });
  await pg.addInitScript(d => { window.__lowq = true; window.__noVar = true; try { localStorage.clear(); if (d) localStorage.setItem('vibegolf.pics.detail', '1'); } catch (e) { /* off */ } }, detail);
  const snap = async v => { const f = path.join(OUT, `pics_game_${g}_${v}${tag}.png`); await pg.screenshot({ path: f }); console.log(f); };
  await pg.goto(`http://vibegolf.local/${g}.html`); await pg.waitForTimeout(2500);
  await pg.evaluate(() => document.querySelector('[data-go]')?.click()); await pg.waitForTimeout(1500);
  await pg.evaluate(() => __advance(2, 3)); await snap('aim');
  await pg.evaluate(() => document.querySelector('.st-ideal')?.click());
  await pg.evaluate(() => __advance(1.2, 2)); await snap('flight');
  await pg.evaluate(() => __advance(5, 3)); await snap('land');
  console.log(g, errs.length ? 'ERRORS:\n' + errs.join('\n') : 'no page errors'); if (errs.length) bad++;
  await pg.close();
}
await b.close(); process.exit(bad ? 1 : 0);
