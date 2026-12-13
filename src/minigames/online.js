// A mini game page opened from a room (`?room=<id>`, stage 3, part B): join the room, seat everyone who was in it at
// the start, and hand the game to the kit's online mode (kit.online), which plays this device's own seat as usual and
// every friend's from the room. The page gives the game's three parts: play(data) for a friend's shot (or one of
// ours on a load), skip({ penalty }) for a turn passed over, and status(player) for the column's line.
//
//   if (!(await playOnline(kit, { mode: 'horse', play, skip, status, options: room => ({ word }) }))) kit.showStart();
//
// The review tools hand in a stand-in link (window.__roomLink), as on the course (tools/online/games-check.mjs).
import { account } from '../account.js';
import { toolRun } from '../gate-rules.js';
import { COLORS } from '../online/room.js';
import { seatsAtStart } from '../online/game-room.js';

export const ROOM_ID = new URLSearchParams(location.search).get('room');

export async function playOnline(kit, { mode, play, skip, status, options = () => ({}) }) {
  if (!ROOM_ID) return false;
  const fake = window.__roomLink;
  if (!fake && (!account.signedIn || toolRun(window))) return false;
  let sink = null;
  const opts = { holes: 1, onEvent: e => { if (sink) sink.event(e); }, onChange: () => { if (sink) sink.change(); } };
  const net = fake ? null : await import('../online/rooms-net.js');
  const link = fake ? fake(opts) : net.connectRoom(ROOM_ID, opts);
  const ok = await link.start();
  const C = link.core, R = C.room, me = fake ? (link.me || 'me') : account.id;
  if (!ok || !R || R.mode !== mode || R.state === 'open' || R.state === 'closed' || !C.mine) {
    link.stop(); kit.toast('That room isn&rsquo;t playing this game now: playing on your own', 3200); return false;
  }
  const seats = seatsAtStart({ players: [...C.S.players.values()], events: C.S.events })
    .map(s => ({ ...s, color: (C.player(s.account) || {}).color || COLORS[(s.seat - 1) % COLORS.length] }));
  if (!seats.some(s => s.account === me)) { link.stop(); kit.toast('You weren&rsquo;t in that game when it started', 3200); return false; }
  if (net) net.rooms.remember(R);
  sink = kit.online({
    link, me, roomId: ROOM_ID, seats, options: options(R), seed: (R.settings && R.settings.seed) || 1, loaded: C.S.events.slice(),
    play, skip, status,
    onEnd: () => { if (C.isHost) link.post('done', {}); if (net) net.rooms.forget(); },
    // back after the host played on without us: the room takes us back, then we say from which turn we play again
    rejoin: async from => {
      if (fake) { if (link.rejoin) link.rejoin(from); return; }
      const r = await net.rooms.answer(ROOM_ID, true);
      if (!r.ok) { kit.toast('Couldn&rsquo;t rejoin: try again', 2400); return; }
      await link.catchUp();
      link.post('back', { from });
    },
  });
  return true;
}
