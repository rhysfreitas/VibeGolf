// Photo Finish, Clown Splash (global THREE). Place first (22 December 2026): a travelling showman's hand-carved water-gun
// booth at dusk, lit by its own bulbs. The picture is baked by tools/derby/bake/clown.py; live here: your clown (its mouth
// is your level's size, so there are four of him), the balloons as they swell and burst, the gauges' bulbs, the water.

import { createPlatePlace } from './derby-plates.js';
import { CLOWN as C, LANE_X, COLORS, DIFFICULTIES, GOAL, YD } from '../derby-logic.js';

const K = C.K, DY = C.mouthY - K * 16.8, SH = C.planeYd * YD, HEX = COLORS.map(c => parseInt(c.slice(1), 16));
const at = (x, y, d) => [x * K, y * K + DY, -(SH + d * K)];   // the booth's own numbers (clown.py `F`), d from the mouths' plane
const sizeOf = p => (2.3 + p * 0.36) / (2.3 + GOAL * 0.36);   // a balloon against the full one it was drawn as

export async function createDerbyClown(container) {
  const P = await createPlatePlace(container, { place: 'clown', stance: C.stance, light: [[0xffd9b0, 0.8], 0x503028, [0xffe2bc, 0.6], [-40, 160, 120]] }), { L, scene, spray } = P;
  const LV = ['b', 'a', 'p', 't'], face = LV.map(k => { const m = L.mesh('c_' + k); m.visible = false; scene.add(m); return m; });
  const levelOf = s => DIFFICULTIES.reduce((b, d, k) => (Math.abs(d.s - s) < Math.abs(DIFFICULTIES[b].s - s) ? k : b), 0);
  const list = []; for (const x of LANE_X) for (let k = 0; k < GOAL; k++) { const p = at(x + 22, 5.5 + k * 3.3, 0.2); list.push([...p, 2.6, 0xffd9a0]); }
  const bulbs = P.lamps(list), lanes = LANE_X.map((x, i) => { const pivot = at(x, 54, 9), m = L.mesh(`b${i}_a`, { pivot }); scene.add(m); return { m, pivot, x, at: 0, to: 0, popped: false, on: false }; });
  let S = null, party = 0, winner = 0;
  const seen = l => { l.m.visible = l.on && !l.popped; };

  return P.world({
    groundAt: (x, z) => (S ? S.groundAt(x, z) : 0),
    layout(setup, active = [true, true, true, true]) { S = setup; const k = levelOf(setup.targets[1].w / C.mouthW); face.forEach((m, i) => { m.visible = i === k; }); lanes.forEach((l, i) => { l.on = active[i]; seen(l); }); },
    show(race) {
      if (!race.racers.some(r => r.prog > 0)) { party = 0; for (const l of lanes) { l.at = l.to = 0; l.popped = false; seen(l); } }
      for (const r of race.racers) lanes[r.lane].to = r.prog;
    },
    hit(lane, res, gain) {
      const T = S.targets[lane], p = [res.land[0], res.land[1], T.z + 2.5];
      if (gain > 0) spray({ p, n: 40 + gain * 16, hex: [0xe9f7ff, 0xbfe4fa, 0x8fcdf2, 0xffffff], speed: 9, up: 9, dir: [0, 0, 12], grav: 24, life: 1.1, size: 1.0, r: 2 });
      else if (res.face) spray({ p, n: 22, hex: [0xe9f7ff, 0xbfe4fa], speed: 10, up: 5, dir: [0, 0, 9], grav: 26, life: 0.7, size: 0.8 });
    },
    finish(lane) {
      const l = lanes[lane], p = [l.pivot[0], l.pivot[1] + 8, l.pivot[2] + 2]; l.at = l.to = GOAL; l.popped = true; seen(l); winner = lane; party = 5; P.win(8);
      spray({ p, n: 70, hex: [HEX[lane]], speed: 34, up: 20, grav: 30, life: 1.3, size: 2.2, r: 6, paper: true }); spray({ p, n: 60, hex: [0xe9f7ff, 0xffffff], speed: 26, up: 16, grav: 30, life: 1.1, size: 1.0, r: 5 });
    },
    animate(clock, dt) {
      P.tick(clock, dt);
      lanes.forEach((l, i) => {
        const d = l.to - l.at; if (Math.abs(d) > 0.005) l.at += Math.sign(d) * Math.min(Math.abs(d), dt * 2.5);
        const grow = Math.abs(d) > 0.05 ? 0.05 * Math.sin(clock * 24) : 0.014 * Math.sin(clock * 2.2 + l.x), s = sizeOf(l.at); l.m.scale.set(s * (1 + grow), s * (1 - grow * 0.6), 1); l.m.rotation.z = 0.02 * Math.sin(clock * 1.3 + i * 2);
        for (let q = 0; q < GOAL; q++) bulbs.on(i * GOAL + q, l.on && q < Math.round(l.at));
      });
      if (party > 0) { const a = party; party -= dt; if (party < 4.6 && Math.floor(a / 0.22) !== Math.floor(party / 0.22)) spray({ p: [28 + (Math.random() - 0.5) * 150, 78, -112], n: 13, hex: [HEX[winner], 0xf6ead0, 0xf0b52e, HEX[winner]], speed: 9, up: 2, grav: 16, drag: 0.7, life: 4.4, size: 2.0, r: 12, paper: true }); }
    },
  });
}
