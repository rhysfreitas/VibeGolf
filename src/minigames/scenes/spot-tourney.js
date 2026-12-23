// Spot Claim, the Tournament Grounds (global THREE). Place first (22 December 2026): the king's road comes over the hills
// to a river. The castle stands on the scarp the river cut, to hold the crossing; the town grew along the road; the
// tournament is on the flat meadow inside the bend. A picture with depth (spot-plates.js; baked by
// tools/minigames/spot-claim/bake/tourney.py); live: pavilions, their pennants, the crowd, the river, birds.
import { createPlateSpot, spotTime, cv, BY } from './spot-plates.js';
import { spotAt } from '../spot-logic.js';

const CLOTH = ['#2455a8', '#d59a22', '#b02a20', '#2c7a45'], POLE = 13.1;
export const createSpotTourney = container => createPlateSpot(container, {
  place: 'tourney', colors: [0x7fb2ff, 0xffd070, 0xff8a78, 0x84d8a0], reach: 6.5, hop: 1.6, rattle: 0.35,
  light: { hemi: [0xe6eefa, 0x8d9a62, 0.75], key: { color: 0xffe9c6, int: 0.85, pos: [-240, 170, -20], target: [0, 0, -110] } },
  glsl: `
    if (uCheer > 0.01) { // the crowd up off its benches: each of them a few pixels, hopping in their own time
      float w = floor(q.x * 760.0), hop = uCheer * max(0.0, sin(uTime * (7.0 + 3.0 * ph(vec2(w, 1.0))) + ph(vec2(w, 2.0)) * 6.28)) * 0.0042; vec2 t = vec2(q.x, q.y - hop);
      if (floor(texture2D(uZ, t).b * 255.0 + 0.5) == 13.0) col = pow(texture2D(uC, t).rgb, vec3(2.2));
    }
    if (kind == 11.0) col *= 0.88 + 0.26 * sin(uTime * 3.4 - P.x * 1.1 + P.y * 0.7 + P.z * 0.3) * (0.7 + 0.3 * sin(uTime * 1.3 + P.z));   // banners in the wind
    else if (kind == 15.0) { float s = pn(P.xz * vec2(0.16, 0.6) + vec2(uTime * 0.35, uTime * 0.2)), g = pn(P.xz * vec2(0.5, 1.7) - vec2(uTime * 0.7, 0.0)); col = col * (0.8 + 0.4 * s) + vec3(0.5, 0.55, 0.55) * smoothstep(0.80, 0.95, s * 0.4 + g * 0.65); }`,
  setup({ scene, U, birds, dust, burst, own, grow, cards }) {
    // a pennant a pavilion, run up its pole when the spot is claimed
    const mats = CLOTH.map(hex => new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, toneMapped: false, uniforms: { uTime: spotTime, map: { value: cv(128, 128, (k, w, h) => { k.fillStyle = hex; k.fillRect(0, 0, w, h); k.strokeStyle = '#ecd48c'; k.lineWidth = 12; k.strokeRect(6, 6, w + 20, h - 12); k.fillStyle = '#ecd48c'; k.beginPath(); k.arc(w * 0.42, h / 2, 20, 0, 7); k.fill(); k.fillStyle = hex; k.beginPath(); k.arc(w * 0.42, h / 2, 10, 0, 7); k.fill(); }) } },
      vertexShader: 'uniform float uTime; varying vec2 vUv; varying float vS; void main(){ vUv = uv; float o = modelMatrix[3][0] * 0.3 + modelMatrix[3][2] * 0.2, a = uv.x * 5.5 - uTime * 5.0 + o, r = pow(uv.x, 0.7); vec3 p = position; p.y -= uv.x * uv.x * 0.35 - sin(a * 0.8) * r * 0.16; p.z += sin(a + uv.y) * r * 0.3; vS = cos(a + uv.y) * r; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
      fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vS; void main(){ if (vUv.x > 1.0 - 0.30 * (1.0 - abs(vUv.y - 0.5) * 2.0)) discard; gl_FragColor = vec4(texture2D(map, vUv).rgb * vec3(1.08, 1.0, 0.9) * (0.85 + 0.32 * vS), 1.0);
        #include <encodings_fragment>
      }` }));
    const geo = new THREE.PlaneGeometry(3.6, 2.5, 12, 3); geo.translate(1.8, -1.25, 0);
    const flags = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(geo, mats[0]), s = spotAt(i); m.position.set(s.x + 0.1, BY + POLE, s.z + 0.15); m.visible = false; m.frustumCulled = false; m.renderOrder = -4; scene.add(m); return m; });
    const flock = [birds(-150, 104, -420, 12, { R: 42, size: 1.1 }), birds(150, 18, -330, 7, { R: 34, hex: 0xe9e6df, size: 1.1 })]; let cheer = 0, over = false;
    return {
      show(o) { o.forEach((p, i) => { flags[i].visible = p >= 0; if (p >= 0) flags[i].material = mats[p]; }); },
      claim(i, p, s) { cheer = 2.6; dust(s.x, BY + 1, s.z, 0xe7dab8, 9, 5, 2.4); flock[1].up = 1; },
      finish(line, winner) { over = !!line; if (line) { cheer = 5; line.forEach((i, k) => { const s = spotAt(i); setTimeout(() => burst(s.x, BY + 18, s.z, [0x9cc4ff, 0xffdc8a, 0xff9c8c, 0x9be3b4][winner] || 0xffe9a8, 60, 20), 500 + k * 450); }); } },
      animate(clock, dt) {
        cheer = Math.max(over ? 1 : 0, cheer - dt); U.uCheer.value = Math.min(1, cheer);
        flags.forEach((f, i) => { if (!f.visible) return; const k = Math.min(1, grow[i]), e = 1 - Math.pow(1 - k, 3); f.position.y = BY + 6 + (POLE - 6) * e + (cards[i].position.y - cards[i].userData.foot[1]); }); void own;
        for (const b of flock) b.tick(dt);
      },
    };
  },
});
