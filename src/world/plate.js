// A place rendered once and stood behind the live scene (Shape It's three scenes, 22 December 2026, Rhys: "landform
// first" for the mini games). A game whose camera never moves only ever shows its place from one spot, so the place is
// modelled and lit offline in as much detail as it likes (tools/minigames/shape-it/bake/) and saved as one picture
// with its depth. In the game it is looked up by view direction and writes that depth, so everything live (the ball,
// its tracer, the gates, the map) passes in front of it or behind it as if it were all there.
//
//   const plate = createPlate('fountains');  scene.add(plate.mesh);  await plate.ready;  plate.tick(t);
//
// Two pictures a place, one for each eye the game has (src/stance.js): 'wide' from the stance behind the ball, wide
// enough for any phone, and 'screen' from the projector's eye over the ball. screenFit() picks.
//   assets/plates/<name>_<eye>.webp    the picture, sRGB
//   assets/plates/<name>_<eye>_z.png   R, G: log2 of the depth in metres (16 bits); B: what it is, for the parts that
//                                      move: 1 falling water, 3 a rill, 4 a warning beacon, 5 a running light, 6 a glow
// Global THREE.

import { screenFit } from '../prefs.js';

// what each picture spans, as tangents from its own axis: the pitch down, then left, right, bottom, top. These are the
// bake's cameras (bl.py `platecam`): change them together.
const T25 = Math.tan(25 * Math.PI / 180), PITCH = Math.atan2(1.55, 3.2) - Math.atan(0.76 * T25);
export const EYES = {
  wide: { at: [0, 1.55, 3.2], pitch: PITCH, span: [-2.5 * T25, 2.5 * T25, -T25, T25] },
  screen: { at: [0, 1.55, 0], pitch: 0, span: [-0.585 * 2560 / 1498, 0.585 * 2560 / 1498, -0.7, 0.47] },
};

const loadTex = u => new Promise((ok, no) => new THREE.TextureLoader().load(u, ok, undefined, no));

// extra: { name: { tex: 'file in assets/plates' } | value } more uniforms, and glsl run on `col` (linear) with `P` the
// place's world position, `z` its depth, `kind` its B channel and `uTime`
// eyes: the bake's cameras, where a game's stance isn't Shape It's (Trouble Shooters: scenes/trouble-scene.js, the Shooting Gallery: scenes/gallery-scene.js)
export function createPlate(name, { eye = screenFit() ? 'screen' : 'wide', eyes = EYES, uniforms = {}, glsl = '' } = {}) {
  const E = eyes[eye], base = `assets/plates/${name}_${eye}`;
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, fog: false, toneMapped: false,
    uniforms: { uC: { value: blank }, uZ: { value: blank }, uSpan: { value: new THREE.Vector4(...E.span) }, uP: { value: new THREE.Vector2(Math.cos(E.pitch), Math.sin(E.pitch)) }, uAt: { value: new THREE.Vector3(...E.at) }, uTime: { value: 0 }, ...uniforms },
    vertexShader: `varying vec3 vD; varying vec2 vPz;
      void main(){ vD = position; vPz = vec2(projectionMatrix[2][2], projectionMatrix[3][2]); gl_Position = projectionMatrix * viewMatrix * vec4(position * 1000.0 + cameraPosition, 1.0); }`,
    fragmentShader: `uniform sampler2D uC, uZ; uniform vec4 uSpan; uniform vec2 uP; uniform vec3 uAt; uniform float uTime; varying vec3 vD; varying vec2 vPz;
      ${Object.keys(uniforms).map(k => uniforms[k].glsl || '').join('\n')}
      float ph(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); }
      float pn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(ph(i), ph(i + vec2(1, 0)), f.x), mix(ph(i + vec2(0, 1)), ph(i + vec2(1, 1)), f.x), f.y); }
      float at(vec3 d){ // how far the picture is that way
        float f = max(-d.z * uP.x - d.y * uP.y, 0.05), u = d.y * uP.x - d.z * uP.y; vec2 e = texture2D(uZ, clamp((vec2(d.x, u) / f - uSpan.xz) / (uSpan.yw - uSpan.xz), 0.0005, 0.9995)).rg * 255.0;
        return exp2((e.x * 256.0 + e.y) / 65535.0 * 15.0) * 0.5 / f;
      }
      void main(){
        vec3 d = normalize(vD);
        if (distance(cameraPosition, uAt) > 1.0) { // seen from somewhere else (a lake's mirror): walk along the ray to where the picture's depth meets it
          vec3 r = d; float t = 400.0; for (int i = 0; i < 4; i++) { r = normalize(cameraPosition + d * t - uAt); t = min(at(r), 6000.0); } d = r;
        }
        float f = -d.z * uP.x - d.y * uP.y, u = d.y * uP.x - d.z * uP.y;
        if (f < 0.05) discard;
        vec2 q = (vec2(d.x, u) / f - uSpan.xz) / (uSpan.yw - uSpan.xz);
        float past = max(q.y - 1.0, -q.y); // a phone held upright sees over the picture's edge
        q = clamp(q, 0.0005, 0.9995);
        vec4 c = texture2D(uC, q); if (c.a < 0.5) discard; // a gap in the picture shows the live scene
        vec3 e = texture2D(uZ, q).rgb * 255.0; float z = exp2((e.r * 256.0 + e.g) / 65535.0 * 15.0) * 0.5;
        float kind = floor(e.b + 0.5); vec3 P = uAt + d * (z / f), col = pow(c.rgb, vec3(2.2));
        if (past > 0.0) { // past it: the edge's own colour, blurred along it, going dark
          vec3 s = vec3(0.0); for (int i = -6; i <= 6; i++) s += texture2D(uC, vec2(clamp(q.x + float(i) * 0.03, 0.0, 1.0), clamp(q.y, 0.03, 0.97))).rgb; s = pow(s / 13.0, vec3(2.2));
          col = mix(col, s, smoothstep(0.0, 0.05, past)) * (1.0 - 0.75 * smoothstep(0.0, 0.6, past));
        }
        if (kind == 1.0) { float n = pn(vec2((P.x + P.z) * 1.3, P.y * 0.16 + uTime * 1.9)) * 0.6 + pn(vec2((P.x - P.z) * 3.1, P.y * 0.4 + uTime * 3.7)) * 0.4; col *= 0.5 + 1.0 * n; }
        else if (kind == 3.0) col *= 0.75 + 0.5 * pn(P.xz * vec2(5.0, 2.2) + vec2(uTime * 0.3, uTime * 1.6));
        else if (kind == 4.0) col *= 0.12 + 0.88 * smoothstep(0.55, 0.9, sin(uTime * 2.6 + floor(P.z * 0.02) * 1.7 + step(0.0, P.x) * 3.14));
        else if (kind == 5.0) { float k = max(0.0, sin(P.z * 0.055 + uTime * 4.0)); col *= 0.3 + 0.9 * k * k; }
        else if (kind == 6.0) col *= 0.86 + 0.14 * sin(uTime * 1.7);
        ${glsl}
        // the picture's near ground sits a little deeper than it is, so the live ball and its shadow stand on it cleanly
        z = z * 1.004 + (z < 9.0 ? 0.16 : 0.0);
        float along = dot(uAt + d * (z / f) - cameraPosition, -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2])); // depth along the live camera's axis
        gl_FragDepth = clamp((-vPz.x + vPz.y / max(along, 0.05)) * 0.5 + 0.5, 0.0, 0.99999);
        gl_FragColor = vec4(col, 1.0);
        #include <encodings_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), mat); mesh.frustumCulled = false; mesh.renderOrder = -20; mesh.visible = false;
  const ready = Promise.all([loadTex(base + '.webp'), loadTex(base + '_z.png'), ...Object.keys(uniforms).filter(k => uniforms[k].load).map(async k => { const t = await loadTex(`assets/plates/${uniforms[k].load}_${eye}.webp`); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; uniforms[k].value = t; })])
    .then(([c, z]) => {
      for (const t of [c, z]) { t.generateMipmaps = false; t.premultiplyAlpha = false; t.minFilter = t.magFilter = t === z ? THREE.NearestFilter : THREE.LinearFilter; }
      mat.uniforms.uC.value = c; mat.uniforms.uZ.value = z; mesh.visible = true;
    });
  return { mesh, ready, eye, tick(t) { mat.uniforms.uTime.value = t % 3600; } };
}

// A prop modelled and rendered once in its scene's own light, stood in the scene at its true place and depth: a balloon, a
// gate's mast, the map's surround. It faces the fixed eye, and moves, turns and is hit like the model it replaces.
const TEX = {};
const waits = [];
export function cardTex(name) {
  if (TEX[name]) return TEX[name];
  let done; waits.push(new Promise(ok => { done = ok; }));
  const t = new THREE.TextureLoader().load(`assets/cards/${name}.webp`, done, undefined, done);
  t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return (TEX[name] = t);
}
export const cardsReady = () => Promise.all(waits); // every picture asked for so far
export function cardMat(name, o = {}) { return new THREE.MeshBasicMaterial({ map: cardTex(name), transparent: true, alphaTest: 0.03, toneMapped: false, fog: false, side: THREE.DoubleSide, ...o }); }
export function card(name, x0, x1, y0, y1, o) {
  const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
  return new THREE.Mesh(g, cardMat(name, o));
}
// the map's surround (createFlightPlanMonitor's body): the picture round the screen; box is the picture's extent and
// sw0 x sh0 the screen's size in it, in the picture's own units
export function cardBody(name, box, sw0, sh0, more = {}) {
  return {
    yaw: 0, ...more,
    build(grp) {
      const m = card(name, ...box, { depthTest: true }); m.renderOrder = 20; m.frustumCulled = false; grp.add(m);
      return { layout({ sw, sh }) { m.scale.set(sw / sw0, sh / sh0, 1); m.position.z = -0.003; } };
    },
  };
}
