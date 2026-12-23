// Photo Finish: what its three places share since 22 December 2026 (Rhys on the look test: all three, eye level where it
// is). You never move, so each place is modelled and lit once offline (tools/derby/bake/, README there) and shown as a
// picture with its depth (src/world/plate.js); what the race changes is a picture of its own (src/world/plate-layers.js)
// or is drawn live here: lamps, spray, confetti, light running along the bulbs. Global THREE, no lights but the ball's own.
//
//   const P = await createPlatePlace(container, { place: 'derby', stance, plate: { uniforms, glsl }, light: [sky, ground, sun, [x, y, z]] })
//   P.L.mesh(name, opts)      one of the place's parts
//   P.lamps(list)             [[x, y, z, metres, hex]...] → { on(i, bool), move(i, x, y, z) }: lit, they glow; unlit, nothing (the picture has the dead bulb)
//   P.spray({ p, n, hex, speed, up, dir, grav, life, size, r, paper })    drops, sparks or torn paper
//   P.win(secs)               the bulbs race; P.world(extra) what the page and the shot view need

import { createPlate } from '../../world/plate.js';
import { loadLayers, layerTime } from '../../world/plate-layers.js';
import { screenFit } from '../../prefs.js';

// where the pictures were taken from (bake/pf.py `eye`): the stance (derby-logic.js `stance`), 2.5 times as wide as tall,
// and the projector's eye over the ball (src/stance.js screenView). Change them together.
export function eyesFor({ back, up, ballAt, fov }) {
  const T = Math.tan(fov * Math.PI / 360);
  return {
    wide: { at: [0, up, back], pitch: Math.atan2(up, back) - Math.atan((2 * ballAt - 1) * T), span: [-2.5 * T, 2.5 * T, -T, T] },
    screen: { at: [0, up, 0], pitch: 0, span: [-0.585 * 2560 / 1498, 0.585 * 2560 / 1498, -0.7, 0.47] },
  };
}
export const DIR = 'assets/plates/derby/';
export const tex = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; };
export const loadPic = name => new Promise((ok, no) => new THREE.TextureLoader().load(DIR + name, t => { t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; ok(t); }, undefined, no));
export const rgb = hex => [(hex >> 16 & 255) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255];

export async function createPlatePlace(container, D) {
  const coarse = matchMedia('(pointer: coarse)').matches || !!window.__lowq, eye = screenFit() ? 'screen' : 'wide', eyes = eyesFor(D.stance);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 2 : 1.75)); renderer.outputEncoding = THREE.sRGBEncoding;
  container.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.1, 20000), [sky, ground, sun, at] = D.light;
  scene.add(new THREE.HemisphereLight(sky[0], ground, sky[1])); const key = new THREE.DirectionalLight(sun[0], sun[1]); key.position.set(...at); scene.add(key);
  const uWin = { value: 0 }, u = { uWin: { value: 0, glsl: 'uniform float uWin;' }, ...((D.plate || {}).uniforms || {}) };
  // kind 8: the bulbs. A light runs along them, faster when somebody has won
  const plate = createPlate('pf_' + D.place, { eye, eyes, uniforms: u, glsl: `if (kind == 8.0) { float w = sin((P.x + P.y * 0.7 + P.z * 0.6) * 0.42 - uTime * mix(2.2, 11.0, uWin)); col *= mix(0.88 + 0.16 * w, 0.62 + 0.62 * w * w, uWin); } ${(D.plate || {}).glsl || ''}` });
  scene.add(plate.mesh);
  const [L] = await Promise.all([loadLayers(DIR, D.place, { eyes, eye }), plate.ready]);

  /* ---- lamps: one points draw a list ---- */
  const uH = { value: 800 };
  function lamps(list) {
    const n = list.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 4), sz = new Float32Array(n), g = new THREE.BufferGeometry();
    list.forEach((q, i) => { pos.set(q.slice(0, 3), i * 3); col.set([...rgb(q[4]), 0], i * 4); sz[i] = q[3]; });
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aC', new THREE.BufferAttribute(col, 4)); g.setAttribute('aS', new THREE.BufferAttribute(sz, 1));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: { uH, uT: layerTime },
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec4 aC; attribute float aS; uniform float uH, uT; varying vec4 vC; varying float vK; void main(){ vC = aC; vC.a *= 0.92 + 0.08 * sin(uT * 3.1 + position.x * 1.7 + position.y * 2.3); vec4 m = viewMatrix * modelMatrix * vec4(position, 1.0); m.xyz *= 0.985; gl_Position = projectionMatrix * m; float px = aS * projectionMatrix[1][1] * uH * 0.5 / -m.z; vK = max(px, 2.2); gl_PointSize = aC.a > 0.0 ? vK * 5.0 : 0.0; }',
      // a white-hot middle the size of the bulb, its colour round it, and a halo that only adds light
      fragmentShader: 'varying vec4 vC; varying float vK; void main(){ float r = length(gl_PointCoord - 0.5) * 5.0, c = 1.0 - smoothstep(0.42, 0.42 + 1.2 / vK, r), h = pow(max(0.0, 1.0 - r / 2.5), 2.6) * 0.55; vec3 hot = mix(vC.rgb, vec3(1.0, 0.98, 0.94), 0.72 * (1.0 - smoothstep(0.0, 0.5, r))); gl_FragColor = vec4(hot * c + vC.rgb * h * (1.0 - c), c) * vC.a; }' }));
    m.frustumCulled = false; m.renderOrder = 1; scene.add(m); const A = g.attributes;
    return { mesh: m, on(i, v) { const a = v ? 1 : 0; if (col[i * 4 + 3] !== a) { col[i * 4 + 3] = a; A.aC.needsUpdate = true; } }, move(i, x, y, z) { pos.set([x, y, z], i * 3); A.position.needsUpdate = true; }, tint(i, hex) { col.set(rgb(hex), i * 4); A.aC.needsUpdate = true; } };
  }

  /* ---- spray: water, sparks, torn rubber and paper, all one draw ---- */
  const N = 420, sp = new Float32Array(N * 3), sc = new Float32Array(N * 4), ss = new Float32Array(N * 2), live = new Array(N).fill(null), sg = new THREE.BufferGeometry(); let next = 0;
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('aC', new THREE.BufferAttribute(sc, 4)); sg.setAttribute('aS', new THREE.BufferAttribute(ss, 2));
  const sm = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: { uH, uT: layerTime },
    vertexShader: 'attribute vec4 aC; attribute vec2 aS; uniform float uH, uT; varying vec4 vC; varying vec2 vF; void main(){ vC = aC; float t = uT * (4.0 + 5.0 * fract(aS.y)) + aS.y * 40.0; vF = vec2(aS.y > 0.0 ? cos(t) : 2.0, t * 0.31); vec4 m = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = aC.a > 0.0 ? max(1.5, aS.x * projectionMatrix[1][1] * uH * 0.5 / -m.z) : 0.0; }',
    fragmentShader: 'varying vec4 vC; varying vec2 vF; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float a = vC.a; vec3 c = vC.rgb; if (vF.x > 1.5) { a *= smoothstep(1.0, 0.45, length(q)); } else { float s = sin(vF.y), k = cos(vF.y); q = mat2(k, -s, s, k) * q; if (abs(q.x) > 0.9 * max(0.12, abs(vF.x)) || abs(q.y) > 0.6) discard; c *= 0.72 + 0.4 * abs(vF.x); } gl_FragColor = vec4(min(c, 1.0), a); }' }));
  sm.frustumCulled = false; sm.renderOrder = 6; sm.visible = false; scene.add(sm);
  function spray({ p, n = 40, hex = [0xffffff], speed = 12, up = 8, dir = [0, 0, 0], grav = 14, life = 1.2, size = 0.8, r = 0, paper = false, drag = 0 }) {
    for (let j = 0; j < n; j++) {
      const i = next++ % N, a = Math.random() * 6.283, e = Math.sqrt(Math.random()), b = Math.random() * 6.283, o = r * Math.sqrt(Math.random());
      live[i] = { v: [Math.cos(a) * e * speed + dir[0], up * (0.35 + 0.8 * Math.random()) + dir[1], Math.sin(a) * e * speed + dir[2]], t: 0, life: life * (0.65 + 0.6 * Math.random()), g: grav, drag };
      sp.set([p[0] + Math.cos(b) * o, p[1] + (Math.random() - 0.5) * r * 0.6, p[2] + Math.sin(b) * o * 0.4], i * 3); sc.set([...rgb(hex[j % hex.length]), 1], i * 4); ss.set([size * (0.6 + 0.8 * Math.random()), paper ? 0.05 + Math.random() * 0.9 : 0], i * 2);
    }
    sg.attributes.aS.needsUpdate = true;
  }
  let won = 0;
  function tick(clock, dt) {
    layerTime.value = clock % 3600; uH.value = renderer.domElement.height; plate.tick(clock);
    won = Math.max(0, won - dt); uWin.value += ((won > 0 ? 1 : 0) - uWin.value) * Math.min(1, dt * 5); u.uWin.value = uWin.value;
    let any = false;
    for (let i = 0; i < N; i++) { const q = live[i]; if (!q) continue; any = true; q.t += dt; q.v[1] -= q.g * dt; if (q.drag) { const k = Math.exp(-q.drag * dt); q.v[0] *= k; q.v[2] *= k; q.v[1] = Math.max(q.v[1], -q.g / q.drag * 0.5); } for (let c = 0; c < 3; c++) sp[i * 3 + c] += q.v[c] * dt; sc[i * 4 + 3] = Math.max(0, Math.min(1, (1 - q.t / q.life) * 3)); if (q.t > q.life) { live[i] = null; sc[i * 4 + 3] = 0; } }
    sm.visible = any; if (any) { sg.attributes.position.needsUpdate = true; sg.attributes.aC.needsUpdate = true; }
  }
  // the review tools' wide view is the tee's: the place is only whole from there
  const wide = {}; for (const k of ['pos', 'look']) Object.defineProperty(wide, k, { enumerable: true, get: () => { const p = camera.position, d = camera.getWorldDirection(new THREE.Vector3()); return k === 'pos' ? p.toArray() : p.clone().addScaledVector(d, 100).toArray(); } });
  return {
    renderer, scene, camera, L, plate, eye, coarse, lamps, spray, tick, win(secs = 6) { won = secs; },
    world: extra => ({ renderer, scene, camera, sunDir: key.position.clone().normalize(), surfaceAt: () => 'fairway', aimShadows() {}, wide, ...extra }),
  };
}
