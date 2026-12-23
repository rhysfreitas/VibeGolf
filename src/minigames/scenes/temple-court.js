// The Temple Court in autumn (Wedge Ladder's second scene, 22 December 2026, Rhys's pick from four sketches). One cause: a
// spring laid a level fan of gravel between two spurs. The monks led the water down each side, raked the gravel, and set a
// stone sill across it at each rung: the sill is on the number. The place is a picture with depth
// (tools/minigames/wedge-ladder/bake/temple.py); the zones, their lights, the boards and the flags are wedge-stage.js's.
// Live here: the falling maple leaves; the water in the channels moves in the picture.

import { rng } from '../../world/stage.js';
import { YD } from '../wedge-logic.js';
import { createWedgeScene, RW } from './wedge-stage.js';

// what a ball meets (temple.py `fn`, without its small unevenness): the court is level; a channel down each side, then the
// terraces; the hall's podium across the far end
const XE = RW + 1.6, HALL = 158;
function groundAt(x, z) {
  const s = Math.abs(x), d = -z;
  if (s < XE) return d > HALL - 16 ? Math.min(2.6, (d - HALL + 16) * 0.8) + Math.max(0, d - HALL + 5) * 1.2 : 0;
  if (s < XE + 2.6) return -0.62;
  const q = s - XE - 2.8; return 2.2 + 0.03 * Math.max(0, q) + (q > 14 ? 3.2 + (q - 14) * 0.2 : 0) + Math.max(0, q - 34) * 0.42;
}
const surfaceAt = x => (Math.abs(x) < RW + 1 ? 'fairway' : 'rough');

export function createTempleCourt(container) {
  return createWedgeScene(container, {
    plate: 'wl_temple', groundAt, surfaceAt,
    sky: { elev: 35, az: 241, sunColor: 0xffe0b0, sunInt: 2.6, hemiSky: 0xcfe0f4, hemiGround: 0xb8a890, hemiInt: 0.9 },
    lights: { near: 0xffa030, far: 0xffa030, y: 0.26, size: 0.42, n: 15 }, zone: 0xff9a14,
    // the boards by the lanterns (temple.py `boards`): the rung you're on is lit from inside like the hall's screens
    board: {
      at(yd) { const k = 1 + 0.0065 * yd; return { x: RW - 1.7, d: yd * YD + 4 * YD + 0.75 - 0.06, y: 0.42 * k, w: 1.55 * k, h: 1.05 * k }; },
      paint(g, w, h, yd) { const r = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.62); r.addColorStop(0, '#fff0c4'); r.addColorStop(1, '#ffb84e'); g.fillStyle = r; g.fillRect(0, 0, w, h); g.fillStyle = '#a81408'; g.font = '700 122px "Saira Semi Condensed", "Arial Narrow", sans-serif'; g.fillText(yd, w / 2, h / 2 + 8); },
    },
    build({ st, add, basic }) {
      const R = rng(9), N = st.coarse ? 36 : 60, sh = new THREE.Shape();
      [[0, -1], [0.3, -0.42], [0.95, -0.35], [0.42, 0.05], [0.62, 0.8], [0, 0.38], [-0.62, 0.8], [-0.42, 0.05], [-0.95, -0.35], [-0.3, -0.42]].forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
      const m = add(new THREE.InstancedMesh(new THREE.ShapeGeometry(sh), basic(0xffffff, { side: THREE.DoubleSide }), N), 1), c = new THREE.Color(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
      const pal = [0xc8301a, 0xd8501c, 0xe8882a, 0xf0b840, 0xa82218];
      const leaf = Array.from({ length: N }, (_, i) => { m.setColorAt(i, c.set(pal[i % 5])); const d = 3 + R() ** 1.4 * 62; return { x: (R() * 2 - 1) * Math.min(RW + 2, 5 + d * 0.62), d, h: 7 + R() * 5, v: 0.5 + R() * 0.45, ph: R() * 60, w: 1 + R() * 1.5, k: 0.07 + R() * 0.035 + d * 0.0012 }; });
      return {
        animate(t) {
          leaf.forEach((L, i) => {
            const T = L.h / L.v + 6, u = (t + L.ph) % T, y = Math.max(0.05, L.h - u * L.v), down = y <= 0.05, a = down ? L.h / L.v : u, k = L.k * Math.min(1, (T - u) / 1.5); // it lies a while, then goes
            p.set(L.x + Math.sin(a * L.w + L.ph) * 0.6 + a * 0.12, y, -L.d + Math.cos(a * 0.8 + L.ph) * 0.4);
            e.set(-Math.PI / 2 + (down ? 0.1 : Math.sin(a * 2.1 * L.w) * 1.1), (down ? 0 : Math.cos(a * 1.7) * 0.9), a * 1.3 + L.ph); m.setMatrixAt(i, M.compose(p, q.setFromEuler(e), s.setScalar(k)));
          });
          m.instanceMatrix.needsUpdate = true;
        },
      };
    },
  });
}
