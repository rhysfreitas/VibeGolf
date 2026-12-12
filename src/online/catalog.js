// What the Online tile names (stage 3): every course and mini game with a board, without loading their modules.
// tests/online.test.mjs checks it against the course modules, the course page's list and the mini games' own
// difficulties, so a new course or game that's missing here fails the suite.
export const COURSES = [
  ['aerie', 'The Aerie', 36], ['redmesa', 'Red Mesa', 36], ['hollowmere', 'Hollowmere', 36], ['reclaim', 'The Reclaim', 36],
  ['rimeholm', 'Rimeholm', 36], ['emberfell', 'Emberfell', 36], ['lostvalley', 'The Lost Valley', 37], ['halcyon', 'Halcyon Ring', 35],
  ['buriedkingdom', 'The Buried Kingdom', 36], ['wreckersreach', "Wrecker's Reach", 36], ['eldergrove', 'Eldergrove', 36],
  ['cloudrest', 'Cloudrest', 36], ['emeraldbay', 'Emerald Bay', 36],
].map(([id, name, par]) => ({ id, name, par }));

const STD = [['beginner', 'Beginner'], ['amateur', 'Amateur'], ['pro', 'Pro'], ['tour', 'Tour']];
const ZOMB = [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard'], ['nightmare', 'Nightmare']];
export const GAMES = [
  ['zombies', 'Golf Zombies', 'zombies.html', ZOMB], ['shape-it', 'Shape It', 'shape-it.html', STD], ['golf-bowling', 'Golf Bowling', 'golf-bowling.html', STD],
  ['horse', 'Golf HORSE', 'horse.html', STD], ['island-hopper', 'Island Hopper', 'island-hopper.html', STD], ['wedge-ladder', 'Wedge Ladder', 'wedge-ladder.html', STD],
  ['carnival-booth', 'Carnival Booth', 'carnival-booth.html', STD], ['zombie-siege', 'Zombie Siege', 'zombie-siege.html', ZOMB],
].map(([id, title, page, diffs]) => ({ id, title, page, difficulties: diffs.map(([id, label]) => ({ id, label })) }));

export const courseById = id => COURSES.find(c => c.id === id) || null;
export const gameById = id => GAMES.find(g => g.id === id) || null;

// what a page is, in a few words, for friends' presence: "Playing Red Mesa", "Shape It", "Practising", "On the menu"
export function placeOf(path = '', search = '') {
  const page = String(path).split('/').pop() || 'index.html';
  if (page === 'course.html') { const c = courseById(new URLSearchParams(search).get('c') || 'aerie'); return c ? `Playing ${c.name}` : 'On a course'; }
  const g = GAMES.find(x => x.page === page); if (g) return g.title;
  if (/^(range|putting|putting-course|short-game)\.html$/.test(page)) return 'Practising';
  if (page === 'online.html') return 'On the Online tile';
  return 'On the menu';
}
