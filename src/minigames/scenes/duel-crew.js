// Cannon Duel: the small figures on the ships and in the gallery (global THREE). One instanced draw a crew.
//   const c = createCrew(parent, { max, style: 'sailor' | 'space' })
//   c.place([{ x, y, z, piece, walk, ry, s, shirt }])   where each stands, and which piece he belongs to
//   c.show(isUp)    hide those whose piece is down (at the next tick, unless knock() sends them flying first)
//   c.knock(piece)  that piece's hands jump for it, the others duck
//   c.tick(t, dt)

import { Geo } from './duel-forts-land.js';

const FIG = {
  sailor: { legs: [0.2, 0.17, 0.2], body: [1, 1, 1], sash: [0.7, 0.12, 0.1], skin: [0.62, 0.42, 0.30], cap: [0.7, 0.12, 0.1], capTo: 1.25, shirts: [0xf0e6d2, 0xe8b0a0, 0xa8c4e0, 0xe6d2a0, 0xc0d8b0, 0xf4eee2] },
  space: { legs: [0.5, 0.56, 0.64], body: [1, 1, 1], sash: [0.16, 0.18, 0.22], skin: [0.08, 0.1, 0.14], cap: [0.92, 0.94, 0.97], capTo: 2.2, shirts: [0x9aa8ba, 0xb0bccb, 0x8a9db8, 0xc8d0da] },
};
const geos = {};
function figure(style) { if (geos[style]) return geos[style]; const F = FIG[style], G = Geo(), cy = (r0, r1, h) => new THREE.CylinderGeometry(r0, r1, h, 7);
  const parts = [[new THREE.BoxGeometry(0.19, 0.82, 0.24), [-0.13, 0.41, 0], F.legs], [new THREE.BoxGeometry(0.19, 0.82, 0.24), [0.13, 0.41, 0], F.legs], [cy(0.27, 0.22, 0.66), [0, 1.13, 0], F.body], [new THREE.BoxGeometry(0.5, 0.1, 0.3), [0, 0.84, 0], F.sash],
    [cy(0.075, 0.065, 0.62), [-0.34, 1.12, 0], F.body, 0.16], [cy(0.075, 0.065, 0.62), [0.34, 1.12, 0], F.body, -0.16], [new THREE.SphereGeometry(0.075, 6, 4), [-0.4, 0.8, 0], F.skin], [new THREE.SphereGeometry(0.075, 6, 4), [0.4, 0.8, 0], F.skin],
    [new THREE.SphereGeometry(0.19, 9, 7), [0, 1.66, 0], F.skin], [new THREE.SphereGeometry(0.2, 9, 5, 0, 6.3, 0, F.capTo), [0, 1.69, 0], F.cap]];
  if (style === 'space') parts.push([new THREE.BoxGeometry(0.34, 0.4, 0.2), [0, 1.2, 0.22], [0.3, 0.34, 0.4]]);        // the pack
  for (const [g0, at, c, rz] of parts) { if (rz) g0.rotateZ(rz); const g = g0.toNonIndexed(), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) G.v([p.getX(i) + at[0], p.getY(i) + at[1], p.getZ(i) + at[2]], c, null, [n.getX(i), n.getY(i), n.getZ(i)]); }
  return (geos[style] = G.geo()); }

export function createCrew(par, { max = 20, style = 'sailor', float = false } = {}) {
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color(), SH = FIG[style].shirts;
  const mesh = new THREE.InstancedMesh(figure(style), new THREE.MeshLambertMaterial({ vertexColors: true }), max); mesh.frustumCulled = false; mesh.count = 0; par.add(mesh); let men = [];
  return {
    place(list) { men = list.slice(0, max).map((q, i) => ({ s: 1.3, walk: 0.5, ...q, duck: 0, fly: 0, gone: false, late: false, ph: i * 1.7 })); mesh.count = men.length; men.forEach((q, i) => mesh.setColorAt(i, C.set(q.shirt != null ? q.shirt : SH[i % SH.length]))); if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; },
    show(isUp) { for (const q of men) { if (!isUp(q.piece)) { if (!q.gone && !q.fly) q.late = true; } else if (q.gone && !q.fly) { q.gone = false; q.late = false; } } },
    knock(piece) { for (const q of men) { if (q.gone) continue; if (q.piece === piece) { q.fly = 0.001; q.late = false; q.vx = (Math.random() - 0.5) * 7; q.vz = 3 + Math.random() * 5; } else q.duck = 2 + Math.random() * 0.9; } },
    tick(t, dt) { men.forEach((q, i) => { let x = q.x, y = q.y, z = q.z, sy = 1, s = q.s, rz = 0;
        if (q.fly) { q.fly += dt; const u = q.fly; x += q.vx * u; z += q.vz * u; y += float ? 3 * u : 8 * u - 9 * u * u; rz = u * (float ? 2 : 5); if (u > (float ? 4 : 1.7)) { q.fly = 0; q.gone = true; } }
        else if (q.late) { q.late = false; q.gone = true; s = 0; } else if (q.gone) s = 0;
        else if (q.duck > 0) { q.duck -= dt; sy = 0.45; } else { x += Math.sin(t * 0.3 + q.ph) * q.walk; sy = 1 + Math.sin(t * 2 + q.ph) * 0.03; }
        M.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, q.ry != null ? q.ry : q.ph, rz)), Sc.set(s, s * sy, s)); mesh.setMatrixAt(i, M); }); mesh.instanceMatrix.needsUpdate = true; },
  };
}
