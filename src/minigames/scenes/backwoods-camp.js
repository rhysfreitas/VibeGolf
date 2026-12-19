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
      // art pass 1 (Rhys: the camp at dusk): the last light, low and warm from behind your left shoulder, a violet
      // haze up the valley, so the lanterns, the campfire, the lit windows and the targets' dots glow
      turbidity: 6, rayleigh: 2.2, mie: 0.006, mieG: 0.82, elev: 6, az: 334,
      sunColor: 0xff9a58, sunInt: 1.9, exposure: 0.74, hemiSky: 0x6470b0, hemiGround: 0x4a3c40, hemiInt: 0.8,
      fogColor: 0x8a7fae, fogNear: 110, fogFar: 640, shadowBox: 150,
    },
    night: true,
    ground: { lo: [0.42, 0.52, 0.34], hi: [0.44, 0.48, 0.44] },
    rock: [0xc9b496, 0xb9a58c, 0xd4bfa0, 0xad9b85, 0xc2ad90], rockTop: 0x6f8a52,
    sign: 'BACKWOODS SHOOTING GALLERY',
    scenery,
  });
}

function scenery({ scene, SC, GY, R, std, glow, shadowed, prop, beam, wood, darkWood, far, hides, halo, smoke, waterMat, flock, critter, ticks, softTex }) {
  const pale = std(0xd8d2c4);
  /* ---------------- water: the creek stepping down toward you, pool to pool, with falls between ---------------- */
  {
    const wm = waterMat(0x6f9fc4, { speed: 0.035, rep: 4 });
    const pool = (x, d, rx, rz, y) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 28), wm); m.rotation.x = -Math.PI / 2; m.scale.set(rx, rz, 1); m.position.set(x, y, -d); m.receiveShadow = true; scene.add(m); };
    const fm = waterMat(0xd4e8f4, { fall: true, speed: 0.09, rep: 2 });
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
    const cx = 27, cd = 59;   // 6 m nearer the middle (18 December 2026, the projector's view)
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) beam([cx + sx * 5, GY, -cd + sz * 5], [cx + sx * 1.5, 21.5, -cd + sz * 1.5], 0.6);
    for (const [y, hw] of [[1.8, 4.3], [7.6, 3.5], [13.3, 2.7], [19, 1.9]]) prop(hw * 2 + 0.6, 0.4, hw * 2 + 0.6, wood, cx, y, -cd);
    prop(11, 0.35, 0.35, darkWood, cx + 3.5, 8.6, -cd - 2);
    const hub = new THREE.Group(); hub.position.set(cx - 0.5, 23.2, -cd + 2.2); hub.lookAt(0, 10, 0); scene.add(hub);
    for (let k = 0; k < 12; k++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.9, 4.6, 0.12), pale); bl.position.y = 2.9; bl.castShadow = true; const arm = new THREE.Group(); arm.rotation.z = k / 12 * Math.PI * 2; arm.add(bl); hub.add(arm); }
    windHub = hub;
    prop(2.4, 2.2, 2.4, 0x9a8468, 22.7, -5, -55.5, 0.3); prop(2.4, 2, 2.4, 0x9a8468, 31.7, -5.1, -62.5, 0.5);   // the rain barrel's and the well's stands
  }
  { // the lookout tower on the ridge, under the bell
    const x = 29.2, z = -191.5;
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { prop(0.5, 14.4, 0.5, darkWood, x + sx * 3, 18.4, z + sz * 3); prop(0.4, 4, 0.4, darkWood, x + sx * 3.6, 27.6, z + sz * 3.6); }
    prop(8.5, 0.5, 8.5, wood, x, 25.6, z);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(6.2, 3, 4), std(0x6f5a4a, { flatShading: true })); cap.position.set(x, 31, z); cap.rotation.y = Math.PI / 4; scene.add(shadowed(cap));
  }
  // (the pickup, mailbox, tent and campfire are their targets' props now: gallery-props.js) the clothesline's poles
  prop(0.3, 9, 0.3, darkWood, 0.5, 6.2, -107.5); prop(0.3, 9, 0.3, darkWood, 14, 6.2, -107.5);
  // the cave at the mesa's foot (the shy one lives in it): a dark mouth behind its eyes
  { const shy = SC.TARGETS.find(t => t.hidden); if (shy) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: 0x1d1b1a })); m.scale.set(3.4, 2.8, 1); m.position.set(shy.x, shy.y - 0.6, -(shy.d + 1.2)); m.rotation.y = Math.atan2(-shy.x, shy.d); scene.add(m); } }

  /* ---------------- far mountains: pale, layered, behind everything (the wrap) ---------------- */
  {
    const cone = new THREE.ConeGeometry(1, 1, 6); cone.translate(0, 0.5, 0);
    for (const [n, r0, r1, c, h0] of [[16, 520, 660, 0x6a6a92, 62], [14, 820, 1000, 0x9088ac, 105]]) {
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


  /* ---------------- the cabin as a log cabin: rows of logs on the faces you see ---------------- */
  for (const b of SC.BOXES) {
    const rows = Math.round((b.y1 - b.y0) / 1.3), im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.68, 0.68, 1, 7), std(0x9a7450, { flatShading: true }), rows * 2), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const c = Math.cos(b.rot), sn = Math.sin(b.rot);
    for (let i = 0; i < rows; i++) {
      const y = b.y0 + 0.65 + i * 1.3;
      // the long front (toward the tee) and the near end
      q.setFromEuler(e.set(0, b.rot, Math.PI / 2)); M.compose(new THREE.Vector3(b.x + sn * (b.hd + 0.1), y, -b.d + c * (b.hd + 0.1)), q, new THREE.Vector3(1, b.hw * 2 + 0.8, 1)); im.setMatrixAt(i * 2, M);
      q.setFromEuler(e.set(Math.PI / 2, b.rot, 0)); M.compose(new THREE.Vector3(b.x - c * (b.hw + 0.1), y, -b.d + sn * (b.hw + 0.1)), q, new THREE.Vector3(1, b.hd * 2 + 0.8, 1)); im.setMatrixAt(i * 2 + 1, M);
    }
    im.castShadow = true; im.receiveShadow = true; scene.add(im);
  }

  /* ---------------- dusk: fire light, glows, smoke, fireflies, first stars ---------------- */
  const T = n => SC.TARGETS.find(t => t.name === n);
  const fire = T('Campfire'), chim = T('Chimney'), smk = T('Smokehouse');
  let fireLight = null;
  if (fire) {
    fireLight = new THREE.PointLight(0xff9a4a, 2.2, 80, 1.6); fireLight.position.set(fire.x, fire.y + 2, -fire.d + 3); scene.add(fireLight);
    const h = halo(fire.x, fire.y + 0.5, -fire.d + 2, 16, 0xff9a4a, 0.5); ticks.push((clock) => { const f = 0.85 + 0.15 * Math.sin(clock * 9) * Math.sin(clock * 5.3); fireLight.intensity = 2.2 * f; h.material.opacity = 0.5 * f; });
    smoke(fire.x, fire.y + 2.5, -fire.d, { n: 12, rise: 16, size: 7, op: 0.32, color: 0xcfc8d8 });
  }
  if (chim) smoke(chim.x, chim.y + 3, -chim.d - 1, { n: 12, rise: 20, size: 9, op: 0.36, color: 0xd6d0e0, drift: [1.6, 0] });
  if (smk) smoke(smk.x + 2, smk.y + 5, -smk.d - 2, { n: 8, rise: 12, size: 6, op: 0.28, color: 0xcfc8d8 });
  for (const n of ['Lantern', 'Left window', 'Right window', 'Screen door', 'Treehouse']) { const t = T(n); if (t) halo(t.x, t.y, -t.d + 1.5, Math.max(t.w, t.h) * 1.5, 0xffc070, 0.32); }
  { // fireflies over the creek and the camp
    const n = 70, pos = new Float32Array(n * 3), base = [], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    for (let i = 0; i < n; i++) base.push([(R() - 0.5) * 70, GY + 1 + R() * 7, -(14 + R() * 90), R() * 6.28]);
    const P = new THREE.Points(g, new THREE.PointsMaterial({ map: softTex, color: 0xe8ff8a, size: 1.1, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); P.frustumCulled = false; scene.add(P);
    ticks.push((clock) => { for (let i = 0; i < n; i++) { const b = base[i]; pos[i * 3] = b[0] + Math.sin(clock * 0.4 + b[3]) * 2.5; pos[i * 3 + 1] = b[1] + Math.sin(clock * 0.7 + b[3] * 2) * 1.2 + (Math.sin(clock * 1.3 + b[3] * 5) > 0.2 ? 0 : -500); pos[i * 3 + 2] = b[2] + Math.cos(clock * 0.3 + b[3]) * 2.5; } g.attributes.position.needsUpdate = true; });
  }
  { // the dusk sky: a dome inside the stage's sky, peach at the horizon through rose and violet to deep blue overhead
    const g = new THREE.SphereGeometry(4200, 24, 14), P = g.attributes.position, col = new Float32Array(P.count * 3), c = new THREE.Color();
    const stops = [[-0.2, 0xf2a878], [0.0, 0xf6b488], [0.07, 0xe89aa0], [0.18, 0xa884c0], [0.4, 0x5a62a8], [1, 0x283468]].map(([h, k]) => [h, new THREE.Color(k).convertSRGBToLinear()]);
    for (let i = 0; i < P.count; i++) { const h = P.getY(i) / 4200; let k = 0; while (k < stops.length - 2 && h > stops[k + 1][0]) k++; c.copy(stops[k][1]).lerp(stops[k + 1][1], Math.min(1, Math.max(0, (h - stops[k][0]) / (stops[k + 1][0] - stops[k][0])))); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const dome = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false })); dome.renderOrder = 1; dome.frustumCulled = false; scene.add(dome);
  }
  { // the first stars, high up
    const n = 160, pos = new Float32Array(n * 3), g = new THREE.BufferGeometry();
    for (let i = 0; i < n; i++) { const a = (R() - 0.5) * 3.6, el = 0.42 + R() * 1.0, r = 3800; pos.set([Math.sin(a) * Math.cos(el) * r, Math.sin(el) * r, -Math.cos(a) * Math.cos(el) * r], i * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const P = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xfff4e0, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.75, fog: false, depthWrite: false })); P.frustumCulled = false; scene.add(P);
  }
  /* ---------------- life: geese heading home, deer at the water (scenery: no target on them) ---------------- */
  flock(10, 44, -150, 60, 5, 0x2a2630, 0.07, 3.2);
  critter('Buck', 24, GY, 44, 3.2); critter('Mountain goat', -30, 23.6, 78, 2.4, true);

  return { animate(clock, dt) { if (windHub) windHub.rotateZ(dt * 0.5); } };
}
