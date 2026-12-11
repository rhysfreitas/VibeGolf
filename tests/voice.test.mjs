// Voice commands (src/voice/commands.js): the phrases and what they mean, and the call word.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, phrases, words, createWake, WAKE } from '../src/voice/commands.js';

test('windows, balls, items and actions read as commands', () => {
  assert.deepEqual(parse('north window'), { act: 'window', win: 'N' });
  assert.deepEqual(parse('go to the east window'.replace('the ', '')), { act: 'window', win: 'E' });
  assert.deepEqual(parse('loft south'), { act: 'window', win: 'US' });
  assert.deepEqual(parse('fire ball'), { act: 'ball', ball: 'fire', buy: false });
  assert.deepEqual(parse('buy freeze'), { act: 'ball', ball: 'freeze', buy: true });
  assert.deepEqual(parse('use cluster'), { act: 'ball', ball: 'cluster', buy: false });
  assert.deepEqual(parse('quick feet'), { act: 'item', item: 'p-quick', buy: false });
  assert.deepEqual(parse('buy the wing'), { act: 'item', item: 'door:A', buy: true });
  assert.deepEqual(parse('mystery box'), { act: 'item', item: 'box', buy: false });
  assert.deepEqual(parse('repair'), { act: 'repair' });
  assert.deepEqual(parse('re-arm'), { act: 'rearm' });
  assert.deepEqual(parse('take it'), { act: 'take' });
  assert.deepEqual(parse('leave it'), { act: 'leave' });
  assert.deepEqual(parse('buy'), { act: 'buy' });
  assert.deepEqual(parse('standard ball'), { act: 'standard' });
  assert.deepEqual(parse('next round'), { act: 'next' });
  assert.equal(parse('[unk]'), null); assert.equal(parse('banana'), null); assert.equal(parse(''), null);
});

test('the call word: in the same breath, or the next one within a few seconds', () => {
  let t = 100; const w = createWake({ secs: 5, now: () => t });
  assert.equal(w.feed('fire ball'), null, 'nothing without the call word');
  assert.equal(w.feed('caddie fire ball').ball, 'fire');
  assert.equal(w.feed('caddie'), null); assert.equal(w.armed, true);
  t += 2; assert.equal(w.feed('repair').act, 'repair'); assert.equal(w.armed, false);
  w.feed('caddie'); t += 6; assert.equal(w.feed('repair'), null, 'too late');
  assert.equal(w.feed('caddie banana').act, 'unknown');
});

test('every phrase the recognizer is given parses (or is the call word)', () => {
  const ps = phrases(); assert.ok(ps.includes(WAKE));
  for (const p of ps) {
    if (p === WAKE) continue;
    const rest = p.startsWith(WAKE + ' ') ? p.slice(WAKE.length + 1) : p;
    assert.ok(parse(rest), `"${p}" means something`);
  }
  assert.ok(words().length < 120, `a short word list (${words().length})`);
});
