/* The sign-in gate (stage 2 of the profiles plan): a classic script first in the head of every play page. With no
   account signed in on this device it goes to the home page, which shows the sign-in, and remembers the page to come
   back to. The same rules as src/gate-rules.js, kept in ES5 so it runs before anything else and in any browser.
   Tools and test mode never meet it (navigator.webdriver, __lowq, __testMode, ?test=1, the Settings switch);
   window.__gate = true forces it for the sign-in checks. */
(function (w) {
  function get(k) { try { return w.localStorage.getItem(k); } catch (e) { return null; } }
  function bypassed() {
    if (w.__gate === true) return false;
    if (w.__lowq || (w.navigator && w.navigator.webdriver) || w.__testMode === true) return true;
    if (/[?&]test=1\b/.test(w.location.search || '')) return true;
    return get('vibegolf.testMode') === '1';
  }
  function hasAccount() {
    try { var s = JSON.parse(get('vibegolf.account.v1') || 'null'); return !!(s && s.user && s.user.id && s.refresh_token); } catch (e) { return false; }
  }
  w.VGGate = { bypassed: bypassed, hasAccount: hasAccount };
  if (bypassed() || hasAccount()) return;
  var me = w.document && w.document.currentScript;
  if (me && me.hasAttribute('data-home')) { w.document.documentElement.className += ' signin'; return; }   // the home page shows the sign-in itself
  try { w.sessionStorage.setItem('vibegolf.signin.next', w.location.pathname.split('/').pop() + w.location.search + w.location.hash); } catch (e) { /* blocked */ }
  try { w.document.documentElement.style.visibility = 'hidden'; } catch (e) { /* no document */ }
  w.location.replace('index.html');
})(typeof window !== 'undefined' ? window : this);
