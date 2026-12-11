// Page glue between the profiles (src/profiles.js), the recorder and the distances (src/distances.js). No DOM.
//
//   createPlayer({ name, level, lefty, bag })  makes a profile; the first one on a device takes the device's records
//                                              (shots and rounds stamped d-… or with no player) and its drives
//   carryOf(entry, clubId)                     the player's carry for a club (carryFor with their own shots)
//   bagOf(entry)                               the player's clubs (the default bag with nobody)
//   teeFor(entry, teeSets, suggestTee)         { id, why } the tee set for a player: pinned, from drives, or from level
import { profiles, levelOf } from './profiles.js';
import { recorder } from './recorder.js';
import { carryFor, measuredCarries, scaleFor, levelDriveTotal } from './distances.js';
import { DEFAULT_BAG, cleanBag } from './world/clubs.js';
import { recentDrives, adoptDeviceDrives } from './drives.js';

export { profiles };
export const isDeviceId = pid => !pid || /^d-/.test(pid);

export function createPlayer(opts) {
  const { profile, first } = profiles.add(opts);
  if (first) { recorder.reassign(isDeviceId, profile.id); adoptDeviceDrives(profile.id); }
  return profile;
}

// whose shots: a profile's own; nobody's for a guest; with no profiles at all, the device's
export function shotsFor(entry) {
  if (!entry) return recorder.shots.filter(s => !s.guest);
  if (entry.kind === 'guest') return [];
  return recorder.shotsOf(entry.id);
}
const cache = { key: '', M: null };
function measuredFor(entry) {
  const key = `${entry ? entry.id || 'guest' : '-'}:${recorder.shots.length}`;
  if (cache.key !== key) { cache.key = key; cache.M = measuredCarries(shotsFor(entry)); }
  return cache.M;
}
export function carryOf(entry, clubId) { return carryFor(entry && levelOf(entry.level) ? entry : null, clubId, { measured: measuredFor(entry) }); }
export function scaleOf(entry) { return scaleFor(entry, { shots: shotsFor(entry) }); }
export function bagOf(entry) { return entry && entry.bag && entry.bag.length ? cleanBag(entry.bag) : DEFAULT_BAG; }

// teeSets: the course's, longest first; suggestTee: conditions.js's (median drive against each set's minDrive)
export function teeFor(entry, teeSets, suggestTee) {
  if (entry && entry.tees !== 'suggested' && Number.isInteger(entry.tees)) { const t = teeSets[Math.min(entry.tees, teeSets.length - 1)]; return { id: t.id, why: 'Pinned' }; }
  const drives = entry === undefined ? recentDrives() : recentDrives(entry || null);
  const s = suggestTee(teeSets, drives);
  if (!s.guessed) return { id: s.id, why: 'From recent drives', median: s.median };
  if (entry && levelOf(entry.level)) { const lv = suggestTee(teeSets, [levelDriveTotal(entry.level), levelDriveTotal(entry.level), levelDriveTotal(entry.level)]); return { id: lv.id, why: `From level: ${levelOf(entry.level).name}` }; }
  return { id: s.id, why: 'A guess', guessed: true };
}
