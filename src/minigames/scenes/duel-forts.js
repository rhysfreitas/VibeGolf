// Cannon Duel, the hill forts (global THREE). Place first (22 December 2026): a river cut down through a limestone
// plateau in stages, and its bend left one steep spur standing with water round three sides. Their fort is quarried from
// it and stands on it; the cut-off bluff across the water is yours. The village is on the slope the river let down
// slowly, the mill and the farms across from it. Drawn from pictures with depth (duel-plates.js; baked by
// tools/minigames/cannon-duel/bake/forts.py); live here: flags, bunting, the lookouts, the mill's sails, birds, smoke.
import { createPlateDuel } from './duel-plates.js';
import { FORTS as F } from '../duel/scenes.js';

const MINE = [[-14.5, 13, -9], [0, 6.9, -8.2], [14.5, 13, -9], [-12, 1.6, -4.2], [12, 1.6, -4.2], [0, 12, 17]];   // your own six, where a hit shows
const DUST = 0xe0d3bb;
export const createDuelForts = container => createPlateDuel(container, {
  F, place: 'forts', six: ['wb', 'gate', 'eb', 'wt', 'et', 'keep'], sized: ['wb', 'gate', 'eb', 'wt', 'et', 'keep'].flatMap(n => [n, n + '_x']).concat('cannon'),
  mine: ['m0', 'm1', 'm2', 'm3', 'm4', null], swing: { m1: [8.0, 1.15, 10.6, 0.16] },
  flags: { red: ['#a8231b', '#dba53c', '#dba53c'], blue: ['#26539f', '#dba53c', '#dba53c'] }, flagTint: [1.05, 1, 0.92],
  light: { hemi: [0xdfeaf7, 0xa09070, 0.75], key: { color: 0xfff0d6, int: 0.8, pos: [180, 330, 160], target: [0, 0, -120] } },
  // the river, where it shows, slides
  plate: { glsl: 'if (kind == 2.0) col *= 0.82 + 0.36 * pn(P.xz * vec2(0.5, 1.6) + vec2(uTime * 0.5, uTime * 1.1));' },
  setup({ L, lay, scene, put, THEIRS, dust, volley, bloom, burst, birds, cv, PIECES }) {
    let gunN = 0;
    const hub = L.meta.hub, mill = put('mill', hub, {}, scene), wheel = [birds(70, 52, -260, 11), birds(-190, 60, -330, 8)];
    // smoke from a few of the village's chimneys, leaning with the air
    const soft = cv(64, 64, (k, w) => { const g = k.createRadialGradient(32, 32, 1, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = g; k.fillRect(0, 0, w, w); }), CH = L.meta.chim || [], n = 10, pos = new Float32Array(CH.length * n * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const sm = new THREE.Points(g, new THREE.PointsMaterial({ map: soft, color: 0xe9e6df, size: 9, transparent: true, opacity: 0.32, depthWrite: false, fog: false })); sm.frustumCulled = false; scene.add(sm);
    return {
      groundAt: (x, z) => F.ground(x, z),
      knock(i, p) { bloom(p.x, p.y, -p.d + p.dp / 2, 26, 0xffe0b0, 0.5); burst(p.x, p.y, -p.d + p.dp / 2, i === 6 ? 0xffd45a : 0xfff0d0, 2.6, 24); dust(p.x, p.gy + p.h * 0.3, -p.d + 4, DUST, 14, p.w * 0.32, 4); },
      mineHit(i) { const m = MINE[i]; bloom(...m, 5, 0xffe0b0, 0.4); burst(...m, 0xffe0c0, 0.5, 9); dust(m[0], Math.max(0.5, m[1] - 3), m[2], DUST, 7, 1.4, 1.5); },
      theirGun(mask) { const P = this._p(), k = P[5], c = P[6]; return mask ? [k.x, k.gy + k.h * 0.19, -k.d + k.dp * 0.4 + 4] : [c.x, c.gy + c.h * 0.55, -c.d + 8]; },
      minePos: i => MINE[i],
      ending(won) { if (won) volley(this._p().map(p => [p.x, p.gy + p.h * 0.4, -p.d + 4]), { n: 18, smoke: DUST, r: 7, size: 2.6 }); else volley(MINE.slice(0, 5), { n: 16, smoke: DUST, r: 2, size: 0.6, speed: 8, hex: 0xff9a50 }); },
      fire() { gunN ^= 1; const x = gunN ? -5.2 : 5.35, z = gunN ? -4.6 : -4.9; bloom(x, 1.15, z, 2.4); dust(x, 1.1, z - 0.4, 0xf0ece4, 5, 0.5, 1.2); },
      theyFire(q) { bloom(q[0], q[1], q[2], 12); dust(q[0], q[1], q[2] + 1.5, 0xf0ece4, 7, 1.8, 2.2); },
      animate(clock) {
        mill.rotation.z = -clock * 0.3; for (const w of wheel) w(clock);
        CH.forEach((c, ci) => { for (let j = 0; j < n; j++) { const u = (clock * 0.05 + j / n + ci * 0.37) % 1, k = (ci * n + j) * 3; pos[k] = c[0] + u * u * 22 + Math.sin(u * 8 + ci); pos[k + 1] = c[1] + u * 26; pos[k + 2] = c[2]; } }); g.attributes.position.needsUpdate = true;
      },
    };
  },
});
