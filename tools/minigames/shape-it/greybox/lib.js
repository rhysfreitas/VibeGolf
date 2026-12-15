// Shared grey-box helpers for the Shape It scene mock-ups. three.js r147 global. Metres; ball at the origin, -z downrange.
const Q = new URLSearchParams(location.search), VIEW = Q.get('view') || 'tee', MODE = Q.get('mode') || 'gate', STATE = Q.get('state') || 'idle', STYLE = Q.get('style') || 'frame';
const W = innerWidth, H = innerHeight, YD = 0.9144;
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(W, H); R.setPixelRatio(1); R.outputEncoding = THREE.sRGBEncoding; document.body.appendChild(R.domElement);
const S = new THREE.Scene();
let sd = 7; const rnd = (a = 0, b = 1) => a + (b - a) * ((sd = (sd * 16807) % 2147483647) / 2147483647);
const L = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const B = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
function add(g, m, x, y, z, parent = S) { const o = new THREE.Mesh(g, typeof m === 'number' ? L(m) : m); o.position.set(x, y, z); parent.add(o); return o; }
const box = (w, h, d, c, x, y, z, p) => add(new THREE.BoxGeometry(w, h, d), c, x, y, z, p);
const cyl = (r, h, c, x, y, z, seg = 16, r2 = r, p) => add(new THREE.CylinderGeometry(r2, r, h, seg), c, x, y, z, p);
const sph = (r, c, x, y, z, p) => add(new THREE.SphereGeometry(r, 20, 14), c, x, y, z, p);
// a thin bar between two points
function bar(a, b, r, m, parent = S) { const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), typeof m === 'number' ? L(m) : m); o.position.copy(A).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); parent.add(o); return o; }
function tube(pts, r, m, parent = S) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); const o = new THREE.Mesh(new THREE.TubeGeometry(c, Math.max(8, pts.length * 3), r, 6), typeof m === 'number' ? B(m) : m); parent.add(o); return o; }
function skyGradient(stops) { const cv = document.createElement('canvas'); cv.width = 4; cv.height = 512; const c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 512); stops.forEach(([t, col]) => g.addColorStop(t, col)); c.fillStyle = g; c.fillRect(0, 0, 4, 512); const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; S.background = t; }
function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; }

const KEY = MODE === 'ring' ? (Q.get('shape') || 'ringFade') : (Q.get('shape') || 'gateDraw'), F = FL[KEY];
const basis = n => { const nv = new THREE.Vector3(...n).normalize(), side = new THREE.Vector3(-nv.z, 0, nv.x).normalize(); return { nv, side }; };

// The flight map both scenes carry in the top right: top view over side view, gates and the called line.
function mapTexture({ bg, ink, line, gold, title }) {
  return canvasTex(1024, 460, (c, w, h) => {
    c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = ink; c.fillStyle = ink; c.lineWidth = 3;
    c.font = 'bold 40px Arial'; c.fillText(title, 28, 50); c.font = '30px Arial'; c.textAlign = 'right'; c.fillText(F.club + ' · ' + (MODE === 'ring' ? 'rings' : 'gates'), w - 28, 48); c.textAlign = 'left';
    const far = 190, sx = (w - 120) / far, X = z => 60 + -z / YD * sx;
    // top view
    const ty = 170, ky = 5; c.globalAlpha = .35; c.beginPath(); c.moveTo(X(0), ty); c.lineTo(X(-far * YD), ty); c.stroke(); c.globalAlpha = 1;
    c.strokeStyle = line; c.lineWidth = 6; c.beginPath(); F.pts.forEach((p, i) => { const x = X(p[2]), y = ty + p[0] * ky; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
    F.rings.forEach(g => { const x = X(g.c[2]), y = ty + g.c[0] * ky, hw = Math.max(14, g.r * ky); c.strokeStyle = ink; c.lineWidth = 7; c.beginPath(); c.moveTo(x, y - hw); c.lineTo(x, y + hw); c.stroke(); c.strokeStyle = gold; c.beginPath(); c.moveTo(x, y - hw * .25); c.lineTo(x, y + hw * .25); c.stroke(); });
    c.fillStyle = ink; c.beginPath(); c.arc(X(0), ty, 9, 0, 7); c.fill();
    // side view
    const by = 410, ks = 4.2; c.strokeStyle = ink; c.globalAlpha = .35; c.lineWidth = 3; c.beginPath(); c.moveTo(X(0), by); c.lineTo(X(-far * YD), by); c.stroke(); c.globalAlpha = 1;
    c.strokeStyle = line; c.lineWidth = 6; c.beginPath(); F.pts.forEach((p, i) => { const x = X(p[2]), y = by - p[1] * ks; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
    F.rings.forEach(g => { const x = X(g.c[2]); c.strokeStyle = ink; c.lineWidth = 7; c.beginPath(); if (g.kind === 'gate') { c.moveTo(x, by); c.lineTo(x, by - (g.top || 30) * ks); } else { c.moveTo(x, by - (g.c[1] - g.r) * ks); c.lineTo(x, by - (g.c[1] + g.r) * ks); } c.stroke(); });
    c.font = '26px Arial'; c.fillStyle = ink; for (const yd of [50, 100, 150]) { c.globalAlpha = .7; c.fillText(yd, X(-yd * YD) - 18, by + 34); } c.globalAlpha = 1;
  });
}
const CAM = new THREE.PerspectiveCamera(54, W / H, .5, 9000);
function setView(views) { const v = views[VIEW]; CAM.fov = v.fov || 54; CAM.position.set(...v.p); CAM.lookAt(...v.t); CAM.updateProjectionMatrix(); CAM.updateMatrixWorld(true); S.add(CAM); }
function shoot() { R.render(S, CAM); requestAnimationFrame(() => { R.render(S, CAM); window.__done = true; }); }
