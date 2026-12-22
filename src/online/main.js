// The Online tile (stage 3 part A; the project's claude/brief-profiles-stage3.md, screens as the approved mockups on
// the design canvas's "Stage 3: online" page): Play (who of my friends is online, and a room to play together in:
// part B, boards M and N on the "Stage 3B" page), Friends (my code and its QR, add by code or scan, requests, the list), Leaderboards (a course or a mini game,
// me and my friends) and Activity (what we played lately). Every read is a server function that checks the
// friendship (supabase/migrations/20261212010000_friends.sql); friends only ever see the account holder's name and
// finished scores. Hooks: window.__online.
import { account } from '../account.js';
import { profiles } from '../profiles.js';
import { avatar, ensureStyles } from '../players-ui.js';
import { sync } from '../sync.js';
import { courseList, GAMES, courseById, gameById } from './catalog.js';
import { cleanCode, showCode, codeLink, toPar, ago, ranked, feedLine, friendWords } from './view.js';
import { watchFriends, startPresence } from './presence.js';
import { connectRoom, rooms } from './rooms-net.js';
import { newSeed, MAX_PLAYERS } from './room.js';

ensureStyles();
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const HOSTED = 'https://rhysfreitas.github.io/VibeGolf/';
const PREF = 'vibegolf.online.v1';

let prefs = {}; try { prefs = JSON.parse(localStorage.getItem(PREF) || '{}') || {}; } catch (e) { prefs = {}; }
const keep = () => { try { localStorage.setItem(PREF, JSON.stringify(prefs)); } catch (e) { /* blocked */ } };
const S = {
  tab: 'play', code: null, friends: [], online: {}, feed: null,
  board: { kind: prefs.kind || 'course', course: courseList().some(c => c.id === prefs.course) ? prefs.course : 'redmesa', game: prefs.game || 'shape-it', diff: prefs.diff || {} },
  rows: null, busy: false,
  link: null, roomBusy: false,      // the room this device is in (room-link.js), part B
};
let stopWatch = null;

// ---- the server (every call through the account) ----
const rpc = (name, args = {}) => account.rpc(name, args);
async function loadFriends() {
  const r = await rpc('my_friends');
  if (!r.ok) return note(r.why);
  S.friends = r.data || [];
  const ids = S.friends.filter(f => f.state === 'friend').map(f => f.account).sort();
  const key = ids.join(',');
  if (key !== S.watching) { if (stopWatch) stopWatch(); S.watching = key; stopWatch = ids.length ? watchFriends(ids, m => { S.online = m; draw(); }) : null; }
  draw();
}
async function loadCode() { const r = await rpc('my_friend_code'); if (r.ok) { S.code = r.data; draw(); } }
async function loadBoard() {
  S.rows = null; draw();
  const b = S.board;
  const r = b.kind === 'course' ? await rpc('friend_board_course', { p_course: b.course })
    : await rpc('friend_board_game', { p_game: b.game, p_difficulty: diffOf(b.game) });
  S.rows = r.ok ? r.data || [] : { why: r.why }; draw();
}
async function loadFeed() { S.feed = null; draw(); const r = await rpc('friend_feed', { p_limit: 30 }); S.feed = r.ok ? r.data || [] : { why: r.why }; draw(); }
// ---- the room (part B): the one this account is in, kept live from Realtime; when the host starts, everyone goes ----
async function loadRoom() {
  const r = await rooms.mine();
  if (!r.ok) return;
  const v = r.data && r.data.room;
  if (v && v.room) attachRoom(v.room.id); else if (S.link) { S.link.stop(); S.link = null; }
  draw();
}
function attachRoom(id) {
  if (S.link && S.link.id === id) return;
  if (S.link) S.link.stop();
  const link = connectRoom(id, { holes: 9, onChange: () => { roomMoved(); draw(); } });
  link.id = id; S.link = link; link.start();
}
function roomMoved() {
  const R = S.link && S.link.core.room; if (!R) return;
  if (R.state === 'closed' || (S.link.core.mine && ['left', 'dropped', 'declined'].includes(S.link.core.mine.status) && R.state === 'open')) {
    S.link.stop(); S.link = null; rooms.forget(); toast(R.state === 'closed' ? 'The room was closed.' : 'You left the room.'); return;
  }
  // the host's Start sends everyone in the room; coming back to this page mid-round offers the way back instead
  if (R.state === 'playing' && S.lastState === 'open' && S.link.core.mine && S.link.core.mine.status === 'joined') goPlay(R);
  S.lastState = R.state;
}
let going = false;
function goPlay(R) {
  if (going) return; going = true; rooms.remember(R);
  const page = R.mode === 'course' ? `course.html?c=${encodeURIComponent(R.target || 'redmesa')}&` : `${(gameById(ROOM_GAME[R.mode]) || {}).page || 'games.html'}?`;
  location.href = `${page}room=${encodeURIComponent(R.id)}`;
}
async function openRoom(mode) {
  if (S.roomBusy) return; S.roomBusy = true; draw();
  const r = await rooms.open(mode, targetFor(mode), mode === 'course' ? (prefs.roomPlay || 'turns') : 'turns');
  S.roomBusy = false;
  if (!r.ok) { toast(r.why === 'offline' ? 'Starting a room needs the internet.' : 'The room didn\'t open. Try again in a minute.'); draw(); return; }
  attachRoom(r.data.room.id); draw();
}
const diffOf = g => S.board.diff[g] || (gameById(g) ? gameById(g).difficulties[1].id : 'amateur');
// a room's mode and its game (the room's `target` is the course, HORSE's word, or the game's id; a game room's tee
// column carries each player's difficulty)
const ROOM_GAME = { horse: 'horse', bowling: 'golf-bowling' };
const targetFor = mode => (mode === 'course' ? (prefs.roomCourse || 'redmesa') : mode === 'horse' ? (prefs.roomWord || 'HORSE') : ROOM_GAME[mode]);

function note(why) {
  const n = $('note');
  n.hidden = !why;
  n.textContent = why === 'offline' ? 'No internet: friends, boards and activity need it. Your games still play offline.'
    : why === 'code' ? 'Sign in again on the home screen to see friends and boards.'
    : why === 'signed-out' ? 'Sign in on the home screen to see friends and boards.'
    : why ? 'The server didn\'t answer. Try again in a minute.' : '';
}
let toastT = 0;
function toast(t) { const el = $('toast'); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 3800); }

// ---- drawing ----
const holder = () => profiles.get(profiles.holderId()) || null;
const av = (id, name) => avatar({ kind: 'profile', id, name });
function friendRow(f, extra = '') {
  const on = S.online[f.account];
  const sub = f.state === 'incoming' ? 'Wants to be friends' : f.state === 'outgoing' ? 'Request sent: waiting for them' : on ? esc(on.where || 'Online') : 'Offline';
  return `<div class="on-row" data-acct="${esc(f.account)}">${av(f.account, f.name)}<span class="on-who"><b>${esc(f.name)}</b><small><span class="dot${on ? ' on' : ''}"></span>${sub}</small></span>${extra}</div>`;
}
function drawMe() {
  const h = holder();
  $('me').innerHTML = h ? `${avatar({ kind: 'profile', ...h })}<span>${esc(h.name)}</span>` : '';
  $('me').title = 'Friends see the account holder: change it in My game › Profile';
}
function seatAv(p) { return `<span class="pl-av on-seat" style="background:${p.color}">${esc((p.name || '?').slice(0, 1).toUpperCase())}</span>`; }
function drawPlay() {
  const fr = S.friends.filter(f => f.state === 'friend');
  const on = fr.filter(f => S.online[f.account]), off = fr.filter(f => !S.online[f.account]);
  const C = S.link && S.link.core, R = C && C.room, host = C && C.isHost && R && R.state === 'open';
  const inRoom = acct => { const p = C && C.player(acct); return p && ['joined', 'invited'].includes(p.status) ? p.status : null; };
  const full = C ? [...C.S.players.values()].filter(p => ['joined', 'invited'].includes(p.status)).length >= MAX_PLAYERS : false;
  const extra = f => { if (!host) return ''; const st = inRoom(f.account);
    return st === 'joined' ? '<span class="on-best on-in">In the room</span>' : st === 'invited' ? '<span class="on-chip on-sent">Sent</span>'
      : full ? '' : `<button type="button" class="btn sm" data-x="invite">Invite</button>`; };
  const subOf = f => { const st = inRoom(f.account); return st === 'joined' ? 'In your room' : st === 'invited' ? 'Invited&hellip;' : null; };
  const row = f => { const s0 = subOf(f); return s0 ? friendRow(f, extra(f)).replace(/<small>.*?<\/small>/, `<small><span class="dot on"></span>${s0}</small>`) : friendRow(f, extra(f)); };
  $('play').innerHTML = `<div class="on-split">
    <section class="glass on-box" aria-label="Friends"><span class="lbl">Friends online now &middot; ${on.length}</span>
      ${on.map(row).join('') || '<p class="on-empty">None of your friends is playing right now.</p>'}
      ${off.length ? `<span class="lbl" style="padding-top:8px">Offline</span>${off.map(f => friendRow(f)).join('')}` : ''}
      ${fr.length ? '' : '<p class="on-empty">No friends yet. Swap codes on the Friends tab.</p>'}
      ${host ? '<p class="note dim" style="padding:6px 4px 0">Tap Invite on a friend who&rsquo;s online. Up to 4 in a room.</p>' : ''}
    </section>
    ${R ? roomPanel(C, R) : `<section class="glass on-play"><span class="lbl">Play together</span><h2>Start a room</h2>
      <div class="on-modes">
        <button type="button" class="on-mode wide" data-open="course"${S.roomBusy ? ' disabled' : ''}><b>Course round</b><small>Same course, your own sims. Take turns, or all hit at once. A friend's shot flies in their colour.</small></button>
        <button type="button" class="on-mode" data-open="horse"${S.roomBusy ? ' disabled' : ''}><b>Golf HORSE</b><small>Call a shot and make them copy it. Each of you on your own rings.</small></button>
        <button type="button" class="on-mode" data-open="bowling"${S.roomBusy ? ' disabled' : ''}><b>Golf Bowling</b><small>Ten frames, a frame each in turn, each on your own lane.</small></button>
      </div>
      <p class="note on-soon dim">Open a room, then invite friends who are online. They get the invite on whatever page they're on.</p>
    </section>`}</div>`;
}
function roomPanel(C, R) {
  const host = C.isHost && R.state === 'open', me = C.mine;
  const isCourse = R.mode === 'course', g = isCourse ? null : gameById(ROOM_GAME[R.mode]);
  const c = courseById(R.target) || courseList()[0];
  const players = [...C.S.players.values()].filter(p => ['joined', 'invited'].includes(p.status)).sort((a, b) => (a.seat || 9) - (b.seat || 9));
  const teeOf = p => c.tees.find(t => t.id === p.tee);
  const diffOfP = p => (g ? g.difficulties.find(d => d.id === p.tee) || g.difficulties[1] : null);
  const teeBtn = p => { const t = teeOf(p), can = R.state === 'open' && (host || p.account === me?.account);
    if (g) return `<button type="button" class="on-teeBtn" data-tee="${esc(p.account)}"${can ? '' : ' disabled'}><span class="tee">${esc(diffOfP(p).label)}</span>${can ? ' &rsaquo;' : ''}</button>`;
    return `<button type="button" class="on-teeBtn" data-tee="${esc(p.account)}"${can ? '' : ' disabled'}>${t ? `<span class="tee"><i style="background:${t.color}"></i>${esc(t.name)}</span>` : '<span class="tee dim">Suggested</span>'}${can ? ' &rsaquo;' : ''}</button>`; };
  const prow = p => `<div class="on-row">${seatAv(p)}<span class="on-who"><b>${esc(p.name || 'Friend')}${p.account === R.host ? ' &middot; host' : ''}${p.account === me?.account ? ' (you)' : ''}</b><small>${p.status === 'joined' ? `<span style="color:var(--green)">${p.account === R.host ? 'Here' : 'Joined'}</span>` : 'Invited, waiting for them'}</small></span>${teeBtn(p)}</div>`;
  const joined = players.filter(p => p.status === 'joined').length;
  const hostName = (C.player(R.host) || {}).name || 'the host';
  return `<section class="glass on-play on-room">
    <div class="on-roomHead"><h2>${host ? 'Your room' : `${esc(hostName)}&rsquo;s room`}</h2>
      <div class="on-seg" role="group" aria-label="Mode">${[['course', 'Course'], ['horse', 'HORSE'], ['bowling', 'Bowling']].map(([m, t]) => `<button type="button" aria-pressed="${R.mode === m}" data-mode="${m}"${host ? '' : ' disabled'}>${t}</button>`).join('')}</div></div>
    ${isCourse ? `<div class="on-pick"><span class="lbl">Course</span><div class="on-chips">${host ? courseList().map(x => `<button type="button" class="on-chip" data-rcourse="${x.id}" aria-pressed="${x.id === c.id}">${esc(x.name)}</button>`).join('') : `<span class="on-chip" aria-pressed="true">${esc(c.name)}</span>`}</div></div>
    <div class="on-pick"><span class="lbl">Play</span><div class="on-seg" role="group" aria-label="How to play"><button type="button" data-play="turns" aria-pressed="${R.play === 'turns'}"${host ? '' : ' disabled'}>Take turns</button><button type="button" data-play="together" aria-pressed="${R.play === 'together'}"${host ? '' : ' disabled'}>All at once</button></div>
      <span class="note dim on-playNote">${R.play === 'turns' ? 'Farthest from the hole first; you watch each shot from their ball.' : 'Everyone hits when ready; you wait at the next tee for the others.'}</span></div>`
    : R.mode === 'horse' ? `<div class="on-pick"><span class="lbl">Play to</span><div class="on-seg" role="group" aria-label="Play to">${[['HORSE', 'HORSE'], ['PIG', 'PIG &middot; quick game']].map(([w, t]) => `<button type="button" data-word="${w}" aria-pressed="${(R.target === 'PIG' ? 'PIG' : 'HORSE') === w}"${host ? '' : ' disabled'}>${t}</button>`).join('')}</div>
      <span class="note dim on-playNote">Taking turns as at home. Each of you plays your own difficulty: tap it beside your name.</span></div>`
    : `<div class="on-pick"><span class="lbl">Ten frames</span><span class="note dim on-playNote">A frame each in turn; you watch each ball down the lane. Each of you bowls your own lane length: tap the difficulty beside your name.</span></div>`}
    <div class="on-players">${players.map(prow).join('')}</div>
    <div class="on-roomFoot"><p class="note dim">${R.state === 'playing' ? (isCourse ? 'The round is on.' : 'The game is on.') : isCourse ? 'Everyone plays the course&rsquo;s own conditions, the same wind on each hole.' : 'Every shot plays out the same on every device.'}</p>
      <button type="button" class="btn" data-x="leave">Leave</button>
      ${R.state === 'playing' ? `<button type="button" class="btn pri" data-x="back">${isCourse ? 'Back to the round' : 'Back to the game'}</button>` : ''}
      ${R.state === 'playing' ? '' : host ? `<button type="button" class="btn pri" data-x="start"${joined < 2 ? ' disabled' : ''}>${joined < 2 ? 'Start' : `Start &middot; ${joined} here`}</button>` : `<span class="note">Waiting for ${esc(hostName)} to start</span>`}</div>
  </section>`;
}
function drawFriends() {
  const inc = S.friends.filter(f => f.state === 'incoming'), out = S.friends.filter(f => f.state === 'outgoing'), fr = S.friends.filter(f => f.state === 'friend');
  $('friends').innerHTML = `<div class="on-split">
    <section class="glass on-code" aria-label="Your friend code"><span class="lbl">Your friend code</span>
      <div class="on-codeRow"><canvas id="qr" class="on-qr" width="104" height="104" aria-label="QR code of your friend code"></canvas>
        <div class="on-codeTxt"><b id="codeTxt">${S.code ? esc(showCode(S.code)) : '&middot;&middot;&middot;'}</b><button type="button" class="btn sm" data-x="share"${S.code ? '' : ' disabled'}>Share code</button></div></div>
      <span class="lbl" style="margin-top:4px">Add a friend</span>
      <form class="on-add" id="addForm" novalidate><input id="addCode" class="field" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="9" placeholder="Their code" aria-label="Their friend code"><button class="btn pri" type="submit">Add</button></form>
      <button type="button" class="btn" data-x="scan">Scan their code</button>
    </section>
    <section class="glass on-box" aria-label="Friends and requests">
      ${inc.length ? `<span class="lbl req">Requests &middot; ${inc.length}</span>${inc.map(f => friendRow(f, `<button type="button" class="btn sm" data-x="decline">Decline</button><button type="button" class="btn sm pri" data-x="accept">Accept</button>`)).join('')}` : ''}
      ${out.length ? `<span class="lbl" style="padding-top:${inc.length ? 8 : 2}px">Waiting for them &middot; ${out.length}</span>${out.map(f => friendRow(f, '<button type="button" class="btn sm" data-x="cancel">Cancel</button>')).join('')}` : ''}
      <span class="lbl" style="padding-top:${inc.length || out.length ? 8 : 2}px">Friends &middot; ${fr.length}</span>
      ${fr.map(f => friendRow(f, '<button type="button" class="on-chev btn sm" data-x="more" aria-label="More">&rsaquo;</button>')).join('') || '<p class="on-empty">Share your code, or add theirs, to see each other\'s scores.</p>'}
      <p class="note dim" style="padding:6px 6px 0">Friends see your scores and bests, never your bag or swing numbers. Only you, the account holder, show to them.</p>
    </section></div>`;
  drawQR();
}
function drawQR() {
  const c = $('qr'); if (!c || !S.code || typeof qrcode !== 'function') return;
  const q = qrcode(0, 'M'); q.addData(codeLink(/^https?:/.test(location.href) ? location.href : HOSTED, S.code)); q.make();
  const n = q.getModuleCount(), side = 104, dpr = Math.min(2, devicePixelRatio || 1), cell = side / (n + 4);
  c.width = side * dpr; c.height = side * dpr; c.style.width = c.style.height = side + 'px';
  const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = '#fff'; x.fillRect(0, 0, side, side); x.fillStyle = '#101c22';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + 2) * cell, (r + 2) * cell, Math.ceil(cell), Math.ceil(cell));
}
function drawBoards() {
  const b = S.board, isC = b.kind === 'course';
  const chips = isC ? courseList().map(c => `<button type="button" class="on-chip" data-course="${c.id}" aria-pressed="${c.id === b.course}">${esc(c.name)}</button>`).join('')
    : GAMES.map(g => `<button type="button" class="on-chip" data-game="${g.id}" aria-pressed="${g.id === b.game}">${esc(g.title)}</button>`).join('');
  const c = courseById(b.course) || { name: 'A retired course', par: 36 }, g = gameById(b.game), d = diffOf(b.game);   // an old round in Activity can lead to a course that has gone
  let body;
  if (!S.rows) body = '<p class="on-empty">Loading&hellip;</p>';
  else if (S.rows.why) body = '<p class="on-empty">The board needs the internet.</p>';
  else if (!S.rows.length) body = `<p class="on-empty">No finished ${isC ? 'rounds' : 'games'} here yet from you or your friends. ${isC ? 'Play all nine holes with your R10 and the round counts.' : 'Finish a game with your R10 and it counts.'}</p>`;
  else if (isC) body = `<table class="on-tbl"><tbody>${ranked(S.rows, 'total').map(r => `<tr class="${r.me ? 'me' : ''}"><td class="rk">${r.rank}</td><td class="nm"><span>${av(r.account, r.name)}${esc(r.me ? `${r.name} (you)` : r.name)}</span></td>
      <td class="big">${esc(toPar(r.to_par))} <small>${esc(r.total)}</small></td><td>${r.tee_name ? `<span class="tee"><i style="background:${esc(r.tee_color || '#a9bcc2')}"></i>${esc(r.tee_name)}</span>` : ''}</td><td class="dt">${esc(ago(r.t))}</td></tr>`).join('')}</tbody></table>`;
  else body = `<table class="on-tbl"><tbody>${ranked(S.rows, 'score', false).map(r => `<tr class="${r.me ? 'me' : ''}"><td class="rk">${r.rank}</td><td class="nm"><span>${av(r.account, r.name)}${esc(r.me ? `${r.name} (you)` : r.name)}</span></td>
      <td class="big">${esc(Math.round(Number(r.score)))}</td><td class="dt">${esc(ago(r.t))}</td></tr>`).join('')}</tbody></table>`;
  $('boards').innerHTML = `<div class="on-pick"><div class="on-seg" role="group" aria-label="Board"><button type="button" data-kind="course" aria-pressed="${isC}">Courses</button><button type="button" data-kind="game" aria-pressed="${!isC}">Mini games</button></div>
    <div class="on-chips" id="chips">${chips}</div></div>
    <section class="glass on-board"><div class="on-boardHead"><h2>${esc(isC ? c.name : g.title)}</h2>
      ${isC ? `<span class="note">Best 9-hole round each &middot; par ${c.par} &middot; you and your friends</span>` : `<div class="on-seg" role="group" aria-label="Difficulty">${g.difficulties.map(x => `<button type="button" data-diff="${x.id}" aria-pressed="${x.id === d}">${esc(x.label)}</button>`).join('')}</div>`}</div>
      ${body}
      <p class="note dim" style="margin-top:auto">${isC ? 'One board for every tee; each score shows the tee it was played from, in its colour.' : 'Best score each, per difficulty.'} Finished ${isC ? 'rounds' : 'games'} of real swings only; scores come from each player's own device (it's among friends).</p></section>`;
  const sel = $('chips').querySelector('[aria-pressed="true"]'); if (sel) sel.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function drawActivity() {
  let body;
  if (!S.feed) body = '<p class="on-empty">Loading&hellip;</p>';
  else if (S.feed.why) body = '<p class="on-empty">Activity needs the internet.</p>';
  else if (!S.feed.length) body = '<p class="on-empty">Nothing yet. Finished rounds and games played with an R10, yours and your friends\', show here.</p>';
  else body = S.feed.map((r, i) => { const L = feedLine(r);
    return `<button type="button" class="on-row" data-feed="${i}">${av(r.account, r.name)}<span class="on-who"><b>${esc(r.me ? 'You' : r.name)}</b><small>Played <b style="font-size:inherit;color:#f2efe6">&nbsp;${esc(L.what)}</b>${L.tee ? `&nbsp;&middot; <span class="tee"><i style="background:${esc(L.tee.color)}"></i>${esc(L.tee.name)}</span>` : ''}${L.diff ? `&nbsp;&middot; ${esc(L.diff)}` : ''}</small></span>
      ${r.best ? '<span class="on-best">New best</span>' : ''}<span class="big on-score">${esc(L.score)}${L.sub ? ` <small>${esc(L.sub)}</small>` : ''}</span><span class="on-when">${esc(ago(r.t))}</span></button>`; }).join('');
  $('activity').innerHTML = `<section class="glass on-feed"><span class="lbl" style="padding:0 4px 2px">What you and your friends played lately</span>${body}
    <p class="note dim" style="padding:4px 6px 0;margin-top:auto">The last 30 finished rounds and games. Tap one to see its board.</p></section>`;
}
function draw() {
  drawMe();
  for (const t of ['play', 'friends', 'boards', 'activity']) $(t).hidden = t !== S.tab;
  document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tab === S.tab)));
  const focus = document.activeElement && document.activeElement.id === 'addCode' ? $('addCode').value : null;
  if (S.tab === 'play') drawPlay(); else if (S.tab === 'friends') drawFriends(); else if (S.tab === 'boards') drawBoards(); else drawActivity();
  if (focus != null && $('addCode')) { $('addCode').value = focus; $('addCode').focus(); }
}

function setTab(t) {
  S.tab = t; draw();
  if (t === 'boards') loadBoard(); else if (t === 'activity') loadFeed(); else loadFriends();
  if (t === 'play') loadRoom();
  if (t === 'friends' && !S.code) loadCode();
}

// ---- adding a friend: confirm, then send ----
function sheet(html) {
  const el = document.createElement('div'); el.className = 'on-sheet'; el.innerHTML = `<div class="glass" role="dialog">${html}</div>`;
  el.addEventListener('click', e => { if (e.target === el) el.remove(); });
  document.body.appendChild(el); return el;
}
async function addByCode(raw) {
  const code = cleanCode(raw);
  if (!code) return toast('A friend code is 6 letters and numbers, like K7M·2QX.');
  const f = await rpc('find_friend_code', { p_code: code });
  if (!f.ok) return toast(f.why === 'offline' ? 'Adding a friend needs the internet.' : friendWords(null));
  if (f.data.status !== 'ok') return toast(friendWords(f.data));
  const el = sheet(`<h3>Send ${esc(f.data.name)} a friend request?</h3>
    <div class="on-row">${av(code, f.data.name)}<span class="on-who"><b>${esc(f.data.name)}</b><small>Code ${esc(showCode(code))}</small></span></div>
    <p class="note">They approve it on their Friends tab. Then you see each other online and on the boards.</p>
    <div class="on-acts"><button type="button" class="btn" data-a="no">Cancel</button><button type="button" class="btn pri" data-a="yes">Send request</button></div>`);
  el.addEventListener('click', async e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'no') { el.remove(); return; }
    b.disabled = true;
    const r = await rpc('request_friend', { p_code: code });
    el.remove();
    toast(r.ok ? friendWords(r.data, f.data.name) : friendWords(null));
    if ($('addCode')) $('addCode').value = '';
    loadFriends();
  });
}
async function scan() {
  const el = sheet(`<h3>Scan their code</h3><div class="on-scan"><video playsinline muted></video><i></i></div>
    <p class="note">Point the camera at the QR code on their Friends tab.</p><div class="on-acts"><button type="button" class="btn" data-a="no">Cancel</button></div>`);
  const video = el.querySelector('video');
  let stream = null, stop = null;
  const done = () => { if (stop) stop(); if (stream) stream.getTracks().forEach(t => t.stop()); el.remove(); };
  el.addEventListener('click', e => { if (e.target.closest('[data-a="no"]') || e.target === el) done(); });
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    video.srcObject = stream; await video.play();
    stop = await readQR(video, text => { const c = cleanCode(text); if (!c) return false; done(); addByCode(c); return true; });
  } catch (err) { done(); toast('The camera isn\'t available here. Type their code instead.'); }
}
// reads QR codes off a video: the browser's BarcodeDetector where there is one, else the vendored jsQR
async function readQR(video, onText) {
  let det = null; try { if (self.BarcodeDetector) det = new BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { det = null; }
  if (!det && !self.jsQR) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'vendor/jsqr/jsQR.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  let stopped = false, busy = false;
  const iv = setInterval(async () => {
    if (stopped || busy || !video.videoWidth) return;
    busy = true;
    try {
      let text = null;
      if (det) { const r = await det.detect(video).catch(() => []); text = r[0] ? r[0].rawValue : null; }
      else { const k = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight)), w = Math.round(video.videoWidth * k), h = Math.round(video.videoHeight * k);
        cv.width = w; cv.height = h; cx.drawImage(video, 0, 0, w, h); const r = self.jsQR(cx.getImageData(0, 0, w, h).data, w, h); text = r ? r.data : null; }
      if (text && !stopped && onText(text) !== false) { stopped = true; clearInterval(iv); }
    } finally { busy = false; }
  }, 150);
  return () => { stopped = true; clearInterval(iv); };
}
function friendMenu(acct) {
  const f = S.friends.find(x => x.account === acct); if (!f) return;
  const el = sheet(`<h3>${esc(f.name)}</h3><p class="note">Friends since ${esc(ago(f.since))}.</p>
    <div class="on-acts"><button type="button" class="btn" data-a="block">Block</button><button type="button" class="btn" data-a="remove">Remove friend</button><button type="button" class="btn pri" data-a="no">Done</button></div>`);
  el.addEventListener('click', async e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a !== 'no') { await rpc('remove_friend', { p_other: acct, p_block: b.dataset.a === 'block' }); toast(b.dataset.a === 'block' ? `${f.name} is blocked: they can't find you or ask again.` : `${f.name} is no longer a friend.`); loadFriends(); }
    el.remove();
  });
}

// ---- events ----
document.querySelector('.on-tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) setTab(b.dataset.tab); });
$('on').addEventListener('submit', e => { if (e.target.id === 'addForm') { e.preventDefault(); addByCode($('addCode').value); } });
$('on').addEventListener('click', async e => {
  const x = e.target.closest('[data-x]'), row = e.target.closest('[data-acct]');
  if (x) {
    const a = x.dataset.x, acct = row && row.dataset.acct;
    if (a === 'share') {
      const url = codeLink(/^https?:/.test(location.href) ? location.href : HOSTED, S.code), text = `Add me on VibeGolf: my friend code is ${showCode(S.code)}`;
      try { if (navigator.share) await navigator.share({ title: 'VibeGolf friend code', text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); toast('Copied your code and its link.'); } } catch (err) { /* cancelled */ }
    } else if (a === 'scan') scan();
    else if (a === 'accept' || a === 'decline') { x.disabled = true; await rpc('answer_friend', { p_from: acct, p_accept: a === 'accept' }); loadFriends(); }
    else if (a === 'cancel') { await rpc('remove_friend', { p_other: acct, p_block: false }); loadFriends(); }
    else if (a === 'more') friendMenu(acct);
    else if (a === 'invite' && S.link) { x.disabled = true; const r = await S.link.invite(acct); if (!r.ok) toast('The invite didn\'t go. Try again.'); else if (r.data && r.data.status === 'full') toast('The room is full (4).'); draw(); }
    else if (a === 'leave' && S.link) { x.disabled = true; await S.link.leave(); S.link.stop(); S.link = null; rooms.forget(); draw(); }
    else if (a === 'back' && S.link) goPlay(S.link.core.room);
    else if (a === 'start' && S.link) { x.disabled = true; const r = await S.link.begin({ seed: newSeed() }); if (!r.ok || (r.data && r.data.status === 'alone')) { toast(r.ok ? 'Nobody has joined yet.' : 'The room didn\'t start. Try again.'); draw(); } }
    return;
  }
  const op = e.target.closest('[data-open]'), rc = e.target.closest('[data-rcourse]'), pl = e.target.closest('[data-play]'), te = e.target.closest('[data-tee]'), md = e.target.closest('[data-mode]');
  if (op) { openRoom(op.dataset.open); return; }
  if (S.link && S.link.core.room) {
    const R = S.link.core.room;
    if (rc) { prefs.roomCourse = rc.dataset.rcourse; keep(); for (const p of S.link.core.S.players.values()) p.tee = null; await S.link.set(R.mode, rc.dataset.rcourse, R.play); return; }
    if (pl) { prefs.roomPlay = pl.dataset.play; keep(); await S.link.set(R.mode, R.target, pl.dataset.play); return; }
    const wd = e.target.closest('[data-word]');
    if (md) { if (md.dataset.mode !== R.mode) await S.link.set(md.dataset.mode, targetFor(md.dataset.mode), md.dataset.mode === 'course' ? (prefs.roomPlay || 'turns') : 'turns'); return; }
    if (wd) { prefs.roomWord = wd.dataset.word; keep(); await S.link.set(R.mode, wd.dataset.word, 'turns'); return; }
    if (te) { const p = S.link.core.player(te.dataset.tee); if (!p) return;
      if (R.mode !== 'course') {   // a game: each player's difficulty, round the game's four
        const ds = (gameById(ROOM_GAME[R.mode]) || { difficulties: [] }).difficulties.map(d => d.id); if (!ds.length) return;
        const at = ds.indexOf(p.tee), nx = ds[((at < 0 ? 1 : at) + 1) % ds.length];
        await S.link.tee(p.account, nx); return;
      }
      const c = courseById(R.target); if (!c) return;
      const ids = [null, ...c.tees.map(t => t.id)], nx = ids[(ids.indexOf(p.tee ?? null) + 1) % ids.length];
      await S.link.tee(p.account, nx); return; }
  }
  const k = e.target.closest('[data-kind]'), cc = e.target.closest('[data-course]'), gg = e.target.closest('[data-game]'), dd = e.target.closest('[data-diff]'), fd = e.target.closest('[data-feed]');
  if (k) { S.board.kind = k.dataset.kind; prefs.kind = S.board.kind; keep(); loadBoard(); }
  else if (cc) { S.board.course = cc.dataset.course; prefs.course = S.board.course; keep(); loadBoard(); }
  else if (gg) { S.board.game = gg.dataset.game; prefs.game = S.board.game; keep(); loadBoard(); }
  else if (dd) { S.board.diff[S.board.game] = dd.dataset.diff; prefs.diff = S.board.diff; keep(); loadBoard(); }
  else if (fd && S.feed && S.feed[+fd.dataset.feed]) {
    const L = feedLine(S.feed[+fd.dataset.feed]).board;
    S.board.kind = L.kind; if (L.kind === 'course') S.board.course = L.id; else { S.board.game = L.id; if (L.difficulty) S.board.diff[L.id] = L.difficulty; }
    setTab('boards');
  }
});
profiles.onChange(() => draw());
addEventListener('online', () => setTab(S.tab));

// a scanned link (online.html#add=K7M2QX) opens on Friends with the code to confirm
const hashCode = cleanCode(location.hash);
if (!account.signedIn) note('signed-out');
startPresence();
if (hashCode) { history.replaceState(null, '', location.pathname + location.search); setTab('friends'); addByCode(hashCode); }
else setTab(prefs.tab && ['play', 'friends', 'boards', 'activity'].includes(prefs.tab) ? prefs.tab : 'play');
document.querySelector('.on-tabs').addEventListener('click', () => { prefs.tab = S.tab; keep(); });
if (account.signedIn) sync.tick();
window.__online = { S, setTab, addByCode, loadBoard, loadFeed, loadFriends, loadRoom, openRoom, draw };
