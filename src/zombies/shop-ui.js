// The zombies game's ball slots, perks and the buy card (DOM only; the rules are in zombies-logic.js).
//
//   const S = createShopUI({ onSelect, onBuy, onBack });
//   S.renderBalls(run)        // the sleeve box, bottom right: the standard ball and two special sleeves; a tap switches
//   S.renderPerks(run)        // small chips beside the points
//   S.card({ title, color, what, lines, buy, buyLabel, why, back, extra })  /  S.hide()
//
// Rhys's picks (claude/brief-zombies-game.md): the standard ball unlimited plus two special slots, a tap on
// the ball display switches; you arrive at an item facing it and Buy is a separate tap.

import { BALLS, PERKS, ballLabel } from './balls.js';
import { iconSVG } from './ball-icons.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function createShopUI({ onSelect = () => {}, onBuy = () => {}, onBack = () => {}, onEmpty = () => {} } = {}) {
  // Rhys (10 December 2026): the balls out of the view, as a box of sleeves in the bottom-right corner
  const balls = document.createElement('div'); balls.className = 'zg-balls'; balls.setAttribute('aria-label', 'Your balls');
  const perks = document.createElement('div'); perks.className = 'zg-perks';
  const card = document.createElement('div'); card.className = 'zg-shop glass'; card.hidden = true;
  let lastBalls = '', lastPerks = '';

  // Rhys (10 December 2026, with a photo of a sleeve of three): each slot a ball sleeve: a dark box with our own
  // print, a die-cut window showing the balls you have left stacked in it, the ball's name and an icon medallion in
  // its colour. The colour and icon are the ball's everywhere (the range machine, the tracer, the effect).
  // A ball fired pops up out of the sleeve; a new or refilled sleeve slides in.
  const prev = {};
  function renderBalls(run) {
    const items = [{ i: -1, ball: 'standard', up: false, left: Infinity }, ...run.slots.map((S, i) => S ? { i, ...S } : { i, empty: true })];
    const key = JSON.stringify([run.hand, items.map(o => o.empty ? 0 : [o.ball, o.left, o.up])]);
    if (key === lastBalls) return; lastBalls = key;
    const fx = {};
    for (const o of items) { if (o.i < 0) continue; const p = prev[o.i], now = o.empty ? null : [o.ball, o.left, o.up];
      if (now && (!p || p[0] !== now[0] || now[1] > p[1] || p[2] !== now[2])) fx[o.i] = 'fresh'; else if (now && p && now[1] < p[1]) fx[o.i] = 'fired'; else if (!now && p) fx[o.i] = 'fired';
      prev[o.i] = now; }
    balls.innerHTML = items.map(o => {
      if (o.empty) return `<button class="zg-ball empty" data-i="${o.i}" aria-label="Empty slot: buy a sleeve at a ball machine"><span class="br">empty</span><span class="win"></span><span class="nm">Buy at a<br>machine</span></button>`;
      const b = BALLS[o.ball], on = run.hand === o.i, std = o.i < 0;
      const cap = std ? 3 : Math.max(o.left, b.sleeve || 3), shown = Math.min(cap, 4);
      const left = std ? shown : Math.min(o.left, shown);
      const wins = Array.from({ length: shown }, (_, k) => `<i class="${k >= shown - left ? 'on' : ''}"></i>`).join('');
      const name = std ? 'Range' : b.name.replace(' ball', '') + (o.up ? '+' : '');
      return `<button class="zg-ball${on ? ' on' : ''}${std ? ' std' : ''}${o.up ? ' up' : ''}${fx[o.i] ? ' ' + fx[o.i] : ''}" data-i="${o.i}" style="--c:${b.color}" aria-pressed="${on}" aria-label="${esc(std ? 'Standard ball, unlimited' : `${ballLabel(o.ball, o.up)}, ${o.left} left`)}">
        <span class="br">${std ? 'Old Park' : 'Golf Zombies'}</span>
        <span class="win">${wins}</span>
        <span class="nm">${esc(name)}</span>
        <span class="md">${iconSVG(o.ball, b.color)}</span>
        <b>${std ? '∞' : o.left}</b>
        ${fx[o.i] === 'fired' ? '<span class="pop"></span>' : ''}
      </button>`;
    }).join('');
  }
  balls.addEventListener('click', e => {
    const b = e.target.closest('.zg-ball'); if (!b) return;
    if (b.classList.contains('empty')) onEmpty(); else onSelect(+b.dataset.i);
  });
  function renderPerks(run) {
    const key = [...run.perks].join(','); if (key === lastPerks) return; lastPerks = key;
    perks.innerHTML = [...run.perks].map(k => `<span class="zg-perk" style="--c:${PERKS[k].color}" title="${esc(PERKS[k].name)}">${PERKS[k].short}</span>`).join('');
  }

  // the buy card: you arrive at the item facing it; Buy is its own tap
  function show({ title, color = '#ffd257', what = '', lines = [], buy = null, buyLabel = 'Buy', why = '', back = 'Back', alt = null, altLabel = '', buttons = null }) {
    card.innerHTML = `
      <div class="zg-shopHead"><i style="background:${color}"></i><b>${esc(title)}</b></div>
      ${what ? `<p>${esc(what)}</p>` : ''}
      ${lines.map(l => `<p class="sub">${l}</p>`).join('')}
      <div class="zg-shopGo">
        ${buttons ? buttons.map((b, i) => `<button class="zg-btn buy" data-b="${i}" ${b.fn ? '' : 'disabled'}>${b.label}</button>`).join('') : buy ? `<button class="zg-btn buy" data-a="buy">${buyLabel}</button>` : `<button class="zg-btn buy" disabled>${buyLabel}</button>`}
        ${alt ? `<button class="zg-btn ghost" data-a="alt">${altLabel}</button>` : ''}
        <button class="zg-btn ghost" data-a="back">${esc(back)}</button>
      </div>
      ${why ? `<p class="why">${esc(why)}</p>` : ''}`;
    card.hidden = false; document.documentElement.classList.add('zg-shopping');
    card.querySelector('[data-a=buy]') && (card.querySelector('[data-a=buy]').onclick = () => buy && buy());
    card.querySelector('[data-a=alt]') && (card.querySelector('[data-a=alt]').onclick = () => alt && alt());
    card.querySelector('[data-a=back]').onclick = () => onBack();
    if (buttons) card.querySelectorAll('[data-b]').forEach(el => { const b = buttons[+el.dataset.b]; if (b.fn) el.onclick = () => b.fn(); });
  }
  function hide() { card.hidden = true; document.documentElement.classList.remove('zg-shopping'); }
  return { balls, perks, card, renderBalls, renderPerks, show, hide, get open() { return !card.hidden; }, reset() { lastBalls = lastPerks = ''; } };
}
