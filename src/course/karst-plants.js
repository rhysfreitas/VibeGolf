// Shapes for Emerald Bay Karst's plants, made once from numbers: a jungle crown (leaf sprays round a dark core), a
// coconut palm (fronds and trunk), a stalactite. Used by karst-world.js near the play and by tools/emeraldbay/karst/
// atlas.mjs, which photographs them for the far ones. Global THREE.
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const geo = (P, N, U, C, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); if (U) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); if (C) g.setAttribute('sh', new THREE.Float32BufferAttribute(C, 1)); g.setIndex(I); g.userData.keep = true; return g; };
export function crownGeo(cards, sz, seed = 0) {
  const rn = rng(9 + seed * 131), V = (x, y, z) => new THREE.Vector3(x, y, z), P = [], N = [], U = [], C = [], I = [];
  const LO = [[0, .62, 0, .78], [.52, .36, .22, .56], [-.40, .44, .40, .58], [-.12, .34, -.56, .55], [.30, .95, -.22, .48]].map(l => l.map((v, i) => v * (1 + .25 * Math.sin(seed * 7 + i * 3 + l[0] * 9))));
  const co = new THREE.IcosahedronGeometry(1, 0), cp = co.attributes.position;
  for (const l of LO) for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), k = l[3] * .6; P.push(l[0] + x * k, l[1] + y * k * .85, l[2] + z * k); N.push(x, y * .8 + .35, z); U.push(.25 + x * .11 + y * .05, .75 + z * .11 - y * .05); C.push(.10 + .12 * Math.max(0, y)); I.push(P.length / 3 - 1); }
  for (let i = 0; i < cards; i++) {
    const l = LO[i % 5], t = (Math.floor(i / 5) + .5) / (cards / 5), y = 1 - 1.25 * t, a = i * 2.39996 + rn() * .5, r = Math.sqrt(Math.max(0, 1 - y * y)), n = V(r * Math.cos(a), y, r * Math.sin(a)), c = n.clone().multiplyScalar(l[3] * (.78 + .22 * rn()));
    c.y = c.y * .9 + l[1]; c.x += l[0]; c.z += l[2]; const f = n.clone(); f.y += .3; f.x += (rn() - .5) * 1.1; f.z += (rn() - .5) * 1.1; f.normalize();
    const u = V(0, 1, 0).cross(f); if (u.lengthSq() < .02) u.set(1, 0, 0); u.normalize(); const v = f.clone().cross(u), ro = rn() * 6.28, u2 = u.clone().multiplyScalar(Math.cos(ro)).addScaledVector(v, Math.sin(ro)), v2 = u.clone().multiplyScalar(-Math.sin(ro)).addScaledVector(v, Math.cos(ro)), s = sz * (.7 + .6 * rn()), k = Math.floor(rn() * 4), b = P.length / 3;
    for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const w = c.clone().addScaledVector(u2, p * s).addScaledVector(v2, q * s), nn = n.clone().addScaledVector(w.clone().sub(c), .35); P.push(w.x, w.y, w.z); N.push(nn.x, nn.y + .3, nn.z); U.push((k % 2 + (p + 1) / 2 * .98 + .01) / 2, 1 - (Math.floor(k / 2) + (1 - (q + 1) / 2) * .98 + .01) / 2); C.push((.58 + .40 * Math.max(-.7, n.y)) * (.72 + .30 * Math.min(1, w.y))); }
    I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
  }
  return geo(P, N, U, C, I);
}
export function palmGeo(seed = 0) {   // one metre tall
  const rn = rng(77 + seed * 57), P = [], N = [], U = [], C = [], I = [], TP = [], TN = [], TI = [], lean = .16 + .14 * seed, B = t => new THREE.Vector3(lean * t * t, t, 0), K = 5, S = 6, F = 15, G = 4;
  for (let i = 0; i <= S; i++) { const c = B(i / S), r = .022 * (1.5 - .8 * i / S) + (i === 0 ? .012 : 0); for (let k = 0; k < K; k++) { const a = k / K * 6.2832; TP.push(c.x + r * Math.cos(a), c.y, c.z + r * Math.sin(a)); TN.push(Math.cos(a), .1, Math.sin(a)); } if (i < S) for (let k = 0; k < K; k++) { const a = i * K + k, b = i * K + (k + 1) % K; TI.push(a, a + K, b, b, a + K, b + K); } }
  const o = B(1);
  for (let f = 0; f < F; f++) { const a = f * 2.39996, el = .95 - 1.25 * (f / F), L = .40 + .06 * rn(), dr = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), sd = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), p = o.clone(), b = P.length / 3; let an = el;
    for (let i = 0; i <= G; i++) { for (const s of [-1, 1]) { const v = p.clone().addScaledVector(sd, s * .085); v.y -= .038; P.push(v.x, v.y, v.z); N.push(dr.x * .4 + s * sd.x * .25, 1, dr.z * .4 + s * sd.z * .25); U.push(s < 0 ? 0 : 1, i / G); C.push(.75 + .35 * (1 - f / F)); } if (i < G) I.push(b + i * 2, b + i * 2 + 1, b + i * 2 + 2, b + i * 2 + 2, b + i * 2 + 1, b + i * 2 + 3); p.addScaledVector(dr, Math.cos(an) * L / G); p.y += Math.sin(an) * L / G; an -= .41; } }
  return { fronds: geo(P, N, U, C, I), trunk: geo(TP, TN, null, null, TI) };
}
export function stalGeo() {
  const g = new THREE.CylinderGeometry(1, .06, 1, 6, 4, true), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), t = .5 - y, r = (Math.pow(1 - t, 1.5) * .95 + .05) * (1 + .22 * Math.sin(a * 3 + t * 7) + .16 * Math.sin(t * 23)); p.setXYZ(i, Math.cos(a) * r, y - .5, Math.sin(a) * r); }
  g.computeVertexNormals(); g.userData.keep = true; return g;
}
export const TINT = i => { const h = (i * 7919 % 101) / 101, k = (i * 104729 % 97) / 97; return [.155 + .10 * h, .20 + .28 * k, .30 + .32 * k * k]; };   // the greens of a jungle, as hue, saturation, light
