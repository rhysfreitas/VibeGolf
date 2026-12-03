// Menu backgrounds: every picture a set names exists, home holds them all, the order never repeats a picture
// twice running, and every menu page calls menuBackground with its set and no longer uses the old single picture.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import { SETS, COURSES, GAMES, PRACTICE, shuffled, order } from '../src/menu-bg.js';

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

test('every playable course and mini game is in the sets', () => {
  const main = fs.readFileSync(REPO + 'src/course/main.js', 'utf8');
  const ids = [...main.match(/const COURSES = \{([^}]+)\}/)[1].matchAll(/(\w+):/g)].map(m => m[1]).filter(c => c !== 'aerie2');
  assert.deepEqual([...ids].sort(), [...COURSES].sort()); // a new course needs its picture (tools/review/menubg.py)
  for (const g of GAMES) assert.ok(fs.existsSync(`${REPO}${g}.html`), g);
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
