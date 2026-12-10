// Zombie look test (zombie-look.html): judge whether realistic zombies look good enough and
// whether a horde runs well on a phone, before the new zombies game is built. Not linked from
// any menu. Four views: at the window, a pack at 150 yd, the horde, and the attack that ends a
// run. Night: moonlight from beyond the zombies (a rim on their edges), ground fog, a flickering
// bulb in the room and a neon sign out in the old park.
// Test hooks: window.__zl = { show(view), who(i), zoom(on), stats() }, __advance(s, n) under __lowq.

import { createStage, fbm, rng, GLSL_NOISE, signTexture } from '../world/stage.js';
import { loadZombies, Zombie, AVATARS, WALKS, LOD_NEAR } from './zombies.js';

const YD = 0.9144;
const $ = s => document.querySelector(s);
const LOWQ = !!window.__lowq;

/* ---------------- stage: night, the moon low ahead beyond the zombies ---------------- */
const st = createStage($('#stage'), {
  elev: 24, az: 192, sunColor: 0xa9bde8, sunInt: 1.7, exposure: 1.05,
  hemiSky: 0x283654, hemiGround: 0x0c0b0a, hemiInt: 0.4, fogColor: 0x0b1018, shadowBox: 14,
});
const { renderer, scene, camera, sun, hemi } = st;
st.sky.visible = false; scene.environment = null;
scene.fog = new THREE.FogExp2(0x121a28, 0.0062);
const moonDir = st.sunDir.clone();
const R = rng(1209);

// the sky: deep blue, stars, the moon, a glow over the far park
const skyU = { uMoon: { value: moonDir }, uT: { value: 0 } };
scene.add(new THREE.Mesh(new THREE.SphereGeometry(4000, 40, 20), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position + cameraPosition, 1.0); gl_Position = p.xyww; }',
  fragmentShader: `varying vec3 vDir; uniform vec3 uMoon; uniform float uT;
${GLSL_NOISE}
float h31(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
void main(){
  vec3 d = normalize(vDir); float h = d.y;
  vec3 c = mix(vec3(0.05, 0.065, 0.10), vec3(0.008, 0.01, 0.022), smoothstep(-0.02, 0.5, h));
  c += vec3(0.09, 0.05, 0.06) * exp(-max(h, 0.0) * 22.0) * smoothstep(-0.1, 0.0, h) * (0.6 + 0.4 * smoothstep(0.3, -0.6, d.z));
  vec3 sp = d * 240.0, cell = floor(sp); float r = h31(cell);
  c += vec3(0.85, 0.9, 1.0) * step(0.983, r) * smoothstep(0.3, 0.0, length(fract(sp) - 0.5)) * smoothstep(0.04, 0.25, h) * (0.5 + 0.5 * sin(uT * (1.5 + r * 4.0) + r * 30.0));
  float a = acos(clamp(dot(d, uMoon), -1.0, 1.0));
  vec2 mp = vec2(dot(d, normalize(cross(uMoon, vec3(0.0, 1.0, 0.0)))), d.y - uMoon.y) * 26.0;
  c = mix(c, vec3(1.0, 0.93, 0.82) * (0.6 + 0.45 * smoothstep(0.3, 0.7, fb(mp + 3.0))), smoothstep(0.034, 0.03, a));
  c += vec3(0.5, 0.55, 0.68) * (exp(-a * 9.0) * 0.32 + exp(-a * 2.6) * 0.07);
  vec2 cp = d.xz / max(d.y + 0.06, 0.04) * 0.5 + vec2(uT * 0.003, 0.0);
  float cl = smoothstep(0.45, 0.8, fb(cp * 1.4)) * smoothstep(-0.02, 0.12, h);
  c = mix(c, vec3(0.03, 0.035, 0.05) + vec3(0.4, 0.45, 0.58) * exp(-a * 4.5) * 0.45, cl * 0.85);
  gl_FragColor = vec4(c, 1.0);
}`,
})));

// moon key from beyond the zombies, a faint cool fill from behind you so faces read
sun.color.set(0xa9bde8);
const fill = new THREE.DirectionalLight(0x6f86b8, 0.5); // faces at the window; dimmed for the far views (show)
const key = new THREE.SpotLight(0xd8dcef, 0, 14, 0.7, 0.6, 1.2); key.position.set(0.5, 2.6, 1.8); key.target.position.set(0, 1.2, -3.2); scene.add(key, key.target); // the line-up only: a torch on them fill.position.set(0.3, 0.6, 1).multiplyScalar(50); scene.add(fill);

/* ---------------- the ground: a trampled field at the edge of an old park ---------------- */
const groundTex = (() => {
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), im = g.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const n = fbm(x / 22, y / 22), m = fbm(x / 5 + 40, y / 5), k = (y * S + x) * 4;
    const grass = Math.max(0, Math.min(1, (n - 0.42) * 3));
    im.data[k] = 40 + 30 * m - grass * 14; im.data[k + 1] = 38 + 26 * m + grass * 6; im.data[k + 2] = 30 + 16 * m - grass * 8; im.data[k + 3] = 255;
  }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(160, 160); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
})();
const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.96, color: 0x9a9a9a }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

// ground fog: drifting sheets low over the field
const fogU = { uT: { value: 0 }, uCol: { value: new THREE.Color(0x6a7c9c) } };
const fogMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, fogU]),
  vertexShader: `varying vec3 vW;
${THREE.ShaderChunk.fog_pars_vertex}
void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
${THREE.ShaderChunk.fog_vertex}
}`,
  fragmentShader: `varying vec3 vW; uniform float uT; uniform vec3 uCol;
${THREE.ShaderChunk.fog_pars_fragment}
${GLSL_NOISE}
void main(){ vec2 p = vW.xz * 0.07 + vec2(uT * 0.02, uT * 0.008);
  float n = fb(p) * 0.65 + fb(p * 2.7 + 9.0) * 0.35;
  float a = smoothstep(0.34, 0.85, n) * 0.3 * smoothstep(0.0, 6.0, length(vW.xz - cameraPosition.xz));
  gl_FragColor = vec4(uCol, a);
${THREE.ShaderChunk.fog_fragment}
}`,
});
fogMat.uniforms.uCol = fogU.uCol; fogMat.uniforms.uT = fogU.uT;
for (const [y, s] of [[0.25, 0], [0.7, 31], [1.3, 77]]) {
  const f = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), fogMat); f.rotation.x = -Math.PI / 2; f.position.set(s, y, -200); f.renderOrder = 2; scene.add(f);
}

/* ---------------- the old park beyond: a dead Ferris wheel, a neon sign, fence posts ---------------- */
const dark = new THREE.MeshStandardMaterial({ color: 0x1a1c22, roughness: 0.8, metalness: 0.4 });
{
  const wheel = new THREE.Group(); wheel.position.set(-95, 0, -330);
  const W = 34;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(W, 0.5, 6, 64), dark); rim.position.y = W + 6; wheel.add(rim);
  for (let i = 0; i < 16; i++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, W * 2, 4), dark); sp.position.y = W + 6; sp.rotation.z = i / 16 * Math.PI; wheel.add(sp); }
  for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, (W + 6) * 1.15, 5), dark); leg.position.set(s * 12, (W + 6) / 2, 0); leg.rotation.z = s * 0.33; wheel.add(leg); }
  wheel.rotation.z = 0.03; scene.add(wheel);
}
// a flickering neon sign on a frame out in the field
const neonCv = document.createElement('canvas'); neonCv.width = 512; neonCv.height = 128;
{ const g = neonCv.getContext('2d'); g.font = '700 92px Arial Narrow, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ff2a5a'; g.shadowBlur = 24; g.fillStyle = '#ffd0dc'; g.fillText('R I D E S', 256, 66); g.shadowBlur = 8; g.fillText('R I D E S', 256, 66); }
const neonTex = new THREE.CanvasTexture(neonCv); neonTex.encoding = THREE.sRGBEncoding;
const neonMat = new THREE.MeshBasicMaterial({ map: neonTex, transparent: true, color: 0xffffff, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending });
const neon = new THREE.Group(); neon.position.set(-14, 0, -26);
{ const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), neonMat); sign.position.y = 4.2; neon.add(sign);
  const board = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.9, 0.15), dark); board.position.set(0, 4.2, -0.12); neon.add(board);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.2, 6), dark); p.position.set(s * 2.6, 2.1, -0.12); p.castShadow = true; neon.add(p); }
  neon.rotation.y = 0.5; scene.add(neon); }
const neonLight = new THREE.PointLight(0xff3060, 5, 15, 1.8); neonLight.position.set(-13.6, 4, -25); scene.add(neonLight);
// fence posts and wire along the field's edge, and yard posts for the far view
const postMat = new THREE.MeshStandardMaterial({ color: 0x3a3028, roughness: 0.9 });
for (let i = 0; i < 26; i++) {
  const x = -60 + i * 4.8 + (R() - 0.5), z = -12 - R() * 2, p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1 + R() * 0.3, 0.12), postMat);
  p.position.set(x, 0.55, z); p.rotation.z = (R() - 0.5) * 0.25; p.castShadow = true; scene.add(p);
}
const markers = new THREE.Group(); scene.add(markers);
for (const yd of [50, 100, 150, 200]) {
  const tex = signTexture(`${yd}`, 'YD', { bg: '#2a2422', fg: '#f1eee3' });
  for (const x of [-9, 9]) {
    const g = new THREE.Group(); g.position.set(x, 0, -yd * YD);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 6), postMat); pole.position.y = 1.1; g.add(pole);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: 0x8a8a8a, fog: true })); board.position.y = 2.3; g.add(board);
    markers.add(g);
  }
  const line = new THREE.Mesh(new THREE.PlaneGeometry(18, 0.25), new THREE.MeshBasicMaterial({ color: 0x8c8a80, transparent: true, opacity: 0.55, fog: true }));
  line.rotation.x = -Math.PI / 2; line.position.set(0, 0.02, -yd * YD); markers.add(line);
}

/* ---------------- the room and its boarded window ---------------- */
const room = new THREE.Group(); scene.add(room);
const plaster = new THREE.MeshStandardMaterial({ color: 0x2b2824, roughness: 0.97 });
const woodTex = (() => {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const g = cv.getContext('2d');
  g.fillStyle = '#6b5440'; g.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${30 + R() * 40},${20 + R() * 25},${12 + R() * 15},${0.25 + R() * 0.4})`; g.lineWidth = 0.5 + R() * 2; const x = R() * 64; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + R() * 6 - 3, 80, x + R() * 6 - 3, 170, x + R() * 4 - 2, 256); g.stroke(); }
  for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(30,20,14,0.7)'; g.beginPath(); g.ellipse(R() * 64, R() * 256, 3 + R() * 3, 6 + R() * 5, 0, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return t;
})();
const wood = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.85, color: 0xb0a090 });
const WX = 0.78, WY0 = 0.9, WY1 = 2.2, WALLZ = 0; // the opening and the wall's outer face
const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; room.add(b); return b; };
box(6, WY0, 0.25, plaster, 0, WY0 / 2, WALLZ + 0.125);
box(6, 2.9 - WY1, 0.25, plaster, 0, (2.9 + WY1) / 2, WALLZ + 0.125);
box(3 - WX, WY1 - WY0, 0.25, plaster, -(3 + WX) / 2, (WY0 + WY1) / 2, WALLZ + 0.125);
box(3 - WX, WY1 - WY0, 0.25, plaster, (3 + WX) / 2, (WY0 + WY1) / 2, WALLZ + 0.125);
box(WX * 2 + 0.16, 0.07, 0.34, wood, 0, WY0 + 0.035, WALLZ + 0.12); // sill
box(6, 0.1, 4, plaster, 0, -0.05, 2.1); box(6, 0.1, 4, plaster, 0, 2.95, 2.1); // floor, ceiling
box(0.1, 3, 4, plaster, -3, 1.5, 2.1); box(0.1, 3, 4, plaster, 3, 1.5, 2.1); box(6, 3, 0.1, plaster, 0, 1.5, 4.1);
// boards nailed across the outside, a gap where the arms come through, one hanging by a nail
const BOARDS = [
  { y: 1.08, r: 0.05, w: 1.8 }, { y: 1.34, r: -0.09, w: 1.85 }, { y: 2.02, r: 0.11, w: 1.86 }, { y: 1.3, r: 0.95, w: 1.0, x: 0.55, hang: true },
];
const boards = BOARDS.map(b => {
  const m = box(b.w, 0.16, 0.035, wood, b.x || 0, b.y, WALLZ - 0.03);
  m.rotation.z = b.r; m.userData = { ...b, home: m.position.clone(), rot: m.rotation.clone() };
  return m;
});
// the bulb hanging in the room behind you: warm, flickering, the light on the faces at the window
const bulb = new THREE.PointLight(0xffd2a8, 1.5, 7, 1.7); bulb.position.set(0.45, 2.5, 1.9); bulb.castShadow = true;
bulb.shadow.mapSize.set(LOWQ || st.coarse ? 512 : 1024, LOWQ || st.coarse ? 512 : 1024); bulb.shadow.bias = -0.002; room.add(bulb);
const bulbMesh = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false })); bulbMesh.position.copy(bulb.position); room.add(bulbMesh);

/* ---------------- zombies ---------------- */
let T = null; // loaded templates
let zs = []; // live zombies
const zRoot = new THREE.Group(); scene.add(zRoot);
let who = -1; // -1 mixed, else an index into AVATARS
const pickTpl = i => T.templates[who >= 0 ? who : i % T.templates.length];
function clearZ() { for (const z of zs) { zRoot.remove(z.root); z.mixer.stopAllAction(); } zs = []; }
function spawn(i, x, z, opts = {}) {
  const zb = new Zombie(pickTpl(i), T.speeds, rng(7919 * (i + 1) + (opts.seed || 0)), opts);
  zb.root.position.set(x, 0, z); zRoot.add(zb.root); zs.push(zb); return zb;
}
const faceTo = (zb, x, z) => { zb.heading = Math.atan2(x - zb.root.position.x, z - zb.root.position.z); };

/* ---------------- views ---------------- */
let view = 'window', zoomed = false, vt = 0; // vt: time in this view
const CAM = { lineup: { pos: [0, 1.35, 2.6], look: [0, 1.05, -3.2], fov: 50 }, window: { pos: [0.12, 1.58, 1.15], look: [0.05, 1.42, -6], fov: 48 }, far: { pos: [0, 6.2, 0.6], look: [0, 0, -150 * YD], fov: 50 }, horde: { pos: [0, 6.2, 0.6], look: [0, 0, -130 * YD], fov: 50 } };
CAM.attack = CAM.window;
const camBase = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
// screen height in CSS px of a 1.75 m zombie at `yd` with the current camera
const pxAt = yd => innerHeight * (1.75 / (yd * YD)) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
function setCam(k) {
  const c = CAM[k]; camBase.pos.fromArray(c.pos); camBase.look.fromArray(c.look);
  camera.fov = zoomed && k !== 'attack' ? (k === 'window' || k === 'lineup' ? 20 : 12.5) : c.fov; camera.updateProjectionMatrix();
  camera.position.copy(camBase.pos); camera.up.set(0, 1, 0); camera.lookAt(camBase.look);
}
const WIN_SPOTS = [ // where each at-the-window zombie stands and what it does
  { x: -0.3, z: -0.42, act: 'reach', clip: 'idle_drunk' },
  { x: 0.52, z: -0.52, act: 'pull', clip: 'try_door' },
  { x: 0.7, z: -9.0, act: 'walk', to: [1.15, -1.2], clip: 'walk_bruised', rate: 0.82, then: 'knock_door' },
  { x: -2.6, z: -6.2, act: 'walk', to: [-1.1, -1.05], clip: 'walk_drunk', rate: 0.78 },
];
const reachIn = new THREE.Vector3(0.0, 1.3, 0.5); // a point inside the room the hands go for
function setupWindow() {
  for (const [i, s] of WIN_SPOTS.entries()) {
    const zb = spawn(i, s.x, s.z, { seed: 3 });
    zb.spot = s; zb.state = s.act;
    if (s.act === 'walk') { faceTo(zb, s.to[0], s.to[1]); zb.play(s.clip, { rate: s.rate, fade: 0, at: R() }); zb.reachTo = 0.55; zb.armLift = 0.15; }
    else { faceTo(zb, s.x * 0.4, 1); zb.play(s.clip, { fade: 0, at: R() }); zb.reachTo = zb.reach = s.act === 'reach' ? 1 : 0.85; zb.reachTarget = s.act === 'reach' ? reachIn.clone().add(new THREE.Vector3(-0.25, 0, 0)) : boards[3].position; }
    zb.lookAt = camera.position; zb.headNod = 0.05;
  }
}
function updateWindow(dt) {
  for (const zb of zs) {
    if (zb.state !== 'walk') continue;
    const [tx, tz] = zb.spot.to, p = zb.root.position, d = Math.hypot(tx - p.x, tz - p.z);
    if (d < 0.15) { zb.state = 'arrived'; zb.play(zb.spot.then || 'idle_drunk', { fade: 0.6 }); zb.speed = 0; faceTo(zb, p.x * 0.3, 1); zb.reachTo = zb.spot.then ? 0 : 1; zb.reachTarget = reachIn.clone().add(new THREE.Vector3(p.x * 0.4, -0.05, 0)); zb.arrivedAt = vt; }
    else faceTo(zb, tx, tz);
  }
  // the walkers go round again a while after they arrive
  for (const zb of zs) if (zb.state === 'arrived' && vt - zb.arrivedAt > 9) {
    const s = zb.spot; zb.root.position.set(s.x, 0, s.z); zb.state = 'walk'; zb.reachTo = 0.55; zb.reachTarget = null; zb.play(s.clip, { rate: s.rate, fade: 0 }); faceTo(zb, s.to[0], s.to[1]);
  }
}
const PACK = [[0, 0], [-2.2, 1.4], [2.0, 0.9], [-0.9, 3.1], [1.3, 3.6], [3.4, 2.6]];
function setupPack() {
  for (const [i, [dx, dz]] of PACK.entries()) {
    const zb = spawn(i, dx * 1.3, -150 * YD + dz * 1.4, { seed: 11 });
    zb.play(WALKS[i % 3], { rate: 0.75 + R() * 0.2, fade: 0, at: R() }); zb.heading = Math.PI + (R() - 0.5) * 0.1;
    zb.reachTo = zb.reach = i % 2 ? 0.7 : 0; zb.shadows(false);
  }
}
function updatePack() {
  for (const zb of zs) {
    if (zb.root.position.z > -18 * YD) zb.root.position.z -= (150 - 18) * YD; // round again from 150 yd
    zb.heading = Math.PI + Math.sin(vt * 0.2 + zb.phase) * 0.06;
  }
}
function setupLineup() { // the six side by side, for comparing them (the contact sheet; not on a button)
  T.templates.forEach((tp, i) => { const zb = new Zombie(tp, T.speeds, rng(31 + i), { scale: 1 }); zb.root.position.set((i - 2.5) * 1.25, 0, -3.2); zRoot.add(zb.root); zs.push(zb); zb.play('idle_drunk', { fade: 0, at: 0.1 + i * 0.13 }); zb.heading = 0; zb.reachTo = zb.reach = i % 2 ? 0.8 : 0; zb.shadows(true); zb.lookAt = camera.position; zb.headNod = -0.45; });
}
const HORDE_N = 40;
function setupHorde() {
  for (let i = 0; i < HORDE_N; i++) {
    const d = (40 + R() * 180) * YD, spread = 6 + d * 0.22;
    const zb = spawn(i, (R() - 0.5) * 2 * spread, -d, { seed: 23 + i, scale: 0.9 + R() * 0.18 });
    zb.play(WALKS[Math.floor(R() * 3)], { rate: 0.7 + R() * 0.35, fade: 0, at: R() });
    zb.heading = Math.PI + (R() - 0.5) * 0.25; zb.reachTo = zb.reach = R() < 0.45 ? 0.5 + R() * 0.5 : 0; zb.shadows(false);
  }
}
function updateHorde() {
  for (const zb of zs) if (zb.root.position.z > -38 * YD) { zb.root.position.z = -220 * YD - R() * 10; zb.root.position.x = (R() - 0.5) * 2 * (6 + 200 * YD * 0.22); }
}

/* ---------------- the attack: boards splinter, they come through, red closes in, dark ---------------- */
const hurt = $('#hurt'), flash = $('#flash'), black = $('#black');
let atk = null;
const splinters = (() => {
  const N = 60, g = new THREE.BoxGeometry(0.02, 0.02, 0.12), m = new THREE.InstancedMesh(g, wood, N); m.visible = false; room.add(m);
  return { m, N, p: Array.from({ length: N }, () => ({ pos: new THREE.Vector3(), vel: new THREE.Vector3(), rot: new THREE.Euler(), spin: new THREE.Vector3() })) };
})();
function setupAttack() {
  setupWindow();
  atk = { hits: 0, nextHit: 2.0, broke: false, lunger: zs[0], second: zs[1], shake: 0, red: 0, fall: 0 };
  hurt.style.opacity = 0; flash.style.opacity = 0; black.style.opacity = 0; black.classList.remove('end');
}
const shakeOff = new THREE.Vector3();
function updateAttack(dt) {
  const A = atk; if (!A) return;
  if (!A.broke && vt > 0.9) { // the boards give
    A.broke = true;
    for (const b of boards) { b.userData.vel = new THREE.Vector3((R() - 0.5) * 2.2, 1 + R() * 1.6, 2.2 + R() * 2.2); b.userData.spin = new THREE.Vector3((R() - 0.5) * 8, (R() - 0.5) * 6, (R() - 0.5) * 10); }
    splinters.m.visible = true;
    for (const s of splinters.p) { s.pos.set((R() - 0.5) * 1.2, 1.1 + R() * 0.9, -0.03); s.vel.set((R() - 0.5) * 3, R() * 2.5, 1.5 + R() * 4); s.rot.set(R() * 6, R() * 6, R() * 6); s.spin.set((R() - 0.5) * 20, (R() - 0.5) * 20, (R() - 0.5) * 20); }
    A.shake = 0.6;
    for (const zb of [A.lunger, A.second]) { zb.play('run_injured', { rate: 0.55, fade: 0.2 }); zb.speed = 0; zb.reachTo = 1; zb.reachTarget = camera.position.clone().add(new THREE.Vector3(0, -0.15, 0)); zb.lean = 0.22; zb.lookAt = camera.position; zb.headNod = -0.15; zb.handSpread = 0.55; zb.jaw = 0.9; }
  }
  if (A.broke) {
    for (const b of boards) { const u = b.userData; u.vel.y -= 9.8 * dt; b.position.addScaledVector(u.vel, dt); b.rotation.x += u.spin.x * dt; b.rotation.y += u.spin.y * dt; b.rotation.z += u.spin.z * dt; if (b.position.y < 0.05) { b.position.y = 0.05; u.vel.multiplyScalar(0.3); u.spin.multiplyScalar(0.3); } }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
    splinters.p.forEach((s, i) => { s.vel.y -= 9.8 * dt; s.pos.addScaledVector(s.vel, dt); if (s.pos.y < 0.02) { s.pos.y = 0.02; s.vel.multiplyScalar(0.2); } s.rot.x += s.spin.x * dt; s.rot.y += s.spin.y * dt; q.setFromEuler(s.rot); splinters.m.setMatrixAt(i, m4.compose(s.pos, q, one)); });
    splinters.m.instanceMatrix.needsUpdate = true;
    // the first comes through the window at you, the second behind it
    const target = camera.position;
    for (const [zb, stop, delay] of [[A.lunger, 0.95, 0], [A.second, 1.5, 0.5]]) {
      if (vt < 0.9 + delay) continue;
      const p = zb.root.position, dx = target.x - p.x, dz = target.z - p.z, d = Math.hypot(dx, dz);
      faceTo(zb, target.x, target.z);
      if (d > stop) { const sp = Math.min(3.2, (d - stop) * 4); p.x += dx / d * sp * dt; p.z += dz / d * sp * dt; }
      zb.reachTarget.copy(camera.position).add(new THREE.Vector3(Math.sin(vt * 9) * 0.15, -0.25 + Math.sin(vt * 7) * 0.1, 0));
    }
    if (vt > A.nextHit && A.hits < 5) { // each hit: a jolt, a flash, the red closing in
      A.hits++; A.nextHit = vt + 0.55 + R() * 0.25; A.shake = Math.min(1.2, A.shake + 0.7); A.red = Math.min(1, A.hits / 4.2);
      flash.style.transition = 'none'; flash.style.opacity = 0.75; requestAnimationFrame(() => { flash.style.transition = 'opacity .35s'; flash.style.opacity = 0; });
      A.lunger.lean = 0.22 + 0.18 * Math.sin(A.hits * 2.1);
    }
    if (A.hits >= 5 && !A.fallAt) A.fallAt = vt;
  }
  hurt.style.opacity = (A.red * (0.85 + 0.15 * Math.sin(vt * 6))).toFixed(3);
  // camera: shake, then you go down
  A.shake = Math.max(0, A.shake - dt * 1.4);
  const s = A.shake * 0.06;
  shakeOff.set((Math.sin(vt * 47) + Math.sin(vt * 31)) * s, (Math.sin(vt * 53) + Math.cos(vt * 29)) * s * 0.8, 0);
  camera.position.copy(camBase.pos).add(shakeOff);
  const look = camBase.look.clone();
  if (A.fallAt) {
    const f = Math.min(1, (vt - A.fallAt) / 1.3), e = f * f * (3 - 2 * f);
    camera.position.y -= e * 1.25; camera.position.x += e * 0.25; camera.position.z += e * 0.2;
    look.y += e * 3.2;
    black.style.opacity = Math.min(1, Math.max(0, (vt - A.fallAt - 0.6) / 1.4)).toFixed(3);
    if (vt - A.fallAt > 2.2 && !black.classList.contains('end')) black.classList.add('end');
    const e2 = Math.min(1, Math.max(0, (vt - A.fallAt - 2.2) / 1.2)); // "You survived", then Again
    black.querySelector('h2').style.opacity = e2.toFixed(3); $('#again').style.opacity = Math.min(1, Math.max(0, (vt - A.fallAt - 2.8) / 1.0)).toFixed(3);
  }
  camera.up.set(Math.sin(A.shake * 0.4 + (A.fallAt ? Math.min(1, (vt - A.fallAt) / 1.3) * 0.9 : 0)) * 0.6, 1, 0).normalize();
  camera.lookAt(look);
}
function resetBoards() {
  for (const b of boards) { b.position.copy(b.userData.home); b.rotation.copy(b.userData.rot); }
  splinters.m.visible = false;
}

/* ---------------- switching ---------------- */
const NOTES = {
  lineup: 'The six models side by side, lit by a torch. Who picks one for every view.',
  window: 'Inside the room, looking out through the boards. Faces and hands at 1 to 10 yd.',
  far: 'A pack of six walking in from 150 yd, seen from an upper window. Markers every 50 yd.',
  horde: `${HORDE_N} zombies from 40 to 220 yd, all walking.`,
  attack: 'The run ends: the boards give, they come through, red closes in with each hit.',
};
function show(k) {
  view = k; vt = 0; atk = null; clearZ(); resetBoards();
  hurt.style.opacity = 0; flash.style.opacity = 0; black.style.opacity = 0; black.classList.remove('end'); black.querySelector('h2').style.opacity = 0; $('#again').style.opacity = 0;
  document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === k));
  $('#zoom').hidden = k === 'attack';
  setCam(k);
  const inside = k === 'window' || k === 'attack';
  room.visible = k !== 'lineup'; bulb.visible = inside; bulbMesh.visible = inside;
  sun.castShadow = inside;
  fill.intensity = inside ? 0.5 : (k === 'lineup' ? 0.4 : 0.16); key.intensity = k === 'lineup' ? 9 : 0; hemi.intensity = inside || k === 'lineup' ? 0.4 : 0.3;
  sun.shadow.camera.left = sun.shadow.camera.bottom = -14; sun.shadow.camera.right = sun.shadow.camera.top = 14; sun.shadow.camera.updateProjectionMatrix();
  st.aimShadows(new THREE.Vector3(0, 0, -4));
  markers.visible = !inside;
  if (k === 'window') setupWindow(); else if (k === 'far') setupPack(); else if (k === 'horde') setupHorde(); else if (k === 'lineup') setupLineup(); else setupAttack();
  $('#note').textContent = NOTES[k] + (who >= 0 ? ` (${AVATARS[who].label})` : '') + (k === 'far' ? ` A zombie at 150 yd stands ${pxAt(150).toFixed(0)} px tall on this screen.` : '');
}
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => show(b.dataset.view)));
$('#who').addEventListener('click', () => { who = who + 1 >= AVATARS.length ? -1 : who + 1; $('#who').textContent = who < 0 ? 'Mixed' : AVATARS[who].label; show(view); });
$('#zoom').addEventListener('click', () => { zoomed = !zoomed; $('#zoom').classList.toggle('on', zoomed); setCam(view); if (view === 'far') $('#note').textContent = NOTES.far + ` A zombie at 150 yd stands ${pxAt(150).toFixed(0)} px tall on this screen.`; });
$('#again').addEventListener('click', () => show('attack'));

/* ---------------- loop ---------------- */
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

let t = 0, fpsN = 0, fpsT = 0, fps = 0, cpuMs = 0;
function step(dt) {
  t += dt; vt += dt;
  skyU.uT.value = t; fogU.uT.value = t;
  // the bulb buzzes and drops out now and then; the neon stutters
  const fl = Math.sin(t * 37) * 0.5 + Math.sin(t * 13.3) * 0.5, out = Math.sin(t * 0.7) > 0.93 && Math.sin(t * 23) > -0.2;
  bulb.intensity = out ? 0.1 : 1.5 + fl * 0.18; bulbMesh.material.color.setScalar(out ? 0.2 : 1).multiply(new THREE.Color(0xffd9a0));
  const nOut = Math.sin(t * 1.3 + 1) > 0.9 && Math.sin(t * 31) > 0;
  neonLight.intensity = nOut ? 0.2 : 5 + Math.sin(t * 50) * 0.4; neonMat.opacity = nOut ? 0.15 : 1;
  if (view === 'window' || (view === 'attack' && atk && !atk.broke)) { const hb = boards[3]; hb.rotation.z = hb.userData.rot.z + Math.sin(t * 5.3) * 0.06 + Math.sin(t * 2.1) * 0.05; hb.position.z = hb.userData.home.z - Math.max(0, Math.sin(t * 2.6)) * 0.05; }
  if (view === 'window') updateWindow(dt); else if (view === 'far') updatePack(); else if (view === 'horde') updateHorde(); else if (view === 'attack') { updateWindow(0); updateAttack(dt); }
  const c0 = performance.now();
  let near = 0;
  for (const zb of zs) { zb.update(dt, t); if (zb.setLOD(camera)) near++; }
  cpuMs = cpuMs * 0.9 + (performance.now() - c0) * 0.1;
  step.near = near;
}
function render() { renderer.render(scene, camera); }
function hud(dt) {
  fpsN++; fpsT += dt;
  if (fpsT >= 0.5) {
    fps = fpsN / fpsT; fpsN = 0; fpsT = 0;
    const i = renderer.info.render;
    $('#fps').innerHTML = `<b>${fps.toFixed(0)}</b> fps\n${zs.length} zombies · ${step.near || 0} near\n${i.calls} draws · ${(i.triangles / 1000).toFixed(0)}k tris\nanim ${cpuMs.toFixed(1)} ms`;
  }
}
let last = performance.now();
function loop() {
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
  step(dt); render(); hud(dt);
  requestAnimationFrame(loop);
}

/* ---------------- boot ---------------- */
window.__zl = {
  show, who(i) { who = i; show(view); },
  cam(pos, look, fov) { CAM.debug = { pos, look, fov }; setCam('debug'); }, zoom(on) { if (zoomed !== on) $('#zoom').click(); },
  stats: () => ({ view, fps, cpuMs, zombies: zs.length, near: step.near, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, bytes: T?.bytes, tris0: T?.templates.map(x => [x.id, x.nearTris, x.farTris]) }),
  get zs() { return zs; }, camera, scene,
};
const TOTAL_MB = 4.2;
loadZombies(b => { $('#load').textContent = `Loading zombies… ${(b / 1048576).toFixed(1)} of about ${TOTAL_MB} MB`; }).then(res => {
  T = res; $('#load').remove();
  show('window');
  if (LOWQ) {
    window.__advance = (s, n = 1) => { const k = Math.max(1, Math.round(s * 30)); for (let i = 0; i < k; i++) { step(s / k); if (i % n === n - 1) render(); } render(); hud(s); };
    window.__ready = true;
  } else { requestAnimationFrame(loop); window.__ready = true; }
}).catch(e => { $('#load').textContent = 'Could not load the zombies: ' + e.message; console.error(e); });
