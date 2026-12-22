// node tools/lostvalley/atlas.mjs : photographs the crowns (4), the monkey-puzzle and the tree fern from three heights into one sheet, assets/valley/tex/far.webp,
// so the thousands of far trees are a card each and still look like the near ones. Needs playwright and python3 with Pillow.
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { execFileSync } from 'child_process';
import { REPO } from '../review/page.mjs'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await b.newPage(); pg.on('pageerror', e => console.log(e.message)); pg.on('console', m => m.type() === 'error' && console.log(m.text()));
await pg.route('**/*', r => { const f = path.join(REPO, new URL(r.request().url()).pathname); if (f.endsWith('/x.html')) return r.fulfill({ body: '<body></body>', contentType: 'text/html' }); try { r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith('.js') ? 'text/javascript' : 'image/webp' }); } catch { r.fulfill({ status: 404, body: '' }); } });
await pg.goto('http://k.local/x.html'); await pg.addScriptTag({ url: '/vendor/three-r147/three.min.js' }).catch(() => pg.addScriptTag({ url: '/vendor/three-r147/build/three.min.js' }));
const url = await pg.evaluate(async () => {
  const { crownGeo } = await import('/src/course/karst-plants.js'), { puzzleGeo, fernGeo } = await import('/src/course/valley-plants.js'), Q = 256, R = new THREE.WebGLRenderer({ alpha: true, preserveDrawingBuffer: true, antialias: false }); R.setSize(6 * Q, 3 * Q); R.setClearColor(0, 0); R.autoClear = false; R.outputEncoding = THREE.LinearEncoding;
  const T = n => new Promise((ok, no) => new THREE.TextureLoader().load(`/assets/valley/tex/${n}.webp`, ok, undefined, no)), [leaf, frond] = await Promise.all([T('leaf'), T('frond')]);
  const mat = (map, k) => new THREE.ShaderMaterial({ side: 2, uniforms: { t: { value: map }, k: { value: k } }, vertexShader: 'attribute float sh;varying float s;varying vec2 u;void main(){s=sh;u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D t;uniform vec3 k;varying float s;varying vec2 u;void main(){vec4 c=texture2D(t,u);if(c.a<.42)discard;gl_FragColor=vec4(pow(pow(c.rgb,vec3(2.2))*k*s,vec3(1./2.2)),1.);}' });
  const wood = new THREE.MeshBasicMaterial({ color: 0x3f3228 });
  const flat = new THREE.ShaderMaterial({ side: 2, vertexShader: 'attribute float sh;varying float s;void main(){s=sh;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float s;void main(){gl_FragColor=vec4(pow(vec3(.044,.084,.019)*s*1.25,vec3(1./2.2)),1.);}' }), PZ = puzzleGeo(), FE = fernGeo();
  for (let c = 0; c < 6; c++) for (let e = 0; e < 3; e++) { const S = new THREE.Scene(), h = c < 4 ? 1.42 : c === 4 ? .56 : .80, y = c < 4 ? .58 : c === 4 ? .5 : .60, el = [.12, .5, 1.05][e], cam = new THREE.OrthographicCamera(-h, h, h, -h, .1, 20), g = new THREE.Group(); if (c < 4) g.add(new THREE.Mesh(crownGeo(110, .34, c + 1), mat(leaf, new THREE.Vector3(1, 1, 1)))); else if (c === 4) g.add(new THREE.Mesh(PZ.fronds, flat), new THREE.Mesh(PZ.trunk, wood)); else g.add(new THREE.Mesh(FE.fronds, mat(frond, new THREE.Vector3(.16, .25, .06))), new THREE.Mesh(FE.trunk, wood));
    g.rotation.y = c * 1.3; S.add(g); cam.position.set(0, y + Math.sin(el) * 8, Math.cos(el) * 8); cam.lookAt(0, y, 0); R.setViewport(c * Q, (2 - e) * Q, Q, Q); R.setScissor(c * Q, (2 - e) * Q, Q, Q); R.setScissorTest(true); R.clear(); R.render(S, cam); }
  return R.domElement.toDataURL('image/png');
});
await b.close(); const tmp = '/tmp/valley-far.png'; fs.writeFileSync(tmp, Buffer.from(url.split(',')[1], 'base64'));
execFileSync('python3', ['-c', `import cv2,numpy as np
from PIL import Image
a=np.array(Image.open('${tmp}').convert('RGBA'));m=(a[...,3:]>8).astype(np.float32);c=a[...,:3].astype(np.float32)*m;f=c.copy();w=m.copy()
for s in(1.5,4,12,30):
    b=cv2.GaussianBlur(c,(0,0),s);g=cv2.GaussianBlur(m,(0,0),s)[...,None];k=(w<.5)&(g>.01);f=np.where(k,b/np.maximum(g,1e-3),f);w=np.where(k,1,w)
o=np.dstack([np.clip(f,0,255),a[...,3]]).astype(np.uint8);Image.fromarray(o).save('${REPO}/assets/valley/tex/far.webp',quality=86,method=5,exact=True)`]); console.log('far.webp', fs.statSync(`${REPO}/assets/valley/tex/far.webp`).size);
