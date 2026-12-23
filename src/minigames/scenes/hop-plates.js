// Island Hopper: what its two rendered scenes share, the Lotus Pond and the Glowwood (23 December 2026, Rhys: "can we
// think of a second scene for it?"; he saw drafts of three and took both of these, with today's Sky Islands kept as it
// is, scenes/sky-islands.js). The rules slide the world so you always stand in the same spot, so all that never comes
// near is a picture with depth, one an eye (tools/minigames/island-hopper/bake/, README there; src/world/plate.js), and
// all you hop between is live: a leaf or a cap built to the very ground the rules have (island-logic.js), a few
// flowers or mushrooms round it, all in the picture's own light, haze and film (AIR here and air.py there: the same
// numbers). While you glide the air thickens, so the picture standing still isn't seen.
//
//   const H = await createHopPlates(container, { place, air, floor, mirror, plateGlsl })
//   H.material(frag, opts)   a shader with the place's air and film: write `vec3 c` (linear light), end with out_(c)
//   H.finish({ island(I, own) -> Object3D, dress(rnd, kind) -> { obj, R, tall } , tick, splash })
//
// Global THREE.

import { createDuelStage } from './duel-stage.js';
import { createPlate } from '../../world/plate.js';
import { screenFit } from '../../prefs.js';
import { edgeR, islandTop, padRadius, groundAt as islandsGround } from '../island-logic.js';

// where the pictures were taken from (bake/ih.py `eye`): the page's stance, back 6, up 4.2, ballAt 0.86, 50 degrees
const T25 = Math.tan(25 * Math.PI / 180), EY = 4.25135;
export const HOP_EYES = {
  wide: { at: [0, EY, 6], pitch: 16.43 * Math.PI / 180, span: [-2.5 * T25, 2.5 * T25, -T25, T25] },
  screen: { at: [0, EY, 0], pitch: 0, span: [-0.585 * 2560 / 1498, 0.585 * 2560 / 1498, -0.7, 0.47] },
};
const REFL = 1, f3 = a => `vec3(${a.map(v => v.toFixed(4)).join(', ')})`;
export const rnd = seed => { let s = (seed * 1e6 | 0) + 12345; return () => { s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x6d2b79f5 | 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; }; };
const BAND = { short: 0x3dffa0, mid: 0x2fd4ff, long: 0xffc23d };

export const NOISE = `
  float ph3(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(ph3(i), ph3(i + vec3(1,0,0)), f.x), mix(ph3(i + vec3(0,1,0)), ph3(i + vec3(1,1,0)), f.x), f.y), mix(mix(ph3(i + vec3(0,0,1)), ph3(i + vec3(1,0,1)), f.x), mix(ph3(i + vec3(0,1,1)), ph3(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fb3(vec3 p){ return n3(p) * 0.55 + n3(p * 2.1 + 3.7) * 0.29 + n3(p * 4.3 + 9.1) * 0.16; }`;

export async function createHopPlates(container, o) {
  const st = createDuelStage(container, { far: 20000 }), { scene, camera, renderer } = st; renderer.shadowMap.enabled = false; camera.near = 0.1;
  const A = o.air, sun = new THREE.Vector3(A.sun[0], A.sun[1], -A.sun[2]).normalize(); st.sunDir.set(sun.x * 0.6, 1, sun.z * 0.6).normalize();
  scene.add(new THREE.HemisphereLight(...o.ballLight.slice(0, 3))); const key = new THREE.DirectionalLight(o.ballLight[3], o.ballLight[4]); key.position.copy(sun).multiplyScalar(100); scene.add(key);
  const loader = new THREE.TextureLoader(), waits = [];
  const load = name => { let done; waits.push(new Promise(ok => { done = ok; })); const t = loader.load(`assets/plates/${name}`, done, undefined, done); t.anisotropy = 8; return t; };

  const shared = { uTime: { value: 0 }, uMist: { value: 0 }, uClip: { value: 0 } };
  const AIR = `uniform float uTime, uMist, uClip; const vec3 SUN = ${f3(sun.toArray())}, HZ = ${f3(A.hz)}, UP = ${f3(A.up)}, SG = ${f3(A.sg)};
    vec3 glare(vec3 d){ float m = max(dot(d, SUN), 0.0); return SG * (0.55 * pow(m, 8.0) + 0.45 * pow(m, 60.0)); }
    vec3 skyOf(vec3 d){ return mix(HZ, UP, pow(clamp(d.y, 0.0, 1.0), 0.55)) + glare(d); }
    float thick(float y, float z){ return max(z - ${A.d0.toFixed(1)}, 0.0) / ${A.L.toFixed(1)} * (1.0 + ${(A.low * 2).toFixed(2)} * exp(-max(y - (${A.h0.toFixed(1)}), 0.0) / ${A.hh.toFixed(1)})) + uMist * max(z - 9.0, 0.0) / 70.0; }
    vec3 film(vec3 x){ x = max(x * ${(A.ex * (A.gain || 1)).toFixed(3)}, 0.0); vec3 y = clamp((x * (2.0 * x + 0.03)) / (x * (1.9 * x + 0.59) + 0.12), 0.0, 1.0); y = mix(1.055 * pow(y, vec3(1.0 / 2.4)) - 0.055, 12.92 * y, step(y, vec3(0.0031))); float g = dot(y, vec3(0.3333)); return clamp(g + (y - g) * 1.1, 0.0, 1.0); }`;
  const VS = 'varying vec3 vN, vW; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }';
  const VSI = 'attribute vec4 aX; varying vec4 vX; varying vec3 vN, vW; varying vec2 vUv; void main(){ vUv = uv; vX = aX; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }';
  const FLOOR = o.floor.toFixed(2);
  function material(frag, m = {}) {
    const { uniforms = {}, head = '', vertexShader, inst, own, ...rest } = m;
    const mat = new THREE.ShaderMaterial({ toneMapped: false, fog: false, ...rest, uniforms: { ...shared, ...uniforms }, vertexShader: vertexShader || (inst ? VSI : VS), fragmentShader: `varying vec3 vN, vW; varying vec2 vUv; ${inst ? 'varying vec4 vX;' : ''} ${AIR} ${NOISE} ${head}
      void out_(vec3 c, float a){ float z = 1.0 / gl_FragCoord.w; vec3 d = normalize(vW - cameraPosition); float f = 1.0 - exp(-thick(vW.y, z)); gl_FragColor = vec4(film(mix(c, HZ + 0.8 * glare(d), f)), a); }
      void main(){ if (uClip > 0.5 && vW.y < ${FLOOR}) discard; vec3 d = normalize(vW - cameraPosition), N = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0); ${frag} }` });
    mat.userData.own = !!own; return mat; // own: one island's, thrown away with it
  }

  /* ---------- the pond's mirror: only the live things (the picture has its own reflections in it) ---------- */
  const lowq = st.coarse || !!window.__lowq, mir = o.mirror ? new THREE.WebGLRenderTarget(2, 2, { encoding: THREE.LinearEncoding }) : null, mcam = camera.clone(), mVP = new THREE.Matrix4(), base = renderer.render.bind(renderer); mcam.layers.set(REFL);
  if (mir) renderer.render = (s, c) => {
    if (s === scene && c === camera && renderer.getRenderTarget() === null) {
      const w = Math.max(2, renderer.domElement.width / (lowq ? 3 : 2) | 0), h = Math.max(2, renderer.domElement.height / (lowq ? 3 : 2) | 0); if (mir.width !== w || mir.height !== h) mir.setSize(w, h);
      camera.updateMatrixWorld(); const d = camera.getWorldDirection(new THREE.Vector3()), p = camera.position;
      mcam.position.set(p.x, 2 * o.floor - p.y, p.z); mcam.up.set(0, 1, 0); mcam.lookAt(p.x + d.x, 2 * o.floor - p.y - d.y, p.z + d.z); mcam.updateMatrixWorld();
      mcam.near = camera.near; mcam.far = camera.far; mcam.projectionMatrix.copy(camera.projectionMatrix); // the projector's lens is cut off level: turn it over with the view
      mcam.projectionMatrix.elements[9] *= -1; mcam.projectionMatrixInverse.copy(mcam.projectionMatrix).invert(); mVP.multiplyMatrices(mcam.projectionMatrix, mcam.matrixWorldInverse);
      shared.uClip.value = 1; renderer.setRenderTarget(mir); renderer.setClearColor(0, 0); renderer.clear(); base(scene, mcam); renderer.setRenderTarget(null); shared.uClip.value = 0;
    }
    base(s, c);
  };

  const rings = [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, -99, 0)); let ringAt = 0;
  const plate = createPlate('ih_' + o.place, { eyes: HOP_EYES,
    uniforms: { uMist: { ...shared.uMist, glsl: '' }, uClip: { value: 0 }, uAirDummy: { value: 0, glsl: AIR.replace('uniform float uTime, uMist, uClip;', 'uniform float uMist, uClip;') }, uMir: { value: mir ? mir.texture : null, glsl: 'uniform sampler2D uMir;' }, uVP: { value: mVP, glsl: 'uniform mat4 uVP;' }, uRing: { value: rings, glsl: 'uniform vec4 uRing[4];' } },
    glsl: `${mir ? `if (kind == 8.0) {
        vec2 sw = vec2(pn(P.xz * 0.33 + vec2(uTime * 0.21, uTime * 0.13)) - 0.5, pn(P.zx * 0.41 - vec2(uTime * 0.17, uTime * 0.11)) - 0.5); float ripple = 0.0;
        for (int i = 0; i < 4; i++) { float age = uTime - uRing[i].z, r = length(P.xz - uRing[i].xy); if (age > 0.0 && age < 7.0) { float w = r - 3.0 - age * 9.0; ripple += sin(w * 1.3) * exp(-w * w * 0.02) * uRing[i].w * (1.0 - age / 7.0); } }
        vec4 h = uVP * vec4(P.x + sw.x * 3.2 + ripple * 1.8, ${FLOOR}, P.z + sw.y * 5.0 + ripple * 1.8, 1.0); vec2 mq = h.xy / h.w * 0.5 + 0.5; vec4 r = texture2D(uMir, mq);
        float fr = 0.25 + 0.75 * pow(1.0 - clamp(-d.y, 0.0, 1.0), 2.0); col = mix(col, pow(r.rgb, vec3(2.2)) * 0.8, r.a * fr * 0.85); col *= 1.0 + ripple * 0.9; col += max(ripple, 0.0) * 0.05;
      }` : ''}
      ${o.plateGlsl || ''}
      if (uMist > 0.0) col = mix(col, pow(film(HZ + 0.8 * glare(d)), vec3(2.2)), 1.0 - exp(-uMist * max(z - 9.0, 0.0) / 70.0));` });
  // the plate keeps its own clock uniform; the mist is the same object the live things read
  plate.mesh.material.uniforms.uMist = shared.uMist; scene.add(plate.mesh);

  /* ---------- the ground you play: exactly the rules' island, skin only (island-logic.js islandTop, edgeR) ---------- */
  // na round, nr out; shape(f, th) adds to the height for looks (small, none where a ball sits). uv is the flat disc.
  function skin(I, na, nr, shape = () => 0) {
    const pos = new Float32Array((na + 1) * (nr + 1) * 3), uv = new Float32Array((na + 1) * (nr + 1) * 2), idx = []; let v = 0;
    for (let i = 0; i <= nr; i++) { const f = Math.pow(i / nr, 0.8); for (let j = 0; j <= na; j++) { const th = j / na * Math.PI * 2, r = edgeR(I, th) * f, c = Math.cos(th), s = Math.sin(th), x = I.x + c * r, z = I.z + s * r; pos.set([x, islandTop(I, x, z, f) + shape(f, th), z], v * 3); uv.set([c * f, s * f], v * 2); v++; } }
    for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, b = a + na + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const n = g.attributes.normal; for (let i = 0; i <= nr; i++) { const a = i * (na + 1), b = a + na; const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } // no seam
    return g;
  }
  // a tube along pts [[x, y, z], ...], radius r(u)
  function tube(pts, r, seg = 12) {
    const n = pts.length, pos = [], nor = [], uv = [], idx = [];
    for (let i = 0; i < n; i++) for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, q = r(i / (n - 1), a); pos.push(pts[i][0] + Math.cos(a) * q, pts[i][1], pts[i][2] + Math.sin(a) * q); nor.push(Math.cos(a), 0, Math.sin(a)); uv.push(j / seg, i / (n - 1)); }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  }

  /* ---------- the perfect spot, and what a hop is worth ---------- */
  const lit = (hex, op = 1) => new THREE.MeshBasicMaterial({ color: hex, transparent: op < 1, opacity: op, depthWrite: op >= 1, toneMapped: false, fog: false, side: THREE.DoubleSide });
  const inPad = (color) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(color) } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vU; uniform float uT; uniform vec3 uC; void main(){ float r = length(vU); gl_FragColor = vec4(uC * (0.10 + 0.22 * smoothstep(0.55, 1.0, r) + 0.05 * sin(uT * 2.4 - r * 8.0)), 1.0); }' });
  function pad(I) {
    const hex = BAND[I.band] || 0x2fd4ff, R = padRadius(I), n = 72, g = new THREE.Group(), pos = [], idx = [], h = (x, z) => islandTop(I, x, z);
    for (const [q, u] of [[1, 0.02], [1, 0.26], [1.07, 0.26], [1.07, 0.02]]) for (let j = 0; j <= n; j++) { const a = j / n * Math.PI * 2, x = I.x + Math.cos(a) * R * q, z = I.z + Math.sin(a) * R * q; pos.push(x, h(x, z) + u, z); }
    for (let k = 0; k < 3; k++) for (let j = 0; j < n; j++) { const a = k * (n + 1) + j, b = a + n + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setIndex(idx); g.add(new THREE.Mesh(rg, lit(new THREE.Color(hex).lerp(new THREE.Color(0xffffff), 0.35))));
    const p2 = [], u2 = [], i2 = []; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 48; j++) { const a = j / 48 * Math.PI * 2, q = R * i / 6, x = I.x + Math.cos(a) * q, z = I.z + Math.sin(a) * q; p2.push(x, h(x, z) + 0.10, z); u2.push(Math.cos(a) * i / 6, Math.sin(a) * i / 6); if (i < 6 && j < 48) { const c = i * 49 + j; i2.push(c, c + 1, c + 49, c + 1, c + 50, c + 49); } }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(u2, 2)); fg.setIndex(i2); const fill = new THREE.Mesh(fg, inPad(hex)); fill.renderOrder = 3; g.add(fill); g.userData.fill = fill;
    const y = h(I.x, I.z), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 7, 8).translate(I.x, y + 3.5, I.z), lit(o.pole || 0xe9e6da)); g.add(pole);
    const pen = new THREE.PlaneGeometry(2.6, 1.7, 10, 1).translate(1.3, 0, 0), pp = pen.attributes.position; for (let i = 0; i < pp.count; i++) pp.setY(i, pp.getY(i) * (1 - pp.getX(i) / 2.6)); const fl = new THREE.Mesh(pen, lit(hex)); fl.position.set(I.x, y + 6.1, I.z); g.add(fl); g.userData.flag = fl;
    return g;
  }
  function label(text, sub, hex) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const g = cv.getContext('2d'), c = '#' + new THREE.Color(hex).convertLinearToSRGB().getHexString();
    g.fillStyle = 'rgba(10,18,22,0.72)'; g.beginPath(); if (g.roundRect) g.roundRect(8, 14, 240, 100, 18); else g.rect(8, 14, 240, 100); g.fill(); g.textAlign = 'center';
    g.fillStyle = c; g.font = '800 52px "Saira Semi Condensed", "Arial Narrow", sans-serif'; g.fillText(text, 128, 66); g.fillStyle = '#f2efe6'; g.font = '600 26px "Saira Semi Condensed", "Arial Narrow", sans-serif'; g.fillText(sub, 128, 100);
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, depthTest: false, transparent: true, toneMapped: false, fog: false })); s.renderOrder = 8; return s;
  }

  /* ---------- up, down and along: the same calls as scenes/sky-islands.js ---------- */
  const chain = new THREE.Group(); scene.add(chain); const origin = new THREE.Vector3(), islands = []; let D = null;
  const keep = new Set(), free = g => g.traverse(m => { if (m.isInstancedMesh) { m.dispose(); if (!keep.has(m.geometry)) m.geometry.dispose(); return; } if (m.geometry && !keep.has(m.geometry)) m.geometry.dispose(); if (m.isSprite) { m.material.map.dispose(); m.material.dispose(); } else if (m.material && m.material.userData.own) m.material.dispose(); });
  // the page takes the pad and the label off the one you landed on, so they are remembered here
  const bin = q => { for (const m of [q.group, ...q.extra]) free(m); };
  const mirrorIt = g => { g.traverse(c => c.layers.enable(REFL)); return g; };
  function ripple(x, z, k = 1) { rings[ringAt = (ringAt + 1) % 4].set(x, z, shared.uTime.value, k); }
  function addIsland(I, { pad: withPad = true, labelText = null, rise = 0 } = {}) {
    const g = new THREE.Group(), own = !withPad; g.add(mirrorIt(D.island(I, own)));
    const obj = { I, group: g, rise, riseT: rise ? 0 : 1, pad: null, beacon: null, label: null, removing: 0, dress: [], extra: [], wait: rise ? Math.random() * 0.25 : 0, wet: !rise };
    if (withPad) { obj.pad = pad(I); mirrorIt(obj.pad); g.add(obj.pad); if (labelText) { obj.label = label(labelText[0], labelText[1], BAND[I.band]); obj.label.position.set(I.x, I.y + 14, I.z); g.add(obj.label); obj.extra.push(obj.label); } obj.extra.push(obj.pad); }
    chain.add(g); islands.push(obj); if (rise) g.position.y = -rise; return obj;
  }
  function removeIsland(obj, animate = true) { if (!animate) { chain.remove(obj.group); bin(obj); islands.splice(islands.indexOf(obj), 1); return; } obj.removing = 0.0001; }
  // what grows round the next three: never on the line to any of them, nor over one another
  function dress(from, objs) {
    const ang = (x, z) => Math.atan2(x - from.x, from.z - z), T = objs.map(q => { const I = q.I, d = Math.hypot(I.x - from.x, I.z - from.z); return { a: ang(I.x, I.z), w: Math.asin(Math.min(1, I.r * 1.05 / d)), d, I }; }), put = [];
    for (const [k, q] of objs.entries()) {
      const R = rnd(q.I.seed + k * 3.1 + from.x * 0.013); let n = 0; q.dress = [];
      for (let t = 0; t < 60 && n < D.count; t++) {
        const a = R() * Math.PI * 2, far = q.I.r * (1.15 + R() * 1.1), x = q.I.x + Math.cos(a) * far, z = q.I.z + Math.sin(a) * far, d = Math.hypot(x - from.x, z - from.z), b = ang(x, z), spec = D.pick(R), w = Math.asin(Math.min(1, spec.R * 1.15 / d));
        if (d < 44 || Math.abs(b) > 0.75) continue;
        if (T.some(o2 => (d < o2.d + o2.I.r && Math.abs(b - o2.a) < o2.w * (o2.d > d ? 1 : 0.6) + w) || Math.hypot(x - o2.I.x, z - o2.I.z) < o2.I.r * 1.08 + spec.R)) continue;
        if (put.some(p => Math.hypot(p.x - x, p.z - z) < p.R + spec.R + 2)) continue;
        const y = from.y + spec.y + (d > 130 ? 4 : 0), m = mirrorIt(D.dress(spec, x, y, z, R)); q.group.add(m); q.dress.push({ m, away: 0, seed: R() * 6 }); put.push({ x, z, R: spec.R }); n++;
      }
    }
  }
  function setOrigin(p) { origin.copy(p); chain.position.set(-p.x, -p.y, -p.z); }
  const V = new THREE.Vector3(), defs = () => islands.filter(q => !q.removing && q.riseT >= 1).map(q => q.I);
  const groundAt = (x, z) => { const v = islandsGround(defs(), x + origin.x, z + origin.z); return v === null ? null : v - origin.y; };
  function animate(clock, dt) {
    plate.tick(clock); shared.uTime.value = clock % 3600;
    for (let i = islands.length - 1; i >= 0; i--) {
      const q = islands[i], I = q.I;
      if (q.wait > 0) q.wait -= dt;
      else if (q.riseT < 1) { q.riseT = Math.min(1, q.riseT + dt / 1.2); const u = 1 - q.riseT, e = 1 - u * u * u * (1 + 0.0 * u); q.group.position.y = -q.rise * (1 - e) + Math.sin(q.riseT * Math.PI) * 0.6; if (!q.wet && q.group.position.y + I.y - origin.y > o.floor) { q.wet = true; ripple(I.x - origin.x, I.z - origin.z, 1); if (D.surface) D.surface(I.x - origin.x, I.z - origin.z, I); } }
      if (q.removing) {
        q.removing += dt / 1.0; const u = Math.min(1, q.removing), was = q.group.position.y; q.group.position.y = -u * u * 62;
        if (was + I.y - origin.y > o.floor && q.group.position.y + I.y - origin.y <= o.floor) ripple(I.x - origin.x, I.z - origin.z, 0.8);
        if (u >= 1) { chain.remove(q.group); bin(q); islands.splice(i, 1); continue; }
      }
      for (const w of q.dress) { if (w.away > 0) { w.away = Math.min(1, w.away + dt / 0.9); w.m.position.y = -w.away * w.away * 80; if (w.away >= 1) w.m.visible = false; } }
      if (q.pad) { const u = q.pad.userData; u.fill.material.uniforms.uT.value = clock; u.flag.rotation.y = Math.sin(clock * 1.3 + I.seed) * 0.35; }
      if (q.label) { const d = q.label.position.clone().add(chain.position).distanceTo(camera.position), s = Math.max(10, d * 0.13); q.label.scale.set(s, s * 0.5, 1); q.label.position.y = islandTop(I, I.x, I.z, 0) + 8.5 + s * 0.3 + Math.sin(clock * 2 + I.seed) * 0.3; const v = V.copy(q.label.position).add(chain.position).project(camera), half = 0.25 * s / (d * Math.tan(camera.fov * Math.PI / 360)), over = v.y - (1 - 2 * (Math.abs(v.x) < 0.24 ? 46 : 8) / Math.max(1, innerHeight) - half); if (over > 0 && v.z < 1) q.label.position.y -= over * d * Math.tan(camera.fov * Math.PI / 360); } // never off the top
    }
    if (D.tick) D.tick(clock, dt); st.tick(dt);
  }
  await plate.ready;
  return {
    st, scene, camera, renderer, load, material, skin, tube, shared, keep, chain, origin, ripple, lowq, sun, lit, mirrorIt,
    async finish(d) {
      D = { count: 2, ...d }; await Promise.all(waits);
      return { ...st, chain, islands, origin, addIsland, removeIsland, setOrigin, groundAt, safeGround: (x, z) => { const v = groundAt(x, z); return v === null ? -999 : v; }, defs, aimShadows() {}, dress, floorY: o.floor, st, place: o.place,
        // the glide to the next one: k 0 to 1; what grew round it goes down first, out of your way
        glide(k, obj) { shared.uMist.value = Math.sin(Math.PI * Math.min(1, Math.max(0, k))) * 1.5; if (obj) for (const w of obj.dress) if (!w.away) w.away = 0.0001; },
        splash(x, z) { ripple(x, z, 1.4); if (D.splash) D.splash(x, z); },
        landed(obj, perfect) { if (D.landed) D.landed(obj, perfect); },
        get busy() { return islands.some(q => q.removing || q.riseT < 1); }, animate };
    },
  };
}
