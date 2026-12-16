// The Fountains: a Shape It scene (claude/brief-shape-it-scenes.md, Rhys's picks of 14-15 December 2026; art brief
// tools/minigames/shape-it-fountains-art-brief.md). A resort lake at blue hour seen from a lakeside terrace 4 m over the
// water: a grand Las Vegas lake hotel in the Bellagio's manner across the far end (our own building: a tall cream
// tower in a shallow curve with two angled wings, a lit crown, a bell tower, a lit arcade along the water), the Strip's
// towers round the shore and behind, lit promenades and palms down both sides, and the dancing fountains.
//
// Look only: the same game as the Launch Bay. A gate is two vertical streams of water and nothing else (nothing across
// the top), with a low row of small jets across the water between them, the middle fifth lit gold; a hoop is all
// water, a jet streaming up from the lake that fans out into a hoop, with a small gold hoop of water at its centre.
// Show colours (Rhys's pick): the idle jets drift through violet, magenta and teal; each gate and hoop keeps one colour.
// As the ball passes a gate its jets fire; a full shape sets off the whole lake; a ball into the lake splashes.
// The map is a lit show board top right. The lake mirrors the scene (a planar reflection at half size).
//
// returns the usual scene plus safeGround, voidY, splashY, splash(x, z), dress(ring, i), mapBody, mapTheme, mapWords,
// payoff(), reset(), useSfx(sfx).

import { createStage, rng, GLSL_NOISE } from '../../world/stage.js';
import { mergeGeos, tint, place, between, glowTex, glowPoints, sizePoints, hittingMat } from './scene-bits.js';

const WY = -4;                       // the lake's surface, 4 m under the terrace
const LAKE = { x: 300, z: -565 };    // half-width and far shore
const TERR = { x: 30, z0: -4.4, z1: 22 };   // the grey-box's terrace: 60 m wide, its balustrade 4.2 m in front of the ball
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
  st.sky.visible = false; sun.castShadow = false;
  scene.add(camera);
  const R = rng(2207), lowq = st.coarse;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), ps = new THREE.Vector3(), sc = new THREE.Vector3();
  const anims = [];
  let sfx = null;
  const refl = o => { o.traverse(c => c.layers.enable(REFL)); return o; };

  /* ---------- ground: the terrace; the lake below it stops the ball (it splashes) ---------- */
  const groundAt = (x, z) => (Math.abs(x) <= TERR.x && z >= TERR.z0 && z <= TERR.z1 ? 0 : null);
  const surfaceAt = () => 'fairway';
  const safeGround = (x, z) => groundAt(x, z) ?? WY;

  /* ---------- the sky at blue hour: deep blue overhead, an afterglow low in the west beyond the hotel, first stars ---------- */
  const GLOW_DIR = new THREE.Vector3(-0.35, 0, -1).normalize();
  const SKY_GLSL = `
    vec3 skyCol(vec3 d){
      float e = d.y;
      vec3 zen = vec3(0.012, 0.023, 0.084), mid = vec3(0.047, 0.085, 0.26), hor = vec3(0.27, 0.24, 0.39); // #1d2a52, #3d528c, #8f86a8
      vec3 c = mix(hor, mid, smoothstep(0.0, 0.2, e)); c = mix(c, zen, smoothstep(0.2, 0.62, e));
      float az = max(0.0, dot(normalize(vec3(d.x, 0.0, d.z)), uGlow));
      c += vec3(0.76, 0.37, 0.22) * exp(-max(e, 0.0) * 28.0) * (0.45 + 0.55 * pow(az, 2.0)) * 0.75;   // the peach afterglow all round the horizon (#e2a383)
      c += vec3(0.55, 0.18, 0.4) * exp(-max(e, 0.0) * 6.0) * pow(az, 2.0) * 0.14;
      c += vec3(1.0, 0.62, 0.3) * exp(-max(e, 0.0) * 45.0) * pow(az, 6.0) * 0.4;
      if (e < 0.0) c = mix(c, vec3(0.03, 0.035, 0.07), smoothstep(0.0, -0.04, e));
      return c;
    }`;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(9000, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uGlow: { value: GLOW_DIR } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uGlow; varying vec3 vD;
      ${SKY_GLSL}
      float h31(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      void main(){
        vec3 d = normalize(vD); vec3 c = skyCol(d);
        vec3 g = floor(d * 420.0); float s = h31(g);
        float star = step(0.998, s) * smoothstep(0.35, 0.7, d.y) * (0.5 + 0.5 * h31(g + 3.0));
        c += vec3(0.85, 0.9, 1.0) * star * 0.7 * step(${WY.toFixed(1)}, cameraPosition.y);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` }));
  dome.renderOrder = -10; scene.add(refl(dome));
  // a far ridge of hills, dark against the afterglow
  {
    const N = 220, pos = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const a = Math.PI * 0.15 + (i / N) * Math.PI * 1.7, r = 7000;
      const x = Math.cos(a) * r, z = -Math.sin(a) * r * 0.9 - 1500;
      const h = 140 + 260 * Math.abs(Math.sin(i * 0.11)) * (0.6 + 0.4 * Math.sin(i * 0.037 + 1)) + 60 * Math.sin(i * 0.53);
      pos.push(x, -30, z, x, h, z);
      if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const hills = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x141a36, side: THREE.DoubleSide, fog: false }));
    hills.renderOrder = -9; scene.add(refl(hills));
  }

  /* ---------- buildings: one facade shader for every building (procedural windows, uplight, a lit crown) ---------- */
  // attributes: color (the stone), aB = [top y, lit share, crown kind (0 none, 1 gold, 2 cool, 3 magenta, 4 cyan), style (0 tower, 1 arcade, 2 tower+arches)]
  const facade = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.05 });
  facade.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aB; varying vec4 vB; varying vec3 vWPos; varying vec3 vWN;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal); vB = aB;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vB; varying vec3 vWPos; varying vec3 vWN;' + GLSL_NOISE)
      .replace('#include <map_fragment>', `
vec3 an = abs(vWN); float hz = an.x > an.z ? vWPos.z : vWPos.x; float yy = vWPos.y - ${WY.toFixed(1)};
float camD = length(cameraPosition - vWPos);
vec2 cell = vec2(hz / 4.0, yy / 3.5); vec2 id = floor(cell), f = fract(cell);
float side = an.y < 0.5 ? 1.0 : 0.0;
float win = step(0.3, f.x) * step(f.x, 0.7) * step(0.24, f.y) * step(f.y, 0.84) * side;
float podium = step(yy, 13.0);
float topY = vB.x - ${WY.toFixed(1)};
float corn = side * (smoothstep(0.9, 1.0, fract(yy / 28.0)) * 0.5 + step(abs(yy - topY + 4.0), 0.9));
vec3 wall = diffuseColor.rgb * vColor * (0.9 + 0.2 * h21(vec2(id.x, floor(yy / 28.0))));
float far = smoothstep(1300.0, 2800.0, camD);
float winM = mix(win, 0.35 * side, far);
diffuseColor.rgb = mix(wall, vec3(0.05, 0.06, 0.09), winM * 0.85) * (1.0 + corn * 0.25);
if (an.y > 0.5) diffuseColor.rgb = vColor * 0.18;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
  float lit = step(h21(id + floor(hz / 300.0) * 7.0), vB.y * 0.62) * step(0.12, h21(vec2(floor(yy / 3.5), 3.0)));
  float warm = h21(id + 5.0);
  vec3 wc = mix(vec3(1.0, 0.72, 0.38), vec3(1.0, 0.86, 0.6), warm);
  wc = mix(wc, vec3(0.55, 0.7, 1.0), step(0.92, h21(id + 9.0)));
  float winE = mix(win * lit * (0.5 + 0.6 * warm), 0.18 * vB.y * side, far);
  if (vB.w > 0.5 && vB.w < 1.5) { // an arcade: arches lit warm from inside
    vec2 a = vec2(fract(hz / 7.0) - 0.5, yy); float arch = step(abs(a.x), 0.34) * step(a.y, 9.0 + 2.0 * sqrt(max(0.0, 0.1156 - a.x * a.x))) * step(1.0, a.y) * side;
    winE = arch * 1.4; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.08, 0.05, 0.03), arch);
  }
  totalEmissiveRadiance += wc * winE * 0.95;
  // uplight washing the stone from the foot, and the crown
  float up = exp(-yy / 16.0) * 0.55 + 0.03 + smoothstep(topY - 18.0, topY - 2.0, yy) * 0.45;
  vec3 crownC = vB.z < 0.5 ? vec3(0.0) : vB.z < 1.5 ? vec3(1.0, 0.78, 0.4) : vB.z < 2.5 ? vec3(0.75, 0.85, 1.0) : vB.z < 3.5 ? vec3(1.0, 0.3, 0.75) : vec3(0.3, 0.9, 1.0);
  totalEmissiveRadiance += vColor * vec3(1.0, 0.8, 0.55) * up * side * 0.6 * (1.0 - winM * 0.8);
  totalEmissiveRadiance += crownC * step(abs(yy - topY + 4.0), 0.9) * side * 2.2;
  totalEmissiveRadiance += crownC * smoothstep(topY - 14.0, topY, yy) * side * 0.4;
}`);
  };
  const B = []; // building boxes: { x, z, w, d, h, rot, color, lit, crown, style, y0 }
  const box = (o) => { B.push({ y0: WY, rot: 0, lit: 0.6, crown: 0, style: 0, color: 0xd9c7a8, ...o }); };
  // the hotel: a centre block in a shallow curve, concave to the lake, stepping back at the top, and two wings
  // angled back either side; a podium with its arcade along the water; the bell tower to the left
  {
    const HZ = -690, HC = 0, cream = 0xd0c4b2; // pale stone: it takes the blue hour, warm only where it's lit
    const segs = 11, arc = 0.72, Rc = 520;
    for (let i = 0; i < segs; i++) {
      const a = (i / (segs - 1) - 0.5) * arc, x = HC + Math.sin(a) * Rc, z = HZ + (1 - Math.cos(a)) * Rc; // concave to the lake: its ends come forward
      const w = 2 * Rc * Math.sin(arc / (segs - 1) / 2) + 1.5;
      box({ x, z: z, w, d: 24, h: 150 - 12, rot: -a, color: cream, lit: 0.34, crown: 0 });
      box({ x: x + Math.sin(a) * 4, z: z - Math.cos(a) * 4, w: w - 0.5, d: 16, h: 150, rot: -a, color: cream, lit: 0.3, crown: 1 });
    }
    for (const s of [-1, 1]) { // the wings run outward and back from the block's ends, stepping down
      const a0 = s * arc / 2, x0 = HC + Math.sin(a0) * Rc, z0 = HZ + (1 - Math.cos(a0)) * Rc;
      for (let k = 0; k < 5; k++) {
        const d = 14 + k * 21, x = x0 + s * d * Math.cos(0.55), z = z0 - d * Math.sin(0.55);
        box({ x, z, w: 22, d: 22, h: 128 - k * 4 - (k === 4 ? 10 : 0), rot: -s * 0.55, color: cream, lit: 0.34, crown: 1 });
      }
    }
    // the podium along the water with its lit arcade (two storeys of arches)
    box({ x: 0, z: -605, w: 430, d: 28, h: 22, color: 0xe2d2b2, lit: 0.5, style: 1 });
    box({ x: -265, z: -640, w: 100, d: 60, h: 30, rot: 0.5, color: 0xe2d2b2, lit: 0.5, style: 1 });
    box({ x: 265, z: -640, w: 100, d: 60, h: 30, rot: -0.5, color: 0xe2d2b2, lit: 0.5, style: 1 });
    box({ x: 0, z: HZ - 4, w: 60, d: 40, h: 26, y0: WY + 150, color: cream, lit: 0.25, crown: 1 }); // the crown (the grey-box's block and dome)
    // the bell tower by the lake, left of the hotel (the grey-box's)
    box({ x: -372, z: -508, w: 13, d: 13, h: 100, y0: WY + 1, color: 0xd6c19c, lit: 0.08, crown: 0 });
  }
  // the town round the shore: lower Italianate blocks behind the side promenades, casino podiums, then the Strip's
  // towers further back, lit in their own colours, and a dim skyline beyond
  {
    for (const [w, h, x, z] of [[46, 44, -385, -300], [60, 30, -390, -190], [34, 70, -372, -420], [70, 38, 395, -260], [44, 56, 380, -400], [54, 28, 392, -130]])
      box({ x, z, w, d: 40, h, rot: x < 0 ? Math.PI / 2 : -Math.PI / 2, y0: WY + 1, color: [0x5b648a, 0x66698c, 0x565f84][Math.floor(R() * 3)], lit: 0.62, crown: 0 });
    for (let i = 0; i < 26; i++) { const w = 40 + R() * 50, h = 60 + R() * 200, x = (R() * 2 - 1) * 900, z = -900 - R() * 600; box({ x, z, w, d: w, h, color: 0x2c3354, lit: 0.55, crown: [0, 0, 2, 3, 4, 1][Math.floor(R() * 6)] }); }
    for (let i = 0; i < 60; i++) { const x = (R() - 0.5) * 7000, z = -3400 - R() * 1800; box({ x, z, w: 60 + R() * 90, d: 50, h: 20 + R() * 80, color: 0x39426a, lit: 0.2, crown: 0 }); }
  }
  {
    const geos = [];
    for (const b of B) {
      const g = new THREE.BoxGeometry(b.w, b.h, b.d); g.translate(0, b.h / 2, 0);
      place(g, { p: [b.x, b.y0, b.z], r: [0, b.rot, 0] });
      const gg = tint(g, '#' + new THREE.Color(b.color).getHexString()), n = gg.attributes.position.count, aB = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) aB.set([b.y0 + b.h, b.lit, b.crown, b.style], i * 4);
      gg.setAttribute('aB', new THREE.BufferAttribute(aB, 4));
      geos.push(gg);
    }
    // merge (keeping aB)
    let n = 0; for (const g of geos) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), ab = new Float32Array(n * 4);
    let o = 0; for (const g of geos) { const c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3); ab.set(g.attributes.aB.array, o * 4); o += c; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('aB', new THREE.BufferAttribute(ab, 4));
    const town = new THREE.Mesh(geo, facade); town.frustumCulled = false; scene.add(refl(town));
  }
  // the bell tower's belfry and pyramid roof, flags on the hotel's roof
  {
    const parts = [tint(place(new THREE.ConeGeometry(10, 15, 4), { p: [-372, WY + 101 + 7.5, -508], r: [0, Math.PI / 4, 0] }), 0x8a4a34), tint(place(new THREE.BoxGeometry(15, 1.2, 15), { p: [-372, WY + 101, -508] }), 0xe8dcc4),
      tint(place(new THREE.CylinderGeometry(6, 20, 18, 24), { p: [0, WY + 176 + 9, -694] }), 0x9fb0c8)];
    for (const i of [-3, -2, 2, 3]) parts.push(tint(between([i * 26, WY + 150, -688 - Math.abs(i) * 4], [i * 26, WY + 160, -688 - Math.abs(i) * 4], 0.25), 0xdddddd), tint(place(new THREE.BoxGeometry(3.5, 2.2, 0.1), { p: [i * 26 + 1.75, WY + 158.8, -688 - Math.abs(i) * 4] }), ['#c9342a', '#2a6fc9', '#f2f2f2', '#2fae6a'][(i + 4) % 4]));
    const m = new THREE.Mesh(mergeGeos(parts, { color: true }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, emissive: 0x332211, emissiveIntensity: 0.3 }));
    scene.add(refl(m));
    const bell = glowPoints([{ p: [-372, WY + 92, -501.4], c: 0xffc070, s: 8, k: 1.1 }, { p: [-365.4, WY + 92, -508], c: 0xffc070, s: 6, k: 0.9 }], { size: 1 });
    scene.add(refl(bell)); anims.push(() => sizePoints(bell, camera, renderer));
  }

  /* ---------- the shores: quays and promenades down both sides and across the far end, lamps and palms ---------- */
  const stoneMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  const LAMPS = [];
  {
    const parts = [];
    for (const s of [-1, 1]) {
      parts.push(tint(place(new THREE.BoxGeometry(60, 6, 640), { p: [s * (LAKE.x + 30), WY - 2, -300] }), 0x9a8c74));   // the quay and promenade
      parts.push(tint(place(new THREE.BoxGeometry(1.2, 1.2, 600), { p: [s * (LAKE.x + 0.6), WY + 1.6, -290] }), 0xd8c8a8)); // its balustrade rail
    }
    parts.push(tint(place(new THREE.BoxGeometry(700, 6, 50), { p: [0, WY - 2, -LAKE.z * -1 - 25 + 0] }), 0x9a8c74));
    parts.push(tint(place(new THREE.BoxGeometry(600, 1.2, 1.2), { p: [0, WY + 1.6, LAKE.z - 0.6] }), 0xd8c8a8));
    const m = new THREE.Mesh(mergeGeos(parts, { color: true }), stoneMat); scene.add(refl(m));
    for (const s of [-1, 1]) for (let z = -24; z > -560; z -= 22) LAMPS.push([s * (LAKE.x + 4), WY + 6.5, z]);
    for (let x = -280; x <= 280; x += 22) LAMPS.push([x, WY + 6.5, LAKE.z - 4]);
  }
  // lamp posts as one instanced draw, their globes as one points draw
  {
    const post = mergeGeos([tint(new THREE.CylinderGeometry(0.12, 0.2, 6, 6).translate(0, 3, 0), 0x1a1a1e), tint(place(new THREE.BoxGeometry(1.4, 0.15, 0.15), { p: [0, 5.8, 0] }), 0x1a1a1e)], { color: true });
    const im = new THREE.InstancedMesh(post, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), LAMPS.length);
    LAMPS.forEach((p, i) => { m4.compose(ps.set(p[0], WY + 1, p[2]), q.identity(), sc.set(1, 1, 1)); im.setMatrixAt(i, m4); });
    scene.add(refl(im));
    const glow = glowPoints(LAMPS.flatMap(p => [{ p: [p[0] - 0.6, p[1] + 0.2, p[2]], c: 0xffc27a, s: 3.2, k: 1.2 }, { p: [p[0] + 0.6, p[1] + 0.2, p[2]], c: 0xffc27a, s: 3.2, k: 1.2 }]), { size: 1 });
    scene.add(refl(glow)); anims.push(() => sizePoints(glow, camera, renderer));
  }
  // palms: a leaning trunk and a crown of fronds (alpha-cut cards), instanced; lit from below by uplights
  const frondTex = (() => {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const g = cv.getContext('2d');
    g.strokeStyle = '#2d3b26'; g.lineWidth = 3; g.beginPath(); g.moveTo(32, 0); g.lineTo(32, 256); g.stroke();
    g.fillStyle = '#3b5230';
    for (let y = 8; y < 250; y += 6) { const w = 28 * Math.sin(Math.PI * y / 256) + 2; g.save(); g.translate(32, y); g.rotate(-0.5); g.fillRect(0, -1.5, w, 3); g.restore(); g.save(); g.translate(32, y); g.rotate(Math.PI + 0.5); g.fillRect(0, -1.5, w, 3); g.restore(); }
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return t;
  })();
  const palmMats = {
    trunk: new THREE.MeshStandardMaterial({ color: 0x5a4636, roughness: 0.9, emissive: 0x6a3a18, emissiveIntensity: 0.0 }),
    crown: new THREE.MeshStandardMaterial({ map: frondTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8, emissive: 0x1c2a12, emissiveIntensity: 0.6 }),
  };
  palmMats.trunk.onBeforeCompile = sh => { // the uplight on the trunk: bright at the foot, gone by the crown
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.62, 0.3) * 0.5 * exp(-vH * 0.28) + vec3(0.04, 0.03, 0.02) * step(0.5, fract(vH * 1.6));');
  };
  const palmGeo = (() => {
    const tr = []; const H = 11;
    for (let i = 0; i < 8; i++) { const a = i / 8, b = (i + 1) / 8; tr.push(between([0.9 * a * a * 3, a * H, 0], [0.9 * b * b * 3, b * H, 0], 0.32 - a * 0.1, 0.32 - b * 0.1, 7)); }
    const crown = [];
    for (let k = 0; k < 11; k++) {
      const ang = k / 11 * Math.PI * 2, L = 4.6, g = new THREE.PlaneGeometry(1.3, L, 1, 4); g.translate(0, L / 2, 0);
      const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), f = y / L; p.setZ(i, -f * f * 2.2); }
      g.rotateX(-1.05 + (k % 3) * 0.18); g.rotateY(ang); g.translate(2.7, H, 0); crown.push(g);
    }
    return { trunk: mergeGeos(tr), crown: mergeGeos(crown) };
  })();
  const PALMS = [];
  for (const s of [-1, 1]) for (let z = -35; z > -560; z -= 44) PALMS.push([s * (LAKE.x + 9), WY + 1, z, 1 + R() * 0.25, R() * 6]);
  for (let x = -260; x <= 260; x += 44) PALMS.push([x + 11, WY + 1, LAKE.z - 9, 1 + R() * 0.25, R() * 6]);
  const NEAR_PALMS = [[-15, 0, -2.5, 1.0, Math.PI], [15, 0, -2.5, 1.0, 0], [-26, 0, 1, 1.1, Math.PI + 0.3], [26, 0, 1, 1.1, -0.3]]; // the grey-box's: ±15 m and ±26 m, leaning out
  for (const p of NEAR_PALMS) PALMS.push(p);
  {
    const tri = new THREE.InstancedMesh(palmGeo.trunk, palmMats.trunk, PALMS.length), cro = new THREE.InstancedMesh(palmGeo.crown, palmMats.crown, PALMS.length);
    PALMS.forEach(([x, y, z, s, r], i) => { m4.compose(ps.set(x, y, z), q.setFromEuler(new THREE.Euler(0, r, 0)), sc.set(s, s, s)); tri.setMatrixAt(i, m4); cro.setMatrixAt(i, m4); });
    scene.add(refl(tri), refl(cro));
  }
  // boats moored along the quays, and a lit water taxi that crosses now and then
  const boatGeo = mergeGeos([tint(place(new THREE.BoxGeometry(3.2, 1.2, 9), { p: [0, 0.4, 0] }), 0xf2f2f0), tint(place(new THREE.BoxGeometry(2.2, 1.3, 3.4), { p: [0, 1.6, 0.8] }), 0xe8e8ea), tint(place(new THREE.ConeGeometry(1.6, 3, 4), { p: [0, 0.4, -5.5], r: [-Math.PI / 2, Math.PI / 4, 0], s: [1, 1, 0.6] }), 0xf2f2f0)], { color: true });
  {
    const spots = []; for (const s of [-1, 1]) for (let z = -70; z > -520; z -= 60 + R() * 60) spots.push([s * (LAKE.x - 8), z]);
    const im = new THREE.InstancedMesh(boatGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), spots.length);
    spots.forEach(([x, z], i) => { m4.compose(ps.set(x, WY, z), q.identity(), sc.set(1, 1, 1)); im.setMatrixAt(i, m4); });
    scene.add(refl(im));
  }
  const taxi = (() => { const g = new THREE.Group(); g.add(new THREE.Mesh(boatGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: 0x443322, emissiveIntensity: 0.5 })));
    const l = glowPoints([{ p: [0, 2.6, 0.8], c: 0xffd8a0, s: 3, k: 1 }, { p: [1.2, 1.1, -3], c: 0x40ff60, s: 1.4 }, { p: [-1.2, 1.1, -3], c: 0xff4040, s: 1.4 }], { size: 1 }); g.add(l);
    g.visible = false; scene.add(refl(g)); return { g, l, t0: -1 }; })();
  let nextTaxi = 18;
  anims.push((t, dt) => {
    nextTaxi -= dt; if (nextTaxi <= 0 && taxi.t0 < 0) { taxi.t0 = t; nextTaxi = 50 + R() * 30; }
    if (taxi.t0 >= 0) { const u = (t - taxi.t0) * 5.5; taxi.g.visible = true; taxi.g.position.set(-LAKE.x + 20 + u, WY, -470); taxi.g.rotation.y = -Math.PI / 2; if (u > 2 * LAKE.x - 40) { taxi.t0 = -1; taxi.g.visible = false; } }
    sizePoints(taxi.l, camera, renderer);
  });

  /* ---------- the terrace: travertine paving, a balustrade with a gap in front of the ball, urns, lamps ---------- */
  const TLAMPS = [[-27.5, 4.4, -3.6], [27.5, 4.4, -3.6], [-17, 4.4, 6], [17, 4.4, 6], [-6, 4.4, 9], [6, 4.4, 9]]; // the grey-box's lamps at the terrace's ends, and pools behind you
  const pooled = m => { // warm lamp pools baked into the terrace's stone
    m.onBeforeCompile = sh => {
      sh.uniforms.uL = { value: TLAMPS.map(p => new THREE.Vector3(...p)) };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos; uniform vec3 uL[6];' + GLSL_NOISE)
        .replace('#include <map_fragment>', `#include <map_fragment>
vec2 tile = vWPos.xz / vec2(0.9, 0.6); vec2 tf = abs(fract(tile) - 0.5);
float joint = smoothstep(0.46, 0.5, max(tf.x, tf.y)) * step(abs(vWPos.y), 0.05);
diffuseColor.rgb *= (0.86 + 0.22 * h21(floor(tile))) * (0.92 + 0.12 * fb(vWPos.xz * 3.0)) * (1.0 - 0.45 * joint);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
for (int i = 0; i < 6; i++) { vec3 d = vWPos - uL[i]; float r2 = dot(d, d); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.62, 0.32) * 1.5 / (r2 + 5.0); }`);
    };
    return m;
  };
  const terraceMat = pooled(new THREE.MeshStandardMaterial({ color: 0xb9a98e, roughness: 0.75 }));
  {
    const floor = new THREE.Mesh(place(new THREE.BoxGeometry(TERR.x * 2, 0.5, TERR.z1 - TERR.z0), { p: [0, -0.25, (TERR.z0 + TERR.z1) / 2] }), terraceMat);
    const wall = new THREE.Mesh(place(new THREE.BoxGeometry(TERR.x * 2, 4.2, 1.2), { p: [0, WY / 2 - 0.2, TERR.z0 - 0.3] }), terraceMat);
    scene.add(refl(floor), refl(wall));
    { const m = hittingMat(1.6); m.position.z = 0.15; scene.add(m); } // the grey-box's green square, 1.6 m
    // the balustrade: piers, a top rail and turned balusters, with the gap in front of the ball
    const gap = 5, parts = [], bal = [], RAIL = 1.05;
    for (const s of [-1, 1]) {
      const x0 = s * gap, x1 = s * TERR.x;
      parts.push(place(new THREE.BoxGeometry(Math.abs(x1 - x0), 0.14, 0.42), { p: [(x0 + x1) / 2, RAIL, TERR.z0 + 0.2] }), place(new THREE.BoxGeometry(Math.abs(x1 - x0), 0.12, 0.38), { p: [(x0 + x1) / 2, 0.06, TERR.z0 + 0.2] }));
      for (let x = x0; Math.abs(x) <= TERR.x; x += s * 4.2) parts.push(place(new THREE.BoxGeometry(0.5, RAIL + 0.12, 0.5), { p: [x, (RAIL + 0.12) / 2, TERR.z0 + 0.2] }));
      for (let x = x0 + s * 0.4; Math.abs(x) < TERR.x - 0.3; x += s * 0.28) bal.push(x);
    }
    const prof = [[0.05, 0], [0.075, 0.06], [0.055, 0.14], [0.1, 0.33], [0.055, 0.53], [0.065, 0.6], [0.05, 0.67]].map(([r, y]) => new THREE.Vector2(r, y));
    const bg = new THREE.LatheGeometry(prof, 8);
    const bim = new THREE.InstancedMesh(bg, terraceMat, bal.length);
    bal.forEach((x, i) => { m4.compose(ps.set(x, 0.12, TERR.z0 + 0.2), q.identity(), sc.set(1, (RAIL - 0.12) / 0.67, 1)); bim.setMatrixAt(i, m4); });
    const stone = new THREE.Mesh(mergeGeos(parts), terraceMat);
    scene.add(refl(stone), refl(bim));
    // cast-iron lamp posts with two globes, at the gap and along the terrace
    const lp = [];
    for (const [x, y, z] of TLAMPS) {
      if (y < 3) { lp.push(between([x, 0.95, z], [x, y - 0.25, z], 0.045, 0.035, 8), place(new THREE.CylinderGeometry(0.1, 0.13, 0.12, 8), { p: [x, 1.0, z] }), place(new THREE.ConeGeometry(0.2, 0.22, 8), { p: [x, y + 0.24, z] })); continue; } // a lantern on a pier
      lp.push(between([x, 0, z], [x, y - 0.3, z], 0.07, 0.05, 8), place(new THREE.CylinderGeometry(0.16, 0.22, 0.5, 8), { p: [x, 0.25, z] }), place(new THREE.BoxGeometry(1.0, 0.06, 0.06), { p: [x, y - 0.25, z] }));
    }
    scene.add(refl(new THREE.Mesh(mergeGeos(lp), new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.5, metalness: 0.4 }))));
    const globes = glowPoints(TLAMPS.flatMap(([x, y, z]) => (y < 3 ? [{ p: [x, y, z], c: 0xffcf8f, s: 0.62, k: 1.5 }, { p: [x, y, z], c: 0xffa860, s: 2.6, k: 0.4 }] : [{ p: [x - 0.48, y, z], c: 0xffcf8f, s: 0.75, k: 1.4 }, { p: [x + 0.48, y, z], c: 0xffcf8f, s: 0.75, k: 1.4 }, { p: [x, y, z], c: 0xffa860, s: 4.5, k: 0.35 }])), { size: 1 });
    scene.add(refl(globes)); anims.push(() => sizePoints(globes, camera, renderer));
  }

  /* ---------- the lake: a dark mirror with ripples, lights stretched into streaks ---------- */
  const mirrorRT = new THREE.WebGLRenderTarget(2, 2, { encoding: THREE.sRGBEncoding });
  const mcam = camera.clone(); mcam.layers.set(REFL);
  const mVP = new THREE.Matrix4(), mirrorClip = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -WY - 0.08)];
  const waterMat = new THREE.ShaderMaterial({
    uniforms: { uRef: { value: mirrorRT.texture }, uVP: { value: mVP }, uT: { value: 0 }, uGlow: { value: GLOW_DIR }, uRip: { value: new THREE.Vector4(0, 0, -99, 0) }, uRip2: { value: new THREE.Vector4(0, 0, -99, 0) } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D uRef; uniform mat4 uVP; uniform float uT; uniform vec3 uGlow; uniform vec4 uRip, uRip2; varying vec3 vW;
      ${GLSL_NOISE}
      ${SKY_GLSL}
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
        vec3 base = vec3(0.012, 0.03, 0.075);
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
  // a jet is a camera-facing quad standing on the water: a bright core streaming up into a plume of spray at the top,
  // lit from below in its colour. Attributes per instance: aJ = [height, width, seed, kind], aC = colour, aK = kick
  // (a burst on top of the height: a hit, the finale)
  const jetGeo = new THREE.PlaneGeometry(2, 1, 1, 12); jetGeo.translate(0, 0.5, 0);
  const jetMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uFin: { value: 0 }, uShow: { value: 0 } },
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
        vec3 p = base + right * u * w * spread + vec3(aL.x * uFin * v * h, v * h * 1.08, aL.y * uFin * v * h); // the finale leans the rings' jets out and the crown's in
        vU = vec2(u, v); vH = h; vSeed = seed; vK = k;
        vec3 show = mix(mix(vec3(${SHOW[0].join(',')}), vec3(${SHOW[1].join(',')}), 0.5 + 0.5 * sin(uT * 0.21 + seed * 6.0 + base.x * 0.01)), vec3(${SHOW[2].join(',')}), 0.5 + 0.5 * sin(uT * 0.13 + 2.0 + base.z * 0.01));
        vC = k < 0.5 ? show : aC;
        vA = (k < 0.5 ? mix(0.75, 1.25, uFin) : 1.0) * (1.0 + 0.25 * min(aK.x, 1.2));
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `uniform float uT; varying vec2 vU; varying vec3 vC; varying float vH; varying float vSeed; varying float vA; varying float vK;
      ${GLSL_NOISE}
      void main(){
        float x = abs(vU.x), v = vU.y;
        float core = exp(-x * x * 7.0), mist = exp(-x * x * 1.6);
        float flow = fb(vec2(vU.x * 3.0 + vSeed * 9.0, v * vH * 0.18 - uT * 2.6));
        float body = vK > 0.5 && vK < 1.5 ? core * (0.95 + 0.3 * flow) + mist * 0.1 * flow : core * (0.55 + 0.6 * flow) + mist * 0.22 * flow;
        float top = smoothstep(0.62, 0.92, v) * (1.0 - smoothstep(0.92, 1.0, v));
        body = mix(body, mist * flow * 0.9, vK > 0.5 && vK < 1.5 ? smoothstep(0.9, 0.99, v) : smoothstep(0.7, 0.95, v));
        float fade = smoothstep(0.0, 0.03, v) * (1.0 - smoothstep(0.88, 1.0, v));
        float lit = mix(1.0, 0.55, v);  // lit from below
        vec3 c = mix(vC * 1.3, vec3(1.0), core * 0.5 * (1.0 - v)) * lit;
        if (vK > 0.5) c = mix(vC * 1.4, vec3(0.92, 0.96, 1.0), smoothstep(0.02, 0.3, v) * 0.85) * mix(1.0, 0.8, v); // white water, coloured by the light below it // white water, its colour from the light below
        gl_FragColor = vec4(c * body * fade * vA * 1.5, 1.0);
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
    for (const j of SHOWJ) if (Math.abs(j.x) < 20 && j.z > -200) j.h = 0.01; // never idle on the line
  }
  const showJets = jets(SHOWJ); scene.add(refl(showJets));
  // foam where each jet meets the water (a soft glow pool in its colour)
  const foam = glowPoints(SHOWJ.filter(j => j.h > 1).map(j => ({ p: [j.x, WY + 0.3, j.z], c: 0x9fb8ff, s: 7, k: 0.35 })), { size: 1 });
  scene.add(refl(foam)); anims.push(() => sizePoints(foam, camera, renderer));

  /* ---------- the gates and hoops, all water ---------- */
  const col3 = hex => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  const hoopMat = (hex, k = 1) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(hex) }, uA: { value: k } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uT, uA; uniform vec3 uC; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      ${GLSL_NOISE}
      void main(){
        float flow = fb(vec2(vUv.x * 60.0 - uT * 6.0, vUv.y * 4.0));
        float edge = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.4);
        float a = (0.35 + 0.9 * flow) * (0.4 + 0.9 * edge);
        vec3 c = mix(uC * 1.3, vec3(0.93, 0.96, 1.0), 0.5 + 0.25 * flow * (1.0 - edge));
        gl_FragColor = vec4(c * a * uA, 1.0);
      }`,
  });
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
      const outer = new THREE.Mesh(new THREE.TorusGeometry(rg.r, tube, 10, 80), m1), inner = new THREE.Mesh(new THREE.TorusGeometry(rg.perfect, tube * 0.5, 8, 48), m2);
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

  /* ---------- the map: a lit show board, top right ---------- */
  const mapBody = {
    yaw: -0.1,
    build(grp, { top }) {
      const board = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), top(new THREE.MeshStandardMaterial({ color: 0x3a0e18, roughness: 0.5, metalness: 0.3 })));
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), top(new THREE.MeshStandardMaterial({ color: 0xc9a14a, roughness: 0.3, metalness: 0.9, emissive: 0x3a2808 })));
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const g = cv.getContext('2d');
      g.fillStyle = '#3a0e18'; g.fillRect(0, 0, 256, 64); g.font = '700 38px "Saira Semi Condensed", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = '#ffb050'; g.shadowBlur = 12; g.fillStyle = '#ffe6b0'; g.fillText('THE SHOW', 128, 34);
      const ht = new THREE.CanvasTexture(cv); ht.encoding = THREE.sRGBEncoding;
      const head = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), top(new THREE.MeshBasicMaterial({ map: ht, toneMapped: false })));
      const NB = 30, bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), top(new THREE.MeshBasicMaterial({ toneMapped: false })), NB);
      bulbs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const cables = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), top(new THREE.MeshStandardMaterial({ color: 0x1c1a1e, roughness: 0.6, metalness: 0.6 })));
      const cables2 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), cables.material);
      [[board, 19], [trim, 18], [head, 21], [bulbs, 21], [cables, 18], [cables2, 18]].forEach(([m, o]) => { m.renderOrder = o; m.frustumCulled = false; grp.add(m); });
      const c = new THREE.Color(); let layout = null;
      return {
        layout({ sw, sh, pad }) {
          const W = sw + pad * 3.2, H = sh + pad * 3.2, hh = sh * 0.16;
          board.scale.set(W, H, 0.004); board.position.set(0, 0, -0.004);
          trim.scale.set(W + pad * 0.8, H + pad * 0.8 + hh * 1.1, 0.003); trim.position.set(0, hh * 0.55, -0.006);
          head.scale.set(W * 0.8, hh, 1); head.position.set(0, H / 2 + hh * 0.5, -0.001);
          const r = pad * 0.32; layout = { W, H, r };
          for (const [m, sx] of [[cables, -1], [cables2, 1]]) { m.scale.set(pad * 0.12, H * 3, pad * 0.12); m.position.set(sx * W * 0.34, H / 2 + hh * 1.1 + H * 1.5, -0.006); }
          for (let i = 0; i < NB; i++) { const f = i / NB, per = 2 * (W + H), d = f * per; let x, y; if (d < W) { x = -W / 2 + d; y = H / 2; } else if (d < W + H) { x = W / 2; y = H / 2 - (d - W); } else if (d < 2 * W + H) { x = W / 2 - (d - W - H); y = -H / 2; } else { x = -W / 2; y = -H / 2 + (d - 2 * W - H); }
            m4.compose(ps.set(x, y, 0.001), q.identity(), sc.set(r, r, r * 0.3)); bulbs.setMatrixAt(i, m4); }
          bulbs.instanceMatrix.needsUpdate = true;
        },
        tick(t) { for (let i = 0; i < NB; i++) { const on = (Math.floor(t * 6) + i) % 3 === 0; bulbs.setColorAt(i, c.setRGB(1.6, 1.15, 0.55).multiplyScalar(on ? 1 : 0.28)); } if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true; },
      };
    },
  };

  function aimShadows() { }
  let lastT = 0;
  return {
    ...st, groundAt, surfaceAt, safeGround, aimShadows, voidY: WY, splashY: WY, guideColor: 0xffffff,
    dress, mapBody, payoff, splash,
    mapTheme: { bg: '#0d0710', grid: 'rgba(255,190,120,0.06)', band: 'rgba(255,170,90,0.18)', head: '#ffd9a0', accent: '#ffd257', line: '255,190,130', gateColor: '#8fe3ff', label: 'rgba(255,214,170,0.85)' },
    mapWords: { head: "TONIGHT'S SHOW", short: 'SHOW', ready: 'SHOW READY', flight: 'IN THE AIR', gate: 'GATE', clear: 'CLEAR', perfectAll: 'PERFECT SHOW', all: 'FULL SHOW · ALL GATES', some: 'OF 3 GATES', off: 'MISSED CUE' },
    useSfx(s) { sfx = s; },
    reset() { gates = gates.filter(o => o.group.parent); },
    animate(t) {
      const dt = Math.max(0, Math.min(0.1, t - lastT)); lastT = t;
      jetMat.uniforms.uT.value = t; waterMat.uniforms.uT.value = t;
      for (const f of anims) f(t, dt);
      gates = gates.filter(o => o.group.parent);
    },
  };
}
