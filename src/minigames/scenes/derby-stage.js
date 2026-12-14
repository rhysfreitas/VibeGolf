// Carnival Derby: what its three scenes share (global THREE). A plain renderer with no tone mapping and painted
// colours, as the approved mock-ups were drawn (tools/minigames/derby/*.html), static shapes merged into a few
// vertex-coloured meshes, and bulbs as one instanced draw plus one draw of halos.
//
//   const st = createDerbyStage(container, { fog: [hex, near, far], hemi: [sky, ground, int], key: { color, int, pos, target, box } });
//   st.B.box(w, h, d, hex, x, y, z, { r, s, in, kind })   merged shapes ('lit', 'shiny' or 'glow')
//   st.bulb(x, y, z, size, colour)                        a bulb that is always on
//   const k = st.lamp(x, y, z, size, colour); st.lampOn(k, true)   one the game switches
//   st.finish()                                           build the merged meshes and the bulbs

export const tex = (w, h, draw, o = {}) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.repeat); } return t; };
export function star(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); }
export const rng = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

const BULB_COLS = [[1, 0.82, 0.5], [1, 0.35, 0.3], [0.4, 0.65, 1], [1, 0.8, 0.3], [0.4, 0.95, 0.55], [0.6, 1, 0.7], [1, 0.25, 0.2], [1, 1, 1]];

export function createDerbyStage(container, o = {}) {
  const coarse = matchMedia('(pointer: coarse)').matches || !!window.__lowq;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 2 : 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.1, 9000);
  const fog = o.fog || [0xdddddd, 500, 2600]; scene.fog = new THREE.Fog(fog[0], fog[1], fog[2]);
  const hemi = o.hemi || [0xffffff, 0x888888, 0.6]; scene.add(new THREE.HemisphereLight(hemi[0], hemi[1], hemi[2]));
  const K = o.key || {}, key = new THREE.DirectionalLight(K.color || 0xfff0d6, K.int || 0.65);
  key.position.set(...(K.pos || [-100, 300, 100])); key.target.position.set(...(K.target || [0, 0, -120]));
  key.castShadow = true; key.shadow.mapSize.set(coarse ? 2048 : 4096, coarse ? 2048 : 4096);
  const bx = K.box || [-260, 260, 220, -220]; Object.assign(key.shadow.camera, { left: bx[0], right: bx[1], top: bx[2], bottom: bx[3], near: 20, far: K.far || 1200 }); key.shadow.bias = -0.0008;
  scene.add(key, key.target);
  if (o.fill) { const f = new THREE.DirectionalLight(o.fill[0], o.fill[1]); f.position.set(...o.fill[2]); scene.add(f); }
  const sunDir = key.position.clone().sub(key.target.position).normalize();

  /* ---- merged shapes ---- */
  const bins = { lit: [], shiny: [], glow: [] }, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), SC = new THREE.Vector3(), N3 = new THREE.Matrix3(), C = new THREE.Color(), v = new THREE.Vector3();
  const UNIT = { box: new THREE.BoxGeometry(1, 1, 1), sph: new THREE.SphereGeometry(1, 20, 14), cyl: {} };
  function add(geo, hex, { p = [0, 0, 0], r = null, s = null, in: parent = null, kind = 'lit' } = {}) {
    E.set(r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 0, (r && r[3]) || 'XYZ'); Q.setFromEuler(E);
    M.compose(P.set(p[0], p[1], p[2]), Q, s ? SC.set(s[0], s[1], s[2]) : SC.set(1, 1, 1)); if (parent) M.premultiply(parent);
    bins[kind].push({ geo, m: M.clone(), hex });
  }
  const B = {
    add,
    box: (w, h, d, hex, x, y, z, q = {}) => add(UNIT.box, hex, { ...q, p: [x, y, z], s: q.s ? [w * q.s[0], h * q.s[1], d * q.s[2]] : [w, h, d] }),
    sph: (rad, hex, x, y, z, q = {}) => add(UNIT.sph, hex, { ...q, p: [x, y, z], s: q.s ? [rad * q.s[0], rad * q.s[1], rad * q.s[2]] : [rad, rad, rad] }),
    cyl: (r0, r1, h, hex, x, y, z, q = {}) => { const k = `${(r1 / (r0 || 1e-6)).toFixed(3)}|${q.seg || 16}`; UNIT.cyl[k] = UNIT.cyl[k] || new THREE.CylinderGeometry(r1 / (r0 || 1e-6), 1, 1, q.seg || 16); add(UNIT.cyl[k], hex, { ...q, p: [x, y, z], s: [r0 || 1e-6, h, r0 || 1e-6] }); },
  };
  function build(list, mat, shadows) {
    let n = 0; const src = list.map(it => { const g = it.geo.index ? it.geo.toNonIndexed() : it.geo; n += g.attributes.position.count; return { ...it, g }; });
    if (!n) return null;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let k = 0;
    for (const it of src) {
      const gp = it.g.attributes.position, gn = it.g.attributes.normal; N3.getNormalMatrix(it.m); C.set(it.hex);   // raw, as the mock-ups were painted (three r147, legacy colour)
      for (let i = 0; i < gp.count; i++, k += 3) {
        v.fromBufferAttribute(gp, i).applyMatrix4(it.m); pos[k] = v.x; pos[k + 1] = v.y; pos[k + 2] = v.z;
        v.fromBufferAttribute(gn, i).applyMatrix3(N3).normalize(); nor[k] = v.x; nor[k + 1] = v.y; nor[k + 2] = v.z;
        col[k] = C.r; col[k + 1] = C.g; col[k + 2] = C.b;
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = shadows; m.frustumCulled = false; scene.add(m); return m;
  }

  /* ---- bulbs ---- */
  const bulbs = [];
  const bulb = (x, y, z, s = 1, c = 0, on = 1) => bulbs.push([x, y, z, s, c, on]) - 1;
  let core = null, halo = null; const MM = new THREE.Matrix4(), CC = new THREE.Color();
  function lampOn(i, on) {
    if (!core || bulbs[i][5] === (on ? 1 : 0)) { bulbs[i][5] = on ? 1 : 0; if (!core) return; }
    bulbs[i][5] = on ? 1 : 0; const c = BULB_COLS[bulbs[i][4]];
    if (on) CC.setRGB(0.55 + c[0] * 0.45, 0.55 + c[1] * 0.45, 0.55 + c[2] * 0.45); else CC.setRGB(0.12, 0.11, 0.1);
    core.setColorAt(i, CC); core.instanceColor.needsUpdate = true; halo.geometry.attributes.aOn.setX(i, on ? 1 : 0); halo.geometry.attributes.aOn.needsUpdate = true;
  }
  const U = { uH: { value: 800 }, uT: { value: 0 } };
  function finish() {
    build(bins.lit, new THREE.MeshLambertMaterial({ vertexColors: true }), true);
    build(bins.shiny, new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x555555 }), true);
    build(bins.glow, new THREE.MeshBasicMaterial({ vertexColors: true }), false);
    bins.lit = []; bins.shiny = []; bins.glow = [];
    const n = bulbs.length; if (!n) return;
    core = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), n); core.frustumCulled = false;
    const pos = new Float32Array(n * 3), sz = new Float32Array(n), cl = new Float32Array(n * 3), on = new Float32Array(n);
    bulbs.forEach(([x, y, z, s, c, lit], i) => { MM.makeScale(s, s, s).setPosition(x, y, z); core.setMatrixAt(i, MM); const q = BULB_COLS[c]; if (lit) CC.setRGB(0.55 + q[0] * 0.45, 0.55 + q[1] * 0.45, 0.55 + q[2] * 0.45); else CC.setRGB(0.12, 0.11, 0.1); core.setColorAt(i, CC); pos.set([x, y, z], i * 3); sz[i] = s; cl.set(q, i * 3); on[i] = lit; });
    scene.add(core);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.BufferAttribute(sz, 1)); g.setAttribute('aC', new THREE.BufferAttribute(cl, 3)); g.setAttribute('aOn', new THREE.BufferAttribute(on, 1));
    halo = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U,
      vertexShader: 'attribute float aS;attribute float aOn;attribute vec3 aC;varying vec4 vC;uniform float uH;uniform float uT;void main(){float tw=0.82+0.18*sin(uT*3.1+position.x*1.7+position.y*2.3);vC=vec4(aC,aOn*tw);vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=min(36.,aS*5.0*uH*projectionMatrix[1][1]*.5/max(.1,-mv.z)+2.);}',
      fragmentShader: 'varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.1);gl_FragColor=vec4(vC.rgb,1.)*a*.7*vC.a;}' }));
    halo.frustumCulled = false; scene.add(halo);
  }
  // a mesh of its own (something that moves, or has a texture)
  const mesh = (geo, mat, x = 0, y = 0, z = 0, { cast = true, parent = scene } = {}) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; };
  const tick = clock => { U.uT.value = clock; U.uH.value = renderer.domElement.height; };
  return { renderer, scene, camera, sunDir, coarse, key, B, bulb, lamp: (x, y, z, s, c) => bulb(x, y, z, s, c, 0), lampOn, finish, mesh, tick, aimShadows() {} };
}

// a little burst of sparks where a ball scored (one Points draw, reused)
export function createSparks(scene, n = 60) {
  const pos = new Float32Array(n * 3), vel = [], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: 0xffe9a8, size: 1.6, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts); let life = 0;
  return {
    burst(x, y, z, hex = 0xffe9a8, size = 1.6, speed = 14) { m.color.set(hex); m.size = size; life = 1; for (let i = 0; i < n; i++) { pos.set([x, y, z], i * 3); const a = Math.random() * 6.283, e = Math.random() * 1.2; vel[i] = [Math.cos(a) * Math.cos(e) * speed * (0.4 + Math.random()), Math.sin(e) * speed * (0.5 + Math.random()), Math.sin(a) * Math.cos(e) * speed * (0.4 + Math.random())]; } g.attributes.position.needsUpdate = true; },
    update(dt) { if (life <= 0) return; life -= dt * 0.9; m.opacity = Math.max(0, life); for (let i = 0; i < n; i++) { vel[i][1] -= 14 * dt; pos[i * 3] += vel[i][0] * dt; pos[i * 3 + 1] += vel[i][1] * dt; pos[i * 3 + 2] += vel[i][2] * dt; } g.attributes.position.needsUpdate = true; },
  };
}
