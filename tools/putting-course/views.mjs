// node tools/putting-course/views.mjs [layout...] : renders of each landform layout in landforms.mjs, as a blockout
// would show them: the turf lit by a low raking light (as the lanterns will), the banks, the burn and its bridges,
// the terrace and the Academy, a ring of trees. Three views a layout: from the terrace (eye height on its west
// edge), from the air (a high three-quarter view from the terrace side) and from a ball (the putting stance: 2.2 m
// behind, 1.35 m up, 50° field of view at 844×390). Shadows lifted so they print. out/<layout>-<view>.png.
// Needs playwright (npm i --no-save playwright) and Chrome (CHROME=/usr/bin/google-chrome).
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import * as LF from './landforms.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const HERE = path.dirname(fileURLToPath(import.meta.url)), REPO = path.resolve(HERE, '../..'), OUT = path.join(HERE, 'out');
fs.mkdirSync(OUT, { recursive: true });
const W = 844, H = 390, DPR = 2;
const BOX = { x0: -232, x1: -24, z0: -92, z1: 72 }, CELL = 0.5;

// turf colours (sRGB): putting surface, fringe, run-off, banks, campus
const C = { green: [0.36, 0.56, 0.27], fringe: [0.31, 0.5, 0.24], runoff: [0.33, 0.49, 0.25], bank: [0.3, 0.42, 0.22], campus: [0.29, 0.39, 0.22] };
function mesh(L) {
  const nx = Math.round((BOX.x1 - BOX.x0) / CELL) + 1, nz = Math.round((BOX.z1 - BOX.z0) / CELL) + 1;
  const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = BOX.x0 + i * CELL, z = BOX.z0 + j * CELL, k = (j * nx + i) * 3, e = L.edgeDist(x, z);
    pos[k] = x; pos[k + 1] = L.heightAt(x, z); pos[k + 2] = z;
    let c = e > 0 ? C.green : e > -1.5 ? C.fringe : e > -6 ? C.runoff : e > -24 ? C.bank : C.campus;
    // mowing: a soft double cut on the putting surface, coarser stripes on the run-offs
    const m = e > 0 ? 0.97 + 0.04 * Math.sign(Math.sin((x + z) * 0.9)) * Math.sign(Math.sin((x - z) * 0.9)) : e > -6 ? 0.96 + 0.05 * Math.sign(Math.sin(x * 0.4)) : 0.93 + 0.08 * Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2);
    col[k] = c[0] * m; col[k + 1] = c[1] * m; col[k + 2] = c[2] * m;
  }
  return { nx, nz, pos: Array.from(pos), col: Array.from(col) };
}
// the burn as a ribbon of water 2.6 m wide with stone edges, a little under the ground beside it
function burn(L) {
  const B = L.burn, out = [];
  for (let i = 0; i < B.length - 1; i++) {
    const [ax, az] = B[i], [bx, bz] = B[i + 1], l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l, nz = (bx - ax) / l;
    const y = Math.min(L.heightAt(ax, az), L.heightAt(bx, bz)) - 0.15;
    out.push([ax, az, bx, bz, nx, nz, y]);
  }
  return out;
}
function trees() {
  const out = []; let s = 7;
  const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let k = 0; k < 1500; k++) {
    const x = BOX.x0 - 60 + R() * (BOX.x1 - BOX.x0 + 60), z = BOX.z0 + R() * (BOX.z1 - BOX.z0 + 60) - 10;
    const L = LF.layout('spine'), e = L.edgeDist(x, z);
    if (e > -30) continue;                                                 // clear of the course and its banks
    if (x > -80 && z > -10) continue;                                      // the terrace, the Academy, the tee line
    if (x > -82) continue;                                                 // the hedge path and the range
    if (z < -78) continue;                                                 // the short game
    out.push([x, z, 0.8 + R() * 0.6, R() < 0.5 ? 1 : 0]);
  }
  return out;
}

function views(L) {
  const g = (x, z) => L.heightAt(x, z);
  const stance = (ball, to) => {
    const d = [to[0] - ball[0], to[1] - ball[1]], l = Math.hypot(...d), u = d.map(v => v / l);
    const by = g(...ball), pos = [ball[0] - u[0] * 2.2, by + 1.35, ball[1] - u[1] * 2.2];
    pos[1] = Math.max(pos[1], g(pos[0], pos[2]) + 0.6);
    return { pos, look: [ball[0] + u[0] * 18, by - 0.9, ball[1] + u[1] * 18], ball: [ball[0], by, ball[1]], to: [to[0], g(...to), to[1]], fov: 50 };
  };
  return {
    terrace: { pos: [-69, LF.TERRACE.y + 1.65, 24], look: [-150, -3.6, -6], fov: 44 },
    air: { pos: [-62, 48, 62], look: [-152, -6, -10], fov: 50 },
    ball: stance(L.putt.ball, L.putt.to),
  };
}

const PAGE = `<!doctype html><html><body style="margin:0;background:#fff"><canvas id=c></canvas>
<script src="http://vibegolf.local/vendor/three-r147/three.min.js"></script>
<script>
window.build = (D) => {
  const R = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
  R.setPixelRatio(D.dpr); R.setSize(D.w, D.h); R.outputEncoding = THREE.sRGBEncoding;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.1;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const S = new THREE.Scene();
  const az = D.sun.az * Math.PI / 180, el = D.sun.el * Math.PI / 180, sun = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uSun: { value: sun } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 uSun; varying vec3 vD; void main(){ float h = max(vD.y, 0.0); vec3 top = vec3(0.42,0.5,0.72), hor = vec3(0.96,0.8,0.68);' +
      'vec3 c = mix(hor, top, pow(h, 0.5)); float g = max(dot(normalize(vD), uSun), 0.0); c += vec3(1.0,0.6,0.4) * pow(g, 10.0) * 0.4;' +
      'gl_FragColor = vec4(c, 1.0); }' });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), skyMat); S.add(sky);
  S.fog = new THREE.Fog(new THREE.Color(0.9, 0.82, 0.74), 260, 1400);
  S.add(new THREE.HemisphereLight(0xb8c8e8, 0x7a6a55, 0.75));
  S.add(new THREE.AmbientLight(0xffffff, 0.12));
  const K = new THREE.DirectionalLight(0xffcf98, 2.7); K.position.copy(sun).multiplyScalar(400).add(new THREE.Vector3(-140, 0, -10));
  K.target.position.set(-140, -3, -10); S.add(K.target); S.add(K);
  K.castShadow = true; const sc = K.shadow.camera; sc.left = -150; sc.right = 150; sc.top = 150; sc.bottom = -150; sc.near = 50; sc.far = 900;
  K.shadow.mapSize.set(4096, 4096); K.shadow.bias = -0.0003; K.shadow.normalBias = 0.3;
  const lin = a => a.map(v => Math.pow(v, 2.2));
  // the ground
  const F = D.mesh, fg = new THREE.BufferGeometry(), idx = [];
  for (let j = 0; j < F.nz - 1; j++) for (let i = 0; i < F.nx - 1; i++) { const a = j * F.nx + i, b = a + 1, c = a + F.nx, d = c + 1; idx.push(a, c, b, b, c, d); }
  fg.setAttribute('position', new THREE.Float32BufferAttribute(F.pos, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(lin(F.col), 3)); fg.setIndex(idx); fg.computeVertexNormals();
  // contour lines every 0.25 m (bolder every metre) drawn on the turf so the ground reads in a still picture; not in the game
  const gm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
  gm.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\\nvarying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\\nvY = position.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\\nvarying float vY;').replace('#include <dithering_fragment>',
      'float q = vY / 0.25, w = fwidth(q); float l = 1.0 - smoothstep(0.0, w * 1.2, abs(fract(q + 0.5) - 0.5)); float m = 1.0 - smoothstep(0.0, w * 2.0, abs(fract(vY + 0.5) - 0.5) * 4.0);' +
      'gl_FragColor.rgb *= 1.0 - (D_CONT) * max(l * 0.28, m * 0.5);\\n#include <dithering_fragment>');
    sh.fragmentShader = sh.fragmentShader.replace('D_CONT', D.contours ? '1.0' : '0.0');
  };
  gm.extensions = { derivatives: true };
  const fm = new THREE.Mesh(fg, gm); fm.receiveShadow = true; fm.castShadow = true; S.add(fm);
  // the campus round the sampled box: a sheet with the box cut out of it
  const sh = new THREE.Shape([[-2000, -2000], [2000, -2000], [2000, 2000], [-2000, 2000]].map(p => new THREE.Vector2(...p)));
  const B = D.box; sh.holes.push(new THREE.Path([[B.x0 + 0.3, -B.z0 - 0.3], [B.x0 + 0.3, -B.z1 + 0.3], [B.x1 - 0.3, -B.z1 + 0.3], [B.x1 - 0.3, -B.z0 - 0.3]].map(p => new THREE.Vector2(...p))));
  const plane = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({ color: new THREE.Color(0.29, 0.39, 0.22).convertSRGBToLinear(), roughness: 1 }));
  plane.rotation.x = -Math.PI / 2; plane.position.y = -0.03; plane.receiveShadow = true; S.add(plane);
  // the burn and its edges
  const wP = [], sP = [];
  const rib = (arr, a, b, n, y, w0, w1) => { const [ax, az] = a, [bx, bz] = b, [nx, nz] = n;
    arr.push(ax + nx * w0, y, az + nz * w0, bx + nx * w0, y, bz + nz * w0, bx + nx * w1, y, bz + nz * w1, ax + nx * w0, y, az + nz * w0, bx + nx * w1, y, bz + nz * w1, ax + nx * w1, y, az + nz * w1); };
  for (const [ax, az, bx, bz, nx, nz, y] of D.burn) { rib(wP, [ax, az], [bx, bz], [nx, nz], y, -1.3, 1.3); rib(sP, [ax, az], [bx, bz], [nx, nz], y + 0.12, 1.3, 1.9); rib(sP, [ax, az], [bx, bz], [nx, nz], y + 0.12, -1.9, -1.3); }
  const mk = (P, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); const me = new THREE.Mesh(g, m); me.material.side = THREE.DoubleSide; S.add(me); return me; };
  mk(wP, new THREE.MeshStandardMaterial({ color: 0x3f6f8f, roughness: 0.15, metalness: 0.1 }));
  mk(sP, new THREE.MeshStandardMaterial({ color: 0x9a948a, roughness: 0.9 }));
  for (const [x, z, y, rot] of D.bridges) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 6.5), new THREE.MeshStandardMaterial({ color: 0xb3aa9a, roughness: 0.9 })); b.position.set(x, y + 0.55, z); b.rotation.y = rot; b.castShadow = true; S.add(b); }
  // the terrace, its rail and the Academy
  const T = D.terrace, tm = new THREE.Mesh(new THREE.BoxGeometry(T.x1 - T.x0, 0.6 + 4, T.z1 - T.z0), new THREE.MeshStandardMaterial({ color: 0x8a6c4c, roughness: 0.8 }));
  tm.position.set((T.x0 + T.x1) / 2, T.y - 2.3, (T.z0 + T.z1) / 2); tm.castShadow = tm.receiveShadow = true; S.add(tm);
  
  const ac = new THREE.Mesh(new THREE.BoxGeometry(60, 9, 22), new THREE.MeshStandardMaterial({ color: 0x2c3138, roughness: 0.5 })); ac.position.set(0, 4.5, 35); ac.castShadow = true; S.add(ac);
  const gl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.2, 20), new THREE.MeshBasicMaterial({ color: 0xffc98a })); gl.position.set(-30.1, 5.4, 35); S.add(gl);
  // trees
  const pine = new THREE.ConeGeometry(2.6, 11, 7), trunk = new THREE.CylinderGeometry(0.25, 0.3, 3, 5), crown = new THREE.IcosahedronGeometry(3.6, 1);
  const tmat = new THREE.MeshStandardMaterial({ color: 0x2d4a2a, roughness: 1 }), bmat = new THREE.MeshStandardMaterial({ color: 0x4a3a2a });
  for (const [x, z, s, kind, y] of D.trees) {
    const t = new THREE.Mesh(trunk, bmat); t.position.set(x, y + 1.5 * s, z); t.scale.setScalar(s); S.add(t);
    const c = new THREE.Mesh(kind ? pine : crown, tmat); c.position.set(x, y + (kind ? 8 : 7) * s, z); c.scale.set(s, kind ? s : s * 0.85, s); S.add(c);
  }
  // the ball and a flag
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.021 * 2, 16, 10), new THREE.MeshStandardMaterial({ color: 0xffffff })); S.add(ball);
  const flag = new THREE.Group(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.0, 6), new THREE.MeshBasicMaterial({ color: 0xf4f4f0 })); pole.position.y = 0.5; flag.add(pole);
  const pen = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.18), new THREE.MeshBasicMaterial({ color: 0xf2c230, side: THREE.DoubleSide })); pen.position.set(0.14, 0.9, 0); flag.add(pen);
  const cup = new THREE.Mesh(new THREE.CircleGeometry(0.054, 20), new THREE.MeshBasicMaterial({ color: 0x111111 })); cup.rotation.x = -Math.PI / 2; cup.position.y = 0.01; flag.add(cup); S.add(flag);
  const cam = new THREE.PerspectiveCamera(50, D.w / D.h, 0.05, 4000);
  window.shot = (v) => {
    cam.fov = v.fov || 50; cam.updateProjectionMatrix(); cam.position.set(...v.pos); cam.lookAt(...v.look); sky.position.copy(cam.position);
    ball.visible = flag.visible = !!v.ball; if (v.ball) { ball.position.set(v.ball[0], v.ball[1] + 0.042, v.ball[2]); flag.position.set(...v.to); }
    R.render(S, cam); return R.domElement.toDataURL('image/png');
  };
  return true;
};
</script></body></html>`;

const want = process.argv.slice(2);
const ids = LF.IDS.filter(i => !want.length || want.includes(i));
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await browser.newPage({ viewport: { width: W, height: H } }); pg.setDefaultTimeout(900000);
pg.on('pageerror', e => console.log('PAGEERR', e.message)); pg.on('console', m => m.type() === 'error' && console.log('console', m.text()));
await pg.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: PAGE, contentType: 'text/html' });
  try { return r.fulfill({ body: fs.readFileSync(path.join(REPO, u.pathname)), contentType: 'text/javascript' }); } catch (e) { return r.fulfill({ status: 404, body: '' }); } });
await pg.goto('http://page.local/');
const TREES = trees();
for (const id of ids) {
  const L = LF.layout(id), t0 = Date.now();
  const bridges = L.bridges.map(([x, z]) => { let best = 0, bd = 1e9; L.burn.forEach(([bx, bz], i) => { const d = Math.hypot(bx - x, bz - z); if (d < bd && i < L.burn.length - 1) { bd = d; best = i; } });
    const [ax, az] = L.burn[best], [bx, bz] = L.burn[best + 1]; return [x, z, Math.min(L.heightAt(ax, az), L.heightAt(bx, bz)) - 0.15, Math.atan2(bx - ax, bz - az) + Math.PI / 2]; });
  await pg.evaluate(D => window.build(D), { w: W, h: H, dpr: DPR, sun: { az: +(process.env.SUN_AZ || 320), el: +(process.env.SUN_EL || 16) }, contours: process.env.CONTOURS !== '0', mesh: mesh(L), box: BOX, burn: burn(L), bridges, terrace: LF.TERRACE,
    trees: TREES.map(([x, z, s, k]) => [x, z, s, k, L.heightAt(x, z)]) });
  for (const [name, v] of Object.entries(views(L))) {
    const url = await pg.evaluate(s => window.shot(s), v);
    fs.writeFileSync(path.join(OUT, `${id}-${name}.png`), Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log(id, ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
await browser.close();
