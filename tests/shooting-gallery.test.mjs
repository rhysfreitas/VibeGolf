// The Shooting Gallery's rules (src/minigames/gallery-logic.js) and its first scene, the Backwoods camp
// (src/minigames/gallery/backwoods.js). claude/brief-shooting-gallery.md, "Checks".
import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../src/physics.js';
import { toolBall } from '../src/minigames/aim.js';
import { CLUBS } from '../src/minigames/shape-it-logic.js';
import * as G from '../src/minigames/gallery-logic.js';
import * as S from '../src/minigames/gallery/backwoods.js';

const AM = G.DIFFICULTIES.find(d => d.id === 'amateur');
const sim = b => simulate(b, { groundAt: G.groundFor(S), flightOnly: true });
// a straight line of flight points from a to b (metres), for hand-made shots
const line = (a, b, n = 200, dt = 0.01) => Array.from({ length: n + 1 }, (_, k) => ({ t: k * dt, phase: 'flight', p: a.map((v, j) => v + (b[j] - v) * k / n) }));
const thru = (t, du = 0, dv = 0) => { // a line from the tee through a point on target t's plate (du, dv metres from its middle)
  const q = [t.x + t.r[0] * du, t.y + dv, t.z + t.r[2] * du], L = Math.hypot(...q), far = q.map(v => v / L * (L + 8));
  return line([0, 0.3, 0], far);
};

test('the camp: 36 targets on seven set pieces, five surprises and one hidden', () => {
  assert.equal(S.TARGETS.length, 36);   // Rhys, 22 December 2026: "50ish targets is a lot"
  assert.deepEqual([...new Set(S.TARGETS.map(t => t.set))].sort(), Object.keys(S.SETS).sort());
  assert.equal(S.TARGETS.filter(t => t.surprise).length, 5);
  assert.deepEqual(S.TARGETS.filter(t => t.hidden).map(t => t.name), ['The shy one']);
  for (const t of S.TARGETS) assert.ok(t.points > 0 && t.w > 0 && t.h > 0 && t.d > 25 && t.d < 220, t.name);
  for (const name of Object.keys(S.SURPRISES)) assert.ok(S.TARGETS.find(t => t.name === name && t.surprise), name);
  // the far end keeps targets out near 200 yd with elevation (Rhys liked them)
  assert.ok(S.TARGETS.some(t => t.d / G.YD > 200 && t.y > 15));
});

test('a plate is hit by the flight crossing it; the first plate crossed wins', () => {
  const lay = G.layout(S, AM), T = lay.targets;
  const frog = T.find(t => t.name === 'Bullfrog');
  let r = G.findHit(thru(frog), lay, S);
  assert.equal(r.hit.kind, 'target'); assert.equal(r.hit.i, frog.i); assert.ok(r.hit.bull);
  r = G.findHit(thru(frog, frog.w / 2 + 0.4), lay, S);
  assert.ok(!r.hit || r.hit.i !== frog.i);
  // two hand-made plates one behind the other: the near one wins
  const two = { ...S, TARGETS: [{ ...S.TARGETS[0], i: 0, x: 0, y: 2, d: 40 }, { ...S.TARGETS[1], i: 1, x: 0, y: 3, d: 60 }] };
  const l2 = G.layout(two, AM);
  r = G.findHit(line([0, 0.5, 0], [0, 4.2, -80]), l2, two);
  assert.equal(r.hit.i, 0);
  // and a flight that only meets the far one
  r = G.findHit(line([0, 5, 0], [0, 3.1, -80]), l2, two);
  assert.equal(r.hit.i, 1);
});

test('the dot is the middle of the plate at every difficulty', () => {
  for (const d of G.DIFFICULTIES) {
    const lay = G.layout(S, d);
    for (const name of ['Mailbox', 'Black bear', 'Lookout bell']) {
      const t = lay.targets.find(q => q.name === name);
      assert.ok(Math.abs(t.bullR - G.BULL * (t.w + t.h) / 4) < 1e-9);
      assert.ok(G.findHit(thru(t, 0, t.bullR * 0.8), lay, S).hit.bull, `${d.id} ${name} inside the dot`);
      const edge = G.findHit(thru(t, 0, Math.min(t.h / 2 - 0.05, t.bullR * 1.3)), lay, S).hit;
      assert.equal(edge.i, t.i); assert.ok(!edge.bull, `${d.id} ${name} outside the dot`);
    }
  }
  // sizes scale with difficulty, from the plate's foot
  const a = G.layout(S, AM).targets[8], b = G.layout(S, G.DIFFICULTIES[0]).targets[8];
  assert.ok(Math.abs(b.w / a.w - 1.3) < 1e-9);
  assert.ok(Math.abs((b.y - b.h / 2) - (a.y - a.h / 2)) < 1e-9);
});

test('rock, the cabin and the ground stop the ball and score nothing', () => {
  const lay = G.layout(S, AM);
  // a low line into the canyon wall, left
  let r = G.findHit(line([0, 0.2, 0], [-70, 0, -40]), lay, S);
  assert.equal(r.hit.kind, 'solid'); assert.equal(r.hit.what, 'rock');
  // into the top of the cabin's wall, over the dinner triangle
  r = G.findHit(line([0, 1, 0], [-22, 19.4, -124]), lay, S);
  assert.equal(r.hit.kind, 'solid'); assert.equal(r.hit.what, 'cabin');
  // a ball that dives off the front of the deck into the creek; one that never gets up hits the deck
  r = G.findHit(line([0, 0.4, -2], [0, -6.5, -14]), lay, S);
  assert.equal(r.hit.what, 'ground');
  r = G.findHit(line([0, 0, 0], [0, -1, -3]), lay, S);
  assert.equal(r.hit.what, 'deck');
  // the ball drops to the floor under where it stopped
  const into = line([0, 0.2, 0], [-70, 0, -40]), pts = G.dropAfter(into, G.findHit(into, lay, S).hit, S);
  assert.equal(pts[pts.length - 1].p[1], S.GY);
});

test('the booth: a high lob clears the front beam, nothing low in front of the ball', () => {
  const lay = G.layout(S, AM), B = S.BOOTH;
  for (const vla of [40, 50, 58]) {
    const r = sim({ Speed: 60, VLA: vla, HLA: 0, TotalSpin: 9000, SpinAxis: 0 });
    const h = G.findHit(r.pts, lay, S).hit;
    assert.ok(!h || h.kind === 'target' || !['beam', 'roof'].includes(h.what), `${vla}°`);
  }
  for (let x = -1.5; x <= 1.5; x += 0.5) for (let d = 0.2; d <= 3; d += 0.2) for (let y = 0; y < 1.5; y += 0.25) {
    const w = G.solidAt(S, x, y, -d); assert.ok(!w, `${w} at ${x}, ${y}, ${d}`);
  }
  assert.ok(B.x1 - B.x0 >= 13 && B.x1 - B.x0 <= 15, 'about 14 m wide');
  assert.equal(B.bays.length, 4); assert.equal(B.bays[B.you], 0);
});

test('no target hides another dot from the tee, and none sits inside rock, at any size', () => {
  for (const d of G.DIFFICULTIES) {
    const lay = G.layout(S, d);
    for (const t of lay.targets) {
      assert.equal(G.plateBuried(S, lay, t.i), null, `${d.id} ${t.name} buried`);
      const b = G.sightBlocker(S, lay, t.i);
      assert.equal(b, null, `${d.id} ${t.name}'s dot hidden by ${b && (b.i != null ? lay.targets[b.i].name : b.what)}`);
    }
  }
});

test('every target is reachable: under a full swing’s height at its distance, and its foot above the ground', () => {
  const full = CLUBS.map(c => sim(toolBall(c, 1, 0)));
  const reach = D => Math.max(...full.map(r => { let m = -Infinity; for (const q of r.pts) if (Math.abs(Math.hypot(q.p[0], q.p[2]) - D) < 1.5) m = Math.max(m, q.p[1]); return m; }));
  for (const d of G.DIFFICULTIES) for (const t of G.layout(S, d).targets) {
    const D = Math.hypot(t.x, t.z);
    assert.ok(t.y + t.h / 2 < reach(D) + 2, `${d.id} ${t.name}: top ${(t.y + t.h / 2).toFixed(1)} m, a full swing reaches ${reach(D).toFixed(1)} at ${D.toFixed(0)} m`);
    assert.ok(G.floorBelow(S, t.x, t.y - t.h / 2, t.z) <= t.y - t.h / 2 + 1e-6, `${d.id} ${t.name} under the ground`);
  }
});

test('the Ideal swing hits every target, at every difficulty', () => {
  for (const d of G.DIFFICULTIES) {
    const lay = G.layout(S, d);
    for (const t of lay.targets) {
      const sol = G.solveClear(sim, CLUBS, t, lay, S, { toolBall });
      const h = G.findHit(sim(sol.ball).pts, lay, S).hit;
      assert.ok(h && h.kind === 'target' && h.i === t.i, `${d.id} ${t.name}: ${h ? h.kind === 'target' ? lay.targets[h.i].name : h.what : 'nothing'}`);
    }
  }
});

test('solo: every target pays once, at its best', () => {
  const t = { i: 3, points: 200 }, paid = [];
  assert.equal(G.soloAward(paid, t, false), 200);
  assert.equal(G.soloAward(paid, t, false), 0);
  assert.equal(G.soloAward(paid, t, true), 200);    // a dot later tops it up to double
  assert.equal(G.soloAward(paid, t, true), 0);
});

test('the race: claim, steal, lock', () => {
  const T = [{ i: 0, points: 100 }, { i: 1, points: 300 }], st = G.createRace(2);
  assert.deepEqual(G.raceHit(st, 0, 0, false), { result: 'claim', from: -1 });
  assert.deepEqual(G.raceHit(st, 0, 0, false), { result: 'keep', from: -1 });
  assert.deepEqual(G.raceHit(st, 0, 1, false), { result: 'steal', from: 0 });
  assert.equal(G.raceScore(st, 0, T), 0); assert.equal(G.raceScore(st, 1, T), 100);
  assert.deepEqual(G.raceHit(st, 0, 0, true), { result: 'lock', from: 1 });   // a dot takes it and locks it
  assert.deepEqual(G.raceHit(st, 0, 1, true), { result: 'locked', from: 0 }); // a locked target never changes hands
  assert.deepEqual(G.raceHit(st, 0, 1, false), { result: 'locked', from: 0 });
  assert.equal(G.raceScore(st, 0, T), 100);
  assert.ok(!G.raceOver(st));
  G.raceHit(st, 1, 1, false);
  assert.deepEqual(G.raceHit(st, 1, 1, true), { result: 'lock', from: -1 });  // a dot on your own locks it
  assert.ok(G.raceOver(st));                                                   // all locked: the race is over
  assert.equal(G.raceScore(st, 1, T), 300);
});

/* ---------- the second scene: the Old West town (src/minigames/gallery/oldwest.js) ---------- */
const W = await import('../src/minigames/gallery/oldwest.js');
const wsim = b => simulate(b, { groundAt: G.groundFor(W), flightOnly: true });

test('the Old West: 36 targets on seven set pieces, four surprises, one hidden, four ore carts', () => {
  assert.equal(W.TARGETS.length, 36);
  assert.deepEqual([...new Set(W.TARGETS.map(t => t.set))].sort(), Object.keys(W.SETS).sort());
  assert.equal(Object.keys(W.SETS).length, 7);           // the "every set piece" challenge's goal
  assert.equal(W.TARGETS.filter(t => t.surprise).length, 4);
  assert.deepEqual(W.TARGETS.filter(t => t.hidden).map(t => t.name), ['The shy one']);
  assert.equal(W.TARGETS.filter(t => t.moving).length, 4);
  for (const name of Object.keys(W.SURPRISES)) assert.ok(W.TARGETS.find(t => t.name === name && t.surprise), name);
  // the left is high and close, the right is open: the mine's targets are nearer and higher than the open range's
  const mine = W.TARGETS.filter(t => t.set === 'mine'), range = W.TARGETS.filter(t => t.set === 'range');
  assert.ok(mine.every(t => t.x < -10 && t.d < 80) && Math.max(...mine.map(t => t.y)) > 22);
  assert.ok(range.every(t => t.x > 60 * W.SQUEEZE && t.d > 135));   // the town is squeezed sideways for a projector's view
});

test('the rock the ball hits is the land that is drawn: ledges, the ground, and clear air over them', () => {
  for (const SC of [S, W]) {
    assert.equal(SC.LAND.nx * SC.LAND.nd, atob(SC.LAND.data).length);
    assert.equal(SC.SLABS.length, 0);
    // most of the drums the land was cut from are still rock under their tops, and open just over them
    let rock = 0, open = 0, n = 0;
    for (const s of SC.DRUMS) { if (s.d < 8 || s.d > 225 || Math.abs(s.x) > 95) continue; n++; if (G.solidAt(SC, s.x, Math.max(s.y0, SC.GY) + 0.5 + (s.y1 - Math.max(s.y0, SC.GY)) * 0.3, -s.d)) rock++; if (G.landAt(SC, s.x, s.d) <= s.y1 + 2.5 || SC.DRUMS.some(q => q !== s && q.y1 > s.y1 && G.inSlabXZ(q, s.x, s.d))) open++; }
    assert.ok(rock / n > 0.9 && open / n > 0.8, `${SC.ID}: ${rock} rock, ${open} open of ${n}`);
    assert.equal(G.landAt(SC, 500, 50), -Infinity);
  }
});

test('every target has its cut-out in both pictures, and stands where it was rendered', async () => {
  for (const id of ['backwoods', 'oldwest', 'carnival']) {
    const SC = await import(`../src/minigames/gallery/${id}.js`), { SHEET } = await import(`../src/minigames/gallery/sheet-${id}.js`), lay = G.layout(SC, AM, 0);
    for (const [eye, E] of [['wide', { z: 4.5, pitch: Math.atan2(1.6, 4.5) - Math.atan(0.9 * Math.tan(23 * Math.PI / 180)) }], ['screen', { z: 0, pitch: 0 }]]) {
      assert.ok(SHEET[eye], `${id}: no ${eye} pictures`);
      const cp = Math.cos(E.pitch), sp = Math.sin(E.pitch);
      for (const t of lay.targets) {
        const like = /^Duck/.test(t.name) ? 'Duck 1' : /^Ore cart/.test(t.name) ? 'Ore cart 1' : t.name, rec = SHEET[eye][SC.TARGETS.find(q => q.name === like).i];
        if (t.hidden && !rec) continue;                     // two eyes in the dark, drawn live when they are too small to cut out
        assert.ok(rec, `${id} ${eye}: no cut-out for ${t.name}`);
        if (t.moving) { assert.equal(rec.pose.length, 3); continue; }
        // the dot sits on its prop: its place in the picture is inside the cut-out (a moved target needs a new render)
        const dy = t.y - 1.6, dz = t.d + E.z, f = dz * cp - dy * sp, a = t.x / f, b = (dy * cp + dz * sp) / f, [x0, y0, x1, y1] = rec.r, m = 0.25 * (y1 - y0);
        assert.ok(a > x0 - m && a < x1 + m && b > y0 - m && b < y1 + m, `${id} ${eye}: ${t.name} is off its cut-out`);
      }
    }
  }
});

test('the Old West: the trestle’s deck stops a ball', () => {
  const A = W.TRESTLE.a, B = W.TRESTLE.b, mid = [0, 1, 2].map(k => (A[k] + B[k]) / 2);
  assert.equal(G.solidAt(W, mid[0], mid[1] - 0.4, -mid[2]), 'trestle');
  assert.equal(G.solidAt(W, mid[0], mid[1] + 1, -mid[2]), null);
  assert.equal(G.solidAt(W, mid[0], mid[1] - 3, -mid[2]), null);                                       // a ball flies under it
});

test('the Old West: the ore carts glide all the time, slowly, pay more, and the track leaves the scene', () => {
  const carts = W.TARGETS.filter(t => t.moving);
  assert.equal(W.LIVE, true);
  for (let sec = 0; sec < 400; sec += 7) {
    const f = carts.map((t, k) => W.cartT(k, sec)).sort((a, b) => a - b);
    assert.ok(f[0] >= W.TRESTLE.from - 1e-9 && f[3] <= 0.97 + 1e-9);
    const lay = G.layout(W, AM, sec);
    for (const t of carts) {
      const p = W.place(t, sec), q = lay.targets[t.i];
      assert.ok(Math.abs(q.x - p.x) < 1e-9 && Math.abs(q.y - q.h / 2 - p.y) < 1e-9);
      // slow: about a metre a second, and at(dt) is where it has got to
      const p2 = W.place(t, sec + 1), sp = Math.hypot(p2.x - p.x, p2.d - p.d);
      if (W.cartT(carts.indexOf(t), sec) < 0.95) assert.ok(sp > 0.5 && sp < 1.5, `speed ${sp}`);
      const c = q.at(1); assert.ok(Math.abs(c.x - p2.x) < 1e-9 && Math.abs(c.z + p2.d) < 1e-9);
    }
    assert.ok(lay.targets.filter(t => t.moving && !t.away).length >= 2, 'two carts or more in play');
  }
  // they pay more than anything standing still of their size
  const still = Math.max(...W.TARGETS.filter(t => !t.moving && t.size === 'M').map(t => t.points));
  for (const t of carts) assert.ok(t.points > still, `${t.name} ${t.points}`);
  // the track climbs out of the top of the view past the mine (the tee camera sees 23 degrees above level)
  const end = W.deckAt(W.TRESTLE.from); assert.ok((end[1] - G.CAM.y) / (end[2] + G.CAM.z) > Math.tan(23 * Math.PI / 180));
  // a ball aimed where a cart is now misses behind it; led, it hits
  const lay = G.layout(W, AM, 20), t = lay.targets[carts.find((c, k) => { const f = W.cartT(k, 20); return f > 0.2 && f < 0.6; }).i];
  const sol = G.solveClear(wsim, CLUBS, t, lay, W, { toolBall });
  const h = G.findHit(wsim(sol.ball).pts, lay, W).hit;
  assert.ok(h && h.kind === 'target' && h.i === t.i && Math.abs(h.u) < t.w * 0.25, 'the led ball hits near the middle');
});

test('the Old West: no target hides another dot from the tee, and none sits inside a solid, at any size or cart step', () => {
  for (const diff of G.DIFFICULTIES) for (let step = 0; step < 14; step++) {
    const lay = G.layout(W, diff, step * 9);
    for (const t of lay.targets) {
      if (t.away) continue;
      if (!t.moving) assert.equal(G.plateBuried(W, lay, t.i), null, `${t.name} ${diff.id} step ${step}`);
      if (!t.hidden) assert.equal(G.sightBlocker(W, lay, t.i), null, `${t.name} ${diff.id} step ${step}`);
    }
  }
});

test('the Old West: the Ideal swing hits every target, at Amateur and Tour', () => {
  for (const id of ['amateur', 'tour']) {
    const lay = G.layout(W, G.DIFFICULTIES.find(d => d.id === id), 3);
    for (const t of lay.targets) {
      if (t.away) continue;                       // a cart in the shed or up the climb isn't in play
      const sol = G.solveClear(wsim, CLUBS, t, lay, W, { toolBall }), h = G.findHit(wsim(sol.ball).pts, lay, W).hit;
      assert.ok(h && h.kind === 'target' && h.i === t.i, `${t.name} at ${id}: ${h ? h.what || lay.targets[h.i].name : 'nothing'}`);
    }
  }
});

test('the credits name every model the pictures are made with', async () => {
  const fs = await import('node:fs'), rd = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), C = JSON.parse(rd('assets/credits.json')), B = 'tools/minigames/shooting-gallery/bake/';
  const src = ['camp.py', 'west.py', 'fair.py'].map(f => rd(B + f)).join('\n');
  for (const [k, a] of Object.entries(JSON.parse(rd(B + 'assets.json')))) if (new RegExp(`['"]${k}['"]`).test(src)) assert.ok(C.sketchfab.some(m => m.url.endsWith(a.uid) && m.by), `${k}: ${a.name}`);
  assert.match(rd('index.html'), /href="credits\.html"/);
});

/* ---------- the Mechanical carnival ---------- */
const C = await import('../src/minigames/gallery/carnival.js');
const csim = b => simulate(b, { groundAt: G.groundFor(C), flightOnly: true });

test('the carnival: 36 targets, seven set pieces, three surprises, one hidden target, six shelves stepping up and back', () => {
  assert.equal(new Set(C.TARGETS.map(t => t.set)).size, 7);
  assert.equal(Object.keys(C.SURPRISES).length, 3);   // with the shy one, enough for the challenge's three
  for (const n of Object.keys(C.SURPRISES)) assert.ok(C.TARGETS.find(t => t.name === n && t.surprise), n);
  for (const v of Object.values(C.SURPRISES)) if (v.wakes !== 'all') for (const n of v.wakes) assert.ok(C.TARGETS.find(t => t.name === n), n);
  assert.equal(C.TARGETS.filter(t => t.hidden).length, 1);
  assert.equal(C.TARGETS.length, 36);
  const sh = C.BOXES.filter(b => b.id === 'shelf');
  assert.equal(sh.length, 6);
  for (let k = 1; k < 6; k++) assert.ok(sh[k].y1 > sh[k - 1].y1 + 2 && sh[k].d > sh[k - 1].d + 8, `shelf ${k}`);
});

test('the carnival: the ducks never stop, glide slowly and pay double; three or more are in view', () => {
  const ducks = C.TARGETS.filter(t => t.ride === 'ducks');
  assert.equal(ducks.length, 4); assert.equal(C.LIVE, true);
  const still = Math.max(...C.TARGETS.filter(t => !t.moving && t.size === 'M' && t.d <= 80).map(t => t.points));
  for (const t of ducks) assert.ok(t.points > still, `${t.name} ${t.points}`);
  for (let sec = 0; sec < 200; sec += 5) {
    const lay = G.layout(C, AM, sec);
    assert.ok(lay.targets.filter(t => t.ride === 'ducks' && !t.away).length >= 3, `at ${sec} s`);
    for (const t of ducks) { const a = C.place(t, sec), b = C.place(t, sec + 1); if (b.x > a.x) assert.ok(Math.abs(b.x - a.x - 1.2) < 1e-6); }
  }
  // led, a duck is hit near its middle; aimed where it stands now, the ball passes behind it
  const lay = G.layout(C, AM, 12), t = lay.targets.find(q => q.ride === 'ducks' && !q.away && Math.abs(q.x) < 20);
  const sol = G.solveClear(csim, CLUBS, t, lay, C, { toolBall }), h = G.findHit(csim(sol.ball).pts, lay, C).hit;
  assert.ok(h && h.kind === 'target' && h.i === t.i && Math.abs(h.u) < t.w * 0.25);
  const flat = G.solveAim(csim, CLUBS, G.aimPoint(t), { toolBall }), h2 = G.findHit(csim(flat.ball).pts, lay, C).hit;
  assert.ok(!h2 || h2.i !== t.i || h2.u < -t.w * 0.2, 'unled, it lands on the trailing side or misses');
});

test('the carnival: nothing hides a dot or sits in a solid at any size, and the Ideal swing hits every target', () => {
  for (const diff of G.DIFFICULTIES) for (const sec of [0, 13, 29]) {
    const lay = G.layout(C, diff, sec);
    for (const t of lay.targets) {
      if (t.away) continue;
      if (!t.moving) assert.equal(G.plateBuried(C, lay, t.i), null, `${t.name} ${diff.id}`);
      if (!t.hidden) assert.equal(G.sightBlocker(C, lay, t.i), null, `${t.name} ${diff.id}`);
    }
  }
  for (const id of ['amateur', 'tour']) {
    const lay = G.layout(C, G.DIFFICULTIES.find(d => d.id === id), 4);
    for (const t of lay.targets) {
      if (t.away) continue;
      const sol = G.solveClear(csim, CLUBS, t, lay, C, { toolBall }), h = G.findHit(csim(sol.ball).pts, lay, C).hit;
      // (a duck or a coaster car passing in front may take the ball meant for something behind it: that's the game)
      assert.ok(h && h.kind === 'target' && (h.i === t.i || lay.targets[h.i].moving), `${t.name} at ${id}: ${h ? h.what || lay.targets[h.i].name : 'nothing'}`);
    }
  }
});

test('the carnival: the coaster swoops across the whole wall, round a loop, and its four cars never stop', () => {
  const K = C.COASTER, cars = C.TARGETS.filter(t => t.ride === 'coaster');
  assert.equal(cars.length, 4);
  const us = K.pts.map(p => p[0] / (p[2] + 4.5)), ys = K.pts.map(p => p[1]);
  assert.ok(Math.min(...us) < -0.6 * C.SQUEEZE && Math.max(...us) > 0.6 * C.SQUEEZE, 'from one side of the view to the other');
  assert.ok(Math.max(...ys) - Math.min(...ys) > 18, 'a real drop');
  assert.ok(K.pts.some((p, i) => i > 0 && p[0] < K.pts[i - 1][0] - 0.3), 'it goes backwards over the top of the loop');
  assert.ok(Math.max(...ys) < 27, 'never higher than a swing reaches');
  for (let i = 1; i < K.pts.length; i++) assert.ok(Math.hypot(...K.pts[i].map((v, j) => v - K.pts[i - 1][j])) < 2.6, 'no jumps in the track');
  for (let sec = 0; sec < 400; sec += 9) {
    const P = cars.map(t => C.place(t, sec));
    for (const p of P) if (!p.away) { const q = C.trackAt(p.s); assert.ok(Math.abs(q.y + 0.4 - p.y) < 1e-9); }
    for (let k = 1; k < 4; k++) if (!P[k].away && !P[k - 1].away) assert.ok(Math.abs(P[k - 1].s - P[k].s - K.space) < 1e-6, 'the cars keep their spacing');
    const a = C.place(cars[0], sec), b = C.place(cars[0], sec + 1); if (!a.away && !b.away) assert.ok(Math.abs(b.s - a.s - K.speed) < 1e-6);
  }
  for (const t of cars) assert.ok(t.points >= 500);
  // a car in view can be hit by the led Ideal swing, low or up on the loop
  for (const sec of [20, 44, 60, 95]) {
    const lay = G.layout(C, AM, sec);
    for (const t of lay.targets.filter(q => q.ride === 'coaster' && !q.away)) {
      const sol = G.solveClear(csim, CLUBS, t, lay, C, { toolBall }), h = G.findHit(csim(sol.ball).pts, lay, C).hit;
      assert.ok(h && h.kind === 'target' && lay.targets[h.i].moving, `${t.name} at ${sec} s: ${h ? h.what || lay.targets[h.i].name : 'nothing'}`);
    }
  }
});

test('a target that is spent lets the ball through; the clocks; what a target plays like', () => {
  const lay = G.layout(S, AM), t = lay.targets.find(q => !q.hidden && q.d > 60 && q.d < 100);
  const sol = G.solveClear(sim, CLUBS, t, lay, S, { toolBall }), pts = sim(sol.ball).pts;
  assert.equal(G.findHit(pts, lay, S).hit.i, t.i);
  lay.spent = S.TARGETS.map(q => q.i === t.i);
  const h = G.findHit(pts, lay, S).hit;
  assert.ok(!h || h.kind !== 'target' || h.i !== t.i, 'hit once, it is gone for that player');
  assert.ok(G.SOLO_SECONDS >= 240 && G.ROOM_SECONDS >= 120 && G.SOLO_SHOTS === undefined);
  // plays-like: flat carry through the target. Level with the tee it is the distance; high up it plays longer; below, shorter
  const plays = G.makePlays((c, k) => simulate(toolBall(CLUBS[c], k, 0, {}), { groundAt: () => -12, flightOnly: true }).pts, CLUBS.length);
  for (const D of [60, 100, 150]) {
    const flat = plays(D, 0), up = plays(D, 15), down = plays(D, -4);
    assert.ok(Math.abs(flat - D / G.YD) < 4, `level at ${D} m plays ${flat.toFixed(0)} yd`);
    assert.ok(up > flat + 8 && down < flat - 2, `${D} m: up ${up.toFixed(0)}, level ${flat.toFixed(0)}, down ${down.toFixed(0)}`);
  }
  assert.equal(plays(100, 80), null, 'nothing reaches 80 m up');
});
