// Who has to sign in (stage 2 of the profiles plan): one account signed in on the device to play. The rules, shared
// by src/gate.js (a classic script in each page's head, which keeps the same rules in ES5 so it runs before
// anything else) and the modules; tests/accounts.test.mjs checks the two agree.
//
// Never in the way of the tools: the headless review tools (navigator.webdriver, window.__lowq) and test mode
// (window.__testMode, ?test=1, the remembered Settings switch) run with no account. window.__gate = true forces the
// gate on for the checks of the sign-in screens themselves (tools/profiles/check.mjs).
export const ACCOUNT_KEY = 'vibegolf.account.v1';

const get = (ls, k) => { try { return ls ? ls.getItem(k) : null; } catch (e) { return null; } };
// a tool's run: no sign-in, no sync
export function toolRun(w) {
  if (!w) return false;
  if (w.__gate === true) return false;
  return !!(w.__lowq || (w.navigator && w.navigator.webdriver));
}
// the gate stands aside
export function bypassed(w, ls = w && w.localStorage) {
  if (!w) return true;
  if (w.__gate === true) return false;
  if (toolRun(w) || w.__testMode === true) return true;
  const q = (w.location && w.location.search) || '';
  if (/[?&]test=1\b/.test(q)) return true;
  return get(ls, 'vibegolf.testMode') === '1';
}
// a stored sign-in (expired or not: play carries on offline)
export function hasAccount(ls) {
  try { const s = JSON.parse(get(ls, ACCOUNT_KEY) || 'null'); return !!(s && s.user && s.user.id && s.refresh_token); } catch (e) { return false; }
}
export function mustSignIn(w, ls = w && w.localStorage) { return !bypassed(w, ls) && !hasAccount(ls); }
