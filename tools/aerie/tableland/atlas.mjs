// node tools/aerie/tableland/atlas.mjs : photographs the three pines from three heights into one sheet, assets/aerie/tex/far.webp,
// so the far pines are a card each and still look like the near ones. Needs playwright and python3 with Pillow.
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { execFileSync } from 'child_process';
import { REPO } from '../../review/page.mjs'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await b.newPage(); pg.on('pageerror', e => console.log(e.message)); pg.on('console', m => m.type() === 'error' && console.log(m.text()));
await pg.route('**/*', r => { const f = path.join(REPO, new URL(r.request().url()).pathname); if (f.endsWith('/x.html')) return r.fulfill({ body: '<body></body>', contentType: 'text/html' }); try { r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith('.js') ? 'text/javascript' : 'image/webp' }); } catch { r.fulfill({ status: 404, body: '' }); } });
await pg.goto('http://k.local/x.html'); await pg.addScriptTag({ url: '/vendor/three-r147/three.min.js' }).catch(() => pg.addScriptTag({ url: '/vendor/three-r147/build/three.min.js' }));
const url = await pg.evaluate(async () => {
  const { pineGeo } = await import('/src/course/aerie-plants.js'), Q = 256, R = new THREE.WebGLRenderer({ alpha: true, preserveDrawingBuffer: true, antialias: false }); R.setSize(3 * Q, 3 * Q); R.setClearColor(0, 0); R.autoClear = false; R.outputEncoding = THREE.LinearEncoding;
  const leaf = await new Promise((ok, no) => new THREE.TextureLoader().load('/assets/aerie/tex/pine.webp', ok, undefined, no));
  const mat = new THREE.ShaderMaterial({ side: 2, uniforms: { t: { value: leaf } }, vertexShader: 'attribute float sh;varying float s;varying vec2 u;void main(){s=sh;u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D t;varying float s;varying vec2 u;void main(){vec4 c=texture2D(t,u);if(c.a<.42)discard;gl_FragColor=vec4(pow(pow(c.rgb,vec3(2.2))*s,vec3(1./2.2)),1.);}' }), wood = new THREE.MeshBasicMaterial({ color: 0x5b4030 });
  for (let c = 0; c < 3; c++) for (let e = 0; e < 3; e++) { const S = new THREE.Scene(), h = .62, y = .53, el = [.12, .5, 1.05][e], cam = new THREE.OrthographicCamera(-h, h, h, -h, .1, 20), g = new THREE.Group(), p = pineGeo(c); g.add(new THREE.Mesh(p.leaf, mat), new THREE.Mesh(p.trunk, wood)); g.scale.set(1.1, 1, 1.1); g.position.x = -.08; g.rotation.y = [0, .5, -.5][c]; S.add(g); cam.position.set(0, y + Math.sin(el) * 8, Math.cos(el) * 8); cam.lookAt(0, y, 0); R.setViewport(c * Q, (2 - e) * Q, Q, Q); R.setScissor(c * Q, (2 - e) * Q, Q, Q); R.setScissorTest(true); R.clear(); R.render(S, cam); }
  return R.domElement.toDataURL('image/png');
});
await b.close(); const tmp = '/tmp/aerie-far.png'; fs.writeFileSync(tmp, Buffer.from(url.split(',')[1], 'base64'));
execFileSync('python3', ['-c', `import cv2,numpy as np
from PIL import Image
a=np.array(Image.open('${tmp}').convert('RGBA'));m=(a[...,3:]>8).astype(np.float32);c=a[...,:3].astype(np.float32)*m;f=c.copy();w=m.copy()
for s in(1.5,4,12,30):
    b=cv2.GaussianBlur(c,(0,0),s);g=cv2.GaussianBlur(m,(0,0),s)[...,None];k=(w<.5)&(g>.01);f=np.where(k,b/np.maximum(g,1e-3),f);w=np.where(k,1,w)
o=np.dstack([np.clip(f,0,255),a[...,3]]).astype(np.uint8);Image.fromarray(o).save('${REPO}/assets/aerie/tex/far.webp',quality=86,method=5,exact=True)`]); console.log('far.webp', fs.statSync(`${REPO}/assets/aerie/tex/far.webp`).size);
