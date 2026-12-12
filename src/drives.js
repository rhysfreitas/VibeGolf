// Recent driver distances (total yards), shared by the range and the courses so a round can suggest a tee set.
// Per player since profiles (claude/brief-profiles-stage1.md): each profile keeps its own list
// (vibegolf.drives.v1.<id>); the device's old list belongs to the first profile made on it (adoptDeviceDrives).
// Guests keep none. A failing localStorage just means no suggestion.
import { profiles } from './profiles.js';
const KEY = 'vibegolf.drives.v1', MAX = 30;
const keyOf = p => (p === undefined ? keyOf(profiles.current()) : !p ? KEY : p.kind === 'guest' ? null : `${KEY}.${p.id}`);
const read = k => { try { const a = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(a) ? a.filter(n => n > 40 && n < 420) : []; } catch (e) { return []; } };

// player: a profile or line-up entry (default: whoever is hitting now); null = the device's list (no profiles)
export function recentDrives(player) { const k = keyOf(player); return k ? read(k) : []; }
export function recordDrive(totalYd, player) {
  if (!(totalYd > 40 && totalYd < 420)) return;
  const k = keyOf(player); if (!k) return;
  try { const a = read(k); a.push(Math.round(totalYd)); localStorage.setItem(k, JSON.stringify(a.slice(-MAX))); } catch (e) { /* storage off */ }
}
// the first profile on a device takes the device's drives
export function adoptDeviceDrives(id) {
  try { const a = read(KEY); if (a.length && !read(`${KEY}.${id}`).length) localStorage.setItem(`${KEY}.${id}`, JSON.stringify(a)); } catch (e) { /* storage off */ }
}
// one player merged into another (stage 2, Merge on the Profile tab): the drives join, the newest kept
export function mergeDrives(from, into) {
  try { const a = read(`${KEY}.${into}`).concat(read(`${KEY}.${from}`)); localStorage.setItem(`${KEY}.${into}`, JSON.stringify(a.slice(-MAX))); localStorage.removeItem(`${KEY}.${from}`); } catch (e) { /* storage off */ }
}
