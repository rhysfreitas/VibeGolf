// Menu backgrounds (Rhys, 2 December 2026: not the Aerie behind every menu, but something that stands for each one).
// Every menu page calls menuBackground(name) once. The pictures are renders from the game in assets/bg/
// (made by tools/review/menubg.py). A page with one picture shows it; a page with several crossfades through
// them on a timer, in a shuffled order that starts somewhere new each visit and never shows the same one twice
// running. Two fixed layers sit behind the page (z-index -1, under each page's darkening body::before), so it
// works on iOS too, where a fixed body background doesn't.
//   home, online   everything: the Practice Ground's shots, every course, every mini game
//   practice       the campus at dusk: three from the air, the range, the drills green, the putting course,
//                  the short game and the Swing Lab          my-game  the tee line and the big screen
//   courses        every course's vista                      games    every mini game, wide
// No DOM is touched at import, so node tests can read the sets and the order.

export const COURSES = ['aerie', 'redmesa', 'hollowmere', 'reclaim', 'rimeholm', 'emberfell', 'lostvalley', 'halcyon',
  'buriedkingdom', 'wreckersreach', 'eldergrove', 'cloudrest', 'emeraldbay', 'canyon', 'karst', 'fallenking', 'sunken'];
export const PRACTICE = ['practice', 'practice-air-west', 'practice-air-east', 'practice-range', 'practice-drills',
  'practice-putting-course', 'practice-short-game', 'practice-swing-lab'];
export const GAMES = ['zombies', 'shape-it', 'island-hopper', 'horse', 'shooting-gallery', 'trouble-shooters', 'cannon-duel', 'carnival-derby', 'spot-claim', 'on-a-roll', 'tumble-tower', 'wedge-ladder', 'golf-bowling'];
const bg = n => `assets/bg/${n}.jpg`;
const ALL = [...PRACTICE.map(bg), ...COURSES.map(c => bg('course-' + c)), ...GAMES.map(g => bg('game-' + g))];
export const SETS = {
  home: ALL, online: ALL,
  practice: PRACTICE.map(bg), 'my-game': [bg('my-game')],
  courses: COURSES.map(c => bg('course-' + c)), games: GAMES.map(g => bg('game-' + g)),
};
export const HOLD = 9000, FADE = 2200, FIRST = 700; // ms a picture stays, ms a crossfade takes, ms the first one fades in

// a shuffled pass through 0..n-1 that doesn't start with `last` (so no picture shows twice running across passes)
export function shuffled(n, last = -1, rng = Math.random) {
  const a = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  if (n > 1 && a[0] === last) [a[0], a[n - 1]] = [a[n - 1], a[0]];
  return a;
}
// endless order: the next index each call
export function order(n, rng = Math.random) {
  let pass = [], last = -1;
  return () => { if (!pass.length) pass = shuffled(n, last, rng); last = pass.shift(); return last; };
}

export function menuBackground(name, { hold = HOLD, fade = FADE } = {}) {
  const list = SETS[name] || SETS.home;
  const still = list.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const layers = [0, 1].map(() => {
    const d = document.createElement('div');
    d.setAttribute('aria-hidden', 'true');
    d.style.cssText = 'position:fixed;inset:0;z-index:-1;pointer-events:none;background:center/cover no-repeat;opacity:0;will-change:opacity';
    document.body.prepend(d);
    return d;
  });
  const next = order(list.length);
  let front = 0, timer = 0, first = true, busy = false;
  const load = url => new Promise(res => { const im = new Image(); im.onload = im.onerror = () => res(url); im.src = url; });
  async function show() {
    busy = true; timer = 0;
    const url = list[next()];
    await load(url);
    const back = layers[1 - front], cur = layers[front];
    back.style.backgroundImage = `url("${url}")`;
    back.style.transition = `opacity ${first ? FIRST : fade}ms ease`;
    back.style.zIndex = -1; cur.style.zIndex = -2;   // the new one on top, fading in over the old
    requestAnimationFrame(() => { back.style.opacity = 1; });
    setTimeout(() => { cur.style.opacity = 0; }, first ? 0 : fade);
    front = 1 - front; first = false; busy = false;
    if (!still && !document.hidden) timer = setTimeout(show, hold + fade);
  }
  document.addEventListener('visibilitychange', () => {
    clearTimeout(timer); timer = 0;
    if (!still && !busy && !document.hidden) timer = setTimeout(show, hold); // paused while hidden
  });
  show();
}
