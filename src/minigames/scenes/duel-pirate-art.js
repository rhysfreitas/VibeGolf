// Cannon Duel, the pirate bay: art pass 1 (16 December 2026; tools/minigames/cannon-duel/art-brief.md "The pirate
// bay", Rhys's picks: weathered oak and gilt, a lush Caribbean shore with a port, a fiery sunset with tall clouds,
// crew on both ships, cloth and rigging that move, gun smoke, splashes and wreckage). What duel-pirate.js draws with.
// Global THREE. Scenery only: the ball meets nothing here but the sea.
//   sky(par)             towers of cumulus lit from below by the low sun, banks along the horizon, high streaks
//   island(o) / isles(par) / palms(par)   islands as height fields (beach, jungle, rock) with surf; real palms
//   port(...)            the headland fort, the town under it, a jetty, a lighthouse
//   hullMat, sailTex, sailMat, cloth(root), ticks   planked hulls, patched sails that fill, flags that stir
//   crew(par)            small figures who duck when a piece falls and jump when it is theirs

import { tex, hash } from './duel-stage.js';
import { Geo, vn, fbm, ridged, smooth, mix, mix3, clamp, createFortsLand } from './duel-forts-land.js';

export function createPirateArt({ st, SEA, SUN }) {
  const time = { value: 0 }, ticks = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color();
  const S3 = [SUN.x, SUN.y, SUN.z], sunAz = Math.atan2(SUN.x, -SUN.z);

  /* ================= the sunset sky ================= */
  function sky(par) { const G = Geo(), T1 = new THREE.SphereGeometry(1, 9, 6).toNonIndexed().attributes.position, T2 = new THREE.SphereGeometry(1, 7, 5).toNonIndexed().attributes.position;
    const DEEP = [0.11, 0.08, 0.19], MAUVE = [0.30, 0.15, 0.24], FIRE = [1.0, 0.27, 0.05], GOLDEN = [1.0, 0.56, 0.15], PINK = [0.86, 0.34, 0.32];
    const puff = (T, cx, cy, cz, sx, sy, sz, floor, top, w, hz) => { for (let i = 0; i < T.count; i++) { const nx = T.getX(i), ny = T.getY(i), nz = T.getZ(i); let y = cy + ny * sy, under = 0; if (y < floor) { y = floor; under = 1; }
        const up = smooth(floor, top, y), toSun = clamp(nx * S3[0] + ny * S3[1] + nz * S3[2]), below = Math.max(under, clamp(-ny)) * (1 - up * 0.6);
        let c = mix3(mix3(DEEP, MAUVE, up * 0.8 + 0.2 * w), [0.55, 0.22, 0.20], 0.4 * w);                       // the body, warmer toward the sun
        c = mix3(c, mix3(FIRE, GOLDEN, w * 0.7), clamp(below * (0.75 + 0.45 * w) + toSun * 0.95));              // lit from below and from the sun's side
        c = mix3(c, PINK, 0.3 * up * clamp(ny) * (1 - w * 0.5));
        G.v([cx + nx * sx, y, cz + nz * sz], mix3(c, [1.0, 0.50, 0.24], hz)); } };
    const cloud = (a, r, cy, s, len, tall, T, sd, flat = 1) => { const cx = Math.sin(a) * r, cz = -Math.cos(a) * r, w = clamp(1 - Math.abs(a - sunAz) / 1.5), hz = clamp((r - 4200) / 9000), nb = Math.max(3, Math.round(len / (s * 0.5))), top = cy + s * (0.9 + tall), ca = Math.cos(a), sa = Math.sin(a);
      for (let j = 0; j < nb; j++) { const u = nb > 1 ? j / (nb - 1) : 0.5, mid = 1 - Math.abs(u - 0.5) * 1.5, q = s * (0.5 + 0.5 * mid) * (0.75 + 0.5 * hash(sd, j)), off = (u - 0.5) * len + (hash(sd, j + 20) - 0.5) * s * 0.4, x = cx + ca * off, z = cz + sa * off;
        puff(T, x, cy + q * 0.22 * flat, z, q * 1.3, q * 0.62 * flat, q * 1.3, cy, top, w, hz);
        const n = Math.round((mid * (1.1 + tall * 2.6) + hash(sd, j + 60) * 0.8) * (flat < 1 ? 0.3 : 1)); let yy = cy + q * 0.55, qq = q;
        for (let k = 0; k < n; k++) { qq *= 0.68 + hash(sd, j * 7 + k) * 0.14; yy += qq * 0.74; const o2 = off + (hash(sd, j * 5 + k + 80) - 0.5) * q * 0.9; puff(T, cx + ca * o2, yy, cz + sa * o2, qq * 1.15, qq * 0.82, qq * 1.15, cy, top, w, hz); } } };
    // towers either side of the sun and round the bay, then long banks low on the horizon
    [[-1.25, 6200, 520, 330, 1500, 1.1], [-0.86, 5600, 420, 300, 1300, 1.7], [-0.62, 7000, 700, 260, 1100, 0.6], [-0.16, 6400, 560, 300, 1400, 1.5], [0.12, 5200, 900, 220, 1000, 0.5], [0.42, 6000, 440, 340, 1600, 1.9], [0.78, 5400, 620, 280, 1300, 1.0], [1.1, 6400, 500, 320, 1500, 1.4], [1.42, 5600, 700, 260, 1200, 0.7]]
      .forEach(([a, r, cy, s, len, tall], k) => cloud(a, r, cy, s, len, tall, T1, k + 700));
    for (let k = 0; k < 16; k++) cloud(-1.55 + (k + hash(k, 301)) * 0.2, 7600 + hash(k, 302) * 900, 230 + hash(k, 303) * 380, 130 + hash(k, 304) * 90, 1300 + hash(k, 305) * 1300, 0, T2, k + 800, 0.5);
    const m = new THREE.Mesh(G.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false })); m.userData.keep = true; m.frustumCulled = false; par.add(m);
    // high streaks, pink going violet away from the sun
    const ct = tex(512, 128, (c, w, h) => { c.clearRect(0, 0, w, h); for (let i = 0; i < 170; i++) { const x = hash(i, 331) * w, y = 12 + hash(i, 332) * (h - 24), l = 70 + hash(i, 333) * 200, e = Math.sin(Math.PI * x / w) * Math.sin(Math.PI * y / h);
        const g = c.createLinearGradient(x - l / 2, 0, x + l / 2, 0); g.addColorStop(0, 'rgba(255,190,170,0)'); g.addColorStop(0.5, `rgba(255,${170 + hash(i, 337) * 50 | 0},170,${0.3 * e})`); g.addColorStop(1, 'rgba(255,190,170,0)'); c.strokeStyle = g; c.lineWidth = 1 + hash(i, 334) * 6; c.beginPath(); c.moveTo(x - l / 2, y); c.quadraticCurveTo(x, y - 8 + hash(i, 335) * 16, x + l / 2, y + (hash(i, 336) - 0.5) * 18); c.stroke(); } });
    ct.wrapS = ct.wrapT = THREE.ClampToEdgeWrapping; ct.anisotropy = 1;
    const cm = new THREE.MeshBasicMaterial({ map: ct, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide });
    [[-2600, 2700, -4200, 6400, 0.3], [2600, 3100, -4600, 7000, -0.35], [-200, 3600, -3000, 5600, 0.05]].forEach(([x, y, z, w, ry]) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.3), cm); p.rotation.set(-Math.PI / 2 + 0.1, 0, ry); p.position.set(x, y, z); p.userData.keep = true; p.renderOrder = 2; par.add(p); }); }

  /* ================= islands ================= */
  const isl = [], IG = Geo(), SG2 = Geo();
  function island(o) { const { x, z, rx, rz, h, seed } = o, R = a => 1 + 0.5 * (fbm(Math.cos(a) * 1.2 + seed, Math.sin(a) * 1.2 + seed * 2.3, 3) - 0.47);
    o.heightAt = (X, Z) => { const dx = (X - x) / rx, dz = (Z - z) / rz, t = Math.hypot(dx, dz) / R(Math.atan2(dz, dx)); if (t >= 1.16) return SEA - 3;
      const beach = SEA + mix(2.4, -3, smooth(0.86, 1.16, t)); if (t > 0.86) return beach; const u = smooth(0.86, 0.12, t), k = rx * 0.45, n = o.smooth ? 0.75 : 0.42 + 0.58 * ridged(X / k + seed, Z / k, 4);
      return SEA + 2.4 + h * Math.pow(u, 1.25) * n + smooth(0.86, 0.7, t) * 2.2 * vn(X / 7 + seed, Z / 7); };
    const na = o.na || 48, nr = 16, P = []; for (let i = 0; i <= na; i++) for (let j = 0; j <= nr; j++) { const a = i / na * 6.2832, t = Math.pow(j / nr, 0.8) * 1.16, r = t * R(a), X = x + Math.cos(a) * r * rx, Z = z + Math.sin(a) * r * rz, e = Math.max(1.5, rx / 40), nx = o.heightAt(X - e, Z) - o.heightAt(X + e, Z), nz = o.heightAt(X, Z - e) - o.heightAt(X, Z + e), nl = Math.hypot(nx, 2 * e, nz); P.push([X, o.heightAt(X, Z), Z, t, [nx / nl, 2 * e / nl, nz / nl]]); }
    const col = p => { const y = p[1] - SEA, n1 = vn(p[0] / 13 + seed, p[2] / 13), n2 = vn(p[0] / 41, p[2] / 41 + seed); if (y < 0.4) return [0.36, 0.28, 0.18]; if (y < 3.2 && p[3] > 0.8) return mix3([0.78, 0.60, 0.36], [0.66, 0.50, 0.30], n1);
      const jg = mix3(mix3([0.045, 0.13, 0.06], [0.10, 0.21, 0.07], n1), [0.15, 0.22, 0.08], n2 * 0.5); return mix3(jg, [0.22, 0.17, 0.13], o.rock ? smooth(0.55, 0.8, n2) * o.rock : 0); };
    for (let i = 0; i < na; i++) for (let j = 0; j < nr; j++) { const a = P[i * (nr + 1) + j], b = P[(i + 1) * (nr + 1) + j], c = P[(i + 1) * (nr + 1) + j + 1], d = P[i * (nr + 1) + j + 1]; const v = q => IG.v(q, col(q), null, q[4]); if (j === 0) { v(a); v(c); v(d); continue; } v(a); v(b); v(c); v(a); v(c); v(d); }
    for (let i = 0; i < na; i++) { const q = (ii, t) => { const a = ii / na * 6.2832, r = t * R(a) * (1 + 0.012 * Math.sin(ii * 2.1 + seed)); return [x + Math.cos(a) * r * rx, SEA + 0.12, z + Math.sin(a) * r * rz]; }, f = 0.55 + 0.45 * hash(i, seed * 9 | 0), w = [f, f, f];
      SG2.v(q(i, 1.045), w); SG2.v(q(i + 1, 1.045), w); SG2.v(q(i + 1, 1.085), w); SG2.v(q(i, 1.045), w); SG2.v(q(i + 1, 1.085), w); SG2.v(q(i, 1.085), w); }
    isl.push(o); return o; }
  function isles(par) { const g = IG.geo(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.userData.keep = true; m.receiveShadow = false; par.add(m);
    const s = new THREE.Mesh(SG2.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, color: 0xffe6d0 })); s.userData.keep = true; par.add(s);
    ticks.push(t => { s.material.opacity = 0.42 + 0.16 * Math.sin(t * 0.7); }); }

  /* ---- palms: a curved trunk under nine drooping fronds, one instanced draw ---- */
  const plist = [];
  const palmGeo = (() => { const G = Geo(), TR = [0.26, 0.19, 0.13], n = 5, axis = y => [0.16 * y * y, y, 0];
    for (let k = 0; k < 5; k++) { const y0 = k / 5, y1 = (k + 1) / 5, r0 = 0.034 - k * 0.003, r1 = 0.034 - (k + 1) * 0.003, a0 = axis(y0), a1 = axis(y1), c0 = TR.map(q => q * (k % 2 ? 0.86 : 1));
      for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283, p = (ax, r, an) => [ax[0] + Math.cos(an) * r, ax[1], Math.sin(an) * r];
        G.v(p(a0, r0, a), c0, null, [Math.cos(a), 0, Math.sin(a)]); G.v(p(a1, r1, b), c0, null, [Math.cos(b), 0, Math.sin(b)]); G.v(p(a0, r0, b), c0, null, [Math.cos(b), 0, Math.sin(b)]);
        G.v(p(a0, r0, a), c0, null, [Math.cos(a), 0, Math.sin(a)]); G.v(p(a1, r1, a), c0, null, [Math.cos(a), 0, Math.sin(a)]); G.v(p(a1, r1, b), c0, null, [Math.cos(b), 0, Math.sin(b)]); } }
    const top = axis(1);
    for (let f = 0; f < 9; f++) { const a = f / 9 * 6.283 + (f % 2) * 0.3, dx = Math.cos(a), dz = Math.sin(a), lift = f % 3 === 0 ? 0.3 : 0.12, len = 0.4 + (f % 2) * 0.06, pt = s => [top[0] + dx * s * len, top[1] + lift * s - 0.36 * s * s, dz * s * len], w = s => 0.075 * Math.sin(Math.PI * Math.min(1, s * 0.92 + 0.08));
      for (let k = 0; k < 4; k++) { const s0 = k / 4, s1 = (k + 1) / 4, p0 = pt(s0), p1 = pt(s1), w0 = w(s0), w1 = w(s1), g0 = 0.95 - s0 * 0.3, g1 = 0.95 - s1 * 0.3, c0 = [0.13 * g0, 0.27 * g0, 0.09 * g0], c1 = [0.13 * g1, 0.27 * g1, 0.09 * g1], N = [dx * 0.3, 0.95, dz * 0.3];
        const L0 = [p0[0] - dz * w0, p0[1], p0[2] + dx * w0], R0 = [p0[0] + dz * w0, p0[1] - 0.02, p0[2] - dx * w0], L1 = [p1[0] - dz * w1, p1[1], p1[2] + dx * w1], R1 = [p1[0] + dz * w1, p1[1] - 0.02, p1[2] - dx * w1];
        G.v(L0, c0, null, N); G.v(R0, c0, null, N); G.v(R1, c1, null, N); G.v(L0, c0, null, N); G.v(R1, c1, null, N); G.v(L1, c1, null, N); } }
    return G.geo(); })();
  function palm(x, y, z, h, lean) { plist.push([x, y, z, h, lean]); }
  function palmsOn(o, n, sd) { for (let i = 0, k = 0; i < n * 6 && k < n; i++) { const a = hash(i, sd) * 6.283, t = 0.6 + hash(i, sd + 1) * 0.27, dx = Math.cos(a) * t, dz = Math.sin(a) * t, X = o.x + dx * o.rx * 0.95, Z = o.z + dz * o.rz * 0.95, y = o.heightAt(X, Z); if (y < SEA + 1.6 || y > SEA + 16) continue; palm(X, y, Z, 9 + hash(i, sd + 2) * 8, a); k++; } }
  function palms(par) { const mesh = new THREE.InstancedMesh(palmGeo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), plist.length);
    plist.forEach(([x, y, z, h, lean], i) => { M.compose(V.set(x, y - 0.4, z), Q.setFromEuler(E.set(0, -lean, 0)), Sc.set(h, h, h)); mesh.setMatrixAt(i, M); mesh.setColorAt(i, C.setScalar(0.85 + hash(i, 351) * 0.3)); }); mesh.castShadow = true; par.add(mesh); }

  /* ---- the port: the fort on its headland, the town under it, a jetty, a lighthouse ---- */
  function port(par, o, h) { const { box, cyl, sph, add, GLOW, ADD, flag, L } = h, ST = 0xa39582, STD = 0x8a7d6c;
    // the fort on the island's top: a curtain wall with crenels, a keep, a round tower and its flag
    let fx = o.x, fz = o.z, fy = -1e9; for (let i = 0; i < 400; i++) { const X = o.x + (hash(i, 361) - 0.5) * o.rx, Z = o.z + (hash(i, 362) - 0.2) * o.rz * 0.9, y = o.heightAt(X, Z); if (y > fy) { fy = y; fx = X; fz = Z; } } fy -= 7;
    box(74, 20, 46, ST, fx, fy + 6, fz); for (let k = -5; k <= 5; k++) { box(4, 3, 2.4, ST, fx + k * 6.6, fy + 17.4, fz + 22); box(3, 3.4, 0.4, 0x1c1612, fx + k * 6.6 + 3.3, fy + 9, fz + 23.1, false); }
    box(30, 22, 24, STD, fx - 8, fy + 22, fz - 4); for (let k = -2; k <= 2; k++) box(3.4, 3, 3, STD, fx - 8 + k * 6.4, fy + 34, fz + 7); cyl(11, 13, 46, ST, fx + 36, fy + 16, fz + 12, 14); cyl(12.4, 11, 4, STD, fx + 36, fy + 40, fz + 12, 14); for (let k = 0; k < 8; k++) box(3, 3.4, 3, STD, fx + 36 + Math.cos(k * 0.785) * 11, fy + 43.4, fz + 12 + Math.sin(k * 0.785) * 11);
    flag(fx + 36, fy + 42, fz + 12, 20, 0xb5332a, undefined, 12); for (const [dx, dy] of [[-16, 26], [-6, 26], [4, 22], [-12, 18]]) add(new THREE.PlaneGeometry(2.4, 3.4), GLOW(0xffcf70), fx + dx, fy + dy, fz + 8.2, false);
    for (const k of [-24, -8, 10]) sph(1.6, GLOW(0xffd98a), fx + k, fy + 18.6, fz + 23.4, 1, 1, 1, false);
    // the town: plaster houses under tiled roofs on the slope toward the bay, a light at each
    const land = createFortsLand({ st, F: { ground: o.heightAt, VALLEY: SEA }, shade: m => m }), lights = [];
    for (let i = 0, n = 0; i < 260 && n < 30; i++) { const a = 0.35 + hash(i, 371) * 1.7, t = 0.5 + hash(i, 372) * 0.3, X = o.x + Math.cos(a) * t * o.rx, Z = o.z + Math.sin(a) * t * o.rz, y = o.heightAt(X, Z); if (y < SEA + 3 || y > SEA + 46 || Math.hypot(X - fx, Z - fz) < 62 || lights.some(q => Math.hypot(q[0] - X, q[2] - Z) < 15)) continue;
      const w = 10 + hash(i, 373) * 6, hh = 6.5 + hash(i, 374) * 4.5; land.house(X, Z, w, 8, hh, Math.atan2(-X, -Z) + (hash(i, 375) - 0.5) * 0.7, { style: 0, seed: i, wall: [0xf6efe0, 0xf0dcc0, 0xf4e4d4, 0xe8d4b4][i % 4], roof: [0xb5553a, 0xc0623f, 0xa3492f][i % 3] }); lights.push([X, y + hh * 0.55, Z]); n++; }
    land.buildings(par); const lp = new Float32Array(lights.length * 3); lights.forEach((q, i) => { const d = Math.hypot(q[0], q[2]); lp.set([q[0] - q[0] / d * 5.5, q[1], q[2] - q[2] / d * 5.5], i * 3); });
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); const pts = new THREE.Points(lg, new THREE.PointsMaterial({ color: 0xffd27a, size: 5, sizeAttenuation: true, fog: false, toneMapped: false })); pts.userData.keep = true; par.add(pts);
    // the jetty with two boats alongside
    const ja = 1.05, jx = o.x + Math.cos(ja) * o.rx * 1.02, jz = o.z + Math.sin(ja) * o.rz * 1.02, jd = [Math.cos(ja + 0.2), Math.sin(ja + 0.2)]; for (let k = 0; k < 9; k++) { box(5, 0.6, 5.2, 0x6a5038, jx + jd[0] * k * 5, SEA + 2.2, jz + jd[1] * k * 5).rotation.y = -ja; if (k % 2 === 0) for (const s of [-1, 1]) cyl(0.4, 0.4, 5, 0x4a3324, jx + jd[0] * k * 5 - jd[1] * s * 2.6, SEA + 0.6, jz + jd[1] * k * 5 + jd[0] * s * 2.6, 6); }
    for (const [k, s] of [[5, 1], [7, -1]]) { const bx = jx + jd[0] * k * 5 - jd[1] * s * 7, bz = jz + jd[1] * k * 5 + jd[0] * s * 7; box(13, 2.4, 4.4, 0x3a2a20, bx, SEA + 0.8, bz).rotation.y = -ja - 0.2; cyl(0.25, 0.3, 14, 0x3a2a20, bx, SEA + 8, bz, 6); sph(0.7, GLOW(0xffd98a), bx, SEA + 4.4, bz, 1, 1, 1, false); } }
  function lighthouse(o, a, h) { const { cyl, sph, add, GLOW, ADD } = h, X = o.x + Math.cos(a) * o.rx * 0.8, Z = o.z + Math.sin(a) * o.rz * 0.8, y = o.heightAt(X, Z) - 2;
    cyl(4.2, 6.4, 34, 0xf2ece0, X, y + 17, Z, 14); cyl(4.9, 5.3, 6, 0xb5332a, X, y + 13, Z, 14); cyl(4.4, 4.7, 5, 0xb5332a, X, y + 26, Z, 14); cyl(5.6, 5.6, 0.8, 0x3a3020, X, y + 34.4, Z, 14); cyl(3, 3, 5, GLOW(0xffe9a8), X, y + 37.3, Z, 10, false); add(new THREE.ConeGeometry(4, 4.4, 10), 0x3a3020, X, y + 42, Z);
    sph(13, ADD(0xffc060, 0.22), X, y + 37.3, Z, 1, 1, 1, false); const beam = add(new THREE.CylinderGeometry(1.2, 15, 260, 10, 1, true), ADD(0xffd890, 0.045), 0, 0, 0, false); beam.geometry.translate(0, -130, 0); beam.geometry.rotateZ(Math.PI / 2); const piv = new THREE.Group(); piv.position.set(X, y + 37.3, Z); piv.userData.keep = true; beam.parent.remove(beam); piv.add(beam); st.scene.add(piv); ticks.push(t => { piv.rotation.y = t * 0.5; }); }

  /* ================= the ships ================= */
  const planks = tex(512, 512, (c, w, h) => { c.fillStyle = '#e9e2d6'; c.fillRect(0, 0, w, h); const rows = 12, rh = h / rows;
    for (let r = 0; r < rows; r++) { let x = -hash(r, 401) * 160; while (x < w) { const pw = 210 + hash(r * 7 + x | 0, 402) * 190, l = 226 + hash(r * 3 + x | 0, 403) * 24 | 0; c.fillStyle = `rgb(${l},${l - 6},${l - 16})`; c.fillRect(x + 1, r * rh + 1.5, pw - 2, rh - 3);
        c.fillStyle = 'rgba(40,26,16,0.5)'; for (const nx of [6, pw - 8]) for (const ny of [0.3, 0.7]) c.fillRect(x + nx, r * rh + rh * ny, 2.4, 2.4); x += pw; } c.fillStyle = 'rgba(30,20,12,0.4)'; c.fillRect(0, r * rh, w, 2); c.fillStyle = 'rgba(255,245,225,0.18)'; c.fillRect(0, r * rh + 2, w, 1.5); }
    for (let i = 0; i < 130; i++) { const x = hash(i, 404) * w, l = 40 + hash(i, 405) * 220, g = c.createLinearGradient(0, hash(i, 406) * h, 0, hash(i, 406) * h + l); g.addColorStop(0, `rgba(${i % 3 ? '24,16,10' : '250,240,220'},0.2)`); g.addColorStop(1, 'rgba(24,16,10,0)'); c.fillStyle = g; c.fillRect(x, hash(i, 406) * h, 3 + hash(i, 407) * 9, l); } });
  planks.anisotropy = 4;
  const hullMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: planks, side: THREE.DoubleSide }); hullMat.userData.hooked = true;
  const deckMat = new THREE.MeshLambertMaterial({ color: 0xb08a5c, side: THREE.DoubleSide }); deckMat.userData.hooked = true;
  const WAVE = { flag: 'transformed += normal * sin(position.x * 1.6 + position.y * 0.6 - uT * 3.4) * 0.26 * uv.x;', hang: 'transformed += normal * sin(position.y * 1.3 + position.x * 0.5 - uT * 2.2) * 0.14 * (1.0 - uv.y);',
    sail: 'float sa = uv.x * 2.0 - 1.0; transformed.z += (sin(uT * 0.9 + position.y * 0.3) * 0.5 + sin(uT * 2.3 + position.x * 0.7) * 0.12) * (1.0 - sa * sa) * (0.35 + 0.65 * (1.0 - uv.y));' };
  function wave(mat, kind) { mat.userData.hooked = true; mat.onBeforeCompile = sh => { sh.uniforms.uT = time; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + WAVE[kind]); }; mat.customProgramCacheKey = () => 'pw-' + kind; return mat; }
  function cloth(root) { root.traverse(m => { const mt = m.isMesh && m.material; if (!mt || mt.userData.hooked || mt.side !== THREE.DoubleSide || mt.alphaTest || mt.vertexColors) return;
      if (mt.isMeshBasicMaterial && (mt.map || mt.userData.bunting)) { wave(mt, 'hang'); mt.needsUpdate = true; } else if (mt.isMeshLambertMaterial && !mt.map) { wave(mt, 'flag'); mt.needsUpdate = true; } }); }
  // canvas with seams, reef bands, patches and stains under the stripes
  const sailTex = stripe => tex(512, 512, (c, w, h) => { c.fillStyle = '#efdcb0'; c.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(${i % 2 ? '120,90,50' : '255,250,230'},0.07)`; c.beginPath(); c.ellipse(hash(i, 411) * w, hash(i, 412) * h, 30 + hash(i, 413) * 70, 20 + hash(i, 414) * 60, 0, 0, 7); c.fill(); }
    c.globalAlpha = 0.9; c.fillStyle = stripe; for (const x of [0.2, 0.5, 0.8]) c.fillRect(w * x - 26, 0, 52, h); c.globalAlpha = 1;
    c.strokeStyle = 'rgba(80,54,28,0.4)'; c.lineWidth = 2; for (let x = 0; x <= w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (const y of [0.3, 0.52]) { c.fillStyle = 'rgba(80,54,28,0.25)'; c.fillRect(0, h * y, w, 7); c.fillStyle = 'rgba(60,40,20,0.6)'; for (let x = 16; x < w; x += 32) c.fillRect(x, h * y + 4, 2.4, 16); }
    for (let i = 0; i < 3; i++) { const x = hash(i, 415) * (w - 80), y = hash(i, 416) * (h - 80), pw = 30 + hash(i, 417) * 40, ph = 26 + hash(i, 418) * 36; c.fillStyle = ['#e2cc9c', '#e9d6aa', '#dcc592'][i % 3]; c.fillRect(x, y, pw, ph); c.setLineDash([5, 4]); c.strokeStyle = 'rgba(70,46,24,0.6)'; c.lineWidth = 1.6; c.strokeRect(x + 2, y + 2, pw - 4, ph - 4); c.setLineDash([]); }
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(90,60,40,0.16)'); g.addColorStop(0.2, 'rgba(90,60,40,0)'); g.addColorStop(0.85, 'rgba(90,60,40,0)'); g.addColorStop(1, 'rgba(70,50,36,0.3)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const sails = new Map(), sailMat = t => { if (!sails.has(t)) sails.set(t, wave(new THREE.MeshLambertMaterial({ map: t, emissiveMap: t, emissive: 0xffc890, emissiveIntensity: 0.56, side: THREE.DoubleSide }), 'sail')); return sails.get(t); };

  /* ---- the crew ---- */
  const manGeo = (() => { const W = [1, 1, 1], BR = [0.2, 0.17, 0.2], SK = [0.62, 0.42, 0.30], G = Geo(), cy = (r0, r1, h) => new THREE.CylinderGeometry(r0, r1, h, 7);
    const parts = [[new THREE.BoxGeometry(0.19, 0.82, 0.24), [-0.13, 0.41, 0], BR], [new THREE.BoxGeometry(0.19, 0.82, 0.24), [0.13, 0.41, 0], BR], [cy(0.27, 0.22, 0.66), [0, 1.13, 0], W], [new THREE.BoxGeometry(0.5, 0.1, 0.3), [0, 0.84, 0], [0.7, 0.12, 0.1]],
      [cy(0.075, 0.065, 0.62), [-0.34, 1.12, 0], W, 0.16], [cy(0.075, 0.065, 0.62), [0.34, 1.12, 0], W, -0.16], [new THREE.SphereGeometry(0.075, 6, 4), [-0.4, 0.8, 0], SK], [new THREE.SphereGeometry(0.075, 6, 4), [0.4, 0.8, 0], SK],
      [new THREE.SphereGeometry(0.19, 9, 7), [0, 1.66, 0], SK], [new THREE.SphereGeometry(0.2, 9, 4, 0, 6.3, 0, 1.25), [0, 1.69, 0], [0.7, 0.12, 0.1]]];
    for (const [g0, at, c, rz] of parts) { if (rz) g0.rotateZ(rz); const g = g0.toNonIndexed(), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) G.v([p.getX(i) + at[0], p.getY(i) + at[1], p.getZ(i) + at[2]], c, null, [n.getX(i), n.getY(i), n.getZ(i)]); } return G.geo(); })();
  const SHIRTS = [0xf0e6d2, 0xe8b0a0, 0xa8c4e0, 0xe6d2a0, 0xc0d8b0, 0xf4eee2];        // light tints: the colour multiplies the whole figure
  function crew(par, max = 20) { const mesh = new THREE.InstancedMesh(manGeo, new THREE.MeshLambertMaterial({ vertexColors: true }), max); mesh.frustumCulled = false; mesh.count = 0; par.add(mesh); let men = [];
    const api = {
      place(list) { men = list.slice(0, max).map((q, i) => ({ s: 1.3, walk: 0.5, ...q, duck: 0, fly: 0, gone: false, late: false, ph: i * 1.7 })); mesh.count = men.length; men.forEach((q, i) => mesh.setColorAt(i, C.set(q.shirt != null ? q.shirt : SHIRTS[i % SHIRTS.length]))); if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; },
      show(isUp) { for (const q of men) { if (!isUp(q.piece)) { if (!q.gone && !q.fly) q.late = true; } else if (q.gone && !q.fly) { q.gone = false; q.late = false; } } },      // one down goes at the next tick, unless knock() sends him flying first
      knock(piece) { for (const q of men) { if (q.gone) continue; if (q.piece === piece) { q.fly = 0.001; q.late = false; q.vx = (Math.random() - 0.5) * 7; q.vz = 3 + Math.random() * 5; } else q.duck = 2 + Math.random() * 0.9; } },
      tick(t, dt) { men.forEach((q, i) => { let x = q.x, y = q.y, z = q.z, sy = 1, s = q.s, rz = 0;
          if (q.fly) { q.fly += dt; const u = q.fly; x += q.vx * u; z += q.vz * u; y += 8 * u - 9 * u * u; rz = u * 5; if (u > 1.7) { q.fly = 0; q.gone = true; } }
          else if (q.late) { q.late = false; q.gone = true; s = 0; } else if (q.gone) s = 0;
          else if (q.duck > 0) { q.duck -= dt; sy = 0.45; } else { x += Math.sin(t * 0.3 + q.ph) * q.walk; sy = 1 + Math.sin(t * 2 + q.ph) * 0.03; }
          M.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, q.ry != null ? q.ry : q.ph, rz)), Sc.set(s, s * sy, s)); mesh.setMatrixAt(i, M); }); mesh.instanceMatrix.needsUpdate = true; },
    }; ticks.push((t, dt) => api.tick(t, dt)); return api; }

  return { sky, island, isles, palm, palmsOn, palms, port, lighthouse, hullMat, deckMat, sailTex, sailMat, cloth, crew, ticks,
    tick(t, dt) { time.value = t; for (const f of ticks) f(t, dt); } };
}
