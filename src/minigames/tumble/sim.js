// Tumble Tower: the tumble (ported from the prototype, tools/minigames/knock-down/sim.mjs; keep the two in step). A build in its pad's frame (u across, h up, w back) as rigid bodies in cannon-es.
// The rules, all in one place (the numbers are in tumble-logic.js):
//   - the ball is a heavy sphere flying at the golf ball's real speed and angle (MINE.BALL; a level can make it bigger);
//   - timber the ball strikes at SNAP or more breaks and the ball flies on with KEEP of its speed; timber that lands, or is
//     struck by something heavy, at CRUSH or more breaks too;
//   - a crate the ball meets breaks and the ball flies on at 75% speed; a crate struck hard by anything else breaks;
//   - a powder keg blows up when the ball meets it, when something heavy strikes it, or when another keg's blast reaches it:
//     timber and crates within KEG.rb break, goblins there are out, and everything within KEG.rp is thrown outward;
//   - timber can be rotten (it breaks at any speed, and when anything lands on it) or iron-bound (it takes two hits);
//   - a boulder is a rock ball held on a shelf by a timber block; freed, it rolls down its slide and through timber as a bucket does;
//   - rock steps, shelves and slides are fixed ground;
//   - a hung load (a rock bucket, or a platform with goblins on it, on a rope under a bridge) hangs still until its rope is cut: the ball passes through the
//     rope or strikes the bucket, a blast reaches it, or its beam breaks or drops. Then it falls, and breaks what it lands on;
//   - a goblin is out when the ball passes within about 2 m of it, when something strikes it at 3.5 m/s or more, when a
//     blast reaches it, or when it ends up 1.5 m below where it stood, 4 m from it, or off the pad (at the Amateur's size);
//   - when FLAT of the timber, crates, carts and kegs is down (dropped, shoved off or broken), the goblins left give up
//     and run: the build is cleared. The last goblin runs once LAST of it is down.
import * as C from '../../../vendor/cannon-es/cannon-es.js';
import * as M from '../tumble-logic.js';

const HIT = 3.5, BREAK = 6.5, NEAR = 1.9, DT = 1 / 90;

export function createSim(S, { awake = false, snap, keep, flatAt = (S.lv && S.lv.flat) || M.FLAT } = {}) {
  // the scene's materials (tumble-logic's THEMES): what the breakable role breaks at, how many hits it takes, what the ball keeps, friction
  const T = M.THEMES[S.theme || 'mine'] || M.THEMES.mine, KEG = { ...M.KEG, ...(T.keg || {}) }, CRUSH = T.crush || M.CRUSH, HITS = T.hits || 1, dens = m => (T.mat[m] && T.mat[m].dens) || M.MAT[m].dens;
  if (snap === undefined) snap = T.snap || M.SNAP;
  if (keep === undefined) keep = Math.min(0.92, ((S.lv && S.lv.keep) || M.KEEP) * (T.keepMul || 1));
  const k = S.k || 1, kb = k * M.BASE, RB = (S.lv && S.lv.r) || 1, world = new C.World({ gravity: new C.Vec3(0, -9.81 * M.GRAV, 0) });
  world.allowSleep = !awake; world.solver.iterations = 14;      // sleep only holds a build still before the first ball (see fire)
  world.defaultContactMaterial.friction = T.fr; world.defaultContactMaterial.restitution = 0.04;
  world.defaultContactMaterial.contactEquationStiffness = 1e8; world.defaultContactMaterial.contactEquationRelaxation = 4;
  const slick = new C.Material('slick'), base = world.defaultMaterial;
  world.addContactMaterial(new C.ContactMaterial(slick, base, { friction: 0.05, restitution: 0.02 }));
  const G = { BODY: 1, BALL: 2, CRATE: 4 };
  const fixed = (hx, hy, hz, x, y, z) => { const b = new C.Body({ mass: 0, shape: new C.Box(new C.Vec3(hx, hy, hz)), position: new C.Vec3(x, y, z), collisionFilterGroup: G.BODY, collisionFilterMask: 7 }); world.addBody(b); return b; };
  const posts = {};
  fixed(M.HW, 6, M.HD, 0, -6, 0);                         // the pad: a bench with a sheer front and sides
  fixed(M.HW + 6, 16, 3, 0, -13, M.HD + 3);                // the rock behind it
  for (const g of S.ground || []) { const b = fixed(g.size[0] / 2, g.size[1] / 2, g.size[2] / 2, g.pos[0], g.pos[1], g.pos[2] || 0); if (g.rot) b.quaternion.setFromAxisAngle(new C.Vec3(0, 0, 1), g.rot); if (g.arm) posts[g.arm] = b; }      // rock steps, shelves and slides
  const blasts = [], events = [];
  const rot2 = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  const items = S.pieces.map(p => {
    const mat = M.MAT[p.m], [sx, sy, sz] = p.size, soft = !!(mat.brittle || mat.boom), mass = dens(p.m) * sx * sy * sz * (p.ball ? 0.52 : 1), hung = p.hang !== undefined || !!p.arm, rotten = p.str === 'rotten', tough = p.str === 'tough';
    // an arm: one body made of its beam (or log) and the parts fixed to it, about their shared centre of mass
    let arm = null; if (p.arm) { const ps = [{ off: [0, 0], size: p.size, mass: (p.dens || dens(p.m)) * sx * sy * sz }].concat((p.parts || []).map(q => ({ off: q.off, size: q.size, mass: (q.dens || dens(q.m)) * q.size[0] * q.size[1] * q.size[2] })));
      const mt = ps.reduce((a, q) => a + q.mass, 0), com = [0, 1].map(k => ps.reduce((a, q) => a + q.mass * q.off[k], 0) / mt), Iz = ps.reduce((a, q) => a + q.mass * ((q.size[0] ** 2 + q.size[1] ** 2) / 12 + (q.off[0] - com[0]) ** 2 + (q.off[1] - com[1]) ** 2), 0), c = rot2(com, p.rot || 0);
      arm = { ps, mass: mt, com, Iz, at: [p.pos[0] + c[0], p.pos[1] + c[1], 0] }; }
    const b = new C.Body({ mass: hung ? 0 : mass, shape: arm ? undefined : p.ball ? new C.Sphere(sx / 2) : new C.Box(new C.Vec3(sx / 2, sy / 2, sz / 2)), position: new C.Vec3(...(arm ? arm.at : p.pos)),
      material: p.m === 'cart' || p.tag === 'shot' ? slick : base, collisionFilterGroup: soft ? G.CRATE : G.BODY, collisionFilterMask: soft ? G.BODY | G.CRATE : 7,
      linearDamping: 0.02, angularDamping: p.m === 'goblin' ? 0.25 : 0.05, sleepSpeedLimit: 0.25, sleepTimeLimit: 0.4 });
    if (arm) for (const q of arm.ps) b.addShape(new C.Box(new C.Vec3(q.size[0] / 2, q.size[1] / 2, q.size[2] / 2)), new C.Vec3(q.off[0] - arm.com[0], q.off[1] - arm.com[1], 0));
    if (p.rot) b.quaternion.setFromAxisAngle(new C.Vec3(0, 0, 1), p.rot);
    const it = { p, b, alive: true, out: false, why: '', start: arm ? arm.at.slice() : p.pos.slice(), hung, mass: arm ? arm.mass : mass, arm };
    b.addEventListener('collide', e => {
      const v = Math.abs(e.contact.getImpactVelocityAlongNormal()), o = e.body, heavy = f => o.mass === 0 || o.mass > b.mass * f;
      if (hung && it.hung) { if (ball.b && o === ball.b) it.cut = p.arm ? 'struck' : 'ball'; return; }
      if (p.m === 'goblin' && !it.out) { if (o === ball.b) { it.out = true; it.why = 'ball'; } else if (v >= HIT && heavy(0.3)) { it.out = true; it.why = 'struck'; } }
      if (mat.brittle && it.alive && v >= BREAK && heavy(1)) it.broken = true;
      if (mat.boom && it.alive && armed && v >= BREAK && heavy(1)) it.fuse = it.fuse || time;
      if (mat.boom && it.alive && armed && v >= 2.5 && o.mass > 0) { const q = items.find(i => i.b === o); if (q && q.p.arm) it.fuse = it.fuse || time; }      // an arm's basket coming down on a keg sets it off
      if (CRUSH && p.m === 'timber' && !tough && it.alive && armed && o !== ball.b && v >= (rotten ? Math.min(4, CRUSH) : CRUSH) && heavy(0.5)) { it.broken = true; it.snappedBy = it.snappedBy || 'fall'; }
      if (((hung && !it.hung && (p.m === 'load' || p.punch)) || p.ball) && it.pre >= M.ROPE.punch) { const q = items.find(i => i.b === o); if (q && q.alive && q.p.m === 'timber' && !q.broken) { if (q.p.str === 'tough' && !q.hit1) q.hit1 = true; else { q.broken = true; q.snappedBy = p.ball ? 'boulder' : p.arm ? 'log' : 'bucket'; if (p.arm) it.restoreW = it.preW * M.ROPE.keep; else it.restore = it.preV.scale(p.ball ? M.ROPE.roll : M.ROPE.keep); } } }      // a falling bucket or a rolling boulder goes through timber as the ball does      // a falling bucket goes through timber as the ball does
    });
    world.addBody(b); if (!awake) b.sleep(); return it;
  });
  const ball = { b: null, live: false, t: 0, r: M.BALL.r * k * RB }; let armed = false, time = 0;      // nothing breaks before the first ball
  function fire(pos, vel) {
    if (ball.b) world.removeBody(ball.b);
    ball.b = new C.Body({ mass: M.BALL.mass * k ** 3 * RB * RB, shape: new C.Sphere(ball.r), position: new C.Vec3(...pos), velocity: new C.Vec3(...vel), collisionFilterGroup: G.BALL, collisionFilterMask: G.BODY, linearDamping: 0.01, angularDamping: 0.3 });
    ball.b.ccdSpeedThreshold = 1; world.addBody(ball.b); ball.live = true; ball.t = 0; ball.touched = false;
    armed = true; world.allowSleep = false;                   // a tall tower with a leg gone starts to tip slowly: asleep, its lower pieces held it up
    for (const it of items) if (it.alive) it.b.wakeUp();      // a sleeping body is solved as fixed on first contact, so the ball would bounce off it
    ball.snapped = 0; steps = 0; still = 0; firedAt = time; acc = 0;
    ball.b.addEventListener('collide', e => { if (e.body.mass > 0) ball.touched = true;
      const it = items.find(i => i.b === e.body);
      if (T.soak && it && it.p.m === 'stone' && it.alive && !it.broken && !it.p.ball && ball.pre >= 3) { it.broken = true; it.snappedBy = 'soak'; ball.restore = ball.preV.scale(0.04); ball.soaked = true; return; }      // packed snow: the ball buries itself and that block crumbles
      if (!snap || !it || it.p.m !== 'timber' || it.broken) return;
      const st = it.p.str; if (ball.pre < (st === 'rotten' ? 0 : snap)) return;      // rotten (cracked) breaks at any speed; iron-bound takes one hit more
      it.hitN = (it.hitN || 0) + 1; if (st !== 'rotten' && it.hitN < HITS + (st === 'tough' ? 1 : 0)) { it.hit1 = true; return; }
      it.broken = true; it.snappedBy = 'ball'; ball.snapped++; ball.restore = ball.preV.scale(st === 'rotten' ? 0.9 : keep); });
  }
  const d2 = (a, q) => (a.x - q.x) ** 2 + (a.y - q.y) ** 2 + (a.z - q.z) ** 2;
  function boom(it) {       // a keg goes up
    const c = it.b.position.clone(), rb = KEG.rb * kb, rp = KEG.rp * kb, rc = KEG.rc * kb; it.alive = false; it.blown = true; world.removeBody(it.b); blasts.push({ p: c.toArray(), t: time }); events.push({ kind: 'boom', i: it.p.i, at: c.toArray() });
    for (const o of items) { if (!o.alive) continue; const d = Math.sqrt(d2(o.b.position, c));
      if (d < rb) { if (o.p.m === 'timber' && o.p.str === 'tough' && !o.hit1) o.hit1 = true; else if (o.p.m === 'timber' || M.MAT[o.p.m].brittle) { o.broken = true; o.snappedBy = o.snappedBy || 'blast'; } if (o.p.m === 'goblin' && !o.out) { o.out = true; o.why = 'blast'; } if (o.hung) o.cut = 'blast'; }
      if (d < rc && o.p.m === 'keg' && o.fuse === undefined) o.fuse = time;
      if (d < rp && !o.hung) { const f = KEG.kick * (1 - d / rp) * (o.p.m === 'stone' || o.p.m === 'load' ? 0.35 : 1), dir = o.b.position.vsub(c); dir.y += rp * 0.25; dir.normalize(); o.b.wakeUp(); o.b.velocity.vadd(dir.scale(f), o.b.velocity); } }
  }
  function release(it, why) { const b = it.b, p = it.p; it.hung = false; it.cutBy = why; it.cutAt = time; events.push({ kind: 'release', i: p.i, why }); b.mass = it.mass; b.type = C.Body.DYNAMIC; b.updateMassProperties(); b.velocity.setZero(); b.angularVelocity.setZero(); b.wakeUp();
    if (it.arm) { const A = it.arm, pl = [p.pl[0] - A.com[0], p.pl[1] - A.com[1]], w = rot2(p.pl, p.rot || 0), P = new C.Vec3(p.pos[0] + w[0], p.pos[1] + w[1], 0), post = posts[p.armId] || fixedPoint(P);
      b.inertia.set(A.Iz * 4, A.Iz * 4, A.Iz); b.invInertia.set(1 / (A.Iz * 4), 1 / (A.Iz * 4), 1 / A.Iz); b.updateInertiaWorld(true); b.angularDamping = 0.12;
      const h = new C.HingeConstraint(post, b, { pivotA: P.vsub(post.position), pivotB: new C.Vec3(pl[0], pl[1], 0), axisA: new C.Vec3(0, 0, 1), axisB: new C.Vec3(0, 0, 1), collideConnected: false, maxForce: 1e9 }); world.addConstraint(h); it.hinge = h; } }
  const fixedPoint = P => { const q = new C.Body({ mass: 0, position: P.clone(), collisionFilterGroup: 0, collisionFilterMask: 0 }); world.addBody(q); return q; };
  function step() {
    if (ball.live) { ball.pre = ball.b.velocity.length(); ball.preV = ball.b.velocity.clone(); ball.b.force.y += ball.b.mass * 9.81 * (M.GRAV - 1); }
    for (const it of items) if (it.alive && (((it.p.m === 'load' || it.p.punch) && !it.hung) || it.p.ball)) { it.pre = it.b.velocity.length(); it.preV = it.b.velocity.clone(); it.preW = it.b.angularVelocity.z; }
    world.step(DT); time += DT;
    for (const it of items) if (it.restore) { if (it.alive) it.b.velocity.copy(it.restore); it.restore = null; }
    for (const it of items) if (it.restoreW !== undefined) { it.b.angularVelocity.set(0, 0, it.restoreW); it.restoreW = undefined; }
    if (ball.live && ball.restore) { ball.b.velocity.copy(ball.restore); ball.restore = null; }
    if (ball.live) {
      ball.t += DT; const bp = ball.b.position;
      for (const it of items) if (it.alive && (M.MAT[it.p.m].brittle || M.MAT[it.p.m].boom)) { const r = ball.r + it.p.size[0] * 0.6; if (d2(bp, it.b.position) < r * r) { ball.touched = true; if (M.MAT[it.p.m].boom) it.fuse = it.fuse || time - 1; else { it.broken = true; ball.b.velocity.scale(T.crateKeep || 0.75, ball.b.velocity); } } }
      for (const it of items) if (it.alive && it.p.m === 'goblin' && !it.out) { const r = ball.r + NEAR * k; if (d2(bp, it.b.position) < r * r) { it.out = true; it.why = 'ball'; ball.touched = true; } }
      for (const it of items) if (it.alive && it.hung && it.p.arm) { const p = it.p, r = ball.r + M.ROPE.near * kb, bo = rot2(p.basket.off, p.rot || 0);
        if (p.tie && bp.y > p.tie.h0 && bp.y < p.tie.h1 + ball.r && (bp.x - p.tie.u) ** 2 + bp.z ** 2 < r * r) { it.cut = 'rope'; ball.touched = true; }
        if ((bp.x - p.pos[0] - bo[0]) ** 2 + (bp.y - p.pos[1] - bo[1]) ** 2 + bp.z ** 2 < (ball.r + p.basket.r) ** 2) { it.cut = 'basket'; ball.touched = true; } }
      for (const it of items) if (it.alive && it.hung && !it.p.arm) { const q = it.b.position, top = q.y + it.p.size[1] / 2, r = ball.r + M.ROPE.near * kb; if (bp.y > top && bp.y < top + it.p.rope + ball.r && (bp.x - q.x) ** 2 + (bp.z - q.z) ** 2 < r * r) { it.cut = 'ball'; ball.touched = true; } }
      if (bp.y < -20 || ball.t > 6) { world.removeBody(ball.b); ball.live = false; }
    }
    if (armed) for (const it of items) if (it.alive && it.hung) { const a = items[it.p.anchor];
      if (it.cut) { if (a && a.alive && it.p.arm && !a.broken) { a.broken = true; a.snappedBy = 'jolt'; } release(it, it.cut); } else if (!a) continue; else if (!a.alive || Math.hypot(a.b.position.x - a.start[0], a.b.position.y - a.start[1], a.b.position.z - a.start[2]) > M.ROPE.slack * kb) release(it, 'beam'); }
    for (const it of items) if (it.arm && !it.hung && it.p.arm === 'swing' && time - it.cutAt > 2.4) it.b.angularDamping = 0.75;      // the log's first swing is free; after it, it settles
    for (const it of items) if (it.alive && it.fuse !== undefined && time >= it.fuse + (it.fuse < time - 0.5 ? 0 : KEG.fuse)) boom(it);
    for (const it of items) {
      if (it.alive && it.broken) { it.alive = false; events.push({ kind: 'break', i: it.p.i, at: it.b.position.toArray(), m: it.p.m }); world.removeBody(it.b); for (const o of items) if (o.alive) o.b.wakeUp(); }
      if (it.alive && it.b.position.y < -30) { it.alive = false; it.gone = true; world.removeBody(it.b); }
      if (it.alive && it.out && it.p.m === 'goblin') { it.alive = false; it.popped = time; events.push({ kind: 'pop', i: it.p.i, at: it.b.position.toArray(), why: it.why }); world.removeBody(it.b); }      // a goblin that is out pops: it is not left in the way of what is falling
    }
  }
  // real time: step at DT, at most maxSteps a frame (a slow frame plays a little slower rather than jumping)
  let acc = 0, still = 0, steps = 0, firedAt = 0;
  function tick(dt, maxSteps = 8) { acc += dt; let n = 0; while (acc >= DT && n < maxSteps) { step(); acc -= DT; n++; steps++; still = quiet() ? still + 1 : 0; } if (n >= maxSteps) acc = 0; }
  // done: everything still; or every goblin out and 3.5 s gone (the fall can finish while the next ball comes); or 8 s (Claude's)
  const settled = () => (steps > 120 && !ball.live && still > 90) || (time - firedAt > 3.5 && !left().length) || time - firedAt > 8;
  function run(sec) { const n = Math.round(sec / DT); let still = 0; for (let i = 0; i < n; i++) { step(); still = quiet() ? still + 1 : 0; if (i > 120 && !ball.live && still > 90) break; } judge(); }
  const quiet = () => items.every(it => !it.alive || it.hung || (it.b.velocity.length() < 0.12 && it.b.angularVelocity.length() < 0.1));
  function judge() {
    for (const it of items) if (it.p.m === 'goblin' && !it.out) {
      const q = it.b.position, s = it.start;
      if (!it.alive || q.y < s[1] - 1.5 * k || Math.hypot(q.x - s[0], q.z - s[2]) > 4 * k || Math.abs(q.x) > M.HW || Math.abs(q.z) > M.HD || q.y < -1) { it.out = true; it.why = it.why || 'fell'; }
    }
    if (flat() >= flatAt) for (const it of items) if (it.p.m === 'goblin' && !it.out) { it.out = true; it.why = 'ran'; }
    { const L = items.filter(it => it.p.m === 'goblin' && !it.out); if (L.length === 1 && S.goblins > 2 && flat() >= M.LAST) { L[0].out = true; L[0].why = 'ran'; } }
  }
  // how much of the build is down: the share of timber, crates, carts and kegs that have dropped 1.5 m, been shoved 3 m, or are gone
  const isDown = it => { if (!it.alive) return true; const q = it.b.position, s = it.start; return q.y < s[1] - 1.5 * k || Math.hypot(q.x - s[0], q.z - s[2]) > 3 * k; };
  const parts = items.filter(it => !['goblin', 'stone', 'load', 'arm'].includes(it.p.m) && !it.p.platform);
  const flat = () => parts.filter(isDown).length / parts.length;
  const standing = () => parts.filter(it => !isDown(it));
  const left = () => items.filter(it => it.p.m === 'goblin' && !it.out);
  // a goblin that is out is taken off the pad before the next ball
  function clearOut() { for (const it of items) if (it.p.m === 'goblin' && it.out && it.alive) { it.alive = false; world.removeBody(it.b); } }
  const poses = () => ({ t: +time.toFixed(3), ball: ball.live ? ball.b.position.toArray().map(v => +v.toFixed(2)) : null, br: ball.r,
    blasts: blasts.filter(b => time - b.t < 0.45).map(b => ({ p: b.p.map(v => +v.toFixed(2)), age: +(time - b.t).toFixed(2) })),
    items: items.map(it => it.alive ? { p: (it.arm ? it.b.position.vsub(it.b.quaternion.vmult(new C.Vec3(it.arm.com[0], it.arm.com[1], 0))) : it.b.position).toArray().map(v => +v.toFixed(3)), q: it.b.quaternion.toArray().map(v => +v.toFixed(4)), out: it.out || undefined, hung: it.hung || undefined } : null) });
  return { world, items, ball, blasts, events, tick, settled, fire, step, run, judge, left, clearOut, poses, flat, standing, isDown, get time() { return time; }, DT };
}
