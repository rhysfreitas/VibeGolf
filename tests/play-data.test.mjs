// Play data (claude/brief-play-data.md): the stamp, the fair rule, the recorder's game and round records, the upload
// sink's queue, each mini game's ask and outcome, the course play log, the design targets and the report tool.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { simulate } from '../src/physics.js';
import { createRecorder, MAX_SHOTS, backfill } from '../src/recorder.js';
import { supabaseTransport, request } from '../src/telemetry/supabase.js';
import { fnv, buildOf, repoPath, deviceOf, deployOf, bandOf, judgeFair, isPartial, FAIR_MIN } from '../src/telemetry/stamp.js';
import { createSink, registerTransport } from '../src/telemetry/sink.js';
import { deviceId } from '../src/telemetry/player.js';
import { courseTune, COURSE_TUNES } from '../src/telemetry/tunes.js';
import * as PD from '../src/minigames/play-data.js';
import * as SI from '../src/minigames/shape-it-logic.js';
import * as BL from '../src/minigames/bowling-logic.js';
import * as WL from '../src/minigames/wedge-logic.js';
import * as H from '../src/minigames/horse-logic.js';
import * as CB from '../src/minigames/carnival-logic.js';
import * as GL from '../src/minigames/gallery-logic.js';
import * as GS from '../src/minigames/gallery/backwoods.js';
import { toolBall } from '../src/minigames/aim.js';
import * as TR from '../src/minigames/trouble-logic.js';
import * as TG from '../src/minigames/trouble/greenkeeper.js';
import * as DBY from '../src/minigames/derby-logic.js';
import * as CDU from '../src/minigames/cannon-duel-logic.js';
import * as IH from '../src/minigames/island-logic.js';
import { TARGETS, MIN_FAIR } from '../src/minigames/targets.js';
import { createPlayLog, hazardOf } from '../src/course/play-log.js';
import { withTable } from '../tools/tuning/targets-doc.mjs';
import { report, readRecords, pageFiles } from '../tools/tuning/report.mjs';

const mem = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m }; };
const ball = (extra = {}) => ({ Speed: 120, VLA: 16.3, HLA: 0.5, TotalSpin: 7097, SpinAxis: 1, ...extra });
// nothing in a record may be undefined (it would vanish from the JSON and the review couldn't tell "not measured")
function noUndefined(o, at = 'record') {
  if (o === undefined) assert.fail(`${at} is undefined`);
  if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) noUndefined(v, `${at}.${k}`);
}

test('the stamp: build fingerprints, device, deploy', () => {
  assert.equal(fnv(''), '811c9dc5'); assert.equal(fnv('a'), 'e40c292c');
  const a = buildOf([{ path: 'src/physics.js', text: 'x' }, { path: 'src/minigames/kit.js', text: 'y' }]);
  assert.equal(a, buildOf([{ path: 'src/minigames/kit.js', text: 'y' }, { path: './src/physics.js', text: 'x\r\n'.trimEnd() }]), 'order and ./ do not matter');
  assert.notEqual(a, buildOf([{ path: 'src/physics.js', text: 'x2' }, { path: 'src/minigames/kit.js', text: 'y' }]));
  assert.equal(buildOf([]), null);
  assert.equal(repoPath('https://rhysfreitas.github.io/VibeGolf/src/minigames/kit.js?v=1'), 'src/minigames/kit.js');
  assert.equal(repoPath('vibegolf://game/src/course/aerie.js'), 'src/course/aerie.js');
  assert.deepEqual(deviceOf({ ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) AppleWebKit Bluefy/3 Safari/604' }), { kind: 'phone', shell: 'browser', browser: 'bluefy' });
  assert.deepEqual(deviceOf({ ua: 'Mozilla/5.0 (Windows NT 10.0) Chrome/120 Electron/30 Safari/537', app: true }), { kind: 'pc', shell: 'app', browser: 'electron' });
  assert.equal(deviceOf({ ua: 'Mozilla/5.0 (Macintosh) Safari/605', maxTouch: 5 }).kind, 'tablet');
  assert.equal(deviceOf({ ua: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/120 Mobile Safari/537', standalone: true }).shell, 'installed');
  assert.equal(deployOf({ appSha: 'abcdef123456' }), 'app:abcdef1');
  assert.equal(deployOf({ lastModified: 'Fri, 11 Dec 2026 19:52:00 GMT', loadedAt: Date.parse('2026-12-11T20:30:00Z') }), 'site:2026-12-11T19:52Z');
  assert.equal(deployOf({ lastModified: new Date(1e12).toUTCString(), loadedAt: 1e12 + 500 }), null, 'no header: the page time is "now"');
  const s = mem(), id = deviceId(s); assert.match(id, /^d-[a-z0-9]{16}$/); assert.equal(deviceId(s), id, 'one id a device');
  assert.equal(courseTune('aerie'), 2); assert.equal(courseTune('nowhere'), 1); assert.ok(Object.keys(COURSE_TUNES).length >= 13);
});

// a recorder with Bag shots for the 7 iron: carries 150..157, speeds 118..125
function withBag(n = 10, extra = {}) {
  let t = 1e12; const rec = createRecorder({ storage: mem(), now: () => (t += 1000), stamp: () => ({ player: 'd-test0001', build: 'abcd1234', device: { kind: 'phone', shell: 'browser', browser: 'bluefy' } }), carryOf: b => b.carry ?? 150 + (b.Speed - 118), ...extra });
  rec.setContext({ mode: 'range', club: () => '7i' });
  for (let i = 0; i < n; i++) { const s = ball({ Speed: 118 + (i % 8) }); rec.capture(s); rec.result(s, { carry: 150 + (i % 8), total: 160 }); }
  return rec;
}

test('the fair rule: the middle 80% of this player\'s Bag for the club, null under 8 shots or with no club', () => {
  assert.equal(FAIR_MIN, 8);
  const few = withBag(5); few.setContext({ mode: 'game', club: () => '7i' });
  assert.equal(few.get(few.capture(ball({ Speed: 121 }))).fair, null, 'fewer than 8 Bag shots');
  const rec = withBag(16), shots = rec.shots;
  const band = bandOf(shots, '7i', 'd-test0001');
  assert.ok(band.speed[0] > 118 && band.speed[1] < 125 && band.typical > 150);
  assert.equal(judgeFair(band, { speed: 121.5, carry: 153 }), true);
  assert.equal(judgeFair(band, { speed: 108, carry: 140 }), false, 'a mishit');
  assert.equal(judgeFair(null, { speed: 121 }), null);
  assert.equal(isPartial(band, 100), true); assert.equal(isPartial(band, 150), false);
  assert.equal(bandOf(shots, '7i', 'd-someoneelse'), null, 'another player\'s Bag is theirs');
  rec.setContext({ mode: 'game', club: () => '7i', tune: 3 });
  const ok = rec.get(rec.capture(ball({ Speed: 121.5 }))), bad = rec.get(rec.capture(ball({ Speed: 100 })));
  assert.equal(ok.fair, true); assert.equal(bad.fair, false); assert.equal(ok.tune, 3);
  rec.setContext({ club: () => null }); assert.equal(rec.get(rec.capture(ball())).fair, null, 'no club, no judgement');
  rec.setContext({ club: () => '7i', fair: false }); assert.equal(rec.get(rec.capture(ball({ Speed: 121.5 }))).fair, null, 'a game exempt from bag tracking');
});

test('every record carries the stamp; game asks and outcomes join the shot; a partial swing is not judged', () => {
  const rec = withBag(16); rec.setContext({ mode: 'game', club: () => '7i', tune: 2 });
  const s = ball({ Speed: 121.5 }); rec.capture(s);
  const r = rec.get(rec.idOf(s));
  assert.equal(r.player, 'd-test0001'); assert.equal(r.build, 'abcd1234'); assert.equal(r.device.kind, 'phone'); assert.equal(r.live, true); assert.equal(r.fair, true);
  rec.game(s, { game: 'shape-it', difficulty: 'amateur', seat: 1, round: 'shape-it.x', tune: 2, ask: { shape: 'draw', yd: 150 }, outcome: { hit: false, reason: 'short' } });
  assert.deepEqual(rec.get(r.id).game, { game: 'shape-it', difficulty: 'amateur', seat: 1, round: 'shape-it.x', ask: { shape: 'draw', yd: 150 }, outcome: { hit: false, reason: 'short' } });
  assert.equal(rec.get(r.id).fair, true);
  const p = ball({ Speed: 121 }); rec.capture(p); rec.game(p, { game: 'wedge-ladder', ask: { yd: 60 }, outcome: { hit: true } });
  assert.equal(rec.get(rec.idOf(p)).fair, null); assert.equal(rec.get(rec.idOf(p)).fairWhy, 'partial');
  const pid = rec.putt({ source: 'sim', distFt: 10 }); assert.equal(rec.get(pid).player, 'd-test0001');
  const rid = rec.round({ kind: 'round', mode: 'game', rid: 'shape-it.r1', game: 'shape-it', score: 900, finished: false });
  assert.equal(rec.get(rid).player, 'd-test0001'); assert.equal(rec.get(rid).tune, 2);
});

test('round records: in the session\'s rounds, rewritten by rid, never counted against the shot cap', () => {
  let t = 1e12; const store = mem(), rec = createRecorder({ storage: store, now: () => (t += 1000) });
  rec.setContext({ mode: 'game', club: () => '7i' });
  rec.capture(ball());
  const a = rec.round({ kind: 'round', rid: 'g.1', game: 'golf-bowling', finished: false, quit: { shot: 3 } });
  const b = rec.round({ kind: 'round', rid: 'g.1', game: 'golf-bowling', finished: true, score: 131, feel: 'right' });
  assert.equal(a, b, 'the same record'); assert.equal(rec.rounds.length, 1); assert.equal(rec.rounds[0].finished, true); assert.equal(rec.rounds[0].feel, 'right');
  assert.equal(rec.shots.length, 1, 'rounds are not shots');
  rec.round({ kind: 'hole', mode: 'course', rid: 'c.1.h1', score: 4 });
  assert.equal(rec.rounds.length, 2);
  // survives a reload, exports and imports with its session
  const again = createRecorder({ storage: store, now: () => t });
  assert.equal(again.rounds.length, 2);
  const file = again.exportJSON(), other = createRecorder({ storage: mem(), now: () => t });
  assert.equal(other.importJSON(file).added, 2, 'the game session and the course one'); assert.equal(other.rounds.length, 2);
  // rounds never push shots out: a store full of rounds keeps every shot under the cap
  for (let i = 0; i < MAX_SHOTS; i++) rec.round({ kind: 'hole', rid: `h${i}` });
  assert.equal(rec.shots.length, 1);
});

test('old sessions (before play data) still load, export and import by session id', () => {
  const old = { v: 1, sessions: [{ id: 'sabc', start: 1e12, mode: 'range', page: 'range', shots: [{ id: 'sabc.1', t: 1e12, club: '7i', mode: 'range', practice: true, live: true, ball: ball(), result: { carry: 150 } }] }] };
  const store = mem(); store.setItem('vibegolf.sessions.v1', JSON.stringify(old));
  const rec = createRecorder({ storage: store, now: () => 2e12 });
  assert.equal(rec.shots.length, 1); assert.deepEqual(rec.rounds, []);
  const b = createRecorder({ storage: mem(), now: () => 2e12 });
  assert.deepEqual(b.importJSON(rec.exportJSON()), { added: 1, shots: 1, skipped: 0 });
  assert.deepEqual(b.importJSON(rec.exportJSON()), { added: 0, shots: 0, skipped: 1 });
});

test('the sink: a queue of ids that survives a reload, retries, respects the share switch, never sends simulated records', async () => {
  const store = mem(), recs = new Map(), get = id => recs.get(id) || null, later = [];
  const r = (id, live = true) => { const x = { id, t: 1, live }; recs.set(id, x); return x; };
  // none: nothing queued
  const none = createSink({ storage: store, transport: 'none', getRecord: get });
  assert.equal(none.send([r('a')]), 0); assert.equal(none.pending, 0);
  // a transport that fails, then works
  let up = false; const got = [];
  registerTransport('test', { deliver: async list => { if (!up) return false; got.push(...list.map(x => x.id)); return true; } });
  const s = createSink({ storage: store, transport: 'test', getRecord: get, schedule: (f, ms) => later.push([f, ms]) });
  s.send([r('a'), r('b'), r('a'), r('sim', false)]);
  await new Promise(res => setTimeout(res, 0));
  assert.deepEqual(s.pendingIds(), ['a', 'b'], 'deduped, simulated left out');
  assert.equal(later.at(-1)[1], 2000, 'a retry is scheduled');
  // a reload keeps the queue
  const s2 = createSink({ storage: store, transport: 'test', getRecord: get, schedule: () => 0 });
  assert.deepEqual(s2.pendingIds(), ['a', 'b']);
  up = true; assert.equal(await s2.flush(), true); assert.deepEqual(got, ['a', 'b']); assert.equal(s2.pending, 0);
  // share off: nothing goes in
  const off = createSink({ storage: mem(), transport: 'test', share: () => false, getRecord: get });
  assert.equal(off.send([r('c')]), 0); assert.equal(off.pending, 0);
  // the file sink: queued until exported, then empty
  let sent = 0;
  const f = createSink({ storage: mem(), transport: 'file', getRecord: get, onSent: x => { sent = x.length; } });
  f.send([r('d'), r('e')]); assert.equal(f.pending, 2);
  const out = f.exportFile(); assert.equal(out.n, 2); assert.equal(JSON.parse(out.json).kind, 'play-data'); assert.equal(f.pending, 0); assert.equal(sent, 2);
});

test('the recorder hands every record to the sink as it is written and changes, and keeps unsent sessions', () => {
  let t = 1e12; const sentIds = [];
  const rec = createRecorder({ storage: mem(), now: () => (t += 1000) });
  rec.setSink({ send: list => sentIds.push(...list.map(x => x.id)), kind: 'test' });
  rec.setContext({ mode: 'game', club: () => '7i' });
  const s = ball(); rec.capture(s); rec.game(s, { game: 'shape-it', ask: {}, outcome: {} });
  rec.round({ kind: 'round', rid: 'x' }); rec.putt({ source: 'sim' });
  assert.equal(sentIds.length, 4); assert.equal(sentIds[0], sentIds[1], 'the shot again once its outcome joined');
  rec.markSent(t); assert.equal(rec.sentAt, t);
});

/* ---------- each mini game's ask and outcome ---------- */
const flat = b => simulate(b, { groundAt: () => 0 });
function checkRecord(game, { ask, outcome }) {
  noUndefined(ask, `${game}.ask`); noUndefined(outcome, `${game}.outcome`);
  assert.equal(typeof outcome.hit, 'boolean', `${game}: hit`);
  if (!outcome.hit || outcome.reason) assert.ok(outcome.reason === null || PD.REASONS[game].includes(outcome.reason), `${game}: reason ${outcome.reason}`);
  assert.ok(ask.yd === null || isFinite(ask.yd), `${game}: yd`);
}

test('Shape It: per gate through, offset, reached; a short miss on the last gate reads "short"', () => {
  const diff = SI.DIFFICULTIES[1], club = SI.CLUBS[SI.clubIndex('7i')], ref = flat(SI.shapeBall(club, 'draw')), rings = SI.buildRings(ref.pts, diff);
  const good = SI.shapeBall(club, 'draw'), r = flat(good), rec = PD.shapeIt({ asked: 'draw', rings, results: SI.testRings(r.pts, rings), ball: good, r, refCarryYd: ref.carry, read: 'Draw' });
  checkRecord('shape-it', rec);
  assert.equal(rec.outcome.hit, true); assert.equal(rec.outcome.gates, 3); assert.equal(rec.outcome.matched, true); assert.equal(rec.ask.gates.length, 3);
  // the same shape 15% slower: the right shape, comes up short of the last gate (Rhys's case)
  const slow = { ...good, Speed: good.Speed * 0.82 }, rs = flat(slow), s = PD.shapeIt({ asked: 'draw', rings, results: SI.testRings(rs.pts, rings), ball: slow, r: rs, refCarryYd: ref.carry, read: 'Draw' });
  checkRecord('shape-it', s);
  assert.equal(s.outcome.perGate[2].reached, false); assert.equal(s.outcome.perGate[2].reason, 'short');
  assert.ok(s.outcome.carry < ref.carry);
  // pushed right: wide right
  const push = { ...good, HLA: 9 }, rp = flat(push), p = PD.shapeIt({ asked: 'draw', rings, results: SI.testRings(rp.pts, rings), ball: push, r: rp, refCarryYd: ref.carry, read: 'Push' });
  assert.ok(p.outcome.perGate.some(g => g.reason === 'wide-right'));
  // the scene a shot was played in (look only: claude/brief-shape-it-scenes.md), so a review can tell them apart
  assert.equal(rec.ask.scene, undefined);
  const fz = PD.shapeIt({ asked: 'draw', rings, results: SI.testRings(r.pts, rings), ball: good, r, refCarryYd: ref.carry, read: 'Draw', scene: 'fountains' });
  checkRecord('shape-it', fz); assert.equal(fz.ask.scene, 'fountains'); assert.deepEqual(fz.outcome, rec.outcome);
});

test('Golf Bowling: landing against the head pin, entry, pocket, pins', () => {
  const d = BL.DIFFICULTIES[1], L = d.lane * BL.YD, fl = b => simulate(b, { groundAt: () => 0, flightOnly: true }).pts;
  const sol = BL.solveInto(fl, BL.CLUBS, { L, x: 1.5, axis: BL.SHAPES[0].axis });
  const res = BL.bowl(fl(sol.ball), BL.ALL_PINS.slice(), { L, seed: 7 });
  const rec = PD.bowling({ res, L, up: BL.ALL_PINS.slice(), frame: 1, ball: 1, aimX: 1.5, laneYd: d.lane, split: BL.isSplit(res.standing) });
  checkRecord('golf-bowling', rec);
  assert.equal(rec.ask.lane, 110); assert.equal(rec.ask.pinsUp.length, 10); assert.ok(rec.outcome.entry && rec.outcome.entry.mph > 0); assert.ok(['1-3', '1-2', 'nose', 'outside'].includes(rec.outcome.pocket));
  const short = BL.bowl(fl({ ...sol.ball, Speed: sol.ball.Speed * 0.6 }), BL.ALL_PINS.slice(), { L, seed: 7 }), s = PD.bowling({ res: short, L, up: BL.ALL_PINS.slice(), frame: 1, ball: 1, laneYd: d.lane });
  checkRecord('golf-bowling', s); assert.ok(s.outcome.landing.long < -5);
});

test('Wedge Ladder, Golf HORSE, Carnival Booth, Island Hopper, the zombie games: records with no gaps', () => {
  const wd = WL.DIFFICULTIES[1], j = WL.judge({ x: 2, z: -63 * WL.YD }, wd, 2), w = PD.wedge({ j, diff: wd, rung: 2, move: WL.step(2, j.inBand, wd.rungs.length), landX: 2 });
  checkRecord('wedge-ladder', w); assert.equal(w.outcome.move, 'climb'); assert.equal(w.ask.yd, 60); assert.equal(w.ask.rungs, 9);
  const wm = WL.judge({ x: 0, z: -50 * WL.YD }, wd, 2), w2 = PD.wedge({ j: wm, diff: wd, rung: 2, move: WL.step(2, false, 9), landX: 0 });
  assert.equal(w2.outcome.reason, 'short'); assert.equal(w2.outcome.move, 'drop');

  const hd = H.DIFFICULTIES[1], T = H.TARGETS[3], call = { ring: 3, shape: 'draw', height: 'any' };
  const land = { x: T.px + 1, z: T.pz - 12 }, hj = H.judge(call, { land, axis: 2, apex: 30 }, hd);
  const h = PD.horse({ call, T, ringRm: H.ringR(T, hd), bullRm: H.bullR(T, hd), apexLineFt: null, j: hj, land, apexFt: 90, role: 'match', caller: 1, letter: true });
  checkRecord('horse', h); assert.equal(h.outcome.reason, 'long');

  const cd = CB.DIFFICULTIES[1], lay = CB.layout(cd), aim = CB.aimPoint('bell', lay, {}, 0);
  const sol = CB.solveAim(flat, SI.CLUBS, aim), r = flat(sol.ball), fh = CB.findHit(r.pts, lay, { t0: 0 });
  const c = PD.carnival({ row: 'bell', rowYd: CB.ROWS.bell.yd, aim, hit: fh.hit, near: fh.near, pts: r.pts });
  checkRecord('carnival-booth', c);
  const r2 = flat({ ...sol.ball, Speed: sol.ball.Speed * 0.5 }), fh2 = CB.findHit(r2.pts, lay, { t0: 0 });
  const c2 = PD.carnival({ row: 'bell', rowYd: CB.ROWS.bell.yd, aim, hit: fh2.hit, near: fh2.near, pts: r2.pts });
  checkRecord('carnival-booth', c2); assert.ok(!c2.outcome.onTarget);

  { // the Shooting Gallery: the Ideal swing at the windmill wheel, then the same swing far too soft
    const lay = GL.layout(GS, GL.DIFFICULTIES[1]), t = lay.targets.find(q => q.name === 'Windmill wheel'), gsim = b => simulate(b, { groundAt: GL.groundFor(GS), flightOnly: true });
    const sol = GL.solveClear(gsim, SI.CLUBS, t, lay, GS, { toolBall }), r = gsim(sol.ball), fh = GL.findHit(r.pts, lay, GS), names = lay.targets.map(q => q.name);
    const g = PD.gallery({ target: t, hit: fh.hit, near: fh.near, pts: r.pts, scene: 'backwoods', mode: 'solo', names });
    checkRecord('shooting-gallery', g); assert.equal(g.outcome.onTarget, true); assert.equal(g.outcome.what, 'Windmill wheel');
    const r2 = gsim({ ...sol.ball, Speed: sol.ball.Speed * 0.6 }), fh2 = GL.findHit(r2.pts, lay, GS);
    const g2 = PD.gallery({ target: t, hit: fh2.hit, near: fh2.near, pts: r2.pts, scene: 'backwoods', mode: 'room', claim: null, names });
    checkRecord('shooting-gallery', g2); assert.ok(!g2.outcome.onTarget); assert.ok(g2.outcome.reason);
  }
  { // Trouble Shooters: a ball on the heart of a gopher's green, then one well short of it
    const st = TR.createGame(TG, { rnd: () => 0.5 }); st.wave = 1; st.calm = null; Object.assign(st.spots[6], { stage: 2, hu: 0, hv: 0 });
    const g = TG.SPOTS[6], names = TG.SPOTS.map(q => q.name);
    const res = TR.land(TG, st, g.x, g.d), t = PD.trouble({ target: g, res, land: { x: g.x, z: -g.d }, scene: 'greenkeeper', stage: 2, wave: 1, names });
    checkRecord('trouble-shooters', t); assert.equal(t.outcome.onTarget, true); assert.equal(t.outcome.result, 'clear'); assert.equal(t.outcome.what, 'The Oak');
    const res2 = TR.land(TG, st, g.x, g.d - 40), t2 = PD.trouble({ target: g, res: res2, land: { x: g.x, z: -(g.d - 40) }, scene: 'greenkeeper', stage: 0, wave: 1, names });
    checkRecord('trouble-shooters', t2); assert.equal(t2.outcome.hit, false); assert.equal(t2.outcome.reason, 'short');
  }
  { // Carnival Derby: a ball on the dot of the Derby's ring, and one over the clown's mouth
    const S = DBY.createSetup('derby', {}), T = S.targets[1], pts = [{ t: 0, phase: 'flight', p: [0, 0, 0] }, { t: 2, phase: 'roll', p: [T.x, T.y, T.z] }];
    const d = PD.derby({ scene: 'derby', at: DBY.aimOf(S, 1, 0), res: DBY.judge(S, 1, pts), gain: 3, prog: 3, rivals: 2, lead: 3 });
    checkRecord('carnival-derby', d); assert.equal(d.outcome.hit, true); assert.equal(d.outcome.best, true); assert.equal(d.ask.yd, 140);
    const C = DBY.createSetup('clown', {}), M = C.targets[1], over = [{ t: 0, phase: 'flight', p: [0, 0, 0] }, { t: 1, phase: 'flight', p: [M.x, M.y + M.h, M.z + 5] }, { t: 1.1, phase: 'flight', p: [M.x, M.y + M.h, M.z - 5] }];
    const c = PD.derby({ scene: 'clown', at: DBY.aimOf(C, 1, 0), res: DBY.judge(C, 1, over), streak: 2 });
    checkRecord('carnival-derby', c); assert.equal(c.outcome.hit, false); assert.equal(c.outcome.reason, 'high'); assert.equal(c.outcome.face, true);
    { const S = CDU.createSetup('forts'), duel = CDU.createDuel([{ name: 'a' }, { name: 'b' }]), p = S.pieces[0];
      const pts = [{ t: 0, phase: 'flight', p: [0, 0, 0] }, { t: 2, phase: 'flight', p: [p.x, p.y, -p.d + 20] }, { t: 2.4, phase: 'flight', p: [p.x, p.y, -p.d] }];
      const hit = CDU.findHit(S, pts, CDU.FULL), out = CDU.apply(duel, 0, hit);
      const d = PD.duel({ scene: 'forts', i: 0, piece: p, plays: 130, hit, near: CDU.nearOf(S, pts, 0), out, theirs: 5, mine: 6 });
      checkRecord('cannon-duel', d); assert.equal(d.outcome.hit, true); assert.equal(d.outcome.aimed, true); assert.equal(d.ask.yd, 130);
      const wide = pts.map(q => ({ ...q, p: [q.p[0] - 60 * q.t / 2.4, q.p[1], q.p[2]] })), h2 = CDU.findHit(S, wide, CDU.FULL & ~1);
      const m = PD.duel({ scene: 'forts', i: 1, piece: S.pieces[1], plays: 135, hit: h2, near: CDU.nearOf(S, wide, 1), out: CDU.apply(duel, 0, h2), theirs: 5, mine: 6 });
      checkRecord('cannon-duel', m); assert.equal(m.outcome.hit, false); assert.equal(m.outcome.reason, 'short'); }
  }

  const idf = IH.DIFFICULTIES[1], from = IH.startIsland(idf), opts = IH.makeOptions(from, 0, idf, () => 0.5), target = opts[0];
  const fromPt = { x: from.x, y: from.y, z: from.z }, fake = [{ t: 0, phase: 'flight', p: [0, 0, 0] }, { t: 1, phase: 'flight', p: [target.x - from.x, target.y - from.y, target.z - from.z] }];
  const res = IH.resolveHop(fake, 'rest', fromPt, from, opts), isl = PD.island({ target, from: fromPt, res, land: { x: target.x, z: target.z }, padRm: IH.padRadius(target), options: opts.length });
  checkRecord('island-hopper', isl); assert.equal(isl.outcome.onTarget, true); assert.equal(isl.outcome.pad, true);

  for (const game of ['zombie-siege', 'zombies']) {
    const b = PD.blast({ target: { x: 0, z: -100 }, threatYd: 80, land: { x: 3, z: -110 }, kills: 0, blastYd: 10, missYd: 4.2, extra: { round: 3 } });
    checkRecord(game, b); assert.equal(b.outcome.reason, 'long'); assert.ok(Math.abs(b.ask.yd - 109.4) < 0.1);
    const k = PD.blast({ target: null, threatYd: null, land: { x: 0, z: -50 }, kills: 2, blastYd: 10, ball: 'fire', up: true });
    checkRecord(game, k); assert.equal(k.outcome.reason, null); assert.equal(k.ask.upgraded, true);
  }
});

test('every game\'s logic file has a tuning version', async () => {
  for (const f of ['shape-it-logic', 'bowling-logic', 'wedge-logic', 'horse-logic', 'carnival-logic', 'gallery-logic', 'island-logic', 'zombie-logic']) assert.ok(Number.isInteger((await import(`../src/minigames/${f}.js`)).TUNE_V), f);
  assert.ok(Number.isInteger((await import('../src/zombies/zombies-logic.js')).TUNE_V));
});

/* ---------- courses ---------- */
test('the course play log: hole records, the round record, left mid-round then resumed in the same record', () => {
  let t = 1e12; const store = mem(), now = () => (t += 30e3);
  const log = createPlayLog({ storage: store, key: 'k', courseId: 'aerie', now });
  log.start(); const rid = log.rid;
  log.holeStart(0); log.shot(true); log.shot(true); log.putt(); log.putt();
  const h1 = log.holeOut({ hole: 1, par: 4, score: 4, tee: 'blue', cond: { time: 'golden' }, tune: 1 });
  noUndefined(h1); assert.equal(h1.kind, 'hole'); assert.equal(h1.putts, 2); assert.equal(h1.toPar, 0); assert.equal(h1.round, rid); assert.ok(h1.seconds > 0);
  log.holeStart(1); log.shot(true);
  const left = log.round({ scores: [4, null], pars: [4, 3], tee: 'blue', cond: {}, at: { hole: 2, stroke: 1 } }, false);
  noUndefined(left); assert.equal(left.finished, false); assert.deepEqual(left.quit, { hole: 2, stroke: 1 }); assert.deepEqual(left.skipped, [2]);
  // a reload, then resume: the same round
  const log2 = createPlayLog({ storage: store, key: 'k', courseId: 'aerie', now }); log2.resume(); assert.equal(log2.rid, rid);
  log2.holeStart(1); log2.shot(true); log2.gimme();
  log2.holeOut({ hole: 2, par: 3, score: 3, tee: 'blue', cond: {} });
  const done = log2.round({ scores: [4, 3], pars: [4, 3], tee: 'blue', cond: {} }, true);
  assert.equal(done.rid, rid); assert.equal(done.finished, true); assert.equal(done.total, 7); assert.equal(done.toPar, 0); assert.equal(done.shots, 4); assert.equal(done.putts, 3);
  assert.equal(log2.rid, null, 'closed once finished');
  // simulated rounds are only kept with ?recsim=1
  const sim = createPlayLog({ storage: mem(), key: 'k', courseId: 'aerie', now }); sim.start(); sim.holeStart(0); sim.shot(false);
  assert.equal(sim.holeOut({ hole: 1, par: 4, score: 5 }), null);
  assert.deepEqual(hazardOf({ surface: 'water', name: 'Lava' }), { kind: 'water', name: 'Lava', penalty: true });
  assert.equal(hazardOf({ surface: 'fairway', treeHits: 2 }).kind, 'trees'); assert.equal(hazardOf({ surface: 'fairway' }), null);
});

/* ---------- targets and the report ---------- */
test('the design targets: one data file, and docs/MINIGAMES.md\'s table is current', () => {
  const doc = fs.readFileSync(new URL('../docs/MINIGAMES.md', import.meta.url), 'utf8');
  assert.equal(withTable(doc), doc, 'run node tools/tuning/targets-doc.mjs --write');
  assert.equal(TARGETS['shape-it'].levels.amateur, 0.45); assert.equal(TARGETS['golf-bowling'].levels.tour, 72); assert.equal(MIN_FAIR, 30);
});

test('the report: fair swings against the targets, miss reasons, players split, guests apart, not enough data under 30', () => {
  let n = 0; const shot = (player, hit, reason, fair = true, guest = false) => ({ id: `s.${++n}`, t: 1e12 + n, mode: 'game', live: true, player, guest: guest || undefined, fair, tune: 1, build: 'b1',
    game: { game: 'shape-it', difficulty: 'amateur', seat: 1, round: 'r1', ask: { yd: 150, clubSuggested: '7i', clubUsed: '7i', scale: { source: 'stock' } }, outcome: { hit, reason, long: hit ? null : -9, right: hit ? null : 1, perGate: [{ through: true, reached: true }, { through: true, reached: true }, { through: hit, reached: hit, reason: hit ? null : reason }] } } });
  const shots = [...Array(12)].map((_, i) => shot('d-a', i < 3, 'short')).concat([...Array(25)].map((_, i) => shot('d-b', i < 12, 'wide-left')), [shot('d-g', false, 'short', true, true), shot('d-a', true, null, false)]);
  const rounds = [{ id: 'r', rid: 'r1', kind: 'round', mode: 'game', game: 'shape-it', tune: 1, finished: true, feel: 'hard', seats: [{ difficulty: 'amateur', score: 800 }], t: 1e12, live: true }];
  const file = JSON.stringify({ app: 'VibeGolf', kind: 'sessions', v: 1, sessions: [{ id: 's', start: 1e12, mode: 'game', shots: shots.concat([{ id: 'sim', t: 1, live: false, mode: 'game', game: shots[0].game }]), rounds }] });
  const rep = report([file]), g = rep.games['shape-it|amateur|1'];
  assert.equal(g.shots, 39); assert.equal(g.fair, 38, 'the unfair swing left out'); assert.equal(g.notEnough, false);
  assert.equal(g.all.target.value, 0.45); assert.equal(g.all.result, Math.round(15 / 38 * 100) / 100);
  assert.equal(g.all.reasons.short, 10); assert.equal(g.all.reasons['wide-left'], 13);
  assert.equal(g.players['d-a'].shots, 12); assert.equal(g.players.guests.shots, 1, 'guests as their own group');
  assert.deepEqual(g.feel, { hard: 1 }); assert.equal(g.all.detail.gates[2].reasons.short, 10);
  assert.equal(readRecords([file]).shots.length, 39, 'simulated records left out');
  assert.equal(readRecords([file], { sim: true }).shots.length, 40);
  const small = report([JSON.stringify({ kind: 'sessions', sessions: [{ shots: shots.slice(0, 12), rounds: [] }] })]);
  assert.equal(small.games['shape-it|amateur|1'].notEnough, true);
});

test('the report maps a build fingerprint to the files a page hashes', () => {
  const show = p => (p === 'shape-it.html' ? '<script type="module" src="src/minigames/shape-it.js"></script><script type="module" src="src/app.js"></script>' : p === 'course.html' ? '<script type="module" src="src/course/main.js"></script>' : p === 'src/course/main.js' ? "const COURSES = { aerie: './aerie.js', redmesa: './red-mesa.js' };" : '');
  assert.deepEqual(pageFiles(show, 'game', 'shape-it').sort(), ['src/app.js', 'src/minigames/kit.js', 'src/minigames/shape-it-logic.js', 'src/minigames/shape-it.js', 'src/physics.js', 'src/recorder.js']);
  assert.ok(pageFiles(show, 'course', 'redmesa').includes('src/course/red-mesa.js'));
});

/* ---------- the Supabase sink ---------- */
test('the Supabase transport: one RPC call a batch, the publishable key, false when offline or refused', async () => {
  const cfg = { url: 'https://abc.supabase.co/', key: 'sb_publishable_xyz' };
  const q = request(cfg, 'd-abcdef12', [{ id: 'a' }]);
  assert.equal(q.url, 'https://abc.supabase.co/rest/v1/rpc/add_play_records');
  assert.equal(q.init.headers.apikey, 'sb_publishable_xyz'); assert.equal(q.init.headers.Authorization, undefined, 'a publishable key is not a JWT');
  assert.deepEqual(JSON.parse(q.init.body), { device: 'd-abcdef12', records: [{ id: 'a' }] });
  assert.equal(request({ url: 'https://x.supabase.co', key: 'eyJhbGc.old.anon' }, 'd-abcdef12', []).init.headers.Authorization, 'Bearer eyJhbGc.old.anon');
  assert.equal(supabaseTransport({ cfg: { url: '', key: '' }, device: 'd-abcdef12', fetchFn: () => 0 }), null, 'no project, no sink');
  const calls = []; let ok = true;
  const t = supabaseTransport({ cfg, device: () => 'd-abcdef12', fetchFn: async (u, init) => { calls.push(JSON.parse(init.body).records.length); return { ok }; } });
  assert.equal(await t.deliver([...Array(250)].map((_, i) => ({ id: 'r' + i }))), true); assert.deepEqual(calls, [100, 100, 50]);
  ok = false; assert.equal(await t.deliver([{ id: 'x' }]), false);
  const off = supabaseTransport({ cfg, device: 'd-abcdef12', fetchFn: async () => { throw new Error('offline'); } });
  assert.equal(await off.deliver([{ id: 'x' }]), false);
});

test('the page sink waits before sending, sends a small batch as the page hides, and backfills once', async () => {
  const recs = new Map(), get = id => recs.get(id) || null, later = [], sent = [];
  const r = id => { const x = { id, t: 1, live: true }; recs.set(id, x); return x; };
  registerTransport('later', { batch: 100, deliver: async (list, o) => { sent.push([list.length, !!o.keepalive]); return true; } });
  const s = createSink({ storage: mem(), transport: 'later', getRecord: get, delay: 20e3, schedule: (f, ms) => { later.push([f, ms]); return later.length; }, cancel: () => {} });
  s.send([r('a')]); s.send([r('b')]);
  assert.equal(sent.length, 0, 'nothing yet'); assert.deepEqual(later.map(x => x[1]), [20000], 'one timer');
  await later[0][0](); assert.deepEqual(sent, [[2, false]]);
  for (let i = 0; i < 60; i++) s.send([r('k' + i)]);
  await s.flush({ keepalive: true }); assert.deepEqual(sent.at(-1), [40, true], 'a small batch that outlives the page');
  // backfill: everything the device kept, once per server
  const store = mem(), rec = createRecorder({ storage: mem(), now: () => 1e12 }); rec.setContext({ mode: 'range', club: () => '7i' });
  rec.capture(ball()); rec.round({ kind: 'round', rid: 'x' });
  const got = []; const sink = { kind: 'supabase', send: list => { got.push(...list); return list.length; } };
  assert.equal(backfill(rec, sink, store, 'https://abc.supabase.co'), 2);
  assert.equal(backfill(rec, sink, store, 'https://abc.supabase.co'), 0, 'only once');
  assert.equal(backfill(rec, { kind: 'none', send: () => 1 }, mem(), 'https://abc.supabase.co'), 0);
});

test('the server table: keyed by device and id, locked, one way in', () => {
  const sql = fs.readFileSync(new URL('../supabase/migrations/20261211000000_play_records.sql', import.meta.url), 'utf8');
  assert.match(sql, /primary key \(device, id\)/); assert.match(sql, /enable row level security/); assert.match(sql, /revoke all on table public\.play_records from anon, authenticated/);
  assert.match(sql, /security definer/); assert.match(sql, /set search_path = public/); assert.match(sql, /grant execute on function public\.add_play_records\(text, jsonb\) to anon/);
  assert.match(sql, /'live', 'true'\) = 'false'/, 'simulated records left out on the server too');
});

test('On a Roll: a shove toward the ring, a hit in flight, one out of reach', async () => {
  const RL = await import('../src/minigames/roll-logic.js');
  const g = RL.createGame([{ name: 'A' }, { name: 'B', cpu: 'regular' }]), b = [g.ball.x, g.ball.d], P = RL.plan(g, 0);
  const L = RL.RINGS[g.live], u = [L.x - b[0], L.d - b[1]], l = Math.hypot(...u), land = [b[0] - u[0] / l * 20, b[1] - u[1] / l * 20];
  const out = RL.apply(g, 0, { kind: 'land', at: land, t: 5 });
  const a = PD.roll({ plan: P, aimYd: 150, s: { kind: 'land' }, out, ball: b, land, rings: 0, lit: L.n });
  checkRecord('on-a-roll', a); assert.equal(a.outcome.hit, true); assert.equal(a.outcome.kind, 'shove'); assert.ok(a.outcome.toward > 0.99); assert.equal(a.ask.yd, 150);
  const g2 = RL.createGame([{ name: 'A' }]), o2 = RL.apply(g2, 0, { kind: 'hit', dir: [0, 1], along: 1, at: [0, 100] });
  const c = PD.roll({ plan: { kind: 'hit', aim: [g2.ball.x, g2.ball.d] }, s: { kind: 'hit' }, out: o2, ball: [g2.ball.x, g2.ball.d], land: [0, 100] });
  checkRecord('on-a-roll', c); assert.equal(c.outcome.direct, true); assert.equal(c.outcome.kind, 'hit');
  const g3 = RL.createGame([{ name: 'A' }]), o3 = RL.apply(g3, 0, { kind: 'land', at: [g3.ball.x + 60, g3.ball.d], t: 5 });
  const d = PD.roll({ plan: RL.plan(g3, 0), s: { kind: 'land' }, out: o3, ball: [g3.ball.x, g3.ball.d], land: [g3.ball.x + 60, g3.ball.d] });
  checkRecord('on-a-roll', d); assert.equal(d.outcome.hit, false); assert.equal(d.outcome.reason, 'out-of-reach');
});

test('Tumble Tower: a ball that clears the build, one that reaches it and brings nothing down, one short', async () => {
  const TL = await import('../src/minigames/tumble-logic.js'), B = TL.BUILDS[0], pad = { id: 'spur' }, p = B.pieces[B.weak];
  const a = PD.tumble({ way: TL.wayName(p), piece: p, aimYd: 118.4, build: B, pad, reached: true, touched: true, outs: B.goblins, down: 0.9, cleared: true });
  checkRecord('tumble-tower', a); assert.equal(a.outcome.hit, true); assert.equal(a.ask.yd, 118.4); assert.equal(a.ask.tier, B.tier); assert.equal(a.outcome.cleared, true);
  const b = PD.tumble({ way: 'the keg', piece: { m: 'keg' }, aimYd: 140, build: B, pad, reached: true, touched: true, outs: 0, down: 0.02, cleared: false });
  checkRecord('tumble-tower', b); assert.equal(b.outcome.reason, 'nothing-fell'); assert.equal(b.ask.piece, 'keg');
  const c = PD.tumble({ way: 'the rope', piece: { hang: 0 }, aimYd: 150, build: B, pad, mode: 'race', reached: false, touched: false, outs: 0, down: 0, cleared: false, miss: 'short' });
  checkRecord('tumble-tower', c); assert.equal(c.outcome.reason, 'short'); assert.equal(c.ask.piece, 'rope'); assert.equal(c.ask.mode, 'race');
});

test('Spot Claim: a claim, a steal on another spot than the one aimed at, and a miss', async () => {
  const SL = await import('../src/minigames/spot-logic.js');
  const G = SL.createGame([{ name: 'A' }, { name: 'B' }]), at = SL.spotFor(0, 4);
  let res = SL.judge(0, at.x + 1, -at.d, 14, 4), out = SL.apply(G, 0, res);
  const a = PD.spot({ scene: 'table', at, name: 'Centre', why: 'Open', res, out, side: 14, held: 1, rivals: 1 });
  checkRecord('spot-claim', a); assert.equal(a.outcome.hit, true); assert.equal(a.outcome.aimed, true); assert.equal(a.ask.yd, 145); assert.equal(a.outcome.centre, true);
  const n = SL.spotFor(0, 5); res = SL.judge(0, n.x, -n.d, 14, 4); out = SL.apply(G, 1, res);
  const b = PD.spot({ scene: 'table', at, name: 'Centre', why: 'Steal from A', res, out, side: 14, held: 1, rivals: 1, wasOwner: 0 });
  checkRecord('spot-claim', b); assert.equal(b.outcome.hit, true); assert.equal(b.outcome.aimed, false); assert.equal(b.ask.taken, true);
  res = SL.judge(0, at.x, -at.d + 14 * SL.YD, 14, 4); out = SL.apply(G, 0, res);
  const c = PD.spot({ scene: 'table', at, name: 'Centre', why: 'Yours already', res, out, side: 14 });
  checkRecord('spot-claim', c); assert.equal(c.outcome.hit, false); assert.equal(c.outcome.reason, 'short');
});
