// the rules' numbers and the stance, written out for the bake: node cam.mjs -> out/cam.json
import fs from 'fs'; import * as H from '../../../../src/minigames/horse-logic.js';
const S = { back: 7, up: 2.2, ballAt: 0.9, fov: 36 }, y = 0.05135 + S.up; // horse.js `stance`, over a ball on the mat
fs.writeFileSync(new URL('./out/cam.json', import.meta.url), JSON.stringify({ stance: S, eye: y, fov: S.fov, pitch: Math.atan2(S.up, S.back) - Math.atan((2 * S.ballAt - 1) * Math.tan(S.fov * Math.PI / 360)), T: H.TARGETS, R: H.TARGETS.map(t => H.ringR(t, H.DIFFICULTIES[1])), RB: H.TARGETS.map(t => H.ringR(t, H.DIFFICULTIES[0])), HOOP: H.HOOP, STREET: H.STREET, DECK: H.DECK, TEE_H: H.TEE_H }));
