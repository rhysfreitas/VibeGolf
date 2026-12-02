// The drills green's four modes, pure (no DOM, no Three.js): where the next ball goes, which hole, and what a putt
// scored. claude/brief-putting-green.md, Stage 3. Gamification at the mini games' level: no unlocks or reveals.
//
//   const d = createDrill('pace' | 'circle' | 'lag' | 'free', { rng, ok })   // ok(x, z): a spot a ball may sit on
//   d.next()          -> { from: [x, z], cup: i } | null (the drill is done)
//   d.score(result)   -> { counts, text, done }   (result: putt.js puttResult, plus holed)
//   d.status()        -> one short line for the readout ("Pace ladder · 20 ft · ●●○")
//   d.summary()       -> the drill's numbers when it's done
import { CUPS, LANE, CIRCLES } from './drills-green.js';

const FT = 0.3048;
export const PACE_RUNGS = [10, 20, 30, 40, 50, 60];
export const PACE_STREAK = 3;
export const CIRCLE_RADII = [3, 6, 9];
export const LAG_PUTTS = 10;
export const LAG_RANGE = [25, 50];
export const MODES = {
  free: { name: 'Free putting', drill: null },
  pace: { name: 'Pace ladder', drill: 'pace' },
  circle: { name: 'Make circle', drill: 'circle' },
  lag: { name: 'Lag putting', drill: null },
};
const dots = (n, of) => '●'.repeat(n) + '○'.repeat(Math.max(0, of - n));
const f1 = v => (Math.abs(v) < 10 ? v.toFixed(1) : String(Math.round(v)));

// Pace ladder: on the level lane, 10 to 60 ft to the lane's hole; a putt counts when it stops between the hole and
// 3 ft past it (inside the lane's width) or drops. Three in a row moves you up a rung.
function pace() {
  let rung = 0, streak = 0, tries = 0, done = false;
  const perRung = PACE_RUNGS.map(() => 0);
  return {
    id: 'pace',
    next() { return done ? null : { from: [LANE.x, LANE.z0 + PACE_RUNGS[rung] * FT], cup: 0 }; },
    score(r) {
      tries++; perRung[rung]++;
      const counts = r.holed || (r.longFt >= 0 && r.longFt <= 3 && Math.abs(r.sideFt) <= LANE.w / 2 / FT);
      streak = counts ? streak + 1 : 0;
      let text = counts ? 'In the zone' : r.longFt < 0 ? 'Short of the hole' : 'Past the zone';
      if (streak >= PACE_STREAK) {
        streak = 0;
        if (rung === PACE_RUNGS.length - 1) { done = true; text = 'Ladder done'; } else { rung++; text = `Up to ${PACE_RUNGS[rung]} ft`; }
      }
      return { counts, text, done };
    },
    status() { return done ? `Pace ladder · done in ${tries} putts` : `Pace ladder · ${PACE_RUNGS[rung]} ft · ${dots(streak, PACE_STREAK)}`; },
    summary() { return { tries, perRung: PACE_RUNGS.map((ft, i) => ({ ft, putts: perRung[i] })) }; },
    get rung() { return rung; }, get streak() { return streak; }, get done() { return done; },
  };
}

// Make circle: eight points round the 2% hole at 3 ft, then 6, then 9; then the same round the 4%. Each breaks
// differently. Makes out of attempts, per ring.
function circle() {
  const plan = [];
  CIRCLES.forEach((c, ci) => CIRCLE_RADII.forEach(ft => { for (let k = 0; k < 8; k++) plan.push({ ci, ft, k, cup: ci + 1, c }); }));
  let i = 0; const made = {}, tried = {};
  const key = p => `${p.c.id}.${p.ft}`;
  return {
    id: 'circle',
    next() {
      if (i >= plan.length) return null;
      const p = plan[i], a = p.k * Math.PI / 4, r = p.ft * FT;
      return { from: [p.c.x + r * Math.sin(a), p.c.z - r * Math.cos(a)], cup: p.cup };
    },
    score(r) {
      const p = plan[i], k = key(p);
      tried[k] = (tried[k] || 0) + 1; if (r.holed) made[k] = (made[k] || 0) + 1;
      i++;
      return { counts: !!r.holed, text: r.holed ? 'Made' : 'Missed', done: i >= plan.length };
    },
    status() {
      if (i >= plan.length) { const m = Object.values(made).reduce((s, v) => s + v, 0); return `Make circle · done · ${m} of ${plan.length} made`; }
      const p = plan[i], m = made[key(p)] || 0, t = tried[key(p)] || 0;
      return `Make circle · ${Math.round(p.c.slope * 100)}% · ${p.ft} ft · point ${p.k + 1} of 8 · ${m} of ${t} made`;
    },
    summary() { return CIRCLES.flatMap(c => CIRCLE_RADII.map(ft => ({ circle: c.id, ft, made: made[`${c.id}.${ft}`] || 0, of: tried[`${c.id}.${ft}`] || 0 }))); },
    get done() { return i >= plan.length; },
  };
}

// Lag putting: ten putts of 25 to 50 ft to the six open holes (not the drills' own), from spots the page says a ball
// can sit on; scored by how close each finishes.
function lag({ rng = Math.random, ok = () => true } = {}) {
  let n = 0, total = 0, inside3 = 0, cur = null;
  const holes = CUPS.slice(3);
  const pick = () => {
    for (let t = 0; t < 400; t++) {
      const c = holes[Math.floor(rng() * holes.length)], d = (LAG_RANGE[0] + rng() * (LAG_RANGE[1] - LAG_RANGE[0])) * FT, a = rng() * Math.PI * 2;
      const x = c.x + d * Math.sin(a), z = c.z - d * Math.cos(a);
      if (ok(x, z) && CUPS.every(q => Math.hypot(q.x - x, q.z - z) > 2)) return { from: [x, z], cup: CUPS.indexOf(c) };
    }
    return { from: [CUPS[4].x - 9, CUPS[4].z + 2], cup: 3 };
  };
  return {
    id: 'lag',
    next() { if (n >= LAG_PUTTS) return null; cur = cur || pick(); return cur; },
    score(r) {
      n++; total += r.leaveFt; if (r.leaveFt <= 3) inside3++; cur = null;
      return { counts: r.leaveFt <= 3, text: r.holed ? 'Holed' : r.leaveFt <= 3 ? 'Inside 3 ft' : '', done: n >= LAG_PUTTS };
    },
    status() { return n >= LAG_PUTTS ? `Lag · done · average ${f1(total / n)} ft · ${inside3} inside 3 ft` : `Lag · ${n + 1} of ${LAG_PUTTS}${n ? ` · average ${f1(total / n)} ft` : ''}`; },
    summary() { return { putts: n, average: n ? total / n : 0, inside3 }; },
    get done() { return n >= LAG_PUTTS; },
  };
}

// Free putting: the page moves the ball and picks the hole; this only counts.
function free() {
  let putts = 0, holed = 0, three = 0, onThis = 0;
  return {
    id: 'free',
    next: () => null,
    // strokes on the current hole, for three-putts: a new hole or a new spot starts again
    restart() { onThis = 0; },
    get stroke() { return onThis + 1; },   // this putt's number on the hole (for the record)
    score(r) { putts++; onThis++; if (r.holed) { holed++; if (onThis >= 3) three++; onThis = 0; } return { counts: !!r.holed, text: r.holed ? (r.gimme ? 'Gimme' : 'Holed') : '', done: false }; },
    status() { return `Free putting · ${holed} holed of ${putts}`; },
    summary() { return { putts, holed, threePutts: three }; },
    get done() { return false; },
  };
}

export function createDrill(id, o = {}) { return id === 'pace' ? pace() : id === 'circle' ? circle() : id === 'lag' ? lag(o) : free(); }
