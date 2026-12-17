// Spot Claim: what its three scenes share (global THREE). Built on the Cannon Duel stage (shared materials, merge,
// sparks and dust). Everything a scene draws goes under `root`, which is in board space (spot-logic.js: seat 0's ball
// at the origin, the board's centre 145 yd down -z, the board 25 m below the tees); setSeat(k) turns and moves root so
// that seat k's ball is at the origin with the board straight ahead, which is where the game's camera stands. The
// lights hang off root too, so the sun stays where the scene put it whichever tee you hit from.
//
//   const sp = createSpotStage(container, { fog, background, far });
//   const h = sp.h                       the grey-boxes' helpers (box, cyl, sph, add, L, P, B ...), adding to sp.into
//   sp.group(name?)                      a new group under root that the helpers now add to (returns it)
//   sp.light({ hemi, key: { color, int, pos }, fills })
//   sp.dome(stops, r)                    a gradient sky dome: [[0, '#hex'], ..., [1, '#hex']] from the top down
//   sp.inst(geo, mat, n, each)           an instanced mesh; each(i, dummy) places instance i
//   sp.lathe(profile, scale, mat)        a lathe mesh from [[r, y], ...]
//   sp.tees(build)                       four tee groups, one a seat: build(k, group) draws seat k's tee with its
//                                        ball at the group's origin, the board down the group's -z
//   sp.ring                              the gold aim ring; sp.aim(i | null)
//   sp.pop(i, hex)                       sparks and dust on spot i
//   sp.setSeat(k), sp.view(X, Z)         board space → where it is on screen space's ground (the viewer's frame)

import { createDuelStage, tex, hash, rng } from './duel-stage.js';
import { PITCH, MID, DROP, SEAT_POS, SEAT_YAW, spotAt, toSeat } from '../spot-logic.js';

export { tex, hash, rng };
export const BY = -DROP, CZ = -MID, BW = 3 * PITCH + 10;      // the board's level, its centre's z, its width
export const hexOf = c => '#' + c.toString(16).padStart(6, '0');
// the four corners between the tees, and the yaw that turns a thing's +z toward the board's centre
export const corner = (sx, sz, r = 150) => [sx * r, CZ + sz * r];
export const face = (x, z) => Math.atan2(-x, CZ - z);
// is (x, z) clear of every tee and of the lanes the balls fly down? (scenery keeps off them)
export function clear(x, z, { tee = 40, lane = 34, board = BW / 2 + 8 } = {}) {
  if (Math.abs(x) < board && Math.abs(z - CZ) < board) return false;
  for (const [sx, sz] of SEAT_POS) if (Math.hypot(x - sx, z - sz) < tee) return false;
  if (Math.abs(x) < lane && Math.abs(z - CZ) < MID + 10) return false;
  if (Math.abs(z - CZ) < lane && Math.abs(x) < MID + 10) return false;
  return true;
}

export function createSpotStage(container, o = {}) {
  const st = createDuelStage(container, { fog: o.fog || null, far: o.far || 30000, background: o.background });
  const root = new THREE.Group(); st.scene.add(root);
  let into = root;
  const h = st.helpers(() => into);
  const group = (keep = false) => { const g = new THREE.Group(); if (keep) g.userData.keep = true; root.add(g); into = g; return g; };
  const use = g => { into = g || root; return into; };

  let theSun = null; const A3 = new THREE.Vector3(), B3 = new THREE.Vector3();
  const aimSun = () => { if (!theSun) return; root.updateMatrixWorld(true); st.sunDir.copy(theSun.getWorldPosition(A3)).sub(theSun.target.getWorldPosition(B3)).normalize(); };
  function light({ hemi, key, fills = [] }) {
    root.add(new THREE.HemisphereLight(hemi[0], hemi[1], hemi[2]));
    const sun = new THREE.DirectionalLight(key.color, key.int); sun.position.set(key.pos[0], key.pos[1], CZ + key.pos[2]); sun.target.position.set(0, BY, CZ); sun.castShadow = true;
    const n = st.coarse ? 2048 : 4096; sun.shadow.mapSize.set(n, n); const e = key.box || 250; Object.assign(sun.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: 40, far: key.far || 1800 }); sun.shadow.bias = -0.0008;
    root.add(sun, sun.target); theSun = sun; aimSun();
    for (const [c, i, p] of fills) { const f = new THREE.DirectionalLight(c, i); f.position.set(p[0], p[1], CZ + p[2]); f.target.position.set(0, BY, CZ); root.add(f, f.target); }
    return sun;
  }
  function dome(stops, r = 6000, y = BY - 200) {
    const t = tex(16, 512, (c, w, hh) => { const g = c.createLinearGradient(0, 0, 0, hh); for (const [k, col] of stops) g.addColorStop(k, col); c.fillStyle = g; c.fillRect(0, 0, w, hh); });
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false }));
    m.position.set(0, y, CZ); m.renderOrder = -10; m.userData.keep = true; root.add(m); return m;
  }
  const dummy = new THREE.Object3D();
  function inst(geo, mat, n, each, { cast = true, recv = true, colors = null } = {}) {
    const m = new THREE.InstancedMesh(geo, mat, n); let k = 0; const col = new THREE.Color();
    for (let i = 0; i < n; i++) { dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); if (each(i, dummy) === false) continue; dummy.updateMatrix(); m.setMatrixAt(k, dummy.matrix); if (colors) m.setColorAt(k, col.set(colors(i))); k++; }
    m.count = k; m.castShadow = cast; m.receiveShadow = recv; m.frustumCulled = false; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; into.add(m); return m;
  }
  function lathe(prof, s, mat, seg = 26) { const m = new THREE.Mesh(new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0] * s, p[1] * s)), seg), typeof mat === 'number' ? h.L(mat, { side: THREE.DoubleSide }) : mat); m.castShadow = true; m.receiveShadow = true; return m; }
  // a mesh from a height function over a grid, coloured per vertex (land, a table top with a cloth ...)
  function sheet(w, d, nx, nz, cx, cz, yAt, colAt, mat = null) {
    const g = new THREE.PlaneGeometry(w, d, nx, nz); g.rotateX(-Math.PI / 2); const p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + cx, z = p.getZ(i) + cz, y = yAt(x, z); p.setX(i, x); p.setZ(i, z); p.setY(i, y); const c = colAt(x, z, y); col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2]; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat || new THREE.MeshLambertMaterial({ vertexColors: true })); m.receiveShadow = true; m.userData.keep = true; into.add(m); return m;
  }

  // the four tees
  const teeG = [];
  function tees(build) {
    for (let k = 0; k < 4; k++) { const g = new THREE.Group(); g.position.set(SEAT_POS[k][0], 0, SEAT_POS[k][1]); g.rotation.y = SEAT_YAW[k]; root.add(g); into = g; build(k, g); teeG.push(g); }
    into = root;
  }
  // the mat on a tee (every scene has one), in the tee group's frame
  const mat = (g, c = 0x4c8a4f) => { const m = new THREE.Mesh(new THREE.BoxGeometry(3, 0.08, 1.5), h.L(c)); m.position.set(0, 0.04, 0.1); m.receiveShadow = true; g.add(m); return m; };

  // the gold aim ring, lying on the board
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd84a, side: THREE.DoubleSide, toneMapped: false, transparent: true, opacity: 0.95, depthWrite: false }));
  ring.userData.keep = true; ring.visible = false; ring.renderOrder = 5; root.add(ring);
  let ringR = 8;
  function aim(i, r = ringR, lift = 0.5) { ringR = r; if (i == null || i < 0) { ring.visible = false; return; } const s = spotAt(i); ring.position.set(s.x, BY + lift, s.z); ring.scale.set(r, 1, r); ring.visible = true; }

  let seat = 0;
  function setSeat(k) {
    seat = k; const c = Math.cos(SEAT_YAW[k]), s = Math.sin(SEAT_YAW[k]), p = SEAT_POS[k];
    root.rotation.y = -SEAT_YAW[k]; root.position.set(-(p[0] * c - p[1] * s), 0, -(p[0] * s + p[1] * c)); root.updateMatrixWorld(true); aimSun(); st.shadows();
  }
  const view = (X, Z) => toSeat(seat, X, Z);
  const V = new THREE.Vector3();
  function pop(i, hex = 0xffe9a8, { y = 1.5, dust = 0xd8d2c6, size = 2.2 } = {}) { const s = spotAt(i), [x, z] = view(s.x, s.z); st.burst(x, BY + y, z, hex, size, 16); if (dust != null) st.dust(x, BY + 0.5, z, dust, 6, 4, 3); }
  // a world-space point above spot i in the viewer's frame (for tags)
  const spotView = (i, up = 0) => { const s = spotAt(i), [x, z] = view(s.x, s.z); return V.set(x, BY + up, z); };

  // what the page and the shot view need from a scene; `extra` is the scene's own part
  const world = extra => ({ renderer: st.renderer, scene: st.scene, camera: st.camera, sunDir: st.sunDir, aimShadows() {}, groundAt: (x, z) => (z > -0.5 ? 0 : BY), setSeat, ...extra });
  return { ...st, st, root, world, h, group, use, get into() { return into; }, light, dome, inst, lathe, sheet, tees, teeG, mat, ring, aim, pop, setSeat, view, spotView, get seat() { return seat; } };
}
