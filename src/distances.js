// How far a player hits each club (the profiles brief, claude/brief-profiles-stage1.md; Rhys's picks of 11 December
// 2026). Pure: shots and the stock carries are passed in, so it runs in node.
//
//   carryFor(player, club, { shots })  -> { carry, source, factor, n, level }
//     carry   yards, flat ground, still air, 72°F at sea level
//     source  'stock' (no player or no level: the tour table), 'level' (the level's estimate), 'data' (the
//             player's own shots set it, directly or through the scale of their other clubs)
//     factor  carry / the stock carry (what play data records as ask.scale.factor)
//     n       the player's practice shots with this club
//
// The rules:
// - A level's estimate for a club is the stock carry scaled by one factor for the whole bag: the level's driver carry
//   over the stock driver carry. That single factor is Claude's simplification, not Rhys's pick: check it against a
//   short hitter's real gapping once there is data (shorter hitters lose proportionally more with long irons).
// - Clubs with no data are scaled from the clubs that have it: the median, over clubs with MEASURED or more shots, of
//   the player's carry over the level's estimate (measured clubs running 6% over means unmeasured ones are estimated
//   6% over too).
// - Real data takes over quietly: a club's carry blends from that estimate to the player's own median carry, a
//   BLEND_SHOTS-th more for each shot, fully their own at BLEND_SHOTS (8) shots.
// - Only practice shots count (the Range and Coaching, flat lie, still air: My game's Bag), the last 40 a club.
import { simulate } from './physics.js';
import { CLUBS, canonClub, clubById } from './world/clubs.js';
import { levelOf } from './profiles.js';

export const BLEND_SHOTS = 8;
export const MEASURED = 3;     // shots before a club's numbers scale the clubs with none
export const PER_CLUB = 40;
const M_PER_YD = 0.9144;

const stockCache = new Map();
// the tour table's full-swing carry for a club, yards (the physics, flat ground, still air, 72°F, sea level)
export function stockCarry(id) {
  const c = clubById(id); if (!c) return null;
  if (!stockCache.has(c.id)) {
    let v = null;
    try { v = simulate({ Speed: c.Speed, VLA: c.VLA, HLA: 0, TotalSpin: c.TotalSpin, SpinAxis: 0 }, { groundAt: () => 0, flightOnly: true }).carry / M_PER_YD; } catch (e) { v = null; }
    stockCache.set(c.id, v);
  }
  return stockCache.get(c.id);
}

const median = a => { const b = a.filter(Number.isFinite).sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2) : null; };
// the player's practice shots, by club: { median carry, n } (the shots passed should already be the player's own)
export function measuredCarries(shots = []) {
  const m = new Map();
  for (const s of shots) {
    if (!s || !s.practice || s.live === false || s.guest || !s.result || !Number.isFinite(s.result.carry) || s.result.cond) continue;
    const c = canonClub(s.club); if (!c) continue;
    if (!m.has(c)) m.set(c, []);
    m.get(c).push(s.result.carry);
  }
  const out = new Map();
  for (const [c, a] of m) { const last = a.slice(-PER_CLUB); out.set(c, { carry: median(last), n: a.length }); }
  return out;
}

// the level's estimate for a club: stock × (level driver ÷ stock driver)
export function levelCarry(level, club, stock = stockCarry) {
  const L = levelOf(level); const s = stock(club);
  if (!L || !Number.isFinite(s)) return s;
  return s * (L.driver / stock('DR'));
}

// the median ratio of the player's measured clubs to the level's estimate (1 with none measured)
export function dataRatio(player, measured, stock = stockCarry) {
  const r = [];
  for (const [c, m] of measured) { if (m.n < MEASURED) continue; const e = levelCarry(player.level, c, stock); if (e > 0 && m.carry > 0) r.push(m.carry / e); }
  return r.length ? median(r) : null;
}

export function carryFor(player, club, { shots = [], measured = null, stock = stockCarry } = {}) {
  const id = canonClub(club), st = stock(id);
  if (!player || !levelOf(player.level)) return { carry: st, source: 'stock', factor: 1, n: 0, level: null };
  const M = measured || measuredCarries(shots);
  const ratio = dataRatio(player, M, stock), est = levelCarry(player.level, id, stock) * (ratio || 1);
  const own = M.get(id), n = own ? own.n : 0, w = Math.min(n, BLEND_SHOTS) / BLEND_SHOTS;
  const carry = own && Number.isFinite(own.carry) ? est + (own.carry - est) * w : est;
  return { carry, source: n > 0 || ratio ? 'data' : 'level', factor: st > 0 ? carry / st : 1, n, level: player.level };
}

// one factor for a player across their bag (the median of each club's carry over its stock carry): what a mini
// game would scale its target distances by. Not used by any game yet (a tuning decision per game).
export function scaleFor(player, { shots = [], stock = stockCarry } = {}) {
  if (!player || !levelOf(player.level)) return { factor: 1, source: 'stock', level: null };
  const M = measuredCarries(shots), bag = (player.bag && player.bag.length ? player.bag : CLUBS.map(c => c.id));
  const f = bag.map(id => carryFor(player, id, { measured: M, stock }));
  return { factor: median(f.map(x => x.factor)) || 1, source: f.some(x => x.source === 'data') ? 'data' : 'level', level: player.level };
}

// a tee-suggestion driver total for a player with no drives: the level's driver carry plus a typical run
export const levelDriveTotal = level => { const L = levelOf(level); return L ? Math.round(L.driver * 1.09) : null; };
