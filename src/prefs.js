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
export function lefty() { return get(KEY_LEFTY) === '1'; }
export function setLefty(on) { set(KEY_LEFTY, on ? '1' : '0'); }
export function picsDetail() { return get(KEY_DETAIL) === '1'; }
export function setPicsDetail(on) { set(KEY_DETAIL, on ? '1' : '0'); }
