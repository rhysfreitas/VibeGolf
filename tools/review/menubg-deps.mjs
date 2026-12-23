// What each menu background (src/menu-bg.js) is rendered from, and a stamp of it, so the tests can tell when a picture
// has gone out of date (Rhys, 3 December 2026: when things get updated, the background pictures should be too; a new
// course, mini game or Practice Ground area gets its picture). tools/review/menubg.mjs renders and stamps them;
// tests/menu-bg.test.mjs fails for a picture whose stamp no longer matches, and for anything with no picture.
//
// A picture's stamp hashes the files that draw it and the view it's taken from:
//   course-<id>   the course's module (as main.js loads it), its world drawer(s) by theme, and its tile pick (thumbs.mjs)
//   game-<id>     the game's module (as <id>.html loads it), the scene it imports and any scene data (gallery/*.js)
//   practice-*    practice-ground.js and the modules it imports (bar stage.js), and the shot's pose in range.mjs
//   my-game       the same, with its pose
// main.js and the shared stage.js are left out: they change for everything, nearly every day. An art change made only
// in main.js's shader (a course's define block) needs `node tools/review/menubg.mjs course-<id> --write` by hand.
import { RETIRED } from '../../src/online/catalog.js';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = f => fs.readFileSync(path.join(REPO, f), 'utf8');

// the Practice Ground's shots: picture -> [pose in range.mjs, the station it shows (STATIONS in practice-ground.js)]
// (the three aerials show the whole campus). Every station needs one: a new area gets its shot.
export const PRACTICE_SHOTS = {
  practice: ['airF', 'all'], 'practice-air-west': ['airE', 'all'], 'practice-air-east': ['airG', 'all'],
  'practice-range': ['pgTee', 'tee'], 'practice-drills': ['pgDrills', 'putt'], 'practice-putting-course': ['pgPutt', 'course'],
  'practice-short-game': ['pgShort2', 'short'], 'practice-swing-lab': ['pgLab', 'lab'],
};
export const MYGAME_SHOT = 'myA';

// the world drawers each course theme is drawn by (every course runs through mesa-world's playfield)
const THEME_FILES = {
  tableland: ['aerie-world.js', 'aerie-plants.js'], mesa: [], cave: ['cavern-world.js'],
  ember: ['ember-world.js', 'ember-land.js', 'ember-shaders.js'], valley: ['valley-world.js', 'valley-plants.js', 'karst-plants.js'], ring: ['ring-world.js', 'ring-land.js', 'ring-shaders.js'], glacier: ['glacier-world.js', 'glacier-land.js', 'glacier-shaders.js', 'dune-land.js'], dune: ['dune-world.js', 'dune-land.js', 'dune-shaders.js'],
  fold: ['fold-world.js', 'fold-land.js', 'fold-shaders.js', 'aerie-plants.js'],
  moon: ['moon-world.js', 'moon-land.js', 'moon-shaders.js'], coast: ['reach-world.js', 'reach-land.js', 'reach-shaders.js', 'reach-wreck.js'], cloud: ['cloud-world.js'], bay: ['bay-world.js'], canyon: ['canyon-world.js'], karst: ['karst-world.js', 'karst-plants.js'], king: ['king-world.js'],
  sunken: ['sunken-world.js', 'sunken-land.js', 'sunken-shaders.js'],
};

// every playable course in main.js: id -> module file
export function gameCourses() {
  const m = read('src/course/main.js').match(/const COURSES = \{([^}]+)\}/)[1];
  return Object.fromEntries([...m.matchAll(/(\w+): '\.\/([\w-]+\.js)'/g)].filter(x => !RETIRED.includes(x[1])).map(x => [x[1], 'src/course/' + x[2]]));
}
// every playable mini game on games.html (its tiles that link a page)
export function menuGames() {
  return [...read('games.html').matchAll(/<a class="tile[^"]*" href="([\w-]+)\.html"/g)].map(x => x[1]);
}
// the Practice Ground's stations
export function stations() {
  return [...read('src/world/practice-ground.js').match(/export const STATIONS = \{([^}]+)\}/)[1].matchAll(/(\w+): \[/g)].map(x => x[1]);
}
// the tile pick (thumbs.mjs PICKS) for a course: [hole, view]
export function pick(course) {
  const m = read('tools/review/thumbs.mjs').match(new RegExp(`\\b${course}: \\[(\\d+), '([^']+)'\\]`));
  return m && [+m[1], m[2]];
}
const posesSrc = () => read('tools/review/range.mjs');
export function pose(name) {
  const m = posesSrc().match(new RegExp(`\\n  ${name}: (\\[\\[[^\\n]*\\]),`));
  return m && m[1];
}

// what a picture depends on: { files, view }
export function deps(name) {
  if (name.startsWith('course-')) {
    const id = name.slice(7), mod = gameCourses()[id];
    if (!mod) return null;
    const theme = (read(mod).match(/["']?theme["']?: ?["'](\w+)["']/) || [])[1];
    const files = [mod, 'src/course/mesa-world.js', ...(THEME_FILES[theme] || []).map(f => 'src/course/' + f)];
    return { files: [...new Set(files)], view: JSON.stringify(pick(id)) };
  }
  if (name.startsWith('game-')) {
    const id = name.slice(5), html = id + '.html';
    if (!fs.existsSync(path.join(REPO, html))) return null;
    const own = read(html).match(/src="(src\/(?!minigames\/)[\w-]+)\/main\.js"/); // a game with its own folder (Golf Zombies): the whole folder
    if (own) return { files: fs.readdirSync(path.join(REPO, own[1])).filter(f => f.endsWith('.js')).sort().map(f => own[1] + '/' + f), view: 'wide' };
    const mod = read(html).match(/src="(src\/minigames\/[\w-]+\.js)"/)[1];
    const scene = (read(mod).match(/scenes\/([\w-]+\.js)/) || [])[1];
    // a game whose scenes are data (the Shooting Gallery: src/minigames/gallery/<scene>.js) is drawn from that data too
    const data = [...read(mod).matchAll(/from '\.\/(gallery\/[\w-]+\.js)'/g)].map(x => 'src/minigames/' + x[1]);
    // Trouble Shooters: its first scene's data (src/minigames/trouble/<scene>.js), the shared ground, the shared drawing and its picture
    const tdata = (read(mod).match(/data: '\.\/(trouble\/[\w-]+\.js)'/) || [])[1];
    if (tdata) data.push('src/minigames/' + tdata, 'src/minigames/trouble/ground.js', 'src/minigames/scenes/trouble-scene.js', 'src/minigames/scenes/trouble-fx.js', 'src/world/plate.js', 'assets/plates/ts_greenkeeper_wide.webp');
    // Golf HORSE: its first scene is a picture with depth
    if (id === 'horse') data.push('src/minigames/scenes/horse-plates.js', 'src/world/plate.js', 'assets/plates/gh_street_wide.webp', 'src/minigames/horse-logic.js');
    // Photo Finish: its first scene is a picture with depth and a picture a part
    if (/^derby-/.test(scene || '')) data.push('src/minigames/scenes/derby-plates.js', 'src/world/plate.js', 'src/world/plate-layers.js', 'assets/plates/pf_derby_wide.webp', 'assets/plates/derby/derby.json', 'src/minigames/derby-logic.js');
    // Cannon Duel: its first scene is a picture with depth and a picture a piece (src/world/plate.js, plate-layers.js)
    if (/^duel-/.test(scene || '')) data.push('src/minigames/scenes/duel-plates.js', 'src/minigames/scenes/duel-stage.js', 'src/minigames/scenes/duel-crew.js', 'src/world/plate.js', 'src/world/plate-layers.js', 'assets/plates/duel_forts_wide.webp', 'assets/plates/duel/forts.json', 'src/minigames/duel/scenes.js', 'src/minigames/cannon-duel-logic.js');
    // On a Roll: its first scene is a picture with depth, its rings laid over it
    if (/^roll-/.test(scene || '')) data.push('src/minigames/scenes/roll-plates.js', 'src/minigames/scenes/duel-stage.js', 'src/world/plate.js', 'src/minigames/roll-logic.js', 'assets/plates/roll_snow_wide.webp', 'assets/plates/roll.json');
    // Tumble Tower: the mine is drawn from the scene data, the builds and the rules (what stands on the landing)
    if (/^tumble-/.test(scene || '')) data.push('src/minigames/tumble/mine.js', 'src/minigames/tumble/builds.js', 'src/minigames/tumble-logic.js', 'src/minigames/scenes/tumble-kit.js', 'assets/plates/tumble/mine_wide.webp');
    // the Shooting Gallery: the camp is a picture with depth, its targets cut-outs of the same render
    if (id === 'shooting-gallery') data.push('src/world/plate.js', 'src/minigames/gallery/backwoods.js', 'src/minigames/gallery/sheet-backwoods.js', 'assets/plates/gallery_backwoods_wide.webp', 'assets/plates/gallery_backwoods_wide_t.webp');
    // Shape It: its first scene is a picture with depth (src/world/plate.js)
    if (id === 'shape-it') data.push('src/world/plate.js', 'assets/plates/bay_wide.webp');
    // Spot Claim: its first scene is a picture with depth and the pictures of its board (src/world/plate.js, spot-plates.js)
    if (/^spot-/.test(scene || '')) data.push('src/minigames/scenes/spot-plates.js', 'src/minigames/scenes/duel-stage.js', 'src/minigames/spot-logic.js', 'src/world/plate.js', 'assets/plates/spot_table_wide.webp', 'assets/plates/spot_table.json');
    // Golf Bowling: its first scene is a picture with depth, the pins live in front of it
    if (id === 'golf-bowling') data.push('src/minigames/bowling-logic.js', 'assets/plates/bowling/room_wide.webp', 'assets/plates/bowling/room.json');
    // Wedge Ladder: its first scene is a picture with depth and the shared zones and lights
    if (id === 'wedge-ladder') data.push('src/minigames/scenes/wedge-stage.js', 'src/world/plate.js', 'assets/plates/wl_airfield_wide.webp');
    return { files: [mod, ...(scene ? ['src/minigames/scenes/' + scene] : []), ...data], view: 'wide' };
  }
  const shot = name === 'my-game' ? MYGAME_SHOT : (PRACTICE_SHOTS[name] || [])[0];
  if (!shot) return null;
  const pg = 'src/world/practice-ground.js';
  const imports = [...read(pg).matchAll(/^import .* from '(\.[^']+)';/gm)].map(x => path.posix.join('src/world', x[1]))
    .filter(f => !f.endsWith('/stage.js'));
  return { files: [pg, ...imports], view: pose(shot) };
}

export function stamp(name) {
  const d = deps(name);
  if (!d) return null;
  const h = crypto.createHash('sha1');
  for (const f of d.files) h.update(f + '\n').update(read(f));
  h.update('view ' + d.view);
  return h.digest('hex').slice(0, 12);
}

export const STAMPS = 'tools/review/menubg-stamps.json';
export const readStamps = () => fs.existsSync(path.join(REPO, STAMPS)) ? JSON.parse(read(STAMPS)) : {};
// the names of every picture src/menu-bg.js asks for
export async function pictures() {
  const M = await import(path.join(REPO, 'src/menu-bg.js'));
  return [...new Set([...M.SETS.practice, ...M.SETS['my-game'], ...M.SETS.courses, ...M.SETS.games].map(f => path.basename(f, '.jpg')))];
}
// pictures whose stamp is missing or no longer matches
export async function stale() {
  const S = readStamps();
  return (await pictures()).filter(n => S[n] !== stamp(n));
}
