// The players' screens and controls, shared by the home menu, My game, the Practice Ground, the courses and the mini
// games (the approved mockups of 11 December 2026, claude/brief-profiles-stage1.md):
//
//   avatar(entry)                       the round initial in the player's colour
//   playerChip(host, { mode, onPick })  the name chip: 'switch' opens "Who's hitting?" (range, coaching, short game,
//                                       putting); 'turn' just shows whose turn it is (courses, mini games)
//   openWhosHitting(anchor, { onPick }) the sheet: each player, a guest (level and hand), + New player
//   whosPlaying({ ... })                the screen on entering a course or a mini game: tap in hitting order, each
//                                       player's tee, + Guest, + New player, the handicap switch; resolves to the
//                                       line-up or null (Back). needWhosPlaying() says whether to show it at all.
//   newPlayer({ onDone })               name, hand, level; then the bag picker pre-ticked for the level
//   bagPicker(el, { bag, onChange })    the full club list in four groups, up to 14
import { profiles, LEVELS, levelOf, avatarColor, initial, NAME_MAX } from './profiles.js';
import { createPlayer, carryOf, bagOf, teeFor } from './players.js';
import { CLUBS, GROUPS, BAG_MAX, LEVEL_BAGS, cleanBag, clubById } from './world/clubs.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let styled = false;
export function ensureStyles() {
  if (styled || typeof document === 'undefined') return; styled = true;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../styles/players.css', import.meta.url).href;
  document.head.appendChild(l);
}
export const avatar = (e, cls = '') => `<span class="pl-av ${cls}" style="background:${avatarColor(e)}" aria-hidden="true">${esc(initial(e))}</span>`;
export const levelName = id => (levelOf(id) || {}).name || '';
export const handName = lefty => (lefty ? 'Left-handed' : 'Right-handed');
export const describe = e => (e.kind === 'guest' ? `Guest · ${levelName(e.level)} · ${e.lefty ? 'Left' : 'Right'}` : `${levelName(e.level)} · ${handName(e.lefty)}`);

/* ---------- the chip ---------- */
export function playerChip(host, { mode = 'switch', onPick = () => {}, label = null } = {}) {
  ensureStyles();
  const b = document.createElement('button'); b.type = 'button'; b.className = 'pl-chip'; b.dataset.mode = mode;
  host.prepend(b); host.classList.add('pl-host');
  const draw = () => {
    const e = profiles.current();
    b.hidden = !e;
    if (!e) return;
    b.innerHTML = `${avatar(e)}<span class="pl-chipName">${esc(e.name)}</span>${mode === 'switch' ? '<span class="pl-caret" aria-hidden="true">▾</span>' : ''}`;
    b.setAttribute('aria-label', mode === 'switch' ? `${e.name} is hitting. Change who is hitting` : `${e.name}'s turn`);
    if (label) b.title = label;
  };
  if (mode === 'switch') b.onclick = () => openWhosHitting(b, { onPick: e => { draw(); onPick(e); } });
  else b.tabIndex = -1;
  profiles.onChange(draw); draw();
  return { el: b, draw };
}

/* ---------- Who's hitting? (the range, coaching, short game, putting) ---------- */
let sheet = null;
export function closeWhosHitting() { if (sheet) { sheet.remove(); sheet = null; } }
export function openWhosHitting(anchor, { onPick = () => {}, club = null } = {}) {
  ensureStyles();
  if (sheet) { closeWhosHitting(); return; }
  sheet = document.createElement('section'); sheet.className = 'pl-sheet pl-glass'; sheet.setAttribute('aria-label', 'Who is hitting');
  const draw = (guestOpen = false) => {
    const cur = profiles.current(), g = profiles.guest;
    const row = (e, act) => {
      const sub = e.kind === 'guest' ? 'Shots not saved to anyone' : club ? `${club} · ${Math.round(carryOf(e, club).carry)} yd carry` : describe(e);
      const on = cur && (e.kind === 'guest' ? cur.kind === 'guest' : cur.id === e.id);
      return `<button type="button" class="pl-row" data-act="${act}" aria-pressed="${!!on}">${avatar(e)}<span><b>${esc(e.name)}</b><small>${esc(sub)}</small></span>${on ? '<em>Hitting</em>' : ''}</button>`;
    };
    sheet.innerHTML = `<span class="pl-lbl">Who's hitting?</span>
      ${profiles.players.map(p => row({ kind: 'profile', ...p }, `p:${p.id}`)).join('')}
      ${row(g || { kind: 'guest', name: 'Guest', level: 'average' }, 'guest')}
      ${guestOpen ? guestFields(g || { level: 'average', lefty: false }) + '<button type="button" class="pl-btn pl-primary" data-act="guestgo">Guest hits</button>' : ''}
      <a class="pl-btn" href="my-game.html#new">+ New player</a>`;
  };
  sheet.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act;
    if (a.startsWith('p:')) { profiles.setActive(a.slice(2)); closeWhosHitting(); onPick(profiles.current()); }
    else if (a === 'guest') draw(true);
    else if (a === 'guestgo') { profiles.setGuest(readGuest(sheet)); closeWhosHitting(); onPick(profiles.current()); }
    else if (a.startsWith('lv:') || a.startsWith('hand:')) { pressIn(b); }
  });
  draw();
  document.body.appendChild(sheet);
  const r = anchor.getBoundingClientRect();
  sheet.style.left = `${Math.max(8, Math.min(r.left, innerWidth - sheet.offsetWidth - 8))}px`; sheet.style.top = `${r.bottom + 6}px`;
  const away = ev => { if (!sheet) { removeEventListener('pointerdown', away, true); return; } if (!sheet.contains(ev.target) && !anchor.contains(ev.target)) { closeWhosHitting(); removeEventListener('pointerdown', away, true); } };
  setTimeout(() => addEventListener('pointerdown', away, true), 0);
}
const guestFields = g => `<div class="pl-guest">
  <div class="pl-seg" role="group" aria-label="Guest's level">${LEVELS.map(l => `<button type="button" data-act="lv:${l.id}" aria-pressed="${g.level === l.id}">${l.name}</button>`).join('')}</div>
  <div class="pl-seg" role="group" aria-label="Guest's hand"><button type="button" data-act="hand:R" aria-pressed="${!g.lefty}">Right</button><button type="button" data-act="hand:L" aria-pressed="${!!g.lefty}">Left</button></div></div>`;
const pressIn = b => { for (const x of b.parentElement.querySelectorAll('button')) x.setAttribute('aria-pressed', String(x === b)); };
const readGuest = root => { const lv = root.querySelector('[data-act^="lv:"][aria-pressed="true"]'), h = root.querySelector('[data-act^="hand:"][aria-pressed="true"]'); return { level: lv ? lv.dataset.act.slice(3) : 'average', lefty: !!h && h.dataset.act === 'hand:L' }; };

/* ---------- Who's playing? (courses and mini games) ---------- */
// With one profile and no guest it isn't shown (the profile plays alone); with none, nothing changes.
export const needWhosPlaying = () => profiles.players.length > 1;
// teeSets: the course's tee sets (longest first) to give each player a tee; null for a mini game. Resolves to
// { entries, handicap } (entries for profiles.startLineup) or null when the player backs out.
export function whosPlaying({ title = "Who's playing?", sub = '', back = null, teeSets = null, suggestTee = null, handicap = true, max = 4, start = 'Start' } = {}) {
  ensureStyles();
  return new Promise(resolve => {
    const root = document.createElement('div'); root.className = 'pl-screen'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', title);
    const cur = profiles.current();
    // the line-up: the active profile first; each entry { kind, id | level+lefty, tee, teeWhy }
    let order = cur && cur.kind === 'profile' ? [{ kind: 'profile', id: cur.id }] : profiles.players[0] ? [{ kind: 'profile', id: profiles.players[0].id }] : [];
    let hcp = false, guestEdit = -1;
    const entryOf = o => (o.kind === 'guest' ? { kind: 'guest', name: 'Guest', level: o.level, lefty: o.lefty, tees: 'suggested' } : { kind: 'profile', ...profiles.get(o.id) });
    const teeOf = o => { if (!teeSets) return null; if (o.tee) return { id: o.tee, why: 'Picked for this round' }; return teeFor(entryOf(o), teeSets, suggestTee); };
    const draw = () => {
      const picked = new Map(order.map((o, i) => [o.kind === 'profile' ? o.id : null, i]));
      const guests = order.filter(o => o.kind === 'guest').length;
      root.innerHTML = `<div class="pl-wrap">
        <header class="pl-head"><h1>${esc(title)}</h1>${sub ? `<span class="pl-sub">${esc(sub)}</span>` : ''}${back ? `<button type="button" class="pl-back pl-glass" data-act="back">‹ ${esc(back)}</button>` : ''}</header>
        <div class="pl-cols">
          <section class="pl-glass pl-pick" aria-label="Pick players">
            <span class="pl-lbl">Tap in hitting order</span>
            ${profiles.players.map(p => { const i = picked.get(p.id); return `<button type="button" class="pl-row" data-act="tog:${p.id}" aria-pressed="${i !== undefined}">${avatar({ kind: 'profile', ...p })}<span><b>${esc(p.name)}</b><small>${esc(describe({ kind: 'profile', ...p }))}</small></span>${i !== undefined ? `<em class="pl-n">${i + 1}</em>` : ''}</button>`; }).join('')}
            <div class="pl-adds">${order.length < max ? '<button type="button" class="pl-btn" data-act="guest">+ Guest</button>' : ''}<button type="button" class="pl-btn" data-act="new">+ New player</button></div>
          </section>
          <section class="pl-glass pl-round" aria-label="This round">
            <div class="pl-roundHead"><span class="pl-lbl">This round</span>${teeSets ? '<span class="pl-lbl">Tees suggested per player; tap to change</span>' : ''}</div>
            <div class="pl-lines">${order.map((o, i) => { const e = entryOf(o), t = teeOf(o), set = t && teeSets.find(s => s.id === t.id);
              return `<div class="pl-line"><span class="pl-n">${i + 1}</span>${avatar(e)}<b>${esc(o.kind === 'guest' ? (guests > 1 ? `Guest ${order.slice(0, i + 1).filter(x => x.kind === 'guest').length}` : 'Guest') : e.name)}</b>
                ${o.kind === 'guest' ? `<button type="button" class="pl-tee" data-act="gedit:${i}" title="Level and hand">${esc(levelName(o.level))} · ${o.lefty ? 'L' : 'R'}</button>` : ''}
                ${set ? `<button type="button" class="pl-tee" data-act="tee:${i}"><i style="background:${set.color}"></i>${esc(set.name)}</button>${o.kind === 'guest' ? '' : `<small>${esc(t.why)}</small>`}` : o.kind === 'guest' ? '<small>Feeds nobody\'s numbers</small>' : ''}
                <button type="button" class="pl-x" data-act="rm:${i}" aria-label="Take ${esc(e.name)} out">×</button></div>
                ${guestEdit === i ? `<div class="pl-gedit">${guestFields(o)}</div>` : ''}`; }).join('') || '<p class="pl-note">Tap a player to add them.</p>'}</div>
            <div class="pl-foot">
              ${handicap ? `<label class="pl-hcp"><input type="checkbox" data-act="hcp" disabled${hcp ? ' checked' : ''}><span><b>Handicap strokes</b><small>Coming: off, scores compare as shot.</small></span></label>` : '<span></span>'}
              <button type="button" class="pl-btn pl-primary" data-act="go"${order.length ? '' : ' disabled'}>${esc(start)}</button>
            </div>
          </section>
        </div></div>`;
    };
    root.addEventListener('click', ev => {
      const b = ev.target.closest('[data-act]'); if (!b) return;
      const [a, v] = b.dataset.act.split(':');
      if (a === 'back') { root.remove(); resolve(null); return; }
      if (a === 'go') { if (!order.length) return; root.remove(); resolve({ entries: order.map(o => ({ ...o, tee: teeOf(o) ? teeOf(o).id : null })), handicap: hcp }); return; }
      if (a === 'tog') { const i = order.findIndex(o => o.kind === 'profile' && o.id === v); if (i >= 0) order.splice(i, 1); else if (order.length < max) order.push({ kind: 'profile', id: v }); }
      else if (a === 'guest') { if (order.length < max) { order.push({ kind: 'guest', level: 'average', lefty: false }); guestEdit = order.length - 1; } }
      else if (a === 'gedit') guestEdit = guestEdit === +v ? -1 : +v;
      else if (a === 'lv' || a === 'hand') { const o = order[guestEdit]; if (o) { if (a === 'lv') o.level = v; else o.lefty = v === 'L'; } }
      else if (a === 'rm') { order.splice(+v, 1); guestEdit = -1; }
      else if (a === 'tee') { const o = order[+v], t = teeOf(o), k = teeSets.findIndex(s => s.id === t.id); o.tee = teeSets[(k + 1) % teeSets.length].id; }
      else if (a === 'new') { newPlayer({ onDone: p => { if (p && order.length < max) order.push({ kind: 'profile', id: p.id }); draw(); } }); return; }
      draw();
    });
    draw();
    document.body.appendChild(root);
  });
}

/* ---------- the bag picker ---------- */
export function bagPicker(el, { bag = [], onChange = () => {}, carry = null } = {}) {
  ensureStyles();
  let B = cleanBag(bag);
  const draw = () => {
    el.innerHTML = `${GROUPS.map(([g, name]) => `<div class="pl-grp"><span class="pl-lbl">${name}</span><div class="pl-clubs">${CLUBS.filter(c => c.group === g).map(c => `<button type="button" data-club="${esc(c.id)}" aria-pressed="${B.includes(c.id)}"${!B.includes(c.id) && B.length >= BAG_MAX ? ' disabled' : ''} title="${esc(c.name)}">${esc(c.id)}</button>`).join('')}</div></div>`).join('')}
      <div class="pl-count"><b>${B.length}</b><span> of ${BAG_MAX}</span><small>${B.length >= BAG_MAX ? 'Full: untick a club to add another.' : 'Plus the putter.'}</small></div>`;
  };
  el.addEventListener('click', e => {
    const b = e.target.closest('button[data-club]'); if (!b) return;
    const id = b.dataset.club;
    if (B.includes(id)) { if (B.length > 1) B = B.filter(x => x !== id); } else if (B.length < BAG_MAX) B = cleanBag([...B, id]);
    draw(); onChange(B.slice());
  });
  draw();
  return { get bag() { return B.slice(); }, set(b) { B = cleanBag(b); draw(); } };
}

/* ---------- New player ---------- */
// Name, hand, level; then the bag, pre-ticked for the level. onDone(profile) or onDone(null) on Cancel.
export function newPlayer({ onDone = () => {}, host = document.body } = {}) {
  ensureStyles();
  const root = document.createElement('div'); root.className = 'pl-screen pl-new'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'New player');
  const st = { name: '', lefty: false, level: 'average', step: 1, bag: null };
  const draw = () => {
    if (st.step === 1) {
      root.innerHTML = `<section class="pl-glass pl-form">
        <div class="pl-formHead"><h1>New player</h1><span class="pl-sub">Three things to start. Everything can be changed later.</span></div>
        <div class="pl-formRow"><label class="pl-lbl" for="plName">Name</label><input id="plName" maxlength="${NAME_MAX}" autocomplete="off" value="${esc(st.name)}" placeholder="Name">
          <span class="pl-lbl">Plays</span><div class="pl-seg" role="group" aria-label="Hand"><button type="button" data-act="hand:R" aria-pressed="${!st.lefty}">Right-handed</button><button type="button" data-act="hand:L" aria-pressed="${st.lefty}">Left-handed</button></div></div>
        <span class="pl-lbl">How far do you hit it?</span>
        <div class="pl-levels">${LEVELS.map((l, i) => `<button type="button" class="pl-level" data-act="lv:${l.id}" aria-pressed="${st.level === l.id}"><b>${l.name}</b><small>Driver carries about</small><span class="pl-yd">${l.driver} yd</span><i class="pl-bar"><i style="width:${Math.round(l.driver / 285 * 100)}%"></i></i></button>`).join('')}</div>
        <p class="pl-note">This sets starting distances for tees, club suggestions and mini-game targets. After enough real shots, your own numbers take over.</p>
        <div class="pl-actions"><button type="button" class="pl-btn" data-act="cancel">Cancel</button><button type="button" class="pl-btn pl-primary" data-act="next">Create and pick clubs</button></div>
      </section>`;
      const inp = root.querySelector('#plName'); inp.oninput = () => { st.name = inp.value; };
      setTimeout(() => { try { inp.focus({ preventScroll: true }); } catch (e) { /* old browser */ } }, 30);
    } else {
      root.innerHTML = `<section class="pl-glass pl-form">
        <div class="pl-formHead"><h1>${esc(st.profile.name)}'s clubs</h1><span class="pl-sub">Pre-ticked for ${esc(levelName(st.level))}. Tap to add or remove; up to ${BAG_MAX} plus the putter.</span></div>
        <div class="pl-bagBox"></div>
        <div class="pl-actions"><button type="button" class="pl-btn pl-primary" data-act="done">Done</button></div>
      </section>`;
      bagPicker(root.querySelector('.pl-bagBox'), { bag: st.profile.bag, onChange: b => profiles.update(st.profile.id, { bag: b }) });
    }
  };
  root.addEventListener('click', ev => {
    const b = ev.target.closest('[data-act]'); if (!b) return;
    const [a, v] = b.dataset.act.split(':');
    if (a === 'hand') { st.lefty = v === 'L'; pressIn(b); }
    else if (a === 'lv') { st.level = v; pressIn(b); }
    else if (a === 'cancel') { root.remove(); onDone(null); }
    else if (a === 'next') { st.profile = createPlayer({ name: st.name, level: st.level, lefty: st.lefty, bag: LEVEL_BAGS[st.level] }); st.step = 2; draw(); }
    else if (a === 'done') { root.remove(); onDone(profiles.get(st.profile.id)); }
  });
  draw();
  host.appendChild(root);
  return root;
}

// a player's clubs as { id, name, carry, source } in the bag's order (the strips under the ball)
export function bagCarries(entry) {
  return bagOf(entry).map(id => { const c = carryOf(entry, id); return { id, name: (clubById(id) || {}).name || id, carry: Math.round(c.carry), source: c.source }; });
}
