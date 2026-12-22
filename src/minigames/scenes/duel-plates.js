// Cannon Duel: what its three places share since 22 December 2026 (Rhys: "landform first" for the mini games' scenes,
// the props too). You never move, so each place is modelled and lit offline once and shown as a picture with its depth
// (src/world/plate.js), and each piece that can fall, theirs and yours, standing and fallen, is a picture of its own
// (src/world/plate-layers.js). The bake is tools/minigames/cannon-duel/bake/ (README there). Live over them: the flags,
// the crew, birds, smoke, sparks, the water, whatever drifts. Look only: the boxes the ball meets are duel/scenes.js's.
//
//   const w = await createPlateDuel(container, { place, F, six, mine, sized, stage, light, tint, plate, setup(ctx) })
// place: the pictures' name. six: the layer of each of their pieces, in the rules' order; `<name>_x` is it fallen, and
// 'cannon' the gun. mine: your own six ('m0' ...; null for one behind you). sized: which layers are drawn at the
// shooter's size (a ship's wreckage isn't: it lies on her deck, which is always full size). setup(ctx) adds the place's own and returns { animate, knock, mineHit, ... } laid over the usual.

import { createDuelStage } from './duel-stage.js';
import { createPlate } from '../../world/plate.js';
import { loadLayers, layerTime } from '../../world/plate-layers.js';
import { createCrew } from './duel-crew.js';
import { screenFit } from '../../prefs.js';

// where the pictures were taken from (bake/dl.py `duelcam`): the stance (duel/scenes.js STANCE: 5.2 back, 1.6 over the
// ball, 46 degrees), and the projector's eye over the ball (src/stance.js screenView). Change them together.
const T23 = Math.tan(23 * Math.PI / 180);
export const DUEL_EYES = {
  wide: { at: [0, 1.65, 5.2], pitch: Math.atan2(1.6, 5.2) - Math.atan(0.91 * T23), span: [-2.5 * T23, 2.5 * T23, -T23, T23] },
  screen: { at: [0, 1.65, 0], pitch: 0, span: [-0.585 * 2560 / 1498, 0.585 * 2560 / 1498, -0.7, 0.47] },
};
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
const hsh = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

export async function createPlateDuel(container, D) {
  const { F, place } = D, st = createDuelStage(container, D.stage || {}), { scene } = st, eye = screenFit() ? 'screen' : 'wide';
  st.renderer.shadowMap.enabled = false; st.light(D.light);
  const plate = createPlate('duel_' + place, { eye, eyes: DUEL_EYES, ...(D.plate || {}) }); scene.add(plate.mesh);
  const [L] = await Promise.all([loadLayers('assets/plates/duel/', place, { eyes: DUEL_EYES, eye }), plate.ready]);

  /* ---- their pieces and yours ---- */
  const THEIRS = new THREE.Group(), MINEG = new THREE.Group(); scene.add(THEIRS, MINEG);
  const PC = F.PIECES, ids = [...D.six, 'cannon'], foot = i => [PC[i].x, PC[i].gy, -PC[i].d], piv = {}, lay = {};
  const put = (n, pivot, o = {}, par = THEIRS) => { const m = L.mesh(n, { pivot, near: (D.near || {})[n] || 1, ...o }); par.add(m); lay[n] = m; piv[n] = pivot; return m; };
  for (const n of D.base || []) put(n, [0, 0, 0]);
  ids.forEach((n, i) => { put(n, foot(i)); if (i < 6) put(n + '_x', foot(i)); });
  D.mine.forEach((n, i) => { if (!n) return; put(n, [0, 0, 0], (D.swing || {})[n] ? { swing: D.swing[n] } : {}, MINEG); put(n + '_x', [0, 0, 0], {}, MINEG); });
  let PIECES = PC, up = 63, mineUp = 63;
  const isSized = n => D.sized.includes(n);

  /* ---- flags: cloth that flies, each where the bake left its pole ---- */
  const flagU = { uTime: layerTime }, flagM = {};
  const flagMat = c => flagM[c] || (flagM[c] = (() => {
    const [hex, edge, mark] = D.flags[c], t = cv(256, 160, (k, w, h) => { k.fillStyle = hex; k.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { k.fillStyle = `rgba(${i % 2 ? '0,0,0' : '255,240,220'},0.05)`; k.fillRect(hsh(i, 1) * w, hsh(i, 2) * h, 30, 2); }
      if (edge) { k.strokeStyle = edge; k.lineWidth = 16; k.strokeRect(12, 12, w - 24, h - 24); } k.strokeStyle = k.fillStyle = mark;
      if (c === 'blackcloth') { k.lineWidth = 9; k.lineCap = 'round'; for (const s of [-1, 1]) { k.beginPath(); k.moveTo(w / 2 - 46, h / 2 + s * 30 + 18); k.lineTo(w / 2 + 46, h / 2 - s * 30 + 18); k.stroke(); } k.beginPath(); k.arc(w / 2, h / 2 - 14, 27, 0, 7); k.fill(); k.fillRect(w / 2 - 14, h / 2 + 6, 28, 16); k.fillStyle = hex; for (const s of [-1, 1]) { k.beginPath(); k.arc(w / 2 + s * 10, h / 2 - 14, 6.5, 0, 7); k.fill(); } }
      else if (edge) { k.lineWidth = 13; k.beginPath(); k.arc(w / 2, h / 2, 30, 0, 7); k.stroke(); k.beginPath(); k.arc(w / 2, h / 2, 9, 0, 7); k.fill(); } });
    return new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, toneMapped: false, uniforms: { ...flagU, map: { value: t }, uTint: { value: new THREE.Color(...(D.flagTint || [1, 1, 1])) } },
      vertexShader: `uniform float uTime; attribute vec4 aF; varying vec2 vUv; varying float vS;
        void main(){ vUv = uv; float a = uv.x * 6.5 - uTime * 5.5 + aF.w, r = pow(uv.x, 0.7); vec3 p = position; p.y -= uv.x * uv.x * aF.y * 0.10 + sin(a * 0.8 + 1.0) * r * aF.y * 0.045; p.z += sin(a + uv.y) * r * aF.x * 0.075; vS = cos(a + uv.y) * r; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 uTint; varying vec2 vUv; varying float vS; void main(){ vec3 c = texture2D(map, vUv).rgb; gl_FragColor = vec4(c * uTint * (0.80 + 0.30 * vS), 1.0); 
        #include <encodings_fragment>
      }` });
  })());
  (L.meta.flags || []).forEach((q, i) => {
    const par = lay[q.l]; if (!par) return; const g = new THREE.PlaneGeometry(q.w, q.h, 14, 3); g.translate(q.w / 2, -q.h / 2, 0); if (q.s < 0) g.scale(-1, 1, 1);
    g.setAttribute('aF', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 4).map((_, k) => [q.w, q.h, 0, i * 1.9][k % 4]), 4));
    const m = new THREE.Mesh(g, flagMat(q.c)), p0 = piv[q.l]; m.position.set(q.p[0] - p0[0], q.p[1] - p0[1], q.p[2] - p0[2]); m.frustumCulled = false; par.add(m);
  });

  /* ---- smoke: soft puffs that face you, lit from above ---- */
  const puffT = [0, 1, 2].map(v => cv(128, 128, (k, w) => { for (let i = 0; i < 46; i++) { const a = hsh(i, v) * 6.283, r = Math.sqrt(hsh(i, v + 9)) * 34, x = w / 2 + Math.cos(a) * r, y = w / 2 + Math.sin(a) * r * 0.85, R = 12 + hsh(i, v + 5) * 17, l = Math.round(150 + 105 * (1 - y / w) + 20 * (hsh(i, 3) - 0.5)), g = k.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(${l},${l},${l},0.26)`); g.addColorStop(1, `rgba(${l},${l},${l},0)`); k.fillStyle = g; k.fillRect(0, 0, w, w); } }));
  const puffs = [], volleys = [], C = new THREE.Color();
  function dust(x, y, z, hex = 0xd8d2c6, n = 8, r = 3, rise = 3) {
    for (let i = 0; i < n + 3; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT[i % 3], color: C.set(hex), transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false, rotation: Math.random() * 1.2 - 0.6 }));
      s.position.set(x + (Math.random() - 0.5) * r * 1.8, y + Math.random() * r, z + (Math.random() - 0.5) * r * 1.8); s.scale.setScalar(r * (1.3 + Math.random() * 1.4)); scene.add(s); puffs.push({ s, life: 1, v: [(Math.random() - 0.5) * r * 0.5, rise * (0.4 + 0.8 * Math.random()), (Math.random() - 0.5) * r * 0.5], k: 0.22 + Math.random() * 0.2 }); }
  }
  // what the ending is made of: bursts and smoke over a few seconds
  function volley(pts, { n = 14, gap = 0.28, hex = 0xffd9a0, size = 2.2, speed = 20, smoke = 0x55504a, r = 4 } = {}) { for (let i = 0; i < n; i++) { const q = pts[i % pts.length]; volleys.push({ t: i * gap, p: q.map(v => v + (Math.random() - 0.5) * r), hex, size, speed, smoke, r }); } }
  // the flash of a gun or a hit: a bright bloom gone in a blink
  const bloomT = cv(128, 128, (k, w) => { const g = k.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,236,190,0.85)'); g.addColorStop(0.45, 'rgba(255,170,80,0.28)'); g.addColorStop(1, 'rgba(255,120,40,0)'); k.fillStyle = g; k.fillRect(0, 0, w, w); }), blooms = [];
  function bloom(x, y, z, size, hex = 0xffffff, secs = 0.35) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bloomT, color: hex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false })); s.position.set(x, y, z); s.scale.setScalar(size); scene.add(s); blooms.push({ s, t: 0, secs, size }); }
  function tick(dt) {
    st.tick(dt);
    for (let i = volleys.length - 1; i >= 0; i--) { const v = volleys[i]; v.t -= dt; if (v.t > 0) continue; st.burst(...v.p, v.hex, v.size, v.speed); bloom(...v.p, v.r * 5, 0xffd0a0, 0.5); if (v.smoke != null) dust(...v.p, v.smoke, 3, v.r * 0.7, 3); volleys.splice(i, 1); }
    for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i], q = p.s.position; p.life -= dt * p.k; q.x += p.v[0] * dt; q.y += p.v[1] * dt; q.z += p.v[2] * dt; p.s.scale.multiplyScalar(1 + dt * 0.4); p.s.material.opacity = Math.max(0, Math.min((1 - p.life) * 9, 1) * p.life) * 0.8; if (p.life <= 0) { scene.remove(p.s); p.s.material.dispose(); puffs.splice(i, 1); } }
    for (let i = blooms.length - 1; i >= 0; i--) { const b = blooms[i]; b.t += dt; const u = b.t / b.secs; b.s.material.opacity = Math.max(0, 1 - u) ** 2; b.s.scale.setScalar(b.size * (0.6 + 0.6 * u)); if (u >= 1) { scene.remove(b.s); b.s.material.dispose(); blooms.splice(i, 1); } }
  }

  /* ---- hands: theirs on their pieces ---- */
  const men = (L.meta.crew || []), crew = men.length ? createCrew(THEIRS, { max: men.length, style: 'sailor' }) : null, lp = [];
  function placeCrew() { if (!crew) return; crew.place(men.map((q, i) => { const k = ids.indexOf(q.l), s = isSized(q.l) ? sizeOf : 1, f = piv[q.l]; return { x: f[0] + (q.p[0] - f[0]) * s, y: f[1] + (q.p[1] - f[1]) * s, z: f[2] + (q.p[2] - f[2]) * s, piece: k, walk: q.still ? 0 : 0.5, ry: 0, s: D.manScale || 1.15 }; })); }
  /* ---- birds, wheeling well away from the line of play ---- */
  function birds(cx, cy, cz, n, hex = 0x2a2c33, R = 60) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.5, 1.9, 0.5, 0.3, 0, 0, 0.35, 0, 0, -0.5, 0, 0, 0.35, -1.9, 0.5, 0.3], 3));
    const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide, toneMapped: false, fog: false }), n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(); m.frustumCulled = false; scene.add(m);
    return t => { for (let i = 0; i < n; i++) { const a = t * 0.16 + i * 0.41 + Math.sin(i * 3.1) * 0.5, r = R * (0.7 + (i % 5) * 0.12), f = 0.35 + 0.65 * Math.abs(Math.sin(t * 5.5 + i * 1.7)); M.compose(V.set(cx + Math.cos(a) * r * 1.5, cy + Math.sin(t * 0.4 + i * 0.9) * R * 0.1 + (i % 4) * 3, cz + Math.sin(a) * r), Q.setFromEuler(E.set(0, -a, 0.2)), S.set(0.6, 0.6 * f + 0.1, 0.6)); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true; };
  }

  /* ---- the size a shooter plays at, and what stands ---- */
  let sizeOf = 1;
  function layout(setup) { PIECES = setup.pieces; sizeOf = setup.size || 1; for (const n in lay) if (piv[n] && isSized(n) && !D.mine.includes(n)) { lay[n].scale.setScalar(sizeOf); lay[n].position.y = piv[n][1] - ((D.sink || {})[n] || 0) * Math.max(0, 1 - sizeOf); } placeCrew(); own.layout && own.layout(setup); }
  function show(duel) {
    const them = duel.sides[1].mask, me = duel.sides[0].mask; up = them; mineUp = me;
    ids.forEach((n, i) => { if (i < 6) { const on = !!(them >> i & 1); lay[n].visible = on; lay[n + '_x'].visible = !on; } else lay[n].visible = them === 0 && duel.sides[1].gun; });
    D.mine.forEach((n, i) => { if (!n) return; const on = !!(me >> i & 1); lay[n].visible = on; if (lay[n + '_x']) lay[n + '_x'].visible = !on; });
    if (crew) crew.show(i => !!(them >> i & 1)); own.show && own.show(them, me, duel);
  }
  const ctx = { st, scene, L, lay, put, THEIRS, MINEG, dust, volley, bloom, birds, burst: st.burst, crew, plate, get PIECES() { return PIECES; }, get up() { return up; }, get mineUp() { return mineUp; }, cv };
  const own = D.setup(ctx); own._p = () => PIECES;
  // the review tools' wide view is the tee's: the place is only whole from there
  const wide = {}; for (const k of ['pos', 'look']) Object.defineProperty(wide, k, { enumerable: true, get: () => { const p = st.camera.position, d = st.camera.getWorldDirection(new THREE.Vector3()); return k === 'pos' ? p.toArray() : p.clone().addScaledVector(d, 100).toArray(); } });
  return {
    ...st, burst: st.burst, dust, volley, wide, surfaceAt: () => 'fairway',
    pieceTop(i) { const p = PIECES[i]; return [p.x, p.gy + p.h, -p.d]; },
    ...own, layout, show,
    knock(i) { if (PIECES[i]) { crew && crew.knock(i); own.knock(i, PIECES[i]); } },
    animate(clock, dt, t) { layerTime.value = clock % 3600; plate.tick(clock); tick(dt); if (crew) crew.tick(clock, dt); own.animate && own.animate(clock, dt, t); },
  };
}
