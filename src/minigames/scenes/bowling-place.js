// Golf Bowling's two places since 22 December 2026 (Rhys: "landform first" for the mini games' scenes, the props too; he
// saw both first and picked: build both). Each is modelled from one cause and lit offline
// (tools/minigames/golf-bowling/bake/, README there) and shown as pictures with their depth, as the other mini games are.
//
//   room   Saturday morning: a kid has turned the bedroom into a bowling alley with everything in reach.
//   neon   Starlite Lanes: the interstate passed a desert town by, so it laid old alley boards down its dead main street
//          and lit the biggest lane in the desert to make cars stop. Dusk, just after rain.
//
// Look only: the lanes, the pins, the rules and the scores are bowling-logic.js's. As in Tumble Tower the camera moves:
// there is a picture from the tee and one a lane from in front of the pins, and on the way each is also a relief, its own
// depth pulled out into a surface, so the camera flies down the lane while one dissolves into the other. The tee's
// picture is the 110 yd lane's; what another lane has different (the deck, the marks, the bumpers) is laid over it.
//
// The pins, the ball, the sweep and the train are live. They are lit by the bake's own light from among the pins, its
// sun or lamps, and put on the same film (film.png, read off Blender), so they match the pictures. In the wet street the
// pins stand on their own reflections.
//
//   const world = await createBowling(container, 'room' | 'neon')
//   await world.preload([lanes in yards])     fetch what those lanes need
//   setLane(diff) · setGuide(x|null, slope) · setPins(up, { drop }) · playPins(tracks) · posePins(t) · sweep(keep) → seconds
//   glide(k)                                  how far down the lane the camera is (0 the tee, 1 by the pins); call it after the camera is placed
//   animate(clock, dt)
// Global THREE.

import { YD, PIN_H, PIN_S, PIN_R, KICK_X, RUG_HALF, WALL_Z, rack, deckEnd } from '../bowling-logic.js';
import { screenFit } from '../../prefs.js';

const DIR = 'assets/plates/bowling/', LANES = [85, 110, 130, 150], BASE = 110;
// the eyes the pictures were taken from (bake/eyes.py): the stance (6 back, 2.65 up, 36 degrees), the projector's eye over
// the ball, and the glide's end in front of the pins, one for both. Change them together.
const T18 = Math.tan(18 * Math.PI / 180);
const EYES = {
  wide: () => ({ at: [0, 2.65135, 6], pitch: Math.atan2(0.1360040847893218, 0.990708276396548), span: [-2.5 * T18, 2.5 * T18, -T18, T18] }),
  screen: () => ({ at: [0, 2.65135, 0], pitch: 0, span: [-1, 1, -0.70, 0.47] }),
  close: L => ({ at: [0, 9.5, -L + 36], pitch: Math.atan2(6.5, 43), span: [-1, 1, -0.70, 0.47] }),
};
export const closeEye = L => ({ pos: [0, 9.5, -L + 36], look: [0, 3, -L - 7] });

const LOOK = {
  // deck: the boards' top over the lane; con: the picture's contrast (bake/pack.py); gloss, coat: a pin's paint
  room: { deck: 0.1, con: 0.18, gloss: 0.72, coat: 0.6, refl: [0.05, 0.25], sun: [-66, 44, -18], sunCol: [1, 0.80, 0.56], sunE: 26, dark: 0.62, strip: 1, pair: [0xfff4e2, 0x8a6a48, 0.95, 0xffe2b4, 0.35], off: -0.3 },
  neon: { deck: 0, con: 0.20, gloss: 0.78, coat: 0.6, refl: [0.30, 0.95], dark: 0.5, flood: 0.6, strip: 0.45, pair: [0xffd9d2, 0x5a3f5e, 0.75, 0xffd8b0, 0.35], off: -0.35 },
};
// a pin's outline, radius and height as shares of its height (the bake's)
const PROF = [[0.066, 0], [0.0778, 0.012], [0.092, 0.03], [0.1062, 0.06], [0.1199, 0.1], [0.1333, 0.15], [0.1463, 0.2], [0.1561, 0.25], [0.1588, 0.3], [0.1521, 0.35], [0.141, 0.4], [0.1236, 0.45], [0.1052, 0.5], [0.0858, 0.55], [0.0706, 0.585], [0.06, 0.62], [0.0617, 0.655], [0.0652, 0.69], [0.073, 0.73], [0.0791, 0.77], [0.0828, 0.81], [0.0838, 0.85], [0.0795, 0.89], [0.0721, 0.925], [0.0614, 0.95], [0.05, 0.97], [0.0367, 0.985], [0.0232, 0.994], [0, 1]];
const radAt = s => { let i = 1; while (i < PROF.length - 1 && PROF[i][1] < s) i++; const [r0, y0] = PROF[i - 1], [r1, y1] = PROF[i]; return r0 + (r1 - r0) * (s - y0) / (y1 - y0); };

const loadTex = u => new Promise((ok, no) => new THREE.TextureLoader().load(u, t => { t.generateMipmaps = false; t.premultiplyAlpha = false; t.minFilter = t.magFilter = /_z\.png/.test(u) ? THREE.NearestFilter : THREE.LinearFilter; ok(t); }, undefined, no));
const fine = t => { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; };
async function unpack(u) { const r = await fetch(u); if (!r.ok) throw new Error(u); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };

/* ---------- a picture with depth, whole from its own eye, and as a relief from anywhere near ---------- */
const PICK = `uniform sampler2D uC, uZ, uPC, uPZ; uniform vec4 uRect; uniform float uTime, uHas;
  float zOf(vec2 e){ return exp2((e.x * 256.0 + e.y) / 65535.0 * 15.0) * 0.5; }
  float hN(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); }
  // the picture's colour there (as shown), z its depth, kind what stirs; a lane's own part is laid over with a soft edge
  vec3 pick(vec2 q, out float z, out float kind){
    vec3 e = texture2D(uZ, q).rgb * 255.0, c = texture2D(uC, q).rgb; z = zOf(e.rg); kind = floor(e.b + 0.5);
    if (uHas > 0.5) { vec2 r = (q - uRect.xy) / (uRect.zw - uRect.xy); float m = min(min(r.x, 1.0 - r.x), min(r.y, 1.0 - r.y)); if (m > 0.0) { c = mix(c, texture2D(uPC, r).rgb, smoothstep(0.0, 0.03, m)); vec3 f = texture2D(uPZ, r).rgb * 255.0; z = zOf(f.rg); kind = floor(f.b + 0.5); } }
    return c; }
  vec3 stir(vec3 c, float kind, vec3 P){
    if (kind == 7.0) c *= mod(floor(P.x * 1.4 + P.z * 1.4) + floor(uTime * 5.0), 4.0) < 1.0 ? 0.55 : 1.04;
    else if (kind == 8.0) c *= hN(vec2(floor(uTime * 0.35), 3.0)) > 0.72 && hN(vec2(floor(uTime * 16.0), 7.0)) > 0.5 ? 0.72 : 1.0;
    else if (kind == 9.0) c *= 0.86 + 0.16 * sin(uTime * 1.7 + floor(P.x * 0.9) * 2.1);
    else if (kind == 4.0) c *= 0.3 + 0.75 * smoothstep(-0.3, 0.6, sin(uTime * 1.9));
    return c; }`;
// a point drawn where it is but counted as a little nearer (k under 1): for what lies on a picture's own ground, whose depth goes by the pixel
const NEARER = (p, k) => `gl_Position = projectionMatrix * viewMatrix * vec4(${p}, 1.0); { vec4 n = projectionMatrix * viewMatrix * vec4(mix(cameraPosition, ${p}, ${k}), 1.0); gl_Position.z = n.z / n.w * gl_Position.w; }`;
const BLANK = (() => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; })();
function createPicture(E, clock, side = 1e9) {      // side: how far out from the lane's middle the ground is drawn unbroken however thin its rows
  const U = { uC: { value: BLANK }, uZ: { value: BLANK }, uPC: { value: BLANK }, uPZ: { value: BLANK }, uRect: { value: new THREE.Vector4() }, uHas: { value: 0 }, uTime: clock, uSpan: { value: new THREE.Vector4(...E.span) }, uP: { value: new THREE.Vector2(Math.cos(E.pitch), Math.sin(E.pitch)) }, uAt: { value: new THREE.Vector3(...E.at) }, uDeep: { value: 1 }, uW: { value: 1 } };
  const whole = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, blending: THREE.CustomBlending, fog: false, toneMapped: false, uniforms: U,
    vertexShader: 'varying vec3 vD; varying vec2 vPz; void main(){ vD = position; vPz = vec2(projectionMatrix[2][2], projectionMatrix[3][2]); gl_Position = projectionMatrix * viewMatrix * vec4(position * 1000.0 + cameraPosition, 1.0); }',
    fragmentShader: `${PICK} uniform vec4 uSpan; uniform vec2 uP; uniform vec3 uAt; uniform float uDeep, uW; varying vec3 vD; varying vec2 vPz;
      void main(){ vec3 d = normalize(vD); float f = -d.z * uP.x - d.y * uP.y, u = d.y * uP.x - d.z * uP.y; if (f < 0.05) discard;
        vec2 q = (vec2(d.x, u) / f - uSpan.xz) / (uSpan.yw - uSpan.xz); float past = max(max(q.y - 1.0, -q.y), max(q.x - 1.0, -q.x)); q = clamp(q, 0.0005, 0.9995);
        float z, kind; vec3 col = pick(q, z, kind), P = uAt + d * (z / f); col = stir(col, kind, P);
        if (uDeep < 0.5 && z < 500.0) { vec3 c = vec3(0.0); float n = 0.0; for (int i = 0; i < 20; i++) { float a = float(i) * 2.4, r = 0.02 * sqrt(float(i) + 0.5); vec2 p = clamp(q + r * vec2(cos(a), 1.6 * sin(a)), 0.0, 1.0); float w = min(zOf(texture2D(uZ, p).rg * 255.0), 1000.0); w *= w; c += texture2D(uC, p).rgb * w; n += w; } col = c / n; }      // behind the reliefs, in the gaps they leave: the colours round there, the farthest most
        if (past > 0.0) { vec3 s = vec3(0.0); for (int i = -6; i <= 6; i++) s += texture2D(uC, vec2(clamp(q.x + float(i) * 0.03, 0.0, 1.0), clamp(q.y, 0.03, 0.97))).rgb; col = mix(col, s / 13.0, smoothstep(0.0, 0.05, past)) * (1.0 - 0.5 * smoothstep(0.0, 0.6, past)); }
        z = z * 1.003 + (z < 9.0 ? 0.16 : 0.0); float along = dot(uAt + d * (z / f) - cameraPosition, -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]));
        gl_FragDepth = uDeep > 0.5 ? clamp((-vPz.x + vPz.y / max(along, 0.05)) * 0.5 + 0.5, 0.0, 0.99999) : 0.99999; gl_FragColor = vec4(col, uW);
      }` }));
  const relU = { ...U, uA: { value: 1 }, uFwd: { value: 1 } };
  const relief = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ side: THREE.DoubleSide, blending: THREE.CustomBlending, fog: false, toneMapped: false, uniforms: relU,      // laid over with its own strength, but drawn before the live things, not after them as a see-through one would be
    vertexShader: `uniform float uFwd; varying vec2 vQ; varying vec3 vW; void main(){ vQ = uv; vW = position; ${NEARER('position', 'uFwd')} }`,
    fragmentShader: `${PICK} uniform float uA; varying vec2 vQ; varying vec3 vW; void main(){ float z, kind; vec3 col = stir(pick(vQ, z, kind), kind, vW); gl_FragColor = vec4(col, uA); }` }));
  for (const m of [whole, relief]) { m.frustumCulled = false; m.visible = false; }
  // the depth picture read back coarsely, for the relief: nearest samples, since the two bytes can't be averaged
  const NX = 420, NY = Math.round(NX * (E.span[3] - E.span[2]) / (E.span[1] - E.span[0]) * 1.2), grids = new Map();
  const grid = t => { if (!grids.has(t)) { const im = t.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const k = c.getContext('2d', { willReadFrequently: true }); k.drawImage(im, 0, 0); grids.set(t, { d: k.getImageData(0, 0, im.width, im.height).data, w: im.width, h: im.height }); } return grids.get(t); };
  const sample = (G, qx, qy) => { const x = Math.min(G.w - 1, Math.max(0, Math.floor(qx * G.w))), y = Math.min(G.h - 1, Math.max(0, Math.floor((1 - qy) * G.h))), i = (y * G.w + x) * 4; return Math.pow(2, (G.d[i] * 256 + G.d[i + 1]) / 65535 * 15) * 0.5; };
  let made = null;
  function pull() {
    const key = `${U.uZ.value.uuid}|${U.uPZ.value.uuid}`; if (made === key || U.uZ.value === BLANK) return; made = key;
    const Gz = grid(U.uZ.value), Gp = U.uHas.value ? grid(U.uPZ.value) : null, R = U.uRect.value, cp = Math.cos(E.pitch), sp = Math.sin(E.pitch);
    const n = (NX + 1) * (NY + 1), P = new Float32Array(n * 3), Q = new Float32Array(n * 2), Z = new Float32Array(n);
    for (let j = 0, i = 0; j <= NY; j++) for (let k = 0; k <= NX; k++, i++) {
      const qx = k / NX, qy = j / NY, rx = (qx - R.x) / (R.z - R.x), ry = (qy - R.y) / (R.w - R.y);
      const z = Math.min(5000, Gp && rx > 0 && rx < 1 && ry > 0 && ry < 1 ? sample(Gp, rx, ry) : sample(Gz, qx, qy)), X = E.span[0] + qx * (E.span[1] - E.span[0]), Y = E.span[2] + qy * (E.span[3] - E.span[2]);
      P[i * 3] = E.at[0] + X * z; P[i * 3 + 1] = E.at[1] + (Y * cp - sp) * z; P[i * 3 + 2] = E.at[2] - (cp + Y * sp) * z; Q[i * 2] = qx; Q[i * 2 + 1] = qy; Z[i] = z;
    }
    const I = []; for (let j = 0; j < NY; j++) for (let k = 0; k < NX; k++) { const a = j * (NX + 1) + k, b = a + 1, c = a + NX + 1, d = c + 1; for (const [x, y, z] of [[a, b, d], [a, d, c]]) { const lo = Math.min(Z[x], Z[y], Z[z]); if (lo > 500) continue; const hi = Math.max(Z[x], Z[y], Z[z]); const flat = Math.max(P[x * 3 + 1], P[y * 3 + 1], P[z * 3 + 1]) - Math.min(P[x * 3 + 1], P[y * 3 + 1], P[z * 3 + 1]) < 0.4; if (hi / lo < (flat && Math.abs(P[x * 3]) < side ? 1.7 : 1.10) || hi - lo < 0.6) I.push(x, y, z); } }      // no skin stretched between a near thing and what is behind it
    relief.geometry.dispose(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(Q, 2)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1)); relief.geometry = g;
  }
  return { E, U, whole, relief, pull, fade: a => { relU.uA.value = a; }, forward: k => { relU.uFwd.value = k; }, set(c, z) { U.uC.value = c; U.uZ.value = z; }, lay(p) { U.uHas.value = p ? 1 : 0; U.uPC.value = p ? p.c : BLANK; U.uPZ.value = p ? p.z : BLANK; if (p) U.uRect.value.set(...p.rect); }, forget(t) { grids.delete(t); }, dispose() { relief.geometry.dispose(); relief.material.dispose(); whole.material.dispose(); whole.geometry.dispose(); } };
}

/* ---------- what is live: lit by the bake's light, on the bake's film ---------- */
// SCENE: 0 the room (the sun through two windows on the left wall, and its shafts in the dust), 1 the street (three floods)
const LIGHT = (scene, K) => `
  #define SCENE ${scene}
  uniform sampler2D uFilm, uEnv; uniform vec3 uSH[9]; uniform vec4 uPinB[10]; uniform vec3 uPinA[10]; uniform float uL, uTime;
  const float RAD[17] = float[17](${[...Array(17)].map((_, i) => (radAt(i / 16) * PIN_H).toFixed(4)).join(', ')});
  float rad(float s){ float x = clamp(s, 0.0, 1.0) * 16.0, i = min(floor(x), 15.0); int k = int(i); return mix(RAD[k], RAD[k + 1], x - i); }
  vec3 film(vec3 c){ vec3 u = clamp(log2(1.0 + max(c, 0.0) * 512.0) / 14.0000880524, 0.0, 1.0) * 31.0; float b = floor(u.b); vec2 p = vec2((u.r + 0.5) / 1024.0, 1.0 - (u.g + 0.5) / 32.0);
    return mix(texture2D(uFilm, p + vec2(b / 32.0, 0.0)).rgb, texture2D(uFilm, p + vec2(min(b + 1.0, 31.0) / 32.0, 0.0)).rgb, u.b - b); }
  vec3 lens(vec3 c){ c = clamp(c, 0.0, 1.0); return mix(c, c * c * (3.0 - 2.0 * c), ${K.con.toFixed(3)}); }
  vec3 soft(vec3 n){ return max(uSH[0] * 0.282095 + 0.488603 * (uSH[1] * n.y + uSH[2] * n.z + uSH[3] * n.x) + 1.092548 * (uSH[4] * n.x * n.y + uSH[5] * n.y * n.z + uSH[7] * n.x * n.z) + uSH[6] * 0.315392 * (3.0 * n.z * n.z - 1.0) + uSH[8] * 0.546274 * (n.x * n.x - n.y * n.y), 0.0); }      // diffuse light over pi
  vec3 round_(vec3 d, float lod){ return textureLod(uEnv, vec2(0.5 + atan(d.x, -d.z) / 6.2831853, 0.5 + asin(clamp(d.y, -1.0, 1.0)) / 3.14159265), lod).rgb; }
  // how much of a light so far that way the pins leave: the ray against each pin's own outline round its axis
  float past(vec3 P, vec3 L, float far, float wide, float me){ float v = 1.0;
    for (int i = 0; i < 10; i++) { if (uPinB[i].w < 0.5 || abs(float(i) - me) < 0.5) continue; vec3 d2 = uPinA[i] * ${PIN_H.toFixed(1)}, r = P - uPinB[i].xyz; float e = dot(d2, d2), f = dot(d2, r), c = dot(L, r), b = dot(L, d2), t = clamp((b * f - c * e) / max(e - b * b, 0.001), 0.0, far), s = clamp((b * t + f) / e, 0.0, 1.0); t = clamp(b * s - c, 0.0, far); float w = wide * t + 0.12, D = length(r + L * t - d2 * s); v *= smoothstep(-w, w, D - rad(s)); }
    return v; }
  // the sky the pins shut out, round their bellies and where they touch
  float shut(vec3 P, vec3 N, float me){ float v = 1.0;
    for (int i = 0; i < 10; i++) { if (uPinB[i].w < 0.5 || abs(float(i) - me) < 0.5) continue; vec3 c = uPinB[i].xyz + uPinA[i] * ${(PIN_H * 0.3).toFixed(2)} - P, d2 = uPinA[i] * ${PIN_H.toFixed(1)}; float D = length(c), r = ${(PIN_H * 0.17).toFixed(3)}; v *= 1.0 - 0.9 * clamp(dot(N, c / D) * 0.75 + 0.25, 0.0, 1.0) * min(1.0, r * r / (D * D));
      float s = clamp(dot(-c + d2 * 0.3, d2) / dot(d2, d2), 0.0, 1.0); v *= 1.0 - 0.55 * (1.0 - smoothstep(-0.1, 1.1, length(P - uPinB[i].xyz - d2 * s) - rad(s))); }
    return v; }
  #if SCENE == 0
  const vec3 SUN = vec3(${new THREE.Vector3(...(K.sun || [0, 1, 0])).normalize().toArray().map(v => v.toFixed(6)).join(', ')});
  float pane(vec3 P, float w){ float k = (P.x + 66.0) / -SUN.x, d = -P.z - SUN.z * k, h = P.y + SUN.y * k, v = 0.0; for (int i = 0; i < 2; i++) { float m = i == 0 ? 63.0 : 123.0; float a = abs(d - m); v += (1.0 - smoothstep(16.5 - w, 16.5 + w, a)) * smoothstep(26.6 - w, 26.6 + w, h) * (1.0 - smoothstep(61.4 - w, 61.4 + w, h)) * smoothstep(0.3, 0.6 + w, min(a, abs(h - 44.0))); } return v; }
  float shaft(vec3 A, vec3 P){ float s = 0.0; for (int i = 0; i < 14; i++) { vec3 q = mix(A, P, (float(i) + 0.5) / 14.0); s += pane(q, 0.8) * (0.75 + 0.25 * sin(q.x * 0.11 + q.y * 0.17 + sin(-q.z * 0.07) * 2.0)); } return 1.0 - exp(-s / 14.0 * abs(A.z - P.z) / 210.0); }
  vec3 air(vec3 c, float k){ return lens(c * (1.0 - 0.45 * k) + k * vec3(0.98, 0.83, 0.62) * 0.78); }
  #else
  float shaft(vec3 A, vec3 P){ return clamp(1.0 - exp(-max(abs(A.z - P.z) - 60.0, 0.0) / 900.0), 0.0, 1.0) * 0.55; }
  vec3 air(vec3 c, float k){ return lens(c * (1.0 - k) + vec3(0.30, 0.20, 0.34) * 0.8 * k); }
  #endif
  vec3 shade(vec3 P, vec3 N, vec3 V, vec3 col, float gloss, float coat, float me){
    float nv = max(dot(N, V), 0.0), F = 0.04 + 0.96 * pow(1.0 - nv, 5.0), ao = shut(P, N, me) * mix(0.62, 1.0, smoothstep(0.0, 1.6, P.y)), k = mix(0.35, 1.0, gloss) * coat; vec3 R = reflect(-V, N), o = col * soft(N) * ao + round_(R, (1.0 - gloss) * 6.0) * F * k * mix(0.5, 1.0, ao);
    #if SCENE == 0
    float s = max(dot(N, SUN), 0.0) * pane(P, 0.35) * past(P + N * 0.05, SUN, 60.0, 0.012, me); vec3 H = normalize(SUN + V); float e = exp2(4.0 + gloss * 7.0);
    o += vec3(${(K.sunCol || [0, 0, 0]).join(', ')}) * ${((K.sunE || 0) / Math.PI).toFixed(3)} * s * (col + (0.04 + 0.96 * pow(1.0 - max(dot(H, V), 0.0), 5.0)) * k * pow(max(dot(N, H), 0.0), e) * (e + 2.0) / 8.0);
    #else
    for (int i = 0; i < 3; i++) { // the floods on the pins (bake/neon.py): two low at the sides, one over the lane
      vec3 A = i == 2 ? vec3(0.0, 15.5, -uL + 26.0) : vec3(i == 0 ? -17.5 : 17.5, 1.0, -uL + 19.0), T = i == 2 ? vec3(0.0, 0.0, -uL - 6.0) : vec3(i == 0 ? -2.0 : 2.0, 5.0, -uL - 9.0), l = A - P; float D2 = dot(l, l); l /= sqrt(D2);
      float c = dot(-l, normalize(T - A)), h = cos(i == 2 ? 0.4102 : 0.5411), E = ${(K.flood || 1).toFixed(2)} * (i == 2 ? 44000.0 : 70000.0) / (39.478 * D2) * smoothstep(0.0, 1.0, (c - h) / ((1.0 - h) * (i == 2 ? 0.8 : 0.5))) * max(dot(N, l), 0.0) * (0.25 + 0.75 * past(P + N * 0.05, l, 60.0, 0.03, me)); vec3 H = normalize(l + V); float e = exp2(4.0 + gloss * 6.0);
      o += (i == 2 ? vec3(1.0, 0.84, 0.68) : vec3(1.0, 0.80, 0.60)) * E * (col + 0.05 * k * pow(max(dot(N, H), 0.0), e) * (e + 2.0) / 8.0); }
    for (int i = 0; i < 10; i++) { if (uPinB[i].w < 0.5) continue; vec3 l = uPinB[i].xyz + uPinA[i] * ${(PIN_H * 0.65).toFixed(2)} - P; float D2 = dot(l, l) + 0.35; o += col * vec3(1.0, 0.05, 0.03) * 0.34 * max(dot(N, l) / sqrt(D2) * 0.7 + 0.3, 0.0) / D2; }      // the collars' own light
    #endif
    return o; }`;

export async function createBowling(container, id = 'room') {
  const K = LOOK[id], coarse = matchMedia('(pointer: coarse)').matches || !!window.__lowq, eye = screenFit() ? 'screen' : 'wide', SCENE = id === 'room' ? 0 : 1, DY = K.deck;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 2 : 1.75)); renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.NoToneMapping; container.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, 0.2, 9000), time = { value: 0 };
  let sd = 1957; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  { const [a, b, i, c, j] = K.pair; scene.add(new THREE.HemisphereLight(a, b, i)); const s = new THREE.DirectionalLight(c, j); s.position.set(-4, 6, 3); scene.add(s); }      // only for the shot view's own small ball
  const sunDir = new THREE.Vector3(...(K.sun || [-0.2, 1, 0.3])).normalize();
  const groundAt = (x, z) => (Math.abs(x) <= RUG_HALF && z <= 14 && z >= WALL_Z + 12 ? 0 : K.off), surfaceAt = x => (Math.abs(x) <= RUG_HALF ? 'fairway' : 'green');

  /* ---------- the pictures ---------- */
  const tee = createPicture(EYES[eye](), time, SCENE ? 17 : 1e9); scene.add(tee.whole, tee.relief); tee.whole.renderOrder = -20; tee.relief.renderOrder = -18;
  const [meta, teeC, teeZ, filmT, pinT] = await Promise.all([fetch(`${DIR}${id}.json`).then(r => r.json()), loadTex(`${DIR}${id}_${eye}.webp`), loadTex(`${DIR}${id}_${eye}_z.png`), loadTex(`${DIR}film.png`), loadTex(`${DIR}${id}_pin.webp`)]);
  tee.set(teeC, teeZ); tee.whole.visible = true; pinT.wrapS = THREE.RepeatWrapping; fine(pinT);
  const packs = new Map(), nearest = yd => LANES.reduce((a, b) => (Math.abs(b - yd) < Math.abs(a - yd) ? b : a));
  let current = null, tick = 0;
  async function fetchLane(l) {
    const E = EYES.close(l * YD), P = { l, close: createPicture(E, time), patch: null, env: null, sh: meta.light[l], ready: false, used: 0 };
    const [c, z, e, fl, pc, pz] = await Promise.all([loadTex(`${DIR}${id}_close_${l}.webp`), loadTex(`${DIR}${id}_close_${l}_z.png`), unpack(`${DIR}${id}_${l}_env.bin`), loadTex(`${DIR}${id}_floor_${l}.webp`), ...(l === BASE ? [] : [loadTex(`${DIR}${id}_${eye}_${l}.webp`), loadTex(`${DIR}${id}_${eye}_${l}_z.png`)])]);
    P.floor = fine(fl); P.close.set(c, z); P.close.whole.renderOrder = -19; P.close.relief.renderOrder = -16; P.close.forward(0.965); scene.add(P.close.whole, P.close.relief); if (pc) P.patch = { c: pc, z: pz, rect: meta.patch[`${eye}_${l}`] };
    const W = 128, H = 64, h = new Uint16Array(e), d = new Uint16Array(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = ((H - 1 - y) * W + x) * 3, o = (y * W + x) * 4; d[o] = h[s]; d[o + 1] = h[s + 1]; d[o + 2] = h[s + 2]; d[o + 3] = 15360; }
    const t = P.env = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    P.ready = true; return P;
  }
  function lanePack(l) {
    if (!packs.has(l)) packs.set(l, { l, job: fetchLane(l).then(P => { packs.get(l).pack = P; if (want === l) use(P); return P; }).catch(e => { packs.delete(l); throw e; }) });
    return packs.get(l);
  }
  let want = BASE;
  function use(P) {
    current = P; P.used = ++tick; tee.lay(P.patch); live.uEnv.value = P.env; strip.material.uniforms.uMap.value = P.floor; P.sh.forEach((v, i) => live.uSH.value[i].set(...v));
    for (const { pack } of packs.values()) if (pack && pack !== P) pack.close.whole.visible = pack.close.relief.visible = false;
    const old = [...packs.values()].filter(q => q.pack && q.pack !== P).sort((a, b) => a.pack.used - b.pack.used);      // three lanes' pictures kept at most
    while (old.length > 2) { const q = old.shift(), p = q.pack; scene.remove(p.close.whole, p.close.relief); for (const t of [p.close.U.uC.value, p.close.U.uZ.value, p.env, p.floor, ...(p.patch ? [p.patch.c, p.patch.z] : [])]) t.dispose(); if (p.patch) tee.forget(p.patch.z); p.close.dispose(); packs.delete(q.l); }
    gk = -1;
  }
  let gk = -1;
  function glide(k) {
    const N = current && current.l === want ? current.close : null; if (k !== gk && k > 0) { tee.pull(); if (N) N.pull(); } gk = k; const mid = k > 0 && k < 1;
    // on the way: behind everything what is far off (it hardly shifts), one picture's fading into the other's; then
    // the tee's relief all the way there, and the close one coming in over it where the two are the same thing
    // (it is the finer by then), so what the close eye never saw is still the tee's
    tee.whole.visible = !N || k < 1; tee.U.uDeep.value = k <= 0 ? 1 : 0; tee.relief.visible = mid || (k >= 1 && !N); tee.fade(1);
    strip.visible = mid && k > 0.03; strip.material.uniforms.uA.value = K.strip * THREE.MathUtils.smoothstep(k, 0.03, 0.14);
    if (N) { const a = THREE.MathUtils.smoothstep(k, 0.06, 0.4); N.whole.visible = k > 0.06; N.U.uDeep.value = k >= 1 ? 1 : 0; N.U.uW.value = k >= 1 ? 1 : a; N.relief.visible = mid && k > 0.06; N.fade(a); }
  }

  /* ---------- what the live parts are lit by ---------- */
  const live = { uFilm: { value: filmT }, uEnv: { value: BLANK }, uSH: { value: [...Array(9)].map(() => new THREE.Vector3()) }, uPinB: { value: [...Array(10)].map(() => new THREE.Vector4()) }, uPinA: { value: [...Array(10)].map(() => new THREE.Vector3(0, 1, 0)) }, uL: { value: BASE * YD }, uTime: time };
  const LG = LIGHT(SCENE, K);
  // the lane from straight above, for the way down it: from the tee its far half is only a few rows of the picture
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(2 * RUG_HALF, 120).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: false, blending: THREE.CustomBlending, depthWrite: false, fog: false, toneMapped: false, uniforms: { ...live, uMap: { value: BLANK }, uA: { value: 0 } },
    vertexShader: `varying vec3 vP; varying vec2 vUv; void main(){ vUv = uv; vP = (modelMatrix * vec4(position, 1.0)).xyz; ${NEARER('vP', '0.98')} }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uA; varying vec3 vP; varying vec2 vUv; ${LG} void main(){ if (-vP.z > uL - 22.0) discard; gl_FragColor = vec4(air(texture2D(uMap, vUv).rgb, shaft(cameraPosition, vP)), uA * (1.0 - smoothstep(uL - 25.0, uL - 22.0, -vP.z)) * smoothstep(-8.0, -4.0, -vP.z)); }` }));
  strip.position.set(0, 0.02, -52); strip.renderOrder = -17; strip.frustumCulled = false; strip.visible = false; scene.add(strip);

  /* ---------- the pins ---------- */
  const pinGeo = (() => {      // turned on a lathe; in the street with a neon collar in place of each stripe (e: it glows)
    const n = coarse ? 22 : 30, p = [], q = [], u = [], g = [], ix = [];
    for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2; p.push(PROF[0][0] * PIN_H * Math.sin(t), 0, PROF[0][0] * PIN_H * Math.cos(t)); q.push(0, -1, 0); u.push(i / n, 0.004); g.push(0); } p.push(0, 0, 0); q.push(0, -1, 0); u.push(0.5, 0.004); g.push(0); for (let i = 0; i < n; i++) ix.push(n + 1, i + 1, i);      // its foot
    const k1 = p.length / 3;
    PROF.forEach(([r, y], j) => { const a = PROF[Math.max(0, j - 1)], b = PROF[Math.min(PROF.length - 1, j + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy); for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, s = Math.sin(t), c = Math.cos(t); p.push(r * PIN_H * s, y * PIN_H, r * PIN_H * c); if (j === PROF.length - 1) q.push(0, 1, 0); else q.push(s * dy / l, -dr / l, c * dy / l); u.push(i / n, y); g.push(0); } });
    for (let j = 0; j < PROF.length - 1; j++) for (let i = 0; i < n; i++) { const a = k1 + j * (n + 1) + i, b = a + n + 1; ix.push(a, a + 1, b + 1, a, b + 1, b); }
    if (SCENE === 1) for (const f of [0.617, 0.683]) { const R = radAt(f) * PIN_H, k0 = p.length / 3, m = 8; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const t = i / n * Math.PI * 2, a = j / m * Math.PI * 2, nr = Math.cos(a), ny = Math.sin(a); p.push((R + 0.1 * nr) * Math.sin(t), f * PIN_H + 0.1 * ny, (R + 0.1 * nr) * Math.cos(t)); q.push(nr * Math.sin(t), ny, nr * Math.cos(t)); u.push(0, 0); g.push(1); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = k0 + i * (m + 1) + j, b = a + m + 1; ix.push(a, b, b + 1, a, b + 1, a + 1); } }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); G.setAttribute('glow', new THREE.Float32BufferAttribute(g, 1)); G.setIndex(ix); return G;
  })();
  const inst = new THREE.InstancedBufferAttribute(new Float32Array(10).map((_, i) => i), 1); pinGeo.setAttribute('me', inst);
  const pinMat = mirror => new THREE.ShaderMaterial({ fog: false, toneMapped: false, side: mirror ? THREE.BackSide : THREE.FrontSide, transparent: mirror, depthWrite: !mirror, uniforms: { ...live, uPin: { value: pinT } },
    vertexShader: `attribute float glow, me; varying vec3 vP, vN, vM; varying vec2 vUv, vPz; varying float vG, vMe, vA; ${LG.replace(/uniform sampler2D uFilm, uEnv;/, 'uniform sampler2D uFilm, uEnv;')}
      void main(){ vec4 w = instanceMatrix * vec4(position, 1.0); vP = w.xyz; vN = mat3(instanceMatrix) * normal; vUv = uv; vG = glow; vMe = me; vPz = vec2(projectionMatrix[2][2], projectionMatrix[3][2]); vA = shaft(cameraPosition, vP); vM = vP; ${mirror ? `vM.y = ${(2 * DY).toFixed(3)} - vM.y;` : ''} gl_Position = projectionMatrix * viewMatrix * vec4(vM, 1.0); }`,
    fragmentShader: `uniform sampler2D uPin; varying vec3 vP, vN, vM; varying vec2 vUv, vPz; varying float vG, vMe, vA; ${LG}
      void main(){ vec3 eye = cameraPosition; ${mirror ? `
        if (vM.y > ${(DY + 0.01).toFixed(3)}) discard; float t = (eye.y - ${DY.toFixed(3)}) / (eye.y - vM.y); vec3 F = eye + (vM - eye) * t;      // where on the boards you see it
        if (abs(F.x) > ${(SCENE ? 14.6 : KICK_X - 0.1).toFixed(2)} ${SCENE ? '' : '|| -F.z < uL - 3.0'}) discard; float up = vP.y - ${DY.toFixed(3)}, g = eye.y / length(eye - F); eye.y = ${(2 * DY).toFixed(3)} - eye.y;` : ''}
        vec3 N = normalize(vN), V = normalize(eye - vP), c; float nv = dot(N, V);
        if (vG > 0.5) c = mix(film(vec3(1.0, 0.018, 0.008) * 4.62), vec3(1.0, 0.72, 0.66), 0.45 * smoothstep(0.35, 1.0, nv));
        else { vec3 a = pow(texture2D(uPin, vUv).rgb, vec3(2.2)); c = film(shade(vP, N, V, a, ${K.gloss.toFixed(2)}, ${K.coat.toFixed(2)}, vMe)); }
        c = air(c, vA); ${mirror ? `
        float f = pow(1.0 - g, 3.0), a = mix(${K.refl[0].toFixed(2)}, ${K.refl[1].toFixed(2)}, f) * mix(1.0, smoothstep(0.0, 0.75, nv), min(1.0, up / 5.0)) * (1.0 - 0.45 * smoothstep(1.0, 9.0, up)); gl_FragColor = vec4(c, a);
        float al = dot(F - cameraPosition, -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2])) * 0.955; gl_FragDepth = clamp((-vPz.x + vPz.y / max(al, 0.05)) * 0.5 + 0.5, 0.0, 0.99999);` : 'gl_FragColor = vec4(c, 1.0);'} }` });
  const pinMesh = new THREE.InstancedMesh(pinGeo, pinMat(false), 10), pinRefl = new THREE.InstancedMesh(pinGeo, pinMat(true), 10); pinRefl.instanceMatrix = pinMesh.instanceMatrix;
  pinMesh.frustumCulled = pinRefl.frustumCulled = false; pinMesh.renderOrder = -4; pinRefl.renderOrder = -6; scene.add(pinRefl, pinMesh);
  // the boards under them: their shade, and in the street their glow
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * KICK_X - 0.1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: live,
    vertexShader: `varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.0)).xyz; ${NEARER('vP', '0.955')} }`,
    fragmentShader: `varying vec3 vP; ${LG} void main(){ vec3 N = vec3(0.0, 1.0, 0.0), g = vec3(0.0); float a = shut(vP, N, -1.0), s;
      #if SCENE == 0
      s = mix(1.0, past(vP, SUN, 60.0, 0.012, -1.0), pane(vP, 0.35) * ${K.dark.toFixed(2)});
      #else
      vec3 l = normalize(vec3(0.0, 15.5, -uL + 26.0) - vP); s = mix(1.0, past(vP, l, 60.0, 0.05, -1.0), ${K.dark.toFixed(2)});
      for (int i = 0; i < 10; i++) { if (uPinB[i].w < 0.5) continue; vec3 c = uPinB[i].xyz + uPinA[i] * ${(PIN_H * 0.65).toFixed(2)} - vP; float D = length(c); g += vec3(0.95, 0.12, 0.06) * 1.5 * (c.y + 0.4) / (D * D * D + 1.2); }
      #endif
      float e = smoothstep(${(KICK_X - 0.05).toFixed(2)}, ${(KICK_X - 1.2).toFixed(2)}, abs(vP.x)), k = pow(a, 0.75) * s; gl_FragColor = vec4(min(g, 0.45), 1.0 - mix(1.0, k, max(e, 0.6))); }` }));
  floor.renderOrder = -8; floor.frustumCulled = false; scene.add(floor);
  let halo = null;
  if (SCENE === 1) {      // the glow in the damp air round each collar
    const g = new THREE.PlaneGeometry(1, 1); g.setAttribute('me', inst); halo = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending,
      uniforms: live, vertexShader: `attribute float me; varying vec2 vU; uniform vec4 uPinB[10]; uniform vec3 uPinA[10]; void main(){ vU = position.xy * 2.0; vec4 b = uPinB[int(me + 0.5)]; vec4 v = viewMatrix * vec4(b.xyz + uPinA[int(me + 0.5)] * ${(PIN_H * 0.65).toFixed(2)}, 1.0); v.xy += position.xy * 5.0 * b.w; v.z += 0.75; gl_Position = projectionMatrix * v; }`,
      fragmentShader: 'varying vec2 vU; void main(){ float d = dot(vU, vU); gl_FragColor = vec4(vec3(1.0, 0.16, 0.10) * 0.30 * exp(-d * 5.0) * (1.0 - smoothstep(0.7, 1.0, d)), 1.0); }' }), 10); halo.frustumCulled = false; halo.renderOrder = -2; scene.add(halo);
  }
  const UP = new THREE.Vector3(0, 1, 0), qT = new THREE.Quaternion(), qY = new THREE.Quaternion(), qS = new THREE.Quaternion(), tv = new THREE.Vector3(), M4 = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1), NIL = new THREE.Vector3(1e-6, 1e-6, 1e-6);
  const pins = rack(0).map((p, i) => ({ n: p.n, m: new THREE.Object3D(), spin: qS.clone().setFromAxisAngle(UP, i * 2.4), home: new THREE.Vector3(), track: null, drop: 0 })); pins.forEach(p => { p.m.visible = false; });
  function pose(pin, x, y, z, th, dirA, yaw) {
    tv.set(Math.sin(dirA) * Math.sin(th), Math.cos(th), Math.cos(dirA) * Math.sin(th)); qT.setFromUnitVectors(UP, tv); qY.setFromAxisAngle(UP, yaw);
    pin.m.quaternion.copy(qY).multiply(qT).multiply(pin.spin); pin.m.position.set(x, y + DY + PIN_R * 0.95 * Math.sin(Math.min(th, Math.PI / 2)), z);
    if (th > 0.2) {      // the rules' pins are discs: a long one lying down is drawn clear of the rails and the backstop
      tv.set(0, 1, 0).applyQuaternion(pin.m.quaternion); const q = pin.m.position, tx = x + tv.x * PIN_H, tz = z + tv.z * PIN_H, k = Math.min(1, (th - 0.2) / 0.8), low = k * (1 - THREE.MathUtils.smoothstep(q.y, 2.5, 6)), back = deckZ1 + (SCENE ? 0.4 : -0.6);
      q.z += k * Math.max(0, -Math.min(z - 1.2, tz) - back); q.x -= low * (Math.max(0, Math.max(x + 1.2, tx) - KICK_X + 0.2) - Math.max(0, -Math.min(x - 1.2, tx) - KICK_X + 0.2));
    }
  }
  function placePins() {
    pins.forEach((p, i) => { const on = p.m.visible; pinMesh.setMatrixAt(i, M4.compose(p.m.position, p.m.quaternion, on ? ONE : NIL)); live.uPinB.value[i].set(p.m.position.x, p.m.position.y, p.m.position.z, on ? 1 : 0); live.uPinA.value[i].copy(UP).applyQuaternion(p.m.quaternion); });
    pinMesh.instanceMatrix.needsUpdate = true;
  }

  /* ---------- the sweep, and what else is solid: the room's yardstick and train, the street's road barrier ---------- */
  const solidMat = o => new THREE.ShaderMaterial({ fog: false, toneMapped: false, uniforms: { ...live, uMap: { value: o.map || BLANK } },
    vertexShader: `attribute vec4 paint; varying vec4 vC; varying vec3 vP, vN; varying vec2 vUv; varying float vA; ${LG} void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = mat3(modelMatrix) * normal; vC = ${o.map ? 'vec4(1.0, 1.0, 1.0, 0.5)' : 'paint'}; vUv = uv; vA = shaft(cameraPosition, vP); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D uMap; varying vec4 vC; varying vec3 vP, vN; varying vec2 vUv; varying float vA; ${LG} void main(){ vec3 c = vC.rgb; ${o.map ? 'c = pow(texture2D(uMap, vUv).rgb, vec3(2.2));' : ''} gl_FragColor = vec4(air(film(shade(vP, normalize(vN), normalize(cameraPosition - vP), c, vC.a, 0.5, -1.0)), vA), 1.0); }` });
  const stickT = SCENE === 0
    ? canvasTex(2048, 96, (g, w, h) => { g.fillStyle = '#d9ad5c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '110,70,25' : '255,225,160'},0.10)`; g.fillRect(rnd() * w, rnd() * h, 60 + rnd() * 400, 1 + rnd() * 2); } g.fillStyle = '#2a1f14'; for (let i = 0; i <= 144; i++) { const x = 20 + i * (w - 40) / 144; g.fillRect(x, 0, 2, i % 4 ? 14 : i % 24 ? 26 : 40); if (i && i % 24 === 0) { g.font = '700 30px Georgia'; g.fillText(String(i / 4), x + 6, 74); } } g.font = '700 26px Georgia'; g.fillStyle = '#a8341f'; g.fillText('HARDWARE & TOYS', w * 0.374, 78); })
    : canvasTex(2048, 96, (g, w, h) => { g.fillStyle = '#e9e2d2'; g.fillRect(0, 0, w, h); g.fillStyle = '#d04a12'; for (let x = -100; x < w + 100; x += 150) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 75, h); g.lineTo(x + 75 + h, 0); g.lineTo(x + h, 0); g.fill(); } for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(70,45,35,${0.05 + rnd() * 0.12})`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 14, 1 + rnd() * 3); } });
  const stick = new THREE.Group(); { const b = new THREE.Mesh(new THREE.BoxGeometry(2 * KICK_X + 2, 1.5, 0.3), solidMat({ map: stickT })); stick.add(b); if (SCENE === 1) { for (const x of [-9, 0, 9]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 10), new THREE.MeshBasicMaterial({ color: 0xffa83a })); l.position.set(x, 1.15, 0); l.userData.x = x; stick.add(l); } } stick.children.forEach(o => { o.renderOrder = -3; o.frustumCulled = false; }); }
  stick.visible = false; scene.add(stick);

  const train = [], TR = { cx: -34, cz: -74, rx: 12, rz: 24 }, trackAt = u => { const a = u * Math.PI * 2; return new THREE.Vector3(TR.cx + Math.cos(a) * TR.rx, 0, TR.cz + Math.sin(a) * TR.rz); };
  let perim = 1, arcU = null;
  if (SCENE === 0) {
    const N = 480, L = [0]; let p = trackAt(0); for (let i = 1; i <= N; i++) { const q = trackAt(i / N); L.push(L[i - 1] + q.distanceTo(p)); p = q; } perim = L[N]; arcU = s => { s = ((s % perim) + perim) % perim; let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L[m] <= s) lo = m; else hi = m; } return (lo + (s - L[lo]) / (L[hi] - L[lo])) / N; };
    const buf = await unpack(`${DIR}room_train.bin`), view = new DataView(buf), mat = solidMat({}); let o = 0;
    for (let i = 0; o < buf.byteLength; i++) {
      const n = view.getUint32(o, true), f = new Float32Array(buf.slice(o + 4, o + 4 + n * 40)); o += 4 + n * 40; const ib = new THREE.InterleavedBuffer(f, 10), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(ib, 3, 3)); g.setAttribute('paint', new THREE.InterleavedBufferAttribute(ib, 4, 6));
      const m = new THREE.Mesh(g, mat), len = i ? 3.6 : 4.4, s = new THREE.Mesh(new THREE.PlaneGeometry(4.4, len + 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vU; void main(){ vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vU; void main(){ vec2 d = 1.0 - smoothstep(vec2(0.35, 0.6), vec2(1.0), abs(vU)); gl_FragColor = vec4(0.04, 0.02, 0.01, 0.6 * d.x * d.y); }' }));
      m.frustumCulled = s.frustumCulled = false; m.renderOrder = -5; s.renderOrder = -7; scene.add(m, s); train.push({ m, s, len });
    }
  }
  function moveTrain(t) {
    let s = perim * 0.62 + t * 3.2;      // the way it was laid out: engine first, down the far side and back past the crowd
    for (const c of train) { const u = arcU(s), a = trackAt(u), b = trackAt(u + 0.002); c.m.position.set(a.x, K.off, a.z); c.m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z) + Math.PI; c.s.position.set(a.x, K.off + 0.03, a.z); c.s.rotation.y = c.m.rotation.y; s -= c.len + 1.05; }
  }

  /* ---------- the air: dust where the sun comes in; moths at the street's lamps ---------- */
  {
    const n = SCENE ? 70 : 260, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).map(() => rnd()), 3)); g.setAttribute('ph', new THREE.BufferAttribute(new Float32Array(n).map(() => rnd()), 1));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, uniforms: { ...live, uPx: { value: renderer.getPixelRatio() } },
      vertexShader: SCENE === 0 ? `attribute float ph; uniform float uTime, uPx; varying float vA; const vec3 S = vec3(${sunDir.toArray().map(v => v.toFixed(5)).join(', ')});
        void main(){ float d = mix(-14.0, 14.0, position.x) + (ph < 0.5 ? 63.0 : 123.0), h = mix(28.0, 60.0, position.y), k = fract(position.z + uTime * 0.004) * h / S.y; vec3 p = vec3(-65.0, h, -d) - S * k + vec3(sin(uTime * 0.3 + ph * 40.0) * 1.2, sin(uTime * 0.21 + ph * 80.0), cos(uTime * 0.25 + ph * 40.0) * 1.2); vec4 v = viewMatrix * vec4(p, 1.0); vA = 0.55 * smoothstep(4.0, 14.0, -v.z) * (0.6 + 0.4 * sin(uTime * 1.1 + ph * 60.0)); gl_PointSize = uPx * clamp(150.0 / -v.z, 1.2, 5.0); gl_Position = projectionMatrix * v; }`
        : `attribute float ph; uniform float uTime, uPx, uL; varying float vA;
        void main(){ float t = uTime * (1.4 + position.y * 1.6) + ph * 60.0, r = 0.5 + position.x * 2.2; vec3 o = ph < 0.66 ? vec3(ph < 0.33 ? -17.4 : 17.4, 1.6, -uL + 18.4) : vec3(mix(-20.0, 20.0, position.z), 11.4, -40.0); vec3 p = o + vec3(sin(t * 1.3) * r, abs(sin(t * 0.7 + position.z * 9.0)) * r * 0.9, cos(t * 1.1 + position.z * 5.0) * r); vec4 v = viewMatrix * vec4(p, 1.0); vA = 0.75 * (0.5 + 0.5 * sin(t * 21.0)); gl_PointSize = uPx * clamp(110.0 / -v.z, 1.0, 3.4); gl_Position = projectionMatrix * v; }`,
      fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(${SCENE ? '1.0, 0.86, 0.66' : '1.0, 0.92, 0.76'}) * vA * smoothstep(0.5, 0.05, d), 1.0); }` })); m.frustumCulled = false; m.renderOrder = 1; scene.add(m);
  }
  // Beginner's guide: chalk dashes down the best line into the pins
  const guide = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, vertexShader: `void main(){ ${NEARER('position', '0.955')} }`, fragmentShader: `void main(){ gl_FragColor = vec4(${SCENE ? '1.0, 0.76, 0.29' : '1.0, 0.86, 0.46'}, 0.88); }` })); guide.frustumCulled = false; guide.visible = false; guide.renderOrder = -7; scene.add(guide);
  function setGuide(x, slope = 0) {
    guide.visible = x != null; if (x == null) return; const p = [], ix = []; for (let d = 3.4; d < 40; d += 5) { const k = p.length / 3; for (const [e, s] of [[d, -1], [d, 1], [d + 3, 1], [d + 3, -1]]) p.push(x + slope * (e) + s * 0.36, 0.05, -L + e); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    guide.geometry.dispose(); const g = guide.geometry = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
  }

  /* ---------- lane setup per difficulty ---------- */
  let L = BASE * YD, deckZ1 = deckEnd(L);
  function setLane(diff) {
    L = diff.lane * YD; deckZ1 = deckEnd(L); live.uL.value = L; want = nearest(diff.lane);
    rack(L).forEach((h, i) => pins[i].home.set(h.x, 0, h.z)); const a = L - 16, b = deckZ1 - 0.2; floor.position.set(0, DY + 0.02, -(a + b) / 2); floor.scale.set(1, 1, b - a);
    const P = lanePack(want); if (P.pack) use(P.pack); else P.job.catch(() => {});
  }

  /* ---------- pin animation: racking, playback, the sweep ---------- */
  let anim = null; // { type: 'drop'|'sweep', t, dur, ... }
  function setPins(up, { drop = false } = {}) {
    stick.visible = false;
    pins.forEach(p => { p.track = null; const on = up.includes(p.n); p.m.visible = on; p.drop = on && drop ? 1 : 0; pose(p, p.home.x, p.drop ? 60 : 0, p.home.z, 0, 0, 0); });
    if (drop) anim = { type: 'drop', t: 0, dur: 1.1 }; placePins();
  }
  function playPins(tracks) { pins.forEach(p => { p.track = tracks[p.n] || null; }); }
  function sampleTrack(trk, t) {
    if (t <= trk[0][0]) return trk[0];
    if (t >= trk[trk.length - 1][0]) return trk[trk.length - 1];
    let lo = 0, hi = trk.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (trk[m][0] <= t) lo = m; else hi = m; }
    const a = trk[lo], b = trk[hi], u = (t - a[0]) / ((b[0] - a[0]) || 1);
    return a.map((v, i) => v + (b[i] - v) * u);
  }
  function posePins(t) {
    pins.forEach(p => { if (!p.m.visible || !p.track) return; const s = sampleTrack(p.track, t); if (t < p.track[0][0]) pose(p, p.home.x, 0, p.home.z, 0, 0, 0); else pose(p, s[1], s[2], s[3], s[4], s[5], s[6]); }); placePins();
  }
  // the sweep drops in front of the deck and pushes the fallen pins back into the backstop, while the pins still standing
  // are lifted clear and set back down
  function sweep(keep) {
    pins.forEach(p => { if (!p.m.visible) return; p.keep = keep.includes(p.n); p.base = { pos: p.m.position.clone(), q: p.m.quaternion.clone() }; });
    anim = { type: 'sweep', t: 0, dur: 2.0 };
    return anim.dur;
  }
  const ease = u => u * u * (3 - 2 * u);
  function stepAnim(dt) {
    if (!anim) return;
    anim.t += dt; const t = anim.t;
    if (anim.type === 'drop') {
      pins.forEach((p, i) => { if (!p.m.visible || !p.drop) return; const u = Math.max(0, Math.min(1, (t - i * 0.045) / 0.55)); const b = u < 1 ? 1 - (1 - u) * (1 - u) : 1; const bounce = u >= 1 ? Math.max(0, Math.sin(Math.min(1, (t - i * 0.045 - 0.55) / 0.25) * Math.PI)) * 0.35 : 0; pose(p, p.home.x, (1 - b) * (SCENE ? 30 : 16) + bounce, p.home.z, 0, 0, 0); if (u >= 1 && t - i * 0.045 > 0.8) p.drop = 0; });
      if (t >= anim.dur) { pins.forEach(p => { if (p.m.visible) pose(p, p.home.x, 0, p.home.z, 0, 0, 0); p.drop = 0; }); anim = null; }
      placePins(); return;
    }
    // sweep: 0–0.4 lift + stick drops · 0.4–1.3 stick slides back · 1.3–1.6 stick lifts · 1.5–2.0 pins set down
    const lift = t < 0.4 ? ease(t / 0.4) : t < 1.5 ? 1 : 1 - ease(Math.min(1, (t - 1.5) / 0.5));
    const sz0 = -(L - 4.5), sz1 = -(deckZ1 + 1.5);
    const sp = t < 0.4 ? 0 : Math.min(1, (t - 0.4) / 0.9), sZ = sz0 + (sz1 - sz0) * ease(sp);
    const sy = t < 0.4 ? 14 * (1 - ease(t / 0.4)) + 0.9 : t < 1.3 ? 0.9 : 0.9 + 16 * ease(Math.min(1, (t - 1.3) / 0.3));
    stick.visible = t < 1.62; stick.position.set(0, sy + DY, sZ);
    pins.forEach(p => {
      if (!p.m.visible || !p.base) return;
      if (p.keep) { p.m.position.set(p.home.x, DY + lift * 11, p.home.z); p.m.quaternion.copy(p.spin); return; }
      const z = Math.min(p.base.pos.z, sZ - 1.0 - PIN_R);
      p.m.position.set(p.base.pos.x, p.base.pos.y, z);
      if (z < -deckZ1 - 2) p.m.visible = false;
    });
    if (t >= anim.dur) { pins.forEach(p => { if (p.keep && p.m.visible) pose(p, p.home.x, 0, p.home.z, 0, 0, 0); else p.m.visible = false; p.base = null; p.track = null; }); stick.visible = false; anim = null; }
    placePins();
  }

  function animate(clock, dt) {
    time.value = clock % 3600; if (train.length) moveTrain(clock); stepAnim(dt);
    if (stick.visible && SCENE === 1) for (const o of stick.children) if (o.userData.x != null) o.material.color.setHex((Math.floor(clock * 4) + o.userData.x / 9) % 2 ? 0x5a2c0a : 0xffb040);
  }

  setLane({ lane: BASE }); await lanePack(BASE).job; moveTrain(0);
  return {
    renderer, scene, camera, sunDir, groundAt, surfaceAt, id,
    aimShadows: () => {}, animate, setLane, setGuide, setPins, playPins, posePins, sweep, glide,
    preload: ls => Promise.all([...new Set(ls.map(nearest))].map(l => { const p = lanePack(l); return p.job; })),
    get L() { return L; }, get busy() { return !!anim; },
  };
}
