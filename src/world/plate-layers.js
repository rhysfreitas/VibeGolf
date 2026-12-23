// Parts of a place that come and go, or move (Cannon Duel, 22 December 2026): each is a picture cut from the same eye
// as the place's own (src/world/plate.js), with its own depth, so a tower standing, the same tower fallen, a ship that
// rides the swell and the place behind them all hide one another as solid things would. Global THREE.
//
//   const L = await loadLayers('assets/plates/duel/', 'forts', { eyes, eye });
//   const m = L.mesh('keep', { pivot: [x, y, z] });     m.scale / m.rotation turn about the pivot; m.visible switches it
//                                                       o.clip: drawn only up to that height over the pivot
//   L.meta                                              what else the bake wrote down (flags, crew ...)
//
// <place>.json: { layers: { name: { wide: { box: [left, right, bottom, top] as shares of the eye's picture, d: metres } } } }
//   <place>_<name>_<eye>.webp   the picture, with its outline; _z.png: R, G log2 depth (as a plate's), B what moves:
//                               4 a warning light, 6 a flame, 7 hung on a line and swinging (o.swing)

const tex = u => new Promise((ok, no) => new THREE.TextureLoader().load(u, ok, undefined, no));
export const layerTime = { value: 0 };

export async function loadLayers(dir, place, { eyes, eye }) {
  const meta = await (await fetch(`${dir}${place}.json`)).json(), pics = {};
  await Promise.all(Object.entries(meta.layers).map(async ([n, L]) => {
    const e = L[eye] ? eye : L.wide && !L.near ? 'wide' : null; if (!e) return;            // something of your own that this eye doesn't see
    const [c, z] = await Promise.all([tex(`${dir}${place}_${n}_${e}.webp`), tex(`${dir}${place}_${n}_${e}_z.png`)]);
    for (const t of [c, z]) { t.generateMipmaps = false; t.premultiplyAlpha = false; t.minFilter = t.magFilter = t === z ? THREE.NearestFilter : THREE.LinearFilter; }
    if (L[e].mip) { c.generateMipmaps = true; c.minFilter = THREE.LinearMipmapLinearFilter; c.anisotropy = 4; }
    pics[n] = { c, z, e, ...L[e] };
  }));
  function mesh(name, { pivot = [0, 0, 0], swing = null, order = null, near = 1, clip = null } = {}) {
    const p = pics[name], g = new THREE.BufferGeometry();
    if (!p) { const none = new THREE.Group(); none.position.set(...pivot); return none; }
    const E = eyes[p.e], S = E.span, cs = Math.cos(E.pitch), sn = Math.sin(E.pitch), pos = [], uv = [];
    for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const x = (S[0] + (S[1] - S[0]) * p.box[i]) * p.d, u = (S[2] + (S[3] - S[2]) * p.box[2 + j]) * p.d;
      pos.push(E.at[0] + x - pivot[0], E.at[1] - sn * p.d + cs * u - pivot[1], E.at[2] - cs * p.d - sn * u - pivot[2]); uv.push(i, j);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const mat = new THREE.ShaderMaterial({
      alphaToCoverage: true, fog: false,   // soft edges by coverage, not blending: parts cut into one another in any order without a rim
      toneMapped: false, side: THREE.DoubleSide,
      uniforms: { uClip: { value: clip == null ? 1e6 : clip }, uNear: { value: near }, uC: { value: p.c }, uZ: { value: p.z }, uD: { value: p.d }, uTime: layerTime, uSwing: { value: new THREE.Vector4(...(swing || [0, 0, 1, 0])) }, uW: { value: (S[1] - S[0]) * (p.box[1] - p.box[0]) * p.d } },
      vertexShader: 'varying vec2 vUv; varying vec3 vW; varying float vY; varying vec2 vPz; void main(){ vUv = uv; vY = position.y; vPz = vec2(projectionMatrix[2][2], projectionMatrix[3][2]); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform sampler2D uC, uZ; uniform float uD, uTime, uW, uNear, uClip; uniform vec4 uSwing; varying vec2 vUv; varying vec3 vW; varying float vY; varying vec2 vPz;
        void main(){
          if (vY > uClip) discard;   // only up to a height over its pivot (a rocket frosted as far as it is fuelled)
          vec2 q = vUv;
          if (uSwing.w > 0.0) { // hung on a line: x from -uSwing.z to uSwing.z, uSwing.x high at its ends, sagging uSwing.y
            float t = vW.x / uSwing.z, drop = max(0.0, uSwing.x - uSwing.y * (1.0 - t * t) - vW.y);
            q.x += (sin(uTime * 1.5 + vW.x * 1.3) + 0.5 * sin(uTime * 2.7 + vW.x * 2.9)) * uSwing.w * drop / uW;
          }
          vec4 c = texture2D(uC, q); if (c.a < 0.12) discard;
          vec3 e = texture2D(uZ, q).rgb * 255.0; float z = exp2((e.r * 256.0 + e.g) / 65535.0 * 15.0) * 0.5, kind = floor(e.b + 0.5);
          vec3 col = pow(c.rgb, vec3(2.2));
          if (kind == 4.0) col *= 0.25 + 0.75 * smoothstep(-0.2, 0.5, sin(uTime * 2.4 + floor(vW.x * 0.4) * 1.9));
          else if (kind == 6.0) col *= 0.85 + 0.12 * sin(uTime * 9.0 + floor(vW.x) * 2.3) + 0.08 * sin(uTime * 23.0 + floor(vW.x));
          float along = dot(vW - cameraPosition, -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2])) * z / uD * uNear;   // uNear under 1 lets a part that sits in another's face win over it
          gl_FragDepth = clamp((-vPz.x + vPz.y / max(along, 0.05)) * 0.5 + 0.5, 0.0, 0.99999);
          gl_FragColor = vec4(col, c.a);
          #include <encodings_fragment>
        }`,
    });
    const m = new THREE.Mesh(g, mat); m.position.set(...pivot); m.frustumCulled = false; m.renderOrder = order != null ? order : -10 - Math.min(9, Math.log2(p.d));   // far ones first
    return m;
  }
  return { meta, mesh, has: n => !!pics[n] };
}
