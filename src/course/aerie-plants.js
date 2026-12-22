// Glenn Aerie's plants, made once from numbers: a wind-swept pine (flat pads on a leaning trunk) and a low bush. Used by
// aerie-world.js near the play and by tools/aerie/tableland/atlas.mjs, which photographs the pines for the far ones. Global THREE.
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const geo = (P, N, U, C, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); if (U) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); if (C) g.setAttribute('sh', new THREE.Float32BufferAttribute(C, 1)); g.setIndex(I); g.userData.keep = true; return g; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export function pineGeo(k = 0) {   // one metre tall, leaning toward +x
  const [np, cards] = [[11, 12], [13, 11], [9, 13]][k], rn = rng(9 + k * 131), P = [], N = [], U = [], C = [], I = [], TP = [], TN = [], TI = [];
  const limb = (pts, r0, r1) => { const b = TP.length / 3, n = pts.length; pts.forEach((c, i) => { const r = r0 + (r1 - r0) * i / (n - 1); for (let q = 0; q < 5; q++) { const a = q / 5 * 6.283; TP.push(c.x + r * Math.cos(a), c.y, c.z + r * Math.sin(a)); TN.push(Math.cos(a), .1, Math.sin(a)); } if (i < n - 1) for (let q = 0; q < 5; q++) { const a = b + i * 5 + q, d = b + i * 5 + (q + 1) % 5; TI.push(a, a + 5, d, d, a + 5, d + 5); } }); };
  const tr = []; for (let i = 0; i <= 8; i++) { const t = i / 8; tr.push(V(.26 * t * t + .05 * Math.sin(t * 7 + np), t * .94 - .03, .05 * Math.sin(t * 5 + 1))); } limb(tr, .034, .010);
  for (let i = 0; i < np; i++) {
    const t = .30 + .70 * (i + .5) / np, b = tr[Math.round(t * 8)], a = i * 2.4 + np, l = (.30 - .22 * t) * (.7 + .6 * rn()), c = V(b.x + Math.cos(a) * l + .06, b.y + .03 + .03 * rn(), b.z + Math.sin(a) * l), R0 = (.235 - .12 * t) * (.8 + .5 * rn()); limb([b, c], .011, .006);
    for (let j = 0; j < cards; j++) {
      const q = Math.sqrt((j + .5) / cards), an = j * 2.39996, o = V(c.x + Math.cos(an) * q * R0, c.y + (1 - q * q) * R0 * .34 + (rn() - .5) * .02, c.z + Math.sin(an) * q * R0), f = V(Math.cos(an) * q * .75 + (rn() - .5) * .7, 1, Math.sin(an) * q * .75 + (rn() - .5) * .7).normalize(), u = V(1, 0, 0).cross(f).normalize(), v = f.clone().cross(u), ro = rn() * 6.28;
      const u2 = u.clone().multiplyScalar(Math.cos(ro)).addScaledVector(v, Math.sin(ro)), v2 = u.clone().multiplyScalar(-Math.sin(ro)).addScaledVector(v, Math.cos(ro)), s = R0 * .46 * (.8 + .5 * rn()), m = Math.floor(rn() * 4), bb = P.length / 3;
      for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const w = o.clone().addScaledVector(u2, x * s).addScaledVector(v2, y * s); P.push(w.x, w.y, w.z); N.push(Math.cos(an) * q * .6, 1, Math.sin(an) * q * .6); U.push((m % 2 + (x + 1) / 2) / 2, 1 - (Math.floor(m / 2) + (1 - y) / 2) / 2); C.push(.62 + .38 * (1 - q * .4) * (.5 + .5 * t)); }
      I.push(bb, bb + 1, bb + 2, bb + 2, bb + 1, bb + 3);
    }
  }
  return { leaf: geo(P, N, U, C, I), trunk: geo(TP, TN, null, null, TI) };
}
export function bushGeo() {
  const rn = rng(41), P = [], N = [], U = [], C = [], I = [];
  for (let i = 0; i < 20; i++) { const a = i * 2.4, y = rn(), r = .75 * Math.sqrt(1 - y * y * .8), f = V(Math.cos(a) * r, y * .7 + .25, Math.sin(a) * r), u = V(-Math.sin(a), 0, Math.cos(a)), v = f.clone().normalize().cross(u), k = i % 4, b = P.length / 3;
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const w = f.clone().multiplyScalar(.75).addScaledVector(u, x * .45).addScaledVector(v, z * .45); P.push(w.x, Math.max(-.1, w.y * .8), w.z); N.push(f.x, f.y + .5, f.z); U.push((k % 2 + (x + 1) / 2) / 2, 1 - (Math.floor(k / 2) + (1 - z) / 2) / 2); C.push(.5 + .5 * y); } I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
  return geo(P, N, U, C, I);
}
export const vineGeo = () => { const g = new THREE.PlaneGeometry(1, 1, 1, 3), p = g.attributes.position, n = p.count, N = g.attributes.normal; for (let i = 0; i < n; i++) { const y = p.getY(i) - .5; p.setXYZ(i, p.getX(i), y, .10 * Math.sin(Math.max(0, -y) * 2)); N.setXYZ(i, 0, .5, .86); } g.setAttribute('sh', new THREE.Float32BufferAttribute(new Float32Array(n).fill(.9), 1)); g.userData.keep = true; return g; };
