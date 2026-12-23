// Tumble Tower's three places since 22 December 2026 (Rhys: "landform first" for the mini games' scenes, the props too;
// he saw all three first and picked: build all three, replace the old ones, keep the mine's dark tunnel). Each is
// modelled from one cause and lit offline (tools/minigames/knock-down/bake/, README there) and shown as pictures with
// their depth, as Shape It and Cannon Duel do (src/world/plate.js). The pieces, creatures and ball tumble, so they stay
// real 3D, lit by the same sun and sky (tumble-kit.js). Look only: pads, builds and rules are tumble/<scene>.js's.
//
// What is new here is a camera that moves. There is a picture from the tee and one from close in front of each pad; on
// the way between them each is also a relief, its own depth pulled out into a surface, so the camera really does fly
// through the place while one dissolves into the other, and at both ends you look at a picture from where it was taken.
//
//   const world = await createPlace(container, 'mine' | 'ice' | 'yard')
//   world.build(S, padIndex)   → { group, meshes, pose(sim), rise(k), remove(), centre, top }   S: tumble-logic's sized() build
//   world.closeView(pad, S)    → { pos, look, zoom }   where the camera glides to for the fall: one eye a pad, the lens makes up the build's size
//   world.glide(k)             how far along the way there (0 the tee, 1 close in); call it after the camera is placed
//   world.boom(p) / world.splinters(p, m) / world.puff(p)   effects at world points
// Global THREE.

import * as MINE from '../tumble/mine.js';
import * as ICE from '../tumble/ice.js';
import * as YARD from '../tumble/yard.js';
import { createKit, unpack } from './tumble-kit.js';
import { screenFit } from '../../prefs.js';
import { viewRect } from '../../stance.js';

const DIR = 'assets/plates/tumble/';
// the eyes the pictures were taken from (bake/scene.py): the stance (5.2 back, 1.6 over the ball, 46 degrees), the
// projector's eye over the ball (level 72% down its image), and one in front of each pad. Change them together.
const T23 = Math.tan(23 * Math.PI / 180), CLOSE = { D: 62, up: 21, look: 9 };
const TEE = {
  wide: { at: [0, 1.65, 5.2], pitch: Math.atan2(1.6, 5.2) - Math.atan(0.76 * T23), yaw: 0, span: [-2.5 * T23, 2.5 * T23, -T23, T23] },
  screen: { at: [0, 1.65, 0], pitch: 0, yaw: 0, span: [-1, 1, -0.5, 0.8] },
};
const closeEye = p => { const L = Math.hypot(p.x, p.d); return { at: [p.x - p.x / L * CLOSE.D, p.y + CLOSE.up, -(p.d - p.d / L * CLOSE.D)], pitch: Math.atan2(CLOSE.up - CLOSE.look, CLOSE.D), yaw: Math.atan2(p.x, p.d), span: [-1.15, 1.15, -0.66, 0.84] }; };
// each scene: its sun (toward it, colour, the bake's strength), how the bake's light was put on film (bake/pk.py), what a shadow does to the pad
const LOOK = {
  mine: { MD: MINE, sun: [-0.74, 0.56, 0.5], col: [1, 0.9, 0.74], e: 4.3, ex: 0.82, sat: 1.1, con: 1.06, shade: [0x1a1410, 0.56], puff: 0xd8ccb8, flash: [0xff6a10, 0xffc928, 0xffffff], birds: [[-60, 70, -210, 7], [90, 95, -330, 6]] },
  ice: { MD: ICE, sun: [-0.8, 0.36, 0.42], col: [1, 0.93, 0.84], e: 4.4, ex: 0.72, sat: 1.12, con: 1.1, shade: [0x0c2a5c, 0.5], puff: 0xeaf4fc, flash: [0x2fb8ee, 0x9fe8ff, 0xffffff], snow: true },
  yard: { MD: YARD, sun: [-0.8, 0.42, 0.44], col: [1, 0.88, 0.7], e: 4.4, ex: 0.66, sat: 1.1, con: 1.12, shade: [0x14161c, 0.54], puff: 0xcfc6b6, flash: [0xff6a10, 0xffc928, 0xffffff], warm: [1.38, 1.29, 1.16], birds: [[-90, 60, -250, 9]] },
};
const hsh = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const cvT = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
const loadTex = u => new Promise((ok, no) => new THREE.TextureLoader().load(u, t => { t.generateMipmaps = false; t.premultiplyAlpha = false; t.minFilter = t.magFilter = /_z\.png/.test(u) ? THREE.NearestFilter : THREE.LinearFilter; ok(t); }, undefined, no));

/* ---------- a picture with depth, whole from its own eye, and as a relief from anywhere near ---------- */
const PICK = `uniform sampler2D uC, uZ, uPC, uPZ; uniform vec4 uRect, uIdle; uniform float uTime, uHas;
  float zOf(vec2 e){ return exp2((e.x * 256.0 + e.y) / 65535.0 * 15.0) * 0.5; }
  float hN(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); }
  float vN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hN(i), hN(i + vec2(1, 0)), f.x), mix(hN(i + vec2(0, 1)), hN(i + vec2(1, 1)), f.x), f.y); }
  // the picture's colour there, with what is piled on the pads not in play (the patch) laid over it; z its depth
  vec3 pick(vec2 q, out float z, out float kind){
    vec3 e = texture2D(uZ, q).rgb * 255.0; z = zOf(e.rg); kind = floor(e.b + 0.5); vec3 c = texture2D(uC, q).rgb;
    if (uHas > 0.5) { vec2 r = (q - uRect.xy) / (uRect.zw - uRect.xy); if (r.x > 0.0 && r.x < 1.0 && r.y > 0.0 && r.y < 1.0) { vec3 f = texture2D(uPZ, r).rgb * 255.0; int k = int(f.b + 0.5); float on = k == 1 ? uIdle.x : k == 2 ? uIdle.y : k == 3 ? uIdle.z : k == 4 ? uIdle.w : 0.0; if (on > 0.5) { vec4 p = texture2D(uPC, r); c = mix(c, p.rgb, p.a); if (p.a > 0.4) { z = zOf(f.rg); kind = 0.0; } } } }
    return pow(c, vec3(2.2)); }
  vec3 stir(vec3 col, float kind, vec3 P){
    if (kind == 1.0) { float n = vN(vec2((P.x + P.z) * 1.3, P.y * 0.16 + uTime * 1.9)) * 0.6 + vN(vec2((P.x - P.z) * 3.1, P.y * 0.4 + uTime * 3.7)) * 0.4; col *= 0.5 + 1.0 * n; }
    else if (kind == 6.0) col *= 0.80 + 0.32 * vN(vec2(floor(P.x * 0.2 + P.z * 0.2) * 7.0, uTime * 6.0));
    return col; }`;
function createPicture(E, clock) {
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true; const v2 = a => new THREE.Vector2(Math.cos(a), Math.sin(a));
  const U = { uC: { value: blank }, uZ: { value: blank }, uPC: { value: blank }, uPZ: { value: blank }, uRect: { value: new THREE.Vector4() }, uIdle: { value: new THREE.Vector4() }, uHas: { value: 0 }, uTime: clock, uSpan: { value: new THREE.Vector4(...E.span) }, uP: { value: v2(E.pitch) }, uY: { value: v2(E.yaw) }, uAt: { value: new THREE.Vector3(...E.at) }, uDeep: { value: 1 } };
  const whole = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, fog: false, toneMapped: false, uniforms: U,
    vertexShader: 'varying vec3 vD; varying vec2 vPz; void main(){ vD = position; vPz = vec2(projectionMatrix[2][2], projectionMatrix[3][2]); gl_Position = projectionMatrix * viewMatrix * vec4(position * 1000.0 + cameraPosition, 1.0); }',
    fragmentShader: `${PICK} uniform vec4 uSpan; uniform vec2 uP, uY; uniform vec3 uAt; uniform float uDeep; varying vec3 vD; varying vec2 vPz;
      void main(){ vec3 w = normalize(vD), d = vec3(w.x * uY.x + w.z * uY.y, w.y, w.z * uY.x - w.x * uY.y); float f = -d.z * uP.x - d.y * uP.y, u = d.y * uP.x - d.z * uP.y; if (f < 0.05) discard;
        vec2 q = (vec2(d.x, u) / f - uSpan.xz) / (uSpan.yw - uSpan.xz); float past = max(max(q.y - 1.0, -q.y), max(q.x - 1.0, -q.x)); q = clamp(q, 0.0005, 0.9995);
        float z, kind; vec3 col = pick(q, z, kind), P = uAt + w * (z / f); col = stir(col, kind, P);
        if (uDeep < 0.5) { col = vec3(0.0); for (int i = 0; i < 16; i++) { float a = float(i) * 2.4, r = 0.012 * sqrt(float(i) + 0.5) * 1.6; col += pow(texture2D(uC, clamp(q + r * vec2(cos(a), 1.5 * sin(a)), 0.0, 1.0)).rgb, vec3(2.2)); } col /= 16.0; }      // behind the reliefs, in the gaps they leave: only its colours
        if (past > 0.0) { vec3 s = vec3(0.0); for (int i = -6; i <= 6; i++) s += texture2D(uC, vec2(clamp(q.x + float(i) * 0.03, 0.0, 1.0), clamp(q.y, 0.03, 0.97))).rgb; col = mix(col, pow(s / 13.0, vec3(2.2)), smoothstep(0.0, 0.05, past)) * (1.0 - 0.6 * smoothstep(0.0, 0.6, past)); }
        z = z * 1.003 + (z < 9.0 ? 0.16 : 0.0); float along = dot(uAt + w * (z / f) - cameraPosition, -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]));
        gl_FragDepth = uDeep > 0.5 ? clamp((-vPz.x + vPz.y / max(along, 0.05)) * 0.5 + 0.5, 0.0, 0.99999) : 0.99999; gl_FragColor = vec4(col, 1.0);
        #include <encodings_fragment>
      }` }));
  const relU = { ...U, uA: { value: 1 } };
  const relief = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ side: THREE.DoubleSide, blending: THREE.CustomBlending, fog: false, toneMapped: false, uniforms: relU,      // laid over with its own strength, but drawn before the live things, not after them as a see-through one would be
   
    vertexShader: 'varying vec2 vQ; varying vec3 vW; void main(){ vQ = uv; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `${PICK} uniform float uA; varying vec2 vQ; varying vec3 vW; void main(){ float z, kind; vec3 col = stir(pick(vQ, z, kind), kind, vW); gl_FragColor = vec4(col, uA);
      #include <encodings_fragment>
    }` }));
  for (const m of [whole, relief]) { m.frustumCulled = false; m.visible = false; }
  // the depth picture read back coarsely, for the relief: nearest samples, since the two bytes can't be averaged
  const NX = 400, NY = Math.round(NX * (E.span[3] - E.span[2]) / (E.span[1] - E.span[0]) * 1.15), grids = {};
  const grid = im => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const k = c.getContext('2d', { willReadFrequently: true }); k.drawImage(im, 0, 0); return { d: k.getImageData(0, 0, im.width, im.height).data, w: im.width, h: im.height }; };
  const sample = (G, qx, qy) => { const x = Math.min(G.w - 1, Math.max(0, Math.floor(qx * G.w))), y = Math.min(G.h - 1, Math.max(0, Math.floor((1 - qy) * G.h))), i = (y * G.w + x) * 4; return [Math.pow(2, (G.d[i] * 256 + G.d[i + 1]) / 65535 * 15) * 0.5, G.d[i + 2]]; };
  let made = '';
  function pull() {      // the relief's surface, for the pads idle now
    const id = U.uIdle.value.toArray(), key = id.join(); if (made === key || !U.uZ.value.image || !U.uZ.value.image.width || U.uZ.value === blank) return; made = key;
    if (!grids.z) grids.z = grid(U.uZ.value.image); if (U.uHas.value && !grids.p) grids.p = grid(U.uPZ.value.image);
    const P = new Float32Array((NX + 1) * (NY + 1) * 3), Q = new Float32Array((NX + 1) * (NY + 1) * 2), Z = new Float32Array((NX + 1) * (NY + 1)), R = U.uRect.value, [cp, sp] = U.uP.value.toArray(), [cy, sy] = U.uY.value.toArray();
    for (let j = 0, i = 0; j <= NY; j++) for (let k = 0; k <= NX; k++, i++) {
      const qx = k / NX, qy = j / NY; let [z] = sample(grids.z, qx, qy);
      if (grids.p) { const rx = (qx - R.x) / (R.z - R.x), ry = (qy - R.y) / (R.w - R.y); if (rx > 0 && rx < 1 && ry > 0 && ry < 1) { const [pz, b] = sample(grids.p, rx, ry); if (b >= 1 && b <= 4 && id[b - 1]) z = pz; } }
      z = Math.min(z, 5000); const X = E.span[0] + qx * (E.span[1] - E.span[0]), Y = E.span[2] + qy * (E.span[3] - E.span[2]), dy = Y * cp - sp, dz = -(cp + Y * sp);
      P[i * 3] = E.at[0] + (X * cy - dz * sy) * z; P[i * 3 + 1] = E.at[1] + dy * z; P[i * 3 + 2] = E.at[2] + (dz * cy + X * sy) * z; Q[i * 2] = qx; Q[i * 2 + 1] = qy; Z[i] = z;
    }
    const I = []; for (let j = 0; j < NY; j++) for (let k = 0; k < NX; k++) { const a = j * (NX + 1) + k, b = a + 1, c = a + NX + 1, d = c + 1; for (const [x, y, z] of [[a, b, d], [a, d, c]]) { const lo = Math.min(Z[x], Z[y], Z[z]), hi = Math.max(Z[x], Z[y], Z[z]); if (hi / lo < 1.10 || hi - lo < 0.6) I.push(x, y, z); } }      // no skin stretched between a near thing and what is behind it
    relief.geometry.dispose(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(Q, 2)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1)); relief.geometry = g;
  }
  let live = true;
  async function load(name, patch = null) {
    const L = await Promise.all([loadTex(`${DIR}${name}.webp`), loadTex(`${DIR}${name}_z.png`), ...(patch ? [loadTex(`${DIR}${name}_p.webp`), loadTex(`${DIR}${name}_p_z.png`)] : [])]);
    if (!live) { L.forEach(t => t.dispose()); return; }
    U.uC.value = L[0]; U.uZ.value = L[1]; if (patch) { U.uPC.value = L[2]; U.uPZ.value = L[3]; U.uRect.value.set(...patch); U.uHas.value = 1; } made = ''; out.ready = true;
  }
  const out = { E, U, whole, relief, load, pull, ready: false, fade: a => { relU.uA.value = a; }, dispose() { live = false; out.ready = false; for (const k of ['uC', 'uZ', 'uPC', 'uPZ']) if (U[k].value !== blank) U[k].value.dispose(); relief.geometry.dispose(); relief.material.dispose(); whole.material.dispose(); } };
  return out;
}

export async function createPlace(container, id = 'mine') {
  const K = LOOK[id], MD = K.MD, coarse = matchMedia('(pointer: coarse)').matches || !!window.__lowq, eye = screenFit() ? 'screen' : 'wide';
  // the film the bake's pictures were put on (post.py `finish`), so a live plank and a baked one come out the same colour
  THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\( vec3 color \) \{ return color; \}/, `vec3 CustomToneMapping( vec3 color ) { vec3 x = max(color * toneMappingExposure, 0.0), y = clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); y = mix(12.92 * y, 1.055 * pow(max(y, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031, y)); float g = (y.r + y.g + y.b) / 3.0; y = clamp(g + (y - g) * ${K.sat.toFixed(3)}, 0.0, 1.0); y = clamp((y - 0.5) * ${K.con.toFixed(3)} + 0.5, 0.0, 1.0); return mix(y / 12.92, pow((y + 0.055) / 1.055, vec3(2.4)), step(0.04045, y)); }`);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 2 : 1.75)); renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = K.ex;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; container.appendChild(renderer.domElement);
  const S = new THREE.Scene(), camera = new THREE.PerspectiveCamera(46, 1, 0.3, 9000), time = { value: 0 };
  let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  /* ---------- the pictures ---------- */
  const tee = createPicture(TEE[eye], time); S.add(tee.whole, tee.relief); let near = null, nearPad = -1;
  tee.whole.renderOrder = -20; tee.relief.renderOrder = -16; tee.relief.onBeforeRender = r => { r.clearDepth(); };      // what is nearer in the tee's picture lies over the close one, whatever that one's depth
  const meta = await (await fetch(`${DIR}${id}.json`)).json(), [kit, sky] = await Promise.all([createKit(id, { base: DIR }), unpack(`${DIR}${id}_sky.bin`), tee.load(`${id}_${eye}`, meta.patch[eye])]);
  tee.whole.visible = true;
  if (K.warm) kit.mat.color.setRGB(...K.warm);      // the light thrown up by a yard full of pale rubble, which one view from the pad's middle misses
  function closeOn(i) {      // the close picture of the pad in play; the last one is let go
    if (i === nearPad) return; if (near) { S.remove(near.whole, near.relief); near.dispose(); } nearPad = i; const N = near = createPicture(closeEye(MD.PADS[i]), time); N.whole.renderOrder = -20; N.relief.renderOrder = -18; S.add(N.whole, N.relief);
    N.load(`${id}_c${i}`).catch(() => {}); place.near = N;
  }
  let gk = -1;
  function glide(k) {
    const N = near && near.ready ? near : null; if (k !== gk && k > 0) { tee.pull(); if (N) N.pull(); } gk = k; const mid = k > 0 && k < 1, a = N ? 1 - THREE.MathUtils.smoothstep(k, 0.22, 0.72) : 1;
    tee.whole.visible = !N || k <= 0; tee.U.uDeep.value = k <= 0 ? 1 : 0;      // while a close picture is still on its way the tee's fills in behind its own relief
    tee.relief.visible = (mid && a > 0) || (k >= 1 && !N); tee.fade(a);
    if (near) { near.whole.visible = !!N && k > 0; near.U.uDeep.value = k >= 1 ? 1 : 0; near.relief.visible = !!N && mid; near.fade(1); }
  }

  /* ---------- the light: the bake's sun, and the bake's own view all round from the pad for the rest ---------- */
  const sunDir = new THREE.Vector3(...K.sun).normalize(), sun = new THREE.DirectionalLight(new THREE.Color(...K.col), K.e / Math.PI); sun.castShadow = true; S.add(sun, sun.target);
  { const n = coarse ? 2048 : 4096; sun.shadow.mapSize.set(n, n); const c = sun.shadow.camera; c.left = -62; c.right = 62; c.top = 62; c.bottom = -62; c.near = 10; c.far = 600; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.12; sun.shadow.radius = 2; }
  { const W = 128, H = 64, h = new Uint16Array(sky), d = new Float32Array(W * H * 4); for (let i = 0; i < W * H; i++) { for (let j = 0; j < 3; j++) { const v = h[i * 3 + j], e = (v >> 10) & 31, m = v & 1023; d[i * 4 + j] = e ? Math.pow(2, e - 15) * (1 + m / 1024) : m / 1024 * Math.pow(2, -14); } d[i * 4 + 3] = 1; }
    const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; const pm = new THREE.PMREMGenerator(renderer); S.environment = pm.fromEquirectangular(t).texture; t.dispose(); pm.dispose(); }
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: K.shade[0], opacity: K.shade[1], fog: false, toneMapped: false })); catcher.receiveShadow = true; catcher.renderOrder = -10; S.add(catcher);
  // soft dark where a piece stands on the pad, which the sun's own shadow leaves out
  const contactT = cvT(64, 64, (k, w) => { const g = k.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(0.55, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = g; k.fillRect(0, 0, w, w); });
  const contact = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: contactT, color: K.shade[0], transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false, fog: false }), 80); contact.count = 0; contact.frustumCulled = false; contact.renderOrder = -9; S.add(contact);

  /* ---------- a build on a pad: one mesh a piece, posed from the tumble ---------- */
  const armOff = new THREE.Vector3(), M4 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), up = new THREE.Vector3();
  function build(Sb, padIndex) {
    const pad = MD.PADS[padIndex], k = Sb.k || 1, par = new THREE.Group(); par.position.set(pad.x, pad.y, -pad.d); par.scale.set(1, 1, -1); S.add(par);      // pad frame: w back = -z
    for (const g of Sb.ground || []) { const o = kit.ground(g); o.position.set(g.pos[0], g.pos[1], g.pos[2] || 0); o.rotation.z = g.rot || 0; par.add(o); }
    const meshes = Sb.pieces.map((p, i) => { const o = kit.piece(p, k, i); o.position.set(...p.pos); if (p.rot) o.rotation.z = p.rot; o.userData.piece = p.i; par.add(o); return o; });
    const ties = Sb.pieces.map(p => { if (!p.tie) return null; const g = kit.tie(p, k); par.add(g); return g; });
    let top = 0; for (const p of Sb.pieces) top = Math.max(top, p.pos[1] + p.size[1] / 2);
    tee.U.uIdle.value.set(...MD.PADS.map((_, i) => (i === padIndex ? 0 : 1))); closeOn(padIndex);
    floor = pad.y; let risen = 1;
    function shade() {      // the contact shadows of what stands or lies on the pad
      let n = 0; if (risen >= 1) meshes.forEach((o, i) => { if (!o.visible || n >= 80) return; const s = Sb.pieces[i].size, q = o.quaternion; up.set(0, 1, 0).applyQuaternion(q); const uy = Math.abs(up.y), hh = (s[1] * uy + s[0] * (1 - uy)) / 2, gap = o.position.y - hh; if (gap > 1.2 * k) return; const w = s[0] * uy + s[1] * (1 - uy), f = Math.max(0, 1 - Math.max(0, gap) / (1.2 * k));
        contact.setMatrixAt(n++, M4.compose(P3.set(pad.x + o.position.x, pad.y + 0.06, -pad.d - o.position.z), Q0, S3.set((w + 1.5 * k) * f + 0.01, 1, (s[2] + 1.5 * k) * f + 0.01))); }); contact.count = n; contact.instanceMatrix.needsUpdate = true;
    }
    function pose(sim) {
      sim.items.forEach((it, i) => {
        const o = meshes[i]; if (!o || it.flee) return;      // one running off is moved by the page
        if (!it.alive) { o.visible = false; if (ties[i]) ties[i].visible = false; return; }
        if (it.arm) { armOff.set(it.arm.com[0], it.arm.com[1], 0).applyQuaternion(it.b.quaternion); o.position.set(it.b.position.x - armOff.x, it.b.position.y - armOff.y, it.b.position.z - armOff.z); } else o.position.copy(it.b.position);
        o.quaternion.copy(it.b.quaternion); if (o.userData.rope) o.userData.rope.visible = !!it.hung; if (ties[i]) ties[i].visible = !!it.hung;
      }); shade();
    }
    // the next build going up: it rises out of the pad (u from 0 to 1)
    function rise(u) { risen = u; const e = 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3); par.position.y = pad.y - (1 - e) * (top + 2); par.visible = u > 0; contact.visible = u >= 1; }
    function remove() { S.remove(par); contact.count = 0; par.traverse(o => { if (o.isMesh && !o.geometry.userData.shared) o.geometry.dispose(); }); }
    sun.target.position.set(pad.x, pad.y + 10, -pad.d); sun.position.copy(sun.target.position).addScaledVector(sunDir, 320); catcher.position.set(pad.x, pad.y + 0.05, -pad.d); catcher.scale.set(pad.hw * 2, 1, pad.hd * 2);
    return { group: par, meshes, pose, rise, remove, centre: new THREE.Vector3(pad.x, pad.y + top * 0.4, -pad.d), top, pad };
  }

  /* ---------- effects: a blast, bits of what broke, dust ---------- */
  const fx = [], sprite = (map, color, blending = THREE.NormalBlending) => new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false, blending, rotation: rnd() * 6 }));
  const puffT = [0, 1, 2].map(v => cvT(128, 128, (k, w) => { for (let i = 0; i < 46; i++) { const a = hsh(i, v) * 6.283, r = Math.sqrt(hsh(i, v + 9)) * 34, x = w / 2 + Math.cos(a) * r, y = w / 2 + Math.sin(a) * r * 0.85, R = 12 + hsh(i, v + 5) * 17, l = Math.round(150 + 105 * (1 - y / w) + 20 * (hsh(i, 3) - 0.5)), g = k.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(${l},${l},${l},0.26)`); g.addColorStop(1, `rgba(${l},${l},${l},0)`); k.fillStyle = g; k.fillRect(0, 0, w, w); } }));
  const bloomT = cvT(128, 128, (k, w) => { const g = k.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(255,255,255,0.8)'); g.addColorStop(0.5, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = g; k.fillRect(0, 0, w, w); });
  let floor = -99;      // the pad in play: dust lies on it, not half through it
  function dust(p, s, c, life, rise, spread = s) { const o = sprite(puffT[Math.floor(rnd() * 3)], c); o.material.rotation = rnd() * 1.4 - 0.7; o.position.set(p[0] + (rnd() - 0.5) * spread, p[1] + (rnd() - 0.4) * spread * 0.7, p[2] + (rnd() - 0.5) * spread); o.position.y = Math.max(o.position.y, floor + s * 0.42); S.add(o); fx.push({ m: o, t: 0, life, grow: s, op: 0.85, kind: 'puff', v: new THREE.Vector3((rnd() - 0.5) * s * 0.6, rise * (0.4 + rnd() * 0.8), (rnd() - 0.5) * s * 0.6) }); }
  function boom(p, r = 10) {
    K.flash.forEach((c, j) => { const o = sprite(bloomT, c, THREE.AdditiveBlending); o.position.set(p[0], p[1] + r * 0.12, p[2]); S.add(o); fx.push({ m: o, t: 0, life: [0.55, 0.42, 0.28][j], grow: r * [3.2, 2.2, 1.3][j], op: 1, kind: 'flash' }); });
    for (let j = 0; j < 7; j++) dust(p, r * 0.7, id === 'ice' ? 0xffffff : 0xffa050, 0.5 + rnd() * 0.3, r * 0.5, r * 0.6);
    for (let j = 0; j < 11; j++) dust(p, r * (0.6 + rnd() * 0.5), id === 'ice' ? 0xe6f3fc : [0x6a5f54, 0x8c7f70, K.puff][j % 3], 1.5 + rnd() * 1.1, r * 0.35, r * 0.9);
  }
  function splinters(p, m, s = 1) {
    for (let j = 0; j < 12; j++) { const o = new THREE.Mesh(kit.chips(m), kit.mat); o.position.set(p[0] + (rnd() - 0.5) * 2 * s, p[1] + (rnd() - 0.5) * 2 * s, p[2] + (rnd() - 0.5) * s); o.scale.setScalar(s * (0.35 + rnd() * 1.1)); o.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); o.castShadow = true; S.add(o); fx.push({ m: o, t: 0, life: 1.3, v: new THREE.Vector3((rnd() - 0.5) * 14, 3 + rnd() * 10, (rnd() - 0.4) * 14), spin: rnd() * 10, kind: 'chip' }); }
    for (let j = 0; j < 4; j++) dust(p, s * (2.2 + rnd() * 2), K.puff, 0.9 + rnd() * 0.7, 2, s * 2.4);
  }
  function puff(p, s = 1.5, c = K.puff, life = 1) { for (let i = 0; i < 2; i++) dust(p, s * (1.6 + rnd()), c, life, 2, s); }
  function stepFx(dt) {
    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i]; f.t += dt; const u = f.t / f.life;
      if (u >= 1) { S.remove(f.m); if (f.kind !== 'chip') f.m.material.dispose(); fx.splice(i, 1); continue; }
      if (f.kind === 'flash') { f.m.scale.setScalar(f.grow * (0.45 + 0.55 * Math.sqrt(u))); f.m.material.opacity = (1 - u) ** 1.5; }
      else if (f.kind === 'puff') { f.m.scale.setScalar(f.grow * (0.55 + 0.75 * Math.sqrt(u))); f.m.position.addScaledVector(f.v, dt); f.v.multiplyScalar(1 - 1.6 * dt); f.m.material.opacity = f.op * Math.min(1, u * 9) * (1 - u); }
      else { f.v.y -= 19.6 * dt; f.m.position.addScaledVector(f.v, dt); f.m.rotation.x += f.spin * dt; f.m.rotation.y += f.spin * dt * 0.7; if (u > 0.7) f.m.scale.multiplyScalar(0.92); }
    }
  }

  /* ---------- what stirs: birds far off, snow in the air ---------- */
  const stirs = [];
  for (const [cx, cy, cz, n] of K.birds || []) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.5, 1.9, 0.5, 0.3, 0, 0, 0.35, 0, 0, -0.5, 0, 0, 0.35, -1.9, 0.5, 0.3], 3)); const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0x23252b, side: THREE.DoubleSide, toneMapped: false, fog: false }), n), E = new THREE.Euler(); m.frustumCulled = false; S.add(m);
    stirs.push(t => { for (let i = 0; i < n; i++) { const a = t * 0.16 + i * 0.41 + Math.sin(i * 3.1) * 0.5, r = 45 * (0.7 + (i % 5) * 0.12), f = 0.35 + 0.65 * Math.abs(Math.sin(t * 5.5 + i * 1.7)); m.setMatrixAt(i, M4.compose(P3.set(cx + Math.cos(a) * r * 1.5, cy + Math.sin(t * 0.4 + i * 0.9) * 4 + (i % 4) * 3, cz + Math.sin(a) * r), new THREE.Quaternion().setFromEuler(E.set(0, -a, 0.2)), S3.set(0.6, 0.6 * f + 0.1, 0.6))); } m.instanceMatrix.needsUpdate = true; });
  }
  if (K.snow) {
    const n = 420, p = new Float32Array(n * 3).map(() => rnd()), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { uTime: time, uPx: { value: renderer.getPixelRatio() } },
      vertexShader: 'uniform float uTime, uPx; varying float vA; void main(){ vec3 b = vec3(44.0, 24.0, 44.0), q = position * b; q.y -= uTime * (0.7 + position.x * 0.6); q.x += uTime * 0.5 + sin(uTime * 0.6 + position.z * 40.0) * 0.5; vec3 c = cameraPosition; vec3 w = mod(q - c, b) - b * 0.5 + c; vec4 v = viewMatrix * vec4(w, 1.0); vA = smoothstep(1.5, 5.0, -v.z) * (1.0 - smoothstep(14.0, 22.0, -v.z)); gl_PointSize = uPx * clamp(26.0 / -v.z, 1.0, 6.0); gl_Position = projectionMatrix * v; }',
      fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0), vA * 0.75 * smoothstep(0.5, 0.15, d)); }' })); m.frustumCulled = false; m.renderOrder = 4; S.add(m);
  }

  const toWorld = (pad, [u, h, w]) => [pad.x + u, pad.y + h, -(pad.d + w)];      // a pad-frame point to the world
  // where the camera goes for the fall: always the eye the pad's picture was taken from, turned to the build, the lens
  // in or out for its size (it used to step closer or further, which one picture can't follow)
  function closeView(pad, Sb) {
    let x0 = 1e9, x1 = -1e9, top = 0; for (const p of Sb.pieces) { x0 = Math.min(x0, p.pos[0] - p.size[0] / 2); x1 = Math.max(x1, p.pos[0] + p.size[0] / 2); top = Math.max(top, p.pos[1] + p.size[1] / 2); }
    const D = Math.max(x1 - x0, top * 1.5, 24) * 1.05 + 14, E = closeEye(pad), pos = new THREE.Vector3(...E.at), z0 = camera.zoom, V = viewRect(camera), look = new THREE.Vector3(), q = new THREE.Vector3(), M = new THREE.Matrix4(), I = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
    let zoom = THREE.MathUtils.clamp(CLOSE.D / D, 0.72, 1.6);
    // the picture's own axes, to keep all four corners of the view on it: a phone on its side is wide, a projector shows far more above level than below
    I.makeRotationFromEuler(new THREE.Euler(-E.pitch, -E.yaw, 0, 'YXZ')).invert();
    for (let n = 0; n < 40; n++, zoom *= 1.02) {
      const above = Math.atan(V.top * z0 / zoom), roof = Math.atan(E.span[3]) - E.pitch - 0.03, tip = Math.atan2(pad.y + top + 1.5 - pos.y, CLOSE.D);   // the build's top in the view, the view's top on the picture
      const y = Math.min(Math.max(pad.y + Math.min(top * 0.42, 17), pos.y + CLOSE.D * Math.tan(tip - above)), pos.y + CLOSE.D * Math.tan(roof - above));
      look.set(pad.x + (x0 + x1) / 2 * 0.6, y, -pad.d); M.lookAt(pos, look, up);
      let ok = true; for (const x of [V.left, V.right]) for (const h of [V.top, V.bottom]) { q.set(x * z0 / zoom, h * z0 / zoom, -1).transformDirection(M).transformDirection(I); const a = q.x / -q.z, b = q.y / -q.z; if (a < E.span[0] + 0.01 || a > E.span[1] - 0.01 || b < E.span[2] + 0.005 || b > E.span[3] - 0.005) ok = false; }
      if (ok) break;
    }
    return { pos, look, zoom };
  }
  // the gold box round the piece you're aiming at
  const markG = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: 0xffd23f, toneMapped: false, depthTest: false, transparent: true })); markG.userData.aimMark = true; markG.renderOrder = 5; markG.visible = false; S.add(markG);
  let marked = null; const bb = new THREE.Box3(), bc = new THREE.Vector3(), bs = new THREE.Vector3(), mark = o => { marked = o || null; markG.visible = !!o; };
  function animate(t, dt) {
    time.value = t % 3600; stepFx(dt); for (const f of stirs) f(t);
    if (marked) { if (!marked.visible || !marked.parent || !marked.parent.visible) markG.visible = false; else { bb.setFromObject(marked); bb.getCenter(bc); bb.getSize(bs); markG.position.copy(bc); markG.scale.copy(bs).addScalar(0.8); markG.material.opacity = 0.65 + 0.35 * Math.sin(t * 6); markG.visible = true; } }
  }
  // the review tools' wide view is the tee's: the place is only whole from the eyes it was taken from
  const wide = { fov: 46 }; for (const k of ['pos', 'look']) Object.defineProperty(wide, k, { enumerable: true, get: () => { const p = camera.position, d = camera.getWorldDirection(new THREE.Vector3()); return k === 'pos' ? p.toArray() : p.clone().addScaledVector(d, 100).toArray(); } });
  const place = { renderer, scene: S, sceneId: id, camera, sunDir, groundAt: MD.ground, surfaceAt: () => 'rough', aimShadows: () => {}, animate, pads: MD.PADS, build, closeView, glide, boom, splinters, puff, toWorld, mark, wide, kit, tee, near: null };
  return place;
}
