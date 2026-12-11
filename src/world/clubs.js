// The full club list, shared by the range, the course and the player profiles (each profile ticks up to 14 of these
// plus the putter; Rhys, 11 December 2026: DR, 3W, 5W, 7W; 2H-5H; 2i-9i; PW and wedges by loft 50-60 in 2 steps).
// Ball speed mph, launch deg, spin rpm for a full swing: the simulated shot's defaults and the "stock" carries.
//
// Driver to pitching wedge are TrackMan PGA Tour averages; the old hybrid (now 3H) and the 52, 56 and 60 degree wedges
// (the old gap, sand and lob wedges) are the full swings gapped about 16 yd below the pitching wedge that the game
// already had. The clubs the game didn't have before are placed between neighbours in that table, not measured:
//   7W   halfway between 5W and 3H, launched 0.4 deg higher (a 7 wood flies higher than the 3H it matches)
//   2H   halfway between 5W and 3H
//   4H   halfway between 3H and 4i, 0.6 deg higher (a hybrid launches higher than the iron beside it)
//   5H   halfway between 4i and 5i, 0.6 deg higher
//   3i   halfway between 3H and 4i, 0.6 deg lower (an iron launches lower than the hybrid beside it)
//   2i   halfway between 2H and 3i, 0.6 deg lower
//   50, 54, 58 deg  halfway between the wedges either side (PW/52, 52/56, 56/60)
// None of these is used by the physics calibration (tests/physics.test.mjs, driver to PW only).
//
// Ids the game used before the full list stay readable (shots recorded before 11 December 2026 carry them):
// HY = 3H, GW = 52°, SW = 56°, LW = 60°. canonClub() maps them; anything keyed by club looks up canonClub(id).
const mid = (a, b, dVla = 0) => ({ Speed: Math.round((a.Speed + b.Speed) / 2 * 10) / 10, VLA: Math.round(((a.VLA + b.VLA) / 2 + dVla) * 10) / 10, TotalSpin: Math.round((a.TotalSpin + b.TotalSpin) / 2) });
const T = {
  DR: { Speed: 167, VLA: 10.9, TotalSpin: 2686 }, '3W': { Speed: 158, VLA: 9.2, TotalSpin: 3655 }, '5W': { Speed: 152, VLA: 9.4, TotalSpin: 4350 },
  '3H': { Speed: 146, VLA: 10.2, TotalSpin: 4437 },
  '4i': { Speed: 137, VLA: 11.0, TotalSpin: 4836 }, '5i': { Speed: 132, VLA: 12.1, TotalSpin: 5361 }, '6i': { Speed: 127, VLA: 14.1, TotalSpin: 6231 },
  '7i': { Speed: 120, VLA: 16.3, TotalSpin: 7097 }, '8i': { Speed: 115, VLA: 18.1, TotalSpin: 7998 }, '9i': { Speed: 109, VLA: 20.4, TotalSpin: 8647 },
  PW: { Speed: 102, VLA: 24.2, TotalSpin: 9304 }, '52°': { Speed: 94, VLA: 26.5, TotalSpin: 9450 }, '56°': { Speed: 84, VLA: 29.5, TotalSpin: 9700 }, '60°': { Speed: 74, VLA: 33, TotalSpin: 9900 },
};
T['7W'] = mid(T['5W'], T['3H'], 0.4); T['2H'] = mid(T['5W'], T['3H']); T['4H'] = mid(T['3H'], T['4i'], 0.6); T['5H'] = mid(T['4i'], T['5i'], 0.6);
T['3i'] = mid(T['3H'], T['4i'], -0.6); T['2i'] = mid(T['2H'], T['3i'], -0.6);
T['50°'] = mid(T.PW, T['52°']); T['54°'] = mid(T['52°'], T['56°']); T['58°'] = mid(T['56°'], T['60°']);

// [id, name, group, tee]; the order is the bag's order (woods, hybrids, irons, wedges), not strictly by carry
const LIST = [
  ['DR', 'Driver', 'wood', true], ['3W', '3 wood', 'wood', true], ['5W', '5 wood', 'wood', true], ['7W', '7 wood', 'wood', true],
  ['2H', '2 hybrid', 'hybrid'], ['3H', '3 hybrid', 'hybrid'], ['4H', '4 hybrid', 'hybrid'], ['5H', '5 hybrid', 'hybrid'],
  ['2i', '2 iron', 'iron'], ['3i', '3 iron', 'iron'], ['4i', '4 iron', 'iron'], ['5i', '5 iron', 'iron'], ['6i', '6 iron', 'iron'],
  ['7i', '7 iron', 'iron'], ['8i', '8 iron', 'iron'], ['9i', '9 iron', 'iron'],
  ['PW', 'Pitching wedge', 'wedge'], ['50°', '50° wedge', 'wedge'], ['52°', '52° wedge', 'wedge'], ['54°', '54° wedge', 'wedge'],
  ['56°', '56° wedge', 'wedge'], ['58°', '58° wedge', 'wedge'], ['60°', '60° wedge', 'wedge'],
];
export const CLUBS = LIST.map(([id, name, group, tee]) => ({ id, name, group, ...T[id], ...(tee ? { tee: true } : {}) }));
export const CLUB_IDS = CLUBS.map(c => c.id);
export const GROUPS = [['wood', 'Woods'], ['hybrid', 'Hybrids'], ['iron', 'Irons'], ['wedge', 'Wedges']];
export const BAG_MAX = 14;   // plus the putter

export const ALIASES = { HY: '3H', GW: '52°', SW: '56°', LW: '60°' };
export const canonClub = id => (id && ALIASES[id]) || id || null;
export const clubIndex = id => CLUBS.findIndex(c => c.id === canonClub(id));
export const clubById = id => CLUBS[clubIndex(id)] || null;
// by carry, longest first (the order club suggestions and the strip under the ball use)
export const byCarry = ids => [...ids].sort((a, b) => (clubById(b)?.Speed || 0) - (clubById(a)?.Speed || 0));
// a list of ids in the bag's order
export const inBagOrder = ids => CLUB_IDS.filter(id => ids.map(canonClub).includes(id));

// The bag the game had before profiles: the default for a device with no profile, and the Long and Tour levels' start
export const DEFAULT_BAG = ['DR', '3W', '5W', '3H', '4i', '5i', '6i', '7i', '8i', '9i', 'PW', '52°', '56°', '60°'];
// A new player's bag is pre-ticked for the level (the new-player screen; everything can be changed): shorter hitters
// get more lofted woods and hybrids in place of long irons.
export const LEVEL_BAGS = {
  junior: ['DR', '5W', '5H', '6i', '7i', '8i', '9i', 'PW', '56°'],
  short: ['DR', '5W', '7W', '4H', '5H', '6i', '7i', '8i', '9i', 'PW', '52°', '56°'],
  average: ['DR', '3W', '5W', '4H', '5H', '6i', '7i', '8i', '9i', 'PW', '52°', '56°', '60°'],
  long: DEFAULT_BAG,
  tour: ['DR', '3W', '3H', '4i', '5i', '6i', '7i', '8i', '9i', 'PW', '50°', '54°', '58°', '60°'],
};
export function cleanBag(ids) {
  const out = inBagOrder((Array.isArray(ids) ? ids : []).filter(id => clubIndex(id) >= 0));
  return out.slice(0, BAG_MAX);
}
// "4i–9i" style summary of a bag: runs of consecutive irons collapse
export function bagSummary(ids) {
  const b = inBagOrder(ids), out = [];
  for (let i = 0; i < b.length; i++) {
    const n = b[i].match(/^(\d)i$/);
    if (n) { let j = i; while (j + 1 < b.length && /^(\d)i$/.test(b[j + 1]) && +b[j + 1][0] === +b[j][0] + 1) j++; out.push(j - i >= 2 ? `${b[i]}–${b[j]}` : b.slice(i, j + 1).join(' ')); i = j; }
    else out.push(b[i]);
  }
  return out.join(' ');
}

// Fill a per-club table (keyed by id, numeric fields) for every club in the list: the old ids are copied to their new
// names, and a club the table doesn't have takes the average of its nearest neighbours by ball speed (one each side
// that the table has). Strings (a kind) come from the faster neighbour. Used by the coach's windows, the shot detail's
// delivery figures and the GSPro codes, so the clubs added on 11 December 2026 work everywhere a club id is looked up.
export function fillClubTable(table, { strings = 'faster' } = {}) {
  for (const [old, now] of Object.entries(ALIASES)) if (table[old] && !table[now]) table[now] = table[old];
  const known = CLUBS.filter(c => table[c.id]).sort((a, b) => b.Speed - a.Speed);
  for (const c of CLUBS) {
    if (table[c.id]) continue;
    const hi = [...known].reverse().find(k => k.Speed >= c.Speed), lo = known.find(k => k.Speed <= c.Speed);
    const A = hi ? table[hi.id] : table[lo.id], B = lo ? table[lo.id] : A, out = {};
    for (const k of Object.keys(A)) {
      const a = A[k], b = B[k];
      if (typeof a === 'number' && typeof b === 'number') out[k] = Math.round(((a + b) / 2) * 100) / 100;
      else if (Array.isArray(a) && Array.isArray(b)) out[k] = a.map((v, i) => Math.round(((v + b[i]) / 2) * 100) / 100);
      else out[k] = strings === 'faster' ? a : b;
    }
    table[c.id] = out;
  }
  for (const [old, now] of Object.entries(ALIASES)) if (!table[old]) table[old] = table[now];
  return table;
}
