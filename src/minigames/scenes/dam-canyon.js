// Trouble Shooters, The Dam: a curved dam across a mountain canyon, seen at an angle from a survey ledge (global THREE).
// Ported from the grey-box Rhys approved on 13 December 2026, book 3 (tools/trouble/dam/scene.html): keep it looking
// at least as good as that render from the ledge. Shared drawing: trouble-scene.js. The canyon is a mirror image
// with a second ledge across the pool (online co-op); everything here is drawn the same from both.

import { createTroubleScene, makeBatch } from './trouble-scene.js';

export function createDamCanyon(container, SC) {
  const Z = SC.SPOTS, c = new THREE.Color(), h = SC.heightAt, bare = SC.bare;
  const { CREST, RES, THICK, TAN, RMAX, KS, COLS, LEN, RAD, TH0, U, N, CH, WATER, BARGE, LEDGE2 } = SC;
  const CHA = Math.atan2(U[1], U[0]), BETA = Math.atan(TAN), NS = Math.sin(BETA), NC = Math.cos(BETA);
  // a point on the dam's face: s along it, r metres out from the crest's edge in plan, lifted off the face
  const F = (s, r, lift = 0) => { const a = SC.arc(s, -r), th = a.th, cx = N[0] * Math.cos(th) - U[0] * Math.sin(th), cd = N[1] * Math.cos(th) - U[1] * Math.sin(th); return new THREE.Vector3(a.x + cx * NS * lift, CREST - r * TAN + NC * lift, -(a.d + cd * NS * lift)); };
  const stripGeo = (r0, y0, r1, y1, n = 80, s0 = 0, s1 = 1) => { const pos = [], idx = []; for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; for (const [r, y] of [[r0, y0], [r1, y1]]) { const a = SC.arc(s, -r); pos.push(a.x, y, -a.d); } } for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g; };
  const ledge2 = (x, d) => { const dx = x - LEDGE2.x, dd = d - LEDGE2.d, f = dx * LEDGE2.fx + dd * LEDGE2.fd, r = dx * LEDGE2.fd - dd * LEDGE2.fx; return Math.abs(r) <= 9.6 && f <= 1.21 && f >= -12; };
  return createTroubleScene(container, SC, {
    seed: 41, shelfHalf: 9.5, water: 0x4f93b8, trail: 0x1d1f22,
    drawHeight: bare, under: ledge2, fine: [-171, 264, -60, 330],
    // a clear mountain morning (Rhys's pick), the sun high down the canyon so the face is lit the same from both ledges
    sky: {
      turbidity: 2.6, rayleigh: 1.2, mie: 0.004, mieG: 0.8, elev: 41, az: 36,
      sunColor: 0xfff1d6, sunInt: 2.2, exposure: 0.5, hemiSky: 0xdcecff, hemiGround: 0x7d8a6a, hemiInt: 0.46,
      fogColor: 0xcfe0ee, fogNear: 260, fogFar: 1500, shadowBox: 230,
    },
    dome: [[-0.3, 0xcfe3f2], [0.02, 0xcfe3f2], [0.25, 0xa6c9ea], [1, 0x6a9bd4]],
    // grey rock where it is steep, alpine grass, gravel by the water, snow up high
    ground(x, d, y) {
      const sl = Math.hypot(bare(x + 2, d) - bare(x - 2, d), bare(x, d + 2) - bare(x, d - 2)) / 4, n = Math.sin(x * 0.09 + d * 0.05) * Math.sin(x * 0.031 - d * 0.07);
      c.setHex(sl > 0.55 ? 0x6b6964 : n > 0.3 ? 0x56703f : 0x6c854b);
      c.offsetHSL(0, 0, 0.03 * Math.sin(x * 0.21) * Math.sin(d * 0.17));
      if (y > 112 + 8 * n) c.setHex(0xf2f5f8); else if (y < WATER + 1.6) c.setHex(0xb5b0a4);
      return c;
    },
    build(ctx) {
      const { B, R, scene, patchGeo, ribbonGeo, liftAt, frame, st } = ctx;
      const box = (w, hh, dp, hex, x, y, z, ry = 0, o = {}) => B.lit.add(new THREE.BoxGeometry(w, hh, dp), hex, { p: [x, y, z], r: [o.rx || 0, ry, o.rz || 0], in: o.in });
      const add = (geo, hex, x, y, z, ry = 0, o = {}) => B.lit.add(geo, hex, { p: [x, y, z], r: [o.rx || 0, ry, o.rz || 0], s: o.s, in: o.in });

      let lake = null;
      /* ---- the lake behind the dam ---- */
      {
        const pos = [], idx = [], n = 40;
        for (let i = 0; i <= n; i++) { const sp = ((-1.15 + 2.3 * i / n) / TH0 + 1) / 2; for (const off of [THICK - 0.5, 900]) { const q = SC.arc(sp, off); pos.push(q.x, RES, -q.d); } }
        for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
        const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x3f86b0, roughness: 0.25, side: THREE.DoubleSide })); m.receiveShadow = true; m.frustumCulled = false; scene.add(m); lake = m;
      }

      /* ---- the dam: one painted face (lifts, block joints, old stains, the bays' frames, the keystone), then the crest ---- */
      {
        const cv = document.createElement('canvas'); cv.width = st.coarse ? 2048 : 4096; cv.height = st.coarse ? 320 : 640; const g = cv.getContext('2d'), CWd = cv.width, CHt = cv.height, k = CWd / 4096;
        g.fillStyle = '#b9b6ad'; g.fillRect(0, 0, CWd, CHt);
        for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '70,70,66'},${0.03 + R() * 0.05})`; g.fillRect(R() * CWd, R() * CHt, (10 + R() * 70) * k, (3 + R() * 14) * k); }
        for (let i = 0; i < 150; i++) { const x = R() * CWd, y0 = R() * CHt * 0.7, l = (60 + R() * 340) * k, w = (6 + R() * 22) * k, gr = g.createLinearGradient(0, y0, 0, y0 + l); gr.addColorStop(0, 'rgba(60,62,60,0.26)'); gr.addColorStop(1, 'rgba(60,62,60,0)'); g.fillStyle = gr; g.fillRect(x, y0, w, l); }
        g.strokeStyle = 'rgba(60,60,58,0.38)'; g.lineWidth = 2 * k; for (let j = 1; j < 12; j++) { const y = j / 12 * CHt; g.beginPath(); g.moveTo(0, y); g.lineTo(CWd, y); g.stroke(); }   // lifts
        g.strokeStyle = 'rgba(40,40,38,0.6)'; g.lineWidth = 5 * k; for (const s of [...COLS.flat(), ...COLS.map(q => (q[0] + q[1]) / 2)]) { g.beginPath(); g.moveTo(s * CWd, 0); g.lineTo(s * CWd, CHt); g.stroke(); }   // block joints
        { // the keystone block: paler, hazard stripes down its edges, a red plate
          const x0 = KS[0] * CWd, x1 = KS[1] * CWd, q = 26 * k; g.fillStyle = '#e4e0d4'; g.fillRect(x0, 0, x1 - x0, CHt);
          for (const x of [x0, x1 - q]) for (let y = -q; y < CHt; y += 2 * q) { g.fillStyle = '#e8b923'; g.fillRect(x, y, q, q); g.fillStyle = '#22262a'; g.fillRect(x, y + q, q, q); }
          g.strokeStyle = '#22262a'; g.lineWidth = 10 * k; g.beginPath(); g.moveTo(x0 + 70 * k, 60 * k); g.lineTo(x1 - 70 * k, 60 * k); g.lineTo(x1 - 120 * k, 300 * k); g.lineTo(x0 + 120 * k, 300 * k); g.closePath(); g.stroke(); g.fillStyle = '#c8372d'; g.fill();
        }
        for (const z of Z) { // the twelve bays: a pale survey frame each
          g.fillStyle = 'rgba(250,232,150,0.55)'; g.beginPath(); g.ellipse(z.s * CWd, z.r / RMAX * CHt, z.rx / (LEN * (RAD - z.r) / RAD) * CWd, z.rd / RMAX * CHt, 0, 0, 7); g.fill();
          g.strokeStyle = 'rgba(105,82,12,0.9)'; g.lineWidth = 7 * k; g.setLineDash([26 * k, 16 * k]); g.stroke(); g.setLineDash([]);
        }
        const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8;
        const ns = 140, nr = 12, pos = [], uv = [], idx = [];
        for (let i = 0; i <= ns; i++) for (let j = 0; j <= nr; j++) { const p = F(i / ns, j / nr * RMAX); pos.push(p.x, p.y, p.z); uv.push(i / ns, 1 - j / nr); }
        for (let i = 0; i < ns; i++) for (let j = 0; j < nr; j++) { const a = i * (nr + 1) + j, b = a + nr + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
        const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); fg.setIndex(idx); fg.computeVertexNormals();
        const face = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: tex, color: 0x8a8a8a, roughness: 0.95, side: THREE.DoubleSide })); face.receiveShadow = true; face.castShadow = true; face.frustumCulled = false; scene.add(face);
        // the crest's deck, the upstream face, parapets, lamps
        B.lit.add(stripGeo(0, CREST, -THICK, CREST), 0x6f7174); B.lit.add(stripGeo(-THICK, CREST, -THICK, RES - 6), 0x8f8c84);
        for (const r of [0.05, -THICK]) { B.lit.add(stripGeo(r, CREST, r, CREST + 1.1), 0xa9a69d); B.lit.add(stripGeo(r, CREST + 1.1, r, CREST), 0xa9a69d); }
        for (let i = 0; i <= 26; i++) { const a = SC.arc(0.02 + 0.96 * i / 26, 0.5); box(0.22, 5, 0.22, 0x4a4f56, a.x, CREST + 2.5, -a.d); B.glow.add(new THREE.SphereGeometry(0.42, 8, 6), 0xfff3c4, { p: [a.x, CREST + 5.1, -a.d] }); }
        { // the control tower over the keystone
          const a = SC.arc(0.5, 3.5), ry = CHA - a.th; box(9, 13, 6.4, 0xe8e3d6, a.x, CREST + 6.5, -a.d, ry); box(10.4, 1.2, 7.6, 0x5d6670, a.x, CREST + 13.6, -a.d, ry); box(7.6, 2.6, 0.3, 0x2f4a60, a.x + N[0] * 3.3, CREST + 9.6, -(a.d + N[1] * 3.3), ry);
          box(0.25, 7, 0.25, 0x4a4f56, a.x, CREST + 17.5, -a.d); box(3.4, 1.9, 0.12, 0xd6281f, a.x + 1.8, CREST + 20, -a.d, 0.5);
        }
        for (const s of [0.27, 0.73]) { const a = SC.arc(s, 16); add(new THREE.CylinderGeometry(4.2, 4.6, 20, 10), 0xcfcbc0, a.x, RES + 4, -a.d); add(new THREE.CylinderGeometry(5.2, 5.2, 1.2, 10), 0x6b7178, a.x, RES + 14.6, -a.d); add(new THREE.CylinderGeometry(3.6, 3.6, 3, 10), 0xe8e3d6, a.x, RES + 16.6, -a.d); }   // intake towers in the lake
        for (const sc of [0.24, 0.76]) { // a rail crane over each wing
          const a = SC.arc(sc, 3.5), ry = CHA - a.th; for (const o of [-3, 3]) for (const rr of [1.2, 5.8]) { const q = SC.arc(sc + o / LEN, rr); box(0.5, 8, 0.5, 0xe0a11b, q.x, CREST + 4, -q.d); }
          box(8, 1, 6, 0xe0a11b, a.x, CREST + 8.4, -a.d, ry); const c2 = SC.arc(sc, -5); box(1, 1, 13, 0xe0a11b, c2.x, CREST + 9.2, -c2.d, ry);
        }
        { const t2 = SC.arc(0.4, 3.5); box(5.5, 2.2, 2.3, 0xe7e4dc, t2.x, CREST + 1.6, -t2.d, CHA - t2.th); }   // a works truck
        // a low powerhouse at the dam's foot under the keystone, and a spillway chute down the rock at each end
        const pa = SC.arc(0.5, -(CREST - WATER) / TAN - 4.5); box(15, 4.4, 9, 0xe3ded2, pa.x, WATER + 2.2, -pa.d, CHA); box(16, 0.7, 10, 0x5d6670, pa.x, WATER + 4.7, -pa.d, CHA);
        for (let i = -2; i <= 2; i++) { const q = SC.arc(0.5 + i * 2.9 / LEN, -(CREST - WATER) / TAN - 9.2); B.glow.add(new THREE.BoxGeometry(1.6, 1.6, 0.4), 0xf4fbff, { p: [q.x, WATER + 0.9, -q.d], r: [0, CHA, 0] }); }
        for (const sg of [0, 1]) {
          const pts = []; for (let i = 0; i <= 8; i++) { const s = 1.04 + 0.004 * i, q = SC.arc(sg ? s : 1 - s, -2 - i * 5.2); pts.push(new THREE.Vector3(q.x, Math.max(bare(q.x, q.d), WATER) + 0.8, -q.d)); }
          const o = new THREE.Object3D(); for (let i = 0; i < pts.length - 1; i++) { o.position.copy(pts[i]).lerp(pts[i + 1], 0.5); o.lookAt(pts[i + 1]); B.glow.add(new THREE.BoxGeometry(4.5, 0.6, pts[i].distanceTo(pts[i + 1]) + 0.4), 0xf4fbff, { p: o.position.toArray(), r: [o.rotation.x, o.rotation.y, o.rotation.z] }); }
        }
      }

      /* ---- the cableway across the canyon, with a skip hanging from it ---- */
      {
        const e0 = SC.at(-48, 42), e1 = SC.at(CH + 48, 42), ya = bare(e0[0], e0[1]), yb = bare(e1[0], e1[1]), a = new THREE.Vector3(e0[0], ya + 26, -e0[1]), b = new THREE.Vector3(e1[0], yb + 26, -e1[1]);
        for (const [p, y] of [[a, ya], [b, yb]]) for (const sg of [-1, 1]) box(0.7, p.y - y + 2, 0.7, 0x7b8088, p.x + sg * 2.4, (p.y + y) / 2, p.z, 0, { rz: sg * 0.07 });
        const pts = []; for (let i = 0; i <= 30; i++) { const t = i / 30, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * 10; pts.push(p); }
        B.glow.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.3, 5), 0x33373c);
        const p = pts[18]; box(0.12, 7, 0.12, 0x33373c, p.x, p.y - 3.5, p.z); box(3.4, 2.4, 2.4, 0xe0a11b, p.x, p.y - 8, p.z, 0.4);
      }

      /* ---- the cement barge on the pool: a hull, the open hopper you land in, a silo and pump, a grout line on floats ---- */
      const hopMats = [], floats = [];
      {
        const b = BARGE, G = frame(b.x, WATER, -b.d, b.rot), S = 1.45, P = (geo, hex, x, y, z, o = {}) => B.lit.add(geo, hex, { p: [x * S, y * 1.25, z * S], r: o.r, s: [S, 1.25, S], in: G });
        P(new THREE.BoxGeometry(22, 1.6, 8.4), 0x3b4652, 0, 0.6, 0); P(new THREE.BoxGeometry(22.4, 0.25, 8.8), 0xe0a11b, 0, 1.45, 0);
        P(new THREE.CylinderGeometry(1.9, 1.9, 6.5, 12), 0xe8e3d6, 6, 4.9, 1.6); P(new THREE.ConeGeometry(1.9, 1.6, 12), 0x8b9198, 6, 8.9, 1.6); P(new THREE.BoxGeometry(3.2, 2.4, 2.6), 0xd6281f, 6.4, 2.8, -2.2); P(new THREE.BoxGeometry(2.4, 2.6, 2.4), 0xf0ede4, -9.2, 2.9, -2.4);
        P(new THREE.CylinderGeometry(0.22, 0.22, 8, 6), 0x55595e, 2, 5.2, 0.6, { r: [0, 0, 1.1] });
        // the hopper: a wide open funnel with a red and white ring round its mouth (its own meshes: they dim while the barge mixes)
        const hg = new THREE.Group(); hg.position.set(SC.BEACON.x, WATER, -SC.BEACON.d); scene.add(hg);
        const r = SC.BEACON.rx, top = 3.08 * 1.25;
        const fun = new THREE.Mesh(new THREE.CylinderGeometry(r, 1.9, 1.9, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0x8b9198, side: THREE.DoubleSide, roughness: 0.8, flatShading: true })); fun.position.y = top - 0.95; fun.castShadow = true; hg.add(fun);
        const ringM = (hex) => { const m = new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide, fog: false, toneMapped: false }); m.userData.on = new THREE.Color(hex); hopMats.push(m); return m; };
        const flat = (geo, m, y) => { const o = new THREE.Mesh(geo, m); o.rotation.x = -Math.PI / 2; o.position.y = y; hg.add(o); };
        flat(new THREE.RingGeometry(r - 0.8, r + 0.35, 32), ringM(0xd6281f), top); flat(new THREE.CircleGeometry(r - 0.8, 28), ringM(0x9aa3ab), top - 1.3);
        const white = ringM(0xffffff); for (let i = 0; i < 8; i++) flat(new THREE.RingGeometry(r - 0.8, r + 0.35, 6, 1, i / 8 * 6.283, 0.39), white, top + 0.03);
        // the grout line: floats up the pool to the powerhouse; mooring buoys either side
        const e = SC.arc(0.5, -(CREST - WATER) / TAN - 11), sx = b.x - 16 * N[0], sd = b.d - 16 * N[1], n = 11;
        for (let i = 0; i <= n; i++) { const t = i / n, m = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.5, 8), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xe0a11b : 0xf4f4f0, roughness: 0.8, flatShading: true })); m.position.set(sx + (e.x - sx) * t + Math.sin(t * 6) * 1.6, WATER + 0.2, -(sd + (e.d - sd) * t)); scene.add(m); floats.push(m); }
        for (const sg of [-1, 1]) for (const o of [-14, 14]) add(new THREE.SphereGeometry(0.9, 8, 6), 0xd6281f, b.x + U[0] * sg * 11 + N[0] * o, WATER + 0.3, -(b.d + U[1] * sg * 11 + N[1] * o));
      }

      /* ---- trees and boulders: pines on the walls and rims, only scrub and rock on the slopes you hit over ---- */
      const PINE = [0x2f5d3a, 0x386b40, 0x274f33];
      const pine = (x, d, hh) => { const y = bare(x, d), far = Math.hypot(x, d) > 170; add(new THREE.CylinderGeometry(hh * 0.03, hh * 0.045, hh * 0.3, 5), 0x6b5440, x, y + hh * 0.15, -d); const cc = PINE[Math.floor(R() * 3)]; for (const [oy, r, hc] of [[0.42, 0.2, 0.5], [0.62, 0.15, 0.42], [0.82, 0.1, 0.36]]) add(new THREE.ConeGeometry(hh * r, hh * hc, far ? 5 : 7, 1, far), cc, x, y + oy * hh, -d, R() * 3); };
      for (let i = 0, n = st.coarse ? 2300 : 3300; i < n; i++) {
        const d = -120 + R() * 560, x = -330 + R() * 720, y = bare(x, d), k = SC.onDam(x, d), { p, q } = SC.pq(x, d), ld = SC.ledgeDist(x, d);
        if (y < WATER + 1.5 || y > 74 || (y < RES + 1.5 && k.r < -THICK) || ld < 3) continue; if (k.r > -THICK - 2 && k.r < RMAX + 4 && k.s > -0.03 && k.s < 1.03) continue;
        if (Math.hypot(bare(x + 2, d) - bare(x - 2, d), bare(x, d + 2) - bare(x, d - 2)) / 4 > 0.9) continue;
        if (p > -12 && p < CH + 12 && k.r > 0 && q < 200) { // the slopes between the ledges and the dam: keep them low
          if (ld < 30) continue;
          if (R() < 0.3) { const r = 0.5 + R() * 0.9; add(new THREE.IcosahedronGeometry(r, 0), 0x8f8d88, x, y + r * 0.3, -d, R() * 3, { s: [1, 0.7, 1] }); } else if (R() < 0.35) { const r = 0.7 + R() * 0.8; add(new THREE.IcosahedronGeometry(r, 0), R() < 0.5 ? 0x5f7f45 : 0x4f6f3c, x, y + r * 0.4, -d, R() * 3, { s: [1, 0.7, 1] }); }
          continue;
        }
        if (ld > 42 && R() < 0.62) pine(x, d, 9 + R() * 10);
      }
      // far peaks beyond the lake, snow on top
      for (const [r0, hex, hs] of [[640, 0x8fa3b5, 1], [860, 0xa9bccb, 1.35]]) for (let i = 0; i < 13; i++) { const a = -1.25 + 2.5 * i / 12, r = r0 + R() * 90, sx = 150 + R() * 90, sy = (120 + R() * 110) * hs, x = Math.sin(a) * r + 40, z = -Math.cos(a) * r - 80, ry = R() * 3; add(new THREE.ConeGeometry(1, 1, 7), hex, x, sy / 2 - 20, z, ry, { s: [sx, sy, sx] }); add(new THREE.ConeGeometry(1, 1, 7), 0xf5f8fb, x, sy - 20 - sy * 0.16, z, ry, { s: [sx * 0.33, sy * 0.33, sx * 0.33] }); }

      /* ---- the survey ledge you hit from: a concrete pad, rails, a few things; and the plain pad across the pool ---- */
      box(19, 0.5, 13, 0x9a9892, 0, -0.25, 5.3); box(19, 2.6, 0.6, 0x86847e, 0, -1.5, -0.95); for (const s of [-1, 1]) box(0.6, 2.6, 13, 0x86847e, s * 9.2, -1.5, 5.3);
      for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) box(0.1, 1.1, 0.1, 0xe0a11b, s * 9.2, 0.55, -0.9 + i * 2.4); box(0.08, 0.08, 9.8, 0xe0a11b, s * 9.2, 1.1, 3.9); box(0.08, 0.08, 9.8, 0xe0a11b, s * 9.2, 0.6, 3.9); }
      for (const [x0, x1] of [[-9.2, -3.2], [7.2, 9.2]]) { box(x1 - x0, 0.08, 0.08, 0xe0a11b, (x0 + x1) / 2, 1.1, -0.9); box(x1 - x0, 0.08, 0.08, 0xe0a11b, (x0 + x1) / 2, 0.6, -0.9); for (const x of [x0, x1]) box(0.1, 1.1, 0.1, 0xe0a11b, x, 0.55, -0.9); }
      box(3.4, 2.6, 5.2, 0xe8742a, -6.9, 1.3, 1.6, 0.12); box(3.7, 0.18, 5.6, 0xf0ede4, -6.9, 2.7, 1.6, 0.12); box(0.1, 1.2, 1.5, 0x2f4a60, -5.2, 1.6, 1.2, 0.12);       // the site hut
      add(new THREE.SphereGeometry(0.17, 10, 8), 0xf4f4f0, -3.3, 0.14, -0.3, 0, { s: [1, 0.75, 1] }); box(0.7, 0.3, 0.34, 0xd6281f, -4.2, 0.15, -0.2, 0.3); add(new THREE.ConeGeometry(0.2, 0.55, 8), 0xe8742a, -2.5, 0.28, -0.55);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) box(0.85, 0.24, 0.55, i % 2 ? 0xd9d2c0 : 0xcfc7b3, 7.6 + j * 0.9, 0.2 + i * 0.25, 0.4, 0.05 * (i - 1)); box(1.9, 0.12, 1.3, 0x9a7b56, 8.05, 0.06, 0.4);   // grout bags on a pallet
      add(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 10), 0x3c6f9a, 5.6, 0.45, -0.3);
      box(1.6, 0.04, 1.5, 0x3f8a4b, 0, 0.03, 0.3);                                  // the mat
      { const L2 = frame(LEDGE2.x, 0, -LEDGE2.d, Math.atan2(-LEDGE2.fx, LEDGE2.fd)); box(19, 0.5, 13, 0x9a9892, 0, -0.25, 5.3, 0, { in: L2 }); box(19, 2.6, 0.6, 0x86847e, 0, -1.5, -0.95, 0, { in: L2 }); for (const s of [-1, 1]) box(0.6, 2.6, 13, 0x86847e, s * 9.2, -1.5, 5.3, 0, { in: L2 }); box(3.4, 2.6, 5.2, 0xe8742a, 6.9, 1.3, 1.6, -0.12, { in: L2 }); }

      /* ---- leaks: a weep, a jet, a gusher, drawn bigger the further away they are ---- */
      const wetMat = new THREE.MeshStandardMaterial({ color: 0x6f6d68, roughness: 0.6, transparent: true, opacity: 0.8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
      const holeMat = new THREE.MeshStandardMaterial({ color: 0x24272b, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
      const waterMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
      const mistMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, roughness: 1 });
      const leaks = Z.map(() => [null, null, null]), shown = Z.map(() => 0);
      function jet(wb, mb, z, rc, v, rad, side, k) {
        const a = SC.arc(z.s + side * 0.6 * z.rx / LEN, -rc), th = a.th, cx = N[0] * Math.cos(th) - U[0] * Math.sin(th), cd = N[1] * Math.cos(th) - U[1] * Math.sin(th), tx = U[0] * Math.cos(th) + N[0] * Math.sin(th), td = U[1] * Math.cos(th) + N[1] * Math.sin(th);
        const y0 = CREST - rc * TAN + 0.6, pts = []; let end = null;
        for (let t = 0; t < 6; t += 0.12) { const o = v * t, y = y0 + v * 0.25 * t - 4.9 * t * t, x = a.x + cx * o + tx * side * o * 0.25, d = a.d + cd * o + td * side * o * 0.25; pts.push(new THREE.Vector3(x, y, -d)); if (t > 0.3 && y < h(x, d) + 0.3) { end = [x, h(x, d), d]; break; } }
        if (pts.length < 3) return;
        wb.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, rad * k, 6), 0xf4fbff);
        wb.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => p.clone().add(new THREE.Vector3(0, -rad * k * 0.9, 0)))), 20, rad * k * 0.8, 6), 0xbfe4f7);
        if (end) for (let i = 0; i < 5; i++) { const r = rad * k * (2.2 + R() * 2.2); mb.add(new THREE.IcosahedronGeometry(r, 1), 0xffffff, { p: [end[0] + (R() - 0.5) * r * 2, end[1] + r * 0.5 + R() * r, -end[2] + (R() - 0.5) * r * 2] }); }
      }
      function leak(i, stage) {
        const z = Z[i], k = Math.max(1, Math.hypot(z.x, z.d) / 95), rc = z.r, f = [0.4, 0.7, 1][stage - 1], g = new THREE.Group();
        const low = SC.arc(z.s, -(rc + z.rd * f * 0.5)), wg = patchGeo(low.x, low.d, z.rx * f * 0.9, z.rd * f * 1.5, z.rot, 0.16, 0.14); wg.computeVertexNormals(); const wet = new THREE.Mesh(wg, wetMat); wet.receiveShadow = true; g.add(wet);
        const hg = patchGeo(z.x, z.d, 1.5 * k, 1.1 * k, z.rot, 0.22, 0.2); hg.computeVertexNormals(); g.add(new THREE.Mesh(hg, holeMat));
        const wb = makeBatch(), mb = makeBatch(), path = [[0, 0], [0.6, 3], [-0.5, 6], [0.4, Math.min(RMAX - rc - 0.5, 10 + stage * 2)]].map(([o, dr]) => { const q = SC.arc(z.s + o / LEN, -(rc + dr)); return [q.x, q.d]; });
        wb.add(ribbonGeo(path, [0.9, 1.3, 1.6][stage - 1] * k, 0.3), 0xf4fbff);                    // the streak down the face
        if (stage === 2) jet(wb, mb, z, rc, 7, 0.5, 0, k);
        if (stage === 3) { jet(wb, mb, z, rc, 10, 0.85, 0, k); jet(wb, mb, z, rc - 1.5, 7.5, 0.5, -1, k); jet(wb, mb, z, rc + 1.2, 7, 0.5, 1, k); }
        const pl = F(z.s, rc, 6); for (let j = 0; j < stage * 2; j++) { const r = k * (1.1 + R() * 1.3); mb.add(new THREE.IcosahedronGeometry(r, 1), 0xffffff, { p: [pl.x + (R() - 0.5) * 5 * k, pl.y - 2 - R() * 4 * k, pl.z + (R() - 0.5) * 5 * k] }); }
        g.add(wb.mesh(waterMat, { cast: false, receive: false }));
        const mist = mb.mesh(mistMat, { cast: false, receive: false }); mist.material = mistMat; mist.renderOrder = 3; g.add(mist); g.userData.mist = mist;
        g.visible = false; scene.add(g); return g;
      }
      // grout going in: a pale pulse runs up the floats to the dam
      let pump = null;

      /* ---- the fix: a glob of cement that patches the bay; the ending: the keystone goes and the lake comes through ---- */
      const { fx, h } = ctx;
      const glob = () => {
        const g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position;
        for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), f = 1 + 0.22 * Math.sin(x * 5.1 + y * 3.3) * Math.cos(z * 4.7 + x * 2.1); P.setXYZ(i, x * f, y * f * 0.9, z * f); }
        g.computeVertexNormals();
        return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x6f6d68, emissive: 0x1c1b19, roughness: 0.95, flatShading: true }));
      };
      const face = r => { const a = SC.arc(0.5, -r); return [a.x, a.d]; };      // down the face from the crest's edge, and on across the pool
      let end = null;
      function ending() {
        if (end) return;
        const K = SC.GOAL, r0 = (CREST - K.y) / TAN, toe = SC.arc(0.5, -RMAX), dk = Math.hypot(K.x, K.d);
        const mat = (hex, op) => new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: op, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 });
        const mesh = (g, m, ro) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = ro; scene.add(o); return o; };
        // the cracks, the hole, then the water: a narrow white jet first, the broad torrent after it
        const cracks = [[-1, 0.2], [1, -0.15], [-0.45, -1], [0.5, 1]].map(([ds, dr], i) => {
          const pts = []; for (let j = 0; j <= 5; j++) { const s = 0.5 + ds * 0.085 * j / 5 + 0.006 * Math.sin(j * 2.3 + i), r = Math.max(0.6, Math.min(RMAX - 1, r0 + dr * 9 * j / 5 + 1.1 * Math.sin(j * 1.9 + i * 2))); const a = SC.arc(s, -r); pts.push([a.x, a.d]); }
          return mesh(ribbonGeo(pts, 0.9, 0.3), mat(0x15120f, 0.95), 2);
        });
        const hole = mesh(patchGeo(K.x, K.d, 12.5, 11.5 / TAN, 0, 0.36, 0.3), mat(0x100e0c, 0.97), 3);
        const path = []; for (let r = r0 - 2; r < RMAX + 95; r += 3.5) path.push(face(r));
        const jet = mesh(ribbonGeo(path, 5, 0.5), mat(0xf4fbff, 0), 4), flood = mesh(ribbonGeo(path, 22, 0.42), mat(0x8fc6e6, 0), 4);
        const g = new THREE.CircleGeometry(230, 40); g.rotateX(-Math.PI / 2);
        const rise = mesh(g, new THREE.MeshStandardMaterial({ color: 0x4d93bd, roughness: 0.3, transparent: true, opacity: 0, depthWrite: false }), 3); rise.position.set(toe.x, WATER - 0.3, -toe.d);
        end = { t: 0, K, toe, cracks, hole, jet, flood, rise, spray: 0, k: Math.max(1, dk / 40) };
        fx.burst(K.x, K.y + 1, -K.d, { hex: [0xcfcbc0, 0x8a8a84, 0x5d5b56], n: 30, speed: 9, up: 5, grav: 11, life: 1.5, size: 0.55 });
      }
      function stepEnding(clock, dt) {
        const E = end, t = (E.t += dt), u = x => Math.max(0, Math.min(1, x));
        const s = 0.25 + 0.75 * u(t / 1.6); E.hole.scale.setScalar(s); E.hole.position.set(E.K.x * (1 - s), h(E.K.x, E.K.d) * (1 - s), -E.K.d * (1 - s));
        E.jet.material.opacity = 0.9 * u((t - 0.3) / 0.5) * (0.85 + 0.15 * Math.sin(clock * 23)); E.flood.material.opacity = 0.78 * u((t - 0.9) / 1.1) * (0.9 + 0.1 * Math.sin(clock * 17));
        E.rise.material.opacity = 0.8 * u((t - 1.2) / 1.2); E.rise.position.y = WATER - 0.3 + 7.5 * u((t - 1.2) / 4);
        if (lake) lake.position.y = -4 * u((t - 0.8) / 4);
        if (t - E.spray > 0.1 && t > 0.35) {
          E.spray = t;
          fx.burst(E.K.x, E.K.y, -E.K.d, { hex: [0xffffff, 0xcfe8f7], n: 4, speed: 5, up: 3, grav: 9, life: 0.8, size: 0.32 }, E.k);
          fx.burst(E.toe.x, WATER + 1, -E.toe.d, { hex: [0xffffff, 0xdff0fa, 0x9fd0ea], n: 9, speed: 8, up: 9, grav: 10, life: 1.3, size: 0.5, grow: 0.8 }, E.k);
        }
      }
      return {
        fix: {
          mesh: glob,
          burst: { hex: [0xb9b7ae, 0x8f8d86, 0xd6d3c8], n: 22, speed: 4.5, up: 4, grav: 12, life: 0.8, size: 0.32 },
          onLand(x, z, i) { const b = Z[i]; if (b) fx.splat(b.x, b.d, b.rx * 0.72, 0xdedcd3, 10, 0.97, b.rot, b.rd * 0.72); },
        },
        ending,
        aimLift: i => (Z[i] ? Math.max(1, Math.hypot(Z[i].x, Z[i].d) / 95) * 5 : 9),
        airDrop() { pump = { t: 0 }; },
        sync(state) {
          state.spots.forEach((s, i) => {
            if (shown[i] === s.stage) return;
            if (shown[i]) leaks[i][shown[i] - 1].visible = false;
            shown[i] = s.stage;
            if (s.stage) (leaks[i][s.stage - 1] || (leaks[i][s.stage - 1] = leak(i, s.stage))).visible = true;
          });
          const ready = !state.beacon || state.beacon.ready;
          for (const m of hopMats) m.color.copy(m.userData.on).multiplyScalar(ready ? 1 : 0.35);
        },
        animate(clock, dt) {
          if (end) stepEnding(clock, dt);
          for (let i = 0; i < Z.length; i++) if (shown[i]) { const m = leaks[i][shown[i] - 1].userData.mist; m.position.y = 0.35 * Math.sin(clock * 2.2 + i * 1.3); }
          floats.forEach((m, i) => { let s = 1; if (pump) { const u = pump.t * 3 - i; s = 1 + 1.6 * Math.max(0, 1 - Math.abs(u - Math.floor(u / 4) * 4 - 1)); } m.scale.setScalar(s); m.position.y = WATER + 0.2 + 0.08 * Math.sin(clock * 1.6 + i); });
          if (pump) { pump.t += dt; if (pump.t > 7) pump = null; }
        },
      };
    },
  });
}
