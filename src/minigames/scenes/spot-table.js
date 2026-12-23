// Spot Claim, the Game Table (global THREE). Place first (22 December 2026): a games night left half finished on a wet
// afternoon, and the cat has walked across the lot of it. What stands is where somebody's turn stopped; what is down is
// where the cat went: half the dominoes, a wing of the card house, a king. About x250: a metre here is 4 mm of table.
// A picture with depth (spot-plates.js; baked by tools/minigames/spot-claim/bake/table.py); live: pegs, rain, the cat's tail.
import { createPlateSpot, spotTime } from './spot-plates.js';
import { YD } from '../spot-logic.js';

export const createSpotTable = container => createPlateSpot(container, {
  place: 'table', colors: [0x7fb2ff, 0xffd070, 0xff8a78, 0x84d8a0], foot: 0.33, hop: 3.5,
  tops: m => Math.min(1, m / (11.4 * YD)),   // a peg never overhangs its own spot (bake: PEGK)
  light: { hemi: [0xdfe4ea, 0x6f5a48, 0.7], key: { color: 0xffe2bc, int: 0.75, pos: [-60, 330, 40], target: [0, 0, -110] } },
  uniforms: { uTail: { value: new THREE.Vector4(2, 2, 2, 2), glsl: 'uniform vec4 uTail;' } },
  glsl: `
    if (kind == 12.0) { // the rain: runs down each pane in its own time, a bright drop with a wet trail behind it
      float c = floor(P.x / 6.0), h = ph(vec2(c, 3.0)), v = P.y / 70.0 + uTime * (0.10 + 0.22 * h) * step(0.45, h) + h * 9.0, f = fract(v), w = abs(fract(P.x / 6.0 + 0.3 * sin(P.y * 0.05 + h * 20.0)) - 0.5);
      float drop = smoothstep(0.35, 0.0, w) * (smoothstep(0.06, 0.0, f) + 0.30 * exp(-f * 5.0)) * step(0.45, h);
      col = col * (0.94 + 0.12 * pn(vec2(P.x * 0.05, P.y * 0.02 + uTime * 0.6))) + vec3(0.42, 0.50, 0.55) * drop * 0.36;
    }
    if (q.x > uTail.x - 0.006 && q.x < uTail.y + 0.006 && q.y > uTail.z && q.y < uTail.w) { // the cat's tail, flicking now and then
      float k = (uTail.w - q.y) / (uTail.w - uTail.z), a = sin(uTime * 2.3) * smoothstep(0.1, 0.9, sin(uTime * 0.31)) * 0.0045 * k * k; vec2 t = vec2(q.x + a, q.y);
      float there = floor(texture2D(uZ, t).b * 255.0 + 0.5); if (there == 14.0) col = pow(texture2D(uC, t).rgb, vec3(2.2)); else if (kind == 14.0) col = pow(texture2D(uC, vec2(q.x + 0.011, q.y)).rgb, vec3(2.2));
    }`,
  setup({ U, meta, scene, dust }) {
    if (meta.tail) U.uTail.value.set(...meta.tail);
    // dust in the lamplight over the table
    const n = 70, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = (Math.random() - 0.5) * 130; a[i * 3 + 1] = -22 + Math.random() * 46; a[i * 3 + 2] = -70 - Math.random() * 130; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: spotTime }, vertexShader: 'uniform float uTime; varying float vA; void main(){ vec3 p = position; float h = fract(position.x * 7.13); p += vec3(sin(uTime * 0.13 + h * 40.0), sin(uTime * 0.09 + h * 90.0), cos(uTime * 0.11 + h * 60.0)) * 5.0; vA = 0.5 + 0.5 * sin(uTime * 0.5 + h * 50.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); gl_PointSize = 2.2; }', fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(1.0, 0.82, 0.55, 0.30 * vA); }' })); m.frustumCulled = false; scene.add(m);
    return { claim(i, p, s) { dust(s.x, -24, s.z, 0xe8d6b8, 5, 4, 1.5); } };
  },
});
