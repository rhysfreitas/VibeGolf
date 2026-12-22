// Mini-game tile thumbnails, rendered from the games themselves (the course tiles' counterpart is thumbs.mjs).
// Each game has a recipe: set up a moment worth showing (a pack of zombies caught by the blast, a ball through a
// gate, pins flying) and a camera chosen for the picture, not the play view (Rhys, 8 December 2026: the tiles may
// use another angle when it reads better). Then `python3 tools/review/thumbs.py` saves them as the 640x360 tiles
// and rebuilds the home card's Mini games picture.
//   node tools/review/game-thumbs.mjs [game ...] [--cand] [--w=1280 --h=720]
// Writes tools/review/out/thumb_<game>.png (the pick), or with --cand every candidate pose as
// thumb_<game>-<pose>.png (thumbs.py only takes the picks). Games as in games.mjs (default: all).
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { REPO, OUT } from './page.mjs';
import { GAMES } from './games.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const args = process.argv.slice(2), flag = k => (args.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const W = +(flag('w') || 1280), H = +(flag('h') || 720), CAND = args.includes('--cand');

// In the page: hold the camera at a pose at render time (the games re-place their camera every frame), and leave it
// there between frames so anything that reads the camera (Zombie Siege sizes far zombies by it) sees the same view.
const HOLD = () => {
  window.__hold = pose => {
    const c = __world.camera, R = __world.renderer;
    if (!window.__origRender) window.__origRender = R.render.bind(R);
    R.render = (s, cam) => {
      // the aim line and its marker (and anything a recipe hides) aren't in the picture
      s.traverse(o => { if ((o.isLine2 && o.renderOrder === 3) || (o.isSprite && o.renderOrder === 6) || (window.__thumbHide && window.__thumbHide(o))) o.visible = false; });
      if (cam === c && window.__gameFov && c.fov !== window.__gameFov) { c.fov = window.__gameFov; c.updateProjectionMatrix(); }
      if (cam === c && window.__pose) {
        const p = window.__pose; c.position.set(...p.pos); c.up.set(0, 1, 0); c.lookAt(...p.look);
        if (p.fov && c.fov !== p.fov) { c.fov = p.fov; c.updateProjectionMatrix(); }
        c.updateMatrixWorld();
      }
      window.__origRender(s, cam);
    };
    window.__pose = pose && !pose.game ? pose : null;
    window.__gameFov = pose && pose.game ? pose.fov : null; // the game's own camera, optionally a narrower lens
  };
};

// The ball (shot-view.js's: a 24 x 16 sphere of BALL_RADIUS) in world space, for framing.
const BALL = () => {
  let ball; __world.scene.traverse(o => { const p = o.geometry && o.geometry.parameters; if (o.isMesh && o.geometry.type === 'SphereGeometry' && p.widthSegments === 24 && p.heightSegments === 16 && p.radius < 0.05) ball = o; });
  return ball ? ball.getWorldPosition(new THREE.Vector3()).toArray() : null;
};
const v = (a, dx = 0, dy = 0, dz = 0) => [a[0] + dx, a[1] + dy, a[2] + dz];

// A recipe: `diff` (the start screen's difficulty), `setup(pg)` (after Start), `fire(pg)` (default: the tool's
// Ideal shot; returns anything the poses need), `times` (seconds after the shot, ascending) and
// `poses(info, B)` → named poses ({ pos, look, fov }, or `game: true` for the game's own camera), B the ball.
// The first time and the first pose are the pick; --cand renders every pose at every time.
const RECIPES = {
  // Golf Zombies: a pack walking up the lit Midway between the booths, a ball landing among them and throwing
  // them up; from low on the avenue behind the pack, the swing ride and the skyline's rides beyond
  'zombies': {
    async setup(pg) {
      await pg.waitForFunction(() => window.__ready, null, { timeout: 600000 });
      return pg.evaluate(() => {
        Object.assign(__zg.tune, { walkYdS: 9, packMin: 9, packMax: 10, packYd: 12, round1: 10, splitYd: 20 });
        if (__zg.kit.phase === 'setup') document.querySelector('[data-go]')?.click();
        let n = 0; while (n++ < 240 && !(__zg.G.target && __zg.G.target.distYd < 95 && __zg.G.target.n >= 6)) __advance(0.5);
        __zg.tune.walkYdS = 1.25; for (const z of __zg.run.zombies) z.speed = 1.25 * 0.9144;
        __zg.updateTarget(true);
        return __zg.G.target ? __zg.G.target.distYd : null;
      });
    },
    fire: pg => pg.evaluate(() => {
      __zg.shoot(true);
      let n = 0; while (n++ < 600 && !(__zg.sv.flight && __zg.sv.flight.landed)) __advance(1 / 30);
      const f = __zg.sv.flight, L = f.pts[f.landIdx].p;
      // the aim line, the target rings, and the blast's flat translucent dome and fire column (a dome and a pillar at
      // tile size, as in Zombie Siege's): the sparks, smoke and the bodies carry it
      window.__thumbHide = o => o.isLine2 || (o.isMesh && (o.geometry.type === 'RingGeometry'
        || (o.material.transparent && !o.isPoints && /^(Sphere|Cylinder)Geometry$/.test(o.geometry.type) && (o.geometry.parameters.widthSegments === 20 || o.geometry.parameters.radialSegments === 14))));
      return { x: L[0], z: L[2] };
    }),
    times: [0.22, 0.35, 0.55],
    poses: at => ({
      low: { pos: [at.x - 6, 1.2, at.z + 15], look: [at.x + 1, 4.5, at.z - 8], fov: 60 },
      avenue: { pos: [at.x + 5, 2.0, at.z + 20], look: [at.x - 1, 4.2, at.z - 12], fov: 58 },
      high: { pos: [at.x + 2, 9, at.z + 30], look: [at.x, 2, at.z - 30], fov: 55 },
    }),
  },
  'zombie-siege': {
    diff: 'normal',
    async setup(pg) {
      return pg.evaluate(async () => {
        const L = await import('/src/minigames/zombie-logic.js'), G = __zs;
        G.nextWaveIn = 1e9; // no waves: just the pack set out below
        let id = 9000;
        const add = (type, x, z, extra = {}) => { const T = L.TYPES[type]; const zb = { id: id++, type, x, z, hp: T.hp, speed: T.speed * (0.92 + Math.random() * 0.16), alive: true, state: 'walk', wob: Math.random() * 6.28, delay: 0, ...extra }; G.zombies.push(zb); __horde.add(zb); return zb; };
        // the pack at about 85 yd, a bloater and a tank in it, stragglers either side and further back
        const cx = 6, cz = -82;
        const ring = [[0, 0], [2.5, 1.2], [-2.2, 1.6], [1.0, -2.4], [-1.6, -1.8], [3.6, -1.0], [-3.8, 0.2], [0.6, 3.2], [-0.8, 4.4], [4.4, 2.8], [-4.4, 3.2], [2.2, -4.2], [-3.0, -3.8], [5.4, 0.8]];
        ring.forEach(([dx, dz], i) => add(i === 3 ? 'bloater' : i === 7 ? 'tank' : 'pack', cx + dx, cz + dz, { pack: 1 }));
        add('walker', cx - 22, cz + 6); add('walker', cx + 20, cz - 3); add('walker', cx - 13, cz + 24); add('walker', cx + 15, cz + 21);
        add('bloater', cx - 30, cz - 14); add('walker', cx + 28, cz - 20); add('tank', cx - 5, cz - 40);
        __advance(2.2, 4);
      });
    },
    // fire an Ideal shot: the game aims at the biggest group; step to the moment it lands and goes off. For the
    // picture the bodies are thrown higher than in play (twice the lift), and two survivors are set walking in the
    // foreground between the camera and the fire. Times are then from the blast.
    async fire(pg) {
      return pg.evaluate(async () => {
        document.querySelector('.st-ideal')?.click();
        let n = 0; while (!__zs.lastBlast && n++ < 400) __advance(1 / 30);
        const at = { x: __zs.lastBlast.x, z: __zs.lastBlast.z };
        for (const zb of __zs.zombies) { const h = __horde.get(zb.id); if (h && h.dead) { h.dead.vy *= 2; h.dead.vx *= 0.8; h.dead.vz *= 0.8; } }
        const L = await import('/src/minigames/zombie-logic.js');
        [['walker', 4.2, 9.5], ['tank', -5.5, 8.0]].forEach(([type, dx, dz], i) => { const T = L.TYPES[type]; const zb = { id: 9900 + i, type, x: at.x + dx, z: at.z + dz, hp: T.hp, speed: T.speed, alive: true, state: 'walk', wob: i * 2, delay: 0 }; __zs.zombies.push(zb); __horde.add(zb); });
        // the next shot's aim marker (reticle, beacon, chevron) and the blast-radius ring are play aids; the
        // fireball's flat translucent dome and the fire column read as a dome and a pillar at tile size, and the
        // dark dirt as holes in the fire, so the sparks carry the blast; a third of each zombie's goo is kept
        // (a green wall otherwise); the tracer is gone by now in play
        window.__thumbHide = o => {
          if (o.isLine2) return true;
          if (o.isPoints && o.parent === __world.scene) {
            const n = o.geometry.attributes.position.count;
            if (n === 26) o.geometry.setDrawRange(0, 9);
            return n === 70 && o.material.blending === THREE.NormalBlending;
          }
          if (!o.isMesh || o.parent !== __world.scene) return false;
          const c = o.material.color && o.material.color.getHex(), g = o.geometry.parameters || {}, t = o.geometry.type;
          return c === 0xffb040 || c === 0xffc860 || t === 'RingGeometry' || (t === 'SphereGeometry' && g.radius === 1 && g.widthSegments === 20)
            || (t === 'CylinderGeometry' && g.openEnded && g.radiusTop === 0.6);
        };
        return at;
      });
    },
    times: [0.3, 0.2],
    poses: at => ({
      // low and close, in front of the pack and off to the side: survivors walking at you, the pack thrown up in the fire
      near: { pos: [at.x + 5, 1.0, at.z + 16.5], look: [at.x + 0.5, 5.0, at.z], fov: 62 },
      b: { pos: [at.x + 6, 1.0, at.z + 20], look: [at.x + 0.5, 4.8, at.z], fov: 56 },
    }),
  },
  // Launch Bay: a 5 iron out of the open stern through the gates (a draw on Beginner's tall gates)
  'shape-it': {
    times: [3.67, 2.6],
    poses: (_, B) => ({
      high: { pos: [-9, 9, 2], look: [1, 9, -120], fov: 55 },
      deck: { pos: [-5.5, 0.9, 5], look: [1.5, 11, -110], fov: 58 },
      stern: { pos: [5, 5.5, 13], look: [0, 13, -140], fov: 50 },
    }),
  },
  // Island Hopper: from behind the tee island and above, the arc out to the Mid island's pad with the layers of
  // islands beyond
  'island-hopper': {
    fire: pg => pg.evaluate(() => { document.querySelector('.st-ideal')?.click(); const T = __ih.target; return { x: T.x, y: T.y, z: T.z }; }),
    times: [5.67, 4.6],
    poses: T => ({
      high: { pos: [T.x * 0.3 - 10, 30, 10], look: [T.x, T.y, T.z], fov: 44 },
      behind: { pos: [-8, 16, 20], look: [T.x * 0.8, T.y + 4, T.z * 0.8], fov: 46 },
      side: { pos: [T.x * 0.5 - 42, 12, T.z * 0.5 + 10], look: [T.x * 0.7, 4, T.z * 0.8], fov: 55 },
    }),
  },
  // Golf HORSE: a 9 iron dropping into a ring in the floodlit cul-de-sac
  'horse': {
    times: [5.77, 6.0],
    poses: (_, B) => ({
      high: { pos: [6, 26, -40], look: [-8, 0, -140], fov: 50 },
      street: { pos: [24, 16, -88], look: [-9, 2, -142], fov: 52 },
      back: { pos: [-22, 7, -178], look: [-4, 10, -100], fov: 55 },
    }),
  },
  // Carnival Booth: the sand wedge into a tin can, the can on its way off the shelf. Ideal plays down your line
  // (auto-aim is off), so the aim is turned to the game's target can first, as a player would.
  'carnival-booth': {
    fire: pg => pg.evaluate(() => { const a = __cb.aim; __kit.aimAt(a.x, a.z); __advance(0.1); document.querySelector('.st-ideal')?.click(); return a; }),
    times: [4.03, 3.7],
    poses: A => ({
      can: { pos: [A.x + 15, 3.5, A.z + 18], look: [A.x, 5, A.z - 1], fov: 50 },
      arch: { pos: [2, 7, 14], look: [A.x * 0.4, 6, A.z], fov: 46 },
      canL: { pos: [A.x - 12, 3, A.z + 20], look: [A.x + 2, 5.5, A.z - 1], fov: 52 },
    }),
  },
  // Shooting Gallery: a pitching wedge into the raccoon on the bluff's fourth ledge, the plate popping in a shower of
  // sparks, from beside the bluff with the cabin's plates beyond (or from inside the booth past its post and beam)
  'shooting-gallery': {
    fire: pg => pg.evaluate(() => {
      __sg.pickTarget(__sg.G.lay.targets.findIndex(t => t.name === 'Raccoon')); __advance(0.1);
      document.querySelector('.st-ideal')?.click(); const t = __sg.T(), h = __sg.G.shot.hit;
      return { x: t.x, y: t.y, z: t.z, t: h ? h.t : 3 };
    }),
    times: A => [A.t + 0.25, A.t - 0.12],
    poses: A => ({
      ledge: { pos: [A.x + 14, A.y + 2, A.z + 26], look: [A.x, A.y, A.z], fov: 50 },
      booth: { pos: [-1.6, 2.4, 2.6], look: [A.x * 0.55, A.y * 0.55, A.z * 0.8], fov: 56 },
    }),
  },
  // Trouble Shooters: a minute into Greenkeeper's Nightmare, gophers up on the greens and their trails creeping, a
  // ball on its way down to the most urgent one, seen from the mat in the barn's doorway
  'trouble-shooters': {
    fire: pg => pg.evaluate(() => {
      __advance(58); const { G, SC, TL, pickTarget } = __ts, i = TL.mostUrgent(SC, G.st); pickTarget(i, { quiet: true }); __advance(0.1);
      document.querySelector('.st-ideal')?.click(); const g = SC.SPOTS[i];
      return { x: g.x, y: g.y, z: -g.d };
    }),
    times: () => [1.6, 1.0],
    // the scene is a picture from the tee's eye, so only that place shows it right
    poses: A => ({
      barn: { pos: [0, 1.6, 4.5], look: [A.x * 0.25, -9, -105], fov: 40 },
    }),
  },
  // Cannon Duel: the hill forts mid-duel from over your own battery, two of their pieces down and one of yours, a ball
  // on its way to their gatehouse
  'cannon-duel': {
    fire: pg => pg.evaluate(() => {
      const { G, CD, launch, pick, solveFor } = __cdu, d = G.duel; d.sides[1].mask = CD.FULL & ~1 & ~(1 << 3); d.sides[0].mask = CD.FULL & ~1; __world.show(d); G.cpu.next = 99;
      pick(1); launch(solveFor(1).ball, 'Ideal'); const p = G.S.pieces[1]; return { x: p.x, y: p.y, z: -p.d };
    }),
    times: () => [2.4, 1.8],
    poses: () => ({
      over: { pos: [-34, 22, 30], look: [8, 4, -120], fov: 46 },
      game: { game: true },
    }),
  },
  // Carnival Derby: the toy Derby mid-race, the horses strung out along the board, a ball coming down on the blue ring;
  // the play view, since the board and the rings fill it
  'carnival-derby': {
    fire: pg => pg.evaluate(() => {
      const { G, DL, launch, solveNow } = __cd, pr = [7, 9, 4]; G.race.racers.forEach((r, i) => { r.prog = pr[i] ?? 0; }); __world.show(G.race); G.rivals.forEach(v => { v.next = 99; });
      launch(solveNow().ball, 'Ideal'); const T = G.S.targets[DL.SEATS[0]]; return { x: T.x, y: T.y, z: T.z };
    }),
    times: () => [3.0, 2.2],
    poses: () => ({
      game: { game: true },
      bay: { pos: [-34, 7, 16], look: [22, -2, -150], fov: 44 },
    }),
  },
  // Wedge Ladder: the lob wedge coming down into a zone on the runway at sunrise
  'wedge-ladder': {
    times: [3.77, 3.45],
    poses: () => ({
      corner: { pos: [-14, 2.5, -2], look: [2, 9, -50], fov: 55 },
      behind: { pos: [-5, 7, 12], look: [0, 7, -55], fov: 48 },
      profile: { pos: [32, 3.5, -32], look: [0, 8, -34], fov: 58 },
    }),
  },
  // Golf Bowling: the crash into the pins, from the game's own glide down the lane, on the tool's Punch (the game:
  // "a low, hot punch hits hardest"). The pin action is the game's own physics with a random seed each throw, so
  // the same Ideal shot is thrown with 40 seeds (re-launched before it flies) and the one where the most pins go
  // down and fly highest is kept: a lucky roll, not a staged one. The moment is when the pins are highest.
  'golf-bowling': {
    fire: pg => pg.evaluate(() => {
      [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Punch')?.click();
      let cap = null; const orig = __world.playPins; __world.playPins = tr => { cap = tr; orig(tr); };
      const real = Math.random, throwWith = r => { let first = true; Math.random = () => (first ? (first = false, r) : real()); __kit.phase = 'aim'; cap = null; document.querySelector('.st-ideal')?.click(); Math.random = real; return cap; };
      const rate = tr => {
        const ts = Object.values(tr); if (!ts.length) return null;
        const down = ts.filter(k => { const f = k[k.length - 1]; return Math.abs(f[4]) + Math.abs(f[6]) > 0.8; }).length;
        const t0 = Math.min(...ts.map(k => k[0][0])); let tBest = t0, hBest = -1;
        for (let t = t0; t < t0 + 1.6; t += 1 / 30) { let h = 0; for (const k of ts) { const f = k.find(q => q[0] >= t) || k[k.length - 1]; h += Math.min(f[2], 12); } if (h > hBest) { hBest = h; tBest = t; } }
        return { down, hBest, tBest };
      };
      let best = null;
      for (let k = 0; k < 40; k++) { const r = (k + 0.5) / 40, q = rate(throwWith(r) || {}); if (q && (!best || q.down > best.down || (q.down === best.down && q.hBest > best.hBest))) best = { r, ...q }; }
      throwWith(best.r);
      return best;
    }),
    times: B => [B.tBest - 0.1, B.tBest - 0.2],
    poses: () => ({ glide: { game: true, fov: 27 } }),
  },



};

const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errs = [];
const games = args.filter(a => !a.startsWith('--')).length ? args.filter(a => !a.startsWith('--')) : GAMES.filter(g => RECIPES[g]);
for (const g of games) {
  const R = RECIPES[g]; if (!R) { console.log(g, 'no recipe'); continue; }
  {
    const t0 = Date.now(), pg = await b.newPage({ viewport: { width: W, height: H } }); pg.setDefaultTimeout(1200000);
    pg.on('pageerror', e => errs.push(`${g}: ${e.message}`));
    await pg.route('**/*', r => {
      const u = new URL(r.request().url());
      if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: '', contentType: 'text/css' });
      const f = path.join(REPO, decodeURIComponent(u.pathname));
      try { return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); } catch (e) { return r.fulfill({ status: 404, body: '' }); }
    });
    await pg.addInitScript(() => {
      window.__lowq = true; try { localStorage.clear(); } catch (e) { /* off */ }
      // the game's own loop runs in real time, and a software frame takes seconds: once the moment is set up only
      // __advance moves time (window.__freeze)
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = cb => raf(t => { if (window.__freeze) window.requestAnimationFrame(cb); else cb(t); });
      let s = 20261208; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    });
    await pg.goto(`http://vibegolf.local/${g}.html`); await pg.waitForTimeout(2500);
    if (R.diff) await pg.evaluate(d => { const el = document.querySelector('#pd0'); if (el) { el.value = d; el.dispatchEvent(new Event('change', { bubbles: true })); el.dispatchEvent(new Event('input', { bubbles: true })); } }, R.diff);
    await pg.evaluate(() => document.querySelector('[data-go]')?.click()); await pg.waitForTimeout(1500);
    await pg.evaluate(() => __advance(1.0, 3));
    await pg.evaluate(HOLD);
    await pg.evaluate(() => { window.__freeze = true; });
    if (R.setup) await R.setup(pg);
    await pg.evaluate(`window.__ball = ${BALL.toString()}`);
    const info = R.fire ? await R.fire(pg) : await pg.evaluate(() => { document.querySelector('.st-ideal')?.click(); return null; });
    // nothing but the 3D view
    await pg.addStyleTag({ content: 'body *{visibility:hidden!important}' });
    await pg.evaluate(() => __world.renderer.domElement.style.setProperty('visibility', 'visible', 'important'));
    const tl = typeof R.times === 'function' ? R.times(info) : R.times;
    if (args.includes('--debug')) console.log(g, JSON.stringify(info));
    const times = CAND ? [...tl].sort((a, c) => a - c) : [tl[0]];
    let now = 0;
    for (const t of times) {
      if (t > now) { await pg.evaluate(dt => __advance(dt), t - now); now = t; }
      const B = await pg.evaluate(() => __ball());
      for (const [pi, [name, pose]] of Object.entries(R.poses(info, B)).entries()) {
        if (!CAND && pi) break;
        // render once to put the camera there, then one frame so anything sized by the camera (far zombies grow to
        // stay readable from the tee; the ball keeps a couple of pixels) is sized for this view
        await pg.evaluate(p => { __hold(p); __world.renderer.render(__world.scene, __world.camera); __advance(1 / 30); }, pose); now += 1 / 30;
        const file = CAND ? `thumb_${g}-${name}-${+t.toFixed(2)}.png` : `thumb_${g}.png`;
        await pg.screenshot({ path: path.join(OUT, file) });
      }
    }
    console.log(g, 'done', Math.round((Date.now() - t0) / 1000) + 's');
    await pg.close();
  }
}
console.log('errors', JSON.stringify(errs));
await b.close();
