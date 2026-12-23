// The Airfield at sunrise (Wedge Ladder's first scene, redone place first on 22 December 2026). One cause: a river swung
// away and left a dead-level bench and its old channel. The war laid a runway on the bench, slab by slab; the mist lies in
// the channel, the woods stand on the banks the river cut, and balloon crews use the far end. The place is a picture with
// depth (tools/minigames/wedge-ladder/bake/air.py); the zones, their lights, the boards and the flags are
// wedge-stage.js's. Live here: the windsock, the drifting mist, the balloons' burners.

import { fbm, sstep } from '../../world/stage.js';
import { YD } from '../wedge-logic.js';
import { createWedgeScene, RW } from './wedge-stage.js';

// level all round you, hills a long way off
const groundAt = (x, z) => { const out = Math.max(Math.abs(x) - 300, -z - 700, z - 160, 0); return out > 0 ? sstep(0, 220, out) * (14 + 50 * fbm(x / 260, z / 260)) : 0; };
const surfaceAt = (x, z) => (Math.abs(x) < RW + 1 && z < 18 && z > -420 ? 'fairway' : 'rough');

const GLSL = `
  if (kind == 7.0) { float w = sin(uTime * 0.55 + floor(P.x * 0.05) * 2.4); col *= 0.80 + 0.26 * smoothstep(0.0, 0.35, w) * (0.93 + 0.07 * sin(uTime * 31.0)); } // a burner, on and off
  else if (P.y < 9.0 && P.z < -80.0 && z < 900.0) { // the mist, creeping along the old channel
    float m = pn(P.xz * vec2(0.022, 0.012) + vec2(uTime * 0.035, 0.0)) * 0.65 + pn(P.xz * vec2(0.05, 0.027) - vec2(uTime * 0.05, 0.0)) * 0.35;
    col = mix(col, vec3(0.62, 0.45, 0.33), 0.55 * smoothstep(0.46, 0.80, m) * smoothstep(9.0, 0.0, P.y) * smoothstep(80.0, 170.0, -P.z) * smoothstep(24.0, 52.0, abs(P.x)));
  }`;

export function createAirfield(container) {
  return createWedgeScene(container, {
    plate: 'wl_airfield', glsl: GLSL, groundAt, surfaceAt,
    sky: { elev: 10, az: 152, sunColor: 0xffb46a, sunInt: 2.4, hemiSky: 0xd8c8c8, hemiGround: 0x8a6a4a, hemiInt: 0.9 },
    lights: { near: 0x18ff4a, far: 0xff2a14, y: 0.2, size: 0.3 }, zone: 0xffa21a,
    // the lit airfield signs (air.py `boards`): the rung you're on turns amber
    board: {
      at(yd, i) { const k = 1 + 0.62 * (yd - 40) / 80; return { x: RW + 1.7 + 0.2 * i, d: yd * YD - 0.16, y: 0.42 * k - 0.06, w: 1.75 * k, h: 1.12 * k }; },
      paint(g, w, h, yd) { g.fillStyle = '#ffc21e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a4a00'; g.lineWidth = 8; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#1a1206'; g.font = '700 126px "Saira Semi Condensed", "Arial Narrow", sans-serif'; g.fillText(yd, w / 2, h / 2 + 8); },
    },
    build({ add, basic }) {
      // the windsock on its pole (air.py `ws`): five bands, filling and dropping
      const NS = 10, NR = 14, g = new THREE.CylinderGeometry(1, 1, 1, NR, NS, true), p = g.attributes.position, c = new Float32Array(p.count * 3), base = [];
      for (let i = 0; i < p.count; i++) {
        const u = p.getY(i) + 0.5, a = Math.atan2(p.getZ(i), p.getX(i)); base.push([u, a]);
        const lit = 0.62 + 0.38 * Math.max(0, Math.cos(a - 0.6)), band = Math.floor(u * 4.999) % 2; (band ? [0.92, 0.82, 0.70] : [0.93, 0.27, 0.05]).forEach((v, k) => { c[i * 3 + k] = v * lit; });
      }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      const sock = add(new THREE.Mesh(g, basic(0xffffff, { vertexColors: true, side: THREE.DoubleSide }))); sock.position.set(-24.5, 6.35, -62); const yaw = 62 * Math.PI / 180, dx = Math.sin(yaw), dz = -Math.cos(yaw);
      return {
        animate(t) {
          const puff = 0.75 + 0.25 * Math.sin(t * 0.7) * Math.sin(t * 0.31 + 1);
          for (let i = 0; i < p.count; i++) {
            const [u, a] = base[i], s = u * 3.4, r = 0.42 - 0.26 * u, sway = Math.sin(t * 2.3 - u * 4) * 0.22 * u, y = -(1.35 - puff) * 1.5 * u * u + Math.sin(t * 3.1 - u * 5) * 0.09 * u, k = Math.cos(a) * r + sway;
            p.setXYZ(i, dx * s - dz * k, y + Math.sin(a) * r, dz * s + dx * k);
          }
          p.needsUpdate = true;
        },
      };
    },
  });
}
