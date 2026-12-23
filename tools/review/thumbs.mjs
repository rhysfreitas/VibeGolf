// Menu thumbnails for the courses (courses.html tiles), rendered from the game.
//   node tools/review/thumbs.mjs <course> [hole:view ...] [--w=480 --h=300]   candidates -> out/thumb_<course>_<hole>_<view>.png
//   node tools/review/thumbs.mjs --final [course ...]                             the picks in PICKS -> out/thumb_<course>.png
//   python3 tools/review/thumbs.py                                                out/thumb_<course>.png -> assets/thumb-<course>.jpg
// A view is tee, land or green (the review views from page.mjs), lifted and pulled back as 'tee+8/12/55' (up, back,
// fov), a named pose in POSES, or a camera anywhere round the hole: 'orbit@turn/away/up/look/fov/ahead/right/pan'. The focus is the
// green's centre, moved ahead (past the green, along the last leg) and right in metres; the camera stands `away` metres from it
// at `turn` degrees, the view turned `pan` degrees right (0 past the green looking back, 90 off its right, 180 short of it) and `up` over the green, looking at a
// point `look` metres over the green at the focus. Ground under the camera isn't checked: look at the picture. Picks render at 960x540 and are scaled to the tile's 640x360 (16:9), so edges stay
// clean. About 10 s a view at candidate size in software, plus 15 s to open a course.
import { createTerrain } from '../../src/course/terrain.js';
import { openCourse, loadCourse, OUT, viewPoses, goHole, setPose } from './page.mjs';

// course -> [hole, view]: what each tile shows. Since 22 December 2026 each is the course's signature sight from wherever it
// looks starkest, not a tee view; Rhys chose each from five or six
export const PICKS = {
  aerie: [8, 'orbit@0/62/18/12/58/0/0/-18'], canyon: [7, 'orbit@180/250/64/-6/54/-60/0'], hollowmere: [7, 'orbit@0/50/12/8/62'],
  sunken: [7, 'orbit@150/85/6/8/56'], glacier: [9, 'orbit@0/62/12/8/54'], emberfell: [9, 'orbit@150/80/16/4/54/10/8'],
  lostvalley: [9, 'orbit@152/100/14/16/60'], halcyon: [6, 'orbit@152/68/22/4/70'], buriedkingdom: [7, 'orbit@196/66/7/12/54'],
  reach: [8, 'stopgap'], cloudfold: [7, 'arch'], moonfall: [5, 'eye'],
  fallenking: [6, 'orbit@0/58/18/8/60'], cloudrest: [4, 'orbit@62/100/20/0/50'],
  karst: [4, 'orbit@180/240/60/10/54/-60/0'], emeraldbay: [2, 'tee+6'],
};
// extra poses in a hole's frame: [pos, look, fov]; a y of '+h' is h metres above the ground there
export const POSES = { 'moonfall:eye': [[4.5,'+2.6',12],[-1.5,17,-107],54], 'cloudfold:arch': [[26.4,15,-96.4],[-9.1,29,-202.3],64], 'reach:stopgap': [[-49,-6,-222.4],[-27.5,1,-148.3],46] };   // Wrecker's Reach, the 8th: the ship in the cut from the safe side

export function orbit(h, T, view) {
  const [turn, away, up, look, fov = 50, ahead = 0, right = 0, pan = 0] = view.slice(6).split('/').map(Number), L = h.line || [Object.values(h.tees)[0], h.pin], a = L.at(-2), b = h.pin, G = h.green;
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), fx = (b[0] - a[0]) / l, fz = (b[1] - a[1]) / l, y = T.groundAt(G.x, G.z) ?? 0, t = turn * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
  const cx = G.x + fx * ahead - fz * right, cz = G.z + fz * ahead + fx * right;
  const px = cx + (fx * c - fz * s) * away, pz = cz + (fz * c + fx * s) * away, q = pan * Math.PI / 180, C = Math.cos(q), S = Math.sin(q);
  return { pos: [px, y + up, pz], look: [px + (cx - px) * C - (cz - pz) * S, y + look, pz + (cx - px) * S + (cz - pz) * C], fov };
}

const args = process.argv.slice(2), opt = k => args.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
// the tiles are 16:9 (courses.html crops to it), so the picks render 960x540 and are saved at 640x360
const final = args.includes('--final'), W = +(opt('w') || (final ? 960 : 480)), H = +(opt('h') || (final ? 540 : 270));
const jobs = []; // [course, hole, view, file]
if (final) {
  const list = args.filter(a => !a.startsWith('--'));
  for (const c of list.length ? list : Object.keys(PICKS)) jobs.push([c, PICKS[c][0], PICKS[c][1], `thumb_${c}.png`]);
} else {
  const c = args[0];
  for (const a of args.slice(1).filter(a => !a.startsWith('--'))) { const [n, v = 'tee'] = a.split(':'); jobs.push([c, +n, v, `thumb_${c}_${n}_${v.replace(/[+/@]/g, '_')}.png`]); }
}
const byCourse = {};
for (const j of jobs) (byCourse[j[0]] ||= []).push(j);
for (const [course, list] of Object.entries(byCourse)) {
  const { HOLES, COURSE } = await loadCourse(course);
  const { browser, page: pg, errs } = await openCourse(course, { width: W, height: H, clean: true });
  let cur = -1;
  for (const [, n, view, file] of list) {
    const h = HOLES[n - 1], T = createTerrain(h);
    if (cur !== n) { await goHole(pg, n); cur = n; }
    let p;
    if (view.startsWith('orbit@')) p = orbit(h, T, view);
    else if (POSES[`${course}:${view}`]) {
      const gy = (x, z) => T.groundAt(x, z) ?? (T.floor?.y ?? -30);
      const val = ([x, y, z]) => [x, typeof y === 'string' ? gy(x, z) + +y.slice(1) : y, z];
      const [pos, look, fov] = POSES[`${course}:${view}`]; p = { pos: val(pos), look: val(look), fov };
    } else {
      // tee, land or green, optionally lifted and pulled back: 'tee+8/12/55' = 8 m up, 12 m further back, fov 55
      const [, base, up = 0, back = 0, fov] = view.match(/^(\w+)(?:\+([\d.]+)(?:\/(-?[\d.]+)(?:\/([\d.]+))?)?)?$/);
      const q = viewPoses(h, T, COURSE)[base], dx = q.look[0] - q.pos[0], dz = q.look[2] - q.pos[2], l = Math.hypot(dx, dz);
      p = { pos: [q.pos[0] - dx / l * +back, q.pos[1] + +up, q.pos[2] - dz / l * +back], look: q.look, fov: fov ? +fov : q.fov };
    }
    await setPose(pg, p);
    await pg.evaluate(() => __advance(1.5, 5)); // let anything animated settle (water, flags, birds)
    await pg.screenshot({ path: `${OUT}/${file}` });
    console.log(course, n, view, '->', file);
  }
  if (errs.length) console.log('errors', JSON.stringify(errs.slice(0, 5)));
  await browser.close();
}
