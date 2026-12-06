// The picture bar on the range, headlessly: node tools/pictures/range-check.mjs [--w=844 --h=390] [--test=0] [--tag=]
// Screens: address (flat, calm), address with a lie and wind, in flight, at rest, detailed with a past shot picked,
// the club strip, coaching. Writes tools/review/out/pics_range_<view>[_tag].png and prints page errors.
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), OUT = path.join(REPO, 'tools/review/out'); fs.mkdirSync(OUT, { recursive: true });
const args = process.argv.slice(2), flag = k => (args.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const W = +(flag('w') || 844), H = +(flag('h') || 390), tag = flag('tag') ? '_' + flag('tag') : '', testOn = flag('test') !== '0';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json' };
const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: W, height: H } }); pg.setDefaultTimeout(600000);
const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: '', contentType: 'text/css' });
  const f = path.join(REPO, decodeURIComponent(u.pathname)); try { return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); } catch (e) { return r.fulfill({ status: 404, body: '' }); } });
await pg.addInitScript(t => { window.__lowq = true; window.__noVar = true; window.__testMode = t; try { localStorage.clear(); } catch (e) { /* off */ } }, testOn);
const snap = async v => { const f = path.join(OUT, `pics_range_${v}${tag}.png`); await pg.screenshot({ path: f }); console.log(f); };
const live = (s = {}) => pg.evaluate(s => window.PracticeGround.receiveShot({ BallData: { Speed: 118, VLA: 16.8, HLA: 1.1, TotalSpin: 6900, SpinAxis: 3.2, ...s }, ClubData: { Speed: 89, Path: -1.8, FaceToTarget: 1.4, AngleOfAttack: -4.4 } }), s);
await pg.goto(`http://vibegolf.local/range.html?mode=range`); await pg.waitForTimeout(2500);
await pg.evaluate(() => __advance(3, 3)); await snap('address');
await live(); await pg.evaluate(() => __advance(1.2, 3)); await snap('flight');
await pg.evaluate(() => __advance(9, 3)); await snap('rest');
for (const s of [{ HLA: -2.5, SpinAxis: -6 }, { Speed: 70, HLA: 9, SpinAxis: 1 }, { HLA: 0.3, SpinAxis: 1.2 }]) { await pg.evaluate(() => __advance(6, 6)); await live(s); await pg.evaluate(() => __advance(10, 6)); }
await pg.evaluate(() => { document.getElementById('picsDetail').click(); }); await snap('detail');
await pg.evaluate(() => { const r = [...document.querySelectorAll('#pics .pv-row')][2]; r && r.dispatchEvent(new MouseEvent('click', { bubbles: true })); }); await snap('detail_pick');
await pg.evaluate(() => { document.getElementById('picsDetail').click(); __advance(5, 6); }); await snap('back_address');
await pg.evaluate(() => { __range.setCond({ up: 6, side: -4, surface: 'rough', mph: 14, from: 300 }); __advance(5, 5); }); await snap('address_cond');
await pg.evaluate(() => document.querySelector('#pics .pv-club').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await pg.waitForTimeout(200); await snap('clubstrip');
console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'no page errors');
await b.close();
