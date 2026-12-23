// Tumble Tower's live things: every piece of a build, the bits it throws and the creatures, real 3D because they tumble
// (global THREE). The places behind them are pictures (tumble-place.js); these are the same models the pictures' look
// test was drawn with (tools/minigames/knock-down/bake/kit.py, cast.py), lit by the same sun and sky, so they belong.
//
//   const K = await createKit(id, { sun, sky, look })     id: 'mine' | 'ice' | 'yard'
//   K.piece(p, k, n)   a mesh filling the rules' own box (p.size), in the piece's own frame; userData.rope where it hangs
//   K.creature(k, n)   one of the three poses     K.ground(g)  fixed rock in a build     K.tie(p, k)  a held arm's rope
//   K.chips(m)         the material a broken piece throws, as { layer, col }      K.mat, K.geo()  for the effects
//
// One material draws all of it: each corner says which layer of the scene's texture array it wears (colour and bump, 4 m
// a layer, taken from the bake's own materials), its tint, and how rough, metal or glowing it is.

const LAYERS = {      // must match export_live.py's order; rough, metal, glow of its own light
  mine: { wood: [0, 0.78], rot: [1, 0.85], dark: [2, 0.8], crate: [3, 0.7], frame: [4, 0.75], red: [5, 0.6], stone: [6, 0.92], iron: [7, 0.45, 0.5], rope: [8, 0.95] },
  ice: { wood: [0, 0.14, 0, 0.16], rot: [1, 0.1, 0, 0.14], dark: [2, 0.12, 0, 0.12], stone: [3, 0.75, 0, 0.05], crate: [4, 0.12, 0, 0.2], frost: [5, 0.12, 0, 0.2], timber: [6, 0.78], iron: [7, 0.45, 0.5], rope: [8, 0.95] },
  yard: { wood: [0, 0.88], rot: [1, 0.88], dark: [2, 0.88], stone: [3, 0.5], gas: [4, 0.32], skip: [5, 0.45], timber: [6, 0.78], iron: [7, 0.45, 0.5], rope: [8, 0.95], rebar: [9, 0.8] },
};
const CREATURE = [[0.45], [0.85], [0.12], [0.45], [0.35, 0.8], [0.7], [0.5, 0, 2.2], [0.8]];      // export_live.py's materials: skin, cloth, gloss, hard, steel, wood, lamp, fur
const PLAIN = 63;
const D2 = Math.PI / 2, TAU = Math.PI * 2;

/* ---------- a mesh put together from boxes, turnings and rods ---------- */
const V = new THREE.Vector3(), NV = new THREE.Vector3(), N3 = new THREE.Matrix3(), ID = new THREE.Matrix4();
const BOXV = [], BOXF = [];      // a bevelled box: 24 corners, each its own face's; the bevels are the quads between
for (const a of [0, 1, 2]) for (const s of [-1, 1]) { const [b, c] = [(a + 1) % 3, (a + 2) % 3], q = []; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = [0, 0, 0]; v[a] = s; v[b] = i; v[c] = j; q.push(BOXV.length); BOXV.push({ v, a, s }); } BOXF.push(s > 0 ? q : q.reverse()); }
{ const at = (v, a) => BOXV.findIndex(q => q.a === a && q.v.every((x, i) => x === v[i])), out = (f, dir) => { const [p, q, r] = f.map(i => { const { v, a } = BOXV[i]; return v.map((x, j) => x * (j === a ? 1 : 0.8)); }), u = q.map((x, i) => x - p[i]), w = r.map((x, i) => x - p[i]); return (u[1] * w[2] - u[2] * w[1]) * dir[0] + (u[2] * w[0] - u[0] * w[2]) * dir[1] + (u[0] * w[1] - u[1] * w[0]) * dir[2] > 0 ? f : f.slice().reverse(); };
  for (let e = 0; e < 3; e++) { const a = (e + 1) % 3, b = (e + 2) % 3; for (const s of [-1, 1]) for (const t of [-1, 1]) { const v0 = [0, 0, 0], v1 = [0, 0, 0]; v0[a] = v1[a] = s; v0[b] = v1[b] = t; v0[e] = -1; v1[e] = 1; const d = [0, 0, 0]; d[a] = s; d[b] = t; BOXF.push(out([at(v0, a), at(v1, a), at(v1, b), at(v0, b)], d)); } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) BOXF.push(out([at([x, y, z], 0), at([x, y, z], 1), at([x, y, z], 2)], [x, y, z])); }

class Geo {
  constructor(layers, rnd) { this.L = layers; this.rnd = rnd; this.p = []; this.n = []; this.u = []; this.c = []; this.m = []; this.i = []; this.w = []; }
  look(name, col = 1, glow = 0) { const q = name ? this.L[name] : [PLAIN, 0.5]; return { l: q[0], r: q[1], m: q[2] || 0, g: glow || q[3] || 0, c: Array.isArray(col) ? col : [col, col, col] }; }
  put(M, x, y, z, nx, ny, nz, u, v, k, sh = 1) {
    V.set(x, y, z).applyMatrix4(M); NV.set(nx, ny, nz).applyMatrix3(N3).normalize();
    this.p.push(V.x, V.y, V.z); this.n.push(NV.x, NV.y, NV.z); this.u.push(u, v); this.c.push(k.c[0] * sh, k.c[1] * sh, k.c[2] * sh); this.m.push(k.l, k.r, k.m, k.g); return this.p.length / 3 - 1;
  }
  face(f) { for (let j = 2; j < f.length; j++) this.i.push(f[0], f[j - 1], f[j]); }
  // w, h, d about M's middle; grain: the axis the texture runs along; seam: how dark the sides that meet a neighbour are, [x, y, z]
  box(M, w, h, d, name, col = 1, { b = 0.06, grain = 1, seam = null, glow = 0 } = {}) {
    N3.getNormalMatrix(M); const k = this.look(name, col, glow), H = [w / 2, h / 2, d / 2], bb = Math.min(b, Math.min(...H) * 0.45), ou = this.rnd() * 40, ov = this.rnd() * 40, base = this.p.length / 3, a1 = (grain + 1) % 3, a2 = (grain + 2) % 3, B0 = 2 * H[a1], B1 = 2 * H[a2];
    for (const { v, a, s } of BOXV) {
      const q = v.map((x, j) => x * (H[j] - (j === a ? 0 : bb))), n = [0, 0, 0]; n[a] = s; let u, t = q[grain];
      if (a === a2) u = s > 0 ? q[a1] : B0 + B1 - q[a1]; else if (a === a1) u = s > 0 ? B0 / 2 + B1 / 2 - q[a2] : 1.5 * B0 + 1.5 * B1 + q[a2]; else { u = q[a1]; t = q[a2] + s * 1.7; }
      this.put(M, ...q, ...n, (u + ou) / 4, (t + ov) / 4, k, seam && seam[a] ? seam[a] : 1);
    }
    for (const f of BOXF) this.face(f.map(j => j + base));
  }
  // a turning about y: prof = [[r, y], ...]
  lathe(M, prof, name, col = 1, n = 16, glow = 0) {
    N3.getNormalMatrix(M); const k = this.look(name, col, glow), o = this.rnd() * 9; let len = 0;
    for (let j = 1; j < prof.length; j++) {
      const [r0, y0] = prof[j - 1], [r1, y1] = prof[j], dl = Math.hypot(r1 - r0, y1 - y0) || 1e-6, nr = (y1 - y0) / dl, ny = -(r1 - r0) / dl, base = this.p.length / 3;
      for (let i = 0; i <= n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a), u = o + a * Math.max(r0, r1) / 4; this.put(M, r0 * c, y0, r0 * s, nr * c, ny, nr * s, u, (len + o) / 4, k); this.put(M, r1 * c, y1, r1 * s, nr * c, ny, nr * s, u, (len + dl + o) / 4, k); }
      for (let i = 0; i < n; i++) { const a = base + i * 2; this.i.push(a, a + 1, a + 3, a, a + 3, a + 2); } len += dl;
    }
  }
  rod(M, a, b, r, name, col = 1, n = 6) { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length(); const Q = M.clone().multiply(new THREE.Matrix4().compose(A, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1))); this.lathe(Q, [[0.0001, 0], [r, 0], [r, l], [0.0001, l]], name, col, n); }
  path(M, P, r, name, col = 1, n = 6) { for (let i = 1; i < P.length; i++) this.rod(M, P[i - 1], P[i], r, name, col, n); }
  sph(M, rx, ry, rz, name, col = 1, n = 16, glow = 0) { const k = this.look(name, col, glow), m = Math.round(n * 0.6), base = this.p.length / 3; N3.getNormalMatrix(M);
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const t = j / m * Math.PI, a = i / n * TAU, x = Math.sin(t) * Math.cos(a), y = Math.cos(t), z = Math.sin(t) * Math.sin(a); this.put(M, x * rx, y * ry, z * rz, x / rx, y / ry, z / rz, a * rx / 4, t * ry / 4, k); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = base + j * (n + 1) + i; this.i.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); } }
  // quarried or natural rock: a cube or a ball worn by noise, flat-faced where it broke
  rock(M, w, h, d, name, col = 1, round = false, seed = this.rnd() * 99) {
    const k = this.look(name, col), S = round ? 4 : Math.max(3, Math.min(7, Math.round(Math.max(w, h, d) / 0.9))), ou = this.rnd() * 9; N3.getNormalMatrix(M);
    const ns = (x, y, z) => Math.sin(x * 3.1 + seed) * Math.cos(y * 2.7 - seed * 1.3) + Math.sin(z * 3.7 + x * 2.2 + seed * 0.7) * 0.7 + Math.sin(y * 6.3 + z * 5.1 + seed) * 0.4;
    const at = (x, y, z) => { if (round) { const l = Math.hypot(x, y, z) || 1, r = 0.5 * (0.90 + 0.07 * ns(x / l * 1.3, y / l * 1.3, z / l * 1.3)); return [x / l * r * w, y / l * r * h, z / l * r * d]; }
      const q = [x, y, z].map(v => Math.abs(v) * 2).sort((a, b) => a - b), e = Math.max(0, (q[1] - 0.74) / 0.26) * Math.max(0, (q[2] - 0.74) / 0.26), f = 1 - 0.07 * e - 0.026 * Math.max(0, ns(x * 2.6, y * 2.6, z * 2.6) + 0.4); return [x * f * w, y * f * h, z * f * d]; };
    for (const a of [0, 1, 2]) for (const s of [-1, 1]) { const b = (a + 1) % 3, c = (a + 2) % 3, G = [];
      for (let i = 0; i <= S; i++) for (let j = 0; j <= S; j++) { const v = [0, 0, 0]; v[a] = s * 0.5; v[b] = i / S - 0.5; v[c] = j / S - 0.5; G.push(at(...v)); }
      for (let i = 0; i < S; i++) for (let j = 0; j < S; j++) { const o = i * (S + 1) + j, A = G[o], B = G[o + S + 1], C = G[o + S + 2], D = G[o + 1]; for (const T of [[A, B, C], [A, C, D]]) { const [p, q, r] = s > 0 ? T : [T[0], T[2], T[1]], e = q.map((x, t) => x - p[t]), g = r.map((x, t) => x - p[t]), nx = e[1] * g[2] - e[2] * g[1], ny = e[2] * g[0] - e[0] * g[2], nz = e[0] * g[1] - e[1] * g[0], sm = 0.55, l = Math.hypot(nx, ny, nz) || 1, base = this.p.length / 3;
        for (const t of [p, q, r]) { const tl = round ? Math.hypot(t[0] / w, t[1] / h, t[2] / d) || 1 : 1, o2 = round ? sm : 0; this.put(M, ...t, nx / l + o2 * t[0] / w / tl, ny / l + o2 * t[1] / h / tl, nz / l + o2 * t[2] / d / tl, (t[b] + ou) / 4, (t[c] + ou * 2) / 4, k); } this.i.push(base, base + 1, base + 2); } } }
  }
  done(extra = null) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(this.m, 4)); g.setIndex(this.i); if (extra) extra(g); return g;
  }
}
const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), RZ = a => new THREE.Matrix4().makeRotationZ(a), RX = a => new THREE.Matrix4().makeRotationX(a), RY = a => new THREE.Matrix4().makeRotationY(a), mul = (...m) => m.reduce((a, b) => a.clone().multiply(b));

/* ---------- textures: one tall picture a scene, cut into the layers of an array ---------- */
const picture = url => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
async function arrayOf(url, srgb) {
  const im = await picture(url), n = im.width, layers = im.height / n, cv = document.createElement('canvas'); cv.width = n; cv.height = im.height; const c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(im, 0, 0);
  const d = c.getImageData(0, 0, n, im.height).data, out = new Uint8Array(d.length), row = n * 4;
  for (let l = 0; l < layers; l++) for (let y = 0; y < n; y++) out.set(d.subarray((l * n + y) * row, (l * n + y + 1) * row), (l * n + (n - 1 - y)) * row);
  const t = new THREE.DataArrayTexture(out, n, n, layers); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
export async function unpack(url) { const r = await fetch(url), b = await r.arrayBuffer(), h = new Uint8Array(b, 0, 2); return h[0] === 0x1f && h[1] === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b; }

function material(col, nrm, id, side = THREE.FrontSide) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, metalness: 1, side });
  m.onBeforeCompile = s => {
    s.uniforms.uCol = { value: col }; s.uniforms.uNrm = { value: nrm };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aM; varying vec4 vM; varying vec2 vT; varying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = aM; vT = uv; vUp = normalize(mat3(modelMatrix) * normal).y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray uCol, uNrm; varying vec4 vM; varying vec2 vT; varying float vUp;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      bool plain = vM.x > 60.0; vec3 tC = plain ? vec3(1.0) : pow(texture(uCol, vec3(vT, floor(vM.x + 0.5))).rgb, vec3(2.2)); diffuseColor.rgb *= tC;
      ${id === 'ice' ? 'if (!plain && vM.w > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.92, 0.97), smoothstep(0.55, 0.95, vUp + (tC.r - 0.4) * 0.3) * 0.75);' : ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vM.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vM.z;')
      .replace('#include <normal_fragment_maps>', `if (!plain) { // the bump, about axes read off the picture's own directions on screen
        vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vT), s1 = dFdy(vT); vec3 q1p = cross(q1, normal), q0p = cross(normal, q0), Tg = q1p * s0.x + q0p * s1.x, Bg = q1p * s0.y + q0p * s1.y; float dm = max(dot(Tg, Tg), dot(Bg, Bg)); 
        vec3 b = texture(uNrm, vec3(vT, floor(vM.x + 0.5))).xyz * 2.0 - 1.0; if (dm > 0.0) { float inv = inversesqrt(dm); normal = normalize(Tg * inv * b.x + Bg * inv * b.y + normal * max(b.z, 0.2)); } }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vM.w;');      // a lamp, a fuse; and in the ice, the light that comes through it
  };
  m.customProgramCacheKey = () => 'tumble-kit-' + id; return m;
}

/* ---------- the kit ---------- */
export async function createKit(id, { base = 'assets/plates/tumble/' } = {}) {
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, L = LAYERS[id], rg = (a, b) => a + (b - a) * rnd(), tint = (a = 0.78, b = 1.15) => { const q = rg(a, b); return [q, q * 0.98, q * 0.95]; };
  const [col, nrm, bin] = await Promise.all([arrayOf(`${base}${id}_col.webp`), arrayOf(`${base}${id}_nrm.webp`), unpack(`${base}${id}_creature.bin`)]);
  const mat = material(col, nrm, id), skin = material(col, nrm, id, THREE.DoubleSide), glass = new THREE.MeshStandardMaterial({ color: 0x5fa8a4, roughness: 0.12, metalness: 0, envMapIntensity: 0.6, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false });
  const geo = () => new Geo(L, rnd), mesh = g => { const o = new THREE.Mesh(g.done ? g.done() : g, mat); o.castShadow = o.receiveShadow = true; return o; };

  /* one member of the frame: squared timbers side by side, sawn ice, or cast concrete, filling its box */
  function beam(g, M, x, h, d, name, upright) {
    if (id === 'mine') {
      if (upright) { const n = Math.max(1, Math.round(x / 1.05)), w = x / n; for (let i = 0; i < n; i++) g.box(mul(M, T(-x / 2 + w * (i + 0.5), 0, rg(-0.04, 0.04))), w * 0.965, h, d * rg(0.93, 1), name, tint(), { b: 0.09, seam: [0.72, 0, 0] });
        if (h > 3) for (const y of [-0.36, 0.36]) { g.box(mul(M, T(0, h * y, 0)), x * 1.015, 0.26, d * 1.05, 'iron', 1, { b: 0.03, grain: 0 }); for (let i = 0; i < n; i++) g.box(mul(M, T(-x / 2 + w * (i + 0.5), h * y, -d * 0.54)), 0.17, 0.17, 0.12, 'iron', 1.2, { b: 0.04 }); } }
      else if (h > 2.2) { const n = Math.max(2, Math.round(h / 1.15)), w = h / n; for (let i = 0; i < n; i++) g.box(mul(M, T(rg(-0.08, 0.08), -h / 2 + w * (i + 0.5), 0)), x * rg(0.985, 1), w * 0.95, d * rg(0.92, 1), name, tint(), { b: 0.12, grain: 0, seam: [0, 0.6, 0] }); for (const u of [-0.4, 0.4]) g.box(mul(M, T(x * u, 0, 0)), 0.3, h * 0.98, d * 1.04, 'iron', 1, { b: 0.03 }); }
      else { const n = Math.max(2, Math.round(x / 0.95)), w = x / n, hp = h * 0.42; for (let i = 0; i < n; i++) g.box(mul(M, T(-x / 2 + w * (i + 0.5), h / 2 - hp / 2 + rg(-0.025, 0.02), 0)), w * 0.95, hp, d * rg(0.965, 1), name, tint(), { b: 0.05, grain: 2, seam: [0.6, 0, 0] }); for (const z of [-0.4, 0, 0.4]) g.box(mul(M, T(0, -h / 2 + (h - hp) / 2, d * z)), x * 0.99, h - hp, d * 0.13, name, tint(0.6, 0.85), { b: 0.05, grain: 0 }); }
    } else if (id === 'ice') {
      if (upright) { const n = Math.max(1, Math.round(h / 2.6)), w = h / n; for (let i = 0; i < n; i++) g.box(mul(M, T(rg(-0.03, 0.03), -h / 2 + w * (i + 0.5), 0)), x * rg(0.96, 1), w * 0.985, d * rg(0.95, 1), name, rg(0.92, 1.05), { b: 0.13, seam: [0, 0.8, 0] }); }
      else { const n = Math.max(2, Math.round(x / 3.4)), w = x / n; for (let i = 0; i < n; i++) g.box(mul(M, T(-x / 2 + w * (i + 0.5), 0, 0)), w * 0.985, h, d * rg(0.97, 1), name, rg(0.92, 1.05), { b: 0.12, grain: 0 }); g.box(mul(M, T(0, h / 2 + 0.05, 0)), x * 0.96, 0.18, d * 0.94, 'stone', 1, { b: 0.08, grain: 0 });
        for (let i = 0; i < x / 0.7; i++) { const l = rg(0.15, 0.75); g.lathe(mul(M, T(rg(-0.48, 0.48) * x, -h / 2 + 0.03, -d * 0.47), RX(Math.PI)), [[0.085, 0], [0.055, l * 0.45], [0.004, l]], 'frost', 1, 5); } }
    } else if (upright) {
      const q = rg(0.88, 1.08); g.box(M, x, h, d, name, q, { b: 0.07 }); for (const y of h > 3 ? [-0.25, 0.02, 0.28] : [0]) g.box(mul(M, T(0, h * y, 0)), x * 1.006, 0.05, d * 1.01, name, 0.62, { b: 0.01 });
    } else {
      const q = rg(0.92, 1.08); g.box(M, x, h, d, name, q, { b: 0.06, grain: 0 }); for (const u of [-0.25, 0.25]) g.box(mul(M, T(x * u, -h * 0.02, 0)), 0.06, h * 1.01, d * 1.006, name, 0.6, { b: 0.01 });
      for (const s of [-1, 1]) for (const z of [-0.36, -0.12, 0.12, 0.36]) { const l = rg(0.25, 0.95); g.path(M, [[s * x * 0.49, -h * 0.12, d * z], [s * (x * 0.5 + l * 0.6), -h * 0.12 + 0.03, d * z], [s * (x * 0.5 + l), -h * 0.12 + rg(-0.3, 0.25), d * z + 0.05]], 0.05, 'rebar', 1, 5); }
    }
  }
  // cut stone: quarried rock, packed snow in blocks, or a stack of rolled steel
  function stone(g, M, x, h, d) {
    if (id === 'mine') g.rock(M, x, h, d, 'stone', rg(0.85, 1.1));
    else if (id === 'ice') { const ny = Math.max(1, Math.round(h / 1.5)), nx = Math.max(1, Math.round(x / 2.4)); for (let j = 0; j < ny; j++) { const o = (j % 2) * 0.5, e = [-x / 2]; for (let i = o ? 0 : 1; i <= nx; i++) { const u = -x / 2 + (i + o) * x / nx; if (u > -x / 2 + 0.3 && u < x / 2 - 0.3) e.push(u); } e.push(x / 2); for (let i = 1; i < e.length; i++) g.box(mul(M, T((e[i - 1] + e[i]) / 2, -h / 2 + (j + 0.5) * h / ny, 0)), (e[i] - e[i - 1]) * 0.965, h / ny * 0.95, d * rg(0.94, 1), 'stone', rg(0.93, 1.03), { b: 0.14, grain: 0, seam: [0.8, 0.8, 0] }); } }
    else { const up = h > x * 1.3; let l = x, hh = h, R = ID, n = 1; if (up) { l = h; hh = x; R = RZ(D2); } else if (h >= 1.6) { n = Math.max(1, Math.round(h / 2.6)); hh = h / n; }
      for (let j = 0; j < n; j++) { const Q = mul(M, R, T(0, n === 1 ? 0 : -h / 2 + (j + 0.5) * hh, 0)), t = 0.22; for (const y of [-1, 1]) g.box(mul(Q, T(0, y * (hh / 2 - t / 2), 0)), l, t, d, 'stone', 1, { b: 0.03, grain: 0 }); g.box(Q, l * 0.995, hh - t, d * 0.16, 'stone', 0.62, { b: 0.02, grain: 0 }); const ns = Math.max(2, Math.round(l / 1.7)); for (let i = 0; i < ns; i++) g.box(mul(Q, T(-l / 2 + 0.12 + (l - 0.24) * i / (ns - 1), 0, 0)), 0.12, hh - t, d * 0.94, 'stone', 0.82, { b: 0.02 }); } }
  }
  // an iron bucket (or a skip) with its load, r across half; its handle, and what holds it
  function bucket(g, M, sx, sy, sz, k) {
    const r = sx * 0.5; if (id === 'yard') g.box(mul(M, T(0, -sy * 0.05, 0)), sx * 0.98, sy * 0.8, sz * 0.8, 'skip', 1, { b: 0.1, grain: 0 });
    else { const y = v => -sy / 2 + v; g.lathe(M, [[0.001, y(0.02)], [r * 0.6, y(0)], [r * 0.7, y(0.12)], [r * 0.95, y(sy * 0.66)], [r * 1.02, y(sy * 0.68)], [r * 1.02, y(sy * 0.76)], [r * 0.9, y(sy * 0.76)], [r * 0.86, y(sy * 0.6)]], 'iron', 1.3, 22); for (const z of [0.18, 0.45]) { const q = r * (0.7 + 0.3 * z / 0.66 * 0.9); g.lathe(M, [[q, y(sy * z - 0.12)], [q * 1.06, y(sy * z - 0.1)], [q * 1.06, y(sy * z + 0.1)], [q, y(sy * z + 0.12)]], 'iron', 0.8, 22); } }
    for (let i = 0; i < 11; i++) { const a = rnd() * TAU, q = r * 0.6 * Math.sqrt(rnd()); g.rock(mul(M, T(q * Math.cos(a), sy * (0.2 + 0.1 * rnd()), q * Math.sin(a) * (id === 'yard' ? 0.8 : 1)), RY(a)), r * 0.55, r * 0.5, r * 0.55, id === 'yard' ? 'wood' : 'stone', rg(0.7, 1.05), true); }
    const P = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; P.push([r * 0.95 * Math.cos(a), sy * 0.22 + sy * 0.42 * Math.sin(a), 0]); } g.path(M, P, 0.1 * k, 'iron', 1, 6);
  }
  function rope(x, y0, y1, r, z = 0) { const g = geo(); g.rod(ID, [x, y0, z], [x, y1, z], r, 'rope', 1, 7); return mesh(g); }

  function keg(g, sx, sy, k) {
    if (id === 'mine') { const r = sx * 0.5, pr = t => r * (0.82 + 0.18 * Math.cos(t * 1.5)), n = 16; N3.identity();
      for (let i = 0; i < n; i++) { const kk = g.look('red', tint(0.85, 1.1)), a0 = (i + 0.03) / n * TAU, a1 = (i + 0.97) / n * TAU, b0 = g.p.length / 3; for (let j = 0; j <= 6; j++) { const t = -1 + j / 3, R = pr(t); for (const a of [a0, a1]) g.put(ID, R * Math.cos(a), t * sy * 0.5, R * Math.sin(a), Math.cos((a0 + a1) / 2 + (a - (a0 + a1) / 2) * 1.2), 0, Math.sin((a0 + a1) / 2 + (a - (a0 + a1) / 2) * 1.2), a * r / 4, t * sy / 8 + i * 0.3, kk); } for (let j = 0; j < 6; j++) { const q = b0 + j * 2; g.i.push(q, q + 2, q + 3, q, q + 3, q + 1); } }
      g.lathe(ID, [[r * 0.8, -sy * 0.49], [r * 0.95, 0], [r * 0.8, sy * 0.49]], 'dark', 0.4, 16);
      for (const t of [-0.86, -0.42, 0.42, 0.86]) g.lathe(T(0, t * sy * 0.5, 0), [[pr(t), -0.13], [pr(t) * 1.035, -0.12], [pr(t) * 1.035, 0.12], [pr(t), 0.13]], 'iron', 1, 22);
      for (const s of [-1, 1]) g.lathe(mul(T(0, sy * 0.46 * s, 0), s < 0 ? RX(Math.PI) : ID), [[r * 0.86, 0], [0.001, 0.01]], 'frame', 0.8, 18);
      g.lathe(ID, [[pr(0) * 1.012, -0.42], [pr(0) * 1.014, 0.42]], null, [0.8, 0.56, 0.1], 22); g.path(ID, [[0, sy * 0.46, 0], [0.1, sy * 0.6, 0], [0.35, sy * 0.66, -0.1], [0.5, sy * 0.58, -0.2]], 0.07 * k, 'rope'); g.sph(T(0.52, sy * 0.57, -0.21), 0.15 * k, 0.15 * k, 0.15 * k, null, [1, 0.5, 0.14], 8, 7);
      for (const a of [-0.77, 0.77]) g.box(mul(T(0, 0, -pr(0) * 1.03), RZ(a)), 0.12, 0.72, 0.03, 'dark', 0.4, { b: 0.01 });
    } else if (id === 'ice') { g.sph(ID, sx * 0.34, sx * 0.34, sx * 0.34, null, [0.1, 0.85, 1], 14, 2.4); const up = new THREE.Vector3(0, 1, 0);
      for (let i = 0; i < 17; i++) { const y = 1 - (i + 0.5) / 17 * 2, a = i * 2.4, q = Math.sqrt(1 - y * y), d = new THREE.Vector3(q * Math.cos(a), y, q * Math.sin(a)), l = sx * rg(0.24, 0.4), M = new THREE.Matrix4().compose(d.clone().multiplyScalar(sx * 0.3), new THREE.Quaternion().setFromUnitVectors(up, d), new THREE.Vector3(1, 1, 1)); g.lathe(M, [[sx * 0.11, 0], [sx * 0.09, l * 0.5], [0.004, l]], 'frost', 1, 6, 0.3); }
    } else { for (const [x, z] of [[-0.25, -0.2], [0.25, -0.2], [0, 0.22]]) { const Q = T(x * sx, -sy * 0.5, z * sx), r = sx * 0.215; g.lathe(Q, [[r * 0.9, 0], [r, 0.08], [r, sy * 0.68], [r * 0.86, sy * 0.76], [r * 0.45, sy * 0.83], [0.001, sy * 0.84]], 'gas', 1, 18); g.lathe(mul(Q, T(0, sy * 0.82, 0)), [[r * 0.3, 0], [r * 0.3, sy * 0.1], [r * 0.5, sy * 0.1], [r * 0.5, sy * 0.13], [0.001, sy * 0.13]], 'iron', 1.4, 10); g.lathe(mul(Q, T(0, sy * 0.44, 0)), [[r * 1.012, 0], [r * 1.012, sy * 0.1]], null, [0.8, 0.78, 0.7], 18); }
      for (const y of [-0.3, 0.12]) { const P = []; for (let i = 0; i <= 18; i++) P.push([0.5 * sx * Math.cos(i / 18 * TAU), sy * y, 0.5 * sx * Math.sin(i / 18 * TAU)]); g.path(ID, P, 0.09 * k, 'skip'); } }
  }
  function crate(g, sx, sy, sz, k) {
    if (id === 'mine') { const b = 0.3 * k, n = 5; g.box(ID, sx * 0.93, sy * 0.93, sz * 0.93, 'crate', 0.4, { b: 0.03, grain: 0 });
      for (const s of [-1, 1]) { for (let j = 0; j < n; j++) { const y = -sy * 0.44 + (j + 0.5) * sy * 0.88 / n, w = sy * 0.88 / n * 0.93; g.box(T(0, y, s * sz * 0.47), sx * 0.9, w, sz * 0.03, 'crate', tint(0.8, 1.15), { b: 0.02, grain: 0 }); g.box(T(s * sx * 0.47, y, 0), sx * 0.03, w, sz * 0.9, 'crate', tint(0.8, 1.15), { b: 0.02, grain: 2 }); }
        for (const t of [-1, 1]) { g.box(T(0, t * (sy / 2 - b / 2), s * (sz / 2 - b * 0.35)), sx, b, b * 0.7, 'frame', tint(), { b: 0.03, grain: 0 }); g.box(T(s * (sx / 2 - b * 0.35), t * (sy / 2 - b / 2), 0), b * 0.7, b, sz * 0.98, 'frame', tint(), { b: 0.03, grain: 2 }); g.box(T(t * (sx / 2 - b / 2), 0, s * (sz / 2 - b * 0.35)), b, sy * 0.99, b * 0.72, 'frame', tint(), { b: 0.03 }); }
        g.box(mul(T(0, 0, s * (sz / 2 - b * 0.3)), RZ(-Math.atan2(sx, sy))), b * 0.9, Math.hypot(sx, sy) * 0.8, b * 0.4, 'frame', tint(), { b: 0.03 }); }
      for (let j = 0; j < 5; j++) g.box(T(0, sy * 0.475, -sz * 0.44 + (j + 0.5) * sz * 0.88 / 5), sx * 0.95, sy * 0.04, sz * 0.88 / 5 * 0.93, 'crate', tint(0.8, 1.1), { b: 0.02, grain: 0 });
    } else if (id === 'ice') { g.box(ID, sx * 0.94, sy * 0.94, sz * 0.94, 'crate', 1, { b: 0.16, glow: 0.3 }); for (const s of [-1, 1]) g.box(T(0, s * sy * 0.46, 0), sx, sy * 0.1, sz, 'stone', 1, { b: 0.08, grain: 0 }); g.sph(T(0, -sy * 0.06, -sz * 0.47), sx * 0.13, sy * 0.2, 0.05, null, [1, 0.62, 0.22], 12, 3); g.sph(T(0, -sy * 0.06, sz * 0.47), sx * 0.13, sy * 0.2, 0.05, null, [1, 0.62, 0.22], 12, 3);
    } else { for (const u of [-0.47, 0.47]) { for (const v of [-0.46, 0, 0.46]) g.box(T(sx * u, sy * v, 0), sx * 0.06, sy * 0.07, sz, 'timber', 1, { b: 0.02, grain: 2 }); for (const v of [-0.46, 0.46]) g.box(T(sx * u, 0, sz * v), sx * 0.055, sy * 0.99, sz * 0.07, 'timber', 1, { b: 0.02 }); } for (const v of [-0.46, 0.46]) for (const w of [-0.46, 0.46]) g.box(T(0, sy * w, sz * v), sx, sy * 0.07, sz * 0.07, 'timber', 1, { b: 0.02, grain: 0 }); }
  }
  function cart(g, sx, h, sz) {
    for (const s of [-1, 1]) { g.box(T(0, h * 0.1, s * sz * 0.44), sx * 0.96, h * 0.74, 0.14, 'iron', 1.3, { b: 0.03, grain: 0 }); g.box(T(s * sx * 0.45, h * 0.1, 0), 0.14, h * 0.74, sz * 0.86, 'iron', 1.3, { b: 0.03 }); g.box(T(0, h * 0.46, s * sz * 0.46), sx, 0.2, 0.22, 'iron', 0.8, { b: 0.04, grain: 0 }); for (const u of [-0.3, 0, 0.3]) g.box(T(u * sx, h * 0.1, s * sz * 0.47), 0.16, h * 0.74, 0.14, 'iron', 0.8, { b: 0.03 }); }
    g.box(T(0, -h * 0.24, 0), sx * 0.94, 0.14, sz * 0.84, 'iron', 1, { b: 0.03 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) g.lathe(mul(T(a * sx * 0.3, -h * 0.34, b * sz * 0.42), RX(D2)), [[0.001, -0.12], [h * 0.28, -0.12], [h * 0.28, 0.1], [0.001, 0.1]], 'iron', 0.9, 18);
    for (let i = 0; i < 16; i++) g.rock(mul(T(rg(-0.38, 0.38) * sx, h * (0.36 + 0.2 * rnd()), rg(-0.34, 0.34) * sz), RY(rnd() * 6)), sx * 0.22, sx * 0.2, sx * 0.22, id === 'ice' ? 'wood' : id === 'yard' ? 'wood' : 'stone', rg(0.7, 1.05), true);
  }
  // the counterweighted arms: a strapped beam on its axle with a bucket of rock, or a log on stays
  function arm(g, p, k) {
    const [sx, sy, sz] = p.size, bm = id === 'mine' ? 'wood' : 'timber';
    if (p.arm === 'swing') { const r = sy / 2, l = sz * 1.5; g.lathe(mul(T(0, 0, -l / 2), RX(D2)), [[0.001, 0], [r * 0.9, 0], [r, 0.12 * k], [r, l - 0.12 * k], [r * 0.9, l], [0.001, l]], id === 'mine' ? 'dark' : bm, 1, 20); for (const z of [-0.5, 0.5]) g.lathe(mul(T(0, 0, sz * z - 0.2 * k), RX(D2)), [[r, 0], [r * 1.06, 0.02], [r * 1.06, 0.4 * k], [r, 0.42 * k]], 'iron', 1, 20); for (const z of [-0.45, 0.45]) g.rod(ID, [0, 0, sz * z], [p.pl[0], p.pl[1], sz * z], 0.16 * k, 'iron', 1, 7); }
    else { const n = 3, w = sz / n; for (let i = 0; i < n; i++) g.box(T(0, 0, -sz / 2 + w * (i + 0.5)), sx, sy, w * 0.96, bm, tint(), { b: 0.07, grain: 0, seam: [0, 0, 0.6] }); for (const q of [-0.42, -0.2, 0.2, 0.42]) g.box(T(sx * q, 0, 0), 0.35 * k, sy * 1.12, sz * 1.06, 'iron', 1, { b: 0.03 }); g.lathe(mul(T(p.pl[0], p.pl[1], -sz * 0.75), RX(D2)), [[0.001, 0], [0.45 * k, 0], [0.45 * k, sz * 1.5], [0.001, sz * 1.5]], 'iron', 1.2, 14); }
    for (const q of p.parts || []) { const M = T(q.off[0], q.off[1], 0); if (q.m === 'weight') bucket(g, M, q.size[0], q.size[1], q.size[2] || q.size[0], k); else g.box(M, ...q.size, bm, tint(), { b: 0.06, grain: q.size[0] > q.size[1] ? 0 : 1 }); }
  }
  function piece(p, k) {
    const [sx, sy, sz] = p.size, st = p.str, g = geo(), up = sy > sx * 0.45 || sy > 3.2; let ropes = null, panes = null;
    if (p.m === 'timber') {
      beam(g, ID, sx, sy, sz, st === 'rotten' ? 'rot' : st === 'tough' ? 'dark' : 'wood', up);
      if (st === 'tough') for (const q of [-0.3, 0.3]) { g.box(T(0, sy * q, 0), sx * 1.05, 0.46 * k, sz * 1.07, 'iron', 1, { b: 0.05, grain: 0 }); for (const u of [-0.36, 0, 0.36]) g.box(T(sx * u, sy * q, -sz * 0.55), 0.24, 0.24, 0.14, 'iron', 1.3, { b: 0.05 }); }
      if (st === 'rotten' && id === 'yard' && up) { const w = Math.min(sx, sy) * 0.4; for (const a of [-1, 1]) for (let j = 0; j < 7; j++) g.box(mul(T(0, 0, -sz * 0.512), RZ(a * 0.8), T(rg(-0.03, 0.03), (-1 + j / 3) * w * 0.92, 0)), w * 0.27 * rg(0.8, 1.1), w * 0.34, 0.02, null, [0.62, 0.012, 0.01], { b: 0.004 }); }      // the red cross that says one hit will do
      if (p.hang !== undefined) { ropes = new THREE.Group(); for (const q of [-0.4, 0.4]) ropes.add(rope(sx * q, sy / 2, sy / 2 + p.rope, 0.13 * k)); }
    } else if (p.arm) arm(g, p, k);
    else if (p.ball) { if (id === 'yard') { g.sph(ID, sx / 2, sx / 2, sx / 2, 'iron', 1, 26); g.lathe(ID, [[0.3, sx * 0.48], [0.3, sx * 0.6], [0.01, sx * 0.6]], 'iron', 1, 10); } else g.rock(ID, sx * 1.04, sx * 1.04, sx * 1.04, 'stone', rg(0.85, 1.05), true); }
    else if (p.m === 'stone') stone(g, ID, sx, sy, sz);
    else if (p.m === 'crate') { crate(g, sx, sy, sz, k); if (id === 'yard') { panes = new THREE.Group(); for (let j = 0; j < 4; j++) { const q = new THREE.Mesh(new THREE.BoxGeometry(sx * 0.94, sy * 0.93, 0.09), glass); q.position.z = (j / 3 - 0.5) * sz * 0.78; panes.add(q); } } }
    else if (p.m === 'keg') keg(g, sx, sy, k);
    else if (p.m === 'load') { bucket(g, ID, sx, sy, sz, k); ropes = rope(0, sy * 0.62, sy / 2 + p.rope, 0.15 * k); }
    else if (p.m === 'cart') cart(g, sx, sy, sz);
    else g.box(ID, sx, sy, sz, 'iron');
    const o = mesh(g); if (ropes) { o.add(ropes); o.userData.rope = ropes; } if (panes) o.add(panes); return o;
  }

  /* the creatures: three poses, shade baked to the corners */
  const dv = new DataView(bin), hl = dv.getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, hl))), n = H.v; let at = 4 + hl;
  const P = new Int16Array(bin.slice(at, at + n * 8)); at += n * 8; const Nn = new Int8Array(bin, at, n * 4); at += n * 4; const C = new Uint8Array(bin, at, n * 4); at += n * 4; const MM = new Uint8Array(bin, at, n); at += n + (4 - n % 4) % 4; const IX = new Uint32Array(bin.slice(at, at + H.i * 4));
  const poses = H.poses.map(([i0, cnt]) => {      // y up; the bake's own handedness is the other one, so each triangle turns over
    const idx = IX.subarray(i0, i0 + cnt), lo = idx.reduce((a, b) => Math.min(a, b), 1e9), hi = idx.reduce((a, b) => Math.max(a, b), 0) + 1, m = hi - lo, p = new Float32Array(m * 3), nn = new Float32Array(m * 3), c = new Float32Array(m * 3), aM = new Float32Array(m * 4), ix = new Uint32Array(cnt); let foot = 1e9;
    for (let i = 0; i < m; i++) { const q = i + lo, ao = 0.35 + 0.65 * C[q * 4 + 3] / 255, w = CREATURE[MM[q]]; for (let j = 0; j < 3; j++) { p[i * 3 + j] = P[q * 4 + j] / H.k; nn[i * 3 + j] = Nn[q * 4 + j] / 127; c[i * 3 + j] = (C[q * 4 + j] / 255) ** 2 * (w[2] ? 1 : ao); } aM.set([PLAIN, w[0], w[1] || 0, w[2] || 0], i * 4); if (MM[q] !== 7) foot = Math.min(foot, p[i * 3 + 1]); }
    for (let i = 0; i < cnt; i += 3) { ix[i] = idx[i] - lo; ix[i + 1] = idx[i + 2] - lo; ix[i + 2] = idx[i + 1] - lo; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aM', new THREE.BufferAttribute(aM, 4)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(m * 2), 2)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.userData.foot = foot; g.userData.shared = true; return g;
  });
  function creature(p, k, i) { const o = new THREE.Group(), g = poses[i % poses.length], b = mesh(g), s = k * 1.08; if (id !== 'ice') b.material = skin; b.scale.setScalar(s); b.position.y = -p.size[1] / 2 - g.userData.foot * s; b.rotation.y = ((i * 0.37) % 1 - 0.5) * 0.7; o.add(b); return o; }      // onto its feet: the body the physics knows is a box

  const CH = { mine: { timber: 'wood', stone: 'stone', crate: 'crate', keg: 'red' }, ice: { timber: 'wood', stone: 'stone', crate: 'crate', keg: 'frost' }, yard: { timber: 'wood', stone: 'stone', crate: 'timber', keg: 'gas' } }[id];
  function chip(m) { const g = geo(); if (id === 'mine' && m !== 'stone') g.box(ID, 0.22, 1, 0.14, CH[m] || 'wood', rg(0.9, 1.4), { b: 0.02 }); else g.rock(ID, 1, 0.75, 0.62, CH[m] || 'wood', rg(0.85, 1.2), true); return g.done(); }
  return {
    mat, glass, geo, mesh, rope,
    piece: (p, k, i = 0) => (p.m === 'goblin' ? creature(p, k, i) : piece(p, k)),
    ground(q) { const g = geo(); if (id === 'yard') g.box(ID, ...q.size, 'dark', 0.9, { b: 0.08, grain: q.size[0] > q.size[1] ? 0 : 1 }); else if (id === 'ice') g.box(ID, ...q.size, 'dark', 1, { b: 0.2, grain: 0 }); else g.rock(ID, ...q.size, 'stone', 0.9); return mesh(g); },
    tie(p, k) { const g = geo(), t = p.tie; g.rod(ID, [t.u, t.h0, 0], [t.u, t.h1, 0], 0.15 * k, 'rope', 1, 7); g.box(T(t.u, t.h0 + 0.35 * k, 0), 0.9 * k, 0.7 * k, 0.9 * k, 'iron', 1.2, { b: 0.06 }); return mesh(g); },
    chips: (() => { const M = {}; return m => (M[m] || (M[m] = [0, 1, 2].map(() => { const g = chip(m); g.userData.shared = true; return g; })))[Math.floor(Math.random() * 3)]; })(),
  };
}
