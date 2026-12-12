// An online course round on the course page (stage 3, part B; Rhys's picks, 12 December 2026, boards O to R on the
// design canvas's "Stage 3B" page). The room's rules are in src/online/room.js and its plumbing in room-link.js; this
// draws the friends on this hole and the column on the left:
//   - each friend's ball on the hole (a small glowing ball in their colour) and on the corner map;
//   - a friend's shot as it's struck: a tracer in their colour growing along the flight they sent, the ball riding it
//     (putts roll along the line); their ball settles where their lie says;
//   - the column under the hole card (board R): the players in turn order (take turns) or seat order (all at once),
//     where each is, who is hitting, who we're waiting for; a reaction beside its sender; the host's Skip and
//     Play on without; the six reactions along the bottom while it isn't your turn (a smiley opens them all at once).
// Global THREE (the course page's).
import { REACTIONS, reactionText, IDLE_MS } from '../online/room.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FT = 0.3048, YD = 0.9144;

export function createCourseRoom({ link, me, scene, mkLine, setLine, pinOf, holeNow, onReact, onSkip, onDrop, onRejoin = () => {} }) {
  const C = link.core;
  const balls = new Map();        // account → mesh
  const anims = [];               // remote flights being drawn
  const lines = [];               // their tracers on this hole (faded as more come)
  let bubbleTimer = 0, rxOpen = false;

  // ---- balls ----
  function ballOf(acc, color) {
    let m = balls.get(acc);
    if (!m) {
      m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(color), toneMapped: false }));
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false }));
      m.add(halo); m.renderOrder = 6; m.visible = false; scene.add(m); balls.set(acc, m);
    }
    return m;
  }
  // put every friend's ball where their last lie on this hole says (unless a flight is drawing it)
  function placeBalls() {
    const h = holeNow();
    for (const p of C.others()) {
      const m = ballOf(p.account, p.color);
      if (anims.some(a => a.acc === p.account)) continue;
      const b = p.ball[h], holed = p.cards[h] != null;
      m.visible = !!b && !holed && C.holeOf(p.account) === h;
      if (b) m.position.set(b[0], b[1] + 0.16, b[2]);
    }
  }
  function clearHole() {
    for (const a of anims.splice(0)) if (a.line) a.line.visible = false;
    for (const l of lines.splice(0)) { scene.remove(l); l.geometry.dispose(); l.material.dispose(); }
    for (const m of balls.values()) m.visible = false;
  }

  // ---- a friend's shot, drawn as it arrives ----
  function shot(e) {
    const d = e.data || {}, p = C.player(e.account);
    if (!p || d.h !== holeNow()) return;
    const m = ballOf(p.account, p.color);
    if (d.putt) {
      anims.push({ acc: p.account, putt: true, from: d.from, end: d.end, made: !!d.made, t: 0, dur: Math.max(0.8, d.dur || 2), yaw: d.yaw });
    } else if (Array.isArray(d.pts) && d.pts.length > 1) {
      const line = mkLine(p.color, 2.4, 0.95); lines.push(line);
      while (lines.length > 6) { const o = lines.shift(); scene.remove(o); o.geometry.dispose(); o.material.dispose(); }
      for (const o of lines) if (o !== line) o.material.opacity = Math.max(0.25, o.material.opacity * 0.55);
      anims.push({ acc: p.account, pts: d.pts, from: d.from, t: 0, dur: Math.max(1, d.dur || 4), line, yaw: d.yaw });
    }
    m.visible = true;
    draw(lastDraw);
  }
  function tick(dt) {
    for (let i = anims.length - 1; i >= 0; i--) {
      const a = anims[i], m = ballOf(a.acc, '#fff');
      a.t += dt;
      const u = Math.min(1, a.t / a.dur);
      if (a.putt) {
        const e = 1 - Math.pow(1 - u, 2.2);
        m.position.set(a.from[0] + (a.end[0] - a.from[0]) * e, (a.from[1] + (a.end[1] - a.from[1]) * e) + 0.16, a.from[2] + (a.end[2] - a.from[2]) * e);
        if (u >= 1 && a.made) m.visible = false;
      } else {
        const k = u * (a.pts.length - 1), j = Math.floor(k), f = k - j, A = a.pts[j], B = a.pts[Math.min(a.pts.length - 1, j + 1)];
        m.position.set(A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f + 0.16, A[2] + (B[2] - A[2]) * f);
        const arr = []; for (let q = 0; q <= j; q++) arr.push(a.pts[q][0], a.pts[q][1] + 0.05, a.pts[q][2]);
        arr.push(m.position.x, m.position.y - 0.11, m.position.z);
        setLine(a.line, arr);
      }
      if (u >= 1) { anims.splice(i, 1); placeBalls(); draw(lastDraw); }
    }
    if (bubbleTimer > 0) { bubbleTimer -= dt; if (bubbleTimer <= 0) draw(lastDraw); }
  }
  // what the camera watches while it's a friend's turn: behind their ball, down their line (their last shot's
  // direction while it flies, else at the hole)
  function watchView() {
    const t = C.turn(); const h = holeNow();
    const fl = anims.find(a => !a.done);
    if (fl) return { acc: fl.acc, from: fl.from, yaw: fl.yaw, flying: true, putt: !!fl.putt };
    if (!t || t === me) return null;
    const p = C.player(t); const b = p && p.ball[h];
    return b ? { acc: t, from: b, yaw: null, flying: false, putt: p.lie[h] === 'green' } : { acc: t, from: null, yaw: null, flying: false };
  }
  const flying = () => anims.length > 0;
  const others = () => C.others().filter(p => balls.get(p.account) && balls.get(p.account).visible).map(p => { const m = balls.get(p.account); return { x: m.position.x, z: m.position.z, color: p.color }; });

  // ---- the column (board R) ----
  const col = document.createElement('section'); col.id = 'roomCol'; col.setAttribute('aria-label', 'Players');
  const rx = document.createElement('div'); rx.id = 'roomRx'; rx.hidden = true; rx.setAttribute('role', 'group'); rx.setAttribute('aria-label', 'Reactions');
  rx.innerHTML = REACTIONS.map(r => `<button type="button" data-r="${r.id}">${esc(r.text)}</button>`).join('');
  document.body.append(col, rx);
  rx.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b) return; onReact(b.dataset.r); b.classList.add('sent'); setTimeout(() => b.classList.remove('sent'), 600); if (C.room && C.room.play === 'together') { rxOpen = false; draw(lastDraw); } });
  col.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a, acc = b.dataset.acc;
    if (a === 'rx') { rxOpen = !rxOpen; draw(lastDraw); } else if (a === 'skip') onSkip(acc); else if (a === 'drop') onDrop(acc); else if (a === 'rejoin') onRejoin();
  });
  let lastDraw = {};
  function where(p, h, now) {
    const holed = p.cards[h] != null, cur = C.holeOf(p.account);
    if (p.status === 'dropped' || p.status === 'left') return p.status === 'left' ? 'Left the room' : 'Playing on without them';
    if (cur > h) return `Holed &middot; ${p.cards[h]}`;
    if (holed) return `Holed &middot; ${p.cards[h]}`;
    if (cur < h) return `Finishing hole ${cur + 1}`;
    const s = p.strokes[h] || 0, d = p.dist[h], lie = p.lie[h];
    if (!s) return d != null ? `On the tee &middot; ${Math.round(d / YD)} yd` : 'On the tee';
    if (lie === 'green' || (d != null && d < 18 && lie === 'fringe')) return `On the green &middot; ${Math.round((d || 0) / FT)} ft`;
    return d != null ? `${s} played &middot; ${Math.round(d / YD)} yd` : `${s} played`;
  }
  // { phase, myTurn, top (px), waitingFor: [accounts] }
  function draw(o = {}) {
    lastDraw = o;
    const R = C.room; if (!R) { col.hidden = true; rx.hidden = true; return; }
    const h = holeNow(), now = Date.now(), turn = C.turn(), idle = C.isHost ? C.idle(now) : null, together = R.play === 'together';
    const seen = link.online && link.online.size > 0;
    let list = C.active().concat([...C.S.players.values()].filter(p => p.status === 'dropped'));
    const fly = anims.length ? anims[anims.length - 1].acc : null, upAcc = fly || turn;   // the ball in the air is the one hitting
    if (!together && upAcc) list = list.slice().sort((a, b) => (a.account === upAcc ? -1 : b.account === upAcc ? 1 : 0));
    const recent = C.recentReacts(now);
    const waiting = new Set(o.waitingFor || []);
    const rows = list.map(p => {
      const up = !together && p.account === upAcc, mine = p.account === me;
      const off = seen && !mine && p.status === 'joined' && !link.online.has(p.account);
      const sub = up ? (mine ? 'You&rsquo;re up' : 'Hitting') + (where(p, h, now).includes('&middot;') ? ' &middot; ' + where(p, h, now).split('&middot; ').pop() : '') : where(p, h, now);
      const host = C.isHost && !mine && p.status === 'joined' && (idle === p.account || (waiting.has(p.account) && o.waitLong));
      const r = recent.filter(x => x.account === p.account).pop();
      return `<div class="rc-row${up ? ' up' : ''}${off ? ' off' : ''}${p.status !== 'joined' ? ' gone' : ''}" style="--pc:${p.color}">
        <span class="rc-av" style="background:${p.color}">${esc((p.name || '?').slice(0, 1).toUpperCase())}</span>
        <span class="rc-who"><b>${mine ? 'You' : esc(p.name || 'Friend')}</b><small>${off ? 'Offline &middot; ' : ''}${waiting.has(p.account) ? 'Waiting for them &middot; ' : ''}${sub}</small></span>
        ${host ? `<span class="rc-host">${idle === p.account ? `<button type="button" data-a="skip" data-acc="${esc(p.account)}">Skip</button>` : ''}<button type="button" data-a="drop" data-acc="${esc(p.account)}">Play on without</button></span>` : ''}
        ${r ? `<span class="rc-bub">${esc(reactionText(r.r))}</span>` : ''}</div>`;
    }).join('');
    const me0 = C.mine;
    const back = me0 && me0.status === 'dropped' ? '<button type="button" class="rc-back" data-a="rejoin">Rejoin at the next tee</button>' : '';
    col.innerHTML = rows + back + (together ? `<button type="button" class="rc-rxbtn" data-a="rx" aria-pressed="${rxOpen}" title="Reactions">&#9786;</button>` : '');
    col.hidden = false;
    if (o.top != null) col.style.top = `${Math.round(o.top)}px`;
    col.classList.toggle('compact', !!o.compact);
    rx.hidden = !(together ? rxOpen : (o.phase === 'watch' && !o.myTurn));
    if (recent.length) bubbleTimer = 1;
  }
  function hide() { col.hidden = true; rx.hidden = true; }

  return { shot, tick, placeBalls, clearHole, watchView, flying, others, draw, hide, get col() { return col; } };
}

// the column's and reaction row's styles (the course page's look: glass, Saira, the hole card's left edge)
export const COURSE_ROOM_CSS = `
#roomCol{position:fixed;z-index:6;left:max(12px,env(safe-area-inset-left,0px));top:calc(env(safe-area-inset-top,0px) + 76px);width:200px;display:flex;flex-direction:column;gap:4px;pointer-events:auto}
#roomCol[hidden],#roomRx[hidden]{display:none}
.rc-row{position:relative;display:flex;align-items:center;gap:7px;padding:3px 8px 3px 4px;border-radius:9px;background:rgba(14,26,32,.82);border:1.5px solid rgba(214,228,232,.14);color:#f2efe6}
.rc-row.up{border-color:var(--pc);background:rgba(14,26,32,.9);box-shadow:0 0 0 1px var(--pc) inset}
.rc-row.off{opacity:.62}.rc-row.gone{opacity:.45}
.rc-av{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;flex:none;color:#101c22;font:700 12px/1 "Saira Semi Condensed",sans-serif}
.rc-who{min-width:0;flex:1;display:flex;flex-direction:column}
.rc-who b{font:600 13px/1.1 "Saira Semi Condensed",sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rc-who small{font:500 11px/1.15 "Saira Semi Condensed",sans-serif;color:#a9bcc2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rc-row.up small{color:#f2efe6}
#roomCol.compact .rc-row{padding:2px 8px 2px 3px}#roomCol.compact .rc-av{width:20px;height:20px;font-size:11px}
#roomCol.compact .rc-who{flex-direction:row;gap:6px;align-items:baseline}#roomCol.compact .rc-who b{font-size:12px}
.rc-bub{position:absolute;left:calc(100% + 8px);top:50%;transform:translateY(-50%);background:#f2efe6;color:#101c22;font:600 13px/1 "Saira Semi Condensed",sans-serif;padding:6px 10px;border-radius:10px;white-space:nowrap;box-shadow:0 2px 10px rgba(0,0,0,.35);animation:rcpop .25s ease-out}
.rc-bub:before{content:"";position:absolute;left:-6px;top:50%;transform:translateY(-50%);border:6px solid transparent;border-left:0;border-right-color:#f2efe6}
@keyframes rcpop{from{transform:translateY(-50%) scale(.6);opacity:0}to{transform:translateY(-50%) scale(1);opacity:1}}
.rc-host{display:flex;gap:4px;flex:none}
.rc-host button,.rc-back,.rc-rxbtn{appearance:none;cursor:pointer;border:1px solid rgba(214,228,232,.3);background:rgba(255,255,255,.06);color:#f2efe6;border-radius:7px;padding:4px 6px;font:600 10.5px/1 "Saira Semi Condensed",sans-serif;letter-spacing:.04em;text-transform:uppercase;white-space:nowrap}
.rc-back{padding:7px 9px;font-size:11.5px;background:#f5c542;color:#2a2206;border-color:#f5c542}
.rc-rxbtn{align-self:flex-start;font-size:16px;padding:3px 9px;text-transform:none}
.rc-rxbtn[aria-pressed="true"]{background:#f2efe6;color:#101c22}
#roomRx{position:fixed;z-index:7;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 12px);display:flex;gap:5px;flex-wrap:nowrap;max-width:calc(100vw - 24px);overflow-x:auto;scrollbar-width:none}
#roomRx button{appearance:none;cursor:pointer;font:600 13px/1 "Saira Semi Condensed",sans-serif;letter-spacing:.02em;padding:7px 11px;border-radius:999px;background:rgba(14,26,32,.88);border:1px solid rgba(214,228,232,.28);color:#f2efe6;white-space:nowrap;flex:none}
#roomRx button.sent{background:#f5c542;color:#2a2206;border-color:#f5c542}
@media (max-width:700px){#roomCol{width:176px}#roomRx button{padding:6px 9px;font-size:12px}}
`;
export { IDLE_MS };
