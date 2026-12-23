// Photo Finish, Lift-off (global THREE). Place first (22 December 2026): a launch complex strung along a barrier island,
// the sun coming up out of the sea behind it. The picture is baked by tools/derby/bake/rocket.py; live here: the pads and
// their drums (they stand at each player's own distances and level's size, lit by the light baked for a pad's face),
// the fuel spheres beside them, the rockets with their frost, the lamps, cold vapour, and the launch.

import { createPlatePlace, loadPic, tex } from './derby-plates.js';
import { createLive } from './trouble-fx.js';
import { ROCKET as R, LANE_X, COLORS, YD, createSetup, padYd } from '../derby-logic.js';

const HEX = COLORS.map(c => parseInt(c.slice(1), 16)), TOP = R.groundY + 16, RZ = R.rocketZ, SPEC = [[5, 36], [5, 25], [3.3, 18]];
// the haze the picture was finished with (bake/pack.py `haze`): sRGB, how far it takes to thicken, its most, how high it reaches
const HAZE = 'vec3 hzc(vec3 c, float y, float z){ return mix(c, vec3(0.93, 0.66, 0.47), (1.0 - exp(-max(z - 60.0, 0.0) / 520.0)) * 0.62 * exp(-max(y + 14.0, 0.0) / 90.0)); }';
const VS = 'varying vec2 vU, vZ; varying vec3 vW, vN; void main(){ vU = uv; vN = normal; vec4 p = modelMatrix * vec4(position, 1.0), m = viewMatrix * p; vW = p.xyz; vZ = vec2(p.y, -m.z); gl_Position = projectionMatrix * m; }';
// the sun: 32 degrees right of straight ahead, 9 up. A shadow runs back toward you and to the left
const SUN = [Math.sin(0.5585), Math.cos(0.5585)], LONG = 1 / Math.tan(9 * Math.PI / 180);

export async function createDerbyRocket(container) {
  const P = await createPlatePlace(container, { place: 'rocket', stance: R.stance, light: [[0xc9c4dc, 0.7], 0x5a4a40, [0xffb07a, 0.8], [160, 60, -220]],
    plate: { glsl: 'if (kind == 2.0) { float g = pn(vec2(P.x * 0.05, P.z * 0.018 + uTime * 0.25)) * 0.6 + pn(vec2(P.x * 0.16 - uTime * 0.3, P.z * 0.05)) * 0.4; col *= 0.80 + 0.42 * g; }' } });
  const { L, scene, spray } = P, [lit, conc] = await Promise.all([loadPic('rocket_pads.webp'), loadPic('rocket_drum.webp')]); conc.wrapS = conc.wrapT = THREE.RepeatWrapping;
  const fx = createLive({ scene, renderer: P.renderer }, { L: 520, col: [0.72, 0.36, 0.19], top: 90, k: 0.62, start: 60, ex: 1, sat: 1, con: 1 }, () => R.groundY);

  /* ---- the pads: their painted faces ---- */
  const faces = {}, face = (i, s, state) => (faces[`${i}${s}${state}`] = faces[`${i}${s}${state}`] || tex(512, 512, (c, w) => {
    const m = w / 2, disc = (r, col) => { c.fillStyle = col; c.beginPath(); c.arc(m, m, m * r, 0, 7); c.fill(); }, wait = state === 'wait', col = wait ? '#8d8a83' : COLORS[i];
    disc(1, '#f0c030'); c.fillStyle = '#1c1b1d';
    for (let k = 0; k < 40; k++) { const a = k * Math.PI / 20, w2 = Math.PI / 40; c.beginPath(); c.arc(m, m, m, a + 0.05, a + 0.05 + w2); c.arc(m, m, m * 0.86, a + w2 - 0.03, a - 0.03, true); c.closePath(); c.fill(); }
    disc(0.855, '#d6d1c6'); disc(0.80, col); disc(0.735, wait ? '#c4bfb4' : '#e4dfd4');
    c.fillStyle = '#f4f0e6'; for (let k = 0; k < 4; k++) { c.save(); c.translate(m, m); c.rotate(k * Math.PI / 2 + Math.PI / 4); c.fillRect(m * 0.43, -m * 0.02, m * 0.27, m * 0.04); c.restore(); }
    disc(R.core + 0.015, '#f8f4ea'); disc(R.core - 0.005, state === 'done' ? '#2f9a55' : col);
    c.fillStyle = '#fbf7ee'; c.font = `bold ${m * 0.62}px Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(state === 'done' ? '✓' : String(s + 1), m, m * 1.03);
  }));
  const faceMat = (i, s) => new THREE.ShaderMaterial({ fog: false, toneMapped: false, uniforms: { map: { value: face(i, s, 'wait') }, lit: { value: lit }, uS: { value: s }, uC: { value: new THREE.Color(HEX[i]) }, uOn: { value: 0 }, uT: { value: 0 } }, vertexShader: VS,
    // the paint, times the light and the wear baked for a pale face with this lean; the lit pad catches its own lamps
    fragmentShader: `uniform sampler2D map, lit; uniform float uS, uOn, uT; uniform vec3 uC; varying vec2 vU, vZ; varying vec3 vW, vN; ${HAZE}
      vec3 s2(vec3 c){ return pow(max(c, 0.0), vec3(1.0 / 2.2)); }
      void main(){ vec2 q = (vU - 0.5) * 0.985 + 0.5; vec3 p = s2(texture2D(map, vU, -0.7).rgb), l = s2(texture2D(lit, vec2((q.x + uS) / 3.0, q.y)).rgb); vec3 c = p * l / 0.84; float r = length(vU - 0.5) * 2.0;
        c *= 1.0 + 0.42 * uOn; c += s2(uC) * uOn * (0.16 + 0.05 * sin(uT * 3.0)) * smoothstep(0.55, 1.0, r); gl_FragColor = vec4(hzc(c, vZ.x, vZ.y), 1.0); }` });
  const drumMat = new THREE.ShaderMaterial({ fog: false, toneMapped: false, uniforms: { map: { value: conc } }, vertexShader: VS,
    fragmentShader: `uniform sampler2D map; varying vec2 vU, vZ; varying vec3 vW, vN; ${HAZE} void main(){ vec3 t = pow(texture2D(map, vU).rgb, vec3(1.0 / 2.2)); float s = max(dot(normalize(vN.xz + 1e-4), vec2(${SUN[0].toFixed(3)}, ${(-SUN[1]).toFixed(3)})), 0.0), up = step(0.7, vN.y);
      vec3 c = t * mix(vec3(0.47, 0.46, 0.50) * (0.72 + 0.28 * smoothstep(-6.0, 0.5, vU.y * -4.0 + 1.0)), vec3(0.80, 0.76, 0.78), up) + t * vec3(0.75, 0.38, 0.16) * s * (1.0 - up); gl_FragColor = vec4(hzc(c, vZ.x, vZ.y), 1.0); }` });
  const shadeMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, vertexShader: VS.replace('gl_Position', 'm.xyz *= 0.992; gl_Position'),
    fragmentShader: 'varying vec2 vU, vZ; varying vec3 vW, vN; void main(){ float e = smoothstep(1.0, 0.8 - 0.35 * vU.y, abs(vU.x)); gl_FragColor = vec4(0.035, 0.025, 0.045, 0.62 * e * pow(1.0 - clamp(vU.y, 0.0, 1.0), 0.8)); }' });

  const pads = new THREE.Group(); scene.add(pads); const cells = [];
  // the spheres were drawn beside the middle stock pad (rocket.py `tk`); a copy stands beside every pad
  const T0 = LANE_X.map((x, i) => { const r = padYd(R.ladder[1]) * YD, sg = i % 2 ? -1 : 1, z = -(R.ladder[1] * YD + 2.5); return [x + sg * (r + 6.6), 0, z]; }), stock = createSetup('rocket'), tanks = LANE_X.map((_, i) => [0, 1, 2].map(() => { const m = L.mesh(`tk${i}_a`, { pivot: [T0[i][0], stock.hAt(T0[i][2]), T0[i][2]] }); scene.add(m); return m; }));
  function drumGeo(p, S) {
    const n = 72, prof = [[1.0, 0.0], [1.055, 0.0], [1.06, -0.55], [1.09, -0.75], [1.10, null]], pos = [], uv = [], idx = [];
    for (let k = 0; k <= n; k++) { const a = k / n * 6.28319, c = Math.cos(a), s = Math.sin(a); for (const [q, dy] of prof) { const x = p.x + p.r * q * c, z = p.z + p.r * q * s, rim = p.y - p.r * Math.min(q, 1.055) * s * p.sl, y = dy == null ? S.hAt(z) - 0.8 : rim + dy; pos.push(x, y, z); uv.push(a * p.r * 1.06 / 6, dy == null ? (y - rim) / 6 : dy / 6 + (q === 1 ? 0.02 : 0)); } }
    for (let k = 0; k < n; k++) for (let j = 0; j < prof.length - 1; j++) { const a = k * prof.length + j, b = a + prof.length; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function faceGeo(p) { const n = 72, pos = [p.x, p.y, p.z], uv = [0.5, 0.5], idx = []; for (let k = 0; k <= n; k++) { const a = k / n * 6.28319, c = Math.cos(a), s = Math.sin(a); pos.push(p.x + p.r * c, p.y + p.r * s * p.sl, p.z - p.r * s); uv.push(0.5 + c / 2, 0.5 + s / 2); if (k) idx.push(0, k, k + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
  function shadeGeo(p, S) { // the drum's long morning shadow, laid on the ground
    const len = Math.min(46, (p.y - S.hAt(p.z)) * LONG) + p.r, pos = [], uv = [], idx = [], m = 8, q = 14;
    for (let j = 0; j <= q; j++) for (let i = 0; i <= m; i++) { const u = i / m * 2 - 1, d = j / q * len, x = p.x - SUN[0] * d + SUN[1] * u * p.r * 1.12, z = p.z + SUN[1] * d + SUN[0] * u * p.r * 1.12; pos.push(x, S.hAt(z) + 0.25, z); uv.push(u, Math.max(0, (d - p.r) / (len - p.r))); }
    for (let j = 0; j < q; j++) for (let i = 0; i < m; i++) { const a = j * (m + 1) + i; idx.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3)); g.setIndex(idx); shadeMat.side = THREE.DoubleSide; return g;
  }

  /* ---- lamps: a ring round each lane's live pad, four a stage up each tower ---- */
  const RIM = 28, ring = P.lamps(LANE_X.flatMap((x, i) => Array.from({ length: RIM }, () => [x, -50, 0, 0.62, HEX[i]]))), fuel = [];
  for (const x of LANE_X) { let y = TOP + 13; SPEC.forEach(([, h], k) => { if (k === 2) y += 5; for (let q = 0; q < R.per; q++) fuel.push([x + 10.7, y + h * (0.18 + q * 0.2), RZ + 5.4, 2.0, 0x5cff8a]); y += h; }); }
  const gas = P.lamps(fuel);
  const ringAt = (i, p) => { for (let k = 0; k < RIM; k++) { const a = k / RIM * 6.28319, c = Math.cos(a) * p.r * 1.03, s = Math.sin(a) * p.r * 1.03; ring.move(i * RIM + k, p.x + c, p.y - s * p.sl + 0.4, p.z + s); } };

  /* ---- the rockets ---- */
  const tops = []; { let y = TOP + 13; SPEC.forEach(([, h], k) => { if (k === 2) y += 5; y += h; tops.push(y); }); }
  const plumeMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uT: { value: 0 }, uK: { value: 0 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT, uK; varying vec2 vU; float h1(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
      void main(){ float v = 1.0 - vU.y, n = vn(vec2(vU.x * 7.0, v * 6.0 - uT * 16.0)) * 0.6 + vn(vec2(vU.x * 15.0, v * 14.0 - uT * 30.0)) * 0.4, w = 0.16 + 0.26 * v, k = clamp(1.0 - abs(vU.x - 0.5 + (n - 0.5) * 0.12 * v) / w, 0.0, 1.0) * pow(1.0 - v, 0.7) * uK; k *= 0.65 + 0.6 * n;
        vec3 c = mix(vec3(1.0, 0.33, 0.05), vec3(1.0, 0.80, 0.36), smoothstep(0.1, 0.5, k)); c = mix(c, vec3(1.0, 0.98, 0.9), smoothstep(0.42, 0.85, k)); gl_FragColor = vec4(c * min(1.0, k * 2.6), min(1.0, k * 1.6)); }` });
  const rockets = LANE_X.map((x, i) => {
    const pivot = [x, 0, RZ], G = new THREE.Group(), bare = L.mesh(`rk${i}_a`, { pivot, near: 0.998 }), rime = L.mesh(`rk${i}_f`, { pivot, near: 0.996, clip: -1 }); G.add(bare, rime); scene.add(G);
    const g = new THREE.PlaneGeometry(30, 78); g.translate(0, -39, 0); const plume = new THREE.Mesh(g, plumeMat.clone()); plume.position.set(x, TOP + 9.5, RZ + 3); plume.visible = false; plume.frustumCulled = false; plume.renderOrder = 4; G.add(plume);
    const glow = P.lamps([[x, TOP + 6, RZ + 8, 9, 0xffb060]]);
    // cold air rolling off each full stage, down and away on the wind
    const vap = SPEC.map(([r], k) => { const m = fx.column({ x: x - 1, y: tops[k] - 4, z: RZ + r * 0.7, r, n: 9, up: -(k === 0 ? 24 : 16), size: [2.2, 5.5], lean: 13, life: 9 + k, base: [0.62, 0.56, 0.56], op: 0.30 }); m.userData.wind(-1, 0.35); m.visible = false; scene.add(m); return m; });
    const steam = [-1, 1].map(s => { const m = fx.column({ x: x + s * 7, y: TOP - 1, z: RZ + 12, r: 9, n: 22, up: 20, size: [7, 24], lean: 34, life: 4.5, base: [0.70, 0.60, 0.55], op: 0.85, warm: 0.5 }); m.userData.wind(s, 0.25); m.visible = false; scene.add(m); return m; });
    return { G, rime, plume, glow, vap, steam, x, t: -1, full: -1 };
  });
  let S = null; const racers = [null, null, null, null];
  function reset(K) { K.t = -1; K.G.position.y = 0; K.G.visible = true; K.plume.visible = false; K.glow.on(0, false); for (const m of K.steam) m.visible = false; }
  function cell(i, s, state) { const c = cells[i][s]; if (c.state === state) return; c.state = state; c.top.material.uniforms.map.value = face(i, s, state); c.top.material.uniforms.uOn.value = state === 'live' ? 1 : 0; }

  return P.world({
    ready: fx.ready(),
    groundAt: (x, z) => (S || stock).groundAt(x, z),
    layout(setup) {
      S = setup; for (const m of [...pads.children]) { pads.remove(m); m.geometry.dispose(); if (m.userData.own) m.material.dispose(); } cells.length = 0;
      setup.pads.forEach((lane, i) => cells.push(lane.map((p, s) => {
        const top = new THREE.Mesh(faceGeo(p), faceMat(i, s)); top.userData.own = true; const shade = new THREE.Mesh(shadeGeo(p, setup), shadeMat); shade.renderOrder = -5;
        pads.add(new THREE.Mesh(drumGeo(p, setup), drumMat), top, shade); for (const m of pads.children) m.frustumCulled = false;
        const z = p.z - 2.5; tanks[i][s].position.set(p.x + (i % 2 ? -1 : 1) * (p.r + 6.6), setup.hAt(z), z); return { p, top, state: '' };
      })));
    },
    show(race) {
      racers.fill(null); for (const r of race.racers) racers[r.lane] = r;
      rockets.forEach((K, i) => {
        const r = racers[i], stage = r ? (r.done ? 3 : r.stage) : -1, pumps = r ? r.pumps : 0; if (K.t >= 0 && !(r && r.done)) reset(K);
        for (let s = 0; s < 3; s++) { cell(i, s, !r ? 'wait' : s < stage ? 'done' : s === stage ? 'live' : 'wait'); K.vap[s].visible = !!r && s < stage && K.t < 0; for (let q = 0; q < R.per; q++) gas.on(i * 12 + s * 4 + q, !!r && (s < stage || (s === stage && q < pumps))); }
        K.to = stage > 0 ? (stage === 3 ? 200 : tops[stage - 1] + 0.3) : -1; if (K.full < 0 || K.to < K.full) K.full = K.to;
        const on = !!r && stage < 3; if (on) ringAt(i, cells[i][stage].p); for (let k = 0; k < RIM; k++) ring.on(i * RIM + k, on);
      });
    },
    hit(lane, res, gain) { if (gain > 0) spray({ p: [res.land[0], res.land[1] + 0.6, res.land[2]], n: 24 + gain * 18, hex: gain === 2 ? [0xffd45a, 0xfff2c0, 0xffffff] : [HEX[lane], 0xffffff], speed: 8 + gain * 2, up: 10 + gain * 4, life: 1.0, size: 1.7, grav: 24, r: 1.5 }); },
    finish(lane) { const K = rockets[lane]; K.t = 0; for (const m of K.vap) m.visible = false; for (const m of K.steam) { m.visible = true; m.userData.grow(0.1); } K.plume.visible = true; },
    animate(clock, dt) {
      P.tick(clock, dt); fx.step(clock, dt); for (const row of cells) for (const c of row) c.top.material.uniforms.uT.value = clock % 3600;
      for (const K of rockets) {
        if (K.full < K.to) K.full = Math.min(K.to, K.full < 0 ? TOP + 13 : K.full + dt * 14); K.rime.material && (K.rime.material.uniforms.uClip.value = K.full);   // the frost climbs as the stage goes cold
        if (K.t < 0) continue; K.t += dt; const burn = Math.min(1, K.t / 0.5), fly = Math.max(0, K.t - 0.7); K.G.position.y = 7.5 * fly * fly;
        K.plume.material.uniforms.uT.value = clock % 600; K.plume.material.uniforms.uK.value = burn; const near = Math.min(1, 0.30 + K.G.position.y / 60); K.plume.scale.set(1.0, near, 1);
        K.glow.on(0, true); K.glow.move(0, K.x, TOP + 5 + K.G.position.y, RZ + 8); for (const m of K.steam) { m.userData.grow(Math.min(1, 0.1 + K.t * 0.6)); m.userData.op(Math.min(1, K.t * 2) * Math.max(0, 1 - Math.max(0, K.t - 7) / 5)); }
        if (K.G.position.y > 420) { K.G.visible = false; K.glow.on(0, false); }
      }
    },
  });
}
