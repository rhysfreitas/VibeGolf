// Rooms on the real server (stage 3, part B): the account's calls and the page's shared Realtime connection, handed
// to room-link.js; and the invites this account is sent (u:<account>), which show as a card on any page (invite-ui.js).
import { account } from '../account.js';
import { sharedRealtime } from './presence.js';
import { createRoomLink, rememberRoom, rememberedRoom } from './room-link.js';

const rpc = (name, args = {}) => account.rpc(name, args);
let store = null; try { store = localStorage; } catch (e) { store = null; }

export function connectRoom(roomId, opts = {}) {
  return createRoomLink({ roomId, me: account.id, rpc, channel: (t, o) => sharedRealtime().channel(t, o), ...opts });
}
export const rooms = {
  async open(mode, target, play) { const r = await rpc('room_open', { p_mode: mode, p_target: target, p_play: play }); if (r.ok && r.data) rememberRoom(store, r.data.room); return r; },
  async answer(roomId, join) { const r = await rpc('room_answer', { p_room: roomId, p_join: !!join }); if (r.ok && join && r.data && r.data.room) rememberRoom(store, r.data.room); return r; },
  mine: () => rpc('my_rooms'),
  remembered: () => (store ? rememberedRoom(store) : null),
  forget: () => store && rememberRoom(store, null),
  remember: room => store && rememberRoom(store, room),
};
// invites as they arrive: f({ room, from, account })
export function onInvite(f) {
  if (!account.signedIn) return () => {};
  const ch = sharedRealtime().channel(`u:${account.id}`, { onBroadcast: (event, payload) => { if (event === 'invite' && payload) f(payload); } });
  return () => ch.leave();
}
