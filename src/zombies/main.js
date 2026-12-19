// Golf Zombies (zombies.html; named by Rhys, 10 December 2026; it was "The Long Night" while it was built), stages 1–2: the core and the economy. The project's
// claude/brief-zombies-game.md. You hold an old arcade in an abandoned amusement park at night, hitting
// golf balls from range mats at its windows as zombies come in rounds. Your ball explodes where it lands.
// No win: the score is the round reached.
//
// Rules: zombies-logic.js (pure, tested). Map as data: park-map.js. Scene: park-scene.js. Bodies: horde.js.
// The map and its zoom: map-ui.js. The shared kit runs the start and end screens, bests, the simulated-shot
// tool (test mode), live swings and the picture bar (no club label: you switch clubs constantly).
// Hooks: window.__zg, __advance(sec, n).

import { simulate } from '../physics.js';
import { createKit } from '../minigames/kit.js';
import { createShotView } from '../world/shot-view.js';
import { CLUBS } from '../minigames/shape-it-logic.js';
import { makeToolShot } from '../minigames/aim.js';
import { stanceView, screenView, applyLens } from '../stance.js';
import { screenFit } from '../prefs.js';
const SCREEN = screenFit(); // a projector screen measured on the home Settings (src/stance.js applyLens), or null
import { createAmbience } from '../minigames/night-ambience.js';
import { createParkSounds } from './park-audio.js';
import { PARK, YD, station, windowOf, facing, nodePos, route, fieldOf, itemPose, roomWindow } from './park-map.js';
import { createRun, TUNE, TUNE_V, DIFFICULTIES, CHALLENGES, blastYd, packsInView, leadPoint, POINTS, SPECIAL_NAMES } from './zombies-logic.js';
import { blast as blastRecord } from '../minigames/play-data.js';
import { BALLS, PERKS, ballLabel, eff, clusterPoints, arcChain, seekerTargets, rayHits } from './balls.js';
import { createWake } from '../voice/commands.js';
import { createEffects } from './effects.js';
import { makePlanner } from './paths.js';
import { createParkScene } from './park-scene.js';
import { createHorde } from './horde.js';
import { createMapUI } from './map-ui.js';
import { createShopUI } from './shop-ui.js';

const MAP = PARK;
const LOWQ = !!window.__lowq;
const $ = s => document.querySelector(s);
const fmt = n => Math.round(n).toLocaleString();
const V3 = THREE.Vector3, UP = new V3(0, 1, 0), FWD = new V3(0, 0, -1), ORIGIN = new V3(0, 0, 0);

/* ---------------- tuning (the hidden panel; remembered) ---------------- */
const TUNE_KEY = 'vibegolf.zombies.tune.v2'; // v2 (10 December 2026): new blast, trap and kill-zone defaults
const tune = { ...TUNE };
try { Object.assign(tune, JSON.parse(localStorage.getItem(TUNE_KEY) || '{}')); } catch (e) { /* none */ }
const TUNE_UI = [
  ['walkYdS', 'Walk speed (yd/s)', 0.5, 3, 0.05], ['packMin', 'Pack size, fewest', 1, 8, 1], ['packMax', 'Pack size, most', 2, 12, 1],
  ['packYd', 'Pack spread (yd)', 4, 40, 1], ['splitYd', 'Split distance (yd)', 30, 200, 5], ['blastMinYd', 'Blast at 60 mph (yd)', 1, 30, 0.5],
  ['blastMaxYd', 'Blast at 150 mph (yd)', 4, 30, 0.5], ['boardSecs', 'A board every (s)', 2, 30, 0.5], ['repairSecs', 'Repair a board (s)', 0.3, 4, 0.1],
  ['breather', 'Breather (s)', 5, 120, 5], ['round1', 'Zombies in round 1', 1, 20, 1], ['roundStep', 'More each round', 0, 10, 1],
  ['packGap', 'Seconds between packs', 2, 40, 1], ['trigYd', 'Contraption target radius (yd)', 1, 15, 0.5], ['killYd', 'Contraption clears to (yd)', 20, 160, 5], ['rearmCost', 'Re-arm cost', 0, 2000, 50], ['rearmSecs', 'Re-arm time (s)', 0.5, 10, 0.5], ['maxAlive', 'Most alive at once', 4, 48, 1], ['fov', 'Window view (°)', 30, 70, 1],
  ['loftFov', 'Loft scope (°)', 10, 50, 1], ['highlight', 'Pack highlight (0–1)', 0, 1, 0.1],
];

/* ---------------- the scene and the shot view ---------------- */
const P = createParkScene($('#stage'), MAP, { lowq: LOWQ });
// for the review tools (tools/review/games.mjs, game-thumbs.mjs): the 3D view, and the menu background's pose, out
// over the lit Midway from just outside the north window (the play camera stands inside the building)
window.__world = { renderer: P.renderer, scene: P.scene, camera: P.camera };
window.__widePose = { pos: [2, 7.5, -16], look: [2, 3, -150], fov: 55 };
window.__wideHide = o => !!(o.isMesh && o.geometry && o.geometry.type === 'RingGeometry') || !!(o.userData && o.userData.halo); // play aids, not in the menu's picture
const { renderer, scene, camera } = P;
// the shot view gets the park's ground in the scene's frame; the camera is ours (walks, the scope), so its
// own stance is overridden each frame with the same stance maths
const sv = createShotView({ renderer, scene, camera, groundAt: P.groundAt, sunDir: P.sunDir, aimShadows: () => {} }, { tracerColor: '#ffd59a' });
const horde = createHorde({ scene, camera, P, map: MAP });
const amb = createAmbience(() => kit.sfx.on);
const rideXZ = kind => { const r = Object.values(P.rides).find(o => o.kind === kind); return r ? [r.g.position.x, r.g.position.z] : [0, -150]; };
const parkSounds = createParkSounds(() => kit.sfx.on, { musicBox: rideXZ('carousel'), pa: rideXZ('swing'), wheel: rideXZ('wheel'), clown: P.art.clown.at });
const FX = createEffects({ P, camera });

/* ---------------- the kit ---------------- */
const kit = createKit({
  id: 'zombies', title: 'Golf Zombies', accent: '#d84a3a', mode: 'run', idealShot: true, clubs: CLUBS,
  multiplier: false, clubLabel: false, recordClub: false, pictures: 4, fair: false, tune: TUNE_V, logic: new URL('./zombies-logic.js', import.meta.url),
  blurb: 'Hold the old arcade. Zombies come across the park in rounds; your ball explodes where it lands. Move between the windows, keep the boards up, and last as many rounds as you can.',
  rules: [
    'The ball explodes where it lands: a <b>full swing blasts bigger</b> than a pitch.',
    '<b>Long kills pay more</b>: 60 inside 75 yd, 90 to 150, 130 beyond, +40 landing right on one.',
    'Packs <b>split about 100 yd out</b>, some round the corner to the other window. <b>Tap the map</b> to see them and to move.',
    'At a window, <b>Repair</b> puts boards back (10 points each). Each window has a <b>contraption</b>: pitch onto its lit target out in the field to clear the zombies at the window, then <b>Re-arm</b> it there. The first window they climb through ends the run.',
    '<b>Spend points</b> from the map: ball machines, prize-booth perks, doors to the wing and the loft, the claw machine (a random special ball) and the High striker (upgrades the ball in hand). You carry the standard ball and <b>two specials</b>: tap the balls under the points to switch.',
  ],
  difficulties: DIFFICULTIES, challenges: CHALLENGES,
  summary: p => `round ${p.stats.round || 0} · ${p.stats.kills || 0} kills · ${fmt(p.stats.points || 0)} points`,
});
// the kit's score is the round reached (bests are kept by it); points to spend are the game's own
document.documentElement.classList.add('zg');

/* ---------------- HUD extras ---------------- */
const hud = document.createElement('div'); hud.className = 'zg-hud';
hud.innerHTML = `
  <div class="zg-top"><div class="zg-points glass"><b class="num" data-z="pts">500</b><span>points</span></div><div class="zg-float" data-z="float"></div></div>
  <div class="zg-warn" data-z="warn"></div>
  <div class="zg-act" data-z="act"><button class="zg-btn plank" data-z="repair" hidden></button><button class="zg-btn trap" data-z="rearm" hidden></button></div>
  <button class="zg-btn ghost zg-next" data-z="next" hidden>Start the next round</button>
  <div class="zg-load glass" data-z="load">Loading zombies…</div>
  <button class="zg-tuneBtn glass" data-z="tuneBtn" hidden>Tune</button>
  <div class="zg-tune glass" data-z="tune" hidden></div>
  <div class="zg-yards" data-z="yards" aria-hidden="true"></div>
  <div class="zg-hurt" data-z="hurt"></div><div class="zg-flash" data-z="flash"></div>
  <div class="zg-black" data-z="black"><h2 data-z="survived"></h2></div>`;
document.body.appendChild(hud);
const Z = {}; hud.querySelectorAll('[data-z]').forEach(el => { Z[el.dataset.z] = el; });
const SH = createShopUI({ onSelect: i => { if (G.run && G.run.select(i)) { SH.renderBalls(G.run); kit.sfx.tick(); updateTarget(true); } }, onBack: () => leaveItem(), onEmpty: () => kit.toast('Buy special balls at the ball machines: tap the map', 2200) });
hud.querySelector('.zg-top').append(SH.perks); hud.append(SH.card, SH.balls);
// Rhys (10 December): Repair and Re-arm in the bottom-left corner, under the prompt (where a lie would be)
document.querySelector('#mg .mg-play').appendChild(Z.act);
const mapSlot = document.createElement('div'); mapSlot.className = 'zg-map vg-map glass';
document.querySelector('#mg .mg-tr').appendChild(mapSlot);
const mapUI = createMapUI({ map: MAP, corner: mapSlot, onGo: h => { if (h.kind === 'window') walkTo(h.id); else if (h.kind === 'item') goItem(h.id); }, onNote: t => kit.toast(t, 1800) });

/* ---------------- state ---------------- */
const G = {
  run: null, at: 'N', st: station(MAP, 'N'), room: 'arcade', walk: null, queued: null, flight: false, repairing: null, item: null, lastWin: 'N', shot: null,
  target: null, pinned: null, over: false, ending: null, started: false, fov: tune.fov, t: 0, warnT: 0, lastShot: null, animMs: 0,
};
const diff = () => kit.player ? kit.player.difficulty : DIFFICULTIES[1];

/* ---------------- the camera: standing over the ball, or walking ---------------- */
const vfov = f => (camera.aspect >= 1 ? f : Math.max(f, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(31)) / camera.aspect))));
function stancePose(fov) { const v = SCREEN ? screenView(ORIGIN, FWD) : stanceView(ORIGIN, FWD, vfov(fov), {}); const m = new THREE.Matrix4().lookAt(v.pos, v.look, UP); return { pos: v.pos, q: new THREE.Quaternion().setFromRotationMatrix(m) }; }
// The loft is the long-shot floor (Rhys's pick): a scope-like view framing the far field, not the ball at your
// feet (a lens narrow enough to make a 200 yd zombie readable can't hold both); the ball flies up into view.
function scopePose(st) {
  const d = 105, gx = st.ball[0] + st.dir[0] * d, gz = st.ball[2] + st.dir[1] * d, gy = P.groundWorld(gx, gz) - st.ball[1];
  const pos = new V3(0, 1.62, 1.5), look = new V3(0, gy + 1.2, -d);
  return { pos, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(pos, look, UP)) };
}
const viewPose = (st, fov) => (st.upper ? scopePose(st) : stancePose(fov));
// a station's stance in the park's own (world) frame
function stanceWorld(st, fov) {
  const s = viewPose(st, fov), h = THREE.MathUtils.degToRad(st.heading), qy = new THREE.Quaternion().setFromAxisAngle(UP, -h);
  return { pos: s.pos.clone().applyQuaternion(qy).add(new V3(...st.ball)), q: qy.clone().multiply(s.q) };
}
const rootQ = () => P.root.quaternion;
function camWorld() { // the camera's current pose in the park's frame
  const pos = P.toWorld(camera.position.clone()), q = rootQ().clone().invert().multiply(camera.quaternion);
  return { pos, q };
}
function setCam(posW, qW, fov) {
  camera.position.copy(P.toScene(posW.clone())); camera.quaternion.copy(rootQ()).multiply(qW);
  applyLens(camera, fitW, fitH, null); // walking, at an item or the ending: the plain lens
  camera.fov = vfov(fov); camera.updateProjectionMatrix();
}
const fovFor = st => (st.upper ? tune.loftFov : tune.fov);

/* ---------------- walking: to a window, or to an item to buy ---------------- */
// You never steer: tap the map, and the camera walks you there at head height, turning from where you are,
// crossing the room (through a door or up the stairs) and settling at the mat, or in front of the item. No cuts.
function walkTo(winId) {
  if (!G.run || G.over || !G.started) return;
  const w = windowOf(MAP, winId); if (!w) return;
  if (!G.run.open.has(w.room)) { kit.toast(w.upper ? 'Buy the stairs to reach the loft' : 'That window’s room is shut', 1700); return; }
  if (G.flight) { G.queued = { kind: 'window', id: winId }; kit.toast(`To the ${w.name.toLowerCase()} once this ball lands`, 1400); return; }
  if (!G.walk && G.at === winId) return;
  const dst = station(MAP, winId), end = stanceWorld(dst, fovFor(dst));
  if (!startWalk(dst.room, end, fovFor(dst), { kind: 'window', id: winId })) return;
  P.setFrame(dst); // the park turns to the new window now; the camera is placed from its world pose each frame
  G.st = dst;
}
function goItem(id) {
  if (!G.run || G.over || !G.started) return;
  const it = G.run.itemOf(id); if (!it) return;
  if (!G.run.open.has(it.room)) { kit.toast(it.room === 'loft' ? 'Buy the stairs to reach the loft first' : 'Open the door to the wing first', 1800); return; }
  if (it.kind === 'box' && G.run.box.at !== id) { kit.toast('The claw machine isn’t there now', 1600); return; }
  if (G.flight) { G.queued = { kind: 'item', id }; kit.toast('Once this ball lands', 1200); return; }
  if (!G.walk && G.item === id) { atItem(); return; } // standing here: open its card again
  const pose = itemPose(MAP, it), pos = new V3(...pose.pos), look = new V3(...pose.look);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(pos, look, UP));
  G.itemCam = { pos, q };
  startWalk(pose.room, { pos, q }, tune.fov, { kind: 'item', id });
}
// the walk follows a planned path round the furniture and through open doors only (paths.js); the stairs only
// when the walk needs the other floor
const planner = makePlanner(MAP);
const floorOf = room => (room === 'loft' ? 'loft' : 'ground');
function walkPoints(from, fromRoom, end, room) {
  const a = { x: from.x, z: from.z, floor: floorOf(fromRoom) }, b = { x: end.x, z: end.z, floor: floorOf(room) };
  const path = planner(a, b, new Set(G.run.doors)); if (!path) return null;
  const eye = f => MAP.floors[f] + 1.6, pts = [from.clone()];
  for (let i = 1; i < path.length - 1; i++) {
    const q = path[i], prev = path[i - 1], p = new V3(q.x, eye(q.floor), q.z), last = pts[pts.length - 1];
    // a few points along each straight leg keep the camera's curve close to it (no cutting through a corner)
    const n = q.floor === prev.floor ? Math.floor(last.distanceTo(p) / 1.6) : 0;
    for (let k = 1; k <= n; k++) pts.push(last.clone().lerp(p, k / (n + 1)));
    pts.push(p);
  }
  const last = pts[pts.length - 1], n = Math.floor(last.distanceTo(end) / 1.6);
  for (let k = 1; k <= n; k++) pts.push(last.clone().lerp(end, k / (n + 1)));
  pts.push(end.clone());
  // two points in the same place break a centripetal curve (its length goes NaN): drop repeats
  for (let i = pts.length - 2; i >= 1; i--) if (pts[i].distanceTo(pts[i - 1]) < 0.05 || pts[i].distanceTo(pts[i + 1]) < 0.05) pts.splice(i, 1);
  if (pts.length === 2 && pts[0].distanceTo(pts[1]) < 0.05) pts[1].x += 0.06;
  if (pts.length === 2) pts.splice(1, 0, pts[0].clone().lerp(pts[1], 0.5).add(new V3(0, 0.05, 0)));
  return pts;
}
function startWalk(room, end, fov1, dest) {
  stopRepair(); SH.hide(); P.boxClose();
  const from = camWorld();
  const pts = walkPoints(from.pos, G.room, end.pos, room);
  if (!pts) { kit.toast('Open the way there first', 1600); return false; }
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), len = curve.getLength();
  const quick = G.run.perks.has('quick') ? 0.5 : 1; // Quick feet halves it
  const dur = (1.3 + len / 2.6) * quick;
  G.walk = { curve, q0: from.q, q1: end.q, dur, t: 0, dest, fov0: camera.fov, fov1, len, quick };
  G.at = null; G.item = null; G.room = room;
  sv.address(false); sv.ball.visible = false;
  kit.phase = 'walk'; mapUI.hide();
  stepSfx(0);
  return true;
}
const easeIO = u => u * u * u * (u * (u * 6 - 15) + 10);
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function stepWalk(dt) {
  const W = G.walk; W.t += dt;
  const u = Math.min(1, W.t / W.dur), s = Math.min(1, Math.max(0, easeIO(u))); // the ease can land a hair past 1, off the curve's end
  const pos = W.curve.getPointAt(s), tan = W.curve.getTangentAt(Math.min(0.999, Math.max(0.001, s)));
  tan.y = 0; if (tan.lengthSq() < 1e-6) tan.set(0, 0, -1); tan.normalize();
  const qPath = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(pos, pos.clone().add(tan), UP));
  const q = W.q0.clone().slerp(qPath, sstep(0, 0.32, u)).slerp(W.q1, sstep(0.62, 1, u));
  const env = Math.sin(Math.PI * u), dist = W.len * s;
  pos.y += Math.sin(dist / 0.7 * Math.PI) * 0.03 * env; // a slight bob
  if (Math.floor(dist / 0.75) !== W.step) { W.step = Math.floor(dist / 0.75); if (u > 0.05 && u < 0.95) stepSfx(W.step); }
  setCam(pos, q, W.fov0 + (W.fov1 - W.fov0) * sstep(0.5, 1, u));
  if (u >= 1) arrive();
}
function arrive() {
  const W = G.walk; G.walk = null;
  if (W.dest.kind === 'item') { G.item = W.dest.id; atItem(); return; }
  G.at = W.dest.id; G.st = station(MAP, W.dest.id); G.lastWin = G.at;
  sv.address(false);
  if (!G.over) { kit.phase = 'aim'; G.pinned = null; updateTarget(true); }
}
// after buying (or Back), the view swings to the window of the room you're in
// Rhys (10 December): after Back (or a buy) don't walk all the way to a window far away. If a window in this room
// is a few steps off, turn and go to it; otherwise stay here, and the map takes you on.
function leaveItem() {
  const it = G.item ? G.run.itemOf(G.item) : null; SH.hide(); P.boxClose();
  if (G.run && G.run.box.offer && it && it.kind === 'box') { G.run.leave(); syncBox(); }
  if (!it) return;
  const here = camWorld().pos;
  let best = null, bl = 11;
  for (const w of MAP.windows.filter(o => o.room === it.room)) {
    const st = station(MAP, w.id), end = stanceWorld(st, fovFor(st)).pos, pts = walkPoints(here, G.room, end, st.room);
    if (!pts) continue; let l = 0; for (let i = 1; i < pts.length; i++) l += pts[i].distanceTo(pts[i - 1]);
    if (l < bl) { bl = l; best = w.id; }
  }
  if (best) { walkTo(best); return; }
  kit.phase = 'shop';
  kit.setPrompt(`<span class="kick">${titleOf(it)}</span><span class="big">Tap the map</span><span class="sub">to go to a window or buy something else</span>`);
}

/* ---------------- buying ---------------- */
const fmtP = n => `${fmt(n)} points`;
function atItem() {
  const run = G.run, it = run.itemOf(G.item); if (!it) return;
  kit.phase = 'shop';
  kit.setPrompt(`<span class="kick">${it.room === 'loft' ? 'The loft' : it.room === 'wing' ? 'The wing' : 'Arcade floor'}</span><span class="big">${titleOf(it)}</span><span class="sub">zombies keep coming while you shop</span>`);
  showCard();
  // asked for by voice ("Caddie, fire ball"): buy it on arrival, as if Buy were tapped
  if (G.voiceBuy === it.id) { G.voiceBuy = null; if (run.offer(it.id).ok) buyItem(); else kit.toast(run.offer(it.id).why || 'Not enough points', 1800); }
}

/* ---------------- voice commands (src/voice/commands.js) ---------------- */
const wake = createWake();
// Rhys (10 December 2026): get around and buy without touching the phone. A heard command after the call word
// does what the matching tap would: walk to a window, go to an item and buy it, switch balls, repair, re-arm, take
// or leave the claw's ball, start the next round. The recognizer (src/voice/listen.js) hands commands here.
function voiceCommand(c) {
  const run = G.run; if (!run || !c || G.over || !G.started) return false;
  const go = (id, buy) => { const it = run.itemOf(id); if (!it) return false; G.voiceBuy = buy ? id : null; goItem(id); return true; };
  switch (c.act) {
    case 'window': walkTo(c.win); return true;
    case 'ball': {
      const k = run.slots.findIndex(sl => sl && sl.ball === c.ball && sl.left > 0);
      if (k >= 0 && !c.buy) { run.select(k); SH.renderBalls(run); updateTarget(true); kit.toast(`${BALLS[c.ball].name} in hand`, 1200); return true; }
      return go('m-' + c.ball, true);
    }
    case 'item': {
      let id = c.item;
      if (id === 'box') id = run.box.at;
      else if (id === 'door:A') id = 'door-A';
      else if (id === 'door:loft') id = run.open.has('loft') ? null : (G.room === 'wing' ? 'door-C' : 'door-B');
      if (!id) { kit.toast('The loft is open', 1400); return false; }
      return go(id, true);
    }
    case 'buy': if (G.item && kit.phase === 'shop') { buyItem(); return true; } return false;
    case 'take': if (G.item && run.box.offer) { takeBox(); return true; } return false;
    case 'leave': if (G.item) { leaveItem(); return true; } return false;
    case 'repair': startRepair(); return true;
    case 'rearm': startRearm(); return true;
    case 'standard': run.select(-1); SH.renderBalls(run); updateTarget(true); return true;
    case 'slot1': case 'slot2': { const k = c.act === 'slot1' ? 0 : 1; if (run.slots[k] && run.select(k)) { SH.renderBalls(run); updateTarget(true); return true; } return false; }
    case 'next': if (!Z.next.hidden) { Z.next.click(); return true; } return false;
    default: kit.toast(`Didn’t catch that${c.heard ? `: “${c.heard}”` : ''}`, 1600); return false;
  }
}
function titleOf(it) {
  if (it.kind === 'machine') return `${BALLS[it.ball].name} ball`;
  if (it.kind === 'perk') return PERKS[it.perk].name;
  if (it.kind === 'controls') return 'Ride controls';
  if (it.kind === 'door') return it.name;
  if (it.kind === 'box') return 'Claw machine';
  if (it.kind === 'upgrade') return 'High striker';
  return it.id;
}
function showCard() {
  const run = G.run, it = run.itemOf(G.item); if (!it || kit.phase !== 'shop') return;
  const o = run.offer(G.item), buy = o.ok ? () => buyItem() : null, price = o.price ? fmt(o.price) : '';
  if (it.kind === 'machine') {
    const b = BALLS[it.ball], slotGoes = o.replaces != null && run.slots[o.replaces] ? `<b>Replaces</b> your ${ballLabel(run.slots[o.replaces].ball, run.slots[o.replaces].up)}` : '';
    SH.show({ title: `${b.name} ball`, color: b.color, what: b.what, lines: [`A sleeve of <b>${b.sleeve + (run.perks.has('sleeves') ? 1 : 0)}</b>${run.perks.has('sleeves') ? ' (one more with Full sleeves)' : ''}${o.restock ? ' · restock at half price' : ''}`, slotGoes].filter(Boolean), buy, buyLabel: `${o.verb} · ${price}`, why: o.why });
  } else if (it.kind === 'perk') {
    const P2 = PERKS[it.perk];
    SH.show({ title: P2.name, color: P2.color, what: P2.what, lines: [`Perks held: <b>${run.perks.size}</b> of 4`], buy, buyLabel: `Buy · ${price}`, why: o.why });
  } else if (it.kind === 'door') {
    const to = MAP.doors.find(d => d.id === it.door).to;
    const what = to === 'wing' ? 'Opens the wing: the Ferris wheel and Coaster windows, two more ball machines, Thick boards. Its two fields come alive from the next round.' : 'Opens the loft: the long-shot floor. You see to the far end of the Midway and the Ferris wheel field through a scope; nothing can climb in up there.';
    SH.show({ title: it.name, color: '#e8d0a0', what, buy, buyLabel: `Open · ${price}`, why: o.why });
  } else if (it.kind === 'box') {
    if (o.taking) { const b = BALLS[o.taking]; const rep2 = run.slots.every(Boolean) ? `Replaces your ${ballLabel(run.slots[run.hand >= 0 ? run.hand : 0].ball, run.slots[run.hand >= 0 ? run.hand : 0].up)}` : 'Goes in your empty slot';
      SH.show({ title: b.name, color: b.color, what: b.what, lines: [`A sleeve of <b>${b.sleeve}</b> · ${rep2} · the box gives no refills`], buy: () => takeBox(), buyLabel: 'Take it', back: 'Leave it' });
      return; }
    SH.show({ title: 'Claw machine', color: '#c86aff', what: 'A random special ball, from the seven you can only get here (Ray ball, Nuke, Seeker, Arc ball, Black hole, Sentry, Lure). It might give a Cluster or a Skipper. After four pulls it moves to another of its spots.', lines: [`Pulls here: <b>${run.box.pulls}</b> of ${run.tune.boxMoves}`], buy, buyLabel: `Pull · ${price}`, why: o.why });
  } else if (it.kind === 'controls') { // the ride controls: a lever per ride; re-arm one that has run
    const rides = Object.values(run.rides);
    SH.show({ title: 'Ride controls', color: '#8aff8a', what: 'Land a ball within 8 yd of a ride out in the park and it runs once, clearing the zombies near it (the coaster train sweeps its whole field). Re-arm one here when it has run.',
      lines: [rides.map(Rd => `${Rd.name} <b style="color:${Rd.armed ? '#8aff8a' : '#ff8a6a'}">${Rd.armed ? 'ready' : 'spent'}</b>`).join(' · ')],
      buttons: rides.filter(Rd => !Rd.armed).map(Rd => ({ label: `Re-arm the ${Rd.name.toLowerCase()} · ${fmt(run.tune.rideCost)}`, fn: run.points >= run.tune.rideCost ? () => buyItem(Rd.id) : null })),
      buyLabel: 'Every ride is ready', why: rides.some(Rd => !Rd.armed) && run.points < run.tune.rideCost ? `You need ${fmt(run.tune.rideCost)} points` : '' });
  } else if (it.kind === 'upgrade') {
    const S = run.hand >= 0 ? run.slots[run.hand] : null;
    SH.show({ title: 'High striker', color: '#ffd257', what: S ? `Upgrades the ball in your hand: ${BALLS[S.ball].name} becomes ${BALLS[S.ball].name}+. A full sleeve with one more ball, and a quarter as much again of its effect.` : 'Upgrades the special ball in your hand: a full sleeve with one more ball, and a quarter as much again of its effect. Pick a special ball in your sleeve box first.', buy, buyLabel: `Upgrade · ${price}`, why: o.why });
  }
}
function buyItem(opt = null) {
  const run = G.run, it = run.itemOf(G.item), res = run.buy(G.item, opt);
  if (!res.ok) { kit.toast(res.why || 'Not now', 1500); showCard(); return; }
  syncStats(); SH.renderBalls(run); SH.renderPerks(run);
  kit.sfx.tone(520, { len: 0.12, vol: 0.2, type: 'square' }); kit.sfx.tone(780, { len: 0.18, vol: 0.18, type: 'square', t: 0.1 });
  if (it.kind === 'box') { revealBox(res.offer); return; }
  if (it.kind === 'machine') kit.splash(res.restock ? 'RESTOCKED' : `${BALLS[it.ball].name.toUpperCase()} BALL`, { sub: res.replaced ? `replaces your ${BALLS[res.replaced].name}` : `${run.slots[run.hand].left} in the sleeve` });
  else if (it.kind === 'perk') { kit.splash(PERKS[it.perk].name.toUpperCase(), { gold: true, sub: PERKS[it.perk].what }); if (it.perk === 'thick') for (const w of MAP.windows) if (!w.upper) P.setBoards(w.id, run.windows[w.id].boards, run.windows[w.id].max); }
  else if (it.kind === 'door') { P.openDoor(it.door); burst({ len: 0.6, freq: 300, q: 1, vol: 0.5, type: 'lowpass' }); burst({ len: 0.25, freq: 1400, q: 2, vol: 0.3, t: 0.15 }); kit.splash(it.door === 'A' ? 'THE WING IS OPEN' : 'THE LOFT IS OPEN', { sub: it.door === 'A' ? 'two more windows to hold' : 'the long-shot floor' }); }
  else if (it.kind === 'controls') { P.rides[res.ride].setArmed(true); burst({ len: 0.5, freq: 160, q: 2, vol: 0.4, type: 'lowpass' }); burst({ len: 0.2, freq: 2400, q: 3, vol: 0.2, t: 0.2 }); kit.splash(`${run.rides[res.ride].name.toUpperCase()} READY`, { sub: 'land within 8 yd of it' }); }
  else if (it.kind === 'upgrade') { P.strike(); kit.sfx.tone(1320, { len: 0.8, vol: 0.25, type: 'sine', t: 0.5 }); kit.splash(`${ballLabel(res.ball, true).toUpperCase()}`, { gold: true, sub: 'upgraded' }); }
  setTimeout(() => { if (G.item === it.id && kit.phase === 'shop') leaveItem(); }, it.kind === 'upgrade' ? 1600 : 900);
}
// the claw machine: the claw drops, the display spins through the balls and lands on one; take it or leave it
function revealBox(ball) {
  const names = Object.keys(BALLS).filter(k => k !== 'standard'), seq = [];
  for (let i = 0; i < 16; i++) { const k = names[(i * 5 + Math.floor(Math.random() * 3)) % names.length]; seq.push({ name: BALLS[k].name, color: BALLS[k].color }); }
  seq.push({ name: BALLS[ball].name, color: BALLS[ball].color, sub: BALLS[ball].box ? 'from the claw' : 'a dud…' });
  SH.hide(); kit.phase = 'shop';
  P.boxReveal(seq, 4, () => kit.sfx.tick());
  burst({ len: 1.4, freq: 900, q: 6, vol: 0.12, slide: 0.5 });
  setTimeout(() => { if (G.item && G.run.box.offer === ball) { kit.sfx.tone(ball === 'cluster' || ball === 'skipper' ? 220 : 880, { len: 0.4, vol: 0.25, type: 'triangle' }); showCard(); } }, 4100);
}
function takeBox() {
  const run = G.run, res = run.take(); if (!res.ok) return;
  SH.renderBalls(run); P.boxClose(); syncBox();
  kit.splash(BALLS[res.took].name.toUpperCase(), { gold: !!BALLS[res.took].box, sub: 'in your hand' });
  setTimeout(() => { if (kit.phase === 'shop') leaveItem(); }, 800);
}
function syncBox() { P.setBox(G.run.box.at); }
let cardKey = '';
function refreshCard() { // the price turns affordable (or not) while you stand there
  if (kit.phase !== 'shop' || !G.item || !SH.open) return;
  const o = G.run.offer(G.item), k = `${G.item}|${o.ok}|${o.verb}|${o.price}`; if (k === cardKey) return; cardKey = k; showCard();
}

/* ---------------- shots and blasts ---------------- */
const simScene = b => simulate(b, { groundAt: P.groundAt, surfaceAt: P.surfaceAt });
const toolShot = makeToolShot(simScene, CLUBS);
kit.aimLine({ world: { renderer, scene, camera }, view: sv, sim: simScene, ideal: s => { const t = s.target || aimPoint(); return t ? toolShot(t, { ...s, ideal: true }).ball : null; } });
kit.on('hit', s => launch(s.ball, 'Sim'));
kit.on('ideal', s => launch(s.ball, 'Ideal'));
kit.live(shot => launch(shot, 'R10'), () => !!G.at && !G.walk && !G.over && !G.repairing);

// a glow round the ball in flight when it's a special one
const ballGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: FX.spark, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
ballGlow.visible = false; ballGlow.renderOrder = 6; scene.add(ballGlow);
const wv = v => P.toWorld(new V3(v[0], v[1], v[2]));

// Every ball explodes where it lands except where it says otherwise (balls.js): the Cluster and the Seeker split
// at the top, the Skipper goes off on its next two bounces too, the Mine and the Sentry stay, the Ray ball fires
// lasers at what it flies near, Freeze, the Lure and the Black hole don't blast at all.
function launch(ball, src) {
  if (!G.run || G.over || !G.at || G.walk) return;
  stopRepair();
  kit.phase = 'flight'; G.flight = true;
  const run = G.run, use = run.useBall(), B = BALLS[use.ball], up = use.up;
  SH.renderBalls(run);
  const r = simScene(ball);
  const li = r.pts.findIndex(p => p.phase !== 'flight'), landIdx = li < 0 ? r.pts.length - 1 : li;
  const whole = use.ball === 'skipper' || use.ball === 'mine';
  const pts = whole ? r.pts : r.pts.slice(0, landIdx + 1); // most explode where they land
  sv.tracerColor(B.tracer);
  const fl = sv.fly({ ...r, pts });
  const mph = ball.Speed || 0, st = G.st;
  let apex = 0; for (let i = 1; i <= landIdx; i++) if (pts[i].p[1] > pts[apex].p[1]) apex = i;
  const S = G.shot = {
    ball: use.ball, up, B, src, mph, carry: r.carry, blastYd: blastYd(mph, run.tune, diff().blast), fl,
    from: { x: st.ball[0], z: st.ball[2] }, apexT: pts[apex].t, landT: pts[landIdx].t, landW: wv(pts[landIdx].p), split: false, pending: 1,
    tally: { kills: 0, pts: 0, longest: 0, direct: 0, fired: [], note: '' }, bounces: [],
  };
  S.aim = playAim(S.from); // play data: what this swing was at
  if (whole) { // the Skipper's next bounces: where it touches down again after landing
    for (let i = landIdx + 1; i < pts.length - 1 && S.bounces.length < eff(B.n || 3, up, true) - 1; i++) {
      const p = pts[i], a = pts[i - 1], c = pts[i + 1], gy = P.groundAt(p.p[0], p.p[2]);
      if (p.p[1] - gy < 0.08 && a.p[1] >= p.p[1] && c.p[1] > p.p[1] + 0.005 && (!S.bounces.length || p.t - S.bounces[S.bounces.length - 1].t > 0.25)) S.bounces.push({ t: p.t, p: p.p, done: false });
    }
  }
  ballGlow.visible = use.ball !== 'standard'; ballGlow.material.color.set(B.color);
  kit.sfx.tone(160, { len: 0.08, vol: 0.25, type: 'triangle' }); kit.sfx.noise(0.08, 3000, 0.5);
  if (use.ball === 'ray') burst({ len: 0.5, freq: 2400, q: 8, vol: 0.12, slide: 0.4 });
  fl.onLand = () => landed(S);
  fl.onDone = () => { if (use.ball === 'mine') layMine(S); if (whole) done(S); };
}
// per frame while a ball flies: the Ray ball's lasers, the Cluster's and the Seeker's split, the Skipper's bounces
function stepShot() {
  const S = G.shot; if (!S || !S.fl) return;
  const run = G.run, t = S.fl.t, bw = P.toWorld(sv.ball.position.clone());
  if (sv.ball.visible) { ballGlow.position.copy(sv.ball.position); const d = camera.position.distanceTo(sv.ball.position); ballGlow.scale.setScalar(Math.max(0.35, d * 0.022)); }
  if (S.ball === 'ray' && !S.fl.landed) {
    const hits = rayHits(run.zombies, bw, eff(S.B.r, S.up) * YD, P.floorAt).slice(0, 3);
    for (const z of hits) {
      z.zapped = true; const chest = new V3(z.x, P.floorAt(z.x, z.z) + 1.25, z.z);
      FX.laser(bw.clone(), chest, 0xff2a6a);
      const res = run.killZombies([z], S.from, 'ray'); for (const b of res.bursts || []) bloat(b);
      for (const k of res.kills) horde.kill(k.z, bw, 90, { mark: FX.ember(0xff4a8a) });
      tally(S, res);
      burst({ len: 0.18, freq: 3200, q: 6, vol: 0.18, slide: 0.25, pan: (Math.random() - 0.5) });
    }
  }
  if ((S.ball === 'cluster' || S.ball === 'seeker') && !S.split && t >= S.apexT) split(S, bw);
  for (const b of S.bounces) if (!b.done && t >= b.t) { b.done = true; const at = wv(b.p); at.y = P.groundWorld(at.x, at.z); blastHere(S, at, S.blastYd * (S.up ? 1.3 : 1) * YD, { traps: true }); }
}
function split(S, bw) {
  S.split = true; sv.ball.visible = false; ballGlow.visible = false;
  const run = G.run, left = Math.max(0.6, (S.landT - S.apexT) * 0.85), land = S.landW;
  burst({ len: 0.25, freq: 1500, q: 2, vol: 0.3 }); FX.particles(bw, { n: 40, colors: [S.B.color, 0xffffff], speed: 4, up: 1, size: 0.9, life: 0.6, gravity: 2 });
  if (S.ball === 'cluster') {
    const dx = land.x - S.from.x, dz = land.z - S.from.z, dl = Math.hypot(dx, dz) || 1, n = eff(S.B.n, S.up, true);
    const spread = n === 5 ? S.B.spread : null;
    const pts = clusterPoints({ x: land.x, z: land.z }, [dx / dl, dz / dl], dl, { n, ...(spread ? { spread } : {}) });
    S.pending += pts.length;
    pts.forEach((p, i) => {
      const to = new V3(p.x, P.groundWorld(p.x, p.z), p.z);
      FX.mini(bw.clone(), to, left * (0.85 + i * 0.06), S.B.color, at => { blastHere(S, at, Math.max(3, S.blastYd * S.B.k) * YD, { traps: false, cause: 'cluster' }); done(S); }, { arc: 3 });
    });
  } else { // the Seeker: darts at the nearest zombies to where it was going
    const n = eff(S.B.n, S.up, true), targets = seekerTargets(run.zombies, land, { n, reachM: eff(S.B.reach, S.up) * YD });
    S.pending += n;
    for (let i = 0; i < n; i++) {
      const z = targets[i % Math.max(1, targets.length)];
      const spot = new V3(land.x + (Math.random() - 0.5) * 8, 0, land.z + (Math.random() - 0.5) * 8); spot.y = P.groundWorld(spot.x, spot.z);
      const homing = () => (z && z.state !== 'dead' ? new V3(z.x, P.floorAt(z.x, z.z) + 1.1, z.z) : null);
      FX.mini(bw.clone(), z ? homing : spot, 0.9 + i * 0.12, S.B.color, at => {
        if (z && z.state !== 'dead') { const res = run.killZombies([z], S.from, 'seeker'); for (const b of res.bursts || []) bloat(b); for (const k of res.kills) { horde.kill(k.z, at, 6); FX.blood(at); } tally(S, res); }
        at.y = P.groundWorld(at.x, at.z); blastHere(S, at, S.B.r * YD, { traps: false, cause: 'seeker', small: true });
        done(S);
      }, { arc: 2 });
    }
  }
  burst({ len: 0.6, freq: 700, q: 1, vol: 0.2, type: 'lowpass' });
}
function landed(S) {
  ballGlow.visible = false;
  const run = G.run, at = S.landW.clone(); at.y = P.groundWorld(at.x, at.z);
  const B = S.B, up = S.up, base = S.blastYd * YD;
  if (S.ball === 'cluster' || S.ball === 'seeker') { if (!S.split) split(S, at); sv.ball.visible = false; done(S); return; }
  if (S.ball !== 'skipper' && S.ball !== 'mine') sv.ball.visible = false;
  switch (S.ball) {
    case 'freeze': {
      const r = eff(B.r, up) * YD, secs = eff(B.secs, up), hit = run.freeze(at, r, secs);
      FX.freezeBurst(at, r); burst({ len: 1.2, freq: 5000, q: 0.8, vol: 0.3, type: 'highpass' }); burst({ len: 0.5, freq: 900, q: 3, vol: 0.2, slide: 2 });
      S.tally.note = hit.length ? `${hit.length} frozen for ${Math.round(secs)} s` : 'Nothing caught in the ice';
      // the window's contraption still fires if the ball lands on it
      const res = run.blast(at, 0.01, S.from); for (const f of res.fired) fireTrap(f); handleTrapKills(res); tally(S, res);
      break;
    }
    case 'fire': {
      blastHere(S, at, base * 0.55, {});
      const r = Math.max(B.r, S.blastYd * 0.6) * (up ? 1.25 : 1) * YD;
      run.addZone('fire', { x: at.x, z: at.z, r, t: eff(B.secs, up), from: S.from });
      burst({ len: 1.6, freq: 400, q: 0.7, vol: 0.45, type: 'lowpass' });
      S.tally.note = `Burning for ${Math.round(eff(B.secs, up))} s`;
      break;
    }
    case 'lure': {
      run.addZone('lure', { x: at.x, z: at.z, r: eff(B.r, up) * YD, t: eff(B.secs, up), field: run.fieldAt(at.x, at.z), from: S.from });
      const res = run.blast(at, 0.01, S.from); for (const f of res.fired) fireTrap(f); handleTrapKills(res);
      S.tally.note = `Calling them in for ${Math.round(eff(B.secs, up))} s`;
      lureBeep(eff(B.secs, up));
      break;
    }
    case 'hole': {
      run.addZone('hole', { x: at.x, z: at.z, r: eff(B.r, up) * YD, t: eff(B.secs, up), from: S.from });
      const res = run.blast(at, 0.01, S.from); for (const f of res.fired) fireTrap(f); handleTrapKills(res);
      burst({ len: 2.5, freq: 80, q: 2, vol: 0.5, type: 'lowpass', slide: 0.5 });
      S.tally.note = 'Pulling them together: hit them now';
      break;
    }
    case 'sentry': {
      run.addZone('sentry', { x: at.x, z: at.z, range: eff(B.range, up) * YD, every: B.every, t: eff(B.secs, up), from: S.from });
      const res = run.blast(at, 0.01, S.from); for (const f of res.fired) fireTrap(f); handleTrapKills(res);
      burst({ len: 0.3, freq: 1200, q: 4, vol: 0.25 }); S.tally.note = `Sentry up for ${Math.round(eff(B.secs, up))} s`;
      break;
    }
    case 'nuke': blastHere(S, at, eff(B.r, up) * YD, { nuke: true }); break;
    case 'arc': {
      blastHere(S, at, base, {});
      const chain = arcChain(run.zombies, at, { n: eff(B.n, up, true), startM: base + B.start * YD, hopM: B.hop * YD });
      if (chain.length) {
        FX.lightning([at.clone().setY(at.y + 1), ...chain.map(z => new V3(z.x, P.floorAt(z.x, z.z) + 1.2, z.z))]);
        const res = run.killZombies(chain, S.from, 'arc'); for (const b of res.bursts || []) bloat(b); for (const k of res.kills) horde.kill(k.z, at, 30, { mark: FX.ember(0x9adcff) }); tally(S, res);
        for (let i = 0; i < 4; i++) burst({ len: 0.15, freq: 3500, q: 1, vol: 0.25, type: 'highpass', t: i * 0.08 });
      }
      break;
    }
    case 'mine': return; // it rolls on and waits where it stops
    default: blastHere(S, at, S.ball === 'skipper' && up ? base * 1.3 : base, { traps: true });
  }
  if (S.ball !== 'skipper') done(S);
}
function layMine(S) {
  const run = G.run, p = sv.ball.position.clone(), at = P.toWorld(p); sv.ball.visible = false;
  run.addZone('mine', { x: at.x, z: at.z, trig: eff(S.B.trig, S.up) * YD, r: eff(S.B.r, S.up) * YD, t: Infinity, from: S.from });
  kit.sfx.tone(980, { len: 0.08, vol: 0.2, type: 'square' }); S.tally.note = 'Mine set: it waits for one to walk over it';
  done(S);
}
function lureBeep(secs) { for (let i = 0; i < secs * 2; i++) kit.sfx.tone(1100 + (i % 2) * 220, { len: 0.06, vol: 0.12, type: 'square', t: i * 0.5 }); }
// one explosion: the run's blast, the effect, bodies, and the shot's tally
function blastHere(S, at, rM, { traps = true, cause = 'blast', nuke = false, small = false } = {}) {
  const run = G.run;
  const res = run.blast({ x: at.x, z: at.z }, rM, S.from, { traps, cause, sure: nuke });
  FX.explosion(at, rM, nuke ? { nuke: true } : S.ball === 'standard' ? {} : { sparks: [S.B.color, 0xffb040], color: new THREE.Color(S.B.color).lerp(new THREE.Color(0xffb050), 0.45).getHex(), ring: new THREE.Color(S.B.color).lerp(new THREE.Color(0xffffff), 0.4).getHex() }); // the blast in the ball's colour, like its sleeve and tracer
  if (nuke) { Z.flash.style.transition = 'none'; Z.flash.style.background = 'rgba(255,240,200,0.9)'; Z.flash.style.opacity = 0.9; requestAnimationFrame(() => { Z.flash.style.transition = 'opacity 1.6s'; Z.flash.style.opacity = 0; setTimeout(() => { Z.flash.style.background = ''; }, 1700); }); burst({ len: 3, freq: 60, q: 0.7, vol: 0.9, type: 'lowpass' }); }
  else if (!small) kit.sfx.boom(); else burst({ len: 0.25, freq: 600, q: 1, vol: 0.3, type: 'lowpass' });
  for (const f of res.fired) fireTrap(f);
  for (const f of res.rides || []) fireRide(f);
  handleTrapKills(res, at, rM);
  tally(S, res);
  return res;
}
function handleTrapKills(res, at, rM) {
  for (const b of res.bursts || []) bloat(b);
  for (const k of res.kills) {
    if (k.trap) { const w = windowOf(MAP, k.trap); horde.kill(k.z, { x: w.at[0], z: w.at[1] }, 7); }
    else if (k.ride) { const Rd = G.run.rides[k.ride]; horde.kill(k.z, { x: Rd.xz[0], z: Rd.xz[1] }, 30); }
    else if (k.cause === 'burst') horde.kill(k.z, k.z, 6, { mark: FX.ember(0x9adc5a) });
    else horde.kill(k.z, at || k.z, rM || 6);
    FX.blood(new V3(k.z.x, P.floorAt(k.z.x, k.z.z) + 1.2, k.z.z));
  }
}
// a Bloater bursting: a green cloud and what was inside it
function bloat(b) {
  const at = new V3(b.x, P.floorAt(b.x, b.z) + 1.2, b.z);
  FX.particles(at, { n: 90, colors: [0x6a8a2a, 0x8aaa3a, 0x3a4a10], speed: 7, up: 6, size: 2.2, life: 2.2, gravity: 1, isAdd: false });
  FX.particles(at, { n: 50, colors: [0x6a0808, 0x4a0404, 0x5a5a10], speed: 6, up: 7, size: 0.6, life: 1.4, gravity: 14, isAdd: false });
  FX.light(0x9adc5a, at, 6, 0.4);
  burst({ len: 0.5, freq: 220, q: 1.2, vol: 0.5, type: 'lowpass' }); burst({ len: 0.3, freq: 900, q: 2, vol: 0.25, t: 0.05 });
}
// a ride runs (Rhys's rides as traps): it clears what's near it
const RIDE_WORD = { swing: 'SWING RIDE!', carousel: 'CAROUSEL!', wheel: 'FERRIS WHEEL!', coaster: 'RUNAWAY TRAIN!' };
function fireRide(f) {
  const Rd = G.run.rides[f.id]; P.rides[f.id].fire();
  kit.splash(RIDE_WORD[f.kind] || f.name.toUpperCase(), { gold: true, sub: f.kills ? `${f.kills} cleared` : f.name });
  const at = new V3(Rd.xz[0], P.floorAt(Rd.xz[0], Rd.xz[1]) + 2, Rd.xz[1]);
  FX.particles(at, { n: 80, colors: [0xffe0a0, 0xffb040, 0xffffff], speed: 10, up: 8, size: 1.2, life: 1.4, gravity: 10 });
  FX.light(0xffd080, at, 12, 1.2);
  for (let i = 0; i < 6; i++) burst({ len: 0.25, freq: 900 + i * 180, q: 6, vol: 0.18, t: i * 0.12, slide: 1.4 });
  burst({ len: 2.5, freq: 140, q: 1, vol: 0.45, type: 'lowpass' });
}
function tally(S, res) {
  const T = S.tally;
  for (const k of res.kills) { T.kills++; T.longest = Math.max(T.longest, k.distYd); if (k.direct) T.direct++; }
  T.pts += res.pts; if (res.fired) T.fired.push(...res.fired);
  countKills(res.kills); if (res.pts) { floatPts(res.pts); syncStats(); }
}
function countKills(kills) {
  if (!kills.length) return;
  kit.stat('kills', kills.length); kit.statMax('bestBlast', kills.length);
  const lk = kills.filter(k => k.distYd >= POINTS.farYd).length, dk = kills.filter(k => k.direct).length;
  if (lk) kit.stat('longKills', lk); if (dk) kit.stat('directs', dk);
}
// a shot's pieces are all down: the result card, then back to aiming
function done(S) {
  if (--S.pending > 0 || S.finished) return;
  S.finished = true;
  const run = G.run, T = S.tally, n = T.kills;
  if (n >= 4) kit.splash(`${n} DOWN`, { gold: true, sub: `+${T.pts}` });
  else if (n && T.longest >= POINTS.farYd) kit.splash('LONG SHOT', { sub: `${Math.round(T.longest)} yd · +${T.pts}` });
  else if (n && !T.fired.length) kit.toast(`<b>${n}</b> ${n === 1 ? 'kill' : 'kills'} · <b>+${T.pts}</b>${T.direct ? ' · right on one' : ''}`, 2200);
  else if (!n && !T.note && !T.fired.length) {
    const near = run.zombies.filter(z => z.state !== 'dead').reduce((m, z) => Math.min(m, Math.hypot(z.x - S.landW.x, z.z - S.landW.z)), Infinity), rM = S.blastYd * YD;
    if (near < rM + 6 * YD) kit.soClose(Math.max(0.1, (near - rM) / YD));
  }
  syncStats();
  { const a = S.aim || {}, rM = S.blastYd * YD, near = run.zombies.filter(z => z.state !== 'dead').reduce((m, z) => Math.min(m, Math.hypot(z.x - S.landW.x, z.z - S.landW.z)), Infinity);
    const pd = blastRecord({ target: a.target, threatYd: a.threatYd, land: { x: S.landW.x, z: S.landW.z }, from: S.from, kills: n, direct: T.direct > 0, blastYd: S.blastYd, ball: S.ball, up: S.up,
      missYd: !n && isFinite(near) ? Math.max(0, near - rM) / YD : null, extra: { points: T.pts, longest: Math.round(T.longest), traps: T.fired.length, window: a.window, round: run.round } });
    kit.record(pd.ask, pd.outcome); }
  kit.showResult(`
    <div class="top"><span class="lbl">${kit.player.name} · ${S.src} · <span style="color:${S.B.color}">${S.ball === 'standard' ? 'Standard' : ballLabel(S.ball, S.up)}</span></span><span class="pts ${T.pts ? '' : 'zero'}">${T.pts ? '+' + T.pts : '0'}</span></div>
    <div class="items"><span><b>${n}</b> ${n === 1 ? 'kill' : 'kills'}${n ? ` · longest <b>${Math.round(T.longest)}</b> yd` : ''}</span>
    ${T.direct ? '<span><b>Right on one</b> · +40</span>' : ''}${T.note ? `<span>${T.note}</span>` : ''}</div>
    <div class="meta"><span>Blast <b>${S.blastYd.toFixed(1)} yd</b></span><span><b>${Math.round(S.mph)}</b> mph</span><span><b>${Math.round(S.carry)}</b> yd carry</span></div>`);
  setTimeout(() => {
    if (G.shot !== S) return; // a new run (or shot) since: this one's long gone
    G.flight = false; G.shot = null; sv.tracerColor(BALLS.standard.tracer);
    if (G.over) return;
    if (G.queued) { const q = G.queued; G.queued = null; if (q.kind === 'item') goItem(q.id); else walkTo(q.id); return; }
    if (G.at) { sv.address(false); kit.phase = 'aim'; updateTarget(true); }
  }, 1300);
}

/* ---------------- a window's contraption fires ---------------- */
const TRAP_WORD = { breaker: 'BREAKER!', gas: 'GAS JETS', gondola: 'GONDOLA DROP', car: 'RUNAWAY CAR' };
function fireTrap(f) {
  const T = P.traps[f.win], w = windowOf(MAP, f.win); if (!T) return;
  T.fire();
  const [hx, hz] = facing(w.heading);
  FX.sweep(new V3(w.at[0] + hx * 2, P.groundWorld(w.at[0] + hx * 2, w.at[1] + hz * 2), w.at[1] + hz * 2), G.run.tune.killYd * YD, { breaker: 0x9ad4ff, gas: 0xff9a40, gondola: 0xff6a5a, car: 0xffd060 }[f.kind]);
  kit.splash(TRAP_WORD[f.kind], { gold: true, sub: f.kills ? `${f.kills} cleared within ${G.run.tune.killYd} yd of the ${w.name.toLowerCase()}` : `the ${w.name.toLowerCase()} is clear to ${G.run.tune.killYd} yd` });
  const pan = panOf(f.win);
  if (f.kind === 'breaker') {
    FX.light(0x8ccaff, new V3(w.at[0] + facing(w.heading)[0], MAP.floors.ground - 2, w.at[1] + facing(w.heading)[1]), 10, 1.4);
    for (let i = 0; i < 9; i++) burst({ len: 0.12 + Math.random() * 0.2, freq: 2500 + Math.random() * 3000, q: 0.8, vol: 0.32, pan, t: i * 0.15 + Math.random() * 0.08, type: 'highpass' });
    burst({ len: 1.5, freq: 120, q: 8, vol: 0.25, pan });
  } else if (f.kind === 'gas') { burst({ len: 2.2, freq: 500, q: 0.6, vol: 0.5, pan, type: 'lowpass' }); burst({ len: 0.4, freq: 1800, q: 1, vol: 0.2, pan }); }
  else if (f.kind === 'gondola') { burst({ len: 0.3, freq: 3000, q: 2, vol: 0.2, pan }); burst({ len: 0.9, freq: 140, q: 1, vol: 0.7, pan, t: 0.6, type: 'lowpass' }); }
  else if (f.kind === 'car') { burst({ len: 1.6, freq: 260, q: 2, vol: 0.4, pan, type: 'lowpass' }); burst({ len: 0.5, freq: 200, q: 1, vol: 0.6, pan, t: 0.5, type: 'lowpass' }); }
}

/* ---------------- aiming help: the pack you're aiming at, and its yardage ---------------- */
// rings under the packs in view (a subtle highlight) and a marker over the one you're aiming at
// a ring on the ground can't be seen edge-on at 150 yd, so the highlight is a soft halo standing round the pack,
// never smaller than a thumbnail on screen
const haloTex = (() => { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const g = cv.getContext('2d'); const gr = g.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(255,220,140,0.55)'); gr.addColorStop(0.55, 'rgba(255,200,110,0.22)'); gr.addColorStop(1, 'rgba(255,190,100,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();
const rings = Array.from({ length: 8 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, fog: false })); m.visible = false; m.renderOrder = 4; m.userData.halo = true; P.root.add(m); return m; });
const chevron = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.2, 4), new THREE.MeshBasicMaterial({ color: 0xffc860, toneMapped: false, transparent: true, opacity: 0.85 }));
chevron.rotation.x = Math.PI; chevron.visible = false; P.root.add(chevron);
function aimPoint() { // the target in the scene's frame, led for the flight (for auto-aim and simulated shots)
  if (!G.target) return null;
  if (atWindow(G.target)) { const W = G.run.windows[G.at]; if (!W || !W.trap) return null; const v = P.toScene(new V3(W.trap.xz[0], 0, W.trap.xz[1])); return { x: v.x, z: v.z }; }
  const l = leadPoint(G.target), v = P.toScene(new V3(l.x, P.groundWorld(l.x, l.z), l.z));
  return { x: v.x, z: v.z };
}
const atWindow = t => t && t.zs.every(z => z.state === 'window');
// play data: the target a swing was at (the led pack, or the window's contraption) and the nearest threat, park metres
function playAim(from) {
  const live = G.run.zombies.filter(z => z.state !== 'dead'), threat = live.reduce((m, z) => Math.min(m, Math.hypot(z.x - from.x, z.z - from.z)), Infinity);
  let target = null;
  if (G.target) { if (atWindow(G.target)) { const W = G.run.windows[G.at]; if (W && W.trap) target = { x: W.trap.xz[0], z: W.trap.xz[1] }; } else { const l = leadPoint(G.target); target = { x: l.x, z: l.z }; } }
  return { target, threatYd: isFinite(threat) ? threat / YD : null, window: G.at };
}
function updateTarget(force) {
  const run = G.run; if (!run || !G.at) { G.target = null; return; }
  const packs = packsInView(run, G.st, { cone: G.st.upper ? 40 : 46, groundAt: P.groundWorld });
  G.packs = packs;
  let t = null;
  if (G.pinned) t = packs.find(p => p.zs.some(z => G.pinned.has(z.id))) || null;
  if (!t) { G.pinned = null; t = packs.find(atWindow) || packs[0] || null; } // the ones at your window come first
  G.target = t;
  const S = kit.player ? kit.player.difficulty : DIFFICULTIES[1], b0 = blastYd(60, run.tune, S.blast), b1 = blastYd(150, run.tune, S.blast);
  const W = run.windows[G.at];
  if (t && atWindow(t) && W && W.trap) {
    const yd = Math.round(Math.hypot(W.trap.xz[0] - G.st.ball[0], W.trap.xz[1] - G.st.ball[2]) / YD);
    if (W.armed) kit.setPrompt(`<span class="kick">At the window · ${t.n > 1 ? `${t.n} zombies` : 'one zombie'}</span><span class="big">${yd} yd</span><span class="sub">land on the green light: the ${W.trap.name.toLowerCase()} clears to ${run.tune.killYd} yd</span>`);
    else kit.setPrompt(`<span class="kick">At the window · ${t.n > 1 ? `${t.n} zombies` : 'one zombie'}</span><span class="big">Re-arm or repair</span><span class="sub">the ${W.trap.name.toLowerCase()} is spent · re-arm ${fmt(run.tune.rearmCost)}</span>`);
  } else if (t) {
    const lat = t.bearing, side = Math.abs(lat) < 1.5 ? 'straight out' : `${Math.round(Math.abs(Math.sin(lat * Math.PI / 180) * t.distYd))} yd ${lat < 0 ? 'left' : 'right'}`;
    const sp = t.zs.find(z => z.kind && z.kind !== 'walker'), what = sp && sp.kind === 'general' && t.n === 1 ? 'the General' : `${t.n > 1 ? `pack of ${t.n}` : 'one zombie'}${sp ? ` · ${sp.kind === 'general' ? 'the General' : 'a ' + SPECIAL_NAMES[sp.kind]}` : ''}`;
    const blast = Math.abs(b1 - b0) < 0.5 ? `blast ${b0.toFixed(0)} yd` : `blast ${b0.toFixed(0)}–${b1.toFixed(0)} yd`;
    const wy = W && W.trap && W.armed && t.distYd <= run.tune.killYd ? Math.round(Math.hypot(W.trap.xz[0] - G.st.ball[0], W.trap.xz[1] - G.st.ball[2]) / YD) : 0;
    kit.setPrompt(`<span class="kick">${G.pinned ? 'Your pick' : 'Aim'} · ${what}</span><span class="big">${Math.round(t.distYd)} yd</span><span class="sub">${side} · ${blast}${wy ? ` · or the green light, ${wy} yd` : ''}</span>`);
  } else {
    const coming = run.zombies.filter(z => z.state !== 'dead').length;
    const sub = run.phase === 'breather' ? 'Breather · repair, then get set' : coming ? 'the map shows where, and how far' : run.phase === 'wait' ? 'They’re coming' : '';
    kit.setPrompt(`<span class="kick">Nothing in sight</span><span class="big">${coming ? `${coming} out there` : run.phase === 'round' ? 'More coming' : 'Quiet'}</span><span class="sub">${sub}</span>`);
  }
}
function drawHighlight(t) {
  const show = G.at && !G.walk && !G.over && kit.phase !== 'setup';
  const packs = show ? (G.packs || []) : [];
  rings.forEach((m, i) => {
    const p = packs[i]; m.visible = !!p && (tune.highlight > 0 || p === G.target);
    if (!m.visible) return;
    const ext = Math.max(1.5, ...p.zs.map(z => Math.hypot(z.x - p.x, z.z - p.z))) + 1.4, gy = P.groundWorld(p.x, p.z);
    m.position.set(p.x, gy + 1.0, p.z);
    const d = camera.position.distanceTo(P.toScene(new V3(p.x, gy + 1, p.z))), minM = d * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * 30 / innerHeight;
    m.scale.set(Math.max(ext * 2.4, minM * 1.6), Math.max(3.4, minM), 1);
    m.material.opacity = (p === G.target ? 0.9 : 0.5) * Math.max(0.35, tune.highlight) * (0.85 + 0.15 * Math.sin(t * 3 + i));
  });
  drawYards(show ? packs : []);
  const tg = show ? G.target : null; chevron.visible = !!tg;
  if (tg) {
    const gy = P.groundWorld(tg.x, tg.z), d = camera.position.distanceTo(P.toScene(new V3(tg.x, gy, tg.z))), k = Math.max(1, d / 45) * (camera.fov / 50);
    chevron.position.set(tg.x, gy + 3.2 * k + 0.6 + Math.sin(t * 3) * 0.3 * k, tg.z); chevron.scale.setScalar(k); chevron.rotation.y += 0.03;
  }
}
// big yardages standing over every pack in view, and over the window's green light (Rhys, 10 December 2026: the
// map's numbers were too small to read from a swing; "a way to tell the yardage that's super easy to see")
const yardEls = [];
const yardEl = i => { while (yardEls.length <= i) { const e = document.createElement('div'); e.className = 'zg-yd'; Z.yards.appendChild(e); yardEls.push(e); } return yardEls[i]; };
function drawYards(packs) {
  let k = 0;
  const vw = innerWidth, vh = innerHeight, v = new V3(), placed = [], big = vw >= 900 && vh >= 560;
  const put = (x, y, z, yd, cls, sub = '') => {
    v.copy(P.toScene(new V3(x, y, z))).project(camera);
    if (v.z > 1 || Math.abs(v.x) > 1.05 || v.y > 1.05 || v.y < -1.05) return;
    const e = yardEl(k++), html = `${Math.round(yd)}<i>yd</i>${sub ? `<small>${sub}</small>` : ''}`;
    if (e.innerHTML !== html) e.innerHTML = html;
    // step a label up past any already placed, so two never sit on each other (sizes from the CSS, roughly)
    const fs = (cls === 'on' ? 40 : cls === 'trap' ? 30 : 26) * (big ? 1.22 : 1), w = fs * 2.3, h = fs + (sub ? 14 : 0);
    let px = (v.x + 1) / 2 * vw, py = (1 - v.y) / 2 * vh;
    for (let tries = 0; tries < 6; tries++) {
      const hit = placed.find(r => Math.abs(r.x - px) < (r.w + w) / 2 && py > r.y - r.h - h * 0.1 && py - h < r.y + 2);
      if (!hit) break; py = hit.y - hit.h - 2;
    }
    placed.push({ x: px, y: py, w, h });
    e.className = 'zg-yd ' + cls; e.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -100%)`;
  };
  if (G.st && !G.flight) {
    const bx = G.st.ball[0], bz = G.st.ball[2];
    for (const p of packs.slice(0, 6)) {
      if (p.zs.every(z => z.state === 'window')) continue; // at the window: the prompt says it
      const gy = P.groundWorld(p.x, p.z), d = camera.position.distanceTo(P.toScene(new V3(p.x, gy, p.z)));
      put(p.x, gy + 3.4 + d * 0.035, p.z, Math.hypot(p.x - bx, p.z - bz) / YD, p === G.target ? 'on' : '');
    }
    const W = G.run && G.at ? G.run.windows[G.at] : null;
    if (W && W.trap && W.armed && !G.st.upper) { const [tx, tz] = W.trap.xz; put(tx, P.groundWorld(tx, tz) + 9, tz, Math.hypot(tx - bx, tz - bz) / YD, 'trap', W.trap.name); }
  }
  for (let i = k; i < yardEls.length; i++) yardEls[i].className = 'zg-yd off';
}
// tap a pack in the view to aim at it
{
  const ray = new THREE.Raycaster(); let down = null;
  renderer.domElement.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 || !G.at || !G.run) return;
    const r = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: -(e.clientY - r.top) / r.height * 2 + 1 }, camera);
    const hit = ray.ray.intersectPlane(new THREE.Plane(UP, -P.groundAt(0, -30)), new V3()); if (!hit) return;
    const w = P.toWorld(hit.clone());
    let best = null, bd = 24 * YD; for (const p of G.packs || []) { const d = Math.hypot(p.x - w.x, p.z - w.z); if (d < bd) { bd = d; best = p; } }
    if (best) { G.pinned = new Set(best.zs.map(z => z.id)); updateTarget(true); kit.sfx.tick(); }
  });
}

/* ---------------- repair ---------------- */
function startRepair() {
  if (!G.at || G.walk || G.flight || G.over) return;
  const W = G.run.windows[G.at]; if (!W || W.boards >= W.max) return;
  G.repairing = { win: G.at, t: 0, kind: 'board' }; kit.phase = 'repair'; renderAct();
}
// re-arming the window's contraption: a few seconds' work at the window, no swinging, paid when it's done
function startRearm() {
  if (!G.at || G.walk || G.flight || G.over) return;
  const W = G.run.windows[G.at]; if (!W || !W.trap || W.armed) return;
  if (G.run.points < G.run.tune.rearmCost) { kit.toast(`Re-arming costs ${fmt(G.run.tune.rearmCost)} points`, 1600); return; }
  G.repairing = { win: G.at, t: 0, kind: 'rearm' }; kit.phase = 'repair'; renderAct();
}
function stopRepair() { if (!G.repairing) return; G.repairing = null; if (!G.over && G.at && !G.walk && !G.flight) kit.phase = 'aim'; renderAct(); }
function stepRepair(dt) {
  const R = G.repairing; R.t += dt;
  if (R.kind === 'rearm') {
    if (Math.floor(R.t / 0.45) !== R.k) { R.k = Math.floor(R.t / 0.45); hammer(); }
    if (R.t >= G.run.tune.rearmSecs) {
      if (G.run.rearm(R.win)) { P.traps[R.win].setArmed(true); kit.toast(`${G.run.windows[R.win].trap.name} re-armed`, 1500); syncStats(); burst({ len: 0.4, freq: 600, q: 3, vol: 0.3 }); }
      stopRepair(); updateTarget(true);
    }
    return;
  }
  if (R.t >= G.run.tune.repairSecs) {
    R.t = 0;
    if (G.run.repair(R.win)) { P.setBoards(R.win, G.run.windows[R.win].boards, G.run.windows[R.win].max); hammer(); floatPts(POINTS.board); syncStats(); }
    const W = G.run.windows[R.win]; if (W.boards >= W.max) stopRepair();
  }
}
Z.repair.addEventListener('click', () => { if (G.repairing) stopRepair(); else startRepair(); });
Z.rearm.addEventListener('click', () => { if (G.repairing) stopRepair(); else startRearm(); });
Z.next.addEventListener('click', () => { if (G.run) { G.run.skipBreather(); Z.next.hidden = true; } });
function renderAct() {
  const run = G.run, W = run && G.at ? run.windows[G.at] : null, w = G.at ? windowOf(MAP, G.at) : null;
  const can = !!(W && w && !w.upper && !G.walk && !G.over && W.boards < W.max && !G.flight);
  Z.repair.hidden = !(can && (!G.repairing || G.repairing.kind === 'board')) && !(G.repairing && G.repairing.kind === 'board');
  const canArm = !!(W && W.trap && !W.armed && !G.walk && !G.over && !G.flight);
  Z.rearm.hidden = !canArm && !(G.repairing && G.repairing.kind === 'rearm');
  if (W && W.trap) {
    Z.rearm.innerHTML = G.repairing && G.repairing.kind === 'rearm' ? `<span>Re-arming…</span>` : `<span>Re-arm · ${fmt(run.tune.rearmCost)}</span>`;
    Z.rearm.classList.toggle('poor', run.points < run.tune.rearmCost); Z.rearm.classList.toggle('on', !!(G.repairing && G.repairing.kind === 'rearm'));
    if (G.repairing && G.repairing.kind === 'rearm') Z.repair.hidden = true;
  }
  if (W) {
    const pips = Array.from({ length: W.max }, (_, i) => `<i class="${i < W.boards ? 'on' : ''}"></i>`).join('');
    const fixing = G.repairing && G.repairing.kind === 'board';
    Z.repair.innerHTML = fixing ? `<span>Stop</span><span class="pips">${pips}</span>` : `<span>Repair</span><span class="pips">${pips}</span>`;
    Z.repair.classList.toggle('on', !!fixing);
  }
  Z.next.hidden = !(run && run.phase === 'breather' && !G.over && !G.item && !G.walk);
}

/* ---------------- points ---------------- */
let shownPts = 0, ptsAnim = 0;
function syncStats() {
  const run = G.run; if (!run || !kit.player) return;
  kit.player.stats.points = run.earned; kit.player.stats.kills = run.stats.kills;
  const target = run.points, from = shownPts, t0 = performance.now();
  cancelAnimationFrame(ptsAnim);
  const f = () => { const u = Math.min(1, (performance.now() - t0) / 500); shownPts = from + (target - from) * (1 - Math.pow(1 - u, 3)); Z.pts.textContent = fmt(shownPts); if (u < 1) ptsAnim = requestAnimationFrame(f); };
  ptsAnim = requestAnimationFrame(f);
}
let floatT = 0;
function floatPts(n) { Z.float.textContent = `+${n}`; Z.float.classList.remove('on'); void Z.float.offsetWidth; Z.float.classList.add('on'); clearTimeout(floatT); floatT = setTimeout(() => Z.float.classList.remove('on'), 1100); }
function warn(html, ms = 2600, level = '') { Z.warn.innerHTML = html; Z.warn.className = `zg-warn on ${level}`; G.warnT = ms / 1000; }

/* ---------------- sound: boards tearing from the side they're on, footsteps, the hammer ---------------- */
let actx = null;
addEventListener('pointerdown', () => { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } } else if (actx.state === 'suspended') actx.resume(); }, { passive: true });
function burst({ len = 0.3, freq = 900, q = 1.2, vol = 0.3, pan = 0, type = 'bandpass', slide = 0, t = 0 }) {
  if (!actx || !kit.sfx.on) return;
  const t0 = actx.currentTime + t, n = Math.floor(actx.sampleRate * len), buf = actx.createBuffer(1, n, actx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 1.5);
  const s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain(), p = actx.createStereoPanner ? actx.createStereoPanner() : null;
  s.buffer = buf; f.type = type; f.frequency.setValueAtTime(freq, t0); if (slide) f.frequency.exponentialRampToValueAtTime(freq * slide, t0 + len); f.Q.value = q; g.gain.value = vol;
  s.connect(f).connect(g); if (p) { p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p).connect(actx.destination); } else g.connect(actx.destination);
  s.start(t0);
}
function panOf(winId) { // where a window is relative to the way you face: −1 left, +1 right
  const w = windowOf(MAP, winId), c = camWorld(), dir = new V3(0, 0, -1).applyQuaternion(c.q);
  const dx = w.at[0] - c.pos.x, dz = w.at[1] - c.pos.z, d = Math.hypot(dx, dz) || 1;
  return (dir.x * dz - dir.z * dx) / d * -1;
}
function tear(winId) { const pan = panOf(winId), far = G.at === winId ? 1 : 0.6; burst({ len: 0.35, freq: 1400, q: 2, vol: 0.35 * far, pan, slide: 0.5 }); burst({ len: 0.5, freq: 260, q: 4, vol: 0.4 * far, pan, t: 0.05 }); }
function hammer() { burst({ len: 0.08, freq: 2200, q: 3, vol: 0.3 }); burst({ len: 0.06, freq: 900, q: 2, vol: 0.25, t: 0.18 }); }
function stepSfx(i) { burst({ len: 0.12, freq: 180 + (i % 2) * 40, q: 1.5, vol: 0.12, type: 'lowpass' }); }

/* ---------------- the run ---------------- */
function resetRun() {
  G.over = false; G.ending = null; G.walk = null; G.queued = null; G.flight = false; G.repairing = null; G.pinned = null; G.target = null;
  Z.hurt.style.opacity = 0; Z.flash.style.opacity = 0; Z.black.style.opacity = 0; Z.black.classList.remove('on'); Z.survived.style.opacity = 0;
  horde.clear();
  G.run = createRun(MAP, { tune, blastScale: diff().blast });
  G.run.tune = tune; // the panel changes the live run
  for (const w of MAP.windows) if (!w.upper) P.setBoards(w.id, w.boards, w.boards);
  for (const T of Object.values(P.traps)) T.setArmed(true);
  for (const R2 of Object.values(P.rides)) R2.setArmed(true); P.setRideRadius(tune.rideYd * diff().blast * YD);
  P.closeAllDoors(); P.setBox(G.run.box.at); P.boxClose(); FX.clearZones(); SH.hide(); SH.reset(); SH.renderBalls(G.run); SH.renderPerks(G.run);
  G.item = null; G.shot = null; G.lastWin = 'N'; sv.tracerColor(BALLS.standard.tracer); ballGlow.visible = false;
  P.setTrapRadius(tune.trigYd * diff().blast * YD);
  G.at = 'N'; G.st = station(MAP, 'N'); G.room = 'arcade';
  P.setFrame(G.st); sv.address(false);
  const s = stanceWorld(G.st, fovFor(G.st)); setCam(s.pos, s.q, fovFor(G.st));
  shownPts = G.run.points; Z.pts.textContent = fmt(shownPts); syncStats();
  kit.setShotLabel('Get ready');
  G.started = true;
}
kit.on('runStart', () => resetRun());
kit.on('turn', () => { if (G.run && !G.over) { updateTarget(true); renderAct(); } });

function handle(ev) {
  const run = G.run;
  for (const e of ev) {
    if (e.type === 'round') {
      kit.award(1); kit.statMax('round', e.round);
      kit.splash(`ROUND ${e.round}`, { sub: `${e.total} zombies` });
      amb.bell(); kit.sfx.tone(110, { len: 0.9, vol: 0.25, type: 'sawtooth', slide: 0.6 });
    } else if (e.type === 'clear') {
      kit.splash(`ROUND ${e.round} CLEARED`, { sub: `+${e.bonus}${e.clean ? ' · not a board lost' : ''}` }); kit.sfx.fanfare(); floatPts(e.bonus); syncStats();
      if (e.clean) kit.stat('cleanRounds');
    } else if (e.type === 'pull') {
      P.setBoards(e.win, e.boards, run.windows[e.win].max); horde.pull(e.z); tear(e.win);
      // the map flashes that window's field red (Rhys, 10 December 2026: no text warning)
      renderAct();
    } else if (e.type === 'climb') {
      burst({ len: 0.9, freq: 120, q: 1, vol: 0.5, pan: panOf(e.win), type: 'lowpass' });
    } else if (e.type === 'breach') startEnding(e.win);
    else if (e.type === 'hurt') { horde.hurt(e.z); burst({ len: 0.2, freq: 160, q: 1, vol: 0.5, type: 'lowpass' }); kit.toast(`The Brute is hurt · ${e.hp} more`, 1200); }
    else if (e.type === 'bloaterWindow') {
      const w = windowOf(MAP, e.win), [fx, fz] = facing(w.heading); bloat({ x: w.at[0] + fx * 0.8, z: w.at[1] + fz * 0.8 });
      P.setBoards(e.win, e.boards, run.windows[e.win].max); tear(e.win);
      warn(`A Bloater burst on the <b>${w.name.toLowerCase()}</b> · ${e.lost} boards gone ${panOf(e.win) < 0 ? '‹' : '›'}`, 3000, 'bad'); renderAct();
    } else if (e.type === 'general') {
      const f = fieldOf(MAP, e.field), rd = (MAP.rides || []).find(o => o.field === e.field && o.platform);
      kit.splash('THE GENERAL', { sub: `on the ${rd ? rd.name.toLowerCase() + '’s' : 'ride'} platform · the ${f.name}` });
      warn(`<b>The General</b> stands over the ${f.name}: while he lives its packs come bigger and together`, 4500);
      burst({ len: 2, freq: 90, q: 2, vol: 0.5, type: 'lowpass', slide: 0.7 });
    } else if (e.type === 'generalDown') { kit.splash('THE GENERAL IS DOWN', { gold: true, sub: 'his pack falters' }); burst({ len: 1.5, freq: 120, q: 1, vol: 0.5, type: 'lowpass' }); }
    else if (e.type === 'dash') burst({ len: 0.4, freq: 1800, q: 4, vol: 0.12, slide: 0.6, pan: (e.z.x > 0 ? 0.4 : -0.4) });
    else if (e.type === 'zone') FX.zone(e.zone);
    else if (e.type === 'zoneEnd') FX.zoneEnd(e.zone);
    else if (e.type === 'kills') { // fire and sentries killing between shots
      for (const b of e.bursts || []) bloat(b);
      for (const k of e.kills) horde.kill(k.z, e.zone ? { x: e.zone.x, z: e.zone.z } : k.z, 8, { mark: FX.ember(k.cause === 'burst' ? 0x9adc5a : e.cause === 'fire' ? 0xff7a2a : 0xffc060) });
      if (e.cause === 'fire') for (const k of e.kills) FX.particles(new V3(k.z.x, P.floorAt(k.z.x, k.z.z) + 0.5, k.z.z), { n: 24, speed: 2, up: 5, size: 0.9, life: 1.2, gravity: -2 });
      countKills(e.kills); floatPts(e.pts); syncStats();
    } else if (e.type === 'mine' || e.type === 'lure') {
      const at = new V3(e.zone.x, P.floorAt(e.zone.x, e.zone.z), e.zone.z);
      FX.explosion(at, e.zone.r, (c => ({ sparks: [c, 0xffb040], ring: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.4).getHex() }))(new THREE.Color(BALLS[e.type === 'lure' ? 'lure' : 'mine'].color).getHex())); kit.sfx.boom();
      handleTrapKills(e, at, e.zone.r); countKills(e.kills); if (e.pts) { floatPts(e.pts); syncStats(); }
      if (e.kills.length >= 3) kit.splash(`${e.type === 'mine' ? 'MINE' : 'LURE'} · ${e.kills.length} DOWN`, { gold: true, sub: `+${e.pts}` });
    } else if (e.type === 'sentryShot') { FX.sentryShot(e.zone, e.z); burst({ len: 0.09, freq: 2600, q: 3, vol: 0.14, pan: (Math.random() - 0.5) * 0.6 }); }
    else if (e.type === 'boxMoved') { syncBox(); kit.toast('The claw machine’s lights went out… it’s moved', 2600); }
    else if (e.type === 'secondWind') {
      P.setBoards(e.win, run.windows[e.win].boards, run.windows[e.win].max); for (const w of MAP.windows) if (!w.upper) P.setBoards(w.id, run.windows[w.id].boards, run.windows[w.id].max);
      kit.splash('SECOND WIND', { gold: true, sub: e.lost.length ? `the ${windowOf(MAP, e.win).name.toLowerCase()} rebuilt · ${e.lost.map(k => PERKS[k].name).join(', ')} lost` : `the ${windowOf(MAP, e.win).name.toLowerCase()} rebuilt` });
      SH.renderPerks(run); burst({ len: 1.2, freq: 200, q: 1, vol: 0.5, type: 'lowpass' });
    } else if (e.type === 'slots') SH.renderBalls(run);
  }
}

/* ---------------- the ending: they come through ---------------- */
function startEnding(winId) {
  G.over = true; stopRepair(); mapUI.hide(); kit.phase = 'ending';
  const w = windowOf(MAP, winId), [fx, fz] = facing(w.heading);
  const cam = G.walk ? camWorld() : camWorld(); G.walk = null;
  // face the window they came through
  const look = new V3(w.at[0], MAP.floors.ground + 1.5, w.at[1]);
  const qEnd = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(cam.pos, look, UP));
  const zs = G.run.zombies.filter(z => z.state === 'window' && z.target === winId).slice(0, 2);
  zs.forEach((z, i) => { z.state = 'ending'; z.lunge = { delay: 0.5 + i * 0.6 }; horde.lunge(z); });
  G.ending = { t: 0, win: winId, cam, qEnd, zs, hits: 0, nextHit: 2.4, red: 0, shake: 0.5, fallAt: 0, done: false, splint: false };
  sv.ball.visible = false;
  burst({ len: 1.2, freq: 700, q: 0.8, vol: 0.5, pan: panOf(winId) });
}
function stepEnding(dt) {
  const E = G.ending; E.t += dt;
  // the camera turns to the window, then to the one coming at you
  let q = E.cam.q.clone().slerp(E.qEnd, sstep(0, 0.9, E.t));
  const lead = E.zs[0];
  if (lead) {
    const head = new V3(lead.x, MAP.floors.ground + 1.45, lead.z), d = Math.hypot(head.x - E.cam.pos.x, head.z - E.cam.pos.z);
    const qz = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(E.cam.pos, head, UP));
    E.track = Math.min(1, (E.track || 0) + dt * (d < 6 ? 2.5 : 0.6));
    q = q.slerp(qz, E.track * 0.85);
  }
  // they come in at you
  const target = E.cam.pos;
  for (const z of E.zs) {
    if (E.t < z.lunge.delay) continue;
    const dx = target.x - z.x, dz = target.z - z.z, d = Math.hypot(dx, dz);
    z.heading = Math.atan2(dx, -dz) * 180 / Math.PI;
    if (d > 0.95) { const sp = Math.min(3.0, (d - 0.95) * 3); z.x += dx / d * sp * dt; z.z += dz / d * sp * dt; }
  }
  if (E.t > E.nextHit && E.hits < 5) {
    E.hits++; E.nextHit = E.t + 0.55 + Math.random() * 0.25; E.shake = Math.min(1.2, E.shake + 0.7); E.red = Math.min(1, E.hits / 4.2);
    Z.flash.style.transition = 'none'; Z.flash.style.opacity = 0.75; requestAnimationFrame(() => { Z.flash.style.transition = 'opacity .35s'; Z.flash.style.opacity = 0; });
    burst({ len: 0.25, freq: 300, q: 1, vol: 0.5, type: 'lowpass' });
  }
  if (E.hits >= 5 && !E.fallAt) E.fallAt = E.t;
  Z.hurt.style.opacity = (E.red * (0.85 + 0.15 * Math.sin(E.t * 6))).toFixed(3);
  E.shake = Math.max(0, E.shake - dt * 1.4);
  const s = E.shake * 0.06, pos = E.cam.pos.clone().add(new V3((Math.sin(E.t * 47) + Math.sin(E.t * 31)) * s, (Math.sin(E.t * 53) + Math.cos(E.t * 29)) * s * 0.8, 0));
  let qq = q;
  if (E.fallAt) {
    const f = Math.min(1, (E.t - E.fallAt) / 1.3), e = f * f * (3 - 2 * f);
    pos.y -= e * 1.25; qq = q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(e * 0.9, 0, e * 0.6)));
    Z.black.style.opacity = Math.min(1, Math.max(0, (E.t - E.fallAt - 0.6) / 1.4)).toFixed(3);
    if (E.t - E.fallAt > 2.2) { Z.black.classList.add('on'); Z.survived.textContent = `You survived ${G.run.round} round${G.run.round === 1 ? '' : 's'}`; Z.survived.style.opacity = Math.min(1, (E.t - E.fallAt - 2.2) / 1.0).toFixed(3); }
    if (E.t - E.fallAt > 4.6 && !E.done) { E.done = true; kit.player.stats.round = G.run.round; kit.finishRun(); setTimeout(() => kit.next(), 300); }
  }
  setCam(pos, qq, camera.fov);
}

/* ---------------- tuning panel (hidden: ?tune=1) ---------------- */
const tuneQ = new URLSearchParams(location.search).get('tune');
if (tuneQ === '0') localStorage.removeItem('vibegolf.zombies.tuneOn'); else if (tuneQ !== null) localStorage.setItem('vibegolf.zombies.tuneOn', '1');
const TUNE_ON = localStorage.getItem('vibegolf.zombies.tuneOn') === '1';
Z.tuneBtn.hidden = !TUNE_ON;
function renderTune() {
  Z.tune.innerHTML = `<div class="zg-tuneHead"><b>Tuning</b><span>remembered on this device</span><button data-reset>Reset</button><button data-close>×</button></div>` +
    TUNE_UI.map(([k, label, a, b, s]) => `<label><span>${label}</span><input type="range" min="${a}" max="${b}" step="${s}" value="${tune[k]}" data-k="${k}"><b>${tune[k]}</b></label>`).join('');
  Z.tune.querySelectorAll('input').forEach(inp => inp.oninput = () => {
    const k = inp.dataset.k; tune[k] = +inp.value; inp.nextElementSibling.textContent = inp.value;
    localStorage.setItem(TUNE_KEY, JSON.stringify(Object.fromEntries(TUNE_UI.map(([k2]) => [k2, tune[k2]]))));
    if (k === 'fov' || k === 'loftFov') G.fov = fovFor(G.st);
    if (k === 'trigYd') P.setTrapRadius(tune.trigYd * diff().blast * YD);
    if (G.run) for (const z of G.run.zombies) if (k === 'walkYdS') z.speed = tune.walkYdS * YD;
    updateTarget(true);
  });
  Z.tune.querySelector('[data-reset]').onclick = () => { Object.assign(tune, TUNE); localStorage.removeItem(TUNE_KEY); renderTune(); };
  Z.tune.querySelector('[data-close]').onclick = () => { Z.tune.hidden = true; };
}
Z.tuneBtn.addEventListener('click', () => { Z.tune.hidden = !Z.tune.hidden; if (!Z.tune.hidden) renderTune(); });

/* ---------------- the loop ---------------- */
let fitW = 0, fitH = 0, mapT = 0, tgtT = 0, actT = 0;
function resize() { const w = innerWidth, h = innerHeight; fitW = w; fitH = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); sv.resizeLines(); }
function fitToScreen() { if (innerWidth !== fitW || innerHeight !== fitH) resize(); }
addEventListener('resize', () => { fitToScreen(); setTimeout(fitToScreen, 250); });

function step(dt) {
  G.t += dt;
  const run = G.run, playing = run && G.started && kit.phase !== 'setup' && kit.phase !== 'over';
  if (playing && horde.loaded && !G.over) handle(run.step(dt));
  if (playing && horde.loaded) { const t0 = performance.now(); horde.sync(run, dt, G.t); G.animMs = G.animMs * 0.9 + (performance.now() - t0) * 0.1; }
  if (G.repairing) stepRepair(dt);
  // the shot view (ball, tracer), then our camera over it
  sv.update(dt);
  if (G.ending) stepEnding(dt);
  else if (G.walk) stepWalk(dt);
  else if (G.item && G.itemCam) setCam(G.itemCam.pos, G.itemCam.q, tune.fov); // at an item, facing it
  else if (G.at) {
    const s = viewPose(G.st, fovFor(G.st)); camera.position.copy(s.pos); camera.quaternion.copy(s.q);
    // at a ground-floor window on a projector screen, the screen's lens (the loft keeps its scope)
    if (SCREEN && !G.st.upper) applyLens(camera, fitW, fitH, SCREEN);
    else { applyLens(camera, fitW, fitH, null); camera.fov = vfov(fovFor(G.st)); camera.updateProjectionMatrix(); }
    const shake = FX.takeShake(dt); if (shake > 0) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; }
  }
  stepShot();
  P.animate(G.t, dt); FX.update(dt, G.t); if (run) FX.frost(run.zombies);
  if (playing) {
    tgtT -= dt; if (tgtT <= 0 && G.at && !G.over) { tgtT = 0.4; updateTarget(false); }
    drawHighlight(G.t);
    actT -= dt; if (actT <= 0) { actT = 0.25; renderAct(); labelRound(); SH.renderBalls(run); refreshCard(); }
    const live = run.zombies.filter(z => z.state !== 'dead'); let nearest = Infinity;
    for (const z of live) nearest = Math.min(nearest, Math.max(0, Math.hypot(z.x, z.z) - 14));
    amb.update(dt, { count: live.length, nearest });
    { // the park's own sounds, placed and panned (art pass 1)
      const c = camWorld(), dir = new V3(0, 0, -1).applyQuaternion(c.q);
      if (parkSounds.update(dt, { x: c.pos.x, z: c.pos.z, heading: Math.atan2(dir.x, -dir.z) * 180 / Math.PI }) === 'laugh') P.art.clown.laugh(2.2);
    }
  }
  if (G.warnT > 0) { G.warnT -= dt; if (G.warnT <= 0) Z.warn.classList.remove('on'); }
  mapT -= dt;
  if (mapT <= 0 && run) {
    mapT = 1 / 12;
    const c = camWorld(), dir = new V3(0, 0, -1).applyQuaternion(c.q);
    const dst = G.walk ? (G.walk.dest.kind === 'item' ? (it => ({ x: it.at[0], z: it.at[1] }))(run.itemOf(G.walk.dest.id)) : { x: G.st.ball[0], z: G.st.ball[2] }) : null;
    const floor = G.walk ? (G.room === 'loft' ? 'loft' : 'ground') : (G.room === 'loft' ? 'loft' : 'ground');
    const atWin = !G.walk && G.at ? windowOf(MAP, G.at) : null;
    mapUI.draw({ run, you: { x: c.pos.x, z: c.pos.z, heading: Math.atan2(dir.x, -dir.z) * 180 / Math.PI }, dest: dst, targetIds: G.target ? new Set(G.target.zs.map(z => z.id)) : null, items: mapItems(run), floor, atField: atWin ? atWin.field : null });
    // under attack somewhere you aren't: the map's frame pulses red too
    const elsewhere = Object.values(run.windows).some(W => W.id !== G.at && (W.climb >= 0 || run.zombies.some(z => z.state === 'window' && z.target === W.id)));
    mapSlot.classList.toggle('zg-alarm', elsewhere);
  }
}
// what the zoomed map shows to buy: shut doors, the box where it is now, everything else in place
const ITEM_ICON = { machine: '●', perk: '★', door: '⇢', box: '?', upgrade: '↑', controls: '⟳' };
function mapItems(run) {
  return run.shop.filter(it => (it.kind !== 'door' || !run.doors.has(it.door)) && (it.kind !== 'box' || run.box.at === it.id)).map(it => {
    const o = run.offer(it.id), reach = run.open.has(it.room), price = o.price || 0;
    const color = it.kind === 'machine' ? BALLS[it.ball].color : it.kind === 'perk' ? PERKS[it.perk].color : it.kind === 'box' ? '#c86aff' : it.kind === 'upgrade' ? '#ffd257' : it.kind === 'controls' ? '#8aff8a' : '#e8d0a0';
    const name = it.kind === 'machine' ? BALLS[it.ball].name : it.kind === 'perk' ? PERKS[it.perk].name : it.kind === 'door' ? (it.stairs ? 'Stairs' : 'Door') : it.kind === 'box' ? 'Claw' : it.kind === 'controls' ? 'Rides' : 'Striker';
    const got = it.kind === 'perk' && run.perks.has(it.perk);
    return { id: it.id, at: it.at, floor: it.room === 'loft' ? 'loft' : 'ground', price: got ? '✓' : it.kind === 'machine' && o.restock ? fmt(price) : fmt(price), afford: reach && !got && run.points >= price, reach, color, icon: ITEM_ICON[it.kind], name, kind: it.kind };
  });
}
function labelRound() {
  const run = G.run; if (!run || G.over) return;
  const left = run.queue + run.zombies.filter(z => z.state !== 'dead').length;
  kit.setShotLabel(run.phase === 'round' ? `Round ${run.round} · ${left} left` : run.phase === 'breather' ? `Breather · ${Math.ceil(run.timer)} s` : horde.loaded ? `Round 1 in ${Math.ceil(run.timer)} s` : 'Loading zombies…');
}
let last = performance.now(), fps = 0, fpsN = 0, fpsT = 0;
function frame(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
  fitToScreen(); step(dt); renderer.render(scene, camera);
  fpsN++; fpsT += dt; if (fpsT > 1) { fps = fpsN / fpsT; fpsN = 0; fpsT = 0; if (TUNE_ON) Z.tuneBtn.textContent = `Tune · ${fps.toFixed(0)} fps · ${renderer.info.render.calls} draws`; }
  requestAnimationFrame(frame);
}

/* ---------------- boot ---------------- */
window.__advance = (sec, n) => { const k = Math.max(1, Math.round(sec * 30)); for (let i = 0; i < k; i++) { step(sec / k); if (n && i % n === n - 1) renderer.render(scene, camera); } renderer.render(scene, camera); };
window.__zg = {
  G, P, FX, SH, horde, kit, sv, mapUI, tune, walkTo, goItem, buyItem, takeBox, leaveItem, startRepair, startRearm, stopRepair, updateTarget, mapItems,
  // a heard utterance, as the recognizer would hand it over ("caddie fire ball")
  say(text) { return voiceCommand(wake.feed(text)); },
  give(ball, up = false) { const r = G.run; r.points += 0; const i = r.slots.findIndex(s2 => !s2); const k = i >= 0 ? i : (r.hand >= 0 ? r.hand : 0); r.slots[k] = { ball, up, left: 99 }; r.hand = k; SH.renderBalls(r); return k; },
  get run() { return G.run; },
  // a simulated shot at the target: ideal or a decent amateur's
  shoot(ideal = true, opts = {}) { const t = opts.at || aimPoint(); if (!t || kit.phase !== 'aim') return false; const sol = toolShot(t, { club: 0, clubAuto: true, traj: opts.traj || 'normal', axis: 0, ideal }); launch(sol.ball, ideal ? 'Ideal' : 'Sim'); return true; },
  stats: () => ({ fps, animMs: +G.animMs.toFixed(2), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, ...horde.stats(), round: G.run && G.run.round, points: G.run && G.run.points, phase: kit.phase, at: G.at }),
};
resize();
P.setFrame(G.st); sv.address(false);
{ const s = stanceWorld(G.st, tune.fov); setCam(s.pos, s.q, tune.fov); }
horde.load(b => { Z.load.textContent = `Loading zombies… ${(b / 1048576).toFixed(1)} MB`; }).then(() => { Z.load.remove(); window.__ready = true; })
  .catch(e => { Z.load.textContent = 'Could not load the zombies: ' + e.message; console.error(e); });
kit.showStart();
if (!LOWQ) requestAnimationFrame(t => { last = t; frame(t); });
