// What the Online tile names (stage 3): every course and mini game with a board, without loading their modules.
// tests/online.test.mjs checks it against the course modules, the course page's list and the mini games' own
// difficulties, so a new course or game that's missing here fails the suite. A course carries its tee sets (back to
// front), for the room screen's tee picker.
export const COURSES = [
  ['aerie', 'The Aerie', 36, 'eagle Eagle #2f5fa8|hawk Hawk #f2efe6|swift Swift #c94a3a|wren Wren #e0b84a'],
  ['canyon', 'Red Mesa', 36, 'canyon Canyon #b5532f|mesa Mesa #d9a521|sage Sage #6f9a5a|lizard Lizard #dcc79c'],
  ['hollowmere', 'Hollowmere', 36, 'eagle Eagle #2f5fa8|hawk Hawk #f2efe6|swift Swift #c94a3a|wren Wren #e0b84a'],
  ['sunken', 'The Reclaim', 36, 'roof Rooftop #c8553a|street Street #e0b84a|ivy Ivy #4f8a4a|moss Moss #d9dcc6'],
  ['glacier', 'Rimeholm Glacier', 36, 'mammoth Mammoth #2f5fa8|raven Raven #f2efe6|lynx Lynx #c94a3a|hare Hare #e0b84a'],
  ['emberfell', 'Emberfell', 37, 'obsidian Obsidian #1d1b22|basalt Basalt #3f6290|pumice Pumice #efe8d6|ash Ash #9a958d'],
  ['lostvalley', 'The Lost Valley', 37, 'titan Titan #2f3a26|rex Rex #a3432a|raptor Raptor #d8b25a|compy Compy #9cc879'],
  ['halcyon', 'Halcyon Ring', 35, 'zenith Zenith #1f3b5c|meridian Meridian #c9a24a|horizon Horizon #e8e4da|nadir Nadir #8fb3c9'],
  ['buriedkingdom', 'The Buried Kingdom', 36, 'falcon Falcon #1f3f73|jackal Jackal #262626|ibis Ibis #f4f1e6|scarab Scarab #2f9c84'],
  ['reach', "Wrecker's Reach", 36, 'galleon Galleon #1d2e4a|frigate Frigate #8c2f1e|brig Brig #ece6d4|lugger Lugger #2f7f8c'],
  ['fallenking', 'Eldergrove', 36, 'king King #7a2e1f|root Root #b5762e|bough Bough #4f7f3a|twig Twig #d9c27a'],
  ['cloudfold', 'Cloudrest: The Fold', 36, 'summit Summit #7b2d26|ridge Ridge #c8962e|ledge Ledge #2f6f6a|terrace Terrace #e8e2d0'],
  ['moonfall', 'Moonfall', 36, 'full Full #e9eef6|gibbous Gibbous #6fb7f2|half Half #8a78c8|crescent Crescent #d8b45a'],
  ['cloudrest', 'Cloudrest', 36, 'summit Summit #7b2d26|ridge Ridge #c8962e|ledge Ledge #2f6f6a|terrace Terrace #e8e2d0'],
  ['karst', 'Emerald Bay', 36, 'marlin Marlin #1f4e79|manta Manta #2a8c8c|turtle Turtle #5f8f3a|clownfish Clownfish #e8772e'],
  ['emeraldbay', 'The first Emerald Bay', 36, 'marlin Marlin #1f4e79|manta Manta #2a8c8c|turtle Turtle #5f8f3a|clownfish Clownfish #e8772e'],
].map(([id, name, par, tees]) => ({ id, name, par, tees: tees.split('|').map(t => { const [tid, tname, color] = t.split(' '); return { id: tid, name: tname, color }; }) }));

const STD = [['beginner', 'Beginner'], ['amateur', 'Amateur'], ['pro', 'Pro'], ['tour', 'Tour']];
const ZOMB = [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard'], ['nightmare', 'Nightmare']];
export const GAMES = [
  ['zombies', 'Golf Zombies', 'zombies.html', ZOMB], ['shape-it', 'Shape It', 'shape-it.html', STD], ['golf-bowling', 'Golf Bowling', 'golf-bowling.html', STD],
  ['horse', 'Golf HORSE', 'horse.html', STD], ['island-hopper', 'Island Hopper', 'island-hopper.html', STD], ['wedge-ladder', 'Wedge Ladder', 'wedge-ladder.html', STD],
  ['shooting-gallery', 'Shooting Gallery', 'shooting-gallery.html', STD], ['trouble-shooters', 'Trouble Shooters', 'trouble-shooters.html', STD], ['cannon-duel', 'Cannon Duel', 'cannon-duel.html', STD], ['carnival-derby', 'Photo Finish', 'carnival-derby.html', STD], ['spot-claim', 'Spot Claim', 'spot-claim.html', STD], ['on-a-roll', 'On a Roll', 'on-a-roll.html', STD], ['tumble-tower', 'Tumble Tower', 'tumble-tower.html', STD],
].map(([id, title, page, diffs]) => ({ id, title, page, difficulties: diffs.map(([id, label]) => ({ id, label })) }));

// retired courses: off the menus, the backgrounds and the pickers, still open by address (course.html?c=<id>) and still
// named here, so rounds already played on them read right (the first Emerald Bay, 22 December 2026)
export const RETIRED = ['emeraldbay'];
export const courseList = () => COURSES.filter(c => !RETIRED.includes(c.id));
// courses that have gone from the game (each redrawn under a new id): their address opens the new one (OLD in main.js);
// named here so a round played on one still reads right
const GONE = { redmesa: 'Red Mesa', rimeholm: 'Rimeholm', reclaim: 'The Reclaim', eldergrove: 'Eldergrove', wreckersreach: "Wrecker's Reach" };
export const courseById = id => COURSES.find(c => c.id === id) || (Object.hasOwn(GONE, id) ? { id, name: GONE[id], par: 36, tees: [], gone: true } : null);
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
