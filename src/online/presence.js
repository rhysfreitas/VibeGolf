// Who's online (stage 3): every page of a signed-in device tracks itself on its account's private presence topic
// p:<account> (one channel, a few messages a visit: well inside the free plan's limits), saying only where it is
// ("Playing Red Mesa", "Shape It", "Practising", "On the menu"; catalog.js placeOf). The Online page also listens to
// each friend's topic (watchFriends). The realtime.messages policies let an account track only its own topic and hear
// its own and its friends' (supabase/migrations/20261212010000_friends.sql). Started by recorder.js on every page,
// never under the review tools (gate-rules toolRun).
import { account } from '../account.js';
import { SUPABASE } from '../telemetry/supabase.js';
import { deviceId } from '../telemetry/player.js';
import { createRealtime } from './realtime.js';
import { placeOf } from './catalog.js';

let rt = null, mine = null, mineFor = null;
const rtNow = () => rt || (rt = createRealtime({ url: SUPABASE.url, key: SUPABASE.key, token: () => account.token() }));
// the page's one Realtime connection, shared with rooms (rooms-net.js)
export const sharedRealtime = () => rtNow();

export function startPresence() {
  if (!account.signedIn || typeof location === 'undefined') return null;
  if (mine && mineFor === account.id) return mine;
  if (mine) { mine.leave(); mine = null; }
  mineFor = account.id;
  mine = rtNow().channel(`p:${account.id}`, { presenceKey: deviceId() });
  mine.track({ where: placeOf(location.pathname, location.search), at: Date.now() });
  return mine;
}

// the Online page: { [account]: { where, at } } for every friend with a device online now
export function watchFriends(ids, onChange) {
  const live = {}, chans = [];
  for (const id of ids) {
    chans.push(rtNow().channel(`p:${id}`, { onPresence: map => {
      const metas = Object.values(map).flat();
      if (metas.length) live[id] = metas.sort((a, b) => (b.at || 0) - (a.at || 0))[0]; else delete live[id];
      onChange({ ...live });
    } }));
  }
  return () => { for (const c of chans) c.leave(); };
}

if (typeof window !== 'undefined') {
  account.onChange(() => { if (account.signedIn) startPresence(); else if (mine) { mine.leave(); mine = null; mineFor = null; } });
  addEventListener('online', () => rt && rt.reconnect());
}
