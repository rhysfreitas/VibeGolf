// Spot Claim, the Lost Chessboard (global THREE; the lost court is Rhys's own idea). Place first (22 December 2026):
// giants had a court on the jungle floor and the ground under it was hollow. It fell in, court and all, and the rivers
// above have been falling in after it since. The court is an island in a green pool, the arcade that stood round it is
// broken where the roof came down, and the pieces are where the last game stopped. A picture with depth (spot-plates.js;
// baked by tools/minigames/spot-claim/bake/chess.py); live: the tiles turning, falls, water, mist, sun shafts, birds.
import { createPlateSpot, spotTime } from './spot-plates.js';

export const createSpotChess = container => createPlateSpot(container, {
  place: 'chess', colors: [0xfff6df, 0xb9c0cc, 0xff9a80, 0x9be8c2],
  light: { hemi: [0xf2f0dc, 0x5f6b48, 0.8], key: { color: 0xffe6b8, int: 0.8, pos: [-230, 170, -110], target: [0, 0, -110] } },
  uniforms: { uRay: { value: null, load: 'spot_chess_ray', glsl: 'uniform sampler2D uRay;' } },
  glsl: `
    if (kind == 15.0) { float s = pn(P.xz * vec2(0.35, 0.8) + vec2(uTime * 0.12, uTime * 0.25)), g = pn(P.xz * vec2(1.1, 2.6) - vec2(uTime * 0.3, uTime * 0.1)); col = col * (0.86 + 0.28 * s) + vec3(0.55, 0.6, 0.45) * smoothstep(0.82, 0.96, s * 0.4 + g * 0.66) * 0.3; }
    { // mist off the falls, drifting low between the pieces
      float far = smoothstep(200.0, 330.0, z) * smoothstep(900.0, 500.0, z), low = smoothstep(26.0, -20.0, P.y), m = pn(P.xz * 0.018 + vec2(uTime * 0.05, uTime * 0.02)) * 0.65 + pn(vec2(P.x * 0.05 - uTime * 0.07, P.y * 0.05 + uTime * 0.02)) * 0.35;
      col = mix(col, vec3(0.80, 0.76, 0.60), far * low * smoothstep(0.42, 0.80, m) * 0.42);
      // the shafts of sun through the hole in the canopy: they breathe as leaves move across them
      float r = texture2D(uRay, q).r; if (r > 0.003) { float k = 0.72 + 0.5 * pn(vec2(q.x * 9.0 - q.y * 7.0 + uTime * 0.10, uTime * 0.13)); col = pow(pow(col, vec3(0.4545)) + r * k * vec3(0.55, 0.47, 0.34), vec3(2.2)); }
    }`,
  setup({ scene, birds, dust }) {
    const flock = [birds(0, 38, -300, 16, { R: 62, hex: 0xfffaf0, size: 1.5 }), birds(-120, 64, -420, 6, { R: 50, hex: 0x3a4038, size: 1.4 })];
    // motes in the sun
    const n = 90, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = -90 + Math.random() * 180; a[i * 3 + 1] = -20 + Math.random() * 70; a[i * 3 + 2] = -90 - Math.random() * 160; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: spotTime }, vertexShader: 'uniform float uTime; varying float vA; void main(){ vec3 p = position; float h = fract(position.x * 7.13); p += vec3(sin(uTime * 0.17 + h * 40.0) * 7.0, mod(uTime * 0.5 + h * 60.0, 24.0) - 12.0, cos(uTime * 0.13 + h * 60.0) * 7.0); vA = 0.5 + 0.5 * sin(uTime * 0.8 + h * 50.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); gl_PointSize = 2.5; }', fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(1.0, 0.93, 0.65, 0.38 * vA); }' })); m.frustumCulled = false; scene.add(m);
    return {
      claim(i, p, s) { dust(s.x, -24, s.z, 0xd8d6bc, 10, 6, 2.6); flock[0].up = 1; },
      finish(line) { if (line) flock[0].up = 1.6; },
      animate(clock, dt) { for (const b of flock) b.tick(dt); },
    };
  },
});
