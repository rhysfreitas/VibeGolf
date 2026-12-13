// The Mechanical carnival: the Shooting Gallery's third scene, drawn from its data (src/minigames/gallery/carnival.js).
// Rhys's picks (12 December 2026): one giant clockwork machine wall stepping up and back across the whole view, at
// night and all lit up. What every scene shares (ground, the booth, the plates and their props) is gallery-scene.js;
// this is the carnival's own: a night sky with stars, a moon and fireworks, the six shelves with striped valances and
// chasing bulbs, brass gears turning on the wall behind, the marquee, a tower at each end, the duck belt and its two
// cabinets, the carousel's canopy, the swing ride's crown, the coaster's rails, the striker's tower, the big wheel
// with its rim lit, and two searchlights sweeping. Everything that stands still is merged into one mesh. Global THREE.

import { createGalleryScene } from './gallery-scene.js';

export function createCarnivalNight(container, SC) {
  return createGalleryScene(container, SC, {
    sky: {
      // night: the key light is the booth's floods behind you (so every target is lit from the front), a cool fill
      turbidity: 2, rayleigh: 0.2, mie: 0.002, mieG: 0.8, elev: 38, az: 352,
      sunColor: 0xfff0d8, sunInt: 1.55, exposure: 0.95, hemiSky: 0x5a68b0, hemiGround: 0x2c2238, hemiInt: 0.8,
      fogColor: 0x10142c, fogNear: 180, fogFar: 1000, shadowBox: 150,
    },
    night: true,
    ground: { lo: [0.07, 0.09, 0.14], hi: [0.05, 0.06, 0.11] },
    rock: [0x444a5a], wood: 0x8a3a30, dark: 0x4a2622, tin: 0x6a5a6a,
    sign: 'MECHANICAL CARNIVAL',
    tag: { bg: '#7a1f22', fg: '#ffe9a8', edge: '#f2d27a' },
    scenery,
  });
}

function scenery({ scene, SC, GY, R, std, canvasTex, halo, ticks, softTex }) {
  const RED = 0xb5342c, CREAM = 0xf0e4c8, NAVY = 0x1f2a4a, TEAL = 0x23566a, BRASS = 0xc09a44, COPPER = 0xb0603c, IRON = 0x4a4650, PLANK = 0x8a6a4e, GOLD = 0xe0b84a, BLUE = 0x3f6fb0;
  const H = Math.PI / 2, CAMB = 4.5, CAMU = 1.6;

  /* ---------------- a merger: every still thing goes into one vertex-coloured mesh ---------------- */
  const pos = [], cl = [], col = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
  const put = (geo, color, m) => {
    const g = geo.index ? geo.toNonIndexed() : geo; g.applyMatrix4(m);
    const p = g.attributes.position.array; col.set(color).convertSRGBToLinear();
    for (let i = 0; i < p.length; i += 3) { pos.push(p[i], p[i + 1], p[i + 2]); cl.push(col.r, col.g, col.b); }
  };
  const at = (x, y, z, ry = 0, rz = 0, rx = 0) => M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), ONE).clone();
  const box = (w, h, d, c, x, y, z, ry = 0, rz = 0) => put(new THREE.BoxGeometry(w, h, d), c, at(x, y, z, ry, rz));
  // a round thing squashed front to back (a ride's canopy must not reach out over the rows in front of it)
  const flat = (x, y, z, k = 0.22) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(1, 1, k));
  const rod = (a, b, r, c, sides = 6) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), dir = B.clone().sub(A), len = dir.length();
    put(new THREE.CylinderGeometry(r, r, len, sides), c, new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()), ONE));
  };

  /* ---------------- bulbs: three sets that chase ---------------- */
  const bulbs = [[], [], []]; let bn = 0;
  const bulb = (x, y, z) => { bulbs[bn++ % 3].push(x, y, z); };
  const bulbLine = (a, b, step = 2) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / step)); for (let i = 0; i <= n; i++) bulb(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, a[2] + (b[2] - a[2]) * i / n); };

  /* ---------------- the night sky: a dome over the stage's sky, stars, a moon ---------------- */
  {
    const g = new THREE.SphereGeometry(4200, 24, 14), P = g.attributes.position, c0 = new Float32Array(P.count * 3), c = new THREE.Color();
    const stops = [[-0.2, 0x2a2450], [0.0, 0x3a2c5c], [0.06, 0x2a2858], [0.2, 0x141a40], [0.5, 0x0a0e26], [1, 0x05060f]].map(([h, k]) => [h, new THREE.Color(k).convertSRGBToLinear()]);
    for (let i = 0; i < P.count; i++) { const h = P.getY(i) / 4200; let k = 0; while (k < stops.length - 2 && h > stops[k + 1][0]) k++; c.copy(stops[k][1]).lerp(stops[k + 1][1], Math.min(1, Math.max(0, (h - stops[k][0]) / (stops[k + 1][0] - stops[k][0])))); c0.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c0, 3));
    const dome = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false })); dome.renderOrder = 1; dome.frustumCulled = false; scene.add(dome);
    const n = 420, sp = new Float32Array(n * 3), sg = new THREE.BufferGeometry();
    for (let i = 0; i < n; i++) { const a = (R() - 0.5) * 4.4, el = 0.16 + R() * 1.2, r = 3800; sp.set([Math.sin(a) * Math.cos(el) * r, Math.sin(el) * r, -Math.cos(a) * Math.cos(el) * r], i * 3); }
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xfff4e0, size: 2, sizeAttenuation: false, transparent: true, opacity: 0.85, fog: false, depthWrite: false })); stars.frustumCulled = false; scene.add(stars);
    const moon = new THREE.Mesh(new THREE.CircleGeometry(70, 28), new THREE.MeshBasicMaterial({ color: 0xfff6dc, fog: false, toneMapped: false })); moon.position.set(-900, 760, -2600); moon.lookAt(0, 0, 0); scene.add(moon);
    const mh = halo(-900, 760, -2590, 620, 0xbfc8ff, 0.35); mh.material.fog = false;
  }

  /* ---------------- the shelves: plank tops, navy risers, a striped valance and bulbs along each front ---------------- */
  for (const b of SC.BOXES.filter(q => q.id === 'shelf')) {
    const zf = -(b.d - b.hd), zb = -(b.d + b.hd), h = b.y1 - GY, x0 = b.x - b.hw, x1 = b.x + b.hw;
    box(b.hw * 2, h - 0.3, b.hd * 2, b.row % 2 ? TEAL : NAVY, b.x, GY + (h - 0.3) / 2, (zf + zb) / 2);
    box(b.hw * 2 + 0.6, 0.3, b.hd * 2 + 0.6, PLANK, b.x, b.y1 - 0.15, (zf + zb) / 2);
    for (let x = x0, k = 0; x < x1 - 0.01; x += 3, k++) { // the valance: red and cream, scalloped
      const w = Math.min(3, x1 - x); box(w, 2.2, 0.2, k % 2 ? CREAM : RED, x + w / 2, b.y1 - 1.4, zf + 0.12);
      put(new THREE.CylinderGeometry(w / 2, w / 2, 0.2, 10, 1, false, 0, Math.PI), k % 2 ? CREAM : RED, at(x + w / 2, b.y1 - 2.5, zf + 0.12, 0, H, H));
    }
    bulbLine([x0, b.y1 + 0.25, zf + 0.35], [x1, b.y1 + 0.25, zf + 0.35], 2.2);
    for (const x of [x0 - 0.6, x1 + 0.6]) { box(1.2, h + 3, 1.2, BRASS, x, GY + (h + 3) / 2, zf - 0.4); put(new THREE.SphereGeometry(1, 10, 8), GOLD, at(x, b.y1 + 3.6, zf - 0.4)); }   // a brass post and ball at each end
  }

  /* ---------------- the back wall, the marquee, the towers ---------------- */
  const wall = SC.BOXES.find(q => q.id === 'back wall'), wz = -(wall.d - wall.hd);
  box(wall.hw * 2, wall.y1 - GY, wall.hd * 2, 0x241c3a, 0, (wall.y1 + GY) / 2, -wall.d);
  for (let x = -wall.hw; x < wall.hw; x += 12) box(0.8, wall.y1 - GY, 0.5, 0x3a2c58, x, (wall.y1 + GY) / 2, wz + 0.25);       // pilasters
  box(wall.hw * 2 + 2, 1.2, wall.hd * 2 + 1.4, BRASS, 0, wall.y1 + 0.6, -wall.d);
  bulbLine([-wall.hw, wall.y1 + 1.5, wz + 0.8], [wall.hw, wall.y1 + 1.5, wz + 0.8], 3);
  { // the marquee: a lit sign over the wall, with a ring of bulbs
    const tex = canvasTex(1024, 220, (c, w, h) => {
      c.fillStyle = '#7a1f22'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f2d27a'; c.lineWidth = 12; c.strokeRect(14, 14, w - 28, h - 28);
      c.fillStyle = '#ffe9a8'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 118px "Rye", Georgia, serif'; c.fillText('SHOOTING GALLERY', w / 2, h / 2 + 6, w - 90);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(62, 13), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false })); m.position.set(0, wall.y1 + 9.5, wz + 0.4); scene.add(m);
    for (const x of [-26, 26]) rod([x, wall.y1 + 1, wz + 0.2], [x, wall.y1 + 4, wz + 0.2], 0.5, BRASS);
    const a = [-31.5, wall.y1 + 2.8, wz + 0.8], w2 = 63, h2 = 13.4;
    bulbLine(a, [a[0] + w2, a[1], a[2]], 2.4); bulbLine([a[0], a[1] + h2, a[2]], [a[0] + w2, a[1] + h2, a[2]], 2.4); bulbLine(a, [a[0], a[1] + h2, a[2]], 2.4); bulbLine([a[0] + w2, a[1], a[2]], [a[0] + w2, a[1] + h2, a[2]], 2.4);
  }
  for (const t of SC.BOXES.filter(q => q.id === 'tower')) {
    const z = -t.d, h = t.y1 - GY;
    box(t.hw * 2, h, t.hd * 2, 0x5a2a3a, t.x, GY + h / 2, z); box(t.hw * 2 + 1.4, 1, t.hd * 2 + 1.4, BRASS, t.x, t.y1 + 0.5, z);
    for (let y = GY + 8; y < t.y1 - 3; y += 7) box(3, 4, 0.2, 0xffd27a, t.x, y, z + t.hd + 0.08);              // lit windows (merged: a warm panel)
    put(new THREE.SphereGeometry(t.hw * 0.95, 12, 10), RED, new THREE.Matrix4().compose(new THREE.Vector3(t.x, t.y1 + 4.4, z), new THREE.Quaternion(), new THREE.Vector3(1, 1.25, 1)));   // an onion dome
    put(new THREE.ConeGeometry(1.4, 6, 8), GOLD, at(t.x, t.y1 + 12, z)); rod([t.x, t.y1 + 14, z], [t.x, t.y1 + 20, z], 0.14, BRASS);
    box(3.4, 1.6, 0.1, CREAM, t.x + 1.8, t.y1 + 19, z);
    for (const sx of [-1, 1]) bulbLine([t.x + sx * t.hw, GY + 2, z + t.hd + 0.3], [t.x + sx * t.hw, t.y1, z + t.hd + 0.3], 2.4);
  }

  /* ---------------- the duck belt and its two cabinets ---------------- */
  {
    const D = SC.DUCKS, Z = D.d + CAMB, sh = SC.BOXES.find(q => q.id === 'shelf' && q.row === 2);
    for (let x = -D.show * Z; x < D.show * Z; x += 2.4) put(new THREE.ConeGeometry(1.3, 1.5, 4), BLUE, at(x + 1.2, sh.y1 + 0.55, -(D.d - 1.6), Math.PI / 4));     // tin waves in front of the ducks
    box(D.show * 2 * Z, 0.3, 1.4, IRON, 0, sh.y1 + 0.2, -D.d);                                                    // the belt
    for (const c of SC.BOXES.filter(q => q.id === 'cabinet')) {
      const z = -c.d, h = c.y1 - c.y0;
      box(c.hw * 2, h, c.hd * 2, RED, c.x, c.y0 + h / 2, z); box(c.hw * 2 + 0.8, 0.6, c.hd * 2 + 0.8, GOLD, c.x, c.y1 + 0.3, z);
      box(0.2, 3.6, 3.4, 0x120e14, c.x - Math.sign(c.x) * (c.hw + 0.02), c.y0 + 2.6, z + 0.4);                    // the dark mouth the ducks go through
      bulbLine([c.x - c.hw, c.y1 + 0.8, z + c.hd + 0.2], [c.x + c.hw, c.y1 + 0.8, z + c.hd + 0.2], 1.6);
    }
  }

  /* ---------------- the rides: carousel canopy, swing crown, coaster rails, striker tower ---------------- */
  const T = n => SC.TARGETS.find(t => t.name === n), topOf = k => SC.BOXES.find(q => q.id === 'shelf' && q.row === k).y1;
  { // the carousel over its three horses
    const a = T('Carousel horse 1'), b = T('Carousel horse 3'), cx = (a.x + b.x) / 2, z = -(a.d + 3), top = a.y + a.h / 2 + 1.2, r = (b.x - a.x) / 2 + 4.5;
    put(new THREE.CylinderGeometry(r, r, 0.7, 20), GOLD, flat(cx, top, z)); put(new THREE.ConeGeometry(r + 0.6, 3.2, 20), RED, flat(cx, top + 1.9, z));
    for (let i = 0; i < 10; i++) { const an = i / 10 * 6.283; put(new THREE.ConeGeometry(1.1, 3.3, 4), CREAM, at(cx + Math.cos(an) * r * 0.5, top + 1.92, z + Math.sin(an) * r * 0.11)); }
    put(new THREE.SphereGeometry(0.8, 8, 6), GOLD, at(cx, top + 3.8, z)); rod([cx, topOf(3), z], [cx, top, z], 0.7, BRASS, 10);
    put(new THREE.CylinderGeometry(r, r, 0.5, 20), 0x5a2a3a, flat(cx, topOf(3) + 0.25, z));
    for (let i = 0; i < 16; i++) { const an = i / 16 * 6.283; bulb(cx + Math.cos(an) * r, top - 0.2, z + Math.sin(an) * r * 0.22); }
  }
  { // the swing ride's mast and crown over its four chairs
    const a = T('Swing chair 1'), b = T('Swing chair 4'), cx = (a.x + b.x) / 2, z = -(a.d + 2.5), top = a.y + a.h / 2 + 0.6, r = (b.x - a.x) / 2 + 3;
    rod([cx, topOf(5), z], [cx, top + 3, z], 0.8, BRASS, 10); put(new THREE.CylinderGeometry(r, r * 0.8, 1.2, 18), BLUE, flat(cx, top + 0.6, z)); put(new THREE.ConeGeometry(r * 0.9, 3, 18), CREAM, flat(cx, top + 2.7, z));
    put(new THREE.SphereGeometry(0.8, 8, 6), GOLD, at(cx, top + 4.6, z));
    for (let i = 0; i < 14; i++) { const an = i / 14 * 6.283; bulb(cx + Math.cos(an) * r, top, z + Math.sin(an) * r * 0.22); }
  }
  { // the coaster: twin rails along the data's track (drawn only: a ball goes through), ties, a few legs, bulbs
    const C = SC.COASTER, V = p => new THREE.Vector3(p[0], p[1], -p[2]);
    const mid = new THREE.CatmullRomCurve3(C.pts.filter((_, i) => i % 2 === 0 || i === C.pts.length - 1).map(V));
    for (const off of [-0.7, 0.7]) put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mid.points.map(q => q.clone().add(new THREE.Vector3(0, 0, off)))), 260, 0.15, 5), 0xe8e2d6, new THREE.Matrix4());
    put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mid.points.map(q => q.clone().add(new THREE.Vector3(0, -0.5, 0)))), 200, 0.24, 5), RED, new THREE.Matrix4());
    const shelfUnder = (x, d) => { let y = GY; for (const b of SC.BOXES) if (b.id === 'shelf' && Math.abs(x - b.x) <= b.hw && Math.abs(d - b.d) <= b.hd + 4) y = Math.max(y, b.y1); return y; };
    for (let i = 3; i < C.pts.length; i += 3) { const p = C.pts[i]; rod([p[0], p[1] - 0.1, -p[2] - 0.75], [p[0], p[1] - 0.1, -p[2] + 0.75], 0.09, CREAM, 4); }
    for (let s = 12; s < C.len - 6; s += 13) { // legs, only where the track isn't far above what's under it (and never through the loop)
      const p = SC.trackAt(s), fy = shelfUnder(p.x, p.d); if (p.y - fy > 9 || Math.abs(p.tilt) > 0.9) continue;
      rod([p.x, fy, -p.d], [p.x, p.y - 0.6, -p.d], 0.14, CREAM, 4);
    }
    for (let s = 4; s < C.len; s += 4.5) { const p = SC.trackAt(s); bulb(p.x, p.y - 0.9, -p.d + 0.2); }
    // a mouth in each tower for the train to come out of and go into
    for (const e of [C.pts[4], C.pts[C.pts.length - 5]]) { box(1, 6, 5, 0x120e14, e[0], e[1] + 2.4, -e[2]); box(1.4, 0.7, 6, GOLD, e[0], e[1] + 5.7, -e[2]); }
  }
  { // the high striker: a tall board from its puck up to its bell (it leans away, so from the tee it stands upright)
    const p = T('High striker'), b = T('Striker bell'), a0 = [p.x, p.y + p.h / 2, -(p.d + 1)], b0 = [b.x, b.y - b.h / 2 - 0.3, -(b.d + 1)];
    rod(a0, b0, 0.9, CREAM, 4); rod([a0[0], a0[1], a0[2] - 0.2], [b0[0], b0[1], b0[2] - 0.2], 1.2, RED, 4);
    rod([b.x, topOf(3), -(b.d + 1.6)], [b.x, b.y + b.h / 2 + 1, -(b.d + 1.6)], 0.5, BRASS, 6);
    bulbLine([a0[0] + 1.1, a0[1], a0[2] + 0.6], [b0[0] + 1.1, b0[1], b0[2] + 0.6], 1.6);
  }

  /* ---------------- the big wheel: rims, spokes, legs, the gondolas that aren't targets ---------------- */
  {
    const W = SC.WHEEL, cx = W.u * (W.d + CAMB), cy = CAMU + W.v * (W.d + CAMB), z = -(W.d + 1.4), r = W.r + 0.3;
    for (const [rr, zz] of [[r, z], [r, z - 2.2], [r * 0.55, z - 1.1]]) put(new THREE.TorusGeometry(rr, 0.18, 6, 48), CREAM, at(cx, cy, zz));
    for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283, c = Math.cos(an), s = Math.sin(an); rod([cx, cy, z - 1.1], [cx + c * r, cy + s * r, z], 0.09, 0xd8d2c8, 4); rod([cx, cy, z - 1.1], [cx + c * r, cy + s * r, z - 2.2], 0.09, 0xd8d2c8, 4); rod([cx + c * r, cy + s * r, z], [cx + c * r, cy + s * r, z - 2.2], 0.1, CREAM, 4); }
    for (let i = 0; i < 36; i++) { const an = i / 36 * 6.283; bulb(cx + Math.cos(an) * r, cy + Math.sin(an) * r, z + 0.3); }
    for (const sx of [-1, 1]) for (const zz of [z + 0.6, z - 2.8]) rod([cx, cy, zz], [cx + sx * 7, topOf(3), zz], 0.34, RED, 6);
    put(new THREE.CylinderGeometry(1, 1, 4, 10), BRASS, at(cx, cy, z - 1.1, 0, 0, H));
    for (const an of [200, 235, 270, 305, 340]) { const a = an * Math.PI / 180, x = cx + Math.cos(a) * W.r, y = cy + Math.sin(a) * W.r; box(2.6, 1.8, 1.8, an % 2 ? BLUE : RED, x, y - 1.4, z - 1.1); put(new THREE.ConeGeometry(1.9, 1, 4), CREAM, at(x, y - 0.1, z - 1.1, Math.PI / 4)); }
  }

  /* ---------------- the midway in front: poles with swags of bulbs, a striped fence, tin stars on the ground ---------------- */
  {
    const xs = [-54, -36, -18, 0, 18, 36, 54], d = 30;
    for (const x of xs) { rod([x, GY, -d], [x, GY + 3.3, -d], 0.16, CREAM, 6); put(new THREE.SphereGeometry(0.4, 8, 6), GOLD, at(x, GY + 3.5, -d)); }
    for (let i = 0; i < xs.length - 1; i++) for (let k = 0; k <= 9; k++) { const f = k / 9; bulb(xs[i] + (xs[i + 1] - xs[i]) * f, GY + 3.2 - 1.1 * 4 * f * (1 - f), -d); }
    for (let x = -60, k = 0; x < 60; x += 2, k++) box(1.9, 1.3, 0.12, k % 2 ? CREAM : RED, x + 1, GY + 0.65, -38);       // the fence at the wall's foot
    box(124, 0.16, 0.3, GOLD, 0, GY + 1.38, -38);
    for (const [x, dd] of [[-22, 20], [9, 16], [27, 24], [-8, 26], [40, 18], [-41, 17]]) put(new THREE.CylinderGeometry(1.6, 1.6, 0.05, 5), 0x3a3260, at(x, GY + 0.03, -dd, R() * 3));
  }

  /* ---------------- the still mesh ---------------- */
  {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, std(0xffffff, { vertexColors: true, roughness: 0.75, flatShading: true })); m.castShadow = true; m.receiveShadow = true; scene.add(m);
  }

  /* ---------------- the clockwork: brass gears turning on the wall and the towers ---------------- */
  {
    const gearGeo = teeth => { // a cog facing the tee: a disc with a hub, a ring of holes' worth of spokes, and teeth
      const out = [], add = (geo, m) => { const g = geo.toNonIndexed(); g.applyMatrix4(m); out.push(...g.attributes.position.array); };
      add(new THREE.CylinderGeometry(1, 1, 0.3, Math.max(16, teeth * 2)), new THREE.Matrix4().makeRotationX(H));
      add(new THREE.CylinderGeometry(0.28, 0.28, 0.6, 10), new THREE.Matrix4().makeRotationX(H));
      for (let i = 0; i < teeth; i++) { const a = i / teeth * 6.283; add(new THREE.BoxGeometry(0.2, 0.26, 0.3), new THREE.Matrix4().makeRotationZ(a).multiply(new THREE.Matrix4().makeTranslation(0, 1.08, 0))); }
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; add(new THREE.BoxGeometry(0.16, 0.5, 0.36), new THREE.Matrix4().makeRotationZ(a).multiply(new THREE.Matrix4().makeTranslation(0, 0.62, 0.02))); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); g.computeVertexNormals(); return g;
    };
    const G12 = gearGeo(12), G18 = gearGeo(18), mats = [0x9a7a30, 0x8a4a2c, 0x5e5a66].map(c => std(c, { roughness: 0.6, metalness: 0.15, envMapIntensity: 0.3, flatShading: true }));
    const gears = [];
    const gear = (x, y, z, r, dir, k = 0) => { const m = new THREE.Mesh(r > 4 ? G18 : G12, mats[k % 3]); m.position.set(x, y, z); m.scale.set(r, r, Math.min(3, r * 0.5)); scene.add(m); gears.push([m, dir * 0.9 / r]); };
    // a train of cogs across the wall above the top shelf, meshing (each turns against its neighbour)
    let x = -60, dir = 1, k = 0; const top5 = topOf(5);
    for (const r of [6, 3.4, 5, 2.6, 4.4, 7, 3, 5.2, 2.8, 6.2, 3.6, 4.8, 2.6, 5.6]) { x += r; gear(x, top5 + 7.6 + (k % 2 ? 2.6 : -0.6) + r * 0.2, wz + 0.5, r, dir, k); x += r * 0.92; dir = -dir; k++; }
    for (const t of SC.BOXES.filter(q => q.id === 'tower')) { gear(t.x, t.y1 - 6, -t.d + t.hd + 0.5, 3.6, 1, 0); gear(t.x + 2.2, t.y1 - 12.4, -t.d + t.hd + 0.5, 2.6, -1, 1); }
    // small cogs on the risers between the shelves
    for (const b of SC.BOXES.filter(q => q.id === 'shelf' && q.row >= 2)) for (const sx of [-1, 1]) { const zf = -(b.d - b.hd) + 0.4, xx = sx * (b.hw - 5 - b.row * 1.5); gear(xx, b.y1 - 3.6, zf, 1.6, sx, b.row); gear(xx + sx * 2.5, b.y1 - 3.0, zf, 1.0, -sx, b.row + 1); }
    ticks.push((clock, dt) => { for (const [m, w] of gears) m.rotation.z += w * dt; });
  }

  /* ---------------- the bulbs: one points draw a set, chasing; a soft glow on the wall ---------------- */
  {
    const mats = bulbs.map(list => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3));
      const m = new THREE.PointsMaterial({ map: softTex, color: 0xffd48a, size: 2.6, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
      const p = new THREE.Points(g, m); p.frustumCulled = false; scene.add(p); return m;
    });
    ticks.push((clock) => { const ph = Math.floor(clock / 0.32) % 3; mats.forEach((m, i) => { m.opacity = i === ph ? 1 : 0.42; }); });
    for (const [x, y, d, s] of [[0, 14, 100, 150], [-50, 10, 80, 90], [48, 16, 100, 90]]) { const h = halo(x, y, -d, s, 0xff9a5a, 0.12); h.material.fog = false; }
  }

  /* ---------------- searchlights behind the wall, and fireworks ---------------- */
  {
    const beamG = new THREE.CylinderGeometry(14, 0.6, 260, 14, 1, true); beamG.translate(0, 130, 0);
    const bm = new THREE.MeshBasicMaterial({ color: 0xbcd0ff, transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false });
    [[-46, 0], [52, 2.4]].forEach(([x, ph]) => { const b = new THREE.Mesh(beamG, bm); b.position.set(x, wall.y1, -(wall.d + 14)); scene.add(b); ticks.push((clock) => { b.rotation.z = Math.sin(clock * 0.22 + ph) * 0.55; b.rotation.x = -0.35 + Math.sin(clock * 0.15 + ph * 2) * 0.12; }); });
    const N = 70, fp = new Float32Array(N * 3), fv = [], fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
    const fm = new THREE.PointsMaterial({ map: softTex, color: 0xffd48a, size: 5, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
    const fw = new THREE.Points(fg, fm); fw.frustumCulled = false; scene.add(fw);
    const COLS = [0xffd48a, 0xff7a6a, 0x8ad0ff, 0xb8ff9a, 0xe0a0ff]; let t0 = -3, next = 2;
    ticks.push((clock) => {
      if (clock > next) { // a new burst somewhere over the wall
        t0 = clock; next = clock + 3.5 + R() * 4; fm.color.set(COLS[Math.floor(R() * COLS.length)]);
        const c = [(R() - 0.5) * 150, 62 + R() * 30, -(190 + R() * 60)]; fv.length = 0;
        for (let i = 0; i < N; i++) { const a = R() * 6.283, e = Math.acos(2 * R() - 1), s = 9 + R() * 5; fv.push([c[0], c[1], c[2], Math.sin(e) * Math.cos(a) * s, Math.cos(e) * s, Math.sin(e) * Math.sin(a) * s]); }
      }
      const u = clock - t0; if (u > 2.6 || !fv.length) { fm.opacity = 0; return; }
      const k = 1 - Math.exp(-u * 1.8);
      for (let i = 0; i < fv.length; i++) { const v = fv[i]; fp[i * 3] = v[0] + v[3] * k * 1.4; fp[i * 3 + 1] = v[1] + v[4] * k * 1.4 - u * u * 1.6; fp[i * 3 + 2] = v[2] + v[5] * k * 1.4; }
      fg.attributes.position.needsUpdate = true; fm.opacity = Math.max(0, 1 - u / 2.6);
    });
  }
  return {};
}
