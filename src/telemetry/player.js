// Who is hitting: the one function every play record reads its `player` from (the play-data brief). Until profiles
// exist (claude/profiles-and-server-picks.md, built by the profiles chat) it is one default id per device, made once
// and kept in localStorage; the profiles plan sends a device's records to the first profile created on it.
//
// The profiles work supplies the real answer with setPlayerSource(() => ({ id, guest, level, hand })): a profile's
// id, or a guest (guest: true, with the level and handedness picked; guest records feed nobody's numbers but are
// kept for tuning, unnamed). Records never carry names.
//
// Share play data (the switch on the home Settings sheet): on by default, respected by every upload sink. When
// VibeGolf is shared wider it becomes the consent switch; the profiles work can make it per profile through
// setShareSource(() => bool).

const KEY_DEVICE = 'vibegolf.device.id', KEY_SHARE = 'vibegolf.share';
let ls = null; try { ls = typeof localStorage !== 'undefined' ? localStorage : null; } catch (e) { ls = null; }

export function deviceId(storage = ls) {
  let id = null;
  try { id = storage && storage.getItem(KEY_DEVICE); } catch (e) { id = null; }
  if (!id || !/^d-[a-z0-9]{6,}$/.test(id)) {
    // 16 random characters (the server trusts a device id as the device's own: claim_device, stage 2)
    let r = '';
    try { const a = new Uint8Array(16); crypto.getRandomValues(a); r = Array.from(a, b => (b % 36).toString(36)).join(''); } catch (e) { r = ''; }
    if (r.length < 16) r = (Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2) + '0000000000000000').slice(0, 16);
    id = 'd-' + r;
    try { if (storage) storage.setItem(KEY_DEVICE, id); } catch (e) { /* storage blocked: an id for this page only */ }
  }
  return id;
}

let source = null, shareSource = null, cached = null;
export function setPlayerSource(fn) { source = typeof fn === 'function' ? fn : null; }
export function setShareSource(fn) { shareSource = typeof fn === 'function' ? fn : null; }

// { id, guest, level, hand } of whoever is hitting now
export function activePlayer() {
  if (source) { try { const p = source(); if (p && p.id) return { guest: false, level: null, hand: null, ...p }; } catch (e) { /* fall back to the device */ } }
  if (!cached) cached = { id: deviceId(), guest: false, level: null, hand: null };
  return cached;
}

export function shareOn() {
  if (shareSource) { try { return !!shareSource(); } catch (e) { /* fall through */ } }
  try { return !ls || ls.getItem(KEY_SHARE) !== '0'; } catch (e) { return true; }
}
export function setShare(on) { try { if (ls) ls.setItem(KEY_SHARE, on ? '1' : '0'); } catch (e) { /* blocked */ } }
