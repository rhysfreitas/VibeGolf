// An invite to play together (stage 3, part B, board N): a card at the top of whatever page the friend is on, with
// Join and Not now. Join answers the invite and opens the room on the Online tile (a course round in progress is
// already saved after every stroke, so it can be picked up later). Started by recorder.js on every page of a
// signed-in device, never under the review tools.
import { account } from '../account.js';
import { rooms, onInvite } from './rooms-net.js';
import { courseById } from './catalog.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const seen = new Set();
let card = null;

function what(inv) {
  const c = inv.mode === 'course' ? courseById(inv.target) : null;
  const kind = inv.mode === 'course' ? `${c ? c.name : 'A course'} &middot; course round${inv.play === 'together' ? ', all at once' : ', taking turns'}`
    : inv.mode === 'horse' ? 'Golf HORSE' : 'Golf Bowling';
  const others = (inv.with || []).filter(n => n && n !== inv.from);
  return kind + (others.length ? ` &middot; with ${others.map(esc).join(', ')}` : '');
}
function css() {
  if (document.getElementById('vg-invite-css')) return;
  const st = document.createElement('style'); st.id = 'vg-invite-css';
  st.textContent = `.vg-invite{position:fixed;z-index:90;left:50%;top:calc(env(safe-area-inset-top,0px) + 54px);transform:translateX(-50%);width:min(420px,calc(100vw - 24px));display:flex;gap:10px;align-items:center;padding:10px 12px;border-radius:12px;background:rgba(14,26,32,.95);border:1px solid rgba(124,196,255,.55);box-shadow:0 6px 24px rgba(0,0,0,.45);color:#f2efe6;font-family:"Hanken Grotesk",system-ui,sans-serif}
.vg-invite .av{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;flex:none;background:#7cc4ff;color:#101c22;font:700 17px/1 "Saira Semi Condensed",sans-serif}
.vg-invite .tx{flex:1;min-width:0}.vg-invite b{display:block;font:600 16px/1.15 "Saira Semi Condensed",sans-serif}
.vg-invite small{display:block;font-size:12.5px;line-height:1.3;color:#c9d6da}.vg-invite small.d{color:#a9bcc2;margin-top:2px}
.vg-invite .bt{display:flex;flex-direction:column;gap:5px;flex:none}
.vg-invite button{appearance:none;cursor:pointer;font:600 12.5px/1 "Saira Semi Condensed",sans-serif;letter-spacing:.08em;text-transform:uppercase;border-radius:9px;padding:8px 14px;border:1px solid rgba(214,228,232,.25);background:rgba(255,255,255,.04);color:#f2efe6}
.vg-invite button.j{background:#f5c542;border-color:#f5c542;color:#2a2206;font-weight:700;min-height:34px}`;
  document.head.appendChild(st);
}
export function showInvite(inv) {
  if (!inv || !inv.room || seen.has(inv.room)) return;
  seen.add(inv.room);
  css();
  if (card) card.remove();
  card = document.createElement('div'); card.className = 'vg-invite'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'Invite to play');
  const from = inv.from || 'A friend';
  const onCourse = /course\.html$/.test(location.pathname);
  card.innerHTML = `<span class="av">${esc(from.slice(0, 1).toUpperCase())}</span><span class="tx"><b>${esc(from)} asks you to play</b><small>${what(inv)}</small>${onCourse ? '<small class="d">Your round here is saved; you can come back to it.</small>' : ''}</span>
    <span class="bt"><button type="button" class="j">Join</button><button type="button" class="n">Not now</button></span>`;
  card.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    b.disabled = true;
    const join = b.classList.contains('j');
    const r = await rooms.answer(inv.room, join);
    card.remove(); card = null;
    if (join && r.ok && r.data && r.data.room) { if (/online\.html$/.test(location.pathname)) location.reload(); else location.href = 'online.html'; }
    else if (join) alertLine(r.ok && r.data && r.data.status === 'started' ? 'That round has already started.' : 'Couldn\'t join just now.');
  });
  document.body.appendChild(card);
}
function alertLine(t) {
  css(); const el = document.createElement('div'); el.className = 'vg-invite'; el.innerHTML = `<span class="tx"><small>${esc(t)}</small></span>`;
  document.body.appendChild(el); setTimeout(() => el.remove(), 3500);
}
export async function startInvites() {
  if (!account.signedIn || typeof document === 'undefined') return;
  onInvite(inv => showInvite({ ...inv, with: [] }));
  if (new URLSearchParams(location.search).get('room')) return;     // playing in a room: only invites that arrive now
  const r = await rooms.mine();
  if (r.ok && r.data && Array.isArray(r.data.invites) && r.data.invites[0]) showInvite(r.data.invites[0]);
}
