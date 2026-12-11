// The zombies game's rules, pure (no DOM, no Three.js), tested in tests/zombies.test.mjs.
// The brief is the project's claude/brief-zombies-game.md. The map is data (park-map.js); a run is:
//
//   const run = createRun(PARK, { tune, rng, blastScale });
//   each frame: for (const e of run.step(dt)) ...        // spawn, split, arrive, pull, climb, breach, round, clear
//   a ball lands: run.blast({ x, z }, radiusM, from)     // kills, points (long kills pay more)
//   at a window: run.repair(winId)                       // one board back, 10 points
//   stage 2: run.offer(itemId) / run.buy(itemId)         // machines, perks, doors, the box, the High striker
//            run.select(slot) / run.useBall()            // the standard ball (−1) or a special slot (0, 1)
//            run.addZone(kind, ...) / run.freeze(...)    // fire, mines, the lure, the black hole, sentries
//
// Zombies walk in packs from the far end of a field toward its window, split about 100 yd out (half on
// to that window, the rest round the corners to the neighbouring walls' windows), only ever to windows of
// rooms that are open, and pull a board every 10 s once there. The first breached window ends the run.

import { YD, facing, windowOf, fieldOf, fieldFrame, toField, fromField, halfWidth, station, contraptionAt, shopList, byId } from './park-map.js';
import { BALLS, PERKS, MAX_PERKS, UPGRADE, sleeveOf, eff, boxPick } from './balls.js';

// Defaults Rhys can tune by feel (the page's hidden tuning panel). Marked (default) in the brief.
// The tuning version (play data, claude/brief-play-data.md): bump it whenever a tuning number in this game changes, so
// a review never mixes results from before and after.
export const TUNE_V = 1;
export const TUNE = {
  walkYdS: 1.25,        // walking pace, yd/s
  packMin: 3, packMax: 6, packYd: 15, // pack size and how bunched (yd across)
  splitYd: 100,         // where a pack splits
  boardSecs: 10,        // a zombie at a window pulls a board this often
  climbSecs: 2.5,       // the last board gone: this long to climb through
  breather: 60, firstWait: 12, // seconds between rounds; before round 1
  round1: 6, roundStep: 3,     // zombies in round 1, and more each round
  packGap: 10, maxAlive: 24,   // seconds between packs; most alive at once
  repairSecs: 1.2,      // a board goes back up
  trigYd: 6,            // a window's contraption fires when a ball lands this close to its target far out (scaled like the blast)
  killYd: 80,           // and clears its field this far out from the window
  rearmCost: 500, rearmSecs: 3, // re-arming a contraption at its window
  // blast size by ball speed. Rhys (10 December 2026, after his first game): a pitch's small blast made the hardest
  // shot the least forgiving, so the standard ball blasts the same at any speed (both ends 10; the tuning panel can
  // still make it grow)
  blastMinYd: 10, blastMaxYd: 10, blastMinMph: 60, blastMaxMph: 150,
  startPoints: 500,
  boxMoves: 4,          // pulls before the claw machine moves to another of its spots
  // stage 3, the special zombies (Rhys's picks; first rounds and numbers are defaults)
  bloaterFrom: 3, sprinterFrom: 5, bruteFrom: 7, generalFrom: 9,
  burstYd: 5, bloaterBoards: 3,             // a Bloater takes its neighbours, or three boards at a window
  dashYd: 40, dashMul: 8, restMin: 6, restMax: 8, // a Sprinter dashes about 40 yd, then stands 6–8 s
  bruteHp: 3, bruteBoards: 2,               // three blasts, or one landing within 2 yd; two boards a pull
  generalYd: 180, generalPack: 3, falterSecs: 4, generalLift: 3.2, // on a ride platform; bigger packs; they falter when he falls
  rideYd: 8, rideCost: 500,                 // a ball within 8 yd of a ride runs it once; re-armed at the ride controls
  fov: 50, loftFov: 22, highlight: 1,
};

export const POINTS = { near: 60, mid: 90, far: 130, midYd: 75, farYd: 150, direct: 40, directYd: 2, board: 10, round: 100 };
// the special zombies pay their own (plus the landing bonus); walkers pay by distance
export const SPECIAL_POINTS = { bloater: 100, sprinter: 150, brute: 250, general: 400 };
export const SPECIAL_NAMES = { bloater: 'Bloater', sprinter: 'Sprinter', brute: 'Brute', general: 'General' };
// which special zombies come in a round, used sparingly: Bloaters from round 3 (one more every three rounds),
// Sprinters from 5 (one more every four), a Brute every other round from 7, a General every third from 9
export function specialsFor(r, t = TUNE) {
  const out = [], n = (from, every) => (r >= from ? 1 + Math.floor((r - from) / every) : 0);
  for (let i = 0; i < n(t.bloaterFrom, 3); i++) out.push('bloater');
  for (let i = 0; i < n(t.sprinterFrom, 4); i++) out.push('sprinter');
  if (r >= t.bruteFrom && (r - t.bruteFrom) % 2 === 0) out.push('brute');
  if (r >= t.generalFrom && (r - t.generalFrom) % 3 === 0) out.push('general');
  return out;
}

export const DIFFICULTIES = [
  { id: 'easy', label: 'Easy', blast: 1.4, note: 'Big blasts: 14 yd round where it lands.' },
  { id: 'normal', label: 'Normal', blast: 1, note: 'Every shot blasts 10 yd round where it lands.' },
  { id: 'hard', label: 'Hard', blast: 0.75, note: 'Smaller blasts, 7.5 yd: land it close.' },
  { id: 'nightmare', label: 'Nightmare', blast: 0.55, note: '5.5 yd blasts: every shot has to be a dart.' },
];

export const CHALLENGES = [
  { id: 'r5', text: 'Reach round 5', key: 'round', goal: 5 },
  { id: 'r8', text: 'Reach round 8', key: 'round', goal: 8, only: ['easy', 'normal'] },
  { id: 'long', text: 'A kill from beyond 150 yd', key: 'longKills', goal: 1 },
  { id: 'long5', text: 'Five kills beyond 150 yd', key: 'longKills', goal: 5 },
  { id: 'multi', text: 'Four in one blast', key: 'bestBlast', goal: 4 },
  { id: 'direct3', text: 'Land 3 within 2 yd of a zombie', key: 'directs', goal: 3 },
  { id: 'clean', text: 'Clear a round without losing a board', key: 'cleanRounds', goal: 1 },
  { id: 'kills40', text: 'Take down 40 zombies', key: 'kills', goal: 40 },
];

// blast radius in yards for a ball speed (10 yd at any speed by default; see blastMinYd)
export function blastYd(mph, t = TUNE, scale = 1) {
  const u = Math.min(1, Math.max(0, (mph - t.blastMinMph) / (t.blastMaxMph - t.blastMinMph)));
  return (t.blastMinYd + (t.blastMaxYd - t.blastMinYd) * u) * scale;
}
// points for a kill: by how far it was from your ball, plus a bonus for landing right on it
export function killPoints(distYd, nearYd, kind = null) {
  const P = POINTS, base = SPECIAL_POINTS[kind] || (distYd >= P.farYd ? P.far : distYd >= P.midYd ? P.mid : P.near);
  return base + (nearYd <= P.directYd ? P.direct : 0);
}
export const roundSize = (r, t = TUNE) => t.round1 + t.roundStep * (r - 1);

// ground windows on the walls either side of a window, with which side of its field they're on (+1 right)
export function neighbours(map, winId) {
  const w = windowOf(map, winId), [fx, fz] = facing(w.heading), side = [-fz, fx];
  return map.windows.filter(o => !o.upper && o.id !== winId && Math.abs(((o.heading - w.heading + 540) % 360) - 180) === 90)
    .map(o => { const [ox, oz] = facing(o.heading); return { id: o.id, side: Math.sign(ox * side[0] + oz * side[1]) }; });
}
// the corner a zombie rounds between two walls, a little out from the building
export function cornerPoint(map, a, b, out = 6) {
  const A = windowOf(map, a), B = windowOf(map, b), fa = facing(A.heading), fb = facing(B.heading);
  const ca = A.at[0] * fa[0] + A.at[1] * fa[1], cb = B.at[0] * fb[0] + B.at[1] * fb[1];
  const det = fa[0] * fb[1] - fa[1] * fb[0];
  const x = (ca * fb[1] - cb * fa[1]) / det, z = (fa[0] * cb - fb[0] * ca) / det;
  return [x + (fa[0] + fb[0]) * out, z + (fa[1] + fb[1]) * out];
}
// where zombies stand at a window: three at the boards, the rest waiting behind
export function slotPoint(map, winId, i) {
  const w = windowOf(map, winId), [fx, fz] = facing(w.heading), side = [-fz, fx];
  const row = i < 3 ? 0 : 1 + Math.floor((i - 3) / 4), k = i < 3 ? i - 1 : ((i - 3) % 4) - 1.5;
  const out = row === 0 ? 0.55 : 1.3 + row * 0.9, lat = k * (row === 0 ? 1.5 : 1.2);
  return [w.at[0] + fx * out + side[0] * lat, w.at[1] + fz * out + side[1] * lat];
}

export function createRun(map, { tune = TUNE, rng = Math.random, blastScale = 1 } = {}) {
  // the run reads the tuning object itself, so the page's hidden panel changes the live run (missing keys filled in)
  const T = tune === TUNE ? { ...TUNE } : tune;
  for (const k of Object.keys(TUNE)) if (T[k] === undefined) T[k] = TUNE[k];
  const frames = Object.fromEntries(map.fields.map(f => [f.id, fieldFrame(map, f)]));
  const R = {
    map, tune: T, blastScale, t: 0, round: 0, phase: 'wait', timer: T.firstWait, queue: 0, packT: 0, nextField: 0,
    zombies: [], points: T.startPoints, earned: 0, open: new Set(map.rooms.filter(r => r.start).map(r => r.id)), openedRound: {},
    windows: Object.fromEntries(map.windows.map(w => [w.id, { id: w.id, boards: w.boards, max: w.boards, climb: -1, lost: 0, armed: !!w.contraption, trap: w.contraption ? { ...w.contraption, xz: contraptionAt(map, w.id) } : null }])),
    stats: { kills: 0, longKills: 0, directs: 0, bestBlast: 0, cleanRounds: 0, round: 0 },
      over: false, breached: null,
    // stage 2: the economy. Two special slots (null or { ball, left, up }), the one in hand (−1 = standard)
    slots: [null, null], hand: -1, perks: new Set(), doors: new Set(),
    box: { at: map.boxStart || null, pulls: 0, offer: null }, zones: [],
    // stage 3: rides as traps (armed until a ball lands on one), the specials still to come this round
    rides: Object.fromEntries((map.rides || []).map(rd => [rd.id, { ...rd, armed: true, xz: fromField(fieldFrame(map, fieldOf(map, rd.field)), rd.at[0], rd.at[1]) }])), specials: [],
  };
  for (const r of R.open) R.openedRound[r] = 0;
  let nextId = 1, nextPack = 1, ev = [], pend = [], inStep = false;
  // events from a step are returned by it; ones raised between steps (buying, a repair) come out of the next
  const emit = (type, o = {}) => (inStep ? ev : pend).push({ type, ...o });
  const speed = () => T.walkYdS * YD;

  // a window is a target when its room is open and it can be breached
  const winLive = id => { const w = windowOf(map, id); return w && !w.upper && R.open.has(w.room); };
  // a field sends zombies from the round after its room opened
  const fieldLive = f => { const w = windowOf(map, f.window); return R.open.has(w.room) && (R.openedRound[w.room] ?? Infinity) < R.round; };
  const liveFields = () => map.fields.filter(f => !windowOf(map, f.window).upper && fieldLive(f));
  const alive = () => R.zombies.filter(z => z.state !== 'dead');

  function approach(winId) { // a point a few metres out from the window, where slots are handed out
    const w = windowOf(map, winId), [fx, fz] = facing(w.heading); return [w.at[0] + fx * 4.5, w.at[1] + fz * 4.5];
  }
  function spawnPack(f) {
    const fr = frames[f.id], cap = Math.max(T.packMin, Math.min(T.packMax, R.packCap || T.packMax)), n = Math.min(R.queue, T.packMin + Math.floor(rng() * (cap - T.packMin + 1)));
    const d0 = f.length - 3 - rng() * 6, l0 = (rng() - 0.5) * 0.9 * halfWidth(f, d0), pack = nextPack++, pts = [];
    for (let i = 0; i < n; i++) {
      let p = null;
      for (let k = 0; k < 30 && !p; k++) {
        const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * T.packYd / 2, c = [d0 + Math.cos(a) * r, l0 + Math.sin(a) * r];
        if (pts.every(q => Math.hypot(q[0] - c[0], q[1] - c[1]) > 1.8)) p = c;
      }
      pts.push(p || [d0 + i * 2, l0]);
    }
    // a General on this field: his packs come bigger and together (no splitting, one pace)
    const gen = R.zombies.find(z => z.kind === 'general' && z.state !== 'dead' && z.field === f.id);
    if (gen) for (let i = 0; i < T.generalPack; i++) { const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * T.packYd / 2; pts.push([d0 + Math.cos(a) * r, l0 + Math.sin(a) * r]); }
    const made = [];
    for (const [d, l] of pts) {
      const [x, z] = fromField(fr, d, l);
      const zb = { id: nextId++, pack, field: f.id, x, z, state: 'walk', kind: 'walker', target: f.window, path: [approach(f.window)], split: false, slot: -1, pullT: 0, speed: speed() * (0.94 + rng() * 0.12), wob: rng() };
      made.push(zb);
    }
    // one special in a pack at most, the first packs of the round first
    const sp = R.specials.length ? R.specials.shift() : null;
    if (sp && made.length) makeSpecial(made[made.length - 1], sp);
    if (gen) { const slow = Math.min(...made.map(z => z.speed)); for (const z of made) { if (z.kind === 'walker') z.speed = slow; z.noSplit = true; z.general = gen.id; } }
    for (const zb of made) { R.zombies.push(zb); emit('spawn', { z: zb }); }
    R.queue -= n;
  }
  function makeSpecial(z, kind) {
    z.kind = kind; z.noSplit = kind !== 'bloater';
    if (kind === 'sprinter') { z.dash = T.dashYd * YD; z.rest = 0; }
    if (kind === 'brute') { z.hp = T.bruteHp; z.speed *= 0.85; }
    if (kind === 'bloater') z.speed *= 0.8;
  }
  // the General: on a ride platform about 180 yd out on a long field, standing; while he lives his field's packs
  // are bigger and come together; when he falls they falter
  function spawnGeneral() {
    const long = liveFields().filter(f => f.length >= 200);
    const f = long[Math.floor(rng() * long.length)] || liveFields()[0]; if (!f) return null;
    const ride = (map.rides || []).find(rd => rd.field === f.id && rd.platform);
    const [x, z] = ride ? fromField(frames[f.id], ride.platform[0], ride.platform[1]) : fromField(frames[f.id], T.generalYd, (rng() - 0.5) * 16);
    const g = { id: nextId++, pack: nextPack++, field: f.id, x, z, state: 'stand', kind: 'general', target: f.window, path: [], split: true, noSplit: true, slot: -1, pullT: 0, speed: 0, wob: rng(), lift: T.generalLift, head: 1.8 + T.generalLift, heading: windowOf(map, f.window).heading + 180 };
    R.zombies.push(g); emit('spawn', { z: g }); emit('general', { z: g, field: f.id });
    return g;
  }
  function splitPack(pack, f) {
    const fr = frames[f.id], all = R.zombies.filter(z => z.pack === pack && z.state === 'walk' && !z.split);
    for (const z of all) if (z.noSplit) z.split = true; // Sprinters, Brutes and the General's packs go to their own window
    const members = all.filter(z => !z.noSplit);
    const near = neighbours(map, f.window).filter(n => winLive(n.id));
    const sorted = members.map(z => ({ z, l: toField(fr, z.x, z.z).l })).sort((a, b) => a.l - b.l);
    const stay = Math.ceil(sorted.length / 2), off = sorted.length - stay;
    // the ones furthest out to each side go round the corner on that side
    sorted.forEach((o, i) => {
      o.z.split = true;
      if (!near.length) return;
      const leftN = near.find(n => n.side < 0), rightN = near.find(n => n.side > 0);
      let go = null;
      const nLeft = leftN && rightN ? Math.floor(off / 2) : leftN ? off : 0, nRight = off - nLeft;
      if (i < nLeft) go = leftN; else if (i >= sorted.length - nRight) go = rightN || leftN;
      if (!go) return;
      o.z.target = go.id; o.z.path = [cornerPoint(map, f.window, go.id), approach(go.id)];
    });
    emit('split', { pack, field: f.id });
  }
  function takeSlot(z) {
    const used = new Set(R.zombies.filter(o => o !== z && o.state !== 'dead' && o.target === z.target && o.slot >= 0).map(o => o.slot));
    let s = 0; while (used.has(s)) s++;
    z.slot = s; z.path = [slotPoint(map, z.target, s)];
  }
  function moveUp(winId) { // a board-puller fell: the nearest waiting zombie steps up
    const at = R.zombies.filter(o => o.state !== 'dead' && o.target === winId && o.slot >= 0);
    const used = new Set(at.map(o => o.slot));
    for (let s = 0; s < 3; s++) {
      if (used.has(s)) continue;
      const back = at.filter(o => o.slot >= 3).sort((a, b) => a.slot - b.slot)[0];
      if (!back) return;
      used.delete(back.slot); back.slot = s; used.add(s); back.state = 'walk'; back.path = [slotPoint(map, winId, s)];
    }
  }

  function startRound() {
    R.round++; R.stats.round = R.round; R.phase = 'round'; R.queue = roundSize(R.round, T); R.packT = 0;
    R.specials = specialsFor(R.round, T);
    if (R.specials.includes('general')) { R.specials = R.specials.filter(k => k !== 'general'); spawnGeneral(); }
    R.packCap = Math.ceil(R.queue / Math.max(1, liveFields().length)); // a round is shared across the live fields
    R.clean = true; for (const w of Object.values(R.windows)) w.lostThisRound = 0;
    emit('round', { round: R.round, total: R.queue });
  }

  function step(dt) {
    ev = pend; pend = [];
    if (R.over) return ev;
    inStep = true; try { stepIn(dt); } finally { inStep = false; }
    return ev;
  }
  function stepIn(dt) {
    R.t += dt;
    if (R.phase === 'wait' || R.phase === 'breather') {
      R.timer -= dt;
      if (R.timer <= 0) startRound();
    } else if (R.phase === 'round') {
      R.packT -= dt;
      const fs = liveFields();
      if (R.queue > 0 && R.packT <= 0 && fs.length) {
        const nA = alive().length, f = fs[R.nextField % fs.length];
        if (nA + Math.min(R.queue, T.packMin) <= T.maxAlive) { spawnPack(f); R.nextField++; R.packT = T.packGap; }
      }
    }
    for (const z of R.zombies) { if (z.frozen > 0) z.frozen = Math.max(0, z.frozen - dt); if (z.falter > 0) z.falter = Math.max(0, z.falter - dt); if (z.fireCd > 0) z.fireCd -= dt; }
    stepZones(dt);
    // walking, splitting, arriving (a frozen zombie stands; one in a black hole is dragged; one lured walks to the lure)
    for (const z of R.zombies) {
      if (z.state !== 'walk' || z.frozen > 0 || z.falter > 0) continue;
      if (z.held) continue;
      // a Sprinter: dashes about 40 yd, then stands 6–8 s to get its breath (a standing target)
      let mul = 1;
      if (z.kind === 'sprinter') {
        if (z.rest > 0) { z.rest -= dt; if (z.rest <= 0) { z.dash = T.dashYd * YD; emit('dash', { z }); } continue; }
        mul = T.dashMul; z.dash -= z.speed * mul * dt;
        if (z.dash <= 0) { z.rest = T.restMin + rng() * (T.restMax - T.restMin); emit('rest', { z }); }
      }
      const f = fieldOf(map, z.field);
      if (!z.split && toField(frames[f.id], z.x, z.z).d <= T.splitYd) splitPack(z.pack, f);
      const goal = z.lured ? [z.lured.x, z.lured.z] : z.path[0], dx = goal[0] - z.x, dz = goal[1] - z.z, d = Math.hypot(dx, dz), s = z.speed * dt * (z.lured ? 2.2 : mul);
      if (z.lured) { if (d > 1.2) { z.x += dx / d * s; z.z += dz / d * s; z.heading = Math.atan2(dx, -dz) * 180 / Math.PI; } continue; }
      if (d <= Math.max(0.05, s)) {
        z.x = goal[0]; z.z = goal[1];
        if (z.path.length > 1) z.path.shift();
        else if (z.slot < 0) takeSlot(z);
        else {
          z.state = 'window'; z.pullT = T.boardSecs * (0.8 + rng() * 0.4); z.heading = windowOf(map, z.target).heading + 180; emit('arrive', { z, win: z.target });
          if (z.kind === 'bloater') { // it bursts on the boards: three gone, no points
            const W = R.windows[z.target], lost = Math.min(W.boards, T.bloaterBoards); W.boards -= lost; W.lost += lost; if (lost) R.clean = false;
            z.state = 'dead'; z.diedAt = R.t; z.burst = true; emit('bloaterWindow', { z, win: z.target, boards: W.boards, lost }); moveUp(z.target);
          }
        }
      } else { z.x += dx / d * s; z.z += dz / d * s; z.heading = Math.atan2(dx, -dz) * 180 / Math.PI; }
      if (z.slot < 0 && z.path.length === 1) { // close to the window: take a place
        const a = approach(z.target); if (Math.hypot(a[0] - z.x, a[1] - z.z) < 0.6) takeSlot(z);
      }
    }
    // at the windows: pull boards, climb through
    for (const w of Object.values(R.windows)) {
      if (!winLive(w.id)) continue;
      const front = R.zombies.filter(z => z.state === 'window' && z.target === w.id && z.slot < 3);
      const moving = front.filter(z => !(z.frozen > 0));
      for (const z of moving) {
        z.pullT -= dt;
        if (z.pullT <= 0 && w.boards > 0) {
          const k = z.kind === 'brute' ? Math.min(w.boards, T.bruteBoards) : 1;
          w.boards -= k; w.lost += k; R.clean = false; z.pullT = T.boardSecs;
          emit('pull', { win: w.id, boards: w.boards, z });
        }
      }
      if (w.boards === 0 && front.length) {
        if (w.climb < 0) { w.climb = 0; emit('climb', { win: w.id, z: front[0] }); }
        else if (moving.length) w.climb += dt;
        if (w.climb >= T.climbSecs) {
          if (R.perks.has('wind')) { secondWind(w); emit('secondWind', { win: w.id, lost: [...R.lostPerks] }); }
          else { R.over = true; R.breached = w.id; R.phase = 'over'; emit('breach', { win: w.id, z: front[0] }); return; }
        }
      } else if (w.climb >= 0) { w.climb = -1; emit('climbStop', { win: w.id }); }
    }
    // the round is over when everyone in it is down
    if (R.phase === 'round' && R.queue === 0 && !alive().length) {
      R.points += POINTS.round; R.earned += POINTS.round;
      if (R.clean) R.stats.cleanRounds++;
      R.phase = 'breather'; R.timer = T.breather;
      emit('clear', { round: R.round, bonus: POINTS.round, clean: R.clean });
    }
    // the dead are cleared from the list a while after they fall (the page animates them)
    R.zombies = R.zombies.filter(z => z.state !== 'dead' || R.t - z.diedAt < 1);
    return;
  }
  // Second wind: the window is rebuilt, the climber knocked back; you lose your other perks (and this one)
  function secondWind(w) {
    R.lostPerks = [...R.perks].filter(p => p !== 'wind');
    R.perks.clear(); setThick(false);
    w.boards = w.max; w.climb = -1;
    for (const z of R.zombies) if (z.state === 'window' && z.target === w.id) { z.state = 'walk'; z.slot = -1; z.path = [approach(w.id)]; const [fx, fz] = facing(windowOf(map, w.id).heading); z.x += fx * 3; z.z += fz * 3; }
  }

  /* ---------- lasting effects: fire, mines, the lure, the black hole, sentries ---------- */
  // each zone: { id, kind, x, z, r (m), t (s left), from: { x, z } (your ball when you hit it), ... }
  let nextZone = 1;
  function addZone(kind, o) { const zn = { id: nextZone++, kind, ...o }; R.zones.push(zn); emit('zone', { zone: zn }); return zn; }
  function stepZones(dt) {
    for (const zn of R.zones) {
      zn.t -= dt; zn.age = (zn.age || 0) + dt;
      if (zn.kind === 'fire') { // anything walking through it dies
        const hit = R.zombies.filter(z => z.state !== 'dead' && !(z.fireCd > 0) && Math.hypot(z.x - zn.x, z.z - zn.z) <= zn.r);
        for (const z of hit) z.fireCd = 1; // a Brute burns a hit a second
        if (hit.length) emitKills(killList(hit, zn.from, null, 'fire'), 'fire', zn);
      } else if (zn.kind === 'mine') { // waits for a zombie, then goes off
        const near = R.zombies.some(z => z.state !== 'dead' && Math.hypot(z.x - zn.x, z.z - zn.z) <= zn.trig);
        if (near) { zn.t = 0; const res = blastCore({ x: zn.x, z: zn.z }, zn.r, zn.from, 'mine'); emit('mine', { zone: zn, ...res }); }
        else zn.t = Infinity;
      } else if (zn.kind === 'lure') { // the walkers in its field go to it, then it explodes
        for (const z of R.zombies) if (z.state === 'walk' && z.field === zn.field && !z.lured) z.lured = zn;
        if (zn.t <= 0) { for (const z of R.zombies) if (z.lured === zn) z.lured = null; const res = blastCore({ x: zn.x, z: zn.z }, zn.r, zn.from, 'lure'); emit('lure', { zone: zn, ...res }); }
      } else if (zn.kind === 'hole') { // pulls the walkers in reach to its middle and holds them
        for (const z of R.zombies) {
          if (z.state !== 'walk') continue;
          const dx = zn.x - z.x, dz = zn.z - z.z, d = Math.hypot(dx, dz);
          if (d > zn.r) { if (z.held === zn) z.held = null; continue; }
          z.held = zn; const keep = 0.6 + (z.id % 5) * 0.35;
          if (d > keep) { const s = Math.min(d - keep, (2.5 + 6 * (1 - d / zn.r)) * dt); z.x += dx / d * s; z.z += dz / d * s; }
        }
        if (zn.t <= 0) for (const z of R.zombies) if (z.held === zn) z.held = null;
      } else if (zn.kind === 'sentry') { // a shot every `every` s at the nearest in range
        zn.cool = (zn.cool ?? 0.4) - dt;
        if (zn.cool <= 0) {
          let best = null, bd = zn.range;
          for (const z of R.zombies) { if (z.state === 'dead') continue; const d = Math.hypot(z.x - zn.x, z.z - zn.z); if (d < bd) { bd = d; best = z; } }
          if (best) { zn.cool = zn.every; zn.aim = { x: best.x, z: best.z }; emit('sentryShot', { zone: zn, z: best }); emitKills(killList([best], zn.from, null, 'sentry'), 'sentry', zn); }
          else zn.cool = 0.25;
        }
      }
    }
    const done = R.zones.filter(zn => zn.t <= 0);
    if (done.length) { R.zones = R.zones.filter(zn => zn.t > 0); for (const zn of done) emit('zoneEnd', { zone: zn }); }
  }
  // kills from a list of zombies, paid by their distance from your ball (`from`); `at` for the landing bonus
  // a hit: a Brute loses one of its three (a landing within 2 yd, a contraption or the Nuke kills it outright)
  function hurts(z, { nearYd = Infinity, sure = false } = {}) {
    if (z.kind !== 'brute' || sure || nearYd <= POINTS.directYd) return true;
    z.hp = (z.hp || 1) - 1; z.hitT = R.t;
    if (z.hp > 0) { emit('hurt', { z, hp: z.hp }); return false; }
    return true;
  }
  function killList(list, from, at, cause, sure = false) {
    const kills = [];
    for (const z of list) {
      if (z.state === 'dead') continue;
      const distYd = Math.hypot(z.x - from.x, z.z - from.z) / YD, nearYd = at ? Math.hypot(z.x - at.x, z.z - at.z) / YD : Infinity;
      if (!hurts(z, { nearYd, sure })) continue;
      kills.push({ z, distYd, nearYd, pts: killPoints(distYd, nearYd, z.kind), direct: nearYd <= POINTS.directYd, cause });
    }
    return settle(kills, from);
  }
  function settle(kills, from = null) {
    let pts = 0; const wins = new Set(), bursts = [];
    // a Bloater bursts when it dies and takes its neighbours with it (they can be Bloaters too)
    for (let i = 0; i < kills.length; i++) {
      const z = kills[i].z; z.state = 'dying';
      if (z.kind !== 'bloater' || !from) continue;
      bursts.push({ x: z.x, z: z.z });
      for (const o of R.zombies) {
        if (o.state === 'dead' || o.state === 'dying' || Math.hypot(o.x - z.x, o.z - z.z) > T.burstYd * YD) continue;
        if (!hurts(o, {})) continue;
        o.state = 'dying'; const distYd = Math.hypot(o.x - from.x, o.z - from.z) / YD;
        kills.push({ z: o, distYd, nearYd: Infinity, pts: killPoints(distYd, Infinity, o.kind), direct: false, cause: 'burst' });
      }
    }
    for (const k of kills) {
      const z = k.z; z.state = 'dead'; z.diedAt = R.t; z.lured = null; z.held = null; pts += k.pts;
      if (z.kind === 'general') { // his packs falter for a few seconds
        for (const o of R.zombies) if (o.state !== 'dead' && o.general === z.id) { o.falter = T.falterSecs; o.noSplit = false; }
        emit('generalDown', { z });
      }
      if (z.slot >= 0 && z.slot < 3) wins.add(z.target);
      R.stats.kills++; if (k.distYd >= POINTS.farYd) R.stats.longKills++; if (k.direct) R.stats.directs++;
    }
    for (const w of wins) moveUp(w);
    R.points += pts; R.earned += pts;
    return { kills, pts, bursts };
  }
  function emitKills(res, cause, zone) { if (res.kills.length) emit('kills', { ...res, cause, zone }); }

  // a ball exploded at `at` (world metres) with radius r metres, hit from `from` (the ball's spot).
  // `opts.traps === false` for blasts that aren't the ball landing (bomblets, a mine, the lure): only where
  // the ball itself lands fires a window's contraption (a Skipper's bounces count: the page says so).
  function blast(at, r, from, opts = {}) {
    // the ball landed on a window's contraption target far out: it fires, clearing that window's near field
    const fired = [];
    if (opts.traps !== false) for (const W of Object.values(R.windows)) {
      if (!W.trap || !W.armed || !winLive(W.id)) continue;
      if (Math.hypot(W.trap.xz[0] - at.x, W.trap.xz[1] - at.z) > T.trigYd * R.blastScale * YD) continue;
      W.armed = false; fired.push({ win: W.id, kind: W.trap.kind, name: W.trap.name, kills: 0 });
    }
    // a ride as a trap: the ball within 8 yd of it runs it once, clearing what's near (the coaster train sweeps
    // the field's whole width along its track)
    const rides = [];
    if (opts.traps !== false) for (const Rd of Object.values(R.rides)) {
      if (!Rd.armed || Math.hypot(Rd.xz[0] - at.x, Rd.xz[1] - at.z) > T.rideYd * R.blastScale * YD) continue;
      Rd.armed = false; rides.push({ id: Rd.id, kind: Rd.kind, name: Rd.name, kills: 0 });
    }
    const rideHit = z => {
      for (const f of rides) {
        const Rd = R.rides[f.id];
        if (Rd.band) { if (z.field === Rd.field) { const { d } = toField(frames[Rd.field], z.x, z.z); if (Math.abs(d - Rd.at[0]) <= Rd.band) return f; } }
        else if (Math.hypot(z.x - Rd.xz[0], z.z - Rd.xz[1]) <= Rd.reach * YD) return f;
      }
      return null;
    };
    // a fired contraption clears its window and everything coming at it within killYd: in its own field, or
    // walking round the corner to it from a neighbour's
    const hitBy = z => {
      for (const f of fired) {
        const w = windowOf(map, f.win), d = Math.hypot(z.x - w.at[0], z.z - w.at[1]);
        if ((z.state === 'window' && z.target === f.win) || d < 6) return f;
        if (d <= T.killYd * YD && (z.target === f.win || z.field === w.field)) return f;
      }
      return null;
    };
    const kills = [];
    for (const z of R.zombies) {
      if (z.state === 'dead') continue;
      const near = Math.hypot(z.x - at.x, z.z - at.z), trap = hitBy(z), ride = trap ? null : rideHit(z);
      if (near > r && !trap && !ride) continue;
      const nearYd = near / YD;
      if (!hurts(z, { nearYd, sure: !!(trap || ride || opts.sure) })) continue;
      const distYd = Math.hypot(z.x - from.x, z.z - from.z) / YD, pts = killPoints(distYd, trap || ride ? Infinity : nearYd, z.kind);
      if (trap) trap.kills++; if (ride) ride.kills++;
      kills.push({ z, distYd, nearYd, pts, direct: !trap && !ride && nearYd <= POINTS.directYd, trap: trap ? trap.win : null, ride: ride ? ride.id : null, cause: opts.cause || 'blast' });
    }
    const res = settle(kills, from);
    R.stats.bestBlast = Math.max(R.stats.bestBlast, res.kills.length);
    return { kills: res.kills, pts: res.pts, fired, rides, bursts: res.bursts };
  }
  const blastCore = (at, r, from, cause) => blast(at, r, from, { traps: false, cause });
  // specific zombies killed by a ball's effect (lasers, darts, lightning, fire): paid by distance
  function killZombies(list, from, cause) { const res = killList(list, from, null, cause); R.stats.bestBlast = Math.max(R.stats.bestBlast, res.kills.length); return res; }
  // Freeze: everything inside r metres stands still for `secs`
  function freeze(at, r, secs) {
    const hit = R.zombies.filter(z => z.state !== 'dead' && Math.hypot(z.x - at.x, z.z - at.z) <= r);
    for (const z of hit) z.frozen = Math.max(z.frozen || 0, secs);
    return hit;
  }

  /* ---------- the economy (stage 2) ---------- */
  const shop = shopList(map);
  const itemOf = id => byId(shop, id);
  const has = (ballId) => R.slots.findIndex(s => s && s.ball === ballId);
  const priceOf = it => it.kind === 'machine' ? BALLS[it.ball].price : it.price;
  // what buying an item would do now: { ok, price, verb, why, label }
  function offer(id, opt = null) {
    const it = itemOf(id); if (!it) return { ok: false, why: 'Nothing to buy here' };
    const reach = R.open.has(it.room);
    const pay = (price, verb, label, extra = {}) => ({ ok: reach && R.points >= price && !extra.why, price, verb, label, why: !reach ? 'Its room is shut' : extra.why || (R.points < price ? `You need ${price.toLocaleString()} points` : ''), ...extra });
    if (it.kind === 'machine') {
      const b = BALLS[it.ball], i = has(it.ball);
      if (i >= 0) { // a machine re-stocks its ball for half price
        const S = R.slots[i], full = sleeveOf(it.ball, { sleeves: R.perks.has('sleeves'), up: S.up });
        return pay(Math.round(b.price / 2), 'Restock', `${b.name} ball`, S.left >= full ? { why: 'Your sleeve is full' } : { restock: true });
      }
      return pay(b.price, 'Buy', `${b.name} ball`, { replaces: replaceSlot() });
    }
    if (it.kind === 'perk') {
      const P = PERKS[it.perk];
      if (R.perks.has(it.perk)) return { ok: false, price: it.price, verb: 'Buy', label: P.name, why: 'You have it' };
      if (R.perks.size >= MAX_PERKS) return { ok: false, price: it.price, verb: 'Buy', label: P.name, why: `You can hold ${MAX_PERKS} perks` };
      return pay(it.price, 'Buy', P.name);
    }
    if (it.kind === 'door') {
      if (R.doors.has(it.door)) return { ok: false, price: it.price, verb: 'Open', label: it.name, why: 'It’s open' };
      return pay(it.price, 'Open', it.name);
    }
    if (it.kind === 'box') {
      if (R.box.at !== id) return { ok: false, price: it.price, verb: 'Pull', label: 'Claw machine', why: 'The claw machine isn’t here now' };
      if (R.box.offer) return { ok: true, price: 0, verb: 'Take', label: 'Claw machine', taking: R.box.offer };
      return pay(it.price, 'Pull', 'Claw machine');
    }
    if (it.kind === 'controls') { // the ride controls: re-arm a ride that has run (opts.ride, else the first spent)
      const spent = Object.values(R.rides).filter(Rd => !Rd.armed), Rd = (opt && R.rides[opt]) || spent[0];
      if (!Rd) return { ok: false, price: T.rideCost, verb: 'Re-arm', label: 'Ride controls', why: 'Every ride is ready', spent };
      if (Rd.armed) return { ok: false, price: T.rideCost, verb: 'Re-arm', label: Rd.name, why: 'It’s ready', spent };
      return pay(T.rideCost, 'Re-arm', Rd.name, { ride: Rd.id, spent });
    }
    if (it.kind === 'upgrade') {
      const S = R.hand >= 0 ? R.slots[R.hand] : null;
      if (!S) return { ok: false, price: it.price, verb: 'Upgrade', label: 'High striker', why: 'Hold a special ball to upgrade it' };
      if (S.up) return { ok: false, price: it.price, verb: 'Upgrade', label: 'High striker', why: `Your ${BALLS[S.ball].name} is already upgraded` };
      return pay(it.price, 'Upgrade', `${BALLS[S.ball].name} ball`);
    }
    return { ok: false, why: 'Not yet' };
  }
  // which slot a new special goes in: an empty one, else the one in hand, else the first
  function replaceSlot() { const e = R.slots.findIndex(s => !s); return e >= 0 ? e : R.hand >= 0 ? R.hand : 0; }
  function give(ballId, up = false) {
    const i = has(ballId) >= 0 ? has(ballId) : replaceSlot(), old = R.slots[i];
    R.slots[i] = { ball: ballId, up, left: sleeveOf(ballId, { sleeves: R.perks.has('sleeves'), up }) };
    R.hand = i; emit('slots', { gave: ballId, slot: i, replaced: old && old.ball !== ballId ? old.ball : null });
    return i;
  }
  function buy(id, opt = null) {
    const it = itemOf(id), o = offer(id, opt); if (!o.ok) return { ok: false, why: o.why };
    if (it.kind === 'box' && o.taking) return take();
    if (!spend(o.price)) return { ok: false, why: o.why };
    const res = { ok: true, kind: it.kind, price: o.price };
    if (it.kind === 'machine') {
      if (o.restock) { const S = R.slots[has(it.ball)]; S.left = sleeveOf(it.ball, { sleeves: R.perks.has('sleeves'), up: S.up }); R.hand = has(it.ball); res.restock = true; }
      else { res.replaced = R.slots[o.replaces] ? R.slots[o.replaces].ball : null; give(it.ball); }
      res.ball = it.ball;
    } else if (it.kind === 'perk') {
      R.perks.add(it.perk); res.perk = it.perk;
      if (it.perk === 'thick') setThick(true);
      if (it.perk === 'sleeves') for (const S of R.slots) if (S) S.left = Math.max(S.left, sleeveOf(S.ball, { sleeves: true, up: S.up }));
    } else if (it.kind === 'door') {
      R.doors.add(it.door); res.door = it.door;
      const d = map.doors.find(o2 => o2.id === it.door); if (d && !R.open.has(d.to)) { openRoom(d.to); res.opened = d.to; }
    } else if (it.kind === 'box') {
      R.box.pulls++; R.box.offer = boxPick(rng, R.slots.filter(Boolean).map(S => S.ball)); res.offer = R.box.offer;
    } else if (it.kind === 'controls') {
      R.rides[o.ride].armed = true; res.ride = o.ride;
    } else if (it.kind === 'upgrade') {
      const S = R.slots[R.hand]; S.up = true; S.left = sleeveOf(S.ball, { sleeves: R.perks.has('sleeves'), up: true }); res.ball = S.ball;
    }
    emit('bought', { item: id, ...res });
    return res;
  }
  // the box's offer: take it (into a slot) or leave it; after 4 pulls the box moves to another of its spots in an open room
  function take() {
    const b = R.box.offer; if (!b) return { ok: false };
    R.box.offer = null; const slot = give(b); moveBoxMaybe();
    return { ok: true, kind: 'box', took: b, slot };
  }
  function leave() { if (!R.box.offer) return false; R.box.offer = null; moveBoxMaybe(); return true; }
  function moveBoxMaybe() {
    if (R.box.pulls < (T.boxMoves || 4)) return;
    const spots = map.items.filter(i => i.kind === 'box' && i.id !== R.box.at && R.open.has(i.room));
    if (!spots.length) return;
    const from = R.box.at; R.box.at = spots[Math.floor(rng() * spots.length)].id; R.box.pulls = 0;
    emit('boxMoved', { from, to: R.box.at });
  }
  function setThick(on) {
    for (const w of map.windows) {
      if (w.upper) continue;
      const W = R.windows[w.id]; W.max = on ? 8 : w.boards; W.boards = Math.min(W.boards, W.max);
    }
  }
  // the ball in hand: −1 the standard ball, 0 or 1 a special slot
  function select(i) { if (i < 0 || (R.slots[i] && R.slots[i].left > 0)) { R.hand = i; return true; } return false; }
  function inHand() { const S = R.hand >= 0 ? R.slots[R.hand] : null; return S ? { ball: S.ball, up: S.up, left: S.left } : { ball: 'standard', up: false, left: Infinity }; }
  // a shot was hit with the ball in hand: one fewer in the sleeve; an empty sleeve drops back to the standard ball
  function useBall() {
    const b = inHand(); if (R.hand < 0) return b;
    const S = R.slots[R.hand]; S.left--;
    if (S.left <= 0) { R.slots[R.hand] = null; R.hand = R.slots.findIndex(o => o && o.left > 0); emit('slots', { empty: b.ball }); }
    return b;
  }

  // a used contraption is re-armed at its window for points
  function rearm(winId) {
    const W = R.windows[winId]; if (!W || !W.trap || W.armed || R.over) return false;
    if (!spend(T.rearmCost)) return false;
    W.armed = true; return true;
  }
  function repair(winId) {
    const w = R.windows[winId]; if (!w || w.boards >= w.max || R.over) return false;
    w.boards++; R.points += POINTS.board; R.earned += POINTS.board;
    if (w.climb >= 0) { w.climb = -1; emit('climbStop', { win: winId }); }
    return true;
  }
  function spend(n) { if (R.points < n) return false; R.points -= n; return true; }
  function openRoom(id) { if (R.open.has(id)) return; R.open.add(id); R.openedRound[id] = R.round; }
  function skipBreather() { if (R.phase === 'breather' || R.phase === 'wait') R.timer = Math.min(R.timer, 0.01); }

  // the field a point is in (by direction from the building)
  function fieldAt(x, z) { let best = null, bd = -Infinity; const a = Math.hypot(x, z) || 1; for (const f of map.fields) { const fr = frames[f.id], c = (x * fr.dir[0] + z * fr.dir[1]) / a; if (c > bd) { bd = c; best = f.id; } } return best; }
  return Object.assign(R, { fieldAt, step, blast, killZombies, freeze, addZone, repair, rearm, spend, openRoom, skipBreather, alive, liveFields, winLive, frames, offer, buy, take, leave, select, inHand, useBall, shop, itemOf, priceOf, eff: (v, count) => eff(v, inHand().up, count) });
}

/* ---------------- aiming help ---------------- */

// Packs in front of a station: live zombies within `cone` degrees of straight out, grouped within `joinYd`.
// Each: { n, x, z, distYd, bearing (deg, + right), vx, vz (m/s), zs }. Sorted most zombies first, then nearest.
// With `groundAt` (world, metres) only zombies whose heads show over the ground from the eye count: the
// Midway's crest and the Ferris wheel's brow hide the far field from the ground floor.
export function canSee(eye, x, z, groundAt, head = 1.6) {
  const top = groundAt(x, z) + head, d = Math.hypot(x - eye[0], z - eye[2]), n = Math.max(4, Math.ceil(d / 4));
  for (let i = 1; i < n; i++) {
    const k = i / n, px = eye[0] + (x - eye[0]) * k, pz = eye[2] + (z - eye[2]) * k, y = eye[1] + (top - eye[1]) * k;
    if (k * d > 16 && groundAt(px, pz) > y) return false;
  }
  return true;
}
export function packsInView(run, st, { cone = 42, joinYd = 9, groundAt = null } = {}) {
  const [bx, , bz] = st.ball, [fx, fz] = st.dir;
  const eye = [bx - fx * 3.2, st.ball[1] + 1.55, bz - fz * 3.2];
  const seen = run.zombies.filter(z => z.state !== 'dead' && (!groundAt || canSee(eye, z.x, z.z, groundAt, z.head || 1.6))).map(z => {
    const dx = z.x - bx, dz = z.z - bz, fwd = dx * fx + dz * fz, lat = dx * -fz + dz * fx;
    return { z, fwd, lat, bearing: Math.atan2(lat, fwd) * 180 / Math.PI };
  }).filter(o => o.fwd > 2 && Math.abs(o.bearing) <= cone);
  const groups = [];
  for (const o of seen.sort((a, b) => a.fwd - b.fwd)) {
    const g = groups.find(q => q.zs.some(p => Math.hypot(p.z.x - o.z.x, p.z.z - o.z.z) <= joinYd * YD));
    if (g) g.zs.push(o); else groups.push({ zs: [o] });
  }
  return groups.map(g => {
    const n = g.zs.length, x = g.zs.reduce((s, o) => s + o.z.x, 0) / n, z = g.zs.reduce((s, o) => s + o.z.z, 0) / n;
    let vx = 0, vz = 0;
    for (const o of g.zs) {
      const zb = o.z; if (zb.state !== 'walk' || !zb.path.length) continue;
      const p = zb.path[0], d = Math.hypot(p[0] - zb.x, p[1] - zb.z) || 1; vx += (p[0] - zb.x) / d * zb.speed / n; vz += (p[1] - zb.z) / d * zb.speed / n;
    }
    const dx = x - bx, dz = z - bz;
    return { n, x, z, vx, vz, zs: g.zs.map(o => o.z), distYd: Math.hypot(dx, dz) / YD, bearing: Math.atan2(dx * -fz + dz * fx, dx * fx + dz * fz) * 180 / Math.PI };
  }).sort((a, b) => b.n - a.n || a.distYd - b.distYd);
}
// where a pack will be when a ball reaches it (the flight takes about 1.6 s plus 0.024 s a yard)
export function leadPoint(p) { const t = 1.6 + 0.024 * p.distYd; return { x: p.x + p.vx * t, z: p.z + p.vz * t, t }; }

export { station };
