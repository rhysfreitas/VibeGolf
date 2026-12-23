// Spot Claim: what its three places share since 22 December 2026 (Rhys on the look test of all three: build them,
// replace the old ones). You never move from your tee, so each place is modelled from one cause and lit offline once,
// and shown as a picture with its depth (src/world/plate.js). The bake is tools/minigames/spot-claim/bake/ (README there).
// What the game changes is baked too, from the same eye and in the same light:
//   the nine spots' ground   for each owner (nobody and four players) at each level's spot size: one picture of the
//                            whole board a state, and the plate's shader takes each of its nine cells from the state it is in
//   what stands on a spot    a peg or a pavilion, a card at its true place that pops up when the spot is claimed
// Live: the claim spreading, pennants, birds, sparks, dust, the aim ring and whatever moves in the place itself.
//
//   const w = await createPlateSpot(container, { place, light, glsl, uniforms, tops: side => scale, setup(ctx) })
// setup(ctx) adds the place's own and may return { animate(clock, dt), claim(i, p), finish(line, winner), show(own) }.
// Only the first tee is baked: solo and turns are both played from it (friends online in real time would need the rest).

import { createDuelStage } from './duel-stage.js';
import { createPlate } from '../../world/plate.js';
import { screenFit } from '../../prefs.js';
import { PITCH, MID, DROP, YD, spotAt } from '../spot-logic.js';

export const BY = -DROP;
// where the pictures were taken from (bake/sc.py `scam`): the page's STANCE (4.5 back, 1.6 over the ball, 46 degrees,
// ballAt 0.8) and the projector's eye over the ball (src/stance.js screenView). Change them together.
const T23 = Math.tan(23 * Math.PI / 180);
export const SPOT_EYES = {
  wide: { at: [0, 1.65, 4.5], pitch: Math.atan2(1.6, 4.5) - Math.atan(0.6 * T23), span: [-2.5 * T23, 2.5 * T23, -T23, T23] },
  screen: { at: [0, 1.65, 0], pitch: 0, span: [-0.585 * 2560 / 1498, 0.585 * 2560 / 1498, -0.7, 0.47] },
};
const SIDES = [[20, 's20'], [14, 's14'], [10, 's10'], [7, 's7']];
const DIR = 'assets/plates/';
const loadTex = u => new Promise((ok, no) => new THREE.TextureLoader().load(u, t => { t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.premultiplyAlpha = false; ok(t); }, undefined, no));
export const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
const hsh = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
export const spotTime = { value: 0 };

export async function createPlateSpot(container, D) {
  const { place } = D, eye = screenFit() ? 'screen' : 'wide', E = SPOT_EYES[eye], st = createDuelStage(container, {}), { scene } = st;
  st.renderer.shadowMap.enabled = false; st.light(D.light);
  const meta = (await (await fetch(`${DIR}spot_${place}.json`)).json())[eye], cs = meta.cells;

  /* ---- the place, its board read cell by cell from the owners' pictures ---- */
  const cell = Array.from({ length: 9 }, () => new THREE.Vector4(0, 0, 1, 0));   // was, is, how far the change has spread, glow
  const from = Array.from({ length: 9 }, () => new THREE.Vector2());
  const flat = { value: null, load: `spot_${place}_f_s14`, glsl: 'uniform sampler2D uFlat;' };
  const uniforms = {
    uFlat: flat, uCells: { value: new THREE.Vector4(...cs), glsl: 'uniform vec4 uCells;' }, uCell: { value: cell, glsl: 'uniform vec4 uCell[9];' }, uFrom: { value: from, glsl: 'uniform vec2 uFrom[9];' },
    uTint: { value: new THREE.Color(1, 0.85, 0.5), glsl: 'uniform vec3 uTint;' }, uHalf: { value: 7 * YD, glsl: 'uniform float uHalf;' }, uCheer: { value: 0, glsl: 'uniform float uCheer;' }, ...(D.uniforms || {}),
  };
  const plate = createPlate('spot_' + place, { eye, eyes: SPOT_EYES, uniforms, glsl: `
    if (d.y < -0.02) { // where this ray meets the board, whatever stands in the way: the owners' pictures hold that too
      vec2 g = uAt.xz + d.xz * ((${BY.toFixed(1)} - uAt.y) / d.y), n = vec2(g.x, -g.y - ${MID.toFixed(3)}) / ${PITCH.toFixed(3)} + 1.5;
      if (n.x > 0.0 && n.y > 0.0 && n.x < 3.0 && n.y < 3.0) {
        int i = int(floor(n.y)) * 3 + int(floor(n.x)); vec4 w = uCell[i]; vec2 r = (q - uCells.xz) / (uCells.yw - uCells.xz), o = (fract(n) - 0.5) * ${PITCH.toFixed(3)}; r.y = clamp(r.y, 0.004, 0.996);
        vec3 b = pow(texture2D(uFlat, vec2(r.x, (w.y + r.y) / 5.0)).rgb, vec3(2.2));
        if (w.z < 1.0) { // the new colour runs out over the spot from where the ball came down
          vec3 a = pow(texture2D(uFlat, vec2(r.x, (w.x + r.y) / 5.0)).rgb, vec3(2.2)); float s = distance(o, uFrom[i]), e = w.z * 27.0, m = smoothstep(e, e - 2.0, s);
          b = mix(a, b, m) + uTint * 0.6 * smoothstep(2.2, 0.0, abs(s - e + 1.0)) * (1.0 - w.z) * step(max(abs(o.x), abs(o.y)), uHalf);
        }
        float in1 = smoothstep(0.35, -0.35, max(abs(o.x), abs(o.y)) - uHalf);
        col = b * (1.0 + w.w * in1 * (0.35 + 0.3 * sin(uTime * 5.0 + n.x + n.y))) + uTint * w.w * in1 * 0.07;
      }
    }
    ${D.glsl || ''}` });
  scene.add(plate.mesh);
  const U = plate.mesh.material.uniforms, flats = {};
  const wantFlat = id => flats[id] || (flats[id] = loadTex(`${DIR}spot_${place}_f_${id}_${eye}.webp`));

  /* ---- what stands on a claimed spot ---- */
  const cards = []; let topTex = null;
  const topMat = new THREE.ShaderMaterial({
    alphaToCoverage: true, fog: false, toneMapped: false, side: THREE.DoubleSide, uniforms: { map: { value: null } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; void main(){ vec4 c = texture2D(map, vUv); if (c.a < 0.12) discard; gl_FragColor = vec4(pow(c.rgb, vec3(2.2)), c.a);
      #include <encodings_fragment>
    }`,
  });
  const cosP = Math.cos(E.pitch), sinP = Math.sin(E.pitch);
  function setCard(m, i, s) {
    const T = meta.tops && meta.tops[`${s}_${i}`]; m.visible = !!T; if (!T) return;
    const f = m.userData.foot, S = E.span, dep = -(f[1] - E.at[1]) * sinP - (f[2] - E.at[2]) * cosP, p = m.geometry.attributes.position, u = m.geometry.attributes.uv;
    [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([a, b], k) => { const x = (S[0] + (S[1] - S[0]) * T[a]) * dep, y = (S[2] + (S[3] - S[2]) * T[2 + b]) * dep;
      p.setXYZ(k, E.at[0] + x - f[0], E.at[1] - sinP * dep + cosP * y - f[1], E.at[2] - cosP * dep - sinP * y - f[2]); u.setXY(k, T[4 + a], T[6 + b]); });
    p.needsUpdate = u.needsUpdate = true;
  }
  if (meta.tops) for (let i = 0; i < 9; i++) {
    const g = new THREE.BufferGeometry(), s = spotAt(i); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(8), 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const m = new THREE.Mesh(g, topMat); // a card stands at the front of what it shows (`reach` m nearer than its middle), or the ground in front would hide its foot
    const F = [s.x, BY + (D.foot || 0.1), s.z], dep = -(F[1] - E.at[1]) * sinP - (F[2] - E.at[2]) * cosP, k = 1 - (D.reach || 5) / dep; m.userData.foot = F.map((v, j) => E.at[j] + (v - E.at[j]) * k); m.position.set(...m.userData.foot); m.frustumCulled = false; m.renderOrder = -8 + (2 - Math.floor(i / 3)); scene.add(m); cards.push(m); setCard(m, i, 0);   // nobody's: the grounds have a plain canvas one, the table nothing
  }

  /* ---- soft puffs, and birds ---- */
  const puffT = [0, 1, 2].map(v => cv(128, 128, (k, w) => { for (let i = 0; i < 46; i++) { const a = hsh(i, v) * 6.283, r = Math.sqrt(hsh(i, v + 9)) * 34, x = w / 2 + Math.cos(a) * r, y = w / 2 + Math.sin(a) * r * 0.85, R = 12 + hsh(i, v + 5) * 17, l = Math.round(165 + 90 * (1 - y / w)), g = k.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(${l},${l},${l},0.26)`); g.addColorStop(1, `rgba(${l},${l},${l},0)`); k.fillStyle = g; k.fillRect(0, 0, w, w); } })), puffs = [];
  function dust(x, y, z, hex, n = 8, r = 3, rise = 2) {
    for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT[i % 3], color: hex, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false })), a = i / n * 6.283 + Math.random();
      s.position.set(x + Math.cos(a) * r * 0.6, y + Math.random() * r * 0.3, z + Math.sin(a) * r * 0.6); s.scale.setScalar(r * (0.8 + Math.random() * 0.7)); scene.add(s); puffs.push({ s, life: 1, v: [Math.cos(a) * r * 0.7, rise * (0.3 + 0.7 * Math.random()), Math.sin(a) * r * 0.7], k: 0.55 + Math.random() * 0.4 }); }
  }
  // sparks: small round lights thrown up and falling back, drawn as one set of points
  const NS = 240, sp = [], sP = new Float32Array(NS * 3), sC = new Float32Array(NS * 4), sg = new THREE.BufferGeometry(), sCol = new THREE.Color(); let sN = 0;
  sg.setAttribute('position', new THREE.BufferAttribute(sP, 3)); sg.setAttribute('aC', new THREE.BufferAttribute(sC, 4));
  const sparks = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uH: { value: 700 } },
    vertexShader: 'uniform float uH; attribute vec4 aC; varying vec4 vC; void main(){ vC = aC; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = clamp(uH * 2.0 / -p.z * (0.3 + 0.5 * aC.a), 1.5, 40.0); }',
    fragmentShader: 'varying vec4 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC.rgb + smoothstep(0.45, 0.0, r) * 0.45, vC.a * 0.95 * smoothstep(1.0, 0.1, r)); }' }));
  sparks.frustumCulled = false; sparks.visible = false; scene.add(sparks);
  function burst(x, y, z, hex, n = 60, speed = 14) { sCol.set(hex); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = speed * (0.35 + 0.65 * Math.random()), u = 0.35 + 0.65 * Math.random(); const V = [Math.cos(a) * v * (1 - u * 0.6), v * u, Math.sin(a) * v * (1 - u * 0.6)], j = 0.05 + 0.3 * Math.random(); sp[sN] = { p: [x + V[0] * j, y + V[1] * j, z + V[2] * j], v: V, c: [sCol.r, sCol.g, sCol.b], l: 1, k: 0.8 + Math.random() * 0.6 }; sN = (sN + 1) % NS; } }
  function tickSparks(dt) { let on = false; sp.forEach((s, i) => { if (s.l > 0) { s.l -= dt * s.k; s.v[1] -= 16 * dt; for (let j = 0; j < 3; j++) sP[i * 3 + j] = s.p[j] += s.v[j] * dt; on = true; } sC.set([...s.c, Math.max(0, s.l)], i * 4); }); sparks.visible = on; if (on) { sparks.material.uniforms.uH.value = st.renderer.domElement.height; sg.attributes.position.needsUpdate = sg.attributes.aC.needsUpdate = true; } }
  // birds wheeling round (cx, cy, cz); fly.up lifts them off in a hurry (a claim), settling again over a few seconds
  function birds(cx, cy, cz, n, { hex = 0x2a2c33, R = 60, size = 0.6, flat = 1.5 } = {}) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.5, 1.9, 0.5, 0.3, 0, 0, 0.35, 0, 0, -0.5, 0, 0, 0.35, -1.9, 0.5, 0.3], 3));
    const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide, toneMapped: false, fog: false }), n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), Eu = new THREE.Euler(); m.frustumCulled = false; scene.add(m);
    const fly = { up: 0, t: 0, tick(dt) { fly.up = Math.max(0, fly.up - dt * 0.22); fly.t += dt * (1 + fly.up * 2.5); const T = fly.t, k = 1 + 0.5 * fly.up;
      for (let i = 0; i < n; i++) { const a = T * 0.16 + i * 0.41 + Math.sin(i * 3.1) * 0.5, r = R * (0.7 + (i % 5) * 0.12) * k, f = 0.35 + 0.65 * Math.abs(Math.sin(T * 5.5 + i * 1.7)); M.compose(V.set(cx + Math.cos(a) * r * flat, cy + Math.sin(T * 0.4 + i * 0.9) * R * 0.1 + (i % 4) * R * 0.05 + fly.up * R * 0.3, cz + Math.sin(a) * r), Q.setFromEuler(Eu.set(0.25, -a, 0.5)), S.set(size, size * (f + 0.15), size)); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true; } };
    fly.tick(0); return fly;
  }

  /* ---- the gold aim ring, lying on the board ---- */
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd84a, side: THREE.DoubleSide, toneMapped: false, fog: false, transparent: true, opacity: 0.95, depthWrite: false }));
  ring.visible = false; ring.renderOrder = -4; scene.add(ring);
  let aimed = null, side = 14 * YD, sideId = 's14';
  function aim(i) { aimed = i; ring.visible = i != null && i >= 0; if (!ring.visible) return; const s = spotAt(i), r = side * 0.82; ring.position.set(s.x, BY + 0.9, s.z); ring.scale.set(r, 1, r); }

  /* ---- the game ---- */
  const own = new Array(9).fill(-1), grow = new Array(9).fill(1), jolt = { t: 0 }; let win = null, scale = 1;
  const ctx = { st, scene, plate, U, cards, meta, dust, birds, burst, own, grow, ring, get side() { return side; }, get win() { return win; } };
  const mine = D.setup ? D.setup(ctx) || {} : {};
  function setSide(m) {
    side = m; const yd = m / YD; sideId = SIDES.reduce((a, b) => (Math.abs(b[0] - yd) < Math.abs(a[0] - yd) ? b : a))[1]; scale = D.tops ? D.tops(m) : 1; aim(aimed);
    const id = sideId; wantFlat(id).then(t => { if (id === sideId) { U.uFlat.value = t; U.uHalf.value = m / 2; } });
  }
  function show(now) {
    for (let i = 0; i < 9; i++) { const o = now[i]; if (o === own[i]) continue; cell[i].set(own[i] + 1, o + 1, 0, cell[i].w); from[i].set(0, 0); own[i] = o; grow[i] = 0; if (cards[i]) setCard(cards[i], i, o + 1); }
    mine.show && mine.show(own);
  }
  function claim(i, p) { const s = spotAt(i); cell[i].z = 0; grow[i] = 0; jolt.t = 1; burst(s.x, BY + 2.5, s.z, D.colors[p], 60, 15); mine.claim && mine.claim(i, p, s); }
  function finish(line, winner) {
    win = line ? { line, t: 0 } : null; for (let i = 0; i < 9; i++) cell[i].w = line && line.includes(i) ? 1 : 0;
    if (line) for (const i of line) { const s = spotAt(i); burst(s.x, BY + 6, s.z, 0xffe9a8, 45, 18); } mine.finish && mine.finish(line, winner);
  }
  function animate(clock, dt) {
    spotTime.value = clock % 3600; plate.tick(clock); tickSparks(dt); jolt.t = Math.max(0, jolt.t - dt * 1.4); if (win) win.t += dt;
    for (let i = 0; i < 9; i++) {
      if (cell[i].z < 1) cell[i].z = Math.min(1, cell[i].z + dt * 1.5);
      const m = cards[i]; if (!m) continue; if (grow[i] < 1) grow[i] = Math.min(1, grow[i] + dt * 1.7);
      const k = grow[i], up = k < 1 ? 1 - Math.pow(1 - k, 3) * Math.cos(k * 9) : 1, wide = 1 + 0.22 * Math.sin(k * Math.PI) * (1 - k);   // springs up out of its spot
      const r = k >= 1 && jolt.t > 0 ? Math.sin(clock * 34 + i * 2) * 0.045 * jolt.t * (D.rattle ?? 1) : 0, hop = win && win.line.includes(i) ? Math.abs(Math.sin(win.t * 4.6 - win.line.indexOf(i) * 0.7)) * (D.hop ?? 3) : 0;
      m.scale.set(scale * wide, scale * Math.max(0.02, up), scale); m.rotation.z = r; m.position.y = m.userData.foot[1] + hop;
    }
    for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i], q = p.s.position; p.life -= dt * p.k; q.x += p.v[0] * dt; q.y += p.v[1] * dt; q.z += p.v[2] * dt; p.s.scale.multiplyScalar(1 + dt * 0.5); p.s.material.opacity = Math.max(0, Math.min((1 - p.life) * 9, 1) * p.life) * 0.6; if (p.life <= 0) { scene.remove(p.s); p.s.material.dispose(); puffs.splice(i, 1); } }
    mine.animate && mine.animate(clock, dt);
  }
  // ready when the place, the board's pictures and the cards are in
  await Promise.all([plate.ready.then(() => { const t = U.uFlat.value; t.minFilter = t.magFilter = THREE.LinearFilter; flats.s14 = Promise.resolve(t); }), meta.tops && loadTex(`${DIR}spot_${place}_tops_${eye}.webp`).then(t => { topMat.uniforms.map.value = topTex = t; })]);
  void topTex;
  // the review tools' wide view is the tee's: the place is only whole from there
  const wide = {}; for (const k of ['pos', 'look']) Object.defineProperty(wide, k, { enumerable: true, get: () => { const p = st.camera.position, q = st.camera.getWorldDirection(new THREE.Vector3()); return k === 'pos' ? p.toArray() : p.clone().addScaledVector(q, 100).toArray(); } });
  return { renderer: st.renderer, scene, camera: st.camera, sunDir: st.sunDir, aimShadows() {}, groundAt: (x, z) => (z > -0.5 ? 0 : BY), setSeat() {}, setPlayers() {}, setSide, show, claim, aim, finish, animate, wide };
}
