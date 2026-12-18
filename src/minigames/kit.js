// Shared mini game kit (see docs/MINIGAMES.md "Shared kit"). Builds the HUD and screens every
// mini game uses, so all games feel like one family:
//   start screen (difficulty, players, this run's challenges, best) · turn banner · score + streak
//   PERFECT / So close / splash words · score count-up · run challenges → stars · end screen + bests
//   bottom-left prompt + the simulated-shot tool (src/sim-tool.js) · bottom-right last-shot card · sounds
//
//   const kit = createKit({ id, title, blurb, shotsPerPlayer, difficulties, challenges, clubs });
//   kit.on('start', ({ difficulty, players }) => ...);  kit.on('turn', ({ player, shot }) => ...)
//   kit.aimLine({ world, view, sim, ideal })   the phantom aim line: ideal(s) = the game's exact ball
//     with auto-aim; without it the shot is your club at your swing length (s.pct) down your line
//   kit.on('hit', s => launch(s.ball)); kit.on('ideal', s => launch(s.ball))  (s.ball is aimed, and
//   for Hit carries a decent amateur's miss; s also has the tool's club / traj / axis / target)
//   during a shot: kit.award(points, opts) / kit.splash(word) / kit.soClose(yd) / kit.stat(key, n)
//   when the shot is over: kit.endShot(scored) → then kit.next()
//   play data (claude/brief-play-data.md): kit.record(ask, outcome) once a shot is judged, so the session record keeps
//   what the game asked and what happened (recorder.game); the kit adds the club suggested and used, the scaling
//   (always 'stock' until profiles scale distances), the seat and the game's tuning version (cfg.tune, its logic
//   file's TUNE). The kit writes the round record itself (recorder.round): at the end screen, which also asks the
//   one-tap feel rating (Too easy / About right / Too hard, skippable), or when the page is left mid-round.

import { launchMonitor, mountLaunchMonitorUI } from '../launch-monitor.js';
import { recorder, addBuildFiles } from '../recorder.js';
import { createLiveQueue } from '../live-queue.js';
import { keepAwake } from '../wake.js';
import { createSimTool } from '../sim-tool.js';
import { createAimLine } from '../aim-line.js';
import { amateurMiss, landOf, bearingOf, turnBall, turnPts, aimTurn, toolBall, solveCustom } from './aim.js';
import { simulate } from '../physics.js';
import * as PIC from '../shot-pictures.js';
import { lefty, picsDetail } from '../prefs.js';
import { clubTrust } from '../coach/trust.js';
import { CLUB_DELIVERY } from '../range/shot-detail.js';
import { profiles } from '../profiles.js';
import { whosPlaying, needWhosPlaying, avatar, ensureStyles } from '../players-ui.js';
import { createTurnLog } from '../online/game-room.js';
import { seeded } from '../online/room.js';
import { createGameRoomUI } from './online-ui.js';
ensureStyles();

const $ = (sel, root = document) => root.querySelector(sel);
const store = {
  get(k, d) { try { const v = localStorage.getItem('vibegolf.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('vibegolf.' + k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } },
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = n => Math.round(n).toLocaleString();
const MAX_MULT = 4;

/* ---------- sounds (synthesised; start after the first tap) ---------- */
function createSfx(muted = () => false) {
  let ctx = null, on = store.get('sound', true);
  const init = () => { if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; } try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; } };
  addEventListener('pointerdown', init, { passive: true });
  function tone(freq, { t = 0, len = 0.35, vol = 0.25, type = 'sine', slide = 0 } = {}) {
    if (!ctx || !on || muted()) return;
    const t0 = ctx.currentTime + t, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0); if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t0 + len);
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
    o.connect(g).connect(ctx.destination); o.start(t0); o.stop(t0 + len + 0.05);
  }
  function noise(len, freq, vol, t = 0) {
    if (!ctx || !on || muted()) return;
    const n = ctx.sampleRate * len, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
    src.connect(f).connect(g).connect(ctx.destination); src.start(ctx.currentTime + t);
  }
  const NOTES = [1046.5, 1318.5, 1568, 2093, 2637]; // C6 E6 G6 C7 E7: each hit in a shot climbs
  return {
    init, get on() { return on; }, set on(v) { on = v; store.set('sound', v); },
    chime(step = 0) { const f = NOTES[Math.min(step, NOTES.length - 1)]; tone(f, { len: 0.5, vol: 0.18 }); tone(f * 2, { len: 0.3, vol: 0.06, t: 0.01 }); },
    perfect() { [0, 0.07, 0.14].forEach((t, i) => tone(1568 * [1, 1.26, 1.5][i], { t, len: 0.6, vol: 0.12 })); noise(0.35, 6000, 0.05, 0.05); },
    miss() { tone(220, { len: 0.25, vol: 0.12, type: 'triangle', slide: 0.7 }); },
    close() { tone(330, { len: 0.18, vol: 0.1, type: 'triangle' }); tone(311, { t: 0.12, len: 0.22, vol: 0.1, type: 'triangle' }); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, { t: i * 0.09, len: 0.45, vol: 0.13, type: 'triangle' })); },
    boom() { noise(0.9, 120, 0.9); noise(0.5, 900, 0.25); tone(70, { len: 0.7, vol: 0.4, slide: 0.5 }); },
    tick() { tone(1800, { len: 0.04, vol: 0.05 }); },
    star() { [1318.5, 1760, 2349].forEach((f, i) => tone(f, { t: i * 0.06, len: 0.4, vol: 0.1 })); },
    noise, tone,
  };
}

export function createKit(cfg) {
  const {
    id, title, blurb = '', shotsPerPlayer = 10, difficulties, challenges: pool = [], clubs = [],
    rules = [], accent, idealShot = false, mode = 'shots', summary = null,
    minPlayers = 1, maxPlayers = 4, cpu = null, rankBy = null, options = [], board = true,
    multiplier = true, badge = null, clubLabel = true, recordClub = true, pictures = true,
    tune = 1, logic = null, fair: fairOn = true, variant = null, endTitle = null,
  } = cfg;
  // endTitle(ranked) → the end screen's heading when the usual one would be wrong (a drawn game), else null
  // variant: another way of playing the same game on the same page (a race against the computer, 17 December 2026):
  // it keeps its own bests (best.<id>.<variant>.<difficulty>), its shots and its round record carry `variant`, and the
  // round record's `score` is left empty (its score goes in `variantScore`), so the game's leaderboard and its tuning
  // targets stay the plain game's
  const bestKey = d => `best.${id}${variant ? '.' + variant : ''}.${d}`;
  // tune: the game's tuning version (its logic file's TUNE); logic: the logic file's URL, for the build fingerprint;
  // fair: false → never judge a swing fair (a game exempt from bag tracking, like the zombies game)
  addBuildFiles([import.meta.url, logic]);
  // pictures: false → no picture bar at all; a number → the shot's pictures only while it flies and for that many
  // seconds after it stops, then gone (the zombies game, whose bottom corners hold its own controls: Rhys wanted to
  // see what each swing did); `html.mg-pics-on` marks while they show, so a game can step its controls aside;
  // clubLabel: false → no club label (or club strip) in the picture bar; recordClub: false → live shots go in the
  // session record with no club (a game where you switch clubs constantly, like the zombies game)
  // maxPlayers: fewer than four people at this device (Trouble Shooters: one, since its clock runs in real time; the
  // names remembered for the other games are kept as they were)
  // multiplier: false → award() adds points as given (e.g. bowling, whose scoring is its own
  // multiplier); badge(player) → { text, level } relabels the streak badge (e.g. strikes in a row)
  // 'shots': N shots each, round robin · 'run': each player plays until their run ends ·
  // 'manual': the game decides who plays next (kit.turnTo) and when it ends (kit.finishGame)
  const RUN = mode === 'run', MANUAL = mode === 'manual';
  let boardOn = board;      // an online game shows the room's column instead
  // cpu: { name, diff } adds a computer player when there aren't `minPlayers` people
  const handlers = {};
  const emit = (ev, d) => (handlers[ev] || []).forEach(f => f(d));
  const sfx = createSfx(() => S.replay);   // a replay (an online game loaded again) plays silently
  if (accent) document.documentElement.style.setProperty('--accent', accent);

  /* ---------- HUD markup ---------- */
  const hud = document.createElement('div'); hud.id = 'mg';
  hud.innerHTML = `
  <div class="mg-tl">
    <div class="mg-card glass">
      <div class="mg-game"><span class="mg-title">${esc(title)}</span><span class="mg-diff" data-r="diff"></span></div>
      <div class="mg-row"><span class="mg-player" data-r="player"></span><span class="mg-shot" data-r="shot"></span></div>
      <div class="mg-row mg-scoreRow">
        <span class="num mg-score" data-r="score">0</span>
        <span class="mg-mult" data-r="mult" title="Streak multiplier">×1</span>
        <span class="mg-stars" data-r="stars" title="Challenges"></span>
      </div>
    </div>
    <ol class="mg-board glass" data-r="board" hidden></ol>
  </div>
  <div class="mg-tr">
    <div class="mg-tools glass">
      <a class="menu-link" href="games.html" title="Mini games"><span class="mlong">Games</span><span class="mshort" aria-hidden="true">‹</span></a>
      <button class="tbtn lm-btn" data-r="lmBtn" title="Launch monitor"><i class="dot" data-r="lmDot"></i><span data-r="lmText">R10 off</span></button>
    </div>
  </div>
  <div class="mg-play" data-r="play">
    <div class="mg-prompt glass" data-r="prompt"></div>
    <div class="mg-hitrow" data-r="hitrow"></div>
  </div>
  <svg class="mg-pics" data-r="pics" aria-label="Shot pictures" role="img"></svg>
  <div class="mg-clubstrip glass" data-r="clubStrip" hidden role="group" aria-label="Choose a club"></div>
  <div class="mg-result glass" data-r="result" hidden></div>
  <div class="mg-splash" data-r="splash" aria-live="polite"></div>
  <div class="mg-close" data-r="close"></div>
  <div class="mg-toast glass" data-r="toast"></div>
  <div class="mg-banner" data-r="banner" hidden><span data-r="bannerName"></span><small data-r="bannerSub"></small></div>
  <div class="mg-overlay" data-r="startScr" hidden><div class="mg-panel glass" data-r="startPanel"></div></div>
  <div class="mg-overlay" data-r="endScr" hidden><div class="mg-panel glass" data-r="endPanel"></div></div>`;
  document.body.appendChild(hud);
  const R = {}; hud.querySelectorAll('[data-r]').forEach(el => { R[el.dataset.r] = el; });
  mountLaunchMonitorUI({ dot: R.lmDot, text: R.lmText, button: R.lmBtn, compact: true });

  /* ---------- state ---------- */
  // the roster: names are shared across games, each player's difficulty is remembered per game
  const names = store.get('players', ['Player 1']).map(n => (typeof n === 'string' ? n : n.name));
  const lastDiff = store.get(`mg.${id}.diff`, difficulties[0].id);
  const savedDiffs = store.get(`mg.${id}.diffs`, []);
  const S = {
    roster: names.slice(0, maxPlayers).map((name, i) => ({ name, diff: difficulties.some(d => d.id === savedDiffs[i]) ? savedDiffs[i] : lastDiff })),
    players: [], cur: 0, challenges: [], phase: 'setup', shotLabel: '',
    turnNo: 0, turnAt: 0, replay: false,   // online: the turns begun (every device counts the same), when this one began, replaying the log
    opts: Object.fromEntries(options.map(o => [o.id, store.get(`mg.${id}.opt.${o.id}`, o.def)])),
  };
  const humans = () => S.roster.filter(r => !r.cpu).length;
  function fillCpu() { // keep the computer player in the roster while it's needed to make up the numbers
    if (!cpu) return;
    const has = S.roster.some(r => r.cpu);
    if (!has && humans() < minPlayers) S.roster.push({ name: cpu.name, diff: store.get(`mg.${id}.cpuDiff`, cpu.diff || difficulties[0].id), cpu: true, auto: true });
  }
  fillCpu();
  const findDiff = idd => difficulties.find(d => d.id === idd) || difficulties[0];
  const diffObj = () => (player() ? player().difficulty : findDiff(S.roster[0] && S.roster[0].diff));
  const player = () => S.players[S.cur];
  const mult = () => (multiplier ? Math.min(MAX_MULT, 1 + player().streak) : 1);

  /* ---------- the simulated-shot tool (club, trajectory, shape, Ideal / Hit) ---------- */
  // Every hit/ideal event carries the tool's settings: { club, traj, axis, ideal, target, clubAuto, axisAuto }.
  let lastClub = -1;
  const tool = createSimTool(R.hitrow, {
    clubs,
    onShot: st => {
      sfx.init(); if (S.phase !== 'aim') return;
      if (AL) { // aim it: auto-aim leaves the game's shot alone, otherwise it's turned onto your aim line
        const B = solveBase(st); if (!B) return;
        const b = turnBall(B.ball, turnFor(B, st));
        st = { ...st, ball: st.ideal ? b : amateurMiss(b) };
      }
      picShot = { shot: st.ball, club: clubs[st.club] ? clubs[st.club].id : null, used: false };
      const used = recordClub && clubs[st.club] ? clubs[st.club].id : null;
      recorder.capture(st.ball, { live: false, club: used }); // kept only with ?recsim=1
      noteShot(st.ball, used, false);
      emit(st.ideal ? 'ideal' : 'hit', st);
    },
    onTarget: t => { emit('spot', t); refreshAim(); },
    onChange: () => refreshAim(),
    seedPct: () => seedManual(),
  });

  /* ---------- the phantom aim line (src/aim-line.js) ---------- */
  // kit.aimLine({ world, view, sim, ideal }): ideal(s) is the game's exact ball for the tool's settings
  // (aimed at its target, or null when there's nothing to aim at), sim(ball) flies it on the game's
  // ground and view (a shot view) gives the ball's height. The kit draws the predicted flight, lets
  // you drag it left or right (which turns auto-aim off), and gives every simulated shot to the game
  // as s.ball. With auto-aim on the game's solver plays it (club, swing length, direction to its
  // target). Off, it's your club at your swing length (the tool's % of full bar), down your line;
  // `manual(s)` builds that ball when a game hits partial swings its own way (Golf Bowling's
  // knockdowns) and `seedPct(s)` then says what swing length its solver was using.
  let AL = null, yaw = 0, base = null, turned = null, pending = 0;
  const clampYaw = v => Math.max(-80, Math.min(80, v));
  const flatSim = b => simulate(b, { groundAt: () => 0 });
  // blockDrag(e): true where a press belongs to something in the scene (e.g. a prop screen you tap)
  function aimLine({ world, view = null, sim, ideal, manual = null, seedPct = null, blockDrag = null }) {
    AL = { line: createAimLine(world), view, sim, ideal, manual, seedPct, blockDrag };
    let y0 = 0;
    AL.line.onDrag({
      enabled: e => S.phase === 'aim' && !!player() && !player().cpu && !(e && AL.blockDrag && AL.blockDrag(e)),
      start: () => { takeAim(); y0 = yaw; },
      move: dd => { yaw = clampYaw(y0 + dd); drawAim(true); },
      end: () => drawAim(false),
    });
    refreshAim();
  }
  function takeAim() { // grabbing the line (or nudging it) aims by hand from wherever it was
    if (tool.autoAim) tool.setAutoAim(false); // → seedManual()
  }
  // auto-aim is handing over: keep its line, and give the tool the swing length it was using
  function seedManual() {
    if (!AL || !base || S.phase !== 'aim') return null;
    yaw = clampYaw(base.b0);
    const s = tool.settings;
    if (AL.seedPct) return AL.seedPct(s);
    const l = landOf(base.r);
    return solveCustom(flatSim, clubs, { x: l[0], z: l[2] }, { club: s.club, traj: s.traj, axis: s.axis }).k * 100;
  }
  // a spot picked on a map (or a target the player chose): the club and swing length that get there
  function shotFor(x, z) {
    if (!AL || tool.autoAim || !clubs.length) return;
    // flown on the game's own ground, so a target below you (Island Hopper, HORSE) takes less club
    const s = tool.settings, d = Math.hypot(x, z), o = { traj: s.traj, axis: s.axis };
    let sol = solveCustom(AL.sim, clubs, { x, z }, { ...o, club: s.clubAuto ? null : s.club });
    if (!s.clubAuto && sol.land.d < d - 2) sol = solveCustom(AL.sim, clubs, { x, z }, { ...o, club: null }); // your club can't get there
    tool.setShot({ club: sol.club, pct: sol.k * 100 });
  }
  function manualBall(s) {
    if (AL.manual) return AL.manual(s);
    const c = clubs[s.club]; return c ? toolBall(c, s.pct / 100, -s.axis * 0.37, s) : null;
  }
  function solveBase(s) {
    const b = s.autoAim ? AL.ideal(s) : manualBall(s); if (!b) return (base = null);
    const key = [b.Speed, b.VLA, b.HLA, b.TotalSpin, b.SpinAxis].map(v => (+v || 0).toFixed(3)).join(',');
    if (base && base.key === key) return base;
    const r = AL.sim(b), l = landOf(r);
    return (base = { key, ball: b, r, b0: bearingOf(l[0], l[2]) });
  }
  const turnFor = (B, s) => aimTurn(B.b0, { autoAim: s.autoAim, yawDeg: yaw });
  function drawAim(fast = false) {
    if (!AL) return;
    const p = player();
    if (S.phase !== 'aim' || !p || p.cpu) { AL.line.hide(); return; }
    const s = tool.settings, B = fast && base ? base : solveBase(s); // mid-drag: keep the flight we have
    if (!B) { AL.line.hide(); return; }
    const dd = turnFor(B, s);
    let pts;
    if (Math.abs(dd) < 0.01) pts = B.r.pts;
    else if (fast) pts = turnPts(B.r.pts, dd);            // while dragging: turn the flight we have
    else { const k = `${B.key}|${dd.toFixed(2)}`; if (!turned || turned.k !== k) turned = { k, pts: AL.sim(turnBall(B.ball, dd)).pts }; pts = turned.pts; }
    const y0 = AL.view ? AL.view.ball.position.y : 0;
    const li = pts.findIndex(q => q.phase !== 'flight'), end = li < 0 ? pts.length - 1 : li, arr = [];
    for (let i = 0; i < end; i += 2) { const q = pts[i]; arr.push(q.p[0], q.p[1] + y0 * Math.max(0, 1 - q.t * 4), q.p[2]); }
    arr.push(...pts[end].p);
    AL.line.show(arr, pts[end].p);
  }
  function refreshAim() { if (!AL) return; clearTimeout(pending); pending = setTimeout(() => drawAim(false), 0); }
  function aimAt(x, z) { yaw = clampYaw(bearingOf(x, z)); shotFor(x, z); refreshAim(); } // the player picked a target: set up for it
  // a spot tapped on a game's map ({ x, z } metres from the ball): the next simulated shot goes there
  // (the tool works out club length and direction). Games draw it with drawSpot().
  function mapSpot(x, z) {
    const yd = Math.hypot(x, z) / 0.9144, lat = x / 0.9144;
    yaw = clampYaw(bearingOf(x, z)); shotFor(x, z); // the spot sets the aim line, club and swing length
    tool.setTarget({ x, z, label: `Your spot · ${Math.round(yd)} yd${Math.abs(lat) >= 1 ? ` · ${Math.round(Math.abs(lat))} ${lat < 0 ? 'L' : 'R'}` : ''}` });
    sfx.tick();
  }
  function drawSpot(g, x, y) { // a gold cross on a map canvas
    g.strokeStyle = '#ffd257'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 4, y - 4); g.lineTo(x + 4, y + 4); g.moveTo(x + 4, y - 4); g.lineTo(x - 4, y + 4); g.stroke();
    g.strokeStyle = 'rgba(255,210,87,0.5)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, 7, 0, 7); g.stroke();
  }
  // live shots go in the session record (they don't feed your numbers: mini-game swings vary on purpose)
  recorder.attach(launchMonitor, { page: cfg.id || location.pathname.split('/').pop(), mode: 'game', club: () => (recordClub && clubs[tool.club] ? clubs[tool.club].id : null), tune, fair: fairOn });
  const syncClub = () => { const c = tool.club; if (c !== lastClub && clubs[c]) { lastClub = c; launchMonitor.setPlayer({ club: clubs[c].id }); emit('club', c); } };
  tool.el.addEventListener('click', () => setTimeout(syncClub, 0));
  // games call setClub(i, true) with their suggestion (and suggest({ club, axis }) to suggest a shape too)
  function setClub(i, isSuggestion) { if (isSuggestion) { if (clubs[i]) sugg = clubs[i].id; tool.suggest({ club: i }); syncClub(); refreshAim(); } }
  function suggest(o) { if (o && clubs[o.club]) sugg = clubs[o.club].id; tool.suggest(o); syncClub(); refreshAim(); }
  if (!clubs.length) tool.el.hidden = true;
  void idealShot;
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (e.code === 'Space' && S.phase === 'aim') { e.preventDefault(); tool.shoot(false); }
    else if (AL && S.phase === 'aim' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); takeAim(); yaw = clampYaw(yaw + (e.key === 'ArrowLeft' ? -0.5 : 0.5)); drawAim(); }
  });

  /* ---------- HUD rendering ---------- */
  let shownScore = 0, scoreAnim = null;
  function renderHud() {
    const p = player(); if (!p) return;
    if (typeof renderPics === 'function') setTimeout(renderPics, 0);
    R.diff.textContent = p.difficulty.label;
    if (p.pidx != null && profiles.lineup) R.player.innerHTML = `${avatar(profiles.lineup.entries[p.pidx])}<span>${esc(p.name)}</span>`; else R.player.textContent = p.name;
    R.shot.textContent = RUN || MANUAL ? S.shotLabel : `Shot ${Math.min(p.shots + 1, shotsPerPlayer)} of ${shotsPerPlayer}`;
    const m = mult(), bd = badge ? badge(p) : { text: '×' + m, level: m };
    R.mult.textContent = bd.text; R.mult.dataset.level = bd.level; R.mult.classList.toggle('live', bd.level > 1);
    R.stars.innerHTML = S.challenges.map((c, i) => `<i class="${p.done[i] ? 'on' : ''}" title="${esc(c.text)}">★</i>`).join('');
    if (boardOn && S.players.length > 1) {
      R.board.hidden = false;
      R.board.innerHTML = S.players.map((q, i) => `<li class="${i === S.cur ? 'cur' : ''}"><span>${esc(q.name)}</span><b class="num">${fmt(q.score)}</b></li>`).join('');
    } else R.board.hidden = true;
  }
  // Roll the score up to `target`. Uses performance.now() for both ends of the timing: some iPhones
  // hand requestAnimationFrame a timestamp on a different clock, which made the roll-up never end
  // (and the number climb forever).
  function countUpTo(target) {
    cancelAnimationFrame(scoreAnim);
    const from = shownScore, t0 = performance.now(), dur = Math.max(1, Math.min(900, 300 + Math.abs(target - from) * 0.8));
    const stepF = () => {
      const u = Math.max(0, Math.min(1, (performance.now() - t0) / dur)), e = 1 - Math.pow(1 - u, 3);
      shownScore = from + (target - from) * e; R.score.textContent = fmt(shownScore);
      if (u < 1) scoreAnim = requestAnimationFrame(stepF); else { shownScore = target; R.score.textContent = fmt(target); R.score.classList.remove('bump'); }
    };
    R.score.classList.add('bump'); scoreAnim = requestAnimationFrame(stepF);
  }
  // show a player's own score immediately when their turn starts
  function showScore(v) { cancelAnimationFrame(scoreAnim); shownScore = v; R.score.textContent = fmt(v); R.score.classList.remove('bump'); }

  /* ---------- live swings ---------- */
  // kit.live(play, ok): the game's handler for a real swing. One that arrives a moment early (the last ball
  // still flying, the next player's banner) is held and played when the game is ready; nothing is held on
  // the start or end screens. `ok` is an extra condition (Golf HORSE: not the computer's turn).
  let liveQ = null;
  keepAwake();
  function live(play, ok = () => true) {
    liveQ = createLiveQueue({
      ready: () => S.phase === 'aim' && ok(), canHold: () => S.phase !== 'setup' && S.phase !== 'over' && S.phase !== 'remote',
      play: shot => { picShot = { shot, club: recordClub && clubs[tool.club] ? clubs[tool.club].id : null, used: false }; noteShot(shot, picShot.club, true); play(shot); },
      onHold: () => toast('Swing received · it plays when the ball is ready', 2200),
      onDrop: (s, why) => { if (why === 'too-early') toast('That swing came too early to count', 2200); else if (S.phase === 'remote') toast(ON && ON.log.isGone(ON.me, S.turnNo) ? 'You&rsquo;re sitting out: tap Rejoin to play again' : 'Not your turn yet', 2200); },
    });
    launchMonitor.addEventListener('shot', e => liveQ.push(e.detail));
  }
  const flushLive = () => { if (liveQ && liveQ.pending) setTimeout(() => liveQ.flush(), 300); };

  /* ---------- the picture bar (src/shot-pictures.js) ---------- */
  // Every game's shot as pictures: impact bottom left, spin and the flight bottom right (carry when it lands, the total
  // when it stops). The kit knows the ball (the tool's or the R10's) and the shot view tells it the flight
  // ('vibegolf:flight' events from src/world/shot-view.js). The shot stays up until the next one (Rhys, 5 December);
  // the computer's swings show nothing. The game's own result card stands top right, out of the way.
  let picShot = null, picRec = null, picStage = '', picHold = 0;
  const picBrief = typeof pictures === 'number';
  function renderPics() {
    const el = R.pics; if (!el) return;
    document.documentElement.classList.toggle('mg-pics-on', !!(pictures && picRec && S.phase !== 'setup' && S.phase !== 'over'));
    if (!pictures) { el.innerHTML = ''; return; }
    if (S.phase === 'setup' || S.phase === 'over' || (player() && player().cpu && S.phase === 'aim') || S.phase === 'remote') { el.innerHTML = ''; return; }
    const W = el.clientWidth || innerWidth, H = el.clientHeight || innerHeight, det = picsDetail(), parts = { left: [], right: [], bottom: [] };
    if (picRec) {
      const id = picRec.club || '7i', kind = PIC.clubKind(id), opt = { clubDelivery: CLUB_DELIVERY[id] || { smash: 1.3, aoa: -4 }, trusted: clubTrust(picRec.shot).ok };
      const d = PIC.readShot(picRec.shot, picStage === 'fly' ? null : picRec.r, opt);
      if (det) parts.left.push(PIC.fromAboveFigure(d, { kind, lefty: lefty() }));
      parts.left.push(PIC.impactFigure(d, { detailed: det, kind }));
      parts.right.push(PIC.spinFigure(d, { detailed: det, lefty: lefty() }), PIC.flightFigure(picStage === 'land' ? { ...d, total: null } : d, { detailed: det }));
    }
    const c = clubs[tool.club];
    if (c && clubLabel && S.phase !== 'between' && !(player() && player().remote)) parts.bottom.push(PIC.clubLabel(c.name || c.id, S.phase === 'aim' && (tool.on || launchMonitor.live) ? 'ready' : 'wait'));
    const out = PIC.compose(parts, W, H, { pad: PIC.safePad(), scrim: !!picRec });
    document.documentElement.style.setProperty('--pics-h', `${Math.round(112 * out.k)}px`); // the prompt stands above impact
    el.setAttribute('viewBox', out.viewBox); el.innerHTML = out.svg;
  }
  document.addEventListener('vibegolf:flight', e => {
    const { phase, r } = e.detail;
    if (phase === 'fly') { if (!picShot || picShot.used) { picRec = null; picStage = ''; renderPics(); return; } picShot.used = true; picRec = { ...picShot, r }; }
    else if (!picRec || picRec.r !== r) return;
    picStage = phase; R.clubStrip.hidden = true;
    clearTimeout(picHold);
    if (picBrief && phase === 'done') { const rec = picRec; picHold = setTimeout(() => { if (picRec === rec) { picRec = null; picStage = ''; renderPics(); } }, pictures * 1000); }
    renderPics();
  });
  R.pics.addEventListener('click', e => {
    if (!e.target.closest('.pv-club')) return;
    if (!tool.on && !launchMonitor.live) { toast('The R10 isn’t connected: connect it to swing', 2200); R.lmBtn.click(); return; }
    const el = R.clubStrip; if (!el.hidden) { el.hidden = true; return; }
    const auto = tool.settings.clubAuto;
    el.innerHTML = `<button type="button" class="auto" data-i="auto" aria-pressed="${auto}"><b>Auto</b><span>${(clubs[tool.club] || {}).id || ''}</span></button>` + clubs.map((c, i) => `<button type="button" data-i="${i}" aria-pressed="${!auto && i === tool.club}"><b>${c.id}</b><span>${(c.name || '').replace(' wedge', '').replace(' iron', 'i')}</span></button>`).join('');
    el.hidden = false;
  });
  R.clubStrip.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; tool.setClub(b.dataset.i === 'auto' ? null : +b.dataset.i); syncClub(); refreshAim(); R.clubStrip.hidden = true; renderPics(); });
  launchMonitor.addEventListener('status', () => renderPics());
  addEventListener('resize', () => setTimeout(renderPics, 60));

  /* ---------- play data (src/recorder.js, claude/brief-play-data.md) ---------- */
  // The shot in play (the R10's or the tool's), so kit.record can find its session record; the round's shot times
  // (seconds between swings), whether any of it was live; the round record's id while it's open.
  let sugg = null, curShot = null, R0 = null;
  const STOCK = { source: 'stock', level: null, factor: 1 };
  function noteShot(shot, club, live) {
    const p = player(); if (!p || p.cpu || p.remote || S.replay) return;
    curShot = { shot, club, live };
    if (R0) { R0.times.push(Date.now()); R0.shots++; if (live) R0.live = true; else R0.sim = true; }
  }
  // kit.record(ask, outcome): once the game has judged the shot. ask: what the game asked (target, distances and
  // sizes that applied, `yd` the main distance in yards); outcome: hit or miss, points, the miss in yards (long,
  // right, high), the reason from a fixed list. The kit adds the clubs, the scale and the seat.
  function record(ask = {}, outcome = {}) {
    const p = player(); if (!p || p.cpu || p.remote || S.replay || !curShot) return null;
    const a = { ...ask, ...(variant ? { variant } : {}), clubSuggested: ask.clubSuggested !== undefined ? ask.clubSuggested : sugg, clubUsed: curShot.club, scale: ask.scale || STOCK };
    const o = { points: p.shotPts, ...outcome };
    const prev = R0 && R0.times.length > 1 ? R0.times[R0.times.length - 2] : null;
    if (prev) a.sinceLast = Math.round((R0.times[R0.times.length - 1] - prev) / 100) / 10;   // seconds since the last swing
    const rid = recorder.game(curShot.shot, { game: id, difficulty: p.difficulty.id, seat: S.cur + 1, round: R0 ? R0.rid : null, tune, ask: a, outcome: o, fair: fairOn ? undefined : null, room: ON ? ON.roomId : null });
    curShot = null;
    return rid;
  }
  const median = a => { const b = a.slice().sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2) : null; };
  // the round record: every seat's level, score and challenges, the shots, how long, the pace, finished or left
  // (and where), the feel rating; written again with the same rid when the rating comes in
  function roundRecord(finished, extra = {}) {
    if (!R0 || !R0.shots || (!R0.live && !recorder.recordsSim)) return null;
    const gaps = R0.times.slice(1).map((t, i) => (t - R0.times[i]) / 1000);
    const seatPlayer = q => { const e = q.pidx != null && profiles.lineup ? profiles.lineup.entries[q.pidx] : null; return e && e.kind === 'profile' ? e.id : null; };
    const seats = S.players.map((q, i) => ({ seat: i + 1, cpu: !!q.cpu, ...(q.remote ? { remote: true } : {}), player: q.remote ? null : seatPlayer(q), difficulty: q.difficulty.id, score: q.score, shots: q.shots,
      challenges: S.challenges.filter((c, k) => q.done[k]).map(c => c.id || c.key), ...(q.finished ? { runOver: true } : {}) }));
    const people = S.players.filter(q => !q.cpu && !q.remote);   // online: this device's own player only
    const r = { kind: 'round', mode: 'game', rid: R0.rid, game: id, difficulty: people.length && people.every(q => q.difficulty.id === people[0].difficulty.id) ? people[0].difficulty.id : 'mixed',
      players: people.length, cpu: S.players.length - people.length, seats, score: people.length === 1 ? people[0].score : null, handicap: null,
      challenges: S.challenges.map(c => c.id || c.key), shots: R0.shots, duration: Math.round((Date.now() - R0.t0) / 1000), gapMedian: median(gaps),
      finished, live: R0.live, sim: !!R0.sim, feel: R0.feel || null, tune, ...(variant ? { variant } : {}), ...(ON ? { room: ON.roomId, roomPlayers: S.players.length } : {}), ...extra };   // sim: a simulated swing in it (never counts for boards)
    if (variant) { r.variantScore = r.score; r.score = null; }
    if (!finished) r.quit = { shot: R0.shots, at: S.shotLabel || null, phase: S.phase };
    recorder.round(r);
    return r;
  }
  addEventListener('pagehide', () => { if (R0 && !R0.closed && S.phase !== 'setup' && S.phase !== 'over') { R0.closed = true; roundRecord(false); } });
  const FEEL = [['easy', 'Too easy'], ['right', 'About right'], ['hard', 'Too hard']];

  /* ---------- feedback ---------- */
  let splashT = 0, closeT = 0, toastT = 0;
  function splash(word, { gold = false, big = false, sub = '' } = {}) {
    if (S.replay) return;
    R.splash.innerHTML = `<b>${esc(word)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`;
    R.splash.className = 'mg-splash on' + (gold ? ' gold' : '') + (big ? ' big' : '');
    void R.splash.offsetWidth; R.splash.classList.add('pop');
    clearTimeout(splashT); splashT = setTimeout(() => { R.splash.className = 'mg-splash'; }, 1300);
  }
  function soClose(yd, what = '') {
    if (S.replay) return;
    R.close.textContent = typeof yd === 'string' ? `So close · ${yd}` : `So close · ${yd < 10 ? yd.toFixed(1) : Math.round(yd)} yd${what ? ' ' + what : ''}`;
    R.close.className = 'mg-close on'; sfx.close();
    clearTimeout(closeT); closeT = setTimeout(() => { R.close.className = 'mg-close'; }, 1800);
  }
  function toast(html, ms = 2000) {
    if (S.replay) return;
    R.toast.innerHTML = html; R.toast.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => R.toast.classList.remove('on'), ms);
  }

  /* ---------- scoring ---------- */
  // `to`: award another player (e.g. the setter in HORSE when someone misses their call)
  function award(base, { to = S.cur } = {}) {
    const p = S.players[to], m = multiplier ? Math.min(MAX_MULT, 1 + p.streak) : 1, pts = Math.round(base * m);
    p.score += pts; p.stats.score = p.score;
    if (to === S.cur) { p.shotPts += pts; if (S.replay) showScore(p.score); else countUpTo(p.score); }
    checkChallenges(to); renderHud();
    return pts;
  }
  function stat(key, n = 1, to = S.cur) { const p = S.players[to]; p.stats[key] = (p.stats[key] || 0) + n; checkChallenges(to); }
  function statMax(key, v, to = S.cur) { const p = S.players[to]; p.stats[key] = Math.max(p.stats[key] || 0, v); checkChallenges(to); }
  function checkChallenges(to = S.cur) {
    const p = S.players[to];
    S.challenges.forEach((c, i) => {
      if (p.done[i]) return;
      if ((p.stats[c.key] || 0) >= c.goal) {
        p.done[i] = true; if (p.cpu) return;
        sfx.star();
        toast(`<span class="mg-starPop">★</span> ${S.players.length > 1 ? esc(p.name) + ' · ' : ''}Challenge complete · ${esc(c.text)}`, 2400);
      }
    });
  }
  function endShot(scored) {
    const p = player();
    p.shots++;
    if (scored) { p.streak = Math.min(MAX_MULT - 1, p.streak + 1); statMax('mult', Math.min(MAX_MULT, 1 + p.streak)); }
    else p.streak = 0;
    S.phase = 'between'; tool.setEnabled(false); refreshAim();
    renderHud();
    const last = !RUN && !MANUAL && S.players.every(q => q.shots >= shotsPerPlayer);
    return { last };
  }
  // run mode: the current player's run is over (e.g. the fence fell)
  function finishRun() { player().finished = true; S.phase = 'between'; tool.setEnabled(false); refreshAim(); renderHud(); }
  const isDone = q => (RUN ? q.finished : q.shots >= shotsPerPlayer);
  // the result card takes the prompt's place (above impact, bottom left) between shots; aiming the next brings the prompt back
  function showResult(html) { R.result.innerHTML = html; R.result.hidden = false; R.play.style.visibility = 'hidden'; }

  /* ---------- turn flow ---------- */
  function next() {
    if (MANUAL) { emit('advance', { player: player(), index: S.cur }); return true; }
    if (S.players.every(isDone)) { finish(); return false; }
    if (RUN && !player().finished) { beginTurn(false); return true; }       // same run continues
    // round robin; skip anyone who has finished
    do { S.cur = (S.cur + 1) % S.players.length; } while (isDone(player()));
    if (RUN) { showScore(player().score); emit('runStart', { player: player(), index: S.cur }); }
    beginTurn(S.players.length > 1);
    return true;
  }
  function beginTurn(announce, sub = null) {
    const p = player(); p.shotPts = 0;
    if (p.pidx != null && profiles.lineup) profiles.lineup.setTurn(p.pidx);   // this seat hits as its player
    if (Math.round(shownScore) !== p.score) showScore(p.score);
    // the last shot's result card goes and the prompt and the tool come back (Rhys, 12 December 2026: in test mode
    // the tool stayed hidden after the first shot, since only the phase setter brought it back and no game used it)
    R.result.hidden = true; R.play.style.visibility = '';
    S.turnNo++; S.turnAt = Date.now();
    // online: a friend's turn (or ours while we sit out) waits for the room; the tool and live swings are for our own
    const away = ON && (p.remote || ON.log.isGone(p.account, S.turnNo));
    S.phase = p.cpu ? 'cpu' : away ? 'remote' : 'aim'; tool.setEnabled(S.phase === 'aim'); renderHud(); flushLive();
    document.documentElement.classList.toggle('mg-away', !!away);   // the tool and the club label step aside for a friend's turn
    if (announce && !S.replay) {
      R.bannerName.textContent = `${p.name}`; R.bannerSub.textContent = sub != null ? sub : RUN ? `your run · ${p.difficulty.label}` : `your turn · shot ${p.shots + 1} of ${shotsPerPlayer}`;
      R.banner.hidden = false; R.banner.classList.remove('go'); void R.banner.offsetWidth; R.banner.classList.add('go');
      setTimeout(() => { R.banner.hidden = true; }, 1600);
    }
    emit('turn', { player: p, index: S.cur, shot: p.shots });
    refreshAim();
    if (ON) { if (S.replay) pump(); else { setTimeout(pump, 0); ON.ui.draw(); } }
  }
  // manual mode: hand the next shot to player i
  function turnTo(i, { announce = S.players.length > 1, sub = null } = {}) {
    S.cur = i; showScore(player().score); beginTurn(announce, sub);
  }

  /* ---------- start screen ---------- */
  const usedDiffs = () => [...new Set(S.roster.map(r => r.diff))];
  function pickChallenges(rand = Math.random) {
    const used = [...new Set(S.roster.filter(r => !r.cpu).map(r => r.diff))];
    const avail = pool.filter(c => !c.only || used.every(d => c.only.includes(d)));
    const pick = [], a = avail.slice();
    while (pick.length < 3 && a.length) pick.push(a.splice(Math.floor(rand() * a.length), 1)[0]);
    return pick;
  }
  function renderStart() {
    const used = usedDiffs(), all = used.length === 1 ? used[0] : null;
    const bests = [...new Set(S.roster.filter(r => !r.cpu).map(r => r.diff))].map(d => ({ d: findDiff(d), b: store.get(bestKey(d), null) }));
    R.startPanel.innerHTML = `
      <div class="mg-sTitle"><span class="lbl">Mini game</span><h1>${esc(title)}</h1><p>${esc(blurb)}</p></div>
      <div class="mg-sGrid">
        <div class="mg-sCol">
          <span class="lbl">Players &amp; difficulty</span>
          <div class="mg-players">${S.roster.map((r, i) => `<div class="mg-pl${r.cpu ? ' cpu' : ''}"${r.cpu ? ' data-cpu' : ''}${r.auto ? ' data-auto' : ''}${r.pidx != null ? ` data-pidx="${r.pidx}"` : ''}><input id="pl${i}" value="${esc(r.name)}" maxlength="14" aria-label="Player ${i + 1} name"${r.cpu ? ' readonly title="Computer player"' : r.pidx != null ? ' readonly title="A player profile"' : ''}>${r.cpu ? '<em class="mg-cpuTag">CPU</em>' : ''}
            <select id="pd${i}" aria-label="${esc(r.name)} difficulty">${difficulties.map(d => `<option value="${d.id}" ${d.id === r.diff ? 'selected' : ''}>${esc(d.label)}</option>`).join('')}</select>
            ${S.roster.length > 1 && !(r.cpu && humans() < minPlayers) ? `<button data-rm="${i}" aria-label="Remove player">×</button>` : ''}</div>`).join('')}
          ${profiles.lineup ? '<button class="mg-add" data-who>Change players</button>' : S.roster.length < maxPlayers ? '<button class="mg-add" data-add>+ Add player</button>' : ''}${cpu && S.roster.length < 4 && !S.roster.some(r => r.cpu) ? `<button class="mg-add" data-addcpu>+ Add ${esc(cpu.name)} (computer)</button>` : ''}</div>
          ${S.roster.length > 1 ? `<span class="lbl">Set everyone to</span><div class="mg-seg">${difficulties.map(d => `<button class="${d.id === all ? 'on' : ''}" data-diff="${d.id}">${esc(d.label)}</button>`).join('')}</div>` : ''}
          ${options.map(o => `<span class="lbl">${esc(o.label)}</span><div class="mg-seg">${o.choices.map(c => `<button class="${S.opts[o.id] === c.id ? 'on' : ''}" data-opt="${o.id}" data-val="${c.id}">${esc(c.label)}</button>`).join('')}</div>`).join('')}
          <div class="mg-notes">${used.map(d => `<p class="note"><b>${esc(findDiff(d).label)}:</b> ${esc(findDiff(d).note || '')}</p>`).join('')}</div>
        </div>
        <div class="mg-sCol">
          <span class="lbl">This run's challenges</span>
          <ul class="mg-chal">${S.challenges.map(c => `<li><i>★</i>${esc(c.text)}</li>`).join('')}</ul>
          ${rules.length ? `<span class="lbl">How it works</span><ul class="mg-rules">${rules.map(r => `<li>${r}</li>`).join('')}</ul>` : ''}
          <p class="mg-best">${bests.map(({ d, b }) => b ? `Best on ${esc(d.label)}: <b class="num">${fmt(b.score)}</b> ${'★'.repeat(b.stars || 0)}${'☆'.repeat(3 - (b.stars || 0))}` : `No best yet on ${esc(d.label)}`).join('<br>')}</p>
        </div>
      </div>
      <div class="mg-sBtns"><label class="mg-snd"><input type="checkbox" id="mgSound" ${sfx.on ? 'checked' : ''}> Sound</label><button class="mg-go" data-go>Start</button></div>`;
    const P = R.startPanel;
    const reroll = () => { S.challenges = pickChallenges(); renderStart(); };
    P.querySelectorAll('[data-diff]').forEach(b => b.onclick = () => { readRoster(); S.roster.forEach(r => { r.diff = b.dataset.diff; }); reroll(); });
    P.querySelectorAll('.mg-pl select').forEach(sel => sel.onchange = () => { readRoster(); reroll(); });
    P.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { readRoster(); S.roster.splice(+b.dataset.rm, 1); fillCpu(); reroll(); });
    const add = P.querySelector('[data-add]'); if (add) add.onclick = () => {
      readRoster();
      // a computer player that only joined to make up the numbers steps aside for a real one
      if (humans() + 1 >= minPlayers) S.roster = S.roster.filter(r => !r.auto);
      const nm = `Player ${humans() + 1}`, last = S.roster.filter(r => !r.cpu).pop(), at = S.roster.findIndex(r => r.cpu);
      const row = { name: nm, diff: last ? last.diff : difficulties[0].id };
      if (at >= 0) S.roster.splice(at, 0, row); else S.roster.push(row);
      renderStart();
    };
    const who = P.querySelector('[data-who]'); if (who) who.onclick = () => { readRoster(); pickPlayers(true); };
    const addCpu = P.querySelector('[data-addcpu]'); if (addCpu) addCpu.onclick = () => { readRoster(); S.roster.push({ name: cpu.name, diff: store.get(`mg.${id}.cpuDiff`, cpu.diff || difficulties[0].id), cpu: true }); reroll(); };
    P.querySelectorAll('[data-opt]').forEach(b => b.onclick = () => { readRoster(); S.opts[b.dataset.opt] = b.dataset.val; store.set(`mg.${id}.opt.${b.dataset.opt}`, b.dataset.val); renderStart(); });
    P.querySelector('#mgSound').onchange = e => { sfx.on = e.target.checked; };
    P.querySelector('[data-go]').onclick = () => { sfx.init(); readRoster(); beginGame(); };
  }
  function readRoster() {
    const rows = R.startPanel.querySelectorAll('.mg-pl');
    if (rows.length) S.roster = [...rows].map((row, i) => ({ name: row.querySelector('input').value.trim() || `Player ${i + 1}`, diff: row.querySelector('select').value, cpu: row.hasAttribute('data-cpu'), auto: row.hasAttribute('data-auto'), pidx: row.dataset.pidx != null ? +row.dataset.pidx : null }));
  }
  // Players (profiles, claude/brief-profiles-stage1.md): with more than one profile on the device, "Who's playing?"
  // picks the players in turn order before the start screen; with one, that profile plays. Each seat that is a
  // profile or a guest hits as that player (the recorder stamps each shot for the seat whose turn it is); each
  // profile's difficulty is remembered per game. The computer player stays as before.
  let picked = false;
  const diffKey = e => `mg.${id}.diff.${e.kind === 'guest' ? 'guest' : e.id}`;
  function useLineup(entries) {
    const L = profiles.startLineup(entries), bot = S.roster.find(r => r.cpu && !r.auto);
    S.roster = L.entries.map((e, i) => { const d = store.get(diffKey(e), lastDiff); return { name: e.name, diff: difficulties.some(x => x.id === d) ? d : lastDiff, pidx: i }; });
    if (bot && S.roster.length < 4) S.roster.push(bot);
    fillCpu();
  }
  function pickPlayers(again = false) {
    whosPlaying({ sub: title, back: again ? 'Back' : 'Mini games', start: 'Next', handicap: maxPlayers > 1, max: maxPlayers }).then(pick => {
      if (!pick) { if (again) { renderStart(); return; } location.href = 'games.html'; return; }
      useLineup(pick.entries); S.handicap = !!pick.handicap; showStart();
    });
  }
  function showStart() {
    if (!picked && profiles.players.length) {
      picked = true;
      if (needWhosPlaying()) { pickPlayers(); return; }
      const e = profiles.current(); useLineup([e.kind === 'guest' ? { kind: 'guest', level: e.level, lefty: e.lefty } : { kind: 'profile', id: e.id }]);
    }
    S.phase = 'setup'; S.challenges = pickChallenges(); renderStart();
    R.endScr.hidden = true; R.startScr.hidden = false; R.play.hidden = true; R.result.hidden = true; R.play.style.visibility = '';
    picRec = null; renderPics();
  }
  function beginGame() {
    const people = S.roster.filter(r => !r.cpu && !r.remote), bot = S.roster.find(r => r.cpu);
    if (!ON) store.set('players', maxPlayers < 4 ? [...people.map(r => r.name), ...names.slice(people.length)] : people.map(r => r.name));
    store.set(`mg.${id}.diffs`, people.map(r => r.diff)); if (people[0]) store.set(`mg.${id}.diff`, people[0].diff);
    if (profiles.lineup) for (const r of people) if (r.pidx != null) store.set(diffKey(profiles.lineup.entries[r.pidx]), r.diff);
    if (bot) store.set(`mg.${id}.cpuDiff`, bot.diff);
    S.players = S.roster.map(r => ({ name: r.name, difficulty: findDiff(r.diff), score: 0, shots: 0, streak: 0, stats: {}, done: [false, false, false], shotPts: 0, finished: false, cpu: !!r.cpu, pidx: r.pidx ?? null,
      remote: !!r.remote, account: r.account || null, color: r.color || null }));
    S.cur = 0; S.turnNo = 0; showScore(0);
    R0 = { rid: ON ? `${id}.${ON.roomId}` : `${id}.${Date.now().toString(36)}`, t0: Date.now(), times: [], shots: 0, live: false, feel: null, closed: false };
    R.startScr.hidden = true; R.endScr.hidden = true; R.play.hidden = false; R.result.hidden = true;
    emit('start', { players: S.players, options: { ...S.opts } });
    if (MANUAL) return; // the game calls turnTo()
    if (RUN) emit('runStart', { player: player(), index: 0 });
    beginTurn(S.players.length > 1);
  }

  /* ---------- end screen ---------- */
  function finish() {
    setTimeout(renderPics, 0);
    S.phase = 'over'; R.play.hidden = true; refreshAim();
    const ranked = S.players.map((p, i) => ({ ...p, i, stars: p.done.filter(Boolean).length })).sort(rankBy || ((a, b) => b.score - a.score));
    // bests are kept per difficulty; each player can set one on their own level (not the computer)
    ranked.forEach(p => {
      if (p.cpu || p.remote) { p.newBest = false; return; }
      const key = bestKey(p.difficulty.id), best = store.get(key, null);
      p.newBest = !best || p.score > best.score;
      p.prevBest = best;
      if (p.newBest || (best && p.stars > (best.stars || 0))) store.set(key, { score: Math.max(p.score, best ? best.score : 0), stars: Math.max(p.stars, best ? best.stars || 0 : 0), name: p.name });
    });
    const top = ranked[0], solo = S.players.length === 1;
    const rec = R0 && !R0.closed ? roundRecord(true) : null; if (R0) R0.closed = true;
    const rated = !!rec; // the feel rating rides on the round record (live rounds; simulated ones with ?recsim=1)
    const youLost = !solo && top.cpu && S.players.filter(p => !p.cpu).length === 1;
    sfx.fanfare();
    R.endPanel.innerHTML = `
      <div class="mg-sTitle"><span class="lbl">${esc(title)}${solo ? ' · ' + esc(top.difficulty.label) : ''}</span><h1>${endTitle && endTitle(ranked) ? esc(endTitle(ranked)) : solo ? (RUN ? 'Run over' : 'Round complete') : youLost ? `${esc(top.name)} wins this time` : `${esc(top.name)} wins`}</h1>
      ${solo ? (top.newBest ? '<div class="mg-newBest">NEW BEST!</div>' : top.prevBest ? `<p>Best: <b class="num">${fmt(top.prevBest.score)}</b></p>` : '') : ''}</div>
      <ol class="mg-standings">${ranked.map((p, r) => `<li class="${r === 0 ? 'win' : ''}"><span class="pos">${r + 1}</span><span class="nm">${esc(p.name)}<small>${esc(p.difficulty.label)}${summary ? ' · ' + esc(summary(p)) : ''}</small></span><span class="st">${!solo && p.newBest ? '<em class="nb">NEW BEST</em>' : ''}${'<i class="on">★</i>'.repeat(p.stars)}${'<i>★</i>'.repeat(3 - p.stars)}</span><b class="num">${fmt(p.score)}</b></li>`).join('')}</ol>
      <ul class="mg-chal done">${S.challenges.map((c, i) => `<li class="${S.players.some(p => p.done[i]) ? 'got' : ''}"><i>★</i>${esc(c.text)}${!solo ? ` <small>${S.players.filter(p => p.done[i]).map(p => esc(p.name)).join(', ')}</small>` : ''}</li>`).join('')}</ul>
      ${rated ? `<div class="mg-feel" role="group" aria-label="How did that feel?"><span>How did that feel?</span>${FEEL.map(([k, t]) => `<button type="button" data-feel="${k}">${t}</button>`).join('')}</div>` : ''}
      ${ON ? '<div class="mg-sBtns"><a class="mg-ghost" href="games.html">Mini games</a><a class="mg-go" href="online.html">Back to Online</a></div>'
    : '<div class="mg-sBtns"><a class="mg-ghost" href="games.html">Mini games</a><button class="mg-ghost" data-setup>Change setup</button><button class="mg-go" data-again>Play again</button></div>'}`;
    if (!ON) {
      R.endPanel.querySelector('[data-again]').onclick = () => { S.challenges = pickChallenges(); beginGame(); };
      R.endPanel.querySelector('[data-setup]').onclick = showStart;
    }
    R.endPanel.querySelectorAll('[data-feel]').forEach(b => b.onclick = () => {
      R.endPanel.querySelectorAll('[data-feel]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      if (rec) recorder.round({ ...rec, feel: b.dataset.feel });
      sfx.tick();
    });
    R.endScr.hidden = false;
    if (ON) { document.documentElement.classList.remove('mg-away'); ON.ui.draw(); if (!S.replay && ON.onEnd) ON.onEnd(); }
    emit('end', { ranked });
  }

  /* ---------- online (stage 3, part B): friends' seats, played from the room ---------- */
  // kit.online({ link, me, roomId, seats: [{ account, name, diff, color }], options, seed, loaded: [events],
  //   play(data, player), skip({ penalty }, player), status(player) → the column's line, onEnd(), rejoin() })
  // Every device runs the same game: this device's own seat plays as usual and the game shares each shot (kit.share)
  // with the outcome it decided; a friend's seat waits ('remote') for their shot from the room, which the game plays
  // through `play` (the same code, so the same result). The room's log is played again from the start on a load
  // (S.replay: no sounds, banners or waits; kit.later runs at once), so a reload lands on the same turn.
  // Turn order and the rules for skips, drops and returns: src/online/game-room.js.
  let ON = null;
  function pump() {
    if (!ON || S.phase === 'setup' || S.phase === 'over') return;
    const p = player(); if (!p) return;
    const r = ON.log.next({ turn: S.turnNo, up: p.account, ready: S.phase === 'remote' || S.phase === 'aim' });
    if (ON.log.conflict) { location.reload(); return; }
    if (!r) return;
    if (r.act === 'shot') { tool.setEnabled(false); ON.play(r.e.data || {}, p); }
    else { S.phase = 'between'; tool.setEnabled(false); refreshAim(); ON.skip({ penalty: r.penalty }, p); }
  }
  function online(cfg) {
    const { me, seats, options: o = {}, seed = 1, loaded = [] } = cfg;
    ON = { ...cfg, log: createTurnLog({ me }) };
    boardOn = false; picked = true;
    // this device hits as the account holder; friends' seats carry no player of ours
    const hid = profiles.holderId ? profiles.holderId() : null;
    if (hid && profiles.get(hid)) profiles.startLineup([{ kind: 'profile', id: hid }]);
    const okDiff = d => difficulties.some(x => x.id === d);
    const def = (difficulties[1] || difficulties[0]).id;
    S.roster = seats.map(s => ({ name: s.name, diff: okDiff(s.diff) ? s.diff : def, remote: s.account !== me, account: s.account, color: s.color, pidx: s.account === me && hid && profiles.lineup ? 0 : null }));
    S.opts = { ...S.opts, ...o };
    S.challenges = pickChallenges(seeded(seed));
    ON.ui = createGameRoomUI({
      link: cfg.link, me, players: () => S.players, current: () => S.cur, phase: () => S.phase, turnAt: () => S.turnAt,
      isGone: acc => ON.log.isGone(acc, S.turnNo + 1), status: p => (cfg.status ? cfg.status(p) : `${fmt(p.score)}`),
      onReact: r => cfg.link.post('react', { r }),
      onSkip: acc => cfg.link.post('skip', { account: acc, turn: S.turnNo }),
      onDrop: acc => cfg.link.post('drop', { account: acc }),
      onRejoin: () => (cfg.rejoin ? cfg.rejoin(ON.log.backFor(S.turnNo)) : null),
      top: () => { const c = hud.querySelector('.mg-card'); return c ? c.getBoundingClientRect().bottom + 6 : 80; },
    });
    // play the log so far, then carry on live
    S.replay = true;
    for (const e of loaded) ON.log.push(e, { loaded: true });
    R.startScr.hidden = true;
    try { beginGame(); } finally { S.replay = false; }
    if (S.phase !== 'over') { renderHud(); refreshAim(); renderPics(); }
    ON.ui.draw();
    setTimeout(pump, 0);
    return {
      event(e) { if (!e) return; if (['shot', 'skip', 'drop', 'leave', 'back'].includes(e.kind)) { ON.log.push(e); setTimeout(pump, 0); } ON.ui.draw(); },
      change() { ON.ui.draw(); },
    };
  }
  // this device's own shot, shared with the room (the game's data: the ball and what it decided); nothing offline
  function share(data) {
    if (!ON || S.replay) return;
    const p = player(); if (!p || p.remote) return;
    ON.log.played(S.turnNo);
    ON.link.post('shot', { ...data, turn: S.turnNo });
  }
  const later = (f, ms) => (S.replay ? f() : setTimeout(f, ms));

  return {
    on(ev, f) { (handlers[ev] = handlers[ev] || []).push(f); return this; },
    live, record, showStart, online, share, later, award, stat, statMax, splash, soClose, toast, endShot, next, showResult, setClub, suggest, mapSpot, drawSpot, finishRun, turnTo,
    aimLine, refreshAim, aimAt, get aimYaw() { return yaw; }, set aimYaw(v) { yaw = clampYaw(v); refreshAim(); },
    finishGame: () => finish(),
    setShotLabel(t) { S.shotLabel = t; if (RUN || MANUAL) R.shot.textContent = t; },
    setPrompt(html) { R.prompt.innerHTML = html; },
    get phase() { return S.phase; }, set phase(v) { S.phase = v; tool.setEnabled(v === 'aim'); refreshAim(); if (v === 'aim') { flushLive(); R.result.hidden = true; R.play.style.visibility = ''; } renderPics(); },
    get current() { return S.cur; }, get replaying() { return S.replay; }, get isOnline() { return !!ON; }, get turnNo() { return S.turnNo; },
    get player() { return player(); }, get players() { return S.players; },
    get multiplier() { return mult(); }, get difficulty() { return diffObj(); },
    get club() { return tool.club; }, get spot() { return tool.settings.target; }, tool, sfx, els: R,
  };
}
