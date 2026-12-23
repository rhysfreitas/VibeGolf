// On a Roll: roll a giant snowball through the rune rings, together (Rhys, 17-18 December 2026;
// claude/status-big-push.md in the project, grey-box book 1 in tools/minigames/on-a-roll/out/). Two ice ledges face
// each other across a snowfield sunk in a pit (no edge to fall off); a ball that lands near the snowball shoves it away from where it landed, one that
// hits it in flight shoves it harder along the shot. You can't pull it toward yourself, so the far ledge does that.
//   One player at this device   you on ledge A, a computer partner on ledge B, both hitting when ready; or Solo (no
//                               partner: Rhys, 18 December 2026, once the pit's walls made it playable alone)
//   Two players                 taking turns, player 1 on ledge A and player 2 on ledge B
// Endless: the clock starts at 3:00, every ring adds time, the run ends when it runs out (it runs only while someone
// is over the ball or it is in the air). Rules: roll-logic.js. Scenes: scenes/roll-*.js (pictures with depth). HUD: the kit.
// Scenes (look only): the snowfield, the pinball table, the hamster's tank. Not built yet: friends online in real time
// (the rooms take turns only).

import { simulate } from '../physics.js';
import { createKit } from './kit.js';
import { createShotView } from '../world/shot-view.js';
import { CLUBS } from './shape-it-logic.js';
import { toolBall, amateurMiss } from './aim.js';
import { solveLanding } from './trouble-logic.js';
import * as RL from './roll-logic.js';
import * as PD from './play-data.js';

const { YD, DIFFICULTIES, PARTNERS, CHALLENGES, TUNE_V, POINTS, RINGS } = RL;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clockText = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// the scenes: look only, the same rules everywhere so bests compare (Rhys, 18 December 2026: the pinball table and the
// hamster's tank beside the snowfield, grey-box book 2). The start screen's choice reloads the page into ?scene=<id>.
const SCENES = [
  { id: 'snow', label: 'The Snowfield', draw: './scenes/roll-snowfield.js', make: 'createSnowfield', noun: 'snowball', tracer: '#fff6d8' },
  { id: 'pinball', label: 'The Pinball Table', draw: './scenes/roll-pinball.js', make: 'createPinballTable', noun: 'pinball', tracer: '#fff6d8' },
  { id: 'hamster', label: "The Hamster's Tank", draw: './scenes/roll-hamster.js', make: 'createHamsterTank', noun: 'hamster ball', tracer: '#5a3a14' },
];
const SCENE_KEY = 'vibegolf.mg.on-a-roll.opt.scene';
let storedScene = null; try { storedScene = JSON.parse(localStorage.getItem(SCENE_KEY)); } catch (e) { /* private mode */ }
const sceneDef = SCENES.find(q => q.id === new URLSearchParams(location.search).get('scene')) || SCENES.find(q => q.id === storedScene) || SCENES[0];
try { localStorage.setItem(SCENE_KEY, JSON.stringify(sceneDef.id)); } catch (e) { /* private mode */ }
const NOUN = sceneDef.noun, words = t => t.replace(/snowball/g, NOUN);
const MAP = { banks: ['#8fa9c9', '#a9c0db', '#c4d5e9'], field: '#e6eef8', ball: '#ffffff', edge: '#33415a' };

const stage = document.getElementById('stage');
const world = await (await import(sceneDef.draw))[sceneDef.make](stage);
Object.assign(MAP, world.mapLook || {});
const { renderer, scene, camera } = world;
const sv = createShotView(world, { tracerColor: sceneDef.tracer, stance: { back: 4.5, up: 1.6, ballAt: 0.8, fov: 34 } });

const G = { game: null, live: true, running: false, ended: false, seat: 0, plan: null, manual: null, sol: null, solKey: '', shot: null, partner: null, promptHtml: '', planT: 0 };
const kit = createKit({
  id: 'on-a-roll', title: 'On a Roll', accent: '#9fd8ff', mode: 'manual', idealShot: true, clubs: CLUBS, maxPlayers: 2,
  tune: TUNE_V, logic: new URL('./roll-logic.js', import.meta.url),
  blurb: words('Roll a giant snowball through the lit ring. You can only shove it away from you: your partner on the far ledge pulls it back.'),
  options: [{ id: 'scene', label: 'Scene', def: sceneDef.id, choices: SCENES.map(q => ({ id: q.id, label: q.label })) }, { id: 'partner', label: 'Partner (one player)', def: 'regular', choices: [{ id: 'none', label: 'Solo' }, ...PARTNERS.map(p => ({ id: p.id, label: p.label }))] }],
  rules: ['Land near the snowball and it rolls away from where your ball landed. Hit it in flight and it rolls further, along your shot.',
    'Roll it through the lit ring; the next ring shows in blue. The field is a pit: the snowball rolls up its banks and back. Land up the bank behind it to push it off the wall.',
    'One player: Dusty plays from the far ledge, hitting when he\'s ready, or play Solo and use the walls to bring it back. Two players: take turns, one on each ledge.',
    'The clock starts at 3:00 and every ring adds time. It runs only while someone is over the ball or it\'s in the air.',
    'The gold ring on the ground is where to land; tap the map in the corner to pick your own spot.'].map(words),
  difficulties: DIFFICULTIES.map(d => ({ ...d, note: words(d.note) })), challenges: CHALLENGES.map(c => ({ ...c, text: words(c.text) })),
  summary: p => { const g = G.game; return g && g.players[p.i] ? `${g.rings} ring${g.rings === 1 ? '' : 's'} · ${g.players[p.i].swings} swings` : ''; },
});

/* ===================== aiming ===================== */
const fsim = b => simulate(b, { groundAt: world.groundAt, flightOnly: true });
const flatCarry = b => { const p = simulate(b, { groundAt: () => 0, flightOnly: true }).pts, q = p[p.length - 1].p; return Math.hypot(q[0], q[2]) / YD; };
const cur = () => (G.live ? 0 : kit.current);
const blastOf = p => (G.game ? G.game.players[p].blast : 1);
// what to aim at: your own pick (a map tap) while the snowball stays near where it was, else the suggestion
function planNow() {
  const g = G.game, b = g.ball;
  if (G.manual && Math.hypot(b.x - G.manual.bx, b.d - G.manual.bd) < 4) return G.manual.plan;
  G.manual = null; return RL.plan(g, G.seat, blastOf(cur()));
}
function solveNow(s = null) {
  const P = G.plan; if (!P) return null;
  const [x, z] = RL.toSeat(G.seat, P.aim[0], P.aim[1]), a = { x, d: -z }, o = { toolBall, ...(s ? { club: s.clubAuto ? null : s.club, traj: s.traj, axis: s.axis } : {}) };
  const key = `${G.seat}|${a.x.toFixed(1)}|${a.d.toFixed(1)}|${o.club ?? 'a'}|${o.traj || ''}|${o.axis || 0}`;
  if (key !== G.solKey) { G.sol = solveLanding(fsim, CLUBS, a, o); G.sol.plays = Math.round(flatCarry(G.sol.ball) / 5) * 5; G.solKey = key; }
  return G.sol;
}
function refreshPlan({ force = false } = {}) {
  const g = G.game; if (!g || G.ended) return;
  const P = planNow(), was = G.plan;
  G.plan = P;
  const moved = !was || force || was.kind !== P.kind || Math.hypot(was.aim[0] - P.aim[0], was.aim[1] - P.aim[1]) > 2.5;
  // only a spot the player picked is marked (Rhys, 18 December 2026: the game shouldn't pick one for you, since with a
  // real swing you're looking at the ball, not the screen); unpicked, the plan only steers the simulated shot in test
  // mode and the play data
  if (G.manual) world.aim(P.aim[0], P.aim[1], RL.REACH * blastOf(cur()), P.kind); else world.aim(null);
  if (moved && kit.phase === 'aim') {
    const [x, z] = RL.toSeat(G.seat, P.aim[0], P.aim[1]); kit.aimAt(x, z);
    const sol = solveNow(kit.tool.settings); if (!kit.tool.autoAim) kit.tool.setShot({ club: sol.club, pct: sol.k * 100 });
    kit.setClub(sol.club, true); kit.refreshAim();
  }
  renderPrompt(); drawMap();
}
function renderPrompt() {
  const g = G.game; if (!g || !G.plan || kit.phase !== 'aim') return;
  const sol = solveNow(); if (!sol) return;
  const c = CLUBS[sol.club], L = RINGS[g.live], P = G.plan;
  if (!G.manual) {   // nothing picked: what the snowball plays, and the shove's reach (the map has both edges)
    const T = RL.toField(G.seat, 0, 0), yd = Math.round(Math.hypot(g.ball.x - T[0], g.ball.d - T[1]) / YD), reach = Math.round(RL.REACH * blastOf(cur()) / YD);
    const html = `<span class="kick">Ring ${L.n} lit · ${g.rings} through</span><span class="big">${esc(NOUN[0].toUpperCase() + NOUN.slice(1))} <small>${yd} yd</small></span>
    <span class="sub">Land within ${reach} yd of it to shove it</span>`;
    if (html !== G.promptHtml) { G.promptHtml = html; kit.setPrompt(html); } return;
  }
  const big = P.kind === 'hit' ? `Hit the ${NOUN} <small>${sol.plays} yd</small>` : `Land on the gold ring <small>${sol.plays} yd</small>`;
  const why = 'Your pick';
  const html = `<span class="kick">Ring ${L.n} lit · ${g.rings} through</span><span class="big">${big}</span>
    <span class="sub">${esc(words(why))} · try <b>${c.id}</b>${sol.k < 0.97 ? ` <small>${Math.round(sol.k * 100)}%</small>` : ''}</span>`;
  if (html === G.promptHtml) return; G.promptHtml = html; kit.setPrompt(html);
}

/* ===================== the map in the corner: the field from above, as your ledge sees it ===================== */
const map = document.createElement('div'); map.className = 'roll-map vg-map glass'; map.hidden = true;
map.innerHTML = '<div class="hd"><span data-clock>3:00</span><span data-rings>0 rings</span></div><canvas></canvas>'; document.body.appendChild(map);
const cv = map.querySelector('canvas'), cx = cv.getContext('2d');
const VIEW = { x0: -96, x1: 96, d0: RL.MID - 78, d1: RL.MID + 78 };
function mapXY(X, D, w, h) { // field → canvas px, your ledge at the bottom
  const s = Math.min(w / (VIEW.x1 - VIEW.x0), h / (VIEW.d1 - VIEW.d0)), ox = w / 2, oy = h / 2, f = G.seat ? -1 : 1;
  return [ox + f * X * s, oy - f * (D - RL.MID) * s, s];
}
function mapField(px, py, w, h) { const [ox, oy, s] = mapXY(0, RL.MID, w, h), f = G.seat ? -1 : 1; return [f * (px - ox) / s, RL.MID - f * (py - oy) / s]; }
const rrect = (x, y, w, h, r) => { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); };
function drawMap() {
  const g = G.game; if (!g) { map.hidden = true; return; } map.hidden = false;
  map.querySelector('[data-clock]').textContent = clockText(RL.left(g));
  map.querySelector('[data-rings]').textContent = `${g.rings} ring${g.rings === 1 ? '' : 's'}`;
  const dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, w, h);
  const [ox, oy, s] = mapXY(0, RL.MID, w, h);
  // the pit's banks, darker toward the top, then the field
  for (const [k, c] of [[22, MAP.banks[0]], [14, MAP.banks[1]], [6, MAP.banks[2]]]) { cx.fillStyle = c; rrect(ox - (RL.HALF[0] + k) * s, oy - (RL.HALF[1] + k) * s, (RL.HALF[0] + k) * 2 * s, (RL.HALF[1] + k) * 2 * s, (RL.CORNER + k) * s); cx.fill(); }
  cx.fillStyle = MAP.field; rrect(ox - RL.HALF[0] * s, oy - RL.HALF[1] * s, RL.HALF[0] * 2 * s, RL.HALF[1] * 2 * s, RL.CORNER * s); cx.fill();
  RINGS.forEach((L, k) => {
    const [x, y] = mapXY(L.x, L.d, w, h), lit = k === g.live, nx = k === g.next;
    cx.lineWidth = lit ? 2.4 : 1.4; cx.strokeStyle = lit ? '#ff9a2e' : nx ? '#46c6f0' : '#8c97ab';
    if (lit) { cx.fillStyle = 'rgba(255,170,70,0.28)'; cx.beginPath(); cx.arc(x, y, RL.RING_R * s, 0, 7); cx.fill(); }
    cx.beginPath(); cx.arc(x, y, RL.RING_R * s, 0, 7); cx.stroke();
  });
  {
    const [bx, by] = mapXY(g.ball.x, g.ball.d, w, h);
    if (G.plan && kit.phase === 'aim') { cx.setLineDash([3, 3]); cx.strokeStyle = 'rgba(255,216,74,0.8)'; cx.lineWidth = 1; cx.beginPath(); cx.arc(bx, by, RL.REACH * blastOf(cur()) * s, 0, 7); cx.stroke(); cx.setLineDash([]); }
    cx.fillStyle = MAP.ball; cx.strokeStyle = MAP.edge; cx.lineWidth = 1.2; cx.beginPath(); cx.arc(bx, by, RL.R * s, 0, 7); cx.fill(); cx.stroke();
    if (G.manual && G.plan && kit.phase === 'aim' && G.plan.kind === 'push') { const [ax, ay] = mapXY(G.plan.aim[0], G.plan.aim[1], w, h); cx.strokeStyle = '#ffd84a'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(ax - 4, ay - 4); cx.lineTo(ax + 4, ay + 4); cx.moveTo(ax + 4, ay - 4); cx.lineTo(ax - 4, ay + 4); cx.stroke(); }
  }
  // the ledges: you at the bottom, your partner at the top
  cx.fillStyle = '#ffe9a8'; cx.beginPath(); cx.moveTo(w / 2, h - 2); cx.lineTo(w / 2 - 5, h - 9); cx.lineTo(w / 2 + 5, h - 9); cx.fill();
  if (g.players.length > 1) { cx.fillStyle = '#ff9a3d'; cx.beginPath(); cx.moveTo(w / 2, 2); cx.lineTo(w / 2 - 5, 9); cx.lineTo(w / 2 + 5, 9); cx.fill(); }
  mapYards(g, w, h);
}
// your distances to the snowball (Rhys, 18 December 2026): its middle, and the near and far edges of where a landing
// shoves it, measured from your ball along the line to the snowball, flat yards
function mapYards(g, w, h) {
  const T = RL.toField(G.seat, 0, 0), dx = g.ball.x - T[0], dd = g.ball.d - T[1], dist = Math.hypot(dx, dd) || 1, ux = dx / dist, ud = dd / dist;
  const reach = RL.REACH * blastOf(cur()), [bx, by] = mapXY(g.ball.x, g.ball.d, w, h);
  const near = mapXY(g.ball.x - ux * reach, g.ball.d - ud * reach, w, h), far = mapXY(g.ball.x + ux * reach, g.ball.d + ud * reach, w, h);
  // the line from you through the snowball, ticks where the shove starts and ends
  cx.strokeStyle = 'rgba(255,255,255,0.45)'; cx.lineWidth = 1; cx.setLineDash([2, 3]); cx.beginPath(); cx.moveTo(w / 2, h - 9); cx.lineTo(far[0], far[1]); cx.stroke(); cx.setLineDash([]);
  const px = -(far[1] - near[1]), py = far[0] - near[0], pl = Math.hypot(px, py) || 1;
  cx.strokeStyle = '#ffd84a'; cx.lineWidth = 2;
  for (const q of [near, far]) { cx.beginPath(); cx.moveTo(q[0] - px / pl * 4, q[1] - py / pl * 4); cx.lineTo(q[0] + px / pl * 4, q[1] + py / pl * 4); cx.stroke(); }
  // labels to the side with more room, kept inside the map
  const right = bx < w / 2, yd = m => Math.round(m / YD);
  cx.font = '700 10px system-ui, sans-serif'; cx.textAlign = right ? 'left' : 'right'; cx.textBaseline = 'middle'; cx.lineJoin = 'round';
  const label = (t, x, y, c) => { x = Math.max(4, Math.min(w - 4, x + (right ? 7 : -7))); y = Math.max(7, Math.min(h - 7, y)); cx.lineWidth = 3; cx.strokeStyle = 'rgba(10,18,32,0.9)'; cx.strokeText(t, x, y); cx.fillStyle = c; cx.fillText(t, x, y); };
  const fy = Math.min(far[1], by - 11), ny = Math.max(near[1], by + 11);    // keep the three apart
  label(String(yd(dist + reach)), right ? Math.max(far[0], bx) : Math.min(far[0], bx), fy, '#ffd84a');
  label(`${yd(dist)} yd`, right ? bx + RL.R * mapXY(0, RL.MID, w, h)[2] : bx - RL.R * mapXY(0, RL.MID, w, h)[2], by, '#ffffff');
  label(String(Math.max(0, yd(dist - reach))), right ? Math.max(near[0], bx) : Math.min(near[0], bx), ny, '#ffd84a');
}
cv.addEventListener('click', e => {
  const g = G.game; if (!g || G.ended || kit.phase !== 'aim') return;
  const r = cv.getBoundingClientRect(), [X, D] = mapField(e.clientX - r.left, e.clientY - r.top, r.width, r.height);
  if (RL.pastRim(X, D) > 10) return;
  const onBall = Math.hypot(X - g.ball.x, D - g.ball.d) < RL.R;
  G.manual = { bx: g.ball.x, bd: g.ball.d, plan: onBall ? { kind: 'hit', aim: [g.ball.x, g.ball.d], why: 'Your pick' } : { kind: 'push', aim: [X, D], why: 'Your pick' } };
  kit.sfx.tick(); refreshPlan({ force: true });
});

/* ===================== your shots ===================== */
kit.aimLine({ world, view: sv, sim: b => simulate(b, { groundAt: world.groundAt }), ideal: s => solveNow(s).ball, seedPct: s => solveNow(s).k * 100 });
kit.on('hit', s => launch(s.ball, 'Sim'));
kit.on('ideal', s => launch(s.ball, 'Ideal'));
kit.on('club', i => { sv.address(CLUBS[i].tee); });
kit.live(shot => launch(shot, 'R10'));

function launch(ball, src) {
  const g = G.game; if (!g || G.ended || RL.timeUp(g)) return;
  kit.phase = 'flight'; world.aim(null);
  const p = cur(), seat = G.seat, r = simulate(ball, { groundAt: world.groundAt }), s = RL.strike(g, seat, r.pts);
  G.shot = { p, seat, s, plan: G.plan, aimYd: G.sol ? G.sol.plays : null, src, lit: RINGS[g.live].n };
  const fl = sv.fly({ ...r, pts: RL.cutAt(r.pts, s) }); fl.onDone = () => setTimeout(finishShot, 250);
  kit.sfx.tone(180, { len: 0.06, vol: 0.2, type: 'triangle' }); kit.sfx.noise(0.06, 3200, 0.4);
}
function finishShot() {
  const S = G.shot, g = G.game; if (!S || !g) return; G.shot = null;
  const b = [g.ball.x, g.ball.d], out = RL.apply(g, S.p, S.s), pl = kit.player;
  let pts = 0, what;
  if (S.s.kind === 'hit') { world.thud(S.s.at[0], S.s.y, S.s.at[1]); kit.sfx.noise(0.25, 500, 0.6); kit.sfx.tone(120, { len: 0.25, vol: 0.25, slide: 0.6 }); }
  else world.land(S.s.at[0], S.s.at[1], out.kind);
  if (out.kind === 'hit') { pts = kit.award(POINTS.hit); kit.stat('hit'); kit.splash('DIRECT HIT', { sub: `It rolls ${Math.round(out.dist / YD)} yd along your shot` }); what = 'Hit it in flight'; }
  else if (out.kind === 'shove') { what = out.wall ? 'Pushed it off the wall' : out.toward > 0.8 ? 'Shoved it toward the ring' : out.toward > 0.3 ? 'Shoved it' : out.toward > -0.3 ? 'Shoved it sideways' : 'Shoved it the wrong way'; kit.sfx.noise(0.18, 900, 0.35); }
  else { const off = Math.max(0, (out.m - RL.REACH * blastOf(S.p)) / YD); if (off < 6) kit.soClose(Math.max(0.1, off), 'its reach'); else kit.sfx.miss(); what = `Out of reach · ${Math.round(out.m / YD)} yd from it`; }
  if (out.wall) kit.stat('wall');
  kit.endShot(out.kind === 'hit' || out.kind === 'shove');
  { const pd = PD.roll({ plan: S.plan, aimYd: S.aimYd, s: S.s, out, ball: b, land: S.s.at, blast: blastOf(S.p), live: G.live, seat: S.seat, rings: g.rings, lit: S.lit });
    kit.record({ ...pd.ask, scene: sceneDef.id, clubSuggested: G.sol ? CLUBS[G.sol.club].id : undefined }, pd.outcome); }
  kit.showResult(`
    <div class="top"><span class="lbl">${esc(pl.name)} · ${S.src}</span><span class="pts ${pts ? '' : 'zero'}">${pts ? '+' + pts : '0'}</span></div>
    <div class="items"><span><b>${esc(what)}</b></span><span>${g.rings} ring${g.rings === 1 ? '' : 's'}</span></div>`);
  setTimeout(() => { if (G.ended) return; if (RL.timeUp(g)) endGame(); else kit.next(); }, 1200);
}

/* ===================== the snowball rolling: rings ===================== */
function onRoll(ev) {
  const g = G.game;
  for (const e of ev) {
    if (e.kind === 'ring') {
      world.ring(e.k); world.rings(g.live, g.next);
      const humans = g.players.filter(q => !q.cpu);
      for (const q of humans) { kit.award(POINTS.ring, { to: q.i }); kit.stat('rings', 1, q.i); }
      const by = e.by >= 0 ? g.players[e.by] : null;
      if (by && !by.cpu) { kit.award(POINTS.through, { to: by.i }); kit.stat('through', 1, by.i); }
      kit.sfx.fanfare(); kit.splash(`RING ${e.n}!`, { gold: true, sub: `+${Math.round(e.add)} s${by ? ` · ${by.cpu ? by.name : esc(by.name)} sent it through` : ''} · ring ${RINGS[g.live].n} next` });
      refreshPlan({ force: true });
    } else if (e.kind === 'stop') refreshPlan();
  }
}

/* ===================== the computer partner (one player) ===================== */
const partnerFly = b => simulate(b, { groundAt: RL.groundFor(1), flightOnly: true });
function partnerSwing(V) {
  const g = G.game, P = RL.plan(g, 1, 1);
  const ball = RL.partnerBall(1, P.aim, V.k, { sim: partnerFly, solve: (sim, a) => solveLanding(sim, CLUBS, a, { toolBall }), miss: amateurMiss });
  const r = simulate(ball, { groundAt: RL.groundFor(1) }), s = RL.strike(g, 1, r.pts);
  // its flight, from the far ledge, as you see it from yours
  const pts = RL.cutAt(r.pts, s).map(k => { const [X, D] = RL.toField(1, k.p[0], k.p[2]), [x, z] = RL.toSeat(0, X, D); return { t: k.t, p: [x, k.p[1], z] }; });
  V.flight = { pts, t: 0, k: 0, arr: [], s }; V.line.visible = true; V.line.material.opacity = 0.9;
}
function stepPartner(dt) {
  const V = G.partner, g = G.game; if (!V) return;
  if (V.flight) {
    const F = V.flight; F.t += dt;
    while (F.k < F.pts.length && F.pts[F.k].t <= F.t) { const q = F.pts[F.k].p; F.arr.push(q[0], q[1], q[2]); F.k++; }
    sv.setLine(V.line, F.arr);
    if (F.k >= F.pts.length) {
      V.flight = null; V.fade = 1.4; V.next = RL.between(RL.CPU_GAP);
      const out = RL.apply(g, 1, F.s);
      if (F.s.kind === 'hit') { world.thud(F.s.at[0], F.s.y, F.s.at[1]); kit.sfx.noise(0.2, 500, 0.4); } else world.land(F.s.at[0], F.s.at[1], out.kind);
      if (out.kind === 'hit' || out.kind === 'shove') refreshPlan();
    }
  } else {
    if (V.fade > 0) { V.fade -= dt; V.line.material.opacity = Math.max(0, V.fade / 1.4) * 0.9; if (V.fade <= 0) V.line.visible = false; }
    V.next -= dt; if (V.next <= 0) { partnerSwing(V); }
  }
}

/* ===================== turns ===================== */
kit.on('start', ({ players, options }) => {
  G.live = players.length === 1; document.documentElement.classList.toggle('roll-two', !G.live);
  const list = players.map(p => ({ name: p.name, blast: p.difficulty.blast }));
  const solo = options.partner === 'none', skill = PARTNERS.find(q => q.id === options.partner) || PARTNERS[1];
  if (G.live && !solo) list.push({ name: RL.PARTNER_NAME, cpu: skill.id, blast: 1 });
  G.game = RL.createGame(list, { mode: G.live ? 'live' : 'turns' }); G.solKey = ''; G.manual = null; G.plan = null;
  if (G.partner) G.partner.line.visible = false;
  G.partner = null;
  if (G.live && !solo) { const line = sv.mkLine(2, 0.9); line.material.color.set('#ff9a3d'); G.partner = { k: skill.k, next: RL.between(RL.CPU_FIRST), flight: null, fade: 0, line }; }
  sv.resizeLines();
  world.rings(G.game.live, G.game.next); world.back(G.game.ball.x, G.game.ball.d, true);
  G.running = true; G.ended = false;
  turn(0);
});
kit.on('advance', () => {
  if (G.ended) return; const g = G.game;
  if (RL.timeUp(g)) { endGame(); return; }
  turn(G.live ? 0 : (kit.current + 1) % g.players.length);
});
function turn(i) {
  const g = G.game, P = g.players[i];
  G.seat = P.seat; world.setSeat(G.seat); world.ball(g.ball.x, g.ball.d);
  kit.turnTo(i, { announce: !G.live, sub: G.live ? null : `${P.seat ? 'the far ledge' : 'the near ledge'} · ${g.rings} rings so far` });
  kit.setShotLabel(`${g.rings} ring${g.rings === 1 ? '' : 's'}`); sv.address(false);
  G.promptHtml = ''; refreshPlan({ force: true });
}
const ENDING_MS = 2600;
function endGame() {
  if (G.ended) return; G.ended = true; G.running = false;
  const g = G.game; world.aim(null); drawMap();
  if (G.partner) G.partner.line.visible = false;
  kit.sfx.tone(196, { len: 0.5, vol: 0.18, type: 'triangle' }); kit.sfx.tone(147, { t: 0.25, len: 0.8, vol: 0.18, type: 'triangle' });
  kit.splash('TIME!', { big: true, gold: g.rings > 0, sub: `${g.rings} ring${g.rings === 1 ? '' : 's'} in ${clockText(g.t)}` });
  setTimeout(() => kit.finishGame(), window.__endingMs || ENDING_MS);
}

/* ===================== loop ===================== */
let clock = 0, fitW = 0, fitH = 0, last = performance.now(), mapT = 0;
function resize() { const w = stage.clientWidth, h = stage.clientHeight; fitW = w; fitH = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); sv.resizeLines(); drawMap(); }
function fitToScreen() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h || (w === fitW && h === fitH)) return; resize(); }
const refit = () => { fitToScreen(); requestAnimationFrame(fitToScreen); setTimeout(fitToScreen, 250); setTimeout(fitToScreen, 700); };
addEventListener('resize', refit); addEventListener('orientationchange', refit);
if (window.visualViewport) visualViewport.addEventListener('resize', refit);

function stepSim(dt) {
  clock += dt;
  const g = G.game;
  if (g && G.running && !G.ended) {
    const ticking = kit.phase === 'aim' || kit.phase === 'flight';
    if (ticking) { g.t += dt; if (G.live) stepPartner(dt); }
    onRoll(RL.roll(g, dt)); world.ball(g.ball.x, g.ball.d);
    G.planT -= dt; if (RL.rolling(g) && G.planT <= 0 && kit.phase === 'aim') { G.planT = 0.5; refreshPlan(); }
    mapT -= dt; if (mapT <= 0) { mapT = 0.25; drawMap(); }
    if (kit.phase === 'aim' && RL.timeUp(g)) endGame();
  }
  sv.update(dt); world.animate(clock, dt);
}
function frame(now) { const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; fitToScreen(); stepSim(dt); renderer.render(scene, camera); requestAnimationFrame(frame); }
window.__advance = (sec, n) => { for (let i = 0; i < sec * 30; i++) { stepSim(1 / 30); if (n && i % n === 0) renderer.render(scene, camera); } renderer.render(scene, camera); };
window.__roll = { G, RL, launch, solveNow, refreshPlan, sv, end: () => endGame(), aimAt: (X, D) => { const g = G.game; G.manual = { bx: g.ball.x, bd: g.ball.d, plan: { kind: 'push', aim: [X, D], why: 'Your pick' } }; refreshPlan({ force: true }); } };
window.__kit = kit; window.__world = world; window.__scene = sceneDef.id;
window.__widePose = world.wide;      // the review tools' wide view (games.mjs, the menu background)

resize(); sv.address(false);
// the start screen shows the snowball part way to a lit ring
world.rings(4, 2); world.ball(-8, RL.MID + 10);
kit.showStart();
requestAnimationFrame(t => { last = t; frame(t); });

// a tap on another scene on the start screen: remember it and reload into it
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-opt="scene"]'); if (!b || b.dataset.val === sceneDef.id) return;
  try { localStorage.setItem(SCENE_KEY, JSON.stringify(b.dataset.val)); } catch (err) { /* private mode */ }
  const u = new URL(location.href); u.searchParams.set('scene', b.dataset.val); location.replace(u);
}, true);
