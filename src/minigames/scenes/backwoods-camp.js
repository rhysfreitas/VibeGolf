// The Backwoods camp: the Shooting Gallery's first scene, drawn from its data (src/minigames/gallery/backwoods.js).
// Blockout (12 December 2026, claude/brief-shooting-gallery.md): a timber-and-tin booth with four bays round the tee,
// stacked ledge stone as irregular drums (the same outlines the ball hits), the creek stepping down its terraces, the
// cabin on its shelf, the windmill tower, the far pond, the ridge and its lookout tower, canyon walls either side, and
// the 48 targets as painted plates on posts, each with its glowing dot. The gags are stubbed: a plate pops, spins,
// flips, swings, rocks or shakes on the spot and resets. The art pass makes them real props and critters.
//
// API: setLayout(lay) · setAim(i|null) · hitTarget(i, { bull }) · surprise(name) · setOwner(i, mark|null)
//      setLive(bay) · burst(p, color) · pick(ndcX, ndcY) → target index or -1 · animate(clock, dt)

import { createStage, rng } from '../../world/stage.js';
import { slabR, floorBelow, groundFor } from '../gallery-logic.js';

const SET_COL = { bluff: '#7a5a3a', windmill: '#8a3a2a', front: '#3a5a7a', creek: '#2f6a6a', cabin: '#6a3a5a', mesa: '#8a6a2a', far: '#3a6a3a' };

function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
}

export function createBackwoodsCamp(container, scene0) {
  const SC = scene0, GY = SC.GY;
  const st = createStage(container, {
    // blockout light: a low warm sun from behind and left of the booth, so the camp is lit and the dots read
    turbidity: 5, rayleigh: 1.8, mie: 0.006, mieG: 0.84, elev: 11, az: 205,
    sunColor: 0xffc890, sunInt: 2.5, exposure: 0.6, hemiSky: 0xb8cce8, hemiGround: 0x5a4a36, hemiInt: 0.5,
    fogColor: 0xd6cdbd, fogNear: 260, fogFar: 1700, shadowBox: 150,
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
      const h = (far(x, z) - GY) / 70, n = R() * 0.06;
      col.setRGB(0.36 + h * 0.22 + n, 0.42 + h * 0.06 + n, 0.24 + n).convertSRGBToLinear(); cols.set([col.r, col.g, col.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, std(0xffffff, { vertexColors: true })); m.receiveShadow = true; scene.add(m);
  }

  /* ---------------- rock: every slab as an irregular drum of stacked ledge stone, one merged mesh ---------------- */
  // Each slab's side is built in strata about 2 m thick, each set back a little from the outline the ball hits (never
  // out past it), with smooth normals round the drum and a tone per bed; the top is a mossy, grassy ledge.
  {
    const pos = [], nrm = [], cl = [], idx = [];
    const TONES = [[0.62, 0.53, 0.42], [0.56, 0.5, 0.43], [0.66, 0.57, 0.45], [0.52, 0.46, 0.39]];
    const N = 56, lin = c => new THREE.Color().setRGB(...c).convertSRGBToLinear();
    const hash = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
    for (const s of SC.SLABS) {
      const t = TONES[s.tone % 4], ring = [], nr = [];
      for (let k = 0; k < N; k++) {
        const a = k / N * Math.PI * 2, r = slabR(s, a), x = Math.cos(a) * s.rx * r, z = Math.sin(a) * s.rz * r;
        ring.push([x, z]);
        const gx = Math.cos(a) / s.rx, gz = Math.sin(a) / s.rz, L = Math.hypot(gx, gz); nr.push([gx / L, gz / L]);
      }
      const y0 = s.y0 <= GY ? GY - 1 : s.y0, rows = Math.max(1, Math.round((s.y1 - y0) / 2.1));
      for (let j = 0; j < rows; j++) {
        const ya = y0 + (s.y1 - y0) * j / rows, yb = y0 + (s.y1 - y0) * (j + 1) / rows, inset = 1 - 0.035 * hash(s.i, j) - (j === rows - 1 ? 0 : 0.01);
        const shade = 0.82 + 0.3 * hash(s.i + 9, j), c0 = lin(t.map(v => v * shade * 0.88)), c1 = lin(t.map(v => v * shade));
        const v0 = pos.length / 3;
        for (let k = 0; k <= N; k++) {
          const [x, z] = ring[k % N], [nx, nz] = nr[k % N];
          pos.push(s.x + x * inset, ya, -(s.d + z * inset), s.x + x * inset, yb, -(s.d + z * inset));
          nrm.push(nx, 0, -nz, nx, 0, -nz); cl.push(c0.r, c0.g, c0.b, c1.r, c1.g, c1.b);
          if (k) { const v = v0 + k * 2; idx.push(v - 2, v - 1, v, v - 1, v + 1, v); }
        }
        // a lip on top of each bed, so the strata read as ledges from below
        if (j < rows - 1) {
          const v1 = pos.length / 3, inset2 = 1 - 0.035 * hash(s.i, j + 1) - 0.01;
          for (let k = 0; k <= N; k++) { const [x, z] = ring[k % N]; pos.push(s.x + x * inset, yb, -(s.d + z * inset), s.x + x * inset2, yb, -(s.d + z * inset2)); nrm.push(0, 1, 0, 0, 1, 0); cl.push(c1.r, c1.g, c1.b, c1.r, c1.g, c1.b); if (k) { const v = v1 + k * 2; idx.push(v - 2, v, v - 1, v - 1, v, v + 1); } }
        }
      }
      // the top: a fan from the centre, moss and grass on the ledge
      const topIn = 1 - 0.035 * hash(s.i, rows - 1), g0 = lin([0.42, 0.46, 0.27]), g1 = lin([0.5, 0.5, 0.33]);
      const c = pos.length / 3; pos.push(s.x, s.y1, -s.d); nrm.push(0, 1, 0); cl.push(g0.r, g0.g, g0.b);
      for (let k = 0; k < N; k++) { pos.push(s.x + ring[k][0] * topIn, s.y1, -(s.d + ring[k][1] * topIn)); nrm.push(0, 1, 0); cl.push(g1.r, g1.g, g1.b); }
      for (let k = 0; k < N; k++) idx.push(c, c + 1 + k, c + 1 + (k + 1) % N);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, std(0xffffff, { vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })); shadowed(m); scene.add(m);
  }

  /* ---------------- water: the creek stepping down its terraces, the pool, the far pond ---------------- */
  {
    const wm = std(0x2a4a52, { roughness: 0.4, metalness: 0, envMapIntensity: 0.3 });
    const rib = (pts, w, y) => { // a ribbon along [x, d] points at height y
      const pos = [], idx = [];
      pts.forEach(([x, d], k) => { const [x2, d2] = pts[Math.min(k + 1, pts.length - 1)], [x1, d1] = pts[Math.max(k - 1, 0)], ex = x2 - x1, ed = d2 - d1, L = Math.hypot(ex, ed) || 1, nx = -ed / L * w / 2, nd = ex / L * w / 2;
        pos.push(x + nx, y, -(d + nd), x - nx, y, -(d - nd)); if (k) { const v = k * 2; idx.push(v - 2, v - 1, v, v - 1, v + 1, v); } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((v, k) => (k % 3 === 1 ? 1 : 0)), 3)); g.setIndex(idx);
      const m = new THREE.Mesh(g, wm); m.receiveShadow = true; scene.add(m);
    };
    rib([[2, 4], [-1, 18], [1, 34], [-1, 46], [3, 58], [2, 64]], 7, GY + 0.08);          // the creek under the booth
    rib([[2, 64], [4, 72], [0, 84], [2, 90]], 5, -3.9 + 0.06);                          // the camp's terrace
    rib([[2, 90], [6, 98], [5, 108], [2, 113]], 4, 1.7 + 0.06);                          // the yard's terrace
    rib([[2, 141], [-2, 150], [3, 162], [0, 176]], 14, 11.2 + 0.06);                    // the far pond
    const pool = new THREE.Mesh(new THREE.CircleGeometry(9, 32), std(0x284650, { roughness: 0.9, envMapIntensity: 0.2 })); pool.rotation.x = -Math.PI / 2; pool.position.set(-19, GY + 0.1, -52); scene.add(pool);
    // falls: down the bluff into the pool, and down each step of the creek
    const fm = new THREE.MeshStandardMaterial({ color: 0xd8e8ee, roughness: 0.3, transparent: true, opacity: 0.75 });
    const fall = (x, d, y0, y1, w, rot = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, y1 - y0), fm); m.position.set(x, (y0 + y1) / 2, -d); m.rotation.y = rot; scene.add(m); };
    fall(-24, 55.5, GY, 0.6, 3, 0.5); fall(2.5, 63.7, GY, -3.9, 4.5); fall(2.2, 89.5, -3.9, 1.7, 3.5); fall(1.5, 139.5, 1.7, 11.2, 5);
  }

  /* ---------------- the cabin on its shelf, the windmill tower, the lookout tower ---------------- */
  const wood = std(0x7a5636), darkWood = std(0x4e3826), tin = std(0x8a8f92, { roughness: 0.5, metalness: 0.4 });
  for (const b of SC.BOXES) {
    const g = new THREE.Group(); g.position.set(b.x, 0, -b.d); g.rotation.y = b.rot;
    const body = new THREE.Mesh(new THREE.BoxGeometry(b.hw * 2, b.y1 - b.y0, b.hd * 2), wood); body.position.y = (b.y0 + b.y1) / 2; g.add(body);
    for (let y = b.y0 + 0.9; y < b.y1; y += 1.8) { const log = new THREE.Mesh(new THREE.BoxGeometry(b.hw * 2 + 0.6, 0.35, b.hd * 2 + 0.6), darkWood); log.position.y = y; g.add(log); }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(b.hw * 2 + 2.4, 0.5, b.hd * 2 + 2.4), tin); roof.position.y = b.y1 + 0.25; g.add(roof);
    const porch = new THREE.Mesh(new THREE.BoxGeometry(b.hw * 2, 0.4, 3.6), darkWood); porch.position.set(0, b.y0 + 0.2, b.hd + 1.8); g.add(porch);
    scene.add(shadowed(g));
  }
  const beam = (a, b, w = 0.5, m = wood) => { // a timber between two points
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), o = new THREE.Mesh(new THREE.BoxGeometry(w, L, w), m);
    o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); o.castShadow = true; scene.add(o); return o;
  };
  { // the windmill tower: a splayed timber tower behind its targets, decks, a boom, the wheel on top
    const cx = 33.5, cd = 63.5, top = 22.6;
    const legs = [[-5, -5], [5, -5], [5, 5], [-5, 5]];
    legs.forEach(([x, d]) => beam([cx + x, GY, -(cd + d)], [cx + x * 0.25, top, -(cd + d * 0.25)], 0.7));
    for (const [y, k] of [[1.8, 0.82], [7.5, 0.6], [13.2, 0.42]]) {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(10 * k + 3, 0.35, 10 * k + 3), darkWood); deck.position.set(cx, y, -cd); scene.add(shadowed(deck));
    }
    beam([cx + 2, 6.5, -cd + 1], [cx + 7, 6.5, -cd + 1], 0.4); beam([cx + 6.5, 6.5, -cd + 1], [cx + 5.8, 6.4, -cd + 4], 0.12);
    beam([cx - 4, 13.4, -cd], [cx + 4, 13.4, -cd], 0.4);
    const hub = new THREE.Group(); hub.position.set(cx, top + 0.6, -cd + 2.2); scene.add(hub);
    for (let k = 0; k < 12; k++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.2, 0.1), tin); bl.position.y = 2.2; const arm = new THREE.Group(); arm.rotation.z = k / 12 * Math.PI * 2; arm.add(bl); hub.add(arm); }
    var windHub = hub;
    const vane = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.5, 5), tin); vane.position.set(cx, top + 0.6, -cd - 3); scene.add(vane);
  }
  { // the lookout tower on the ridge, under the bell
    const x = 29.2, d = 192, top = 17.4, base = 16.5 - 6;
    for (const [a, b] of [[-2.5, -2.5], [2.5, -2.5], [2.5, 2.5], [-2.5, 2.5]]) beam([x + a, base, -(d + b)], [x + a * 0.6, top + 9, -(d + b * 0.6)], 0.5);
    const plat = new THREE.Mesh(new THREE.BoxGeometry(5, 0.4, 5), darkWood); plat.position.set(x, top - 0.3, -d - 1); scene.add(shadowed(plat));
    const cap = new THREE.Mesh(new THREE.ConeGeometry(4, 2.5, 4), tin); cap.position.set(x, top + 10, -d); cap.rotation.y = Math.PI / 4; scene.add(cap);
  }
  // the cave at the mesa's foot (the shy one lives in it): a dark mouth behind its eyes
  { const shy = SC.TARGETS.find(t => t.hidden); if (shy) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 28), std(0x0a0806, { roughness: 1 })); m.scale.set(6, 4.6, 1); m.position.set(shy.x, shy.y + 0.3, -(shy.d + 1.6)); m.rotation.y = Math.atan2(-shy.x, shy.d); scene.add(m); } }

  // pines along the canyon floor and up the far slopes (scenery: kept off the line of play)
  {
    const pine = new THREE.ConeGeometry(1, 1, 7); pine.translate(0, 0.5, 0);
    const trunk = new THREE.CylinderGeometry(0.15, 0.2, 1, 5); trunk.translate(0, 0.5, 0);
    const spots = [];
    for (let k = 0; k < 220; k++) {
      const x = (R() - 0.5) * 320, d = 20 + R() * 300;
      if (Math.abs(x) < 60 + d * 0.06 && d < 230) continue;                 // keep the valley open
      const y = Math.max(groundAt(x, -d), far(x, -d)); spots.push([x, y, d, 8 + R() * 14]);
    }
    const crowns = new THREE.InstancedMesh(pine, std(0x2f4a2a), spots.length), trunks = new THREE.InstancedMesh(trunk, darkWood, spots.length), M = new THREE.Matrix4();
    spots.forEach(([x, y, d, h], k) => { M.makeScale(h * 0.28, h, h * 0.28).setPosition(x, y + h * 0.25, -d); crowns.setMatrixAt(k, M); M.makeScale(1, h * 0.3, 1).setPosition(x, y, -d); trunks.setMatrixAt(k, M); });
    crowns.castShadow = true; scene.add(crowns, trunks);
  }

  /* ---------------- the booth ---------------- */
  const B = SC.BOOTH, lanterns = [], mats = [];
  {
    const g = new THREE.Group(), W = B.x1 - B.x0, cx = (B.x0 + B.x1) / 2, depth = B.back + B.front;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(W, 0.3, depth), wood); deck.position.set(cx, -0.15, (B.back - B.front) / 2); g.add(deck);
    // stilts down to the creek
    for (const x of [B.x0 + 0.3, cx, B.x1 - 0.3]) for (const z of [-B.front + 0.3, B.back - 0.3]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, -GY, 0.5), darkWood); p.position.set(x, GY / 2 - 0.3, z); g.add(p); }
    // corner posts, the front beam, the tin roof
    for (const x of [B.x0 + 0.2, B.x1 - 0.2]) for (const z of [-B.front + 0.2, B.back - 0.2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.4, B.roof.front, 0.4), wood); p.position.set(x, B.roof.front / 2, z); g.add(p); }
    const fb = new THREE.Mesh(new THREE.BoxGeometry(W, B.beam.y1 - B.beam.y0, 0.35), darkWood); fb.position.set(cx, (B.beam.y0 + B.beam.y1) / 2, -B.front + 0.17); g.add(fb);
    const sign = canvasTex(1024, 96, (c, w, h) => { c.fillStyle = '#3a2618'; c.fillRect(0, 0, w, h); c.fillStyle = '#f1e2c0'; c.textAlign = 'center'; c.font = '700 62px "Rye", Georgia, serif'; c.fillText('BACKWOODS SHOOTING GALLERY', w / 2, 70); });
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.7, (B.beam.y1 - B.beam.y0) * 0.9), new THREE.MeshStandardMaterial({ map: sign, roughness: 0.8 })); sg.position.set(cx, (B.beam.y0 + B.beam.y1) / 2, -B.front - 0.01); sg.rotation.y = Math.PI; g.add(sg);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, 0.12, depth + 0.8), tin); roof.position.set(cx, B.roof.front + 0.3, (B.back - B.front) / 2); roof.rotation.x = -0.06; g.add(roof);
    // the back wall, side counters and rails
    const back = new THREE.Mesh(new THREE.BoxGeometry(W, B.roof.front, 0.2), darkWood); back.position.set(cx, B.roof.front / 2, B.back); g.add(back);
    for (const [x0, x1] of [[B.x0, B.bays[0] - 1.5], [B.bays[3] + 1.5, B.x1]]) { const c = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, B.counter, depth - 1), wood); c.position.set((x0 + x1) / 2, B.counter / 2, (B.back - B.front) / 2 + 0.5); g.add(c); }
    for (const x of [B.x0 + 0.1, B.x1 - 0.1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, depth), wood); r.position.set(x, 1.1, (B.back - B.front) / 2); g.add(r); }
    // the bays: a mat each, a number on the beam, rifles on a ledge between them (wall pegs, set dressing)
    B.bays.forEach((x, k) => {
      const mat = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.03, 1.1), std(0x355a32, { roughness: 1 })); mat.position.set(x, 0.015, 0.35); g.add(mat); mats.push(mat);
      const num = canvasTex(64, 64, (c) => { c.fillStyle = '#f1e2c0'; c.beginPath(); c.arc(32, 32, 28, 0, 7); c.fill(); c.fillStyle = '#3a2618'; c.textAlign = 'center'; c.font = '700 40px Georgia, serif'; c.fillText(String(k + 1), 32, 46); });
      const n = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36), new THREE.MeshBasicMaterial({ map: num, toneMapped: false })); n.position.set(x, (B.beam.y0 + B.beam.y1) / 2, -B.front + 0.355); g.add(n);
    });
    // lanterns hung from the beam between the bays and at the ends
    for (const x of [B.x0 + 0.7, B.x1 - 0.7]) { // at the ends, clear of the view down the range
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.22), glow(0xffc070)); l.position.set(x, B.beam.y0 - 0.45, -B.front + 0.4); g.add(l); lanterns.push(l);
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.3, 0.03), darkWood); h.position.set(x, B.beam.y0 - 0.15, -B.front + 0.4); g.add(h);
    }
    const lamp = new THREE.PointLight(0xffb060, 0.6, 12, 2); lamp.position.set(0, 3.6, 0.5); g.add(lamp);
    scene.add(shadowed(g));
  }

  /* ---------------- the targets: painted plates on posts, each with its glowing dot ---------------- */
  const plates = [], dotMat = () => new THREE.MeshBasicMaterial({ color: 0x6dff7a, toneMapped: false, transparent: true, opacity: 0.95 });
  const postMat = std(0x5a4128), plateBack = new THREE.BoxGeometry(1, 1, 0.2).translate(0, 0, -0.1);
  for (const t of SC.TARGETS) {
    const g = new THREE.Group(), face = new THREE.Group(); g.add(face);
    let tex = null;
    if (!t.hidden) tex = canvasTex(256, 192, (c, w, h) => {
      c.fillStyle = '#efe4c8'; c.fillRect(0, 0, w, h);
      c.lineWidth = 16; c.strokeStyle = SET_COL[t.set] || '#555'; c.strokeRect(8, 8, w - 16, h - 16);
      c.fillStyle = '#2a1e14'; c.textAlign = 'center'; c.font = '700 28px "Saira Semi Condensed", "Arial Narrow", sans-serif';
      const words = t.name.split(' '), lines = []; let ln = '';
      for (const wd of words) { const tr = ln ? ln + ' ' + wd : wd; if (c.measureText(tr).width > w - 44 && ln) { lines.push(ln); ln = wd; } else ln = tr; }
      lines.push(ln); lines.forEach((l, k) => c.fillText(l, w / 2, 40 + k * 28));
      c.font = '600 20px "Saira Semi Condensed", sans-serif'; c.fillStyle = '#6a5a48'; c.fillText(`${t.no} · ${t.points}`, w / 2, h - 24);
    });
    // the plate: a painted face (one draw) on a timber backing (one draw); the face is what a tap picks
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), t.hidden ? std(0x080605, { roughness: 1 }) : std(0xffffff, { map: tex, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
    plate.position.z = 0.1; face.add(plate);   // (no shadow on the face: its own backing would streak it)
    if (!t.hidden) { const back = new THREE.Mesh(plateBack, postMat); back.castShadow = true; face.add(back); plate.userData.back = back; }
    let dot = null, eyes = null;
    if (!t.hidden) { dot = new THREE.Mesh(new THREE.CircleGeometry(1, 32), dotMat()); dot.position.z = 0.2; face.add(dot); }
    else { // the shy one: no dot, just two eyes in the dark
      eyes = new THREE.Group(); for (const x of [-0.17, 0.17]) { const e = new THREE.Mesh(new THREE.CircleGeometry(0.08, 16), glow(0xffe27a)); e.position.set(x, 0.12, 0.2); eyes.add(e); } face.add(eyes);
    }
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1, 0.35), postMat); post.castShadow = true; g.add(post);
    const mark = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, toneMapped: false })); mark.visible = false; g.add(mark);
    g.rotation.y = Math.atan2(-t.x, t.d);   // face the tee
    scene.add(g);
    plates.push({ t, g, face, plate, dot, eyes, post, mark, anim: null, owner: null });
  }

  // the aim marker: a chevron bobbing over the target you're aiming at
  const aimMark = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.2, 4), glow(0xffe27a)); aimMark.rotation.x = Math.PI; aimMark.visible = false; scene.add(aimMark);
  let aimI = -1, lay = null;

  function setLayout(L) {
    lay = L;
    L.targets.forEach((t, k) => {
      const P = plates[k], foot = t.y - t.h / 2, fl = floorBelow(SC, t.x, foot + 0.02, t.z);
      P.g.position.set(t.x, 0, t.z);
      P.face.position.y = t.y; P.plate.scale.set(t.w, t.h, 1); if (P.plate.userData.back) P.plate.userData.back.scale.set(t.w, t.h, 1);
      if (P.dot) P.dot.scale.setScalar(t.bullR);
      if (P.eyes) P.eyes.scale.setScalar(Math.min(t.w, t.h));
      const gap = foot - fl; P.post.visible = gap > 0.15 && !t.hidden; P.post.scale.y = Math.max(0.01, gap + 0.2); P.post.position.y = fl + gap / 2;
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
    if (P.dot) P.dot.material.color.set(m && m.locked ? 0xffd54a : 0x6dff7a);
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
      lanterns.forEach((l, k) => l.material.color.setRGB(1, 0.75, 0.44).multiplyScalar(flash > 0 ? (Math.floor(clock * 8 + k) % 2 ? 2 : 0.6) : 1 + 0.08 * Math.sin(clock * 7 + k * 2)));
      if (windHub) windHub.rotation.z += dt * 0.5;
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
