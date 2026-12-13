// Trouble Shooters' shared drawing (global THREE): what every scene has. A scene module (greenkeeper-course.js,
// wildfire-canyon.js) calls createTroubleScene with its data (src/minigames/trouble/<scene>.js), its light, its
// ground colours and a `build(ctx)` that adds what is its own and returns { sync(st, clock), animate(clock, dt) }.
// Shared here: the stage, the ground (one fine grid over the play, a coarse one beyond), the water sheet, batches
// that merge every static prop into a few meshes, patches and ribbons laid on the ground, the creeping trails, the
// aim marker, landing rings and picking.
//
// Every scene is drawn to its approved grey-box (the books of 12 December 2026; the scripts are in tools/trouble/):
// port it, and keep it looking at least as good as that grey-box's tee render (the rule from the Shooting Gallery).
//
// A scene's build may also return `fix` ({ mesh(), burst, puff, splat, onLand(x, z, i) }: what the ball turns into as it
// comes in on trouble, and what it throws up where it lands) and `ending()` (a few seconds of what was lost).
// API: sync(st, clock) · setAim(i | null) (a spot's index; SPOTS.length = the beacon) · pick(ndcX, ndcY) → index or -1
//      fix: { ball(position, k), hide(), land(x, z, i) } or null · ending()
//      ring(x, z, hex) · animate(clock, dt) · airDrop() where the scene has one

import { createStage, rng } from '../../world/stage.js';
import { local } from '../trouble/ground.js';
import { GOAL, NONE, trailFrac } from '../trouble-logic.js';

export const CAM = { x: 0, y: 1.6, z: 4.5 };

// many static pieces as one mesh: positions and colours baked in
export function makeBatch() {
  const pos = [], col = [];
  const M = new THREE.Matrix4(), c = new THREE.Color(), v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3();
  return {
    count: () => pos.length / 9,
    // geo: any BufferGeometry; hex: its colour; o: { p: [x, y, z], r: [rx, ry, rz], s: n | [x, y, z], in: Matrix4 (a parent) }
    add(geo, hex, o = {}) {
      const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, sc = o.s == null ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s;
      M.compose(v.set(...(o.p || [0, 0, 0])), q.setFromEuler(e.set(...(o.r || [0, 0, 0]))), s.set(...sc)); if (o.in) M.premultiply(o.in);
      c.set(hex);
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); }
      if (g !== geo) g.dispose();
    },
    mesh(material, { cast = true, receive = true } = {}) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, material); m.castShadow = cast; m.receiveShadow = receive; m.frustumCulled = false; return m;
    },
  };
}
// a parent frame for pieces built round a local origin: a place and a turn about y
export const frame = (x, y, z, ry = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1));

// opts: { sky (createStage options), dome ([[height 0-1, hex]...] a painted sky inside the stage's), ground(x, d, y, mown) → hex,
//         mown(x, d) → the grid's "mown" flag, water (hex), trail (hex), stance pitch is in the scene's data, build(ctx),
//         drawHeight(x, d) (the ground as drawn, where the scene draws part of what a ball meets itself: the dam),
//         under(x, d) (more slabs to keep the ground out of), fine ([x0, x1, d0, d1], the fine grid's reach) }
export function createTroubleScene(container, SC, opts) {
  const st = createStage(container, opts.sky), { scene, camera } = st;
  const R = rng(opts.seed || 23), h = SC.heightAt, col = new THREE.Color(), N = SC.SPOTS.length;
  const lit = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0, ...o });
  const unlit = (o = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide, ...o });
  st.aimShadows(new THREE.Vector3(0, 0, -90));
  const SHELF = opts.shelfHalf || 10.5, groundAt = (x, z) => h(x, -z);

  /* ---------------- the ground ---------------- */
  const hd = opts.drawHeight || h;
  function grid(X0, X1, D0, D1, step, sink, cast) {
    const nx = Math.round((X1 - X0) / step), nd = Math.round((D1 - D0) / step), pos = [], cl = [], idx = [];
    for (let j = 0; j <= nd; j++) for (let i = 0; i <= nx; i++) {
      const x = X0 + i * step, d = D0 + j * step, y = hd(x, d);
      const under = (Math.abs(x) <= SHELF + 0.01 && d <= 1.21) || (opts.under && opts.under(x, d)) ? 0.4 : 0;   // the tee's slab is drawn over the shelf: keep the ground out of its top
      pos.push(x, y - sink - under, -d); col.set(opts.ground(x, d, y)); cl.push(col.r, col.g, col.b);
    }
    for (let j = 0; j < nd; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, e = c + 1; idx.push(a, b, c, b, e, c); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, lit({ roughness: 1 })); m.receiveShadow = true; m.castShadow = cast; scene.add(m);
  }
  { const [x0, x1, d0, d1] = opts.fine || [-171, 171, -30, 330]; grid(x0, x1, d0, d1, st.coarse ? 3 : 2.5, 0, true); }   // where the play is
  grid(-480, 480, -120, 600, 15, 1.2, false);                       // the country beyond, tucked just under it
  if (SC.WATER != null) { const g = new THREE.PlaneGeometry(700, 700); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: opts.water || 0x6fb0d6, roughness: 0.25, metalness: 0 })); m.position.set(0, SC.WATER, -200); m.receiveShadow = true; scene.add(m); }
  if (opts.dome) { // a painted sky inside the stage's: [height, hex] stops from the horizon up
    const g = new THREE.SphereGeometry(4200, 24, 14), P = g.attributes.position, cl = new Float32Array(P.count * 3), c = new THREE.Color();
    const stops = opts.dome.map(([y, k]) => [y, new THREE.Color(k)]);
    for (let i = 0; i < P.count; i++) { const y = P.getY(i) / 4200; let k = 0; while (k < stops.length - 2 && y > stops[k + 1][0]) k++; c.copy(stops[k][1]).lerp(stops[k + 1][1], Math.min(1, Math.max(0, (y - stops[k][0]) / (stops[k + 1][0] - stops[k][0])))); cl.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(cl, 3));
    const dome = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false })); dome.renderOrder = -1; dome.frustumCulled = false; scene.add(dome);
  }

  /* ---------------- things laid on the ground ---------------- */
  // an outline's patch, following the ground: a fan of rings (non-indexed, world space)
  function patchGeo(cx, cd, rx, rd, rot, lift, wob = 0, M = 26) {
    const ph = R() * 6, pts = [[cx, h(cx, cd) + lift, -cd]], out = [];
    for (let r = 1; r <= 3; r++) for (let i = 0; i < M; i++) {
      const a = i / M * Math.PI * 2, f = (r / 3) * (1 + wob * Math.sin(a * 3 + ph) + wob * 0.6 * Math.sin(a * 5 + ph * 2)), px = Math.cos(a) * rx * f, pd = Math.sin(a) * rd * f;
      const x = cx + px * Math.cos(rot) - pd * Math.sin(rot), d = cd + px * Math.sin(rot) + pd * Math.cos(rot); pts.push([x, h(x, d) + lift, -d]);
    }
    const tri = (a, b, c) => out.push(...pts[a], ...pts[b], ...pts[c]);
    for (let i = 0; i < M; i++) { tri(0, 1 + (i + 1) % M, 1 + i); for (let r = 0; r < 2; r++) { const a = 1 + r * M + i, b = 1 + r * M + (i + 1) % M, c = a + M, e = b + M; tri(a, b, c); tri(b, e, c); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); return g;
  }
  // a strip along a path of [x, d] points, following the ground (non-indexed, two triangles a step, in order)
  function ribbonGeo(path, w, lift, bend = 0) {
    const out = [];
    for (let s = 0; s < path.length - 1; s++) {
      const [x0, d0] = path[s], [x1, d1] = path[s + 1], len = Math.hypot(x1 - x0, d1 - d0) || 1, n = Math.max(2, Math.round(len / 2.5)), ux = (d1 - d0) / len, ud = -(x1 - x0) / len;
      const at = t => { const o = Math.sin(t * Math.PI) * bend, x = x0 + (x1 - x0) * t + ux * o, d = d0 + (d1 - d0) * t + ud * o; return [-1, 1].map(q => { const px = x + ux * w / 2 * q, pd = d + ud * w / 2 * q; return [px, h(px, pd) + lift, -pd]; }); };
      for (let i = 0; i < n; i++) { const [a, b] = at(i / n), [c, e] = at((i + 1) / n); out.push(...a, ...b, ...c, ...b, ...e, ...c); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); return g;
  }
  const liftAt = (x, d, k = 1) => (0.1 + Math.hypot(x, d) * 0.0012) * k;   // further patches sit a little higher (depth precision)

  // would something standing at (x, d) get between the tee and a spot? (plants and props keep clear)
  const sights = [...SC.SPOTS, ...(SC.BEACON ? [SC.BEACON] : [])];
  function clear(x, d, pad = 0) {
    for (const g of sights) {
      const R0 = Math.hypot(g.x, g.d); if (Math.hypot(x - g.x, d - g.d) < g.rx * 1.9 + pad) return false;
      const t = (x * g.x + d * g.d) / (R0 * R0); if (t > 0.04 && t < 1) { const px = g.x * t, pd = g.d * t; if (Math.hypot(x - px, d - pd) < (g.rx * 1.25 + pad) * Math.max(0.35, t)) return false; }
    }
    return Math.hypot(x * 0.6, d) >= 40;
  }

  /* ---------------- effects: bits thrown up from a point, and patches that fade ---------------- */
  // (a fix landing, a scene's ending; drawn bigger the further away, like everything else that has to read from the tee)
  const FXN = 160, fxMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }), FXN);
  const fxM = new THREE.Matrix4(), fxC = new THREE.Color(), fxBits = new Array(FXN).fill(null); let fxI = 0;
  fxM.makeScale(0, 0, 0); for (let i = 0; i < FXN; i++) { fxMesh.setMatrixAt(i, fxM); fxMesh.setColorAt(i, fxC.set(0xffffff)); }
  fxMesh.frustumCulled = false; fxMesh.renderOrder = 4; scene.add(fxMesh);
  const farK = (x, z) => Math.max(1, Math.hypot(x, z) / 40);
  // o: { hex, n, speed (outward), up, grav, life, size, drift (a steady sideways push) }; k scales it for distance
  function burst(x, y, z, o, k = farK(x, z)) {
    for (let j = 0; j < (o.n || 20); j++) {
      const a = Math.random() * 6.283, sp = (o.speed == null ? 6 : o.speed) * k * (0.35 + Math.random() * 0.65), i = fxI++ % FXN;
      fxBits[i] = { x, y, z, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: (o.up == null ? 6 : o.up) * k * (0.5 + Math.random() * 0.6), g: (o.grav == null ? 12 : o.grav) * k, t: 0, life: (o.life || 0.9) * (0.7 + Math.random() * 0.5), s: (o.size || 0.3) * k * (0.6 + Math.random() * 0.8), grow: o.grow || 0 };
      fxMesh.setColorAt(i, fxC.set(Array.isArray(o.hex) ? o.hex[j % o.hex.length] : o.hex));
    }
    fxMesh.instanceColor.needsUpdate = true;
  }
  const splats = [];
  function splat(x, d, r, hex, life = 5, opacity = 0.85, rot = 0, rd = r) {
    const g = patchGeo(x, d, r, rd, rot, 0.34 + liftAt(x, d), 0.16); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: hex, roughness: 0.9, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }));
    m.frustumCulled = false; m.renderOrder = 2; scene.add(m); const S = { m, t: 0, life, opacity }; splats.push(S); return S;
  }
  function stepFx(dt) {
    let any = false;
    for (let i = 0; i < FXN; i++) {
      const b = fxBits[i]; if (!b) continue; any = true;
      b.t += dt; b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      const u = b.t / b.life, sc = u >= 1 ? 0 : b.s * (1 + b.grow * u) * (1 - u * u);
      fxM.makeScale(sc, sc, sc).setPosition(b.x, b.y, b.z); fxMesh.setMatrixAt(i, fxM); if (u >= 1) fxBits[i] = null;
    }
    if (any) fxMesh.instanceMatrix.needsUpdate = true;
    for (let k = splats.length - 1; k >= 0; k--) { const S = splats[k]; S.t += dt; S.m.material.opacity = S.opacity * Math.min(1, S.t / 0.25) * Math.min(1, Math.max(0, (S.life - S.t) / 1.2)); if (S.t > S.life) { scene.remove(S.m); S.m.geometry.dispose(); S.m.material.dispose(); splats.splice(k, 1); } }
  }

  const B = { lit: makeBatch(), glow: makeBatch(), decalA: makeBatch(), decalB: makeBatch() };
  const ctx = { st, scene, camera, R, h, B, lit, unlit, patchGeo, ribbonGeo, liftAt, clear, frame, CAM, SC, fx: { burst, splat, farK } };
  const hooks = opts.build(ctx) || {};
  scene.add(B.lit.mesh(lit()));
  if (B.glow.count()) scene.add(B.glow.mesh(unlit(), { cast: false, receive: false }));
  // patches: two layers over the ground, pulled toward the eye so they never fight it
  if (B.decalA.count()) scene.add(B.decalA.mesh(lit({ roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, side: THREE.DoubleSide }), { cast: false }));
  if (B.decalB.count()) scene.add(B.decalB.mesh(lit({ roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide }), { cast: false }));

  /* ---------------- trails: trouble creeping to the next spot ---------------- */
  const trails = new Map(), trailMat = new THREE.MeshStandardMaterial({ color: opts.trail || 0x7a5236, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  function trail(from, to) {
    const key = from + '>' + to; let T = trails.get(key); if (T) return T;
    const A = SC.SPOTS[from], Bq = to === GOAL ? SC.GOAL : SC.SPOTS[to], dx = Bq.x - A.x, dd = Bq.d - A.d, L = Math.hypot(dx, dd) || 1;
    const endR = to === GOAL && SC.GOAL.spot < 0 ? 10 : (to === GOAL ? SC.SPOTS[SC.GOAL.spot].rx : Bq.rx) * 0.9;
    const g = ribbonGeo([[A.x + dx / L * A.rx * 0.9, A.d + dd / L * A.rx * 0.9], [Bq.x - dx / L * endR, Bq.d - dd / L * endR]], 2.4 + L * 0.012, 0.3 + liftAt(A.x, A.d), ((from * 7 + (to < 0 ? 3 : to) * 13) % 11 - 5) * 1.2);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, trailMat); m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
    T = { m, n: g.attributes.position.count, head: new THREE.Vector3() }; trails.set(key, T); return T;
  }

  /* ---------------- aim marker, landing rings ---------------- */
  const aimMark = new THREE.Mesh(new THREE.ConeGeometry(1, 2.2, 4), new THREE.MeshBasicMaterial({ color: 0xffe14a, toneMapped: false, fog: false })); aimMark.rotation.x = Math.PI; aimMark.visible = false; scene.add(aimMark);
  const aimRing = new THREE.LineLoop(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffe14a, toneMapped: false, fog: false })); aimRing.visible = false; aimRing.frustumCulled = false; scene.add(aimRing);
  let aimI = -1;
  const target = i => (i === N ? SC.BEACON : SC.SPOTS[i]);
  function setAim(i, scale = 1) {
    aimI = i == null ? -1 : i; aimMark.visible = aimRing.visible = aimI >= 0; if (aimI < 0) return;
    const g = target(aimI), pts = [];
    for (let k = 0; k < 48; k++) { const a = k / 48 * Math.PI * 2, px = Math.cos(a) * g.rx * scale, pd = Math.sin(a) * g.rd * scale, c = Math.cos(g.rot || 0), s = Math.sin(g.rot || 0), x = g.x + px * c - pd * s, d = g.d + px * s + pd * c; pts.push(x, h(x, d) + 0.45 + liftAt(x, d), -d); }
    aimRing.geometry.dispose(); aimRing.geometry = new THREE.BufferGeometry(); aimRing.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  }
  const rings = [];
  function ring(x, z, hex = 0xffffff) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 28), new THREE.MeshBasicMaterial({ color: hex, transparent: true, toneMapped: false, fog: false, side: THREE.DoubleSide, depthTest: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, groundAt(x, z) + 0.5, z); m.renderOrder = 5; scene.add(m); rings.push({ m, t: 0, k: Math.max(1, Math.hypot(x, z) / 40) });
  }
  const pv = new THREE.Vector3();
  function pick(nx, ny) {
    let best = -1, bd = 0.16;
    for (let i = 0; i <= N; i++) {
      const g = target(i); if (!g) continue;
      pv.set(g.x, g.y + 1, -g.d).project(camera); if (pv.z > 1) continue;
      const dd = Math.hypot((pv.x - nx) * camera.aspect, pv.y - ny); if (dd < bd) { bd = dd; best = i; }
    }
    return best;
  }

  /* ---------------- the fix: the ball becomes what mends the trouble as it comes in, and bursts where it lands ---------------- */
  let fixObj = null;
  const fix = hooks.fix ? {
    // k: 0 as it starts to change, 1 at the ground
    ball(p, k) {
      if (!fixObj) { fixObj = hooks.fix.mesh(); fixObj.traverse(o => { o.frustumCulled = false; }); scene.add(fixObj); }
      const sc = Math.max(1.2, camera.position.distanceTo(p) / 30) * (0.3 + 0.7 * Math.min(1, k * 1.6));   // big enough to read from the tee
      fixObj.visible = true; fixObj.position.copy(p); fixObj.scale.setScalar(sc); fixObj.rotation.set(k * 2.2, k * 3.1, 0.2 * Math.sin(k * 14));
    },
    hide() { if (fixObj) fixObj.visible = false; },
    land(x, z, i) {
      const F = hooks.fix, y = groundAt(x, z) + 0.4, k = farK(x, z); if (fixObj) fixObj.visible = false;
      if (F.burst) burst(x, y, z, F.burst, k); if (F.puff) burst(x, y, z, F.puff, k);
      if (F.splat) splat(x, -z, F.splat.r * k, F.splat.hex, F.splat.life, F.splat.opacity);
      F.onLand && F.onLand(x, z, i);
    },
  } : null;

  let last = null;
  return {
    renderer: st.renderer, scene, camera, sunDir: st.sunDir, aimShadows: st.aimShadows, groundAt, surfaceAt: () => 'fairway',
    setAim, pick, ring, airDrop: hooks.airDrop || (() => {}), fix, ending: () => { hooks.ending && hooks.ending(); },
    sync(state, clock) {
      last = state;
      const seen = new Set();
      state.spots.forEach((s, i) => {
        if (s.stage !== 3 || s.to === NONE) return;
        const T = trail(i, s.to), f = trailFrac(state, i); seen.add(i + '>' + s.to);
        T.m.visible = f > 0.02; T.m.geometry.setDrawRange(0, Math.max(6, Math.floor(T.n * f / 6) * 6));
      });
      for (const [k, T] of trails) if (!seen.has(k)) T.m.visible = false;
      hooks.sync && hooks.sync(state, clock);
    },
    animate(clock, dt) {
      if (aimI >= 0) { const g = target(aimI), k = Math.max(1, Math.hypot(g.x, g.d) / 45); aimMark.scale.setScalar(k); aimMark.position.set(g.x, g.y + (hooks.aimLift ? hooks.aimLift(aimI, last) : 4 * k) + 1.6 * k + Math.sin(clock * 4) * 0.3 * k, -g.d); aimMark.rotation.y = clock * 1.5; }
      for (let k = rings.length - 1; k >= 0; k--) { const r = rings[k]; r.t += dt; r.m.scale.setScalar((1 + r.t * 9) * r.k); r.m.material.opacity = Math.max(0, 1 - r.t / 0.9); if (r.t > 0.9) { scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); rings.splice(k, 1); } }
      stepFx(dt);
      hooks.animate && hooks.animate(clock, dt);
    },
  };
}
