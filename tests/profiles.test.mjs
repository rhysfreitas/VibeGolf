// Player profiles, stage 1 (claude/brief-profiles-stage1.md): the store, the migration of a device's records to its
// first profile, carryFor (the level's estimate, the blend over 8 shots, unmeasured clubs scaled from measured ones),
// the full club list and the old ids, and the recorder's player stamp.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createProfiles, LEVELS, levelOf } from '../src/profiles.js';
import { carryFor, levelCarry, stockCarry, BLEND_SHOTS, scaleFor, measuredCarries } from '../src/distances.js';
import { CLUBS, canonClub, clubIndex, DEFAULT_BAG, LEVEL_BAGS, cleanBag, bagSummary, BAG_MAX, fillClubTable } from '../src/world/clubs.js';
import { createRecorder } from '../src/recorder.js';
import { bagStats } from '../src/mygame/stats.js';
import { CLUB_REF } from '../src/coach/windows.js';
import { CLUB_DELIVERY } from '../src/range/shot-detail.js';
import { clubShort, clubKind } from '../src/shot-pictures.js';

const mem = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m }; };
let n = 0; const ids = () => `uuid-${++n}`;

test('the profile store: add, update, active, versioned under its own key, updated on every change', () => {
  const storage = mem(); let t = 1000;
  const P = createProfiles({ storage, now: () => t, uuid: ids, device: {} });
  assert.equal(P.current(), null, 'no profiles: nobody');
  const { profile: a, first } = P.add({ name: '  Rhys  ', level: 'long' });
  assert.ok(first); assert.equal(a.name, 'Rhys'); assert.equal(a.level, 'long'); assert.deepEqual(a.bag, DEFAULT_BAG); assert.equal(a.tees, 'suggested');
  assert.equal(P.current().id, a.id, 'the first profile is active');
  t = 2000; const { profile: b } = P.add({ name: 'Sam', level: 'average', lefty: true });
  assert.equal(P.current().id, a.id, 'a second profile does not take over');
  assert.deepEqual(b.bag, LEVEL_BAGS.average); assert.equal(b.lefty, true);
  t = 3000; P.update(b.id, { picsDetail: true, tees: 2, bag: ['DR', '7i', 'HY', 'nope', 'GW'] });
  assert.equal(P.get(b.id).updated, 3000); assert.deepEqual(P.get(b.id).bag, ['DR', '3H', '7i', '52°'], 'bag cleaned, old ids mapped, in bag order');
  assert.equal(P.get(b.id).tees, 2);
  P.setActive(b.id); assert.equal(P.current().id, b.id);
  const s = JSON.parse(storage.getItem('vibegolf.players.v1'));
  assert.equal(s.v, 1); assert.equal(s.profiles.length, 2); assert.equal(s.active, b.id); assert.equal(s.updated, 3000);
  // a fresh instance reads it back
  const P2 = createProfiles({ storage, uuid: ids }); assert.equal(P2.players.length, 2); assert.equal(P2.current().name, 'Sam');
  assert.ok(P.remove(b.id)); assert.equal(P.current().id, a.id, 'removing the active one falls back');
});

test('five levels by driver carry', () => {
  assert.deepEqual(LEVELS.map(l => [l.id, l.driver]), [['junior', 120], ['short', 170], ['average', 215], ['long', 255], ['tour', 285]]);
});

test('a guest: a level and a hand, this session only, no id; the line-up and turn order', () => {
  const storage = mem(), session = mem();
  const P = createProfiles({ storage, session, uuid: ids });
  const { profile: a } = P.add({ name: 'Rhys', level: 'long' }); const { profile: b } = P.add({ name: 'Mia', level: 'junior' });
  P.setGuest({ level: 'short', lefty: true });
  assert.equal(P.current().kind, 'guest'); assert.equal(P.current().id, null); assert.equal(P.current().lefty, true);
  assert.deepEqual(P.stampOf(), { id: 'guest', guest: { level: 'short', lefty: true }, level: 'short', hand: 'L' });
  assert.equal(storage.getItem('vibegolf.guest.v1'), null, 'nothing about the guest in the household');
  assert.equal(createProfiles({ storage, session: mem(), uuid: ids }).current().id, a.id, 'a new session: the guest is gone');
  P.setActive(b.id); assert.equal(P.current().id, b.id, 'picking a profile steps the guest aside');
  const L = P.startLineup([{ kind: 'profile', id: a.id, tee: 'hawk' }, { kind: 'guest', level: 'average' }, { kind: 'profile', id: b.id }]);
  assert.deepEqual(L.entries.map(e => e.name), ['Rhys', 'Guest', 'Mia']);
  assert.equal(P.current().id, a.id); assert.equal(L.current().tee, 'hawk');
  L.next(); assert.equal(P.current().kind, 'guest'); assert.equal(P.stampOf().id, 'guest');
  L.next(); assert.equal(P.current().id, b.id); L.next(); assert.equal(P.current().id, a.id, 'turns wrap');
  P.endLineup(); assert.equal(P.current().id, b.id);
});

test('migration: the first profile inherits the device hand and shot view, and takes the device records', () => {
  const storage = mem();
  const R = createRecorder({ storage, stamp: () => ({ player: 'd-abc12345' }) });
  R.capture({ Speed: 120, VLA: 16, HLA: 0, TotalSpin: 7000, SpinAxis: 0 }, { club: 'GW' });
  R.capture({ Speed: 120, VLA: 16, HLA: 0, TotalSpin: 7000, SpinAxis: 0 }, { club: '7i' });
  R.round({ kind: 'round', rid: 'r1' });
  const old = JSON.parse(storage.getItem('vibegolf.sessions.v1')); old.sessions[0].shots[0].player = undefined; storage.setItem('vibegolf.sessions.v1', JSON.stringify(old));
  const R2 = createRecorder({ storage, stamp: () => ({}) });
  const P = createProfiles({ storage, uuid: ids, device: { lefty: true, picsDetail: true } });
  const { profile, first } = P.add({ name: 'Rhys', level: 'long' });
  assert.ok(first); assert.equal(profile.lefty, true, 'the old Left-handed switch'); assert.equal(profile.picsDetail, true, 'the old Detailed switch');
  const moved = R2.reassign(pid => !pid || /^d-/.test(pid), profile.id);
  assert.equal(moved, 3, 'two shots (one recorded before play data, with no player) and the round');
  assert.equal(R2.shotsOf(profile.id).length, 2);
  assert.equal(P.add({ name: 'Sam' }).profile.lefty, false, 'later profiles start right-handed');
});

test('the recorder stamps the player, or a guest (guest: true, guestOf: { level, lefty }) feeding nobody', () => {
  let who = { player: 'p-1' };
  const R = createRecorder({ storage: mem(), stamp: () => who });
  const id1 = R.capture({ Speed: 120, VLA: 16, HLA: 0, TotalSpin: 7000, SpinAxis: 0 }, { club: '7i' });
  who = { player: null, guest: { level: 'short', lefty: false } };
  const id2 = R.capture({ Speed: 120, VLA: 16, HLA: 0, TotalSpin: 7000, SpinAxis: 0 }, { club: '7i' });
  assert.equal(R.get(id1).player, 'p-1'); assert.equal(R.get(id1).guest, undefined);
  assert.equal(R.get(id2).player, null); assert.equal(R.get(id2).guest, true); assert.deepEqual(R.get(id2).guestOf, { level: 'short', lefty: false });
  assert.equal(R.shotsOf('p-1').length, 1);
  assert.equal(R.reassign(() => true, 'x'), 1, 'guest records are never reassigned');
});

test('the full club list and the old ids', () => {
  assert.deepEqual(CLUBS.map(c => c.id), ['DR', '3W', '5W', '7W', '2H', '3H', '4H', '5H', '2i', '3i', '4i', '5i', '6i', '7i', '8i', '9i', 'PW', '50°', '52°', '54°', '56°', '58°', '60°']);
  assert.equal(canonClub('HY'), '3H'); assert.equal(canonClub('GW'), '52°'); assert.equal(canonClub('SW'), '56°'); assert.equal(canonClub('LW'), '60°'); assert.equal(canonClub('7i'), '7i');
  assert.equal(clubIndex('SW'), clubIndex('56°'));
  // carries fall through each group in order (woods, hybrids, irons, wedges)
  for (const g of ['wood', 'hybrid', 'iron', 'wedge']) { const c = CLUBS.filter(x => x.group === g).map(x => stockCarry(x.id)); for (let i = 1; i < c.length; i++) assert.ok(c[i] < c[i - 1], `${g} ${i}`); }
  // every table keyed by club has every club and the old ids
  for (const T of [CLUB_REF, CLUB_DELIVERY]) for (const id of [...CLUBS.map(c => c.id), 'HY', 'GW', 'SW', 'LW']) assert.ok(T[id], id);
  assert.equal(clubShort('52° wedge'), '52°'); assert.equal(clubShort('4 hybrid'), '4H'); assert.equal(clubKind('54°'), 'wedge');
  assert.equal(cleanBag(CLUBS.map(c => c.id)).length, BAG_MAX, 'at most 14');
  assert.equal(bagSummary(DEFAULT_BAG), 'DR 3W 5W 3H 4i–9i PW 52° 56° 60°');
  const t = fillClubTable({ DR: { a: 10 }, PW: { a: 2 } }); assert.equal(t['7i'].a, 6, 'between its neighbours');
});

test('My game reads shots under the old ids as their new names', () => {
  const s = (club, carry) => ({ club, practice: true, live: true, result: { carry, total: carry + 5, offline: 0 }, ball: { Speed: 90, VLA: 25, TotalSpin: 9000 } });
  const rows = bagStats([s('GW', 120), s('52°', 122), s('GW', 121)]);
  assert.equal(rows.length, 1); assert.equal(rows[0].club, '52°'); assert.equal(rows[0].n, 3);
});

const practice = (club, carry, k = 1) => Array.from({ length: k }, () => ({ club, practice: true, live: true, result: { carry, total: carry }, ball: { Speed: 100 } }));
test('carryFor: stock with no player, the level estimate, the blend at 0, 4 and 8 shots', () => {
  const st = stockCarry('7i');
  assert.equal(carryFor(null, '7i').source, 'stock'); assert.equal(carryFor(null, '7i').carry, st);
  const p = { level: 'short' }, est = levelCarry('short', '7i');
  assert.ok(Math.abs(est - st * 170 / stockCarry('DR')) < 1e-9, 'one factor: level driver over stock driver');
  const c0 = carryFor(p, '7i'); assert.equal(c0.source, 'level'); assert.equal(c0.carry, est); assert.ok(Math.abs(c0.factor - est / st) < 1e-9);
  const own = est + 40;
  // 4 shots: halfway (the ratio of measured clubs counts once a club has 3, so compare against that scaled start)
  const four = carryFor(p, '7i', { shots: practice('7i', own, 4) });
  const scaled = est * (own / est);  // the club's own shots set the ratio too
  assert.equal(four.source, 'data'); assert.equal(four.n, 4);
  assert.ok(Math.abs(four.carry - (scaled + (own - scaled) * 4 / BLEND_SHOTS)) < 1e-6);
  const eight = carryFor(p, '7i', { shots: practice('7i', own, 8) }); assert.ok(Math.abs(eight.carry - own) < 1e-9, 'fully their own at 8');
  // two shots: not yet measured enough to scale others, blended a quarter of the way
  const two = carryFor(p, '7i', { shots: practice('7i', own, 2) }); assert.ok(Math.abs(two.carry - (est + (own - est) * 2 / 8)) < 1e-9);
});

test('carryFor: clubs with no data scale with the measured ones (6% over means 6% over)', () => {
  const p = { level: 'average' };
  const shots = [...practice('7i', levelCarry('average', '7i') * 1.06, 10), ...practice('5i', levelCarry('average', '5i') * 1.06, 10)];
  const pw = carryFor(p, 'PW', { shots });
  assert.equal(pw.source, 'data'); assert.equal(pw.n, 0);
  assert.ok(Math.abs(pw.carry / levelCarry('average', 'PW') - 1.06) < 1e-9);
  const sc = scaleFor({ level: 'average', bag: ['7i', 'PW'] }, { shots });
  assert.equal(sc.source, 'data'); assert.ok(sc.factor < 1, 'an Average hitter is short of tour');
  assert.equal(measuredCarries([...practice('7i', 150, 2), { ...practice('7i', 150)[0], guest: { level: 'short' } }]).get('7i').n, 2, 'guest shots feed nobody');
  assert.ok(levelOf('tour') && !levelOf('pro'));
});

import { packRound, readRound, doneScores, nextOpen } from '../src/course/round-save.js';
test('a round of several players saves and resumes: who, each card, whose turn; a hole is done when everyone has a score', () => {
  const cards = [[4, 5, null], [5, null, null]];
  assert.deepEqual(doneScores(cards, 3), [4, null, null]);
  assert.equal(nextOpen(doneScores(cards, 3), 0, 3), 1, 'hole 2 is still open: the second player has not played it');
  const base = { courseId: 'aerie', cond: { tee: 'hawk' }, windRoll: { mph: 5, holes: [0, 0, 0] }, pinPick: [0, 0, 0], holeIdx: 1, strokes: 2, ball: [1, 2, 3], lie: 'fairway', holed: false };
  const players = [{ kind: 'profile', id: 'p-1', name: 'Rhys', tee: 'hawk' }, { kind: 'guest', level: 'short', lefty: true, name: 'Guest', tee: 'wren' }];
  const packed = packRound({ ...base, scores: doneScores(cards, 3), players, cards, turn: 1 }, 1000);
  assert.deepEqual(packed.players, [{ kind: 'profile', id: 'p-1', tee: 'hawk' }, { kind: 'guest', level: 'short', lefty: true, tee: 'wren' }], 'never a name');
  assert.deepEqual(packed.cards, cards); assert.equal(packed.turn, 1);
  const r = readRound(JSON.stringify(packed), { id: 'aerie', holes: 3, teeIds: ['hawk', 'wren'] }, 2000);
  assert.ok(r); assert.equal(r.turn, 1); assert.deepEqual(r.cards, cards);
  assert.equal(packRound({ ...base, scores: [4], players: [players[0]], cards: [[4]] }).players, undefined, 'one player saves as before');
  assert.equal(readRound(JSON.stringify({ ...packed, cards: [[1]] }), { id: 'aerie', holes: 3, teeIds: ['hawk'] }, 2000), null, 'cards must match the players');
});
