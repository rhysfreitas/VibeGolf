// Play data on the courses (claude/brief-play-data.md): the round being played, kept across a reload so a resumed
// round goes on in the same record, and the hole and round records it writes. Pure: the page passes in its state and
// the clock; tested in tests/play-data.test.mjs.
//
//   const log = createPlayLog({ storage, key, courseId, now })
//   log.start()                      a new round (the setup screen's Play); log.resume() goes on with the saved one
//   log.shot(live)                   each full swing (putts are counted with log.putt)
//   log.holeStart(i) · log.putt() · log.gimme()
//   log.holeOut({ ... }) → a hole record (kind 'hole') to hand to recorder.round, or null when nothing on it was live
//   log.skip(hole, strokes)          the player left a hole part-played for another
//   log.round({ ... }, finished)     the round record (kind 'round'); written when the last hole is holed, and when
//                                    the page is left mid-round (finished false, with where); the same rid either way
//
// Course shots themselves stay in the shot records (recorder.course); hazardOf() names a shot's hazard for them.

const PENALTY = ['water', 'void'];
const HAZARDS = ['water', 'void', 'sand', 'pot', 'tussock', 'waste', 'powder'];
export function hazardOf({ surface, treeHits = 0, rockHits = 0, name = null }) {
  if (HAZARDS.includes(surface)) return { kind: surface, name: name || surface, penalty: PENALTY.includes(surface) };
  if (treeHits) return { kind: 'trees', name: 'Trees', penalty: false };
  if (rockHits) return { kind: 'rock', name: 'Rock', penalty: false };
  return null;
}

const median = a => { const b = a.slice().sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2) : null; };

export function createPlayLog({ storage = null, key, courseId, now = () => Date.now(), recordSim = false } = {}) {
  let R = null;
  const save = () => { try { if (storage) { if (R) storage.setItem(key, JSON.stringify(R)); else storage.removeItem(key); } } catch (e) { /* storage off */ } };
  const fresh = () => ({ rid: `course.${courseId}.${now().toString(36)}`, t0: now(), times: [], shots: 0, putts: 0, live: false, skips: [], hole: null, closed: false });
  const keep = () => R && (R.live || recordSim);
  return {
    get rid() { return R && R.rid; },
    start() { R = fresh(); save(); },
    resume() {
      let r = null; try { r = storage && JSON.parse(storage.getItem(key) || 'null'); } catch (e) { r = null; }
      R = r && typeof r.rid === 'string' ? { ...r, closed: false } : fresh(); save();
    },
    holeStart(i) { if (!R) R = fresh(); R.hole = { i, t0: now(), putts: 0, gimme: false, live: false }; save(); },
    shot(live) { if (!R) return; R.times.push(now()); R.shots++; if (live) { R.live = true; if (R.hole) R.hole.live = true; } else R.sim = true; save(); },
    putt() { if (R && R.hole) { R.hole.putts++; R.putts++; save(); } },
    gimme() { if (R && R.hole) { R.hole.gimme = true; R.putts++; save(); } },
    skip(hole, strokes) { if (R && strokes > 0) { R.skips.push({ hole, strokes }); save(); } },
    // one hole: score, putts or gimme, the tee set, the conditions, the time on it
    holeOut({ hole, par, score, tee, cond, rolls = null, tune = null }) {
      if (!R || !R.hole) return null;
      const H = R.hole; R.hole = null; save();
      if (!H.live && !recordSim) return null;
      return { kind: 'hole', mode: 'course', rid: `${R.rid}.h${hole}`, round: R.rid, course: courseId, hole, par, score, toPar: score - par, putts: H.putts, gimme: H.gimme,
        tee, cond, rolls, seconds: Math.round((now() - H.t0) / 1000), live: H.live, tune };
    },
    // the round: scores, shots, pace, finished or left and where, holes skipped
    round({ scores, pars, tee, teeName = null, teeColor = null, courseName = null, cond, rolls = null, tune = null, at = null }, finished) {
      if (!R || !keep()) { if (finished) { R = null; save(); } return null; }
      const played = scores.map((s, i) => (s != null ? i : -1)).filter(i => i >= 0);
      const total = played.reduce((a, i) => a + scores[i], 0), par = played.reduce((a, i) => a + pars[i], 0);
      const gaps = R.times.slice(1).map((t, i) => (t - R.times[i]) / 1000);
      const r = { kind: 'round', mode: 'course', rid: R.rid, course: courseId, courseName, tee, teeName, teeColor, cond, rolls, players: 1, scores: scores.map(s => (s == null ? null : s)),
        holes: played.length, total, par, toPar: total - par, shots: R.shots, putts: R.putts, duration: Math.round((now() - R.t0) / 1000), gapMedian: median(gaps),
        finished, skipped: scores.map((s, i) => (s == null ? i + 1 : null)).filter(Boolean), skips: R.skips.slice(), handicap: null, feel: null, live: R.live, sim: !!R.sim, tune };
      if (!finished) r.quit = at;
      if (finished) { R = null; save(); }
      return r;
    },
  };
}
