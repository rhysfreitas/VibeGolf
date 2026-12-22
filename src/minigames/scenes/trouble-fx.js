// Trouble Shooters' live parts (global THREE): everything that comes, goes or moves in front of the pictures. No lights:
// a mesh carries its scene's own light at its corners (tools/trouble/bake/parts.py), and flames, smoke, water, burnt
// ground and cracks are small shaders. All of them go through the pictures' own haze and film tone (LOOK in
// trouble-scene.js, the same numbers as tools/trouble/bake/pack.py), so they sit in the picture. Shaders write finished sRGB.

import { cornerMesh } from './scene-bits.js';
import { local } from '../trouble/ground.js';

const NOISE = `
  float h1(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
  float fb(vec2 p){ return vn(p) * 0.55 + vn(p * 2.1 + 7.3) * 0.29 + vn(p * 4.3 + 1.7) * 0.16; }`;

// look: { L, col, top, k, start, ex, sat, con }
export function createLive(st, look, h) {
  const { scene, renderer } = st, T = { value: 0 }, PX = { value: 400 };
  const U = { uHz: { value: new THREE.Vector4(look.L, look.top, look.k, look.start) }, uHc: { value: new THREE.Vector3(...look.col) }, uGr: { value: new THREE.Vector3(look.ex, look.sat, look.con) }, uT: T, uPx: PX };
  const GL = `uniform vec4 uHz; uniform vec3 uHc, uGr; uniform float uT;
    vec3 fin(vec3 c){ c = max(c * uGr.x, 0.0); vec3 y = clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0); y = mix(12.92 * y, 1.055 * pow(max(y, 1e-4), vec3(0.41667)) - 0.055, step(0.0031, y)); float g = dot(y, vec3(0.3333)); return clamp((clamp(g + (y - g) * uGr.y, 0.0, 1.0) - 0.5) * uGr.z + 0.5, 0.0, 1.0); }
    float hz(float y, float z){ float dy = y - 1.6; dy = abs(dy) < 0.5 ? 0.5 : dy; float d = clamp(exp(-1.6 / uHz.y) * (1.0 - exp(-dy / uHz.y)) * uHz.y / dy, 0.0, 3.0); return (1.0 - exp(-max(z - uHz.w, 0.0) / uHz.x * d)) * uHz.z; }`;
  // pull: a share of the way toward the eye, so a thing lying on the ground wins against the picture's depth without moving on screen
  const shader = (vs, fs, o = {}) => new THREE.ShaderMaterial({ fog: false, toneMapped: false, side: THREE.DoubleSide, transparent: true, depthWrite: false, ...o, uniforms: { ...U, ...(o.uniforms || {}) }, vertexShader: vs, fragmentShader: GL + NOISE + fs });
  const add = (o, ro = 0) => { o.frustumCulled = false; o.renderOrder = ro; scene.add(o); return o; };
  const waits = [];

  /* ---------------- meshes with their light in them ---------------- */
  const solidMat = shader(`attribute vec3 color; varying vec3 vC; varying vec2 vZ;
      void main(){ vec4 p = vec4(position, 1.0);
        #ifdef USE_INSTANCING
        p = instanceMatrix * p;
        #endif
        p = modelMatrix * p; vec4 m = viewMatrix * p; vZ = vec2(p.y, -m.z); m.xyz *= 0.993; vC = color; gl_Position = projectionMatrix * m; }`,
    'varying vec3 vC; varying vec2 vZ; void main(){ gl_FragColor = vec4(mix(vC, fin(uHc), hz(vZ.x, vZ.y)), 1.0); }', { transparent: false, depthWrite: true });
  // a mesh by name; copies share it. mesh(name) is a Group that fills when the file is in
  const geos = {};
  function geo(name) {
    return geos[name] || (geos[name] = cornerMesh(`assets/trouble/${name}.mesh`).then(([m]) => m.geometry));
  }
  function mesh(name) { const g = new THREE.Group(); const w = geo(name).then(q => { const m = new THREE.Mesh(q, solidMat); m.frustumCulled = false; g.add(m); }); waits.push(w); return g; }
  function copies(name, n, ro) { const g = new THREE.Group(), o = { group: add(g, ro), mesh: null, count: 0, set: null }; waits.push(geo(name).then(q => { const m = new THREE.InstancedMesh(q, solidMat, n); m.frustumCulled = false; m.count = 0; g.add(m); o.mesh = m; o.set && o.set(m); })); return o; }

  /* ---------------- marks on the ground ---------------- */
  // a sheet laid over the ground: at(u, v) → [x, d] for u, v in -1..1, or 0..1 where the caller likes
  function drape(at, nu, nv, lift = 0.12, lo = -1) {
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = lo + (1 - lo) * i / nu, v = lo + (1 - lo) * j / nv, [x, d] = at(u, v); pos.push(x, h(x, d) + lift, -d); uv.push(u, v); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; idx.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  }
  const oval = (x, d, rx, rd, rot = 0, lift, n = 14) => drape((u, v) => { const a = u * rx, b = v * rd, c = Math.cos(rot), s = Math.sin(rot); return [x + a * c - b * s, d + a * s + b * c]; }, n, n, lift);
  const markVS = 'varying vec2 vU, vZ; varying vec3 vW; void main(){ vU = uv; vec4 p = modelMatrix * vec4(position, 1.0), m = viewMatrix * p; vW = p.xyz; vZ = vec2(p.y, -m.z); m.xyz *= 1.0 - PULL; gl_Position = projectionMatrix * m; }';
  // body sets `vec3 c` (linear light, or finished where done = true) and `float a`; u: its own uniforms
  const mark = (body, u = {}, { pull = 0.012, done = false, add: glow = false, decl = '' } = {}) => shader(markVS.replace('PULL', pull.toFixed(4)), `${decl} varying vec2 vU, vZ; varying vec3 vW; uniform float uA;
    void main(){ vec3 c = vec3(0.0); float a = 0.0; ${body} a *= uA; if (a < 0.004) discard; float z = hz(vZ.x, vZ.y); ${glow ? 'c *= 1.0 - z;' : done ? 'c = mix(c, fin(uHc), z);' : 'c = fin(mix(c, uHc, z));'} gl_FragColor = vec4(c, a); }`, { uniforms: { uA: { value: 1 }, ...u }, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending });
  const tex = name => { let ok; waits.push(new Promise(r => { ok = r; })); const t = new THREE.TextureLoader().load(`assets/trouble/${name}.webp`, ok, undefined, ok); t.anisotropy = 4; return t; };
  // a plain ragged patch that comes and goes: a colour (sRGB hex), its life in seconds
  const splats = [], BLOB = 'float n = fb(vW.xz * 0.9 + 3.0); a = smoothstep(1.0, 0.72, length(vU) + (n - 0.5) * 0.55); c = uC * (0.82 + 0.36 * fb(vW.xz * 2.7));';
  function splat(x, d, r, hex, life = 5, opacity = 0.85, rot = 0, rd = r) {
    const m = add(new THREE.Mesh(oval(x, d, r * 1.15, rd * 1.15, rot), mark(BLOB, { uC: { value: new THREE.Color().setHex(hex) } }, { done: true, decl: 'uniform vec3 uC;' })), 2);
    m.material.uniforms.uC.value = new THREE.Vector3(hex >> 16 & 255, hex >> 8 & 255, hex & 255).divideScalar(255); const S = { m, t: 0, life, opacity }; m.material.uniforms.uA.value = 0; splats.push(S); return S;
  }
  // a strip along [x, d] points with a front that runs along it: uF metres of it are there. vU.x metres along, vU.y -1..1
  function strip(pts, w, lift = 0.12) {
    const pos = [], uv = [], idx = [], at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    pts.forEach(([x, d], i) => { const p = pts[Math.max(0, i - 1)], q = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / l, nd = -(q[0] - p[0]) / l; for (let k = -2; k <= 2; k++) { const a = x + nx * w * k / 4, b = d + nd * w * k / 4; pos.push(a, h(a, b) + lift, -b); uv.push(at[i], k / 2); } });
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 4; k++) { const a = i * 5 + k; idx.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.userData.len = at[at.length - 1]; return g;
  }

  /* ---------------- soft bits: billboards, one instanced draw ---------------- */
  const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
  const FXN = 200, bits = new Array(FXN).fill(null), bg = quad(), aP = new THREE.InstancedBufferAttribute(new Float32Array(FXN * 4), 4), aC = new THREE.InstancedBufferAttribute(new Float32Array(FXN * 4), 4); let fxI = 0;
  aP.setUsage(THREE.DynamicDrawUsage); aC.setUsage(THREE.DynamicDrawUsage); bg.setAttribute('aP', aP); bg.setAttribute('aC', aC); bg.instanceCount = FXN;
  const bitMesh = add(new THREE.Mesh(bg, shader('attribute vec4 aP, aC; varying vec2 vU, vZ; varying vec4 vC; void main(){ vU = position.xy; vC = aC; vec4 m = viewMatrix * vec4(aP.xyz, 1.0); vZ = vec2(aP.y, -m.z); m.xyz *= 0.985; m.xy += position.xy * aP.w; gl_Position = projectionMatrix * m; }',
    'varying vec2 vU, vZ; varying vec4 vC; void main(){ float s = vC.a, r = length(vU) + (fb(vU * 1.6 + vC.rg * 31.0 + vZ.y) - 0.5) * 0.7; float a = smoothstep(0.95, mix(0.62, 0.0, s), r) * (1.0 - 0.45 * s); if (a < 0.01) discard; vec3 c = vC.rgb * (0.86 + 0.22 * dot(vU, vec2(-0.4, 0.6))); gl_FragColor = vec4(mix(c, fin(uHc), hz(vZ.x, vZ.y)), a); }')), 6); bitMesh.visible = false;
  const farK = (x, z) => Math.max(1, Math.hypot(x, z) / 40);
  // o: { hex, n, speed (outward), up, grav, life, size, grow, soft (0 a clod or a drop, 1 a puff) }; k scales it for distance
  function burst(x, y, z, o, k = farK(x, z)) {
    for (let j = 0; j < (o.n || 20); j++) {
      const a = Math.random() * 6.283, sp = (o.speed == null ? 6 : o.speed) * k * (0.35 + Math.random() * 0.65), i = fxI++ % FXN, hex = Array.isArray(o.hex) ? o.hex[j % o.hex.length] : o.hex, l = 0.85 + Math.random() * 0.3;
      bits[i] = { x, y, z, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: (o.up == null ? 6 : o.up) * k * (0.5 + Math.random() * 0.6), g: (o.grav == null ? 12 : o.grav) * k, t: 0, life: (o.life || 0.9) * (0.7 + Math.random() * 0.5), s: (o.size || 0.3) * k * (0.6 + Math.random() * 0.8), grow: o.grow || 0 };
      aC.setXYZW(i, Math.min(1, (hex >> 16 & 255) / 255 * l), Math.min(1, (hex >> 8 & 255) / 255 * l), Math.min(1, (hex & 255) / 255 * l), o.soft || 0);
    }
    aC.needsUpdate = true;
  }

  /* ---------------- smoke and mist: a column of puffs that climbs and leans, all in the shader ---------------- */
  // o: { x, y, z, r (its foot), n, up (m it climbs), size [at the foot, added by the top], lean (m by the top), life (s), base: [r, g, b] linear, op, warm (lit from below) }
  function column(o) {
    const g = quad(), n = o.n, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([(i + Math.random()) / n, Math.random(), Math.random(), Math.random()], i * 4);
    g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const u = { uO: { value: new THREE.Vector3(o.x, o.y, o.z) }, uR: { value: new THREE.Vector4(o.r, o.up, o.size[0], o.size[1]) }, uW: { value: new THREE.Vector3(1, 0, o.lean || 0) }, uB: { value: new THREE.Vector3(...o.base) }, uK: { value: new THREE.Vector3(o.life, o.op, o.warm || 0) }, uG: { value: 1 } };
    const m = new THREE.Mesh(g, shader(`attribute vec4 aS; uniform vec3 uO, uW, uK; uniform vec4 uR; uniform float uT, uG; varying vec2 vU, vZ; varying vec3 vS;
      void main(){ float u = fract(aS.x + uT / uK.x), ta = aS.y * 6.283; vec2 q = vec2(cos(ta), sin(ta)) * sqrt(aS.z); float s = (uR.x * 0.3 + uR.z + uR.w * pow(u, 0.8)) * (0.7 + 0.5 * aS.w);
        vec3 p = uO + vec3(q.x * (uR.x * 0.7 + s * 0.35 * u), uR.y * u, q.y * (uR.x * 0.7 + s * 0.35 * u)) * vec3(1.0, uG, 1.0); p.xz += uW.xy * uW.z * pow(u, 1.6) * uG;
        vec4 m = viewMatrix * vec4(p, 1.0); vZ = vec2(p.y, -m.z); m.xyz *= 0.985; m.xy += position.xy * s * 1.35 * mix(0.5, 1.0, uG); vU = position.xy; vS = vec3(aS.zw * 37.0, u); gl_Position = projectionMatrix * m; }`,
    `uniform vec3 uB, uK; varying vec2 vU, vZ; varying vec3 vS;
      void main(){ float n = fb(vU * 1.9 + vS.xy + vec2(0.0, -uT * 0.12)) - 0.5, r = clamp(1.0 - length(vU) - 0.75 * n, 0.0, 1.0), u = vS.z; float a = pow(r * r * (3.0 - 2.0 * r), 0.8) * uK.y * pow(1.0 - u, 0.55) * min(1.0, 0.15 + u * 7.0); if (a < 0.008) discard;
        float lit = clamp(0.5 - 0.5 * vU.x + 0.35 * vU.y + 0.5 * n, 0.0, 1.2); vec3 c = uB * (0.75 + 0.9 * u) * (0.55 + 1.9 * lit * mix(vec3(1.0), vec3(1.0, 0.8, 0.6), uK.z)) + uK.z * vec3(1.1, 0.33, 0.06) * max(0.0, 0.22 - u) * 2.0 * clamp(0.4 - vU.y, 0.0, 1.0);
        gl_FragColor = vec4(fin(mix(c, uHc, hz(vZ.x, vZ.y))), a); }`, { uniforms: u }));
    m.userData.wind = (x, z) => u.uW.value.set(x, z, o.lean || 0); m.userData.grow = v => { u.uG.value = v; }; m.userData.op = v => { u.uK.value.y = o.op * v; }; m.frustumCulled = false; m.renderOrder = 5; return m;
  }

  /* ---------------- flames: tall ragged sheets ---------------- */
  // list: [x, y, z, height, width] each
  function flames(list) {
    const g = quad(), n = list.length, a = new Float32Array(n * 4), b = new Float32Array(n * 2); list.forEach((q, i) => { a.set([q[0], q[1], q[2], q[3]], i * 4); b.set([q[4], Math.random() * 90], i * 2); });
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(b, 2)); g.instanceCount = n;
    const m = new THREE.Mesh(g, shader('attribute vec4 aP; attribute vec2 aQ; uniform float uG; varying vec2 vU, vZ; varying float vS; void main(){ vU = position.xy * 0.5 + 0.5; vS = aQ.y; vec4 m = viewMatrix * vec4(aP.xyz + vec3(0.0, vU.y * aP.w * uG - 0.15, 0.0), 1.0); vZ = vec2(aP.y, -m.z); m.xyz *= 0.985; m.x += position.x * 0.5 * aQ.x; gl_Position = projectionMatrix * m; }',
      `varying vec2 vU, vZ; varying float vS; uniform float uG;
      void main(){ float v = vU.y; vec2 p = vec2(vU.x * 1.5 + vS, v * 1.25 - uT * 1.35 + vS); float w = fb(p * 2.0) - 0.5, uu = vU.x - 0.5 + w * v * 1.5, wd = (1.0 - v) * (0.40 + v * 0.35);
        float k = clamp(1.0 - abs(uu) / max(wd, 0.001), 0.0, 1.0) * smoothstep(0.0, 0.08, v); k *= smoothstep(0.18, 0.62, fb(vec2(vU.x * 4.4 + vS * 2.0, v * 3.2 - uT * 2.3))); if (k < 0.02) discard;
        vec3 c = fin(mix(vec3(1.0, 0.10, 0.006), vec3(1.0, 0.46, 0.08), smoothstep(0.12, 0.8, k)) * (0.30 + pow(k, 1.3) * 2.7)); float a = smoothstep(0.02, 0.35, k) * (1.0 - 0.45 * hz(vZ.x, vZ.y)); gl_FragColor = vec4(c * a, a * 0.75); }`,
      { uniforms: { uG: { value: 1 } }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    m.userData.grow = v => { m.material.uniforms.uG.value = v; }; m.frustumCulled = false; m.renderOrder = 4; return m;
  }

  /* ---------------- thrown water: drops that fly, strike the sloping face and run down it ---------------- */
  // o: { p: [x, y, z], out: [x, z] (level, away from the face), v (m/s), n, up, spread, tan (the face's slope), floor (y it ends at), size, run (m/s down the face), lit }
  function spout(o) {
    const g = new THREE.BufferGeometry(), a = new Float32Array(o.n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(o.n * 3), 3)); g.setAttribute('aS', new THREE.BufferAttribute(a, 4));
    const u = { uO: { value: new THREE.Vector3(...o.p) }, uD: { value: new THREE.Vector2(...o.out) }, uV: { value: new THREE.Vector4(o.v, o.up == null ? 0.12 : o.up, o.spread, o.tan) }, uF: { value: new THREE.Vector4(o.floor, o.size[0], o.size[1], o.run) }, uA: { value: 1 }, uFl: { value: 0 } };
    const m = new THREE.Points(g, shader(`attribute vec4 aS; uniform vec3 uO; uniform vec2 uD; uniform vec4 uV, uF; uniform float uT, uPx, uFl; varying float vA, vZ, vY, vR;
      float ga(float a){ return (fract(a * 7.31) + fract(a * 13.7) + fract(a * 29.3) - 1.5) * 1.1; }
      void main(){ float v = uV.x * (1.0 + 0.10 * ga(aS.x)), side = ga(aS.y) * uV.z, vy = v * (uV.y + 0.10 * ga(aS.z)), hit = max(0.02, (vy + v * uV.w) / 4.905), hh = v * hit, drop = max(0.5, uO.y - hh * uV.w - (uF.x + uFl)), full = drop / uV.w, run = full * sqrt(1.0 + uV.w * uV.w) / uF.w;
        float t = fract(aS.w + uT / (hit + run) * (0.92 + 0.16 * aS.x)) * (hit + run), r = 0.0; vec2 n = vec2(-uD.y, uD.x); vec3 p;
        if (t < hit) { p = uO + vec3(uD.x, 0.0, uD.y) * v * t + vec3(n.x, 0.0, n.y) * v * side * t; p.y += vy * t - 4.905 * t * t; r = uF.y * (1.0 + 0.7 * t); vA = 0.8; }
        else { float q = (t - hit) / run, d2 = hh + full * q; p = uO + vec3(uD.x, 0.0, uD.y) * d2 + vec3(n.x, 0.0, n.y) * (v * side * hit + ga(aS.z) * (0.18 + 0.035 * d2) * uV.x * 0.22); p.y = uO.y - d2 * uV.w + 0.25; r = uF.z; vA = 0.62 * (1.0 - 0.4 * q); }
        vec4 m = viewMatrix * vec4(p, 1.0); vZ = -m.z; vY = p.y; m.xyz *= 0.985; vR = 0.7 + 0.5 * aS.y; float px = r * (0.6 + 0.8 * aS.x) * projectionMatrix[1][1] * uPx / vZ * 2.4; vA *= min(1.0, px / 1.6); gl_PointSize = max(1.6, px); gl_Position = projectionMatrix * m; }`,
    'uniform float uA; varying float vA, vZ, vY, vR; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float a = vA * uA * exp(-dot(q, q) * 2.2) * step(dot(q, q), 1.0); if (a < 0.01) discard; vec3 c = vec3(0.80, 0.90, 0.98) * (0.9 - 0.25 * q.x - 0.2 * q.y) * vR; gl_FragColor = vec4(fin(mix(c, uHc, hz(vY, vZ))), a); }', { uniforms: u }));
    m.userData.op = v => { u.uA.value = v; }; m.userData.floor = v => { u.uFl.value = v; }; m.frustumCulled = false; m.renderOrder = 4; return m;
  }

  function step(clock, dt) {
    T.value = clock % 3600; PX.value = (renderer.domElement.height || 400) / 2;
    let any = false;
    for (let i = 0; i < FXN; i++) {
      const b = bits[i]; if (!b) continue; any = true;
      b.t += dt; b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      const u = b.t / b.life; aP.setXYZW(i, b.x, b.y, b.z, u >= 1 ? 0 : b.s * (1 + b.grow * u) * (1 - u * u)); if (u >= 1) bits[i] = null;
    }
    bitMesh.visible = any; if (any) aP.needsUpdate = true;
    for (let k = splats.length - 1; k >= 0; k--) { const S = splats[k]; S.t += dt; S.m.material.uniforms.uA.value = S.opacity * Math.min(1, S.t / 0.25) * Math.min(1, Math.max(0, (S.life - S.t) / 1.2)); if (S.t > S.life) { scene.remove(S.m); S.m.geometry.dispose(); S.m.material.dispose(); splats.splice(k, 1); } }
  }
  return { add, mesh, copies, drape, oval, mark, strip, tex, splat, burst, farK, column, flames, spout, step, shader, markVS, ready: () => Promise.all(waits), local };
}
