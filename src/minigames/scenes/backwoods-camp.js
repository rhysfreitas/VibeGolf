// The Backwoods camp: the Shooting Gallery's first scene, drawn from its data (src/minigames/gallery/backwoods.js).
// It is drawn to the grey-box Rhys approved (book 2, tools/minigames/shooting-gallery/book2/scene.html; redrawn from
// it on 12 December 2026 after the first blockout lost its look): a bright day with pale haze, a timber booth framing
// the view (posts, beam, knee braces, lanterns, plank deck), stacked ledge stone as faceted stones inside the outlines
// the ball hits, the creek stepping down pool to pool, the cabin, the windmill tower, the lookout tower, the camp's
// props, three-tier pines kept out from in front of the targets, two layers of far mountains, and the 48 targets as
// see-through plates, each with its glowing dot. The gags are stubbed: a plate pops, spins, flips, swings, rocks or
// shakes on the spot and resets. The art pass makes them real props and critters.
//
// API: setLayout(lay) · setAim(i|null) · hitTarget(i, { bull }) · surprise(name) · setOwner(i, mark|null)
//      setLive(bay) · burst(p, color) · pick(ndcX, ndcY) → target index or -1 · animate(clock, dt)

import { createStage, rng } from '../../world/stage.js';
import { slabR, floorBelow, groundFor } from '../gallery-logic.js';

function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
}

export function createBackwoodsCamp(container, scene0) {
  const SC = scene0, GY = SC.GY;
  const st = createStage(container, {
    // the grey-box's light (book 2): a bright day, the sun high behind you and a little left, so every face toward the tee is lit, pale haze with distance
    turbidity: 3, rayleigh: 1.1, mie: 0.004, mieG: 0.8, elev: 44, az: 345,
    sunColor: 0xffecd0, sunInt: 2.4, exposure: 0.95, hemiSky: 0xdfe9f5, hemiGround: 0xa89a80, hemiInt: 1.0,
    fogColor: 0xdde7ef, fogNear: 140, fogFar: 700, shadowBox: 150,
  });
  const { scene } = st;
  const R = rng(77), col = new THREE.Color();
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });
  const glow = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
  const shadowed = (o, cast = true) => { o.traverse(m => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } }); return o; };
  st.aimShadows(new THREE.Vector3(0, 0, -70));

  /* ---------------- the ground: the creek bottom, rising to hills past the canyon ---------------- */
  const physGround = groundFor(SC);
  const far = (x, z) => { const d = -z, out = Math.max(Math.abs(x) - 120, d - 250, -d - 40, 0); return GY + Math.min(1, out / 160) ** 1.6 * 70; };
  // what the ball's shadow lands on: the highest surface under it (deck, rock tops, the cabin's roof, the ground)
  const groundAt = (x, z) => Math.max(floorBelow(SC, x, 1e4, z), physGround(x, z));
  {
    const g = new THREE.PlaneGeometry(2, 2, 160, 160); g.rotateX(-Math.PI / 2);
    const P = g.attributes.position, cols = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      const u = P.getX(i), v = P.getZ(i), x = 140 * u + 2200 * Math.sign(u) * Math.abs(u) ** 4, z = -90 + 170 * v + 2200 * Math.sign(v) * Math.abs(v) ** 4;
      P.setXYZ(i, x, far(x, z) - 0.02, z);
      const h = (far(x, z) - GY) / 70, n = (R() - 0.5) * 0.04;
      col.setRGB(0.5 + h * 0.1 + n, 0.62 + h * 0.03 + n, 0.38 + h * 0.12 + n).convertSRGBToLinear(); cols.set([col.r, col.g, col.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, std(0xffffff, { vertexColors: true, roughness: 1 })); m.receiveShadow = true; scene.add(m);
  }

  /* ---------------- rock: every slab as stacked ledge stone, faceted, one merged mesh ---------------- */
  // The grey-box's look (book 2, the one Rhys approved): each slab is a pile of flat stones about 2.5 m thick, every
  // stone a 13-sided block with its own turn, size and tone, a little narrower at its top than at its foot so the next
  // one overhangs it. No stone reaches out past the outline the ball hits (gallery-logic.js slabR); the top stone of a
  // slab is nearly the full outline, so a target on a ledge stands on rock you can see.
  {
    const pos = [], cl = [];
    const ROCK = [0xc9b496, 0xb9a58c, 0xd4bfa0, 0xad9b85, 0xc2ad90].map(c => new THREE.Color(c));
    const N = 13, c0 = new THREE.Color(), c1 = new THREE.Color();
    const tri = (a, b, c, k) => { pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) cl.push(k.r, k.g, k.b); };
    for (const s of SC.SLABS) {
      const y0 = s.y0 <= GY ? GY - 1 : s.y0, n = Math.max(1, Math.round((s.y1 - y0) / 2.6)), h = (s.y1 - y0) / n, ph = R() * 6.283;
      for (let i = 0; i < n; i++) {
        const top = i === n - 1, k = top ? 0.99 : 0.9 + 0.09 * R(), turn = ph + i * 0.7, ox = top ? 0 : (R() - 0.5) * s.rx * 0.03, od = top ? 0 : (R() - 0.5) * s.rz * 0.03;
        const ya = y0 + h * i, yb = ya + h, lo = [], hi = [];
        for (let j = 0; j < N; j++) {
          const a = turn + j / N * 6.2832, f = slabR(s, a) * k * (1 - 0.035 * R()), x = Math.cos(a) * s.rx, d = Math.sin(a) * s.rz;
          lo.push([s.x + ox + x * f, ya, -(s.d + od + d * f)]); hi.push([s.x + ox + x * f * 0.93, yb, -(s.d + od + d * f * 0.93)]);
        }
        c0.copy(ROCK[(i + s.tone + (R() < 0.5 ? 1 : 0)) % ROCK.length]).multiplyScalar(0.92 + R() * 0.16).convertSRGBToLinear();
        c1.copy(c0).multiplyScalar(1.06);
        const mid = [s.x + ox, yb, -(s.d + od)];
        for (let j = 0; j < N; j++) {
          const j2 = (j + 1) % N;
          tri(lo[j], lo[j2], hi[j], c0); tri(hi[j], lo[j2], hi[j2], c0);   // the stone's face
          tri(mid, hi[j], hi[j2], c1);                                    // its top
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, std(0xffffff, { vertexColors: true, roughness: 1, envMapIntensity: 0.5 })); shadowed(m); scene.add(m);
  }

  /* ---------------- water: the creek stepping down toward you, pool to pool, with falls between ---------------- */
  {
    const wm = std(0x6fa9cf, { roughness: 0.35, envMapIntensity: 0.6 });
    const pool = (x, d, rx, rz, y) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 28), wm); m.rotation.x = -Math.PI / 2; m.scale.set(rx, rz, 1); m.position.set(x, y, -d); m.receiveShadow = true; scene.add(m); };
    const fm = new THREE.MeshLambertMaterial({ color: 0xbfe0f2, side: THREE.DoubleSide });
    const fall = (x, d, w, y0, y1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, y1 - y0), fm); m.position.set(x, (y0 + y1) / 2, -d); scene.add(m); };
    pool(2, 160, 13, 9, 11.3); fall(1, 139.2, 5, 1.8, 11.2); pool(4, 99, 5, 7, 1.78); fall(4, 88.4, 4, -3.8, 1.7); pool(4, 76, 3.5, 9, -3.82); fall(4.5, 63.3, 3.5, -5.9, -3.9);
    pool(3, 50, 15, 7.5, GY + 0.08); pool(-19, 50, 6.5, 5, GY + 0.1); fall(-24.2, 63.5, 2.4, GY, 6.0);
    // the creek running on under the booth
    const rib = (pts, w, y) => {
      const p = [], idx = [];
      pts.forEach(([x, d], k) => { const [x2, d2] = pts[Math.min(k + 1, pts.length - 1)], [x1, d1] = pts[Math.max(k - 1, 0)], ex = x2 - x1, ed = d2 - d1, L = Math.hypot(ex, ed) || 1, nx = -ed / L * w / 2, nd = ex / L * w / 2;
        p.push(x + nx, y, -(d + nd), x - nx, y, -(d - nd)); if (k) { const v = k * 2; idx.push(v - 2, v - 1, v, v - 1, v + 1, v); } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, wm); m.receiveShadow = true; scene.add(m);
    };
    rib([[1, -8], [2, 4], [-1, 18], [1, 34], [2, 46]], 7, GY + 0.06);
  }

  /* ---------------- the cabin on its shelf, the windmill tower, the lookout tower, the camp's props ---------------- */
  const wood = std(0x8b6a4a), darkWood = std(0x5e4734), tin = std(0x8d6a52, { roughness: 0.7 }), pale = std(0xd8d2c4);
  const prop = (w, h, d, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof m === 'number' ? std(m) : m); o.position.set(x, y, z); o.rotation.y = ry; scene.add(shadowed(o)); return o; };
  for (const b of SC.BOXES) {
    const g = new THREE.Group(); g.position.set(b.x, 0, -b.d); g.rotation.y = b.rot;
    const body = new THREE.Mesh(new THREE.BoxGeometry(b.hw * 2, b.y1 - b.y0, b.hd * 2), std(0xa07a55)); body.position.y = (b.y0 + b.y1) / 2; g.add(body);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(b.hw * 2 + 2.4, 0.6, b.hd * 2 + 2.4), std(0x6f5a4a)); roof.position.y = b.y1 + 0.3; g.add(roof);
    const porch = new THREE.Mesh(new THREE.BoxGeometry(b.hw * 2 + 2, 0.5, 5), wood); porch.position.set(0, b.y0 + 0.25, b.hd + 2.2); g.add(porch);
    for (const x of [-13, -4.5, 4.5, 13]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5, 0.5), darkWood); p.position.set(x * b.hw / 13.5, b.y0 + 2.5, b.hd + 4.2); g.add(p); }
    scene.add(shadowed(g));
  }
  const beam = (a, b, w = 0.5, m = wood) => { // a timber between two points
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), o = new THREE.Mesh(new THREE.BoxGeometry(w, L, w), m);
    o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); o.castShadow = true; scene.add(o); return o;
  };
  let windHub = null;
  { // the windmill tower: a splayed timber tower behind its targets, four decks, a boom, the wheel on top facing you
    const cx = 33, cd = 59;
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) beam([cx + sx * 5, GY, -cd + sz * 5], [cx + sx * 1.5, 21.5, -cd + sz * 1.5], 0.6);
    for (const [y, hw] of [[1.8, 4.3], [7.6, 3.5], [13.3, 2.7], [19, 1.9]]) prop(hw * 2 + 0.6, 0.4, hw * 2 + 0.6, wood, cx, y, -cd);
    prop(11, 0.35, 0.35, darkWood, cx + 3.5, 8.6, -cd - 2);
    const hub = new THREE.Group(); hub.position.set(cx - 0.5, 23.2, -cd + 2.2); hub.lookAt(0, 10, 0); scene.add(hub);
    for (let k = 0; k < 12; k++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.9, 4.6, 0.12), pale); bl.position.y = 2.9; bl.castShadow = true; const arm = new THREE.Group(); arm.rotation.z = k / 12 * Math.PI * 2; arm.add(bl); hub.add(arm); }
    windHub = hub;
    prop(2.4, 2.2, 2.4, 0x9a8468, 28.7, -5, -55.5, 0.3); prop(2.4, 2, 2.4, 0x9a8468, 37.7, -5.1, -62.5, 0.5);   // the rain barrel's and the well's stands
  }
  { // the lookout tower on the ridge, under the bell
    const x = 29.2, z = -191.5;
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { prop(0.5, 14.4, 0.5, darkWood, x + sx * 3, 18.4, z + sz * 3); prop(0.4, 4, 0.4, darkWood, x + sx * 3.6, 27.6, z + sz * 3.6); }
    prop(8.5, 0.5, 8.5, wood, x, 25.6, z);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(6.2, 3, 4), std(0x6f5a4a, { flatShading: true })); cap.position.set(x, 31, z); cap.rotation.y = Math.PI / 4; scene.add(shadowed(cap));
  }
  { // the camp: the old pickup, the mailbox's post, the tent, the campfire, the clothesline
    const g = new THREE.Group(); g.position.set(12.8, GY, -39.5); g.rotation.y = 0.6;
    for (const [w, h, d, c, x, y] of [[5.4, 1.1, 2.2, 0x7d4a3a, 0, 1.1], [2, 1.1, 2.1, 0x7d4a3a, -0.4, 2.1], [0.9, 0.9, 2.3, 0x2a2a2a, -1.8, 0.5], [0.9, 0.9, 2.3, 0x2a2a2a, 1.8, 0.5]]) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(c)); o.position.set(x, y, 0); g.add(o); }
    scene.add(shadowed(g));
    prop(0.25, 1.6, 0.25, darkWood, -7.5, -5.2, -33);
    const tent = new THREE.Mesh(new THREE.ConeGeometry(5, 5.2, 4), std(0xc9b58a, { flatShading: true })); tent.position.set(-1.7, -1.3, -84.5); tent.rotation.y = 0.6; scene.add(shadowed(tent));
    const fire = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.6, 7), glow(0xffa23a)); fire.position.set(6.1, -2.7, -73.5); scene.add(fire);
    prop(0.3, 9, 0.3, darkWood, 0.5, 6.2, -107.5); prop(0.3, 9, 0.3, darkWood, 14, 6.2, -107.5); prop(13.5, 0.1, 0.1, 0x333333, 7.25, 10.4, -107.5);
  }
  // the cave at the mesa's foot (the shy one lives in it): a dark mouth behind its eyes
  { const shy = SC.TARGETS.find(t => t.hidden); if (shy) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: 0x1d1b1a })); m.scale.set(3.4, 2.8, 1); m.position.set(shy.x, shy.y - 0.6, -(shy.d + 1.2)); m.rotation.y = Math.atan2(-shy.x, shy.d); scene.add(m); } }

  /* ---------------- far mountains: pale, layered, behind everything (the wrap) ---------------- */
  {
    const cone = new THREE.ConeGeometry(1, 1, 6); cone.translate(0, 0.5, 0);
    for (const [n, r0, r1, c, h0] of [[16, 520, 660, 0x7f90a1, 62], [14, 820, 1000, 0xa3b1bf, 105]]) {
      const im = new THREE.InstancedMesh(cone, new THREE.MeshLambertMaterial({ color: c, flatShading: true, fog: false }), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      for (let i = 0; i < n; i++) {
        const a = -1.35 + 2.7 * (i + R() * 0.5) / (n - 1), r = r0 + R() * (r1 - r0), w = (110 + R() * 90) * r / 590;
        q.setFromEuler(e.set(0, R() * 3, 0)); M.compose(new THREE.Vector3(Math.sin(a) * r, GY - 5, -Math.cos(a) * r - 40), q, new THREE.Vector3(w, (h0 + R() * 60) * r / 590, w)); im.setMatrixAt(i, M);
      }
      scene.add(im);
    }
  }

  /* ---------------- pines: three-tier, pale green, never standing in front of a target ---------------- */
  {
    const rects = SC.TARGETS.map(t => { const Z = t.d + 4.5; return { u: t.x / Z, v: (t.y - 1.6) / Z, w: t.w * 1.35 / Z, h: t.h * 1.35 / Z, d: t.d }; });
    const spots = [];
    const tryPine = (x, y, d, h) => {
      const Z = d + 4.5, u = x / Z, v0 = (y - 1.6) / Z, v1 = (y + h - 1.6) / Z, hw = h * 0.26 / Z;
      for (const r of rects) if (d < r.d + 3 && Math.abs(u - r.u) < hw + r.w / 2 + 0.008 && v1 > r.v - r.h / 2 - 0.008 && v0 < r.v + r.h / 2 + 0.008) return;
      spots.push([x, y, d, h]);
    };
    for (let i = 0; i < 300; i++) {
      const d = 25 + R() * 230, x = (R() - 0.5) * (120 + d * 0.9);
      if (Math.abs(x) < 14 && d < 70) continue;
      const y = floorBelow(SC, x, 1e4, -d); if (y > GY + 0.5 && y < 16) continue;      // not on the ledges and terraces (those are placed by hand below)
      if (Math.hypot(x - 3, (d - 50) / 0.6) < 17) continue;                             // nor in the creek's pool
      tryPine(x, Math.max(y, GY), d, 7 + R() * 7);
    }
    for (let i = 0; i < 90; i++) { const x = (R() - 0.5) * 520, d = 240 + R() * 200; spots.push([x, far(x, -d), d, 9 + R() * 9]); }   // up the far slopes
    for (const [x, y, d, h] of [[-41, 0.6, 56, 6], [-26, 0.6, 66, 5], [-39, 6.2, 71, 5], [46, 3.5, 121, 7], [28, 3.5, 122, 6], [-34, 2.9, 128, 9], [-8, 2.9, 127, 8], [44, 11, 124, 6], [-12, 11.2, 172, 8], [14, 11.2, 174, 9], [-36, 23.6, 75, 3.5]]) tryPine(x, y, d, h);
    const M = new THREE.Matrix4(), lm = c => std(c, { flatShading: true, roughness: 1 });
    const part = (geo, mat, f) => { const im = new THREE.InstancedMesh(geo, mat, spots.length); spots.forEach((s, k) => { f(s, M); im.setMatrixAt(k, M); }); im.castShadow = true; im.receiveShadow = true; scene.add(im); };
    const cone = new THREE.ConeGeometry(1, 1, 7), trunk = new THREE.CylinderGeometry(0.7, 1, 1, 6);
    part(trunk, lm(0x6b5440), ([x, y, d, h], M) => M.makeScale(h * 0.05, h * 0.3, h * 0.05).setPosition(x, y + h * 0.15, -d));
    for (const [r, hh, at, c] of [[0.24, 0.5, 0.45, 0x4f7a52], [0.18, 0.42, 0.7, 0x55825a], [0.11, 0.32, 0.9, 0x5b8a60]]) part(cone, lm(c), ([x, y, d, h], M) => M.makeScale(h * r, h * hh, h * r).setPosition(x, y + h * at, -d));
  }

  /* ---------------- the booth: a timber frame round you (posts, beam, braces, lanterns, counters, plank deck) ---------------- */
  const B = SC.BOOTH, lanterns = [], mats = [];
  {
    const g = new THREE.Group(), W = B.x1 - B.x0, cx = (B.x0 + B.x1) / 2, depth = B.back + B.front, cz = (B.back - B.front) / 2;
    const planks = canvasTex(512, 64, (c, w, h) => { for (let k = 0; k < 16; k++) { c.fillStyle = k % 2 ? '#a98561' : '#9d7a58'; c.fillRect(k * w / 16, 0, w / 16, h); c.fillStyle = 'rgba(60,40,24,0.35)'; c.fillRect(k * w / 16, 0, 2, h); } });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(W, 0.3, depth), [wood, wood, new THREE.MeshStandardMaterial({ map: planks, roughness: 0.9 }), wood, wood, wood]); deck.position.set(cx, -0.15, cz); g.add(deck);
    // stilts down to the creek
    for (const x of [B.x0 + 0.3, cx, B.x1 - 0.3]) for (const z of [-B.front + 0.3, B.back - 0.3]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, -GY, 0.5), darkWood); p.position.set(x, GY / 2 - 0.3, z); g.add(p); }
    // corner posts, the front beam, the roof with its battens
    for (const x of [B.x0 + 0.25, B.x1 - 0.25]) for (const z of [-B.front + 0.25, B.back - 0.25]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, B.roof.front, 0.5), darkWood); p.position.set(x, B.roof.front / 2, z); g.add(p); }
    const fb = new THREE.Mesh(new THREE.BoxGeometry(W, B.beam.y1 - B.beam.y0, 0.42), darkWood); fb.position.set(cx, (B.beam.y0 + B.beam.y1) / 2, -B.front + 0.21); g.add(fb);
    const sign = canvasTex(1024, 96, (c, w, h) => { c.fillStyle = '#3a2618'; c.fillRect(0, 0, w, h); c.fillStyle = '#f1e2c0'; c.textAlign = 'center'; c.font = '700 62px "Rye", Georgia, serif'; c.fillText('BACKWOODS SHOOTING GALLERY', w / 2, 70); });
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.7, (B.beam.y1 - B.beam.y0) * 0.9), new THREE.MeshStandardMaterial({ map: sign, roughness: 0.8 })); sg.position.set(cx, (B.beam.y0 + B.beam.y1) / 2, -B.front - 0.01); sg.rotation.y = Math.PI; g.add(sg);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, 0.14, depth + 0.8), tin); roof.position.set(cx, B.roof.front + 0.36, cz); roof.rotation.x = -0.06; g.add(roof);
    for (let x = B.x0 + 0.3; x < B.x1; x += 0.52) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, depth + 0.6), std(0x6f5240)); r.position.set(x, B.roof.front + 0.27, cz); r.rotation.x = -0.06; g.add(r); }
    // the frame you see from your mat: a post either side of the view (the right one hangs from the beam, clear of
    // the next bays' heads), each with a knee brace and a lantern
    const you = B.bays[B.you], zf = -B.front + 0.21;
    for (const sx of [-1, 1]) {
      const px = you + sx * 5.25, real = px < B.x0 + 0.6 || px > B.x1 - 0.6;
      if (!real) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.46, B.beam.y0 - 2.5, 0.46), darkWood); p.position.set(px, (B.beam.y0 + 2.5) / 2, zf); g.add(p); }
      const kn = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.26, 0.26), darkWood); kn.position.set(px - sx * 0.55, B.beam.y0 - 0.5, zf); kn.rotation.z = sx * 0.8; g.add(kn);
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), glow(0xffd27a)); l.position.set(px - sx * 1.0, B.beam.y0 - 0.95, zf); g.add(l); lanterns.push(l);
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.55, 0.04), std(0x222222)); h.position.set(px - sx * 1.0, B.beam.y0 - 0.5, zf); g.add(h);
    }
    // the back wall, side counters and rails
    const back = new THREE.Mesh(new THREE.BoxGeometry(W, B.roof.front, 0.2), darkWood); back.position.set(cx, B.roof.front / 2, B.back); g.add(back);
    for (const [x0, x1] of [[B.x0, B.bays[0] - 1.5], [B.bays[3] + 1.5, B.x1]]) { const c = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, B.counter, depth - 1), wood); c.position.set((x0 + x1) / 2, B.counter / 2, cz + 0.5); g.add(c); }
    for (const x of [B.x0 + 0.1, B.x1 - 0.1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, depth), wood); r.position.set(x, 1.1, cz); g.add(r); }
    // the bays: a mat each, a number on the beam
    B.bays.forEach((x, k) => {
      const mat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.03, 1.0), std(0x3f7a45, { roughness: 1 })); mat.position.set(x, 0.015, 0.3); g.add(mat); mats.push(mat);
      const num = canvasTex(64, 64, (c) => { c.fillStyle = '#f1e2c0'; c.beginPath(); c.arc(32, 32, 28, 0, 7); c.fill(); c.fillStyle = '#3a2618'; c.textAlign = 'center'; c.font = '700 40px Georgia, serif'; c.fillText(String(k + 1), 32, 46); });
      const n = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36), new THREE.MeshBasicMaterial({ map: num, toneMapped: false })); n.position.set(x, (B.beam.y0 + B.beam.y1) / 2, -B.front + 0.43); g.add(n);
    });
    scene.add(shadowed(g));
  }

  /* ---------------- the targets: see-through plates facing the tee, each with its glowing dot ---------------- */
  // As in the grey-box: a plate is a faint pane with a dark outline, so the camp shows through the crowd of them; the
  // dot is the bright thing. (The art pass turns each into its prop or critter; the plate stays the hit shape.)
  const plates = [], dotMat = () => new THREE.MeshBasicMaterial({ color: 0x2fe04a, toneMapped: false, transparent: true, opacity: 0.95, fog: false, depthWrite: false });
  const plateTex = star => canvasTex(256, 200, (g) => {
    g.fillStyle = 'rgba(255,250,236,0.30)'; g.strokeStyle = 'rgba(30,26,24,0.85)'; g.lineWidth = 7;
    g.beginPath(); g.moveTo(46, 6); g.arcTo(250, 6, 250, 194, 40); g.arcTo(250, 194, 6, 194, 40); g.arcTo(6, 194, 6, 6, 40); g.arcTo(6, 6, 250, 6, 40); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(20,70,28,0.9)'; g.lineWidth = 6; g.beginPath(); g.arc(128, 100, 43, 0, 7); g.stroke();
    g.strokeStyle = 'rgba(20,70,28,0.45)'; g.lineWidth = 4; g.beginPath(); g.arc(128, 100, 60, 0, 7); g.stroke();
    if (star) { g.fillStyle = '#d6281f'; g.font = 'bold 54px sans-serif'; g.fillText('★', 192, 62); }
  });
  const paneMat = star => new THREE.MeshBasicMaterial({ map: plateTex(star), transparent: true, fog: false, depthWrite: false, toneMapped: false });
  const pane = paneMat(false), paneStar = paneMat(true), paneShy = new THREE.MeshBasicMaterial({ color: 0x282420, transparent: true, opacity: 0.35, fog: false, depthWrite: false });
  for (const t of SC.TARGETS) {
    const g = new THREE.Group(), face = new THREE.Group(); g.add(face);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), t.hidden ? paneShy : t.surprise ? paneStar : pane);   // the pane is what a tap picks
    plate.position.z = 0.1; plate.renderOrder = 2; face.add(plate);
    let dot = null, eyes = null;
    if (!t.hidden) { dot = new THREE.Mesh(new THREE.CircleGeometry(1, 32), dotMat()); dot.position.z = 0.2; dot.renderOrder = 3; face.add(dot); }
    else { // the shy one: no dot, just two eyes in the dark
      eyes = new THREE.Group(); for (const x of [-0.17, 0.17]) { const e = new THREE.Mesh(new THREE.CircleGeometry(0.08, 16), glow(0xf2c230)); e.position.set(x, 0.0, 0.2); eyes.add(e); } face.add(eyes);
    }
    const mark = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, toneMapped: false })); mark.visible = false; g.add(mark);
    g.rotation.y = Math.atan2(-t.x, t.d);   // face the tee
    scene.add(g);
    plates.push({ t, g, face, plate, dot, eyes, mark, anim: null, owner: null });
  }

  // the aim marker: a chevron bobbing over the target you're aiming at
  const aimMark = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.2, 4), glow(0xffe27a)); aimMark.rotation.x = Math.PI; aimMark.visible = false; scene.add(aimMark);
  let aimI = -1, lay = null;

  function setLayout(L) {
    lay = L;
    L.targets.forEach((t, k) => {
      const P = plates[k];
      P.g.position.set(t.x, 0, t.z);
      P.face.position.y = t.y; P.plate.scale.set(t.w, t.h, 1);
      if (P.dot) P.dot.scale.setScalar(t.bullR);
      if (P.eyes) P.eyes.scale.setScalar(Math.min(t.w, t.h));
      P.mark.position.y = t.y + t.h / 2 + 1.6; P.mark.scale.setScalar(Math.max(2.2, Math.hypot(t.x, t.z) / 40));
    });
  }

  /* ---------------- hits, gags (stubbed), surprises, claims ---------------- */
  const GAG_LEN = { pop: 1.4, spin: 1.6, flip: 1.8, swing: 1.6, rock: 1.6, shake: 1.2 };
  function hitTarget(i, { bull = false } = {}) {
    const P = plates[i]; if (!P) return;
    P.anim = { kind: P.t.gag, t: 0, len: GAG_LEN[P.t.gag] || 1.4, bull };
    burst([P.t.x, P.face.position.y, -P.t.d + 0.4], bull ? 0x7dff8a : 0xffe0a0, bull ? 90 : 50);
  }
  function wake(i, delay = 0) { const P = plates[i]; if (P && !P.anim) P.anim = { kind: 'pop', t: -delay, len: 1.2 }; }
  let flash = 0;
  function surprise(name) {
    const s = SC.SURPRISES[name]; if (!s) return;
    const ids = s.wakes === 'all' ? plates.map((p, k) => k) : plates.filter(p => s.wakes.includes(p.t.name)).map(p => p.t.i);
    ids.forEach((k, n) => wake(k, 0.4 + n * 0.04));
    if (name === 'Lookout bell' || name === 'Dinner triangle') flash = 3;
  }
  // a claim mark over a plate: { label, color, locked } or null (shapes and a padlock, so it reads without colour)
  const markCache = new Map();
  function markTex(m) {
    const key = `${m.label}|${m.color}|${m.locked}`; if (markCache.has(key)) return markCache.get(key);
    const tex = canvasTex(128, 128, (c, w) => {
      c.fillStyle = m.color; c.strokeStyle = '#111'; c.lineWidth = 6;
      c.beginPath(); c.arc(64, 56, 40, 0, 7); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '800 44px "Saira Semi Condensed", sans-serif'; c.fillText(m.label, 64, 72);
      if (m.locked) { c.fillStyle = '#111'; c.fillRect(82, 80, 36, 30); c.strokeStyle = '#111'; c.lineWidth = 6; c.beginPath(); c.arc(100, 80, 11, Math.PI, 0); c.stroke(); c.fillStyle = '#ffd54a'; c.fillRect(88, 86, 24, 18); }
      void w;
    });
    markCache.set(key, tex); return tex;
  }
  function setOwner(i, m) {
    const P = plates[i]; if (!P) return; P.owner = m;
    P.mark.visible = !!m; if (m) { P.mark.material.map = markTex(m); P.mark.material.needsUpdate = true; }
    if (P.dot) P.dot.material.color.set(m && m.locked ? 0xffb81f : 0x2fe04a);
  }
  function setLive(bay) { mats.forEach((m, k) => m.material.color.set(k === bay ? 0x467f3e : 0x2c4229)); }

  /* ---------------- sparks on a hit ---------------- */
  const bursts = [];
  function burst(p, color = 0xffe0a0, n = 60) {
    const pos = new Float32Array(n * 3), vel = [];
    for (let k = 0; k < n; k++) { pos.set(p, k * 3); const a = R() * 6.283, e = R() * 1.3; vel.push([Math.cos(a) * Math.cos(e) * 5, 3 + R() * 6, Math.sin(a) * Math.cos(e) * 5]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const P = new THREE.Points(g, new THREE.PointsMaterial({ color, size: 0.5, transparent: true, depthWrite: false, toneMapped: false }));
    P.frustumCulled = false; scene.add(P); bursts.push({ P, vel, t: 0 });
  }

  /* ---------------- picking: which plate is under a tap ---------------- */
  const ray = new THREE.Raycaster(), faces = plates.map(p => p.plate);
  function pick(nx, ny) {
    ray.setFromCamera({ x: nx, y: ny }, st.camera);
    const h = ray.intersectObjects(faces, false)[0];
    if (h) return plates.findIndex(p => p.plate === h.object);
    // else the nearest plate on screen within a thumb's width
    let best = -1, bd = 0.09; const v = new THREE.Vector3();
    plates.forEach((p, k) => { if (p.t.hidden) return; v.set(p.t.x, p.face.position.y, -p.t.d).project(st.camera); const d = Math.hypot(v.x - nx, (v.y - ny) * 0.6); if (v.z < 1 && d < bd) { bd = d; best = k; } });
    return best;
  }

  const api = {
    ...st, groundAt, surfaceAt: () => 'fairway', setLayout, hitTarget, surprise, setOwner, setLive, burst, pick, plates,
    setAim(i) { aimI = i == null ? -1 : i; aimMark.visible = aimI >= 0; },
    animate(clock, dt) {
      flash = Math.max(0, flash - dt);
      lanterns.forEach((l, k) => l.material.color.setRGB(1, 0.82, 0.48).multiplyScalar(flash > 0 ? (Math.floor(clock * 8 + k) % 2 ? 2 : 0.6) : 1 + 0.08 * Math.sin(clock * 7 + k * 2)));
      if (windHub) windHub.rotateZ(dt * 0.5);
      for (const P of plates) {
        // the dot breathes, so it reads as lit from far off
        if (P.dot) P.dot.material.opacity = 0.8 + 0.2 * Math.sin(clock * 2.4 + P.t.i);
        const A = P.anim, f = P.face;
        f.position.x = 0; f.rotation.set(0, 0, 0);
        if (P.dot) P.dot.position.set(0, 0, 0.2);
        if (!A) continue;
        A.t += dt; if (A.t < 0) continue;
        const u = Math.min(1, A.t / A.len), e = Math.sin(u * Math.PI), h = lay ? lay.targets[P.t.i].h : P.t.h, w = lay ? lay.targets[P.t.i].w : P.t.w;
        if (A.kind === 'pop') f.position.y = (lay ? lay.targets[P.t.i].y : P.t.y) + e * h * 0.5;
        else if (A.kind === 'spin') f.rotation.y = u * Math.PI * 2;
        else if (A.kind === 'flip') f.rotation.x = -Math.min(1, Math.sin(u * Math.PI) * 1.6) * Math.PI / 2;
        else if (A.kind === 'swing') f.rotation.y = Math.sin(u * Math.PI * 3) * (1 - u) * 1.1;
        else if (A.kind === 'rock') f.rotation.z = Math.sin(u * Math.PI * 4) * (1 - u) * 0.35;
        else f.position.x = Math.sin(A.t * 55) * (1 - u) * w * 0.04;
        if (u >= 1) { P.anim = null; f.position.y = lay ? lay.targets[P.t.i].y : P.t.y; }
      }
      if (aimI >= 0 && lay) { const t = lay.targets[aimI], k = Math.max(1, Math.hypot(t.x, t.z) / 45); aimMark.scale.setScalar(k); aimMark.position.set(t.x, t.y + t.h / 2 + 1.2 * k + Math.sin(clock * 4) * 0.3 * k, t.z); aimMark.rotation.y = clock * 1.5; }
      for (let k = bursts.length - 1; k >= 0; k--) {
        const b = bursts[k]; b.t += dt; const P = b.P.geometry.attributes.position;
        for (let i = 0; i < b.vel.length; i++) { const v = b.vel[i]; v[1] -= 9 * dt; P.array[i * 3] += v[0] * dt; P.array[i * 3 + 1] += v[1] * dt; P.array[i * 3 + 2] += v[2] * dt; }
        P.needsUpdate = true; b.P.material.opacity = Math.max(0, 1 - b.t / 1.6);
        if (b.t > 1.6) { scene.remove(b.P); b.P.geometry.dispose(); b.P.material.dispose(); bursts.splice(k, 1); }
      }
    },
  };
  return api;
}
