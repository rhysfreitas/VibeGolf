// Wedge Ladder — climb a ladder of carry distances with your wedges, on a vintage airstrip at sunrise.
// Rules: wedge-logic.js. Scene: scenes/airfield.js. HUD, turns, scoring feedback: the shared kit.
// Two ways to play, chosen on the start screen (?mode=<id>, remembered; a change reloads the page):
//   The ladder   15 shots each, one to four players in turns: a hit climbs a rung, a miss drops one
//   Race         one player against one to three computer rivals in real time: first to clear the top rung; nobody
//                drops and a PERFECT climbs two (Rhys, 17 December 2026). The rivals swing on their own clock, which
//                runs only while you are over the ball or it is in the air.

import { simulate } from '../physics.js';
import { createKit } from './kit.js';
import { createAirfield } from './scenes/airfield.js';
import { createShotView } from '../world/shot-view.js';
import { solveShot, makeToolShot, amateurMiss } from './aim.js';
import { YD, SHOTS, CLUBS, DIFFICULTIES, CHALLENGES, judge, step, points, TUNE_V } from './wedge-logic.js';
import * as WL from './wedge-logic.js';
import * as PD from './play-data.js';
import * as RV from './rivals.js';
import { pageOption } from './page-option.js';

const MODES = [{ id: 'ladder', label: 'The ladder' }, { id: 'race', label: 'Race the computer' }];
const RACE = pageOption('wedge-ladder', 'mode', MODES).id === 'race';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const stage = document.getElementById('stage');
const world = createAirfield(stage);
const { renderer, scene, camera, groundAt, surfaceAt } = world;
const sv = createShotView(world, { tracerColor: '#fff3c4', stance: { back: 8, up: 4.5, ballAt: 0.92, fov: 36 } });

const G = { race: null, rivals: [], running: false, ended: false, place: 0 };
const kit = createKit(RACE ? {
  id: 'wedge-ladder', variant: 'race', title: 'Wedge Ladder', accent: '#f2c31a', mode: 'manual', maxPlayers: 1, idealShot: true, clubs: CLUBS, tune: TUNE_V, logic: new URL('./wedge-logic.js', import.meta.url),
  blurb: 'A race up the ladder against the computer. Land in the lit zone to climb: first to clear the top rung wins.',
  options: [{ id: 'mode', label: 'Play', def: 'race', choices: MODES }, ...RV.RIVAL_OPTIONS],
  rules: [
    'Land your ball in the <b>lit zone</b> to climb a rung. First to clear the top rung wins.',
    'Nobody drops in a race: a miss only costs you the swing. A <b>PERFECT</b> climbs two rungs.',
    'The rivals climb the same rungs and swing about every 20 seconds. Their clock only runs while you are over the ball or it is in the air.',
    'Distance is the carry to where the ball first lands, measured straight down the runway.',
  ],
  difficulties: DIFFICULTIES, challenges: WL.RACE_CHALLENGES,
  summary: p => (G.race ? `${G.place ? RV.PLACES[G.place - 1] : 'Racing'} · ${G.race.racers[0].rung} of ${G.race.n} rungs in ${G.race.racers[0].swings} swings` : `Top rung ${p.difficulty.rungs[p.best || 0]} yd`),
} : {
  id: 'wedge-ladder', title: 'Wedge Ladder', accent: '#f2c31a', shotsPerPlayer: SHOTS, idealShot: true, clubs: CLUBS, tune: TUNE_V, logic: new URL('./wedge-logic.js', import.meta.url),
  blurb: 'Climb the ladder of landing zones down the runway. Land in the lit zone to climb a rung, miss and you drop one.',
  options: [{ id: 'mode', label: 'Play', def: 'ladder', choices: MODES }],
  rules: [
    'Land your ball in the <b>lit zone</b> to climb to the next rung. Miss and you drop one.',
    'Landing within about a yard of the number is a <b>PERFECT</b>, worth double. Higher rungs are worth more, and the top rung pays a bonus every time you hold it.',
    'Distance is the carry to where the ball first lands, measured straight down the runway (it\'s flat, so these are true carries).',
    `${SHOTS} shots each. Climbs in a row build a streak up to <b>×4</b>. Difficulty sets the rungs and how wide each zone is.`,
  ],
  difficulties: DIFFICULTIES, challenges: CHALLENGES,
  summary: p => `Top rung ${p.difficulty.rungs[p.best || 0]} yd`,
});

/* ===================== the flight board (ladder HUD) ===================== */
const board = document.createElement('div'); board.className = 'wl-board';
document.querySelector('#mg .mg-tr').appendChild(board);
// The rows are 10 yd apart, so a thin runway strip beside them doubles as a top-down map:
// each row lines up with its landing zone, and your recent landings show as dots.
function renderBoard(flipRow = -1) {
  const p = kit.player; if (!p) return;
  const rungs = p.difficulty.rungs, cur = p.rung || 0, best = p.best || 0;
  // a race: each rival's pip sits on the rung it is hitting to, and the legend under the ladder names them
  const R = G.race, pips = i => (R ? R.racers.slice(1).filter(r => !r.done && WL.raceTarget(R, r.i) === i).map(r => `<i class="wl-pip" style="background:${RV.RIVAL_COLORS[r.i - 1]}"></i>`).join('') : '');
  const legend = R ? `<div class="wl-legend">${R.racers.slice(1).map(r => `<span><i class="wl-pip" style="background:${RV.RIVAL_COLORS[r.i - 1]}"></i>${esc(r.name)} <b>${r.done ? 'home' : r.rung}</b></span>`).join('')}</div>` : '';
  board.innerHTML = `<div class="hd"><span>${R ? 'RACE' : 'LADDER'}</span><span>${R ? `${R.racers[0].rung} of ${R.n}` : `${cur + 1}/${rungs.length}`}</span></div><div class="wl-body"><canvas class="wl-strip"></canvas><div class="wl-rows">` +
    rungs.map((yd, i) => i).reverse().map(i => `<div class="wl-row ${i === cur ? 'cur' : i <= best ? 'done' : ''} ${i === best && best > 0 && !R ? 'best' : ''} ${i === flipRow ? 'flip' : ''}"><span>${rungs[i]} YD${pips(i)}</span><span class="st">${i === cur ? 'NOW' : (R ? i < cur : i <= best) ? 'CLR' : '–'}</span></div>`).join('') + '</div></div>' + legend;
  drawStrip();
}
let stripGeo = null;
// tap the board: the next simulated shot goes to that distance (rows are 10 yd apart; on the runway strip, that side too)
board.addEventListener('click', e => {
  const body = e.target.closest('.wl-body'), cv = board.querySelector('.wl-strip'); if (!body || !cv || kit.phase !== 'aim' || !stripGeo) return;
  const r = cv.getBoundingClientRect(), M = stripGeo, yd = M.top - (e.clientY - r.top - M.y0) / M.step * 10;
  const lat = e.target === cv ? (e.clientX - r.left - M.W / 2) / (M.W / 2 - 3) * 22 : 0; // sideways only on the strip itself
  if (yd > 5) kit.mapSpot(lat * YD, -yd * YD);
});
kit.on('spot', () => drawStrip());
function drawStrip() {
  const p = kit.player, cv = board.querySelector('.wl-strip'), rowsEl = board.querySelector('.wl-rows'); if (!p || !cv || !rowsEl) return;
  const rows = [...rowsEl.children]; if (!rows.length) return;
  const dpr = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = rowsEl.clientHeight;
  cv.style.height = H + 'px'; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const rungs = p.difficulty.rungs, top = rungs[rungs.length - 1];
  const y0 = rows[0].offsetTop - rowsEl.offsetTop + rows[0].offsetHeight / 2, step = rows.length > 1 ? (rows[1].offsetTop - rows[0].offsetTop) : 18;
  const yOf = yd => y0 + (top - yd) / 10 * step;
  stripGeo = { y0, step, top, W };
  g.fillStyle = '#2a2d33'; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(240,240,232,0.5)'; for (let y = 2; y < H; y += 7) g.fillRect(W / 2 - 0.5, y, 1, 3);
  const d = p.difficulty, yd = rungs[p.rung];
  g.fillStyle = 'rgba(242,195,26,0.45)'; g.fillRect(0, yOf(yd + d.band), W, yOf(yd - d.band) - yOf(yd + d.band));
  (p.landings || []).slice(-6).forEach((L, k, a) => { g.globalAlpha = 0.45 + 0.55 * (k + 1) / a.length; g.fillStyle = L.ok ? '#5aff8a' : '#ff7a3a'; g.beginPath(); g.arc(W / 2 + Math.max(-1, Math.min(1, L.x / 22)) * (W / 2 - 3), Math.max(3, Math.min(H - 3, yOf(L.yd))), 2.6, 0, 7); g.fill(); });
  g.globalAlpha = 1;
  if (kit.spot) kit.drawSpot(g, W / 2 + Math.max(-1, Math.min(1, kit.spot.x / YD / 22)) * (W / 2 - 3), Math.max(3, Math.min(H - 3, yOf(-kit.spot.z / YD))));
}

/* ===================== aiming ===================== */
const sim = b => simulate(b, { groundAt, surfaceAt });
const cache = new Map();
function solveRung(yd) { if (!cache.has(yd)) cache.set(yd, solveShot(sim, CLUBS, { x: 0, z: -yd * YD })); return cache.get(yd); }
let sol = null;
function refresh() {
  const p = kit.player, d = p.difficulty, yd = d.rungs[p.rung];
  sol = solveRung(yd); kit.setClub(sol.club, true);
  world.setBands(d, p.rung, p.best);
  kit.setPrompt(`<span class="kick">Rung ${p.rung + 1} of ${d.rungs.length}</span><span class="big">${yd} <small>yd</small></span>
    <span class="sub">Land within ±${d.band} yd${RACE ? ` · perfect ±${d.perfect} climbs two` : ''} · try <b>${CLUBS[sol.club].id}</b>${sol.k < 0.97 ? ` <small>${Math.round(sol.k * 100)}%</small>` : ''}</span>`);
  renderBoard();
}

/* ===================== shots ===================== */
// simulated shots: the tool's club, trajectory and shape, to the rung (or a spot tapped on the board)
const toolShot = makeToolShot(sim, CLUBS);
const rungTarget = () => ({ x: 0, z: -kit.player.difficulty.rungs[kit.player.rung] * YD });
// the kit aims simulated shots (auto-aim, or down your aim line) and adds Hit's miss
kit.aimLine({ world, view: sv, sim, ideal: s => (kit.player ? toolShot(s.target || rungTarget(), { ...s, ideal: true }).ball : null) });
kit.on('hit', s => launch(s.ball, 'Sim'));
kit.on('ideal', s => launch(s.ball, 'Ideal'));
kit.live(shot => launch(shot, 'R10'));

let shot = null;
function launch(ball, src) {
  if (RACE && (!G.race || G.ended)) return;
  kit.phase = 'flight';
  const r = simulate(ball, { groundAt, surfaceAt });
  const lp = (r.pts.find(q => q.phase !== 'flight') || r.pts[r.pts.length - 1]).p;
  shot = { r, src, land: { x: lp[0], z: lp[2] }, done: false };
  const fl = sv.fly(r);
  fl.onLand = () => { const p = kit.player, j = judge(shot.land, p.difficulty, p.rung); shot.j = j; world.markLanding(lp[0], lp[2], j.inBand); if (j.inBand) kit.sfx.chime(p.rung); setTimeout(resolve, 700); };
  fl.onDone = () => setTimeout(resolve, 200);
  kit.sfx.tone(180, { len: 0.06, vol: 0.2, type: 'triangle' }); kit.sfx.noise(0.06, 3500, 0.4);
}

function resolve() {
  if (!shot || shot.done) return; shot.done = true;
  if (RACE) { resolveRace(); return; }
  const p = kit.player, d = p.difficulty, n = d.rungs.length, i = p.rung;
  const j = shot.j || judge(shot.land, d, i);
  const pts = j.inBand ? kit.award(points(i, j, n)) : 0;
  const mv = step(i, j.inBand, n);
  if (j.inBand) {
    kit.stat('climbs'); p.climbRun = (p.climbRun || 0) + 1; kit.statMax('climbRun', p.climbRun);
    if (j.perfect) { kit.stat('perfects'); kit.sfx.perfect(); }
    if (mv.rung === n - 1 && !p.reachedTop) { p.reachedTop = true; kit.stat('top'); }
    kit.splash(j.perfect ? 'PERFECT' : mv.held ? 'HOLD!' : mv.rung === n - 1 ? 'TOP RUNG!' : 'CLIMB!', { gold: j.perfect || mv.rung === n - 1, big: mv.rung === n - 1 && !mv.held, sub: `+${pts}` });
  } else {
    p.climbRun = 0;
    if (j.missYd <= 3) kit.soClose(Math.max(0.1, j.missYd), j.dir);
    else kit.sfx.miss();
    if (mv.dropped) { kit.sfx.tone(520, { len: 0.18, vol: 0.18, type: 'triangle', slide: 0.7 }); setTimeout(() => kit.sfx.tone(360, { len: 0.25, vol: 0.16, type: 'triangle', slide: 0.7 }), 160); kit.toast(`Down a rung · ${d.rungs[mv.rung]} yd`, 1600); }
  }
  (p.landings = p.landings || []).push({ yd: j.yd, x: shot.land.x / YD, ok: j.inBand });
  const before = i; p.rung = mv.rung; p.best = Math.max(p.best || 0, p.rung);
  const end = kit.endShot(j.inBand);
  const pd = PD.wedge({ j, diff: d, rung: before, move: mv, landX: shot.land.x }); kit.record(pd.ask, pd.outcome);
  const sign = j.off > 0 ? '+' : '';
  kit.showResult(`
    <div class="top"><span class="lbl">${p.name} · ${shot.src}</span><span class="pts ${pts ? '' : 'zero'}">${pts ? '+' + pts : '0'}</span></div>
    <div class="items"><span><b>${j.yd.toFixed(1)} yd</b> carry · ${sign}${j.off.toFixed(1)} yd ${j.off > 0 ? 'long' : 'short'}${j.onRunway ? '' : ' · off the runway'}</span>
      <span>${j.inBand ? (mv.held ? `Held the top · ${d.rungs[p.rung]} yd` : `Up to ${d.rungs[p.rung]} yd`) : mv.dropped ? `Down to ${d.rungs[p.rung]} yd` : `Still on ${d.rungs[p.rung]} yd`}</span></div>
    <div class="meta"><span>Target <b>${d.rungs[before]}</b> ±${d.band}</span><span>Best <b>${d.rungs[p.best]}</b> yd</span></div>`);
  renderBoard(p.rung);
  setTimeout(() => kit.next(), end.last ? 1600 : 1900);
}

/* ===================== the race ===================== */
const me = () => G.race.racers[0];
function resolveRace() {
  const race = G.race, p = kit.player, d = p.difficulty, n = race.n, i = WL.raceTarget(race, 0);
  const j = shot.j || judge(shot.land, d, i), out = WL.raceStep(race, 0, j);
  let pts = 0;
  if (j.inBand) {
    pts = kit.award(points(i, j, n));
    kit.stat('climbs'); kit.statMax('climbRun', me().run);
    if (j.perfect) { kit.stat('perfects'); kit.sfx.perfect(); }
    if (!out.done) kit.splash(j.perfect ? 'PERFECT' : 'CLIMB!', { gold: j.perfect, sub: j.perfect ? `Up two · ${me().rung} of ${n}` : `${me().rung} of ${n}` });
  } else if (j.missYd <= 3) kit.soClose(Math.max(0.1, j.missYd), j.dir); else kit.sfx.miss();
  (p.landings = p.landings || []).push({ yd: j.yd, x: shot.land.x / YD, ok: j.inBand });
  p.rung = WL.raceTarget(race, 0); p.best = p.rung;
  kit.endShot(j.inBand);
  { const pd = PD.wedge({ j, diff: d, rung: i, move: { climbed: out.gain > 0 }, landX: shot.land.x });
    kit.record({ ...pd.ask, rivals: race.racers.length - 1, lead: me().rung - Math.max(0, ...race.racers.slice(1).map(q => q.rung)) }, { ...pd.outcome, gain: out.gain, won: !!out.done && race.winner === 0 }); }
  const sign = j.off > 0 ? '+' : '';
  kit.showResult(`
    <div class="top"><span class="lbl">${esc(p.name)} · ${shot.src}</span><span class="pts ${pts ? '' : 'zero'}">${pts ? '+' + pts : '0'}</span></div>
    <div class="items"><span><b>${j.yd.toFixed(1)} yd</b> carry · ${sign}${j.off.toFixed(1)} yd ${j.off > 0 ? 'long' : 'short'}${j.onRunway ? '' : ' · off the runway'}</span>
      <span>${out.done ? 'Top rung cleared' : j.inBand ? `Up ${out.gain === 2 ? 'two ' : ''}to ${d.rungs[p.rung]} yd` : `Still on ${d.rungs[p.rung]} yd`}</span></div>
    <div class="meta"><span>Target <b>${d.rungs[i]}</b> ±${d.band}</span><span><b>${me().rung}</b> of ${n} rungs</span></div>`);
  renderBoard(p.rung);
  setTimeout(() => { if (G.ended) return; if (race.winner >= 0) endRace(); else kit.next(); }, out.done ? 500 : 1700);
}
// a rival's swing: the ideal ball to its rung with the amateur's miss times its scatter, down its own lane
function rivalSwing(V) {
  const race = G.race, R = race.racers[V.i], d = WL.rivalDiff(kit.player.difficulty), i = WL.raceTarget(race, V.i);
  const r = sim(RV.scattered(solveRung(d.rungs[i]).ball, V.k, amateurMiss)), lp = (r.pts.find(q => q.phase !== 'flight') || r.pts[r.pts.length - 1]).p;
  const j = judge({ x: lp[0], z: lp[2] }, d, i), off = WL.RACE_LANES[R.lane];
  V.flight = RV.createFlight(RV.toLanding(r.pts).map(q => ({ ...q, p: [q.p[0] + off, q.p[1], q.p[2]] })), { j }); V.line.material.opacity = 0.8; V.line.visible = true;
}
function stepRivals(dt) {
  const race = G.race;
  for (const V of G.rivals) {
    const R = race.racers[V.i]; if (R.done) continue;
    if (V.flight) {
      const F = V.flight, down = F.step(dt); sv.setLine(V.line, F.arr);
      if (down) {
        V.flight = null; V.fade = 1.2;
        const lead = Math.max(...race.racers.filter(q => q.i !== V.i).map(q => q.rung)), out = WL.raceStep(race, V.i, F.j); renderBoard();
        if (out.gain > 0) kit.sfx.tone(420, { len: 0.08, vol: 0.07, type: 'square' });
        if (out.done) { kit.toast(`${esc(R.name)} has cleared the top rung`, 1800); if (kit.phase === 'aim' && !G.ended) endRace(); }
        else if (out.gain > 0 && R.rung > lead && R.rung - out.gain <= lead && lead === me().rung) kit.toast(`${esc(R.name)} takes the lead`, 1500);
      }
    } else {
      if (V.fade > 0) { V.fade -= dt; V.line.material.opacity = Math.max(0, V.fade / 1.2) * 0.8; if (V.fade <= 0) V.line.visible = false; }
      V.next -= dt; if (V.next <= 0) { V.next = RV.between(RV.CPU_GAP); rivalSwing(V); }
    }
  }
}
const ENDING_MS = 4200;
function endRace() {
  if (G.ended) return; G.ended = true; G.running = false;
  const race = G.race, place = WL.raceStandings(race).indexOf(0) + 1, W = race.racers[race.winner]; G.place = place; renderBoard();
  if (place === 1) { kit.award(RV.RACE_POINTS.win + WL.racePace(me().swings, race.n)); kit.stat('win'); if (me().swings <= 12) kit.stat('quick'); kit.sfx.fanfare();
    kit.splash('YOU WIN!', { gold: true, big: true, sub: `Top rung cleared in ${me().swings} swings` }); }
  else { if (RV.RACE_POINTS.place[place - 1]) kit.award(RV.RACE_POINTS.place[place - 1]); kit.sfx.tone(160, { len: 0.7, vol: 0.2, type: 'sawtooth' });
    kit.splash(`${W.name.toUpperCase()} WINS`, { big: true, sub: `You finish ${RV.PLACES[place - 1]} with ${me().rung} of ${race.n} rungs` }); }
  setTimeout(() => kit.finishGame(), window.__endingMs || ENDING_MS);
}

/* ===================== turns ===================== */
kit.on('start', ({ players, options }) => {
  players.forEach(p => { p.rung = 0; p.best = 0; p.climbRun = 0; p.reachedTop = false; p.landings = []; }); world.clearMarks();
  if (!RACE) return;
  const skill = RV.skillById(options.skill), n = RV.countOf(options.rivals);
  G.race = WL.createRace([{ name: players[0].name }, ...RV.RIVAL_NAMES.slice(0, n).map(nm => ({ name: nm, cpu: skill.id }))], players[0].difficulty.rungs.length);
  for (const V of G.rivals) V.line.visible = false;
  G.rivals = G.race.racers.slice(1).map(r => { const line = sv.mkLine(1.8, 0.8); line.material.color.set(RV.RIVAL_COLORS[r.i - 1]); line.visible = false; return { i: r.i, k: skill.k, next: RV.between(RV.CPU_FIRST), flight: null, fade: 0, line }; });
  sv.resizeLines();
  G.running = true; G.ended = false; G.place = 0;
  kit.turnTo(0, { announce: false });
});
kit.on('advance', () => { if (G.ended) return; if (G.race.winner >= 0) { endRace(); return; } kit.turnTo(0, { announce: false }); });
kit.on('turn', () => { sv.address(false); if (RACE) kit.setShotLabel(`${me().rung} of ${G.race.n} rungs`); refresh(); });

/* ===================== loop ===================== */
let fitW = 0, fitH = 0, last = performance.now(), clock = 0;
function resize() { const w = stage.clientWidth, h = stage.clientHeight; fitW = w; fitH = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); sv.resizeLines(); }
function fitToScreen() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h || (w === fitW && h === fitH)) return; resize(); }
const refit = () => { fitToScreen(); requestAnimationFrame(fitToScreen); setTimeout(fitToScreen, 250); setTimeout(fitToScreen, 700); };
addEventListener('resize', refit); addEventListener('orientationchange', refit);
if (window.visualViewport) visualViewport.addEventListener('resize', refit);
function stepFrame(dt) { clock += dt; if (RACE && G.running && !G.ended && (kit.phase === 'aim' || kit.phase === 'flight')) { G.race.t += dt; stepRivals(dt); } sv.update(dt); world.animate(clock, dt); }
function frame(now) { const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; fitToScreen(); stepFrame(dt); renderer.render(scene, camera); requestAnimationFrame(frame); }
window.__advance = (sec, n) => { for (let i = 0; i < sec * 30; i++) { stepFrame(1 / 30); if (n && i % n === 0) renderer.render(scene, camera); } renderer.render(scene, camera); };
window.__kit = kit; window.__world = world; window.__wl = { G, launch, end: () => endRace() };

resize();
sv.address(false);
world.setBands(DIFFICULTIES[0], 0, 0);
kit.showStart();
requestAnimationFrame(t => { last = t; frame(t); });
