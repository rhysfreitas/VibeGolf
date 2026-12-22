// Launch Bay: the Shape It scene (redrawn place first, 22 December 2026; tools/minigames/shape-it/bake/README.md). You
// tee off in a hangar cut into the side of an asteroid. Its door is open on a canyon the ice left when it boiled away:
// blue ice still veins the walls, the yard's sheds and floodlights sit on the ledges, two bridges cross high over the
// lane, and a ringed planet stands over the right wall. A lit flight deck runs out of the door like a carrier's.
// Small ships wait in their slots either side. A faint force field across the door (it keeps the air in) ripples when
// the ball goes through. The hidden joke: you're reading a *launch* monitor, so the rings are flight gates and the
// corner map is the bay's flight-plan screen.
//
// The place is a picture with depth (src/world/plate.js), rendered once from the fixed eye. Live here: the ships
// (their light in the hangar baked to their corners), the force field, drifting rocks, and what moves in the picture
// (beacons, the deck's running lights, the pad's ring).
//
// returns the usual scene { renderer, scene, camera, sunDir, groundAt, surfaceAt, aimShadows, animate } plus ready
// (the pictures are in), safeGround (for the ball's shadow off the deck), fieldRipple(x, y), launchShip(), resetShips(),
// mapBody.

import { createStage, rng, GLSL_NOISE } from '../../world/stage.js';
import { createPlate, cardBody, cardsReady } from '../../world/plate.js';
import { cornerMesh } from './scene-bits.js';
import { viewRect } from '../../stance.js';

export const BAY = { door: -45, back: 26, half: 34, height: 36, doorHalf: 24, doorTop: 30, deckHalf: 23, deckEnd: -45 - 345 };
// the slots: where each ship stands (bay.py's `ship` calls, x and -f), in the order the ship file holds their light
const SLOTS = [[-16, -20], [16, -20], [-14, -35], [14, -35]], SHIP_Y = 1.75;

export function createLaunchBay(container) {
  const st = createStage(container, {
    elev: 15, az: 213, sunColor: 0xfff0dc, sunInt: 2.4, exposure: 0.72,
    hemiSky: 0x7f93b8, hemiGround: 0x242833, hemiInt: 0.22, shadowBox: 78,
  });
  const { scene, sun, sunDir, camera } = st;
  st.sky.visible = false; scene.fog = null; scene.background = new THREE.Color(0x010207);
  scene.add(camera); // the flight-plan monitor hangs in front of the camera
  const R = rng(4242), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), eu = new THREE.Euler();

  /* ---------- ground: the hangar floor and the flight deck; open space everywhere else ---------- */
  const B = BAY;
  function groundAt(x, z) {
    if (z > B.door) return z <= B.back && Math.abs(x) <= B.half ? 0 : null;
    return z >= B.deckEnd && Math.abs(x) <= B.deckHalf ? 0 : null;
  }
  const surfaceAt = () => 'fairway';
  const safeGround = (x, z) => groundAt(x, z) ?? -400; // for the ball's shadow: none over open space

  /* ---------- the place ---------- */
  // a ship's shade and shine on the floor are in the picture: `bay_lift` is what to multiply the floor by (over 4) with
  // the slots empty, and uGone (left near, right near, left far, right far) fades each slot to it as its ship leaves
  const gone = new THREE.Vector4();
  const plate = createPlate('bay', {
    uniforms: { uE: { value: null, load: 'bay_lift', glsl: 'uniform sampler2D uE;' }, uGone: { value: gone, glsl: 'uniform vec4 uGone;' } },
    glsl: `if (P.z > -44.0 && P.z < -6.0 && abs(P.x) > 4.0) { vec2 g = P.x < 0.0 ? uGone.xz : uGone.yw; float k = mix(g.x, g.y, smoothstep(-25.0, -30.0, P.z));
          if (k > 0.0) col *= mix(vec3(1.0), texture2D(uE, q).rgb * 4.0, k); }`,
  });
  scene.add(plate.mesh);

  /* ---------- the force field across the door ---------- */
  const field = new THREE.Mesh(new THREE.PlaneGeometry(B.doorHalf * 2, B.doorTop), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uRip: { value: new THREE.Vector3(0, 0, -99) } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vP; uniform float uT; uniform vec3 uRip;
      ${GLSL_NOISE}
      void main(){
        vec2 p = vP; float n = fb(p * 0.08 + vec2(uT * 0.05, uT * 0.03));
        // hex-ish cells
        vec2 h = p * vec2(0.55, 0.64); vec2 g = abs(fract(h + vec2(0.5 * step(1.0, mod(floor(h.y), 2.0)), 0.0)) - 0.5);
        float cellEdge = smoothstep(0.42, 0.5, max(g.x * 1.15 + g.y * 0.6, g.y * 1.2));
        float edge = smoothstep(${(B.doorHalf - 3).toFixed(1)}, ${B.doorHalf.toFixed(1)}, abs(p.x)) + smoothstep(${(B.doorTop / 2 - 3).toFixed(1)}, ${(B.doorTop / 2).toFixed(1)}, abs(p.y));
        float a = 0.006 + 0.022 * cellEdge * n * n + 0.07 * edge;
        float age = uT - uRip.z, d = length(p - uRip.xy);
        a += 0.5 * exp(-age * 1.6) * smoothstep(1.6, 0.0, abs(d - age * 9.0)) * step(0.0, age);
        gl_FragColor = vec4(vec3(0.35, 0.75, 1.0) * a, 1.0);
      }`,
  }));
  field.position.set(0, B.doorTop / 2, B.door - 0.2); field.renderOrder = 2; scene.add(field);

  /* ---------- ships in their launch slots ---------- */
  const glowTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const gx = cv.getContext('2d'); const gr = gx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); gx.fillStyle = gr; gx.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();
  const ships = SLOTS.map(([x, z], i) => {
    const g = new THREE.Group(); g.position.set(x, SHIP_Y, z); g.rotation.y = (x < 0 ? -1 : 1) * 0.06; g.visible = false; scene.add(g);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x7fd2ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    glow.position.set(0, 0.12, 6.5); glow.scale.set(5.5, 2.4, 1); g.add(glow); g.userData = { glow };
    return { g, home: g.position.clone(), yaw: g.rotation.y, state: 'parked', t: 0, phase: i * 1.3 };
  });
  const shipsReady = cornerMesh('assets/plates/bay_ships.bin').then(list => ships.forEach((s, i) => { s.mesh = list[i]; s.g.add(list[i]); s.g.visible = s.state !== 'gone'; }));
  function launchShip() { // the ship nearest the door that's sitting in its slot lifts off and flies out
    const s = ships.filter(o => o.state === 'parked').sort((a, b) => a.home.z - b.home.z)[0];
    if (s) { s.state = 'launch'; s.t = 0; }
  }
  function resetShips() { for (const s of ships) if (s.state === 'gone') { s.state = 'rise'; s.t = 0; s.g.visible = true; } }

  /* ---------- a few rocks drifting past in the canyon ---------- */
  const rocks = (() => {
    const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position, c = new Float32Array(p.count * 3), v = new THREE.Vector3(), bumps = [];
    for (let i = 0; i < 26; i++) bumps.push([new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), 0.12 + R() * 0.4, (R() - 0.62) * 0.5]);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize(); let h = 1;
      for (const [d, w, k] of bumps) { const a = 1 - v.dot(d); h += k * Math.exp(-(a * a) / (w * w * 0.35)); }
      h += 0.03 * Math.sin(v.x * 17 + v.y * 9) * Math.sin(v.y * 21 - v.z * 13); v.multiplyScalar(h); p.setXYZ(i, v.x, v.y, v.z);
      const k = Math.max(0.35, Math.min(1.2, 0.2 + 0.8 * h)); c.set([k, k * 0.95, k * 0.92], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
    return g;
  })();
  const drift = [];
  for (let i = 0; i < 9; i++) drift.push({ p: new THREE.Vector3((R() * 2 - 1) * 260, 40 + R() * 90, -420 - R() * 900), v: new THREE.Vector3((R() < 0.5 ? -1 : 1) * (1.2 + R() * 2), (R() - 0.5) * 0.3, 0), s: 2.5 + R() * 6, rot: [R() * 6, R() * 6, R() * 6], spin: [(R() - 0.5) * 0.2, (R() - 0.5) * 0.25, 0] });
  const driftMesh = new THREE.InstancedMesh(rocks, new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x8d8078, roughness: 0.95 }), drift.length);
  driftMesh.frustumCulled = false; scene.add(driftMesh);


  const shadowFocus = new THREE.Vector3(0, 0, -12);
  function aimShadows() { sun.target.position.copy(shadowFocus); sun.position.copy(shadowFocus).addScaledVector(sunDir, 600); }
  aimShadows();

  let lastT = 0;
  const mapBody = cardBody('monitor', [-0.5, 0.5, -0.66, 1.1], 0.702, 1);
  return {
    ...st, groundAt, surfaceAt, safeGround, aimShadows, launchShip, resetShips, BAY, ships, mapBody, plate,
    ready: Promise.all([plate.ready, shipsReady, cardsReady()]),
    fieldRipple(x, y) { field.material.uniforms.uRip.value.set(x, y - B.doorTop / 2, lastT); },
    animate(t) {
      const dt = Math.max(0, Math.min(0.1, t - lastT)); lastT = t;
      field.material.uniforms.uT.value = t; plate.tick(t);
      drift.forEach((r, i) => {
        r.p.addScaledVector(r.v, dt); if (Math.abs(r.p.x) > 420) r.p.x = -Math.sign(r.p.x) * 410;
        for (let k = 0; k < 3; k++) r.rot[k] += r.spin[k] * dt;
        driftMesh.setMatrixAt(i, m4.compose(r.p, q.setFromEuler(eu.set(...r.rot)), sc.set(r.s, r.s * 0.75, r.s * 0.9)));
      });
      driftMesh.instanceMatrix.needsUpdate = true;
      // ships: idle engines pulse; a launch lifts off, noses out of the door and accelerates away
      ships.forEach((s, i) => {
        const g = s.g, ud = g.userData; s.t += dt; let away = 0;
        if (s.state === 'parked') ud.glow.material.opacity = 0.35 + 0.2 * Math.sin(t * 2.2 + s.phase);
        else if (s.state === 'launch') {
          const lift = Math.min(1, s.t / 1.6), e = lift * lift * (3 - 2 * lift); away = e;
          g.position.y = s.home.y + 3.5 * e; if (s.mesh) s.mesh.userData.part(s.t < 0.9);
          const turn = Math.min(1, Math.max(0, (s.t - 1.0) / 1.4)), te = turn * turn * (3 - 2 * turn);
          g.position.x = s.home.x * (1 - te * 0.85); g.rotation.y = s.yaw * (1 - te);
          const go = Math.max(0, s.t - 1.8); g.position.z = s.home.z - 4 * go - 14 * go * go;
          g.position.y += go * go * 0.6;
          ud.glow.material.opacity = Math.min(1, 0.5 + go); ud.glow.scale.set(5.5 + go * 6, 2.4 + go * 1.5, 1);
          if (go > 9) { s.state = 'gone'; g.visible = false; }
        } else if (s.state === 'gone') away = 1;
        else if (s.state === 'rise') { // back up the slot's lift from below the deck
          const u = Math.min(1, s.t / 2.2), e = u * u * (3 - 2 * u); away = 1 - e;
          g.position.set(s.home.x, s.home.y - 6 * (1 - e), s.home.z); g.rotation.y = s.yaw; if (s.mesh) s.mesh.userData.part(true); ud.glow.scale.set(5.5, 2.4, 1);
          if (u >= 1) s.state = 'parked';
        }
        gone.setComponent(i, away);
      });
    },
  };
}

// The flight-plan screen, hanging in the top right of your view (where the corner map sits in other games). It rides with the camera so it
// stays put and readable; the game draws on its canvas.
//   const fp = createFlightPlanMonitor(world)
//   fp.layout({ left, top, w, h })  css px of the screen area, every frame
//   fp.canvas (sized w×h at device pixels by layout) · fp.update() after drawing · fp.hit(e) → { x, y } css px | null
// opts.body: what is drawn round the screen (each scene's own: the bay's monitor, Cloud Fiesta's blimp, the Fountains'
//   show board; `cardBody` in plate.js): { yaw, build(group, { top }) → { layout({ sw, sh, pad, wpp }), tick?(t) } }
export function createFlightPlanMonitor({ renderer, camera }, opts) {
  const el = renderer.domElement, grp = new THREE.Group(); camera.add(grp);
  const cv = document.createElement('canvas'); cv.width = cv.height = 2;
  const mkTex = () => { const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; };
  let tex = mkTex();
  const top = m => { m.transparent = true; m.depthTest = true; return m; }; // drawn after the scene's glows and the aim marker
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), top(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })));
  const glareMat = top(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec2 vU; void main(){ float g = smoothstep(0.0, 0.25, vU.x + vU.y - 0.9) * smoothstep(0.75, 0.35, vU.x + vU.y - 0.9); gl_FragColor = vec4(vec3(0.07, 0.09, 0.11) * g, 1.0); }' }));
  const glare = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glareMat);
  const body = opts.body.build(grp, { top });
  for (const [m, o] of [[screen, 22], [glare, 23]]) { m.renderOrder = o; m.frustumCulled = false; grp.add(m); }
  let W = 0, Hh = 0;
  const ray = new THREE.Raycaster();
  return {
    group: grp, canvas: cv,
    get w() { return W; }, get h() { return Hh; },
    layout({ left, top: tp, w, h }) {
      const dpr = Math.min(devicePixelRatio || 1, 2), cw = Math.round(w * dpr), ch = Math.round(h * dpr);
      if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; tex.dispose(); tex = mkTex(); screen.material.map = tex; screen.material.needsUpdate = true; }
      W = w; Hh = h;
      const vh = el.clientHeight || innerHeight, D = 1;
      const F = viewRect(camera, D), wpp = (F.top - F.bottom) / vh; // the projector screen's lens is off centre
      const cx = left + w / 2, cy = tp + h / 2, yaw = opts.body.yaw ?? 0;
      grp.position.set(F.left + cx * wpp, F.top - cy * wpp, -D);
      grp.rotation.set(0.03, yaw, 0);
      const sw = w * wpp / Math.cos(yaw), sh = h * wpp, pad = 6 * wpp;
      screen.scale.set(sw, sh, 1); glare.scale.set(sw, sh, 1); glare.position.z = 0.0005;
      body.layout({ sw, sh, pad, wpp });
    },
    update() { tex.needsUpdate = true; },
    tick(t) { if (body.tick) body.tick(t); },
    hit(e) {
      if (!W) return null;
      const r = el.getBoundingClientRect();
      ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: -(e.clientY - r.top) / r.height * 2 + 1 }, camera);
      const hit = ray.intersectObject(screen, false)[0];
      return hit && hit.uv ? { x: hit.uv.x * W, y: (1 - hit.uv.y) * Hh } : null;
    },
  };
}
