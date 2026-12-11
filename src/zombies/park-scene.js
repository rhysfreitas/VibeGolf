// The old park at night, as a blockout (global THREE, r147): the arcade building where the four paths
// cross, its boarded windows and range mats, the four fields and their landmarks, a low moon, ground fog,
// dead neon. Everything world-fixed lives under `root`; the page moves `root` so the window you're at has
// its ball at the origin facing −z (the shot view's frame), so the shared shot view, aim line and kit
// work unchanged. Art pass 1 (10 December 2026) is park-art.js.
//
//   const P = createParkScene(container, PARK);
//   P.setFrame(station)          // put that window's ball at the origin, facing −z
//   P.toWorld(v) / P.toScene(v)  // between the scene's frame and the park's
//   P.groundAt(x, z)             // scene frame, for the physics (floors inside the building)
//   P.boards[winId]              // the board meshes, P.setBoards(winId, n, max)
//   P.animate(t, dt)

import { createStage, fbm, rng, GLSL_NOISE } from '../world/stage.js';
import { createMerger, canvasTex } from './build-kit.js';
import { BALLS } from './balls.js';
import { drawIcon } from './ball-icons.js';
import { weather, weatherGround, addParkArt } from './park-art.js';
import { addParkFill } from './park-fill.js';
import { YD, makeGround, fieldFrame, fromField, halfWidth, windowOf, facing, toField, contraptionAt } from './park-map.js';

const C = c => new THREE.Color(c);

// a flat wall from a 2D outline (u along the wall, v up) with rectangular holes, extruded `t` thick
function wallGeo(outline, holes, t) {
  const sh = new THREE.Shape(outline.map(([u, v]) => new THREE.Vector2(u, v)));
  for (const [u0, v0, u1, v1] of holes) sh.holes.push(new THREE.Path([new THREE.Vector2(u0, v0), new THREE.Vector2(u1, v0), new THREE.Vector2(u1, v1), new THREE.Vector2(u0, v1)]));
  const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }); g.translate(0, 0, -t / 2); return g;
}


export function createParkScene(container, map, { lowq = false } = {}) {
  const R = rng(4101);
  const st = createStage(container, {
    elev: 13, az: 12, sunColor: 0xa9bde8, sunInt: 1.55, exposure: 1.05,
    hemiSky: 0x2a3858, hemiGround: 0x0c0b0a, hemiInt: 0.42, fogColor: 0x0b1018, shadowBox: 30,
  });
  const { renderer, scene, camera, sun, hemi } = st;
  st.sky.visible = false; scene.environment = null;
  scene.fog = new THREE.FogExp2(0x111a28, 0.0052);
  camera.far = 5000; camera.near = 0.05;
  const root = new THREE.Group(); root.name = 'park'; scene.add(root);
  const B = map.building, FG = map.floors.ground, FL = map.floors.loft;
  const ground0 = makeGround(map);
  const frames = Object.fromEntries(map.fields.map(f => [f.id, fieldFrame(map, f)]));

  // the moon: low in the north-north-east, ahead of you from the start window (rim light on the zombies)
  const moonW = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 13), THREE.MathUtils.degToRad(180 - 12)); // az measured so it sits north
  moonW.set(Math.sin(THREE.MathUtils.degToRad(14)) * Math.cos(THREE.MathUtils.degToRad(13)), Math.sin(THREE.MathUtils.degToRad(13)), -Math.cos(THREE.MathUtils.degToRad(14)) * Math.cos(THREE.MathUtils.degToRad(13)));
  root.add(sun, sun.target);
  sun.color.set(0xa9bde8);
  sun.shadow.mapSize.set(lowq ? 1024 : 2048, lowq ? 1024 : 2048);
  const fill = new THREE.DirectionalLight(0x6f86b8, 0.28); root.add(fill, fill.target); // cool fill from behind, so faces read

  /* ---------------- sky dome (from the look test) ---------------- */
  const skyU = { uMoon: { value: moonW.clone() }, uT: { value: 0 }, uFlash: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4000, 40, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position + cameraPosition, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vDir; uniform vec3 uMoon; uniform float uT; uniform float uFlash;
${GLSL_NOISE}
float h31(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
void main(){
  vec3 d = normalize(vDir); float h = d.y;
  vec3 c = mix(vec3(0.05, 0.065, 0.10), vec3(0.008, 0.01, 0.022), smoothstep(-0.02, 0.5, h));
  c += vec3(0.09, 0.05, 0.06) * exp(-max(h, 0.0) * 22.0) * smoothstep(-0.1, 0.0, h);
  c += vec3(0.05, 0.13, 0.13) * exp(-max(h, 0.0) * 9.0) * smoothstep(-0.08, 0.0, h); // a stormy teal glow low over the park, so the rides stand out against it
  vec3 sp = d * 240.0, cell = floor(sp); float r = h31(cell);
  c += vec3(0.85, 0.9, 1.0) * step(0.983, r) * smoothstep(0.3, 0.0, length(fract(sp) - 0.5)) * smoothstep(0.04, 0.25, h) * (0.5 + 0.5 * sin(uT * (1.5 + r * 4.0) + r * 30.0));
  float a = acos(clamp(dot(d, uMoon), -1.0, 1.0));
  vec2 mp = vec2(dot(d, normalize(cross(uMoon, vec3(0.0, 1.0, 0.0)))), d.y - uMoon.y) * 26.0;
  c = mix(c, vec3(1.0, 0.93, 0.82) * (0.6 + 0.45 * smoothstep(0.3, 0.7, fb(mp + 3.0))), smoothstep(0.034, 0.03, a));
  c += vec3(0.5, 0.55, 0.68) * (exp(-a * 9.0) * 0.32 + exp(-a * 2.6) * 0.07);
  vec2 cp = d.xz / max(d.y + 0.06, 0.04) * 0.5 + vec2(uT * 0.003, 0.0);
  float cl = smoothstep(0.45, 0.8, fb(cp * 1.4)) * smoothstep(-0.02, 0.12, h);
  c = mix(c, vec3(0.04, 0.06, 0.07) + vec3(0.4, 0.45, 0.58) * exp(-a * 4.5) * 0.45 + vec3(0.06, 0.09, 0.08) * exp(-max(h, 0.0) * 6.0), cl * 0.85);
  c += vec3(0.55, 0.6, 0.8) * uFlash * (0.25 + cl * 0.9) * smoothstep(-0.05, 0.3, h) * (0.6 + 0.4 * fb(d.xz * 3.0));
  gl_FragColor = vec4(c, 1.0);
}`,
  }));
  dome.renderOrder = -1; dome.frustumCulled = false; scene.add(dome);

  /* ---------------- the ground ---------------- */
  // paved: the Midway's avenue, the whole Carousel plaza, a path round the building and the four paths
  const paveW = (x, z) => {
    const r = Math.max(Math.abs(x) - B.x1, Math.abs(z) - B.z1);
    let p = r < 7 ? 1 : 0;
    for (const f of map.fields) {
      const { d, l } = toField(frames[f.id], x, z);
      if (d < -2 || d > f.length + 6) continue;
      if (f.paved && Math.abs(l) < halfWidth(f, d) * 0.9) p = 1;
      else if (Math.abs(l) < (f.id === 'midway' ? 13 : 3.5)) p = 1;
    }
    return p;
  };
  const N = lowq ? 180 : 220;
  const geo = new THREE.PlaneGeometry(2, 2, N, N); geo.rotateX(-Math.PI / 2);
  { // a grid stretched out from the building: about 2 m a cell over the fields, coarse far away
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), cc = new THREE.Color();
    const mx = u => 280 * u + 2600 * Math.sign(u) * Math.abs(u) ** 6;
    for (let i = 0; i < pos.count; i++) {
      const x = mx(pos.getX(i)), z = mx(pos.getZ(i)), y = groundRaw(x, z);
      pos.setXYZ(i, x, y, z);
      const pv = paveW(x, z), n = fbm(x * 0.05, z * 0.05);
      if (pv) cc.setRGB(0.28 + 0.08 * n, 0.27 + 0.07 * n, 0.26 + 0.06 * n); else cc.setRGB(0.36 + 0.12 * n, 0.38 + 0.1 * n, 0.27 + 0.06 * n);
      col.set([cc.r, cc.g, cc.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
  }
  function groundRaw(x, z) { // the park, with the lake bed below the boardwalk and a little roll off the paths
    const y = ground0(x, z), r = Math.hypot(x, z);
    return y + (fbm(x * 0.02 + 7, z * 0.02) - 0.5) * 1.2 * Math.min(1, Math.max(0, (r - 60) / 80)) * (paveW(x, z) ? 0.25 : 1);
  }
  const groundTex = canvasTex(256, 256, (g, S) => {
    const im = g.createImageData(S, S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const n = fbm(x / 22, y / 22), m = fbm(x / 5 + 40, y / 5), k = (y * S + x) * 4;
      const v = 120 + 70 * m + (n - 0.5) * 60;
      im.data[k] = v; im.data[k + 1] = v; im.data[k + 2] = v * 0.92; im.data[k + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }, { repeat: [520, 520] });
  const ground = new THREE.Mesh(geo, weatherGround(new THREE.MeshStandardMaterial({ map: groundTex, vertexColors: true, roughness: 0.96 })));
  ground.receiveShadow = true; root.add(ground);
  // the lake past the boardwalk
  const ferris = frames.ferris;
  const lakeY = -6.15 * YD;
  { const [lx, lz] = fromField(ferris, 380, 0);
    const lake = new THREE.Mesh(new THREE.PlaneGeometry(900, 300), new THREE.MeshStandardMaterial({ color: 0x0a1220, roughness: 0.12, metalness: 0.6 }));
    lake.rotation.x = -Math.PI / 2; lake.position.set(lx, lakeY, lz); root.add(lake); }

  /* ---------------- materials ---------------- */
  const woodTex = canvasTex(64, 256, (g) => {
    g.fillStyle = '#6b5440'; g.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${30 + R() * 40},${20 + R() * 25},${12 + R() * 15},${0.25 + R() * 0.4})`; g.lineWidth = 0.5 + R() * 2; const x = R() * 64; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + R() * 6 - 3, 80, x + R() * 6 - 3, 170, x + R() * 4 - 2, 256); g.stroke(); }
    for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(30,20,14,0.7)'; g.beginPath(); g.ellipse(R() * 64, R() * 256, 3 + R() * 3, 6 + R() * 5, 0, 0, 7); g.fill(); }
  });
  const boardMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.85, color: 0xb0a090 });
  // art pass 1: rust streaks, peeling paint and grime on everything merged (park-art.js)
  const vc = weather(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.05 }), { rust: 0.6, peel: 1 });
  const vcMetal = weather(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.5 }), { rust: 1, peel: 0.7 });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: true });

  /* ---------------- the building ---------------- */
  const bld = createMerger(), plaster = 0x4a4540, brick = 0x3d3632, trim = 0x2c2a28, floorC = 0x34312d, inner = 0x37332f;
  const T = 0.3, EAVE = FL + 2.0, RIDGE = EAVE + 3.6; // the loft has headroom at its edges (stage 2)
  const win = id => windowOf(map, id);
  const hole = (w, along) => { const h = w.w / 2; return [along - h, FG + 0.15, along + h, FG + 3.3]; };
  const loftHole = (w, along) => { const h = w.w / 2; return [along - h, FL + 0.08, along + h, FL + 2.9]; };
  { // north and south gable walls (x along), east and west walls (z along)
    const gable = [[B.x0 - T, 0], [B.x1 + T, 0], [B.x1 + T, EAVE], [0, RIDGE], [B.x0 - T, EAVE]];
    const gN = wallGeo(gable, [hole(win('N'), win('N').at[0]), loftHole(win('UN'), win('UN').at[0])], T);
    bld.add(gN, brick, 0, 0, B.z0);
    const gS = wallGeo(gable, [hole(win('S'), win('S').at[0]), loftHole(win('US'), win('US').at[0])], T);
    bld.add(gS, brick, 0, 0, B.z1);
    // east and west: u runs along −z so that +u is world... built in the x-y plane and turned
    const side = [[B.z0, 0], [B.z1, 0], [B.z1, EAVE], [B.z0, EAVE]];
    const gE = wallGeo(side, [hole(win('E'), win('E').at[1])], T); gE.rotateY(-Math.PI / 2); bld.add(gE, brick, B.x1, 0, 0);
    const gW = wallGeo(side, [hole(win('W'), win('W').at[1])], T); gW.rotateY(-Math.PI / 2); bld.add(gW, brick, B.x0, 0, 0);
    // a plinth and porch slab round the base, the ground floor, the loft floor (holes for the stairs)
    bld.box(B.x1 - B.x0 + 1.2, 0.5, B.z1 - B.z0 + 1.2, 0x2e2b28, 0, 0.25, 0);
    bld.box(B.x1 - B.x0, FG, B.z1 - B.z0, floorC, 0, FG / 2, 0);
    const lf = wallGeo([[B.x0, B.z0], [B.x1, B.z0], [B.x1, B.z1], [B.x0, B.z1]], [[-11.6, -8.4, -8.6, -2.2], [8.6, 2.2, 11.6, 8.4]], 0.25);
    lf.rotateX(Math.PI / 2); bld.add(lf, 0x3a3029, 0, FL + 0.125 - 0.25, 0);
    // the partition between the arcade and the wing, with door A
    const dA = map.doors.find(d => d.id === 'A');
    const part = wallGeo([[B.x0, FG], [B.x1, FG], [B.x1, FL], [B.x0, FL]], [[dA.at[0] - 0.9, FG, dA.at[0] + 0.9, FG + 2.5]], 0.25);
    bld.add(part, inner, 0, 0, dA.at[1]);
    // the roof: two slopes, the ridge running north–south, gables open at each end of the loft
    const half = B.x1 - B.x0, slope = Math.atan2(RIDGE - EAVE, half / 2 + 0.6), L = Math.hypot(half / 2 + 0.6, RIDGE - EAVE) + 0.2;
    for (const s of [-1, 1]) bld.box(L, 0.22, B.z1 - B.z0 + 1.0, 0x24221f, s * (half / 4 + 0.3), (EAVE + RIDGE) / 2 + 0.12, 0, 0, 0, s * -slope);
    // roof beams in the loft
    for (let z = B.z0 + 1.5; z < B.z1; z += 3) { bld.box(half, 0.24, 0.24, 0x3a2a1e, 0, EAVE + 0.1, z); bld.box(0.2, RIDGE - EAVE - 0.3, 0.2, 0x3a2a1e, 0, (EAVE + RIDGE) / 2 - 0.1, z); }
    // window trims and sills, the loft's rails
    for (const w of map.windows) {
      const [fx, fz] = facing(w.heading), side2 = [-fz, fx], y0 = w.upper ? FL + 0.08 : FG + 0.15, y1 = w.upper ? FL + 2.9 : FG + 3.3;
      const cx = w.at[0], cz = w.at[1], ry = Math.atan2(side2[0], side2[1]) - Math.PI / 2;
      bld.box(w.w + 0.3, 0.12, 0.5, 0x2b2520, cx, y0 - 0.02, cz, 0, ry, 0); // sill
      bld.box(w.w + 0.3, 0.16, 0.36, trim, cx, y1 + 0.06, cz, 0, ry, 0);
      if (w.upper) for (const h of [0.55, 1.05]) bld.box(w.w, 0.07, 0.07, 0x3a2e24, cx - fx * 0.1, FL + h, cz - fz * 0.1, 0, ry, 0);
      if (w.upper) for (let k = -2; k <= 2; k++) bld.box(0.07, 1.05, 0.07, 0x3a2e24, cx + side2[0] * k * 1.2 - fx * 0.1, FL + 0.55, cz + side2[1] * k * 1.2 - fz * 0.1);
    }
    // the stairs: B up the west wall of the arcade, C up the east wall of the wing
    const stair = (x, zLow, zTop, dir) => { const n = 17; for (let i = 0; i < n; i++) { const y = FG + (FL - FG) * (i + 1) / n, z = zLow + (zTop - zLow) * (i + 0.5) / n; bld.box(2.4, y - FG, Math.abs(zTop - zLow) / n + 0.02, 0x3a3029, x, FG + (y - FG) / 2, z); } bld.box(0.08, 1.0, Math.abs(zTop - zLow), 0x2a2420, x + dir * 1.25, (FG + FL) / 2 + 0.6, (zLow + zTop) / 2, Math.atan2(FL - FG, Math.abs(zTop - zLow)) * (zTop < zLow ? 1 : -1)); };
    stair(-10.1, -2.4, -8.2, 1); stair(10.1, 2.4, 8.2, -1);
  }
  const building = bld.mesh(vc); building.castShadow = true; building.receiveShadow = true; root.add(building);

  /* ---------------- inside: dead arcade cabinets, the claw machine, the range kit ---------------- */
  const ins = createMerger(), glow = createMerger();
  const flicker = [];               // bulbs that stutter: [mesh index range is overkill, so a few sprites]
  {
    // dead cabinets along the partition and the west side
    const cab = (x, z, ry, col) => {
      ins.box(0.75, 1.75, 0.7, col, x, FG + 0.88, z, 0, ry, 0);
      ins.box(0.78, 0.3, 0.5, 0x15151a, x + Math.sin(ry) * -0.12, FG + 1.95, z + Math.cos(ry) * -0.12, 0, ry, 0);
      glow.box(0.55, 0.42, 0.02, R() < 0.25 ? 0x0c2a22 : 0x06080a, x + Math.sin(ry) * 0.36, FG + 1.35, z + Math.cos(ry) * 0.36, -0.25, ry, 0);
    };
    for (let i = 0; i < 6; i++) cab(-6 + i * 0.9, 0.35, Math.PI, [0x3a1d38, 0x1d2a3a, 0x3a2a1d, 0x1d3a2a][i % 4]);
    for (let i = 0; i < 4; i++) cab(-7.8, -6.5 + i * 0.95, Math.PI / 2, [0x2a1d3a, 0x3a1d1d][i % 2]);
    // the wing's old workshop: ride parts, a bumper car on blocks, a carousel horse on its pole, a bench
    ins.box(1.7, 0.55, 1.1, 0x2a6a8a, 7.5, FG + 0.75, 6.4, 0, 0.3, 0); ins.box(1.9, 0.18, 1.3, 0x202020, 7.5, FG + 0.42, 6.4, 0, 0.3, 0);
    for (const [dx, dz] of [[-0.6, -0.3], [0.6, 0.3]]) ins.box(0.4, 0.33, 0.4, 0x5a4a38, 7.5 + dx, FG + 0.16, 6.4 + dz);
    ins.cyl(0.03, 0.03, 0.9, 6, 0x9a9a9a, 7.7, FG + 1.25, 6.3);
    ins.box(0.32, 0.75, 1.35, 0xd8d0c0, 6.8, FG + 1.25, 4.2, 0, 0.6, 0); ins.cyl(0.04, 0.04, 2.6, 6, 0xb09050, 6.8, FG + 1.3, 4.2);
    ins.box(0.28, 0.5, 0.3, 0xd8d0c0, 6.8 + Math.sin(0.6) * 0.7, FG + 1.75, 4.2 + Math.cos(0.6) * 0.7, 0.5, 0.6, 0);
    for (let i = 0; i < 3; i++) ins.box(0.55 + R() * 0.3, 0.5 + R() * 0.4, 0.55, [0x4a3a2a, 0x3a3a3a, 0x5a2a20][i % 3], -10.9 + i * 0.45, FG + 0.3 + (i === 1 ? 0.5 : 0), 8.45 - (i % 2) * 0.1);
    // the loft: crates, a rolled banner, old signs stacked against the beams
    for (let i = 0; i < 7; i++) { const x = (R() < 0.5 ? -1 : 1) * (1.5 + R() * 2.5), z = -7.6 + R() * 2.2; ins.box(0.8 + R() * 0.5, 0.6 + R() * 0.5, 0.8, 0x4a3a28, x, FL + 0.35, z, 0, R(), 0); }
    for (let i = 0; i < 3; i++) ins.box(2.2, 1.1, 0.06, [0x5a2a2a, 0x2a3a5a, 0x5a4a2a][i], -1.5 + i * 0.4, FL + 0.6, 7.6 - i * 0.1, -0.3, 0, 0);
  }
  /* ---------------- what you buy: machines, prize booths, the claw machines, the High striker (stage 2) ---------------- */
  // Every item is built from the map's data at its spot, facing its way; a lit sign over each (one atlas, one draw).
  const SIGNS = [];
  const signAt = (text, sub, color, p, th, w = 1.3, h = 0.65) => SIGNS.push({ text, sub, color, p, th, w, h });
  const itemFrame = it => {
    const [fx, fz] = facing(it.face), th = Math.atan2(fx, fz), fy = it.room === 'loft' ? FL : FG;
    return { th, fy, P: (u, y, v) => [it.at[0] + fz * u + fx * v, fy + y, it.at[1] - fx * u + fz * v] };
  };
  // the balls' colours and icons come from balls.js / ball-icons.js, so the machine matches the sleeve and the tracer
  const ballCol = Object.fromEntries(Object.entries(BALLS).map(([k, b]) => [k, new THREE.Color(b.color).getHex()]));
  const MACH = ['cluster', 'skipper', 'fire', 'freeze', 'mine'];
  const plaqueTex = canvasTex(1280, 256, (g) => {
    MACH.forEach((id, i) => {
      const x0 = i * 256, col = BALLS[id].color;
      g.fillStyle = '#1e3024'; g.fillRect(x0, 0, 256, 256);
      g.fillStyle = col; g.fillRect(x0, 0, 256, 26); g.fillRect(x0, 230, 256, 26);
      g.fillStyle = '#0c120e'; g.beginPath(); g.arc(x0 + 128, 100, 58, 0, 7); g.fill();
      g.strokeStyle = col; g.lineWidth = 9; g.beginPath(); g.arc(x0 + 128, 100, 58, 0, 7); g.stroke();
      drawIcon(g, id, x0 + 128, 100, 76, col);
      g.fillStyle = '#e8dcbc'; g.textAlign = 'center'; g.font = '700 40px "Arial Narrow", Arial, sans-serif'; g.fillText(BALLS[id].name.toUpperCase(), x0 + 128, 196);
      g.font = '600 17px "Arial Narrow", Arial, sans-serif'; g.fillStyle = 'rgba(232,220,188,0.75)'; g.fillText('RANGE BALLS · SLEEVE OF 3', x0 + 128, 220);
      for (let k = 0; k < 260; k++) { g.fillStyle = `rgba(${10 + Math.random() * 40},${8 + Math.random() * 20},4,${Math.random() * 0.45})`; g.fillRect(x0 + Math.random() * 256, Math.random() * 256, 1 + Math.random() * 9, 1 + Math.random() * 4); }
      for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(110,50,20,${0.3 + Math.random() * 0.4})`; const xx = x0 + Math.random() * 256; g.fillRect(xx, 26, 2 + Math.random() * 4, 40 + Math.random() * 120); } // rust runs
    });
  });
  const BALLNAME = { cluster: 'CLUSTER', skipper: 'SKIPPER', fire: 'FIRE', freeze: 'FREEZE', mine: 'MINE' };
  const PRICE = { cluster: 500, skipper: 500, fire: 1250, freeze: 1250, mine: 1500 };
  const perkCol = { quick: 0x6ad1ff, thick: 0xd8a060, sleeves: 0x8aff9a, wind: 0xff6a6a };
  const PERKNAME = { quick: 'QUICK FEET', thick: 'THICK BOARDS', sleeves: 'FULL SLEEVES', wind: 'SECOND WIND' };
  const claw = {}; let strikerPuck = null, strikerBell = null;
  const itemGlow = createMerger();
  for (const it of map.items) {
    const { th, fy, P } = itemFrame(it);
    if (it.kind === 'machine') { // a run-down range ball dispenser (Rhys, 10 December 2026, from a photo of one): a tall
      // green steel cabinet, a token door with locks, a basket of balls in the chute at its foot, a stripe and a plaque
      // in the ball's colour with its icon. The colour and icon are the sleeve's, the tracer's and the effect's.
      const c = ballCol[it.ball], lean = (R() - 0.5) * 0.03;
      ins.box(1.12, 2.25, 0.76, 0x22362a, ...P(0, 1.125, 0), 0, th, lean);                        // the cabinet
      ins.box(1.16, 0.06, 0.8, 0x1a2a20, ...P(0, 2.27, 0), 0, th, lean);                          // its lid
      ins.box(1.0, 0.92, 0.03, 0x27402f, ...P(0, 1.02, 0.39), 0, th, 0);                          // the token door
      ins.box(0.03, 0.9, 0.03, 0x6a6a64, ...P(0.5, 1.02, 0.4), 0, th, 0);                         // its hinge
      for (const y of [1.32, 0.72]) ins.box(0.07, 0.13, 0.04, 0x9a9a92, ...P(-0.4, y, 0.41), 0, th, 0); // locks
      ins.box(0.12, 0.12, 0.02, 0xb0904a, ...P(-0.2, 1.33, 0.41), 0, th, 0);                       // the token plate
      itemGlow.box(0.05, 0.015, 0.01, 0xffc060, ...P(-0.2, 1.36, 0.425), 0, th, 0);                // its slot, lit
      ins.box(0.56, 0.44, 0.06, 0x060606, ...P(0, 0.26, 0.37), 0, th, 0);                          // the chute's opening
      for (const sx of [-0.3, 0.3]) ins.box(0.04, 0.48, 0.1, 0x8a8a84, ...P(sx, 0.26, 0.4), 0, th, 0);
      ins.box(0.64, 0.04, 0.1, 0x8a8a84, ...P(0, 0.5, 0.4), 0, th, 0);
      ins.cyl(0.19, 0.14, 0.27, 12, new THREE.Color(c).multiplyScalar(0.7).getHex(), ...P(0, 0.17, 0.42)); // the basket, in the ball's colour
      for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 0.03 + (k % 3) * 0.05; itemGlow.add(new THREE.SphereGeometry(0.045, 8, 6), k % 3 ? 0xd8d2c4 : c, ...P(Math.cos(a) * r, 0.33 + (k > 5 ? 0.03 : 0), 0.42 + Math.sin(a) * r)); }
      ins.box(1.14, 0.16, 0.78, c, ...P(0, 1.98, 0), 0, th, lean);                                 // the colour stripe
      // the plaque: one atlas for the five machines, each its own offset
      const pl = plaqueTex.clone(); pl.needsUpdate = true; pl.repeat.set(1 / 5, 1); pl.offset.set(MACH.indexOf(it.ball) / 5, 0);
      const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.66), new THREE.MeshStandardMaterial({ map: pl, emissive: 0xffffff, emissiveMap: pl, emissiveIntensity: 0.32, roughness: 0.75 }));
      plaque.position.set(...P(0, 1.68, 0.385)); plaque.rotation.y = th; root.add(plaque);
      signAt(BALLNAME[it.ball], `${PRICE[it.ball]}`, c, P(0, 2.78, -0.1), th);
    } else if (it.kind === 'perk') { // a prize booth: counter, striped awning, prizes
      const c = perkCol[it.perk];
      ins.box(2.2, 1.05, 0.8, 0x3a2a22, ...P(0, 0.53, 0.1), 0, th, 0);
      ins.box(2.3, 0.08, 0.95, 0x5a4030, ...P(0, 1.08, 0.12), 0, th, 0);
      ins.box(2.4, 2.4, 0.1, 0x2a2224, ...P(0, 1.2, -0.45), 0, th, 0);
      for (const sx of [-1.15, 1.15]) ins.box(0.08, 2.5, 0.08, 0x3a2a22, ...P(sx, 1.25, 0.5), 0, th, 0);
      for (let k = 0; k < 6; k++) ins.box(0.4, 0.06, 1.1, k % 2 ? c : 0xe8e0d0, ...P(-1.0 + k * 0.4, 2.55, 0.05), 0.25, th, 0);
      for (let k = 0; k < 5; k++) ins.add(new THREE.SphereGeometry(0.13 + R() * 0.06, 8, 6), [c, 0xd8b070, 0xe86a8a][k % 3], ...P(-0.8 + k * 0.4, 1.25 + R() * 0.05, -0.1));
      for (let k = 0; k < 4; k++) ins.box(0.3, 0.32, 0.25, [0x8a2a3a, 0x2a5a8a, 0x8a7a2a][k % 3], ...P(-0.7 + k * 0.45, 1.65 + (k % 2) * 0.35, -0.35), 0, th, 0);
      signAt(PERKNAME[it.perk], `${it.price}`, c, P(0, 2.95, 0.55), th, 1.7, 0.75);
    } else if (it.kind === 'box') { // a claw machine: the box. Only the one in use is lit
      ins.box(1.3, 0.9, 1.3, 0x6a1820, ...P(0, 0.45, 0), 0, th, 0); ins.box(1.34, 0.32, 1.34, 0x6a1820, ...P(0, 2.16, 0), 0, th, 0);
      for (const [u, v] of [[-0.62, -0.62], [0.62, -0.62], [-0.62, 0.62], [0.62, 0.62]]) ins.box(0.06, 1.0, 0.06, 0x2a1418, ...P(u, 1.45, v), 0, th, 0);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 1.2), new THREE.MeshBasicMaterial({ color: 0x1a1426, transparent: true, opacity: 0.65, toneMapped: false, depthWrite: false }));
      glass.position.set(...P(0, 1.45, 0)); glass.rotation.y = th; root.add(glass);
      const clawG = new THREE.Group(); clawG.position.set(...P(0, 1.85, 0)); root.add(clawG);
      const cm = new THREE.MeshStandardMaterial({ color: 0xb0b0b0, metalness: 0.8, roughness: 0.3 });
      { const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.4, 4), cm); wire.position.y = 0.2; clawG.add(wire); }
      for (let k = 0; k < 3; k++) { const pr = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.2, 0.02), cm); pr.position.set(Math.cos(k * 2.1) * 0.06, -0.08, Math.sin(k * 2.1) * 0.06); pr.rotation.set(Math.sin(k * 2.1) * 0.4, 0, -Math.cos(k * 2.1) * 0.4); clawG.add(pr); }
      for (let k = 0; k < 14; k++) ins.add(new THREE.SphereGeometry(0.1 + R() * 0.05, 7, 5), [0xc84a6a, 0x4a8ac8, 0xd8b84a, 0x6ac86a][k % 4], ...P((R() - 0.5) * 0.9, 1.0 + R() * 0.15, (R() - 0.5) * 0.9));
      signAt('CLAW', '950', 0xc86aff, P(0, 2.55, 0.66), th, 1.2, 0.5);
      claw[it.id] = { glass, claw: clawG, P, th, home: clawG.position.clone() };
    } else if (it.kind === 'upgrade') { // the High striker: a pole with a scale, a bell on top, a mallet
      ins.box(1.5, 0.2, 1.5, 0x3a2a22, ...P(0, 0.1, 0), 0, th, 0);
      ins.box(0.3, 3.7, 0.16, 0x5a2a2a, ...P(0, 2.05, -0.35), 0, th, 0);
      for (let k = 0; k < 10; k++) itemGlow.box(0.2, 0.26, 0.02, new THREE.Color().setHSL(0.33 - k * 0.033, 0.9, 0.35).getHex(), ...P(0, 0.6 + k * 0.33, -0.26), 0, th, 0);
      ins.box(0.6, 0.3, 0.6, 0x4a4a4a, ...P(0, 0.35, 0.1), 0, th, 0);
      ins.cyl(0.04, 0.04, 1.2, 6, 0x8a6a3a, ...P(0.55, 0.6, 0.3), 0, 0, 0.35); ins.box(0.3, 0.18, 0.18, 0x6a3a2a, ...P(0.75, 1.15, 0.3), 0, th, 0);
      strikerBell = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd8b040, metalness: 0.9, roughness: 0.25, emissive: 0x000000 }));
      strikerBell.position.set(...P(0, 3.95, -0.3)); root.add(strikerBell);
      strikerPuck = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.12), new THREE.MeshStandardMaterial({ color: 0xe8e0d0, roughness: 0.5 }));
      strikerPuck.position.set(...P(0, 0.45, -0.2)); strikerPuck.rotation.y = th; root.add(strikerPuck);
      strikerPuck.userData = { y0: fy + 0.45, y1: fy + 3.75, t: -1 };
      signAt('HIGH STRIKER', 'upgrade · 5000', 0xffd257, P(0, 2.6, 0.75), th, 1.7, 0.7);
    } else if (it.kind === 'controls') { // the ride controls: a console of big levers (the rides as traps come in stage 3)
      ins.box(1.8, 1.0, 0.7, 0x3a3e44, ...P(0, 0.5, 0), 0, th, 0); ins.box(1.8, 0.1, 0.8, 0x2a2e34, ...P(0, 1.05, 0), -0.3, th, 0);
      for (let k = 0; k < 4; k++) { ins.box(0.05, 0.45, 0.05, 0x9a9a9a, ...P(-0.6 + k * 0.4, 1.3, 0.05), 0.4, th, 0); itemGlow.add(new THREE.SphereGeometry(0.06, 8, 6), [0xff3a3a, 0xffd23a, 0x3aff6a, 0x3aa8ff][k], ...P(-0.6 + k * 0.4, 1.53, 0.14)); }
    }
  }
  // door prices: a sign on each shut door
  const doorSign = {};
  for (const d of map.doors) {
    const [fx, fz] = facing(d.face), th = Math.atan2(fx, fz) + Math.PI;
    doorSign[d.id] = SIGNS.length;
    signAt(d.stairs ? 'STAIRS' : 'DOOR', `${d.price}`, 0xe8d0a0, d.stairs ? [d.at[0] - Math.sign(d.at[0]) * 0.1, FG + 1.55, Math.sign(d.at[1]) * 2.75] : [d.at[0], FG + 2.85, d.at[1] - 0.32], th, 1.0, 0.5);
  }
  // the doors and stairs, shut: a boarded leaf on door A, planks nailed across the foot of each stair.
  // Bought, the planks fall and the leaf swings open.
  const doorParts = {};
  {
    const plankMat = new THREE.MeshStandardMaterial({ color: 0x8a6a4a, map: null, roughness: 0.9 }), leafMat = new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.85 });
    for (const d of map.doors) {
      const g = { planks: [], leaf: null, t: -1 };
      if (!d.stairs) {
        const hinge = new THREE.Group(); hinge.position.set(d.at[0] - 0.88, FG, d.at[1] - 0.06); root.add(hinge);
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.45, 0.08), leafMat); leaf.position.set(0.875, 1.23, 0); leaf.castShadow = true; hinge.add(leaf); g.leaf = hinge;
        for (const y of [0.6, 1.4, 2.1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 0.05), plankMat); m.position.set(d.at[0], FG + y, d.at[1] - 0.16); m.rotation.z = (R() - 0.5) * 0.4; root.add(m); g.planks.push(m); }
      } else {
        const zb = Math.sign(d.at[1]) * 2.15;
        for (const y of [0.5, 1.1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.05), plankMat); m.position.set(d.at[0] - Math.sign(d.at[0]) * 0.1, FG + y, zb); m.rotation.z = (R() - 0.5) * 0.3; root.add(m); g.planks.push(m); }
      }
      for (const m of g.planks) { m.castShadow = true; m.userData.home = { p: m.position.clone(), r: m.rotation.clone() }; }
      doorParts[d.id] = g;
    }
  }
  function openDoor(id, instant = false) {
    const g = doorParts[id]; if (!g) return;
    g.open = true; g.t = instant ? 9 : 0;
    if (doorSign[id] != null) signHide(doorSign[id]);
  }
  function closeAllDoors() {
    for (const [id, g] of Object.entries(doorParts)) { g.open = false; g.t = -1; for (const m of g.planks) { m.visible = true; m.position.copy(m.userData.home.p); m.rotation.copy(m.userData.home.r); } if (g.leaf) g.leaf.rotation.y = 0; if (doorSign[id] != null) signHide(doorSign[id], false); }
  }
  function animateDoors(dt) {
    for (const g of Object.values(doorParts)) {
      if (!g.open || g.t > 8) continue;
      g.t += dt; const u = Math.min(1, g.t / 1.2);
      g.planks.forEach((m, i) => { const k = Math.max(0, Math.min(1, (g.t - i * 0.18) / 0.7)); const h = m.userData.home; m.position.y = h.p.y - (h.p.y - (FG + 0.04)) * k * k; m.rotation.z = h.r.z + k * (i % 2 ? 1.3 : -1.3); m.rotation.x = k * 1.4; if (g.t > 6) m.visible = false; });
      if (g.leaf) g.leaf.rotation.y = -1.9 * (1 - Math.pow(1 - Math.max(0, Math.min(1, (g.t - 0.5) / 0.9)), 3));
    }
  }

  root.add(itemGlow.mesh(glowMat));
  // the signs: one atlas, one mesh; a sign can be hidden (a door bought) by collapsing its quad
  const signMesh = (() => {
    const cols = 4, rows = Math.ceil(SIGNS.length / cols), CW = 256, CH = 128;
    const atlas = canvasTex(CW * cols, CH * rows, (g) => {
      SIGNS.forEach((S, i) => {
        const x = (i % cols) * CW, y = Math.floor(i / cols) * CH, c = '#' + new THREE.Color(S.color).getHexString();
        g.fillStyle = '#120e10'; g.fillRect(x + 2, y + 2, CW - 4, CH - 4);
        g.strokeStyle = c; g.lineWidth = 5; g.shadowColor = c; g.shadowBlur = 12; g.strokeRect(x + 9, y + 9, CW - 18, CH - 18);
        g.fillStyle = '#fff6e8'; g.textAlign = 'center'; g.font = `700 ${S.text.length > 9 ? 34 : 44}px "Saira Semi Condensed", "Arial Narrow", sans-serif`; g.fillText(S.text, x + CW / 2, y + 62);
        g.shadowBlur = 0; g.fillStyle = c; g.font = '600 30px "Saira Semi Condensed", "Arial Narrow", sans-serif'; g.fillText(S.sub, x + CW / 2, y + 100);
      });
    });
    const pos = new Float32Array(SIGNS.length * 18), uv = new Float32Array(SIGNS.length * 12);
    SIGNS.forEach((S, i) => {
      const cx = Math.cos(S.th), sx = -Math.sin(S.th), hw = S.w / 2, hh = S.h / 2, [x, y, z] = S.p;
      const c = [[x - cx * hw, y - hh, z - sx * hw], [x + cx * hw, y - hh, z + sx * hw], [x + cx * hw, y + hh, z + sx * hw], [x - cx * hw, y + hh, z - sx * hw]];
      const u0 = (i % cols) / cols, u1 = u0 + 1 / cols, v1 = 1 - Math.floor(i / cols) / rows, v0 = v1 - 1 / rows;
      const cu = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
      [0, 1, 2, 0, 2, 3].forEach((k, j) => { pos.set(c[k], i * 18 + j * 3); uv.set(cu[k], i * 12 + j * 2); });
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: atlas, side: THREE.DoubleSide, toneMapped: false, color: 0xd8d0c8 }));
    m.userData.full = pos.slice(); return m;
  })();
  root.add(signMesh);
  function signHide(i, hide = true) {
    const a = signMesh.geometry.attributes.position, full = signMesh.userData.full;
    for (let k = 0; k < 18; k++) a.array[i * 18 + k] = hide ? full[i * 18 + k % 3] : full[i * 18 + k];
    a.needsUpdate = true;
  }
  // the claw machine in use: lit, a soft beam over it, a display that spins through the balls when you pull
  const beamTex = canvasTex(32, 128, (g) => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0.9)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 128); const gx = g.createLinearGradient(0, 0, 32, 0); g.globalCompositeOperation = 'destination-in'; gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(0.5, 'rgba(0,0,0,1)'); gx.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gx; g.fillRect(0, 0, 32, 128); }, { srgb: false });
  const boxBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 4.6, 16, 1, true), new THREE.MeshBasicMaterial({ map: beamTex, color: 0xc89aff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  boxBeam.renderOrder = 3; root.add(boxBeam);
  const dispCv = document.createElement('canvas'); dispCv.width = 256; dispCv.height = 96;
  const dispTex = new THREE.CanvasTexture(dispCv); dispTex.encoding = THREE.sRGBEncoding;
  const disp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dispTex, toneMapped: false, transparent: true, depthWrite: false })); disp.scale.set(1.3, 0.49, 1); disp.visible = false; disp.renderOrder = 6; root.add(disp);
  function drawDisp(name, color, sub = '') {
    const g = dispCv.getContext('2d'); g.clearRect(0, 0, 256, 96); g.fillStyle = 'rgba(14,10,18,0.92)'; g.fillRect(4, 4, 248, 88);
    g.strokeStyle = color; g.lineWidth = 4; g.strokeRect(6, 6, 244, 84); g.fillStyle = color; g.beginPath(); g.arc(34, 48, 15, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = '700 34px "Saira Semi Condensed", "Arial Narrow", sans-serif'; g.fillText(name, 60, sub ? 50 : 60); if (sub) { g.font = '600 20px "Saira Semi Condensed", sans-serif'; g.fillStyle = color; g.fillText(sub, 60, 76); }
    dispTex.needsUpdate = true;
  }
  let boxAt = null, reveal = null;
  function setBox(id) {
    boxAt = id;
    for (const [k, c] of Object.entries(claw)) { c.glass.material.color.setHex(k === id ? 0x6a3a9a : 0x14101c); c.glass.material.opacity = k === id ? 0.55 : 0.75; }
    const c = claw[id]; if (!c) { boxBeam.visible = false; return; }
    boxBeam.visible = true; boxBeam.position.set(...c.P(0, 2.6 + 2.3, 0));
    disp.position.set(...c.P(0, 1.6, 1.0)); // in front of the glass, where you look while it spins
  }
  // the reveal: the claw drops, the display spins through `seq` (list of { name, color }) slowing for `secs`, lands on the last
  function boxReveal(seq, secs = 4, tick = null) { reveal = { seq, secs, t: 0, k: -1, tick }; disp.visible = true; }
  function boxClose() { reveal = null; disp.visible = false; }
  function animateBox(dt, t) {
    boxBeam.material.opacity = 0.35 + 0.12 * Math.sin(t * 2.2);
    const c = claw[boxAt];
    if (c) { const drop = reveal ? Math.sin(Math.min(1, reveal.t / 1.6) * Math.PI) * 0.55 : 0; c.claw.position.copy(c.home); c.claw.position.y -= drop; c.claw.rotation.y = t * 0.4; }
    if (!reveal) return;
    reveal.t += dt;
    const u = Math.min(1, reveal.t / reveal.secs), n = reveal.seq.length, k = Math.min(n - 1, Math.floor(n * (1 - Math.pow(1 - u, 2.4))));
    if (k !== reveal.k) { reveal.k = k; const S = reveal.seq[k]; drawDisp(S.name, S.color, k === n - 1 && u >= 1 ? S.sub || '' : ''); reveal.tick && reveal.tick(k); }
    if (u >= 1 && !reveal.done) { reveal.done = true; const S = reveal.seq[n - 1]; drawDisp(S.name, S.color, S.sub || ''); }
    disp.material.opacity = 1;
    disp.position.y += Math.sin(t * 3) * 0.002;
  }
  // the High striker: the puck flies up the pole and rings the bell
  function strike() { if (strikerPuck) strikerPuck.userData.t = 0; }
  function animateStriker(dt) {
    if (!strikerPuck) return; const d = strikerPuck.userData; if (d.t < 0) { strikerBell.material.emissive.setHex(0); return; }
    d.t += dt; const up = d.t < 0.55 ? 1 - Math.pow(1 - d.t / 0.55, 2) : Math.max(0, 1 - (d.t - 0.9) / 0.8);
    strikerPuck.position.y = d.y0 + (d.y1 - d.y0) * up;
    strikerBell.material.emissive.setHex(d.t > 0.5 && d.t < 1.6 ? 0xffc040 : 0);
    if (d.t > 1.8) d.t = -1;
  }

  // range mats at the windows (worn green), one texture
  const matTex = canvasTex(128, 128, (g) => { g.fillStyle = '#2f5a36'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < 0.5 ? 20 : 120},${R() < 0.5 ? 40 : 150},${30},${0.25 * R()})`; g.fillRect(R() * 128, R() * 128, 2, 2); } g.fillStyle = 'rgba(160,150,120,0.45)'; g.beginPath(); g.ellipse(64, 70, 20, 30, 0, 0, 7); g.fill(); });
  const mats = new THREE.Group(); root.add(mats);
  for (const w of map.windows) {
    const [fx, fz] = facing(w.heading), y = (w.upper ? FL : FG) + 0.012, inset = map.mat.inset;
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.024, 1.5), new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.95 }));
    m.position.set(w.at[0] - fx * inset, y, w.at[1] - fz * inset); m.rotation.y = -THREE.MathUtils.degToRad(w.heading); m.receiveShadow = true; mats.add(m);
  }
  const interior = ins.mesh(vc); interior.castShadow = interior.receiveShadow = true; root.add(interior);

  /* ---------------- boards across each ground window ---------------- */
  // five across the outside (eight with Thick boards): high ones, two diagonals at the sides and one low,
  // leaving a band from about knee height to eye height clear so the field reads.
  // (v is height over the sill; the eye's horizon crosses the window at about v 1.4, so the middle stays open)
  const LAYOUT = [
    { y: 3.05, r: 0.03, u: 0 }, { y: 2.6, r: -0.05, u: 0.08 }, { a: [-2.95, 0.3], b: [-1.75, 2.95] }, { a: [2.95, 0.35], b: [1.8, 2.9] }, { y: 0.24, r: 0.02, u: 0 },
    { y: 2.22, r: 0.04, u: -0.05 }, { a: [-2.9, 2.1], b: [-1.2, 3.15] }, { a: [2.9, 2.05], b: [1.2, 3.1] },
  ];
  const boards = {};
  const boardGeo = new THREE.BoxGeometry(1, 0.2, 0.04);
  for (const w of map.windows) {
    if (w.upper) continue;
    const [fx, fz] = facing(w.heading), side = [-fz, fx], list = [];
    const ry = -THREE.MathUtils.degToRad(w.heading);
    LAYOUT.forEach((b, i) => {
      const m = new THREE.Mesh(boardGeo, boardMat); m.castShadow = true;
      let u, v, len, rot;
      if (b.a) { u = (b.a[0] + b.b[0]) / 2; v = (b.a[1] + b.b[1]) / 2; len = Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]) + 0.3; rot = Math.atan2(b.b[1] - b.a[1], b.b[0] - b.a[0]); }
      else { u = b.u * w.w; v = b.y; len = w.w * (b.w || 1) + 0.5; rot = b.r; }
      const out = 0.2 + i * 0.012, base = FG + 0.15;
      m.scale.set(len, 1, 1);
      m.position.set(w.at[0] + side[0] * u + fx * out, base + v, w.at[1] + side[1] * u + fz * out);
      m.rotation.set(0, ry, rot * (w.heading === 90 || w.heading === 180 ? 1 : 1));
      m.rotation.order = 'YXZ';
      m.userData = { home: m.position.clone(), rot: m.rotation.clone(), i };
      root.add(m); list.push(m);
    });
    boards[w.id] = list;
  }
  // a board torn off flies outward; going back up, it settles into place
  const loose = [];
  function setBoards(id, n, max = 5) {
    const list = boards[id]; if (!list) return;
    list.forEach((m, i) => {
      const want = i < n, w = win(id), [fx, fz] = facing(w.heading);
      if (i >= max) { m.visible = false; return; }
      if (want && !m.visible) { m.visible = true; m.position.copy(m.userData.home); m.rotation.copy(m.userData.rot); m.userData.pop = 0.25; }
      else if (!want && m.visible && !m.userData.flying) {
        m.userData.flying = true;
        loose.push({ m, vel: new THREE.Vector3(fx * (2 + R() * 2) + (R() - 0.5) * 2, 1.5 + R() * 2, fz * (2 + R() * 2) + (R() - 0.5) * 2), spin: new THREE.Vector3((R() - 0.5) * 6, (R() - 0.5) * 6, (R() - 0.5) * 8), t: 0 });
      }
    });
  }
  function animateBoards(dt) {
    for (let i = loose.length - 1; i >= 0; i--) {
      const L = loose[i], m = L.m; L.t += dt; L.vel.y -= 9.8 * dt; m.position.addScaledVector(L.vel, dt);
      m.rotation.x += L.spin.x * dt; m.rotation.y += L.spin.y * dt; m.rotation.z += L.spin.z * dt;
      const gy = groundRaw(m.position.x, m.position.z) + 0.05; if (m.position.y < gy) { m.position.y = gy; L.vel.multiplyScalar(0.25); L.spin.multiplyScalar(0.3); }
      if (L.t > 6) { m.visible = false; m.userData.flying = false; m.position.copy(m.userData.home); m.rotation.copy(m.userData.rot); loose.splice(i, 1); }
    }
    for (const list of Object.values(boards)) for (const m of list) if (m.userData.pop > 0) { m.userData.pop -= dt; const k = Math.max(0, m.userData.pop) * 4; m.position.copy(m.userData.home); m.position.y += k * 0.08; }
  }

  /* ---------------- the fields' landmarks (blockout) ---------------- */
  const prop = createMerger(), metal = createMerger();
  const at = (fid, d, l, dy = 0) => { const [x, z] = fromField(frames[fid], d, l); return [x, groundRaw(x, z) + dy, z]; };
  const headingOf = fid => Math.atan2(frames[fid].dir[0], frames[fid].dir[1]); // yaw so local +z points out along the field
  const bulbs = [], rideAt = {};
  for (const f of map.fields) {
    const yaw = headingOf(f.id);
    for (const L of f.landmarks) {
      if (L.kind === 'stalls') { // game stalls both sides of the avenue
        for (let d = L.from; d <= L.to && false; d += 15) for (const s of [-1, 1]) { // art pass 1: the Midway's booths are park-fill.js's lit ones now
          const p = at(f.id, d, s * (L.side - 4 + R() * 3)); const c = [0x6a2a2a, 0x2a4a6a, 0x6a5a2a, 0x3a5a3a][Math.floor(R() * 4)];
          prop.box(4.6, 2.6, 3.4, 0x3a3028, p[0], p[1] + 1.3, p[2], 0, yaw, 0);
          prop.box(5.0, 0.25, 4.0, c, p[0], p[1] + 2.85, p[2], 0.12 * s, yaw, 0);
          prop.box(4.8, 1.0, 0.12, c, p[0] - Math.cos(yaw) * s * 1.7 * 0, p[1] + 3.4, p[2], 0, yaw + Math.PI / 2, 0);
          if (R() < 0.35) bulbs.push([p[0], p[1] + 2.75, p[2], 0xffc070]);
        }
      } else if (L.kind === 'swing') { rideAt[L.kind] = { f, L };
      } else if (L.kind === 'booths') {
        for (const s of [-1, 1]) { const p = at(f.id, L.at, s * 9); prop.box(3, 3, 3, 0x5a2a22, p[0], p[1] + 1.5, p[2], 0, yaw, 0); prop.cyl(0.1, 2.4, 1.6, 4, 0x2a1a18, p[0], p[1] + 3.8, p[2], 0, yaw + Math.PI / 4, 0); }
      } else if (L.kind === 'gate') { // the main gate: two towers and an arch
        for (const s of [-1, 1]) { const p = at(f.id, L.at, s * 12); prop.box(2.5, 10, 2.5, 0x4a3a30, p[0], p[1] + 5, p[2], 0, yaw, 0); prop.cyl(0.1, 1.9, 2.2, 4, 0x2a2420, p[0], p[1] + 11, p[2], 0, yaw + Math.PI / 4, 0); }
        const p = at(f.id, L.at, 0); prop.box(24, 1.6, 1.0, 0x5a3a30, p[0], p[1] + 9.2, p[2], 0, yaw + Math.PI / 2, 0);
        for (let k = -5; k <= 5; k++) if (R() < 0.4) { const q = at(f.id, L.at - 0.6, k * 2); bulbs.push([q[0], q[1] + 8.3, q[2], 0xffd890]); }
      } else if (L.kind === 'carts') {
        for (const s of [-1, 0.5]) { const p = at(f.id, L.at + s * 4, s * 14); prop.box(2.6, 1.3, 1.5, 0x6a5a40, p[0], p[1] + 0.95, p[2], 0, yaw + 0.4 * s, 0); prop.box(2.8, 0.1, 1.8, 0x8a3a30, p[0], p[1] + 2.6, p[2], 0, yaw + 0.4 * s, 0); for (const k of [-1, 1]) prop.cyl(0.18, 0.18, 0.1, 10, 0x222222, p[0] + k, p[1] + 0.25, p[2], Math.PI / 2, yaw, 0); }
      } else if (L.kind === 'carousel') { rideAt[L.kind] = { f, L };
      } else if (L.kind === 'fountain') {
        const p = at(f.id, L.at, L.off); prop.cyl(5, 5.2, 0.7, 20, 0x6a6660, p[0], p[1] + 0.35, p[2]); prop.cyl(0.6, 0.9, 2.6, 10, 0x6a6660, p[0], p[1] + 1.6, p[2]); prop.cyl(1.8, 1.4, 0.3, 14, 0x6a6660, p[0], p[1] + 2.9, p[2]);
      } else if (L.kind === 'grove' || L.kind === 'lift' && false) {
        // art pass 1: the grove's trees are dead ones now (park-art.js)
      } else if (L.kind === 'icecream') {
        const p = at(f.id, L.at, L.off); prop.box(3.2, 2.6, 2.6, 0xc8b8a8, p[0], p[1] + 1.3, p[2], 0, yaw, 0); prop.cyl(0.05, 1.6, 2.0, 12, 0xd8a0a8, p[0], p[1] + 3.6, p[2]);
      } else if (L.kind === 'wheel') { rideAt[L.kind] = { f, L };
      } else if (L.kind === 'boardwalk') {
        for (let k = -8; k <= 8; k++) { const p = at(f.id, L.at, k * 6); prop.box(6.6, 0.25, 4, 0x4a3a2a, p[0], Math.max(p[1], lakeY) + 0.6, p[2], 0, yaw + Math.PI / 2, 0); if (k % 2 === 0) prop.box(0.15, 1.6, 0.15, 0x3a2a1e, p[0], Math.max(p[1], lakeY) + 1.2, p[2]); }
      } else if (L.kind === 'queue') {
        for (let k = 0; k < 6; k++) { const a = at(f.id, L.at + k * 2.2, -10), b = at(f.id, L.at + k * 2.2, 10); metal.beam([a[0], a[1] + 1, a[2]], [b[0], b[1] + 1, b[2]], 0.05, 0x6a6a6a); }
      } else if (L.kind === 'track') { // the coaster's track crossing the field on timber supports
        let prev = null;
        for (let l = -70; l <= 70; l += 5) {
          const p = at(f.id, L.at + Math.sin(l * 0.04) * 8, l), h = 6 + 3 * Math.cos(l * 0.05);
          prop.box(0.3, h + Math.max(0, -p[1]), 0.3, 0x5a4a38, p[0], p[1] + h / 2, p[2]); prop.box(2.2, 0.25, 0.25, 0x5a4a38, p[0], p[1] + h, p[2], 0, yaw, 0);
          const top = [p[0], p[1] + h + 0.2, p[2]]; if (prev) for (const o of [-0.6, 0.6]) metal.beam([prev[0] + Math.sin(yaw + Math.PI / 2) * 0 + Math.cos(yaw) * o, prev[1], prev[2] - Math.sin(yaw) * o], [top[0] + Math.cos(yaw) * o, top[1], top[2] - Math.sin(yaw) * o], 0.08, 0x7a7a7a); prev = top;
        }
        rideAt.track = { f, L };
      } else if (L.kind === 'lift') {
        for (let l = -20; l <= 20; l += 4) { const p = at(f.id, L.at + (l + 20) * 0.6, l * 0.3); const h = 4 + (l + 20) * 0.7; prop.box(0.35, h, 0.35, 0x5a4a38, p[0], p[1] + h / 2, p[2]); }
        const a = at(f.id, L.at, -6), b = at(f.id, L.at + 24, 6); metal.beam([a[0], a[1] + 4, a[2]], [b[0], b[1] + 32, b[2]], 0.25, 0x7a7a7a);
      }
    }
    // yard signs along both sides every 50 yd
  }
  // the park's fence round the far ends, the treeline beyond, and lamp posts
  for (let i = 0; i < 160; i++) {
    const a = R() * Math.PI * 2, r = 280 + R() * 140, x = Math.sin(a) * r, z = -Math.cos(a) * r, y = groundRaw(x, z);
    // art pass 1: a ragged dark treeline (lumps of crown, some trees dead and bare), not lollipops
    const h = 9 + R() * 10; prop.cyl(0.3, 0.5, h, 5, 0x15120f, x, y + h / 2, z);
    if (R() < 0.3) { for (let k = 0; k < 4; k++) { const a2 = R() * 6.28; prop.add(new THREE.CylinderGeometry(0.06, 0.18, h * 0.45, 4), 0x15120f, x + Math.cos(a2) * 1.2, y + h * 0.8, z + Math.sin(a2) * 1.2, Math.sin(a2) * 0.7, 0, -Math.cos(a2) * 0.7); } }
    else for (let k = 0; k < 3; k++) { const r2 = 2.2 + R() * 2.2; prop.add(new THREE.IcosahedronGeometry(r2, 0), 0x0f140f, x + (R() - 0.5) * 3.5, y + h * (0.75 + R() * 0.3), z + (R() - 0.5) * 3.5, R(), R(), R(), new THREE.Vector3(1, 0.7 + R() * 0.6, 1)); }
  }
  for (const f of map.fields) for (let d = 30; d < f.length; d += 40) for (const s of [-1, 1]) {
    const p = at(f.id, d, s * (f.id === 'midway' ? 15 : 6)); metal.cyl(0.07, 0.1, 4.2, 6, 0x2a2c30, p[0], p[1] + 2.1, p[2]);
    if (R() < 0.3) bulbs.push([p[0], p[1] + 4.25, p[2], 0xffcf90]);
  }
  /* ---------------- life in the park (stage 2; the full art pass is stage 4) ---------------- */
  // string lights sagging across the Midway's avenue and round the carousel, some still burning
  const strings = [];
  const sag = (a, b, n, droop, col, p = 0.55) => { const pts = []; for (let i = 0; i <= n; i++) { const u = i / n, x = a[0] + (b[0] - a[0]) * u, z = a[2] + (b[2] - a[2]) * u, y = a[1] + (b[1] - a[1]) * u - droop * 4 * u * (1 - u); pts.push([x, y, z]); if (i && i < n && R() < p) bulbs.push([x, y - 0.12, z, col]); } strings.push(pts); };
  for (let d = 62; d <= 148; d += 15) { const l = at('midway', d, -27), r2 = at('midway', d + 7, 27); sag([l[0], l[1] + 3.3, l[2]], [r2[0], r2[1] + 3.3, r2[2]], 18, 1.2, [0xffc070, 0xff8a6a, 0xffe0a0, 0x9ad0ff][(d / 15 | 0) % 4]); }
  { const c = at('carousel', 100, 0); for (let i = 0; i < 8; i++) { const a0 = i / 8 * 6.28, a1 = (i + 1) / 8 * 6.28, r0 = 13; sag([c[0] + Math.cos(a0) * r0, c[1] + 4.2, c[2] + Math.sin(a0) * r0], [c[0] + Math.cos(a1) * r0, c[1] + 4.2, c[2] + Math.sin(a1) * r0], 8, 0.6, 0xffe0a0, 0.45); } }
  {
    const n = strings.reduce((k, a) => k + a.length - 1, 0), pos = new Float32Array(n * 6); let k = 0;
    for (const a of strings) for (let i = 1; i < a.length; i++) { pos.set(a[i - 1], k); pos.set(a[i], k + 3); k += 6; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    root.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x0c0a08 })));
    // a post at each end of the Midway strings
    for (const a of strings.slice(0, 6)) for (const e of [a[0], a[a.length - 1]]) metal.cyl(0.06, 0.08, e[1] - groundRaw(e[0], e[2]), 6, 0x2a2c30, e[0], (e[1] + groundRaw(e[0], e[2])) / 2, e[2]);
  }
  // litter and leftovers: benches, bins, a toppled cart, a ticket kiosk, crates, a car with its door open
  for (const f of map.fields) {
    for (let i = 0; i < 9; i++) {
      const d = 18 + R() * (f.length - 30), side = R() < 0.5 ? -1 : 1, l = side * (f.id === 'midway' ? 16 + R() * 4 : 7 + R() * 8), p = at(f.id, d, l), ry = R() * 6.28;
      const kind = R();
      if (kind < 0.35) { prop.box(1.8, 0.08, 0.45, 0x4a3a2a, p[0], p[1] + 0.45, p[2], 0, ry, 0); prop.box(1.8, 0.45, 0.06, 0x4a3a2a, p[0] - Math.sin(ry) * 0.22, p[1] + 0.75, p[2] - Math.cos(ry) * 0.22, 0, ry, 0); for (const k2 of [-0.8, 0.8]) metal.box(0.06, 0.45, 0.45, 0x1a1a1a, p[0] + Math.cos(ry) * k2, p[1] + 0.22, p[2] - Math.sin(ry) * k2, 0, ry, 0); }
      else if (kind < 0.6) { metal.cyl(0.32, 0.28, 0.95, 10, [0x2a4a3a, 0x3a3a3a][i % 2], p[0], p[1] + 0.47, p[2], R() < 0.3 ? 1.45 : 0, ry, 0); }
      else if (kind < 0.8) { prop.box(0.9, 0.7, 0.9, 0x5a4a30, p[0], p[1] + 0.35, p[2], 0, ry, 0); prop.box(0.6, 0.5, 0.6, 0x4a3a28, p[0] + 0.3, p[1] + 0.95, p[2], 0, ry + 0.4, 0); }
      else { prop.box(1.6, 1.2, 1.0, 0x8a3a30, p[0], p[1] + 0.6, p[2], 0, ry, 0.9); }
    }
  }
  { const p = at('carousel', 72, 30), ry = 0.7; prop.box(4.3, 0.9, 1.8, 0x3a4a5a, p[0], p[1] + 0.75, p[2], 0, ry, 0); prop.box(2.4, 0.7, 1.7, 0x2a3440, p[0] - Math.cos(ry) * 0.3, p[1] + 1.5, p[2] + Math.sin(ry) * 0.3, 0, ry, 0); for (const [u, v] of [[-1.4, -0.9], [1.4, -0.9], [-1.4, 0.9], [1.4, 0.9]]) metal.cyl(0.33, 0.33, 0.25, 10, 0x111111, p[0] + Math.cos(ry) * u + Math.sin(ry) * v, p[1] + 0.33, p[2] - Math.sin(ry) * u + Math.cos(ry) * v, Math.PI / 2, ry, 0); bulbs.push([p[0] + Math.cos(ry) * 2.2, p[1] + 0.8, p[2] - Math.sin(ry) * 2.2, 0xfff0c0]); }
  // burning barrels: someone was here. Warm light and moving flame in the dark (one points draw)
  const BARRELS = [['midway', 75, -17], ['carousel', 40, -14], ['midway', 182, 22], ['carousel', 118, 18], ['ferris', 95, 14], ['coaster', 60, -12]].map(([f, d, l]) => at(f, d, l));
  for (const b of BARRELS) { metal.cyl(0.32, 0.3, 0.9, 12, 0x3a2418, b[0], b[1] + 0.45, b[2]); }
  const fireN = BARRELS.length * 26, firePos = new Float32Array(fireN * 3), fireCol = new Float32Array(fireN * 3), fireP = Array.from({ length: fireN }, (_, i) => ({ b: i % BARRELS.length, age: R(), life: 0.5 + R() * 0.5, ox: 0, oz: 0 }));
  const fireGeo = new THREE.BufferGeometry(); fireGeo.setAttribute('position', new THREE.BufferAttribute(firePos, 3)); fireGeo.setAttribute('color', new THREE.BufferAttribute(fireCol, 3));
  const fireTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }, { srgb: false });
  const fireMesh = new THREE.Points(fireGeo, new THREE.PointsMaterial({ size: 0.55, map: fireTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  fireMesh.frustumCulled = false; root.add(fireMesh);
  function animateBarrels(dt) {
    const c = new THREE.Color();
    fireP.forEach((q, i) => {
      q.age += dt; if (q.age > q.life) { q.age = 0; q.life = 0.5 + R() * 0.6; q.ox = (R() - 0.5) * 0.4; q.oz = (R() - 0.5) * 0.4; }
      const b = BARRELS[q.b], k = q.age / q.life;
      firePos.set([b[0] + q.ox * (1 - k) + Math.sin(q.age * 7 + i) * 0.06, b[1] + 0.95 + k * 1.3, b[2] + q.oz * (1 - k)], i * 3);
      c.setHSL(0.09 - 0.07 * k, 1, 0.55 - 0.4 * k); fireCol.set([c.r, c.g, c.b], i * 3);
    });
    fireGeo.attributes.position.needsUpdate = true; fireGeo.attributes.color.needsUpdate = true;
  }
  // pools of light on the ground under what still burns (soft additive decals: no extra lights)
  const pools = [];
  const poolTex = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,0.85)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }, { srgb: false });
  const poolMesh = (list, opacity) => {
    const pos = [], col = [], uvs = [], cc = new THREE.Color();
    for (const [x, y, z, r, c] of list) { cc.setHex(c); const q = [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], u = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const k of [0, 2, 1, 0, 3, 2]) { pos.push(q[k][0], groundRaw(q[k][0], q[k][1]) + 0.08, q[k][1]); col.push(cc.r, cc.g, cc.b); uvs.push(...u[k]); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: poolTex, vertexColors: true, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.renderOrder = 1; root.add(m); return m;
  };
  const firePools = poolMesh(BARRELS.map(b => [b[0], b[1], b[2], 7, 0xff7a2a]), 0.55);
  // the gate's searchlight, still sweeping the sky
  const gateP = at('midway', 236, 16);
  const search = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 9, 260, 20, 1, true), new THREE.MeshBasicMaterial({ map: beamTex2(), color: 0xb8c8ff, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }));
  search.geometry.translate(0, 130, 0); search.position.set(gateP[0], gateP[1] + 10, gateP[2]); search.renderOrder = 3; root.add(search);
  function beamTex2() { return canvasTex(16, 128, (g) => { const gr = g.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 16, 128); }, { srgb: false }); }
  metal.cyl(0.9, 1.1, 1.2, 12, 0x3a3e44, gateP[0], gateP[1] + 9.5, gateP[2]);
  // lightning far off, now and then
  let boltT = 6 + R() * 10, bolt = 0;

  root.add(Object.assign(prop.mesh(vc), { castShadow: true, receiveShadow: true }));
  root.add(Object.assign(metal.mesh(vcMetal), { castShadow: true, receiveShadow: true }));

  // yardage signs: a board on a post every 50 yd down both sides of each field (one texture atlas)
  {
    const NUMS = [50, 100, 150, 200, 250];
    const atlas = canvasTex(1280, 256, (g) => {
      NUMS.forEach((n, i) => {
        g.fillStyle = '#2a2422'; g.fillRect(i * 256, 0, 256, 256); g.strokeStyle = '#d8d0c0'; g.lineWidth = 8; g.strokeRect(i * 256 + 10, 10, 236, 236);
        g.fillStyle = '#f1eee3'; g.textAlign = 'center'; g.font = '700 120px "Saira Semi Condensed", "Arial Narrow", sans-serif'; g.fillText(n, i * 256 + 128, 150); g.font = '600 44px "Saira Semi Condensed", Arial, sans-serif'; g.fillText('YD', i * 256 + 128, 214);
      });
    });
    const pos = [], uv = [], post = createMerger();
    for (const f of map.fields) for (const n of NUMS) {
      if (n > f.length) continue;
      for (const s of [-1, 1]) {
        const l = s * (halfWidth(f, n) * 0.85), p = at(f.id, n, l), fr = frames[f.id];
        // facing back toward the building
        const nx = -fr.dir[0], nz = -fr.dir[1], sx = -nz, sz = nx, hw = 1.3, y0 = p[1] + 2.0, y1 = y0 + 2.6, i = NUMS.indexOf(n);
        const c = [[p[0] - sx * hw, y0, p[2] - sz * hw], [p[0] + sx * hw, y0, p[2] + sz * hw], [p[0] + sx * hw, y1, p[2] + sz * hw], [p[0] - sx * hw, y1, p[2] - sz * hw]];
        for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...c[k]); uv.push((i + (k === 1 || k === 2 ? 0 : 1)) / 5, 0); }
        post.cyl(0.08, 0.08, 2.1, 5, 0x3a3028, p[0], p[1] + 1.05, p[2]);
      }
    }
    // fix the uv's v for each corner order [0,1,2,0,2,3] → v = [0,0,1,0,1,1]
    const V = [0, 0, 1, 0, 1, 1]; for (let i = 0; i < uv.length / 2; i++) uv[i * 2 + 1] = V[i % 6];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const signs = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: atlas, side: THREE.DoubleSide, color: 0x9a968e, fog: true }));
    root.add(signs, post.mesh(vc));
  }

  // bulbs: a few still burning, some stuttering (one points draw)
  const bulbPts = (() => {
    const pos = new Float32Array(bulbs.length * 3), col = new Float32Array(bulbs.length * 3), c = new THREE.Color();
    bulbs.forEach((b, i) => { pos.set(b.slice(0, 3), i * 3); c.setHex(b[3]); col.set([c.r, c.g, c.b], i * 3); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const tex = canvasTex(64, 64, (gg) => { const gr = gg.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,240,210,0.8)'); gr.addColorStop(1, 'rgba(255,200,140,0)'); gg.fillStyle = gr; gg.fillRect(0, 0, 64, 64); }, { srgb: false });
    const m = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, map: tex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    m.frustumCulled = false; return m;
  })();
  root.add(bulbPts);
  poolMesh(bulbs.filter(b => b[1] - groundRaw(b[0], b[2]) < 9).map(b => [b[0], b[1], b[2], 3.2 + (b[1] - groundRaw(b[0], b[2])) * 0.55, b[3]]), 0.3);
  root.add(glow.mesh(glowMat));

  // the dead neon on the building's north face: ARCADE, a letter or two still catching
  const neonCv = document.createElement('canvas'); neonCv.width = 1024; neonCv.height = 160;
  const neonTex = new THREE.CanvasTexture(neonCv); neonTex.encoding = THREE.sRGBEncoding;
  function drawNeon(on) {
    const g = neonCv.getContext('2d'); g.clearRect(0, 0, 1024, 160); g.font = '700 128px Arial Narrow, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    'ARCADE'.split('').forEach((ch, i) => { const lit = on[i]; g.shadowColor = '#ff2a5a'; g.shadowBlur = lit ? 26 : 0; g.fillStyle = lit ? '#ffd0dc' : 'rgba(90,40,50,0.55)'; g.fillText(ch, 150 + i * 145, 84); });
    neonTex.needsUpdate = true;
  }
  drawNeon([0, 0, 1, 0, 0, 0]);
  for (const z of [B.z0 - 0.2]) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.4), new THREE.MeshBasicMaterial({ map: neonTex, transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide }));
    sign.position.set(-7, FL - 0.8, z); sign.rotation.y = Math.PI; root.add(sign);
  }
  const neonLight = new THREE.PointLight(0xff3060, 0, 9, 1.8); neonLight.position.set(-8, FL - 1, B.z0 - 2.5); root.add(neonLight);

  /* ---------------- ground fog (from the look test) ---------------- */
  const fogU = { uT: { value: 0 }, uCol: { value: new THREE.Color(0x56647e) } }; // art pass 1: slighter, so the ground reads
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
void main(){ vec2 p = vW.xz * 0.05 + vec2(uT * 0.02, uT * 0.008);
  float n = fb(p) * 0.65 + fb(p * 2.7 + 9.0) * 0.35;
  float a = smoothstep(0.42, 0.85, n) * 0.13 * smoothstep(8.0, 30.0, length(vW.xz - cameraPosition.xz));
  gl_FragColor = vec4(uCol, a);
${THREE.ShaderChunk.fog_fragment}
}`,
  });
  fogMat.uniforms.uCol = fogU.uCol; fogMat.uniforms.uT = fogU.uT;
  const fogSheets = [];
  for (const [y, s] of [[0.5, 0], [1.4, 31]]) {
    // follow the ground roughly: a few sheets over each field would be better; for the blockout, one big sheet
    // per layer at the ground's height near the building, under the crests far out
    const f = new THREE.Mesh(new THREE.PlaneGeometry(900, 900, 60, 60), fogMat); f.rotation.x = -Math.PI / 2;
    const p = f.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + s, z = -p.getY(i); p.setZ(i, groundRaw(x, z) + y); }
    f.position.x = s; f.renderOrder = 2; root.add(f); fogSheets.push(f);
  }

  /* ---------------- inside light: a bulb over the arcade, stuttering ---------------- */
  const bulb = new THREE.PointLight(0xffdcb8, 2.0, 16, 1.6); bulb.position.set(3, FL - 0.6, -4); root.add(bulb);
  const bulbMesh = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false })); bulbMesh.position.copy(bulb.position); root.add(bulbMesh);
  const flash = new THREE.PointLight(0xffa040, 0, 240, 1.4); root.add(flash); // explosions (always present, so shaders compile once)

  /* ---------------- the window contraptions (Rhys's picks, 10 December 2026) ---------------- */
  // A target out in each window's field (a lit lamp over a ring on the ground) and the hardware at the window:
  // north the Midway's breaker (current arcs across the window), east the food carts' gas valve (a flame curtain
  // along the sill), south a spare Ferris gondola on a crane arm (it drops), west a coaster car on a spur track
  // along the wall (it runs past). One pitch onto the target fires it; it's re-armed at the window.
  const lampTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }, { srgb: false });
  const traps = {};
  const steel = new THREE.MeshStandardMaterial({ color: 0x3a3f46, roughness: 0.55, metalness: 0.6 });
  const rust = new THREE.MeshStandardMaterial({ color: 0x6a3a26, roughness: 0.8, metalness: 0.3 });
  const red = new THREE.MeshStandardMaterial({ color: 0x9a1a14, roughness: 0.6, metalness: 0.2 });
  const yellow = new THREE.MeshStandardMaterial({ color: 0xc89a20, roughness: 0.6, metalness: 0.2 });
  const mesh = (geo, mat, x, y, z, parent = root) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
  for (const w of map.windows) {
    if (!w.contraption) continue;
    const kind = w.contraption.kind, [fx, fz] = facing(w.heading), side = [-fz, fx], ry = -THREE.MathUtils.degToRad(w.heading);
    const [tx, tz] = contraptionAt(map, w.id), ty = groundRaw(tx, tz);
    const T = { kind, win: w.id, armed: true, t: -1, radius: 6 * YD };
    // the target out in the field
    const post = new THREE.Group(); post.position.set(tx, ty, tz); post.rotation.y = ry + Math.PI; root.add(post); // faces back at the window
    mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.6, 8), steel, 0, 1.3, 0, post);
    if (kind === 'gas') { mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.1, 10), rust, 0.5, 0.55, 0, post); T.handle = mesh(new THREE.TorusGeometry(0.34, 0.05, 6, 18), red, 0.5, 1.15, 0, post); T.handle.rotation.x = Math.PI / 2; }
    else {
      mesh(new THREE.BoxGeometry(0.7, 0.9, 0.32), kind === 'breaker' ? steel : kind === 'car' ? red : yellow, 0, 1.55, 0.14, post);
      const pivot = new THREE.Group(); pivot.position.set(0, 1.55, 0.34); post.add(pivot);
      const lever = mesh(new THREE.BoxGeometry(0.08, 0.7, 0.08), kind === 'breaker' ? yellow : steel, 0, 0.3, 0, pivot); lever.castShadow = false;
      mesh(new THREE.SphereGeometry(0.09, 8, 6), kind === 'car' ? yellow : red, 0, 0.66, 0, pivot);
      pivot.rotation.x = -0.5; T.handle = pivot;
    }
    T.ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffc45a, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    T.ring.position.set(tx, ty + 0.25, tz); T.ring.renderOrder = 4; root.add(T.ring);
    T.lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: lampTex, color: 0x8aff8a, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
    T.lamp.position.set(tx, ty + 6.3, tz); T.lamp.scale.setScalar(3.4); root.add(T.lamp);
    // far out now (120-140 yd; Rhys, 10 December 2026), so it's a big lit green: the post twice the size, a glowing
    // disc the trigger's size and a column of light that reads from the window
    post.scale.setScalar(2.2);
    T.disc = new THREE.Mesh(new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x5aff6a, transparent: true, opacity: 0.3, fog: false, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
    T.disc.position.set(tx, ty + 0.2, tz); T.disc.renderOrder = 3; root.add(T.disc);
    T.beam = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 30, 16, 1, true), new THREE.MeshBasicMaterial({ map: beamTex, color: 0x7aff8a, transparent: true, opacity: 0.9, fog: false, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    T.beam.position.set(tx, ty + 15, tz); T.beam.renderOrder = 3; T.beam.userData.halo = true; root.add(T.beam);
    // at the window
    const wx = w.at[0], wz = w.at[1], at = (u, y, out) => [wx + side[0] * u + fx * out, y, wz + side[1] * u + fz * out];
    if (kind === 'breaker') {
      for (const v of [0.5, 3.05]) { const p = at(0, FG + 0.15 + v, 0.42); const wire = mesh(new THREE.CylinderGeometry(0.012, 0.012, w.w + 0.6, 4), steel, ...p); wire.rotation.set(0, ry, Math.PI / 2); wire.rotation.order = 'YXZ'; }
      const jb = at(w.w / 2 + 0.7, FG + 1.6, 0.25); const box = mesh(new THREE.BoxGeometry(0.55, 0.75, 0.25), steel, ...jb); box.rotation.y = ry;
      // the arcs: jagged segments across the opening, redrawn every few hundredths of a second while it fires
      const N = 10, geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 7 * 2 * 3), 3));
      T.arcs = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xa8dcff, transparent: true, opacity: 0.95, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false }));
      T.arcs.frustumCulled = false; T.arcs.visible = false; root.add(T.arcs);
      T.redraw = () => {
        const a = geo.attributes.position.array; let k = 0;
        for (let i = 0; i < N; i++) {
          let u = (R() - 0.5) * w.w, v = R() < 0.5 ? 0.5 : 3.05; const u1 = (R() - 0.5) * w.w, v1 = v > 1 ? 0.5 + R() * 0.8 : 2.2 + R() * 0.85;
          let p = at(u, FG + 0.15 + v, 0.5);
          for (let s = 1; s <= 7; s++) {
            const q = at(u + (u1 - u) * s / 7 + (R() - 0.5) * 0.35, FG + 0.15 + v + (v1 - v) * s / 7 + (R() - 0.5) * 0.25, 0.5 + (R() - 0.5) * 0.3);
            a.set(p, k); a.set(q, k + 3); k += 6; p = q;
          }
        }
        geo.attributes.position.needsUpdate = true;
      };
    } else if (kind === 'gas') {
      const p = at(0, 0.28, 0.7); const pipe = mesh(new THREE.CylinderGeometry(0.07, 0.07, w.w + 1, 8), rust, ...p); pipe.rotation.set(0, ry, Math.PI / 2); pipe.rotation.order = 'YXZ';
      // the flames: one points draw, each particle rising from a jet along the pipe
      const N = 160, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), g2 = new THREE.BufferGeometry();
      g2.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g2.setAttribute('color', new THREE.BufferAttribute(col, 3));
      T.flames = new THREE.Points(g2, new THREE.PointsMaterial({ size: 0.38, map: lampTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      T.flames.frustumCulled = false; T.flames.visible = false; root.add(T.flames);
      T.parts = Array.from({ length: N }, () => ({ u: 0, y: 0, o: 0, life: 0, age: 9 }));
      T.emit = (dt, on) => {
        const c = new THREE.Color();
        T.parts.forEach((q, i) => {
          q.age += dt;
          if (q.age > q.life && on) { q.u = (R() - 0.5) * (w.w + 0.8); q.y = 0.3; q.o = 0.7 + (R() - 0.5) * 0.2; q.life = 0.35 + R() * 0.4; q.age = 0; q.vy = 1.6 + R() * 1.4; }
          const live = q.age < q.life, k = Math.min(1, q.age / q.life);
          const p = at(q.u + Math.sin(q.age * 9 + i) * 0.1, live ? q.y + q.vy * q.age : -50, q.o - k * 0.4);
          pos.set(p, i * 3); c.setHSL(0.1 - 0.08 * k, 1, 0.6 - 0.35 * k); col.set([c.r, c.g, c.b], i * 3);
        });
        g2.attributes.position.needsUpdate = true; g2.attributes.color.needsUpdate = true;
      };
    } else if (kind === 'gondola') {
      const top = FL + 0.6, arm = at(0, top, 1.1); const beam = mesh(new THREE.BoxGeometry(0.3, 0.3, 2.4), steel, ...arm); beam.rotation.y = ry;
      T.home = new THREE.Vector3(...at(0, FG + 4.25, 1.1));
      T.gondola = new THREE.Group(); T.gondola.position.copy(T.home); T.gondola.rotation.y = ry; root.add(T.gondola);
      mesh(new THREE.BoxGeometry(2.6, 1.5, 1.6), red, 0, 0, 0, T.gondola); mesh(new THREE.BoxGeometry(2.8, 0.15, 1.8), steel, 0, 0.82, 0, T.gondola);
      T.chain = mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 4), steel, 0, 0, 0); T.chain.castShadow = false;
    } else if (kind === 'car') {
      for (const o of [0.8, 1.6]) { const p = at(0, 0.12, o); const rail = mesh(new THREE.BoxGeometry(0.1, 0.12, 22), steel, ...p); rail.rotation.y = ry + Math.PI / 2; }
      for (let u = -10; u <= 10; u += 1.2) { const p = at(u, 0.05, 1.2); const tie = mesh(new THREE.BoxGeometry(0.2, 0.08, 1.6), rust, ...p); tie.rotation.y = ry; }
      T.car = new THREE.Group(); T.car.rotation.y = ry + Math.PI / 2; root.add(T.car);
      mesh(new THREE.BoxGeometry(1.3, 0.9, 2.6), red, 0, 0.75, 0, T.car); mesh(new THREE.BoxGeometry(1.35, 0.25, 0.4), yellow, 0, 1.25, 1.0, T.car);
      T.uFrom = -9.5; T.uTo = 9.5; T.u = T.uFrom; T.place = () => T.car.position.set(...at(T.u, groundRaw(...at(T.u, 0, 1.2).filter((_, i) => i !== 1)) + 0.05, 1.2));
      T.place();
    }
    T.setArmed = on => { T.armed = on; if (on) { T.t = -1; if (kind === 'gondola') { T.gondola.position.copy(T.home); T.gondola.rotation.set(0, ry, 0); } if (kind === 'car') T.back = true; } };
    T.fire = () => { T.armed = false; T.t = 0; };
    T.update = (dt, t) => {
      const lit = T.armed;
      T.ring.visible = lit; T.ring.scale.setScalar(T.radius * (1 + 0.04 * Math.sin(t * 3)));
      T.disc.visible = lit; T.disc.scale.setScalar(T.radius); T.beam.visible = lit; T.beam.material.opacity = 0.75 + 0.2 * Math.sin(t * 2.2);
      T.lamp.material.color.setHex(lit ? 0x8aff8a : 0xff4a3a); T.lamp.material.opacity = lit ? 0.85 + 0.15 * Math.sin(t * 4) : 0.35;
      // the handle: thrown when it fires
      const thrown = T.t >= 0;
      if (kind === 'gas') T.handle.rotation.z += thrown && T.t < 1 ? dt * 8 : 0;
      else T.handle.rotation.x += ((thrown ? 0.7 : -0.5) - T.handle.rotation.x) * Math.min(1, dt * 12);
      if (T.t >= 0) T.t += dt;
      if (kind === 'breaker') { const on = T.t >= 0 && T.t < 1.6; T.arcs.visible = on && Math.sin(T.t * 70) > -0.6; if (on) T.redraw(); }
      if (kind === 'gas') { const on = T.t >= 0 && T.t < 2.2; T.flames.visible = T.t >= 0 && T.t < 3.2; if (T.flames.visible) T.emit(dt, on); }
      if (kind === 'gondola') {
        if (T.t >= 0) { const g = Math.max(0, T.t - 0.15), y = Math.max(0.75, T.home.y - 4.9 * g * g); T.gondola.position.y = y; if (y <= 0.75) T.gondola.rotation.z = Math.min(0.22, T.gondola.rotation.z + dt * 2); }
        T.chain.visible = T.armed; if (T.armed) { const top = T.home.clone(); top.y = FL + 0.45; T.chain.position.copy(top).add(T.home).multiplyScalar(0.5); T.chain.scale.y = top.y - T.home.y - 0.8; }
      }
      if (kind === 'car') {
        if (T.t >= 0 && T.u < T.uTo) { const g = T.t; T.u = Math.min(T.uTo, T.uFrom + 2 * g * g + 6 * g); T.place(); }
        else if (T.back && T.u > T.uFrom) { T.u = Math.max(T.uFrom, T.u - dt * 6); T.place(); if (T.u <= T.uFrom) T.back = false; }
      }
    };
    traps[w.id] = T;
  }
  const setTrapRadius = m => { for (const T of Object.values(traps)) T.radius = m; };

  /* ---------------- the rides as traps (stage 3) ---------------- */
  // Each ride is its own moving group now (the swing ride's top and chairs, the carousel, the Ferris wheel, the
  // coaster train), with a target like the contraptions': a lit lamp over a ring at the ride. A ball within 8 yd
  // runs it once; `fire()` plays the run, `setArmed()` re-arms it. A General's platform stands in front of the
  // swing ride and the Ferris wheel.
  const rides = {};
  const rideMesh = (build, mat = vc) => { const m = createMerger(); build(m); const mesh = m.mesh(mat); mesh.castShadow = true; mesh.receiveShadow = true; return mesh; };
  for (const rd of map.rides || []) {
    const src = rideAt[rd.kind === 'coaster' ? 'track' : rd.kind]; if (!src) continue;
    const { f, L } = src, yaw = headingOf(f.id), c = at(f.id, rd.at[0], rd.at[1]);
    const R2 = { id: rd.id, kind: rd.kind, armed: true, t: -1, radius: 8 * YD };
    const g = new THREE.Group(); g.position.set(...c); root.add(g); R2.g = g;
    if (rd.kind === 'swing') { // a mast; a tilted top with twelve chairs on chains that turns and flies them out
      g.add(rideMesh(m => { m.cyl(0.6, 0.9, 14, 8, 0x3a3f44, 0, 7, 0); m.cyl(2.2, 2.6, 0.8, 12, 0x4a3a30, 0, 0.4, 0); }, vcMetal));
      const top = new THREE.Group(); top.position.y = 14; g.add(top); R2.top = top;
      top.add(rideMesh(m => { m.cyl(6.5, 6.5, 0.6, 16, 0x5a3a40, 0, 0, 0); m.cyl(0.2, 6.8, 1.6, 16, 0x6a2a3a, 0, 1.0, 0); }));
      R2.chairs = [];
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2, arm = new THREE.Group(); arm.position.set(Math.cos(a) * 6.2, -0.2, Math.sin(a) * 6.2); arm.rotation.y = -a; top.add(arm);
        arm.add(rideMesh(m => { m.beam([0, 0, 0], [0, -9.6, 0], 0.03, 0x666666); m.box(0.7, 0.1, 0.6, 0x6a4a2a, 0, -9.7, 0); m.box(0.7, 0.5, 0.06, 0x6a4a2a, 0, -9.45, -0.28); }, vcMetal));
        R2.chairs.push(arm);
      }
    } else if (rd.kind === 'carousel') { // the platform, poles and horses turn
      g.add(rideMesh(m => { m.cyl(8.9, 8.9, 0.3, 24, 0x3a3028, 0, 0.15, 0); m.cyl(0.5, 0.5, 6, 8, 0x8a7a50, 0, 3, 0); }));
      const spin = new THREE.Group(); g.add(spin); R2.top = spin;
      spin.add(rideMesh(m => {
        m.cyl(8.5, 8.5, 0.45, 24, 0x5a4a3a, 0, 0.5, 0); m.cyl(0.2, 9.2, 2.4, 24, 0x6a2a2a, 0, 6.4, 0); m.cyl(9.2, 9.2, 0.6, 24, 0xc8a050, 0, 5.3, 0);
        for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, x = Math.cos(a) * 7, z = Math.sin(a) * 7; m.cyl(0.05, 0.05, 4.8, 4, 0x9a8a5a, x, 2.9, z); m.box(0.35, 0.9, 1.4, [0xd8d0c0, 0x8a5a3a, 0x3a3a3a][i % 3], x, 1.5 + (i % 2) * 0.4, z, 0, -a, 0); m.box(0.25, 0.5, 0.3, 0xd8d0c0, x + Math.cos(a + 1.57) * 0.0, 2.2 + (i % 2) * 0.4, z, 0.5, -a, 0); }
      }));
    } else if (rd.kind === 'wheel') { // the wheel turns on its axle; the gondolas hang level
      const Rw = 26, cy = Rw + 4, ax = [Math.cos(yaw), 0, -Math.sin(yaw)];
      g.add(rideMesh(m => { for (const s2 of [-1, 1]) m.beam([ax[0] * s2 * 10 + Math.sin(yaw) * 2, 0, ax[2] * s2 * 10 + Math.cos(yaw) * 2], [0, cy, 0], 0.5, 0x22262c); }, vcMetal));
      const hub = new THREE.Group(); hub.position.y = cy; hub.rotation.y = yaw + Math.PI / 2; g.add(hub);
      const spin = new THREE.Group(); hub.add(spin); R2.top = spin;
      spin.add(rideMesh(m => { m.add(new THREE.TorusGeometry(Rw, 0.45, 6, 64), 0x2a2e36); m.add(new THREE.TorusGeometry(Rw * 0.62, 0.3, 6, 48), 0x2a2e36); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; m.beam([0, 0, 0], [Math.cos(a) * Rw, Math.sin(a) * Rw, 0], 0.15, 0x2a2e36); } }, vcMetal));
      R2.gondolas = [];
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2, gd = new THREE.Group(); gd.position.set(Math.cos(a) * Rw, Math.sin(a) * Rw, 0); spin.add(gd);
        gd.add(rideMesh(m => { m.box(1.6, 1.4, 1.6, [0x5a2a2a, 0x2a3a5a, 0x5a5a2a][i % 3], 0, -1.2, 0); m.beam([0, 0, 0], [0, -0.5, 0], 0.05, 0x555555); }));
        R2.gondolas.push(gd);
      }
      R2.hub = hub;
    } else if (rd.kind === 'coaster') { // the train sits at the station on the track; it runs across the field
      const path = [];
      for (let l = -70; l <= 70; l += 2.5) { const p = at(f.id, L.at + Math.sin(l * 0.04) * 8, l), h = 6 + 3 * Math.cos(l * 0.05); path.push(new THREE.Vector3(p[0] - c[0], p[1] + h + 0.9 - c[1], p[2] - c[2])); }
      R2.curve = new THREE.CatmullRomCurve3(path); R2.home = 0.5 + 2 / 140;
      const train = new THREE.Group(); g.add(train); R2.train = train;
      for (let k = 0; k < 3; k++) train.add(Object.assign(rideMesh(m => { m.box(2.0, 1.1, 3.0, 0x8a2020, 0, 0, 0); m.box(2.05, 0.3, 0.4, 0xc8a040, 0, 0.6, 1.2); for (const s2 of [-0.8, 0.8]) for (const z2 of [-1, 1]) m.cyl(0.25, 0.25, 0.2, 10, 0x111111, s2, -0.6, z2, 0, 0, Math.PI / 2); }), { name: 'car' + k }));
      R2.placeTrain = u => { train.children.forEach((car, k) => { const t2 = Math.min(1, Math.max(0, u - k * 0.024)); car.position.copy(R2.curve.getPointAt(t2)); car.lookAt(g.localToWorld(R2.curve.getPointAt(Math.min(1, t2 + 0.01)).clone())); }); };
      R2.u = R2.home; R2.placeTrain(R2.u);
    }
    // the target: a lamp over a ring at the ride (on the ground in front of the coaster's station)
    const ty = groundRaw(c[0], c[2]);
    R2.ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffc45a, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    R2.ring.position.set(c[0], ty + 0.3, c[2]); R2.ring.renderOrder = 4; root.add(R2.ring);
    R2.lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: lampTex, color: 0x8aff8a, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
    R2.lamp.position.set(c[0], ty + (rd.kind === 'coaster' ? 3 : rd.kind === 'carousel' ? 8.2 : rd.kind === 'swing' ? 16.5 : 2.5), c[2]); R2.lamp.scale.setScalar(rd.kind === 'swing' || rd.kind === 'carousel' ? 3.2 : 2.2); root.add(R2.lamp);
    // the General's platform: a ride operator's stand on legs, a rail round it
    if (rd.platform) {
      const pp = at(f.id, rd.platform[0], rd.platform[1]), h = 3.2;
      root.add(Object.assign(rideMesh(m => {
        m.box(3.4, 0.25, 3.4, 0x4a3a2a, pp[0], pp[1] + h, pp[2], 0, yaw, 0);
        for (const [u, v] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) m.box(0.2, h, 0.2, 0x3a2a1e, pp[0] + Math.cos(yaw) * u + Math.sin(yaw) * v, pp[1] + h / 2, pp[2] - Math.sin(yaw) * u + Math.cos(yaw) * v);
        for (let k = 0; k < 5; k++) m.box(0.12, 0.12, 2.2, 0x3a2a1e, pp[0] + Math.sin(yaw) * (k * 0.6 - 0.2), pp[1] + k * 0.6 + 0.3, pp[2] + Math.cos(yaw) * (k * 0.6 - 0.2) - 1.8, 0, yaw, 0);
      })));
    }
    R2.setArmed = on => { R2.armed = on; if (on) R2.t = -1; };
    R2.fire = () => { R2.armed = false; R2.t = 0; };
    R2.update = (dt, t) => {
      R2.ring.visible = R2.armed; R2.ring.scale.setScalar(R2.radius * (1 + 0.04 * Math.sin(t * 3)));
      R2.lamp.material.color.setHex(R2.armed ? 0x8aff8a : 0xff4a3a); R2.lamp.material.opacity = R2.armed ? 0.85 + 0.15 * Math.sin(t * 4) : 0.3;
      if (R2.t < 0) { // idle: the dead rides creak a little in the wind
        if (R2.kind === 'swing') { R2.top.rotation.y += dt * 0.02; for (const a of R2.chairs) a.rotation.z = 0.03 * Math.sin(t * 0.7 + a.rotation.y * 3); }
        if (R2.kind === 'wheel') { R2.top.rotation.z = 0.02 * Math.sin(t * 0.3); for (const gd of R2.gondolas) gd.rotation.z = -R2.top.rotation.z; }
        if (R2.kind === 'coaster' && R2.u !== R2.home) { R2.u += (R2.home - R2.u) * Math.min(1, dt * 0.6); R2.placeTrain(R2.u); }
        return;
      }
      R2.t += dt; const T2 = R2.t, run = Math.min(1, T2 / 0.8) * Math.max(0, Math.min(1, (6 - T2) / 1.5));
      if (R2.kind === 'swing') { R2.top.rotation.y += dt * 4.2 * run; R2.top.rotation.x = 0.14 * run * Math.sin(T2 * 1.3); for (const a of R2.chairs) a.rotation.z = 0.95 * run; }
      if (R2.kind === 'carousel') R2.top.rotation.y += dt * 5 * run;
      if (R2.kind === 'wheel') { R2.top.rotation.z += dt * 1.6 * run; for (const gd of R2.gondolas) gd.rotation.z = -R2.top.rotation.z + 0.4 * run * Math.sin(T2 * 3 + gd.position.x); }
      if (R2.kind === 'coaster') { R2.u = Math.min(1, R2.home + Math.pow(T2 / 3, 1.6) * (1 - R2.home) * 1.08); R2.placeTrain(R2.u); if (T2 > 4.2) { R2.u = 0; R2.placeTrain(0); } }
      if (T2 > 6.5) R2.t = -1;
    };
    rides[rd.id] = R2;
  }

  /* ---------------- the frame: the window you're at is the origin ---------------- */
  const frame = { ball: new THREE.Vector3(), heading: 0 };
  const _v = new THREE.Vector3();
  function setFrame(st) {
    frame.ball.set(...st.ball); frame.heading = st.heading; frame.st = st;
    const h = THREE.MathUtils.degToRad(st.heading);
    root.rotation.set(0, h, 0);
    root.position.copy(frame.ball).applyAxisAngle(new THREE.Vector3(0, 1, 0), h).multiplyScalar(-1);
    root.updateMatrixWorld(true);
    skyU.uMoon.value.copy(moonW).applyAxisAngle(new THREE.Vector3(0, 1, 0), h);
    aimLight(frame.ball, st.dir);
    if (!st.upper || true) lampTo = [frame.ball.x - st.dir[0] * 1.4, frame.ball.y + (st.upper ? 2.6 : 3.4), frame.ball.z - st.dir[1] * 1.4];
  }
  // the hanging lamp over the mat you're at (one light, moved, so the shaders never change)
  let lampTo = null;
  function aimLight(ball, dir) { // the moon's shadow box round the field in front of this window
    const c = [ball.x + dir[0] * 18, 0, ball.z + dir[1] * 18];
    sun.target.position.set(...c); sun.position.set(c[0] + moonW.x * 300, c[1] + moonW.y * 300, c[2] + moonW.z * 300);
    fill.target.position.set(...c); fill.position.set(ball.x - dir[0] * 40, 30, ball.z - dir[1] * 40);
  }
  const toWorld = v => root.worldToLocal(v);
  const toScene = v => root.localToWorld(v);
  // the ground in the scene's frame, with floors inside the building (so a ball from the mat starts on one)
  const inside = (x, z) => x > B.x0 && x < B.x1 && z > B.z0 && z < B.z1;
  function groundAt(xs, zs) {
    _v.set(xs, 0, zs); toWorld(_v);
    const y = inside(_v.x, _v.z) ? (frame.st && frame.st.upper ? FL : FG) : groundRaw(_v.x, _v.z);
    return y - frame.ball.y;
  }
  const surfaceAt = () => 'fairway';
  // the ground or the ground floor under a world point (zombies who get in stand on the floor)
  const floorAt = (x, z) => (inside(x, z) ? FG : groundRaw(x, z));

  // art pass 1: weeds, dead trees, vines, the wreckage, fog banks, the clown, crows, rats, litter (park-art.js)
  // the fairground round the fields: booths, rides, tents, bunting (park-fill.js; Rhys: "an actual carnival")
  const fair = addParkFill({ root, map, frames, groundRaw, at, headingOf, B, rides, lowq, mat: vc, R: rng(6161) });
  const art = addParkArt({ root, map, frames, groundRaw, at, headingOf, paveW, B, FG, FL, rides, bulbPts, lowq, mat: vc, R: rng(5151), frame, avoid: fair.occupied, perches: fair.perches });

  let neonT = 0;
  function animate(t, dt) {
    art.update(t, dt); fair.update(t, dt);
    skyU.uT.value = t; fogU.uT.value = t;
    const fl = Math.sin(t * 37) * 0.5 + Math.sin(t * 13.3) * 0.5, out = Math.sin(t * 0.7) > 0.93 && Math.sin(t * 23) > -0.2;
    bulb.intensity = out ? 0.15 : 2.0 + fl * 0.25; bulbMesh.material.color.setHex(out ? 0x332a20 : 0xffd9a0);
    neonT -= dt;
    if (neonT <= 0) { neonT = 0.08 + R() * 0.5; const on = [0, 0, R() < 0.7 ? 1 : 0, 0, R() < 0.12 ? 1 : 0, 0]; drawNeon(on); neonLight.intensity = on[2] ? 3 : 0.2; }
    bulbPts.material.size = 1.4 + 0.25 * Math.sin(t * 29);
    if (lampTo) { bulb.position.lerp(new THREE.Vector3(...lampTo), Math.min(1, dt * 1.5)); bulbMesh.position.copy(bulb.position); }
    animateBarrels(dt);
    firePools.material.opacity = 0.45 + 0.12 * Math.sin(t * 11) + 0.08 * Math.sin(t * 23.7);
    search.rotation.set(0.42 + 0.12 * Math.sin(t * 0.13), t * 0.21, 0);
    boltT -= dt; if (boltT <= 0) { bolt = 1; boltT = 9 + R() * 22; }
    if (bolt > 0) { bolt = Math.max(0, bolt - dt * 2.6); const f = bolt * (0.6 + 0.4 * Math.sin(t * 60)); skyU.uFlash.value = f; hemi.intensity = 0.42 + f * 0.9; } else { skyU.uFlash.value = 0; hemi.intensity = 0.42; }
    animateBoards(dt); animateDoors(dt); animateBox(dt, t); animateStriker(dt);
    for (const T of Object.values(traps)) T.update(dt, t);
    for (const R2 of Object.values(rides)) R2.update(dt, t);
  }

  return {
    renderer, scene, camera, root, sun, hemi, fill, bulb, flash, moonW, map, art, fair,
    boards, setBoards, setFrame, rides, setRideRadius: m => { for (const R2 of Object.values(rides)) R2.radius = m; }, openDoor, closeAllDoors, setBox, boxReveal, boxClose, strike, claw, toWorld, toScene, groundAt, surfaceAt, groundWorld: groundRaw, floorAt, traps, setTrapRadius, animate, frame,
    sunDir: new THREE.Vector3(0.2, 0.8, 0.3).normalize(), // for the shot view's ball shadow (a soft blob)
    aimShadows: () => {},
  };
}
