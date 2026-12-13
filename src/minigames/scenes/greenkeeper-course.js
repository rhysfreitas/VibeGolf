// Trouble Shooters, Greenkeeper's Nightmare: the course in its valley, seen from the greenkeeper's barn (global THREE).
// Ported from the grey-box Rhys approved on 12 December 2026 (tools/trouble/greenkeeper/scene.html; "I like this a
// lot"): keep it looking at least as good as that render from the tee. Shared drawing: trouble-scene.js.

import { createTroubleScene } from './trouble-scene.js';
import { local, worldOf } from '../trouble/ground.js';
import { figure } from '../trouble-logic.js';

export function createGreenkeeperCourse(container, SC) {
  const G = SC.SPOTS, c = new THREE.Color();
  return createTroubleScene(container, SC, {
    seed: 23, shelfHalf: 10.5, water: 0x6fb0d6, trail: 0x7a5236,
    // a bright morning, the sun behind your right shoulder, pale haze up the valley
    sky: {
      turbidity: 3.2, rayleigh: 1.1, mie: 0.004, mieG: 0.8, elev: 43, az: 42,
      sunColor: 0xfff0d2, sunInt: 2.1, exposure: 0.5, hemiSky: 0xeaf2fb, hemiGround: 0x7a9466, hemiInt: 0.42,
      fogColor: 0xdce8f1, fogNear: 260, fogFar: 1150, shadowBox: 190,
    },
    dome: [[-0.3, 0xd6e7f5], [0.02, 0xd6e7f5], [0.22, 0xa9cdee], [1, 0x6f9fd6]],
    // mown and striped round the greens, rough beyond, paler up the hills
    ground(x, d, y) {
      let e = 9; for (const g of G) e = Math.min(e, local(g, x, d).e);
      const mown = e < 2.3, stripe = mown && ((Math.floor((x * 0.8 + d * 0.6) / 7) & 1) === 0);
      c.setHex(mown ? (stripe ? 0x74b84c : 0x66aa42) : 0x4b8c3b);
      const hi = Math.max(0, Math.min(1, (y + 16) / 50)); c.offsetHSL(0, -0.06 * hi, 0.05 * hi - 0.02 + 0.03 * Math.sin(x * 0.21) * Math.sin(d * 0.17));
      if (y < SC.WATER + 0.5) c.setHex(0xb9b08a);
      return c;
    },
    build(ctx) {
      const { B, R, h, scene, patchGeo, liftAt, clear, frame, CAM } = ctx;
      const box = (w, hh, dp, hex, x, y, z, ry = 0, o = {}) => B.lit.add(new THREE.BoxGeometry(w, hh, dp), hex, { p: [x, y, z], r: [o.rx || 0, ry, o.rz || 0], in: o.in });

      /* ---- greens, collars, sand, flags ---- */
      for (const g of G) {
        const R0 = Math.hypot(g.x, g.d), tx = -g.x / R0, td = -g.d / R0, sx = -td, sd = tx, side = g.n % 2 ? 1 : -1;
        B.decalA.add(patchGeo(g.x, g.d, g.rx * 1.25, g.rd * 1.25, g.rot, liftAt(g.x, g.d), 0.05), 0x5a9a44);
        B.decalB.add(patchGeo(g.x, g.d, g.rx, g.rd, g.rot, liftAt(g.x, g.d, 1.8)), 0x9fe070);
        if (g.i !== SC.GOAL.spot) {
          const bx = g.x + tx * g.rd * 1.25 + sx * g.rx * 0.75 * side, bd = g.d + td * g.rd * 1.25 + sd * g.rx * 0.75 * side;
          B.decalB.add(patchGeo(bx, bd, g.rx * 0.42, g.rd * 0.36, g.rot + 0.5 * side, liftAt(bx, bd, 2), 0.16), 0xf3ead0);
          const cx = g.x - sx * g.rx * 1.3 * side, cd = g.d - sd * g.rx * 1.3 * side - td * 2;
          B.decalB.add(patchGeo(cx, cd, g.rx * 0.3, g.rd * 0.5, g.rot - 0.4 * side, liftAt(cx, cd, 2), 0.16), 0xf3ead0);
        }
        const fx = g.x + sx * g.rx * 0.35 * side - tx * g.rd * 0.3, fd = g.d + sd * g.rx * 0.35 * side - td * g.rd * 0.3, fy = h(fx, fd), fh = Math.max(3.2, R0 * 0.042);
        box(fh * 0.03, fh, fh * 0.03, 0xf4f4f0, fx, fy + fh / 2, -fd);
        B.glow.add(new THREE.PlaneGeometry(fh * 0.42, fh * 0.26), g.i === SC.GOAL.spot ? 0xd6281f : 0xf2c230, { p: [fx + fh * 0.22, fy + fh * 0.86, -fd] });
      }

      /* ---- the championship green's dressing: a grandstand, the trophy table, bunting ---- */
      {
        const I = G[SC.GOAL.spot], a = worldOf(I, 1.55, 0.75), y = h(a.x, a.d), F = frame(a.x, y, -a.d, -0.55);
        for (let k = 0; k < 4; k++) box(9, 0.7, 1.5, k % 2 ? 0xd9d4c8 : 0xc9c2b2, 0, 0.35 + k * 0.7, -k * 1.5, 0, { in: F });
        box(9.4, 0.25, 7, 0xf4f4f0, 0, 5.4, -2.4, 0, { in: F, rx: -0.12 });
        for (const s of [-1, 1]) box(0.25, 5.4, 0.25, 0x8a8f96, s * 4.5, 2.7, 0.9, 0, { in: F });
        const t = worldOf(I, -1.5, 0.3), ty = h(t.x, t.d);
        box(2.6, 1.1, 1.3, 0xf4f4f0, t.x, ty + 0.55, -t.d, 0.4);
        B.lit.add(new THREE.CylinderGeometry(0.34, 0.2, 1.1, 10), 0xe8c24a, { p: [t.x, ty + 1.65, -t.d] });
        B.lit.add(new THREE.SphereGeometry(0.42, 10, 8), 0xe8c24a, { p: [t.x, ty + 2.4, -t.d], s: [1, 0.8, 1] });
        const COLS = [0xd6281f, 0xf2c230, 0xffffff, 0x2d6fd0];
        for (let k = 0; k < 9; k++) { const p = worldOf(I, Math.cos(k / 9 * 6.28) * 1.32, Math.sin(k / 9 * 6.28) * 1.32), py = h(p.x, p.d); box(0.12, 3.4, 0.12, 0xf4f4f0, p.x, py + 1.7, -p.d); B.glow.add(new THREE.PlaneGeometry(1.2, 0.8), COLS[k % 4], { p: [p.x + 0.66, py + 3, -p.d] }); }
      }

      /* ---- trees: round crowns, kept out of the lines of sight to the greens ---- */
      const CROWN = [0x4f8f4d, 0x5a9a52, 0x468446, 0x63a35a, 0x3f7c48];
      const tree = (x, d, hh) => {
        const y = h(x, d); if (y < SC.WATER + 0.6) return;
        B.lit.add(new THREE.CylinderGeometry(hh * 0.035, hh * 0.055, hh * 0.45, 6), 0x6b5440, { p: [x, y + hh * 0.22, -d] });
        const cc = CROWN[Math.floor(R() * CROWN.length)], det = Math.hypot(x, d) < 85 ? 1 : 0;
        for (const [ox, oy, oz, r] of [[0, 0.66, 0, 0.3], [0.16, 0.56, 0.1, 0.22], [-0.17, 0.58, -0.08, 0.21], [0.03, 0.84, 0.02, 0.2]].slice(0, det ? 4 : 3)) B.lit.add(new THREE.IcosahedronGeometry(hh * r, det), cc, { p: [x + ox * hh, y + oy * hh, -d + oz * hh], r: [0, R() * 3, 0], s: [1, 0.85, 1] });
      };
      for (let i = 0; i < 760; i++) { const d = 20 + R() * 330, x = (R() - 0.5) * (170 + d * 1.1), hh = 9 + R() * 9; if (clear(x, d, hh * 0.32)) tree(x, d, hh); }
      tree(38, 127, 23); tree(52, 70, 12); tree(-58, 60, 14);

      /* ---- landmarks: the clubhouse on the far hill, a pump house, a halfway hut, the footbridge ---- */
      {
        const cx = 4, cd = 292, F = frame(cx, h(cx, cd) - 1, -cd, 0.12), W = 0xf1ece0, RF = 0x59636e;
        box(58, 11, 16, W, 0, 5.5, 0, 0, { in: F }); box(22, 15, 19, W, -22, 7.5, 2, 0, { in: F }); box(20, 13, 19, W, 24, 6.5, 2, 0, { in: F }); box(9, 26, 9, W, 3, 13, -2, 0, { in: F });
        // roofs: a three-sided prism along the building, flattened to its pitch
        const roof = (w, dp, x, yy, z, hh) => B.lit.add(new THREE.CylinderGeometry(dp * 0.72, dp * 0.72, w, 3, 1), RF, { p: [x, yy, z], r: [Math.PI, 0, Math.PI / 2], s: [hh / (dp * 0.72 * 1.5), 1, 1], in: F });
        roof(60, 16, 0, 13.2, 0, 6.5); roof(24, 19, -22, 17.4, 2, 7); roof(22, 19, 24, 15.4, 2, 7);
        B.lit.add(new THREE.ConeGeometry(7.2, 9, 4), RF, { p: [3, 30.5, -2], r: [0, Math.PI / 4, 0], in: F });
        B.glow.add(new THREE.CircleGeometry(2.6, 20), 0x2b2f35, { p: [3, 21, 2.6], in: F });
      }
      { const x = 33, d = 112, y = h(x, d); box(6, 3.4, 5, 0xe9e2d0, x, y + 1.7, -d, 0.4); B.lit.add(new THREE.ConeGeometry(5.2, 2.6, 4), 0x59636e, { p: [x, y + 4.7, -d], r: [0, 0.4 + Math.PI / 4, 0] }); }
      { const x = -33, d = 104, y = h(x, d); box(7, 3.2, 5, 0xe9e2d0, x, y + 1.6, -d, -0.5); B.lit.add(new THREE.ConeGeometry(5.6, 2.4, 4), 0x8a4a3c, { p: [x, y + 4.4, -d], r: [0, -0.5 + Math.PI / 4, 0] }); }
      { const a = [-13, 93], b = [-5, 98]; for (let i = 0; i <= 7; i++) { const t = i / 7; box(2.6, 0.3, 1.7, 0xcbb89a, a[0] + (b[0] - a[0]) * t, SC.WATER + 0.9 + Math.sin(t * Math.PI) * 1.3, -(a[1] + (b[1] - a[1]) * t), Math.atan2(b[0] - a[0], b[1] - a[1]) + Math.PI / 2); } }
      // far hills in the haze
      for (let i = 0; i < 14; i++) { const a = -1.35 + 2.7 * i / 13, r = 560 + R() * 160; B.lit.add(new THREE.IcosahedronGeometry(1, 2), 0x9db9a8, { p: [Math.sin(a) * r, -10, -Math.cos(a) * r - 60], r: [0, R() * 3, 0], s: [170 + R() * 110, 60 + R() * 70, 150] }); }

      /* ---- the greenkeeper's barn you hit from ---- */
      const RED = 0xa5402f, TRIM = 0xf3efe6, INSIDE = 0x6b4a3a, CONC = 0x8d8a84, STONE = 0x9b958a;
      box(21, 0.5, 11.2, CONC, 0, -0.25, 4.4); box(21, 2.2, 0.6, STONE, 0, -1.3, -0.95); for (const s of [-1, 1]) box(0.6, 2.2, 11.2, STONE, s * 10.3, -1.3, 4.4);
      for (let i = 0; i < 9; i++) box(0.04, 0.02, 11.2, 0x7c7973, -8 + i * 2, 0.01, 4.4);
      for (const s of [-1, 1]) {
        box(0.4, 5.6, 11, RED, s * 9.9, 2.8, 4.5);                                  // side walls
        box(0.4, 3.6, 0.4, TRIM, s * 4.6, 1.8, -0.75);                              // door posts
        box(5.2, 5.6, 0.3, RED, s * 7.3, 2.8, -0.75);                               // the front wall either side of the door
        box(3.5, 3.4, 0.16, RED, s * 6.9, 1.75, -1.05);                             // the sliding door, rolled aside, with its braces
        for (const r of [0.72, -0.72]) box(4.5, 0.18, 0.07, TRIM, s * 6.9, 1.75, -1.16, 0, { rz: r });
        box(3.6, 0.2, 0.1, TRIM, s * 6.9, 3.42, -1.16); box(3.6, 0.2, 0.1, TRIM, s * 6.9, 0.14, -1.16); box(0.2, 3.4, 0.1, TRIM, s * 5.15, 1.75, -1.16); box(0.2, 3.4, 0.1, TRIM, s * 8.65, 1.75, -1.16);
      }
      box(9.6, 0.45, 0.45, TRIM, 0, 3.72, -0.75); box(20.2, 1.7, 0.3, RED, 0, 4.8, -0.75); box(19, 0.12, 0.12, 0x2f2f2f, 0, 3.56, -1.1);   // header, gable board, door rail
      for (let i = 0; i < 7; i++) { const x = -3.6 + i * 1.2; box(0.04, 0.5, 0.04, 0x8a6f52, x, 3.25, -0.62); box(0.34, 0.05, 0.05, 0x55595e, x, 3.0, -0.62); }   // tools hung from the header
      box(20.2, 5.6, 0.4, RED, 0, 2.8, 10.0);                                       // back wall
      box(21.4, 0.25, 7.2, 0x6f757c, 0, 7.25, 1.75, 0, { rx: -0.47 }); box(21.4, 0.25, 7.2, 0x6f757c, 0, 7.25, 8.15, 0, { rx: 0.47 });   // the roof
      for (let i = 0; i < 6; i++) box(0.22, 0.3, 10.6, INSIDE, -7.5 + i * 3, 5.6, 4.6);                                               // rafters
      B.glow.add(new THREE.SphereGeometry(0.22, 10, 8), 0xffe2a0, { p: [0, 4.6, 2.5] }); box(0.03, 1.0, 0.03, 0x222222, 0, 5.2, 2.5);
      { // the mower, on your right
        const F = frame(4.25, 0, 0.5, -0.9), s = 0.85, P = (geo, hex, x, y, z, r = [0, 0, 0]) => B.lit.add(geo, hex, { p: [x * s, y * s, z * s], r, s, in: F });
        P(new THREE.BoxGeometry(2.3, 0.5, 1.25), 0x3c8a4a, 0, 0.62, 0); P(new THREE.BoxGeometry(0.9, 0.45, 1.1), 0x3c8a4a, -0.55, 1.05, 0); P(new THREE.BoxGeometry(0.6, 0.5, 0.55), 0x24262a, 0.45, 1.1, 0); P(new THREE.BoxGeometry(0.08, 0.6, 0.08), 0x24262a, 0, 1.25, 0);
        for (const [x, z, r] of [[-0.75, 0.68, 0.34], [-0.75, -0.68, 0.34], [0.75, 0.7, 0.46], [0.75, -0.7, 0.46]]) P(new THREE.CylinderGeometry(r, r, 0.3, 12), 0x1e1e1e, x, r, z, [Math.PI / 2, 0, 0]);
        P(new THREE.BoxGeometry(0.5, 0.22, 1.9), 0xd9c64a, -1.45, 0.3, 0);
      }
      for (let i = 0; i < 6; i++) { // the flag rack, on your left
        const x = -4.45 + i * 0.1, z = -0.55 + i * 0.3; box(0.05, 2.6, 0.05, 0xf4f4f0, x + 0.5, 1.3, z, 0, { rz: -0.22 });
        B.glow.add(new THREE.PlaneGeometry(0.38, 0.26), [0xd6281f, 0xf2c230, 0xffffff, 0x2d6fd0, 0xd6281f, 0xf2c230][i], { p: [x + 0.92, 2.42, z] });
      }
      box(0.3, 0.9, 2.0, INSIDE, -4.05, 0.45, 0.2);
      box(0.7, 1.0, 3.0, 0x8a6f52, 8.6, 0.5, 4.0); box(0.75, 0.08, 3.1, 0x5b4636, 8.6, 1.04, 4.0);
      B.lit.add(new THREE.TorusGeometry(0.55, 0.16, 8, 16), 0x3d8f55, { p: [-8.75, 2.3, 3.2], r: [0, Math.PI / 2, 0] });
      for (let i = 0; i < 4; i++) box(0.9, 0.28, 0.55, 0xd8c9a0, -7.6 + (i % 2) * 0.2, 0.14 + i * 0.28, 5.4, 0.1 * i);
      box(1.6, 0.04, 1.5, 0x3f8a4b, 0, 0.03, 0.3);                                  // the mat

      /* ---- the gophers: one figure a green, shown when it has one ---- */
      const M = (hex, basic) => (basic ? new THREE.MeshBasicMaterial({ color: hex, toneMapped: false, fog: false, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ color: hex, flatShading: true, roughness: 0.95 }));
      const mDirt = M(0x7a5236), mBody = M(0xb9834f), mHead = M(0xc18c56), mEye = M(0x1b1512, true), mTooth = M(0xffffff, true), mRed = M(0xe0261c, true);
      const figs = G.map(() => null);
      function gopher(i) {
        const g = new THREE.Group(), P = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = m === mDirt || m === mBody || m === mHead; g.add(o); return o; };
        P(new THREE.ConeGeometry(0.95, 0.5, 9), mDirt, 0, 0.22, 0);
        const body = new THREE.Group(); g.add(body); g.userData.body = body;
        const Q = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = m === mBody || m === mHead; body.add(o); return o; };
        Q(new THREE.CylinderGeometry(0.36, 0.42, 0.9, 10), mBody, 0, 0.75, 0); Q(new THREE.SphereGeometry(0.4, 10, 8), mHead, 0, 1.28, 0);
        for (const s of [-1, 1]) { Q(new THREE.SphereGeometry(0.12, 8, 6), mBody, s * 0.3, 1.58, 0); Q(new THREE.SphereGeometry(0.06, 8, 6), mEye, s * 0.15, 1.36, 0.36); }
        Q(new THREE.BoxGeometry(0.2, 0.2, 0.05), mTooth, 0, 1.12, 0.38);
        Q(new THREE.RingGeometry(0.26, 0.34, 24), mRed, 0, 0.78, 0.44); Q(new THREE.CircleGeometry(0.13, 20), mRed, 0, 0.78, 0.45);
        for (let k = 0; k < 4; k++) { const a = k * 1.7 + i, r = 1.4 + (k % 2) * 0.9; P(new THREE.ConeGeometry(0.3, 0.24, 7), mDirt, Math.cos(a) * r, 0.1, Math.sin(a) * r); }
        g.visible = false; scene.add(g); return g;
      }
      const shown = G.map(() => ({ stage: 0, hu: 9, hv: 9 }));

      /* ---- the fix: a mallet (whack!); the ending: the Island dug up, gophers popping up all over it ---- */
      const { fx } = ctx;
      const mallet = () => {
        const g = new THREE.Group(), P = (geo, hex, y, rz) => { const o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.25, roughness: 0.7 })); o.position.y = y; o.rotation.z = rz || 0; g.add(o); return o; };
        P(new THREE.CylinderGeometry(0.16, 0.16, 2.4, 8), 0xc9a36a, 0.6);
        P(new THREE.CylinderGeometry(0.62, 0.62, 1.5, 12), 0xd6281f, -0.8, Math.PI / 2);
        for (const s of [-1, 1]) P(new THREE.CylinderGeometry(0.66, 0.66, 0.16, 12), 0xf4efe2, -0.8, Math.PI / 2).position.x = s * 0.62;
        return g;
      };
      let end = null;
      function ending() {
        if (end) return;
        const I = G[SC.GOAL.spot], k = Math.max(2.4, Math.hypot(I.x, I.d) * 0.024) * 1.25, list = [];
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4, r = i ? 0.25 + 0.6 * Math.sqrt(i / 9) : 0, p = worldOf(I, Math.cos(a) * r, Math.sin(a) * r), y = h(p.x, p.d), g = gopher(i + 20);
          g.position.set(p.x, y, -p.d); g.scale.setScalar(k * (i ? 0.75 + 0.3 * R() : 1.25)); g.lookAt(CAM.x, y, CAM.z); g.userData.body.position.y = -1.4;
          list.push({ g, x: p.x, y, d: p.d, at: 0.2 + i * 0.36, up: false });
        }
        end = { t: 0, list };
      }
      function stepEnding(clock, dt) {
        const E = end; E.t += dt;
        for (const q of E.list) {
          if (E.t < q.at) continue;
          if (!q.up) { q.up = true; q.g.visible = true; fx.burst(q.x, q.y + 0.5, -q.d, { hex: [0x7a5236, 0x5e3f29, 0x8c6a48], n: 12, speed: 4, up: 6, grav: 13, life: 0.9, size: 0.3 }); fx.splat(q.x, q.d, 2.2 * q.g.scale.x / 2.4, 0x6b4a31, 60, 0.9); }
          const u = Math.min(1, (E.t - q.at) / 0.3); q.g.userData.body.position.y = -1.4 * (1 - u) + (u >= 1 ? 0.22 * Math.abs(Math.sin(clock * 6 + q.x)) : 0);   // up, then a little victory bounce
        }
      }
      return {
        fix: {
          mesh: mallet,
          burst: { hex: [0x7a5236, 0x5e3f29, 0x9ccb5a], n: 18, speed: 5, up: 5.5, grav: 13, life: 0.8, size: 0.28 },
          puff: { hex: [0xffe14d, 0xffffff], n: 7, speed: 4, up: 7, grav: 6, life: 0.7, size: 0.22 },                  // stars off the bonk
        },
        ending,
        aimLift: (i, st) => (st && st.spots[i] && st.spots[i].stage ? figure(SC, st, i).h : 2.5 * Math.max(1, Math.hypot(G[i].x, G[i].d) / 45)),
        sync(st) {
          st.spots.forEach((s, i) => {
            const was = shown[i]; if (was.stage === s.stage && was.hu === s.hu && was.hv === s.hv) return;
            was.stage = s.stage; was.hu = s.hu; was.hv = s.hv;
            if (!s.stage) { if (figs[i]) figs[i].visible = false; return; }
            const f = figure(SC, st, i), g = figs[i] || (figs[i] = gopher(i));
            g.visible = true; g.position.set(f.x, f.y, -f.d); g.scale.setScalar(f.k); g.lookAt(CAM.x, f.y, CAM.z); g.userData.pop = 0;
          });
        },
        animate(clock, dt) {
          if (end) stepEnding(clock, dt);
          for (const g of figs) if (g && g.visible) { g.userData.pop = Math.min(1, (g.userData.pop || 0) + dt * 3); const p = g.userData.pop; g.userData.body.position.y = -1.3 * (1 - p) + Math.sin(clock * 5 + g.position.x) * 0.03; }
        },
      };
    },
  });
}
