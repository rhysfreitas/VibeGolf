// The session recorder: every live shot, kept on this device, for My game, the coach's tuning
// and export. Pure core (createRecorder takes its storage); `recorder` is the page's instance
// on localStorage. No DOM, no Three.js.
//
// A shot keeps what the R10 sent (ball, club, Meta), what the coach's trust checks made of it,
// where it was hit (mode, club, Practice Ground or not), and what came of it: the flight on the
// range (carry, total, offline), the result on a course (hole, lie, the miss against where you
// aimed), the coach's events, and an optional feel tag. Sessions break on a new page or mode,
// or after 30 minutes without a shot.
//
//   recorder.attach(launchMonitor, { mode: () => 'range', club: () => '7i' })   // records every live shot
//   recorder.result(shot, { carry, total, offline })                      // when the shot comes to rest
//   recorder.note(shot, { coach: [...] }) · recorder.tag(id, 'fat') · recorder.sessions · recorder.exportJSON() · recorder.importJSON(text)
//
// Live shots only. `?recsim=1` also records simulated ones (marked live: false), for testing.
//
// Play data (the play-data brief, claude/brief-play-data.md): every record carries the stamp (src/telemetry/stamp.js:
// player, build, device, and fair on a swing; tune on a game or course result), and mini-game shots carry what the
// game asked and what happened (recorder.game). Round records (a mini-game round, a course round, each course hole)
// go in the session's `rounds` list, not its shots, so nothing that reads shots changes and they never push shots
// out of the store: recorder.round({ ... }). Every record goes to the upload sink (src/telemetry/sink.js) as it is
// written or changes; the store keeps unsent records past MAX_SHOTS (up to HARD_MAX) until they are exported or sent.
//
// Putts are their own record (`kind: 'putt'`, mode 'putt' on the Practice Ground), kept out of the Bag and the
// practice numbers (practice: false, no ball data): recorder.putt({ source, auto, distFt, stimp, ... }). Simulated
// putts are kept too (live: false, source 'sim'): with the tool you still judge the pace and the line yourself;
// `auto: true` marks the ones auto-aim played, so My game's Putting tab can leave them out.

import { shotMetrics } from './coach/coach-logic.js';
import { simulate } from './physics.js';
import { bandOf, judgeFair, isPartial, buildOf, repoPath, deviceOf, deployOf } from './telemetry/stamp.js';
import { activePlayer, shareOn, deviceId } from './telemetry/player.js';
import { createSink, registerTransport, SINK_KEY } from './telemetry/sink.js';
import { supabaseTransport, SUPABASE } from './telemetry/supabase.js';
import './profiles.js';   // tells the stamp who is hitting (setPlayerSource)
import { account } from './account.js';

export const STORE_KEY = 'vibegolf.sessions.v1';
export const FEELS = ['pure', 'fat', 'thin', 'toe', 'heel'];
export const FEEL_NAMES = { pure: 'Pure', fat: 'Fat', thin: 'Thin', toe: 'Toe', heel: 'Heel' };
export const PRACTICE_MODES = ['range', 'coach'];      // the shots that feed your numbers
export const MODE_NAMES = { range: 'Range', coach: 'Coaching', course: 'Course', game: 'Mini game', putt: 'Putting' };
export const PUTT_KEYS = ['source', 'auto', 'drill', 'shape', 'distFt', 'stimp', 'speed', 'hla', 'lineDeg', 'longFt', 'sideFt', 'leaveFt', 'holed', 'gimme', 'strokes', 'cup', 'ideal', 'routing', 'hole'];
export const GAP_MS = 30 * 60 * 1000;
export const MAX_SHOTS = 2500;                         // oldest sessions go first past this
export const HARD_MAX = 3500;                          // …but sessions not yet exported or sent stay up to this
export const ROUND_KINDS = ['round', 'hole'];
export const PROBLEMS_MAX = 100;

const r1 = v => (v === undefined || v === null || !isFinite(+v) ? null : Math.round(+v * 10) / 10);
const pick = (o, keys) => { if (!o) return null; const out = {}; for (const k of keys) if (o[k] !== undefined && o[k] !== null) out[k] = typeof o[k] === 'number' ? r1(o[k]) : o[k]; return out; };

// a shot's carry on flat ground at the range's air (for the fair-swing check): physics.js, flight only
const flatCarry = b => { try { return simulate({ Speed: b.Speed, VLA: b.VLA, HLA: b.HLA || 0, TotalSpin: b.TotalSpin, SpinAxis: b.SpinAxis || 0 }, { groundAt: () => 0, flightOnly: true }).carry; } catch (e) { return NaN; } };

// stamp(): { player, guest, build, deploy, device } for the record being written (the page's instance reads the
// active player, the build fingerprint and the device; tests pass their own)
export function createRecorder({ storage = null, now = () => Date.now(), recordSim = false, stamp = () => ({}), carryOf = flatCarry } = {}) {
  let data = { v: 1, sessions: [] };
  try { const s = storage && JSON.parse(storage.getItem(STORE_KEY) || 'null'); if (s && s.v === 1 && Array.isArray(s.sessions)) data = s; } catch (e) { /* corrupt or blocked: start fresh */ }
  const ids = new WeakMap();                           // shot object -> record id
  let ctx = { mode: 'range', page: null, club: () => null, fair: true, tune: null }, session = null, seq = 0, sink = null;
  const listeners = new Set();

  // past MAX_SHOTS the oldest sessions go, but not one with records newer than the last export or send (data.sent)
  // until HARD_MAX; round records don't count
  function save() {
    let n = data.sessions.reduce((s, x) => s + x.shots.length, 0);
    const sent = data.sent || 0, lastT = x => Math.max(x.start, ...x.shots.map(r => r.t), ...(x.rounds || []).map(r => r.t));
    // sessions downloaded from the account (remote: another device's) are copies, so they go first
    if (n > MAX_SHOTS) for (let i = 0; i < data.sessions.length && n > MAX_SHOTS; ) { if (data.sessions[i].remote) n -= data.sessions.splice(i, 1)[0].shots.length; else i++; }
    while (n > MAX_SHOTS && data.sessions.length > 1 && (n > HARD_MAX || lastT(data.sessions[0]) <= sent)) n -= data.sessions.shift().shots.length;
    try { if (storage) storage.setItem(STORE_KEY, JSON.stringify(data)); } catch (e) { /* full or blocked: keep it in memory */ }
    for (const f of listeners) f();
  }
  const modeNow = () => (typeof ctx.mode === 'function' ? ctx.mode() : ctx.mode) || 'range';
  function sessionFor(t, mode) {
    const last = data.sessions[data.sessions.length - 1];
    const lastT = last && last.shots.length ? last.shots[last.shots.length - 1].t : last && last.start;
    if (session && last === session && session.mode === mode && t - lastT < GAP_MS) return session;
    session = { id: `s${t.toString(36)}`, start: t, mode, page: ctx.page, shots: [] };
    data.sessions.push(session);
    return session;
  }
  const find = id => {
    if (typeof id === 'string' && id.startsWith('pb.')) return (data.problems || []).find(x => x.id === id) || null;
    for (let i = data.sessions.length - 1; i >= 0; i--) { const S = data.sessions[i], s = S.shots.find(x => x.id === id) || (S.rounds && S.rounds.find(x => x.id === id)); if (s) return s; } return null;
  };
  const touch = rec => { if (sink && rec && !rec.from) sink.send([rec]); };   // a downloaded copy (from: device) isn't ours to send
  // the stamp on every record: who, which code, which device (no names)
  function stampOf() {
    let st = {}; try { st = stamp() || {}; } catch (e) { st = {}; }
    const o = { player: st.player || null, build: st.build || null, device: st.device || null };
    if (st.account) o.account = st.account;            // the signed-in account (stage 2): uploads go only to it
    // a guest (profiles) feeds nobody's numbers: guest: true (what the server's guest column reads) and guestOf: { level, lefty }
    if (st.guest) { o.guest = true; if (typeof st.guest === 'object') o.guestOf = st.guest; }
    if (st.deploy) o.deploy = st.deploy;
    return o;
  }
  const tuneNow = () => (typeof ctx.tune === 'function' ? ctx.tune() : ctx.tune) ?? null;
  const recOf = shot => (typeof shot === 'string' ? find(shot) : ids.has(shot) ? find(ids.get(shot)) : null);

  // record one shot as it arrives
  function capture(shot, { live = true, club = null } = {}) {
    if (!shot || (!live && !recordSim)) return null;
    const t = now(), mode = modeNow(), S = sessionFor(t, mode), clubId = club || ctx.club() || null;
    let trust = null;
    try { const m = shotMetrics(shot, clubId || '7i'); trust = { club: m.clubTrust, spin: m.spinTrust, spinWhy: m.spinWhy }; } catch (e) { /* bad shot data */ }
    const st = stampOf();
    let fair = null;
    if (clubId && ctx.fair !== false && shot.Speed > 0) { const band = bandOf(allShots(), clubId, st.player); if (band) fair = judgeFair(band, { speed: shot.Speed, carry: carryOf(shot) }); }
    const rec = {
      id: `${S.id}.${++seq}`, t, club: clubId, mode, practice: PRACTICE_MODES.includes(mode), live: !!live, ...st, fair,
      ball: pick(shot, ['Speed', 'VLA', 'HLA', 'TotalSpin', 'SpinAxis']),
      clubData: shot.Club ? pick(shot.Club, ['Speed', 'Path', 'FaceToTarget', 'AngleOfAttack', 'Loft']) : null,
      meta: shot.Meta ? { source: shot.Meta.source || null, shotNumber: shot.Meta.shotNumber ?? null, spinSource: shot.Meta.spinSource || null,
        marking: shot.Meta.marking || null, timing: shot.Meta.timing || null } : null,
      trust, result: null, course: null, coach: null, feel: null,
    };
    if (mode === 'course' || mode === 'game') { const tn = tuneNow(); if (tn !== null) rec.tune = tn; }
    S.shots.push(rec); ids.set(shot, rec.id); save(); touch(rec);
    return rec.id;
  }
  function allShots() { return data.sessions.flatMap(s => s.shots); }

  // a mini-game shot's ask (what the game asked for: target, distances and sizes, what set them, club suggested) and
  // outcome (hit or miss, points, the miss in yards, the reason). A partial swing asked for can't be judged fair.
  function game(shot, g = {}) {
    const rec = recOf(shot); if (!rec) return null;
    const ask = g.ask || {}, outcome = g.outcome || {};
    rec.game = { game: g.game || null, difficulty: g.difficulty || null, seat: g.seat ?? null, round: g.round || null, ask, outcome, ...(g.room ? { room: g.room } : {}) };
    if (g.tune !== undefined && g.tune !== null) rec.tune = g.tune;
    if (g.fair === null) rec.fair = null;
    else if (rec.fair !== null && rec.club && isFinite(ask.yd)) { const band = bandOf(allShots(), rec.club, rec.player); if (isPartial(band, ask.yd)) { rec.fair = null; rec.fairWhy = 'partial'; } }
    save(); touch(rec);
    return rec.id;
  }

  // a round record: a mini-game round or a course round ({ kind: 'round' }), or one course hole ({ kind: 'hole' }).
  // `rid` identifies it: written again with the same rid (a round left, then resumed and finished) it replaces the
  // first. Kept in the session's `rounds`, never counted against the shot cap.
  function round(r = {}) {
    const t = now(), mode = r.mode || modeNow(), kind = ROUND_KINDS.includes(r.kind) ? r.kind : 'round';
    const rid = r.rid || `${kind}.${t.toString(36)}.${++seq}`;
    let S = null, old = null;
    for (const x of data.sessions) { const i = (x.rounds || []).findIndex(q => q.rid === rid); if (i >= 0) { S = x; old = x.rounds[i]; break; } }
    if (!S) S = sessionFor(t, mode);
    S.rounds = S.rounds || [];
    const rec = { ...r, kind, rid, id: old ? old.id : `${S.id}.r${++seq}`, t, mode, live: r.live !== false, ...stampOf() };
    if (rec.tune === undefined) { const tn = tuneNow(); if (tn !== null) rec.tune = tn; }
    if (old) S.rounds[S.rounds.indexOf(old)] = rec; else S.rounds.push(rec);
    save(); touch(rec);
    return rec.id;
  }

  // A problem for the owner's dashboard (stage 3, src/telemetry/problems.js): an uncaught error, an R10 link failure
  // or time to connect, a page's load time. No personal content: what, a short message, the page, the stamp's build
  // and device (no player). Kept apart from the sessions (the last PROBLEMS_MAX) and sent like any record.
  // Limits so a loop can't flood anything: the same what + message once a page load, 20 a page load, 100 a day.
  const seenProblems = new Set(); let pageProblems = 0;
  function problem(p = {}) {
    const t = now();
    const key = `${p.what}|${String(p.message || '').slice(0, 120)}`;
    if (seenProblems.has(key) || pageProblems >= 20) return null;
    const day = new Date(t).toISOString().slice(0, 10);
    data.problemDay = data.problemDay && data.problemDay.d === day ? data.problemDay : { d: day, n: 0 };
    if (data.problemDay.n >= 100) return null;
    seenProblems.add(key); pageProblems++; data.problemDay.n++;
    const { player, guest, guestOf, ...st } = stampOf();
    const rec = { id: `pb.${t.toString(36)}.${++seq}`, t, kind: 'problem', mode: 'problem', live: true, what: String(p.what || 'error').slice(0, 24), ...st };
    for (const k of ['message', 'page', 'source', 'detail']) if (p[k] != null) rec[k] = String(p[k]).slice(0, 300);
    for (const k of ['ms', 'line', 'col']) if (Number.isFinite(p[k])) rec[k] = Math.round(p[k]);
    data.problems = (data.problems || []).concat(rec).slice(-PROBLEMS_MAX);
    save(); touch(rec);
    return rec.id;
  }

  // one putt, as it comes to rest (or drops)
  function putt(p = {}) {
    const t = now(), mode = p.mode || 'putt', S = sessionFor(t, mode);
    const rec = { id: `${S.id}.${++seq}`, t, kind: 'putt', mode, practice: false, live: p.source === 'cam' || p.source === 'r10', club: 'Putter', ...stampOf() };
    for (const k of PUTT_KEYS) if (p[k] !== undefined && p[k] !== null) rec[k] = typeof p[k] === 'number' ? Math.round(p[k] * 100) / 100 : p[k];
    S.shots.push(rec); save(); touch(rec);
    return rec.id;
  }

  return {
    putt, game, round, problem,
    get problems() { return (data.problems || []).slice(); },
    setSink(s) { sink = s; },
    get recordsSim() { return !!recordSim; },
    get sink() { return sink; },
    // everything up to time t has left the device (an Export of everything, or the server sink's delivery)
    markSent(t = now()) { data.sent = Math.max(data.sent || 0, t); save(); },
    get sentAt() { return data.sent || 0; },
    get rounds() { return data.sessions.flatMap(s => s.rounds || []); },
    // what the page is: a mode and the club in hand (a function, read when each shot arrives)
    // mode may be a function, read when each shot arrives
    setContext(c) { ctx = { ...ctx, ...c }; },
    // record every live shot from a launch monitor (subscribe before the page's own listener)
    attach(lm, c) {
      if (c) this.setContext(c);
      lm.addEventListener('shot', e => capture(e.detail, { live: true }));
      // the R10 link for the owner's dashboard: time to connect, a connect that gave up, a fault
      let since = null, timed = false;
      lm.addEventListener('status', e => {
        const st = e.detail && e.detail.status, src = lm.source || null;
        if (st === 'connecting') { if (since == null) since = now(); }
        else if (st === 'ready' || st === 'bridge') { if (since != null && !timed && st === 'ready') { timed = true; problem({ what: 'r10-connect', ms: now() - since, source: src }); } since = null; }
        else if (st === 'off' && since != null) { problem({ what: 'r10-failed', message: e.detail.detail || '', ms: now() - since, source: src }); since = null; }
      });
      lm.addEventListener('fault', e => problem({ what: 'r10-fault', message: (e.detail && (e.detail.cause || e.detail.message)) || '', source: lm.source || null }));
      return this;
    },
    capture,
    result(shot, r) { const rec = recOf(shot); if (!rec) return; rec.result = { ...rec.result, ...r }; save(); touch(rec); },
    course(shot, c) {
      const rec = recOf(shot); if (!rec) return; rec.course = { ...rec.course, ...c };
      // a partial swing (an approach shorter than the club's full carry) isn't judged against the full swings
      if (rec.fair !== null && rec.club && isFinite(c.aimYd)) { const band = bandOf(allShots(), rec.club, rec.player); if (isPartial(band, c.aimYd)) { rec.fair = null; rec.fairWhy = 'partial'; } }
      save(); touch(rec);
    },
    note(shot, n) { const rec = recOf(shot); if (!rec) return; if (n.coach) rec.coach = (rec.coach || []).concat(n.coach); save(); touch(rec); },
    // a feel tag on a shot (null clears it)
    tag(shotOrId, feel) { const rec = recOf(shotOrId); if (!rec) return; rec.feel = FEELS.includes(feel) ? feel : null; save(); touch(rec); },
    idOf: shot => ids.get(shot) || null,
    get: id => find(id),
    get sessions() { return data.sessions; },
    get shots() { return data.sessions.flatMap(s => s.shots); },
    onChange(f) { listeners.add(f); return () => listeners.delete(f); },
    exportJSON(sessionIds = null) {
      const sessions = sessionIds ? data.sessions.filter(s => sessionIds.includes(s.id)) : data.sessions;
      return JSON.stringify({ app: 'VibeGolf', kind: 'sessions', v: 1, exported: new Date(now()).toISOString(), sessions }, null, 1);
    },
    clear() { data = { v: 1, sessions: [] }; session = null; save(); },
    // Give records to a player (profiles: the first profile made on a device takes the device's records, d-… or
    // none, with their rounds). Changed records go to the sink again (a resend is an upsert). Returns how many.
    reassign(match, player) {
      let n = 0; const changed = [];
      for (const S of data.sessions) for (const r of S.shots.concat(S.rounds || [])) if (!r.guest && match(r.player || null)) { r.player = player; n++; changed.push(r); }
      if (n) { save(); if (sink) sink.send(changed.filter(r => !r.from)); }
      return n;
    },
    // Records downloaded from the account (src/sync.js): [{ device, record }] from other devices, kept as copies
    // (`from`: the device that made them) in sessions of their own (remote), never sent again, and the first to go
    // past the shot cap. A record already here is replaced (it changed on the server). Returns how many were new.
    importRemote(rows, { self = null } = {}) {
      const byId = new Map(); for (const S of data.sessions) if (S.remote) byId.set(S.id, S);
      let added = 0;
      for (const row of rows || []) {
        const r = row && row.record, dev = row && row.device;
        if (!r || typeof r.id !== 'string' || !isFinite(r.t) || !dev || dev === self) continue;
        const sid = `${dev}:${r.id.split('.')[0]}`;
        let S = byId.get(sid);
        if (!S) { S = { id: sid, remote: dev, start: r.t, mode: r.mode || 'range', page: null, shots: [], rounds: [] }; byId.set(sid, S); data.sessions.push(S); }
        const list = ROUND_KINDS.includes(r.kind) ? S.rounds : S.shots;
        const i = list.findIndex(x => x.id === r.id), rec = { ...r, from: dev };
        if (i >= 0) list[i] = rec; else { list.push(rec); added++; }
        if (r.t < S.start) S.start = r.t;
      }
      for (const S of byId.values()) { S.shots.sort((a, b) => a.t - b.t); S.rounds.sort((a, b) => a.t - b.t); }
      data.sessions.sort((a, b) => a.start - b.start);
      session = data.sessions.includes(session) ? session : null; save();
      return added;
    },
    // a player's records leave this device's numbers (moved to their own account): downloaded copies go; this
    // device's own stay (already on the server, now the other account's)
    dropRemoteOf(player) { let n = 0; for (const S of data.sessions) if (S.remote) { const k = S.shots.length; S.shots = S.shots.filter(r => r.player !== player); n += k - S.shots.length; } if (n) save(); return n; },
    // a player's own shots (guests feed nobody's); records with no player at all count as the device's
    shotsOf(player) { return data.sessions.flatMap(s => s.shots).filter(r => !r.guest && r.player === player); },
    stampNow: () => stampOf(),
    // Sessions from an exported file (another browser, or the PC app's first run): merged by session id, so
    // importing the same file twice adds nothing. Returns { added, shots, skipped } or { error }.
    importJSON(text) {
      let d; try { d = typeof text === 'string' ? JSON.parse(text) : text; } catch (e) { d = null; }
      if (!d || d.app !== 'VibeGolf' || d.kind !== 'sessions' || !Array.isArray(d.sessions)) return { error: 'That isn\'t a VibeGolf sessions file.' };
      const have = new Set(data.sessions.map(x => x.id));
      let added = 0, shots = 0, skipped = 0;
      for (const x of d.sessions) {
        if (!x || typeof x.id !== 'string' || !isFinite(x.start) || !Array.isArray(x.shots)) continue;
        if (have.has(x.id)) { skipped++; continue; }
        const ok = x.shots.filter(r => r && typeof r.id === 'string' && isFinite(r.t));
        const okR = (Array.isArray(x.rounds) ? x.rounds : []).filter(r => r && typeof r.id === 'string' && isFinite(r.t));
        if (!ok.length && !okR.length) continue;
        data.sessions.push({ ...x, shots: ok, ...(okR.length ? { rounds: okR } : {}) }); have.add(x.id); added++; shots += ok.length;
      }
      data.sessions.sort((a, b) => a.start - b.start);
      session = null; save();
      return { added, shots, skipped };
    },
  };
}

let ls = null; try { ls = typeof localStorage !== 'undefined' ? localStorage : null; } catch (e) { ls = null; }
const simFlag = typeof location !== 'undefined' && /[?&]recsim=1\b/.test(location.search);

// The page's stamp: the active player (player.js), the device, and the build fingerprint of the page's own files
// (its entry modules, physics.js, this file, and what a mode adds with addBuildFiles: the kit, a game's logic, a
// course's module), worked out once the page has loaded them (they come from the cache).
const BW = typeof window !== 'undefined' && typeof document !== 'undefined';
const build = { files: new Set(), build: null, deploy: null, timer: 0 };
let device = null;
function pageDevice() {
  if (device || !BW) return device;
  let app = false; try { app = !!(window.top && window.top.vibegolfApp); } catch (e) { app = false; }
  let standalone = false; try { standalone = !!(matchMedia('(display-mode: standalone)').matches || navigator.standalone); } catch (e) { standalone = false; }
  return (device = deviceOf({ ua: navigator.userAgent || '', maxTouch: navigator.maxTouchPoints || 0, app, standalone }));
}
async function workOutBuild() {
  const urls = [...build.files];
  const files = await Promise.all(urls.map(u => fetch(u, { cache: 'force-cache' }).then(r => (r.ok ? r.text() : null)).then(text => ({ path: repoPath(u), text })).catch(() => null)));
  build.build = buildOf(files.filter(Boolean));
  let appSha = null; try { const A = window.top && window.top.vibegolfApp; if (A && A.info) appSha = (await A.info()).game; } catch (e) { appSha = null; }
  build.deploy = deployOf({ lastModified: document.lastModified, loadedAt: performance.timeOrigin || Date.now(), appSha });
}
// a mode's own files (absolute URLs or URL objects), for the build fingerprint
export function addBuildFiles(list) {
  if (!BW) return;
  for (const u of list) if (u) build.files.add(String(u));
  clearTimeout(build.timer); build.timer = setTimeout(workOutBuild, 400);
}
if (BW) addBuildFiles([...document.querySelectorAll('script[type=module][src]')].map(s => s.src).concat([new URL('./physics.js', import.meta.url), import.meta.url]));
// a guest (src/profiles.js) carries no player id, only { level, lefty }
const pageStamp = () => { const p = activePlayer(); return { player: p.guest ? null : p.id, guest: p.guest ? (typeof p.guest === 'object' ? p.guest : true) : false, account: account.id, build: build.build, deploy: build.deploy, device: pageDevice() }; };

export const recorder = createRecorder({ storage: ls, recordSim: simFlag, stamp: pageStamp });
// The upload sink: the Supabase project when one is set (src/telemetry/supabase.js), else 'none'; localStorage
// 'vibegolf.telemetry.sink' overrides it ('none' to stop uploads on this device, 'file' to queue them for Export).
// It waits 20 s after a record arrives (so a shot's outcome joins it) and sends what's waiting when the page is hidden.
export const BACKFILL_KEY = 'vibegolf.telemetry.backfill';
// Uploads go as the signed-in account (stage 2, src/account.js); src/sync.js sets `beforeUpload` so the server knows
// the account's players before their shots arrive.
let beforeUpload = null;
export function setBeforeUpload(fn) { beforeUpload = typeof fn === 'function' ? fn : null; }
const supa = supabaseTransport({ device: () => deviceId(), auth: async () => { const t = await account.token(); return t ? { id: account.id, token: t } : null; },
  prepare: () => (beforeUpload ? beforeUpload() : true) });
if (supa) registerTransport('supabase', supa);
let sinkName = supa ? 'supabase' : 'none'; try { sinkName = (ls && ls.getItem(SINK_KEY)) || sinkName; } catch (e) { /* storage off */ }
recorder.setSink(createSink({ storage: ls, transport: sinkName, share: shareOn, getRecord: id => recorder.get(id), delay: 20e3,
  online: () => (typeof navigator === 'undefined' || navigator.onLine !== false),
  onSent: recs => recorder.markSent(Math.max(...recs.map(r => r.t || 0))) }));
// the first time this device meets a server, everything it already kept goes up too (live records only)
export function backfill(rec, sink, storage, server) {
  if (!server || sink.kind === 'none' || sink.kind === 'file' || !shareOn()) return 0;
  let done = null; try { done = storage && storage.getItem(BACKFILL_KEY); } catch (e) { done = null; }
  if (done === server) return 0;
  const n = sink.send(rec.shots.concat(rec.rounds).filter(r => !r.from));
  try { if (storage) storage.setItem(BACKFILL_KEY, server); } catch (e) { /* storage off */ }
  return n;
}
if (BW) {
  import('./sync.js');   // the account's players and records (it imports this module, so it loads after)
  // who's online (stage 3): this page tracks itself for its account's friends; never under the review tools
  import('./gate-rules.js').then(g => { if (!g.toolRun(window)) import('./online/presence.js').then(m => m.startPresence()); if (!g.toolRun(window) || window.__invites) import('./online/invite-ui.js').then(m => m.startInvites()); });
  setTimeout(() => backfill(recorder, recorder.sink, ls, SUPABASE.url), 5000);
  addEventListener('online', () => recorder.sink.flush());
  addEventListener('pagehide', () => recorder.sink.flush({ keepalive: true }));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') recorder.sink.flush({ keepalive: true }); });
  // problems for the owner's dashboard (stage 3): uncaught errors, and how long the page took to load (once a page
  // a day, or whenever it took over 5 s)
  const page = () => (location.pathname.split('/').pop() || 'index.html').slice(0, 40);
  addEventListener('error', e => { if (e && e.message) recorder.problem({ what: 'error', message: e.message, page: page(), source: String(e.filename || '').split('/').pop(), line: e.lineno, col: e.colno }); });
  addEventListener('unhandledrejection', e => { const r = e && e.reason; recorder.problem({ what: 'rejection', message: r && r.message ? r.message : String(r), page: page() }); });
  addEventListener('load', () => setTimeout(() => {
    let ms = null; try { const n = performance.getEntriesByType('navigation')[0]; ms = n ? n.loadEventEnd || n.duration : null; } catch (e) { ms = null; }
    if (!Number.isFinite(ms) || ms <= 0) return;
    const k = `vibegolf.loadT.${page()}`, day = new Date().toISOString().slice(0, 10);
    let last = null; try { last = ls && ls.getItem(k); } catch (e) { last = null; }
    if (last === day && ms < 5000) return;
    try { if (ls) ls.setItem(k, day); } catch (e) { /* blocked */ }
    recorder.problem({ what: 'load', ms, page: page() });
  }, 0));
}
