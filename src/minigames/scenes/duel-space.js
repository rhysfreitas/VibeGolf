// Cannon Duel, space battleships (global THREE). Place first (22 December 2026): a moon broke up over a cloudy world. Its
// pieces are strung out in a ring that the two fleets fight along, and what is left of it hangs over them with a bite out
// of it. Drawn from pictures with depth (duel-plates.js; baked by tools/minigames/cannon-duel/bake/space.py). Live: the
// two rocks that drift across between you, her engines burning, warning lights, fleet traffic and far fire, wreckage.
import { createPlateDuel } from './duel-plates.js';
import { createSpaceArt } from './duel-space-art.js';
import { SPACE as F } from '../duel/scenes.js';
import { rockX } from '../cannon-duel-logic.js';

const EZ = -4.2, MINE = [[-9.4, 5, EZ], [-5, 6.4, EZ], [9.4, 5, EZ], [5, 6.4, EZ], [-5.2, 1.4, -1.8], [5.2, 1.4, -1.8]];   // your own six, where a hit shows
export const createDuelSpace = container => createPlateDuel(container, {
  F, place: 'space', six: ['prow', 'turret', 'hangar', 'bridge', 'mast', 'engines'], sized: ['turret', 'bridge', 'mast', 'cannon'], base: ['hull'],
  near: { hangar: 0.991, hangar_x: 0.99, prow: 0.988, prow_x: 0.988, cannon: 0.95 },   // set into her hull's face
  sink: { turret: 2.2 },   // a small one still sits on her deck
  mine: ['m0', 'm1', 'm2', 'm3', 'm4', 'm5'], stage: { background: 0x02040a, far: 40000 }, flags: {},
  light: { hemi: [0xb8c8e8, 0x2a3040, 0.7], key: { color: 0xffe0b8, int: 0.9, pos: [-300, 60, -500], target: [0, 0, -100] }, fills: [[0xd0e0ff, 0.6, [-120, 200, 200]]] },
  plate: {
    uniforms: { uGone: { value: new THREE.Vector2(0, 0), glsl: 'uniform vec2 uGone;' }, uLift: { load: 'duel_space_lift', value: null, glsl: 'uniform sampler2D uLift;' } },
    glsl: 'if (z < 16.0) col *= mix(vec3(1.0), texture2D(uLift, q).rgb * 4.0, mix(uGone.x, uGone.y, smoothstep(-1.2, 1.2, P.x)));',
  },
  setup({ lay, put, scene, THEIRS, volley, bloom, burst, dust, plate, cv }) {
    let gunN = 0; const A = createSpaceArt(), WRECK = A.debris(scene, 90), lift = plate.mesh.material.uniforms.uGone.value;
    A.traffic(scene); A.battle(scene, [[[330, 62, -560], [-470, 118, -960]], [[-250, -14, -640], [660, 250, -1500]]]);
    const ROCKS = F.rocks.map(([d, y], i) => put('rock' + i, [0, y, -d], {}, scene));
    /* her engines: a plume behind each bell, fluttering */
    const pt = cv(256, 64, (k, w, h) => { const im = k.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = 1 - x / w, v = Math.abs(y / h - 0.5) * 2, r = 0.92 * (1 - 0.75 * u), a = Math.max(0, 1 - v / r) ** 1.3 * (1 - u) ** 1.8, hot = Math.max(0, 1 - v / (r * 0.5)) * (1 - u) ** 3, o = (y * w + x) * 4; im.data.set([255, 120 + 120 * hot, 50 + 170 * hot, 255 * Math.min(1, a)], o); } k.putImageData(im, 0, 0); });
    const TH = Math.atan2(-52, 66), plumes = [];
    for (const y of [3.4, -3.6]) for (const v of [-4.6, 4.6]) { // the bells' mouths, in her axes: 45 m aft of her middle, either side of her keel
      const u = -46.5, x = u * Math.cos(TH) - v * Math.sin(TH), f = 130 + u * Math.sin(TH) + v * Math.cos(TH), g = new THREE.PlaneGeometry(17, 7.4); g.translate(-8.0, 0, 0);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: pt, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide })); m.position.set(x, y, -f); THEIRS.add(m); plumes.push(m); }
    return {
      groundAt: () => -60, surfaceAt: () => 'water',
      show(them, me) { for (const m of plumes) m.visible = !!(them >> 5 & 1); lift.set((me & 3) === 3 ? 0 : (me & 3) ? 0.6 : 1, (me & 12) === 12 ? 0 : (me & 12) ? 0.6 : 1); },
      knock(i, p) { bloom(p.x, p.y, -p.d + p.dp / 2, 30, 0xffa060, 0.6); burst(p.x, p.y, -p.d + p.dp / 2, i === 6 ? 0xffd45a : 0xffb080, 2.6, 26); dust(p.x, p.y, -p.d + 5, 0x5a5250, 8, p.w * 0.25, 1); WRECK.spawn([p.x, p.y, -p.d + p.dp / 2], 26, p.w * 0.3); },
      mineHit(i) { const m = MINE[i]; bloom(...m, 5, 0xffa060, 0.45); burst(...m, 0xffb070, 0.5, 9); WRECK.spawn(m, 5, 1.2); },
      rockHit(h) { bloom(...h.p, 9, 0xffd0a0, 0.4); burst(...h.p, 0xffe0b0, 1.2, 14); dust(...h.p, 0x8a8078, 6, 1.6, 0.6); },
      fire() { gunN ^= 1; const x = gunN ? -5.1 : 5.1; bloom(x, 1.75, -5.0, 2.2, 0x8fd0ff, 0.25); },
      theyFire(q) { bloom(q[0], q[1], q[2], 14, 0xff8a60, 0.4); },
      theirGun(mask) { const P = this._p(), i = mask === 0 ? 6 : mask & 2 ? 1 : 2, t = P[i]; return [t.x, t.y + 1, -t.d + t.dp / 2 + 5]; },
      minePos: i => MINE[i],
      ending(won) { if (won) volley(this._p().map(p => [p.x, p.gy + p.h * 0.4, -p.d + 5]), { n: 18, smoke: null, r: 7, size: 2.6 }); else volley(MINE, { n: 16, smoke: null, r: 2, size: 0.6, speed: 8, hex: 0xff9a50 }); },
      animate(clock, dt, t) { A.tick(clock, dt); ROCKS.forEach((m, i) => { m.position.x = rockX(F, i, t); }); plumes.forEach((m, i) => { m.scale.set(0.92 + 0.1 * Math.sin(clock * 11 + i * 2) + 0.05 * Math.sin(clock * 31 + i), 1, 1); }); },
    };
  },
});
