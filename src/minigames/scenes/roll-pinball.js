// On a Roll: the Pinball Table. The makers pressed a steel well into the playfield so a ball could be caught and rolled
// about in it; the art, the lamps, the bumpers and the rails were all laid out round that well (bake/pin.py). The rings
// are the big round lamps set in its floor (Rhys, 22 December 2026: lamps only, no posts). The ball is live: satin
// chrome (his pick, "chrome but not so reflective"), showing the table from where it stands.
import { createRollPlates } from './roll-plates.js';
import { MID, R, DROP } from '../roll-logic.js';

export async function createPinballTable(container) {
  const T = await createRollPlates(container, {
    place: 'pinball', sun: [-0.25, 0.86, 0.35], ao: 0.72, shade: 0.10, reflect: 0.42, light: [0xcfd0ff, 0x3a2c5a, 0.8, 0xfff0dc, 0.8], glow: [1.0, 0.30, 0.02], ringBurst: 0xffc45a, pulse: '0.12',
    // the small lamps along the printed way run toward the middle
    glsl: 'if (kind == 8.0) { float k = max(0.0, sin(length(P.xz - uLc.xz) * 0.22 + uTime * 5.0)); col *= 0.35 + 1.0 * k * k; }' });
  const env = await T.load('roll_pinball_env.webp'); env.generateMipmaps = true; env.minFilter = THREE.LinearMipmapLinearFilter; env.wrapS = THREE.RepeatWrapping; env.needsUpdate = true;
  const big = new THREE.Mesh(new THREE.SphereGeometry(R, 72, 48), T.material(`uniform sampler2D uEnv;
    vec3 look(vec3 d, float lod){ return pow(texture2DLodEXT(uEnv, vec2(0.5 + atan(d.x, -d.z) / 6.28318, 0.5 + asin(clamp(d.y, -1.0, 1.0)) / 3.14159), lod).rgb, vec3(2.2)); }
    float box(vec3 r, vec3 c, vec3 u, vec2 s, float soft){ float f = dot(r, c); if (f < 0.1) return 0.0; vec3 v = cross(c, u); vec2 p = abs(vec2(dot(r, u), dot(r, v)) / f) - s; return (1.0 - smoothstep(-soft, soft, p.x)) * (1.0 - smoothstep(-soft, soft, p.y)); }
    void main(){
      vec3 V = normalize(vW - cameraPosition), n0 = normalize(vN), o = normalize(vO);
      // fine scuffs that turn with it, so it shows it rolling
      float s1 = n3(vO * vec3(9.0, 1.2, 9.0)) - 0.5, s2 = n3(vO * vec3(1.2, 11.0, 2.0) + 9.0) - 0.5; vec3 n = normalize(n0 + vec3(s1, s2, s1 - s2) * 0.022);
      vec3 r = reflect(V, n); vec3 c;
      const vec3 C0 = vec3(0.0, ${(-DROP + R * 0.985).toFixed(2)}, ${(-MID).toFixed(3)});
      if (r.y < -0.02) { vec3 h = vW + r * ((${(-DROP).toFixed(1)} - vW.y) / r.y), e = h - C0; float far = length(h.xz - C0.xz); c = look(normalize(mix(r, normalize(e), smoothstep(190.0, 80.0, far))), 3.4);
        float q = length(h.xz - uLc.xz); c = mix(c, vec3(1.0, 0.24, 0.0) * 1.25, uGk * (1.0 - smoothstep(13.0, 16.5, q)) * 0.9); }
      else c = look(r, 3.8);
      float lt = box(r, normalize(vec3(0.0, 0.82, 0.57)), vec3(1.0, 0.0, 0.0), vec2(0.26, 0.10), 0.20) * 1.5 + box(r, normalize(vec3(0.62, 0.62, 0.48)), normalize(vec3(-0.61, 0.79, 0.0)), vec2(0.10, 0.20), 0.26) * 0.5;
      float fr = pow(1.0 - max(0.0, dot(-V, n0)), 4.0);
      c = c * vec3(0.80, 0.80, 0.84) * (0.92 + fr * 0.3) + litBy(n) * 0.10 + lt * vec3(1.0, 0.96, 0.90) + warm(vW, n0) * 0.10;
      c *= 0.94 + 0.10 * n3(vO * 2.2) - 0.20 * smoothstep(0.80, 0.86, n3(vO * vec3(5.0, 0.8, 5.0) + 3.0));
      c *= mix(0.45, 1.0, smoothstep(-1.0, -0.72, n0.y));
      gl_FragColor = vec4(c, 1.0);
      #include <encodings_fragment>
    }`, { uniforms: { uEnv: { value: env } }, extensions: { shaderTextureLOD: true } }));
  T.big(big);
  const q = new THREE.Quaternion(), ax = new THREE.Vector3();
  return T.finish({
    roll(dx, dz, m) { ax.set(dz, 0, -dx).normalize(); q.setFromAxisAngle(ax, m / R); big.quaternion.premultiply(q); },
    land(x, d, kind) { const m = kind === 'miss'; T.sparks(x, -DROP + 1, d, m ? 0x9aa3d0 : 0x7fe9ff, m ? 1.1 : 1.8, m ? 6 : 11); },
    thud(x, y, d) { T.sparks(x, y, d, 0xfff2b0, 3.4, 16); },
    mapLook: { banks: ['#6f7896', '#8a93b3', '#a8b0cc'], field: '#3d43b4', ball: '#e4e8f0', edge: '#1b1d2e', dim: '#aab2dd' },
  });
}
