// The Shooting Gallery's shared drawing (global THREE): what every scene has. A scene module (backwoods-camp.js,
// oldwest-town.js) calls createGalleryScene with its data (src/minigames/gallery/<scene>.js), its light, its ground
// and rock colours, and a `scenery(ctx)` function that adds what is its own (water, buildings, plants, the skyline).
// Shared here: the ground, the rock (every slab as stacked faceted stones inside the outline the ball hits), the booth
// that frames the view, the targets as see-through plates with a glowing dot, their stub gags, claim marks, sparks
// and picking. Every scene is drawn to its approved grey-box (tools/minigames/shooting-gallery/): port it, and keep
// it looking at least as good as that grey-box's tee render.
//
// API: setLayout(lay) · setAim(i|null) · hitTarget(i, { bull }) · surprise(name) · setOwner(i, mark|null)
//      setLive(bay) · burst(p, color) · pick(ndcX, ndcY) → target index or -1 · animate(clock, dt)

import { createStage, rng } from '../../world/stage.js';
import { slabR, floorBelow, groundFor } from '../gallery-logic.js';

export function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
}

// opts: { sky (createStage options), ground: { lo, hi } (rgb 0-1 at the floor and on the far hills), rock (hex tones),
// wood, dark, tin (hex), sign (the beam's sign text), scenery(ctx) → { animate?(clock, dt), setLayout?(lay) } }
export function createGalleryScene(container, SC, opts) {
  const GY = SC.GY;
  const st = createStage(container, opts.sky);
  const { scene } = st;
  const R = rng(77), col = new THREE.Color();
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });
  const glow = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
  const shadowed = (o, cast = true) => { o.traverse(m => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } }); return o; };
  st.aimShadows(new THREE.Vector3(0, 0, -70));
  const wood = std(opts.wood || 0x8b6a4a), darkWood = std(opts.dark || 0x5e4734), tin = std(opts.tin || 0x8d6a52, { roughness: 0.7 });
  const prop = (w, h, d, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof m === 'number' ? std(m) : m); o.position.set(x, y, z); o.rotation.y = ry; scene.add(shadowed(o)); return o; };
  const beam = (a, b, w = 0.5, m = wood) => { // a timber between two points
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), o = new THREE.Mesh(new THREE.BoxGeometry(w, L, w), m);
    o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); o.castShadow = true; scene.add(o); return o;
  };
  // would something h tall standing at (x, y, d) hide part of a plate from the tee? (plants and props keep clear)
  const rects = SC.TARGETS.map(t => { const Z = t.d + 4.5; return { u: t.x / Z, v: (t.y - 1.6) / Z, w: t.w * 1.35 / Z, h: t.h * 1.35 / Z, d: t.d }; });
  const hides = (x, y, d, h, wide = 0.26) => {
    const Z = d + 4.5, u = x / Z, v0 = (y - 1.6) / Z, v1 = (y + h - 1.6) / Z, hw = h * wide / Z;
    return rects.some(r => d < r.d + 3 && Math.abs(u - r.u) < hw + r.w / 2 + 0.008 && v1 > r.v - r.h / 2 - 0.008 && v0 < r.v + r.h / 2 + 0.008);
  };

  /* ---------------- the ground: the creek bottom, rising to hills past the canyon ---------------- */
  const physGround = groundFor(SC), GLO = opts.ground.lo, GHI = opts.ground.hi;
  const far = (x, z) => { const d = -z, out = Math.max(Math.abs(x) - 120, d - 250, -d - 40, 0); return GY + Math.min(1, out / 160) ** 1.6 * 70; };
  // what the ball's shadow lands on: the highest surface under it (deck, rock tops, the cabin's roof, the ground)
  const groundAt = (x, z) => Math.max(floorBelow(SC, x, 1e4, z), physGround(x, z));
  {
    const g = new THREE.PlaneGeometry(2, 2, 160, 160); g.rotateX(-Math.PI / 2);
    const P = g.attributes.position, cols = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      const u = P.getX(i), v = P.getZ(i), x = 140 * u + 2200 * Math.sign(u) * Math.abs(u) ** 4, z = -90 + 170 * v + 2200 * Math.sign(v) * Math.abs(v) ** 4;
      P.setXYZ(i, x, far(x, z) - 0.02, z);
      const h = (far(x, z) - GY) / 70, n = (R() - 0.5) * 0.04;
      col.setRGB(GLO[0] + (GHI[0] - GLO[0]) * h + n, GLO[1] + (GHI[1] - GLO[1]) * h + n, GLO[2] + (GHI[2] - GLO[2]) * h + n).convertSRGBToLinear(); cols.set([col.r, col.g, col.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, std(0xffffff, { vertexColors: true, roughness: 1 })); m.receiveShadow = true; scene.add(m);
  }


  /* ---------------- rock: every slab as stacked ledge stone, faceted, one merged mesh ---------------- */
  // The grey-box's look (book 2, the one Rhys approved): each slab is a pile of flat stones about 2.5 m thick, every
  // stone a 13-sided block with its own turn, size and tone, a little narrower at its top than at its foot so the next
  // one overhangs it. No stone reaches out past the outline the ball hits (gallery-logic.js slabR); the top stone of a
  // slab is nearly the full outline, so a target on a ledge stands on rock you can see.
  {
    const pos = [], cl = [];
    const ROCK = opts.rock.map(c => new THREE.Color(c));
    const c0 = new THREE.Color(), c1 = new THREE.Color();
    const tri = (a, b, c, k) => { pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) cl.push(k.r, k.g, k.b); };
    for (const s of SC.SLABS) {
      const N = s.p > 2 ? 24 : 13;
      const y0 = s.y0 <= GY ? GY - 1 : s.y0, n = Math.max(1, Math.round((s.y1 - y0) / 2.6)), h = (s.y1 - y0) / n, ph = R() * 6.283;
      for (let i = 0; i < n; i++) {
        const top = i === n - 1, k = top ? 0.99 : 0.9 + 0.09 * R(), turn = ph + i * 0.7, ox = top ? 0 : (R() - 0.5) * s.rx * 0.03, od = top ? 0 : (R() - 0.5) * s.rz * 0.03;
        const ya = y0 + h * i, yb = ya + h, lo = [], hi = [];
        for (let j = 0; j < N; j++) {
          const a = turn + j / N * 6.2832, f = slabR(s, a) * k * (1 - (s.p > 2 ? 0.02 : 0.035) * R()), x = Math.cos(a) * s.rx, d = Math.sin(a) * s.rz;
          lo.push([s.x + ox + x * f, ya, -(s.d + od + d * f)]); hi.push([s.x + ox + x * f * 0.93, yb, -(s.d + od + d * f * 0.93)]);
        }
        c0.copy(ROCK[(i + s.tone + (R() < 0.5 ? 1 : 0)) % ROCK.length]).multiplyScalar(0.92 + R() * 0.16).convertSRGBToLinear();
        c1.copy(c0).multiplyScalar(1.06);
        const mid = [s.x + ox, yb, -(s.d + od)];
        for (let j = 0; j < N; j++) {
          const j2 = (j + 1) % N;
          tri(lo[j], lo[j2], hi[j], c0); tri(hi[j], lo[j2], hi[j2], c0);   // the stone's face
          tri(mid, hi[j], hi[j2], c1);                                    // its top
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, std(0xffffff, { vertexColors: true, roughness: 1, envMapIntensity: 0.5 })); shadowed(m); scene.add(m);
  }


  /* ---------------- the scene's own scenery ---------------- */
  const own = opts.scenery({ THREE, scene, st, SC, GY, R, std, glow, shadowed, prop, beam, wood, darkWood, tin, canvasTex, far, groundAt, hides }) || {};

  /* ---------------- the booth: a timber frame round you (posts, beam, braces, lanterns, counters, plank deck) ---------------- */
  const B = SC.BOOTH, lanterns = [], mats = [];
  {
    const g = new THREE.Group(), W = B.x1 - B.x0, cx = (B.x0 + B.x1) / 2, depth = B.back + B.front, cz = (B.back - B.front) / 2;
    const planks = canvasTex(512, 64, (c, w, h) => { for (let k = 0; k < 16; k++) { c.fillStyle = k % 2 ? '#a98561' : '#9d7a58'; c.fillRect(k * w / 16, 0, w / 16, h); c.fillStyle = 'rgba(60,40,24,0.35)'; c.fillRect(k * w / 16, 0, 2, h); } });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(W, 0.3, depth), [wood, wood, new THREE.MeshStandardMaterial({ map: planks, roughness: 0.9 }), wood, wood, wood]); deck.position.set(cx, -0.15, cz); g.add(deck);
    // stilts down to the creek
    for (const x of [B.x0 + 0.3, cx, B.x1 - 0.3]) for (const z of [-B.front + 0.3, B.back - 0.3]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, -GY, 0.5), darkWood); p.position.set(x, GY / 2 - 0.3, z); g.add(p); }
    // corner posts, the front beam, the roof with its battens
    for (const x of [B.x0 + 0.25, B.x1 - 0.25]) for (const z of [-B.front + 0.25, B.back - 0.25]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, B.roof.front, 0.5), darkWood); p.position.set(x, B.roof.front / 2, z); g.add(p); }
    const fb = new THREE.Mesh(new THREE.BoxGeometry(W, B.beam.y1 - B.beam.y0, 0.42), darkWood); fb.position.set(cx, (B.beam.y0 + B.beam.y1) / 2, -B.front + 0.21); g.add(fb);
    const sign = canvasTex(1024, 96, (c, w, h) => { c.fillStyle = '#3a2618'; c.fillRect(0, 0, w, h); c.fillStyle = '#f1e2c0'; c.textAlign = 'center'; c.font = '700 62px "Rye", Georgia, serif'; c.fillText(opts.sign || 'SHOOTING GALLERY', w / 2, 70); });
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.7, (B.beam.y1 - B.beam.y0) * 0.9), new THREE.MeshStandardMaterial({ map: sign, roughness: 0.8 })); sg.position.set(cx, (B.beam.y0 + B.beam.y1) / 2, -B.front - 0.01); sg.rotation.y = Math.PI; g.add(sg);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, 0.14, depth + 0.8), tin); roof.position.set(cx, B.roof.front + 0.36, cz); roof.rotation.x = -0.06; g.add(roof);
    for (let x = B.x0 + 0.3; x < B.x1; x += 0.52) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, depth + 0.6), std(0x6f5240)); r.position.set(x, B.roof.front + 0.27, cz); r.rotation.x = -0.06; g.add(r); }
    // the frame you see from your mat: a post either side of the view (the right one hangs from the beam, clear of
    // the next bays' heads), each with a knee brace and a lantern
    const you = B.bays[B.you], zf = -B.front + 0.21;
    for (const sx of [-1, 1]) {
      const px = you + sx * 5.25, real = px < B.x0 + 0.6 || px > B.x1 - 0.6;
      if (!real) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.46, B.beam.y0 - 2.5, 0.46), darkWood); p.position.set(px, (B.beam.y0 + 2.5) / 2, zf); g.add(p); }
      const kn = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.26, 0.26), darkWood); kn.position.set(px - sx * 0.55, B.beam.y0 - 0.5, zf); kn.rotation.z = sx * 0.8; g.add(kn);
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), glow(0xffd27a)); l.position.set(px - sx * 1.0, B.beam.y0 - 0.95, zf); g.add(l); lanterns.push(l);
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.55, 0.04), std(0x222222)); h.position.set(px - sx * 1.0, B.beam.y0 - 0.5, zf); g.add(h);
    }
    // the back wall, side counters and rails
    const back = new THREE.Mesh(new THREE.BoxGeometry(W, B.roof.front, 0.2), darkWood); back.position.set(cx, B.roof.front / 2, B.back); g.add(back);
    for (const [x0, x1] of [[B.x0, B.bays[0] - 1.5], [B.bays[3] + 1.5, B.x1]]) { const c = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, B.counter, depth - 1), wood); c.position.set((x0 + x1) / 2, B.counter / 2, cz + 0.5); g.add(c); }
    for (const x of [B.x0 + 0.1, B.x1 - 0.1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, depth), wood); r.position.set(x, 1.1, cz); g.add(r); }
    // the bays: a mat each, a number on the beam
    B.bays.forEach((x, k) => {
      const mat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.03, 1.0), std(0x3f7a45, { roughness: 1 })); mat.position.set(x, 0.015, 0.3); g.add(mat); mats.push(mat);
      const num = canvasTex(64, 64, (c) => { c.fillStyle = '#f1e2c0'; c.beginPath(); c.arc(32, 32, 28, 0, 7); c.fill(); c.fillStyle = '#3a2618'; c.textAlign = 'center'; c.font = '700 40px Georgia, serif'; c.fillText(String(k + 1), 32, 46); });
      const n = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36), new THREE.MeshBasicMaterial({ map: num, toneMapped: false })); n.position.set(x, (B.beam.y0 + B.beam.y1) / 2, -B.front + 0.43); g.add(n);
    });
    scene.add(shadowed(g));
  }


  /* ---------------- the targets: see-through plates facing the tee, each with its glowing dot ---------------- */
  // As in the grey-box: a plate is a faint pane with a dark outline, so the camp shows through the crowd of them; the
  // dot is the bright thing. (The art pass turns each into its prop or critter; the plate stays the hit shape.)
  const plates = [], dotMat = () => new THREE.MeshBasicMaterial({ color: 0x2fe04a, toneMapped: false, transparent: true, opacity: 0.95, fog: false, depthWrite: false });
  const plateTex = star => canvasTex(256, 200, (g) => {
    g.fillStyle = 'rgba(255,250,236,0.30)'; g.strokeStyle = 'rgba(30,26,24,0.85)'; g.lineWidth = 7;
    g.beginPath(); g.moveTo(46, 6); g.arcTo(250, 6, 250, 194, 40); g.arcTo(250, 194, 6, 194, 40); g.arcTo(6, 194, 6, 6, 40); g.arcTo(6, 6, 250, 6, 40); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(20,70,28,0.9)'; g.lineWidth = 6; g.beginPath(); g.arc(128, 100, 43, 0, 7); g.stroke();
    g.strokeStyle = 'rgba(20,70,28,0.45)'; g.lineWidth = 4; g.beginPath(); g.arc(128, 100, 60, 0, 7); g.stroke();
    if (star) { g.fillStyle = '#d6281f'; g.font = 'bold 54px sans-serif'; g.fillText('★', 192, 62); }
  });
  const paneMat = star => new THREE.MeshBasicMaterial({ map: plateTex(star), transparent: true, fog: false, depthWrite: false, toneMapped: false });
  const pane = paneMat(false), paneStar = paneMat(true), paneShy = new THREE.MeshBasicMaterial({ color: 0x282420, transparent: true, opacity: 0.35, fog: false, depthWrite: false });
  for (const t of SC.TARGETS) {
    const g = new THREE.Group(), face = new THREE.Group(); g.add(face);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), t.hidden ? paneShy : t.surprise ? paneStar : pane);   // the pane is what a tap picks
    plate.position.z = 0.1; plate.renderOrder = 2; face.add(plate);
    let dot = null, eyes = null;
    if (!t.hidden) { dot = new THREE.Mesh(new THREE.CircleGeometry(1, 32), dotMat()); dot.position.z = 0.2; dot.renderOrder = 3; face.add(dot); }
    else { // the shy one: no dot, just two eyes in the dark
      eyes = new THREE.Group(); for (const x of [-0.17, 0.17]) { const e = new THREE.Mesh(new THREE.CircleGeometry(0.08, 16), glow(0xf2c230)); e.position.set(x, 0.0, 0.2); eyes.add(e); } face.add(eyes);
    }
    const mark = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, toneMapped: false })); mark.visible = false; g.add(mark);
    g.rotation.y = Math.atan2(-t.x, t.d);   // face the tee
    scene.add(g);
    plates.push({ t, g, face, plate, dot, eyes, mark, anim: null, owner: null });
  }

  // the aim marker: a chevron bobbing over the target you're aiming at
  const aimMark = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.2, 4), glow(0xffe27a)); aimMark.rotation.x = Math.PI; aimMark.visible = false; scene.add(aimMark);
  let aimI = -1, lay = null;

  function setLayout(L) {
    lay = L; if (own.setLayout) own.setLayout(L);
    L.targets.forEach((t, k) => {
      const P = plates[k];
      P.g.position.set(t.x, 0, t.z);
      P.face.position.y = t.y; P.plate.scale.set(t.w, t.h, 1);
      if (P.dot) P.dot.scale.setScalar(t.bullR);
      if (P.eyes) P.eyes.scale.setScalar(Math.min(t.w, t.h));
      P.mark.position.y = t.y + t.h / 2 + 1.6; P.mark.scale.setScalar(Math.max(2.2, Math.hypot(t.x, t.z) / 40));
    });
  }

  /* ---------------- hits, gags (stubbed), surprises, claims ---------------- */
  const GAG_LEN = { pop: 1.4, spin: 1.6, flip: 1.8, swing: 1.6, rock: 1.6, shake: 1.2 };
  function hitTarget(i, { bull = false } = {}) {
    const P = plates[i]; if (!P) return;
    P.anim = { kind: P.t.gag, t: 0, len: GAG_LEN[P.t.gag] || 1.4, bull };
    burst([P.t.x, P.face.position.y, -P.t.d + 0.4], bull ? 0x7dff8a : 0xffe0a0, bull ? 90 : 50);
  }
  function wake(i, delay = 0) { const P = plates[i]; if (P && !P.anim) P.anim = { kind: 'pop', t: -delay, len: 1.2 }; }
  let flash = 0;
  function surprise(name) {
    const s = SC.SURPRISES[name]; if (!s) return;
    const ids = s.wakes === 'all' ? plates.map((p, k) => k) : plates.filter(p => s.wakes.includes(p.t.name)).map(p => p.t.i);
    ids.forEach((k, n) => wake(k, 0.4 + n * 0.04));
    if (name === 'Lookout bell' || name === 'Dinner triangle') flash = 3;
  }
  // a claim mark over a plate: { label, color, locked } or null (shapes and a padlock, so it reads without colour)
  const markCache = new Map();
  function markTex(m) {
    const key = `${m.label}|${m.color}|${m.locked}`; if (markCache.has(key)) return markCache.get(key);
    const tex = canvasTex(128, 128, (c, w) => {
      c.fillStyle = m.color; c.strokeStyle = '#111'; c.lineWidth = 6;
      c.beginPath(); c.arc(64, 56, 40, 0, 7); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '800 44px "Saira Semi Condensed", sans-serif'; c.fillText(m.label, 64, 72);
      if (m.locked) { c.fillStyle = '#111'; c.fillRect(82, 80, 36, 30); c.strokeStyle = '#111'; c.lineWidth = 6; c.beginPath(); c.arc(100, 80, 11, Math.PI, 0); c.stroke(); c.fillStyle = '#ffd54a'; c.fillRect(88, 86, 24, 18); }
      void w;
    });
    markCache.set(key, tex); return tex;
  }
  function setOwner(i, m) {
    const P = plates[i]; if (!P) return; P.owner = m;
    P.mark.visible = !!m; if (m) { P.mark.material.map = markTex(m); P.mark.material.needsUpdate = true; }
    if (P.dot) P.dot.material.color.set(m && m.locked ? 0xffb81f : 0x2fe04a);
  }
  function setLive(bay) { mats.forEach((m, k) => m.material.color.set(k === bay ? 0x467f3e : 0x2c4229)); }

  /* ---------------- sparks on a hit ---------------- */
  const bursts = [];
  function burst(p, color = 0xffe0a0, n = 60) {
    const pos = new Float32Array(n * 3), vel = [];
    for (let k = 0; k < n; k++) { pos.set(p, k * 3); const a = R() * 6.283, e = R() * 1.3; vel.push([Math.cos(a) * Math.cos(e) * 5, 3 + R() * 6, Math.sin(a) * Math.cos(e) * 5]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const P = new THREE.Points(g, new THREE.PointsMaterial({ color, size: 0.5, transparent: true, depthWrite: false, toneMapped: false }));
    P.frustumCulled = false; scene.add(P); bursts.push({ P, vel, t: 0 });
  }

  /* ---------------- picking: which plate is under a tap ---------------- */
  const ray = new THREE.Raycaster(), faces = plates.map(p => p.plate);
  function pick(nx, ny) {
    ray.setFromCamera({ x: nx, y: ny }, st.camera);
    const h = ray.intersectObjects(faces, false)[0];
    if (h) return plates.findIndex(p => p.plate === h.object);
    // else the nearest plate on screen within a thumb's width
    let best = -1, bd = 0.09; const v = new THREE.Vector3();
    plates.forEach((p, k) => { if (p.t.hidden) return; v.set(p.t.x, p.face.position.y, -p.t.d).project(st.camera); const d = Math.hypot(v.x - nx, (v.y - ny) * 0.6); if (v.z < 1 && d < bd) { bd = d; best = k; } });
    return best;
  }

  const api = {
    ...st, groundAt, surfaceAt: () => 'fairway', setLayout, hitTarget, surprise, setOwner, setLive, burst, pick, plates,
    setAim(i) { aimI = i == null ? -1 : i; aimMark.visible = aimI >= 0; },
    animate(clock, dt) {
      flash = Math.max(0, flash - dt);
      lanterns.forEach((l, k) => l.material.color.setRGB(1, 0.82, 0.48).multiplyScalar(flash > 0 ? (Math.floor(clock * 8 + k) % 2 ? 2 : 0.6) : 1 + 0.08 * Math.sin(clock * 7 + k * 2)));
      if (own.animate) own.animate(clock, dt);
      for (const P of plates) {
        // the dot breathes, so it reads as lit from far off
        if (P.dot) P.dot.material.opacity = 0.8 + 0.2 * Math.sin(clock * 2.4 + P.t.i);
        const A = P.anim, f = P.face;
        f.position.x = 0; f.rotation.set(0, 0, 0);
        if (P.dot) P.dot.position.set(0, 0, 0.2);
        if (!A) continue;
        A.t += dt; if (A.t < 0) continue;
        const u = Math.min(1, A.t / A.len), e = Math.sin(u * Math.PI), h = lay ? lay.targets[P.t.i].h : P.t.h, w = lay ? lay.targets[P.t.i].w : P.t.w;
        if (A.kind === 'pop') f.position.y = (lay ? lay.targets[P.t.i].y : P.t.y) + e * h * 0.5;
        else if (A.kind === 'spin') f.rotation.y = u * Math.PI * 2;
        else if (A.kind === 'flip') f.rotation.x = -Math.min(1, Math.sin(u * Math.PI) * 1.6) * Math.PI / 2;
        else if (A.kind === 'swing') f.rotation.y = Math.sin(u * Math.PI * 3) * (1 - u) * 1.1;
        else if (A.kind === 'rock') f.rotation.z = Math.sin(u * Math.PI * 4) * (1 - u) * 0.35;
        else f.position.x = Math.sin(A.t * 55) * (1 - u) * w * 0.04;
        if (u >= 1) { P.anim = null; f.position.y = lay ? lay.targets[P.t.i].y : P.t.y; }
      }
      if (aimI >= 0 && lay) { const t = lay.targets[aimI], k = Math.max(1, Math.hypot(t.x, t.z) / 45); aimMark.scale.setScalar(k); aimMark.position.set(t.x, t.y + t.h / 2 + 1.2 * k + Math.sin(clock * 4) * 0.3 * k, t.z); aimMark.rotation.y = clock * 1.5; }
      for (let k = bursts.length - 1; k >= 0; k--) {
        const b = bursts[k]; b.t += dt; const P = b.P.geometry.attributes.position;
        for (let i = 0; i < b.vel.length; i++) { const v = b.vel[i]; v[1] -= 9 * dt; P.array[i * 3] += v[0] * dt; P.array[i * 3 + 1] += v[1] * dt; P.array[i * 3 + 2] += v[2] * dt; }
        P.needsUpdate = true; b.P.material.opacity = Math.max(0, 1 - b.t / 1.6);
        if (b.t > 1.6) { scene.remove(b.P); b.P.geometry.dispose(); b.P.material.dispose(); bursts.splice(k, 1); }
      }
    },
  };
  return api;
}
