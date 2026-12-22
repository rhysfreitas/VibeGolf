// node clouds.mjs : the sea of cloud under the whole course, drawn once from above into assets/aerie/tex/cloud.webp (its
// colour, sun and the land's shade included) and cloudh.webp (its height), so the game reads two pictures instead of
// working out heaps on heaps of cloud at every pixel. Needs data/cshade.png (bake.py 0 writes it) and playwright.
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { execFileSync } from 'child_process';
import { REPO } from '../../review/page.mjs'; const { chromium } = createRequire(import.meta.url)('playwright'), HERE = new URL('./', import.meta.url).pathname;
const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await b.newPage(); pg.setDefaultTimeout(600000); pg.on('pageerror', e => console.log(e.message)); pg.on('console', m => m.type() === 'error' && console.log(m.text().slice(0, 900)));
await pg.route('**/*', r => { const p = new URL(r.request().url()).pathname, f = p.startsWith('/data/') ? HERE + p : path.join(REPO, p); if (f.endsWith('/x.html')) return r.fulfill({ body: '<body></body>', contentType: 'text/html' }); try { r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith('.js') ? 'text/javascript' : 'image/png' }); } catch { r.fulfill({ status: 404, body: '' }); } });
await pg.goto('http://k.local/x.html'); for (const u of ['/vendor/three-r147/three.min.js', '/vendor/three-r147/build/three.min.js']) await pg.addScriptTag({ url: u }).catch(() => 0);
const urls = await pg.evaluate(async () => {
  const n = 256, d = new Uint8Array(n * n * 4); let s = 77; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 255; } const nT = new THREE.DataTexture(d, n, n); nT.wrapS = nT.wrapT = THREE.RepeatWrapping; nT.magFilter = nT.minFilter = THREE.LinearFilter; nT.needsUpdate = true;
  const cs = await new Promise((ok, no) => new THREE.TextureLoader().load('/data/cshade.png', t => { t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; ok(t); }, undefined, no));
  const CLD = `uniform sampler2D uN;
float puf(vec2 p){vec2 i=floor(p),f=p-i;float m=0.;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 o=vec2(float(a),float(b));vec4 r=texture2D(uN,(i+o+.5)/256.);vec2 e=o+r.rg*.8+.1-f;float s=.62+.5*r.b;m=max(m,sqrt(max(0.,s*s-dot(e,e)))-.25);}return m;}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2D(uN,(i+f+.5)/256.).r;}
float cl(vec2 p){float b=vn(p/520.)*.6+vn(p/210.+9.)*.4;p+=90.*(vec2(vn(p/170.+2.),vn(p/170.+44.))-.5);float a=puf(p/230.)*62.*(.35+1.1*b);p+=26.*(vec2(vn(p/60.),vn(p/60.+31.))-.5)+9.*(vec2(vn(p/19.+5.),vn(p/19.+3.))-.5);a+=puf(p/98.+a*.004+3.)*27.*(.4+b);a+=puf(p/41.+7.+a*.01)*13.*(.5+b);a+=puf(p/19.+a*.02)*6.;return a+34.*(b-.5);}
float cd(vec2 p){return puf(p/17.+3.)*4.2+puf(p/7.3)*1.7;}`;
  const R = new THREE.WebGLRenderer({ preserveDrawingBuffer: true, antialias: false }), out = [], S = new THREE.Scene(), C = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2); C.position.z = 1;
  const draw = (sz, body) => { R.setSize(sz, sz, false); const m = new THREE.ShaderMaterial({ uniforms: { uN: { value: nT }, cs: { value: cs } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: CLD + 'varying vec2 u;uniform sampler2D cs;const vec3 sun=vec3(.4998,.6158,.6098);void main(){vec2 p=vec2(-640.+u.x*2800.,-2160.+u.y*2800.);' + body + '}' }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); m.toneMapped = false; S.clear(); S.add(q); R.render(S, C); return R.domElement.toDataURL('image/png'); };
  out.push(draw(2048, `float e=2.2;
 #define HH(q) (cl(q)+cd(q))
 float h0=HH(p),hx=HH(p+vec2(e,0.)),hz=HH(p+vec2(0.,e));vec3 N=normalize(vec3(h0-hx,e*1.15,h0-hz));float l=dot(N,sun),s=clamp(l*.62+.42,0.,1.),cr=smoothstep(-6.,52.,h0);float gk=smoothstep(0.,38.,HH(p+sun.xz*26.)-h0);s*=1.-.42*gk;
 vec2 q=vec2(p.x+610.,-p.y+530.)/2800.;float sd=(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)?texture2D(cs,q).r:0.;
 vec3 c=mix(vec3(.50,.605,.775),vec3(1.,.965,.905),clamp(s*(.55+.5*cr)*(1.-.55*sd)+.06,0.,1.));c+=vec3(.05,.045,.04)*pow(clamp(l,0.,1.),4.);gl_FragColor=vec4(c,1.);`));
  out.push(draw(512, 'gl_FragColor=vec4(vec3((cl(p)+30.)/180.),1.);')); return out;
});
await b.close(); urls.forEach((u, i) => fs.writeFileSync(`${HERE}data/cl${i}.png`, Buffer.from(u.split(',')[1], 'base64')));
execFileSync('python3', ['-c', `import cv2
from PIL import Image
Image.open('${HERE}data/cl0.png').convert('RGB').save('${REPO}/assets/aerie/tex/cloud.webp',quality=82,method=6)
h=cv2.GaussianBlur(cv2.imread('${HERE}data/cl1.png'),(0,0),1.3);Image.fromarray(h).convert('RGB').save('${REPO}/assets/aerie/tex/cloudh.webp',quality=88,method=6)`]); console.log(fs.statSync(REPO + '/assets/aerie/tex/cloud.webp').size, fs.statSync(REPO + '/assets/aerie/tex/cloudh.webp').size);
