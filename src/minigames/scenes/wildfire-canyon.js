// Trouble Shooters, Wildfire: a canyon town with fire on every side, seen from a helipad on the ridge (global THREE).
// Ported from the grey-box Rhys asked for and reviewed on 12 December 2026 (tools/trouble/wildfire/scene.html): keep
// it looking at least as good as that render from the tee. Shared drawing: trouble-scene.js.

import { createTroubleScene, makeBatch } from './trouble-scene.js';
import { worldOf } from '../trouble/ground.js';

export function createWildfireCanyon(container, SC) {
  const Z = SC.SPOTS, c = new THREE.Color(), h = SC.heightAt;
  return createTroubleScene(container, SC, {
    seed: 37, shelfHalf: 12, water: 0x5f9fc4, trail: 0x2e2622,
    // late afternoon through smoke, the sun low on your left
    sky: {
      turbidity: 9, rayleigh: 1.4, mie: 0.012, mieG: 0.86, elev: 27, az: 306,
      sunColor: 0xffd9a0, sunInt: 2.5, exposure: 0.6, hemiSky: 0xfbe6c4, hemiGround: 0x9a8456, hemiInt: 0.5,
      fogColor: 0xeed6b4, fogNear: 230, fogFar: 1000, shadowBox: 200,
    },
    dome: [[-0.3, 0xf3dfc2], [0.02, 0xf3dfc2], [0.3, 0xecd9bd], [1, 0xd6cbb8]],
    // dry grass, darker brush in the folds, rock where it is steep
    ground(x, d, y) {
      const sl = Math.hypot(h(x + 2, d) - h(x - 2, d), h(x, d + 2) - h(x, d - 2)) / 4, n = Math.sin(x * 0.09 + d * 0.05) * Math.sin(x * 0.031 - d * 0.07);
      c.setHex(sl > 0.62 ? 0xb39a7c : n > 0.35 ? 0xa9a25c : 0xd2b566);
      c.offsetHSL(0, 0, 0.035 * Math.sin(x * 0.21) * Math.sin(d * 0.17) + 0.04 * Math.max(0, Math.min(1, (y + 24) / 70)));
      if (y < SC.WATER + 0.5) c.setHex(0xbfae8a);
      return c;
    },
    build(ctx) {
      const { B, R, scene, patchGeo, ribbonGeo, liftAt, clear, frame, CAM } = ctx;
      const box = (w, hh, dp, hex, x, y, z, ry = 0, o = {}) => B.lit.add(new THREE.BoxGeometry(w, hh, dp), hex, { p: [x, y, z], r: [o.rx || 0, ry, o.rz || 0], in: o.in });
      const add = (geo, hex, x, y, z, ry = 0, o = {}) => B.lit.add(geo, hex, { p: [x, y, z], r: [o.rx || 0, ry, o.rz || 0], s: o.s, in: o.in });

      /* ---- roads, then the sectors' quiet outlines ---- */
      B.decalA.add(ribbonGeo([[-95, 118], [-60, 120], [-30, 126], [-8, 130], [14, 128], [30, 124], [58, 114], [90, 120]], 3.2, 0.2), 0xbfb3a0);
      B.decalA.add(ribbonGeo([[-8, 130], [-6, 148], [-2, 160]], 2.6, 0.22), 0xbfb3a0);
      B.decalA.add(ribbonGeo([[10, 128], [20, 100], [14, 70], [17, 58]], 2.2, 0.2), 0xc9bda8);
      B.decalA.add(ribbonGeo([[-30, 126], [-40, 104], [-52, 94]], 2.2, 0.2), 0xc9bda8);
      for (const z of Z) B.decalA.add(patchGeo(z.x, z.d, z.rx, z.rd, z.rot, liftAt(z.x, z.d, 1.4), 0.04), 0xe6d48e);

      /* ---- the air-attack beacon: a bullseye pad on a far shelf, a mast with a bullseye, the tanker beside it ---- */
      const b = SC.BEACON, bD = Math.hypot(b.x, b.d), mx = b.x + 11, md = b.d + 5, my = h(mx, md);
      for (const [f, hex, k] of [[1, 0xffffff, 3], [0.68, 0xd6281f, 3.6], [0.34, 0xffffff, 4.2]]) B.glow.add(patchGeo(b.x, b.d, b.rx * f, b.rd * f, 0, liftAt(b.x, b.d, k)), hex);
      for (let i = 0; i < 6; i++) box(0.7, 3, 0.7, i % 2 ? 0xf4f4f0 : 0xd6281f, mx, my + 1.5 + i * 3, -md);
      const bull = new THREE.Group(); bull.position.set(mx, my + 14.5, -md); bull.lookAt(CAM.x, my + 14.5, CAM.z); scene.add(bull);
      const bullMats = [];
      for (const [r, hex, zz] of [[5.2, 0xffffff, 0], [3.6, 0xd6281f, 0.05], [1.9, 0xffffff, 0.1], [0.8, 0xd6281f, 0.15]]) { const m = new THREE.MeshBasicMaterial({ color: hex, fog: false, toneMapped: false, side: THREE.DoubleSide }); m.userData.on = new THREE.Color(hex); bullMats.push(m); const o = new THREE.Mesh(new THREE.CircleGeometry(r, 28), m); o.position.z = zz; bull.add(o); }
      // the tanker: parked by the beacon; it flies when the beacon is hit
      const plane = new THREE.Group(), model = new THREE.Group(); model.rotation.y = -Math.PI / 2; plane.add(model); scene.add(plane);
      {
        const std = hex => new THREE.MeshStandardMaterial({ color: hex, flatShading: true, roughness: 0.8 }), W = std(0xf2efe8), RD = std(0xd6281f), GY = std(0x55595e);
        const Q = (geo, m, x, y, z, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.z = rz; o.castShadow = true; model.add(o); };
        Q(new THREE.CylinderGeometry(1.5, 1.2, 17, 10), W, 0, 0, 0, Math.PI / 2); Q(new THREE.BoxGeometry(4, 1.0, 24), W, 0.5, 1.0, 0); Q(new THREE.BoxGeometry(2.6, 3.4, 0.4), RD, -7.6, 2.2, 0); Q(new THREE.BoxGeometry(2.4, 0.4, 7), W, -7.6, 1.0, 0);
        Q(new THREE.BoxGeometry(9, 0.9, 3.1), RD, 0, -0.9, 0); for (const s of [-1, 1]) Q(new THREE.CylinderGeometry(0.75, 0.75, 3, 8), GY, 1.6, 0.9, s * 5.4, Math.PI / 2);
      }
      const park = new THREE.Vector3(b.x - 22, h(b.x - 22, b.d + 10) + 2.2, -(b.d + 10));
      const parkPlane = () => { plane.position.copy(park); plane.rotation.set(0, 0.5 + Math.PI / 2, 0); plane.scale.setScalar(1); };
      parkPlane();
      const route = new THREE.CatmullRomCurve3([park.clone(), new THREE.Vector3(95, 48, -250), new THREE.Vector3(70, 26, -175), new THREE.Vector3(20, 6, -140), new THREE.Vector3(-45, 8, -118), new THREE.Vector3(-120, 40, -150), new THREE.Vector3(-230, 90, -260)]);
      const dropMat = new THREE.MeshBasicMaterial({ color: 0xbfe4ff, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false });
      const drops = Array.from({ length: 26 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 14), dropMat.clone()); m.visible = false; scene.add(m); return { m, t: 9 }; });
      let fly = null, dropK = 0;

      /* ---- trees: pines on the upper slopes, scrub lower down; kept out of the lines of sight ---- */
      const PINE = [0x3f6b46, 0x355f41, 0x4a7550], SCRUB = [0x7f8a48, 0x6f7c44, 0x8c8f4e];
      const inTown = (x, d) => Math.hypot((x - 1) / 17, (d - 129) / 14) < 1;
      const pine = (x, d, hh) => { const y = h(x, d), far = Math.hypot(x, d) > 130; if (y < SC.WATER + 0.6) return; add(new THREE.CylinderGeometry(hh * 0.03, hh * 0.045, hh * 0.3, 5), 0x6b5440, x, y + hh * 0.15, -d); const cc = PINE[Math.floor(R() * 3)]; for (const [oy, r, hc] of [[0.42, 0.2, 0.5], [0.62, 0.15, 0.42], [0.82, 0.1, 0.36]]) add(new THREE.ConeGeometry(hh * r, hh * hc, far ? 5 : 7, 1, far), cc, x, y + oy * hh, -d, R() * 3); };
      const scrub = (x, d, r) => { const y = h(x, d); if (y < SC.WATER + 0.6) return; add(new THREE.IcosahedronGeometry(r, Math.hypot(x, d) < 120 ? 1 : 0), SCRUB[Math.floor(R() * 3)], x, y + r * 0.45, -d, R() * 3, { s: [1, 0.7, 1] }); };
      for (let i = 0; i < 1150; i++) {
        const d = 20 + R() * 340, x = (R() - 0.5) * (190 + d * 1.1), y = h(x, d), high = (y + 24) / 45 + 0.35 * Math.sin(x * 0.05 + d * 0.03);
        if (inTown(x, d)) continue;
        if (high > 0.55) { const hh = 10 + R() * 10; if (clear(x, d, hh * 0.2)) pine(x, d, hh); } else if (R() < 0.75) { const r = 1.6 + R() * 2.4; if (clear(x, d, r)) scrub(x, d, r); }
      }

      /* ---- the town in the canyon bottom, and the things on the spurs ---- */
      {
        const WALL = [0xf1ead8, 0xe6dcc6, 0xd9cdb6, 0xf4efe2], ROOF = [0x8a4a3c, 0x6f757c, 0x9a6a4a, 0x59636e];
        for (let i = 0; i < 30; i++) {
          const x = 1 + (R() - 0.5) * 30, d = 129 + (R() - 0.5) * 24; if (Math.hypot((x - 1) / 16, (d - 129) / 13) > 1) continue;
          const y = h(x, d), w = 4 + R() * 3, dp = 4 + R() * 2.5, hh = 2.8 + R() * 1.6, ry = Math.floor(R() * 2) * Math.PI / 2 + 0.25;
          box(w, hh, dp, WALL[i % 4], x, y + hh / 2, -d, ry); add(new THREE.ConeGeometry(Math.max(w, dp) * 0.78, 2.2, 4), ROOF[i % 4], x, y + hh + 1.1, -d, ry + Math.PI / 4);
        }
        { const x = 13, d = 146, y = h(x, d); for (const [ox, oz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) box(0.3, 9, 0.3, 0x8a8f96, x + ox, y + 4.5, -d + oz); add(new THREE.CylinderGeometry(3, 3, 4.2, 12), 0xd8dde2, x, y + 11, -d); add(new THREE.ConeGeometry(3.3, 1.6, 12), 0x8a8f96, x, y + 13.9, -d); }   // water tower
        { const x = -12, d = 152, y = h(x, d); box(7, 6, 12, 0xf4efe2, x, y + 3, -d, 0.2); box(3.4, 13, 3.4, 0xf4efe2, x + 0.8, y + 6.5, -d + 7, 0.2); add(new THREE.ConeGeometry(3.1, 7, 4), 0x59636e, x + 0.8, y + 16.5, -d + 7, 0.2 + Math.PI / 4); }   // the church
        { // the ranch: house, long shed, corral
          const x = 62, d = 92, y = h(x, d); box(9, 3.6, 6, 0xe6dcc6, x, y + 1.8, -d, -0.4); add(new THREE.ConeGeometry(6.6, 2.4, 4), 0x8a4a3c, x, y + 4.8, -d, -0.4 + Math.PI / 4); box(14, 3, 5, 0xb9a98c, x + 4, y + 1.5, -d - 12, -0.4);
          for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28, px = x - 14 + Math.cos(a) * 5, pd = d + 4 + Math.sin(a) * 4; box(0.25, 1.4, 0.25, 0x8a6f52, px, h(px, pd) + 0.7, -pd); }
        }
        { // the mine headframe on Miner's Spur
          const x = -64, d = 90, y = h(x, d); for (const s of [-1, 1]) box(0.6, 15, 0.6, 0x7a6248, x + s * 2.6, y + 7, -d, 0, { rz: s * 0.2 }); box(7, 0.6, 0.8, 0x7a6248, x, y + 13.4, -d); box(6, 4, 5, 0x8f8474, x + 7, y + 2, -d - 2, 0.3); add(new THREE.TorusGeometry(1.6, 0.25, 6, 14), 0x55595e, x, y + 12, -d);
        }
        for (const [x, d] of [[-46, 128], [-78, 150], [-98, 176], [-118, 206]]) { const y = h(x, d); for (const s of [-1, 1]) box(0.45, 20, 0.45, 0x7b8088, x + s * 2.2, y + 10, -d, 0, { rz: s * 0.11 }); for (const yy of [14, 17.5, 21]) box(11 - (yy - 14) * 0.8, 0.35, 0.35, 0x7b8088, x, y + yy, -d, 0.5); }   // pylons up Powerline Cut
        { const x = 80, d = 150; for (let i = 0; i < 3; i++) box(20 - i * 4, 3.5, 10, 0xbdb6aa, x + i * 3, h(x, d) + 1.5 + i * 3.5, -d - i * 3, -0.4); }   // the quarry's benches
        box(3, 5, 22, 0xc9c2b4, 53, SC.WATER + 1.2, -112, 0.2);                       // the dam
      }
      // far ranges in the smoke
      for (const [r0, hex, hs] of [[520, 0xcdb598, 1], [700, 0xdcc7ab, 1.4]]) for (let i = 0; i < 12; i++) { const a = -1.3 + 2.6 * i / 11, r = r0 + R() * 90; add(new THREE.IcosahedronGeometry(1, 2), hex, Math.sin(a) * r, -10, -Math.cos(a) * r - 60, R() * 3, { s: [170 + R() * 90, (70 + R() * 80) * hs, 150] }); }

      /* ---- the helipad you hit from ---- */
      box(26, 0.5, 13, 0x8f8c86, 0, -0.25, 5.3); box(26, 2.2, 0.6, 0x9b958a, 0, -1.3, -0.95); for (const s of [-1, 1]) box(0.6, 2.2, 13, 0x9b958a, s * 12.7, -1.3, 5.3);
      { const g = new THREE.RingGeometry(4.3, 4.75, 48); B.glow.add(g, 0xf2c230, { p: [0, 0.015, 3.6], r: [-Math.PI / 2, 0, 0] }); for (const [w, dp, x] of [[0.5, 3.6, -1.5], [0.5, 3.6, 1.5], [3, 0.5, 0]]) B.glow.add(new THREE.PlaneGeometry(w, dp), 0xf4f4f0, { p: [x, 0.015, 3.6], r: [-Math.PI / 2, 0, 0] }); }
      { // the helicopter, parked on your left with a blade across the top of the view
        const F = frame(-5.5, 0, 1.7, -0.35), P = (geo, hex, x, y, z, o = {}) => B.lit.add(geo, hex, { p: [x, y, z], r: o.r, s: o.s, in: F });
        P(new THREE.SphereGeometry(1.25, 14, 10), 0xd6281f, 0, 1.55, -0.6, { s: [1, 1, 1.7] }); P(new THREE.SphereGeometry(1.0, 12, 8), 0x2b3440, 0, 1.6, -2.0, { s: [1, 0.95, 1.1] });
        P(new THREE.CylinderGeometry(0.16, 0.34, 5.6, 8), 0xf2efe8, 0, 1.9, 3.6, { r: [Math.PI / 2, 0, 0] }); P(new THREE.BoxGeometry(0.12, 1.5, 0.9), 0xd6281f, 0, 2.5, 6.2); P(new THREE.BoxGeometry(0.1, 1.5, 0.14), 0x2f2f2f, 0.25, 2.5, 6.3);
        for (const s of [-1, 1]) { P(new THREE.BoxGeometry(0.12, 0.12, 4.2), 0x2f2f2f, s * 1.1, 0.12, -0.6); for (const zz of [-1.6, 0.4]) P(new THREE.BoxGeometry(0.08, 0.9, 0.08), 0x2f2f2f, s * 1.0, 0.55, zz); }
        P(new THREE.CylinderGeometry(0.1, 0.1, 0.7, 6), 0x2f2f2f, 0, 3.05, -0.5);
        for (const a of [0, Math.PI / 2]) P(new THREE.BoxGeometry(13.6, 0.06, 0.34), 0x2f2f2f, 0, 3.35, -0.5, { r: [0, 0.35 + 0.5 + a, 0] });
      }
      // the water bucket on the left; a tank trailer and drums on the right
      B.lit.add(new THREE.CylinderGeometry(0.42, 0.3, 0.6, 12, 1, true), 0xf07a1a, { p: [-2.9, 0.3, -0.45] }); add(new THREE.TorusGeometry(0.42, 0.04, 6, 16), 0x2f2f2f, -2.9, 0.6, -0.45, 0, { rx: Math.PI / 2 });
      const sockX = 4.1, sockZ = -0.45; box(0.09, 3.5, 0.09, 0xf4f4f0, sockX, 1.75, sockZ);
      for (const [dx, dz] of [[1.2, 0.6], [2.1, 0.3], [1.7, 1.3]]) add(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 10), dx > 2 ? 0xd6281f : 0x3c6f9a, sockX + dx, 0.45, sockZ + dz);
      add(new THREE.CylinderGeometry(0.85, 0.85, 3.2, 12), 0xd8dde2, 7.6, 1.35, 1.2, 0.3, { rz: Math.PI / 2 }); for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.38, 0.38, 0.25, 10), 0x1e1e1e, 7.6 + s * 0.2, 0.38, 1.2 + s * 1.0, 0.3, { rx: Math.PI / 2 });
      box(1.6, 0.04, 1.5, 0x3f8a4b, 0, 0.03, 0.3);                                  // the mat
      // the windsock: it turns to the wave's wind
      const sock = new THREE.Group(); sock.position.set(sockX, 3.2, sockZ); scene.add(sock);
      { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.14, 1.9, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0xf07a1a, side: THREE.DoubleSide, roughness: 0.9 })); s.rotation.z = Math.PI / 2 - 0.25; s.position.x = 0.95; sock.add(s); }

      /* ---- fire: scorched ground, flames and a smoke column a sector, in three sizes ---- */
      const flameMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false });
      const smokeMat = new THREE.MeshStandardMaterial({ color: 0x8a8078, transparent: true, opacity: 0.34, depthWrite: false, roughness: 1 });
      const burntMat = new THREE.MeshStandardMaterial({ color: 0x2e2622, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2.5, polygonOffsetUnits: -5 });
      const FL = [0xff7a1a, 0xffb21f, 0xf2501a], fires = Z.map(() => [null, null, null]), shown = Z.map(() => 0), smokes = [];
      function fire(i, stage) {
        const z = Z[i], k = Math.max(2.2, Math.hypot(z.x, z.d) * 0.026), f = [0.45, 0.75, 1][stage - 1], g = new THREE.Group();
        const pg = patchGeo(z.x, z.d, z.rx * f, z.rd * f, z.rot, 0.3 + liftAt(z.x, z.d), 0.12); pg.computeVertexNormals(); const burnt = new THREE.Mesh(pg, burntMat); burnt.receiveShadow = true; g.add(burnt);
        const fb = makeBatch(), n = [7, 13, 20][stage - 1];
        for (let j = 0; j < n; j++) { const a = R() * 6.28, r = Math.sqrt(R()) * f * 0.95, p = worldOf(z, Math.cos(a) * r, Math.sin(a) * r), hh = k * (0.6 + R() * 0.9) * (0.7 + 0.3 * stage / 3); fb.add(new THREE.ConeGeometry(hh * 0.33, hh, 6), FL[j % 3], { p: [p.x, h(p.x, p.d) + hh / 2, -p.d] }); }
        const flames = fb.mesh(flameMat, { cast: false, receive: false }); g.add(flames); g.userData.flames = flames; g.userData.base = h(z.x, z.d);
        // smoke: built leaning along +x, then turned to the wind
        const sb = makeBatch(); let px = 0, py = k, r = k * 0.9;
        for (let j = 0; j < 4 + stage; j++) { sb.add(new THREE.IcosahedronGeometry(r, 1), 0xffffff, { p: [px, py, 0] }); py += r * 1.2; px += r * 0.95; r *= 1.16; }
        const smoke = sb.mesh(smokeMat, { cast: false, receive: false }); smoke.material = smokeMat; smoke.position.set(z.x, h(z.x, z.d), -z.d); smoke.renderOrder = 3; g.add(smoke); smokes.push(smoke);
        g.visible = false; scene.add(g); return g;
      }
      let windRy = 0;

      /* ---- the fix: a water balloon; the ending: the town goes up, house by house ---- */
      const { fx } = ctx;
      const balloon = () => {
        const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x2f9bff, emissive: 0x0b3f8a, roughness: 0.25 });
        const b = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), m); b.scale.set(1, 1.18, 1); g.add(b);
        const k = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 8), m); k.position.y = 1.3; k.rotation.x = Math.PI; g.add(k);
        const hi = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshBasicMaterial({ color: 0xd8efff, toneMapped: false })); hi.position.set(-0.4, 0.5, 0.75); g.add(hi);
        return g;
      };
      let end = null;
      function ending() {
        if (end) return;
        const T = SC.GOAL, spots = [[13, 146, 1.5], [-11.2, 159, 1.7]];          // the water tower and the church go last
        for (let i = 0; i < 16; i++) { const a = i * 2.4, r = Math.sqrt((i + 0.5) / 16); spots.push([T.x + Math.cos(a) * r * 14, T.d + Math.sin(a) * r * 11, 1]); }
        spots.sort((p, q) => Math.hypot(p[0] - T.x, p[1] - T.d) - Math.hypot(q[0] - T.x, q[1] - T.d));
        const fires = spots.map(([x, d, big], i) => {
          const fb = makeBatch(), y = h(x, d);
          for (let j = 0; j < 6; j++) { const hh = (5 + R() * 6) * big, ox = (R() - 0.5) * 5, od = (R() - 0.5) * 5; fb.add(new THREE.ConeGeometry(hh * 0.3, hh, 6), FL[j % 3], { p: [x + ox, hh / 2, -(d + od)] }); }
          const m = fb.mesh(flameMat, { cast: false, receive: false }); m.position.y = y; m.scale.y = 0.001; m.visible = false; scene.add(m);
          return { m, x, d, y, at: 0.15 + i * 0.19, lit: false };
        });
        const sb = makeBatch(); let px = 0, py = 6, r = 7;
        for (let j = 0; j < 8; j++) { sb.add(new THREE.IcosahedronGeometry(r, 1), 0xffffff, { p: [px, py, 0] }); py += r * 1.15; px += r * 0.8; r *= 1.14; }
        const smoke = sb.mesh(smokeMat, { cast: false, receive: false }); smoke.material = new THREE.MeshStandardMaterial({ color: 0x3a332e, transparent: true, opacity: 0, depthWrite: false, roughness: 1 });
        smoke.position.set(T.x, h(T.x, T.d), -T.d); smoke.rotation.y = windRy; smoke.scale.setScalar(0.2); smoke.renderOrder = 3; scene.add(smoke);
        const glow = new THREE.PointLight(0xff6a1a, 0, 260, 1.6); glow.position.set(T.x, h(T.x, T.d) + 14, -T.d); scene.add(glow);
        fx.splat(T.x, T.d, 19, 0x2a211d, 60, 0.6, 0, 15);
        end = { t: 0, fires, smoke, glow, ember: 0 };
      }
      function stepEnding(clock, dt) {
        const E = end; E.t += dt;
        for (const f of E.fires) {
          if (E.t < f.at) continue;
          if (!f.lit) { f.lit = true; f.m.visible = true; fx.burst(f.x, f.y + 3, -f.d, { hex: [0xffb21f, 0xff7a1a], n: 7, speed: 2.5, up: 7, grav: 5, life: 1.1, size: 0.35 }); }
          const u = Math.min(1, (E.t - f.at) / 0.8); f.m.scale.y = u * (1 + 0.12 * Math.sin(clock * 11 + f.x));
        }
        const u = Math.min(1, E.t / 4); E.smoke.scale.setScalar(0.2 + 1.1 * u); E.smoke.material.opacity = 0.6 * Math.min(1, E.t / 1.2); E.glow.intensity = 2.4 * u * (1 + 0.15 * Math.sin(clock * 13));
        if (E.t - E.ember > 0.22) { E.ember = E.t; const f = E.fires[Math.floor(Math.random() * E.fires.length)]; if (f.lit) fx.burst(f.x, f.y + 6, -f.d, { hex: [0xffd27a, 0xff7a1a], n: 4, speed: 2, up: 9, grav: 2, life: 1.6, size: 0.28 }); }
      }
      return {
        fix: {
          mesh: balloon,
          burst: { hex: [0x4fb0ff, 0x9fd6ff, 0xffffff], n: 26, speed: 6, up: 6.5, grav: 13, life: 0.9, size: 0.3 },
          puff: { hex: 0xf2f4f5, n: 9, speed: 1.6, up: 3.2, grav: -1.5, life: 1.7, size: 0.7, grow: 1.4 },     // steam
          splat: { r: 3.2, hex: 0x3b5d78, life: 4, opacity: 0.55 },
        },
        ending,
        aimLift: i => (Z[i] ? Math.max(2.2, Math.hypot(Z[i].x, Z[i].d) * 0.026) * 1.6 : 16),
        airDrop() { fly = { t: 0 }; dropK = 0; },
        sync(st) {
          windRy = Math.atan2(st.wind.d, st.wind.x); sock.rotation.y = windRy; for (const s of smokes) s.rotation.y = windRy;
          st.spots.forEach((s, i) => {
            if (shown[i] === s.stage) return;
            if (shown[i]) fires[i][shown[i] - 1].visible = false;
            shown[i] = s.stage;
            if (s.stage) { const g = fires[i][s.stage - 1] || (fires[i][s.stage - 1] = fire(i, s.stage)); g.visible = true; g.children[2].rotation.y = windRy; }
          });
          const ready = !st.beacon || st.beacon.ready;
          for (const m of bullMats) m.color.copy(m.userData.on).multiplyScalar(ready ? 1 : 0.35);
        },
        animate(clock, dt) {
          if (end) stepEnding(clock, dt);
          for (let i = 0; i < Z.length; i++) if (shown[i]) { const g = fires[i][shown[i] - 1], fl = g.userData.flames, s = 1 + 0.08 * Math.sin(clock * 9 + i * 1.7); fl.scale.y = s; fl.position.y = g.userData.base * (1 - s); }
          if (fly) {
            fly.t += dt; const u = Math.min(1, fly.t / 9), p = route.getPointAt(u), q = route.getPointAt(Math.min(1, u + 0.01));
            plane.position.copy(p); plane.lookAt(q); plane.scale.setScalar(1 + 1.2 * Math.sin(Math.min(1, u * 2.2) * Math.PI / 2));   // drawn bigger once it is flying, so it reads from the pad
            if (u > 0.4 && u < 0.72 && fly.t - dropK > 0.14) { dropK = fly.t; const d = drops.find(x => x.t > 2.2); if (d) { d.t = 0; d.m.visible = true; d.m.position.copy(p).y -= 6; d.m.lookAt(CAM.x, d.m.position.y, CAM.z); } }
            if (u >= 1) { fly = null; parkPlane(); }
          }
          for (const d of drops) if (d.m.visible) { d.t += dt; d.m.position.y -= 14 * dt; d.m.scale.set(1 + d.t, 1 + d.t * 1.5, 1); d.m.material.opacity = Math.max(0, 0.55 * (1 - d.t / 2.2)); if (d.t > 2.2) d.m.visible = false; }
        },
      };
    },
  });
}
