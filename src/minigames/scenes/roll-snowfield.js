// On a Roll: the snowfield (global THREE). Ported from the grey-box Rhys approved on 18 December 2026
// (tools/minigames/on-a-roll/greybox/scene.html; "This looks like a good enough place to start"): a snowfield on its
// own block of ice ringed by a crevasse between two ice ledges (since 18 December the field sits in a pit instead:
// Rhys, no hazards, banks that keep the snowball in), seven rune rings, a 28 m snowball, seracs, a basalt crag
// with a frozen fall and spruce, the Aurora Hall behind ledge B, mountains and the aurora. Keep it looking at least as
// good as the grey-box's tee render (tools/minigames/on-a-roll/out/greybox-tee.png).
//
// Built on the Cannon Duel stage (shared materials, merge, sparks and dust). Everything hangs off `root`, laid out in
// ledge A's frame (field point (x, d) at (x, y, -d)); setSeat(1) turns root round so ledge B's ball is at the origin,
// which is where the game's camera stands. The lights hang off root too.
//
//   const W = createSnowfield(container)
//   W.setSeat(k)                     whose ledge the camera is on
//   W.rings(live, next)              the lit ring (warm), the next (blue), the rest dark
//   W.ball(x, d)                     where the snowball's middle is (field space); it rolls the right way as it moves
//   W.back(x, d, quiet)              the snowball put at (x, d) (it pops up unless quiet)
//   W.aim(x, d, r, kind)             the gold mark where to land (r: how far the shove reaches; kind 'hit' rings the ball)
//   W.land(x, d, kind)               a ball landing (a puff of snow); W.thud(x, y, d) a hit on the snowball
//   W.ring(k)                        a ring cleared: its braziers flare
//   W.animate(t, dt)

import { createDuelStage, rng } from './duel-stage.js';
import { MID, FAR, R, RINGS, DROP, WALL, field, heightAt, snowAt, wallTop, sdf, pastRim, bankOf, centreAt, toField } from '../roll-logic.js';

export function createSnowfield(container) {
  const st = createDuelStage(container, { fog: [0x2a4068, 480, 2100], far: 8000 });
  const { scene, renderer, camera } = st;
  const root = new THREE.Group(); scene.add(root);
  let into = root; const h = st.helpers(() => into);
  const P = (x, d, up = 0) => new THREE.Vector3(x, heightAt(x, d) + up, -d);
  const rnd = rng(41);
  const L = (c, q) => h.L(c, q);
  const BM = (c, q = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...q });
  const GLOW = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const stat = new THREE.Group(); root.add(stat);           // everything that never moves: merged at the end
  into = stat;

  /* ---------- sky: a dusk dome, stars, the aurora (the grey-box's) ---------- */
  {
    const g = new THREE.SphereGeometry(2600, 32, 16), c = [], p = g.attributes.position;
    const top = new THREE.Color(0x0b1430), mid = new THREE.Color(0x1d3a66), low = new THREE.Color(0x5a7fa8);
    for (let i = 0; i < p.count; i++) { const t = Math.max(0, p.getY(i) / 2600); const k = low.clone().lerp(mid, Math.min(1, t * 3.2)).lerp(top, Math.min(1, Math.max(0, (t - 0.25) * 1.6))); c.push(k.r, k.g, k.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    const dome = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false })); dome.position.z = -MID; dome.renderOrder = -10; dome.userData.keep = true; root.add(dome);
    const sp = []; for (let i = 0; i < 900; i++) { const a = rnd() * 6.283, e = 0.12 + rnd() * 1.35; sp.push(2500 * Math.cos(e) * Math.cos(a), 2500 * Math.sin(e), 2500 * Math.cos(e) * Math.sin(a) - MID); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false, toneMapped: false })); stars.userData.keep = true; root.add(stars);
  }
  const curtains = [];
  function curtain(x0, d0, x1, d1, y0, hh, amp, ph, op) {
    const n = 70, pos = [], col = [], idx = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, wx = x0 + (x1 - x0) * t + amp * Math.sin(t * 9 + ph), wd = d0 + (d1 - d0) * t + amp * 0.7 * Math.cos(t * 7 + ph);
      const k = 0.55 + 0.45 * Math.sin(t * 23 + ph * 3) * Math.sin(t * 5 + ph), e = Math.sin(Math.PI * t);
      pos.push(wx, y0, -wd, wx, y0 + hh * (0.75 + 0.25 * Math.sin(t * 13 + ph)), -wd);
      col.push(0.02 * k * e * k, 0.2 * k * e * k, 0.12 * k * e * k, 0.1 * k * e * 0.3, 0.03 * k * e * 0.3, 0.2 * k * e * 0.3);
    }
    for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: op * 0.45, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, fog: false, toneMapped: false }));
    m.userData.keep = true; m.userData.base = op * 0.45; m.userData.ph = ph; root.add(m); curtains.push(m);
  }
  curtain(-900, 1250, 700, 1500, 150, 520, 90, 0.4, 0.85); curtain(-300, 1500, 1300, 1250, 230, 600, 120, 2.1, 0.6); curtain(-1400, 300, -1100, 1400, 160, 480, 80, 4.0, 0.5);
  curtain(-800, -1300, 900, -1500, 150, 520, 90, 1.4, 0.8); curtain(1200, -200, 1300, -1300, 180, 480, 80, 3.3, 0.5);

  /* ---------- light: a bright moon from the left behind ledge A, a cool sky fill (on root, so it turns with it) ---------- */
  root.add(new THREE.HemisphereLight(0xb4caf4, 0x3a4f76, 0.74));
  const moon = new THREE.DirectionalLight(0xe6eeff, 0.92); moon.position.set(-260, 330, 160); moon.target.position.set(0, -DROP, -MID); moon.castShadow = true;
  const sm = st.coarse ? 2048 : 4096; moon.shadow.mapSize.set(sm, sm); Object.assign(moon.shadow.camera, { left: -330, right: 330, top: 330, bottom: -330, near: 10, far: 1100 }); moon.shadow.bias = -0.0015; moon.shadow.normalBias = 1.6;
  root.add(moon, moon.target);
  const aimSun = () => { root.updateMatrixWorld(true); const a = new THREE.Vector3(), b = new THREE.Vector3(); st.sunDir.copy(moon.getWorldPosition(a)).sub(moon.target.getWorldPosition(b)).normalize(); };

  /* ---------- the ground: snow, the pit's banks blue where steep ---------- */
  {
    const X0 = -420, X1 = 420, D0 = -170, D1 = FAR + 170, s = 3, nx = Math.round((X1 - X0) / s), nd = Math.round((D1 - D0) / s), pos = [], col = [], idx = [], c = new THREE.Color();
    const hi = new THREE.Color(0xffffff), lo = new THREE.Color(0xb5cbe6), BANK_HI = new THREE.Color(0x8fb2da), CREST = new THREE.Color(0xf4f8fd);
    for (let j = 0; j <= nd; j++) for (let i = 0; i <= nx; i++) {
      const x = X0 + i * s, d = D0 + j * s, y = snowAt(x, d); pos.push(x, y, -d); const e = sdf(x, d);   // the wall is drawn as blocks
      const sl = Math.hypot(snowAt(x + 1.5, d) - snowAt(x - 1.5, d), snowAt(x, d + 1.5) - snowAt(x, d - 1.5)) / 3;
      if (e <= 0) { const f = field(x, d) + DROP; c.setHex(0xeef3fa); c.lerp(f > 0 ? hi : lo, Math.min(1, Math.abs(f) / 3.2) * 0.8); }
      else if (pastRim(x, d) < 0) {   // the pit's banks: bluer toward the top, a white crest along it
        const u = e / bankOf(x, d)[0]; c.setHex(0xc9d8ec); c.lerp(BANK_HI, Math.min(1, u * 1.15));
        if (u > 0.9) c.lerp(CREST, (u - 0.9) / 0.1);
        c.offsetHSL(0, 0, 0.02 * Math.sin(x * 0.21 + d * 0.17) * Math.sin(x * 0.07 - d * 0.11));
      }
      else if (sl > 0.6) c.setHex(0x86b7e2); else if (sl > 0.28) c.setHex(0xb7d4ee); else { c.setHex(0xd8e4f2); c.offsetHSL(0, 0, 0.02 * Math.sin(x * 0.07) * Math.sin(d * 0.05)); }
      col.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < nd; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, dd = cc + 1; idx.push(a, cc, b, b, cc, dd); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.receiveShadow = true; m.castShadow = true; m.userData.keep = true; root.add(m);
    const far = new THREE.RingGeometry(285, 4200, 48); far.rotateX(-Math.PI / 2); const fm = new THREE.Mesh(far, L(0xd3dfee)); fm.position.set(0, 0.2, -MID); fm.receiveShadow = true; stat.add(fm);
  }

  /* ---------- mountains in two rows, seracs, the crag and its frozen fall, spruce, ice blocks, the Aurora Hall ---------- */
  for (let i = 0; i < 34; i++) {
    const row = i % 2, a = i / 34 * 6.283 + 0.2 * rnd(), rr = (row ? 1250 : 820) + rnd() * 160, hh = (row ? 140 : 70) + rnd() * 70, w = (row ? 340 : 240) + rnd() * 120, x = rr * Math.sin(a), d = MID + rr * Math.cos(a);
    const g = new THREE.ConeGeometry(w, hh, 5 + Math.floor(rnd() * 3), 3), p = g.attributes.position, cc = [], k = new THREE.Color();
    for (let j = 0; j < p.count; j++) { p.setX(j, p.getX(j) + (rnd() - 0.5) * w * 0.16); p.setZ(j, p.getZ(j) + (rnd() - 0.5) * w * 0.16); const t = (p.getY(j) + hh / 2) / hh; k.setHex(t > 0.45 ? 0xe4ecf6 : (row ? 0x4b5a76 : 0x56657f)); cc.push(k.r, k.g, k.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); m.position.set(x, hh / 2 - 8, -d); m.rotation.y = rnd() * 6; m.userData.keep = true; root.add(m);
  }
  const box = (w, hh, dd, c, x, y, z, ry = 0) => { const m = h.box(w, hh, dd, c, x, y, z); m.rotation.y = ry; return m; };
  function serac(x, d, s) {
    const n = 3 + Math.floor(rnd() * 4);
    for (let i = 0; i < n; i++) {
      const w = (5 + rnd() * 9) * s, hh = (10 + rnd() * 26) * s, px = x + (rnd() - 0.5) * 22 * s, pd = d + (rnd() - 0.5) * 22 * s;
      const m = box(w, hh, w * (0.7 + rnd() * 0.6), [0xbfdcf5, 0x9cc6ea, 0xd9ebfa][i % 3], px, heightAt(px, pd) + hh / 2 - 1, -pd, rnd() * 3); m.rotation.z = (rnd() - 0.5) * 0.16; m.rotation.x = (rnd() - 0.5) * 0.12;
    }
  }
  for (const [x, d, s] of [[-150, 90, 1.1], [-175, 130, 1.5], [-150, 170, 1.2], [-205, 100, 1.7], [-215, 165, 1.9], [-165, 205, 1.0], [-250, 130, 2.1], [-140, 50, 0.8], [-190, 230, 1.3],
    [150, FAR - 90, 1.1], [175, FAR - 130, 1.5], [205, FAR - 100, 1.7], [140, FAR - 50, 0.8]]) serac(x, d, s);
  {
    const cx = 170, cd = MID + 6;
    for (let i = 0; i < 16; i++) { const w = 16 + rnd() * 22, hh = 18 + rnd() * 50, px = cx + (rnd() - 0.3) * 80, pd = cd + (rnd() - 0.5) * 150; box(w, hh, w * (0.7 + rnd() * 0.5), [0x3f4756, 0x4a5262, 0x363d4a][i % 3], px, heightAt(px, pd) + hh / 2 - 2, -pd, rnd() * 3); }
    for (let i = 0; i < 5; i++) box(7 - i * 0.6, 46 - i * 5, 5, 0xcfe8ff, cx - 34 + i * 1.5, heightAt(cx - 34, cd) + 21 - i * 2.5, -(cd - 8 + i * 6), 0.2);
    for (let i = 0; i < 46; i++) { const px = cx - 48 + rnd() * 150, pd = cd - 110 + rnd() * 230; if (pastRim(px, pd) < 10) continue; const hh = 7 + rnd() * 8, y = heightAt(px, pd); h.add(new THREE.ConeGeometry(2.6 + rnd() * 1.4, hh, 6), 0x1f3b36, px, y + hh / 2 + 1, -pd); h.add(new THREE.CylinderGeometry(0.4, 0.5, 2, 5), 0x3a2c22, px, y + 1, -pd); }
  }
  for (let i = 0; i < 90; i++) {
    const a = rnd() * 6.283, rr = 150 + rnd() * 230, x = rr * Math.sin(a) * 1.25, d = MID + rr * Math.cos(a);
    if (pastRim(x, d) < 12 || (Math.abs(x) < 150 && (d < 52 || d > FAR - 52))) continue;
    const w = 3 + rnd() * 8; box(w, w * (0.5 + rnd()), w * (0.6 + rnd() * 0.8), [0xcfe2f5, 0xa9cdee][i % 2], x, heightAt(x, d) + w * 0.25, -d, rnd() * 3).rotation.z = (rnd() - 0.5) * 0.6;
  }
  {
    const x = 120, d = FAR + 95, y = heightAt(x, d); box(46, 10, 16, 0x5a4636, x, y + 5, -d, 0.25);
    const roof = new THREE.CylinderGeometry(0.1, 12, 10, 4, 1); roof.rotateY(Math.PI / 4); const r = h.add(roof, 0xe8eef6, x, y + 15, -d); r.rotation.y = 0.25; r.scale.set(2.3, 1, 0.95);
    for (let i = -3; i <= 3; i++) { const o = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.6), BM(0xffc56a, { fog: false })); o.position.set(x + i * 5.6 * Math.cos(0.25) - 8.2 * Math.sin(0.25), y + 4.6, -d - i * 5.6 * Math.sin(0.25) + 8.2 * Math.cos(0.25)); o.rotation.y = 0.25; stat.add(o); }
  }

  /* ---------- the ice wall along the top of the banks (the ball meets it: WALL in roll-logic.js) ---------- */
  {
    const mid = WALL.off + WALL.thick / 2;
    const edge = a => {   // the wall's middle line, out along angle a from the field's middle
      let lo = 40, hi = 300; const at = r => [Math.cos(a) * r * 1.25, MID + Math.sin(a) * r];
      for (let i = 0; i < 32; i++) { const m = (lo + hi) / 2, [x, d] = at(m); if (pastRim(x, d) < mid) lo = m; else hi = m; }
      return at(lo);
    };
    const N = 240, pts = []; for (let i = 0; i < N; i++) pts.push(edge(i / N * 6.283));
    const ICE = [0xbfe0f8, 0xa6d0f2, 0xd6ecfb, 0x8fc0ea];
    for (let i = 0; i < N; i++) {
      const [x, d] = pts[i], [x2, d2] = pts[(i + 1) % N], tx = x2 - x, td = d2 - d, l = Math.hypot(tx, td) || 1, ry = Math.atan2(td, tx);
      const cx = (x + x2) / 2, cd = (d + d2) / 2, g = snowAt(cx, cd), top = wallTop(cx, cd), low = top < 1.5;
      const hh = top + (low ? 0.15 : 0.4) * rnd() + 0.6;            // sunk 0.6 m into the snow
      const b1 = box(l + 0.6, hh, WALL.thick * (0.92 + 0.12 * rnd()), ICE[i % 4], cx, g + hh / 2 - 0.6, -cd, ry); b1.rotation.z = (rnd() - 0.5) * 0.04;
      if (!low && rnd() < 0.55) {                                     // broken blocks and slabs along the top
        const w = 1.2 + rnd() * 1.8, ht = 0.6 + rnd() * 1.3, o = (rnd() - 0.5) * (WALL.thick - w);
        const px = cx - td / l * o, pd = cd + tx / l * o, m = box(w, ht, w * (0.6 + rnd() * 0.5), ICE[(i + 1) % 4], px, snowAt(px, pd) + top + ht / 2 - 0.2, -pd, ry + (rnd() - 0.5) * 0.6);
        m.rotation.z = (rnd() - 0.5) * 0.3;
      }
    }
  }

  /* ---------- braziers: a flame and a glow ---------- */
  const flames = [];
  function fire(x, y, z, s = 1, par = root) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.5 * s, 1.5 * s, 6), BM(0xffa63d, { fog: false })); f.position.set(x, y + 0.75 * s, z); par.add(f);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffb45a, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, map: GLOW })); gl.position.set(x, y + 0.9 * s, z); gl.scale.set(7 * s, 7 * s, 1); par.add(gl);
    const F = { f, gl, s, ph: rnd() * 6.283, boost: 0 }; flames.push(F); return F;
  }

  /* ---------- the two ice ledges: plank deck, two mats, braziers on posts, a rail; ice blocks under each lip ---------- */
  for (const [td, s] of [[0, 1], [FAR, -1]]) {
    const z = d => -(td + s * d);
    box(17, 0.3, 8, 0x6b5240, 0, 0.05 - 0.15, z(-2.9)); for (let i = -8; i <= 8; i += 1.2) box(0.06, 0.32, 8, 0x4a382b, i, 0.06 - 0.15, z(-2.9));
    for (const mx of [0, -3.5]) box(1.5, 0.06, 1.5, 0x2f6b3a, mx * s, 0.03, z(0));   // your mat (the ball's), and a spare beside it
    for (const px of [-8.2, 8.2]) { box(0.45, 3.4, 0.45, 0x4a382b, px, 1.7, z(0.8)); box(1.3, 0.25, 1.3, 0x2c2c30, px, 3.5, z(0.8)); fire(px, 3.6, z(0.8), 1.1); box(0.3, 1.0, 7.5, 0x4a382b, px, 0.5, z(-2.6)); }
    for (let i = 0; i < 26; i++) { const x = -140 + i * 11 + rnd() * 5, w = 8 + rnd() * 8, hh = 8 + rnd() * 16; box(w, hh, 6 + rnd() * 5, [0x9cc6ea, 0xbfdcf5, 0x7fb1df][i % 3], x, -hh / 2 - 4 - rnd() * 6, -(td + s * (6 + rnd() * 3)), (rnd() - 0.5) * 0.3); }
  }

  /* ---------- the rune rings: stones always; a dark, a blue (next) and a warm (lit) look each ---------- */
  function ringGeo(rg, ri, ro, up) {
    const n = 72, pos = [], idx = [];
    for (let i = 0; i <= n; i++) { const a = i / n * 6.283; for (const rr of [ri, ro]) { const x = rg.x + rr * Math.cos(a), d = rg.d + rr * Math.sin(a); pos.push(x, field(x, d) + up, -d); } }
    for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const RINGS3 = RINGS.map(rg => {
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * 6.283 + 0.2, x = rg.x + 15.6 * Math.cos(a), d = rg.d + 15.6 * Math.sin(a), y = field(x, d);
      const m = box(1.4, 2.4 + ((i * 7) % 3) * 0.4, 0.8, 0x6b7689, x, y + 1.2, -d, -a + Math.PI / 2); m.rotation.z = ((i % 3) - 1) * 0.07;
    }
    const g = new THREE.Group(); g.userData.keep = true; root.add(g);
    const dark = new THREE.Mesh(ringGeo(rg, 13.4, 15, 0.25), new THREE.MeshLambertMaterial({ color: 0x7b8aa3, side: THREE.DoubleSide })); dark.receiveShadow = true; g.add(dark);
    const next = new THREE.Group(); g.add(next);
    next.add(new THREE.Mesh(ringGeo(rg, 13.4, 15, 0.27), BM(0x7fe0ff, { side: THREE.DoubleSide, transparent: true, opacity: 0.75 })));
    const lit = new THREE.Group(); g.add(lit);
    lit.add(new THREE.Mesh(ringGeo(rg, 13.4, 15, 0.29), BM(0xffa63d, { side: THREE.DoubleSide, fog: false })));
    const fill = new THREE.Mesh(ringGeo(rg, 0, 13.4, 0.2), BM(0xffb45a, { side: THREE.DoubleSide, transparent: true, opacity: 0.22, depthWrite: false })); lit.add(fill);
    const fires = [];
    for (let i = 0; i < 8; i += 2) {
      const a = i / 8 * 6.283 + 0.2, x = rg.x + 15.6 * Math.cos(a), d = rg.d + 15.6 * Math.sin(a), y = field(x, d);
      fires.push(fire(x, y + 2.9, -d, 1.5, lit));
      const o = new THREE.Mesh(new THREE.SphereGeometry(0.6, 6, 5), BM(0x7fe0ff, { fog: false })); o.position.set(x, y + 3.3, -d); next.add(o);
    }
    return { g, dark, next, lit, fill, fires };
  });
  function rings(live, nxt) { RINGS3.forEach((q, k) => { q.lit.visible = k === live; q.next.visible = k === nxt && k !== live; q.dark.visible = k !== live && k !== nxt; }); }

  /* ---------- the snowball, its shadow and its track ---------- */
  const sg = new THREE.IcosahedronGeometry(R, 3), sp = sg.attributes.position;
  for (let i = 0; i < sp.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(sp, i), k = 1 + 0.03 * Math.sin(v.x * 0.9 + v.y * 1.3) * Math.sin(v.z * 1.1) + 0.012 * Math.sin(v.x * 2.7 - v.z * 2.1); sp.setXYZ(i, v.x * k, v.y * k, v.z * k); }
  sg.computeVertexNormals();
  const snow = new THREE.Mesh(sg, new THREE.MeshLambertMaterial({ color: 0xf6f9fd, flatShading: true })); snow.castShadow = false; snow.receiveShadow = true; snow.userData.keep = true; root.add(snow);
  const blob = new THREE.Mesh(new THREE.CircleGeometry(R * 1.05, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x51627e, transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false })); blob.renderOrder = 1; blob.userData.keep = true; root.add(blob);
  const TRACK = 240, trackPts = [];
  const trackMesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ color: 0xb4c6de, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); trackMesh.receiveShadow = true; trackMesh.userData.keep = true; root.add(trackMesh);
  function drawTrack() {
    const n = trackPts.length; if (n < 2) { trackMesh.visible = false; return; }
    const pos = new Float32Array(n * 6), nrm = new Float32Array(n * 6), idx = [], seg = []; let px = 4.6, pd = 0;
    const up = (x, d) => { const gx = snowAt(x + 0.8, d) - snowAt(x - 0.8, d), gd = snowAt(x, d + 0.8) - snowAt(x, d - 0.8), l = Math.hypot(gx, 1.6, gd); return [-gx / l, 1.6 / l, gd / l]; };
    for (let i = 0; i < n; i++) {
      // across the way it rolled; where it turned back (the neighbours meet) keep the last width, so the strip never folds
      const a = trackPts[Math.max(0, i - 1)], b = trackPts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dd = b[1] - a[1], l = Math.hypot(dx, dd), [x, d] = trackPts[i];
      if (l > 0.5) { px = -dd / l * 4.6; pd = dx / l * 4.6; }
      pos.set([x - px, snowAt(x - px, d - pd) + 0.16, -(d - pd), x + px, snowAt(x + px, d + pd) + 0.16, -(d + pd)], i * 6);
      nrm.set([...up(x - px, d - pd), ...up(x + px, d + pd)], i * 6);   // lit as the snow under it (computed normals went black where it folded)
      if (i < n - 1) { const k = i * 2; if (Math.hypot(trackPts[i + 1][0] - x, trackPts[i + 1][1] - d) < 6) seg.push(k); }
    }
    // each piece wound to face up, whichever way it rolled (a face seen from below is lit from below: dark)
    for (const k of seg) {
      const P = j => [pos[j * 3], pos[j * 3 + 2]], A = P(k), B = P(k + 1), C = P(k + 2), D = P(k + 3);
      const up1 = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) < 0, up2 = (D[0] - B[0]) * (C[1] - B[1]) - (D[1] - B[1]) * (C[0] - B[0]) < 0;
      idx.push(...(up1 ? [k, k + 1, k + 2] : [k, k + 2, k + 1]), ...(up2 ? [k + 1, k + 3, k + 2] : [k + 1, k + 2, k + 3]));
    }
    const g = trackMesh.geometry; g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); g.setIndex(idx); g.computeBoundingSphere(); trackMesh.visible = true;
  }
  let bx = RINGS[0].x, bd = RINGS[0].d, popping = 0;
  const qa = new THREE.Quaternion(), ax3 = new THREE.Vector3();
  function placeBall(x, d) { snow.position.set(x, centreAt(x, d), -d); blob.position.set(x, field(x, d) + 0.22, -d); blob.visible = sdf(x, d) < -R; }   // the flat shadow only on the field
  function ball(x, d) {
    const dx = x - bx, dd = d - bd, m = Math.hypot(dx, dd);
    if (m > 1e-4) { ax3.set(-dd, 0, -dx).normalize(); qa.setFromAxisAngle(ax3, m / R); snow.quaternion.premultiply(qa); }   // rolls about the axis across its way
    bx = x; bd = d; placeBall(x, d); snow.visible = true;
    const last = trackPts[trackPts.length - 1];
    if (!last || Math.hypot(last[0] - x, last[1] - d) > 1.2) { trackPts.push([x, d]); if (trackPts.length > TRACK) trackPts.shift(); drawTrack(); }
  }
  function back(x, d, quiet = false) { trackPts.length = 0; drawTrack(); bx = x; bd = d; placeBall(x, d); snow.visible = true; if (quiet) { snow.scale.setScalar(1); popping = 0; return; } snow.scale.setScalar(0.2); popping = 1; const v = wp(x, field(x, d) + 2, d); st.dust(v.x, v.y, v.z, 0xeef4fb, 10, 4, 3); }

  // a point laid out in ledge A's frame, where it is in the scene just now (the sparks and puffs live in the scene)
  const W3 = new THREE.Vector3(), wp = (x, y, d) => root.localToWorld(W3.set(x, y, -d));
  /* ---------- the aim mark, landings, hits, a cleared ring ---------- */
  const aimG = new THREE.Group(); aimG.userData.keep = true; root.add(aimG); aimG.visible = false;
  const aimSpot = new THREE.Mesh(new THREE.RingGeometry(2.2, 3.3, 40).rotateX(-Math.PI / 2), BM(0xffd84a, { side: THREE.DoubleSide, transparent: true, opacity: 0.95, depthWrite: false, fog: false })); aimSpot.renderOrder = 3; aimG.add(aimSpot);
  const reach = new THREE.Mesh(new THREE.BufferGeometry(), BM(0xffd84a, { side: THREE.DoubleSide, transparent: true, opacity: 0.6, depthWrite: false, fog: false })); reach.renderOrder = 3; aimG.add(reach);
  function aim(x, d, r, kind) {
    if (x == null) { aimG.visible = false; return; }
    aimG.visible = true;
    if (kind === 'hit') { aimSpot.visible = false; } else { aimSpot.visible = true; aimSpot.position.set(x, heightAt(x, d) + 0.35, -d); }
    // 36 dashes round the snowball at the shove's reach, 0.9 m wide, a little over the snow
    const pos = [], idx = [], n = 36;
    for (let i = 0; i < n; i++) for (let j = 0; j <= 3; j++) {
      const a = (i + j / 3 * 0.55) / n * 6.283;
      for (const rr of [r - 0.45, r + 0.45]) { const px = bx + rr * Math.cos(a), pd = bd + rr * Math.sin(a); pos.push(px, heightAt(px, pd) + 0.3, -pd); }
      if (j < 3) { const k = (i * 4 + j) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    reach.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); reach.geometry.setIndex(idx); reach.geometry.computeBoundingSphere();
  }
  function land(x, d, kind) { const v = wp(x, heightAt(x, d) + 0.6, d); st.dust(v.x, v.y, v.z, 0xf1f5fb, kind === 'miss' ? 4 : 7, 2.2, 2); }
  function thud(x, y, d) { const v = wp(x, y, d); st.burst(v.x, v.y, v.z, 0xffffff, 3.2, 14); st.dust(v.x, v.y, v.z, 0xf1f5fb, 8, 3, 3); }
  function ring(k) { const q = RINGS3[k]; for (const F of q.fires) F.boost = 1.6; const L0 = RINGS[k], v = wp(L0.x, field(L0.x, L0.d) + 6, L0.d); st.burst(v.x, v.y, v.z, 0xffb45a, 6, 22); }

  /* ---------- seats, animation ---------- */
  let seatK = 0;
  function setSeat(k) {
    seatK = k;
    if (k) { root.rotation.y = Math.PI; root.position.set(0, 0, -FAR); } else { root.rotation.y = 0; root.position.set(0, 0, 0); }
    root.updateMatrixWorld(true); aimSun(); st.shadows();
  }
  function animate(t, dt) {
    for (const F of flames) { const k = 1 + 0.12 * Math.sin(t * 9 + F.ph) + 0.07 * Math.sin(t * 23 + F.ph * 2) + F.boost; F.f.scale.set(1, k, 1); F.gl.material.opacity = Math.min(1, 0.42 + 0.1 * Math.sin(t * 7 + F.ph) + F.boost * 0.3); if (F.boost > 0) F.boost = Math.max(0, F.boost - dt * 0.9); }
    for (const m of curtains) m.material.opacity = m.userData.base * (0.75 + 0.25 * Math.sin(t * 0.21 + m.userData.ph) * Math.sin(t * 0.13 + m.userData.ph * 1.7));
    if (popping > 0) { popping = Math.max(0, popping - dt * 2.2); snow.scale.setScalar(1 - popping * 0.8 + Math.sin((1 - popping) * Math.PI) * 0.08); }
    st.tick(dt);
  }

  st.merge(stat);
  rings(1, 2); placeBall(bx, bd); setSeat(0);
  return {
    renderer, scene, camera, sunDir: st.sunDir, aimShadows() {}, groundAt: (x, z) => { const [X, D] = toField(seatK, x, z); return heightAt(X, D); }, setSeat, rings, ball, back, aim, land, thud, ring, animate,
    P, wide: { pos: [-150, 70, 10], look: [0, -DROP, -MID + 10], fov: 48 }, st,
  };
}
