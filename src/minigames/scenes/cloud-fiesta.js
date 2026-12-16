// Cloud Fiesta: a Shape It scene (claude/brief-shape-it-scenes.md, Rhys's picks of 14-15 December 2026; art brief
// tools/minigames/shape-it-cloud-fiesta-art-brief.md). A balloon fiesta held above the weather: you hit from a wooden
// deck slung under one giant balloon, nothing but sky below; a canyon of towering cumulus runs either side of a clear
// lane over a sea of cloud to one huge tower at the far end, with balloons at every depth.
//
// Look only: the same game as the Launch Bay. The gates are a rope of pennants between two balloons with a weighted
// streamer hanging at each side (fly between the streamers; the gold pennants are the perfect band); the rings are a
// hoop hanging under one balloon with a gold inner hoop. The blimp's side screen is the flight plan, holding station
// just off the top right. A full shape: a biplane flies your line trailing smoke and the gate balloons fire their
// burners and climb away.
//
// returns the usual scene { renderer, scene, camera, sunDir, groundAt, surfaceAt, aimShadows, animate } plus
// safeGround, voidY, dress(ring, i), mapBody, mapTheme, mapWords, payoff({ pts }), reset(), useSfx(sfx).

import { createStage, rng, GLSL_NOISE } from '../../world/stage.js';
import { mergeGeos, tint, place, between, glowTex, glowPoints, sizePoints, hittingMat } from './scene-bits.js';

const SEA_Y = -105;            // the cloud sea's tops, metres below the deck
const DECK = { x: 10, z0: -2, z1: 13 };
const FIESTA = ['#e0412f', '#f2a521', '#2e7fd8', '#2fae6a', '#7a3fb8', '#f4f1ea', '#e8618c', '#1fb3b0'];
const GOLD = 0xffc23d;

export function createCloudFiesta(container) {
  const st = createStage(container, {
    elev: 51, az: 302, turbidity: 2.4, rayleigh: 1.25, mie: 0.004, mieG: 0.8,
    sunColor: 0xfff3e0, sunInt: 2.5, exposure: 0.74, hemiSky: 0xbdd5f2, hemiGround: 0xdfe7f1, hemiInt: 0.62,
    fogColor: 0xc9dcef, fogNear: 700, fogFar: 11000, shadowBox: 24,
  });
  const { scene, renderer, sun, sunDir, camera } = st;
  scene.add(camera); // the blimp (the map) rides with the camera
  const R = rng(7319), lowq = st.coarse;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), ps = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  const lin = hex => new THREE.Color(hex).convertSRGBToLinear();
  const anims = [];
  let sfx = null;

  /* ---------- ground: the deck, open sky everywhere else ---------- */
  const groundAt = (x, z) => (Math.abs(x) <= DECK.x && z >= DECK.z0 && z <= DECK.z1 ? 0 : null);
  const surfaceAt = () => 'fairway';
  const safeGround = (x, z) => groundAt(x, z) ?? -400;

  /* ---------- the clouds: one shader for every puff (towers and the sea's lumps) ---------- */
  const HAZE = lin(0xd6e4f3), TOP = lin(0xfff8ec).multiplyScalar(2.0), SHADE = lin(0xd3ddec).multiplyScalar(1.14), SKY = lin(0x9cc0ea);
  const puffMat = new THREE.ShaderMaterial({
    uniforms: { uSun: { value: sunDir.clone() }, uHaze: { value: HAZE }, uTop: { value: TOP }, uShade: { value: SHADE }, uSky: { value: SKY }, uT: { value: 0 } },
    vertexShader: `attribute float aSun; attribute float aAO; attribute float aSeed;
      varying vec3 vN; varying vec3 vW; varying float vSun; varying float vAO; varying float vSeed;
      void main(){
        vec3 p = position;
        float l = sin(p.x * 4.1 + aSeed * 6.0) * sin(p.y * 3.7 + aSeed * 3.0) * sin(p.z * 4.3 + aSeed * 9.0);
        p *= 1.0 + 0.05 * l;
        vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
        vW = w.xyz; vN = normalize(mat3(modelMatrix) * (normal / sc)); vSun = aSun; vAO = aAO; vSeed = aSeed;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `uniform vec3 uSun, uHaze, uTop, uShade, uSky; uniform float uT;
      varying vec3 vN; varying vec3 vW; varying float vSun; varying float vAO; varying float vSeed;
      ${GLSL_NOISE}
      void main(){
        vec3 N = normalize(vN);
        vec3 q = vW * 0.022 + vSeed * 7.0;
        N = normalize(N + 0.3 * (vec3(fb(q.yz), fb(q.xz + 3.1), fb(q.xy + 7.7)) - 0.5));
        float ndl = dot(N, uSun);
        float lit = max(clamp(ndl * 0.85 + 0.2, 0.0, 1.0) * min(vSun, 1.0), vSun - 1.0); // vSun over 1: a lump of the sea, never in deep shade
        vec3 V = normalize(cameraPosition - vW);
        vec3 c = mix(uShade, uTop, smoothstep(0.05, 0.8, lit));
        c += uSky * (0.12 + 0.16 * N.y);
        c *= mix(0.74, 1.0, vAO);
        c *= mix(0.7, 1.0, smoothstep(${SEA_Y.toFixed(1)}, 20.0, vW.y));
        float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
        c += uTop * rim * 0.22 * (0.4 + 0.6 * vSun);
        float d = length(vW - cameraPosition);
        c = mix(c, uHaze * 1.12, 0.9 * (1.0 - exp(-d / 3400.0)));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`,
  });
  // a cloud is many overlapping puffs; each gets how much sun reaches it (a march toward the sun through its
  // neighbours) and how tucked in it is (creases and the underside go darker)
  const puffs = { near: [], mid: [], far: [] };
  function cloud(list, set) {
    const n = list.length;
    for (let i = 0; i < n; i++) {
      const a = list[i]; let occ = 0, nb = 0;
      const sx = a.x + sunDir.x * a.r * 0.7, sy = a.y + sunDir.y * a.r * 0.7, sz = a.z + sunDir.z * a.r * 0.7;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const b = list[j], dx = b.x - sx, dy = b.y - sy, dz = b.z - sz;
        const along = dx * sunDir.x + dy * sunDir.y + dz * sunDir.z;
        if (along > 0) { const perp2 = dx * dx + dy * dy + dz * dz - along * along; if (perp2 < (b.r * 0.95) ** 2) occ += 1 - Math.sqrt(perp2) / (b.r * 0.95); }
        const d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
        if (d < (a.r + b.r) * 0.8) nb++;
      }
      a.sun = Math.max(0.3, Math.exp(-0.65 * occ));
      a.ao = Math.max(0, Math.min(1, 1.15 - nb * 0.07)) * (0.55 + 0.45 * Math.min(1, (a.y - SEA_Y) / Math.max(60, a.top - SEA_Y) * 1.6));
      (set || puffs.near).push(a);
    }
  }
  // a tower of cumulus in the grey-box's shape (clouds.html tower(): wide where it rises out of the sea, narrowing to
  // a cauliflower top at `top` metres above the deck), sculpted with a few turrets; puffs only on the side you see
  function tower(cx, cz, R0, top, seed) {
    const r = rng(seed), list = [], H = top - SEA_Y;
    const cols = [{ x: cx, z: cz, r: R0, h: H }];
    const k = 2 + Math.floor(r() * 2);
    for (let i = 0; i < k; i++) { const a = r() * 6.28, d = R0 * (0.4 + r() * 0.35); cols.push({ x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d, r: R0 * (0.5 + r() * 0.25), h: H * (0.55 + r() * 0.35) }); }
    const view = Math.atan2(-cz, -cx); // the side of the tower that faces the tee
    for (const c of cols) {
      const pr0 = c.r * 0.82;
      for (let y = SEA_Y + 15; y < SEA_Y + c.h - pr0 * 0.4; y += pr0 * 0.74) {
        const f = (y - SEA_Y) / c.h, rr = c.r * (0.45 + 0.75 * Math.sqrt(Math.max(1 - f, 0.02))) * (1 + 0.08 * Math.sin(f * 9 + seed));
        const pr1 = Math.max(pr0 * 0.55, rr * 0.62);
        const n = Math.max(4, Math.ceil(2 * Math.PI * rr / (pr1 * 1.2)));
        const off = r() * 6.28;
        for (let i = 0; i < n; i++) {
          const a = off + i / n * 6.28 + (r() - 0.5) * 0.3, pr = pr1 * (0.8 + r() * 0.45);
          if (Math.cos(a - view) < -0.35) continue; // its back: never seen
          list.push({ x: c.x + Math.cos(a) * (rr - pr * 0.5), y: y + (r() - 0.5) * pr1 * 0.3, z: c.z + Math.sin(a) * (rr - pr * 0.5), r: pr, top: SEA_Y + H, seed: r() });
        }
      }
      // the cap: domes of shrinking puffs
      const ty = SEA_Y + c.h;
      for (let i = 0; i < 6; i++) {
        const a = r() * 6.28, d = r() * c.r * 0.5, pr = c.r * (0.3 + r() * 0.22);
        list.push({ x: c.x + Math.cos(a) * d, y: ty - pr * (0.3 + r() * 0.4) - d * 0.3, z: c.z + Math.sin(a) * d, r: pr, top: SEA_Y + H, seed: r() });
      }
    }
    return list;
  }
  // the canyon, tower for tower as the grey-box lays it out (clouds.html: [x, z, top above the deck, radius]): towers
  // 70 to 700 m tall either side of a clear lane, none within 200 yd of the line, the great tower 2.7 km out
  {
    const GREY = [[-400, -200, 90, 90], [-430, -520, 250, 130], [-300, -860, 170, 105], [-480, -1050, 470, 190], [-300, -1500, 300, 150], [-700, -500, 380, 170], [-820, -1700, 620, 260],
      [420, -300, 70, 85], [470, -640, 220, 135], [310, -1000, 150, 100], [520, -1250, 430, 185], [330, -1750, 280, 150], [760, -700, 360, 170], [900, -1900, 560, 250],
      [-60, -2700, 700, 330], [260, -3100, 520, 260], [-460, -3000, 480, 240], [-200, 130, 40, 60], [230, 110, 30, 55]];
    const T = GREY.map(([x, z, top, r0]) => [x, z, r0, top]);
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) T.push([side * (1500 + R() * 1300), -1900 - R() * 2300, 200 + R() * 140, 380 + R() * 300]); // far banks out past the canyon
    T.forEach(([x, z, R0, top], i) => {
      const dist = Math.hypot(x, z), far = dist > 1400 || z > 0, mid = dist > 760;
      const list = tower(x, z, R0 * (lowq && far ? 1.15 : 1), top, 101 + i * 17);
      cloud(list, far ? puffs.far : mid ? puffs.mid : puffs.near);
    });
    // the cloud sea as the grey-box builds it: a floor of flattened puffs about 105 m down (their tops 35 to 75 m
    // under the deck), every 95 m near the canyon and every 190 m (bigger) further out, to the horizon
    const lump = (x, z, r, set) => set.push({ x, y: SEA_Y + (R() - 0.47) * 30, z, r, top: SEA_Y + 60, seed: R(), flat: 0.42, sun: 1.55 + R() * 0.15, ao: 0.9 + R() * 0.1 });
    const NEAR = { x: 1300, z0: 450, z1: -1650 };
    for (let x = -NEAR.x; x <= NEAR.x; x += 95) for (let z = NEAR.z0; z >= NEAR.z1; z -= 95) {
      const X = x + (R() - 0.5) * 90, Z = z + (R() - 0.5) * 90, d = Math.hypot(X, Z);
      lump(X, Z, 85 + R() * 50, d < 420 && Z < 60 ? puffs.near : puffs.mid);
    }
    for (let x = -2700; x <= 2700; x += 190) for (let z = 500; z >= -4400; z -= 190) {
      if (Math.abs(x) < NEAR.x - 60 && z < NEAR.z0 && z > NEAR.z1 + 60) continue;
      lump(x + (R() - 0.5) * 170, z + (R() - 0.5) * 170, 170 + R() * 100, puffs.far);
    }
  }
  function puffMesh(list, detail) {
    const geo = new THREE.IcosahedronGeometry(1, detail);
    const mesh = new THREE.InstancedMesh(geo, puffMat, list.length);
    const aSun = new Float32Array(list.length), aAO = new Float32Array(list.length), aSeed = new Float32Array(list.length);
    list.forEach((a, i) => {
      m4.compose(ps.set(a.x, a.y, a.z), q.identity(), sc.set(a.r, a.r * (a.flat || 1), a.r)); mesh.setMatrixAt(i, m4);
      aSun[i] = a.sun; aAO[i] = a.ao; aSeed[i] = a.seed;
    });
    geo.setAttribute('aSun', new THREE.InstancedBufferAttribute(aSun, 1)); geo.setAttribute('aAO', new THREE.InstancedBufferAttribute(aAO, 1)); geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(aSeed, 1));
    mesh.frustumCulled = false; scene.add(mesh); return mesh;
  }
  puffMesh(puffs.near, 2); // the nearest towers smoother, the rest coarser
  puffMesh(puffs.mid, 1);
  puffMesh(puffs.far, 1);

  // the cloud sea: one wide sheet, lit lumps from noise, going pale into the haze
  {
    const g = new THREE.CircleGeometry(24000, 72); g.rotateX(-Math.PI / 2);
    const sea = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { uSun: { value: sunDir.clone() }, uHaze: { value: HAZE }, uTop: { value: TOP }, uShade: { value: SHADE }, uT: { value: 0 } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform vec3 uSun, uHaze, uTop, uShade; uniform float uT; varying vec3 vW;
        ${GLSL_NOISE}
        float hgt(vec2 p){ return fb(p * 0.0035 + vec2(uT * 0.0004, 0.0)) * 0.75 + fb(p * 0.012 + 5.0) * 0.25; }
        void main(){
          vec2 p = vW.xz; float e = 6.0;
          float h0 = hgt(p), hx = hgt(p + vec2(e, 0.0)), hz = hgt(p + vec2(0.0, e));
          vec3 N = normalize(vec3((h0 - hx) * 12.0, 1.0, (h0 - hz) * 12.0));
          float lit = clamp((dot(N, uSun) + 0.3) / 1.3, 0.0, 1.0);
          vec3 c = mix(uShade * 1.25, uTop * 0.92, smoothstep(0.2, 0.9, lit)) * mix(0.95, 1.02, h0);
          float d = length(vW - cameraPosition);
          c = mix(c, uHaze * 1.12, 0.92 * (1.0 - exp(-d / 2400.0)));
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }` }));
    sea.position.y = SEA_Y - 10; scene.add(sea);
    anims.push(t => { sea.material.uniforms.uT.value = t; });
  }
  // wisps drifting past below and beside the deck (soft sheets, kept off the line)
  {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
    for (let i = 0; i < 26; i++) { const x = 20 + Math.random() * 88, y = 40 + Math.random() * 48, r = 14 + Math.random() * 26; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.32)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
    const tex = new THREE.CanvasTexture(cv);
    const mat = new THREE.SpriteMaterial({ map: tex, color: 0xffffff, transparent: true, depthWrite: false, opacity: 0.62, toneMapped: false });
    const wisps = [];
    for (let i = 0; i < 9; i++) {
      const s = new THREE.Sprite(mat); const side = i % 2 ? 1 : -1;
      const w = { s, x: side * (40 + R() * 90), y: -12 - R() * 40, z: -60 - R() * 700, v: 2 + R() * 3, k: 60 + R() * 90 };
      s.scale.set(w.k, w.k * 0.42, 1); scene.add(s); wisps.push(w);
    }
    anims.push((t, dt) => { for (const w of wisps) { w.z += w.v * dt; if (w.z > 40) w.z = -760; w.s.position.set(w.x, w.y, w.z); } });
  }

  /* ---------- the deck: oak planks, a toe board, rope rails and netting, cables up to the giant balloon ---------- */
  const timber = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0 });
  timber.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;' + GLSL_NOISE)
      .replace('#include <map_fragment>', `
vec3 p = vWPos; float pw = 0.22; float k = floor(p.x / pw);
float gap = smoothstep(0.42, 0.5, abs(fract(p.x / pw) - 0.5));
float plank = h21(vec2(k, 3.0));
float endJ = smoothstep(0.485, 0.5, abs(fract((p.z + plank * 3.7) / 3.6) - 0.5));
float grain = fb(vec2(p.x * 9.0, p.z * 0.35 + k * 5.0));
vec3 c = mix(lin(vec3(0.50, 0.40, 0.30)), lin(vec3(0.66, 0.56, 0.44)), plank * 0.7 + grain * 0.3);
c *= 0.85 + 0.25 * fb(p.xz * 0.6 + 2.0);
c = mix(c, lin(vec3(0.62, 0.6, 0.56)), smoothstep(0.55, 0.85, fb(p.xz * 0.3)) * 0.35);  // sun-bleached
c *= 1.0 - 0.75 * max(gap, endJ);
diffuseColor.rgb *= c;`);
  };
  const deckG = new THREE.BoxGeometry(DECK.x * 2, 0.36, DECK.z1 - DECK.z0); deckG.translate(0, -0.18, (DECK.z0 + DECK.z1) / 2);
  const deck = new THREE.Mesh(deckG, timber); deck.receiveShadow = true; scene.add(deck);
  { const m = hittingMat(1.6); m.position.z = 0.15; scene.add(m); } // the grey-box's green square: a 1.6 m mat (3.2 m filled the game's closer view)
  {
    const wood = [], steel = [], rope = [];
    // the toe board across the open front, and the deck's framing under its edges
    wood.push(tint(place(new THREE.BoxGeometry(DECK.x * 2, 0.2, 0.09), { p: [0, 0.1, DECK.z0 + 0.05] }), 0x8a6340));
    wood.push(tint(place(new THREE.BoxGeometry(DECK.x * 2 + 0.3, 0.42, 0.3), { p: [0, -0.5, DECK.z0 + 0.1] }), 0x5e4128));
    for (const x of [-DECK.x, DECK.x]) wood.push(tint(place(new THREE.BoxGeometry(0.3, 0.42, DECK.z1 - DECK.z0), { p: [x, -0.5, (DECK.z0 + DECK.z1) / 2] }), 0x5e4128));
    // posts and rope rails along both sides and the back
    const posts = [];
    for (let z = DECK.z0 + 0.15; z <= DECK.z1; z += 2.5) for (const x of [-DECK.x + 0.12, DECK.x - 0.12]) posts.push([x, z]);
    for (let x = -DECK.x + 2.5; x < DECK.x; x += 2.5) posts.push([x, DECK.z1 - 0.12]);
    for (const [x, z] of posts) wood.push(tint(place(new THREE.BoxGeometry(0.16, 1.15, 0.16), { p: [x, 0.57, z] }), 0x6f4f32));
    // a timber top rail (the grey-box's), a rope rail under it
    for (const x of [-DECK.x + 0.12, DECK.x - 0.12]) wood.push(tint(place(new THREE.BoxGeometry(0.24, 0.2, DECK.z1 - DECK.z0), { p: [x, 1.15, (DECK.z0 + DECK.z1) / 2] }), 0x7b5a3a));
    wood.push(tint(place(new THREE.BoxGeometry(DECK.x * 2, 0.2, 0.24), { p: [0, 1.15, DECK.z1 - 0.12] }), 0x7b5a3a));
    for (const x of [-DECK.x + 0.12, DECK.x - 0.12]) rope.push(between([x, 0.6, DECK.z0 + 0.15], [x, 0.6, DECK.z1 - 0.12], 0.035));
    rope.push(between([-DECK.x + 0.12, 0.6, DECK.z1 - 0.12], [DECK.x - 0.12, 0.6, DECK.z1 - 0.12], 0.035));
    // the cables: from the deck's corners and sides up to the load ring under the giant balloon
    const ring = [0, 34, 5.5];
    for (const [x, z] of [[-DECK.x, DECK.z0], [DECK.x, DECK.z0], [-DECK.x, DECK.z1], [DECK.x, DECK.z1], [-DECK.x, 5.5], [DECK.x, 5.5]]) steel.push(between([x * 0.98, 1.15, z], ring, 0.03, 0.03, 5));
    for (const x of [-DECK.x, DECK.x]) for (const z of [DECK.z0, DECK.z1]) steel.push(tint(place(new THREE.BoxGeometry(0.34, 0.5, 0.34), { p: [x * 0.98, 1.0, z] }), 0x3b3e44));
    // sandbags hung on the toe board and the rails, a coil of rope, a crate of spare pennants
    for (const [x, z] of [[-3.4, DECK.z0 - 0.12], [3.6, DECK.z0 - 0.12], [-7.5, DECK.z0 - 0.12], [7.2, DECK.z0 - 0.12]]) wood.push(tint(place(new THREE.SphereGeometry(0.28, 10, 8), { p: [x, -0.18, z], s: [1, 1.35, 0.8] }), 0xb9a27a));
    for (let z = DECK.z0 + 1.5; z < DECK.z1; z += 3.1) for (const x of [-DECK.x - 0.18, DECK.x + 0.18]) wood.push(tint(place(new THREE.SphereGeometry(0.28, 10, 8), { p: [x, 0.25, z], s: [0.8, 1.35, 1] }), 0xb9a27a));
    rope.push(place(new THREE.TorusGeometry(0.3, 0.06, 6, 18), { p: [-4.6, 0.06, DECK.z0 + 2.4], r: [Math.PI / 2, 0, 0] }), place(new THREE.TorusGeometry(0.24, 0.06, 6, 16), { p: [-4.62, 0.17, DECK.z0 + 2.38], r: [Math.PI / 2, 0, 0] }));
    const mw = new THREE.Mesh(mergeGeos(wood, { color: true }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }));
    const ms = new THREE.Mesh(mergeGeos(steel, { color: true }), new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x9aa1aa, metalness: 0.7, roughness: 0.4 }));
    const mr = new THREE.Mesh(mergeGeos(rope), new THREE.MeshStandardMaterial({ color: 0xd8c49a, roughness: 0.9 }));
    for (const m of [mw, ms, mr]) { m.castShadow = m.receiveShadow = true; scene.add(m); }
    // rope netting down the side rails
    const nc = document.createElement('canvas'); nc.width = nc.height = 64; const ng = nc.getContext('2d');
    ng.strokeStyle = '#d8c49a'; ng.lineWidth = 3; ng.beginPath(); ng.moveTo(0, 0); ng.lineTo(64, 64); ng.moveTo(64, 0); ng.lineTo(0, 64); ng.stroke();
    const nt = new THREE.CanvasTexture(nc); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.repeat.set((DECK.z1 - DECK.z0) / 0.35, 1.1 / 0.35); nt.encoding = THREE.sRGBEncoding;
    const netMat = new THREE.MeshStandardMaterial({ map: nt, alphaTest: 0.5, transparent: false, side: THREE.DoubleSide, roughness: 0.9 });
    for (const x of [-DECK.x + 0.12, DECK.x - 0.12]) { const n = new THREE.Mesh(new THREE.PlaneGeometry(DECK.z1 - DECK.z0, 1.1), netMat); n.rotation.y = Math.PI / 2; n.position.set(x, 0.55, (DECK.z0 + DECK.z1) / 2); scene.add(n); }
    // bunting: pennants along the rails and across the back, and a short string hung along the toe board
    const pen = [];
    const string = (a, b, sag, n, size) => {
      for (let i = 0; i < n; i++) {
        const f = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f - sag * 4 * f * (1 - f), z = a[2] + (b[2] - a[2]) * f;
        const g = new THREE.BufferGeometry(); const dx = (b[0] - a[0]) / n * 0.42, dz = (b[2] - a[2]) / n * 0.42;
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x - dx, y, z - dz, x + dx, y, z + dz, x, y - size, z]), 3)); g.computeVertexNormals();
        pen.push(tint(g, FIESTA[i % FIESTA.length]));
      }
    };
    for (const x of [-DECK.x + 0.12, DECK.x - 0.12]) string([x, 1.12, DECK.z0 + 0.15], [x, 1.12, DECK.z1 - 0.12], 0.25, 22, 0.32);
    string([-DECK.x + 0.12, 1.12, DECK.z1 - 0.12], [DECK.x - 0.12, 1.12, DECK.z1 - 0.12], 0.3, 28, 0.32);
    string([-DECK.x, 0.2, DECK.z0 - 0.02], [DECK.x, 0.2, DECK.z0 - 0.02], 0.08, 44, 0.3);
    const pm = new THREE.Mesh(mergeGeos(pen, { color: true }), new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.7 }));
    pm.castShadow = true; scene.add(pm);
  }

  /* ---------- balloons ---------- */
  // eight envelope designs in one atlas (u round the envelope, v from the throat to the crown)
  const atlas = (() => {
    const W = 1024, H = 128, cv = document.createElement('canvas'); cv.width = W; cv.height = H * 8; const g = cv.getContext('2d');
    const gores = 16, gw = W / gores;
    const band = (k, y0, y1, c) => { g.fillStyle = c; g.fillRect(0, (7 - k) * H + (1 - y1) * H, W, (y1 - y0) * H); };
    const d = [
      k => { for (let i = 0; i < gores; i++) { g.fillStyle = i % 2 ? '#e0412f' : '#f2a521'; g.fillRect(i * gw, (7 - k) * H, gw, H); } },
      k => { const c = ['#e0412f', '#f2a521', '#f4e04a', '#2fae6a', '#2e7fd8', '#7a3fb8']; for (let i = 0; i < gores; i++) { g.fillStyle = c[i % 6]; g.fillRect(i * gw, (7 - k) * H, gw, H); } },
      k => { band(k, 0, 1, '#f4f1ea'); band(k, 0.42, 0.62, '#2e7fd8'); g.fillStyle = '#e0412f'; for (let i = 0; i < 32; i++) { const x = i * W / 32, y = (7 - k) * H + 0.48 * H; g.beginPath(); g.moveTo(x, y + 12); g.lineTo(x + W / 64, y - 4); g.lineTo(x + W / 32, y + 12); g.lineTo(x + W / 32, y + 20); g.lineTo(x + W / 64, y + 4); g.lineTo(x, y + 20); g.fill(); } },
      k => { band(k, 0, 1, '#f2c521'); for (let i = 0; i < 32; i++) for (let j = 0; j < 3; j++) { g.fillStyle = (i + j) % 2 ? '#2fae6a' : '#f4f1ea'; g.fillRect(i * W / 32, (7 - k) * H + (0.36 + j * 0.08) * H, W / 32, 0.08 * H); } },
      k => { band(k, 0, 1, '#7a3fb8'); band(k, 0.72, 0.8, '#f2c521'); band(k, 0, 0.16, '#f2843a'); g.fillStyle = '#f2c521'; for (let i = 0; i < 16; i++) { const x = i * gw + gw / 2, y = (7 - k) * H + 0.5 * H; g.beginPath(); for (let s = 0; s < 10; s++) { const a = s * Math.PI / 5 - Math.PI / 2, r = s % 2 ? 4 : 10; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); } },
      k => { for (let j = 0; j < 9; j++) band(k, j / 9, (j + 1) / 9, j % 2 ? '#f4f1ea' : '#2e7fd8'); },
      k => { band(k, 0, 1, '#f4f1ea'); g.fillStyle = '#f2843a'; for (let i = -4; i < gores + 4; i++) { g.beginPath(); const y0 = (7 - k) * H; g.moveTo(i * gw, y0 + H); g.lineTo(i * gw + gw * 0.5, y0 + H); g.lineTo(i * gw + gw * 3.5, y0); g.lineTo(i * gw + gw * 3, y0); g.fill(); } },
      k => { band(k, 0, 1, '#1fb3b0'); band(k, 0.55, 0.7, '#f4f1ea'); g.fillStyle = '#e0412f'; for (let i = 0; i < 16; i++) { const x = i * gw + gw / 2, y = (7 - k) * H + (1 - 0.625) * H; g.beginPath(); g.moveTo(x, y - 8); g.lineTo(x + 9, y); g.lineTo(x, y + 8); g.lineTo(x - 9, y); g.fill(); } },
    ];
    d.forEach((f, k) => f(k));
    // seams down every gore, a little shade toward the throat
    g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2; for (let i = 0; i <= gores; i++) { g.beginPath(); g.moveTo(i * gw, 0); g.lineTo(i * gw, H * 8); g.stroke(); }
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
  })();
  // the envelope: a lathe from the throat (y 0) to the crown (y 1), about 0.84 wide
  const envGeo = (() => {
    const prof = [[0.075, 0], [0.11, 0.05], [0.22, 0.17], [0.33, 0.3], [0.405, 0.44], [0.42, 0.58], [0.4, 0.7], [0.34, 0.81], [0.24, 0.9], [0.12, 0.965], [0, 1]].map(([r, y]) => new THREE.Vector2(r, y));
    const g = new THREE.LatheGeometry(prof, 24); return g;
  })();
  const envMat = new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide });
  envMat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aDesign; attribute float aBurn; varying float vBurn; varying float vY;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvUv.y = (vUv.y + aDesign) / 8.0; vBurn = aBurn; vY = position.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBurn; varying float vY;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.6, 0.25) * vBurn * 2.2 * (1.0 - smoothstep(0.0, 0.75, vY)) + diffuseColor.rgb * 0.12;');
  };
  const basketGeo = (() => {
    const parts = [tint(place(new THREE.BoxGeometry(1, 0.9, 1), { p: [0, -0.45, 0] }), 0x8b6a3e), tint(place(new THREE.BoxGeometry(1.08, 0.12, 1.08), { p: [0, -0.02, 0] }), 0x4a3522),
      tint(place(new THREE.CylinderGeometry(0.24, 0.24, 0.3, 8), { p: [0, 0.95, 0] }), 0x3a3d44)];
    for (const [x, z] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]]) parts.push(tint(between([x, 0, z], [x * 0.2, 1.6, z * 0.2], 0.025, 0.025, 4), 0x2a2a2a));
    return mergeGeos(parts, { color: true });
  })();
  const basketMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  // a balloon (for the gates and rings): an envelope D across over its basket; returns the group, the basket's
  // top at the group's origin. One material per design (the atlas row), shared.
  const designMats = [];
  function designMat(k) {
    if (designMats[k]) return designMats[k];
    const t = atlas.clone(); t.needsUpdate = true; t.repeat.set(1, 1 / 8); t.offset.set(0, k / 8);
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.1 });
    return (designMats[k] = m);
  }
  function balloon(D, k) {
    const g = new THREE.Group(), Hh = D / 0.84;
    const env = new THREE.Mesh(envGeo, designMat(k)); env.scale.set(Hh, Hh, Hh); env.position.y = D * 0.1 + 2.2; env.castShadow = true;
    const bs = Math.max(1.2, D * 0.085), bk = new THREE.Mesh(basketGeo, basketMat); bk.scale.setScalar(bs); bk.position.y = 0;
    g.add(env, bk);
    const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffa040, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 }));
    flame.position.y = bs * 1.25; flame.scale.set(bs * 1.6, bs * 3.2, 1); g.add(flame);
    g.userData = { env, flame, burn: 0, D, Hh };
    return g;
  }
  // the giant balloon the deck hangs from: 62 m across, its throat over the load ring 34 m up, its crown about 105 m
  // above the deck (the grey-box's); its burner flares now and then
  const giant = (() => {
    const env = new THREE.Mesh(envGeo, designMat(0)); const Hh = 62 / 0.84 * 0.95; env.scale.set(62 / 0.84, Hh, 62 / 0.84); env.position.set(0, 36, 5.5); scene.add(env);
    const burner = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 1.2, 14), new THREE.MeshStandardMaterial({ color: 0x6f7783, metalness: 0.7, roughness: 0.35 })); burner.position.set(0, 34, 5.5); scene.add(burner);
    const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffa040, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 }));
    flame.position.set(0, 37, 5.5); flame.scale.set(4, 8, 1); scene.add(flame);
    return { env, flame, burn: 0, next: 9 };
  })();
  anims.push((t, dt) => {
    giant.next -= dt; if (giant.next <= 0) { giant.burn = 1; giant.next = 12 + R() * 14; if (sfx) sfx.noise(1.2, 300, 0.05); }
    giant.burn = Math.max(0, giant.burn - dt * 0.6); giant.flame.material.opacity = Math.min(1, giant.burn * 1.5) * (0.8 + 0.2 * Math.sin(t * 40));
  });
  const burnBalloon = (b, k = 1) => { b.userData.burn = Math.max(b.userData.burn, k); };
  const tickBalloon = (b, dt) => { const u = b.userData; u.burn = Math.max(0, u.burn - dt * 0.9); u.flame.material.opacity = Math.min(1, u.burn * 1.4) * (0.75 + 0.25 * Math.sin(performance.now() * 0.05)); u.env.material.emissiveIntensity = 0.1; };

  // the fiesta: instanced balloons at every depth (far ones over a mile out, some just breaking the cloud tops),
  // four drifting close beside the deck; burners flare now and then
  const fleet = [];
  {
    // as the grey-box places them (clouds.html): four crews drifting close alongside the deck, about 13 m across and
    // mostly a little below it; about 70 out from 150 yd to over a mile, and nine just breaking the cloud tops
    const near = [[-46, -16, -30, 13, 2], [48, -20, -26, 13, 5], [-70, 4, -8, 13, 6], [74, -2, 2, 13, 7]];
    for (const [x, y, z, D, k] of near) fleet.push({ x, y, z, D, k, near: true });
    let n = 0;
    while (n < 70) {
      const z = -150 - R() * 2450, x = (R() * 2 - 1) * (120 + -z * 0.42), y = -70 + R() * 310 + -z * 0.03;
      if (Math.abs(x) < 70 && z > -600) continue; // keep the line of play clear
      fleet.push({ x, y, z, D: 18 + R() * 8, k: n % 8 }); n++;
    }
    for (let i = 0; i < 9; i++) fleet.push({ x: (R() * 2 - 1) * 520, y: SEA_Y + 38 + R() * 14, z: -250 - R() * 1050, D: 22, k: (i + 3) % 8 });
    fleet.forEach(b => { b.ph = R() * 6.28; b.vx = (R() - 0.5) * 0.8; b.burn = 0; b.next = 2 + R() * 20; });
    const env = new THREE.InstancedMesh(envGeo, envMat, fleet.length), bsk = new THREE.InstancedMesh(basketGeo, basketMat, fleet.length);
    const aD = new Float32Array(fleet.length), aB = new Float32Array(fleet.length);
    fleet.forEach((b, i) => { aD[i] = b.k; });
    envGeo.setAttribute('aDesign', new THREE.InstancedBufferAttribute(aD, 1));
    const burnAttr = new THREE.InstancedBufferAttribute(aB, 1); burnAttr.setUsage(THREE.DynamicDrawUsage); envGeo.setAttribute('aBurn', burnAttr);
    env.castShadow = false; env.frustumCulled = bsk.frustumCulled = false; scene.add(env, bsk);
    // the gate balloons use plain meshes of the same geometry: give them a design and no burn (defaults)
    const flames = glowPoints(fleet.map(b => ({ p: [b.x, b.y, b.z], c: 0xffa040, s: 0 })), { size: 1 });
    scene.add(flames);
    const fpos = flames.geometry.attributes.position, fsz = flames.geometry.attributes.size;
    anims.push((t, dt) => {
      fleet.forEach((b, i) => {
        const Hh = b.D / 0.84, bs = Math.max(1.2, b.D * 0.085);
        b.x += b.vx * dt; const y = b.y + Math.sin(t * 0.25 + b.ph) * 1.6;
        b.next -= dt; if (b.next <= 0) { b.burn = 1; b.next = 6 + R() * 22; if (b.near && sfx && Math.hypot(b.x, b.z) < 160) sfx.noise(0.9, 380, 0.035); }
        b.burn = Math.max(0, b.burn - dt * 0.7); aB[i] = b.burn;
        m4.compose(ps.set(b.x, y + b.D * 0.1 + 2.2, b.z), q.identity(), sc.set(Hh, Hh, Hh)); env.setMatrixAt(i, m4);
        m4.compose(ps.set(b.x, y, b.z), q.identity(), sc.set(bs, bs, bs)); bsk.setMatrixAt(i, m4);
        fpos.setXYZ(i, b.x, y + bs * 1.3, b.z); fsz.setX(i, b.burn > 0.05 ? bs * 2.4 * Math.min(1, b.burn * 1.6) : 0);
      });
      env.instanceMatrix.needsUpdate = bsk.instanceMatrix.needsUpdate = true; burnAttr.needsUpdate = true; fpos.needsUpdate = fsz.needsUpdate = true;
      sizePoints(flames, camera, renderer);
    });
  }
  // a few novelty balloons far off: a golf ball, a teapot, a fish
  {
    const parts = [];
    // golf ball (dimples painted as darker facets), with its basket
    const gb = new THREE.IcosahedronGeometry(9, 3); { const p = gb.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const v = 0.9 + 0.1 * ((i * 7) % 3 === 0 ? 0 : 1); c.set([v, v, v * 0.98], i * 3); } gb.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
    parts.push(place(gb.toNonIndexed(), { p: [-380, 70, -720] }));
    // the teapot: a round body, a spout, a handle, a lid and a knob
    parts.push(tint(place(new THREE.SphereGeometry(10, 20, 14), { p: [520, 40, -980], s: [1.1, 0.85, 1.1] }), 0xf07a9a), tint(place(new THREE.CylinderGeometry(6, 8.5, 3, 18), { p: [520, 49, -980] }), 0xf4f1ea),
      tint(place(new THREE.SphereGeometry(1.6, 8, 6), { p: [520, 52, -980] }), 0xf2c521), tint(between([510, 38, -980], [498, 48, -980], 2.2, 1.0, 8), 0xf07a9a), tint(place(new THREE.TorusGeometry(4.2, 1.1, 8, 16, Math.PI * 1.2), { p: [531, 41, -980], r: [0, 0, -0.9] }), 0xf07a9a));
    // the fish: a long orange body, a tail and fins
    parts.push(tint(place(new THREE.SphereGeometry(10, 18, 12), { p: [-760, 95, -1420], s: [1.8, 0.9, 0.8] }), 0xf2843a));
    { const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-776, 95, -1420, -792, 105, -1420, -792, 85, -1420]), 3)); tg.computeVertexNormals(); parts.push(tint(tg, 0xf2c521)); }
    parts.push(tint(place(new THREE.SphereGeometry(1.3, 8, 6), { p: [-745, 98, -1413] }), 0x1b1b1b));
    for (const [x, y, z] of [[-380, 58, -720], [520, 28, -980], [-760, 84, -1420]]) parts.push(tint(place(new THREE.BoxGeometry(2.2, 2, 2.2), { p: [x, y - 3, z] }), 0x8b6a3e));
    const nm = new THREE.Mesh(mergeGeos(parts, { color: true }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }));
    scene.add(nm);
  }

  /* ---------- traffic far off: a blimp or a plane crossing now and then, gliders riding the cloud edges ---------- */
  const planeGeo = (span, colour) => mergeGeos([
    tint(place(new THREE.CylinderGeometry(span * 0.05, span * 0.035, span * 0.8, 8), { r: [0, 0, Math.PI / 2] }), colour),
    tint(place(new THREE.BoxGeometry(span * 0.16, span * 0.012, span), { p: [-span * 0.06, span * 0.03, 0] }), colour),
    tint(place(new THREE.BoxGeometry(span * 0.08, span * 0.12, span * 0.01), { p: [span * 0.36, span * 0.06, 0] }), colour),
    tint(place(new THREE.BoxGeometry(span * 0.08, span * 0.01, span * 0.3), { p: [span * 0.36, span * 0.02, 0] }), colour),
  ], { color: true });
  const farMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3 });
  const gliders = [0, 1].map(i => {
    const m = new THREE.Mesh(planeGeo(16, 0xf4f4f2), farMat); scene.add(m);
    return { m, cx: (i ? 1 : -1) * (430 + i * 160), cz: -700 - i * 520, y: 120 + i * 90, r: 90 + i * 30, w: 0.05 + i * 0.012, ph: i * 2 };
  });
  // a glider's nose is its -x: turn it along its circle and bank it into the turn
  anims.push(t => { for (const g of gliders) { const a = g.ph + t * g.w; g.m.position.set(g.cx + Math.cos(a) * g.r, g.y + Math.sin(t * 0.1) * 6, g.cz + Math.sin(a) * g.r);
    const dx = -Math.sin(a), dz = Math.cos(a); g.m.rotation.set(0, Math.atan2(-dz, dx) + Math.PI, 0, 'YXZ'); g.m.rotateX(-0.35); } });
  const blimpFar = (() => {
    const g = new THREE.Group();
    const env = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14), new THREE.MeshStandardMaterial({ color: 0xe9ecf1, roughness: 0.45, metalness: 0.3 }));
    env.scale.set(36, 9.5, 9.5); g.add(env);
    const fin = new THREE.Mesh(mergeGeos([place(new THREE.BoxGeometry(7, 9, 0.4), { p: [-32, 5, 0] }), place(new THREE.BoxGeometry(7, 0.4, 9), { p: [-32, 0, 5] }), place(new THREE.BoxGeometry(7, 0.4, 9), { p: [-32, 0, -5] })]), new THREE.MeshStandardMaterial({ color: 0xe0412f, roughness: 0.5 }));
    g.add(fin); scene.add(g); g.visible = false; return { g, t0: -1 };
  })();
  const planeFar = (() => { const m = new THREE.Mesh(planeGeo(12, 0xe0412f), farMat); m.visible = false; scene.add(m); return { m, t0: -1 }; })();
  let nextCross = 14;
  anims.push((t, dt) => {
    nextCross -= dt;
    if (nextCross <= 0 && blimpFar.t0 < 0 && planeFar.t0 < 0) { (R() < 0.5 ? blimpFar : planeFar).t0 = t; nextCross = 40 + R() * 40; }
    if (blimpFar.t0 >= 0) { const u = (t - blimpFar.t0) * 9; blimpFar.g.visible = true; blimpFar.g.position.set(-1500 + u, 210, -1650); if (u > 3000) { blimpFar.t0 = -1; blimpFar.g.visible = false; } }
    if (planeFar.t0 >= 0) { const u = (t - planeFar.t0) * 55; planeFar.m.visible = true; planeFar.m.position.set(1600 - u, 330 + u * 0.02, -1900); planeFar.m.rotation.y = 0; if (u > 3300) { planeFar.t0 = -1; planeFar.m.visible = false; } }
  });

  /* ---------- the gates and rings, dressed ---------- */
  const confetti = { c1: 0xe0412f, c2: 0x2e7fd8 };
  const weightMat = new THREE.MeshStandardMaterial({ color: 0xb9a27a, roughness: 0.9 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x5a4a36, roughness: 0.9 });
  const hoopTex = (() => { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 8; const g = cv.getContext('2d'); for (let i = 0; i < 16; i++) { g.fillStyle = i % 4 === 3 ? '#e0412f' : '#f4f1ea'; g.fillRect(i * 8, 0, 8, 8); } const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.repeat.set(6, 1); return t; })();
  const hoopMat = new THREE.MeshStandardMaterial({ map: hoopTex, roughness: 0.5, emissive: 0xffffff, emissiveMap: hoopTex, emissiveIntensity: 0.2 });
  const goldMat = () => new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.35, metalness: 0.5, emissive: GOLD, emissiveIntensity: 0.55 });

  // a streamer as the grey-box hangs it: a cream cord from the rope down to a weight, with a column of pennant flags
  // down it in the gate's colour and cream, square to the tee
  function streamer(x, top, bot, colour) {
    const L = top - bot, parts = [tint(between([0, 0, 0], [0, -L + 0.6, 0], 0.2, 0.2, 6), '#f4f1ea')];
    for (let k = 0, y = -2.2; y > -L + 2 && k < 7; k++, y -= 3.1) parts.push(tint(place(new THREE.BoxGeometry(1.7, 1.5, 0.08), { p: [0, y, 0] }), k % 2 ? '#f4f1ea' : colour));
    parts.push(tint(place(new THREE.BoxGeometry(1.0, 1.2, 1.0), { p: [0, -L, 0] }), 0x8a6a45));
    const m = new THREE.Mesh(mergeGeos(parts, { color: true }), pennantMat()); m.position.set(x, top, 0); m.castShadow = true;
    return m; // it hangs from (x, top): its sway turns about that point
  }
  const pennantMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6, emissive: 0xffffff, emissiveIntensity: 0.12 });
  // the rope from balloon to balloon (xa..xb), the pennants only between the streamers (-r..r), gold across the perfect band
  function pennantString(xa, xb, y, sag, r, perfect) {
    const pts = [];
    for (let i = 0; i <= 24; i++) { const f = i / 24, x = xa + (xb - xa) * f; pts.push(new THREE.Vector3(x, y - sag * 4 * f * (1 - f), 0)); }
    const curve = new THREE.CatmullRomCurve3(pts);
    const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.2, 5, false), ropeMat);
    const ropeY = x => { const f = (x - xa) / (xb - xa); return y - sag * 4 * f * (1 - f); };
    const n = Math.max(6, Math.round(r * 2 / 1.6)), parts = [];
    for (let i = 0; i <= n; i++) {
      const x = -r + i * 2 * r / n, py = ropeY(x) - 0.25;
      parts.push(tint(place(new THREE.BoxGeometry(0.9, 1.3, 0.06), { p: [x, py - 0.65, 0] }), Math.abs(x) <= perfect ? '#ffc23d' : FIESTA[[0, 2, 1, 4, 3, 7][i % 6]]));
    }
    parts.push(tint(between([-perfect, ropeY(0) + 0.05, 0], [perfect, ropeY(0) + 0.05, 0], 0.42, 0.42, 8), '#ffc23d')); // the gold bar on the rope over the perfect band
    const pm = new THREE.Mesh(mergeGeos(parts, { color: true }), pennantMat());
    return { rope, pens: pm };
  }
  const GATE_DESIGN = [0, 5, 6], GATE_COLOUR = ['#e0412f', '#2e7fd8', '#f2843a']; // red, blue, orange, as the grey-box's pairs
  function dress(rg, i) {
    // the grey-box's sizes (clouds.html): balloons 10 to 22 m across, bigger further out; a gate's pair one colour
    const group = new THREE.Group(), dist = rg.dist, Rb = Math.max(5, Math.min(11, dist * 0.085)), D = Rb * 2;
    const design = GATE_DESIGN[i % 3], colour = GATE_COLOUR[i % 3];
    const parts = { balloons: [], disposables: [] };
    let mapColor = '#8fe3ff';
    if (rg.kind === 'gate') {
      group.position.set(rg.c[0], 0, rg.c[2]); group.rotation.y = Math.atan2(rg.n[0], rg.n[2]);
      // the rope 6 m over the flight (9 m past 80 m), a balloon at each end outside the streamers
      const ropeY = rg.c[1] + 6 + (dist > 80 ? 3 : 0), bot = rg.c[1] - 13.6, xb = rg.r + Rb + 2.5, sag = 0.6 + xb * 0.03;
      const { rope, pens } = pennantString(-xb, xb, ropeY, sag, rg.r, rg.perfect);
      group.add(rope, pens); parts.disposables.push(rope.geometry, pens.geometry, pens.material);
      const sagAt = x => { const f = (x + xb) / (2 * xb); return ropeY - sag * 4 * f * (1 - f); };
      const streams = [-1, 1].map(sx => { const m = streamer(sx * rg.r, sagAt(sx * rg.r), bot, colour); group.add(m); parts.disposables.push(m.geometry, m.material); return m; });
      for (const sx of [-1, 1]) { const b = balloon(D, design); b.position.set(sx * xb, ropeY, 0); group.add(b); parts.balloons.push(b); }
      parts.streams = streams; parts.pens = pens;
    } else {
      group.position.set(...rg.c);
      const hoop = new THREE.Group(); hoop.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...rg.n)); group.add(hoop);
      const tube = Math.max(0.3, rg.r * 0.055);
      const outer = new THREE.Mesh(new THREE.TorusGeometry(rg.r, tube, 10, 72), hoopMat); outer.castShadow = true;
      const gm = goldMat(), inner = new THREE.Mesh(new THREE.TorusGeometry(rg.perfect, tube * 0.65, 8, 48), gm);
      hoop.add(outer, inner); parts.disposables.push(outer.geometry, inner.geometry, gm);
      // four cords from the outer hoop to the gold one, so it hangs in the middle
      const cords = []; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; cords.push(between([Math.cos(a) * rg.perfect, Math.sin(a) * rg.perfect, 0], [Math.cos(a) * rg.r, Math.sin(a) * rg.r, 0], 0.03)); }
      const cm = new THREE.Mesh(mergeGeos(cords), ropeMat); hoop.add(cm); parts.disposables.push(cm.geometry);
      // the balloon's basket 3.5 m over the hoop on two lines; a line down 9 m from the hoop to a weight
      const by = rg.r + 3.5; const b = balloon(D, design); b.position.set(0, by, 0); group.add(b); parts.balloons.push(b);
      const lines = []; for (const sx of [-1, 1]) lines.push(between([Math.sin(sx * 0.5) * rg.r, Math.cos(0.5) * rg.r, 0], [sx * 0.6, by, 0], 0.08));
      lines.push(between([0, -rg.r, 0], [0, -rg.r - 9, 0], 0.1));
      const lm = new THREE.Mesh(mergeGeos(lines), ropeMat); group.add(lm); parts.disposables.push(lm.geometry);
      const wt = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.9), weightMat); wt.position.set(0, -rg.r - 9.5, 0); group.add(wt); parts.disposables.push(wt.geometry);
      parts.outer = outer; parts.inner = inner; parts.gold = gm;
    }
    let climb = 0;
    const o = {
      group, burst: confetti, mapColor,
      hit(perfect) {
        for (const b of parts.balloons) burnBalloon(b, perfect ? 1.4 : 1);
        if (parts.pens) parts.pens.material.emissiveIntensity = 1.2;
        if (parts.gold) parts.gold.emissiveIntensity = perfect ? 3 : 1.2;
        if (sfx) sfx.noise(perfect ? 1.1 : 0.8, 420, 0.07);
      },
      miss() { if (parts.pens) parts.pens.material.color.setScalar(0.45); if (parts.outer) parts.outer.material = hoopMatDim; },
      tick(dt, t, oo) {
        for (const b of parts.balloons) { tickBalloon(b, dt); b.position.y += Math.sin(t * 0.6 + i) * 0.002; }
        if (parts.streams) parts.streams.forEach((m, k) => { m.rotation.x = Math.sin(t * 0.9 + k + i) * 0.04; m.rotation.z = Math.sin(t * 0.7 + k * 2 + i) * 0.03; });
        if (parts.pens && oo.state !== 'miss') parts.pens.material.emissiveIntensity = Math.max(0.12, parts.pens.material.emissiveIntensity - dt * 1.5);
        if (parts.gold) parts.gold.emissiveIntensity = Math.max(0.55, parts.gold.emissiveIntensity - dt * 2) + (oo.state === 'live' ? 0.15 * Math.sin(t * 3 + i) : 0);
        if (parts.outer) parts.outer.rotation.z += dt * 0.05;
        if (climb > 0) { climb += dt; group.position.y += dt * Math.min(9, climb * 4); for (const b of parts.balloons) burnBalloon(b, 0.9); }
      },
      climb() { climb = 0.001; },
      dispose() { for (const d of parts.disposables) d.dispose(); },
    };
    gates.push(o);
    return o;
  }
  const hoopMatDim = new THREE.MeshStandardMaterial({ color: 0x6d6a66, roughness: 0.7 });
  let gates = [];

  /* ---------- the payoff: a biplane flies your line trailing smoke; the gate balloons climb away ---------- */
  const biplane = (() => {
    const red = 0xc8352a, cream = 0xf1e6cf, dark = 0x2a2a2a, span = 11;
    const parts = [
      tint(place(new THREE.CylinderGeometry(0.55, 0.32, 6.2, 10), { r: [Math.PI / 2, 0, 0], p: [0, 0, 0.6] }), red),
      tint(place(new THREE.CylinderGeometry(0.62, 0.62, 0.6, 12), { r: [Math.PI / 2, 0, 0], p: [0, 0, -2.6] }), dark),
      tint(place(new THREE.BoxGeometry(span, 0.12, 1.5), { p: [0, 1.05, -1.0] }), cream), tint(place(new THREE.BoxGeometry(span * 0.9, 0.12, 1.4), { p: [0, -0.45, -0.9] }), cream),
      tint(place(new THREE.BoxGeometry(3.4, 0.08, 1.0), { p: [0, 0.15, 3.3] }), cream), tint(place(new THREE.BoxGeometry(0.08, 1.3, 1.0), { p: [0, 0.75, 3.4] }), red),
      tint(place(new THREE.BoxGeometry(0.4, 0.3, 0.9), { p: [0, 0.65, -0.1] }), dark),
    ];
    for (const x of [-3.6, 3.6]) parts.push(tint(between([x, -0.45, -0.9], [x, 1.05, -1.0], 0.05), dark));
    for (const x of [-0.8, 0.8]) parts.push(tint(between([x, -0.5, -1.4], [x * 0.6, -1.3, -1.6], 0.06), dark), tint(place(new THREE.CylinderGeometry(0.32, 0.32, 0.18, 10), { r: [0, 0, Math.PI / 2], p: [x * 0.7, -1.35, -1.6] }), dark));
    const g = new THREE.Group();
    g.add(new THREE.Mesh(mergeGeos(parts, { color: true }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1 })));
    const prop = new THREE.Mesh(new THREE.CircleGeometry(1.25, 18), new THREE.MeshBasicMaterial({ color: 0x222222, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
    prop.position.z = -2.95; g.add(prop);
    g.visible = false; scene.add(g); return g;
  })();
  const smoke = (() => {
    const N = 300, pts = glowPoints(Array.from({ length: N }, () => ({ p: [0, -999, 0], c: 0xffffff, s: 0, k: 1.6 })), { size: 1, additive: false, opacity: 0.85 });
    scene.add(pts); return { pts, N, i: 0, age: new Float32Array(N).fill(99) };
  })();
  let fly = null;
  function payoff({ pts }) {
    // the path: in from high behind the deck, along your line 4.5 m above the tracer, then up and away
    const flight = pts.filter(p => p.phase === 'flight');
    const path = [new THREE.Vector3(-30, 14, 60), new THREE.Vector3(-9, 7, 14)];
    for (let k = 0; k < flight.length; k += Math.max(1, Math.floor(flight.length / 24))) { const p = flight[k].p; path.push(new THREE.Vector3(p[0], p[1] + 4.5, p[2])); }
    const end = flight[flight.length - 1].p; path.push(new THREE.Vector3(end[0] + 10, end[1] + 25, end[2] - 60), new THREE.Vector3(end[0] + 60, end[1] + 90, end[2] - 220));
    const curve = new THREE.CatmullRomCurve3(path, false, 'centripetal');
    fly = { curve, u: 0, L: curve.getLength(), roar: 0 };
    biplane.visible = true;
    for (const o of gates) o.climb();
    if (sfx) { sfx.tone(92, { len: 3.2, vol: 0.07, type: 'sawtooth', slide: 1.5 }); sfx.tone(184, { len: 3.0, vol: 0.03, type: 'square', slide: 1.4 }); sfx.noise(1.2, 520, 0.08, 0.2); }
  }
  anims.push((t, dt) => {
    // smoke: puffs grow and fade where they were left
    const sp = smoke.pts.geometry.attributes.position, ss = smoke.pts.geometry.attributes.size;
    if (fly) {
      fly.u += dt * 38 / fly.L;
      const u = Math.min(1, fly.u), p = fly.curve.getPointAt(u), tg = fly.curve.getTangentAt(u);
      biplane.position.copy(p); biplane.lookAt(p.clone().sub(tg)); biplane.rotateZ(Math.sin(u * 9) * 0.15);
      biplane.children[1].rotation.z += dt * 60;
      for (let k = 0; k < 3; k++) { const i = smoke.i++ % smoke.N; smoke.age[i] = 0; const b = p.clone().addScaledVector(tg, 3.4 + k * 0.6); sp.setXYZ(i, b.x, b.y - 0.3, b.z); }
      if (fly.u >= 1) { fly = null; biplane.visible = false; }
    }
    for (let i = 0; i < smoke.N; i++) { const a = (smoke.age[i] += dt); ss.setX(i, a < 9 ? 1.6 + a * 2.2 : 0); if (a < 9) sp.setY(i, sp.getY(i) + dt * 0.25); }
    smoke.pts.material.uniforms.uOp.value = 0.8;
    sp.needsUpdate = ss.needsUpdate = true; sizePoints(smoke.pts, camera, renderer);
  });

  /* ---------- the blimp: the flight plan on its side screen, holding station off the top right ---------- */
  const mapBody = {
    yaw: -0.08, wide: true, // a billboard on the blimp's flank: the top and side views side by side
    build(grp, { top }) {
      const env = new THREE.SphereGeometry(1, 40, 20); env.rotateZ(Math.PI / 2);
      { const p = env.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color(0xeef1f5), red = new THREE.Color(0xd8402f), yel = new THREE.Color(0xf2b13a);
        for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i); const k = z > 0 && y < -0.55 && y > -0.75 ? red : z > 0 && y < -0.42 && y > -0.55 ? yel : a; c.set([k.r, k.g, k.b], i * 3); }
        env.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
      const envM = new THREE.Mesh(env, top(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.25, envMapIntensity: 1.1 })));
      const finG = mergeGeos([place(new THREE.BoxGeometry(0.5, 0.42, 0.02), { p: [0, 0.24, 0] }), place(new THREE.BoxGeometry(0.5, 0.42, 0.02), { p: [0, -0.24, 0] }), place(new THREE.BoxGeometry(0.5, 0.02, 0.42), { p: [0, 0, 0.24] })]);
      const fins = new THREE.Mesh(finG, top(new THREE.MeshStandardMaterial({ color: 0xd8402f, roughness: 0.5 })));
      const gond = new THREE.Mesh(new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.5, 1.6, 4, 10) : new THREE.SphereGeometry(1, 12, 8), top(new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.4, metalness: 0.5 })));
      gond.rotation.z = Math.PI / 2;
      const frame = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), top(new THREE.MeshBasicMaterial({ color: 0x15181d })));
      const nav = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), top(new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.4, 0.3), toneMapped: false })));
      [[envM, 19], [fins, 19], [gond, 19], [frame, 21], [nav, 21]].forEach(([m, o]) => { m.renderOrder = o; m.frustumCulled = false; grp.add(m); });
      return {
        layout({ sw, sh, pad }) {
          // the grey-box's blimp: 72 m long and 20 m through round a 31 by 14 m screen on its flank, the screen
          // 5 m toward the nose of the hull's middle
          const H = sh * 1.44, L = sw * 2.32, cx = sw * 0.16;
          envM.scale.set(L / 2, H / 2, H * 0.5); envM.position.set(cx, sh * 0.03, -H * 0.5 - 0.004);
          fins.scale.set(H * 0.9, H * 0.9, H * 0.9); fins.position.set(cx + L * 0.42, sh * 0.03, -H * 0.5);
          gond.scale.setScalar(sh * 0.16); gond.position.set(cx - L * 0.03, -H * 0.5, -H * 0.5);
          frame.scale.set(sw + pad * 1.4, sh + pad * 1.4, 1); frame.position.set(0, 0, -0.001);
          nav.scale.setScalar(sh * 0.025); nav.position.set(cx - L / 2 + sh * 0.04, sh * 0.03, -H * 0.42);
        },
        tick(t) { nav.material.color.setRGB(2.2, 0.4, 0.3).multiplyScalar(Math.sin(t * 3) > 0.6 ? 1 : 0.15); },
      };
    },
  };

  /* ---------- light and shadows ---------- */
  function aimShadows() { const f = new THREE.Vector3(0, 0, 4); sun.target.position.copy(f); sun.position.copy(f).addScaledVector(sunDir, 300); }
  aimShadows();

  let lastT = 0;
  return {
    ...st, groundAt, surfaceAt, safeGround, aimShadows, voidY: SEA_Y + 40, guideColor: 0xffffff,
    dress, mapBody, payoff,
    mapTheme: { bg: '#0a1424', grid: 'rgba(255,220,140,0.07)', band: 'rgba(255,196,80,0.18)', head: '#ffe2a0', accent: '#ffd257', line: '255,214,140', gateColor: '#8fe3ff', label: 'rgba(255,226,170,0.85)' },
    mapWords: { head: 'FIESTA FLIGHT', short: 'PLAN', ready: 'READY TO FLY', flight: 'AIRBORNE', perfectAll: 'PERFECT FLIGHT', all: 'ON COURSE · ALL GATES', some: 'OF 3 GATES', off: 'OFF COURSE' },
    useSfx(s) { sfx = s; },
    reset() { gates = gates.filter(o => o.group.parent); },
    animate(t) {
      const dt = Math.max(0, Math.min(0.1, t - lastT)); lastT = t;
      puffMat.uniforms.uT.value = t;
      for (const f of anims) f(t, dt);
      gates = gates.filter(o => o.group.parent);
    },
  };
}
