// On a Roll: the Snowfield. A warm spring melted a lake out under the glacier; it drained, and the ice roof sank into the
// hollow and froze there. Seven rings of old stones stand on it, a ledge either side (tools/minigames/on-a-roll/bake/snow.py).
// The snowball is live and leaves its groove; everything else is the picture (roll-plates.js).
import { createRollPlates } from './roll-plates.js';
import { R } from '../roll-logic.js';

export async function createSnowfield(container) {
  const T = await createRollPlates(container, {
    place: 'snow', sun: [-0.62, 0.42, 0.45], ao: 0.62, shade: 0.12, track: [0.50, 2.0, 6.4], trackTint: '1.15, 0.95, 0.55', light: [0xa9c2ee, 0x5b6d94, 0.9, 0xc8d8ff, 0.7], glow: [1.0, 0.40, 0.12], blaze: true, ringBurst: 0xffb45a });
  // a ball of packed snow: lumps in its outline, the layers it was rolled up in, all in the light measured there
  const g = new THREE.SphereGeometry(R, 72, 48), p = g.attributes.position, lump = (x, y, z) => 0.5 * Math.sin(x * 3.1 + 1) * Math.sin(y * 2.7 + 2) * Math.sin(z * 3.3) + 0.32 * Math.sin(x * 6.3 + y * 4.1) * Math.sin(z * 5.7 + 1) + 0.16 * Math.sin(y * 11 + z * 7) * Math.sin(x * 9.5);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / R, y = p.getY(i) / R, z = p.getZ(i) / R, k = R * (0.992 + 0.022 * lump(x, y, z)); p.setXYZ(i, x * k, y * k, z * k); }
  g.computeVertexNormals();
  const big = new THREE.Mesh(g, T.material(`uniform mat4 modelMatrix;
    float hh(vec3 p){ return n3(p * 0.34) * 1.5 + n3(p * 0.9 + 7.0) * 0.42 + n3(p * 2.4 + 3.0) * 0.13 + n3(p * 6.0) * 0.045; }
    void main(){
      float e = 0.12, h = hh(vO); vec3 gr = vec3(hh(vO + vec3(e, 0, 0)) - h, hh(vO + vec3(0, e, 0)) - h, hh(vO + vec3(0, 0, e)) - h) / e;
      vec3 n = normalize(normalize(vN) - mat3(modelMatrix) * gr * 0.42); float low = smoothstep(-13.2, -6.0, vO.y * 0.0 + (vW.y + 0.0) - uBy.x);
      vec3 c = litBy(n) * (0.84 + 0.10 * h) * mix(0.55, 1.0, low) + warm(vW, n) * 0.55;
      float sp = step(0.985, h3(floor(vO * 9.0))) * 0.25; c *= 1.0 + sp;
      gl_FragColor = vec4(c, 1.0);
      #include <encodings_fragment>
    }`.replace('uniform mat4 modelMatrix;', 'uniform mat4 modelMatrix; uniform vec2 uBy;'), { uniforms: { uBy: { value: new THREE.Vector2() } } }));
  T.big(big);
  const q = new THREE.Quaternion(), ax = new THREE.Vector3();
  return T.finish({
    roll(dx, dz, m) { ax.set(dz, 0, -dx).normalize(); q.setFromAxisAngle(ax, m / R); big.quaternion.premultiply(q); },
    tick() { big.material.uniforms.uBy.value.x = big.position.y; },
    land(x, d, kind) { T.press(x, d, 2.6, 0.8); T.puffAt(x, d, 0.5, 0xdfe9fb, kind === 'miss' ? 6 : 11, 2.3, 6); },
    thud(x, y, d) { T.sparks(x, y, d, 0xffffff, 2.6, 13); const p = T.at(x, y, d); T.puff(p.x, p.y, p.z, 0xe6eefc, 12, 3, 4); },
    mapLook: {},
  });
}
