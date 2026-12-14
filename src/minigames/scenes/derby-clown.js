// Carnival Derby, Clown Splash: a big fairground water-gun booth at dusk, four giant clown heads on its back shelf
// (global THREE). Ported from the mock-up Rhys approved on 13 December 2026 (tools/minigames/derby/clown.html, book 3:
// "Ok this looks good", then moved back to a 150 yd shot): keep it looking at least as good as
// tools/minigames/derby/out/clown-greybox-tee.png. Everything past the counter is the mock-up's booth 1.3x bigger and
// further (FAR), so the numbers below are the mock-up's own.

import { createDerbyStage, createSparks, tex, star } from './derby-stage.js';
import { CLOWN as C, LANE, LANE_X, COLORS, GOAL } from '../derby-logic.js';

export function createDerbyClown(container) {
  const K = C.K, DY = C.mouthY - K * 16.8;
  const st = createDerbyStage(container, { fog: [0x232a4a, 600, 2300], hemi: [0xc9cdea, 0x6a4a3c, 0.5], key: { color: 0xffe6c0, int: 0.62, pos: [-48, 190, 230], target: [28.6, 14, -118], box: [-225, 225, 200, -110], far: 900 } });
  const { scene, B } = st, COL = COLORS.map(c => new THREE.Color(c).getHex()), TINT = ['#f6b9ae', '#b5d3f2', '#fbe3a0', '#b9e2c3'];
  const X0 = -LANE * 1.5, X1 = LANE * 2.5, CX = LANE / 2, ZP = -100 * 0.9144, MY = 16.8, GY = -6, RED = 0xb3261e, DRED = 0x7d1712, CREAM = 0xf3e8cf, GOLD = 0xe9b94a;
  const FAR = new THREE.Matrix4().makeScale(K, K, K).setPosition(0, DY, 0), far = { in: FAR }, fw = (x, y, z) => [x * K, y * K + DY, z * K];
  const farGroup = new THREE.Group(); farGroup.scale.setScalar(K); farGroup.position.y = DY; scene.add(farGroup);
  const fmesh = (geo, mat, x, y, z, cast = false) => st.mesh(geo, mat, x, y, z, { cast, parent: farGroup });
  const fbulb = (x, y, z, s = 1, c = 0) => st.bulb(x * K, y * K + DY, z * K, s * K, c);
  const pp = new THREE.MeshPhongMaterial({ shininess: 60, specular: 0x555555 }), phong = (c, sh = 60) => { const m = pp.clone(); m.color.set(c); m.shininess = sh; return m; };
  const LOW = new THREE.SphereGeometry(1, 9, 7);

  /* ---- sky and ground outside ---- */
  { const t = tex(16, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#141a3a'); g.addColorStop(0.55, '#3b3a6e'); g.addColorStop(0.8, '#b0607a'); g.addColorStop(0.93, '#f2a065'); g.addColorStop(1, '#f6c98a'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    st.mesh(new THREE.SphereGeometry(3000, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false }), CX, -60, -260, { cast: false }); }
  B.box(3000, 2, 3000, 0x2c2a33, CX, GY - 1.2, -300, far);

  /* ---- the floor: planks with a painted star runner down each lane ---- */
  const WZ = ZP - 22, WT = 84, WX0 = X0 - 30, WW = X1 - X0 + 60;
  { const FW = WW, FD = 10 - ZP + 22, t = tex(2048, 1024, (c, w, h) => { c.fillStyle = '#8a5a36'; c.fillRect(0, 0, w, h); for (let i = 0; i < 64; i++) { c.fillStyle = ['#93613a', '#855633', '#9a6840', '#7c4f2e'][i % 4]; c.fillRect(0, i * h / 64, w, h / 64 - 1.5); }
      LANE_X.forEach((x, i) => { const px = (x - WX0) / FW * w, pw = 20 / FW * w; c.globalAlpha = 0.78; c.fillStyle = COLORS[i]; c.fillRect(px - pw / 2, 0, pw, h); c.globalAlpha = 1; c.fillStyle = '#fbf3dc'; c.fillRect(px - pw / 2 - 5, 0, 5, h); c.fillRect(px + pw / 2, 0, 5, h); for (let k = 1; k < 10; k++) star(c, px, k * h / 10, pw * 0.28, '#fbf3dc'); }); });
    const g = new THREE.PlaneGeometry(FW, FD); g.rotateX(-Math.PI / 2); fmesh(g, new THREE.MeshPhongMaterial({ map: t, shininess: 25, specular: 0x332211 }), CX, GY + 0.4, (10 + ZP - 22) / 2); }

  /* ---- the back wall: stripes, a sunburst behind each head, the marquee ---- */
  { const t = tex(2360, 900, (c, w, h) => { const px = x => (x - WX0) * 10, py = y => (WT - y) * 10;
      for (let i = 0; i < 40; i++) { c.fillStyle = i % 2 ? '#f4e9d0' : '#c63a2f'; c.fillRect(i * w / 40, 0, w / 40 + 1, h); }
      const sh = c.createLinearGradient(0, py(60), 0, py(GY)); sh.addColorStop(0, 'rgba(40,10,20,0)'); sh.addColorStop(1, 'rgba(40,10,20,0.35)'); c.fillStyle = sh; c.fillRect(0, 0, w, h);
      LANE_X.forEach((x, i) => { const cx = px(x), cy = py(21), r = 300; c.save(); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.clip(); for (let k = 0; k < 24; k++) { c.fillStyle = k % 2 ? TINT[i] : '#fdf6e3'; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, r + 5, k * Math.PI / 12, (k + 1) * Math.PI / 12); c.closePath(); c.fill(); } c.restore(); c.lineWidth = 16; c.strokeStyle = '#e9b94a'; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke(); c.lineWidth = 5; c.strokeStyle = '#7d1712'; c.beginPath(); c.arc(cx, cy, r + 11, 0, 7); c.stroke(); });
      const my0 = py(82), my1 = py(64); c.fillStyle = '#7d1712'; c.fillRect(0, 0, w, my1 + 16); c.fillStyle = '#a8211a'; c.fillRect(30, my0, w - 60, my1 - my0); c.lineWidth = 10; c.strokeStyle = '#e9b94a'; c.strokeRect(30, my0, w - 60, my1 - my0);
      c.font = 'italic bold 138px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; const tx = px(CX), ty = (my0 + my1) / 2 + 4; c.fillStyle = '#3d0906'; c.fillText('C L O W N   S P L A S H', tx + 7, ty + 8); c.fillStyle = '#ffe9a8'; c.fillText('C L O W N   S P L A S H', tx, ty);
      for (const sx of [px(X0 - 8), px(X1 + 8)]) { star(c, sx, ty, 62, '#ffe9a8'); star(c, sx + (sx < w / 2 ? -130 : 130), ty, 36, '#f0b429'); }
      c.fillStyle = '#7d1712'; c.fillRect(0, py(3), w, h); });
    fmesh(new THREE.PlaneGeometry(WW, WT - GY), new THREE.MeshLambertMaterial({ map: t }), WX0 + WW / 2, (WT + GY) / 2, WZ);
    for (let x = WX0 + 6; x <= WX0 + WW - 6; x += 5) { fbulb(x, 82.6, WZ + 0.6, 1.3); fbulb(x, 63.4, WZ + 0.6, 1.3); }
    LANE_X.forEach(x => { for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2; fbulb(x + Math.cos(a) * 30, 21 + Math.sin(a) * 30, WZ + 0.6, 1.15); } }); }

  /* ---- plush prizes (low-poly, merged) ---- */
  const PC = [0xd23a2e, 0x2f78c8, 0xf0b429, 0x3fa35c, 0xd86aa8, 0x8a5bd0, 0xf08a3c, 0x47b9c6];
  function plush(x, y, z, s, c, ry = 0, parent = FAR) {
    const m = new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(s, s, s)).setPosition(x, y, z); if (parent) m.premultiply(parent);
    const p = (r, xx, yy, zz, col = c, sx = 1, sy = 1, sz = 1) => B.add(LOW, col, { p: [xx, yy, zz], s: [r * sx, r * sy, r * sz], in: m });
    p(0.42, 0, 0.42, 0, c, 1, 1.05, 0.9); p(0.3, 0, 1.0, 0.03); p(0.11, -0.24, 1.27, 0); p(0.11, 0.24, 1.27, 0); p(0.13, 0, 0.93, 0.26, 0xf6ead2); p(0.2, 0, 0.4, 0.3, 0xf6ead2, 1, 1.1, 0.5);
    p(0.14, -0.42, 0.62, 0.1, c, 1, 1.5, 1); p(0.14, 0.42, 0.62, 0.1, c, 1, 1.5, 1); p(0.16, -0.22, 0.06, 0.2, c, 1, 1, 1.4); p(0.16, 0.22, 0.06, 0.2, c, 1, 1, 1.4);
    for (const sx of [-0.1, 0.1]) p(0.035, sx, 1.07, 0.27, 0x1c1c1c);
  }
  const stripeT = tex(512, 64, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f4e9d0' : '#c63a2f'; c.fillRect(i * w / 8, 0, w / 8, h); } }, { repeat: [2.5, 1] });
  for (const s of [-1, 1]) {
    const x = s < 0 ? WX0 : WX0 + WW, D = -WZ + 12, o = fmesh(new THREE.PlaneGeometry(D, WT - GY), new THREE.MeshLambertMaterial({ map: stripeT, side: THREE.DoubleSide }), x, (WT + GY) / 2, (WZ + 12) / 2); o.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2;
    for (let r = 0; r < 4; r++) { const y = 4 + r * 17; B.box(12, 1, D - 16, 0x6b4027, x - s * 6, y, (WZ + 12) / 2, far);
      for (let k = 0; k < 9; k++) plush(x - s * 7, y + 0.5, WZ + 14 + k * (D - 30) / 8, 9 + ((k * 7 + r * 3) % 4), PC[(k + r * 3) % 8], s < 0 ? Math.PI / 2 : -Math.PI / 2);
      for (let z = WZ + 8; z < 6; z += 5) fbulb(x - s * 12.3, y - 0.2, z, 1); }
  }
  for (const [x, n] of [[-66, 2], [-22, 3], [22, 3], [66, 3], [110, 2]]) for (let k = 0; k < n; k++) { const px = x + (k - (n - 1) / 2) * 8; B.cyl(0.12, 0.12, 5, 0x3a2a22, px, 61.2, WZ + 5, { ...far, seg: 5 }); plush(px, 50.2 + (k % 2) * 1.2, WZ + 5, 6.2, PC[(k * 3 + Math.round(x / 22) + 9) % 8]); }

  /* ---- the shelf ---- */
  { const SW = X1 - X0 + 44, t = tex(2048, 128, (c, w, h) => { c.fillStyle = '#a8211a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 34; i++) { const x = (i + 0.5) * w / 34; c.fillStyle = i % 2 ? '#ffe9a8' : '#f0b429'; c.beginPath(); c.moveTo(x, 18); c.lineTo(x + 22, h / 2); c.lineTo(x, h - 18); c.lineTo(x - 22, h / 2); c.closePath(); c.fill(); } c.fillStyle = '#7d1712'; c.fillRect(0, 0, w, 8); c.fillRect(0, h - 8, w, 8); });
    fmesh(new THREE.BoxGeometry(SW, 8, 30), new THREE.MeshLambertMaterial({ map: t }), CX, GY + 4, ZP - 11, true); B.box(SW + 2, 0.8, 31, GOLD, CX, GY + 8.2, ZP - 11, far);
    for (let x = CX - SW / 2 + 3; x <= CX + SW / 2 - 3; x += 4) fbulb(x, GY + 8.9, ZP + 4.3, 1.1);
    const tri = new THREE.ConeGeometry(3.6, 5, 3); for (let k = 0; k < 34; k++) B.add(tri, k % 2 ? CREAM : COL[k % 4], { p: [CX - SW / 2 + (k + 0.5) * SW / 34, GY + 2, ZP + 4.6], r: [0, 0, Math.PI], s: [1, 1, 0.15], in: FAR }); }

  /* ---- the clowns (everything but the mouth, the balloon and the lamps) ---- */
  const HAIR = new THREE.SphereGeometry(1, 14, 10), lanes = [];
  LANE_X.forEach((x, i) => {
    const c = COL[i], cy = 21, cz = ZP - 9, sh = { ...far, kind: 'shiny' };
    B.sph(1, 0xfbf5ea, x, cy, cz, { ...sh, s: [17, 19, 9] });
    for (const s of [-1, 1]) {
      for (const [dx, dy, r] of [[15.5, 11, 6.2], [19, 5, 5.6], [20, -2, 5], [17.5, -8, 4.4], [12, 16, 4.6]]) B.add(HAIR, c, { p: [x + s * dx, cy + dy, cz - 2.5], s: [r, r, r * 0.8], in: FAR, kind: 'shiny' });
      const ey = cy + 11.2, ex = x + s * 5.6;
      B.add(new THREE.ConeGeometry(2.6, 7.5, 4), [0x2f78c8, 0xd23a2e, 0x3fa35c, 0x8a5bd0][i], { p: [ex, ey + 0.2, cz + 6.6], s: [1.5, 1.5, 0.12], in: FAR, kind: 'shiny' });
      B.sph(2.7, 0xffffff, ex, ey, cz + 7.0, { ...sh, s: [1, 1.25, 0.45] }); B.sph(1.45, 0x151515, ex + s * 0.2, ey - 0.2, cz + 8.15, { ...sh, s: [1, 1.2, 0.4] }); B.sph(0.42, 0xffffff, ex - 0.5, ey + 0.75, cz + 8.75, { ...far, kind: 'glow', s: [1, 1, 0.3] });
      B.add(new THREE.TorusGeometry(3.4, 0.45, 6, 14, Math.PI * 0.6), 0x2a1a14, { p: [ex, ey + 1.8, cz + 6.2], r: [0, 0, Math.PI * 0.2], in: FAR });
    }
    B.sph(2.9, 0xe0251b, x, cy + 5.6, cz + 8.7, sh); B.sph(0.5, 0xffd9d2, x - 0.9, cy + 6.7, cz + 11.2, { ...far, kind: 'glow', s: [1, 1, 0.4] });
    B.add(new THREE.ConeGeometry(6.5, 13, 24), c, { p: [x, cy + 24.3, cz], in: FAR, kind: 'shiny' }); for (let k = 0; k < 3; k++) B.sph(0.9, 0xfbf5ea, x + (k - 1) * 1.6, cy + 20.5 + k * 3.6, cz + (5.4 - k * 1.6), { ...far, s: [1, 1, 0.6] });
    B.add(new THREE.TorusGeometry(6.6, 0.9, 8, 24), 0xfbf5ea, { p: [x, cy + 18.2, cz], r: [Math.PI / 2, 0, 0], in: FAR }); B.sph(1.7, 0xfbf5ea, x, cy + 31, cz, far);
    for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; B.add(HAIR, k % 2 ? 0xfbf5ea : c, { p: [x + Math.cos(a) * 14.5, cy - 18.6, cz + Math.sin(a) * 8.5 + 1], s: [3.4, 2.7, 3.4], in: FAR }); }
    for (const s of [-1, 1]) B.add(new THREE.ConeGeometry(3.6, 6.5, 16), c, { p: [x + s * 3.6, cy - 15.2, cz + 10.5], r: [0, 0, s * Math.PI / 2], s: [1, 1, 0.6], in: FAR, kind: 'shiny' });
    B.sph(1.5, 0xfbf5ea, x, cy - 15.2, cz + 10.8, sh);
    // the balloon's nozzle and hoop; the barber-pole gauge
    const by = cy + 33; B.cyl(0.9, 0.6, 1.6, 0xc9a24a, x, by - 0.9, cz, { ...sh, seg: 10 }); B.add(new THREE.TorusGeometry(6.4, 0.32, 8, 40), 0xe9b94a, { p: [x, by + 6.4 * 1.1, cz], in: FAR, kind: 'shiny' });
    const gx = x + 21.5; B.cyl(1.5, 1.5, 42, CREAM, gx, GY + 29.5, ZP - 2, far); B.sph(2.2, 0xe9b94a, gx, GY + 51.5, ZP - 2, sh);
    const lamps = []; for (let k = 0; k < GOAL; k++) { const p = fw(gx, GY + 11.5 + k * 3.3, ZP - 0.3); lamps.push(st.lamp(p[0], p[1], p[2], 1.8 * K, 0)); }
    const balloon = st.mesh(new THREE.SphereGeometry(1, 24, 18), phong(c, 110), x, by, cz, { cast: true, parent: farGroup }); balloon.material.specular.set(0xffffff);
    lanes.push({ x, by, cz, lamps, balloon, at: 0, to: 0, popped: false, on: true });
  });

  /* ---- your bay: the counter, its rail, two water cannons, the awning's scallops, a prize in the corner ---- */
  B.box((X1 - X0 + 10) * K, 6, 13, RED, CX * K, GY + 3 - 0.05, 4.5); B.box((X1 - X0 + 10) * K, 20, 13, RED, CX * K, GY - 10, 4.5);
  LANE_X.forEach(x => { B.box(LANE - 3, 0.1, 10, 0xe6d9bb, x * K, 0, 3.6); B.box(3, 0.08, 1.5, 0x4c8a4f, x * K, 0.06, 0); });
  { const t = tex(1024, 64, (c, w, h) => { c.fillStyle = '#a8211a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 24; i++) star(c, (i + 0.5) * w / 24, h / 2, 15, i % 2 ? '#ffe9a8' : '#f0b429'); }, { repeat: [18, 1] });
    st.mesh(new THREE.BoxGeometry((X1 - X0 + 10) * K, 0.34, 0.5), new THREE.MeshLambertMaterial({ map: t }), CX * K, 0.17, -2.6); B.box((X1 - X0 + 10) * K, 0.08, 0.8, GOLD, CX * K, 0.38, -2.6);
    for (let x = -40; x <= 40; x += 1.3) st.bulb(x, 0.5, -2.6, 0.13); }
  for (const s of [-1, 1]) { const m = new THREE.Matrix4().makeRotationY(s * -0.08).setPosition(s * 3.5, 0, -1.7), q = { in: m, kind: 'shiny' };
    B.cyl(0.3, 0.22, 0.7, 0x8c2019, 0, 0.35, 0, q); B.sph(0.26, 0xc9a24a, 0, 0.82, 0, q); B.cyl(0.17, 0.1, 1.5, 0x2f78c8, 0, 1.05, -0.45, { ...q, r: [-1.18, 0, 0] }); B.cyl(0.1, 0.07, 0.3, 0xc9a24a, 0, 1.37, -1.16, { ...q, r: [-1.18, 0, 0] });
    B.box(0.1, 0.42, 0.14, 0x222222, 0, 0.62, 0.3, { ...q, r: [0.4, 0, 0] });
    const tank = st.mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshPhongMaterial({ color: 0xcfe6f5, transparent: true, opacity: 0.75, shininess: 120 }), s * 3.5, 1.0, -1.38); tank.scale.set(0.3, 0.36, 0.3); }
  { const VY = 7.75, VZ = -3.6; B.box(60, 1.6, 0.3, RED, 0, VY + 1.9, VZ); const sc = new THREE.CircleGeometry(1.05, 16, Math.PI, Math.PI);
    for (let k = -14; k <= 14; k++) { B.add(sc, k % 2 ? 0xf4e9d0 : 0xc63a2f, { p: [k * 2.1, VY + 1.12, VZ + 0.02] }); B.add(sc, k % 2 ? 0xf4e9d0 : 0xc63a2f, { p: [k * 2.1, VY + 1.12, VZ + 0.01], r: [0, Math.PI, 0] }); st.bulb(k * 2.1 + 1.05, VY + 1.0, VZ + 0.1, 0.26); }
    for (const x of [-10.2, 10.4]) { B.cyl(0.22, 0.22, 9, CREAM, x, 3.5, VZ); for (let k = 0; k < 9; k++) B.cyl(0.26, 0.26, 0.1, RED, x, k + 0.2, VZ); }
    plush(-9.3, 5.4, VZ + 0.3, 1.35, 0xd86aa8, 0.5, null); plush(-8.0, 6.0, VZ + 0.1, 1.0, 0x47b9c6, 0.2, null); }

  /* ---- the fairground outside ---- */
  { const wx = X1 + 210, wz = -330, wy = GY + 86; B.add(new THREE.TorusGeometry(80, 1.2, 6, 48), 0x565f78, { p: [wx, wy, wz], in: FAR }); for (let k = 0; k < 12; k++) { B.box(160, 0.8, 0.8, 0x565f78, wx, wy, wz, { ...far, r: [0, 0, k * Math.PI / 12] }); const a = k / 12 * Math.PI * 2; B.add(LOW, PC[k % 8], { p: [wx + Math.cos(a) * 80, wy + Math.sin(a) * 80 - 5, wz], s: [4.5, 4.5, 4.5], in: FAR }); }
    for (let k = 0; k < 72; k++) { const a = k / 72 * Math.PI * 2; fbulb(wx + Math.cos(a) * 80, wy + Math.sin(a) * 80, wz + 1.5, 2.6); }
    for (const [x, z, r, c] of [[X0 - 240, -260, 70, 0xc63a2f], [X0 - 330, -60, 50, 0x2f78c8], [X1 + 330, -40, 55, 0xf0b429]]) { B.cyl(r, r, r * 0.45, c, x, GY + r * 0.22, z, { ...far, seg: 12 }); B.add(new THREE.ConeGeometry(r * 1.08, r * 0.7, 12), CREAM, { p: [x, GY + r * 0.8, z], in: FAR }); for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; fbulb(x + Math.cos(a) * r * 1.05, GY + r * 0.46, z + Math.sin(a) * r * 1.05, 2.4); } }
    B.box(WW + 8, 3, 6, DRED, WX0 + WW / 2, WT + 1.5, WZ, far); for (const s of [-1, 1]) B.box(6, 3, -WZ + 16, DRED, s < 0 ? WX0 : WX0 + WW, WT + 1.5, (WZ + 12) / 2, far); }
  const warm = new THREE.PointLight(0xffb36b, 0.25, 340, 1.4); warm.position.set(28.6, 45, -52); scene.add(warm);
  st.finish();

  /* ---- the mouths: laid out for a race's sizes ---- */
  const mouths = new THREE.Group(); scene.add(mouths); let S = null; const sparks = createSparks(scene, 70), disc = new THREE.CircleGeometry(1, 56);
  const lips = phong(0xd42a22, 90), inner = new THREE.MeshLambertMaterial({ color: 0x8e1512 }), throat = new THREE.MeshBasicMaterial({ color: 0x1d0b0d }), tongue = new THREE.MeshLambertMaterial({ color: 0xe2677a }), cheek = new THREE.MeshLambertMaterial({ color: 0xf08a86 });
  function layout(setup, active = [true, true, true, true]) {
    S = setup; mouths.clear();
    setup.targets.forEach((T, i) => {
      const put = (w, h, m, dy, dz) => { const o = new THREE.Mesh(disc, m); o.scale.set(w / 2, h / 2, 1); o.position.set(T.x, T.y + dy, T.z + dz); mouths.add(o); };
      put(T.w + 4 * K, T.h + 4 * K, lips, 0, 0.06); put(T.w + 1.2 * K, T.h + 1.2 * K, inner, 0, 0.13); put(T.w, T.h, throat, 0, 0.2); put(T.w * 0.62, T.h * 0.42, tongue, -T.h * 0.27, 0.26);
      if (T.h < 11.5) for (const s of [-1, 1]) { const o = new THREE.Mesh(LOW, cheek); o.scale.set(3.6, 3.6, 0.9); o.position.set(T.x + s * (T.w / 2 + 6.5), T.y - 4, T.z - 2.2); mouths.add(o); }
      const L = lanes[i]; L.on = active[i]; L.balloon.visible = active[i] && !L.popped;
    });
  }
  const size = p => 2.3 + p * 0.36;
  return {
    ...st, groundAt: (x, z) => (S ? S.groundAt(x, z) : 0), surfaceAt: () => 'fairway', layout,
    show(race) { for (const L of lanes) { L.to = 0; } for (const r of race.racers) { const L = lanes[r.lane]; L.to = r.prog; if (r.prog < GOAL && L.popped) { L.popped = false; L.balloon.visible = L.on; } } if (!race.racers.some(r => r.prog > 0)) for (const L of lanes) { L.at = 0; L.popped = false; L.balloon.visible = L.on; } },
    hit(lane, res, gain) { const T = S.targets[lane]; if (gain > 0) sparks.burst(res.land[0], res.land[1], T.z + 1.5, 0xd9f1ff, 2.2, 16); },
    finish(lane) { const L = lanes[lane]; L.popped = true; L.balloon.visible = false; const p = fw(L.x, L.by + 7, L.cz); sparks.burst(p[0], p[1], p[2], COL[lane], 5, 40); },
    animate(clock, dt) {
      st.tick(clock); sparks.update(dt);
      for (const L of lanes) { const d = L.to - L.at; if (Math.abs(d) > 0.005) L.at += Math.sign(d) * Math.min(Math.abs(d), dt * 2.5);
        const r = size(L.at) * (1 + 0.025 * Math.sin(clock * 2.2 + L.x)); L.balloon.scale.set(r, r * 1.1, r); L.balloon.position.y = L.by + r * 1.06;
        L.lamps.forEach((k, q) => st.lampOn(k, L.on && q < Math.round(L.at))); }
    },
  };
}
