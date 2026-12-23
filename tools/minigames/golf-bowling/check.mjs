// Golf Bowling, looked at without a phone: both scenes from the tee, in the glide, by the pins (standing, struck, swept), on
// each lane, and a few frames played with the ideal swing. Serves the site itself.
//   node tools/minigames/golf-bowling/check.mjs [--scenes=room,neon] [--sizes=844x390,667x375,1280x720] [--lanes=110] [--only=tee,glide,strike,play] [--screen=9x12] [--out=dir]
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { createRequire } from 'module';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), arg = (k, d) => { const a = process.argv.find(q => q.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch (e) { pw = createRequire('/')('/opt/npm-tools/node_modules/playwright'); }
const M = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.bin': 'application/octet-stream', '.webmanifest': 'application/json' };
const OUT = arg('out', path.join(ROOT, 'tools/minigames/golf-bowling/out')); fs.mkdirSync(OUT, { recursive: true });
const scenes = arg('scenes', 'room,neon').split(','), sizes = arg('sizes', '844x390,667x375,1280x720').split(',').map(s => s.split('x').map(Number)), lanes = arg('lanes', '110').split(',').map(Number), only = arg('only', 'tee,glide,strike,play').split(','), scr = arg('screen', '');
const DIFF = { 85: 'Beginner', 110: 'Amateur', 130: 'Pro', 150: 'Tour' }, errors = [];
const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const id of scenes) for (const [w, h] of sizes) {
  const p = await b.newPage({ viewport: { width: w, height: h } }), tag = `${id}-${w}${scr ? '-screen' : ''}`; p.on('pageerror', e => errors.push(`${tag}: ${e.message}`)); p.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) errors.push(`${tag}: ${m.text().slice(0, 900)}`); });
  await p.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== 'v.local') return r.fulfill({ body: '' }); const f = ROOT + decodeURIComponent(u.pathname); try { return r.fulfill({ body: fs.readFileSync(f), contentType: M[path.extname(f)] || 'application/octet-stream' }); } catch (e) { errors.push(`${tag}: no ${u.pathname}`); return r.fulfill({ status: 404, body: '' }); } });
  await p.addInitScript(s => { window.__lowq = true; if (s) window.__screen = s; let a = 12345; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }, scr ? { dist: +scr.split('x')[0] * 0.3048, width: +scr.split('x')[1] * 0.3048 } : null);
  await p.goto(`http://v.local/golf-bowling.html?scene=${id}`); await p.waitForFunction(() => window.__bw && window.__kit, null, { timeout: 60000 }).catch(() => {}); if (errors.length && !(await p.evaluate(() => !!window.__bw))) { console.log(errors.join('\n')); break; }
  await p.waitForTimeout(400); const shot = n => p.screenshot({ path: `${OUT}/${tag}-${n}.png` });
  if (only.includes('tee')) await shot('start');
  for (const l of lanes) {
    if (l !== lanes[0]) { await p.reload(); await p.waitForFunction(() => window.__bw, null, { timeout: 60000 }); await p.waitForTimeout(300); }
    await p.evaluate(d => { for (const s of document.querySelectorAll('select')) if ([...s.options].some(o => o.value === d)) { s.value = d; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); } }, DIFF[l].toLowerCase()); await p.evaluate(l => __world.preload([l]), l);
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Start').click()); await p.waitForTimeout(1200); await p.evaluate(() => __advance(2.5)); await p.waitForTimeout(100); await p.evaluate(() => __advance(0.04));
    if (only.includes('tee')) { await shot(`${l}-tee`); console.log(tag, l, 'tee', JSON.stringify(await p.evaluate(() => { const i = __world.renderer.info.render; return { draws: i.calls, triangles: i.triangles }; }))); }
    const swing = () => p.evaluate(() => { const P = __kit.player; __bw.launch(__bw.aimFor(P.up, P.difficulty).ball, 'Ideal'); });
    if (only.includes('glide') || only.includes('strike')) {
      await swing(); const T = await p.evaluate(() => { const s = __bw.shot(); return { a: s.apexT, d: s.dDur, c: s.res.contactT, e: s.res.endT }; }); let t = 0; const to = async x => { await p.evaluate(s => __advance(Math.max(0.034, s)), x - t); t = x; };
      if (only.includes('glide')) for (const k of [0.3, 0.42, 0.5, 0.58, 0.7, 0.85]) { await to(T.a + T.d * k); await shot(`${l}-glide${Math.round(k * 100)}`); }
      if (only.includes('strike')) for (const [n, x] of [['near', T.c - 0.05], ['hit', T.c + 0.3], ['fall', T.c + 0.8]]) { await to(x); await shot(`${l}-${n}`); }
      if (only.includes('strike')) { console.log(tag, l, 'pins', JSON.stringify(await p.evaluate(() => { const i = __world.renderer.info.render; return { draws: i.calls, triangles: i.triangles }; }))); await p.evaluate(() => __advance(3)); await p.waitForTimeout(2300); await p.evaluate(() => __advance(0.9)); await shot(`${l}-sweep`); }
    }
    if (only.includes('play')) {
      const log = []; for (let n = 0; n < 40; n++) { const s = await p.evaluate(() => ({ ph: __kit.phase, f: __state.frame })); if (s.ph === 'over' || s.f >= 3) break; if (s.ph === 'aim') { await swing(); log.push(s.f + 1); } await p.evaluate(() => { for (let i = 0; i < 8; i++) __advance(0.5); }); await p.waitForTimeout(700); }
      console.log(tag, l, 'played', log.join(' '), await p.evaluate(() => `score ${__kit.players[0].score} strikes ${__kit.players[0].stats.strikes || 0} phase ${__kit.phase}`));
    }
  }
  await p.close();
}
console.log('errors', JSON.stringify([...new Set(errors)].slice(0, 12), null, 1)); await b.close(); process.exit(errors.length ? 1 : 0);
