// The picture bar on the short game, headlessly: node tools/pictures/short-check.mjs [--w=844 --h=390] [--test=0] [--detail=1] [--tag=]
// Free practice from the 20 yd spot: ready, a live chip in flight, at rest; Landing spot: ready and at rest.
// Writes tools/review/out/pics_short_<view>[_tag].png and prints page errors.
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), OUT = path.join(REPO, 'tools/review/out'); fs.mkdirSync(OUT, { recursive: true });
const args = process.argv.slice(2), flag = k => (args.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const W = +(flag('w') || 844), H = +(flag('h') || 390), tag = flag('tag') ? '_' + flag('tag') : '', testOn = flag('test') !== '0', detail = flag('detail') === '1';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json' };
const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: W, height: H } }); pg.setDefaultTimeout(600000);
const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: '', contentType: 'text/css' });
  const f = path.join(REPO, decodeURIComponent(u.pathname)); try { return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); } catch (e) { return r.fulfill({ status: 404, body: '' }); } });
await pg.addInitScript(([t, d]) => { window.__lowq = true; window.__noVar = true; window.__testMode = t; try { localStorage.clear(); if (d) localStorage.setItem('vibegolf.pics.detail', '1'); } catch (e) { /* off */ } }, [testOn, detail]);
const snap = async v => { const f = path.join(OUT, `pics_short_${v}${tag}.png`); await pg.screenshot({ path: f }); console.log(f); };
const live = () => pg.evaluate(() => window.__short.live({ Speed: 52, VLA: 27, HLA: 0.8, TotalSpin: 5200, SpinAxis: 2, Club: { Speed: 44, Path: 1.2, FaceToTarget: 2.0, AngleOfAttack: -5.5 } }));
await pg.goto(`http://vibegolf.local/short-game.html?mode=free&spot=20`); await pg.waitForTimeout(2500);
await pg.evaluate(() => { __short.finish(); __advance(4, 4); }); await snap('ready');
await live(); await pg.evaluate(() => __advance(0.7, 3)); await snap('flight');
await pg.evaluate(() => __advance(5, 3)); await snap('rest');
await pg.evaluate(() => { __short.setMode('landing'); __short.finish(); __advance(4, 4); }); await snap('landing_ready');
await live(); await pg.evaluate(() => __advance(6, 3)); console.log(await pg.evaluate(() => __short.session.phase)); await snap('landing_rest');
console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'no page errors');
await b.close();
