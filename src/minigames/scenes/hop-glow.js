// The Glowwood, Island Hopper's third scene (23 December 2026; the look test and Rhys's pick: claude/island-hopper-place-first.md
// in the project). The oldest tree in the wood came down one winter, and by summer the ring had come up where it fell. You are
// an inch high, it is the middle of the night, and the only lights are the ones that grow: a cap comes up for each hop, green
// for short, blue for mid, gold for long. The rest of the wood is a picture (bake/glow.py); see hop-plates.js.

import { createHopPlates, rnd } from './hop-plates.js';
import { islandTop, edgeR } from '../island-logic.js';

const FL = -58, TONE = { start: [0.22, 0.42, 1], short: [0.16, 1, 0.52], mid: [0.22, 0.42, 1], long: [1, 0.52, 0.16] }, TONES = [TONE.short, TONE.mid, TONE.long];
export async function createGlowwood(container) {
  const H = await createHopPlates(container, {
    place: 'glow', floor: FL + 6, pole: 0xb9c4c4, ballLight: [0xbcd4ff, 0x4a6a70, 1.3, 0xcfe0ff, 0.9],
    air: { hz: [0.020, 0.060, 0.095], up: [0.010, 0.022, 0.055], d0: 30, L: 330, low: 1, h0: -50, hh: 26, sun: [0.25, 0.5, 1.0], sg: [0.06, 0.09, 0.14], ex: 1.55 },
  });
  const { material, skin, scene, shared, keep, lowq } = H, face = H.load('ih_cap.webp');
  // the moon over your left shoulder, and the wood's own dim blue
  const MOON = 'const vec3 MD = vec3(-0.571, 0.681, 0.461), ME = vec3(0.298, 0.400, 0.541);', tone = { uniforms: {} };
  const amb = 'mix(vec3(0.018, 0.075, 0.080), vec3(0.020, 0.050, 0.100), 0.5 + 0.5 * N.y)';

  const capFrag = `
    vec2 q = mat2(cos(uTurn), sin(uTurn), -sin(uTurn), cos(uTurn)) * vUv; vec4 t = texture2D(uFace, q * 0.5 + 0.5); float fr = length(vUv); vec2 lean = (t.rg - 0.5) * 2.0; lean = mat2(cos(uTurn), -sin(uTurn), sin(uTurn), cos(uTurn)) * lean;
    float near = smoothstep(34.0, 7.0, length(vW - cameraPosition)); vec3 lp = vec3(vUv * uR, uTurn); float a = n3(lp * 7.0), b = n3((lp + vec3(0.06, 0, 0)) * 7.0), c2 = n3((lp + vec3(0, 0.06, 0)) * 7.0);
    N = normalize(N - vec3(lean.x, 0.0, lean.y) * 1.25 * (18.0 / uR) - vec3(b - a, 0.0, c2 - a) * 0.18 * near); vec3 G = normalize(vN);
    float big = fb3(lp * 0.4), moss = smoothstep(0.50, 0.63, fb3(lp * vec3(0.30, 0.30, 1.0) + 5.0)) * smoothstep(0.22, 0.6, fr), fuzz = n3(lp * 5.0) * 0.6 + n3(lp * 14.0) * 0.4;
    float wart = smoothstep(0.40, 0.62, t.b + (n3(lp * 5.0) - 0.5) * 0.45 + (n3(lp * 13.0) - 0.5) * 0.25);
    vec3 alb = mix(vec3(0.150, 0.072, 0.042), vec3(0.085, 0.050, 0.046), smoothstep(0.1, 0.95, fr)); alb *= 0.78 + 0.44 * n3(lp * vec3(3.1, 3.1, 1.0)); alb *= 1.0 - 0.45 * smoothstep(0.05, 0.4, t.b) * (1.0 - wart); alb *= mix(1.15, 0.6, smoothstep(0.35, 0.7, big)); alb = mix(alb, vec3(0.34, 0.27, 0.19), wart * 0.62 * (1.0 - moss) * (0.75 + 0.5 * fuzz)); alb = mix(alb, vec3(0.055, 0.125, 0.030) * (0.55 + 0.9 * fuzz), moss);
    float s = max(dot(N, MD), 0.0), nv = max(dot(G, -d), 0.0); vec3 h = normalize(MD - d); float wet = 1.0 - moss * 0.85;
    vec3 c = alb * (ME * s * 1.25 + ${amb} * 1.6) + ME * wet * (0.05 + 0.6 * pow(1.0 - nv, 5.0)) * (pow(max(dot(N, h), 0.0), 30.0) * 1.1) + vec3(0.02, 0.06, 0.09) * pow(1.0 - nv, 3.0) * wet;
    float dew = step(0.985, ph3(floor(lp * 4.0))) * near * smoothstep(0.16, 0.04, length(fract(lp.xy * 4.0) - 0.5)); c += dew * (ME * 1.3 * s + uGlow * 0.10);
    c += uGlow * (0.34 * smoothstep(0.90, 1.0, fr) + 0.05 * smoothstep(0.55, 1.0, fr) + 0.5 * uFlare * smoothstep(0.1, 0.9, fract(fr - uTime * 0.6)) * 0.6) * uOn; out_(c, 1.0);`;
  const gillFrag = `float f = vUv.y, a = vUv.x, g = abs(fract(a * uGills) - 0.5) * 2.0, wide = fwidth(a * uGills) * 1.6; g = mix(smoothstep(0.12, 0.75, g), 0.62, clamp(wide, 0.0, 1.0)); float lip = smoothstep(0.03, 0.12, f), deep = smoothstep(1.0, 0.72, f);
    float lamp = mix(1.0, 0.22 + 0.95 * g, lip * smoothstep(1.02, 0.85, f)) * (0.72 + 0.28 * smoothstep(0.0, 0.25, f)) * mix(0.75, 1.0, deep); float breath = 0.93 + 0.07 * sin(uTime * 0.9 + uSeed);
    vec3 c = uGlow * lamp * uPow * breath * uOn * (1.0 + uFlare * 1.6) + vec3(0.05) * ${amb}; c += vec3(0.10) * uOn * pow(lamp, 3.0) * dot(uGlow, vec3(0.33)); out_(c, 1.0);`;
  const stemFrag = `float top = uTop - vW.y; vec2 q = vec2(vUv.x * 22.0, vW.y * 0.16); float fib = n3(vec3(q, uSeed)) * 0.6 + n3(vec3(q * vec2(2.6, 2.0), uSeed + 3.0)) * 0.4; vec3 alb = mix(vec3(0.32, 0.29, 0.25), vec3(0.56, 0.52, 0.44), smoothstep(0.25, 0.75, fib));
    float s = max(dot(N, MD), 0.0), under = uR / (uR + max(top, 0.0) * 0.9), fall = exp(-max(top, 0.0) / (uR * 0.8)), low = smoothstep(-33.0, -53.0, vW.y); vec3 c = alb * (ME * s * 0.8 * smoothstep(uR * 0.3, uR * 1.4, top) + ${amb} * 1.5 + uGlow * uPow * uOn * (0.46 * fall + 0.055 * under) * (0.75 + 0.5 * fib)); c *= 0.88 + 0.24 * fib; out_(mix(c, HZ * 0.75, low), 1.0);`;
  const look = (rgb, pow, R, turn, seed) => ({ uGlow: { value: new THREE.Vector3(...rgb) }, uPow: { value: pow }, uR: { value: R }, uTurn: { value: turn }, uSeed: { value: seed }, uOn: { value: 1 }, uFlare: { value: 0 }, uFace: { value: face }, uGills: { value: 110 }, uTop: { value: 0 } });
  const headG = `uniform sampler2D uFace; uniform vec3 uGlow; uniform float uPow, uR, uTurn, uSeed, uOn, uFlare, uGills, uTop; ${MOON}`;

  /* ---------- a mushroom: cap, rolled lip, gills, a torn skirt, the stem down into the ferns ---------- */
  function ringed(rows, n, fn) { const pos = [], uv = [], idx = []; for (let i = 0; i < rows; i++) for (let j = 0; j <= n; j++) { const p = fn(i / (rows - 1), j / n * Math.PI * 2); pos.push(p[0], p[1], p[2]); uv.push(j / n, i / (rows - 1)); if (i < rows - 1 && j < n) { const a = i * (n + 1) + j, b = a + n + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
  function mushroom(o) { // x, y (the cap's middle), z, r, rim(th) -> [radius, y], top geometry, base y, tone, n
    const { x, z, r, rgb, seed, R } = o, U = look(rgb, o.pow, r, R() * 6.28, seed), g = new THREE.Group(), n = o.n, mk = (frag, m = {}) => material(frag, { own: true, side: THREE.DoubleSide, head: headG, uniforms: U, ...m }); U.uGills.value = o.gills;
    g.add(new THREE.Mesh(o.top, mk(capFrag)));
    const th0 = 0.10 * r, yr = o.y - 0.05 * r;
    g.add(new THREE.Mesh(ringed(18, n, (f, th) => { const [q, y] = o.rim(th), k = q * (1 + 0.012 * Math.sin(f * 20) * (f < 0.15 ? 1 : 0) - f * 0.86), s = Math.min(1, f / 0.1); return [x + Math.cos(th) * k, y - th0 * 0.55 * s * s * (3 - 2 * s) - 0.24 * r * Math.pow(f, 1.5), z + Math.sin(th) * k]; }), mk(gillFrag)));
    const zt = yr - th0 * 0.5 - 0.22 * r, bx = (R() - 0.5) * 1.1 * r, bz = (R() - 0.5) * 1.1 * r, len = zt - o.base; U.uTop.value = zt;
    g.add(new THREE.Mesh(ringed(22, 26, (u, a) => { const e = q => q * q * (3 - 2 * q), c = e(Math.max(0, Math.min(1, (u - 0.72) / 0.28))), t = e(Math.max(0, Math.min(1, (0.14 - u) / 0.14))), rr = r * (0.15 + 0.02 * Math.sin(u * 9) + 0.10 * c + 0.10 * t) * (1 + 0.05 * Math.sin(5 * a + seed)); return [x + bx * u * u + Math.cos(a) * rr, zt - len * u, z + bz * u * u + Math.sin(a) * rr]; }), mk(stemFrag)));
    const zz = zt - 0.42 * r; g.add(new THREE.Mesh(ringed(5, 72, (u, a) => { const k = u < 0.5 ? 0.17 + 0.20 * u : 0.27 + 0.12 * (u - 0.5), h = u < 0.5 ? -0.14 * u : -0.07 - 0.22 * (u - 0.5), w = u * u; return [x + r * k * Math.cos(a) * (1 + 0.05 * Math.sin(9 * a) * w), zz + r * h + 0.03 * r * Math.sin(a * 13 + seed) * w, z + r * k * Math.sin(a) * (1 + 0.05 * Math.sin(9 * a) * w)]; }), mk(stemFrag)));
    g.userData.U = U; return g;
  }
  function island(I, own) {
    const R = rnd(I.seed), rgb = TONE[I.band] || TONE.mid;
    return mushroom({ x: I.x, y: I.y, z: I.z, r: I.r, rgb, pow: I.band === 'mid' || I.band === 'start' ? 2.0 : 1.3, seed: I.seed, R, n: 150, gills: 110, base: I.y - 130, top: skin(I, own ? 150 : 110, own ? 40 : 26), rim: th => { const q = edgeR(I, th); return [q, islandTop(I, I.x + Math.cos(th) * q, I.z + Math.sin(th) * q, 1)]; } });
  }
  // the ones that aren't for landing on: domed, so they never look like a green
  const pick = R => ({ R: 5 + R() * 5.5, y: -20 + R() * 20, dome: 0.55 + R() * 0.35 });
  function dress(q, x, y, z, R) {
    const seed = R() * 10, r = q.R, wob = th => 1 + 0.05 * Math.sin(3 * th + seed) + 0.03 * Math.sin(5 * th + 2 * seed), lift = f => q.dome * r * (1 - Math.pow(f, 2.2)) - 0.05 * r * Math.max(0, (f - 0.8) / 0.2);
    const top = ringed(16, 56, (f, th) => { const k = r * f * wob(th); return [x + Math.cos(th) * k, y + lift(f), z + Math.sin(th) * k]; }), uv = top.attributes.uv; for (let i = 0; i < uv.count; i++) { const a = uv.getX(i) * Math.PI * 2, f = uv.getY(i); uv.setXY(i, Math.cos(a) * f, Math.sin(a) * f); } const ix = top.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } top.computeVertexNormals();
    return mushroom({ x, y, z, r, rgb: TONES[R() * 3 | 0], pow: 1.0, seed, R, n: 64, gills: 60, base: y - 110, top, rim: th => [r * wob(th), y - 0.05 * r] });
  }

  /* ---------- fireflies and spores ---------- */
  const px = { value: 1 }, dot = (n, box, size, col, frag, wander) => {
    const R = rnd(n * 0.013), p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { const d = box[0] + R() * (box[1] - box[0]); p.set([(R() * 2 - 1) * (12 + d * 0.8), box[2] + R() * (box[3] - box[2]), -d], i * 3); s[i] = R(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { ...shared, uPx: px, uC: { value: new THREE.Vector3(...col) } }, vertexShader: `attribute float aS; uniform float uTime, uPx; varying float vS, vF; void main(){ vS = aS; vec3 p = position; float t = uTime * (0.25 + 0.5 * aS); p += ${wander.toFixed(2)} * vec3(sin(t * 1.3 + aS * 40.0) + 0.5 * sin(t * 2.9 + aS * 17.0), 0.7 * sin(t * 1.7 + aS * 29.0), cos(t * 1.1 + aS * 53.0)); ${wander < 1 ? `p.y = mod(p.y + uTime * (0.25 + 0.5 * aS) + 50.0, 95.0) - 50.0;` : ''} vec4 v = viewMatrix * modelMatrix * vec4(p, 1.0); vF = exp(-max(-v.z - 30.0, 0.0) / 260.0); gl_PointSize = max(${size.toFixed(2)} * uPx / -v.z, 1.6); gl_Position = projectionMatrix * v; }`, fragmentShader: `uniform float uTime; uniform vec3 uC; varying float vS, vF; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float k = exp(-r * r * 5.0) + 0.8 * smoothstep(0.35, 0.1, r); ${frag} gl_FragColor = vec4(uC * k * vF * smoothstep(1.0, 0.8, r), 1.0); }` })); m.frustumCulled = false; m.renderOrder = 4; scene.add(m); return m; };
  dot(lowq ? 60 : 90, [14, 260, -30, 32], 1.1, [1, 0.72, 0.26], 'k *= smoothstep(0.0, 0.5, sin(uTime * (0.8 + vS) + vS * 60.0)) + 0.15;', 3.2);
  dot(lowq ? 260 : 420, [8, 240, -46, 40], 0.34, [0.30, 0.85, 0.72], 'k *= 0.35 + 0.4 * sin(uTime + vS * 50.0);', 0.8);

  // a puff of lit spores where a ball goes down, and when one lands
  const N = 120, pp = new Float32Array(N * 3), pv = new Float32Array(N * 3), pg = new THREE.BufferGeometry(), puffC = new THREE.Vector3(); let pt = 9; pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const pf = { value: 0 }, puffs = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { uPx: px, uC: { value: puffC }, uF: pf }, vertexShader: 'uniform float uPx; void main(){ vec4 v = viewMatrix * modelMatrix * vec4(position, 1.0); gl_PointSize = max(0.9 * uPx / -v.z, 1.5); gl_Position = projectionMatrix * v; }', fragmentShader: 'uniform vec3 uC; uniform float uF; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(uC * exp(-r * r * 4.0) * smoothstep(1.0, 0.8, r) * uF, 1.0); }' })); puffs.visible = false; puffs.frustumCulled = false; puffs.renderOrder = 5; scene.add(puffs);
  function puff(x, y, z, rgb, k) { pt = 0; puffs.visible = true; puffC.set(...rgb); for (let i = 0; i < N; i++) { const a = Math.random() * 6.283, s = (1.5 + Math.random() * 6) * k; pp.set([x, y, z], i * 3); pv.set([Math.cos(a) * s, (3 + Math.random() * 9) * k, Math.sin(a) * s], i * 3); } }

  const flares = [];
  return H.finish({
    island, pick, dress, count: 3,
    splash(x, z) { puff(x, FL + 8, z, TONE.short, 1.3); },
    landed(obj, perfect) { const U = obj.group.children[0].userData.U; flares.push({ U, t: 0, k: perfect ? 1 : 0.55 }); const I = obj.I, o = H.origin; puff(I.x - o.x, I.y - o.y + 0.5, I.z - o.z, TONE[I.band] || TONE.mid, perfect ? 1.2 : 0.7); },
    tick(t, dt) {
      px.value = H.renderer.domElement.height / (2 * Math.tan(H.camera.fov * Math.PI / 360));
      for (let i = flares.length - 1; i >= 0; i--) { const f = flares[i]; f.t += dt; f.U.uFlare.value = Math.max(0, 1 - f.t / 1.6) * f.k; if (f.t > 1.6) flares.splice(i, 1); }
      if (pt < 3) { pt += dt; for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) { const j = i * 3 + k; pv[j] *= 1 - dt * 1.3; pp[j] += (pv[j] + (k === 1 ? 0.8 : 0)) * dt; } pg.attributes.position.needsUpdate = true; pf.value = Math.min(1, pt * 8) * Math.max(0, 1 - pt / 3); if (pt >= 3) puffs.visible = false; }
    },
  });
}
