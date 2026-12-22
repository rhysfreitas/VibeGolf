// Cannon Duel, the space battleships: what moves round the fight (global THREE; scenery only, the ball meets nothing here).
//   traffic(par)          fighters and shuttles crossing between the fleets
//   battle(par, pairs)    far ships trading fire
//   debris(par)           wreckage that drifts off a fallen piece
import { hash } from './duel-stage.js';

const mix = (a, b, k) => a + (b - a) * k;
const glowTex = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'), g = k.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.16, 'rgba(255,255,255,0.75)'); g.addColorStop(0.45, 'rgba(255,255,255,0.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = g; k.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };

export function createSpaceArt() {
  const ticks = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color();

  /* ================= fleet traffic ================= */
  function traffic(par) { const dart = new THREE.ConeGeometry(1.1, 7.5, 4); dart.rotateZ(-Math.PI / 2); dart.scale(1, 0.45, 1);
    const craft = [], wing = (n, y, z, x0, x1, T, ph, hex, s) => { for (let i = 0; i < n; i++) craft.push({ y: y + (i % 2) * 2 - Math.floor((i + 1) / 2) * 1.5, z: z + Math.floor((i + 1) / 2) * 9 * (i % 2 ? 1 : -1), back: Math.floor((i + 1) / 2) * 11, x0, x1, T, ph, hex, s }); };
    wing(5, 96, -420, -820, 820, 36, 0, 0x7fc8ff, 1); wing(5, 150, -700, 900, -900, 44, 0.4, 0xff7040, 1.2); wing(3, 40, -330, -700, 700, 52, 0.7, 0x7fc8ff, 0.9);
    const hop = [{ a: [34, 12, 26], b: [330, 46, -520], T: 70, ph: 0, hex: 0xbfe8ff }, { a: [-60, 60, -420], b: [-260, -30, -640], T: 55, ph: 0.5, hex: 0xbfe8ff }, { a: [640, 210, -1500], b: [-520, 120, -980], T: 90, ph: 0.2, hex: 0xffc0a0 }];
    const N = craft.length + hop.length, body = new THREE.InstancedMesh(dart, new THREE.MeshLambertMaterial({ color: 0x4a5058 }), N), glow = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), N); body.frustumCulled = glow.frustumCulled = false; par.add(body, glow);
    craft.forEach((q, i) => glow.setColorAt(i, C.set(q.hex))); hop.forEach((q, i) => glow.setColorAt(craft.length + i, C.set(q.hex)));
    ticks.push(t => { craft.forEach((q, i) => { const u = ((t / q.T + q.ph) % 1 + 1) % 1, dir = Math.sign(q.x1 - q.x0), x = q.x0 + (q.x1 - q.x0) * u - dir * q.back, y = q.y + Math.sin(u * 6.283) * 14, bank = Math.cos(u * 6.283) * 0.3;
        M.compose(V.set(x, y, q.z), Q.setFromEuler(E.set(bank, dir > 0 ? 0 : Math.PI, 0)), Sc.setScalar(q.s)); body.setMatrixAt(i, M); M.compose(V.set(x - dir * 4.2 * q.s, y, q.z), Q.identity(), Sc.set(1.3 * q.s, 0.55 * q.s, 0.55 * q.s)); glow.setMatrixAt(i, M); });
      hop.forEach((q, j) => { const i = craft.length + j, w = ((t / q.T + q.ph) % 2 + 2) % 2, u = w < 1 ? w : 2 - w, e = u * u * (3 - 2 * u), x = mix(q.a[0], q.b[0], e), y = mix(q.a[1], q.b[1], e) + Math.sin(e * 3.1416) * 18, z = mix(q.a[2], q.b[2], e), yaw = Math.atan2(-(q.b[2] - q.a[2]), q.b[0] - q.a[0]) + (w < 1 ? 0 : Math.PI);
        M.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, yaw, 0)), Sc.set(1.1, 2.2, 1.5)); body.setMatrixAt(i, M); M.compose(V.set(x - Math.cos(yaw) * 4.4, y, z + Math.sin(yaw) * 4.4), Q.identity(), Sc.setScalar(0.8)); glow.setMatrixAt(i, M); });
      body.instanceMatrix.needsUpdate = glow.instanceMatrix.needsUpdate = true; }); }
  // far capital ships trading fire: bolts run from one to the other, a flash where each lands
  function battle(par, pairs) { const per = 3, N = pairs.length * 2 * per, bolt = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), N), flash = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xffffff, toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), N);
    bolt.frustumCulled = flash.frustumCulled = false; par.add(bolt, flash); const A3 = new THREE.Vector3(), B3 = new THREE.Vector3(), D3 = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
    for (let i = 0; i < N; i++) { const side = Math.floor(i / per) % 2; C.set(side ? 0xff6a40 : 0x6ab8ff); bolt.setColorAt(i, C); flash.setColorAt(i, C.lerp(new THREE.Color(0xffffff), 0.5)); }
    ticks.push(t => { for (let i = 0; i < N; i++) { const pr = pairs[Math.floor(i / (per * 2))], side = Math.floor(i / per) % 2, k = i % per, T = 7 + (i % 5) * 1.3, u = ((t / T + k * 0.11 + side * 0.5 + i * 0.37) % 1 + 1) % 1, fly = u / 0.22;
        A3.set(...(side ? pr[1] : pr[0])); B3.set(...(side ? pr[0] : pr[1])); D3.copy(B3).sub(A3); const len = D3.length(); D3.normalize(); Q.setFromUnitVectors(X, D3);
        if (fly < 1) { V.copy(A3).addScaledVector(D3, len * fly); M.compose(V, Q, Sc.set(26, 0.9, 0.9)); } else M.compose(V.set(0, -9e4, 0), Q, Sc.set(0, 0, 0)); bolt.setMatrixAt(i, M);
        const f = fly >= 1 && fly < 1.6 ? 1 - (fly - 1) / 0.6 : 0; M.compose(V.copy(B3).addScaledVector(D3, -6), Q.identity(), Sc.setScalar(f > 0 ? 8 + 22 * f : 0)); flash.setMatrixAt(i, M); }
      bolt.instanceMatrix.needsUpdate = flash.instanceMatrix.needsUpdate = true; }); }

  /* ================= wreckage that drifts off a fallen piece ================= */
  function debris(par, max = 90) { const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), max); mesh.frustumCulled = false; mesh.count = max; par.add(mesh); const bits = []; let next = 0;
    for (let i = 0; i < max; i++) { M.compose(V.set(0, -9e4, 0), Q.identity(), Sc.set(0, 0, 0)); mesh.setMatrixAt(i, M); mesh.setColorAt(i, C.setScalar(0.1 + hash(i, 401) * 0.2)); }
    ticks.push((t, dt) => { for (const b of bits) { b.p[0] += b.v[0] * dt; b.p[1] += b.v[1] * dt; b.p[2] += b.v[2] * dt; b.a += b.w * dt; const k = b.v.map(q => q * (1 - Math.min(1, dt * 0.25))); if (Math.hypot(...k) > 0.5) b.v = k; M.compose(V.set(...b.p), Q.setFromEuler(E.set(b.a, b.a * 0.7, b.a * 1.3)), Sc.set(...b.s)); mesh.setMatrixAt(b.i, M); } if (bits.length) mesh.instanceMatrix.needsUpdate = true; });
    return { spawn(p, n, r) { for (let k = 0; k < n; k++) { const i = next++ % max, old = bits.findIndex(b => b.i === i); if (old >= 0) bits.splice(old, 1); const s = 0.4 + Math.random() * 1.5;
          bits.push({ i, p: [p[0] + (Math.random() - 0.5) * r, p[1] + (Math.random() - 0.5) * r * 0.8, p[2] + (Math.random() - 0.5) * 3], v: [(Math.random() - 0.5) * 9, (Math.random() - 0.3) * 6, 2 + Math.random() * 7], a: Math.random() * 6, w: (Math.random() - 0.5) * 2.4, s: [s, s * (0.3 + Math.random() * 0.5), s * (0.5 + Math.random())] }); } } }; }
  return { traffic, battle, debris, ticks, tick(t, dt) { for (const f of ticks) f(t, dt); } };
}
