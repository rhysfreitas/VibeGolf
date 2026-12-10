// The zombies game's rules, pure (no DOM, no Three.js), tested in tests/zombies.test.mjs.
// The brief is the project's claude/brief-zombies-game.md. The map is data (park-map.js); a run is:
//
//   const run = createRun(PARK, { tune, rng, blastScale });
//   each frame: for (const e of run.step(dt)) ...        // spawn, split, arrive, pull, climb, breach, round, clear
//   a ball lands: run.blast({ x, z }, radiusM, from)     // kills, points (long kills pay more)
//   at a window: run.repair(winId)                       // one board back, 10 points
//
// Zombies walk in packs from the far end of a field toward its window, split about 100 yd out (half on
// to that window, the rest round the corners to the neighbouring walls' windows), only ever to windows of
// rooms that are open, and pull a board every 10 s once there. The first breached window ends the run.

import { YD, facing, windowOf, fieldOf, fieldFrame, toField, fromField, halfWidth, station, contraptionAt } from './park-map.js';

// Defaults Rhys can tune by feel (the page's hidden tuning panel). Marked (default) in the brief.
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
  trigYd: 4,            // a window's contraption fires when a ball lands this close to its target (scaled like the blast)
  rearmCost: 500, rearmSecs: 3, // re-arming a contraption at its window
  blastMinYd: 4, blastMaxYd: 14, blastMinMph: 60, blastMaxMph: 150, // blast size grows with ball speed
  startPoints: 500,
  fov: 50, loftFov: 22, highlight: 1,
};

export const POINTS = { near: 60, mid: 90, far: 130, midYd: 75, farYd: 150, direct: 40, directYd: 2, board: 10, round: 100 };

export const DIFFICULTIES = [
  { id: 'easy', label: 'Easy', blast: 1.4, note: 'Bigger blasts: a full swing clears about 20 yd.' },
  { id: 'normal', label: 'Normal', blast: 1, note: 'A pitch blasts about 4 yd, a full swing about 14.' },
  { id: 'hard', label: 'Hard', blast: 0.75, note: 'Smaller blasts: land it close.' },
  { id: 'nightmare', label: 'Nightmare', blast: 0.55, note: 'Every shot has to be a dart.' },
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

// blast radius in yards for a ball speed: about 4 yd at 60 mph to 14 at 150, so a pitch is small and a full swing big
export function blastYd(mph, t = TUNE, scale = 1) {
  const u = Math.min(1, Math.max(0, (mph - t.blastMinMph) / (t.blastMaxMph - t.blastMinMph)));
  return (t.blastMinYd + (t.blastMaxYd - t.blastMinYd) * u) * scale;
}
// points for a kill: by how far it was from your ball, plus a bonus for landing right on it
export function killPoints(distYd, nearYd) {
  const P = POINTS, base = distYd >= P.farYd ? P.far : distYd >= P.midYd ? P.mid : P.near;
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
  const T = { ...TUNE, ...tune };
  const frames = Object.fromEntries(map.fields.map(f => [f.id, fieldFrame(map, f)]));
  const R = {
    map, tune: T, blastScale, t: 0, round: 0, phase: 'wait', timer: T.firstWait, queue: 0, packT: 0, nextField: 0,
    zombies: [], points: T.startPoints, earned: 0, open: new Set(map.rooms.filter(r => r.start).map(r => r.id)), openedRound: {},
    windows: Object.fromEntries(map.windows.map(w => [w.id, { id: w.id, boards: w.boards, max: w.boards, climb: -1, lost: 0, armed: !!w.contraption, trap: w.contraption ? { ...w.contraption, xz: contraptionAt(map, w.id) } : null }])),
    stats: { kills: 0, longKills: 0, directs: 0, bestBlast: 0, cleanRounds: 0, round: 0 },
    over: false, breached: null, frozen: 0,
  };
  for (const r of R.open) R.openedRound[r] = 0;
  let nextId = 1, nextPack = 1, ev = [];
  const emit = (type, o = {}) => ev.push({ type, ...o });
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
    for (const [d, l] of pts) {
      const [x, z] = fromField(fr, d, l);
      const zb = { id: nextId++, pack, field: f.id, x, z, state: 'walk', target: f.window, path: [approach(f.window)], split: false, slot: -1, pullT: 0, speed: speed() * (0.94 + rng() * 0.12), wob: rng() };
      R.zombies.push(zb); emit('spawn', { z: zb });
    }
    R.queue -= n;
  }
  function splitPack(pack, f) {
    const fr = frames[f.id], members = R.zombies.filter(z => z.pack === pack && z.state === 'walk' && !z.split);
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
    R.packCap = Math.ceil(R.queue / Math.max(1, liveFields().length)); // a round is shared across the live fields
    R.clean = true; for (const w of Object.values(R.windows)) w.lostThisRound = 0;
    emit('round', { round: R.round, total: R.queue });
  }

  function step(dt) {
    ev = [];
    if (R.over) return ev;
    R.t += dt;
    if (R.frozen > 0) R.frozen -= dt;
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
    // walking, splitting, arriving
    const sp = R.frozen > 0 ? 0 : 1;
    for (const z of R.zombies) {
      if (z.state !== 'walk') continue;
      const f = fieldOf(map, z.field);
      if (!z.split && toField(frames[f.id], z.x, z.z).d <= T.splitYd) splitPack(z.pack, f);
      const goal = z.path[0], dx = goal[0] - z.x, dz = goal[1] - z.z, d = Math.hypot(dx, dz), s = z.speed * dt * sp;
      if (d <= Math.max(0.05, s)) {
        z.x = goal[0]; z.z = goal[1];
        if (z.path.length > 1) z.path.shift();
        else if (z.slot < 0) takeSlot(z);
        else { z.state = 'window'; z.pullT = T.boardSecs * (0.8 + rng() * 0.4); z.heading = windowOf(map, z.target).heading + 180; emit('arrive', { z, win: z.target }); }
      } else { z.x += dx / d * s; z.z += dz / d * s; z.heading = Math.atan2(dx, -dz) * 180 / Math.PI; }
      if (z.slot < 0 && z.path.length === 1) { // close to the window: take a place
        const a = approach(z.target); if (Math.hypot(a[0] - z.x, a[1] - z.z) < 0.6) takeSlot(z);
      }
    }
    // at the windows: pull boards, climb through
    for (const w of Object.values(R.windows)) {
      if (!winLive(w.id)) continue;
      const front = R.zombies.filter(z => z.state === 'window' && z.target === w.id && z.slot < 3);
      for (const z of front) {
        if (R.frozen > 0) continue;
        z.pullT -= dt;
        if (z.pullT <= 0 && w.boards > 0) {
          w.boards--; w.lost++; R.clean = false; z.pullT = T.boardSecs;
          emit('pull', { win: w.id, boards: w.boards, z });
        }
      }
      if (w.boards === 0 && front.length) {
        if (w.climb < 0) { w.climb = 0; emit('climb', { win: w.id, z: front[0] }); }
        else if (R.frozen <= 0) w.climb += dt;
        if (w.climb >= T.climbSecs) {
          if (R.secondWind) { R.secondWind = false; w.boards = w.max; w.climb = -1; emit('secondWind', { win: w.id }); }
          else { R.over = true; R.breached = w.id; R.phase = 'over'; emit('breach', { win: w.id, z: front[0] }); return ev; }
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
    return ev;
  }

  // a ball exploded at `at` (world metres) with radius r metres, hit from `from` (the ball's spot)
  function blast(at, r, from) {
    const kills = [];
    // the ball landed on a window's contraption target: it fires, clearing that window (and anyone right at it)
    const fired = [];
    for (const W of Object.values(R.windows)) {
      if (!W.trap || !W.armed || !winLive(W.id)) continue;
      if (Math.hypot(W.trap.xz[0] - at.x, W.trap.xz[1] - at.z) > T.trigYd * R.blastScale * YD) continue;
      W.armed = false; fired.push({ win: W.id, kind: W.trap.kind, name: W.trap.name, kills: 0 });
    }
    const hitBy = z => {
      for (const f of fired) {
        const w = windowOf(map, f.win);
        if ((z.state === 'window' && z.target === f.win) || Math.hypot(z.x - w.at[0], z.z - w.at[1]) < 6) return f;
      }
      return null;
    };
    for (const z of R.zombies) {
      if (z.state === 'dead') continue;
      const near = Math.hypot(z.x - at.x, z.z - at.z), trap = hitBy(z);
      if (near > r && !trap) continue;
      const distYd = Math.hypot(z.x - from.x, z.z - from.z) / YD, nearYd = near / YD, pts = killPoints(distYd, trap ? Infinity : nearYd);
      if (trap) trap.kills++;
      kills.push({ z, distYd, nearYd, pts, direct: !trap && nearYd <= POINTS.directYd, trap: trap ? trap.win : null });
    }
    let pts = 0;
    const wins = new Set();
    for (const k of kills) {
      const z = k.z; z.state = 'dead'; z.diedAt = R.t; pts += k.pts;
      if (z.slot >= 0 && z.slot < 3) wins.add(z.target);
      R.stats.kills++; if (k.distYd >= POINTS.farYd) R.stats.longKills++; if (k.direct) R.stats.directs++;
    }
    for (const w of wins) moveUp(w);
    R.stats.bestBlast = Math.max(R.stats.bestBlast, kills.length);
    R.points += pts; R.earned += pts;
    return { kills, pts, fired };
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
    if (w.climb >= 0) { w.climb = -1; ev.push({ type: 'climbStop', win: winId }); }
    return true;
  }
  function spend(n) { if (R.points < n) return false; R.points -= n; return true; }
  function openRoom(id) { if (R.open.has(id)) return; R.open.add(id); R.openedRound[id] = R.round; }
  function skipBreather() { if (R.phase === 'breather' || R.phase === 'wait') R.timer = Math.min(R.timer, 0.01); }

  return Object.assign(R, { step, blast, repair, rearm, spend, openRoom, skipBreather, alive, liveFields, winLive, frames });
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
  const seen = run.zombies.filter(z => z.state !== 'dead' && (!groundAt || canSee(eye, z.x, z.z, groundAt))).map(z => {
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
