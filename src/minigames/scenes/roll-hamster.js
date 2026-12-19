// On a Roll: the hamster's tank (global THREE). A third look for the same game (Rhys, 18 December 2026; grey-box
// book 2, tools/minigames/on-a-roll/greybox2/scene.html?s=hamster, which this is ported from: keep the tee view at
// least as good as tools/minigames/on-a-roll/out/greybox-tee-hamster.png). A hollow in the deep bedding of a giant
// tank on a sunny day, about 155 times life size: the big ball is a clear hamster ball with the hamster running in
// it, the floor and banks wood shavings, the wall a palisade of round sticks, the rings sunflower seeds (carrot tips on
// the lit one, blueberries on the next). Round it: the wheel, the water bottle, the food bowl, tubes up to a lookout
// pod, hideouts, broccoli for trees; through the glass a bookshelf and a door one way, the window the other.
// He stays upright and faces the way he is going while the shell turns round him; a hit in flight tumbles him once
// round the inside and he runs on (Rhys's pick).
// The rules place everything the ball meets (roll-stage.js draws it from roll-logic.js); nothing here changes play.

import { createRollStage } from './roll-stage.js';
import { MID, FAR, R, DROP, field, heightAt, pastRim } from '../roll-logic.js';

export function createHamsterTank(container) {
  const T = createRollStage(container, { fog: [0xefe2c8, 700, 3000], seed: 41, blob: [0x5a4426, 0.3], track: 0xcbb07a, aimEdge: 0x3a2a10, ringBurst: 0xff8a2a });
  const { st, root, rnd, sm, BM, add, addB, box, cyl, sph, boxB, sphB, wp } = T;
  T.dome(0xf6efe0, 0xeadfc8, 0xdccba8);
  T.lights(0xfff6e6, 0xbfa06c, 0.8, 0xfff0d2, 0.92);

  /* ---------- wood shavings: curls a few metres long at this scale, on a tile 17 m across ---------- */
  const shav = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d'); g.fillStyle = '#f1f1f1'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) {
      const x = rnd() * 512, y = rnd() * 512, a = rnd() * 6.283, l = 8 + rnd() * 20, k = rnd(); g.lineWidth = 1.4 + rnd() * 2.2; g.lineCap = 'round';
      g.strokeStyle = k < 0.6 ? `rgba(255,255,255,${0.4 + rnd() * 0.45})` : `rgba(140,112,76,${0.16 + rnd() * 0.16})`;
      for (const [ox, oy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a) * l * 0.5 + Math.sin(a) * l * 0.35, y + oy + Math.sin(a) * l * 0.5 - Math.cos(a) * l * 0.35, x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); }
    }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = st.renderer.capabilities.getMaxAnisotropy(); return t;
  })();
  const hi = new THREE.Color(0xfff6dc), lo = new THREE.Color(0xd9c391), B0 = new THREE.Color(0xdcc48e), B1 = new THREE.Color(0xb9975c);
  const farMap = shav.clone(); farMap.repeat.set(494, 494); farMap.needsUpdate = true;
  T.ground((c, x, d, e, u, sl, pr) => {
    if (e <= 0) { const f = field(x, d) + DROP; c.setHex(0xf2e4bd); c.lerp(f > 0 ? hi : lo, Math.min(1, Math.abs(f) / 3.2) * 0.8); }
    else if (pr < 0) c.copy(B0).lerp(B1, Math.min(1, u * 1.1));
    else { c.setHex(0xe6d2a2); c.lerp(B1, sm((sl - 0.12) / 0.5) * 0.75); c.offsetHSL(0, 0, 0.025 * Math.sin(x * 0.07) * Math.sin(d * 0.05)); }
  }, { map: shav, uv: (x, d) => [x / 17, d / 17], far: 0xe6d2a2, farMap });

  /* ---------- the wall: a palisade of round sticks (a bendy log bridge stood on edge), low in front of the ledges ---------- */
  const WOOD = [0xc79a5e, 0xb5874c, 0xd6ad72, 0xa97a43];
  T.wall(380, ({ cx, cd, g, top, low, l, i }) => { const hh = top + (low ? 0.15 : 0.9) * rnd() + 0.6, r = l / 2 + 0.12; cyl(r * 0.92, r, hh, WOOD[i % 4], cx, g + hh / 2 - 0.6, -cd, 8); });
  T.ledges({ deck: 0xc79a5e, seam: 0x8a6436, post: 0xa97a43 }, (x, y, z) => { add(new THREE.ConeGeometry(0.9, 1.9, 3), 0xe0483a, x + 0.9, y - 0.4, z, 0, false).rotation.z = -Math.PI / 2; },
    (td, s) => { for (let i = 0; i < 44; i++) { const hh = 13 + rnd() * 3; cyl(3.2, 3.2, hh, WOOD[i % 4], -140 + i * 6.5, -hh / 2 - 4.5, -(td + s * 6.4), 9); } });
  // rings: sunflower seeds stood round each one; carrot tips mark the lit one, blueberries the next
  T.rings({
    stone: (x, y, d, a, i) => { const m = sph(1.15, i % 2 ? 0x3a3733 : 0x4a4640, x, y + 1.3, -d, 0.55, 1.25, 0.9); m.rotation.y = -a; m.rotation.z = ((i % 3) - 1) * 0.12; sph(1.16, 0xe9e2d0, x, y + 1.3, -d, 0.2, 1.2, 0.92).rotation.y = -a; },
    dark: 0x9a7d4c, next: 0x2f66e0, lit: 0xff6a14,
    litMark: (x, y, z, par) => { const o = new THREE.Group(); o.position.set(x, y + 2.2, z); par.add(o);
      const c = new THREE.Mesh(new THREE.ConeGeometry(1.5, 4.4, 10), new THREE.MeshLambertMaterial({ color: 0xf08a24 })); c.position.y = 2.2; o.add(c);
      const t = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.6, 6), new THREE.MeshLambertMaterial({ color: 0x3f9a3a })); t.position.y = 5.0; o.add(t); return { o, gl: null }; },
    nextMark: (x, y, z, par) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1.35, 12, 8), new THREE.MeshLambertMaterial({ color: 0x3d5fc4 })); m.position.set(x, y + 3.7, z); par.add(m); },
  });

  /* ---------- the tank round the hollow ---------- */
  const broccoli = (x, d, s = 1) => { const y = heightAt(x, d); cyl(1.0 * s, 1.5 * s, 6 * s, 0xb9d08a, x, y + 3 * s, -d, 8); for (const [ox, oy, oz, r] of [[0, 8, 0, 3.6], [-2.6, 6.6, 0.8, 2.7], [2.4, 6.9, -0.6, 2.9], [0.4, 6.8, 2.4, 2.6], [-0.3, 6.7, -2.5, 2.5]]) add(new THREE.IcosahedronGeometry(r * s, 1), 0x3f8f3f, x + ox * s, y + oy * s, -d + oz * s); };
  const seed = (x, d, i, up = 0.5) => { sph(1.3, i % 3 ? 0x3a3733 : 0xd9d2c0, x, heightAt(x, d) + up, -d, 0.6, 0.42, 1.25).rotation.y = rnd() * 6; };
  for (let i = 0; i < 70; i++) { const a = rnd() * 6.283, rr = 150 + rnd() * 200, x = rr * Math.sin(a) * 1.25, d = MID + rr * Math.cos(a); if (pastRim(x, d) < 12 || (Math.abs(x) < 60 && (d < 40 || d > FAR - 40))) continue; seed(x, d, i); }
  for (const [x, d, s] of [[-150, FAR - 40, 1.2], [-176, FAR + 6, 1.5], [-205, FAR - 70, 1.3], [158, FAR - 6, 1.3], [196, FAR - 52, 1.6], [-128, FAR + 60, 1.0], [-150, 44, 1.3], [-190, 8, 1.6], [150, 30, 1.2], [188, 70, 1.5], [215, 20, 1.2], [-230, MID - 10, 1.7], [240, MID + 40, 1.6]]) broccoli(x, d, s);
  const clear = (c, op, q = {}) => new THREE.MeshLambertMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, ...q });
  // the wheel, left of the far ledge (it turns)
  let wheel = null;
  {
    const x = -152, d = FAR + 74, y = heightAt(x, d), ry = 0.75, g = new THREE.Group(); g.position.set(x, y + 20, -d); g.rotation.y = ry; g.userData.keep = true; root.add(g);
    wheel = new THREE.Group(); wheel.userData.keep = true; g.add(wheel);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(17, 17, 9, 36, 1, true).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x2aa7b8, side: THREE.DoubleSide })); rim.castShadow = true; wheel.add(rim);
    const back = new THREE.Mesh(new THREE.CircleGeometry(17, 36), clear(0xbfe8ee, 0.6, { side: THREE.DoubleSide })); back.position.z = -4.5; wheel.add(back);
    for (let i = 0; i < 3; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(33, 1.2, 0.8), rim.material); sp.rotation.z = i * Math.PI / 3; sp.position.z = -4.3; wheel.add(sp); }
    T.into(g); box(2.2, 26, 2.2, 0xe9e4da, -7, -9, -7).rotation.z = -0.3; box(2.2, 26, 2.2, 0xe9e4da, 7, -9, -7).rotation.z = 0.3; box(30, 2, 12, 0xe9e4da, 0, -20.5, -6); T.into(null); st.merge(g);
  }
  // the food bowl with a heap of seeds, right of the far ledge; a hideout beyond it and one behind your ledge
  { const x = 118, d = FAR + 86, y = heightAt(x, d); cyl(17, 13, 7, 0x3f6fc8, x, y + 3.5, -d, 28); cyl(15.4, 15.4, 0.6, 0x2c2a26, x, y + 7.1, -d, 28); sph(13, 0xb7a27a, x, y + 6.4, -d, 1, 0.34, 1); for (let i = 0; i < 14; i++) sph(1.3, i % 3 ? 0x3a3733 : 0xd9d2c0, x + (rnd() - 0.5) * 18, y + 9.5 + rnd() * 1.5, -d + (rnd() - 0.5) * 18, 0.6, 0.42, 1.25).rotation.y = rnd() * 6; }
  const hideout = (x, d, ry) => {
    const y = heightAt(x, d); box(34, 20, 26, 0xd6ad72, x, y + 10, -d, ry); add(new THREE.CylinderGeometry(0.1, 26, 12, 4, 1).rotateY(Math.PI / 4), 0xb5874c, x, y + 26, -d, ry).scale.set(1.05, 1, 0.82);
    addB(new THREE.CircleGeometry(6.4, 20), 0x2a1d12, x - 17.3 * Math.cos(ry), y + 7, -d + 17.3 * Math.sin(ry), ry - Math.PI / 2);   // the door, on the end that faces the pit
  };
  hideout(214, FAR + 36, -0.5); hideout(120, -70, 0.4 + Math.PI);
  // tubes: a yellow and orange run along the right side, up to a blue lookout pod
  {
    for (let i = 0; i < 7; i++) { const d = MID + 70 + i * 22, y = heightAt(176, d) + 5.4; add(new THREE.CylinderGeometry(4.8, 4.8, 21, 16).rotateX(Math.PI / 2), [0xf4c430, 0xf08a24][i % 2], 176, y, -d); add(new THREE.TorusGeometry(5.1, 0.6, 6, 16), 0xe0483a, 176, y, -d + 10.5); }
    const d = MID + 70 + 7 * 22 - 6, y = heightAt(176, d); for (let i = 0; i < 4; i++) cyl(4.8, 4.8, 9, 0xf4c430, 176, y + 12 + i * 9, -d, 16);
    add(new THREE.SphereGeometry(11, 20, 14), clear(0x4a9be0, 0.6), 176, y + 52, -d, 0, false).userData.keep = true;
  }
  // a carrot, chew blocks, a hay heap, a sand bath
  { const y = heightAt(-170, MID + 150); add(new THREE.ConeGeometry(4.4, 26, 12).rotateZ(Math.PI / 2), 0xf08a24, -170, y + 4, -(MID + 150), 0.5); for (let i = 0; i < 3; i++) add(new THREE.ConeGeometry(1.6, 9, 6).rotateZ(Math.PI / 2 + 0.3 * i), 0x3f9a3a, -184 - i * 0.5, y + 5 + i * 1.5, -(MID + 144 - i * 2)); }
  for (const [x, d, c, s, r] of [[150, MID - 30, 0xe0483a, 7, 0.3], [158, MID - 21, 0x4a9be0, 7, 0.9], [153, MID - 26, 0xf4c430, 6, 0.5]]) box(s, s, s, c, x, heightAt(x, d) + s / 2 + (c === 0xf4c430 ? 7 : 0), -d, r);
  { const x = -176, d = MID - 84, y = heightAt(x, d); for (let i = 0; i < 26; i++) box(0.7, 0.7, 12 + rnd() * 10, [0xd7c36a, 0xc4b254, 0xb9a84a][i % 3], x + (rnd() - 0.5) * 18, y + 1 + rnd() * 7, -d + (rnd() - 0.5) * 18, rnd() * 3).rotation.x = (rnd() - 0.5) * 0.9; }
  { const x = -110, d = -80, y = heightAt(x, d); cyl(19, 17, 5, 0xe9e4da, x, y + 2.5, -d, 28); cyl(17.6, 17.6, 0.5, 0xfbf7ee, x, y + 5.1, -d, 28); }
  // the water bottle on the far glass
  {
    const x = -66, d = FAR + 300, g = new THREE.Group(); g.userData.keep = true; root.add(g);
    cyl(9.4, 9.4, 6, 0xe0483a, x, 37, -d, 20); cyl(5, 9, 6, 0xe0483a, x, 31, -d, 20); cyl(1.3, 1.3, 26, 0xc9d2e4, x, 19, -d + 9, 10).rotation.x = -0.75; sph(1.6, 0xdfe6f2, x, 9.6, -d + 17.6);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 8.6, 30, 20), clear(0x6fb8e8, 0.55)); w.position.set(x, 55, -d); g.add(w);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 46, 20), clear(0xbfe3f5, 0.5)); b.position.set(x, 62, -d); b.renderOrder = 1; g.add(b);
  }
  // the tank's glass and its frame, and the room through it: a bookshelf and a door behind the far ledge, the window behind yours
  {
    const GX = 400, GB = FAR + 320, GA = -320, gp = [], sp = [], quad = (list, x, d, w, ry) => { const g = new THREE.PlaneGeometry(w, 330); g.rotateY(ry); g.translate(x, 150, -d); list.push(g); };
    for (const [x, d, w, ry] of [[0, GB, GX * 2, 0], [0, GA, GX * 2, 0], [-GX, (GA + GB) / 2, GB - GA, Math.PI / 2], [GX, (GA + GB) / 2, GB - GA, Math.PI / 2]]) {
      quad(gp, x, d, w, ry); for (let i = 0; i < 4; i++) { const k = (rnd() - 0.5) * w * 0.8; quad(sp, x + (ry ? 0 : k), d + (ry ? k : 0), w * (0.03 + 0.05 * rnd()), ry); }
      box(w + 8, 7, 7, 0x2c2a2a, x, 317, -d, ry, false); box(w + 8, 4, 5, 0x2c2a2a, x, -3, -d, ry, false);
    }
    const sheet = (list, op) => { const n = list.length, pos = new Float32Array(n * 18); list.forEach((g, i) => { const q = g.toNonIndexed().attributes.position; pos.set(q.array, i * 18); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false, fog: false, toneMapped: false })); m.userData.keep = true; m.renderOrder = 2; root.add(m); };
    sheet(gp, 0.07); sheet(sp, 0.1);
    for (const sx of [-1, 1]) for (const d of [GA, GB]) box(5, 330, 5, 0x2c2a2a, sx * GX, 150, -d, 0, false);
    const d = FAR + 1700;
    boxB(5200, 1500, 20, 0xe9dcc2, 0, 500, -d); boxB(5200, 60, 30, 0xf7f2e6, 0, -120, -d + 20);
    boxB(1250, 30, 160, 0x8a6436, 1000, -40, -d + 90); boxB(1250, 30, 160, 0x8a6436, 1000, 330, -d + 90);
    let bx = 390; const BK = [0xc0392b, 0x2e6fb0, 0x3f9a3a, 0xe0a030, 0x7a4fa0, 0xe9e4da, 0x2c2a2a, 0xd96a8a];
    while (bx < 1600) { const w = 46 + rnd() * 60, hh = 230 + rnd() * 100; boxB(w, hh, 120, BK[Math.floor(rnd() * 8)], bx + w / 2, -25 + hh / 2, -d + 90); bx += w + 3; }
    boxB(620, 1300, 24, 0xa97a43, -900, 500, -d + 30); boxB(520, 520, 10, 0x8a6436, -900, 330, -d + 46); sphB(30, 0xd9b23c, -660, 160, -d + 60);
    const a = -1700; boxB(5200, 1500, 20, 0xe9dcc2, 0, 500, -a);
    boxB(1500, 1100, 10, 0xa9d4f5, -200, 560, -a - 16); for (const k of [-750, 0, 750]) boxB(40, 1100, 14, 0xfbf8f0, -200 + k, 560, -a - 22); for (const yy of [10, 560, 1110]) boxB(1540, 40, 14, 0xfbf8f0, -200, yy, -a - 22);
    boxB(1700, 40, 120, 0xfbf8f0, -200, -20, -a - 70); for (const k of [-1080, 680]) boxB(340, 1250, 30, 0xd9705a, k, 520, -a - 40);
    addB(new THREE.CylinderGeometry(70, 55, 110, 16), 0xc0683e, 330, 55, -a - 80); addB(new THREE.IcosahedronGeometry(120, 1), 0x3f9a3a, 330, 210, -a - 80);
  }

  /* ---------- the hamster in his ball ---------- */
  const big = new THREE.Group(), yaw = new THREE.Group(), loop = new THREE.Group(), body = new THREE.Group(); big.add(yaw); yaw.add(loop); loop.add(body);
  const GOLD = 0xdb9a4c, CREAM = 0xf8ecd6, PINK = 0xe7a79a, paws = [];
  T.into(body);
  const HM = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = add(new THREE.SphereGeometry(r, 18, 12), c, x, y - R, z, 0, false); m.scale.set(sx, sy, sz); return m; };
  HM(4.6, GOLD, 0, 5.1, -1.2, 1, 0.95, 1.5); HM(4.2, CREAM, 0, 4.2, -0.4, 0.92, 0.8, 1.35); HM(3.5, GOLD, 0, 7.0, 5.2);              // body, belly, head
  HM(2.3, CREAM, -2.1, 5.9, 6.6, 1, 0.85, 1); HM(2.3, CREAM, 2.1, 5.9, 6.6, 1, 0.85, 1);                                                // cheeks
  HM(1.3, PINK, -2.5, 10.0, 4.4, 1, 1, 0.4); HM(1.3, PINK, 2.5, 10.0, 4.4, 1, 1, 0.4);                                                  // ears
  HM(0.6, 0x1a1512, -1.7, 8.0, 8.0); HM(0.6, 0x1a1512, 1.7, 8.0, 8.0); HM(0.5, 0xe58a8a, 0, 6.9, 8.75); HM(0.8, PINK, 0, 4.4, -8.0);    // eyes, nose, tail
  T.into(null); st.merge(body);
  for (const [x, z, ph] of [[-2.6, 3.4, 0], [2.6, 3.4, Math.PI], [-2.8, -4.6, Math.PI], [2.8, -4.6, 0]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshLambertMaterial({ color: PINK })); m.scale.set(1, 0.6, 1.4); m.position.set(x, 0.9 - R, z); loop.add(m); paws.push({ m, z, ph }); }
  const shell = new THREE.Group(); big.add(shell);
  {
    const bands = new THREE.Group(); shell.add(bands); T.into(bands);
    add(new THREE.TorusGeometry(R, 0.5, 8, 56).rotateX(Math.PI / 2), 0x2aa7b8, 0, 0, 0, 0, false); add(new THREE.TorusGeometry(4.6, 0.45, 8, 28).rotateX(Math.PI / 2), 0x2aa7b8, 0, Math.sqrt(R * R - 4.6 * 4.6), 0, 0, false);
    for (const lat of [0.5, -0.5, 0.95, -0.95]) for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + (lat > 0 ? 0 : 0.3), m = add(new THREE.BoxGeometry(3.0, 0.5, 0.3), 0x1d7f8c, R * Math.cos(lat) * Math.cos(a), R * Math.sin(lat), R * Math.cos(lat) * Math.sin(a), 0, false); m.lookAt(0, 0, 0); }
    T.into(null); st.merge(bands);
    const sh = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 26), new THREE.MeshPhongMaterial({ color: 0xd8f3ff, transparent: true, opacity: 0.2, shininess: 140, specular: 0xffffff, depthWrite: false })); sh.renderOrder = 5; shell.add(sh);
    shell.rotation.set(0.5, 0.3, 0.35);
  }
  const qa = new THREE.Quaternion(), ax = new THREE.Vector3(); let head = 0, want = 0, stride = 0, run = 0, tumble = 0;
  T.setBall(big, {
    roll(dx, dd, m) { ax.set(-dd, 0, -dx).normalize(); qa.setFromAxisAngle(ax, m / R); shell.quaternion.premultiply(qa); want = Math.atan2(dx, -dd); stride += m / 2.6; run = 0.25; },
    reset() { tumble = 0; loop.rotation.x = 0; },
  });
  head = want = Math.atan2(-46, MID - 100); yaw.rotation.y = head;       // toward ring 2 at the start
  T.ticks.push((t, dt) => {
    let k = want - head; k = Math.atan2(Math.sin(k), Math.cos(k)); head += k * Math.min(1, dt * 7); yaw.rotation.y = head;
    run = Math.max(0, run - dt); const on = run > 0 ? 1 : 0;
    for (const p of paws) { p.m.position.z = p.z + on * 1.5 * Math.sin(stride + p.ph); p.m.position.y = 0.9 - R + on * 0.5 * Math.max(0, Math.cos(stride + p.ph)); }
    body.position.y = on * 0.22 * Math.abs(Math.sin(stride)) + (on ? 0 : 0.12 * Math.sin(t * 2.4));   // a scurry's bob; breathing at rest
    if (tumble > 0) { tumble = Math.max(0, tumble - dt / 0.75); const u = 1 - tumble; loop.rotation.x = -6.283 * u * u * (3 - 2 * u); if (!tumble) loop.rotation.x = 0; }
    if (wheel) wheel.rotation.z -= dt * 0.5;
  });

  /* ---------- a landing kicks up shavings; a hit in flight tumbles him once round the inside ---------- */
  function land(x, d, kind) { const v = wp(x, heightAt(x, d) + 0.6, d); st.dust(v.x, v.y, v.z, 0xf3e6c4, kind === 'miss' ? 4 : 7, 2.2, 2); }
  function thud(x, y, d) { const v = wp(x, y, d); st.burst(v.x, v.y, v.z, 0xffffff, 2.6, 12); tumble = 1; }
  return T.finish({ land, thud, mapLook: { banks: ['#b3945f', '#c5a874', '#d8c08c'], field: '#f2e6c2', ball: '#e9ad58', edge: '#1d7f8c', dim: '#8a7350' } });
}
