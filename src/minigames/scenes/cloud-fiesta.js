// Cloud Fiesta: a Shape It scene (claude/brief-shape-it-scenes.md; redrawn place first, 22 December 2026,
// tools/minigames/shape-it/bake/README.md). A balloon fiesta held above the weather: you hit from a wooden deck slung
// under one giant balloon, nothing but sky below. Warm air along a front has built two rows of storm towers with a clear
// lane between: the right row lit, the left in shade, a cloud sea between them and one huge tower at the far end, with balloons at
// every depth.
//
// The clouds and the deck are a picture with depth (src/world/plate.js), rendered once from the fixed eye. The balloons,
// the gates, the hoops and the blimp are pictures of modelled ones, live in the scene (`card`); the biplane is a mesh.
//
// Look only: the same game as the Launch Bay. The gates are a rope of pennants between two balloons with a weighted
// streamer hanging at each side (fly between the streamers; the gold pennants are the perfect band); the rings are a
// hoop hanging under one balloon with a gold inner hoop. The blimp's side screen is the flight plan, holding station
// just off the top right. A full shape: a biplane flies your line trailing smoke and the gate balloons fire their
// burners and climb away.
//
// returns the usual scene { renderer, scene, camera, sunDir, groundAt, surfaceAt, aimShadows, animate } plus ready,
// safeGround, voidY, dress(ring, i), mapBody, mapTheme, mapWords, payoff({ pts }), reset(), useSfx(sfx).

import { createStage, rng } from '../../world/stage.js';
import { createPlate, card, cardMat, cardBody, cardsReady } from '../../world/plate.js';
import { mergeGeos, tint, place, between, glowTex, glowPoints, sizePoints, cornerMesh } from './scene-bits.js';

const SEA_Y = -105;            // the cloud sea's tops, metres below the deck
const DECK = { x: 10, z0: -4.6, z1: 13 }; // the deck's front edge is 4.6 m ahead of the ball
const FIESTA = ['#e0412f', '#f2a521', '#2e7fd8', '#2fae6a', '#7a3fb8', '#f4f1ea', '#e8618c', '#1fb3b0'];
const GOLD = 0xffc23d;

export function createCloudFiesta(container) {
  const st = createStage(container, {
    elev: 51, az: 302, turbidity: 2.4, rayleigh: 1.25, mie: 0.004, mieG: 0.8,
    sunColor: 0xfff3e0, sunInt: 2.5, exposure: 0.74, hemiSky: 0xbdd5f2, hemiGround: 0xdfe7f1, hemiInt: 0.62,
    fogColor: 0xc9dcef, fogNear: 700, fogFar: 11000, shadowBox: 24,
  });
  const { scene, renderer, sun, sunDir, camera } = st;
  st.sky.visible = false; scene.background = new THREE.Color(0x8fb6dc);
  scene.add(camera); // the blimp (the map) rides with the camera
  const R = rng(7319);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), ps = new THREE.Vector3(), sc = new THREE.Vector3();
  const anims = [];
  let sfx = null;

  /* ---------- ground: the deck, open sky everywhere else ---------- */
  const groundAt = (x, z) => (Math.abs(x) <= DECK.x && z >= DECK.z0 && z <= DECK.z1 ? 0 : null);
  const surfaceAt = () => 'fairway';
  const safeGround = (x, z) => groundAt(x, z) ?? -400;

  const plate = createPlate('fiesta'); scene.add(plate.mesh);

  /* ---------- balloons ---------- */
  // a gate's balloon: its picture hung from the basket's floor, and the burner's flare
  function balloon(D, k) {
    const g = new THREE.Group(), env = card(`balloon${k}`, -0.56 * D, 0.56 * D, -0.1 * D, 1.32 * D); env.renderOrder = 2; g.add(env);
    const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffa040, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 }));
    flame.position.set(0, 0.24 * D, 0.1); flame.scale.set(0.42 * D, 0.62 * D, 1); flame.renderOrder = 3; g.add(flame);
    g.userData = { env, flame, burn: 0 };
    return g;
  }
  const burnBalloon = (b, k = 1) => { b.userData.burn = Math.max(b.userData.burn, k); };
  const tickBalloon = (b, dt) => { const u = b.userData; u.burn = Math.max(0, u.burn - dt * 0.9); u.flame.material.opacity = Math.min(1, u.burn * 1.4) * (0.75 + 0.25 * Math.sin(performance.now() * 0.05)); };

  // the fiesta: about eighty balloons at every depth as one instanced draw off an atlas of the eight designs (four crews
  // close alongside, the rest from 150 yd to over a mile, a few just breaking the cloud tops); burners flare now and then
  {
    const fleet = [];
    for (const [x, y, z, D, k] of [[-46, -16, -30, 13, 2], [48, -20, -26, 13, 5], [-70, 4, -8, 13, 6], [74, -2, 2, 13, 7]]) fleet.push({ x, y, z, D, k, near: true });
    let n = 0;
    while (n < 70) {
      const z = -150 - R() * 2450, x = (R() * 2 - 1) * (120 + -z * 0.42), y = -70 + R() * 310 + -z * 0.03;
      if (Math.abs(x) < 70 && z > -600) continue; // keep the line of play clear
      fleet.push({ x, y, z, D: 18 + R() * 8, k: n % 8 }); n++;
    }
    for (let i = 0; i < 9; i++) fleet.push({ x: (R() * 2 - 1) * 520, y: SEA_Y + 38 + R() * 14, z: -250 - R() * 1050, D: 22, k: (i + 3) % 8 });
    fleet.sort((a, b) => a.z - b.z); // far to near: their edges are soft
    fleet.forEach(b => { b.ph = R() * 6.28; b.vx = (R() - 0.5) * 0.8; b.burn = 0; b.next = 2 + R() * 20; });
    const g = new THREE.PlaneGeometry(1.12, 1.42); g.translate(0, 0.61, 0);
    const m = cardMat('fleet', { alphaTest: 0.35 });
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aDesign, aBurn; varying float vBurn, vFar;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvUv.x = (clamp(vUv.x, 0.01, 0.99) + aDesign) / 8.0; vBurn = aBurn;').replace('#include <project_vertex>', '#include <project_vertex>\nvFar = -mvPosition.z;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBurn, vFar;')
        .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb * (1.0 + 0.7 * vBurn), vec3(0.55, 0.70, 0.88), 1.0 - exp(-vFar / 2600.0));'); // the haze between
    };
    const env = new THREE.InstancedMesh(g, m, fleet.length); env.frustumCulled = false;
    const burn = new THREE.InstancedBufferAttribute(new Float32Array(fleet.length), 1); burn.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aDesign', new THREE.InstancedBufferAttribute(new Float32Array(fleet.map(b => b.k)), 1)); g.setAttribute('aBurn', burn);
    const flames = glowPoints(fleet.map(b => ({ p: [b.x, b.y, b.z], c: 0xffa040, s: 0 })), { size: 1 });
    scene.add(env, flames);
    const fpos = flames.geometry.attributes.position, fsz = flames.geometry.attributes.size;
    anims.push((t, dt) => {
      fleet.forEach((b, i) => {
        b.x += b.vx * dt; const y = b.y + Math.sin(t * 0.25 + b.ph) * 1.6;
        b.next -= dt; if (b.next <= 0) { b.burn = 1; b.next = 6 + R() * 22; if (b.near && sfx) sfx.noise(0.9, 380, 0.035); }
        b.burn = Math.max(0, b.burn - dt * 0.7); burn.setX(i, b.burn);
        env.setMatrixAt(i, m4.compose(ps.set(b.x, y, b.z), q.identity(), sc.set(b.D, b.D, b.D)));
        fpos.setXYZ(i, b.x, y + 0.14 * b.D, b.z); fsz.setX(i, b.burn > 0.05 ? 0.2 * b.D * Math.min(1, b.burn * 1.6) : 0);
      });
      env.instanceMatrix.needsUpdate = burn.needsUpdate = fpos.needsUpdate = fsz.needsUpdate = true;
      sizePoints(flames, camera, renderer);
    });
  }
  // the novelty balloons: a golf ball, a teapot, a fish
  [['golfball', -0.56, 0.56, -0.1, 1.16, 21, -205, 62, -560], ['teapot', -0.86, 0.86, -0.1, 1.04, 24, 250, 44, -690], ['fish', -0.86, 1.04, -0.1, 1.22, 26, -430, 120, -1050]].forEach(([n, x0, x1, y0, y1, D, x, y, z], i) => {
    const m = card(n, x0, x1, y0, y1); m.scale.setScalar(D); m.position.set(x, y, z); scene.add(m);
    m.material.color.setScalar(0.97); anims.push(t => { m.position.y = y + Math.sin(t * 0.2 + i * 2) * 2; m.position.x = x + Math.sin(t * 0.03 + i) * 12; });
  });

  /* ---------- traffic far off: a blimp or a plane crossing now and then, gliders riding the cloud edges ---------- */
  const planeGeo = (span, colour) => mergeGeos([
    tint(place(new THREE.CylinderGeometry(span * 0.05, span * 0.035, span * 0.8, 8), { r: [0, 0, Math.PI / 2] }), colour),
    tint(place(new THREE.BoxGeometry(span * 0.16, span * 0.012, span), { p: [-span * 0.06, span * 0.03, 0] }), colour),
    tint(place(new THREE.BoxGeometry(span * 0.08, span * 0.12, span * 0.01), { p: [span * 0.36, span * 0.06, 0] }), colour),
    tint(place(new THREE.BoxGeometry(span * 0.08, span * 0.01, span * 0.3), { p: [span * 0.36, span * 0.02, 0] }), colour),
  ], { color: true });
  const farMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3 });
  const gliders = [0, 1].map(i => {
    const m = new THREE.Mesh(planeGeo(16, 0xf4f4f2), farMat); scene.add(m);
    return { m, cx: (i ? 1 : -1) * (430 + i * 160), cz: -700 - i * 520, y: 120 + i * 90, r: 90 + i * 30, w: 0.05 + i * 0.012, ph: i * 2 };
  });
  // a glider's nose is its -x: turn it along its circle and bank it into the turn
  anims.push(t => { for (const g of gliders) { const a = g.ph + t * g.w; g.m.position.set(g.cx + Math.cos(a) * g.r, g.y + Math.sin(t * 0.1) * 6, g.cz + Math.sin(a) * g.r);
    const dx = -Math.sin(a), dz = Math.cos(a); g.m.rotation.set(0, Math.atan2(-dz, dx) + Math.PI, 0, 'YXZ'); g.m.rotateX(-0.35); } });
  const blimpFar = (() => {
    const g = new THREE.Group();
    const env = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14), new THREE.MeshStandardMaterial({ color: 0xe9ecf1, roughness: 0.45, metalness: 0.3 }));
    env.scale.set(36, 9.5, 9.5); g.add(env);
    const fin = new THREE.Mesh(mergeGeos([place(new THREE.BoxGeometry(7, 9, 0.4), { p: [-32, 5, 0] }), place(new THREE.BoxGeometry(7, 0.4, 9), { p: [-32, 0, 5] }), place(new THREE.BoxGeometry(7, 0.4, 9), { p: [-32, 0, -5] })]), new THREE.MeshStandardMaterial({ color: 0xe0412f, roughness: 0.5 }));
    g.add(fin); scene.add(g); g.visible = false; return { g, t0: -1 };
  })();
  const planeFar = (() => { const m = new THREE.Mesh(planeGeo(12, 0xe0412f), farMat); m.visible = false; scene.add(m); return { m, t0: -1 }; })();
  let nextCross = 14;
  anims.push((t, dt) => {
    nextCross -= dt;
    if (nextCross <= 0 && blimpFar.t0 < 0 && planeFar.t0 < 0) { (R() < 0.5 ? blimpFar : planeFar).t0 = t; nextCross = 40 + R() * 40; }
    if (blimpFar.t0 >= 0) { const u = (t - blimpFar.t0) * 9; blimpFar.g.visible = true; blimpFar.g.position.set(-1500 + u, 210, -1650); if (u > 3000) { blimpFar.t0 = -1; blimpFar.g.visible = false; } }
    if (planeFar.t0 >= 0) { const u = (t - planeFar.t0) * 55; planeFar.m.visible = true; planeFar.m.position.set(1600 - u, 330 + u * 0.02, -1900); planeFar.m.rotation.y = 0; if (u > 3300) { planeFar.t0 = -1; planeFar.m.visible = false; } }
  });

  /* ---------- the gates and rings, dressed ---------- */
  const confetti = { c1: 0xe0412f, c2: 0x2e7fd8 };
  const weightMat = new THREE.MeshStandardMaterial({ color: 0xb9a27a, roughness: 0.9 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x5a4a36, roughness: 0.9 });
  const goldMat = () => new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.35, metalness: 0.5, emissive: GOLD, emissiveIntensity: 0.55 });

  // a streamer as the grey-box hangs it: a cream cord from the rope down to a weight, with a column of pennant flags
  // down it in the gate's colour and cream, square to the tee
  function streamer(x, top, bot, colour) {
    const L = top - bot, k = L / 25, m = card(`stream${Math.max(0, GATE_COLOUR.indexOf(colour))}`, -2.2 * k, 2.2 * k, -L - 0.5 * k, 0); m.position.set(x, top, 0); m.renderOrder = 2;
    return m; // it hangs from (x, top): its sway turns about that point
  }
  const pennantMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6, emissive: 0xffffff, emissiveIntensity: 0.12 });
  // the rope from balloon to balloon (xa..xb), the pennants only between the streamers (-r..r), gold across the perfect band
  function pennantString(xa, xb, y, sag, r, perfect) {
    const pts = [];
    for (let i = 0; i <= 24; i++) { const f = i / 24, x = xa + (xb - xa) * f; pts.push(new THREE.Vector3(x, y - sag * 4 * f * (1 - f), 0)); }
    const curve = new THREE.CatmullRomCurve3(pts);
    const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.2, 5, false), ropeMat);
    const ropeY = x => { const f = (x - xa) / (xb - xa); return y - sag * 4 * f * (1 - f); };
    const n = Math.max(6, Math.round(r * 2 / 1.6)), parts = [];
    for (let i = 0; i <= n; i++) {
      const x = -r + i * 2 * r / n, py = ropeY(x) - 0.25;
      parts.push(tint(place(new THREE.CylinderGeometry(0.72, 0.01, 1.7, 4), { p: [x, py - 0.8, 0], s: [1, 1, 0.06] }), Math.abs(x) <= perfect ? '#ffc23d' : FIESTA[[0, 2, 1, 4, 3, 7][i % 6]]));
    }
    parts.push(tint(between([-perfect, ropeY(0) + 0.05, 0], [perfect, ropeY(0) + 0.05, 0], 0.42, 0.42, 8), '#ffc23d')); // the gold bar on the rope over the perfect band
    const pm = new THREE.Mesh(mergeGeos(parts, { color: true }), pennantMat());
    return { rope, pens: pm };
  }
  const GATE_DESIGN = [0, 5, 6], GATE_COLOUR = ['#e0412f', '#2e7fd8', '#f2843a']; // red, blue, orange, as the grey-box's pairs
  function dress(rg, i) {
    // the grey-box's sizes (clouds.html): balloons 10 to 22 m across, bigger further out; a gate's pair one colour
    const group = new THREE.Group(), dist = rg.dist, Rb = Math.max(5, Math.min(11, dist * 0.085)), D = Rb * 2;
    const design = GATE_DESIGN[i % 3], colour = GATE_COLOUR[i % 3];
    const parts = { balloons: [], disposables: [] };
    let mapColor = '#8fe3ff';
    if (rg.kind === 'gate') {
      group.position.set(rg.c[0], 0, rg.c[2]); group.rotation.y = Math.atan2(rg.n[0], rg.n[2]);
      // the rope 6 m over the flight (9 m past 80 m), a balloon at each end outside the streamers
      const ropeY = rg.c[1] + 6 + (dist > 80 ? 3 : 0), bot = rg.c[1] - 13.6, xb = rg.r + Rb + 2.5, sag = 0.6 + xb * 0.03;
      const { rope, pens } = pennantString(-xb, xb, ropeY, sag, rg.r, rg.perfect);
      group.add(rope, pens); parts.disposables.push(rope.geometry, pens.geometry, pens.material);
      const sagAt = x => { const f = (x + xb) / (2 * xb); return ropeY - sag * 4 * f * (1 - f); };
      const streams = [-1, 1].map(sx => { const m = streamer(sx * rg.r, sagAt(sx * rg.r), bot, colour); group.add(m); parts.disposables.push(m.geometry, m.material); return m; });
      for (const sx of [-1, 1]) { const b = balloon(D, design); b.position.set(sx * xb, ropeY, 0); group.add(b); parts.balloons.push(b); }
      parts.streams = streams; parts.pens = pens;
    } else {
      group.position.set(...rg.c);
      const hoop = new THREE.Group(); hoop.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...rg.n)); group.add(hoop);
      const tube = Math.max(0.3, rg.r * 0.055);
      const outer = card('hoop', -1.12 * rg.r, 1.12 * rg.r, -1.12 * rg.r, 1.12 * rg.r); outer.renderOrder = 2;
      const gm = goldMat(), inner = new THREE.Mesh(new THREE.TorusGeometry(rg.perfect, tube * 0.65, 8, 48), gm);
      hoop.add(outer, inner); parts.disposables.push(outer.geometry, outer.material, inner.geometry, gm);
      // four cords from the outer hoop to the gold one, so it hangs in the middle
      const cords = []; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; cords.push(between([Math.cos(a) * rg.perfect, Math.sin(a) * rg.perfect, 0], [Math.cos(a) * rg.r, Math.sin(a) * rg.r, 0], 0.03)); }
      const cm = new THREE.Mesh(mergeGeos(cords), ropeMat); hoop.add(cm); parts.disposables.push(cm.geometry);
      // the balloon's basket 3.5 m over the hoop on two lines; a line down 9 m from the hoop to a weight
      const by = rg.r + 3.5; const b = balloon(D, design); b.position.set(0, by, 0); group.add(b); parts.balloons.push(b);
      const lines = []; for (const sx of [-1, 1]) lines.push(between([Math.sin(sx * 0.5) * rg.r, Math.cos(0.5) * rg.r, 0], [sx * 0.6, by, 0], 0.08));
      lines.push(between([0, -rg.r, 0], [0, -rg.r - 9, 0], 0.1));
      const lm = new THREE.Mesh(mergeGeos(lines), ropeMat); group.add(lm); parts.disposables.push(lm.geometry);
      const wt = new THREE.Mesh(new THREE.LatheGeometry([[0, -0.65], [0.4, -0.55], [0.55, -0.15], [0.48, 0.3], [0.2, 0.55], [0.26, 0.75], [0, 0.78]].map(p => new THREE.Vector2(...p)), 14), weightMat); // a sandbag wt.position.set(0, -rg.r - 9.5, 0); group.add(wt); parts.disposables.push(wt.geometry);
      parts.outer = outer; parts.inner = inner; parts.gold = gm;
    }
    let climb = 0;
    const o = {
      group, burst: confetti, mapColor,
      hit(perfect) {
        for (const b of parts.balloons) burnBalloon(b, perfect ? 1.4 : 1);
        if (parts.pens) parts.pens.material.emissiveIntensity = 1.2;
        if (parts.gold) parts.gold.emissiveIntensity = perfect ? 3 : 1.2;
        if (sfx) sfx.noise(perfect ? 1.1 : 0.8, 420, 0.07);
      },
      miss() { if (parts.pens) parts.pens.material.color.setScalar(0.45); if (parts.outer) parts.outer.material.color.setScalar(0.45); },
      tick(dt, t, oo) {
        for (const b of parts.balloons) { tickBalloon(b, dt); b.position.y += Math.sin(t * 0.6 + i) * 0.002; }
        if (parts.streams) parts.streams.forEach((m, k) => { m.rotation.x = Math.sin(t * 0.9 + k + i) * 0.04; m.rotation.z = Math.sin(t * 0.7 + k * 2 + i) * 0.03; });
        if (parts.pens && oo.state !== 'miss') parts.pens.material.emissiveIntensity = Math.max(0.12, parts.pens.material.emissiveIntensity - dt * 1.5);
        if (parts.gold) parts.gold.emissiveIntensity = Math.max(0.55, parts.gold.emissiveIntensity - dt * 2) + (oo.state === 'live' ? 0.15 * Math.sin(t * 3 + i) : 0);
        if (parts.outer) parts.outer.rotation.z += dt * 0.05;
        if (climb > 0) { climb += dt; group.position.y += dt * Math.min(9, climb * 4); for (const b of parts.balloons) burnBalloon(b, 0.9); }
      },
      climb() { climb = 0.001; },
      dispose() { for (const d of parts.disposables) d.dispose(); },
    };
    gates.push(o);
    return o;
  }
  let gates = [];

  /* ---------- the payoff: a biplane flies your line trailing smoke; the gate balloons climb away ---------- */
  const biplane = new THREE.Group(); biplane.visible = false; scene.add(biplane);
  const prop = new THREE.Mesh(new THREE.CircleGeometry(1.35, 24), new THREE.MeshBasicMaterial({ color: 0x3a3026, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }));
  prop.position.z = -3.15; biplane.add(prop);
  const planeReady = cornerMesh('assets/cards/biplane.bin').then(([m]) => biplane.add(m));
  const smoke = (() => {
    const N = 300, pts = glowPoints(Array.from({ length: N }, () => ({ p: [0, -999, 0], c: 0xf2f4f8, s: 0, k: 1 })), { size: 1, additive: false, opacity: 0.45 });
    scene.add(pts); return { pts, N, i: 0, age: new Float32Array(N).fill(99) };
  })();
  let fly = null;
  function payoff({ pts }) {
    // the path: in from high behind the deck, along your line 4.5 m above the tracer, then up and away
    const flight = pts.filter(p => p.phase === 'flight');
    const path = [new THREE.Vector3(-30, 14, 60), new THREE.Vector3(-9, 7, 14)];
    for (let k = 0; k < flight.length; k += Math.max(1, Math.floor(flight.length / 24))) { const p = flight[k].p; path.push(new THREE.Vector3(p[0], p[1] + 4.5, p[2])); }
    const end = flight[flight.length - 1].p; path.push(new THREE.Vector3(end[0] + 10, end[1] + 25, end[2] - 60), new THREE.Vector3(end[0] + 60, end[1] + 90, end[2] - 220));
    const curve = new THREE.CatmullRomCurve3(path, false, 'centripetal');
    fly = { curve, u: 0, L: curve.getLength(), roar: 0 };
    biplane.visible = true;
    for (const o of gates) o.climb();
    if (sfx) { sfx.tone(92, { len: 3.2, vol: 0.07, type: 'sawtooth', slide: 1.5 }); sfx.tone(184, { len: 3.0, vol: 0.03, type: 'square', slide: 1.4 }); sfx.noise(1.2, 520, 0.08, 0.2); }
  }
  anims.push((t, dt) => {
    // smoke: puffs grow and fade where they were left
    const sp = smoke.pts.geometry.attributes.position, ss = smoke.pts.geometry.attributes.size;
    if (fly) {
      fly.u += dt * 38 / fly.L;
      const u = Math.min(1, fly.u), p = fly.curve.getPointAt(u), tg = fly.curve.getTangentAt(u);
      biplane.position.copy(p); biplane.lookAt(p.clone().sub(tg)); biplane.rotateZ(Math.sin(u * 9) * 0.15);
      prop.rotation.z += dt * 60;
      for (let k = 0; k < 3; k++) { const i = smoke.i++ % smoke.N; smoke.age[i] = 0; const b = p.clone().addScaledVector(tg, 3.4 + k * 0.6); sp.setXYZ(i, b.x, b.y - 0.3, b.z); }
      if (fly.u >= 1) { fly = null; biplane.visible = false; }
    }
    for (let i = 0; i < smoke.N; i++) { const a = (smoke.age[i] += dt); ss.setX(i, a < 9 ? 1.6 + a * 2.2 : 0); if (a < 9) sp.setY(i, sp.getY(i) + dt * 0.25); }
    smoke.pts.material.uniforms.uOp.value = 0.45;
    sp.needsUpdate = ss.needsUpdate = true; sizePoints(smoke.pts, camera, renderer);
  });

  /* ---------- the blimp: the flight plan on a sign built into its flank ---------- */
  const mapBody = cardBody('blimp', [-2.6, 4.4, -1.75, 1.25], 2.18, 1.03, { wide: true });

  /* ---------- light and shadows ---------- */
  function aimShadows() { const f = new THREE.Vector3(0, 0, 4); sun.target.position.copy(f); sun.position.copy(f).addScaledVector(sunDir, 300); }
  aimShadows();

  let lastT = 0;
  return {
    ...st, groundAt, surfaceAt, safeGround, aimShadows, voidY: SEA_Y + 40, guideColor: 0xffffff,
    dress, mapBody, payoff, plate, ready: Promise.all([plate.ready, planeReady, cardsReady()]),
    mapTheme: { bg: '#0a1424', grid: 'rgba(255,220,140,0.07)', band: 'rgba(255,196,80,0.18)', head: '#ffe2a0', accent: '#ffd257', line: '255,214,140', gateColor: '#8fe3ff', label: 'rgba(255,226,170,0.85)' },
    mapWords: { head: 'FIESTA FLIGHT', short: 'PLAN', ready: 'READY TO FLY', flight: 'AIRBORNE', perfectAll: 'PERFECT FLIGHT', all: 'ON COURSE · ALL GATES', some: 'OF 3 GATES', off: 'OFF COURSE' },
    useSfx(s) { sfx = s; },
    reset() { gates = gates.filter(o => o.group.parent); },
    animate(t) {
      const dt = Math.max(0, Math.min(0.1, t - lastT)); lastT = t;
      plate.tick(t);
      for (const f of anims) f(t, dt);
      gates = gates.filter(o => o.group.parent);
    },
  };
}
