// Shared by the pirate and space grey-boxes (classic script; three.js r147 as the global THREE). The hill forts' scene.html keeps its own copy.
const Q = new URLSearchParams(location.search), VIEW = Q.get('view') || 'tee', W = innerWidth, H = innerHeight;
const DOWN = new Set((Q.get('down') || '').split(',').filter(Boolean)), MINE = +(Q.get('mine') || 0), SC = +(Q.get('s') || 1), TT = +(Q.get('t') || 0);
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(W, H); R.setPixelRatio(1); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.outputEncoding = THREE.sRGBEncoding; document.body.appendChild(R.domElement);
const S = new THREE.Scene();
const L = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o }), P = (c, sh = 60, o = {}) => new THREE.MeshPhongMaterial({ color: c, shininess: sh, specular: 0x444444, ...o }), B = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...o });
const GLOW = (c, op = 1) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: op < 1, opacity: op, fog: false });
const ADD = (c, op = 1) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
function add(g, m, x, y, z, cast = true, par = S) { const o = new THREE.Mesh(g, typeof m === 'number' ? L(m) : m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = cast; par.add(o); return o; }
const box = (w, h, d, c, x, y, z, cast = true, par = S) => add(new THREE.BoxGeometry(w, h, d), c, x, y, z, cast, par);
const SG = new THREE.SphereGeometry(1, 20, 14);
const sph = (r, c, x, y, z, sx = 1, sy = 1, sz = 1, cast = true, par = S) => { const o = add(SG, c, x, y, z, cast, par); o.scale.set(r * sx, r * sy, r * sz); return o; };
const cyl = (r0, r1, h, c, x, y, z, seg = 20, cast = true, par = S) => add(new THREE.CylinderGeometry(r0, r1, h, seg), c, x, y, z, cast, par);
function tex(w, h, draw, rep) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]); return t; }
let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647; const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const RED = 0xb5332a, BLUE = 0x2c63b0, GOLD = 0xe2b545, WOOD = 0x7a5233, DWOOD = 0x4f3420, IRON = 0x2b2d33;
// a beam between two points
function beam(a, b, r, m, par = S, seg = 8) { const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), seg), typeof m === 'number' ? L(m) : m); o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); o.castShadow = true; par.add(o); return o; }
function flag(x, y, z, h, c, par = S, fw = h * 0.42) { cyl(h * 0.012 + 0.05, h * 0.016 + 0.06, h, DWOOD, x, y + h / 2, z, 8, true, par); const g = new THREE.PlaneGeometry(fw, fw * 0.6, 8, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) / fw * 7) * fw * 0.06); g.computeVertexNormals(); return add(g, new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }), x + fw / 2, y + h - fw * 0.32, z, true, par); }
function banner(w, h, c, x, y, z, par = S) { const hx = '#' + c.toString(16).padStart(6, '0'); const t = tex(128, 256, (k, tw, th) => { k.fillStyle = hx; k.fillRect(0, 0, tw, th); k.strokeStyle = '#e2b545'; k.lineWidth = 10; k.strokeRect(8, 8, tw - 16, th - 16); k.fillStyle = '#f3e6c0'; k.beginPath(); k.arc(tw / 2, th * 0.42, 30, 0, 7); k.fill(); k.fillStyle = hx; k.beginPath(); k.arc(tw / 2, th * 0.42, 17, 0, 7); k.fill(); }); return add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, toneMapped: false }), x, y, z, false, par); }
function cannon(s, x, y, z, ry, pitch, par = S, bc = 0x3a3d44) { const g = new THREE.Group(); const m = (geo, mat, px, py, pz) => { const o = new THREE.Mesh(geo, mat); o.position.set(px, py, pz); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  const br = P(bc, 70), wd = L(WOOD), ir = P(IRON, 40), b = new THREE.Group(), tube = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 2.6, 18), br); tube.rotation.x = -Math.PI / 2; tube.position.z = -0.5; tube.castShadow = true; b.add(tube);
  for (const [zz, r] of [[-1.78, 0.25], [-1.0, 0.27], [0.0, 0.31], [0.78, 0.34]]) { const o = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 8, 20), P(GOLD, 90)); o.position.z = zz; b.add(o); }
  const kn = new THREE.Mesh(SG, br); kn.scale.setScalar(0.17); kn.position.z = 0.95; b.add(kn); const mo = new THREE.Mesh(new THREE.CircleGeometry(0.15, 16), B(0x0a0a0c)); mo.position.z = -1.805; mo.rotation.y = Math.PI; b.add(mo);
  b.position.set(0, 0.95, 0); b.rotation.x = pitch; g.add(b);
  m(new THREE.BoxGeometry(0.16, 0.5, 2.0), wd, -0.34, 0.62, 0.25); m(new THREE.BoxGeometry(0.16, 0.5, 2.0), wd, 0.34, 0.62, 0.25); m(new THREE.BoxGeometry(0.9, 0.14, 1.9), wd, 0, 0.42, 0.3);
  for (const sx of [-1, 1]) for (const zz of [-0.35, 0.95]) { const w = m(new THREE.CylinderGeometry(0.36, 0.36, 0.14, 18), wd, sx * 0.5, 0.36, zz); w.rotation.z = Math.PI / 2; const h = m(new THREE.CylinderGeometry(0.1, 0.1, 0.17, 10), ir, sx * 0.5, 0.36, zz); h.rotation.z = Math.PI / 2; }
  g.scale.setScalar(s); g.position.set(x, y, z); g.rotation.y = ry; par.add(g); return g; }
function pile(x, y, z, r, par = S) { const m = P(IRON, 60); for (let l = 0; l < 3; l++) for (let i = 0; i < 3 - l; i++) for (let j = 0; j < 3 - l; j++) sph(r, m, x + (i - (2 - l) / 2) * r * 2, y + r + l * r * 1.6, z + (j - (2 - l) / 2) * r * 2, 1, 1, 1, true, par); }
function barrel(x, y, z, s = 1, par = S) { cyl(0.34 * s, 0.3 * s, 0.9 * s, WOOD, x, y + 0.45 * s, z, 14, true, par); for (const k of [0.2, 0.7]) { const o = add(new THREE.TorusGeometry(0.335 * s, 0.025 * s, 6, 18), P(IRON, 30), x, y + k * s, z, false, par); o.rotation.x = Math.PI / 2; } }
function arc(a, b, apex, n = 40) { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 4 * apex * t * (1 - t), a[2] + (b[2] - a[2]) * t)); } return pts; }
const tube = (pts, r, m) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, r, 6), m, 0, 0, 0, false);
function puffs(n, x, y, z, sp, r, c = 0xf2f2f2, op = 0.6) { for (let k = 0; k < n; k++) sph(r * (0.6 + rnd() * 0.8), new THREE.MeshLambertMaterial({ color: c, transparent: true, opacity: op }), x + (rnd() - 0.5) * sp, y + rnd() * sp * 0.7, z + (rnd() - 0.5) * sp, 1, 1, 1, false); }
// your shot from the mat toward a piece, and theirs coming back from a point on their ship
function shots(PIECES, aimId, from, to, mine = 0xffffff, theirs = 0xe0523f, ball = IRON) {
  const aim = PIECES.find(p => p.id === aimId), pts = arc([0, 0.1, 0], [aim.x, aim.y + 2, -aim.d + aim.dp / 2], aimId === 'cannon' ? 9 : 13);
  tube(pts.slice(2, 9), 0.035, B(mine, { transparent: true, opacity: 0.9 })); tube(pts.slice(8, 28), 0.22, B(mine, { transparent: true, opacity: 0.9 })); const q = pts[28]; sph(0.8, typeof ball === 'number' ? P(ball, 80) : ball, q.x, q.y, q.z);
  const ip = arc(from, to, 20); tube(ip.slice(0, 24), 0.12, B(theirs, { transparent: true, opacity: 0.8 })); const e = ip[24]; sph(0.75, typeof ball === 'number' ? P(ball, 80) : GLOW(theirs), e.x, e.y, e.z); }
// the camera for a view, the labels for the book, and the picture
function finish(F, PIECES, views) {
  let cam; if (VIEW === 'tee') { cam = new THREE.PerspectiveCamera(+(Q.get('fov') || F.CAM.fov), W / H, 0.3, 30000); cam.position.set(0, F.CAM.up, F.CAM.back); cam.rotation.order = 'YXZ'; cam.rotation.set(+(Q.get('pitch') || F.CAM.pitch), 0, 0); }
  else { const v = views[VIEW]; cam = new THREE.PerspectiveCamera(v.fov, W / H, 1, 30000); cam.position.set(...v.pos); cam.lookAt(...v.look); }
  cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  window.__labels = PIECES.map(p => { const c = new THREE.Vector3(p.x, p.y, -p.d + p.dp / 2).project(cam); return { id: p.id, name: p.name, mid: [(c.x + 1) / 2, (1 - c.y) / 2] }; });
  R.render(S, cam); window.__done = true; }
