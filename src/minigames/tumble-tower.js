// Tumble Tower: knock down the goblins' builds (Rhys's idea, 16-18 December 2026; claude/status-knock-down.md in the
// project, grey-box books 1 to 6 in tools/minigames/knock-down/out/). Builds stand on pads across a gorge; hit one low
// down and it falls in a real physics tumble (tumble/sim.js, cannon-es). Every goblin out clears it.
//   Endless run   builds come small first and grow; the ball bank starts at 8, a clear gives balls back (book 3's rule)
//   Race          you and Grub clear the same three builds, each on your own copy, both hitting when ready; first wins
// The camera glides in for the fall and back for the next ball. Rules: tumble-logic.js. Scenes: scenes/tumble-place.js.
// Not built yet: more scenes (of the six Rhys liked), friends online, several players at one device, the name check.

import { simulate } from '../physics.js';
import { createKit } from './kit.js';
import { createShotView } from '../world/shot-view.js';
import { CLUBS } from './shape-it-logic.js';
import { toolBall, amateurMiss } from './aim.js';
import * as TL from './tumble-logic.js';
import * as PD from './play-data.js';
import { createSim } from './tumble/sim.js';
import { createPlace } from './scenes/tumble-place.js';
import { createYardTags } from './yard-tags.js';

const { YD, DIFFICULTIES, RIVALS, CHALLENGES, TUNE_V, POINTS, BANK, RACE_TO } = TL;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// the scene (book 7, Rhys's picks: each scene its own materials, builds, creatures and bests): the start screen's Scene
// choice reloads the page into it, as Photo Finish does
const SCENE_KEY = 'vibegolf.mg.tumble-tower.opt.scene';
const stored = (() => { try { return JSON.parse(localStorage.getItem(SCENE_KEY)); } catch (e) { return null; } })();
const SCENE_ID = [new URLSearchParams(location.search).get('scene'), stored, 'mine'].find(v => TL.SCENES[v]);
try { localStorage.setItem(SCENE_KEY, JSON.stringify(SCENE_ID)); } catch (e) { /* private mode */ }
const SC = TL.useScene(SCENE_ID);
const stage = document.getElementById('stage');
const world = await createPlace(stage, SCENE_ID);
const { renderer, scene, camera } = world;
const sv = createShotView(world, { tracerColor: '#fff3c4', stance: { back: 5.2, up: 1.6, fov: 46, screenHorizon: 0.72 } });   // on a projector, level 72% of the way down: the pads sit a few degrees below it and the tallest builds reach 33 above

const G = {
  mode: 'run', L: DIFFICULTIES[1], running: false, ended: false, n: 0, cleared: 0, bank: BANK.start, deck: null, race: null, lastPad: -1,
  cur: null, target: -1, manual: -1, sol: null, solKey: '', shot: null, step: 'idle', cpu: null, promptHtml: '', goblins: 0,
};
const kit = createKit({
  id: 'tumble-tower', title: 'Tumble Tower', bestId: SCENE_ID === 'mine' ? 'tumble-tower' : 'tumble-tower.' + SCENE_ID, accent: '#f0a24a', mode: 'manual', idealShot: true, clubs: CLUBS, maxPlayers: 1, multiplier: false,
  tune: TUNE_V, logic: new URL('./tumble-logic.js', import.meta.url),
  blurb: SC.blurb,
  options: [
    { id: 'scene', label: 'Scene', def: SCENE_ID, choices: TL.SCENE_IDS.map(id => ({ id, label: TL.SCENES[id].name })) },
    { id: 'mode', label: 'Game', def: 'run', choices: [{ id: 'run', label: 'Endless run' }, { id: 'race', label: 'Race to 3' }] },
    { id: 'rival', label: 'Race against', def: 'regular', choices: RIVALS.map(r => ({ id: r.id, label: r.label })) },
  ],
  rules: [`A ${SC.who} is out when your ball passes close to it, something heavy hits it, or it falls. Every ${SC.who} out clears the build.`,
    `Hit low: knock out a ${SC.words.leg} and what it carries comes down. ${SC.words.kegs[0].toUpperCase() + SC.words.kegs.slice(1)} blow up, ropes drop what they hold, arms and boulders swing into the rest.`,
    ...(SCENE_ID === 'ice' ? ['Ice shatters at a touch and your ball carries on through it. Packed snow swallows the ball. Everything is slippery.'] : SCENE_ID === 'yard' ? ['Concrete takes two hits, but a red X marks cracked concrete that breaks at one. Steel never breaks. Your ball goes through glass.'] : []),
    'Endless run: builds start small and grow. You have 8 balls; a clear gives 2 back (3 for a one-ball clear), from the 6th build 1 fewer. The run ends when the balls run out.',
    `Race to 3: you and ${SC.rival} knock down the same three builds, each on your own copy. First to clear all three wins.`,
    'The tag over the build says what it plays. Tap a piece to aim at it yourself; tap it again to let it go.'],
  difficulties: DIFFICULTIES, challenges: TL.challengesFor(SC),
  summary: () => (G.mode === 'race' ? `${G.cleared} of ${RACE_TO} builds` : `${plural(G.cleared, 'build')} cleared`),
});

/* ===================== aiming: a shot that flies through a point ===================== */
const flyFree = b => simulate(b, { groundAt: () => -90, flightOnly: true }).pts;
const hAt = (P, D) => { for (let j = 1; j < P.length; j++) { const a = Math.hypot(P[j - 1].p[0], P[j - 1].p[2]), b = Math.hypot(P[j].p[0], P[j].p[2]); if (b >= D) { const f = (D - a) / ((b - a) || 1); return P[j - 1].p[1] + (P[j].p[1] - P[j - 1].p[1]) * f; } } return -1e9; };
const flatCarry = b => { const p = simulate(b, { groundAt: () => 0, flightOnly: true }).pts, q = p[p.length - 1].p; return Math.hypot(q[0], q[2]) / YD; };
const memo = new Map();
// the shortest club whose full swing passes over the point, trimmed to pass through it
function solveThrough([x, y, z], club = null) {
  const key = [x, y, z].map(v => Math.round(v * 2)).join() + '|' + club; if (memo.has(key)) return memo.get(key);
  const D = Math.hypot(x, z), hla = Math.atan2(x, -z) * 180 / Math.PI; let ci = -1, best = 1e9;
  const list = club === null ? CLUBS.map((c, i) => i).reverse() : [club];      // the shortest club first (CLUBS runs DR to SW)
  for (const i of list) { const h = hAt(flyFree(toolBall(CLUBS[i], 1, hla)), D); if (h >= y - 0.3) { best = h - y; ci = i; break; } }
  if (ci < 0) ci = club === null ? 0 : club;
  let lo = 0.3, hi = 1, k = 1; if (best > 0.3 && best < 1e8) for (let it = 0; it < 18; it++) { k = (lo + hi) / 2; if (hAt(flyFree(toolBall(CLUBS[ci], k, hla)), D) > y) hi = k; else lo = k; }
  const ball = toolBall(CLUBS[ci], k, hla), r = { club: ci, k, ball, plays: Math.round(flatCarry(ball) / 5) * 5 };
  memo.set(key, r); if (memo.size > 400) memo.delete(memo.keys().next().value); return r;
}
const cur = () => G.cur;
function aimPoint() { const C = cur(); if (!C || G.target < 0) return null; return TL.toWorld(C.pad, TL.aimNow(C.sim, C.S, G.target)); }
function solveNow(s = null) {
  const P = aimPoint(); if (!P) return null;
  const club = s && !s.clubAuto ? s.club : null, key = P.map(v => v.toFixed(1)).join() + '|' + club;
  if (key !== G.solKey) { G.sol = solveThrough(P, club); G.solKey = key; }
  return G.sol;
}
function pickTarget() {
  const C = cur(); if (!C) return;
  const it = G.manual >= 0 ? C.sim.items[G.manual] : null;
  G.target = it && it.alive && !(it.p.m === 'goblin' && it.out) ? G.manual : TL.target(C.sim, C.S);
  if (G.target !== G.manual) G.manual = -1;
}
// picked(): the player tapped a piece (Rhys, 18 December 2026: the game shouldn't pick one for you, since with a real
// swing you're looking at the ball, not the screen; the whole build is the target). Unpicked, G.target is the best way
// in, which only steers the simulated shot in test mode and the play data, and nothing is marked.
const picked = () => G.manual >= 0 && G.target === G.manual;
function refreshAim() {
  if (!cur() || G.ended || kit.phase !== 'aim') return;
  pickTarget(); const P = aimPoint(); if (!P) return;
  kit.aimAt(P[0], P[2]);   // the simulated shot's line (test mode only) goes to it either way
  const sol = solveNow(kit.tool.settings); if (!kit.tool.autoAim) kit.tool.setShot({ club: sol.club, pct: sol.k * 100 });
  kit.setClub(sol.club, true); kit.refreshAim(); renderPrompt(); drawPanel(); world.mark(picked() ? cur().view.meshes[G.target] : null);
}
function renderPrompt() {
  const C = cur(); if (!C || kit.phase !== 'aim') return;
  const sol = solveNow(); if (!sol) return;
  const p = C.S.pieces[G.target], c = CLUBS[sol.club];
  const kick = G.mode === 'race' ? `Build ${G.cleared + 1} of ${RACE_TO} · ${esc(C.pad.name)}` : `Build ${G.n + 1} · ${esc(C.pad.name)}`;
  const left = G.mode === 'run' ? ` · ${plural(G.bank, 'ball')} left` : '';
  const html = !picked() ? `<span class="kick">${kick}</span><span class="big">Knock it down <small>plays ${C.yd} yd</small></span>
    <span class="sub">Hit it low${left}</span>`
  : `<span class="kick">${kick}</span><span class="big">Hit ${esc(TL.wayName(p))} <small>${sol.plays} yd</small></span>
    <span class="sub">Your pick · try <b>${c.id}</b>${sol.k < 0.97 ? ` <small>${Math.round(sol.k * 100)}%</small>` : ''}${G.mode === 'run' ? ` · ${plural(G.bank, 'ball')} left` : ''}</span>`;
  if (html === G.promptHtml) return; G.promptHtml = html; kit.setPrompt(html);
}

/* ===================== the panel in the map's corner ===================== */
const panel = document.createElement('div'); panel.className = 'tt-panel vg-map glass'; panel.hidden = true; document.body.appendChild(panel);
const gobDots = (left, all) => `<span class="gobs">${Array.from({ length: all }, (_, i) => `<i class="${i < left ? 'in' : 'out'}"></i>`).join('')}</span>`;
function drawPanel() {
  const C = cur(); if (!C || !G.running) { panel.hidden = true; return; } panel.hidden = false;
  const left = C.sim.left().length;
  if (G.mode === 'run') {
    const balls = Array.from({ length: Math.max(G.bank, 0) }, () => '<i></i>').join('');
    panel.innerHTML = `<div class="hd"><span>Build ${G.n + 1}</span></div>
      <div class="nm">${esc(C.B.name)}</div><div class="row">${gobDots(left, C.S.goblins)}</div>
      <div class="hd"><span>Balls</span><span>${G.bank}</span></div><div class="balls">${balls}</div>`;
  } else {
    const R = G.cpu, rl = R && R.sim ? R.sim.left().length : 0, track = n => Array.from({ length: RACE_TO }, (_, i) => `<i class="${i < n ? 'done' : ''}"></i>`).join('');
    panel.innerHTML = `<div class="hd"><span>Race to ${RACE_TO}</span></div>
      <div class="who"><b>You</b><span class="track">${track(G.cleared)}</span></div><div class="row">${gobDots(left, C.S.goblins)}</div>
      <div class="who cpu"><b>${SC.rival}</b><span class="track">${track(R ? R.cleared : 0)}</span></div><div class="row">${R && R.S ? gobDots(rl, R.S.goblins) : ''}</div>`;
  }
}

let glide = 0;      // how far in the camera is for a fall (applyGlide)
/* ===================== a build: up on its pad ===================== */
// what the build plays: the swing through its middle, low down (a third of the way up, 5 m at most), and where its tag
// stands (over its top)
function buildYards(S, pad) {
  let u0 = Infinity, u1 = -Infinity, top = 0;
  for (const p of S.pieces) { u0 = Math.min(u0, p.pos[0] - p.size[0] / 2); u1 = Math.max(u1, p.pos[0] + p.size[0] / 2); top = Math.max(top, p.pos[1] + p.size[1] / 2); }
  const cu = (u0 + u1) / 2;
  return { yd: solveThrough(TL.toWorld(pad, [cu, Math.min(top * 0.33, 5), 0])).plays, tagAt: TL.toWorld(pad, [cu, top + 2, 0]) };
}
const tags = createYardTags(camera, stage);
function placeTags() {
  const C = cur();
  if (!C || !G.running || G.ended || G.step !== 'ready' || kit.phase !== 'aim') { tags.set([]); return; }
  if (picked()) { const P = aimPoint(), sol = solveNow(); tags.set(P && sol ? [{ p: [P[0], P[1] + 1.2, P[2]], text: `${sol.plays}`, on: true }] : []); }
  else tags.set([{ p: C.tagAt, text: `${C.yd} yd` }]);
}
function setBuild(B, padIndex) {
  if (G.cur) G.cur.view.remove();
  glide = 0;      // the close picture changes with the pad
  const pad = world.pads[padIndex], S = TL.sized(B, G.L), sim = createSim(S), view = world.build(S, padIndex);
  view.pose(sim); view.rise(0);
  G.cur = { B, S, sim, view, pad, padIndex, close: world.closeView(pad, S), balls: 0, rise: 0, ...buildYards(S, pad) };
  G.lastPad = padIndex; G.manual = -1; G.target = -1; G.solKey = '';
  G.goblins = S.goblins;
}
function nextBuild() {
  const B = G.mode === 'race' ? G.race.builds[G.cleared] : G.deck.next(G.n);
  const pad = G.mode === 'race' ? G.race.pads[G.cleared] : TL.padFor(B.set ? 4 : B.tier, G.lastPad);
  setBuild(B, pad); G.step = 'rise'; kit.sfx.tone(140, { len: 0.4, vol: 0.12, type: 'triangle', slide: 1.5 });
}

/* ===================== your shots ===================== */
kit.aimLine({ world, view: sv, sim: b => simulate(b, { groundAt: world.groundAt }), ideal: s => solveNow(s).ball, seedPct: s => solveNow(s).k * 100 });
kit.on('hit', s => launch(s.ball, 'Sim'));
kit.on('ideal', s => launch(s.ball, 'Ideal'));
kit.on('club', i => { sv.address(CLUBS[i].tee); });
kit.live(shot => launch(shot, 'R10'), () => G.step === 'ready');

const simBall = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 })); simBall.castShadow = true;
simBall.visible = false; scene.add(simBall);
function launch(ball, src) {
  const C = cur(); if (!C || G.ended || G.step !== 'ready') return;
  kit.phase = 'flight'; G.step = 'fly'; world.mark(null);
  if (G.mode === 'run') G.bank--;
  C.balls++;
  const r = simulate(ball, { groundAt: world.groundAt }), A = TL.arrive(r.pts, C.pad, C.S);
  const pts = A ? r.pts.slice(0, A.j + 1) : r.pts;
  G.shot = { A, src, before: C.sim.left().length, flat0: C.sim.flat(), target: G.target, way: TL.wayName(C.S.pieces[G.target]), aimYd: G.sol ? G.sol.plays : null, club: G.sol ? G.sol.club : null,
    land: r.pts.find(q => q.phase !== 'flight') || r.pts[r.pts.length - 1], dur: pts[pts.length - 1].t, booms: 0, ropes: 0, arms: 0 };
  const fl = sv.fly({ ...r, pts }); fl.onDone = () => { if (A) toTumble(); else setTimeout(() => settle(), 600); };
  kit.sfx.tone(180, { len: 0.06, vol: 0.2, type: 'triangle' }); kit.sfx.noise(0.06, 3200, 0.4);
  drawPanel();
}
function toTumble() {
  const C = cur(), A = G.shot.A;
  C.sim.fire(A.pos, A.vel); G.step = 'tumble'; sv.ball.visible = false;
}
// the fall is over: who is out, is it cleared, what's next
function settle() {
  const C = cur(), S0 = G.shot; if (!C || !S0) return; G.shot = null;
  simBall.visible = false;
  if (S0.A) {
    C.sim.judge();
    const gone = C.sim.items.filter(it => it.p.m === 'goblin' && it.out && it.alive);
    for (const it of gone) if (it.why !== 'ran') { const p = TL.toWorld(C.pad, it.b.position.toArray()); world.puff(p, 2 * C.S.k); kit.sfx.tone(880, { len: 0.08, vol: 0.12, slide: 1.6 }); }   // fell: they pop like the others
    const run = gone.filter(it => it.why === 'ran');
    if (run.length) return flee(C, S0, run);
    C.sim.clearOut();
  }
  finish(S0);
}
// the goblins that give up (most of the build down, or the last one left) are seen to go: they jump down, sprint
// to the front of the pad, toward you, and leap off it into the gorge; then the result shows
function flee(C, S0, run) {
  const left = C.sim.left().length, k = C.S.k;
  run.forEach((it, n) => {
    it.flee = true; C.sim.world.removeBody(it.b);
    const q = it.b.position, sh = it.b.shapes[0], half = sh && sh.halfExtents ? sh.halfExtents.y : 1.6 * k, drop = Math.max(0, q.y - half);
    const jump = drop > 0.6 ? 0.45 + Math.min(0.45, drop / 30) : 0, x1 = q.x + (n % 2 ? 1 : -1) * (2 + 3 * n) * k * 0.5, z0 = q.z - (jump ? 2 : 0);
    const dist = Math.hypot(x1 - q.x, (-TL.HD - 1) - z0);
    it.run = { from: [q.x, q.y, q.z], half, jump, x1, z0, dist, speed: Math.max(9 * Math.sqrt(k), dist / 1.3), delay: n * 0.15 };
  });
  G.flee = { C, S0, run, t: 0, dur: Math.max(...run.map(it => it.run.delay + it.run.jump + it.run.dist / it.run.speed)) + 0.9 };
  // say why, so the rule reads in play: the last one runs once half the build is down; all of them once most of it is
  const last = left === 0 && run.length === 1 && C.S.goblins > 2 && C.sim.flat() < (C.S.lv && C.S.lv.flat || TL.FLAT);
  kit.splash(last ? 'THE LAST ONE RUNS!' : run.length === 1 ? 'IT GIVES UP!' : 'THEY GIVE UP!', { sub: last ? 'Half the build is down' : 'Most of the build is down' });
  for (let i = 0; i < 6; i++) setTimeout(() => kit.sfx.tone(620 + i * 70, { len: 0.05, vol: 0.08, type: 'square' }), i * 110);
  G.step = 'flee';
}
function stepFlee(dt) {
  const F = G.flee; if (!F) return; F.t += dt;
  const meshes = F.C.view.meshes, k = F.C.S.k;
  for (const it of F.run) {
    const R = it.run, o = meshes[F.C.sim.items.indexOf(it)]; if (!o) continue;
    const t = Math.max(0, F.t - R.delay), gy = R.half;
    let x = R.from[0], y = R.from[1], z = R.from[2], dx = R.x1 - R.from[0], dz = -1;
    if (t < R.jump) { const u = t / R.jump; z = R.from[2] + (R.z0 - R.from[2]) * u; y = R.from[1] + (gy - R.from[1]) * u + 4 * u * (1 - u) * 1.5; }      // a jump down off the build
    else {
      const s = Math.min(1, (t - R.jump) * R.speed / R.dist), fz = -TL.HD - 1;
      x = R.from[0] + (R.x1 - R.from[0]) * s; z = R.z0 + (fz - R.z0) * s; dz = fz - R.z0;
      y = gy + Math.abs(Math.sin((t - R.jump) * 13)) * 0.5 * k;                                                                 // hopping
      if (s >= 1) { const f = t - R.jump - R.dist / R.speed; z = fz - R.speed * 0.6 * f; y = gy + 2.5 * f - 0.5 * 30 * f * f; }       // a leap off the front
      o.visible = y > gy - 18;
    }
    o.position.set(x, y, z); o.quaternion.setFromAxisAngle(UP, Math.atan2(-dx, -dz));
  }
  if (F.t >= F.dur) { for (const it of F.run) it.flee = false; F.C.sim.clearOut(); G.flee = null; finish(F.S0); }
}
const UP = new THREE.Vector3(0, 1, 0);
// a way in a ball has reached twice with nothing to show (a snow block in front, say) isn't suggested again on this build
function skipAfter(sim, i) { sim.tries = sim.tries || {}; sim.tries[i] = (sim.tries[i] || 0) + 1; if (sim.tries[i] >= 2) (sim.skip = sim.skip || new Set()).add(i); }
function finish(S0) {
  const C = cur(); if (!C) return;
  const left = C.sim.left().length, outs = S0.before - left, cleared = left === 0, flat = C.sim.flat(), one = cleared && C.balls === 1;
  if (S0.A && !outs && flat - S0.flat0 < 0.05 && S0.target >= 0 && G.manual < 0) skipAfter(C.sim, S0.target);      // the suggestion did nothing twice: suggest something else
  let pts = 0;
  if (outs) { pts += kit.award(outs * POINTS.goblin); kit.stat('goblins', outs); }
  if (S0.booms) kit.stat('keg', S0.booms); if (S0.ropes) kit.stat('rope', S0.ropes); if (S0.arms) kit.stat('arm', S0.arms);
  const what = !S0.A ? missWords(S0) : outs ? `${plural(outs, SC.who)} out` : flat - S0.flat0 > 0.15 ? 'It shook, but they held on' : 'Nothing came down';
  { const pd = PD.tumble({ way: S0.way, piece: C.S.pieces[S0.target], aimYd: S0.aimYd, build: C.B, pad: C.pad, mode: G.mode, scene: SCENE_ID, reached: !!S0.A, touched: !!(S0.A && C.sim.ball.touched), outs, down: flat - S0.flat0, cleared, miss: S0.A ? null : missOf(S0) });
    kit.record({ ...pd.ask, clubSuggested: S0.club != null ? CLUBS[S0.club].id : undefined }, pd.outcome); }
  if (cleared) {
    G.cleared++; pts += kit.award(POINTS.clear + (one ? POINTS.one : 0)); kit.stat('cleared');
    if (one) kit.stat('one');
    let sub = one ? 'With one ball!' : `${plural(C.balls, 'ball')}`;
    if (G.mode === 'run') { const back = TL.refund(G.cleared - 1, one); G.bank += back; sub += ` · +${back} ball${back > 1 ? 's' : ''}`; }
    kit.sfx.fanfare(); kit.splash(one ? 'ONE-BALL CLEAR!' : 'CLEARED!', { gold: true, sub });
  } else if (outs) kit.sfx.tone(520, { len: 0.12, vol: 0.15 }); else kit.sfx.miss();
  kit.endShot(outs > 0);
  kit.showResult(`<div class="top"><span class="lbl">${S0.src}</span><span class="pts ${pts ? '' : 'zero'}">${pts ? '+' + pts : '0'}</span></div>
    <div class="items"><span><b>${esc(what)}</b></span>${left && !cleared ? `<span>${plural(left, SC.who)} left</span>` : ''}</div>`);
  G.step = 'back'; drawPanel();
  setTimeout(() => {
    if (G.ended) return;
    if (G.mode === 'race' && cleared && G.cleared >= RACE_TO) return endGame('win');
    if (G.mode === 'run' && !cleared && G.bank <= 0) return endGame('out');
    if (cleared) { G.n++; nextBuild(); } else { G.step = 'ready'; kit.next(); }
  }, cleared ? 1700 : 1100);
}
function missOf(S0) { const C = cur(), q = TL.toPad(C.pad, S0.land.p); return Math.abs(q[0]) > TL.HW + 3 ? (q[0] < 0 ? 'left' : 'right') : q[2] < 0 ? 'short' : 'long'; }
function missWords(S0) { return { left: 'Missed left of the pad', right: 'Missed right of the pad', short: 'Short of the pad', long: 'Over the build' }[missOf(S0)]; }

// the tumble's events: effects, and what your ball set off
function drainEvents(C, mine) {
  const ev = C.sim.events.splice(0);
  for (const e of ev) {
    const p = e.at ? TL.toWorld(C.pad, e.at) : null, k = C.S.k;
    if (e.kind === 'boom') { if (mine) { world.boom(p, TL.KEG.rb * TL.BASE * k); kit.sfx.noise(0.6, 300, 0.9); kit.sfx.tone(70, { len: 0.5, vol: 0.35, slide: 0.5 }); } if (G.shot) G.shot.booms++; }
    else if (e.kind === 'break') { if (mine) { world.splinters(p, e.m, k); kit.sfx.noise(0.12, 1400, 0.3); } }
    else if (e.kind === 'pop') { if (mine) { world.puff(p, 2 * k); world.puff(p, 1.4 * k); kit.sfx.tone(880, { len: 0.08, vol: 0.12, slide: 1.6 }); } }
    else if (e.kind === 'release') { const pc = C.S.pieces[e.i]; if (G.shot) { if (pc.arm) G.shot.arms++; else G.shot.ropes++; } if (mine) kit.sfx.tone(240, { len: 0.2, vol: 0.12, slide: 0.6 }); }
  }
  if (mine) for (const it of C.sim.items) if (it.p.tag === 'chock' && !it.alive && !it.counted) { it.counted = true; if (G.shot) G.shot.arms++; }
}

/* ===================== tap a piece to aim at it ===================== */
{
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null;
  renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) { down = null; return; } down = null;
    const C = cur(); if (!C || kit.phase !== 'aim' || G.step !== 'ready') return;
    const r = renderer.domElement.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, camera); const hits = ray.intersectObject(C.view.group, true);
    for (const h of hits) { let o = h.object; while (o && o.userData.piece === undefined) o = o.parent; if (o && C.sim.items[o.userData.piece] && C.sim.items[o.userData.piece].alive) { G.manual = o.userData.piece === G.manual && picked() ? -1 : o.userData.piece; G.promptHtml = ''; kit.sfx.tick(); refreshAim(); return; } }
  });
}

/* ===================== the race: Grub, on his own copy of the same builds ===================== */
function cpuBuild(R) { const B = G.race.builds[R.cleared]; R.S = TL.sized(B, DIFFICULTIES[1]); R.sim = createSim(R.S); R.pad = world.pads[G.race.pads[R.cleared]]; }
function cpuSwing(R) {
  const i = TL.target(R.sim, R.S); R.tried = { i, left: R.sim.left().length, flat: R.sim.flat() }; const P = TL.toWorld(R.pad, TL.aimNow(R.sim, R.S, i)), sol = solveThrough(P), m = amateurMiss(sol.ball, Math.random), b = { ...sol.ball };
  for (const f of ['HLA', 'SpinAxis', 'Speed', 'VLA', 'TotalSpin']) b[f] = sol.ball[f] + (m[f] - sol.ball[f]) * R.k;
  const A = TL.arrive(flyFree(b), R.pad, R.S); R.swings++;
  if (A) { R.sim.fire(A.pos, A.vel); R.state = 'tumble'; } else { R.state = 'wait'; R.next = TL.between(TL.CPU_GAP); }
}
function stepCpu(dt, ticking) {
  const R = G.cpu; if (!R || G.ended) return;
  R.sim.tick(dt, 4); R.sim.events.length = 0;
  if (R.state === 'tumble') { if (R.sim.settled()) { R.sim.judge(); R.sim.clearOut(); if (R.tried && R.sim.left().length === R.tried.left && R.sim.flat() - R.tried.flat < 0.05) skipAfter(R.sim, R.tried.i); R.state = 'wait'; R.next = TL.between(TL.CPU_GAP);
    if (!R.sim.left().length) { R.cleared++; kit.toast(`${SC.rival} cleared build ${R.cleared}`, 2000); if (R.cleared >= RACE_TO) { endGame('lose'); return; } cpuBuild(R); } drawPanel(); } }
  else if (ticking) { R.next -= dt; if (R.next <= 0) cpuSwing(R); }
}

/* ===================== the camera: glide in for the fall, back for the next ball ===================== */
const smooth = u => { u = Math.max(0, Math.min(1, u)); return u * u * u * (u * (u * 6 - 15) + 10); };
const p0 = new THREE.Vector3(), l0 = new THREE.Vector3(), dir = new THREE.Vector3();
function applyGlide(dt) {
  const C = cur(); if (!C) return;
  const fl = sv.flight, goingIn = (G.step === 'fly' && G.shot && G.shot.A && fl && fl.t > G.shot.dur - 1.3) || G.step === 'tumble' || G.step === 'flee';
  glide = goingIn ? Math.min(1, glide + dt / 1.3) : Math.max(0, glide - dt / 1.1);
  if (camera.zoom !== 1) { camera.zoom = 1; camera.updateProjectionMatrix(); }
  if (glide <= 0) { sv.tracerFade(0); world.glide(0); return; }
  const k = smooth(glide);
  p0.copy(camera.position); camera.getWorldDirection(dir); l0.copy(p0).addScaledVector(dir, 120);
  camera.position.lerpVectors(p0, C.close.pos, k); l0.lerp(C.close.look, k); camera.lookAt(l0);
  camera.zoom = 1 + (C.close.zoom - 1) * k; camera.updateProjectionMatrix(); world.glide(k);      // the place is a picture from each end and a relief between (tumble-place.js)
  sv.tracerFade(Math.min(1, k * 1.4) * 0.8);
}

/* ===================== turns, the start and the end ===================== */
kit.on('start', ({ players, options }) => {
  G.L = players[0].difficulty; G.mode = options.mode === 'race' ? 'race' : 'run';
  G.n = 0; G.cleared = 0; G.bank = BANK.start; G.lastPad = -1; G.ended = false; G.running = true; G.shot = null; G.flee = null; glide = 0;
  G.deck = TL.createDeck(); G.cpu = null;
  if (G.mode === 'race') {
    const builds = TL.raceBuilds(); let last = -1; const pads = builds.map(b => (last = TL.padFor(b.tier, last)));
    G.race = { builds, pads };
    const rv = RIVALS.find(r => r.id === options.rival) || RIVALS[1];
    G.cpu = { k: rv.k, cleared: 0, swings: 0, state: 'wait', next: TL.between(TL.CPU_FIRST) }; cpuBuild(G.cpu);
  }
  nextBuild();
});
kit.on('advance', () => { if (!G.ended) turn(); });
function turn() {
  G.step = 'ready'; sv.ball.visible = true;
  kit.turnTo(0, { announce: false });
  kit.setShotLabel(G.mode === 'run' ? plural(G.bank, 'ball') : `${G.cleared} of ${RACE_TO}`); sv.address(false);
  G.promptHtml = ''; refreshAim();
}
const ENDING_MS = 2400;
function endGame(why) {
  if (G.ended) return; G.ended = true; G.running = false; world.mark(null);
  if (why === 'win') { kit.award(POINTS.race); kit.sfx.fanfare(); kit.splash('YOU WIN THE RACE!', { big: true, gold: true, sub: `${SC.rival} had cleared ${G.cpu.cleared}` }); }
  else if (why === 'lose') kit.splash(`${SC.rival.toUpperCase()} WINS`, { big: true, sub: `You cleared ${G.cleared} of ${RACE_TO}` });
  else kit.splash('OUT OF BALLS', { big: true, gold: G.cleared > 0, sub: `${plural(G.cleared, 'build')} cleared` });
  kit.sfx.tone(196, { len: 0.5, vol: 0.18, type: 'triangle' });
  setTimeout(() => { panel.hidden = true; kit.finishGame(); }, window.__endingMs || ENDING_MS);
}

/* ===================== loop ===================== */
let clock = 0, fitW = 0, fitH = 0, last = performance.now(), panelT = 0;
function resize() { const w = stage.clientWidth, h = stage.clientHeight; fitW = w; fitH = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); sv.resizeLines(); }
function fitToScreen() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h || (w === fitW && h === fitH)) return; resize(); }
const refit = () => { fitToScreen(); requestAnimationFrame(fitToScreen); setTimeout(fitToScreen, 250); setTimeout(fitToScreen, 700); };
addEventListener('resize', refit); addEventListener('orientationchange', refit);
if (window.visualViewport) visualViewport.addEventListener('resize', refit);

function stepSim(dt) {
  clock += dt;
  const C = cur();
  if (C) {
    C.sim.tick(dt); drainEvents(C, true); C.view.pose(C.sim);
    if (G.step === 'rise') { C.rise = Math.min(1, C.rise + dt / 1.4); C.view.rise(C.rise); if (C.rise >= 1) { G.step = 'ready'; if (G.running) turn(); } }
    if (G.step === 'tumble') {
      const b = C.sim.ball; simBall.visible = !!b.live;
      if (b.live) { simBall.position.set(...TL.toWorld(C.pad, b.b.position.toArray())); simBall.scale.setScalar(Math.max(0.45 * C.S.k, b.r * 0.55)); }
      if (C.sim.settled()) settle();
    }
    if (G.step === 'flee') stepFlee(dt);
  }
  if (G.running) { const ticking = kit.phase === 'aim' || kit.phase === 'flight'; stepCpu(dt, ticking); panelT -= dt; if (panelT <= 0 && G.mode === 'race') { panelT = 0.5; drawPanel(); } }
  sv.update(dt); applyGlide(dt); world.animate(clock, dt); placeTags();
}
// window.__pose = { pos, look, fov }: a fixed camera for the review tools (check.mjs's creature portrait)
const posed = () => { const P = window.__pose; if (!P) return; if (P.glide !== undefined) world.glide(P.glide); camera.position.set(...P.pos); camera.lookAt(...P.look); if (P.fov && camera.fov !== P.fov) { camera.fov = P.fov; camera.updateProjectionMatrix(); } };
function frame(now) { const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; fitToScreen(); stepSim(dt); posed(); renderer.render(scene, camera); requestAnimationFrame(frame); }
window.__advance = (sec, n) => { for (let i = 0; i < sec * 30; i++) { stepSim(1 / 30); if (n && i % n === 0) renderer.render(scene, camera); } posed(); renderer.render(scene, camera); };
window.__tt = { G, TL, setBuild, get glide() { return glide; }, launch, solveNow, refreshAim, end: why => endGame(why || 'out'), pick: i => { G.manual = i; G.promptHtml = ''; refreshAim(); } };
window.__kit = kit; window.__world = world;
window.__widePose = world.wide; window.__wideHide = o => !!o.userData.aimMark;      // the review tools' wide view (games.mjs, the menu background)

resize(); sv.address(false);
// the start screen: a build standing on the landing
setBuild(TL.BUILDS.find(b => b.id === 's2-4') || TL.BUILDS[3], 1); G.cur.view.rise(1);
kit.showStart();
requestAnimationFrame(t => { last = t; frame(t); });

// a tap on another scene on the start screen: remember it and reload into it
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-opt="scene"]'); if (!b || b.dataset.val === SCENE_ID) return;
  try { localStorage.setItem(SCENE_KEY, JSON.stringify(b.dataset.val)); } catch (err) { /* private mode */ }
  const u = new URL(location.href); u.searchParams.set('scene', b.dataset.val); location.replace(u);
}, true);
