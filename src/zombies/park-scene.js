// The old park at night, as a blockout (global THREE, r147): the arcade building where the four paths
// cross, its boarded windows and range mats, the four fields and their landmarks, a low moon, ground fog,
// dead neon. Everything world-fixed lives under `root`; the page moves `root` so the window you're at has
// its ball at the origin facing −z (the shot view's frame), so the shared shot view, aim line and kit
// work unchanged. The art pass comes in stage 4.
//
//   const P = createParkScene(container, PARK);
//   P.setFrame(station)          // put that window's ball at the origin, facing −z
//   P.toWorld(v) / P.toScene(v)  // between the scene's frame and the park's
//   P.groundAt(x, z)             // scene frame, for the physics (floors inside the building)
//   P.boards[winId]              // the board meshes, P.setBoards(winId, n, max)
//   P.animate(t, dt)

import { createStage, fbm, rng, GLSL_NOISE } from '../world/stage.js';
import { YD, makeGround, fieldFrame, fromField, halfWidth, windowOf, facing, toField, contraptionAt } from './park-map.js';

const C = c => new THREE.Color(c);

/* ---------------- merging parts into one mesh per material ---------------- */
function createMerger() {
  const parts = [];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  function add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = one) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s));
    const n = g.attributes.position.count, col = new Float32Array(n * 3), cc = C(color);
    for (let i = 0; i < n; i++) col.set([cc.r, cc.g, cc.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    parts.push(g); geo.dispose(); return g;
  }
  return {
    add,
    box: (w, h, d, color, x, y, z, rx = 0, ry = 0, rz = 0) => add(new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz),
    cyl: (rt, rb, h, seg, color, x, y, z, rx = 0, ry = 0, rz = 0) => add(new THREE.CylinderGeometry(rt, rb, h, seg), color, x, y, z, rx, ry, rz),
    // a beam between two points
    beam: (a, b, r, color, seg = 5) => {
      const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
      const g = new THREE.CylinderGeometry(r, r, L, seg); g.translate(0, L / 2, 0);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
      return add(g, color, a[0], a[1], a[2]);
    },
    get count() { return parts.length; },
    mesh(material) {
      let n = 0; for (const g of parts) n += g.attributes.position.count;
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
      for (const g of parts) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; g.dispose(); }
      parts.length = 0;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, material); return m;
    },
  };
}
// a flat wall from a 2D outline (u along the wall, v up) with rectangular holes, extruded `t` thick
function wallGeo(outline, holes, t) {
  const sh = new THREE.Shape(outline.map(([u, v]) => new THREE.Vector2(u, v)));
  for (const [u0, v0, u1, v1] of holes) sh.holes.push(new THREE.Path([new THREE.Vector2(u0, v0), new THREE.Vector2(u1, v0), new THREE.Vector2(u1, v1), new THREE.Vector2(u0, v1)]));
  const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }); g.translate(0, 0, -t / 2); return g;
}

function canvasTex(w, h, draw, { repeat = null, srgb = true } = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); if (srgb) t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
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
  const skyU = { uMoon: { value: moonW.clone() }, uT: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4000, 40, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position + cameraPosition, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vDir; uniform vec3 uMoon; uniform float uT;
${GLSL_NOISE}
float h31(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
void main(){
  vec3 d = normalize(vDir); float h = d.y;
  vec3 c = mix(vec3(0.05, 0.065, 0.10), vec3(0.008, 0.01, 0.022), smoothstep(-0.02, 0.5, h));
  c += vec3(0.09, 0.05, 0.06) * exp(-max(h, 0.0) * 22.0) * smoothstep(-0.1, 0.0, h);
  vec3 sp = d * 240.0, cell = floor(sp); float r = h31(cell);
  c += vec3(0.85, 0.9, 1.0) * step(0.983, r) * smoothstep(0.3, 0.0, length(fract(sp) - 0.5)) * smoothstep(0.04, 0.25, h) * (0.5 + 0.5 * sin(uT * (1.5 + r * 4.0) + r * 30.0));
  float a = acos(clamp(dot(d, uMoon), -1.0, 1.0));
  vec2 mp = vec2(dot(d, normalize(cross(uMoon, vec3(0.0, 1.0, 0.0)))), d.y - uMoon.y) * 26.0;
  c = mix(c, vec3(1.0, 0.93, 0.82) * (0.6 + 0.45 * smoothstep(0.3, 0.7, fb(mp + 3.0))), smoothstep(0.034, 0.03, a));
  c += vec3(0.5, 0.55, 0.68) * (exp(-a * 9.0) * 0.32 + exp(-a * 2.6) * 0.07);
  vec2 cp = d.xz / max(d.y + 0.06, 0.04) * 0.5 + vec2(uT * 0.003, 0.0);
  float cl = smoothstep(0.45, 0.8, fb(cp * 1.4)) * smoothstep(-0.02, 0.12, h);
  c = mix(c, vec3(0.03, 0.035, 0.05) + vec3(0.4, 0.45, 0.58) * exp(-a * 4.5) * 0.45, cl * 0.85);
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
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: groundTex, vertexColors: true, roughness: 0.96 }));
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
  const vc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.05 });
  const vcMetal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.55 });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: true });

  /* ---------------- the building ---------------- */
  const bld = createMerger(), plaster = 0x4a4540, brick = 0x3d3632, trim = 0x2c2a28, floorC = 0x34312d, inner = 0x37332f;
  const T = 0.3, EAVE = FL + 1.0, RIDGE = EAVE + 4.0;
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
    // what's shut: door A (boarded leaf) and the stairs (a barrier of planks)
    bld.box(1.75, 2.45, 0.08, 0x4a3a2a, dA.at[0], FG + 1.23, dA.at[1] - 0.18);
    for (const y of [0.6, 1.4, 2.1]) bld.box(2.2, 0.18, 0.05, 0x6b5440, dA.at[0], FG + y, dA.at[1] - 0.26, 0, 0, (R() - 0.5) * 0.4);
    for (const y of [0.5, 1.1]) bld.box(2.6, 0.16, 0.05, 0x6b5440, -10.1, FG + y, -2.1, 0, 0, (R() - 0.5) * 0.3);
    for (const y of [0.5, 1.1]) bld.box(2.6, 0.16, 0.05, 0x6b5440, 10.1, FG + y, 2.1, 0, 0, (R() - 0.5) * 0.3);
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
    // the claw machine (mystery box spot 1) on the east wall, still lit
    const bx = map.items.find(i => i.id === 'box-1').at;
    ins.box(1.3, 0.9, 1.3, 0x7a1820, bx[0], FG + 0.45, bx[1]); ins.box(1.3, 0.25, 1.3, 0x7a1820, bx[0], FG + 2.15, bx[1]);
    glow.box(1.22, 1.15, 1.22, 0x5a4870, bx[0], FG + 1.47, bx[1]);
    // old range ball machines left of the north window, the prize booth right of it
    for (const id of ['m-cluster', 'm-skipper']) { const it = map.items.find(i => i.id === id); ins.box(1.0, 1.9, 0.8, 0x6a6e70, it.at[0], FG + 0.95, it.at[1]); ins.box(0.5, 0.35, 0.1, 0x202020, it.at[0], FG + 0.9, it.at[1] + 0.42); glow.box(0.6, 0.12, 0.04, id === 'm-cluster' ? 0x803010 : 0x104a80, it.at[0], FG + 1.62, it.at[1] + 0.42); }
    { const it = map.items.find(i => i.id === 'p-quick'); ins.box(2.2, 1.1, 1.0, 0x6a2a30, it.at[0], FG + 0.55, it.at[1]); ins.box(2.4, 0.12, 1.2, 0x3a1a1e, it.at[0], FG + 2.6, it.at[1]); for (const s of [-1, 1]) ins.box(0.08, 1.5, 0.08, 0x3a1a1e, it.at[0] + s * 1.1, FG + 1.85, it.at[1] + 0.5); }
    // the wing: a workshop (seen through the door later)
    ins.box(3, 0.9, 0.9, 0x4a3a2a, 3, FG + 0.45, 7.8); ins.box(1.6, 0.8, 1.2, 0x7a2a20, -2, FG + 0.4, 4.5);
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
  const bulbs = [];
  for (const f of map.fields) {
    const yaw = headingOf(f.id);
    for (const L of f.landmarks) {
      if (L.kind === 'stalls') { // game stalls both sides of the avenue
        for (let d = L.from; d <= L.to; d += 15) for (const s of [-1, 1]) {
          const p = at(f.id, d, s * (L.side - 4 + R() * 3)); const c = [0x6a2a2a, 0x2a4a6a, 0x6a5a2a, 0x3a5a3a][Math.floor(R() * 4)];
          prop.box(4.6, 2.6, 3.4, 0x3a3028, p[0], p[1] + 1.3, p[2], 0, yaw, 0);
          prop.box(5.0, 0.25, 4.0, c, p[0], p[1] + 2.85, p[2], 0.12 * s, yaw, 0);
          prop.box(4.8, 1.0, 0.12, c, p[0] - Math.cos(yaw) * s * 1.7 * 0, p[1] + 3.4, p[2], 0, yaw + Math.PI / 2, 0);
          if (R() < 0.35) bulbs.push([p[0], p[1] + 2.75, p[2], 0xffc070]);
        }
      } else if (L.kind === 'swing') { // a chair swing ride: a mast, a tilted top, chains and seats
        const p = at(f.id, L.at, L.off);
        metal.cyl(0.6, 0.9, 14, 8, 0x3a3f44, p[0], p[1] + 7, p[2]);
        metal.cyl(6.5, 6.5, 0.6, 16, 0x5a3a40, p[0], p[1] + 14, p[2], 0.12, 0, 0.05);
        for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, x = p[0] + Math.cos(a) * 6.2, z = p[2] + Math.sin(a) * 6.2; metal.beam([x, p[1] + 13.7, z], [x, p[1] + 4.2, z], 0.03, 0x555555); prop.box(0.7, 0.1, 0.6, 0x6a4a2a, x, p[1] + 4.1, z); }
      } else if (L.kind === 'booths') {
        for (const s of [-1, 1]) { const p = at(f.id, L.at, s * 9); prop.box(3, 3, 3, 0x5a2a22, p[0], p[1] + 1.5, p[2], 0, yaw, 0); prop.cyl(0.1, 2.4, 1.6, 4, 0x2a1a18, p[0], p[1] + 3.8, p[2], 0, yaw + Math.PI / 4, 0); }
      } else if (L.kind === 'gate') { // the main gate: two towers and an arch
        for (const s of [-1, 1]) { const p = at(f.id, L.at, s * 12); prop.box(2.5, 10, 2.5, 0x4a3a30, p[0], p[1] + 5, p[2], 0, yaw, 0); prop.cyl(0.1, 1.9, 2.2, 4, 0x2a2420, p[0], p[1] + 11, p[2], 0, yaw + Math.PI / 4, 0); }
        const p = at(f.id, L.at, 0); prop.box(24, 1.6, 1.0, 0x5a3a30, p[0], p[1] + 9.2, p[2], 0, yaw + Math.PI / 2, 0);
        for (let k = -5; k <= 5; k++) if (R() < 0.4) { const q = at(f.id, L.at - 0.6, k * 2); bulbs.push([q[0], q[1] + 8.3, q[2], 0xffd890]); }
      } else if (L.kind === 'carts') {
        for (const s of [-1, 0.5]) { const p = at(f.id, L.at + s * 4, s * 14); prop.box(2.6, 1.3, 1.5, 0x6a5a40, p[0], p[1] + 0.95, p[2], 0, yaw + 0.4 * s, 0); prop.box(2.8, 0.1, 1.8, 0x8a3a30, p[0], p[1] + 2.6, p[2], 0, yaw + 0.4 * s, 0); for (const k of [-1, 1]) prop.cyl(0.18, 0.18, 0.1, 10, 0x222222, p[0] + k, p[1] + 0.25, p[2], Math.PI / 2, yaw, 0); }
      } else if (L.kind === 'carousel') {
        const p = at(f.id, L.at, L.off);
        prop.cyl(8.5, 8.5, 0.5, 24, 0x5a4a3a, p[0], p[1] + 0.25, p[2]);
        metal.cyl(0.5, 0.5, 5, 8, 0x8a7a50, p[0], p[1] + 2.8, p[2]);
        prop.cyl(0.2, 9.2, 2.4, 24, 0x6a2a2a, p[0], p[1] + 6.4, p[2]);
        for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, x = p[0] + Math.cos(a) * 7, z = p[2] + Math.sin(a) * 7; metal.cyl(0.05, 0.05, 4.8, 4, 0x9a8a5a, x, p[1] + 2.9, z); prop.box(0.35, 0.9, 1.4, 0xd8d0c0, x, p[1] + 1.5 + (i % 2) * 0.4, z, 0, -a, 0); if (i % 3 === 0) bulbs.push([x, p[1] + 5.2, z, 0xffe0a0]); }
      } else if (L.kind === 'fountain') {
        const p = at(f.id, L.at, L.off); prop.cyl(5, 5.2, 0.7, 20, 0x6a6660, p[0], p[1] + 0.35, p[2]); prop.cyl(0.6, 0.9, 2.6, 10, 0x6a6660, p[0], p[1] + 1.6, p[2]); prop.cyl(1.8, 1.4, 0.3, 14, 0x6a6660, p[0], p[1] + 2.9, p[2]);
      } else if (L.kind === 'grove' || L.kind === 'lift' && false) {
        for (let i = 0; i < 26; i++) { const p = at(f.id, L.at + (R() - 0.3) * 30, (R() - 0.5) * 120); const h = 7 + R() * 7; prop.cyl(0.25, 0.4, h, 5, 0x2a2018, p[0], p[1] + h / 2, p[2]); prop.add(new THREE.IcosahedronGeometry(2.4 + R() * 1.6, 0), 0x1e2a1e, p[0], p[1] + h, p[2]); }
      } else if (L.kind === 'icecream') {
        const p = at(f.id, L.at, L.off); prop.box(3.2, 2.6, 2.6, 0xc8b8a8, p[0], p[1] + 1.3, p[2], 0, yaw, 0); prop.cyl(0.05, 1.6, 2.0, 12, 0xd8a0a8, p[0], p[1] + 3.6, p[2]);
      } else if (L.kind === 'wheel') { // the dead Ferris wheel, on the low ground
        const p = at(f.id, L.at, L.off), Rw = 26, cy = p[1] + Rw + 4;
        const wg = new THREE.TorusGeometry(Rw, 0.45, 6, 64); metal.add(wg, 0x2a2e36, p[0], cy, p[2], 0, yaw + Math.PI / 2, 0);
        const wg2 = new THREE.TorusGeometry(Rw * 0.62, 0.3, 6, 48); metal.add(wg2, 0x2a2e36, p[0], cy, p[2], 0, yaw + Math.PI / 2, 0);
        const ax = [Math.cos(yaw), 0, -Math.sin(yaw)];
        for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, c = Math.cos(a) * Rw, s = Math.sin(a) * Rw; const rim = [p[0] + ax[0] * c, cy + s, p[2] + ax[2] * c]; metal.beam([p[0], cy, p[2]], rim, 0.15, 0x2a2e36); prop.box(1.6, 1.4, 1.6, [0x5a2a2a, 0x2a3a5a, 0x5a5a2a][i % 3], rim[0], rim[1] - 1.2, rim[2], 0, yaw, 0.03); }
        for (const s of [-1, 1]) metal.beam([p[0] + ax[0] * s * 10 + Math.sin(yaw) * 2, p[1], p[2] + ax[2] * s * 10 + Math.cos(yaw) * 2], [p[0], cy, p[2]], 0.5, 0x22262c);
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
        const tp = at(f.id, L.at, 2); prop.box(2.0, 1.2, 9, 0x8a2020, tp[0], tp[1] + 9.9, tp[2], 0, yaw + Math.PI / 2, 0);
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
    const h = 9 + R() * 10; prop.cyl(0.3, 0.5, h, 5, 0x1e1a16, x, y + h / 2, z); prop.add(new THREE.IcosahedronGeometry(3.5 + R() * 2.5, 0), 0x172018, x, y + h, z);
  }
  for (const f of map.fields) for (let d = 30; d < f.length; d += 40) for (const s of [-1, 1]) {
    const p = at(f.id, d, s * (f.id === 'midway' ? 15 : 6)); metal.cyl(0.07, 0.1, 4.2, 6, 0x2a2c30, p[0], p[1] + 2.1, p[2]);
    if (R() < 0.3) bulbs.push([p[0], p[1] + 4.25, p[2], 0xffcf90]);
  }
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
  const fogU = { uT: { value: 0 }, uCol: { value: new THREE.Color(0x6a7c9c) } };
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
  float a = smoothstep(0.38, 0.85, n) * 0.26 * smoothstep(8.0, 30.0, length(vW.xz - cameraPosition.xz));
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
    const T = { kind, win: w.id, armed: true, t: -1, radius: 4 * YD };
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
    T.lamp.position.set(tx, ty + 2.85, tz); T.lamp.scale.setScalar(1.6); root.add(T.lamp);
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

  let neonT = 0;
  function animate(t, dt) {
    skyU.uT.value = t; fogU.uT.value = t;
    const fl = Math.sin(t * 37) * 0.5 + Math.sin(t * 13.3) * 0.5, out = Math.sin(t * 0.7) > 0.93 && Math.sin(t * 23) > -0.2;
    bulb.intensity = out ? 0.15 : 2.0 + fl * 0.25; bulbMesh.material.color.setHex(out ? 0x332a20 : 0xffd9a0);
    neonT -= dt;
    if (neonT <= 0) { neonT = 0.08 + R() * 0.5; const on = [0, 0, R() < 0.7 ? 1 : 0, 0, R() < 0.12 ? 1 : 0, 0]; drawNeon(on); neonLight.intensity = on[2] ? 3 : 0.2; }
    bulbPts.material.size = 1.4 + 0.25 * Math.sin(t * 29);
    if (lampTo) { bulb.position.lerp(new THREE.Vector3(...lampTo), Math.min(1, dt * 1.5)); bulbMesh.position.copy(bulb.position); }
    animateBoards(dt);
    for (const T of Object.values(traps)) T.update(dt, t);
  }

  return {
    renderer, scene, camera, root, sun, hemi, fill, bulb, flash, moonW, map,
    boards, setBoards, setFrame, toWorld, toScene, groundAt, surfaceAt, groundWorld: groundRaw, floorAt, traps, setTrapRadius, animate, frame,
    sunDir: new THREE.Vector3(0.2, 0.8, 0.3).normalize(), // for the shot view's ball shadow (a soft blob)
    aimShadows: () => {},
  };
}
