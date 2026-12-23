// On a Roll: what its three scenes share (22 December 2026, Rhys: the mini game scenes place first, props too, as Shape
// It, Cannon Duel, Trouble Shooters and Photo Finish). The camera never moves, so each place is modelled from one cause
// (tools/minigames/on-a-roll/bake/, README there), rendered once for each eye the game has (behind the ball, and the
// projector's eye over it) and shown by src/world/plate.js. A picture has every ring dark; the ring that counts and the
// next one are laid over it from two more (roll_<place>_lit, _next: seven tiles each, roll.json says where). The big
// ball is live, in the light the bake measured where it rolls (_light), and the plate's shader gives the place what it
// does to it: the shade under it and beside it, its reflection, the groove it leaves, the aim marks.
//
//   const T = await createRollPlates(container, { place, sun, ao, shade, reflect, track, light, glow, blaze, plate })
//   T.big(object)       the live ball (its middle at the object's origin), T.lit(col glsl) a material's shader head
//   return T.finish({ land, thud, mapLook, roll, reset, tick })      the world the page plays in
//
// Everything is in the ledge's own frame, the ball at the origin and the pit ahead (-z). The rings are laid out the
// same turned round (TWIN in roll-logic.js), so the far ledge looks at the same pictures; only the field is turned.

import { createDuelStage } from './duel-stage.js';
import { createPlate } from '../../world/plate.js';
import { screenFit } from '../../prefs.js';
import { MID, R, RINGS, TWIN, DROP, heightAt, centreAt, toField, toSeat } from '../roll-logic.js';

// where the pictures were taken from (bake/rl.py `eyecam`): the page's stance (back 4.5, up 1.6, ballAt 0.8, 34 degrees)
const T17 = Math.tan(17 * Math.PI / 180);
export const ROLL_EYES = {
  wide: { at: [0, 1.651, 4.5], pitch: 9.18 * Math.PI / 180, span: [-2.5 * T17, 2.5 * T17, -T17, T17] },
  screen: { at: [0, 1.651, 0], pitch: 0, span: [-0.585 * 2560 / 1498, 0.585 * 2560 / 1498, -0.7, 0.47] },
};
if (screenFit()) document.documentElement.classList.add('roll-screen');   // on-a-roll.html: the prompt keeps off the rings
const DIR = 'assets/plates/', load = (u, o = {}) => new Promise((ok, no) => new THREE.TextureLoader().load(DIR + u, t => { t.generateMipmaps = false; t.premultiplyAlpha = false; t.minFilter = THREE.LinearFilter; ok(Object.assign(t, o)); }, undefined, no));
export const NEAREST = { minFilter: 1003, magFilter: 1003 };   // THREE.NearestFilter
const v3 = a => new THREE.Vector3(...a), cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return new THREE.CanvasTexture(c); };

export async function createRollPlates(container, o) {
  const st = createDuelStage(container, { far: 20000 }), { scene, camera, renderer } = st; renderer.shadowMap.enabled = false;
  scene.add(new THREE.HemisphereLight(o.light[0], o.light[1], o.light[2])); const key = new THREE.DirectionalLight(o.light[3], o.light[4]); key.position.set(...o.sun).multiplyScalar(100); scene.add(key); st.sunDir.set(o.sun[0] * 0.5, 1, o.sun[2] * 0.5).normalize();
  const eye = screenFit() ? 'screen' : 'wide', n0 = 'roll_' + o.place;
  const [meta, litC, litZ, nextC, nextZ, lightT] = await Promise.all([fetch(DIR + 'roll.json').then(r => r.json()), load(`${n0}_lit_${eye}.webp`), load(`${n0}_lit_${eye}_z.png`, NEAREST), load(`${n0}_next_${eye}.webp`), load(`${n0}_next_${eye}_z.png`, NEAREST), load(`${n0}_light.webp`)]);
  const tiles = meta[o.place][eye];

  /* ---------- the groove the ball leaves, and where balls came down: a picture of the pit from above, in the field's own frame ---------- */
  const TW = 230, trackT = cv(512, 512, (k, w) => { k.fillStyle = '#000'; k.fillRect(0, 0, w, w); }), tk = trackT.image.getContext('2d'); trackT.generateMipmaps = false; trackT.minFilter = THREE.LinearFilter;
  const tp = (x, d) => [(x / TW + 0.5) * 512, ((MID - d) / TW + 0.5) * 512]; let last = null, dirty = false;
  function press(x, d, r, v) { const [px, py] = tp(x, d), q = r / TW * 512, g = tk.createRadialGradient(px, py, 0, px, py, q), c = Math.round(v * 255); g.addColorStop(0, `rgb(${c},${c},${c})`); g.addColorStop(0.55, `rgb(${c * 0.86 | 0},${c * 0.86 | 0},${c * 0.86 | 0})`); g.addColorStop(1, '#000'); tk.globalCompositeOperation = 'lighten'; tk.fillStyle = g; tk.fillRect(px - q, py - q, q * 2, q * 2); dirty = true; }

  /* ---------- the place ---------- */
  const U = {
    uL: { value: litC, glsl: 'uniform sampler2D uL;' }, uLz: { value: litZ, glsl: 'uniform sampler2D uLz;' }, uN: { value: nextC, glsl: 'uniform sampler2D uN;' }, uNz: { value: nextZ, glsl: 'uniform sampler2D uNz;' },
    uLb: { value: new THREE.Vector4(), glsl: 'uniform vec4 uLb;' }, uLu: { value: new THREE.Vector4(), glsl: 'uniform vec4 uLu;' }, uNb: { value: new THREE.Vector4(), glsl: 'uniform vec4 uNb;' }, uNu: { value: new THREE.Vector4(), glsl: 'uniform vec4 uNu;' },
    uOn: { value: new THREE.Vector3(0, 0, 0), glsl: 'uniform vec3 uOn;' },                                // how lit the ring that counts is, the next, and a flare when it is made
    uB: { value: new THREE.Vector4(0, 0, -MID, 1), glsl: 'uniform vec4 uB;' },                          // the ball: its middle, and 0 while it isn't there
    uSun: { value: v3(o.sun).normalize(), glsl: 'uniform vec3 uSun;' }, uSh: { value: v3([o.ao, o.shade, o.reflect || 0]), glsl: 'uniform vec3 uSh;' },
    uT: { value: trackT, glsl: 'uniform sampler2D uT;' }, uTr: { value: new THREE.Vector4(1 / TW, 1, o.track ? o.track[0] : 0, o.track ? o.track[1] : 0), glsl: 'uniform vec4 uTr;' },   // z: how dark, w: how deep it is lit
    uA: { value: new THREE.Vector4(0, 0, 38, 0), glsl: 'uniform vec4 uA;' }, uAe: { value: o.aimEdge || 0, glsl: 'uniform float uAe;' },   // aim x, z, the reach, 1 a landing spot and the reach, 2 the reach alone
    uLc: { value: v3([0, -DROP, -MID]), glsl: 'uniform vec3 uLc;' },
    ...(o.uniforms || {}),
  };
  const plate = createPlate(n0, { eye, eyes: ROLL_EYES, uniforms: U, glsl: `
    vec2 tq; vec4 tc; float ta, tz; vec3 te;
    ${['L', 'N'].map((s, i) => `tq = (q - u${s}b.xz) / (u${s}b.yw - u${s}b.xz);
    if (uOn.${'xy'[i]} > 0.0 && past <= 0.0 && tq.x > 0.0 && tq.x < 1.0 && tq.y > 0.0 && tq.y < 1.0) {
      vec2 tu = mix(u${s}u.xz, u${s}u.yw, tq);
      ${i === 0 && o.blaze ? `float up = (uAt + d * (z / f)).y; vec3 gp = uLc; float fl = pn(vec2(q.x * 260.0, q.y * 150.0 - uTime * 2.6)) - 0.5; vec4 fk = texture2D(uLz, tu + vec2(fl * 0.0035, 0.0)); if (floor(fk.b * 255.0 + 0.5) == 6.0) tu.x += fl * 0.0035;` : ''}
      tc = texture2D(u${s}, tu); te = texture2D(u${s}z, tu).rgb * 255.0; ta = tc.a * uOn.${'xy'[i]}; tc.rgb = pow(tc.rgb, vec3(2.2));
      ${i === 0 ? (o.blaze ? 'tc.rgb *= 0.95 + 0.07 * sin(uTime * 7.0) * sin(uTime * 11.3) + uOn.z * 0.7;' : 'tc.rgb *= 1.0 + uOn.z * 0.8;') : ''}
      ${i === 0 && o.pulse ? `tc.rgb = mix(tc.rgb, tc.rgb * (1.0 + ${o.pulse} * sin(uTime * 3.2)), tc.a);` : ''}
      col = mix(col, tc.rgb, ta); if (tc.a > 0.5 && uOn.${'xy'[i]} > 0.5) { tz = exp2((te.r * 256.0 + te.g) / 65535.0 * 15.0) * 0.5; if (tz < 4000.0) { z = tz; P = uAt + d * (z / f); } }
    }`).join('\n')}
    if (z > 20.0 && P.y < 1.0 && z < 420.0) {
      if (uTr.z > 0.0) {   // the groove, lit across
        vec2 tp = vec2(P.x * uTr.x * uTr.y + 0.5, (P.z + ${MID.toFixed(3)}) * uTr.x * uTr.y + 0.5); tp.y = 1.0 - tp.y;
        if (tp.x > 0.0 && tp.x < 1.0 && tp.y > 0.0 && tp.y < 1.0 && P.y < 0.0) { float e = 1.0 / 190.0, h = texture2D(uT, tp).r, hx = texture2D(uT, tp + vec2(e * uTr.y, 0.0)).r - texture2D(uT, tp - vec2(e * uTr.y, 0.0)).r, hz = texture2D(uT, tp - vec2(0.0, e * uTr.y)).r - texture2D(uT, tp + vec2(0.0, e * uTr.y)).r;
          float grain = pn(P.xz * 1.7) * 0.5 + pn(P.xz * 4.1) * 0.5; h *= 0.72 + 0.5 * grain; float fl = 1.0 - smoothstep(0.5, 1.1, P.y + ${DROP.toFixed(1)}); fl = max(fl, step(62.0, abs(P.z + ${MID.toFixed(3)})) + step(78.0, abs(P.x))); fl = min(fl, 1.0); h *= fl; hx *= fl; hz *= fl; col *= (vec3(1.0) - uTr.z * h * vec3(${o.trackTint || '1.0, 1.0, 1.0'})) * (1.0 + uTr.w * clamp(dot(vec2(hx, hz), normalize(uSun.xz)), -0.6, 0.6)); }
      }
      if (uB.w > 0.0) {
        vec3 v = uB.xyz - P; float dd = max(length(v), ${(R * 0.98).toFixed(2)}), al = dot(v, uSun), off = length(v - uSun * al), rr = ${R.toFixed(1)} * uB.w;
        col *= 1.0 - uSh.x * min(1.0, rr * rr / (dd * dd) * clamp(v.y / dd + 0.12, 0.0, 1.0) * 1.1);
        if (al > 0.0) col *= 1.0 - uSh.y * (1.0 - smoothstep(rr * 0.78, rr * 1.16, off)) * smoothstep(2.0, 0.0, P.y + ${(DROP * 0.35).toFixed(1)});
        if (uSh.z > 0.0 && P.y < ${(-DROP + 1.2).toFixed(2)}) { vec3 rd = reflect(d, vec3(0, 1, 0)); float b = dot(v, rd), h2 = dot(v, v) - b * b; if (b > 0.0 && h2 < rr * rr) { float k = sqrt(max(0.0, 1.0 - h2 / (rr * rr))); vec3 rn = normalize(P + rd * (b - rr * k) - uB.xyz); col = mix(col, vec3(0.10, 0.09, 0.14) * (0.5 + 0.9 * max(0.0, rn.y)) + col * 0.35, uSh.z * smoothstep(0.0, 0.35, k)); } }
      }
      if (uA.w > 0.0) {
        // on the floor itself, not on what stands on it: where the look meets the flat of the pit, unless something nearer hides it
        float ft = (uAt.y + ${DROP.toFixed(1)}) / max(1e-4, -d.y); vec3 F = uAt + d * ft; float on = 1.0; if (d.y < 0.0 && abs(F.x) < 78.0 && abs(F.z + ${MID.toFixed(3)}) < 62.0) on = smoothstep(${o.aimOver || '0.93, 0.96'}, z / f / ft); else F = P;
        float aa = max(0.09, z * 0.0012), gz = aa / max(0.08, abs(d.y)), r1 = length(F.xz - uA.xy), r2 = length(F.xz - uB.xz), an = atan(F.z - uB.z, F.x - uB.x); float gw = mix(aa, gz, abs(normalize(F.xz - uA.xy + 1e-3).y)), gw2 = mix(aa, gz, abs(normalize(F.xz - uB.xz + 1e-3).y));
        float m1 = uA.w < 1.5 ? on * (1.0 - smoothstep(0.75, 0.75 + gw, abs(r1 - 2.9))) : 0.0, dash = on * smoothstep(0.02, 0.05, fract(an * 5.7296)) * (1.0 - smoothstep(0.55, 0.58, fract(an * 5.7296))), m2 = (1.0 - smoothstep(0.45, 0.45 + gw2, abs(r2 - uA.z))) * dash;
        float e1 = uA.w < 1.5 ? on * (1.0 - smoothstep(1.25, 1.25 + gw, abs(r1 - 2.9))) : 0.0, e2 = (1.0 - smoothstep(0.85, 0.85 + gw2, abs(r2 - uA.z))) * dash;
        col = mix(col, col * 0.18, uAe * max(e1, e2)); col = mix(col, vec3(1.0, 0.66, 0.05), max(m1 * 0.95, m2 * 0.8));
      }
    }
    ${o.glsl || ''}` });
  scene.add(plate.mesh); await plate.ready;

  /* ---------- what the big ball's own shaders share: the light measured in the pit, and the glow of the lit ring ---------- */
  const shared = { uTime: { value: 0 }, uLight: { value: lightT }, uLc: U.uLc, uGl: { value: v3(o.glow || [0, 0, 0]) }, uGk: { value: 0 } };
  const head = `uniform sampler2D uLight; uniform vec3 uLc, uGl; uniform float uGk, uTime;
    vec3 litBy(vec3 n){ vec2 q = n.z >= 0.0 ? n.xy : normalize(n.xy + 1e-4); return pow(texture2D(uLight, q * 0.48 + 0.5).rgb, vec3(2.2)) * 1.3; }
    vec3 warm(vec3 p, vec3 n){ vec3 l = uLc - p; float r = length(l); return uGl * uGk * max(0.0, dot(n, l / r) + 0.25) * 420.0 / (r * r + 160.0); }
    float h3(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
    float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
  const VS = 'varying vec3 vN, vW, vO; varying vec2 vUv; void main(){ vUv = uv; vO = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }';
  const material = (frag, m = {}) => new THREE.ShaderMaterial({ toneMapped: false, fog: false, ...m, uniforms: { ...shared, ...(m.uniforms || {}) }, vertexShader: m.vertexShader || VS, fragmentShader: `varying vec3 vN, vW, vO; varying vec2 vUv; ${head}\n${frag}` });
  // a mesh the bake wrote (rl.py `export`): corners, a direction each, a colour
  async function meshOf(name, mat) {
    const b = await (await fetch(DIR + name)).arrayBuffer(), n = new DataView(b).getUint32(0, true), g = new THREE.BufferGeometry(), p = new Float32Array(new Int16Array(b, 4, n * 3)); for (let i = 0; i < p.length; i++) p[i] /= 200;
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, 4 + n * 6, n * 3), 3, true)); return new THREE.Mesh(g, mat);
  }

  /* ---------- soft puffs, sparks ---------- */
  const PUFF = [0, 1, 2].map(k => cv(128, 128, (c, w) => { const h = i => { const s = Math.sin(i * 91.7 + k * 37.1) * 43758.5; return s - Math.floor(s); }; for (let i = 0; i < 46; i++) { const a = h(i) * 6.283, r = Math.sqrt(h(i + 60)) * 34, x = w / 2 + Math.cos(a) * r, y = w / 2 + Math.sin(a) * r * 0.85, q = 12 + h(i + 120) * 17, l = Math.round(165 + 90 * (1 - y / w)), g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, `rgba(${l},${l},${l},0.26)`); g.addColorStop(1, `rgba(${l},${l},${l},0)`); c.fillStyle = g; c.fillRect(0, 0, w, w); } }));
  const puffs = [];
  function puff(x, y, z, hex, n, r, rise) { for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: PUFF[i % 3], color: hex, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false, rotation: Math.random() * 6 })); s.position.set(x + (Math.random() - 0.5) * r * 1.8, y + Math.random() * r, z + (Math.random() - 0.5) * r); s.scale.setScalar(r * (1.2 + Math.random())); scene.add(s); puffs.push({ s, t: 0, k: 0.7 + Math.random() * 0.5, v: [(Math.random() - 0.5) * r * 1.6, rise * (0.5 + Math.random()), (Math.random() - 0.5) * r] }); } }

  // the stage's sparks are plain squares: round and soft here, and smaller
  const dot = cv(32, 32, k => { const g = k.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(0.35, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = g; k.fillRect(0, 0, 32, 32); });
  scene.traverse(q => { if (q.isPoints) { q.material.map = dot; q.material.needsUpdate = true; } });

  /* ---------- the ball, the rings, the aim, the seats ---------- */
  let big = null, H = {}, bx = 0, bd = MID, pop = 0, seat = 0, live = 0, next = -1; const at = (x, y, d) => { const [X, Z] = toSeat(seat, x, d); return new THREE.Vector3(X, y, Z); };
  function place() { big.position.copy(at(bx, centreAt(bx, bd), bd)); U.uB.value.set(big.position.x, big.position.y, big.position.z, U.uB.value.w); }
  function ball(x, d) {
    const dx = x - bx, dd = d - bd, m = Math.hypot(dx, dd); bx = x; bd = d; place();
    if (m > 1e-4 && H.roll) { const s = seat ? -1 : 1; H.roll(dx * s, -dd * s, m); }
    if (o.track && (!last || Math.hypot(last[0] - x, last[1] - d) > 0.9)) { press(x, d, o.track[2], 0.9); last = [x, d]; }
  }
  function back(x, d, quiet = false) { tk.globalCompositeOperation = 'source-over'; tk.fillStyle = '#000'; tk.fillRect(0, 0, 512, 512); dirty = true; last = null; bx = x; bd = d; place(); if (H.reset) H.reset(); pop = quiet ? 0 : 1; if (quiet) big.scale.setScalar(1); if (o.track) press(x, d, o.track[2], 0.9); }
  function tile(b, u, k) { const q = tiles[b === U.uLb ? 'lit' : 'next'][k]; b.value.set(...q.slice(0, 4)); u.value.set(...q.slice(4)); const L = RINGS[k]; if (b === U.uLb) U.uLc.value.set(L.x, -DROP + 2.5, -L.d); }
  const seen = k => (seat ? TWIN[k] : k);
  function rings(a, b) { if (a !== live) U.uOn.value.x = 0.001; if (b !== next) U.uOn.value.y = 0.001; live = a; next = b; tile(U.uLb, U.uLu, seen(a)); if (b >= 0 && b !== a) tile(U.uNb, U.uNu, seen(b)); else U.uOn.value.y = 0; }
  function ring(k) { const L = RINGS[k], p = at(L.x, -DROP + 6, L.d); U.uOn.value.z = 1; st.burst(p.x, p.y, p.z, o.ringBurst || 0xffb45a, 6, 22); }
  function setSeat(k) { if (k === seat) return; seat = k; U.uTr.value.y = k ? -1 : 1; place(); if (next >= 0) { tile(U.uLb, U.uLu, seen(live)); if (next !== live) tile(U.uNb, U.uNu, seen(next)); } if (H.seat) H.seat(k); }
  function aim(x, d, r, kind) { if (x == null) { U.uA.value.w = 0; return; } const [X, Z] = toSeat(seat, x, d); U.uA.value.set(X, Z, r, kind === 'hit' ? 2 : 1); }
  function animate(t, dt) {
    plate.tick(t); shared.uTime.value = t % 3600; if (dirty) { trackT.needsUpdate = true; dirty = false; }
    const v = U.uOn.value; if (v.x > 0) v.x = Math.min(1, v.x + dt * 1.8); if (v.y > 0) v.y = Math.min(1, v.y + dt * 1.8); v.z = Math.max(0, v.z - dt * 0.8); shared.uGk.value = v.x * (1 + v.z) * (o.blaze ? 0.93 + 0.07 * Math.sin(t * 7) * Math.sin(t * 11.3) : 1);
    if (pop > 0) { pop = Math.max(0, pop - dt * 2.2); const s = 1 - pop * 0.8 + Math.sin((1 - pop) * Math.PI) * 0.08; big.scale.setScalar(s); U.uB.value.w = Math.min(1, s); } else U.uB.value.w = big.visible ? 1 : 0;
    for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.t += dt * p.k; const q = p.s.position; q.x += p.v[0] * dt; q.y += (p.v[1] - p.t * 6) * dt; q.z += p.v[2] * dt; p.s.scale.multiplyScalar(1 + dt * 0.8); p.s.material.opacity = Math.min(1, p.t * 12) * Math.max(0, 1 - p.t) * 0.85; if (p.t >= 1) { scene.remove(p.s); p.s.material.dispose(); puffs.splice(i, 1); } }
    if (H.tick) H.tick(t, dt, big); st.tick(dt);
  }
  // the review tools' wide view is the tee's: the place is only whole from there
  const wide = {}; for (const k of ['pos', 'look']) Object.defineProperty(wide, k, { enumerable: true, get: () => { const p = camera.position, d = camera.getWorldDirection(new THREE.Vector3()); return k === 'pos' ? p.toArray() : p.clone().addScaledVector(d, 100).toArray(); } });
  return {
    st, scene, camera, U, plate, eye, material, meshOf, puff, at, press, load, shared,
    puffAt(x, d, up, hex, n, r, rise) { const p = at(x, heightAt(x, d) + up, d); puff(p.x, p.y, p.z, hex, n, r, rise); },
    sparks(x, y, d, hex, size, speed) { const p = at(x, y, d); st.burst(p.x, p.y, p.z, hex, size, speed); },
    big(q) { big = q; scene.add(q); },
    finish(h) { H = h; back(RINGS[0].x, RINGS[0].d, true); rings(1, 2); U.uOn.value.set(1, 1, 0); return { renderer, scene, camera, sunDir: st.sunDir, aimShadows() {}, surfaceAt: () => 'fairway', groundAt: (x, z) => { const [X, D] = toField(seat, x, z); return heightAt(X, D); }, setSeat, rings, ball, back, aim, ring, animate, wide, st, place: o.place, land: h.land, thud: h.thud, mapLook: h.mapLook }; },
  };
}
