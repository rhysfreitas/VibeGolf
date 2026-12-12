// The Backwoods camp: the Shooting Gallery's first scene, drawn from its data (src/minigames/gallery/backwoods.js)
// to the grey-box Rhys approved (book 2, tools/minigames/shooting-gallery/book2/scene.html). What every scene shares
// (ground, rock, the booth, the plates) is gallery-scene.js; this is the camp's own: a bright day with pale haze, the
// creek stepping down pool to pool, the cabin, the windmill tower, the lookout tower, the camp's props, three-tier
// pines kept out from in front of the targets, and two layers of far mountains.

import { createGalleryScene } from './gallery-scene.js';
import { floorBelow } from '../gallery-logic.js';

export function createBackwoodsCamp(container, SC) {
  return createGalleryScene(container, SC, {
    sky: {
      // the grey-box's light: a bright day, the sun high behind you and a little left, so every face toward the tee is lit
      turbidity: 3, rayleigh: 1.1, mie: 0.004, mieG: 0.8, elev: 44, az: 345,
      sunColor: 0xffecd0, sunInt: 2.4, exposure: 0.95, hemiSky: 0xdfe9f5, hemiGround: 0xa89a80, hemiInt: 1.0,
      fogColor: 0xdde7ef, fogNear: 140, fogFar: 700, shadowBox: 150,
    },
    ground: { lo: [0.5, 0.62, 0.38], hi: [0.6, 0.65, 0.5] },
    rock: [0xc9b496, 0xb9a58c, 0xd4bfa0, 0xad9b85, 0xc2ad90],
    sign: 'BACKWOODS SHOOTING GALLERY',
    scenery,
  });
}

function scenery({ scene, SC, GY, R, std, glow, shadowed, prop, beam, wood, darkWood, far, hides }) {
  const pale = std(0xd8d2c4);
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
  for (const b of SC.BOXES) {
    const g = new THREE.Group(); g.position.set(b.x, 0, -b.d); g.rotation.y = b.rot;
    const body = new THREE.Mesh(new THREE.BoxGeometry(b.hw * 2, b.y1 - b.y0, b.hd * 2), std(0xa07a55)); body.position.y = (b.y0 + b.y1) / 2; g.add(body);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(b.hw * 2 + 2.4, 0.6, b.hd * 2 + 2.4), std(0x6f5a4a)); roof.position.y = b.y1 + 0.3; g.add(roof);
    const porch = new THREE.Mesh(new THREE.BoxGeometry(b.hw * 2 + 2, 0.5, 5), wood); porch.position.set(0, b.y0 + 0.25, b.hd + 2.2); g.add(porch);
    for (const x of [-13, -4.5, 4.5, 13]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5, 0.5), darkWood); p.position.set(x * b.hw / 13.5, b.y0 + 2.5, b.hd + 4.2); g.add(p); }
    scene.add(shadowed(g));
  }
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
    const spots = [], tryPine = (x, y, d, h) => { if (!hides(x, y, d, h)) spots.push([x, y, d, h]); };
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

  return { animate(clock, dt) { if (windHub) windHub.rotateZ(dt * 0.5); } };
}
