// Sync (stage 2 of the profiles plan, the project's claude/brief-profiles-stage2.md): the device's household mirrors
// the signed-in account's players, and the account's records reach every device. Every server call goes through the
// account (src/account.js) or the upload sink (src/telemetry/sink.js), so a host change stays contained.
//
//   Players  pushed on change (a moment after), pulled on start and when the page comes back; per player the latest
//            `updated` wins (the server's sync_players() and profiles.applyRemote agree); a deleted player goes from
//            every device. Only the signed-in account's players are on a device: another account signing in starts
//            the household empty (profiles.bindAccount).
//   First sign-in on a device with stage 1 players: they join the account as they are (no merging by name, ever),
//            the device's records sent before accounts are claimed (claim_device), then the account's other players
//            come down. Two players with one name get a note pointing at Merge.
//   Records  up through the sink, as the account (src/recorder.js). Down: on a new device each player's newest
//            records first (PAGE a player: enough for My game's 40 a club and the course stats), then everything
//            changed since (updated_at), then older history a page at a time in the background until the device's
//            shot cap (recorder MAX_SHOTS) is near; the account holds everything. Downloaded records are copies
//            (recorder.importRemote) and never go up again.
//   Merge and move out run the server's functions, then change the device's store the same way.
//
// Pure core: createSync({ account, profiles, recorder, storage, device, now, schedule }); the page's instance runs
// itself (signed in, not under the review tools' bypass).

export const SYNC_KEY = 'vibegolf.sync.v1';
export const PAGE = 400;             // records a page, a player (newest first on a new device)
const PLAYERS_EVERY = 30e3, RECORDS_EVERY = 5 * 60e3, HISTORY_GAP = 3e3;

export function createSync({ account, profiles, recorder, storage = null, device = () => null, now = () => Date.now(),
  schedule = (f, ms) => setTimeout(f, ms), maxShots = 2500, onMerged = null } = {}) {
  let st = {};
  try { st = (storage && JSON.parse(storage.getItem(SYNC_KEY) || 'null')) || {}; } catch (e) { st = {}; }
  const save = () => { try { if (storage) storage.setItem(SYNC_KEY, JSON.stringify(st)); } catch (e) { /* blocked */ } };
  const subs = new Set();
  let status = { state: 'idle', at: st.at || 0, why: null };
  const setStatus = (s) => { status = { ...status, ...s }; for (const f of subs) { try { f(status); } catch (e) { /* listener */ } } };
  const me = () => account.id;
  const iso = ms => new Date(ms).toISOString();
  const enc = encodeURIComponent;

  // the household and this sync's state follow the signed-in account
  function bind() {
    if (!account.signedIn) return null;
    const how = profiles.bindAccount(me());
    if (st.account !== me()) { st = { account: me(), hist: {}, cursor: null, claimed: false, at: 0, lastPull: 0 }; save(); }
    return how;
  }

  let pBusy = null, pAgain = false;
  async function syncPlayers() {
    if (!account.signedIn) return { ok: false, why: 'signed-out' };
    if (pBusy) { pAgain = true; return pBusy; }
    pBusy = (async () => {
      bind();
      setStatus({ state: 'busy' });
      const r = await account.rpc('sync_players', { p_rows: profiles.dirtyRows() });
      if (r.ok && Array.isArray(r.data)) {
        profiles.applyRemote(r.data);
        st.at = now(); save();
        setStatus({ state: 'ok', at: st.at, why: null });
        return { ok: true };
      }
      setStatus({ state: r.why === 'code' ? 'code' : r.why === 'offline' ? 'offline' : 'error', why: r.why });
      return { ok: false, why: r.why };
    })();
    try { return await pBusy; } finally { pBusy = null; if (pAgain) { pAgain = false; schedule(syncPlayers, 0); } }
  }

  // the device's earlier records become the account's (once)
  async function claim() {
    if (st.claimed || !device()) return true;
    const r = await account.rpc('claim_device', { device: device() });
    if (r.ok) { st.claimed = true; save(); }
    return r.ok;
  }

  async function page(q) {
    const r = await account.get(`play_records?select=device,record,updated_at&account=eq.${enc(me())}&device=neq.${enc(device() || '-')}&${q}`);
    return r.ok && Array.isArray(r.data) ? r.data : null;
  }
  // the records other devices sent: newest first on a new device, then what changed since the last pull
  let rBusy = null;
  async function pullRecords() {
    if (!account.signedIn) return false;
    if (rBusy) return rBusy;
    rBusy = (async () => {
      bind();
      if (!st.cursor) {                          // where "changed since" starts: the server's own latest time, not our clock
        const r = await account.get(`play_records?select=updated_at&account=eq.${enc(me())}&order=updated_at.desc&limit=1`);
        if (!r.ok || !Array.isArray(r.data)) return false;
        st.cursor = r.data.length ? r.data[0].updated_at : '1970-01-01T00:00:00Z'; save();
      }
      // each player this device hasn't fetched yet (all of them on a new device): their newest records first
      for (const p of profiles.players) {
        if (st.hist[p.id]) continue;
        {
          const rows = await page(`player=eq.${enc(p.id)}&order=t.desc.nullslast&limit=${PAGE}`);
          if (!rows) return false;
          recorder.importRemote(rows, { self: device() });
          const ts = rows.map(x => x.record && x.record.t).filter(Number.isFinite);
          st.hist[p.id] = { oldest: ts.length ? Math.min(...ts) : null, done: rows.length < PAGE }; save();
        }
      }
      for (let i = 0; i < 50; i++) {             // what changed since (other devices' new shots, merges)
        const rows = await page(`updated_at=gt.${enc(st.cursor)}&order=updated_at.asc&limit=${PAGE}`);
        if (!rows) return false;
        if (rows.length) { recorder.importRemote(rows, { self: device() }); st.cursor = rows[rows.length - 1].updated_at; save(); }
        if (rows.length < PAGE) break;
      }
      st.lastPull = now(); save();
      schedule(history, HISTORY_GAP);
      return true;
    })();
    try { return await rBusy; } finally { rBusy = null; }
  }
  // older history, a page at a time, while the device has room
  let hBusy = false;
  async function history() {
    if (hBusy || !account.signedIn) return;
    hBusy = true;
    try {
      const p = profiles.players.find(x => st.hist[x.id] && !st.hist[x.id].done && st.hist[x.id].oldest);
      if (!p || recorder.shots.length > maxShots * 0.9) return;
      const h = st.hist[p.id];
      const rows = await page(`player=eq.${enc(p.id)}&t=lt.${enc(iso(h.oldest))}&order=t.desc&limit=${PAGE}`);
      if (!rows) return;
      recorder.importRemote(rows, { self: device() });
      const ts = rows.map(x => x.record && x.record.t).filter(Number.isFinite);
      if (ts.length) h.oldest = Math.min(...ts);
      h.done = rows.length < PAGE; save();
      schedule(history, HISTORY_GAP);
    } finally { hBusy = false; }
  }

  // After a sign-in (and at start when the household isn't this account's yet): players up and down, the device's
  // earlier records claimed, the queue sent, then the account's records down.
  async function signedIn() {
    const how = bind();
    if (!how) return { ok: false };
    const p = await syncPlayers();
    if (p.ok) { await claim(); if (recorder.sink) await recorder.sink.flush(); pullRecords(); }
    return { ok: p.ok, how, same: profiles.sameNames() };
  }

  // before the sink sends: the household must be this account's and the server must know its players
  async function beforeUpload() {
    if (!account.signedIn || profiles.account !== me()) return false;
    if (profiles.dirtyRows().length) return (await syncPlayers()).ok;
    return true;
  }

  // one player into another, both this account's
  async function merge(from, into) {
    if (from === into) return { ok: false, why: 'same' };
    await beforeUpload();
    if (recorder.sink) await recorder.sink.flush();
    const r = await account.rpc('merge_players', { p_from: from, p_into: into });
    if (!r.ok) return r;
    recorder.reassign(p => p === from, into);
    profiles.remove(from, { tomb: false });
    if (onMerged) onMerged(from, into);
    await syncPlayers();
    return { ok: true, n: r.data };
  }

  // Moving a player out to their own account (both sides agree): this account's offer, then the player's code
  // signs in once to accept it. The player's session is used for that call only and signed out at once; this device
  // stays signed in as before.
  async function offer(player) {
    await beforeUpload();
    if (recorder.sink) await recorder.sink.flush();
    const r = await account.rpc('offer_player', { p_player: player });
    return r.ok ? { ok: true, secret: r.data } : r;
  }
  async function moveOut(player, secret, email, code) {
    const x = await account.exchange(email, code);
    if (!x.ok) return x;
    const t = x.session.access_token;
    const r = await account.rpc('accept_player', { p_secret: secret }, { token: t });
    account.dropToken(t);
    if (!r.ok) return { ok: false, why: r.data && /already yours/.test(r.data.message || '') ? 'same-account' : r.why };
    profiles.remove(player, { tomb: false });
    recorder.dropRemoteOf(player);
    await syncPlayers();
    return { ok: true };
  }

  // the account holder: the one player friends see (stage 3)
  async function setHolder(player) {
    await beforeUpload();
    const r = await account.rpc('set_holder', { p_player: player });
    if (r.ok) await syncPlayers();
    return r;
  }

  // Sign out: what's changed goes up first if it can (a few seconds at most); unsent shots stay queued for this
  // account's next sign-in
  async function signOut() {
    const wait = ms => new Promise(r => schedule(r, ms));
    try { await Promise.race([(async () => { await beforeUpload(); if (recorder.sink) await recorder.sink.flush(); })(), wait(4000)]); } catch (e) { /* offline */ }
    await account.signOut();
    setStatus({ state: 'idle' });
  }

  // at start and when the page comes back
  async function tick({ force = false } = {}) {
    if (!account.signedIn) return;
    if (profiles.account !== me() || !st.claimed) return signedIn();
    const t = now();
    if (force || t - (st.at || 0) > PLAYERS_EVERY || profiles.dirtyRows().length) await syncPlayers();
    if (force || t - (st.lastPull || 0) > RECORDS_EVERY) pullRecords();
  }

  return {
    syncPlayers, pullRecords, history, signedIn, beforeUpload, merge, offer, moveOut, signOut, tick, claim, setHolder,
    get status() { return status; },
    get state() { return st; },
    onStatus(f) { subs.add(f); return () => subs.delete(f); },
  };
}

// ---- the page's instance ----
import { account } from './account.js';
import { profiles } from './profiles.js';
import { recorder, setBeforeUpload, MAX_SHOTS } from './recorder.js';
import { deviceId } from './telemetry/player.js';
import { mergeDrives } from './drives.js';
import { toolRun } from './gate-rules.js';

let ls = null; try { ls = typeof localStorage !== 'undefined' ? localStorage : null; } catch (e) { ls = null; }
export const sync = createSync({ account, profiles, recorder, storage: ls, device: () => deviceId(), maxShots: MAX_SHOTS, onMerged: mergeDrives });
setBeforeUpload(() => sync.beforeUpload());
if (typeof window !== 'undefined' && typeof document !== 'undefined' && !toolRun(window)) {
  let timer = 0;
  profiles.onChange(() => { clearTimeout(timer); timer = setTimeout(() => { if (account.signedIn && profiles.account === account.id && profiles.dirtyRows().length) sync.syncPlayers(); }, 1500); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sync.tick(); });
  addEventListener('online', () => sync.tick({ force: true }));
  setTimeout(() => sync.tick(), 1200);
}
