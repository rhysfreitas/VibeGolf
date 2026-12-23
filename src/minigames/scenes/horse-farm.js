// Golf HORSE: the Horse farm (Rhys's pick, 22 December 2026). A creek laid the valley floor flat: the grass, the lane and
// the paddocks are on it, hay on the slopes, woods on the steep ground. Golden hour; you hit out of a hay barn's loft door
// at the hoop on the far red barn. The place is a picture with depth (bake/farm.py); what the two places share is
// horse-plates.js. Live here: three horses galloping round their paddock, the windmill's wheel, the creek.
import { createHorsePlace } from './horse-plates.js';
import { HOOP, TEE_H, STREET } from '../horse-logic.js';

const BX = 29.4, BD = 92, YAW = -Math.atan2(BX, BD + 7) * 0.8, TAU = Math.PI * 2;   // the board on the hay wagon (farm.py)
const creek = d => -41 + 7 * Math.sin(d / 31 + 0.6), lane = d => 2.2 * Math.sin(d / 38) * Math.max(0, Math.min(1, (d - 20) / 40)) * Math.max(0, Math.min(1, (205 - d) / 35));

function build({ scene, add, over, LIT, uL, groundAt, sunDir, EYES, eye }) {
  /* ---- the windmill (farm.py leaves its wheel to the game) ---- */
  const p = [], ix = [], q3 = (a, b, c, d) => { const k = p.length / 3; p.push(...a, ...b, ...c, ...d); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  for (let k = 0; k < 18; k++) { const a = k / 18 * TAU, c = Math.cos(a), s = Math.sin(a), at = (x, y, z) => [x * c - y * s, x * s + y * c, z]; q3(at(-0.12, 0.7, 0), at(0.12, 0.7, 0.1), at(0.34, 2.7, 0.22), at(-0.34, 2.7, -0.12)); }
  for (const r of [1, 2.4]) for (let k = 0; k < 30; k++) { const A = k / 30 * TAU, B = (k + 1) / 30 * TAU, o = r + 0.06; q3([r * Math.cos(A), r * Math.sin(A), 0.03], [o * Math.cos(A), o * Math.sin(A), 0.03], [o * Math.cos(B), o * Math.sin(B), 0.03], [r * Math.cos(B), r * Math.sin(B), 0.03]); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); wg.setIndex(ix); wg.computeVertexNormals();
  const wheel = add(new THREE.Mesh(wg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, toneMapped: false, uniforms: uL,
    vertexShader: 'varying vec3 vN; void main(){ vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: LIT + 'varying vec3 vN; void main(){ gl_FragColor = vec4(lit(vec3(0.34, 0.35, 0.36), normalize(gl_FrontFacing ? vN : -vN)), 1.0);\n#include <encodings_fragment>\n}' })));
  wheel.position.set(36, groundAt(36, -226) + 17.6, -225.4); wheel.rotation.order = 'YXZ'; wheel.rotation.y = 0.35;

  /* ---- horses: a grey's gallop on twelve headings (bake/gallop.py), tinted ---- */
  const tex = new THREE.TextureLoader().load('assets/plates/gh_gallop.webp'); tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 4;
  const E = EYES[eye].at, C = [49, 108, 20, 21], W = 5, HT = 3.75, at = (a, k) => [C[0] + C[2] * k * Math.cos(a), C[1] + C[3] * k * Math.sin(a)];
  const herd = [[1, 1, 1, 0, 1], [0.60, 0.27, 0.13, -0.24, 0.93], [0.30, 0.14, 0.075, -0.5, 1.05]].map(([r, g, b, a, k], i) => {
    const u = { uM: { value: tex }, uTint: { value: new THREE.Vector3(r, g, b) }, uF: { value: new THREE.Vector2() } };
    const m = add(new THREE.Mesh(new THREE.PlaneGeometry(W, HT).translate(0.15 * -1, 1.25, 0), new THREE.ShaderMaterial({ alphaToCoverage: true, fog: false, toneMapped: false, side: THREE.DoubleSide, uniforms: u,
      vertexShader: 'uniform vec2 uF; varying vec2 vU; void main(){ vU = vec2((uv.x + uF.x) / 8.0, 1.0 - (1.0 - uv.y + uF.y) / 12.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform sampler2D uM; uniform vec3 uTint; varying vec2 vU; void main(){ vec4 c = texture2D(uM, vU); if (c.a < 0.2) discard; gl_FragColor = vec4(pow(c.rgb, vec3(2.2)) * uTint, smoothstep(0.2, 0.7, c.a));\n#include <encodings_fragment>\n}' })));
    const s = add(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ ...over, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU; void main(){ vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vU; void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, 0.42 * smoothstep(1.0, 0.35, length(vU))); }' })), 1);
    s.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); s.geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); s.geometry.setIndex([0, 1, 2, 0, 2, 3]);
    return { m, s, u, a, k, ph: i * 0.37 };
  });
  const sl = Math.hypot(sunDir.x, sunDir.z), sx = -sunDir.x / sl, sz = -sunDir.z / sl;
  return { animate(clock, dt) {
    wheel.rotation.z = -clock * (0.9 + 0.25 * Math.sin(clock * 0.17));
    for (const h of herd) {
      const vx = -C[2] * h.k * Math.sin(h.a), vd = C[3] * h.k * Math.cos(h.a), v = Math.hypot(vx, vd), sp = 8.2 + 0.5 * Math.sin(clock * 0.21 + h.ph * 9); h.a += sp * dt / v; h.ph += sp / 5.6 * dt;
      const [x, d] = at(h.a, h.k), y = groundAt(x, -d), f = Math.floor((h.ph % 1) * 8) % 8, look = Math.atan2(d + E[2], x - E[0]), row = ((Math.round((Math.atan2(vd, vx) - look + Math.PI / 2) / TAU * 12) % 12) + 12) % 12;
      h.m.position.set(x, y + 0.06 * Math.sin(h.ph * TAU), -d); h.m.rotation.y = look - Math.PI / 2; h.u.uF.value.set(f, row);
      // its shade, long and away from the low sun
      const P = h.s.geometry.attributes.position, l0 = -0.9, l1 = 4.6, w = Math.abs((vx * sz - vd * -sx) / v) * 0.9 + 0.55; [[l0, -w], [l1, -w], [l1, w], [l0, w]].forEach(([l, b], i) => { const X = x + sx * l - sz * b, Z = -d + sz * l + sx * b; P.setXYZ(i, X, groundAt(X, Z) + 0.12, Z); }); P.needsUpdate = true;
    }
  } };
}

export const createFarm = container => createHorsePlace(container, {
  place: 'farm', day: 1, rails: true, build,
  light: { sky: 0xcfe0ff, ground: 0x8a8440, k: 0.5, sun: 0xffd9a0, sunK: 1.0, at: [-0.84, 0.36, 0.40] },
  board: { x: BX - 0.07 * Math.sin(YAW), up: 2.35 + 0.06 + 2.04, z: -(BD + 0.07 * Math.cos(YAW)), yaw: YAW, w: 7.08, h: 4.0 },
  glsl: 'if (kind == 2.0) col *= 0.78 + 0.5 * pn(P.xz * vec2(1.3, 0.55) + vec2(uTime * 0.35, uTime * 0.8)) * pn(P.zx * 2.1 + uTime * 0.5) * 2.0;',
  surfaceAt: (x, z) => (Math.abs(x) < 25 && z > -240 ? 'fairway' : 'rough'),
  // the corner map: the mown strip, the lane, the creek and the barn
  mapPaint(g, { xy, k, W, H }) {
    g.fillStyle = 'rgba(96,120,52,0.5)'; g.fillRect(0, 0, W, H); const line = (f, w, c) => { g.strokeStyle = c; g.lineWidth = Math.max(1.5, w * k); g.beginPath(); for (let d = 0; d <= 235; d += 8) { const [x, y] = xy(f(d), -d); d ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); };
    const [a, b] = xy(-25, -238), [c, d] = xy(25, 6); g.fillStyle = 'rgba(92,150,48,0.75)'; g.fillRect(a, b, c - a, d - b); line(creek, 7, 'rgba(70,120,150,0.8)'); line(lane, 5, 'rgba(150,125,100,0.8)');
    const [e, f] = xy(-10.5, HOOP.z - 32), [i, j] = xy(10.5, HOOP.z - 2); g.fillStyle = 'rgba(150,40,30,0.95)'; g.fillRect(e, f, i - e, j - f);
  },
});
