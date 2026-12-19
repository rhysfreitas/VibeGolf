// The Old West town: the Shooting Gallery's second scene, drawn from its data (src/minigames/gallery/oldwest.js) to
// the grey-box Rhys approved (round 2, tools/minigames/shooting-gallery/west/west.html): a mining town under a cliff.
// What every scene shares (ground, rock, the booth, the plates) is gallery-scene.js; this is the town's own: a hot
// bright day with warm haze, dust roads, the mine built up the cliff's ledges (ore bin, chute, assay shack, ladders,
// the headframe and its wheel, the tunnel mouth), the trestle running away from the tunnel to the bank's mesa with
// four ore carts that roll on between swings, the saloon and the street under it, the jail, the corral, and the open
// right: the ranch gate, a covered wagon, the water tower far back, the church on its hill, cacti kept out from in
// front of the targets, and far buttes, tall behind the cliff and low on the open side.
// Everything that stands still is merged into one mesh; the carts and the headframe's wheel are their own.

import { createGalleryScene } from './gallery-scene.js';
import { floorBelow } from '../gallery-logic.js';

export function createOldWestTown(container, SC) {
  return createGalleryScene(container, SC, {
    sky: {
      // the grey-box's light: late morning in the desert, the sun high behind you and a little right
      turbidity: 4, rayleigh: 1.0, mie: 0.005, mieG: 0.8, elev: 62, az: 12,
      sunColor: 0xfff4dc, sunInt: 2.35, exposure: 0.8, hemiSky: 0xf6ead8, hemiGround: 0xc8a67c, hemiInt: 1.0,
      fogColor: 0xeedfc8, fogNear: 150, fogFar: 720, shadowBox: 150,
    },
    ground: { lo: [0.85, 0.75, 0.57], hi: [0.8, 0.66, 0.5] },
    rock: [0xe0b090, 0xd29f80, 0xe8bc9c, 0xc8967a, 0xdcaa8a], rockTop: 0xe8cfa8,
    wood: 0xa8805a, dark: 0x6b523c, tin: 0x8d6a52,
    sign: 'OLD WEST SHOOTING GALLERY',
    tag: { bg: '#e9dcc0', fg: '#3a2a1c', edge: '#6b523c' },   // a painted board
    scenery,
  });
}

function scenery({ scene, SC, GY, R, std, glow, shadowed, far, hides, smoke, flock, critter, ticks }) {
  const WOOD = 0xb89068, DARK = 0x86684c, PLANK = 0xc49c72, IRON = 0x5a544f;
  /* ---------------- a merger: every still thing goes into one flat-shaded, vertex-coloured mesh ---------------- */
  const pos = [], cl = [], col = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
  const put = (geo, color, m) => {
    const g = geo.index ? geo.toNonIndexed() : geo; g.applyMatrix4(m);
    const p = g.attributes.position.array; col.set(color).convertSRGBToLinear();
    for (let i = 0; i < p.length; i += 3) { pos.push(p[i] * K, p[i + 1], p[i + 2]); cl.push(col.r, col.g, col.b); }
  };
  // the town is squeezed sideways (SC.SQUEEZE, the projector's view): every still thing is squeezed here, so a place
  // read from SC's data (already squeezed) goes in through U
  const K = SC.SQUEEZE || 1, U = x => x / K;
  const at = (x, y, z, ry = 0, rz = 0, rx = 0, s = ONE) => M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), s).clone();
  const box = (w, h, d, c, x, y, z, ry = 0, parent = null) => put(new THREE.BoxGeometry(w, h, d), c, parent ? parent.clone().multiply(at(x, y, z, ry)) : at(x, y, z, ry));
  const rod = (a, b, r, c, sides = 6) => { // a round timber between two points
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
    const m = new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()), ONE);
    put(new THREE.CylinderGeometry(r, r, L, sides), c, m);
  };
  const levelAt = (x, d) => floorBelow(SC, x, 1e4, -d);

  /* ---------------- dust roads: the way in, the street, the saloon's front, out across the open range ---------------- */
  {
    const disc = () => new THREE.CircleGeometry(4.2, 12).rotateX(-Math.PI / 2);
    const road = pts => { for (let i = 0; i < pts.length - 1; i++) { const [x0, y0, d0] = pts[i], [x1, y1, d1] = pts[i + 1], n = Math.ceil(Math.hypot(x1 - x0, d1 - d0) / 3); for (let k = 0; k <= n; k++) { const t = k / n; put(disc(), 0xe9d6b0, at(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 0.07, -(d0 + (d1 - d0) * t))); } } };
    road([[0, GY, 12], [4, GY, 40], [9, GY, 58]]); road([[4, -3.9, 68], [0, -3.9, 79], [-3, -3.9, 88]]); road([[-6, 2.9, 113], [4, 2.9, 114], [12, 2.9, 116]]);
    road([[12, GY, 58], [30, GY, 80], [52, GY, 104]]); road([[62, -1.7, 126], [80, -1.7, 146], [98, -1.7, 170]]);
  }

  /* ---------------- the mine, built up the cliff's ledges ---------------- */
  for (const b of SC.BOXES.filter(b => b.id === 'assay shack')) { box(U(b.hw * 2), b.y1 - b.y0 - 0.45, b.hd * 2, 0xa9825c, U(b.x), (b.y0 + b.y1 - 0.45) / 2, -b.d); box(U(b.hw * 2) + 1, 0.5, b.hd * 2 + 1, 0x6f5a4a, U(b.x), b.y1 - 0.2, -b.d); }
  rod([-22.6, 13.2, -67], [-25.5, -2.2, -54.5], 0.9, 0x8b6e50);                   // the ore chute, down to the bin
  for (const [x, y0, y1, d] of [[-31, 1, 6.9, 60.6], [-45, 6.9, 13.6, 66.6], [-29, 13.6, 21.5, 72.5]]) { // ladders, ledge to ledge
    rod([x - 0.5, y0, -d], [x - 0.5, y1, -d], 0.08, DARK); rod([x + 0.5, y0, -d], [x + 0.5, y1, -d], 0.08, DARK);
    for (let y = y0 + 0.5; y < y1; y += 0.7) box(1, 0.08, 0.08, DARK, x, y, -d);
  }
  const hx = -39.3, hz = -77.5;                                                    // the headframe on the top ledge
  rod([hx - 3, 21.5, hz], [hx, 27.6, hz + 1], 0.25, 0x7a5f45); rod([hx + 3, 21.5, hz], [hx, 27.6, hz + 1], 0.25, 0x7a5f45); rod([hx, 21.5, hz - 5], [hx, 27.6, hz + 1], 0.25, 0x7a5f45);
  const wheel = new THREE.Group(); wheel.position.set(hx * K, 24.6, hz + 1.6); wheel.lookAt(0, 10, 0); scene.add(wheel);
  { const im = std(IRON, { flatShading: true }); wheel.add(new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.3, 8, 22), im)); for (let i = 0; i < 4; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.2, 0.2), im); sp.rotation.z = i * Math.PI / 4; wheel.add(sp); } shadowed(wheel); }
  rod([-47.5, 21.5, -75], [-47.5, 26.4, -75], 0.12, DARK);                         // the flag's pole
  box(4.4, 3.8, 3, 0x1d1b1a, -24.2, 21.2, -75.4, 0.9); box(4.2, 3.4, 2.4, 0x1d1b1a, -16.8, 2.7, -58, 0.3);   // the tunnel's mouth, the lower adit

  /* ---------------- the trestle from the tunnel away to the bank's mesa ---------------- */
  {
    const F0 = SC.TRESTLE.from || 0, V = f => { const p = SC.deckAt(f); return new THREE.Vector3(U(p[0]), p[1], -p[2]); };
    // a stretch of deck with its rails and bents between two points of the line
    const stretch = (f0, f1, bents) => {
      const a = V(f0), b2 = V(f1), dir = b2.clone().sub(a), len = dir.length(), ux = dir.clone().normalize(), side = new THREE.Vector3(-ux.z, 0, ux.x).normalize();
      const along = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), ux), P = t => a.clone().lerp(b2, t);
      const lay = (w, h, dp, c, t, dy, off = 0) => put(new THREE.BoxGeometry(w, h, dp), c, new THREE.Matrix4().compose(P(t).add(new THREE.Vector3(0, dy, 0)).addScaledVector(side, off), along, ONE));
      lay(len, 0.9, 3.4, WOOD, 0.5, -0.45); for (const s of [-0.9, 0.9]) lay(len, 0.18, 0.18, 0x3a3a3a, 0.5, 0.1, s);
      for (const t of bents) { // two splayed legs and two cross ties each, down to whatever is under them
        const p = P(t), gy = levelAt(p.x * K, -p.z), sp = 1.6 + (p.y - gy) * 0.12;
        for (const s of [-1, 1]) { const top = p.clone().addScaledVector(side, s * 1.2).add(new THREE.Vector3(0, -0.9, 0)), bot = p.clone().addScaledVector(side, s * sp); bot.y = gy; rod([top.x, top.y, top.z], [bot.x, bot.y, bot.z], 0.26, DARK); }
        for (const f of [0.3, 0.62]) { const a1 = p.clone().addScaledVector(side, -(1.2 + (sp - 1.2) * f)), b1 = p.clone().addScaledVector(side, 1.2 + (sp - 1.2) * f); a1.y = b1.y = p.y - 0.9 - (p.y - 0.9 - gy) * f; rod([a1.x, a1.y, a1.z], [b1.x, b1.y, b1.z], 0.12, DARK); }
      }
      return lay;
    };
    const lay = stretch(0, 1, [0.12, 0.275, 0.43, 0.585, 0.74, 0.895]);
    if (F0 < 0) stretch(F0, 0, [0.12, 0.4, 0.68, 0.94]);         // the climb over the cliff and out of the view
    // the ore shed on the mesa that swallows the carts
    { const sh = SC.TRESTLE.shed || 0.93; lay(6.5, 0.4, 5.6, 0x7a3a2a, sh + 0.05, 5.7); for (const s of [-2.6, 2.6]) lay(6.5, 5.6, 0.35, WOOD, sh + 0.05, 2.8, s); lay(0.35, 5.6, 5.4, WOOD, sh + 0.09, 2.8); lay(0.3, 4.4, 3.4, 0x141210, sh + 0.012, 2.3); }
  }
  /* ---------------- the saloon on its bench, the street under the trestle ---------------- */
  {
    const b = SC.BOXES.find(q => q.id === 'saloon'), G0 = at(U(b.x), b.y0, -b.d, b.rot);
    box(28, 13.5, 9, 0xb48a62, 0, 6.75, 0, 0, G0); box(29.4, 18.4, 0.7, 0xc39a70, 0, 9.2, 4.7, 0, G0); box(30, 0.5, 5, PLANK, 0, 0.25, 7, 0, G0); box(29.4, 0.45, 4.2, PLANK, 0, 7.6, 6.9, 0, G0);
    for (const x of [-13.8, -6.9, 0, 6.9, 13.8]) box(0.45, 7.4, 0.45, DARK, x, 3.9, 8.7, 0, G0);
    box(29.4, 0.3, 0.3, DARK, 0, 8.9, 8.9, 0, G0);
  }
  /* ---------------- the jail and bank on the mesa where the trestle lands ---------------- */
  for (const b of SC.BOXES.filter(q => q.id === 'jail')) { box(U(b.hw * 2), 6.4, b.hd * 2, 0xb9a184, U(b.x), b.y0 + 3.2, -b.d, b.rot); box(U(b.hw * 2) + 0.6, 0.5, b.hd * 2 + 0.8, 0x6f5a4a, U(b.x), b.y0 + 6.6, -b.d, b.rot); }
  { const shy = SC.TARGETS.find(t => t.hidden); if (shy) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: 0x1d1b1a })); m.scale.set(3.2, 2.6, 1); m.position.set(shy.x, shy.y - 0.5, -(shy.d + 1.0)); m.rotation.y = Math.atan2(-shy.x, shy.d); scene.add(m); } }

  /* ---------------- the foreground: the corral's fence (the plunger and stagecoach are their targets' props) ---------------- */
  for (let i = 0; i < 8; i++) box(0.25, 1.5, 0.25, DARK, -13 + i * 2.4, -5.25, -42 - i * 0.4);
  box(18, 0.16, 0.16, DARK, -4.6, -4.9, -43.4, -0.16); box(18, 0.16, 0.16, DARK, -4.6, -5.5, -43.4, -0.16);

  /* ---------------- the open right: the ranch gate, a covered wagon, the water tower way back, the church ---------------- */
  for (const b of SC.BOXES.filter(q => q.id === 'water tower')) {
    const tx = U(b.x), tz = -b.d, base = levelAt(b.x, b.d - 9);
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) rod([tx + sx * 5.6, base, tz + sz * 5.6], [tx + sx * 4, b.y0, tz + sz * 4], 0.36, DARK);
    for (const y of [1, 5.6]) for (const [a, c] of [[[1, 1], [-1, 1]], [[1, -1], [-1, -1]], [[1, 1], [1, -1]], [[-1, 1], [-1, -1]]]) { const k = 5.6 - (y + 1.7) / 12.7 * 1.6; rod([tx + a[0] * k, y, tz + a[1] * k], [tx + c[0] * k, y + 3.4, tz + c[1] * k], 0.18, DARK); }
    box(9.8, 0.6, 9.8, WOOD, tx, b.y0 + 0.3, tz); put(new THREE.CylinderGeometry(5.6, 5.2, b.y1 - b.y0 - 0.6, 14), 0xa9825c, at(tx, (b.y0 + 0.6 + b.y1) / 2, tz)); put(new THREE.ConeGeometry(6.3, 4, 14), 0x7a5d48, at(tx, b.y1 + 2, tz));
  }
  { const [body, steeple] = SC.BOXES.filter(q => q.id === 'church');
    box(U(body.hw * 2), body.y1 - body.y0, body.hd * 2, 0xf0e8d8, U(body.x), (body.y0 + body.y1) / 2, -body.d);
    put(new THREE.CylinderGeometry(0.01, U(body.hw) * 1.42, 4.8, 4, 1), 0x6f5a4a, at(U(body.x), body.y1 + 2.4, -body.d, Math.PI / 4, 0, 0, new THREE.Vector3(1, 1, body.hd / U(body.hw))));
    box(U(steeple.hw * 2), steeple.y1 - steeple.y0, steeple.hd * 2, 0xf0e8d8, U(steeple.x), (steeple.y0 + steeple.y1) / 2, -steeple.d);
    put(new THREE.ConeGeometry(U(steeple.hw) * 1.7, 7, 4), 0x6f5a4a, at(U(steeple.x), steeple.y1 + 3.5, -steeple.d, Math.PI / 4)); }

  /* ---------------- cacti: only where they don't stand in front of a target ---------------- */
  {
    const cactus = (x, y, d, h) => {
      const c = 0x6f8f5a; put(new THREE.CylinderGeometry(h * 0.07, h * 0.08, h, 7), c, at(x, y + h / 2, -d));
      for (const s of [-1, 1]) { if (R() < 0.25) continue; const ay = y + h * (0.35 + R() * 0.2), al = h * (0.25 + R() * 0.15);
        put(new THREE.CylinderGeometry(h * 0.05, h * 0.05, h * 0.18, 6), c, at(x + s * h * 0.14, ay, -d, 0, Math.PI / 2)); put(new THREE.CylinderGeometry(h * 0.05, h * 0.05, al, 6), c, at(x + s * h * 0.22, ay + al / 2, -d)); }
    };
    const onRoad = (x, d) => [[0, 12, 9, 58], [12, 58, 52, 104], [62, 126, 98, 170]].some(([x0, d0, x1, d1]) => { const ex = x1 - x0, ed = d1 - d0, f = Math.max(0, Math.min(1, ((x - x0) * ex + (d - d0) * ed) / (ex * ex + ed * ed))); return Math.hypot(x - x0 - ex * f, d - d0 - ed * f) < 6.5; });
    for (let i = 0; i < 170; i++) {
      const d = 22 + R() * 230, x = (R() - 0.5) * (120 + d * 0.9) + d * 0.25, h = 4 + R() * 5;
      if (x < -12 || (Math.abs(x - 4) < 14 && d < 70) || onRoad(x, d)) continue;
      const y = levelAt(x * K, d);
      if (y > GY + 0.5 && Math.abs(y + 1.7) > 0.1) continue;                // the desert floor and the far bench only: not the street, the benches or the rock
      if (!hides(x * K, y, d, h, 0.3)) cactus(x, y, d, h);
    }
  }

  /* ---------------- far buttes: tall behind the cliff on the left, low and far on the open right ---------------- */
  {
    const tone = [0xb98a6c, 0xc79a7e];
    for (let i = 0; i < 14; i++) {
      const a = -1.25 + 2.5 * i / 13, r = 540 + R() * 160, w = 60 + R() * 90, hh = a < 0 ? 70 + R() * 90 : 22 + R() * 38;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.8, w, hh, 9), new THREE.MeshLambertMaterial({ color: tone[i % 2], flatShading: true, fog: false, emissive: tone[i % 2], emissiveIntensity: 0.25 }));
      m.position.set(Math.sin(a) * r, GY + hh / 2, -Math.cos(a) * r - 40); m.rotation.y = R() * 3; scene.add(m);
    }
  }

  // the one merged mesh
  {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.computeVertexNormals();
    scene.add(shadowed(new THREE.Mesh(g, std(0xffffff, { vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }))));
  }
  void glow; void far;

  /* ---------------- life at high noon: stove smoke, dust, tumbleweeds, vultures, horses in the corral ---------------- */
  const T = n => SC.TARGETS.find(t => t.name === n);
  const pipe = T('Stovepipe'), sal = SC.BOXES.find(q => q.id === 'saloon');
  if (pipe) smoke(pipe.x, pipe.y + 2, -pipe.d, { n: 10, rise: 14, size: 6, op: 0.3, color: 0xe6ddd0, drift: [2, 0] });
  if (sal) smoke(sal.x + 9 * K, sal.y1 + 1, -sal.d, { n: 10, rise: 16, size: 7, op: 0.28, color: 0xe6ddd0, drift: [2, 0] });
  for (const [x, d] of [[58, 96], [30, 60], [84, 132]]) smoke(x * K, GY + 0.5, -d, { n: 9, rise: 7, size: 9, op: 0.16, color: 0xe9d6b0, drift: [5, -1], life: 9 });   // dust lifting off the range
  { // tumbleweeds bowling across the open side, slowly
    const g = new THREE.IcosahedronGeometry(1, 1), m = std(0xb89a6a, { flatShading: true, wireframe: false });
    for (const [d, sp, r, ph] of [[66, 2.2, 1.3, 0], [112, 1.7, 1.6, 40], [150, 1.4, 1.9, 90]]) {
      const b = new THREE.Mesh(g, m); b.scale.setScalar(r); b.castShadow = true; scene.add(b);
      ticks.push((clock) => { const x = 14 + ((clock * sp + ph) % 130); b.position.set(x * K, (x > 55 && d > 120 ? -1.7 : GY) + r + Math.abs(Math.sin(clock * 2 + ph)) * 0.8, -d - x * 0.1); b.rotation.z = -clock * sp / r; });
    }
  }
  flock(-44 * K, 62, -96, 34, 3, 0x2a2420, 0.09, 3.4);
  critter('Pack mule', -9.5 * K, GY, 46, 2.6); critter('Longhorn steer', 1.5 * K, GY, 47, 2.6, true);

  return {
    animate(clock, dt) { wheel.rotateZ(dt * 0.35); },
  };
}
