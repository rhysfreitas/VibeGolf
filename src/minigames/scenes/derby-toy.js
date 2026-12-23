// Photo Finish, the Derby (global THREE). Place first (22 December 2026): a printed tin racing toy left out on a pub's
// back table on a late, wet night. The picture is baked by tools/derby/bake/derby.py; live here: the rings (yours at your
// level's size, none on an empty lane), the horses and their gallop, the bulbs, and what flies when somebody wins.

import { createPlatePlace, loadPic } from './derby-plates.js';
import { DERBY as D, LANE_X, COLORS, DIFFICULTIES, YD, derbyY } from '../derby-logic.js';

// the board, in the bake's numbers (derby.py): each slot's foot, the first peg, a space, and the plane the horses run in
const BY0 = derbyY(D.backZ) + 9, ROW = 10, TX0 = LANE_X[0] - 6, SP = (LANE_X[3] + 8 - TX0) / 12, HZ = D.backZ + 1.4, FRAMES = 8, CELL = [18, 10];
const HEX = COLORS.map(c => parseInt(c.slice(1), 16));

export async function createDerbyToy(container) {
  const P = await createPlatePlace(container, { place: 'derby', stance: D.stance, light: [[0xffe0b8, 0.75], 0x4a3020, [0xffd9a8, 0.7], [-60, 200, 60]] }), { L, scene, spray } = P, pic = await loadPic('derby_horses.webp');

  /* ---- the rings ---- */
  const LV = ['b', 'a', 'p', 't'], rings = LANE_X.map((x, i) => Object.fromEntries((i === 1 ? LV : ['a']).map(k => { const m = L.mesh(`r${i}_${k}`, { near: 0.994 }); m.visible = false; scene.add(m); return [k, m]; })));
  const levelOf = s => LV[DIFFICULTIES.reduce((b, d, k) => (Math.abs(d.s - s) < Math.abs(DIFFICULTIES[b].s - s) ? k : b), 0)];

  /* ---- the horses: a strip of eight frames a lane ---- */
  const horses = LANE_X.map((_, i) => {
    const g = new THREE.PlaneGeometry(...CELL), mk = (o, dx, dy, dz, order) => {
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: { map: { value: pic }, uF: { value: new THREE.Vector2(0, 3 - i) }, uD: { value: o } },
        vertexShader: 'uniform vec2 uF; varying vec2 vUv; void main(){ vUv = (vec2(uv.x, uv.y) + uF) / vec2(8.0, 4.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform sampler2D map; uniform float uD; varying vec2 vUv; void main(){ vec4 c = texture2D(map, vUv, uD > 0.0 ? 1.5 : -0.4); if (c.a < 0.02) discard; gl_FragColor = uD > 0.0 ? vec4(0.10, 0.06, 0.03, c.a * uD) : c; \n#include <encodings_fragment>\n }' }));
      m.position.set(dx, dy, dz); m.renderOrder = order; return m;
    };
    const G = new THREE.Group(), sh = mk(0.34, 0.9, -0.55, -1.2, -6), h = mk(0, 0, 0, 0, -5); G.add(sh, h); scene.add(G); G.visible = false;
    return { G, uF: [sh, h].map(m => m.material.uniforms.uF.value), y: BY0 + (3 - i) * ROW + 6, at: 0, to: 0, f: 0 };
  });
  const place = h => { h.G.position.set(TX0 - 3 + h.at * SP, h.y, HZ); };
  let S = null, party = 0, winner = 0;

  return P.world({
    groundAt: (x, z) => (S ? S.groundAt(x, z) : 0),
    layout(setup, active = [true, true, true, true]) {
      S = setup; setup.targets.forEach((T, i) => { const k = i === 1 ? levelOf(T.r / (D.ringYd * YD)) : 'a'; for (const q in rings[i]) rings[i][q].visible = active[i] && q === k; horses[i].G.visible = active[i]; });
    },
    show(race) { if (!race.racers.some(r => r.prog > 0)) { party = 0; for (const h of horses) h.at = 0; } for (const r of race.racers) horses[r.lane].to = r.prog; },
    hit(lane, res, gain) { if (gain > 0 && res.land) { const p = [res.land[0], res.land[1] + 0.6, res.land[2]]; spray({ p, n: 22 + gain * 14, hex: gain === 3 ? [0xffd45a, 0xfff0b8, 0xf0a52e] : [HEX[lane], 0xfff4dc], speed: 7 + gain * 2, up: 9 + gain * 4, life: 1.0, size: 1.9, grav: 26, r: 1.5 }); } },
    finish(lane) { winner = lane; party = 5; P.win(8); },
    animate(clock, dt) {
      P.tick(clock, dt);
      for (const h of horses) {
        const d = h.to - h.at, mv = Math.abs(d) > 0.01;
        if (mv) { h.at += Math.sign(d) * Math.min(Math.abs(d), dt * 2.2); h.f = (h.f + dt * 17) % FRAMES; } else if (h.f > 0) { h.f += dt * 17; if (h.f >= FRAMES) h.f = 0; }   // it finishes its stride
        const f = Math.floor(h.f); for (const v of h.uF) v.x = f; place(h);
      }
      if (party > 0) { const a = party; party -= dt; if (Math.floor(a / 0.22) !== Math.floor(party / 0.22)) spray({ p: [22 + (Math.random() - 0.5) * 120, 72, -168], n: 13, hex: [HEX[winner], 0xf6ead0, 0xf0b52e, HEX[winner]], speed: 9, up: 3, grav: 16, drag: 0.7, life: 4.2, size: 2.0, r: 12, paper: true }); }
    },
  });
}
