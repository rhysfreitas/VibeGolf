// Wedge Ladder's shared drawing (global THREE): what both of its places have. The camera never moves, so a place is a
// picture with depth (src/world/plate.js; made by tools/minigames/wedge-ladder/bake/, README there), and everything the
// game changes is live in front of it or behind it: the landing zones, the lit rung's lights, its boards and floating
// number, the landing flags. A scene (airfield.js, temple-court.js) gives its data and adds what moves in it.
// The strip is level with you in both, so the numbers are true carries.
//
// API: ready · setBands(diff, rung, best) · markLanding(x, z, ok) · clearMarks() · animate(clock, dt)

import { createStage } from '../../world/stage.js';
import { createPlate } from '../../world/plate.js';
import { YD, LATERAL_YD } from '../wedge-logic.js';

export const RW = LATERAL_YD * YD;   // the strip's half-width (m)
// where you stand (wedge-ladder.js gives the shot view the same): the bake's `wcam` (wl.py) has these numbers too
export const STANCE = { back: 8, up: 4.5, ballAt: 0.92, fov: 36 };
const T18 = Math.tan(STANCE.fov / 2 * Math.PI / 180);
const EYES = {
  wide: { at: [0, STANCE.up, STANCE.back], pitch: Math.atan2(STANCE.up, STANCE.back) - Math.atan((2 * STANCE.ballAt - 1) * T18), span: [-2.5 * T18, 2.5 * T18, -T18, T18] },
  screen: { at: [0, STANCE.up, 0], pitch: 0, span: [-0.585 * 2560 / 1498, 0.585 * 2560 / 1498, -0.7, 0.47] },
};

export function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t;
}
const FONT = '"Saira Semi Condensed", "Arial Narrow", sans-serif';
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, fog: false, ...o });

// opts: { plate, glsl, sky: { elev, az } (only the ball's own light), groundAt, lights: { near, far, y, size } (the lit
//   rung's two rows), zone (its fill's colour), board: { at(yd, i) → { x, d, y, w, h }, paint(g, w, h, yd) }, build(ctx) → { animate } }
export function createWedgeScene(container, opts) {
  const st = createStage(container, { turbidity: 6, rayleigh: 2, exposure: 0.6, ...opts.sky }), { scene, camera } = st;
  st.sky.visible = false; st.renderer.shadowMap.enabled = false; st.sun.castShadow = false;
  const plate = createPlate(opts.plate, { eyes: EYES, glsl: opts.glsl || '' }); scene.add(plate.mesh);
  const add = (o, ro = 0) => { o.frustumCulled = false; o.renderOrder = ro; scene.add(o); return o; };
  const col = new THREE.Color();

  /* ---------------- landing zones: one a rung, rebuilt for each player's difficulty ---------------- */
  const U = { uT: { value: 0 } };
  const zoneMat = len => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide,
    uniforms: { ...U, uState: { value: 0 }, uLen: { value: len }, uFill: { value: new THREE.Color(opts.zone) } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vP; uniform float uT, uState, uLen; uniform vec3 uFill;
      void main(){ // uState: 0 ahead (pale), 1 reached (green), 2 the rung you're on (lit)
        float toEnd = uLen * 0.5 - abs(vP.y), toSide = ${RW.toFixed(2)} - abs(vP.x), px = fwidth(vP.y);
        float bar = 1.0 - smoothstep(0.30, 0.30 + max(px, 0.05), toEnd), a; vec3 c;
        if (uState > 1.5) {
          float chev = step(0.5, fract((abs(vP.x) + vP.y) / 3.2 - uT * 0.45));
          c = uFill * (1.0 + 0.35 * bar); a = max(0.64 + 0.10 * chev + 0.05 * sin(uT * 3.0), bar * 0.95);
        } else { bool got = uState > 0.5; c = got ? vec3(0.10, 0.72, 0.28) : vec3(0.95, 0.93, 0.86); a = bar * (got ? 0.85 : 0.42) + (got ? 0.07 : 0.0); }
        a *= smoothstep(0.0, 0.25, toSide);
        gl_FragColor = vec4(c, a);
        #include <encodings_fragment>
      }`,
  });
  let zones = [], key = '', live = null;

  /* ---------------- the lit rung's lights: a row across each edge, with a glow each ---------------- */
  const L = opts.lights, NROW = L.n || 19, N = NROW * 2, pos = new Float32Array(N * 3), cols = new Float32Array(N * 3), ph = new Float32Array(N);
  for (let k = 0; k < N; k++) { const far = k >= NROW, j = k % NROW; pos[k * 3] = -RW + 1 + j * (2 * RW - 2) / (NROW - 1); pos[k * 3 + 1] = L.y; col.set(far ? L.far : L.near).toArray(cols, k * 3); ph[k] = j; }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); lg.setAttribute('aC', new THREE.BufferAttribute(cols, 3)); lg.setAttribute('aP', new THREE.BufferAttribute(ph, 1));
  const lampMat = (body, blending) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, toneMapped: false, blending, uniforms: { ...U, uH: { value: 400 }, uS: { value: L.size } },
    vertexShader: `attribute vec3 aC; attribute float aP; varying vec3 vC; varying float vK; uniform float uT, uH, uS; void main(){ vC = aC; vK = 0.72 + 0.28 * sin(uT * 4.0 + aP * 0.5); vec4 m = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = max(${blending === THREE.AdditiveBlending ? '5.0 *' : ''} uS * uH / -m.z, ${blending === THREE.AdditiveBlending ? '7.0' : '3.0'}); }`,
    fragmentShader: `varying vec3 vC; varying float vK; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; ${body} \n#include <encodings_fragment>\n }`,
  });
  const core = add(new THREE.Points(lg, lampMat('gl_FragColor = vec4(mix(mix(vC, vec3(1.0), 0.45), vC, smoothstep(0.0, 0.5, r)), smoothstep(1.0, 0.75, r));', THREE.NormalBlending)), 4);
  const halo = add(new THREE.Points(lg, lampMat('float g = 1.0 - r; gl_FragColor = vec4(vC * g * g * 0.30 * vK, 1.0);', THREE.AdditiveBlending)), 3);
  const size = new THREE.Vector2(), pxScale = () => { st.renderer.getDrawingBufferSize(size); const h = size.y * camera.projectionMatrix.elements[5] / 2; core.material.uniforms.uH.value = halo.material.uniforms.uH.value = h; };
  core.onBeforeRender = halo.onBeforeRender = pxScale;

  /* ---------------- its boards lit, both sides, and its number floating over it ---------------- */
  const texes = {}, boardTex = yd => texes[yd] || (texes[yd] = canvasTex(256, 160, (g, w, h) => { g.textAlign = 'center'; g.textBaseline = 'middle'; opts.board.paint(g, w, h, yd); }));
  const boards = [-1, 1].map(() => add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), basic(0xffffff)), 1));
  const nums = {}, numTex = yd => nums[yd] || (nums[yd] = canvasTex(256, 160, (g, w, h) => { g.font = `700 140px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = 'rgba(30,18,6,0.75)'; g.strokeText(yd, w / 2, h / 2 + 8); g.fillStyle = '#ffc04a'; g.fillText(yd, w / 2, h / 2 + 8); }));
  const float = add(new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false })), 5);

  function setBands(diff, rung, best) {
    if (key !== diff.id) {
      key = diff.id; for (const b of zones) { scene.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); }
      zones = diff.rungs.map((yd, i) => { const len = diff.band * 2 * YD, m = add(new THREE.Mesh(new THREE.PlaneGeometry(RW * 2, len), zoneMat(len)), 2); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.035, -yd * YD); return { m, yd, i, len }; });
    }
    zones.forEach((b, i) => { b.m.material.uniforms.uState.value = i === rung ? 2 : i <= best && best > 0 ? 1 : 0; });
    const b = live = zones[rung], z = b.yd * YD, d = z + 6;
    for (let k = 0; k < N; k++) pos[k * 3 + 2] = -(z + (k < NROW ? -1 : 1) * b.len / 2);
    lg.attributes.position.needsUpdate = true;
    boards.forEach((m, k) => { const g = opts.board.at(b.yd, Math.round((b.yd - 40) / 10)); m.material.map = boardTex(b.yd); m.material.needsUpdate = true; m.scale.set(g.w, g.h, 1); m.position.set((k ? 1 : -1) * g.x, g.y + g.h / 2, -(g.d - 0.03)); });
    float.material.map = numTex(b.yd); float.material.needsUpdate = true; const s = 1.6 + d * 0.036; float.scale.set(s * 1.6, s, 1); float.userData.y = 1.5 + d * 0.016; float.position.set(0, float.userData.y, -z);
  }

  /* ---------------- landing flags ---------------- */
  const marks = [], drop = g => { scene.remove(g); g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); };
  function markLanding(x, z, ok) {
    const y = opts.groundAt(x, z) || 0, k = Math.max(1, Math.hypot(x, z) / 45), hex = ok ? 0x46f07c : 0xff7a3a;
    const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * k, 0.03 * k, 1.6 * k, 6), basic(0xf2efe6)); pole.position.y = 0.8 * k; g.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.7 * k, 0.42 * k), basic(hex, { side: THREE.DoubleSide })); flag.geometry.translate(0.35 * k, 0, 0); flag.position.y = 1.4 * k; g.add(flag);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.6, 28), basic(hex, { transparent: true, depthWrite: false, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; ring.renderOrder = 4; g.add(ring);
    g.userData = { t: 0, flag, ring, k }; marks.push(g);
    while (marks.length > 6) drop(marks.shift());
  }
  const clearMarks = () => { while (marks.length) drop(marks.pop()); };

  const own = (opts.build && opts.build({ st, scene, camera, add, basic })) || {};
  return {
    ...st, groundAt: opts.groundAt, surfaceAt: opts.surfaceAt, setBands, markLanding, clearMarks, ready: plate.ready,
    animate(clock, dt) {
      plate.tick(clock); U.uT.value = clock % 3600;
      if (live) float.position.y = float.userData.y + Math.sin(clock * 2) * 0.08;
      for (const m of marks) { const u = m.userData; u.t += dt; const e = Math.min(1, u.t * 2.5); u.ring.scale.setScalar((1 + e * 2.5) * u.k); u.ring.material.opacity = 1 - e * 0.75; u.flag.rotation.y = Math.sin(clock * 3 + m.position.x) * 0.3; }
      own.animate && own.animate(clock, dt);
    },
  };
}
