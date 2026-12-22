// Trouble Shooters, Greenkeeper's Nightmare (global THREE): a mountain course in the bowl a glacier left, seen from the
// greenkeeper's barn. The place is a picture with depth (redrawn place first, 22 December 2026: tools/trouble/bake/gk.py);
// here is what moves: the gophers, their mounds and the runs they dig, the mallet, the Island's end. Shared: trouble-scene.js.

import { createTroubleScene } from './trouble-scene.js';
import { worldOf } from '../trouble/ground.js';
import { figure } from '../trouble-logic.js';

const EARTH = [0x6b4a2f, 0x523722, 0x7d5a3a];

export function createGreenkeeperCourse(container, SC) {
  const G = SC.SPOTS;
  return createTroubleScene(container, SC, {
    seed: 23, ballAt: 0.86, sky: { elev: 40, az: 42, sunColor: 0xfff0d2, sunInt: 2.1, exposure: 0.5, hemiSky: 0xeaf2fb, hemiGround: 0x7a9466, hemiInt: 0.42 },
    // a run dug just under the turf: earth thrown up either side, the grass split over it
    trail: { w: L => 2.6 + L * 0.012, body: 'float n = fb(vec2(vU.x * 0.9, vU.y * 1.6)), e = abs(vU.y) + (n - 0.5) * 0.8; a = smoothstep(0.95, 0.6, e) * smoothstep(uF, uF - 0.8, vU.x); c = vec3(0.20, 0.115, 0.06) * (0.35 + 1.5 * fb(vW.xz * 3.1)) * (0.65 + 0.5 * smoothstep(0.1, 0.5, abs(vU.y)));' },
    build({ R, h, fx, CAM, scene }) {
      // a gopher in its mound: up out of the hole, shorter than it is wide awake
      function gopher() {
        const g = new THREE.Group(), body = fx.mesh('gopher'), m = fx.mesh('mound'); m.scale.setScalar(0.95); g.add(m, body); g.userData.body = body; g.visible = false; scene.add(g); return g;
      }
      const figs = G.map(gopher), shown = G.map(() => ({ stage: 0, hu: 9, hv: 9 })), extra = Array.from({ length: 9 }, gopher);
      // clods along the runs, one draw for all of them
      const clods = fx.copies('clod', 900), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(); let sig = '';
      let end = null;
      function ending() {
        if (end) return;
        const I = G[SC.GOAL.spot], k = Math.max(2.4, Math.hypot(I.x, I.d) * 0.024) * 1.25;
        end = { t: 0, list: extra.map((g, i) => {
          const a = i * 2.4, r = i ? 0.25 + 0.6 * Math.sqrt(i / 9) : 0, p = worldOf(I, Math.cos(a) * r, Math.sin(a) * r), y = h(p.x, p.d);
          g.position.set(p.x, y, -p.d); g.scale.setScalar(k * (i ? 0.75 + 0.3 * R() : 1.25)); g.lookAt(CAM.x, y, CAM.z); g.userData.body.position.y = -1.6;
          return { g, x: p.x, y, d: p.d, at: 0.2 + i * 0.36, up: false };
        }) };
      }
      function stepEnding(clock, dt) {
        end.t += dt;
        for (const o of end.list) {
          if (end.t < o.at) continue;
          if (!o.up) { o.up = true; o.g.visible = true; fx.burst(o.x, o.y + 0.5, -o.d, { hex: EARTH, n: 14, speed: 4, up: 6, grav: 13, life: 0.9, size: 0.22 }); fx.splat(o.x, o.d, 2.2 * o.g.scale.x / 2.4, 0x5b3f28, 60, 0.9); }
          const u = Math.min(1, (end.t - o.at) / 0.3); o.g.userData.body.position.y = -1.6 * (1 - u) + (u >= 1 ? 0.22 * Math.abs(Math.sin(clock * 6 + o.x)) : 0);   // up, then a little victory bounce
        }
      }
      return {
        fix: {
          mesh: () => fx.mesh('mallet'),
          burst: { hex: [...EARTH, 0x7fae45], n: 20, speed: 5, up: 5.5, grav: 13, life: 0.8, size: 0.2 },
          puff: { hex: [0xcdb694, 0xb79d78], n: 8, speed: 2.4, up: 2, grav: 0.5, life: 1.1, size: 0.6, grow: 1.3, soft: 1 },                  // dust off the bonk
        },
        ending,
        aimLift: (i, st) => (st && st.spots[i] && st.spots[i].stage ? figure(SC, st, i).h : 2.5 * Math.max(1, Math.hypot(G[i].x, G[i].d) / 45)),
        sync(st, clock, trails) {
          st.spots.forEach((s, i) => {
            const was = shown[i]; if (was.stage === s.stage && was.hu === s.hu && was.hv === s.hv) return;
            was.stage = s.stage; was.hu = s.hu; was.hv = s.hv; const g = figs[i]; g.visible = !!s.stage; if (!s.stage) return;
            const f = figure(SC, st, i); g.position.set(f.x, f.y, -f.d); g.scale.setScalar(f.k); g.lookAt(CAM.x, f.y, CAM.z); g.userData.pop = 0;
          });
          let k = ''; for (const [n, T] of trails) if (T.f) k += n + Math.floor(T.f * T.len); if (k === sig || !clods.mesh) return; sig = k;
          let c = 0;
          for (const [n, T] of trails) for (let i = 0; i < T.pts.length - 1 && i / (T.pts.length - 1) < T.f; i++) for (let j = 0; j < 5 && c < 900; j++) {
            const r = o => { const v = Math.sin((i * 5 + j + n.length * 71 + n.charCodeAt(0) * 13) * 12.9898 + o * 78.233) * 43758.5453; return v - Math.floor(v); }, [x0, d0] = T.pts[i], [x1, d1] = T.pts[i + 1], t = r(1), o = (r(2) < 0.5 ? -1 : 1) * (0.35 + 0.8 * r(3)) * (0.8 + Math.hypot(x0, d0) * 0.004), l = Math.hypot(x1 - x0, d1 - d0) || 1, x = x0 + (x1 - x0) * t + (d1 - d0) / l * o, d = d0 + (d1 - d0) * t - (x1 - x0) / l * o, z = (0.14 + 0.3 * r(4) * r(5)) * (1 + Math.hypot(x, d) * 0.004);
            M.compose(p3.set(x, h(x, d) + z * 0.3, -d), q.setFromEuler(e.set(r(6) * 6, r(7) * 6, 0)), s3.set(z, z * 0.8, z)); clods.mesh.setMatrixAt(c++, M);
          }
          clods.mesh.count = c; clods.mesh.instanceMatrix.needsUpdate = true;
        },
        animate(clock, dt) {
          if (end) stepEnding(clock, dt);
          for (const g of figs) if (g.visible) { g.userData.pop = Math.min(1, (g.userData.pop || 0) + dt * 3); const p = g.userData.pop, b = g.userData.body; b.position.y = -1.6 * (1 - p) - 0.12 + Math.sin(clock * 5 + g.position.x) * 0.03; b.rotation.y = 0.35 * Math.sin(clock * 0.9 + g.position.x) * p; }
        },
      };
    },
  });
}
