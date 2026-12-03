// Menu backgrounds: every picture a set names exists, home holds them all, the order never repeats a picture
// twice running, and every menu page calls menuBackground with its set and no longer uses the old single picture.
// And they keep up with the game (Rhys, 3 December 2026): every course, mini game and Practice Ground station has a
// picture, and no picture is older than the files that draw it (tools/review/menubg-deps.mjs); if this fails, run
//   node tools/review/menubg.mjs --write
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import { SETS, COURSES, GAMES, PRACTICE, shuffled, order } from '../src/menu-bg.js';
import { gameCourses, menuGames, stations, pick, PRACTICE_SHOTS, stale } from '../tools/review/menubg-deps.mjs';

const REPO = new URL('..', import.meta.url).pathname;

test('every picture exists and home holds everything', () => {
  for (const [name, list] of Object.entries(SETS)) {
    assert.ok(list.length, name);
    for (const f of list) assert.ok(fs.existsSync(REPO + f), `${name}: ${f}`);
  }
  assert.equal(SETS.courses.length, COURSES.length);
  assert.equal(SETS.games.length, GAMES.length);
  assert.equal(SETS.practice.length, PRACTICE.length);
  assert.ok(PRACTICE.length > 1); // Rhys: the Practice Ground cycles through several shots of the campus
  for (const f of [...SETS.practice, ...SETS.courses, ...SETS.games]) assert.ok(SETS.home.includes(f), f);
});

test('every playable course, mini game and Practice Ground station has a picture', () => {
  // a new course: add it to COURSES in src/menu-bg.js (and give it a tile pick in thumbs.mjs), then run menubg.mjs --write
  assert.deepEqual(Object.keys(gameCourses()).sort(), [...COURSES].sort());
  for (const c of COURSES) assert.ok(pick(c), `${c}: no tile pick in tools/review/thumbs.mjs PICKS`);
  // a new mini game: a tile on games.html, its id in GAMES
  assert.deepEqual(menuGames().sort(), [...GAMES].sort());
  // a new Practice Ground area: a pose in range.mjs and a shot in PRACTICE_SHOTS (menubg-deps.mjs) and PRACTICE
  assert.deepEqual(Object.keys(PRACTICE_SHOTS).sort(), [...PRACTICE].sort());
  const shown = new Set(Object.values(PRACTICE_SHOTS).map(s => s[1]));
  for (const s of stations()) assert.ok(shown.has(s), `the Practice Ground's ${s} station has no background shot`);
});

test('no background is older than what it shows', async () => {
  const old = await stale();
  assert.deepEqual(old, [], `out of date or missing: ${old.join(', ')}. Run: node tools/review/menubg.mjs --write`);
});

test('the order covers every picture each pass and never shows one twice running', () => {
  let s = 7; const rng = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const n of [2, 3, 7, 21]) {
    const next = order(n, rng); let last = -1;
    for (let pass = 0; pass < 40; pass++) {
      const seen = new Set();
      for (let i = 0; i < n; i++) { const k = next(); assert.notEqual(k, last); last = k; seen.add(k); }
      assert.equal(seen.size, n);
    }
  }
  assert.deepEqual(shuffled(1, 0), [0]);
});

test('each menu page shows its own set', () => {
  const pages = { index: 'home', courses: 'courses', games: 'games', online: 'online', practice: 'practice', 'my-game': 'my-game' };
  for (const [p, name] of Object.entries(pages)) {
    const html = fs.readFileSync(`${REPO}${p}.html`, 'utf8');
    assert.ok(html.includes(`menuBackground('${name}')`), p);
    assert.ok(!html.includes('menu-bg.jpg'), p);
  }
  assert.ok(!fs.readFileSync(REPO + 'styles/mygame.css', 'utf8').includes('menu-bg.jpg'));
});
