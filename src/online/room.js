// Playing together (stage 3, part B): a room's state, rebuilt from its event log. Pure: no DOM, no network. The
// database keeps the room, its players and every event in order (supabase/migrations/20261212020000_rooms.sql); each
// device loads them (room_get) and applies new ones as Realtime announces them (room-link.js), so a reload or a
// dropped connection lands in the same place. Tested in tests/rooms.test.mjs.
//
// Course rounds come in two ways (Rhys, 12 December 2026), chosen when the room is made:
//   'turns'    one player hits at a time: on the tee in honour order (the first tee: the order players joined), then
//              farthest from the hole first, as a real group plays;
//   'together' everyone hits when ready; a player who holes out waits at the next tee until everyone has.
// The holes are played in order. Events a course round uses (data):
//   shot {h, s, from:[x,y,z], yaw, pts:[[x,y,z]...], dur, putt?, made?}   as the ball is struck (the flight to draw)
//   lie  {h, s, ball:[x,y,z], lie, d}                                      when it comes to rest (s: strokes so far)
//   hole {h, score}                                                        holed out (or picked up)
//   react {r} · skip {account, h, s} · drop {account}                      (skip and drop: the host's)
// and the server's own: open, set, invite, join, decline, tee, start {settings}, rejoin, leave, host, close.

export const COLORS = ['#f5c542', '#7cc4ff', '#ff9d6e', '#7fdc8a'];
export const REACTIONS = [
  { id: 'nice', text: 'Nice shot!' }, { id: 'putt', text: 'Great putt' }, { id: 'unlucky', text: 'Unlucky' },
  { id: 'wow', text: 'Wow!' }, { id: 'ha', text: 'Ha!' }, { id: 'gg', text: 'Good game' },
];
export const reactionText = id => (REACTIONS.find(r => r.id === id) || {}).text || '';
export const IDLE_MS = 120e3;        // a player up for two minutes without hitting: the host may skip or drop them
export const MAX_PLAYERS = 4;

// a seeded random number generator (mulberry32): the room's seed gives every device the same conditions, wind and pins
export function seeded(seed) {
  let a = (Number(seed) >>> 0) || 1;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const newSeed = (rand = Math.random) => 1 + Math.floor(rand() * 2147483646);

export function createRoom({ me = null, holes = 9 } = {}) {
  const S = {
    me, holes, seq: 0, room: null, players: new Map(), events: [], reacts: [], turnSince: 0, honour: [],
  };
  const P = acc => {
    let p = S.players.get(acc);
    if (!p) { p = { account: acc, name: '', seat: null, tee: null, status: 'invited', color: COLORS[0], cards: [], strokes: {}, ball: {}, lie: {}, dist: {}, from: 0, skip: null, lastAt: 0 }; S.players.set(acc, p); }
    return p;
  };
  const colour = p => { p.color = COLORS[((p.seat || 1) - 1) % COLORS.length]; };
  const active = () => [...S.players.values()].filter(p => p.status === 'joined').sort((a, b) => (a.seat || 99) - (b.seat || 99));
  // the hole a player is on: the first from where they came in that they haven't finished
  const holeOf = p => { for (let h = p.from || 0; h < S.holes; h++) if (p.cards[h] == null) return h; return S.holes; };
  // the hole the group is on: the lowest any active player is on
  const groupHole = () => { const a = active(); return a.length ? Math.min(...a.map(holeOf)) : 0; };

  function snapshot(view) {
    if (!view || !view.room) return;
    S.room = { ...view.room };
    for (const vp of view.players || []) {
      const p = P(vp.account); Object.assign(p, { name: vp.name || p.name, seat: vp.seat, tee: vp.tee, status: vp.status }); colour(p);
    }
  }
  // the whole log (a fresh load); a reload rebuilds from scratch so nothing is counted twice
  function load(view) {
    S.seq = 0; S.players.clear(); S.events = []; S.reacts = []; S.honour = []; S.turnSince = 0;
    snapshot(view);
    const st = new Map([...S.players.values()].map(p => [p.account, p.status]));
    // replay from the start: statuses as they were then (the open, join and rejoin events set them), then the snapshot's
    for (const p of S.players.values()) { p.cards = []; p.strokes = {}; p.ball = {}; p.lie = {}; p.dist = {}; p.from = 0; p.skip = null; p.status = 'invited'; }
    if (S.room && (view.events || []).some(e => e.kind === 'start')) S.room.state = 'open';
    for (const e of view.events || []) apply(e, { quiet: true });
    for (const [acc, s] of st) P(acc).status = s;          // the snapshot's statuses are the truth (the log replays to them)
    if (view.room && S.room) { S.room.state = view.room.state; S.room.host = view.room.host; S.room.settings = view.room.settings || S.room.settings; }
    return S;
  }
  // one event; returns 'gap' when events are missing before it (fetch from S.seq), 'old' when already applied
  function apply(e, { quiet = false } = {}) {
    if (!e || !Number.isFinite(e.seq)) return 'bad';
    if (e.seq <= S.seq) return 'old';
    if (e.seq > S.seq + 1 && S.seq > 0) return 'gap';
    S.seq = e.seq; S.events.push(e); if (S.events.length > 4000) S.events.shift();   // a mini game replays its whole log on a load
    const d = e.data || {}, p = e.account ? P(e.account) : null, at = e.at || 0;
    if (S.room) S.room.seq = e.seq;
    switch (e.kind) {
      case 'open': if (!S.room) S.room = { host: e.account, state: 'open' }; Object.assign(S.room, { mode: d.mode, target: d.target, play: d.play, host: e.account }); if (p) { p.status = 'joined'; p.seat = 1; colour(p); } break;
      case 'set': if (S.room) Object.assign(S.room, { mode: d.mode, target: d.target, play: d.play }); break;
      case 'invite': { const q = P(d.account); if (q.status !== 'joined') q.status = 'invited'; break; }
      case 'join': if (p) { p.status = 'joined'; p.seat = d.seat; if (d.name) p.name = d.name; colour(p); } break;
      case 'decline': if (p) p.status = 'declined'; break;
      case 'tee': { const q = P(d.account); q.tee = d.tee; break; }
      case 'start': if (S.room) { S.room.state = 'playing'; S.room.settings = d.settings || {}; } S.turnSince = at;
        for (const q of S.players.values()) if (q.status === 'invited') q.status = 'declined';
        S.honour = active().map(q => q.account); break;
      case 'rejoin': if (p) { const g = groupHole(); p.status = 'joined'; if (d.seat) p.seat = d.seat; colour(p);
        // back at the next tee: the hole the group is on if nobody has hit on it yet, else the one after
        p.from = Math.max(p.from || 0, anyShotOn(g) ? g + 1 : g); S.turnSince = at; } break;
      case 'leave': if (p) p.status = 'left'; S.turnSince = at; break;
      case 'drop': { const q = P(d.account); q.status = 'dropped'; S.turnSince = at; break; }
      case 'host': if (S.room) S.room.host = d.account; break;
      case 'close': if (S.room) S.room.state = 'closed'; break;
      case 'done': if (S.room && (e.account === S.room.host)) S.room.state = 'done'; break;
      case 'shot': if (p && Number.isInteger(d.h)) { p.strokes[d.h] = Math.max(p.strokes[d.h] || 0, d.s || 0); p.lastAt = at; if (p.skip && p.skip.h === d.h) p.skip = null; } break;
      case 'lie': if (p && Number.isInteger(d.h)) { p.strokes[d.h] = d.s; p.ball[d.h] = d.ball; p.lie[d.h] = d.lie; p.dist[d.h] = d.d; p.lastAt = at; S.turnSince = at; } break;
      case 'hole': if (p && Number.isInteger(d.h)) {
        const before = groupHole();
        p.cards[d.h] = d.score; p.strokes[d.h] = d.score; p.dist[d.h] = 0; p.lastAt = at; S.turnSince = at;
        if (groupHole() > before) honourFor(before);
        break; }
      case 'skip': { const q = P(d.account); q.skip = { h: d.h, s: d.s, base: Object.fromEntries(active().map(o => [o.account, o.strokes[d.h] || 0])) }; S.turnSince = at; break; }
      case 'react': if (p) { S.reacts.push({ account: e.account, r: d.r, at: e.rt || 0 }); if (S.reacts.length > 20) S.reacts.shift(); } break;   // rt: when this device heard it (old ones replayed on a load don't pop up)
      default: break;
    }
    return quiet ? 'ok' : 'ok';
  }
  const anyShotOn = h => [...S.players.values()].some(q => (q.strokes[h] || 0) > 0);
  // the honour on the next tee: the lowest score on the hole just finished first, ties keeping the order they had
  function honourFor(h) {
    const prev = S.honour.length ? S.honour : active().map(q => q.account);
    const rank = acc => { const s = P(acc).cards[h]; return s == null ? 99 : s; };
    S.honour = prev.slice().sort((a, b) => rank(a) - rank(b) || prev.indexOf(a) - prev.indexOf(b));
  }

  // whose turn it is (take turns), or null: on the tee in honour order, then farthest from the hole; a player the host
  // skipped goes after the others until they hit
  function turn() {
    if (!S.room || S.room.state !== 'playing' || S.room.play !== 'turns') return null;
    const h = groupHole(); if (h >= S.holes) return null;
    const left = active().filter(p => holeOf(p) === h);
    if (!left.length) return null;
    const order = S.honour.length ? S.honour : left.map(p => p.account);
    const pos = acc => { const i = order.indexOf(acc); return i < 0 ? 50 + (P(acc).seat || 0) : i; };
    // skipped: until each of the others still on the hole has hit once since the skip (or until they hit themselves)
    const skipped = p => p.skip && p.skip.h === h && p.skip.s === (p.strokes[h] || 0)
      && left.some(o => o !== p && (o.strokes[h] || 0) <= (p.skip.base[o.account] || 0));
    const onTee = left.filter(p => !(p.strokes[h] > 0));
    if (onTee.length) return onTee.sort((a, b) => (skipped(a) - skipped(b)) || pos(a.account) - pos(b.account))[0].account;
    const pool = left.some(p => !skipped(p)) ? left.filter(p => !skipped(p)) : left;
    return pool.slice().sort((a, b) => (b.dist[h] ?? 0) - (a.dist[h] ?? 0) || pos(a.account) - pos(b.account))[0].account;
  }
  // together: who a player is waiting for before they can tee off on hole h (they finished h - 1)
  function waitingFor(h) {
    if (h <= 0) return [];
    return active().filter(p => holeOf(p) < h && (p.from || 0) < h);
  }
  const mayStart = h => waitingFor(h).length === 0;
  // a player up for two minutes without a shot (the host's skip or drop)
  function idle(now) {
    const t = turn(); if (!t || t === S.me) return null;
    return now - Math.max(S.turnSince, P(t).lastAt || 0) >= IDLE_MS ? t : null;
  }
  const finished = () => active().length > 0 && active().every(p => holeOf(p) >= S.holes);
  const totals = acc => { const p = P(acc); let tot = 0, n = 0; for (const s of p.cards) if (s != null) { tot += s; n++; } return { tot, n }; };

  return {
    S, load, apply, snapshot, turn, waitingFor, mayStart, idle, finished, totals,
    active, holeOf: acc => holeOf(P(acc)), groupHole, player: acc => S.players.get(acc) || null,
    get seq() { return S.seq; }, get room() { return S.room; },
    get mine() { return S.players.get(S.me) || null; },
    get isHost() { return !!(S.room && S.room.host === S.me); },
    others() { return active().filter(p => p.account !== S.me); },
    recentReacts(now, ms = 3500) { return S.reacts.filter(r => now - r.at < ms); },
  };
}

// what a course page needs from the room's settings: the seed's conditions, wind, pins and rolls (the course's signature
// conditions, so everyone plays the same air; the setup screen isn't shown in a room)
export function courseSettings(settings, { signature, rollWind, rollPicks, rolls, holes }) {
  const rand = seeded(settings && settings.seed);
  const cond = { ...signature };
  const windRoll = rollWind(cond, rand);
  const pinPick = holes.map(h => (h.green && h.green.pins ? Math.floor(rand() * h.green.pins.length) : 0));
  const picks = rollPicks(rolls, rand);
  return { cond, windRoll, pinPick, picks };
}

// the farthest-first distance a lie reports: metres to the pin on the flat
export const distTo = (ball, pin) => Math.hypot(pin[0] - ball[0], pin[2] - ball[2]);
// a path cut down to at most n points (the first and last kept), rounded to 0.1 m, for the 'shot' event
export function thinPath(pts, n = 48) {
  if (!pts || !pts.length) return [];
  const out = [], step = Math.max(1, (pts.length - 1) / (n - 1));
  for (let i = 0; i < pts.length - 0.5; i += step) out.push(pts[Math.round(i)]);
  if (out[out.length - 1] !== pts[pts.length - 1]) out.push(pts[pts.length - 1]);
  return out.slice(0, n).map(p => p.map(v => Math.round(v * 10) / 10));
}
