// Shooting Gallery: a booth round the tee and a scene full of targets with glowing dots (claude/brief-shooting-gallery.md).
// It has scenes to choose from on the start screen (the Backwoods camp, the Old West town; ?scene=<id> picks one,
// and the pick is remembered): a scene's data is gallery/<id>.js and its drawing scenes/<its file>. Solo: 20 swings, every target pays once and a dot doubles it. Two to four
// players in the same room take turns from the one mat, 8 swings each, and race for targets: a hit claims one, the
// other player's hit steals it, and a hit on the dot takes it and locks it for good. The online race comes later.
// One player can also race the computer (the start screen's Play choice; ?mode=race, remembered, a change reloads the
// page; Rhys, 17 December 2026): one to three rivals hit from the same mat in real time, by the race's rules (claim,
// steal, lock), six minutes, most points held wins. Their clock runs only while you are over the ball or it is in the air.
// Rules: gallery-logic.js. Shared drawing: scenes/gallery-scene.js. HUD, turns: the kit.

import { simulate } from '../physics.js';
import { createKit } from './kit.js';
import { createShotView } from '../world/shot-view.js';
import { CLUBS } from './shape-it-logic.js';
import { toolBall, amateurMiss } from './aim.js';
import * as GL from './gallery-logic.js';
import { createGalleryAudio } from './gallery-audio.js';
import * as PD from './play-data.js';
import * as RV from './rivals.js';
import { pageOption } from './page-option.js';

const { DIFFICULTIES, CHALLENGES, SOLO_SECONDS, ROOM_SECONDS, RACE_SECONDS, TUNE_V, YD } = GL;
const MODES = [{ id: 'solo', label: 'Solo or same room' }, { id: 'race', label: 'Race the computer' }];
const RACE = pageOption('shooting-gallery', 'mode', MODES).id === 'race';
const clockText = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
if (document.fonts) await Promise.race([document.fonts.load('40px "Rye"'), new Promise(r => setTimeout(r, 1500))]).catch(() => {});

// the scenes: the kit's start screen shows the choice; changing it reloads the page into that scene
const SCENES = [
  { id: 'backwoods', label: 'Backwoods camp', data: './gallery/backwoods.js', draw: './scenes/backwoods-camp.js', make: 'createBackwoodsCamp' },
  { id: 'oldwest', label: 'Old West town', data: './gallery/oldwest.js', draw: './scenes/oldwest-town.js', make: 'createOldWestTown' },
  { id: 'carnival', label: 'Mechanical carnival', data: './gallery/carnival.js', draw: './scenes/carnival-night.js', make: 'createCarnivalNight' },
];
const SCENE_KEY = 'vibegolf.mg.shooting-gallery.opt.scene';
const stored = (() => { try { return JSON.parse(localStorage.getItem(SCENE_KEY)); } catch (e) { return null; } })();
const sceneDef = SCENES.find(q => q.id === new URLSearchParams(location.search).get('scene')) || SCENES.find(q => q.id === stored) || SCENES[0];
try { localStorage.setItem(SCENE_KEY, JSON.stringify(sceneDef.id)); } catch (e) { /* private mode */ }
const SC = await import(sceneDef.data);
const stage = document.getElementById('stage');
const world = (await import(sceneDef.draw))[sceneDef.make](stage, SC);
const { renderer, scene, camera } = world;
const physGround = GL.groundFor(SC);
const sv = createShotView(world, { tracerColor: '#fff1c8', stance: { back: 4.5, up: 1.6, ballAt: 0.95, fov: 46 } });
const PLAYER_COL = ['#e0503a', '#3a86e0', '#e0b83a', '#3ac07a'];

const kit = createKit({
  id: 'shooting-gallery', title: 'Shooting Gallery', accent: '#7dff8a', mode: 'manual', idealShot: true, clubs: CLUBS, multiplier: false,
  tune: TUNE_V, logic: new URL('./gallery-logic.js', import.meta.url), ...(RACE ? { variant: 'race', maxPlayers: 1 } : {}),
  blurb: RACE ? 'A race for the targets against the computer. Claim them, steal them back, lock them with the dot: most points held when the clock runs out wins.' : SC.BLURB || 'A backwoods camp full of targets. Hit anything in the air to set off its gag; hit the glowing dot for the big points.',
  options: [{ id: 'scene', label: 'Scene', def: sceneDef.id, choices: SCENES.map(q => ({ id: q.id, label: q.label })) }, { id: 'mode', label: 'Play', def: RACE ? 'race' : 'solo', choices: MODES }, ...(RACE ? RV.RIVAL_OPTIONS : [])],
  rules: RACE ? [
    `<b>${clockText(RACE_SECONDS)}</b> on the clock. A hit claims a target, a rival's hit steals it, and a hit on the glowing dot <b>locks</b> it for good. You can't hit your own again.`,
    'The rivals hit from the same mat about every 20 seconds, in their own colours. Their clock only runs while you are over the ball or it is in the air.',
    'Most points held at the end wins: far and high targets are worth more.',
    `The little sign on each target is what it <b>plays like</b>, in yards of flat carry. Tap a target to aim at it. ${SC.STOPS || 'Rock and the cabin stop the ball.'}`,
  ] : [
    `Solo: <b>${clockText(SOLO_SECONDS)}</b> on the clock. A target you hit drops and is done, so they thin out as you go; a hit on its glowing dot pays <b>double</b>.`,
    `Two to four players take turns, a swing each, with <b>${clockText(ROOM_SECONDS)}</b> apiece that runs only on your turn: a hit claims a target, a rival's hit steals it back, and a hit on the dot <b>locks</b> it for good. You can't hit your own again. You score the targets you hold at the end.`,
    `The little sign on each target is what it <b>plays like</b>, in yards of flat carry. Tap a target to aim at it. Far and high targets pay more. ${SC.STOPS || 'Rock and the cabin stop the ball.'}`,
    'Some targets set off a surprise, and one has no dot at all.',
  ],
  difficulties: DIFFICULTIES, challenges: CHALLENGES,
  summary: p => (G.mode === 'race' ? `${G.place ? RV.PLACES[G.place - 1] : 'Racing'} · ${heldBy(0)} targets held` : G.mode === 'room' ? `${heldBy(p.idx)} targets held` : `${(G.hits[p.idx] || new Set()).size} targets hit`),
});
const audio = createGalleryAudio(() => kit.sfx.on, SC.ID);   // the scene's own sounds

/* ===================== state ===================== */
const G = { names: [], rivals: [], place: 0, ended: false, mode: 'solo', swings: 0, lay: null, aimI: 0, paid: [], race: null, hits: [], sets: [], found: [], shot: null, sol: null, solKey: '', players: [] };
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
function pickTarget(i, { quiet = false } = {}) {
  if (i < 0 || !G.lay.targets[i] || G.lay.targets[i].hidden || (G.lay.spent && G.lay.spent[i] && !quiet)) return;
  G.aimI = i; world.setAim(i);
  const t = T(); kit.aimAt(t.x, t.z);
  // aimAt sets the club and swing length to land at a spot; a plate is hit in the air, so take the solver's instead
  const sol = solveNow(kit.tool.settings);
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
  return `<span class="sg-held" style="background:${PLAYER_COL[o]}">${G.race.locked[t.i] ? '🔒 ' : ''}${esc(G.names[o])}</span>`;
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function renderPrompt() {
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
  const k = L.findIndex(t => t.i === G.aimI);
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
  if (G.ended) return;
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
    if (c.from >= 0 && (c.result === 'steal' || c.result === 'lock')) { pts = kit.award(t.points); if (c.from < G.players.length) kit.award(-t.points, { to: c.from }); }
    else if (c.result === 'claim' || (c.result === 'lock' && prev < 0)) pts = kit.award(t.points);
    sub = { claim: `Claimed · +${t.points}`, steal: `Stolen from ${G.names[c.from] || ''} · +${t.points}`, lock: c.from >= 0 ? `Stolen and locked · +${t.points}` : pts ? `Locked · +${t.points}` : 'Locked', keep: 'Yours already', locked: `Locked by ${G.names[c.from] || ''}` }[c.result];
    drawRace();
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
    <div class="items"><span><b>${esc(what)}</b></span><span>${p.score.toLocaleString()} points${G.mode !== 'solo' ? ` · ${heldBy(kit.current)} held` : ''}</span></div>
    <div class="meta"><span><b>${Math.round(S.r.carry)}</b> yd carry</span><span>${S.near && !(h && h.kind === 'target') ? `${S.near.yd < 10 ? S.near.yd.toFixed(1) : Math.round(S.near.yd)} yd off the ${esc(G.lay.targets[S.near.i].name.toLowerCase())}` : ''}</span></div>`);
  setTimeout(() => kit.next(), 1900);
}

/* ===================== the computer rivals (one player, the race) ===================== */
// the board in the corner: who holds how much
const raceBox = document.createElement('div'); raceBox.className = 'sg-race vg-map glass'; raceBox.hidden = true; document.body.appendChild(raceBox);
function drawRace() {
  if (G.mode !== 'race' || !G.race) { raceBox.hidden = true; return; } raceBox.hidden = false;
  const rows = GL.raceStandings(G.race, G.names.length, SC.TARGETS).map(o => `<div class="sg-rrow${o === 0 ? ' me' : ''}" style="--c:${PLAYER_COL[o]}"><i></i><span>${esc(o === 0 ? 'You' : G.names[o])}</span><b>${GL.raceScore(G.race, o, SC.TARGETS).toLocaleString()}</b><small>${heldBy(o)}</small></div>`).join('');
  raceBox.innerHTML = `<div class="hd"><span>Held</span><span>${clockText(G.left[0])}</span></div>${rows}`;
}
// what stands for me has changed (a rival took one of mine, or locked one): put the plates right
function syncMine() {
  if (!G.lay) return; G.lay.spent = spentFor(0); G.lay.spent.forEach((sp, i) => world.setSpent(i, sp)); G.solKey = '';
  if (kit.phase === 'aim') { if (G.lay.spent[G.aimI]) pickTarget(defaultTarget(0), { quiet: true }); else renderPrompt(); }
}
function rivalSwing(V) {
  const lay = { ...GL.layout(SC, DIFFICULTIES[1], clock), spent: spentFor(V.i) };
  const t = GL.rivalTarget(lay, G.race, V.i); if (!t) return;
  const ball = RV.scattered(GL.solveClear(fsim, CLUBS, t, lay, SC, { toolBall }).ball, V.k, amateurMiss), r = simulate(ball, { groundAt: physGround });
  const { hit } = GL.findHit(r.pts, lay, SC);
  V.flight = RV.createFlight(RV.toLanding(hit ? GL.dropAfter(r.pts, hit, SC) : r.pts), { hit: hit && hit.kind === 'target' ? hit : null, fired: false });
  V.line.material.opacity = 0.8; V.line.visible = true;
}
function rivalHit(V, h) {
  const t = SC.TARGETS[h.i], c = GL.raceHit(G.race, t.i, V.i, h.bull), nm = G.names[V.i];
  if (c.result === 'keep' || c.result === 'locked') return;
  world.hitTarget(h.i, { bull: h.bull }); world.setOwner(t.i, { label: String(V.i + 1), color: PLAYER_COL[V.i], locked: G.race.locked[t.i] });
  kit.sfx.tone(c.from === 0 ? 240 : 420, { len: 0.1, vol: 0.09, type: 'square' });
  if (c.from === 0) { kit.award(-t.points); kit.toast(`${esc(nm)} ${h.bull ? 'stole and locked' : 'stole'} your ${esc(t.name.toLowerCase())}`, 1800); }
  else if (h.bull) kit.toast(`${esc(nm)} locked the ${esc(t.name.toLowerCase())}`, 1500);
  drawRace(); setTimeout(syncMine, 1300);     // once its gag has played
}
function stepRivals(dt) {
  for (const V of G.rivals) {
    if (V.flight) {
      const F = V.flight, down = F.step(dt); sv.setLine(V.line, F.arr);
      if (F.hit && !F.fired && F.t >= F.hit.t) { F.fired = true; rivalHit(V, F.hit); }
      if (down) { V.flight = null; V.fade = 1.2; }
    } else {
      if (V.fade > 0) { V.fade -= dt; V.line.material.opacity = Math.max(0, V.fade / 1.2) * 0.8; if (V.fade <= 0) V.line.visible = false; }
      V.next -= dt; if (V.next <= 0) { V.next = RV.between(RV.CPU_GAP); rivalSwing(V); }
    }
  }
}

/* ===================== turns ===================== */
kit.on('start', ({ players, options }) => {
  G.players = players; G.mode = RACE ? 'race' : players.length > 1 ? 'room' : 'solo'; G.ended = false; G.place = 0;
  G.left = players.map(() => (RACE ? RACE_SECONDS : players.length > 1 ? ROOM_SECONDS : SOLO_SECONDS)); G.running = true; G.shown = '';
  G.paid = players.map(() => []); G.hits = players.map(() => new Set()); G.sets = players.map(() => new Set()); G.found = players.map(() => new Set());
  G.race = G.mode !== 'solo' ? GL.createRace(SC.TARGETS.length) : null;
  SC.TARGETS.forEach(t => world.setOwner(t.i, null));
  players.forEach((p, k) => { p.idx = k; });
  G.names = players.map(p => p.name);
  for (const V of G.rivals) V.line.visible = false; G.rivals = [];
  if (RACE) {
    const skill = RV.skillById(options.skill);
    G.names.push(...RV.RIVAL_NAMES.slice(0, RV.countOf(options.rivals)));
    G.rivals = G.names.slice(1).map((nm, k) => { const line = sv.mkLine(1.8, 0.8); line.material.color.set(PLAYER_COL[k + 1]); line.visible = false; return { i: k + 1, k: skill.k, next: RV.between(RV.CPU_FIRST), flight: null, fade: 0, line }; });
    sv.resizeLines();
  }
  drawRace();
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
function endGame() {
  if (G.ended) return; G.ended = true; G.running = false;
  if (G.mode !== 'race') { kit.finishGame(); return; }
  // the race: most points held
  const order = GL.raceStandings(G.race, G.names.length, SC.TARGETS), place = order.indexOf(0) + 1; G.place = place; drawRace();
  if (place === 1) { kit.stat('win'); kit.sfx.fanfare(); kit.splash('YOU WIN!', { gold: true, big: true, sub: `${heldBy(0)} targets held · ${GL.raceScore(G.race, 0, SC.TARGETS).toLocaleString()} points` }); }
  else { kit.sfx.tone(160, { len: 0.7, vol: 0.2, type: 'sawtooth' }); kit.splash(`${G.names[order[0]].toUpperCase()} WINS`, { big: true, sub: `You finish ${RV.PLACES[place - 1]} with ${heldBy(0)} targets held` }); }
  setTimeout(() => kit.finishGame(), window.__endingMs || 3600);
}
function turn(i) {
  const p = G.players[i];
  G.cur = i; G.diff = p.difficulty; relay(); world.setLive(SC.BOOTH.you);
  kit.turnTo(i, { announce: G.mode === 'room', sub: G.mode === 'room' ? `${clockText(G.left[i])} left · ${p.difficulty.label}` : null });
  G.shown = clockText(G.left[i]); kit.setShotLabel(G.shown);
  sv.address(false);
  pickTarget(defaultTarget(i), { quiet: true });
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
  if (keep != null && kit.phase === 'aim') world.setAim(G.aimI);
}
function stepSim(dt) {
  clock += dt;
  if (G.running && (kit.phase === 'aim' || kit.phase === 'flight')) { // the clock of whoever is up
    const i = kit.current; G.left[i] -= dt;
    const s = clockText(G.left[i]); if (s !== G.shown) { G.shown = s; kit.setShotLabel(s); drawRace(); }
    if (G.mode === 'race') stepRivals(dt);
    if (G.left[i] <= 0 && kit.phase === 'aim') { // time: a ball in the air still counts, then it's over or the next player's
      kit.sfx.tone(220, { len: 0.5, vol: 0.2, type: 'sawtooth' });
      if (G.left.every(v => v <= 0)) endGame(); else { let k = i; do { k = (k + 1) % G.players.length; } while (G.left[k] <= 0); turn(k); }
    }
  }
  if (SC.LIVE && G.lay) {
    if (kit.phase === 'aim' && clock - G.lay.step > 0.5) {
      relay();
      if (T().away) pickTarget(defaultTarget(kit.current), { quiet: true }); else if (T().moving) refreshAim();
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
window.__sg = { G, pickTarget, solveNow, T, launch, end: () => endGame() }; window.__kit = kit; window.__world = world;
// the review tools' wide view (games.mjs, the menu background): out over the camp from just in front of the booth
window.__widePose = { pos: [3, 9, -6], look: [0, 4, -95] };

resize();
sv.address(false);
G.lay = GL.layout(SC, DIFFICULTIES[1]); world.setLayout(G.lay); world.setLive(SC.BOOTH.you); signs();
kit.showStart();
requestAnimationFrame(t => { last = t; frame(t); });

// a tap on another scene on the start screen: remember it and reload into it
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-opt="scene"]'); if (!b || b.dataset.val === sceneDef.id) return;
  try { localStorage.setItem(SCENE_KEY, JSON.stringify(b.dataset.val)); } catch (err) { /* private mode */ }
  const u = new URL(location.href); u.searchParams.set('scene', b.dataset.val); location.replace(u);
}, true);
