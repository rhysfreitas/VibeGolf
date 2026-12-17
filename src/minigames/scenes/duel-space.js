// Cannon Duel, space battleships: two capital ships low over a planet, asteroids drifting across between them (global
// THREE). Ported from the approved grey-box, tools/minigames/cannon-duel/space.html, book 2 (keep it looking at least as
// good as tools/minigames/cannon-duel/out/s-tee.png): the planet, the hulls and their detail are the grey-box's own code.
// Her ship is drawn again each time a piece falls (seven times a duel at most), and your gun gallery the same way.

import { createDuelStage, tex, hash, RED, BLUE, GOLD, WOOD, DWOOD, IRON } from './duel-stage.js';
import { createSpaceArt } from './duel-space-art.js';
import { SPACE as F } from '../duel/scenes.js';
import { rocksAt } from '../cannon-duel-logic.js';

export function createDuelSpace(container) {
  const st = createDuelStage(container, { background: 0x02040a, far: 40000 }), root = new THREE.Group(); st.scene.add(root);
  let S = root, sd = 7, PIECES = F.PIECES.map(p => ({ ...p })), DOWN = new Set(), GUNUP = true, MASK = 63;
  const { L, P, B, GLOW, ADD, SMOKE, add, box, sph, cyl, beam, flag, banner, cannon, pile, barrel, memo, SG } = st.helpers(() => S);
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, tube = (pts, r, m) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, r, 6), m, 0, 0, 0, false);
  const by = id => PIECES.find(p => p.id === id), up = id => !DOWN.has(id), gone = k => !(MASK >> k & 1), TT = 0;
const VSUN = new THREE.Vector3(-Math.sin(0.5), -0.075, -Math.cos(0.5)).normalize();          // where the sun shows, on the planet's edge
const HULL = 0x8a929c, DHULL = 0x3c424a, CY = 0x7fd8ff;
const A = createSpaceArt({ st }), FRED = 0x8e0c07, FBLUE = 0x0a2cb4;                    // the fleets' paint

// ---------- stars, the planet and its air, the sun on its edge, a moon, far ships ----------
{ const n = 3200, p = new Float32Array(n * 3), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = rnd() * 6.283, y = rnd() * 1.6 - 0.45, r = Math.sqrt(Math.max(0, 1 - Math.min(1, y * y))); p.set([Math.cos(a) * r * 24000, y * 24000, Math.sin(a) * r * 24000], i * 3); const b = 0.45 + rnd() * 0.55, w = rnd(); c.set([b, b * (0.85 + w * 0.15), b * (0.8 + (1 - w) * 0.2)], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); S.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 2.1, sizeAttenuation: false, vertexColors: true, toneMapped: false }))); A.milkyWay(S);
  const neb = tex(128, 128, (k, w) => { const q = k.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(255,255,255,0.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = q; k.fillRect(0, 0, w, w); });
  for (const [x, y, z, s, col] of [[9000, 9000, -18000, 16000, 0x5a3a9a], [-2000, 12000, -19000, 12000, 0x2a6a8a], [14000, 4000, -15000, 9000, 0x8a3a6a], [-15000, 7000, -12000, 10000, 0x3a4a9a]]) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: neb, color: col, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.5, toneMapped: false })); sp.position.set(x, y, z); sp.scale.set(s, s * 0.6, 1); S.add(sp); }
  // the planet: you are 330 m over a ball 60 km across the middle, so its edge sits a few degrees below level
  const RP = 60000, PY = -RP - 330, pt = A.surface();
  const pg = new THREE.SphereGeometry(RP, 220, 90, 0, Math.PI * 2, 0, 0.2), pp = pg.attributes.position, uv = pg.attributes.uv, pc = new Float32Array(pp.count * 3), N = new THREE.Vector3();
  for (let i = 0; i < pp.count; i++) { uv.setXY(i, pp.getX(i) / 8200, pp.getZ(i) / 8200); N.set(pp.getX(i), pp.getY(i), pp.getZ(i)).normalize(); const d = Math.max(0, N.dot(VSUN) + 0.15), l = Math.min(0.85, 0.2 + d * 2.2); pc.set([l * (0.7 + d * 1.5), l * (0.78 + d * 0.5), l * (1.0 - d * 0.3)], i * 3); }
  pg.setAttribute('color', new THREE.BufferAttribute(pc, 3)); add(pg, new THREE.MeshBasicMaterial({ map: pt, vertexColors: true, toneMapped: false }), 0, PY, 0, false); A.clouds(S, pg, PY, RP);
  add(new THREE.SphereGeometry(RP + 150, 160, 60, 0, Math.PI * 2, 0, 0.2), new THREE.MeshBasicMaterial({ color: 0x66b6ff, transparent: true, opacity: 0.1, toneMapped: false, depthWrite: false }), 0, PY, 0, false);
  add(new THREE.SphereGeometry(RP + 420, 160, 60, 0, Math.PI * 2, 0, 0.2), new THREE.MeshBasicMaterial({ color: 0x4a9aff, transparent: true, opacity: 0.06, toneMapped: false, depthWrite: false }), 0, PY, 0, false);
  { const lt = tex(8, 128, (k, w, h) => { const q = k.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(90,160,255,0)'); q.addColorStop(0.6, 'rgba(110,180,255,0.35)'); q.addColorStop(0.9, 'rgba(190,230,255,0.95)'); q.addColorStop(1, 'rgba(255,255,255,1)'); k.fillStyle = q; k.fillRect(0, 0, w, h); }); lt.wrapS = lt.wrapT = THREE.ClampToEdgeWrapping; add(new THREE.CylinderGeometry(6230, 6230, 330, 96, 1, true), new THREE.MeshBasicMaterial({ map: lt, transparent: true, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false, toneMapped: false }), 0, -655 + 165, 0, false); }
  const gl = tex(256, 256, (k, w) => { const q = k.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.035, 'rgba(255,248,225,1)'); q.addColorStop(0.1, 'rgba(255,220,160,0.5)'); q.addColorStop(0.28, 'rgba(255,180,120,0.13)'); q.addColorStop(0.6, 'rgba(150,170,255,0.04)'); q.addColorStop(1, 'rgba(90,140,255,0)'); k.fillStyle = q; k.fillRect(0, 0, w, w); });
  const sunP = VSUN.clone().multiplyScalar(7000); sph(95, GLOW(0xfff6d8), sunP.x, sunP.y, sunP.z, 1, 1, 1, false); for (const [sx, sy, op] of [[2600, 2600, 1], [9000, 500, 0.7], [700, 5200, 0.35]]) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: gl, blending: THREE.AdditiveBlending, depthWrite: false, opacity: op, toneMapped: false })); sp.position.copy(sunP); sp.scale.set(sx, sy, 1); S.add(sp); }
  { const mn = add(new THREE.SphereGeometry(900, 40, 24), new THREE.MeshLambertMaterial({ map: A.moonTex() }), 7200, 5200, -16000, false); mn.rotation.set(0.3, 1.1, 0); }
}

// ---------- a hard-surfaced hull: eight-sided sections along its length, tapering to the bow (+u) ----------
const panelT = tex(512, 512, A.panel);
const pm = (rx, ry, tint = 0xffffff) => { const a = Math.max(0.5, Math.round(rx * 2) / 4), b = Math.max(0.5, Math.round(ry * 2) / 4); return memo('pm' + a + '|' + b + '|' + tint, () => { const t = panelT.clone(); t.needsUpdate = true; t.repeat.set(a, b); return new THREE.MeshLambertMaterial({ map: t, color: tint }); }); };
const pbox = (w, h, d, x, y, z, par, tint) => box(w, h, d, pm(w / 14, h / 14, tint), x, y, z, true, par);
function shipHull(Lh, beam, top, bot, stripe, par) {
  const n = 34, pos = [], uvs = [], idx = [], half = u => { const t = Math.max(0, (u - Lh * 0.1) / (Lh * 0.4)); return beam / 2 * (1 - 0.86 * Math.pow(Math.min(1, t), 1.5)) * (u < -Lh * 0.42 ? 0.9 : 1); };
  const ring = (u, b, tp) => { const mid = (tp + bot) / 2 + 1; return [[0.34 * b, tp], [0.5 * b, tp - 2.6], [0.5 * b, mid], [0.3 * b, bot], [-0.3 * b, bot], [-0.5 * b, mid], [-0.5 * b, tp - 2.6], [-0.34 * b, tp]]; };
  for (let i = 0; i <= n; i++) { const u = -Lh / 2 + Lh * i / n, b = half(u) * 2, t = Math.max(0, (u - Lh * 0.1) / (Lh * 0.4)), tp = top - 3.5 * t * t; ring(u, b, tp).forEach(([z, y], k) => { pos.push(u, y, z); uvs.push(u / 20, k * 0.45); }); }
  for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) { const a = i * 8 + k, b2 = i * 8 + (k + 1) % 8, c = a + 8, d = b2 + 8; idx.push(a, b2, c, b2, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); const gg = g.toNonIndexed(); gg.computeVertexNormals();
  const t = panelT.clone(); t.needsUpdate = true; add(gg, new THREE.MeshLambertMaterial({ map: t, color: 0xdfe4ea, side: THREE.DoubleSide }), 0, 0, 0, true, par);
  box(0.6, top - bot - 1, beam * 0.84, DHULL, -Lh / 2, (top + bot) / 2, 0, true, par);
  for (const s of [1, -1]) { for (let i = 0; i < n; i++) { const u = -Lh / 2 + Lh * (i + 0.5) / n, b = half(u); if (b < 1.2) continue; const o = box(Lh / n + 0.1, 2.5, 0.2, B(stripe), u, (top + bot) / 2 + 2.6, s * (b + 0.08), false, par); box(Lh / n + 0.1, 0.28, 0.22, B(0xdfe6ee), u, (top + bot) / 2 + 4.2, s * (b + 0.09), false, par); if (i % 3 === 0) sph(0.28, GLOW(stripe === FRED ? 0xff5540 : 0x66b0ff), u, top - 2.8, s * (b + 0.15), 1, 1, 1, false, par); } }
  for (const s of [1, -1]) { const u = -Lh * 0.2, o = add(new THREE.PlaneGeometry(7.5, 7.5), A.insignia(stripe), u, (top + bot) / 2 + 2.6, s * (half(u) + 1.0), false, par); if (s < 0) o.rotation.y = Math.PI; }
  return half; }
function scorch(x, y, z, w, h, par, n = 14) { for (let i = 0; i < n; i++) { const s = 1 + rnd() * 2.4, o = box(s, s * 0.7, s * 0.6, 0x1c1d20, x + (rnd() - 0.5) * w, y + (rnd() - 0.2) * h * 0.5, z + (rnd() - 0.5) * 4, true, par); o.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); }
  for (let i = 0; i < 9; i++) { const r = 0.25 + rnd() * 0.5; sph(r, GLOW(i % 2 ? 0xff8a30 : 0xffd060), x + (rnd() - 0.5) * w * 0.8, y + (rnd() - 0.3) * h * 0.4, z + (rnd() - 0.5) * 3 + 1, 1, 1, 1, false, par); }
  sph(Math.max(w, h) * 0.3, ADD(0xff6a20, 0.16), x, y, z + 1, 1, 0.7, 1, false, par);
  for (let i = 0; i < 10; i++) { const s = 0.5 + rnd() * 1.4, o = box(s, s * 0.5, s * 0.8, DHULL, x + (rnd() - 0.5) * w * 1.6, y + h * 0.3 + rnd() * h * 0.9, z + 3 + rnd() * 8, true, par); o.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); } }
function twinGun(s, x, y, z, ry, par, trim) { const g = new THREE.Group(); const cylg = (r, h2, m, px, py, pz) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h2, 14), m); o.position.set(px, py, pz); o.castShadow = true; g.add(o); return o; };
  cylg(1.0, 0.7, pm(1, 1), 0, 0.35, 0); const hs = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.95, 1.7), pm(1, 1)); hs.position.set(0, 1.15, 0.1); hs.castShadow = true; g.add(hs); const tr = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.14, 1.75), B(trim)); tr.position.set(0, 0.86, 0.1); g.add(tr);
  for (const sx of [-0.45, 0.45]) { const b = cylg(0.14, 2.6, P(0x30343a, 80), sx, 1.32, -1.9); b.rotation.x = Math.PI / 2 - 0.16; const m = cylg(0.19, 0.5, P(0x30343a, 80), sx, 1.52, -3.05); m.rotation.x = Math.PI / 2 - 0.16; }
  g.scale.setScalar(s); g.position.set(x, y, z); g.rotation.y = ry; par.add(g); return g; }


// ---------- detail: one instanced mesh of small plates and blocks, and one of lights, per ship ----------
function detailer(par) { const boxes = [], lights = []; return {
  b(x, y, z, w, h, d, shade = 0.5, ry = 0) { boxes.push([x, y, z, w, h, d, shade, ry]); },
  l(x, y, z, s, c) { lights.push([x, y, z, s, c]); },
  done() { const M = new THREE.Matrix4(), Qt = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), C = new THREE.Color();
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), boxes.length); boxes.forEach(([x, y, z, w, h, d, sh, ry], i) => { Qt.setFromEuler(E.set(0, ry, 0)); M.compose(V.set(x, y, z), Qt, Sc.set(w, h, d)); im.setMatrixAt(i, M); im.setColorAt(i, C.setRGB(0.13 + sh * 0.2, 0.145 + sh * 0.21, 0.175 + sh * 0.23)); }); im.castShadow = true; im.receiveShadow = true; par.add(im);
    const lm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), lights.length); lights.forEach(([x, y, z, s, c], i) => { M.compose(V.set(x, y, z), Qt.identity(), Sc.set(s, s * 0.7, s)); lm.setMatrixAt(i, M); lm.setColorAt(i, C.set(c)); }); par.add(lm); } }; }
// plates, hatches, pipes and window lights over a hull's top and both flanks, keeping out of the boxes in `skip`
function dressHull(D, half, Lh, top, bot, skip = [], seed = 1) { let s = seed * 9973; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, mid = (top + bot) / 2 + 1, out = (u, y, z) => skip.some(k => u > k[0] && u < k[1] && y > k[2] && y < k[3] && (k[4] === undefined || z * k[4] > 0));
  for (let i = 0; i < 520; i++) { const u = -Lh / 2 + 2 + r() * (Lh - 6), b = half(u); if (b < 1.6) continue; const side = r() < 0.5 ? 1 : -1, y = mid + 0.4 + r() * (top - 3.4 - mid), w = 0.8 + r() * 3.4, h = 0.4 + r() * 1.5; if (out(u, y, side * b)) continue; D.b(u, y, side * (b + 0.12 + r() * 0.3), w, h, 0.5 + r() * 0.6, 0.25 + r() * 0.6); }
  for (let i = 0; i < 420; i++) { const u = -Lh / 2 + 2 + r() * (Lh - 8), b = half(u) * 0.62; if (b < 1) continue; const z = (r() * 2 - 1) * b, w = 0.8 + r() * 3.6, d = 0.6 + r() * 2.2, h = 0.25 + r() * 0.9; if (out(u, top + 0.5, z)) continue; D.b(u, top - 3.5 * Math.pow(Math.max(0, (u - Lh * 0.1) / (Lh * 0.4)), 2) + h / 2, z, w, h, d, 0.2 + r() * 0.7); }
  for (const side of [1, -1]) { for (const [fy, n] of [[0.12, 90], [0.3, 120], [0.5, 110], [0.68, 120], [0.86, 130]]) for (let i = 0; i < n; i++) { const u = -Lh / 2 + 3 + r() * (Lh - 10), b = half(u); if (b < 1.6 || r() < 0.3) continue; const y = mid + 0.5 + fy * (top - 3.6 - mid); if (out(u, y, side * b)) continue; D.l(u, y, side * (b + 0.14), 0.22 + r() * 0.12, r() < 0.82 ? 0xffd9a0 : 0x9fe0ff); }
    for (let u = -Lh / 2 + 4; u < Lh / 2 - 6; u += 7) { const b = half(u); if (b > 2 && !out(u, bot + 2.5, side * b)) D.b(u, bot + 2.6, side * (b * 0.72 + 0.2), 4.6, 1.1, 1.2, 0.35); } }
  for (let u = -Lh / 2 + 6; u < Lh * 0.32; u += 9.5) D.b(u, bot - 1.2, 0, 6, 2.6, 1.4, 0.3);                    // keel fins
}
function aerial(x, y, z, h, par, r = 0.07) { cyl(r, r * 1.6, h, 0x2c3036, x, y + h / 2, z, 5, true, par); }


// ---------- the asteroids, drifting across between the ships; far ones stand still ----------
function rock(r, x, y, z, seed) { const o = add(A.rockGeo(r, seed, r > 3.4 ? 3 : r > 1.8 ? 2 : 1), A.ROCK, x, y, z); o.rotation.set(seed, seed * 2, 0); return o; }
for (let k = 0; k < 60; k++) rock(1 + rnd() * 5, (rnd() - 0.5) * 900, -60 + rnd() * 260, -260 - rnd() * 900, k);
for (const [r, x, y, z] of [[70, -1500, 420, -2600], [44, 1300, 90, -1900], [30, -700, -40, -1400], [120, 2600, 700, -3600]]) rock(r, x, y, z, r);            // a few big ones far off
// far ships of both fleets: real hulls with a tower, guns and engines
function farShip(x, y, z, s, ry, col, glow) { const g = new THREE.Group(), was = S; S = g; shipHull(84, 15, 6, -7, col, g); pbox(46, 2, 9, -6, 7, 0, g); pbox(26, 2.4, 6.5, -10, 9.2, 0, g, 0xb4bac2); for (const [w, h, yy] of [[8, 3, 12], [6.4, 3, 15], [5, 2.6, 17.8]]) { pbox(w, h, w * 0.8, -9, yy, 0, g, 0xa9aeb6); box(w * 0.94, 0.4, w * 0.84, GLOW(0xffd9a0), -9, yy + 0.5, 0, false, g); }
  aerial(-9, 19, 0, 6, g, 0.12); twinGun(2.6, 12, 8, 0, Math.PI / 2, g, col); twinGun(2.2, -24, 10.4, 0, -Math.PI / 2, g, col); pbox(10, 12, 14, -37, 0, 0, g, 0x9aa0a8); for (const zz of [-3.6, 3.6]) { sph(2.6, GLOW(glow), -42.6, 0, zz, 0.5, 1, 1, false, g); sph(6, ADD(glow, 0.3), -43.5, 0, zz, 1.6, 1, 1, false, g); }
  g.scale.setScalar(s); g.position.set(x, y, z); g.rotation.y = ry; g.traverse(m => { m.castShadow = false; }); was.add(g); S = was; }
const FAR = [[330, 46, -520, 1.5, 2.6, FBLUE, 0x7fc8ff], [-520, 120, -980, 2.2, 0.4, FRED, 0xff7040], [640, 210, -1500, 2.6, 0.2, FRED, 0xff7040], [-260, -30, -640, 1.1, 2.9, FBLUE, 0x7fc8ff]]; FAR.forEach(f => farShip(...f));
A.traffic(st.scene); A.battle(st.scene, [[FAR[0], FAR[1]], [FAR[3], FAR[2]]].map(pr => pr.map(f => [f[0], f[1] + 8 * f[3], f[2]])));
// the rest of your ship, for the outside views (it throws no shadow on the gallery)
{ const OUT = new THREE.Group(), EZ = -4.2; st.scene.add(OUT); S = OUT;
  { const ME = new THREE.Group(); ME.position.set(0, -9.2, 14); S.add(ME); shipHull(96, 34, 9, -9, FBLUE, ME); pbox(60, 4, 22, 0, 11, 18, S); pbox(12, 9, 10, -8, 17.5, 20, S); box(12.2, 1.3, 10.2, GLOW(0xbfeeff), -8, 19.4, 20, false); pbox(64, 3.4, 8.6, 0, 8.6, EZ + 5, S); twinGun(4, 20, 13, 18, 0, S, BLUE); twinGun(4, -26, 13, 18, 0, S, BLUE); }
  OUT.traverse(m => { m.castShadow = false; }); st.merge(OUT); S = root; }
st.merge(root);
const ROCKS = F.rocks.map(([d, y, r], i) => { const g = new THREE.Group(); st.scene.add(g); S = g; rock(r, 0, y, -d, i * 1.7 + 0.4); for (let k = 0; k < 5; k++) rock(0.5 + rnd() * 1.2, (rnd() - 0.5) * r * 4.5, y + (rnd() - 0.5) * r * 2.4, -d + (rnd() - 0.5) * 10, k + i); S = root; return g; });

// ---------- their ship (red): built along its own length, bow at +u, then turned ----------
const TH = -Math.atan2(52, 66), SHIP = new THREE.Group(); SHIP.position.set(0, 0, -130); SHIP.rotation.y = TH; st.scene.add(SHIP);
const toShip = p => { const dx = p.x, dz = -p.d + 130, c = Math.cos(TH), s = Math.sin(TH); return [dx * c - dz * s, dx * s + dz * c]; };
let TUR = null, DISH = null, MYG = [];
function drawTheirs() { sd = 4242; st.clear(SHIP); TUR = null; DISH = null;
{ const TOP = F.ship.deck, BOT = -8, half = shipHull(84, F.ship.beam, TOP, BOT, FRED, SHIP), FACE = -TH, near = u => half(u), D = detailer(SHIP);
  const mark = (x, y, z) => { const o = add(new THREE.PlaneGeometry(2.4, 2.4), GLOW(0xff4030), x, y, z, false, SHIP); o.rotation.set(0, FACE, Math.PI / 4); add(new THREE.PlaneGeometry(1.2, 1.2), B(0xfff0e0), x, y, z + 0.05, false, SHIP).rotation.set(0, FACE, Math.PI / 4); sph(2.2, ADD(0xff3020, 0.16), x, y, z + 0.2, 1, 1, 0.3, false, SHIP); };
  const hp = by('hangar'), [hu] = toShip(hp);
  dressHull(D, half, 84, TOP, BOT, [[hu - hp.w * 0.5, hu + hp.w * 0.5, hp.gy - 1, hp.gy + hp.h + 1, 1], [-42, -30, -9, 12], [22, 44, -9, 12]], 3);
  // the armoured upper works: stepped decks rising toward the tower, a trench down the middle, side galleries
  D.b(-7, TOP + 0.55, 0, 58, 1.1, 12.5, 0.42); D.b(-10, TOP + 1.5, 0, 40, 0.9, 9.5, 0.55); D.b(8, TOP + 0.3, 0, 30, 0.5, 14.2, 0.3); D.b(-8, TOP + 2.0, 0, 30, 0.25, 2.2, 0.08); for (const s2 of [1, -1]) { for (let u2 = -34; u2 <= 20; u2 += 1.5) { D.l(u2, TOP + 0.75, s2 * 6.3, 0.16, 0xffd9a0); if (u2 > -29 && u2 < 9) D.l(u2, TOP + 1.65, s2 * 4.8, 0.14, 0x9fe0ff); } }
  for (const [bu, bw, bh, bd] of [[8.5, 6, 2.2, 6], [5, 3.4, 3.4, 4.4], [-10.5, 5, 2.6, 5.5], [-25, 6, 2.4, 6.5], [-28, 3, 4, 3.4]]) { D.b(bu, TOP + 2 + bh / 2, 0, bw, bh, bd, 0.5); D.b(bu, TOP + 2 + bh + 0.12, 0, bw + 0.8, 0.24, bd + 0.8, 0.25); for (let k = -1; k <= 1; k++) D.l(bu + k * bw * 0.28, TOP + 2 + bh * 0.6, bd / 2 + 0.06, 0.2, 0xffd9a0); aerial(bu + 0.6, TOP + 2 + bh, 0.5, 2.4, SHIP); }
  for (const s of [1, -1]) { D.b(-6, TOP - 1.2, s * (half(-6) + 0.9), 50, 1.5, 1.8, 0.4); D.b(-6, TOP - 2.2, s * (half(-6) + 1.5), 44, 0.4, 1.4, 0.2); for (let u = -28; u <= 16; u += 5.5) { D.b(u, TOP - 0.2, s * (half(u) + 1.1), 1.8, 1.2, 1.6, 0.6); D.b(u, TOP + 0.5, s * (half(u) + 1.6), 0.25, 0.25, 2.6, 0.15); D.l(u + 1.4, TOP - 1.2, s * (half(u) + 1.85), 0.3, 0xff5540); }
    for (let u = -30; u <= 18; u += 3.2) D.b(u, (TOP + BOT) / 2 + 2.4, s * (half(u) + 0.35), 0.5, 5.2, 0.6, 0.3); }
  for (let u = -34; u <= 20; u += 2.6) if (Math.abs(u + 2.6) > 7 && Math.abs(u + 18.2) > 5 && Math.abs(u - 16.5) > 7) aerial(u, TOP + 1, (hash(u, 3) - 0.5) * 9, 1.5 + hash(u, 4) * 4, SHIP);
  // 1 the prow: a long armoured blade in layered plates, sensor spines, torpedo ports
  { const p = by('prow'), [u] = toShip(p); if (up('prow')) { for (const s of [1, -1]) for (let k = 0; k < 4; k++) { const uu = 25.5 + k * 4.3, pl = box(6.2, 8.2 - k * 1.25, 0.7, pm(0.6, 0.7, k % 2 ? 0xa9aeb6 : 0xff4a38), uu, 0.2 - k * 0.1, s * (half(uu) + 0.75), true, SHIP); pl.rotation.y = s * 0.2; }
      for (let k = 0; k < 5; k++) D.b(25 + k * 3.6, TOP - 1.4 - k * 0.75, 0, 3.8, 0.7, Math.max(1.2, 7.5 - k * 1.5), 0.5 + (k % 2) * 0.2); D.b(33, TOP - 1.2, 0, 17, 0.35, 0.8, 0.12);
      const c = add(new THREE.ConeGeometry(3.0, 30, 4), pm(1.6, 0.8, 0x9aa0a8), 55.5, -0.4, 0, true, SHIP); c.rotation.z = -Math.PI / 2; c.scale.set(1, 1, 0.34); const c2 = add(new THREE.ConeGeometry(1.5, 22, 4), pm(1.2, 0.5, 0xff4a38), 52, 1.5, 0, true, SHIP); c2.rotation.z = -Math.PI / 2; c2.scale.set(1, 1, 1.3); for (let k = 0; k < 7; k++) sph(0.2, GLOW(0xff5540), 44 + k * 3.4, -0.3, 1.1 - k * 0.13, 1, 1, 1, false, SHIP); for (const [dy, dz, l] of [[1.5, 0.7, 9], [0.2, -0.9, 7], [-1.6, 0.3, 6]]) beam([66, dy * 0.3 - 0.4, dz * 0.3], [66 + l, dy * 0.5 - 0.4, dz], 0.07, 0x2c3036, SHIP, 4);
      for (const yy of [-3.2, -1, 1.2]) { D.l(27.5, yy, half(27.5) + 0.95, 0.7, 0xff8050); } mark(u, p.y + 1.5, half(u) + 1.5); } else scorch(32, 0, half(32), 14, 9, SHIP, 18); }
  // 2 the forward turret: a barbette, an angular gun house, three long barrels
  { const p = by('turret'), [u, v] = toShip(p); if (up('turret')) { cyl(5.6, 6.2, 2.6, pm(1.4, 0.4), u, TOP + 2.1, v, 24, true, SHIP); cyl(4.6, 5.6, 1.2, pm(1.2, 0.3, 0xc8ccd2), u, TOP + 3.9, v, 24, true, SHIP);
      const G = new THREE.Group(); G.position.set(u, TOP + 4.5, v); G.rotation.y = FACE; SHIP.add(G); TUR = G; G.userData.ry = FACE; const hs = pbox(9.6, 4.2, 8.4, 0, 2.1, -0.4, G, 0xb9bec6); const fr = add(new THREE.CylinderGeometry(0.01, 4.9, 3.4, 4, 1), pm(0.6, 0.4, 0xa9aeb6), 0, 2.1, 4.9, true, G); fr.rotation.set(Math.PI / 2, 0, Math.PI / 4); fr.scale.set(1.38, 1, 0.6);
      for (const dx of [-2.7, 0, 2.7]) { const bl = cyl(0.42, 0.52, 12, P(0x2c3036, 80), dx, 2.7, 10.2, 12, true, G); bl.rotation.x = Math.PI / 2 - 0.1; const mz = cyl(0.62, 0.62, 1.4, P(0x23262b, 80), dx, 3.3, 15.9, 12, true, G); mz.rotation.x = Math.PI / 2 - 0.1; const sl = cyl(0.7, 0.7, 2.2, pm(0.3, 0.3), dx, 2.3, 5.4, 10, true, G); sl.rotation.x = Math.PI / 2 - 0.1; }
      for (const s of [-1, 1]) { pbox(1.4, 1.2, 3.2, s * 5.5, 3.3, -1, G, 0x9aa0a8); } pbox(3, 0.9, 2.6, 0, 4.6, -1.6, G, 0x9aa0a8); const bx = box(9.7, 0.3, 8.5, GLOW(0xff4030), 0, 0.45, -0.4, false, G); aerial(u - 2, TOP + 9, v - 2, 3.4, SHIP); mark(u - 5, TOP + 2.2, v + 5.9); } else scorch(u, TOP + 1.5, v, 10, 6, SHIP); }
  // 3 the hangar bay: a lit mouth in her near flank, ribbed, with a landing lip
  { const p = hp, u = hu, z = near(u); if (up('hangar')) { pbox(p.w * 0.98, p.h * 0.94, 1.6, u, p.gy + p.h * 0.5, z + 0.5, SHIP, 0x8c939c); add(new THREE.PlaneGeometry(p.w * 0.84, p.h * 0.6), GLOW(0xffb24a), u, p.gy + p.h * 0.5, z + 1.35, false, SHIP); add(new THREE.PlaneGeometry(p.w * 0.84, p.h * 0.17), GLOW(0x8a5620), u, p.gy + p.h * 0.28, z + 1.37, false, SHIP); add(new THREE.PlaneGeometry(p.w * 0.84, p.h * 0.06), GLOW(0xfff0c8), u, p.gy + p.h * 0.77, z + 1.37, false, SHIP);
      for (let k = -3; k <= 3; k++) box(0.34, p.h * 0.62, 0.5, 0x2c3036, u + k * p.w * 0.12 + p.w * 0.06, p.gy + p.h * 0.5, z + 1.5, false, SHIP); for (let k = -2; k <= 2; k++) { const f = add(new THREE.ConeGeometry(0.75, 2.6, 3), 0x1d2026, u + k * 3.1, p.gy + p.h * 0.36, z + 1.5, false, SHIP); f.rotation.x = Math.PI / 2; f.scale.z = 0.4; }
      pbox(p.w * 0.9, 0.5, 3.4, u, p.gy + p.h * 0.17, z + 2.6, SHIP, 0x8c939c); for (let k = -4; k <= 4; k++) sph(0.16, GLOW(k % 2 ? 0x7fe0ff : 0xfff0c8), u + k * p.w * 0.1, p.gy + p.h * 0.2 + 0.3, z + 4.1, 1, 1, 1, false, SHIP); sph(p.w * 0.42, ADD(0xffa040, 0.13), u, p.gy + p.h * 0.5, z + 2.4, 1, 0.5, 0.6, false, SHIP); mark(u - p.w * 0.4, p.gy + p.h * 0.9, z + 1.5); }
    else { add(new THREE.PlaneGeometry(p.w * 0.84, p.h * 0.62), B(0x08080a), u, p.gy + p.h * 0.48, z + 0.3, false, SHIP); scorch(u, p.gy + p.h * 0.5, z, p.w * 0.8, p.h, SHIP); } }
  // 4 the bridge tower: stacked decks, each narrower, lit galleries, wings, a crown of masts
  { const p = by('bridge'), [u, v] = toShip(p), g = TOP; if (up('bridge')) { const G = new THREE.Group(); G.position.set(u, g, v); G.rotation.y = FACE; SHIP.add(G);
      const tiers = [[11.4, 3.4, 9.4], [9.6, 3.0, 8.0], [8.2, 3.0, 6.8], [6.8, 3.0, 5.8], [5.6, 2.6, 5.0], [7.8, 2.2, 6.4]]; let y = 0; tiers.forEach(([w, h, d], i) => { pbox(w, h, d, 0, y + h / 2, 0, G, i % 2 ? 0xb4bac2 : 0x9aa0a8); pbox(w + 1.2, 0.3, d + 1.2, 0, y + h + 0.15, 0, G, 0x6c727a); if (i > 0) box(w * 0.92, 0.42, d + 0.06, GLOW(i === 5 ? 0xcff2ff : 0xffd9a0), 0, y + h * 0.56, 0, false, G); for (const s of [-1, 1]) if (i < 4) pbox(0.5, h * 0.9, d * 0.5, s * (w / 2 + 0.3), y + h / 2, 0, G, 0x7c828a); y += h + 0.3; });
      for (const s of [-1, 1]) { pbox(4.2, 0.6, 2.4, s * 5.6, y - 1.5, 0, G, 0x8c939c); pbox(0.5, 1.6, 2.6, s * 7.6, y - 1.0, 0, G, 0x8c939c); sph(0.3, GLOW(s < 0 ? 0xff4030 : 0x50ff80), s * 7.7, y - 0.1, 0, 1, 1, 1, false, G); }
      for (const [dx, dz, h] of [[0, 0, 7.5], [-2.2, 0.6, 5], [2.4, -0.4, 5.6], [-0.9, -1.6, 3.8], [1.1, 1.5, 3.2]]) aerial(dx, y, dz, h, G, 0.09); pbox(4.6, 0.25, 0.5, 0, y + 4.2, 0, G, 0x50565e); pbox(3.2, 0.25, 0.5, 0, y + 5.6, 0, G, 0x50565e); const rd = pbox(3.6, 1.6, 0.3, 0, y + 2.4, 1.2, G, 0xc8ccd2); rd.rotation.x = -0.25; sph(0.45, GLOW(0xff4030), 0, y + 7.7, 0, 1, 1, 1, false, G);
      mark(u, g + 4.2, v + 5.4); } else scorch(u, g + 3, v, 10, 10, SHIP, 20); }
  // 5 the sensor mast: a braced lattice, crosstrees with aerials, a big dish and radar bars
  { const p = by('mast'), [u, v] = toShip(p), g = TOP; if (up('mast')) { pbox(8, 2.6, 8, u, g + 1.3, v, SHIP); pbox(6, 1.4, 6, u, g + 3.3, v, SHIP, 0xb4bac2); for (const [a, b] of [[-2.7, -2.7], [2.7, -2.7], [-2.7, 2.7], [2.7, 2.7]]) { beam([u + a, g + 4, v + b], [u + a * 0.22, g + 21, v + b * 0.22], 0.28, 0x3a4048, SHIP, 5); beam([u + a, g + 4, v + b], [u - a * 0.6, g + 12, v + b * 0.6], 0.1, 0x3a4048, SHIP, 4); beam([u - a * 0.6, g + 12, v + b * 0.6], [u + a * 0.3, g + 19, v + b * 0.3], 0.1, 0x3a4048, SHIP, 4); }
      for (const [yy, w] of [[8, 9], [12.5, 11.5], [16.5, 8], [20, 6]]) { const yd = pbox(w, 0.35, 0.6, u, g + yy, v, SHIP, 0x6c727a); yd.rotation.y = FACE; for (const s of [-1, 1]) { const ex = u + Math.cos(FACE) * s * w * 0.46, ez = v - Math.sin(FACE) * s * w * 0.46; aerial(ex, g + yy, ez, 1.6 + (yy % 3), SHIP); sph(0.22, GLOW(0xff4030), ex, g + yy - 0.4, ez, 1, 1, 1, false, SHIP); } }
      const dish = add(new THREE.ConeGeometry(5.4, 2.0, 28, 1, true), new THREE.MeshLambertMaterial({ color: 0xc4c9d0, side: THREE.DoubleSide }), u, g + 14.5, v, true, SHIP); dish.rotation.order = 'YXZ'; dish.rotation.set(-Math.PI / 2 + 0.22, FACE, 0); dish.translateY(-2.8); dish.userData.keep = true; dish.userData.ry = FACE; DISH = dish; const fd = cyl(0.12, 0.12, 3.4, 0x2c3036, u, g + 14.5, v, 6, true, SHIP); fd.rotation.order = 'YXZ'; fd.rotation.set(-Math.PI / 2 + 0.22, FACE, 0); fd.translateY(-3.8);
      const rb = pbox(7, 1.5, 0.3, u, g + 22.3, v, SHIP, 0xc8ccd2); rb.rotation.y = FACE + 0.3; aerial(u, g + 21, v, 6, SHIP, 0.1); sph(0.45, GLOW(0xff4030), u, g + 27.2, v, 1, 1, 1, false, SHIP); mark(u, g + 5.2, v + 4.2); }
    else scorch(u, g + 2, v, 8, 8, SHIP); }
  // 6 the engines: a finned block and four bells, burning
  { const p = by('engines'), [u] = toShip(p); if (up('engines')) { pbox(12, 13.6, F.ship.beam * 0.98, -36.5, 0.5, 0, SHIP, 0x9aa0a8); for (let k = 0; k < 6; k++) { D.b(-41.5 + k * 2.0, 0.5, 0, 0.5, 15.4, F.ship.beam * 1.06, 0.3 + (k % 2) * 0.2); } for (const s of [1, -1]) { const fin = pbox(11, 0.5, 5.5, -37, 7.8, s * 6.5, SHIP, 0x7c828a); fin.rotation.x = s * 0.5; }
      for (const [yy, zz] of [[4.2, 4.6], [4.2, -4.6], [-3.4, 4.6], [-3.4, -4.6]]) { const nz = cyl(3.4, 2.3, 6.5, pm(0.8, 0.4, 0x60666e), -45, yy, zz, 20, true, SHIP); nz.rotation.z = Math.PI / 2; for (const k of [-46.5, -44, -42.6]) { const rg = add(new THREE.TorusGeometry(2.9 + (k + 46.5) * -0.12, 0.2, 6, 20), 0x2c3036, k, yy, zz, true, SHIP); rg.rotation.y = Math.PI / 2; } const d = add(new THREE.CircleGeometry(3.1, 24), GLOW(0xff9a50), -48.3, yy, zz, false, SHIP); d.rotation.y = -Math.PI / 2; const d2 = add(new THREE.CircleGeometry(1.9, 20), GLOW(0xfff2d8), -48.35, yy, zz, false, SHIP); const cone = add(new THREE.ConeGeometry(2.6, 16, 16, 1, true), ADD(0xff8a40, 0.35), -56.3, yy, zz, false, SHIP); cone.rotation.z = -Math.PI / 2; d2.rotation.y = -Math.PI / 2; sph(3.6, ADD(0xff6a20, 0.3), -49.5, yy, zz, 1.6, 1, 1, false, SHIP); }
      mark(u, p.y + 4.5, near(u) + 1.0); } else scorch(-37, 0, near(-37), 12, 12, SHIP, 20); }
  // 7 the main gun: out through her flank once the six are gone
  if (!PIECES.slice(0, 6).some(p => up(p.id)) && GUNUP) { const p = by('cannon'), [u, v] = toShip(p), y = p.gy + p.h * 0.52, G = new THREE.Group(); G.position.set(u, y, v); G.rotation.y = FACE; SHIP.add(G);
    pbox(p.w * 0.95, p.h * 0.95, 3, 0, 0, 3, G, 0xff4a38); for (const s of [-1, 1]) pbox(1.2, p.h * 0.8, 6, s * p.w * 0.42, 0, 6, G, 0x8c939c); const bl = cyl(3.0, 3.6, 13, pm(1.4, 0.8, 0x70767e), 0, 0, 9.5, 24, true, G); bl.rotation.x = Math.PI / 2; for (const zz of [4.4, 7, 9.6, 12.2, 14.8]) add(new THREE.TorusGeometry(3.75 - zz * 0.03, 0.36, 8, 28), GLOW(0xff5030), 0, 0, zz, false, G); add(new THREE.CircleGeometry(2.6, 24), GLOW(0xffe0c0), 0, 0, 16.05, false, G); sph(6.5, ADD(0xff5a30, 0.32), 0, 0, 16.5, 1, 1, 1, false, G); }
  D.done(); }

  if (TUR) { st.merge(TUR); TUR.userData.keep = true; }
  st.merge(SHIP); }

// ---------- your ship (blue): the gun gallery you hit from ----------
const MINEG = new THREE.Group(); st.scene.add(MINEG);
function drawMine() { sd = 991; st.clear(MINEG); S = MINEG; MYG = [];
{ const fl = tex(512, 512, (c, w, h) => { c.fillStyle = '#6e757d'; c.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const v = 96 + Math.floor(hash(r, k) * 34); c.fillStyle = `rgb(${v},${v + 5},${v + 11})`; c.fillRect(k * 128 + 3, r * 128 + 3, 122, 122); c.fillStyle = 'rgba(20,22,26,0.7)'; for (const [a, b] of [[10, 10], [112, 10], [10, 112], [112, 112]]) { c.beginPath(); c.arc(k * 128 + a + 3, r * 128 + b + 3, 3, 0, 7); c.fill(); } } }, [9, 5]);
  const EZ = -4.2, g = new THREE.PlaneGeometry(34, 18); g.rotateX(-Math.PI / 2); add(g, new THREE.MeshPhongMaterial({ map: fl, shininess: 30, specular: 0x334455 }), 0, 0.0, EZ + 9, false).receiveShadow = true;
  box(3.2, 0.06, 1.6, 0x4c8a4f, 0, 0.05, 0, false); 
  const hz = tex(256, 32, (c, w, h) => { c.fillStyle = '#e0b020'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a1a1c'; for (let x = -32; x < w; x += 32) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + 16, h); c.lineTo(x + 32, 0); c.lineTo(x + 16, 0); c.fill(); } }, [12, 1]);
  const hzp = new THREE.PlaneGeometry(34, 0.7); hzp.rotateX(-Math.PI / 2); add(hzp, new THREE.MeshBasicMaterial({ map: hz, toneMapped: false }), 0, 0.02, EZ + 0.4, false); box(34, 0.1, 0.12, GLOW(CY), 0, 0.05, EZ + 0.02, false);
  // the gallery's frame: a pillar either side and a lit beam overhead; the force field between them
  for (const s of [-1, 1]) { if (gone(s < 0 ? 0 : 2)) { pbox(1.8, 1.4, 1.6, s * 9.4, 0.7, EZ + 0.4, S); for (let i = 0; i < 7; i++) { const q = 0.3 + rnd() * 0.6, o = box(q, q * 0.6, q, 0x1c1d20, s * (8.6 + rnd() * 1.8), 1.4 + rnd() * 0.5, EZ + rnd() * 0.8, true); o.rotation.set(rnd() * 3, rnd() * 3, 0); sph(0.07 + rnd() * 0.08, GLOW(i % 2 ? 0xff8a30 : 0xffd060), s * (8.6 + rnd() * 1.6), 1.5 + rnd() * 0.8, EZ + 0.9, 1, 1, 1, false); } continue; } pbox(1.8, 9, 1.6, s * 9.4, 4.5, EZ + 0.4, S); box(0.16, 8.4, 0.1, GLOW(CY), s * 8.48, 4.3, EZ - 0.42, false); pbox(2.4, 0.9, 2.2, s * 9.4, 0.45, EZ + 0.4, S, 0x9098a2); }
  { const Lg = gone(1), Rg = gone(3), one = Lg !== Rg, m = Lg ? 1 : -1;         // the beam overhead: whole, one half left hanging, or gone
    if (!Lg && !Rg) { pbox(20.4, 1.0, 1.4, 0, 6.45, EZ + 0.4, S); box(16.8, 0.1, 0.1, GLOW(CY), 0, 5.92, EZ - 0.34, false); for (let x = -7.2; x <= 7.2; x += 2.4) box(0.5, 0.16, 0.5, GLOW(0xeaf6ff), x, 5.9, EZ + 0.4, false); add(new THREE.PlaneGeometry(17, 5.9), ADD(0x5ab8ff, 0.05), 0, 2.95, EZ - 0.4, false); }
    else if (one) { const bm = pbox(11, 1.0, 1.4, m * 4.9, 6.45, EZ + 0.4, S); bm.rotation.z = -0.03 * m; box(10.4, 0.1, 0.1, GLOW(CY), m * 4.9, 5.92, EZ - 0.34, false); for (let x = 0.6; x <= 7.2; x += 2.4) box(0.5, 0.16, 0.5, GLOW(0xeaf6ff), m * x, 5.9, EZ + 0.4, false); add(new THREE.PlaneGeometry(8.6, 5.9), ADD(0x5ab8ff, 0.05), m * 4.2, 2.95, EZ - 0.4, false); }
    for (const s of [-1, 1]) if (gone(s < 0 ? 1 : 3)) { const fall = pbox(4.6, 0.9, 1.3, s * 7.0, 1.5, EZ + 0.5, S); fall.rotation.z = -0.5 * s; } }
  for (const [k, x, z, ry] of [[4, -4.9, -1.5, -0.05], [5, 5.1, -1.7, 0.07]]) { if (!gone(k)) { const tg = twinGun(1.0, x, 0.02, z, ry, S, FBLUE); st.merge(tg); tg.userData.keep = true; tg.userData.ry = ry; MYG.push(tg); continue; }
    pbox(1.5, 0.5, 1.8, x, 0.25, z, S, 0x50555c); for (let i = 0; i < 8; i++) { const q = 0.25 + rnd() * 0.5, o = box(q, q * 0.6, q * 1.6, 0x1c1d20, x + (rnd() - 0.5) * 2, 0.4 + rnd() * 0.5, z + (rnd() - 0.5) * 2, true); o.rotation.set(rnd() * 3, rnd() * 3, 0); sph(0.06 + rnd() * 0.07, GLOW(i % 2 ? 0xff8a30 : 0xffd060), x + (rnd() - 0.5) * 1.6, 0.6 + rnd() * 0.6, z + (rnd() - 0.5) * 1.4, 1, 1, 1, false); } }
  for (const [x, z] of [[-7.2, -1.2], [7.4, -0.9]]) { pbox(1.3, 1.5, 0.9, x, 0.75, z, S); for (let k = 0; k < 3; k++) box(0.26, 1.1, 0.12, GLOW(0x6fc8ff), x - 0.4 + k * 0.4, 0.8, z + 0.47, false); } for (const [x, w] of [[-2.9, 1.1], [3.0, 0.9]]) { pbox(w, 0.55, 0.7, x, 0.28, -3.0, S, 0xb4bac2); const sc2 = box(w * 0.8, 0.03, 0.42, GLOW(0x6fd8ff), x, 0.57, -2.98, false); sc2.rotation.x = 0.0; box(w, 0.06, 0.06, GLOW(0x2c63b0), x, 0.5, -2.64, false); }
  // the rest of your ship, for the outside views
  }
  S = root; st.merge(MINEG); }

// ---------- light: the sun from the left, the planet's blue from below ----------
st.light({ hemi: [0x7a8aa8, 0x3a68b8, 0.8], key: { color: 0xfff0dc, int: 1.45, pos: [-300, 150, 110], target: [0, 0, -100], box: [-220, 220, 160, -160], far: 900 }, fills: [[0xffb070, 0.5, VSUN.clone().multiplyScalar(400).toArray()]] });

let theirMask = -1, theirGun = true, mineMask = -1, shT = 0, gunN = 0;
const WRECK = A.debris(st.scene), crewM = A.crew(st.scene, 6), vents = [];
crewM.place([{ x: -7.2, y: 0.02, z: -0.2, piece: 0, walk: 0.12, ry: Math.PI, s: 1 }, { x: 7.4, y: 0.02, z: 0.1, piece: 2, walk: 0.12, ry: Math.PI, s: 1 }, { x: -6.3, y: 0.02, z: -2.3, piece: 4, walk: 0.3, ry: 2.6, s: 1 }, { x: 6.6, y: 0.02, z: -2.5, piece: 5, walk: 0.3, ry: -2.6, s: 1 }]);
// running lights down her spine and the engines' pulse, in the ship's own frame
const LIVE = new THREE.Group(); LIVE.position.copy(SHIP.position); LIVE.rotation.y = TH; st.scene.add(LIVE);
const BLINK = [-30, -18, -6, 6, 18].map((u, i) => { const m = new THREE.Mesh(SG, GLOW(i % 2 ? 0xff4030 : 0xfff0d0)); m.position.set(u, F.ship.deck + 3.2, 0); m.scale.setScalar(0.42); LIVE.add(m); return m; });
const PULSE = [[4.2, 4.6], [4.2, -4.6], [-3.4, 4.6], [-3.4, -4.6]].map(([y, z]) => { const m = new THREE.Mesh(SG, new THREE.MeshBasicMaterial({ color: 0xffa050, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.position.set(-52, y, z); LIVE.add(m); return m; });
function layout(setup) { PIECES = setup.pieces; theirMask = -1; mineMask = -1; }
function show(duel) { const tm = duel.sides[1].mask, tg = duel.sides[1].gun, mm = duel.sides[0].mask;
  if (tm !== theirMask || tg !== theirGun) { theirMask = tm; theirGun = tg; DOWN = new Set(PIECES.filter((p, i) => i < 6 && !(tm >> i & 1)).map(p => p.id)); GUNUP = tg; drawTheirs(); }
  if (mm !== mineMask) { mineMask = MASK = mm; drawMine(); }
  crewM.show(i => !!(mm >> i & 1)); for (const m of PULSE) m.visible = !!(tm >> 5 & 1);
  st.shadows(); }
const MINE = [[-9.4, 4.5, -3.8], [-5, 6.4, -3.8], [9.4, 4.5, -3.8], [5, 6.4, -3.8], [-4.9, 1, -1.5], [5.1, 1, -1.7]];
return {
  ...st, groundAt: () => -60, surfaceAt: () => 'void', layout, show, wide: F.wide,
  knock(i) { const p = PIECES[i]; if (!p) return; st.burst(p.x, p.y, -p.d + p.dp / 2, i === 6 ? 0xffd45a : 0xffb080, 2.6, 26); st.dust(p.x, p.y, -p.d, 0x2a2c30, 8, p.w * 0.25, 1); WRECK.spawn([p.x, p.y, -p.d + p.dp / 2], i === 6 ? 26 : 14, p.w * 0.7); vents.push({ p: [p.x, p.y, -p.d + p.dp / 2 + 1], t: 0, n: 16 }); if (vents.length > 3) vents.shift(); },
  mineHit(i) { const m = MINE[i]; st.burst(m[0], m[1], m[2], 0xffb070, 0.5, 9); WRECK.spawn(m, 5, 1.2); crewM.knock(i); },
  fire() { gunN ^= 1; const g = MYG[gunN % Math.max(1, MYG.length)]; if (g) st.burst(g.position.x, 1.3, g.position.z - 3.2, 0x9fe4ff, 0.45, 7); },
  theyFire(from) { st.burst(from[0], from[1], from[2], 0xff8050, 1.3, 8); },
  rockHit(hit) { st.burst(hit.p[0], hit.p[1], hit.p[2], 0xd8c8b0, 1.6, 12); },
  pieceTop(i) { const p = PIECES[i]; return [p.x, p.gy + p.h, -p.d]; },
  theirGun(mask) { const t = by(mask === 0 ? 'cannon' : up('turret') ? 'turret' : 'hangar'); return [t.x, t.y + 1, -t.d + t.dp / 2 + 3]; },
  minePos: i => MINE[i],
  // the ending: their gun and what is left round it goes up, or your own deck does
  ending(won) { if (won) st.volley(PIECES.map(p => [p.x, p.gy + p.h * 0.4, -p.d]), { n: 18, smoke: null, r: 7, size: 2.6 }); else st.volley(MINE, { n: 16, smoke: null, r: 2, size: 0.6, speed: 8, hex: 0xff9a50 }); },
  animate(clock, dt, t) { st.tick(dt); A.tick(clock, dt);
    if (TUR) TUR.rotation.y = TUR.userData.ry + Math.sin(clock * 0.22) * 0.3; if (DISH) DISH.rotation.y = DISH.userData.ry + Math.sin(clock * 0.35) * 0.6; MYG.forEach((g, i) => { g.rotation.y = g.userData.ry + Math.sin(clock * 0.3 + i * 2) * 0.07; });
    BLINK.forEach((m, i) => { m.visible = ((clock * 0.9 + i * 0.2) % 1) < 0.28; }); PULSE.forEach((m, i) => { const k = 1 + 0.16 * Math.sin(clock * 7 + i * 1.7) + 0.1 * Math.sin(clock * 23 + i); m.scale.set(7.5 * k, 2.4, 2.4); });
    for (const v of vents) { v.t -= dt; if (v.t <= 0 && v.n > 0) { v.t = 0.55; v.n--; st.dust(v.p[0], v.p[1], v.p[2] + 1, 0xcfd6de, 2, 0.7, 1.2); } } const R = rocksAt(F, t); for (let i = 0; i < ROCKS.length; i++) { ROCKS[i].position.x = R[i].x; ROCKS[i].rotation.x = t * 0.02 * (i ? -1 : 1); } shT -= dt; if (shT <= 0) { shT = 0.4; st.shadows(); } },
};
}
