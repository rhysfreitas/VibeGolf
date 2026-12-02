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

export function createDrillsDeck({ root, M, BASIC, padY = 0, coarse = false, glsl = '', glow = () => {} }) {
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
  }
  geo.setAttribute('aEdge', new THREE.BufferAttribute(edge, 1));
  const hA = new Float32Array(N), hB = new Float32Array(N);
  const turf = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, envMapIntensity: 0.25 });
  turf.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aEdge; varying float vEdge; varying vec2 vLoc; varying vec3 vN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEdge = aEdge; vLoc = position.xz; vN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying float vEdge; varying vec2 vLoc; varying vec3 vN;
      ${glsl}`)
      .replace('#include <map_fragment>', `
      vec2 p = vLoc;
      float fine = fb(p * 6.0), mot = vn(p * 0.7);
      // the putting surface mown in 1.5 m stripes with a faint cross-cut; the collar a longer, darker cut
      float st = smoothstep(-0.6, 0.6, sin(p.x * 2.094)), cc = smoothstep(-0.5, 0.5, sin(p.y * 2.094 + 0.8));
      vec3 g = mix(lin(vec3(0.27, 0.48, 0.21)), lin(vec3(0.31, 0.54, 0.24)), st * 0.45 + cc * 0.12) * (0.93 + 0.1 * fine + 0.05 * mot);
      vec3 fr = lin(vec3(0.20, 0.36, 0.15)) * (0.88 + 0.18 * fine);
      vec3 col = mix(fr, g, smoothstep(-0.12, 0.12, vEdge));
      col *= 1.0 - 0.18 * (1.0 - smoothstep(0.0, 0.1, abs(vEdge + 0.05)));      // a crisp line where the green meets the collar
      // the low lamps rake across from the west and east: a slope facing them catches more light, one facing away less,
      // so a few per cent of fall reads on the turf without the grid
      vec3 n = normalize(vN); float rake = n.x * 0.8 + n.z * 0.25;
      col *= clamp(1.0 + 8.0 * rake - 2.0 * (1.0 - n.y), 0.5, 1.6);
      diffuseColor.rgb = col;`);
  };
  const turfMesh = new THREE.Mesh(geo, turf); turfMesh.receiveShadow = true; group.add(turfMesh);

  /* ---------- the steel edge, its LED line, and the pad round it ---------- */
  const NE = 240, edgeAt = k => { const th = k / NE * Math.PI * 2, r = DG.edgeRadius(th) + DG.COLLAR; return [r * Math.cos(th), r * Math.sin(th)]; };
  const ribbon = (lo, hi) => { const g = new THREE.BufferGeometry(), P = new Float32Array((NE + 1) * 6), I = []; for (let k = 0; k < NE; k++) { const a = k * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I); return { g, lo, hi }; };
  const steel = ribbon(padY - 0.05, 0), led = ribbon(-0.1, -0.07);
  const steelMesh = new THREE.Mesh(steel.g, new THREE.MeshStandardMaterial({ color: 0x2a3036, metalness: 0.75, roughness: 0.35, side: THREE.DoubleSide }));
  const ledMesh = new THREE.Mesh(led.g, new THREE.MeshBasicMaterial({ color: 0xbfe6ff, toneMapped: false, side: THREE.DoubleSide }));
  steelMesh.castShadow = true; group.add(steelMesh, ledMesh);
  function edgeRibbons(hAt) {
    for (const rb of [steel, led]) {
      const P = rb.g.attributes.position.array;
      for (let k = 0; k <= NE; k++) {
        const [x, z] = edgeAt(k % NE), top = TOP + hAt(x * 1.002, z * 1.002), o = 1.004;   // a hair outside the turf
        const y0 = rb === steel ? rb.lo : top + rb.lo, y1 = rb === steel ? top + 0.01 : top + rb.hi;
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

  /* ---------- the lamps: low posts either side raking light across the turf, and the shape's panel ---------- */
  for (const [lx, lz, tx, tz, col, k] of [[-27.5, 5, 6, -4, 0xffe6c4, 1.5], [27, -9, -6, 4, 0xe6f0ff, 0.6]]) {
    const sp = new THREE.SpotLight(col, k, 75, 0.75, 0.9, 1.0);
    sp.position.set(lx, TOP + 2.3, lz); sp.target.position.set(tx, TOP, tz); group.add(sp, sp.target);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, TOP + 2.4, 8), new THREE.MeshStandardMaterial({ color: 0x2f353b, metalness: 0.6, roughness: 0.4 }));
    post.position.set(lx, (TOP + 2.4) / 2, lz); group.add(post);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.3), new THREE.MeshStandardMaterial({ color: 0x1d2227, metalness: 0.5 }));
    hood.position.set(lx, TOP + 2.45, lz); hood.rotation.y = Math.atan2(tx - lx, tz - lz); group.add(hood);
    glow(SX + lx, TOP + 2.3, SZ + lz, 1.4, col, 0.8);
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
