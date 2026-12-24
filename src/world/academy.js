// The Academy behind the tee line and its terrace over the putting course (global THREE; scenery only): a long low
// house of stone, dark timber and glass, lit from inside, under two thin roofs. Campus metres; the front faces -z.
import { rng } from './stage.js';

export const DECK = { x0: -71, x1: -31, z0: 21, z1: 45, y: 0.42 };
export function buildAcademy({ add, M, BASIC, canvasTex, glow }) {
  const B = (w, h, d, m, x, y, z, o) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, { recv: true, ...o });
  const planks = (w, h, base, n, seed) => { const c = canvasTex(w, h, g => { const R = rng(seed); g.fillStyle = base; g.fillRect(0, 0, w, h); const s = w / n; for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '255,220,170' : '0,0,0'},${0.04 + R() * 0.12})`; g.fillRect(i * s, 0, s, h); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(i * s, 0, 1.5, h); for (let k = 0; k < 14; k++) { g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(i * s + R() * s, 0, 1, h); } } }); c.t.wrapS = c.t.wrapT = THREE.RepeatWrapping; return c.t; };
  const wallT = planks(512, 64, '#6b4a30', 24, 3), deckT = planks(512, 512, '#6a5f52', 32, 5); wallT.repeat.set(1, 1);
  const stoneT = canvasTex(512, 256, g => { const R = rng(8); g.fillStyle = '#57534c'; g.fillRect(0, 0, 512, 256); for (let y = 0; y < 256; y += 16) for (let x = -(R() * 40); x < 512;) { const w = 24 + R() * 60, v = 92 + R() * 62; g.fillStyle = `rgb(${v + 6},${v},${v - 10})`; g.fillRect(x + 1, y + 1, w - 2, 14); x += w; } }); stoneT.t.wrapS = stoneT.t.wrapT = THREE.RepeatWrapping;
  const timber = M(0xffffff, { map: wallT, roughness: 0.75 }), stone = M(0xffffff, { map: stoneT.t, roughness: 0.9 }), dark = M(0x23262a, { metalness: 0.4, roughness: 0.5 }), roof = M(0x33373c, { metalness: 0.3, roughness: 0.55 }), slab = M(0x9a958c, { roughness: 0.9 });
  const soffit = BASIC(0x9c6236);
  // the rooms behind the glass, drawn: a warm ceiling with its lights, a back wall, people, bars of shelves and bags
  const rooms = (seed, bays) => canvasTex(bays * 96, 128, (g, w) => { const R = rng(seed), sky = g.createLinearGradient(0, 0, 0, 128); sky.addColorStop(0, '#f3c78a'); sky.addColorStop(0.3, '#d79a5c'); sky.addColorStop(0.75, '#8e5a34'); sky.addColorStop(1, '#4b2f1e'); g.fillStyle = sky; g.fillRect(0, 0, w, 128);
    for (let i = 0; i < bays; i++) { const x = i * 96, k = R(); g.fillStyle = `rgba(${k < 0.5 ? '40,24,16' : '255,214,150'},${0.10 + R() * 0.16})`; g.fillRect(x, 0, 96, 128);
      for (let j = 0; j < 3; j++) { const lx = x + 16 + j * 32, gr = g.createRadialGradient(lx, 12, 0, lx, 12, 30); gr.addColorStop(0, 'rgba(255,246,220,0.95)'); gr.addColorStop(0.2, 'rgba(255,226,170,0.45)'); gr.addColorStop(1, 'rgba(255,210,140,0)'); g.fillStyle = gr; g.fillRect(lx - 30, 0, 60, 60); }
      if (k < 0.35) for (let s = 0; s < 4; s++) { g.fillStyle = 'rgba(50,30,20,0.75)'; g.fillRect(x + 8, 44 + s * 18, 80, 3); for (let b = 0; b < 12; b++) if (R() < 0.7) { g.fillStyle = `hsl(${R() * 360},30%,${28 + R() * 34}%)`; g.fillRect(x + 10 + b * 6.4, 33 + s * 18 + R() * 4, 5, 11); } }
      else if (k < 0.6) { g.fillStyle = '#1b3f66'; g.fillRect(x + 18, 34, 60, 34); g.fillStyle = '#7fb4ff'; g.fillRect(x + 24, 40, 30, 4); g.fillStyle = 'rgba(40,24,16,0.8)'; g.fillRect(x + 14, 92, 68, 8); }
      else { g.fillStyle = 'rgba(46,28,18,0.8)'; g.fillRect(x + 10, 88, 52, 5); g.fillRect(x + 16, 93, 3, 30); g.fillRect(x + 54, 93, 3, 30); }
      if (R() < 0.45) { const px = x + 20 + R() * 56; g.fillStyle = 'rgba(28,20,20,0.85)'; g.beginPath(); g.arc(px, 62, 4.5, 0, 7); g.fill(); g.fillRect(px - 6, 67, 12, 28); g.fillRect(px - 5, 94, 4, 28); g.fillRect(px + 1, 94, 4, 28); } } }).t;
  const glassWall = (w, h, x, y, z, ry, seed) => { const n = Math.round(w / 2.6); add(new THREE.PlaneGeometry(w, h), BASIC(0xd8d8d8, { map: rooms(seed, n) }), x, y, z, { cast: false, ry });
    const c = Math.cos(ry), s = -Math.sin(ry); for (let i = 0; i <= n; i++) { const u = -w / 2 + i * w / n; B(0.09, h, 0.16, dark, x + u * c + Math.sin(ry) * 0.06, y, z + u * s + Math.cos(ry) * 0.06, { ry }); } B(w, 0.10, 0.14, dark, x + Math.sin(ry) * 0.06, y + h * 0.22, z + Math.cos(ry) * 0.06, { ry }); };
  // the long ground floor: a stone plinth, glass between stone piers
  B(62, 0.42, 25, slab, 0, 0.21, 35.2); B(57, 3.9, 19, dark, 0, 2.37, 36.4, { recv: false });
  glassWall(56, 3.6, 0, 2.25, 26.8, Math.PI, 11); glassWall(17, 3.6, -28.56, 2.25, 36, -Math.PI / 2, 12); glassWall(17, 3.6, 28.56, 2.25, 36, Math.PI / 2, 13);
  for (const [x, w] of [[-28.4, 1.5], [-9, 1.2], [9.5, 5], [28.4, 1.5]]) B(w, 4.0, 1.5, stone, x, 2.4, 26.9);
  // its roof: thin, a deep overhang with a lit timber underside
  B(64, 0.32, 27, roof, 0, 4.6, 35); add(new THREE.PlaneGeometry(63, 4.8).rotateX(Math.PI / 2), soffit, 0, 4.43, 24.1, { cast: false }); add(new THREE.PlaneGeometry(4, 24).rotateX(Math.PI / 2), soffit, -30, 4.43, 36, { cast: false });
  for (let x = -29; x <= 29; x += 7.25) { B(0.16, 4.1, 0.16, dark, x, 2.4, 22.3); glow(x + 3.6, 4.3, 24.2, 1.5, 0xffd29a, 0.6); }
  // the upper floor over its west half: timber boards, a band of glass, a balcony
  B(33, 3.7, 14, timber, -11.5, 6.6, 36.5); glassWall(26, 2.3, -11.5, 6.7, 29.44, Math.PI, 14); glassWall(9, 2.3, -28.06, 6.7, 36, -Math.PI / 2, 15);
  B(37, 0.28, 18, roof, -11.5, 8.65, 36); add(new THREE.PlaneGeometry(36.4, 2.2).rotateX(Math.PI / 2), soffit, -11.5, 8.5, 28.2, { cast: false });
  const glass = new THREE.MeshStandardMaterial({ color: 0xa9c8d8, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide });
  const rail = (w, x, z, ry, y0) => { add(new THREE.PlaneGeometry(w, 0.95), glass, x, y0 + 0.5, z, { cast: false, ry }); B(w, 0.05, 0.07, dark, x, y0 + 1.0, z, { ry, cast: false }); };
  rail(34, -11.5, 26.2, 0, 4.78);
  B(3.4, 10.6, 3.2, stone, 9.5, 5.5, 37);                                                      // the chimney both roofs lean on
  // the door: a timber portal on the path's axis
  B(4.4, 0.3, 3.4, timber, 0, 3.55, 25.4); B(0.3, 3.3, 3.4, timber, -2.1, 1.9, 25.4); B(0.3, 3.3, 3.4, timber, 2.1, 1.9, 25.4);
  /* the terrace: a timber deck over the hollow, a glass rail, lanterns, tables, planters */
  const { x0, x1, z0, z1, y } = DECK, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0; deckT.repeat.set(5, 3);
  B(W, y + 0.3, D, M(0xffffff, { map: deckT, roughness: 0.8 }), cx, (y - 0.3) / 2, cz);
  rail(D, x0 + 0.1, cz, Math.PI / 2, y); rail(W - 8, cx - 4, z0 + 0.1, 0, y); rail(W, cx, z1 - 0.1, 0, y);
  for (const k of [1, 2]) B(7, y * k / 3, 0.4, slab, x1 - 4, y * k / 6, z0 - 1.0 + 0.4 * k);
  const seat = M(0x2f3438, { roughness: 0.6 }), top = M(0xffffff, { map: wallT, roughness: 0.6 }), lens = BASIC(0xffd7a0), R = rng(21);
  for (const [tx, tz] of [[-65, 26], [-65, 33], [-65, 40], [-56, 25.5], [-56, 33], [-56, 40.5], [-47, 26.5], [-47, 39.5]]) {
    add(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 20), top, tx, y + 0.74, tz); add(new THREE.CylinderGeometry(0.05, 0.2, 0.72, 8), dark, tx, y + 0.36, tz);
    for (let k = 0; k < 4; k++) { const a = k * 1.5708 + R(), sx = tx + Math.cos(a) * 1.05, sz = tz + Math.sin(a) * 1.05; B(0.5, 0.07, 0.5, seat, sx, y + 0.45, sz, { ry: -a }); B(0.06, 0.5, 0.5, seat, sx + Math.cos(a) * 0.24, y + 0.72, sz + Math.sin(a) * 0.24, { ry: -a }); B(0.36, 0.42, 0.36, dark, sx, y + 0.21, sz, { ry: -a, cast: false }); }
    add(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 10), lens, tx, y + 0.84, tz, { cast: false }); glow(tx, y + 0.95, tz, 1.5, 0xffc070, 0.8);
  }
  for (const [lx, lz] of [[x0 + 0.5, z0 + 0.5], [x0 + 0.5, cz], [x0 + 0.5, z1 - 0.5], [-58, z0 + 0.5], [-45, z0 + 0.5]]) { B(0.22, 1.35, 0.22, dark, lx, y + 0.67, lz); B(0.18, 0.26, 0.18, lens, lx, y + 1.48, lz, { cast: false }); B(0.26, 0.04, 0.26, dark, lx, y + 1.63, lz); glow(lx, y + 1.5, lz, 3.6, 0xffb870, 0.75); }
  const planters = []; for (const [px, pz, w, d] of [[-51.5, 33, 1.1, 5], [-36, 30, 1.2, 6], [-60, 44, 8, 1]]) { B(w, 0.6, d, stone, px, y + 0.3, pz); planters.push([px, y + 0.6, pz, w, d]); }
  return { planters };
}
