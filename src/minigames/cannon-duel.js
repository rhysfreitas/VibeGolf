// Cannon Duel: two forts shoot it out in real time. Knock down their six pieces, in any order, and then their gun,
// before the computer does the same to yours (Rhys, 13-14 December 2026: real time, online or against the computer,
// pure offence; friends online come later). Three scenes on the start screen (?scene=<id> picks one, and the pick is
// remembered), each with one twist:
//   Hill forts          two stone forts across a valley; no twist
//   Pirate bay          ship against ship at sunset; her galleon rides the swell
//   Space battleships   two capital ships low over a planet; asteroids drift across and stop a shot that meets one
// The computer swings at your pace; its clock only runs while you are over the ball or it is in the air.
// Two players at one device take turns instead, a swing each, each shooting at the other's fort (Rhys, 17 December
// 2026: "less ideal, but works" for playing a friend in the same room). The view is always the hitter's: their fort
// round them, the other player's across the valley. The second player always gets as many swings as the first.
// Rules: cannon-duel-logic.js. Scenes: scenes/duel-*.js. HUD, the start and end screens: the kit.
// Design record: claude/status-cannon-duel.md in the project; the books in tools/minigames/cannon-duel/out/.

import { simulate } from '../physics.js';
import { createKit } from './kit.js';
import { createShotView } from '../world/shot-view.js';
import { CLUBS } from './shape-it-logic.js';
import { toolBall, amateurMiss } from './aim.js';
import { solveAim } from './gallery-logic.js';
import * as CD from './cannon-duel-logic.js';
import * as PD from './play-data.js';

const { YD, GUN, DIFFICULTIES, OPPONENTS, CHALLENGES, TUNE_V, POINTS } = CD;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clockText = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// the scenes: the kit's start screen shows the choice; changing it reloads the page into that scene
const SCENES = [
  { id: 'forts', draw: './scenes/duel-forts.js', make: 'createDuelForts', tracer: '#fff1c8', rival: '#e0523f', blurb: 'Two stone forts across a valley. Knock theirs down before yours falls.', twist: [] },
  { id: 'pirate', draw: './scenes/duel-pirate.js', make: 'createDuelPirate', tracer: '#fff1c8', rival: '#e0523f', blurb: 'Ship against ship at sunset. Bring down her masts and her hull before she sinks you.',
    twist: ['Her ship rides the swell, up and down: the yardage is where she sits level.'] },
  { id: 'space', draw: './scenes/duel-space.js', make: 'createDuelSpace', tracer: '#9fd8ff', rival: '#ff5a40', blurb: 'Two warships low over a planet. Take theirs apart before yours goes.',
    twist: ['Asteroids drift across between you. A shot that meets one is stopped: a target\'s yardage turns amber when one is on its line.'] },
];
const SCENE_KEY = 'vibegolf.mg.cannon-duel.opt.scene';
const stored = (() => { try { return JSON.parse(localStorage.getItem(SCENE_KEY)); } catch (e) { return null; } })();
const sceneDef = SCENES.find(q => q.id === new URLSearchParams(location.search).get('scene')) || SCENES.find(q => q.id === stored) || SCENES[0];
try { localStorage.setItem(SCENE_KEY, JSON.stringify(sceneDef.id)); } catch (e) { /* private mode */ }
const SC = CD.sceneById(sceneDef.id);

const stage = document.getElementById('stage');
const world = (await import(sceneDef.draw))[sceneDef.make](stage);
const { renderer, scene, camera } = world;
const sv = createShotView(world, { tracerColor: sceneDef.tracer, stance: SC.stance });

const kit = createKit({
  id: 'cannon-duel', title: 'Cannon Duel', accent: '#ffd257', mode: 'manual', idealShot: true, clubs: CLUBS, maxPlayers: 2, multiplier: false,
  tune: TUNE_V, logic: new URL('./cannon-duel-logic.js', import.meta.url),
  blurb: sceneDef.blurb,
  options: [
    { id: 'scene', label: 'Scene', def: sceneDef.id, choices: SCENES.map(q => ({ id: q.id, label: CD.sceneById(q.id).label })) },
    { id: 'skill', label: 'Opponent (one player)', def: 'regular', choices: OPPONENTS.map(r => ({ id: r.id, label: r.label })) },
  ],
  rules: [`Fly your ball into a piece of ${SC.them} and it comes down. Any order.`, `When all six are down ${SC.gun} is in the open: hit it to win.`, ...sceneDef.twist,
    'One player: the computer shoots back, at about your pace. Its clock only runs while you are over the ball or it is in the air.',
    'Two players: take turns, a swing each, at each other\'s fort. The second player always gets as many swings as the first.'],
  difficulties: DIFFICULTIES, challenges: CHALLENGES,
  endTitle: () => (G.turns && G.duel && G.duel.draw ? 'A draw' : null),
  rankBy: (a, b) => (G.duel && G.turns ? (b.i === G.duel.winner) - (a.i === G.duel.winner) || b.score - a.score : b.score - a.score),
  summary: p => { const d = G.duel; if (!d) return ''; if (!G.turns) return `${d.winner === 0 ? 'Won' : d.winner === 1 ? 'Lost' : 'Duelling'} · ${6 - CD.left(d.sides[1])} of 6 down in ${d.sides[0].swings} swings`;
    return `${d.draw ? 'Drew' : d.winner === p.i ? 'Won' : 'Lost'} · ${6 - CD.left(d.sides[1 - p.i])} of 6 down in ${d.sides[p.i].swings} swings`; },
});

/* ===================== state ===================== */
const G = { turns: false, setups: [], laid: 1, S: CD.createSetup(SC.id), S0: CD.createSetup(SC.id), duel: null, running: false, ended: false, target: 0, picked: false, sols: [], shot: null, cpu: null, pace: CD.createPace(), lastSwing: null, promptHtml: '', blocked: false };
const flat = b => simulate(b, { groundAt: () => -30, flightOnly: true });
const flat0 = b => simulate(b, { groundAt: () => 0, flightOnly: true });
const flatCarry = b => { const p = flat0(b).pts, q = p[p.length - 1].p; return Math.hypot(q[0], q[2]) / YD; };
const cur = () => (G.turns ? kit.current : 0);                     // whose swing it is at this device
const me = () => G.duel.sides[cur()], them = () => G.duel.sides[1 - cur()];
// the duel as the hitter sees it (the scenes draw sides[0] as your own fort and sides[1] as the one you shoot at)
const view = () => (G.turns ? { ...G.duel, sides: [me(), them()] } : G.duel);
// the swing that flies through the middle of a piece's front face, for the tool's settings (cached for the plain one)
function solveFor(i, s = null) {
  const o = { toolBall, ...(s ? { club: s.clubAuto ? null : s.club, traj: s.traj, axis: s.axis } : {}) }, plain = o.club == null && !o.traj && !o.axis;
  if (plain && G.sols[i]) return G.sols[i];
  const sol = solveAim(flat, CLUBS, CD.aimPoint(G.S, i), o); sol.plays = Math.round(flatCarry(sol.ball) / 5) * 5; sol.pts = flat(sol.ball).pts;
  if (plain) G.sols[i] = sol; return sol;
}
const solveNow = (s = null) => solveFor(G.target, s && (s.traj && s.traj !== 'normal' || s.axis || !s.clubAuto) ? s : null);
function pick(i, { quiet = true, byHand = false } = {}) {
  if (!G.duel || !CD.canAim(them().mask, i)) return false;
  G.target = i; if (byHand) G.picked = true; G.promptHtml = '';
  const p = G.S.pieces[i]; kit.aimAt(p.x, -p.d);
  const sol = solveFor(i);                        // the kit's aimAt solves for a landing spot; a piece is hit in the air
  if (!kit.tool.autoAim) kit.tool.setShot({ club: sol.club, pct: sol.k * 100 });
  refreshAim(); if (!quiet) kit.sfx.tick(); drawMap(); return true;
}
function refreshAim() { const sol = solveNow(); kit.setClub(sol.club, true); renderPrompt(); kit.refreshAim(); }
function renderPrompt() {
  if (!G.duel) return;
  const sol = solveNow(), p = G.S.pieces[G.target], c = CLUBS[sol.club], n = CD.left(them());
  const state = G.target === GUN ? 'Hit it to win' : `${n} of 6 standing · tap another piece to change`;
  const warn = G.blocked ? ' · <b style="color:#ffc24a">asteroid on the line</b>' : '';
  const html = `<span class="kick">You ${CD.left(me())} standing · them ${n}</span><span class="big">${esc(p.name)} <small>${sol.plays} yd</small></span>
    <span class="sub">${state}${warn} · try <b>${c.id}</b>${sol.k < 0.97 ? ` <small>${Math.round(sol.k * 100)}%</small>` : ''}</span>`;
  if (html === G.promptHtml) return; G.promptHtml = html; kit.setPrompt(html);
}

/* ===================== yardage tags on their pieces, and picking one by a tap ===================== */
const tags = document.createElement('div'); tags.className = 'cdu-tags'; document.body.appendChild(tags);
const tagEls = Array.from({ length: 7 }, () => { const e = document.createElement('span'); tags.appendChild(e); return e; });
const V3 = new THREE.Vector3(), scr = [];
function placeTags() {
  const on = G.duel && !G.ended && (kit.phase === 'aim' || kit.phase === 'flight'), w = stage.clientWidth, h = stage.clientHeight, t = G.duel ? G.duel.t : 0, hv = CD.heave(SC, t);
  for (let i = 0; i < 7; i++) {
    const e = tagEls[i], can = on && CD.canAim(them().mask, i); if (!can) { e.style.display = 'none'; scr[i] = null; continue; }
    const top = world.pieceTop(i); V3.set(top[0] + (G.S.pieces[i].sway ? CD.sway(SC, t) : 0), top[1] + hv + 1.5, top[2]).project(camera);
    const x = (V3.x + 1) / 2 * w, y = (1 - V3.y) / 2 * h; scr[i] = [x, y];
    e.style.display = ''; e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
    const cls = (i === G.target ? 'on' : '') + (i === G.target && G.blocked ? ' warn' : ''); if (e.className !== cls) e.className = cls;
    const txt = String(solveFor(i).plays); if (e.textContent !== txt) e.textContent = txt;
  }
}
stage.addEventListener('click', e => {
  if (!G.duel || G.ended || kit.phase !== 'aim') return;
  const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = -1, bd = 70;
  for (let i = 0; i < 7; i++) { if (!scr[i]) continue; const p = G.S.pieces[i]; V3.set(p.x, p.y + CD.heave(SC, G.duel.t), -p.d).project(camera); const d = Math.hypot((V3.x + 1) / 2 * r.width - x, (1 - V3.y) / 2 * r.height - y); if (d < bd) { bd = d; best = i; } }
  if (best >= 0 && best !== G.target) pick(best, { quiet: false, byHand: true });
});

/* ===================== the corner map: both forts from above, a block a piece ===================== */
const mapBox = document.createElement('div'); mapBox.className = 'cdu-map vg-map glass'; const map = document.createElement('canvas'); mapBox.appendChild(map); document.body.appendChild(mapBox);
let mapGeo = null;
function drawMap() {
  const w = mapBox.clientWidth, h = mapBox.clientHeight; if (!w || !h) return; const dpr = Math.min(2, devicePixelRatio || 1);
  if (map.width !== Math.round(w * dpr)) { map.width = Math.round(w * dpr); map.height = Math.round(h * dpr); }
  const c = map.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  const P = G.S0.pieces, duel = G.duel, tm = duel ? them().mask : CD.FULL, mm = duel ? me().mask : CD.FULL;
  const x0 = Math.min(...P.map(p => p.x - p.w / 2)), x1 = Math.max(...P.map(p => p.x + p.w / 2)), d0 = Math.min(...P.map(p => p.d - p.dp / 2)), d1 = Math.max(...P.map(p => p.d + p.dp / 2));
  const k = Math.min((w - 16) / (x1 - x0), (h * 0.36) / (d1 - d0)), cx = w / 2, mx = (x0 + x1) / 2, md = (d0 + d1) / 2, cyT = h * 0.28, cyM = h * 0.74;
  mapGeo = { k, cx, cyT, mx, md };
  const blockOf = (p, cy, f) => { const bw = Math.max(5, p.w * k * 0.8), bh = Math.max(5, p.dp * k); return [cx + f * (p.x - mx) * k - bw / 2, cy - f * (p.d - md) * k - bh / 2, bw, bh]; };
  const fort = (cy, f, mask, col, gunOn, mine) => {
    for (let i = 0; i < 6; i++) { const [x, y, bw, bh] = blockOf(P[i], cy, f), up = mask >> i & 1;
      if (up) { c.fillStyle = col; c.fillRect(x, y, bw, bh); if (!mine && duel && i === G.target) { c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.strokeRect(x - 1.5, y - 1.5, bw + 3, bh + 3); } }
      else { c.strokeStyle = 'rgba(255,255,255,0.32)'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, bw - 1, bh - 1); c.beginPath(); c.moveTo(x, y + bh); c.lineTo(x + bw, y); c.stroke(); } }
    if (gunOn) { const [x, y, bw, bh] = blockOf(P[6], cy, f); c.fillStyle = '#ffd257'; c.beginPath(); c.arc(x + bw / 2, y + bh / 2, 3.2, 0, 7); c.fill(); if (!mine && G.target === GUN) { c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.beginPath(); c.arc(x + bw / 2, y + bh / 2, 5.6, 0, 7); c.stroke(); } }
  };
  fort(cyT, 1, tm, '#e0523f', tm === 0 && (!duel || them().gun), false); fort(cyM, -1, mm, '#4f8fe6', mm === 0 && (!duel || me().gun), true);
  c.strokeStyle = 'rgba(255,255,255,0.22)'; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(6, h * 0.51); c.lineTo(w - 6, h * 0.51); c.stroke(); c.setLineDash([]);
  if (SC.rocks && duel) for (const r of CD.rocksAt(SC, duel.t)) { c.fillStyle = '#b0a79a'; c.beginPath(); c.arc(cx + r.x / SC.lane * (w / 2 - 6), h * 0.51, 2.8, 0, 7); c.fill(); }
  c.fillStyle = '#fff'; c.beginPath(); c.arc(cx, h - 6, 1.8, 0, 7); c.fill();
  c.font = '600 9px "Saira Semi Condensed", sans-serif'; c.fillStyle = 'rgba(255,255,255,0.75)'; c.textAlign = 'left'; c.fillText('THEM', 5, 11); c.fillText('YOU', 5, h - 4);
  if (duel) { c.textAlign = 'right'; c.fillText(clockText(duel.t), w - 5, 11); }
}
mapBox.addEventListener('click', e => {
  if (!G.duel || G.ended || kit.phase !== 'aim' || !mapGeo) return; const r = mapBox.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, { k, cx, cyT, mx, md } = mapGeo; let best = -1, bd = 18;
  for (let i = 0; i < 7; i++) { if (!CD.canAim(them().mask, i)) continue; const p = G.S0.pieces[i], d = Math.hypot(cx + (p.x - mx) * k - x, cyT - (p.d - md) * k - y); if (d < bd) { bd = d; best = i; } }
  if (best >= 0) pick(best, { quiet: false, byHand: true });
});

/* ===================== your shots ===================== */
const mySim = b => simulate(b, { groundAt: G.S.groundAt });
kit.aimLine({ world, view: sv, sim: mySim, ideal: s => solveNow(s).ball, seedPct: s => solveNow(s).k * 100 });
kit.on('hit', s => launch(s.ball, 'Sim'));
kit.on('ideal', s => launch(s.ball, 'Ideal'));
kit.on('club', i => { sv.address(CLUBS[i].tee); });
kit.live(shot => launch(shot, 'R10'));

function launch(ball, src) {
  if (!G.duel || G.ended) return;
  kit.phase = 'flight';
  const t0 = G.duel.t; if (G.lastSwing != null) G.pace.note(t0 - G.lastSwing); G.lastSwing = t0;
  const r = mySim(ball), mask = them().mask, hit = CD.findHit(G.S, r.pts, mask, { t0 }), near = CD.nearOf(G.S, r.pts, G.target, { t0 });
  const pts = hit.kind === 'piece' || hit.kind === 'rock' || (hit.kind === 'ground' && SC.solid) ? CD.cutAt(r.pts, hit) : CD.cutLanding(r.pts);
  G.shot = { r, hit, near, ball, src, target: G.target, mask, sol: solveFor(G.target) };
  const fl = sv.fly({ ...r, pts }); fl.onDone = () => setTimeout(finishShot, 250);
  world.fire && world.fire(); kit.sfx.tone(90, { len: 0.22, vol: 0.3, type: 'sawtooth' }); kit.sfx.noise(0.16, 900, 0.5);
}
const WHY = { short: 'short', left: 'left', right: 'right', high: 'high', low: 'low' };
function finishShot() {
  const Sh = G.shot, duel = G.duel; if (!Sh || !duel) return; const p = kit.player, hit = Sh.hit, names = G.S.pieces.map(q => q.name);
  if (CD.over(duel)) { G.shot = null; kit.endShot(false); endDuel(); return; }
  const out = CD.apply(duel, cur(), hit); world.show(view()); drawMap();
  let pts = 0, what = 'Missed';
  if (out.piece >= 0) {
    world.knock(out.piece); const gun = out.piece === GUN;
    pts = kit.award(gun ? POINTS.gun : POINTS.piece); what = `${names[out.piece]} down`; kit.statMax('run', me().run);
    if (out.reply) { kit.splash(names[GUN].toUpperCase() + ' OUT', { gold: true, sub: `${esc(them().name)} has one swing to answer` }); kit.sfx.fanfare(); }
    if (!gun) { kit.splash(names[out.piece].toUpperCase() + ' DOWN', { gold: out.opened, sub: out.opened ? `${esc(names[GUN])} is in the open: hit it to win` : `${CD.left(them())} of 6 still standing` }); kit.sfx.tone(140, { len: 0.35, vol: 0.28, type: 'sawtooth' }); kit.sfx.noise(0.5, 500, 0.6); if (out.opened) kit.sfx.fanfare(); }
    if (out.piece !== Sh.target && !gun) kit.toast(`Missed the ${names[Sh.target].toLowerCase()}, took the ${names[out.piece].toLowerCase()}`, 1700);
  } else if (hit.kind === 'rock') { what = 'Stopped by an asteroid'; world.rockHit && world.rockHit(hit); kit.toast('An asteroid took that one', 1600); kit.sfx.miss(); }
  else { { const q = Sh.r && Sh.r.pts && Sh.r.pts[Sh.r.pts.length - 1]; if (q && world.splash) world.splash(q.p || q); }                 // a miss comes down in the sea
    const by = Sh.near.by / YD; what = `Missed ${WHY[Sh.near.why] || ''}`.trim(); if (by < 6) kit.soClose(Math.max(0.1, by), names[Sh.target].toLowerCase()); else kit.sfx.miss(); }
  kit.endShot(out.piece >= 0);
  { const pd = PD.duel({ scene: SC.id, i: Sh.target, piece: G.S.pieces[Sh.target], plays: Sh.sol.plays, hit, near: Sh.near, out, size: G.S.size, theirs: CD.left(them()), mine: CD.left(me()), names });
    kit.record({ ...pd.ask, clubSuggested: CLUBS[Sh.sol.club].id }, pd.outcome); }
  kit.showResult(`
    <div class="top"><span class="lbl">${esc(p.name)} · ${Sh.src}</span><span class="pts ${pts ? '' : 'zero'}">${pts ? '+' + pts : '0'}</span></div>
    <div class="items"><span><b>${esc(what)}</b></span><span>them ${CD.left(them())} · you ${CD.left(me())}</span></div>`);
  G.shot = null;
  setTimeout(() => { if (G.ended) return; if (CD.over(duel)) endDuel(); else kit.next(); }, out.reply ? 2000 : 1200);
}

/* ===================== the computer's shots ===================== */
const cpuLine = sv.mkLine(2.2, 0.85); cpuLine.material.color.set(sceneDef.rival); cpuLine.visible = false;
function arcTo(a, b, apex, n = 36, secs = 3.2) { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push({ t: t * secs, p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 4 * apex * t * (1 - t), a[2] + (b[2] - a[2]) * t] }); } return pts; }
function cpuFire() {
  const C = G.cpu, duel = G.duel, o = CD.cpuSwing(G.S0, me().mask, C.k, { solve: at => { const key = `${at.x}|${at.y}|${at.z}`; return C.sols[key] || (C.sols[key] = solveAim(flat, CLUBS, at, { toolBall })); }, fly: b => simulate(b, { groundAt: G.S0.groundAt, flightOnly: true }).pts, miss: amateurMiss });
  const from = world.theirGun(them().mask), hitPiece = o.hit.kind === 'piece';
  const to = hitPiece ? world.minePos(o.hit.i === GUN ? 5 : o.hit.i) : [(Math.random() < 0.5 ? -1 : 1) * (18 + Math.random() * 14), Math.random() < 0.5 ? 24 : -4, Math.random() < 0.5 ? 12 : -24];
  C.flight = { pts: arcTo(from, to, 20), t: 0, k: 0, arr: [], hit: o.hit }; cpuLine.material.opacity = 0.85; cpuLine.visible = true;
  world.theyFire && world.theyFire(from); kit.sfx.tone(70, { len: 0.18, vol: 0.12, type: 'sawtooth' });
}
function stepCpu(dt) {
  const C = G.cpu, duel = G.duel; if (!C || duel.winner >= 0) return;
  if (C.flight) {
    const F = C.flight; F.t += dt; while (F.k < F.pts.length && F.pts[F.k].t <= F.t) { const q = F.pts[F.k].p; F.arr.push(q[0], q[1], q[2]); F.k++; } sv.setLine(cpuLine, F.arr);
    if (F.k >= F.pts.length) {
      C.flight = null; C.fade = 1; const out = CD.apply(duel, 1, F.hit);
      if (out.piece < 0 && world.splash) world.splash(F.pts[F.pts.length - 1].p);
      if (out.piece >= 0) { world.show(duel); world.mineHit(out.piece === GUN ? 5 : out.piece); drawMap(); G.promptHtml = ''; if (kit.phase === 'aim') renderPrompt();
        kit.sfx.tone(110, { len: 0.4, vol: 0.3, type: 'sawtooth' }); kit.sfx.noise(0.5, 400, 0.7);
        if (out.win) { if (kit.phase === 'aim') endDuel(); else kit.toast('Your gun is out', 2500); } else kit.toast(out.opened ? 'Your last piece is down: your gun is in the open' : `Your ${SC.mine[out.piece].toLowerCase()} is down`, 2000); }
    }
  } else {
    if (C.fade > 0) { C.fade -= dt; cpuLine.material.opacity = Math.max(0, C.fade) * 0.85; if (C.fade <= 0) cpuLine.visible = false; }
    C.next -= dt; if (C.next <= 0) { C.next = G.pace.next(); cpuFire(); }
  }
}

/* ===================== turns ===================== */
kit.on('start', ({ players, options }) => {
  const skill = OPPONENTS.find(r => r.id === options.skill) || OPPONENTS[1], you = players[0];
  G.turns = players.length === 2;
  // each player shoots at a fort of their own level's size
  G.setups = players.map(p => CD.createSetup(SC.id, { size: p.difficulty.s || 1 }));
  G.S = G.setups[0]; G.laid = G.S.size; G.sols = []; G.picked = false;
  G.duel = G.turns ? CD.createDuel(players.map(p => ({ name: p.name })), { turns: true }) : CD.createDuel([{ name: you.name }, { name: skill.label, cpu: skill.id }]);
  world.layout(G.S); world.show(G.duel);
  G.pace = CD.createPace(); G.lastSwing = null; G.cpu = G.turns ? null : { k: skill.k, next: G.pace.first(), flight: null, fade: 0, sols: {} }; cpuLine.visible = false; sv.resizeLines();
  G.running = true; G.ended = false; drawMap();
  turn(0);
});
kit.on('advance', () => { if (G.ended) return; if (CD.over(G.duel)) { endDuel(); return; } turn(G.turns ? 1 - kit.current : 0); });
function turn(i) {
  if (G.turns) { // the view becomes this player's: the other fort at their own size, their own damage round them
    G.S = G.setups[i]; G.sols = []; G.picked = false; G.promptHtml = '';
    if (G.S.size !== G.laid) { world.layout(G.S); G.laid = G.S.size; }
  }
  const mine = G.duel.sides[i], theirs = G.duel.sides[1 - i];
  kit.turnTo(i, { announce: G.turns, sub: G.turns ? (G.duel.pending >= 0 ? 'one swing to answer: only the gun will do' : `swing ${mine.swings + 1} · ${6 - CD.left(theirs)} of 6 down`) : null });
  world.show(view()); drawMap();
  kit.setShotLabel(`${6 - CD.left(them())} of 6 down`); sv.address(false);
  const mask = them().mask; if (!G.picked || !CD.canAim(mask, G.target)) { G.picked = false; G.target = CD.suggest(SC, mask); }
  pick(G.target);
}
const ENDING_MS = 4200;
function endDuel() {
  if (G.ended) return; G.ended = true; G.running = false; const duel = G.duel, won = duel.winner === cur(); drawMap(); placeTags();
  world.ending && world.ending(won);
  if (G.turns) { // two players: the winner's bonus (no pace bonus in turns), or a draw
    setTimeout(() => kit.finishGame(), window.__endingMs || ENDING_MS);
    if (duel.draw) { kit.sfx.tick(); kit.splash('A DRAW', { big: true, sub: 'Both guns out on the same swing count' }); return; }
    const W = duel.sides[duel.winner], L = duel.sides[1 - duel.winner];
    kit.award(POINTS.win, { to: duel.winner }); kit.stat('win', 1, duel.winner); if (CD.left(W) >= 3) kit.stat('guard', 1, duel.winner); if (W.swings <= 10) kit.stat('quick', 1, duel.winner);
    kit.sfx.fanfare(); kit.splash(`${W.name.toUpperCase()} WINS`, { gold: true, big: true, sub: `${esc(L.name)}'s gun is out in ${W.swings} swings` });
    return;
  }
  if (won) { kit.award(POINTS.win + CD.paceBonus(me().swings)); kit.stat('win'); if (CD.left(me()) >= 3) kit.stat('guard'); if (me().swings <= 10) kit.stat('quick'); kit.sfx.fanfare();
    kit.splash('YOU WIN!', { gold: true, big: true, sub: `Their gun is out in ${me().swings} swings · ${clockText(duel.t)}` }); }
  else { kit.sfx.tone(120, { len: 0.9, vol: 0.25, type: 'sawtooth' }); kit.splash('YOUR GUN IS OUT', { big: true, sub: `They had ${CD.left(them())} of 6 still standing` }); }
  setTimeout(() => kit.finishGame(), window.__endingMs || ENDING_MS);
}

/* ===================== loop ===================== */
let clock = 0, fitW = 0, fitH = 0, last = performance.now(), slowT = 0;
function resize() { const w = stage.clientWidth, h = stage.clientHeight; fitW = w; fitH = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); sv.resizeLines(); drawMap(); }
function fitToScreen() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h || (w === fitW && h === fitH)) return; resize(); }
const refit = () => { fitToScreen(); requestAnimationFrame(fitToScreen); setTimeout(fitToScreen, 250); setTimeout(fitToScreen, 700); };
addEventListener('resize', refit); addEventListener('orientationchange', refit);
if (window.visualViewport) visualViewport.addEventListener('resize', refit);

function stepSim(dt) {
  clock += dt;
  if (G.running && !G.ended && (kit.phase === 'aim' || kit.phase === 'flight')) {
    G.duel.t += dt; stepCpu(dt);
    slowT -= dt; if (slowT <= 0) { slowT = 0.5; drawMap();
      if (SC.rocks && kit.phase === 'aim') { const b = CD.rockOnLine(SC, solveFor(G.target).pts, G.duel.t + 1.5); if (b !== G.blocked) { G.blocked = b; G.promptHtml = ''; } }
      if (kit.phase === 'aim') renderPrompt(); }
  }
  sv.update(dt); world.animate(clock, dt, G.duel ? G.duel.t : clock);
}
function frame(now) { const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; fitToScreen(); stepSim(dt); renderer.render(scene, camera); placeTags(); requestAnimationFrame(frame); }
window.__advance = (sec, n) => { for (let i = 0; i < sec * 30; i++) { stepSim(1 / 30); if (n && i % n === 0) renderer.render(scene, camera); } renderer.render(scene, camera); placeTags(); };
window.__cdu = { G, CD, SC, launch, pick, solveFor, sv, end: () => endDuel() }; window.__kit = kit; window.__world = world;
window.__widePose = world.wide;      // the review tools' wide view (games.mjs, the menu background)

resize(); sv.address(false);
// the start screen shows the scene mid-duel
{ world.layout(G.S); const demo = CD.createDuel([{ name: 'You' }, { name: 'Them' }]); demo.sides[1].mask = CD.FULL & ~(1 << SC.ease[0]) & ~(1 << SC.ease[2]); demo.sides[0].mask = CD.FULL & ~1; world.show(demo); }
kit.showStart();
requestAnimationFrame(t => { last = t; frame(t); });

// a tap on another scene on the start screen: remember it and reload into it
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-opt="scene"]'); if (!b || b.dataset.val === sceneDef.id) return;
  try { localStorage.setItem(SCENE_KEY, JSON.stringify(b.dataset.val)); } catch (err) { /* private mode */ }
  const u = new URL(location.href); u.searchParams.set('scene', b.dataset.val); location.replace(u);
}, true);
