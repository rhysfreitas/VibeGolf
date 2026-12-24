// The Sky Islands, Island Hopper's first scene, redrawn place first (23 December 2026, Rhys, after the Lotus Pond and the
// Glowwood went in; claude/island-hopper-place-first.md in the project). A tableland tore loose and rose, and what broke off
// its edge on the way up hangs in its lee: each island is a piece of the same beds of stone, roots trailing where the soil was
// torn. It comes up out of the cloud for a hop and sinks back when you have moved on. The tableland itself, its river and the
// sea of cloud are a picture (bake/sky.py, cloud.c); see hop-plates.js. The rock is four real pieces cut down to meshes with
// their light at the corners (bake/isle.py), stretched to each island's outline; what grows is a sheet of pictures
// (bake/props.py), which works because an island never turns.

import { createHopPlates, rnd } from './hop-plates.js';
import { islandTop, edgeR, padRadius } from '../island-logic.js';

const FL = -96;
export async function createSkyIslands(container) {
  const H = await createHopPlates(container, {
    place: 'sky', floor: FL, ballLight: [0xdfeaff, 0xcfc8b4, 0.9, 0xffe2b4, 1.9],
    air: { hz: [0.74, 0.80, 0.90], up: [0.10, 0.24, 0.60], d0: 90, L: 3400, low: 0, h0: -90, hh: 26, sun: [-0.80, 0.46, -0.20], sg: [0.10, 0.07, 0.03], ex: 1.05 },
    // the tableland's river, running
    plateGlsl: 'if (kind == 9.0) { float n = pn(vec2((P.x + P.z * 0.4) * 0.35, P.y * 0.022 + uTime * 0.55)) * 0.6 + pn(vec2((P.x - P.z * 0.3) * 0.9, P.y * 0.05 + uTime * 0.95)) * 0.4; col *= 0.74 + 0.5 * n; }',
  });
  const { material, skin, scene, keep, load } = H, tile = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const grow = load('ih_grow.webp'), turf = tile(load('ih_turf.webp')), stone = tile(load('ih_stone.webp'));
  // the bake's sun over pi, the sky above, the bright cloud below
  const LIGHT = `const vec3 SE = vec3(2.12, 1.74, 1.23), SKY = vec3(0.36, 0.47, 0.68), CLD = vec3(0.78, 0.76, 0.72);
    vec3 cloudy(vec3 c, float y){ float k = smoothstep(-52.0, -98.0, y + (fb3(vec3(vW.xz * 0.05, uTime * 0.05)) - 0.5) * 34.0); return mix(c, vec3(0.80, 0.83, 0.90), k); }`;

  /* ---------- the rock ---------- */
  const buf = await (await fetch('assets/plates/ih_rock.bin')).arrayBuffer(), dv = new DataView(buf), PIECES = []; let at = 4;
  for (let i = 0; i < dv.getUint32(0, true); i++) { const nv = dv.getUint32(at, true), nt = dv.getUint32(at + 4, true); at += 12; const v = new DataView(buf, at, nv * 16), b = new Int8Array(buf, at, nv * 16), u = new Uint8Array(buf, at, nv * 16); at += nv * 16; const idx = new Uint16Array(buf, at, nt * 3); at += Math.ceil(nt * 6 / 4) * 4; PIECES.push({ nv, v, b, u, idx: new THREE.BufferAttribute(idx, 1) }); }
  // fit(x, z) -> metres across; ky: how much of its full depth
  function rock(P, fit, ky, y0, lip = true) { // lip: the stone keeps under the sod
    const pos = new Float32Array(P.nv * 3), nor = new Int8Array(P.nv * 4), li = new Uint8Array(P.nv * 4);
    for (let i = 0; i < P.nv; i++) { const o = i * 16; let u = P.v.getInt16(o, true) / 20000, w = P.v.getInt16(o + 4, true) / 20000, y = P.v.getInt16(o + 2, true) / 300; if (lip && y > -1.3) { const q = Math.hypot(u, w), e = Math.min(q, 0.985) / q; u *= e; w *= e; y = Math.min(y, -1); } const [x, z] = fit(u, w); pos[i * 3] = x; pos[i * 3 + 1] = y0(x, z) + y * (y > -2 ? 1 : ky) - (y > -2 ? 0 : 2 * (1 - ky)); pos[i * 3 + 2] = z; for (let k = 0; k < 3; k++) { nor[i * 4 + k] = P.b[o + 6 + k]; li[i * 4 + k] = P.u[o + 10 + k]; } li[i * 4 + 3] = P.u[o + 9] * 255; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('aL', new THREE.BufferAttribute(li, 4, true)); g.setIndex(P.idx); return g;
  }
  const rockMat = (o, seed, moss = 1) => material(`
    vec3 p = vW - uO, G = N, w = pow(abs(G), vec3(4.0)); w /= w.x + w.y + w.z; float dist = 1.0 / gl_FragCoord.w;
    vec3 tx = texture2D(uStone, p.zy / 9.0).rgb, ty = texture2D(uStone, p.xz / 9.0).rgb, tz = texture2D(uStone, p.xy / 9.0).rgb, t = tx * w.x + ty * w.y + tz * w.z; t = pow(t, vec3(2.2));
    vec3 t2 = pow(texture2D(uStone, p.zy / 23.0 + 0.3).rgb * w.x + texture2D(uStone, p.xy / 23.0 + 0.3).rgb * (w.y + w.z), vec3(2.2)); t = (t + t2) * 0.5; float lum = dot(t, vec3(0.33));
    vec3 dpx = dFdx(vW), dpy = dFdy(vW); float hb = lum * 1.6 + n3(p * 0.9) * 0.30 + n3(p * 2.6) * 0.05 * smoothstep(90.0, 30.0, dist); float hx = dFdx(hb), hy = dFdy(hb); vec3 r1 = cross(dpy, G), r2 = cross(G, dpx); float det = dot(dpx, r1); N = normalize(abs(det) * G - 0.40 * clamp(260.0 / dist, 0.3, 1.0) * sign(det) * (hx * r1 + hy * r2));
    float bed = fb3(p * vec3(0.02, 0.42, 0.02) + uS), thin = fb3(p * vec3(0.03, 1.1, 0.03) + uS * 2.0), st = fb3(p * vec3(0.55, 0.035, 0.55) + 4.0);
    vec3 alb = mix(vec3(lum), t, 0.85) * 1.75; alb = mix(alb, vec3(0.64, 0.54, 0.43), 0.46); alb *= mix(vec3(1.0, 0.85, 0.66), vec3(0.86, 0.92, 1.0), 1.0 - smoothstep(0.40, 0.60, bed)); alb = mix(alb, alb * vec3(0.66, 0.50, 0.40), smoothstep(0.50, 0.68, thin) * 0.6); alb = mix(alb, alb * vec3(0.38, 0.34, 0.30), smoothstep(0.52, 0.70, st) * 0.6);
    alb = mix(alb * vec3(0.45, 0.40, 0.38), alb, smoothstep(0.08, 0.55, vL.y + vL.z));
    float gr = uM * smoothstep(0.36, 0.62, G.y + (n3(p * 0.8) - 0.5) * 0.55); vec3 gc = 0.62 * mix(vec3(0.080, 0.145, 0.034), vec3(0.18, 0.20, 0.065), smoothstep(0.38, 0.62, fb3(p * 0.22))) * (0.65 + 0.7 * n3(p * 3.0)); alb = mix(alb, gc, gr);
    float soil = smoothstep(2.6, 1.0, uO.y - vW.y + (n3(p * vec3(0.9, 0.0, 0.9)) - 0.5) * 1.6); alb = mix(alb, vec3(0.13, 0.085, 0.05) * (0.7 + 0.6 * n3(p * 3.0)), soil * (1.0 - gr)); alb = mix(alb, vec3(0.20, 0.145, 0.10), vL.w);
    vec3 c = alb * (SE * vL.x * max(dot(N, SUN), 0.0) + SKY * vL.y * 1.15 + CLD * vL.z * 0.85); out_(cloudy(c, vW.y), 1.0);`,
  { own: true, head: 'uniform sampler2D uStone; uniform vec3 uO; uniform float uS, uM; varying vec4 vL; ' + LIGHT, extensions: { derivatives: true }, uniforms: { uStone: { value: stone }, uO: { value: o }, uS: { value: seed }, uM: { value: moss } },
    vertexShader: 'attribute vec4 aL; varying vec4 vL; varying vec3 vN, vW; varying vec2 vUv; void main(){ vUv = vec2(0.0); vL = aL; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }' });

  /* ---------- the turf: close cut where you play, longer at the rim, the trees' shade on it ---------- */
  const NT = 6, turfMat = (I, trees, o) => material(`
    vec3 p = vW - uO; float fr = length(vUv), dist = 1.0 / gl_FragCoord.w, near = smoothstep(40.0, 6.0, dist); vec3 G = N;
    vec3 a = texture2D(uTurf, p.xz / 1.4).rgb, b = texture2D(uTurf, p.xz / 3.7 + 0.37).rgb; float wild = smoothstep(0.60, 0.76, fr + (n3(vec3(p.xz * 0.35, uS)) - 0.5) * 0.16);
    vec2 lean = (a.rg - 0.5) * near + (b.rg - 0.5) * 0.35; N = normalize(G + vec3(lean.x, 0.0, lean.y) * (0.55 + 0.5 * wild)); float li = mix(0.5, a.b, 0.35 + 0.65 * near) * (0.65 + 0.7 * b.b);
    float m = fb3(vec3(p.xz * 0.11, uS)), m2 = fb3(vec3(p.xz * 0.6, uS + 5.0)), cut = smoothstep(-0.12, 0.12, sin((p.x + p.z * 0.35) * 1.15)) * (1.0 - wild);
    vec3 fine = mix(vec3(0.066, 0.138, 0.030), vec3(0.098, 0.170, 0.038), smoothstep(0.3, 0.7, m)) * mix(0.90, 1.10, cut), rough = mix(vec3(0.075, 0.115, 0.030), vec3(0.165, 0.158, 0.060), smoothstep(0.35, 0.68, m2 * 0.6 + m * 0.4));
    vec3 alb = mix(fine, rough, wild) * (0.55 + 0.95 * li); alb = mix(alb, vec3(0.15, 0.10, 0.06), smoothstep(0.66, 0.76, m2) * wild * 0.5);
    float sh = 1.0; for (int i = 0; i < ${NT}; i++) { vec4 t = uTree[i]; if (t.z <= 0.0) continue; vec2 q = vW.xz - uO2 - t.xy, k = vec2(1.74, -0.43); q -= k * t.z * 0.62; vec2 e = normalize(k); vec2 l = vec2(dot(q, e) / (t.z * 0.62), dot(q, vec2(-e.y, e.x)) / (t.z * 0.42)); float lf = fb3(vec3(q * 1.1 + sin(uTime * 0.7) * 0.05, t.z)); sh *= 1.0 - 0.92 * smoothstep(0.10, -0.16, dot(l, l) - 1.05 + (lf - 0.5) * 2.3); vec2 s2 = vW.xz - uO2 - t.xy; float al = dot(s2, e), ac = abs(dot(s2, vec2(-e.y, e.x))); sh *= 1.0 - 0.85 * smoothstep(0.42, 0.24, ac) * step(0.0, al) * step(al, t.z * 0.75); }
    float s = max(dot(N, SUN), 0.0), back = pow(max(dot(d, SUN), 0.0), 2.0); vec3 c = alb * 0.86 * (SE * s * sh * 1.05 + SKY * 0.95 + CLD * 0.10) + alb * SE * sh * 0.25 * back; c += vec3(0.05, 0.06, 0.04) * pow(1.0 - max(dot(G, -d), 0.0), 4.0) * sh; c *= mix(1.0, 0.82, smoothstep(0.96, 1.05, fr)); out_(cloudy(c, vW.y), 1.0);`,
  { own: true, side: THREE.DoubleSide, head: `uniform sampler2D uTurf; uniform vec3 uO; uniform vec2 uO2; uniform float uS; uniform vec4 uTree[${NT}]; ` + LIGHT, uniforms: { uTurf: { value: turf }, uO: { value: o }, uO2: { value: new THREE.Vector2() }, uS: { value: I.seed }, uTree: { value: Array.from({ length: NT }, (_, i) => (trees[i] ? new THREE.Vector4(trees[i].x - I.x, trees[i].z - I.z, trees[i].h, 0) : new THREE.Vector4())) } } });
  // the sod's torn edge: it turns down over the stone
  function sod(I) {
    const n = 150, pos = [], uv = [], idx = [];
    for (let k = 0; k < 4; k++) for (let j = 0; j <= n; j++) { const th = j / n * Math.PI * 2, tear = 0.7 + 0.45 * Math.sin(th * 23 + I.seed * 9) * Math.sin(th * 9 + I.seed) + 0.3 * Math.sin(th * 41 + I.seed * 5), f = [1, 1.012, 1.016, 1.004][k], r = edgeR(I, th), x = I.x + Math.cos(th) * r, z = I.z + Math.sin(th) * r; pos.push(I.x + Math.cos(th) * r * f, islandTop(I, x, z, 1) - [0, 0.14, 0.45, 0.9][k] * (k > 1 ? Math.max(0.35, tear) : 1), I.z + Math.sin(th) * r * f); uv.push(Math.cos(th) * (1 + k * 0.03), Math.sin(th) * (1 + k * 0.03)); }
    for (let k = 0; k < 3; k++) for (let j = 0; j < n; j++) { const a = k * (n + 1) + j, b = a + n + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }

  /* ---------- what grows: one draw an island, far to near ---------- */
  const quad = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0); keep.add(quad);
  const growMat = material(`vec4 t = texture2D(uGrow, vU); float a = t.a; vec2 px = vU * 2048.0; float mip = max(0.0, 0.5 * log2(max(dot(dFdx(px), dFdx(px)), dot(dFdy(px), dFdy(px))))); a *= 1.0 + mip * 0.28; if (vK > 3.5 && vK < 11.5) a *= smoothstep(0.0, 0.16, vUv.y - 0.10 * n3(vec3(vW.x * 5.0, vW.z, 2.0))) * smoothstep(1.0, 0.97, vUv.y); a = clamp((a - 0.42) / max(fwidth(a), 0.06) + 0.5, 0.0, 1.0); if (a < 0.35) discard;
    vec3 c = pow(t.rgb, vec3(2.2)) * 2.0 * vT * 1.12; out_(cloudy(c, vW.y), a);`,
  { side: THREE.DoubleSide, extensions: { derivatives: true }, alphaToCoverage: true, head: 'uniform sampler2D uGrow; varying vec2 vU; varying float vT, vK; ' + LIGHT, uniforms: { uGrow: { value: grow } },
    vertexShader: `attribute vec4 aC; uniform float uTime; varying vec2 vU, vUv; varying float vT, vK; varying vec3 vN, vW;
      void main(){ vUv = uv; float k = aC.x; vK = k; float up = k > 11.5 ? 1.0 - uv.y : uv.y; vU = vec2((mod(k, 4.0) + mix(0.012, 0.988, uv.x)) / 4.0, 1.0 - (floor(k / 4.0) + 1.0 - mix(0.012, 0.985, uv.y)) / 4.0); vT = aC.y;
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); float sway = (k < 3.5 ? 0.16 : k > 11.5 ? 0.20 : 0.07) * up * up; w.x += sway * (sin(uTime * 1.3 + w.x * 0.35 + w.z * 0.21) + 0.5 * sin(uTime * 2.9 + w.x)); vW = w.xyz; vN = vec3(0.0, 1.0, 0.0); gl_Position = projectionMatrix * viewMatrix * w; }` });
  function plants(L) { // [{ k, x, y, z, w, h, t }]
    L.sort((a, b) => b.z - a.z); const g = quad.clone(), m = new THREE.InstancedMesh(g, growMat, L.length), M = new THREE.Matrix4(), aC = new Float32Array(L.length * 4);
    L.forEach((q, i) => { M.makeScale(q.w, q.h, 1).setPosition(q.x, q.y, q.z); m.setMatrixAt(i, M); aC[i * 4] = q.k; aC[i * 4 + 1] = q.t || 1; }); g.setAttribute('aC', new THREE.InstancedBufferAttribute(aC, 4)); m.frustumCulled = false; return m;
  }
  const at_ = (I, th, f) => { const r = edgeR(I, th) * f, x = I.x + Math.cos(th) * r, z = I.z + Math.sin(th) * r; return [x, islandTop(I, x, z, f), z]; };
  function island(I, own) {
    const R = rnd(I.seed), g = new THREE.Group(), k = I.r / 18, L = [], trees = [], o = new THREE.Vector3(I.x, I.y, I.z);
    // trees stand to the sides and never in front of the pad, nor on the edge you will play on from
    for (let t = 0; t < 40 && trees.length < (own ? 5 : 4); t++) {
      const th = own ? 0.15 + R() * 2.84 : (R() < 0.5 ? 0 : Math.PI) + (R() - 0.35) * 0.9 * (R() < 0.5 ? 1 : -1), f = 0.66 + R() * 0.16, [x, y, z] = at_(I, th, f), h = (5.2 + R() * 4.6) * (0.55 + 0.45 * k);
      if (Math.sin(th) < -0.42 || Math.abs(x - I.x) < padRadius(I) + h * 0.45 || trees.some(q => Math.hypot(q.x - x, q.z - z) < h * 0.55)) continue; if (own && Math.hypot(x, z) < 13) continue;
      trees.push({ x, y, z, h }); const c = R() * 4 | 0, s = h / 9 * 13; L.push({ k: c, x: x + s * 0.02, y: y - s * 0.4 / 13 - 0.05, z, w: s, h: s, t: 0.95 + R() * 0.2 });
      for (let j = 0; j < 4; j++) L.push({ k: 4 + (R() * 3 | 0), x: x + (R() - 0.5) * 2.4, y: y - 0.1, z: z + R() * 0.7, w: 1.7, h: 0.8, t: 0.75 + R() * 0.2 });
    }
    const n = Math.round((own ? 620 : 560) * (0.3 + 0.7 * k)); // the long grass round the rim; low where you look over it
    for (let i = 0; i < n; i++) {
      const th = own ? 3.1416 + (R() - 0.5) * 4.0 + 1.5708 : R() * 6.2832, s = Math.sin(th), far = s < -0.5 && Math.abs(Math.cos(th)) < 0.42, f = (far ? 0.88 : 0.72) + Math.pow(R(), 0.6) * (far ? 0.10 : 0.265), [x, y, z] = at_(I, th, f); if (own && Math.abs(x) < 3.4 && z < 3) continue;
      const u = R(), front = !own && s > 0.55, c = u < 0.60 ? 4 + (R() * 3 | 0) : u < 0.68 ? 7 : u < 0.80 ? 8 : u < 0.92 ? 9 : u < 0.975 ? 10 : 11, z0 = (1.0 + R() * 0.7) * (far ? 0.72 : front ? 0.9 : 1) * (0.75 + 0.25 * k), big = c > 9 && !front && !far ? 1.35 : 1; L.push({ k: c, x, y: y - 0.10, z, w: 1.75 * z0 * big, h: 0.88 * z0 * big, t: 0.85 + R() * 0.35 });
    }
    for (let i = 0; i < (own ? 0 : Math.round(15 * (0.5 + 0.5 * k))); i++) { const th = 0.12 + R() * 2.9, [x, y, z] = at_(I, th, 1.012), s = (0.7 + R() * 0.7) * (0.6 + 0.4 * k); L.push({ k: 12 + (R() * 4 | 0), x, y: y - 0.25 - 5.6 * s, z: z + 0.35, w: 2.8 * s, h: 5.6 * s, t: 0.75 + 0.35 * Math.max(0, -Math.cos(th)) }); }
    const P = PIECES[own ? 3 : Math.floor(I.seed * 7.7) % 4], ky = 0.35 + 0.65 * k, fit = (x, z) => { const q = Math.hypot(x, z), th = Math.atan2(z, x), r = edgeR(I, th) * q; return [I.x + Math.cos(th) * r, I.z + Math.sin(th) * r]; };
    const rm = rockMat(o, I.seed), tm = turfMat(I, trees, o), top = new THREE.Mesh(skin(I, own ? 150 : 110, own ? 40 : 24), tm), body = new THREE.Mesh(rock(P, fit, ky, () => I.y), rm); g.add(top, new THREE.Mesh(sod(I), tm), body); if (L.length) g.add(plants(L));
    // what the shaders measure from is the island's own middle, wherever the world has slid to
    top.onBeforeRender = body.onBeforeRender = () => { const e = g.matrixWorld.elements; o.set(I.x + e[12], I.y + e[13], I.z + e[14]); tm.uniforms.uO2.value.set(o.x, o.z); }; return g;
  }

  /* ---------- crumbs that never got far: little ones with a tree, and loose blocks ---------- */
  const pick = R => (R() < 0.45 ? { k: 'crumb', R: 3.2 + R() * 2.2, y: -30 + R() * 14 } : { k: 'block', R: 1.4 + R() * 2.6, y: -34 + R() * 30 });
  function dress(q, x, y, z, R) {
    if (q.k === 'crumb') { const I = { x, y, z, r: q.R, seed: R() * 10 }, g = new THREE.Group(), o = new THREE.Vector3(x, y, z), k = q.R / 18, L = [], P = PIECES[R() * 4 | 0], h = 3 + R() * 2.4, s = h / 9 * 13, T = [{ x, z, h }], rm = rockMat(o, I.seed), tm = turfMat(I, T, o);
      L.push({ k: R() * 4 | 0, x, y: y - 0.25, z, w: s, h: s }); for (let i = 0; i < 34; i++) { const [a, b, c] = at_(I, R() * 6.283, 0.35 + R() * 0.62); L.push({ k: 4 + (R() * 7 | 0), x: a, y: b - 0.08, z: c, w: 1.2, h: 0.6, t: 0.8 + R() * 0.3 }); }
      const top = new THREE.Mesh(skin(I, 48, 8), tm), body = new THREE.Mesh(rock(P, (a, c) => { const d = Math.hypot(a, c), th = Math.atan2(c, a), r = edgeR(I, th) * d; return [x + Math.cos(th) * r, z + Math.sin(th) * r]; }, k * 1.5, () => y), rm); g.add(top, body, plants(L)); top.onBeforeRender = body.onBeforeRender = () => { const e = g.matrixWorld.elements; o.set(x + e[12], y + e[13], z + e[14]); tm.uniforms.uO2.value.set(o.x, o.z); }; return g; }
    const o = new THREE.Vector3(x, y + 99, z), P = PIECES[4 + (R() * 3 | 0)], g = new THREE.Group(), geo = rock(P, (a, c) => [a, c], 1, () => 0, false), m = new THREE.Mesh(geo, rockMat(o, R() * 9, 0.25)); m.scale.setScalar(q.R); m.position.set(x, y, z); g.add(m); return g;
  }

  /* ---------- cloud that drifts between them, birds, and what a lost ball does to it ---------- */
  const wisp = (w, h, a) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material('vec2 q = vUv * 2.0 - 1.0; float e = smoothstep(1.0, 0.15, length(q * vec2(1.0, 1.05))); float n = fb3(vec3(vUv * uW * 0.05 + vec2(uK - uTime * 0.03, uK), uTime * 0.035 + uK)); float a = e * smoothstep(0.34, 0.80, n + e * 0.18) * uA; gl_FragColor = vec4(film(mix(vec3(0.62, 0.68, 0.80), vec3(0.98, 0.94, 0.90), smoothstep(0.1, 0.8, vUv.y + (n - 0.5)))), a);', { transparent: true, depthWrite: false, head: 'uniform float uK, uA; uniform vec2 uW;', uniforms: { uK: { value: Math.random() * 40 }, uA: { value: a }, uW: { value: new THREE.Vector2(w, h) } } })); m.renderOrder = 4; m.frustumCulled = false; scene.add(m); return m; };
  const WISPS = [[-70, -58, -120, 190, 46, 0.55], [60, -66, -150, 220, 50, 0.6], [0, -72, -96, 170, 40, 0.5], [-20, -46, -240, 260, 44, 0.45], [120, -40, -230, 200, 36, 0.4]].map(([x, y, z, w, h, a], i) => { const m = wisp(w, h, a); return { m, x, y, z, s: i * 2.1 }; });
  const PUFF = Array.from({ length: 9 }, () => { const m = wisp(20, 16, 0); m.visible = false; return { m, t: 9, v: new THREE.Vector3() }; });
  function puff(x, z, k) { for (const p of PUFF) { const a = Math.random() * 6.283; p.t = 0; p.k = k; p.v.set(Math.cos(a) * 7 * k, (4 + Math.random() * 7) * k, Math.sin(a) * 4 * k); p.m.position.set(x + Math.cos(a) * 3, FL + 26, z + Math.sin(a) * 3); p.m.visible = true; } }
  const NB = 9, bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.55, -0.16, 0, 0.1, 0.16, 0, 0.1, 0, 0, 0.62, -0.08, 0, -0.25, -0.12, 0, 0.18, -1.25, 0, 0.28, 0.08, 0, -0.25, 0.12, 0, 0.18, 1.25, 0, 0.28], 3)); bg.setIndex([0, 1, 2, 1, 3, 2, 4, 6, 5, 7, 8, 9]);
  { const a = new Float32Array(NB * 4); for (let i = 0; i < NB; i++) a.set([i * 1.7, 0.8 + (i * 0.37 % 0.5), (i * 7.3 % 10) - 5, (i * 3.9 % 6) - 3], i * 4); bg.setAttribute('aX', new THREE.InstancedBufferAttribute(a, 4)); }
  const birds = new THREE.InstancedMesh(bg, material('out_(vec3(0.030, 0.034, 0.045) + 0.06 * max(N.y, 0.0), 1.0);', { side: THREE.DoubleSide, vertexShader: `attribute vec4 aX; uniform float uTime; varying vec3 vN, vW; varying vec2 vUv; void main(){ vUv = vec2(0.0); float t = uTime * 0.16 + aX.x * 0.12, fl = sin(uTime * 9.0 * aX.y + aX.x * 4.0) * smoothstep(-0.2, 0.5, sin(uTime * 0.9 + aX.x)); vec3 p = position; p.y += abs(p.x) * fl * 0.62; float yaw = -t - 1.5708; vec3 q = vec3(cos(yaw) * p.x + sin(yaw) * p.z, p.y + p.x * 0.28, -sin(yaw) * p.x + cos(yaw) * p.z) * 1.15; vec4 w = vec4(q + vec3(cos(t) * (74.0 + aX.z * 1.4), 16.0 + aX.w + 3.0 * sin(t * 1.7 + aX.x), -190.0 + sin(t) * (46.0 + aX.z)), 1.0); vW = w.xyz; vN = vec3(0.0, 1.0, 0.0); gl_Position = projectionMatrix * viewMatrix * w; }` }), NB); birds.frustumCulled = false; for (let i = 0; i < NB; i++) birds.setMatrixAt(i, new THREE.Matrix4()); scene.add(birds);

  return H.finish({
    island, pick, dress, count: 3, surface(x, z) { puff(x, z, 1.5); }, splash(x, z) { puff(x, z, 1); },
    tick(t, dt) {
      for (const w of WISPS) w.m.position.set(w.x + Math.sin(t * 0.035 + w.s) * 46, w.y + Math.sin(t * 0.11 + w.s) * 3, w.z);
      for (const p of PUFF) if (p.t < 2.6) { p.t += dt; p.m.position.addScaledVector(p.v, dt); p.v.multiplyScalar(Math.exp(-dt * 0.9)); p.m.scale.setScalar(p.k * (0.7 + p.t * 0.55)); p.m.material.uniforms.uA.value = 0.85 * Math.min(1, p.t * 5) * Math.max(0, 1 - p.t / 2.6); if (p.t >= 2.6) p.m.visible = false; }
    },
  });
}
