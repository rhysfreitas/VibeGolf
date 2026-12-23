// The game's own data for the bake, so a prop stands exactly where its target is: node data.mjs → out/<scene>.json
import fs from 'fs';
import * as G from '../../../../src/minigames/gallery-logic.js';
for (const id of ['backwoods', 'oldwest', 'carnival']) {
  const S = await import(`../../../../src/minigames/gallery/${id}.js`), lay = G.layout(S, G.DIFFICULTIES[1], 0);
  fs.writeFileSync(new URL(`out/${id}.json`, import.meta.url), JSON.stringify({
    T: lay.targets.map((t, k) => ({ name: t.name, set: t.set, x: t.x, y: t.y, d: t.d, w: t.w, h: t.h, i: t.i, moving: !!t.moving, hidden: !!t.hidden, ride: t.ride || null, away: !!t.away, tilt: S.place && t.moving ? S.place(S.TARGETS[k], 0).tilt || 0 : 0 })),
    SLABS: S.DRUMS || [], BOXES: S.BOXES, BEAMS: S.BEAMS || [], COASTER: S.COASTER ? S.COASTER.pts : null, ROWS: S.ROWS || null, WHEEL: S.WHEEL || null, TRESTLE: S.TRESTLE || null, DUCKS: S.DUCKS || null }));
}
