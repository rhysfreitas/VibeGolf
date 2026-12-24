// The putting course on the Practice Ground campus (global THREE; claude/brief-putting-course.md, the blockout): 18
// holes of putting over Peaks and Troughs, sunk in a hollow west of the tee line. Built by practice-ground.js into
// its root, in campus metres; the ground is src/putting/course-ground.js (the same heights the ball rolls on).
//
//   const pc = createPuttingCourse({ root, glsl, lmap, uOff, coarse });
//   pc.setActive(n)            the cup in play (1-18): its pennant yellow, the rest white
//   pc.setStarts(list, k)      the routing's start markers ([[x, z], ...], campus metres) and the one in play (index)
//   pc.facePins(x, z)          turn the pennants to face a spot (scene metres; the page passes the camera's)
//   pc.setDetail(fine)         the fine ground (built on first use) at the course's station, a 2 m one elsewhere
//   pc.BOX                     the ground's box: the campus ground leaves it to this mesh
//
// Blockout look (the art pass comes later): bentgrass on the putting surface in a diagonal double cut, a darker
// collar, the run-off a shade lighter, longer grass on the banks, the paths and the floods' pools from the campus's
// light map, the burn with stone edges and two timber footbridges, and a knee-high pin in every cup.
import { courseGround, BURN } from '../putting/course-ground.js';
import { CUPS } from '../putting/course-holes.js';

export function createPuttingCourse({ root, glsl = '', lmap = null, lbox = null, uOff = { value: new THREE.Vector2() }, coarse = false }) {
  const CG = courseGround(), F = CG.FIELD;
  const group = new THREE.Group(); group.userData.keep = true; root.add(group);

  /* ---------- the ground: a grid over the box, heights and normals from the ground itself ---------- */
  // two of them: a fine one (0.5 m; 0.75 on coarse devices) built when the page stands on the course, and a 2 m one the
  // other stations see from afar (setDetail; the fine one is 200k triangles the range's tee view doesn't need)
  function gridGeo(STEP) {
    const W = F.x1 - F.x0, D = F.z1 - F.z0, NX = Math.round(W / STEP), NZ = Math.round(D / STEP);
    const geo = new THREE.PlaneGeometry(W, D, NX, NZ); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, N = pos.count, nrm = new Float32Array(N * 3), edge = new Float32Array(N), wet = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const x = pos.getX(i) + F.x0 + W / 2, z = pos.getZ(i) + F.z0 + D / 2, y = CG.heightAt(x, z), e = 0.25;
      pos.setXYZ(i, x, y, z);
      const gx = (CG.heightAt(x + e, z) - CG.heightAt(x - e, z)) / (2 * e), gz = (CG.heightAt(x, z + e) - CG.heightAt(x, z - e)) / (2 * e), l = Math.hypot(gx, 1, gz);
      nrm.set([-gx / l, 1 / l, -gz / l], i * 3);
      edge[i] = CG.edgeAt(x, z);
      const b = edge[i] < F.bank[0] ? CG.burnAt(x, z) : null;
      wet[i] = b ? b.d : 99;
    }
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    geo.setAttribute('aEdge', new THREE.BufferAttribute(edge, 1));
    geo.setAttribute('aBurn', new THREE.BufferAttribute(wet, 1));
    geo.computeBoundingSphere();
    return geo;
  }
  const cupU = Object.values(CUPS).map(c => new THREE.Vector2(...c.at));
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, envMapIntensity: 0.25 });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uCups: { value: cupU }, uOff, uLmap: { value: lmap }, uLbox: { value: lbox || new THREE.Vector4(0, 0, 1, 1) } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aEdge, aBurn; varying float vEdge, vBurn; varying vec3 vWP, vN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEdge = aEdge; vBurn = aBurn; vN = normal; vWP = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying float vEdge, vBurn; varying vec3 vWP, vN; uniform vec2 uCups[${cupU.length}]; uniform vec2 uOff;
      uniform sampler2D uLmap; uniform vec4 uLbox;
      ${glsl}`)
      .replace('#include <map_fragment>', `
      vec2 p = vWP.xz + uOff;                                  // campus metres
      float camD = length(vViewPosition), nearF = 1.0 - smoothstep(4.0, 18.0, camD), farF = smoothstep(14.0, 45.0, camD);
      float fine = fb(p * 6.0), mot = vn(p * 0.7), mid = fb(p * 0.18), grain = mix(0.5, vn(p * 38.0) * 0.6 + vn(p * 83.0) * 0.4, nearF);
      // the putting surface: tour bentgrass in a diagonal double cut (0.56 m passes), a faint scuff round each cup
      float ua = (p.x + p.y) * 0.7071, ub = (p.x - p.y) * 0.7071;
      float sa = smoothstep(-0.35, 0.35, sin(ua * 5.61)), sb = smoothstep(-0.35, 0.35, sin(ub * 5.61 + 1.1));
      float chk = mix(abs(sa - sb), 0.5, farF);
      vec3 g = mix(lin(vec3(0.285, 0.44, 0.21)), lin(vec3(0.32, 0.49, 0.24)), chk * 0.6) * (0.95 + 0.07 * fine + 0.04 * mot) * (0.93 + 0.14 * grain);
      for (int i = 0; i < ${cupU.length}; i++) {
        float d = length(p - uCups[i]);
        if (d > 1.6) continue;
        g = mix(g, g * vec3(1.06, 1.04, 0.9), smoothstep(0.22, 0.45, d) * (1.0 - smoothstep(0.7, 1.5, d)) * (0.55 + 0.45 * vn(p * 9.0 + float(i))));
      }
      // the collar, the run-off (mown in broad stripes), the banks' longer grass
      vec3 fr = lin(vec3(0.19, 0.35, 0.14)) * (0.86 + 0.2 * fine) * (0.86 + 0.28 * mix(0.5, vn(p * 29.0), nearF));
      float st = smoothstep(-0.6, 0.6, sin(p.x * 0.42 + 0.3 * sin(p.y * 0.05)));
      vec3 ro = mix(lin(vec3(0.215, 0.335, 0.16)), lin(vec3(0.255, 0.385, 0.19)), st * 0.7) * (0.9 + 0.16 * mid) * (0.88 + 0.24 * grain);
      vec3 rb = lin(vec3(0.225, 0.30, 0.145)) * 1.75 * (0.72 + 0.42 * mid) * (0.85 + 0.3 * fine) * (0.82 + 0.36 * grain);
      vec3 col = mix(rb, ro, smoothstep(-6.5, -5.0, vEdge));
      col = mix(col, fr, smoothstep(-1.62, -1.38, vEdge));
      col = mix(col, g, smoothstep(-0.08, 0.08, vEdge));
      col *= 1.0 - 0.16 * (1.0 - smoothstep(0.0, 0.09, abs(vEdge + 0.04)));    // a crisp line where the green meets the collar
      // the burn's stone edges (the water is its own sheet)
      { float e = vBurn + (vn(p * 1.7) - 0.5) * 0.9 + (vn(p * 6.0) - 0.5) * 0.35, pb = vn(p * 9.0) * 0.5 + vn(p * 23.0) * 0.5;
        col = mix(col, lin(mix(vec3(0.31, 0.29, 0.25), vec3(0.41, 0.385, 0.34), smoothstep(0.3, 0.8, pb))) * (0.75 + 0.4 * fine), 1.0 - smoothstep(${(BURN.half + 0.1).toFixed(2)}, ${(BURN.half + 0.45).toFixed(2)}, e)); }
      // slopes facing west catch more light, slopes facing away less, so the fall reads without the grid
      vec3 n = normalize(vN); float rake = n.x * 0.8 + n.z * 0.25;
      col *= clamp(1.0 + 7.0 * rake - 1.5 * (1.0 - n.y), 0.62, 1.5);
      // the campus's light map: the floods' pools, the lamps, the paths (as the campus ground paints them)
      vec2 lu = (p - uLbox.xy) / uLbox.zw;
      vec4 lm = (lu.x > 0.0 && lu.x < 1.0 && lu.y > 0.0 && lu.y < 1.0) ? texture2D(uLmap, lu) : vec4(0.17 / 1.25, 0.0, 1.0, 1.0);
      float L = lm.r * 1.25, Wl = lm.g * 1.25, pd = lm.b * 16.0 - 3.0;
      if (pd < 0.6) {
        vec2 q = vec2(p.x + step(0.5, fract(p.y / 1.2)) * 0.3, p.y);
        vec2 sl = floor(q / 0.6), f = fract(q / 0.6);
        float joint = 1.0 - smoothstep(0.0, 0.05, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)));
        vec3 pav = lin(vec3(0.50, 0.465, 0.40)) * (0.9 + 0.14 * h21(sl)) * (0.94 + 0.1 * fine) * (1.0 - 0.28 * joint * (1.0 - smoothstep(10.0, 40.0, camD)));
        pav = mix(pav, lin(vec3(0.60, 0.565, 0.50)), smoothstep(-0.3, -0.2, pd) * 0.7);
        col = mix(col * (1.0 - 0.18 * smoothstep(0.6, 0.0, pd)), pav, 1.0 - smoothstep(-0.04, 0.04, pd));
      }
      col *= max(clamp(L, 0.0, 1.25) - 0.17, 0.0) * vec3(0.86, 0.82, 0.74) + vec3(0.47, 0.49, 0.56) + vec3(1.0, 0.66, 0.36) * min(Wl, 1.0) * 0.9;
      diffuseColor.rgb = col;`);
  };
  const far = new THREE.Mesh(gridGeo(2), mat); far.receiveShadow = true; group.add(far);
  let near = null;
  function setDetail(fine) {
    if (fine && !near) { near = new THREE.Mesh(gridGeo(coarse ? 0.75 : 0.5), mat); near.receiveShadow = true; group.add(near); }
    if (near) near.visible = !!fine;
    far.visible = !fine;
  }

  /* ---------- the burn: a water sheet at each stretch's level, and two timber footbridges ---------- */
  {
    const B = F.burn, P = [], I = [];
    for (let k = 0; k < B.length; k++) {
      const a = B[Math.max(0, k - 1)], b = B[Math.min(B.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, r = CG.burnAt(B[k][0], B[k][1]), y = r ? r.y : CG.heightAt(...B[k]) - BURN.under;
      for (const s of [-1, 1]) P.push(B[k][0] + nx * s * (BURN.half + 0.3), y, B[k][1] + nz * s * (BURN.half + 0.3));
      if (k) { const o = (k - 1) * 2; I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
    }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); wg.setIndex(I); wg.computeVertexNormals();
    const water = new THREE.Mesh(wg, new THREE.ShaderMaterial({ side: THREE.DoubleSide,
      vertexShader: 'varying vec3 vP, vW; void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      // shallow water: its dark stony bed seen from above, the dusk sky off its ripples farther off (finished colour)
      fragmentShader: `varying vec3 vP, vW; ${glsl}
        void main() {
          vec3 V = normalize(cameraPosition - vW); float d = distance(cameraPosition, vW), k = 1.0 - smoothstep(6.0, 60.0, d);
          vec2 q = vP.xz; float a = vn(q * vec2(2.2, 5.0)) + 0.5 * vn(q * vec2(6.0, 11.0) + 9.0), b = vn(q * vec2(5.0, 2.4) + 31.0) + 0.5 * vn(q * vec2(12.0, 6.0));
          vec3 n = normalize(vec3((a - 0.75) * 0.10 * (0.2 + k), 1.0, (b - 0.75) * 0.10 * (0.2 + k)));
          float f = 0.04 + 0.96 * pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 4.0); vec3 r = reflect(-V, n);
          vec3 sky = mix(vec3(0.50, 0.38, 0.47), vec3(0.22, 0.25, 0.42), smoothstep(0.0, 0.4, abs(r.y)));
          vec3 bed = mix(vec3(0.075, 0.085, 0.08), vec3(0.13, 0.13, 0.115), smoothstep(0.35, 0.8, vn(q * 3.6)));
          gl_FragColor = vec4(mix(bed, sky, clamp(f * 1.15 + 0.10, 0.0, 0.92)), 1.0);
        }` }));
    water.receiveShadow = true; group.add(water);
    const timber = new THREE.MeshStandardMaterial({ color: 0x5a4426, roughness: 0.8 }), rail = new THREE.MeshStandardMaterial({ color: 0x40301c, roughness: 0.8 });
    for (const [bx, bz] of F.bridges) {
      // across the nearest stretch, level with the higher bank
      let best = null;
      for (let k = 0; k < B.length - 1; k++) { const mx = (B[k][0] + B[k + 1][0]) / 2, mz = (B[k][1] + B[k + 1][1]) / 2, d = Math.hypot(mx - bx, mz - bz); if (!best || d < best.d) best = { d, k }; }
      const [ax, az] = B[best.k], [cx, cz] = B[best.k + 1], ang = Math.atan2(cx - ax, cz - az) + Math.PI / 2;
      const r = CG.burnAt(bx, bz), wy = r ? r.y : CG.heightAt(bx, bz), L = 6.2, nx = Math.sin(ang), nz = Math.cos(ang);
      const y = Math.max(CG.heightAt(bx + nx * L / 2, bz + nz * L / 2), CG.heightAt(bx - nx * L / 2, bz - nz * L / 2), wy + 0.5) + 0.12;
      const br = new THREE.Group(); br.position.set(bx, y, bz); br.rotation.y = ang;
      const box = (w, h, d, m, x, yy, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, yy, z); o.castShadow = true; o.receiveShadow = true; br.add(o); };
      for (let k = 0; k < 31; k++) box(1.5, 0.05, 0.185, timber, 0, 0.03, (k - 15) * 0.2); for (const s of [-0.55, 0.55]) box(0.12, 0.2, L, rail, s, -0.1, 0);
      for (const s of [-1, 1]) { box(0.12, 0.05, L + 0.2, timber, s * 0.7, 0.93, 0); box(0.05, 0.05, L, rail, s * 0.7, 0.5, 0); for (const t of [-0.45, 0, 0.45]) box(0.09, 0.9, 0.09, rail, s * 0.7, 0.45, t * L); }
      group.add(br);
    }
  }

  /* ---------- the cups: white liners, dark holes, a knee-high pin in each; the start markers ---------- */
  const cupList = Object.entries(CUPS).map(([n, c]) => ({ n: +n, x: c.at[0], z: c.at[1], y: CG.heightAt(...c.at) })), NC = cupList.length;
  const mq = new THREE.Matrix4(), q0 = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
  const holes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.054, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x050805 }), NC);
  const liners = new THREE.InstancedMesh(new THREE.RingGeometry(0.054, 0.062, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe8ece6, toneMapped: false }), NC);
  const STICK = 0.6;
  const sticks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0055, 0.0055, STICK, 6).translate(0, STICK / 2, 0), new THREE.MeshStandardMaterial({ color: 0xf2f0e8, roughness: 0.45 }), NC);
  const pg = new THREE.BufferGeometry(), T = STICK - 0.004, PL = 0.2, Hh = 0.12, pv = [];
  const PP = (u, f) => [u * PL, T - Hh / 2 + f * (Hh / 2) * (1 - u), 0.022 * Math.sin(u * Math.PI * 1.6)];
  for (let k = 0; k < 4; k++) { const u0 = k / 4, u1 = (k + 1) / 4; pv.push(...PP(u0, 1), ...PP(u0, -1), ...PP(u1, -1), ...PP(u0, 1), ...PP(u1, -1), ...PP(u1, 1)); }
  pg.setAttribute('position', new THREE.Float32BufferAttribute(pv, 3)); pg.computeVertexNormals();
  const flags = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.85 }), NC);
  const WHITE = new THREE.Color(0xf4f3ee), YELLOW = new THREE.Color(0xf2c81e);
  cupList.forEach((c, i) => {
    holes.setMatrixAt(i, mq.compose(v.set(c.x, c.y + 0.004, c.z), q0, one));
    liners.setMatrixAt(i, mq.compose(v.set(c.x, c.y + 0.003, c.z), q0, one));
    sticks.setMatrixAt(i, mq.compose(v.set(c.x, c.y - 0.02, c.z), q0, one));
    flags.setColorAt(i, WHITE);
  });
  holes.renderOrder = liners.renderOrder = 1;
  group.add(holes, liners, sticks, flags);
  // start markers: a small round plate, the one in play white with a dark ring, the others a dim grey
  const MAXS = 18;
  const plates = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.075, 0.008, 20), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), MAXS);
  plates.count = 0; plates.receiveShadow = true; group.add(plates);
  const ON = new THREE.Color(0xc9c6ba), OFF = new THREE.Color(0x4f574e);
  const qf = new THREE.Quaternion(), yAx = new THREE.Vector3(0, 1, 0);
  let active = 0, starts = [], startK = -1;
  function facePins(x, z) {
    // the page passes scene metres; the group sits in campus metres under the root
    const ex = x - root.position.x, ez = z - root.position.z;
    cupList.forEach((c, i) => {
      qf.setFromAxisAngle(yAx, Math.atan2(ex - c.x, ez - c.z) + (i % 2 ? 0.55 : -0.55));
      flags.setMatrixAt(i, mq.compose(v.set(c.x, c.y - 0.02, c.z), qf, one));
    });
    flags.instanceMatrix.needsUpdate = true;
  }
  facePins(0, 60);
  return {
    group, setDetail, get ground() { return near && near.visible ? near : far; }, BOX: { x0: F.x0, x1: F.x1, z0: F.z0, z1: F.z1 },
    setActive(n) { active = n; cupList.forEach((c, i) => flags.setColorAt(i, c.n === n ? YELLOW : WHITE)); flags.instanceColor.needsUpdate = true; },
    get active() { return active; },
    setStarts(list = [], k = -1) {
      starts = list.slice(0, MAXS); startK = k;
      starts.forEach(([x, z], i) => { plates.setMatrixAt(i, mq.compose(v.set(x, CG.heightAt(x, z) + 0.004, z), q0, one)); plates.setColorAt(i, i === k ? ON : OFF); });
      plates.count = starts.length; plates.instanceMatrix.needsUpdate = true; if (plates.instanceColor) plates.instanceColor.needsUpdate = true;
    },
    facePins,
  };
}
