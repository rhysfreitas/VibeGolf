// The Lotus Pond, Island Hopper's second scene (23 December 2026; the look test and Rhys's pick: claude/island-hopper-place-first.md
// in the project). A stone tank a temple forgot: the rains filled it, the lotus took it over, and every leaf climbed for the
// light, so they stand at every height over the black water. You are an inch high. A leaf comes up out of the pond for each
// hop and goes back under when you have moved on. The rest of the pond is a picture (bake/lotus.py); see hop-plates.js.

import { createHopPlates, rnd } from './hop-plates.js';
import { islandTop, edgeR } from '../island-logic.js';

const WL = -34;
export async function createLotusPond(container) {
  const H = await createHopPlates(container, {
    place: 'lotus', floor: WL, mirror: true, ballLight: [0xfff2d8, 0x6d8a55, 1.1, 0xffe0b0, 1.6],
    air: { hz: [0.80, 0.64, 0.42], up: [0.30, 0.47, 0.62], d0: 110, L: 1500, low: 1.2, h0: -30, hh: 26, sun: [0.34, 0.36, 0.86], sg: [1.6, 1.0, 0.42], ex: 1 },
  });
  const { material, skin, tube, scene, keep, shared } = H, face = H.load('ih_leaf.webp');
  const SUN = 'const vec3 SE = vec3(2.39, 1.86, 1.19);'; // what the bake's sun gives a surface square to it, over pi

  /* ---------- a leaf ---------- */
  const leafFrag = `
    vec2 q = mat2(cos(uTurn), sin(uTurn), -sin(uTurn), cos(uTurn)) * vUv; vec4 t = texture2D(uFace, q * 0.5 + 0.5); float fr = length(vUv), ve = t.b; vec2 lean = (t.rg - 0.5) * 2.0; lean = mat2(cos(uTurn), -sin(uTurn), sin(uTurn), cos(uTurn)) * lean;
    float up = gl_FrontFacing ? 1.0 : -1.0; vec3 G = N; N = normalize(N - up * vec3(lean.x, 0.0, lean.y) * 1.2);
    float near = smoothstep(30.0, 6.0, length(vW - cameraPosition)); vec3 lp = vec3(vUv * uR, 0.0); if (near > 0.0) { float e = 0.05; float a = n3(lp * 9.0), b = n3((lp + vec3(e, 0, 0)) * 9.0), c2 = n3((lp + vec3(0, e, 0)) * 9.0); N = normalize(N - vec3(b - a, 0.0, c2 - a) * near * 0.16); }
    float m1 = fb3(lp * 0.35 + uTurn), m2 = fb3(lp * 1.7 + 7.0);
    vec3 alb = mix(vec3(0.045, 0.16, 0.055), vec3(0.085, 0.23, 0.06), smoothstep(0.3, 0.7, m1)); alb = mix(alb, vec3(0.06, 0.20, 0.085), smoothstep(0.4, 0.7, m2) * 0.7); alb = mix(alb, vec3(0.30, 0.43, 0.14), ve * 0.42); alb *= vec3(0.74, 0.80, 0.98);
    float rim = smoothstep(0.90, 1.0, fr) * smoothstep(0.42, 0.62, n3(lp * 0.5 + 3.0)); alb = mix(alb, vec3(0.38, 0.26, 0.05), rim);
    vec3 through = mix(vec3(0.42, 0.72, 0.06), vec3(0.16, 0.30, 0.03), ve * 0.8);
    float s = dot(N, SUN), sky = 0.5 + 0.5 * N.y; vec3 amb = mix(vec3(0.16, 0.22, 0.13), vec3(0.62, 0.60, 0.52), sky);
    vec3 c = alb * 0.62 * (SE * max(s, 0.0) * 0.72 + amb * 0.9) + through * (up > 0.0 ? 0.13 : 0.40) * (SE * max(-s, 0.0) + mix(vec3(0.55, 0.53, 0.45), vec3(0.10, 0.14, 0.08), sky));
    vec3 h = normalize(SUN - d); float nh = max(dot(N, h), 0.0), nv = max(dot(N, -d), 0.0), fz = pow(1.0 - nv, 5.0);
    if (up > 0.0) c += SE * step(0.0, s) * (0.05 + 0.5 * fz) * (0.26 * pow(nh, 22.0) + 0.4 * pow(nh, 120.0) * near) * max(s, 0.0) * 2.0 + skyOf(reflect(d, normalize(G * 2.0 + N))) * (0.015 + 0.22 * pow(1.0 - max(dot(G, -d), 0.0), 5.0)) + vec3(0.07, 0.11, 0.11) * pow(1.0 - max(dot(G, -d), 0.0), 3.0);
    out_(c, 1.0);`;
  const leafMat = (turn, r) => material(leafFrag, { own: true, side: THREE.DoubleSide, head: 'uniform sampler2D uFace; uniform float uTurn, uR; ' + SUN, uniforms: { uFace: { value: face }, uTurn: { value: turn }, uR: { value: r } } });
  const stalkMat = material(`float a = vUv.x * 6.2832, top = uTop - vW.y; vec3 alb = mix(vec3(0.10, 0.22, 0.06), vec3(0.20, 0.26, 0.09), n3(vec3(vUv.x * 9.0, vW.y * 0.25, 1.0))); alb *= 0.85 + 0.3 * n3(vec3(vUv.x * 40.0, vW.y * 2.4, 4.0));
    float s = max(dot(N, SUN), 0.0); vec3 c = alb * (SE * s * smoothstep(0.5, 9.0, top) + mix(vec3(0.22, 0.26, 0.17), vec3(0.50, 0.48, 0.38), smoothstep(${WL.toFixed(1)}, 0.0, vW.y))) ; c += pow(1.0 - max(dot(N, -d), 0.0), 3.0) * vec3(0.12, 0.11, 0.07); out_(c, 1.0);`, { head: 'uniform float uTop; ' + SUN, uniforms: { uTop: { value: 99 } } });
  function stalk(x, y, z, r, R, sway = 0.33) { const bx = (R() - 0.5) * 2 * sway * r * 12, bz = (R() - 0.5) * 2 * sway * r * 12, P = []; for (let i = 0; i < 12; i++) { const u = i / 11; P.push([x + bx * Math.pow(u, 1.6), y - u * 120, z + bz * Math.pow(u, 1.6)]); } return new THREE.Mesh(tube(P, u => r * (1 + 0.25 * Math.exp(-u * 40)), 12), stalkMat); }

  /* ---------- water that stands on the wax in beads ---------- */
  const beadGeo = new THREE.SphereGeometry(1, 24, 16); keep.add(beadGeo);
  const beadMat = material(`vec3 r1 = refract(d, N, 0.75), r2 = normalize(r1 - N * 0.55); vec3 leaf = vec3(0.05, 0.15, 0.05); vec3 e = r2.y > -0.12 ? skyOf(r2) : leaf * (0.8 + 1.4 * smoothstep(-0.7, -0.12, r2.y)); e = mix(leaf * 1.2, e, smoothstep(-0.16, -0.06, r2.y)); float fz = 0.03 + 0.97 * pow(1.0 - max(dot(N, -d), 0.0), 5.0); vec3 rl = reflect(d, N); vec3 c = mix(e * 0.86, rl.y > 0.0 ? skyOf(rl) : leaf * 1.5, fz); c += SG * 9.0 * pow(max(dot(rl, SUN), 0.0), 700.0); c += vec3(1.3, 1.1, 0.7) * pow(max(dot(-N, SUN), 0.0), 9.0) * 0.8; out_(c, 1.0);`, { inst: true });
  function beads(I, own, R) {
    const n = own ? 46 : 26, m = new THREE.InstancedMesh(beadGeo, beadMat, n), M = new THREE.Matrix4(), aX = new Float32Array(n * 4); let k = 0; m.geometry = beadGeo;
    for (let t = 0; t < 400 && k < n; t++) { const a = R() * 6.283, f = Math.sqrt(0.09 + R() * 0.68), r = edgeR(I, a) * f, x = I.x + Math.cos(a) * r, z = I.z + Math.sin(a) * r, s = Math.min(0.72, 0.05 - Math.log(1 - R()) * 0.13) * (own ? 1 : 1.35), front = z < I.z && Math.abs(x - I.x) < I.r * 0.42; if (front && s > 0.16) continue; M.makeScale(s, s * 0.86, s).setPosition(x, islandTop(I, x, z) + s * 0.6, z); m.setMatrixAt(k++, M); }
    m.count = k; m.frustumCulled = false; if (!beadGeo.attributes.aX) beadGeo.setAttribute('aX', new THREE.InstancedBufferAttribute(new Float32Array(60 * 4), 4)); return m;
  }

  function island(I, own) {
    const R = rnd(I.seed), g = new THREE.Group(), p = R() * 6, k = I.r / 18;
    const wave = (f, th) => { const e = Math.max(0, (f - 0.8) / 0.2), w = Math.sin(th * 7 + p) * 0.6 + Math.sin(th * 13 + p * 2) * 0.35 + Math.sin(th * 3 + p * 3) * 0.7; return e * e * (3 - 2 * e) * (w * 0.62 + 0.15) * k; };
    g.add(new THREE.Mesh(skin(I, own ? 160 : 120, own ? 44 : 30, wave), leafMat(R() * 6.28, I.r)), stalk(I.x, islandTop(I, I.x, I.z, 0) - 0.05, I.z, 0.030 * I.r, R), beads(I, own, R)); return g;
  }

  /* ---------- flowers, buds, seed heads ---------- */
  function flowerGeo(op, seed) { // whorls of cupped, pointed petals (bake/lotus.py `flower`), one metre to a petal
    const g = rnd(seed), pos = [], pt = [], idx = [], nu = 14, nv = 7; let k = 0;
    for (const [w, [m, ln, el]] of [[8, 1, 0.18], [8, 0.98, 0.5], [7, 0.9, 0.85], [5, 0.75, 1.15]].entries()) for (let i = 0; i < m; i++) {
      const a = (i + 0.5 * (w % 2) + (g() - 0.5) * 0.2) * 2 * Math.PI / m, e = 1.42 - (1.42 - el) * op + (g() - 0.5) * 0.18, L = ln * (0.92 + g() * 0.13), bend = 1.05 * (op < 0.5 ? 1 : 0.75), kk = op > 0.4 ? 1 : 1.1; let r = 0, z = 0; const du = 1 / (nu - 1);
      for (let u = 0; u < nu; u++) { const U = u * du, an = e + bend * (U - 0.45) * 0.9 * kk; r += Math.cos(an) * du * L; z += Math.sin(an) * du * L; const wd = L * 0.33 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(Math.pow(U, 0.72), 1))), 0.8) * (1 - 0.15 * U); for (let v = 0; v < nv; v++) { const V = v / (nv - 1) * 2 - 1, cup = V * V * wd * 0.62, X = r - cup * Math.sin(an) + 0.1, Z = z + cup * Math.cos(an), Y = V * wd * 0.95; pos.push(X * Math.cos(a) - Y * Math.sin(a), Z, X * Math.sin(a) + Y * Math.cos(a)); pt.push(U, V, w / 3); } }
      for (let u = 0; u < nu - 1; u++) for (let v = 0; v < nv - 1; v++) { const q = k + u * nv + v; idx.push(q, q + nv, q + 1, q + 1, q + nv, q + nv + 1); } k += nu * nv;
    }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('aP', new THREE.Float32BufferAttribute(pt, 3)); G.setIndex(idx); G.computeVertexNormals(); keep.add(G); return G;
  }
  const FL = { open: flowerGeo(1, 3), wide: flowerGeo(0.75, 8), bud: flowerGeo(0.02, 11) };
  const petalMat = material(`float u = vP.x, ln = pow(abs(sin(vP.y * 14.0)), 6.0) * step(0.1, u); vec3 alb = mix(vec3(0.95, 0.80, 0.62), vec3(0.88, 0.16, 0.34), smoothstep(0.15, 1.0, u)); alb = mix(alb, vec3(0.62, 0.06, 0.22), ln * 0.35); float s = dot(N, SUN), ao = mix(0.30, 1.0, smoothstep(0.0, 0.85, u)) * mix(1.0, 0.86, vP.z);
    vec3 amb = mix(vec3(0.20, 0.24, 0.16), vec3(0.62, 0.60, 0.52), 0.5 + 0.5 * N.y); vec3 c = alb * 0.5 * (SE * max(s, 0.0) * 0.85 + amb) * ao + mix(alb, vec3(1.0, 0.45, 0.45), 0.4) * 0.5 * (SE * max(-s, 0.0) * 0.62 + amb * 0.75) * ao; out_(c, 1.0);`,
    { side: THREE.DoubleSide, head: 'varying vec3 vP; ' + SUN, vertexShader: 'attribute vec3 aP; varying vec3 vP, vN, vW; varying vec2 vUv; void main(){ vP = aP; vUv = vec2(0.0); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }' });
  const headGeo = new THREE.LatheGeometry([[0.05, -0.75], [0.30, -0.25], [0.42, 0], [0.40, 0.05], [0, 0.06]].map(p => new THREE.Vector2(...p)), 28), crownGeo = new THREE.LatheGeometry([[0.12, 0], [0.24, 0.12], [0.36, 0.38], [0.40, 0.42], [0.34, 0.36], [0.18, 0.10]].map(p => new THREE.Vector2(...p)), 60); keep.add(headGeo); keep.add(crownGeo);
  const headMat = material(`float s = max(dot(N, SUN), 0.0); vec2 q = vUv; vec3 alb = vec3(0.34, 0.42, 0.08); if (N.y > 0.8) { float r = length(vL.xz) / 0.42, a = atan(vL.z, vL.x), b = floor(r * 3.2), nn = max(1.0, b * 6.0); vec2 w = vec2(fract(r * 3.2) - 0.5, (fract(a / 6.2832 * nn) - 0.5) * 1.1); alb = mix(vec3(0.62, 0.50, 0.06), alb, smoothstep(0.24, 0.34, length(w))); } vec3 c = alb * (SE * s + mix(vec3(0.18, 0.22, 0.14), vec3(0.62, 0.60, 0.52), 0.5 + 0.5 * N.y)); out_(c, 1.0);`,
    { side: THREE.DoubleSide, head: 'varying vec3 vL; ' + SUN, vertexShader: 'varying vec3 vL, vN, vW; varying vec2 vUv; void main(){ vL = position; vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }' });
  const crownMat = material(`float k = fract(vUv.x * 60.0); if (abs(k - 0.5) > 0.30 && vUv.y > 0.15) discard; vec3 c = vec3(0.95, 0.60, 0.10) * (SE * (0.35 + 0.4 * max(dot(N, SUN), 0.0)) + vec3(0.35, 0.34, 0.28)) * (0.45 + 0.55 * vUv.y); out_(c, 1.0);`, { side: THREE.DoubleSide, head: SUN });
  const KINDS = [{ k: 'open', R: 11, y: 7 }, { k: 'wide', R: 11, y: 3 }, { k: 'bud', R: 4.5, y: -12, s: 8 }, { k: 'bud', R: 4, y: -4, s: 7 }, { k: 'seed', R: 4, y: 5, s: 8 }];
  const pick = R => { const q = KINDS[R() * KINDS.length | 0]; return { ...q, y: q.y + (R() - 0.5) * 7 }; };
  function dress(q, x, y, z, R) {
    const g = new THREE.Group(), s = q.s || q.R;
    if (q.k === 'seed') { const h = new THREE.Mesh(headGeo, headMat); h.scale.setScalar(s); h.position.set(x, y, z); h.rotation.set(0.35 * (R() - 0.2), R() * 6, 0.2 * (R() - 0.5)); g.add(h, stalk(x, y - 0.7 * s, z, s * 0.07, R, 0.2)); return g; }
    const f = new THREE.Group(), p = new THREE.Mesh(FL[q.k], petalMat); f.add(p); if (q.k !== 'bud') { const h = new THREE.Mesh(headGeo, headMat); h.scale.setScalar(0.6); h.position.y = 0.38; f.add(h, new THREE.Mesh(crownGeo, crownMat)); }
    f.scale.setScalar(s); f.position.set(x, y, z); f.rotation.set((R() - 0.5) * 0.3, R() * 6.28, (R() - 0.5) * 0.3); g.add(f, stalk(x, y, z, s * 0.055, R, 0.25)); return g;
  }

  /* ---------- the carp, just under ---------- */
  const fishGeo = (() => { const nu = 36, nv = 9, pos = [], uv = [], idx = [], W = [[0, 0.05], [0.04, 0.45], [0.16, 0.85], [0.38, 1], [0.65, 0.72], [0.80, 0.34], [0.86, 0.26], [0.90, 0.55], [1, 1.25]], wid = u => { let i = 0; while (i < W.length - 2 && u > W[i + 1][0]) i++; const [a, b] = W[i], [c, e] = W[i + 1]; return b + (e - b) * (u - a) / (c - a); }; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const u = i / (nu - 1), v = j / (nv - 1) * 2 - 1; pos.push(v * wid(u) * 0.105, 0, u - 0.5); uv.push(v, u); } for (let i = 0; i < nu - 1; i++) for (let j = 0; j < nv - 1; j++) { const a = i * nv + j; idx.push(a, a + nv, a + 1, a + 1, a + nv, a + nv + 1); } for (const s of [-1, 1]) { const k = pos.length / 3; pos.push(s * 0.09, 0, -0.27, s * 0.23, 0, -0.13, s * 0.15, 0, -0.10, s * 0.08, 0, -0.20); uv.push(9, 0.2, 9, 0.35, 9, 0.35, 9, 0.28); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(idx); return g; })();
  const FISH = [[-14, -96, 30, 0.6, 3], [30, -128, 34, 2.4, 7], [-46, -120, 28, -1.3, 12], [6, -58, 24, 1.8, 15], [58, -78, 26, -0.5, 19]].map(([x, z, L, r, s]) => {
    const m = new THREE.Mesh(fishGeo, material(`float v = vUv.x, u = vUv.y, fin = step(5.0, v), p = fb3(vec3(v * 1.6, u * 7.0, uS)), hood = step(u, 0.16); vec3 alb = mix(vec3(0.95, 0.88, 0.78), vec3(0.95, 0.22, 0.03), smoothstep(0.47, 0.53, p + hood * 0.12)); alb = mix(alb, vec3(0.04), smoothstep(0.72, 0.75, n3(vec3(v * 2.2, u * 9.0, uS + 4.0)))); alb = mix(alb, vec3(0.95, 0.45, 0.25), fin); float ed = fin > 0.5 ? 0.6 : 1.0 - smoothstep(0.55, 1.0, abs(v)); float back = 0.55 + 0.45 * (1.0 - abs(min(v, 1.0))); vec3 c = mix(vec3(0.02, 0.05, 0.03), alb * vec3(0.85, 0.72, 0.52) * back, 0.75); float gl = 0.75 + 0.25 * n3(vec3(vW.xz * 0.5, uTime * 0.6)); out_(c * gl, ed * 0.78 * (1.0 - smoothstep(0.93, 1.0, u) * 0.5));`,
      { transparent: true, depthWrite: false, side: THREE.DoubleSide, head: 'uniform float uS;', uniforms: { uS: { value: s } }, vertexShader: 'uniform float uTime, uS; varying vec3 vN, vW; varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; float t = p.z + 0.5; p.x += sin(t * 4.2 - uTime * 1.7 + uS) * 0.10 * t * t; vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vN = vec3(0.0, 1.0, 0.0); gl_Position = projectionMatrix * viewMatrix * w; }' }));
    m.scale.setScalar(L); m.position.set(x, WL + 0.12, z); m.rotation.y = r; m.renderOrder = 1; m.frustumCulled = false; scene.add(m); return { m, r, w: 0.05 + 0.05 * (s % 3), s };
  });

  /* ---------- low mist that drifts, and what a ball does to the water ---------- */
  const mist = [0, 1, 2, 3, 4].map(i => { const m = new THREE.Mesh(new THREE.PlaneGeometry(150, 26), material('float e = smoothstep(1.0, 0.2, abs(vUv.x * 2.0 - 1.0)) * smoothstep(0.0, 0.45, vUv.y) * smoothstep(1.0, 0.35, vUv.y); float n = fb3(vec3(vW.x * 0.028 - uTime * 0.05, vW.y * 0.09, uTime * 0.03 + uK)); gl_FragColor = vec4(film(HZ + 0.8 * glare(d)), e * smoothstep(0.36, 0.78, n) * 0.42);', { transparent: true, depthWrite: false, head: 'uniform float uK;', uniforms: { uK: { value: i * 7 } } })); m.position.set((i - 2) * 46, WL + 12, -110 - i * 34); m.renderOrder = 2; scene.add(m); return m; });
  const N = 90, dp = new Float32Array(N * 3), drops = { v: new Float32Array(N * 3), t: 9 }, dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dc = document.createElement('canvas'); dc.width = dc.height = 32; { const k = dc.getContext('2d'), g = k.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,252,240,1)'); g.addColorStop(0.5, 'rgba(255,248,228,0.7)'); g.addColorStop(1, 'rgba(255,248,228,0)'); k.fillStyle = g; k.fillRect(0, 0, 32, 32); }
  const pts = new THREE.Points(dg, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dc), size: 1.5, transparent: true, depthWrite: false, toneMapped: false, fog: false })); pts.visible = false; pts.frustumCulled = false; scene.add(pts);
  function spray(x, z, k) { drops.t = 0; pts.visible = true; for (let i = 0; i < N; i++) { const a = Math.random() * 6.283, s = (2 + Math.random() * 7) * k; dp.set([x + Math.cos(a), WL + 0.3, z + Math.sin(a)], i * 3); drops.v.set([Math.cos(a) * s, (9 + Math.random() * 15) * k, Math.sin(a) * s], i * 3); } }

  return H.finish({
    island, pick, dress, count: 3, surface(x, z) { spray(x, z, 0.8); }, splash(x, z) { spray(x, z, 1); },
    tick(t, dt) {
      for (const f of FISH) { f.r += Math.sin(t * 0.13 + f.s) * f.w * dt; const p = f.m.position; p.x -= Math.sin(f.r) * 2.1 * dt; p.z -= Math.cos(f.r) * 2.1 * dt; if (p.x < -90 || p.x > 90 || p.z > -44 || p.z < -190) f.r += dt * 0.35; p.x = Math.max(-110, Math.min(110, p.x)); p.z = Math.max(-215, Math.min(-34, p.z)); f.m.rotation.y = f.r; }
      for (const [i, m] of mist.entries()) m.position.x = (i - 2) * 46 + Math.sin(t * 0.05 + i * 1.7) * 26;
      if (drops.t < 3) { drops.t += dt; for (let i = 0; i < N; i++) { drops.v[i * 3 + 1] -= 15 * dt; for (let k = 0; k < 3; k++) dp[i * 3 + k] += drops.v[i * 3 + k] * dt; if (dp[i * 3 + 1] < WL) dp[i * 3 + 1] = WL - 60; } dg.attributes.position.needsUpdate = true; if (drops.t >= 3) pts.visible = false; }
    },
  });
}
