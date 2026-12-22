// Trouble Shooters, The Dam (global THREE): a curved dam in a granite canyon, seen from a survey ledge beyond its near
// end. The place is a picture with depth (redrawn place first, 22 December 2026: tools/trouble/bake/dm.py; the bays are
// painted rings on the face, Rhys's pick); here is what moves: the leaks and what they have done to the concrete, the
// cracks, the cement, the grout going in, the keystone's end. Shared: trouble-scene.js.

import { createTroubleScene } from './trouble-scene.js';

export function createDamCanyon(container, SC) {
  const Z = SC.SPOTS, { N, U, CREST, TAN, RMAX, WATER, BARGE } = SC, HYP = Math.hypot(1, TAN), LEN = SC.LEN;
  return createTroubleScene(container, SC, {
    seed: 41, ballAt: 0.88, sky: { elev: 40, az: 36, sunColor: 0xfff3e0, sunInt: 2.3, exposure: 0.55, hemiSky: 0xdcebfb, hemiGround: 0x8f8d80, hemiInt: 0.45 },
    // a crack: black, jagged, wider where it began, its edges broken pale, water starting in it
    trail: { bend: 0.4, w: L => 4.4 + L * 0.02, body: 'float j = (vn(vec2(vU.x * 0.9, 3.0)) - 0.5) * 0.9 + (vn(vec2(vU.x * 3.1, 9.0)) - 0.5) * 0.36, g = clamp((uF - vU.x) / 9.0, 0.0, 1.0), w = 0.05 + 0.11 * g, e = abs(vU.y - j); float tw = abs(vU.y - j - 0.5 * (vn(vec2(vU.x * 0.7, 21.0)) - 0.5) - fract(vU.x * 0.21) * 1.1 + 0.2); float s = max(smoothstep(w, w * 0.55, e), smoothstep(0.05, 0.02, tw) * step(fract(vU.x * 0.21), 0.55) * step(e, 0.6)); float p = smoothstep(w * 2.6, w * 1.2, e + (fb(vW.xz * 4.0) - 0.5) * 0.12); a = max(s, max(p * 0.75, 0.42 * smoothstep(0.75, 0.2, e))) * smoothstep(uF, uF - 0.4, vU.x); c = mix(mix(vec3(0.10, 0.10, 0.095), vec3(0.62, 0.60, 0.55), p), vec3(0.008), s);' },
    build({ R, h, fx, scene }) {
      const out = th => [N[0] * Math.cos(th) - U[0] * Math.sin(th), N[1] * Math.cos(th) - U[1] * Math.sin(th)];     // level, away from the face
      const on = (s, r) => SC.arc(s, -Math.max(0.2, Math.min(RMAX + 1, r)));
      // a sheet on the face: metres along the dam and down its slope from (s, rc)
      const sheet = (s, rc, w, up, down, nu, nv) => fx.drape((u, v) => { const a = on(s + (u - 0.5) * w / LEN, rc + (v * (up + down) - up) / HYP); return [a.x, a.d]; }, nu, nv, 0.1, 0);

      /* ---- leaks: a weep, a jet, a gusher ---- */
      const tL = fx.tex('leaks'), leaks = Z.map(() => [null, null, null]), shown = Z.map(() => 0);
      const toe = SC.arc(0.5, -RMAX), WET = 'vec2 q = vec2((clamp(vU.x, 0.01, 0.99) + uC) / 3.0, 1.0 - vU.y); vec4 t = texture2D(tM, q); a = t.a; c = t.rgb;';
      function leak(i, st) {
        const z = Z[i], k = 1 + 0.35 * Math.max(0, Math.hypot(z.x, z.d) / 95 - 1), g = new THREE.Group(), o = out(SC.arc(z.s, 0).th), y = CREST - z.r * TAN, col = 'uniform sampler2D tM; uniform float uC;';
        const dir = [o[0], -o[1]], p = (ds, dr) => { const a = on(z.s + ds / LEN, z.r + dr / HYP); return [a.x, CREST - (z.r + dr / HYP) * TAN + 0.2, -a.d]; }, add = m => { m.frustumCulled = false; g.add(m); return m; };
        const wet = add(new THREE.Mesh(sheet(z.s, z.r, 14 * k, 4 * k, 22 * k, 8, 14), fx.mark(WET, { tM: { value: tL }, uC: { value: st - 1 } }, { decl: col, done: true }))); wet.renderOrder = 1;
        const S = (q, v, n, sp, size) => add(fx.spout({ p: q, out: dir, v, n, spread: sp, tan: TAN, floor: WATER, size: size.map(e => e * k), run: 9 }));
        if (st === 1) S(p(0, 0), 1.2, 700, 0.06, [0.07, 0.14]);
        if (st === 2) S(p(0, 0), 4.6, 2200, 0.08, [0.11, 0.21]);
        if (st === 3) { S(p(0, 0), 6.8, 3600, 0.11, [0.17, 0.30]); S(p(-2.4, -1.4), 5.2, 800, 0.08, [0.11, 0.20]); S(p(2.2, 1.6), 4.8, 800, 0.08, [0.11, 0.20]); }
        if (st > 1) { const f = on(z.s, z.r + 1), run = (y - WATER) / TAN; add(fx.column({ x: f.x + o[0] * run, y: WATER + 0.5, z: -(f.d + o[1] * run), r: 3 * st, n: 12 * st, up: 3 + 2.5 * st, size: [1.4, 2.2], lean: 2, life: 3.2, base: [0.46, 0.52, 0.58], op: 0.15 })); }
        g.visible = false; scene.add(g); return g;
      }

      /* ---- the barge: its hopper dark while it mixes; grout going in as a pale pulse up the pipe ---- */
      const b = SC.BEACON, dim = fx.add(new THREE.Mesh(fx.oval(b.x, b.d, b.rx * 0.98, b.rd * 0.98, 0, 0.7, 6), fx.mark('a = smoothstep(1.0, 0.95, length(vU)) * 0.7; c = vec3(0.07, 0.068, 0.06);')), 2);
      let pump = null; const tB = fx.tex('breach'), e0 = SC.arc(0.5, -RMAX), from = [BARGE.x - 14 * N[0], BARGE.d - 14 * N[1]];

      /* ---- the end: the keystone goes and the lake comes through ---- */
      let end = null;
      function ending() {
        if (end) return;
        const K = SC.GOAL, r0 = (CREST - K.y) / TAN, dir = [N[0], -N[1]];
        const hole = fx.add(new THREE.Mesh(sheet(0.5, r0, 34, 17, 17, 14, 14), fx.mark('vec2 q = (vU - 0.5) / uS + 0.5; vec4 t = texture2D(tM, clamp(q, 0.0, 1.0)); a = t.a * step(abs(q.x - 0.5), 0.5) * step(abs(q.y - 0.5), 0.5); c = t.rgb;', { tM: { value: tB }, uS: { value: 0.2 } }, { decl: 'uniform sampler2D tM; uniform float uS;', done: true })), 2);
        const flood = fx.add(new THREE.Mesh(fx.drape((u, v) => { const r = r0 + v * (RMAX - r0 + 34), w = 9 + 16 * v, a = SC.arc(0.5 + (u - 0.5) * w / LEN, -r); return [a.x, a.d]; }, 10, 26, 0.5, 0), fx.mark('float n = fb(vec2(vU.x * 9.0, vU.y * 5.0 - uT * 3.4)) * 0.6 + fb(vec2(vU.x * 21.0, vU.y * 9.0 - uT * 5.5)) * 0.4, e = abs(vU.x - 0.5) * 2.0; a = smoothstep(1.0, 0.7, e + (n - 0.5) * 0.7) * smoothstep(uF, uF - 0.12, vU.y) * smoothstep(0.0, 0.03, vU.y) * smoothstep(1.0, 0.75, vU.y); c = mix(vec3(0.16, 0.42, 0.46), vec3(0.95, 1.02, 1.06), smoothstep(0.34, 0.6, n));', { uF: { value: 0 } }, { decl: 'uniform float uF;', pull: 0.018 })), 3);
        const p = [K.x, K.y + 1, -K.d], jets = [fx.spout({ p, out: dir, v: 13, n: 2600, spread: 0.16, tan: TAN, floor: WATER, size: [0.55, 0.8], run: 14 }), fx.spout({ p, out: dir, v: 9, n: 1400, spread: 0.3, tan: TAN, floor: WATER, size: [0.45, 0.7], run: 12 })]; jets.forEach(m => { fx.add(m, 4); m.userData.op(0); });
        const mist = fx.add(fx.column({ x: toe.x + N[0] * 8, y: WATER + 1, z: -(toe.d + N[1] * 8), r: 15, n: 60, up: 18, size: [3, 6], lean: 5, life: 4.5, base: [0.46, 0.52, 0.58], op: 0.26 }), 5); mist.userData.op(0);
        const g = new THREE.CircleGeometry(230, 40); g.rotateX(-Math.PI / 2);
        const rise = fx.add(new THREE.Mesh(g, fx.mark('float n = fb(vW.xz * vec2(0.16, 0.34) + uT * 0.3) * 0.6 + fb(vW.xz * vec2(0.7, 1.3) - uT * 0.5) * 0.4; a = 0.94; c = mix(vec3(0.075, 0.175, 0.165), vec3(0.17, 0.32, 0.31), smoothstep(0.35, 0.75, n));', {}, { pull: 0.004 })), 1); rise.position.set(toe.x, WATER - 0.3, -toe.d); rise.material.uniforms.uA.value = 0;
        end = { t: 0, K, hole, flood, jets, mist, rise, spray: 0 };
        fx.burst(K.x, K.y + 1, -K.d, { hex: [0xb9b5aa, 0x8a8a84, 0x5d5b56], n: 40, speed: 9, up: 5, grav: 11, life: 1.6, size: 0.34 });
        fx.burst(K.x, K.y + 1, -K.d, { hex: [0xcfcabd, 0xbab5a8], n: 14, speed: 4, up: 2, grav: 1, life: 2.2, size: 1.1, grow: 1.6, soft: 1 });
      }
      function stepEnding(clock, dt) {
        const E = end, t = (E.t += dt), u = x => Math.max(0, Math.min(1, x)), up = 7.5 * u((t - 1.2) / 4);
        E.hole.material.uniforms.uS.value = 0.25 + 0.75 * u(t / 1.6); E.flood.material.uniforms.uF.value = 1.15 * u((t - 0.5) / 1.6);
        E.jets.forEach((m, i) => { m.userData.op(u((t - 0.3 - i * 0.5) / 0.6)); m.userData.floor(up); }); E.mist.userData.op(u((t - 1) / 1)); E.mist.position.y = up;
        E.rise.material.uniforms.uA.value = u((t - 1.2) / 0.8); E.rise.position.y = WATER - 0.1 + up;
        if (t - E.spray > 0.12 && t > 0.5) { E.spray = t; fx.burst(E.K.x, E.K.y, -E.K.d, { hex: [0xffffff, 0xdbe9ee], n: 4, speed: 5, up: 3, grav: 9, life: 0.9, size: 0.5, grow: 1, soft: 0.8 }); }
      }
      return {
        fix: {
          mesh: () => fx.mesh('cement'),
          burst: { hex: [0x9a978c, 0x817e75, 0xb3afa3], n: 26, speed: 4.5, up: 4, grav: 12, life: 0.8, size: 0.2 },
          onLand(x, z, i) { const q = Z[i]; if (q) fx.splat(q.x, q.d, q.rx * 0.62, 0xc9c5b8, 10, 0.97, q.rot, q.rd * 0.62); },
        },
        ending,
        aimLift: i => (Z[i] ? Math.max(1, Math.hypot(Z[i].x, Z[i].d) / 95) * 5 : 9),
        airDrop() { pump = { t: 0, n: 0 }; },
        sync(state) {
          state.spots.forEach((s, i) => {
            if (shown[i] === s.stage) return;
            if (shown[i]) leaks[i][shown[i] - 1].visible = false;
            shown[i] = s.stage; if (s.stage) (leaks[i][s.stage - 1] || (leaks[i][s.stage - 1] = leak(i, s.stage))).visible = true;
          });
          dim.visible = !(!state.beacon || state.beacon.ready);
        },
        animate(clock, dt) {
          if (end) stepEnding(clock, dt);
          if (pump) { pump.t += dt; const n = Math.floor(pump.t / 0.09); while (pump.n < n) { const u = (pump.n++ % 14) / 14, x = from[0] + (e0.x - from[0]) * u, d = from[1] + (e0.d - from[1]) * u; fx.burst(x, WATER + 0.8, -d, { hex: [0xd9d5c8, 0xc2beb1], n: 2, speed: 0.6, up: 1.4, grav: 2, life: 0.9, size: 1.0, soft: 0.6 }); } if (pump.t > 5) pump = null; }
        },
      };
    },
  });
}
