// Trouble Shooters' shared drawing (global THREE): what every scene has. The camera never moves, so each scene is a
// picture with depth (src/world/plate.js; made by tools/trouble/bake/, README there) with everything that comes, goes or
// moves live in front of it or behind it (trouble-fx.js). A scene module (greenkeeper-course.js, wildfire-canyon.js,
// dam-canyon.js) calls createTroubleScene with its data (src/minigames/trouble/<scene>.js) and a `build(ctx)` that adds
// what is its own and returns { sync(st, clock), animate(clock, dt), aimLift, fix, ending, airDrop }.
// Shared here: the stage, the picture and its look, the creeping trails, the aim marker, landing rings and picking.
//
// The ground a ball meets is the ground in the picture: the bake writes what it did to the scene's shapes to
// assets/trouble/<scene>.bin and the data module adds it.
//
// A scene's build may also return `fix` ({ mesh(), burst, puff, splat, onLand(x, z, i) }: what the ball turns into as it
// comes in on trouble, and what it throws up where it lands) and `ending()` (a few seconds of what was lost).
// API: ready · sync(st, clock) · setAim(i | null) (a spot's index; SPOTS.length = the beacon) · pick(ndcX, ndcY) → index or -1
//      fix: { ball(position, k), hide(), land(x, z, i) } or null · ending()
//      ring(x, z, hex) · animate(clock, dt) · airDrop() where the scene has one

import { createStage, rng } from '../../world/stage.js';
import { createPlate } from '../../world/plate.js';
import { GOAL, NONE, trailFrac } from '../trouble-logic.js';
import { createLive } from './trouble-fx.js';

export const CAM = { x: 0, y: 1.6, z: 4.5 };
// the bake's two cameras (tools/trouble/bake/ts.py `cam`): the stance behind the ball, and the projector's eye over it
const T23 = Math.tan(23 * Math.PI / 180);
export const eyesFor = ballAt => ({
  wide: { at: [0, CAM.y, CAM.z], pitch: Math.atan2(CAM.y, CAM.z) - Math.atan((2 * ballAt - 1) * T23), span: [-2.5 * T23, 2.5 * T23, -T23, T23] },
  screen: { at: [0, CAM.y, 0], pitch: 0, span: [-0.585 * 2560 / 1498, 0.585 * 2560 / 1498, -0.7, 0.47] },
});
// each picture's haze and film (tools/trouble/bake/pack.py `LOOK`: the same numbers), for what moves in front of it: how
// far the haze takes to thicken (m), its colour (linear), how high it reaches, its most, where it begins; exposure, colour, contrast
export const LOOK = {
  greenkeeper: { L: 1500, col: [0.62, 0.76, 0.93], top: 260, k: 0.9, start: 60, ex: 0.85, sat: 1.12, con: 1.05 },
  wildfire: { L: 640, col: [0.86, 0.60, 0.37], top: 210, k: 0.88, start: 70, ex: 0.85, sat: 1.10, con: 1.06 },
  dam: { L: 3000, col: [0.50, 0.68, 0.95], top: 420, k: 0.85, start: 90, ex: 0.66, sat: 1.12, con: 1.05 },
};

// opts: { ballAt, sky (createStage options: only the ball's own light), trail: { w(L), body } (a trail's width and its shader), build(ctx) }
export function createTroubleScene(container, SC, opts) {
  const st = createStage(container, opts.sky), { scene, camera } = st;
  st.sky.visible = false; st.renderer.shadowMap.enabled = false; st.sun.castShadow = false;
  const R = rng(opts.seed || 23), h = SC.heightAt, N = SC.SPOTS.length, groundAt = (x, z) => h(x, -z);
  const plate = createPlate('ts_' + SC.ID, { eyes: eyesFor(opts.ballAt) }); scene.add(plate.mesh);
  const fx = createLive(st, LOOK[SC.ID], h);
  const hooks = opts.build({ st, scene, camera, R, h, fx, CAM, SC }) || {};

  /* ---------------- trails: trouble creeping to the next spot ---------------- */
  const trails = new Map();
  function trail(from, to) {
    const key = from + '>' + to; let T = trails.get(key); if (T) return T;
    const A = SC.SPOTS[from], B = to === GOAL ? SC.GOAL : SC.SPOTS[to], dx = B.x - A.x, dd = B.d - A.d, L = Math.hypot(dx, dd) || 1;
    const endR = to === GOAL && SC.GOAL.spot < 0 ? 10 : (to === GOAL ? SC.SPOTS[SC.GOAL.spot].rx : B.rx) * 0.9, a = A.rx * 0.9 / L, b = 1 - endR / L, bend = ((from * 7 + (to < 0 ? 3 : to) * 13) % 11 - 5) * (opts.trail.bend == null ? 1.2 : opts.trail.bend);
    const n = Math.max(6, Math.round(L)), pts = []; for (let i = 0; i <= n; i++) { const u = i / n, t = a + (b - a) * u, o = Math.sin(u * Math.PI) * bend; pts.push([A.x + dx * t + dd / L * o, A.d + dd * t - dx / L * o]); }
    const g = fx.strip(pts, opts.trail.w(L)), m = fx.add(new THREE.Mesh(g, fx.mark(opts.trail.body, { uF: { value: 0 } }, { decl: 'uniform float uF;' })), 1);
    T = { m, len: g.userData.len, pts, f: 0 }; trails.set(key, T); hooks.trail && hooks.trail(T, key); return T;
  }

  /* ---------------- aim marker, landing rings ---------------- */
  const aimMark = new THREE.Mesh(new THREE.ConeGeometry(1, 2.2, 4), new THREE.MeshBasicMaterial({ color: 0xffe14a, toneMapped: false, fog: false })); aimMark.rotation.x = Math.PI; aimMark.visible = false; scene.add(aimMark);
  const aimRing = new THREE.LineLoop(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffe14a, toneMapped: false, fog: false })); aimRing.visible = false; aimRing.frustumCulled = false; scene.add(aimRing);
  let aimI = -1;
  const target = i => (i === N ? SC.BEACON : SC.SPOTS[i]), liftAt = (x, d) => 0.45 + Math.hypot(x, d) * 0.008;
  function setAim(i, scale = 1) {
    aimI = i == null ? -1 : i; aimMark.visible = aimRing.visible = aimI >= 0; if (aimI < 0) return;
    const g = target(aimI), pts = [];
    for (let k = 0; k < 48; k++) { const a = k / 48 * Math.PI * 2, px = Math.cos(a) * g.rx * scale, pd = Math.sin(a) * g.rd * scale, c = Math.cos(g.rot || 0), s = Math.sin(g.rot || 0), x = g.x + px * c - pd * s, d = g.d + px * s + pd * c; pts.push(x, h(x, d) + liftAt(x, d), -d); }
    aimRing.geometry.dispose(); aimRing.geometry = new THREE.BufferGeometry(); aimRing.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  }
  const rings = [];
  function ring(x, z, hex = 0xffffff) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 28), new THREE.MeshBasicMaterial({ color: hex, transparent: true, toneMapped: false, fog: false, side: THREE.DoubleSide, depthTest: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, groundAt(x, z) + 0.5, z); m.renderOrder = 7; scene.add(m); rings.push({ m, t: 0, k: Math.max(1, Math.hypot(x, z) / 40) });
  }
  const pv = new THREE.Vector3();
  function pick(nx, ny) {
    let best = -1, bd = 0.16;
    for (let i = 0; i <= N; i++) {
      const g = target(i); if (!g) continue;
      pv.set(g.x, g.y + 1, -g.d).project(camera); if (pv.z > 1) continue;
      const dd = Math.hypot((pv.x - nx) * camera.aspect, pv.y - ny); if (dd < bd) { bd = dd; best = i; }
    }
    return best;
  }

  /* ---------------- the fix: the ball becomes what mends the trouble as it comes in, and bursts where it lands ---------------- */
  const fixObj = hooks.fix ? hooks.fix.mesh() : null; if (fixObj) { fixObj.visible = false; scene.add(fixObj); }
  const fix = hooks.fix ? {
    // k: 0 as it starts to change, 1 at the ground
    ball(p, k) {
      const sc = Math.max(1.2, camera.position.distanceTo(p) / 30) * (0.3 + 0.7 * Math.min(1, k * 1.6));   // big enough to read from the tee
      fixObj.visible = true; fixObj.position.copy(p); fixObj.scale.setScalar(sc); fixObj.rotation.set(k * 2.2, k * 3.1, 0.2 * Math.sin(k * 14));
    },
    hide() { fixObj.visible = false; },
    land(x, z, i) {
      const F = hooks.fix, y = groundAt(x, z) + 0.4, k = fx.farK(x, z); fixObj.visible = false;
      if (F.burst) fx.burst(x, y, z, F.burst, k); if (F.puff) fx.burst(x, y, z, F.puff, k);
      if (F.splat) fx.splat(x, -z, F.splat.r * k, F.splat.hex, F.splat.life, F.splat.opacity);
      F.onLand && F.onLand(x, z, i);
    },
  } : null;

  let last = null;
  return {
    renderer: st.renderer, scene, camera, sunDir: st.sunDir, aimShadows: st.aimShadows, groundAt, surfaceAt: () => 'fairway',
    ready: Promise.all([plate.ready, fx.ready()]),
    setAim, pick, ring, airDrop: hooks.airDrop || (() => {}), fix, ending: () => { hooks.ending && hooks.ending(); },
    sync(state, clock) {
      last = state;
      const seen = new Set();
      state.spots.forEach((s, i) => {
        if (s.stage !== 3 || s.to === NONE) return;
        const T = trail(i, s.to); T.f = trailFrac(state, i); seen.add(i + '>' + s.to); T.m.visible = T.f > 0.02; T.m.material.uniforms.uF.value = T.f * T.len;
      });
      for (const [k, T] of trails) if (!seen.has(k)) { T.f = 0; T.m.visible = false; }
      hooks.sync && hooks.sync(state, clock, trails);
    },
    animate(clock, dt) {
      plate.tick(clock);
      if (aimI >= 0) { const g = target(aimI), k = Math.max(1, Math.hypot(g.x, g.d) / 45); aimMark.scale.setScalar(k); aimMark.position.set(g.x, g.y + (hooks.aimLift ? hooks.aimLift(aimI, last) : 4 * k) + 1.6 * k + Math.sin(clock * 4) * 0.3 * k, -g.d); aimMark.rotation.y = clock * 1.5; }
      for (let k = rings.length - 1; k >= 0; k--) { const r = rings[k]; r.t += dt; r.m.scale.setScalar((1 + r.t * 9) * r.k); r.m.material.opacity = Math.max(0, 1 - r.t / 0.9); if (r.t > 0.9) { scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); rings.splice(k, 1); } }
      fx.step(clock, dt);
      hooks.animate && hooks.animate(clock, dt);
    },
  };
}
