// Cannon Duel: what its three scenes share (global THREE). The scenes are ported from their approved grey-boxes
// (tools/minigames/cannon-duel/scene.html, pirate.html, space.html), which were drawn with a handful of shape helpers
// adding plain meshes; here the same helpers hand out shared materials, and merge(group) then folds everything static
// under a group into one mesh a material, so a scene is tens of draws, not hundreds.
//
//   const st = createDuelStage(container, { fog: [hex, near, far] | null, far });
//   const h = st.helpers(() => parent)      the grey-boxes' helpers, adding to whatever group `parent` is just then
//   st.light({ hemi: [sky, ground, int], key: { color, int, pos, target, box, far }, fills: [[color, int, pos]] })
//   st.merge(group)                          fold a group's static meshes (not under userData.keep) together
//   st.burst(x, y, z, hex, size, speed)      sparks; st.dust(x, y, z, hex, n, r) a few fading puffs
//   st.shadows()                             the sun's shadows are drawn once; call when something has moved

export const RED = 0xb5332a, BLUE = 0x2c63b0, GOLD = 0xe2b545, WOOD = 0x7a5233, DWOOD = 0x4f3420, IRON = 0x2b2d33;
export const rng = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
export const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
export function tex(w, h, draw, rep) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]); return t; }

export function createDuelStage(container, o = {}) {
  const coarse = matchMedia('(pointer: coarse)').matches || !!window.__lowq;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 2 : 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  container.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(46, 1, 0.3, o.far || 30000);
  if (o.fog) scene.fog = new THREE.Fog(o.fog[0], o.fog[1], o.fog[2]);
  if (o.background !== undefined) scene.background = new THREE.Color(o.background);
  const sunDir = new THREE.Vector3(0, 1, 0);
  function light({ hemi, key, fills = [] }) {
    scene.add(new THREE.HemisphereLight(hemi[0], hemi[1], hemi[2]));
    const sun = new THREE.DirectionalLight(key.color, key.int); sun.position.set(...key.pos); sun.target.position.set(...(key.target || [0, 0, -110])); sun.castShadow = true;
    const n = coarse ? 2048 : 4096; sun.shadow.mapSize.set(n, n); const bx = key.box || [-240, 240, 200, -200]; Object.assign(sun.shadow.camera, { left: bx[0], right: bx[1], top: bx[2], bottom: bx[3], near: 40, far: key.far || 1200 }); sun.shadow.bias = -0.0008;
    scene.add(sun, sun.target); sunDir.copy(sun.position).sub(sun.target.position).normalize();
    for (const [c, i, p] of fills) { const f = new THREE.DirectionalLight(c, i); f.position.set(...p); scene.add(f); }
  }

  /* ---- shared materials ---- */
  const mats = new Map(), memo = (k, make) => { let m = mats.get(k); if (!m) { m = make(); mats.set(k, m); } return m; }, ok = v => JSON.stringify(v);
  const L = (c, q = {}) => memo('L' + c + ok(q), () => new THREE.MeshLambertMaterial({ color: c, ...q }));
  const P = (c, sh = 60, q = {}) => memo('P' + c + '|' + sh + ok(q), () => new THREE.MeshPhongMaterial({ color: c, shininess: sh, specular: 0x444444, ...q }));
  const B = (c, q = {}) => memo('B' + c + ok(q), () => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...q }));
  const GLOW = (c, op = 1) => memo('G' + c + '|' + op, () => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: op < 1, opacity: op, fog: false }));
  const ADD = (c, op = 1) => memo('A' + c + '|' + op, () => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const SG = new THREE.SphereGeometry(1, 20, 14);

  function helpers(par) {
    function add(g, m, x, y, z, cast = true, p = par()) { const mesh = new THREE.Mesh(g, typeof m === 'number' ? L(m) : m); mesh.position.set(x, y, z); mesh.castShadow = cast; mesh.receiveShadow = cast; p.add(mesh); return mesh; }
    const box = (w, h, d, c, x, y, z, cast = true, p = par()) => add(new THREE.BoxGeometry(w, h, d), c, x, y, z, cast, p);
    const sph = (r, c, x, y, z, sx = 1, sy = 1, sz = 1, cast = true, p = par()) => { const m = add(SG, c, x, y, z, cast, p); m.scale.set(r * sx, r * sy, r * sz); return m; };
    const cyl = (r0, r1, h, c, x, y, z, seg = 20, cast = true, p = par()) => add(new THREE.CylinderGeometry(r0, r1, h, seg), c, x, y, z, cast, p);
    function beam(a, b, r, m, p = par(), seg = 8) { const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), seg), typeof m === 'number' ? L(m) : m); mesh.position.copy(A).addScaledVector(d, 0.5); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); mesh.castShadow = true; p.add(mesh); return mesh; }
    function flag(x, y, z, h, c, p = par(), fw = h * 0.42) { cyl(h * 0.012 + 0.05, h * 0.016 + 0.06, h, DWOOD, x, y + h / 2, z, 8, true, p); const g = new THREE.PlaneGeometry(fw, fw * 0.6, 8, 3), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, Math.sin(q.getX(i) / fw * 7) * fw * 0.06); g.computeVertexNormals(); const f = add(g, L(c, { side: THREE.DoubleSide }), x + fw / 2, y + h - fw * 0.32, z, true, p); sph(h * 0.03 + 0.08, P(GOLD, 90), x, y + h, z, 1, 1, 1, false, p); return f; }
    function banner(w, h, c, x, y, z, p = par()) { const m = memo('banner' + c, () => { const hx = '#' + c.toString(16).padStart(6, '0'); const t = tex(128, 256, (k, tw, th) => { k.fillStyle = hx; k.fillRect(0, 0, tw, th); k.strokeStyle = '#e2b545'; k.lineWidth = 10; k.strokeRect(8, 8, tw - 16, th - 16); k.fillStyle = '#f3e6c0'; k.beginPath(); k.arc(tw / 2, th * 0.42, 30, 0, 7); k.fill(); k.fillStyle = hx; k.beginPath(); k.arc(tw / 2, th * 0.42, 17, 0, 7); k.fill(); }); return new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, toneMapped: false }); }); return add(new THREE.PlaneGeometry(w, h), m, x, y, z, false, p); }
    function cannon(s, x, y, z, ry, pitch, p = par(), bc = 0x3a3d44) { const g = new THREE.Group(); const m = (geo, mat, px, py, pz) => { const q = new THREE.Mesh(geo, mat); q.position.set(px, py, pz); q.castShadow = true; q.receiveShadow = true; g.add(q); return q; };
      const br = P(bc, 70), wd = L(WOOD), ir = P(IRON, 40), b = new THREE.Group(), tube = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 2.6, 18), br); tube.rotation.x = -Math.PI / 2; tube.position.z = -0.5; tube.castShadow = true; b.add(tube);
      for (const [zz, r] of [[-1.78, 0.25], [-1.0, 0.27], [0.0, 0.31], [0.78, 0.34]]) { const q = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 8, 20), P(GOLD, 90)); q.position.z = zz; b.add(q); }
      const kn = new THREE.Mesh(SG, br); kn.scale.setScalar(0.17); kn.position.z = 0.95; b.add(kn); const mo = new THREE.Mesh(new THREE.CircleGeometry(0.15, 16), B(0x0a0a0c)); mo.position.z = -1.805; mo.rotation.y = Math.PI; b.add(mo);
      b.position.set(0, 0.95, 0); b.rotation.x = pitch; g.add(b);
      m(new THREE.BoxGeometry(0.16, 0.5, 2.0), wd, -0.34, 0.62, 0.25); m(new THREE.BoxGeometry(0.16, 0.5, 2.0), wd, 0.34, 0.62, 0.25); m(new THREE.BoxGeometry(0.9, 0.14, 1.9), wd, 0, 0.42, 0.3);
      for (const sx of [-1, 1]) for (const zz of [-0.35, 0.95]) { const w = m(new THREE.CylinderGeometry(0.36, 0.36, 0.14, 18), wd, sx * 0.5, 0.36, zz); w.rotation.z = Math.PI / 2; const hb = m(new THREE.CylinderGeometry(0.1, 0.1, 0.17, 10), ir, sx * 0.5, 0.36, zz); hb.rotation.z = Math.PI / 2; }
      g.scale.setScalar(s); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; }
    function pile(x, y, z, r, p = par()) { const m = P(IRON, 60); for (let l = 0; l < 3; l++) for (let i = 0; i < 3 - l; i++) for (let j = 0; j < 3 - l; j++) sph(r, m, x + (i - (2 - l) / 2) * r * 2, y + r + l * r * 1.6, z + (j - (2 - l) / 2) * r * 2, 1, 1, 1, true, p); }
    function barrel(x, y, z, s = 1, p = par()) { cyl(0.34 * s, 0.3 * s, 0.9 * s, WOOD, x, y + 0.45 * s, z, 14, true, p); for (const k of [0.2, 0.7]) { const q = add(new THREE.TorusGeometry(0.335 * s, 0.025 * s, 6, 18), P(IRON, 30), x, y + k * s, z, false, p); q.rotation.x = Math.PI / 2; } }
    const tube = (pts, r, m, p = par()) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, r, 6), m, 0, 0, 0, false, p);
    const SMOKE = (c, op) => memo('S' + c + '|' + op, () => new THREE.MeshLambertMaterial({ color: c, transparent: true, opacity: op, depthWrite: false }));
    return { L, P, B, GLOW, ADD, SMOKE, add, box, sph, cyl, beam, flag, banner, cannon, pile, barrel, tube, memo, SG };
  }

  /* ---- fold a group's static meshes together, one mesh a material ---- */
  function merge(root) {
    root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), groups = new Map(), drop = [];
    root.traverse(m => {
      if (!m.isMesh || m.isInstancedMesh || m.userData.merged) return;
      for (let p = m; p && p !== root; p = p.parent) if (p.userData.keep) return;
      const mt = m.material; if (mt.transparent || mt.isShaderMaterial || (mt.vertexColors && !mt.userData.mergeColors)) return;   // a vertex-coloured material is merged only when it says so
      const k = mt.uuid + (m.castShadow ? 'c' : '') + (m.receiveShadow ? 'r' : '');
      if (!groups.has(k)) groups.set(k, { mat: mt, cast: m.castShadow, recv: m.receiveShadow, list: [] });
      groups.get(k).list.push({ geo: m.geometry, m: new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld) }); drop.push(m);
    });
    for (const m of drop) m.parent.remove(m);
    const v = new THREE.Vector3(), N3 = new THREE.Matrix3();
    for (const { mat, cast, recv, list } of groups.values()) {
      let n = 0; const src = list.map(it => { const g = it.geo.index ? it.geo.toNonIndexed() : it.geo; if (!g.attributes.normal) g.computeVertexNormals(); n += g.attributes.position.count; return { g, m: it.m }; });
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = mat.vertexColors ? new Float32Array(n * 3).fill(1) : null; let k = 0;
      for (const { g, m } of src) { const gp = g.attributes.position, gn = g.attributes.normal, gu = g.attributes.uv; N3.getNormalMatrix(m);
        for (let i = 0; i < gp.count; i++, k++) { v.fromBufferAttribute(gp, i).applyMatrix4(m); pos[k * 3] = v.x; pos[k * 3 + 1] = v.y; pos[k * 3 + 2] = v.z; v.fromBufferAttribute(gn, i).applyMatrix3(N3).normalize(); nor[k * 3] = v.x; nor[k * 3 + 1] = v.y; nor[k * 3 + 2] = v.z; if (gu) { uv[k * 2] = gu.getX(i); uv[k * 2 + 1] = gu.getY(i); } if (col && g.attributes.color) { const gc = g.attributes.color; col[k * 3] = gc.getX(i); col[k * 3 + 1] = gc.getY(i); col[k * 3 + 2] = gc.getZ(i); } } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const mesh = new THREE.Mesh(g, mat); mesh.castShadow = cast; mesh.receiveShadow = recv; mesh.userData.merged = true; root.add(mesh);
    }
    return root;
  }
  // empty a group, freeing what it held (the pieces are rebuilt when the size changes)
  function clear(g) { g.traverse(m => { if (m.isMesh && m.geometry && m.geometry !== SG) m.geometry.dispose(); }); while (g.children.length) g.remove(g.children[0]); }

  /* ---- sparks and dust ---- */
  const NS = 90, spos = new Float32Array(NS * 3), svel = [], sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(spos, 3));
  const sm = new THREE.PointsMaterial({ color: 0xffe9a8, size: 1.6, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false });
  const sparks = new THREE.Points(sg, sm); sparks.frustumCulled = false; scene.add(sparks); let slife = 0;
  function burst(x, y, z, hex = 0xffe9a8, size = 1.6, speed = 14) { sm.color.set(hex); sm.size = size; slife = 1; for (let i = 0; i < NS; i++) { spos.set([x, y, z], i * 3); const a = Math.random() * 6.283, e = Math.random() * 1.3 - 0.1; svel[i] = [Math.cos(a) * Math.cos(e) * speed * (0.4 + Math.random()), Math.sin(e) * speed * (0.5 + Math.random()), Math.sin(a) * Math.cos(e) * speed * (0.4 + Math.random())]; } sg.attributes.position.needsUpdate = true; }
  const puffs = [], PG = new THREE.SphereGeometry(1, 10, 8);
  function dust(x, y, z, hex = 0xd8d2c6, n = 8, r = 3, rise = 3) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(PG, new THREE.MeshLambertMaterial({ color: hex, transparent: true, opacity: 0.55, depthWrite: false })); m.position.set(x + (Math.random() - 0.5) * r * 2, y + Math.random() * r, z + (Math.random() - 0.5) * r * 2); m.scale.setScalar(r * (0.35 + Math.random() * 0.5)); scene.add(m); puffs.push({ m, life: 1, v: [(Math.random() - 0.5) * 2, rise * (0.5 + Math.random()), (Math.random() - 0.5) * 2], k: 0.25 + Math.random() * 0.2 }); } }
  // a run of bursts over a few seconds (the ending): pts [[x, y, z]...], one every `gap` seconds
  const volleys = [];
  function volley(pts, { n = 14, gap = 0.28, hex = 0xffd9a0, size = 2.2, speed = 20, smoke = 0x55504a, r = 4 } = {}) { for (let i = 0; i < n; i++) { const q = pts[i % pts.length]; volleys.push({ t: i * gap, p: [q[0] + (Math.random() - 0.5) * r, q[1] + (Math.random() - 0.5) * r, q[2] + (Math.random() - 0.5) * r], hex, size, speed, smoke, r }); } }
  function tick(dt) {
    for (let i = volleys.length - 1; i >= 0; i--) { const v = volleys[i]; v.t -= dt; if (v.t <= 0) { burst(v.p[0], v.p[1], v.p[2], v.hex, v.size, v.speed); if (v.smoke != null) dust(v.p[0], v.p[1], v.p[2], v.smoke, 3, v.r * 0.6, 3); volleys.splice(i, 1); } }
    if (slife > 0) { slife -= dt * 0.8; sm.opacity = Math.max(0, slife); for (let i = 0; i < NS; i++) { svel[i][1] -= 12 * dt; spos[i * 3] += svel[i][0] * dt; spos[i * 3 + 1] += svel[i][1] * dt; spos[i * 3 + 2] += svel[i][2] * dt; } sg.attributes.position.needsUpdate = true; }
    for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.life -= dt * p.k; p.m.position.x += p.v[0] * dt; p.m.position.y += p.v[1] * dt; p.m.position.z += p.v[2] * dt; p.m.scale.multiplyScalar(1 + dt * 0.35); p.m.material.opacity = Math.max(0, p.life) * 0.55; if (p.life <= 0) { scene.remove(p.m); p.m.material.dispose(); puffs.splice(i, 1); } }
  }
  const shadows = () => { renderer.shadowMap.needsUpdate = true; };
  return { renderer, scene, camera, sunDir, coarse, light, helpers, merge, clear, burst, dust, volley, tick, shadows, aimShadows() {} };
}
