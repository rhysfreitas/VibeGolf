// An online mini game's room column and reactions (stage 3, part B), in the course round's look (board R on the
// design canvas's "Stage 3B" page; the styles are src/online/room-css.js): under the game's card on the left, each
// player in seat order in their colour, the one up outlined, the game's own line for each (letters, the score),
// Offline from room presence, a reaction beside its sender, the host's Skip and Play on without for a friend who has
// been up for two minutes, and Rejoin for this device's own player after the host played on without them. The
// reactions sit along the bottom while a friend hits. The turn order itself is the game's (kit.js, game-room.js).
import { REACTIONS, reactionText, IDLE_MS } from '../online/room.js';
import { ROOM_CSS } from '../online/room-css.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const GAME_REACTIONS = REACTIONS.filter(r => r.id !== 'putt');   // no putting in these games

export function createGameRoomUI({ link, me, players, current, phase, turnAt, isGone, status, onReact, onSkip, onDrop, onRejoin, top }) {
  if (!document.getElementById('roomCss')) {
    const st = document.createElement('style'); st.id = 'roomCss';
    st.textContent = ROOM_CSS + '#roomCol{z-index:7}#roomCol .rc-who small b{color:#f2efe6;font-weight:600}';
    document.head.appendChild(st);
  }
  const col = document.createElement('section'); col.id = 'roomCol'; col.setAttribute('aria-label', 'Players'); col.hidden = true;
  const rx = document.createElement('div'); rx.id = 'roomRx'; rx.hidden = true; rx.setAttribute('role', 'group'); rx.setAttribute('aria-label', 'Reactions');
  rx.innerHTML = GAME_REACTIONS.map(r => `<button type="button" data-r="${r.id}">${esc(r.text)}</button>`).join('');
  document.body.append(col, rx);
  rx.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b) return; onReact(b.dataset.r); b.classList.add('sent'); setTimeout(() => b.classList.remove('sent'), 600); });
  col.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a, acc = b.dataset.acc;
    b.disabled = true;
    if (a === 'skip') onSkip(acc); else if (a === 'drop') onDrop(acc); else if (a === 'rejoin') onRejoin();
  });

  function draw() {
    const C = link.core, R = C.room, ps = players();
    if (!R || !ps.length) { col.hidden = true; rx.hidden = true; return; }
    const ph = phase(), over = ph === 'over', now = Date.now(), cur = current();
    const seen = link.online && link.online.size > 0;
    const recent = C.recentReacts(now);
    const idle = ph === 'remote' && now - turnAt() >= IDLE_MS;
    const rows = ps.map((p, i) => {
      const mine = p.account === me, rp = C.player(p.account), color = p.color || (rp && rp.color) || '#f5c542';
      const gone = isGone(p.account), up = !over && i === cur && !gone;
      const off = seen && !mine && !gone && !link.online.has(p.account);
      const line = gone ? (rp && rp.status === 'left' ? 'Left the room' : 'Playing on without them') : (up ? (mine ? 'You&rsquo;re up &middot; ' : 'Hitting &middot; ') : '') + status(p);
      const host = C.isHost && !mine && !over && i === cur && !gone && idle;
      const r = recent.filter(x => x.account === p.account).pop();
      return `<div class="rc-row${up ? ' up' : ''}${off ? ' off' : ''}${gone ? ' gone' : ''}" style="--pc:${color}">
        <span class="rc-av" style="background:${color}">${esc((p.name || '?').slice(0, 1).toUpperCase())}</span>
        <span class="rc-who"><b>${mine ? 'You' : esc(p.name || 'Friend')}</b><small>${off ? 'Offline &middot; ' : ''}${line}</small></span>
        ${host ? `<span class="rc-host"><button type="button" data-a="skip" data-acc="${esc(p.account)}">Skip</button><button type="button" data-a="drop" data-acc="${esc(p.account)}">Play on without</button></span>` : ''}
        ${r ? `<span class="rc-bub">${esc(reactionText(r.r))}</span>` : ''}</div>`;
    }).join('');
    const meGone = !over && isGone(me) && C.mine && C.mine.status === 'dropped';
    col.innerHTML = rows + (meGone ? '<button type="button" class="rc-back" data-a="rejoin">Rejoin the game</button>' : '');
    col.style.top = `${Math.round(top())}px`;
    col.hidden = false;
    // short screens: one line a player when the column would run into the prompt (Bowling's is tall)
    col.classList.remove('compact');
    const play = document.querySelector('.mg-play');
    if (play && play.offsetHeight && getComputedStyle(play).visibility !== 'hidden' && col.getBoundingClientRect().bottom > play.getBoundingClientRect().top - 4) col.classList.add('compact');
    // the reactions while it's a friend's turn, their ball in the air too (not ours to send while we sit out)
    rx.hidden = !(!over && ph !== 'setup' && ps[cur] && ps[cur].account !== me && !isGone(me));
  }
  const tick = setInterval(() => { if (!col.hidden) draw(); }, 1000);   // idle buttons, offline, reactions fading
  return { draw, hide() { col.hidden = true; rx.hidden = true; }, stop() { clearInterval(tick); col.remove(); rx.remove(); }, get col() { return col; } };
}
