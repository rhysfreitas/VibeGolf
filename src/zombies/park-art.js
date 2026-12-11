// The zombies game's art pass 1 (global THREE, r147; tools/zombies/art-brief.md, Rhys's picks of 10 December
// 2026: rust and peeling paint; weeds, vines and dead trees with a Call of Duty Zombies feel, things crumbling
// and falling apart, a slight eerie fog; moonlit fog and dying bulbs, one ride's lights still chasing; ride
// wreckage, crows, rats and litter, one clown: an animatronic).
//
//   weather(material)          rust streaks, peeling paint and grime on the merged blockout (object space)
//   weatherGround(material)    cracked asphalt with weeds in the cracks, oil stains, puddles; dead grass
//   const A = addParkArt(ctx)  everything else, under ctx.root; A.update(t, dt) each frame
//
// Everything here is scenery: nothing is solid for the ball, and nothing stands on a line of play.

import { createMerger, canvasTex } from './build-kit.js';
import { YD, halfWidth, toField, windowOf, facing } from './park-map.js';

const NOISE3 = `
float aH3(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float aN3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(aH3(i), aH3(i + vec3(1,0,0)), f.x), mix(aH3(i + vec3(0,1,0)), aH3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(aH3(i + vec3(0,0,1)), aH3(i + vec3(1,0,1)), f.x), mix(aH3(i + vec3(0,1,1)), aH3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float aF3(vec3 p){ return aN3(p) * 0.55 + aN3(p * 2.07) * 0.3 + aN3(p * 4.31) * 0.15; }
`;

// Rust and peeling paint, in object space (the merged meshes sit at the root's origin, so it's the park's space).
export function weather(mat, { rust = 1, peel = 1 } = {}) {
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP; varying vec3 vON;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position; vON = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vOP; varying vec3 vON;\n${NOISE3}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  vec3 P = vOP; vec3 N = normalize(vON); float vert = 1.0 - abs(N.y);
  float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
  float g = aF3(P * 0.9);
  vec3 col = mix(diffuseColor.rgb, vec3(lum), 0.2) * (0.7 + 0.42 * g);
  // paint peeling in flakes: bare grey underneath, a pale lip round each flake
  float pn = aF3(P * 3.4 + 11.0), pk = ${peel.toFixed(2)} * (0.25 + 0.75 * vert);
  vec3 bare = vec3(lum) * vec3(1.15, 1.05, 0.92) * (0.9 + 0.4 * aN3(P * 12.0)) + 0.015;
  col = mix(col, bare, smoothstep(0.64, 0.665, pn) * pk);
  col *= 1.0 - 0.25 * (smoothstep(0.61, 0.64, pn) - smoothstep(0.64, 0.66, pn)) * pk; // a dark crack round each flake
  // rust: streaks running down the walls from every joint, blotches anywhere
  vec2 tn = normalize(vec2(-N.z, N.x) + 1e-4); float u = dot(P.xz, tn);
  float st = smoothstep(0.52, 0.86, aN3(vec3(u * 5.0, P.y * 0.32, 3.0))) * vert;
  float bl = smoothstep(0.6, 0.8, aF3(P * 0.65 + 40.0));
  col = mix(col, vec3(0.30, 0.13, 0.06) * (0.65 + 0.6 * aN3(P * 6.0)), clamp(st * 0.75 + bl * 0.55, 0.0, 1.0) * ${rust.toFixed(2)});
  // grime pooled under ledges (faces turned down) and a dark tide line low on walls
  col *= 1.0 - 0.35 * smoothstep(0.2, 0.9, -N.y);
  diffuseColor.rgb = col;
}`);
  };
  mat.customProgramCacheKey = () => `weather${rust}${peel}`;
  return mat;
}

// The ground: cracked asphalt plates on the paved parts (told apart by the vertex tone), weeds up the cracks,
// oil stains and puddles that catch the moon; patchy dead grass and mud elsewhere.
export function weatherGround(mat) {
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vOP;\n${NOISE3}
vec2 aH2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float aCrack(vec2 p){ vec2 i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 gg = vec2(float(x), float(y)); float d = length(gg + aH2(i + gg) - f); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
  return d2 - d1; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float aWet = 0.0;
{
  vec2 P = vOP.xz;
  float paved = 1.0 - smoothstep(0.03, 0.07, vColor.g - vColor.b);
  float big = aF3(vec3(P * 0.03, 1.0));
  vec3 col = diffuseColor.rgb;
  // asphalt: plates about 2 m across, cracks wider where the ground is older, weeds up them
  float cr = aCrack(P * 0.45), cr2 = aCrack(P * 1.3 + 7.0);
  float crack = (1.0 - smoothstep(0.0, 0.05 + 0.05 * big, cr)) * smoothstep(0.35, 0.55, big + 0.2) + (1.0 - smoothstep(0.0, 0.03, cr2)) * 0.5 * smoothstep(0.5, 0.7, big);
  float weed = crack * smoothstep(0.35, 0.6, aN3(vec3(P * 0.6, 4.0)));
  vec3 asphalt = col * (0.82 + 0.3 * aN3(vec3(P * 2.0, 2.0)));
  asphalt *= 1.0 - 0.55 * crack;
  asphalt = mix(asphalt, vec3(0.07, 0.1, 0.05), weed * 0.75);
  asphalt *= 1.0 - 0.35 * smoothstep(0.66, 0.74, aF3(vec3(P * 0.25, 9.0))); // oil stains
  float pud = smoothstep(0.68, 0.78, aF3(vec3(P * 0.07, 5.0))); // soft-edged, so the moon's reflection in one has no hard outline
  asphalt = mix(asphalt, asphalt * 0.45, pud);
  // grass: dead patches, bare mud, darker clumps
  float dn = aF3(vec3(P * 0.12, 3.0));
  vec3 grass = mix(col, vec3(0.3, 0.27, 0.17), smoothstep(0.45, 0.7, dn) * 0.8);
  grass = mix(grass, vec3(0.16, 0.13, 0.1), smoothstep(0.68, 0.78, aF3(vec3(P * 0.2, 8.0))) * 0.8);
  grass *= 0.8 + 0.35 * aN3(vec3(P * 1.7, 6.0));
  diffuseColor.rgb = mix(grass, asphalt, paved);
  aWet = pud * paved;
}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.5, aWet);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= mix(0.2, 1.0, aWet); material.specularF90 = mix(0.12, 0.3, aWet); // dry ground doesn\'t glare at the moon at grazing angles');
  };
  mat.customProgramCacheKey = () => 'weatherGround';
  return mat;
}

const ALPHA = { srgb: true };
function weedTex(dry) {
  return canvasTex(128, 128, (g, S) => {
    g.clearRect(0, 0, S, S);
    for (let i = 0; i < 34; i++) {
      const x0 = S / 2 + (Math.random() - 0.5) * 30, h = S * (0.35 + Math.random() * 0.6), lean = (Math.random() - 0.5) * 60;
      const c = dry ? `hsl(${32 + Math.random() * 15},${18 + Math.random() * 16}%,${16 + Math.random() * 16}%)` : `hsl(${70 + Math.random() * 40},${30 + Math.random() * 25}%,${16 + Math.random() * 20}%)`;
      g.strokeStyle = c; g.lineWidth = 1.5 + Math.random() * 2.5; g.beginPath(); g.moveTo(x0, S); g.quadraticCurveTo(x0 + lean * 0.3, S - h * 0.6, x0 + lean, S - h); g.stroke();
    }
    if (!dry) for (let i = 0; i < 10; i++) { g.fillStyle = `hsl(${80 + Math.random() * 30},30%,${18 + Math.random() * 12}%)`; g.beginPath(); g.ellipse(S / 2 + (Math.random() - 0.5) * 70, S - Math.random() * 40, 6 + Math.random() * 6, 3 + Math.random() * 3, Math.random() * 3, 0, 7); g.fill(); }
  }, ALPHA);
}
function leafTex() {
  return canvasTex(128, 128, (g, S) => {
    g.clearRect(0, 0, S, S);
    for (let i = 0; i < 22; i++) {
      const x = 20 + Math.random() * 88, y = 20 + Math.random() * 88, r = 7 + Math.random() * 9, a = Math.random() * 6.28;
      g.fillStyle = `hsl(${85 + Math.random() * 40},${22 + Math.random() * 25}%,${10 + Math.random() * 14}%)`;
      g.save(); g.translate(x, y); g.rotate(a); g.beginPath();
      for (let k = 0; k < 5; k++) { const b = k / 5 * 6.28; g.lineTo(Math.cos(b) * r * (k % 2 ? 0.55 : 1), Math.sin(b) * r * (k % 2 ? 0.55 : 1)); }
      g.closePath(); g.fill(); g.restore();
    }
    g.strokeStyle = 'rgba(30,24,16,0.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(64, 128); g.bezierCurveTo(40, 90, 90, 50, 60, 0); g.stroke();
  }, ALPHA);
}
function chainTex() {
  return canvasTex(64, 64, (g, S) => {
    g.clearRect(0, 0, S, S); g.strokeStyle = 'rgba(120,118,112,1)'; g.lineWidth = 2.2;
    for (let k = -1; k < 3; k++) { g.beginPath(); g.moveTo(k * 32, 0); g.lineTo(k * 32 + 32, 64); g.stroke(); g.beginPath(); g.moveTo(k * 32 + 32, 0); g.lineTo(k * 32, 64); g.stroke(); }
  }, { repeat: null });
}
function signTex(text, missing, { w = 1024, h = 256, bg = '#6a1e1e', fg = '#e8c870', bulbs = true } = {}) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${20 + Math.random() * 40},${12 + Math.random() * 20},${8 + Math.random() * 10},${Math.random() * 0.5})`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 30, 1 + Math.random() * 6); }
    g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
    g.font = `900 ${Math.round(h * 0.62)}px Georgia, "Times New Roman", serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const step = (w - 120) / text.length;
    text.split('').forEach((ch, i) => {
      const x = 60 + step * (i + 0.5);
      if (missing.includes(i)) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillText(ch, x, h / 2 + 8); return; } // the ghost of a letter
      g.save(); g.translate(x, h / 2 + 8); g.rotate((Math.random() - 0.5) * 0.12);
      g.fillStyle = '#1a0c08'; g.fillText(ch, 4, 5); g.fillStyle = fg; g.fillText(ch, 0, 0); g.restore();
    });
    if (bulbs) for (let x = 30; x < w - 20; x += 34) for (const y of [30, h - 30]) { g.fillStyle = Math.random() < 0.3 ? '#f8e0a0' : '#2a2018'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(90,40,20,${0.2 + Math.random() * 0.4})`; const x = Math.random() * w; g.fillRect(x, Math.random() * h * 0.3, 3 + Math.random() * 5, h * (0.2 + Math.random() * 0.6)); } // rust runs
  });
}

export function addParkArt(ctx) {
  const { root, map, frames, groundRaw, at, headingOf, paveW, B, FG, FL, rides, bulbPts, lowq, mat, R } = ctx;
  const U = { uT: { value: 0 } };
  const updates = [];
  const yawTo = (dx, dz) => Math.atan2(dx, dz);
  const inField = (x, z, pad = 4) => map.fields.some(f => { const { d, l } = toField(frames[f.id], x, z); return d > -2 && d < f.length + 4 && Math.abs(l) < halfWidth(f, d) + pad; });
  const nearBuilding = (x, z, m) => x > B.x0 - m && x < B.x1 + m && z > B.z0 - m && z < B.z1 + m;
  const wreck = createMerger(), dark = createMerger();

  /* ---------- weeds through the cracks, dry weeds at the edges ---------- */
  {
    const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, 0.5, 0);
    const g2 = geo.clone(); g2.rotateY(Math.PI / 2);
    const cross = mergeGeos([geo, g2]);
    for (const dry of [false, true]) {
      const n = (lowq ? 700 : 1400) * (dry ? 0.6 : 1), m = new THREE.InstancedMesh(cross, new THREE.MeshLambertMaterial({ map: weedTex(dry), alphaTest: 0.45, side: THREE.DoubleSide, emissive: dry ? 0x14100a : 0x0a1208 }), n);
      const o = new THREE.Object3D(), c = new THREE.Color(); let k = 0;
      // in clumps: a centre, then tufts round it (thickest along the paths' edges)
      let cx = 0, cz = 0, left = 0;
      for (let tries = 0; k < n && tries < n * 14; tries++) {
        if (left <= 0) { const a = R() * Math.PI * 2, r = 8 + Math.pow(R(), 1.5) * 170; cx = Math.sin(a) * r; cz = Math.cos(a) * r; left = 5 + Math.floor(R() * 14); }
        left--;
        const rr = Math.pow(R(), 0.7) * 2.8, aa = R() * 6.28, x = cx + Math.cos(aa) * rr, z = cz + Math.sin(aa) * rr;
        if (nearBuilding(x, z, 1.5)) continue;
        const pv = paveW(x, z);
        if (!dry && !pv && R() < 0.75) continue;        // the green weeds mostly up the asphalt's cracks
        if (dry && pv && R() < 0.85) continue;          // the dry ones on the grass and the edges
        if (map.windows.some(w => Math.hypot(x - w.at[0], z - w.at[1]) < 7)) continue; // nothing in front of a window
        const s = dry ? 0.7 + R() * 1.0 : 0.25 + R() * 0.6;
        o.position.set(x, groundRaw(x, z) - 0.03, z); o.rotation.set((R() - 0.5) * 0.2, R() * 6.28, 0); o.scale.set(s * (0.8 + R() * 0.5), s, s); o.updateMatrix();
        m.setMatrixAt(k, o.matrix); m.setColorAt(k, c.setHSL(0, 0, 0.55 + R() * 0.5)); k++;
      }
      m.count = k; m.receiveShadow = true; root.add(m);
    }
  }

  /* ---------- dead trees in the gaps between the fields and round the edge ---------- */
  {
    const T = createMerger();
    const grow = (p, dir, len, r, depth) => {
      const q = [p[0] + dir[0] * len, p[1] + dir[1] * len, p[2] + dir[2] * len];
      T.beam(p, q, r, 0x1c1713, depth > 1 ? 5 : 3);
      if (!depth || r < 0.03) return;
      const n = depth === 3 ? 3 : 2 + (R() < 0.45 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const a = R() * 6.28, tilt = 0.45 + R() * 0.45, d = [dir[0] * (1 - tilt) + Math.cos(a) * tilt, dir[1] * (1 - tilt * 0.5) + 0.1, dir[2] * (1 - tilt) + Math.sin(a) * tilt];
        const L = Math.hypot(...d); grow(q, d.map(v => v / L), len * (0.5 + R() * 0.25), r * 0.58, depth - 1);
      }
    };
    // the picnic grove behind the carousel: all dead now
    for (let i = 0; i < (lowq ? 14 : 22); i++) { const p = at('carousel', 150 + (R() - 0.3) * 30, (R() - 0.5) * 120), h = 8 + R() * 8; if (ctx.avoid && ctx.avoid(p[0], p[2], 5)) continue; grow([p[0], p[1] - 0.4, p[2]], [(R() - 0.5) * 0.2, 1, (R() - 0.5) * 0.2], h * 0.42, 0.22 + h * 0.014, 3); }
    let placed = 0;
    for (let tries = 0; placed < (lowq ? 34 : 52) && tries < 900; tries++) {
      const a = (Math.floor(R() * 4) + 0.5) * Math.PI / 2 + (R() - 0.5) * 0.7, r = 28 + R() * 230, x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (inField(x, z, 3) || nearBuilding(x, z, 6) || (ctx.avoid && ctx.avoid(x, z, 5))) continue;
      const h = 7 + R() * 9; grow([x, groundRaw(x, z) - 0.4, z], [(R() - 0.5) * 0.2, 1, (R() - 0.5) * 0.2], h * 0.42, 0.2 + h * 0.014, 3); placed++;
    }
    const m = T.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); m.castShadow = true; root.add(m);
  }

  /* ---------- vines up the rides, the gate and the building ---------- */
  {
    const leaves = [];
    const climb = (a, b, r, cover, normal = null) => { // a vine up the line a→b, thinning with height
      const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.round(L * 2.2 * cover);
      for (let i = 0; i < n; i++) {
        const t = Math.pow(R(), 1.5); if (R() > 1 - t * 0.6) continue;
        const ang = R() * 6.28, wob = Math.sin(t * 9 + ang) * 0.2;
        const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
        if (normal) { p[0] += normal[0] * 0.08 + normal[2] * (R() - 0.5) * r * 2; p[2] += normal[2] * 0.08 - normal[0] * (R() - 0.5) * r * 2; p[1] += (R() - 0.5) * 0.4; }
        else { p[0] += Math.cos(ang) * (r + wob); p[2] += Math.sin(ang) * (r + wob); }
        leaves.push({ p, yaw: normal ? Math.atan2(normal[0], normal[2]) : Math.atan2(Math.cos(ang), Math.sin(ang)), s: 0.45 + R() * 0.6 * (1 - t * 0.4) });
      }
    };
    for (const rd of map.rides || []) {
      const f = map.fields.find(o => o.landmarks.some(L => L.kind === (rd.kind === 'coaster' ? 'track' : rd.kind))); if (!f) continue;
      const yaw = headingOf(f.id), c = at(f.id, rd.at[0], rd.at[1]);
      if (rd.kind === 'wheel') { const ax = [Math.cos(yaw), 0, -Math.sin(yaw)], cy = 30; for (const s2 of [-1, 1]) { const a = [c[0] + ax[0] * s2 * 10 + Math.sin(yaw) * 2, c[1], c[2] + ax[2] * s2 * 10 + Math.cos(yaw) * 2]; climb(a, [a[0] + (c[0] - a[0]) * 0.55, c[1] + cy * 0.55, a[2] + (c[2] - a[2]) * 0.55], 0.6, 1.4); } }
      if (rd.kind === 'swing') climb([c[0], c[1], c[2]], [c[0], c[1] + 9, c[2]], 0.85, 1.4);
      if (rd.kind === 'carousel') climb([c[0], c[1], c[2]], [c[0], c[1] + 5, c[2]], 0.6, 0.8);
    }
    for (let l = -70; l <= 70; l += 5) { if (R() < 0.45) continue; const p = at('coaster', 115 + Math.sin(l * 0.04) * 8, l), h = 6 + 3 * Math.cos(l * 0.05); climb([p[0], p[1], p[2]], [p[0], p[1] + h * (0.5 + R() * 0.5), p[2]], 0.25, 1.6); }
    for (const s of [-1, 1]) { const p = at('midway', 240, s * 12); climb([p[0], p[1], p[2]], [p[0], p[1] + 9, p[2]], 1.35, 2.2); }
    // the building: up its corners and in patches along the walls, clear of the windows
    const walls = [[[B.x0, B.z0], [B.x1, B.z0], [0, -1]], [[B.x1, B.z0], [B.x1, B.z1], [1, 0]], [[B.x1, B.z1], [B.x0, B.z1], [0, 1]], [[B.x0, B.z1], [B.x0, B.z0], [-1, 0]]];
    for (const [a, b, n] of walls) for (let k = 0; k < 7; k++) {
      const t = (k + 0.5) / 7, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
      if (map.windows.some(w => Math.hypot(x - w.at[0], z - w.at[1]) < w.w / 2 + 1.6)) continue;
      if (R() < 0.35) continue;
      const nx = n[0], nz = n[1], ox = x + nx * 0.32, oz = z + nz * 0.32;
      climb([ox, 0.2, oz], [ox, FL + 0.8 + R() * 2.5, oz], 0.7, 1.6, [nx, 0, nz]);
    }
    const n = lowq ? Math.min(leaves.length, 1600) : leaves.length;
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ map: leafTex(), alphaTest: 0.4, side: THREE.DoubleSide, emissive: 0x081006 }), n);
    const o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const L = leaves[i]; o.position.set(...L.p); o.rotation.set((R() - 0.5) * 0.6, L.yaw, (R() - 0.5) * 3); o.scale.setScalar(L.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setHSL(0, 0, 0.6 + R() * 0.5)); }
    root.add(m);
  }

  /* ---------- falling apart: a collapsed stall, leaning posts, fallen signs, a broken fence ---------- */
  {
    // a stall whose roof came down on one side
    const yawM = headingOf('midway');
    const st = at('midway', 98, 31);
    wreck.box(4.6, 1.6, 3.4, 0x3a3028, st[0], st[1] + 0.8, st[2], 0, yawM, 0.08);
    wreck.box(5.2, 0.22, 4.2, 0x7a2a26, st[0] + Math.cos(yawM) * 0.8, st[1] + 1.6, st[2] - Math.sin(yawM) * 0.8, 0, yawM, -0.42);
    for (let i = 0; i < 5; i++) wreck.box(0.3 + R() * 0.8, 0.1, 0.15, 0x4a3a2a, st[0] + (R() - 0.5) * 6, st[1] + 0.06, st[2] + (R() - 0.5) * 6, 0, R() * 6, 0);
    // lamp posts leaning or down, their heads hanging
    for (const [fid, d, l, lean] of [['midway', 38, -15, 0.32], ['carousel', 66, 7, 0.22], ['ferris', 70, -7, 1.45], ['coaster', 46, 6.5, 0.45]]) {
      const p = at(fid, d, l), yaw = headingOf(fid) + 1.2, h = 4.2;
      const top = [p[0] + Math.sin(yaw) * Math.sin(lean) * h, p[1] + Math.cos(lean) * h, p[2] + Math.cos(yaw) * Math.sin(lean) * h];
      wreck.beam([p[0], p[1], p[2]], top, 0.09, 0x2a2c30, 6);
      wreck.box(0.5, 0.3, 0.3, 0x1e2024, top[0], top[1] - 0.1, top[2], lean * 0.5, yaw, 0);
    }
    // rubble and fallen bricks at the building's corners and under the loft windows
    for (const [x, z] of [[B.x0, B.z0], [B.x1, B.z0], [B.x1, B.z1], [B.x0, B.z1], [B.x0 - 0.5, 1.5], [B.x1 + 0.5, -1]]) for (let i = 0; i < 9; i++) {
      const ox = x + (R() - 0.5) * 2.4 + Math.sign(x) * 0.8, oz = z + (R() - 0.5) * 2.4 + Math.sign(z) * 0.6;
      wreck.box(0.22 + R() * 0.2, 0.08 + R() * 0.06, 0.11, R() < 0.6 ? 0x5a3028 : 0x4a4540, ox, groundRaw(ox, oz) + 0.05 + R() * 0.12, oz, R() * 0.6, R() * 6, R() * 0.6);
    }
    // a loose board hanging off one loft window, swinging a little
    // (static here; the boards on the play windows are the scene's own)
    // a chain-link fence across the far end of each field, panels down and gaps in it
    const fpos = [], fuv = [];
    for (const f of map.fields) {
      if (f.id === 'midway') continue; // the gate closes the Midway
      const d = f.length + 6, hw = halfWidth(f, f.length) * 1.15, fr = frames[f.id];
      for (let l = -hw; l < hw; l += 3) {
        const a = at(f.id, d, l), b = at(f.id, d, l + 3);
        wreck.cyl(0.04, 0.05, 2.2, 5, 0x55575a, a[0], a[1] + 1.1, a[2], 0, 0, (R() - 0.5) * 0.15);
        const gone = R() < 0.18, down = !gone && R() < 0.12, lean = down ? 1.35 : (R() - 0.5) * 0.25;
        if (gone) continue;
        const nx = fr.dir[0], nz = fr.dir[1], hgt = 2.0;
        const top = (p) => [p[0] + nx * Math.sin(lean) * hgt, p[1] + Math.cos(lean) * hgt, p[2] + nz * Math.sin(lean) * hgt];
        const q = [[a[0], a[1] + 0.05, a[2]], [b[0], b[1] + 0.05, b[2]], top([b[0], b[1] + 0.05, b[2]]), top([a[0], a[1] + 0.05, a[2]])], uvq = [[0, 0], [3, 0], [3, 2], [0, 2]];
        for (const k of [0, 1, 2, 0, 2, 3]) { fpos.push(...q[k]); fuv.push(uvq[k][0] / 0.6, uvq[k][1] / 0.6); }
      }
    }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fpos, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(fuv, 2)); fg.computeVertexNormals();
    const ct = chainTex(); ct.wrapS = ct.wrapT = THREE.RepeatWrapping;
    root.add(new THREE.Mesh(fg, new THREE.MeshLambertMaterial({ map: ct, alphaTest: 0.35, side: THREE.DoubleSide, color: 0x9a948a })));
  }
  // signs: the gate's WELCOME with letters gone, and the park's big FUNLAND sign down in the Carousel plaza
  const signs = [];
  {
    const g = at('midway', 239.4, 0), yaw = headingOf('midway');
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.6), new THREE.MeshStandardMaterial({ map: signTex('WELCOME', [1, 5]), roughness: 0.8, side: THREE.DoubleSide }));
    plate.position.set(g[0], g[1] + 11.2, g[2]); plate.rotation.set(0, yaw + Math.PI, 0.05); root.add(plate); signs.push(plate);
    const s = at('carousel', 58, -30), ys = headingOf('carousel');
    const big = new THREE.Mesh(new THREE.PlaneGeometry(11, 2.75), new THREE.MeshStandardMaterial({ map: signTex('FUNLAND', [3], { bg: '#2a4a4a', fg: '#e8d090' }), roughness: 0.85, side: THREE.DoubleSide }));
    big.position.set(s[0], s[1] + 1.25, s[2]); big.rotation.set(-0.55, ys + Math.PI + 0.5, 0.12); root.add(big); signs.push(big);
    for (const k of [-4, 4]) wreck.beam([s[0] + Math.cos(ys + 0.5) * k, s[1], s[2] - Math.sin(ys + 0.5) * k], [s[0] + Math.cos(ys + 0.5) * k * 1.05, s[1] + 4.5, s[2] - Math.sin(ys + 0.5) * k * 1.05 + 0.4], 0.12, 0x3a2e24, 5);
  }

  /* ---------- ride wreckage: fallen carousel horses, rotting prizes, a toppled cart ---------- */
  {
    const piece = (geo, m4, color, target = wreck) => { geo.applyMatrix4(m4); target.add(geo, color); };
    const M = (x, y, z, rx, ry, rz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
    const horse = (x, y, z, yaw, side) => {
      const H = M(x, y + 0.24, z, 0, yaw, side * 1.45);
      const col = [0xd8d0bc, 0xb08a3a, 0x8a2a2a][Math.floor(R() * 3)];
      const p = (g, x2, y2, z2, rx = 0, rz = 0, c = col) => piece(g, H.clone().multiply(M(x2, y2, z2, rx, 0, rz)), c);
      p(new THREE.BoxGeometry(0.42, 0.5, 1.3), 0, 0.9, 0);
      p(new THREE.BoxGeometry(0.3, 0.7, 0.3), 0, 1.3, 0.6, -0.5);
      p(new THREE.BoxGeometry(0.26, 0.28, 0.55), 0, 1.6, 0.85, 0.3);
      for (const [lx, lz] of [[-0.14, -0.5], [0.14, -0.5], [-0.14, 0.5], [0.14, 0.4]]) p(new THREE.BoxGeometry(0.1, 0.6, 0.1), lx, 0.4, lz, lz > 0 ? -0.6 : 0.4);
      p(new THREE.BoxGeometry(0.44, 0.12, 0.5), 0, 1.18, 0, 0, 0, 0x5a2a2a);
      p(new THREE.CylinderGeometry(0.04, 0.04, 1.9, 6), 0, 1.6, 0, 0, 0, 0xb09050);
    };
    for (const [d, l, side] of [[86, 14, 1], [92, -15, -1], [112, 11, -1], [70, -9, 1]]) { const p = at('carousel', d, l); horse(p[0], p[1], p[2], R() * 6.28, side); }
    const bear = (x, y, z, yaw, s, col) => {
      const H = M(x, y, z, -0.25, yaw, (R() - 0.5) * 0.6);
      const p = (g, x2, y2, z2) => piece(g, H.clone().multiply(M(x2 * s, y2 * s, z2 * s, 0, 0, 0)).multiply(new THREE.Matrix4().makeScale(s, s, s)), col);
      p(new THREE.SphereGeometry(0.2, 8, 6), 0, 0.2, 0); p(new THREE.SphereGeometry(0.14, 8, 6), 0, 0.46, 0.03);
      p(new THREE.SphereGeometry(0.05, 6, 4), -0.1, 0.58, 0); p(new THREE.SphereGeometry(0.05, 6, 4), 0.1, 0.58, 0);
      for (const sx of [-1, 1]) { p(new THREE.SphereGeometry(0.07, 6, 4), sx * 0.12, 0.05, 0.12); p(new THREE.SphereGeometry(0.06, 6, 4), sx * 0.2, 0.25, 0.04); }
    };
    const cols = [0x8a5a62, 0x4a5a7a, 0x8a7a4a, 0x4a6a4a, 0x7a4a7a];
    for (let d = 62; d <= 148; d += 9) for (const s of [-1, 1]) if (R() < 0.45) { const p = at('midway', d, s * (27 + R() * 2)); bear(p[0], p[1], p[2], headingOf('midway') + (s < 0 ? -1 : 1) * 1.57 + (R() - 0.5), 0.8 + R() * 0.6, cols[Math.floor(R() * cols.length)]); }
    for (let i = 0; i < 7; i++) { const p = at('midway', 203 + R() * 5, (R() < 0.5 ? -1 : 1) * (6 + R() * 4)); bear(p[0], p[1], p[2], R() * 6.28, 0.9 + R() * 0.5, cols[i % cols.length]); }
    { const p = at('carousel', 46, 16); bear(p[0], p[1], p[2], headingOf('carousel') + Math.PI, 3.2, 0x7a5a5a); } // a giant prize bear slumped by the plaza
    // a toppled popcorn cart on the Midway
    { const p = at('midway', 52, 20), y = headingOf('midway'); wreck.box(1.2, 1.0, 0.8, 0x8a2a2a, p[0], p[1] + 0.42, p[2], 0, y, 1.35); wreck.box(1.0, 0.8, 0.7, 0xd8d0bc, p[0] + 0.8, p[1] + 0.36, p[2], 0.1, y, 1.3); for (let i = 0; i < 40; i++) wreck.box(0.06, 0.05, 0.06, 0xe8e0c0, p[0] + 1.2 + R() * 2.2, p[1] + 0.03, p[2] + (R() - 0.5) * 1.6); }
  }

  // the wreckage and the fence posts as one weathered mesh
  { const m = wreck.mesh(mat); m.castShadow = true; m.receiveShadow = true; root.add(m); }

  /* ---------- balloons caught in the rides, bobbing ---------- */
  {
    const spots = [];
    const sw = at('midway', 160, 0); for (let i = 0; i < 3; i++) { const a = R() * 6.28; spots.push([sw[0] + Math.cos(a) * 6.5, sw[1] + 7 + R() * 3, sw[2] + Math.sin(a) * 6.5]); }
    const ca = at('carousel', 100, 0); for (let i = 0; i < 2; i++) { const a = R() * 6.28; spots.push([ca[0] + Math.cos(a) * 9.3, ca[1] + 6.4, ca[2] + Math.sin(a) * 9.3]); }
    const ga = at('midway', 240, -7); spots.push([ga[0], ga[1] + 10.4, ga[2]]);
    const lp = at('ferris', 110, 6); spots.push([lp[0], lp[1] + 5.6, lp[2]]);
    const lq = at('coaster', 70, -6); spots.push([lq[0], lq[1] + 5.4, lq[2]]);
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.36, 12, 9).scale(1, 1.18, 1), new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.0 }), spots.length);
    const c = new THREE.Color(), o = new THREE.Object3D(), pos = [];
    spots.forEach((p, i) => { m.setColorAt(i, c.setHex([0x9a2a2a, 0xb09a3a, 0x3a5a8a, 0x9a2a2a][i % 4])); pos.push(p[0], p[1] - 0.4, p[2], p[0] + (R() - 0.5) * 0.3, p[1] - 1.6, p[2] + (R() - 0.5) * 0.3); });
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    root.add(m, new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ color: 0x8a8478 })));
    updates.push((t) => { spots.forEach((p, i) => { o.position.set(p[0] + Math.sin(t * 0.9 + i) * 0.08, p[1] + Math.sin(t * 1.3 + i * 2) * 0.06, p[2]); o.rotation.set(Math.sin(t * 0.7 + i) * 0.15, 0, Math.sin(t * 0.8 + i * 3) * 0.15); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; });
  }

  /* ---------- one ride still chasing its lights: the carousel's crown ---------- */
  const carousel = rides && Object.values(rides).find(r => r.kind === 'carousel');
  if (carousel) {
    const n = 64, pos = new Float32Array(n * 3), idx = new Float32Array(n), col = new Float32Array(n * 3), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const top = i % 2, k = i >> 1, a = k / (n / 2) * Math.PI * 2, r = top ? 8.9 : 9.25, y = top ? 6.0 : 5.3; pos.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3); idx[i] = k; c.setHex(k % 2 ? 0xffc060 : 0xff6a4a); col.set([c.r, c.g, c.b], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aI', new THREE.BufferAttribute(idx, 1));
    const pm = new THREE.PointsMaterial({ size: 0.9, map: glowTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    pm.onBeforeCompile = sh => {
      sh.uniforms.uT = U.uT;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aI; uniform float uT;')
        .replace('#include <color_vertex>', `#include <color_vertex>
float ch = step(0.45, fract(aI / 4.0 - uT * 1.6));                              // the chase
float dying = step(0.92, fract(sin(floor(uT * 9.0) + aI * 7.0) * 4375.5));           // a bulb or two stuttering
float brown = smoothstep(-0.9, -0.6, sin(uT * 0.31)) ;                            // now and then the whole ride browns out
vColor *= (0.15 + 0.85 * ch) * (1.0 - dying * 0.9) * (0.25 + 0.75 * brown);`)
        .replace('gl_PointSize = size;', 'gl_PointSize = size * (0.5 + 0.5 * ch);');
    };
    pm.customProgramCacheKey = () => 'chase';
    const pts = new THREE.Points(g, pm); pts.frustumCulled = false; carousel.top.add(pts);
    // a warm glow under it on the plaza
    const ca = at('carousel', 100, 0);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(15, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: poolTex(), color: 0xff9a50, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    glow.position.set(ca[0], ca[1] + 0.12, ca[2]); glow.renderOrder = 1; root.add(glow);
    updates.push(t => { glow.material.opacity = (0.12 + 0.12 * (Math.sin(t * 0.31) > -0.6 ? 1 : 0.2)) * (0.85 + 0.15 * Math.sin(t * 13)); });
  }

  /* ---------- the bulbs: each its own flicker, some dying ---------- */
  if (bulbPts) {
    const g = bulbPts.geometry, n = g.attributes.position.count, ph = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { ph[i * 2] = R(); ph[i * 2 + 1] = R() < 0.35 ? 1 : 0; }
    g.setAttribute('aPh', new THREE.BufferAttribute(ph, 2));
    bulbPts.material.onBeforeCompile = sh => {
      sh.uniforms.uT = U.uT;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aPh; uniform float uT;')
        .replace('#include <color_vertex>', `#include <color_vertex>
float fl = 0.82 + 0.18 * sin(uT * (6.0 + aPh.x * 11.0) + aPh.x * 40.0);
if (aPh.y > 0.5) {
  float stut = step(0.45, fract(sin(floor(uT * 15.0 + aPh.x * 99.0)) * 4375.5));
  fl *= sin(uT * (0.5 + aPh.x) + aPh.x * 30.0) > 0.4 ? stut : 1.0;
  fl *= smoothstep(-0.98, -0.75, sin(uT * 0.21 + aPh.x * 17.0));
}
vColor *= fl;`)
        .replace('gl_PointSize = size;', 'gl_PointSize = size * (0.35 + 0.65 * fl);');
    };
    bulbPts.material.customProgramCacheKey = () => 'bulbs';
    bulbPts.material.needsUpdate = true;
  }

  /* ---------- fog in banks between the layers (slight) ---------- */
  {
    const fm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 }, uCol: { value: new THREE.Color(0x7c8eae) }, uA: { value: 0.2 } }]),
      vertexShader: `varying vec2 vUv; varying vec3 vW;
${THREE.ShaderChunk.fog_pars_vertex}
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
${THREE.ShaderChunk.fog_vertex}
}`,
      fragmentShader: `varying vec2 vUv; varying vec3 vW; uniform float uT; uniform vec3 uCol; uniform float uA;
${THREE.ShaderChunk.fog_pars_fragment}
${NOISE3}
void main(){
  float n = aF3(vec3(vUv.x * 9.0 + uT * 0.04, vUv.y * 2.2, uT * 0.03)) ;
  float a = smoothstep(0.3, 0.75, n) * uA;
  a *= smoothstep(0.0, 0.12, vUv.y) * (1.0 - smoothstep(0.25, 1.0, vUv.y));       // thickest low down
  a *= smoothstep(0.0, 0.15, vUv.x) * (1.0 - smoothstep(0.85, 1.0, vUv.x));
  a *= smoothstep(10.0, 40.0, distance(vW.xz, cameraPosition.xz));
  gl_FragColor = vec4(uCol, a);
${THREE.ShaderChunk.fog_fragment}
}`,
    });
    for (const f of map.fields) for (const [d, a] of [[62, 0.16], [128, 0.2], [200, 0.22]]) {
      if (d > f.length + 10) continue;
      const w = halfWidth(f, d) * YD * 2.6, h = 16, p = at(f.id, d, 0), plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), fm.clone());
      plane.material.uniforms.uA.value = a; plane.material.uniforms.uT = U.uT;
      plane.position.set(p[0], p[1] + h / 2 - 1.5, p[2]); plane.rotation.y = headingOf(f.id); plane.renderOrder = 2; root.add(plane);
    }
  }

  /* ---------- the clown: one animatronic in a glass booth on the Midway, still laughing ---------- */
  const clown = (() => {
    const p = at('midway', 50, -16), fr = frames.midway, face = yawTo(-fr.dir[0], -fr.dir[1]);
    const g = new THREE.Group(); g.position.set(p[0], p[1], p[2]); g.rotation.y = face; root.add(g);
    const bm = createMerger();
    bm.box(2.4, 1.1, 1.8, 0x5a1e22, 0, 0.55, 0); bm.box(2.5, 0.12, 1.9, 0xb08a3a, 0, 1.12, 0);           // the base
    bm.box(2.4, 2.4, 0.12, 0x2a1418, 0, 2.3, -0.85); for (const sx of [-1.15, 1.15]) bm.box(0.12, 2.4, 1.8, 0x5a1e22, sx, 2.3, 0); // the back and sides
    bm.box(2.6, 0.5, 2.0, 0x8a2a2a, 0, 3.7, 0); bm.box(2.7, 0.08, 2.1, 0xb08a3a, 0, 3.98, 0);            // the crown
    const base = bm.mesh(mat); base.castShadow = true; base.receiveShadow = true; g.add(base);
    const backTex = canvasTex(128, 128, (g2, S2) => { // a sickly lamp behind him, grimy glass, darker at the edges
      const gr = g2.createRadialGradient(S2 * 0.5, S2 * 0.38, 4, S2 * 0.5, S2 * 0.5, S2 * 0.75); gr.addColorStop(0, '#c8d07a'); gr.addColorStop(0.5, '#5a6a2a'); gr.addColorStop(1, '#0e1206');
      g2.fillStyle = gr; g2.fillRect(0, 0, S2, S2);
      for (let i = 0; i < 160; i++) { g2.fillStyle = `rgba(20,16,8,${Math.random() * 0.35})`; g2.fillRect(Math.random() * S2, Math.random() * S2, 2 + Math.random() * 10, 1 + Math.random() * 14); }
    });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: backTex, emissiveIntensity: 0.6, roughness: 1 }));
    back.position.set(0, 2.3, -0.78); g.add(back);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.4), new THREE.MeshStandardMaterial({ color: 0x8a9aa0, transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.4, depthWrite: false }));
    glass.position.set(0, 2.3, 0.88); g.add(glass);
    const nameSign = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.45), new THREE.MeshStandardMaterial({ map: signTex('LAUGHING JOJO', [4], { w: 1024, h: 200, bg: '#1e1010', fg: '#e8c870' }), roughness: 0.8 }));
    nameSign.position.set(0, 3.7, 1.01); g.add(nameSign);
    const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
    const skin = M(0xd8d0c4, { emissive: 0x2a2a20, emissiveIntensity: 0.6 }), red = M(0x8a1a1a), hair = M(0xa8401a), black = M(0x080606);
    const body = new THREE.Group(); body.position.set(0, 1.15, 0.05); g.add(body);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 1.0, 12), M(0x2a4a5a)); torso.position.y = 0.5; body.add(torso);
    for (let k = 0; k < 4; k++) { const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), M(0xb08a3a)); dot.position.set(0, 0.25 + k * 0.22, 0.48 - k * 0.025); body.add(dot); }
    const ruff = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.14, 8, 16), M(0xd8d0bc)); ruff.rotation.x = Math.PI / 2; ruff.position.y = 1.02; body.add(ruff);
    const head = new THREE.Group(); head.position.y = 1.32; body.add(head);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), skin); skull.scale.set(1, 1.08, 0.95); head.add(skull);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), M(0xb01a14, { emissive: 0x3a0404 })); nose.position.set(0, 0.0, 0.3); head.add(nose);
    const eyes = new THREE.MeshBasicMaterial({ color: 0xff2a18, toneMapped: false });
    for (const sx of [-0.11, 0.11]) {
      const sock = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), black); sock.position.set(sx, 0.09, 0.255); sock.scale.z = 0.5; head.add(sock);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), eyes); eye.position.set(sx, 0.09, 0.29); head.add(eye);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 0.02), black); brow.position.set(sx, 0.2, 0.27); brow.rotation.z = sx > 0 ? -0.35 : 0.35; head.add(brow);
    }
    const lips = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.03, 6, 16, Math.PI), red); lips.position.set(0, -0.08, 0.27); lips.rotation.z = Math.PI; head.add(lips);
    const jaw = new THREE.Group(); jaw.position.set(0, -0.1, 0.05); head.add(jaw);
    const chin = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), skin); chin.position.set(0, -0.02, 0.06); chin.scale.set(1.05, 0.7, 1); jaw.add(chin);
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.05), black); mouth.position.set(0, -0.0, 0.24); jaw.add(mouth);
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), hair); h.position.set(sx * (0.27 + k * 0.03), 0.12 - k * 0.1, -0.05 - k * 0.04); head.add(h); }
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.42, 10), M(0x6a2a6a)); hat.position.set(0.06, 0.42, -0.02); hat.rotation.z = -0.25; head.add(hat);
    const arm = new THREE.Group(); arm.position.set(0.5, 0.9, 0.05); body.add(arm);
    const up = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.62, 8), M(0x2a4a5a)); up.position.y = 0.31; arm.add(up);
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), M(0xd8d0bc)); glove.position.y = 0.66; arm.add(glove);
    const S = { yaw: 0, to: 0, next: 1, laugh: 0, tilt: 0, toTilt: 0 };
    return {
      g, eyes, back,
      laugh(secs = 2.4) { S.laugh = secs; },
      update(t, dt) {
        S.next -= dt;
        if (S.next <= 0) { S.next = 0.5 + R() * 2.2; S.to = (R() - 0.5) * 1.6; S.toTilt = (R() - 0.5) * 0.5; } // a jerky animatronic: it snaps from look to look
        S.yaw += (S.to - S.yaw) * Math.min(1, dt * 14); S.tilt += (S.toTilt - S.tilt) * Math.min(1, dt * 10);
        head.rotation.set(0, S.yaw, S.tilt + Math.sin(t * 40) * 0.006);
        S.laugh = Math.max(0, S.laugh - dt);
        const lk = S.laugh > 0 ? 0.5 + 0.5 * Math.sin(t * 34) : 0.08 * (0.5 + 0.5 * Math.sin(t * 1.3));
        jaw.rotation.x = 0.55 * lk; body.rotation.z = S.laugh > 0 ? 0.04 * Math.sin(t * 17) : 0;
        arm.rotation.z = -0.6 - 0.45 * (0.5 + 0.5 * Math.sin(t * (S.laugh > 0 ? 9 : 1.6)));
        const fl = Math.sin(t * 0.8) > 0.9 ? (Math.sin(t * 50) > 0 ? 1 : 0.05) : 0.85 + 0.15 * Math.sin(t * 23);
        back.material.emissiveIntensity = 0.55 * fl; eyes.color.setHex(fl > 0.3 ? 0xff2a18 : 0x2a0402);
      },
      at: [p[0], p[2]],
    };
  })();
  updates.push((t, dt) => clown.update(t, dt));

  /* ---------- crows on the rooftops and rides; a few wheeling over the wheel ---------- */
  {
    const cm = createMerger();
    cm.add(new THREE.SphereGeometry(0.11, 8, 6).scale(0.9, 0.85, 2.0), 0x0a0a0c); cm.add(new THREE.SphereGeometry(0.075, 8, 6), 0x0a0a0c, 0, 0.1, 0.2);
    cm.add(new THREE.ConeGeometry(0.025, 0.09, 5).rotateX(Math.PI / 2), 0x1a1a1a, 0, 0.09, 0.3); cm.add(new THREE.BoxGeometry(0.12, 0.02, 0.18), 0x0a0a0c, 0, 0.02, -0.28, 0.25);
    const crowGeo = cm.mesh(null).geometry, crowMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2 });
    const perch = [];
    for (const q of (ctx.perches || [])) if (R() < 0.18) perch.push([q[0] + (R() - 0.5) * 2, q[1], q[2] + (R() - 0.5) * 2]); // on the booths' roofs
    for (let k = -5; k <= 5; k += 2) if (R() < 0.6) { const p = at('midway', 240, k * 2 + R()); perch.push([p[0], p[1] + 10.05, p[2]]); }
    for (let z = B.z0 + 2; z < B.z1 - 1; z += 2.6) if (R() < 0.5) perch.push([0, FL + 2.0 + 3.6 + 0.34, z]);
    const fe = at('ferris', 80, -22); perch.push([fe[0], fe[1] + 5.0, fe[2]]);
    const pm = new THREE.InstancedMesh(crowGeo, crowMat, perch.length), o = new THREE.Object3D();
    const yaws = perch.map(() => R() * 6.28);
    root.add(pm);
    // flyers: body plus two wings each, circling
    const nf = 7, fb = new THREE.InstancedMesh(crowGeo, crowMat, nf), wingGeo = new THREE.BoxGeometry(0.42, 0.015, 0.16); wingGeo.translate(0.21, 0, 0);
    const wl = new THREE.InstancedMesh(wingGeo, new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 0.6 }), nf * 2);
    root.add(fb, wl);
    const wh = at('ferris', 200, 0), sw = at('midway', 160, 0);
    const fly = Array.from({ length: nf }, (_, i) => ({ c: i < 4 ? [wh[0], wh[1] + 42 + R() * 14, wh[2]] : [sw[0], sw[1] + 24 + R() * 8, sw[2]], r: 14 + R() * 18, w: (0.18 + R() * 0.15) * (R() < 0.5 ? -1 : 1), a: R() * 6.28, f: R() * 6 }));
    // a perched crow now and then hops round to face another way
    const tick = { t: 0 };
    updates.push((t, dt) => {
      tick.t -= dt;
      if (tick.t <= 0) { tick.t = 0.6 + R() * 1.5; yaws[Math.floor(R() * yaws.length)] = R() * 6.28; }
      perch.forEach((p, i) => { o.position.set(...p); o.rotation.set(0, yaws[i], 0); o.scale.setScalar(1); o.updateMatrix(); pm.setMatrixAt(i, o.matrix); });
      pm.instanceMatrix.needsUpdate = true;
      fly.forEach((F, i) => {
        F.a += F.w * dt; const x = F.c[0] + Math.cos(F.a) * F.r, z = F.c[2] + Math.sin(F.a) * F.r, y = F.c[1] + Math.sin(t * 0.5 + i) * 2.5;
        const head = Math.atan2(-Math.sin(F.a) * Math.sign(F.w), Math.cos(F.a) * Math.sign(F.w));
        o.position.set(x, y, z); o.rotation.set(0, head, Math.sign(F.w) * 0.35); o.scale.setScalar(2.2); o.updateMatrix(); fb.setMatrixAt(i, o.matrix);
        const flap = Math.sin(t * 9 + F.f) * 0.7 * (Math.sin(t * 0.7 + i) > 0 ? 1 : 0.15);
        for (const s of [-1, 1]) {
          const w = new THREE.Object3D(); w.position.copy(o.position); w.rotation.copy(o.rotation); w.scale.setScalar(2.2);
          w.rotateY(s < 0 ? Math.PI : 0); w.rotateZ(flap * (s < 0 ? -1 : 1) * (s < 0 ? -1 : 1)); w.updateMatrix();
          wl.setMatrixAt(i * 2 + (s < 0 ? 0 : 1), w.matrix);
        }
      });
      fb.instanceMatrix.needsUpdate = true; wl.instanceMatrix.needsUpdate = true;
    });
  }

  /* ---------- rats scurrying in front of the window you're at; litter blowing across ---------- */
  {
    const rg = createMerger();
    rg.add(new THREE.SphereGeometry(0.06, 8, 6).scale(1, 0.8, 2.1), 0x2a2420); rg.add(new THREE.SphereGeometry(0.035, 6, 5).scale(1, 0.9, 1.4), 0x2a2420, 0, 0.01, 0.13);
    rg.beam([0, 0.0, -0.12], [0, -0.02, -0.34], 0.008, 0x5a4a44, 3);
    const rat = new THREE.InstancedMesh(rg.mesh(null).geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), 6);
    root.add(rat);
    const rats = Array.from({ length: 6 }, () => ({ from: null, to: null, k: 1, pause: R() * 3, speed: 2.5 + R() * 2 }));
    const o = new THREE.Object3D();
    let lastSt = null;
    const spot = st => { const [dx, dz] = st.dir, sx = -dz, sz = dx, f = 3 + R() * 18, s = (R() - 0.5) * (8 + f * 1.2); return [st.ball[0] + dx * f + sx * s, st.ball[2] + dz * f + sz * s]; };
    updates.push((t, dt) => {
      const st = ctx.frame && ctx.frame.st; if (!st) return;
      if (st !== lastSt) { lastSt = st; for (const q of rats) { q.from = spot(st); q.to = q.from; q.k = 1; q.pause = R() * 4; } }
      rats.forEach((q, i) => {
        if (q.k >= 1) { q.pause -= dt; if (q.pause <= 0) { q.from = q.to; q.to = spot(st); q.k = 0; q.len = Math.hypot(q.to[0] - q.from[0], q.to[1] - q.from[1]) || 1; q.pause = 0.6 + R() * 4; } }
        else q.k = Math.min(1, q.k + dt * q.speed / q.len);
        const x = q.from[0] + (q.to[0] - q.from[0]) * q.k, z = q.from[1] + (q.to[1] - q.from[1]) * q.k;
        o.position.set(x, groundRaw(x, z) + 0.05 + (q.k < 1 ? Math.abs(Math.sin(t * 30 + i)) * 0.02 : 0), z);
        o.rotation.set(0, Math.atan2(q.to[0] - q.from[0], q.to[1] - q.from[1]), 0); o.scale.setScalar(1.3); o.updateMatrix(); rat.setMatrixAt(i, o.matrix);
      });
      rat.instanceMatrix.needsUpdate = true;
    });
    // litter: papers and cups tumbling across the ground with the wind
    const n = lowq ? 40 : 70, lit = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.28, 0.34), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), n);
    const c = new THREE.Color(), P = [];
    for (let i = 0; i < n; i++) { const a = R() * 6.28, r = 7 + R() * 80; P.push({ x: Math.sin(a) * r, z: Math.cos(a) * r, sp: 0.4 + R() * 1.2, spin: R() * 6, ph: R() * 6.28 }); lit.setColorAt(i, c.setHex([0xb8b2a0, 0x9a9484, 0x8a2a2a, 0xa89a6a][i % 4]).multiplyScalar(0.8 + R() * 0.3)); }
    root.add(lit);
    const wind = [0.85, 0.53];
    updates.push((t, dt) => {
      const gust = 0.4 + 0.6 * Math.max(0, Math.sin(t * 0.35)) + 0.3 * Math.sin(t * 1.7);
      P.forEach((q, i) => {
        const v = q.sp * gust; q.x += wind[0] * v * dt; q.z += wind[1] * v * dt;
        if (Math.hypot(q.x, q.z) > 92) { q.x -= wind[0] * 170; q.z -= wind[1] * 170; }
        if (nearBuilding(q.x, q.z, 0.4)) { q.x += wind[1] * 2; q.z -= wind[0] * 2; }
        const hop = Math.max(0, Math.sin(t * 2.3 + q.ph)) * 0.4 * gust;
        o.position.set(q.x, groundRaw(q.x, q.z) + 0.03 + hop, q.z);
        o.rotation.set(-Math.PI / 2 + hop * 3 * Math.sin(t * 4 + q.ph), q.spin + t * gust * 0.8, hop * 2); o.scale.setScalar(1); o.updateMatrix(); lit.setMatrixAt(i, o.matrix);
      });
      lit.instanceMatrix.needsUpdate = true;
    });
  }

  return {
    clown,
    update(t, dt) { U.uT.value = t; for (const f of updates) f(t, dt); },
  };
}

function mergeGeos(list) {
  const pos = [], nor = [], uv = [];
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
}
let _glow = null, _pool = null;
function glowTex() { return _glow || (_glow = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,240,210,0.7)'); gr.addColorStop(1, 'rgba(255,200,140,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }, { srgb: false })); }
function poolTex() { return _pool || (_pool = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }, { srgb: false })); }
