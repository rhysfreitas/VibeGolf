// The short-game area (short-game.html): chips and pitches onto the Practice Ground's turntable green
// (claude/brief-short-game.md; Rhys's picks 2 December 2026). One green complex on a 40 m table that turns and reshapes
// between shots; six spots in one line hitting north (17 yd on the table's own apron, then 25, 35, 50, 75 and 100 off
// it, each with the range bay's turf drum for the lie); Free practice and Landing spot. The rules are pure in
// src/short/table.js and src/short/session.js; the table is drawn by src/world/short-table.js.
//
// The page's frame is the campus slid so the table's centre is the origin (STATIONS.short): x east, z south.
import { createPracticeGround } from '../world/practice-ground.js';
import * as T from './table.js';
import { createSession, lookOf, pickLook, pickRing, ringAt, freeResult, freeText, landingResult, landingText, releaseOf, toolOnly, groupPoint, MODES } from './session.js';
import { createGroupMap, CLUB_COLOURS } from './group-map.js';
import { simulate } from '../physics.js';
import { lieShot } from '../lie.js';
import { amateurMiss } from '../minigames/aim.js';
import { createSimTool } from '../sim-tool.js';
import { createAimLine } from '../aim-line.js';
import { stanceView } from '../stance.js';
import { launchMonitor, mountLaunchMonitorUI } from '../launch-monitor.js';
import { recorder } from '../recorder.js';
import { keepAwake } from '../wake.js';
import { createBay } from '../range/bay.js';
import { STIMP_MIN } from '../putting/green-speed.js';
import * as PIC from '../shot-pictures.js';
import { lefty, picsDetail } from '../prefs.js';
import { clubTrust } from '../coach/trust.js';
import { CLUB_DELIVERY } from '../range/shot-detail.js';

THREE.ColorManagement.legacyMode = false;
const $ = id => document.getElementById(id);
const stage = $('stage');
const world = createPracticeGround(stage, { station: 'short' });
const { renderer, scene, camera } = world;
const table = world.short;
window.__world = world;
const YD = T.YD, FT = 0.3048, BALL_R = 0.02135;

/* ---------- the clubs: the wedges and short irons, with a short swing's launch and spin ---------- */
// A chip comes off lower than a full swing and spins much less (a 9 iron chip launches about 14°, a sand wedge pitch
// about 29°), so the roll-outs come out like real ones: a 9 iron chip runs about as far again as it carries, a lob
// wedge stops quickly. Full swings are the TrackMan averages (src/world/clubs.js) for 9i, PW and SW; GW and LW between.
export const SHORT_CLUBS = [
  { id: '9i', name: '9 iron', Speed: 109, VLA: 20.4, TotalSpin: 8647, chip: 13 },
  { id: 'PW', name: 'Pitching wedge', Speed: 102, VLA: 24.2, TotalSpin: 9304, chip: 18 },
  { id: 'GW', name: 'Gap wedge', Speed: 92, VLA: 27.5, TotalSpin: 9500, chip: 23 },
  { id: 'SW', name: 'Sand wedge', Speed: 80, VLA: 31, TotalSpin: 9800, chip: 28 },
  { id: 'LW', name: 'Lob wedge', Speed: 70, VLA: 34.5, TotalSpin: 10100, chip: 33 },
];
const chipBall = (c, k, hla, axis = 0) => ({ Speed: c.Speed * k, VLA: c.chip + (c.VLA - c.chip) * k * k, HLA: hla, TotalSpin: c.TotalSpin * (0.2 + 0.8 * k), SpinAxis: axis });

/* ---------- state ---------- */
const PREFS = 'vibegolf.short.prefs';
const prefs = (() => { try { const p = JSON.parse(localStorage.getItem(PREFS) || '{}'); return { sound: p.sound !== false, auto: !!p.auto, move: !!p.move, r10: [0, 10, 15, 20].includes(p.r10) ? p.r10 : 0 }; } catch (e) { return { sound: true, auto: false, move: false, r10: 0 }; } })();
const savePrefs = () => { try { localStorage.setItem(PREFS, JSON.stringify(prefs)); } catch (e) { /* private mode */ } };
const state = {
  mode: 'free', spot: 35, pin: 0, lie: 'fairway', stimp: 10, severity: 'tour', shapeId: 'tour', seed: 1,
  ring: null, aim: 0, flight: null, last: null, shots: [], tracers: [], prevLook: null, resultT: 0, lookN: 1,
  group: [],                                   // every shot this visit against its own target (the corner map)
};
const MOVING_TXT = 'The table is turning…';
const R_ = T.rng((Date.now() & 0xffff) + 7);
const session = createSession({
  look: lookOf({ ang: 0, shape: { id: 'tour', severity: 'tour' } }),
  play: shot => launch(shot, true),
  gate: () => ballUp(),
  onHold: () => toast('Swing held: it plays when the ball is down'),
  onDrop: (s, why) => toast(why === 'too-early' ? 'That swing came long before the ball was ready: not played' : 'Swing not played'),
});

/* ---------- the ball, its shadow, tracers, markers ---------- */
const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, envMapIntensity: 0.9 }));
ball.castShadow = true; scene.add(ball);
const ringGeo = new THREE.RingGeometry(0.85, 1, 40); ringGeo.rotateX(-Math.PI / 2);
const landMark = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xf1eee3, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }));
const restDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf5c542, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }));
landMark.visible = restDisc.visible = false; landMark.renderOrder = restDisc.renderOrder = 3; scene.add(landMark, restDisc);
const PR = () => renderer.getPixelRatio();
// a tracer in its club's colour, as on the corner map
function makeTracer(colour = '#f5c542') {
  const mk = (w, o) => { const m = new THREE.LineMaterial({ color: new THREE.Color(colour), linewidth: w * PR(), transparent: true, opacity: o, depthWrite: false, toneMapped: false }); const l = new THREE.Line2(new THREE.LineGeometry(), m); l.frustumCulled = false; l.renderOrder = 2; l.visible = false; scene.add(l); return l; };
  const t = { core: mk(2.4, 1), glow: mk(6.5, 0.3) };
  state.tracers.unshift(t);
  while (state.tracers.length > 4) { const o = state.tracers.pop(); for (const l of [o.core, o.glow]) { scene.remove(l); l.geometry.dispose(); l.material.dispose(); } }
  state.tracers.forEach((tr, i) => { const f = i === 0 ? 1 : 0.45 - i * 0.08; tr.core.material.opacity = f; tr.glow.material.opacity = 0.3 * f; });
  resizeLines();
  return t;
}
function clearTracers() { while (state.tracers.length) { const o = state.tracers.pop(); for (const l of [o.core, o.glow]) { scene.remove(l); l.geometry.dispose(); l.material.dispose(); } } landMark.visible = restDisc.visible = false; }
function resizeLines() { const w = renderer.domElement.width, h = renderer.domElement.height; for (const t of state.tracers) { t.core.material.resolution.set(w, h); t.glow.material.resolution.set(w, h); } }
function setTracer(t, arr) { if (arr.length < 6) return; for (const l of [t.core, t.glow]) { l.geometry.setPositions(arr); l.geometry._maxInstanceCount = undefined; l.visible = true; } }

/* ---------- where things are ---------- */
const lookNow = () => table.look;
const spotNow = () => T.spotAt(state.spot, session.look);
const pinXZ = () => T.holeAt(state.pin, lookNow().ang);
const targetXZ = () => { if (state.mode === 'landing' && state.ring) { const r = ringAt(state.ring, lookNow().ang); return [r.x, r.z]; } return pinXZ(); };
const drumIdx = () => T.SPOTS.indexOf(state.spot) - 1;
const ground = (x, z) => world.groundAt(x, z) ?? 0;
const surface = (x, z) => world.surfaceAt(x, z) || 'rough';
// the lie: the drum's pan at a fixed spot; on the apron whatever the turn left under the ball
const lieNow = () => { const s = spotNow(); if (s.fixed) return state.lie; const t = T.surfaceAt(s.x, s.z, session.look); return T.PHYS[t] || 'firstcut'; };
const bearingTo = (from, to) => Math.atan2(to[0] - from[0], -(to[1] - from[1])) * 180 / Math.PI;

/* ---------- the drum at a fixed spot (the range bay's carousel: pan, then the ball rises out of it) ---------- */
const bay = createBay({ surface: state.lie });
let ballSpot = null;                         // where the ball sits (null while the table moves or the drum turns)
function ballUp() { return !!ballSpot && (!spotNow().fixed || bay.ready); }

/* ---------- the camera: behind the ball, looking at the pin (or the ring); it glides, it never cuts ---------- */
const cam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), from: null, to: null, t: 0, dur: 0, lift: 0, ready: false };
const ease = k => k * k * k * (k * (k * 6 - 15) + 10);
const qm = new THREE.Matrix4(), qUp = new THREE.Vector3(0, 1, 0);
const quatOf = (pos, look) => new THREE.Quaternion().setFromRotationMatrix(qm.lookAt(pos, look, qUp));
function applyCam() { camera.position.copy(cam.pos); camera.lookAt(cam.look); }
function camTo(pos, look, { instant = false } = {}) {
  const d = cam.pos.distanceTo(pos) + 0.5 * cam.look.distanceTo(look);
  if (instant || !cam.ready || d < 0.05) { cam.pos.copy(pos); cam.look.copy(look); cam.from = null; cam.ready = true; applyCam(); return; }
  cam.from = { pos: cam.pos.clone(), look: cam.look.clone(), q: camera.quaternion.clone() }; cam.to = { pos: pos.clone(), look: look.clone(), q: quatOf(pos, look) };
  cam.t = 0; cam.dur = Math.min(2.6, 0.8 + d / 18); cam.lift = Math.min(4, d * 0.08);
}
function tickCam(dt) {
  if (!cam.from) return;
  cam.t += dt;
  const k = Math.min(1, cam.t / cam.dur), e = ease(k);
  cam.pos.lerpVectors(cam.from.pos, cam.to.pos, e); cam.pos.y += cam.lift * Math.sin(Math.PI * k);
  cam.look.lerpVectors(cam.from.look, cam.to.look, e);
  camera.position.copy(cam.pos); camera.quaternion.slerpQuaternions(cam.from.q, cam.to.q, e);
  if (k >= 1) { cam.from = null; applyCam(); }
}
const camDir = new THREE.Vector3();
function stancePose() {
  const s = spotNow(), b = new THREE.Vector3(s.x, ground(s.x, s.z) + 0.05, s.z), tg = targetXZ();
  const h = (bearingTo([s.x, s.z], tg) + state.aim) * Math.PI / 180; camDir.set(Math.sin(h), 0, -Math.cos(h));
  return { b, ...stanceView(b, camDir, camera.fov, { groundAt: ground }) };
}
// while the table turns the camera keeps its place behind the ball and turns with the pin, gliding (no cuts)
function holdStance(instant = false) {
  if (window.__pose) { const P = window.__pose; if (P.fov && camera.fov !== P.fov) { camera.fov = P.fov; camera.updateProjectionMatrix(); } camTo(new THREE.Vector3(...P.pos), new THREE.Vector3(...P.look), { instant: true }); return; }
  const v = stancePose();
  if (instant) { camTo(v.pos, v.look, { instant: true }); return; }
  if (cam.from) { cam.to.pos.copy(v.pos); cam.to.look.copy(v.look); cam.to.q.copy(quatOf(v.pos, v.look)); }
  else if (cam.pos.distanceTo(v.pos) > 0.3) camTo(v.pos, v.look);
  else { cam.pos.copy(v.pos); cam.look.lerp(v.look, 1); applyCam(); }
}

/* ---------- placing the ball, once the table has stopped ---------- */
function placeBall() {
  const s = spotNow();
  if (s.fixed) { ballSpot = [s.x, s.z]; bay.set({ surface: state.lie }); if (bay.phase === 'spent') bay.next(); }
  else {
    // on the apron: after the turn, and if the ground there won't hold it, it runs down to rest (the drills green's rule)
    const [x, z] = T.settle(s.x, s.z, session.look, { simulate, stimp: state.stimp });
    ballSpot = [x, z];
  }
  state.aim = 0;
  table.setActive(state.pin); renderPins();
  seedSwing();
  refreshAim();
}
// a new target (spot, pin, look, ring): the bar starts at the swing that gets there with the club in hand, so the
// first preview is near it; your own bar setting stays put for Again and while the target is the same
let seedKey = '';
function seedSwing() {
  const k = [state.spot, state.pin, state.mode, session.look.ang, session.look.shape.id, session.look.shape.seed, state.ring && state.ring.u].join('|');
  if (k === seedKey || tool.autoAim || !ballSpot) return;
  seedKey = k;
  const s = tool.settings, K = solveK(s.club, shotFrame(), targetXZ());
  tool.setPct(Math.round(Math.max(6, Math.min(100, K * 100))), { silent: true });
}
// the tool wakes only with the ball down; a swing held meanwhile plays then
let toolOn = true;
function syncTool() {
  const can = session.phase === 'ready' && ballUp();
  if (can === toolOn) return;
  toolOn = can; tool.setEnabled(can);
  if (can) { session.queue.flush(); refreshAim(); }
}

/* ---------- the shot: the tool's club and swing length (or auto-aim's), down the aim line, through the lie ---------- */
function shotFrame() {
  const [bx, bz] = ballSpot || [spotNow().x, spotNow().z], by = ground(bx, bz);
  return { bx, bz, by, opts: { stimp: state.stimp, groundAt: (x, z) => ground(x + bx, z + bz) - by, surfaceAt: (x, z) => surface(x + bx, z + bz) } };
}
const pinCup = F => { const [px, pz] = pinXZ(); return { x: px - F.bx, z: pz - F.bz }; };
function fly(b, F, cup = true) { return simulate(lieShot(b, lieNow()).shot, { ...F.opts, cup: cup ? pinCup(F) : null }); }
const landP = r => (r.pts.find(p => p.phase !== 'flight') || r.pts[r.pts.length - 1]).p;
// auto-aim: the swing length that finishes at the pin (free practice) or comes down in the ring (landing spot)
const solveCache = new Map();
function solveK(ci, F, tg) {
  const key = [ci, state.mode, F.bx.toFixed(2), F.bz.toFixed(2), tg[0].toFixed(2), tg[1].toFixed(2), lieNow(), state.stimp, lookNow().ang.toFixed(2), session.look.shape.seed, session.look.shape.id].join('|');
  if (solveCache.has(key)) return solveCache.get(key);
  const c = SHORT_CLUBS[ci], dx = tg[0] - F.bx, dz = tg[1] - F.bz, d = Math.hypot(dx, dz), hla = bearingTo([0, 0], [dx, dz]);
  const reach = k => { const r = fly(chipBall(c, k, hla), F, false); const p = state.mode === 'landing' ? landP(r) : r.pts[r.pts.length - 1].p; return (p[0] * dx + p[2] * dz) / (d || 1); };
  let lo = 0.05, hi = 1, k = 1;
  if (reach(1) > d) { for (let i = 0; i < 16; i++) { k = (lo + hi) / 2; if (reach(k) > d) hi = k; else lo = k; } }
  if (solveCache.size > 300) solveCache.clear();
  solveCache.set(key, k); return k;
}
// the club the game suggests for a distance: a running chip short, a wedge longer
function suggestClub(dYd) { return dYd < 18 ? 1 : dYd < 40 ? 3 : dYd < 70 ? 3 : dYd < 90 ? 2 : 1; }
function ballFor(s) {
  const F = shotFrame(), tg = targetXZ(), c = SHORT_CLUBS[s.club], hla0 = bearingTo([F.bx, F.bz], tg);
  const k = s.autoAim ? solveK(s.club, F, tg) : s.pct / 100;
  const b = chipBall(c, k, (s.autoAim ? hla0 : hla0 + state.aim) - s.axis * 0.37, s.axis);
  return { b, k, F };
}

/* ---------- the phantom aim line ---------- */
const aimLine = createAimLine(world);
let aimT = 0;
function drawAim() {
  if (session.phase !== 'ready' || !ballUp()) { aimLine.hide(); return; }
  const s = tool.settings, { b, F } = ballFor(s), r = fly(b, F, false), li = r.pts.findIndex(q => q.phase !== 'flight'), end = li < 0 ? r.pts.length - 1 : li, arr = [];
  for (let i = 0; i < end; i += 2) { const q = r.pts[i].p; arr.push(q[0] + F.bx, q[1] + F.by, q[2] + F.bz); }
  const e = r.pts[end].p; arr.push(e[0] + F.bx, e[1] + F.by, e[2] + F.bz);
  aimLine.show(arr, [e[0] + F.bx, e[1] + F.by, e[2] + F.bz]);
}
function refreshAim() { clearTimeout(aimT); aimT = setTimeout(drawAim, 0); renderMode(); }
aimLine.onDrag({ enabled: () => session.phase === 'ready', start: () => { if (tool.autoAim) tool.setAutoAim(false); }, move: d => { state.aim = Math.max(-40, Math.min(40, state.aim + d)); holdStance(); drawAim(); }, end: () => drawAim() });

/* ---------- the shot tool ---------- */
let lastK = 0.5;
const tool = createSimTool($('hitbar'), {
  clubs: SHORT_CLUBS, auto: true, aimToggle: true, autoDistance: true, pctMin: 6, seedPct: () => Math.round(lastK * 100),
  note: 'Your R10 swings fly exactly as you hit them. The bar is the length of your swing: short for a chip, longer for a pitch. Auto-aim plays the shot to the pin (or into the ring).',
  onChange: () => refreshAim(),
  onShot: s => swing(s),
});
function swing(s) {
  if (session.phase !== 'ready' || !ballUp()) return;
  initAudio();
  const { b, k } = ballFor(s); lastK = k;
  launch(s.ideal ? b : amateurMiss(b), false, { club: SHORT_CLUBS[s.club].id });
}

/* ---------- flight ---------- */
function launch(shot, live, { club = null } = {}) {
  if (!session.shot()) return;
  const clubId = club || SHORT_CLUBS[tool.settings.club].id;
  if (!live) recorder.capture(shot, { live: false, club: clubId });   // kept only with ?recsim=1
  const F = shotFrame(), lie = lieNow(), r = fly(shot, F, true);
  for (const p of r.pts) { p.p[0] += F.bx; p.p[1] += F.by; p.p[2] += F.bz; }
  const li = r.pts.findIndex(p => p.phase !== 'flight');
  state.flight = { r, t: 0, shot, live, lie, club: clubId, landIdx: li < 0 ? r.pts.length - 1 : li, tracer: makeTracer(CLUB_COLOURS[clubId]), arr: [], from: [F.bx, F.bz], look: { ...session.look }, spot: state.spot, pin: state.pin, ring: state.ring && ringAt(state.ring, lookNow().ang) };
  if (spotNow().fixed) bay.shot();
  tool.setEnabled(false); aimLine.hide(); landMark.visible = restDisc.visible = false; $('tagLand').hidden = $('tagRest').hidden = true;
  $('btnAgain').hidden = true; $('rResult').textContent = ''; $('rResult').className = 'pResult';
  pics.cur = { club: clubId, shot, r, note: '' }; pics.show = 'shot'; $('clubStrip').hidden = true; renderPics();
  strikeSound(shot.Speed);
}
function finishShot() {
  const f = state.flight, r = f.r, P = r.pts, land = P[f.landIdx].p, rest = P[P.length - 1].p, holed = r.outcome === 'holed';
  const start = f.from, onGreen = surface(land[0], land[2]) === 'green';
  let txt, res, good = false;
  if (state.mode === 'landing' && f.ring) {
    res = landingResult({ start, land: [land[0], land[2]], rest: [rest[0], rest[2]], ring: f.ring });
    state.shots.push({ club: f.club, rollYd: res.rollYd, onGreen });
    const rel = releaseOf(state.shots.filter(s => s.club === f.club))[f.club];
    txt = landingText(res); good = res.inRing;
    $('rNote').hidden = !rel; if (rel) $('rNote').textContent = `${f.club} rolls out ${rel.roll.toFixed(1)} yd on this green (${rel.n} shot${rel.n > 1 ? 's' : ''})`;
  } else {
    res = freeResult({ start, land: [land[0], land[2]], rest: [rest[0], rest[2]], pin: T.holeAt(f.pin, f.look.ang) });
    txt = freeText(res, holed); good = holed || res.leftFt < 6;
    $('rNote').hidden = true;
  }
  $('rResult').textContent = txt; $('rResult').className = `pResult${good ? ' good' : ''}`;
  if (pics.cur) { pics.cur.note = txt; pics.cur.good = good; pics.cur.sub = $('rNote').hidden ? '' : $('rNote').textContent; pics.last = pics.cur; pics.show = 'shot'; }
  // the grouping: where it finished (or came down, in Landing spot) against this shot's own target and line
  {
    const tg = state.mode === 'landing' && f.ring ? [f.ring.x, f.ring.z] : T.holeAt(f.pin, f.look.ang), R2 = [rest[0], rest[2]];
    const g = { id: ++groupN, key: groupKey(f.look, f.spot, f.pin, state.mode === 'landing' ? state.ring : null, state.mode), spot: f.spot, mode: state.mode, club: f.club, holed, p: holed ? { along: 0, side: 0 } : groupPoint(start, tg, R2) };
    if (state.mode === 'landing') { g.land = groupPoint(start, tg, [land[0], land[2]]); g.inRing = !!res.inRing; }
    state.group.push(g); if (state.group.length > 300) state.group.shift();
  }
  restDisc.position.set(rest[0], rest[1] + 0.03, rest[2]); restDisc.visible = !holed;
  const yd1 = v => Math.round(v * 10) / 10;
  const out = { carry: yd1(Math.hypot(land[0] - start[0], land[2] - start[1]) / YD), total: yd1(Math.hypot(rest[0] - start[0], rest[2] - start[1]) / YD), offline: 0,
    short: { mode: state.mode, spot: f.spot, lie: f.lie, ang: f.look.ang, shape: f.look.shape.id === 'shuffle' ? `shuffle ${f.look.shape.seed}` : f.look.shape.id, severity: f.look.shape.severity, stimp: state.stimp, pin: f.pin + 1, holed,
      ...(state.mode === 'landing' ? { ringYd: res.ringYd, inRing: res.inRing, rollYd: res.rollYd } : { leftFt: res.leftFt, longFt: res.longFt, rightFt: res.rightFt }) } };
  recorder.result(f.shot, out);
  state.last = { spot: f.spot, look: f.look, pin: f.pin, ring: state.ring };
  session.done();
  state.resultT = 0;
  $('btnAgain').hidden = false;
  renderPics();
}

let groupN = 0;

/* ---------- the corner map: the group at this spot in this mode, round what you're aiming at now ---------- */
// exact repeats only (Rhys, 2 December): the same spot, the same look (angle and shape) and the same pin (or ring), so a
// new look, a new pin or a new spot starts a new group; Again goes back to the last one's
const GROUP_N = 12;
function groupKey(look, spot, pin, ring, mode) {
  const sh = look.shape;
  return [mode, spot, Math.round(look.ang * 10), sh.id, sh.seed, sh.severity, ring ? `r${ring.u.toFixed(2)},${ring.w.toFixed(2)}` : `p${pin}`].join('|');
}
const keyNow = () => groupKey(session.look, state.spot, state.pin, state.mode === 'landing' ? state.ring : null, state.mode);
const groupNow = () => { const k = keyNow(); return state.group.filter(g => g.key === k).slice(-GROUP_N); };
const gmap = createGroupMap({ wrap: $('gmap'), canvas: $('gmapC'), caption: $('gmapCap'), onClear: () => { const k = keyNow(); state.group = state.group.filter(g => g.key !== k); } });
function drawMap(ang) {
  const look = { ...session.look, ang }, sp = ballSpot || (() => { const s = T.spotAt(state.spot, look); return [s.x, s.z]; })();
  const ring = state.mode === 'landing' && state.ring ? ringAt(state.ring, ang) : null;
  const target = ring ? [ring.x, ring.z] : T.holeAt(state.pin, ang);
  const holes = T.HOLES.map((h, i) => { const [x, z] = T.holeAt(i, ang); return { n: i + 1, x, z, active: !ring && i === state.pin }; });
  gmap.draw({ ang, from: sp, target, mode: state.mode, ring: ring && ring.r, shots: groupNow(), holes });
}

/* ---------- between shots: Again (the same shot) or a New look (the table turns and reshapes) ---------- */
function newLook({ spot = null, look = null } = {}) {
  if (session.phase === 'flight') { toast('After this shot'); }
  const pick = look ? { look, spot: spot ?? state.spot } : pickLook(session.target, R_, { severity: state.severity, spot: state.spot, moveSpot: prefs.move });
  state.prevLook = { look: session.look, spot: state.spot, ring: state.ring };
  session.request(pick.look);
  if (pick.spot !== state.spot) setSpot(pick.spot, { keepLook: true });
  state.lookN++;
  if (state.mode === 'landing') state.ring = pickRing(T.spotAt(state.spot, pick.look), pick.look, R_);
  renderTable();
}
function startMove() {
  ballSpot = null; aimLine.hide(); tool.setEnabled(false); restDisc.visible = landMark.visible = false; $('tagLand').hidden = $('tagRest').hidden = true;
  if (spotNow().fixed) { if (bay.phase === 'ready') bay.shot(); }
  hum(T.moveSeconds(session.look.ang, session.target.ang) + 0.2);
  $('rMode').textContent = MOVING_TXT;                              // the last shot's numbers stay up below
  table.setRing(null);
}
function again() {
  if (session.phase === 'flight' || session.phase === 'moving') return;
  const L = state.last;
  if (L && (L.look.ang !== session.look.ang || L.look.shape.seed !== session.look.shape.seed || L.look.shape.id !== session.look.shape.id)) {
    state.pin = L.pin; state.ring = L.ring; newLook({ look: L.look, spot: L.spot }); return;
  }
  if (session.phase === 'result') { session.next(); arrive(); }
}
// the table has stopped (or the result was read): the ball goes down at the spot
function arrive() {
  if (state.mode === 'landing' && !state.ring) state.ring = pickRing(spotNow(), session.look, R_);
  table.setRing(state.mode === 'landing' ? state.ring : null);
  // the last shot's numbers stay up until the next shot
  placeBall(); holdStance();
}

/* ---------- spots and pins ---------- */
function setSpot(yd, { keepLook = false } = {}) {
  if (session.phase === 'flight') return;
  state.spot = yd; state.aim = 0;
  clearTracers();
  if (state.mode === 'landing') state.ring = pickRing(T.spotAt(yd, session.target), session.target, R_);
  ballSpot = null;
  bay.shot();                                   // the drum here is empty until the ball comes up
  if (!keepLook && session.phase !== 'moving') { if (session.phase === 'result') session.next(); arrive(); }
  holdStance(); renderTable();
}
function setPin(i) {
  if (session.phase === 'flight') return;
  if (session.phase === 'result') session.next();            // a new target: back to the ball now (no 3 s wait)
  state.pin = i; table.setActive(i); state.aim = 0; renderPins(); holdStance(); seedSwing(); refreshAim();
}
function renderPins() {
  $('pinRow').hidden = state.mode === 'landing';
  document.querySelectorAll('#pinRow button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.pin === state.pin)));
}
document.querySelectorAll('#pinRow button').forEach(b => b.onclick = () => { if (!busy() && +b.dataset.pin !== state.pin) { setPin(+b.dataset.pin); planning(); } });

/* ---------- the readout's mode line ---------- */
function renderMode() {
  const s = spotNow(), tg = targetXZ(), d = Math.hypot(tg[0] - s.x, tg[1] - s.z) / YD;
  const where = s.fixed ? `${state.spot} yd` : 'Apron';
  $('rMode').textContent = state.mode === 'landing' ? `Landing spot · ${where} · the ring ${Math.round(d)} yd` : `Free practice · ${where} · hole ${state.pin + 1}, ${Math.round(d)} yd`;
  const only = toolOnly(d, prefs.r10);
  if (session.phase === 'ready' && only) { $('rNote').hidden = false; $('rNote').textContent = 'Tool only: your R10 may not read a chip this short'; }
  else if (session.phase === 'ready' && $('rNote').textContent.startsWith('Tool only')) $('rNote').hidden = true;
  tool.suggest({ club: suggestClub(d) });
  renderPics();
}

/* ---------- the picture bar (src/shot-pictures.js) ---------- */
// Before the swing: the lie bottom left (the drum's surface, or the apron) and the ask right (the distance to the hole or
// the ring). After it: impact bottom left, spin and the flight right with the result under it ("4.2 ft left").
// The shot stays up until the next swing (Rhys, 5 December) or until you pick another pin, spot or mode.
const picsEl = $('pics');
const pics = { show: 'ahead', cur: null, last: null };
const picData = (rec, partial) => PIC.readShot(rec.shot, partial ? null : rec.r, { clubDelivery: CLUB_DELIVERY[rec.club] || { smash: 1.12, aoa: -5 }, trusted: clubTrust(rec.shot).ok });
const kindOf = id => PIC.clubKind(id);
function renderPics() {
  if (!picsEl) return;
  const W = picsEl.clientWidth || innerWidth, H = picsEl.clientHeight || innerHeight, det = picsDetail(), parts = { left: [], right: [], bottom: [] };
  const f = state.flight, flying = f && session.phase === 'flight' && pics.cur;
  const rec = flying ? pics.cur : pics.show === 'shot' && pics.last ? pics.last : null;
  if (rec) {
    const landed = !flying || f.picLanded, d = picData(rec, !landed), kind = kindOf(rec.club);
    if (det) parts.left.push(PIC.fromAboveFigure(d, { kind, lefty: lefty() }));
    parts.left.push(PIC.impactFigure(d, { detailed: det, kind }));
    const fd = flying && landed ? { ...picData(rec), total: null } : d;
    parts.right.push(PIC.spinFigure(d, { detailed: det, lefty: lefty() }), PIC.flightFigure(fd, { detailed: det, note: flying ? '' : [rec.note, rec.sub].filter(Boolean).join(' · ') }));
  } else {
    const sp = spotNow(), tg = targetXZ(), d = Math.hypot(tg[0] - sp.x, tg[1] - sp.z), dy = (ground(tg[0], tg[1]) ?? 0) - (ground(sp.x, sp.z) ?? 0);
    const only = toolOnly(d / YD, prefs.r10);
    parts.left.push(PIC.lieFigure({ surface: sp.fixed ? state.lie : 'fairway', name: sp.fixed ? '' : 'Apron', effect: sp.fixed ? `${state.spot} yd spot` : '' }, { kind: 'wedge' }));
    parts.right.push(PIC.askFigure({ yards: d / YD, dyFt: dy / 0.3048, name: state.mode === 'landing' ? 'The ring' : `Hole ${state.pin + 1}`, sub: only ? 'tool only: the R10 may miss it' : '' }));
  }
  const c = SHORT_CLUBS[tool.settings.club] || SHORT_CLUBS[0];
  parts.bottom.push(PIC.clubLabel(c.name + (tool.settings.clubAuto ? '' : ' ✓'), session.phase === 'ready' && ballUp() && (tool.on || launchMonitor.live) ? 'ready' : 'wait'));
  const out = PIC.compose(parts, W, H, { pad: PIC.safePad() });
  picsEl.setAttribute('viewBox', out.viewBox); picsEl.innerHTML = out.svg;
}
function planning() { if (pics.show !== 'ahead') { pics.show = 'ahead'; renderPics(); } }
picsEl.addEventListener('click', e => {
  if (e.target.closest('.pv-club')) { clubTap(); return; }
  if (e.target.closest('.pv-impact,.pv-spin,.pv-flight,.pv-ask,.pv-lie') && session.phase !== 'flight' && pics.last) { pics.show = pics.show === 'ahead' ? 'shot' : 'ahead'; renderPics(); }
});
// the club: Auto (the suggestion for this distance) or one of the wedges
function clubTap() {
  if (!tool.on && !launchMonitor.live) { toast('The R10 isn’t connected: connect it to swing'); $('lmBtn').click(); return; }
  const el = $('clubStrip');
  if (!el.hidden) { el.hidden = true; return; }
  const auto = tool.settings.clubAuto;
  el.innerHTML = `<button type="button" class="auto" data-i="auto" aria-pressed="${auto}"><b>Auto</b><span>${(SHORT_CLUBS[tool.settings.club] || {}).id || ''}</span></button>` + SHORT_CLUBS.map((c, i) => `<button type="button" data-i="${i}" aria-pressed="${!auto && i === tool.settings.club}"><b>${c.id}</b><span>${c.name.replace(' wedge', '')}</span></button>`).join('');
  el.hidden = false;
}
$('clubStrip').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; tool.setClub(b.dataset.i === 'auto' ? null : +b.dataset.i); refreshAim(); $('clubStrip').hidden = true; renderPics(); });
launchMonitor.addEventListener('status', () => renderPics());
addEventListener('resize', () => setTimeout(renderPics, 60));

/* ---------- the table's fly-out ---------- */
const press = (k, v) => document.querySelectorAll(`#table .cchips[data-k="${k}"] button`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));
{
  const box = document.querySelector('#table .cchips[data-k="spot"]');
  box.innerHTML = T.SPOTS.map(yd => `<button type="button" data-v="${yd}" title="${yd === T.SPOTS[0] ? 'On the table\'s apron, 5 yd short of the green after each turn' : yd + ' yd from the middle of the green'}">${yd === T.SPOTS[0] ? 'Apron' : yd}</button>`).join('');
}
function renderTable() {
  const L = session.target, sev = T.SEVERITY[L.shape.severity];
  $('tableText').textContent = `${state.spot === T.SPOTS[0] ? 'Apron' : state.spot + ' yd'} · ${spotNow().fixed ? ({ fairway: 'Fairway', rough: 'Rough', sand: 'Sand', desert: 'Native' })[state.lie] : 'apron'} · ${L.shape.id === 'shuffle' ? 'Shuffle' : T.namedShape(L.shape.id).name}`;
  press('spot', state.spot); press('lie', state.lie); press('shape', L.shape.id); press('strength', L.shape.severity);
  press('auto', prefs.auto ? 'on' : 'off'); press('move', prefs.move ? 'on' : 'off'); press('r10', prefs.r10); press('sound', prefs.sound ? 'on' : 'off');
  const fixed = state.spot !== T.SPOTS[0];
  document.querySelectorAll('#table .cchips[data-k="lie"] button').forEach(b => { b.disabled = !fixed; });
  $('lieHint').hidden = fixed;
  document.querySelector('#table .cstep[data-k="turn"] output').textContent = `${Math.round(L.ang)}°`;
  document.querySelector('#table .cstep[data-k="stimp"] output').textContent = `Stimp ${state.stimp}`;
  const [sd, su] = document.querySelectorAll('#table .cstep[data-k="stimp"] button'); sd.disabled = state.stimp <= STIMP_MIN; su.disabled = state.stimp >= sev.maxStimp;
}
const busy = () => { if (session.phase === 'flight') { toast('Wait for the ball to stop'); return true; } return false; };
document.querySelectorAll('#table .cchips[data-k="spot"] button').forEach(b => b.onclick = () => { if (!busy()) setSpot(+b.dataset.v); });
document.querySelectorAll('#table .cchips[data-k="lie"] button').forEach(b => b.onclick = () => {
  if (busy()) return;
  state.lie = b.dataset.v; bay.set({ surface: state.lie }); renderTable(); refreshAim();
});
document.querySelectorAll('#table .cstep[data-k="turn"] button').forEach(b => b.onclick = () => {
  if (busy()) return;
  const L = session.target; newLook({ look: lookOf({ ang: L.ang + 15 * +b.dataset.d, shape: L.shape }) });
});
document.querySelectorAll('#table .cchips[data-k="shape"] button').forEach(b => b.onclick = () => {
  if (busy()) return;
  const L = session.target, id = b.dataset.v, seed = id === 'shuffle' ? 1 + Math.floor(R_() * 9999) : null;
  newLook({ look: lookOf({ ang: L.ang, shape: { id, seed, severity: L.shape.severity } }) });
});
document.querySelectorAll('#table .cchips[data-k="strength"] button').forEach(b => b.onclick = () => {
  if (busy()) return;
  const L = session.target; state.severity = b.dataset.v;
  state.stimp = Math.min(state.stimp, T.SEVERITY[state.severity].maxStimp);
  newLook({ look: lookOf({ ang: L.ang, shape: { ...L.shape, severity: state.severity } }) });
});
document.querySelectorAll('#table .cstep[data-k="stimp"] button').forEach(b => b.onclick = () => {
  const max = T.SEVERITY[session.target.shape.severity].maxStimp;
  state.stimp = Math.max(STIMP_MIN, Math.min(max, state.stimp + 0.5 * +b.dataset.d)); solveCache.clear(); renderTable(); refreshAim();
});
for (const k of ['auto', 'move', 'sound']) document.querySelectorAll(`#table .cchips[data-k="${k}"] button`).forEach(b => b.onclick = () => { prefs[k] = b.dataset.v === 'on'; savePrefs(); renderTable(); });
document.querySelectorAll('#table .cchips[data-k="r10"] button').forEach(b => b.onclick = () => { prefs.r10 = +b.dataset.v; savePrefs(); renderTable(); renderMode(); });
function togglePanel(id, open) {
  const el = $(id), v = open ?? el.hidden;
  el.hidden = !v; if (id === 'table') $('btnTable').setAttribute('aria-expanded', String(v));
}
$('btnTable').onclick = () => togglePanel('table');
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => togglePanel(b.dataset.close, false));
$('btnModes').onclick = () => togglePanel('practice');
$('practice').addEventListener('click', e => { if (e.target === $('practice')) togglePanel('practice', false); });
document.querySelectorAll('#practice .pr-card').forEach(b => b.onclick = () => { togglePanel('practice', false); setMode(b.dataset.mode); planning(); });
$('btnLook').onclick = () => { if (!busy()) newLook(); };
$('btnAgain').onclick = () => again();
function setMode(m) {
  if (session.phase === 'flight') return;
  state.mode = m;
  document.querySelectorAll('#practice .pr-card').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === m)));
  state.ring = m === 'landing' ? pickRing(spotNow(), session.look, R_) : null;
  table.setRing(state.ring); state.aim = 0; solveCache.clear(); renderPins();
  holdStance(); seedSwing(); refreshAim();
  try { const q = new URLSearchParams(location.search); q.set('mode', m); history.replaceState(null, '', `?${q}`); } catch (e) { /* file: */ }
}

/* ---------- taps: a hole picks the pin, a drum picks the spot ---------- */
{
  const el = renderer.domElement, ray = new THREE.Raycaster(); let down = null;
  el.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; if (!$('table').hidden) togglePanel('table', false); });
  el.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return;
    down = null;
    if (session.phase === 'flight') return;
    const r = el.getBoundingClientRect();
    ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: -(e.clientY - r.top) / r.height * 2 + 1 }, camera);
    const o = ray.ray.origin, d = ray.ray.direction; let hit = null;
    for (let t = 0.5; t < 160; t += 0.08 + t * 0.004) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y <= ground(x, z)) { hit = [x, z]; break; } }
    if (!hit) return;
    const ang = lookNow().ang;
    let best = -1, bd = 3.0;
    T.HOLES.forEach((h, i) => { const [x, z] = T.holeAt(i, ang), dd = Math.hypot(x - hit[0], z - hit[1]); if (dd < bd) { bd = dd; best = i; } });
    if (best >= 0) { if (best !== state.pin) setPin(best); return; }
    for (const yd of T.SPOTS.slice(1)) if (Math.hypot(hit[0], hit[1] - yd * YD) < 3) { if (yd !== state.spot) setSpot(yd); return; }
  });
}

/* ---------- live swings: the session holds one that comes while the table moves, never drops it silently ---------- */
recorder.attach(launchMonitor, { page: 'short', mode: 'short', club: () => SHORT_CLUBS[tool.settings.club].id });
launchMonitor.addEventListener('shot', e => { initAudio(); session.live(e.detail); });
mountLaunchMonitorUI({ dot: $('lmDot'), text: $('lmText'), button: $('lmBtn') });

/* ---------- sound: the strike, and the actuators' hum while the table moves ---------- */
const audio = { ctx: null };
function initAudio() { try { if (!audio.ctx) audio.ctx = new (window.AudioContext || window.webkitAudioContext)(); else if (audio.ctx.state === 'suspended') audio.ctx.resume(); } catch (e) { audio.ctx = null; } }
addEventListener('pointerdown', initAudio, { passive: true });
function strikeSound(mph) {
  const ctx = audio.ctx; if (!ctx || window.__lowq) return;
  const t = ctx.currentTime, q = Math.min(1, mph / 60), o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(350, t + 0.06);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.25 + 0.35 * q, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.12);
}
function hum(sec) {
  const ctx = audio.ctx; if (!ctx || !prefs.sound || window.__lowq) return;
  const t = ctx.currentTime, out = ctx.createGain(), lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 240; lp.Q.value = 0.7;
  out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(0.08, t + 0.3); out.gain.setValueAtTime(0.08, t + sec - 0.35); out.gain.linearRampToValueAtTime(0, t + sec + 0.2);
  lp.connect(out).connect(ctx.destination);
  for (const [f, type, gn] of [[46, 'sawtooth', 0.6], [69, 'sawtooth', 0.35], [92, 'triangle', 0.25]]) {
    const o = ctx.createOscillator(), og = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f * 0.94, t); o.frequency.linearRampToValueAtTime(f, t + 0.5);
    og.gain.value = gn; o.connect(og).connect(lp); o.start(t); o.stop(t + sec + 0.3);
  }
}

/* ---------- toast, portrait nudge, keys ---------- */
let toastT = 0; function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400); }
{
  const portrait = matchMedia('(orientation: portrait) and (pointer: coarse)'); let dismissed = false;
  const check = () => { $('rotate').hidden = dismissed || !portrait.matches; };
  $('rotateOk').onclick = () => { dismissed = true; check(); };
  portrait.addEventListener ? portrait.addEventListener('change', check) : portrait.addListener(check); check();
}
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input, select, textarea')) return;
  if (e.code === 'Space' || e.key === 'h' || e.key === 'H') { e.preventDefault(); tool.shoot(false); }
  if (e.key === 'i' || e.key === 'I') tool.shoot(true);
  if (e.key === 'n' || e.key === 'N') newLook();
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && session.phase === 'ready') { if (tool.autoAim) tool.setAutoAim(false); state.aim += e.key === 'ArrowLeft' ? -0.5 : 0.5; holdStance(); drawAim(); }
});

/* ---------- the loop ---------- */
let clock = 0, moveSeen = null;
const tmp = new THREE.Vector3();
function step(dt) {
  clock += dt;
  world.tick(clock); if (world.animate) world.animate(clock, 0.6);
  // the table: turning and reshaping (a move may start from a button, a setting, or a shot finishing), or still
  if (session.phase === 'moving' && moveSeen !== session.target) { moveSeen = session.target; startMove(); }
  const ev = session.step(dt), cur = session.current();
  table.pose(cur.ang, cur.shape);
  if (session.phase === 'moving') holdStance();
  if (ev === 'arrived') { moveSeen = null; arrive(); }
  // the drum at a fixed spot: pan, then the ball rises; a swing held meanwhile plays once it's up
  bay.step(dt);
  if (drumIdx() >= 0) world.poseDrum(drumIdx(), bay.state.angle);
  syncTool();
  // the ball
  const f = state.flight;
  if (f && session.phase === 'flight') {
    f.t += dt;
    const P = f.r.pts; let i = f.i || 0;
    while (i < P.length - 1 && P[i + 1].t <= f.t) i++;
    f.i = i;
    const a = P[i], b = P[Math.min(i + 1, P.length - 1)], k = b.t > a.t ? Math.min(1, (f.t - a.t) / (b.t - a.t)) : 1;
    ball.position.set(a.p[0] + (b.p[0] - a.p[0]) * k, a.p[1] + (b.p[1] - a.p[1]) * k + BALL_R, a.p[2] + (b.p[2] - a.p[2]) * k);
    const arr = f.arr; arr.length = 0;
    for (let j = 0; j <= Math.min(i, f.landIdx); j += 3) arr.push(P[j].p[0], P[j].p[1] + BALL_R, P[j].p[2]);
    if (i <= f.landIdx) arr.push(ball.position.x, ball.position.y, ball.position.z);
    setTracer(f.tracer, arr);
    if (i >= f.landIdx && !f.picLanded) { f.picLanded = true; renderPics(); }
    if (i >= f.landIdx && !landMark.visible) { const lp = P[f.landIdx].p; landMark.position.set(lp[0], lp[1] + 0.03, lp[2]); landMark.visible = true; }
    if (i >= P.length - 1) { if (f.r.outcome === 'holed') ball.position.y -= 0.08; finishShot(); }
  } else if (session.phase === 'result') {
    state.resultT += dt;
    if (state.resultT > 2.8) { state.resultT = -1e9; if (prefs.auto) newLook(); else again(); }
  } else if (ballSpot) {
    const fixed = spotNow().fixed, kUp = fixed ? bay.state.ball : 1;
    const gy = fixed ? ground(...ballSpot) + 0.03 : ground(...ballSpot);
    ball.position.set(ballSpot[0], gy + BALL_R - (1 - kUp) * 0.075 - (fixed && (state.lie === 'rough' || state.lie === 'sand') ? 0.012 : 0), ballSpot[1]);
    ball.visible = !fixed || kUp > 0.01;
    if (session.phase === 'ready' && !cam.from && !window.__pose) holdStance();
  } else ball.visible = false;
  if (session.phase === 'flight' || session.phase === 'result') ball.visible = true;
  // markers keep a readable size
  const sc = o => THREE.MathUtils.clamp(camera.position.distanceTo(o.position) * 0.008, 0.12, 2.4);
  if (landMark.visible) landMark.scale.setScalar(sc(landMark));
  if (restDisc.visible) restDisc.scale.setScalar(sc(restDisc) * 0.6);
  // a ball far off keeps a couple of pixels
  const camD = camera.position.distanceTo(ball.position), pxPerM = innerHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * camD);
  ball.scale.setScalar(Math.max(1, 1.6 / (BALL_R * 2 * pxPerM)));
  tickCam(dt); table.facePins(camera.position.x, camera.position.z);
  drawMap(cur.ang);
  void tmp;
}
let fitW = 0, fitH = 0;
const baseFov = () => { const a = camera.aspect, h = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(62) / 2) / a)); return Math.max(50, Math.min(78, h)); };
function fit() {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h || (w === fitW && h === fitH)) return;
  fitW = w; fitH = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = baseFov(); camera.updateProjectionMatrix(); resizeLines();
  if (!cam.from) holdStance(true);
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  fit(); step(dt); renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
// test hooks: step the sim; render every Nth step like real play
window.__advance = (sec, every) => { for (let i = 0; i < sec * 30; i++) { step(1 / 30); if (every && i % every === 0) renderer.render(scene, camera); } renderer.render(scene, camera); };
window.__short = {
  state, session, table, prefs, tool, gmap, setSpot, setPin, setMode, newLook, again,
  shoot(pct, ideal = true, club = 3) { tool.setAutoAim(false); tool.setClub(club); tool.setPct(pct, { silent: true }); swing({ ...tool.settings, club, pct, ideal }); },
  auto(ideal = true) { tool.setAutoAim(true); swing({ ...tool.settings, ideal }); },
  live(shot) { return session.live(shot); },
  finish() { if (session.phase === 'moving' && moveSeen !== session.target) { moveSeen = session.target; startMove(); } const was = session.phase; session.finish(); const cur = session.current(); table.pose(cur.ang, cur.shape); if (was === 'moving') { moveSeen = null; arrive(); } for (let i = 0; i < 200 && !bay.ready; i++) bay.step(0.05); if (drumIdx() >= 0) world.poseDrum(drumIdx(), bay.state.angle); syncTool(); },
  pose(instant = true) { holdStance(instant); },
  hideAim() { aimLine.hide(); clearTimeout(aimT); },
  get ballUp() { return ballUp(); }, get cam() { return { pos: camera.position.toArray(), quat: camera.quaternion.toArray(), moving: !!cam.from }; },
};

keepAwake();
fit();
state.stimp = 10;
{
  const q = new URLSearchParams(location.search), m = q.get('mode'), sp = +q.get('spot');
  if (T.SPOTS.includes(sp)) state.spot = sp;
  renderTable();
  placeBall(); holdStance(true); bay.set({ surface: state.lie });
  if (m === 'free' || m === 'landing') setMode(m); else { setMode('free'); togglePanel('practice', true); }
}
requestAnimationFrame(t => { last = t; frame(t); });
