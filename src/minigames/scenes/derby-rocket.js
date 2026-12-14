// Carnival Derby, Lift-off: a coastal launch site at dawn, four rockets on the launch ridge and three fuel pads up
// each lane (global THREE). Ported from the mock-up in the Rocket book of 13 December 2026
// (tools/minigames/derby/rocket.html; Rhys: "this looks amazing"): keep it looking at least as good as
// tools/minigames/derby/out/rocket-mockup-tee.png. The ground steps up between the pads (derby-logic.js hAt).

import { createDerbyStage, createSparks, tex, rng } from './derby-stage.js';
import { ROCKET as R, LANE, LANE_X, COLORS, createSetup } from '../derby-logic.js';

export function createDerbyRocket(container, { ladder = null } = {}) {
  const st = createDerbyStage(container, { fog: [0xf0c9a8, 420, 2800], hemi: [0xbccbe8, 0x8a7a5e, 0.66], key: { color: 0xffd7a6, int: 0.72, pos: [282, 150, -330], target: [22, 0, -120], box: [-280, 280, 240, -220], far: 1200 }, fill: [0xdfe6ff, 0.3, [-80, 120, 160]] });
  const { scene, B } = st, rnd = rng(5), COL = COLORS.map(c => new THREE.Color(c).getHex());
  const S0 = createSetup('rocket', { ladder }), hAt = S0.hAt, GY = R.groundY, RZ = R.rocketZ, X0 = -LANE * 1.5, X1 = LANE * 2.5, CX = LANE / 2, TOP = GY + 16;
  const bas = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o }), phong = (c, sh = 60, o = {}) => new THREE.MeshPhongMaterial({ color: c, shininess: sh, specular: 0x666666, ...o });

  /* ---- sky, sun, sea ---- */
  { const t = tex(16, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#27406e'); g.addColorStop(0.45, '#5d7fb0'); g.addColorStop(0.72, '#c9b7c4'); g.addColorStop(0.88, '#f6c79a'); g.addColorStop(0.96, '#ffdcae'); g.addColorStop(1, '#ffe9c8'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    st.mesh(new THREE.SphereGeometry(3200, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), bas(0xffffff, { map: t, side: THREE.BackSide, fog: false }), CX, GY - 30, -300, { cast: false });
    const sx = CX + 520, sz = -2400, sy = GY + 150; st.mesh(new THREE.SphereGeometry(60, 20, 14), bas(0xfff3d6, { fog: false }), sx, sy, sz, { cast: false });
    const gt = tex(256, 256, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(255,236,190,0.95)'); g.addColorStop(0.3, 'rgba(255,205,150,0.4)'); g.addColorStop(1, 'rgba(255,200,150,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, fog: false, depthWrite: false, blending: THREE.AdditiveBlending })); sp.position.set(sx, sy, sz + 5); sp.scale.set(1500, 1500, 1); scene.add(sp);
    const ct = tex(512, 128, (c, w, h) => { for (let i = 0; i < 40; i++) { const x = rnd() * w, y = h * 0.2 + rnd() * h * 0.6, rw = 40 + rnd() * 120, g = c.createRadialGradient(x, y, 0, x, y, rw); g.addColorStop(0, 'rgba(255,214,190,0.5)'); g.addColorStop(1, 'rgba(255,214,190,0)'); c.save(); c.translate(0, y * 0.75); c.scale(1, 0.25); c.fillStyle = g; c.fillRect(x - rw, y - rw, 2 * rw, 2 * rw); c.restore(); } });
    for (const [x, y, s] of [[-500, 420, 1], [300, 560, 1.3], [900, 330, 0.9], [-1100, 300, 1.1]]) st.mesh(new THREE.PlaneGeometry(1400 * s, 300 * s), bas(0xffffff, { map: ct, transparent: true, depthWrite: false, fog: false }), CX + x, GY + y, -2500, { cast: false });
    const sea = st.mesh(new THREE.PlaneGeometry(9000, 3200), phong(0x6f8fae, 90, { specular: 0xffd9a8 }), CX, GY - 0.6, -2160, { cast: false }); sea.rotation.x = -Math.PI / 2; }

  /* ---- the ground: scrub, sand, lagoons, a crawlerway down each lane, stepping up to the ridge ---- */
  { const GW = 1800, GD = 900, z0 = 140, t = tex(2048, 1024, (c, w, h) => { c.fillStyle = '#8a9468'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) { c.fillStyle = ['#7d8a5c', '#96a070', '#a8a67a', '#6f7f55', '#b9b08a'][i % 5]; const x = rnd() * w, y = rnd() * h, r = 2 + rnd() * 7; c.globalAlpha = 0.5; c.beginPath(); c.ellipse(x, y, r * 1.8, r, 0, 0, 7); c.fill(); } c.globalAlpha = 1;
      const px = x => (x - (CX - GW / 2)) / GW * w, pz = z => (z0 - z) / GD * h;
      for (const [x, z, rx, rz] of [[-330, -260, 150, 46], [420, -380, 220, 60], [-560, -520, 260, 70], [360, -120, 90, 26], [-250, -610, 200, 40]]) { c.fillStyle = '#cdbf96'; c.beginPath(); c.ellipse(px(x), pz(z), rx / GW * w * 1.08, rz / GD * h * 1.2, 0.1, 0, 7); c.fill(); c.fillStyle = '#7f9fb6'; c.beginPath(); c.ellipse(px(x), pz(z), rx / GW * w, rz / GD * h, 0.1, 0, 7); c.fill(); }
      LANE_X.forEach(x => { for (const off of [-9, 9]) { c.fillStyle = '#b9ae98'; c.fillRect(px(x + off) - 3.5 / GW * w, pz(-30), 7 / GW * w, pz(RZ - 30) - pz(-30)); } c.fillStyle = '#9d9482'; c.fillRect(px(x - 5.5), pz(-30), 11 / GW * w, pz(RZ - 30) - pz(-30)); }); });
    const g = new THREE.PlaneGeometry(GW, GD, 4, 320); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setY(k, hAt(p.getZ(k) + z0 - GD / 2) - GY); g.computeVertexNormals();
    st.mesh(g, new THREE.MeshLambertMaterial({ map: t }), CX, GY, z0 - GD / 2, { cast: false });
    B.box(6000, 0.4, 700, 0x8a9468, CX, GY - 0.5, z0 - GD + 200); }

  /* ---- the rockets on the ridge, each with a service tower ---- */
  const latT = tex(128, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#b8322a'; c.lineWidth = 9; c.strokeRect(4, 0, w - 8, h); for (let k = 0; k < 4; k++) { const y0 = k * h / 4, y1 = (k + 1) * h / 4; c.beginPath(); c.moveTo(4, y0); c.lineTo(w - 4, y1); c.moveTo(w - 4, y0); c.lineTo(4, y1); c.moveTo(0, y1); c.lineTo(w, y1); c.stroke(); } });
  latT.wrapS = latT.wrapT = THREE.RepeatWrapping;
  const lattice = (w, h, x, y, z, rep) => { const t = latT.clone(); t.needsUpdate = true; t.repeat.set(1, rep); return st.mesh(new THREE.BoxGeometry(w, h, w), new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }), x, y, z); };
  const bodyTex = (i, kind, frost) => tex(512, 512, (c, w, h) => { c.fillStyle = frost ? '#eef6fb' : '#f3f1ea'; c.fillRect(0, 0, w, h);
    if (kind === 0) { for (let k = 0; k < 8; k += 2) { c.fillStyle = '#1d1d20'; c.fillRect(k * w / 8, h * 0.62, w / 8, h * 0.38); } c.fillStyle = '#1d1d20'; c.fillRect(0, h * 0.2, w, h * 0.045); }
    if (kind === 1) for (let k = 1; k < 8; k += 2) { c.fillStyle = '#1d1d20'; c.fillRect(k * w / 8, h * 0.05, w / 8, h * 0.2); }
    if (kind === 2) { c.fillStyle = '#1d1d20'; c.fillRect(0, h * 0.86, w, h * 0.14); }
    c.fillStyle = COLORS[i]; c.fillRect(0, h * 0.44, w, h * 0.1); c.fillStyle = '#fff'; c.font = 'bold 44px Arial'; c.textAlign = 'center'; for (let k = 0; k < 4; k++) c.fillText(String(i + 1), (k + 0.5) * w / 4, h * 0.525);
    if (frost) for (let k = 0; k < 260; k++) { c.fillStyle = 'rgba(255,255,255,0.75)'; c.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 10, 6 + rnd() * 34); } });
  const vapMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, depthWrite: false }), VAP = new THREE.SphereGeometry(1, 10, 8);
  const rockets = LANE_X.map((x, i) => {
    const z = RZ, by = TOP + 3, g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    B.cyl(26, 21, 3, 0xa9a493, x, TOP + 1.5, z, { seg: 8 }); B.box(22, 3, 22, 0x8f8b80, x, by + 1.5, z); B.box(9, 3.4, 34, 0x2a2a2c, x, TOP + 1.5, z + 16);
    for (const [dx, dz] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) B.box(3, 7, 3, 0x7c7870, x + dx, by + 6.5, z + dz);
    const part = (geo, mat, yy, dx = 0, dz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(dx, yy, dz); m.castShadow = true; g.add(m); return m; };
    const stages = [], lamps = [], spec = [[5.0, 36], [5.0, 25], [3.3, 18]]; let y = by + 10;
    spec.forEach(([r, h], k) => {
      const plain = new THREE.MeshPhongMaterial({ map: bodyTex(i, k, false), shininess: 40, specular: 0x444444 }), frost = new THREE.MeshPhongMaterial({ map: bodyTex(i, k, true), shininess: 70, specular: 0x777777 });
      if (k === 2) { part(new THREE.CylinderGeometry(3.3, 5.0, 5, 32), phong(0xf3f1ea, 40), y + 2.5); y += 5; }
      const body = part(new THREE.CylinderGeometry(r, r, h, 40), plain, y + h / 2);
      if (k === 0) { for (let f = 0; f < 4; f++) { const a = f * Math.PI / 2 + Math.PI / 4, fin = part(new THREE.BoxGeometry(0.5, 11, 6), new THREE.MeshLambertMaterial({ color: 0x1d1d20 }), y + 4.5, Math.cos(a) * 6.6, Math.sin(a) * 6.6); fin.rotation.y = -a; } for (const [dx, dz] of [[0, 0], [-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]]) part(new THREE.CylinderGeometry(0.9, 1.7, 4, 14), new THREE.MeshLambertMaterial({ color: 0x3a3a3e }), y - 2, dx, dz); }
      const vap = new THREE.Group(); for (let v = 0; v < 6; v++) { const a = rnd() * 6.28, m = new THREE.Mesh(VAP, vapMat); m.position.set(Math.cos(a) * (r + 1.5) - 3 - rnd() * 5, y + rnd() * h * 0.8 + 2, Math.sin(a) * (r + 1) + 2); const s = 2.2 + rnd() * 2.4; m.scale.set(s * 1.6, s * 0.8, s); vap.add(m); } vap.visible = false; g.add(vap);
      const ls = []; for (let q = 0; q < R.per; q++) ls.push(st.lamp(x + 15.2, y + h * 0.18 + q * h * 0.2, z + 5.2, 1.7, 5));
      B.box(8, 1.4, 2.2, 0xb8322a, x + 9.5, y + h * 0.7, z);
      stages.push({ body, plain, frost, vap }); lamps.push(ls); y += h;
    });
    part(new THREE.CylinderGeometry(1.2, 3.3, 6, 24), phong(0xf3f1ea, 40), y + 3); part(new THREE.CylinderGeometry(1.2, 1.2, 4.5, 16), phong(0xd9d9d9, 80), y + 8.2); part(new THREE.CylinderGeometry(0.05, 0.25, 9, 8), new THREE.MeshLambertMaterial({ color: 0x888888 }), y + 15);
    // the flame it lifts off on
    const flame = part(new THREE.ConeGeometry(5.5, 46, 20, 1, true), bas(0xffc45a, { transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }), by - 16); flame.rotation.x = Math.PI; flame.castShadow = false; flame.visible = false;
    lattice(9, 112, x + 15.5, by + 56, z, 12); B.box(11, 1.2, 11, 0x8a2620, x + 15.5, by + 112.5, z); B.cyl(0.5, 0.1, 26, 0x9a9a9a, x + 15.5, by + 126, z, { seg: 6 }); st.bulb(x + 15.5, by + 139, z, 1.6, 6);
    for (let k = 1; k < 7; k++) { B.box(10.5, 0.5, 10.5, 0x8a2620, x + 15.5, by + k * 16, z); st.bulb(x + 10.8, by + k * 16 + 1, z + 5.4, 0.8, 0); st.bulb(x + 20.2, by + k * 16 + 1, z + 5.4, 0.8, 0); }
    B.box(14, 0.7, 3, 0x9a9a9a, x + 7, by + 104, z);
    const nt = tex(128, 128, (c, w, h) => { c.fillStyle = COLORS[i]; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = 'bold 100px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), w / 2, h / 2 + 6); });
    { const n = st.mesh(new THREE.PlaneGeometry(8, 8), bas(0xffffff, { map: nt }), x - 15, TOP - 3, z + 26.5, { cast: false }); n.rotation.x = -0.45; }
    for (const s of [-1, 1]) { const cg = new THREE.CylinderGeometry(4.5, 0.6, 140, 12, 1, true); cg.translate(0, 70, 0); const b = st.mesh(cg, bas(0xfff1d0, { transparent: true, opacity: 0.035, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), x + s * 20, TOP + 1, z + 26, { cast: false }); b.rotation.z = s * 0.15; b.rotation.x = -0.2; B.box(2.4, 2, 2.4, 0x55524c, x + s * 20, TOP + 1, z + 26); st.bulb(x + s * 20, TOP + 2.4, z + 26, 1.2, 0); }
    return { g, stages, lamps, flame, x, base: by, up: 0, launching: false, on: true, shown: -1 };
  });

  /* ---- the site beyond ---- */
  { const bt = tex(256, 256, (c, w, h) => { c.fillStyle = '#d9d6cf'; c.fillRect(0, 0, w, h); c.fillStyle = '#bfbcb5'; for (let k = 0; k < 4; k++) c.fillRect(20 + k * 58, 30, 40, h - 30); c.fillStyle = '#8f8c86'; c.fillRect(0, 0, w, 22); for (let k = 0; k < 16; k++) { c.fillStyle = 'rgba(0,0,0,0.06)'; c.fillRect(0, k * 16, w, 2); } });
    st.mesh(new THREE.BoxGeometry(230, 170, 190), new THREE.MeshLambertMaterial({ map: bt }), CX - 520, GY + 85, -720); B.box(120, 70, 150, 0xcfccc5, CX - 370, GY + 35, -720); B.box(60, 26, 200, 0xc9c6bf, CX - 300, GY + 13, -640);
    const wx = CX + 330, wz = -470; B.sph(17, 0xf4f4f0, wx, GY + 70, wz, { kind: 'shiny' }); B.cyl(3, 3, 58, 0xe6e6e0, wx, GY + 29, wz); for (const [dx, dz] of [[-12, 0], [12, 0], [0, -12], [0, 12]]) B.cyl(0.9, 0.9, 60, 0xd9d9d3, wx + dx * 0.8, GY + 29, wz + dz * 0.8, { seg: 6 }); st.bulb(wx, GY + 88.5, wz, 1.6, 6);
    for (const x of [X0 - 34, CX, X1 + 34]) { lattice(4, 150, x, TOP + 75, RZ - 40, 22); st.bulb(x, TOP + 151.5, RZ - 40, 1.5, 6); }
    const LOW = new THREE.SphereGeometry(1, 7, 5);
    for (let k = 0; k < 260; k++) { const x = CX + (rnd() - 0.5) * 1500, z = -20 - rnd() * 640; if (LANE_X.some(q => Math.abs(x - q) < 24) || (z < -60 && x > X0 - 30 && x < X1 + 30)) continue; const s = 1.2 + rnd() * 2.6; B.add(LOW, [0x5f7448, 0x6f8452, 0x56693f][k % 3], { p: [x, hAt(z) + s * 0.45, z], s: [s * 1.5, s * 0.7, s * 1.3] }); }
    const ct = tex(512, 160, (c, w, h) => { c.fillStyle = '#111'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffc63a'; c.font = 'bold 118px "Courier New", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('T-00:42', w / 2, h / 2 + 6); });
    B.box(44, 14, 1.6, 0x222222, 152, GY + 17, -150); st.mesh(new THREE.PlaneGeometry(42, 13), bas(0xffffff, { map: ct }), 152, GY + 17, -149.1, { cast: false }); for (const dx of [-16, 16]) B.cyl(0.6, 0.6, 10, 0x555555, 152 + dx, GY + 5, -150, { seg: 6 }); }

  /* ---- your bay: the blockhouse roof, a striped parapet, a tracking dish ---- */
  B.box(X1 - X0 + 30, 14, 24, 0xbdb8ac, CX, GY + 7 - 0.05, 10.1); B.box(X1 - X0 + 30, 0.4, 24, 0xd6d1c4, CX, -0.2, 10.1);
  for (let k = 0; k < 9; k++) B.box(3, 5, 0.6, 0x2c3a44, X0 - 6 + k * ((X1 - X0 + 12) / 8), GY + 8, -2.0);
  LANE_X.forEach(x => B.box(3, 0.08, 1.5, 0x4c8a4f, x, 0.06, 0));
  { const t = tex(512, 32, (c, w, h) => { c.fillStyle = '#f2c230'; c.fillRect(0, 0, w, h); c.fillStyle = '#26262a'; for (let k = -2; k < 34; k++) { c.beginPath(); c.moveTo(k * 32, h); c.lineTo(k * 32 + 16, h); c.lineTo(k * 32 + 32, 0); c.lineTo(k * 32 + 16, 0); c.closePath(); c.fill(); } }, { repeat: [40, 1] });
    st.mesh(new THREE.BoxGeometry(X1 - X0 + 30, 0.2, 0.4), new THREE.MeshLambertMaterial({ map: t }), CX, 0.1, -1.7); for (let x = X0 - 12; x <= X1 + 12; x += 4) st.bulb(x, 0.3, -1.7, 0.08, 6); }
  { const m = new THREE.Matrix4().makeRotationY(0.35).scale(new THREE.Vector3(0.62, 0.62, 0.62)).setPosition(-8.9, 0, -1.0), q = { in: m, kind: 'shiny' };
    B.cyl(0.4, 0.28, 2.2, 0xdcdcd6, 0, 1.1, 0, q); B.sph(0.12, 0x444444, 0, 3.35, -1.42, q); B.cyl(0.03, 0.03, 1.5, 0x888888, 0, 3.05, -0.75, { ...q, r: [1.15, 0, 0] });
    const d = st.mesh(new THREE.SphereGeometry(1.5, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), new THREE.MeshPhongMaterial({ color: 0xf2f2ee, side: THREE.DoubleSide, shininess: 50 }), -8.9 - 0.07, 2.9 * 0.62, -1.0 - 0.12); d.scale.set(0.62, 0.34, 0.62); d.rotation.set(Math.PI * 0.62, 0.35, 0, 'YXZ'); }
  st.finish();

  /* ---- the pads and their fuel spheres: laid out for a race's sizes ---- */
  const pads = new THREE.Group(); scene.add(pads); let S = S0; const sparks = createSparks(scene, 70), cache = {}, cells = [];
  const padTex = (i, s, state) => (cache[`${i}${s}${state}`] = cache[`${i}${s}${state}`] || tex(256, 256, (c, w, h) => { const m = w / 2;
    for (let k = 0; k < 36; k++) { c.fillStyle = k % 2 ? '#f2c230' : '#26262a'; c.beginPath(); c.moveTo(m, m); c.arc(m, m, m - 1, k * Math.PI / 18, (k + 1) * Math.PI / 18); c.closePath(); c.fill(); }
    c.fillStyle = state === 'wait' ? '#aaa69d' : '#d7d3ca'; c.beginPath(); c.arc(m, m, m * 0.86, 0, 7); c.fill();
    c.strokeStyle = 'rgba(60,60,60,0.25)'; c.lineWidth = 1; for (let k = -4; k <= 4; k++) { c.beginPath(); c.moveTo(m + k * 26, 0); c.lineTo(m + k * 26, h); c.stroke(); c.beginPath(); c.moveTo(0, m + k * 26); c.lineTo(w, m + k * 26); c.stroke(); }
    c.lineWidth = 5; c.strokeStyle = state === 'wait' ? '#8d8a84' : COLORS[i]; c.beginPath(); c.arc(m, m, m * 0.8, 0, 7); c.stroke();
    c.fillStyle = state === 'wait' ? '#8f8b84' : state === 'done' ? '#4d9a63' : COLORS[i]; c.beginPath(); c.arc(m, m, m * R.core, 0, 7); c.fill(); c.lineWidth = 3; c.strokeStyle = '#fff'; c.beginPath(); c.arc(m, m, m * R.core, 0, 7); c.stroke();
    c.fillStyle = '#fff'; c.font = 'bold 76px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(state === 'done' ? '✓' : String(s + 1), m, m + 4); }));
  const drumMat = new THREE.MeshLambertMaterial({ color: 0xa9a493 }), tankMat = phong(0xf4f4f0, 70), legMat = new THREE.MeshLambertMaterial({ color: 0x8f8f8f }), TANK = new THREE.SphereGeometry(4.2, 20, 14);
  // the ring of lights round each lane's live pad: one points draw a lane, moved when the stage changes
  const dotT = tex(32, 32, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  const rings = LANE_X.map((x, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(28 * 3), 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ map: dotT, color: new THREE.Color(COL[i]).lerp(new THREE.Color(0xffffff), 0.55), size: 2.6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; m.visible = false; scene.add(m); return m; });
  function ringAt(i, P) { const m = rings[i]; if (!P) { m.visible = false; return; } const p = m.geometry.attributes.position; for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2, dx = Math.cos(a) * P.r * 0.96, dz = Math.sin(a) * P.r * 0.96; p.setXYZ(k, P.x + dx, P.y + 0.5 - dz * P.sl, P.z + dz); } p.needsUpdate = true; m.visible = true; }
  function layout(setup, active = [true, true, true, true]) {
    S = setup; pads.traverse(o => { if (o.geometry && o.geometry !== TANK) o.geometry.dispose(); }); pads.clear(); cells.length = 0;
    setup.pads.forEach((lane, i) => { const row = []; lane.forEach((P, s) => {
      const g = new THREE.CylinderGeometry(P.r * 1.05, P.r * 1.12, 1, 48, 1), p = g.attributes.position, lo = setup.hAt(P.z + P.r * 1.1) - 1; for (let k = 0; k < p.count; k++) p.setY(k, p.getY(k) > 0 ? P.y - 0.05 - p.getZ(k) * P.sl : lo); g.computeVertexNormals();
      const drum = new THREE.Mesh(g, drumMat); drum.position.set(P.x, 0, P.z); drum.castShadow = drum.receiveShadow = true; pads.add(drum);
      const top = new THREE.Mesh(new THREE.CircleGeometry(P.r, 56), new THREE.MeshLambertMaterial({ map: padTex(i, s, 'wait'), transparent: true })); top.position.set(P.x, P.y + 0.06, P.z); top.rotation.x = -Math.PI / 2 + Math.atan(P.sl); top.receiveShadow = true; pads.add(top);
      const G0 = setup.hAt(P.z - 2), tx = P.x + (i % 2 ? -1 : 1) * (P.r + 7.5), tank = new THREE.Mesh(TANK, tankMat); tank.position.set(tx, G0 + 6.2, P.z - 2); tank.castShadow = true; pads.add(tank);
      for (const [dx, dz] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 6, 6), legMat); l.position.set(tx + dx, G0 + 3, P.z - 2 + dz); pads.add(l); }
      const band = new THREE.Mesh(new THREE.TorusGeometry(4.25, 0.22, 6, 24), new THREE.MeshLambertMaterial({ color: active[i] ? COL[i] : 0x9a9a9a })); band.position.copy(tank.position); band.rotation.x = Math.PI / 2; pads.add(band);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(P.r * R.core, P.r * R.core, 26, 20, 1, true), bas(COL[i], { transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); beam.position.set(P.x, P.y + 13, P.z); beam.visible = false; pads.add(beam);
      row.push({ P, top, beam, state: 'wait' }); });
      cells.push(row); rockets[i].on = active[i]; rockets[i].shown = -1; });
  }
  function padState(i, s, state) { const c = cells[i][s]; if (c.state === state) return; c.state = state; c.top.material.map = padTex(i, s, state); c.top.material.needsUpdate = true; c.beam.visible = state === 'live'; }
  const racers = [null, null, null, null];
  return {
    ...st, groundAt: (x, z) => S.groundAt(x, z), surfaceAt: () => 'fairway', layout,
    show(race) {
      racers.fill(null); for (const r of race.racers) racers[r.lane] = r;
      rockets.forEach((K, i) => {
        const r = racers[i], stage = r ? (r.done ? 3 : r.stage) : -1, pumps = r ? r.pumps : 0;
        if (r && !r.done && K.up > 0 && r.prog === 0) { K.up = 0; K.launching = false; K.g.position.y = 0; K.flame.visible = false; }
        for (let s = 0; s < 3; s++) { padState(i, s, !r ? 'wait' : s < stage ? 'done' : s === stage ? 'live' : 'wait'); const full = !!r && s < stage; K.stages[s].body.material = full ? K.stages[s].frost : K.stages[s].plain; K.stages[s].vap.visible = full;
          K.lamps[s].forEach((k, q) => st.lampOn(k, !!r && (s < stage || (s === stage && q < pumps)))); }
        ringAt(i, r && stage < 3 ? cells[i][stage].P : null);
      });
    },
    hit(lane, res, gain) { if (gain > 0) sparks.burst(res.land[0], res.land[1] + 0.6, res.land[2], gain === 2 ? 0xffd45a : 0xffffff, 1.6 + gain * 0.6, 10 + gain * 4); },
    finish(lane) { const K = rockets[lane]; K.launching = true; K.flame.visible = true; sparks.burst(K.x, K.base + 4, RZ + 8, 0xffc45a, 5, 34); },
    animate(clock, dt) {
      st.tick(clock); sparks.update(dt);
      for (const K of rockets) { if (K.launching) { K.up += dt; K.g.position.y = 9 * K.up * K.up; K.flame.scale.set(1 + 0.12 * Math.sin(clock * 40), 1 + 0.2 * Math.sin(clock * 31), 1 + 0.12 * Math.cos(clock * 37)); } }
      for (const row of cells) for (const c of row) if (c.beam.visible) c.beam.material.opacity = 0.08 + 0.05 * Math.sin(clock * 3);
      rings.forEach((m, i) => { m.material.opacity = 0.75 + 0.25 * Math.sin(clock * 5 + i); });
    },
  };
}
