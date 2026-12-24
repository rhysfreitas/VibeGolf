// Everything round the Practice Ground's campus: the river valley, its woods, the city over the river and the dusk sky
// (global THREE). The land is src/world/valley-land.js; the campus draws its own ground inside BOX. Trees are pictures
// of scanned trees (Poly Haven, CC0; tools/practice/bake/) with their normals, so they take the sky and the floods.
import { fbm, rng, sstep, GLSL_NOISE } from './stage.js';
import { valleyH, river, coreDist, BOX, WATER } from './valley-land.js';

export const SET = [-0.2334, -0.9724];                                   // where the sun went down
// the dusk sky as display colour by direction; the haze, the water and the towers' glass all read the same one
export const SKY = `
  float rdg(float az, float f, float s){ return vn(vec2(az * f + s, s * 3.1)) * 0.65 + vn(vec2(az * f * 2.7 + s, s)) * 0.35; }
  vec3 skyBase(vec3 d){
    float e = max(d.y, 0.0); vec2 hz = normalize(d.xz + 1e-5); float a = dot(hz, vec2(${SET[0]}, ${SET[1]})), tw = pow(a * 0.5 + 0.5, 2.0);
    vec3 zen = vec3(0.115,0.165,0.345), mid = vec3(0.30,0.36,0.575), low = vec3(0.56,0.545,0.70);
    vec3 c = mix(low, mid, smoothstep(0.02, 0.24, e)); c = mix(c, zen, smoothstep(0.18, 0.85, e));
    vec3 gl = mix(vec3(1.0,0.69,0.42), vec3(0.98,0.60,0.53), smoothstep(0.0, 0.08, e)); gl = mix(gl, vec3(0.66,0.54,0.72), smoothstep(0.07, 0.24, e));
    c = mix(c, gl, (1.0 - smoothstep(0.0, 0.30, e)) * (0.10 + 0.88 * tw * tw));
    float b = pow(max(-a, 0.0), 1.5);
    c = mix(c, vec3(0.40,0.41,0.55), b * (1.0 - smoothstep(0.0, 0.08, e)) * 0.7);
    c += vec3(0.16,0.07,0.10) * b * exp(-pow((e - 0.12) / 0.05, 2.0));
    return c;
  }
  vec3 skyCol(vec3 d){
    float e = d.y, az = atan(d.x, -d.z); vec3 c = skyBase(d); vec2 hz = normalize(d.xz + 1e-5); float tw = pow(dot(hz, vec2(${SET[0]}, ${SET[1]})) * 0.5 + 0.5, 2.0);
    // high thin cloud in long combed bands, lit from under by the glow; a broken bank low over the city
    vec2 q = d.xz / max(e + 0.09, 0.05);
    float w = fb(q * vec2(0.34, 0.9) + vec2(fb(q * 0.5) * 1.3, 2.0)), s = fb(q * vec2(1.1, 4.2) + 9.0);
    float hi = smoothstep(0.46, 0.82, w * 0.72 + s * 0.34) * smoothstep(0.03, 0.14, e) * (1.0 - smoothstep(0.55, 0.95, e));
    vec3 lit = mix(vec3(0.52,0.47,0.62), vec3(1.0,0.70,0.60), clamp(tw * 1.1 * (1.0 - e * 0.9), 0.0, 1.0));
    c = mix(c, lit, hi * 0.72);
    float n = fb(vec2(az * 3.0 + 3.0, e * 26.0)) * 0.65 + fb(vec2(az * 9.0, e * 60.0)) * 0.35;
    float lo = smoothstep(0.53, 0.70, n) * smoothstep(0.02, 0.05, e) * (1.0 - smoothstep(0.10, 0.22, e));
    c = mix(c, mix(vec3(0.44,0.39,0.54), vec3(1.0,0.66,0.47), tw) * (1.06 - e * 1.6), lo * 0.75);
    // far hills, two ranges of them, blue in the haze
    float r1 = 0.012 + 0.030 * rdg(az, 3.1, 2.0), r2 = 0.004 + 0.022 * rdg(az, 5.3, 7.0);
    c = mix(c, mix(vec3(0.45,0.43,0.60), vec3(0.80,0.56,0.55), tw), smoothstep(r1 + 0.0012, r1 - 0.0012, e) * 0.75);
    c = mix(c, mix(vec3(0.33,0.34,0.50), vec3(0.60,0.44,0.50), tw), smoothstep(r2 + 0.0012, r2 - 0.0012, e) * 0.8);
    vec3 g = floor(d * 380.0); c += vec3(0.8,0.85,1.0) * step(0.9982, h21(g.xy + g.z * 17.0)) * smoothstep(0.45, 0.8, e) * 0.4 * (1.0 - hi);
    return c;
  }`;
// linear light to the screen, as the renderer's own ACES at exposure 1
const FIN = `
  vec3 fin(vec3 c){ c /= 0.6; c = mat3(0.59719,0.076,0.0284,0.35458,0.90834,0.13383,0.04823,0.01566,0.83777) * c;
    vec3 a = c * (c + 0.0245786) - 0.000090537, b = c * (0.983729 * c + 0.4329510) + 0.238081; c = a / b;
    c = clamp(mat3(1.60475,-0.10208,-0.00327,-0.53108,1.10813,-0.07276,-0.07367,-0.00605,1.07602) * c, 0.0, 1.0);
    return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(0.41666)) - 0.055, step(0.0031308, c)); }
  // the air: thicker low down in the valley, its colour the sky's just over the horizon that way
  vec3 air(vec3 c, vec3 P, vec3 eye){ vec3 v = P - eye; float D = length(v), k = 1.0 - exp(-D / 11000.0 - D / 4200.0 * exp(-max(P.y + 10.0, 0.0) / 70.0));
    return mix(c, skyBase(normalize(vec3(v.x, D * 0.035, v.z))) * vec3(0.86,0.88,0.95), k * 0.93); }`;
// what the dusk sky gives a surface: blue from overhead, the last warmth from the west
const AMB = `
  vec3 dusk(vec3 n){ vec3 s = normalize(vec3(${SET[0]}, 0.22, ${SET[1]}));
    return mix(vec3(0.16,0.17,0.17), vec3(0.62,0.70,1.02), n.y * 0.5 + 0.5) * 0.86 + vec3(1.25,0.62,0.34) * pow(max(dot(n, s) * 0.6 + 0.4, 0.0), 2.0) * 0.8; }`;
const LIN = GLSL_NOISE.includes('vec3 lin(') ? '' : 'vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }';
export const COMMON = GLSL_NOISE + LIN + SKY + FIN + AMB;

// the sky never changes, so it is worked out once into a picture (round the horizon by height, finer low down)
export function skyMaterial(renderer) {
  const rt = new THREE.WebGLRenderTarget(4096, 1024, { generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); rt.texture.wrapS = THREE.RepeatWrapping;
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 vUv; ${COMMON} void main(){ float az = (vUv.x - 0.5) * 6.2831853, e = vUv.y * vUv.y * 1.5708; gl_FragColor = vec4(skyCol(vec3(sin(az) * cos(e), sin(e), -cos(az) * cos(e))) + (h21(gl_FragCoord.xy) - 0.5) / 160.0, 1.0); }` }));
  const s = new THREE.Scene(); s.add(q); q.frustumCulled = false; renderer.setRenderTarget(rt); renderer.render(s, new THREE.Camera()); renderer.setRenderTarget(null); q.material.dispose();
  return new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uS: { value: rt.texture } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vP; uniform sampler2D uS; void main(){ vec3 d = normalize(vP); float e = asin(clamp(d.y, 0.0, 1.0)); gl_FragColor = vec4(texture2D(uS, vec2(atan(d.x, -d.z) / 6.2831853 + 0.5, sqrt(e / 1.5708))).rgb, 1.0); }' });
}

// the sheet's cells: [kind, u, v, w, h, width over height]
const CELLS = [['ts', 0.03516, 0.50195, 0.17969, 0.48828, 0.736], ['i1', 0.26562, 0.50195, 0.21875, 0.48828, 0.896], ['jac', 0.50293, 0.50195, 0.24414, 0.40527, 1.20482], ['i2', 0.75293, 0.50195, 0.24414, 0.37793, 1.29199], ['ts', 0.04346, 0.00195, 0.16309, 0.48828, 0.668], ['jac', 0.25293, 0.00195, 0.24414, 0.42188, 1.15741], ['fa', 0.52197, 0.00195, 0.08057, 0.48828, 0.33], ['fb', 0.63867, 0.00195, 0.09766, 0.48828, 0.4], ['fs', 0.75293, 0.00195, 0.11914, 0.375, 0.63542], ['fa', 0.89648, 0.00195, 0.08203, 0.48828, 0.336]];
const BROAD = [0, 1, 2, 4, 5, 2], CONE = [6, 8, 8, 9, 7];
const load = (u, srgb) => { const t = new THREE.TextureLoader().load(u); if (srgb) t.encoding = THREE.LinearEncoding; t.anisotropy = 4; return t; };

// near: [x, z, height, conifer] for the campus's own trees; pool(x, z): the floods' light there; clear(x, z): no wild tree
export function createValley({ root, uOff, uTime, lmap, lbox, G, clear, pool, coarse }) {
  const group = new THREE.Group(); group.userData.keep = true; root.add(group);
  const sm = (u, vs, fs, o = {}) => new THREE.ShaderMaterial({ fog: false, uniforms: { uOff, uTime, ...u }, vertexShader: vs, fragmentShader: fs, ...o });
  const turf = load('assets/aerie/tex/turf_d.webp'); turf.wrapS = turf.wrapT = THREE.RepeatWrapping;
  // how wooded a spot is, 0 to 1
  const wood = (x, z) => {
    const R = river(x, z), o = coreDist(x, z), n = fbm(x / 95 + 31, z / 95 + 12);
    if (R.d < 6) return 0;
    if (R.side > 0) { const h = valleyH(x, z); return sstep(0.5, 0.62, n + 0.55 * sstep(12, 34, h) + 0.24 * (1 - sstep(10, 40, R.d))); }
    const west = sstep(-210, -260, x) * sstep(-150, -60, z), back = sstep(-372, -400, z);
    return Math.max(0, Math.min(1, sstep(0.26, 0.42, n + 0.3 * sstep(0, 60, o)) * (1 - 0.75 * west) * (1 - 0.45 * back * (x < 150 ? 1 : 0)) + sstep(8, 26, valleyH(x, z))));
  };

  /* the land outside the campus's box: 10 m squares near, opening out toward the horizon */
  {
    const axis = (a, b) => { const s = [a, b], out = []; let v = a, st = 9; while (v > -7000) { v -= st; if (a - v > 420) st *= 1.13; out.push(v); } out.reverse(); for (let q = a; q < b - 1; q += (b - a) / Math.round((b - a) / 9)) out.push(q); v = b; st = 9; out.push(b); while (v < 7000) { v += st; if (v - b > 420) st *= 1.13; out.push(v); } void s; return out; };
    const X = axis(BOX.x0, BOX.x1), Z = axis(BOX.z0, BOX.z1), P = [], N = [], F = [], I = [], nx = X.length;
    for (const z of Z) for (const x of X) {
      const h = valleyH(x, z), e = 4, gx = (valleyH(x + e, z) - valleyH(x - e, z)) / (2 * e), gz = (valleyH(x, z + e) - valleyH(x, z - e)) / (2 * e), l = Math.hypot(gx, 1, gz);
      P.push(x, h, z); N.push(-gx / l, 1 / l, -gz / l); F.push(wood(x, z));
    }
    for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const cx = (X[i] + X[i + 1]) / 2, cz = (Z[j] + Z[j + 1]) / 2; if (cx > BOX.x0 && cx < BOX.x1 && cz > BOX.z0 && cz < BOX.z1) continue;
      const a = j * nx + i; I.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(F, 1)); g.setIndex(I);
    const m = new THREE.Mesh(g, sm({ uTurf: { value: turf }, uLmap: { value: lmap }, uLbox: { value: lbox } },
      'attribute float aW; varying float vW; varying vec3 vP, vN; void main(){ vW = aW; vN = normal; vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      `varying float vW; varying vec3 vP, vN; uniform vec2 uOff; uniform sampler2D uTurf, uLmap; uniform vec4 uLbox; ${COMMON}
      void main(){ vec2 p = vP.xz + uOff; float D = length(vP - cameraPosition); vec3 n = normalize(vN);
        float t = texture2D(uTurf, p / 7.0).g * 0.6 + texture2D(uTurf, p / 31.0).g * 0.4, big = fb(p * 0.021), md = fb(p * 0.09);
        vec3 gr = mix(lin(vec3(0.28,0.37,0.19)), lin(vec3(0.46,0.45,0.27)), smoothstep(0.40, 0.70, big)) * (0.55 + 0.9 * t) * (0.75 + 0.5 * md);
        // under the woods: leaf litter near; from far off the crowns themselves, lumpy and lit from above
        float cr = fb(p * 0.13) * 0.6 + vn(p * 0.31) * 0.4;
        vec3 fl = mix(lin(vec3(0.19,0.21,0.12)), lin(vec3(0.19,0.28,0.15)) * (0.35 + 1.2 * cr), smoothstep(220.0, 700.0, D));
        vec3 c = mix(gr, fl, smoothstep(0.25, 0.75, vW + (md - 0.5) * 0.5));
        // the cut bank: pale earth where it is steep, shingle along the water
        c = mix(c, lin(vec3(0.52,0.46,0.37)) * (0.55 + 0.8 * fb(vec2(p.x + p.y, vP.y * 5.0) * 0.4)), smoothstep(0.80, 0.70, n.y) * (1.0 - vW * 0.7));
        c = mix(c, lin(vec3(0.58,0.54,0.47)) * (0.6 + 0.7 * vn(p * 1.7)), smoothstep(${(WATER + 2.2).toFixed(1)}, ${(WATER + 0.8).toFixed(1)}, vP.y + md * 1.6));
        c *= 1.0 - 0.45 * smoothstep(${(WATER + 0.35).toFixed(2)}, ${(WATER + 0.02).toFixed(2)}, vP.y);
        vec2 lu = (p - uLbox.xy) / uLbox.zw; float L = (lu.x > 0.0 && lu.x < 1.0 && lu.y > 0.0 && lu.y < 1.0) ? max(texture2D(uLmap, lu).r * 1.25 - 0.17, 0.0) : 0.0;
        c *= dusk(n) * 0.55 + vec3(1.0, 0.93, 0.8) * L * 0.8;
        // streets and houses over the river, warm points along a loose grid
        float cd = smoothstep(1050.0, 1500.0, -p.y) * (1.0 - smoothstep(0.75, 1.05, abs(atan(p.x, -p.y)))) * (1.0 - vW);
        if (cd > 0.0) { vec2 s = floor(p / 26.0); float on = step(0.80, h21(s)); vec2 f = fract(p / 26.0) - 0.5; c += vec3(1.0, 0.62, 0.30) * on * cd * (0.10 + 0.9 * exp(-dot(f, f) * 26.0)); }
        gl_FragColor = vec4(air(fin(c), vP, cameraPosition), 1.0); }`));
    m.frustumCulled = false; group.add(m);
  }

  /* the river: the sky and the dark banks in it, long ripples, the city's lights drawn out down it */
  {
    const g = new THREE.PlaneGeometry(9000, 9000, 1, 1); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, sm({}, 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      `varying vec3 vP; uniform vec2 uOff; uniform float uTime; ${COMMON}
      void main(){ vec2 p = vP.xz + uOff; vec3 v = normalize(vP - cameraPosition); float D = length(vP - cameraPosition), k = 1.0 / (1.0 + D * 0.0022);
        vec2 r = vec2(vn(p * vec2(0.22,0.5) + uTime * 0.18) - 0.5, vn(p * vec2(0.5,0.21) - uTime * 0.15 + 7.0) - 0.5) * 0.10 * k + (vec2(vn(p * 1.3 + uTime * 0.5), vn(p * 1.1 - uTime * 0.4)) - 0.5) * 0.05 * k;
        r *= 0.35 + 0.9 * smoothstep(0.35, 0.7, fb(p * 0.012 + 3.0));                       // slick and ruffled reaches
        vec3 n = normalize(vec3(r.x, 1.0, r.y)), q = reflect(v, n); q.y = abs(q.y);
        float az = atan(q.x, -q.z), bank = 0.05 + 0.09 * vn(vec2(az * 7.0, 1.0));
        vec3 c = skyBase(q); c = mix(c, vec3(0.13,0.16,0.17), smoothstep(bank, bank * 0.55, q.y) * 0.75 * (1.0 - smoothstep(700.0, 1600.0, D)));
        float f = 0.03 + 0.97 * pow(1.0 - max(dot(-v, n), 0.0), 4.0);
        c = mix(vec3(0.09,0.13,0.17), c, clamp(f * 1.15 + 0.12, 0.0, 1.0));
        float ca = exp(-pow((az + 0.08) / 0.34, 2.0)); c += vec3(1.0,0.70,0.40) * ca * smoothstep(0.80, 0.97, vn(vec2(az * 95.0, 3.0))) * 0.32 * smoothstep(0.02, 0.10, q.y) * (1.0 - smoothstep(0.10, 0.45, q.y)) * (0.5 + vn(p * vec2(0.3, 0.9)));
        gl_FragColor = vec4(air(c, vP, cameraPosition), 1.0); }`));
    m.position.y = WATER; m.renderOrder = 1; group.add(m);
  }

  /* the trees */
  const treeD = load('assets/practice/trees_d.webp', true), treeN = load('assets/practice/trees_n.webp');
  const treeMat = sm({ uD: { value: treeD }, uN: { value: treeN } }, `attribute vec4 aA, aUV; attribute vec3 aT; varying vec2 vUv; varying vec3 vP, vR, vB, vT; varying float vL, vH;
      void main(){ vec3 b = (modelMatrix * vec4(aA.xyz, 1.0)).xyz, to = cameraPosition - b; to.y = 0.0; to = normalize(to); vec3 r = vec3(to.z, 0.0, -to.x); vR = r; vB = to;
        float fl = aT.z < 0.0 ? -1.0 : 1.0, h = aA.w; vec3 w = b + r * position.x * h * abs(aT.z) + vec3(0.0, position.y * h, 0.0);
        vUv = aUV.xy + vec2(position.x * fl + 0.5, position.y) * aUV.zw; vP = w; vL = aT.y; vT = vec3(aT.x, fl, 0.0); vH = position.y; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    `varying vec2 vUv; varying vec3 vP, vR, vB, vT; varying float vL, vH; uniform sampler2D uD, uN; ${COMMON}
      void main(){ vec4 t = texture2D(uD, vUv); vec2 fw = fwidth(vUv * vec2(2048.0, 1024.0)); float lod = max(0.0, log2(max(fw.x, fw.y)));
        float a = t.a * (1.0 + lod * 0.28); a = clamp((a - 0.45) / max(fwidth(a), 0.02) + 0.5, 0.0, 1.0); if (a < 0.08) discard;
        vec3 m = texture2D(uN, vUv).xyz * 2.0 - 1.0, n = normalize(vR * m.x * vT.y + vec3(0.0, m.y, 0.0) + vB * m.z);
        vec3 al = pow(t.rgb, vec3(2.2)); float g = dot(al, vec3(0.3,0.6,0.1)); al = mix(vec3(g), al, 0.95) * mix(vec3(1.0,1.02,1.05), vec3(1.12,1.0,0.78), max(vT.x, 0.0)) * (1.0 + min(vT.x, 0.0) * 0.35);
        vec3 c = al * 1.42 * (dusk(n) * mix(0.42, 1.0, smoothstep(0.0, 0.75, vH)) + vec3(1.0,0.92,0.76) * vL * max(0.35 + 0.65 * m.z, 0.0) * mix(1.0, 0.45, vH) * 1.5);
        gl_FragColor = vec4(air(fin(c), vP, cameraPosition), a); }`, { side: THREE.DoubleSide });
  treeMat.alphaToCoverage = true; treeMat.extensions.derivatives = true;
  function plant(list, order) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const A = [], U = [], T = [];
    for (const [x, z, h, cell, tint, flip] of list) { const c = CELLS[cell]; A.push(x, G(x, z) - (cell === 6 || cell === 7 || cell === 9 ? 0.2 * h : 0.25), z, h); U.push(c[1], c[2], c[3], c[4]); T.push(cell === 1 || cell === 3 ? tint * 0.3 - 0.9 : tint, pool(x, z), c[5] * flip); }
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); g.setAttribute('aUV', new THREE.InstancedBufferAttribute(new Float32Array(U), 4)); g.setAttribute('aT', new THREE.InstancedBufferAttribute(new Float32Array(T), 3));
    g.instanceCount = list.length; const m = new THREE.Mesh(g, treeMat); m.frustumCulled = false; m.renderOrder = order; group.add(m);
  }
  const near = [], far = [], R = rng(404);
  const tree = (x, z, h) => { const grove = fbm(x / 70 + 50, z / 70 + 2), con = R() < sstep(0.40, 0.62, grove + 0.004 * valleyH(x, z)), cell = con ? CONE[(R() * 5) | 0] : BROAD[(R() * 6) | 0]; return [x, z, h * (con ? 1.18 : 1) * (0.78 + R() * 0.45), cell, con ? R() * 0.15 : Math.pow(R(), 1.6), R() < 0.5 ? -1 : 1]; };
  for (let z = 210; z > -560; z -= 8.5) for (let x = -430; x < 420; x += 8.5) {
    const px = x + (R() - 0.5) * 8, pz = z + (R() - 0.5) * 8; if (clear(px, pz) || R() > wood(px, pz)) continue;
    const o = coreDist(px, pz), end = pz < -365 && px < 130 && px > -120;
    near.push(tree(px, pz, end ? 8.5 : 12 + 5 * sstep(0, 80, o)));
  }
  for (let r = 0; r < 5200; r++) {                                     // the bluffs and the plain, thinner with distance
    const d = 300 + 2100 * Math.pow(R(), 1.35), a = R() * 6.2832, x = -20 + Math.sin(a) * d, z = -120 - Math.cos(a) * d;
    if ((x > -432 && x < 422 && z < 212 && z > -562) || R() > wood(x, z)) continue;
    far.push(tree(x, z, 15 + d * 0.0035));
  }
  const byZ = (a, b) => b[1] - a[1]; near.sort(byZ); far.sort(byZ);
  plant(near, 0); plant(far, 0);

  /* the city over the river */
  {
    const P = [], N = [], U = [], B = [], S = rng(77);
    const face = (a, b, y0, y1, seed, type, lit, w) => { const nx = b[1] - a[1], nz = -(b[0] - a[0]), l = Math.hypot(nx, nz) || 1;
      for (const [q, y, u] of [[a, y0, 0], [b, y0, w], [b, y1, w], [a, y0, 0], [b, y1, w], [a, y1, 0]]) { P.push(q[0], y, q[1]); N.push(nx / l, 0, nz / l); U.push(u, y - y0, y1 - y0); B.push(seed, type, lit); } };
    // a prism on any outline (points clockwise seen from above so the faces look out), with its roof
    const prism = (pts, y0, y1, type, lit) => { const seed = S() * 100; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; face(a, b, y0, y1, seed + i, type, lit, Math.hypot(b[0] - a[0], b[1] - a[1])); });
      const c = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]); pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; for (const q of [a, c, b]) { P.push(q[0], y1, q[1]); N.push(0, 1, 0); U.push(0, 0, 1); B.push(seed, 9, 0); } }); };
    const rect = (x, z, w, d, a) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => [x + u * Math.cos(a) - v * Math.sin(a), z + u * Math.sin(a) + v * Math.cos(a)]);
    const ngon = (x, z, r, n, a) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(a + i / n * 6.2832), z + r * Math.sin(a + i / n * 6.2832)]);
    const glows = [];
    const tower = (x, z, h, w, a) => {
      const y = valleyH(x, z) - 4, k = S(), type = S() < 0.5 ? 0 : S() < 0.6 ? 1 : 2, lit = 0.12 + S() * 0.30;
      if (k < 0.30) { let t = y; const n = 2 + (S() * 3 | 0); for (let i = 0; i < n; i++) { const f = 1 - i * 0.2, t1 = y + h * (i === n - 1 ? 1 : 0.45 + 0.5 * i / n + 0.05 * S()); prism(rect(x, z, w * f, w * 0.85 * f, a), t, t1, type, lit); t = t1; } prism(rect(x, z, 3, 3, a), t, t + h * 0.12, 8, 0); }
      else if (k < 0.45) prism(ngon(x, z, w * 0.56, 12, a), y, y + h, 0, lit);
      else if (k < 0.58) { prism(ngon(x, z, w * 0.62, 6, a), y, y + h * 0.9, type, lit); prism(ngon(x, z, w * 0.4, 6, a), y + h * 0.9, y + h, 8, 0.8); }
      else { prism(rect(x, z, w, w * (0.6 + 0.4 * S()), a), y, y + h, type, lit); if (S() < 0.7) prism(rect(x + w * 0.1, z, w * 0.45, w * 0.4, a), y + h, y + h + 6 + S() * 9, 8, 0); if (S() < 0.3) prism(rect(x, z, w * 1.5, w * 1.3, a), y, y + h * 0.18, 1, lit); }
      if (h > 190 && S() < 0.7) glows.push([x, y + h * 1.12 + 4, z, 16, 0xff3a30, 0.9, 1 + S() * 6]);
    };
    for (let i = 0; i < 210; i++) { const u = (S() + S() + S()) / 1.5 - 1, x = -190 + u * 1500, z = -2650 - S() * 1200, core = Math.exp(-(((x + 190) / 430) ** 2)), h = (40 + 75 * S()) * (1 + 2.5 * core * (0.25 + S() * 0.95)); if (river(x, z).d < 50) continue; tower(x, z, h, 26 + S() * 26, (S() < 0.7 ? 0.35 : -0.5) + (S() - 0.5) * 0.1); }
    for (let i = 0; i < 850; i++) { const x = -100 + (S() - 0.5) * 4600, z = -1500 - S() * 2300, r = river(x, z); if (r.d < 40 || r.side < 0 || valleyH(x, z) > 24) continue; const h = 7 + 22 * S() * S() + 18 * S() * Math.exp(-(((x + 190) / 900) ** 2)) * sstep(-1700, -2500, z), a = 0.35 + (S() < 0.3 ? 0.8 : 0); prism(rect(x, z, 18 + S() * 34, 14 + S() * 20, a), valleyH(x, z) - 3, valleyH(x, z) + h, 1 + (S() * 2 | 0), 0.25 + S() * 0.35); }
    // the landmark left of the screen: slender, stepped, its lantern lit
    { const x = -455, z = -3000, y = valleyH(x, z) - 4; [[31, 0, 150], [27, 150, 235], [22, 235, 300], [16, 300, 345]].forEach(([r, a, b]) => prism(ngon(x, z, r, 8, 0.4), y + a, y + b, 0, 0.55)); prism(ngon(x, z, 12, 12, 0), y + 345, y + 368, 8, 1); prism(ngon(x, z, 2, 5, 0), y + 368, y + 440, 8, 0); glows.push([x, y + 357, z + 14, 90, 0xffd9a0, 0.45, 0], [x, y + 442, z, 22, 0xff3a30, 0.95, 2.2]); }
    const g = new THREE.BufferGeometry(); for (const [k, v] of [['position', P], ['normal', N], ['aU', U], ['aB', B]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3));
    const m = new THREE.Mesh(g, sm({}, 'attribute vec3 aU, aB; varying vec3 vU, vP, vN; varying vec3 vB; void main(){ vU = aU; vB = aB; vN = normal; vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      `varying vec3 vU, vP, vN, vB; ${COMMON}
      void main(){ vec3 n = normalize(vN), v = normalize(vP - cameraPosition); if (dot(n, v) > 0.0) n = -n; float ty = floor(vB.y + 0.5), sd = floor(vB.x * 7.0);
        vec3 c;
        if (ty > 8.5) c = vec3(0.05,0.055,0.07) * 1.5;
        else if (ty > 7.5) c = mix(vec3(0.06,0.065,0.08), vec3(1.6,1.15,0.7), vB.z);
        else {
          // bays and floors; from this far a window is under a pixel, so they are read in blocks no smaller than one
          vec2 cell = ty < 0.5 ? vec2(3.0, 3.8) : ty < 1.5 ? vec2(4.2, 3.3) : vec2(3.6, 3.5);
          float px = max(length(vec2(dFdx(vU.x), dFdy(vU.x))), length(vec2(dFdx(vU.y), dFdy(vU.y)))), k = exp2(max(0.0, ceil(log2(px * 1.25 / cell.y))));
          vec2 id = floor(vU.xy / (cell * k)); float h = h21(id + sd), fl = h21(vec2(id.y, sd + 3.0));
          float on = step(1.0 - vB.z * (0.55 + 0.9 * fl), h) * (0.45 + 0.75 * h21(id + 5.0 + sd));
          vec2 f = fract(vU.xy / cell); float win = mix(step(0.16, f.x) * step(f.x, 0.84) * step(0.25, f.y) * step(f.y, 0.82), 0.45, smoothstep(0.5, 1.0, k * 0.5));
          vec3 warm = mix(vec3(1.0,0.56,0.22), vec3(0.95,0.86,0.66), step(0.72, h21(id.yy + sd + 9.0)));
          vec3 wall = ty < 0.5 ? vec3(0.035,0.05,0.08) : ty < 1.5 ? vec3(0.085,0.075,0.075) : vec3(0.10,0.105,0.13);
          wall *= 0.8 + 0.5 * h21(vec2(sd, 1.0));
          vec3 R = reflect(v, n); R.y = abs(R.y); vec3 sk = pow(skyBase(R), vec3(2.2));
          float fr = ty < 0.5 ? 0.45 + 0.5 * pow(1.0 - abs(dot(v, n)), 3.0) : 0.10;
          c = wall * dusk(n) * (0.75 + 0.25 * win) + sk * fr * 0.34;
          c = mix(c, c * 0.7, win * step(0.5, ty));
          c += warm * on * win * 1.15 * mix(1.0, 0.75, smoothstep(0.0, 1.0, vU.y / vU.z));
          c += vec3(1.0,0.6,0.3) * 0.07 * exp(-vU.y / 16.0);                                   // the streets' glow up the walls
          if (sd - 4.0 * floor(sd / 4.0) < 0.5 && vU.z > 120.0) c += vec3(0.9,0.85,0.75) * smoothstep(vU.z - 5.0, vU.z - 3.0, vU.y) * 0.9;
        }
        gl_FragColor = vec4(air(fin(c), vP, cameraPosition), 1.0); }`, { side: THREE.DoubleSide }));
    m.material.extensions.derivatives = true; m.frustumCulled = false; group.add(m);
    group.userData.glows = glows;
  }

  /* the bridge upriver: two towers, a deck and its cables, lamps along it */
  {
    const a = [470, -1010], b = [735, -835], L = Math.hypot(b[0] - a[0], b[1] - a[1]) + 150, ux = (b[0] - a[0]) / (L - 150), uz = (b[1] - a[1]) / (L - 150), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, g = [];
    const box = (s, y, w, h, d, o = 0) => { const q = new THREE.BoxGeometry(w, h, d); q.rotateY(-Math.atan2(uz, ux)); q.translate(mx + ux * s - uz * o, y, mz + uz * s + ux * o); g.push(q.toNonIndexed()); };
    box(0, 14, L, 2.2, 15);
    for (const s of [-95, 95]) { for (const o of [-7, 7]) box(s, 30, 5, 88, 3.4, o); box(s, 71, 4, 4, 14); box(s, 44, 4, 3, 14); }
    for (const o of [-7, 7]) for (let i = 0; i < 46; i++) { const s = -L / 2 + (i + 0.5) * L / 46, t = Math.abs(s) < 95 ? (s / 95) ** 2 : Math.max(0, 1 - (Math.abs(s) - 95) / (L / 2 - 95)), y = 17 + 56 * t; box(s, y, L / 46 + 1, 1.1, 0.9, o); box(s, (y + 14) / 2, 0.35, y - 14, 0.35, o); if (i % 3 === 0 && o < 0) group.userData.glows.push([mx + ux * s, 19, mz + uz * s, 7, 0xffc27a, 0.9, 0]); }
    const P = [], N = []; for (const q of g) { P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    group.add(new THREE.Mesh(bg, sm({}, 'varying vec3 vP, vN; void main(){ vN = normal; vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      `varying vec3 vP, vN; ${COMMON} void main(){ vec3 c = vec3(0.30,0.30,0.31) * dusk(normalize(vN)) + vec3(1.0,0.7,0.4) * 0.10 * exp(-abs(vP.y - 17.0) / 5.0); gl_FragColor = vec4(air(fin(c), vP, cameraPosition), 1.0); }`)));
    for (const s of [-95, 95]) group.userData.glows.push([mx + ux * s, 77, mz + uz * s, 12, 0xff3a30, 0.9, 3]);
  }
  /* long grass: cards of a scanned tuft, lit as the turf is */
  const tuftT = load('assets/aerie/tex/tuft.webp', true);
  function tufts(list) {
    const p = [], u = []; for (const a of [0.3, 1.87]) { const c = Math.cos(a) * 0.75, s = Math.sin(a) * 0.75; for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { p.push(x * c, y, x * s); u.push(x * 0.5 + 0.5, y); } }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    const A = [], T = []; for (const [x, z, h, r] of list) { A.push(x, G(x, z) - 0.04, z, h); T.push(r, Math.max(0, pool(x, z))); }
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); g.setAttribute('aT', new THREE.InstancedBufferAttribute(new Float32Array(T), 2)); g.instanceCount = list.length;
    const mt = sm({ uD: { value: tuftT } }, `attribute vec4 aA; attribute vec2 aT; varying vec2 vUv, vT; varying vec3 vP; varying float vY; uniform float uTime;
      void main(){ float a = aT.x * 6.28, c = cos(a), s = sin(a); vec3 q = vec3(position.x * c - position.z * s, position.y, position.x * s + position.z * c) * aA.w; q.x += sin(uTime * 1.3 + aA.x * 0.4 + aA.z * 0.3) * 0.05 * position.y * aA.w;
        vec4 w = modelMatrix * vec4(aA.xyz + q, 1.0); vP = w.xyz; vY = position.y; vT = aT; vUv = vec2((floor(aT.x * 3.99) + uv.x) / 4.0, uv.y); gl_Position = projectionMatrix * viewMatrix * w; }`,
      `varying vec2 vUv, vT; varying vec3 vP; varying float vY; uniform sampler2D uD; ${COMMON}
      void main(){ vec4 t = texture2D(uD, vUv); if (t.a < 0.35) discard; vec3 al = pow(t.rgb, vec3(2.2)) * mix(vec3(0.9,1.0,0.8), vec3(1.25,1.08,0.80), fract(vT.x * 7.3)) * 0.62;
        vec3 c = al * (0.35 + 0.75 * vY) * (vec3(0.62,0.66,0.78) + vec3(1.0,0.92,0.78) * vT.y * 0.45); gl_FragColor = vec4(air(fin(c), vP, cameraPosition), 1.0); }`, { side: THREE.DoubleSide });
    const m = new THREE.Mesh(g, mt); m.frustumCulled = false; group.add(m);
  }
  return { group, tufts, glows: group.userData.glows, near };
}
