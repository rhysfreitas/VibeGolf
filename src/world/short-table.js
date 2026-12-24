// The short-game turntable on the Practice Ground campus (global THREE; claude/brief-short-game.md, the blockout of
// 2 December 2026). Built by practice-ground.js into its root, at the table's centre. The rules are pure in
// src/short/table.js; this draws them.
//
//   const tab = createShortTable({ root, coarse, glsl, lmap, lbox, uOff });
//   tab.pose(ang, shape)        the table's angle (deg, clockwise from above) and the green's shape (or a blend)
//   tab.height(x, z)            the ground over the campus at a spot in the table-centred frame (null off it)
//   tab.surface(x, z)           what it plays as (physics names), null off it
//   tab.setActive(i)            the hole in play gets the full flagstick; the others keep knee-high practice pins
//   tab.setRing(ring | null)    the landing ring ({ u, w, r } in the table's frame), or none
//   tab.facePins(x, z)          the pennants turn to stay readable from where you stand
//
// The look (blockout): the turf in one mesh painted by surface (bentgrass on the green, a darker collar, a striped
// apron, short run-off, longer rough, sand, the pot's stacked-sod wall), lit by the campus's own floodlight map; a slim
// brushed frame flush with the ground and a dark seam where the table meets it. The machinery is heard, not seen.
import * as T from '../short/table.js';

export function createShortTable({ root, coarse = false, glsl = '', lmap = null, lbox = null, uOff = null }) {
  const group = new THREE.Group(); group.position.set(T.SITE.x, 0, T.SITE.z); group.userData.keep = true; root.add(group);
  const disc = new THREE.Group(); group.add(disc);                   // everything that turns
  let ang = 0, shape = T.namedShape('tour'), look = { ang, shape };

  /* ---------- the turf: a fine grid over the table, its corners folded onto the frame ---------- */
  const STEP = coarse ? 0.42 : 0.3, RIN = T.R - T.FRAME, N0 = Math.ceil(2 * RIN / STEP);
  const geo = new THREE.PlaneGeometry(N0 * STEP, N0 * STEP, N0, N0); geo.rotateX(-Math.PI / 2);
  // each bunker has its own fine round patch over the grid (which is sunk under it), so a steep face is a smooth curve
  const NG = geo.attributes.position.count, PATCH = [];
  {
    const KS = [0, 0.15, 0.3, 0.45, 0.58, 0.68, 0.74, 0.79, 0.83, 0.87, 0.9, 0.93, 0.955, 0.98, 1, 1.02, 1.05, 1.1, 1.17, 1.25], SEG = coarse ? 56 : 84, g = geo;
    const P = Array.from(g.attributes.position.array), I = Array.from(g.index.array);
    for (const B of T.BUNKERS) {
      const c = Math.cos(B.rot * Math.PI / 180), sn = Math.sin(B.rot * Math.PI / 180), o = P.length / 3;
      for (const k of KS) for (let j = 0; j < SEG; j++) { const a = j / SEG * Math.PI * 2, x = Math.cos(a) * k * B.rx, y = Math.sin(a) * k * B.rw, u = B.u + x * c - y * sn, w = B.w + x * sn + y * c; P.push(u, 0, w); PATCH.push([u, w]); }
      for (let i = 0; i < KS.length - 1; i++) for (let j = 0; j < SEG; j++) { const a = o + i * SEG + j, b = o + i * SEG + (j + 1) % SEG; I.push(a, b, a + SEG, b, b + SEG, a + SEG); }
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length), 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); geo.setIndex(I);
  }
  const sunk = (u, w) => T.BUNKERS.some(B => { const c = Math.cos(B.rot * Math.PI / 180), sn = Math.sin(B.rot * Math.PI / 180), du = u - B.u, dw = w - B.w; return Math.hypot((du * c + dw * sn) / B.rx, (-du * sn + dw * c) / B.rw) < 1.1; });
  const pos = geo.attributes.position, N = pos.count;
  const U = new Float32Array(N), W = new Float32Array(N), base = new Float32Array(N), gk = new Float32Array(N), sh = new Float32Array(N);
  const paintA = new Float32Array(N * 4), paintB = new Float32Array(N * 4);
  const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // art pass 1: vertices near a bunker's rim are moved onto rings round it (in the bunker's own frame), so a wall curves
  // with the outline instead of stepping on the 0.3 m grid (the pot's sod wall was jagged close up). Drawing only: the
  // ball plays on table.js's ground.
  const RINGS = [0.55, 0.64, 0.72, 0.79, 0.86, 0.93, 1.0, 1.07, 1.15, 1.25];
  const snapBunker = (u, w) => {
    for (const B of T.BUNKERS) {
      const r = B.rot * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), du = u - B.u, dw = w - B.w;
      const a = (du * c + dw * s) / B.rx, b = (-du * s + dw * c) / B.rw, k = Math.hypot(a, b);
      if (k < 0.5 || k > 1.3) continue;
      let best = RINGS[0]; for (const q of RINGS) if (Math.abs(q - k) < Math.abs(best - k)) best = q;
      const f = best / k, a2 = a * f * B.rx, b2 = b * f * B.rw;
      return [B.u + a2 * c - b2 * s, B.w + a2 * s + b2 * c];
    }
    return [u, w];
  };
  const rake = new Float32Array(N * 2);   // the rake lines: across each bunker's long axis (metres), and how much
  for (let i = 0; i < N; i++) {
    let u = pos.getX(i), w = pos.getZ(i); const r = Math.hypot(u, w);
    if (i >= NG) [u, w] = PATCH[i - NG]; else if (r > RIN) { u *= RIN / r; w *= RIN / r; }
    else [u, w] = snapBunker(u, w);
    U[i] = u; W[i] = w; pos.setX(i, u); pos.setZ(i, w);
    const e = T.greenEdge(u, w);
    base[i] = T.surroundY(u, w) - T.bunkerDip(u, w) + (i >= NG ? 0.004 : sunk(u, w) ? -0.3 : 0);
    gk[i] = e < -T.COLLAR - 0.6 ? 0 : sstep(-T.COLLAR - 0.6, 0, e);
    // paint: A = green, collar, sand, rough · B = run-off, apron, pot wall (sod), -
    const s = T.surfaceLocal(u, w), B = T.bunkerAt(u, w);
    paintA.set([s === 'green' ? 1 : 0, s === 'fringe' ? 1 : 0, s === 'sand' ? 1 : 0, s === 'rough' ? 1 : 0], i * 4);
    paintB.set([s === 'runoff' ? 1 : 0, s === 'apron' ? 1 : 0, B && B.id === 'pot' ? 1 : 0, 0], i * 4);
    if (B) { const rr = B.rot * Math.PI / 180, long = B.rx >= B.rw; rake[i * 2] = long ? -(u - B.u) * Math.sin(rr) + (w - B.w) * Math.cos(rr) : (u - B.u) * Math.cos(rr) + (w - B.w) * Math.sin(rr); rake[i * 2 + 1] = B.lip ? 0.4 : 1; }
  }
  geo.setAttribute('aRake', new THREE.BufferAttribute(rake, 2));
  geo.setAttribute('aPA', new THREE.BufferAttribute(paintA, 4)); geo.setAttribute('aPB', new THREE.BufferAttribute(paintB, 4));
  const turf = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, envMapIntensity: 0.25 });
  turf.onBeforeCompile = shd => {
    Object.assign(shd.uniforms, { uLmap: { value: lmap }, uLbox: { value: lbox }, uOff: uOff || { value: new THREE.Vector2() } });
    shd.vertexShader = shd.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aPA, aPB; attribute vec2 aRake; varying vec4 vPA, vPB; varying vec2 vLoc, vRake; varying vec3 vWN, vWPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPA = aPA; vPB = aPB; vRake = aRake; vLoc = position.xz; vWN = normalize((modelMatrix * vec4(normal, 0.0)).xyz);')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shd.fragmentShader = shd.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vPA, vPB; varying vec2 vLoc, vRake; varying vec3 vWN, vWPos; uniform sampler2D uLmap; uniform vec4 uLbox; uniform vec2 uOff;
      ${glsl}`)
      .replace('#include <map_fragment>', `
      vec2 p = vLoc;
      float camD = length(vViewPosition), nearF = 1.0 - smoothstep(4.0, 18.0, camD), farF = smoothstep(40.0, 120.0, camD);
      float fine = fb(p * 6.0), mot = vn(p * 0.7), grain = mix(0.5, vn(p * 38.0) * 0.6 + vn(p * 83.0) * 0.4, nearF);
      // art pass 1 (Rhys's pick: match the drills green), each surface a step apart so they read from the spots.
      // The green: the drills green's tour bentgrass, double cut on both diagonals in 0.56 m passes; the check carries
      // out to the far spots (a real green's mowing reads from the fairway), fading to an even sheen past ~100 m
      float ua = (p.x + p.y) * 0.7071, ub = (p.x - p.y) * 0.7071;
      float sa = smoothstep(-0.35, 0.35, sin(ua * 5.61)), sb = smoothstep(-0.35, 0.35, sin(ub * 5.61 + 1.1));
      vec3 gr = mix(lin(vec3(0.270, 0.435, 0.198)), lin(vec3(0.321, 0.500, 0.235)), mix(abs(sa - sb), 0.5, farF) * 0.8) * (0.95 + 0.07 * fine + 0.04 * mot) * (0.93 + 0.14 * grain);
      vec3 col = lin(vec3(0.17, 0.32, 0.125)) * (0.86 + 0.2 * fine) * (0.86 + 0.28 * mix(0.5, vn(p * 29.0), nearF));  // the collar
      // the apron mown in 4.5 m passes across the table (they turn with it); the run-off cut short in one direction
      float stp = smoothstep(-0.55, 0.55, sin(p.y * 0.698 + 0.4));
      vec3 ap = mix(lin(vec3(0.2, 0.36, 0.145)), lin(vec3(0.251, 0.392, 0.179)), stp) * (0.9 + 0.14 * fine) * (0.86 + 0.26 * grain);
      float rs = smoothstep(-0.6, 0.6, sin(p.x * 0.9));
      vec3 ro = mix(lin(vec3(0.233, 0.374, 0.166)), lin(vec3(0.279, 0.435, 0.202)), rs * 0.6) * (0.92 + 0.12 * fine) * (0.9 + 0.2 * grain);
      // the rough: longer, clumped and darker, a touch bluer
      float clump = fb(p * 0.9) * 0.6 + fb(p * 2.7) * 0.4;
      vec3 rg = lin(vec3(0.12, 0.215, 0.095)) * (0.62 + 0.62 * clump) * (0.8 + 0.4 * mix(0.5, vn(p * 41.0) * 0.6 + vn(p * 97.0) * 0.4, nearF));
      // the sand: white, raked in lines 0.25 m apart across the long axis (smoother on the flashed face), soft far off
      // the outline and the lines are worked out here, a pixel at a time: between the grid's points they streaked
      float sandK = 0.0, rkX = 0.0, rkA = 0.0, potK = 0.0;
      ${T.BUNKERS.map(B => { const r = B.rot * Math.PI / 180, f = x => x.toFixed(4), long = B.rx >= B.rw; return `{ vec2 d = vLoc - vec2(${f(B.u)}, ${f(B.w)}), e = vec2(d.x * ${f(Math.cos(r))} + d.y * ${f(Math.sin(r))}, -d.x * ${f(Math.sin(r))} + d.y * ${f(Math.cos(r))}); float k = length(e / vec2(${f(B.rx)}, ${f(B.rw)})) + (vn(vLoc * 2.3) - 0.5) * 0.035, in1 = 1.0 - smoothstep(0.985, 1.015, k); sandK = max(sandK, ${B.id === 'pot' ? '1.0 - smoothstep(0.75, 0.79, k)' : 'in1'}); ${B.id === 'pot' ? 'potK = in1;' : ''} if (k < 1.2) { rkX = ${long ? 'e.y' : 'e.x'}; rkA = ${B.lip ? '0.4' : '1.0'} * (1.0 - smoothstep(0.78, 0.96, k)); } }`; }).join('\n      ')}
      float rk = smoothstep(-0.2, 0.9, sin(rkX * 25.13 + 0.5 * vn(vLoc * 3.0))) * rkA * (1.0 - smoothstep(10.0, 30.0, camD));
      vec3 sd = lin(vec3(0.88, 0.85, 0.76)) * (0.92 + 0.08 * fine + 0.05 * vn(p * 7.0)) * (1.0 - 0.1 * rk);
      // the pot's wall: stacked sods 0.12 m a layer, dark bands of soil between them, where the ground is steep
      float steep = 1.0 - smoothstep(0.45, 0.8, vWN.y);
      float lay = fract(vWPos.y * 8.33);
      vec3 sod = mix(lin(vec3(0.15, 0.115, 0.07)), lin(vec3(0.15, 0.27, 0.1)), smoothstep(0.35, 0.5, lay)) * (0.82 + 0.22 * fine);
      col = mix(col, ap, vPB.y); col = mix(col, ro, vPB.x); col = mix(col, rg, vPA.w); col = mix(col, gr, vPA.x);
      col = mix(col, sd, sandK * (1.0 - steep * 0.85 * potK));
      col = mix(col, sod, potK * steep);
      // raking: a slope facing west catches a little more light, so a few per cent of fall reads on the green
      float rake = vWN.x * 0.8 + vWN.z * 0.25;
      col *= mix(1.0, clamp(1.0 + 8.0 * rake - 2.0 * (1.0 - vWN.y), 0.55, 1.6), vPA.x);
      // the campus floods' pools and the street lamps' warm light, as on the ground round it
      vec2 q = vWPos.xz + uOff, lu = (q - uLbox.xy) / uLbox.zw;
      vec4 lm = texture2D(uLmap, lu);
      col *= max(clamp(lm.r * 1.25, 0.0, 1.25) - 0.17, 0.0) * vec3(0.86, 0.82, 0.74) + vec3(0.44, 0.48, 0.60) + vec3(1.0, 0.66, 0.36) * min(lm.g * 1.25, 1.0) * 0.9;
      diffuseColor.rgb = col;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, 0.72, vPB.x); roughnessFactor = mix(roughnessFactor, 0.8, vPA.x); roughnessFactor = mix(roughnessFactor, 1.0, vPA.w);`);
  };
  const turfMesh = new THREE.Mesh(geo, turf); turfMesh.receiveShadow = true; disc.add(turfMesh);

  /* ---------- the frame: slim brushed aluminium, flush, and a dark seam where the table meets the campus ---------- */
  const brush = (() => {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 16; const g = cv.getContext('2d');
    let sd = 91; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#b9c0c5'; g.fillRect(0, 0, 512, 16);
    for (let i = 0; i < 700; i++) { g.fillStyle = R() < 0.5 ? 'rgba(80,88,95,0.22)' : 'rgba(255,255,255,0.25)'; g.fillRect(R() * 512, R() * 16, 20 + R() * 120, 1); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.repeat.set(24, 1); return t;
  })();
  const ringGeo = (r0, r1, y, n = 256) => { const g = new THREE.RingGeometry(r0, r1, n, 1); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; };
  // art pass 1 (match the drills green): a satin brushed frame (it was a bright ring from the spots), a dark shadow gap
  // where the turf meets it, and a soft warm LED line set into its outer edge
  const frame = new THREE.Mesh(ringGeo(RIN + 0.035, T.R - 0.045, 0.006), new THREE.MeshStandardMaterial({ color: 0x9aa2a8, map: brush, metalness: 0.5, roughness: 0.5 }));
  frame.receiveShadow = true; disc.add(frame);
  const gapRing = new THREE.Mesh(ringGeo(RIN - 0.02, RIN + 0.035, 0.004), new THREE.MeshBasicMaterial({ color: 0x060708 }));
  const ledRing = new THREE.Mesh(ringGeo(T.R - 0.045, T.R - 0.015, 0.007), new THREE.MeshBasicMaterial({ color: 0xc9b48c, toneMapped: false }));
  disc.add(gapRing, ledRing);
  const seam = new THREE.Mesh(ringGeo(T.R - 0.015, T.R + 0.035, 0.002), new THREE.MeshBasicMaterial({ color: 0x050607 }));
  group.add(seam);

  /* ---------- the lit panel by the table naming the look (Rhys's pick), as the drills green's does ---------- */
  const PANEL = { x: 13.5, z: 16.5 };          // just outside the frame, front right as you look from the spots
  const panelCv = document.createElement('canvas'); panelCv.width = 512; panelCv.height = 160;
  const panelTex = new THREE.CanvasTexture(panelCv); panelTex.encoding = THREE.sRGBEncoding;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.75), new THREE.MeshBasicMaterial({ map: panelTex, toneMapped: false }));
  const panelYaw = Math.atan2(-PANEL.x, 60 - PANEL.z);
  panel.position.set(PANEL.x, 1.35, PANEL.z); panel.rotation.y = panelYaw; group.add(panel);
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.85, 0.08), new THREE.MeshStandardMaterial({ color: 0x1d2328, metalness: 0.5, roughness: 0.5 }));
  back.position.set(PANEL.x - Math.sin(panelYaw) * 0.05, 1.35, PANEL.z - Math.cos(panelYaw) * 0.05); back.rotation.y = panelYaw; back.castShadow = true; group.add(back);
  const panelPost = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, 0.12), new THREE.MeshStandardMaterial({ color: 0x2f353b, metalness: 0.6 }));
  panelPost.position.set(PANEL.x - Math.sin(panelYaw) * 0.1, 0.5, PANEL.z - Math.cos(panelYaw) * 0.1); group.add(panelPost);
  let panelKey = '';
  function drawPanel() {
    const S = shape.blend ? shape.blend[1] : shape, turn = Math.round(T.wrap(ang) / 5) * 5 % 360;
    const key = `${S.id}|${S.seed}|${S.severity}|${turn}`; if (key === panelKey) return; panelKey = key;
    const g = panelCv.getContext('2d');
    g.fillStyle = '#0a1217'; g.fillRect(0, 0, 512, 160); g.strokeStyle = '#2f7fa8'; g.lineWidth = 4; g.strokeRect(4, 4, 504, 152);
    g.fillStyle = '#7fd3ff'; g.font = '600 26px "Saira Semi Condensed", sans-serif'; g.fillText('TURNTABLE', 22, 42);
    g.fillStyle = '#f2f6f8'; g.font = '700 54px "Saira Semi Condensed", sans-serif';
    g.fillText(S.id === 'shuffle' ? `SHUFFLE ${S.seed}` : S.name.toUpperCase(), 22, 104);
    g.fillStyle = '#9fb3bd'; g.font = '500 26px "Saira Semi Condensed", sans-serif';
    g.fillText(`TURNED ${turn}° · ${T.SEVERITY[S.severity].name.toUpperCase()}`, 22, 140);
    panelTex.needsUpdate = true;
  }

  /* ---------- the holes: white liners, dark cups, knee-high practice pins and one full flagstick ---------- */
  const NC = T.HOLES.length, mq = new THREE.Matrix4(), q0 = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
  const holes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.054, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x050805 }), NC);
  const liners = new THREE.InstancedMesh(new THREE.RingGeometry(0.054, 0.062, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe8ece6, toneMapped: false }), NC);
  holes.renderOrder = liners.renderOrder = 1; disc.add(holes, liners);
  const STICK = 0.6;
  const sticks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0055, 0.0055, STICK, 6).translate(0, STICK / 2, 0), new THREE.MeshStandardMaterial({ color: 0xf2f0e8, roughness: 0.45 }), NC);
  const pg = new THREE.BufferGeometry(), Tp = STICK - 0.004, L = 0.2, Hh = 0.12, pv = [];
  const P = (k, f) => [k * L, Tp - Hh / 2 + f * (Hh / 2) * (1 - k), 0.022 * Math.sin(k * Math.PI * 1.6)];
  for (let k = 0; k < 4; k++) { const u0 = k / 4, u1 = (k + 1) / 4; pv.push(...P(u0, 1), ...P(u0, -1), ...P(u1, -1), ...P(u0, 1), ...P(u1, -1), ...P(u1, 1)); }
  pg.setAttribute('position', new THREE.Float32BufferAttribute(pv, 3)); pg.computeVertexNormals();
  const pennants = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ color: 0xf4f3ee, side: THREE.DoubleSide, roughness: 0.85 }), NC);
  disc.add(sticks, pennants);
  // the full flagstick (Rhys's pick: it reads from 75-100 yd): 2.13 m, a yellow flag with a ripple
  const flagstick = new THREE.Group(); disc.add(flagstick);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 2.13, 8).translate(0, 1.065, 0), new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.5 }));
  const fgeo = new THREE.PlaneGeometry(0.5, 0.36, 10, 4); fgeo.translate(0.25, 0, 0);
  const flag = new THREE.Mesh(fgeo, new THREE.MeshStandardMaterial({ color: 0xf2c81e, roughness: 0.75, side: THREE.DoubleSide, emissive: new THREE.Color(0xf2c81e), emissiveIntensity: 0.35 }));
  flag.position.y = 1.93; flagstick.add(pole, flag);
  const flagBase = Float32Array.from(fgeo.attributes.position.array);
  pole.castShadow = flag.castShadow = true;
  let active = 0, eye = [0, 40];
  const pinY = new Float32Array(NC);
  const qf = new THREE.Quaternion(), yAx = new THREE.Vector3(0, 1, 0);
  function placePins() {
    T.HOLES.forEach((h, i) => {
      const g = T.groundLocal(h.u, h.w, shape), y = g + 0.003;
      holes.setMatrixAt(i, mq.compose(v.set(h.u, y + 0.001, h.w), q0, one));
      liners.setMatrixAt(i, mq.compose(v.set(h.u, y, h.w), q0, one));
      pinY[i] = g - 0.02;
      sticks.setMatrixAt(i, mq.compose(v.set(h.u, pinY[i], h.w), q0, i === active ? new THREE.Vector3(0, 0, 0) : one));
    });
    holes.instanceMatrix.needsUpdate = liners.instanceMatrix.needsUpdate = sticks.instanceMatrix.needsUpdate = true;
    const h = T.HOLES[active]; flagstick.position.set(h.u, pinY[active], h.w);
    facePennants();
  }
  // the pennants turn to stay at an angle to the camera, never edge-on (eye in the page's frame; the table turns)
  function facePennants() {
    const [eu, ew] = T.toLocal(eye[0], eye[1], ang);
    T.HOLES.forEach((h, i) => {
      const yaw = Math.atan2(eu - h.u, ew - h.w) + (i % 2 ? 0.55 : -0.55);
      qf.setFromAxisAngle(yAx, yaw);
      pennants.setMatrixAt(i, mq.compose(v.set(h.u, pinY[i], h.w), qf, i === active ? new THREE.Vector3(0, 0, 0) : one));
    });
    pennants.instanceMatrix.needsUpdate = true;
    flag.rotation.y = Math.atan2(eu - T.HOLES[active].u, ew - T.HOLES[active].w) - Math.PI / 2 + 0.6;
  }

  /* ---------- the landing ring: draped on the green, lit ---------- */
  const NR = 96, rg = new THREE.BufferGeometry(), rp = new Float32Array((NR + 1) * 6), ri = [];
  for (let k = 0; k < NR; k++) { const a = k * 2; ri.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setIndex(ri);
  const ringMesh = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0x8fdcff, toneMapped: false, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
  ringMesh.renderOrder = 2; ringMesh.visible = false; ringMesh.frustumCulled = false; disc.add(ringMesh);
  const fillGeo = new THREE.BufferGeometry(), fp = new Float32Array((NR + 2) * 3), fi = [];
  for (let k = 0; k < NR; k++) fi.push(0, k + 1, k + 2);
  fillGeo.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fillGeo.setIndex(fi);
  const fillMesh = new THREE.Mesh(fillGeo, new THREE.MeshBasicMaterial({ color: 0x8fdcff, toneMapped: false, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }));
  fillMesh.renderOrder = 2; fillMesh.visible = false; fillMesh.frustumCulled = false; disc.add(fillMesh);
  let ring = null;
  function drapeRing() {
    if (!ring) { ringMesh.visible = fillMesh.visible = false; return; }
    const y = (u, w) => T.groundLocal(u, w, shape) + 0.025;
    fp.set([ring.u, y(ring.u, ring.w), ring.w], 0);
    for (let k = 0; k <= NR; k++) {
      const a = k / NR * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), band = Math.max(0.12, ring.r * 0.09), r0 = ring.r - band, r1 = ring.r + 0.03;
      const u0 = ring.u + c * r0, w0 = ring.w + s * r0, u1 = ring.u + c * r1, w1 = ring.w + s * r1;
      rp.set([u0, y(u0, w0), w0, u1, y(u1, w1), w1], k * 6);
      if (k < NR + 1) { const uf = ring.u + c * ring.r, wf = ring.w + s * ring.r; fp.set([uf, y(uf, wf) - 0.005, wf], (k + 1) * 3); }
    }
    rg.attributes.position.needsUpdate = fillGeo.attributes.position.needsUpdate = true;
    ringMesh.visible = fillMesh.visible = true;
  }

  /* ---------- reshaping: the shape's heights per vertex, a two-shape blend between them while it moves ---------- */
  const cache = new Map();                    // shape -> its heights on the green's vertices
  const shapeH = S => {
    if (cache.has(S)) return cache.get(S);
    const a = new Float32Array(N);
    for (let i = 0; i < N; i++) a[i] = gk[i] > 0 ? T.GREEN_Y + T.shapeAt(U[i], W[i], S) : 0;
    if (cache.size > 6) cache.delete(cache.keys().next().value);
    cache.set(S, a); return a;
  };
  let meshKey = null, frameN = 0;
  function applyHeights(S) {
    let A, B, k = 1;
    if (S.blend) [A, B, k] = S.blend; else A = B = S;
    const key = A === B ? A : null;
    if (key && meshKey === key) return false;
    const hA = shapeH(A), hB = shapeH(B);
    for (let i = 0; i < N; i++) { const gH = hA[i] + (hB[i] - hA[i]) * k; pos.setY(i, base[i] * (1 - gk[i]) + gH * gk[i]); }
    pos.needsUpdate = true;
    meshKey = key;
    return true;
  }
  function pose(a, S) {
    const changed = applyHeights(S);
    ang = a; shape = S; look = { ang, shape };
    disc.rotation.y = -a * Math.PI / 180;
    if (changed && (!S.blend || frameN++ % 2 === 0 || S.blend[2] >= 1)) { geo.computeVertexNormals(); placePins(); drapeRing(); }
    else if (changed) { placePins(); }
    facePennants(); drawPanel();
  }
  if (document.fonts) document.fonts.ready.then(() => { panelKey = ''; drawPanel(); });
  pose(0, shape); geo.computeVertexNormals(); geo.computeBoundingSphere(); placePins();

  return {
    group, pose,
    get look() { return look; },
    height(x, z) { return T.groundAt(x, z, look); },
    surface(x, z) { const s = T.surfaceAt(x, z, look); return s ? T.PHYS[s] : null; },
    setActive(i) { active = i; placePins(); },
    setRing(r) { ring = r; drapeRing(); },
    facePins(x, z) { if (Math.abs(x - eye[0]) + Math.abs(z - eye[1]) < 0.05) return; eye = [x, z]; facePennants(); },
    // the flag stirs a little (the page's clock)
    tick(clock) {
      const p = fgeo.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = flagBase[i * 3], y = flagBase[i * 3 + 1]; p.setZ(i, Math.sin(clock * 3 + x * 9) * 0.03 * (x / 0.5)); p.setY(i, y - 0.04 * (x / 0.5) ** 2); }
      p.needsUpdate = true;
    },
  };
}
