// Cannon Duel, the pirate bay: ship against ship at sunset, her galleon riding the swell (global THREE). Ported from
// the approved grey-box, tools/minigames/cannon-duel/pirate.html (keep it looking at least as good as
// tools/minigames/cannon-duel/out/p-tee.png): the sky, the sea, the islands, both ships are the grey-box's own code.
// The grey-box drew a ship for a given set of fallen pieces; the game draws her again each time one falls (seven
// times a duel at most), and your own deck the same way.

import { createDuelStage, tex, hash, RED, BLUE, GOLD, WOOD, DWOOD, IRON } from './duel-stage.js';
import { PIRATE as F } from '../duel/scenes.js';
import { heave as heaveAt, sway as swayAt } from '../cannon-duel-logic.js';
import { createPirateArt } from './duel-pirate-art.js';

export function createDuelPirate(container) {
  const st = createDuelStage(container, { fog: [0xf2b98c, 350, 5200] }), root = new THREE.Group(); st.scene.add(root);
  let S = root, sd = 7, PIECES = F.PIECES.map(p => ({ ...p })), DOWN = new Set(), GUNUP = true, MASK = 63;
  const { L, P, B, GLOW, ADD, SMOKE, add, box, sph, cyl, beam, flag, banner, cannon, pile, barrel, memo, SG } = st.helpers(() => S);
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, tube = (pts, r, m) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, r, 6), m, 0, 0, 0, false);
  const SEA = F.SEA, by = id => PIECES.find(p => p.id === id), up = id => !DOWN.has(id), gone = k => !(MASK >> k & 1);
const SUN = new THREE.Vector3(-Math.sin(0.40) * Math.cos(0.085), Math.sin(0.085), -Math.cos(0.40) * Math.cos(0.085));
const DARK = 0x6e4d33, PLANK = 0xb08a5c, CREAM = 0xf3dfb4;
const A = createPirateArt({ st, SEA, SUN });

// ---------- sky, sun, clouds, sea ----------
{ const t = tex(16, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#27356e'); g.addColorStop(0.42, '#6a5a9a'); g.addColorStop(0.68, '#e8866a'); g.addColorStop(0.86, '#ffb766'); g.addColorStop(0.95, '#ffe0a0'); g.addColorStop(1, '#ffd58a'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; add(new THREE.SphereGeometry(9000, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.5), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, toneMapped: false }), 0, SEA - 5, 0, false);
  const gl = tex(256, 256, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,250,225,1)'); g.addColorStop(0.07, 'rgba(255,236,170,1)'); g.addColorStop(0.2, 'rgba(255,190,110,0.5)'); g.addColorStop(0.5, 'rgba(255,150,90,0.16)'); g.addColorStop(1, 'rgba(255,140,80,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: gl, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false })); sp.scale.set(5200, 5200, 1); sp.position.copy(SUN).multiplyScalar(8200); S.add(sp);
  A.sky(S);
  for (let k = 0; k < 9; k++) { const a = -1.5 + k * 0.34 + rnd() * 0.1, r = 5200 + rnd() * 2200, cx = Math.sin(a) * r, cz = -Math.cos(a) * r, cy = 500 + rnd() * 1500, s = 190 + rnd() * 260, warm = Math.max(0, 1 - Math.abs(a + 0.4) / 1.3);
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.55 + 0.45 * warm, 0.36 + 0.3 * warm, 0.42 + 0.02 * warm), fog: false, toneMapped: false, transparent: true, opacity: 0.9 });
    for (let j = 0; j < 5; j++) { const o = sph(s * (0.5 + rnd() * 0.6), m, cx + (j - 2) * s * 1.1, cy + rnd() * s * 0.1, cz + rnd() * 80, 2.4, 0.16, 0.8, false); } }
  const bump = tex(256, 256, (c, w, h) => { c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const v = 90 + Math.floor(hash(i, 3) * 80); c.fillStyle = `rgb(${v},${v},${v})`; c.beginPath(); c.ellipse(hash(i, 1) * w, hash(i, 2) * h, 10 + hash(i, 4) * 16, 2.5, 0, 0, 7); c.fill(); } }, [700, 700]);
  const g = new THREE.PlaneGeometry(18000, 18000); g.rotateX(-Math.PI / 2); A.ticks.push(t => { bump.offset.set(t * 0.004, t * 0.011); }); const sea = add(g, new THREE.MeshPhongMaterial({ color: 0x23506a, specular: 0xffa860, shininess: 34, bumpMap: bump, bumpScale: 1.1 }), 0, SEA, 0, false); sea.receiveShadow = true;
  // the sun's road on the water
  const road = tex(64, 256, (c, w, h) => { const g2 = c.createLinearGradient(0, 0, w, 0); g2.addColorStop(0, 'rgba(255,190,110,0)'); g2.addColorStop(0.5, 'rgba(255,214,140,1)'); g2.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = g2; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-in'; const g3 = c.createLinearGradient(0, 0, 0, h); g3.addColorStop(0, 'rgba(0,0,0,1)'); g3.addColorStop(1, 'rgba(0,0,0,0.12)'); c.fillStyle = g3; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(hash(i, 5) * w, hash(i, 6) * h, 14 + hash(i, 7) * 20, 1.2); } });
  road.wrapS = road.wrapT = THREE.ClampToEdgeWrapping; const rg = new THREE.PlaneGeometry(1, 1); rg.rotateX(-Math.PI / 2); const rd = add(rg, new THREE.MeshBasicMaterial({ map: road, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, opacity: 0.5 }), SUN.x * 2700, SEA + 0.08, SUN.z * 2700, false); rd.scale.set(420, 1, 5400); rd.rotation.y = Math.atan2(SUN.x, SUN.z) + Math.PI; }


// ---------- islands, a headland fort, far ships, gulls ----------
{ const H = { box, cyl, sph, add, GLOW, ADD, flag, L };
  const fort = A.island({ x: -380, z: -700, rx: 215, rz: 135, h: 78, seed: 1.7, rock: 0.5, na: 64 }), light = A.island({ x: 480, z: -1000, rx: 250, rz: 170, h: 120, seed: 4.1, rock: 0.6 });
  const cay1 = A.island({ x: 250, z: -520, rx: 78, rz: 52, h: 30, seed: 2.3, rock: 0.8 }), cay2 = A.island({ x: -170, z: -380, rx: 44, rz: 30, h: 13, seed: 3.9, smooth: true });
  A.island({ x: -300, z: -1400, rx: 310, rz: 200, h: 150, seed: 5.5, rock: 0.7 }); A.island({ x: 120, z: -1500, rx: 190, rz: 120, h: 70, seed: 6.2 }); A.island({ x: 900, z: -1700, rx: 390, rz: 260, h: 240, seed: 7.4, rock: 0.8 }); A.island({ x: -1100, z: -1900, rx: 490, rz: 300, h: 220, seed: 8.8, rock: 0.8 });
  A.island({ x: 2300, z: -3300, rx: 760, rz: 420, h: 420, seed: 9.3, rock: 1 }); A.island({ x: -2700, z: -3100, rx: 880, rz: 460, h: 460, seed: 10.6, rock: 1 }); A.island({ x: 300, z: -4100, rx: 1000, rz: 420, h: 330, seed: 11.2, rock: 1 }); A.island({ x: -1500, z: -700, rx: 330, rz: 260, h: 160, seed: 12.9, rock: 0.6 }); A.island({ x: 1500, z: -600, rx: 300, rz: 300, h: 190, seed: 13.3, rock: 0.6 });
  A.isles(S); A.palmsOn(cay1, 22, 501); A.palmsOn(cay2, 12, 511); A.palmsOn(fort, 46, 521); A.palmsOn(light, 40, 531); A.palms(S);
  A.port(S, fort, H); A.lighthouse(light, 2.2, H); }
function farShip(x, z, s, ry) { const g = new THREE.Group(); box(30, 5, 8, 0x2c2420, 0, 2, 0, true, g); for (const u of [-9, 1, 10]) { cyl(0.4, 0.5, 30, 0x2c2420, u, 19, 0, 6, true, g); for (const [yy, w] of [[13, 12], [24, 9]]) add(new THREE.PlaneGeometry(w, 9), new THREE.MeshBasicMaterial({ color: 0xffd9a0, side: THREE.DoubleSide, toneMapped: false }), u, yy, 0.5, false, g); } g.scale.setScalar(s); g.position.set(x, SEA, z); g.rotation.y = ry; S.add(g); }
farShip(430, -760, 1.5, 0.5); farShip(-760, -1500, 1.8, -0.4);
for (let k = 0; k < 9; k++) { const x = -120 + rnd() * 300, y = 14 + rnd() * 30, z = -60 - rnd() * 120, w = 1.6; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0.5, 0, 0, 0, 0.2, 0, 0, -0.2, w, 0.5, 0, 0, 0, 0.2, 0, 0, -0.2], 3)); add(g, new THREE.MeshBasicMaterial({ color: 0x2a2a30, side: THREE.DoubleSide }), x, y, z, false).rotation.y = rnd() * 3; }


// ---------- a hull: sections along its length, a deck that can step up ----------
function hull(Lh, beam, deckFn, band, par) {
  const n = 40, prof = 6, pos = [], col = [], uv = [], idx = [], C = c => [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255], cols = [C(0x2a211c), C(0x2a211c), C(DARK), C(band), C(DARK), C(DARK)];
  const half = u => { const t = u / (Lh / 2); return beam / 2 * (t < 0 ? Math.pow(Math.max(0, 1 - Math.pow(-t, 2.3)), 0.62) : 1 - 0.3 * Math.pow(t, 3)); };
  for (let i = 0; i <= n; i++) { const u = -Lh / 2 + Lh * i / n, b = Math.max(0.05, half(u)), top = deckFn(u) + 0.25, ys = [SEA - 3, SEA - 1, SEA + 2.2, SEA + 4.6, Math.max(SEA + 5.2, top - 1.2), top], ws = [0.02, 0.62, 0.95, 1.0, 0.97, 0.93];
    for (const s of [1, -1]) for (let k = 0; k < prof; k++) { pos.push(u, ys[k], s * b * ws[k]); col.push(...cols[k]); uv.push(u / 15, ys[k] / 6); } }
  for (let i = 0; i < n; i++) for (let s = 0; s < 2; s++) for (let k = 0; k < prof - 1; k++) { const a = (i * 2 + s) * prof + k, b2 = ((i + 1) * 2 + s) * prof + k; if (s === 0) idx.push(a, b2, a + 1, a + 1, b2, b2 + 1); else idx.push(a, a + 1, b2, a + 1, b2 + 1, b2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); add(g, A.hullMat, 0, 0, 0, true, par);
  // the deck, and the transom
  const dp = [], di = []; for (let i = 0; i <= n; i++) { const u = -Lh / 2 + Lh * i / n, b = Math.max(0.05, half(u)) * 0.93, y = deckFn(u); dp.push(u, y, b, u, y, -b); if (i) { const a = (i - 1) * 2; di.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3)); dg.setIndex(di); dg.computeVertexNormals(); add(dg, A.deckMat, 0, 0, 0, true, par);
  const bs = half(Lh / 2), ty = deckFn(Lh / 2); box(0.5, ty - SEA + 1, bs * 1.86, DARK, Lh / 2, (ty + SEA) / 2 + 0.3, 0, true, par); return half; }
const sailT = A.sailTex;
function sail(w, h, t, x, y, z, ry, par, belly = 0.09) { const g = new THREE.PlaneGeometry(w, h, 10, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / (w / 2), b = p.getY(i) / (h / 2); p.setZ(i, w * belly * (1 - a * a) * (1 - b * b * 0.6)); } g.computeVertexNormals();
  const o = add(g, A.sailMat(t), x, y, z, true, par); o.rotation.y = ry; return o; }
function wreck(x, y, z, w, d, par, n = 16) { for (let i = 0; i < n; i++) { const s = 0.5 + rnd() * 1.1, o = box(s * 0.5, s * 3.2, s * 0.35, i % 3 ? DARK : PLANK, x + (rnd() - 0.5) * w, y + rnd() * 1.6, z + (rnd() - 0.5) * d, true, par); o.rotation.set(rnd() * 1.4 - 0.7, rnd() * 3, rnd() * 1.4 - 0.7); }
  for (let i = 0; i < 7; i++) sph(1.6 + rnd() * 2.2, new THREE.MeshLambertMaterial({ color: 0x6a645e, transparent: true, opacity: 0.26 }), x + (rnd() - 0.5) * w * 0.6 + i * 0.8, y + 3 + i * 2.2, z + (rnd() - 0.5) * 3, 1, 0.9, 1, false, par); }

const redT = sailT('#b5332a');
st.merge(root);

// ---------- their galleon (red): built along its own length, then turned and set on the swell ----------
const TH = Math.atan2(48, 62), SHIP = new THREE.Group(); SHIP.position.set(0, 0, -130); SHIP.rotation.y = TH; st.scene.add(SHIP); SHIP.rotation.order = "YXZ";
const toShip = p => { const dx = p.x, dz = -p.d + 130, c = Math.cos(TH), s = Math.sin(TH); return [dx * c - dz * s, dx * s + dz * c]; };
const FLOAT = new THREE.Group(); st.scene.add(FLOAT);
function drawTheirs() { sd = 4242; st.clear(SHIP);
{ const DK = F.ship.deck, deckFn = u => (u < -21 && up('bow')) ? 3 : (u > 30 && up('stern')) ? 8.5 : (u > 21 && up('stern')) ? 3.5 : DK;
  const half = hull(78, F.ship.beam, deckFn, 0x8f2f22, SHIP), FACE = -TH;       // FACE: turn a thing in the ship to face the tee
  const near = u => half(u) * 0.99;
  // gun ports down her near side, lanterns along the rail
  for (let u = -30; u <= 30; u += 5.2) { const z = near(u), inW = u > -13 && u < 7, hit = inW && !up('waist'); if (hit) continue; const o = add(new THREE.PlaneGeometry(1.7, 1.5), B(0x120d0a), u, SEA + 5.6, z + 0.08, false, SHIP); const m = cyl(0.28, 0.34, 1.6, P(0x3a3d44, 70), u, SEA + 5.6, z + 0.6, 10, true, SHIP); m.rotation.x = Math.PI / 2; box(1.9, 0.14, 1.0, 0x8f2f22, u, SEA + 6.5, z + 0.5, false, SHIP); }
  for (let u = -36; u <= 38; u += 6) sph(0.3, GLOW(0xffd98a), u, deckFn(u) + 1.3, near(u) * 0.93, 1, 1, 1, false, SHIP);
  box(72, 0.35, 0.35, GOLD, 0, SEA + 7.4, near(0) + 0.05, false, SHIP);
  for (const [y, t] of [[3.5, 0.5], [6.5, 0.36]]) box(58, t, 0.3, 0x2c1e15, 1, SEA + y, near(0) + 0.04, false, SHIP);                          // the wales
  for (let u = -30; u <= 30; u += 5.2) { if (u > -13 && u < 7 && !up('waist')) continue; const lid = box(1.9, 0.14, 1.5, 0x8f2f22, u, SEA + 6.75, near(u) + 0.62, true, SHIP); lid.rotation.x = -0.45; }   // port lids, hauled open
  if (up('bow')) { sph(1.0, P(GOLD, 90), -41.8, 3.7, 0, 1, 1, 1, true, SHIP); for (const s of [1, -1]) { const wg = box(2.6, 0.2, 1.1, GOLD, -39.6, 3.2, s * 1.5, false, SHIP); wg.rotation.set(0, s * 0.5, 0.5); } }
  if (up('stern')) { for (let u = 23.5; u <= 36.6; u += 3) sph(0.3, P(GOLD, 90), u, 2.5, near(u) + 0.14, 1, 1.5, 1, false, SHIP); for (let u = 31.5; u <= 37; u += 3) sph(0.3, P(GOLD, 90), u, 7.2, near(u) + 0.14, 1, 1.5, 1, false, SHIP); box(8.6, 0.3, 0.3, GOLD, 34.6, 5.0, near(34) + 0.1, false, SHIP); sph(0.9, P(GOLD, 90), 39.2, 9.6, near(39) * 0.9, 1, 1.3, 0.6, false, SHIP); }
  // 1 the bow: forecastle, bowsprit, figurehead, a chaser
  if (up('bow')) { beam([-36, 4, 0], [-58, 12, 0], 0.5, DWOOD, SHIP); sph(1.6, P(GOLD, 90), -40.5, 2.2, 0, 1, 1.3, 1, true, SHIP); for (let u = -36; u <= -22; u += 2.4) for (const s of [1, -1]) box(0.3, 1.3, 0.3, DARK, u, 3.65, s * near(u) * 0.93, true, SHIP); cannon(1.6, -28, 3, 2.5, Math.PI - TH, 0.1, SHIP);
    const b = by('bow'), [bu, bv] = toShip(b); banner(2.6, 4.4, RED, bu, 0.6, near(bu) + 0.5, SHIP).rotation.y = 0; }
  else wreck(-29, DK, 0, 12, 8, SHIP);
  // 6 the stern castle: quarterdeck, poop, lit windows, the great lantern, the ensign
  if (up('stern')) { for (let u = 22; u <= 37; u += 3) { add(new THREE.PlaneGeometry(1.5, 1.9), GLOW(0xffcf70), u, 1.4, near(u) + 0.09, false, SHIP); if (u > 30) add(new THREE.PlaneGeometry(1.5, 1.7), GLOW(0xffcf70), u, 6.2, near(u) + 0.09, false, SHIP); }
    box(18, 0.4, 0.4, GOLD, 30, 3.4, near(30) + 0.1, false, SHIP); box(9, 0.4, 0.4, GOLD, 34.5, 8.4, near(34) + 0.1, false, SHIP); for (let u = 22; u <= 38; u += 2.2) for (const s of [1, -1]) box(0.3, 1.2, 0.3, DARK, u, (u > 30 ? 8.5 : 3.5) + 0.6, s * near(u) * 0.93, true, SHIP);
    cyl(0.25, 0.25, 4, DWOOD, 39, 10.5, 0, 6, true, SHIP); sph(1.3, GLOW(0xffe0a0), 39, 13.2, 0, 1, 1.2, 1, false, SHIP); sph(3.2, ADD(0xffb060, 0.25), 39, 13.2, 0, 1, 1, 1, false, SHIP); flag(37, 8.5, -2, 9, RED, SHIP, 5.5).rotation.y = FACE;
    const b = by('stern'), [bu] = toShip(b); banner(2.6, 4.4, RED, bu, 5.6, near(bu) + 0.5, SHIP); }
  else wreck(30, DK, 0, 14, 9, SHIP, 22);
  // 3 the gun deck: the midships side with its ports
  if (up('waist')) { const [bu] = toShip(by('waist')); banner(2.8, 4.6, RED, bu - 1, SEA + 9.2, near(bu) + 0.5, SHIP); }
  else { for (let i = 0; i < 9; i++) add(new THREE.CircleGeometry(1.5 + rnd() * 1.6, 7), B(0x0d0907), -12 + i * 2.3 + rnd(), SEA + 4 + rnd() * 3.4, near(-3) + 0.12, false, SHIP); wreck(-3, SEA + 3, near(-3) + 1, 16, 2, SHIP, 14); }
  // 2, 4, 5 the masts, their sails braced round to face you
  const masts = [['fore', 0], ['main', 1], ['mizzen', 2]], tops = [];
  for (const [id] of masts) { const p = by(id), [u, v] = toShip(p), foot = deckFn(u);
    if (!up(id)) { cyl(0.75, 0.85, 4.2, DWOOD, u, foot + 2.1, v, 10, true, SHIP); beam([u - 1, foot + 1.2, v - 5], [u + 3, foot + 1.6, v + 9], 0.4, DWOOD, SHIP); const s2 = sail(p.w * 0.8, p.h * 0.3, redT, u + 1.5, foot + 1.5, v + 3, FACE, SHIP, 0.02); s2.rotation.x = -1.25; wreck(u, foot, v, 6, 6, SHIP, 8); continue; }
    const top = p.gy + p.h + 5; cyl(0.5, 0.85, top - foot, DWOOD, u, (top + foot) / 2, v, 10, true, SHIP); tops.push([u, top, v]);
    const lowH = p.h * 0.5, upH = p.h * 0.36, lowY = p.gy + 1.5 + lowH / 2, upY = p.gy + lowH + 3.2 + upH / 2;
    for (const [w, h, y] of [[p.w * 0.98, lowH, lowY], [p.w * 0.78, upH, upY]]) { const s2 = sail(w, h, redT, u, y, v, FACE, SHIP); s2.translateZ(1.0); const yd = cyl(0.26, 0.26, w * 1.08, DWOOD, u, y + h / 2 + 0.2, v, 8, true, SHIP); yd.rotation.set(0, FACE, Math.PI / 2); yd.translateY(0); yd.position.x += Math.sin(FACE) * 0.8; yd.position.z += Math.cos(FACE) * 0.8; }
    cyl(1.5, 1.2, 0.9, DWOOD, u, p.gy + lowH + 2.4, v, 10, true, SHIP); const fl = flag(u, top - 0.5, v, 2.6, id === 'main' ? 0x15151a : RED, SHIP, 4.6); fl.rotation.y = FACE;
    for (const s of [1, -1]) for (const k of [-2.4, 0, 2.4]) beam([u, p.gy + lowH + 2.4, v], [u + k, foot + 1, s * near(u) * 0.95], 0.06, 0x2a2018, SHIP, 4);
    { const tp = [u, p.gy + lowH + 2.4, v], lerp = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t); for (let j = 1; j < 9; j++) beam(lerp([u - 2.4, foot + 1, near(u) * 0.95], tp, j / 10), lerp([u + 2.4, foot + 1, near(u) * 0.95], tp, j / 10), 0.035, 0x2a2018, SHIP, 3); } }   // ratlines up the near shrouds
  for (let i = 1; i < tops.length; i++) beam(tops[i - 1], tops[i], 0.07, 0x2a2018, SHIP, 4);
  if (tops.length && up('bow')) beam(tops[0], [-56, 11.6, 0], 0.07, 0x2a2018, SHIP, 4);
  // 7 the great gun, in the open once the six are down
  if (!PIECES.slice(0, 6).some(p => up(p.id)) && GUNUP) { const p = by('cannon'), [u, v] = toShip(p); box(p.w * 0.9, 1.4, p.dp * 0.8, 0x8f2f22, u, p.gy - 0.2, v, true, SHIP).rotation.y = FACE; cannon(p.h / 1.5, u, p.gy + 0.5, v, Math.PI + FACE, 0.1, SHIP, 0xb9893a); pile(u - 5, p.gy + 0.5, v + 3, 0.8, SHIP); for (const s of [-1, 1]) flag(u + s * 6.5, p.gy, v - 2, p.h * 0.95, RED, SHIP, 4).rotation.y = FACE; } }

  st.merge(SHIP); A.cloth(SHIP);
  st.clear(FLOAT); for (const p of PIECES.slice(0, 6)) { if (up(p.id)) continue; const x = p.x + 3, z = -p.d + 15 + rnd() * 6, mast = p.h > 20;
    if (mast) { const sp = cyl(0.32, 0.42, 15, DWOOD, x, SEA + 0.15, z, 8, false, FLOAT); sp.rotation.set(0, rnd() * 3, Math.PI / 2); const g = new THREE.PlaneGeometry(9, 6); g.rotateX(-Math.PI / 2); add(g, A.sailMat(redT), x + 2, SEA + 0.1, z + 3, false, FLOAT).rotation.y = rnd() * 3; }
    for (let i = 0; i < (mast ? 4 : 9); i++) { const o = box(0.5 + rnd() * 0.5, 0.18, 2 + rnd() * 2.6, i % 3 ? DARK : PLANK, x + (rnd() - 0.5) * 16, SEA + 0.08, z + (rnd() - 0.5) * 9, false, FLOAT); o.rotation.y = rnd() * 3; }
    if (!mast) barrel(x + 4, SEA - 0.3, z + 2, 1.4, FLOAT); }
  st.merge(FLOAT); }

// ---------- your ship (blue): the gun deck you hit from ----------
const MINEG = new THREE.Group(); st.scene.add(MINEG);
const LANT = [], PENNG = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.26, 0, 0, 0.26, 0, 0, 0, -0.62, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0.5, 0], 2)); g.computeVertexNormals(); return g; })();
const PENN = [0xf3e6c0, BLUE].map(c => { const m = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, toneMapped: false }); m.userData.bunting = true; return m; });
function drawMine() { sd = 991; st.clear(MINEG); S = MINEG;
{ const ME = new THREE.Group(); ME.position.set(0, 0, 4.6); S.add(ME); const half = hull(74, 18, u => Math.abs(u) > 27 ? 3 : 0, 0x234f8e, ME), RZ = -3.75;
  const pl = tex(512, 512, (c, w, h) => { c.fillStyle = '#b8935f'; c.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) { c.fillStyle = ['#b08a58', '#bd9866', '#a88252', '#c2a070'][Math.floor(hash(r, 9) * 4)]; c.fillRect(0, r * 32 + 1, w, 30); c.fillStyle = 'rgba(60,40,20,0.5)'; for (let k = 0; k < 3; k++) c.fillRect(hash(r, k) * w, r * 32, 2, 32); } }, [5, 3]);
  const g = new THREE.PlaneGeometry(30, 15); g.rotateX(-Math.PI / 2); const dk = add(g, new THREE.MeshLambertMaterial({ map: pl }), 0, 0.03, 3.6, false); dk.receiveShadow = true;
  box(3.2, 0.06, 1.6, 0x4c8a4f, 0, 0.07, 0, false); 
  // the rail: posts and two rails, open in front of the mat; the left run is smashed when you have been hit
  for (const s of [-1, 1]) { if (gone(s < 0 ? 0 : 2)) { for (let i = 0; i < 12; i++) { const o = box(0.14, 0.9 + rnd(), 0.1, i % 2 ? DARK : PLANK, s * (4 + rnd() * 6), 0.3 + rnd() * 0.5, RZ + rnd() * 1.6, true); o.rotation.set(rnd() * 2, rnd() * 3, rnd() * 2); } continue; }
    for (let x = 3.7; x <= 13; x += 1.15) box(0.16, 0.95, 0.16, DARK, s * x, 0.5, RZ); box(9.6, 0.14, 0.26, DARK, s * 8.4, 1.0, RZ); box(9.6, 0.1, 0.14, DARK, s * 8.4, 0.5, RZ); }
  cannon(1.05, -4.7, 0.03, -1.5, -0.05, 0.14, S, 0x3a3d44); cannon(1.05, 4.9, 0.03, -1.7, 0.07, 0.14); pile(-6.4, 0.03, -2.7, 0.17); pile(6.6, 0.03, -2.8, 0.17); barrel(-7.3, 0.03, -1.0); barrel(-8.0, 0.03, -1.9, 0.9); barrel(7.6, 0.03, -0.8);
  const coil = add(new THREE.TorusGeometry(0.55, 0.13, 8, 20), 0xcbb58a, 3.1, 0.14, -2.6); coil.rotation.x = Math.PI / 2; add(new THREE.TorusGeometry(0.36, 0.12, 8, 18), 0xcbb58a, 3.1, 0.3, -2.6).rotation.x = Math.PI / 2; box(1.1, 0.8, 0.9, WOOD, -9.4, 0.42, -2.6);
  // your masts either side, and their shrouds coming down to the rail at the edges of the view
  for (const s of [-1, 1]) { const mx = s * 9.2; cyl(0.55, 0.75, 40, DWOOD, mx, 20, 4.6, 10); for (const yy of [13, 24, 33]) { const yd = cyl(0.22, 0.22, 16 - yy * 0.2, DWOOD, mx, yy, 4.6, 8); yd.rotation.z = Math.PI / 2; const fs = cyl(0.55, 0.55, 14 - yy * 0.2, 0xe8dcc0, mx, yy - 0.6, 4.6, 8); fs.rotation.z = Math.PI / 2; for (let k = -2; k <= 2; k++) { const b = cyl(0.58, 0.58, 0.5, BLUE, mx + k * 2.4, yy - 0.6, 4.6, 8); b.rotation.z = Math.PI / 2; } } flag(mx, 40, 4.6, 3, BLUE, S, 3.4);
    if (gone(s < 0 ? 1 : 3)) continue; const top = [mx, 24, 4.6], feet = [6.9, 7.7, 8.5, 9.3, 10.1].map(x => [s * x, 1.0, RZ]); feet.forEach(f => beam(f, top, 0.045, 0x2a2018, S, 4));
    for (let k = 1; k < 16; k++) { const t = k / 28, a = feet[0].map((v, i) => v + (top[i] - v) * t), b = feet[4].map((v, i) => v + (top[i] - v) * t); beam(a, b, 0.025, 0x2a2018, S, 3); } }
  for (const [k, mx, mh] of [[4, -28, 40], [5, 28, 34]]) { if (!gone(k)) { cyl(0.6, 0.75, mh, DWOOD, mx, mh / 2, 4.6, 10); continue; } cyl(0.7, 0.75, 5, DWOOD, mx, 2.5, 4.6, 10); beam([mx, 4.6, 4.6], [mx - Math.sign(mx) * 12, 1.2, 1.5], 0.5, DWOOD); }
  // lanterns on a line between the shrouds
  { const n = 16, pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new THREE.Vector3(-7.9 + 15.8 * t, 6.1 - 4 * 0.9 * t * (1 - t), RZ)); } tube(pts.slice(gone(1) ? 7 : 0, gone(3) ? 10 : 99), 0.03, B(0x2a2018));
    for (const q of LANT) st.scene.remove(q); LANT.length = 0;
    for (let i = 1; i < n; i++) { if ((gone(1) && i < 8) || (gone(3) && i > 9)) continue; const p = pts[i]; if (i % 3 === 0) { const lg = new THREE.Group(); lg.position.set(p.x, p.y, p.z); lg.userData.ph = i; st.scene.add(lg); LANT.push(lg);
        box(0.2, 0.05, 0.2, 0x3a3020, 0, -0.12, 0, false, lg); box(0.2, 0.05, 0.2, 0x3a3020, 0, -0.46, 0, false, lg); sph(0.13, GLOW(0xffdf90), 0, -0.29, 0, 0.9, 1.2, 0.9, false, lg); sph(0.3, ADD(0xffb050, 0.1), 0, -0.29, 0, 1, 1, 1, false, lg); st.merge(lg); }
      else add(PENNG, PENN[i % 2], p.x, p.y - 0.03, p.z, false); } } }

  S = root; st.merge(MINEG); A.cloth(MINEG); }

// ---------- light: a low sun beyond their ship, a warm sky filling the side you see ----------
st.light({ hemi: [0xffd9b0, 0x54607a, 0.95], key: { color: 0xffb060, int: 0.85, pos: SUN.clone().multiplyScalar(600).add(new THREE.Vector3(0, 0, -100)).toArray(), target: [0, 0, -100], box: [-220, 220, 160, -160], far: 1400 }, fills: [[0xffc9a8, 0.42, [60, 90, 160]]] });

let theirMask = -1, theirGun = true, mineMask = -1, shT = 0, gunN = 0;
const RIDE = new THREE.Group(); RIDE.position.copy(SHIP.position); RIDE.rotation.order = 'YXZ'; RIDE.rotation.y = TH; st.scene.add(RIDE);
const crewT = A.crew(RIDE, 16), crewM = A.crew(st.scene, 4);
function placeCrew() { const DK = F.ship.deck, hb = u => { const t = u / 39; return F.ship.beam / 2 * (t < 0 ? Math.pow(Math.max(0, 1 - Math.pow(-t, 2.3)), 0.62) : 1 - 0.3 * t * t * t); }, deck = u => u < -21 ? 3 : u > 30 ? 8.5 : u > 21 ? 3.5 : DK, list = [];
  for (const [u, f, piece] of [[-31, 0.3, 0], [-25, -0.2, 0], [-10.5, 0.62, 2], [-5, 0.66, 2], [0.5, 0.64, 2], [5.5, -0.2, 2], [25, 0.6, 5], [33, 0.5, 5], [35.5, -0.25, 5]]) list.push({ x: u, y: deck(u), z: hb(u) * f, piece, walk: 0.7, ry: -TH });
  [['fore', 1], ['main', 3], ['mizzen', 4]].forEach(([id, piece]) => { const p = by(id), [u, v] = toShip(p); list.push({ x: u, y: p.gy + p.h * 0.5 + 2.9, z: v + 0.4, piece, walk: 0, ry: -TH, s: 1.2 }); });
  crewT.place(list); crewM.place([{ x: -6.9, y: 0.03, z: -2.5, piece: 0, walk: 0.25, ry: 0.5, s: 1 }, { x: 7.2, y: 0.03, z: -2.6, piece: 2, walk: 0.25, ry: -0.5, s: 1 }]); }
function layout(setup) { PIECES = setup.pieces; theirMask = -1; mineMask = -1; placeCrew(); }
function show(duel) { const tm = duel.sides[1].mask, tg = duel.sides[1].gun, mm = duel.sides[0].mask;
  if (tm !== theirMask || tg !== theirGun) { theirMask = tm; theirGun = tg; DOWN = new Set(PIECES.filter((p, i) => i < 6 && !(tm >> i & 1)).map(p => p.id)); GUNUP = tg; drawTheirs(); }
  if (mm !== mineMask) { mineMask = MASK = mm; drawMine(); }
  crewT.show(i => !!(tm >> i & 1)); crewM.show(i => !!(mm >> i & 1));
  st.shadows(); }
function splash(p) { if (!p || p[1] > SEA + 1.5) return; st.dust(p[0], SEA + 0.6, p[2], 0xf2f6fa, 7, 1.5, 6); }
const MINE = [[-8.4, 1, -3.75], [-8, 9, 0], [8.4, 1, -3.75], [8, 9, 0], [-28, 12, 4.6], [28, 12, 4.6]], hv = { y: 0 };
return {
  ...st, groundAt: () => SEA, surfaceAt: () => 'water', layout, show, wide: F.wide,
  knock(i) { const p = PIECES[i]; if (!p) return; st.burst(p.x, p.y + hv.y, -p.d + p.dp / 2, i === 6 ? 0xffd45a : 0xffe2b0, 2.6, 24); st.dust(p.x, p.gy + hv.y + p.h * 0.3, -p.d, 0x6a645e, 12, p.w * 0.3, 4); crewT.knock(i); },
  mineHit(i) { const m = MINE[i]; st.burst(m[0], m[1], m[2], 0xffe0c0, 0.5, 9); st.dust(m[0], Math.max(0.5, m[1] - 2), m[2], 0x7a7670, 7, 1.4, 1.5); crewM.knock(i); },
  fire() { gunN ^= 1; st.dust(gunN ? -4.9 : 5.1, 1.15, gunN ? -3.5 : -3.7, 0xece6da, 5, 0.45, 1.2); },
  theyFire(from) { st.burst(from[0], from[1], from[2], 0xffd9a0, 1.2, 6); st.dust(from[0], from[1], from[2] + 1.5, 0xe6dfd2, 8, 1.9, 2.4); },
  splash,
  pieceTop(i) { const p = PIECES[i]; return [p.x, p.gy + p.h, -p.d]; },
  theirGun(mask) { const w = PIECES[2]; return [w.x + 6, SEA + 5.6 + hv.y, -w.d + 9]; },
  minePos: i => MINE[i],
  // the ending: their gun and what is left round it goes up, or your own deck does
  ending(won) { if (won) st.volley(PIECES.map(p => [p.x, p.gy + p.h * 0.4, -p.d]), { n: 18, smoke: 0x6a645e, r: 7, size: 2.6 }); else st.volley(MINE, { n: 16, smoke: 0x6a645e, r: 2, size: 0.6, speed: 8, hex: 0xff9a50 }); },
  animate(clock, dt, t) { st.tick(dt); A.tick(clock, dt); hv.y = heaveAt(F, t); SHIP.position.y = hv.y; SHIP.rotation.x = swayAt(F, t) / 22; RIDE.position.y = hv.y; RIDE.rotation.x = SHIP.rotation.x; FLOAT.position.y = Math.sin(clock * 0.9) * 0.12;
    for (const q of LANT) q.rotation.set(Math.sin(clock * 1.3 + q.userData.ph) * 0.16, 0, Math.sin(clock * 0.9 + q.userData.ph * 2) * 0.22); shT -= dt; if (shT <= 0) { shT = 0.3; st.shadows(); } },
};
}
