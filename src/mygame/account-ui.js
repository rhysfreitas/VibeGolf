// My game › Profile's account parts (stage 2 of the profiles plan; the approved mockups D, E and F): the account line
// (signed in as…, how the sync stands, Sign out, Delete my data), the note when two players share a name, Merge into
// another player, and Give a player their own account. The server side is src/sync.js and src/account.js.
import { account } from '../account.js';
import { sync } from '../sync.js';
import { profiles } from '../profiles.js';
import { recorder } from '../recorder.js';
import { shotsFor } from '../players.js';
import { avatar, describe, ensureStyles } from '../players-ui.js';
import { codeBoxes, SAY } from '../signin.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NOTE_KEY = 'vibegolf.mergeNote';
const ago = t => { const s = (Date.now() - t) / 1000; return s < 90 ? 'a minute ago' : s < 3600 ? `${Math.round(s / 60)} minutes ago` : s < 86400 ? `${Math.round(s / 3600)} hours ago` : 'over a day ago'; };
const count = (n, w) => `${n.toLocaleString()} ${w}${n === 1 ? '' : 's'}`;
const roundsOf = id => recorder.rounds.filter(r => r.player === id && r.kind === 'round').length;

// Sign out, with its confirm: My game › Profile and the home screen's Settings (Rhys, 11 December 2026: he couldn't find it)
export function askSignOut() {
  ensureStyles();
  confirmScreen({ title: 'Sign out?', text: 'Nothing is playable on this device until someone signs in again. Shots not sent yet stay here and go up at the next sign-in to this account.', go: 'Sign out',
    act: async () => { await sync.signOut(); location.href = 'index.html'; } });
}

// the account line at the foot of the players list
export function accountLine() {
  if (!account.signedIn) return '<div class="ac-acct"><span class="ac-who">Not signed in: a tool or test mode is running.</span></div>';
  const s = sync.status;
  const line = account.needsCode ? '<span class="ac-sync warn">● Sign in again to sync (on the home screen)</span>'
    : s.state === 'offline' ? '<span class="ac-sync warn">● Offline: shots go up when it\'s back</span>'
    : s.state === 'error' ? '<span class="ac-sync bad">● Couldn\'t sync just now</span>'
    : s.state === 'busy' ? '<span class="ac-sync">● Syncing…</span>'
    : s.at ? `<span class="ac-sync">● Synced ${ago(s.at)}</span>` : '<span class="ac-sync warn">● Not synced yet</span>';
  return `<div class="ac-acct"><span class="ac-who">Signed in as <b>${esc(account.email)}</b></span>${line}
    <div class="ac-row"><button type="button" class="ac-link" data-ac="signout">Sign out</button><button type="button" class="ac-link danger" data-ac="delete">Delete my data</button></div></div>`;
}

// two players with one name (after a first sign-in): a note pointing at Merge, until dismissed for those players
export function mergeNote() {
  const same = profiles.sameNames(); if (!same.length) return '';
  const key = same.map(l => l.map(p => p.id).sort().join('+')).join(',');
  let off = null; try { off = localStorage.getItem(NOTE_KEY); } catch (e) { off = null; }
  if (off === key) return '';
  const n = same[0][0].name;
  return `<div class="ac-banner" data-key="${esc(key)}">Two players are called ${esc(n)}. Same person? <button type="button" class="ac-link" data-ac="merge" data-p="${esc(same[0][1].id)}">Merge them</button><button type="button" class="ac-close" data-ac="note" aria-label="Dismiss">×</button></div>`;
}

// the two actions on a player's card
export function playerActs(E) {
  if (!account.signedIn) return '';
  const others = profiles.players.length > 1;
  return `<div class="ac-acts">
    <div><button type="button" class="pl-btn" data-ac="merge" data-p="${esc(E.id)}"${others ? '' : ' disabled'}>Merge into another player…</button><span class="ac-note">Same person twice? Their shots and rounds join the other, and this one goes.</span></div>
    <div><button type="button" class="pl-btn" data-ac="own" data-p="${esc(E.id)}">Give ${esc(E.name)} their own account…</button><span class="ac-note">${esc(E.name)} takes their shots and stats to their own email. Your scorecards keep ${esc(E.name)}'s scores.</span></div></div>`;
}

// the account holder (stage 3): the one player friends see on the Online tile
export function holderBit(E) {
  if (!account.signedIn || !profiles.account) return '';
  return profiles.holderId() === E.id ? '<span class="ac-holder" title="Friends see only the account holder">&#9733; Account holder: friends see this player</span>'
    : `<button type="button" class="ac-link" data-ac="holder" data-p="${esc(E.id)}" title="Friends see only the account holder">Make the account holder</button>`;
}

// the clicks for all of the above; render() redraws the tab
export function handleAccountClick(e, { render, setView }) {
  const b = e.target.closest('[data-ac]'); if (!b) return false;
  const a = b.dataset.ac;
  if (a === 'signout') askSignOut();
  else if (a === 'delete') confirmScreen({ title: 'Delete my data?', danger: true, go: 'Delete everything',
    text: `Everything on ${account.email}'s account goes: its players, every shot, putt and round on the server, and the sign-in itself. This device's own copy goes too. It can't be undone.`,
    act: async () => {
      const r = await account.deleteMyData();
      if (!r.ok) return r.why === 'offline' ? 'No internet. Try again when it\'s back.' : 'The server didn\'t take it. Try again in a minute.';
      profiles.reset(); recorder.clear(); try { localStorage.removeItem('vibegolf.sync.v1'); } catch (e) { /* blocked */ }
      location.href = 'index.html';
    } });
  else if (a === 'note') { const k = b.closest('.ac-banner'); try { localStorage.setItem(NOTE_KEY, k.dataset.key); } catch (err) { /* blocked */ } render(); }
  else if (a === 'holder') { b.disabled = true; b.textContent = 'One moment…'; sync.setHolder(b.dataset.p).then(r => { if (!r.ok) { b.disabled = false; b.textContent = r.why === 'offline' ? 'Needs the internet' : 'Try again'; } else render(); }); }
  else if (a === 'merge') openMerge(b.dataset.p, { done: into => { setView(into); render(); } });
  else if (a === 'own') openOwn(b.dataset.p, { done: () => { setView(null); render(); } });
  return true;
}

function screen(cls, html) {
  ensureStyles();
  const root = document.createElement('div'); root.className = 'pl-screen'; root.setAttribute('role', 'dialog');
  root.innerHTML = `<section class="pl-glass ${cls}">${html}</section>`;
  document.body.appendChild(root);
  return root;
}
function confirmScreen({ title, text, go, act, danger = false }) {
  const root = screen('ac-merge', `<h1>${esc(title)}</h1><p class="ac-note">${esc(text)}</p><p class="ac-msg" hidden></p>
    <div class="pl-actions"><button type="button" class="pl-btn" data-a="no">Cancel</button><button type="button" class="pl-btn pl-primary${danger ? ' ac-danger' : ''}" data-a="yes">${esc(go)}</button></div>`);
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'no') { root.remove(); return; }
    b.disabled = true; b.textContent = 'One moment…';
    const err = await act();
    if (err) { const m = root.querySelector('.ac-msg'); m.hidden = false; m.textContent = err; b.disabled = false; b.textContent = go; }
  });
}

// E: merge one player into another (both this account's)
export function openMerge(fromId, { done = () => {} } = {}) {
  const from = profiles.get(fromId); if (!from) return;
  const others = profiles.players.filter(p => p.id !== fromId);
  const same = others.find(p => p.name.trim().toLowerCase() === from.name.trim().toLowerCase());
  let into = (same || others[0] || {}).id;
  const n = id => shotsFor({ kind: 'profile', ...profiles.get(id) }).length;
  const root = screen('ac-merge', '');
  const draw = () => {
    const I = profiles.get(into), total = n(fromId) + (I ? n(into) : 0);
    root.firstChild.innerHTML = `<h1>Merge ${esc(from.name)} into another player</h1>
      <div class="ac-mGrid"><div class="pl-glass pl-row" style="cursor:default">${avatar({ kind: 'profile', ...from })}<span><b>${esc(from.name)}</b><small>${esc(describe({ kind: 'profile', ...from }))}</small><small>${count(n(fromId), 'shot')} · ${count(roundsOf(fromId), 'round')}</small></span></div>
      <span class="ac-mArrow" aria-hidden="true">→</span>
      <div class="ac-mList" role="radiogroup" aria-label="Merge into">${others.map(p => `<button type="button" class="pl-row" role="radio" data-a="pick" data-p="${esc(p.id)}" aria-pressed="${p.id === into}" aria-checked="${p.id === into}">${avatar({ kind: 'profile', ...p })}<span><b>${esc(p.name)}</b><small>${esc(describe({ kind: 'profile', ...p }))} · ${count(n(p.id), 'shot')}</small></span></button>`).join('')}</div></div>
      <p class="ac-note">Every shot, putt and round of the ${esc(from.name)} on the left becomes ${I ? esc(I.name) : 'the other player'}'s, on every device. The right one keeps its name, level, hand and bag. The left one goes.</p>
      <p class="ac-msg" hidden></p>
      <div class="pl-actions"><button type="button" class="pl-btn" data-a="no">Cancel</button><button type="button" class="pl-btn pl-primary" data-a="yes"${I ? '' : ' disabled'}>Merge into ${I ? esc(I.name) : '…'} (${count(total, 'shot')})</button></div>`;
  };
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'no') { root.remove(); return; }
    if (b.dataset.a === 'pick') { into = b.dataset.p; draw(); return; }
    b.disabled = true; b.textContent = 'Merging…';
    const r = await sync.merge(fromId, into);
    if (r.ok) { root.remove(); done(into); return; }
    const m = root.querySelector('.ac-msg'); m.hidden = false;
    m.textContent = r.why === 'offline' ? 'Merging needs the internet. Try again when it\'s back.' : 'The server didn\'t take it. Try again in a minute.';
    b.disabled = false; b.textContent = 'Try again';
  });
  draw();
}

// F: give a player their own account (the player's email, then the code they read out or type)
export function openOwn(id, { done = () => {} } = {}) {
  const P = profiles.get(id); if (!P) return;
  const st = { email: '', sent: false, secret: null, busy: false, msg: null, ok: false };
  const root = document.createElement('div'); root.className = 'pl-screen'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', `Give ${P.name} their own account`);
  ensureStyles(); document.body.appendChild(root);
  let code = null;
  const draw = () => {
    const nm = esc(P.name);
    if (st.ok) {
      root.innerHTML = `<section class="pl-glass ac-merge"><h1>${nm} has their own account</h1><p class="ac-note">${nm}'s shots, putts, rounds, bag and settings are on ${esc(st.email)} now, and ${nm} has left this account's list. Your scorecards keep ${nm}'s scores on rounds you played together.</p><p class="ac-note">On their own device ${nm} signs in with ${esc(st.email)}. To play here, they hit as a Guest.</p><div class="pl-actions"><button type="button" class="pl-btn pl-primary" data-a="close">Done</button></div></section>`;
      return;
    }
    root.innerHTML = `<div class="ac-own"><div class="pl-head" style="display:flex;align-items:center"><h1>Give ${nm} their own account</h1><button type="button" class="pl-back pl-btn" data-a="close" style="margin-left:auto">Cancel</button></div>
      <div class="ac-ownGrid">
      <section class="pl-glass"><span class="pl-lbl">1 · ${nm}'s email</span>
        <form class="ac-form" novalidate><input class="ac-field" id="acOwnEmail" type="email" inputmode="email" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(st.email)}" placeholder="${nm.toLowerCase()}@example.com"${st.sent ? ' disabled' : ''}>
        <button class="pl-btn pl-primary" type="submit"${st.busy || st.sent ? ' disabled' : ''}>${st.sent ? 'Code sent' : st.busy ? 'Sending…' : `Send ${nm} a code`}</button></form>
        ${st.sent ? '<button type="button" class="ac-link" data-a="again">Another email, or a new code</button>' : ''}
        <p class="ac-note">Moves with ${nm}: every shot, putt and round of theirs, their bag, level and settings. Stays with you: your own scorecards, which keep ${nm}'s name and score on rounds you played together.</p>
      </section>
      <section class="pl-glass${st.sent ? '' : ' off'}"><span class="pl-lbl">2 · ${nm} enters the code here</span>
        <div class="ac-boxes"></div>
        ${st.msg ? `<p class="ac-msg" role="alert">${esc(st.msg)}</p>` : ''}
        <p class="ac-note">${nm} reads the code from their own email and types it on this device (or tells it to you). Their account is made and ${nm} leaves your list.</p>
        <p class="ac-note ac-dim">This device stays signed in as you. To play as ${nm} here, they hit as a Guest; on their own device they sign in with their email.</p>
      </section></div></div>`;
    code = codeBoxes(root.querySelector('.ac-boxes'), { onFull: finish });
    code.disabled = !st.sent || st.busy;
    if (st.msg && st.sent) code.bad(true);
    const inp = root.querySelector('#acOwnEmail'); inp.oninput = () => { st.email = inp.value; };
    root.querySelector('form').onsubmit = ev => { ev.preventDefault(); send(); };
    if (st.sent && !st.busy) setTimeout(() => code.focus(), 40);
  };
  async function send() {
    const em = st.email.trim().toLowerCase();
    if (em === String(account.email || '').toLowerCase()) { st.msg = 'That\'s this account\'s own email. Use the email that will be theirs.'; draw(); return; }
    st.busy = true; st.msg = null; draw();
    if (!st.secret) { const o = await sync.offer(id); if (!o.ok) { st.busy = false; st.msg = o.why === 'offline' ? 'Moving a player needs the internet.' : 'The server didn\'t take it. Try again in a minute.'; draw(); return; } st.secret = o.secret; }
    const r = await account.sendCode(em);
    st.busy = false;
    if (r.ok) { st.email = r.email; st.sent = true; } else st.msg = SAY[r.why] || SAY.error;
    draw();
  }
  async function finish(v) {
    st.busy = true; st.msg = null; draw();
    let r = await sync.moveOut(id, st.secret, st.email, v);
    if (!r.ok && r.why === 'error') { const o = await sync.offer(id); if (o.ok) { st.secret = o.secret; r = { ok: false, why: 'expired' }; } }
    st.busy = false;
    if (r.ok) st.ok = true;
    else st.msg = r.why === 'wrong' ? SAY.wrong : r.why === 'same-account' ? 'That email is this account. Use the email that will be theirs.'
      : r.why === 'expired' ? 'That took a while, so the move was set up again: send a new code.' : r.why === 'offline' ? 'No internet. Try again when it\'s back.' : SAY.error;
    if (r.why === 'expired') st.sent = false;
    draw();
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'close') { root.remove(); if (st.ok) done(); }
    else if (b.dataset.a === 'again') { st.sent = false; st.msg = null; draw(); }
  });
  draw();
}
