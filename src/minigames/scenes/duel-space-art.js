// Cannon Duel, the space battleships: art pass 1 (16 December 2026; tools/minigames/cannon-duel/art-brief.md "Space
// battleships", Rhys's picks: gunmetal hulls in fleet colours, a real-looking cloudy planet, dark cratered rock, and
// fleet traffic, lights and moving parts, crew in your gallery and hit effects). What duel-space.js draws with.
// Global THREE. Scenery only: the ball meets nothing here but the seven boxes and the two rocks in ../duel/scenes.js.
//   surface(), clouds(par, geo, PY, RP)   the planet: oceans, continents and a drifting cloud layer, both tileable
//   milkyWay(par), moonTex()
//   rockGeo(r, seed, detail), ROCK        cratered asteroids
//   panel(c, w, h), insignia(hex)         the hulls' plating and each fleet's mark
//   traffic(par), battle(par, pairs)      fighters and shuttles, far ships trading fire
//   debris(par), crew(par)                drifting wreckage; the gallery's hands

import { tex, hash } from './duel-stage.js';
import { createCrew } from './duel-crew.js';

const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
// tileable value noise: a lattice of period P, sampled with its edges wrapped
const lattice = (P, seed) => { const t = new Float32Array(P * P); for (let i = 0; i < P * P; i++) t[i] = hash(i, seed); return t; };
function pn(t, P, x, y) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), x0 = ((xi % P) + P) % P, y0 = ((yi % P) + P) % P, x1 = (x0 + 1) % P, y1 = (y0 + 1) % P;
  const a = t[y0 * P + x0], b = t[y0 * P + x1], c = t[y1 * P + x0], d = t[y1 * P + x1]; return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const tabs = (n, P0, seed) => Array.from({ length: n }, (_, k) => lattice(P0 << k, seed + k * 7.3));
function pfbm(T, P0, x, y) { let s = 0, a = 0.5; for (let k = 0; k < T.length; k++) { const P = P0 << k; s += a * pn(T[k], P, x * P, y * P); a *= 0.5; } return s / (1 - Math.pow(0.5, T.length)); }
const pixels = (n, f) => tex(n, n, (c) => { const im = c.createImageData(n, n), d = im.data; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = f(i / n, j / n), k = (j * n + i) * 4; d[k] = q[0]; d[k + 1] = q[1]; d[k + 2] = q[2]; d[k + 3] = q.length > 3 ? q[3] : 255; } c.putImageData(im, 0, 0); });

export function createSpaceArt({ st }) {
  const ticks = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color();

  /* ================= the planet ================= */
  function surface() { const TE = tabs(6, 3, 11), TW = tabs(3, 3, 41), TM = tabs(4, 6, 71), sea = 0.52;
    const t = pixels(768, (u, v) => { const wx = pfbm(TW, 3, u, v) - 0.5, wy = pfbm(TW, 3, u + 0.37, v + 0.61) - 0.5, e = pfbm(TE, 3, u + wx * 0.16, v + wy * 0.16), m = pfbm(TM, 6, u + wy * 0.1, v + wx * 0.1);
      if (e < sea) { const d = smooth(0.3, sea, e), sh = smooth(sea - 0.035, sea, e); return [mix(mix(8, 14, d), 44, sh), mix(mix(26, 62, d), 128, sh), mix(mix(70, 122, d), 142, sh)]; }
      const h = (e - sea) / 0.26, dry = smooth(0.42, 0.62, m), wood = smooth(0.5, 0.3, m); let r = mix(mix(74, 152, dry), 30, wood * (1 - dry)), g = mix(mix(112, 130, dry), 74, wood * (1 - dry)), b = mix(mix(58, 82, dry), 42, wood * (1 - dry));
      if (h < 0.05) { const k = 1 - h / 0.05; r = mix(r, 206, k * 0.7); g = mix(g, 190, k * 0.7); b = mix(b, 140, k * 0.7); }
      const rk = smooth(0.4, 0.62, h + (m - 0.5) * 0.2), sn = smooth(0.7, 0.86, h + (m - 0.5) * 0.15); r = mix(mix(r, 112, rk), 238, sn); g = mix(mix(g, 100, rk), 240, sn); b = mix(mix(b, 90, rk), 244, sn);
      const relief = 0.86 + 0.28 * (pfbm(TM, 6, u + 0.004, v) - pfbm(TM, 6, u - 0.004, v)) * 6; return [r * relief, g * relief, b * relief]; });
    t.anisotropy = 4; return t; }
  function clouds(par, geo, PY, RP) { const TC = tabs(6, 4, 131), TW = tabs(3, 3, 171), CY = [[0.22, 0.3, 0.13, 5.5], [0.7, 0.62, 0.15, -6.5], [0.46, 0.86, 0.1, 5], [0.86, 0.16, 0.09, -4.5]];
    const t = pixels(768, (u, v) => { let x = u, y = v; for (const [cu, cv, r, s] of CY) { let dx = x - cu, dy = y - cv; dx -= Math.round(dx); dy -= Math.round(dy); const d2 = (dx * dx + dy * dy) / (r * r); if (d2 > 4) continue; const a = s * Math.exp(-d2 * 1.6) * (0.3 + Math.sqrt(d2) * 0.5), ca = Math.cos(a), sa = Math.sin(a); x = cu + dx * ca - dy * sa; y = cv + dx * sa + dy * ca; }
      const wx = pfbm(TW, 3, x, y) - 0.5, wy = pfbm(TW, 3, x + 0.4, y + 0.2) - 0.5, c = pfbm(TC, 4, x + wx * 0.2, y * 1.0 + wy * 0.2), a = smooth(0.5, 0.68, c) * 0.94 + smooth(0.42, 0.5, c) * 0.16, l = 214 + 41 * smooth(0.56, 0.78, c); return [l, l + 3, l + 8, Math.min(255, a * 255)]; });
    t.anisotropy = 4; t.repeat.set(1.37, 1.37);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, transparent: true, vertexColors: true, depthWrite: false, toneMapped: false })); m.scale.setScalar((RP + 55) / RP); m.position.set(0, PY, 0); m.renderOrder = -2; m.userData.keep = true; m.frustumCulled = false; par.add(m);
    ticks.push(tt => { t.offset.set(tt * 0.0011, tt * 0.0004); }); }
  function milkyWay(par) { const n = 3400, p = new Float32Array(n * 3), c = new Float32Array(n * 3), N = new THREE.Vector3(0.42, 0.55, 0.72).normalize(); let k = 0;
    for (let i = 0; i < 60000 && k < n; i++) { const a = hash(i, 201) * 6.283, y = hash(i, 202) * 1.7 - 0.5, r = Math.sqrt(Math.max(0, 1 - Math.min(1, y * y))), d = Math.cos(a) * r * N.x + y * N.y + Math.sin(a) * r * N.z; if (hash(i, 203) > Math.exp(-d * d / 0.012)) continue;
      p.set([Math.cos(a) * r * 23000, y * 23000, Math.sin(a) * r * 23000], k * 3); const b = 0.16 + hash(i, 204) * 0.34, w = hash(i, 205); c.set([b * (0.9 + w * 0.2), b * 0.95, b * (1.1 - w * 0.25)], k * 3); k++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.subarray(0, k * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(c.subarray(0, k * 3), 3)); par.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 1.5, sizeAttenuation: false, vertexColors: true, toneMapped: false, transparent: true, opacity: 0.9 })));
    const gl = tex(128, 128, (q, w) => { const gr = q.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,0.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, w, w); });
    for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, u = new THREE.Vector3(1, 0, 0).cross(N).normalize(), w2 = N.clone().cross(u), d = u.multiplyScalar(Math.cos(a)).add(w2.multiplyScalar(Math.sin(a))); if (d.y < -0.2) continue; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: gl, color: [0x8a94c8, 0xb0a0c0, 0x7a8ab8][i % 3], blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.16, toneMapped: false })); sp.scale.set(15000, 6500, 1); sp.material.rotation = hash(i, 207) * 3; sp.position.copy(d).multiplyScalar(22500); par.add(sp); } }
  const moonTex = () => tex(512, 256, (c, w, h) => { c.fillStyle = '#b4b1aa'; c.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { c.fillStyle = `rgba(110,108,104,${0.25 + hash(i, 211) * 0.3})`; c.beginPath(); c.ellipse(hash(i, 212) * w, hash(i, 213) * h, 20 + hash(i, 214) * 60, 14 + hash(i, 215) * 36, hash(i, 216) * 3, 0, 7); c.fill(); }
    for (let i = 0; i < 150; i++) { const x = hash(i, 217) * w, y = hash(i, 218) * h, r = 1.5 + Math.pow(hash(i, 219), 3) * 16; c.fillStyle = 'rgba(70,68,66,0.55)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = 'rgba(232,230,224,0.6)'; c.lineWidth = Math.max(0.8, r * 0.16); c.beginPath(); c.arc(x - r * 0.1, y - r * 0.1, r, 0, 7); c.stroke(); } });

  /* ================= asteroids: dark, cratered, lit hard on the sun's side ================= */
  const ROCK = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }); ROCK.userData.mergeColors = true;
  function rockGeo(r, seed, detail = 3) { const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, col = new Float32Array(p.count * 3), nc = detail > 1 ? 9 : 3, cr = [];
    for (let i = 0; i < nc; i++) { const a = hash(i, seed * 7 + 1) * 6.283, y = hash(i, seed * 7 + 2) * 2 - 1, q = Math.sqrt(1 - y * y); cr.push([Math.cos(a) * q, y, Math.sin(a) * q, 0.2 + hash(i, seed * 7 + 3) * 0.42]); }
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l;
      let k = 1 + 0.17 * Math.sin(x * 3.1 + seed) * Math.cos(y * 2.7 - seed) + 0.1 * Math.sin(z * 6.3 + seed * 2) + 0.05 * Math.sin(x * 11 + y * 9 + seed) + 0.03 * Math.sin(z * 19 + x * 14), sh = 0.5 + 0.5 * Math.sin(x * 7 + seed) * Math.sin(y * 9 + z * 5);
      for (const [cx, cy, cz, a] of cr) { const ang = Math.acos(Math.max(-1, Math.min(1, x * cx + y * cy + z * cz))); if (ang < a * 1.35) { const q = ang / a; if (q < 1) { k -= 0.09 * a / 0.4 * (1 - q * q); sh -= 0.3 * (1 - q); } k += 0.035 * Math.exp(-Math.pow((q - 1) / 0.16, 2)); sh += 0.5 * Math.exp(-Math.pow((q - 1) / 0.16, 2)); } }
      p.setXYZ(i, x * r * k * 0.96, y * r * k * 0.86, z * r * k * 0.96); const v = 0.03 + 0.055 * Math.max(0, sh); col.set([v * 1.1, v, v * 0.92], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g; }

  /* ================= the hulls ================= */
  function panel(c, w, h) { c.fillStyle = '#23272d'; c.fillRect(0, 0, w, h);
    for (let r = 0; r < 16; r++) { let x = -hash(r, 301) * 60; while (x < w) { const pw = 28 + hash(r * 9 + x | 0, 302) * 86, v = 38 + Math.floor(hash(r * 5 + x | 0, 303) * 26); c.fillStyle = `rgb(${v},${v + 4},${v + 10})`; c.fillRect(x + 1, r * 32 + 1, pw - 2, 30); c.fillStyle = 'rgba(190,200,215,0.10)'; c.fillRect(x + 1, r * 32 + 1, pw - 2, 1.5); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(x + 1, r * 32 + 29, pw - 2, 2); x += pw; } }
    for (let i = 0; i < 90; i++) { c.strokeStyle = 'rgba(12,14,18,0.5)'; c.lineWidth = 1.2; c.strokeRect(hash(i, 304) * w, hash(i, 305) * h, 6 + hash(i, 306) * 26, 4 + hash(i, 307) * 14); }
    for (let i = 0; i < 70; i++) { c.fillStyle = hash(i, 308) > 0.6 ? 'rgba(150,160,175,0.35)' : 'rgba(8,9,12,0.55)'; c.fillRect(hash(i, 309) * w, hash(i, 310) * h, 2 + hash(i, 311) * 9, 2 + hash(i, 312) * 4); }
    for (let i = 0; i < 40; i++) { const x = hash(i, 313) * w, y = hash(i, 314) * h, g = c.createLinearGradient(0, y, 0, y + 50); g.addColorStop(0, 'rgba(0,0,0,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x, y, 3 + hash(i, 315) * 6, 50); } }
  const marks = {};
  function insignia(hex) { if (marks[hex]) return marks[hex]; const col = hex === 0x8e0c07 ? '#be2a22' : hex === 0x0a2cb4 ? '#2a62d8' : '#' + hex.toString(16).padStart(6, '0');
    const t = tex(256, 256, (c, w) => { c.clearRect(0, 0, w, w); c.fillStyle = '#e8ecf2'; c.beginPath(); c.arc(128, 128, 118, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(128, 128, 100, 0, 7); c.fill(); c.fillStyle = '#e8ecf2'; c.beginPath(); c.moveTo(128, 44); c.lineTo(196, 186); c.lineTo(128, 150); c.lineTo(60, 186); c.closePath(); c.fill(); });
    return (marks[hex] = new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, alphaTest: 0.5 })); }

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
  function battle(par, pairs) { const per = 3, N = pairs.length * 2 * per, bolt = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), N), flash = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), N);
    bolt.frustumCulled = flash.frustumCulled = false; par.add(bolt, flash); const A3 = new THREE.Vector3(), B3 = new THREE.Vector3(), D3 = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
    for (let i = 0; i < N; i++) { const side = Math.floor(i / per) % 2; C.set(side ? 0xff6a40 : 0x6ab8ff); bolt.setColorAt(i, C); flash.setColorAt(i, C.lerp(new THREE.Color(0xffffff), 0.5)); }
    ticks.push(t => { for (let i = 0; i < N; i++) { const pr = pairs[Math.floor(i / (per * 2))], side = Math.floor(i / per) % 2, k = i % per, T = 7 + (i % 5) * 1.3, u = ((t / T + k * 0.11 + side * 0.5 + i * 0.37) % 1 + 1) % 1, fly = u / 0.22;
        A3.set(...(side ? pr[1] : pr[0])); B3.set(...(side ? pr[0] : pr[1])); D3.copy(B3).sub(A3); const len = D3.length(); D3.normalize(); Q.setFromUnitVectors(X, D3);
        if (fly < 1) { V.copy(A3).addScaledVector(D3, len * fly); M.compose(V, Q, Sc.set(26, 0.9, 0.9)); } else M.compose(V.set(0, -9e4, 0), Q, Sc.set(0, 0, 0)); bolt.setMatrixAt(i, M);
        const f = fly >= 1 && fly < 1.6 ? 1 - (fly - 1) / 0.6 : 0; M.compose(V.copy(B3).addScaledVector(D3, -6), Q.identity(), Sc.setScalar(f > 0 ? 3 + 9 * f : 0)); flash.setMatrixAt(i, M); }
      bolt.instanceMatrix.needsUpdate = flash.instanceMatrix.needsUpdate = true; }); }

  /* ================= wreckage that drifts off a fallen piece ================= */
  function debris(par, max = 90) { const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), max); mesh.frustumCulled = false; mesh.count = max; par.add(mesh); const bits = []; let next = 0;
    for (let i = 0; i < max; i++) { M.compose(V.set(0, -9e4, 0), Q.identity(), Sc.set(0, 0, 0)); mesh.setMatrixAt(i, M); mesh.setColorAt(i, C.setScalar(0.1 + hash(i, 401) * 0.2)); }
    ticks.push((t, dt) => { for (const b of bits) { b.p[0] += b.v[0] * dt; b.p[1] += b.v[1] * dt; b.p[2] += b.v[2] * dt; b.a += b.w * dt; const k = b.v.map(q => q * (1 - Math.min(1, dt * 0.25))); if (Math.hypot(...k) > 0.5) b.v = k; M.compose(V.set(...b.p), Q.setFromEuler(E.set(b.a, b.a * 0.7, b.a * 1.3)), Sc.set(...b.s)); mesh.setMatrixAt(b.i, M); } if (bits.length) mesh.instanceMatrix.needsUpdate = true; });
    return { spawn(p, n, r) { for (let k = 0; k < n; k++) { const i = next++ % max, old = bits.findIndex(b => b.i === i); if (old >= 0) bits.splice(old, 1); const s = 0.4 + Math.random() * 1.5;
          bits.push({ i, p: [p[0] + (Math.random() - 0.5) * r, p[1] + (Math.random() - 0.5) * r * 0.8, p[2] + (Math.random() - 0.5) * 3], v: [(Math.random() - 0.5) * 9, (Math.random() - 0.3) * 6, 2 + Math.random() * 7], a: Math.random() * 6, w: (Math.random() - 0.5) * 2.4, s: [s, s * (0.3 + Math.random() * 0.5), s * (0.5 + Math.random())] }); } } }; }
  function crew(par, max = 6) { const c = createCrew(par, { max, style: 'space', float: true }); ticks.push((t, dt) => c.tick(t, dt)); return c; }

  return { surface, clouds, milkyWay, moonTex, ROCK, rockGeo, panel, insignia, traffic, battle, debris, crew, ticks, tick(t, dt) { for (const f of ticks) f(t, dt); } };
}
