// Tumble Tower's first scene: the Cliffside mine (global THREE). Ported from the grey-box Rhys approved
// (tools/minigames/knock-down/scene.html, books 1 to 6; keep it at least as good as its renders in that folder's out/).
// You hit from the mouth of your own adit; across a gorge with a river stands a crag with four timber-cribbed pads.
// One build stands at a time, on one pad; the other pads show timber piled ready.
//
//   const world = createMine(container)
//   world.build(S, padIndex)   → { group, pose(sim), rise(k), remove(), centre, top }   S: tumble-logic's sized() build
//   world.closeView(pad, S)    → { pos, look }   where the camera glides to for the fall
//   world.boom(p) / world.splinters(p, m) / world.puff(p)   effects at world points
import * as MINE from '../tumble/mine.js';
import * as ICE from '../tumble/ice.js';
import * as YARD from '../tumble/yard.js';
import { dressScene } from './tumble-lands.js';

const WOOD = 0x9a6b3f, DWOOD = 0x5b3d24, IRON = 0x33363d, LAMP = 0xffd76a;
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

export function createMine(container, sceneId = 'mine') {
  const MD = sceneId === 'ice' ? ICE : sceneId === 'yard' ? YARD : MINE;
  const coarse = matchMedia('(pointer: coarse)').matches || !!window.__lowq;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 2 : 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);
  const S = new THREE.Scene(); S.fog = new THREE.Fog(0xcfdde6, 320, 2600);
  const camera = new THREE.PerspectiveCamera(46, 1, 0.3, 9000);
  let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  const mats = new Map(), memo = (k, f) => { let m = mats.get(k); if (!m) { m = f(); mats.set(k, m); } return m; };
  const L = (c, o = {}) => (Object.keys(o).length ? new THREE.MeshLambertMaterial({ color: c, ...o }) : memo('L' + c, () => new THREE.MeshLambertMaterial({ color: c })));
  const B = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...o });
  function add(g, m, x, y, z, cast = true, par = S) { const o = new THREE.Mesh(g, typeof m === 'number' ? L(m) : m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; par.add(o); return o; }
  const BOX = new THREE.BoxGeometry(1, 1, 1), SG = new THREE.SphereGeometry(1, 20, 14);
  const box = (w, h, d, c, x, y, z, cast = true, par = S) => { const o = add(BOX, c, x, y, z, cast, par); o.scale.set(w, h, d); return o; };
  const sph = (r, c, x, y, z, sx = 1, sy = 1, sz = 1, cast = true, par = S) => { const o = add(SG, c, x, y, z, cast, par); o.scale.set(r * sx, r * sy, r * sz); return o; };
  const cyl = (r0, r1, h, c, x, y, z, seg = 16, cast = true, par = S) => add(new THREE.CylinderGeometry(r0, r1, h, seg), c, x, y, z, cast, par);
  function tex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }

  /* ---------- sky, far peaks, clouds ---------- */
  if (sceneId === 'mine') {
    const t = tex(16, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3a78c4'); g.addColorStop(0.5, '#86b4de'); g.addColorStop(0.85, '#cfe0ea'); g.addColorStop(1, '#e9eef0'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    add(new THREE.SphereGeometry(4600, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, toneMapped: false }), 0, -80, -300, false).receiveShadow = false;
    const mm = L(0x7d8894), sn = L(0xf3f6f8);
    for (let k = 0; k < 19; k++) { const x = -2600 + k * 290 + rnd() * 140, z = -1500 - rnd() * 900, h = 520 + rnd() * 520, r = 420 + rnd() * 300; const o = add(new THREE.ConeGeometry(r, h, 7), mm, x, h / 2 - 60, z, false); o.rotation.y = rnd() * 3; const c2 = add(new THREE.ConeGeometry(r * 0.36, h * 0.36, 7), sn, x, h * 0.82 - 60 + 0.5, z, false); c2.rotation.y = o.rotation.y; }
    const cm = new THREE.MeshLambertMaterial({ color: 0xffffff, fog: false, emissive: 0x8899aa, emissiveIntensity: 0.55 });
    for (let k = 0; k < 12; k++) { const a = -2.2 + k * 0.4 + rnd() * 0.2, r = 2000 + rnd() * 900, cx = Math.sin(a) * r, cz = -300 - Math.cos(a) * r, cy = 620 + rnd() * 380, s = 80 + rnd() * 80; for (let j = 0; j < 6; j++) { const o = sph(s * (0.5 + rnd() * 0.6), cm, cx + (j - 2.5) * s * 0.7 + rnd() * 30, cy + rnd() * s * 0.25, cz + rnd() * 60, 1.3, 0.5, 0.9, false); o.receiveShadow = false; } }
  }

  /* ---------- the land: your ledge, the gorge and its river, the mountainside ---------- */
  const falls = [];
  if (sceneId === 'mine') {
  const n2c = (x, z) => Math.sin(x * 0.05) * Math.cos(z * 0.04);
  function landColor(x, z, y, ny) {
    const n = hash(Math.floor(x / 5), Math.floor(z / 5)), d = -z; let c = [0.36 + 0.05 * n, 0.50 + 0.06 * n, 0.26 + 0.03 * n];
    if (ny < 0.93) { const t = Math.min(1, (0.93 - ny) / 0.13), band = 0.04 * Math.sin(y * 0.55 + n2c(x, z) * 2), rk = [0.56 + 0.05 * n + band, 0.50 + 0.05 * n + band, 0.45 + 0.04 * n + band]; c = c.map((q, i) => q + (rk[i] - q) * t); }
    if (d < 70 && d > 20 && y < MD.GORGE + 2.5) c = [0.50 + 0.05 * n, 0.50 + 0.05 * n, 0.44];
    if (d < 8) c = [0.50 + 0.04 * n, 0.46 + 0.04 * n, 0.40];
    return c;
  }
  function land(w, d, nx, nz, cx, cz, lift = 0) {
    const g = new THREE.PlaneGeometry(w, d, nx, nz); g.rotateX(-Math.PI / 2); const p = g.attributes.position, col = new Float32Array(p.count * 3), G = MD.ground;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + cx, z = p.getZ(i) + cz, y = G(x, z), e = 1.5, ny = 1 / Math.hypot(1, (G(x + e, z) - G(x - e, z)) / (2 * e), (G(x, z + e) - G(x, z - e)) / (2 * e));
      p.setXYZ(i, x, y + lift, z); col.set(landColor(x, z, y, ny).map(v => Math.pow(v, 2.2)), i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return add(g, new THREE.MeshLambertMaterial({ vertexColors: true }), 0, 0, 0, false);
  }
  land(640, 420, coarse ? 256 : 320, coarse ? 168 : 210, 0, -130);
  land(3600, 2400, 144, 96, 0, -900, -2.5);
  {
    const g = new THREE.BufferGeometry(), v = [], idx = []; let i = 0;
    for (let x = -900; x <= 900; x += 10, i++) { const d = MD.riverD(x); v.push(x, MD.GORGE - 1.0, -(d - 7), x, MD.GORGE - 1.0, -(d + 7)); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals(); add(g, new THREE.MeshPhongMaterial({ color: 0x4d93b8, shininess: 120, specular: 0xbfd8ee }), 0, 0, 0, false);
  }
  // a thread of waterfall down the far wall, and pines on the gentler ground (one instanced draw each)
  // (falls: declared above, drawn only in the mine)
  {
    const wf = B(0xeef6fa, { transparent: true, opacity: 0.85 });
    for (let k = 0; k < 40; k++) { const d = 198 - k * 0.55, x = 58 + Math.sin(k * 0.5) * 0.8, y = MD.hill(x, d); falls.push(box(3.4, 2.2, 0.5, wf, x, y + 0.6, -d + 0.6, false)); }
    const spots = [];
    for (let k = 0; k < 1600 && spots.length < 170; k++) {
      const x = -250 + rnd() * 500, d = 86 + rnd() * 210, y = MD.ground(x, -d), e = 2, sl = Math.hypot(MD.ground(x + e, -d) - MD.ground(x - e, -d), MD.ground(x, -d + e) - MD.ground(x, -d - e)) / (2 * e);
      if (sl > 0.6 || MD.PADS.some(p => Math.abs(x - p.x) < p.hw + 7 && Math.abs(d - p.d) < p.hd + 9) || y > 110) continue; spots.push([x, y, -d, 9 + rnd() * 9]);
    }
    const crown = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 7), L(0x2f5b3a), spots.length), trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.4, 1, 6), L(DWOOD), spots.length), m = new THREE.Matrix4();
    spots.forEach(([x, y, z, h], i) => { crown.setMatrixAt(i, m.compose(new THREE.Vector3(x, y + h * 0.6, z), new THREE.Quaternion(), new THREE.Vector3(h * 0.22, h, h * 0.22))); trunk.setMatrixAt(i, m.compose(new THREE.Vector3(x, y + h * 0.1, z), new THREE.Quaternion(), new THREE.Vector3(1, h * 0.25, 1))); });
    crown.castShadow = trunk.castShadow = true; S.add(crown, trunk);
  }

  }
  // the other scenes draw their own sky, land, pads and ledge (tumble-lands.js)
  const X = sceneId === 'mine' ? null : dressScene(sceneId, { S, add, box, sph, cyl, tex, L, B, rnd, hash, MD, BOX, SG, coarse });

  /* ---------- the game's materials ---------- */
  const timberT = tex(256, 256, (c, w, h) => { c.fillStyle = '#a8774a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { c.fillStyle = ['#9c6c40', '#b07f51', '#94663c', '#a97849'][i % 4]; c.fillRect(i * 32 + 1, 0, 30, h); c.fillStyle = '#4a2f1a'; c.fillRect(i * 32, 0, 2, h); } c.globalAlpha = 0.18; for (let i = 0; i < 260; i++) { c.fillStyle = i % 2 ? '#000' : '#fff'; c.fillRect(hash(i, 1) * w, hash(i, 2) * h, 1.5, 14); } c.globalAlpha = 1; });
  const deckT = tex(256, 256, (c, w, h) => { c.fillStyle = '#a8774a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { c.fillStyle = ['#9c6c40', '#b07f51', '#94663c', '#a97849'][i % 4]; c.fillRect(0, i * 32 + 1, w, 30); c.fillStyle = '#4a2f1a'; c.fillRect(0, i * 32, w, 2); } });
  const rockT = tex(256, 256, (c, w, h) => { c.fillStyle = '#8e9096'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const v = hash(i, 5); c.fillStyle = `rgba(${v > 0.5 ? 255 : 0},${v > 0.5 ? 255 : 0},${v > 0.5 ? 255 : 0},0.07)`; c.beginPath(); c.arc(hash(i, 1) * w, hash(i, 2) * h, 2 + hash(i, 3) * 9, 0, 7); c.fill(); } c.strokeStyle = 'rgba(40,40,46,0.55)'; c.lineWidth = 2; for (let i = 0; i < 7; i++) { c.beginPath(); let x = hash(i, 8) * w, y = hash(i, 9) * h; c.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (hash(i, j + 20) - 0.5) * 60; y += (hash(i, j + 40) - 0.3) * 50; c.lineTo(x, y); } c.stroke(); } });
  const crateT = tex(128, 128, (c, w, h) => { c.fillStyle = '#dcb765'; c.fillRect(0, 0, w, h); c.strokeStyle = '#7a5a22'; c.lineWidth = 9; c.strokeRect(5, 5, w - 10, h - 10); c.lineWidth = 7; c.beginPath(); c.moveTo(8, 8); c.lineTo(w - 8, h - 8); c.moveTo(w - 8, 8); c.lineTo(8, h - 8); c.stroke(); });
  const matFor = p => (X && X.matFor(p)) || matFor0(p);
  const matFor0 = p => {
    if (p.m === 'timber') { const flat = p.size[1] < p.size[0] * 0.45 && p.size[1] < 3.2, t = (flat ? deckT : timberT).clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, Math.round(p.size[0] / 4.5)), Math.max(1, Math.round((flat ? p.size[2] : p.size[1]) / 4.5))); return L(p.str === 'rotten' ? 0xb9c79a : p.str === 'tough' ? 0x6f6258 : 0xffffff, { map: t }); }
    if (p.m === 'stone') { const t = rockT.clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, Math.round(p.size[0] / 5)), Math.max(1, Math.round(p.size[1] / 5))); return L(0xffffff, { map: t }); }
    if (p.m === 'crate') return memo('crate', () => L(0xffffff, { map: crateT }));
    return L(IRON);
  };

  /* ---------- a goblin miner ---------- */
  const CY = new THREE.CylinderGeometry(1, 1, 1, 14), CN = new THREE.ConeGeometry(1, 1, 12);
  function goblinParts() {
    const g = new THREE.Group(), lamp = memo('lamp', () => B(LAMP));
    const A = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, typeof m === 'number' ? L(m) : m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; g.add(o); return o; };
    A(CY, 0x8a5a34, 0, -0.6, 0, 0.6, 1.0, 0.55); A(SG, 0x8fc24a, 0, 0.3, 0, 0.6, 0.56, 0.56);
    A(CN, 0x8fc24a, -0.95, 0.42, 0, 0.2, 0.9, 0.12).rotation.z = 1.25; A(CN, 0x8fc24a, 0.95, 0.42, 0, 0.2, 0.9, 0.12).rotation.z = -1.25; A(CN, 0x76a83a, 0, 0.25, -0.75, 0.13, 0.6, 0.13).rotation.x = -1.57;
    A(SG, 0xfff2a8, -0.24, 0.42, -0.48, 0.13, 0.15, 0.08); A(SG, 0xfff2a8, 0.24, 0.42, -0.48, 0.13, 0.15, 0.08); A(SG, 0x111111, -0.24, 0.42, -0.55, 0.05, 0.07, 0.04); A(SG, 0x111111, 0.24, 0.42, -0.55, 0.05, 0.07, 0.04);
    A(SG, 0x7a4a2a, 0, 0.6, 0, 0.6, 0.36, 0.6); A(SG, lamp, 0, 0.74, -0.5, 0.14, 0.14, 0.1);
    A(BOX, 0x33261d, -0.32, -1.2, -0.1, 0.36, 0.2, 0.6); A(BOX, 0x33261d, 0.32, -1.2, -0.1, 0.36, 0.2, 0.6);
    A(CY, DWOOD, 0.95, -0.2, -0.1, 0.07, 2.0, 0.07).rotation.z = -0.25; A(BOX, IRON, 1.2, 0.72, -0.1, 1.1, 0.14, 0.14).rotation.z = -0.25;
    return g;
  }
  // a group's meshes as one geometry, each part coloured by its material (one draw a goblin)
  function bake(g) {
    g.updateMatrixWorld(true); const pos = [], nor = [], col = [], v = new THREE.Vector3(), N3 = new THREE.Matrix3();
    g.traverse(m => { if (!m.isMesh) return; const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, gp = geo.attributes.position, gn = geo.attributes.normal, c = m.material.color; N3.getNormalMatrix(m.matrixWorld);
      for (let i = 0; i < gp.count; i++) { v.fromBufferAttribute(gp, i).applyMatrix4(m.matrixWorld); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(gn, i).applyMatrix3(N3).normalize(); nor.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); } });
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return out;
  }
  let gobGeo = null; const gobMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  function goblin(sc = 1) { if (!gobGeo) gobGeo = bake(X ? X.creature() : goblinParts()); const o = new THREE.Mesh(gobGeo, gobMat); o.castShadow = true; o.scale.setScalar(sc); return o; }

  /* ---------- a build on a pad: one mesh (or group) a piece, posed from the tumble ---------- */
  function pieceMesh(p, k) {
    let o; const sz = p.size;
    if (p.m === 'goblin') return goblin(k * 1.08);
    if (X) { const q = X.pieceMesh(p, k); if (q) return q; }
    if (p.m === 'keg') {
      o = new THREE.Group(); const [sx, sy] = sz, A2 = (g, m, y) => { const q = new THREE.Mesh(g, m); q.position.y = y; q.castShadow = true; o.add(q); return q; };
      A2(new THREE.CylinderGeometry(sx * 0.42, sx * 0.42, sy, 14), L(0xb5332a), 0); A2(new THREE.CylinderGeometry(sx * 0.5, sx * 0.5, sy * 0.5, 14), L(0xc43c30), 0);
      for (const y of [-0.36, 0.36]) A2(new THREE.CylinderGeometry(sx * 0.47, sx * 0.47, sy * 0.07, 14), L(0x26262a), sy * y);
      A2(new THREE.CylinderGeometry(sx * 0.515, sx * 0.515, sy * 0.16, 14), B(0xffd23c), 0); A2(new THREE.CylinderGeometry(sx * 0.05, sx * 0.05, sy * 0.22, 6), L(0x3a2a20), sy * 0.6); A2(SG, B(0xff8a1e), sy * 0.73).scale.setScalar(sx * 0.09);
      return o;
    }
    if (p.m === 'load') {
      o = new THREE.Group(); const [sx, sy] = sz; const b = new THREE.Mesh(new THREE.CylinderGeometry(sx * 0.5, sx * 0.36, sy * 0.8, 12), L(IRON)); b.position.y = -sy * 0.1; b.castShadow = true; o.add(b);
      const ore = new THREE.Mesh(new THREE.DodecahedronGeometry(sx * 0.46, 0), L(0x8a8d93)); ore.position.y = sy * 0.3; ore.scale.y = 0.5; ore.castShadow = true; o.add(ore);
      const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * k, 0.16 * k, p.rope, 6), L(0xd9c39a)); rp.position.y = sy / 2 + p.rope / 2; o.add(rp); o.userData.rope = rp;
      return o;
    }
    if (p.m === 'cart') {
      o = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(sz[0], sz[1] * 0.72, sz[2]), L(IRON)); b.position.y = sz[1] * 0.14; b.castShadow = true; o.add(b);
      const ore = new THREE.Mesh(new THREE.DodecahedronGeometry(sz[0] * 0.42, 0), L(0x7c8088)); ore.position.y = sz[1] * 0.5; ore.scale.y = 0.45; o.add(ore);
      for (const sx of [-1, 1]) for (const sz2 of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(sz[1] * 0.26, sz[1] * 0.26, 0.3 * k, 12), L(0x1c1d20)); w.rotation.x = Math.PI / 2; w.position.set(sx * sz[0] * 0.3, -sz[1] * 0.36, sz2 * sz[2] * 0.5); o.add(w); }
      return o;
    }
    if (p.arm) {
      o = new THREE.Group(); const mk = (s, c, x, y) => { const q = new THREE.Mesh(new THREE.BoxGeometry(...s), L(c)); q.position.set(x, y, 0); q.castShadow = true; o.add(q); return q; };
      if (p.arm === 'swing') {
        const lg = new THREE.Mesh(new THREE.CylinderGeometry(sz[1] / 2, sz[1] / 2, sz[2] * 1.5, 14), L(DWOOD)); lg.rotation.x = Math.PI / 2; lg.castShadow = true; o.add(lg);
        for (const z of [-0.5, 0.5]) { const bd = new THREE.Mesh(new THREE.CylinderGeometry(sz[1] * 0.53, sz[1] * 0.53, 0.4 * k, 14), L(0x26262a)); bd.rotation.x = Math.PI / 2; bd.position.z = sz[2] * z; o.add(bd); }
        const len = Math.hypot(...p.pl); for (const z of [-0.45, 0.45]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * k, 0.16 * k, len, 6), L(0x26262a)); st.position.set(p.pl[0] / 2, p.pl[1] / 2, sz[2] * z); st.rotation.z = Math.atan2(-p.pl[0], p.pl[1]); o.add(st); }
      } else {
        const t = deckT.clone(); t.needsUpdate = true; t.repeat.set(4, 1); const bm = new THREE.Mesh(new THREE.BoxGeometry(...sz), L(0xb89a78, { map: t })); bm.castShadow = true; o.add(bm);
        for (const q of [-0.42, -0.2, 0.2, 0.42]) mk([0.35 * k, sz[1] * 1.12, sz[2] * 1.06], 0x26262a, sz[0] * q, 0);
        const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.45 * k, 0.45 * k, sz[2] * 1.5, 10), L(0x1c1d20)); ax.rotation.x = Math.PI / 2; ax.position.set(p.pl[0], p.pl[1], 0); o.add(ax);
      }
      for (const q of p.parts || []) {
        if (q.m === 'weight') { const b = new THREE.Mesh(new THREE.CylinderGeometry(q.size[0] * 0.5, q.size[0] * 0.4, q.size[1] * 0.8, 12), L(IRON)); b.position.set(q.off[0], q.off[1] - q.size[1] * 0.1, 0); b.castShadow = true; o.add(b);
          const ore = new THREE.Mesh(new THREE.DodecahedronGeometry(q.size[0] * 0.46, 0), L(0x8a8d93)); ore.position.set(q.off[0], q.off[1] + q.size[1] * 0.3, 0); ore.scale.y = 0.5; o.add(ore); }
        else mk(q.size, DWOOD, q.off[0], q.off[1]);
      }
      return o;
    }
    if (p.ball) { o = new THREE.Mesh(new THREE.DodecahedronGeometry(sz[0] / 2, 1), L(0x80838a, { flatShading: true })); o.castShadow = true; o.receiveShadow = true; return o; }
    o = new THREE.Mesh(new THREE.BoxGeometry(...sz), matFor(p)); o.castShadow = true; o.receiveShadow = true;
    if (p.str === 'tough') for (const q of [-0.3, 0.3]) { const bd = new THREE.Mesh(new THREE.BoxGeometry(sz[0] * 1.06, 0.28 * k, sz[2] * 1.06), L(0x26262a)); bd.position.y = sz[1] * q; o.add(bd); }
    if (p.hang !== undefined) { o.userData.rope = new THREE.Group(); for (const sx of [-0.4, 0.4]) { const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * k, 0.14 * k, p.rope, 6), L(0xd9c39a)); rp.position.set(sz[0] * sx, sz[1] / 2 + p.rope / 2, 0); o.userData.rope.add(rp); } o.add(o.userData.rope); }
    return o;
  }
  const armOff = new THREE.Vector3();
  function build(Sb, padIndex) {
    const pad = MD.PADS[padIndex], k = Sb.k || 1, par = new THREE.Group(); par.position.set(pad.x, pad.y, -pad.d); par.scale.set(1, 1, -1); S.add(par);   // pad frame: w back = -z
    for (const g of Sb.ground || []) { const t = rockT.clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, Math.round(g.size[0] / 6)), Math.max(1, Math.round(g.size[1] / 6))); const o = new THREE.Mesh(BOX, L(X ? X.groundCol : 0xb9aa98, { map: t })); o.scale.set(...g.size); o.position.set(g.pos[0], g.pos[1], g.pos[2] || 0); o.rotation.z = g.rot || 0; o.castShadow = true; o.receiveShadow = true; par.add(o); }
    const meshes = Sb.pieces.map(p => { const o = pieceMesh(p, k); o.position.set(...p.pos); if (p.rot) o.rotation.z = p.rot; o.userData.piece = p.i; par.add(o); return o; });
    const ties = Sb.pieces.map(p => { if (!p.tie) return null; const g = new THREE.Group(); const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * k, 0.16 * k, p.tie.h1 - p.tie.h0, 6), L(0xd9c39a)); rp.position.set(p.tie.u, (p.tie.h0 + p.tie.h1) / 2, 0); g.add(rp); const sk = new THREE.Mesh(BOX, L(0x26262a)); sk.scale.set(0.9 * k, 0.7 * k, 0.9 * k); sk.position.set(p.tie.u, p.tie.h0 + 0.35 * k, 0); g.add(sk); par.add(g); return g; });
    let top = 0; for (const p of Sb.pieces) top = Math.max(top, p.pos[1] + p.size[1] / 2);
    function pose(sim) {
      sim.items.forEach((it, i) => {
        const o = meshes[i]; if (!o || it.flee) return;      // a goblin running off is moved by the page
        if (!it.alive) { o.visible = false; if (ties[i]) ties[i].visible = false; return; }
        if (it.arm) { armOff.set(it.arm.com[0], it.arm.com[1], 0).applyQuaternion(it.b.quaternion); o.position.set(it.b.position.x - armOff.x, it.b.position.y - armOff.y, it.b.position.z - armOff.z); }
        else o.position.copy(it.b.position);
        o.quaternion.copy(it.b.quaternion);
        if (o.userData.rope) o.userData.rope.visible = !!it.hung;
        if (ties[i]) ties[i].visible = !!it.hung;
      });
    }
    // the next build going up: it rises out of the pad (k from 0 to 1)
    function rise(u) { const e = 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3); par.position.y = pad.y - (1 - e) * (top + 2); par.visible = u > 0; }
    function remove() { S.remove(par); par.traverse(o => { if (o.isMesh && o.material && o.material.map && o.material.map !== crateT) o.material.map.dispose(); }); }
    const centre = new THREE.Vector3(pad.x, pad.y + top * 0.4, -pad.d);
    idle.forEach((g, j) => { g.visible = j !== padIndex; });
    sun.target.position.set(pad.x, pad.y, -pad.d); sun.position.copy(sun.target.position).add(SUNOFF);
    return { group: par, meshes, pose, rise, remove, centre, top, pad };
  }

  /* ---------- the pads: timber-cribbed benches, lanterns, ladders; timber piled ready on the empty ones ---------- */
  const cribT = tex(256, 256, (c, w, h) => { c.fillStyle = '#7c5a3a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#6d4e31' : '#86623f'; c.fillRect(0, i * 32 + 2, w, 28); c.fillStyle = '#35261a'; c.fillRect(0, i * 32, w, 3); } for (let i = 0; i < 4; i++) { c.fillStyle = '#4d3723'; c.fillRect(i * 64 + 26, 0, 12, h); } });
  const idle = X ? X.idle : [];
  if (!X) for (const p of MD.PADS) {
    const t = cribT.clone(); t.needsUpdate = true; t.repeat.set(5, 3); const m = [L(0xffffff, { map: t }), L(0xffffff, { map: t }), L(0xa58f6f), L(0x5a4a3a), L(0xffffff, { map: t }), L(0xffffff, { map: t })];
    const o = new THREE.Mesh(new THREE.BoxGeometry(p.hw * 2, 18, p.hd * 2), m); o.position.set(p.x, p.y - 8.9, -p.d); o.castShadow = true; o.receiveShadow = true; S.add(o);
    for (const sx of [-1, 1]) { cyl(0.22, 0.28, 4.6, DWOOD, p.x + sx * (p.hw - 0.8), p.y + 2.3, -(p.d - p.hd + 0.8), 8); sph(0.55, B(LAMP), p.x + sx * (p.hw - 0.8), p.y + 4.9, -(p.d - p.hd + 0.8), 1, 1, 1, false); }
    const lx = p.x + (p.x < 0 ? 1 : -1) * (p.hw - 3); for (let j = 0; j < 9; j++) box(1.8, 0.18, 0.18, DWOOD, lx, p.y - 1 - j * 1.6, -(p.d - p.hd - 0.25), false); for (const s of [-1, 1]) box(0.2, 15, 0.2, DWOOD, lx + s * 0.9, p.y - 7.5, -(p.d - p.hd - 0.25), false);
    const g = new THREE.Group(); g.userData.keep = true; S.add(g); idle.push(g);
    box(5, 1.2, 3, WOOD, p.x - 4, p.y + 0.6, -p.d, true, g); box(5, 1.2, 3, WOOD, p.x - 3.4, p.y + 1.8, -p.d - 0.4, true, g).rotation.y = 0.2; box(3, 3, 3, memo('crate', () => L(0xffffff, { map: crateT })), p.x + 5, p.y + 1.5, -p.d + 1, true, g);
    cyl(0.12, 0.12, 7, DWOOD, p.x + 9, p.y + 3.5, -p.d, 6, true, g); add(new THREE.PlaneGeometry(2.6, 1.6), L(0xc9412f, { side: THREE.DoubleSide }), p.x + 10.3, p.y + 6.1, -p.d, false, g);
  }

  /* ---------- your ledge: the mouth of your own adit, a square-set frame round the tee ---------- */
  if (!X) {
    const fl = tex(256, 256, (c, w, h) => { c.fillStyle = '#8a7a66'; c.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${hash(i, 3) > 0.5 ? 255 : 0},${hash(i, 3) > 0.5 ? 250 : 0},${hash(i, 3) > 0.5 ? 240 : 0},0.07)`; c.fillRect(hash(i, 1) * w, hash(i, 2) * h, 5, 3); } }); fl.repeat.set(6, 6);
    box(60, 1, 36, L(0xffffff, { map: fl }), 0, -0.5, 14, false);
    box(1.5, 0.05, 3, 0x3f7d3f, 0, 0.03, 0.4, false);
    const TM = L(DWOOD); for (const sx of [-1, 1]) { box(0.9, 6.4, 0.9, TM, sx * 6.6, 3.2, -1.6); box(0.9, 6.4, 0.9, TM, sx * 6.6, 3.2, 6); const br = box(0.5, 3.2, 0.5, TM, sx * 5.6, 5.2, -1.6); br.rotation.z = sx * 0.8; }
    box(15.6, 0.95, 0.95, TM, 0, 6.6, -1.6); box(15.6, 0.95, 0.95, TM, 0, 6.6, 6); for (const sx of [-1, 1]) box(0.9, 0.9, 8.6, TM, sx * 6.6, 7.2, 2.2);
    for (const sx of [-1, 1]) { box(0.42, 0.56, 0.42, IRON, sx * 6.0, 4.6, -1.6); box(0.3, 0.4, 0.44, B(LAMP), sx * 6.0, 4.6, -1.6, false); }      // lanterns on the posts (the grey-box hung them over the mat, where a turned view meets them)
    const rm = L(0x6f6a64); for (const sx of [-1, 1]) { const o = add(new THREE.DodecahedronGeometry(9, 1), rm, sx * 15.5, 3, 3.5); o.scale.set(1, 1.5, 1.6); }
    const ro = add(new THREE.DodecahedronGeometry(12, 1), rm, 0, 17.5, 5); ro.scale.set(2, 0.8, 1.2);
    for (const s of [-0.55, 0.55]) box(0.12, 0.14, 11, IRON, -5.2 + s, 0.07, 2.0, false); for (let j = 0; j < 10; j++) box(1.9, 0.1, 0.28, DWOOD, -5.2, 0.04, -3.0 + j * 1.2, false);
    box(1.2, 1.2, 1.2, memo('crate', () => L(0xffffff, { map: crateT })), 8.0, 0.6, 1.6); box(1.0, 1.0, 1.0, memo('crate', () => L(0xffffff, { map: crateT })), 8.6, 0.5, 2.8).rotation.y = 0.4; cyl(0.45, 0.45, 1.1, 0x7a4a2a, 7.2, 0.55, 2.4, 12);      // beside the mat, out of the view (the grey-box had them in front)
    box(13, 0.22, 0.3, TM, 0, 0.11, -3.7);
  }

  /* ---------- light: the sun's shadows are framed on the pad in play ---------- */
  S.add(new THREE.HemisphereLight(...(X ? X.hemi : [0xdfeaf5, 0x6f6a5c, 0.78])));
  const SUNOFF = new THREE.Vector3(-170, 260, 215);
  const sun = new THREE.DirectionalLight(X ? X.sun : 0xfff1d6, 1.05); sun.target.position.set(0, 0, -125); sun.position.copy(sun.target.position).add(SUNOFF); sun.castShadow = true;
  { const n = coarse ? 2048 : 4096; sun.shadow.mapSize.set(n, n); const sc = sun.shadow.camera; sc.left = -70; sc.right = 70; sc.top = 70; sc.bottom = -70; sc.near = 10; sc.far = 700; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.3; }
  S.add(sun, sun.target);
  const sunDir = SUNOFF.clone().normalize();
  merge(S);      // everything static so far, one mesh a material (the builds come later, piece by piece)

  /* ---------- effects: blasts, splinters, puffs ---------- */
  const fx = [];
  const flashM = (X ? X.flash : [0xff6a10, 0xffc928, 0xffffff]).map(c => B(c, { transparent: true, opacity: 0.6, depthWrite: false }));
  function boom(p, r = 10) { for (let j = 0; j < 3; j++) { const m = new THREE.Mesh(SG, flashM[j].clone()); m.position.set(...p); S.add(m); fx.push({ m, t: 0, life: 0.5, grow: r * [1, 0.62, 0.3][j], op: [0.5, 0.72, 0.9][j], kind: 'flash' }); } for (let j = 0; j < 8; j++) puff(p, r * 0.25, 0x5a5048, 1.4); }
  const chipG = new THREE.BoxGeometry(1, 0.35, 0.35);
  function splinters(p, m, s = 1) {
    const col = X ? X.chip(m) : m === 'crate' ? 0xdcb765 : m === 'stone' ? 0x8d8f94 : m === 'keg' ? 0xb5332a : 0x9a6b3f;
    for (let j = 0; j < 9; j++) { const o = new THREE.Mesh(chipG, L(col)); o.position.set(...p); o.scale.setScalar(s * (0.6 + rnd() * 0.9)); o.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); S.add(o); fx.push({ m: o, t: 0, life: 1.3, v: new THREE.Vector3((rnd() - 0.5) * 14, 4 + rnd() * 10, (rnd() - 0.5) * 14), spin: rnd() * 10, kind: 'chip' }); }
  }
  const puffM = c => B(c, { transparent: true, opacity: 0.55, depthWrite: false });
  function puff(p, s = 1.5, c = 0xe8e2d6, life = 1) { const o = new THREE.Mesh(SG, puffM(c)); o.position.set(p[0] + (rnd() - 0.5) * s, p[1] + (rnd() - 0.5) * s, p[2] + (rnd() - 0.5) * s); o.scale.setScalar(s * 0.4); S.add(o); fx.push({ m: o, t: 0, life, grow: s * (1.4 + rnd()), op: 0.55, kind: 'puff', v: new THREE.Vector3(0, 2 + rnd() * 2, 0) }); }
  function stepFx(dt) {
    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i]; f.t += dt; const u = f.t / f.life;
      if (u >= 1) { S.remove(f.m); f.m.material.dispose(); fx.splice(i, 1); continue; }
      if (f.kind === 'flash') { f.m.scale.setScalar(f.grow * (0.35 + 0.65 * u)); f.m.material.opacity = f.op * (1 - u * 0.85); }
      else if (f.kind === 'puff') { f.m.scale.setScalar(f.grow * (0.3 + 0.7 * u)); f.m.position.addScaledVector(f.v, dt); f.m.material.opacity = f.op * (1 - u); }
      else { f.v.y -= 19.6 * dt; f.m.position.addScaledVector(f.v, dt); f.m.rotation.x += f.spin * dt; f.m.rotation.y += f.spin * dt * 0.7; if (u > 0.7) f.m.scale.multiplyScalar(0.92); }
    }
  }
  function merge(root) {
    root.updateMatrixWorld(true); const groups = new Map(), drop = [];
    root.traverse(m => {
      if (!m.isMesh || m.isInstancedMesh) return; for (let p = m; p && p !== root; p = p.parent) if (p.userData.keep) return;
      const mt = m.material; if (Array.isArray(mt) || mt.transparent || mt.vertexColors || mt.side === THREE.BackSide) return;
      const k = mt.uuid + (m.castShadow ? 'c' : ''); if (!groups.has(k)) groups.set(k, { mat: mt, cast: m.castShadow, list: [] }); groups.get(k).list.push(m); drop.push(m);
    });
    const v = new THREE.Vector3(), N3 = new THREE.Matrix3();
    for (const { mat, cast, list } of groups.values()) {
      if (list.length < 2) { drop.splice(drop.indexOf(list[0]), 1); continue; }
      const pos = [], nor = [], uv = [];
      for (const m of list) { const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, gp = g.attributes.position, gn = g.attributes.normal, gu = g.attributes.uv; N3.getNormalMatrix(m.matrixWorld);
        for (let i = 0; i < gp.count; i++) { v.fromBufferAttribute(gp, i).applyMatrix4(m.matrixWorld); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(gn, i).applyMatrix3(N3).normalize(); nor.push(v.x, v.y, v.z); uv.push(gu ? gu.getX(i) : 0, gu ? gu.getY(i) : 0); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      const mesh = new THREE.Mesh(g, mat); mesh.castShadow = cast; mesh.receiveShadow = true; root.add(mesh);
    }
    for (const m of drop) m.parent.remove(m);
  }
  // a pad-frame point to the world
  const toWorld = (pad, [u, h, w]) => [pad.x + u, pad.y + h, -(pad.d + w)];

  /* ---------- where the camera goes for the fall: in front of the pad, toward the tee, the build filling the view ---------- */
  function closeView(pad, Sb) {
    let x0 = 1e9, x1 = -1e9, top = 0; for (const p of Sb.pieces) { x0 = Math.min(x0, p.pos[0] - p.size[0] / 2); x1 = Math.max(x1, p.pos[0] + p.size[0] / 2); top = Math.max(top, p.pos[1] + p.size[1] / 2); }
    const span = Math.max(x1 - x0, top * 1.5, 24), D = span * 1.05 + 14, c = new THREE.Vector3(pad.x + (x0 + x1) / 2 * 0.6, pad.y + top * 0.42, -pad.d);
    const toTee = new THREE.Vector3(-c.x, 0, -c.z).normalize();
    return { pos: c.clone().addScaledVector(toTee, D).add(new THREE.Vector3(0, top * 0.3 + D * 0.16, 0)), look: c };
  }

  // the gold box round the piece you're aiming at
  const markG = new THREE.LineSegments(new THREE.EdgesGeometry(BOX), new THREE.LineBasicMaterial({ color: 0xffd23f, toneMapped: false, depthTest: false, transparent: true })); markG.userData.aimMark = true;
  markG.renderOrder = 5; markG.visible = false; S.add(markG);
  let marked = null; const bb = new THREE.Box3(), bc = new THREE.Vector3(), bs = new THREE.Vector3();
  const mark = o => { marked = o || null; markG.visible = !!o; };
  function animate(t, dt) { stepFx(dt);
    if (marked) { if (!marked.visible || !marked.parent || !marked.parent.visible) markG.visible = false; else { bb.setFromObject(marked); bb.getCenter(bc); bb.getSize(bs); markG.position.copy(bc); markG.scale.copy(bs).addScalar(0.8); markG.material.opacity = 0.65 + 0.35 * Math.sin(t * 6); markG.visible = true; } } for (let i = 0; i < falls.length; i++) falls[i].material.opacity = 0.75 + 0.12 * Math.sin(t * 6 + i); }
  return {
    renderer, scene: S, sceneId, camera, sunDir, groundAt: MD.ground, surfaceAt: () => 'rough', aimShadows: () => {}, animate,
    pads: MD.PADS, build, closeView, boom, splinters, puff, toWorld, mark,
    wide: { pos: [70, 40, 20], look: [0, -5, -130], fov: 46 },
  };
}
