// Golf HORSE: the Cul-de-sac. A road laid up an old stream hollow, so it is flat and stops at the hill; houses on the
// banks, woods on what was too steep to build on. Dusk, a block party, a court painted under the giant hoop. The place is
// a picture with depth (bake/street.py); what the two places share is horse-plates.js.
import { createHorsePlace } from './horse-plates.js';
import { HOOP, TEE_H } from '../horse-logic.js';

const BX = 25, BD = 88, YAW = -Math.atan2(BX, BD + 7) * 0.8;   // the board on the lawn (street.py)
export const createStreet = container => createHorsePlace(container, {
  place: 'street', day: 0,
  light: { sky: 0xb7a3c4, ground: 0x4a3d48, k: 0.75, sun: 0xffe2c0, sunK: 0.55, at: [-0.5, 0.8, 0.35] },
  board: { x: BX + 0.19 * Math.sin(YAW), y: -TEE_H + 5.2 + 0.12 + 2.225, z: -(BD - 0.19 * Math.cos(YAW)), yaw: YAW, w: 8.0, h: 4.4 },
  // a television going in a front room
  glsl: 'if (kind == 10.0) col *= 0.55 + 0.75 * ph(vec2(floor(uTime * 6.0), 3.0)) * (0.6 + 0.4 * ph(vec2(floor(uTime * 0.7), 8.0)));',
  build({ scene, glow }) {
    const rim = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xff7a2a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, fog: false })); rim.scale.setScalar(5); rim.position.set(HOOP.x, HOOP.y, HOOP.z); rim.renderOrder = 4; scene.add(rim);
    return { animate(clock) { rim.material.opacity = 0.5 + 0.2 * Math.sin(clock * 2); } };
  },
});
