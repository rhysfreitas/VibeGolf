// The putting course (putting-course.html; claude/brief-putting-course.md): 18 holes of putting over Peaks and
// Troughs, in a hollow on the Practice Ground campus west of the tee line. Three routings played in order against par
// 2 a hole (the full 18, the quick nine, long putts), and free putting to any cup. The putting core is the drills
// green's (src/putting/): the ball, the line and the pace are yours, the grid shows the slope with no numbers, the
// numbers come after the putt. The putter's bar tops out at 8 m/s here (Rhys, 2 December; the drills green keeps 6).
import { createPracticeGround } from '../world/practice-ground.js';
import { courseGround } from './course-ground.js';
import { CUPS, ROUTINGS, PAR, VMAX, STIMP } from './course-holes.js';
import { rollPutt, gimme, puttResult, readout, puttMiss, PUTT_PCT_MIN, GIMME_FT, headingOf, dirOf, FT } from './putt.js';
import { STIMP_MIN, restSlope } from './green-speed.js';
import { createPuttGrid } from './putt-grid.js';
import { createSimTool } from '../sim-tool.js';
import { createAimLine } from '../aim-line.js';
import { stanceView } from '../stance.js';
import { launchMonitor, mountLaunchMonitorUI } from '../launch-monitor.js';
import { recorder } from '../recorder.js';
import { keepAwake } from '../wake.js';

THREE.ColorManagement.legacyMode = false;
const $ = id => document.getElementById(id);
const stage = $('stage');
const world = createPracticeGround(stage, { station: 'course' });
const { renderer, scene, camera, groundAt, surfaceAt } = world;
const PC = world.course, CG = courseGround();
const OFF = world.STATIONS.course;                                   // campus metres of the station's origin
const loc = ([x, z]) => [x - OFF[0], z - OFF[1]];                    // campus → the page's (scene) metres
const edgeAt = (x, z) => CG.edgeAt(x + OFF[0], z + OFF[1]);
window.__world = world;

const BALL_R = 0.02135, MAX_SCORE = 6;                               // pick up after five without holing: 6 on the card
const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, envMapIntensity: 0.9 }));
ball.castShadow = true; scene.add(ball);
const ground = (x, z) => groundAt(x, z) ?? 0;
const pctToSpeed = pct => VMAX * Math.max(0, pct) / 100;

/* ---------- state ---------- */
const MODES = { full: 'The full 18', quick: 'The quick nine', long: 'Long putts', free: 'Free putting' };
const state = {
  mode: 'full', route: ROUTINGS.full, k: 0, scores: [], strokes: 0, pen: 0,
  phase: 'address',                 // address | rolling | settling | done | over
  ball: [0, 0], from: [0, 0], cup: 1, aim: 0,
  stimp: STIMP.design, gimmeFt: GIMME_FT, grid: true, roll: null, freeStroke: 1,
};
const cupAt = n => loc(CUPS[n].at);
const hole = () => state.route[state.k];
const parOf = route => route.length * PAR;
const routeFt = route => Math.round(route.reduce((s, h) => s + Math.hypot(CUPS[h.cup].at[0] - h.start[0], CUPS[h.cup].at[1] - h.start[1]), 0) / FT);
const toPar = (sc, n = sc.length) => sc.slice(0, n).reduce((s, v) => s + v - PAR, 0);
const fmtPar = d => (d === 0 ? 'E' : d > 0 ? `+${d}` : `${d}`);

/* ---------- the grid and the aim line ---------- */
const grid = createPuttGrid(scene, { groundAt: ground, inside: (x, z) => edgeAt(x, z) > -5, renderer });
const aim = createAimLine({ renderer, scene, camera }, { opacity: 0.7, always: true });
function showAim() {
  if (state.phase !== 'address') { aim.hide(); return; }
  const [dx, dz] = dirOf(state.aim), P = [];
  for (let s = 0.08; s <= 2.6; s += 0.1) { const x = state.ball[0] + dx * s, z = state.ball[1] + dz * s; P.push(x, ground(x, z) + 0.02, z); }
  aim.show(P, null);
}
aim.onDrag({ enabled: () => state.phase === 'address', move: d => { state.aim += d * Math.PI / 180; showAim(); } });

/* ---------- the camera stands behind the ball and glides between lies and holes (as on the drills green) ---------- */
const cam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), from: null, to: null, t: 0, dur: 0, lift: 0, done: null, ready: false };
const ease = k => k * k * k * (k * (k * 6 - 15) + 10);
const qm = new THREE.Matrix4(), qUp = new THREE.Vector3(0, 1, 0);
const quatOf = (pos, look) => new THREE.Quaternion().setFromRotationMatrix(qm.lookAt(pos, look, qUp));
function applyCam() { camera.position.copy(cam.pos); camera.lookAt(cam.look); }
function camTo(pos, look, { instant = false, done = null } = {}) {
  const d = cam.pos.distanceTo(pos) + 0.5 * cam.look.distanceTo(look);
  if (instant || !cam.ready || d < 0.05) { cam.pos.copy(pos); cam.look.copy(look); cam.from = null; cam.ready = true; applyCam(); if (done) done(); return; }
  cam.from = { pos: cam.pos.clone(), look: cam.look.clone(), q: camera.quaternion.clone() }; cam.to = { pos: pos.clone(), look: look.clone(), q: quatOf(pos, look) };
  cam.t = 0; cam.dur = Math.min(3.2, 0.7 + d / 14); cam.lift = Math.min(6, d * 0.1); cam.done = done;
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
function placeCamera({ instant = false, done = null } = {}) {
  const c = cupAt(state.cup), b = new THREE.Vector3(state.ball[0], ground(...state.ball), state.ball[1]);
  const h = headingOf(state.ball, c); camDir.set(Math.sin(h), 0, -Math.cos(h));
  const v = stanceView(b, camDir, camera.fov, { back: 2.2, up: 1.35, ballAt: 0.84, groundAt: ground });
  world.aimShadows(b);
  const P = window.__pose; // test hook: a fixed camera { pos, look, fov }
  if (P) {
    if (P.fov) { camera.fov = P.fov; camera.updateProjectionMatrix(); }
    camTo(new THREE.Vector3(...P.pos), new THREE.Vector3(...P.look), { instant: true, done }); return;
  }
  camTo(v.pos, v.look, { instant, done });
}
function placeBall() { ball.position.set(state.ball[0], ground(...state.ball) + BALL_R, state.ball[1]); }

/* ---------- a new lie ---------- */
function address({ keepAim = false } = {}) {
  state.phase = 'address';
  if (!keepAim) state.aim = headingOf(state.ball, cupAt(state.cup));
  PC.setActive(state.cup);
  placeBall(); aim.hide(); grid.hide(); tool.setEnabled(false);
  $('rMode').textContent = modeLine();
  placeCamera({ done: () => {
    if (state.phase !== 'address') return;
    showAim();
    if (state.grid) grid.show(state.ball, cupAt(state.cup), { stimp: state.stimp });
    tool.setEnabled(true);
  } });
}
function modeLine() {
  if (state.mode === 'free') return `Free putting · ${CUPS[state.cup].name}`;
  const h = hole(), done = state.scores.length, n = state.strokes + state.pen + 1;
  return `Hole ${state.k + 1} of ${state.route.length} · ${CUPS[h.cup].name} · putt ${n}${done ? ` · ${fmtPar(toPar(state.scores))}` : ''}`;
}

/* ---------- the putt ---------- */
function putt(s) {
  if (state.phase !== 'address') return;
  let heading = state.aim, speed = pctToSpeed(s.pct);
  if (!s.ideal) { const m = puttMiss(); heading += m.turn; speed *= m.pace; }
  const r = rollPutt({ from: state.ball, heading, speed, groundAt, surfaceAt, cup: cupAt(state.cup), stimp: state.stimp, voidY: -30 });
  state.from = state.ball.slice();
  state.roll = { r, t: 0, heading, speed, ideal: !!s.ideal, pct: s.pct };
  state.phase = 'rolling'; tool.setEnabled(false); grid.hide(); aim.hide();
  $('rResult').textContent = ''; $('rResult').className = 'pResult';
}
function finish() {
  const { r, heading, speed, ideal } = state.roll, cup = cupAt(state.cup), end = r.end;
  const wet = r.outcome === 'water' || surfaceAt(end[0], end[2]) === 'water';
  let holed = r.outcome === 'holed', given = false;
  if (!holed && !wet && gimme(end, cup, state.gimmeFt)) { holed = true; given = true; }
  const res = puttResult({ from: state.from, cup, aim: state.aim, heading, end: holed ? [cup[0], 0, cup[1]] : end, holed });
  res.gimme = given;
  const round = state.mode !== 'free';
  const putts = round ? state.strokes + 1 : state.freeStroke;
  recorder.putt({ source: 'sim', auto: false, drill: 'course', routing: state.mode, hole: round ? state.k + 1 : null, shape: 'peaks', distFt: res.distFt, stimp: state.stimp,
    speed, hla: (heading - state.aim) * 180 / Math.PI, lineDeg: res.lineDeg, longFt: res.longFt, sideFt: res.sideFt, leaveFt: res.leaveFt, holed: res.holed, gimme: given, cup: state.cup, strokes: putts, ideal });
  let txt = wet ? 'In the burn · a stroke and replay' : given ? `Gimme · ${readout({ ...res, holed: false })}` : readout(res);
  state.phase = 'done'; $('btnAgain').hidden = round;
  if (!round) {
    state.freeStroke = holed || wet ? 1 : state.freeStroke + 1;
    $('rResult').textContent = txt; $('rResult').className = `pResult${holed ? ' good' : ''}`;
    state.lastFree = { holed, wet, end };
    setTimeout(() => { if (state.phase !== 'done') return; state.ball = holed || wet ? state.from.slice() : [end[0], end[2]]; settle(); }, holed ? 1400 : 900);
    return;
  }
  state.strokes++;
  if (wet) state.pen++;
  const sc = state.strokes + state.pen + (given ? 1 : 0);
  if (holed) { holeOut(sc, given ? 'Gimme' : null, txt); return; }
  if (state.strokes + state.pen >= MAX_SCORE - 1) { holeOut(MAX_SCORE, 'Picked up', txt); return; }
  $('rResult').textContent = txt; $('rResult').className = 'pResult';
  setTimeout(() => { if (state.phase !== 'done') return; if (!wet) state.ball = [end[0], end[2]]; else state.ball = state.from.slice(); settle(); }, 900);
}
const scoreName = d => ({ '-1': 'Birdie', 0: 'Par', 1: 'Bogey', 2: 'Double' }[d] ?? (d < -1 ? 'Ace' : `+${d}`));
function holeOut(score, how, txt) {
  state.scores[state.k] = score;
  const d = score - PAR, name = score === 1 ? 'Holed in one' : how === 'Picked up' ? 'Picked up' : scoreName(d);
  $('rResult').textContent = `${name} · ${score} · ${fmtPar(toPar(state.scores))}${how === 'Gimme' ? ` · ${txt}` : ''}`;
  $('rResult').className = `pResult${d <= 0 ? ' good' : ''}`;
  setTimeout(() => {
    if (state.phase !== 'done') return;
    state.k++; state.strokes = 0; state.pen = 0;
    if (state.k >= state.route.length) { state.phase = 'over'; tool.setEnabled(false); $('rMode').textContent = `${MODES[state.mode]} · ${fmtPar(toPar(state.scores))}`; showCard(true); return; }
    toHole();
  }, 1500);
}
function toHole() {
  const h = hole();
  state.ball = loc(h.start); state.cup = h.cup;
  PC.setStarts(state.route.map(r => r.start), state.k);
  $('rResult').textContent = h.story || ''; $('rResult').className = 'pResult note';
  address();
}

/* ---------- a ball on ground too steep to hold it runs down to rest (the physics' own rule) ---------- */
function settle() {
  const [x, z] = state.ball, d = 0.25;
  const gx = (ground(x + d, z) - ground(x - d, z)) / (2 * d), gz = (ground(x, z + d) - ground(x, z - d)) / (2 * d);
  const onGreen = edgeAt(x, z) > 0;
  if (!onGreen || Math.hypot(gx, gz) < restSlope(state.stimp) * 1.02) { address(); return; }
  const r = rollPutt({ from: state.ball, heading: headingOf([0, 0], [-gx, -gz]), speed: 0.05, groundAt, surfaceAt, cup: null, stimp: state.stimp, voidY: -30 });
  if (Math.hypot(r.end[0] - x, r.end[2] - z) < 0.05) { address(); return; }
  state.settle = { r, t: 0 }; state.phase = 'settling';
}
function settled() { const P = state.settle.r.pts, e = P[P.length - 1].p; state.ball = [e[0], e[2]]; address(); }

/* ---------- rounds ---------- */
function start(mode) {
  if (state.phase === 'rolling' || state.phase === 'settling') return;
  state.mode = mode;
  document.querySelectorAll('#practice .pr-card').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  $('btnAgain').hidden = true; $('btnCard').hidden = mode === 'free';
  if (mode === 'free') {
    PC.setStarts([]); state.freeStroke = 1;
    state.cup = 13; state.ball = loc([-143.5, 11]);                 // above the punchbowl
    $('rResult').textContent = 'Tap the course to drop a ball, tap a hole to putt to it'; $('rResult').className = 'pResult note';
    settle(); return;
  }
  state.route = ROUTINGS[mode]; state.k = 0; state.scores = []; state.strokes = 0; state.pen = 0;
  toHole();
}

/* ---------- the card ---------- */
function showCard(end = false) {
  if (state.mode === 'free') return;
  const R = state.route, nines = R.length > 9 ? [R.slice(0, 9), R.slice(9)] : [R];
  const cell = (i) => { const s = state.scores[i]; if (s == null) return `<td class="${i === state.k && state.phase !== 'over' ? 'now' : ''}">${i === state.k && state.phase !== 'over' ? '·' : ''}</td>`; return `<td class="${s < PAR ? 'u' : s > PAR ? 'o' : ''}">${s}</td>`; };
  let html = '';
  nines.forEach((N, j) => {
    const o = j * 9, sum = N.reduce((a, _, i) => a + (state.scores[o + i] ?? 0), 0), any = N.some((_, i) => state.scores[o + i] != null);
    html += `<tr><th>${j ? 'In' : nines.length > 1 ? 'Out' : 'Hole'}</th>${N.map((_, i) => `<th>${o + i + 1}</th>`).join('')}<th class="tot">${nines.length > 1 ? (j ? 'In' : 'Out') : 'Tot'}</th></tr>`;
    html += `<tr><td>Par</td>${N.map(() => `<td>${PAR}</td>`).join('')}<td class="tot">${N.length * PAR}</td></tr>`;
    html += `<tr><td>Score</td>${N.map((_, i) => cell(o + i)).join('')}<td class="tot">${any ? sum : ''}</td></tr>`;
  });
  $('cardTable').innerHTML = html;
  const tot = state.scores.reduce((a, b) => a + (b ?? 0), 0), played = state.scores.filter(s => s != null).length;
  $('cardTitle').textContent = MODES[state.mode];
  $('cardSum').textContent = played ? `${tot} · ${fmtPar(toPar(state.scores))} after ${played}` : `par ${parOf(R)} · ${routeFt(R).toLocaleString()} ft`;
  const putts = state.scores.length;
  $('cardFoot').innerHTML = end
    ? `<span><b>${tot}</b> for ${R.length}, par ${parOf(R)}: <b>${fmtPar(toPar(state.scores))}</b>. ${state.scores.filter(s => s < PAR).length} under par, ${state.scores.filter(s => s > PAR).length} over.</span><button class="go" data-act="again">Play again</button><button data-act="rounds">Rounds</button>`
    : `<span>${putts ? '' : 'Par 2 a hole. Gimmes count one more stroke; five putts without holing picks up for a 6.'}</span><button data-act="rounds">Rounds</button>`;
  $('cardFoot').querySelectorAll('button').forEach(b => b.onclick = () => { togglePanel('card', false); if (b.dataset.act === 'again') start(state.mode); else togglePanel('practice', true); });
  togglePanel('card', true);
}

/* ---------- the shot tool: only the putter's pace bar, Ideal and Hit ---------- */
const tool = createSimTool($('hitbar'), { always: true, // the putter's pace bar is how you putt (the R10 can't read a putt): on without test mode
  clubs: [{ id: 'Putter', name: 'Putter' }], auto: false, aimToggle: false, autoDistance: false, pctMin: PUTT_PCT_MIN,
  note: `The bar is the pace of your stroke (100% is ${VMAX} m/s on this course), the dashed line your start line: drag across the view to turn it. Ideal is exact; Hit misses a little, like a good amateur. Your R10 can't read a putt yet: the cameras will.`,
  onShot: s => putt(s),
});
tool.setClub(0); tool.setPct(22, { silent: true });

/* ---------- the green's fly-out ---------- */
function renderGreen() {
  $('greenText').textContent = `Stimp ${state.stimp}${state.gimmeFt ? ` · ${state.gimmeFt} ft gimmes` : ''}`;
  document.querySelectorAll('#green .cchips[data-k="grid"] button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === (state.grid ? 'on' : 'off'))));
  const out = k => document.querySelector(`#green .cstep[data-k="${k}"] output`);
  out('stimp').textContent = `Stimp ${state.stimp}`; out('gimme').textContent = state.gimmeFt ? `${state.gimmeFt} ft` : 'Off';
  const [sd, su] = document.querySelectorAll('#green .cstep[data-k="stimp"] button'); sd.disabled = state.stimp <= Math.max(STIMP_MIN, STIMP.lo); su.disabled = state.stimp >= STIMP.hi;
  const [gd, gu] = document.querySelectorAll('#green .cstep[data-k="gimme"] button'); gd.disabled = state.gimmeFt <= 0; gu.disabled = state.gimmeFt >= 8;
}
document.querySelectorAll('#green .cchips[data-k="grid"] button').forEach(b => b.onclick = () => { state.grid = b.dataset.v === 'on'; renderGreen(); if (state.phase === 'address') address({ keepAim: true }); });
document.querySelectorAll('#green .cstep button').forEach(b => b.onclick = () => {
  const k = b.parentElement.dataset.k, d = +b.dataset.d;
  if (k === 'stimp') { state.stimp = Math.max(STIMP.lo, Math.min(STIMP.hi, state.stimp + d * 0.5)); grid.setStimp(state.stimp); }
  else state.gimmeFt = d < 0 ? (state.gimmeFt <= 2 ? 0 : state.gimmeFt - 1) : (state.gimmeFt === 0 ? 2 : Math.min(8, state.gimmeFt + 1));
  renderGreen();
});
function togglePanel(id, open) {
  const el = $(id), v = open ?? el.hidden;
  el.hidden = !v; if (id === 'green') $('btnGreen').setAttribute('aria-expanded', String(v));
}
$('btnGreen').onclick = () => togglePanel('green');
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => togglePanel(b.dataset.close, false));
$('btnRounds').onclick = () => togglePanel('practice');
$('btnCard').onclick = () => (state.mode === 'free' ? null : $('card').hidden ? showCard(state.phase === 'over') : togglePanel('card', false));
document.querySelectorAll('#practice .pr-card').forEach(b => b.onclick = () => { togglePanel('practice', false); start(b.dataset.mode); });
$('practice').addEventListener('click', e => { if (e.target === $('practice')) togglePanel('practice', false); });
$('card').addEventListener('click', e => { if (e.target === $('card')) togglePanel('card', false); });
$('btnAgain').onclick = () => { if (state.mode !== 'free' || state.phase === 'rolling' || state.phase === 'settling') return; state.ball = state.from.slice(); state.freeStroke = 1; settle(); };
$('sumFull').textContent = `Round the whole course: ${routeFt(ROUTINGS.full).toLocaleString()} ft of putts, par ${parOf(ROUTINGS.full)}.`;
$('sumQuick').textContent = `Nine shorter holes round the basin: ${routeFt(ROUTINGS.quick)} ft, par ${parOf(ROUTINGS.quick)}.`;
$('sumLong').textContent = `Eighteen long ones, 68 to 95 ft across the course: par ${parOf(ROUTINGS.long)}.`;

/* ---------- free putting: tap the course to drop the ball, tap a hole to putt to it ---------- */
{
  const el = renderer.domElement, ray = new THREE.Raycaster(); let down = null;
  el.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  el.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return;
    down = null;
    if (state.mode !== 'free' || state.phase !== 'address') return;
    const r = el.getBoundingClientRect();
    ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: -(e.clientY - r.top) / r.height * 2 + 1 }, camera);
    const o = ray.ray.origin, d = ray.ray.direction; let hit = null;
    for (let t = 0.3; t < 160; t += t < 20 ? 0.05 : 0.2) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y <= ground(x, z)) { hit = [x, z]; break; } }
    if (!hit || edgeAt(...hit) < -1.5) return;
    const near = Object.keys(CUPS).find(n => { const c = cupAt(+n); return Math.hypot(c[0] - hit[0], c[1] - hit[1]) < 1.1; });
    if (near && +near !== state.cup) { state.cup = +near; state.freeStroke = 1; address(); return; }
    state.ball = hit; state.freeStroke = 1; $('btnAgain').hidden = true; settle();
  });
}

/* ---------- a live swing: not a putt, so say so (never drop one silently) ---------- */
mountLaunchMonitorUI({ dot: $('lmDot'), text: $('lmText'), button: $('lmBtn') });
launchMonitor.addEventListener('shot', () => toast('The R10 can\'t read a putt: use the shot tool for now'));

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
    ball.position.set(a.p[0] + (b.p[0] - a.p[0]) * f, a.p[1] + (b.p[1] - a.p[1]) * f + BALL_R, a.p[2] + (b.p[2] - a.p[2]) * f);
    if (i >= P.length - 1) {
      if (state.phase === 'settling') settled();
      else { if (R.r.outcome === 'holed') ball.position.y -= 0.08; finish(); }
    }
  }
  tickCam(dt); PC.facePins(camera.position.x, camera.position.z);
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
window.__advance = (sec, every) => { for (let i = 0; i < sec * 30; i++) { step(1 / 30); if (every && i % every === 0) renderer.render(scene, camera); } renderer.render(scene, camera); };
window.__putt = {
  state, course: PC, grid, tool, start, showCard, OFF,
  shoot(pct, ideal = true) { tool.setPct(pct, { silent: true }); putt({ pct, ideal }); },
  // campus metres in (as in course-holes.js)
  place(x, z, cup = state.cup) { state.ball = loc([x, z]); state.cup = cup; address(); },
  pose() { placeCamera({ instant: true }); },
  // jump to hole k (0-based) of the routing in play, from its start
  hole(k) { if (state.mode === 'free') return; state.k = k; state.strokes = 0; state.pen = 0; state.phase = 'address'; toHole(); },
  get moving() { return moving(); },
};

keepAwake();
fit();
renderGreen();
{
  const m = (location.search.match(/[?&]mode=(full|quick|long|free)\b/) || [])[1];
  start(m || 'full');
  togglePanel('practice', !m);
}
requestAnimationFrame(t => { last = t; frame(t); });
