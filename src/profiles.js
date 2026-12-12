// Player profiles on this device (stage 1 of the profiles plan, claude/brief-profiles-stage1.md; Rhys's picks of
// 11 December 2026). Several players a device, each with a name, a distance level, a hand, the Simple or Detailed shot
// view, preferred tees and a bag; plus a one-tap Guest whose shots feed nobody's numbers.
//
// Pure core: createProfiles({ storage, session }) takes its storage (localStorage for the household, sessionStorage
// for a guest at the tee), so it runs in node. `profiles` at the bottom is the page's instance, and it tells the play
// data stamp who is hitting (src/telemetry/player.js setPlayerSource).
//
// Stored for stage 2's sync without a reshape: the household is one versioned object under its own key; each profile
// has a UUID made here (it becomes the server's key unchanged) and `updated` on every change, which sync goes by.
//
// Who is hitting, in order: a round's line-up (startLineup: courses and mini games follow turn order; the page holds
// it), else a guest picked at the tee this session (the range's "Who's hitting?"), else the household's active
// profile, else nobody (no profiles yet: the stamp falls back to the device id).
import { setPlayerSource } from './telemetry/player.js';
import { LEVEL_BAGS, DEFAULT_BAG, cleanBag } from './world/clubs.js';

export const STORE_KEY = 'vibegolf.players.v1';
export const GUEST_KEY = 'vibegolf.guest.v1';         // session storage: a guest at the tee, gone with the session
// Five distance levels by driver carry (Rhys, 11 December 2026); they only seed a profile, real shots take over
export const LEVELS = [
  { id: 'junior', name: 'Junior', driver: 120 },
  { id: 'short', name: 'Short', driver: 170 },
  { id: 'average', name: 'Average', driver: 215 },
  { id: 'long', name: 'Long', driver: 255 },
  { id: 'tour', name: 'Tour', driver: 285 },
];
export const levelOf = id => LEVELS.find(l => l.id === id) || null;
export const NAME_MAX = 14;
// avatar colours, picked from the id so a player keeps theirs
export const AVATAR = ['#f5c542', '#6ee38a', '#7cc4ff', '#ff9d6e', '#d79bff', '#ff7aa8', '#9be7d8', '#e3d38a'];
export const avatarColor = p => (p && p.kind === 'guest' ? '#a9bcc2' : AVATAR[[...String(p && p.id || '')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % AVATAR.length]);
export const initial = p => (String(p && p.name || '?').trim()[0] || '?').toUpperCase();

const uuidOf = () => {
  try { if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID(); } catch (e) { /* fall through */ }
  const h = () => Math.floor(Math.random() * 0x10000).toString(16).padStart(4, '0');
  return `${h()}${h()}-${h()}-4${h().slice(1)}-${(8 + Math.floor(Math.random() * 4)).toString(16)}${h().slice(1)}-${h()}${h()}${h()}`;
};
const cleanName = n => String(n || '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
const cleanTees = t => (t === 'suggested' || t == null ? 'suggested' : Number.isInteger(+t) && +t >= 0 && +t < 6 ? +t : 'suggested');

export function createProfiles({ storage = null, session = null, now = () => Date.now(), uuid = uuidOf, device = {} } = {}) {
  // device: { lefty, picsDetail } read when the first profile is made (it inherits the device's old switches)
  let H = { v: 1, profiles: [], active: null, updated: 0 };
  try { const s = storage && JSON.parse(storage.getItem(STORE_KEY) || 'null'); if (s && s.v === 1 && Array.isArray(s.profiles)) H = s; } catch (e) { /* corrupt or blocked */ }
  let guest = null;
  try { const g = session && JSON.parse(session.getItem(GUEST_KEY) || 'null'); if (g && levelOf(g.level)) guest = { level: g.level, lefty: !!g.lefty, on: !!g.on }; } catch (e) { guest = null; }
  let lineup = null;
  const listeners = new Set();
  const emit = () => { for (const f of listeners) { try { f(); } catch (e) { /* a listener's problem */ } } };
  function save() {
    H.updated = now();
    try { if (storage) storage.setItem(STORE_KEY, JSON.stringify(H)); } catch (e) { /* full or blocked: memory only */ }
    emit();
  }
  function saveGuest() { try { if (session) { if (guest) session.setItem(GUEST_KEY, JSON.stringify(guest)); else session.removeItem(GUEST_KEY); } } catch (e) { /* blocked */ } emit(); }
  const get = id => H.profiles.find(p => p.id === id) || null;
  // the entry everything reads: a profile, or a guest (no id that outlives the session)
  const asEntry = p => (p ? { kind: 'profile', ...p } : null);
  const guestEntry = (g, n = 0) => ({ kind: 'guest', id: null, name: n > 1 ? `Guest ${n}` : 'Guest', level: g.level, lefty: !!g.lefty, picsDetail: false, tees: 'suggested', bag: LEVEL_BAGS[g.level] || DEFAULT_BAG });

  function add({ name, level = 'average', lefty, picsDetail, bag, tees = 'suggested' } = {}) {
    const first = H.profiles.length === 0, t = now();
    const p = {
      id: uuid(), name: cleanName(name) || `Player ${H.profiles.length + 1}`, level: levelOf(level) ? level : 'average',
      lefty: lefty !== undefined ? !!lefty : first ? !!device.lefty : false,
      picsDetail: picsDetail !== undefined ? !!picsDetail : first ? !!device.picsDetail : false,
      tees: cleanTees(tees), bag: cleanBag(bag && bag.length ? bag : LEVEL_BAGS[level] || DEFAULT_BAG), created: t, updated: t,
    };
    H.profiles.push(p);
    if (first || !get(H.active)) H.active = p.id;
    save();
    return { profile: p, first };
  }
  function update(id, patch = {}) {
    const p = get(id); if (!p) return null;
    if (patch.name !== undefined) p.name = cleanName(patch.name) || p.name;
    if (patch.level !== undefined && levelOf(patch.level)) p.level = patch.level;
    if (patch.lefty !== undefined) p.lefty = !!patch.lefty;
    if (patch.picsDetail !== undefined) p.picsDetail = !!patch.picsDetail;
    if (patch.tees !== undefined) p.tees = cleanTees(patch.tees);
    if (patch.bag !== undefined) p.bag = cleanBag(patch.bag);
    if (patch.share !== undefined) p.share = !!patch.share;
    p.updated = now(); save();
    return p;
  }
  // remove a player; on an account (stage 2) a synced one leaves a tombstone so every device drops it
  function remove(id, { tomb = true } = {}) {
    const i = H.profiles.findIndex(p => p.id === id); if (i < 0) return false;
    H.profiles.splice(i, 1);
    if (H.active === id) H.active = H.profiles[0] ? H.profiles[0].id : null;
    if (H.synced && id in H.synced) { if (tomb) (H.gone = H.gone || []).push({ id, updated: now() }); delete H.synced[id]; }
    save(); return true;
  }

  // ---- stage 2: the household mirrors the signed-in account's players (src/sync.js) ----
  // H.account: the account these profiles belong to (null: made before accounts); H.synced: id → the `updated` the
  // server last had; H.gone: players removed here, to send as deleted.
  // 'same' | 'first' (this household joins the account as it is) | 'switch' (another account: start empty)
  function bindAccount(acc) {
    if (H.account === acc) return 'same';
    if (!H.account) { H.account = acc; H.synced = {}; H.gone = []; save(); return 'first'; }
    H = { v: 1, profiles: [], active: null, updated: 0, account: acc, synced: {}, gone: [] };
    lineup = null; save(); return 'switch';
  }
  // everything gone from this device (Delete my data)
  function reset() { H = { v: 1, profiles: [], active: null, updated: 0, account: null, synced: {}, gone: [] }; lineup = null; save(); }
  // the rows to push: changed or new players, and the removed ones as deleted
  function dirtyRows() {
    const syn = H.synced || {};
    return H.profiles.filter(p => !(syn[p.id] >= p.updated)).map(p => toRow(p))
      .concat((H.gone || []).map(g => ({ id: g.id, name: 'x', level: 'average', updated: g.updated, deleted: true })));
  }
  // the server's rows → the household: latest `updated` wins; deleted ones and synced ones the server no longer has
  // (merged, moved out, deleted on another device) go
  function applyRemote(rows = []) {
    const before = JSON.stringify([H.profiles, H.synced, H.gone, H.active]);
    const syn = H.synced = H.synced || {}, seen = new Set();
    for (const r of rows) {
      const id = r.id, up = typeof r.updated === 'number' ? r.updated : Date.parse(r.updated) || 0;
      seen.add(id);
      H.gone = (H.gone || []).filter(g => !(g.id === id && (r.deleted || up >= g.updated)));
      const i = H.profiles.findIndex(p => p.id === id);
      if (r.deleted) { if (i >= 0) H.profiles.splice(i, 1); delete syn[id]; continue; }
      const mine = i >= 0 ? H.profiles[i] : null;
      if (mine && mine.updated > up) continue;                 // ours is newer: it goes up next
      const p = fromRow(r, up);
      if (mine) H.profiles[i] = p; else H.profiles.push(p);
      syn[id] = up;
    }
    for (const id of Object.keys(syn)) if (!seen.has(id)) { const i = H.profiles.findIndex(p => p.id === id); if (i >= 0) H.profiles.splice(i, 1); delete syn[id]; }
    if (!get(H.active)) H.active = H.profiles[0] ? H.profiles[0].id : null;
    if (JSON.stringify([H.profiles, H.synced, H.gone, H.active]) !== before) save();
  }
  const toRow = p => ({ id: p.id, name: p.name, level: p.level, lefty: !!p.lefty, pics_detail: !!p.picsDetail, tees: String(p.tees ?? 'suggested'),
    bag: p.bag || [], share: p.share !== false, created: p.created, updated: p.updated, deleted: false });
  const fromRow = (r, up) => ({ id: r.id, name: cleanName(r.name) || 'Player', level: levelOf(r.level) ? r.level : 'average', lefty: !!r.lefty,
    picsDetail: !!(r.pics_detail ?? r.picsDetail), tees: cleanTees(r.tees === 'suggested' ? 'suggested' : r.tees == null ? 'suggested' : +r.tees),
    bag: cleanBag(Array.isArray(r.bag) ? r.bag : []), share: r.share !== false, holder: !!r.holder,
    created: typeof r.created === 'number' ? r.created : Date.parse(r.created) || up, updated: up });
  // the account holder (stage 3): the one player friends see; flagged on the server, else the oldest
  function holderId() {
    const ps = H.profiles.slice(); if (!ps.length) return null;
    const f = ps.find(p => p.holder); if (f) return f.id;
    return ps.sort((a, b) => (a.created || 0) - (b.created || 0) || (a.id < b.id ? -1 : 1))[0].id;
  }
  // players that share a name (the Merge note after a first sign-in)
  function sameNames() {
    const by = new Map();
    for (const p of H.profiles) { const k = p.name.trim().toLowerCase(); by.set(k, (by.get(k) || []).concat(p)); }
    return [...by.values()].filter(l => l.length > 1);
  }
  // a profile becomes who is hitting (and the guest steps aside)
  function setActive(id) {
    if (!get(id)) return false;
    H.active = id; save();
    if (guest && guest.on) { guest.on = false; saveGuest(); }
    return true;
  }
  // a guest at the tee: a level and a hand, this session only
  function setGuest({ level = 'average', lefty = false } = {}) { guest = { level: levelOf(level) ? level : 'average', lefty: !!lefty, on: true }; saveGuest(); return guestEntry(guest); }
  function clearGuest() { guest = null; saveGuest(); }

  // Who is hitting now: the round's line-up, a guest at the tee, the active profile, or null (no profiles)
  function current() {
    if (lineup && lineup.entries.length) return lineup.entries[lineup.turn];
    if (guest && guest.on) return guestEntry(guest);
    return asEntry(get(H.active)) || null;
  }

  // A round's line-up: entries in hitting order ({ kind: 'profile', id } or { kind: 'guest', level, lefty }, each with
  // an optional tee), turn order with next(). Held by the page; nothing about guests is stored.
  function startLineup(list = []) {
    let g = 0;
    const entries = list.map(e => {
      if (e.kind === 'guest') { g++; return { ...guestEntry({ level: e.level || 'average', lefty: !!e.lefty }, 0), name: e.name || null, tee: e.tee ?? null, seat: g }; }
      const p = get(e.id); return p ? { kind: 'profile', ...p, tee: e.tee ?? null } : null;
    }).filter(Boolean);
    const guests = entries.filter(e => e.kind === 'guest');
    guests.forEach((e, i) => { if (!e.name) e.name = guests.length > 1 ? `Guest ${i + 1}` : 'Guest'; });
    lineup = { entries, turn: 0 };
    emit();
    return api.lineup;
  }
  function endLineup() { lineup = null; emit(); }

  const api = {
    get players() { return H.profiles.slice(); },
    get household() { return H; },
    get activeId() { return H.active; },
    get guest() { return guest && guest.on ? guestEntry(guest) : null; },
    get lineup() {
      if (!lineup) return null;
      return {
        entries: lineup.entries, get turn() { return lineup ? lineup.turn : 0 },
        current: () => (lineup ? lineup.entries[lineup.turn] : null),
        next: () => { if (!lineup) return null; lineup.turn = (lineup.turn + 1) % lineup.entries.length; emit(); return lineup.entries[lineup.turn]; },
        setTurn: i => { if (!lineup) return null; lineup.turn = ((i % lineup.entries.length) + lineup.entries.length) % lineup.entries.length; emit(); return lineup.entries[lineup.turn]; },
      };
    },
    get, add, update, remove, setActive, bindAccount, dirtyRows, applyRemote, sameNames, reset, holderId,
    get account() { return H.account || null; }, setGuest, clearGuest, current, startLineup, endLineup,
    activePlayer: current,
    onChange(f) { listeners.add(f); return () => listeners.delete(f); },
    // re-read storage (another tab or page changed it)
    reload() { try { const s = storage && JSON.parse(storage.getItem(STORE_KEY) || 'null'); if (s && s.v === 1 && Array.isArray(s.profiles)) H = s; } catch (e) { /* keep */ } emit(); },
    // what the play-data stamp needs (src/telemetry/player.js): never a name
    stampOf(e = current()) {
      if (!e) return null;
      return e.kind === 'guest' ? { id: 'guest', guest: { level: e.level, lefty: !!e.lefty }, level: e.level, hand: e.lefty ? 'L' : 'R' }
        : { id: e.id, guest: false, level: e.level, hand: e.lefty ? 'L' : 'R' };
    },
  };
  return api;
}

// the page's instance
let ls = null, ss = null;
try { ls = typeof localStorage !== 'undefined' ? localStorage : null; } catch (e) { ls = null; }
try { ss = typeof sessionStorage !== 'undefined' ? sessionStorage : null; } catch (e) { ss = null; }
const dev = k => { try { return !!ls && ls.getItem(k) === '1'; } catch (e) { return false; } };
export const profiles = createProfiles({ storage: ls, session: ss, device: { get lefty() { return dev('vibegolf.lefty'); }, get picsDetail() { return dev('vibegolf.pics.detail'); } } });
setPlayerSource(() => profiles.stampOf());
if (typeof window !== 'undefined') addEventListener('storage', e => { if (e.key === STORE_KEY) profiles.reload(); });
