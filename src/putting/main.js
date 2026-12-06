// The drills green (putting.html): putting on the Practice Ground's reshaping green, with the putting core in
// src/putting/ (claude/brief-putting-green.md, Stages 2 and 3). The ball, the hole, the line and the pace are yours:
// the grid shows the slope with no numbers, and the numbers come after the putt (how far long or short, the start
// line against your aim). Simulated putts only for now: the R10 doesn't read a putt; the cameras will.
import { createPracticeGround } from '../world/practice-ground.js';
import * as DG from './drills-green.js';
import { rollPutt, gimme, puttResult, readout, puttMiss, pctToSpeed, PUTT_PCT_MIN, GIMME_FT, headingOf, dirOf, FT } from './putt.js';
import { STIMP_MIN, DEFAULT_STIMP, restSlope } from './green-speed.js';
import { createPuttGrid } from './putt-grid.js';
import { createDrill, MODES } from './drills.js';
import { createSimTool } from '../sim-tool.js';
import { createAimLine } from '../aim-line.js';
import { stanceView, STANCE } from '../stance.js';
import { launchMonitor, mountLaunchMonitorUI } from '../launch-monitor.js';
import { recorder } from '../recorder.js';
import { keepAwake } from '../wake.js';

THREE.ColorManagement.legacyMode = false;
const $ = id => document.getElementById(id);
const stage = $('stage');
const world = createPracticeGround(stage, { station: 'putt' });
const { renderer, scene, camera, groundAt, surfaceAt } = world;
const deck = world.drills;
window.__world = world;

/* ---------- the ball ---------- */
const BALL_R = 0.02135;
const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, envMapIntensity: 0.9 }));
ball.castShadow = true; scene.add(ball);
const ground = (x, z) => groundAt(x, z) ?? deck.TOP;

/* ---------- state ---------- */
const state = {
  mode: 'free', drill: createDrill('free'),
  phase: 'address',                 // address | rolling | shaping | settling | done
  ball: [-2, 6], from: [-2, 6], cup: 3, aim: 0,
  shape: 'tour', strength: 'tour', seed: 1, recent: [],
  stimp: Math.round(DEFAULT_STIMP * 2) / 2, gimmeFt: GIMME_FT, grid: true,
  roll: null, last: null,
};
const cupAt = i => [DG.CUPS[i].x, DG.CUPS[i].z];
// remembered: the actuators' hum on or off
const PREFS = 'vibegolf.putt.prefs';
const prefs = (() => { try { const p = JSON.parse(localStorage.getItem(PREFS) || '{}'); return { sound: p.sound !== false }; } catch (e) { return { sound: true }; } })();
const savePrefs = () => { try { localStorage.setItem(PREFS, JSON.stringify(prefs)); } catch (e) { /* private mode */ } };
const maxStimp = () => DG.SEVERITY[state.strength].maxStimp;

/* ---------- the grid and the aim line ---------- */
const grid = createPuttGrid(scene, { groundAt: ground, inside: DG.inside, renderer });
const aim = createAimLine({ renderer, scene, camera }, { opacity: 0.7, always: true });
function showAim() {
  if (state.phase !== 'address') { aim.hide(); return; }
  const [dx, dz] = dirOf(state.aim), P = [];
  for (let s = 0.08; s <= 2.6; s += 0.1) { const x = state.ball[0] + dx * s, z = state.ball[1] + dz * s; P.push(x, ground(x, z) + 0.02, z); }
  aim.show(P, null);
}
aim.onDrag({ enabled: () => state.phase === 'address', move: d => { state.aim += d * Math.PI / 180; showAim(); } });

/* ---------- the camera stands behind the ball, reading the line to the hole ---------- */
// Rhys (1 December): a new spot or a new green should feel like moving to it, not a cut. So the camera glides
// along a path between poses (eased, rising a little over a long move), and takes 0.7 to 2.4 s by the distance.
const cam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), from: null, to: null, t: 0, dur: 0, lift: 0, done: null, ready: false };
const ease = k => k * k * k * (k * (k * 6 - 15) + 10);
const qm = new THREE.Matrix4(), qUp = new THREE.Vector3(0, 1, 0);
const quatOf = (pos, look) => new THREE.Quaternion().setFromRotationMatrix(qm.lookAt(pos, look, qUp));
function applyCam() { camera.position.copy(cam.pos); camera.lookAt(cam.look); }
function camTo(pos, look, { dur, lift, instant = false, done = null } = {}) {
  const d = cam.pos.distanceTo(pos) + 0.5 * cam.look.distanceTo(look);
  if (instant || !cam.ready || d < 0.05) {
    cam.pos.copy(pos); cam.look.copy(look); cam.from = null; cam.ready = true; applyCam(); if (done) done(); return;
  }
  // the view turns smoothly (a slerp between the two orientations) while the camera travels
  cam.from = { pos: cam.pos.clone(), look: cam.look.clone(), q: camera.quaternion.clone() }; cam.to = { pos: pos.clone(), look: look.clone(), q: quatOf(pos, look) };
  cam.t = 0; cam.dur = dur ?? Math.min(2.4, 0.7 + d / 14); cam.lift = lift ?? Math.min(3.5, d * 0.1); cam.done = done;
}
function tickCam(dt) {
  if (!cam.from) return;
  cam.t += dt;
  const k = Math.min(1, cam.t / cam.dur), e = ease(k);
  cam.pos.lerpVectors(cam.from.pos, cam.to.pos, e); cam.pos.y += cam.lift * Math.sin(Math.PI * k);
  cam.look.lerpVectors(cam.from.look, cam.to.look, e);
  camera.position.copy(cam.pos); camera.quaternion.slerpQuaternions(cam.from.q, cam.to.q, e);
  if (k >= 1) { cam.from = null; applyCam(); const f = cam.done; cam.done = null; if (f) f(); }
}
const moving = () => !!cam.from;
const camDir = new THREE.Vector3();
function stancePose() {
  const c = cupAt(state.cup), b = new THREE.Vector3(state.ball[0], ground(...state.ball), state.ball[1]);
  const h = headingOf(state.ball, c); camDir.set(Math.sin(h), 0, -Math.cos(h));
  return { b, ...stanceView(b, camDir, camera.fov, { back: 2.2, up: 1.35, ballAt: 0.84, groundAt: ground }) };
}
function placeCamera({ instant = false, done = null } = {}) {
  const v = stancePose();
  world.aimShadows(v.b);
  const P = window.__pose; // test hook: a fixed camera { pos, look, fov }
  if (P) {
    if (P.fov) { camera.fov = P.fov; camera.updateProjectionMatrix(); }
    camTo(new THREE.Vector3(...P.pos), new THREE.Vector3(...P.look), { instant: true, done }); return;
  }
  camTo(v.pos, v.look, { instant, done });
}
// while the green reshapes the camera keeps its place behind the ball, looking at the hole, and rides up and down
// with the ground (Rhys, 2 December: stay at the same perspective to the hole as things move). If it is still
// gliding to a new ball, the glide's end follows the moving ground instead.
function holdStance() {
  if (window.__pose) return;
  const v = stancePose();
  if (cam.from) { cam.to.pos.copy(v.pos); cam.to.look.copy(v.look); cam.to.q.copy(quatOf(v.pos, v.look)); }
  else if (cam.pos.distanceTo(v.pos) > 0.3) camTo(v.pos, v.look);
  else { cam.pos.copy(v.pos); cam.look.copy(v.look); applyCam(); }
}
function placeBall() { ball.position.set(state.ball[0], ground(...state.ball) + BALL_R, state.ball[1]); }

/* ---------- a new lie: the ball at rest, the grid laid out, the camera behind it ---------- */
function address({ keepAim = false } = {}) {
  if (state.phase === 'shaping') { $('rResult').textContent = ''; $('rResult').className = 'pResult'; }
  state.phase = 'address';
  if (!keepAim) state.aim = headingOf(state.ball, cupAt(state.cup));
  deck.setActive(state.cup);
  placeBall(); aim.hide(); grid.hide(); tool.setEnabled(false);
  $('rMode').textContent = modeLine();
  // the grid, the line and the tool come up once the camera has arrived
  placeCamera({ done: () => {
    if (state.phase !== 'address') return;
    showAim();
    if (state.grid) grid.show(state.ball, cupAt(state.cup), { stimp: state.stimp });
    tool.setEnabled(true);
  } });
}
const modeLine = () => (state.mode === 'free' ? `Free putting · hole ${state.cup + 1}` : state.drill.status());

/* ---------- the putt: pace from the bar, the start line from the aim (Hit adds a decent amateur's miss) ---------- */
function putt(s) {
  if (state.phase !== 'address' || deck.busy) return;
  let heading = state.aim, speed = pctToSpeed(s.pct);
  if (!s.ideal) { const m = puttMiss(); heading += m.turn; speed *= m.pace; }
  const cup = cupAt(state.cup);
  const r = rollPutt({ from: state.ball, heading, speed, groundAt, surfaceAt, cup, stimp: state.stimp, voidY: deck.TOP - 3 });
  state.from = state.ball.slice();
  state.roll = { r, t: 0, heading, speed, ideal: !!s.ideal, pct: s.pct };
  state.phase = 'rolling'; tool.setEnabled(false); grid.hide(); aim.hide();
  $('rResult').textContent = ''; $('rResult').className = 'pResult';
}
function finish() {
  const { r, heading, speed, ideal, pct } = state.roll, cup = cupAt(state.cup);
  const end = r.end, off = r.outcome === 'void' || !DG.onDeck(end[0], end[2]);
  let holed = r.outcome === 'holed', given = false;
  if (!holed && !off && state.mode === 'free' && gimme(end, cup, state.gimmeFt)) { holed = true; given = true; }
  const res = puttResult({ from: state.from, cup, aim: state.aim, heading, end: holed ? [cup[0], 0, cup[1]] : end, holed });
  res.gimme = given;
  const stroke = state.mode === 'free' ? state.drill.stroke : null;
  const sc = state.drill.score(res);
  recorder.putt({ source: 'sim', auto: false, drill: state.mode, shape: deck.shape.id === 'shuffle' ? `shuffle ${deck.shape.seed}` : deck.shape.id, distFt: res.distFt, stimp: state.stimp,
    speed, hla: (heading - state.aim) * 180 / Math.PI, lineDeg: res.lineDeg, longFt: res.longFt, sideFt: res.sideFt, leaveFt: res.leaveFt, holed: res.holed, gimme: given, cup: state.cup + 1, strokes: stroke, ideal: !!ideal });
  // the readout, only now: how far long or short, the start line against the aim
  const txt = off ? `Off the deck · ${readout(res).split(' · ').pop()}` : given ? `Gimme · ${readout({ ...res, holed: false })}` : readout(res);
  $('rResult').textContent = sc.text && state.mode !== 'free' ? `${sc.text} · ${txt}` : txt;
  $('rResult').className = `pResult${holed || sc.counts ? ' good' : ''}`;
  state.last = { res, pct, ideal };
  $('btnAgain').hidden = false;
  state.phase = 'done';
  setTimeout(() => nextBall(holed, off, end), holed ? 1400 : 900);
}
function nextBall(holed, off, end) {
  if (state.phase !== 'done') return;
  if (state.mode === 'free') {
    if (holed || off) state.ball = state.from.slice();                 // back where you putted from, to go again
    else state.ball = [end[0], end[2]];                                 // or putt out from where it stopped
    if (holed) state.drill.restart();
    address();
    return;
  }
  const n = state.drill.next();
  if (!n) { state.phase = 'address'; tool.setEnabled(false); $('rMode').textContent = state.drill.status(); toast(`${MODES[state.mode].name} done`); return; }
  state.ball = n.from; state.cup = n.cup; address();
}

/* ---------- the modes; the pace ladder and make circle call the green's shape ---------- */
function shapeFor(drill) {
  const dr = MODES[state.mode].drill || drill || null;
  if (state.shape === 'shuffle') return DG.makeShape({ seed: state.seed, severity: state.strength, drill: dr, recent: state.recent.slice(-3) });
  return DG.namedShape(state.shape, state.strength, dr);
}
function reshape({ instant = false } = {}) {
  const S = shapeFor();
  state.stimp = Math.min(state.stimp, S.maxStimp);
  if (state.shape === 'shuffle') state.recent.push(S);
  deck.setShape(S, { instant });
  deck.marks({ lane: S.drills.includes('lane'), circles: S.drills.includes('circles') });
  renderGreen();
  if (instant) return;
  // the green moves under you to the actuators' hum; the camera stays behind the ball (holdStance in step)
  state.phase = 'shaping'; tool.setEnabled(false); grid.hide(); aim.hide();
  $('rResult').textContent = 'The green is moving…'; $('rResult').className = 'pResult';
  hum(2.0);
}

/* ---------- after a reshape: a ball left on ground too steep to hold it runs down to rest, as a real one would ---------- */
// Rhys (2 December). Also a ball dropped by a tap, or put back by Again, on such ground. The rest rule is the physics' own (5/7 · slope < the green's crr, restSlope), so a ball that
// rolls here is one the putt would have started rolling anyway. It rolls over the holes (they are protected from
// steep ground, so it rarely comes near one) and the camera waits, then glides to where it stopped.
function settle({ keepAim = false } = {}) {
  const [x, z] = state.ball, sl = DG.slopeAt(x, z, deck.shape);
  if (!DG.onDeck(x, z) || sl.s < restSlope(state.stimp) * 1.02) { address({ keepAim }); return; }
  const heading = headingOf([0, 0], [-sl.gx, -sl.gz]);             // straight down the fall line
  const r = rollPutt({ from: state.ball, heading, speed: 0.05, groundAt, surfaceAt, cup: null, stimp: state.stimp, voidY: deck.TOP - 3 });
  if (Math.hypot(r.end[0] - x, r.end[2] - z) < 0.05) { address({ keepAim }); return; }
  state.settle = { r, t: 0 }; state.phase = 'settling';
  $('rResult').textContent = 'The ball runs down the slope…'; $('rResult').className = 'pResult';
}
function settled() {
  const P = state.settle.r.pts;
  // off the deck (very rare: a ball near the edge on a bank): back to the last spot well on it
  let k = P.length - 1;
  while (k > 0 && !(DG.onDeck(P[k].p[0], P[k].p[2]) && DG.edgeDist(P[k].p[0], P[k].p[2]) > 0.4)) k--;
  state.ball = [P[k].p[0], P[k].p[2]];
  $('rResult').textContent = ''; state.phase = 'shaping'; address();
}

/* ---------- the actuators' hum while the green moves (synthesised; Sound in the Green panel) ---------- */
const audio = { ctx: null };
addEventListener('pointerdown', () => {
  try { if (!audio.ctx) audio.ctx = new (window.AudioContext || window.webkitAudioContext)(); else if (audio.ctx.state === 'suspended') audio.ctx.resume(); } catch (e) { audio.ctx = null; }
}, { passive: true });
function hum(sec) {
  const ctx = audio.ctx; if (!ctx || !prefs.sound || window.__lowq) return;
  const t = ctx.currentTime, out = ctx.createGain(), lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 260; lp.Q.value = 0.7;
  out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(0.07, t + 0.3); out.gain.setValueAtTime(0.07, t + sec - 0.35); out.gain.linearRampToValueAtTime(0, t + sec + 0.2);
  lp.connect(out).connect(ctx.destination);
  for (const [f, type, g] of [[52, 'sawtooth', 0.6], [78.5, 'sawtooth', 0.35], [104, 'triangle', 0.25]]) {
    const o = ctx.createOscillator(), og = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f * 0.94, t); o.frequency.linearRampToValueAtTime(f, t + 0.5);
    og.gain.value = g; o.connect(og).connect(lp); o.start(t); o.stop(t + sec + 0.3);
  }
  // a soft hydraulic hiss under it
  const len = Math.floor(ctx.sampleRate * (sec + 0.3)), buf = ctx.createBuffer(1, len, ctx.sampleRate), dd = buf.getChannelData(0);
  for (let i = 0; i < len; i++) dd[i] = Math.random() * 2 - 1;
  const n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), ng = ctx.createGain();
  n.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 0.8;
  ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(0.012, t + 0.4); ng.gain.linearRampToValueAtTime(0, t + sec + 0.2);
  n.connect(bp).connect(ng).connect(ctx.destination); n.start(t);
}
function setMode(m) {
  if (state.phase === 'rolling' || state.phase === 'settling') return;
  const prevDrill = MODES[state.mode].drill;
  state.mode = m;
  state.drill = createDrill(m, { ok: (x, z) => DG.inside(x, z) && DG.edgeDist(x, z) > 1.5 && !DG.isFace(x, z, deck.shape) });
  $('gimmeGrp').hidden = m !== 'free';
  document.querySelectorAll('#practice .pr-card').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === m)));
  $('btnAgain').hidden = true;
  if (m !== 'free') { const n = state.drill.next(); state.ball = n.from; state.cup = n.cup; }
  state.aim = headingOf(state.ball, cupAt(state.cup));
  if (prevDrill !== MODES[m].drill) reshape(); else address();
}

/* ---------- the shot tool: only the putter's pace bar, Ideal and Hit ---------- */
const tool = createSimTool($('hitbar'), { always: true, // the putter's pace bar is how you putt (the R10 can't read a putt): on without test mode
  clubs: [{ id: 'Putter', name: 'Putter' }], auto: false, aimToggle: false, autoDistance: false, pctMin: PUTT_PCT_MIN,
  note: 'The bar is the pace of your stroke, the dashed line your start line: drag across the view to turn it. Ideal is exact; Hit misses a little, like a good amateur. Your R10 can\'t read a putt yet: the cameras will.',
  onShot: s => putt(s),
});
tool.setClub(0); tool.setPct(22, { silent: true });

/* ---------- the green's fly-out ---------- */
function renderGreen() {
  const S = deck.shape;
  $('greenText').textContent = `${S.id === 'shuffle' ? `Shuffle ${S.seed}` : S.name} · ${DG.SEVERITY[state.strength].name} · ${state.stimp}`;
  const press = (k, v) => document.querySelectorAll(`#green .cchips[data-k="${k}"] button`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
  press('shape', state.shape); press('strength', state.strength); press('grid', state.grid ? 'on' : 'off');
  press('sound', prefs.sound ? 'on' : 'off');
  $('btnShuffle').setAttribute('aria-pressed', String(state.shape === 'shuffle'));
  $('btnShuffle').textContent = state.shape === 'shuffle' ? `Shuffle ${state.seed} · again for a new one` : 'Shuffle: a new shape';
  const out = k => document.querySelector(`#green .cstep[data-k="${k}"] output`);
  out('stimp').textContent = `Stimp ${state.stimp}`; out('gimme').textContent = state.gimmeFt ? `${state.gimmeFt} ft` : 'Off';
  const [sd, su] = document.querySelectorAll('#green .cstep[data-k="stimp"] button'); sd.disabled = state.stimp <= STIMP_MIN; su.disabled = state.stimp >= maxStimp();
  const [gd, gu] = document.querySelectorAll('#green .cstep[data-k="gimme"] button'); gd.disabled = state.gimmeFt <= 0; gu.disabled = state.gimmeFt >= 8;
}
const canChange = () => { if (state.phase === 'rolling' || state.phase === 'shaping' || state.phase === 'settling') { toast('Wait for the ball, or the green, to stop'); return false; } return true; };
document.querySelectorAll('#green .cchips[data-k="shape"] button').forEach(b => b.onclick = () => { if (!canChange()) return; state.shape = b.dataset.v; reshape(); });
$('btnShuffle').onclick = () => { if (!canChange()) return; if (state.shape === 'shuffle') state.seed++; state.shape = 'shuffle'; reshape(); };
document.querySelectorAll('#green .cchips[data-k="strength"] button').forEach(b => b.onclick = () => { if (!canChange()) return; state.strength = b.dataset.v; reshape(); });
document.querySelectorAll('#green .cchips[data-k="grid"] button').forEach(b => b.onclick = () => { state.grid = b.dataset.v === 'on'; renderGreen(); if (state.phase === 'address') address({ keepAim: true }); });
document.querySelectorAll('#green .cchips[data-k="sound"] button').forEach(b => b.onclick = () => { prefs.sound = b.dataset.v === 'on'; savePrefs(); renderGreen(); });
document.querySelectorAll('#green .cstep button').forEach(b => b.onclick = () => {
  const k = b.parentElement.dataset.k, d = +b.dataset.d;
  if (k === 'stimp') { state.stimp = Math.max(STIMP_MIN, Math.min(maxStimp(), state.stimp + d * 0.5)); grid.setStimp(state.stimp); }
  else state.gimmeFt = d < 0 ? (state.gimmeFt <= 2 ? 0 : state.gimmeFt - 1) : (state.gimmeFt === 0 ? 2 : Math.min(8, state.gimmeFt + 1));
  renderGreen();
});
function togglePanel(id, open) {
  const el = $(id), v = open ?? el.hidden;
  el.hidden = !v; if (id === 'green') $('btnGreen').setAttribute('aria-expanded', String(v));
}
$('btnGreen').onclick = () => togglePanel('green');
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => togglePanel(b.dataset.close, false));
$('btnDrills').onclick = () => togglePanel('practice');
document.querySelectorAll('#practice .pr-card').forEach(b => b.onclick = () => { togglePanel('practice', false); setMode(b.dataset.mode); });
$('practice').addEventListener('click', e => { if (e.target === $('practice')) togglePanel('practice', false); });
$('btnAgain').onclick = () => {
  if (state.phase === 'rolling' || state.phase === 'shaping' || state.phase === 'settling') return;
  state.ball = state.from.slice(); state.phase = 'address'; settle();   // the green may have changed since
};

/* ---------- free putting: tap the green to drop the ball, tap a hole to putt to it ---------- */
{
  const el = renderer.domElement, ray = new THREE.Raycaster(); let down = null;
  el.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  el.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return;
    down = null;
    if (state.mode !== 'free' || state.phase !== 'address') return;
    const r = el.getBoundingClientRect();
    ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: -(e.clientY - r.top) / r.height * 2 + 1 }, camera);
    // march along the ray to the green
    const o = ray.ray.origin, d = ray.ray.direction; let hit = null;
    for (let t = 0.3; t < 80; t += 0.05) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y <= ground(x, z)) { hit = [x, z]; break; } }
    if (!hit || !DG.onDeck(hit[0], hit[1])) return;
    const near = DG.CUPS.findIndex(c => Math.hypot(c.x - hit[0], c.z - hit[1]) < 1.1);
    if (near >= 0 && near !== state.cup) { state.cup = near; state.drill.restart(); address(); return; }
    if (!DG.inside(hit[0], hit[1]) && DG.edgeDist(hit[0], hit[1]) < -0.8) return;
    state.ball = hit; state.drill.restart(); $('btnAgain').hidden = true; settle();   // dropped on a steep face it runs down
  });
}

/* ---------- a live swing: not a putt, so say so (never drop one silently) ---------- */
mountLaunchMonitorUI({ dot: $('lmDot'), text: $('lmText'), button: $('lmBtn') });
launchMonitor.addEventListener('shot', () => toast('The R10 can\'t read a putt: use the shot tool for now'));

/* ---------- toast, portrait nudge ---------- */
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
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { if (state.phase === 'address') { state.aim += (e.key === 'ArrowLeft' ? -0.25 : 0.25) * Math.PI / 180; showAim(); } }
});

/* ---------- the loop ---------- */
let clock = 0;
function step(dt) {
  clock += dt;
  world.tick(clock); world.animate(clock, 0.6);
  if (state.phase === 'rolling' || state.phase === 'settling') {
    const R = state.phase === 'rolling' ? state.roll : state.settle; R.t += dt;
    const P = R.r.pts; let i = R.i || 0;
    while (i < P.length - 1 && P[i + 1].t <= R.t) i++;
    R.i = i;
    const a = P[i], b = P[Math.min(i + 1, P.length - 1)], f = b.t > a.t ? Math.min(1, (R.t - a.t) / (b.t - a.t)) : 1;
    const x = a.p[0] + (b.p[0] - a.p[0]) * f, y = a.p[1] + (b.p[1] - a.p[1]) * f, z = a.p[2] + (b.p[2] - a.p[2]) * f;
    ball.position.set(x, y + BALL_R, z);
    if (i >= P.length - 1) {
      if (state.phase === 'settling') settled();
      else { if (R.r.outcome === 'holed') ball.position.y -= 0.08; finish(); }
    }
  } else if (state.phase === 'shaping') {
    placeBall();
    if (!deck.busy) settle({ keepAim: true }); else holdStance();
  }
  tickCam(dt); deck.facePins(camera.position.x, camera.position.z);
  if (state.grid && state.phase === 'address') grid.tick(dt);
}
let fitW = 0, fitH = 0;
function fit() {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h || (w === fitW && h === fitH)) return;
  fitW = w; fitH = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  grid.resize(); if (state.phase === 'address' && !moving()) placeCamera({ instant: true });
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  fit(); step(dt); renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
// test hooks: step the sim; render every Nth step like real play
window.__advance = (sec, every) => { for (let i = 0; i < sec * 30; i++) { step(1 / 30); if (every && i % every === 0) renderer.render(scene, camera); } renderer.render(scene, camera); };
window.__putt = {
  state, deck, grid, tool, setMode, reshape,
  shoot(pct, ideal = true) { tool.setPct(pct, { silent: true }); putt({ pct, ideal }); },
  setShape(shape, strength = state.strength, seed = state.seed) { state.shape = shape; state.strength = strength; state.seed = seed; reshape({ instant: true }); address(); },
  place(x, z, cup = state.cup) { state.ball = [x, z]; state.cup = cup; address(); },
  settle,
  pose() { placeCamera({ instant: true }); },
  get moving() { return moving(); }, prefs,
};

keepAwake();
fit();
reshape({ instant: true });
address();
renderGreen();
togglePanel('practice', !/[?&]mode=/.test(location.search));
{ const m = (location.search.match(/[?&]mode=(free|pace|circle|lag)\b/) || [])[1]; if (m) setMode(m); }
requestAnimationFrame(t => { last = t; frame(t); });
