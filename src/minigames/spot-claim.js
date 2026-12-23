// Spot Claim: claim the board (Rhys, 15-16 December 2026; claude/status-spot-claim.md in the project, the two
// grey-box books in tools/minigames/spot-claim/out/). A level 3x3 board of spots with a raised tee on each of its four
// sides. Land in a spot and it is yours; any hit on a rival's spot steals it; three in a row wins.
//   One player at this device   real time against one to three computer rivals, who hit from the other tees on their
//                               own clock (it runs only while you are over the ball or it is in the air)
//   Two to four players         turns from the one tee; twelve swings each, then most spots
// Three scenes, look only (?scene=<id> picks one, and the pick is remembered): the Game Table, the Tournament Grounds
// and the Lost Chessboard. Rules: spot-logic.js. Scenes: scenes/spot-*.js. HUD, start and end screens: the kit.
// Not built yet: friends online in real time (the rooms take turns only).

import { simulate } from '../physics.js';
import { createKit } from './kit.js';
import { createShotView } from '../world/shot-view.js';
import { CLUBS } from './shape-it-logic.js';
import { toolBall, amateurMiss } from './aim.js';
import { solveLanding } from './trouble-logic.js';
import * as SL from './spot-logic.js';
import * as PD from './play-data.js';
import { createSpotAudio } from './spot-audio.js';

const { YD, DIFFICULTIES, RIVALS, CHALLENGES, TUNE_V, POINTS, ORDER } = SL;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clockText = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// the scenes: the same game in each; colours by player (1 faces 2, 3 faces 4)
const SCENES = [
  { id: 'table', label: 'Game Table', draw: './scenes/spot-table.js', make: 'createSpotTable', colors: ['#2f78c8', '#e2a62b', '#c8372d', '#3f9458'], names: ['Blue', 'Gold', 'Red', 'Green'],
    blurb: 'A games night left half finished. Land in a spot and your peg pops up: three in a row wins.' },
  { id: 'tourney', label: 'Tournament Grounds', draw: './scenes/spot-tourney.js', make: 'createSpotTourney', colors: ['#2f78c8', '#e2a62b', '#c8372d', '#3f9458'], names: ['Blue', 'Gold', 'Red', 'Green'],
    blurb: 'A tournament field below the castle. Land in a forecourt and your banner runs up: three in a row wins.' },
  { id: 'chess', label: 'Lost Chessboard', draw: './scenes/spot-chess.js', make: 'createSpotChess', colors: ['#f4f1e8', '#26262a', '#b0513c', '#4f9a76'], names: ['White', 'Black', 'Red', 'Green'],
    blurb: 'A ruined court of giant chess pieces. Land on a tile and it turns your colour: three in a row wins.' },
];
const SCENE_KEY = 'vibegolf.mg.spot-claim.opt.scene';
const stored = (() => { try { return JSON.parse(localStorage.getItem(SCENE_KEY)); } catch (e) { return null; } })();
const sceneDef = SCENES.find(q => q.id === new URLSearchParams(location.search).get('scene')) || SCENES.find(q => q.id === stored) || SCENES[0];
try { localStorage.setItem(SCENE_KEY, JSON.stringify(sceneDef.id)); } catch (e) { /* private mode */ }

const stage = document.getElementById('stage');
const world = await (await import(sceneDef.draw))[sceneDef.make](stage);
const { renderer, scene, camera } = world;
const STANCE = { back: 4.5, up: 1.6, ballAt: 0.8, fov: 46 };
const sv = createShotView(world, { tracerColor: '#fff6d8', stance: STANCE });

// aim: the spot the player picked (null: none; Rhys, 18 December 2026: the game shouldn't pick one for you, since with a
// real swing you're looking at the ball, not the screen; any spot counts wherever you aimed); tgt: that, else the
// suggestion, which only steers the simulated shot in test mode and the play data
const G = { game: null, live: true, running: false, ended: false, aim: null, tgt: 4, manual: false, sol: null, solKey: '', shot: null, rivals: [], promptHtml: '', place: 0 };
const kit = createKit({
  id: 'spot-claim', title: 'Spot Claim', accent: '#ffd257', mode: 'manual', idealShot: true, clubs: CLUBS, maxPlayers: 4,
  tune: TUNE_V, logic: new URL('./spot-logic.js', import.meta.url),
  blurb: sceneDef.blurb,
  options: [
    { id: 'scene', label: 'Scene', def: sceneDef.id, choices: SCENES.map(q => ({ id: q.id, label: q.label })) },
    { id: 'rivals', label: 'Rivals (one player)', def: 'r1', choices: [{ id: 'r1', label: '1' }, { id: 'r2', label: '2' }, { id: 'r3', label: '3' }] },
    { id: 'skill', label: 'Rival skill', def: 'regular', choices: RIVALS.map(r => ({ id: r.id, label: r.label })) },
  ],
  rules: ['Land in a spot to claim it. Land in a rival\'s spot to steal it: nothing is ever locked.', 'Three in a row wins at once.',
    'One player: computer rivals hit from the other tees in real time, and after six minutes most spots wins.', 'Two to four players: take turns, twelve swings each, then most spots wins.',
    'A hit on a spot\'s centre is worth double points. Tap the board in the corner to aim at a spot.'],
  difficulties: DIFFICULTIES, challenges: CHALLENGES,
  rankBy: (a, b) => (G.game ? SL.standings(G.game).indexOf(a.i) - SL.standings(G.game).indexOf(b.i) : b.score - a.score),
  summary: p => { const g = G.game; return g && g.players[p.i] ? `${SL.held(g, p.i)} spot${SL.held(g, p.i) === 1 ? '' : 's'} · ${g.players[p.i].swings} swings` : ''; },
});
const audio = createSpotAudio(() => kit.sfx.on, sceneDef.id);   // the scene's own sounds

/* ===================== aiming ===================== */
const fsim = b => simulate(b, { groundAt: SL.groundAt, flightOnly: true });
const flatSim = b => simulate(b, { groundAt: () => 0, flightOnly: true });
const flatCarry = b => { const p = flatSim(b).pts, q = p[p.length - 1].p; return Math.hypot(q[0], q[2]) / YD; };
const cur = () => (G.live ? 0 : kit.current);                       // whose swing it is at this device
const seatOf = () => (G.live ? G.game.players[0].seat : 0);         // and the tee they hit from (turns: all from tee 1)
const at = () => SL.spotFor(seatOf(), G.tgt);
const SPOT_NAMES = [['Near left', 'Near middle', 'Near right'], ['Middle left', 'Centre', 'Middle right'], ['Far left', 'Far middle', 'Far right']];
const nameOf = (seat, i) => { const s = SL.spotFor(seat, i); return SPOT_NAMES[s.row][s.col]; };
function solveNow(s = null) {
  const a = at(), o = { toolBall, ...(s ? { club: s.clubAuto ? null : s.club, traj: s.traj, axis: s.axis } : {}) };
  const key = `${a.x.toFixed(1)}|${a.d.toFixed(1)}|${o.club ?? 'a'}|${o.traj || ''}|${o.axis || 0}`;
  if (key !== G.solKey) { G.sol = solveLanding(fsim, CLUBS, a, o); G.sol.plays = Math.round(flatCarry(G.sol.ball) / 5) * 5; G.solKey = key; }
  return G.sol;
}
function setAim(i, { manual = false, quiet = true } = {}) {
  G.aim = i; G.manual = manual; G.promptHtml = '';
  G.tgt = i != null ? i : suggest();
  const a = at(); kit.aimAt(a.x, -a.d);   // the simulated shot's line (test mode only) goes to the target either way
  const sol = solveNow(kit.tool.settings);
  if (!kit.tool.autoAim) kit.tool.setShot({ club: sol.club, pct: sol.k * 100 });
  world.aim(i); refreshAim(); drawBoard(); if (!quiet) kit.sfx.tick();
}
const clearAim = () => setAim(null);
function refreshAim() { const sol = solveNow(); kit.setClub(sol.club, true); renderPrompt(); kit.refreshAim(); }
const suggest = () => SL.pick(G.game, cur(), { ease: SL.easeFor(seatOf()) });
// why this spot: what landing in it would do
function reason(i) {
  const g = G.game, p = cur(), own = g.own;
  if (own[i] === p) return 'Yours already';
  if (SL.LINES.some(L => L.includes(i) && L.every(k => k === i || own[k] === p))) return 'Finishes your line';
  for (const q of g.players) if (q.i !== p && SL.LINES.some(L => L.includes(i) && L.every(k => k === i || own[k] === q.i))) return `Stops ${q.name}`;
  if (own[i] >= 0) return `Steal from ${g.players[own[i]].name}`;
  return 'Open';
}
function renderPrompt() {
  const g = G.game; if (!g || !G.sol) return;
  const p = cur(), a = at(), c = CLUBS[G.sol.club];
  const html = G.aim == null
    ? `<span class="kick">${esc(sceneDef.label)} · ${SL.held(g, p)} held</span><span class="big">Any spot</span>
    <span class="sub">Three in a row wins</span>`
    : `<span class="kick">${esc(sceneDef.label)} · ${SL.held(g, p)} held</span><span class="big">${esc(nameOf(seatOf(), G.aim))} <small>${G.sol.plays} yd</small></span>
    <span class="sub">${esc(reason(G.aim))} · try <b>${c.id}</b>${G.sol.k < 0.97 ? ` <small>${Math.round(G.sol.k * 100)}%</small>` : ''}${a.col !== 1 ? ` · ${a.col === 0 ? 'left' : 'right'} of centre` : ''}</span>`;
  if (html === G.promptHtml) return; G.promptHtml = html; kit.setPrompt(html);
}

/* ===================== the board in the corner ===================== */
const board = document.createElement('div'); board.className = 'sc-board vg-map glass'; board.hidden = true; document.body.appendChild(board);
// each cell's plays-like yardage (Rhys, 18 December 2026: yardages on every spot, not only the one aimed at). Every
// tee sees the same rows, and left and right mirror, so six solves cover the board. A solve is ~0.1 s, so they run one
// at a time in the background and the board fills in as they land; the aimed cell shows the prompt's own number.
const PLAYS = {};
const playsKey = (row, col) => `${row}${col === 1 ? 'm' : 's'}`;
(function solvePlays() {
  const todo = [[0, 1], [0, 0], [1, 1], [1, 0], [2, 1], [2, 0]];
  const step = () => {
    const rc = todo.shift(); if (!rc) return;
    const [row, col] = rc; let i = 0; for (let k = 0; k < 9; k++) { const s = SL.spotFor(0, k); if (s.row === row && s.col === col) i = k; }
    const sol = solveLanding(fsim, CLUBS, SL.spotFor(0, i), { toolBall });
    PLAYS[playsKey(row, col)] = Math.round(flatCarry(sol.ball) / 5) * 5;
    if (G.game) drawBoard();
    setTimeout(step, 60);
  };
  setTimeout(step, 400);
})();
function drawBoard() {
  const g = G.game; if (!g) { board.hidden = true; return; } board.hidden = false;
  const seat = seatOf(), cells = [];
  // drawn as this tee sees it: the far row at the top
  for (let row = 2; row >= 0; row--) for (let col = 0; col < 3; col++) {
    let i = 0; for (let k = 0; k < 9; k++) { const s = SL.spotFor(seat, k); if (s.row === row && s.col === col) i = k; }
    const o = g.own[i], aimed = G.aim != null && i === G.aim && !G.ended;
    const yd = aimed && G.sol ? G.sol.plays : PLAYS[playsKey(row, col)];
    cells.push(`<button data-spot="${i}"${o >= 0 ? ` data-o="${o}" style="--c:${sceneDef.colors[o]}"` : ''} class="${aimed ? 'aim' : ''}${g.line && g.line.includes(i) ? ' win' : ''}" aria-label="${esc(nameOf(seat, i))}${yd ? `, plays ${yd} yards` : ''}">${yd ? `<span>${yd}</span>` : ''}</button>`);
  }
  const rows = g.players.map(q => `<div class="sc-row${q.i === (G.live ? 0 : -1) ? ' me' : ''}${!G.live && q.i === kit.current && !G.ended ? ' up' : ''}" style="--c:${sceneDef.colors[q.i]}"><i></i><span>${esc(q.name)}</span><b>${SL.held(g, q.i)}</b></div>`).join('');
  board.innerHTML = `<div class="hd"><span>${G.live ? clockText(g.clock - g.t) : `${Math.max(0, g.cap - Math.min(...g.players.map(q => q.swings)))} left`}</span><span>3 in a row</span></div><div class="sc-grid">${cells.join('')}</div>${rows}`;
}
board.addEventListener('click', e => { const b = e.target.closest('[data-spot]'); if (!b || !G.game || G.ended || kit.phase !== 'aim') return; const i = +b.dataset.spot; setAim(i === G.aim ? null : i, { manual: i !== G.aim, quiet: false }); });   // a second tap on it unpicks it

/* ===================== your shots ===================== */
kit.aimLine({ world, view: sv, sim: b => simulate(b, { groundAt: SL.groundAt }), ideal: s => solveNow(s).ball, seedPct: s => solveNow(s).k * 100 });
kit.on('hit', s => launch(s.ball, 'Sim'));
kit.on('ideal', s => launch(s.ball, 'Ideal'));
kit.on('club', i => { sv.address(CLUBS[i].tee); });
kit.live(shot => launch(shot, 'R10'));

function launch(ball, src) {
  const g = G.game; if (!g || G.ended || SL.over(g)) return;
  kit.phase = 'flight';
  const p = cur(), seat = seatOf(), r = simulate(ball, { groundAt: SL.groundAt }), q = SL.landOf(r.pts), res = SL.judge(seat, q.p[0], q.p[2], g.players[p].side, G.aim);
  G.shot = { p, seat, r, res, ball, src, aim: G.aim, tgt: G.tgt, at: at(), why: reason(G.tgt) };
  const fl = sv.fly({ ...r, pts: SL.cutLanding(r.pts) }); fl.onDone = () => setTimeout(finishShot, 350);
  kit.sfx.tone(180, { len: 0.06, vol: 0.2, type: 'triangle' }); kit.sfx.noise(0.06, 3200, 0.4);
}
function finishShot() {
  const S = G.shot, g = G.game; if (!S || !g) return; G.shot = null;
  const P = g.players[S.p], pl = kit.player, res = S.res, before = g.own.slice(), out = SL.apply(g, S.p, res);
  world.show(g.own, g.line); drawBoard();
  let pts = 0, what = 'Missed';
  if (out.hit && !out.kept) {
    world.claim(out.spot, S.p, out.stole); audio.claim(out.stole >= 0);
    pts = kit.award((out.stole >= 0 ? POINTS.steal : POINTS.claim) * (out.centre ? 2 : 1));
    const nm = nameOf(S.seat, out.spot), other = S.aim != null && out.spot !== S.aim ? ' (not the one you picked)' : '';
    if (out.won) { /* the ending says it */ }
    else if (out.centre) { kit.splash('PERFECT', { gold: true, sub: out.stole >= 0 ? `Stolen from ${g.players[out.stole].name}, dead centre` : `${nm} is yours, dead centre` }); kit.sfx.perfect(); }
    else if (out.stole >= 0) { kit.splash('STOLEN!', { sub: `${nm} from ${g.players[out.stole].name}${other}` }); kit.sfx.tone(520, { len: 0.1, vol: 0.2, type: 'square' }); kit.sfx.tone(780, { t: 0.1, len: 0.16, vol: 0.2, type: 'square' }); }
    else { kit.splash('CLAIMED', { sub: `${nm}${other}` }); kit.sfx.tone(660, { len: 0.16, vol: 0.18, type: 'square' }); kit.sfx.noise(0.1, 2400, 0.3); }
    what = out.stole >= 0 ? `Stole ${nm}` : `Claimed ${nm}`;
    if (out.stole >= 0) kit.stat('steal'); if (out.centre) kit.stat('centre'); if (SL.spotFor(S.seat, out.spot).row === 1 && SL.spotFor(S.seat, out.spot).col === 1) kit.stat('middle');
    kit.statMax('held', SL.held(g, S.p));
  } else if (out.kept) {
    what = 'Already yours'; if (out.centre) { pts = kit.award(50); kit.stat('centre'); }
    kit.toast(`${esc(nameOf(S.seat, out.spot))} was already yours`, 1500); kit.sfx.tick();
  } else {
    if (res.off < 6) kit.soClose(Math.max(0.1, res.off), 'spot'); else kit.sfx.miss();
    const a = Math.abs(res.long) > Math.abs(res.right) ? (res.long > 0 ? 'long' : 'short') : (res.right > 0 ? 'right' : 'left'); what = `Missed ${a}`; S.reason = a;
  }
  kit.endShot(out.hit && !out.kept);
  { const pd = PD.spot({ scene: sceneDef.id, at: S.at, name: nameOf(S.seat, S.tgt), why: S.why, res, out, side: P.side, held: SL.held(g, S.p), rivals: g.players.length - 1, live: G.live, wasOwner: before[S.tgt], picked: S.aim != null });
    kit.record({ ...pd.ask, clubSuggested: G.sol ? CLUBS[G.sol.club].id : undefined }, pd.outcome); }
  kit.showResult(`
    <div class="top"><span class="lbl">${esc(pl.name)} · ${S.src}</span><span class="pts ${pts ? '' : 'zero'}">${pts ? '+' + pts : '0'}</span></div>
    <div class="items"><span><b>${esc(what)}</b></span><span>${SL.held(g, S.p)} held</span></div>`);
  setTimeout(() => { if (G.ended) return; if (SL.over(g) || SL.timeUp(g)) endGame(); else kit.next(); }, out.won ? 500 : 1300);
}

/* ===================== the computer rivals (one player) ===================== */
const solveFor = (sim, a) => solveLanding(sim, CLUBS, a, { toolBall });
function rivalSwing(V) {
  const g = G.game, R = g.players[V.i], spot = SL.pick(g, V.i, { rnd: Math.random, ease: SL.easeFor(R.seat) });
  const ball = SL.rivalBall(R.seat, spot, V.k, { sim: fsim, solve: solveFor, miss: amateurMiss });
  const r = simulate(ball, { groundAt: SL.groundAt }), q = SL.landOf(r.pts), res = SL.judge(R.seat, q.p[0], q.p[2], R.side, spot), me = g.players[0].seat;
  // its flight, from its own tee, as you see it from yours
  const pts = SL.cutLanding(r.pts).map(k => { const [X, Z] = SL.toBoard(R.seat, k.p[0], k.p[2]), [x, z] = SL.toSeat(me, X, Z); return { t: k.t, p: [x, k.p[1], z] }; });
  V.flight = { pts, t: 0, res, k: 0, arr: [] }; V.line.visible = true;
}
function stepRivals(dt) {
  const g = G.game;
  for (const V of G.rivals) {
    const R = g.players[V.i];
    if (V.flight) {
      const F = V.flight; F.t += dt;
      while (F.k < F.pts.length && F.pts[F.k].t <= F.t) { const q = F.pts[F.k].p; F.arr.push(q[0], q[1], q[2]); F.k++; }
      sv.setLine(V.line, F.arr);
      if (F.k >= F.pts.length) {
        V.flight = null; V.fade = 1.4; if (SL.over(g)) continue;
        const out = SL.apply(g, V.i, F.res); world.show(g.own, g.line); drawBoard();
        if (out.hit && !out.kept) {
          world.claim(out.spot, V.i, out.stole); audio.claim(out.stole >= 0); kit.sfx.tone(out.stole === 0 ? 240 : 420, { len: 0.1, vol: 0.09, type: 'square' });
          if (out.won) { if (kit.phase === 'aim') endGame(); continue; }
          if (out.stole === 0) kit.toast(`${esc(R.name)} stole ${esc(nameOf(g.players[0].seat, out.spot).toLowerCase())}`, 1700);
          else if (SL.LINES.some(L => L.includes(out.spot) && L.filter(k => g.own[k] === V.i).length === 2 && L.some(k => g.own[k] !== V.i))) kit.toast(`${esc(R.name)} has two in a row`, 1600);
          if (kit.phase === 'aim' && !G.manual) clearAim(); else if (kit.phase === 'aim') renderPrompt();
        }
      }
    } else {
      if (V.fade > 0) { V.fade -= dt; V.line.material.opacity = Math.max(0, V.fade / 1.4) * 0.85; if (V.fade <= 0) V.line.visible = false; }
      V.next -= dt; if (V.next <= 0) { V.next = SL.between(SL.CPU_GAP); V.line.material.opacity = 0.85; rivalSwing(V); }
    }
  }
}

/* ===================== turns ===================== */
kit.on('start', ({ players, options }) => {
  const people = players.length, skill = RIVALS.find(r => r.id === options.skill) || RIVALS[1], n = { r1: 1, r2: 2, r3: 3 }[options.rivals] || 1;
  G.live = people === 1;
  const list = players.map(p => ({ name: p.name, side: p.difficulty.side }));
  if (G.live) for (const nm of SL.RIVAL_NAMES.slice(0, n)) list.push({ name: nm, cpu: skill.id, side: SL.CPU_SIDE });
  G.game = SL.createGame(list, { mode: G.live ? 'live' : 'turns' }); G.solKey = '';
  world.setSeat(0); world.setPlayers(list.length, G.live); world.setSide(list[0].side * YD); world.finish(null); world.show(G.game.own, null);   // a new game: the last one's winning line stops bouncing
  for (const V of G.rivals) V.line.visible = false;
  G.rivals = G.live ? G.game.players.slice(1).map(r => { const line = sv.mkLine(2, 0.85); line.material.color.set(sceneDef.colors[r.i]); return { i: r.i, k: skill.k, next: SL.between(SL.CPU_FIRST), flight: null, fade: 0, line }; }) : [];
  sv.resizeLines();
  G.running = true; G.ended = false; G.place = 0; G.turn = 0;
  turn(0);
});
kit.on('advance', () => {
  if (G.ended) return; const g = G.game;
  if (SL.over(g) || SL.timeUp(g)) { endGame(); return; }
  turn(G.live ? 0 : (kit.current + 1) % g.players.length);
});
function turn(i) {
  const g = G.game, P = g.players[i];
  kit.turnTo(i, { announce: !G.live, sub: G.live ? null : `swing ${P.swings + 1} of ${g.cap} · ${SL.held(g, i)} held` });
  kit.setShotLabel(G.live ? `${SL.held(g, 0)} held` : `Swing ${P.swings + 1} of ${g.cap}`); sv.address(false);
  world.setSide(P.side * YD);
  clearAim();   // nothing picked: tap a spot to pick one
}
const ENDING_MS = 4200;
function endGame() {
  if (G.ended) return; G.ended = true; G.running = false;
  const g = G.game, order = SL.standings(g), W = g.winner >= 0 ? g.players[g.winner] : null;
  world.aim(null); world.show(g.own, g.line); world.finish(g.line, g.winner); audio.win(); drawBoard();
  const how = g.by === 'line' ? 'Three in a row' : 'Most spots';
  order.forEach((p, r) => { if (!g.players[p].cpu && !g.draw) { if (p === g.winner) { kit.award(POINTS.win + (g.by === 'line' ? SL.paceBonus(g.players[p].swings) : 0), { to: p }); kit.stat('win', 1, p); if (g.players[p].swings <= 6) kit.stat('quick', 1, p); } else if (POINTS.place[r]) kit.award(POINTS.place[r], { to: p }); } });
  G.place = order.indexOf(0) + 1;
  if (g.draw) { kit.splash('A DRAW', { big: true, sub: 'Level on spots when time ran out' }); kit.sfx.tick(); }
  else if (!W.cpu) { kit.sfx.fanfare(); kit.splash(G.live ? 'YOU WIN!' : `${W.name.toUpperCase()} WINS`, { gold: true, big: true, sub: `${how} in ${W.swings} swings${G.live ? ' · ' + clockText(g.t) : ''}` }); }
  else { kit.sfx.tone(160, { len: 0.7, vol: 0.2, type: 'sawtooth' }); kit.splash(`${W.name.toUpperCase()} WINS`, { big: true, sub: `${how} · you held ${SL.held(g, 0)}` }); }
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
  const g = G.game;
  if (g && G.live && G.running && !G.ended && (kit.phase === 'aim' || kit.phase === 'flight')) {
    g.t += dt; stepRivals(dt);
    boardT -= dt; if (boardT <= 0) { boardT = 1; drawBoard(); }
    if (kit.phase === 'aim' && !SL.over(g) && SL.timeUp(g)) endGame();
  }
  sv.update(dt); world.animate(clock, dt); audio.update(dt);
}
function frame(now) { const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; fitToScreen(); stepSim(dt); renderer.render(scene, camera); requestAnimationFrame(frame); }
window.__advance = (sec, n) => { for (let i = 0; i < sec * 30; i++) { stepSim(1 / 30); if (n && i % n === 0) renderer.render(scene, camera); } renderer.render(scene, camera); };
window.__sc = { G, SL, sceneDef, launch, solveNow, setAim, sv, end: () => endGame() }; window.__kit = kit; window.__world = world;
window.__widePose = world.wide;      // the review tools' wide view (games.mjs, the menu background)

resize(); sv.address(false);
// the start screen shows the scene mid-game
world.setSeat(0); world.setPlayers(4, true); world.setSide(14 * YD); world.show([-1, 0, 2, 1, 0, -1, 3, -1, 1], null); world.aim(7);
kit.showStart();
requestAnimationFrame(t => { last = t; frame(t); });

// a tap on another scene on the start screen: remember it and reload into it
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-opt="scene"]'); if (!b || b.dataset.val === sceneDef.id) return;
  try { localStorage.setItem(SCENE_KEY, JSON.stringify(b.dataset.val)); } catch (err) { /* private mode */ }
  const u = new URL(location.href); u.searchParams.set('scene', b.dataset.val); location.replace(u);
}, true);
