// Voice commands, pure: the words the recognizer listens for and what they mean. No DOM, no audio.
//
// Rhys (10 December 2026, after his first game of Golf Zombies): buying meant putting the club down and tapping the
// map; he asked whether he could get around by talking to the game. His pick: a call word, then the command
// ("Caddie, fire ball"), nothing to touch. The phone's own speech recognition can't be used (Apple keeps it to Safari,
// so Bluefy has none; Electron's needs Google's servers), so src/voice/listen.js runs a small recognizer on the device
// held to the phrases here (a short list can't be misheard as something random).
//
// `parse(text)` reads one heard utterance into a command; `createWake()` waits for the call word, in the same
// utterance or the one after it (within `secs`).

export const WAKE = 'caddie';

// how each thing can be said (lower case, as the recognizer spells it), grouped by what it means
const WINDOWS = {
  N: ['north window', 'north', 'the midway', 'midway'],
  E: ['east window', 'east', 'the carousel', 'carousel'],
  S: ['south window', 'south', 'the ferris wheel', 'ferris wheel'],
  W: ['west window', 'west', 'the coaster', 'coaster'],
  UN: ['loft north', 'upstairs north', 'north loft'],
  US: ['loft south', 'upstairs south', 'south loft'],
};
const BALL_WORDS = {
  cluster: ['cluster', 'cluster ball', 'clusters'],
  skipper: ['skipper', 'skipper ball', 'skippers'],
  fire: ['fire', 'fire ball', 'fire balls'],
  freeze: ['freeze', 'freeze ball', 'freezes'],
  mine: ['mine', 'mine ball', 'mines'],
};
const ITEMS = {
  'p-quick': ['quick feet'],
  'p-thick': ['thick boards'],
  'p-sleeves': ['full sleeves'],
  'p-wind': ['second wind'],
  box: ['mystery box', 'the box', 'box', 'claw machine', 'the claw', 'claw'],
  striker: ['high striker', 'upgrade', 'the striker'],
  controls: ['ride controls', 'controls'],
  'door:A': ['the wing', 'wing door', 'open the wing', 'door'],
  'door:loft': ['the loft', 'stairs', 'open the loft', 'the stairs'],
};
const ACTS = {
  repair: ['repair', 'fix', 'fix it', 'repair it', 'boards'],
  rearm: ['re arm', 'rearm', 'arm it', 're arm it', 'reset'],
  take: ['take it', 'take', 'yes', 'keep it'],
  leave: ['leave it', 'leave', 'no', 'cancel', 'back', 'go back'],
  buy: ['buy', 'buy it', 'get it'],
  standard: ['standard', 'standard ball', 'normal ball'],
  slot1: ['slot one', 'first ball'],
  slot2: ['slot two', 'second ball'],
  next: ['next round', 'start', 'start the round', 'ready'],
};
const VERBS = ['buy', 'get', 'go to', 'walk to', 'use', 'switch to', 'to the', 'to'];

const norm = t => String(t || '').toLowerCase().replace(/[^a-z' ]+/g, ' ').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();

// every phrase the recognizer should know: each on its own and after the call word, plus the call word alone
export function phrases() {
  const base = new Set();
  const add = list => list.forEach(p => base.add(p));
  Object.values(WINDOWS).forEach(add); Object.values(ITEMS).forEach(add); Object.values(ACTS).forEach(add);
  Object.values(BALL_WORDS).forEach(add);
  for (const v of ['buy', 'use', 'go to', 'switch to']) {
    for (const l of Object.values(BALL_WORDS)) l.forEach(p => base.add(`${v} ${p}`));
    if (v === 'buy') for (const l of Object.values(ITEMS)) l.forEach(p => base.add(`${v} ${p}`));
    if (v === 'go to') { for (const l of Object.values(WINDOWS)) l.forEach(p => base.add(`${v} ${p}`)); for (const l of Object.values(ITEMS)) l.forEach(p => base.add(`${v} ${p}`)); }
  }
  const out = [WAKE];
  for (const p of base) { out.push(p, `${WAKE} ${p}`); }
  return out;
}
// the words alone (for a recognizer that takes a word list)
export function words() {
  const w = new Set(); for (const p of phrases()) for (const x of p.split(' ')) w.add(x);
  return [...w].sort();
}

const longestFirst = map => Object.entries(map).flatMap(([k, l]) => l.map(p => [p, k])).sort((a, b) => b[0].length - a[0].length);
const WIN_L = longestFirst(WINDOWS), BALL_L = longestFirst(BALL_WORDS), ITEM_L = longestFirst(ITEMS), ACT_L = longestFirst(ACTS);
const match = (text, list) => { for (const [p, k] of list) if (text === p) return k; return null; };

// one command (without the call word) → { act, ... } or null:
//   { act: 'window', win }            walk to a window
//   { act: 'ball', ball, buy }        a machine ball: switch to it if you carry it, else go and buy it (buy: said "buy")
//   { act: 'item', item, buy }        go to a perk, the box, the striker, the ride controls or a door (item 'door:A' / 'door:loft')
//   { act: 'repair' | 'rearm' | 'take' | 'leave' | 'buy' | 'standard' | 'slot1' | 'slot2' | 'next' }
export function parse(text) {
  let t = norm(text); if (!t || t === '[unk]') return null;
  const whole = match(t, ACT_L); if (whole) return { act: whole }; // "buy it", "take it", "go back" as said
  let buy = false, go = false;
  for (const v of VERBS) if (t.startsWith(v + ' ')) { if (v === 'buy' || v === 'get') buy = true; if (v.startsWith('go') || v.startsWith('walk') || v.startsWith('to')) go = true; t = t.slice(v.length + 1); break; }
  if (!t) return buy ? { act: 'buy' } : null;
  const a = match(t, ACT_L); if (a && !go) return { act: a };
  const w = match(t, WIN_L); if (w) return { act: 'window', win: w };
  const b = match(t, BALL_L); if (b) return { act: 'ball', ball: b, buy };
  const i = match(t, ITEM_L); if (i) return { act: 'item', item: i, buy };
  return null;
}

// the call word: feed each final utterance; returns a command when one follows "caddie" (in the same utterance, or the
// next one within `secs`), else null. `armed` says it heard "caddie" and is waiting (the page shows it).
export function createWake({ secs = 5, now = () => Date.now() / 1000 } = {}) {
  let until = 0;
  return {
    get armed() { return now() < until; },
    feed(text) {
      const t = norm(text); if (!t || t === '[unk]') return null;
      const ws = t.split(' '), i = ws.lastIndexOf(WAKE);
      let rest;
      if (i >= 0) rest = ws.slice(i + 1).join(' ');
      else if (now() < until) rest = t;
      else return null;
      if (!rest) { until = now() + secs; return null; }
      until = 0;
      const c = parse(rest);
      return c ? { ...c, heard: rest } : { act: 'unknown', heard: rest };
    },
    cancel() { until = 0; },
  };
}
