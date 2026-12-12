// A room on this device (stage 3, part B): loads the room's log from the database, keeps it up to date from Realtime,
// catches up after a gap or a reconnect, and sends this device's events one at a time (retrying while offline). The
// rules live in room.js; this is the plumbing. Everything is injectable so tests run two "devices" against a fake
// server (tests/rooms.test.mjs); connectRoom() wires the real account and Realtime.
//
// const link = connectRoom(roomId, { holes, onEvent(e), onChange() })
// await link.start() · link.post(kind, data) · link.core (room.js) · link.online (accounts with a device connected)
// · link.leave() · link.stop()
import { createRoom } from './room.js';

const RETRY = [1000, 2000, 4000, 8000, 15000];
export const ROOM_KEY = 'vibegolf.room.v1';     // the room this device is playing in, for coming back to it

export function createRoomLink({ roomId, me, holes = 9, rpc, channel = null, onEvent = () => {}, onChange = () => {}, onError = () => {},
  schedule = (f, ms) => setTimeout(f, ms), now = () => Date.now() }) {
  const core = createRoom({ me, holes });
  let ch = null, busy = null, stopped = false, online = new Set();
  const queue = [];
  let sending = false;

  async function fetchFrom(after) {
    const r = await rpc('room_get', { p_room: roomId, p_after: after });
    if (!r || !r.ok || !r.data) return null;
    return r.data;
  }
  // serialise loads and catch-ups so events apply in order
  const serial = f => (busy = (busy || Promise.resolve()).then(f, f));
  async function start() {
    const v = await serial(async () => { const d = await fetchFrom(0); if (d) { core.load(d); onChange(); } return d; });
    if (!v) return false;
    if (channel && !ch) {
      ch = channel(`room:${roomId}`, {
        presenceKey: me || '',
        onBroadcast: (event, payload) => { if (event === 'ev') got(payload); },
        onPresence: map => { online = new Set(Object.keys(map)); onChange(); },
        onState: s => { if (s === 'joined') catchUp(); },
      });
      if (ch.track) ch.track({ at: now() });
    }
    return true;
  }
  function got(e) {
    if (stopped || !e) return;
    e.rt = now();
    const r = core.apply(e);
    if (r === 'gap') { catchUp(); return; }
    if (r === 'ok') { onEvent(e); onChange(); }
  }
  function catchUp() {
    return serial(async () => {
      if (stopped) return;
      const d = await fetchFrom(core.seq);
      if (!d) return;
      core.snapshot(d);
      for (const e of d.events || []) { if (core.apply(e) === 'ok') onEvent(e); }
      onChange();
    });
  }
  // this device's events: in order, one at a time; kept and retried while the network is down, dropped when refused
  function post(kind, data = {}) {
    queue.push({ kind, data, tries: 0 });
    pump();
  }
  async function pump() {
    if (sending || stopped || !queue.length) return;
    sending = true;
    const q = queue[0];
    const r = await rpc('room_post', { p_room: roomId, p_kind: q.kind, p_data: q.data });
    sending = false;
    if (r && r.ok) { queue.shift(); pump(); return; }
    const transient = !r || r.why === 'offline' || r.why === 'code' || (r.status >= 500) || r.status === 0;
    if (transient && q.tries < 40) { q.tries++; schedule(pump, RETRY[Math.min(q.tries - 1, RETRY.length - 1)]); return; }
    queue.shift(); onError(q, r); pump();
  }
  async function act(name, args) {
    const r = await rpc(name, { p_room: roomId, ...args });
    await catchUp();
    return r;
  }

  return {
    core, start, post, catchUp, got,
    get online() { return online; },
    get pending() { return queue.length; },
    invite: friend => act('room_invite', { p_friend: friend }),
    set: (mode, target, play) => act('room_set', { p_mode: mode, p_target: target, p_play: play }),
    tee: (acc, tee) => act('room_tee', { p_account: acc, p_tee: tee }),
    begin: settings => act('room_start', { p_settings: settings }),
    leave: () => act('room_leave', {}),
    stop() { stopped = true; if (ch && ch.leave) ch.leave(); ch = null; },
  };
}

// the room this device is in, kept so a reload (or the course page) finds it again
export function rememberRoom(storage, room) {
  try { if (room) storage.setItem(ROOM_KEY, JSON.stringify({ id: room.id, mode: room.mode, target: room.target, at: Date.now() })); else storage.removeItem(ROOM_KEY); } catch (e) { /* storage off */ }
}
export function rememberedRoom(storage, maxAge = 12 * 3600e3) {
  try { const r = JSON.parse(storage.getItem(ROOM_KEY) || 'null'); return r && r.id && Date.now() - r.at < maxAge ? r : null; } catch (e) { return null; }
}
