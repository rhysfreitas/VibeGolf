// The play-data build's course check: a whole round of one course on auto-aim with simulated swings (?recsim=1),
// then the session record saved as an export for the report tool, and the fields that came out undefined.
//   node tools/tuning/course-check.mjs [course] [--render=120] [--holes=9] [--leave]
// --leave stops after two holes and leaves the page, to see the round written as left mid-round.
// Writes tools/tuning/out/check-course-<course>.json.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), OUT = path.join(REPO, 'tools/tuning/out');
fs.mkdirSync(OUT, { recursive: true });
const argv = process.argv.slice(2), flag = k => (argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const course = argv.find(a => !a.startsWith('--')) || 'aerie', R = +(flag('render') || 120), leave = argv.includes('--leave');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };

const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 844, height: 390 } }); pg.setDefaultTimeout(900000);
const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.route('**/*', r => {
  const u = new URL(r.request().url());
  if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: '', contentType: 'text/css' });
  const f = path.join(REPO, decodeURIComponent(u.pathname));
  try { return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); } catch (e) { return r.fulfill({ status: 404, body: '' }); }
});
await pg.addInitScript(() => { window.__lowq = true; window.__noVar = true; if (!sessionStorage.getItem('kept')) { try { localStorage.clear(); } catch (e) { /* off */ } sessionStorage.setItem('kept', '1'); } });
await pg.goto(`http://vibegolf.local/course.html?c=${course}&recsim=1`); await pg.waitForTimeout(2500);
await pg.evaluate(() => document.querySelector('#suGo').click()); await pg.waitForTimeout(800);
const n = await pg.evaluate(() => document.querySelectorAll('#scTable tbody tr[data-h]').length) || 9;
const holes = leave ? 2 : +(flag('holes') || n);
for (let h = 0; h < holes; h++) {
  await pg.evaluate(i => { __startHole(i); document.getElementById('skip')?.click(); }, h);
  await pg.evaluate(() => __advance(0.6)); await pg.waitForTimeout(300);
  for (let k = 0; k < 12; k++) {
    if (await pg.evaluate(() => __state.phase) === 'holed') break;
    await pg.keyboard.press('Space'); await pg.evaluate(r => __advance(14, r), R); await pg.waitForTimeout(900);
    await pg.evaluate(r => __advance(3, r), R); await pg.waitForTimeout(500);
  }
  const st = await pg.evaluate(() => ({ ph: __state.phase, s: __state.strokes }));
  console.log(`hole ${h + 1}: ${st.ph === 'holed' ? 'holed in ' + st.s : 'not finished, ' + st.s}`);
}
await pg.waitForTimeout(500);
const holesIn = await pg.evaluate(async () => {
  const { recorder } = await import('/src/recorder.js'), out = [];
  const walk = (o, at) => { if (o === undefined) out.push(at); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) walk(v, `${at}.${k}`); };
  for (const r of recorder.shots) walk(r, r.id);
  for (const r of recorder.rounds) walk(r, r.id);
  return out;
});
if (leave) { await pg.goto('http://vibegolf.local/practice.html'); await pg.waitForTimeout(800); }   // leaving the course page mid-round
const data = JSON.parse(await pg.evaluate(() => localStorage.getItem('vibegolf.sessions.v1')) || '{"sessions":[]}');
fs.writeFileSync(path.join(OUT, `check-course-${course}${leave ? '-left' : ''}.json`), JSON.stringify({ app: 'VibeGolf', kind: 'sessions', v: 1, sessions: data.sessions }, null, 1));
const shots = data.sessions.flatMap(s => s.shots), rounds = data.sessions.flatMap(s => s.rounds || []);
console.log(`${course}: ${shots.length} shot records (${shots.filter(s => s.course && s.course.rest).length} with a rest spot, ${shots.filter(s => s.course && s.course.hazard).length} with a hazard), ${rounds.filter(r => r.kind === 'hole').length} hole records, ${rounds.filter(r => r.kind === 'round').length} round records (${rounds.filter(r => r.kind === 'round').map(r => `finished ${r.finished}${r.quit ? ' at ' + JSON.stringify(r.quit) : ''}`).join('; ')}); undefined: ${holesIn.length ? holesIn.slice(0, 8).join(' ') : 'none'}; errors ${JSON.stringify(errs.slice(0, 4))}`);
await b.close();
