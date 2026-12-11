// The zombies game's effects (global THREE, r147): explosions, blood, and what each special ball looks
// like. Everything lives in the park's frame (P.root), so it stays put when the view turns to another window.
//
//   const FX = createEffects({ P, camera });   FX.update(dt, t) each frame
//   FX.explosion(at, radiusM, { color, big })  FX.laser(from, to, color)   FX.lightning(points, color)
//   FX.zone(zone) / FX.zoneEnd(zone)           // fire patches, mines, the lure, the black hole, sentries
//   FX.mini(from, to, secs, color, onHit)      // a bomblet or a homing dart (`to` may be a function: it homes)
//   FX.frost(zombies)                           // ice halos on the frozen ones

const V3 = THREE.Vector3;

function glowTex(stops = [[0, 1], [0.3, 0.7], [1, 0]]) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [k, a] of stops) gr.addColorStop(k, `rgba(255,255,255,${a})`);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv);
}

export function createEffects({ P, camera }) {
  const root = P.root;
  const spark = glowTex(), soft = glowTex([[0, 0.9], [0.5, 0.35], [1, 0]]);
  const ringTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); const gr = g.createRadialGradient(64, 64, 30, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.5)'); gr.addColorStop(0.92, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv); })();
  const fx = [];
  const add = (obj, o) => { root.add(obj); fx.push({ obj, age: 0, ...o }); return fx[fx.length - 1]; };
  const dispose = o => { root.remove(o); o.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); }); };
  const add_ = (a, b) => new V3(a.x + b.x, a.y + b.y, a.z + b.z);
  let flashT = 0, shake = 0;
  const additive = (color, opacity = 1, extra = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, ...extra });

  /* ---------- particles ---------- */
  function particles(at, { n = 120, colors = [0xffb040, 0xff5a20], speed = 14, up = 10, size = 1.4, life = 1.4, gravity = 14, isAdd = true, spread = 0 } = {}) {
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), vel = [], c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const a0 = Math.random() * 6.28, r0 = spread * Math.sqrt(Math.random());
      pos.set([at.x + Math.cos(a0) * r0, at.y + 0.3, at.z + Math.sin(a0) * r0], i * 3);
      const a = Math.random() * 6.28, sp = speed * (0.3 + Math.random());
      vel.push(new V3(Math.cos(a) * sp, up * (0.4 + Math.random()), Math.sin(a) * sp));
      c.setHex(colors[Math.floor(Math.random() * colors.length)]); col.set([c.r, c.g, c.b], i * 3);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({ size, map: spark, vertexColors: true, transparent: true, depthWrite: false, blending: isAdd ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: !isAdd });
    const p = new THREE.Points(geo, m); p.frustumCulled = false; p.renderOrder = 5;
    add(p, { kind: 'pts', vel, life, gravity, size, floor: at.y });
  }
  function light(color, at, intensity, secs = 0.5) { P.flash.color.setHex(color); P.flash.position.set(at.x, at.y + 4, at.z); P.flash.intensity = Math.max(P.flash.intensity, intensity); flashT = Math.max(flashT, secs); }

  /* ---------- explosions ---------- */
  const ringGeo = new THREE.RingGeometry(0.92, 1, 64).rotateX(-Math.PI / 2);
  function explosion(at, radiusM, { color = 0xffb050, ring = 0xffd080, big = radiusM > 7, sparks = [0xffb040, 0xff5a20], nuke = false } = {}) {
    const fb = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, toneMapped: false }));
    fb.position.copy(at); add(fb, { kind: 'ball', life: nuke ? 2.6 : 1.0, r: nuke ? radiusM * 0.45 : Math.max(2.5, radiusM * 0.55), hue: new THREE.Color(color) });
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1, 1, 14, 1, true), additive(0xff8a30, 0.8));
    col.geometry.translate(0, 0.5, 0); col.position.copy(at); add(col, { kind: 'col', life: nuke ? 2.4 : 0.8, r: Math.max(1.5, radiusM * 0.3), h: nuke ? 90 : big ? 16 : 8 });
    const rg = new THREE.Mesh(ringGeo, additive(ring, 1)); rg.position.set(at.x, at.y + 0.15, at.z); rg.renderOrder = 4; add(rg, { kind: 'ring', life: nuke ? 2.0 : 1.1, r: radiusM });
    particles(at, { n: nuke ? 320 : big ? 160 : 70, speed: Math.max(6, radiusM * 0.9), up: nuke ? 30 : 12, size: nuke ? 5 : big ? 2.4 : 1.3, colors: sparks });
    particles(at, { n: nuke ? 160 : 60, colors: [0x3a2c20, 0x5a4630], speed: Math.max(5, radiusM * 0.6), up: 12, size: nuke ? 3 : 1.1, life: 1.8, isAdd: false });
    if (nuke) { // a cap rising over a stem, and the shockwave out across the field
      const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), new THREE.MeshBasicMaterial({ color: 0xffd080, transparent: true, depthWrite: false, toneMapped: false }));
      cap.position.copy(at); add(cap, { kind: 'cap', life: 4.5, r: radiusM * 0.35, base: at.y });
    }
    light(nuke ? 0xfff0c0 : 0xffa040, at, nuke ? 40 : big ? 14 : 6, nuke ? 1.6 : 0.5);
    shake = Math.max(shake, nuke ? 0.9 : big ? 0.3 : 0.12);
  }
  // a fired contraption's kill zone: a ring sweeping out from the window across the near field
  function sweep(at, radiusM, color = 0x8affa0) {
    const rg = new THREE.Mesh(ringGeo, additive(color, 1)); rg.position.set(at.x, at.y + 0.3, at.z); rg.renderOrder = 4; add(rg, { kind: 'sweep', life: 1.3, r: radiusM });
  }
  function blood(at) { particles(at, { n: 34, colors: [0x7a0808, 0x4a0404, 0x9a1010], speed: 4, up: 5, size: 0.5, life: 1.2, gravity: 14, isAdd: false }); }

  /* ---------- the Ray ball: lasers from the ball, burning through ---------- */
  const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2);
  function laser(from, to, color = 0xff2a6a) {
    const d = new V3().subVectors(to, from), L = d.length() + 2.2; // burns on through the zombie
    const grp = new THREE.Group(); grp.position.copy(from); grp.lookAt(add_(from, d));
    const core = new THREE.Mesh(beamGeo, additive(0xffffff, 1)); core.scale.set(0.05, 0.05, L);
    const halo = new THREE.Mesh(beamGeo, additive(color, 0.55)); halo.scale.set(0.22, 0.22, L);
    grp.add(core, halo); grp.renderOrder = 6;
    add(grp, { kind: 'beam', life: 0.35, core, halo });
    const hit = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    hit.position.copy(to); hit.scale.setScalar(2.4); add(hit, { kind: 'pop', life: 0.5, s: 2.4 });
    particles(to, { n: 26, colors: [color, 0xffffff, 0xffa0c0], speed: 3, up: 2, size: 0.5, life: 0.7, gravity: 3 });
    light(color, to, 4, 0.2);
  }
  // a glowing hole left in a body (attached by the horde to the body as it falls)
  function ember(color) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    s.scale.setScalar(0.7); s.userData.fade = 3.5; return s;
  }

  /* ---------- the Arc ball: lightning through a chain ---------- */
  function lightning(pts, color = 0x9adcff) {
    const N = pts.length - 1; if (N < 1) return;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 9 * 2 * 3), 3));
    const ls = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color, transparent: true, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false }));
    ls.frustumCulled = false; ls.renderOrder = 6;
    const redraw = () => { const a = geo.attributes.position.array; let k = 0; for (let i = 0; i < N; i++) { const A = pts[i], B = pts[i + 1]; let p = A; for (let s = 1; s <= 9; s++) { const u = s / 9, j = s < 9 ? 0.9 : 0; const q = new V3(A.x + (B.x - A.x) * u + (Math.random() - 0.5) * j * 2, A.y + (B.y - A.y) * u + (Math.random() - 0.5) * j, A.z + (B.z - A.z) * u + (Math.random() - 0.5) * j * 2); a.set([p.x, p.y, p.z], k); a.set([q.x, q.y, q.z], k + 3); k += 6; p = q; } } geo.attributes.position.needsUpdate = true; };
    redraw(); add(ls, { kind: 'bolt', life: 0.9, redraw });
    for (const p of pts.slice(1)) { particles(p, { n: 16, colors: [color, 0xffffff], speed: 3, up: 3, size: 0.6, life: 0.5, gravity: 4 }); }
    light(color, pts[0], 8, 0.4);
  }

  /* ---------- bomblets and darts: a small glowing ball with a trail ---------- */
  function mini(from, to, secs, color, onHit, { arc = 6, trail = true } = {}) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    s.scale.setScalar(1.1); s.position.copy(from);
    add(s, { kind: 'mini', life: secs, from: from.clone(), to, arc, onHit, color, trail, tt: 0 });
  }

  /* ---------- zones: fire, the mine, the lure, the black hole, a sentry ---------- */
  const zoneFx = new Map();
  function zone(zn) {
    const y = P.floorAt(zn.x, zn.z), at = new V3(zn.x, y, zn.z), g = new THREE.Group(); g.position.copy(at); root.add(g);
    const Z = { g, zn, t: 0, parts: null };
    if (zn.kind === 'fire') {
      const disc = new THREE.Mesh(new THREE.CircleGeometry(zn.r, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: soft, color: 0xff5a1a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      disc.position.y = 0.12; g.add(disc); Z.disc = disc;
      const n = Math.round(60 + zn.r * 14), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.5, map: spark, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      pts.frustumCulled = false; g.add(pts);
      Z.flames = Array.from({ length: n }, () => ({ x: 0, z: 0, age: 9, life: 1, vy: 2 })); Z.pos = pos; Z.col = col; Z.geo = geo;
    } else if (zn.kind === 'mine') {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 0.18, 14), new THREE.MeshStandardMaterial({ color: 0x2a2e30, metalness: 0.6, roughness: 0.4 })); body.position.y = 0.09; g.add(body);
      const led = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, color: 0xff2a3a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); led.position.y = 0.4; led.scale.setScalar(1.4); g.add(led); Z.led = led;
      const rg = new THREE.Mesh(ringGeo, additive(0xff2a3a, 0.35)); rg.scale.setScalar(zn.trig); rg.position.y = 0.1; g.add(rg); Z.ring = rg;
    } else if (zn.kind === 'lure') {
      const orb = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, color: 0x7aff6a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); orb.position.y = 0.8; g.add(orb); Z.orb = orb;
      const rg = new THREE.Mesh(ringGeo, additive(0x7aff6a, 0.7)); rg.position.y = 0.15; g.add(rg); Z.ring = rg;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.6, 30, 12, 1, true).translate(0, 15, 0), additive(0x7aff6a, 0.18)); g.add(col); Z.col = col;
    } else if (zn.kind === 'hole') {
      const core = new THREE.Mesh(new THREE.SphereGeometry(1.6, 24, 16), new THREE.MeshBasicMaterial({ color: 0x000000 })); core.position.y = 3; g.add(core); Z.core = core;
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTex, color: 0xa070ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); halo.position.y = 3; halo.scale.setScalar(6); g.add(halo); Z.halo = halo;
      const disk = new THREE.Mesh(new THREE.RingGeometry(2, zn.r * 0.8, 48, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ringTex, color: 0x6a3aff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); disk.position.y = 0.3; g.add(disk); Z.disk = disk;
      const n = 220, pos = new Float32Array(n * 3), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.add(Object.assign(new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.7, map: spark, color: 0xb090ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })), { frustumCulled: false }));
      Z.swirl = Array.from({ length: n }, () => ({ a: Math.random() * 6.28, r: zn.r * (0.3 + Math.random() * 0.8), y: Math.random() * 6 })); Z.pos = pos; Z.geo = geo;
    } else if (zn.kind === 'sentry') {
      const mat = new THREE.MeshStandardMaterial({ color: 0x4a4e44, metalness: 0.6, roughness: 0.45 });
      for (let k = 0; k < 3; k++) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.3, 6), mat); leg.position.set(Math.cos(k * 2.1) * 0.35, 0.55, Math.sin(k * 2.1) * 0.35); leg.rotation.set(Math.sin(k * 2.1) * 0.35, 0, -Math.cos(k * 2.1) * 0.35); g.add(leg); }
      const head = new THREE.Group(); head.position.y = 1.15; g.add(head); Z.head = head;
      head.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.6), mat));
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8), mat); barrel.rotation.x = Math.PI / 2; barrel.position.z = 0.65; head.add(barrel);
      const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, color: 0xffb03a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); lamp.position.set(0, 0.3, 0); lamp.scale.setScalar(0.9); head.add(lamp); Z.lamp = lamp;
      const rg = new THREE.Mesh(ringGeo, additive(0xffb03a, 0.18)); rg.scale.setScalar(zn.range); rg.position.y = 0.1; g.add(rg); Z.ring = rg;
    }
    zoneFx.set(zn.id, Z);
  }
  function zoneEnd(zn) { const Z = zoneFx.get(zn.id); if (!Z) return; zoneFx.delete(zn.id); dispose(Z.g); }
  function clearZones() { for (const Z of zoneFx.values()) dispose(Z.g); zoneFx.clear(); }
  function sentryShot(zn, target) {
    const Z = zoneFx.get(zn.id); if (!Z) return;
    const from = new V3(zn.x, P.floorAt(zn.x, zn.z) + 1.15, zn.z), to = new V3(target.x, P.floorAt(target.x, target.z) + 1.2, target.z);
    Z.head.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
    laser(from, to, 0xffc060);
  }
  function stepZones(dt, t) {
    const c = new THREE.Color();
    for (const Z of zoneFx.values()) {
      Z.t += dt; const zn = Z.zn;
      if (zn.kind === 'fire') {
        const left = Math.max(0, Math.min(1, zn.t / 3)), on = zn.t > 0;
        Z.disc.material.opacity = (0.55 + 0.15 * Math.sin(t * 9)) * left;
        Z.flames.forEach((q, i) => {
          q.age += dt;
          if (q.age > q.life && on) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * zn.r; q.x = Math.cos(a) * r; q.z = Math.sin(a) * r; q.life = 0.5 + Math.random() * 0.7; q.age = 0; q.vy = 1.5 + Math.random() * 2.5; }
          const k = Math.min(1, q.age / q.life), live = q.age < q.life;
          Z.pos.set([q.x + Math.sin(q.age * 6 + i) * 0.15, live ? 0.2 + q.vy * q.age : -50, q.z], i * 3);
          c.setHSL(0.09 - 0.08 * k, 1, 0.58 - 0.38 * k); Z.col.set([c.r, c.g, c.b], i * 3);
        });
        Z.geo.attributes.position.needsUpdate = true; Z.geo.attributes.color.needsUpdate = true;
      } else if (zn.kind === 'mine') { const on = Math.sin(t * 6) > 0.3; Z.led.material.opacity = on ? 1 : 0.15; Z.ring.material.opacity = 0.15 + 0.15 * (on ? 1 : 0); }
      else if (zn.kind === 'lure') { const p = 1 + 0.25 * Math.sin(t * 10); Z.orb.scale.setScalar(2.2 * p); Z.ring.scale.setScalar(2 + (Z.t * 9) % 14); Z.ring.material.opacity = 0.7 * (1 - ((Z.t * 9) % 14) / 14); }
      else if (zn.kind === 'hole') {
        const grow = Math.min(1, Z.t / 0.5) * Math.min(1, Math.max(0, zn.t) / 0.5 + 0.0001);
        Z.core.scale.setScalar(grow); Z.halo.scale.setScalar(6 * grow * (1 + 0.08 * Math.sin(t * 13))); Z.disk.rotation.y = -t * 1.6; Z.disk.scale.setScalar(Math.max(0.01, grow));
        Z.swirl.forEach((q, i) => { q.a += dt * (2 + 30 / (q.r + 1)); q.r -= dt * (3 + q.r * 0.4); q.y = Math.max(0.3, q.y - dt * 0.6); if (q.r < 1.2) { q.r = zn.r * (0.6 + Math.random() * 0.5); q.y = 0.5 + Math.random() * 6; } Z.pos.set([Math.cos(q.a) * q.r * grow, q.y + (3 - q.y) * (1 - q.r / zn.r) * 0.6, Math.sin(q.a) * q.r * grow], i * 3); });
        Z.geo.attributes.position.needsUpdate = true;
      } else if (zn.kind === 'sentry') { Z.lamp.material.opacity = 0.6 + 0.4 * Math.sin(t * 8); if (zn.t < 3) Z.lamp.material.opacity *= Math.sin(t * 30) > 0 ? 1 : 0.2; if (!zn.aim) Z.head.rotation.y += dt * 0.8; }
    }
  }

  /* ---------- frost on the frozen ---------- */
  const frostN = 64, frostPos = new Float32Array(frostN * 3), frostGeo = new THREE.BufferGeometry();
  frostGeo.setAttribute('position', new THREE.BufferAttribute(frostPos, 3));
  const frostPts = new THREE.Points(frostGeo, new THREE.PointsMaterial({ size: 2.6, map: soft, color: 0x9ae8ff, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  frostPts.frustumCulled = false; root.add(frostPts);
  function frost(zombies) {
    let k = 0;
    for (const z of zombies) { if (k >= frostN) break; if (z.state === 'dead' || !(z.frozen > 0)) continue; frostPos.set([z.x, P.floorAt(z.x, z.z) + 1.0, z.z], k * 3); k++; }
    for (let i = k; i < frostN; i++) frostPos.set([0, -999, 0], i * 3);
    frostGeo.attributes.position.needsUpdate = true; frostGeo.setDrawRange(0, Math.max(1, k));
  }
  function freezeBurst(at, r) {
    const rg = new THREE.Mesh(ringGeo, additive(0xbdf0ff, 1)); rg.position.set(at.x, at.y + 0.2, at.z); add(rg, { kind: 'ring', life: 0.9, r });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: soft, color: 0x8ad8ff, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    disc.position.set(at.x, at.y + 0.15, at.z); disc.scale.setScalar(r); add(disc, { kind: 'fade', life: 2.2, o: 0.6 });
    particles(at, { n: 140, colors: [0xffffff, 0x9ae8ff, 0x6ac8ff], speed: r * 0.8, up: 5, size: 1.2, life: 1.6, gravity: 2, spread: r * 0.4 });
    light(0x9ae8ff, at, 10, 0.5);
  }

  /* ---------- per frame ---------- */
  const tmp = new V3();
  function update(dt, t) {
    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i]; f.age += dt; const u = f.age / f.life;
      if (f.kind === 'pts') {
        const p = f.obj.geometry.attributes.position, drag = Math.exp(-1.8 * dt);
        for (let k = 0; k < f.vel.length; k++) { const v = f.vel[k]; v.multiplyScalar(drag); v.y -= f.gravity * dt; let y = p.getY(k) + v.y * dt; if (y < f.floor + 0.05) { y = f.floor + 0.05; v.y *= -0.2; v.x *= 0.6; v.z *= 0.6; } p.setXYZ(k, p.getX(k) + v.x * dt, y, p.getZ(k) + v.z * dt); }
        p.needsUpdate = true; f.obj.material.opacity = Math.max(0, 1 - u * u); f.obj.material.size = f.size * (1 - 0.4 * u);
      } else if (f.kind === 'ball') { f.obj.scale.setScalar(f.r * (0.3 + 1.2 * Math.sqrt(Math.min(1, u * 1.6)))); f.obj.material.opacity = Math.max(0, 1 - u) * 0.9; f.obj.material.color.copy(f.hue).lerp(new THREE.Color(0x401000), u); }
      else if (f.kind === 'col') { const e = Math.min(1, u * 3); f.obj.scale.set(f.r * (0.6 + 0.6 * u), f.h * e, f.r * (0.6 + 0.6 * u)); f.obj.material.opacity = Math.max(0, 1 - u) * 0.8; }
      else if (f.kind === 'ring') { f.obj.scale.setScalar(f.r * Math.min(1, 0.2 + u * 2.2)); f.obj.material.opacity = u < 0.45 ? 0.95 : Math.max(0, 0.95 * (1 - (u - 0.45) / 0.55)); }
      else if (f.kind === 'sweep') { f.obj.scale.setScalar(f.r * (0.04 + 0.96 * Math.pow(u, 0.7))); f.obj.material.opacity = 0.9 * (1 - u * u); }
      else if (f.kind === 'cap') { const e = 1 - Math.pow(1 - Math.min(1, u * 1.4), 3); f.obj.position.y = f.base + 10 + e * 55; f.obj.scale.set(f.r * (0.6 + e), f.r * (0.4 + 0.5 * e), f.r * (0.6 + e)); f.obj.material.opacity = Math.max(0, 1 - u) * 0.85; f.obj.material.color.setHSL(0.09 - 0.07 * u, 1, 0.6 - 0.4 * u); }
      else if (f.kind === 'beam') { const k = 1 - u; f.core.material.opacity = k; f.halo.material.opacity = 0.55 * k; f.halo.scale.x = f.halo.scale.y = 0.22 + 0.2 * u; }
      else if (f.kind === 'pop') { f.obj.scale.setScalar(f.s * (1 + u)); f.obj.material.opacity = 1 - u; }
      else if (f.kind === 'fade') f.obj.material.opacity = f.o * Math.max(0, 1 - u);
      else if (f.kind === 'bolt') { if (Math.random() < 0.5) f.redraw(); f.obj.material.opacity = (u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4) * (Math.random() < 0.8 ? 1 : 0.3); }
      else if (f.kind === 'mini') {
        const to = typeof f.to === 'function' ? f.to() : f.to;
        if (to) f.last = to; const T = f.last || f.from, k = Math.min(1, u);
        tmp.lerpVectors(f.from, T, k); tmp.y += Math.sin(Math.PI * k) * f.arc;
        f.obj.position.copy(tmp);
        f.tt += dt; if (f.trail && f.tt > 0.03) { f.tt = 0; particles(tmp, { n: 3, colors: [f.color, 0xffffff], speed: 0.4, up: 0.2, size: 0.6, life: 0.5, gravity: 0 }); }
        if (u >= 1) { f.onHit && f.onHit(T.clone()); }
      }
      if (u >= 1) { dispose(f.obj); fx.splice(i, 1); }
    }
    stepZones(dt, t);
    if (flashT > 0) { flashT -= dt; P.flash.intensity *= Math.exp(-7 * dt); } else P.flash.intensity = 0;
  }
  function takeShake(dt) { const s = shake; shake = Math.max(0, shake - dt * 0.9); return s; }

  return { explosion, sweep, particles, blood, laser, ember, lightning, mini, zone, zoneEnd, clearZones, sentryShot, frost, freezeBurst, light, update, takeShake, spark };
}
