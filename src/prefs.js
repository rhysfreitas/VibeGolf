// Player settings shared by every page, set on the home screen's Settings sheet.
//
// Test mode (Rhys, 3 December 2026: take the simulated shot off the screen "to start thinking about how the game
// actually feels"): simulated swings are off by default, so no page shows the shot tool or its aim line; switched on
// (remembered) the tool is exactly as before with a small "Test mode" mark. It covers every mode. ?test=1 / ?test=0
// on a page's address set it too. Review tools turn it on: window.__testMode = true, or window.__lowq (the headless
// renders) unless __testMode is false.
//
// Left-handed: the picture bar mirrors the club from above and names shapes for a left-hander (a ball bending right
// is his draw).
// Detailed shot pictures: the picture bar's Simple/Detailed switch, the same for every mode.
import { profiles } from './profiles.js';

const KEY_TEST = 'vibegolf.testMode', KEY_LEFTY = 'vibegolf.lefty', KEY_DETAIL = 'vibegolf.pics.detail';
const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } };

{ // ?test=1 on any page's address switches it (and is remembered)
  try { const q = new URLSearchParams(location.search).get('test'); if (q === '1' || q === '0') set(KEY_TEST, q); } catch (e) { /* not a page */ }
}
export function testMode() {
  const w = typeof window !== 'undefined' ? window : {};
  if (w.__testMode === true || w.__testMode === false) return w.__testMode;
  if (w.__lowq) return true;
  return get(KEY_TEST) === '1';
}
export function setTestMode(on) { set(KEY_TEST, on ? '1' : '0'); }
// Per player since profiles (claude/brief-profiles-stage1.md): the hand and the shot view are the active player's (a
// round's line-up turn, a guest at the tee, or the household's active profile, src/profiles.js). With no profile yet
// they are the device's old switches, which the first profile inherits. Test mode stays with the device.
export function lefty() { const p = profiles.current(); return p ? !!p.lefty : get(KEY_LEFTY) === '1'; }
export function setLefty(on) { const p = profiles.current(); if (p && p.kind === 'profile') profiles.update(p.id, { lefty: on }); else if (!p) set(KEY_LEFTY, on ? '1' : '0'); }
export function picsDetail() { const p = profiles.current(); return p && p.kind === 'profile' ? !!p.picsDetail : get(KEY_DETAIL) === '1'; }
export function setPicsDetail(on) { const p = profiles.current(); if (p && p.kind === 'profile') profiles.update(p.id, { picsDetail: on }); else set(KEY_DETAIL, on ? '1' : '0'); }

// Projector screen (src/stance.js `screenLens`): the ball's distance to the screen and the image's width, in feet as
// typed on the home Settings sheet, kept with the device (it's the room, not the player). Off, every view is as before.
// ?screen=10x9.5 (ball to screen × image width, feet) on a page's address turns it on, ?screen=0 off (both remembered);
// window.__screen = { dist, width } (metres) or false forces it for the review tools.
const KEY_SCREEN = 'vibegolf.screen';
export const SCREEN_LIMITS = { dist: [3, 40], width: [2, 30] }; // feet
const okFt = (v, [lo, hi]) => Number.isFinite(v) && v >= lo && v <= hi;
export function screenSettings() {
  let s = null; try { s = JSON.parse(get(KEY_SCREEN) || 'null'); } catch (e) { s = null; }
  return { on: !!(s && s.on), distFt: s && Number.isFinite(s.distFt) ? s.distFt : 10, widthFt: s && Number.isFinite(s.widthFt) ? s.widthFt : 10 };
}
export function setScreenSettings(s) { set(KEY_SCREEN, JSON.stringify({ on: !!s.on, distFt: +s.distFt, widthFt: +s.widthFt })); }
{
  try {
    const q = new URLSearchParams(location.search).get('screen');
    if (q === '0') setScreenSettings({ ...screenSettings(), on: false });
    else if (q) { const m = /^([\d.]+)x([\d.]+)$/.exec(q); if (m) setScreenSettings({ on: true, distFt: +m[1], widthFt: +m[2] }); }
  } catch (e) { /* not a page */ }
}
// { dist, width } in metres, or null when off or the numbers are out of range
export function screenFit() {
  const w = typeof window !== 'undefined' ? window : {};
  if (w.__screen === false) return null;
  if (w.__screen && w.__screen.dist > 0 && w.__screen.width > 0) return { dist: w.__screen.dist, width: w.__screen.width };
  const s = screenSettings();
  if (!s.on || !okFt(s.distFt, SCREEN_LIMITS.dist) || !okFt(s.widthFt, SCREEN_LIMITS.width)) return null;
  return { dist: s.distFt * 0.3048, width: s.widthFt * 0.3048 };
}
