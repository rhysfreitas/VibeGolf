// Cannon Duel, the pirate bay (global THREE). Place first (22 December 2026): a volcano's top fell in and the sea broke
// through one side. The islands are what is left of its rim, the bay is its crater, and the sun goes down in the breach;
// the port keeps to the lee of the rim with its fort on the headland. Drawn from pictures with depth (duel-plates.js;
// baked by tools/minigames/cannon-duel/bake/bay.py). Live: her whole ship riding the swell (the sea's own depth finds her
// waterline), her sails swaying, flags, crew, the lanterns on their line, the water, gulls, wreckage, smoke, splashes.
import { createPlateDuel } from './duel-plates.js';
import { PIRATE as F } from '../duel/scenes.js';
import { heave, sway } from '../cannon-duel-logic.js';

const MINE = [[-8.4, 1, -3.75], [-8, 6, -1], [8.4, 1, -3.75], [8, 6, -1], [-28, 12, 4.6], [28, 12, 4.6]], SMOKE = 0x9e6645, SEA = F.SEA;
export const createDuelPirate = container => createPlateDuel(container, {
  F, place: 'pirate', six: ['bow', 'fore', 'waist', 'main', 'mizzen', 'stern'], sized: ['fore', 'main', 'mizzen', 'cannon'], base: ['hull'],
  mine: ['m0', 'm1', 'm2', 'm3', null, null],
  flags: { redcloth: ['#b0241c', null, '#e8d6b0'], blackcloth: ['#17151b', null, '#d8cbb4'] }, flagTint: [1.15, 0.92, 0.80],
  light: { hemi: [0xffc9a0, 0x7a5a50, 0.9], key: { color: 0xffb070, int: 0.7, pos: [-200, 120, -300], target: [0, 0, -100] }, fills: [[0xffb899, 0.35, [60, 90, 160]]] },
  plate: {
    uniforms: { uGone: { value: new THREE.Vector2(0, 0), glsl: 'uniform vec2 uGone;' }, uLift: { load: 'duel_pirate_lift', value: null, glsl: 'uniform sampler2D uLift;' } },
    // the sea: each patch of it looks a little to either side as the waves go by, and its glints come and go
    glsl: `if (kind == 2.0) {
        vec2 w = vec2(pn(P.xz * vec2(0.16, 0.42) + vec2(uTime * 0.35, uTime * 0.55)), pn(P.xz * vec2(0.30, 0.21) - vec2(uTime * 0.42, uTime * 0.25))) - 0.5, q2 = q + w * vec2(0.9, 1.5) / max(z, 14.0) * 0.5;
        if (floor(texture2D(uZ, q2).b * 255.0 + 0.5) == 2.0) col = pow(texture2D(uC, q2).rgb, vec3(2.2));
        float l = dot(col, vec3(0.33)); col *= 1.0 + smoothstep(0.10, 0.6, l) * 1.1 * (pn(P.xz * vec2(1.3, 2.6) + vec2(uTime * 1.9, -uTime * 1.3)) - 0.42);
      } else if (z < 16.0) col *= mix(vec3(1.0), pow(texture2D(uLift, q).rgb, vec3(1.0)) * 4.0, mix(uGone.x, uGone.y, smoothstep(-1.2, 1.2, P.x)));`,
  },
  setup({ L, lay, put, scene, THEIRS, MINEG, dust, volley, bloom, burst, birds, plate, cv }) {
    let gunN = 0, hv = 0; const lift = plate.mesh.material.uniforms.uGone.value, want = new THREE.Vector2(), gulls = [birds(-190, 50, -430, 9, 0x4a3430), birds(260, 70, -520, 7, 0x4a3430)];
    put('lanterns', [0, 0, 0], { swing: [6.1, 0.9, 7.9, 0.30] }, MINEG);
    /* her stays: from the bowsprit to the foremast, and mast to mast, wherever both ends still stand */
    const [s0, s1] = L.meta.sprit, along = k => s0.map((v, i) => v + (s1[i] - v) * k), sg = new THREE.BufferGeometry(), sp = new Float32Array(12 * 3), stays = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ color: 0x1c130d, fog: false, toneMapped: false })); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); stays.frustumCulled = false; THEIRS.add(stays);
    let mask = 63, size = 1; const at = (i, h, lean) => { const p = F.PIECES[i], y = p.h * h * size; return [p.x - Math.sin(lean) * y, p.gy + y, -p.d]; };
    function rig(lean) { let k = 0; const line = (a, b) => { sp.set(a, k * 3); sp.set(b, k * 3 + 3); k += 2; }, on = i => mask >> i & 1;
      if (on(0) && on(1)) { line(along(0.93), at(1, 0.8, lean)); line(along(0.6), at(1, 0.46, lean)); } if (on(1) && on(3)) line(at(1, 0.46, lean), at(3, 0.8, lean)); if (on(3) && on(4)) line(at(3, 0.4, lean), at(4, 0.8, lean));
      sg.setDrawRange(0, k); sg.attributes.position.needsUpdate = true; }
    /* what a fallen piece leaves on the water beside her: broken boards and spars, a barrel */
    const FL = new THREE.Group(), wood = [0x5a3a24, 0x8a6240, 0x3a261a].map(c => new THREE.MeshLambertMaterial({ color: c })), wrecks = F.PIECES.slice(0, 6).map((p, i) => { const g = new THREE.Group(), rnd = (a, b) => { const s = Math.sin(a * 12.9 + b * 78.2 + i) * 43758.5; return s - Math.floor(s); }; g.position.set(p.x + 2, SEA, -p.d + 17);
      for (let k = 0; k < 11; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.35 + rnd(k, 1) * 0.4, 0.16, 1.6 + rnd(k, 2) * 3), wood[k % 3]); m.position.set((rnd(k, 3) - 0.5) * 17, 0.06, (rnd(k, 4) - 0.5) * 9); m.rotation.set((rnd(k, 6) - 0.5) * 0.25, rnd(k, 5) * 3, (rnd(k, 7) - 0.5) * 0.4); g.add(m); }
      if (p.h > 20) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 13, 9), wood[2]); m.rotation.set(0, rnd(3, 3) * 2, Math.PI / 2 - 0.02); m.position.set(3, 0.1, 1); g.add(m); }
      g.visible = false; FL.add(g); return g; }); scene.add(FL);
    const rings = [], ringG = new THREE.RingGeometry(0.72, 1, 40); ringG.rotateX(-Math.PI / 2);
    function splash(p) { if (!p || p[1] > SEA + 1.5) return; dust(p[0], SEA + 0.8, p[2], 0xffe6d0, 7, 1.5, 6); const m = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: 0xffe2c4, transparent: true, opacity: 0.5, depthWrite: false, fog: false })); m.position.set(p[0], SEA + 0.5, p[2]); scene.add(m); rings.push({ m, t: 0 }); }
    return {
      groundAt: () => SEA, surfaceAt: () => 'water', splash,
      layout(setup) { size = setup.size || 1; },
      show(them, me) { mask = them; wrecks.forEach((w, i) => { w.visible = !(them >> i & 1); }); want.set((me & 3) === 3 ? 0 : 1, (me & 12) === 12 ? 0 : 1); lift.copy(want); },
      knock(i, p) { bloom(p.x, p.y + hv, -p.d + p.dp / 2, 26, 0xffc890, 0.5); burst(p.x, p.y + hv, -p.d + p.dp / 2, i === 6 ? 0xffd45a : 0xffe2b0, 2.6, 24); dust(p.x, p.gy + hv + p.h * 0.3, -p.d + 5, SMOKE, 14, p.w * 0.32, 4); },
      mineHit(i) { const m = MINE[i]; bloom(...m, 5, 0xffc890, 0.4); burst(...m, 0xffe0c0, 0.5, 9); dust(m[0], Math.max(0.5, m[1] - 2), m[2], SMOKE, 7, 1.4, 1.5); },
      fire() { gunN ^= 1; const x = gunN ? -4.9 : 5.1, z = gunN ? -4.6 : -4.8; bloom(x, 1.15, z, 2.4); dust(x, 1.1, z - 0.4, 0xd89a68, 5, 0.5, 1.2); },
      theyFire(q) { bloom(q[0], q[1], q[2], 12); dust(q[0], q[1], q[2] + 1.5, 0xd08c5c, 8, 1.9, 2.4); },
      theirGun() { const w = F.PIECES[2]; return [w.x + 4, SEA + 6.2 + hv, -w.d + 11]; },
      minePos: i => MINE[i],
      ending(won) { if (won) volley(this._p().map(p => [p.x, p.gy + p.h * 0.4, -p.d + 5]), { n: 18, smoke: SMOKE, r: 7, size: 2.6 }); else volley(MINE.slice(0, 4), { n: 16, smoke: SMOKE, r: 2, size: 0.6, speed: 8, hex: 0xff9a50 }); },
      animate(clock, dt, t) {
        hv = heave(F, t); THEIRS.position.y = hv; const lean = -sway(F, t) / 22; for (const k of ['fore', 'main', 'mizzen']) lay[k].rotation.z = lean; rig(lean);
        FL.position.y = Math.sin(clock * 0.9) * 0.12 + 0.2; for (const w of gulls) w(clock);
        for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.t += dt; r.m.scale.setScalar(1 + r.t * 5); r.m.material.opacity = 0.5 * Math.max(0, 1 - r.t / 1.8); if (r.t > 1.8) { scene.remove(r.m); r.m.material.dispose(); rings.splice(i, 1); } }
      },
    };
  },
});
