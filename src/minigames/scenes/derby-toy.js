// Carnival Derby, the toy Derby: a tabletop tin derby game at giant size on a games table (global THREE).
// Ported from the grey-box Rhys approved on 13 December 2026 (tools/minigames/derby/scene.html; "I like this quite a
// bit, looks really good"): keep it looking at least as good as tools/minigames/derby/out/derby-greybox-tee.png.

import { createDerbyStage, createSparks, tex, rng } from './derby-stage.js';
import { DERBY as D, LANE, LANE_X, COLORS, GOAL, derbyY } from '../derby-logic.js';

export function createDerbyToy(container) {
  const st = createDerbyStage(container, { fog: [0xe9e4dc, 500, 2600], hemi: [0xfff4e2, 0x8a7f70, 0.62], key: { color: 0xfff0d6, int: 0.62, pos: [-138, 520, 60], target: [22, 0, -140], box: [-420, 420, 420, -420] } });
  const { scene, B } = st, rnd = rng(11), COL = COLORS.map(c => new THREE.Color(c).getHex());
  scene.background = new THREE.Color(0xe9e4dc);
  const X0 = -LANE * 1.5, X1 = LANE * 2.5, CX = LANE / 2, ZB = D.backZ, TY = D.tableY, PY = D.playY, RAMP = D.rampZ, SL = D.slope, ANG = Math.atan(SL), RED = 0xa8281f, CREAM = 0xe9dfc4;
  const gy = derbyY, bas = c => new THREE.MeshBasicMaterial({ color: c });
  const label = (txt, w, h, x, y, z, { bg = '#b3261e', fg = '#fff5d6', font = 'bold 150px Georgia', rx = 0 } = {}) => {
    const t = tex(1024, Math.round(1024 * h / w), (c, cw, ch) => { c.fillStyle = bg; c.fillRect(0, 0, cw, ch); c.fillStyle = fg; c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, cw / 2, ch / 2); });
    const o = st.mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t }), x, y, z, { cast: false }); o.rotation.x = rx; return o;
  };

  /* ---- the games table and the room ---- */
  B.box(1500, 6, 1150, 0x2f6b4a, CX + 40, TY - 3, -330);
  for (const [w, d, x, z] of [[1560, 36, CX + 40, -923], [1560, 36, CX + 40, 263], [36, 1150, CX - 728, -330], [36, 1150, CX + 808, -330]]) B.box(w, 16, d, 0x7a5236, x, TY + 2, z);
  const FY = -190;
  B.box(3600, 4, 3600, 0xb89a78, CX, FY, -700); B.box(3600, 1100, 10, 0xd9cdbd, CX, FY + 550, -1500);
  B.box(10, 1100, 3600, 0xd2c6b6, CX - 1300, FY + 550, -700); B.box(10, 1100, 3600, 0xd2c6b6, CX + 1500, FY + 550, -700);
  { const z = -1492, y = 250, x = CX - 800; B.box(170, 170, 6, 0x5b3d2a, x, y, z); for (const [r, c, k] of [[56, 0x222222, 0], [46, 0xd8c9a0, 1], [30, 0x2c2c2c, 2], [27, 0xd8c9a0, 3], [9, 0x3f8f55, 4], [4, 0xc8372d, 5]]) B.cyl(r, r, 2, c, x, y, z + 5 + k * 0.6, { r: [Math.PI / 2, 0, 0], seg: 28 });
    B.box(84, 170, 5, 0x6b4a34, x - 127, y, z + 30, { r: [0, 0.5, 0] }); B.box(84, 170, 5, 0x6b4a34, x + 127, y, z + 30, { r: [0, -0.5, 0] }); }
  { const x = CX + 1080; B.box(330, 300, 6, 0xf6f9fb, x, 270, -1493); for (const dx of [-165, 0, 165]) B.box(10, 300, 10, 0xffffff, x + dx, 270, -1490); for (const y of [118, 270, 422]) B.box(350, 10, 12, 0xffffff, x, y, -1489); }
  B.box(230, 8, 40, 0x6b4a34, CX - 1150, 300, -1478); for (let i = 0; i < 4; i++) B.cyl(10, 14, 34 + i * 6, 0xd9b648, CX - 1225 + i * 50, 320 + i * 3, -1478, { seg: 10 });
  { const g = new THREE.ConeGeometry(190, 110, 28, 1, true); st.mesh(g, new THREE.MeshLambertMaterial({ color: 0x3d6b52, side: THREE.DoubleSide }), CX + 40, 560, -330, { cast: false }); }

  /* ---- on the table round the toy ---- */
  const chips = (x, z, n, c) => { for (let i = 0; i < n; i++) B.cyl(5, 5, 0.75, i % 2 ? 0xf2eee4 : c, x + (rnd() - 0.5) * 0.8, TY + 0.4 + i * 0.8, z + (rnd() - 0.5) * 0.8, { seg: 18 }); };
  chips(-98, -62, 22, 0xc8372d); chips(-110, -74, 14, 0x2f6fb5); chips(-88, -78, 30, 0x222222); chips(-124, -58, 9, 0x3f8f55);
  chips(152, -118, 26, 0x2f6fb5); chips(166, -104, 16, 0xc8372d); chips(140, -134, 34, 0x3f8f55); chips(-150, -250, 38, 0xc8372d); chips(-166, -236, 24, 0x222222);
  for (const [x, z, ry, c] of [[-84, -22, 0.4, 0xf4efe6], [-91, -30, 1.1, 0xc8372d], [138, -40, 0.9, 0xf4efe6]]) B.box(4.2, 4.2, 4.2, c, x, TY + 2.1, z, { r: [0, ry, 0] });
  const glass = new THREE.MeshLambertMaterial({ color: 0xcfe3ea, transparent: true, opacity: 0.45, side: THREE.DoubleSide });
  st.mesh(new THREE.CylinderGeometry(11, 9, 34, 28, 1, true), glass, -140, TY + 17, -128); B.cyl(9, 10, 10, 0xc98a3a, -140, TY + 5.5, -128, { seg: 24 });
  st.mesh(new THREE.CylinderGeometry(11, 9, 34, 28, 1, true), glass, 230, TY + 17, -262);
  B.cyl(10, 10, 46, 0x355e3a, -148, TY + 23, -222, { seg: 24 }); B.cyl(10, 4, 10, 0x355e3a, -148, TY + 51, -222, { seg: 24 }); B.cyl(3.6, 3.6, 22, 0x355e3a, -148, TY + 66, -222); B.cyl(4, 4, 3, 0xd9b648, -148, TY + 78, -222);
  label('ALE', 16, 12, -147.9, TY + 26, -211.9, { bg: '#f2e7c8', fg: '#7a2a1e', font: 'bold 220px Georgia' });
  for (let i = 0; i < 5; i++) B.box(16, 0.3, 22, i % 2 ? 0xf7f3ea : 0xfbf8f1, 206 + i * 5, TY + 0.3 + i * 0.32, -176 + i * 2, { r: [0, -0.5 + i * 0.22, 0] });
  const pair = (x, y, z) => { B.box(16, 0.4, 22, 0xf7f3ea, x - 4.6, y + 10.4, z, { r: [0, 0, 1.13] }); B.box(16, 0.4, 22, 0xf7f3ea, x + 4.6, y + 10.4, z, { r: [0, 0, -1.13] }); };
  for (let l = 0; l < 3; l++) for (let i = 0; i < 3 - l; i++) { pair(-150 + i * 18.6 + l * 9.3, TY + l * 20.6, -372); if (i < 2 - l) B.box(20, 0.4, 22, 0xfbf8f1, -140.7 + i * 18.6 + l * 9.3, TY + 20.3 + l * 20.6, -372); }
  for (const [x, z, c] of [[256, -420, 0xf4efe6], [300, -446, 0x222222], [210, -470, 0xe0a92a], [-262, -430, 0xc8372d]]) B.sph(7.1, c, x, TY + 7.1, z, { kind: 'shiny' });
  B.cyl(3.4, 1.6, 640, 0xc49a5c, CX + 60, TY + 3.4, -520, { r: [0, 0.18, Math.PI / 2, 'YXZ'], seg: 10 });

  /* ---- the toy: tray, lanes, rails, yard lines ---- */
  B.box(X1 - X0 + 10, PY - TY - 0.4, 10 - ZB + 20, RED, (X0 + X1) / 2, (TY + PY - 0.4) / 2, ZB / 2);
  { const g = new THREE.BufferGeometry(), v = []; for (const x of [X0 - 5, X1 + 5]) v.push(x, TY, RAMP, x, PY - 0.4, RAMP, x, gy(ZB) - 0.4, ZB - 12, x, TY, RAMP, x, gy(ZB) - 0.4, ZB - 12, x, TY, ZB - 12);
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); st.mesh(g, new THREE.MeshLambertMaterial({ color: RED, side: THREE.DoubleSide })); }
  const strip = (x, w, h, c, yo = 0) => { B.box(w, h, -2 - RAMP, c, x, PY + yo + h / 2, (-2 + RAMP) / 2); const Ln = (RAMP - ZB) / Math.cos(ANG), zc = (RAMP + ZB) / 2; B.box(w, h, Ln, c, x, gy(zc) + yo + h / 2 * Math.cos(ANG), zc, { r: [ANG, 0, 0] }); };
  for (let i = 0; i < 4; i++) strip(LANE_X[i], LANE - 1.6, 0.4, i % 2 ? 0xa9c4a3 : 0x9dbb98, -0.4);
  for (let i = 0; i <= 4; i++) strip(X0 + i * LANE, 1.6, i % 4 ? 2.4 : 5, i % 4 ? CREAM : RED);
  for (const yd of [50, 75, 100, 125, 150, 175]) { const z = -yd * 0.9144; B.box(X1 - X0 - 2, 0.06, 0.9, 0xf4f1e6, (X0 + X1) / 2, gy(z) + 0.05, z, { r: [z < RAMP ? ANG : 0, 0, 0], kind: 'glow' }); }
  for (const yd of [50, 100, 150]) { const z = -yd * 0.9144 - 2.6; label(String(yd), 7, 3.2, X0 + LANE - 4.4, gy(z) + 0.08, z, { bg: '#9dbb98', fg: '#f4f1e6', rx: -Math.PI / 2 + (z < RAMP ? ANG : 0), font: 'bold 300px Arial' }); }
  // your bay and the others: a deck over the playfield, low side rails, posts with a bulb
  B.box(X1 - X0 + 10, -TY, 12, RED, (X0 + X1) / 2, TY / 2 - 0.05, 4);
  LANE_X.forEach((x, i) => { B.box(LANE - 3, 0.1, 9, 0xdcd3ba, x, 0, 3.4); B.box(3, 0.08, 1.5, 0x4c8a4f, x, 0.06, 0); label(String(i + 1), 3.4, 3.4, x - 12, 0.12, -0.2, { bg: COLORS[i], rx: -Math.PI / 2, font: 'bold 620px Georgia' }); });
  for (let i = 0; i <= 4; i++) { const x = X0 + i * LANE; B.box(1.2, 1.1, 10, i % 4 ? CREAM : RED, x, 0.55, 3.4); B.cyl(0.5, 0.5, 5.2, CREAM, x, 2.6, -2.6); st.bulb(x, 5.6, -2.6, 1.5); }
  { const kx = X1 + 6; B.cyl(1.6, 1.6, 16, 0xb9b2a2, kx + 6, PY + 2, -60, { r: [0, 0, Math.PI / 2] }); const k = st.mesh(new THREE.TorusGeometry(9, 2, 10, 24), new THREE.MeshLambertMaterial({ color: 0xb9b2a2 }), kx + 17, PY + 2, -60); k.rotation.y = Math.PI / 2; k.scale.set(1, 1.5, 1); }

  /* ---- the back: a tin apron, then the board ---- */
  const EY = gy(ZB);
  { const m = st.mesh(new THREE.CylinderGeometry(7, 7, X1 - X0, 16, 1, true, Math.PI, Math.PI / 2), new THREE.MeshLambertMaterial({ color: RED, side: THREE.DoubleSide }), (X0 + X1) / 2, EY + 7, ZB + 7); m.rotation.z = Math.PI / 2; }
  const BZ = ZB - 2, BW = X1 - X0 + 12, BY0 = EY + 9, ROW = 10, BH = 4 * ROW + 15;
  B.box(BW, BH + BY0 - TY, 6, RED, (X0 + X1) / 2, (BY0 + BH + TY) / 2, BZ - 3.2); B.box(BW - 6, 4 * ROW + 2, 1, 0xe6dcc0, (X0 + X1) / 2, BY0 + 2 * ROW, BZ + 0.2);
  label('D E R B Y', 96, 10, (X0 + X1) / 2, BY0 + 4 * ROW + 8, BZ + 0.4, { bg: '#8f1f18' });
  for (let x = X0 - 2; x <= X1 + 2; x += 6) st.bulb(x, BY0 + 4 * ROW + 14, BZ + 0.8, 1.8);
  const TX0 = X0 + 16, TX1 = X1 - 14, SP = (TX1 - TX0) / GOAL, horses = [];
  for (let i = 0; i < 4; i++) {
    const y = BY0 + (3 - i) * ROW; B.box(TX1 - TX0 + 8, 0.7, 1.6, 0x8a7a62, (TX0 + TX1) / 2, y + 1, BZ + 1);
    label(String(i + 1), 7, 7, X0 + 5, y + ROW / 2, BZ + 0.9, { bg: COLORS[i], font: 'bold 620px Georgia' });
    for (let k = 0; k <= GOAL; k++) B.box(0.5, k % 3 ? 1.4 : 2.6, 0.4, 0x5c5346, TX0 + k * SP, y + (k % 3 ? 2 : 2.6), BZ + 0.8);
    const g = new THREE.Group(), part = (w, h, d, x, yy, rz = 0, col = 0x6b4a34) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: col })); o.position.set(x, yy, 0); o.rotation.z = rz; o.castShadow = true; g.add(o); return o; };
    part(7, 3, 1.6, 0, 5.2); part(1.6, 4.2, 1.5, 3.6, 7.4, -0.6); part(3.2, 1.5, 1.5, 5.4, 8.9, -0.25);
    const legs = [part(0.8, 3.4, 1.2, -2.6, 2.6, 0.35), part(0.8, 3.4, 1.2, 2.4, 2.6, -0.4), part(0.8, 3, 1.2, -1.6, 2.6, -0.3), part(0.8, 3, 1.2, 3.2, 2.9, 0.5)];
    part(0.7, 3, 0.8, -4, 5.6, 0.9, 0x2c2218); part(2.6, 2.4, 1.9, 0.3, 7.6, 0, COL[i]); part(1.3, 1.3, 1.5, 1, 9.3, 0, 0xf3d9b8);
    g.scale.setScalar(0.82); g.position.set(TX0 - 3, y + 1, BZ + 3); scene.add(g);
    horses.push({ g, legs, y: y + 1, at: 0, to: 0, on: true });
  }
  for (let i = 0; i < 8; i++) B.box(1.5, (4 * ROW + 2) / 8, 1.5, i % 2 ? 0xffffff : 0x222222, TX1, BY0 - 1 + (i + 0.5) * (4 * ROW + 2) / 8, BZ + 1.6);
  label('FINISH', 16, 3.4, TX1 - 4, BY0 + 4 * ROW + 3.2, BZ + 1, { bg: '#222', font: 'bold 190px Arial' });
  st.finish();

  /* ---- the rings: laid out for a race's sizes ---- */
  const rings = new THREE.Group(); scene.add(rings); let S = null; const sparks = createSparks(scene);
  function layout(setup, active = [true, true, true, true]) {
    S = setup; while (rings.children.length) { const c = rings.children.pop(); c.geometry.dispose(); }
    setup.targets.forEach((T, i) => {
      const dim = !active[i], disc = (rr, c, y) => { const g = new THREE.CircleGeometry(rr, 56); g.rotateX(-Math.PI / 2); const o = new THREE.Mesh(g, bas(c)); o.position.set(T.x, T.y + y, T.z); o.rotation.x = ANG; rings.add(o); };
      const c = dim ? 0xb9c4b4 : COL[i];
      disc(T.r, c, 0.1); disc(T.r * 0.955, dim ? 0xdde5d8 : 0xf7f2e2, 0.16); disc(T.r * D.inner, c, 0.22); disc(T.r * D.dot, dim ? 0xcfd6ca : 0xf4c93b, 0.28);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 8, 8), bas(0xffffff)); pole.position.set(T.x, T.y + 4, T.z); rings.add(pole);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.3, 0.12), bas(c)); flag.position.set(T.x + 1.9, T.y + 6.8, T.z); rings.add(flag);
      horses[i].on = active[i]; horses[i].g.visible = active[i];
    });
  }
  const laneOf = r => r.lane;
  return {
    ...st, groundAt: (x, z) => (S ? S.groundAt(x, z) : 0), surfaceAt: () => 'fairway', layout,
    show(race) { for (const r of race.racers) horses[laneOf(r)].to = r.prog; },
    hit(lane, res, gain) { if (gain > 0 && res.land) sparks.burst(res.land[0], res.land[1] + 0.5, res.land[2], gain === 3 ? 0xffd45a : 0xffffff, 1.4 + gain * 0.5, 9 + gain * 3); },
    finish(lane) { const h = horses[lane]; sparks.burst(h.g.position.x, h.y + 6, BZ + 6, 0xffd45a, 3, 22); },
    animate(clock, dt) {
      st.tick(clock); sparks.update(dt);
      for (const h of horses) { const d = h.to - h.at, mv = Math.abs(d) > 0.01; if (mv) h.at += Math.sign(d) * Math.min(Math.abs(d), dt * 2.2);
        h.g.position.x = TX0 - 3 + h.at * SP; h.g.position.y = h.y + (mv ? Math.abs(Math.sin(clock * 11)) * 1.1 : 0); h.g.rotation.z = mv ? Math.sin(clock * 11) * 0.09 : 0;
        h.legs.forEach((l, k) => { l.rotation.z = [0.35, -0.4, -0.3, 0.5][k] + (mv ? Math.sin(clock * 22 + k * 1.6) * 0.5 : 0); }); }
    },
  };
}
