// The drills green on the Practice Ground campus (global THREE): a putting green on a deck of actuators beside the
// Swing Lab that reshapes itself between putts, with the machinery on show (claude/brief-putting-green.md, Stage 2;
// the shapes are src/putting/drills-green.js). Built by practice-ground.js into its root, in campus coordinates.
//
//   const deck = createDrillsDeck({ root, M, BASIC, padY, coarse, glsl, glow });
//   deck.height(lx, lz)              the surface over the deck top, local metres (what groundAt adds)
//   deck.setShape(S, { instant })    reshape: a two-second blend (never with a ball rolling: the page's job)
//   deck.busy                        true while it moves
//   deck.setActive(i) · deck.facePins(x, z) · deck.marks({ lane, circles }) · deck.tick(now)
//
// The look: a raised deck with a steel edge 0.6 m over the pad, a cool LED line under its lip, a service trench along
// the south side where the actuator heads rise and fall with the green, a lit panel naming the shape, nine white-lined
// cups each with a short practice pin (the hole in play's pennant yellow), and low lamps either side raking across the turf so the contour reads without the grid.
import * as DG from '../putting/drills-green.js';

export function createDrillsDeck({ root, M, BASIC, padY = 0, coarse = false, glsl = '', glow = () => {}, floods = [] }) {
  const SX = DG.SITE.x, SZ = DG.SITE.z, TOP = padY + DG.SITE.deck;
  let cur = DG.namedShape('tour', 'tour'), prev = null, t0 = 0, busy = false, tNow = 0;   // tNow: the world's clock
  const DUR = 2.0;
  const sstep = k => k * k * (3 - 2 * k);
  const blendK = () => sstep(Math.min(1, (tNow - t0) / DUR));
  const height = (lx, lz) => (busy && prev ? DG.blendHeight(lx, lz, prev, cur, blendK()) : DG.heightAt(lx, lz, cur));
  const group = new THREE.Group(); group.position.set(SX, 0, SZ); group.userData.keep = true; root.add(group);

  /* ---------- the turf: a fine mesh over the deck, its edge on the steel ---------- */
  const STEP = coarse ? 0.42 : 0.32, X0 = -26, Z0 = -19.5, NX = Math.ceil(52 / STEP), NZ = Math.ceil(39 / STEP);
  const geo = new THREE.PlaneGeometry(NX * STEP, NZ * STEP, NX, NZ); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, N = pos.count, edge = new Float32Array(N), LX = new Float32Array(N), LZ = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    let x = pos.getX(i) + X0 + NX * STEP / 2, z = pos.getZ(i) + Z0 + NZ * STEP / 2;
    if (!DG.onDeck(x, z)) { const th = Math.atan2(z, x), r = DG.edgeRadius(th) + DG.COLLAR; x = r * Math.cos(th); z = r * Math.sin(th); }
    LX[i] = x; LZ[i] = z; edge[i] = DG.edgeDist(x, z);
    pos.setX(i, x); pos.setZ(i, z);       // the corners outside the outline fold onto it (they used to stay put: a turf rectangle)
  }
  geo.setAttribute('aEdge', new THREE.BufferAttribute(edge, 1));
  const hA = new Float32Array(N), hB = new Float32Array(N);
  const turf = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, envMapIntensity: 0.25 });
  const cupU = DG.CUPS.map(c => new THREE.Vector2(c.x, c.z));
  turf.onBeforeCompile = sh => {
    sh.uniforms.uCups = { value: cupU };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aEdge; varying float vEdge; varying vec2 vLoc; varying vec3 vN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEdge = aEdge; vLoc = position.xz; vN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying float vEdge; varying vec2 vLoc; varying vec3 vN; uniform vec2 uCups[${DG.CUPS.length}];
      ${glsl}`)
      .replace('#include <map_fragment>', `
      vec2 p = vLoc;
      // art pass 3 (Rhys: tour bentgrass): a fine, dense grain; the green double-cut on the two diagonals in mower-width
      // passes (0.56 m), so it reads as a soft diamond check that fades to an even sheen far off; faint wear round each cup
      float camD = length(vViewPosition), nearF = 1.0 - smoothstep(4.0, 18.0, camD), farF = smoothstep(14.0, 40.0, camD);
      float fine = fb(p * 6.0), mot = vn(p * 0.7), grain = mix(0.5, vn(p * 38.0) * 0.6 + vn(p * 83.0) * 0.4, nearF);
      float ua = (p.x + p.y) * 0.7071, ub = (p.x - p.y) * 0.7071;
      float sa = smoothstep(-0.35, 0.35, sin(ua * 5.61)), sb = smoothstep(-0.35, 0.35, sin(ub * 5.61 + 1.1));
      float chk = mix(abs(sa - sb), 0.5, farF);                        // light where the passes cross the same way
      vec3 g = mix(lin(vec3(0.28, 0.48, 0.21)), lin(vec3(0.31, 0.53, 0.235)), chk * 0.6) * (0.95 + 0.07 * fine + 0.04 * mot) * (0.93 + 0.14 * grain);
      for (int i = 0; i < ${DG.CUPS.length}; i++) {                     // a scuffed, paler ring where feet go round the hole
        float d = length(p - uCups[i]);
        float w = smoothstep(0.22, 0.45, d) * (1.0 - smoothstep(0.7, 1.5, d));
        g = mix(g, g * vec3(1.06, 1.04, 0.9), w * (0.55 + 0.45 * vn(p * 9.0 + float(i))));
      }
      // the collar: a longer, darker, coarser cut, its blades catching the light close to
      vec3 fr = lin(vec3(0.19, 0.35, 0.14)) * (0.86 + 0.2 * fine) * (0.86 + 0.28 * mix(0.5, vn(p * 29.0), nearF));
      vec3 col = mix(fr, g, smoothstep(-0.08, 0.08, vEdge));
      col *= 1.0 - 0.16 * (1.0 - smoothstep(0.0, 0.09, abs(vEdge + 0.04)));      // a crisp line where the green meets the collar
      // a slope facing west (toward the Swing Lab) catches more light, one facing away less, so a few per cent of fall
      // reads on the turf without the grid (the floods come from high up, so this does the raking)
      vec3 n = normalize(vN); float rake = n.x * 0.8 + n.z * 0.25;
      col *= clamp(1.0 + 8.0 * rake - 2.0 * (1.0 - n.y), 0.5, 1.6);
      diffuseColor.rgb = col;`);
  };
  // no sun shadows on the putting surface: the campus key light is the masts behind the range's tee, and the shadows of
  // trees and poles 100 m off lay dark bands across the green that read as contour
  const turfMesh = new THREE.Mesh(geo, turf); group.add(turfMesh);

  /* ---------- the steel edge, its LED line, and the pad round it ---------- */
  const NE = 240, edgeAt = k => { const th = k / NE * Math.PI * 2, r = DG.edgeRadius(th) + DG.COLLAR; return [r * Math.cos(th), r * Math.sin(th)]; };
  const ribbon = (lo, hi) => { const g = new THREE.BufferGeometry(), P = new Float32Array((NE + 1) * 6), I = []; for (let k = 0; k < NE; k++) { const a = k * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I); return { g, lo, hi }; };
  // art pass 3 (Rhys: match the range): a slim brushed-aluminium frame like the tilting tee's, a dark shadow gap where
  // the turf meets it, and a softer LED line under the lip
  const brush = (() => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 32; const g = cv.getContext('2d');
    let sd = 83; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#b9c0c5'; g.fillRect(0, 0, 256, 32);
    for (let i = 0; i < 500; i++) { g.fillStyle = R() < 0.5 ? 'rgba(80,88,95,0.22)' : 'rgba(255,255,255,0.25)'; g.fillRect(R() * 256, R() * 32, 20 + R() * 120, 1); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; return t;
  })();
  const steel = ribbon(padY - 0.05, -0.035), gap = ribbon(-0.035, 0.012), led = ribbon(-0.16, -0.135);
  { const uv = new Float32Array((NE + 1) * 4); for (let k = 0; k <= NE; k++) uv.set([k * 0.6, 0, k * 0.6, 0.08], k * 4); steel.g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
  const steelMesh = new THREE.Mesh(steel.g, new THREE.MeshStandardMaterial({ color: 0xc4cbd0, map: brush, metalness: 0.45, roughness: 0.42, side: THREE.DoubleSide }));
  const gapMesh = new THREE.Mesh(gap.g, new THREE.MeshBasicMaterial({ color: 0x050607, side: THREE.DoubleSide }));
  const ledMesh = new THREE.Mesh(led.g, new THREE.MeshBasicMaterial({ color: 0x6aa6c4, toneMapped: false, side: THREE.DoubleSide }));
  steelMesh.castShadow = true; group.add(steelMesh, gapMesh, ledMesh);
  function edgeRibbons(hAt) {
    for (const rb of [steel, gap, led]) {
      const P = rb.g.attributes.position.array;
      for (let k = 0; k <= NE; k++) {
        const [x, z] = edgeAt(k % NE), top = TOP + hAt(x * 1.002, z * 1.002), o = rb === led ? 1.0045 : 1.004;   // a hair outside the turf
        const y0 = rb === steel ? rb.lo : top + rb.lo, y1 = top + rb.hi;
        P.set([x * o, y0, z * o, x * o, y1, z * o], k * 6);
      }
      rb.g.attributes.position.needsUpdate = true; rb.g.computeVertexNormals(); rb.g.computeBoundingSphere();
    }
  }

  /* ---------- the service trench along the south side, the actuator heads on show ---------- */
  const southEdge = x => { // the deck's outer edge on the south side at local x (bisection on the angle)
    let a = 0.05, b = Math.PI - 0.05; const f = th => (DG.edgeRadius(th) + DG.COLLAR) * Math.cos(th) - x;
    for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (f(m) > 0) a = m; else b = m; }
    const th = (a + b) / 2; return (DG.edgeRadius(th) + DG.COLLAR) * Math.sin(th);
  };
  const ACT = []; for (let x = -15; x <= 17; x += 1.6) ACT.push([x, southEdge(x)]);
  { // the trench: a dark grated strip following the edge
    const P = [], I = [];
    ACT.forEach(([x, z], i) => { P.push(x, padY + 0.015, z + 0.15, x, padY + 0.015, z + 1.55); if (i) { const a = (i - 1) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const c = cv.getContext('2d');
    c.fillStyle = '#0d1114'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#2a3238'; for (let i = 0; i < 64; i += 8) c.fillRect(i, 0, 3, 64);
    const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.encoding = THREE.sRGBEncoding;
    const uv = []; ACT.forEach((_, i) => uv.push(i * 4, 0, i * 4, 4)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.5 })); m.receiveShadow = true; group.add(m);
  }
  const rodGeo = new THREE.CylinderGeometry(0.07, 0.07, 1, 10); rodGeo.translate(0, 0.5, 0);
  const headGeo = new THREE.BoxGeometry(0.42, 0.14, 0.42);
  const rods = new THREE.InstancedMesh(rodGeo, new THREE.MeshStandardMaterial({ color: 0x7d868e, metalness: 0.6, roughness: 0.35 }), ACT.length);
  const heads = new THREE.InstancedMesh(headGeo, new THREE.MeshStandardMaterial({ color: 0x1b2127, metalness: 0.6, roughness: 0.4, emissive: new THREE.Color(0x0c2a3a) }), ACT.length);
  const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.02, 0.05), new THREE.MeshBasicMaterial({ color: 0x5fd0ff, toneMapped: false }), ACT.length);
  rods.castShadow = heads.castShadow = true; group.add(rods, heads, lamps);
  const mq = new THREE.Matrix4(), q0 = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
  function actuators(hAt) {
    ACT.forEach(([x, z], i) => {
      const h = Math.min(0.5, 0.12 + (hAt(x, z - 1.2) + 0.5) * 0.4), zz = z + 0.85;   // the heads ride with the green's edge, under its lip
      rods.setMatrixAt(i, mq.compose(v.set(x, padY, zz), q0, new THREE.Vector3(1, h, 1)));
      heads.setMatrixAt(i, mq.compose(v.set(x, padY + h + 0.07, zz), q0, one));
      lamps.setMatrixAt(i, mq.compose(v.set(x, padY + h + 0.07, zz - 0.215), q0, one));
    });
    rods.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = lamps.instanceMatrix.needsUpdate = true;
  }

  /* ---------- the cups: white liners, dark holes, and a short practice-green pin in every one ---------- */
  // Rhys (2 December): little pins in all nine holes so it reads as a practice green. Knee-high sticks with a
  // small pennant (two instanced draws); the hole in play gets a yellow pennant, the others white.
  const NC = DG.CUPS.length;
  const holes = new THREE.InstancedMesh(new THREE.CircleGeometry(DG.CUP_R ?? 0.054, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x050805 }), NC);
  const liners = new THREE.InstancedMesh(new THREE.RingGeometry(0.054, 0.062, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe8ece6, toneMapped: false }), NC);
  holes.renderOrder = liners.renderOrder = 1; group.add(holes, liners);
  const STICK = 0.6;
  const sticks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0055, 0.0055, STICK, 6).translate(0, STICK / 2, 0),
    new THREE.MeshStandardMaterial({ color: 0xf2f0e8, roughness: 0.45 }), NC);
  // a pennant: a small triangle off the top of the stick with a ripple through it, so it has some body from any side
  const pg = new THREE.BufferGeometry(), T = STICK - 0.004, L = 0.2, Hh = 0.12;
  const P = (u, f) => [u * L, T - Hh / 2 + f * (Hh / 2) * (1 - u), 0.022 * Math.sin(u * Math.PI * 1.6)];
  const pv = [];
  for (let k = 0; k < 4; k++) { const u0 = k / 4, u1 = (k + 1) / 4; pv.push(...P(u0, 1), ...P(u0, -1), ...P(u1, -1), ...P(u0, 1), ...P(u1, -1), ...P(u1, 1)); }
  pg.setAttribute('position', new THREE.Float32BufferAttribute(pv, 3)); pg.computeVertexNormals();
  const flags = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.85 }), NC);
  const WHITE = new THREE.Color(0xf4f3ee), YELLOW = new THREE.Color(0xf2c81e);
  for (let i = 0; i < NC; i++) flags.setColorAt(i, WHITE);
  group.add(sticks, flags);
  // the pennants turn to stay readable from where you stand (never edge-on): facePins(x, z) from the page each frame
  const qf = new THREE.Quaternion(), yAx = new THREE.Vector3(0, 1, 0), pinY = new Float32Array(NC);
  let active = 0, eye = [0, 30];
  function flagsAt() {
    DG.CUPS.forEach((c, i) => {
      const yaw = Math.atan2(eye[0] - c.x, eye[1] - c.z) + (i % 2 ? 0.55 : -0.55);
      qf.setFromAxisAngle(yAx, yaw);
      flags.setMatrixAt(i, mq.compose(v.set(c.x, pinY[i], c.z), qf, one));
    });
    flags.instanceMatrix.needsUpdate = true;
  }
  function cups(hAt) {
    DG.CUPS.forEach((c, i) => {
      const g = TOP + hAt(c.x, c.z), y = g + 0.003;
      holes.setMatrixAt(i, mq.compose(v.set(c.x, y + 0.001, c.z), q0, one));
      liners.setMatrixAt(i, mq.compose(v.set(c.x, y, c.z), q0, one));
      pinY[i] = g - 0.02;
      sticks.setMatrixAt(i, mq.compose(v.set(c.x, pinY[i], c.z), q0, one));
    });
    holes.instanceMatrix.needsUpdate = liners.instanceMatrix.needsUpdate = sticks.instanceMatrix.needsUpdate = true;
    flagsAt();
  }
  function paintFlags() {
    for (let i = 0; i < NC; i++) flags.setColorAt(i, i === active ? YELLOW : WHITE);
    flags.instanceColor.needsUpdate = true;
  }
  paintFlags();

  /* ---------- the drill marks: paint dots across the lane every 10 ft, and round the circles at 3, 6, 9 ft ---------- */
  const markPts = { lane: [], circles: [] };
  const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 13, 0, 7); g.fill(); return new THREE.CanvasTexture(c); })();
  for (let k = 1; k <= 6; k++) for (let d = -1.3; d <= 1.31; d += 0.26) markPts.lane.push([DG.LANE.x + d, DG.LANE.z0 + k * 10 * DG.FT]);
  for (let d = -1.3; d <= 1.31; d += 0.13) markPts.lane.push([DG.LANE.x + d, DG.LANE.z0 - DG.LANE.past]);
  for (const c of DG.CIRCLES) for (const r of DG.RINGS) for (let a = 0; a < 360; a += 45) markPts.circles.push([c.x + r * Math.sin(a * Math.PI / 180), c.z - r * Math.cos(a * Math.PI / 180)]);
  const markObj = {};
  for (const k of ['lane', 'circles']) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(markPts[k].length * 3), 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xf6f4ec, size: k === 'lane' ? 0.07 : 0.09, sizeAttenuation: true, toneMapped: false, map: dotTex, transparent: true, depthWrite: false }));
    p.visible = false; p.frustumCulled = false; group.add(p); markObj[k] = p;
  }
  function marks(hAt) {
    for (const k of ['lane', 'circles']) {
      const a = markObj[k].geometry.attributes.position;
      markPts[k].forEach(([x, z], i) => a.setXYZ(i, x, TOP + hAt(x, z) + 0.01, z)); a.needsUpdate = true;
    }
  }

  /* ---------- the light: the floods from the green's two masts (campus metres in, the green's frame here) ---------- */
  // art pass 3 (Rhys: "I like the range flood light"); the low lamp posts are gone
  for (const { pos: [x, y, z], aim: [tx, tz], k } of floods) {
    const sp = new THREE.SpotLight(0xfff1de, k, 120, 0.6, 0.55, 1.0);
    sp.position.set(x - SX, y, z - SZ); sp.target.position.set(tx - SX, TOP, tz - SZ); group.add(sp, sp.target);
  }

  /* ---------- the terrace on the Swing Lab side: two benches facing the green, practice gear by the lane's end ---------- */
  // (the terrace's paving is painted by the campus ground shader; local x -33.5 to -27.5, z -2 to 10)
  {
    // in its own group under the campus root (not the deck's kept group), so the campus merges it into a few draws
    const gear = new THREE.Group(); gear.position.set(SX, 0, SZ); root.add(gear);
    const wood = new THREE.MeshStandardMaterial({ color: 0x7a5636, roughness: 0.7 }), iron = new THREE.MeshStandardMaterial({ color: 0x23272b, metalness: 0.6, roughness: 0.45 });
    const box = (w, h, d, mat, x, y, z, ry = 0, rx = 0, rz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, padY + y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; gear.add(m); return m; };
    for (const bz of [1.6, 6.2]) {                                    // a bench: slatted seat and back on two iron frames
      const bx = -32.4;
      for (let k = 0; k < 4; k++) box(0.09, 0.035, 1.9, wood, bx - 0.15 + k * 0.105, 0.45, bz);
      for (let k = 0; k < 3; k++) box(0.03, 0.08, 1.9, wood, bx - 0.29, 0.62 + k * 0.11, bz, 0, 0, -0.18);
      for (const dz of [-0.8, 0.8]) { box(0.05, 0.45, 0.05, iron, bx + 0.13, 0.22, bz + dz); box(0.05, 0.86, 0.05, iron, bx - 0.24, 0.43, bz + dz, 0, 0, -0.12); box(0.44, 0.04, 0.05, iron, bx - 0.02, 0.42, bz + dz); }
    }
    // a putter rack: a low frame with four putters standing in it, alignment sticks leaning on its end
    const rx = -28.7, rz = 8.6;
    box(0.06, 0.8, 0.06, iron, rx, 0.4, rz - 0.5); box(0.06, 0.8, 0.06, iron, rx, 0.4, rz + 0.5); box(0.06, 0.05, 1.06, iron, rx, 0.78, rz); box(0.3, 0.04, 1.06, iron, rx + 0.05, 0.06, rz);
    const shaft = new THREE.MeshStandardMaterial({ color: 0xc9d0d6, metalness: 0.9, roughness: 0.25 }), grip = new THREE.MeshStandardMaterial({ color: 0x15181b, roughness: 0.8 }), headM = new THREE.MeshStandardMaterial({ color: 0x8c949b, metalness: 0.8, roughness: 0.3 });
    for (let k = 0; k < 4; k++) {
      const pz = rz - 0.36 + k * 0.24, lean = 0.12;
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.86, 6), shaft); sh.position.set(rx + 0.03, padY + 0.48, pz); sh.rotation.z = lean; gear.add(sh);
      const gr = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.26, 8), grip); gr.position.set(rx - 0.04, padY + 0.95, pz); gr.rotation.z = lean; gear.add(gr);
      box(0.1, 0.03, k % 2 ? 0.1 : 0.06, headM, rx + 0.08, 0.1, pz);
    }
    const stick = new THREE.MeshStandardMaterial({ color: 0xf0d23a, roughness: 0.5 }), stick2 = new THREE.MeshStandardMaterial({ color: 0xe8483b, roughness: 0.5 });
    for (const [k, mat] of [[0, stick], [1, stick2]]) { const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 1.22, 6), mat); s2.position.set(rx + 0.35 + k * 0.06, padY + 0.58, rz + 0.62); s2.rotation.set(0.05, 0, 0.32 + k * 0.05); gear.add(s2); }
    // two more lying on the paving, crossed, and a bucket of balls
    for (const [a, mat] of [[0.3, stick], [-0.4, stick2]]) { const s3 = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 1.22, 6), mat); s3.position.set(-30.3, padY + 0.008, 4.2); s3.rotation.set(Math.PI / 2, 0, a); gear.add(s3); }
    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.3, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0x1f5f9c, roughness: 0.6, side: THREE.DoubleSide }));
    bucket.position.set(-28.4, padY + 0.15, 7.3); bucket.castShadow = true; gear.add(bucket);
    const ballGeo = new THREE.SphereGeometry(0.0214, 10, 7), ballM = new THREE.MeshStandardMaterial({ color: 0xf6f6f2, roughness: 0.35 });
    let sd = 5; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const balls = new THREE.InstancedMesh(ballGeo, ballM, 30), q = new THREE.Matrix4();
    for (let i = 0; i < 30; i++) {
      const a = R() * 6.28, r = Math.sqrt(R()) * (i < 24 ? 0.13 : 0.5), up = i < 24 ? 0.27 + R() * 0.05 : 0.021;
      q.makeTranslation(-28.4 + Math.cos(a) * r + (i < 24 ? 0 : 0.35), padY + up, 7.3 + Math.sin(a) * r);
      balls.setMatrixAt(i, q);
    }
    gear.add(balls);
  }
  const panelCv = document.createElement('canvas'); panelCv.width = 512; panelCv.height = 160;
  const panelTex = new THREE.CanvasTexture(panelCv); panelTex.encoding = THREE.sRGBEncoding;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.75), new THREE.MeshBasicMaterial({ map: panelTex, toneMapped: false }));
  panel.position.set(-19, TOP + 1.35, -16.8); panel.rotation.y = 0.35; group.add(panel);
  const panelPost = new THREE.Mesh(new THREE.BoxGeometry(0.12, TOP + 1.0, 0.12), new THREE.MeshStandardMaterial({ color: 0x2f353b, metalness: 0.6 }));
  panelPost.position.set(-19, (TOP + 1.0) / 2, -16.9); group.add(panelPost);
  function drawPanel(S) {
    const g = panelCv.getContext('2d');
    g.fillStyle = '#0a1217'; g.fillRect(0, 0, 512, 160); g.strokeStyle = '#2f7fa8'; g.lineWidth = 4; g.strokeRect(4, 4, 504, 152);
    g.fillStyle = '#7fd3ff'; g.font = '600 26px "Saira Semi Condensed", sans-serif'; g.fillText('DRILLS GREEN', 22, 42);
    g.fillStyle = '#f2f6f8'; g.font = '700 54px "Saira Semi Condensed", sans-serif';
    g.fillText(`${S.id === 'shuffle' ? `SHUFFLE ${S.seed}` : S.name.toUpperCase()}`, 22, 104);
    g.fillStyle = '#9fb3bd'; g.font = '500 26px "Saira Semi Condensed", sans-serif';
    g.fillText(`${DG.SEVERITY[S.severity].name.toUpperCase()}${S.drills.includes('lane') ? ' · PACE LANE' : S.drills.includes('circles') ? ' · CIRCLES' : ''}`, 22, 140);
    panelTex.needsUpdate = true;
  }

  /* ---------- reshaping ---------- */
  const fill = (arr, S) => { for (let i = 0; i < N; i++) arr[i] = DG.heightAt(LX[i], LZ[i], S); };
  function applyMesh(k) {
    for (let i = 0; i < N; i++) pos.setY(i, TOP + hA[i] + (hB[i] - hA[i]) * k);
    pos.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
  }
  function all(hAt, k) { applyMesh(k); edgeRibbons(hAt); actuators(hAt); cups(hAt); marks(hAt); }
  function setShape(S, { instant = false } = {}) {
    if (busy) { fill(hA, cur); prev = null; busy = false; }       // a reshape mid-move finishes at once first
    prev = cur; cur = S; drawPanel(S);
    fill(hA, prev); fill(hB, cur);
    if (instant) { busy = false; prev = null; all(height, 1); return; }
    t0 = tNow; busy = true;
  }
  let frameN = 0;
  function tick(clock) {
    if (clock != null) tNow = clock;
    if (!busy) return;
    const k = blendK();
    if (k >= 1) { busy = false; prev = null; all(height, 1); return; }
    if (frameN++ % 2 === 0) all(height, k);
  }
  fill(hA, cur); fill(hB, cur); drawPanel(cur); all(height, 1);

  return {
    height, setShape, tick, SITE: DG.SITE, TOP,
    get busy() { return busy; }, get shape() { return cur; },
    setActive(i) { active = i; paintFlags(); },
    facePins(x, z) { if (Math.abs(x - eye[0]) + Math.abs(z - eye[1]) < 0.05) return; eye = [x, z]; flagsAt(); },
    marks({ lane = false, circles = false } = {}) { markObj.lane.visible = lane; markObj.circles.visible = circles; },
    // test hook: finish a reshape now (headless checks step time themselves)
    finish() { if (busy) { busy = false; prev = null; all(height, 1); } },
  };
}
