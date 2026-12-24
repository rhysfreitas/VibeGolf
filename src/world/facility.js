// The Practice Ground's buildings and kit, close up (global THREE; scenery only, nothing here changes play): the Swing
// Lab, golf bags, bay dividers, benches, the hedge, the floodlight heads, the big screen's frame, sign boards and the
// stones along the putting course's burn. Everything static goes through `add` and shared materials so the campus's
// mergeStatic turns it into a few draws. Colours are written as they look (lc turns them into linear light).
import { rng, fbm } from './stage.js';

export const lc = hex => new THREE.Color(hex).convertSRGBToLinear().getHex();   // a number, since M and BASIC key their materials by it
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const BOX = (w, h, d) => new THREE.BoxGeometry(w, h, d), CYL = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
const FONT = '"Saira Semi Condensed", "Arial Narrow", sans-serif';

export function createFacility({ add, M, BASIC, canvasTex, mergeGeos, mat4, glow, root }) {
  const col = new Map(), C = hex => { if (!col.has(hex)) col.set(hex, new THREE.Color(hex).convertSRGBToLinear().multiplyScalar(1.9)); return col.get(hex); };
  // two materials take every small thing, coloured at its corners: one matt, one metal
  const matt = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.68 }), metal = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.42, metalness: 0.3, envMapIntensity: 1.0 });
  const MM = [], TT = [];                                                   // what each gathers, built once by finish()
  const put = (list, geo, m, hex) => list.push({ geo, m, color: C(hex) });
  const at = (P, m) => new THREE.Matrix4().multiplyMatrices(P, m);
  const mesh = (list, mt, parent = root, cast = true, cell = 0) => {            // cell: split by ground square, so what's off screen isn't drawn
    const parts = new Map(); for (const it of list) { const e = it.m.elements, k = cell ? `${Math.floor(e[12] / cell)},${Math.floor(e[14] / cell)}` : ''; if (!parts.has(k)) parts.set(k, []); parts.get(k).push(it); }
    for (const l of parts.values()) { const m = new THREE.Mesh(mergeGeos(l), mt); m.castShadow = cast; m.receiveShadow = true; m.userData.keep = true; parent.add(m); }
  };

  /* textures */
  const wrap = c => { c.t.wrapS = c.t.wrapT = THREE.RepeatWrapping; c.t.anisotropy = 8; return c.t; };
  const boards = (base, n, seed, gap = 2) => wrap(canvasTex(512, 512, g => { const R = rng(seed), w = 512 / n; g.fillStyle = base; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '255,215,160' : '20,8,0'},${0.03 + R() * 0.13})`; g.fillRect(i * w, 0, w, 512); for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(30,14,4,${0.03 + R() * 0.07})`; g.fillRect(i * w + R() * w, 0, 0.6 + R(), 512); } g.fillStyle = 'rgba(12,6,2,0.8)'; g.fillRect(i * w, 0, gap, 512); } }));
  const oak = boards('#9a6b43', 16, 3), slats = boards('#7d5434', 32, 9, 6);
  const stone = wrap(canvasTex(512, 256, g => { const R = rng(8); g.fillStyle = '#4c4943'; g.fillRect(0, 0, 512, 256); for (let y = 0; y < 256; y += 16) for (let x = -(R() * 40); x < 512;) { const w = 24 + R() * 60, v = 104 + R() * 58; g.fillStyle = `rgb(${v + 5},${v},${v - 9})`; g.fillRect(x + 1, y + 1, w - 2, 14); g.fillStyle = 'rgba(255,250,235,0.12)'; g.fillRect(x + 1, y + 1, w - 2, 2); x += w; } }));
  const tile = wrap(canvasTex(512, 512, g => { const R = rng(14); g.fillStyle = '#85827a'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 5000; i++) { g.fillStyle = R() < 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)'; const r = 1 + R() * 9; g.beginPath(); g.ellipse(R() * 512, R() * 512, r, r * 0.6, R() * 3, 0, 7); g.fill(); } for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '0,0,0'},0.05)`; g.fillRect(i * 256, j * 256, 256, 256); } g.fillStyle = 'rgba(12,14,16,0.75)'; for (const k of [0, 256]) { g.fillRect(k, 0, 2, 512); g.fillRect(0, k, 512, 2); } }));
  const turfT = wrap(canvasTex(512, 512, g => { const R = rng(31); g.fillStyle = '#3d7236'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 26000; i++) { g.fillStyle = R() < 0.5 ? 'rgba(12,36,12,0.22)' : 'rgba(140,190,105,0.18)'; g.fillRect(R() * 512, R() * 512, 1.2, 2 + R() * 5); } }));
  const rep = (t, u, v) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(u, v); return c; };

  /* a stand bag: an oval body with pockets, collar, strap and legs, irons and three covered woods */
  function bag(x, y, z, ry, hue = 0x46597a, trim = 0xe9e6dc, T = TT, S = MM) {
    const P = new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(ry)), B = at(P, mat4(0, 0.02, 0.06, -0.3)), b = (g, m, c) => put(T, g, at(B, m), c), s = (g, m, c) => put(S, g, at(B, m), c);
    b(CYL(0.128, 0.115, 0.82, 14), mat4(0, 0.41, 0, 0, 0, 0, 1.08, 1, 0.92), hue); b(CYL(0.137, 0.137, 0.055, 14), mat4(0, 0.83, 0, 0, 0, 0, 1.08, 1, 0.92), 0x15181c); b(CYL(0.122, 0.128, 0.06, 14), mat4(0, 0.03, 0, 0, 0, 0, 1.08, 1, 0.94), 0x15181c);
    b(CYL(0.1, 0.1, 0.001, 16), mat4(0, 0.859, 0), 0x050607);
    b(new THREE.SphereGeometry(0.1, 11, 7), mat4(0, 0.25, -0.115, 0, 0, 0, 1.05, 1.75, 0.55), hue); b(BOX(0.13, 0.012, 0.012), mat4(0, 0.37, -0.163, 0.35), trim);
    b(new THREE.SphereGeometry(0.075, 10, 7), mat4(0, 0.56, -0.115, 0, 0, 0, 1.05, 1.3, 0.5), hue); b(new THREE.SphereGeometry(0.1, 10, 7), mat4(0.12, 0.4, 0.02, 0, 0, 0, 0.5, 2.5, 0.85), hue);
    for (const yy of [0.69, 0.715]) b(CYL(0.1295, 0.1295, 0.014, 14), mat4(0, yy, 0, 0, 0, 0, 1.08, 1, 0.92), yy > 0.7 ? 0xb8443a : trim);
    b(new THREE.TorusGeometry(0.2, 0.017, 6, 20, 2.5), mat4(-0.115, 0.5, 0.02, 0, Math.PI / 2, 0, 1, 1.15, 1).multiply(mat4(0, 0, 0, 0, 0, 0.32)), 0x23272c);
    b(BOX(0.014, 0.3, 0.12), mat4(0.153, 0.64, 0.05, 0, 0.1), 0xc9c6ba); b(BOX(0.015, 0.03, 0.121), mat4(0.153, 0.53, 0.05, 0, 0.1), hue);
    for (const k of [-1, 1]) { const a = V(k * 0.07, 0.82, -0.03), e = V(k * 0.24, 0.02, -0.52), m = a.clone().add(e).multiplyScalar(0.5), d = e.clone().sub(a); put(S, CYL(0.007, 0.007, d.length(), 6), at(P, new THREE.Matrix4().compose(m, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()), V(1, 1, 1))), 0x2a2e33); put(T, new THREE.SphereGeometry(0.016, 6, 5), at(P, mat4(e.x, e.y, e.z)), 0x111315); }
    for (let k = 0; k < 9; k++) { const a = k * 0.72 + 0.2, r = 0.066, ex = Math.cos(a) * r, ez = Math.sin(a) * r * 0.8, up = 0.24 + (k % 4) * 0.035; s(CYL(0.0048, 0.0048, up, 5), mat4(ex, 0.85 + up / 2, ez), 0xc9d0d6); s(BOX(0.026, 0.05, 0.075), mat4(ex, 0.86 + up, ez + 0.024, 0.55, a * 0.7), 0xb8c0c7); s(CYL(0.0075, 0.0065, 0.05, 6), mat4(ex, 0.845 + up, ez), 0x7e868d); }
    [[-0.045, 0.5, 0.05, 1], [0.05, 0.44, 0.055, 0.86], [0, 0.4, -0.01, 0.76]].forEach(([ex, up, ez, k], i) => { b(new THREE.SphereGeometry(0.062, 11, 7), mat4(ex, 0.86 + up, ez + 0.03, 0.4, i, 0, k, 0.95 * k, 1.35 * k), [0x46597a, 0xb8443a, 0xd9d6cb][i]); b(CYL(0.02 * k, 0.026 * k, 0.24, 9), mat4(ex, 0.75 + up, ez + 0.012), [0x46597a, 0xb8443a, 0xd9d6cb][i]); b(CYL(0.0275 * k, 0.0275 * k, 0.03, 9), mat4(ex, 0.7 + up, ez + 0.012), [0xe9e6dc, 0x23272c, 0x46597a][i]); });
  }
  /* a bench facing -z before ry: timber slats on two steel frames */
  function bench(x, y, z, ry, T = TT, S = MM) {
    const P = new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(ry));
    for (let k = 0; k < 5; k++) put(T, BOX(1.9, 0.04, 0.075), at(P, mat4(0, 0.45, -0.17 + k * 0.088)), 0x978363); for (let k = 0; k < 4; k++) put(T, BOX(1.9, 0.07, 0.03), at(P, mat4(0, 0.57 + k * 0.095, 0.245 + k * 0.022, -0.2)), 0x8d7a5b);
    for (const s of [-0.75, 0.75]) { for (const [h, w, yy, zz, r] of [[0.44, 0.05, 0.22, -0.16, 0.08], [0.9, 0.05, 0.45, 0.24, -0.16], [0.04, 0.42, 0.41, 0.03, 0], [0.035, 0.42, 0.64, 0.04, 0]]) put(S, BOX(0.045, h, w), at(P, mat4(s, yy, zz, r)), 0x2b2f33); }
  }

  /* the bays' dividers: a steel frame, timber slats, a lit number on the end facing you */
  const nums = canvasTex(1024, 512, g => { g.fillStyle = '#12171c'; g.fillRect(0, 0, 1024, 512); g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 32; i++) { const x = (i % 8) * 128 + 64, y = (i >> 3) * 128 + 64; g.fillStyle = '#f4dfb4'; g.font = `700 88px ${FONT}`; g.fillText(String(i + 1), x, y + 5); } });
  function divider(x, z, n) {
    for (const dz of [-0.62, 0.62]) put(MM, BOX(0.05, 0.86, 0.05), mat4(x, 0.43, z + dz), 0x30353a);
    put(MM, BOX(0.06, 0.03, 1.32), mat4(x, 0.875, z), 0x30353a); put(MM, BOX(0.16, 0.02, 0.2), mat4(x, 0.01, z - 0.62), 0x30353a); put(MM, BOX(0.16, 0.02, 0.2), mat4(x, 0.01, z + 0.62), 0x30353a);
    for (let k = 0; k < 6; k++) put(TT, BOX(0.032, 0.105, 1.19), mat4(x, 0.17 + k * 0.125, z), k % 2 ? 0x9c8b66 : 0x8f7e5b);
    put(TT, BOX(0.2, 0.2, 0.03), mat4(x, 1.0, z + 0.62), 0x1a1f24);
    const g = new THREE.PlaneGeometry(0.17, 0.17), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, ((n % 8) + u.getX(i)) / 8, 1 - ((n >> 3) + 1 - u.getY(i)) / 4);
    add(g, BASIC(0xffffff, { map: nums.t }), x, 1.0, z + 0.637, { cast: false });
  }

  /* a floodlight's head: two rows of four hooded lamps on a frame; bodies and lenses gathered over every mast */
  const heads = [], lenses = [];
  function floodHead(x, y, z, ry, tilt) {
    const P = mat4(x, y, z, tilt, ry), b = (g, m, c) => put(heads, g, at(P, m), c);
    for (const yy of [-0.62, 0.62]) b(BOX(5.6, 0.12, 0.12), mat4(0, yy, -0.32), 0xa9b1b8); for (const xx of [-1.4, 1.4]) b(BOX(0.12, 1.7, 0.12), mat4(xx, 0, -0.36), 0xa9b1b8);
    for (let i = 0; i < 4; i++) for (const yy of [-0.62, 0.62]) { const xx = (i - 1.5) * 1.36;
      b(BOX(1.14, 0.92, 0.2), mat4(xx, yy, 0), 0x24292e); for (let k = 0; k < 5; k++) b(BOX(0.03, 0.8, 0.14), mat4(xx - 0.4 + k * 0.2, yy, -0.16), 0x343a40); b(BOX(1.2, 0.03, 0.42), mat4(xx, yy + 0.47, 0.18), 0x24292e); for (const s of [-1, 1]) b(BOX(0.03, 0.9, 0.3), mat4(xx + s * 0.58, yy, 0.12), 0x24292e);
      lenses.push({ geo: new THREE.PlaneGeometry(1.06, 0.84), m: at(P, mat4(xx, yy, 0.105)) }); }
  }
  function mast(x, y, z, h) {
    add(CYL(0.62, 0.7, 0.55, 18), M(lc(0xbdb7ab), { roughness: 0.95 }), x, y + 0.24, z); put(MM, CYL(0.36, 0.46, 0.3, 14), mat4(x, y + 0.64, z), 0xa4acb3);
    put(MM, CYL(0.17, 0.33, h, 14), mat4(x, y + 0.5 + h / 2, z), 0xb0b8be); put(TT, BOX(0.34, 0.6, 0.2), mat4(x, y + 1.7, z + 0.36), 0x3a4148); put(MM, CYL(0.24, 0.24, 0.2, 14), mat4(x, y + h - 1.9, z), 0xa4acb3);
  }

  /* the hedge: a clipped green wall with an uneven face, leaves over it, warmed where its uplights stand */
  function hedge(x, z0, z1, w, h, G) {
    const leaf = canvasTex(512, 512, g => { const R = rng(52); g.fillStyle = '#142012'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { const X = R() * 512, Y = R() * 512, k = i / 9000, v = 26 + k * 52 + R() * 26; g.fillStyle = `rgb(${v * 0.72},${v * 1.18},${v * 0.46})`; g.beginPath(); g.ellipse(X, Y, 3.4 + R() * 3, 1.8 + R() * 1.4, R() * 6.3, 0, 7); g.fill(); g.fillStyle = 'rgba(210,230,150,0.10)'; g.beginPath(); g.ellipse(X - 0.8, Y - 0.8, 2, 0.8, R() * 6.3, 0, 7); g.fill(); } }); wrap(leaf);
    const ring = []; for (let k = 0; k <= 4; k++) ring.push([w / 2, h * k / 4]); for (let k = 1; k <= 3; k++) ring.push([w / 2 - w * k / 4, h]); for (let k = 4; k >= 0; k--) ring.push([-w / 2, h * k / 4]);
    const n = Math.round(Math.abs(z1 - z0) / 0.55), P = [], U = [], K = [], I = [], m = ring.length;
    for (let j = 0; j <= n; j++) { const z = z0 + (z1 - z0) * j / n; let v = 0; for (let i = 0; i < m; i++) { const [a, b] = ring[i]; if (i) v += Math.hypot(a - ring[i - 1][0], b - ring[i - 1][1]); const q = (fbm(z * 1.4 + i * 5, a * 2 + b * 2.6) - 0.47) * 0.34, top = b > h * 0.99 ? 1 : 0, corner = top && Math.abs(a) > w / 2 - 0.01 ? 0.12 : 0;
        P.push(x + a + (top ? -Math.sign(a) * corner : Math.sign(a) * q), G(x, z) + b - 0.05 + (top ? q * 0.6 - corner : 0), z); U.push(z / 1.7, v / 1.7);
        const d = Math.abs(((z - z0) % 12 + 18) % 12 - 6), f = a > 0 && !top ? Math.exp(-(d * d) * 0.7 - b * 1.4) * 2.6 : 0, s = 0.45 + 0.55 * b / h; K.push(s + f * 1.7, s + f * 1.15, s * 0.95 + f * 0.55); } }
    for (let j = 0; j < n; j++) for (let i = 0; i < m - 1; i++) { const a = j * m + i, b = a + m; I.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals();
    const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: leaf.t, vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, envMapIntensity: 0.5 })); o.castShadow = o.receiveShadow = true; o.userData.keep = true; root.add(o);
    for (let z = z0 - 6; z > z1; z -= 12) { const y = G(x + w / 2 + 0.4, z); put(TT, CYL(0.05, 0.06, 0.16, 8), mat4(x + w / 2 + 0.42, y + 0.08, z, 0, 0, 0.5), 0x24282c); add(CYL(0.04, 0.04, 0.012, 8).rotateZ(0.5), BASIC(lc(0xffd9a0)), x + w / 2 + 0.38, y + 0.165, z, { cast: false }); }
  }

  /* sign boards: a dark steel tray on two timber posts */
  function board(x, y, z, w, h, up, ry) {
    const P = mat4(x, y, z, 0, ry), big = w > 5;
    put(TT, BOX(w + 0.24, h + 0.24, 0.12), at(P, mat4(0, up, -0.075)), 0x1d2226); put(MM, BOX(w + 0.3, 0.05, 0.2), at(P, mat4(0, up + h / 2 + 0.14, -0.04)), 0x8b949b);
    for (const s of [-1, 1]) put(TT, BOX(big ? 0.3 : 0.12, up + h / 2, big ? 0.3 : 0.12), at(P, mat4(s * w * 0.36, (up + h / 2) / 2, -0.24)), 0x8b6240);
    put(TT, BOX(w * 0.72 + (big ? 0.9 : 0.4), big ? 0.5 : 0.18, big ? 0.9 : 0.4), at(P, mat4(0, big ? 0.2 : 0.07, -0.24)), 0x8f897f);
  }
  /* the big screen's structure: four braced columns off a stone base, a walkway, lit edges */
  function screenFrame({ x, y, z, w, h, y0 }) {
    const st = 0x4a525a, top = y0 + h;
    for (const k of [-0.42, -0.15, 0.15, 0.42]) { put(MM, BOX(0.7, top + 0.6, 0.7), mat4(x + k * w, y + (top + 0.6) / 2, z - 2.6), st); put(MM, BOX(0.4, Math.hypot(8, y0 + 6), 0.4), mat4(x + k * w, y + (y0 + 6) / 2, z - 6.4, -Math.atan2(-8, y0 + 6) * -1), st); for (let j = 0; j < 4; j++) put(MM, BOX(0.25, 0.25, 1.8), mat4(x + k * w, y + y0 + 2 + j * h / 4, z - 1.7), st); }
    for (const [a, b] of [[-0.42, -0.15], [0.15, 0.42]]) for (const s of [-1, 1]) { const dx = (b - a) * w; put(MM, BOX(Math.hypot(dx, y0 - 1), 0.22, 0.22), mat4(x + (a + b) / 2 * w, y + (y0 + 1) / 2, z - 2.6, 0, 0, s * Math.atan2(y0 - 1, dx)), st); }
    put(TT, BOX(w + 2.4, h + 2.4, 1.1), mat4(x, y + y0 + h / 2, z - 0.72), 0x14181d); put(MM, BOX(w + 2.6, 0.25, 1.5), mat4(x, y + top + 1.3, z - 0.6), 0x6c757d); put(MM, BOX(w + 2.6, 0.25, 2.0), mat4(x, y + y0 - 1.3, z - 0.3), 0x6c757d);
    for (const s of [-1, 1]) { add(BOX(0.16, h + 1.8, 0.06), BASIC(lc(0x6fb6ff)), x + s * (w / 2 + 0.75), y + y0 + h / 2, z - 0.14, { cast: false }); put(TT, BOX(2.2, h * 0.62, 1.2), mat4(x + s * (w / 2 + 2.6), y + y0 + h * 0.62, z - 1), 0x1d2226); for (let k = 0; k < 6; k++) put(MM, BOX(1.9, h * 0.085, 0.1), mat4(x + s * (w / 2 + 2.6), y + y0 + h * (0.37 + k * 0.1), z - 0.38), 0x3a4148); }
    for (let k = -12; k <= 12; k++) put(MM, BOX(0.06, 1.1, 0.06), mat4(x + k * w / 25, y + y0 - 0.65, z + 0.62), 0x8b949b); put(MM, BOX(w, 0.06, 0.06), mat4(x, y + y0 - 0.12, z + 0.62), 0x8b949b);
    add(BOX(w * 0.96, 1.5, 3), M(0xffffff, { map: rep(stone, 14, 0.6), roughness: 0.9 }), x, y + 0.6, z - 2.4, { recv: true });
  }

  /* stones along the burn */
  function burnStones(pts, half, H) {
    const R = rng(91), list = [], kinds = [0, 1, 2].map(k => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), n = 0.72 + 0.62 * fbm(v.x * 1.3 + k * 9 + v.z, v.y * 1.6 + v.z * 1.1 + k); p.setXYZ(i, v.x * n, v.y * n * 0.62, v.z * n * 0.85); } g.computeVertexNormals(); return g; });
    for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L, nz = (bx - ax) / L; for (const s of [-1, 1]) for (let t = R() * 0.7; t < L; t += 0.7 + R() * 1.8) { const o = half + 0.12 + R() * 0.5, x = ax + (bx - ax) * t / L + nx * s * o, z = az + (bz - az) * t / L + nz * s * o, k = 0.16 + R() * R() * 0.5, v = 0x60 + (R() * 0x34 | 0); put(list, kinds[(R() * 3) | 0], mat4(x, H(x, z) + k * 0.12, z, R() * 0.4, R() * 6.3, R() * 0.4, k), (v + 6 << 16) | (v + 2 << 8) | (v - 8)); } }
    mesh(list, new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.95 }), root, false, 60);
  }

  /* ---------- the Swing Lab: a glass studio under a canted roof, timber and stone like the Academy ---------- */
  // the hitting space keeps its size and its clearances: open toward the target, the roof 3.6 m behind you to 7.5 m ahead
  function swingLab({ x0, x1, z0, z1, h, hb }, bx, bz) {
    const cx = (x0 + x1) / 2, L = z0 - z1, rise = h - hb, ang = Math.atan2(rise, L), len = Math.hypot(L, rise), roofAt = z => hb + (z0 - z) / L * rise, W = x1 - x0;
    const steel = 0x2a2f34, oakM = M(0xffffff, { map: oak, roughness: 0.6 }), stoneM = M(0xffffff, { map: rep(stone, 4.2, 3), roughness: 0.92 }), sillM = M(0xffffff, { map: rep(stone, 6, 0.32), roughness: 0.92 }), conc = M(lc(0xb5b0a6), { roughness: 0.9 });
    // ground: a concrete apron, the tiled floor, polished enough to take the lights
    add(new THREE.PlaneGeometry(15.4, L + 2.6).rotateX(-Math.PI / 2), conc, x0 + 6.7, 0.006, (z0 + z1) / 2 + 0.6, { cast: false, recv: true });
    add(new THREE.PlaneGeometry(W, L).rotateX(-Math.PI / 2), M(0xffffff, { map: rep(tile, W / 2.4, L / 2.4), roughness: 0.28, metalness: 0.15, envMapIntensity: 0.8 }), cx, 0.012, (z0 + z1) / 2, { cast: false, recv: true });
    // the hitting station: turf and the pressure plate in one brushed frame, a lit line to the target
    put(MM, BOX(3.0, 0.03, 2.7), mat4(bx - 0.45, 0.016, bz + 0.05), 0x9aa2a8);
    add(new THREE.PlaneGeometry(1.32, 2.58).rotateX(-Math.PI / 2), M(0xffffff, { map: rep(turfT, 1, 2), roughness: 0.95 }), bx + 0.33, 0.036, bz + 0.05, { cast: false, recv: true });
    const mat = canvasTex(320, 512, g => { g.fillStyle = '#0b1a24'; g.fillRect(0, 0, 320, 512); const heat = (x, y) => { let v = 0; for (const [fx, fy, k, r] of [[150, 176, 1, -0.12], [150, 338, 0.86, 0.14]]) for (const [ox, oy, s, q] of [[38, 0, 26, 1], [-44, 0, 22, 0.8], [0, 6, 30, 0.35]]) { const dx = x - fx - ox, dy = y - fy - oy - dx * r; v += k * q * Math.exp(-(dx * dx + dy * dy * 1.7) / (2 * s * s)); } return v; };
      for (let y = 8; y < 504; y += 8) for (let x = 8; x < 312; x += 8) { const v = heat(x + 4, y + 4); g.fillStyle = v < 0.06 ? 'rgba(70,130,165,0.16)' : `hsl(${Math.max(8, 215 - 230 * Math.min(1, v))},88%,${34 + 26 * Math.min(1, v)}%)`; g.fillRect(x + 1, y + 1, 6, 6); } g.strokeStyle = '#49b4e0'; g.lineWidth = 3; g.strokeRect(5, 5, 310, 502); });
    add(new THREE.PlaneGeometry(1.5, 2.58).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, map: mat.t }), bx - 1.14, 0.036, bz + 0.05, { cast: false }).userData.keep = true;
    add(new THREE.PlaneGeometry(0.035, bz - 1.3 - z1).rotateX(-Math.PI / 2), BASIC(lc(0x7fd6ff)), bx, 0.018, (bz - 1.3 + z1) / 2, { cast: false });
    // the roof: a thin dark blade over timber boards, three light lines let into them, a gutter edge
    const R0 = add(BOX(W + 1.7, 0.26, len + 0.7), M(lc(0x565d64), { roughness: 0.5, metalness: 0.2 }), cx, (h + hb) / 2 + 0.2, (z0 + z1) / 2 + 0.22, { recv: true }); R0.rotation.x = ang;
    const sof = rep(oak, 3.2, 2); const S0 = add(new THREE.PlaneGeometry(W + 1.5, len + 0.5), new THREE.MeshStandardMaterial({ map: sof, roughness: 0.7, emissive: new THREE.Color(lc(0xffd9ae)), emissiveMap: sof, emissiveIntensity: 0.42 }), cx, (h + hb) / 2 + 0.05, (z0 + z1) / 2 + 0.2, { cast: false }); S0.rotation.x = Math.PI / 2 + ang;
    for (const dx of [-2.7, 0, 2.7]) { const s = add(new THREE.PlaneGeometry(0.09, len - 1.6), BASIC(lc(0xfff1dc)), cx + dx, (h + hb) / 2 + 0.035, (z0 + z1) / 2, { cast: false }); s.rotation.x = Math.PI / 2 + ang; }
    for (const dx of [-W / 2 - 0.02, -1.35, 1.35, W / 2 + 0.02]) { const b = BOX(0.12, 0.24, len + 0.2); put(MM, b, mat4(cx + dx, (h + hb) / 2 - 0.05, (z0 + z1) / 2, ang), steel); }
    // the sides: a stone sill, steel mullions, glass
    const glass = new THREE.MeshStandardMaterial({ color: 0xc4e2ee, roughness: 0.04, metalness: 0.2, transparent: true, opacity: 0.10, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 });
    for (const x of [x0, x1]) {
      add(BOX(0.34, 0.42, L), sillM, x, 0.21, (z0 + z1) / 2, { recv: true }); put(MM, BOX(0.4, 0.05, L + 0.06), mat4(x, 0.44, (z0 + z1) / 2), steel);
      const g = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0.45), new THREE.Vector2(L, 0.45), new THREE.Vector2(L, h), new THREE.Vector2(0, hb)])); g.rotateY(Math.PI / 2); const s = new THREE.Mesh(g, glass); s.position.set(x, 0, z0); s.userData.keep = true; root.add(s);
      for (let k = 1; k < 5; k++) { const z = z0 - L * k / 5, t = roofAt(z); put(MM, BOX(0.07, t - 0.45, 0.11), mat4(x, 0.45 + (t - 0.45) / 2, z), steel); }
      put(MM, BOX(0.07, 0.07, L), mat4(x, 2.6, (z0 + z1) / 2), steel); put(MM, BOX(0.2, h, 0.2), mat4(x, h / 2, z1), steel); add(BOX(0.05, h - 0.9, 0.012), BASIC(lc(0xffe3bd)), x, h / 2, z1 + 0.108, { cast: false });
    }
    put(MM, BOX(W, 0.3, 0.2), mat4(cx, h - 0.12, z1), steel);
    // behind you: a slatted timber wall washed with light, the lab's screen, clubs and balls on lit shelves, a bench
    const zb = z0 - 0.16, wash = canvasTex(256, 128, g => { const q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, '#ffdcae'); q.addColorStop(0.35, '#8a6a4a'); q.addColorStop(1, '#2a1f16'); g.fillStyle = q; g.fillRect(0, 0, 256, 128); });
    add(BOX(W, hb, 0.24), stoneM, cx, hb / 2, z0 + 0.02, { recv: true });
    add(new THREE.PlaneGeometry(W - 0.2, hb - 0.12), new THREE.MeshStandardMaterial({ map: rep(slats, 2.6, 1), roughness: 0.7, emissive: new THREE.Color(lc(0xffcf98)), emissiveMap: wash.t, emissiveIntensity: 0.38 }), cx, hb / 2, zb + 0.03, { cast: false, ry: Math.PI, recv: true });
    const logo = canvasTex(1024, 512, g => { const q = g.createLinearGradient(0, 0, 1024, 512); q.addColorStop(0, '#0a1c30'); q.addColorStop(1, '#123a5c'); g.fillStyle = q; g.fillRect(0, 0, 1024, 512); g.strokeStyle = 'rgba(130,200,255,0.14)'; g.lineWidth = 2; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(i * 68, 0); g.lineTo(i * 68, 512); g.moveTo(0, i * 68); g.lineTo(1024, i * 68); g.stroke(); }
      g.lineWidth = 7; g.strokeStyle = '#7fd6ff'; g.beginPath(); g.arc(250, 330, 190, -2.7, 0.5); g.stroke(); g.lineWidth = 3; for (let k = 0; k < 9; k++) { const a = -2.6 + k * 0.37; g.strokeStyle = `rgba(180,225,255,${0.15 + k * 0.08})`; g.beginPath(); g.moveTo(250, 330); g.lineTo(250 + Math.cos(a) * 188, 330 + Math.sin(a) * 188); g.stroke(); } g.fillStyle = '#ffffff'; g.beginPath(); g.arc(250 + Math.cos(0.45) * 190, 330 + Math.sin(0.45) * 190, 13, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; g.font = `700 108px ${FONT}`; g.fillText('SWING LAB', 500, 250, 480); g.fillStyle = '#9fd0f5'; g.font = `500 38px ${FONT}`; g.fillText('FACE  ·  PATH  ·  TEMPO', 504, 312, 470); });
    put(TT, BOX(3.24, 1.68, 0.07), mat4(cx, 2.18, zb - 0.02), 0x14181c); add(new THREE.PlaneGeometry(3.12, 1.56), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, map: logo.t }), cx, 2.18, zb - 0.06, { cast: false, ry: Math.PI });
    for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { const sx = cx + s * 2.8, sy = 1.15 + j * 0.62; put(TT, BOX(1.75, 0.045, 0.3), mat4(sx, sy, zb - 0.13), 0xb98a5c); add(BOX(1.7, 0.012, 0.02), BASIC(lc(0xffdca8)), sx, sy - 0.03, zb - 0.26, { cast: false }); }
    { const R = rng(33), sx = cx + 2.8; for (let j = 0; j < 3; j++) for (let k = 0; k < 8; k++) { const q = R(), px = sx - 0.74 + k * 0.21, py = 1.175 + j * 0.62; if (q < 0.4) put(TT, BOX(0.17, 0.13, 0.17), mat4(px, py + 0.065, zb - 0.13, 0, (R() - 0.5) * 0.3), [0xe9e6dc, 0x46597a, 0xb8443a, 0x3f6f4a][(R() * 4) | 0]); else if (q < 0.7) for (let b = 0; b < 3; b++) put(TT, new THREE.SphereGeometry(0.0214, 7, 5), mat4(px - 0.05 + b * 0.05, py + 0.0214, zb - 0.16), 0xf4f4ee); else put(TT, new THREE.SphereGeometry(0.085, 12, 8, 0, 6.3, 0, 1.6), mat4(px, py, zb - 0.13), [0x46597a, 0xe9e6dc, 0x1a1d20][(R() * 3) | 0]); } }
    for (let j = 0; j < 2; j++) for (let k = 0; k < 9; k++) { const px = cx - 2.8 - 0.72 + k * 0.18, py = 1.175 + j * 0.62; put(MM, CYL(0.006, 0.006, 0.46, 6), mat4(px, py + 0.25, zb - 0.1, -0.12), 0xd2d8dd); put(MM, j ? new THREE.SphereGeometry(0.052, 12, 8) : BOX(0.075, 0.05, 0.026), j ? mat4(px, py + 0.035, zb - 0.16, 0, 0, 0, 1.1, 0.65, 1) : mat4(px, py + 0.03, zb - 0.14, 0, 0.3), j ? 0x1d2024 : 0xb8c0c7); }
    put(TT, BOX(3.2, 0.09, 0.5), mat4(cx, 0.46, zb - 0.32), 0xb98a5c); put(TT, BOX(3.1, 0.09, 0.44), mat4(cx, 0.55, zb - 0.32), 0x3c4147); for (const s of [-1.3, 0, 1.3]) put(TT, BOX(0.09, 0.42, 0.42), mat4(cx + s, 0.21, zb - 0.3), 0x2a2f34);
    // the capture ring: a slim black truss hung from the roof inside the glass, eight cameras on it
    const rr = 3.5, ry = 3.3, arc = (r, y) => { const p = []; for (let a = -28; a <= 208; a += 4) p.push(V(bx + r * Math.cos(a * Math.PI / 180), y, bz + r * Math.sin(a * Math.PI / 180))); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 80, 0.028, 6); };
    for (const [r, y] of [[rr, ry], [rr + 0.24, ry], [rr + 0.12, ry + 0.2]]) put(MM, arc(r, y), mat4(), 0x30353a);
    for (let a = -28; a <= 208; a += 8) { const r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); put(MM, CYL(0.012, 0.012, 0.25, 5), mat4(bx + (rr + 0.06) * c, ry + 0.1, bz + (rr + 0.06) * s, 0, 0, a % 16 ? 0.5 : -0.5), 0x30353a); }
    add(arc(rr + 0.12, ry - 0.045).scale(1, 1, 1), BASIC(lc(0xbfe6ff)), 0, 0, 0, { cast: false });
    const cam = (x, y, z, yaw, pitch) => { const P = mat4(x, y, z, pitch, yaw); put(TT, BOX(0.15, 0.13, 0.24), at(P, mat4()), 0x1b1f23); put(MM, CYL(0.05, 0.056, 0.09, 14).rotateX(Math.PI / 2), at(P, mat4(0, 0, 0.16)), 0x3a4046); put(TT, new THREE.CircleGeometry(0.04, 14), at(P, mat4(0, 0, 0.206)), 0x10202c); const l = new THREE.RingGeometry(0.043, 0.052, 18); add(l.applyMatrix4(at(P, mat4(0, 0, 0.207))), BASIC(lc(0x5fe0ff)), 0, 0, 0, { cast: false }); };
    for (const a of [-26, 8, 42, 76, 104, 138, 172, 206]) { const r = a * Math.PI / 180, x = bx + (rr + 0.12) * Math.cos(r), z = bz + (rr + 0.12) * Math.sin(r); cam(x, ry - 0.16, z, Math.atan2(bx - x, bz - z), 0.42); }
    for (const a of [-26, 25, 90, 155, 206]) { const r = a * Math.PI / 180, x = bx + (rr + 0.12) * Math.cos(r), z = bz + (rr + 0.12) * Math.sin(r), t = roofAt(z) - 0.05; put(MM, CYL(0.013, 0.013, t - ry - 0.2, 6), mat4(x, (t + ry + 0.2) / 2, z), 0x30353a); }
    // screens on slim stands either side, facing you
    for (const s of [-1, 1]) {
      const P = mat4(bx + s * 2.95, 0, bz - 3.0, 0, s * -0.5), sc = canvasTex(640, 360, g => { const q = g.createLinearGradient(0, 0, 0, 360); q.addColorStop(0, '#0b1f35'); q.addColorStop(1, '#071322'); g.fillStyle = q; g.fillRect(0, 0, 640, 360); g.fillStyle = '#8fc6f5'; g.font = `600 30px ${FONT}`; g.fillText(s < 0 ? 'FACE AND PATH' : 'SWING SEQUENCE', 28, 48); g.strokeStyle = 'rgba(140,190,235,0.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(28, 66); g.lineTo(612, 66); g.stroke();
        if (s < 0) { g.lineWidth = 3; g.setLineDash([10, 9]); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.moveTo(320, 340); g.lineTo(320, 86); g.stroke(); g.setLineDash([]); g.lineWidth = 9; g.strokeStyle = '#52b8ff'; g.beginPath(); g.moveTo(262, 340); g.quadraticCurveTo(318, 230, 352, 92); g.stroke(); g.save(); g.translate(318, 226); g.rotate(0.12); g.fillStyle = '#d7dee4'; g.beginPath(); g.moveTo(-74, -9); g.quadraticCurveTo(-80, 34, -46, 38); g.lineTo(58, 24); g.quadraticCurveTo(68, 6, 62, -9); g.closePath(); g.fill(); g.fillStyle = '#ffd24a'; g.fillRect(-74, -13, 136, 6); g.restore(); g.fillStyle = '#fff'; g.beginPath(); g.arc(322, 192, 14, 0, 7); g.fill(); }
        else { g.fillStyle = 'rgba(110,190,255,0.10)'; g.fillRect(404, 84, 60, 220); [['HIPS', '#ff8f5a', 0.50, 74], ['CHEST', '#ffd24a', 0.57, 112], ['ARMS', '#6fe08d', 0.63, 152], ['CLUB', '#58bdff', 0.71, 206]].forEach(([n, c, m, a], k) => { g.strokeStyle = c; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i <= 80; i++) { const t = i / 80, u = (t - m) / (t < m ? 0.15 : 0.11), y = 286 - a * Math.exp(-u * u) + 16 * Math.sin(Math.min(1, t / 0.4) * 3.14); g[i ? 'lineTo' : 'moveTo'](34 + t * 572, y); } g.stroke(); g.fillStyle = c; g.font = `600 26px ${FONT}`; g.fillText(n, 34 + k * 150, 342); }); } });
      put(TT, BOX(1.62, 0.95, 0.045), at(P, mat4(0, 1.62, 0)), 0x15191d); const o = add(new THREE.PlaneGeometry(1.56, 0.88), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, map: sc.t }), 0, 0, 0, { cast: false }); o.geometry.applyMatrix4(at(P, mat4(0, 1.62, 0.025)));
      put(MM, BOX(0.07, 1.2, 0.05), at(P, mat4(0, 0.62, -0.05)), 0x4a5158); put(MM, BOX(0.75, 0.025, 0.45), at(P, mat4(0, 0.025, -0.04)), 0x4a5158);
    }
    // things in use: a launch monitor behind the ball, a bag, a stool with a tablet, a basket of balls, sticks
    put(TT, BOX(0.2, 0.11, 0.26), mat4(bx, 0.16, bz + 2.3, 0.1), 0x23282d); put(MM, BOX(0.3, 0.02, 0.05), mat4(bx, 0.03, bz + 2.3), 0x6c757d); put(MM, CYL(0.01, 0.01, 0.1, 6), mat4(bx, 0.08, bz + 2.3), 0x6c757d); add(BOX(0.02, 0.02, 0.005), BASIC(lc(0x59ff8a)), bx + 0.06, 0.18, bz + 2.166, { cast: false });
    bag(bx + 2.7, 0.02, bz + 2.6, -0.5, 0x2c3138, 0xd8b26a);
    put(TT, CYL(0.18, 0.18, 0.05, 20), mat4(bx - 2.7, 0.62, bz + 2.5), 0xb98a5c); for (let k = 0; k < 3; k++) put(MM, CYL(0.013, 0.013, 0.64, 6), mat4(bx - 2.7 + Math.cos(k * 2.09) * 0.14, 0.31, bz + 2.5 + Math.sin(k * 2.09) * 0.14, Math.sin(k * 2.09) * 0.18, 0, -Math.cos(k * 2.09) * 0.18), 0x30353a); put(TT, BOX(0.17, 0.01, 0.24), mat4(bx - 2.7, 0.652, bz + 2.5, 0, 0.4), 0x15191d); add(new THREE.PlaneGeometry(0.155, 0.225).rotateX(-Math.PI / 2), BASIC(lc(0x4f9ede)), bx - 2.7, 0.659, bz + 2.5, { cast: false, ry: 0.4 });
    { const R = rng(17), px = bx + 1.45, pz = bz + 0.55; put(MM, CYL(0.17, 0.13, 0.16, 16, 1, true), mat4(px, 0.09, pz), 0x4a5158); for (let k = 0; k < 34; k++) { const a = R() * 6.3, r = Math.sqrt(R()) * 0.135; put(TT, new THREE.SphereGeometry(0.0214, 7, 5), mat4(px + Math.cos(a) * r, 0.15 + R() * 0.04 + (0.135 - r) * 0.2, pz + Math.sin(a) * r), 0xf4f4ee); } }
    // the workshop beside it: stone and timber, one lit window each side, the same thin roof
    const ax = x1 + 0.45, aw = 4.6, az0 = z0 - 0.1, az1 = z0 - 6.6, ac = ax + aw / 2, azc = (az0 + az1) / 2, ad = az0 - az1;
    add(BOX(aw, 3.0, ad), stoneM, ac, 1.5, azc, { recv: true }); add(BOX(aw + 1, 0.22, ad + 1), M(lc(0x565d64), { roughness: 0.5, metalness: 0.2 }), ac, 3.12, azc, { recv: true });
    const shop = canvasTex(512, 256, g => { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#ffe2b4'); q.addColorStop(0.4, '#d9a368'); q.addColorStop(1, '#5a3a22'); g.fillStyle = q; g.fillRect(0, 0, 512, 256); const R = rng(6); g.fillStyle = 'rgba(70,42,22,0.55)'; for (let i = 0; i < 40; i++) g.fillRect(i * 13, 30, 2, 110); for (let i = 0; i < 22; i++) { g.strokeStyle = '#dfe5ea'; g.lineWidth = 2; g.beginPath(); g.moveTo(24 + i * 21, 50); g.lineTo(24 + i * 21, 126); g.stroke(); g.fillStyle = i % 3 ? '#b8c0c7' : '#20252b'; g.fillRect(19 + i * 21, 122, 12, 8); } g.fillStyle = '#4b3120'; g.fillRect(0, 170, 512, 12); g.fillRect(20, 182, 10, 74); g.fillRect(480, 182, 10, 74); g.fillStyle = '#2b3036'; g.fillRect(90, 132, 34, 38); g.fillRect(330, 140, 60, 30); g.fillStyle = '#b8443a'; g.fillRect(200, 148, 44, 22); for (let i = 0; i < 3; i++) { const x = 90 + i * 165, r = g.createRadialGradient(x, 8, 0, x, 8, 80); r.addColorStop(0, 'rgba(255,250,232,0.95)'); r.addColorStop(1, 'rgba(255,236,200,0)'); g.fillStyle = r; g.fillRect(x - 80, 0, 160, 90); } void R; });
    for (const [z, r] of [[az1 - 0.02, Math.PI], [az0 + 0.02, 0]]) { add(new THREE.PlaneGeometry(3.3, 1.65), BASIC(0xdddddd, { map: shop.t }), ac, 1.62, z, { cast: false, ry: r }); const f = r ? -1 : 1; for (const k of [-1.65, 0, 1.65]) put(MM, BOX(0.07, 1.72, 0.1), mat4(ac + k, 1.62, z + f * 0.04), steel); for (const y of [0.78, 2.46]) put(MM, BOX(3.4, 0.07, 0.12), mat4(ac, y, z + f * 0.04), steel); }
    // the back: a timber door under a small lit canopy where the path comes in, a high strip of light beside it
    add(BOX(1.7, 2.7, 0.1), oakM, cx, 1.35, z0 + 0.17); add(new THREE.PlaneGeometry(0.75, 2.2), BASIC(lc(0xe9b678)), cx, 1.2, z0 + 0.226, { cast: false }); for (const s of [-0.4, 0.4]) put(MM, BOX(0.05, 2.25, 0.05), mat4(cx + s, 1.2, z0 + 0.24), steel); put(MM, BOX(0.03, 0.5, 0.05), mat4(cx + 0.3, 1.1, z0 + 0.27), 0xc9d0d6);
    put(TT, BOX(2.4, 0.12, 1.1), mat4(cx, 2.82, z0 + 0.66), 0x33383d); add(new THREE.PlaneGeometry(2.2, 0.9).rotateX(Math.PI / 2), BASIC(lc(0xc98a50)), cx, 2.755, z0 + 0.66, { cast: false }); glow(cx, 2.6, z0 + 0.7, 2.4, 0xffc88a, 0.5);
    for (const s of [-1, 1]) add(new THREE.PlaneGeometry(2.3, 0.42), BASIC(lc(0xf0c085)), cx + s * 2.45, 2.95, z0 + 0.146, { cast: false });
    return { mat };
  }

  function finish(ledTex) {
    mesh(TT, matt, root, true, 90); mesh(MM, metal, root, true, 90); mesh(heads, matt, root, false, 160);
    const l = new THREE.Mesh(mergeGeos(lenses), new THREE.MeshBasicMaterial({ color: 0xffffff, map: ledTex, toneMapped: false })); l.userData.keep = true; root.add(l);
  }
  return { bag, bench, divider, floodHead, mast, hedge, board, screenFrame, burnStones, swingLab, finish, matt, metal, mesh };
}
