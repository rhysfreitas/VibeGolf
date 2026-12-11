// The zombies game's walking paths (src/zombies/paths.js): around walls, furniture and through doors only when open.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PARK, itemPose, station, shopList } from '../src/zombies/park-map.js';
import { makePlanner } from '../src/zombies/paths.js';

const plan = makePlanner(PARK);
const camAt = w => { const s = station(PARK, w), f = s.upper ? 'loft' : 'ground'; return { x: s.ball[0] - s.dir[0] * 3.0, z: s.ball[2] - s.dir[1] * 3.0, floor: f }; };
const itemAt = id => { const it = shopList(PARK).find(o => o.id === id), p = itemPose(PARK, it); return { x: p.pos[0], z: p.pos[2], floor: it.room === 'loft' ? 'loft' : 'ground' }; };
// every straight leg on a floor stays clear of walls, the partition and furniture
const legal = (pts, open) => {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i]; if (a.floor !== b.floor || (a.stair && b.stair)) continue;
    const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.1);
    for (let k = 1; k < n; k++) { const x = a.x + (b.x - a.x) * k / n, z = a.z + (b.z - a.z) * k / n; if (plan.blocked(a.floor, open, x, z) && (k > 6 && k < n - 6)) return `${a.floor} ${x.toFixed(1)},${z.toFixed(1)}`; }
  }
  return true;
};

test('within the arcade: round the cabinets, never through them, no stairs', () => {
  const open = new Set(['B']);
  const p = plan(camAt('N'), itemAt('door-A'), open);
  assert.ok(p); assert.equal(legal(p, open), true); assert.ok(p.every(q => q.floor === 'ground'), 'no stairs for a walk on one floor');
  const q = plan(camAt('E'), itemAt('m-skipper'), open); assert.ok(q.every(o => o.floor === 'ground')); assert.equal(legal(q, open), true);
});

test('to the wing only through door A once it is open; through the loft only when that is the only way', () => {
  assert.equal(plan(camAt('N'), camAt('S'), new Set()), null, 'shut');
  const viaA = plan(camAt('N'), camAt('S'), new Set(['A', 'B', 'C']));
  assert.ok(viaA.every(q => q.floor === 'ground'), 'door A, not the stairs'); assert.equal(legal(viaA, new Set(['A', 'B', 'C'])), true);
  // the partition is crossed at the door
  const cross = viaA.findIndex((q, i) => i && (viaA[i - 1].z < 1) !== (q.z < 1));
  const a = viaA[cross - 1], b = viaA[cross], x = a.x + (b.x - a.x) * (1 - a.z) / (b.z - a.z);
  assert.ok(x > -7.9 && x < -6.1, `crossed at x ${x.toFixed(2)}`);
  const viaLoft = plan(camAt('N'), camAt('S'), new Set(['B', 'C']));
  assert.ok(viaLoft && viaLoft.some(q => q.floor === 'loft'), 'up B, across, down C');
});

test('up to the loft by the stairs you bought, and every item reachable', () => {
  const open = new Set(['A', 'B', 'C']);
  const up = plan(camAt('N'), camAt('UN'), new Set(['B']));
  assert.ok(up.some(q => q.floor === 'loft')); assert.equal(legal(up, new Set(['B'])), true);
  for (const it of shopList(PARK)) { const p = plan(camAt('N'), itemAt(it.id), open); assert.ok(p, it.id); assert.equal(legal(p, open), true, it.id); }
  for (const w of ['N', 'E', 'S', 'W', 'UN', 'US']) for (const v of ['N', 'E', 'S', 'W', 'UN', 'US']) { const p = plan(camAt(w), camAt(v), open); assert.ok(p, `${w}→${v}`); assert.equal(legal(p, open), true, `${w}→${v}`); }
});
