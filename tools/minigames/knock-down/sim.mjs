// Knock-down game concept: the tumble. A structure in its pad's frame (u across, h up, w back) as rigid bodies in cannon-es.
// The prototype's rules, all in one place:
//   - the ball is a heavy sphere flying at the golf ball's real speed and angle (MINE.BALL);
//   - a crate the ball meets breaks and the ball flies on at 75% speed; a crate struck hard by anything else breaks too;
//   - a knocker is out when the ball passes within about 2 m of it, when something strikes it at 3.5 m/s or more, or
//     when it ends up 1.5 m below where it stood, 4 m from it, or off the pad (all at the Amateur's size);
//   - when four fifths of the timber, crates and carts are down (dropped, shoved off or broken), the knockers left
//     give up and run: the structure is cleared.
import * as C from 'cannon-es';
import './mine.js';
const M = globalThis.MINE;
const HIT = 3.5, BREAK = 6.5, NEAR = 1.9, FLAT = 0.8, DT = 1 / 90;

export function createSim(S, { awake = false, snap = M.SNAP, keep = M.KEEP } = {}) {      // snap: the ball breaks a timber piece it strikes at this speed (m/s) or more, and flies on with `keep` of its speed
  const k = S.k || 1, world = new C.World({ gravity: new C.Vec3(0, -9.81 * M.GRAV, 0) });
  world.allowSleep = !awake; world.solver.iterations = 14;      // sleep only holds a structure still before the first ball (see fire) world.solver.tolerance = 1e-4;
  world.defaultContactMaterial.friction = 0.6; world.defaultContactMaterial.restitution = 0.04;
  world.defaultContactMaterial.contactEquationStiffness = 1e8; world.defaultContactMaterial.contactEquationRelaxation = 4;
  const slick = new C.Material('slick'), base = world.defaultMaterial;
  world.addContactMaterial(new C.ContactMaterial(slick, base, { friction: 0.05, restitution: 0.02 }));
  const G = { BODY: 1, BALL: 2, CRATE: 4 };
  const fixed = (hx, hy, hz, x, y, z) => { const b = new C.Body({ mass: 0, shape: new C.Box(new C.Vec3(hx, hy, hz)), position: new C.Vec3(x, y, z), collisionFilterGroup: G.BODY, collisionFilterMask: 7 }); world.addBody(b); return b; };
  fixed(M.HW, 6, M.HD, 0, -6, 0);                         // the pad: a bench with a sheer front and sides
  fixed(M.HW + 6, 16, 3, 0, -13, M.HD + 3);                // the rock behind it
  const items = S.pieces.map(p => {
    const mat = M.MAT[p.m], [sx, sy, sz] = p.size, crate = !!mat.brittle;
    const b = new C.Body({ mass: mat.dens * sx * sy * sz, shape: new C.Box(new C.Vec3(sx / 2, sy / 2, sz / 2)), position: new C.Vec3(...p.pos),
      material: p.m === 'cart' ? slick : base, collisionFilterGroup: crate ? G.CRATE : G.BODY, collisionFilterMask: crate ? G.BODY | G.CRATE : 7,
      linearDamping: 0.02, angularDamping: p.m === 'knocker' ? 0.25 : 0.05, sleepSpeedLimit: 0.25, sleepTimeLimit: 0.4 });
    const it = { p, b, alive: true, out: false, why: '', start: p.pos.slice() };
    b.addEventListener('collide', e => {
      const v = Math.abs(e.contact.getImpactVelocityAlongNormal()), o = e.body;
      if (p.m === 'knocker' && !it.out) { if (o === ball.b) { it.out = true; it.why = 'ball'; } else if (v >= HIT && (o.mass === 0 || o.mass > b.mass * 0.3)) { it.out = true; it.why = 'struck'; } }
      if (crate && it.alive && v >= BREAK && (o.mass === 0 || o.mass > b.mass)) it.broken = true;
      if (M.CRUSH && p.m === 'timber' && it.alive && armed && o !== ball.b && v >= M.CRUSH && (o.mass === 0 || o.mass > b.mass * 0.5)) { it.broken = true; it.snappedBy = it.snappedBy || 'fall'; }
    });
    world.addBody(b); if (!awake) b.sleep(); return it;
  });
  const ball = { b: null, live: false, t: 0 }; let armed = false;      // nothing breaks before the first ball
  function fire(pos, vel) {
    if (ball.b) world.removeBody(ball.b);
    ball.b = new C.Body({ mass: M.BALL.mass * k ** 3, shape: new C.Sphere(M.BALL.r * k), position: new C.Vec3(...pos), velocity: new C.Vec3(...vel), collisionFilterGroup: G.BALL, collisionFilterMask: G.BODY, linearDamping: 0.01, angularDamping: 0.3 });
    ball.b.ccdSpeedThreshold = 1; world.addBody(ball.b); ball.live = true; ball.t = 0; ball.touched = false;
    armed = true; world.allowSleep = false;                                  // a tall tower with a leg gone starts to tip slowly: its lower pieces fell asleep in 0.4 s and held it up
    for (const it of items) if (it.alive) it.b.wakeUp();      // a sleeping body is solved as fixed on first contact, so the ball would bounce off it
    ball.snapped = 0;
    ball.b.addEventListener('collide', e => { if (e.body.mass > 0) ball.touched = true;
      const it = items.find(i => i.b === e.body); if (!snap || !it || it.p.m !== 'timber' || it.broken) return;
      if (ball.pre >= snap) { it.broken = true; it.snappedBy = 'ball'; ball.snapped++; ball.restore = ball.preV.scale(keep); } });
  }
  let time = 0;
  function step() {
    if (ball.live) { ball.pre = ball.b.velocity.length(); ball.preV = ball.b.velocity.clone(); ball.b.force.y += ball.b.mass * 9.81 * (M.GRAV - 1); }
    world.step(DT); time += DT;
    if (ball.live && ball.restore) { ball.b.velocity.copy(ball.restore); ball.restore = null; }
    if (ball.live) {
      ball.t += DT; const bp = ball.b.position;
      for (const it of items) if (it.alive && M.MAT[it.p.m].brittle) { const q = it.b.position, r = M.BALL.r * k + it.p.size[0] * 0.6; if ((bp.x - q.x) ** 2 + (bp.y - q.y) ** 2 + (bp.z - q.z) ** 2 < r * r) { it.broken = true; ball.b.velocity.scale(0.75, ball.b.velocity); ball.touched = true; } }
      for (const it of items) if (it.alive && it.p.m === 'knocker' && !it.out) { const q = it.b.position, r = (M.BALL.r + NEAR) * k; if ((bp.x - q.x) ** 2 + (bp.y - q.y) ** 2 + (bp.z - q.z) ** 2 < r * r) { it.out = true; it.why = 'ball'; ball.touched = true; } }
      if (bp.y < -20 || ball.t > 6) { world.removeBody(ball.b); ball.live = false; }
    }
    for (const it of items) {
      if (it.alive && it.broken) { it.alive = false; world.removeBody(it.b); for (const o of items) if (o.alive) o.b.wakeUp(); }
      if (it.alive && it.b.position.y < -30) { it.alive = false; it.gone = true; world.removeBody(it.b); }
    }
  }
  function run(sec) { const n = Math.round(sec / DT); let still = 0; for (let i = 0; i < n; i++) { step(); still = quiet() ? still + 1 : 0; if (i > 120 && !ball.live && still > 90) break; } judge(); }
  const quiet = () => items.every(it => !it.alive || (it.b.velocity.length() < 0.12 && it.b.angularVelocity.length() < 0.1));
  function judge() {
    for (const it of items) if (it.p.m === 'knocker' && !it.out) {
      const q = it.b.position, s = it.start;
      if (!it.alive || q.y < s[1] - 1.5 * k || Math.hypot(q.x - s[0], q.z - s[2]) > 4 * k || Math.abs(q.x) > M.HW || Math.abs(q.z) > M.HD || q.y < -1) { it.out = true; it.why = it.why || 'fell'; }
    }
    if (flat() >= FLAT) for (const it of items) if (it.p.m === 'knocker' && !it.out) { it.out = true; it.why = 'ran'; }
  }
  // how much of the structure is down: the share of timber, crates and carts that have dropped 1.5 m, been shoved 3 m, or are gone
  const isDown = it => { if (!it.alive) return true; const q = it.b.position, s = it.start; return q.y < s[1] - 1.5 * k || Math.hypot(q.x - s[0], q.z - s[2]) > 3 * k; };
  const build = items.filter(it => it.p.m !== 'knocker' && it.p.m !== 'stone');
  const flat = () => build.filter(isDown).length / build.length;
  const standing = () => build.filter(it => !isDown(it));
  const left = () => items.filter(it => it.p.m === 'knocker' && !it.out);
  // a knocker that is out is taken off the pad before the next ball
  function clearOut() { for (const it of items) if (it.p.m === 'knocker' && it.out && it.alive) { it.alive = false; world.removeBody(it.b); } }
  const poses = () => ({ t: +time.toFixed(3), ball: ball.live ? ball.b.position.toArray().map(v => +v.toFixed(2)) : null,
    items: items.map(it => it.alive ? { p: it.b.position.toArray().map(v => +v.toFixed(3)), q: it.b.quaternion.toArray().map(v => +v.toFixed(4)), out: it.out || undefined } : null) });
  return { world, items, ball, fire, step, run, judge, left, clearOut, poses, flat, standing, get time() { return time; }, DT };
}
