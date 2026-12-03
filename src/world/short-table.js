// The short-game turntable on the Practice Ground campus (global THREE; claude/brief-short-game.md, the blockout of
// 2 December 2026). Built by practice-ground.js into its root, at the table's centre. The rules are pure in
// src/short/table.js; this draws them.
//
//   const tab = createShortTable({ root, coarse, glsl, lmap, lbox, uOff });
//   tab.pose(ang, shape)        the table's angle (deg, clockwise from above) and the green's shape (or a blend)
//   tab.height(x, z)            the ground over the campus at a spot in the table-centred frame (null off it)
//   tab.surface(x, z)           what it plays as (physics names), null off it
//   tab.setActive(i)            the hole in play gets the full flagstick; the others keep knee-high practice pins
//   tab.setRing(ring | null)    the landing ring ({ u, w, r } in the table's frame), or none
//   tab.facePins(x, z)          the pennants turn to stay readable from where you stand
//
// The look (blockout): the turf in one mesh painted by surface (bentgrass on the green, a darker collar, a striped
// apron, short run-off, longer rough, sand, the pot's stacked-sod wall), lit by the campus's own floodlight map; a slim
// brushed frame flush with the ground and a dark seam where the table meets it. The machinery is heard, not seen.
import * as T from '../short/table.js';

export function createShortTable({ root, coarse = false, glsl = '', lmap = null, lbox = null, uOff = null }) {
  const group = new THREE.Group(); group.position.set(T.SITE.x, 0, T.SITE.z); group.userData.keep = true; root.add(group);
  const disc = new THREE.Group(); group.add(disc);                   // everything that turns
  let ang = 0, shape = T.namedShape('tour'), look = { ang, shape };

  /* ---------- the turf: a fine grid over the table, its corners folded onto the frame ---------- */
  const STEP = coarse ? 0.42 : 0.3, RIN = T.R - T.FRAME, N0 = Math.ceil(2 * RIN / STEP);
  const geo = new THREE.PlaneGeometry(N0 * STEP, N0 * STEP, N0, N0); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, N = pos.count;
  const U = new Float32Array(N), W = new Float32Array(N), base = new Float32Array(N), gk = new Float32Array(N), sh = new Float32Array(N);
  const paintA = new Float32Array(N * 4), paintB = new Float32Array(N * 4);
  const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < N; i++) {
    let u = pos.getX(i), w = pos.getZ(i); const r = Math.hypot(u, w);
    if (r > RIN) { u *= RIN / r; w *= RIN / r; }
    U[i] = u; W[i] = w; pos.setX(i, u); pos.setZ(i, w);
    const e = T.greenEdge(u, w);
    base[i] = T.surroundY(u, w) - T.bunkerDip(u, w);
    gk[i] = e < -T.COLLAR - 0.6 ? 0 : sstep(-T.COLLAR - 0.6, 0, e);
    // paint: A = green, collar, sand, rough · B = run-off, apron, pot wall (sod), -
    const s = T.surfaceLocal(u, w), B = T.bunkerAt(u, w);
    paintA.set([s === 'green' ? 1 : 0, s === 'fringe' ? 1 : 0, s === 'sand' ? 1 : 0, s === 'rough' ? 1 : 0], i * 4);
    paintB.set([s === 'runoff' ? 1 : 0, s === 'apron' ? 1 : 0, B && B.id === 'pot' ? 1 : 0, 0], i * 4);
  }
  geo.setAttribute('aPA', new THREE.BufferAttribute(paintA, 4)); geo.setAttribute('aPB', new THREE.BufferAttribute(paintB, 4));
  const turf = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, envMapIntensity: 0.25 });
  turf.onBeforeCompile = shd => {
    Object.assign(shd.uniforms, { uLmap: { value: lmap }, uLbox: { value: lbox }, uOff: uOff || { value: new THREE.Vector2() } });
    shd.vertexShader = shd.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aPA, aPB; varying vec4 vPA, vPB; varying vec2 vLoc; varying vec3 vWN, vWPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPA = aPA; vPB = aPB; vLoc = position.xz; vWN = normalize((modelMatrix * vec4(normal, 0.0)).xyz);')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shd.fragmentShader = shd.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vPA, vPB; varying vec2 vLoc; varying vec3 vWN, vWPos; uniform sampler2D uLmap; uniform vec4 uLbox; uniform vec2 uOff;
      ${glsl}`)
      .replace('#include <map_fragment>', `
      vec2 p = vLoc;
      float camD = length(vViewPosition), nearF = 1.0 - smoothstep(4.0, 18.0, camD), farF = smoothstep(14.0, 40.0, camD);
      float fine = fb(p * 6.0), mot = vn(p * 0.7), grain = mix(0.5, vn(p * 38.0) * 0.6 + vn(p * 83.0) * 0.4, nearF);
      // the green: the drills green's tour bentgrass, double cut on both diagonals
      float ua = (p.x + p.y) * 0.7071, ub = (p.x - p.y) * 0.7071;
      float sa = smoothstep(-0.35, 0.35, sin(ua * 5.61)), sb = smoothstep(-0.35, 0.35, sin(ub * 5.61 + 1.1));
      vec3 gr = mix(lin(vec3(0.28, 0.48, 0.21)), lin(vec3(0.31, 0.53, 0.235)), mix(abs(sa - sb), 0.5, farF) * 0.6) * (0.95 + 0.07 * fine + 0.04 * mot) * (0.93 + 0.14 * grain);
      vec3 col = lin(vec3(0.19, 0.35, 0.14)) * (0.86 + 0.2 * fine) * (0.86 + 0.28 * mix(0.5, vn(p * 29.0), nearF));  // the collar
      // the apron, a first cut mown in 1.5 m stripes across the table; the run-off cut shorter and paler
      float stp = smoothstep(-0.6, 0.6, sin(p.y * 2.09));
      vec3 ap = mix(lin(vec3(0.22, 0.39, 0.16)), lin(vec3(0.26, 0.44, 0.19)), stp * 0.7) * (0.9 + 0.14 * fine) * (0.86 + 0.26 * grain);
      vec3 ro = lin(vec3(0.27, 0.46, 0.2)) * (0.92 + 0.12 * fine) * (0.9 + 0.2 * grain);
      vec3 rg = lin(vec3(0.15, 0.25, 0.1)) * (0.74 + 0.4 * fb(p * 0.6)) * (0.82 + 0.36 * mix(0.5, vn(p * 41.0) * 0.6 + vn(p * 97.0) * 0.4, nearF));
      vec3 sd = lin(vec3(0.8, 0.72, 0.54)) * (0.9 + 0.12 * fine + 0.06 * vn(p * 7.0));
      // the pot's wall: stacked sods, dark bands of turf between the layers, where the ground is steep
      float steep = 1.0 - smoothstep(0.45, 0.8, vWN.y);
      vec3 sod = mix(lin(vec3(0.17, 0.13, 0.08)), lin(vec3(0.16, 0.28, 0.11)), step(0.5, fract(vWPos.y * 9.0))) * (0.85 + 0.2 * fine);
      col = mix(col, ap, vPB.y); col = mix(col, ro, vPB.x); col = mix(col, rg, vPA.w); col = mix(col, gr, vPA.x);
      col = mix(col, sd, vPA.z * (1.0 - steep * 0.85));
      col = mix(col, sod, max(vPB.z, vPA.z * 0.6) * steep);
      // raking: a slope facing west catches a little more light, so a few per cent of fall reads on the green
      float rake = vWN.x * 0.8 + vWN.z * 0.25;
      col *= mix(1.0, clamp(1.0 + 8.0 * rake - 2.0 * (1.0 - vWN.y), 0.55, 1.6), vPA.x);
      // the campus floods' pools and the street lamps' warm light, as on the ground round it
      vec2 q = vWPos.xz + uOff, lu = (q - uLbox.xy) / uLbox.zw;
      vec4 lm = texture2D(uLmap, lu);
      col *= clamp(lm.r * 1.25, 0.0, 1.25) + vec3(1.0, 0.66, 0.36) * min(lm.g * 1.25, 1.0) * 0.9;
      diffuseColor.rgb = col;`);
  };
  const turfMesh = new THREE.Mesh(geo, turf); turfMesh.receiveShadow = true; disc.add(turfMesh);

  /* ---------- the frame: slim brushed aluminium, flush, and a dark seam where the table meets the campus ---------- */
  const brush = (() => {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 16; const g = cv.getContext('2d');
    let sd = 91; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#b9c0c5'; g.fillRect(0, 0, 512, 16);
    for (let i = 0; i < 700; i++) { g.fillStyle = R() < 0.5 ? 'rgba(80,88,95,0.22)' : 'rgba(255,255,255,0.25)'; g.fillRect(R() * 512, R() * 16, 20 + R() * 120, 1); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.repeat.set(24, 1); return t;
  })();
  const ringGeo = (r0, r1, y, n = 256) => { const g = new THREE.RingGeometry(r0, r1, n, 1); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; };
  const frame = new THREE.Mesh(ringGeo(RIN - 0.02, T.R, 0.006), new THREE.MeshStandardMaterial({ color: 0xc4cbd0, map: brush, metalness: 0.45, roughness: 0.42 }));
  frame.receiveShadow = true; disc.add(frame);
  const seam = new THREE.Mesh(ringGeo(T.R, T.R + 0.035, 0.002), new THREE.MeshBasicMaterial({ color: 0x050607 }));
  group.add(seam);

  /* ---------- the holes: white liners, dark cups, knee-high practice pins and one full flagstick ---------- */
  const NC = T.HOLES.length, mq = new THREE.Matrix4(), q0 = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
  const holes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.054, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x050805 }), NC);
  const liners = new THREE.InstancedMesh(new THREE.RingGeometry(0.054, 0.062, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe8ece6, toneMapped: false }), NC);
  holes.renderOrder = liners.renderOrder = 1; disc.add(holes, liners);
  const STICK = 0.6;
  const sticks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0055, 0.0055, STICK, 6).translate(0, STICK / 2, 0), new THREE.MeshStandardMaterial({ color: 0xf2f0e8, roughness: 0.45 }), NC);
  const pg = new THREE.BufferGeometry(), Tp = STICK - 0.004, L = 0.2, Hh = 0.12, pv = [];
  const P = (k, f) => [k * L, Tp - Hh / 2 + f * (Hh / 2) * (1 - k), 0.022 * Math.sin(k * Math.PI * 1.6)];
  for (let k = 0; k < 4; k++) { const u0 = k / 4, u1 = (k + 1) / 4; pv.push(...P(u0, 1), ...P(u0, -1), ...P(u1, -1), ...P(u0, 1), ...P(u1, -1), ...P(u1, 1)); }
  pg.setAttribute('position', new THREE.Float32BufferAttribute(pv, 3)); pg.computeVertexNormals();
  const pennants = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ color: 0xf4f3ee, side: THREE.DoubleSide, roughness: 0.85 }), NC);
  disc.add(sticks, pennants);
  // the full flagstick (Rhys's pick: it reads from 75-100 yd): 2.13 m, a yellow flag with a ripple
  const flagstick = new THREE.Group(); disc.add(flagstick);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 2.13, 8).translate(0, 1.065, 0), new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.5 }));
  const fgeo = new THREE.PlaneGeometry(0.5, 0.36, 10, 4); fgeo.translate(0.25, 0, 0);
  const flag = new THREE.Mesh(fgeo, new THREE.MeshStandardMaterial({ color: 0xf2c81e, roughness: 0.75, side: THREE.DoubleSide, emissive: new THREE.Color(0xf2c81e), emissiveIntensity: 0.35 }));
  flag.position.y = 1.93; flagstick.add(pole, flag);
  const flagBase = Float32Array.from(fgeo.attributes.position.array);
  pole.castShadow = flag.castShadow = true;
  let active = 0, eye = [0, 40];
  const pinY = new Float32Array(NC);
  const qf = new THREE.Quaternion(), yAx = new THREE.Vector3(0, 1, 0);
  function placePins() {
    T.HOLES.forEach((h, i) => {
      const g = T.groundLocal(h.u, h.w, shape), y = g + 0.003;
      holes.setMatrixAt(i, mq.compose(v.set(h.u, y + 0.001, h.w), q0, one));
      liners.setMatrixAt(i, mq.compose(v.set(h.u, y, h.w), q0, one));
      pinY[i] = g - 0.02;
      sticks.setMatrixAt(i, mq.compose(v.set(h.u, pinY[i], h.w), q0, i === active ? new THREE.Vector3(0, 0, 0) : one));
    });
    holes.instanceMatrix.needsUpdate = liners.instanceMatrix.needsUpdate = sticks.instanceMatrix.needsUpdate = true;
    const h = T.HOLES[active]; flagstick.position.set(h.u, pinY[active], h.w);
    facePennants();
  }
  // the pennants turn to stay at an angle to the camera, never edge-on (eye in the page's frame; the table turns)
  function facePennants() {
    const [eu, ew] = T.toLocal(eye[0], eye[1], ang);
    T.HOLES.forEach((h, i) => {
      const yaw = Math.atan2(eu - h.u, ew - h.w) + (i % 2 ? 0.55 : -0.55);
      qf.setFromAxisAngle(yAx, yaw);
      pennants.setMatrixAt(i, mq.compose(v.set(h.u, pinY[i], h.w), qf, i === active ? new THREE.Vector3(0, 0, 0) : one));
    });
    pennants.instanceMatrix.needsUpdate = true;
    flag.rotation.y = Math.atan2(eu - T.HOLES[active].u, ew - T.HOLES[active].w) - Math.PI / 2 + 0.6;
  }

  /* ---------- the landing ring: draped on the green, lit ---------- */
  const NR = 96, rg = new THREE.BufferGeometry(), rp = new Float32Array((NR + 1) * 6), ri = [];
  for (let k = 0; k < NR; k++) { const a = k * 2; ri.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setIndex(ri);
  const ringMesh = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0x8fdcff, toneMapped: false, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
  ringMesh.renderOrder = 2; ringMesh.visible = false; ringMesh.frustumCulled = false; disc.add(ringMesh);
  const fillGeo = new THREE.BufferGeometry(), fp = new Float32Array((NR + 2) * 3), fi = [];
  for (let k = 0; k < NR; k++) fi.push(0, k + 1, k + 2);
  fillGeo.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fillGeo.setIndex(fi);
  const fillMesh = new THREE.Mesh(fillGeo, new THREE.MeshBasicMaterial({ color: 0x8fdcff, toneMapped: false, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }));
  fillMesh.renderOrder = 2; fillMesh.visible = false; fillMesh.frustumCulled = false; disc.add(fillMesh);
  let ring = null;
  function drapeRing() {
    if (!ring) { ringMesh.visible = fillMesh.visible = false; return; }
    const y = (u, w) => T.groundLocal(u, w, shape) + 0.025;
    fp.set([ring.u, y(ring.u, ring.w), ring.w], 0);
    for (let k = 0; k <= NR; k++) {
      const a = k / NR * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), band = Math.max(0.12, ring.r * 0.09), r0 = ring.r - band, r1 = ring.r + 0.03;
      const u0 = ring.u + c * r0, w0 = ring.w + s * r0, u1 = ring.u + c * r1, w1 = ring.w + s * r1;
      rp.set([u0, y(u0, w0), w0, u1, y(u1, w1), w1], k * 6);
      if (k < NR + 1) { const uf = ring.u + c * ring.r, wf = ring.w + s * ring.r; fp.set([uf, y(uf, wf) - 0.005, wf], (k + 1) * 3); }
    }
    rg.attributes.position.needsUpdate = fillGeo.attributes.position.needsUpdate = true;
    ringMesh.visible = fillMesh.visible = true;
  }

  /* ---------- reshaping: the shape's heights per vertex, a two-shape blend between them while it moves ---------- */
  const cache = new Map();                    // shape -> its heights on the green's vertices
  const shapeH = S => {
    if (cache.has(S)) return cache.get(S);
    const a = new Float32Array(N);
    for (let i = 0; i < N; i++) a[i] = gk[i] > 0 ? T.GREEN_Y + T.shapeAt(U[i], W[i], S) : 0;
    if (cache.size > 6) cache.delete(cache.keys().next().value);
    cache.set(S, a); return a;
  };
  let meshKey = null, frameN = 0;
  function applyHeights(S) {
    let A, B, k = 1;
    if (S.blend) [A, B, k] = S.blend; else A = B = S;
    const key = A === B ? A : null;
    if (key && meshKey === key) return false;
    const hA = shapeH(A), hB = shapeH(B);
    for (let i = 0; i < N; i++) { const gH = hA[i] + (hB[i] - hA[i]) * k; pos.setY(i, base[i] * (1 - gk[i]) + gH * gk[i]); }
    pos.needsUpdate = true;
    meshKey = key;
    return true;
  }
  function pose(a, S) {
    const changed = applyHeights(S);
    ang = a; shape = S; look = { ang, shape };
    disc.rotation.y = -a * Math.PI / 180;
    if (changed && (!S.blend || frameN++ % 2 === 0 || S.blend[2] >= 1)) { geo.computeVertexNormals(); placePins(); drapeRing(); }
    else if (changed) { placePins(); }
    facePennants();
  }
  pose(0, shape); geo.computeVertexNormals(); geo.computeBoundingSphere(); placePins();

  return {
    group, pose,
    get look() { return look; },
    height(x, z) { return T.groundAt(x, z, look); },
    surface(x, z) { const s = T.surfaceAt(x, z, look); return s ? T.PHYS[s] : null; },
    setActive(i) { active = i; placePins(); },
    setRing(r) { ring = r; drapeRing(); },
    facePins(x, z) { if (Math.abs(x - eye[0]) + Math.abs(z - eye[1]) < 0.05) return; eye = [x, z]; facePennants(); },
    // the flag stirs a little (the page's clock)
    tick(clock) {
      const p = fgeo.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = flagBase[i * 3], y = flagBase[i * 3 + 1]; p.setZ(i, Math.sin(clock * 3 + x * 9) * 0.03 * (x / 0.5)); p.setY(i, y - 0.04 * (x / 0.5) ** 2); }
      p.needsUpdate = true;
    },
  };
}
