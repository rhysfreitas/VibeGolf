// Cannon Duel, the hill forts: art pass 1 (16 December 2026; tools/minigames/cannon-duel/art-brief.md, Rhys's picks:
// warm storybook limestone, tended countryside, a fine afternoon with cumulus, and all four kinds of detail).
// What the scene (duel-forts.js) draws with: the stone, roofs, timber and ivy, the sky's clouds and their shadows,
// the valley's life, cloth that stirs, and the lookouts. Global THREE. Nothing here plays: the ball only meets the
// seven boxes in ../duel/scenes.js.
//
// Stone is one material for every wall: a coursed ashlar texture laid in metres (TS a repeat), with each mesh's
// weathering in its vertex colours (a darker, mossier foot, rain streaks down the face, a paler top), so the stage
// merges all of a piece's stone into one mesh.

import { tex, hash } from './duel-stage.js';

const TS = 3.6;                                   // metres a repeat of the ashlar: six 0.6 m courses
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export function createFortsArt({ st, add, F, rnd }) {
  const time = { value: 0 }, C = new THREE.Color(), C2 = new THREE.Color();

  /* ---- cloud shadows drifting over everything lit, and cloth that stirs ---- */
  const cloudT = tex(256, 256, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { const x = hash(i, 31) * w, y = hash(i, 32) * h, r = 34 + hash(i, 33) * 46;
      for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h], [w, h], [-w, -h], [w, -h], [-w, h]]) { const g = c.createRadialGradient(x + ox, y + oy, r * 0.2, x + ox, y + oy, r); g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); } } });
  cloudT.anisotropy = 1; cloudT.generateMipmaps = false; cloudT.minFilter = THREE.LinearFilter;      // sampled at 1.3 km a repeat: no mips, no anisotropy (both cost a phone)
  const WAVE = {
    flag: 'transformed += normal * sin(position.x * 1.7 + position.y * 0.6 - uT * 3.2) * 0.22 * uv.x;',       // held at the pole
    hang: 'transformed += normal * sin(position.y * 1.3 + position.x * 0.5 - uT * 2.1) * 0.16 * (1.0 - uv.y);', // held along the top
  };
  function shade(mat, wave = null) {
    mat.onBeforeCompile = sh => { sh.uniforms.uCloud = { value: cloudT }; sh.uniforms.uT = time;
      sh.vertexShader = 'varying vec2 vWxz;\nuniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (wave ? WAVE[wave] : '') + '\nvWxz = (modelMatrix * vec4(transformed, 1.0)).xz;');
      sh.fragmentShader = 'varying vec2 vWxz;\nuniform sampler2D uCloud;\nuniform float uT;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(0.68, 1.0, texture2D(uCloud, vWxz / 1300.0 + vec2(uT * 0.0045, uT * 0.0016)).r);'); };
    mat.customProgramCacheKey = () => 'forts-' + (wave || 'shade'); mat.userData.hooked = true; return mat;
  }
  // banners, flags and bunting are made by the stage's helpers: find their materials and let them stir
  function cloth(root) { root.traverse(m => { const mt = m.isMesh && m.material; if (!mt || mt.userData.hooked || mt.side !== THREE.DoubleSide || mt.alphaTest) return;
    if (mt.isMeshBasicMaterial && (mt.map || mt.userData.bunting)) { shade(mt, 'hang'); mt.needsUpdate = true; } else if (mt.isMeshLambertMaterial && !mt.map && !mt.vertexColors) { shade(mt, 'flag'); mt.needsUpdate = true; } }); }

  /* ---- stone ---- */
  const ashlar = tex(512, 512, (c, w, h) => { c.fillStyle = '#9a917c'; c.fillRect(0, 0, w, h); const rows = 6, rh = h / rows;
    for (let r = 0; r < rows; r++) { const ws = []; let sum = 0; for (let k = 0; sum < w; k++) { const bw = 82 + hash(r * 13 + k, 5) * 76; ws.push(bw); sum += bw; } const f = w / sum; let x = (r % 2) * -38 * f;
      ws.forEach((bw0, k) => { const bw = bw0 * f, v = hash(k * 7 + r, 9), l = 186 + Math.round(v * 32), warm = hash(k, r * 3 + 1) * 14;
        for (const ox of [0, w]) { c.fillStyle = `rgb(${l + 6 + warm * 0.6 | 0},${l | 0},${l - 20 - warm | 0})`; c.fillRect(x + ox + 2.5, r * rh + 2.5, bw - 5, rh - 5);
          c.fillStyle = 'rgba(255,255,255,0.16)'; c.fillRect(x + ox + 2.5, r * rh + 2.5, bw - 5, 3); c.fillStyle = 'rgba(0,0,0,0.13)'; c.fillRect(x + ox + 2.5, r * rh + rh - 6, bw - 5, 3.5);
          if (v > 0.82) { c.fillStyle = 'rgba(90,80,60,0.10)'; c.fillRect(x + ox + 2.5, r * rh + 2.5, bw - 5, rh - 5); } }
        x += bw; }); }
    c.globalAlpha = 0.10; for (let i = 0; i < 1400; i++) { c.fillStyle = i % 2 ? '#000' : '#fff'; c.fillRect(hash(i, 1) * w, hash(i, 2) * h, 2 + hash(i, 3) * 3, 1.5); } c.globalAlpha = 1; });
  const STONE = shade(new THREE.MeshLambertMaterial({ map: ashlar, vertexColors: true })); STONE.userData.mergeColors = true;
  // weathering into the vertex colours; `key(x, z)` 0..1 says which streak a vertex stands in
  function paint(g, tint, y0, h, key, weather = true) { const p = g.attributes.position, col = new Float32Array(p.count * 3); C.set(tint);
    for (let i = 0; i < p.count; i++) { const t = p.getY(i) - y0, k = key(p.getX(i), p.getZ(i)); let f = 0.96 + 0.08 * k, moss = 0;
      if (weather) { const foot = smooth(0, Math.min(4.5, h * 0.4), t); f = (0.62 + 0.38 * foot) * (0.84 + 0.2 * k) * (t > h - 1.4 ? 1.05 : 1); moss = (1 - foot) * 0.8 + (k < 0.18 ? (0.18 - k) * 2.5 * (1 - t / h) : 0); }
      col[i * 3] = C.r * f * (1 - 0.13 * moss); col[i * 3 + 1] = C.g * f * (1 - 0.03 * moss); col[i * 3 + 2] = C.b * f * (1 - 0.20 * moss); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; }
  function metreUV(g, off = 0) { const p = g.attributes.position, nm = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const ax = Math.abs(nm.getX(i)), ay = Math.abs(nm.getY(i)), az = Math.abs(nm.getZ(i)); let u, v;
      if (ax > ay && ax > az) { u = p.getZ(i); v = p.getY(i); } else if (ay > az) { u = p.getX(i); v = p.getZ(i); } else { u = p.getX(i); v = p.getY(i); } uv.setXY(i, u / TS + off, v / TS + off * 0.37); } return g; }
  let seed = 1;
  function boxGeo(w, h, d, tint, weather, k = 1) { const s = seed++, g = new THREE.BoxGeometry(w, h, d, weather ? Math.max(1, Math.round(w / 2.4 / k)) : 1, weather ? Math.max(1, Math.round(h / 2.2 / k)) : 1, weather ? Math.max(1, Math.round(d / 2.4 / k)) : 1);   // k: a coarser grid for a much bigger wall (another scene's castle)
    metreUV(g, hash(s, 3)); return paint(g, tint, -h / 2, h, (x, z) => hash(Math.round(x * 0.9) + s * 7, Math.round(z * 0.9)), weather); }
  function cylGeo(rt, rb, h, tint, k = 1) { const s = seed++, g = new THREE.CylinderGeometry(rt, rb, h, 24, Math.max(1, Math.round(h / 2.2 / k))), uv = g.attributes.uv, p = g.attributes.position, n = Math.max(1, Math.round(6.283 * Math.max(rt, rb) / TS));
    for (let i = 0; i < p.count; i++) uv.setXY(i, uv.getX(i) * n, (p.getY(i) + h / 2) / TS);
    return paint(g, tint, -h / 2, h, (x, z) => hash(Math.round(Math.atan2(x, z) * 3.82) + s * 5, 7)); }
  const sbox = (w, h, d, x, y, z, tint, par, k = 1) => add(boxGeo(w, h, d, tint, h > 2.5, k), STONE, x, y, z, true, par);
  const sblock = (w, h, d, tint, x, y, z, cast = true, par) => add(boxGeo(w, h, d, tint, false), STONE, x, y, z, cast, par);
  const scyl = (r, h, x, y, z, tint, par, r1 = r, k = 1) => add(cylGeo(r, r1, h, tint, k), STONE, x, y, z, true, par);
  // a ring of corbels under a parapet
  function corbels(r, x, y, z, tint, par, n = Math.max(10, Math.round(r * 6.283 / 1.9))) { for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2, o = sblock(0.7, 0.95, 1.0, tint, x + Math.sin(a) * r, y - 0.48, z + Math.cos(a) * r, false, par); o.rotation.y = a; } }

  /* ---- roofs: scales, the fort's colour fading to slate at the eaves, a flared skirt and a finial ---- */
  const scalesT = tex(256, 256, (c, w, h) => { c.fillStyle = '#8f8f8f'; c.fillRect(0, 0, w, h); const rows = 8, rh = h / rows, n = 8, sw = w / n;
    for (let r = rows; r >= -1; r--) for (let k = -1; k <= n; k++) { const x = k * sw + (r % 2) * sw / 2, y = r * rh, l = 205 + Math.round(hash(k + 20, r + 20) * 40);
      c.fillStyle = `rgb(${l},${l},${l})`; c.beginPath(); c.moveTo(x, y); c.lineTo(x + sw, y); c.lineTo(x + sw, y + rh * 0.8); c.quadraticCurveTo(x + sw / 2, y + rh * 1.55, x, y + rh * 0.8); c.closePath(); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.38)'; c.lineWidth = 2.2; c.stroke(); } });
  const ROOF = shade(new THREE.MeshLambertMaterial({ map: scalesT, vertexColors: true, side: THREE.DoubleSide })); ROOF.userData.mergeColors = true;
  const GOLDM = new THREE.MeshPhongMaterial({ color: 0xe2b545, shininess: 90, specular: 0x666666 });
  function roof(r, h, c, x, y, z, par) { const g = new THREE.ConeGeometry(r, h, 24, 4), p = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(p.count * 3), n = Math.max(2, Math.round(6.283 * r / 2.2)), m = Math.max(1, Math.round(Math.hypot(r, h) / 2.2));
    for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + h / 2) / h; C.set(0x58626f).lerp(C2.set(c), smooth(0.02, 0.4, t)).multiplyScalar(0.86 + 0.3 * t); col.set([C.r, C.g, C.b], i * 3); uv.setXY(i, uv.getX(i) * n, uv.getY(i) * m); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const mesh = add(g, ROOF, x, y + h / 2, z, true, par);
    const sk = new THREE.CylinderGeometry(r * 0.97, r * 1.17, h * 0.1, 24, 1, true), sc = new Float32Array(sk.attributes.position.count * 3), su = sk.attributes.uv; C.set(0x58626f).lerp(C2.set(c), 0.25);
    for (let i = 0; i < sc.length / 3; i++) { sc.set([C.r, C.g, C.b], i * 3); su.setXY(i, su.getX(i) * n, su.getY(i) * 0.5); } sk.setAttribute('color', new THREE.BufferAttribute(sc, 3)); add(sk, ROOF, x, y + h * 0.035, z, true, par);
    const fin = add(new THREE.SphereGeometry(Math.max(0.22, r * 0.07), 10, 8), GOLDM, x, y + h + r * 0.04, z, false, par); fin.userData.finial = true; return mesh; }

  /* ---- timber: a hoarding (the wooden gallery under a tower's top), plank doors, a drawbridge ---- */
  const plankT = tex(128, 128, (c, w, h) => { for (let k = 0; k < 8; k++) { const l = 96 + hash(k, 41) * 40; c.fillStyle = `rgb(${l + 22 | 0},${l - 4 | 0},${l - 34 | 0})`; c.fillRect(k * 16, 0, 16, h); c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(k * 16, 0, 1.5, h); for (let j = 0; j < 5; j++) { c.fillStyle = 'rgba(0,0,0,0.10)'; c.fillRect(k * 16 + 3 + hash(k, j) * 9, hash(j, k) * h, 1, 18); } } });
  const WOODM = shade(new THREE.MeshLambertMaterial({ map: plankT, color: 0xc9b9a6 })), DARKM = shade(new THREE.MeshLambertMaterial({ color: 0x4a3422 }));
  function hoarding(r, x, y, z, hh, par) { const g = new THREE.CylinderGeometry(r, r, hh, 24, 1, true), uv = g.attributes.uv, n = Math.round(6.283 * r / 2.6); for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * n);
    const m = add(g, WOODM, x, y + hh / 2, z, true, par); m.material.side = THREE.DoubleSide;
    add(new THREE.CylinderGeometry(r + 0.05, r + 0.35, 0.3, 24), DARKM, x, y - 0.05, z, true, par); add(new THREE.CylinderGeometry(r - 0.2, r + 0.4, 0.55, 24), DARKM, x, y + hh + 0.2, z, true, par);
    const nb = Math.max(8, Math.round(r * 6.283 / 2.4)); for (let i = 0; i < nb; i++) { const a = (i + 0.5) / nb * Math.PI * 2, o = add(new THREE.BoxGeometry(0.3, 1.5, 0.3), DARKM, x + Math.sin(a) * (r - 0.45), y - 0.7, z + Math.cos(a) * (r - 0.45), false, par); o.rotation.set(0.5, a, 0, 'YXZ'); }
    const ng = Math.max(4, Math.round(nb / 2)); for (let i = 0; i < ng; i++) { const a = i / ng * Math.PI * 2, o = add(new THREE.PlaneGeometry(0.55, hh * 0.38), SLIT, x + Math.sin(a) * (r + 0.03), y + hh * 0.56, z + Math.cos(a) * (r + 0.03), false, par); o.rotation.y = a; } }
  function planks(w, h, x, y, z, par, ry = 0) { const g = new THREE.BoxGeometry(w, h, 0.25), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(w / 1.6)), uv.getY(i)); const m = add(g, WOODM, x, y, z, true, par); m.rotation.y = ry; return m; }

  /* ---- arrow loops: a dark slit with a cross arm in a pale dressed surround ---- */
  const SLIT = new THREE.MeshBasicMaterial({ color: 0x17110d, toneMapped: false }), DRESS = shade(new THREE.MeshLambertMaterial({ color: 0xe9e1cf }));
  function loop(x, y, z, a, s = 1, par) { const dx = Math.sin(a), dz = Math.cos(a);
    for (const [w, h, m, o] of [[0.9 * s, 3.1 * s, DRESS, 0.03], [1.8 * s, 0.8 * s, DRESS, 0.03], [0.42 * s, 2.7 * s, SLIT, 0.07], [1.35 * s, 0.38 * s, SLIT, 0.07]]) { const q = add(new THREE.PlaneGeometry(w, h), m, x + dx * o, y, z + dz * o, false, par); q.rotation.y = a; } }

  /* ---- ivy: alpha-cut leaves on a ragged sheet that hugs a round wall or a flat one ---- */
  const ivyT = tex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h);
    for (let i = 0; i < 330; i++) { const x = hash(i, 51) * w, y = hash(i, 52) * h, r = 7 + hash(i, 53) * 8, g = 60 + hash(i, 54) * 100 | 0;
      for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { c.fillStyle = `rgb(${g * 0.62 | 0},${g + 34},${g * 0.5 | 0})`; c.beginPath(); c.ellipse(x + ox, y + oy, r, r * 0.72, hash(i, 55) * 6.28, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(20,45,18,0.5)'; c.lineWidth = 1; c.stroke(); } } });
  const IVY = shade(new THREE.MeshLambertMaterial({ map: ivyT, alphaTest: 0.5, side: THREE.DoubleSide }));
  function sheet(cols, rows, at, top, par, x, y, z) { const v = [], uv = [], idx = [];
    for (let i = 0; i <= cols; i++) { const tp = top(i) * (i === 0 || i === cols ? 0.55 : 1); for (let j = 0; j <= rows; j++) { const yy = tp * j / rows, q = at(i / cols, yy, j); v.push(q[0], yy, q[1]); uv.push(q[2] / 2.6, yy / 2.6); } }
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const a = i * (rows + 1) + j, b = a + rows + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return add(g, IVY, x, y, z, false, par); }
  // up a round wall of radius rb at its foot and rt at height h, between angles a0 and a1 (0 = facing you, + = your right)
  function ivyRound(rb, rt, h, x, y, z, a0, a1, reach, par, sd = 1) { const cols = Math.max(4, Math.ceil((a1 - a0) * rb / 1.3));
    return sheet(cols, 6, (u, yy, j) => { const a = a0 + (a1 - a0) * u, r = rb + (rt - rb) * (yy / h) + 0.16 + (j % 2) * 0.08; return [Math.sin(a) * r, Math.cos(a) * r, a * rb]; }, i => h * reach * (0.72 + 0.28 * hash(i, sd * 17)), par, x, y, z); }
  function ivyFlat(w, h, x, y, z, ry, reach, par, sd = 1) { const cols = Math.max(4, Math.ceil(w / 1.3)), m = sheet(cols, 6, (u, yy, j) => [(u - 0.5) * w, 0.14 + (j % 2) * 0.08, u * w], i => h * reach * (0.72 + 0.28 * hash(i, sd * 23)), par, x, y, z); m.rotation.y = ry; return m; }

  /* ---- the sky's cumulus: flat grey bases, lit tops ---- */
  const puffGeo = (() => { const g = new THREE.SphereGeometry(1, 14, 10), p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { let y = p.getY(i); if (y < -0.3) { y = -0.3; p.setY(i, y); } const t = smooth(-0.3, 0.75, y); C.set(0x9fb0c4).lerp(C2.set(0xffffff), t); col.set([C.r, C.g, C.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; })();
  const CLOUD = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false }); CLOUD.userData.mergeColors = true;
  function clouds(par) { for (let k = 0; k < 15; k++) { const a = -2.3 + k * 0.33 + rnd() * 0.2, r = 1500 + rnd() * 1100, cx = Math.sin(a) * r, cz = -300 - Math.cos(a) * r, cy = 300 + rnd() * 300, s = 80 + rnd() * 90, n = 5 + Math.floor(rnd() * 4);
      for (let j = 0; j < n; j++) { const q = s * (0.55 + rnd() * 0.6) * (1 - Math.abs(j - (n - 1) / 2) / n * 0.9), o = add(puffGeo, CLOUD, cx + (j - (n - 1) / 2) * s * 0.75 + rnd() * 20, cy + q * 0.3 * 0.62, cz + rnd() * 70, false, par); o.scale.set(q * 1.35, q * 0.62 * (0.8 + rnd() * 0.5), q); o.receiveShadow = false; } } }

  /* ---- the ground's close texture (grass with a few flowers), under the land's vertex colours ---- */
  const grassT = tex(256, 256, (c, w, h) => { c.fillStyle = '#e4e4e4'; c.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const l = 190 + hash(i, 61) * 65 | 0; c.fillStyle = `rgb(${l - 8},${l},${l - 16})`; c.fillRect(hash(i, 62) * w, hash(i, 63) * h, 1.5, 3 + hash(i, 64) * 4); }
    for (let i = 0; i < 46; i++) { c.fillStyle = ['#ffffff', '#fff6a8', '#ffd9e6'][i % 3]; c.fillRect(hash(i, 65) * w, hash(i, 66) * h, 2.4, 2.4); } });
  grassT.anisotropy = 1;
  const landMat = () => shade(new THREE.MeshLambertMaterial({ vertexColors: true, map: grassT }));
  const flagsT = tex(512, 512, (c, w, h) => { c.fillStyle = '#7f8068'; c.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) for (let k = -1; k < 8; k++) { const l = 168 + hash(r, k + 3) * 44 | 0, x = k * 64 + (r % 2) * 32, wm = hash(k, r) * 8; c.fillStyle = `rgb(${l + wm | 0},${l},${l - 10 | 0})`; for (const ox of [0, 512]) { c.fillRect(x + ox + 1.5, r * 64 + 1.5, 61, 61); c.fillStyle = 'rgba(255,255,255,0.10)'; c.fillRect(x + ox + 1.5, r * 64 + 1.5, 61, 3); c.fillStyle = `rgb(${l + wm | 0},${l},${l - 10 | 0})`; } }
    c.globalAlpha = 0.12; for (let i = 0; i < 900; i++) { c.fillStyle = i % 2 ? '#000' : '#fff'; c.fillRect(hash(i, 71) * w, hash(i, 72) * h, 3, 2); } c.globalAlpha = 1; });

  /* ---- the valley's life: chimney smoke, sheep, a boat, a cart, a flock, hedges, poplars and reeds ---- */
  const soft = tex(64, 64, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 2, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.clearRect(0, 0, w, w); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  const ticks = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), E = new THREE.Euler();
  function smoke(chimneys, par) { const n = 9, N = chimneys.length * n, pos = new Float32Array(N * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: soft, color: 0xeeeae2, size: 16, transparent: true, opacity: 0.42, depthWrite: false, sizeAttenuation: true })); pts.frustumCulled = false; par.add(pts);
    ticks.push(t => { chimneys.forEach((c, ci) => { for (let j = 0; j < n; j++) { const u = (t * 0.06 + j / n + ci * 0.37) % 1, k = (ci * n + j) * 3; pos[k] = c[0] + u * u * 26 + Math.sin(u * 9 + ci) * 1.5; pos[k + 1] = c[1] + u * 34; pos[k + 2] = c[2] + u * 6; } }); g.attributes.position.needsUpdate = true; }); }
  function tint(mesh, i, hex, v) { C.set(hex).multiplyScalar(v); mesh.setColorAt(i, C); }
  function sheep(cx, cz, n, par) { const body = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshLambertMaterial({ color: 0xf1ede2 }), n), head = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshLambertMaterial({ color: 0x2c2622 }), n); let k = 0;
    for (let i = 0; i < n * 4 && k < n; i++) { const x = cx + (hash(i, 81) - 0.5) * 120, z = cz + (hash(i, 82) - 0.5) * 60, y = F.ground(x, z); if (y < F.VALLEY + 0.2 || Math.abs(z - F.riverZ(x)) < 14) continue; const a = hash(i, 83) * 6.28;
      M.compose(V.set(x, y + 1.0, z), Q.setFromEuler(E.set(0, a, 0)), Sc.set(1.5, 1.0, 1.0)); body.setMatrixAt(k, M); M.compose(V.set(x + Math.cos(a) * 1.5, y + 1.2, z - Math.sin(a) * 1.5), Q, Sc.set(0.5, 0.5, 0.5)); head.setMatrixAt(k++, M); }
    body.count = head.count = k; body.castShadow = true; par.add(body, head); }
  function greens(par, plant) {             // hedges along some field edges, an orchard by the village, poplars and reeds by the river
    const N = 900, blob = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), shade(new THREE.MeshLambertMaterial({ color: 0xffffff })), N), tall = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 6), shade(new THREE.MeshLambertMaterial({ color: 0xffffff })), 260); let n = 0, m = 0;
    const a = 0.5, ca = Math.cos(a), sa = Math.sin(a);
    for (let i = 0; i < 26000 && n < N - 60; i++) { const x = (hash(i, 91) - 0.5) * 900, z = 60 - hash(i, 92) * 420, y = F.ground(x, z); if (y > F.VALLEY + 3.2 || y < F.VALLEY - 0.2 || Math.abs(z - F.riverZ(x)) < 12) continue;
      const rT = Math.hypot((x - F.HC.x) / F.HC.sx, z - F.HC.z), rO = Math.hypot(x / 2.2, z - 6); if (rT < 97 || rO < 90) continue;
      const u = x * ca + z * sa, v = -x * sa + z * ca, fu = u / 38, fv = v / 28, eu = Math.abs(fu - Math.round(fu)) * 38, ev = Math.abs(fv - Math.round(fv)) * 28, onU = eu < 1.3, onV = ev < 1.3; if (!onU && !onV) continue;
      if (hash(onU ? Math.round(fu) : Math.floor(fu) + 500, onU ? Math.floor(fv) + 900 : Math.round(fv)) < 0.5) continue;
      const s = 1.5 + hash(i, 93) * 1.0; M.compose(V.set(x, y + s * 0.55, z), Q.identity(), Sc.set(s * 1.25, s * 0.95, s * 1.25)); blob.setMatrixAt(n, M); tint(blob, n++, 0x44703c, 0.8 + hash(i, 94) * 0.4); }
    for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) { const x = -262 + j * 9 + (i % 2) * 3, z = -236 + i * 9, y = F.ground(x, z); if (y < F.VALLEY) continue; plant('round', x, y, z, 5.2 + hash(i, j) * 1.2, 0.95 + hash(i, j) * 0.2, i % 3 ? 0x5a8a45 : 0x7a9a4a); }
    for (let i = 0; i < 400 && m < 258; i++) { const x = -430 + hash(i, 95) * 860, side = hash(i, 96) < 0.5 ? -1 : 1, pop = hash(i, 97) < 0.16, z = F.riverZ(x) + side * (pop ? 15 + hash(i, 98) * 6 : 9.3 + hash(i, 98) * 1.6), y = F.ground(x, z); if (Math.abs(x + 95) < 9 || (pop && Math.abs(x) < 85)) continue;
      const h = pop ? 15 + hash(i, 99) * 8 : 1.6 + hash(i, 99) * 1.2; if (pop) { plant('poplar', x, y, z, h * 1.15, 0.9 + hash(i, 90) * 0.25, 0x4a7a3c); continue; } M.compose(V.set(x, Math.max(y, F.VALLEY - 0.5) + h / 2, z), Q.identity(), Sc.set(pop ? 2.2 : 0.45, h, pop ? 2.2 : 0.45)); tall.setMatrixAt(m, M); tint(tall, m++, pop ? 0x3f6f3a : 0x8a9a4e, 0.85 + hash(i, 90) * 0.3); }
    blob.count = n; tall.count = m; blob.castShadow = tall.castShadow = true; blob.receiveShadow = true; par.add(blob, tall); }
  function boat(par) { const g = new THREE.Group(); g.userData.keep = true; par.add(g); const hull = new THREE.Mesh(new THREE.BoxGeometry(7, 1.1, 2.4), new THREE.MeshLambertMaterial({ color: 0x6b4a2e })); hull.position.y = 0.4; const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([0.3, 1, 0, 0.3, 8.5, 0, 4.4, 1.4, 0], 3)); tri.computeVertexNormals();
    const sail = new THREE.Mesh(tri, new THREE.MeshBasicMaterial({ color: 0xf6efdc, side: THREE.DoubleSide, toneMapped: false })), mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 8.5, 6), new THREE.MeshLambertMaterial({ color: 0x3f2b1c })); mast.position.set(0.2, 4.6, 0); g.add(hull, sail, mast);
    ticks.push(t => { const x = -330 + (t * 1.4) % 660; g.position.set(x, F.VALLEY - 0.6 + Math.sin(t * 0.9) * 0.08, F.riverZ(x)); g.rotation.y = Math.atan2(F.riverZ(x - 4) - F.riverZ(x + 4), 8); }); }
  function cart(bx, bz, par) { const g = new THREE.Group(); g.userData.keep = true; par.add(g); const wd = new THREE.MeshLambertMaterial({ color: 0x7a5233 }), dk = new THREE.MeshLambertMaterial({ color: 0x3a2a20 });
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 4), wd); bed.position.set(0, 1.5, 0); const hay = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), new THREE.MeshLambertMaterial({ color: 0xd9c27a })); hay.position.set(0, 2.4, 0); hay.scale.set(1, 0.8, 1.4); const horse = new THREE.Mesh(new THREE.BoxGeometry(1, 1.7, 2.6), dk); horse.position.set(0, 1.5, -4.2); const neck = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.4, 0.8), dk); neck.position.set(0, 2.6, -5.4); g.add(bed, hay, horse, neck);
    for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.2, 10), dk); w.rotation.z = Math.PI / 2; w.position.set(sx * 1.35, 0.9, 0.6); g.add(w); }
    ticks.push(t => { const u = (t * 0.022) % 2, k = u < 1 ? u : 2 - u, z = bz + 44 - k * 88; g.position.set(bx, Math.max(F.ground(bx, z), F.VALLEY + 1.7), z); g.rotation.y = u < 1 ? 0 : Math.PI; }); }
  function flock(cx, cy, cz, n, par) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.5, 1.9, 0.5, 0.3, 0, 0, 0.35, 0, 0, -0.5, 0, 0, 0.35, -1.9, 0.5, 0.3], 3)); g.computeVertexNormals();
    const mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0x2a2c33, side: THREE.DoubleSide, toneMapped: false }), n); mesh.frustumCulled = false; par.add(mesh);
    ticks.push(t => { for (let i = 0; i < n; i++) { const a = t * 0.16 + i * 0.21 + Math.sin(i * 3.1) * 0.25, r = 62 + (i % 5) * 7 + Math.sin(t * 0.3 + i) * 6, f = 0.45 + 0.55 * Math.abs(Math.sin(t * 5.5 + i * 1.7));
      M.compose(V.set(cx + Math.cos(a) * r * 1.5, cy + Math.sin(t * 0.4 + i * 0.9) * 7 + (i % 4) * 3, cz + Math.sin(a) * r), Q.setFromEuler(E.set(0, -a, 0.2)), Sc.set(0.6, 0.6 * f + 0.1, 0.6)); mesh.setMatrixAt(i, M); } mesh.instanceMatrix.needsUpdate = true; }); }

  /* ---- the lookouts: small figures on their towers who duck when a piece falls, and jump for it when it is theirs ---- */
  const manGeo = (() => { const parts = [[new THREE.CylinderGeometry(0.42, 0.5, 1.5, 8), 0.75, 0], [new THREE.SphereGeometry(0.36, 8, 6), 1.78, 1], [new THREE.ConeGeometry(0.42, 0.42, 8), 2.2, 2]], pos = [], col = [], cs = [[0.72, 0.2, 0.16], [0.93, 0.76, 0.62], [0.62, 0.64, 0.68]];
    for (const [g0, y, ci] of parts) { const g = g0.toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i) + y, p.getZ(i)); col.push(...cs[ci]); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; })();
  function lookouts(par, max = 24) { const mesh = new THREE.InstancedMesh(manGeo, new THREE.MeshLambertMaterial({ vertexColors: true }), max); mesh.frustumCulled = false; mesh.count = 0; par.add(mesh); let men = [];
    const api = {
      place(list) { men = list.slice(0, max).map((q, i) => ({ ...q, duck: 0, fly: 0, gone: false, ph: i * 1.7 })); mesh.count = men.length; },
      show(isUp) { for (const q of men) if (!isUp(q.piece) && !q.fly) q.gone = true; else if (isUp(q.piece) && q.gone && !q.fly) q.gone = false; },
      knock(piece) { for (const q of men) { if (q.gone) continue; if (q.piece === piece) { q.fly = 0.001; q.vx = (q.x - q.cx) * 1.6 + (Math.random() - 0.5) * 4; q.vz = (q.z - q.cz) * 1.6 + 3; } else q.duck = 2.2 + Math.random() * 0.8; } },
      tick(t, dt) { men.forEach((q, i) => { let x = q.x, y = q.y, z = q.z, sy = 1, s = q.s, rz = 0;
          if (q.fly) { q.fly += dt; const u = q.fly; x += q.vx * u; z += q.vz * u; y += 7 * u - 9 * u * u; rz = u * 5; s *= Math.max(0, 1 - u / 1.3); if (u > 1.3) { q.fly = 0; q.gone = true; } }
          else if (q.gone) s = 0;
          else { if (q.duck > 0) { q.duck -= dt; sy = 0.42; } else { const a = t * 0.25 + q.ph; x += Math.sin(a) * q.walk; sy = 1 + Math.sin(t * 2 + q.ph) * 0.03; } }
          M.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, q.ph, rz)), Sc.set(s, s * sy, s)); mesh.setMatrixAt(i, M); }); mesh.instanceMatrix.needsUpdate = true; },
    }; ticks.push((t, dt) => api.tick(t, dt)); return api; }

  return { STONE, ROOF, WOODM, DARKM, SLIT, IVY, shade, cloth, sbox, sblock, scyl, corbels, roof, hoarding, planks, loop, ivyRound, ivyFlat, clouds, landMat, flagsT, smoke, sheep, greens, boat, cart, flock, lookouts,
    tick(t, dt) { time.value = t; for (const f of ticks) f(t, dt); } };
}
