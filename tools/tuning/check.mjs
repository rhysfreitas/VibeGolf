// The play-data build's headless check (claude/brief-play-data.md, "Checks"): a round of each mini game with
// simulated swings (?recsim=1, so they're recorded, marked live: false), a tap on the feel rating, then the session
// record saved as an export the report tool reads; the end screen at 844×390 and 667×375 to see the feel buttons fit.
// No server needed (served straight from the repo, like tools/review/page.mjs).
//   node tools/tuning/check.mjs [game ...] [--shots=40]
// Writes tools/tuning/out/check-<game>.json (the export), check-<game>-end-<w>x<h>.png, and prints the fields that
// came out empty. Then: node tools/tuning/report.mjs tools/tuning/out/check-*.json --sim
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), OUT = path.join(REPO, 'tools/tuning/out');
fs.mkdirSync(OUT, { recursive: true });
const GAMES = ['shape-it', 'golf-bowling', 'wedge-ladder', 'carnival-booth', 'island-hopper', 'horse', 'zombie-siege', 'zombies'];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.ktx2': 'image/ktx2' };
const args = process.argv.slice(2), flag = k => (args.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const games = args.filter(a => !a.startsWith('--')).length ? args.filter(a => !a.startsWith('--')) : GAMES;
const MAX = +(flag('shots') || 40);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = (...a) => { if (process.env.DEBUG) console.log(new Date().toISOString().slice(11, 19), ...a); };

const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const g of games) {
  const t0 = Date.now(), pg = await b.newPage({ viewport: { width: 667, height: 375 } }); pg.setDefaultTimeout(900000);
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: '', contentType: 'text/css' });
    const f = path.join(REPO, decodeURIComponent(u.pathname));
    try { return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); } catch (e) { return r.fulfill({ status: 404, body: '' }); }
  });
  await pg.addInitScript(() => { window.__lowq = true; window.__testMode = true; if (!sessionStorage.getItem('kept')) { try { localStorage.clear(); } catch (e) { /* off */ } sessionStorage.setItem('kept', '1'); } });
  log(g, 'goto'); await pg.goto(`http://vibegolf.local/${g}.html?recsim=1`); log(g, 'loaded');
  await pg.waitForFunction(() => !!document.querySelector('[data-go]') && (window.__ready === undefined || window.__ready), null, { timeout: 300000 }).catch(() => {});
  await sleep(1500);
  await pg.evaluate(() => document.querySelector('[data-go]').click()); await sleep(1500); log(g, 'started');
  const over = () => pg.evaluate(() => { const e = document.querySelector('[data-r=endScr]'); return !!e && !e.hidden; });
  let shots = 0, tries = 0;
  while (!(await over()) && shots < MAX && tries++ < MAX * 3) {
    const fired = await pg.evaluate(() => { const h = document.querySelector('.st-hit'); if (!h || h.disabled) return false; h.click(); return true; });
    if (fired) shots++; log(g, 'swing', shots, fired);
    await pg.evaluate(() => window.__advance(9)); await sleep(2800);
    await pg.evaluate(() => window.__advance(1));
    if (g === 'zombie-siege' || g === 'zombies') await pg.evaluate(() => window.__advance(20));   // let the horde come on
  }
  // a run game that hasn't ended: let the horde (or the clouds) finish it
  for (let i = 0; i < 40 && !(await over()); i++) { await pg.evaluate(() => window.__advance(30)); await sleep(1200); }
  const ended = await over();
  if (ended) await pg.evaluate(() => { const f = document.querySelector('[data-feel="right"]'); if (f) f.click(); });
  for (const [w, h] of [[844, 390], [667, 375]]) {
    await pg.setViewportSize({ width: w, height: h }); await sleep(400);
    const fit = await pg.evaluate(() => { const p = document.querySelector('[data-r=endPanel]'), f = document.querySelector('.mg-feel'); if (!f) return null; const r = f.getBoundingClientRect(), q = p.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), right: Math.round(r.right), panelBottom: Math.round(q.bottom), vw: innerWidth, vh: innerHeight, inView: r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth }; });
    await pg.screenshot({ path: path.join(OUT, `check-${g}-end-${w}x${h}.png`) });
    console.log(`  ${g} ${w}x${h} feel row`, JSON.stringify(fit));
  }
  // the records as the page holds them (undefined survives here; it would vanish from the JSON)
  const holesIn = await pg.evaluate(async () => {
    const { recorder } = await import('/src/recorder.js'), out = [];
    const walk = (o, at) => { if (o === undefined) out.push(at); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) walk(v, `${at}.${k}`); };
    for (const r of recorder.shots) if (r.game) walk(r, r.id);
    for (const r of recorder.rounds) walk(r, r.id);
    return out;
  });
  const exp = await pg.evaluate(() => localStorage.getItem('vibegolf.sessions.v1'));
  const data = JSON.parse(exp || '{"sessions":[]}');
  fs.writeFileSync(path.join(OUT, `check-${g}.json`), JSON.stringify({ app: 'VibeGolf', kind: 'sessions', v: 1, exported: new Date().toISOString(), sessions: data.sessions }, null, 1));
  const recs = data.sessions.flatMap(s => s.shots), rounds = data.sessions.flatMap(s => s.rounds || []), withGame = recs.filter(r => r.game);
  const holes = holesIn;
  console.log(`${g}: ${Math.round((Date.now() - t0) / 1000)}s, ${shots} swings, ended ${ended}; ${recs.length} shot records (${withGame.length} with ask/outcome), ${rounds.length} round records, feel ${rounds.map(r => r.feel).join(',')}; build ${recs[0] && recs[0].build}; undefined fields: ${holes.length ? holes.slice(0, 8).join(' ') : 'none'}; errors ${JSON.stringify(errs.slice(0, 3))}`);
  await pg.close();
}
await b.close();
