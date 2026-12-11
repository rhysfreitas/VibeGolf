// The zombies on screen (global THREE): the look test's Rocketbox zombies (src/zombie-look/zombies.js),
// one per zombie in the run, kept in the scene's frame (the park's root turns with the window you're at,
// and the zombie code works in world axes, so each is placed from the run's park coordinates every frame).
// Kills: a body thrown by the blast (Rocketbox has no fall clips, so a procedural throw and topple), lying a
// while, then sinking away.
//
//   const H = createHorde({ scene, camera, P, map });  await H.load(onBytes)
//   per frame: H.sync(run, dt, t)      // new zombies get a body, the living follow the run
//   H.kill(z, blastWorld, radiusM)     // thrown away from the blast
//   H.pull(z)                          // a tug at the boards

import { loadZombies, Zombie, WALKS } from '../zombie-look/zombies.js';
import { rng } from '../world/stage.js';
import { windowOf, facing, YD } from './park-map.js';

const UP = new THREE.Vector3(0, 1, 0);
let flareT = null;
function flareTex() {
  if (flareT) return flareT;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (flareT = new THREE.CanvasTexture(cv));
}

export function createHorde({ scene, camera, P, map }) {
  const R = rng(9917);
  const layer = new THREE.Group(); layer.name = 'zombies'; scene.add(layer);
  let T = null;
  const live = new Map(); // run zombie id → { zb, z, dead? }
  const bodies = [];      // the fallen
  const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), qa = new THREE.Quaternion();
  const frameYaw = () => THREE.MathUtils.degToRad(P.frame.heading);
  const toScene = (x, y, z) => P.toScene(v.set(x, y, z));

  async function load(onBytes) { T = await loadZombies(onBytes); return T; }

  // the special zombies' looks (stage 3): a bloated, sickly Bloater; a lean Sprinter; a Brute on a bigger frame;
  // the General in uniform with a red flare held up, so he reads on his platform 150 yd out
  const LOOK = {
    bloater: { avatar: 'Business_Male_03', scale: [1.42, 1.0, 1.42], tint: [0.72, 0.95, 0.55], emissive: 0x0e2a06 },
    sprinter: { avatar: 'Female_Adult_08', scale: [0.94, 1.02, 0.94], tint: [1.05, 0.9, 0.9] },
    brute: { avatar: 'Delivery_Male_01', scale: [1.4, 1.36, 1.4], tint: [0.7, 0.62, 0.6], emissive: 0x200404 },
    general: { avatar: 'Military_Male_02', scale: [1.12, 1.12, 1.12], tint: [0.95, 0.9, 0.85] },
  };
  function tintNear(zb, L) {
    zb.near?.traverse(o => { if (!o.isMesh) return; const m = o.material = o.material.clone(); m.color.multiply(new THREE.Color(...L.tint)); if (L.emissive && m.emissive) m.emissive.setHex(L.emissive); });
    if (zb.farMesh) zb.farMesh.material.color.multiply(new THREE.Color(...L.tint));
  }
  function make(z) {
    const L = LOOK[z.kind];
    const tpl = (L && T.templates.find(t => t.id === L.avatar)) || T.templates[Math.floor(R() * T.templates.length)];
    const zb = new Zombie(tpl, T.speeds, rng(7919 * z.id + 13), { scale: L ? 1 : 0.93 + R() * 0.14 });
    if (L) { zb.root.scale.set(...L.scale); zb.scale = L.scale[1]; tintNear(zb, L); }
    if (z.kind === 'general') { // a red flare held up high
      const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: flareTex(), color: 0xff3a2a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      fl.position.set(0, 2.25, 0); fl.scale.setScalar(1.6); zb.root.add(fl); zb.flare = fl;
    }
    const clip = R() < 0.72 ? 'walk_injured' : 'walk_drunk', cs = T.speeds[clip].speed * zb.scale;
    zb.walkClip = clip; zb.walkRate = Math.min(1.45, z.speed / cs);
    zb.play(clip, { rate: zb.walkRate, fade: 0, at: R() }); zb.speed = 0;
    zb.reachTo = zb.reach = R() < 0.45 ? 0.45 + R() * 0.45 : 0;
    zb.shadows(true);
    zb.h = z.heading != null ? z.heading : 180; // compass, degrees
    layer.add(zb.root);
    const o = { zb, z, mode: 'walk', pullT: 0 };
    live.set(z.id, o); return o;
  }

  function place(o, x, y, z, compass) {
    toScene(x, y, z); o.zb.root.position.copy(v);
    o.zb.heading = Math.PI - THREE.MathUtils.degToRad(compass) + frameYaw();
  }

  function sync(run, dt, t) {
    if (!T) return;
    for (const z of run.zombies) {
      if (z.state === 'dead') continue;
      const o = live.get(z.id) || make(z);
      o.z = z;
      // turn smoothly toward where it's heading
      const want = z.heading != null ? z.heading : o.zb.h, d = ((want - o.zb.h + 540) % 360) - 180;
      o.zb.h += d * Math.min(1, dt * 3);
      const gy = P.floorAt(z.x, z.z) + (z.lift || 0); // the General stands on his platform
      place(o, z.x, gy, z.z, o.zb.h);
      const frozen = z.frozen > 0;
      if (o.mode === 'lunge') { // the ending: through the window and at you
        o.zb.reachTarget.copy(camera.position).add(v.set(Math.sin(t * 9) * 0.15, -0.25 + Math.sin(t * 7) * 0.1, 0)); o.zb.lookAt = camera.position;
        o.zb.update(dt, t); o.zb.setLOD(camera); continue;
      }
      if (z.state === 'window' && o.mode !== 'window') {
        o.mode = 'window'; const wdef = windowOf(map, z.target), [fx, fz] = facing(wdef.heading);
        o.reachW = [wdef.at[0] - fx * 0.9 + (z.x - wdef.at[0]) * 0.3, map.floors.ground + 1.35, wdef.at[1] - fz * 0.9 + (z.z - wdef.at[1]) * 0.3];
        o.zb.play(z.slot < 3 ? (R() < 0.5 ? 'try_door' : 'knock_door') : 'idle_drunk', { fade: 0.5, at: R() }); o.zb.speed = 0;
        o.zb.reachTo = z.slot < 3 ? 1 : 0.6; o.zb.reachTarget = new THREE.Vector3(); o.zb.handSpread = 0.5; o.zb.headNod = 0.05;
      } else if (z.state !== 'window') {
        // walking, a Sprinter's dash, standing (a Sprinter getting its breath, a faltering pack), the General
        const want = z.state === 'stand' ? 'stand' : (z.falter > 0 || (z.kind === 'sprinter' && z.rest > 0)) ? 'rest' : z.kind === 'sprinter' ? 'run' : 'walk';
        if (o.mode !== want) {
          o.mode = want; o.zb.speed = 0; o.zb.reachTarget = null;
          if (want === 'walk') { o.zb.play(o.zb.walkClip, { rate: o.zb.walkRate, fade: 0.4 }); o.zb.reachTo = 0.5; }
          else if (want === 'run') { const cs = T.speeds.run_injured.speed * o.zb.scale; o.zb.play('run_injured', { rate: Math.min(1.7, z.speed * 8 / cs), fade: 0.25 }); o.zb.reachTo = 0.2; }
          else if (want === 'rest') { o.zb.play('idle_drunk', { fade: 0.4, at: R() }); o.zb.reachTo = 0; }
          else { o.zb.play('idle_drunk', { fade: 0.4, at: R() }); o.zb.reachTo = 1; o.zb.reachTarget = new THREE.Vector3(); o.zb.handSpread = 0.7; o.zb.jaw = 0.6; }
        }
      }
      if (o.mode === 'window') { toScene(...o.reachW); o.zb.reachTarget.copy(v); o.zb.lookAt = camera.position; }
      else if (o.mode === 'stand') { // the General: arms up, calling them on, the flare burning
        toScene(z.x, gy + 3.2 + Math.sin(t * 1.3) * 0.4, z.z); o.zb.reachTarget.copy(v); o.zb.lookAt = camera.position;
        if (o.zb.flare) { o.zb.flare.material.opacity = 0.75 + 0.25 * Math.sin(t * 23) * Math.sin(t * 7.1); o.zb.flare.scale.setScalar(1.5 + 0.3 * Math.sin(t * 17)); }
      } else o.zb.lookAt = null;
      if (o.hurtT > 0) { o.hurtT -= dt; o.zb.lean = -0.35 * Math.sin(Math.min(1, 1 - o.hurtT / 0.5) * Math.PI); } // a Brute takes a hit
      else if (o.pullT > 0) { o.pullT -= dt; o.zb.lean = (z.kind === 'brute' ? 0.4 : 0.25) * Math.sin(Math.min(1, 1 - o.pullT / 0.8) * Math.PI); } else o.zb.lean = 0;
      o.zb.update(frozen ? 0 : dt, t);
      o.zb.setLOD(camera);
    }
    // anyone the run no longer has (cleared without a kill) goes quietly
    for (const [id, o] of live) if (!run.zombies.includes(o.z) || o.z.state === 'dead') { if (!o.dying) { layer.remove(o.zb.root); live.delete(id); } }
    animateBodies(dt, t);
  }

  // a body thrown from a blast: away from it, harder the closer it was, tumbling, then lying where it falls
  // opts.mark: a glowing sprite stuck in the body as it falls (a laser's burn hole, an ember); opts.gentle: a topple
  function kill(z, at, radius, opts = {}) {
    const o = live.get(z.id); if (!o) return;
    if (opts.mark) { const s = opts.mark; s.position.set(0, 1.25 / (o.zb.root.scale.y || 1), 0.1); o.zb.root.add(s); o.mark = s; }
    live.delete(z.id); o.dying = true;
    const dx = z.x - at.x, dz = z.z - at.z, d = Math.hypot(dx, dz) || 0.01, k = Math.max(0, 1 - d / Math.max(1, radius));
    const out = [dx / d, dz / d], hv = 2.5 + 7 * k, vy = 2.5 + 5.5 * k;
    const gy = P.groundWorld(z.x, z.z);
    o.zb.mixer.timeScale = 0.15; // the clip winds down as it's thrown
    bodies.push({ o, p: [z.x, gy, z.z], vel: [out[0] * hv, vy, out[1] * hv], axis: [-out[1], 0, out[0]], ang: 0, spin: 3 + 7 * k, h: o.zb.h, t: 0, down: false, lie: (Math.PI / 2) * (R() < 0.5 ? 1 : -1) * 0 + Math.PI / 2 });
  }
  function animateBodies(dt, t) {
    for (let i = bodies.length - 1; i >= 0; i--) {
      const b = bodies[i], zb = b.o.zb; b.t += dt;
      if (!b.down) {
        b.vel[1] -= 9.8 * dt; for (let k = 0; k < 3; k++) b.p[k] += b.vel[k] * dt;
        b.ang += b.spin * dt;
        const gy = P.groundWorld(b.p[0], b.p[2]);
        if (b.p[1] <= gy && b.vel[1] < 0) { b.p[1] = gy; b.down = true; b.ang = Math.round((b.ang - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2; }
      } else if (b.t > 7) b.p[1] -= dt * 0.35; // sinking into the dark
      // the body turned about the axis across its flight (in the scene's frame)
      v.set(b.axis[0], 0, b.axis[2]).applyAxisAngle(UP, frameYaw()).normalize();
      qa.setFromAxisAngle(v, b.ang);
      q.setFromAxisAngle(UP, Math.PI - THREE.MathUtils.degToRad(b.h) + frameYaw());
      zb.root.quaternion.copy(qa).multiply(q);
      toScene(b.p[0], b.p[1] + (b.down ? 0.15 : 0), b.p[2]); zb.root.position.copy(v);
      zb.mixer.update(dt); zb.root.updateMatrixWorld(true); zb.setLOD(camera);
      if (b.o.mark) { const k = Math.max(0, 1 - b.t / (b.o.mark.userData.fade || 3)); b.o.mark.material.opacity = k * (0.75 + 0.25 * Math.sin(t * 17)); b.o.mark.visible = k > 0; }
      if (b.t > 9.5) { layer.remove(zb.root); if (b.o.mark) { b.o.mark.material.dispose(); } bodies.splice(i, 1); }
    }
  }
  function lunge(z) {
    const o = live.get(z.id); if (!o) return;
    o.mode = 'lunge'; const zb = o.zb;
    zb.play('run_injured', { rate: 0.55, fade: 0.2 }); zb.speed = 0; zb.reachTo = 1; zb.reachTarget = new THREE.Vector3(); zb.lean = 0.22; zb.headNod = -0.15; zb.handSpread = 0.55; zb.jaw = 0.9;
  }
  function pull(z) { const o = live.get(z.id); if (o) o.pullT = 0.8; }
  function hurt(z) { const o = live.get(z.id); if (o) o.hurtT = 0.5; }
  function clear() { for (const o of live.values()) layer.remove(o.zb.root); live.clear(); for (const b of bodies) layer.remove(b.o.zb.root); bodies.length = 0; }
  // the zombie models at a window (for the ending: they come through)
  function at(win) { return [...live.values()].filter(o => o.z.target === win && o.mode === 'window').map(o => o.zb); }
  function stats() { let near = 0; for (const o of live.values()) if (o.zb.near && o.zb.near.visible) near++; return { alive: live.size, bodies: bodies.length, near }; }

  return { load, sync, kill, pull, hurt, lunge, clear, at, stats, layer, get loaded() { return !!T; }, get templates() { return T; }, YD };
}
