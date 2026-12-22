// The Fallen King's world: one valley, one enormous fallen tree, drawn once in its own axes (x east, y up from the lake,
// z south) and turned (a quarter turn at a time) into each hole's frame. The heights, shade, plants and wood are baked by
// tools/eldergrove/king/bake.py -> assets/king/, from the same functions the ball's ground comes from, on the same 2 m
// points, so the ball sits on what you see. Everything here thins out with distance from the hole's own line of play.
// The look is docs/ART-PASS.md "The look standard": scanned bark, rock and ground (Poly Haven, CC0), a soft hazy morning.
// Uses the global THREE.
const AT = new URL('../../assets/king/', import.meta.url).href;
const raw = hex => new THREE.Color().setHex(hex, THREE.LinearSRGBColorSpace);   // colours as the look was tuned: not converted
export const SUN = { az: 120.3, el: 36.6 };
export const BOX = 250;                                      // the sun's shadow box, half its width
const HAZE = [.663, .749, .788];                             // the mist, a morning's
let R0 = null, FR = null, current = 0; const SH = { at: null };
const G = { time: { value: 0 }, rot: { value: new THREE.Matrix3() }, base: { value: 0 }, sun: { value: new THREE.Vector3(.69, .6, .4) }, hz: { value: new THREE.Color().setRGB(...HAZE) }, glow: { value: new THREE.Color(.95, .86, .68) }, mist: { value: 1 }, lit: { value: 1 }, sky: { value: new THREE.Color(1, 1, 1) } };

/* ---------- files ---------- */
async function inflate(buf) {
  if (typeof DecompressionStream === 'function') return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const { gunzipSync } = await import('../../vendor/fflate/gunzip.js'); return gunzipSync(new Uint8Array(buf)).buffer;   // iPhones before iOS 16.4
}
async function bin(name) {
  const r = await fetch(AT + name); if (!r.ok) throw new Error(`${name}: ${r.status}`);
  const b = await inflate(await r.arrayBuffer()), n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
  return { head, get: (A, o, k) => new A(b, 4 + n + o, k) };
}
const tex = (f, srgb, rep = true) => new Promise((ok, no) => new THREE.TextureLoader().load(AT + f, t => { if (srgb) t.encoding = THREE.sRGBEncoding; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; ok(t); }, undefined, no));
let SHARED = null;
export function preload() {
  return SHARED ||= (async () => {
    const names = [['bark', 'bark_d', 1], ['barkn', 'bark_n'], ['bk2', 'bark2_d', 1], ['rock', 'rock_d', 1], ['rockn', 'rock_n'], ['grav', 'grav_d', 1], ['sand', 'sand_d', 1], ['moss', 'moss_d', 1], ['duff', 'duff_d', 1], ['turf', 'turf_d'], ['crown', 'crown', 1, false], ['sap', 'sap', 1, false], ['fern', 'fern', 1, false], ['tuft', 'tuft', 1, false], ['sky', 'sky', 1, false]];
    const [land, plants, boul, mask, ...tx] = await Promise.all([bin('land.bin'), bin('plants.bin'), fetch(AT + 'boulders.json').then(r => r.json()), tex('mask.webp', 0, false), ...names.map(([, f, s, r]) => tex(`tex/${f}.webp`, s, r !== false))]);
    mask.flipY = false; mask.generateMipmaps = false; mask.minFilter = THREE.LinearFilter; mask.anisotropy = 1; mask.needsUpdate = true;
    const T = { mask }; names.forEach(([k], i) => { T[k] = tx[i]; });
    const L = land.head, n = L.nx * L.ny, d = land.get(Int16Array, L.h, n), H = new Float32Array(n);
    for (let j = 0, p = 0; j < L.ny; j++) { let v = 0; for (let i = 0; i < L.nx; i++, p++) { v = (v + d[p]) & 0xffff; H[p] = v / 50 - 40; } }
    const kt = L.kt, kq = land.get(Int16Array, kt.o, kt.nx * kt.ny), P = {};
    for (const [k, a] of Object.entries(plants.head)) { const q = plants.get(Int16Array, a.o, a.n * a.c); P[k] = Array.from({ length: a.n }, (_, i) => a.k.map((s, c) => q[c * a.n + i] * s)); }
    const Z = (x, y) => { const i = Math.min(L.nx - 1.001, Math.max(0, (x - L.x0) / 2)), j = Math.min(L.ny - 1.001, Math.max(0, (y - L.y0) / 2)), a = Math.floor(i), b = Math.floor(j), u = i - a, v = j - b, k = b * L.nx + a; return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + L.nx] * (1 - u) + H[k + L.nx + 1] * u) * v; };
    const kTop = (s, o) => { const i = Math.min(kt.nx - 1.001, Math.max(0, s - kt.s0)), j = Math.min(kt.ny - 1.001, Math.max(0, o - kt.o0)), a = Math.floor(i), b = Math.floor(j), k = b * kt.nx + a, u = i - a, v = j - b; return ((kq[k] * (1 - u) + kq[k + 1] * u) * (1 - v) + (kq[k + kt.nx] * (1 - u) + kq[k + kt.nx + 1] * u) * v) / 100; };
    const S = { L, H, Z, kTop, P, T, boul, ao: land.get(Uint8Array, L.ao, n), far: { n: L.far.n, z: land.get(Int16Array, L.far.o, L.far.n ** 2) } };
    materials(S); return S;
  })().catch(e => { SHARED = null; throw e; });
}

/* ---------- small maths ---------- */
const hsh = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); }, mix = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const TB = Array.from({ length: 65536 }, (_, i) => hsh(i + 1)), vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => TB[((b & 255) << 8) | (a & 255)]; return mix(mix(q(i, j), q(i + 1, j), u), mix(q(i, j + 1), q(i + 1, j + 1), u), v); }, fb = (x, y) => vn(x, y) * .55 + vn(x * 2.1 + 7, y * 2.1 + 3) * .29 + vn(x * 4.3 + 3, y * 4.3) * .16;
const lin = (x, X, Y) => { if (x <= X[0]) return Y[0]; for (let i = 1; i < X.length; i++) if (x <= X[i]) return mix(Y[i - 1], Y[i], (x - X[i - 1]) / (X[i] - X[i - 1])); return Y[Y.length - 1]; };

/* ---------- materials ---------- */
let M = null, dome = null;
const NOISE = `uniform sampler2D uN;float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2D(uN,(i+f+.5)/256.).r;}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.29+vn(p*4.3+3.)*.16;}`;
// mist: thin everywhere, thicker low in the valley, gold toward the sun
const FOGV = ['#include <fog_pars_vertex>', 'varying vec3 vFw;', '#include <fog_vertex>', `{vec4 fw=vec4(transformed,1.);
#ifdef USE_INSTANCING
 fw=instanceMatrix*fw;
#endif
 vFw=(modelMatrix*fw).xyz;}`];
const FOGF = `{vec3 dv=vFw-cameraPosition;float D=length(dv),a=cameraPosition.y+uBase,b=vFw.y+uBase,H=17.;float i0=abs(b-a)<.5?exp(-(a+16.)/H):H*(exp(-(a+16.)/H)-exp(-(b+16.)/H))/(b-a);float od=D*(.00105+.0019*clamp(i0,0.,1.6))*smoothstep(0.,130.,D)*uMist;
 float gl=pow(max(dot(normalize(dv),uSunD),0.),5.);gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(uHz,uGlow,gl*.65),(1.-exp(-od))*.94);}`;
const fogU = sh => { Object.assign(sh.uniforms, { uBase: G.base, uSunD: G.sun, uHz: G.hz, uGlow: G.glow, uMist: G.mist });
  sh.vertexShader = sh.vertexShader.replace(FOGV[0], FOGV[1]).replace(FOGV[2], FOGV[3]);
  sh.fragmentShader = sh.fragmentShader.replace('#include <fog_pars_fragment>', 'uniform float uBase,uMist;uniform vec3 uSunD,uHz,uGlow;varying vec3 vFw;').replace('#include <fog_fragment>', FOGF); };
// what the greenkeeper painted: distances to fairway, green and sand in metres
const TURF = `vec3 mown(vec3 c,vec2 p,float fF,float fG,float fB,float dist,out float gr){float aa=max(fwidth(p.x)+fwidth(p.y),.05)*.6,near1=smoothstep(60.,8.,dist),n1=fb(p*.16),n2=fb(p*1.3);
 float tA=texture2D(uT,p/1.7).g,tB=texture2D(uT,p/.43+.3).g,tC=texture2D(uT,p/9.1).g,tD=texture2D(uT,p/.21+.6).g,v1=smoothstep(14.,2.,dist);float blade=mix(1.,.30+tB*1.4,near1)*mix(1.,.40+tD*1.2,v1)*mix(1.,.62+tA*.76,smoothstep(160.,20.,dist))*(.86+.28*tC);
 vec3 rough=vec3(.040,.078,.014)*(.45+1.1*tA)*(.8+.45*n1)*mix(1.,.55+tB*.9,near1);
 float mow=smoothstep(-.12,.12,sin((p.x*.86+p.y*.5)*3.14159/6.2)),mow2=smoothstep(-.1,.1,sin((p.x*-.7+p.y*.72)*3.14159/6.2));
 vec3 fair=mix(vec3(.028,.076,.011),vec3(.043,.104,.015),mow)*mix(.96,1.04,mow2)*blade*(.90+.2*n1),grn=mix(vec3(.058,.140,.026),vec3(.067,.156,.030),smoothstep(-.1,.1,sin(p.x*3.14159/1.5)))*(.93+.14*tA)*mix(1.,.62+tB*.76,near1),coll=vec3(.045,.104,.016)*blade;
 float tE=min(fF-5.,fG-6.)+3.2*(fb(p*.42)-.5)*2.+.8*(n2-.5),W=smoothstep(.9,-.9,tE);c=mix(c,rough,W);float cut=smoothstep(aa,-aa,fF);c=mix(c,fair,cut);c*=1.-.30*smoothstep(.55,0.,abs(fF-.28))*(1.-cut)*W;
 float ap=smoothstep(aa,-aa,fG-2.6);c=mix(c,coll,ap);gr=smoothstep(aa,-aa,fG);c=mix(c,grn,gr);c*=1.-.18*smoothstep(.3,0.,abs(fG-.12));
 float bk=smoothstep(aa,-aa,fB);vec3 sand=vec3(.52,.44,.31)*(.86+.28*fb(p*2.2));c=mix(c,vec3(.022,.045,.008),smoothstep(.62,.12,fB)*(1.-bk)*.85);c=mix(c,sand,bk);gA*=mix(1.,.5,smoothstep(-.9,.05,fB)*bk);return c;}`;
const BARK = `vec2 q=vUv;float dist=length(vViewPosition);vec3 a=texture2D(uB,q/vec2(9.,13.)).rgb,b=texture2D(uB2,q/vec2(3.1,5.3)+.3).rgb;float fur=fb(vec2(q.x*.75+1.3*fb(q*.07),q.y*.045));
 vec3 c=mix(a,a*b*3.2,.55)*vec3(1.10,.86,.70)*(.35+1.05*smoothstep(.25,.72,fur));c=mix(c,vec3(dot(c,vec3(.4,.4,.2))),.12);
 vec3 hw=vec3(.42,.21,.085)*(.45+.9*fb(vec2(q.x*1.4,q.y*.12)));c=mix(c,hw,vC.z);
 float up=normalize(vWN).y,mt=texture2D(uMo,vW.xz/5.+vW.y*.13).g*.6+texture2D(uT,q/1.9).g*.5;vec3 moss=mix(vec3(.050,.085,.014),vec3(.14,.19,.032),fb(q*.35))*(.35+1.25*mt);
 float mm=smoothstep(.38,.66,fb(q*.12+3.)*.55+vC.y*.62+up*.42-.08);c=mix(c,moss,mm*(1.-vC.z*.7));`;
function materials(S) {
  const { T } = S;
  const nT = (() => { const n = 256, d = new Uint8Array(n * n * 4); let s = 77; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 2147483647 * 255; } const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
  const U = { uN: { value: nT }, uT: { value: T.turf }, uM: { value: T.mask }, uK: { value: T.rock }, uKn: { value: T.rockn }, uG: { value: T.grav }, uS: { value: T.sand }, uMo: { value: T.moss }, uD: { value: T.duff }, uB: { value: T.bark }, uBn: { value: T.barkn }, uB2: { value: T.bk2 }, uRot: G.rot, uTime: G.time };
  // vW: the valley's own axes, whatever hole we are on; aC: open sky, moss, heartwood
  const patch = (m, frag, norm = '') => { m.envMapIntensity = 0; m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aC;varying vec4 vC;varying vec3 vW;varying vec3 vWN;').replace('#include <begin_vertex>', `#include <begin_vertex>
 vC=aC;{vec4 q=vec4(position,1.);vec3 nn=normal;
 #ifdef USE_INSTANCING
  q=instanceMatrix*q;mat3 im=mat3(instanceMatrix);nn=im*(nn/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])));
 #endif
 vW=q.xyz;vWN=normalize(nn);}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uT,uM,uK,uKn,uG,uS,uMo,uD,uB,uBn,uB2;uniform mat3 uRot;varying vec4 vC;varying vec3 vW;varying vec3 vWN;float gA=1.;\n' + NOISE + TURF).replace('#include <map_fragment>', frag).replace('#include <normal_fragment_maps>', norm)
      .replace('#include <aomap_fragment>', 'float ao=vC.x*gA;reflectedLight.directDiffuse*=mix(.55,1.,gA);reflectedLight.indirectDiffuse*=ao;reflectedLight.directSpecular*=.85;'); fogU(sh); }; return m; };
  const std = o => new THREE.MeshStandardMaterial(o), uvd = m => { m.defines = { ...m.defines, USE_UV: '' }; return m; };
  const ground = patch(std({ roughness: .97 }), `
 vec2 p=vec2(vW.x,-vW.z);vec3 m=texture2D(uM,vec2((p.x+780.)/1600.,(p.y+820.)/1600.)).rgb;m=(.5-m)*16.;bool inM=abs(p.x-20.)<795.&&abs(p.y+20.)<795.;float fF=inM?m.r:8.,fG=inM?m.g:8.,fB=inM?m.b:8.;
 float dist=length(vViewPosition),sl=1.-normalize(vWN).y,n0=fb(p*.05+3.),n1=fb(p*.21),n2=fb(p*.9+4.);vec3 wn=normalize(vWN);
 float own=min(fF-5.,fG-6.);vec3 c=vec3(.04,.07,.014);vec2 ua=abs(wn.x)>abs(wn.z)?vec2(vW.z,vW.y):vec2(vW.x,vW.y);if(own>-4.6){
 vec3 duff=mix(texture2D(uD,p/3.7).rgb,texture2D(uG,p/8.1+.3).rgb,.55)*vec3(.62,.46,.33)*(.55+.7*n0);
 float mt=texture2D(uMo,p/6.1).g*.6+texture2D(uT,p/1.9).g*.5;vec3 moss=mix(vec3(.050,.082,.014),vec3(.135,.180,.030),smoothstep(.2,.9,n1*.7+mt*.5))*(.35+1.25*mt);
 float mk=smoothstep(.36,.60,n0*.55+n1*.45+.10*(mt-.5));c=mix(duff,moss,mk*.92);
 if(sl>.12){vec3 rk=mix(texture2D(uK,ua/13.).rgb,texture2D(uK,ua/37.+.4).rgb,.45);float g=dot(rk,vec3(.33));rk=mix(vec3(g),rk,.55)*vec3(.62,.60,.54)*(.45+.9*fb(vec2(ua.x*.05,vW.y*.35)));rk*=.62+.6*smoothstep(.3,.7,fb(vec2(ua.x*.6,vW.y*.09)));
 rk=mix(rk,moss*1.05,smoothstep(.46,.66,fb(vec2(ua.x*.07,vW.y*.13)+9.)+.24*(wn.y-.45)));
 c=mix(c,rk,smoothstep(.20,.36,sl+.10*(n1-.5)));}
 float north=smoothstep(-45.,-20.,p.y),lo=smoothstep(9.,2.,vW.y+3.*(n1-.5))*north;if(lo>.01){vec3 silt=mix(texture2D(uS,p/6.).rgb,texture2D(uG,p/5.).rgb,.35+.4*n1)*vec3(.60,.53,.41)*(.55+.6*n0);silt=mix(silt,vec3(.085,.115,.035)*(.6+.8*n2),smoothstep(.40,.62,fb(p*.035+6.)+.08)*.85);c=mix(c,silt,lo*(1.-smoothstep(.3,.45,sl)));}
 float gf=(1.-north)*smoothstep(-9.,-12.5,vW.y);if(gf>.01){vec3 grv=texture2D(uG,p/5.).rgb*vec3(.50,.47,.41)*(.55+.6*n0);grv=mix(grv,moss,smoothstep(.38,.56,n0*.5+n1*.5));c=mix(c,grv,gf*(1.-smoothstep(.2,.4,sl)));}
 float wl=north>.5?vW.y:9.;c*=mix(1.,.45,smoothstep(1.0,.1,wl)*north);}
 float gr=0.;if(own<4.8)c=mown(c,p,fF,fG,fB,dist,gr);diffuseColor.rgb*=c;`, '{float tw=smoothstep(60.,6.,length(vViewPosition));vec3 k=vec3(texture2D(uT,p/.8).g-.5,0.,texture2D(uT,p/.8+.37).g-.5)*.55*tw*(1.-gr*.8);if(sl>.2){vec3 q=texture2D(uKn,ua/13.).xyz*2.-1.;k+=(abs(wn.x)>abs(wn.z)?vec3(0.,q.y,q.x):vec3(q.x,q.y,0.))*1.1*smoothstep(.2,.4,sl);}normal=normalize(normal+(viewMatrix*vec4(uRot*k,0.)).xyz);}');
  const barkN = '{vec3 n=texture2D(uBn,q/vec2(9.,13.)).xyz*2.-1.;float e=.12;float f1=fb(vec2((q.x+e)*.75+1.3*fb(q*.07),q.y*.045));vec3 dq=dFdx(vW),dr=dFdy(vW);vec2 du=dFdx(q),dv=dFdy(q);vec3 tg=dq*dv.y-dr*du.y;tg=length(tg)>1e-9?normalize(tg):vec3(0.);normal=normalize(normal+(viewMatrix*vec4(uRot*(tg*(n.x*.9-(f1-fur)*3.2)),0.)).xyz*(1.-mm*.7));}';
  const bark = uvd(patch(std({ roughness: .95, side: THREE.DoubleSide }), BARK + 'diffuseColor.rgb*=c;', barkN));
  // trunks far off in the mist: two pictures instead of nine
  const barkFar = uvd(patch(std({ roughness: .95 }), `vec2 q=vUv;vec3 a=texture2D(uB,q/vec2(9.,13.)).rgb;vec3 c=a*vec3(.62,.49,.40)*(.45+1.*vn(vec2(q.x*.75,q.y*.045)));c=mix(c,vec3(.075,.105,.020),smoothstep(.38,.66,vn(q*.12+3.)*.55+vC.y*.62-.06));diffuseColor.rgb*=c;`));
  const king = uvd(patch(std({ roughness: .95, side: THREE.DoubleSide }), BARK + 'vec2 p=vec2(vW.x,-vW.z);float gr=0.;if(up>.45)c=mown(c,p,vK.x,vK.z,vK.y,dist,gr);diffuseColor.rgb*=c;totalEmissiveRadiance+=c*vec3(.30,.27,.19)*uLit*smoothstep(.15,-.6,up);', '{vec3 n=texture2D(uBn,q/vec2(9.,13.)).xyz*2.-1.;normal=normalize(normal+n*.35*(1.-mm));}'));
  { const old = king.onBeforeCompile; king.onBeforeCompile = sh => { old(sh); sh.uniforms.uLit = G.lit; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aK;varying vec3 vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=aK;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vK;uniform float uLit;'); }; }
  const deck = patch(std({ roughness: .96, side: THREE.DoubleSide }), 'vec2 p=vec2(vW.x,-vW.z);float gr;vec3 c=vec3(.05,.08,.015);if(normalize(vWN).y>.5)c=mown(c,p,-9.,-1.,9.,length(vViewPosition),gr);else{c=vec3(.16,.10,.055)*(.4+1.*fb(vec2(p.x*2.+p.y*2.,vW.y*.6)));}diffuseColor.rgb*=c;');
  const stone = patch(std({ roughness: .95 }), 'vec3 a=abs(normalize(vWN));vec2 ua=a.y>.6?vW.xz:(a.x>a.z?vW.zy:vW.xy);vec3 c=texture2D(uK,ua/3.).rgb*vec3(.55,.54,.49);c=mix(c,vec3(.07,.11,.02)*(.4+1.3*texture2D(uT,ua/1.3).g),smoothstep(.45,.75,normalize(vWN).y*.6+fb(vW.xz*.5)*.6));diffuseColor.rgb*=c;');
  const plain = std({ vertexColors: true, roughness: .9, envMapIntensity: 0 }); plain.onBeforeCompile = fogU;
  const leaf = (map, col, at = .42) => { const m = std({ map, alphaTest: at, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0, color: raw(col) }); m.onBeforeCompile = sh => { sh.uniforms.uLit = G.lit; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLit;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;').replace('#include <map_fragment>', 'vec4 tx=texture2D(map,vUv,-1.2);diffuseColor*=tx;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.36,.40,.20)*uLit;reflectedLight.directSpecular*=.17;'); fogU(sh); }; return m; };
  dome = new THREE.Mesh(new THREE.SphereGeometry(8000, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: { t: { value: T.sky }, hz: G.hz, sd: { value: new THREE.Vector3(.72, .62, .42).normalize() }, tint: G.sky, lit: G.lit }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D t;uniform vec3 hz,sd,tint;uniform float lit;varying vec3 d;void main(){vec3 n=normalize(d);float u=fract(atan(n.x,-n.z)/6.28318+.27),v=acos(clamp(n.y,-1.,1.))/3.14159;vec3 c=textureGrad(t,vec2(u,1.-min(v,.495)),vec2(.0004,0.),vec2(0.,.0009)).rgb;c=c*vec3(.95,1.05,1.08)*1.05*tint;c=mix(c,hz*1.12,smoothstep(.30,-.02,n.y)*.86);c+=vec3(1.,.78,.5)*pow(max(dot(n,normalize(vec3(sd.x,.12,sd.z))),0.),4.)*.22*lit;gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}` }));
  dome.frustumCulled = false; dome.renderOrder = -5; dome.geometry.userData.keep = true;
  let env = null; if (R0) { const e = new THREE.Scene(); e.add(new THREE.Mesh(dome.geometry, dome.material)); const pm = new THREE.PMREMGenerator(R0); env = pm.fromScene(e, 0, 1, 9000).texture; pm.dispose(); }
  const water = (col, flow) => { const m = std({ color: raw(col), roughness: .12, envMap: env, envMapIntensity: flow ? .55 : .22, transparent: true, opacity: .96, side: THREE.DoubleSide }); m.onBeforeCompile = sh => { sh.uniforms.uN = U.uN; sh.uniforms.uRot = G.rot; sh.uniforms.uTime = G.time; sh.uniforms.uLit = G.lit;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying vec3 vWw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vWw=(modelMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vWw;uniform float uTime,uLit;uniform mat3 uRot;\n' + NOISE).replace('#include <normal_fragment_maps>', `{vec2 q=(vW.xz+vec2(0.,${flow ? '-1.6*uTime' : '.12*uTime'}))*${flow ? 'vec2(.9,.55)' : 'vec2(.22,.22)'};float e=.3;float h0=vn(q)+.5*vn(q*2.7),hx=vn(q+vec2(e,0.))+.5*vn((q+vec2(e,0.))*2.7),hz=vn(q+vec2(0.,e))+.5*vn((q+vec2(0.,e))*2.7);normal=normalize(normal+(viewMatrix*vec4(uRot*vec3(h0-hx,0.,h0-hz)*${flow ? '.55' : '.10'},0.)).xyz);}`)
      .replace('#include <output_fragment>', `{float fr=pow(1.-max(normalize(cameraPosition-vWw).y,0.),3.);outgoingLight+=mix(vec3(.014,.034,.030),vec3(.26,.34,.37),fr*${flow ? '.8' : '.25'})*uLit;}outgoingLight+=vec3(.55,.62,.62)*smoothstep(.62,.80,fb((vW.xz+vec2(0.,${flow ? '-1.1*uTime' : '0.'}))*vec2(.7,.5)))*.5*uLit;\n#include <output_fragment>`); fogU(sh); }; return m; };
  const fall = std({ color: raw(0xe6eeee), transparent: true, roughness: .7, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 0 }); fall.onBeforeCompile = sh => { sh.uniforms.uN = U.uN; sh.uniforms.uTime = G.time; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=uv;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;uniform float uTime;\n' + NOISE).replace('#include <map_fragment>', 'float vy=vQ.y+uTime*.55;float k=fb(vec2(vQ.x*16.,vy*2.2));float k2=fb(vec2(vQ.x*42.,vy*5.));diffuseColor.a=smoothstep(.22,.55,k*.7+k2*.4)*smoothstep(0.,.10,vQ.x)*smoothstep(1.,.90,vQ.x)*.95;diffuseColor.rgb*=.75+.4*k2;'); fogU(sh); };
  // sun through the roof: sheets of light that turn about the sun's own line to face you
  const beam = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { sd: G.sun, lit: G.lit }, vertexShader: 'attribute vec2 aB;uniform vec3 sd;varying vec2 u;varying float d;void main(){u=uv;vec3 b=(modelMatrix*vec4(position,1.)).xyz;vec3 s=normalize(cross(sd,cameraPosition-b));vec4 m=viewMatrix*vec4(b+sd*aB.y+s*aB.x,1.);d=-m.z;gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform float lit;varying vec2 u;varying float d;void main(){float a=sin(u.x*3.14159);a*=a*smoothstep(0.,.25,u.y)*smoothstep(1.,.5,u.y)*smoothstep(25.,90.,d)*smoothstep(900.,300.,d);gl_FragColor=vec4(vec3(1.,.84,.58)*a*.085*lit,1.);}' });
  const puffT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  M = { ground, bark, barkFar, king, deck, stone, plain, crown: leaf(T.crown, 0x93ab6c), sap: leaf(T.sap, 0x8ea868), fern: leaf(T.fern, 0x9dbb72, .4), reed: leaf(T.tuft, 0xc8c08a, .35), lake: water(0x0a1a16, false), river: water(0x35645a, true), fall, beam, puff: new THREE.SpriteMaterial({ map: puffT, color: raw(0xdfe9ea), opacity: .22, depthWrite: false, transparent: true, fog: false }) };
}

/* ---------- pieces ---------- */
// geometry gathered into one mesh per part of the valley
function bag() { const B = { P: [], V: [], C: [], N: [], I: [] }; return { B, n: () => B.P.length / 3 }; }
function finish(B, mat, name, world, { cast = true, normals = false, extra } = {}) {
  if (!B.I.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.P, 3)); if (B.V.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(B.V, 2)); if (B.C.length) g.setAttribute('aC', new THREE.Float32BufferAttribute(B.C, 4)); if (extra) for (const k in extra) g.setAttribute(k, new THREE.Float32BufferAttribute(extra[k][0], extra[k][1])); g.setIndex(B.I);
  if (normals) g.setAttribute('normal', new THREE.Float32BufferAttribute(B.N, 3)); else g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; m.name = name; world.add(m); return m;
}
// a limb or root through points [x, y, z, r]; k: how much detail (1 near)
function tube(B, w, k) {
  const Q = w.q, cu = new THREE.CatmullRomCurve3(Q.map(q => new THREE.Vector3(q[0], q[2], -q[1])), false, 'centripetal'), len = cu.getLength(), n = Math.max(5, Math.ceil(len / w.st * k)), seg = Math.max(5, Math.round(w.g * Math.sqrt(k))), b0 = B.P.length / 3, v = new THREE.Vector3(); let N = null;
  for (let i = 0; i <= n; i++) { const t = i / n, c = cu.getPoint(t), tg = cu.getTangent(t); if (!N) { N = new THREE.Vector3(0, 1, 0); if (Math.abs(tg.y) > .9) N.set(1, 0, 0); } N.addScaledVector(tg, -N.dot(tg)).normalize(); const Bn = tg.clone().cross(N), f = t * (Q.length - 1), a0 = Math.min(Q.length - 2, Math.floor(f)), r = mix(Q[a0][3], Q[a0 + 1][3], f - a0);
    for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, kk = (j % seg) * w.g / seg, d = r * (1 + w.ro * 2 * (fb(kk * 1.7 + w.s * 9, i / k * w.st * .12) - .5) + w.rg * Math.pow(Math.abs(Math.sin(a * 3 + w.s)), .6)); v.copy(c).addScaledVector(N, Math.cos(a) * d).addScaledVector(Bn, Math.sin(a) * d); B.P.push(v.x, v.y, v.z); B.V.push(a * r + w.s * 7, t * len + w.s * 13); B.C.push(.62 + .3 * Math.max(0, Math.cos(a)), w.m, 0, 1); if (i < n && j < seg) { const A = b0 + i * (seg + 1) + j; B.I.push(A, A + 1, A + seg + 1, A + 1, A + seg + 2, A + seg + 1); } } }
}
function trunk(B, x, y, z, r, ht, { seed = 1, seg = 40, rows = 60, flare = 1.1, fl = 7, fh = .11, top = .42, jag = 0, moss = .5, lean = 0 } = {}) {
  const b0 = B.P.length / 3; for (let i = 0; i <= rows; i++) { const t = Math.pow(i / rows, 1.7), zz = t * ht; for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2, f = Math.exp(-zz / (ht * fh)), lob = Math.pow(Math.abs(Math.cos(a * fl / 2 + seed + .6 * Math.sin(a * 2 + seed))), 1.6), d = r * (mix(1, top, t) + flare * f * (.35 + .9 * lob)) * (1 + .05 * (vn(k % seg * 1.3 + seed * 5, zz * .05) - .5)); let zt = zz; if (jag) zt = zz + Math.pow(t, 6) * jag * (fb((k % seg) * .9 + seed * 3, 2) - .35) * 2; B.P.push(x + Math.cos(a) * d + lean * zz, z + zt, -(y + Math.sin(a) * d)); B.V.push(a * r, zz); B.C.push(.5 + .5 * sst(0, 14, zz), moss * Math.exp(-zz / 24) + .06, 0, 1); if (i < rows && k < seg) { const A = b0 + i * (seg + 1) + k; B.I.push(A, A + 1, A + seg + 1, A + 1, A + seg + 2, A + seg + 1); } } }
}
function buildGround(S, world, near, T, fr, hole) {   // the whole valley's floor, fine by the play, coarse far off
  const { L, H, ao } = S, B = 20, nb = L.nx / B, parts = new Map(), tee = [...Object.values(hole.tees)].map(p => fr.from(p[0], p[1])), hAt = (i, j) => H[Math.min(L.ny - 1, j) * L.nx + Math.min(L.nx - 1, i)];
  for (let v = 0; v < L.ny / B; v++) for (let u = 0; u < nb; u++) {
    const cx = L.x0 + (u + .5) * 40, cy = L.y0 + (v + .5) * 40, d = Math.max(0, near(cx, cy) - 24), tol = Math.max(.15, (d - 60) * .009); let st = 1;
    if (d > 30) { st = 2; if (d > 90) for (const s of [10, 5, 4]) { let e = 0; for (let j = 0; j < B && e < tol * 1.01; j += 2) for (let i = 0; i < B; i += 2) { const a = Math.floor(i / s) * s, b = Math.floor(j / s) * s, p = (i - a) / s, q = (j - b) / s, z = (hAt(u * B + a, v * B + b) * (1 - p) + hAt(u * B + a + s, v * B + b) * p) * (1 - q) + (hAt(u * B + a, v * B + b + s) * (1 - p) + hAt(u * B + a + s, v * B + b + s) * p) * q; e = Math.max(e, Math.abs(z - hAt(u * B + i, v * B + j))); } if (e < tol) { st = s; break; } } }
    const key = `${u >> 3}:${v >> 3}`; if (!parts.has(key)) parts.set(key, bag().B); const G0 = parts.get(key), n = B / st, b0 = G0.P.length / 3;
    const put = (i, j, dy) => { const a = Math.min(L.nx - 1, i), b = Math.min(L.ny - 1, j), k = b * L.nx + a, x = L.x0 + a * 2, y = L.y0 + b * 2, zx = (H[b * L.nx + Math.min(L.nx - 1, a + 1)] - H[b * L.nx + Math.max(0, a - 1)]) / 4, zy = (H[Math.min(L.ny - 1, b + 1) * L.nx + a] - H[Math.max(0, b - 1) * L.nx + a]) / 4, l = Math.hypot(zx, zy, 1); let z = H[k];
      if (st === 1 && hole.n !== 2 && hole.n !== 8 && tee.some(t => Math.hypot(t[0] - x, -t[1] - y) < 11)) { const q = T.groundAt(...fr.to(x, -y)); if (q !== null && Math.abs(q + fr.base - z) < .5) z = q + fr.base; }   // the tee's own pad
      G0.P.push(x, z - dy, -y); G0.N.push(-zx / l, 1 / l, zy / l); G0.C.push(ao[k] / 255, 1, 0, 1); };
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) put(u * B + i * st, v * B + j * st, 0);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = b0 + j * (n + 1) + i; G0.I.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); }
    const sk = .4 + st * .35, edge = (f, flip) => { let p0 = -1, l0 = -1; for (let t = 0; t <= n; t++) { const [i, j] = f(t), top = b0 + j * (n + 1) + i, lo = G0.P.length / 3; put(u * B + i * st, v * B + j * st, sk); if (t) { if (flip) G0.I.push(p0, lo, top, p0, l0, lo); else G0.I.push(p0, top, lo, p0, lo, l0); } p0 = top; l0 = lo; } };   // a short skirt closes the hairlines between patches
    edge(t => [t, 0], true); edge(t => [t, n], false); edge(t => [0, t], false); edge(t => [n, t], true);
  }
  for (const g of parts.values()) finish(g, M.ground, 'ground', world, { normals: true });
  const F = bag().B, n = S.far.n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { F.P.push(-3000 + i * 50, S.far.z[j * n + i] / 10, 3000 - j * 50); F.C.push(.6, 1, 0, 1); if (i < n - 1 && j < n - 1) { const a = j * n + i, x = -2975 + i * 50, y = -2975 + j * 50; if (x > L.x0 + 60 && x < L.x0 + 1540 && y > L.y0 + 60 && y < L.y0 + 1540) continue; F.I.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); } } finish(F, M.ground, 'far', world, { cast: false });
}
const FWX = [60, 95, 150, 250, 330, 420, 470, 488], FWY = [9, 18, 23, 22, 19, 15, 12, 6], KNOT = [[303, -6, 8, 6], [309, -1, 5, 4.5]];
const kfw = (s, o) => (s < 60 || s > 488 ? 9 : 0) + Math.abs(o) - (s < 60 || s > 488 ? 0 : lin(s, FWX, FWY) + 1.3 * Math.sin(s / 17 + (o > 0 ? 1.3 : -1.3)) + .7 * Math.sin(s / 7.3 + (o > 0 ? 2.1 : -2.1)));   // land.py kfw
function buildKing(S, world, own, T, fr, detail) {   // the fallen tree: its top is the 2nd hole's ground
  const K = S.L.king, bend = s => 7 * Math.sin(Math.min(1, Math.max(0, s / K.L)) * Math.PI * 1.6), kP = (s, o) => [K.A[0] + K.U[0] * s + K.N[0] * (o + bend(s)), K.A[1] + K.U[1] * s + K.N[1] * (o + bend(s))], ka = s => lin(s, [-10, 0, 120, 250, 400, K.L + 5], [47, 44, 41, 37, 31, 26]);
  const ns = Math.round((own ? 330 : 240) * detail), nt = own ? 120 : detail < .7 ? 56 : 88, B = bag().B, aK = [], KK = 168 / nt;
  for (let i = 0; i <= ns; i++) for (let k = 0; k <= nt; k++) {
    const t = i / ns, s0 = t * K.L, a = k / nt * Math.PI * 2, kk = (k % nt) * KK, c = Math.cos(a), sn = Math.sin(a), A = ka(s0), bb = s0 < 250 ? mix(27, 26, Math.min(1, s0 / 250)) : mix(26, 16, (s0 - 250) / (K.L - 245)), zc = K.bot + bb;
    let s = s0, oa = Math.sign(c) * Math.pow(Math.abs(c), .80) * A, z; const pl = fb(kk * .42 + 3 * fb(kk * .05, s0 / 90), s0 / 42), bump = (pl - .48) * 6.2 + (vn(kk * 1.6, s0 / 9) - .5) * 1.4, sd = 1 - sst(.60, .80, sn), e = Math.abs(oa) / A;
    if (sn >= 0) { z = S.kTop(s0, e > .965 ? Math.sign(oa) * A * .965 : oa); if (own && e < .93 && t < .995) { const p = kP(s0, oa), q = T.groundAt(...fr.to(p[0], -p[1])); if (q !== null) z = q + fr.base; } if (e > .965) z = mix(z, zc, sst(.965, 1, e)); } else z = zc - Math.pow(-sn, .85) * bb * (1 + .10 * (fb(s0 / 40, kk * .2) - .5));
    const o = oa + Math.sign(c) * bump * sd * Math.abs(c); if (sn < 0) z -= bump * .5 * sd;
    s += Math.pow(sst(.955, 1, t), 1.3) * (fb(kk * .55, 3) * 22 - 6 + (vn(kk * 2.3, 8) - .5) * 9) * (sn > .6 ? .35 : 1);   // the break
    let fB = 8, fG = 9; for (const b of KNOT) fB = Math.min(fB, (Math.hypot((s0 - b[0]) / b[2], (o - b[1]) / b[3]) - 1) * Math.min(b[2], b[3])); for (const [ts, to] of K.tees) fG = Math.min(fG, Math.max(Math.abs(s0 - ts) - 5.5, Math.abs(o - to) - 5));
    const p = kP(s, o); B.P.push(p[0], z, -p[1]); B.V.push(a * A * .95, s0); B.C.push(sn > .2 ? 1 : mix(.80, .95, sst(-1, .3, sn)), sn > .2 ? .95 : .28 * sst(-.6, .3, sn), 0, 1); aK.push(kfw(s0, o), fB, fG);
    if (i < ns && k < nt) { const q = i * (nt + 1) + k; B.I.push(q, q + 1, q + nt + 1, q + 1, q + nt + 2, q + nt + 1); }
  }
  const P = B.P; finish(B, M.king, 'king', world, { extra: { aK: [aK, 3] } });
  const W = bag().B, nr = 14, base = ns * (nt + 1); for (let r = 0; r <= nr; r++) for (let k = 0; k <= nt; k++) { const f = 1 - r / nr, q = (base + k) * 3, cx = kP(K.L, 0), kk = (k % nt) * KK, jag = (fb(kk * .5, r * 1.4 + 20) - .5) * 16 * Math.sin(f * Math.PI) - (1 - f) * 7; W.P.push(mix(cx[0], P[q], f) + K.U[0] * jag, mix(K.bot + 16, P[q + 1], f), -(mix(cx[1], -P[q + 2], f) + K.U[1] * jag)); W.V.push(kk * .6, r * 2); W.C.push(mix(.35, .8, f), .05, 1, 1); if (r < nr && k < nt) { const a = r * (nt + 1) + k; W.I.push(a, a + 1, a + nt + 1, a + 1, a + nt + 2, a + nt + 1); } } finish(W, M.bark, 'heartwood', world);
  { const c = K.plate, R = bag().B, n = detail < .7 ? 24 : 44, m = detail < .7 ? 72 : 120, KM = 150 / m; for (let i = 0; i <= n; i++) for (let k = 0; k <= m; k++) { const a = k / m * Math.PI * 2, kk = (k % m) * KM, R9 = 50 + 9 * (fb(kk * .22, 3) - .5) * 2 + 5 * (vn(kk * .9, 7) - .5), f = i / n, r = f * R9, d = 7 * (1 - f * f) + 7 * (fb(r / 9 + kk * .05, a * 3 + 9) - .5) * 2 - 3 * sst(.8, 1, f); R.P.push(c[0] + K.N[0] * Math.cos(a) * r - K.U[0] * d, c[2] + Math.sin(a) * r, -(c[1] + K.N[1] * Math.cos(a) * r - K.U[1] * d)); R.V.push(r * Math.cos(a) * 1.3, r * Math.sin(a) * 1.3); R.C.push(.6, .10, .22, 1); if (i < n && k < m) { const A = i * (m + 1) + k; R.I.push(A, A + 1, A + m + 1, A + 1, A + m + 2, A + m + 1); } } finish(R, M.bark, 'plate', world); }
  return { kP, ka };
}
function buildWood(S, world, near) {
  const parts = new Map(), of = (x, y) => { const k = `${Math.floor(x / 220)}:${Math.floor(y / 220)}`; if (!parts.has(k)) parts.set(k, bag().B); return parts.get(k); };
  for (const w of S.L.wood) { let d = 1e9; for (const q of w.q) d = Math.min(d, near(q[0], q[1])); const big = Math.max(...w.q.map(q => q[3])); if (d > 260 && big < 1.5) continue; const m = w.q[w.q.length >> 1]; tube(of(m[0], m[1]), w, d < 75 ? 1 : d < 200 ? .5 : .28); }
  { const [x, y, z] = S.L.stilt, d = near(x, y); trunk(of(x, y), x, y, z + 30, 7.4, 140, { seed: 3, flare: .5, fl: 9, fh: .05, top: .4, moss: .5, seg: d < 150 ? 36 : 14, rows: d < 150 ? 44 : 16 }); }
  { const d = near(98, -278); trunk(of(98, -278), 98, -278, 36, 26, 330, { seed: 5, seg: d < 200 ? 88 : 36, rows: d < 200 ? 70 : 24, flare: .55, fl: 11, fh: .05, top: .5, moss: .62 }); }
  for (const s of S.L.snag) { const B = of(s[0], -s[2]); if (near(s[0], -s[2]) > 420) continue; trunk(B, s[0], -s[2], s[1], s[3], s[4] + 7, { seed: s[0], seg: 12, rows: 16, flare: .7, fh: .10, top: .45, jag: 3, moss: .3, lean: s[5] }); if (s[4] > 20) for (let k = 0; k < 4; k++) { const a = hsh(s[0] + k) * 6.28, z = s[1] + 7 + s[4] * (.35 + .14 * k), qx = s[0] + s[5] * (z - s[1]), qy = -s[2]; tube(B, { q: [[qx, qy, z, .5], [qx + Math.cos(a) * 4, qy + Math.sin(a) * 4, z + 1.5, .3], [qx + Math.cos(a) * 7.5, qy + Math.sin(a) * 7.5, z + .6, .08]], s: k, g: 6, st: 2.2, m: .45, rg: 0, ro: .16 }, 1); } }
  { const [x, y] = S.L.stump, B = of(x, y), m = 100, rows = 22, b0 = B.P.length / 3, KM = 120 / m; for (let i = 0; i <= rows; i++) for (let k = 0; k <= m; k++) { const a = k / m * 6.28318, kk = (k % m) * KM, t = i / rows, z = mix(-9, 13.1 + .9 * fb(kk * .4, 5) + .5 * vn(kk * 1.7, 2), t), f = Math.exp(-(z + 3) / 9), lob = Math.pow(Math.abs(Math.cos(a * 5.5 + .7 * Math.sin(a * 3))), 1.4), d = 26.6 + f * (3 + 9 * lob) + 1.5 * (fb(kk * .6, z * .06) - .5) * 2; B.P.push(x + Math.cos(a) * d, z, -(y + Math.sin(a) * d)); B.V.push(a * 27, z); B.C.push(.55 + .45 * t, .45, 0, 1); if (i < rows && k < m) { const A = b0 + i * (m + 1) + k; B.I.push(A, A + 1, A + m + 1, A + 1, A + m + 2, A + m + 1); } }
    const c0 = B.P.length / 3; for (let i = 0; i < 2; i++) for (let k = 0; k <= m; k++) { const q = (b0 + rows * (m + 1) + k) * 3, f = i ? .90 : 1; B.P.push(mix(x, B.P[q], f), i ? 12.4 : B.P[q + 1], mix(-y, B.P[q + 2], f)); B.V.push(k * KM * .6, i * 4); B.C.push(.8, .1, .8, 1); if (!i && k < m) { const A = c0 + k; B.I.push(A, A + 1, A + m + 1, A + 1, A + m + 2, A + m + 1); } } }
  for (const B of parts.values()) finish(B, M.bark, 'wood', world);
  const D = bag().B; S.L.decks.forEach((d, id) => { const n = 44, b0 = D.P.length / 3, ca = Math.cos(d.a), sa = Math.sin(d.a); for (let r = 0; r <= 8; r++) for (let k = 0; k <= n; k++) { const a = (k % n) / n * 6.283185307 + 1e-9, c = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), .4), s = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), .4), f = r < 6 ? r / 6 : 1, e = r < 6 ? 0 : r - 5, wo = 1 + (r > 4 ? .04 * vn((k % n) * .7, id) : 0) + e * .03, u = c * d.hl * f * wo, v = s * d.hw * f * wo; D.P.push(d.x + ca * u - sa * v, d.z - e * .75, -(d.y + sa * u + ca * v)); D.V.push(u, v); D.C.push(1, 1, 0, 1); if (r < 8 && k < n) { const A = b0 + r * (n + 1) + k; D.I.push(A, A + n + 1, A + 1, A + 1, A + n + 1, A + n + 2); } } }); finish(D, M.deck, 'deck', world);
}
const card = (n, u0, u1, flip = 0, ny = .7) => { const P = [], V = [], N = [], I = []; for (let k = 0; k < n; k++) { const a = k / n * Math.PI + flip, c = Math.cos(a) * .5, s = Math.sin(a) * .5, b = P.length / 3; for (const [f, y] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { P.push(c * f, y, s * f); N.push(c * f * .9, ny, s * f * .9); } V.push(u0, .004, u1, .004, u0, .996, u1, .996); I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); g.userData.keep = true; return g; };
const trunkGeo = (seg, rows) => { const P = [], V = [], C = [], I = []; for (let i = 0; i <= rows; i++) { const t = Math.pow(i / rows, 1.8); for (let k = 0; k <= seg; k++) { const a = k / seg * 6.28318, f = Math.exp(-t / .035), lob = Math.pow(Math.abs(Math.cos(a * 3.5 + .5 * Math.sin(a * 2))), 1.5), d = mix(1, .34, t) + f * (.25 + .75 * lob); P.push(Math.cos(a) * d, t, Math.sin(a) * d); V.push(a * 4.2, t * 125); C.push(.5 + .5 * sst(0, .1, t), .55 * Math.exp(-t / .13) + .05, 0, 1); if (i < rows && k < seg) { const A = i * (seg + 1) + k; I.push(A, A + seg + 1, A + 1, A + 1, A + seg + 1, A + seg + 2); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); g.computeVertexNormals(); g.userData.keep = true; return g; };
let GEO = null;
function geos(S) { return GEO ||= { t: [trunkGeo(18, 22), trunkGeo(9, 8), trunkGeo(4, 2)], c3: [0, 1, 2].map(t => card(3, t / 3 + .004, (t + 1) / 3 - .004)), c2: [0, 1, 2].map(t => card(2, t / 3 + .004, (t + 1) / 3 - .004)), fern: [0, 1, 2, 3].map(t => card(3, t / 4 + .004, (t + 1) / 4 - .004, .3, 1)), reed: [0, 1, 2, 3].map(t => card(2, t / 4 + .004, (t + 1) / 4 - .004, .2, 1.2)),
  stone: ['03', '04', '06', '03l', '04l', '06l'].map(k => { const b = S.boul[k], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(new Float32Array(b.p.length / 3 * 4).fill(.8), 4)); g.setIndex(b.i); g.userData.keep = true; return g; }) }; }
function plant(S, world, near, KG, coarse, high) {   // high: the 2nd, up on the trunk, looks down on all this
  const g = geos(S), D = new THREE.Object3D(), P = S.P, k = coarse ? .75 : 1, col = new THREE.Color(), tint = i => col.setHSL(.20 + .05 * hsh(i), .22, .72 + .26 * hsh(i + 7), THREE.LinearSRGBColorSpace);
  const inst = (geo, mat, A, set, cast, tn, name) => { if (!A.length) return; const q = new THREE.InstancedMesh(geo, mat, A.length); A.forEach((p, i) => { set(p); D.updateMatrix(); q.setMatrixAt(i, D.matrix); if (tn) q.setColorAt(i, tint(p[0] * 3.1 + p[2])); }); q.castShadow = cast; q.receiveShadow = true; q.frustumCulled = false; q.name = name; world.add(q); };
  const at = (p, r) => { D.position.set(p[0], p[1], p[2]); D.rotation.set(0, r, 0); }, dist = (A, i = 2) => A.map(p => [p, near(p[0], -p[i])]);
  const GI = dist(P.giant); for (const [t, a, b] of [[0, 0, 95 * k], [1, 95 * k, 330 * k], [2, 330 * k, 1e9]]) inst(g.t[t], t < 1 ? M.bark : M.barkFar, GI.filter(q => q[1] >= a && q[1] < b).map(q => q[0]), p => { at(p, p[5]); D.scale.set(p[3], p[4] * .93, p[3]); }, t < 2, false, 'trunks' + t);
  for (let t = 0; t < 3; t++) { const w = [.52, .66, .70][t], set = p => { at(p, p[5]); D.position.y = p[1] + p[4] * .34; const H = p[4] * .70; D.scale.set(H * w, H, H * w); }, own = GI.filter(q => q[0][6] === t);
    inst(g.c3[t], M.crown, own.filter(q => q[1] < 260 && hsh(q[0][0]) < .36).map(q => q[0]), set, true, true, 'crowns'); inst(g.c3[t], M.crown, own.filter(q => q[1] < 260 && hsh(q[0][0]) >= .36).map(q => q[0]), set, false, true, 'crowns'); inst(g.c2[t], M.crown, own.filter(q => q[1] >= 260).map(q => q[0]), set, false, true, 'crowns');
    inst(g.c2[t], M.crown, P.far.filter((p, i) => p[5] === t && (!coarse || i % 4)), p => { at(p, p[4]); D.position.y = p[1] + p[3] * .12; D.scale.set(p[3] * .42, p[3] * .88, p[3] * .42); }, false, true, 'far crowns');
    const fir = dist(P.fir.filter(p => p[5] === t)), fs = p => { at(p, p[4]); D.scale.set(p[3] * .62, p[3], p[3] * .62); }; inst(g.c3[t], M.sap, fir.filter(q => q[1] < 200).map(q => q[0]), fs, true, true, 'firs'); inst(g.c2[t], M.sap, fir.filter(q => q[1] >= 200).map(q => q[0]), fs, false, true, 'firs'); }
  { const A = [], add = (x, y, z, h) => A.push([x, z, -y, h, hsh(x + z) * 6.28, Math.floor(hsh(z) * 3)]); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 26 + 44 * hsh(i); add(98 + Math.cos(a) * r, -278 + Math.sin(a) * r, 165 + i * 7, 95 + 30 * hsh(i + 3)); } for (let i = 0; i < 5; i++) add(-207.5 + 6 * Math.cos(i * 1.3), -168.5 + 6 * Math.sin(i * 1.3), 92 + i * 12, 72); for (let t = 0; t < 3; t++) inst(g.c3[t], M.crown, A.filter(p => p[5] === t), p => { at(p, p[4]); D.scale.set(p[3] * .62, p[3], p[3] * .62); }, true, true, 'heart crown'); }
  // young trees and ferns along the edges of the trunk and round the stump's rim, clear of play
  const A = [], F = P.fern.filter(p => near(p[0], -p[2]) < 80 * k); for (let i = 0; i < 620; i++) { const s = 14 + 478 * hsh(i + .3), sg = hsh(i + 5) > .5 ? 1 : -1, o = sg * KG.ka(s) * (.76 + .18 * hsh(i + 8)); if (kfw(s, o) < 7 || S.L.king.tees.some(t => Math.hypot(t[0] - s, t[1] - o) < 10)) continue; const p = KG.kP(s, o), z = S.kTop(s, o); if (near(p[0], p[1]) > 230) continue; if (i % 9 === 0 && s > 70) A.push([p[0], z - .3, -p[1], 5 + 9 * hsh(i + 2), i, i % 3]); else F.push([p[0], z - .1, -p[1], 1.6 + 2 * hsh(i), i, i % 4]); }
  for (let i = 0; i < 70; i++) { const a = i / 70 * 6.28, r = 23.6 + 1.6 * hsh(i); F.push([66 + Math.cos(a) * r, 12.9, -(302 + Math.sin(a) * r), 1 + 1.2 * hsh(i), i, i % 4]); }
  for (let t = 0; t < 3; t++) inst(g.c3[t], M.sap, A.filter(p => p[5] === t), p => { at(p, p[4]); D.scale.set(p[3] * .6, p[3], p[3] * .6); }, true, true, 'young');
  const R = P.reed.filter(p => p[2] < -190 && near(p[0], -p[2]) < 220); for (let t = 0; t < 4; t++) { inst(g.fern[t], M.fern, F.filter(p => p[5] === t), p => { at(p, p[4]); D.scale.set(p[3] * 1.25, p[3] * .72, p[3] * 1.25); }, false, true, 'ferns'); inst(g.reed[t], M.reed, R.filter(p => p[5] === t), p => { at(p, p[4]); D.scale.set(p[3], p[3] * 1.1, p[3]); }, false, false, 'reeds'); }
  for (let t = 0; t < 6; t++) inst(g.stone[t], M.stone, P.rock.filter(p => { if (p[5] !== t % 3) return false; const d = near(p[0], -p[2]), fine = !high && d < 42; return t < 3 ? fine : !fine && (d < 90 || p[3] > 1.6 && d < 230); }), p => { at(p, p[4]); D.position.y -= .15 * p[3]; D.scale.setScalar(p[3]); }, true, false, 'stones');
}
function built(S, world, hole, near) {   // the stair up the heart tree, flags on the other greens
  const P = [], N = [], C = [], I = [], O = new THREE.Object3D(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), add = (g, c) => { O.updateMatrix(); nm.getNormalMatrix(O.matrix); const b = P.length / 3, p = g.attributes.position, n = g.attributes.normal, k = raw(c); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(O.matrix); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(k.r, k.g, k.b); } for (let i = 0; i < g.index.count; i++) I.push(b + g.index.getX(i)); };
  const plank = new THREE.BoxGeometry(5.2, .35, 1.3); if (near(98, -278) < 260) for (let i = 0; i < 120; i++) { const a = 2.1 + i * .034, zz = 43 + i * .21, rr = 26 * (1 + .55 * Math.exp(-(zz - 36) / 16.5) * .75) + 1.6; O.position.set(98 + Math.cos(a) * rr, zz, -(-278 + Math.sin(a) * rr)); O.rotation.set(0, a, 0); add(plank, i % 3 ? 0x7a5a3a : 0x6b4d31); }
  const pole = new THREE.CylinderGeometry(.05, .05, 3.2, 6), cloth = new THREE.BoxGeometry(1.5, .95, .04); O.rotation.set(0, 0, 0); S.L.greens.forEach((g, i) => { if (i === hole.n - 1) return; O.position.set(g[0], g[1] + 1.6, g[2]); add(pole, 0xf4f0e0); O.position.set(g[0] + .78, g[1] + 2.75, g[2]); add(cloth, 0xffc21c); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const m = new THREE.Mesh(g, M.plain); m.castShadow = m.receiveShadow = true; m.name = 'built'; world.add(m); [plank, pole, cloth].forEach(q => q.dispose());
}
function waters(S, world, near) {
  const P = [], N = [], I = [], Q = S.L.riv; Q.forEach((q, i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), wd = q[2] > 70 && q[2] < 96 ? 26 : 12; for (const s of [-1, 1]) { P.push(q[0] - dz / l * wd * s, q[1], q[2] + dx / l * wd * s); N.push(0, 1, 0); } if (i) I.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); });
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); rg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); rg.setIndex(I); const r = new THREE.Mesh(rg, M.river); r.name = 'river'; r.receiveShadow = true; world.add(r);
  const P2 = [], U2 = [], I2 = [], nn = 14; for (let j = 0; j <= nn; j++) for (const s of [0, 1]) { const t = j / nn, wz = 9 + 3 * t; P2.push(mix(8 - wz, 8 + wz, s) - 3 * t, mix(-7.0, -14.2, t * t), 33 + 7 * Math.pow(t, .5)); U2.push(s, 1 - t); if (j < nn && s === 0) { const a = j * 2; I2.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(U2, 2)); fg.setIndex(I2); fg.computeVertexNormals(); const f = new THREE.Mesh(fg, M.fall); f.name = 'fall'; f.renderOrder = 3; world.add(f);
  if (near(3, -56) < 200) for (let k = 0; k < 22; k++) { const m = new THREE.Sprite(M.puff); m.position.set(3 + (hsh(k) - .5) * 26, -12 + 6 * hsh(k + 3), 46 + hsh(k + 6) * 22); m.scale.setScalar(12 + 14 * hsh(k + 9)); m.renderOrder = 4; m.name = 'mist'; world.add(m); }
}
const BEAMS = { 1: [[-560, -110, 9], [-520, -20, 12], [-470, -60, 8], [-430, 60, 13]], 3: [[400, -85, 8], [450, -125, 9], [505, -95, 12], [540, -140, 10]], 7: [[-250, -150, 8], [-180, -200, 10], [-215, -230, 9], [-262, -230, 12]] };
function beams(S, world, n) { const L = BEAMS[n]; if (!L) return; const P = [], V = [], A = [], I = []; L.forEach(([x, y, w], k) => { const z = S.Z(x, y) - 2; for (const [s, t] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { P.push(x, z, -y); V.push((s + 1) / 2, t); A.push(s * w / 2, t * 130); } I.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4 + 1, k * 4 + 3, k * 4 + 2); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setAttribute('aB', new THREE.Float32BufferAttribute(A, 2)); g.setIndex(I); const m = new THREE.Mesh(g, M.beam); m.frustumCulled = false; m.renderOrder = 5; m.name = 'beam'; world.add(m); }

/* ---------- the hole ---------- */
export function buildKingWorld(h, T, { group, coarse, renderer, onReady }) {
  R0 = renderer; const id = ++current, a = h.frame.heading * Math.PI / 180, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)), X0 = h.frame.x, Z0 = h.frame.z, base = h.frame.base;
  const fr = { base, to: (X, Z) => { const x = X - X0, z = Z - Z0; return [x * c + z * s, -x * s + z * c]; }, from: (x, z) => [X0 + x * c - z * s, Z0 + x * s + z * c] };
  const world = new THREE.Group(); world.name = 'king'; world.rotation.y = a; { const [ox, oz] = fr.to(0, 0); world.position.set(ox, -base, oz); } group.add(world); world.updateMatrixWorld(true); G.rot.value.set(c, 0, s, 0, 1, 0, -s, 0, c); G.base.value = base; FR = fr; SH.at = null; pond = null; window.__canyonReady = 0;
  const L = [...h.line, ...h.targets.filter(t => t.bold && !t.pin).map(t => [t.x, t.z]), ...Object.values(h.tees)].map(p => { const q = fr.from(p[0], p[1]); return [q[0], -q[1]]; }), nl = h.line.length;
  const near = (x, y) => { let m = 1e9; for (let i = 1; i < nl; i++) { const [ax, ay] = L[i - 1], ex = L[i][0] - ax, ey = L[i][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey))); m = Math.min(m, Math.hypot(x - ax - ex * t, y - ay - ey * t)); } for (let i = nl; i < L.length; i++) m = Math.min(m, Math.hypot(x - L[i][0], y - L[i][1])); return m; };
  const ready = preload().then(S => {
    if (id !== current) return;
    buildGround(S, world, near, T, fr, h); const kd = near(0, 0), KG = buildKing(S, world, h.n === 2, T, fr, h.n === 2 || kd < 160 || h.n === 1 ? 1 : .5); buildWood(S, world, near); plant(S, world, near, KG, coarse, h.n === 2); built(S, world, h, near); waters(S, world, near); beams(S, world, h.n);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), M.lake); w.name = 'lake'; const [lx, lz] = fr.to(20, -345); w.position.set(lx, -.02 - base, lz); w.receiveShadow = true; group.add(w); if (h.n === 4 || h.n === 5) pond = lakeMirror(w);
    world.updateMatrixWorld(true); world.traverse(o => { if (o !== world) o.matrixAutoUpdate = false; }); SH.at = null; dome.rotation.y = a; group.parent?.add(dome);
    window.__canyonReady = h.n; onReady?.();
  }).catch(e => { console.error('king', e); if (id !== current) return; window.__canyonReady = -1; onReady?.(e); });
  return { trees: [], ready, anims: [(dt, clock) => { G.time.value = clock; }] };
}
// the lake on the holes beside it: the valley drawn again from below the waterline at half size, only when the view moves
let pond = null, RTm = null;
function lakeMirror(mesh) {
  RTm ||= new THREE.WebGLRenderTarget(512, 256, { encoding: THREE.sRGBEncoding });   // already tone-mapped (r147 tone-maps into targets too), stored sRGB so the darks keep their steps
  const tm = new THREE.Matrix4(), mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { tMirror: { value: RTm.texture }, uTM: { value: tm }, uT: G.time, uDeep: { value: new THREE.Color(0x0c2228) } },
    vertexShader: '#include <fog_pars_vertex>\nuniform mat4 uTM;varying vec4 vU;varying vec3 vW;void main(){vec3 transformed=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vU=uTM*w;gl_Position=projectionMatrix*viewMatrix*w;\n#include <fog_vertex>\n}',
    fragmentShader: `uniform sampler2D tMirror;uniform float uT;uniform vec3 uDeep;varying vec4 vU;varying vec3 vW;
#include <fog_pars_fragment>
void main(){vec2 rip=vec2(sin(vW.x*.9+uT*1.3)+sin(vW.z*1.3-uT*.9),cos(vW.z*.8+uT*1.1)+sin(vW.x*1.7+uT*.7))*.0025;vec4 uv=vU;uv.xy+=rip*uv.w;vec3 refl=texture2DProj(tMirror,uv).rgb;float fres=.55+.45*pow(1.-clamp(normalize(cameraPosition-vW).y,0.,1.),3.);gl_FragColor=vec4(mix(uDeep,refl,fres),.96);
#include <encodings_fragment>
#include <fog_fragment>
}` });
  mat.onBeforeCompile = fogU; mesh.material = mat; mesh.receiveShadow = false; const level = mesh.position.y;
  return { mesh, level, tm, cam: new THREE.PerspectiveCamera(), pos: new THREE.Vector3(1e9, 0, 0), quat: new THREE.Quaternion(), age: 0, clip: [new THREE.Plane(new THREE.Vector3(0, 1, 0), -level)] };
}
export function mirror(renderer, scene, camera) {
  const m = pond; if (!m) return; m.age++; if (m.pos.distanceToSquared(camera.position) < .0004 && 1 - Math.abs(m.quat.dot(camera.quaternion)) < 1e-7 && m.age < 90) return;   // a still view keeps its reflection
  m.age = 0; m.pos.copy(camera.position); m.quat.copy(camera.quaternion); const L = m.level, cp = camera.position, dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), c = m.cam;
  c.fov = camera.fov; c.aspect = camera.aspect; c.near = camera.near; c.far = camera.far; c.updateProjectionMatrix(); c.position.set(cp.x, 2 * L - cp.y, cp.z); c.up.set(up.x, -up.y, up.z); c.lookAt(cp.x + dir.x, 2 * L - (cp.y + dir.y), cp.z + dir.z); c.updateMatrixWorld();
  m.tm.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  const z = renderer.getDrawingBufferSize(new THREE.Vector2()); if (RTm.width !== Math.round(z.x / 2)) RTm.setSize(Math.round(z.x / 2), Math.round(z.y / 2));
  m.mesh.visible = false; const clip = renderer.clippingPlanes; renderer.clippingPlanes = m.clip; renderer.setRenderTarget(RTm); renderer.render(scene, c); renderer.setRenderTarget(null); renderer.clippingPlanes = clip; m.mesh.visible = true;
}
// the sun's shadow: drawn when the ball has moved on, not every frame (nothing that casts one moves)
export function shade(renderer, sun, focus, sunDir) {
  if (!FR) return; G.sun.value.copy(sunDir); const g = SH.at; if (g && Math.hypot(g.x - focus.x, g.z - focus.z) < 45 && g.sun.distanceToSquared(sunDir) < 1e-6) return;
  SH.at = { x: focus.x, z: focus.z, sun: sunDir.clone() }; sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(sunDir, 800); sun.target.updateMatrixWorld(); sun.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true;
}
// the round's time and weather: the mist's colour and depth, the sky's tint, how much light the leaves carry
export function sky(time, weather) {
  const K = { golden: [[.70, .60, .50], [1.05, .74, .44], [1.05, .86, .70], .85], midday: [[.70, .78, .83], [.86, .86, .80], [1, 1.02, 1.05], 1.05], night: [[.028, .040, .066], [.05, .065, .10], [.035, .05, .10], .07] }[time] || [HAZE, [.95, .86, .68], [1, 1, 1], 1];
  G.hz.value.setRGB(...K[0]); G.glow.value.setRGB(...K[1]); G.sky.value.setRGB(...K[2]); G.lit.value = K[3] * (weather === 'overcast' ? .75 : 1); G.mist.value = weather === 'haze' ? 1.9 : weather === 'overcast' ? 1.4 : 1; if (weather === 'overcast') G.glow.value.copy(G.hz.value); if (dome) dome.visible = true;
}

/* ---------- the map and the lies ---------- */
const reg = (h, x, z) => { const D = h.field; if (!D.mDec) D.mDec = Uint8Array.from(atob(D.m), c => c.charCodeAt(0)); return D.mDec[Math.max(0, Math.min(D.nz - 1, Math.round((z - D.z0) / D.cell))) * D.nx + Math.max(0, Math.min(D.nx - 1, Math.round((x - D.x0) / D.cell)))]; };
export function mapPaint(T, h) {
  const C = { rough: '#47662c', firstcut: '#557a33', fairway: '#6fa343', fringe: '#7cb24b', green: '#97d163', tee: '#8bbb58', sand: '#e6d3a6', waste: '#8f8465', water: '#2f6b73', void: '#1d2a22' };
  return (x, z) => { const s = T.surfaceAt(x, z); if (s === 'desert') { const r = reg(h, x, z), g = T.slopeAt(x, z, 2); return r === 3 ? '#7a5638' : Math.hypot(g.x, g.z) > .7 ? '#5d5c52' : r === 2 ? '#6d6f58' : '#3f4a2a'; } return C[s] || C.rough; };
}
export const lieName = (h, x, z) => ['Forest floor', 'Lake bed', 'Gorge floor', 'Bark', 'Bark'][reg(h, x, z)] || 'Forest floor';
