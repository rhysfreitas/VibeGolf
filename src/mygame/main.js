// My game: Bag, Practice, On the course, Putting and Sessions, all read from the session record.
// ?demo=1 shows example data instead (nothing is saved).
import { recorder, MODE_NAMES, FEEL_NAMES } from '../recorder.js';
import { bagStats, practiceTendencies, courseTendencies, compare, puttStats, SHAPE_NAMES, MIN_SHOTS, LAG_FT } from './stats.js';
import { sampleShots } from './sample.js';
import { CONDITIONS } from '../coach/conditions.js';
import { profiles, LEVELS } from '../profiles.js';
import { shotsFor, carryOf, bagOf } from '../players.js';
import { avatar, describe, newPlayer, bagPicker, handName, ensureStyles } from '../players-ui.js';
import { bagSummary, clubById } from '../world/clubs.js';
import { BLEND_SHOTS } from '../distances.js';
import { accountLine, mergeNote, playerActs, handleAccountClick, holderBit } from './account-ui.js';
import { sync } from '../sync.js';

const $ = id => document.getElementById(id);
const DEMO = /[?&]demo=1\b/.test(location.search);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const yd = v => (v === null || v === undefined ? '—' : Math.round(v));
const pct = v => `${Math.round(v * 100)}%`;
const side = v => (v === null || v === undefined ? '—' : Math.abs(v) < 0.5 ? '0' : `<span class="${v < 0 ? 'L' : 'R'}">${Math.abs(v).toFixed(0)} ${v < 0 ? 'L' : 'R'}</span>`);
const deg = v => (v === null || v === undefined ? '—' : `${v > 0 ? '+' : ''}${v.toFixed(1)}°`);
const depth = v => (v === null || v === undefined ? '—' : Math.abs(v) < 0.5 ? 'pin high' : `${Math.abs(v).toFixed(0)} ${v < 0 ? 'short' : 'long'}`);
const day = t => new Date(t).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
const time = t => new Date(t).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

// whose numbers every tab shows: the player picked here (the chip, or the Profile tab's list), the active one by default
let viewId = null;
const viewEntry = () => { const p = profiles.get(viewId) || profiles.get(profiles.activeId); return p ? { kind: 'profile', ...p } : null; };
const shots = () => (DEMO ? demoShots : shotsFor(viewEntry()));
const demoShots = DEMO ? sampleShots() : [];
if (DEMO) $('demo').hidden = false;

/* ---------- tabs (remembered per device) ---------- */
const TABS = ['profile', 'bag', 'practice', 'course', 'putting', 'sessions'];
let tab = profiles.players.length ? 'bag' : 'profile';
try { const t = localStorage.getItem('vibegolf.mygame.tab'); if (TABS.includes(t)) tab = t; } catch (e) { /* storage off */ }
const fromHash = location.hash.slice(1); if (TABS.includes(fromHash)) tab = fromHash; if (fromHash === 'new') tab = 'profile';
function show(t) {
  tab = t;
  for (const b of document.querySelectorAll('.tabs button')) b.setAttribute('aria-selected', String(b.dataset.tab === t));
  for (const id of TABS) $(id).hidden = id !== t;
  try { localStorage.setItem('vibegolf.mygame.tab', t); } catch (e) { /* storage off */ }
  render();
}
document.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('button[data-tab]'); if (b) show(b.dataset.tab); });

const empty = (title, body, link = null) => `<div class="empty glass"><h2>${title}</h2><p>${body}</p>${link ? `<a class="go" href="${link[0]}">${link[1]}</a>` : ''}</div>`;

/* ---------- Bag ---------- */
function renderBag() {
  const rows = bagStats(shots());
  const pick = DEMO ? '' : bagPanel();
  if (!rows.length) { $('bag').innerHTML = pick + empty('Your bag fills in as you hit', `Hit real shots with the R10 on the Range or in Coaching. Each club shows once it has ${MIN_SHOTS} shots; the numbers use your last 40 with each club.`, ['range.html?mode=range', 'Go to the Range']); return; }
  // the ladder's scale runs from just under your shortest club to just past your longest
  const ends = rows.flatMap(r => (r.depth ? r.depth : [r.carry])).filter(v => v !== null);
  const min = Math.max(0, Math.floor((Math.min(...ends) - 10) / 25) * 25), max = Math.ceil((Math.max(...ends) + 10) / 25) * 25;
  const x = v => `${Math.max(0, Math.min(100, ((v - min) / (max - min)) * 100))}%`;
  $('bag').innerHTML = pick + `
    <p class="lede">Your carry with each club from the Practice Ground: the middle of your last 40 shots, the band your middle 80% land in, and how far apart your clubs are.</p>
    <div class="card glass"><div class="tablewrap"><table>
      <thead><tr><th>Club</th><th class="n">Carry</th><th class="ladder">Carry range</th><th class="n">Total</th><th class="n">Gap</th><th class="n">Side</th><th class="n hide-s">Launch</th><th class="n hide-s">Spin</th><th class="n hide-s">Club spd</th><th class="n">Shots</th></tr></thead>
      <tbody>${rows.map(r => `<tr class="${r.enough ? '' : 'thin'}">
        <td class="club">${esc(r.club)}<small>${esc(r.name)}</small></td>
        <td class="n carry">${yd(r.carry)}</td>
        <td class="ladder">${r.enough ? `<div class="lad" title="${yd(r.depth[0])}–${yd(r.depth[1])} yd"><i class="track"></i><i class="band" style="left:${x(r.depth[0])};width:calc(${x(r.depth[1])} - ${x(r.depth[0])})"></i><i class="dot" style="left:${x(r.carry)}"></i></div>` : `<span class="note">${MIN_SHOTS - r.n} more shot${MIN_SHOTS - r.n === 1 ? '' : 's'}</span>`}</td>
        <td class="n">${yd(r.totalYd)}</td>
        <td class="n">${r.gap !== undefined ? yd(r.gap) : ''}</td>
        <td class="n">${side(r.side)}</td>
        <td class="n hide-s">${r.launch !== null ? r.launch.toFixed(1) + '°' : '—'}</td>
        <td class="n hide-s">${r.spin !== null ? Math.round(r.spin).toLocaleString() : '—'}</td>
        <td class="n hide-s">${r.clubSpeed !== null ? r.clubSpeed.toFixed(0) : '—'}</td>
        <td class="n">${r.total}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td></td><td></td><td class="ladder"><div class="scale"><span>${min}</span><span>${Math.round((min + max) / 10) * 5}</span><span>${max} yd</span></div></td><td colspan="7"></td></tr></tfoot>
    </table></div></div>
    <p class="note">Only full swings off the Practice Ground count here. Course and mini-game shots are kept too, and show under On the course.</p>`;
}

/* ---------- Practice ---------- */
function renderPractice() {
  const T = practiceTendencies(shots());
  if (!T.length) { $('practice').innerHTML = empty('Your practice tendencies show here', `Once a club has ${MIN_SHOTS} real shots on the Range or in Coaching, this shows where it goes: which side you miss, the shape, your path and face, what the coach has read, and the feels you tagged.`, ['range.html?mode=coach', 'Go to Coaching']); return; }
  $('practice').innerHTML = `
    <p class="lede">How each club behaves on the Practice Ground, from your last 40 shots with it.</p>
    <div class="cards">${T.map(t => {
      const mid = 1 - t.left - t.right;
      const reads = t.reads.map(([id, n]) => `<span class="chip read">${esc(CONDITIONS[id] ? CONDITIONS[id].name : id)}${n > 1 ? ' ×' + n : ''}</span>`).join('');
      const feels = Object.entries(t.feels).map(([f, n]) => `<span class="chip">${esc(FEEL_NAMES[f] || f)} ${n}</span>`).join('');
      return `<div class="card glass">
        <div class="head"><b>${esc(t.name)}</b><span class="lbl">${t.n} shots</span></div>
        <div class="split" role="img" aria-label="${pct(t.left)} left, ${pct(mid)} on line, ${pct(t.right)} right"><i class="l" style="width:${t.left * 100}%"></i><i class="r" style="width:${t.right * 100}%"></i></div>
        <div class="row"><span><span class="L">${pct(t.left)} left</span> · <span class="ok">${pct(mid)} on line</span> · <span class="R">${pct(t.right)} right</span></span></div>
        <div class="row"><span class="lbl">Shape</span><span class="v">${t.shape ? SHAPE_NAMES[t.shape] : '—'}</span></div>
        <div class="row"><span class="lbl">Path · face to path</span><span class="v">${deg(t.path)} · ${deg(t.ftp)}</span></div>
        <div class="row"><span class="lbl">Attack</span><span class="v">${deg(t.aoa)}</span></div>
        ${reads ? `<div class="row"><span class="lbl">Coach read</span></div><div class="chips">${reads}</div>` : ''}
        ${feels ? `<div class="row"><span class="lbl">Feels you tagged</span></div><div class="chips">${feels}</div>` : ''}
      </div>`; }).join('')}</div>
    <p class="note">On line means within 6% of the carry (at least 5 yd) of your target line. Path and face come from the R10's club data where it was tracked.</p>`;
}

/* ---------- On the course ---------- */
function renderCourse() {
  const all = shots(), C = courseTendencies(all);
  if (!C.n) { $('course').innerHTML = empty('Your course tendencies show here', 'Play a round with the R10 and every shot is kept: your drives (fairways and the miss), approaches by distance (short, long, left or right of where you aimed), penalties, and how each club plays on the course compared with practice.', ['courses.html', 'Play a round']); return; }
  const diff = compare(bagStats(all), practiceTendencies(all), C);
  const d = C.drive;
  $('course').innerHTML = `
    <p class="lede">From ${C.n} real shots over ${C.rounds} round${C.rounds === 1 ? '' : 's'}. Misses are measured against where you aimed (the aim line's landing spot), so a lay-up that finds its spot counts as on target.</p>
    ${diff.length ? `<div class="card glass insight"><h2>Plays differently on the course</h2><ul>${groupDiff(diff).map(([name, xs]) => `<li><b>${esc(name)}:</b> ${xs.map(x => x.kind === 'side' ? `finishes ${Math.abs(x.by).toFixed(0)} yd further ${x.by > 0 ? '<span class="R">right</span>' : '<span class="L">left</span>'} than in practice` : `comes up ${Math.abs(x.by).toFixed(0)} yd ${x.by < 0 ? 'short' : 'long'} of where you aim`).join(', and ')}.</li>`).join('')}</ul></div>` : ''}
    <div class="cards">
      <div class="card glass">
        <div class="head"><b>Off the tee</b><span class="lbl">${d.n} drives · par 4s and 5s</span></div>
        ${d.n ? `<div class="compass"><div><span class="lbl">Fairway</span><span class="num ok">${pct(d.fairways)}</span></div><div><span class="lbl">Miss left</span><span class="num L">${pct(d.left)}</span></div><div><span class="lbl">Miss right</span><span class="num R">${pct(d.right)}</span></div><div><span class="lbl">Penalty</span><span class="num bad">${pct(d.penalties)}</span></div></div>
        <div class="row"><span class="lbl">Typical carry</span><span class="v">${yd(d.carry)} yd</span></div>` : '<p class="note">No tee shots on par 4s or 5s yet.</p>'}
      </div>
      <div class="card glass">
        <div class="head"><b>By club</b><span class="lbl">the miss against your aim</span></div>
        ${C.clubs.length ? C.clubs.map(c => `<div class="row"><span>${esc(c.name)} <span class="lbl">${c.n}</span></span><span class="v">${depth(c.longBy)} · ${side(c.rightBy)}</span></div>`).join('') : `<p class="note">Each club needs ${MIN_SHOTS} shots on the course.</p>`}
      </div>
    </div>
    <div class="card glass"><h2>Approaches</h2>
      <div class="tablewrap"><table>
        <thead><tr><th>From</th><th class="n">Shots</th><th class="n">On green</th><th class="n">Short</th><th class="n">Long</th><th class="n">Left</th><th class="n">Right</th><th class="n">Typical miss</th><th class="n hide-s">Left to pin</th></tr></thead>
        <tbody>${C.approaches.map(a => a.n ? `<tr><td>${a.lo}–${a.hi} yd</td><td class="n">${a.n}</td><td class="n ok">${pct(a.green)}</td><td class="n">${pct(a.short)}</td><td class="n">${pct(a.long)}</td><td class="n L">${pct(a.left)}</td><td class="n R">${pct(a.right)}</td><td class="n">${depth(a.longBy)} · ${side(a.rightBy)}</td><td class="n hide-s">${yd(a.leave)} yd</td></tr>` : `<tr class="thin"><td>${a.lo}–${a.hi} yd</td><td class="n">0</td><td colspan="7" class="note">No approaches from here yet.</td></tr>`).join('')}</tbody>
      </table></div>
      <p class="note">Short, long, left and right count misses of more than 8 yd from where you aimed. Penalty shots in all: ${C.penalties}.</p>
    </div>`;
}

const groupDiff = d => { const m = new Map(); for (const x of d) { if (!m.has(x.name)) m.set(x.name, []); m.get(x.name).push(x); } return [...m]; };

/* ---------- Putting ---------- */
const ft1 = v => (v === null || v === undefined ? '—' : `${Math.abs(v) < 10 ? Math.abs(v).toFixed(1) : Math.round(Math.abs(v))}`);
function renderPutting() {
  const P = puttStats(shots());
  if (!P.n) { $('putting').innerHTML = empty('Your putting shows here', 'Putt on the drills green and every putt is kept: how often you hole them from each distance, how close your lag putts finish, three-putts in free putting, and whether you start the ball left or right of your aim.', ['putting.html', 'Go to the drills green']); return; }
  const sim = P.n - P.live, M = P.makes, L = P.lag, F = P.free, S = P.line, D = P.drills;
  const pace = v => (v === null ? '—' : Math.abs(v) < 0.25 ? 'about right' : `${ft1(v)} ft ${v < 0 ? 'short' : 'long'}`);
  $('putting').innerHTML = `
    <p class="lede">From ${P.n} putt${P.n === 1 ? '' : 's'} on the drills green${sim ? (P.live ? `, ${sim} of them simulated` : ', all simulated with the putter tool') : ''}. A gimme isn't a make. Course putts join in once the courses use the same putting.</p>
    <div class="cards">
      <div class="card glass">
        <div class="head"><b>Makes by distance</b><span class="lbl">holed, gimmes left out</span></div>
        ${M.map(b => `<div class="row mk"><span>${b.name}</span><span class="mbar">${b.n ? `<i style="width:${Math.round(b.rate * 100)}%"></i>` : ''}</span><span class="v">${b.n ? `${pct(b.rate)} <span class="lbl">${b.made}/${b.n}</span>` : '<span class="lbl">none yet</span>'}</span></div>`).join('')}
      </div>
      <div class="card glass">
        <div class="head"><b>Lag putts</b><span class="lbl">${L.n} from ${LAG_FT} ft or more</span></div>
        ${L.n ? `<div class="compass three"><div><span class="lbl">Typical leave</span><span class="num">${ft1(L.leave)} ft</span></div><div><span class="lbl">Inside 3 ft</span><span class="num ok">${pct(L.inside3)}</span></div><div><span class="lbl">Finish short</span><span class="num">${pct(L.short)}</span></div></div>
        <div class="row"><span class="lbl">Typical pace</span><span class="v">${pace(L.long)}</span></div>` : `<p class="note">No putts of ${LAG_FT} ft or more yet. Lag putting gives you ten.</p>`}
      </div>
      <div class="card glass">
        <div class="head"><b>Free putting</b><span class="lbl">${F.holes} hole${F.holes === 1 ? '' : 's'} putted out</span></div>
        ${F.holes ? `<div class="compass three"><div><span class="lbl">Putts a hole</span><span class="num">${F.putts.toFixed(2)}</span></div><div><span class="lbl">Three-putts</span><span class="num bad">${F.three}</span></div><div><span class="lbl">Rate</span><span class="num">${pct(F.three / F.holes)}</span></div></div>
        ${F.byFirst.map(b => `<div class="row"><span class="lbl">First putt ${b.hi === Infinity ? `${b.lo} ft +` : `${b.lo}–${b.hi} ft`}</span><span class="v">${b.n ? `${b.three} three-putt${b.three === 1 ? '' : 's'} in ${b.n}` : '—'}</span></div>`).join('')}` : '<p class="note">Drop a ball and putt it out; each hole you finish counts here.</p>'}
      </div>
      <div class="card glass">
        <div class="head"><b>Start line</b><span class="lbl">against your aim</span></div>
        ${S.n ? `<div class="split" role="img" aria-label="${pct(S.left)} left, ${pct(S.right)} right"><i class="l" style="width:${S.left * 100}%"></i><i class="r" style="width:${S.right * 100}%"></i></div>
        <div class="row"><span><span class="L">${pct(S.left)} left</span> · <span class="ok">${pct(1 - S.left - S.right)} within 1°</span> · <span class="R">${pct(S.right)} right</span></span></div>
        <div class="row"><span class="lbl">Typical start · spread</span><span class="v">${Math.abs(S.bias) < 0.1 ? 'on your aim' : `${Math.abs(S.bias).toFixed(1)}° ${S.bias < 0 ? '<span class="L">left</span>' : '<span class="R">right</span>'}`} · ${S.spread === null ? '—' : `±${S.spread.toFixed(1)}°`}</span></div>
        ${S.live < S.n ? '<p class="note">Simulated Hit putts start off line by the tool\'s own miss; your stroke\'s start line shows here once the camera reads it. Ideal putts are left out.</p>' : ''}` : '<p class="note">Every putt so far was an Ideal putt, which starts exactly on your aim.</p>'}
      </div>
      <div class="card glass">
        <div class="head"><b>Drills</b><span class="lbl">pace ladder and make circle</span></div>
        <div class="row"><span class="lbl">Pace ladder</span><span class="v">${D.pace.n ? `up to ${Math.round(D.pace.best)} ft · ${pct(D.pace.zone)} in the zone` : '—'}</span></div>
        <div class="row"><span class="lbl">Make circle</span><span class="v">${D.circle.n ? `${D.circle.made} of ${D.circle.n} holed` : '—'}</span></div>
      </div>
    </div>`;
}

/* ---------- Sessions ---------- */
let confirmDelete = false, importNote = '';
const importBar = () => `<input type="file" accept=".json,application/json" id="impFile" hidden>${importNote ? `<p class="lede" id="impNote">${esc(importNote)}</p>` : ''}`;
function renderSessions() {
  const list = DEMO ? [] : recorder.sessions.filter(s => s.shots.length || (s.rounds || []).length).slice().reverse();
  if (!list.length) {
    $('sessions').innerHTML = empty('No sessions yet', DEMO ? 'The example data has no sessions to list or export. Open My game without <code>?demo=1</code> to see yours.' : 'Every real shot you hit with the R10, in any mode, is kept on this device and grouped into sessions. Export them to keep a copy or send them for tuning the coach. Played in another browser before? Export there, then import the file here.')
      + (DEMO ? '' : `<div class="bar"><button class="btn primary" type="button" data-x="imp">Import</button></div>${importBar()}`);
    return;
  }
  const tags = s => s.shots.filter(x => x.feel).length;
  $('sessions').innerHTML = `
    <p class="lede">Every real shot is kept on this device, grouped by session, with what each mini game asked for and your round scores. Export a session (or all of them) as a file to keep a copy or to send for tuning the coach, the games and the courses.</p>
    <div class="bar"><button class="btn primary" type="button" data-x="all">Export all</button><button class="btn" type="button" data-x="imp">Import</button><button class="btn danger" type="button" data-x="del">Delete all</button></div>${importBar()}
    ${confirmDelete ? `<div class="confirm glass"><span>Delete every recorded shot on this device? Your bag and tendencies start again from empty.</span><button class="btn danger" type="button" data-x="delyes">Delete</button><button class="btn" type="button" data-x="delno">Keep them</button></div>` : ''}
    ${list.map(s => { const clubs = [...new Set(s.shots.map(x => x.club).filter(Boolean))].join(' · ');
      return `<div class="sess glass"><span><b>${day(s.start)} · ${time(s.start)}</b><br><span class="meta">${esc(MODE_NAMES[s.mode] || s.mode)} · ${s.shots.length} shot${s.shots.length === 1 ? '' : 's'}${(s.rounds || []).filter(r => r.kind === 'round').length ? ` · ${(s.rounds || []).filter(r => r.kind === 'round').length} round${(s.rounds || []).filter(r => r.kind === 'round').length === 1 ? '' : 's'}` : ''}${tags(s) ? ` · ${tags(s)} tagged` : ''}</span></span><span class="meta">${esc(clubs)}</span><button class="btn" type="button" data-x="one" data-s="${esc(s.id)}">Export</button></div>`; }).join('')}`;
}
$('sessions').addEventListener('click', e => {
  const b = e.target.closest('button[data-x]'); if (!b) return;
  const x = b.dataset.x;
  if (x === 'all') { exportFile(recorder.exportJSON(), 'all'); recorder.markSent(); if (recorder.sink && recorder.sink.kind === 'file') recorder.sink.exportFile(); } // everything has left the device
  else if (x === 'one') exportFile(recorder.exportJSON([b.dataset.s]), b.dataset.s);
  else if (x === 'del') { confirmDelete = true; renderSessions(); }
  else if (x === 'delno') { confirmDelete = false; renderSessions(); }
  else if (x === 'delyes') { confirmDelete = false; recorder.clear(); render(); }
  else if (x === 'imp') $('impFile').click();
});
// Import an exported file (from another browser, or into the PC app): merged by session, never duplicated.
$('sessions').addEventListener('change', async e => {
  if (e.target.id !== 'impFile' || !e.target.files.length) return;
  const r = recorder.importJSON(await e.target.files[0].text());
  importNote = r.error || (r.added ? `Imported ${r.added} session${r.added === 1 ? '' : 's'} (${r.shots} shots)${r.skipped ? `; ${r.skipped} already here` : ''}.` : `Nothing new: ${r.skipped} session${r.skipped === 1 ? ' was' : 's were'} already here.`);
  render();
});
async function exportFile(json, tag) {
  const name = `vibegolf-sessions-${new Date().toISOString().slice(0, 10)}${tag === 'all' ? '' : '-' + tag}.json`;
  const blob = new Blob([json], { type: 'application/json' });
  // on a phone the share sheet is the way out (save to files, send to a computer); else a download
  try {
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'VibeGolf sessions' }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

/* ---------- Profile (players on this device) ---------- */
const TEE_PINS = [['suggested', 'Suggested'], [0, 'Back'], [1, 'Middle'], [2, 'Forward'], [3, 'Front']];
let confirmRemove = false, naming = false;
function renderProfile() {
  const P = profiles.players, E = viewEntry();
  if (DEMO) { $('profile').innerHTML = empty('Profiles', 'Open My game without <code>?demo=1</code> to set up the players on this device.'); return; }
  if (!P.length) {
    const n = recorder.shots.filter(s => !s.guest).length;
    $('profile').innerHTML = `<div class="empty glass"><h2>Make your profile</h2><p>A profile keeps your bag, your hand, your distance level and your own numbers. Several players can share this device, and a guest can hit without a profile.${n ? ` The ${n} shot${n === 1 ? '' : 's'} already recorded here become the first profile's.` : ''}</p><button class="go" type="button" data-x="add">Add your profile</button></div>`;
    return;
  }
  const mine = shotsFor(E).length, sel = v => (E.tees === v ? 'true' : 'false');
  $('profile').innerHTML = `${mergeNote()}<div class="pf">
    <section class="glass pf-list" aria-label="Players">
      <span class="lbl">${profiles.account ? 'Players on this account' : 'Players on this device'}</span>
      ${P.map(p => `<button type="button" class="pf-row" data-x="view" data-p="${esc(p.id)}" aria-pressed="${p.id === E.id}">${avatar({ kind: 'profile', ...p })}<span><b>${esc(p.name)}</b><small>${esc(describe({ kind: 'profile', ...p }))}</small></span>${p.id === profiles.activeId ? '<em>Hitting</em>' : ''}</button>`).join('')}
      <button type="button" class="btn" data-x="add">+ Add player</button>
      ${accountLine()}
    </section>
    <section class="glass pf-card" aria-label="${esc(E.name)}'s profile">
      <div class="pf-line"><span class="lbl">Name</span>${naming ? `<input id="pfName" maxlength="14" value="${esc(E.name)}"><button type="button" class="btn" data-x="nameok">Save</button>` : `<b class="pf-name">${esc(E.name)}</b><button type="button" class="linkish" data-x="name">Rename</button>`}<span class="note">${mine} shot${mine === 1 ? '' : 's'} recorded</span>${E.id !== profiles.activeId ? '<button type="button" class="btn" data-x="active">Hitting now</button>' : ''}</div>
      <div class="pf-line"><span class="lbl">Level</span><div class="seg" role="group" aria-label="Level">${LEVELS.map(l => `<button type="button" data-x="level" data-v="${l.id}" aria-pressed="${E.level === l.id}">${l.name}</button>`).join('')}</div></div>
      <div class="pf-line"><span class="lbl">Plays</span><div class="seg" role="group" aria-label="Hand"><button type="button" data-x="hand" data-v="R" aria-pressed="${!E.lefty}">Right</button><button type="button" data-x="hand" data-v="L" aria-pressed="${!!E.lefty}">Left</button></div><span class="lbl">View</span><div class="seg" role="group" aria-label="Shot view"><button type="button" data-x="view2" data-v="0" aria-pressed="${!E.picsDetail}">Simple</button><button type="button" data-x="view2" data-v="1" aria-pressed="${!!E.picsDetail}">Detailed</button></div></div>
      <div class="pf-line"><span class="lbl">Tees</span><div class="seg" role="group" aria-label="Preferred tees">${TEE_PINS.map(([v, l]) => `<button type="button" data-x="tees" data-v="${v}" aria-pressed="${sel(v)}">${l}</button>`).join('')}</div><span class="note pf-hint">${E.tees === 'suggested' ? 'Suggested from recent drives, or the level until there are some.' : 'Pinned: the same tee set on every course.'}</span></div>
      <div class="pf-line"><span class="lbl">Bag</span><b class="pf-bag">${bagOf(E).length} clubs · ${esc(bagSummary(bagOf(E)))}</b><button type="button" class="linkish" data-x="bag">Edit bag</button></div>
      ${playerActs(E)}
      <div class="pf-line pf-end">${confirmRemove ? `<span class="note">Remove ${esc(E.name)}? ${profiles.account ? 'They go from this account on every device; their shots stay in your account\'s data.' : 'Their recorded shots stay on this device.'}</span><button type="button" class="btn danger" data-x="rmyes">Remove</button><button type="button" class="btn" data-x="rmno">Keep</button>` : `${holderBit(E)}<button type="button" class="linkish" data-x="rm">Remove player</button>`}</div>
    </section></div>`;
}
$('profile').addEventListener('click', e => {
  if (handleAccountClick(e, { render, setView: id => { viewId = id; confirmRemove = naming = false; } })) return;
  const b = e.target.closest('[data-x]'); if (!b) return;
  const x = b.dataset.x, E = viewEntry();
  if (x === 'add') { newPlayer({ onDone: p => { if (p) viewId = p.id; render(); } }); return; }
  if (x === 'view') { viewId = b.dataset.p; confirmRemove = naming = false; }
  else if (x === 'active') profiles.setActive(E.id);
  else if (x === 'level') profiles.update(E.id, { level: b.dataset.v });
  else if (x === 'hand') profiles.update(E.id, { lefty: b.dataset.v === 'L' });
  else if (x === 'view2') profiles.update(E.id, { picsDetail: b.dataset.v === '1' });
  else if (x === 'tees') profiles.update(E.id, { tees: b.dataset.v === 'suggested' ? 'suggested' : +b.dataset.v });
  else if (x === 'bag') { show('bag'); return; }
  else if (x === 'name') naming = true;
  else if (x === 'nameok') { profiles.update(E.id, { name: $('pfName').value }); naming = false; }
  else if (x === 'rm') confirmRemove = true;
  else if (x === 'rmno') confirmRemove = false;
  else if (x === 'rmyes') { profiles.remove(E.id); viewId = null; confirmRemove = false; }
  render();
});
// the Bag tab's club picker and the player's carries (their own where they have shots, else from the level: est.)
function bagPanel() {
  const E = viewEntry(); if (!E) return '';
  const carries = bagOf(E).map(id => ({ id, c: carryOf(E, id) }));
  return `<div class="pf-bagWrap"><section class="glass card pf-pick" aria-label="Pick your clubs"><div class="head"><h2>Pick your clubs</h2><span class="note">Tap to add or remove. Up to 14, plus the putter.</span></div><div id="bagPick"></div><p class="note">The club strip, club suggestions and these numbers all follow this bag.</p></section>
    <section class="glass card pf-carries" aria-label="${esc(E.name)}'s bag and carries"><div class="head"><span class="lbl">${esc(E.name)}'s bag</span><span class="lbl">Carry</span></div>
    <div class="pf-cl">${carries.map(({ id, c }) => `<div class="pf-c"><b>${esc(id)}</b><span class="${c.n >= BLEND_SHOTS ? '' : 'est'}">${Math.round(c.carry)} yd${c.n >= BLEND_SHOTS ? '' : ' <small>est.</small>'}</span></div>`).join('')}</div>
    <p class="note">White is from your own shots. <b class="est">est.</b> is a starting figure from your level, blended toward your own as you hit a club (fully yours at ${BLEND_SHOTS} shots).</p></section></div>`;
}
function mountBagPicker() {
  const el = document.getElementById('bagPick'), E = viewEntry(); if (!el || !E) return;
  bagPicker(el, { bag: bagOf(E), onChange: b => { profiles.update(E.id, { bag: b }); const k = document.querySelector('.pf-carries'); if (k) { const t = document.createElement('div'); t.innerHTML = bagPanel(); k.replaceWith(t.querySelector('.pf-carries')); } } });
}
// the header's player chip: whose numbers every tab shows
function drawWho() {
  const E = viewEntry(), w = $('who');
  w.hidden = DEMO || !E;
  if (E) { w.innerHTML = `${avatar(E)}<span>${esc(E.name)}</span>${profiles.players.length > 1 ? '<i aria-hidden="true">▾</i>' : ''}`; w.setAttribute('aria-label', `Showing ${E.name}. Change player`); }
}
$('who').onclick = () => {
  const P = profiles.players; if (P.length < 2) { show('profile'); return; }
  const i = P.findIndex(p => p.id === (viewEntry() || {}).id); viewId = P[(i + 1) % P.length].id; render();
};

function render() { drawWho(); ({ profile: renderProfile, bag: renderBag, practice: renderPractice, course: renderCourse, putting: renderPutting, sessions: renderSessions })[tab](); if (tab === 'bag') mountBagPicker(); }
profiles.onChange(() => render());
sync.onStatus(() => { if (tab === 'profile' && !naming) render(); });
ensureStyles();
if (fromHash === 'new' && !DEMO) setTimeout(() => newPlayer({ onDone: p => { if (p) viewId = p.id; history.replaceState(null, '', '#profile'); render(); } }), 0);
recorder.onChange(() => render());
addEventListener('storage', e => { if (e.key && e.key.startsWith('vibegolf.sessions')) location.reload(); });
show(tab);
if (location.hash) requestAnimationFrame(() => scrollTo(0, 0));   // a tab named in the address is not an anchor to scroll to
window.__mygame = { show, recorder, DEMO, profiles };
