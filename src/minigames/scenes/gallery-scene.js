// The Shooting Gallery's drawing, all three scenes (global THREE). Place first, 22 December 2026 (Rhys picked the look
// tests): the tee never moves, so each place is a picture with depth (src/world/plate.js), modelled and lit offline from
// one cause: the camp a creek cut, the town a wash cut, the carnival one clockwork. Every target is a cut-out of the
// same render standing at its own distance, so it can play its gag, fall when it's spent, glide, and grow or shrink with
// the difficulty; its shadow and its reflection are a patch of the picture that goes when it does. The markings (the
// bullseye, the corners of everything that counts as a hit, the yardage sign) are live.
//
// Changing the stance, a target's place or anything in a scene means rendering again:
// tools/minigames/shooting-gallery/bake/ (README there). gallery/sheet-<scene>.js says where each cut-out is.
//
// API: ready · setLayout(lay) · moveTargets(lay, dt) · setYards(i, yd) · setSpent(i, on) · setAim(i|null)
//      hitTarget(i, { bull }) · surprise(name) · setOwner(i, mark|null) · burst(p, color) · pick(nx, ny) · animate(clock, dt)

import { createStage, rng } from '../../world/stage.js';
import { createPlate } from '../../world/plate.js';
import { floorBelow, groundFor } from '../gallery-logic.js';

// the two eyes the pictures are rendered from (bake/gal.py `eyecam`, bake/pack.py EYE: change them together): the
// game's own stance, 4.5 m behind the ball and 1.6 m up, and the projector's, over the ball and level
const T23 = Math.tan(23 * Math.PI / 180);
export const EYES = {
  wide: { at: [0, 1.6, 4.5], pitch: Math.atan2(1.6, 4.5) - Math.atan(0.9 * T23), span: [-2.5 * T23, 2.5 * T23, -T23, T23] },
  screen: { at: [0, 1.6, 0], pitch: 0, span: [-1, 1, -0.42, 1460 / 1280 - 0.42] },
};

const LOOK = {
  backwoods: { tag: { bg: '#5a3d24', fg: '#f6e8c6', edge: '#2a1b0e' } },
  oldwest: { tag: { bg: '#e9dcc0', fg: '#3a2a1c', edge: '#6b523c' } },     // a painted board
  carnival: { tag: { bg: '#7a1f22', fg: '#ffe9a8', edge: '#f2d27a' } },
};
// round things turn about their own middle when they spin, and some never quite stop: name → radians a second at rest
const WHEELS = { 'Windmill wheel': 0.35, 'Headframe wheel': 0, 'Star spinner 1': 0.3, 'Star spinner 2': -0.3, 'Pinwheel': 0.7, 'Wheel hub': 0, 'Jackpot star': 0, 'Sheriff’s star': 0 };
// what stirs on its own: [kind, how much (metres or radians), how fast]
const STIR = {
  'Carousel horse 1': ['bob', 0.3, 1.5, 0], 'Carousel horse 2': ['bob', 0.3, 1.5, 2.1], 'Carousel horse 3': ['bob', 0.3, 1.5, 4.2],
  'Swing chair 1': ['hang', 0.05, 1.1, 0], 'Swing chair 2': ['hang', 0.05, 1.1, 1.4], 'Tire swing': ['hang', 0.05, 0.9, 0], 'Long johns': ['hang', 0.03, 1.3, 0], 'Hoist bucket': ['hang', 0.03, 0.8, 0],
  'Fishing bobber': ['bob', 0.10, 1.7, 0], 'Canoe': ['rock', 0.012, 0.9, 0], 'Tumbleweed': ['rock', 0.05, 1.2, 0],
};

export function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
}

export function createGalleryScene(container, SC, SHEET) {
  const st = createStage(container, { elev: 40, sunInt: 1.6, exposure: 0.8, hemiInt: 0.9 });
  const { scene, renderer } = st, R = rng(77), L = LOOK[SC.ID] || LOOK.backwoods;
  st.sky.visible = false; scene.fog = null; renderer.shadowMap.enabled = false; renderer.toneMapping = THREE.NoToneMapping;
  const flashU = { value: 0, glsl: 'uniform float uFlash;' };
  const plate = createPlate('gallery_' + SC.ID, {
    eyes: EYES, uniforms: { uFlash: flashU },
    // 7 the pond and the pools stir; 8 the bulbs run along their rows; lit things surge when a surprise goes off
    glsl: `if (kind == 7.0) { float n = pn(vec2(P.x * 1.1, P.z * 0.5 + uTime * 0.45)) * 0.6 + pn(P.xz * vec2(3.7, 1.6) + vec2(uTime * 0.5, -uTime * 0.35)) * 0.4; col *= 0.84 + 0.32 * n; }
      else if (kind == 8.0) { float k = 0.5 + 0.5 * sin(P.x * 0.9 + P.y * 0.7 - uTime * 4.2); col *= mix(vec3(0.80, 0.68, 0.50), vec3(1.0), mix(k, step(0.0, sin(uTime * 22.0)), uFlash)); }
      else if (kind == 6.0) col *= 1.0 + uFlash * 0.5 * sin(uTime * 18.0);`,
  });
  scene.add(plate.mesh);
  const E = EYES[plate.eye], eye = new THREE.Vector3(...E.at), cp = Math.cos(E.pitch), sp = Math.sin(E.pitch), REC = SHEET[plate.eye];
  let sheetReady; const loaded = new Promise(ok => { sheetReady = ok; });
  const sheet = new THREE.TextureLoader().load(`assets/plates/gallery_${SC.ID}_${plate.eye}_t.webp`, sheetReady, undefined, sheetReady);
  sheet.encoding = THREE.sRGBEncoding; sheet.generateMipmaps = false; sheet.minFilter = THREE.LinearFilter;

  /* ---------------- the cut-outs ---------------- */
  // a world point as tangents from the picture's axis, and its depth along the axis; and back
  const toPic = (x, y, z) => { const dy = y - eye.y, dz = eye.z - z, f = dz * cp - dy * sp; return [(x - eye.x) / f, (dy * cp + dz * sp) / f, f]; };
  const toWorld = (a, b, F, out) => out.set(eye.x + a * F, eye.y + (b * cp - sp) * F, eye.z - (cp + b * sp) * F);
  const quad = (x0, y0, x1, y1, uv) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([uv[0], uv[1], uv[0] + uv[2], uv[1], uv[0] + uv[2], uv[1] + uv[3], uv[0], uv[1] + uv[3]], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); return g;
  };
  const cardMat = new THREE.MeshBasicMaterial({ map: sheet, transparent: true, alphaTest: 0.02, toneMapped: false, fog: false, side: THREE.DoubleSide });
  const v3 = new THREE.Vector3();
  function cutOut(t) { // the target's own picture, standing on its foot; the place it had in the render is where it stands at rest
    const like = t.ride === 'ducks' ? 'Duck 1' : /^Ore cart/.test(t.name) ? 'Ore cart 1' : t.name, rec = REC[SC.TARGETS.find(q => q.name === like).i];
    if (!rec) return null;
    const at = rec.pose ? [rec.pose[0], rec.pose[1], -rec.pose[2]] : [t.x, t.y - t.h / 2, -t.d], [a0, b0] = toPic(...at), F = rec.F, r = rec.r;
    const g = new THREE.Group(), mv = new THREE.Group(), m = new THREE.Mesh(quad((r[0] - a0) * F, (r[1] - b0) * F, (r[2] - a0) * F, (r[3] - b0) * F, rec.uv), cardMat);
    g.rotation.x = -E.pitch; g.add(mv); mv.add(m); m.frustumCulled = false; scene.add(g);
    if (!rec.pose) toWorld(a0, b0, F, g.position);
    let patch = null;
    if (rec.puv) { // what it does to the place behind it: drawn on the picture itself, under everything live
      const D = 40, q = rec.pr; patch = new THREE.Mesh(quad(q[0] * D, q[1] * D, q[2] * D, q[3] * D, rec.puv), new THREE.MeshBasicMaterial({ map: sheet, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
      patch.rotation.x = -E.pitch; toWorld(0, 0, D, patch.position); patch.renderOrder = -19; patch.frustumCulled = false; scene.add(patch);
    }
    // F: how far its front stands from the eye; h, w: its size; mid: its middle over its foot, where a wheel turns
    return { g, mv, m, patch, F, ahead: rec.pose ? toPic(...at)[2] - F : 0, h: (r[3] - r[1]) * F, lo: (r[1] - b0) * F, mid: (t.h / 2) * F / toPic(...at)[2], wheel: t.name in WHEELS, idle: WHEELS[t.name] || 0, stir: STIR[t.name], turn: 0 };
  }

  /* ---------------- the markings ---------------- */
  const corners = star => canvasTex(256, 200, g => {
    const path = () => { g.beginPath(); for (const [x, sx] of [[7, 1], [249, -1]]) for (const [y, sy] of [[7, 1], [193, -1]]) { g.moveTo(x, y + sy * 34); g.lineTo(x, y); g.lineTo(x + sx * 34, y); } };
    g.lineCap = 'round'; g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 9; path(); g.stroke(); g.strokeStyle = 'rgba(255,244,218,0.95)'; g.lineWidth = 4; path(); g.stroke();
    if (star) { g.fillStyle = '#ffd54a'; g.strokeStyle = 'rgba(0,0,0,0.75)'; g.lineWidth = 6; g.font = 'bold 46px sans-serif'; g.textAlign = 'center'; g.strokeText('★', 222, 58); g.fillText('★', 222, 58); }
  });
  const bull = (glow, core) => canvasTex(160, 160, g => {
    // the whole of it is the dot: land anywhere inside the outer ring and it pays double
    const ring = (r, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(80, 80, r, 0, 7); g.stroke(); };
    ring(69, 21, 'rgba(12,8,8,0.55)'); ring(69, 14, 'rgba(248,240,222,0.98)'); ring(56, 12, 'rgba(206,28,20,0.98)');
    const q = g.createRadialGradient(80, 80, 2, 80, 80, 50); q.addColorStop(0, core); q.addColorStop(0.42, glow); q.addColorStop(0.75, glow.replace(/[\d.]+\)$/, '0.3)')); q.addColorStop(1, glow.replace(/[\d.]+\)$/, '0.08)')); g.fillStyle = q; g.beginPath(); g.arc(80, 80, 50, 0, 7); g.fill();
  });
  const flat = o => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false, ...o });
  const box = flat({ map: corners(false) }), boxStar = flat({ map: corners(true) }), boxShy = flat({ opacity: 0 }), dotGo = flat({ map: bull('rgba(64,235,92,0.95)', '#f2ffee') }), dotLocked = flat({ map: bull('rgba(255,184,31,0.95)', '#fff6d8') });
  const TAG = L.tag, tagCache = new Map(), one = new THREE.PlaneGeometry(1, 1);
  const tagTex = n => {
    if (!tagCache.has(n)) tagCache.set(n, canvasTex(112, 52, (c, w, h) => {
      c.fillStyle = TAG.edge; c.beginPath(); c.roundRect(2, 2, w - 4, h - 4, 9); c.fill();
      c.fillStyle = TAG.bg; c.beginPath(); c.roundRect(6, 6, w - 12, h - 12, 6); c.fill();
      c.fillStyle = TAG.fg; c.font = '800 34px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), w / 2, h / 2 + 2);
    }));
    return tagCache.get(n);
  };

  const plates = [];
  for (const t of SC.TARGETS) {
    // `view` hangs at the eye and is scaled toward it, so a marking keeps its place and size as seen while it is drawn
    // just in front of its cut-out, however deep the thing it's painted on is
    const view = new THREE.Group(), g = new THREE.Group(), face = new THREE.Group(); view.position.copy(eye); view.add(g); g.add(face); scene.add(view);
    const pane = new THREE.Mesh(one, t.hidden ? boxShy : t.surprise ? boxStar : box); pane.renderOrder = 2; face.add(pane);   // what a tap picks
    let dot = null, eyes = null;
    if (!t.hidden) { dot = new THREE.Mesh(one, dotGo); dot.position.z = 0.02; dot.renderOrder = 3; face.add(dot); }
    const card = cutOut(t);
    if (!card && t.hidden) { eyes = new THREE.Group(); for (const x of [-0.13, 0.13]) { const e = new THREE.Mesh(new THREE.CircleGeometry(0.05, 16), flat({ color: 0xf2c230 })); e.position.x = x; eyes.add(e); } face.add(eyes); }
    const mark = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, toneMapped: false })); mark.visible = false; mark.renderOrder = 5; g.add(mark);
    const tag = new THREE.Mesh(one, flat({ depthTest: false })); tag.visible = false; tag.renderOrder = 6; face.add(tag);   // its yardage sign
    plates.push({ t, view, g, face, pane, dot, eyes, card, mark, tag, yd: null, spent: false, down: 0, tilt: 0, anim: null, owner: null, s: 1, fx: fxOf(t.says) });
  }
  // what flies off a target when it's hit, from what its gag says
  function fxOf(says = '') {
    const w = says.toLowerCase();
    return /splash|water|creek|suds|flood|leak|spring|pond|overflow/.test(w) ? 0x9fd4ff : /smoke|steam|soot|puff|dust|flour/.test(w) ? 0xd8d2c8 : /spark|fire|flare|flame|fuse|blow|bang/.test(w) ? 0xffa23a
      : /feather|crow|flap|wing|hoot|squawk|hawk|vulture|rooster|owl|eagle/.test(w) ? 0xf2efe6 : /coin|gold|nugget|ore|star|safe/.test(w) ? 0xffd54a : /leaf|leaves|acorn|pinecone|hay|straw/.test(w) ? 0xc9b060 : 0xffe0a0;
  }
  // the aim marker: a chevron bobbing over the target you're aiming at
  const aimMark = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.2, 4), new THREE.MeshBasicMaterial({ color: 0xffe27a, toneMapped: false, depthTest: false, transparent: true })); aimMark.rotation.x = Math.PI; aimMark.visible = false; aimMark.renderOrder = 7; scene.add(aimMark);
  let aimI = -1, lay = null;

  // stand a target at (x, y (its middle), z): its marking and, for one that moves, its cut-out
  function stand(P, x, y, z, h) {
    const f = toPic(x, y, z)[2], C = P.card, near = (C ? (P.t.moving ? f - C.ahead : C.F) - 0.35 : f - 0.35) * (SC.ID === 'carnival' ? 1 : 0.8);   // clear of a post in front (not at the carnival: the coaster passes in front of the rows)
    P.view.scale.setScalar(Math.max(0.2, near / f)); P.g.position.set(x - eye.x, y - eye.y, z - eye.z); P.g.rotation.y = Math.atan2(eye.x - x, eye.z - z);
    P.at = [x, y, z];
    // the sign keeps one size on screen (about 9 px of lettering on a phone), so far targets' signs are bigger in the world
    const s = 0.0185 * Math.hypot(x, z - 4.5); P.tag.scale.set(s * 2.15, s, 1); P.tag.position.set(0, -h / 2 + s * 0.3, 0.05);
    if (C && P.t.moving) { const [a, b, F] = toPic(x, y - h / 2, z); toWorld(a, b, F - C.ahead, C.g.position); }
  }
  function moveTargets(Lay, dt) {
    for (const t of Lay.targets) {
      if (!t.at) continue;
      const P = plates[t.i], c = t.at(dt); P.view.visible = !c.away; P.away = c.away; P.tilt = c.tilt || 0; stand(P, c.x, c.y, c.z, t.h);
    }
  }
  function setLayout(Lay) {
    lay = Lay;
    for (const t of Lay.targets) {
      const P = plates[t.i]; P.s = Lay.s; P.h = t.h; P.w = t.w; P.pane.scale.set(t.w, t.h, 1); if (P.dot) P.dot.scale.setScalar(t.bullR * 2.15); if (P.eyes) P.eyes.scale.setScalar(Math.min(t.w, t.h));
      P.away = !!t.away; P.view.visible = !t.away; stand(P, t.x, t.y, t.z, t.h);
      P.mark.position.y = t.h / 2 + 1.6; P.mark.scale.setScalar(Math.max(2.2, Math.hypot(t.x, t.z) / 40));
    }
  }
  function setYards(i, yd) {
    const P = plates[i]; if (!P || P.yd === yd) return; P.yd = yd;
    if (yd != null) { P.tag.material.map = tagTex(yd); P.tag.material.needsUpdate = true; }
    P.tag.visible = yd != null && !P.spent;
  }
  // a target the player up can't hit any more (hit already, their own, or locked): it falls flat and its marking goes
  function setSpent(i, on) {
    const P = plates[i]; if (!P || P.spent === !!on) return; P.spent = !!on;
    P.pane.visible = !on; if (P.dot) P.dot.visible = !on; P.tag.visible = !on && P.yd != null;
  }

  /* ---------------- hits, gags, surprises, claims ---------------- */
  const GAG_LEN = { pop: 1.4, spin: 1.8, flip: 1.6, swing: 1.6, rock: 1.6, shake: 1.2 };
  function hitTarget(i, { bull: b = false } = {}) {
    const P = plates[i]; if (!P) return;
    P.anim = { kind: P.t.gag, t: 0, len: GAG_LEN[P.t.gag] || 1.4 };
    P.dot ? P.dot.getWorldPosition(v3) : P.face.getWorldPosition(v3); burst([v3.x, v3.y, v3.z], b ? 0x7dff8a : P.fx, b ? 110 : 70);
  }
  function wake(i, delay = 0) { const P = plates[i]; if (P && !P.anim && !P.spent) P.anim = { kind: 'pop', t: -delay, len: 1.2 }; }
  let flash = 0;
  function surprise(name) {
    const s = SC.SURPRISES[name]; if (!s) return;
    const ids = s.wakes === 'all' ? plates.map((p, k) => k) : plates.filter(p => s.wakes.includes(p.t.name)).map(p => p.t.i);
    ids.forEach((k, n) => wake(k, 0.4 + n * 0.04));
    if (s.wakes === 'all' || SC.ID === 'carnival') flash = 3;
  }
  // a claim mark over a target: { label, color, locked } or null (shapes and a padlock, so it reads without colour)
  const markCache = new Map();
  function markTex(m) {
    const key = `${m.label}|${m.color}|${m.locked}`; if (markCache.has(key)) return markCache.get(key);
    const tex = canvasTex(128, 128, c => {
      c.fillStyle = m.color; c.strokeStyle = '#111'; c.lineWidth = 6; c.beginPath(); c.arc(64, 56, 40, 0, 7); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '800 44px "Saira Semi Condensed", sans-serif'; c.fillText(m.label, 64, 72);
      if (m.locked) { c.fillStyle = '#111'; c.fillRect(82, 80, 36, 30); c.strokeStyle = '#111'; c.lineWidth = 6; c.beginPath(); c.arc(100, 80, 11, Math.PI, 0); c.stroke(); c.fillStyle = '#ffd54a'; c.fillRect(88, 86, 24, 18); }
    });
    markCache.set(key, tex); return tex;
  }
  function setOwner(i, m) {
    const P = plates[i]; if (!P) return; P.owner = m;
    P.mark.visible = !!m; if (m) { P.mark.material.map = markTex(m); P.mark.material.needsUpdate = true; }
    if (P.dot) P.dot.material = m && m.locked ? dotLocked : dotGo;
  }

  const bursts = [];
  function burst(p, color = 0xffe0a0, n = 60, k = 1) {
    const pos = new Float32Array(n * 3), vel = [];
    for (let i = 0; i < n; i++) { pos.set(p, i * 3); const a = R() * 6.283, e = R() * 1.3; vel.push([Math.cos(a) * Math.cos(e) * 5 * k, (3 + R() * 6) * k, Math.sin(a) * Math.cos(e) * 5 * k]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const P = new THREE.Points(g, new THREE.PointsMaterial({ map: softTex, color, size: 0.7 * k, transparent: true, depthWrite: false, toneMapped: false })); P.renderOrder = 4;
    P.frustumCulled = false; scene.add(P); bursts.push({ P, vel, t: 0 });
  }

  /* ---------------- picking: which target is under a tap ---------------- */
  const ray = new THREE.Raycaster(), faces = plates.map(p => p.pane);
  function pick(nx, ny) {
    ray.setFromCamera({ x: nx, y: ny }, st.camera);
    for (const h of ray.intersectObjects(faces, false)) { const k = faces.indexOf(h.object); if (!plates[k].spent && !plates[k].away) return k; }
    // else the nearest one on screen within a thumb's width
    let best = -1, bd = 0.09;
    plates.forEach((p, k) => { if (p.t.hidden || p.spent || p.away) return; p.face.getWorldPosition(v3).project(st.camera); const d = Math.hypot(v3.x - nx, (v3.y - ny) * 0.6); if (v3.z < 1 && d < bd) { bd = d; best = k; } });
    return best;
  }

  /* ---------------- a little life, in front of the picture ---------------- */
  const softTex = canvasTex(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const ticks = [];
  const points = (n, o, step) => { // n soft points, moved by step(i, clock, set)
    const pos = new Float32Array(n * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const P = new THREE.Points(g, new THREE.PointsMaterial({ map: softTex, transparent: true, depthWrite: false, toneMapped: false, ...o })); P.frustumCulled = false; scene.add(P);
    ticks.push(clock => { for (let i = 0; i < n; i++) step(i, clock, (x, y, z) => { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; }); g.attributes.position.needsUpdate = true; }); return P;
  };
  const smoke = (x, y, z, o = {}) => points(14, { color: o.color || 0xb9b0b4, size: 4.5, opacity: 0.22 }, (i, c, set) => { const u = (c / 7 + i / 14) % 1; set(x + u * 4 + Math.sin(i * 7 + u * 5) * u, y + u * 10, z + Math.cos(i * 5 + u * 4) * u); });
  const flock = (cx, cy, cz, r, n, color, speed, span) => {
    const m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, toneMapped: false });
    for (let i = 0; i < n; i++) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.3, -1, 0, -0.2, 0, 0, -0.1, 0, 0, 0.3, 0, 0, -0.1, 1, 0, -0.2], 3));
      const b = new THREE.Mesh(g, m), ph = R() * 6.28, rr = r * (0.6 + R() * 0.5), hh = cy + (R() - 0.5) * r * 0.3, v = speed * (0.8 + R() * 0.5) * (i % 2 ? 1 : -1), P = g.attributes.position; b.scale.setScalar(span); scene.add(b);
      ticks.push(c => { const a = ph + c * v; b.position.set(cx + Math.cos(a) * rr, hh + Math.sin(c * 0.3 + ph) * 2, cz + Math.sin(a) * rr * 0.7); b.rotation.y = -a + (v > 0 ? 0 : Math.PI); const f = Math.sin(c * 5 + ph) * 0.5; P.setY(1, f); P.setY(5, f); P.needsUpdate = true; });
    }
  };
  const at = n => SC.TARGETS.find(t => t.name === n), puffs = [];
  if (SC.ID === 'backwoods') {
    const c = at('Chimney'), f = at('Campfire'); puffs.push(['Chimney', smoke(c.x, c.y + 2.6, -c.d - 1)], ['Campfire', smoke(f.x, f.y + 1.5, -f.d, { color: 0x8d8078 })]);
    const e = points(40, { color: 0xffb04a, size: 0.35, blending: THREE.AdditiveBlending }, (i, k, set) => { const u = (k * (0.25 + (i % 5) * 0.05) + i * 0.37) % 1; set(f.x + Math.sin(i * 9 + u * 6) * (0.4 + u), f.y - 1.6 + u * 6.5, -f.d - 1 + Math.cos(i * 4) * 0.5); }); puffs.push(['Campfire', e]);
    points(34, { color: 0xd8ff7a, size: 0.28, blending: THREE.AdditiveBlending }, (i, k, set) => { const on = Math.sin(k * 1.3 + i * 2.4) > 0.2; set(Math.sin(i * 12.9) * 22 + Math.sin(k * 0.3 + i) * 2, on ? -4.2 + (i % 7) * 0.7 + Math.sin(k * 0.7 + i * 3) * 0.5 : -80, -18 - (i % 11) * 4.5); });
    flock(10, 44, -260, 70, 5, 0x2a2630, 0.06, 3.4);
  } else if (SC.ID === 'oldwest') {
    flock(-20, 78, -260, 34, 3, 0x1f1a18, 0.08, 3.4);
    points(26, { color: 0xe2b48a, size: 5, opacity: 0.12 }, (i, k, set) => { const u = (k * 0.035 + i * 0.137) % 1; set(-50 + u * 120, -5.2 + (i % 4) * 0.5, -40 - (i % 9) * 11); });
  } else {
    let next = 4; const C = [0xff6a5a, 0xffd45a, 0x7ad0ff, 0xb48aff, 0x8affb0];   // fireworks over the wall, now and then
    ticks.push(k => { if (k > next) { next = k + 3 + R() * 6; burst([(R() - 0.5) * 190, 62 + R() * 26, -260], C[Math.floor(R() * 5)], 120, 5); } });
  }

  const physGround = groundFor(SC);
  return {
    ...st, plate, plates, ready: Promise.all([plate.ready, loaded]), groundAt: (x, z) => Math.max(floorBelow(SC, x, 1e4, z), physGround(x, z)), surfaceAt: () => 'fairway',
    setLayout, moveTargets, setYards, setSpent, hitTarget, surprise, setOwner, burst, pick,
    setAim(i) { aimI = i == null ? -1 : i; aimMark.visible = aimI >= 0; },
    animate(clock, dt) {
      plate.tick(clock); flash = Math.max(0, flash - dt); flashU.value = Math.min(1, flash);
      for (const f of ticks) f(clock, dt);
      for (const [n, o] of puffs) o.visible = !plates[at(n).i].spent;
      for (const P of plates) {
        const C = P.card, A = P.anim; if (P.dot && P.dot.visible) P.dot.scale.setScalar((lay ? lay.targets[P.t.i].bullR : 1) * 2.15 * (1 + 0.03 * Math.sin(clock * 2.4 + P.t.i)));   // it breathes
        const target = P.spent && !A ? 1 : 0; P.down += (target - P.down) * Math.min(1, dt * 7); if (P.down < 0.002) P.down = 0;
        let px = 0, py = 0, rz = P.tilt, ry = 0, sy = 1, pivot = 0;      // pivot: how far over its foot it turns about
        if (C) {
          if (C.stir && !P.spent) { const [k, amt, f, ph] = C.stir, w = Math.sin(clock * f + ph); if (k === 'bob') py += amt * w; else { rz += amt * w; pivot = k === 'hang' ? C.lo + C.h : 0; } }
          if (C.idle) C.turn += C.idle * dt;
        }
        if (A) {
          A.t += dt;
          if (A.t >= 0) {
            const u = Math.min(1, A.t / A.len), e = Math.sin(u * Math.PI), wob = k => Math.sin(u * Math.PI * k) * (1 - u), h = P.h || P.t.h, w = P.w || P.t.w;
            if (A.kind === 'pop') { py += Math.abs(Math.sin(u * Math.PI * 2)) * (1 - u) * h * 0.55; sy = 1 + 0.12 * wob(4); }
            else if (A.kind === 'spin') { if (C && C.wheel) C.turn += dt * 14 * (1 - u); else ry = (1 - (1 - u) ** 2) * Math.PI * 4; }
            else if (A.kind === 'flip') sy = 1 - 0.85 * Math.min(1, e * 1.5);
            else if (A.kind === 'swing') { rz += wob(5) * 0.45; pivot = C ? C.lo + C.h : h; }
            else if (A.kind === 'rock') { rz += wob(6) * 0.22; pivot = 0; }
            else px = Math.sin(A.t * 55) * (1 - u) * w * 0.045;
            if (u >= 1) P.anim = null;
          }
        }
        if (P.eyes) P.eyes.visible = !P.spent;
        if (!C) continue;
        C.g.visible = !P.away && P.down < 0.985; if (C.patch) { C.patch.material.opacity = 1 - P.down; C.patch.visible = P.down < 0.99; }
        if (!C.g.visible) continue;
        const s = P.s, z = C.wheel ? C.turn : rz, c = C.wheel ? C.mid : pivot, m = C.mv;
        // turned about a point `c` over its foot, then folded flat onto its foot as it goes down
        m.rotation.set(0, ry, z); m.position.set((px + Math.sin(z) * c * s), (py + (c - Math.cos(z) * c) * s) * (1 - P.down), 0); m.scale.set(s, s * sy * (1 - P.down), 1);
      }
      if (aimI >= 0 && lay) { const P = plates[aimI], [x, y, z] = P.at, k = Math.max(1, Math.hypot(x, z) / 45); aimMark.scale.setScalar(k); aimMark.position.set(x, y + P.h / 2 + 1.2 * k + Math.sin(clock * 4) * 0.3 * k, z); aimMark.rotation.y = clock * 1.5; }
      for (let k = bursts.length - 1; k >= 0; k--) {
        const b = bursts[k]; b.t += dt; const P = b.P.geometry.attributes.position;
        for (let i = 0; i < b.vel.length; i++) { const v = b.vel[i]; v[1] -= 9 * dt; P.array[i * 3] += v[0] * dt; P.array[i * 3 + 1] += v[1] * dt; P.array[i * 3 + 2] += v[2] * dt; }
        P.needsUpdate = true; b.P.material.opacity = Math.max(0, 1 - b.t / 1.6);
        if (b.t > 1.6) { scene.remove(b.P); b.P.geometry.dispose(); b.P.material.dispose(); bursts.splice(k, 1); }
      }
    },
  };
}
