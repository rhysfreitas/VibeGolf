// Keeps the menu backgrounds (src/menu-bg.js, assets/bg/) up to date with the game.
//   node tools/review/menubg.mjs                  lists the pictures that are out of date or missing, and why
//   node tools/review/menubg.mjs --write          renders those, saves them to assets/bg/ and stamps them
//   node tools/review/menubg.mjs --accept         stamps without rendering: only when the pictures were just rendered from these files
//   node tools/review/menubg.mjs all --write      every picture;  node tools/review/menubg.mjs course-aerie game-horse --write  just those
// A picture is out of date when a file that draws it changed (tools/review/menubg-deps.mjs says which), its view moved
// (a course's tile pick in thumbs.mjs, a campus pose in range.mjs), or it has no picture yet. tests/menu-bg.test.mjs
// fails until this has been run. Renders use software WebGL: about 40 s a course, 30 s a game, 10 s a campus shot,
// plus opening each page; run it in the background for many.
// Adding things: a course in main.js's COURSES (with its tile pick in thumbs.mjs PICKS) or a game tile on games.html
// is picked up here; add its id to COURSES / GAMES in src/menu-bg.js. A new Practice Ground station needs a pose in
// range.mjs and an entry in PRACTICE_SHOTS (menubg-deps.mjs) and PRACTICE (src/menu-bg.js).
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { REPO, STAMPS, PRACTICE_SHOTS, MYGAME_SHOT, pick, stamp, readStamps, pictures, stale, deps } from './menubg-deps.mjs';

const args = process.argv.slice(2), write = args.includes('--write'), accept = args.includes('--accept');
const named = args.filter(a => !a.startsWith('--'));
const all = await pictures();
const list = named.includes('all') ? all : named.length ? named : await stale();
for (const n of list) if (!all.includes(n)) { console.error(`${n}: not a picture src/menu-bg.js asks for (${all.join(', ')})`); process.exit(1); }

const S = readStamps();
for (const n of list) {
  const d = deps(n);
  console.log(`${n}: ${!S[n] ? 'no stamp yet' : S[n] === stamp(n) ? 'up to date' : 'out of date'}  (${d.files.join(', ')}; view ${d.view})`);
}
if (!list.length) { console.log('every menu background is up to date'); process.exit(0); }
if (accept) { // the pictures already show the game as it is (rendered from these very files): stamp without rendering
  for (const n of list) S[n] = stamp(n);
  fs.writeFileSync(path.join(REPO, STAMPS), JSON.stringify(Object.fromEntries(Object.entries(S).sort()), null, 1) + '\n');
  console.log(`stamped ${list.length} without rendering`); process.exit(0);
}
if (!write) { console.log(`\n${list.length} to render: node tools/review/menubg.mjs ${named.length ? named.join(' ') + ' ' : ''}--write`); process.exit(0); }

const OUT = path.join(REPO, 'tools/review/out');
const node = (script, a) => execFileSync('node', [path.join(REPO, 'tools/review', script), ...a], { stdio: 'inherit', cwd: REPO });
const pairs = [];
// the campus shots in one go
const campus = list.filter(n => PRACTICE_SHOTS[n] || n === 'my-game');
if (campus.length) {
  const poses = campus.map(n => n === 'my-game' ? MYGAME_SHOT : PRACTICE_SHOTS[n][0]);
  node('range.mjs', [...poses, '--w=1600', '--h=900', '--tag=bg']);
  campus.forEach((n, i) => pairs.push([n, `range_${poses[i]}_bg.png`]));
}
// each course at its tile's pick
for (const n of list.filter(n => n.startsWith('course-'))) {
  const id = n.slice(7), [hole, view] = pick(id) || [];
  if (!hole) { console.error(`${id}: no tile pick in thumbs.mjs PICKS; give it one first`); process.exit(1); }
  node('thumbs.mjs', [id, `${hole}:${view}`, '--w=1600', '--h=900']);
  pairs.push([n, `thumb_${id}_${hole}_${view.replace(/[+/@]/g, '_')}.png`]);
}
// the games, wide, nothing but the 3D view
const games = list.filter(n => n.startsWith('game-')).map(n => n.slice(5));
if (games.length) {
  node('games.mjs', [...games, '--only=wide', '--w=1600', '--h=900', '--tag=bg', '--noaim']);
  games.forEach(g => pairs.push(['game-' + g, `game_${g}_wide_bg.png`]));
}
for (const [n, f] of pairs) if (!fs.existsSync(path.join(OUT, f))) { console.error(`${n}: the render ${f} is missing`); process.exit(1); }
execFileSync('python3', [path.join(REPO, 'tools/review/menubg.py'), ...pairs.map(([n, f]) => `${n}=${f}`), '--sheet'], { stdio: 'inherit' });
for (const [n] of pairs) S[n] = stamp(n);
fs.writeFileSync(path.join(REPO, STAMPS), JSON.stringify(Object.fromEntries(Object.entries(S).sort()), null, 1) + '\n');
console.log(`stamped ${pairs.length} in ${STAMPS}; look over tools/review/out/menu-bg-sheet.jpg before committing`);
