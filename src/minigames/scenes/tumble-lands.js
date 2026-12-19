// Tumble Tower's other scenes (global THREE): the Ice citadel and the Demolition yard. Ported from the grey-box Rhys
// picked (tools/minigames/knock-down/scene.html with &scene=ice|yard, book 7, 18 December 2026); keep each at least as
// good as its renders in that folder's out/ (b7-*.png). tumble-mine.js builds the stage (renderer, camera, light,
// effects, the builds) and calls dressScene for anything that isn't the mine. Each scene has its own creature
// (Rhys, 18 December 2026: "their own creatures like little yetis for the ice citadel and ... gremlins or something
// for the construction yard"): a yeti in the ice, a gremlin in a hard hat in the yard.
//
//   const X = dressScene('ice' | 'yard', ctx)
//   X.idle[i]        the group of things piled on pad i while it's empty (hidden when a build stands there)
//   X.matFor(p)      a piece's material, or null to use the mine's
//   X.pieceMesh(p,k) a piece's mesh for the scene's own looks (keg, load, boulder), or null
//   X.creature()     a THREE.Group of the creature's parts (baked into one mesh by tumble-mine.js)
//   X.chip(m)        the colour of the bits a broken piece throws;  X.flash  the blast's three colours
//   X.hemi, X.sun    the light;  X.groundCol  the colour of fixed ground in a build (steps, shelves, slides)

export function dressScene(id, c) {
  const { S, add, box, sph, cyl, tex, L, B, rnd, hash, MD, BOX, SG, coarse } = c;
  const landT = (w, d, nx, nz, cx, cz, colFn, lift = 0) => {
    const g = new THREE.PlaneGeometry(w, d, nx, nz); g.rotateX(-Math.PI / 2); const p = g.attributes.position, col = new Float32Array(p.count * 3), G = MD.bare;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + cx, z = p.getZ(i) + cz, y = G(x, z), e = 1.5, ny = 1 / Math.hypot(1, (G(x + e, z) - G(x - e, z)) / (2 * e), (G(x, z + e) - G(x, z - e)) / (2 * e));
      p.setXYZ(i, x, y + lift, z); col.set(colFn(x, z, y, ny).map(v => Math.pow(v, 2.2)), i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return add(g, new THREE.MeshLambertMaterial({ vertexColors: true }), 0, 0, 0, false);
  };
  const sky = stops => { const t = tex(16, 512, (q, w, h) => { const g = q.createLinearGradient(0, 0, 0, h); stops.forEach(([a, b]) => g.addColorStop(a, b)); q.fillStyle = g; q.fillRect(0, 0, w, h); });
    add(new THREE.SphereGeometry(4600, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, toneMapped: false }), 0, -80, -300, false).receiveShadow = false; };
  const rep = (t, a, b) => { const q = t.clone(); q.needsUpdate = true; q.repeat.set(Math.max(1, Math.round(a)), Math.max(1, Math.round(b))); return q; };
  const N = coarse ? 0.6 : 0.75;
  return id === 'ice' ? ice() : yard();

  /* ==================== the Ice citadel ==================== */
  function ice() {
    S.fog = new THREE.Fog(0xdde9f2, 260, 2500);
    sky([[0, '#28588f'], [0.5, '#7fb0d8'], [0.85, '#d9e7f0'], [1, '#f4f7f8']]);
    { const mm = L(0x9db3c9), sn = L(0xffffff); for (let q = 0; q < 21; q++) { const x = -2800 + q * 270 + rnd() * 140, z = -1400 - rnd() * 900, h = 560 + rnd() * 560, r = 400 + rnd() * 300; const o = add(new THREE.ConeGeometry(r, h, 7), mm, x, h / 2 - 60, z, false); o.rotation.y = rnd() * 3; const c2 = add(new THREE.ConeGeometry(r * 0.62, h * 0.62, 7), sn, x, h * 0.69 - 60 + 0.5, z, false); c2.rotation.y = o.rotation.y; } }
    const col = (x, z, y, ny) => { const n = hash(Math.floor(x / 5), Math.floor(z / 5)), d = -z; let q = [0.93 + 0.03 * n, 0.95 + 0.03 * n, 0.985];
      if (ny < 0.9) { const t = Math.min(1, (0.9 - ny) / 0.14), band = 0.05 * Math.sin(y * 0.8 + x * 0.02), rk = [0.50 + 0.05 * n + band, 0.72 + 0.04 * n + band, 0.88 + 0.03 * n]; q = q.map((v, i) => v + (rk[i] - v) * t); }
      if (d > 18 && d < 76 && y < MD.FLOOR + 1) q = [0.66 + 0.04 * n, 0.84 + 0.03 * n, 0.93];
      if (d < 6) q = [0.62, 0.67, 0.74]; return q; };
    landT(640, 420, Math.round(426 * N), Math.round(280 * N), 0, -130, col); landT(3600, 2400, 144, 96, 0, -900, col, -2.5);
    add(new THREE.PlaneGeometry(900, 54).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ color: 0x8cc6e2, shininess: 140, specular: 0xffffff, transparent: true, opacity: 0.55 }), 0, MD.FLOOR + 0.25, -47, false);
    const blockT = tex(256, 256, (q, w, h) => { q.fillStyle = '#ffffff'; q.fillRect(0, 0, w, h); q.strokeStyle = 'rgba(40,70,110,0.45)'; q.lineWidth = 3; for (let j = 0; j < 4; j++) { q.beginPath(); q.moveTo(0, j * 64); q.lineTo(w, j * 64); q.stroke(); for (let i = 0; i < 4; i++) { const x = i * 64 + (j % 2 ? 32 : 0); q.beginPath(); q.moveTo(x, j * 64); q.lineTo(x, j * 64 + 64); q.stroke(); } } });
    // the pads: shelves of cut ice blocks, a brazier at each front corner; ice blocks piled ready on the empty ones
    const idle = [];
    for (const p of MD.PADS) {
      const sd = L(0x9cc8e6, { map: rep(blockT, 8, 3) }), m = [sd, sd, L(0x6f8ba6), L(0x7fa9c8), sd, sd];
      const o = new THREE.Mesh(new THREE.BoxGeometry(p.hw * 2, 18, p.hd * 2), m); o.position.set(p.x, p.y - 8.9, -p.d); o.castShadow = true; o.receiveShadow = true; S.add(o);
      for (const sx of [-1, 1]) { cyl(0.5, 0.3, 1.6, 0x3a4350, p.x + sx * (p.hw - 1), p.y + 0.8, -(p.d - p.hd + 1), 8); sph(0.6, B(0xffb040), p.x + sx * (p.hw - 1), p.y + 2.0, -(p.d - p.hd + 1), 1, 1.3, 1, false); }
      const g = new THREE.Group(); g.userData.keep = true; S.add(g); idle.push(g);
      box(4, 2, 3, iceM(0x6fb6e6), p.x - 4, p.y + 1, -p.d, true, g); box(4, 2, 3, iceM(0x6fb6e6), p.x - 3.4, p.y + 3, -p.d - 0.4, true, g).rotation.y = 0.2; box(3, 3, 3, 0xfafcff, p.x + 5, p.y + 1.5, -p.d + 1, true, g);
    }
    // the citadel across the head of the glacier: a curtain wall, round towers under blue roofs, the keep
    { const W1 = L(0x7f9bb8, { map: rep(blockT, 30, 3) }), TW = L(0x8aa5c0), RF = L(0x355f95), SN = L(0xffffff), Y = 26, D = 226;
      box(330, 24, 9, W1, 0, Y + 12, -D, true); for (let x = -162; x <= 162; x += 9) box(4.5, 3.2, 9, 0x8aa5c0, x, Y + 25.6, -D, false); box(330, 0.8, 9.6, SN, 0, Y + 24.3, -D, false);
      box(16, 17, 10, 0x1d2a3a, 0, Y + 8.5, -D + 0.4, false);
      for (const [x, h, r] of [[-165, 46, 12], [-98, 40, 10], [-30, 52, 12], [30, 52, 12], [98, 40, 10], [165, 46, 12]]) { cyl(r, r * 1.08, h, TW, x, Y + h / 2, -D, 16); cyl(r * 1.12, r * 1.12, 2.4, SN, x, Y + h + 1.2, -D, 16, false); add(new THREE.ConeGeometry(r * 1.18, r * 2.1, 16), RF, x, Y + h + 2.4 + r * 1.05, -D); box(0.3, 9, 0.3, 0x2a2a2e, x, Y + h + r * 2.1 + 6, -D, false); add(new THREE.PlaneGeometry(7, 3.6), L(0xd9482b, { side: THREE.DoubleSide }), x + 3.7, Y + h + r * 2.1 + 8.2, -D, false); }
      box(70, 74, 46, L(0x7590ae), 20, Y + 37, -D - 58); box(74, 2, 50, SN, 20, Y + 75, -D - 58, false);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cyl(8, 8.6, 90, TW, 20 + sx * 35, Y + 45, -D - 58 + sz * 23, 14); add(new THREE.ConeGeometry(9.6, 22, 14), RF, 20 + sx * 35, Y + 101, -D - 58 + sz * 23); }
      cyl(11, 12, 112, TW, -64, Y + 56, -D - 44, 16); add(new THREE.ConeGeometry(13, 34, 16), RF, -64, Y + 129, -D - 44); }
    // snow-laden firs on the gentler ground (two instanced draws)
    { const spots = []; for (let q = 0; q < 1400 && spots.length < 120; q++) { const x = -260 + rnd() * 520, d = 90 + rnd() * 120, y = MD.ground(x, -d), e = 2, sl = Math.hypot(MD.ground(x + e, -d) - MD.ground(x - e, -d), MD.ground(x, -d + e) - MD.ground(x, -d - e)) / (2 * e);
        if (sl > 0.4 || MD.PADS.some(p => Math.abs(x - p.x) < p.hw + 8 && Math.abs(d - p.d) < p.hd + 10) || Math.abs(x) < 24) continue; spots.push([x, y, -d, 8 + rnd() * 8]); }
      const cg = new THREE.ConeGeometry(1, 1, 7), a = new THREE.InstancedMesh(cg, L(0x2f5a4a), spots.length), b = new THREE.InstancedMesh(cg, L(0xf4f8fb), spots.length), m = new THREE.Matrix4(), Q = new THREE.Quaternion();
      spots.forEach(([x, y, z, h], i) => { a.setMatrixAt(i, m.compose(new THREE.Vector3(x, y + h * 0.5, z), Q, new THREE.Vector3(h * 0.24, h, h * 0.24))); b.setMatrixAt(i, m.compose(new THREE.Vector3(x, y + h * 0.74, z), Q, new THREE.Vector3(h * 0.15, h * 0.54, h * 0.15))); });
      a.castShadow = true; S.add(a, b); }
    // your lookout: a stone platform under snow, an ice arch with icicles, a brazier either side
    box(60, 1, 36, 0x8492a4, 0, -0.5, 14, false); box(1.5, 0.05, 3, 0x3f7d3f, 0, 0.03, 0.4, false);
    for (const sx of [-1, 1]) { box(1.1, 6.2, 1.1, iceM(0x86c8ee, 0.92), sx * 6.4, 3.1, -1.6); box(1.5, 0.5, 1.5, 0xfafcff, sx * 6.4, 0.25, -1.6, false); box(3.2, 0.9, 1.2, 0xfafcff, sx * 8.4, 0.45, -3.2, false); }
    box(14.4, 0.9, 1.1, iceM(0x86c8ee, 0.92), 0, 6.6, -1.6); box(14.8, 0.3, 1.4, 0xfafcff, 0, 7.2, -1.6, false);
    for (let q = 0; q < 13; q++) { const x = -6 + q * 1.0 + rnd() * 0.3, h = 0.5 + rnd() * 1.1; const ic = add(new THREE.ConeGeometry(0.14, h, 6), iceM(0xd4eefb, 0.9), x, 6.15 - h / 2, -1.6, false); ic.rotation.x = Math.PI; }
    box(13, 0.3, 0.5, 0xfafcff, 0, 0.15, -3.9, false);

    // the pieces: ice (pale ice breaks at a touch, dark blue takes two hits), packed snow, ice lanterns, frost bombs, icicles
    const mats = {};
    const matFor = p => {
      if (p.m === 'timber') return p.str === 'rotten' ? (mats.ri = mats.ri || iceM(0xd8f2fb, 0.7)) : p.str === 'tough' ? (mats.ti = mats.ti || iceM(0x1d5a9e, 0.95)) : (mats.ice = mats.ice || iceM(0x2f8fd8, 0.95));
      if (p.m === 'stone') return L(0xfafcff, { map: rep(blockT, p.size[0] / 5, p.size[1] / 5) });
      if (p.m === 'crate') return (mats.lan = mats.lan || new THREE.MeshPhongMaterial({ color: 0xbff2f7, transparent: true, opacity: 0.6, shininess: 120, emissive: 0x2aa6c0, emissiveIntensity: 0.35 }));
      return null;
    };
    const pieceMesh = (p, k) => {
      const [sx, sy] = p.size; let o = null; const A2 = (g, m, x, y, z) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = true; o.add(q); return q; };
      if (p.m === 'keg') { o = new THREE.Group(); A2(new THREE.IcosahedronGeometry(sx * 0.42, 0), B(0x49e0f0), 0, 0, 0); A2(new THREE.IcosahedronGeometry(sx * 0.56, 1), new THREE.MeshPhongMaterial({ color: 0xcff6ff, transparent: true, opacity: 0.45, shininess: 140 }), 0, 0, 0);
        for (let j = 0; j < 8; j++) { const a = j * 0.785, q = A2(new THREE.ConeGeometry(sx * 0.12, sx * 0.5, 5), L(0xe6fbff), Math.cos(a) * sx * 0.55, (j % 2 ? 0.25 : -0.1) * sx, Math.sin(a) * sx * 0.55); q.rotation.z = -Math.cos(a) * 1.3; q.rotation.x = Math.sin(a) * 1.3; } return o; }
      if (p.m === 'load') { o = new THREE.Group(); const ic = A2(new THREE.ConeGeometry(sx * 0.55, sy * 1.25, 7), iceM(0xbfe8fa, 0.9), 0, -sy * 0.1, 0); ic.rotation.x = Math.PI; A2(new THREE.CylinderGeometry(sx * 0.6, sx * 0.55, sy * 0.16, 7), L(0xfafcff), 0, sy * 0.5, 0);
        const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * k, 0.16 * k, p.rope, 6), L(0xd9c39a)); rp.position.y = sy / 2 + p.rope / 2; o.add(rp); o.userData.rope = rp; return o; }
      if (p.ball) { o = new THREE.Mesh(new THREE.IcosahedronGeometry(sx / 2, 1), new THREE.MeshPhongMaterial({ color: 0xd4eefb, flatShading: true, shininess: 80 })); o.castShadow = true; return o; }
      return null;
    };
    return { idle, matFor, pieceMesh, creature: yeti, chip: m => (m === 'stone' ? 0xffffff : m === 'crate' ? 0xbff2f7 : m === 'keg' ? 0x49e0f0 : 0x9fd4ee), flash: [0x2fb8ee, 0x9fe8ff, 0xffffff],
      hemi: [0xe6f0fa, 0x9fb2c6, 0.9], sun: 0xfff6ea, groundCol: 0xa9d0ea, puff: 0xf4f8fb };
  }

  /* ==================== the Demolition yard ==================== */
  function yard() {
    S.fog = new THREE.Fog(0xd8d2c6, 240, 2300);
    sky([[0, '#4f86c0'], [0.5, '#a3c0d8'], [0.85, '#e0d8c8'], [1, '#eee6d8']]);
    const F = MD.FLOOR;
    for (let q = 0; q < 70; q++) { const x = -2200 + rnd() * 4400, z = -520 - rnd() * 1100, h = 50 + rnd() * rnd() * 330, w = 40 + rnd() * 60; box(w, h, w, [0x8793a3, 0x9aa3ad, 0x7b8796, 0xa9a59c][q % 4], x, F + h / 2, z, false); }
    const col = (x, z, y) => { const n = hash(Math.floor(x / 4), Math.floor(z / 4)); let q = [0.58 + 0.06 * n, 0.52 + 0.05 * n, 0.43 + 0.04 * n];
      if (y > F + 1.6) q = [0.60 + 0.08 * n, 0.59 + 0.08 * n, 0.57 + 0.07 * n]; const tr = Math.abs(((x + z * 0.3) % 46 + 46) % 46 - 23); if (tr < 1.6 && y < F + 1) q = q.map(v => v * 0.86); return q; };
    landT(640, 420, Math.round(320 * N), Math.round(210 * N), 0, -130, col); landT(3600, 2400, 72, 48, 0, -900, col, -2.5);
    const concT = tex(256, 256, (q, w, h) => { q.fillStyle = '#c4c2bb'; q.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { const v = hash(i, 5) > 0.5 ? 255 : 0; q.fillStyle = `rgba(${v},${v},${v},0.06)`; q.fillRect(hash(i, 1) * w, hash(i, 2) * h, 2 + hash(i, 3) * 5, 2 + hash(i, 4) * 5); } q.strokeStyle = 'rgba(60,60,60,0.35)'; q.lineWidth = 2; for (let j = 1; j < 4; j++) { q.beginPath(); q.moveTo(0, j * 64); q.lineTo(w, j * 64); q.stroke(); } q.fillStyle = 'rgba(50,50,50,0.5)'; for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { q.beginPath(); q.arc(64 + i * 128, j * 64 + 32, 5, 0, 7); q.fill(); } });
    const crackT = tex(256, 256, (q, w, h) => { q.fillStyle = '#bdb9af'; q.fillRect(0, 0, w, h); q.strokeStyle = '#2c2a28'; q.lineWidth = 5; for (let i = 0; i < 3; i++) { q.beginPath(); let x = 40 + i * 80, y = 0; q.moveTo(x, y); while (y < h) { x += (hash(i, y) - 0.5) * 60; y += 26; q.lineTo(x, y); } q.stroke(); } q.strokeStyle = '#e0261c'; q.lineWidth = 22; q.beginPath(); q.moveTo(48, 48); q.lineTo(208, 208); q.moveTo(208, 48); q.lineTo(48, 208); q.stroke(); });
    crackT.wrapS = crackT.wrapT = THREE.ClampToEdgeWrapping;
    const hazT = tex(256, 32, (q, w, h) => { q.fillStyle = '#f2c21a'; q.fillRect(0, 0, w, h); q.fillStyle = '#1c1c1c'; for (let i = -1; i < 9; i++) { q.beginPath(); q.moveTo(i * 32, h); q.lineTo(i * 32 + 16, h); q.lineTo(i * 32 + 32, 0); q.lineTo(i * 32 + 16, 0); q.fill(); } });
    const plankT = tex(256, 256, (q, w, h) => { q.fillStyle = '#a8774a'; q.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { q.fillStyle = ['#9c6c40', '#b07f51', '#94663c', '#a97849'][i % 4]; q.fillRect(0, i * 32 + 1, w, 30); q.fillStyle = '#4a2f1a'; q.fillRect(0, i * 32, w, 2); } });
    const YL = L(0xe9b616), RB = L(0x7a3b22);
    // the pads: what is left standing, a slab on its columns with a striped edge and rebar sticking out; a pallet of blocks on the empty ones
    const idle = [];
    for (const p of MD.PADS) {
      const t = rep(concT, 10, 1), sl = new THREE.Mesh(new THREE.BoxGeometry(p.hw * 2, 2, p.hd * 2), [L(0xffffff, { map: t }), L(0xffffff, { map: t }), L(0xd0cec7), L(0x6a6862), L(0xffffff, { map: t }), L(0xffffff, { map: t })]);
      sl.position.set(p.x, p.y - 1.02, -p.d); sl.castShadow = true; sl.receiveShadow = true; S.add(sl);
      box(p.hw * 2, 0.7, 0.12, L(0xffffff, { map: rep(hazT, 12, 1) }), p.x, p.y - 0.4, -(p.d - p.hd - 0.07), false);
      const H = p.y - 2 - F; for (const u of [-30, -10, 10, 30]) for (const w of [-9, 9]) box(3, H, 3, L(0xffffff, { map: rep(concT, 1, H / 4) }), p.x + u, F + H / 2, -(p.d + w));
      for (const sx of [-1, 1]) for (let q = 0; q < 4; q++) { const r = cyl(0.07, 0.07, 2.4 + rnd() * 1.6, RB, p.x + sx * (p.hw + 0.4 + rnd() * 0.8), p.y - 0.6 + rnd() * 0.4, -(p.d - 9 + q * 6), 5, false); r.rotation.z = sx * (1.0 + rnd() * 0.5); }
      const g = new THREE.Group(); g.userData.keep = true; S.add(g); idle.push(g);
      box(5, 0.4, 3.6, 0x8a6a42, p.x - 4, p.y + 0.2, -p.d, true, g); box(4.4, 2, 3, 0xb4b2ab, p.x - 4, p.y + 1.4, -p.d, true, g); box(3, 2.6, 3, 0x4a6f96, p.x + 5, p.y + 1.3, -p.d + 1, true, g);
      cyl(0.12, 0.12, 7, 0x2a2a2e, p.x + 9, p.y + 3.5, -p.d, 6, true, g); add(new THREE.PlaneGeometry(2.6, 1.6), L(0xe9841a, { side: THREE.DoubleSide }), p.x + 10.3, p.y + 6.1, -p.d, false, g);
    }
    // the block coming down behind: a frame of columns and floors with a ragged top
    { const CN = L(0xffffff, { map: concT }), D0 = 228, BAY = 14, FLH = 8; for (let i = -5; i <= 5; i++) { const top = Math.max(1, Math.round(6 - Math.abs(i + 1.5) * 0.7 - rnd() * 2.4)); for (const w of [0, 26]) box(2.4, top * FLH, 2.4, CN, i * BAY, F + top * FLH / 2, -(D0 + w));
        for (let f = 1; f <= top; f++) if (i < 5 && (f < top || rnd() < 0.6)) { const s = box(BAY + 2.4, 0.9, 28.4, 0xb4b2ab, i * BAY + BAY / 2, F + f * FLH, -(D0 + 13)); if (f === top && rnd() < 0.5) { s.rotation.z = (rnd() - 0.5) * 0.5; s.position.y -= 2; } }
        for (let q = 0; q < 3; q++) { const r = cyl(0.1, 0.1, 3 + rnd() * 3, RB, i * BAY + (rnd() - 0.5) * 2, F + top * FLH + 1.5, -(D0 + rnd() * 26), 5, false); r.rotation.z = (rnd() - 0.5) * 1.2; } } }
    // a tower crane with a wrecking ball, an excavator, site cabins, a hoarding along the back, skips
    { const cx = -128, cd = 196, h = 128; box(3.2, h, 3.2, YL, cx, F + h / 2, -cd); for (let y = 6; y < h; y += 8) { const b = box(4.4, 0.4, 0.4, 0x8a6c0c, cx, F + y, -cd + 1.7, false); b.rotation.z = 0.75; }
      box(150, 2.6, 2.6, YL, cx + 48, F + h + 1.3, -cd); box(8, 6, 6, 0x8d8b85, cx - 22, F + h - 1.6, -cd); box(5, 5, 5, 0xd6dde4, cx + 2.6, F + h - 3, -cd + 3, false); box(0.5, 16, 0.5, YL, cx, F + h + 8, -cd);
      const hookX = cx + 92; cyl(0.14, 0.14, 58, 0x2a2a2e, hookX, F + h - 29, -cd, 5, false); sph(6, new THREE.MeshPhongMaterial({ color: 0x2b2d33, shininess: 70 }), hookX, F + h - 63, -cd); }
    { const ex = 104, ed = 78; box(11, 2.2, 7.5, 0x2a2a2e, ex, F + 1.1, -ed); box(8.5, 4.2, 6.5, 0xe9841a, ex, F + 4.4, -ed); box(3, 3.4, 3, 0xd6dde4, ex - 2.4, F + 7.6, -ed - 1.4); const b1 = box(1.3, 13, 1.3, 0xe9841a, ex - 6.5, F + 10, -ed); b1.rotation.z = 0.6; const b2 = box(1, 10, 1, 0xe9841a, ex - 13.4, F + 10.6, -ed); b2.rotation.z = -0.9; box(2.4, 2, 2.4, 0x2a2a2e, ex - 17.2, F + 7.2, -ed); }
    for (const [x, d, cc] of [[-118, 58, 0x3d7d5a], [-104, 58, 0xe6e3da], [-118, 66, 0xe6e3da], [122, 128, 0x3566a8]]) box(12, 5.6, 5.2, cc, x, F + 2.8, -d);
    { box(700, 1, 0.4, L(0xffffff, { map: rep(hazT, 60, 1) }), 0, F + 6.5, -292, false); box(700, 6, 0.3, 0x2f5f8a, 0, F + 3, -292, false); }
    for (const [x, d] of [[-64, 78], [58, 60], [-6, 176], [86, 118], [-96, 118]]) { const s = add(new THREE.CylinderGeometry(4.6, 3.2, 3.4, 4), YL, x, F + 1.7, -d); s.rotation.y = 0.6 + x; s.scale.z = 0.6; }
    // your scaffold tower: a plank deck on steel poles, a ledger overhead, orange mesh at the sides
    { const PL = L(0x9aa2ab); box(13.6, 0.3, 9.4, L(0xffffff, { map: rep(plankT, 2, 6) }), 0, -0.15, 2.2, false); box(1.5, 0.05, 3, 0x3f7d3f, 0, 0.03, 0.4, false);
      for (const sx of [-1, 1]) for (const z of [-2.2, 2.2, 6.6]) cyl(0.09, 0.09, 20.8, PL, sx * 6.6, -3.6, z, 8);
      for (const z of [-2.2, 6.6]) { const b = cyl(0.09, 0.09, 14, PL, 0, 6.6, z, 8); b.rotation.z = Math.PI / 2; }
      for (const sx of [-1, 1]) { for (const y of [1.05, 0.55, 6.6]) { const b = cyl(0.07, 0.07, 9, PL, sx * 6.6, y, 2.2, 8); b.rotation.x = Math.PI / 2; } const br = cyl(0.07, 0.07, 7.6, PL, sx * 6.6, 3.4, 0, 8); br.rotation.x = 0.72;
        add(new THREE.PlaneGeometry(8.8, 5.4).rotateY(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xe9841a, transparent: true, opacity: 0.55, side: THREE.DoubleSide }), sx * 6.7, 3.8, 2.2, false);
        for (let y = -12; y < 0; y += 4) { const b = cyl(0.07, 0.07, 9, PL, sx * 6.6, y, 2.2, 8, false); b.rotation.x = Math.PI / 2; } }
      box(13.2, 0.18, 0.05, YL, 0, 0.09, -2.4, false); }

    // the pieces: concrete (a red X when cracked, banded when it takes three hits), steel, glazing, gas bottles, skips
    const mats = {};
    const matFor = p => {
      if (p.m === 'timber') { if (p.str === 'rotten') return (mats.cr = mats.cr || L(0xffffff, { map: crackT })); const flat = p.size[1] < p.size[0] * 0.45; return L(p.str === 'tough' ? 0x8d8b84 : 0xffffff, { map: rep(concT, p.size[0] / 5, (flat ? p.size[2] : p.size[1]) / 5) }); }
      if (p.m === 'stone') return (mats.st = mats.st || L(0x4a6f96));
      if (p.m === 'crate') return (mats.gl = mats.gl || new THREE.MeshPhongMaterial({ color: 0x9fd8e6, transparent: true, opacity: 0.5, shininess: 140, specular: 0xffffff }));
      return null;
    };
    const pieceMesh = (p, k) => {
      const [sx, sy] = p.size; let o = null; const A2 = (g, m, x, y, z) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = true; o.add(q); return q; };
      if (p.m === 'keg') { o = new THREE.Group(); for (const [x, z] of [[-0.24, -0.12], [0.24, -0.12], [0, 0.22]]) { A2(new THREE.CylinderGeometry(sx * 0.22, sx * 0.22, sy * 0.8, 10), L(0xd9482b), x * sx, -sy * 0.1, z * sx); A2(SG, L(0xd9482b), x * sx, sy * 0.3, z * sx).scale.setScalar(sx * 0.22); A2(new THREE.CylinderGeometry(sx * 0.07, sx * 0.07, sy * 0.2, 6), L(0x26262a), x * sx, sy * 0.5, z * sx); }
        A2(new THREE.CylinderGeometry(sx * 0.52, sx * 0.52, sy * 0.14, 12), B(0xffd23c), 0, 0, 0); return o; }
      if (p.m === 'load') { o = new THREE.Group(); const b = A2(new THREE.CylinderGeometry(sx * 0.74, sx * 0.5, sy * 0.85, 4), L(0xe0b020), 0, 0, 0); b.rotation.y = Math.PI / 4; A2(new THREE.DodecahedronGeometry(sx * 0.4, 0), L(0x8d8b85), 0, sy * 0.42, 0).scale.y = 0.5;
        const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * k, 0.16 * k, p.rope, 6), L(0x2a2a2e)); rp.position.y = sy / 2 + p.rope / 2; o.add(rp); o.userData.rope = rp; return o; }
      if (p.ball) { o = new THREE.Mesh(new THREE.SphereGeometry(sx / 2, 20, 14), new THREE.MeshPhongMaterial({ color: 0x2b2d33, shininess: 60 })); o.castShadow = true; return o; }
      return null;
    };
    return { idle, matFor, pieceMesh, creature: gremlin, chip: m => (m === 'stone' ? 0x4a6f96 : m === 'crate' ? 0xcfeef4 : m === 'keg' ? 0xd9482b : 0xb4b2ab), flash: [0xff6a10, 0xffc928, 0xffffff],
      hemi: [0xe4e8ee, 0x7a7466, 0.8], sun: 0xfff1d6, groundCol: 0xa5a39b, puff: 0xd8d2c6 };
  }

  function iceM(col, op = 0.88) { return new THREE.MeshPhongMaterial({ color: col, transparent: op < 1, opacity: op, shininess: 90, specular: 0xffffff }); }

  /* ==================== the creatures (each about a goblin's size, facing the tee: -z) ==================== */
  function parts() { const g = new THREE.Group(); const A = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, typeof m === 'number' ? L(m) : m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; g.add(o); return o; }; return { g, A }; }
  // a little yeti: a round shaggy white body, a pale blue face with a big grin, little horns, long arms and big feet
  function yeti() {
    const { g, A } = parts(), CN = new THREE.ConeGeometry(1, 1, 8), IC = new THREE.IcosahedronGeometry(1, 1), FUR = 0xe2eaf2, SHADE = 0xb8c8d8, FACE = 0x6fa8d8;
    A(IC, FUR, 0, -0.35, 0, 0.78, 0.92, 0.7);                                   // body
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; A(CN, i % 2 ? FUR : SHADE, Math.cos(a) * 0.62, -1.05, Math.sin(a) * 0.56, 0.16, 0.34, 0.16).rotation.x = Math.PI; }   // shaggy hem
    A(IC, FUR, 0, 0.55, 0, 0.62, 0.56, 0.58);                                   // head
    A(SG, FACE, 0, 0.5, -0.42, 0.42, 0.36, 0.2);                                // face
    A(SG, 0xffffff, -0.15, 0.6, -0.58, 0.11, 0.12, 0.06); A(SG, 0xffffff, 0.15, 0.6, -0.58, 0.11, 0.12, 0.06);
    A(SG, 0x10202e, -0.15, 0.6, -0.63, 0.05, 0.06, 0.03); A(SG, 0x10202e, 0.15, 0.6, -0.63, 0.05, 0.06, 0.03);
    A(SG, 0x2a4a6a, 0, 0.38, -0.6, 0.2, 0.07, 0.04);                            // grin
    A(BOX, 0xffffff, -0.07, 0.4, -0.63, 0.06, 0.06, 0.02); A(BOX, 0xffffff, 0.07, 0.4, -0.63, 0.06, 0.06, 0.02);   // two teeth
    for (const s of [-1, 1]) { const h = A(CN, 0xe8dcc0, s * 0.36, 1.05, 0, 0.09, 0.32, 0.09); h.rotation.z = -s * 0.45; }   // little horns
    for (const s of [-1, 1]) { const ar = A(new THREE.CylinderGeometry(1, 0.8, 1, 8), FUR, s * 0.9, -0.25, -0.05, 0.2, 1.05, 0.2); ar.rotation.z = s * 0.35; A(SG, FACE, s * 1.08, -0.78, -0.08, 0.17, 0.14, 0.17); }   // arms and paws
    A(SG, FACE, -0.3, -1.2, -0.18, 0.26, 0.13, 0.38); A(SG, FACE, 0.3, -1.2, -0.18, 0.26, 0.13, 0.38);       // big feet
    return g;
  }
  // a gremlin: grey-green skin, huge bat ears, big yellow eyes, a wide toothy grin, a yellow hard hat, a hi-vis vest, a wrench
  function gremlin() {
    const { g, A } = parts(), CN = new THREE.ConeGeometry(1, 1, 10), SKIN = 0x6a8a50, DARK = 0x4a6036, VEST = 0xff8a1e;
    A(new THREE.CylinderGeometry(1, 0.85, 1, 12), VEST, 0, -0.55, 0, 0.52, 0.95, 0.46);        // vest
    A(BOX, 0xdfe6e8, 0, -0.38, -0.47, 0.9, 0.1, 0.04); A(BOX, 0xdfe6e8, 0, -0.72, -0.47, 0.9, 0.1, 0.04);   // reflective stripes
    A(SG, SKIN, 0, 0.32, 0, 0.6, 0.52, 0.54);                                                   // head
    for (const s of [-1, 1]) { const e = A(CN, SKIN, s * 0.98, 0.5, 0.05, 0.34, 0.95, 0.1); e.rotation.z = -s * 1.35; const ie = A(CN, 0xd48a8a, s * 0.95, 0.5, -0.02, 0.2, 0.7, 0.04); ie.rotation.z = -s * 1.35; }   // bat ears
    A(SG, 0xffe14a, -0.22, 0.42, -0.42, 0.18, 0.2, 0.1); A(SG, 0xffe14a, 0.22, 0.42, -0.42, 0.18, 0.2, 0.1);   // big eyes
    A(SG, 0x111111, -0.22, 0.42, -0.52, 0.06, 0.12, 0.04); A(SG, 0x111111, 0.22, 0.42, -0.52, 0.06, 0.12, 0.04);   // slit pupils
    A(SG, DARK, 0, 0.3, -0.52, 0.09, 0.07, 0.07);                                               // nose
    A(SG, 0x2a1414, 0, 0.12, -0.46, 0.34, 0.08, 0.06);                                          // wide grin
    for (const x of [-0.2, -0.07, 0.07, 0.2]) A(CN, 0xffffff, x, 0.15, -0.51, 0.035, 0.08, 0.03).rotation.x = Math.PI;   // pointed teeth
    A(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xf5c518, 0, 0.6, 0, 0.56, 0.4, 0.56);   // hard hat
    A(new THREE.CylinderGeometry(1, 1, 1, 16), 0xf5c518, 0, 0.6, -0.1, 0.66, 0.05, 0.7);       // its brim
    for (const s of [-1, 1]) { const ar = A(new THREE.CylinderGeometry(1, 0.8, 1, 8), SKIN, s * 0.62, -0.5, -0.05, 0.12, 0.8, 0.12); ar.rotation.z = s * 0.4; A(SG, SKIN, s * 0.8, -0.9, -0.08, 0.14, 0.12, 0.14); }
    A(BOX, 0x3a3a40, -0.32, -1.15, -0.1, 0.3, 0.2, 0.5); A(BOX, 0x3a3a40, 0.32, -1.15, -0.1, 0.3, 0.2, 0.5);   // boots
    const wr = A(BOX, 0x9aa2ab, 0.95, -0.3, -0.1, 0.12, 1.3, 0.1); wr.rotation.z = -0.25; const hd = A(new THREE.TorusGeometry(1, 0.35, 6, 10, Math.PI * 1.4), 0x9aa2ab, 1.12, 0.38, -0.1, 0.2, 0.2, 0.2); hd.rotation.z = 1.2;   // a wrench
    return g;
  }
}
