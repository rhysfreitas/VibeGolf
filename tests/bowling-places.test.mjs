// Golf Bowling's two places: every lane the game offers has its pictures, for both eyes, in both places.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DIFFICULTIES } from '../src/minigames/bowling-logic.js';

const DIR = new URL('../assets/plates/bowling/', import.meta.url), has = f => fs.existsSync(new URL(f, DIR));
const page = fs.readFileSync(new URL('../src/minigames/golf-bowling.js', import.meta.url), 'utf8');
const ids = [...page.matchAll(/^ {2}\{ id: '(\w+)', label: '[^']+', lane:/gm)].map(m => m[1]);

test('Golf Bowling: every scene on the start screen has the pictures for every lane and both eyes', () => {
  assert.deepEqual(ids, ['room', 'neon']);
  for (const id of ids) {
    const meta = JSON.parse(fs.readFileSync(new URL(`${id}.json`, DIR), 'utf8'));
    for (const e of ['wide', 'screen']) for (const t of ['.webp', '_z.png']) assert.ok(has(`${id}_${e}${t}`), `${id}_${e}${t}`);
    for (const { lane } of DIFFICULTIES) {
      for (const f of [`${id}_close_${lane}.webp`, `${id}_close_${lane}_z.png`, `${id}_floor_${lane}.webp`, `${id}_${lane}_env.bin`]) assert.ok(has(f), f);
      assert.equal(meta.light[lane].length, 9, `${id}: the light among the pins at ${lane} yd`);
      if (lane === 110) continue;      // the tee's own picture
      for (const e of ['wide', 'screen']) {
        for (const t of ['.webp', '_z.png']) assert.ok(has(`${id}_${e}_${lane}${t}`), `${id}_${e}_${lane}${t}`);
        const [x0, y0, x1, y1] = meta.patch[`${e}_${lane}`]; assert.ok(x0 >= 0 && y0 >= 0 && x1 <= 1 && y1 <= 1 && x0 < x1 && y0 < y1);
      }
    }
  }
  assert.ok(has('film.png') && has('room_train.bin') && has('room_pin.webp') && has('neon_pin.webp'));
});
