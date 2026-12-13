// Online mini games (stage 3, part B): Golf HORSE and Golf Bowling with friends. Pure: no DOM, no network.
//
// Every device runs the same game with the same seats; a shot is played on the device of the player who hits it
// (their R10 or sim), judged there, and posted to the room as data (the ball, and the outcome the game decided). The
// other devices play that data through the same game code, so everyone sees the same result. Turn order is the game's
// own (HORSE's setter and matchers, Bowling's frames), the same on every device because each one applies the same
// events in the same order.
//
// What can't be left to timing is decided here:
//   - every shot and skip carries the turn it was for (`turn`, the kit's count of turns begun): it plays when the
//     game reaches that turn with that player up, waits while the game is still behind, and is dropped once the
//     game has moved past it (so a host's skip and a late swing can't both count);
//   - a dropped (or departed) player's turns are passed over without a penalty when they come up; a player who comes
//     back says from which turn (`back { from }`), at least two turns ahead, so every device takes them back at the
//     same point;
//   - this device's own shots are played as they're hit and their echo from the server is ignored, except on a load,
//     when the whole log is played again from the start (`loaded`).
// A skip of this device's own player for a turn it has already played means the device went its own way: `conflict`
// (the page reloads and replays the log).

// who plays: those joined when the host pressed Start, in seat order, with the difficulty each one picked (the
// room_players `tee` column carries it for a game)
export function seatsAtStart(view) {
  const evs = (view && view.events) || [], st = new Map(), seat = new Map(), name = new Map();
  for (const e of evs) {
    const d = e.data || {};
    if (e.kind === 'start') break;
    if (e.kind === 'open') { st.set(e.account, 'joined'); seat.set(e.account, 1); }
    else if (e.kind === 'join' || e.kind === 'rejoin') { st.set(e.account, 'joined'); if (d.seat) seat.set(e.account, d.seat); if (d.name) name.set(e.account, d.name); }
    else if (e.kind === 'leave' || e.kind === 'decline') st.set(e.account, e.kind);
    else if (e.kind === 'drop') st.set(d.account, 'dropped');
  }
  const byAcc = new Map(((view && view.players) || []).map(p => [p.account, p]));
  return [...st].filter(([, s]) => s === 'joined').map(([acc]) => {
    const p = byAcc.get(acc) || {};
    return { account: acc, seat: p.seat || seat.get(acc) || 9, name: p.name || name.get(acc) || 'Friend', diff: p.tee || null };
  }).sort((a, b) => a.seat - b.seat);
}

export const BACK_AHEAD = 2;     // a returning player plays again from this many turns after the one their device is on

export function createTurnLog({ me } = {}) {
  const queue = [];               // game events in log order, not yet played
  const gone = new Set(), backFrom = new Map(), mine = new Set();
  let conflict = false;

  // an event from the room (in order): the load's, or one heard live
  function push(e, { loaded = false } = {}) {
    if (!e) return;
    const k = e.kind;
    if (k === 'shot' || k === 'skip' || k === 'drop' || k === 'leave' || k === 'back') queue.push({ e, loaded });
  }
  // gone for this turn: dropped or left, and not back yet
  const isGone = (acc, turn) => gone.has(acc) && !(backFrom.has(acc) && backFrom.get(acc) <= turn);

  // what to do now. state: { turn, up (the account whose turn it is), ready (the game is waiting for that turn's
  // shot: not still showing the last one) }. Returns { act: 'shot', e } (play e.data for e.account),
  // { act: 'skip', account, penalty } or null (nothing yet). Bookkeeping events are taken as they come.
  function next(state) {
    while (queue.length) {
      const { e, loaded } = queue[0], d = e.data || {};
      if (e.kind === 'drop' || e.kind === 'leave') { gone.add(e.kind === 'drop' ? d.account : e.account); backFrom.delete(e.kind === 'drop' ? d.account : e.account); queue.shift(); continue; }
      if (e.kind === 'back') { if (Number.isFinite(d.from)) backFrom.set(e.account, d.from); queue.shift(); continue; }
      const who = e.kind === 'skip' ? d.account : e.account, t = d.turn;
      if (!Number.isFinite(t)) { queue.shift(); continue; }
      if (e.kind === 'shot' && who === me && !loaded) { queue.shift(); continue; }   // our own, already played
      if (t < state.turn) {
        if (e.kind === 'skip' && who === me && mine.has(t)) conflict = true;      // skipped a turn we already played
        queue.shift(); continue;
      }
      if (t > state.turn || !state.ready) break;                                  // the game hasn't got there yet
      queue.shift();
      if (who !== state.up) continue;                                             // not theirs to play (stale)
      if (e.kind === 'skip' && who === me && mine.has(t)) { conflict = true; continue; }
      return e.kind === 'shot' ? { act: 'shot', e } : { act: 'skip', account: who, penalty: true };
    }
    // nobody will hit for a player who isn't here: pass over their turn (no penalty)
    if (state.ready && state.up && isGone(state.up, state.turn)) return { act: 'skip', account: state.up, penalty: false };
    return null;
  }

  return {
    push, next, isGone,
    played(turn) { mine.add(turn); },               // this device played its own shot for this turn
    get conflict() { return conflict; },
    get pending() { return queue.length; },
    backFor: turn => turn + BACK_AHEAD,
  };
}
