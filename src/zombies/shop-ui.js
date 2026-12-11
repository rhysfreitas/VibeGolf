// The zombies game's ball slots, perks and the buy card (DOM only; the rules are in zombies-logic.js).
//
//   const S = createShopUI({ onSelect, onBuy, onBack });
//   S.renderBalls(run)        // under the points: the standard ball and two special slots; a tap switches
//   S.renderPerks(run)        // small chips beside the points
//   S.card({ title, color, what, lines, buy, buyLabel, why, back, extra })  /  S.hide()
//
// Rhys's picks (claude/brief-zombies-game.md): the standard ball unlimited plus two special slots, a tap on
// the ball display switches; you arrive at an item facing it and Buy is a separate tap.

import { BALLS, PERKS, ballLabel } from './balls.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function createShopUI({ onSelect = () => {}, onBuy = () => {}, onBack = () => {}, onEmpty = () => {} } = {}) {
  const balls = document.createElement('div'); balls.className = 'zg-balls';
  const perks = document.createElement('div'); perks.className = 'zg-perks';
  const card = document.createElement('div'); card.className = 'zg-shop glass'; card.hidden = true;
  let lastBalls = '', lastPerks = '';

  function renderBalls(run) {
    const items = [{ i: -1, ball: 'standard', up: false, left: Infinity }, ...run.slots.map((S, i) => S ? { i, ...S } : { i, empty: true })];
    const key = JSON.stringify([run.hand, items.map(o => o.empty ? 0 : [o.ball, o.left, o.up])]);
    if (key === lastBalls) return; lastBalls = key;
    balls.innerHTML = items.map(o => {
      if (o.empty) return `<button class="zg-ball empty" data-i="${o.i}" aria-label="Empty slot"><i></i><span>empty</span></button>`;
      const b = BALLS[o.ball], on = run.hand === o.i;
      return `<button class="zg-ball${on ? ' on' : ''}" data-i="${o.i}" style="--c:${b.color}" aria-pressed="${on}"><i></i><span>${esc(o.i < 0 ? 'Standard' : ballLabel(o.ball, o.up))}</span>${o.i < 0 ? '<b>∞</b>' : `<b>${o.left}</b>`}</button>`;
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
    card.hidden = false;
    card.querySelector('[data-a=buy]') && (card.querySelector('[data-a=buy]').onclick = () => buy && buy());
    card.querySelector('[data-a=alt]') && (card.querySelector('[data-a=alt]').onclick = () => alt && alt());
    card.querySelector('[data-a=back]').onclick = () => onBack();
    if (buttons) card.querySelectorAll('[data-b]').forEach(el => { const b = buttons[+el.dataset.b]; if (b.fn) el.onclick = () => b.fn(); });
  }
  function hide() { card.hidden = true; }
  return { balls, perks, card, renderBalls, renderPerks, show, hide, get open() { return !card.hidden; }, reset() { lastBalls = lastPerks = ''; } };
}
