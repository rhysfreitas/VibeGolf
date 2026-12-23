// On a Roll: the Hamster's Tank. He dug the hollow himself, down through the shavings to the packed layer, and pushed his
// things out to the edges; a willow fence keeps the sides up (bake/ham.py). The ring that counts is laid out in carrot, the
// next in blueberries. He is live in his clear ball: a picture of him from every side, mid-stride and at rest, facing
// the way he goes while the shell turns round him; a hit in flight tumbles him once round the inside (Rhys's pick).
import { createRollPlates } from './roll-plates.js';
import { R } from '../roll-logic.js';

const WHEEL = [[0.8525245, 0, -0.5226872, -88], [0.5226872, 0, 0.8525245, 368.03204], [0, -1, 0, 22.615023]];   // bake/ham.py prints it (Blender's x, d, y)

export async function createHamsterTank(container) {
  const T = await createRollPlates(container, {
    place: 'hamster', sun: [-0.80, 0.46, -0.22], ao: 0.42, shade: 0.20, track: [0.30, 1.6, 5.4], light: [0xfff2dc, 0xc79a5c, 1.0, 0xfff0d2, 0.8], aimEdge: 0.85, aimOver: '0.80, 0.88', ringBurst: 0xffa24a });
  const plastic = c => `void main(){ vec3 n = normalize(vN), V = normalize(vW - cameraPosition); if (dot(n, V) > 0.0) n = -n; vec3 h = normalize(vec3(-0.80, 0.46, -0.22) - V); float s = pow(max(0.0, dot(n, h)), 60.0); vec3 c = litBy(n) * vec3(${c}) * 1.55 + s * vec3(0.9, 0.85, 0.75) + pow(1.0 - abs(dot(n, V)), 3.0) * 0.06; gl_FragColor = vec4(c, 1.0); 
    #include <encodings_fragment>
  }`;
  const [run, env, shell, wheel] = await Promise.all([T.load('roll_hamster_run.webp'), T.load('roll_hamster_env.webp'), T.meshOf('roll_hamster_shell.bin', T.material(plastic('0.02, 0.33, 0.37'))), T.meshOf('roll_hamster_wheel.bin', T.material(plastic('0.03, 0.36, 0.40'), { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -400 }))]);
  env.generateMipmaps = true; env.minFilter = THREE.LinearMipmapLinearFilter; env.wrapS = THREE.RepeatWrapping; env.needsUpdate = true; run.generateMipmaps = true; run.minFilter = THREE.LinearMipmapLinearFilter; run.needsUpdate = true;
  // the wheel, turning slowly where he left it
  { const S = (r, c) => { const M = WHEEL, m = [M[0], M[2], M[1].map(v => -v)]; return m[r][c]; }, X = new THREE.Matrix4().set(S(0, 0), S(0, 2), -S(0, 1), S(0, 3), S(1, 0), S(1, 2), -S(1, 1), S(1, 3), S(2, 0), S(2, 2), -S(2, 1), S(2, 3), 0, 0, 0, 1), par = new THREE.Group(); par.matrixAutoUpdate = false; par.matrix.copy(X); par.add(wheel); T.scene.add(par); }
  const big = new THREE.Group(); big.add(shell);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(R * 0.985, 48, 32), T.material(`uniform sampler2D uEnv; void main(){ vec3 V = normalize(vW - cameraPosition), n = normalize(vN), r = reflect(V, n); float f = 0.010 + 0.55 * pow(1.0 - max(0.0, dot(-V, n)), 4.5);
      vec3 e = pow(texture2DLodEXT(uEnv, vec2(0.5 + atan(r.x, -r.z) / 6.28318, 0.5 + asin(clamp(r.y, -1.0, 1.0)) / 3.14159), 1.6).rgb, vec3(2.2)); float s = pow(max(0.0, dot(r, normalize(vec3(-0.80, 0.52, 0.30)))), 220.0) * 1.2;
      gl_FragColor = vec4(e * f + s + vec3(0.0, 0.006, 0.007), f * 0.85 + 0.03);
      #include <encodings_fragment>
    }`, { uniforms: { uEnv: { value: env } }, extensions: { shaderTextureLOD: true }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); glass.renderOrder = 3; big.add(glass);
  // him: 32 ways round, four moments of a stride (16 across, two rows a moment)
  const him = new THREE.Mesh(new THREE.PlaneGeometry(20, 20).translate(0, 6.6 - R, 0), new THREE.ShaderMaterial({ alphaToCoverage: true, toneMapped: false, fog: false, side: THREE.DoubleSide, uniforms: { uM: { value: run }, uF: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D uM; uniform vec2 uF; varying vec2 vUv; void main(){ vec2 q = (vec2(uF.x, 7.0 - uF.y) + clamp(vUv, 0.01, 0.99)) / vec2(16.0, 8.0); vec4 c = texture2D(uM, q); if (c.a < 0.12) discard; gl_FragColor = vec4(pow(c.rgb, vec3(2.2)), c.a);
      #include <encodings_fragment>
    }` })); him.renderOrder = -1;
  const loop = new THREE.Group(); loop.add(him); big.add(loop); T.big(big);
  const q = new THREE.Quaternion(), ax = new THREE.Vector3(); let head = 2.6, want = 2.6, stride = 0, on = 0, tumble = 0;
  return T.finish({
    roll(dx, dz, m) { ax.set(dz, 0, -dx).normalize(); q.setFromAxisAngle(ax, m / R); shell.quaternion.premultiply(q); want = Math.atan2(dx, -dz); stride += m / 1.5; on = 0.25; },
    reset() { tumble = 0; loop.rotation.set(0, 0, 0); }, seat() { head += Math.PI; want += Math.PI; },
    tick(t, dt) {
      on = Math.max(0, on - dt); let w = want - head; w = Math.atan2(Math.sin(w), Math.cos(w)); head += w * Math.min(1, dt * 5);
      wheel.rotation.y = Math.sin(t * 0.13) * 1.4 + t * 0.25;
      // which picture of him: the way he faces, as seen from here
      const c = T.camera.position, az = Math.atan2(big.position.x - c.x, c.z - big.position.z), f = ((Math.round((head - az) / (2 * Math.PI) * 32) % 32) + 32) % 32, s = on > 0 ? Math.floor(stride) % 4 : 0;
      him.material.uniforms.uF.value.set(f % 16, s * 2 + (f >> 4)); loop.rotation.y = -az; loop.rotation.order = 'YXZ'; him.rotation.x = -Math.atan2(c.y - big.position.y, Math.hypot(c.x - big.position.x, c.z - big.position.z));
      him.position.y = on > 0 ? 0.25 * Math.abs(Math.sin(stride * 1.57)) : 0; him.scale.y = on > 0 ? 1 : 1 + 0.008 * Math.sin(t * 2.6);
      if (tumble > 0) { tumble = Math.max(0, tumble - dt / 0.75); const u = 1 - tumble; loop.rotation.z = -6.2832 * u * u * (3 - 2 * u); if (!tumble) loop.rotation.z = 0; }
    },
    land(x, d, kind) { T.press(x, d, 2.2, 0.7); T.puffAt(x, d, 0.5, 0xe8cf9c, kind === 'miss' ? 5 : 9, 2.2, 6); },
    thud(x, y, d) { T.sparks(x, y, d, 0xffffff, 2.4, 12); tumble = 1; },
    mapLook: { banks: ['#b3945f', '#c5a874', '#d8c08c'], field: '#f2e6c2', ball: '#e9ad58', edge: '#1d7f8c', dim: '#8a7350' },
  });
}
