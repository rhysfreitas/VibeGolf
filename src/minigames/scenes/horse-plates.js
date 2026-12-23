// Golf HORSE: what its two places share (22 December 2026, Rhys picked both from a look test: the cul-de-sac redrawn and
// a horse farm). You never move, so each place is modelled from one cause and rendered once offline
// (tools/minigames/horse/bake/, README there) and shown as a picture with its depth (src/world/plate.js). Live here is
// what the game changes: the seven rings (their size is the player's level), numbers, flags, the call's beam, the board's
// text, the net, sparkles and landing marks. Look only: no rule differs between the places. Global THREE.
//
// createHorsePlace(container, D) → the scene the page plays in, `ready` when the pictures are in. D:
//   place      'street' | 'farm': assets/plates/gh_<place>_<eye>.webp, _z.png and gh_<place>.bin (the ground as drawn)
//   light      { sky, ground, k, sun, sunK, at: [x, y, z] } the live parts' light, linear, matched to the picture
//   day        how solid a ring's paint is on the ground (0 glows only, 1 covers it), and whether things throw a shade
//   rails      show-jump poles laid round each ring
//   board      { x, y, z, yaw, w, h } the screen in the picture's scoreboard
//   glsl       more of the picture's own movement (plate.js), and build(ctx) → { animate(clock, dt) } for what else moves

import { createPlate } from '../../world/plate.js';
import { bytes } from '../../course/cavern.js';
import { rng } from '../../world/stage.js';
import { screenFit } from '../../prefs.js';
import * as H from '../horse-logic.js';

const { TARGETS, HOOP, TEE_H, ringR, BULL_FRAC } = H, Y0 = -TEE_H, TAU = Math.PI * 2;
// the bake's two cameras (hk.py `eye`): the stance behind the ball, 2.5 times as wide as tall, and the projector's eye over it
export const STANCE = { back: 7, up: 2.2, ballAt: 0.9, fov: 36 };
const T18 = Math.tan(STANCE.fov * Math.PI / 360), EY = STANCE.up + 0.05135;
export const EYES = {
  wide: { at: [0, EY, STANCE.back], pitch: Math.atan2(STANCE.up, STANCE.back) - Math.atan((2 * STANCE.ballAt - 1) * T18), span: [-2.5 * T18, 2.5 * T18, -T18, T18] },
  screen: { at: [0, EY, 0], pitch: 0, span: [-0.585 * 2560 / 1498, 0.585 * 2560 / 1498, -0.7, 0.47] },
};
const lin = hex => new THREE.Color(hex).convertSRGBToLinear();
const FONT = '"Saira Semi Condensed", "Arial Narrow", sans-serif';

// the ground in the picture, every 2 m (hk.py `ground`), so a ball lands on what is drawn; the deck stays the rules' own
export async function landOf(place) {
  const b = await bytes(new URL(`../../../assets/plates/gh_${place}.bin`, import.meta.url)), [x0, d0, nx, nd, s] = new Int32Array(b.buffer, b.byteOffset, 5), v = new Int16Array(b.buffer, b.byteOffset + 20, nx * nd).slice();
  for (let j = 0; j < nd; j++) for (let i = 1; i < nx; i++) v[j * nx + i] += v[j * nx + i - 1];
  return (x, z) => {
    const u = Math.max(0, Math.min(nx - 1.001, (x - x0) / s)), w = Math.max(0, Math.min(nd - 1.001, (-z - d0) / s)), i = u | 0, j = w | 0, a = u - i, c = w - j, k = j * nx + i;
    return ((v[k] * (1 - a) + v[k + 1] * a) * (1 - c) + (v[k + nx] * (1 - a) + v[k + nx + 1] * a) * c) / 100;
  };
}

export function createHorsePlace(container, D) {
  const coarse = matchMedia('(pointer: coarse)').matches || !!window.__lowq, eye = screenFit() ? 'screen' : 'wide', R = rng(240);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 2 : 1.75)); renderer.outputEncoding = THREE.sRGBEncoding; container.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, 0.1, 20000), L = D.light;
  scene.add(new THREE.HemisphereLight(L.sky, L.ground, L.k)); const key = new THREE.DirectionalLight(L.sun, L.sunK); key.position.set(...L.at); scene.add(key);   // the ball's own light
  const plate = createPlate('gh_' + D.place, { eye, eyes: EYES, glsl: `if (kind == 8.0) col *= 0.93 + 0.09 * sin(uTime * 2.3 + P.x * 2.1 + P.z * 1.3) * sin(uTime * 1.1 + P.z * 0.7);\n${D.glsl || ''}` }); scene.add(plate.mesh);
  let land = (x, z) => H.streetAt(x, z);
  const groundAt = (x, z) => (H.onDeck(x, z) ? 0 : land(x, z)), surfaceAt = D.surfaceAt || H.surfaceAt;
  const add = (m, order = 0) => { m.frustumCulled = false; m.renderOrder = order; scene.add(m); return m; };
  // everything see-through is laid on by one rule: its light added, what is under it dimmed by its alpha
  const over = { transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const sunDir = key.position.clone().normalize(), uL = { uSun: { value: lin(L.sun).multiplyScalar(L.sunK) }, uDir: { value: sunDir }, uSky: { value: lin(L.sky).multiplyScalar(L.k) }, uGnd: { value: lin(L.ground).multiplyScalar(L.k) } };
  const LIT = 'uniform vec3 uSun, uDir, uSky, uGnd; vec3 lit(vec3 c, vec3 n){ return c * (mix(uGnd, uSky, 0.5 + 0.5 * n.y) + uSun * max(0.0, dot(n, uDir))); }\n';

  /* ---------------- the rings' hardware: LED hoops on the ground, posts, flagpoles, rails: one draw ---------------- */
  const N = TARGETS.length, uLit = { value: new Float32Array(N) }, uCalled = { value: new Float32Array(N) }, uT = { value: 0 };
  const COL = TARGETS.map(T => lin(T.color));
  function hardware(diff) {
    const pos = [], nor = [], col = [], tag = [], idx = [];   // tag: LED 0/1, the ring's index, where round it (radians)
    // rings of points joined up: P(i, j) → [point, normal]
    const tube = (n, m, P, c, led, i, ang) => { const b = pos.length / 3; for (let a = 0; a <= n; a++) for (let q = 0; q <= m; q++) { const [p, o] = P(a, q); pos.push(...p); nor.push(...o); col.push(c.r, c.g, c.b); tag.push(led, i, ang == null ? a / n * TAU : ang); } for (let a = 0; a < n; a++) for (let q = 0; q < m; q++) { const k = b + a * (m + 1) + q; idx.push(k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1); } };
    const dark = new THREE.Color(0.02, 0.02, 0.024), steel = new THREE.Color(0.5, 0.5, 0.53), white = new THREE.Color(0.66, 0.65, 0.6);
    TARGETS.forEach((T, i) => {
      const r = ringR(T, diff), y = (x, z) => groundAt(x, z), far = Math.hypot(T.px, T.pz), wide = 1 + far / 260;     // a far ring's LEDs are a touch thicker, or they are lost
      const torus = (rr, w, up, c, led) => tube(56, 6, (a, q) => { const A = a / 56 * TAU, B = q / 6 * TAU, x = T.px + rr * Math.cos(A), z = T.pz - rr * Math.sin(A), n = [Math.cos(A) * Math.cos(B), Math.sin(B), -Math.sin(A) * Math.cos(B)]; return [[x + n[0] * w, y(x, z) + up + n[1] * w, z + n[2] * w], n]; }, c, led, i);
      torus(r, 0.17 * wide, 0.02, dark, 0); torus(r, 0.10 * wide, 0.22 * wide, COL[i], 1); torus(r * BULL_FRAC, 0.12 * wide, 0.02, dark, 0); torus(r * BULL_FRAC, 0.075 * wide, 0.16 * wide, COL[i], 1);
      const lathe = (x, z, y0, prof, c, led, ang, m = 7) => tube(prof.length - 1, m, (a, q) => { const B = q / m * TAU, [pr, py] = prof[a]; return [[x + pr * Math.cos(B), y0 + py, z + pr * Math.sin(B)], [Math.cos(B), 0.15, Math.sin(B)]]; }, c, led, i, ang);
      const hh = 0.7 + far * 0.006, w = 0.09 * wide;
      for (let k = 0; k < 18; k++) {
        const A = k / 18 * TAU, x = T.px + r * Math.cos(A), z = T.pz - r * Math.sin(A), g = y(x, z);
        lathe(x, z, g, [[0.2, 0], [0.12, 0.1], [w * 0.85, 0.12], [w * 0.85, hh * 0.38]], dark, 0, A); lathe(x, z, g, [[w, hh * 0.38], [w, hh * 0.94]], COL[i], 1, A); lathe(x, z, g, [[w * 1.2, hh * 0.94], [w * 1.2, hh], [0.001, hh + 0.03]], dark, 0, A);
      }
      const gy = y(T.px, T.pz); lathe(T.px, T.pz, gy, [[0.055 * wide, 0], [0.055 * wide, 4.25], [0.13, 4.3], [0.001, 4.42]], steel, 0, 0);
      if (D.rails) for (let k = 0; k < 14; k++) {
        const at = v => { const A = v / 14 * TAU, x = T.px + (r + 0.55) * Math.cos(A), z = T.pz - (r + 0.55) * Math.sin(A); return [x, y(x, z), z]; }, a = at(k + 0.03), b = at(k + 0.97), dx = b[0] - a[0], dz = b[2] - a[2], ln = Math.hypot(dx, dz), sx = -dz / ln, sz = dx / ln;
        for (let j = 0; j < 5; j++) tube(1, 6, (e, q) => { const f = (j + e) / 5, B = q / 6 * TAU, c = Math.cos(B), s = Math.sin(B); return [[a[0] + dx * f + sx * c * 0.09, a[1] + (b[1] - a[1]) * f + 0.3 + s * 0.09, a[2] + dz * f + sz * c * 0.09], [sx * c, s, sz * c]]; }, j % 2 ? white : COL[i].clone().multiplyScalar(0.75), 0, i, 0);
        for (const p of [a, b]) lathe(p[0], p[2], p[1], [[0.2, 0], [0.2, 0.3], [0.001, 0.32]], white, 0, 0, 4);
      }
    });
    const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', pos, 3], ['normal', nor, 3], ['aC', col, 3], ['aG', tag, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); g.setIndex(idx); return g;
  }
  const GEO = new Map(), hw = add(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
    side: THREE.DoubleSide, fog: false, toneMapped: false, uniforms: { ...uL, uLit, uCalled, uT },
    vertexShader: `uniform float uLit[${N}], uCalled[${N}]; uniform float uT; attribute vec3 aC, aG; varying vec3 vC, vN; varying float vL;
      void main(){ int i = int(aG.y + 0.5); float l = uLit[i], k = uCalled[i], chase = 0.5 + 0.5 * sin(aG.z * 3.0 - uT * (1.0 + 9.0 * l));
        vC = aC; vN = normal; vL = aG.x * ((0.62 + 0.3 * chase) * (1.0 + 0.7 * k) + l * (1.2 + 2.0 * chase)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: LIT + 'varying vec3 vC, vN; varying float vL; void main(){ vec3 c = vL > 0.0 ? 1.0 - exp(-(vC + 0.02) * vL * 3.2) : lit(vC, normalize(vN)); gl_FragColor = vec4(c, 1.0);\n#include <encodings_fragment>\n}',
  })));
  // by day it throws a shade along the ground, laid once however many parts cross
  const shade = D.day ? add(new THREE.Mesh(hw.geometry, new THREE.ShaderMaterial({ ...over, depthWrite: true, depthFunc: THREE.LessDepth, side: THREE.DoubleSide, uniforms: { uDir: uL.uDir },
    vertexShader: `uniform vec3 uDir; void main(){ float h = max(0.0, position.y - ${Y0.toFixed(1)}); vec3 p = vec3(position.x - uDir.x / uDir.y * h, ${(Y0 + 0.05).toFixed(2)}, position.z - uDir.z / uDir.y * h); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: 'void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, 0.4); }' })), 2) : null;

  /* ---------------- each ring's light on the ground, its number and flag ---------------- */
  const NR = 12, NA = 48, unit = []; for (let a = 0; a <= NR; a++) for (let b = 0; b <= NA; b++) unit.push(a / NR * Math.cos(b / NA * TAU), a / NR * Math.sin(b / NA * TAU));
  const tri = []; for (let a = 0; a < NR; a++) for (let b = 0; b < NA; b++) { const k = a * (NA + 1) + b; tri.push(k, k + 1, k + NA + 1, k + 1, k + NA + 2, k + NA + 1); }
  const labelTex = T => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const g = cv.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const put = (t, y, px) => { g.font = `800 ${px}px ${FONT}`; g.shadowBlur = 0; g.strokeStyle = D.day ? 'rgba(8,14,20,0.85)' : 'rgba(8,8,20,0.45)'; g.lineWidth = px * 0.14; g.strokeText(t, 128, y); if (!D.day) { g.shadowColor = T.color; g.shadowBlur = 18; } g.fillStyle = T.color; g.fillText(t, 128, y); };
    put(String(T.yd), T.hoop ? 54 : 66, 84); if (T.hoop) put('HOOP', 108, 34); const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return t; };
  const rings = TARGETS.map(T => {
    const u = { uC: { value: lin(T.color) }, uT, uLit: { value: 0 }, uCalled: { value: 0 }, uR: { value: 8 }, uFlash: { value: 0 }, uDay: { value: D.day || 0 } }, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(unit.length / 2 * 3), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(unit, 2)); g.setIndex(tri);
    const disc = add(new THREE.Mesh(g, new THREE.ShaderMaterial({ ...over, side: THREE.DoubleSide, uniforms: u,
      vertexShader: 'varying vec2 vQ; void main(){ vQ = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vQ; uniform vec3 uC; uniform float uT, uLit, uCalled, uR, uFlash, uDay;
        void main(){ float r = length(vQ) * uR * 1.35, in1 = 1.0 - smoothstep(uR - 0.5, uR, r), in2 = 1.0 - smoothstep(uR * ${BULL_FRAC} - 0.3, uR * ${BULL_FRAC}, r), edge = 1.0 - smoothstep(0.8, 1.0, length(vQ));
          float halo = (exp(-abs(r - uR) / (mix(0.9, 0.35, uDay) + 2.0 * uLit)) + 0.7 * exp(-abs(r - uR * ${BULL_FRAC}) / (mix(0.6, 0.25, uDay) + uLit))) * edge;
          float k = in1 * (0.035 * (1.0 - uDay) + 0.22 * uLit + 0.05 * uCalled) + in2 * (0.05 * (1.0 - uDay) + 0.4 * uLit + 0.05 * uCalled) + halo * (mix(0.17, 0.3, uDay) + 0.5 * uLit + 0.14 * uCalled) + uFlash * (1.0 - smoothstep(0.0, uR, r)) * 1.2;
          float a = uDay * min(0.85, k * 1.6); gl_FragColor = vec4(uC * mix(k, a, uDay), a);\n#include <encodings_fragment>\n}` })), 1);
    const far = Math.hypot(T.px, T.pz - 4), lbl = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex(T), depthWrite: false, transparent: true, toneMapped: false, fog: false })); lbl.scale.set(far * 0.06, far * 0.03, 1); lbl.renderOrder = 4; scene.add(lbl);
    return { T, disc, u, lbl, far, lit: 0, flash: 0, r: 8 };
  });
  const FW = 1.75, FH = 1.1, flags = (() => { const p = [], c = [], f = [], ix = []; TARGETS.forEach((T, i) => { const b = p.length / 3; for (let a = 0; a <= 8; a++) for (let q = 0; q < 2; q++) { p.push(T.px + 0.05, 0, T.pz); c.push(COL[i].r, COL[i].g, COL[i].b); f.push(a / 8, q, i); } for (let a = 0; a < 8; a++) { const k = b + a * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } });
    const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', p], ['aC', c], ['aF', f]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); g.setIndex(ix);
    return add(new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, toneMapped: false, uniforms: { ...uL, uT },
      vertexShader: `uniform float uT; attribute vec3 aC, aF; varying vec3 vC; varying float vS; void main(){ float w = aF.x * 5.2 - uT * 4.4 + aF.z * 1.7; vec3 p = position; p.x += aF.x * ${FW}; p.z += 0.17 * sin(w) * aF.x; p.y += 3.05 + aF.y * ${FH} - 0.12 * aF.x * aF.x + 0.05 * sin(w * 0.7) * aF.x; vC = aC; vS = 0.86 + 0.22 * cos(w) * min(1.0, aF.x * 3.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: LIT + `varying vec3 vC; varying float vS; void main(){ gl_FragColor = vec4(min(vec3(1.0), (lit(vC, vec3(-0.3, 0.3, 0.9)) + vC * ${D.day ? '0.35' : '0.55'}) * vS), 1.0);\n#include <encodings_fragment>\n}` }))); })();
  // the called ring's beam
  const beam = add(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.5, 70, 16, 1, true), new THREE.ShaderMaterial({ ...over, side: THREE.DoubleSide, uniforms: { uC: { value: new THREE.Color() }, uT, uA: { value: 0 } },
    vertexShader: 'varying float vY; void main(){ vY = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying float vY; uniform vec3 uC; uniform float uT, uA; void main(){ float k = uA * (0.75 + 0.25 * sin(vY * 30.0 - uT * 4.0)) * pow(1.0 - vY, 2.2); gl_FragColor = vec4(uC * k * ${D.day ? '0.45' : '0.13'}, k * ${D.day ? '0.35' : '0.0'});\n#include <encodings_fragment>\n}` })), 3); beam.visible = false;

  let diffNow = H.DIFFICULTIES[0], called = -1;
  function setRings(diff) {
    diffNow = diff; if (!GEO.has(diff.id)) GEO.set(diff.id, hardware(diff)); hw.geometry = GEO.get(diff.id); if (shade) shade.geometry = hw.geometry;
    for (const o of rings) {
      const r = o.r = o.u.uR.value = ringR(o.T, diff), p = o.disc.geometry.attributes.position, gy = groundAt(o.T.px, o.T.pz);
      for (let i = 0; i < p.count; i++) { const x = o.T.px + unit[i * 2] * r * 1.35, z = o.T.pz - unit[i * 2 + 1] * r * 1.35; p.setXYZ(i, x, groundAt(x, z) + 0.05, z); } p.needsUpdate = true;
      o.lbl.position.set(o.T.px, gy + 4.6 + o.far * 0.018, o.T.pz);
    }
    const f = flags.geometry.attributes; for (let i = 0; i < f.position.count; i++) { const T = TARGETS[f.aF.getZ(i)]; f.position.setY(i, groundAt(T.px, T.pz)); } f.position.needsUpdate = true;
  }
  function setCalled(i) { called = i; const T = TARGETS[i]; beam.visible = !!T; if (T) { const s = 0.5 + Math.hypot(T.px, T.pz - 4) / 110; beam.scale.set(s, 1, s); beam.position.set(T.px, groundAt(T.px, T.pz) + 35, T.pz); beam.material.uniforms.uC.value.copy(COL[i]); } }

  /* ---------------- sparkles, and where each ball came down this call ---------------- */
  const glow = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [a, b] of [[0, 1], [0.18, 0.55], [0.5, 0.12], [1, 0]]) gr.addColorStop(a, `rgba(255,255,255,${b})`); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();
  const bursts = [], marks = [], blend = D.day ? THREE.NormalBlending : THREE.AdditiveBlending;
  function sparkle(x, y, z, color, n = 90, spread = 4) {
    const pos = new Float32Array(n * 3), vel = [];
    for (let i = 0; i < n; i++) { const a = R() * TAU, rr = Math.sqrt(R()) * spread; pos.set([x + Math.cos(a) * rr, y + 0.3, z + Math.sin(a) * rr], i * 3); vel.push([Math.cos(a) * (1 + R() * 3), 5 + R() * 9, Math.sin(a) * (1 + R() * 3)]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const p = add(new THREE.Points(g, new THREE.PointsMaterial({ map: glow, color, size: D.day ? 1.2 : 0.9, transparent: true, depthWrite: false, blending: blend, toneMapped: false, fog: false })), 5); bursts.push({ p, vel, t: 0, y });
  }
  function lightRing(i, { bull = false } = {}) {
    const o = rings[i]; if (!o) return; o.lit = 3.2; o.flash = 1; const y = groundAt(o.T.px, o.T.pz);
    sparkle(o.T.px, y, o.T.pz, o.T.color, bull ? 160 : 90, o.r * 0.8); if (bull) sparkle(o.T.px, y, o.T.pz, 0xffe9a0, 80, o.r * 0.3);
  }
  function markLanding(x, z, color = 0xffffff) {
    const e = 0.5, n = new THREE.Vector3(groundAt(x - e, z) - groundAt(x + e, z), 2 * e, groundAt(x, z - e) - groundAt(x, z + e)).normalize(), y = groundAt(x, z), Z = new THREE.Vector3(0, 0, 1);
    for (const [g, dot] of [[new THREE.RingGeometry(0.55, 0.85, 28), 0], [new THREE.CircleGeometry(0.3, 16), 1]]) { const m = add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: blend, toneMapped: false, fog: false, side: THREE.DoubleSide })), 3); m.quaternion.setFromUnitVectors(Z, n); m.position.set(x, y, z).addScaledVector(n, 0.07 + dot * 0.01); m.userData.t = 0; m.userData.dot = !!dot; marks.push(m); }
  }
  function clearMarks() { while (marks.length) { const m = marks.pop(); scene.remove(m); m.geometry.dispose(); m.material.dispose(); } }

  /* ---------------- the net, and the board that shows the call ---------------- */
  const net = (() => { const p = [], n = 16, Z = [0, 0.42, 0.85, 1.25, 1.6], W = [1, 0.86, 0.74, 0.64, 0.6], r = HOOP.r; for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) for (const s of [0.5, -0.5]) { const a = (i + 0.5 * (k % 2)) / n * TAU, b = (i + 0.5 * (k % 2) + s) / n * TAU; p.push(r * W[k] * Math.cos(a), -Z[k], r * W[k] * Math.sin(a), r * W[k + 1] * Math.cos(b), -Z[k + 1], r * W[k + 1] * Math.sin(b)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const m = add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xf2f2f2, toneMapped: false, fog: false }))); m.position.set(HOOP.x, HOOP.y, HOOP.z); return m; })();
  let netKick = 0;
  const S = D.board, cv = document.createElement('canvas'); cv.width = 1024; cv.height = 564; const bt = new THREE.CanvasTexture(cv); bt.encoding = THREE.sRGBEncoding; bt.anisotropy = 8;
  const face = add(new THREE.Mesh(new THREE.PlaneGeometry(S.w, S.h), new THREE.MeshBasicMaterial({ map: bt, toneMapped: false, fog: false }))); face.rotation.y = S.yaw;
  function setBoard({ yd = '', color = '#ffb43a', shape = '', height = '', status = '', rows = [] } = {}) {
    const g = cv.getContext('2d'), W = 1024, HH = 564; g.fillStyle = '#07080a'; g.fillRect(0, 0, W, HH); g.fillStyle = 'rgba(255,170,60,0.05)'; for (let y = 6; y < HH; y += 12) for (let x = 6; x < W; x += 12) g.fillRect(x, y, 5, 5);
    const led = (t, x, y, px, c = '#ffb43a', al = 'center', most = 0) => { g.font = `700 ${px}px ${FONT}`; g.textAlign = al; g.textBaseline = 'middle'; g.shadowColor = c; g.shadowBlur = px * 0.3; g.fillStyle = c; g.fillText(t, x, y, most || undefined); g.shadowBlur = 0; };
    led('TARGET', 180, 52, 44, '#ff5a3a'); led('SHAPE', 520, 52, 44, '#ff5a3a'); led('HEIGHT', 850, 52, 44, '#ff5a3a');
    led(String(yd), 180, 160, 150, color); led(shape.toUpperCase(), 520, 160, 104, '#ffb43a', 'center', 330); led(height.toUpperCase(), 850, 160, 104, '#ffb43a', 'center', 300); led(status.toUpperCase(), W / 2, 288, 60, '#ffe08a', 'center', 980);
    const many = rows.length > 2; rows.slice(0, 4).forEach((r, i) => { const x = many ? (i % 2 ? 540 : 40) : 60, y = many ? 390 + (i >> 1) * 96 : 388 + i * 96, px = many ? 50 : 66, st = many ? 42 : 60, x0 = many ? x + 250 : W - 60 - st * r.word.length + st / 2;
      led(r.name.toUpperCase().slice(0, 12), x, y, px, r.cur ? '#ffe08a' : '#c88a3a', 'left', many ? 215 : 520); [...r.word].forEach((ch, k) => led(ch, x0 + k * st, y, px, k < r.letters ? '#ff3a2a' : '#4a3826')); });
    bt.needsUpdate = true;
  }

  const ctx = { scene, add, over, plate, sunDir, uL, LIT, uT, lin, groundAt, camera, glow, EYES, eye };
  let more = {};
  const ready = Promise.all([landOf(D.place).then(f => { land = f; }), plate.ready]).then(async () => {
    face.position.set(S.x, S.y == null ? groundAt(S.x, S.z) + S.up : S.y, S.z);
    GEO.clear(); setRings(diffNow); setCalled(called); more = (D.build && await D.build(ctx)) || {};
  });
  // the review tools' wide view is the tee's: the place is only whole from there
  const wide = {}; for (const k of ['pos', 'look']) Object.defineProperty(wide, k, { enumerable: true, get: () => { const p = camera.position, d = camera.getWorldDirection(new THREE.Vector3()); return k === 'pos' ? p.toArray() : p.clone().addScaledVector(d, 100).toArray(); } });

  return {
    renderer, scene, camera, sunDir, ready, wide, eye, groundAt, surfaceAt, aimShadows() {}, rings, setRings, setCalled, lightRing, sparkle, markLanding, clearMarks, setBoard, mapPaint: D.mapPaint || null,
    swish() { netKick = 1; sparkle(HOOP.x, HOOP.y - 1, HOOP.z, 0xff8a2a, 140, 1.5); },
    animate(clock, dt) {
      uT.value = clock % 3600; plate.tick(clock);
      rings.forEach((o, i) => {
        o.lit = Math.max(0, o.lit - dt); o.flash = Math.max(0, o.flash - dt * 2.2); uLit.value[i] = o.u.uLit.value = Math.min(1, o.lit / 0.8); o.u.uFlash.value = o.flash;
        o.u.uCalled.value += ((i === called ? 1 : 0) - o.u.uCalled.value) * Math.min(1, dt * 4); uCalled.value[i] = o.u.uCalled.value;
      });
      if (beam.visible) beam.material.uniforms.uA.value = 0.55 + 0.45 * Math.max(uLit.value[called], 0.3 + 0.2 * Math.sin(clock * 3));
      for (let k = bursts.length - 1; k >= 0; k--) {
        const b = bursts[k]; b.t += dt; const P = b.p.geometry.attributes.position;
        for (let i = 0; i < b.vel.length; i++) { const v = b.vel[i]; v[1] -= 9 * dt; P.array[i * 3] += v[0] * dt; P.array[i * 3 + 1] = Math.max(b.y + 0.05, P.array[i * 3 + 1] + v[1] * dt); P.array[i * 3 + 2] += v[2] * dt; }
        P.needsUpdate = true; b.p.material.opacity = Math.max(0, 1 - b.t / 1.7);
        if (b.t > 1.7) { scene.remove(b.p); b.p.geometry.dispose(); b.p.material.dispose(); bursts.splice(k, 1); }
      }
      for (const m of marks) { m.userData.t += dt; if (!m.userData.dot) m.scale.setScalar(1 + Math.min(1, m.userData.t * 3) * 1.4); }
      netKick = Math.max(0, netKick - dt * 0.8); net.scale.set(1 + 0.15 * netKick * Math.sin(clock * 20), 1 - 0.25 * netKick, 1 + 0.15 * netKick * Math.cos(clock * 17));
      if (more.animate) more.animate(clock, dt);
    },
  };
}
