// Trouble Shooters: a co-op triage game with scenes to choose from on the start screen (?scene=<id> picks one, and
// the pick is remembered). Greenkeeper's Nightmare: gophers tunnel green to green toward the championship green.
// Wildfire: fire spreads sector to sector toward a canyon town, and a far bullseye calls in the tanker.
// The Dam: leaks crack bay to bay toward the keystone, and the cement barge's hopper pumps grout into the wall.
// Trouble grows in real time while you are over the ball; you land a ball on a spot to knock it down or clear it.
// One player at this device (Rhys, 13 December 2026: the clock runs in real time, so taking turns in the same room
// makes no sense); co-op with other people will be online, and computer partners are to come. The run ends when
// trouble reaches what the scene protects.
// Rules: trouble-logic.js. A scene's data: trouble/<id>.js; its drawing: scenes/<its file>. HUD, turns: the kit.
// Design record: claude/status-greenkeepers-nightmare.md, claude/status-team-triage-wildfire.md and
// claude/trouble-shooters-picks-2026-12-12.md and claude/status-trouble-shooters-dam.md in the project.

import { simulate } from '../physics.js';
import { createKit } from './kit.js';
import { createShotView } from '../world/shot-view.js';
import { CLUBS } from './shape-it-logic.js';
import { toolBall } from './aim.js';
import * as TL from './trouble-logic.js';
import { worldOf } from './trouble/ground.js';
import * as PD from './play-data.js';
import { createYardTags } from './yard-tags.js';

const { DIFFICULTIES, CHALLENGES, TUNE_V, YD, GOAL, NONE } = TL;
const clockText = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// the scenes: the kit's start screen shows the choice; changing it reloads the page into that scene
const SCENES = [
  { id: 'greenkeeper', label: "Greenkeeper's Nightmare", data: './trouble/greenkeeper.js', draw: './scenes/greenkeeper-course.js', make: 'createGreenkeeperCourse', ballAt: 0.86 },
  { id: 'wildfire', label: 'Wildfire', data: './trouble/wildfire.js', draw: './scenes/wildfire-canyon.js', make: 'createWildfireCanyon', ballAt: 0.88 },
  { id: 'dam', label: 'The Dam', data: './trouble/dam.js', draw: './scenes/dam-canyon.js', make: 'createDamCanyon', ballAt: 0.88 },
];
const SCENE_KEY = 'vibegolf.mg.trouble-shooters.opt.scene';
const stored = (() => { try { return JSON.parse(localStorage.getItem(SCENE_KEY)); } catch (e) { return null; } })();
const sceneDef = SCENES.find(q => q.id === new URLSearchParams(location.search).get('scene')) || SCENES.find(q => q.id === stored) || SCENES[0];
try { localStorage.setItem(SCENE_KEY, JSON.stringify(sceneDef.id)); } catch (e) { /* private mode */ }
const SC = await import(sceneDef.data), W = SC.WORDS, N = SC.SPOTS.length;
// the scene's special target, in its own words (the fire's tanker by default)
const BW = { button: 'Tanker', ready: 'Ready: land on it to call the tanker', called: 'Tanker called', splash: 'TANKER INBOUND!', reloading: 'The tanker is still reloading', back: 'The tanker is ready again', ...(W.beacon || {}) };
const stage = document.getElementById('stage');
const world = (await import(sceneDef.draw))[sceneDef.make](stage, SC);
await world.ready.catch(e => console.warn('Trouble Shooters: a picture did not load', e)); // the place is in before the first frame
const { renderer, scene, camera } = world;
const sv = createShotView(world, { tracerColor: '#fff1c8', stance: { back: 4.5, up: 1.6, ballAt: sceneDef.ballAt, fov: 46 } });

const kit = createKit({
  id: 'trouble-shooters', title: 'Trouble Shooters', accent: '#ffd257', mode: 'manual', idealShot: true, clubs: CLUBS, maxPlayers: 1,
  tune: TUNE_V, logic: new URL('./trouble-logic.js', import.meta.url),
  blurb: SC.BLURB,
  options: [{ id: 'scene', label: 'Scene', def: sceneDef.id, choices: SCENES.map(q => ({ id: q.id, label: q.label })) }],
  rules: [...W.rules, 'The clock only runs while you are over the ball or it is in the air.'],
  difficulties: DIFFICULTIES, challenges: CHALLENGES.filter(q => q.id !== 'far' || SC.SPOTS.some(g => Math.hypot(g.x, g.d) / YD >= 200)),   // the dam's farthest bay is 198 yd
  summary: p => `Wave ${G.st ? G.st.wave : 0} · ${(G.count[p.idx] || 0)} cleared`,
});

/* ===================== state ===================== */
const G = { st: null, running: false, ended: false, aim: -1, shot: null, sol: null, solKey: '', players: [], count: [], cuts: [], hearts: [], scale: 1, mapT: 0 };
const fsim = b => simulate(b, { groundAt: SC.groundAt, flightOnly: true });
const flat = b => { const p = simulate(b, { groundAt: () => 0, flightOnly: true }).pts, q = p[p.length - 1].p; return Math.hypot(q[0], q[2]) / YD; };
const spot = i => (i === N ? { ...SC.BEACON, beacon: true, i: N } : SC.SPOTS[i]);
// yardage tags over every spot with trouble on it (or a trail heading for it), and the beacon while it's ready (Rhys,
// 18 December 2026: with a real swing nothing is picked for you, so the yardages are in the view). PLAYS: each spot's
// plays-like yards to its middle, solved one at a time in the background; the picked one shows the prompt's own number.
const PLAYS = [];
(function solvePlays() {
  let i = 0;
  const step = () => { if (i > N || (i === N && !SC.BEACON)) return; const g = spot(i); PLAYS[i] = Math.round(flat(TL.solveLanding(fsim, CLUBS, { x: g.x, d: g.d }, { toolBall }).ball) / 5) * 5; i++; setTimeout(step, 40); };
  setTimeout(step, 300);
})();
// where to land for spot i: on its trouble's heart when it has one, else its middle
function aimPoint(i) {
  const g = spot(i), s = i < N && G.st ? G.st.spots[i] : null;
  return s && s.stage ? worldOf(g, s.hu, s.hv) : { x: g.x, d: g.d };
}
function solveNow(s = null) { // s: the simulated-shot tool's settings
  const at = aimPoint(G.aim), o = { toolBall, ...(s ? { club: s.clubAuto ? null : s.club, traj: s.traj, axis: s.axis } : {}) };
  const key = `${G.aim}|${at.x.toFixed(1)}|${at.d.toFixed(1)}|${o.club ?? 'a'}|${o.traj || ''}|${o.axis || 0}`;
  if (key !== G.solKey) { G.sol = TL.solveLanding(fsim, CLUBS, at, o); G.sol.plays = Math.round(flat(G.sol.ball) / 5) * 5; G.solKey = key; }
  return G.sol;
}
// G.picked: the player picked this spot (Rhys, 18 December 2026: the game shouldn't pick one for you, since with a real
// swing you're looking at the ball, not the screen; a landing anywhere counts). Unpicked, G.aim is the game's own choice
// (the most urgent), which only steers the simulated shot in test mode and the play data, and nothing is marked.
function pickTarget(i, { quiet = false, auto = false, keep = false } = {}) {
  if (i < 0 || i > N || (i === N && !SC.BEACON)) return;
  if (!auto && !keep && G.picked && i === G.aim) { G.picked = false; pickTarget(defaultTarget(false), { quiet: true, auto: true }); if (!quiet) kit.sfx.tick(); return; }   // tap it again: unpicked
  G.aim = i; G.picked = !auto; G.promptHtml = ''; world.setAim(G.picked ? i : null, G.scale);
  const at = aimPoint(i); kit.aimAt(at.x, -at.d);   // the simulated shot's line (test mode only) goes to it either way
  // aimAt sets the club and swing for flat ground; the valley is well below the tee, so take the solver's instead
  const sol = solveNow(kit.tool.settings);
  if (!kit.tool.autoAim) kit.tool.setShot({ club: sol.club, pct: sol.k * 100 });
  refreshAim(); if (!quiet) kit.sfx.tick();
}
function refreshAim() { const sol = solveNow(); kit.setClub(sol.club, true); renderPrompt(); kit.refreshAim(); }
// what to aim at when the choice is the game's: the most urgent trouble (keeping your own pick while it still matters)
function defaultTarget(keep = true) {
  const st = G.st; if (!st) return 0;
  if (keep && G.picked && G.aim >= 0 && G.aim < N && TL.urgency(SC, st, G.aim) > 0) return G.aim;
  const u = TL.mostUrgent(SC, st); return u >= 0 ? u : G.aim >= 0 ? G.aim : (SC.GOAL.spot >= 0 ? SC.GOAL.spot : 0);
}
const STAGE = ['', 'small', 'growing', 'big'];
function statusOf(i) {
  const st = G.st;
  if (i === N) return st.beacon.ready ? BW.ready : `Reloading · ${clockText(st.beacon.t)}`;
  const s = st.spots[i];
  if (s.stage) { const to = s.to === GOAL ? W.goal : s.to >= 0 ? SC.SPOTS[s.to].name : null; return `${W.thing[0].toUpperCase() + W.thing.slice(1)} · ${STAGE[s.stage]}${to ? ` · <span class="${s.to === GOAL ? 'ts-warn' : ''}">${W.heading} ${esc(to)}</span>` : ''}`; }
  const from = st.spots.findIndex(q => q.stage === 3 && (q.to === i || (q.to === GOAL && SC.GOAL.spot === i)));
  if (from >= 0) return `<span class="ts-warn">A ${W.thing} is heading here: land on it to cut it off</span>`;
  return SC.GOAL.spot === i ? 'What you are protecting' : 'Quiet';
}
function renderPrompt() {
  if (G.aim < 0 || !G.st) return;
  const g = spot(G.aim), c = CLUBS[G.sol.club];
  const calm = !G.st.spots.some(s => s.stage) && G.st.calm != null ? ` · next wave in ${Math.ceil(G.st.calm)} s` : '';
  const out = G.st.spots.filter(s => s.stage).length;
  const html = !G.picked ? `<span class="kick">${esc(SC.NAME)} · wave ${G.st.wave}${calm}</span><span class="big">${out ? `Any ${esc(W.thing)}` : 'All clear'}</span>
    <span class="sub">${out ? `${out} out there · land on its heart to clear it` : 'Each sign says what that spot plays'}</span>
    <span class="ts-pick"><button data-step="-1" aria-label="Pick a spot">‹</button><button data-step="1" aria-label="Pick a spot">›</button>${SC.BEACON ? `<button data-beacon="1">${BW.button}</button>` : ''}<span class="hint">or tap one to pick it</span></span>`
  : `<span class="kick">${esc(SC.NAME)} · wave ${G.st.wave}${calm}</span><span class="big">${esc(g.name)} <small>plays ${G.sol.plays} yd</small></span>
    <span class="sub">${statusOf(G.aim)} · try <b>${c.id}</b>${G.sol.k < 0.97 ? ` <small>${Math.round(G.sol.k * 100)}%</small>` : ''}</span>
    <span class="ts-pick"><button data-step="-1" aria-label="Previous">‹</button><button data-step="1" aria-label="Next">›</button>${SC.BEACON ? `<button data-beacon="1">${BW.button}</button>` : ''}<span class="hint">or tap a ${W.spot}</span></span>`;
  if (html === G.promptHtml) return;          // only touch the prompt when it changes, so its buttons stay tappable
  G.promptHtml = html; kit.setPrompt(html);
  kit.els.prompt.querySelectorAll('[data-step]').forEach(b => b.onclick = () => step(+b.dataset.step));
  const bb = kit.els.prompt.querySelector('[data-beacon]'); if (bb) bb.onclick = () => { if (kit.phase === 'aim') pickTarget(N); };
}
// ‹ › walk the spots that matter (those with trouble, or with a trail heading for them), left to right; all of them when it is calm
function step(dir) {
  if (kit.phase !== 'aim') return;
  let L = SC.SPOTS.filter(g => TL.urgency(SC, G.st, g.i) > 0); if (!L.length) L = SC.SPOTS.slice();
  L.sort((a, b) => a.x / a.d - b.x / b.d);
  const k = G.picked ? L.findIndex(g => g.i === G.aim) : -1; pickTarget(L[((k < 0 ? (dir > 0 ? -1 : 0) : k) + dir + L.length) % L.length].i);
}
// tap a spot in the scene
let down = null;
renderer.domElement.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 || kit.phase !== 'aim') return;
  const r = renderer.domElement.getBoundingClientRect();
  const i = world.pick(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  if (i >= 0) pickTarget(i);
});

/* ===================== the map (top right, as in every mode) ===================== */
const mapWrap = document.createElement('div'); mapWrap.className = 'ts-map vg-map glass';
const mapCv = document.createElement('canvas'); mapWrap.appendChild(mapCv); document.body.appendChild(mapWrap);
const MAPB = { x0: -84, x1: 84, d0: -12, d1: 246 };
const mapXY = (x, d, w, h) => { const k = Math.min(w / (MAPB.x1 - MAPB.x0), h / (MAPB.d1 - MAPB.d0)); return [w / 2 + x * k, h - (d - MAPB.d0) * k - (h - (MAPB.d1 - MAPB.d0) * k) / 2, k]; };
const STAGE_COL = ['#cfe6b0', '#ffd257', '#ff9a3a', '#e8402c'];
function drawMap() {
  const dpr = Math.min(2, devicePixelRatio || 1), w = mapCv.clientWidth, h = mapCv.clientHeight; if (!w || !h) return;
  if (mapCv.width !== Math.round(w * dpr)) { mapCv.width = Math.round(w * dpr); mapCv.height = Math.round(h * dpr); }
  const g = mapCv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  const st = G.st, P = q => mapXY(q.x, q.d, w, h);
  g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,0.28)';
  for (const [a, b] of SC.LINKS) { const A = P(SC.SPOTS[a]), B = P(SC.SPOTS[b]); g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke(); }
  if (SC.GOAL.spot < 0) { const T = P(SC.GOAL); for (const i of SC.GOAL.from) { const A = P(SC.SPOTS[i]); g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(T[0], T[1]); g.stroke(); } g.fillStyle = '#f4efe2'; g.fillRect(T[0] - 5, T[1] - 4, 10, 8); g.strokeStyle = '#fff'; g.strokeRect(T[0] - 5, T[1] - 4, 10, 8); }
  if (st) st.spots.forEach((s, i) => { // trails: the way trouble is creeping
    if (s.stage !== 3 || s.to === NONE) return; const A = P(SC.SPOTS[i]), B = P(s.to === GOAL ? SC.GOAL : SC.SPOTS[s.to]), f = TL.trailFrac(st, i);
    g.strokeStyle = s.to === GOAL ? '#ff4a3a' : '#ffb44a'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f); g.stroke();
  });
  for (const q of SC.SPOTS) {
    const [x, y, k] = P(q), s = st ? st.spots[q.i].stage : 0, r = Math.max(3.2, Math.min(q.rx, q.rd * 1.6) * k * 1.25);   // the dam's bays are wide and touch: keep their dots apart
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = SC.GOAL.spot === q.i && !s ? '#ffffff' : STAGE_COL[s]; g.fill();
    if (SC.GOAL.spot === q.i) { g.lineWidth = 1.6; g.strokeStyle = '#ffd257'; g.stroke(); }
    if (G.picked && q.i === G.aim) { g.lineWidth = 1.6; g.strokeStyle = '#fff'; g.beginPath(); g.arc(x, y, r + 2.4, 0, 7); g.stroke(); }
  }
  if (SC.BEACON) { const [x, y] = P(SC.BEACON), on = !st || st.beacon.ready; g.fillStyle = on ? '#e8402c' : '#77706a'; g.beginPath(); g.arc(x, y, 4.4, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill(); g.fillStyle = on ? '#e8402c' : '#77706a'; g.beginPath(); g.arc(x, y, 1, 0, 7); g.fill(); if (G.aim === N) { g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, 6.8, 0, 7); g.stroke(); } }
  { const [x, y] = mapXY(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(x - 4, y - 1.5, 8, 3); }
}
mapWrap.addEventListener('click', e => {
  if (kit.phase !== 'aim') return;
  const r = mapCv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top; let best = -1, bd = 16;
  for (let i = 0; i <= N; i++) { if (i === N && !SC.BEACON) continue; const q = spot(i), [x, y] = mapXY(q.x, q.d, r.width, r.height), dd = Math.hypot(x - mx, y - my); if (dd < bd) { bd = dd; best = i; } }
  if (best >= 0) pickTarget(best);
});

/* ===================== shots ===================== */
kit.aimLine({ world, view: sv, sim: b => simulate(b, { groundAt: SC.groundAt }), ideal: s => solveNow(s).ball, seedPct: s => solveNow(s).k * 100 });
kit.on('hit', s => launch(s.ball, 'Sim'));
kit.on('ideal', s => launch(s.ball, 'Ideal'));
kit.on('club', i => { sv.address(CLUBS[i].tee); });
kit.live(shot => launch(shot, 'R10'));

function launch(ball, src) {
  kit.phase = 'flight'; world.setAim(null);
  const r = simulate(ball, { groundAt: SC.groundAt }), st = G.st;
  const direct = TL.findDirect(SC, st, r.pts), pts = TL.cutAt(r.pts, direct);
  const aim = G.aim, tgt = spot(aim);
  G.shot = { r, pts, direct, ball, src, aim: tgt, stage: aim < N ? st.spots[aim].stage : 0, heading: aim < N && st.spots[aim].to !== NONE ? (st.spots[aim].to === GOAL ? 'goal' : SC.SPOTS[st.spots[aim].to].name) : null, wave: st.wave };
  // will it land on trouble (or on the spot a trail is heading for)? Then the ball turns into the fix as it comes in
  { const q = pts[pts.length - 1].p, i = direct ? direct.i : TL.spotAt(SC, q[0], -q[2], G.scale); G.shot.fix = world.fix && i >= 0 && (st.spots[i].stage > 0 || st.spots.some(s => s.stage === 3 && s.to === i)) ? i : -1; G.shot.end = new THREE.Vector3(q[0], q[1], q[2]); }
  const fl = sv.fly({ ...r, pts }); G.shot.fl = fl;
  fl.onDone = () => { if (G.shot && G.shot.fix >= 0) { sv.ball.visible = false; world.fix.land(G.shot.end.x, G.shot.end.z, G.shot.fix); kit.sfx.noise(0.22, 1400, 0.35); } setTimeout(finishShot, 450); };
  kit.sfx.tone(180, { len: 0.06, vol: 0.2, type: 'triangle' }); kit.sfx.noise(0.06, 3200, 0.4);
}

function finishShot() {
  const S = G.shot, st = G.st, p = kit.player, pi = kit.current, q = S.pts[S.pts.length - 1].p, land = { x: q[0], z: q[2] };
  const res = TL.land(SC, st, land.x, -land.z, { scale: G.scale, direct: S.direct ? S.direct.i : -1 });
  world.sync(st, clock);
  const g = res.i >= 0 ? SC.SPOTS[res.i] : null, did = ['clear', 'knock', 'cutoff', 'beacon'].includes(res.kind);
  let pts = 0, what = 'Missed', word = '';
  if (did) pts = kit.award(res.points);
  if (res.kind === 'clear') {
    G.count[pi] = (G.count[pi] || 0) + 1; kit.statMax('cleared', G.count[pi]);
    if (res.heart) { G.hearts[pi] = (G.hearts[pi] || 0) + 1; kit.statMax('hearts', G.hearts[pi]); }
    if (Math.hypot(g.x, g.d) / YD >= 200) kit.statMax('far', 1);
    word = res.direct ? W.direct : res.heart ? W.heart : W.clear; what = `${g.name}: ${W.thing} gone`;
    world.ring(land.x, land.z, 0x8dff9a); if (res.heart) kit.sfx.perfect(); else { kit.sfx.tone(760, { len: 0.16, vol: 0.18, type: 'square' }); kit.sfx.noise(0.1, 2400, 0.3); }
    kit.splash(word, { gold: res.heart, sub: `${g.name} · +${pts}${res.n ? ` · ${res.n} more rattled` : ''}` });
  } else if (res.kind === 'knock') {
    what = `${g.name}: ${W.knock.toLowerCase()}`; world.ring(land.x, land.z, 0xffd257); kit.sfx.tone(520, { len: 0.14, vol: 0.18, type: 'square' });
    kit.splash(W.knock.toUpperCase(), { sub: `${g.name} · land nearer its heart to finish it · +${pts}` });
  } else if (res.kind === 'cutoff') {
    G.cuts[pi] = (G.cuts[pi] || 0) + res.n; kit.statMax('cuts', G.cuts[pi]);
    what = `${g.name}: cut off`; world.ring(land.x, land.z, 0x8dc8ff); kit.sfx.perfect(); kit.splash(W.cutoff, { gold: true, sub: `${g.name} · +${pts}` });
  } else if (res.kind === 'beacon') {
    what = `${BW.called}: ${res.n} out`; world.ring(land.x, land.z, 0xff6a5a); world.airDrop(); kit.sfx.fanfare();
    kit.splash(BW.splash, { gold: true, big: true, sub: `${res.n} ${res.n === 1 ? W.thing : W.things} out · +${pts}` });
  } else if (res.kind === 'reload') {
    what = BW.reloading; kit.sfx.miss(); kit.splash('RELOADING', { sub: `Ready again in ${clockText(res.left)}` });
  } else {
    if (res.kind === 'quiet') what = `${g.name}: nothing there`;
    // how near the aimed spot's edge it landed
    const t = S.aim, dx = land.x - t.x, dd = -land.z - t.d, off = Math.max(0, Math.hypot(dx, dd) - Math.min(t.rx, t.rd) * G.scale) / YD;
    if (off < 6 && res.kind === 'miss') kit.soClose(Math.max(0.1, off), t.name.toLowerCase()); else kit.sfx.miss();
    world.ring(land.x, land.z, 0xffffff);
  }
  kit.endShot(did);
  { const pd = PD.trouble({ target: S.aim, res, land, scene: SC.ID, stage: S.stage, wave: S.wave, names: SC.SPOTS.map(s => s.name), scale: G.scale, heading: S.heading }); kit.record({ ...pd.ask, clubSuggested: G.sol ? CLUBS[G.sol.club].id : undefined }, pd.outcome); }
  kit.showResult(`
    <div class="top"><span class="lbl">${esc(p.name)} · ${S.src}</span><span class="pts ${pts ? '' : 'zero'}">${pts ? '+' + pts : '0'}</span></div>
    <div class="items"><span><b>${esc(what)}</b></span><span>Wave ${st.wave} · ${st.cleared} cleared</span></div>`);
  G.shot = null;
  setTimeout(() => { if (G.ended) return; if (st.over) endGame(); else kit.next(); }, 1500);
}

const ENDING_MS = 5200;      // how long the ending plays before the end screen

/* ===================== turns ===================== */
kit.on('start', ({ players }) => {
  G.players = players; players.forEach((p, k) => { p.idx = k; });
  G.st = TL.createGame(SC, { players: players.length }); G.running = true; G.ended = false; G.count = []; G.cuts = []; G.hearts = []; G.aim = -1; G.solKey = '';
  world.sync(G.st, clock);
  turn(0);
});
kit.on('advance', ({ index }) => { if (G.ended) return; if (G.st.over) { endGame(); return; } turn((index + 1) % G.players.length); });
function endGame() {
  if (G.ended) return; G.ended = true; G.running = false; world.setAim(null);
  // a few seconds of what was lost (the town alight, the dam going, the Island dug up), then the end screen
  kit.aimAt(SC.GOAL.x, -SC.GOAL.d); world.setAim(null); world.ending();
  kit.sfx.tone(140, { len: 0.9, vol: 0.25, type: 'sawtooth' }); kit.sfx.boom(); kit.sfx.noise(3.2, 320, 0.3, 0.4);
  kit.splash(W.over, { big: true, sub: `${W.overSub} · wave ${G.st.wave}, ${G.st.cleared} cleared` });
  setTimeout(() => kit.finishGame(), window.__endingMs || ENDING_MS);   // (the review tools render slowly and ask for longer)
}
function turn(i) {
  const p = G.players[i]; G.scale = p.difficulty.s || 1;
  kit.turnTo(i, { sub: G.players.length > 1 ? `Wave ${G.st.wave || 1} · ${p.difficulty.label}` : null });
  kit.setShotLabel(waveLabel()); sv.address(false);
  { const t = defaultTarget(); if (G.picked && t === G.aim && G.aim < N) pickTarget(t, { quiet: true, auto: false, keep: true }); else { G.picked = false; pickTarget(t, { quiet: true, auto: true }); } }
}
const waveLabel = () => (G.st.wave ? `Wave ${G.st.wave}` : 'Get ready');

/* ===================== loop ===================== */
let clock = 0, fitW = 0, fitH = 0, last = performance.now();
function resize() { const w = stage.clientWidth, h = stage.clientHeight; fitW = w; fitH = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); sv.resizeLines(); }
function fitToScreen() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h || (w === fitW && h === fitH)) return; resize(); }
const refit = () => { fitToScreen(); requestAnimationFrame(fitToScreen); setTimeout(fitToScreen, 250); setTimeout(fitToScreen, 700); };
addEventListener('resize', refit); addEventListener('orientationchange', refit);
if (window.visualViewport) visualViewport.addEventListener('resize', refit);

function onEvents(ev) {
  const st = G.st; let retarget = false;
  for (const e of ev) {
    if (e.type === 'wave') { kit.setShotLabel(waveLabel()); G.players.forEach((_, k) => kit.statMax('wave', st.wave, k)); kit.splash(`WAVE ${e.n}`, { sub: `${TL.waveSize(e.n, st.players)} ${W.things}` }); kit.sfx.tone(330, { len: 0.3, vol: 0.2, type: 'triangle' }); retarget = true; }
    else if (e.type === 'calm') { kit.toast(`All clear. Next wave in ${TL.CALM_S} s`, 2200); }
    else if (e.type === 'spread') { kit.toast(`${W.spawn} ${esc(SC.SPOTS[e.to].name)}`, 1800); kit.sfx.tone(240, { len: 0.2, vol: 0.16, type: 'sawtooth' }); }
    else if (e.type === 'trail' && e.to === GOAL) { kit.splash(W.alarm, { big: true, sub: `${W.alarmSub} from ${SC.SPOTS[e.from].name}` }); kit.sfx.tone(520, { len: 0.5, vol: 0.25, type: 'sawtooth' }); retarget = true; }
    else if (e.type === 'beacon') { kit.toast(BW.back, 2000); }
    else if (e.type === 'over') { if (kit.phase === 'aim') endGame(); }
  }
  // move the aim for you only when what you were aiming at no longer matters
  if (kit.phase === 'aim' && !G.ended && G.aim < N && (retarget || TL.urgency(SC, st, G.aim) === 0)) { const t = defaultTarget(!retarget || TL.urgency(SC, st, G.aim) >= 100); if (t !== G.aim && TL.urgency(SC, st, t) > 0) { G.picked = false; pickTarget(t, { quiet: true, auto: true }); } else if (!G.picked) { G.promptHtml = ''; renderPrompt(); } }
}
const tags = createYardTags(camera, stage);
function placeTags() {
  if (!G.running || G.ended || kit.phase !== 'aim' || !G.st) { tags.set([]); return; }
  const list = [], tag = (i, g) => { const on = G.picked && G.aim === i, yd = on && G.sol ? G.sol.plays : PLAYS[i]; if (yd != null) list.push({ p: [g.x, SC.groundAt(g.x, -g.d) + 4, -g.d], text: `${yd}`, on }); };
  for (let i = 0; i < N; i++) if (G.st.spots[i].stage || G.st.spots.some(q => q.stage === 3 && q.to === i) || (G.picked && G.aim === i)) tag(i, SC.SPOTS[i]);
  if (SC.BEACON && (G.st.beacon.ready || (G.picked && G.aim === N))) tag(N, SC.BEACON);
  tags.set(list);
}
function stepSim(dt) {
  clock += dt;
  if (G.running && !G.ended && (kit.phase === 'aim' || kit.phase === 'flight')) {
    const ev = TL.step(SC, G.st, dt); world.sync(G.st, clock);
    if (ev.length) onEvents(ev);
    G.mapT -= dt; if (G.mapT <= 0) { G.mapT = 0.25; drawMap(); if (kit.phase === 'aim' && !G.ended) renderPrompt(); }
  }
  sv.update(dt);
  // the last stretch of a shot that is going to land on trouble: the scene's fix in place of the ball
  if (G.shot && G.shot.fix >= 0 && G.shot.fl && !G.shot.fl.done) { const left = sv.ball.position.distanceTo(G.shot.end), from = Math.min(45, Math.max(18, G.shot.end.length() * 0.3)); if (left < from) { sv.ball.visible = false; world.fix.ball(sv.ball.position, 1 - left / from); } }
  world.animate(clock, dt); placeTags();
}
function frame(now) { const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; fitToScreen(); stepSim(dt); renderer.render(scene, camera); requestAnimationFrame(frame); }
window.__advance = (sec, n) => { for (let i = 0; i < sec * 30; i++) { stepSim(1 / 30); if (n && i % n === 0) renderer.render(scene, camera); } renderer.render(scene, camera); };
window.__ts = { G, SC, TL, pickTarget, solveNow, launch, sv, end: () => endGame() }; window.__kit = kit; window.__world = world;
// the review tools' wide view (games.mjs, the menu background): the scene is a picture from the tee, so it is the tee's view
Object.defineProperty(window, '__widePose', { get: () => { const p = camera.position, d = camera.getWorldDirection(new THREE.Vector3()); return { pos: p.toArray(), look: p.clone().addScaledVector(d, 100).toArray() }; } });

resize();
sv.address(false);
// the start screen shows the scene with some trouble in it
{ const demo = TL.createGame(SC, {}); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; for (let t = 0; t < 120; t += 0.5) TL.step(SC, demo, 0.5, rnd); if (demo.over) { demo.over = false; } world.sync(demo, 0); G.st = demo; drawMap(); G.st = null; }
kit.showStart();
requestAnimationFrame(t => { last = t; frame(t); });

// a tap on another scene on the start screen: remember it and reload into it
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-opt="scene"]'); if (!b || b.dataset.val === sceneDef.id) return;
  try { localStorage.setItem(SCENE_KEY, JSON.stringify(b.dataset.val)); } catch (err) { /* private mode */ }
  const u = new URL(location.href); u.searchParams.set('scene', b.dataset.val); location.replace(u);
}, true);
