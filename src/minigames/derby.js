// Carnival Derby: a race to fill something, against computer racers now and friends online later (Rhys, 12-13
// December 2026: "a purely race based game online or vs pc"; no same-room turns). Three scenes to choose from on the
// start screen (?scene=<id> picks one, and the pick is remembered), each with its own twist:
//   The Derby      land on your ring 140 yd out (gold dot +3, inner +2, outer +1) and your horse runs the board
//   Clown Splash   fly a 150 yd shot into your clown's mouth; hits in a row pay +1, +2, +3 and swell your balloon
//   Lift-off       land on three fuel pads in order, four pumps a stage, and your rocket goes
// First to 12 wins. The rivals swing on their own clock, which only runs while you are over the ball or it is in the
// air. Rules: derby-logic.js. Scenes: scenes/derby-*.js. HUD, the start and end screens: the kit.
// Design record: claude/status-carnival-derby.md in the project; the books in tools/minigames/derby/out/.

import { simulate } from '../physics.js';
import { createKit } from './kit.js';
import { createShotView } from '../world/shot-view.js';
import { CLUBS } from './shape-it-logic.js';
import { toolBall, amateurMiss } from './aim.js';
import { solveLanding } from './trouble-logic.js';
import * as DL from './derby-logic.js';
import * as PD from './play-data.js';
import { profiles, scaleOf } from '../players.js';
import { testMode } from '../prefs.js';

const { YD, GOAL, DIFFICULTIES, RIVALS, CHALLENGES, TUNE_V, SEATS, COLORS, POINTS } = DL;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clockText = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// the scenes: the kit's start screen shows the choice; changing it reloads the page into that scene
const SCENES = [
  { id: 'derby', label: 'The Derby', draw: './scenes/derby-toy.js', make: 'createDerbyToy', blurb: 'A giant tin derby game. Land on your ring and your horse runs: first past the post wins.',
    rules: ['Land on your ring: gold dot +3, inner ring +2, outer ring +1.', 'Your horse runs that many spaces. First to 12 wins.'] },
  { id: 'clown', label: 'Clown Splash', draw: './scenes/derby-clown.js', make: 'createDerbyClown', blurb: 'A carnival water-gun booth. Fly the ball into your clown\'s mouth and pop your balloon first.',
    rules: ['Fly the ball into your clown\'s mouth: only the mouth counts.', 'Hits in a row pay +1, then +2, then +3. A miss starts you again at +1.', 'First balloon to 12 pops and wins.'] },
  { id: 'rocket', label: 'Lift-off', draw: './scenes/derby-rocket.js', make: 'createDerbyRocket', blurb: 'A launch site at dawn. Fuel your rocket\'s three stages and lift off first.',
    rules: ['Land on the lit pad: on the pad is one pump, its centre two.', 'Four pumps fill a stage, then the next pad lights, further out.', 'Fill all three and your rocket goes.'] },
];
const SCENE_KEY = 'vibegolf.mg.carnival-derby.opt.scene';
const stored = (() => { try { return JSON.parse(localStorage.getItem(SCENE_KEY)); } catch (e) { return null; } })();
const sceneDef = SCENES.find(q => q.id === new URLSearchParams(location.search).get('scene')) || SCENES.find(q => q.id === stored) || SCENES[0];
try { localStorage.setItem(SCENE_KEY, JSON.stringify(sceneDef.id)); } catch (e) { /* private mode */ }
const SC = DL.sceneById(sceneDef.id);
// Lift-off's ladder is the player's own (Rhys's pick): the stock ladder times their distance factor; the simulated
// tool flies the tour table, so in test mode it stays on stock
const scale = (() => { try { return testMode() || window.__lowq ? { factor: 1, source: 'stock', level: null } : scaleOf(profiles.current()); } catch (e) { return { factor: 1, source: 'stock', level: null }; } })();
const ladder = SC.id === 'rocket' ? DL.ladderFor(scale.factor) : null;

const stage = document.getElementById('stage');
const world = await (await import(sceneDef.draw))[sceneDef.make](stage, { ladder });   // the place's pictures are in before the first frame
await Promise.resolve(world.ready).catch(e => console.warn('Photo Finish: a picture did not load', e));
const { renderer, scene, camera } = world;
const sv = createShotView(world, { tracerColor: SC.id === 'clown' ? '#d9f1ff' : '#fff1c8', stance: SC.stance });

const kit = createKit({
  id: 'carnival-derby', title: 'Photo Finish', accent: '#ffd257', mode: 'manual', idealShot: true, clubs: CLUBS, maxPlayers: 1,
  tune: TUNE_V, logic: new URL('./derby-logic.js', import.meta.url),
  blurb: sceneDef.blurb,
  options: [
    { id: 'scene', label: 'Scene', def: sceneDef.id, choices: SCENES.map(q => ({ id: q.id, label: q.label })) },
    { id: 'rivals', label: 'Rivals', def: 'r2', choices: [{ id: 'r1', label: '1' }, { id: 'r2', label: '2' }, { id: 'r3', label: '3' }] },
    { id: 'skill', label: 'Rival skill', def: 'regular', choices: RIVALS.map(r => ({ id: r.id, label: r.label })) },
  ],
  rules: [...sceneDef.rules, 'The rivals swing about every 20 seconds. Their clock only runs while you are over the ball or it is in the air.'],
  difficulties: DIFFICULTIES, challenges: CHALLENGES,
  summary: p => (G.race ? `${G.place ? ['Won', '2nd', '3rd', '4th'][G.place - 1] : 'Racing'} · ${G.race.racers[0].prog} of ${GOAL} in ${G.race.racers[0].swings} swings` : ''),
});

/* ===================== state ===================== */
const G = { S: DL.createSetup(SC.id, { ladder }), race: null, running: false, ended: false, place: 0, sol: null, solKey: '', shot: null, rivals: [], flights: [], promptHtml: '' };
const fsim = b => simulate(b, { groundAt: G.S.groundAt, flightOnly: true });
const flatSim = b => simulate(b, { groundAt: () => 0, flightOnly: true });
const flatCarry = b => { const p = flatSim(b).pts, q = p[p.length - 1].p; return Math.hypot(q[0], q[2]) / YD; };
const me = () => G.race.racers[0];
const myStage = () => (G.race ? me().stage : 0);
const aim = () => DL.aimOf(G.S, SEATS[0], myStage());
function solveNow(s = null) {
  const at = aim(), o = { toolBall, ...(s ? { club: s.clubAuto ? null : s.club, traj: s.traj, axis: s.axis } : {}) };
  const key = `${at.x.toFixed(1)}|${at.d.toFixed(1)}|${o.club ?? 'a'}|${o.traj || ''}|${o.axis || 0}`;
  if (key !== G.solKey) { G.sol = solveLanding(at.flat ? flatSim : fsim, CLUBS, at, o); G.sol.plays = Math.round(flatCarry(G.sol.ball) / 5) * 5; G.solKey = key; }
  return G.sol;
}
function setAim({ quiet = true } = {}) {
  const at = aim(); G.promptHtml = ''; kit.aimAt(at.x, -at.d);
  const sol = solveNow(kit.tool.settings);     // the kit's aimAt solves for flat ground; take the scene's solver instead
  if (!kit.tool.autoAim) kit.tool.setShot({ club: sol.club, pct: sol.k * 100 });
  refreshAim(); if (!quiet) kit.sfx.tick();
}
function refreshAim() { const sol = solveNow(); kit.setClub(sol.club, true); renderPrompt(); kit.refreshAim(); }
function renderPrompt() {
  if (!G.race || !G.sol) return;
  const R = me(), at = aim(), c = CLUBS[G.sol.club];
  const state = SC.id === 'clown' ? (R.streak ? `Stream holding: next hit +${Math.min(3, R.streak + 1)}` : 'Next hit +1, then +2, then +3')
    : SC.id === 'rocket' ? `Stage ${R.stage + 1} of 3 · ${R.pumps} of ${SC.per} pumps` : 'Dot +3 · inner +2 · outer +1';
  const html = `<span class="kick">${esc(sceneDef.label)} · ${R.prog} of ${GOAL}</span><span class="big">${esc(at.name)} <small>${G.sol.plays} yd</small></span>
    <span class="sub">${state} · try <b>${c.id}</b>${G.sol.k < 0.97 ? ` <small>${Math.round(G.sol.k * 100)}%</small>` : ''}</span>`;
  if (html === G.promptHtml) return; G.promptHtml = html; kit.setPrompt(html);
}

/* ===================== the race board (top right, in the map's slot) ===================== */
const board = document.createElement('div'); board.className = 'cd-board vg-map glass'; document.body.appendChild(board);
function drawBoard() {
  const race = G.race; if (!race) { board.innerHTML = ''; return; }
  const rows = DL.standings(race).map(i => { const r = race.racers[i], extra = SC.id === 'clown' && r.streak > 1 ? ` ×${r.streak}` : SC.id === 'rocket' && !r.done ? ` S${r.stage + 1}` : '';
    return `<div class="cd-row${i === 0 ? ' me' : ''}${r.done ? ' done' : ''}" style="--c:${COLORS[r.lane]}"><span class="nm"><span>${esc(r.name)}</span><small>${r.prog}${extra}</small></span><span class="bar">${Array.from({ length: GOAL }, (_, k) => `<i class="${k < r.prog ? 'on' : ''}"></i>`).join('')}</span></div>`; }).join('');
  board.innerHTML = `<div class="hd"><span>To ${GOAL}</span><span>${clockText(race.t)}</span></div>${rows}`;
}

/* ===================== shots ===================== */
kit.aimLine({ world, view: sv, sim: b => simulate(b, { groundAt: G.S.groundAt }), ideal: s => solveNow(s).ball, seedPct: s => solveNow(s).k * 100 });
kit.on('hit', s => launch(s.ball, 'Sim'));
kit.on('ideal', s => launch(s.ball, 'Ideal'));
kit.on('club', i => { sv.address(CLUBS[i].tee); });
kit.live(shot => launch(shot, 'R10'));

// a flight as the scene shows it: stopped at a mouth or a face, or at the wall behind the heads, or where it lands
function flightOf(r, res) {
  if (res.stop) return DL.cutAt(r.pts, res.stop);
  if (SC.id === 'clown') { const w = DL.crossAt(r.pts, (-100 * YD - 22) * SC.K + 0.5); if (w) return DL.cutAt(r.pts, w); }
  return DL.cutLanding(r.pts);
}
function launch(ball, src) {
  if (!G.race || G.ended) return;
  kit.phase = 'flight';
  const r = simulate(ball, { groundAt: G.S.groundAt }), st = myStage(), res = DL.judge(G.S, SEATS[0], r.pts, { stage: st }), pts = flightOf(r, res);
  G.shot = { r, res, pts, ball, src, stage: st, at: aim(), streak: me().streak };
  const fl = sv.fly({ ...r, pts }); fl.onDone = () => setTimeout(finishShot, 350);
  kit.sfx.tone(180, { len: 0.06, vol: 0.2, type: 'triangle' }); kit.sfx.noise(0.06, 3200, 0.4);
}
const WORDS = {
  derby: { 3: ['BULLSEYE!', true], 2: ['INNER RING', false], 1: ['ON THE RING', false] },
  clown: { 3: ['FULL STREAM!', true], 2: ['STREAM HOLDING', false], 1: ['IN THE MOUTH', false] },
  rocket: { 2: ['DEAD CENTRE!', true], 1: ['ON THE PAD', false] },
};
const WHY = { short: 'short', long: 'long', left: 'left', right: 'right', high: 'high', low: 'low', 'other-pad': 'on another pad' };
function finishShot() {
  const S = G.shot, race = G.race, p = kit.player, R = me(), res = S.res; if (!S) return;
  const out = DL.apply(race, 0, res); world.show(race); world.hit(SEATS[0], res, out.gain); drawBoard();
  let pts = 0, what = 'Missed';
  if (out.gain > 0) {
    pts = kit.award(out.gain * POINTS.step + (out.best ? POINTS.best : 0));
    const [word, gold] = WORDS[SC.id][SC.id === 'rocket' ? res.gain : out.gain] || ['HIT', false];
    const sub = out.done ? 'Home!' : SC.id === 'rocket' && out.stageDone ? `Stage ${S.stage + 1} full · next pad ${G.S.ladder[Math.min(2, S.stage + 1)]} yd` : `+${out.gain} ${out.gain === 1 ? SC.unit : SC.units} · ${R.prog} of ${GOAL}`;
    kit.splash(word, { gold, sub }); if (gold) kit.sfx.perfect(); else { kit.sfx.tone(700 + out.gain * 60, { len: 0.16, vol: 0.18, type: 'square' }); kit.sfx.noise(0.1, 2400, 0.3); }
    what = `+${out.gain} ${out.gain === 1 ? SC.unit : SC.units}`;
    if (out.best) kit.stat('best'); kit.statMax('run', R.run);
    if (SC.id === 'rocket' && out.stageDone && !out.done) kit.sfx.fanfare();
  } else {
    const miss = SC.id === 'clown' ? (res.why === 'short' ? 99 : Math.max(0.1, (Math.sqrt(res.e || 9) - 1) * Math.min(G.S.targets[SEATS[0]].w, G.S.targets[SEATS[0]].h) / 2 / YD)) : Math.max(0.1, (res.d - (SC.id === 'rocket' ? G.S.pads[SEATS[0]][S.stage].r : G.S.targets[SEATS[0]].r)) / YD);
    what = res.face ? 'Off the face' : `Missed ${WHY[res.why] || ''}`.trim();
    if (miss < 6) kit.soClose(miss, SC.id === 'clown' ? 'mouth' : SC.id === 'rocket' ? 'pad' : 'ring'); else kit.sfx.miss();
    if (SC.id === 'clown' && S.streak > 0) kit.toast('Stream broken: back to +1', 1600);
  }
  kit.endShot(out.gain > 0);
  { const pd = PD.derby({ scene: SC.id, at: S.at, res, gain: out.gain, stage: S.stage, streak: S.streak, prog: R.prog, size: G.S.sizes[SEATS[0]], rivals: race.racers.length - 1, lead: R.prog - Math.max(0, ...race.racers.slice(1).map(q => q.prog)) });
    kit.record({ ...pd.ask, clubSuggested: G.sol ? CLUBS[G.sol.club].id : undefined, scale: SC.id === 'rocket' ? scale : undefined }, pd.outcome); }
  kit.showResult(`
    <div class="top"><span class="lbl">${esc(p.name)} · ${S.src}</span><span class="pts ${pts ? '' : 'zero'}">${pts ? '+' + pts : '0'}</span></div>
    <div class="items"><span><b>${esc(what)}</b></span><span>${R.prog} of ${GOAL}</span></div>`);
  G.shot = null;
  setTimeout(() => { if (G.ended) return; if (race.winner >= 0) endRace(); else kit.next(); }, 1300);
}

/* ===================== the rivals ===================== */
const solveFor = (sim, at) => solveLanding(sim, CLUBS, at, { toolBall });
function rivalSwing(V) {
  const race = G.race, R = race.racers[V.i];
  const off = DL.aimOf(G.S, R.lane, R.stage).x, gAt = (x, z) => G.S.groundAt(x + off, z);      // it hits from its own bay, straight down its lane
  const ball = DL.rivalBall(G.S, R.lane, R.stage, V.k, { sims: { flat: flatSim, ground: b => simulate(b, { groundAt: gAt, flightOnly: true }) }, solve: solveFor, miss: amateurMiss, from: off });
  const r = simulate(ball, { groundAt: gAt });
  const pts0 = r.pts.map(q => ({ ...q, p: [q.p[0] + off, q.p[1], q.p[2]] })), res = DL.judge(G.S, R.lane, pts0, { stage: R.stage }), pts = flightOf({ pts: pts0 }, res);
  V.flight = { pts, t: 0, res, k: 0, arr: [] }; V.line.visible = true;
}
function stepRivals(dt) {
  const race = G.race;
  for (const V of G.rivals) {
    const R = race.racers[V.i]; if (R.done) continue;
    if (V.flight) {
      const F = V.flight; F.t += dt;
      while (F.k < F.pts.length && F.pts[F.k].t <= F.t) { const q = F.pts[F.k].p; F.arr.push(q[0], q[1], q[2]); F.k++; }
      sv.setLine(V.line, F.arr);
      if (F.k >= F.pts.length) {
        const out = DL.apply(race, V.i, F.res); world.show(race); world.hit(R.lane, F.res, out.gain); drawBoard(); V.flight = null; V.fade = 1.2;
        if (out.gain > 0) kit.sfx.tone(420, { len: 0.08, vol: 0.07, type: 'square' });
        if (out.done) { kit.toast(`${esc(R.name)} is home`, 1800); if (kit.phase === 'aim' && !G.ended) endRace(); }
        else if (out.gain > 0 && R.prog > me().prog && R.prog - out.gain <= me().prog) kit.toast(`${esc(R.name)} takes the lead`, 1500);
      }
    } else {
      if (V.fade > 0) { V.fade -= dt; V.line.material.opacity = Math.max(0, V.fade / 1.2) * 0.8; if (V.fade <= 0) V.line.visible = false; }
      V.next -= dt; if (V.next <= 0) { V.next = DL.between(DL.CPU_GAP); V.line.material.opacity = 0.8; rivalSwing(V); }
    }
  }
}

/* ===================== turns ===================== */
kit.on('start', ({ players, options }) => {
  const n = { r1: 1, r2: 2, r3: 3 }[options.rivals] || 2, skill = RIVALS.find(r => r.id === options.skill) || RIVALS[1], you = players[0];
  const sizes = [1, 1, 1, 1]; sizes[SEATS[0]] = you.difficulty.s || 1;
  G.S = DL.createSetup(SC.id, { sizes, ladder }); G.solKey = '';
  G.race = DL.createRace(G.S, [{ name: you.name }, ...DL.RIVAL_NAMES.slice(0, n).map(nm => ({ name: nm, cpu: skill.id }))]);
  const active = [false, false, false, false]; for (const r of G.race.racers) active[r.lane] = true;
  world.layout(G.S, active); world.show(G.race);
  for (const V of G.rivals) V.line.visible = false;
  G.rivals = G.race.racers.slice(1).map(r => { const line = sv.mkLine(1.8, 0.8); line.material.color.set(COLORS[r.lane]); return { i: r.i, k: skill.k, next: DL.between(DL.CPU_FIRST), flight: null, fade: 0, line }; });
  sv.resizeLines();
  G.running = true; G.ended = false; G.place = 0; drawBoard();
  turn();
});
kit.on('advance', () => { if (G.ended) return; if (G.race.winner >= 0) { endRace(); return; } turn(); });
function turn() {
  kit.turnTo(0, { announce: false }); kit.setShotLabel(`${me().prog} of ${GOAL}`); sv.address(false);
  setAim();
}
const ENDING_MS = 4200;
function endRace() {
  if (G.ended) return; G.ended = true; G.running = false;
  const race = G.race, order = DL.standings(race), place = order.indexOf(0) + 1, W = race.racers[race.winner]; G.place = place;
  world.finish(W.lane); drawBoard();
  if (place === 1) { kit.award(POINTS.win + DL.paceBonus(me().swings)); kit.stat('win'); if (me().swings <= 10) kit.stat('quick'); kit.sfx.fanfare();
    kit.splash(SC.id === 'rocket' ? 'LIFT-OFF!' : SC.id === 'clown' ? 'POP! YOU WIN' : 'YOU WIN!', { gold: true, big: true, sub: `Home in ${me().swings} swings · ${clockText(race.t)}` }); }
  else { if (POINTS.place[place - 1]) kit.award(POINTS.place[place - 1]); kit.sfx.tone(160, { len: 0.7, vol: 0.2, type: 'sawtooth' });
    kit.splash(`${W.name.toUpperCase()} WINS`, { big: true, sub: `You finish ${['1st', '2nd', '3rd', '4th'][place - 1]} with ${me().prog} of ${GOAL}` }); }
  setTimeout(() => kit.finishGame(), window.__endingMs || ENDING_MS);
}

/* ===================== loop ===================== */
let clock = 0, fitW = 0, fitH = 0, last = performance.now(), boardT = 0;
function resize() { const w = stage.clientWidth, h = stage.clientHeight; fitW = w; fitH = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); sv.resizeLines(); }
function fitToScreen() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h || (w === fitW && h === fitH)) return; resize(); }
const refit = () => { fitToScreen(); requestAnimationFrame(fitToScreen); setTimeout(fitToScreen, 250); setTimeout(fitToScreen, 700); };
addEventListener('resize', refit); addEventListener('orientationchange', refit);
if (window.visualViewport) visualViewport.addEventListener('resize', refit);

function stepSim(dt) {
  clock += dt;
  if (G.running && !G.ended && (kit.phase === 'aim' || kit.phase === 'flight')) {
    G.race.t += dt; stepRivals(dt);
    boardT -= dt; if (boardT <= 0) { boardT = 1; drawBoard(); if (kit.phase === 'aim') renderPrompt(); }
  }
  sv.update(dt); world.animate(clock, dt);
}
function frame(now) { const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; fitToScreen(); stepSim(dt); renderer.render(scene, camera); requestAnimationFrame(frame); }
window.__advance = (sec, n) => { for (let i = 0; i < sec * 30; i++) { stepSim(1 / 30); if (n && i % n === 0) renderer.render(scene, camera); } renderer.render(scene, camera); };
window.__cd = { G, DL, SC, launch, solveNow, sv, end: () => endRace() }; window.__kit = kit; window.__world = world;
window.__widePose = world.wide;      // the review tools' wide view (games.mjs, the menu background)

resize(); sv.address(false);
// the start screen shows the scene mid-race
{ world.layout(G.S, [true, true, true, true]); const demo = DL.createRace(G.S, [{ name: 'You' }, { name: 'A' }, { name: 'B' }, { name: 'C' }]);
  [[8, 1, 0], [5, 0, 2], [3, 0, 1], [10, 2, 2]].forEach(([prog, stage2, pumps], i) => { const r = demo.racers[i]; r.prog = prog; if (SC.id === 'rocket') { r.stage = Math.min(2, Math.floor(prog / 4)); r.pumps = prog % 4; } void stage2; void pumps; });
  world.show(demo); }
kit.showStart();
requestAnimationFrame(t => { last = t; frame(t); });

// a tap on another scene on the start screen: remember it and reload into it
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-opt="scene"]'); if (!b || b.dataset.val === sceneDef.id) return;
  try { localStorage.setItem(SCENE_KEY, JSON.stringify(b.dataset.val)); } catch (err) { /* private mode */ }
  const u = new URL(location.href); u.searchParams.set('scene', b.dataset.val); location.replace(u);
}, true);
