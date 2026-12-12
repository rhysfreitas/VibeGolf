// The sign-in screens (stage 2 of the profiles plan; the approved mockups, "Stage 2: accounts" on the design canvas):
// the email, then the 6-digit code, with resend, wrong-code, no-internet and too-many-codes states; and the pill that
// asks for a new code when a sign-in has expired while offline (play carries on meanwhile). Landscape first.
//
// mountSignIn({ email, closable, onDone }) · codeBoxes(el, { onFull }) · mountSyncPill(host)
import { account } from './account.js';
import { ensureStyles } from './players-ui.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RESEND = 60;               // seconds before another code can be sent (Supabase's own limit a user)

export const SAY = {
  email: 'That doesn\'t look like an email address.',
  rate: 'Too many codes for now; try again in a few minutes.',
  offline: 'No internet. This device hasn\'t signed in before, so the first sign-in needs the internet.',
  error: 'Something went wrong on the server. Try again in a minute.',
  wrong: 'That code isn\'t right. Check the newest email; an older code stops working when a new one is sent.',
};

// six boxes over one real input (so autofill from the email, paste and the number pad all work)
export function codeBoxes(el, { onFull = () => {} } = {}) {
  el.classList.add('ac-code');
  el.innerHTML = `<input class="ac-codeIn" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="6" aria-label="6-digit code">${'<span></span>'.repeat(6)}`;
  const inp = el.querySelector('input'), boxes = [...el.querySelectorAll('span')];
  const draw = () => {
    const v = inp.value.replace(/\D/g, '').slice(0, 6); if (v !== inp.value) inp.value = v;
    boxes.forEach((b, i) => { b.textContent = v[i] || ''; b.classList.toggle('on', document.activeElement === inp && i === Math.min(v.length, 5)); });
    return v;
  };
  inp.addEventListener('input', () => { el.classList.remove('bad'); const v = draw(); if (v.length === 6) onFull(v); });
  inp.addEventListener('focus', draw); inp.addEventListener('blur', draw);
  el.addEventListener('click', () => inp.focus());
  draw();
  return {
    input: inp,
    get value() { return inp.value; },
    clear() { inp.value = ''; draw(); },
    bad(on = true) { el.classList.toggle('bad', on); },
    focus() { try { inp.focus({ preventScroll: true }); } catch (e) { inp.focus(); } },
    set disabled(v) { inp.disabled = !!v; },
  };
}

export function mountSignIn({ email = '', closable = false, onDone = () => {}, host = document.body } = {}) {
  ensureStyles();
  const root = document.createElement('div');
  root.className = 'ac-screen'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Sign in');
  const st = { step: 'email', email: email || '', msg: null, kind: null, busy: false, left: 0, timer: 0, code: '' };
  const brand = `<div class="ac-brand"><h1>VibeGolf</h1><p class="ac-tag">Simulator for the Garmin Approach R10</p>
    <p class="ac-note">One account a household. Sign in once on this device and it stays signed in, even offline. Anyone else at the tee can hit as a Guest.</p></div>`;
  let code = null;
  const tick = () => {
    clearInterval(st.timer);
    st.timer = setInterval(() => { st.left = Math.max(0, st.left - 1); const b = root.querySelector('[data-act=resend]'); if (b) { b.disabled = st.left > 0 || st.busy; b.textContent = st.left ? `Resend in ${st.left} s` : 'Send a new code'; } if (!st.left) clearInterval(st.timer); }, 1000);
  };
  function draw() {
    const close = closable ? '<button type="button" class="ac-x" data-act="close" aria-label="Close">×</button>' : '';
    const msg = st.msg ? `<p class="ac-msg ${st.kind || ''}" role="alert">${esc(st.msg)}</p>` : '';
    if (st.step === 'email') {
      root.innerHTML = `${brand}<section class="pl-glass ac-panel" aria-label="Sign in">${close}
        <h2>${closable ? 'Sign in again to sync' : 'Sign in to play'}</h2>
        <form class="ac-form" novalidate><label class="pl-lbl" for="acEmail">Email</label>
        <input id="acEmail" class="ac-field" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" value="${esc(st.email)}" placeholder="you@example.com">
        <button class="pl-btn pl-primary ac-go" type="submit"${st.busy ? ' disabled' : ''}>${st.busy ? 'Sending…' : 'Send me a code'}</button></form>
        ${msg}
        <p class="ac-note">We email a 6-digit code. No password, no link to tap. New here? The same code makes your account.</p>
        ${st.kind === 'offline' ? '<button type="button" class="pl-btn" data-act="retry">Try again</button>' : ''}
      </section>`;
      const inp = root.querySelector('#acEmail');
      inp.oninput = () => { st.email = inp.value; };
      root.querySelector('form').onsubmit = (e) => { e.preventDefault(); send(); };
      setTimeout(() => { if (!st.email) try { inp.focus({ preventScroll: true }); } catch (e) { /* old browser */ } }, 40);
    } else {
      root.innerHTML = `${brand}<section class="pl-glass ac-panel" aria-label="Enter the code">${close}
        <h2>Enter the code</h2>
        <p class="ac-note">Sent to <b>${esc(st.email)}</b>. <button type="button" class="ac-link" data-act="change">Change</button></p>
        <div class="ac-boxes"></div>
        <div class="ac-row"><button type="button" class="pl-btn" data-act="resend" disabled>${st.left ? `Resend in ${st.left} s` : 'Send a new code'}</button>
        <span class="ac-note">${st.busy ? 'Signing in…' : 'It signs in as soon as the 6th digit is in.'}</span></div>
        ${msg}
        <p class="ac-note ac-dim">Can't find it? Check spam. The code works for 10 minutes.</p>
      </section>`;
      code = codeBoxes(root.querySelector('.ac-boxes'), { onFull: verify });
      if (st.code) { code.input.value = st.code; code.input.dispatchEvent(new Event('blur')); }
      if (st.kind === 'wrong') code.bad(true);
      code.input.addEventListener('input', () => { if (st.kind === 'wrong' && code.value.length < 6) { st.kind = null; st.msg = null; const m = root.querySelector('.ac-msg'); if (m) m.remove(); } });
      code.disabled = st.busy;
      const rb = root.querySelector('[data-act=resend]'); rb.disabled = st.left > 0 || st.busy;
      if (!st.busy) setTimeout(() => code && code.focus(), 40);
    }
  }
  async function send() {
    if (st.busy) return;
    st.busy = true; st.msg = null; st.kind = null; draw();
    const r = await account.sendCode(st.email);
    st.busy = false;
    if (r.ok) { st.email = r.email; st.step = 'code'; st.left = RESEND; st.code = ''; tick(); }
    else { st.msg = SAY[r.why] || SAY.error; st.kind = r.why; }
    draw();
  }
  async function verify(v) {
    if (st.busy) return;
    st.code = v;
    st.busy = true; st.msg = null; st.kind = null; draw();
    const r = await account.verify(st.email, v);
    st.busy = false;
    if (r.ok) { finish(true, r); return; }
    st.msg = SAY[r.why] || SAY.error; st.kind = r.why === 'offline' ? 'offline' : r.why === 'wrong' ? 'wrong' : 'error';
    if (st.kind === 'offline') st.msg = 'No internet. Try again when it\'s back; the code still works.';
    draw();
  }
  function finish(ok, r) { clearInterval(st.timer); root.remove(); onDone(ok, r); }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act;
    if (a === 'close') finish(false);
    else if (a === 'change') { st.step = 'email'; st.msg = null; st.kind = null; draw(); }
    else if (a === 'resend') { if (!st.left) { st.code = ''; send(); } }
    else if (a === 'retry') send();
  });
  draw();
  host.appendChild(root);
  return { root, get state() { return st; } };
}

// "Sign in again to sync": shown when a sign-in expired while offline and the device is online again
export function mountSyncPill(host) {
  ensureStyles();
  const pill = document.createElement('button');
  pill.type = 'button'; pill.className = 'ac-pill'; pill.hidden = true;
  pill.innerHTML = '<i aria-hidden="true">●</i> Sign in again to sync <b>Send code</b>';
  pill.onclick = () => mountSignIn({ email: account.email, closable: true, onDone: () => draw() });
  const draw = () => { pill.hidden = !(account.needsCode && (typeof navigator === 'undefined' || navigator.onLine !== false)); };
  account.onChange(draw); addEventListener('online', draw); addEventListener('offline', draw);
  host.appendChild(pill); draw();
  return pill;
}
