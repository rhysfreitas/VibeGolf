// The range's lie and conditions fly-out (Rhys, 1 December 2026: discreet, steppers and chips, no wheel to turn).
// Closed it's one chip naming the lie and the wind; open it's the lie (slope, ball above or below the feet, the
// carousel's surface), the wind (speed and a 3 × 3 grid of where it blows from), the air and turf, and Reset.
import { DEFAULT, LIMITS, SURFACES, TEMP_CHIPS, ALT_CHIPS, TURFS, WIND_GRID, normalize, chipText, slopeWords } from './conditions.js';

export function createCondUI({ dock, before, get, set, onToggle }) {
  const chip = document.createElement('button');
  chip.className = 'chip wide condChip'; chip.id = 'btnCond'; chip.type = 'button';
  chip.setAttribute('aria-expanded', 'false'); chip.setAttribute('aria-controls', 'cond'); chip.title = 'Lie, wind, air and turf';
  chip.innerHTML = '<span>Lie &amp; wind</span><span class="count" id="condText"></span>';
  dock.insertBefore(chip, before || dock.firstChild);

  const sheet = document.createElement('aside');
  sheet.className = 'sheet right glass cond'; sheet.id = 'cond'; sheet.hidden = true; sheet.setAttribute('aria-label', 'Lie and conditions');
  const chips = (k, list) => `<div class="cchips" data-k="${k}">${list.map(([v, label]) => `<button type="button" data-v="${v}">${label}</button>`).join('')}</div>`;
  const stepper = (k, label) => `<div class="cstep" data-k="${k}"><button type="button" data-d="-1" aria-label="${label} down">−</button><output></output><button type="button" data-d="1" aria-label="${label} up">+</button></div>`;
  sheet.innerHTML = `<h2>Lie &amp; conditions <button class="x" data-close="cond" aria-label="Close">×</button></h2>
    <div class="ccols">
      <div class="ccol">
        <div class="cgrp"><span class="lbl">Lie</span>${stepper('up', 'Slope')}${stepper('side', 'Ball above or below your feet')}${chips('surface', SURFACES)}</div>
        <div class="cgrp"><span class="lbl">Air and turf</span>${chips('temp', TEMP_CHIPS.map(t => [t[2], t[1]]))}${chips('alt', ALT_CHIPS)}${chips('turf', TURFS)}</div>
      </div>
      <div class="ccol">
        <div class="cgrp"><span class="lbl">Wind</span>${stepper('mph', 'Wind speed')}
          <div class="wgrid" aria-label="Where the wind blows from">${WIND_GRID.map(([f, a]) => `<button type="button" data-from="${f}" title="${f == null ? 'Calm' : 'From here'}">${f == null ? 'Calm' : a}</button>`).join('')}</div></div>
        <button type="button" class="ghost" id="condReset">Reset</button>
      </div>
    </div>`;
  document.body.appendChild(sheet);
  const $$ = (sel) => [...sheet.querySelectorAll(sel)];

  function render() {
    const c = get();
    chip.querySelector('#condText').textContent = chipText(c);
    chip.classList.toggle('set', chipText(c) !== chipText(DEFAULT));
    const out = k => sheet.querySelector(`.cstep[data-k="${k}"] output`);
    out('up').textContent = c.up ? slopeWords({ up: c.up, side: 0 }) : 'Flat';
    out('side').textContent = c.side ? `Ball ${c.side > 0 ? 'above' : 'below'} feet ${Math.abs(c.side)}%` : 'Level stance';
    out('mph').textContent = c.mph ? `${c.mph} mph` : 'Calm';
    const press = (k, v) => $$(`.cchips[data-k="${k}"] button`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));
    press('surface', c.surface); press('temp', c.tempF); press('alt', c.altFt); press('turf', c.turf);
    $$('.wgrid button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.from === 'null' ? c.mph === 0 : c.mph > 0 && +b.dataset.from === c.from)));
    for (const k of ['up', 'side', 'mph']) {
      const lim = k === 'mph' ? [0, LIMITS.mph] : [-LIMITS[k], LIMITS[k]], [dn, upb] = sheet.querySelectorAll(`.cstep[data-k="${k}"] button`);
      dn.disabled = c[k] <= lim[0]; upb.disabled = c[k] >= lim[1];
    }
  }
  const change = patch => { set(normalize({ ...get(), ...patch })); render(); };
  $$('.cstep button').forEach(b => b.onclick = () => {
    const k = b.parentElement.dataset.k, c = get(), v = c[k] + (+b.dataset.d) * LIMITS.step[k];
    change({ [k]: v });
  });
  $$('.cchips button').forEach(b => b.onclick = () => {
    const k = b.parentElement.dataset.k, v = b.dataset.v;
    change(k === 'surface' ? { surface: v } : k === 'temp' ? { tempF: +v } : k === 'alt' ? { altFt: +v } : { turf: v });
  });
  $$('.wgrid button').forEach(b => b.onclick = () => {
    if (b.dataset.from === 'null') return change({ mph: 0 });
    const c = get(); change({ from: +b.dataset.from, mph: c.mph || 10 });
  });
  sheet.querySelector('#condReset').onclick = () => change({ ...DEFAULT });
  chip.onclick = () => onToggle('cond');
  render();
  return { chip, sheet, render, setVisible(on) { chip.hidden = !on; if (!on) sheet.hidden = true; } };
}
