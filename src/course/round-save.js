// A round in progress, saved on this device after every stroke so a reload, a locked screen or a closed
// tab doesn't lose it. Pure: the course page does the storing (localStorage `vibegolf.course.<id>.round`).
// A save is offered back for 18 hours; a finished round is never kept.
const VERSION = 1;
export const ROUND_MAX_AGE = 18 * 3600 * 1000;
const COND_KEYS = ['tee', 'time', 'wind', 'windFrom', 'weather', 'temp'];

export function packRound(s, now = Date.now()) {
  const cond = {}; for (const k of COND_KEYS) if (s.cond[k] !== undefined) cond[k] = s.cond[k];
  return {
    v: VERSION, at: now, course: s.courseId, cond, windRoll: s.windRoll, pinPick: s.pinPick || [],
    scores: Array.from(s.scores || [], x => (x == null ? null : x)),
    holeIdx: s.holeIdx, strokes: s.strokes, ball: s.ball.map(n => Math.round(n * 100) / 100), lie: s.lie, holed: !!s.holed,
    once: Array.isArray(s.once) ? s.once.filter(k => typeof k === 'string') : [],   // once-a-round events already seen (the Lost Valley's pterosaur)
    rolls: s.rolls && typeof s.rolls === 'object' ? Object.fromEntries(Object.entries(s.rolls).filter(([k, v]) => typeof v === 'string')) : {},   // what the course rolled (Emerald Bay's tide: versions.js)
    room: typeof s.room === 'string' && s.room.length <= 40 ? s.room : null,   // an online round's room (stage 3, part B): resumed only in that room
    ...packPlayers(s),
  };
}
// A round of several players (profiles, 11 December 2026): who plays in what order (a profile's id or a guest's level
// and hand, never a name), each one's tee and card, and whose turn it is. `scores` then holds the first player's card
// on the holes everyone has finished, so nextOpen and the Resume line work as before.
function packPlayers(s) {
  if (!Array.isArray(s.players) || s.players.length < 2 || !Array.isArray(s.cards)) return {};
  return {
    players: s.players.map(p => (p.kind === 'guest' ? { kind: 'guest', level: p.level, lefty: !!p.lefty, tee: p.tee ?? null } : { kind: 'profile', id: p.id, tee: p.tee ?? null })),
    cards: s.cards.map(c => Array.from(c || [], x => (x == null ? null : x))),
    turn: Number.isInteger(s.turn) ? s.turn : 0,
  };
}
// a hole is done when every player has a score on it: the first player's card on those holes, null elsewhere
export function doneScores(cards, n) {
  return Array.from({ length: n }, (_, i) => (cards.every(c => c[i] != null) ? cards[0][i] : null));
}

// The hole to play after `from`: the first one after it (wrapping round) with no score yet, or -1 when every hole
// has one (the round is finished). Holes can be played in any order (the scorecard's hole picker), so "next" is the
// next one still to play, not just from + 1.
export function nextOpen(scores, from, n) {
  for (let k = 1; k <= n; k++) { const i = (from + k) % n; if (i !== from && (scores[i] == null)) return i; }
  return -1;
}

// The saved round if it can be picked up on this course as it is now, else null.
// course = { id, holes (count), teeIds }
export function readRound(raw, course, now = Date.now()) {
  let r = raw;
  if (typeof raw === 'string') { try { r = JSON.parse(raw); } catch (e) { return null; } }
  if (!r || typeof r !== 'object' || r.v !== VERSION || r.course !== course.id) return null;
  if (!(now - r.at >= 0) || now - r.at > ROUND_MAX_AGE) return null;
  if (!Number.isInteger(r.holeIdx) || r.holeIdx < 0 || r.holeIdx >= course.holes) return null;
  if (r.holed && Array.isArray(r.scores) && nextOpen(r.scores, r.holeIdx, course.holes) < 0) return null;   // the round was finished
  if (!r.cond || !course.teeIds.includes(r.cond.tee)) return null;
  if (!Array.isArray(r.ball) || r.ball.length !== 3 || !r.ball.every(Number.isFinite)) return null;
  if (!Number.isInteger(r.strokes) || r.strokes < 0 || typeof r.lie !== 'string') return null;
  if (!r.windRoll || !Number.isFinite(r.windRoll.mph) || !Array.isArray(r.windRoll.holes)) return null;
  if (!Array.isArray(r.scores) || !Array.isArray(r.pinPick)) return null;
  if (r.once !== undefined && (!Array.isArray(r.once) || !r.once.every(k => typeof k === 'string'))) return null;
  if (r.once === undefined) r.once = [];                                       // saved before once-a-round events
  if (r.rolls !== undefined && (!r.rolls || typeof r.rolls !== 'object' || Array.isArray(r.rolls) || !Object.values(r.rolls).every(v => typeof v === 'string'))) return null;
  if (r.rolls === undefined) r.rolls = {};                                     // saved before rolls
  if (r.players !== undefined) {                                              // a round of several players
    if (!Array.isArray(r.players) || r.players.length < 2 || !Array.isArray(r.cards) || r.cards.length !== r.players.length || !r.cards.every(Array.isArray)) return null;
    if (!r.players.every(p => p && (p.kind === 'guest' ? typeof p.level === 'string' : typeof p.id === 'string'))) return null;
    if (!Number.isInteger(r.turn) || r.turn < 0 || r.turn >= r.players.length) r.turn = 0;
  }
  if (!r.holed && r.strokes === 0 && r.holeIdx === 0) return null;            // nothing played yet
  return r;
}

// "Hole 4 · 2 strokes · +1 thru 3" for the Resume button.
export function describeRound(r, pars) {
  const next = r.holed ? nextOpen(r.scores, r.holeIdx, pars.length) : r.holeIdx;
  let played = 0, total = 0, par = 0;
  r.scores.forEach((s, i) => { if (s != null && pars[i] != null && !(i === next && !r.holed)) { played++; total += s; par += pars[i]; } });
  const d = total - par, rel = d === 0 ? 'level' : d > 0 ? `+${d}` : `${d}`;
  const here = r.holed || r.strokes === 0 ? 'on the tee' : `${r.strokes} stroke${r.strokes === 1 ? '' : 's'}`;
  return `Hole ${next + 1} · ${here}` + (played ? ` · ${rel} thru ${played}` : '');
}
