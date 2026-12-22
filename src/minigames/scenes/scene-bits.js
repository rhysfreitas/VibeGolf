// Small drawing helpers shared by Shape It's Cloud Fiesta and Fountains scenes (global THREE).

// one geometry from many (each with position, normal, optional uv and color); non-indexed out
export function mergeGeos(list, { color = false, uv = true } = {}) {
  const parts = list.map(g => (g.index ? g.toNonIndexed() : g));
  let n = 0; for (const g of parts) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uvs = uv ? new Float32Array(n * 2) : null, col = color ? new Float32Array(n * 3) : null;
  let o = 0;
  for (const g of parts) {
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3);
    if (g.attributes.normal) nor.set(g.attributes.normal.array, o * 3);
    if (uvs && g.attributes.uv) uvs.set(g.attributes.uv.array, o * 2);
    if (col) { if (g.attributes.color) col.set(g.attributes.color.array, o * 3); else col.fill(1, o * 3, (o + c) * 3); }
    o += c;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (uvs) out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}

// paint a geometry one colour (for merged vertex-coloured batches)
export function tint(g, hex) {
  g = g.index ? g.toNonIndexed() : g;
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

// a geometry moved, turned and scaled
export function place(g, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] } = {}) {
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
  return g;
}

// a cylinder between two points
export function between(a, b, r0, r1 = r0, seg = 6) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
  const g = new THREE.CylinderGeometry(r1, r0, L, seg, 1, false);
  g.translate(0, L / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(A, q, new THREE.Vector3(1, 1, 1)));
  return g;
}

// a soft round glow for sprites and points
let glowTexCache = null;
export function glowTex() {
  if (glowTexCache) return glowTexCache;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.22, 'rgba(255,255,255,0.65)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  glowTexCache = new THREE.CanvasTexture(cv); return glowTexCache;
}

// points that keep a size in metres (sizeAttenuation) with per-point colour and size; one draw
export function glowPoints(list, { size = 1, opacity = 1, additive = true, depthTest = true } = {}) {
  const n = list.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), sz = new Float32Array(n);
  list.forEach((q, i) => { pos.set(q.p, i * 3); const c = new THREE.Color(q.c ?? 0xffffff).multiplyScalar(q.k ?? 1); col.set([c.r, c.g, c.b], i * 3); sz[i] = q.s ?? 1; });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('size', new THREE.BufferAttribute(sz, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest, toneMapped: false, vertexColors: true, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uMap: { value: glowTex() }, uSize: { value: size }, uScale: { value: 400 }, uOp: { value: opacity }, uT: { value: 0 } },
    vertexShader: `attribute float size; uniform float uSize, uScale; varying vec3 vC;
      void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = max(1.5, size * uSize * uScale / -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uOp; varying vec3 vC;
      void main(){ vec4 t = texture2D(uMap, gl_PointCoord); gl_FragColor = ${additive ? 'vec4(vC * t.a * uOp, t.a * uOp)' : 'vec4(vC, t.a * uOp)'}; }`,
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
  return pts;
}
// keep a glowPoints' metre sizes right for the camera's lens and the canvas height (call on resize or each frame)
export function sizePoints(pts, camera, renderer) {
  const h = renderer.domElement.height || 400;
  pts.material.uniforms.uScale.value = h / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
}

// A live mesh with its scene's light baked to its corners (bake/bl.py `bakemesh`: Shape It's ships and biplane): uint32
// corners, uint32 corners before the part that can be left off (landing gear); int16 xyz in half millimetres; then an
// sRGB colour a corner for each copy. Returns one mesh a copy, all sharing the geometry; mesh.userData.part(on) draws
// the last part or not.
export async function cornerMesh(url) {
  const buf = await (await fetch(url)).arrayBuffer(), [n, body] = new Uint32Array(buf, 0, 2), raw = new Int16Array(buf, 8, n * 3), pos = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) pos[i] = raw[i] / 2000;
  const P = new THREE.BufferAttribute(pos, 3), mat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false, side: THREE.DoubleSide });
  mat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= pow(vColor, vec3(2.2));'); };
  const out = [];
  for (let at = 8 + n * 6; at + n * 3 <= buf.byteLength; at += n * 3) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', P); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(buf, at, n * 3), 3, true));
    const m = new THREE.Mesh(g, mat); m.userData.part = on => g.setDrawRange(0, on ? n : body); out.push(m);
  }
  return out;
}
