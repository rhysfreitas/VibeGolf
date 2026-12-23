// Shooting Gallery: a booth round the tee and a scene full of targets with glowing dots (claude/brief-shooting-gallery.md).
// It has scenes to choose from on the start screen (the Backwoods camp, the Old West town; ?scene=<id> picks one,
// and the pick is remembered): a scene's data is gallery/<id>.js; scenes/gallery-scene.js draws them all. Solo: 20 swings, every target pays once and a dot doubles it. Two to four
// players in the same room take turns from the one mat, 8 swings each, and race for targets: a hit claims one, the
// other player's hit steals it, and a hit on the dot takes it and locks it for good. The online race comes later.
// Rules: gallery-logic.js. Shared drawing: scenes/gallery-scene.js. HUD, turns: the kit.

import { simulate } from '../physics.js';
import { createKit } from './kit.js';
import { createShotView } from '../world/shot-view.js';
import { CLUBS } from './shape-it-logic.js';
import { toolBall } from './aim.js';
import * as GL from './gallery-logic.js';
import { createGalleryAudio } from './gallery-audio.js';
import * as PD from './play-data.js';
import { createGalleryScene } from './scenes/gallery-scene.js';

const { DIFFICULTIES, CHALLENGES, SOLO_SECONDS, ROOM_SECONDS, TUNE_V, YD } = GL;
const clockText = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
if (document.fonts) await Promise.race([document.fonts.load('40px "Rye"'), new Promise(r => setTimeout(r, 1500))]).catch(() => {});

// the scenes: the kit's start screen shows the choice; changing it reloads the page into that scene
const SCENES = [
  { id: 'backwoods', label: 'Backwoods camp', data: './gallery/backwoods.js', sheet: './gallery/sheet-backwoods.js' },
  { id: 'oldwest', label: 'Old West town', data: './gallery/oldwest.js', sheet: './gallery/sheet-oldwest.js' },
  { id: 'carnival', label: 'Mechanical carnival', data: './gallery/carnival.js', sheet: './gallery/sheet-carnival.js' },
];
const SCENE_KEY = 'vibegolf.mg.shooting-gallery.opt.scene';
const stored = (() => { try { return JSON.parse(localStorage.getItem(SCENE_KEY)); } catch (e) { return null; } })();
const sceneDef = SCENES.find(q => q.id === new URLSearchParams(location.search).get('scene')) || SCENES.find(q => q.id === stored) || SCENES[0];
try { localStorage.setItem(SCENE_KEY, JSON.stringify(sceneDef.id)); } catch (e) { /* private mode */ }
const [SC, { SHEET }] = await Promise.all([import(sceneDef.data), import(sceneDef.sheet)]);
const stage = document.getElementById('stage');
const world = createGalleryScene(stage, SC, SHEET);
const { renderer, scene, camera } = world;
const physGround = GL.groundFor(SC);
const sv = createShotView(world, { tracerColor: '#fff1c8', stance: { back: 4.5, up: 1.6, ballAt: 0.95, fov: 46, screenHorizon: 0.64 } });   // on a projector, level 64% of the way down: the targets reach 24 degrees up and 11 down
const PLAYER_COL = ['#e0503a', '#3a86e0', '#e0b83a', '#3ac07a'];

const kit = createKit({
  id: 'shooting-gallery', title: 'Shooting Gallery', accent: '#7dff8a', mode: 'manual', idealShot: true, clubs: CLUBS, multiplier: false,
  tune: TUNE_V, logic: new URL('./gallery-logic.js', import.meta.url),
  blurb: SC.BLURB || 'A backwoods camp full of targets. Hit anything in the air to set off its gag; hit the glowing dot for the big points.',
  options: [{ id: 'scene', label: 'Scene', def: sceneDef.id, choices: SCENES.map(q => ({ id: q.id, label: q.label })) }],
  rules: [
    `Solo: <b>${clockText(SOLO_SECONDS)}</b> on the clock. A target you hit drops and is done, so they thin out as you go; a hit on its glowing dot pays <b>double</b>.`,
    `Two to four players take turns, a swing each, with <b>${clockText(ROOM_SECONDS)}</b> apiece that runs only on your turn: a hit claims a target, a rival's hit steals it back, and a hit on the dot <b>locks</b> it for good. You can't hit your own again. You score the targets you hold at the end.`,
    `The little sign on each target is what it <b>plays like</b>, in yards of flat carry. Tap a target to aim at it. Far and high targets pay more. ${SC.STOPS || 'Rock and the cabin stop the ball.'}`,
    'Some targets set off a surprise, and one has no dot at all.',
  ],
  difficulties: DIFFICULTIES, challenges: CHALLENGES,
  summary: p => (G.mode === 'room' ? `${heldBy(p.idx)} targets held` : `${(G.hits[p.idx] || new Set()).size} targets hit`),
});
const audio = createGalleryAudio(() => kit.sfx.on, SC.ID);   // the scene's own sounds

/* ===================== state ===================== */
const G = { mode: 'solo', swings: 0, lay: null, aimI: 0, paid: [], race: null, hits: [], sets: [], found: [], shot: null, sol: null, solKey: '', players: [] };
let clock = 0;
const fsim = b => simulate(b, { groundAt: physGround, flightOnly: true });
const heldBy = p => (G.race ? G.race.owner.filter(o => o === p).length : 0);
const T = () => G.lay.targets[G.aimI];
// what player p can no longer hit: solo, the targets they've hit; in a race, their own and any that are locked
const spentFor = p => SC.TARGETS.map(t => (G.mode === 'solo' ? !!(G.paid[p] || [])[t.i] : !!G.race && (G.race.owner[t.i] === p || G.race.locked[t.i])));
const open = t => !t.hidden && !t.away && !(G.lay.spent && G.lay.spent[t.i]);
// the yardage signs: what each target plays like (a table of straight flights, built once)
const plays = GL.makePlays((c, k) => simulate(toolBall(CLUBS[c], k, 0, {}), { groundAt: () => -12, flightOnly: true }).pts, CLUBS.length);
const signOf = (x, y, z) => { const v = plays(Math.hypot(x, z), y); return v == null ? null : Math.round(v / 5) * 5; };
function signs() { for (const t of G.lay.targets) { if (t.hidden) continue; const c = t.at ? t.at(clock - G.lay.step) : t; world.setYards(t.i, c.away ? null : signOf(c.x, c.y, c.z)); } }

function solveNow(s = null) { // s: the simulated-shot tool's settings
  const t = T(), o = { toolBall, ...(s ? { club: s.clubAuto ? null : s.club, traj: s.traj, axis: s.axis } : {}) };
  const key = `${G.lay.s}|${G.lay.step}|${t.i}|${o.club ?? 'a'}|${o.traj || ''}|${o.axis || 0}`;
  if (key !== G.solKey) { G.sol = GL.solveClear(fsim, CLUBS, t, G.lay, SC, o); G.solKey = key; }
  return G.sol;
}
// a target worth aiming at: the next one not yet yours, nearest the middle of the view (never the hidden one)
function defaultTarget(p) {
  const L = G.lay.targets.filter(open);
  const mine = t => (G.mode === 'solo' ? (G.paid[p] || [])[t.i] : G.race.owner[t.i] === p || G.race.locked[t.i]);
  const free = L.filter(t => !mine(t));
  if (!L.length) return G.aimI;
  return (free.length ? free : L).sort((a, b) => Math.abs(a.x / a.d) + a.d / 400 - (Math.abs(b.x / b.d) + b.d / 400))[0].i;
}
// G.picked: the player picked a target (Rhys, 18 December 2026: the game shouldn't pick one for you, since with a real
// swing you're looking at the ball, not the screen; any target counts). Unpicked, G.aimI is the game's own choice, which
// only steers the simulated shot in test mode and the play data, and nothing is marked.
function pickTarget(i, { quiet = false, auto = false } = {}) {
  if (i < 0 || !G.lay.targets[i] || G.lay.targets[i].hidden || (G.lay.spent && G.lay.spent[i] && !quiet)) return;
  if (!auto && G.picked && i === G.aimI) { pickTarget(defaultTarget(kit.current), { quiet: true, auto: true }); if (!quiet) kit.sfx.tick(); return; }   // tap it again: unpicked
  G.aimI = i; G.picked = !auto; world.setAim(G.picked ? i : null);
  const t = T(); kit.aimAt(t.x, t.z);   // the simulated shot's line (test mode only) goes to it either way
  // aimAt sets the club and swing length to land at a spot; a plate is hit in the air, so take the solver's instead
  // (solved for any club, not the one left in the tool: that kept the first target's club for every later pick)
  const sol = solveNow(); kit.setClub(sol.club, true);
  if (!kit.tool.autoAim) kit.tool.setShot({ club: sol.club, pct: sol.k * 100 });
  refreshAim(); if (!quiet) kit.sfx.tick();
}
function refreshAim() {
  const sol = solveNow(); kit.setClub(sol.club, true);
  renderPrompt(); kit.refreshAim();
}
function holder(t) {
  if (G.mode === 'solo') { const v = (G.paid[kit.current] || [])[t.i]; return v ? `<span class="sg-held">${v > t.points ? 'Dot ✓' : 'Hit ✓'}</span>` : ''; }
  const o = G.race.owner[t.i]; if (o < 0) return '';
  return `<span class="sg-held" style="background:${PLAYER_COL[o]}">${G.race.locked[t.i] ? '🔒 ' : ''}${esc(G.players[o].name)}</span>`;
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function renderPrompt() {
  if (!G.picked) {
    kit.setPrompt(`<span class="kick">${esc(SC.NAME || 'The gallery')}</span><span class="big">Any target</span>
    <span class="sub">The sign under each says what it plays · the dot pays double</span>
    <span class="sg-pick"><button data-step="-1" aria-label="Pick a target">‹</button><button data-step="1" aria-label="Pick a target">›</button><span class="hint">or tap one to pick it</span></span>`);
    kit.els.prompt.querySelectorAll('[data-step]').forEach(b => b.onclick = () => step(+b.dataset.step)); return;
  }
  const t = T(), c = CLUBS[G.sol.club], yd = signOf(t.x, t.y, t.z) ?? Math.round(Math.hypot(t.x, t.z) / YD);   // what it plays like, as on its sign
  kit.setPrompt(`<span class="kick">${esc(SC.SETS[t.set])}</span><span class="big">${esc(t.name)} <small>${yd} yd</small></span>
    <span class="sub">${t.points} · dot ${t.points * 2} · try <b>${c.id}</b>${G.sol.k < 0.97 ? ` <small>${Math.round(G.sol.k * 100)}%</small>` : ''}${holder(t)}</span>
    <span class="sg-pick"><button data-step="-1" aria-label="Previous target">‹</button><button data-step="1" aria-label="Next target">›</button><span class="hint">or tap a target</span></span>`);
  kit.els.prompt.querySelectorAll('[data-step]').forEach(b => b.onclick = () => step(+b.dataset.step));
}
// ‹ › walk the targets left to right across the view
function step(dir) {
  if (kit.phase !== 'aim') return;
  const L = G.lay.targets.filter(open).sort((a, b) => a.x / a.d - b.x / b.d || b.y - a.y); if (!L.length) return;
  const k = G.picked ? L.findIndex(t => t.i === G.aimI) : (dir > 0 ? -1 : 0);
  pickTarget(L[(k + dir + L.length) % L.length].i);
}

// tap a target in the scene
let down = null;
renderer.domElement.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 || kit.phase !== 'aim') return;
  const r = renderer.domElement.getBoundingClientRect();
  const i = world.pick(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  if (i >= 0) pickTarget(i);
});

/* ===================== shots ===================== */
kit.aimLine({ world, view: sv, sim: b => simulate(b, { groundAt: physGround }), ideal: s => solveNow(s).ball, seedPct: s => solveNow(s).k * 100 });
kit.on('hit', s => launch(s.ball, 'Sim'));
kit.on('ideal', s => launch(s.ball, 'Ideal'));
kit.on('club', i => { sv.address(CLUBS[i].tee); });
kit.live(shot => launch(shot, 'R10'));

function launch(ball, src) {
  kit.phase = 'flight'; world.setAim(null);
  const r = simulate(ball, { groundAt: physGround });
  if (SC.LIVE) relay();                         // moving targets: the scene as it stands at this instant; they glide on while it flies
  const { hit, near } = GL.findHit(r.pts, G.lay, SC);
  const shown = hit ? { ...r, pts: GL.dropAfter(r.pts, hit, SC) } : r;
  G.shot = { r, hit, near, ball, src, fired: false, pts: 0, aim: T(), claim: null };
  const fl = sv.fly(shown);
  fl.onDone = () => setTimeout(finishShot, hit && hit.kind === 'target' ? 1100 : 600);
  kit.sfx.tone(180, { len: 0.06, vol: 0.2, type: 'triangle' }); kit.sfx.noise(0.06, 3200, 0.4);
}

function fireHit() {
  const S = G.shot, h = S.hit, pi = kit.current; S.fired = true;
  if (h.kind !== 'target') { // rock, the cabin, the ground: a knock and nothing more
    if (h.what !== 'ground') { kit.sfx.tone(120, { len: 0.12, vol: 0.25, type: 'triangle' }); kit.sfx.noise(0.12, 700, 0.4); }
    return;
  }
  const t = G.lay.targets[h.i];
  world.hitTarget(h.i, { bull: h.bull }); audio.gag(t.gag);
  (G.hits[pi] = G.hits[pi] || new Set()).add(t.i); kit.statMax('targets', G.hits[pi].size);
  (G.sets[pi] = G.sets[pi] || new Set()).add(t.set); kit.statMax('sets', G.sets[pi].size);
  if (t.surprise || t.hidden) { (G.found[pi] = G.found[pi] || new Set()).add(t.i); kit.statMax('surprises', G.found[pi].size); }
  let pts = 0, word = t.name.toUpperCase() + '!', sub = '';
  if (G.mode === 'solo') {
    pts = kit.award(GL.soloAward(G.paid[pi] = G.paid[pi] || [], t, h.bull));
    sub = `+${pts}`;
  } else {
    const prev = G.race.owner[t.i], c = GL.raceHit(G.race, t.i, pi, h.bull); S.claim = c.result;
    if (c.from >= 0 && (c.result === 'steal' || c.result === 'lock')) { pts = kit.award(t.points); kit.award(-t.points, { to: c.from }); }
    else if (c.result === 'claim' || (c.result === 'lock' && prev < 0)) pts = kit.award(t.points);
    sub = { claim: `Claimed · +${t.points}`, steal: `Stolen from ${G.players[c.from] ? G.players[c.from].name : ''} · +${t.points}`, lock: c.from >= 0 ? `Stolen and locked · +${t.points}` : pts ? `Locked · +${t.points}` : 'Locked', keep: 'Yours already', locked: `Locked by ${G.players[c.from] ? G.players[c.from].name : ''}` }[c.result];
    world.setOwner(t.i, { label: String(pi + 1), color: PLAYER_COL[pi], locked: G.race.locked[t.i] });
    if (c.result === 'locked') world.setOwner(t.i, { label: String(c.from + 1), color: PLAYER_COL[c.from], locked: true });
  }
  // it's spent for this player now: once its gag has played it drops, and a ball goes through where it stood
  if (G.lay.spent) G.lay.spent[t.i] = true;
  setTimeout(() => { if (G.lay.spent && G.lay.spent[t.i]) world.setSpent(t.i, true); }, 1300);
  S.pts += pts;
  if (h.bull) { kit.sfx.perfect(); word = G.mode === 'solo' ? 'BULLSEYE!' : 'LOCKED!'; }
  else { kit.sfx.tone(700 + Math.min(600, t.points), { len: 0.16, vol: 0.18, type: 'square' }); kit.sfx.noise(0.1, 2400, 0.3); }
  kit.splash(word, { gold: h.bull, sub: `${t.says}${sub ? ' · ' + sub : ''}` });
  if (t.surprise) setTimeout(() => { world.surprise(t.name); kit.sfx.fanfare(); kit.splash((SC.SURPRISES[t.name] || {}).word || 'SURPRISE!', { gold: true, big: true, sub: t.surprise }); }, 900);
  if (t.hidden) setTimeout(() => kit.splash('YOU FOUND THE SHY ONE!', { gold: true, big: true, sub: t.says }), 900);
}

function finishShot() {
  const S = G.shot, p = kit.player, h = S.hit;
  if (!(h && h.kind === 'target')) {
    if (S.near && S.near.yd < 2.5) kit.soClose(Math.max(0.1, S.near.yd), G.lay.targets[S.near.i].name.toLowerCase());
    else kit.sfx.miss();
  }
  kit.endShot(!!(h && h.kind === 'target'));
  { const pd = PD.gallery({ target: S.aim, hit: h, near: S.near, pts: S.r.pts, scene: SC.ID, mode: G.mode, claim: S.claim, names: G.lay.targets.map(t => t.name) }); kit.record({ ...pd.ask, clubSuggested: G.sol ? CLUBS[G.sol.club].id : undefined }, pd.outcome); }
  const what = h && h.kind === 'target' ? `${h.bull ? 'Dot! ' : ''}${G.lay.targets[h.i].name}` : h && h.kind === 'solid' && h.what !== 'ground' ? `Hit the ${h.what === 'rock' ? 'rock' : h.what}` : 'Missed';
  kit.showResult(`
    <div class="top"><span class="lbl">${esc(p.name)} · ${S.src}</span><span class="pts ${S.pts ? '' : 'zero'}">${S.pts ? '+' + S.pts : '0'}</span></div>
    <div class="items"><span><b>${esc(what)}</b></span><span>${p.score.toLocaleString()} points${G.mode === 'room' ? ` · ${heldBy(kit.current)} held` : ''}</span></div>
    <div class="meta"><span><b>${Math.round(S.r.carry)}</b> yd carry</span><span>${S.near && !(h && h.kind === 'target') ? `${S.near.yd < 10 ? S.near.yd.toFixed(1) : Math.round(S.near.yd)} yd off the ${esc(G.lay.targets[S.near.i].name.toLowerCase())}` : ''}</span></div>`);
  setTimeout(() => kit.next(), 1900);
}

/* ===================== turns ===================== */
kit.on('start', ({ players }) => {
  G.players = players; G.mode = players.length > 1 ? 'room' : 'solo';
  G.left = players.map(() => (players.length > 1 ? ROOM_SECONDS : SOLO_SECONDS)); G.running = true; G.shown = '';
  G.paid = players.map(() => []); G.hits = players.map(() => new Set()); G.sets = players.map(() => new Set()); G.found = players.map(() => new Set());
  G.race = G.mode === 'room' ? GL.createRace(SC.TARGETS.length) : null;
  SC.TARGETS.forEach(t => world.setOwner(t.i, null));
  players.forEach((p, k) => { p.idx = k; });
  turn(0);
});
kit.on('advance', ({ index }) => {
  const n = G.players.length;
  // over when the clocks run out, when every target is locked (a race), or when there is nothing left to hit (solo)
  const cleared = G.mode === 'solo' && SC.TARGETS.every(t => (G.paid[0] || [])[t.i]);
  if ((G.race && GL.raceOver(G.race)) || cleared || G.left.every(s => s <= 0)) { endGame(); return; }
  let k = index; do { k = (k + 1) % n; } while (G.left[k] <= 0);
  turn(k);
});
function endGame() { G.running = false; kit.finishGame(); }
function turn(i) {
  const p = G.players[i];
  G.cur = i; G.diff = p.difficulty; relay();
  kit.turnTo(i, { sub: G.mode === 'room' ? `${clockText(G.left[i])} left · ${p.difficulty.label}` : null });
  G.shown = clockText(G.left[i]); kit.setShotLabel(G.shown);
  sv.address(false);
  pickTarget(defaultTarget(i), { quiet: true, auto: true });
}

/* ===================== loop ===================== */
let fitW = 0, fitH = 0, last = performance.now();
function resize() { const w = stage.clientWidth, h = stage.clientHeight; fitW = w; fitH = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); sv.resizeLines(); }
function fitToScreen() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h || (w === fitW && h === fitH)) return; resize(); }
const refit = () => { fitToScreen(); requestAnimationFrame(fitToScreen); setTimeout(fitToScreen, 250); setTimeout(fitToScreen, 700); };
addEventListener('resize', refit); addEventListener('orientationchange', refit);
if (window.visualViewport) visualViewport.addEventListener('resize', refit);

// the layout as the scene stands now (a scene with moving targets is laid out again twice a second while you aim)
function relay() {
  const keep = G.lay && G.aimI; G.lay = GL.layout(SC, G.diff || DIFFICULTIES[1], clock); G.solKey = ''; world.setLayout(G.lay);
  if (G.running) { G.lay.spent = spentFor(G.cur ?? kit.current); G.lay.spent.forEach((s, i) => world.setSpent(i, s)); }
  signs();
  if (keep != null && kit.phase === 'aim') world.setAim(G.picked ? G.aimI : null);
}
function stepSim(dt) {
  clock += dt;
  if (G.running && (kit.phase === 'aim' || kit.phase === 'flight')) { // the clock of whoever is up
    const i = kit.current; G.left[i] -= dt;
    const s = clockText(G.left[i]); if (s !== G.shown) { G.shown = s; kit.setShotLabel(s); }
    if (G.left[i] <= 0 && kit.phase === 'aim') { // time: a ball in the air still counts, then it's over or the next player's
      kit.sfx.tone(220, { len: 0.5, vol: 0.2, type: 'sawtooth' });
      if (G.left.every(v => v <= 0)) endGame(); else { let k = i; do { k = (k + 1) % G.players.length; } while (G.left[k] <= 0); turn(k); }
    }
  }
  if (SC.LIVE && G.lay) {
    if (kit.phase === 'aim' && clock - G.lay.step > 0.5) {
      relay();
      if (T().away) pickTarget(defaultTarget(kit.current), { quiet: true, auto: true }); else if (T().moving) refreshAim();
    }
    world.moveTargets(G.lay, clock - G.lay.step);
    for (const t of G.lay.targets) if (t.at && !t.hidden) { const c = t.at(clock - G.lay.step); world.setYards(t.i, c.away ? null : signOf(c.x, c.y, c.z)); }
  }
  if (G.shot && G.shot.hit && !G.shot.fired && sv.flight && sv.flight.t >= G.shot.hit.t) fireHit();
  sv.update(dt);
  world.animate(clock, dt);
}
function frame(now) { const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; fitToScreen(); stepSim(dt); renderer.render(scene, camera); requestAnimationFrame(frame); }
window.__advance = (sec, n) => { for (let i = 0; i < sec * 30; i++) { stepSim(1 / 30); if (n && i % n === 0) renderer.render(scene, camera); } renderer.render(scene, camera); };
window.__sg = { G, pickTarget, solveNow, T }; window.__kit = kit; window.__world = world;
// the review tools' wide view (games.mjs, the menu background): a picture is only right from its own eye
Object.defineProperty(window, '__widePose', { get: () => { const p = camera.position, d = camera.getWorldDirection(new THREE.Vector3()); return { pos: p.toArray(), look: p.clone().addScaledVector(d, 100).toArray() }; } });

await world.ready.catch(e => console.warn('Shooting Gallery: a picture did not load', e)); // the place is in before the first frame
resize();
sv.address(false);
G.lay = GL.layout(SC, DIFFICULTIES[1]); world.setLayout(G.lay); signs();
kit.showStart();
requestAnimationFrame(t => { last = t; frame(t); });

// a tap on another scene on the start screen: remember it and reload into it
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-opt="scene"]'); if (!b || b.dataset.val === sceneDef.id) return;
  try { localStorage.setItem(SCENE_KEY, JSON.stringify(b.dataset.val)); } catch (err) { /* private mode */ }
  const u = new URL(location.href); u.searchParams.set('scene', b.dataset.val); location.replace(u);
}, true);
