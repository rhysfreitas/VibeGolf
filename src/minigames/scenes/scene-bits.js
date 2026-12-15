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

// the hitting mat both new scenes put under the ball (the grey-box's green square): artificial turf in a rubber
// border, `size` metres square, its top a few millimetres up (the ball sits 30 mm up)
export function hittingMat(size = 3.2) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
  g.fillStyle = '#1f2421'; g.fillRect(0, 0, 256, 256);
  const b = 10; g.fillStyle = '#3f7d46'; g.fillRect(b, b, 256 - 2 * b, 256 - 2 * b);
  for (let i = 0; i < 9000; i++) { const x = b + Math.random() * (256 - 2 * b), y = b + Math.random() * (256 - 2 * b), l = 34 + Math.random() * 22; g.fillStyle = `hsl(${120 + Math.random() * 14},${34 + Math.random() * 14}%,${l}%)`; g.fillRect(x, y, 1, 2); }
  g.fillStyle = 'rgba(255,255,255,0.08)'; for (let x = b; x < 256 - b; x += 16) g.fillRect(x, b, 8, 256 - 2 * b); // the pile's lay
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.BoxGeometry(size, 0.024, size), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }));
  m.position.y = 0.006; m.receiveShadow = true;
  return m;
}
