// The zombies game (zombies.html; working name "The Long Night"), stage 1: the core. The project's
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
import { stanceView } from '../stance.js';
import { createAmbience } from '../minigames/night-ambience.js';
import { PARK, YD, station, windowOf, facing, nodePos, route, fieldOf } from './park-map.js';
import { createRun, TUNE, DIFFICULTIES, CHALLENGES, blastYd, packsInView, leadPoint, POINTS } from './zombies-logic.js';
import { createParkScene } from './park-scene.js';
import { createHorde } from './horde.js';
import { createMapUI } from './map-ui.js';

const MAP = PARK;
const LOWQ = !!window.__lowq;
const $ = s => document.querySelector(s);
const fmt = n => Math.round(n).toLocaleString();
const V3 = THREE.Vector3, UP = new V3(0, 1, 0), FWD = new V3(0, 0, -1), ORIGIN = new V3(0, 0, 0);

/* ---------------- tuning (the hidden panel; remembered) ---------------- */
const TUNE_KEY = 'vibegolf.zombies.tune';
const tune = { ...TUNE };
try { Object.assign(tune, JSON.parse(localStorage.getItem(TUNE_KEY) || '{}')); } catch (e) { /* none */ }
const TUNE_UI = [
  ['walkYdS', 'Walk speed (yd/s)', 0.5, 3, 0.05], ['packMin', 'Pack size, fewest', 1, 8, 1], ['packMax', 'Pack size, most', 2, 12, 1],
  ['packYd', 'Pack spread (yd)', 4, 40, 1], ['splitYd', 'Split distance (yd)', 30, 200, 5], ['blastMinYd', 'Blast at 60 mph (yd)', 1, 12, 0.5],
  ['blastMaxYd', 'Blast at 150 mph (yd)', 4, 30, 0.5], ['boardSecs', 'A board every (s)', 2, 30, 0.5], ['repairSecs', 'Repair a board (s)', 0.3, 4, 0.1],
  ['breather', 'Breather (s)', 5, 120, 5], ['round1', 'Zombies in round 1', 1, 20, 1], ['roundStep', 'More each round', 0, 10, 1],
  ['packGap', 'Seconds between packs', 2, 40, 1], ['trigYd', 'Contraption target radius (yd)', 1, 12, 0.5], ['rearmCost', 'Re-arm cost', 0, 2000, 50], ['rearmSecs', 'Re-arm time (s)', 0.5, 10, 0.5], ['maxAlive', 'Most alive at once', 4, 48, 1], ['fov', 'Window view (°)', 30, 70, 1],
  ['loftFov', 'Loft scope (°)', 10, 50, 1], ['highlight', 'Pack highlight (0–1)', 0, 1, 0.1],
];

/* ---------------- the scene and the shot view ---------------- */
const P = createParkScene($('#stage'), MAP, { lowq: LOWQ });
const { renderer, scene, camera } = P;
// the shot view gets the park's ground in the scene's frame; the camera is ours (walks, the scope), so its
// own stance is overridden each frame with the same stance maths
const sv = createShotView({ renderer, scene, camera, groundAt: P.groundAt, sunDir: P.sunDir, aimShadows: () => {} }, { tracerColor: '#ffd59a' });
const horde = createHorde({ scene, camera, P, map: MAP });
const amb = createAmbience(() => kit.sfx.on);

/* ---------------- the kit ---------------- */
const kit = createKit({
  id: 'zombies', title: 'The Long Night', accent: '#d84a3a', mode: 'run', idealShot: true, clubs: CLUBS,
  multiplier: false, clubLabel: false, recordClub: false,
  blurb: 'Hold the old arcade. Zombies come across the park in rounds; your ball explodes where it lands. Move between the windows, keep the boards up, and last as many rounds as you can.',
  rules: [
    'The ball explodes where it lands: a <b>full swing blasts bigger</b> than a pitch.',
    '<b>Long kills pay more</b>: 60 inside 75 yd, 90 to 150, 130 beyond, +40 landing right on one.',
    'Packs <b>split about 100 yd out</b>, some round the corner to the other window. <b>Tap the map</b> to see them and to move.',
    'At a window, <b>Repair</b> puts boards back (10 points each). Each window has a <b>contraption</b>: pitch onto its lit target out in the field to clear the zombies at the window, then <b>Re-arm</b> it there. The first window they climb through ends the run.',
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
  <div class="zg-act"><button class="zg-btn" data-z="repair" hidden></button><button class="zg-btn trap" data-z="rearm" hidden></button><button class="zg-btn ghost" data-z="next" hidden>Start the next round</button></div>
  <div class="zg-load glass" data-z="load">Loading zombies…</div>
  <button class="zg-tuneBtn glass" data-z="tuneBtn" hidden>Tune</button>
  <div class="zg-tune glass" data-z="tune" hidden></div>
  <div class="zg-hurt" data-z="hurt"></div><div class="zg-flash" data-z="flash"></div>
  <div class="zg-black" data-z="black"><h2 data-z="survived"></h2></div>`;
document.body.appendChild(hud);
const Z = {}; hud.querySelectorAll('[data-z]').forEach(el => { Z[el.dataset.z] = el; });
const mapSlot = document.createElement('div'); mapSlot.className = 'zg-map vg-map glass';
document.querySelector('#mg .mg-tr').appendChild(mapSlot);
const mapUI = createMapUI({ map: MAP, corner: mapSlot, onGo: h => { if (h.kind === 'window') walkTo(h.id); }, onNote: t => kit.toast(t, 1800) });

/* ---------------- state ---------------- */
const G = {
  run: null, at: 'N', st: station(MAP, 'N'), room: 'arcade', walk: null, queued: null, flight: false, repairing: null,
  target: null, pinned: null, over: false, ending: null, started: false, fov: tune.fov, t: 0, warnT: 0, lastShot: null, animMs: 0,
};
const diff = () => kit.player ? kit.player.difficulty : DIFFICULTIES[1];

/* ---------------- the camera: standing over the ball, or walking ---------------- */
const vfov = f => (camera.aspect >= 1 ? f : Math.max(f, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(31)) / camera.aspect))));
function stancePose(fov) { const v = stanceView(ORIGIN, FWD, vfov(fov), {}); const m = new THREE.Matrix4().lookAt(v.pos, v.look, UP); return { pos: v.pos, q: new THREE.Quaternion().setFromRotationMatrix(m) }; }
// a station's stance in the park's own (world) frame
function stanceWorld(st, fov) {
  const s = stancePose(fov), h = THREE.MathUtils.degToRad(st.heading), qy = new THREE.Quaternion().setFromAxisAngle(UP, -h);
  return { pos: s.pos.clone().applyQuaternion(qy).add(new V3(...st.ball)), q: qy.clone().multiply(s.q) };
}
const rootQ = () => P.root.quaternion;
function camWorld() { // the camera's current pose in the park's frame
  const pos = P.toWorld(camera.position.clone()), q = rootQ().clone().invert().multiply(camera.quaternion);
  return { pos, q };
}
function setCam(posW, qW, fov) {
  camera.position.copy(P.toScene(posW.clone())); camera.quaternion.copy(rootQ()).multiply(qW);
  camera.fov = vfov(fov); camera.updateProjectionMatrix();
}
const fovFor = st => (st.upper ? tune.loftFov : tune.fov);

/* ---------------- walking between windows ---------------- */
// You never steer: tap the map, and the camera walks you there at head height, turning from the window,
// crossing the room and settling at the mat. No cuts.
function walkTo(winId) {
  if (!G.run || G.over || !G.started) return;
  const w = windowOf(MAP, winId); if (!w || !G.run.winLive(winId) && !w.upper) { kit.toast('That window’s room is shut', 1600); return; }
  if (G.flight) { G.queued = winId; kit.toast(`To the ${w.name.toLowerCase()} once this ball lands`, 1400); return; }
  if (!G.walk && G.at === winId) return;
  stopRepair();
  const from = camWorld(), dst = station(MAP, winId), end = stanceWorld(dst, fovFor(dst));
  // through the room hubs between where you are and the window's room
  const open = new Set(); // doors bought (stage 2)
  const hubs = route(MAP, G.room, dst.room, open) || [dst.room];
  const pts = [from.pos.clone()];
  for (const n of hubs) { const p = new V3(...nodePos(MAP, n)); if (p.distanceTo(pts[pts.length - 1]) > 0.8 && p.distanceTo(end.pos) > 0.8) pts.push(p); }
  pts.push(end.pos.clone());
  if (pts.length === 2) pts.splice(1, 0, from.pos.clone().lerp(end.pos, 0.5).add(new V3(0, 0.05, 0)));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const len = curve.getLength();
  const quick = 1; // Quick feet halves it (stage 2)
  const dur = (1.3 + len / 2.6) * quick;
  P.setFrame(dst); // the park turns to the new window now; the camera is placed from its world pose each frame
  G.walk = { curve, q0: from.q, q1: end.q, dur, t: 0, dest: winId, fov0: camera.fov, fov1: fovFor(dst), len };
  G.at = null; G.st = dst; G.room = dst.room;
  sv.address(false); sv.ball.visible = false;
  kit.phase = 'walk'; mapUI.hide();
  stepSfx(0);
}
const easeIO = u => u * u * u * (u * (u * 6 - 15) + 10);
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function stepWalk(dt) {
  const W = G.walk; W.t += dt;
  const u = Math.min(1, W.t / W.dur), s = easeIO(u);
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
  const W = G.walk; G.walk = null; G.at = W.dest; G.st = station(MAP, W.dest);
  sv.address(false);
  if (!G.over) { kit.phase = 'aim'; G.pinned = null; updateTarget(true); }
}

/* ---------------- shots and blasts ---------------- */
const simScene = b => simulate(b, { groundAt: P.groundAt, surfaceAt: P.surfaceAt });
const toolShot = makeToolShot(simScene, CLUBS);
kit.aimLine({ world: { renderer, scene, camera }, view: sv, sim: simScene, ideal: s => { const t = s.target || aimPoint(); return t ? toolShot(t, { ...s, ideal: true }).ball : null; } });
kit.on('hit', s => launch(s.ball, 'Sim'));
kit.on('ideal', s => launch(s.ball, 'Ideal'));
kit.live(shot => launch(shot, 'R10'), () => !!G.at && !G.walk && !G.over && !G.repairing);

function launch(ball, src) {
  if (!G.run || G.over || !G.at || G.walk) return;
  stopRepair();
  kit.phase = 'flight'; G.flight = true;
  const r = simScene(ball);
  const li = r.pts.findIndex(p => p.phase !== 'flight');
  const pts = r.pts.slice(0, (li < 0 ? r.pts.length - 1 : li) + 1); // it explodes where it lands
  const fl = sv.fly({ ...r, pts });
  const mph = ball.Speed || 0;
  G.lastShot = { src, mph, carry: r.carry, blastYd: blastYd(mph, G.run.tune, diff().blast) };
  kit.sfx.tone(160, { len: 0.08, vol: 0.25, type: 'triangle' }); kit.sfx.noise(0.08, 3000, 0.5);
  fl.onLand = () => { const p = fl.pts[fl.pts.length - 1].p; sv.ball.visible = false; blastAt(new V3(p[0], p[1], p[2])); };
}
function blastAt(pScene) {
  const run = G.run, S = G.lastShot, at = P.toWorld(pScene.clone()), rM = S.blastYd * YD;
  at.y = P.groundWorld(at.x, at.z);
  explosion(at, rM);
  const st = G.st, from = { x: st.ball[0], z: st.ball[2] };
  const res = run.blast({ x: at.x, z: at.z }, rM, from);
  for (const f of res.fired) fireTrap(f);
  for (const k of res.kills) {
    if (k.trap) { const w = windowOf(MAP, k.trap); horde.kill(k.z, { x: w.at[0], z: w.at[1] }, 7); }
    else horde.kill(k.z, at, rM);
    blood(new V3(k.z.x, P.floorAt(k.z.x, k.z.z) + 1.2, k.z.z));
  }
  const n = res.kills.length, longest = n ? Math.max(...res.kills.map(k => k.distYd)) : 0;
  if (n) {
    kit.stat('kills', n); kit.statMax('bestBlast', n);
    const lk = res.kills.filter(k => k.distYd >= POINTS.farYd).length, dk = res.kills.filter(k => k.direct).length;
    if (lk) kit.stat('longKills', lk); if (dk) kit.stat('directs', dk);
    floatPts(res.pts);
    if (res.fired.length) {}
    else if (n >= 4) kit.splash(`${n} DOWN`, { gold: true, sub: `+${res.pts}` });
    else if (lk) kit.splash('LONG SHOT', { sub: `${Math.round(longest)} yd · +${res.pts}` });
  } else {
    const near = run.zombies.filter(z => z.state !== 'dead').reduce((m, z) => Math.min(m, Math.hypot(z.x - at.x, z.z - at.z)), Infinity);
    if (near < rM + 6 * YD) kit.soClose(Math.max(0.1, (near - rM) / YD));
  }
  syncStats();
  kit.showResult(`
    <div class="top"><span class="lbl">${kit.player.name} · ${S.src}</span><span class="pts ${res.pts ? '' : 'zero'}">${res.pts ? '+' + res.pts : '0'}</span></div>
    <div class="items"><span><b>${n}</b> ${n === 1 ? 'kill' : 'kills'}${n ? ` · longest <b>${Math.round(longest)}</b> yd` : ''}</span>
    ${res.kills.some(k => k.direct) ? '<span><b>Right on one</b> · +40</span>' : ''}</div>
    <div class="meta"><span>Blast <b>${S.blastYd.toFixed(1)} yd</b></span><span><b>${Math.round(S.mph)}</b> mph</span><span><b>${Math.round(S.carry)}</b> yd carry</span></div>`);
  setTimeout(() => {
    G.flight = false;
    if (G.over) return;
    if (G.queued) { const q = G.queued; G.queued = null; walkTo(q); return; }
    if (G.at) { sv.address(false); kit.phase = 'aim'; updateTarget(true); }
  }, 1300);
}

/* ---------------- a window's contraption fires ---------------- */
const TRAP_WORD = { breaker: 'BREAKER!', gas: 'GAS JETS', gondola: 'GONDOLA DROP', car: 'RUNAWAY CAR' };
function fireTrap(f) {
  const T = P.traps[f.win], w = windowOf(MAP, f.win); if (!T) return;
  T.fire();
  kit.splash(TRAP_WORD[f.kind], { gold: true, sub: f.kills ? `${f.kills} cleared off the ${w.name.toLowerCase()}` : `the ${w.name.toLowerCase()}` });
  const pan = panOf(f.win);
  if (f.kind === 'breaker') {
    P.flash.color.setHex(0x8ccaff); P.flash.position.set(w.at[0] + facing(w.heading)[0], MAP.floors.ground + 2, w.at[1] + facing(w.heading)[1]); P.flash.intensity = 10; flashT = 1.4;
    for (let i = 0; i < 9; i++) burst({ len: 0.12 + Math.random() * 0.2, freq: 2500 + Math.random() * 3000, q: 0.8, vol: 0.32, pan, t: i * 0.15 + Math.random() * 0.08, type: 'highpass' });
    burst({ len: 1.5, freq: 120, q: 8, vol: 0.25, pan });
  } else if (f.kind === 'gas') { burst({ len: 2.2, freq: 500, q: 0.6, vol: 0.5, pan, type: 'lowpass' }); burst({ len: 0.4, freq: 1800, q: 1, vol: 0.2, pan }); }
  else if (f.kind === 'gondola') { burst({ len: 0.3, freq: 3000, q: 2, vol: 0.2, pan }); burst({ len: 0.9, freq: 140, q: 1, vol: 0.7, pan, t: 0.6, type: 'lowpass' }); }
  else if (f.kind === 'car') { burst({ len: 1.6, freq: 260, q: 2, vol: 0.4, pan, type: 'lowpass' }); burst({ len: 0.5, freq: 200, q: 1, vol: 0.6, pan, t: 0.5, type: 'lowpass' }); }
}

/* ---------------- effects (in the park's frame, so they stay put when you walk) ---------------- */
const sparkTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();
const fx = [];
function particles(at, { n = 120, colors = [0xffb040, 0xff5a20], speed = 14, up = 10, size = 1.4, life = 1.4, gravity = 14, additive = true } = {}) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), vel = [], c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    pos.set([at.x, at.y + 0.3, at.z], i * 3);
    const a = Math.random() * 6.28, sp = speed * (0.3 + Math.random());
    vel.push(new V3(Math.cos(a) * sp, up * (0.4 + Math.random()), Math.sin(a) * sp));
    c.setHex(colors[Math.floor(Math.random() * colors.length)]); col.set([c.r, c.g, c.b], i * 3);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.PointsMaterial({ size, map: sparkTex, vertexColors: true, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: !additive });
  const p = new THREE.Points(geo, m); p.frustumCulled = false; p.renderOrder = 5; P.root.add(p);
  fx.push({ kind: 'pts', obj: p, vel, age: 0, life, gravity, size, floor: at.y });
}
let flashT = 0, shake = 0;
const ringGeo = new THREE.RingGeometry(0.92, 1, 64).rotateX(-Math.PI / 2);
function explosion(at, radiusM) {
  const big = radiusM > 7;
  const fb = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffb050, transparent: true, depthWrite: false, toneMapped: false }));
  fb.position.copy(at); P.root.add(fb); fx.push({ kind: 'ball', obj: fb, age: 0, life: 1.0, r: Math.max(2.5, radiusM * 0.55) });
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1, 1, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xff8a30, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide }));
  col.geometry.translate(0, 0.5, 0); col.position.copy(at); P.root.add(col); fx.push({ kind: 'col', obj: col, age: 0, life: 0.8, r: Math.max(1.5, radiusM * 0.3), h: big ? 16 : 8 });
  // the blast's size on the ground, so you can see what it covered
  const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffd080, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  ring.position.set(at.x, at.y + 0.15, at.z); ring.renderOrder = 4; P.root.add(ring); fx.push({ kind: 'ring', obj: ring, age: 0, life: 1.1, r: radiusM });
  particles(at, { n: big ? 160 : 70, speed: Math.max(6, radiusM * 0.9), up: 12, size: big ? 2.4 : 1.3 });
  particles(at, { n: 60, colors: [0x3a2c20, 0x5a4630], speed: Math.max(5, radiusM * 0.6), up: 12, size: 1.1, life: 1.8, additive: false });
  P.flash.color.setHex(0xffa040); P.flash.position.set(at.x, at.y + 4, at.z); P.flash.intensity = big ? 14 : 6; flashT = 0.5;
  shake = Math.max(shake, big ? 0.3 : 0.12);
  kit.sfx.boom();
}
function blood(at) { particles(at, { n: 34, colors: [0x7a0808, 0x4a0404, 0x9a1010], speed: 4, up: 5, size: 0.5, life: 1.2, gravity: 14, additive: false }); }
function animateFx(dt) {
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i]; f.age += dt; const u = f.age / f.life;
    if (f.kind === 'pts') {
      const p = f.obj.geometry.attributes.position, drag = Math.exp(-1.8 * dt);
      for (let k = 0; k < f.vel.length; k++) { const v = f.vel[k]; v.multiplyScalar(drag); v.y -= f.gravity * dt; let y = p.getY(k) + v.y * dt; if (y < f.floor + 0.05) { y = f.floor + 0.05; v.y *= -0.2; v.x *= 0.6; v.z *= 0.6; } p.setXYZ(k, p.getX(k) + v.x * dt, y, p.getZ(k) + v.z * dt); }
      p.needsUpdate = true; f.obj.material.opacity = Math.max(0, 1 - u * u); f.obj.material.size = f.size * (1 - 0.4 * u);
    } else if (f.kind === 'ball') { f.obj.scale.setScalar(f.r * (0.3 + 1.2 * Math.sqrt(Math.min(1, u * 1.6)))); f.obj.material.opacity = Math.max(0, 1 - u) * 0.9; f.obj.material.color.setHSL(0.08 - 0.06 * u, 1, 0.6 - 0.35 * u); }
    else if (f.kind === 'col') { const e = Math.min(1, u * 3); f.obj.scale.set(f.r * (0.6 + 0.6 * u), f.h * e, f.r * (0.6 + 0.6 * u)); f.obj.material.opacity = Math.max(0, 1 - u) * 0.8; }
    else if (f.kind === 'ring') { f.obj.scale.setScalar(f.r * Math.min(1, 0.2 + u * 2.2)); f.obj.material.opacity = u < 0.45 ? 0.95 : Math.max(0, 0.95 * (1 - (u - 0.45) / 0.55)); }
    if (u >= 1) { P.root.remove(f.obj); f.obj.geometry.dispose(); f.obj.material.dispose(); fx.splice(i, 1); }
  }
  if (flashT > 0) { flashT -= dt; P.flash.intensity *= Math.exp(-7 * dt); } else P.flash.intensity = 0;
}

/* ---------------- aiming help: the pack you're aiming at, and its yardage ---------------- */
// rings under the packs in view (a subtle highlight) and a marker over the one you're aiming at
// a ring on the ground can't be seen edge-on at 150 yd, so the highlight is a soft halo standing round the pack,
// never smaller than a thumbnail on screen
const haloTex = (() => { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const g = cv.getContext('2d'); const gr = g.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(255,220,140,0.55)'); gr.addColorStop(0.55, 'rgba(255,200,110,0.22)'); gr.addColorStop(1, 'rgba(255,190,100,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();
const rings = Array.from({ length: 8 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, fog: false })); m.visible = false; m.renderOrder = 4; P.root.add(m); return m; });
const chevron = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.2, 4), new THREE.MeshBasicMaterial({ color: 0xffc860, toneMapped: false, transparent: true, opacity: 0.85 }));
chevron.rotation.x = Math.PI; chevron.visible = false; P.root.add(chevron);
function aimPoint() { // the target in the scene's frame, led for the flight (for auto-aim and simulated shots)
  if (!G.target) return null;
  if (atWindow(G.target)) { const W = G.run.windows[G.at]; if (!W || !W.trap) return null; const v = P.toScene(new V3(W.trap.xz[0], 0, W.trap.xz[1])); return { x: v.x, z: v.z }; }
  const l = leadPoint(G.target), v = P.toScene(new V3(l.x, P.groundWorld(l.x, l.z), l.z));
  return { x: v.x, z: v.z };
}
const atWindow = t => t && t.zs.every(z => z.state === 'window');
function updateTarget(force) {
  const run = G.run; if (!run || !G.at) { G.target = null; return; }
  const packs = packsInView(run, G.st, { cone: G.st.upper ? 40 : 46, groundAt: P.groundWorld });
  G.packs = packs;
  let t = null;
  if (G.pinned) t = packs.find(p => p.zs.some(z => G.pinned.has(z.id))) || null;
  if (!t) { G.pinned = null; t = packs[0] || null; }
  G.target = t;
  const S = kit.player ? kit.player.difficulty : DIFFICULTIES[1], b0 = blastYd(60, run.tune, S.blast), b1 = blastYd(150, run.tune, S.blast);
  const W = run.windows[G.at];
  if (t && atWindow(t) && W && W.trap) {
    const yd = Math.round(Math.hypot(W.trap.xz[0] - G.st.ball[0], W.trap.xz[1] - G.st.ball[2]) / YD);
    if (W.armed) kit.setPrompt(`<span class="kick">At the window · ${t.n > 1 ? `${t.n} zombies` : 'one zombie'}</span><span class="big">${yd} yd</span><span class="sub">pitch onto the ${W.trap.name.toLowerCase()} to clear it</span>`);
    else kit.setPrompt(`<span class="kick">At the window · ${t.n > 1 ? `${t.n} zombies` : 'one zombie'}</span><span class="big">Re-arm or repair</span><span class="sub">the ${W.trap.name.toLowerCase()} is spent · re-arm ${fmt(run.tune.rearmCost)}</span>`);
  } else if (t) {
    const lat = t.bearing, side = Math.abs(lat) < 1.5 ? 'straight out' : `${Math.round(Math.abs(Math.sin(lat * Math.PI / 180) * t.distYd))} yd ${lat < 0 ? 'left' : 'right'}`;
    kit.setPrompt(`<span class="kick">${G.pinned ? 'Your pick' : 'Aim'} · ${t.n > 1 ? `pack of ${t.n}` : 'one zombie'}</span><span class="big">${Math.round(t.distYd)} yd</span><span class="sub">${side} · blast ${b0.toFixed(0)}–${b1.toFixed(0)} yd</span>`);
  } else {
    const coming = run.zombies.filter(z => z.state !== 'dead').length;
    const sub = run.phase === 'breather' ? 'Breather · repair, then get set' : coming ? whereAre(run) : run.phase === 'wait' ? 'They’re coming' : '';
    kit.setPrompt(`<span class="kick">Nothing in sight</span><span class="big">${coming ? `${coming} out there` : run.phase === 'round' ? 'More coming' : 'Quiet'}</span><span class="sub">${sub}</span>`);
  }
}
function whereAre(run) { // where the ones you can't see are
  const c = {}; for (const z of run.zombies) if (z.state !== 'dead') { const k = z.state === 'window' ? `at the ${windowOf(MAP, z.target).name.toLowerCase()}` : fieldOf(MAP, z.field).name; c[k] = (c[k] || 0) + 1; }
  return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, n]) => `${n} ${k}`).join(' · ');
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
  const tg = show ? G.target : null; chevron.visible = !!tg;
  if (tg) {
    const gy = P.groundWorld(tg.x, tg.z), d = camera.position.distanceTo(P.toScene(new V3(tg.x, gy, tg.z))), k = Math.max(1, d / 45) * (camera.fov / 50);
    chevron.position.set(tg.x, gy + 3.2 * k + 0.6 + Math.sin(t * 3) * 0.3 * k, tg.z); chevron.scale.setScalar(k); chevron.rotation.y += 0.03;
  }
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
  Z.next.hidden = !(run && run.phase === 'breather' && !G.over);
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
      if (G.at !== e.win) warn(`Boards coming off · <b>${windowOf(MAP, e.win).name}</b> · ${e.boards} left ${panOf(e.win) < 0 ? '‹' : '›'}`, 2600, e.boards <= 2 ? 'bad' : '');
      renderAct();
    } else if (e.type === 'climb') {
      warn(`<b>They’re coming through the ${windowOf(MAP, e.win).name.toLowerCase()}!</b>`, 3000, 'bad');
      burst({ len: 0.9, freq: 120, q: 1, vol: 0.5, pan: panOf(e.win), type: 'lowpass' });
    } else if (e.type === 'breach') startEnding(e.win);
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
  else if (G.at) {
    const s = stancePose(fovFor(G.st)); camera.position.copy(s.pos); camera.quaternion.copy(s.q); camera.fov = vfov(fovFor(G.st)); camera.updateProjectionMatrix();
    if (shake > 0) { shake = Math.max(0, shake - dt * 0.9); camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; }
  }
  P.animate(G.t, dt); animateFx(dt);
  if (playing) {
    tgtT -= dt; if (tgtT <= 0 && G.at && !G.over) { tgtT = 0.4; updateTarget(false); }
    drawHighlight(G.t);
    actT -= dt; if (actT <= 0) { actT = 0.25; renderAct(); labelRound(); }
    const live = run.zombies.filter(z => z.state !== 'dead'); let nearest = Infinity;
    for (const z of live) nearest = Math.min(nearest, Math.max(0, Math.hypot(z.x, z.z) - 14));
    amb.update(dt, { count: live.length, nearest });
  }
  if (G.warnT > 0) { G.warnT -= dt; if (G.warnT <= 0) Z.warn.classList.remove('on'); }
  mapT -= dt;
  if (mapT <= 0 && run) {
    mapT = 1 / 12;
    const c = camWorld(), dir = new V3(0, 0, -1).applyQuaternion(c.q);
    mapUI.draw({ run, you: { x: c.pos.x, z: c.pos.z, heading: Math.atan2(dir.x, -dir.z) * 180 / Math.PI }, dest: G.walk ? { x: G.st.ball[0], z: G.st.ball[2] } : null, targetIds: G.target ? new Set(G.target.zs.map(z => z.id)) : null });
  }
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
  G, P, horde, kit, sv, mapUI, tune, walkTo, startRepair, startRearm, stopRepair, updateTarget,
  get run() { return G.run; },
  // a simulated shot at the target: ideal or a decent amateur's
  shoot(ideal = true) { const t = aimPoint(); if (!t || kit.phase !== 'aim') return false; const sol = toolShot(t, { club: 0, clubAuto: true, traj: 'normal', axis: 0, ideal }); launch(sol.ball, ideal ? 'Ideal' : 'Sim'); return true; },
  stats: () => ({ fps, animMs: +G.animMs.toFixed(2), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, ...horde.stats(), round: G.run && G.run.round, points: G.run && G.run.points, phase: kit.phase, at: G.at }),
};
resize();
P.setFrame(G.st); sv.address(false);
{ const s = stanceWorld(G.st, tune.fov); setCam(s.pos, s.q, tune.fov); }
horde.load(b => { Z.load.textContent = `Loading zombies… ${(b / 1048576).toFixed(1)} MB`; }).then(() => { Z.load.remove(); window.__ready = true; })
  .catch(e => { Z.load.textContent = 'Could not load the zombies: ' + e.message; console.error(e); });
kit.showStart();
if (!LOWQ) requestAnimationFrame(t => { last = t; frame(t); });
