// On a Roll: what the scenes added after the snowfield share (global THREE). The pinball table and the hamster's tank
// (grey-box book 2, tools/minigames/on-a-roll/greybox2/; Rhys, 18 December 2026: "Both together") are the same game
// in another look, so everything the rules place is drawn here from roll-logic.js: the ground and the pit, the wall
// along the top of the banks, the two ledges, the seven rings, the big ball with its shadow and track, the aim mark.
// A scene supplies the colours and the shapes, and whatever stands round the pit. Built on the Cannon Duel stage; laid
// out in ledge A's frame (field point (x, d) at (x, y, -d)) under `root`, which setSeat turns for the far ledge.
//
//   const T = createRollStage(container, { fog: [hex, near, far], seed, blob: [hex, opacity], track: hex | null, aimEdge: hex | null })
//   T.dome(top, mid, low)  T.lights(sky, ground, int, sun, sunInt)
//   T.ground(colour(c, x, d, e, u, slope, pastRim), { map, uv(x, d), far, farMap, pit: { map, uv(x, d), edge } })
//   T.wall(N, seg({ cx, cd, g, top, low, l, ry, i }))      the wall's pieces, as the rules lay it
//   T.ledges({ deck, seam, post }, lamp(x, y, z), face(td, s))
//   T.rings({ stone(x, y, d, a, i), dark, next, lit, litMark(x, y, z, par) -> { o, gl }, nextMark(x, y, z, par) })
//   T.setBall(obj, { roll(dx, dd, m), reset(), pop(k) })     the big ball's object and what it does as it moves
//   T.add / box / cyl / sph (a hex colour: lit, merged into one mesh), T.addB / boxB / sphB (unlit), T.glowPt (a static halo)
//   return T.finish({ land, thud, wide, mapLook, ... })      the world the page plays in

import { createDuelStage, rng } from './duel-stage.js';
import { MID, FAR, R, RINGS, DROP, WALL, field, heightAt, snowAt, wallTop, sdf, pastRim, bankOf, centreAt, toField } from '../roll-logic.js';

export function createRollStage(container, o = {}) {
  const st = createDuelStage(container, { fog: o.fog, far: o.far || 9000 });
  const { scene, renderer, camera } = st;
  const root = new THREE.Group(); scene.add(root);
  const stat = new THREE.Group(); root.add(stat);           // everything that never moves: merged at the end
  const rnd = rng(o.seed || 41);
  const sm = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const P = (x, d, up = 0) => new THREE.Vector3(x, heightAt(x, d) + up, -d);
  const BM = (c, q = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...q });
  const GLOW = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();

  /* ---------- shapes: a hex colour paints the geometry, so every plain piece shares one material and merges ---------- */
  const VL = new THREE.MeshLambertMaterial({ vertexColors: true }); VL.userData.mergeColors = true;
  const VB = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false }); VB.userData.mergeColors = true;
  const KC = new THREE.Color();
  function paint(g, hex) { KC.set(hex); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = KC.r; a[i * 3 + 1] = KC.g; a[i * 3 + 2] = KC.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
  let into = stat;
  function put(g, m, x, y, z, ry, cast, par) { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.rotation.y = ry; q.castShadow = cast; q.receiveShadow = cast; (par || into).add(q); return q; }
  const add = (g, m, x, y, z, ry = 0, cast = true, par) => put(typeof m === 'number' ? paint(g, m) : g, typeof m === 'number' ? VL : m, x, y, z, ry, cast, par);
  const addB = (g, hex, x, y, z, ry = 0, par) => put(paint(g, hex), VB, x, y, z, ry, false, par);
  const box = (w, hh, dd, c, x, y, z, ry = 0, cast = true, par) => add(new THREE.BoxGeometry(w, hh, dd), c, x, y, z, ry, cast, par);
  const cyl = (rt, rb, hh, c, x, y, z, seg = 12, cast = true, par) => add(new THREE.CylinderGeometry(rt, rb, hh, seg), c, x, y, z, 0, cast, par);
  const sph = (r, c, x, y, z, sx = 1, sy = 1, sz = 1, cast = true, par) => { const m = add(new THREE.SphereGeometry(r, 12, 8), c, x, y, z, 0, cast, par); m.scale.set(sx, sy, sz); return m; };
  const boxB = (w, hh, dd, c, x, y, z, ry = 0, par) => addB(new THREE.BoxGeometry(w, hh, dd), c, x, y, z, ry, par);
  const sphB = (r, c, x, y, z, par) => addB(new THREE.SphereGeometry(r, 10, 8), c, x, y, z, 0, par);
  // a halo that pulses with something (a sprite); a static one goes in glowPt and is drawn with all the others at once
  function glow(x, y, z, s, c, op = 0.5, par = root) { const gl = new THREE.Sprite(new THREE.SpriteMaterial({ color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, map: GLOW })); gl.position.set(x, y, z); gl.scale.set(s, s, 1); par.add(gl); return gl; }
  const GP = [], glowPt = (x, y, z, s, c, op = 0.5) => { GP.push([x, y, z, s, c, op]); };
  let glowPts = null;
  function buildGlows() {
    if (!GP.length) return;
    const n = GP.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), siz = new Float32Array(n), ph = new Float32Array(n);
    GP.forEach(([x, y, z, s, c, op], i) => { pos.set([x, y, z], i * 3); KC.set(c); col.set([KC.r * op, KC.g * op, KC.b * op], i * 3); siz[i] = s; ph[i] = rnd() * 6.283; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(siz, 1)); g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
    const m = new THREE.ShaderMaterial({ uniforms: { uScale: { value: 600 }, uTime: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute vec3 aCol; attribute float aSize, aPh; uniform float uScale, uTime; varying vec3 vC; void main(){ vC = aCol * (0.86 + 0.14 * sin(uTime * 2.3 + aPh)); vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * uScale / max(1.0, -mv.z); }',
      fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = 1.0 - smoothstep(0.0, 1.0, d); gl_FragColor = vec4(vC * a * a, 1.0); }' });
    glowPts = new THREE.Points(g, m); glowPts.frustumCulled = false; glowPts.userData.keep = true; root.add(glowPts);
  }

  /* ---------- sky and light (the lights hang off root, so they turn with it) ---------- */
  function dome(top, mid, low) {
    const g = new THREE.SphereGeometry(2600, 32, 16), c = [], p = g.attributes.position, T = new THREE.Color(top), M = new THREE.Color(mid), Lo = new THREE.Color(low);
    for (let i = 0; i < p.count; i++) { const t = Math.max(0, p.getY(i) / 2600), k = Lo.clone().lerp(M, Math.min(1, t * 3.2)).lerp(T, Math.min(1, Math.max(0, (t - 0.25) * 1.6))); c.push(k.r, k.g, k.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false })); m.position.z = -MID; m.renderOrder = -10; m.userData.keep = true; root.add(m);
  }
  let sun = null;
  function lights(sky, gnd, hi, sunC, si) {
    root.add(new THREE.HemisphereLight(sky, gnd, hi));
    sun = new THREE.DirectionalLight(sunC, si); sun.position.set(-260, 330, 160); sun.target.position.set(0, -DROP, -MID); sun.castShadow = true;
    const n = st.coarse ? 2048 : 4096; sun.shadow.mapSize.set(n, n); Object.assign(sun.shadow.camera, { left: -330, right: 330, top: 330, bottom: -330, near: 10, far: 1100 }); sun.shadow.bias = -0.0015; sun.shadow.normalBias = 1.6;
    root.add(sun, sun.target);
  }
  const aimSun = () => { if (!sun) return; root.updateMatrixWorld(true); const a = new THREE.Vector3(), b = new THREE.Vector3(); st.sunDir.copy(sun.getWorldPosition(a)).sub(sun.target.getWorldPosition(b)).normalize(); };

  /* ---------- the ground, as the rules shape it (a 3 m grid from snowAt; the wall is drawn by the scene) ---------- */
  function ground(colour, q = {}) {
    const X0 = -420, X1 = 420, D0 = -170, D1 = FAR + 170, s = 3, nx = Math.round((X1 - X0) / s), nd = Math.round((D1 - D0) / s);
    const pos = [], col = [], uv = [], uvP = [], inP = [], idx = [], idxP = [], c = new THREE.Color();
    for (let j = 0; j <= nd; j++) for (let i = 0; i <= nx; i++) {
      const x = X0 + i * s, d = D0 + j * s, e = sdf(x, d), pr = pastRim(x, d); pos.push(x, snowAt(x, d), -d);
      const sl = Math.hypot(snowAt(x + 1.5, d) - snowAt(x - 1.5, d), snowAt(x, d + 1.5) - snowAt(x, d - 1.5)) / 3;
      c.setHex(0xffffff); colour(c, x, d, e, e > 0 ? e / bankOf(x, d)[0] : 0, sl, pr); col.push(c.r, c.g, c.b);
      const t = q.uv ? q.uv(x, d) : [0, 0]; uv.push(t[0], t[1]);
      if (q.pit) { const p = q.pit.uv(x, d); uvP.push(p[0], p[1]); inP.push(pr < q.pit.edge); }
    }
    for (let j = 0; j < nd; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, dd = cc + 1;
      (q.pit && inP[a] && inP[b] && inP[cc] && inP[dd] ? idxP : idx).push(a, cc, b, b, cc, dd);
    }
    const P3 = new THREE.Float32BufferAttribute(pos, 3);
    const mk = (ix, mat, attrs) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', P3); for (const k in attrs) g.setAttribute(k, attrs[k]); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = true; m.userData.keep = true; root.add(m); return m; };
    mk(idx, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: q.map || null }), { color: new THREE.Float32BufferAttribute(col, 3), uv: new THREE.Float32BufferAttribute(uv, 2) });
    // the pit on its own sheet when it has its own picture (the pinball's playfield); the seam runs under the wall
    if (q.pit) mk(idxP, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, map: q.pit.map }), { uv: new THREE.Float32BufferAttribute(uvP, 2) });
    const far = new THREE.RingGeometry(285, 4200, 48); far.rotateX(-Math.PI / 2);
    const fm = new THREE.Mesh(far, new THREE.MeshLambertMaterial({ color: q.far, map: q.farMap || null })); fm.position.set(0, 0.2, -MID); fm.receiveShadow = true; fm.userData.keep = true; root.add(fm);
  }
  // the wall's middle line, in N pieces round the pit (WALL in roll-logic.js: a ball meets it, so draw it where it is)
  function wall(N, seg) {
    const mid = WALL.off + WALL.thick / 2;
    const edge = a => { let lo = 40, hi = 300; const at = r => [Math.cos(a) * r * 1.25, MID + Math.sin(a) * r]; for (let i = 0; i < 32; i++) { const m = (lo + hi) / 2, [x, d] = at(m); if (pastRim(x, d) < mid) lo = m; else hi = m; } return at(lo); };
    const pts = []; for (let i = 0; i < N; i++) pts.push(edge(i / N * 6.283));
    for (let i = 0; i < N; i++) {
      const [x, d] = pts[i], [x2, d2] = pts[(i + 1) % N], tx = x2 - x, td = d2 - d, l = Math.hypot(tx, td) || 1, cx = (x + x2) / 2, cd = (d + d2) / 2, top = wallTop(cx, cd);
      seg({ cx, cd, g: snowAt(cx, cd), top, low: top < 1.5, l, ry: Math.atan2(td, tx), i });
    }
  }
  // the two ledges: a plank deck, your mat and a spare, a post either side with a lamp on it, a face under each lip
  function ledges(C, lamp, face) {
    for (const [td, s] of [[0, 1], [FAR, -1]]) {
      const z = d => -(td + s * d);
      box(17, 0.3, 8, C.deck, 0, -0.1, z(-2.9)); for (let i = -8; i <= 8; i += 1.2) box(0.06, 0.32, 8, C.seam, i, -0.09, z(-2.9));
      for (const mx of [0, -3.5]) box(1.5, 0.06, 1.5, 0x2f6b3a, mx * s, 0.03, z(0));
      for (const px of [-8.2, 8.2]) { box(0.45, 3.4, 0.45, C.post, px, 1.7, z(0.8)); box(0.3, 1.0, 7.5, C.post, px, 0.5, z(-2.6)); lamp(px, 3.6, z(0.8)); }
      face(td, s);
    }
  }

  /* ---------- the rings: the scene's stones always; a dark, a next and a lit look each ---------- */
  function ringGeo(rg, ri, ro, up) {
    const n = 72, pos = [], idx = [];
    for (let i = 0; i <= n; i++) { const a = i / n * 6.283; for (const rr of [ri, ro]) { const x = rg.x + rr * Math.cos(a), d = rg.d + rr * Math.sin(a); pos.push(x, field(x, d) + up, -d); } }
    for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const pulses = []; let RINGS3 = [];
  function buildRings(St) {
    RINGS3 = RINGS.map(rg => {
      const spot = i => { const a = i / 8 * 6.283 + 0.2, x = rg.x + 15.6 * Math.cos(a), d = rg.d + 15.6 * Math.sin(a); return [x, field(x, d), d, a]; };
      for (let i = 0; i < 8; i++) { const [x, y, d, a] = spot(i); St.stone(x, y, d, a, i); }
      const g = new THREE.Group(); g.userData.keep = true; root.add(g);
      const dark = new THREE.Mesh(ringGeo(rg, 13.4, 15, 0.25), new THREE.MeshLambertMaterial({ color: St.dark, side: THREE.DoubleSide })); dark.receiveShadow = true; g.add(dark);
      const next = new THREE.Group(); g.add(next);
      next.add(new THREE.Mesh(ringGeo(rg, 13.4, 15, 0.27), BM(St.next, { side: THREE.DoubleSide, transparent: true, opacity: 0.8 })));
      const lit = new THREE.Group(); g.add(lit);
      lit.add(new THREE.Mesh(ringGeo(rg, 13.4, 15, 0.29), BM(St.lit, { side: THREE.DoubleSide, fog: false })));
      lit.add(new THREE.Mesh(ringGeo(rg, 0, 13.4, 0.2), BM(St.lit, { side: THREE.DoubleSide, transparent: true, opacity: 0.22, depthWrite: false })));
      const fires = [];
      for (let i = 0; i < 8; i += 2) {
        const [x, y, d] = spot(i), F = St.litMark(x, y, -d, lit); F.base = F.o.scale.clone(); F.op = F.gl ? F.gl.material.opacity : 0; F.ph = rnd() * 6.283; F.boost = 0; pulses.push(F); fires.push(F);
        St.nextMark(x, y, -d, next);
      }
      return { g, dark, next, lit, fires };
    });
  }
  function rings(live, nxt) { RINGS3.forEach((q, k) => { q.lit.visible = k === live; q.next.visible = k === nxt && k !== live; q.dark.visible = k !== live && k !== nxt; }); }
  function ring(k) { for (const F of RINGS3[k].fires) F.boost = 1.6; const L0 = RINGS[k], v = wp(L0.x, field(L0.x, L0.d) + 6, L0.d); st.burst(v.x, v.y, v.z, o.ringBurst || 0xffb45a, 6, 22); }

  /* ---------- the big ball, its shadow and (where the floor keeps one) its track ---------- */
  const bl = o.blob || [0x1a1a22, 0.3];
  const blob = new THREE.Mesh(new THREE.CircleGeometry(R * 1.05, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: bl[0], transparent: true, opacity: bl[1], depthWrite: false, toneMapped: false })); blob.renderOrder = 1; blob.userData.keep = true; root.add(blob);
  let big = null, hooks = {}, bx = RINGS[0].x, bd = RINGS[0].d, popping = 0;
  function setBall(obj, hk = {}) { big = obj; obj.userData.keep = true; root.add(obj); hooks = hk; }
  const TRACK = 240, trackPts = [];
  const trackMesh = o.track == null ? null : new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ color: o.track, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
  if (trackMesh) { trackMesh.receiveShadow = true; trackMesh.userData.keep = true; trackMesh.visible = false; root.add(trackMesh); }
  function drawTrack() {
    if (!trackMesh) return;
    const n = trackPts.length; if (n < 2) { trackMesh.visible = false; return; }
    const pos = new Float32Array(n * 6), nrm = new Float32Array(n * 6), idx = [], seg = []; let px = 4.6, pd = 0;
    const up = (x, d) => { const gx = snowAt(x + 0.8, d) - snowAt(x - 0.8, d), gd = snowAt(x, d + 0.8) - snowAt(x, d - 0.8), l = Math.hypot(gx, 1.6, gd); return [-gx / l, 1.6 / l, gd / l]; };
    for (let i = 0; i < n; i++) {
      // across the way it rolled; where it turned back keep the last width, so the strip never folds (as the snowfield's)
      const a = trackPts[Math.max(0, i - 1)], b = trackPts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dd = b[1] - a[1], l = Math.hypot(dx, dd), [x, d] = trackPts[i];
      if (l > 0.5) { px = -dd / l * 4.6; pd = dx / l * 4.6; }
      pos.set([x - px, snowAt(x - px, d - pd) + 0.16, -(d - pd), x + px, snowAt(x + px, d + pd) + 0.16, -(d + pd)], i * 6);
      nrm.set([...up(x - px, d - pd), ...up(x + px, d + pd)], i * 6);
      if (i < n - 1) { const k = i * 2; if (Math.hypot(trackPts[i + 1][0] - x, trackPts[i + 1][1] - d) < 6) seg.push(k); }
    }
    for (const k of seg) {   // each piece wound to face up, whichever way it rolled
      const Q = j => [pos[j * 3], pos[j * 3 + 2]], A = Q(k), B = Q(k + 1), C = Q(k + 2), D = Q(k + 3);
      const up1 = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) < 0, up2 = (D[0] - B[0]) * (C[1] - B[1]) - (D[1] - B[1]) * (C[0] - B[0]) < 0;
      idx.push(...(up1 ? [k, k + 1, k + 2] : [k, k + 2, k + 1]), ...(up2 ? [k + 1, k + 3, k + 2] : [k + 1, k + 2, k + 3]));
    }
    const g = trackMesh.geometry; g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); g.setIndex(idx); g.computeBoundingSphere(); trackMesh.visible = true;
  }
  function placeBall(x, d) { big.position.set(x, centreAt(x, d), -d); blob.position.set(x, field(x, d) + 0.22, -d); blob.visible = sdf(x, d) < -R; }
  function ball(x, d) {
    const dx = x - bx, dd = d - bd, m = Math.hypot(dx, dd);
    if (m > 1e-4 && hooks.roll) hooks.roll(dx, dd, m);
    bx = x; bd = d; placeBall(x, d); big.visible = true;
    const last = trackPts[trackPts.length - 1];
    if (trackMesh && (!last || Math.hypot(last[0] - x, last[1] - d) > 1.2)) { trackPts.push([x, d]); if (trackPts.length > TRACK) trackPts.shift(); drawTrack(); }
  }
  function back(x, d, quiet = false) {
    trackPts.length = 0; drawTrack(); bx = x; bd = d; placeBall(x, d); big.visible = true; if (hooks.reset) hooks.reset();
    if (quiet) { big.scale.setScalar(1); popping = 0; return; }
    big.scale.setScalar(0.2); popping = 1;
  }
  // a point laid out in ledge A's frame, where it is in the scene just now (sparks and puffs live in the scene)
  const W3 = new THREE.Vector3(), wp = (x, y, d) => root.localToWorld(W3.set(x, y, -d));

  /* ---------- the aim mark: a gold ring where to land, dashes round the big ball at the shove's reach ---------- */
  const aimG = new THREE.Group(); aimG.userData.keep = true; root.add(aimG); aimG.visible = false;
  const AM = (c, op, ro) => { const m = BM(c, { side: THREE.DoubleSide, transparent: true, opacity: op, depthWrite: false, fog: false }); m.userData.ro = ro; return m; };
  const mkAim = (g, m) => { const q = new THREE.Mesh(g, m); q.renderOrder = m.userData.ro; aimG.add(q); return q; };
  const spotE = o.aimEdge == null ? null : mkAim(new THREE.RingGeometry(1.7, 3.8, 40).rotateX(-Math.PI / 2), AM(o.aimEdge, 0.85, 2));
  const aimSpot = mkAim(new THREE.RingGeometry(2.2, 3.3, 40).rotateX(-Math.PI / 2), AM(0xffd84a, 0.95, 3));
  const reachE = o.aimEdge == null ? null : mkAim(new THREE.BufferGeometry(), AM(o.aimEdge, 0.7, 2));
  const reach = mkAim(new THREE.BufferGeometry(), AM(0xffd84a, o.aimEdge == null ? 0.6 : 0.95, 3));
  function dashes(mesh, r, hw, up) {   // 36 dashes round the big ball, a little over the ground
    const pos = [], idx = [], n = 36;
    for (let i = 0; i < n; i++) for (let j = 0; j <= 3; j++) {
      const a = (i + j / 3 * 0.55) / n * 6.283;
      for (const rr of [r - hw, r + hw]) { const px = bx + rr * Math.cos(a), pd = bd + rr * Math.sin(a); pos.push(px, heightAt(px, pd) + up, -pd); }
      if (j < 3) { const k = (i * 4 + j) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    mesh.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); mesh.geometry.setIndex(idx); mesh.geometry.computeBoundingSphere();
  }
  function aim(x, d, r, kind) {
    if (x == null) { aimG.visible = false; return; }
    aimG.visible = true;
    const on = kind !== 'hit'; aimSpot.visible = on; if (spotE) spotE.visible = on;
    if (on) { aimSpot.position.set(x, heightAt(x, d) + 0.35, -d); if (spotE) spotE.position.set(x, heightAt(x, d) + 0.31, -d); }
    dashes(reach, r, 0.45, 0.3); if (reachE) dashes(reachE, r, 0.85, 0.26);
  }

  /* ---------- seats, animation ---------- */
  let seatK = 0; const ticks = [], seatHooks = [];
  function setSeat(k) {
    seatK = k;
    if (k) { root.rotation.y = Math.PI; root.position.set(0, 0, -FAR); } else { root.rotation.y = 0; root.position.set(0, 0, 0); }
    root.updateMatrixWorld(true); aimSun(); st.shadows(); for (const f of seatHooks) f(k);
  }
  function animate(t, dt) {
    for (const F of pulses) {
      const k = 1 + 0.07 * Math.sin(t * 7 + F.ph) + 0.04 * Math.sin(t * 19 + F.ph * 2) + F.boost * 0.45; F.o.scale.copy(F.base).multiplyScalar(k);
      if (F.gl) F.gl.material.opacity = Math.min(1, F.op * (1 + 0.2 * Math.sin(t * 6 + F.ph)) + F.boost * 0.3);
      if (F.boost > 0) F.boost = Math.max(0, F.boost - dt * 0.9);
    }
    if (popping > 0) { popping = Math.max(0, popping - dt * 2.2); big.scale.setScalar(1 - popping * 0.8 + Math.sin((1 - popping) * Math.PI) * 0.08); }
    if (glowPts) { const u = glowPts.material.uniforms; u.uTime.value = t; u.uScale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)); }
    for (const f of ticks) f(t, dt);
    st.tick(dt);
  }

  function finish(extra = {}) {
    st.merge(stat); buildGlows(); rings(1, 2); placeBall(bx, bd); setSeat(0);
    return {
      renderer, scene, camera, sunDir: st.sunDir, aimShadows() {}, groundAt: (x, z) => { const [X, D] = toField(seatK, x, z); return heightAt(X, D); },
      setSeat, rings, ball, back, aim, ring, animate, P, st, wide: { pos: [-150, 70, 10], look: [0, -DROP, -MID + 10], fov: 48 }, ...extra,
    };
  }
  return {
    st, root, stat, rnd, sm, P, BM, VL, VB, paint, add, addB, box, cyl, sph, boxB, sphB, glow, glowPt, dome, lights, ground, wall, ledges, rings: buildRings, setBall, wp, ticks, seatHooks, finish,
    into(g) { into = g || stat; }, pos: () => [bx, bd], hide(on) { if (big) big.visible = !on; blob.visible = !on && sdf(bx, bd) < -R; if (on) aimG.visible = false; },
  };
}
