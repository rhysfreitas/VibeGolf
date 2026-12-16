// Cloud Fiesta's blimp: the flight plan's screen built into its flank as a sign (Rhys, 15 December 2026: "more like
// an integrated board into the blimp", and an art pass). Global THREE. fiestaBlimp() is the body for launch-bay.js
// createFlightPlanMonitor ({ yaw, wide, build }); the screen, its glare, the slot and the tap test stay the monitor's.
//
// The envelope is drawn round the screen each time the screen changes size: a sphere stretched to the hull, its front
// pulled into a flat housing round the screen and faired back into the curve (`fair`), so the screen sits in the hull
// rather than in front of it. The housing is dark, framed by a bevelled bezel and a running LED trim. The hull wears a
// fiesta livery painted once into a canvas in its UV space: a pearl top, a cobalt belly, red, gold and teal ribbons
// sweeping up toward the tail, panel seams, nose battens and a sun emblem on the nose. Under it the gondola with lit
// windows and a turning propeller; a strobe on the nose, red and green lights on the gondola.

import { mergeGeos, place, glowTex } from './scene-bits.js';

// the hull round the screen, in screen heights (sh) and widths (sw): long enough that the housing sits well inside
// its outline, the screen a little above the hull's middle (more belly below for the livery and the gondola)
const HULL = { L: 2.45, H: 1.85, cx: 0.05, cy: -0.1, depth: 0.75 }; // L in sw; H, cy in sh; cx in sw; depth: front radius / half height
const SIGN = { bezel: 0.05, trim: 0.022, pad: 0.13, fair: 0.32, round: 0.1 }; // in sh: frame, LED trim, housing past it, fairing, corner radius
const BLUE = '#1d4fb0', RED = '#e0412f', GOLD = '#f2a521', TEAL = '#1fb3b0', PEARL = '#f6f3ee';

export function fiestaBlimp() {
  return { yaw: -0.08, wide: true, build };
}

function build(grp, { top }) {
  const add = (m, o) => { m.renderOrder = o; m.frustumCulled = false; grp.add(m); return m; };

  /* the envelope: a unit sphere along x (nose at −x), reshaped in layout */
  const env = new THREE.SphereGeometry(1, 160, 96); env.rotateZ(Math.PI / 2);
  const P0 = env.attributes.position.array.slice();
  const livery = liveryTexture();
  const envMat = top(new THREE.MeshStandardMaterial({ map: livery, roughness: 0.38, metalness: 0.08, envMapIntensity: 1.0 }));
  // the housing round the sign is painted per pixel (a rounded rectangle in the blimp's own x, y), dark and glossier
  const house = { uHouse: { value: new THREE.Vector4(1, 1, 0.1, -1) } };
  envMat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, house);
    sh.vertexShader = 'varying vec3 vSP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSP = position;');
    sh.fragmentShader = 'varying vec3 vSP; uniform vec4 uHouse;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 hq = abs(vSP.xy) - (uHouse.xy - uHouse.z);
        float hsd = length(max(hq, 0.0)) + min(max(hq.x, hq.y), 0.0) - uHouse.z, hw = fwidth(hsd);
        float hm = (1.0 - smoothstep(-hw, hw, hsd)) * step(uHouse.w, vSP.z); // the front only
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.014, 0.018), hm);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.28, hm);');
  };
  const envM = add(new THREE.Mesh(env, envMat), 19);

  /* the bezel: a bevelled frame round the screen; the LED trim just outside it */
  const bezelMat = top(new THREE.MeshStandardMaterial({ color: 0x22262e, metalness: 0.7, roughness: 0.3, envMapIntensity: 1.3 }));
  const bezel = add(new THREE.Mesh(new THREE.BufferGeometry(), bezelMat), 21);
  const trimMat = top(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, uniforms: { uT: { value: 0 }, uA: { value: new THREE.Vector2(1, 1) } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT; uniform vec2 uA; varying vec2 vP;
      void main(){
        // a chase running round the frame: bright beads on a warm strip
        float a = atan(vP.y * uA.x, vP.x) / 6.2832;
        float bead = smoothstep(0.35, 0.0, abs(fract(a * 64.0 - uT * 1.6) - 0.5) - 0.12);
        vec3 c = mix(vec3(1.0, 0.55, 0.16), vec3(1.0, 0.86, 0.5), bead) * (0.75 + 0.9 * bead);
        gl_FragColor = vec4(c, 1.0);
      }` }));
  const trim = add(new THREE.Mesh(new THREE.BufferGeometry(), trimMat), 21);
  // the screen sits back in the frame: its edges in shadow
  const insetMat = top(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uK: { value: new THREE.Vector2(0.03, 0.06) } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec2 uK; varying vec2 vU;
      void main(){
        vec2 e = min(vU, 1.0 - vU) / uK;
        float s = (1.0 - smoothstep(0.0, 1.0, e.x)) * 0.55 + (1.0 - smoothstep(0.0, 1.0, e.y)) * 0.75;
        s = max(s, (1.0 - smoothstep(0.0, 1.6, e.y)) * step(0.5, vU.y) * 0.4); // the top lip throws a deeper shadow
        gl_FragColor = vec4(0.0, 0.0, 0.0, clamp(s, 0.0, 0.8));
      }` }));
  const inset = add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), insetMat), 22.5);

  /* the fins (mostly past the right edge) */
  const finMat = top(new THREE.MeshStandardMaterial({ color: new THREE.Color(BLUE), roughness: 0.45, metalness: 0.1 }));
  const finShape = new THREE.Shape(); finShape.moveTo(0, 0); finShape.lineTo(1, 0); finShape.lineTo(0.92, 0.55); finShape.lineTo(0.35, 0.55); finShape.closePath();
  const finOne = () => new THREE.ExtrudeGeometry(finShape, { depth: 0.03, bevelEnabled: false });
  const finG = mergeGeos([place(finOne(), { p: [0, 0.3, -0.015] }), place(finOne(), { p: [0, -0.3, 0.015], r: [Math.PI, 0, 0] }), place(finOne(), { p: [0, -0.015, 0.3], r: [Math.PI / 2, 0, 0] })], { uv: false });
  const fins = add(new THREE.Mesh(finG, finMat), 19);

  /* the gondola: a sleek car with a row of lit windows and an engine pod with a turning propeller */
  const gond = new THREE.Group(); add(gond, 19);
  const carMat = top(new THREE.MeshStandardMaterial({ color: 0x2a3140, metalness: 0.55, roughness: 0.32 }));
  const car = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 2.2, 6, 16), carMat); car.rotation.z = Math.PI / 2; car.scale.set(1, 1, 0.9);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.07, 0.05), top(new THREE.MeshStandardMaterial({ color: new THREE.Color(RED), roughness: 0.4 })));
  stripe.position.set(-0.05, -0.12, 0.47);
  const winG = []; for (let i = 0; i < 7; i++) winG.push(place(new THREE.BoxGeometry(0.26, 0.2, 0.05), { p: [-1.0 + i * 0.33, 0.14, 0.47] }));
  winG.push(place(new THREE.BoxGeometry(0.5, 0.26, 0.05), { p: [-1.45, 0.1, 0.3], r: [0, -0.9, 0] }));
  const wins = new THREE.Mesh(mergeGeos(winG, { uv: false }), top(new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.15, 0.6), toneMapped: false })));
  const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.7), carMat); pylon.position.set(0.55, 0, 0.75);
  const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.5, 4, 10), carMat); pod.rotation.z = Math.PI / 2; pod.position.set(0.55, 0, 1.1);
  const propTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); const gr = g.createRadialGradient(32, 32, 4, 32, 32, 31); gr.addColorStop(0, 'rgba(40,44,52,0.9)'); gr.addColorStop(0.6, 'rgba(60,64,72,0.35)'); gr.addColorStop(1, 'rgba(60,64,72,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(30,32,38,0.7)'; g.lineWidth = 5; g.beginPath(); g.moveTo(32, 4); g.lineTo(32, 60); g.moveTo(4, 32); g.lineTo(60, 32); g.stroke(); return new THREE.CanvasTexture(cv); })();
  const prop = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), top(new THREE.MeshBasicMaterial({ map: propTex, transparent: true, depthWrite: false })));
  prop.position.set(0.98, 0, 1.1); prop.rotation.y = Math.PI / 2;
  gond.add(car, stripe, wins, pylon, pod, prop);
  gond.children.forEach(m => { m.renderOrder = 19.5; m.frustumCulled = false; });

  /* the lights: a strobe on the nose, red and green on the gondola, a beacon on top */
  const glowMat = c => top(new THREE.MeshBasicMaterial({ map: glowTex(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  const lamp = c => add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMat(c)), 23);
  const strobe = lamp(new THREE.Color(2.4, 2.4, 2.6)), beacon = lamp(new THREE.Color(2.6, 0.35, 0.25));
  const portL = lamp(new THREE.Color(2.2, 0.3, 0.25)), stbdL = lamp(new THREE.Color(0.3, 2.2, 0.6));

  let key = '', dims = null;
  function shapeEnvelope(sw, sh) {
    const a = HULL.L * sw / 2, b = HULL.H * sh / 2, c = b * HULL.depth, cx = HULL.cx * sw, cy = HULL.cy * sh;
    const hx = sw / 2 + (SIGN.bezel + SIGN.trim + SIGN.pad) * sh, hy = sh / 2 + (SIGN.bezel + SIGN.trim + SIGN.pad) * sh, rr = (SIGN.round + SIGN.pad) * sh;
    const fair = SIGN.fair * sh, zp = -0.004 * sh;
    const pos = env.attributes.position.array;
    house.uHouse.value.set(hx, hy, rr, -c);
    for (let i = 0; i < P0.length; i += 3) {
      const ux = P0[i], uy = P0[i + 1], uz = P0[i + 2];
      const x = cx + ux * a, y = cy + uy * b; let z = -c + uz * c;
      // distance outside the housing's rounded rectangle
      const qx = Math.abs(x) - (hx - rr), qy = Math.abs(y) - (hy - rr);
      const sd = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr;
      const t = Math.min(1, Math.max(0, sd / fair)), sm = t * t * (3 - 2 * t);
      const face = Math.min(1, Math.max(0, (uz - 0.08) / 0.32));
      const w = (1 - sm) * face * face * (3 - 2 * face);
      z = z + (zp - z) * w;
      pos[i] = x; pos[i + 1] = y; pos[i + 2] = z;
    }
    env.attributes.position.needsUpdate = true;
    env.computeVertexNormals(); env.computeBoundingSphere();
    return { a, b, c, cx, cy };
  }
  function frameGeo(ox, oy, ix, iy, ro, ri, depth, bevel) {
    const rect = (s, hw, hh, r) => { s.moveTo(-hw + r, -hh); s.lineTo(hw - r, -hh); s.quadraticCurveTo(hw, -hh, hw, -hh + r); s.lineTo(hw, hh - r); s.quadraticCurveTo(hw, hh, hw - r, hh); s.lineTo(-hw + r, hh); s.quadraticCurveTo(-hw, hh, -hw, hh - r); s.lineTo(-hw, -hh + r); s.quadraticCurveTo(-hw, -hh, -hw + r, -hh); return s; };
    const s = rect(new THREE.Shape(), ox, oy, ro); s.holes.push(rect(new THREE.Path(), ix, iy, ri));
    return depth ? new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: !!bevel, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 3, curveSegments: 8 })
      : new THREE.ShapeGeometry(s, 8);
  }

  return {
    layout({ sw, sh }) {
      const k = `${sw.toFixed(5)}:${sh.toFixed(5)}`;
      if (k !== key) {
        key = k; dims = shapeEnvelope(sw, sh);
        const bz = SIGN.bezel * sh, tr = SIGN.trim * sh, ri = 0.012 * sh;
        bezel.geometry.dispose(); bezel.geometry = frameGeo(sw / 2 + bz, sh / 2 + bz, sw / 2, sh / 2, SIGN.round * sh * 0.7, ri, 0.012 * sh, 0.01 * sh);
        trim.geometry.dispose(); trim.geometry = frameGeo(sw / 2 + bz + tr, sh / 2 + bz + tr, sw / 2 + bz + 0.002 * sh, sh / 2 + bz + 0.002 * sh, SIGN.round * sh * 0.85, SIGN.round * sh * 0.7, 0, 0);
        trimMat.uniforms.uA.value.set(sw / sh, 1);
        insetMat.uniforms.uK.value.set(0.045 * sh / sw, 0.06);
      }
      const { a, b, cx, cy } = dims;
      bezel.position.set(0, 0, -0.012 * sh); trim.position.set(0, 0, -0.002 * sh);
      inset.scale.set(sw, sh, 1); inset.position.set(0, 0, 0.0002);
      fins.scale.setScalar(b * 1.5); fins.position.set(cx + a * 0.62, cy, -b * HULL.depth);
      gond.scale.setScalar(sh * 0.13); gond.position.set(cx - a * 0.16, cy - b * 0.99 - sh * 0.035, -b * HULL.depth);
      const g = sh * 0.09;
      strobe.scale.setScalar(g * 1.6); strobe.position.set(cx - a + sh * 0.015, cy, -b * HULL.depth * 0.6);
      beacon.scale.setScalar(g); beacon.position.set(cx - a * 0.5, cy + b * 0.86, -b * HULL.depth * 0.4);
      portL.scale.setScalar(g * 0.7); portL.position.set(gond.position.x - sh * 0.2, gond.position.y - sh * 0.01, gond.position.z + sh * 0.08);
      stbdL.scale.setScalar(g * 0.7); stbdL.position.set(gond.position.x + sh * 0.2, gond.position.y - sh * 0.01, gond.position.z + sh * 0.08);
    },
    tick(t) {
      trimMat.uniforms.uT.value = t;
      prop.rotation.x = t * 40;
      const st = t % 1.6; strobe.material.opacity = st < 0.06 || (st > 0.16 && st < 0.22) ? 1 : 0; // a double flash
      beacon.material.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(t * 3.2)) ** 3;
      portL.material.opacity = stbdL.material.opacity = 0.85;
    },
  };
}

// The livery in the envelope's UV space. With the sphere turned along x, uv.y runs from the tail (0) to the nose (1)
// and uv.x round the hull: 0.25 faces you, 0.5 is the top, 0 and 1 the keel. The canvas is drawn nose at the top,
// round the hull left to right; a point at `s` along the hull (−1 nose, 1 tail) and `al` radians up from the front.
function liveryTexture() {
  const W = 1024, Hc = 1024, cv = document.createElement('canvas'); cv.width = W; cv.height = Hc;
  const g = cv.getContext('2d');
  const X = al => ((0.25 + al / (Math.PI * 2)) % 1 + 1) % 1 * W, Y = s => Math.acos(-s) / Math.PI * Hc;
  // pearl, a touch warmer on top
  const bg = g.createLinearGradient(0, 0, W, 0);
  bg.addColorStop(0, '#e9e6e1'); bg.addColorStop(0.25, PEARL); bg.addColorStop(0.5, '#fbfaf7'); bg.addColorStop(0.75, PEARL); bg.addColorStop(1, '#e9e6e1');
  g.fillStyle = bg; g.fillRect(0, 0, W, Hc);
  // the belly line: low at the nose, sweeping up toward the tail
  const belly = s => -0.78 + 0.6 * ((s + 1) / 2) ** 1.4;
  const band = (lo, hi, colr) => { // a band between two lines (offsets from the belly line, radians), both sides of the hull
    for (const side of [1, -1]) {
      g.beginPath();
      for (let i = 0; i <= 120; i++) { const s = -0.995 + i / 120 * 1.99, al = belly(s) + lo; g.lineTo(side > 0 ? X(al) : X(-Math.PI - al), Y(s)); }
      for (let i = 120; i >= 0; i--) { const s = -0.995 + i / 120 * 1.99, al = belly(s) + hi; g.lineTo(side > 0 ? X(al) : X(-Math.PI - al), Y(s)); }
      g.closePath(); g.fillStyle = colr; g.fill();
    }
  };
  // the cobalt belly: from the keel (the canvas's two side edges) up to the belly line on each side
  g.fillStyle = BLUE;
  for (let i = 0; i <= 60; i++) { const s = -0.995 + i / 60 * 1.99, y0 = Y(s), y1 = Y(Math.min(0.995, s + 2 / 60)); g.fillRect(0, y0, X(belly(s)) + 1, y1 - y0 + 1); g.fillRect(X(-Math.PI - belly(s)) - 1, y0, W, y1 - y0 + 1); }
  // ribbons above it: red, gold, teal
  band(0.025, 0.13, RED); band(0.16, 0.23, GOLD); band(0.255, 0.285, TEAL);
  // panel seams round the hull and a faint highlight on each gore
  g.globalAlpha = 0.09; g.strokeStyle = '#2a3140'; g.lineWidth = 1.2;
  for (let k = 0; k < 28; k++) { const x = k / 28 * W; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, Hc); g.stroke(); }
  g.globalAlpha = 1;
  // the nose: battens fanning back from a grey cap
  g.strokeStyle = '#7d8592'; g.lineWidth = 3;
  for (let k = 0; k < 18; k++) { const x = k / 18 * W; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, Y(-0.93)); g.stroke(); }
  g.fillStyle = '#9aa1ab'; g.fillRect(0, 0, W, Y(-0.995));
  // the tail cone in cobalt
  g.fillStyle = BLUE; g.fillRect(0, Y(0.975), W, Hc);
  // the sun emblem on the nose, left of the sign (drawn upright on the hull: along the hull is the canvas's down,
  // up the hull the canvas's right; the hull is about 2.7 times as long as it is tall)
  {
    const s0 = -0.8, al0 = 0.05, th = Math.acos(-s0), sn = Math.sin(th);
    const kx = Hc / Math.PI / (2.7 * sn), ky = W / (Math.PI * 2) / sn; // canvas px per hull half-height, along and up
    const R0 = 0.24;
    g.save(); g.setTransform(0, kx, -ky, 0, X(al0), Y(s0)); // text space: x along the hull, y down the hull, unit = half-height
    for (let i = 0; i < 16; i++) {
      const a0 = i / 16 * Math.PI * 2, a1 = a0 + Math.PI / 16;
      g.beginPath(); g.moveTo(Math.cos(a0 - 0.12) * R0 * 0.8, Math.sin(a0 - 0.12) * R0 * 0.8); g.lineTo(Math.cos((a0 + a1) / 2) * R0 * 1.5, Math.sin((a0 + a1) / 2) * R0 * 1.5); g.lineTo(Math.cos(a1 + 0.12) * R0 * 0.8, Math.sin(a1 + 0.12) * R0 * 0.8); g.closePath();
      g.fillStyle = i % 2 ? RED : GOLD; g.fill();
    }
    g.beginPath(); g.arc(0, 0, R0, 0, Math.PI * 2); g.fillStyle = GOLD; g.fill();
    g.lineWidth = 0.035; g.strokeStyle = RED; g.stroke();
    g.beginPath(); g.arc(0, 0, R0 * 0.7, 0, Math.PI * 2); g.fillStyle = '#ffc94a'; g.fill();
    // the sun's face: eyes and a smile
    g.fillStyle = '#7a2a12'; g.beginPath(); g.arc(-0.07, -0.04, 0.025, 0, 7); g.arc(0.07, -0.04, 0.025, 0, 7); g.fill();
    g.beginPath(); g.arc(0, 0.01, 0.09, 0.2, Math.PI - 0.2); g.lineWidth = 0.025; g.strokeStyle = '#7a2a12'; g.stroke();
    g.restore();
  }
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  return t;
}
