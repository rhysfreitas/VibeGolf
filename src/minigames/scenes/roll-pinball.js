// On a Roll: the pinball table (global THREE). A second look for the same game (Rhys, 18 December 2026; grey-box
// book 2, tools/minigames/on-a-roll/greybox2/scene.html?s=pinball, which this is ported from: keep the tee view at
// least as good as tools/minigames/on-a-roll/out/greybox-tee-pinball.png). A table the size of a town at night in an
// arcade: the pit is a sunken bowl in the playfield, the big ball a pinball 28 m across, the banks steel aprons, the
// wall a rubber rail under a neon tube, the rings posts with lamps. Round it: pop bumpers, top lanes and the backbox
// behind the far ledge, a ramp and a spinner on the right, ROLL targets on the left, slingshots, flippers and the
// apron behind your ledge. The pinball is chrome "but not so reflective" (his pick): a satin finish that takes a soft
// picture of the table, with faint scuffs so you can see it roll.
// The rules place everything the ball meets (roll-stage.js draws it from roll-logic.js); nothing here changes play.

import { createRollStage } from './roll-stage.js';
import { MID, FAR, R, RINGS, DROP, field, heightAt, sdf, pastRim, bankOf, centreAt } from '../roll-logic.js';

export function createPinballTable(container) {
  const T = createRollStage(container, { fog: [0x1a0f33, 520, 2300], seed: 41, blob: [0x05040c, 0.42], track: null, ringBurst: 0xffc46a });
  const { st, root, rnd, sm, BM, add, addB, box, cyl, sph, boxB, sphB, glow, glowPt, wp } = T;
  T.dome(0x04030b, 0x150a2e, 0x4a1f6a);
  T.lights(0xa9b2ff, 0x34205a, 0.66, 0xfff3e2, 0.9);
  const canvasTex = (w, hh, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; draw(c.getContext('2d'), w, hh); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = st.renderer.capabilities.getMaxAnisotropy(); return t; };
  const lin = (r, g, b) => new THREE.Color(r / 255, g / 255, b / 255).convertSRGBToLinear();   // a colour as it should look on screen

  /* ---------- the playfield, painted once: wedges and rays, the steel aprons, arrow inserts from ring to ring ---------- */
  const RX = 126, RD = 114, CW = 1024, CH = Math.round(CW * RD / RX), APRON = [26, 22, 40];
  const play = canvasTex(CW, CH, (g, w, hh) => {
    const img = g.createImageData(w, hh), dt = img.data;
    for (let py = 0; py < hh; py++) for (let px = 0; px < w; px++) {
      const x = -RX + (px + 0.5) / w * 2 * RX, d = MID - RD + (py + 0.5) / hh * 2 * RD, e = sdf(x, d); let c;
      if (e <= 0) {
        const a = Math.atan2(d - MID, x) + Math.PI, rr = Math.hypot(x, d - MID), wd = a / (Math.PI / 10), fr = wd % 1;
        c = Math.floor(wd) % 2 ? [44, 66, 186] : [70, 48, 170];
        if (fr < 0.05 || fr > 0.95) c = [240, 226, 170];                       // cream rays from the middle
        else if (Math.abs((rr % 26) - 13) < 0.45) c = [c[0] + 40, c[1] + 44, c[2] + 40];
        if (rr < 9) c = [250, 214, 90];
        if (e > -2.4) c = [250, 214, 90]; if (e > -0.8) c = [24, 22, 36];
      } else {
        const u = e / bankOf(x, d)[0];
        if (u < 1) { const t = Math.atan2(d - MID, x * 0.8) + Math.PI; c = Math.floor(t / (Math.PI / 40)) % 2 ? [188, 198, 218] : [160, 172, 198]; if (u > 0.40 && u < 0.50) c = [220, 46, 66]; if (u > 0.93) c = [246, 248, 252]; }
        else c = APRON;
      }
      const k = (py * w + px) * 4; dt[k] = c[0]; dt[k + 1] = c[1]; dt[k + 2] = c[2]; dt[k + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const cx = x => (x + RX) / (2 * RX) * w, cy = d => (d - (MID - RD)) / (2 * RD) * hh, sc = w / (2 * RX), INS = ['#ffd24a', '#ff8a3c', '#f4f4ff', '#58e0ff'];
    for (let k = 0; k < RINGS.length - 1; k++) {
      const a = RINGS[k], b = RINGS[k + 1], dx = b.x - a.x, dd = b.d - a.d, l = Math.hypot(dx, dd), ux = dx / l, ud = dd / l;
      for (let s = 21; s < l - 19; s += 9) {
        g.save(); g.translate(cx(a.x + ux * s), cy(a.d + ud * s)); g.rotate(Math.atan2(ud, ux)); g.beginPath(); g.moveTo(3.2 * sc, 0); g.lineTo(-2.4 * sc, 2.6 * sc); g.lineTo(-2.4 * sc, -2.6 * sc); g.closePath();
        g.fillStyle = INS[k % 4]; g.fill(); g.lineWidth = 0.5 * sc; g.strokeStyle = '#14122a'; g.stroke(); g.restore();
      }
    }
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; g.beginPath(); g.arc(cx(20 * Math.cos(a)), cy(MID + 20 * Math.sin(a)), 2.2 * sc, 0, 6.283); g.fillStyle = INS[i % 4]; g.fill(); g.lineWidth = 0.5 * sc; g.strokeStyle = '#14122a'; g.stroke(); }
  });
  play.flipY = false; play.needsUpdate = true;
  // the table beyond the wall: dark swirls, flat by the pit so the two sheets meet without a seam
  const C0 = lin(30, 20, 70), C1 = lin(46, 26, 94), C2 = lin(128, 34, 122), CA = lin(...APRON);
  T.ground((c, x, d, e, u, sl, pr) => {
    const v = Math.sin(x * 0.021 + d * 0.013) + Math.sin(x * 0.011 - d * 0.019);
    c.copy(C0).lerp(C1, sm((v + 0.5) / 0.5)).lerp(C2, sm((v - 0.55) / 0.5)); c.lerp(CA, 1 - sm((pr - 14) / 22));
  }, { far: 0x0d0822, pit: { map: play, uv: (x, d) => [(x + RX) / (2 * RX), (d - (MID - RD)) / (2 * RD)], edge: 6 } });

  /* ---------- the rail: a black base, a white rubber band, a neon tube, a star post every few pieces; a chrome kerb at the ledges ---------- */
  const NEON = [0xff3fb4, 0x35e0ff];
  T.wall(240, ({ cx, cd, g, top, low, l, ry, i }) => {
    const neon = NEON[cx < 0 ? 0 : 1];
    if (low) { box(l + 0.4, top + 0.6, 3, 0xc9d2e4, cx, g + (top + 0.6) / 2 - 0.6, -cd, ry); boxB(l + 0.4, 0.22, 0.5, neon, cx, g + top + 0.1, -cd, ry); return; }
    box(l + 0.4, top * 0.5 + 0.6, 2.2, 0x1d1d26, cx, g + top * 0.25 - 0.3, -cd, ry);
    box(l + 0.6, top * 0.42, 3.4, 0xf3f1ea, cx, g + top * 0.71, -cd, ry);
    boxB(l + 0.4, 0.5, 0.9, neon, cx, g + top + 0.3, -cd, ry);
    if (i % 6 === 0) { cyl(1.5, 1.8, top + 3, 0xe0303a, cx, g + (top + 3) / 2 - 0.4, -cd, 8); sphB(1.1, 0xfff2b0, cx, g + top + 3.4, -cd); glowPt(cx, g + top + 3.4, -cd, 9, 0xffd27a, 0.45); }
  });
  T.ledges({ deck: 0xd9a531, seam: 0x8a6a1c, post: 0xc8ced9 }, (x, y, z) => { sphB(0.66, 0xfff2b0, x, y + 0.6, z); glowPt(x, y + 0.6, z, 3.2, 0xffd27a, 0.5); },
    (td, s) => { for (let i = 0; i < 26; i++) box(11, 14, 5, i % 2 ? 0xc9d2e4 : 0xaab6cc, -140 + i * 11.2, -11, -(td + s * 7.5)); });
  const bulb = (c, s) => (x, y, z, par) => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.55 * s, 10, 8), BM(c, { fog: false })); o.position.set(x, y + 2.7 + 0.5 * s, z); par.add(o); return { o, gl: glow(x, y + 2.7 + 0.5 * s, z, 7 * s, c, 0.5, par) }; };
  T.rings({
    stone: (x, y, d) => { cyl(0.75, 0.9, 2.6, 0xe0303a, x, y + 1.3, -d, 8); cyl(1.05, 1.05, 0.5, 0xf3f1ea, x, y + 1.5, -d, 10); },
    dark: 0x8d97c9, next: 0x58e0ff, lit: 0xffa63d, litMark: bulb(0xffc46a, 1.5), nextMark: bulb(0x7fe9ff, 1.1),
  });

  /* ---------- the table round the pit ---------- */
  function bumper(x, d, col) {
    const y = heightAt(x, d); cyl(27, 29, 3, 0x23232b, x, y + 1.5, -d, 28); cyl(19, 21, 20, 0xf2f2f5, x, y + 13, -d, 28);
    addB(new THREE.CylinderGeometry(19.3, 19.3, 7, 28, 1, true), 0xfff1b8, x, y + 14, -d);
    cyl(31, 27, 3, 0x23232b, x, y + 24.5, -d, 28); cyl(33, 31, 6, col, x, y + 29, -d, 28); addB(new THREE.CylinderGeometry(21, 21, 0.6, 5), 0xffffff, x, y + 32.3, -d, 0.3);
    glowPt(x, y + 15, -d, 95, col, 0.32);
  }
  // behind the far ledge: the bumpers, the top lanes, the backbox and its marquee
  bumper(-138, FAR + 98, 0xe5343f); bumper(140, FAR + 80, 0xf0c22e); bumper(8, FAR + 290, 0x35c8ff);
  [-96, -32, 32, 96].forEach((x, i) => { const d = FAR + 440; cyl(5, 6, 30, 0xc9d2e4, x, 15, -d, 12); sphB(5.5, [0xff3fb4, 0x35e0ff, 0xffd24a, 0xff8a3c][i], x, 33, -d); glowPt(x, 33, -d, 46, 0xffffff, 0.3); });
  {
    const d = FAR + 600, t = canvasTex(1024, 478, (q, w, hh) => {
      const k = w / 1800, gr = q.createLinearGradient(0, 0, 0, hh); gr.addColorStop(0, '#12082a'); gr.addColorStop(1, '#3a1466'); q.fillStyle = gr; q.fillRect(0, 0, w, hh); q.scale(k, k);
      for (let i = 0; i < 160; i++) { q.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.6})`; q.fillRect(rnd() * 1800, rnd() * 560, 3, 3); }
      q.fillStyle = '#c9d2e4'; q.beginPath(); q.arc(1380, 300, 190, 0, 6.283); q.fill(); q.fillStyle = '#eef2fa'; q.beginPath(); q.arc(1320, 240, 70, 0, 6.283); q.fill();
      q.strokeStyle = '#ff3fb4'; q.lineWidth = 16; q.beginPath(); q.arc(1380, 300, 300, 2.2, 5.2); q.stroke(); q.strokeStyle = '#35e0ff'; q.beginPath(); q.arc(1380, 300, 340, 2.4, 5.0); q.stroke();
      q.fillStyle = '#ffd24a'; q.font = 'bold 132px Arial, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('ON  A  ROLL', 900, 728); q.strokeStyle = '#ff8a3c'; q.lineWidth = 4; q.strokeText('ON  A  ROLL', 900, 728);
      for (let i = 0; i < 60; i++) { q.fillStyle = i % 2 ? '#fff2b0' : '#ff8a3c'; q.beginPath(); q.arc(15 + i * 30, 825, 8, 0, 6.283); q.fill(); q.beginPath(); q.arc(15 + i * 30, 640, 8, 0, 6.283); q.fill(); }
    });
    add(new THREE.PlaneGeometry(900, 420), BM(0xffffff, { map: t, fog: false }), 0, 230, -d, 0, false);
    box(940, 22, 40, 0x15101f, 0, 10, -d - 20); box(30, 470, 40, 0x221733, -470, 235, -d - 20); box(30, 470, 40, 0x221733, 470, 235, -d - 20);
  }
  // a blue ramp on the right, climbing away toward the backbox
  {
    let prev = null;
    for (let i = 0; i <= 22; i++) {
      const t = i / 22, x = 176 + 70 * Math.sin(t * 1.9), d = MID + 60 + t * 330, y = 2 + 62 * sm(t);
      if (prev) {
        const dx = x - prev[0], dd = d - prev[1], dy = y - prev[2], l = Math.hypot(dx, dd), ry = Math.atan2(dd, dx), mx = (x + prev[0]) / 2, md = (d + prev[1]) / 2, my = (y + prev[2]) / 2, tilt = Math.atan2(dy, l);
        box(l + 1, 1, 16, 0x4aa6ff, mx, my, -md, ry).rotation.z = tilt;
        for (const s of [-8, 8]) box(l + 1, 0.9, 0.9, 0xdfe6f2, mx + Math.sin(ry) * s, my + 5, -(md + Math.cos(ry) * s), ry).rotation.z = tilt;
        if (i % 4 === 0) cyl(0.9, 0.9, my, 0xdfe6f2, mx, my / 2, -md, 6);
      }
      prev = [x, d, y];
    }
  }
  // R O L L: four standup targets on the left, their letters on one sheet
  {
    const t = canvasTex(512, 128, (q, w, hh) => { q.fillStyle = '#f6d23e'; q.fillRect(0, 0, w, hh); q.fillStyle = '#23232b'; q.font = 'bold 104px Arial, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; 'ROLL'.split('').forEach((ch, i) => q.fillText(ch, 64 + i * 128, 68)); });
    const mat = BM(0xffffff, { map: t, fog: false });
    for (let i = 0; i < 4; i++) {
      const x = -172 - i * 7, d = MID + 96 + i * 34, y = heightAt(x, d), ry = 0.62; box(26, 30, 5, 0xf0c22e, x, y + 15, -d, ry); box(30, 3, 9, 0x23232b, x, y + 1.5, -d, ry);
      const g = new THREE.PlaneGeometry(20, 24), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / 4);
      add(g, mat, x + Math.sin(ry) * 2.7, y + 15, -d + Math.cos(ry) * 2.7, ry, false);
    }
  }
  // a spinner on the right
  { const x = 168, d = MID + 6, y = heightAt(x, d); for (const s of [-14, 14]) cyl(0.9, 0.9, 30, 0xdfe6f2, x, y + 15, -(d + s), 6); box(1, 1, 30, 0xdfe6f2, x, y + 30, -d); box(1.2, 18, 22, 0xe5343f, x, y + 19, -d).rotation.z = 0.5; }
  // behind your ledge: the slingshots and the flippers
  for (const s of [-1, 1]) {
    const tri = k => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(s * 92 * k, 20 * k); sh.lineTo(s * 14 * k, 96 * k); sh.closePath(); return sh; };
    add(new THREE.ExtrudeGeometry(tri(1), { depth: 3, bevelEnabled: false }).rotateX(-Math.PI / 2), 0xe5343f, s * 150, 12, 8);
    add(new THREE.ExtrudeGeometry(tri(1.06), { depth: 9, bevelEnabled: false }).rotateX(-Math.PI / 2), 0xf3f1ea, s * 147, 2, 11);
    for (const [px, pz] of [[0, 0], [92, 20], [14, 96]]) { cyl(4, 4, 18, 0xe0303a, s * (150 + px), 9, 8 - pz, 10); sphB(3, 0xfff2b0, s * (150 + px), 19.5, 8 - pz); }
    // a flipper: its pivot out wide, its tip toward the middle
    const f = k => { const sh = new THREE.Shape(); sh.absarc(0, 0, 11 * k, Math.PI / 2, -Math.PI / 2, false); sh.absarc(80, 0, 5 * k, -Math.PI / 2, Math.PI / 2, false); sh.closePath(); return sh; }, an = s > 0 ? Math.PI - 0.6 : 0.6;
    add(new THREE.ExtrudeGeometry(f(1), { depth: 10, bevelEnabled: false }).rotateX(-Math.PI / 2), 0xf6f6f8, s * 112, 1, 62, -an);
    add(new THREE.ExtrudeGeometry(f(1.18), { depth: 5, bevelEnabled: false }).rotateX(-Math.PI / 2), 0xe0303a, s * 112, 3.5, 62, -an);
    cyl(5, 5, 13, 0xc9d2e4, s * 112, 6.5, 62, 12);
  }
  // the apron behind your ledge (seen from the far one): two cards, a neon line, the start button
  {
    const d = -300; box(1000, 90, 30, 0x241a38, 0, 45, -d);
    const t = canvasTex(1024, 128, (q, w, hh) => { q.fillStyle = '#f3ead2'; q.fillRect(0, 0, w, hh); ['HOW TO PLAY', 'ONE BALL'].forEach((head, i) => { const x0 = i * 512; q.fillStyle = '#c0392b'; q.font = 'bold 36px Arial, sans-serif'; q.textAlign = 'center'; q.fillText(head, x0 + 256, 42); q.fillStyle = '#3a3340'; for (let k = 0; k < 4; k++) q.fillRect(x0 + 40, 60 + k * 16, 432 - (k % 2) * 80, 6); }); });
    const mat = BM(0xffffff, { map: t, fog: false, side: THREE.DoubleSide });
    [-250, 250].forEach((x, i) => { const g = new THREE.PlaneGeometry(190, 50), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / 2); add(g, mat, x, 36, -d - 15.6, Math.PI, false); });
    boxB(1000, 2.2, 2.2, 0xff3fb4, 0, 66, -d - 16); boxB(1000, 2.2, 2.2, 0x35e0ff, 0, 8, -d - 16);
    addB(new THREE.CylinderGeometry(16, 16, 6, 24).rotateX(Math.PI / 2), 0xe5343f, 0, 36, -d - 17); glowPt(0, 36, -d - 22, 90, 0xff5060, 0.4);
  }
  // lamps dotted over the table, the cabinet's side rails, and the room beyond: the glow of other machines
  const LAMP = [0xfff2b0, 0xff8a3c, 0x58e0ff, 0xff3fb4];
  for (let i = 0; i < 46; i++) {
    const a = rnd() * 6.283, rr = 170 + rnd() * 230, x = rr * Math.sin(a) * 1.2, d = MID + rr * Math.cos(a); if (pastRim(x, d) < 14 || (Math.abs(x) < 60 && (d < 40 || d > FAR - 40))) continue;
    const y = heightAt(x, d); cyl(2.2, 2.6, 1.2, 0x23232b, x, y + 0.6, -d, 10); sphB(1.9, LAMP[i % 4], x, y + 1.9, -d); glowPt(x, y + 2, -d, 16, LAMP[i % 4], 0.4);
  }
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + 0.1; glowPt(1900 * Math.sin(a), 60 + rnd() * 160, -(MID + 1900 * Math.cos(a)), 380 + rnd() * 260, [0xff3fb4, 0x35e0ff, 0xffd24a, 0x8a5bff][i % 4], 0.22); }
  for (const s of [-1, 1]) { box(26, 120, 1500, 0x3a2416, s * 520, 40, -MID); box(30, 8, 1500, 0xc9d2e4, s * 520, 104, -MID); }

  /* ---------- the pinball: satin chrome with a soft picture of the table in it, scuffed so its roll shows ---------- */
  const scuff = canvasTex(512, 256, (q, w, hh) => {
    q.fillStyle = '#f2f4f8'; q.fillRect(0, 0, w, hh);
    for (let i = 0; i < 46; i++) { const x = rnd() * w, y = hh * (0.12 + rnd() * 0.76), r = 10 + rnd() * 34, gr = q.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(120,128,146,${0.10 + rnd() * 0.14})`); gr.addColorStop(1, 'rgba(120,128,146,0)'); q.fillStyle = gr; for (const ox of [-w, 0, w]) q.fillRect(x + ox - r, y - r, r * 2, r * 2); }
    q.lineCap = 'round'; for (let i = 0; i < 70; i++) { const x = rnd() * w, y = rnd() * hh, a = rnd() * 6.283, l = 8 + rnd() * 40; q.strokeStyle = `rgba(${rnd() < 0.5 ? '70,76,92' : '255,255,255'},${0.12 + rnd() * 0.2})`; q.lineWidth = 0.6 + rnd() * 1.2; q.beginPath(); q.moveTo(x, y); q.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.5); q.stroke(); }
  });
  scuff.wrapS = THREE.RepeatWrapping;
  const pin = new THREE.Mesh(new THREE.SphereGeometry(R, 56, 36), new THREE.MeshStandardMaterial({ color: 0xc9d0dc, metalness: 1, roughness: 0.3, envMapIntensity: 1.15, map: scuff }));
  const qa = new THREE.Quaternion(), ax = new THREE.Vector3();
  T.setBall(pin, { roll(dx, dd, m) { ax.set(-dd, 0, -dx).normalize(); qa.setFromAxisAngle(ax, m / R); pin.quaternion.premultiply(qa); } });
  // its picture of the table is taken once for each ledge, from the middle of the pit (a soft one: it needn't follow the ball)
  const env = [];
  T.seatHooks.push(k => {
    if (!env[k]) { const crt = new THREE.WebGLCubeRenderTarget(st.coarse ? 128 : 256), cc = new THREE.CubeCamera(2, 6000, crt), v = wp(RINGS[0].x, centreAt(RINGS[0].x, RINGS[0].d), RINGS[0].d); T.hide(true); cc.position.copy(v); cc.update(st.renderer, st.scene); T.hide(false); env[k] = crt.texture; }
    pin.material.envMap = env[k]; pin.material.needsUpdate = true;
  });

  /* ---------- a landing fires a kicker under the playfield; a hit rings off the steel ---------- */
  function land(x, d, kind) { const v = wp(x, heightAt(x, d) + 0.8, d); st.burst(v.x, v.y, v.z, kind === 'miss' ? 0x9aa3d0 : 0x7fe9ff, kind === 'miss' ? 1.1 : 1.8, kind === 'miss' ? 6 : 11); }
  function thud(x, y, d) { const v = wp(x, y, d); st.burst(v.x, v.y, v.z, 0xfff2b0, 3.4, 16); }
  return T.finish({ land, thud, mapLook: { banks: ['#6f7896', '#8a93b3', '#a8b0cc'], field: '#3d43b4', ball: '#e4e8f0', edge: '#1b1d2e', dim: '#aab2dd' } });
}
