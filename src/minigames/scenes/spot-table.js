// Spot Claim, the Game Table: a games night left half finished, at about x250 (global THREE). From grey-box book 2
// (tools/minigames/spot-claim/, approved 16 December 2026: "we can implement ... add visual layering (the background
// in the tournament grounds and game table will need a lot added)"). The Spot Claim board lies flat in the middle of a
// dining table; each player hits from a stack of game boxes on one side of it; other games lie half played all
// round; beyond the table's edge are the chairs and the room. The other games are look-alikes with no real brands.
//   const w = createSpotTable(container)
//   w.setSeat(k)  w.setPlayers(n, live)  w.setSide(m)  w.show(own, line)  w.claim(i, p, was)  w.aim(i)
//   w.finish(line, winner)  w.animate(clock, dt)  w.wide

import { createSpotStage, tex, rng, BY, CZ, BW, corner, face, hexOf } from './spot-stage.js';
import { PITCH, MID, spotAt, ORDER } from '../spot-logic.js';

const PCOL = [0x2f78c8, 0xe2a62b, 0xc8372d, 0x3f9458];
const TY = BY - 1.2;            // the table top

export function createSpotTable(container) {
  const sp = createSpotStage(container, { fog: [0x8f8676, 1500, 7500], background: 0x8f8676, far: 12000 });
  const { h, root } = sp, { L, P, B, add, box, sph, cyl } = h, rnd = rng(11), rr = (a, b) => a + (b - a) * rnd();
  const stat = sp.group();

  /* ---------- textures ---------- */
  const wood = tex(1024, 1024, (c, w, hh) => { c.fillStyle = '#8b5a36'; c.fillRect(0, 0, w, hh);
    for (let p = 0; p < 8; p++) { const x0 = p * w / 8; c.fillStyle = ['#8f5e39', '#82532f', '#946240', '#7b4d2b'][p % 4]; c.fillRect(x0, 0, w / 8 - 2, hh); c.fillStyle = 'rgba(40,22,10,0.55)'; c.fillRect(x0 + w / 8 - 2, 0, 2, hh);
      for (let k = 0; k < 46; k++) { const x = x0 + Math.random() * (w / 8 - 6), a = 0.05 + Math.random() * 0.1; c.strokeStyle = `rgba(${Math.random() < 0.5 ? '45,24,10' : '190,140,95'},${a})`; c.lineWidth = 1 + Math.random() * 2; c.beginPath(); c.moveTo(x, 0); for (let y = 0; y <= hh; y += 64) c.lineTo(x + Math.sin(y * 0.01 + k) * 5, y); c.stroke(); }
      for (let k = 0; k < 2; k++) { const x = x0 + 20 + Math.random() * (w / 8 - 40), y = Math.random() * hh; c.strokeStyle = 'rgba(50,26,10,0.35)'; for (let r = 3; r < 16; r += 4) { c.beginPath(); c.ellipse(x, y, r * 0.6, r * 1.6, 0, 0, 7); c.stroke(); } } } }, [3, 3]);
  const floorT = tex(512, 512, (c, w, hh) => { c.fillStyle = '#a58a6c'; c.fillRect(0, 0, w, hh); for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { c.fillStyle = ['#a88d6f', '#9c8163', '#b09576', '#96795c'][(i * 3 + j) % 4]; c.fillRect(i * 128 + 1, j * 64 + ((i % 2) * 32) - 32, 126, 62); } for (let k = 0; k < 700; k++) { c.fillStyle = `rgba(${k % 2 ? '60,40,22' : '215,190,150'},${0.05 + Math.random() * 0.09})`; c.fillRect(Math.random() * w, Math.random() * hh, 30 + Math.random() * 80, 1); } for (let k = 0; k < 10; k++) { c.fillStyle = 'rgba(55,34,18,0.3)'; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * hh, 5, 2.4, 0, 0, 7); c.fill(); } }, [10, 10]);
  const wallT = (draw) => tex(2048, 512, (c, w, hh) => { c.fillStyle = '#c3cbb6'; c.fillRect(0, 0, w, hh); for (let x = 0; x < w; x += 32) { c.fillStyle = 'rgba(110,128,100,0.16)'; c.fillRect(x, 0, 12, hh); }
    for (let j = 0; j < 12; j++) for (let i = 0; i < 64; i++) { const x = i * 32 + (j % 2) * 16 + 6, y = j * 32 + 14; c.fillStyle = 'rgba(240,236,214,0.5)'; c.beginPath(); c.moveTo(x, y - 7); c.quadraticCurveTo(x + 6, y, x, y + 7); c.quadraticCurveTo(x - 6, y, x, y - 7); c.fill(); c.fillStyle = 'rgba(150,90,70,0.35)'; c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill(); }
    c.fillStyle = '#efe8d8'; c.fillRect(0, 0, w, 14); c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(0, 14, w, 4); c.fillStyle = '#6b4a34'; c.fillRect(0, 44, w, 5);
    const wy = hh * 0.72; c.fillStyle = '#e4dccb'; c.fillRect(0, wy, w, hh - wy); c.fillStyle = '#f3eee2'; c.fillRect(0, wy, w, 9); c.fillStyle = 'rgba(0,0,0,0.16)'; c.fillRect(0, wy + 9, w, 3);
    for (let x = 10; x < w; x += 128) { c.strokeStyle = 'rgba(120,105,85,0.55)'; c.lineWidth = 3; c.strokeRect(x, wy + 24, 108, hh - wy - 56); c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 1.5; c.strokeRect(x + 4, wy + 28, 100, hh - wy - 64); }
    c.fillStyle = '#d8cfbc'; c.fillRect(0, hh - 24, w, 24); c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(0, hh - 26, w, 2); draw(c, w, hh); });
  const WINS = [];
  const frame = (c, x, y, w, hh, fill) => { c.fillStyle = '#5a3d27'; c.fillRect(x - 8, y - 8, w + 16, hh + 16); c.fillStyle = fill; c.fillRect(x, y, w, hh); };
  const windowAt = (c, x, y, w, hh, wall = 0) => { WINS.push([wall, x, y, w, hh]); c.fillStyle = '#f4efe4'; c.fillRect(x - 12, y - 12, w + 24, hh + 24); const g = c.createLinearGradient(0, y, 0, y + hh); g.addColorStop(0, '#8d97a1'); g.addColorStop(0.5, '#aab2b6'); g.addColorStop(0.62, '#8f9a92'); g.addColorStop(1, '#4f5f4c'); c.fillStyle = g; c.fillRect(x, y, w, hh);
    c.save(); c.beginPath(); c.rect(x, y, w, hh); c.clip(); c.fillStyle = 'rgba(96,108,112,0.8)'; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(x + w * (0.05 + k * 0.3), y + hh * 0.2, w * 0.22, 0, 7); c.fill(); }                        // cloud
    c.fillStyle = 'rgba(70,84,74,0.75)'; c.beginPath(); c.moveTo(x, y + hh * 0.66); for (let k = 0; k <= 8; k++) c.lineTo(x + w * k / 8, y + hh * (0.6 + 0.05 * Math.sin(k * 2.1))); c.lineTo(x + w, y + hh); c.lineTo(x, y + hh); c.fill();   // a far hedge
    c.fillStyle = '#34463a'; for (let k = 0; k < 3; k++) { const tx = x + w * (0.16 + k * 0.33), ty = y + hh * 0.5; c.fillRect(tx - 3, ty, 6, hh * 0.4); for (let q = 0; q < 6; q++) { c.beginPath(); c.arc(tx + Math.sin(q * 2.4) * w * 0.07, ty - hh * 0.04 * q + 12, w * 0.075, 0, 7); c.fill(); } }
    c.fillStyle = 'rgba(206,214,216,0.24)'; c.fillRect(x, y, w, hh); c.restore();
    c.fillStyle = '#f4efe4'; c.fillRect(x + w / 2 - 4, y, 8, hh); c.fillRect(x, y + hh * 0.45, w, 8); c.fillRect(x + w / 4 - 2, y, 4, hh); c.fillRect(x + w * 0.75 - 2, y, 4, hh); c.fillStyle = '#e2dac8'; c.fillRect(x - 22, y + hh + 12, w + 44, 12);
    c.fillStyle = '#5a3d27'; c.fillRect(x - 64, y - 34, w + 128, 9); for (const cx of [x - 52, x + w + 6]) { c.fillStyle = '#8f4136'; c.beginPath(); c.moveTo(cx, y - 26); c.lineTo(cx + 46, y - 26); c.lineTo(cx + 40, y + hh + 50); c.lineTo(cx + 4, y + hh + 50); c.fill(); c.fillStyle = 'rgba(0,0,0,0.16)'; for (let k = 0; k < 5; k++) c.fillRect(cx + 4 + k * 9, y - 26, 3, hh + 76); c.fillStyle = '#d8b25a'; c.fillRect(cx + 2, y + hh * 0.62, 42, 6); } };
  const WALLS = [
    wallT((c, w, hh) => { windowAt(c, 330, 70, 300, 270); windowAt(c, 1400, 70, 300, 270); frame(c, 900, 110, 220, 150, '#5f86a8'); c.fillStyle = '#e8d9a0'; c.beginPath(); c.arc(1010, 170, 30, 0, 7); c.fill(); c.fillStyle = '#3f6a4a'; c.fillRect(900, 215, 220, 45); frame(c, 120, 150, 110, 140, '#c9a26a'); frame(c, 1820, 130, 120, 160, '#8fae8a'); }),
    wallT((c, w, hh) => { c.fillStyle = '#5a3d27'; c.fillRect(260, 20, 1500, 348); for (let s = 0; s < 4; s++) { c.fillStyle = '#3f2a1a'; c.fillRect(276, 34 + s * 84, 1468, 70); let x = 282; while (x < 1730) { const bw = 12 + Math.random() * 22, bh = 44 + Math.random() * 22; c.fillStyle = ['#9c3b30', '#2f5f8a', '#d8b25a', '#3f7a52', '#6b4a7a', '#c9c1ad', '#b5652f', '#27405c'][Math.random() * 8 | 0]; if (Math.random() < 0.9) c.fillRect(x, 34 + s * 84 + 70 - bh, bw - 2, bh); x += bw; } } frame(c, 60, 120, 130, 170, '#b98a8a'); frame(c, 1840, 100, 140, 110, '#7f9fb5'); }),
    wallT((c, w, hh) => { c.fillStyle = '#6b4a34'; c.fillRect(880, 40, 250, 440); c.fillStyle = '#7d573e'; c.fillRect(900, 60, 90, 180); c.fillRect(1020, 60, 90, 180); c.fillRect(900, 270, 90, 190); c.fillRect(1020, 270, 90, 190); c.fillStyle = '#d8b25a'; c.beginPath(); c.arc(1100, 262, 8, 0, 7); c.fill();
      frame(c, 300, 90, 330, 200, '#8fa7b5'); c.fillStyle = '#e9e4d4'; c.beginPath(); c.moveTo(320, 280); c.lineTo(420, 150); c.lineTo(520, 250); c.lineTo(580, 190); c.lineTo(630, 290); c.lineTo(300, 290); c.fill(); windowAt(c, 1500, 70, 300, 270, 2); frame(c, 1290, 110, 110, 150, '#c9b08a'); frame(c, 1900, 120, 100, 130, '#9aa884'); frame(c, 700, 110, 110, 140, '#b88a6a'); }),
    wallT((c, w, hh) => { c.fillStyle = '#8a4a36'; c.fillRect(760, 190, 520, 300); for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) { c.fillStyle = ['#9a5540', '#8a4634', '#a25e47'][(i + j) % 3]; c.fillRect(764 + i * 43 + (j % 2) * 21 - 21, 194 + j * 25, 40, 22); } c.fillStyle = '#1d1512'; c.fillRect(880, 290, 280, 200); const g = c.createRadialGradient(1020, 470, 10, 1020, 450, 130); g.addColorStop(0, '#ffe08a'); g.addColorStop(0.4, '#f08a2e'); g.addColorStop(1, 'rgba(60,20,10,0)'); c.fillStyle = g; c.fillRect(880, 290, 280, 200);
      c.fillStyle = '#5a3d27'; c.fillRect(730, 170, 580, 24); frame(c, 900, 30, 240, 120, '#4f6f8a'); c.fillStyle = '#e8e2d2'; c.beginPath(); c.arc(1240, 140, 26, 0, 7); c.fill(); c.strokeStyle = '#333'; c.lineWidth = 3; c.beginPath(); c.moveTo(1240, 140); c.lineTo(1240, 122); c.moveTo(1240, 140); c.lineTo(1252, 146); c.stroke(); frame(c, 250, 100, 190, 230, '#a98f6f'); frame(c, 1560, 90, 220, 160, '#8fb09a'); }),
  ];

  /* ---------- the room and the table ---------- */
  const FLY = TY - 190, RW = 2100, RH = 760;
  { const g = new THREE.PlaneGeometry(RW * 2, RW * 2); g.rotateX(-Math.PI / 2); add(g, new THREE.MeshLambertMaterial({ map: floorT }), 0, FLY, CZ, false);
    // a rug under the table
    const rug = tex(512, 512, (c, w, hh) => { c.fillStyle = '#7a2f2a'; c.fillRect(0, 0, w, hh); c.strokeStyle = '#d8b25a'; c.lineWidth = 14; c.strokeRect(26, 26, w - 52, hh - 52); c.strokeStyle = '#2f4f6a'; c.lineWidth = 8; c.strokeRect(60, 60, w - 120, hh - 120); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { c.fillStyle = (i + j) % 2 ? '#c9a05a' : '#2f4f6a'; c.beginPath(); c.moveTo(116 + i * 70, 96 + j * 70); c.lineTo(136 + i * 70, 116 + j * 70); c.lineTo(116 + i * 70, 136 + j * 70); c.lineTo(96 + i * 70, 116 + j * 70); c.fill(); } }); rug.wrapS = rug.wrapT = THREE.ClampToEdgeWrapping;
    const rg = new THREE.PlaneGeometry(1700, 1500); rg.rotateX(-Math.PI / 2); add(rg, new THREE.MeshLambertMaterial({ map: rug }), 0, FLY + 0.6, CZ, false);
    [[0, CZ - RW, 0], [RW, CZ, -Math.PI / 2], [0, CZ + RW, Math.PI], [-RW, CZ, Math.PI / 2]].forEach(([x, z, ry], k) => { WALLS[k].wrapS = WALLS[k].wrapT = THREE.ClampToEdgeWrapping; const m = add(new THREE.PlaneGeometry(RW * 2, RH), new THREE.MeshLambertMaterial({ map: WALLS[k] }), x, FLY + RH / 2, z, false); m.rotation.y = ry; });
    const cg = new THREE.PlaneGeometry(RW * 2, RW * 2); cg.rotateX(Math.PI / 2); add(cg, L(0xe9e2d2), 0, FLY + RH, CZ, false);
    for (let k = -3; k <= 3; k++) box(RW * 2, 46, 60, 0x5a3d27, 0, FLY + RH - 23, CZ + k * 560); for (const sx of [-1, 1]) { box(70, 60, RW * 2, 0x4f3626, sx * 700, FLY + RH - 30, CZ); box(26, 30, RW * 2, 0xefe8d8, sx * (RW - 13), FLY + RH - 15, CZ); box(RW * 2, 30, 26, 0xefe8d8, 0, FLY + RH - 15, CZ + sx * (RW - 13)); }
    cyl(70, 70, 8, 0xefe8d8, 0, FLY + RH - 4, CZ, 24); cyl(40, 50, 14, 0xd8b25a, 0, FLY + RH - 12, CZ, 20); }
  // rain: a pane over each window with drops running down it (two layers at different speeds), and the grey light it lets in
  const rainT = [0, 1].map(q => { const t = tex(256, 512, (c, w, hh) => { c.clearRect(0, 0, w, hh); for (let k = 0; k < (q ? 60 : 130); k++) { const x = Math.random() * w, y = Math.random() * hh, l = q ? 30 + Math.random() * 90 : 4 + Math.random() * 10; const g = c.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, 'rgba(235,242,246,0)'); g.addColorStop(1, `rgba(235,242,246,${q ? 0.5 : 0.7})`); c.strokeStyle = g; c.lineWidth = q ? 1.6 : 2.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (q ? Math.sin(y) * 2 : 0), y + l); c.stroke(); if (q) { c.fillStyle = 'rgba(245,250,252,0.75)'; c.beginPath(); c.ellipse(x, y + l, 2.2, 3, 0, 0, 7); c.fill(); } } }, [2, 1]); return t; });
  const wallXf = [[0, CZ - RW, 0], [RW, CZ, -Math.PI / 2], [0, CZ + RW, Math.PI], [-RW, CZ, Math.PI / 2]], moving = sp.group(true);
  const onWall = (wall, px, py, off = 4) => { const [x, z, ry] = wallXf[wall], u = (px / 2048 - 0.5) * RW * 2, o = new THREE.Object3D(); o.position.set(x, FLY + RH * (1 - py / 512), z); o.rotation.y = ry; o.translateX(u); o.translateZ(off); return o; };
  for (const [wall, x, y, w, hh] of WINS) for (let q = 0; q < 2; q++) { const o = onWall(wall, x + w / 2, y + hh / 2, 3 + q), m = new THREE.Mesh(new THREE.PlaneGeometry(w / 2048 * RW * 2, hh / 512 * RH), new THREE.MeshBasicMaterial({ map: rainT[q], transparent: true, depthWrite: false })); m.position.copy(o.position); m.rotation.copy(o.rotation); moving.add(m);
    if (!q) { const gl = new THREE.Mesh(new THREE.PlaneGeometry(w / 2048 * RW * 2 * 1.5, hh / 512 * RH * 1.4), new THREE.MeshBasicMaterial({ color: 0xaebcc8, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false })); gl.position.copy(o.position); gl.rotation.copy(o.rotation); gl.translateZ(6); moving.add(gl); } }
  // glows: a soft disc that always faces you, for every lamp and the fire
  const glowT = tex(128, 128, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 2, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }); glowT.wrapS = glowT.wrapT = THREE.ClampToEdgeWrapping;
  const glows = [], glow = (x, y, z, size, hex, op = 0.5) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: hex, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.position.set(x, y, z); m.scale.set(size, size, 1); m.userData.op = op; moving.add(m); glows.push(m); return m; };
  // the fire in the grate: three flames that lick, embers, and its light on the hearth
  const fire = { flames: [], light: null };
  { const o = onWall(3, 1020, 440, 30); for (let k = 0; k < 5; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(34 - k * 3, 120 - k * 8, 7), new THREE.MeshBasicMaterial({ color: [0xffb347, 0xff8a2e, 0xffd27a, 0xff6a1e, 0xffc15a][k], transparent: true, opacity: 0.9 })); f.position.copy(o.position); f.position.z += (k - 2) * 60; f.position.y = FLY + 70 + (k % 2) * 10; moving.add(f); fire.flames.push(f); }
    for (let k = 0; k < 3; k++) { const lg = cyl(16, 16, 330, 0x3a2416, o.position.x - 6 + k * 4, FLY + 20 + (k === 2 ? 22 : 0), CZ + (k - 1) * 20, 8); lg.rotation.x = Math.PI / 2; lg.rotation.z = (k - 1) * 0.15; }
    box(120, 14, 680, 0x4a4038, -RW + 70, FLY + 7, CZ); box(26, 150, 26, 0x2a2a2a, -RW + 150, FLY + 75, CZ - 300); box(26, 150, 26, 0x2a2a2a, -RW + 150, FLY + 75, CZ + 300); box(14, 14, 620, 0x2a2a2a, -RW + 150, FLY + 150, CZ);      // hearth stone and fender
    fire.glow = glow(o.position.x + 40, FLY + 110, CZ, 900, 0xff9a40, 0.55); fire.light = new THREE.PointLight(0xff9040, 0.9, 2600, 1.6); fire.light.position.set(-RW + 260, FLY + 160, CZ); root.add(fire.light); }
  // a long-case clock by the door (its pendulum swings), a fish bowl on the shelf, the cat asleep in the armchair
  const pend = new THREE.Group(), fish = [], cat = {};
  { const o = onWall(2, 520, 300, 70), cx = o.position.x, cz = o.position.z; box(150, 560, 110, 0x4f3626, cx, FLY + 280, cz); box(180, 40, 130, 0x5a3d27, cx, FLY + 570, cz); box(170, 30, 124, 0x5a3d27, cx, FLY + 15, cz); const fz = cz - 58;
    cyl(52, 52, 6, 0xf4efe4, cx, FLY + 480, fz, 24).rotation.x = Math.PI / 2; for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; box(4, 12, 3, 0x2a2a2a, cx + Math.sin(a) * 42, FLY + 480 + Math.cos(a) * 42, fz - 4).rotation.z = -a; } box(5, 36, 3, 0x2a2a2a, cx + 6, FLY + 494, fz - 5).rotation.z = -0.4; box(4, 26, 3, 0x2a2a2a, cx - 10, FLY + 486, fz - 5).rotation.z = 0.9;
    box(96, 290, 4, 0x1e1612, cx, FLY + 250, fz + 2); pend.position.set(cx, FLY + 400, fz - 3); pend.userData.keep = true; moving.add(pend); const rod = new THREE.Mesh(new THREE.BoxGeometry(4, 230, 3), L(0xd8b25a)); rod.position.y = -115; pend.add(rod); const bob = new THREE.Mesh(new THREE.CylinderGeometry(26, 26, 6, 20), P(0xe2b545, 90)); bob.rotation.x = Math.PI / 2; bob.position.y = -230; pend.add(bob); }
  { const bx = -RW + 90, by = FLY + 335 + 60, bz = CZ + 250; const bowl = new THREE.Mesh(new THREE.SphereGeometry(62, 20, 14, 0, 6.3, 0.5, 2.7), new THREE.MeshPhongMaterial({ color: 0xbfe0ea, transparent: true, opacity: 0.32, shininess: 120, side: THREE.DoubleSide, depthWrite: false })); bowl.position.set(bx, by + 6, bz); moving.add(bowl);
    const water = new THREE.Mesh(new THREE.SphereGeometry(57, 18, 12, 0, 6.3, 1.0, 2.2), new THREE.MeshLambertMaterial({ color: 0x6fb2c8, transparent: true, opacity: 0.45, depthWrite: false })); water.position.copy(bowl.position); moving.add(water);
    for (let k = 0; k < 2; k++) { const f = new THREE.Group(); const b1 = new THREE.Mesh(new THREE.SphereGeometry(9, 10, 8), B(k ? 0xf2f2f2 : 0xff7a1e)); b1.scale.set(1.7, 1, 0.6); f.add(b1); const t = new THREE.Mesh(new THREE.ConeGeometry(8, 14, 4), B(k ? 0xf2f2f2 : 0xff7a1e)); t.rotation.z = -Math.PI / 2; t.position.x = -17; t.scale.z = 0.3; f.add(t); f.userData = { c: [bx, by - 4 + k * 14, bz], ph: k * 3 }; moving.add(f); fish.push(f); } }
  { const ax = 1350, ay = FLY + 128, az = CZ + RW - 300, g = new THREE.Group(); g.position.set(ax, ay, az); moving.add(g); const fur = L(0xc98a4a), fur2 = L(0xf1e3cc);
    const body = new THREE.Mesh(new THREE.SphereGeometry(52, 16, 12), fur); body.scale.set(1.25, 0.6, 0.95); body.position.y = 26; g.add(body); cat.body = body; const hd = new THREE.Mesh(new THREE.SphereGeometry(27, 14, 10), fur); hd.position.set(-54, 26, 30); hd.scale.set(1, 0.85, 1); g.add(hd);
    for (const s2 of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(9, 16, 4), fur); e.position.set(-54 + s2 * 15, 50, 30); g.add(e); } const ch = new THREE.Mesh(new THREE.SphereGeometry(13, 10, 8), fur2); ch.position.set(-60, 18, 46); g.add(ch); const pw = new THREE.Mesh(new THREE.SphereGeometry(11, 8, 6), fur2); pw.scale.set(1.6, 0.6, 1); pw.position.set(-22, 10, 50); g.add(pw);
    const tail = new THREE.Group(); tail.position.set(60, 18, 10); g.add(tail); for (let k = 0; k < 6; k++) { const t = new THREE.Mesh(new THREE.SphereGeometry(9 - k * 0.6, 8, 6), k > 4 ? fur2 : fur); t.position.set(Math.cos(k * 0.42) * 14 * k * 0.5, 0, 24 + k * 13 - k * k * 0.9); tail.add(t); } cat.tail = tail; cat.g = g;
    box(250, 16, 230, 0xd9c7a0, ax, FLY + 124, az).rotation.y = 0.1; }                                                                                                                  // its blanket
  // a coat stand and umbrellas dripping by the door, a log basket by the fire, more books and a globe, a second rug
  { const o = onWall(2, 1210, 300, 90), cx = o.position.x, cz = o.position.z; cyl(7, 7, 520, 0x4f3626, cx, FLY + 260, cz, 8); cyl(70, 80, 10, 0x4f3626, cx, FLY + 5, cz, 12); for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.4; const pg = box(60, 7, 7, 0x4f3626, cx + Math.cos(a) * 28, FLY + 500, cz + Math.sin(a) * 28); pg.rotation.y = -a; pg.rotation.z = 0.5; }
    const coat = cyl(40, 62, 250, 0x2f4f6a, cx + 30, FLY + 360, cz - 26, 10); coat.rotation.z = -0.06; const coat2 = cyl(36, 58, 230, 0xb9892f, cx - 34, FLY + 370, cz - 16, 10); coat2.rotation.z = 0.06; sph(34, 0x8a3b34, cx + 6, FLY + 540, cz, 1.2, 0.45, 1.2);
    cyl(60, 50, 150, 0x6b5a48, cx + 210, FLY + 75, cz, 12); for (let k = 0; k < 3; k++) { const u = cyl(9, 9, 300, [0x1c1c1e, 0xc8372d, 0x2f6fb5][k], cx + 195 + k * 16, FLY + 200, cz - 6 + k * 7, 8); u.rotation.z = (k - 1) * 0.12; } const pud = cyl(120, 120, 1.2, new THREE.MeshPhongMaterial({ color: 0x6b5a48, shininess: 140, specular: 0xbbbbbb, transparent: true, opacity: 0.55 }), cx + 215, FLY + 1.4, cz - 30, 20, false); pud.scale.z = 0.6;
    cyl(120, 100, 130, 0x8a6a42, -RW + 240, FLY + 65, CZ + 560, 14); for (let k = 0; k < 6; k++) { const lg = cyl(26, 26, 180, k % 2 ? 0x6b4a34 : 0x7d5a3c, -RW + 220 + (k % 3) * 34, FLY + 140 + Math.floor(k / 3) * 40, CZ + 560, 8); lg.rotation.x = Math.PI / 2; lg.rotation.z = rr(-0.3, 0.3); }
    sph(60, P(0x3f7fa8, 50), RW - 150, FLY + 610, CZ - 1300); cyl(8, 30, 40, 0xd8b25a, RW - 150, FLY + 540, CZ - 1300, 10); for (let k = 0; k < 9; k++) box(60 + (k % 3) * 20, 22, 90, [0x9c3b30, 0x2f5f8a, 0xd8b25a, 0x3f7a52, 0x6b4a7a][k % 5], RW - 110, FLY + 100 + Math.floor(k / 3) * 120 + (k % 3) * 22, CZ - 1380 + (k % 2) * 160);
    const r2 = tex(256, 256, (c, w) => { c.fillStyle = '#2f4f6a'; c.fillRect(0, 0, w, w); c.strokeStyle = '#d8c9a0'; c.lineWidth = 10; c.strokeRect(14, 14, w - 28, w - 28); for (let k = 0; k < 6; k++) { c.strokeStyle = k % 2 ? '#b4503f' : '#d8b25a'; c.lineWidth = 5; c.strokeRect(34 + k * 16, 34 + k * 16, w - 68 - k * 32, w - 68 - k * 32); } }); r2.wrapS = r2.wrapT = THREE.ClampToEdgeWrapping;
    const g2 = new THREE.PlaneGeometry(520, 900); g2.rotateX(-Math.PI / 2); add(g2, new THREE.MeshLambertMaterial({ map: r2 }), -RW + 520, FLY + 0.7, CZ, false); }
  // furniture against the walls, for depth: a sideboard with a lamp, an armchair, a floor lamp, a plant, a cabinet
  { const fy = FLY; box(700, 210, 130, 0x5a3d27, -900, fy + 105, CZ + RW - 80); box(700, 8, 140, 0x6b4a34, -900, fy + 214, CZ + RW - 80); for (let k = 0; k < 3; k++) { box(200, 150, 6, 0x6b4a34, -1120 + k * 220, fy + 105, CZ + RW - 148); sph(7, P(0xd8b25a, 80), -1120 + k * 220, fy + 150, CZ + RW - 152); }
    cyl(18, 30, 50, 0xc9bca4, -1100, fy + 245, CZ + RW - 80); cyl(40, 70, 90, B(0xfff0c8), -1100, fy + 320, CZ + RW - 80, 20, false);
    box(260, 120, 240, 0x4f6f5a, 1350, fy + 60, CZ + RW - 300); box(260, 220, 60, 0x4f6f5a, 1350, fy + 170, CZ + RW - 210); box(50, 160, 240, 0x466350, 1245, fy + 100, CZ + RW - 300); box(50, 160, 240, 0x466350, 1455, fy + 100, CZ + RW - 300);
    cyl(6, 6, 420, 0x3a3a3a, 1620, fy + 210, CZ + RW - 240, 8); cyl(50, 85, 100, B(0xffeab8), 1620, fy + 460, CZ + RW - 240, 20, false); cyl(60, 60, 8, 0x3a3a3a, 1620, fy + 4, CZ + RW - 240, 16);
    cyl(70, 55, 120, 0xb5652f, -1700, fy + 60, CZ - RW + 220, 16); for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283; const lf = sph(60, 0x3f7a4a, -1700 + Math.cos(a) * 70, fy + 250 + rr(-40, 90), CZ - RW + 220 + Math.sin(a) * 70, 0.5, 1.5, 0.5); lf.rotation.z = Math.cos(a) * 0.6; lf.rotation.x = -Math.sin(a) * 0.6; }
    box(420, 520, 120, 0x5a3d27, RW - 80, fy + 260, CZ - 1300); box(380, 470, 6, 0x9fc0d0, RW - 144, fy + 270, CZ - 1300, false); for (let s = 0; s < 4; s++) box(380, 8, 100, 0x6b4a34, RW - 90, fy + 80 + s * 120, CZ - 1300);
    box(900, 30, 150, 0x6b4a34, -RW + 90, fy + 320, CZ - 200); for (let k = 0; k < 5; k++) { cyl(14, 14, 60 + (k % 3) * 20, [0xc8372d, 0xd8b25a, 0x2f5f8a][k % 3], -RW + 90, fy + 365 + (k % 3) * 10, CZ - 500 + k * 150, 10); }
    box(520, 380, 70, 0x1c1c1e, RW - 60, fy + 420, CZ + 900); box(480, 340, 6, B(0x27405c), RW - 98, fy + 420, CZ + 900, false); }
  // the table: a top with a rounded edge, an apron and four legs; a runner down the middle
  const TW = 520, TD = 470;
  { const g = new THREE.PlaneGeometry(TW * 2, TD * 2); g.rotateX(-Math.PI / 2); add(g, new THREE.MeshPhongMaterial({ map: wood, shininess: 28, specular: 0x332a20 }), 0, TY, CZ, false).receiveShadow = true;
    const edge = L(0x70482a); box(TW * 2 + 10, 14, 12, edge, 0, TY - 7, CZ - TD - 4); box(TW * 2 + 10, 14, 12, edge, 0, TY - 7, CZ + TD + 4); box(12, 14, TD * 2 + 10, edge, -TW - 4, TY - 7, CZ); box(12, 14, TD * 2 + 10, edge, TW + 4, TY - 7, CZ);
    box(TW * 2 - 80, 34, TD * 2 - 80, 0x65401f, 0, TY - 31, CZ); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(34, 190, 34, 0x65401f, sx * (TW - 50), TY - 95, CZ + sz * (TD - 50)); }
  // the chairs, one behind each side, their backs standing above the table
  function chair(x, z, ry, c = 0x5c3a22) { const g = new THREE.Group(); g.position.set(x, FLY, z); g.rotation.y = ry; stat.add(g); sp.use(g);
    box(150, 12, 140, c, 0, 112, 0); box(140, 8, 130, 0x8a3b34, 0, 122, 0); for (const sx of [-1, 1]) { box(12, 112, 12, c, sx * 66, 56, 60); box(14, 300, 14, c, sx * 66, 150, -66); }
    box(146, 26, 12, c, 0, 290, -66); box(146, 14, 10, c, 0, 150, -66); for (let k = -2; k <= 2; k++) box(13, 126, 8, c, k * 24, 215, -66); sph(11, c, -66, 304, -66); sph(11, c, 66, 304, -66); sp.use(stat); }
  chair(0, CZ - TD - 60, 0); chair(0, CZ + TD + 60, Math.PI); chair(TW + 60, CZ, -Math.PI / 2); chair(-TW - 60, CZ, Math.PI / 2); chair(-TW + 150, CZ - TD - 190, 0.5, 0x6b4a34); chair(TW - 120, CZ + TD + 220, Math.PI - 0.7, 0x6b4a34);
  // the lamp over the table: its own group, hung from the ceiling rose, so it can sway when a spot is claimed
  const lamp = new THREE.Group(); lamp.position.set(0, FLY + RH - 14, CZ); moving.add(lamp); let sway = 0;
  { const ly = y => y - (FLY + RH - 14), put = (m, y) => { m.position.y = ly(y); lamp.add(m); return m; }, top = FLY + RH - 14, shadeY = BY + 520;
    put(new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, top - shadeY - 50, 6), L(0x2a2a2a)), (top + shadeY + 50) / 2); put(new THREE.Mesh(new THREE.CylinderGeometry(60, 190, 110, 28, 1, true), new THREE.MeshLambertMaterial({ color: 0x3f6a5a, side: THREE.DoubleSide })), shadeY);
    put(new THREE.Mesh(new THREE.CylinderGeometry(56, 182, 100, 28, 1, true), B(0xfff1cf, { side: THREE.BackSide })), shadeY - 2); put(new THREE.Mesh(new THREE.CylinderGeometry(62, 62, 6, 20), P(0xd8b25a, 80)), shadeY + 57); put(new THREE.Mesh(new THREE.TorusGeometry(190, 4, 6, 32), P(0xd8b25a, 80)), shadeY - 55).rotation.x = Math.PI / 2;
    put(new THREE.Mesh(new THREE.SphereGeometry(26, 14, 10), B(0xfff8e0)), shadeY - 30); const gs = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xffe2a8, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); gs.scale.set(520, 520, 1); gs.position.y = ly(shadeY - 40); lamp.add(gs); }
  { const pool = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1500).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowT, color: 0xffd9a0, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false })); pool.position.set(0, TY + 0.4, CZ); moving.add(pool); }
  glow(-1100, FLY + 330, CZ + RW - 80, 520, 0xffd9a0, 0.5); glow(1620, FLY + 460, CZ + RW - 240, 620, 0xffd9a0, 0.5);
  /* ---------- the Spot Claim board ---------- */
  { box(BW + 14, 1.2, BW + 14, 0x9a2f26, 0, BY - 0.62, CZ); const bt = tex(512, 512, (c, w) => { c.fillStyle = '#e9ddc2'; c.fillRect(0, 0, w, w); for (let k = 0; k < 900; k++) { c.fillStyle = `rgba(120,95,60,${Math.random() * 0.07})`; c.fillRect(Math.random() * w, Math.random() * w, 2 + Math.random() * 5, 1); } c.strokeStyle = '#6f5d48'; c.lineWidth = 5; const e = 28, s = (w - 2 * e) / 3; for (let i = 0; i <= 3; i++) { c.beginPath(); c.moveTo(e + i * s, e); c.lineTo(e + i * s, w - e); c.moveTo(e, e + i * s); c.lineTo(w - e, e + i * s); c.stroke(); }
      c.strokeStyle = '#b3261e'; c.lineWidth = 6; c.strokeRect(9, 9, w - 18, w - 18); }); bt.wrapS = bt.wrapT = THREE.ClampToEdgeWrapping;
    const g = new THREE.PlaneGeometry(BW, BW); g.rotateX(-Math.PI / 2); add(g, new THREE.MeshLambertMaterial({ map: bt }), 0, BY, CZ, false).receiveShadow = true; }
  const spots = [], pegM = PCOL.map(c => P(c, 70)), sockM = L(0xbfae88), sockOn = PCOL.map(c => L(c));
  const pegProf = [[0, 0], [3.6, 0], [3.7, 0.9], [2.6, 1.6], [1.6, 5.4], [1.4, 8.4], [2.2, 9], [2.7, 10.4], [2.3, 12], [1.2, 12.9], [0, 13.1]];
  const live = sp.group(true);
  for (let i = 0; i < 9; i++) { const s = spotAt(i), g = new THREE.Group(); g.position.set(s.x, BY, s.z); live.add(g);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(1, 0.3, 1), sockM); plate.position.y = 0.16; plate.receiveShadow = true; g.add(plate);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(1, 0.2, 1), L(0x6f5d48)); rim.position.y = 0.1; g.add(rim);
    const pegs = pegM.map(m => { const p = sp.lathe(pegProf, 1, m, 20); p.visible = false; p.position.y = 0.3; g.add(p); return p; });
    spots.push({ g, plate, rim, pegs, own: -1, t: 1 }); }
  // spare pegs and the peg tray
  { const tx = BW / 2 + 26, tz = CZ + 74; box(26, 3, 44, 0x9a2f26, tx, TY + 1.5, tz).rotation.y = 0.2; for (let k = 0; k < 9; k++) { const p = sp.lathe(pegProf, 0.9, pegM[k % 4], 14); p.position.set(tx + rr(-10, 26), TY + 3.4, tz + rr(-30, 34)); p.rotation.z = Math.PI / 2; p.rotation.y = rr(0, 6.28); stat.add(p); } }

  /* ---------- the tees: stacks of game boxes ---------- */
  const BOXES = [[0x355e7a, 0x3d7a4f], [0x7a5236, 0x8a4fa3], [0x3d7a4f, 0xb9892f], [0x8a4fa3, 0x355e7a]], lids = [];
  sp.tees((k, g) => { const hh = (0 - TY) / 3, pc = PCOL[ORDER.indexOf(k)];
    const b = (w, d, c, y, ry, x = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, hh - 0.3, d), L(c)); o.position.set(x, y, d / 2 - 0.5 + (w > 76 ? 2 : 0)); o.rotation.y = ry; o.castShadow = true; o.receiveShadow = true; g.add(o);
      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, hh * 0.3, d + 0.3), L(0xf1e7d0)); band.position.copy(o.position); band.rotation.y = ry; g.add(band); return o; };
    b(88, 56, BOXES[k][0], TY + hh / 2, rr(-0.07, 0.07), rr(-2, 2)); b(82, 52, BOXES[k][1], TY + 1.5 * hh, rr(-0.07, 0.07), rr(-2, 2));
    const lid = new THREE.Mesh(new THREE.BoxGeometry(74, hh - 0.3, 48), L(pc)); lid.position.set(0, -hh / 2 - 0.05, 23.5); lid.castShadow = true; lid.receiveShadow = true; g.add(lid); lids.push(lid);
    const lt = tex(512, 320, (c, w, hq) => { c.fillStyle = hexOf(pc); c.fillRect(0, 0, w, hq); c.strokeStyle = '#fff5d6'; c.lineWidth = 10; c.strokeRect(14, 14, w - 28, hq - 28); c.fillStyle = '#fff5d6'; c.font = 'bold 74px Georgia'; c.textAlign = 'center'; c.fillText('SPOT CLAIM', w / 2, hq / 2 + 70); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { c.fillStyle = (i + j) % 2 ? '#fff5d6' : 'rgba(0,0,0,0.3)'; c.fillRect(w / 2 - 66 + i * 46, 40 + j * 30, 40, 26); } }); lt.wrapS = lt.wrapT = THREE.ClampToEdgeWrapping;
    const top = new THREE.Mesh(new THREE.PlaneGeometry(74, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: lt })); top.position.set(0, 0.0, 23.5); top.receiveShadow = true; g.add(top);
    sp.mat(g); });

  /* ---------- the other games, half played ---------- */
  sp.use(stat);
  const grp = (x, y, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; stat.add(g); sp.use(g); return g; };
  // far-left corner: a four-in-a-row rack mid-game
  { const [x, z] = corner(-1, -1, 165); grp(x, TY, z, face(x, z)); const cw = 9.4, RWd = 7 * cw + 6, RHt = 6 * cw + 6;
    const fill = [[0, 1], [1, 2], [1, 1], [2, 2], [2, 1], [2, 1], [3, 1], [3, 2], [3, 2], [3, 1], [4, 2], [4, 1], [5, 2], [6, 1]], colH = new Array(7).fill(0), cell = {}; for (const [cx, p] of fill) { cell[cx + ',' + colH[cx]] = p; colH[cx]++; }
    const t = tex(1024, 880, (c, w, hq) => { c.fillStyle = '#2456a6'; c.fillRect(0, 0, w, hq); for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) { const p = cell[i + ',' + (5 - j)]; c.fillStyle = p === 1 ? '#d63a2f' : p === 2 ? '#efd23c' : '#d9d0c0'; c.beginPath(); c.arc(40 + (i + 0.5) * (w - 80) / 7, 40 + (j + 0.5) * (hq - 80) / 6, 52, 0, 7); c.fill(); c.strokeStyle = '#183d7a'; c.lineWidth = 6; c.stroke(); } }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    const mm = new THREE.MeshLambertMaterial({ map: t }), side = L(0x1c458a); const m = new THREE.Mesh(new THREE.BoxGeometry(RWd, RHt, 3.4), [side, side, side, side, mm, mm]); m.position.set(0, RHt / 2 + 7, 0); m.castShadow = true; m.userData.keep = true; sp.into.add(m);
    for (const sx of [-1, 1]) box(4.5, RHt + 10, 22, side, sx * (RWd / 2 + 1.5), (RHt + 10) / 2, 0);
    for (let k = 0; k < 11; k++) cyl(4.1, 4.1, 1.2, k % 2 ? 0xd63a2f : 0xefd23c, rr(-70, 80), 0.7 + (k > 8 ? 1.2 : 0), rr(18, 56) * (k % 3 ? 1 : -1), 24); }
  // far-right corner: a block tower with blocks pulled and a lean
  { const [x, z] = corner(1, -1, 165); const g = grp(x, TY, z, 0.5); g.rotation.z = -0.035; const bl = 19, bw = 6.3, bh = 3.8, cs = [0xd9b98a, 0xcfae7d, 0xe0c296];
    const gaps = { 3: [1], 6: [0], 8: [1], 11: [2], 13: [1] }, push = { 2: [0, 5], 5: [2, -7], 9: [1, 6], 12: [0, -4], 15: [2, 8] };
    for (let ly = 0; ly < 18; ly++) for (let k = 0; k < 3; k++) { if (gaps[ly] && gaps[ly].includes(k)) continue; const off = (k - 1) * bw * 1.02, ps = push[ly] && push[ly][0] === k ? push[ly][1] : 0; box(ly % 2 ? bw - 0.2 : bl, bh - 0.15, ly % 2 ? bl : bw - 0.2, cs[(ly + k) % 3], ly % 2 ? off : ps, bh / 2 + ly * bh, ly % 2 ? ps : off); }
    sp.use(stat); for (const [dx, dz, ry] of [[36, 30, 0.9], [50, 12, 2.2], [-34, -30, 0.1], [30, -34, 1.5], [-48, 22, 2.8]]) box(19, 3.65, 6.1, cs[0], x + dx, TY + 1.85, z + dz).rotation.y = ry; box(19, 3.65, 6.1, cs[1], x + 44, TY + 5.5, z + 20).rotation.y = 1.6; }
  // near-left corner: a house of cards and a spilled deck
  { const [x, z] = corner(-1, 1, 165); grp(x, TY, z, 0.4); const card = L(0xf7f3ea), back = L(0xb3261e);
    const cp = (px, y) => { box(16, 0.4, 22.5, card, px - 4.7, y + 10.5, 0).rotation.z = 1.13; box(16, 0.4, 22.5, card, px + 4.7, y + 10.5, 0).rotation.z = -1.13; };
    for (let lv = 0; lv < 5; lv++) for (let i = 0; i < 5 - lv; i++) { cp(-38 + i * 19 + lv * 9.5, lv * 21); if (i < 4 - lv) box(20.5, 0.4, 22.5, card, -38 + i * 19 + lv * 9.5 + 9.5, 20.7 + lv * 21, 0); }
    for (let i = 0; i < 13; i++) box(16, 0.3, 22.5, i % 3 ? card : back, -90 + i * 7, 0.3 + i * 0.2, 44 + i * 4).rotation.y = 0.4 + i * 0.16; }
  // near-right corner: a mug of tea, steaming, on a coaster, and a plate of biscuits
  { const [x, z] = corner(1, 1, 170); grp(x, TY, z); cyl(30, 30, 1.6, 0x6b4a34, 0, 0.8, 0, 6); add(new THREE.CylinderGeometry(24, 22, 54, 36, 1, true), L(0x3f6f8f, { side: THREE.DoubleSide }), 0, 28.6, 0); cyl(22, 22, 2, 0x3f6f8f, 0, 2.6, 0, 36); cyl(21.5, 21.5, 1, 0x7a4a26, 0, 46, 0, 36); add(new THREE.CylinderGeometry(24.2, 24.2, 8, 36, 1, true), L(0xf1e7d0, { side: THREE.DoubleSide }), 0, 40, 0);
    const hd = add(new THREE.TorusGeometry(15, 3.4, 10, 24, Math.PI), 0x3f6f8f, 24, 29, 0); hd.rotation.z = -Math.PI / 2;
    cyl(40, 34, 3, 0xf4efe6, 74, 1.5, 40, 30); for (let k = 0; k < 6; k++) cyl(9, 9, 2.4, k % 2 ? 0xc9954a : 0x7a4a26, 74 + Math.cos(k) * 18, 4 + (k > 3 ? 2.4 : 0), 40 + Math.sin(k * 2.2) * 16, 18); }
  sp.use(stat);
  // beyond the left tee: a property-trading board with houses, hotels, money, dice and tokens
  { const g = grp(-300, TY, CZ - 30, 0.32), Bd = 128;
    const t = tex(1024, 1024, (c, w) => { c.fillStyle = '#d6e6cf'; c.fillRect(0, 0, w, w); c.strokeStyle = '#39463a'; c.lineWidth = 5; const e = 132, n = 9, cw = (w - 2 * e) / n; c.strokeRect(3, 3, w - 6, w - 6); c.strokeRect(e, e, w - 2 * e, w - 2 * e);
      const cols = ['#8b5a3c', '#a9d3ee', '#c8479b', '#e98b2a', '#d63a2f', '#efd23c', '#3d9a54', '#2f58a8']; let k = 0;
      for (let s = 0; s < 4; s++) { c.save(); c.translate(w / 2, w / 2); c.rotate(s * Math.PI / 2); c.translate(-w / 2, -w / 2); for (let i = 0; i < n; i++) { const x = e + i * cw; c.strokeRect(x, w - e, cw, e); if (i % 2 === 0 || i === 3) { c.fillStyle = cols[(k++ >> 1) % 8]; c.fillRect(x + 2, w - e + 2, cw - 4, 34); } } c.restore(); }
      c.save(); c.translate(w / 2, w / 2); c.rotate(-Math.PI / 4); c.fillStyle = '#c5432f'; c.fillRect(-250, -52, 500, 104); c.fillStyle = '#fff5e0'; c.font = 'bold 62px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('LANDLORD', 0, 2); c.restore(); }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    const e = L(0x39463a), b = new THREE.Mesh(new THREE.BoxGeometry(Bd, 1.6, Bd), [e, e, new THREE.MeshLambertMaterial({ map: t }), e, e, e]); b.position.y = 0.8; b.receiveShadow = true; b.castShadow = true; b.userData.keep = true; g.add(b);
    const house = (x, z, c, s = 1, ry = 0) => { box(4 * s, 3 * s, 4 * s, c, x, 1.6 + 1.5 * s, z).rotation.y = ry; const r = cyl(0.01, 2.9 * s, 2.4 * s, c, x, 1.6 + 4.2 * s, z, 4); r.rotation.y = ry + Math.PI / 4; };
    for (const [x, z] of [[-30, 54], [-24, 54], [-18, 54], [10, 54], [16, 54], [54, 20], [54, 26], [54, -8], [-54, -30], [-54, -24], [-54, -18], [-54, -12]]) house(x, z, 0x3d9a54);
    for (const [x, z] of [[36, 54], [54, -34], [-54, 14]]) house(x, z, 0xd63a2f, 1.7); house(-12, 22, 0x3d9a54, 1, 0.7); house(22, -6, 0xd63a2f, 1.7, 0.3);
    for (let i = 0; i < 2; i++) box(5, 5, 5, 0xf4efe6, 6 + i * 11, 4.1, -12 + i * 7).rotation.y = 0.5 + i;
    for (const [x, z, c, n] of [[-22, -22, 0xf0e2a0, 5], [0, -26, 0xc9e3c0, 4], [20, -24, 0xf2c7c0, 3]]) for (let i = 0; i < n; i++) box(18, 0.25, 34, c, x + rr(-1, 1), 1.7 + i * 0.3, z + rr(-1, 1), false).rotation.y = rr(-0.15, 0.15);
    for (const [x, z, c] of [[-54, 44, 0x8f959c], [30, 54, 0x2a2a2a], [54, 44, 0xb5652f]]) { cyl(1.2, 3.2, 7, P(c, 60), x, 5.1, z, 16); sph(2, P(c, 60), x, 9.6, z); }
    sp.use(stat); for (const [x, z, c, ry] of [[-204, CZ + 66, 0xf0e2a0, 0.6], [-222, CZ + 88, 0xc9e3c0, -0.4], [-214, CZ - 124, 0xf2c7c0, 1.2], [-380, CZ + 70, 0xf0e2a0, 2.2], [-396, CZ - 96, 0xa9d3ee, 0.4]]) box(18, 0.25, 34, c, x, TY + 0.15, z, false).rotation.y = ry; }
  // beyond the right tee: dominoes caught mid-topple, and a jigsaw half done
  { const n = 30, ivory = L(0xf4efe6), ink = L(0x222222); for (let i = 0; i < n; i++) { const a = i / (n - 1), x = 222 + 28 * Math.sin(a * 4), z = CZ + 120 - a * 250, dir = Math.atan2(28 * 4 * Math.cos(a * 4) / (n - 1), 250 / (n - 1));
      const fall = i < 10 ? 1.25 : i < 15 ? 1.25 * (15 - i) / 5 : 0, g = new THREE.Group(); g.position.set(x, TY, z); g.rotation.y = dir; const pv = new THREE.Group(); pv.rotation.x = -fall; g.add(pv); stat.add(g);
      const o = new THREE.Mesh(new THREE.BoxGeometry(6.1, 12.3, 1.8), ivory); o.position.y = 6.15; o.castShadow = true; o.receiveShadow = true; pv.add(o); const ln = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.4, 0.2), ink); ln.position.set(0, 6.15, 0.95); pv.add(ln);
      for (const [dx, dy] of [[-1.5, 9], [1.5, 9], [0, 3.2], [-1.5, 3.2], [1.5, 3.2]].slice(0, 2 + i % 4)) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.62, 10), ink); d.position.set(dx, dy, 0.92); pv.add(d); } }
    const jt = tex(512, 384, (c, w, hq) => { c.fillStyle = '#7fb6d9'; c.fillRect(0, 0, w, hq); c.fillStyle = '#e9f2f6'; c.beginPath(); c.arc(120, 90, 46, 0, 7); c.arc(170, 100, 36, 0, 7); c.fill(); c.fillStyle = '#5f9050'; c.fillRect(0, hq * 0.62, w, hq); c.fillStyle = '#c8372d'; c.fillRect(300, 150, 90, 100); c.fillStyle = '#6b4a34'; c.beginPath(); c.moveTo(285, 150); c.lineTo(345, 96); c.lineTo(405, 150); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 2; for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, hq); c.stroke(); } for (let j = 1; j < 6; j++) { c.beginPath(); c.moveTo(0, j * 64); c.lineTo(w, j * 64); c.stroke(); }
      c.fillStyle = '#8b5a36'; for (const [i, j] of [[5, 0], [6, 0], [7, 0], [7, 1], [6, 4], [7, 4], [7, 5], [0, 5], [3, 2]]) c.fillRect(i * 64, j * 64, 64, 64); }); jt.wrapS = jt.wrapT = THREE.ClampToEdgeWrapping;
    const jg = add(new THREE.PlaneGeometry(150, 112).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: jt, transparent: false }), 330, TY + 0.4, CZ - 30, false); jg.rotation.y = -0.2; jg.receiveShadow = true;
    for (let k = 0; k < 16; k++) box(16, 0.5, 16, [0x7fb6d9, 0x5f9050, 0xc8372d, 0xe9f2f6][k % 4], 330 + rr(-110, 120), TY + 0.4, CZ + rr(50, 130), false).rotation.y = rr(0, 3); }
  // beyond the opposite tee: a chess board pushed aside with pieces down, a score pad and pencil, an hourglass
  { const g = grp(80, TY, CZ - 330, -0.3), t = tex(512, 512, c => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 2 ? '#5a4633' : '#e6d7b8'; c.fillRect(i * 64, j * 64, 64, 64); } }), e = L(0x3d2f22);
    const b = new THREE.Mesh(new THREE.BoxGeometry(116, 2, 116), [e, e, new THREE.MeshLambertMaterial({ map: t }), e, e, e]); b.position.y = 1; b.receiveShadow = true; b.userData.keep = true; g.add(b);
    const pp = [[0, 0], [5, 0], [5.2, 1.2], [3.4, 2], [2, 6], [1.6, 12], [3, 13], [3, 14.4], [1.8, 15], [2.6, 17.5], [2.2, 19.5], [0, 20.4]];
    for (const [x, z, c, s, fall] of [[-36, 22, 0xf1e7d0, 1.1, 0], [8, 36, 0x2e2a26, 1.3, 0], [22, -8, 0xf1e7d0, 0.8, 0], [-22, -36, 0x2e2a26, 0.8, 1], [36, 36, 0x2e2a26, 0.8, 0], [-8, 8, 0xf1e7d0, 1, 1], [40, -30, 0xf1e7d0, 1.2, 0]]) { const p = sp.lathe(pp, s, P(c, 50), 18); p.position.set(x, 2, z); if (fall) { p.rotation.z = Math.PI / 2; p.position.y = 6; } g.add(p); }
    sp.use(stat); const pad = box(120, 1.2, 160, 0xf7f3ea, -110, TY + 0.6, CZ - 330, false); pad.rotation.y = -0.25; pad.receiveShadow = true; for (let i = 0; i < 7; i++) box(96, 0.1, 0.8, 0x9db3c9, -110 + Math.sin(0.25) * (-48 + i * 16), TY + 1.3, CZ - 330 + Math.cos(0.25) * (-48 + i * 16), false).rotation.y = -0.25;
    const pc = cyl(1.9, 1.9, 150, 0xe0a92a, -150, TY + 3.1, CZ - 290, 8); pc.rotation.z = Math.PI / 2; pc.rotation.y = 0.9;
    cyl(11, 11, 2, 0x6b4a34, 230, TY + 1, CZ - 300, 20); cyl(11, 11, 2, 0x6b4a34, 230, TY + 37, CZ - 300, 20); cyl(1.2, 8, 17, new THREE.MeshLambertMaterial({ color: 0xd9eef2, transparent: true, opacity: 0.55 }), 230, TY + 10.5, CZ - 300, 16); cyl(8, 1.2, 17, new THREE.MeshLambertMaterial({ color: 0xd9eef2, transparent: true, opacity: 0.55 }), 230, TY + 27.5, CZ - 300, 16); cyl(0.5, 6.5, 7, 0xe2c27a, 230, TY + 5.5, CZ - 300, 12); for (const a of [0, 2.1, 4.2]) cyl(0.8, 0.8, 36, 0x6b4a34, 230 + Math.cos(a) * 10, TY + 19, CZ - 300 + Math.sin(a) * 10, 6); }
  // behind your own tee (the far side for the player across): a snack bowl, glasses, stacked game boxes, dice
  { cyl(62, 36, 30, 0xc9d6dc, -70, TY + 15, CZ + 330, 30); for (let k = 0; k < 40; k++) { const a = rr(0, 6.28), r = rr(0, 50); sph(rr(5, 8), [0xf2e2b0, 0xead49a, 0xf6ecc6][k % 3], -70 + Math.cos(a) * r, TY + 26 + rr(0, 12) * (1 - r / 60), CZ + 330 + Math.sin(a) * r, 1, 0.8, 1); }
    for (const [x, z, c] of [[120, CZ + 340, 0xc8532f], [-240, CZ + 300, 0x7fb6d9]]) { add(new THREE.CylinderGeometry(15, 12, 46, 24, 1, true), new THREE.MeshLambertMaterial({ color: 0xdfeef2, transparent: true, opacity: 0.4, side: THREE.DoubleSide }), x, TY + 23, z); cyl(13.5, 11.5, 30, new THREE.MeshLambertMaterial({ color: c, transparent: true, opacity: 0.8 }), x, TY + 16, z, 24); const s = cyl(0.9, 0.9, 62, 0xf4efe6, x + 5, TY + 34, z, 6); s.rotation.z = -0.25; }
    const stack = [[0x9a2f26, 110, 70], [0x27405c, 100, 66], [0xb9892f, 92, 60], [0x3d7a4f, 84, 56]]; let y = TY; for (const [c, w, d] of stack) { box(w, 11, d, c, 300, y + 5.5, CZ + 300).rotation.y = rr(-0.2, 0.2); box(w + 0.4, 3, d + 0.4, 0xf1e7d0, 300, y + 5.5, CZ + 300).rotation.y = 0; y += 11; }
    for (const [x, z, c] of [[190, CZ + 250, 0xf4efe6], [204, CZ + 262, 0xc8372d], [-330, CZ + 210, 0xf4efe6]]) { const d = box(9, 9, 9, c, x, TY + 4.5, z); d.rotation.y = rr(0, 1.5); } }
  // loose things: marbles, pawns, counters, a spinning top
  for (const [x, z, c] of [[-92, CZ + 86, 0x2f6fb5], [-104, CZ + 98, 0xc8372d], [96, CZ - 92, 0x3f8f55], [-84, CZ - 108, 0xe0a92a], [262, CZ - 180, 0x8a4fa3], [-250, CZ - 210, 0x2f9c84], [150, CZ + 190, 0xd63a2f]]) sph(4, P(c, 120), x, TY + 4, z);
  for (const [x, z, c] of [[-190, CZ - 250, 0xc8372d], [-176, CZ - 238, 0x2f6fb5], [86, CZ - 210, 0x3f8f55], [-116, CZ - 122, 0xe0a92a], [200, CZ + 96, 0x8a4fa3]]) { cyl(1.6, 3.4, 8, c, x, TY + 4, z, 14); sph(2.4, c, x, TY + 9.4, z); }
  for (let k = 0; k < 18; k++) { const a = rr(0, 6.28), r = rr(190, 400), x = Math.cos(a) * r, z = CZ + Math.sin(a) * r; if (Math.abs(x) < 60 || Math.abs(z - CZ) < 60) continue; cyl(5, 5, 1.3, [0xc8372d, 0x2f6fb5, 0xf4efe6, 0x2a2a2a, 0x3f8f55][k % 5], x, TY + 0.7, z, 20); }
  { const t = cyl(0.01, 9, 12, 0xc8372d, -260, TY + 6.5, CZ + 110, 20); t.rotation.z = 0.5; cyl(1, 1, 12, 0x6b4a34, -264, TY + 12, CZ + 110, 8).rotation.z = 0.5; }

  const MUG = corner(1, 1, 170), steam = []; for (let k = 0; k < 5; k++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xffffff, transparent: true, opacity: 0.2, depthWrite: false })); m.userData.ph = k / 5; moving.add(m); steam.push(m); }
  sp.merge(stat); sp.teeG.forEach(g => sp.merge(g));
  sp.light({ hemi: [0xc9d0d6, 0x6f6252, 0.5], key: { color: 0xffdcaa, int: 0.7, pos: [-90, 760, 110], box: 520, far: 2200 }, fills: [[0xaebcc8, 0.2, [0, 300, -900]], [0xffb070, 0.12, [-900, 200, 0]]] });

  /* ---------- the game ---------- */
  let side = 12.8;
  function setSide(m) { side = m; for (const s of spots) { s.plate.scale.set(m, 1, m); s.rim.scale.set(m + 1.2, 1, m + 1.2); } sp.aim(sp.ring.visible ? aimed : null, m * 0.82); sp.shadows(); }
  let aimed = 4;
  function aim(i) { aimed = i; sp.aim(i, side * 0.82, 0.6); }
  function show(own) { for (let i = 0; i < 9; i++) { const s = spots[i], o = own[i]; if (o !== s.own) { s.pegs.forEach((p, k) => { p.visible = k === o; }); s.plate.material = o >= 0 ? sockOn[o] : sockM; s.own = o; s.t = 0; } } sp.shadows(); }
  function claim(i, p) { spots[i].t = 0; sway = 1; sp.pop(i, PCOL[p], { y: 6, dust: null }); sp.pop(i, 0xfff3c4, { y: 10, dust: null, size: 1.4 }); }
  let win = null;
  function finish(line, winner) { win = line ? { line, c: PCOL[winner], t: 0 } : null; if (line) for (const i of line) sp.pop(i, 0xffe9a8, { y: 12, dust: null, size: 3 }); }
  function animate(clock, dt) {
    let moved = false;
    for (const s of spots) if (s.t < 1) { s.t = Math.min(1, s.t + dt * 3.2); const k = s.t, e = 1 - Math.pow(1 - k, 3), b = 1 + 0.25 * Math.sin(k * Math.PI); for (const p of s.pegs) if (p.visible) p.scale.set(b, e * (1 + 0.12 * Math.sin(k * 9) * (1 - k)), b); moved = true; }
    if (win) { win.t += dt; for (const i of win.line) { const p = spots[i].pegs.find(q => q.visible); if (p) p.position.y = 0.3 + Math.abs(Math.sin(win.t * 5 + i)) * 4; } moved = true; }
    else for (const s of spots) for (const p of s.pegs) p.position.y = 0.3;
    if (moved) sp.shadows();
    // the room: rain down the panes, the fire, the pendulum, the fish, the cat, steam, the lamp settling after a claim
    rainT[0].offset.y = clock * 0.035; rainT[1].offset.y = clock * 0.11; pend.rotation.z = Math.sin(clock * 3.1) * 0.13;
    fire.flames.forEach((f, k) => { const v = 0.75 + 0.3 * Math.sin(clock * (9 + k * 2.3) + k) + 0.15 * Math.sin(clock * 23 + k * 4); f.scale.set(1, v, 1); f.position.y = FLY + 30 + (120 - k * 8) * v / 2; });
    const fl = 0.8 + 0.14 * Math.sin(clock * 11) + 0.1 * Math.sin(clock * 27.3); fire.light.intensity = 0.9 * fl; fire.glow.material.opacity = 0.5 * fl;
    fish.forEach((f, k) => { const a = clock * (0.7 + k * 0.25) + f.userData.ph, c = f.userData.c; f.position.set(c[0] + Math.cos(a) * 30, c[1] + Math.sin(a * 1.7) * 6, c[2] + Math.sin(a) * 30); f.rotation.y = -a - Math.PI / 2; });
    cat.body.scale.y = 0.6 + 0.02 * Math.sin(clock * 1.4); cat.tail.rotation.y = Math.max(0, Math.sin(clock * 0.9)) * Math.sin(clock * 5) * 0.25;
    steam.forEach(m => { const u = (clock * 0.22 + m.userData.ph) % 1; m.position.set(MUG[0] + Math.sin(u * 6 + m.userData.ph * 9) * 3, TY + 58 + u * 80, MUG[1]); m.scale.setScalar(22 + u * 44); m.material.opacity = 0.22 * Math.sin(u * Math.PI); });
    sway = Math.max(0, sway - dt * 0.35); lamp.rotation.z = Math.sin(clock * 2.6) * 0.035 * sway; lamp.rotation.x = Math.cos(clock * 2.1) * 0.02 * sway;
    sp.tick(dt);
  }
  function setPlayers() { /* every tee is always dressed */ }
  return sp.world({ setPlayers, setSide, show, claim, aim, finish, animate, wide: { pos: [-250, 205, 190], look: [10, BY + 6, CZ - 10] } });
}
