// Trouble Shooters, Wildfire (global THREE): a desert canyon town with fire on every side, seen from a helipad on the
// ridge. The place is a picture with depth (redrawn place first, 22 December 2026: tools/trouble/bake/wf.py); here is what
// moves: fire and smoke, scorched ground and the trails it runs along, the tanker and its drop, the windsock, the water
// balloon, the town's end. Shared: trouble-scene.js.

import { createTroubleScene } from './trouble-scene.js';
import { worldOf } from '../trouble/ground.js';

export function createWildfireCanyon(container, SC) {
  const Z = SC.SPOTS, b = SC.BEACON;
  return createTroubleScene(container, SC, {
    seed: 37, ballAt: 0.88, sky: { elev: 24, az: 302, sunColor: 0xffd9a0, sunInt: 2.5, exposure: 0.6, hemiSky: 0xfbe6c4, hemiGround: 0x9a8456, hemiInt: 0.5 },
    // grass burning through toward the next sector: black behind, embers at the front
    trail: { w: L => 3 + L * 0.014, body: 'float n = fb(vec2(vU.x * 0.5, vU.y * 1.3)), e = abs(vU.y) + (n - 0.5) * 1.0, f = uF - vU.x + (n - 0.5) * 3.0; a = smoothstep(0.95, 0.55, e) * smoothstep(0.0, 0.5, f) * 0.95; a *= smoothstep(0.42, 0.62, abs(normalize(cross(dFdx(vW), dFdy(vW))).y)); c = vec3(0.018, 0.014, 0.012) + vec3(0.07, 0.055, 0.045) * fb(vW.xz * 2.3); c += vec3(2.6, 0.55, 0.06) * (smoothstep(3.5, 0.3, f) + 0.5 * smoothstep(0.55, 0.85, e)) * smoothstep(0.42, 0.7, fb(vW.xz * 1.9 + uT * 0.25));' },
    build({ R, h, fx, CAM, scene }) {
      // what burns is grass: neither mark climbs bare rock (the slope, from the ground itself)
      const scorch = fx.tex('scorch'), SC_ = { decl: 'uniform sampler2D tM; uniform float uR;', done: true }, BURNT = 'vec2 q = mat2(cos(uR), sin(uR), -sin(uR), cos(uR)) * vU * 0.5; vec4 t = texture2D(tM, q * 0.5 + 0.5); a = 0.95 * smoothstep(0.98, 0.72, length(vU) + (fb(vW.xz * 0.45 + uR) - 0.5) * 0.7) * smoothstep(1.0, 0.9, max(abs(vU.x), abs(vU.y))); a *= smoothstep(0.42, 0.62, abs(normalize(cross(dFdx(vW), dFdy(vW))).y)); c = t.rgb;';
      const GLOW = 'float g = max(0.0, 1.0 - length(vU)); a = 1.0; c = vec3(1.0, 0.36, 0.08) * g * g * (0.8 + 0.2 * sin(uT * 11.0 + vW.x));';
      const glowMat = k => fx.mark(GLOW, { uA: { value: k } }, { done: true, add: true, pull: 0.014 }); // over the haze: light, not paint
      const blaze = (x, d, r, st, n) => { // flame sheets over an oval, tallest in the middle
        const L = []; for (let i = 0; i < n; i++) { const a = R() * 6.283, q = r * Math.sqrt(R()), px = x + q * Math.cos(a), pd = d + q * Math.sin(a) * 0.8, hh = (1.5 + 1.9 * st) * (0.30 + 0.95 * R() ** 1.8) * (1.2 - 0.6 * q / r); L.push([px, h(px, pd), -pd, hh * 1.15, hh * (0.95 + 0.65 * R())]); } return L;
      };
      let wx = 1, wz = 0; const cols = [];
      const wind = m => { m.userData.wind(wx, wz); return m; };

      /* ---- a sector's fire, in three sizes ---- */
      const fires = Z.map(() => [null, null, null]), shown = Z.map(() => 0);
      function fire(i, st) {
        const z = Z[i], g = new THREE.Group(), r = (0.30 + 0.24 * st) * (z.rx + z.rd) / 2 * 0.85, y = h(z.x, z.d), f = [0.6, 0.85, 1.1][st - 1];
        const burnt = new THREE.Mesh(fx.oval(z.x, z.d, z.rx * f, z.rd * f, z.rot), fx.mark(BURNT, { tM: { value: scorch }, uR: { value: R() * 6 } }, SC_)); burnt.renderOrder = 1;
        const glow = new THREE.Mesh(fx.oval(z.x, z.d, z.rx * f * 1.9, z.rd * f * 1.9, z.rot), glowMat([0.4, 0.6, 0.8][st - 1])); glow.renderOrder = 2;
        const list = blaze(z.x, z.d, r, st, 12 + 14 * st).sort((p, q) => p[2] - q[2]);
        const smoke = wind(fx.column({ x: z.x, y: y + 1.5 + st * 1.2, z: -z.d, r, n: 26 + 20 * st, up: 16 + 17 * st, size: [1.6, 3.0 * st], lean: 18 * (0.5 + 0.3 * st), life: 9 + 3 * st, base: st > 1 ? [0.235, 0.205, 0.185] : [0.35, 0.31, 0.28], op: st > 1 ? 0.55 : 0.42, warm: 1 })); cols.push(smoke);
        g.add(burnt, glow, fx.flames(list), smoke); g.traverse(o => { o.frustumCulled = false; }); g.visible = false; scene.add(g); return g;
      }

      /* ---- the bullseye's lamp is off while the tanker reloads ---- */
      const dimMat = fx.mark('a = smoothstep(1.0, 0.985, length(vU)) * 0.62; c = vec3(0.05, 0.04, 0.035);'), dim = fx.add(new THREE.Mesh(fx.oval(b.x, b.d, b.rx, b.rd, 0, 0.2), dimMat), 2);
      const mx = b.x + 11, md = b.d + 5, mast = fx.add(new THREE.Mesh(new THREE.PlaneGeometry(11, 11), dimMat), 2); mast.geometry.attributes.uv.array.set([-1, 1, 1, 1, -1, -1, 1, -1]); mast.position.set(mx, h(mx, md) + 15, -md); mast.lookAt(CAM.x, mast.position.y, CAM.z);

      /* ---- the tanker: parked by the pad, up and over the canyon when it is called ---- */
      const plane = new THREE.Group(), model = fx.mesh('tanker'); plane.add(model); scene.add(plane);
      const px = b.x - 33, pd = b.d + 15; let fly = null, mist = 0;
      const park = () => { plane.position.set(px, h(px, pd) + 2.8, -pd); plane.rotation.set(0, -0.5 - Math.PI / 2, 0); plane.scale.setScalar(1); model.rotation.set(0, 0, 0); }; park();
      const route = new THREE.CatmullRomCurve3([[px, h(px, pd) + 3, -pd], [px - 30, h(px, pd) + 16, -pd - 4], [-70, 40, -215], [-95, 34, -165], [-60, 22, -128], [0, 18, -122], [58, 24, -132], [120, 46, -170], [190, 74, -230]].map(p => new THREE.Vector3(...p)));

      const sock = fx.mesh('sock'); sock.position.set(3.02, 2.93, -0.52); sock.scale.setScalar(0.8); scene.add(sock);

      /* ---- the town's end: it goes up house by house ---- */
      let end = null;
      function ending() {
        if (end) return;
        const T = SC.GOAL, spots = [[13, 146, 1.5], [-11.2, 159, 1.7]];          // the water tower and the church go last
        for (let i = 0; i < 16; i++) { const a = i * 2.4, r = Math.sqrt((i + 0.5) / 16); spots.push([T.x + Math.cos(a) * r * 14, T.d + Math.sin(a) * r * 11, 1]); }
        spots.sort((p, q) => Math.hypot(p[0] - T.x, p[1] - T.d) - Math.hypot(q[0] - T.x, q[1] - T.d));
        const list = spots.map(([x, d, big], i) => { const m = fx.add(fx.flames(blaze(x, d, 4 * big, 2.6 * big, 12).map(q => [q[0], q[1] + 1.5, q[2] + 3, q[3], q[4]])), 4); m.visible = false; return { m, x, d, y: h(x, d), at: 0.15 + i * 0.19, lit: false }; });
        const smoke = fx.add(wind(fx.column({ x: T.x, y: h(T.x, T.d) + 7, z: -T.d, r: 13, n: 110, up: 78, size: [4, 14], lean: 34, life: 11, base: [0.10, 0.088, 0.08], op: 0.8, warm: 1 })), 5);
        const glow = fx.add(new THREE.Mesh(fx.oval(T.x, T.d, 44, 36), glowMat(0)), 2);
        end = { t: 0, list, smoke, glow, ember: 0 };
      }
      function stepEnding(clock, dt) {
        const E = end; E.t += dt;
        for (const f of E.list) {
          if (E.t < f.at) continue;
          if (!f.lit) { f.lit = true; f.m.visible = true; fx.burst(f.x, f.y + 3, -f.d + 3, { hex: [0xffb21f, 0xff7a1a], n: 7, speed: 2.5, up: 7, grav: 5, life: 1.1, size: 0.12 }); }
          f.m.userData.grow(Math.min(1, (E.t - f.at) / 0.8));
        }
        const u = Math.min(1, E.t / 4); E.smoke.userData.grow(0.15 + 0.85 * u); E.smoke.userData.op(Math.min(1, E.t / 1.2)); E.glow.material.uniforms.uA.value = 0.9 * u;
        if (E.t - E.ember > 0.22) { E.ember = E.t; const f = E.list[Math.floor(Math.random() * E.list.length)]; if (f.lit) fx.burst(f.x, f.y + 6, -f.d + 3, { hex: [0xffd27a, 0xff7a1a], n: 5, speed: 2, up: 9, grav: 2, life: 1.6, size: 0.09 }); }
      }
      return {
        fix: {
          mesh: () => fx.mesh('balloon'),
          burst: { hex: [0x9cc4dc, 0xd2e6f0, 0xffffff], n: 34, speed: 6, up: 6.5, grav: 13, life: 0.9, size: 0.16 },
          puff: { hex: [0xf0e6da, 0xe2d3c2], n: 11, speed: 1.6, up: 3.2, grav: -1.5, life: 1.9, size: 0.8, grow: 1.6, soft: 1 },     // steam
          splat: { r: 3.2, hex: 0x4a3524, life: 6, opacity: 0.6 },                  // wet earth
        },
        ending,
        aimLift: i => (Z[i] ? Math.max(2.2, Math.hypot(Z[i].x, Z[i].d) * 0.026) * 1.6 : 16),
        airDrop() { fly = { t: 0 }; mist = 0; },
        sync(st) {
          wx = st.wind.x; wz = -st.wind.d; sock.rotation.y = Math.atan2(-wz, wx); for (const m of cols) wind(m);
          st.spots.forEach((s, i) => {
            if (shown[i] === s.stage) return;
            if (shown[i]) fires[i][shown[i] - 1].visible = false;
            shown[i] = s.stage; if (s.stage) (fires[i][s.stage - 1] || (fires[i][s.stage - 1] = fire(i, s.stage))).visible = true;
          });
          dim.visible = mast.visible = !(!st.beacon || st.beacon.ready);
        },
        animate(clock, dt) {
          if (end) stepEnding(clock, dt);
          sock.rotation.z = 0.05 * Math.sin(clock * 3.1); sock.scale.y = 0.8 + 0.03 * Math.sin(clock * 5.3);
          if (fly) {
            fly.t += dt; const u = Math.min(1, fly.t / 9), p = route.getPointAt(u), q = route.getPointAt(Math.min(1, u + 0.012)), q2 = route.getPointAt(Math.min(1, u + 0.05));
            plane.position.copy(p); if (u < 0.985) { plane.lookAt(q); model.rotation.set(0, Math.PI, 0); const a = q.clone().sub(p).normalize(), c = q2.sub(q).normalize(); model.rotation.z = Math.max(-0.9, Math.min(0.9, (a.x * c.z - a.z * c.x) * -3)); }   // banks into its turns
            plane.scale.setScalar(1 + 0.5 * Math.sin(Math.min(1, u * 2.2) * Math.PI / 2));   // drawn bigger once it is flying, so it reads from the pad
            if (u > 0.4 && u < 0.76 && fly.t - mist > 0.04) { mist = fly.t; fx.burst(p.x, p.y - 3, p.z, { hex: [0xc8402a, 0xd9593c, 0xb8321f], n: 4, speed: 2.5, up: -3, grav: 9, life: 2.2, size: 3.0, grow: 2, soft: 1 }, 1); }   // retardant, red
            if (u >= 1) { fly = null; park(); }
          }
        },
      };
    },
  });
}
