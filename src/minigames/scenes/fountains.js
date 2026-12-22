// The Fountains: a Shape It scene (claude/brief-shape-it-scenes.md; redrawn place first, 22 December 2026,
// tools/minigames/shape-it/bake/README.md). A river left this place: it cut a bowl of banded sandstone, and the lake
// fills it. A grand hotel stands across the far end on the old river terrace (our own building), villas and a bell
// tower sit on the ledges, falls come off the rim, and everything is uplit at blue hour. You hit from a terrace cut
// into the near rock, 4 m over the water, between two fire bowls.
//
// The place is a picture with depth (src/world/plate.js), rendered once from the fixed eye. Live
// here: the lake (a planar mirror at half size, which sees the picture too, laid over the picture's own), the dancing fountains, the
// gates and hoops of water, the flames, splashes; and in the picture the falls and the terrace's rills run.
//
// Look only: the same game as the Launch Bay. A gate is two vertical streams of water and nothing else (nothing across
// the top), with a low row of small jets across the water between them, the middle fifth lit gold; a hoop is all
// water, a jet streaming up from the lake that fans out into a hoop, with a small gold hoop of water at its centre.
// Show colours (Rhys's pick): the idle jets drift through violet, magenta and teal; each gate and hoop keeps one colour.
// As the ball passes a gate its jets fire; a full shape sets off the whole lake; a ball into the lake splashes.
// The map is a lit show board top right.
//
// returns the usual scene plus ready, safeGround, voidY, splashY, splash(x, z), dress(ring, i), mapBody, mapTheme,
// mapWords, payoff(), reset(), useSfx(sfx).

import { createStage, rng, GLSL_NOISE } from '../../world/stage.js';
import { createPlate, cardBody, cardsReady } from '../../world/plate.js';
import { glowPoints, sizePoints } from './scene-bits.js';

const WY = -4;                       // the lake's surface, 4 m under the terrace
const LAKE = { x: 300, z: -565 };    // half-width and far shore
const TERR = { x: 30, z0: -4.4, z1: 22 };   // the terrace: 60 m wide, its balustrade 4.2 m in front of the ball
const SHOW = [[0.54, 0.36, 1.0], [1.0, 0.31, 0.72], [0.18, 0.89, 0.84]]; // violet, magenta, teal (sRGB)
const GATE_COLS = ['#2fe3d6', '#9a6cff', '#ff5fc0'];
const GOLD = '#ffc23d';
const REFL = 1;                      // the layer the lake's mirror sees

export function createFountains(container) {
  const st = createStage(container, {
    elev: -3, az: 196, turbidity: 2, rayleigh: 1, mie: 0.003, mieG: 0.8,
    sunColor: 0xffa070, sunInt: 0.25, exposure: 0.95, hemiSky: 0x3a4a8a, hemiGround: 0x3a2a30, hemiInt: 0.7,
    fogColor: 0x4a5a8c, fogNear: 500, fogFar: 2400, shadowBox: 30,
  });
  const { scene, renderer, sun, sunDir, camera } = st;
  st.sky.visible = false; sun.castShadow = false; scene.background = new THREE.Color(0x26325c);
  scene.add(camera);
  const R = rng(2207), lowq = st.coarse;
  const m4 = new THREE.Matrix4();
  const anims = [];
  let sfx = null;
  const refl = o => { o.traverse(c => c.layers.enable(REFL)); return o; };

  /* ---------- ground: the terrace; the lake below it stops the ball (it splashes) ---------- */
  const groundAt = (x, z) => (Math.abs(x) <= TERR.x && z >= TERR.z0 && z <= TERR.z1 ? 0 : null);
  const surfaceAt = () => 'fairway';
  const safeGround = (x, z) => groundAt(x, z) ?? WY;

  const plate = createPlate('fountains'); plate.mesh.layers.enable(REFL); scene.add(plate.mesh);

  /* ---------- the fire in the two bowls ---------- */
  {
    const g = new THREE.PlaneGeometry(1.7, 1.9); g.translate(0, 0.9, 0);
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, toneMapped: false,
      uniforms: { uT: { value: 0 }, },
      vertexShader: 'attribute float aS; varying vec2 vU; varying float vS; void main(){ vU = uv; vS = aS; vec4 b = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec3 c = cameraPosition - b.xyz; vec3 r = normalize(vec3(c.z, 0.0, -c.x)); gl_Position = projectionMatrix * viewMatrix * vec4(b.xyz + r * position.x + vec3(0.0, position.y, 0.0), 1.0); }',
      fragmentShader: `uniform float uT; varying vec2 vU; varying float vS;
        ${GLSL_NOISE}
        void main(){
          float v = vU.y, x = (vU.x - 0.5) * 2.0;
          float sway = (fb(vec2(v * 1.6 - uT * 1.5, vS * 7.0)) - 0.5) * 1.1 * v;
          float tongues = fb(vec2((x + sway) * 2.6 + vS * 5.0, v * 2.3 - uT * 2.7)), lick = fb(vec2((x + sway) * 6.5, v * 4.4 - uT * 4.6 + vS * 3.0));
          float w = 0.62 * pow(max(1.0 - v, 0.0), 0.75) * (0.55 + 0.9 * tongues);
          float d = 1.0 - abs(x + sway) / max(w, 0.01);
          float k = smoothstep(0.0, 0.75, d) * smoothstep(0.98, 0.45, v + (lick - 0.5) * 0.9) * smoothstep(0.0, 0.05, v);
          vec3 c = mix(vec3(0.85, 0.10, 0.01), mix(vec3(1.0, 0.42, 0.07), vec3(1.0, 0.86, 0.52), smoothstep(0.55, 1.0, k * (1.15 - v * 0.6))), smoothstep(0.05, 0.5, k));
          gl_FragColor = vec4(c * k, k * 0.55);
        }`,
    });
    g.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array([0.13, 0.71]), 1));
    const fire = new THREE.InstancedMesh(g, m, 2); [-1, 1].forEach((s, k) => fire.setMatrixAt(k, m4.makeTranslation(s * 5.5, 1.52, -4.15))); fire.frustumCulled = false; fire.renderOrder = 2; scene.add(fire);
    anims.push(t => { m.uniforms.uT.value = t; });
  }

  /* ---------- the lake: a dark mirror with ripples, lights stretched into streaks ---------- */
  const mirrorRT = new THREE.WebGLRenderTarget(2, 2, { encoding: THREE.sRGBEncoding });
  const mcam = camera.clone(); mcam.layers.set(REFL);
  const mVP = new THREE.Matrix4(), mirrorClip = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -WY - 0.08)];
  const waterMat = new THREE.ShaderMaterial({
    uniforms: { uRef: { value: mirrorRT.texture }, uVP: { value: mVP }, uT: { value: 0 }, uRip: { value: new THREE.Vector4(0, 0, -99, 0) }, uRip2: { value: new THREE.Vector4(0, 0, -99, 0) } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D uRef; uniform mat4 uVP; uniform float uT; uniform vec4 uRip, uRip2; varying vec3 vW;
      ${GLSL_NOISE}
      float ring(vec4 r){ float age = uT - r.z; if (age < 0.0 || age > 4.0) return 0.0; float d = length(vW.xz - r.xy); return exp(-age * 0.9) * sin(d * 1.4 - age * 9.0) * smoothstep(age * 7.0 + 2.0, age * 7.0 - 3.0, d) * smoothstep(0.0, 1.0, d); }
      void main(){
        vec3 V = normalize(cameraPosition - vW); float camD = length(cameraPosition - vW);
        vec2 p = vW.xz;
        float n1 = fb(p * vec2(0.05, 0.12) + vec2(uT * 0.05, uT * 0.03)), n2 = fb(p * vec2(0.14, 0.4) - vec2(uT * 0.11, -uT * 0.07));
        vec2 dist = vec2((n1 - 0.5) * 0.25, n2 - 0.5) * mix(0.018, 0.005, smoothstep(30.0, 500.0, camD));
        dist.x += (ring(uRip) + ring(uRip2)) * 0.02;
        vec4 cp = uVP * vec4(vW, 1.0); vec2 uv = cp.xy / cp.w * 0.5 + 0.5 + dist;
        // lights stretch into streaks down the water: a few taps along the view's vertical
        float sp = mix(0.02, 0.008, smoothstep(30.0, 500.0, camD));
        vec3 r = texture2D(uRef, uv).rgb * 0.22;
        r += (texture2D(uRef, uv + vec2(0.0, sp * 0.4)).rgb + texture2D(uRef, uv - vec2(0.0, sp * 0.4)).rgb) * 0.17;
        r += (texture2D(uRef, uv + vec2(0.0, sp)).rgb + texture2D(uRef, uv - vec2(0.0, sp)).rgb) * 0.12;
        r += (texture2D(uRef, uv + vec2(0.0, sp * 1.8)).rgb + texture2D(uRef, uv - vec2(0.0, sp * 1.8)).rgb) * 0.1;
        float fres = 0.1 + 0.9 * pow(1.0 - max(V.y, 0.0), 5.0);
        vec3 base = vec3(0.006, 0.016, 0.042); r *= 0.45 + 0.75 * r; // the dark of the water deepens the dim parts of what it mirrors and keeps the lights
        vec3 c = base + r * (0.24 + 0.66 * fres);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`,
  });
  {
    const g = new THREE.PlaneGeometry(LAKE.x * 2 + 4, -LAKE.z + 4, 1, 1); g.rotateX(-Math.PI / 2); g.translate(0, WY, LAKE.z / 2);
    const lake = new THREE.Mesh(g, waterMat); scene.add(lake);
  }
  // the mirror camera: the main one reflected in the lake's plane, its view rendered at half size before each frame
  function renderMirror() {
    const w = Math.max(2, Math.floor(renderer.domElement.width / (lowq ? 3 : 2))), h = Math.max(2, Math.floor(renderer.domElement.height / (lowq ? 3 : 2)));
    if (mirrorRT.width !== w || mirrorRT.height !== h) mirrorRT.setSize(w, h);
    camera.updateMatrixWorld();
    const cp = camera.getWorldPosition(new THREE.Vector3()), dir = camera.getWorldDirection(new THREE.Vector3());
    const tgt = cp.clone().addScaledVector(dir, 100);
    mcam.position.set(cp.x, 2 * WY - cp.y, cp.z); mcam.up.set(0, 1, 0);
    mcam.fov = camera.fov; mcam.aspect = camera.aspect; mcam.near = camera.near; mcam.far = camera.far; mcam.updateProjectionMatrix();
    mcam.lookAt(tgt.x, 2 * WY - tgt.y, tgt.z); mcam.updateMatrixWorld();
    mVP.multiplyMatrices(mcam.projectionMatrix, mcam.matrixWorldInverse);
    const prevRT = renderer.getRenderTarget(), prevClip = renderer.clippingPlanes;
    renderer.clippingPlanes = mirrorClip; // nothing under the water (the undersides of the buildings would hide them)
    renderer.setRenderTarget(mirrorRT); baseRender(scene, mcam); renderer.setRenderTarget(prevRT);
    renderer.clippingPlanes = prevClip;
  }
  // the mirror is drawn just before each frame of the main view (not on every simulation step)
  const baseRender = renderer.render.bind(renderer);
  renderer.render = (s, c) => { if (s === scene && c === camera && renderer.getRenderTarget() === null) renderMirror(); baseRender(s, c); };

  /* ---------- water jets: one shader for every jet (show jets, gate streams, the hoops' feed jets) ---------- */
  // a jet is a camera-facing quad standing on the water: a column of falling and rising droplets,
  // lit from below in its colour. Attributes per instance: aJ = [height, width, seed, kind], aC = colour, aK = kick
  // (a burst on top of the height: a hit, the finale)
  // jet.webp: a jet of droplets simulated once (bake/jet.c), sixteen moments of it side by side, that loop
  let jetDone; const jetReady = new Promise(ok => { jetDone = ok; }), jetTex = new THREE.TextureLoader().load('assets/cards/jet.webp', jetDone, undefined, jetDone); jetTex.anisotropy = 4;
  const jetGeo = new THREE.PlaneGeometry(2, 1, 1, 12); jetGeo.translate(0, 0.5, 0);
  const jetMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, toneMapped: false, side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uFin: { value: 0 }, uShow: { value: 0 }, uJ: { value: jetTex } },
    vertexShader: `attribute vec4 aJ; attribute vec3 aC; attribute vec2 aK; attribute vec2 aL; uniform float uT, uFin, uShow;
      varying vec2 vU; varying vec3 vC; varying float vH; varying float vSeed; varying float vA; varying float vK;
      void main(){
        vec3 base = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        float k = aJ.w, seed = aJ.z;
        // the height: idle jets dance (show jets), gates and hoops hold theirs; plus a kick and the finale
        float h = aJ.x;
        if (k < 0.5) { h *= 0.62 + 0.38 * sin(uT * (0.7 + seed * 0.5) + seed * 40.0 + base.x * 0.02); h = mix(h, aK.y, uFin); }
        h *= 1.0 + aK.x;
        float w = aJ.y * (1.0 + 0.06 * aK.x); // a surge lifts the water; it hardly widens it
        vec3 toC = cameraPosition - base; toC.y = 0.0; vec3 right = normalize(vec3(-toC.z, 0.0, toC.x));
        float v = position.y, u = position.x;
        float spread = k > 0.5 && k < 1.5 ? mix(0.6, 0.38, v) + 0.55 * smoothstep(0.9, 1.0, v) + 0.25 * (1.0 - smoothstep(0.0, 0.05, v)) : mix(0.35, 1.0, smoothstep(0.6, 1.0, v)) + 0.25 * (1.0 - smoothstep(0.0, 0.08, v));
        vec3 p = base + right * u * max(h * (k < 0.5 ? 0.21 : k < 1.5 ? 0.20 : 0.15), w * (k < 0.5 ? 0.85 : 0.55)) + vec3(aL.x * uFin * v * h, v * h * 1.08, aL.y * uFin * v * h); // the finale leans the rings' jets out and the crown's in
        vU = vec2(u, v); vH = h; vSeed = seed; vK = k;
        vec3 show = mix(mix(vec3(${SHOW[0].join(',')}), vec3(${SHOW[1].join(',')}), 0.5 + 0.5 * sin(uT * 0.21 + seed * 6.0 + base.x * 0.01)), vec3(${SHOW[2].join(',')}), 0.5 + 0.5 * sin(uT * 0.13 + 2.0 + base.z * 0.01));
        vC = k < 0.5 ? show : aC;
        vA = (k < 0.5 ? mix(0.75, 1.25, uFin) : 1.0) * (1.0 + 0.25 * min(aK.x, 1.2));
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `uniform float uT; uniform sampler2D uJ; varying vec2 vU; varying vec3 vC; varying float vH; varying float vSeed; varying float vA; varying float vK;
      ${GLSL_NOISE}
      void main(){
        float v = clamp(vU.y, 0.004, 0.996), x = clamp(vU.x * 0.5 + 0.5, 0.02, 0.98), fr = fract(uT / (0.62 * sqrt(max(vH, 1.0) / 9.8)) + vSeed) * 16.0, f0 = floor(fr);
        float I = mix(texture2D(uJ, vec2((x + f0) / 16.0, v)).r, texture2D(uJ, vec2((x + mod(f0 + 1.0, 16.0)) / 16.0, v)).r, fr - f0);
        float tall = step(0.5, vK) * step(vK, 1.5), m = v * vH;
        float br = fb(vec2(vU.x * 7.0 + vSeed * 9.0, m * 0.55 - uT * 7.0)) * 0.65 + fb(vec2(vU.x * 22.0, m * 1.9 - uT * 11.0 + vSeed)) * 0.45;
        I = smoothstep(0.02, 0.85, I * (0.62 + 0.95 * br));
        float base = exp(-m / (3.0 + 5.0 * tall));       // the lamp at the nozzle colours the foot; the water goes white above it
        vec3 cc = vC / max(1.0, max(vC.r, max(vC.g, vC.b))); vec3 lit = mix(mix(cc, vec3(0.93, 0.97, 1.0), 0.93 - 0.16 * v), cc * 1.25, base * 0.85) * (0.66 + 0.5 * br) * mix(1.12, 0.86, v);
        float a = clamp(I * (vK < 0.5 ? 1.7 : 0.8 + 0.3 * tall), 0.0, 1.0) * min(vA, 1.1);
        gl_FragColor = vec4(lit * a, a * 0.9);
      }`,
  });
  function jets(list) { // list: [{ x, z, h, w, seed, kind, c: [r,g,b], fin }]
    const im = new THREE.InstancedMesh(jetGeo, jetMat, list.length);
    const aJ = new Float32Array(list.length * 4), aC = new Float32Array(list.length * 3), aK = new Float32Array(list.length * 2);
    const aL = new Float32Array(list.length * 2);
    list.forEach((j, i) => { m4.makeTranslation(j.x, j.y ?? WY, j.z); im.setMatrixAt(i, m4); aJ.set([j.h, j.w, j.seed ?? R(), j.kind ?? 0], i * 4); aC.set(j.c || [1, 1, 1], i * 3); aK.set([0, j.fin ?? j.h], i * 2); aL.set(j.lean || [0, 0], i * 2); });
    const g = jetGeo.clone();
    g.setAttribute('aJ', new THREE.InstancedBufferAttribute(aJ, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(aC, 3)); g.setAttribute('aL', new THREE.InstancedBufferAttribute(aL, 2));
    const k = new THREE.InstancedBufferAttribute(aK, 2); k.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aK', k);
    im.geometry = g; im.frustumCulled = false; im.renderOrder = 3; im.userData.kick = k;
    return im;
  }
  // the show, jet for jet as the grey-box lays it out (fountains.html): an arc of 57 across the lake 330 m out, its ends
  // bowing toward you; two rings of 22, 26 m in radius, 215 m out either side; a ring of 26 round the centre jet
  // 430 m out. Idle 7 to 17 m. The finale: the arc 62 to 96 m, the rings 40 m leaning out, the crown 46 m leaning in,
  // the centre jet 128 m, and four more (86 m in the rings' middles, 104 m either side of the crown)
  const SHOWJ = [];
  {
    for (let i = 0, x = -196; x <= 196; x += 7, i++) SHOWJ.push({ x, z: -330 + 0.0022 * x * x, h: 9 + 8 * Math.sin(i * 0.5) ** 2, w: 2.6, fin: 62 + 34 * Math.abs(Math.sin(i * 0.42)), grp: 0 });
    for (const cx of [-118, 118]) for (let i = 0; i < 22; i++) { const a = i * 0.2856, x = cx + Math.cos(a) * 26, z = -215 + Math.sin(a) * 26; SHOWJ.push({ x, z, h: 7, w: 2.3, fin: 40, lean: [(x - cx) / 60, (z + 215) / 60], grp: 1 }); }
    for (let i = 0; i < 26; i++) { const a = i * 0.2417, x = Math.cos(a) * 34, z = -430 + Math.sin(a) * 34; SHOWJ.push({ x, z, h: 9, w: 2.6, fin: 46, lean: [-x / 90, -(z + 430) / 90], grp: 2 }); }
    SHOWJ.push({ x: 0, z: -430, h: 0.01, w: 3.2, fin: 128, grp: 3 }); // the centre jet: only in the finale
    for (const x of [-118, 118]) SHOWJ.push({ x, z: -215, h: 0.01, w: 2.8, fin: 86, grp: 3 });
    for (const x of [-60, 60]) SHOWJ.push({ x, z: -372, h: 0.01, w: 3, fin: 104, grp: 3 });
    for (const j of SHOWJ) { j.x *= j.grp === 2 ? 0.9 : 0.6; j.h *= 1.15; } // drawn in to fit this lake, whose sides are rock
    for (const j of SHOWJ) if (Math.abs(j.x) < 20 && j.z > -200) j.h = 0.01; // never idle on the line
  }
  const showJets = jets(SHOWJ); scene.add(refl(showJets));
  // foam where each jet meets the water (a soft glow pool in its colour)
  const foam = glowPoints(SHOWJ.filter(j => j.h > 1).map(j => ({ p: [j.x, WY + 0.3, j.z], c: 0x9fb8ff, s: 7, k: 0.35 })), { size: 1 });
  scene.add(refl(foam)); anims.push(() => sizePoints(foam, camera, renderer));

  /* ---------- the gates and hoops, all water ---------- */
  const col3 = hex => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  // a hoop of water: a flat band round the circle, droplets streaming round it, breaking up at its edges, its colour
  // from the lamp in the feed jet below and white where the water is thick
  const hoopMat = (hex, k = 1) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, toneMapped: false, side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(hex) }, uA: { value: k }, uR: { value: new THREE.Vector2(1, 0.1) } },
    vertexShader: 'varying vec2 vQ; void main(){ vQ = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT, uA; uniform vec3 uC; uniform vec2 uR; varying vec2 vQ;
      ${GLSL_NOISE}
      void main(){
        float r = length(vQ), a = atan(vQ.x, -vQ.y), e = (r - uR.x) / uR.y; // a: 0 at the bottom, where the water comes in, round both ways to the top
        float s = abs(a) * uR.x;
        float br = fb(vec2(s * 0.9 - uT * 9.0, e * 2.2 + step(0.0, a) * 9.0)) * 0.6 + fb(vec2(s * 3.1 - uT * 13.0, e * 6.0)) * 0.5;
        float wob = (fb(vec2(s * 0.35 - uT * 3.0, 3.0)) - 0.5) * 0.7;
        float body = 1.0 - smoothstep(0.12, 1.0, abs(e + wob) + 0.35 * (1.0 - br) * abs(a) / 3.1416);
        float I = clamp(body * (0.55 + 0.95 * br), 0.0, 1.0);
        vec3 c = mix(uC * 1.1, vec3(0.95, 0.98, 1.0), 0.3 + smoothstep(0.2, 0.7, I) * 0.6) * (0.72 + 0.5 * br);
        float g = I * min(1.0, uA); gl_FragColor = vec4(c * g * max(1.0, uA * 0.75), g * 0.85);
      }`,
  });
  const band = (r, w, m) => { m.uniforms.uR.value.set(r, w); return new THREE.Mesh(new THREE.RingGeometry(Math.max(0.01, r - w * 1.4), r + w * 1.4, 96, 1), m); };
  let gates = [];
  function dress(rg, i) {
    const group = new THREE.Group(), colour = GATE_COLS[i % 3], C = col3(colour), G = col3(GOLD), W = col3('#ffe2a8');
    const disp = [], mats = [];
    // a hit sends a surge up the jets: each jet's top rises and falls back like thrown water (a parabola over
    // 2·sqrt(2·lift/g)), the low row firing outward from where the ball went through, the two tall streams together.
    // A miss lets the pressure drain away over half a second and the jets flutter low.
    let kickT = -1, kickK = 0, kickX = 0, miss = false, missT = 0;
    const jx = [], lift = []; // each jet's place along the gate and how far a full surge lifts it (metres)
    const o = { group, mapColor: colour, burst: { c1: 0xffffff, c2: new THREE.Color(colour).getHex() } };
    if (rg.kind === 'gate') {
      group.position.set(rg.c[0], 0, rg.c[2]); group.rotation.y = Math.atan2(rg.n[0], rg.n[2]);
      const Hs = Math.max(38, Math.min(52, rg.top + 6 - WY));
      const sw = 2.6 + rg.dist * 0.016, list = [{ x: -rg.r, z: 0, h: Hs, w: sw, kind: 1, c: C, y: WY }, { x: rg.r, z: 0, h: Hs, w: sw, kind: 1, c: C, y: WY }];
      const n = Math.max(7, Math.round(rg.r * 2 / 1.1));
      for (let k = 0; k <= n; k++) { const x = -rg.r + (k / n) * 2 * rg.r; const gold = Math.abs(x) <= rg.perfect + 0.01; list.push({ x, z: 0, h: gold ? 3.4 : 1.7, w: gold ? 1.0 : 0.8, kind: 2, c: gold ? G : W, y: WY }); }
      const im = jets(list); group.add(im); disp.push(im.geometry); o.im = im; o.n = list.length;
      list.forEach((j, n) => { jx.push(j.x); lift.push(n < 2 ? 0.22 * j.h : j.h > 3 ? 6.5 : 3.8); });
      // the streams' foam on the water
      const fp = glowPoints([{ p: [-rg.r, WY + 0.4, 0], c: colour, s: 9, k: 0.55 }, { p: [rg.r, WY + 0.4, 0], c: colour, s: 9, k: 0.55 }], { size: 1 });
      group.add(fp); disp.push(fp.geometry, fp.material); o.fp = fp;
    } else {
      group.position.set(...rg.c);
      const n = new THREE.Vector3(...rg.n), hoop = new THREE.Group(); hoop.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); group.add(hoop);
      const tube = Math.max(0.35, rg.r * 0.09);
      const m1 = hoopMat(colour, 1), m2 = hoopMat(GOLD, 1.2); mats.push(m1, m2);
      const outer = band(rg.r, tube * 2.6, m1), inner = band(rg.perfect, tube * 1.1, m2);
      outer.renderOrder = inner.renderOrder = 4; hoop.add(outer, inner); disp.push(outer.geometry, inner.geometry);
      // the jet that feeds it: from the lake up to the hoop's lowest point, fanning out into the hoop
      const down = new THREE.Vector3(0, -1, 0).addScaledVector(n, n.y).normalize(), bot = down.multiplyScalar(rg.r);
      const im = jets([{ x: bot.x, z: bot.z, h: rg.c[1] + bot.y - WY + tube, w: 1.1 + rg.r * 0.05, kind: 1, c: C, y: WY - rg.c[1] }]);
      group.add(im); disp.push(im.geometry); o.im = im; o.n = 1; jx.push(0); lift.push(0); // its feed jet stays at the hoop
      // droplets falling from the hoop
      const drops = []; for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2; drops.push({ p: [0, 0, 0], a, c: colour, s: 0.6, k: 0.8 }); }
      const dp = glowPoints(drops, { size: 1 }); group.add(dp); disp.push(dp.geometry, dp.material);
      o.hoop = hoop; o.dp = dp; o.drops = drops; o.m1 = m1; o.m2 = m2;
    }
    refl(group);
    Object.assign(o, {
      hit(perfect, at) {
        kickT = 0; kickK = perfect ? 1.0 : 0.65;
        kickX = at && rg.kind === 'gate' ? group.worldToLocal(new THREE.Vector3(...at)).x : 0;
        if (o.m1) o.m1.uniforms.uA.value = perfect ? 2.2 : 1.8; // a hoop flares instead
        if (o.m2 && perfect) o.m2.uniforms.uA.value = 3;
        if (sfx) { sfx.noise(0.7, 2400, 0.08); sfx.noise(0.5, 700, 0.06, 0.05); }
      },
      miss() { miss = true; if (o.m1) o.m1.uniforms.uA.value = 0.35; },
      finale() { kickT = 0; kickK = 1.3; kickX = 0; },
      tick(dt, t) {
        for (const m of mats) m.uniforms.uT.value = t;
        if (o.m2) o.m2.uniforms.uA.value = Math.max(1.2, o.m2.uniforms.uA.value - dt * 2);
        if (o.m1 && !miss) o.m1.uniforms.uA.value = Math.max(1, o.m1.uniforms.uA.value - dt * 1.5);
        const k = o.im.userData.kick, G = 15; // a little more than gravity: snappier than real water, still a throw
        if (kickT >= 0) { kickT += dt; if (kickT > 5) kickT = -1; }
        if (miss) missT += dt;
        // the miss: the pressure drains over half a second, then a slow, uneven flutter a few per cent deep
        const mu = Math.min(1, missT / 0.5), drain = miss ? -0.45 * mu * mu * (3 - 2 * mu) : 0;
        for (let j = 0; j < o.n; j++) {
          const h0 = o.im.geometry.attributes.aJ.getX(j);
          let up = 0;
          if (kickT >= 0 && lift[j] > 0) {
            const L = lift[j] * kickK, Tp = Math.sqrt(2 * L / G), delay = j < 2 ? 0 : Math.abs(jx[j] - kickX) / 16;
            const u = (kickT - delay) / Tp;
            if (u > 0 && u < 2) up = L * (2 * u - u * u) / h0;
          }
          const flutter = miss ? (0.035 * Math.sin(t * 2.3 + j * 1.7) + 0.02 * Math.sin(t * 3.7 + j * 0.9)) * mu : 0;
          k.setX(j, up + drain + flutter);
        }
        k.needsUpdate = true;
        if (o.dp) { // droplets slide off the hoop and fall
          const pa = o.dp.geometry.attributes.position, r = rg.r;
          o.drops.forEach((d, j) => { const life = (t * 0.6 + j * 0.37) % 1, v = new THREE.Vector3(Math.cos(d.a) * r, Math.sin(d.a) * r, 0).applyQuaternion(o.hoop.quaternion); pa.setXYZ(j, v.x, v.y - life * life * 9, v.z); });
          pa.needsUpdate = true; sizePoints(o.dp, camera, renderer);
        }
        if (o.fp) sizePoints(o.fp, camera, renderer);
      },
      dispose() { for (const d of disp) d.dispose(); for (const m of mats) m.dispose(); },
    });
    gates.push(o);
    return o;
  }

  /* ---------- a ball into the lake splashes; the finale sets off the whole lake ---------- */
  const splashes = [];
  function splash(x, z) {
    const N = 60, list = []; for (let k = 0; k < N; k++) list.push({ p: [x, WY, z], c: 0xdfe8ff, s: 0.5 + R() * 0.6, k: 0.9 });
    const pts = glowPoints(list, { size: 1 }); scene.add(refl(pts));
    splashes.push({ pts, t: 0, v: list.map(() => [(R() - 0.5) * 6, 5 + R() * 9, (R() - 0.5) * 6]), x, z });
    const U = waterMat.uniforms; U.uRip2.value.copy(U.uRip.value); U.uRip.value.set(x, z, U.uT.value, 0);
    if (sfx) sfx.noise(0.5, 1400, 0.09);
  }
  anims.push((t, dt) => {
    for (let s = splashes.length - 1; s >= 0; s--) {
      const S = splashes[s]; S.t += dt; const pa = S.pts.geometry.attributes.position;
      S.v.forEach((v, k) => { v[1] -= 18 * dt; pa.setXYZ(k, pa.getX(k) + v[0] * dt, Math.max(WY, pa.getY(k) + v[1] * dt), pa.getZ(k) + v[2] * dt); });
      pa.needsUpdate = true; S.pts.material.uniforms.uOp.value = Math.max(0, 1 - S.t / 1.6); sizePoints(S.pts, camera, renderer);
      if (S.t > 1.7) { scene.remove(S.pts); S.pts.geometry.dispose(); S.pts.material.dispose(); splashes.splice(s, 1); }
    }
  });
  let fin = -1;
  function payoff() {
    fin = 0; for (const o of gates) o.finale && o.finale();
    if (sfx) { sfx.noise(2.6, 1800, 0.09); sfx.noise(3.2, 300, 0.12, 0.1); [392, 523, 659, 784].forEach((f, i) => sfx.tone(f, { t: 0.15 + i * 0.12, len: 1.6, vol: 0.05, type: 'triangle' })); }
  }
  anims.push((t, dt) => {
    let F = 0;
    if (fin >= 0) { fin += dt; F = fin < 1.4 ? fin / 1.4 : fin < 5.4 ? 1 : Math.max(0, 1 - (fin - 5.4) / 2.2); F = F * F * (3 - 2 * F); if (fin > 7.6) fin = -1; }
    jetMat.uniforms.uFin.value = F;
  });
  function aimShadows() { }
  let lastT = 0;
  return {
    ...st, groundAt, surfaceAt, safeGround, aimShadows, voidY: WY, splashY: WY, guideColor: 0xffffff,
    dress, mapBody: cardBody('board', [-0.5, 0.5, -0.66, 1.1], 0.702, 1), payoff, splash, plate, ready: Promise.all([plate.ready, jetReady, cardsReady()]),
    mapTheme: { bg: '#0d0710', grid: 'rgba(255,190,120,0.06)', band: 'rgba(255,170,90,0.18)', head: '#ffd9a0', accent: '#ffd257', line: '255,190,130', gateColor: '#8fe3ff', label: 'rgba(255,214,170,0.85)' },
    mapWords: { head: "TONIGHT'S SHOW", short: 'SHOW', ready: 'SHOW READY', flight: 'IN THE AIR', gate: 'GATE', clear: 'CLEAR', perfectAll: 'PERFECT SHOW', all: 'FULL SHOW · ALL GATES', some: 'OF 3 GATES', off: 'MISSED CUE' },
    useSfx(s) { sfx = s; },
    reset() { gates = gates.filter(o => o.group.parent); },
    animate(t) {
      const dt = Math.max(0, Math.min(0.1, t - lastT)); lastT = t;
      plate.tick(t); jetMat.uniforms.uT.value = t; waterMat.uniforms.uT.value = t;
      for (const f of anims) f(t, dt);
      gates = gates.filter(o => o.group.parent);
    },
  };
}
